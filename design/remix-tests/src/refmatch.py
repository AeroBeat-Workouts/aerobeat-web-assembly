# Melody/harmony match against the real reference recording (same timeline: cover mode keeps timing).
# chroma_cos = mean frame cosine of CQT chroma (smoothed 0.5 s); control = same vs. reference shifted by
# 3/6/9 semitones (chance level). Usage: python refmatch.py ref.wav out1.flac [...]
import sys, os, numpy as np, librosa
SR = 22050
def chroma(f):
    y, _ = librosa.load(f, sr=SR, mono=True)
    C = librosa.feature.chroma_cqt(y=y, sr=SR, hop_length=512)
    C = np.apply_along_axis(lambda r: np.convolve(r, np.ones(21) / 21, "same"), 1, C)
    return C / (np.linalg.norm(C, axis=0, keepdims=True) + 1e-9), y
R, _ = chroma(sys.argv[1])
def cos(A, B):
    n = min(A.shape[1], B.shape[1]); return float(np.mean(np.sum(A[:, :n] * B[:, :n], 0)))
for f in sys.argv[2:]:
    C, y = chroma(f)
    m = cos(C, R); ctl = np.mean([cos(C, np.roll(R, k, 0)) for k in (3, 6, 9)])
    o = librosa.onset.onset_strength(y=y, sr=SR); ac = librosa.autocorrelate(o, max_size=200)
    tempo = float(np.atleast_1d(librosa.beat.beat_track(onset_envelope=o, sr=SR)[0])[0])
    print(f"REF {os.path.basename(f):30s} chroma_cos={m:.3f} control={ctl:.3f} lift={m-ctl:+.3f} tempo={tempo:.0f}", flush=True)
