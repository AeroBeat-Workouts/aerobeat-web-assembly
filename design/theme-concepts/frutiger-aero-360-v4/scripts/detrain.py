# Remove the painted train: clone the empty deck from 70 px behind it, along the deck's slope, inside a
# thin mask that follows the deck (so the sky above is not touched).
import sys, numpy as np, cv2
img = cv2.imread(sys.argv[1]); out = img.copy()
m = np.zeros(img.shape[:2], np.float32)
for x in range(1176, 1254):
    t = 477 + (x - 1176) * 0.13; sx = x - 70; st = 477 + (sx - 1176) * 0.13; dy = int(round(t - st))
    for y in range(int(t) - 3, int(t) + 9):
        out[y, x] = img[y - dy, sx]; m[y, x] = 1
m = cv2.GaussianBlur(m, (0, 0), 1.5)[..., None]
cv2.imwrite(sys.argv[3], (out * m + img * (1 - m)).astype(np.uint8))
