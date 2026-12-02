# Zoomed crop of an equirect with a 1-degree grid (bearing from north, + = east; elevation, + = up), for reading
# off positions by eye. Usage: zoomgrid.py pano.png out.jpg b0 b1 e0 e1 [zoom]
import sys, numpy as np, cv2
eq = cv2.imread(sys.argv[1]); H, W = eq.shape[:2]
b0, b1, e0, e1 = map(float, sys.argv[3:7]); Z = int(sys.argv[7]) if len(sys.argv) > 7 else 6
px = lambda b: (b + 180) / 360 * W - 0.5; py = lambda e: (90 - e) / 180 * H - 0.5
x0, x1, y0, y1 = int(px(b0)), int(px(b1)) + 1, int(py(e1)), int(py(e0)) + 1
c = cv2.resize(eq[y0:y1][:, np.arange(x0, x1) % W], None, fx=Z, fy=Z, interpolation=cv2.INTER_CUBIC)
for b in range(int(np.ceil(b0)), int(b1) + 1):
    xx = int((px(b) - x0 + 0.5) * Z); cv2.line(c, (xx, 0), (xx, 10 if b % 5 else 22), (255, 255, 255), 1)
    if b % 5 == 0: cv2.putText(c, str(b), (xx + 2, 34), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
for e in range(int(np.ceil(e0)), int(e1) + 1):
    yy = int((py(e) - y0 + 0.5) * Z); cv2.line(c, (0, yy), (10 if e % 5 else 22, yy), (255, 255, 255), 1)
    cv2.putText(c, f"{e:+d}", (24, yy + 5), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1)
cv2.imwrite(sys.argv[2], c, [cv2.IMWRITE_JPEG_QUALITY, 90])
