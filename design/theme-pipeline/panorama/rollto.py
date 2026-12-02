# Lossless horizontal roll so that a measured bearing ends up due north (image centre). From the New Year's scripts.
# Usage: rollto.py in.png bearing_deg out.png    (bearing: + = east of north, as read from the crops)
import sys, numpy as np, cv2
eq = cv2.imread(sys.argv[1]); H, W = eq.shape[:2]; b = float(sys.argv[2])
shift = -int(round(b / 360 * W)); cv2.imwrite(sys.argv[3], np.roll(eq, shift, 1))
print(f"rolled {shift:+d} px ({shift * 360 / W:+.2f} deg); original image edge now at x={shift % W}")
