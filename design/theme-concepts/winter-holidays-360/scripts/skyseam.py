# Seam + upper-sky re-outpaint with the wrap-aware 360 LoRA (Derrick: fix seams by re-outpainting, never by
# clone or patch; one consistent sky type from horizon to zenith).
#
# The raw klein360 output has a real colour step at the left/right joint (the old 32 px edge blend hid it as
# a smear). Here the raw panorama is rolled by W/2 so the joint sits mid-image, and two regions are painted
# green for ONE LoRA pass:
#   - a FULL-HEIGHT strip over the joint (no top/bottom edge, so it can never show as a rectangle);
#   - the whole upper sky above `elev` degrees (a full-width band, wrap-continuous, so no rectangle either).
# Merge: the LoRA re-renders the whole frame with a slight colour drift, so the generated frame is matched to
# the original per row in Lab, using the untouched columns of that row (sky rows use the offset at the band
# edge), then blended in with wide feathers. Nothing is copied from elsewhere in the image.
# Usage: skyseam.py prep raw.png canvas.png half_width elev_deg
#        skyseam.py merge raw.png generated.png out.png half_width elev_deg     (out is unrolled back)
import sys, numpy as np, cv2
step = sys.argv[1]
raw = cv2.imread(sys.argv[2]); H, W = raw.shape[:2]
hw, elev = int(sys.argv[-2]), float(sys.argv[-1])
row = int(H * (90 - elev) / 180); c = W // 2
base = np.roll(raw, c, 1)
if step == "prep":
    a = base.copy(); a[:, c - hw:c + hw] = (0, 255, 0); a[:row] = (0, 255, 0)
    cv2.imwrite(sys.argv[3], a); print("canvas", sys.argv[3], "strip", 2 * hw, "px, sky above row", row)
elif step == "merge":
    gen = cv2.resize(cv2.imread(sys.argv[3]), (W, H))
    bl = cv2.cvtColor(base, cv2.COLOR_BGR2LAB).astype(np.float32); gl = cv2.cvtColor(gen, cv2.COLOR_BGR2LAB).astype(np.float32)
    keep = np.ones((H, W), bool); keep[:, c - hw - 40:c + hw + 40] = False   # columns untouched by the strip (+margin)
    d = np.zeros((H, 3), np.float32)
    for r in range(row + 16, H):
        d[r] = (bl[r][keep[r]] - gl[r][keep[r]]).mean(0)
    d[:row + 16] = d[row + 16]                                             # sky rows: offset at the band edge
    d = cv2.GaussianBlur(d[:, None, :], (0, 0), sigmaX=0.1, sigmaY=12)[:, 0, :]
    gl += d[:, None, :]
    gen = cv2.cvtColor(np.clip(gl, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32)
    x = np.arange(W); ms = np.clip((hw + 48 - np.abs(x - c + 0.5)) / 96.0, 0, 1)[None, :]   # 96 px horizontal feather
    y = np.arange(H); mk = np.clip((row + 24 - y) / 48.0, 0, 1)[:, None]                   # 48 px vertical feather
    m = np.maximum(ms, mk)[..., None]
    out = base.astype(np.float32) * (1 - m) + gen * m
    cv2.imwrite(sys.argv[4], np.roll(np.clip(out, 0, 255).astype(np.uint8), -c, 1)); print("merged", sys.argv[4])
