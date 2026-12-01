# Side-by-side view of the joint region (rolled so the original joint is mid-image): original raw | LoRA frame | merged.
# Usage: seamview.py raw.png gen.png merged.png out.jpg     (merged is in raw orientation, joint at x=0)
import sys, numpy as np, cv2
raw = cv2.imread(sys.argv[1]); H, W = raw.shape[:2]; c = W // 2
g = cv2.resize(cv2.imread(sys.argv[2]), (W, H), interpolation=cv2.INTER_AREA); m = cv2.imread(sys.argv[3])
cut = lambda a: a[300:700, c - 300:c + 300]
tiles = [cut(np.roll(raw, c, 1)), cut(g), cut(np.roll(m, c, 1))]
for t, n in zip(tiles, ("raw", "LoRA frame", "merged")): cv2.putText(t, n, (8, 26), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)
cv2.imwrite(sys.argv[4], np.vstack(tiles), [cv2.IMWRITE_JPEG_QUALITY, 90])
