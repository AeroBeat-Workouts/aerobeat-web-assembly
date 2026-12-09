# Keep per iteration: board.jpg; for critic iterations also critic/*.jpg (+parts.json). Delete raw renders.
import os, sys, glob, shutil
from PIL import Image
E='design/ghosts/evidence/opus-single-agent-002/iter'
keep_raw=set(sys.argv[1:])  # iterations to leave untouched (current work)
for d in sorted(glob.glob(E+'/*')):
    t=os.path.basename(d)
    if t in keep_raw or not os.path.isdir(d): continue
    if os.path.exists(d+'/board.png'):
        Image.open(d+'/board.png').convert('RGB').save(d+'/board.jpg',quality=82)
    crit=d+'/critic'
    if os.path.isdir(crit):
        for p in glob.glob(crit+'/*.png'):
            Image.open(p).convert('RGB').save(p[:-4]+'.jpg',quality=85); os.remove(p)
    for x in os.listdir(d):
        p=os.path.join(d,x)
        if x in ('board.jpg','critic'): continue
        shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
print('pruned')
