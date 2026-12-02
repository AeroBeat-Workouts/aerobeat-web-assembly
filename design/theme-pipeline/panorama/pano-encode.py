# Encodes the lossless panorama master to the shipped lossy WebP (q90) without moving the wrap joint.
# No roll, crop or resize. Lossy WebP codes the left and right image edges in separate blocks, so a
# plain q90 encode opens a small step at the joint (localstep.py: outlier in 3-4 of 8 row bands).
# Main cause: the in-loop deblocking filter smooths every inner block edge but never the wrap edge, so
# the joint is the one edge left sharp. This encodes with the filter off (-f 0; New Year's: PSNR 45.29
# vs 45.36 dB, same size). If the joint is still out of range, it nudges only the 6 outermost columns on
# each side and re-encodes, until the decoded joint step matches the master's again; it keeps the encode
# whose joint is within the local range in every band (and the smallest outlier ratio).
# (Canonical copy of aerobeat-theme-new-years/tools/pano-encode.py, which added -f 0 to the Winter Holidays version.)
#   python tools/pano-encode.py <master.webp|png> <out.webp> [cwebp]
# Needs numpy and opencv-python, and cwebp/dwebp (libwebp 1.4.0 was used).
import sys, os, subprocess, tempfile, shutil, numpy as np, cv2

src, out = sys.argv[1], sys.argv[2]
cwebp = sys.argv[3] if len(sys.argv) > 3 else 'cwebp'
dwebp = os.path.join(os.path.dirname(cwebp), 'dwebp') if os.path.dirname(cwebp) else 'dwebp'
tmp = tempfile.mkdtemp()
png = os.path.join(tmp, 'src.png')
if src.endswith('.webp'): subprocess.run([dwebp, '-quiet', src, '-o', png], check=True)
else: shutil.copy(src, png)
S = cv2.imread(png).astype(np.float32); H, W = S.shape[:2]

def joint(x):
    """(bands where the joint step exceeds the 128 column steps beside it, worst joint/local-max ratio)"""
    r = np.roll(x, W // 2, 1); d = np.abs(r[:, 1:] - r[:, :-1]).mean(2); c = W // 2; bad = 0; worst = 0.0
    for y0 in range(0, H, H // 8):
        s = d[y0:y0 + H // 8].mean(0); js = s[c - 1]; loc = np.r_[s[c - 65:c - 1], s[c:c + 64]]
        bad += js > loc.max(); worst = max(worst, js / max(loc.max(), 1e-3))
    return int(bad), float(worst)

w = np.array([0.5, 0.35, 0.22, 0.12, 0.06, 0.03], np.float32)
cur = S.copy(); best = None
for it in range(10):
    if best is not None and best[0][0] == 0: break
    p = os.path.join(tmp, 'in.png'); o = os.path.join(tmp, f'{it}.webp')
    cv2.imwrite(p, np.clip(np.round(cur), 0, 255).astype(np.uint8))
    subprocess.run([cwebp, '-quiet', '-q', '90', '-m', '6', '-f', '0', p, '-o', o], check=True)
    D = cv2.imread(o).astype(np.float32); bad, worst = joint(D)
    print(f'pass {it}: {os.path.getsize(o)} bytes, joint outliers {bad}/8, worst {worst:.2f}')
    if best is None or (bad, worst) < best[0]: best = ((bad, worst), o)
    e = (D[:, 0] - D[:, -1]) - (S[:, 0] - S[:, -1]); e = cv2.blur(e[:, None, :], (1, 9))[:, 0, :]
    for k in range(len(w)): cur[:, k] -= w[k] * e * 0.5; cur[:, W - 1 - k] += w[k] * e * 0.5
shutil.copy(best[1], out); shutil.rmtree(tmp)
print(f'wrote {out}: joint outliers {best[0][0]}/8, worst {best[0][1]:.2f}')
