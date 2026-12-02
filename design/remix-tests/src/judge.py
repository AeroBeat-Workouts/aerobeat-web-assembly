# Style judge: LAION CLAP (larger_clap_music_and_speech, Apache-2.0) zero-shot over style prompts,
# averaged over 10 s windows every 20 s. "chip" high = still sounds like the plain guide render.
# Usage: python judge.py file1 [file2 ...]
import sys, os, numpy as np, librosa, torch
from transformers import ClapModel, ClapProcessor
M = "laion/larger_clap_music_and_speech"
m = ClapModel.from_pretrained(M).to("cuda").eval(); p = ClapProcessor.from_pretrained(M)
T = {"chip": "8-bit chiptune video game music with square waves",
     "edm": "professionally produced EDM festival house with supersaws",
     "orch": "epic orchestral music with brass and strings",
     "rock": "electric guitar rock music with live drums",
     "piano": "solo piano"}
for f in sys.argv[1:]:
    y, _ = librosa.load(f, sr=48000, mono=True)
    W = [y[i:i + 480000] for i in range(48000 * 10, len(y) - 480000, 48000 * 20)]
    i = p(text=list(T.values()), audio=W, sampling_rate=48000, return_tensors="pt", padding=True).to("cuda")
    with torch.no_grad(): pr = m(**i).logits_per_audio.softmax(-1).mean(0).cpu().numpy()
    print(f"STYLE {os.path.basename(f):26s} " + " ".join(f"{k}={v:.2f}" for k, v in zip(T, pr)), flush=True)
