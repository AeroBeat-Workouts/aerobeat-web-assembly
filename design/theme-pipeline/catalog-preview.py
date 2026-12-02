# Catalog image (pipeline step 13.3): the theme's picker preview (assets/preview.webp, 1280x720, captured
# with no UI by tools/preview.mjs) scaled to the 640x360 JPEG the game's theme catalog shows
# (src/integration/theme-previews/<id>.jpg on branch menu-integration of aerobeat-web-assembly).
# A 4:3 preview is centre-cropped to 16:9 first; the picture is never stretched.
#
#   python catalog-preview.py <theme dir | preview.webp> <out.jpg> [quality]
#     quality: JPEG quality, default 85 (the existing catalog images are about 40 KB)
# Needs the small Python environment (numpy, opencv-python-headless; GUIDE.md step 0).
import os, sys
import cv2

if len(sys.argv) < 3: sys.exit("usage: catalog-preview.py <theme dir | preview.webp> <out.jpg> [quality]")
src = sys.argv[1]
if os.path.isdir(src):
    import json
    m = json.load(open(os.path.join(src, "theme.json")))
    src = os.path.join(src, m["preview"]["url"])
img = cv2.imread(src, cv2.IMREAD_COLOR)
if img is None: sys.exit(f"cannot read {src}")
h, w = img.shape[:2]
W, H = 640, 360
if abs(w / h - W / H) > 0.01:                  # centre-crop to 16:9
    if w / h > W / H: cw, ch = round(h * W / H), h
    else: cw, ch = w, round(w * H / W)
    x0, y0 = (w - cw) // 2, (h - ch) // 2
    img = img[y0:y0 + ch, x0:x0 + cw]
out = cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA)
q = int(sys.argv[3]) if len(sys.argv) > 3 else 85
if not cv2.imwrite(sys.argv[2], out, [cv2.IMWRITE_JPEG_QUALITY, q, cv2.IMWRITE_JPEG_PROGRESSIVE, 1]): sys.exit(f"cannot write {sys.argv[2]}")
print(f"{sys.argv[2]}: {W}x{H} JPEG q{q}, {os.path.getsize(sys.argv[2])} bytes, from {src} ({w}x{h})")
