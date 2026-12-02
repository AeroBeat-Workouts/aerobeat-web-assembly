# Mix stems with gains (dB). Usage: python mix.py out.wav file1:gain_db file2:gain_db ...
import sys, numpy as np, soundfile as sf, librosa
out = sys.argv[1]; acc = None
for spec in sys.argv[2:]:
    f, g = spec.rsplit(":", 1)
    y, sr = librosa.load(f, sr=48000, mono=False)
    y = np.atleast_2d(y); y = np.vstack([y, y]) if y.shape[0] == 1 else y
    y = y / (np.sqrt((y ** 2).mean()) + 1e-9) * 0.1 * 10 ** (float(g) / 20)
    acc = y if acc is None else acc[:, :min(acc.shape[1], y.shape[1])] + y[:, :min(acc.shape[1], y.shape[1])]
acc = acc / (np.abs(acc).max() + 1e-9) * 0.9
sf.write(out, acc.T, 48000)
