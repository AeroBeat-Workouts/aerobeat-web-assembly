# Copied unchanged (below this line) from design/theme-concepts/frutiger-aero-360-v4/scripts/seamcheck.py (commit 21ac920); called by checklist.mjs, lines 16 and 18.
# Seam check: after a panorama is applied to the skybox, inspect the equirect wrap joint (heading S,
# bearing 180) at a narrow 30 deg field of view, at the horizon and 15 deg above/below, for smears.
# Writes one sheet and prints the colour step across the joint vs neighbouring columns per row band.
# Usage: seamcheck.py pano.jpg out_sheet.jpg
import sys, numpy as np, cv2
eq = cv2.imread(sys.argv[1]); H, W = eq.shape[:2]
def e2p(yaw, pitch, fov=30, size=640):
    f = 0.5 * size / np.tan(np.radians(fov) / 2)
    xs, ys = np.meshgrid(np.arange(size) - size / 2 + 0.5, np.arange(size) - size / 2 + 0.5)
    d = np.stack([xs, -ys, np.full_like(xs, f)], -1); d /= np.linalg.norm(d, axis=-1, keepdims=True)
    p, y = np.radians(pitch), np.radians(yaw)
    Rx = np.array([[1, 0, 0], [0, np.cos(p), np.sin(p)], [0, -np.sin(p), np.cos(p)]])
    Ry = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    d = d @ Rx.T @ Ry.T
    lon = np.arctan2(d[..., 0], d[..., 2]); lat = np.arcsin(np.clip(d[..., 1], -1, 1))
    mx = ((lon / np.pi + 1) / 2 * W - 0.5).astype(np.float32) % W; my = ((0.5 - lat / np.pi) * H - 0.5).astype(np.float32)
    return cv2.remap(np.concatenate([eq, eq[:, :8]], 1), mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
tiles = [e2p(180, p) for p in (15, 0, -15)]
for t, p in zip(tiles, (15, 0, -15)): cv2.putText(t, f"S pitch {p} fov 30", (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)
cv2.imwrite(sys.argv[2], np.hstack(tiles), [cv2.IMWRITE_JPEG_QUALITY, 88])
a = eq.astype(np.float32)
for y0 in range(0, H, H // 8):
    s = slice(y0, y0 + H // 8)
    edge = np.abs(a[s, 0] - a[s, -1]).mean(); inner = np.abs(a[s, 1:] - a[s, :-1]).mean()
    print(f"rows {y0:4d}-{y0 + H // 8:4d}: joint step {edge:5.1f}  neighbour step {inner:5.1f}  {'CHECK' if edge > 2.5 * inner else 'ok'}")
