#import <AVFoundation/AVFoundation.h>
#import <CoreMedia/CoreMedia.h>
#import <AudioToolbox/AudioFormat.h>
#import "sound_meter.h"
#include <math.h>

@interface FTLevelMonitor : NSObject <AVCaptureAudioDataOutputSampleBufferDelegate>
@property (nonatomic) void (*notify)(int);
@end
@implementation FTLevelMonitor {
    FTMeter _meter;
}
- (void)captureOutput:(AVCaptureOutput *)output didOutputSampleBuffer:(CMSampleBufferRef)buffer fromConnection:(AVCaptureConnection *)connection {
    CMBlockBufferRef block = CMSampleBufferGetDataBuffer(buffer);
    if (!block) return;
    size_t length = CMBlockBufferGetDataLength(block);
    if (!length || length % sizeof(int16_t)) return;
    int16_t samples[1024];
    double energy = 0;
    int peak = 0;
    for (size_t offset = 0; offset < length;) {
        size_t bytes = MIN(sizeof(samples), length - offset);
        if (CMBlockBufferCopyDataBytes(block, offset, bytes, samples) != noErr) return;
        for (size_t i = 0; i < bytes / sizeof(int16_t); ++i) {
            int value = samples[i];
            energy += (double)value * value;
            peak = MAX(peak, abs(value));
        }
        offset += bytes;
    }
    double rms = sqrt(energy / (length / sizeof(int16_t))) / 32768.;
    int level = ft_sound_level(&_meter, rms, peak / 32768., NSProcessInfo.processInfo.systemUptime);
    if (level) self.notify(level);
}
@end

// Invoked on a blocking worker, serialized by the Rust command.
int ft_microphone(int enabled, void (*notify)(int)) {
    static AVCaptureSession *session;
    static FTLevelMonitor *monitor;
    static dispatch_queue_t queue;
    if (enabled < 0) return session.isRunning;
    if (session) {
        if (enabled && session.isRunning) return 1;
        [session stopRunning];
        dispatch_sync(queue, ^{});
        session = nil; monitor = nil; queue = nil;
    }
    if (!enabled) return 0;
    AVAuthorizationStatus status = [AVCaptureDevice authorizationStatusForMediaType:AVMediaTypeAudio];
    if (status == AVAuthorizationStatusNotDetermined) {
        dispatch_semaphore_t done = dispatch_semaphore_create(0);
        [AVCaptureDevice requestAccessForMediaType:AVMediaTypeAudio completionHandler:^(BOOL granted) {
            dispatch_semaphore_signal(done);
        }];
        dispatch_semaphore_wait(done, DISPATCH_TIME_FOREVER);
    }
    if ([AVCaptureDevice authorizationStatusForMediaType:AVMediaTypeAudio] != AVAuthorizationStatusAuthorized) return -1;
    AVCaptureDevice *device = [AVCaptureDevice defaultDeviceWithMediaType:AVMediaTypeAudio];
    AVCaptureDeviceInput *input = device ? [AVCaptureDeviceInput deviceInputWithDevice:device error:NULL] : nil;
    AVCaptureSession *capture = [AVCaptureSession new];
    if (!input || ![capture canAddInput:input]) return -2;
    [capture addInput:input];
    AVCaptureAudioDataOutput *out = [AVCaptureAudioDataOutput new];
    out.audioSettings = @{AVFormatIDKey: @(kAudioFormatLinearPCM),
                          AVLinearPCMBitDepthKey: @16, AVLinearPCMIsFloatKey: @NO,
                          AVLinearPCMIsBigEndianKey: @NO, AVLinearPCMIsNonInterleaved: @NO};
    if (![capture canAddOutput:out]) return -2;
    [capture addOutput:out];
    FTLevelMonitor *delegate = [FTLevelMonitor new];
    delegate.notify = notify;
    dispatch_queue_t samples = dispatch_queue_create("app.futari.input-level", DISPATCH_QUEUE_SERIAL);
    [out setSampleBufferDelegate:delegate queue:samples];
    [capture startRunning];
    if (!capture.isRunning) return -2;
    session = capture; monitor = delegate; queue = samples;
    return 1;
}
