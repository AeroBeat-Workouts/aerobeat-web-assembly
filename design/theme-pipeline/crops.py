# Review crops and numbers for an equirectangular panorama (theme kit checklist lines 1, 3, 4, 8, 9, 12).
# Port of design/theme-concepts/frutiger-aero-360-v2/scripts/crops.py, plus a floor sheet and JSON output.
#   python crops.py pano.(jpg|png|webp) out_prefix
# Writes:
#   <out_prefix>_crops.jpg   10 directions, 90 deg, 512 px: top row N NE E SE S, bottom row SW W NW UP DOWN
#   <out_prefix>_floor.jpg   the floor: 8 headings 45 deg down (N NE E SE / S SW W NW) plus DOWN, 3x3
#   <out_prefix>_seam.jpg    the seam (south, where the image's left and right edges meet), straight on
#   <out_prefix>_sky.jpg     horizon to zenith: N E S W at +10 and +45 deg, then +60 / UP / UP / +60 (line 19)
# Prints one JSON line: seam edge vs inner step, pole row spread, image size.
# North (the way the athlete faces) is the image centre, east is to the right (AeroBeat convention).
import sys, json
import numpy as np, cv2

eq = cv2.imread(sys.argv[1], cv2.IMREAD_COLOR)
if eq is None:
    sys.exit(f"cannot read {sys.argv[1]}")
H, W = eq.shape[:2]
pre = sys.argv[2]


def e2p(yaw, pitch, fov=90, size=512):
    f = 0.5 * size / np.tan(np.radians(fov) / 2)
    xs, ys = np.meshgrid(np.arange(size) - size / 2 + 0.5, np.arange(size) - size / 2 + 0.5)
    d = np.stack([xs, -ys, np.full_like(xs, f)], -1)
    d /= np.linalg.norm(d, axis=-1, keepdims=True)
    p, y = np.radians(pitch), np.radians(yaw)
    Rx = np.array([[1, 0, 0], [0, np.cos(p), np.sin(p)], [0, -np.sin(p), np.cos(p)]])
    Ry = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    d = d @ Rx.T @ Ry.T
    lon = np.arctan2(d[..., 0], d[..., 2])
    lat = np.arcsin(np.clip(d[..., 1], -1, 1))
    mx = ((lon / np.pi + 1) / 2 * W - 0.5).astype(np.float32) % W
    my = ((0.5 - lat / np.pi) * H - 0.5).astype(np.float32)
    big = np.concatenate([eq, eq[:, :8]], 1)
    return cv2.remap(big, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def tile(name, yaw, pitch, fov=90):
    t = e2p(yaw, pitch, fov)
    cv2.putText(t, name, (12, 40), cv2.FONT_HERSHEY_SIMPLEX, 1.2, (0, 0, 0), 6)
    cv2.putText(t, name, (12, 40), cv2.FONT_HERSHEY_SIMPLEX, 1.2, (255, 255, 255), 3)
    return t


names = [("N", 0, 0), ("NE", 45, 0), ("E", 90, 0), ("SE", 135, 0), ("S", 180, 0),
         ("SW", -135, 0), ("W", -90, 0), ("NW", -45, 0), ("UP", 0, 89), ("DOWN", 0, -89)]
tiles = [tile(n, y, p) for n, y, p in names]
sheet = np.vstack([np.hstack(tiles[:5]), np.hstack(tiles[5:])])
cv2.imwrite(pre + "_crops.jpg", sheet, [cv2.IMWRITE_JPEG_QUALITY, 85])

floor = [tile(n + " -45", y, -45) for n, y, _ in names[:8]] + [tiles[9]]
fsheet = np.vstack([np.hstack(floor[0:3]), np.hstack(floor[3:6]), np.hstack(floor[6:9])])
cv2.imwrite(pre + "_floor.jpg", cv2.resize(fsheet, None, fx=0.75, fy=0.75, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 85])

# the sky from horizon to zenith (checklist line 19): row 1 the horizon at N E S W (pitch +10),
# row 2 the same headings 45 deg up, row 3 straight up (UP) between two 60 deg-up views
sky = [tile(n + " +10", y, 10) for n, y in (("N", 0), ("E", 90), ("S", 180), ("W", -90))]
sky += [tile(n + " +45", y, 45) for n, y in (("N", 0), ("E", 90), ("S", 180), ("W", -90))]
sky += [tile("N +60", 0, 60), tile("UP", 0, 89), tile("UP (E)", 90, 89), tile("S +60", 180, 60)]
ssheet = np.vstack([np.hstack(sky[0:4]), np.hstack(sky[4:8]), np.hstack(sky[8:12])])
cv2.imwrite(pre + "_sky.jpg", cv2.resize(ssheet, None, fx=0.75, fy=0.75, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 85])

seam = np.hstack([tile("S (seam) -20", 180, -20, 60), tile("S (seam)", 180, 0, 60), tile("S (seam) +20", 180, 20, 60)])
cv2.imwrite(pre + "_seam.jpg", seam, [cv2.IMWRITE_JPEG_QUALITY, 85])

a = eq.astype(np.float32)
edge = float(np.abs(a[:, 0] - a[:, -1]).mean())
inner = float(np.abs(a[:, 1:] - a[:, :-1]).mean())
top = float(a[:4].std(axis=1).mean())
bot = float(a[-4:].std(axis=1).mean())
print(json.dumps({"file": sys.argv[1], "width": W, "height": H, "seamEdge": round(edge, 2), "seamInner": round(inner, 2),
                  "poleTopStd": round(top, 2), "poleBottomStd": round(bot, 2),
                  "sheets": [pre + "_crops.jpg", pre + "_floor.jpg", pre + "_seam.jpg", pre + "_sky.jpg"]}))
