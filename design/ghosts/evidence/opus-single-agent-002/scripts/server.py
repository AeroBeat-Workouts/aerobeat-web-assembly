# Persistent Blender session: polls /work/cmd for *.py, execs them in one shared namespace, writes .out
import bpy, os, time, traceback, io, contextlib, glob
CMD='/work/cmd'; os.makedirs(CMD, exist_ok=True)
NS={'bpy':bpy,'__name__':'live'}
print('SERVER READY', flush=True)
while True:
    jobs=sorted(glob.glob(CMD+'/*.py'))
    if not jobs:
        if os.path.exists(CMD+'/STOP'): break
        time.sleep(0.2); continue
    j=jobs[0]; src=open(j).read(); os.rename(j, j+'.run')
    buf=io.StringIO(); t=time.time()
    try:
        with contextlib.redirect_stdout(buf): exec(compile(src,j,'exec'),NS)
        status='OK'
    except Exception:
        status='ERR\n'+traceback.format_exc()
    open(j[:-3]+'.out','w').write(f'{status} {time.time()-t:.2f}s\n'+buf.getvalue())
    os.chmod(j[:-3]+'.out',0o666); os.remove(j+'.run')
