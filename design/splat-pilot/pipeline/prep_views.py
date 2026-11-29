# frames dir -> dataset dir: images/ (RGB on white), rgba/ (BiRefNet alpha), masks/ (COLMAP masks name.png.png, 255 keep)
import sys, os, glob, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); import rembg
src, dst = sys.argv[1], sys.argv[2]; pat = sys.argv[3] if len(sys.argv) > 3 else "*.png"; stride = int(sys.argv[4]) if len(sys.argv) > 4 else 1
for d in ["images", "rgba", "masks"]: os.makedirs(f"{dst}/{d}", exist_ok=True)
fs = sorted(glob.glob(f"{src}/{pat}"))[::stride]
for i, f in enumerate(fs):
  im = Image.open(f).convert("RGB"); m = rembg.mask(im); n = f"{i:03d}.png"
  im.save(f"{dst}/images/{n}"); rgba = im.copy(); rgba.putalpha(m); rgba.save(f"{dst}/rgba/{n}")
  Image.fromarray(((np.asarray(m) > 20) * 255).astype(np.uint8)).save(f"{dst}/masks/{n}.png")
print("STAGE prep", len(fs), "views ->", dst)
