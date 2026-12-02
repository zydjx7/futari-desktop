use super::{windows::send, NativeEvent};
use crate::store::Result;
use std::{
    sync::{
        mpsc::{self, Receiver, RecvTimeoutError, SyncSender},
        Mutex,
    },
    thread::{self, JoinHandle},
    time::Duration,
};
use windows::{
    core::{Error, Result as WinResult, HRESULT},
    Win32::{
        Foundation::{ERROR_NOT_FOUND, E_ACCESSDENIED},
        Media::Audio::*,
        System::Com::{
            CoCreateInstance, CoInitializeEx, CoUninitialize, CLSCTX_ALL, COINIT_MULTITHREADED,
        },
    },
};

// Mirrors sound_meter.h. Only scalar measurements survive each WASAPI packet.
#[derive(Default)]
#[repr(C)]
struct Meter {
    quiet_since: f64,
    voice_since: f64,
    last: f64,
    floor: f64,
    previous: f64,
    level: i32,
}
extern "C" {
    fn ft_sound_level(meter: &mut Meter, rms: f64, peak: f64, now: f64) -> i32;
}
impl Meter {
    fn detect(&mut self, rms: f64, peak: f64, now: f64) -> Option<bool> {
        match unsafe { ft_sound_level(self, rms, peak, now) } {
            1 => Some(false),
            2 => Some(true),
            _ => None,
        }
    }
}

fn levels(samples: &[i16]) -> (f64, f64) {
    let mut energy = 0.;
    let mut peak = 0u16;
    for &sample in samples {
        energy += f64::from(sample).powi(2);
        peak = peak.max(sample.unsigned_abs());
    }
    (
        (energy / samples.len() as f64).sqrt() / 32768.,
        f64::from(peak) / 32768.,
    )
}

struct Apartment;
impl Drop for Apartment {
    fn drop(&mut self) {
        unsafe { CoUninitialize() };
    }
}

const RATE: u32 = 48000;
struct Stream {
    capture: IAudioCaptureClient,
    client: IAudioClient,
}
impl Stream {
    fn open() -> WinResult<Self> {
        unsafe {
            let enumerator: IMMDeviceEnumerator =
                CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)?;
            let device = enumerator.GetDefaultAudioEndpoint(eCapture, eConsole)?;
            let client: IAudioClient = device.Activate(CLSCTX_ALL, None)?;
            let pcm = WAVEFORMATEX {
                wFormatTag: WAVE_FORMAT_PCM as u16,
                nChannels: 1,
                nSamplesPerSec: RATE,
                nAvgBytesPerSec: RATE * 2,
                nBlockAlign: 2,
                wBitsPerSample: 16,
                cbSize: 0,
            };
            client.Initialize(
                AUDCLNT_SHAREMODE_SHARED,
                AUDCLNT_STREAMFLAGS_AUTOCONVERTPCM,
                1_000_000,
                0,
                &pcm,
                None,
            )?;
            let capture = client.GetService()?;
            client.Start()?;
            Ok(Self { capture, client })
        }
    }

    fn packet(&self, meter: &mut Meter) -> WinResult<bool> {
        unsafe {
            if self.capture.GetNextPacketSize()? == 0 {
                return Ok(false);
            }
            let (mut data, mut frames, mut flags, mut timestamp) = (std::ptr::null_mut(), 0, 0, 0);
            self.capture.GetBuffer(
                &mut data,
                &mut frames,
                &mut flags,
                None,
                Some(&mut timestamp),
            )?;
            if frames == 0 {
                return Ok(false);
            }
            let (rms, peak) = if flags & AUDCLNT_BUFFERFLAGS_SILENT.0 as u32 != 0 {
                (0., 0.)
            } else {
                // WASAPI lends an aligned mono PCM16 buffer until ReleaseBuffer.
                levels(std::slice::from_raw_parts(
                    data.cast::<i16>(),
                    frames as usize,
                ))
            };
            self.capture.ReleaseBuffer(frames)?;
            let now = if flags & AUDCLNT_BUFFERFLAGS_TIMESTAMP_ERROR.0 as u32 == 0 && timestamp != 0
            {
                (timestamp as f64 / 10_000_000.).max(meter.previous)
            } else {
                meter.previous + f64::from(frames) / f64::from(RATE)
            };
            if let Some(loud) = meter.detect(rms, peak, now) {
                send(NativeEvent::Sound(loud));
            }
            Ok(true)
        }
    }
}
impl Drop for Stream {
    fn drop(&mut self) {
        let _ = unsafe { self.client.Stop() };
    }
}

fn capture(ready: SyncSender<()>, stop: Receiver<()>) -> WinResult<()> {
    unsafe {
        CoInitializeEx(None, COINIT_MULTITHREADED).ok()?;
    }
    let _apartment = Apartment;
    let stream = Stream::open()?;
    let mut meter = Meter::default();
    if ready.send(()).is_ok() {
        while matches!(
            stop.recv_timeout(Duration::from_millis(8)),
            Err(RecvTimeoutError::Timeout)
        ) {
            while stream.packet(&mut meter)? {
                if !matches!(stop.try_recv(), Err(mpsc::TryRecvError::Empty)) {
                    return Ok(());
                }
            }
        }
    }
    Ok(())
}

fn device_error(error: Error) -> String {
    const E_NOTFOUND: HRESULT = HRESULT::from_win32(ERROR_NOT_FOUND.0);
    match error.code() {
        E_ACCESSDENIED => {
            "请在 Windows 设置的「隐私和安全性 → 麦克风」中允许桌面应用访问麦克风。".into()
        }
        E_NOTFOUND | AUDCLNT_E_DEVICE_INVALIDATED => {
            "没有可用的麦克风，请检查 Windows 的默认声音输入设备后重试。".into()
        }
        _ => format!("无法使用麦克风，请检查声音输入设备和麦克风权限（{error}）。"),
    }
}

struct Session {
    stop: mpsc::Sender<()>,
    worker: JoinHandle<Result<()>>,
}
impl Session {
    fn stop(self) -> Result<()> {
        drop(self.stop);
        self.worker.join().map_err(|_| "麦克风监测线程异常退出。")?
    }
}

fn change(
    session: &mut Option<Session>,
    enabled: Option<bool>,
    capture: impl FnOnce(SyncSender<()>, Receiver<()>) -> Result<()> + Send + 'static,
) -> Result<bool> {
    if enabled == Some(false) || session.as_ref().is_some_and(|s| s.worker.is_finished()) {
        if let Some(old) = session.take() {
            old.stop()?;
        }
    }
    if enabled != Some(true) || session.is_some() {
        return Ok(session.is_some());
    }
    let (started, ready) = mpsc::sync_channel(0);
    let (stop, stopped) = mpsc::channel();
    let worker = thread::Builder::new()
        .name("futari-input-level".into())
        .spawn(move || capture(started, stopped))
        .map_err(|e| format!("无法启动麦克风监测：{e}"))?;
    let new = Session { stop, worker };
    if ready.recv().is_err() {
        new.stop()?;
        return Err("麦克风未能启动。".into());
    }
    *session = Some(new);
    Ok(true)
}

pub fn microphone(enabled: Option<bool>) -> Result<bool> {
    static SESSION: Mutex<Option<Session>> = Mutex::new(None);
    let mut session = SESSION.lock().map_err(|_| "无法访问麦克风。")?;
    change(&mut session, enabled, |ready, stop| {
        capture(ready, stop).map_err(device_error)
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn quiet_floor_speech_and_clap() {
        let mut meter = Meter::default();
        for i in 1..=500 {
            assert_eq!(meter.detect(0.004, 0.006, i as f64 / 100.), None);
        }
        assert!(meter.floor > 0.003);
        assert_eq!(meter.detect(0.009, 0.013, 5.01), None);
        assert_eq!(meter.detect(0.009, 0.013, 5.15), None);
        let (rms, peak) = levels(&[1024, -1024]);
        assert_eq!(meter.detect(rms, peak, 5.2), None);
        assert_eq!(meter.detect(rms, peak, 5.28), None);
        assert_eq!(meter.detect(rms, peak, 5.30), Some(false));
        assert_eq!(meter.detect(rms, peak, 5.4), None);
        let mut clap = [0; 64];
        clap[0] = i16::MIN;
        let (rms, peak) = levels(&clap);
        assert_eq!((rms, peak), (0.125, 1.0));
        assert_eq!(meter.detect(rms, peak, 5.41), Some(true));
    }

    #[test]
    fn silence_rearms_and_both_cooldowns_hold() {
        let mut meter = Meter::default();
        assert_eq!(meter.detect(0., 0., 1.), None);
        assert_eq!(meter.detect(0.2, 0.2, 2.), Some(true));
        assert_eq!(meter.detect(0., 0., 2.01), None);
        assert_eq!(meter.detect(0., 0., 2.37), None);
        assert_eq!(meter.detect(0.2, 0.2, 2.42), None);
        assert_eq!(meter.detect(0.2, 0.2, 2.46), Some(true));
        assert_eq!(meter.detect(0., 0., 2.5), None);
        assert_eq!(meter.detect(0., 0., 3.), None);
        assert_eq!(meter.detect(0.02, 0.04, 3.1), None);
        assert_eq!(meter.detect(0.02, 0.04, 4.4), None);
        assert_eq!(meter.detect(0.02, 0.04, 4.47), Some(false));
    }

    #[test]
    fn start_query_stop_retry_and_failed_start() {
        let mut session = None;
        let unused = |_, _| panic!("unexpected capture");
        assert!(!change(&mut session, None, unused).unwrap());
        for (code, hint) in [
            (E_ACCESSDENIED, "隐私"),
            (HRESULT::from_win32(ERROR_NOT_FOUND.0), "输入设备"),
        ] {
            let error = change(&mut session, Some(true), move |_, _| {
                Err(device_error(Error::from_hresult(code)))
            })
            .unwrap_err();
            assert!(error.contains(hint));
        }
        assert!(!change(&mut session, None, unused).unwrap());
        for _ in 0..2 {
            assert!(change(&mut session, Some(true), |ready, stop| {
                ready.send(()).unwrap();
                assert!(stop.recv().is_err());
                Ok(())
            })
            .unwrap());
            assert!(change(&mut session, Some(true), unused).unwrap());
            assert!(change(&mut session, None, unused).unwrap());
            assert!(!change(&mut session, Some(false), unused).unwrap());
            assert!(!change(&mut session, Some(false), unused).unwrap());
        }
    }
}
