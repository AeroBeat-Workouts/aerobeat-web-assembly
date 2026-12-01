# V4c inputs. Seam: V4 (before patches) rolled by W/2 so the wrap joint sits mid-image, then the joint
# band painted green for a wrap-aware 360 LoRA outpaint. Sky: the result with everything above 22 deg
# elevation painted green, so the upper sky is repainted as one cumulus sky from the cumulus below it.
import sys, numpy as np, cv2
step = sys.argv[1]; W, H = 2048, 1024
if step == "seam":
    a = np.roll(cv2.imread(sys.argv[2]), W // 2, 1)
    a[300:560, W // 2 - 170:W // 2 + 110] = (0, 255, 0)
    cv2.imwrite(sys.argv[3], a)
elif step == "sky":
    a = cv2.imread(sys.argv[2]); top = int(H * (90 - 22) / 180)
    a[:top] = (0, 255, 0)
    cv2.imwrite(sys.argv[3], a)
elif step == "roll":
    cv2.imwrite(sys.argv[3], np.roll(cv2.imread(sys.argv[2]), W // 2, 1))
elif step == "paste":   # paste box from generated (resized) into base, feathered; box = y0 y1 x0 x1, roll back if asked
    base = cv2.imread(sys.argv[2]).astype(np.float32); gen = cv2.resize(cv2.imread(sys.argv[3]), (W, H)).astype(np.float32)
    y0, y1, x0, x1 = map(int, sys.argv[5:9]); m = np.zeros((H, W), np.float32); m[y0:y1, x0:x1] = 1
    m = cv2.GaussianBlur(m, (0, 0), 10)[..., None]
    out = np.clip(base * (1 - m) + gen * m, 0, 255).astype(np.uint8)
    if len(sys.argv) > 9 and sys.argv[9] == "unroll": out = np.roll(out, -(W // 2), 1)
    cv2.imwrite(sys.argv[4], out)
