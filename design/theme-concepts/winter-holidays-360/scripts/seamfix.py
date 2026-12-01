# Wrap-seam repair (same idea as frutiger-aero v4c): the generator's 32 px left/right blend smears detail
# (trees) at the wrap joint. Roll the raw panorama by W/2 so the joint sits mid-image, paint a box over it
# green, let the 360 LoRA refill it in context (klein360w.py with canvas_file), then paste ONLY that box
# back with a feathered edge (the LoRA softens the whole frame, so nothing else is taken) and unroll.
# Usage: seamfix.py prep raw.png canvas.png x_half y0 y1
#        seamfix.py paste raw.png generated.png out.png x_half y0 y1
import sys, numpy as np, cv2
W, H = 2048, 1024; step = sys.argv[1]
if step == "prep":
    a = np.roll(cv2.imread(sys.argv[2]), W // 2, 1); xh, y0, y1 = map(int, sys.argv[4:7])
    a[y0:y1, W // 2 - xh:W // 2 + xh] = (0, 255, 0)
    cv2.imwrite(sys.argv[3], a)
elif step == "paste":
    base = np.roll(cv2.imread(sys.argv[2]), W // 2, 1).astype(np.float32)
    gen = cv2.resize(cv2.imread(sys.argv[3]), (W, H))
    xh, y0, y1 = map(int, sys.argv[5:8]); m = np.zeros((H, W), np.float32)
    # the LoRA output drifts in colour (teal) and softness: match the patch to the original in Lab,
    # using mean/std of the same box in both images, before pasting
    bx = (slice(y0, y1), slice(W // 2 - xh, W // 2 + xh))
    gl = cv2.cvtColor(gen, cv2.COLOR_BGR2LAB).astype(np.float32); bl = cv2.cvtColor(base.astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
    g, b = gl[bx].reshape(-1, 3), bl[bx].reshape(-1, 3)
    gl = (gl - g.mean(0)) / (g.std(0) + 1e-3) * b.std(0) + b.mean(0)
    gen = cv2.cvtColor(np.clip(gl, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32)
    m[y0:y1, W // 2 - xh:W // 2 + xh] = 1
    m = cv2.GaussianBlur(m, (0, 0), 6)[..., None]
    out = np.clip(base * (1 - m) + gen * m, 0, 255).astype(np.uint8)
    cv2.imwrite(sys.argv[4], np.roll(out, -(W // 2), 1))
    print("pasted", sys.argv[4])
