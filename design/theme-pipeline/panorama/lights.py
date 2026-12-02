# Bearings of the warm lights in the final (tree-north) panorama, for the smoke and light overlays.
# Finds small warm-bright blobs on the horizon band and prints bearing (deg from north, + = east) and
# elevation (deg, + = above horizon) of each blob centre. Also writes zoomed, degree-gridded sheets of
# sectors so the blobs can be labelled by eye (windows / lanterns / tree) and chimneys read off the grid.
# Usage: lights.py pano.png out_prefix [sector_center_deg:half_width_deg ...]
import sys, numpy as np, cv2
eq = cv2.imread(sys.argv[1]); H, W = eq.shape[:2]; pre = sys.argv[2]
b = lambda x: (x + 0.5) / W * 360 - 180; e = lambda y: 90 - (y + 0.5) / H * 180
hsv = cv2.cvtColor(eq, cv2.COLOR_BGR2HSV)
warm = ((hsv[..., 0] >= 8) & (hsv[..., 0] <= 35) & (hsv[..., 1] > 80) & (hsv[..., 2] > 170)).astype(np.uint8)
warm[:int(H * 0.30)] = 0; warm[int(H * 0.56):] = 0
n, lab, st, cen = cv2.connectedComponentsWithStats(warm)
rows = []
for i in range(1, n):
    x, y, w, h, a = st[i]
    if a < 3: continue
    rows.append((b(cen[i][0]), e(cen[i][1]), w * 360 / W, h * 180 / H, a))
rows.sort()
with open(pre + "_lights.txt", "w") as f:
    for r in rows: f.write("bearing %+7.1f  elev %+5.1f  size %.1fx%.1f deg  area %d px\n" % r)
print(len(rows), "warm blobs ->", pre + "_lights.txt")
for spec in sys.argv[3:]:
    c, hw = map(float, spec.split(":"))
    x0 = int(round((c - hw + 180) / 360 * W)); x1 = int(round((c + hw + 180) / 360 * W))
    y0, y1 = int(H * 0.36), int(H * 0.56)                      # elev +25 .. -10
    cols = np.arange(x0, x1) % W; crop = eq[y0:y1][:, cols]; Z = 4
    crop = cv2.resize(crop, None, fx=Z, fy=Z, interpolation=cv2.INTER_CUBIC)
    for d in range(int(np.ceil(c - hw)), int(c + hw) + 1):
        if d % 2: continue
        xx = int(((d + 180) / 360 * W - 0.5 - x0) * Z)
        cv2.line(crop, (xx, 0), (xx, 12 if d % 10 else 24), (255, 255, 255), 1)
        if d % 10 == 0: cv2.putText(crop, str(((d + 180) % 360) - 180), (xx + 2, 38), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
    for el in range(-10, 26, 5):
        yy = int(((90 - el) / 180 * H - 0.5 - y0) * Z)
        cv2.line(crop, (0, yy), (16, yy), (255, 255, 255), 1); cv2.putText(crop, f"{el:+d}", (18, yy + 5), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1)
    cv2.imwrite(f"{pre}_sector_{int(c):+04d}.jpg", crop, [cv2.IMWRITE_JPEG_QUALITY, 90])
