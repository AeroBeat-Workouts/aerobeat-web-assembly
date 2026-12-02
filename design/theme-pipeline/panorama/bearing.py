# Measure the bearing of the lit tree (largest warm-gold glowing blob near the horizon) and optionally
# roll the panorama horizontally so the tree sits due north (image centre). A horizontal roll of an
# equirect is lossless and keeps the left/right seam continuous.
# Usage: python bearing.py pano.png [out.png]   -> prints tree bearing (deg, + = east of north)
import sys, numpy as np, cv2
eq = cv2.imread(sys.argv[1]); H, W = eq.shape[:2]
hsv = cv2.cvtColor(eq, cv2.COLOR_BGR2HSV)
band = slice(int(H * 0.30), int(H * 0.56))                       # elevation about +36..-10 deg
warm = ((hsv[..., 0] >= 10) & (hsv[..., 0] <= 35) & (hsv[..., 1] > 90) & (hsv[..., 2] > 150)).astype(np.uint8)
m = np.zeros_like(warm); m[band] = warm[band]
m = cv2.dilate(m, np.ones((9, 9), np.uint8))
n, lab, st, cen = cv2.connectedComponentsWithStats(m)
# tree = warm blob with the greatest height (lanterns and windows are short)
i = 1 + int(np.argmax(st[1:, cv2.CC_STAT_HEIGHT])) if n > 1 else None
cx = cen[i][0]; bear = (cx + 0.5) / W * 360 - 180
print(f"{sys.argv[1]} tree x {cx:.0f} bearing {bear:+.1f} deg, height {st[i, cv2.CC_STAT_HEIGHT]} px ({st[i, cv2.CC_STAT_HEIGHT] * 180 / H:.1f} deg)")
if len(sys.argv) > 2:
    shift = int(round(W / 2 - cx))
    cv2.imwrite(sys.argv[2], np.roll(eq, shift, axis=1)); print(f"rolled {shift:+d} px ({shift * 360 / W:+.1f} deg) -> {sys.argv[2]}")
