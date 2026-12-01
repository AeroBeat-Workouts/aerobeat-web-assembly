# v4: V3r3s5 base; cliff region from V3r3s7 (same W reference, so it sits in the same place) with a
# feathered mask; the painted train removed from the bridge deck (OpenCV inpaint); the deck centreline
# measured for a moving train. Usage: v4comp.py s5.png s7.png out_prefix
import sys, json, numpy as np, cv2
a = cv2.imread(sys.argv[1]).astype(np.float32); b = cv2.imread(sys.argv[2]).astype(np.float32); pre = sys.argv[3]
H, W = a.shape[:2]
m = np.zeros((H, W), np.float32)
x0, x1, y0, y1 = 40, 700, 300, 536
m[y0:y1, x0:x1] = 1
m = cv2.GaussianBlur(m, (0, 0), 14)
out = a * (1 - m[..., None]) + b * m[..., None]
cv2.imwrite(pre + "_cliff.png", np.clip(out, 0, 255).astype(np.uint8))
# train: dark window pixels and its body on the deck, inside its box
img = np.clip(out, 0, 255).astype(np.uint8)
bx0, bx1, by0, by1 = 1175, 1250, 474, 494
box = img[by0:by1, bx0:bx1]
g = cv2.cvtColor(box, cv2.COLOR_BGR2GRAY)
tm = np.zeros((H, W), np.uint8)
tm[by0:by1, bx0:bx1] = (g < 200).astype(np.uint8)
tm = cv2.dilate(tm, np.ones((5, 5), np.uint8))
sprite = img[by0 - 2:by1 + 2, bx0 - 4:bx1 + 4].copy()
cv2.imwrite(pre + "_train_crop.png", sprite)
clean = cv2.inpaint(img, tm, 5, cv2.INPAINT_TELEA)
cv2.imwrite(pre + "_clean.png", clean)
# deck top centreline: per column in the bridge span, the topmost bright pixel in the deck band
pts = []
hsv = cv2.cvtColor(clean, cv2.COLOR_BGR2HSV)
for x in range(940, 1350, 10):
    col = hsv[460:520, x]
    wh = np.where((col[:, 1] < 40) & (col[:, 2] > 215))[0]
    if len(wh): pts.append([x, int(460 + wh[0])])
json.dump({"pano": [W, H], "deck_top_px": pts}, open(pre + "_track.json", "w"))
print(len(pts), pts[:3], pts[-3:])
