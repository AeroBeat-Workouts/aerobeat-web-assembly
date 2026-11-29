# Render a trained splat.ply from novel orbit cameras (elevations x azimuths) -> grid png
import sys, os, math, numpy as np, torch
sys.path.insert(0, os.path.dirname(__file__)); from orbit import orbit
from plyfile import PlyData
from gsplat import rasterization
from PIL import Image
ply, out = sys.argv[1], sys.argv[2]; dist = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0
els = [float(x) for x in (sys.argv[4] if len(sys.argv) > 4 else "0,30,60").split(",")]
azs = [float(x) for x in (sys.argv[5] if len(sys.argv) > 5 else "0,60,120,180,240,300").split(",")]
fov = float(sys.argv[6]) if len(sys.argv) > 6 else 12.4; W = H = 512; dev = "cuda"
v = PlyData.read(ply)["vertex"]; g = lambda n: np.asarray(v[n], np.float32)
m = torch.tensor(np.stack([g("x"), g("y"), g("z")], 1), device=dev)
nrest = len([p for p in v.data.dtype.names if p.startswith("f_rest_")]); K = 1 + nrest // 3; deg = int(round(math.sqrt(K))) - 1
dc = np.stack([g(f"f_dc_{i}") for i in range(3)], 1)[:, None]
rest = np.stack([g(f"f_rest_{i}") for i in range(nrest)], 1).reshape(-1, 3, K - 1).transpose(0, 2, 1) if nrest else np.zeros((len(dc), 0, 3), np.float32)
sh = torch.tensor(np.concatenate([dc, rest], 1), device=dev)
q = torch.nn.functional.normalize(torch.tensor(np.stack([g(f"rot_{i}") for i in range(4)], 1), device=dev), dim=-1)
s = torch.exp(torch.tensor(np.stack([g(f"scale_{i}") for i in range(3)], 1), device=dev)); o = torch.sigmoid(torch.tensor(g("opacity"), device=dev))
f = W / (2 * math.tan(math.radians(fov / 2))); Kmat = torch.tensor([[f, 0, W / 2], [0, f, H / 2], [0, 0, 1]], device=dev)[None]
rows = []
for el in els:
  row = []
  for az in azs:
    c2w = orbit(az, el, dist).astype(np.float32); c2w[:3, 1:3] *= -1
    vm = torch.linalg.inv(torch.tensor(c2w, device=dev))[None]
    rgb, a, _ = rasterization(m, q, s, o, sh, vm, Kmat, W, H, sh_degree=deg, backgrounds=torch.ones(1, 3, device=dev), packed=False, rasterize_mode="antialiased")
    row.append((rgb[0].clamp(0, 1).cpu().numpy() * 255).astype(np.uint8))
  rows.append(np.concatenate(row, 1))
Image.fromarray(np.concatenate(rows, 0)).save(out); print("ok", out, len(m), "deg", deg)
