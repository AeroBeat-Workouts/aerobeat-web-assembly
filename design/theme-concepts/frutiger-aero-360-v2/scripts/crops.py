# Review crops for a panorama: 8 compass headings + up + down (90 deg, 512 px) in one contact sheet,
# plus seam and pole metrics. Usage: python crops.py pano.png out_prefix
import sys, numpy as np, cv2
eq = cv2.imread(sys.argv[1]); H, W = eq.shape[:2]; pre = sys.argv[2]
def e2p(yaw, pitch, fov=90, size=512):
    f = 0.5 * size / np.tan(np.radians(fov) / 2)
    xs, ys = np.meshgrid(np.arange(size) - size / 2 + 0.5, np.arange(size) - size / 2 + 0.5)
    d = np.stack([xs, -ys, np.full_like(xs, f)], -1); d /= np.linalg.norm(d, axis=-1, keepdims=True)
    p, y = np.radians(pitch), np.radians(yaw)
    Rx = np.array([[1, 0, 0], [0, np.cos(p), np.sin(p)], [0, -np.sin(p), np.cos(p)]])
    Ry = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    d = d @ Rx.T @ Ry.T
    lon = np.arctan2(d[..., 0], d[..., 2]); lat = np.arcsin(np.clip(d[..., 1], -1, 1))
    mx = ((lon / np.pi + 1) / 2 * W - 0.5).astype(np.float32) % W; my = ((0.5 - lat / np.pi) * H - 0.5).astype(np.float32)
    big = np.concatenate([eq, eq[:, :8]], 1)
    return cv2.remap(big, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
names = [("N", 0, 0), ("NE", 45, 0), ("E", 90, 0), ("SE", 135, 0), ("S", 180, 0), ("SW", -135, 0), ("W", -90, 0), ("NW", -45, 0), ("UP", 0, 89), ("DOWN", 0, -89)]
tiles = []
for n, y, p in names:
    t = e2p(y, p); cv2.putText(t, n, (12, 40), cv2.FONT_HERSHEY_SIMPLEX, 1.2, (255, 255, 255), 3); tiles.append(t)
sheet = np.vstack([np.hstack(tiles[:5]), np.hstack(tiles[5:])])
cv2.imwrite(pre + "_crops.jpg", sheet, [cv2.IMWRITE_JPEG_QUALITY, 85])
a = eq.astype(np.float32)
edge = float(np.abs(a[:, 0] - a[:, -1]).mean()); inner = float(np.abs(a[:, 1:] - a[:, :-1]).mean())
top = float(a[:4].std(axis=1).mean()); bot = float(a[-4:].std(axis=1).mean())
print(f"{sys.argv[1]} seam edge {edge:.1f} vs inner {inner:.1f}; pole row std top {top:.1f} bottom {bot:.1f}")
