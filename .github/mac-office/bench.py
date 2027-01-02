"""One GitHub macOS host. No credentials, app hooks, private assets or personal data."""
import ctypes as C
import json, os, re, signal, statistics, subprocess as S, time
from pathlib import Path

assert os.environ.get("RUNNER_ENVIRONMENT") == "github-hosted"
assert os.environ.get("GITHUB_REPOSITORY") == "zydjx7/futari-desktop"
assert os.uname().sysname == "Darwin"
home = Path.home()
save = home / 'Library/Application Support/app.futari.desktop'
books = home / 'FUTARI/books'
assert not save.exists() and not books.exists()
books.mkdir(parents=True)
(books / 'example.txt').write_text('Meeting agenda\n' * 100)
lib = C.CDLL(None)
median = statistics.median
clock = time.monotonic
sleep = time.sleep
def log(label, obj):
    print(label, json.dumps(obj, separators=(',', ':')), flush=True)

def call(*args):
    return S.check_output(args, text=True, timeout=8)

def ps():
    apps = {}
    for line in call('/bin/ps','-axww','-o','pid=,comm=').splitlines():
        pair=line.strip().split(None,1)
        if len(pair)!=2: continue
        pid, exe=pair
        name=exe.split('/')[-1]
        if name in ('futari-desktop','WindowServer') or name.startswith('com.apple.WebKit.'):
            apps[int(pid)] = name
    return apps

# XNU sys/resource.h, UUID occupies two 64-bit slots. V6 energy may not be exposed by the VM.
def usage(pid):
    a=(C.c_uint64*128)()
    v6=lib.proc_pid_rusage(pid,6,C.byref(a))==0
    if not v6 and lib.proc_pid_rusage(pid,0,C.byref(a)): return None
    return (a[10], a[2]+a[3], a[5], a[9], a[4], a[42] if v6 else 0, a[30] if v6 else 0)

def coalition(pid):
    a=(C.c_uint64*5)()
    if lib.proc_pidinfo(pid,20,0,C.byref(a),C.sizeof(a))>=16:
        return a[0]
    return 0

def ticks():
    a=(C.c_uint32*4)()
    n=C.c_uint32(4)
    assert lib.host_statistics(lib.mach_host_self(),3,C.byref(a),C.byref(n))==0
    return list(a)

def calibrate():
    info=(C.c_uint32*2)()
    assert lib.mach_timebase_info(C.byref(info))==0
    start=usage(os.getpid())
    t=time.process_time()
    while time.process_time()-t < .09: pass
    dt=time.process_time()-t
    stop=usage(os.getpid())
    ratio=(stop[1]-start[1])/dt
    for scale in (1e-9,1e-9*info[0]/info[1]):
        if abs(ratio*scale-1)<.04:
            log("CLOCK", dict(secondsPerTick=scale,ratio=ratio*scale,energy=stop[5]-start[5],
                              instructions=stop[6]-start[6],cores=os.cpu_count()))
            return scale
    raise ValueError("CPU clock calibration")
scale=calibrate()

def power_cmd(seconds):
    return ['sudo','-n','/usr/bin/powermetrics','--samplers','cpu_power','-i',str(seconds*1000),'-n','1']
def power_values(s):
    return {k:float(v) for k,v in re.findall(r'(?m)^\s*((?:Combined|CPU|GPU|ANE) Power[^:\n]*):\s*([\d.]+)\s*mW',s)}
p=S.run(power_cmd(1),capture_output=True,text=True,timeout=12)
power=power_values(p.stdout)
log("SENSORS",dict(status=p.returncode,wattsAvailable=bool(power),sampleMw=power,
    info=p.stderr[:180],battery='InternalBattery' in call('pmset','-g','batt')))
print("::notice::Direct power counters available: " + str(bool(power)))

def start(version,mode):
    if save.exists():
        save.rename(save.with_name('office-finished-'+str(time.time_ns())))
    save.mkdir(parents=True)
    settings=dict(mode=mode,last='overlay' if mode=='hidden' else mode,patrol='full',
                  scene='clear',wallpaper=False,wallpaper_above_icons=False,auto_rest=False,
                  cloud=False,rabbit_scale=100,prop_scale=100, furnishings={})
    rabbit=dict(name='Demo',balance=6,stock=dict(hay=2,carrot=1),placed=[],satiety=45,
                fed=0,pet_day=None,earning_day=int((time.time()+32400)//86400),seconds=50,receipts=[])
    (save/'nest.json').write_text(json.dumps(dict(settings=settings,rabbit=rabbit)))
    app=Path(version,'FUTARI Desktop.app').resolve()
    S.run(['open','-n','-g',str(app)],check=True,timeout=10)
    sleep(8)
    pids=[pid for pid,n in ps().items() if n=='futari-desktop']
    assert len(pids)==1, pids
    pid=pids[0]
    path=call('/bin/ps','-ww','-p',str(pid),'-o','comm=').strip()
    assert Path(path).samefile(app/'Contents/MacOS/futari-desktop')
    return pid

def window(pid,doc):
    return json.loads(call('./page',str(pid or -1),str(doc.pid)))

def measure(pid,doc,stage,secs,before):
    view=window(pid,doc)
    names=ps()
    if pid: assert names[pid]=='futari-desktop'
    group=coalition(pid) if pid else 0
    if group==coalition(os.getpid()) or group==coalition(doc.pid): group=0
    who=getattr(lib,'responsibility_get_pid_responsible_for_pid',lambda x:-1)
    roles={}
    for q,n in names.items():
        if q==pid: roles[q]='main'
        elif n=='WindowServer': roles[q]='server'
        elif pid and (who(q)==pid or (group and coalition(q)==group)): roles[q]='linked'
        elif q not in before: roles[q]='born'
        else: roles[q]='other'
    roles[doc.pid]='doc'
    if power:
        pm=S.Popen(power_cmd(secs-1),stdout=S.PIPE,stderr=S.DEVNULL,text=True)
    series=[]
    first=ticks()
    begin=clock()
    for i in range(secs+1):
        if i: sleep(max(0,begin+i-clock()))
        series.append({q:usage(q) for q in roles})
    duration=clock()-begin
    delta=[(b-a)%(2**32) for a,b in zip(first,ticks())]
    host=100*(1-delta[2]/sum(delta))
    procs={}
    for q,role in roles.items():
        a=[s[q] for s in series]
        if None in a or a[-1][0]!=a[0][0]: continue
        def per_sec(i):
            return (a[-1][i]-a[0][i])/duration
        procs[q]=dict(role=role,kind=names.get(q,'page').split('.')[-1],cpu=round(per_sec(1)*scale*100,4),
            wakes=round(per_sec(2),3),mib=round(median(x[3] for x in a)/2**20,3),
            idle=round(per_sec(4),3),energy=round(per_sec(5)/1e6,4),insM=round(per_sec(6)/1e6,3))
    assert not pid or pid in procs
    end=window(pid,doc)
    unstable=sorted(set(names)^set(ps()))
    return dict(stage=stage,seconds=round(duration,3),procs=procs,host=round(host,3),
                begin=view,end=end,changed=unstable,
                power=power_values(pm.communicate(timeout=6)[0]) if power else {})

def run(roundno,version,mode):
    before=ps()
    assert 'futari-desktop' not in before.values()
    pid=start(version,mode) if version else None
    doc=S.Popen(['./page'])
    try:
        sleep(2)
        log('START',[roundno,version,mode,window(pid,doc)])
        samples=[]
        for stage,secs in [('still',24 if mode=='overlay' else 16)] + (
                [('scroll',16)] if mode in ('off','overlay') else []):
            if stage=='scroll':
                doc.send_signal(signal.SIGUSR1)
                sleep(1)
            row=measure(pid,doc,stage,secs,before)
            if stage=='scroll': doc.send_signal(signal.SIGUSR2)
            samples.append(row)
    finally:
        doc.terminate()
        doc.wait(timeout=5)
        if pid:
            os.kill(pid,signal.SIGTERM)
            sleep(2)
            assert pid not in ps()
    if pid:
        state=json.loads((save/'nest.json').read_text())
        s=state['settings']
        assert s['mode']==mode and not s['wallpaper'] and s['rabbit_scale']==100
        assert not state['rabbit']['placed'] and s['scene']=='clear' and not s['cloud']
    after=ps()
    for row in samples:
        for q,x in row['procs'].items():
            if x['role'] in ('born','linked','other'):
                x['lifetime']=(q not in before and q not in after)
        log('MEASURE',dict(pair=roundno,version=version or 'off',mode=mode,**row))
        main=row['procs'].get(pid,{})
        print("::notice::%s %s %s main CPU %s, host %s, window layers %s" % (
            version, mode,row['stage'],main.get('cpu'),row['host'],row['begin']['windows']))

old,new='0.2.19','0.3.0'
i=int(os.environ['PAIR'])
order=(old,new) if i in (1,4) else (new,old)
run(i,None,'off')
for mode in (('overlay','desktop','hidden') if i%2 else ('hidden','desktop','overlay')):
    for version in order:
        run(i,version,mode)
run(i,None,'off')
print("COMPLETE")
