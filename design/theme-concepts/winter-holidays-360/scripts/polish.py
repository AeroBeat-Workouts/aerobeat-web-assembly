# Upper-sky polish for an equirect panorama: replaces the clear blue sky above `from_deg` elevation
# with a smooth gradient (removing light bands and stray specks), keeping real clouds (large white
# regions) untouched. Usage: polish.py in.png out.png [from_deg]
import sys, numpy as np, cv2
eq = cv2.imread(sys.argv[1]); H, W = eq.shape[:2]
frm = float(sys.argv[3]) if len(sys.argv) > 3 else 40.0
rows = int(H * (90 - frm) / 180) + 20
top = eq[:rows].astype(np.float32)
hsv = cv2.cvtColor(eq[:rows], cv2.COLOR_BGR2HSV)
cloud = ((hsv[..., 1] < 90) & (hsv[..., 2] > 170)).astype(np.uint8)
cloud = cv2.morphologyEx(cloud, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))       # drops specks
cloud = cv2.dilate(cloud, np.ones((7, 7), np.uint8))
cl = cv2.GaussianBlur(cloud.astype(np.float32), (0, 0), 3)[..., None]
# sky estimate: per-row median of clear-sky pixels, smoothed down the rows
sky = np.zeros((rows, 3), np.float32)
for r in range(rows):
    m = cloud[r] == 0
    sky[r] = np.median(top[r][m], 0) if m.sum() > 20 else (sky[r - 1] if r else top[r].mean(0))
sky = cv2.GaussianBlur(sky[:, None, :], (0, 0), sigmaX=0.1, sigmaY=8)[:, 0, :]
lat = 90 - (np.arange(rows) + 0.5) / H * 180
w = np.clip((lat - frm) / 8, 0, 1)[:, None, None] * (1 - cl)
top = top * (1 - w) + sky[:, None, :] * w
eq[:rows] = np.clip(top, 0, 255).astype(np.uint8)
cv2.imwrite(sys.argv[2], eq)
print("polished", sys.argv[2], "from", frm)
