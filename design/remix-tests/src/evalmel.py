# Objective melody-adherence check: how strongly the guide's lead-melody pitch class shows up
# in the generated audio's chroma, frame by frame (same tempo/length, so no alignment needed).
# Usage: python evalmel.py guide.mid file1.flac [file2 ...]  -> prints table, writes <file>.png spectrograms
import sys, numpy as np, librosa, mido, os
import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
mid = mido.MidiFile(sys.argv[1]); SR = 22050; HOP = 512
def lead_notes(mf):
    tempo = 500000; notes = []; on = {}
    tr = [t for t in mf.tracks if any(getattr(m, "name", "") == "Lead" for m in t)][0]
    for t in mf.tracks:
        for m in t:
            if m.type == "set_tempo": tempo = m.tempo
    tick = 0
    for m in tr:
        tick += m.time
        sec = mido.tick2second(tick, mf.ticks_per_beat, tempo)
        if m.type == "note_on" and m.velocity > 0: on[m.note] = sec
        elif m.type in ("note_off", "note_on") and m.note in on: notes.append((on.pop(m.note), sec, m.note))
    return notes
notes = lead_notes(mid)
for f in sys.argv[2:]:
    y, _ = librosa.load(f, sr=SR, mono=True)
    C = librosa.feature.chroma_cqt(y=y, sr=SR, hop_length=HOP)
    C = C / (C.max(0, keepdims=True) + 1e-9)
    def score(shift):
      hits=[]; top=[]
      for s, e, n in notes:
        a, b = int(s * SR / HOP), int(e * SR / HOP)
        if b <= a or b > C.shape[1]: continue
        seg = C[:, a:b].mean(1); k=(n+shift)%12
        hits.append(seg[k]); top.append(np.argmax(seg) == k)
      return np.mean(hits), np.mean(top)
    hs, tp = score(0); ctrl = np.mean([score(k)[0] for k in (1,3,6,8,10)])
    rms = librosa.feature.rms(y=y)[0]
    if 'G' not in globals():
        gy,_ = librosa.load(os.path.join(os.path.dirname(sys.argv[1]), 'overworld-guide.wav'), sr=SR, mono=True)
        globals()['G'] = librosa.feature.mfcc(y=gy, sr=SR, n_mfcc=20)[1:]
    M = librosa.feature.mfcc(y=y, sr=SR, n_mfcc=20)[1:]; n=min(M.shape[1], G.shape[1])
    a_, b_ = M[:, :n], G[:, :n]
    H,Pp = librosa.effects.hpss(y[:SR*60]); perc = 10*np.log10((Pp**2).sum()/((H**2).sum()+1e-9))
    Sf = np.abs(librosa.stft(y[:SR*60])); fr = librosa.fft_frequencies(sr=SR); air = 10*np.log10(Sf[fr>6000].sum()/Sf.sum())
    copy = np.mean(np.sum(a_*b_,0)/(np.linalg.norm(a_,axis=0)*np.linalg.norm(b_,axis=0)+1e-9))
    print(f"{os.path.basename(f):28s} dur={len(y)/SR:6.1f}s melody={hs:.3f} control={ctrl:.3f} lift={hs-ctrl:+.3f} top={tp:.2f} guide_copy={copy:.2f} perc_db={perc:.1f} air_db={air:.1f} rms_db={20*np.log10(rms.mean()+1e-9):.1f}")
    S = librosa.power_to_db(librosa.feature.melspectrogram(y=y[: SR * 40], sr=SR, n_mels=128), ref=np.max)
    plt.figure(figsize=(12, 3)); plt.imshow(S, origin="lower", aspect="auto", cmap="magma"); plt.title(os.path.basename(f) + " (first 40 s)"); plt.tight_layout(); plt.savefig(f + ".png", dpi=70); plt.close()
