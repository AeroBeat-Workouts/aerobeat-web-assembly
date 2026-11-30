# Make 5 directional 90° crops + rolled seam check for each pano. Usage: crops.py outdir pano1.png ...
import sys, os, cv2, numpy as np
sys.path.insert(0, os.path.dirname(__file__)); from pano_util import e2p, VIEWS, seam_score
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
for fn in sys.argv[2:]:
  eq=cv2.imread(fn); name=os.path.splitext(os.path.basename(fn))[0]
  for k,(y,p) in VIEWS.items(): cv2.imwrite(f"{out}/{name}_{k}.jpg", e2p(eq,y,p,90,768), [cv2.IMWRITE_JPEG_QUALITY,88])
  r=np.roll(eq, eq.shape[1]//2, 1); cv2.imwrite(f"{out}/{name}_roll.jpg", cv2.resize(r,(1600,800)), [cv2.IMWRITE_JPEG_QUALITY,85])
  print(name, eq.shape, "seam(edge,inner)=", seam_score(eq), flush=True)
