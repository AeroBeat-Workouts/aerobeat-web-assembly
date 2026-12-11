# Persistent bpy job server: executes queue/*.py in one live Blender, writes *.out. Shared globals persist.
import bpy, time, io, sys, traceback, contextlib, os
from pathlib import Path
Q=Path(os.environ['SOLO_Q']); Q.mkdir(parents=True,exist_ok=True)
G={'bpy':bpy,'__name__':'live'}
print('bpyserver ready',flush=True)
while True:
    jobs=sorted(Q.glob('*.py'))
    if not jobs: time.sleep(.2); continue
    j=jobs[0]; code=j.read_text(); j.rename(j.with_suffix('.run'))
    if code.strip()=='#QUIT': j.with_suffix('.out').write_text('bye'); break
    buf=io.StringIO(); t=time.time()
    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
        try: exec(compile(code,str(j),'exec'),G)
        except Exception: traceback.print_exc()
    j.with_suffix('.out').write_text(buf.getvalue()+'\n[%.1fs]'%(time.time()-t))
