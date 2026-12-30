"""Seeded 16 kHz mono augmentation. The caller sets the speech/music ratio."""

import numpy as np


RATE = 16_000
# Original bar roots (semitones) and eighth-note accents, kept apart by split.
_PATTERNS = {
    'train': ((0, 5, 3, 7), (0, 3, 4, 6)),
    'val': ((3, 0, 8, 5), (0, 2, 5, 7)),
    'test': ((5, 7, 0, 3), (0, 1, 4, 7)),
}


def _headroom(audio):
    peak = np.max(np.abs(audio), initial=0.0)
    if peak > 0.95:
        audio *= 0.95 / peak
    return audio


def music(samples: int, split: str, seed: int) -> np.ndarray:
    """Render a new instrumental bed for a train, val or test chunk."""
    roots, accents = _PATTERNS[split]
    rng = np.random.default_rng([tuple(_PATTERNS).index(split), int(seed)])
    step = round(RATE * 30 / rng.uniform(96, 156))
    key = rng.uniform(49, 73)
    motif = rng.choice([0, 3, 7, 10, 12, 15], size=16)
    audio = np.zeros(samples, dtype=np.float32)

    # Let notes ring into the next eighth; taper both ends to avoid clicks.
    t = np.arange(2 * step, dtype=np.float32) / RATE
    attack = np.minimum(t * 300, 1) * np.minimum((t[-1] - t) * 80, 1)
    phase = 2 * np.pi * t
    bass = attack * np.exp(-5 * t)
    pluck = attack * np.exp(-rng.uniform(7, 14) * t)
    kick = 0.42 * np.sin(phase * 52 + 19 * (1 - np.exp(-36 * t))) * np.exp(-18 * t)
    hat = 0.09 * np.exp(-80 * t)
    snare = 0.15 * np.exp(-22 * t)
    for i, start in enumerate(range(0, samples, step)):
        root = key * 2 ** (roots[(i // 8) % len(roots)] / 12)
        noise = rng.standard_normal(len(t), dtype=np.float32)
        sound = noise * (snare if i % 4 == 2 else hat)
        if i % 2 == 0:
            sound += kick + 0.24 * bass * np.sin(phase * root)
        if i % 8 in accents:
            tone = phase * (4 * root * 2 ** (int(motif[i % 16]) / 12))
            sound += 0.17 * pluck * (np.sin(tone) + 0.35 * np.sin(2 * tone))
        chunk = audio[start:start + len(t)]
        chunk += sound[:len(chunk)]
    return _headroom(audio)


def device(audio: np.ndarray, seed: int) -> np.ndarray:
    """Apply room reflections, microphone coloration, gain and hiss to a mix."""
    rng = np.random.default_rng(seed)
    dry = np.asarray(audio, dtype=np.float32)
    room = dry.copy()
    for ms in (9, 21, 43, 77, 122):
        delay = round(RATE * ms * rng.uniform(0.8, 1.2) / 1000)
        room[delay:] += dry[:-delay] * (rng.uniform(0.08, 0.28) * np.exp(-ms / 65))

    # Roll off bass with a moving-average subtraction, then soften treble.
    width = int(rng.integers(27, 121))
    low = np.full(width, rng.uniform(-0.95, -0.45) / width, dtype=np.float32)
    low[width // 2] += 1
    rolloff = rng.uniform(0.03, 0.23)
    eq = np.convolve(low, np.array([rolloff, 1 - 2 * rolloff, rolloff], dtype=np.float32))
    if room.size:
        room = np.convolve(room, eq)[len(eq) // 2:len(eq) // 2 + room.size]
    room *= rng.uniform(0.45, 1.6)
    room += rng.standard_normal(room.size, dtype=np.float32) * 10 ** rng.uniform(-4, -2.2)
    return _headroom(room)
