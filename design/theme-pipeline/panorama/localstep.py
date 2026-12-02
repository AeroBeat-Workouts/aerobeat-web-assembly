# Companion to seamcheck.py: its "neighbour step" is the mean over the whole width, so a joint that crosses busy
# content (forest edge, lantern, snow bank) is flagged even when it is continuous. This compares the joint step
# with the steps of the 64 column pairs on each side of it, in the same rows (local context).
# Usage: localstep.py pano.png [joint_x]   (default joint = image edge, x=0|W-1)
import sys, numpy as np, cv2
a = cv2.imread(sys.argv[1]).astype(np.float32); H, W = a.shape[:2]
j = int(sys.argv[2]) if len(sys.argv) > 2 else 0
a = np.roll(a, W // 2 - j, 1); c = W // 2                       # joint between columns c-1 and c
d = np.abs(a[:, 1:] - a[:, :-1]).mean(2)                        # d[:, x] = step between x and x+1
for y0 in range(0, H, H // 8):
    s = d[y0:y0 + H // 8].mean(0); js = s[c - 1]; loc = np.r_[s[c - 65:c - 1], s[c:c + 64]]
    print(f"rows {y0:4d}-{y0 + H // 8:4d}: joint {js:5.1f}  local median {np.median(loc):5.1f}  local max {loc.max():5.1f}  rank {int((loc >= js).sum())}/128 {'ok' if js <= loc.max() else 'OUTLIER'}")
