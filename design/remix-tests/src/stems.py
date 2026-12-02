# Demucs (MIT code; htdemucs weights MIT per facebookresearch/demucs) stem split via API + soundfile.
# Usage: python stems.py in.wav outdir [model]
import sys, os, torch, soundfile as sf, numpy as np
from demucs.pretrained import get_model
from demucs.apply import apply_model
inp, out = sys.argv[1], sys.argv[2]; name = sys.argv[3] if len(sys.argv) > 3 else "htdemucs_ft"
os.makedirs(out, exist_ok=True)
m = get_model(name).cuda().eval()
y, sr = sf.read(inp, dtype="float32", always_2d=True); assert sr == m.samplerate, sr
x = torch.from_numpy(y.T).cuda(); ref = x.mean(0); x = (x - ref.mean()) / ref.std()
with torch.no_grad(): s = apply_model(m, x[None], device="cuda", shifts=1, split=True, overlap=0.25)[0]
s = s * ref.std() + ref.mean()
for i, n in enumerate(m.sources):
    sf.write(os.path.join(out, n + ".wav"), s[i].cpu().numpy().T, sr)
    print("STEM", n, float(s[i].pow(2).mean().sqrt()))
