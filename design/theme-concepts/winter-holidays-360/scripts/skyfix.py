# Upper-sky re-outpaint (same approach as frutiger-aero v4c "sky"): paint everything above `elev` degrees
# green and let the wrap-aware 360 LoRA repaint it as one consistent sky, continuing the real lower sky.
# Then blend the new sky back over the full width (a horizontal band, wrap-continuous: no rectangle)
# with a soft vertical ramp, after matching its colour to the original in the overlap rows.
# Usage: skyfix.py prep in.png canvas.png elev_deg
#        skyfix.py merge in.png generated.png out.png elev_deg
import sys, numpy as np, cv2
step = sys.argv[1]
base = cv2.imread(sys.argv[2]); H, W = base.shape[:2]
elev = float(sys.argv[-1]); row = int(H * (90 - elev) / 180)
if step == "prep":
    a = base.copy(); a[:row] = (0, 255, 0); cv2.imwrite(sys.argv[3], a)
elif step == "merge":
    gen = cv2.resize(cv2.imread(sys.argv[3]), (W, H))
    # colour match in Lab on the overlap band just below the green edge (both images hold real sky there)
    band = slice(row + 4, row + 40)
    gl = cv2.cvtColor(gen, cv2.COLOR_BGR2LAB).astype(np.float32); bl = cv2.cvtColor(base, cv2.COLOR_BGR2LAB).astype(np.float32)
    g, b = gl[band].reshape(-1, 3), bl[band].reshape(-1, 3)
    gl = gl - g.mean(0) + b.mean(0)
    gen = cv2.cvtColor(np.clip(gl, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
    # full-width vertical ramp: new sky above row, original below, 24-row soft transition centred on row
    w = np.clip((row + 12 - np.arange(H)) / 24.0, 0, 1)[:, None, None]
    out = base.astype(np.float32) * (1 - w) + gen.astype(np.float32) * w
    cv2.imwrite(sys.argv[4], np.clip(out, 0, 255).astype(np.uint8)); print("merged", sys.argv[4], "above row", row)
