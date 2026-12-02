# Build a MIDI guide for the "Overworld" workout remix and render it to a plain synth WAV.
# The melody is a hand transcription (note names + beats), not derived from any recording.
# The WAV is only the melody/structure reference fed to ACE-Step 1.5 "cover" mode.
# Usage: python guide.py out_dir [bpm]
import sys, os, math
import numpy as np, soundfile as sf, mido

LEADG = float(os.environ.get("LEADG", "0.22")); CHG = float(os.environ.get("CHG", "0.05"))
SOFT = os.environ.get("TIMBRE") == "soft"
OUT = sys.argv[1]; BPM = float(sys.argv[2]) if len(sys.argv) > 2 else 140.0
SR = 44100; SPB = 60.0 / BPM
os.makedirs(OUT, exist_ok=True)

NOTE = {"C": 0, "Db": 1, "D": 2, "Eb": 3, "E": 4, "F": 5, "Gb": 6, "G": 7, "Ab": 8, "A": 9, "Bb": 10, "B": 11}
def midi(n):
    if n == "r": return None
    return 12 * (int(n[-1]) + 1) + NOTE[n[:-1]]

T = 1 / 3
# Melody bars (Bb major / mixolydian flavour), 4 beats each.
A = [
    [("Bb4", 2), ("F4", 1.5), ("Bb4", .5)],
    [("Bb4", .25), ("C5", .25), ("D5", .25), ("Eb5", .25), ("F5", 3)],
    [("F5", 1), ("F5", .5), ("Gb5", .25), ("Ab5", .25), ("Bb5", 2)],
    [("Bb5", 1), ("Bb5", T), ("Ab5", T), ("Gb5", T), ("Ab5", 1.5), ("Gb5", .5)],
    [("F5", 4)],
]
B1 = [
    [("Eb5", .5), ("Eb5", .25), ("F5", .25), ("Gb5", 2), ("F5", .5), ("Eb5", .5)],
    [("Db5", .5), ("Db5", .25), ("Eb5", .25), ("F5", 2), ("Eb5", .5), ("Db5", .5)],
    [("C5", .5), ("C5", .25), ("D5", .25), ("E5", 2), ("G5", 1)],
    [("F5", .5), ("F4", .25), ("F4", .25), ("F4", .5), ("F4", .25), ("F4", .25), ("F4", .5), ("F4", .5), ("F4", .5), ("r", .5)],
]
B2 = [
    [("Db6", 2), ("C6", 2)],
    [("A5", 2), ("F5", 2)],
    [("Gb5", 2), ("Bb5", 2)],
    [("A5", 2), ("F5", 2)],
    [("Gb5", 2), ("Bb5", 2)],
    [("A5", 2), ("F5", 1), ("D5", 1)],
    [("Eb5", 2), ("Gb5", 2)],
    [("F5", 2), ("Db5", 2)],
    [("Bb4", 1), ("C5", .5), ("C5", .25), ("D5", .25), ("E5", 2)],
    [("F5", .5), ("F4", .25), ("F4", .25), ("F4", .5), ("F4", .25), ("F4", .25), ("F4", .5), ("F4", .5), ("F4", .5), ("r", .5)],
]
# Chord roots per bar (triads), mirrors the melody bars.
CA = ["Bb", "Bb", "Gb", "Ab", "Bb"]
CB1 = ["Ebm", "Db", "C", "F"]
CB2 = ["Gb", "F", "Ebm", "F", "Gb", "Bb", "Ebm", "Db", "C", "F"]
REST = [[("r", 4)]]

def chord(name):
    minor = name.endswith("m"); r = NOTE[name.rstrip("m")]
    return [r, r + (3 if minor else 4), r + 7]

# Song form (bars): intro pad+drums, three A/B passes with a sparse breakdown, outro.
sections = []  # (melody_bars, chord_names, drums_on, label)
sections.append((REST * 8, ["Bb", "Bb", "Gb", "Ab"] * 2, True, "intro"))
for i in range(3):
    sections.append((A + B1 + A + B2, CA + CB1 + CA + CB2, True, f"pass{i+1}"))
    if i == 1:
        sections.append((A, CA, False, "breakdown"))
sections.append((REST * 8, ["Bb", "Gb", "Ab", "Bb"] * 2, True, "outro"))

events_mel, events_chord, drum_bars = [], [], []
bar = 0
for mel, chs, drums, label in sections:
    assert len(mel) == len(chs), label
    for mbar, ch in zip(mel, chs):
        t = bar * 4
        assert abs(sum(d for _, d in mbar) - 4) < 1e-6, (label, mbar)
        for n, d in mbar:
            m = midi(n)
            if m is not None: events_mel.append((t, d, m))
            t += d
        events_chord.append((bar * 4, 4, chord(ch)))
        drum_bars.append(drums)
        bar += 1
NBARS = bar
dur_s = NBARS * 4 * SPB
print(f"bars={NBARS} bpm={BPM} duration={dur_s:.1f}s")

# ---- MIDI file ----
mf = mido.MidiFile(ticks_per_beat=480)
def track(name, prog, ch, evs, base=0):
    tr = mido.MidiTrack(); mf.tracks.append(tr)
    tr.append(mido.MetaMessage("track_name", name=name))
    tr.append(mido.Message("program_change", program=prog, channel=ch))
    msgs = []
    for t, d, ns in evs:
        for n in (ns if isinstance(ns, list) else [ns]):
            msgs.append((round(t * 480), 1, n + base)); msgs.append((round((t + d) * 480) - 10, 0, n + base))
    msgs.sort(key=lambda x: (x[0], x[1]))
    last = 0
    for tick, on, n in msgs:
        tr.append(mido.Message("note_on" if on else "note_off", note=n, velocity=96 if on else 0, channel=ch, time=tick - last)); last = tick
tm = mido.MidiTrack(); mf.tracks.append(tm); tm.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(BPM)))
track("Lead", 81, 0, events_mel)
track("Chords", 89, 1, events_chord, base=60)
track("Bass", 38, 2, [(t, d, c[0]) for t, d, c in events_chord], base=36)
mf.save(os.path.join(OUT, "overworld-guide.mid"))

# ---- simple synth render ----
N = int(dur_s * SR) + SR
mix = np.zeros(N)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def env(n, a=0.005, r=0.05):
    e = np.ones(n); na = max(1, int(a * SR)); nr = max(1, min(n // 2, int(r * SR)))
    e[:na] = np.linspace(0, 1, na); e[-nr:] = np.linspace(1, 0, nr); return e
def saw(f, n, det=0.0):
    t = np.arange(n) / SR
    if SOFT:  # flute/pad-like: sine + soft 2nd/3rd harmonics, slight vibrato
        ph = 2 * np.pi * f * t + 0.004 * f / 5.5 * np.sin(2 * np.pi * 5.5 * t)
        return np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    return sum(2 * ((t * f * (1 + d)) % 1) - 1 for d in (-det, 0, det)) / (3 if det else 1)
for t, d, m in events_mel:
    s = int(t * SPB * SR); n = int(d * SPB * SR * 0.92)
    mix[s:s + n] += LEADG * saw(hz(m), n, 0.004) * env(n)
for t, d, c in events_chord:
    s = int(t * SPB * SR); n = int(d * SPB * SR)
    for k in c: mix[s:s + n] += CHG * saw(hz(k + 60), n, 0.006) * env(n, 0.05, 0.2)
    for b in range(8):  # eighth-note pumping bass
        bs = s + int(b * 0.5 * SPB * SR); bn = int(0.45 * SPB * SR)
        mix[bs:bs + bn] += 0.18 * np.sign(np.sin(2 * np.pi * hz(c[0] + 36) * np.arange(bn) / SR)) * env(bn, 0.002, 0.03)
kick_n = int(0.25 * SR); tk = np.arange(kick_n) / SR
kick = np.sin(2 * np.pi * (50 + 120 * np.exp(-tk * 30)) * tk) * np.exp(-tk * 12)
hat_n = int(0.04 * SR); rng = np.random.default_rng(1)
hat = rng.standard_normal(hat_n) * np.exp(-np.arange(hat_n) / SR * 90)
clap_n = int(0.12 * SR); clap = rng.standard_normal(clap_n) * np.exp(-np.arange(clap_n) / SR * 25)
for b, on in enumerate(drum_bars):
    if not on: continue
    for beat in range(4):
        s = int((b * 4 + beat) * SPB * SR)
        mix[s:s + kick_n] += 0.55 * kick
        h = int((b * 4 + beat + 0.5) * SPB * SR); mix[h:h + hat_n] += 0.08 * hat
        if beat in (1, 3): mix[s:s + clap_n] += 0.15 * clap
mix = mix[: int(dur_s * SR)]
mix = np.tanh(mix * 1.2); mix /= np.max(np.abs(mix)) + 1e-9; mix *= 0.89
sf.write(os.path.join(OUT, "overworld-guide.wav"), np.stack([mix, mix], 1), SR, subtype="PCM_16")
print("wrote", OUT)
