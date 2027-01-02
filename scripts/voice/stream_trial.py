"""Music-backed synthetic streaming trial. Never select a threshold on test."""
from collections import defaultdict
import wave

from stream_check import triggers

RATE = 16_000
STEP = RATE * 80 // 1000


def read_clip(path):
    import numpy as np
    with wave.open(str(path), 'rb') as wav:
        if (wav.getframerate(), wav.getnchannels(), wav.getsampwidth()) != (RATE, 1, 2):
            raise ValueError(f'expected mono 16 kHz PCM16: {path}')
        n = wav.getnframes()
        x = np.frombuffer(wav.readframes(n), dtype='<i2').astype(np.float32) / 32768
    if len(x) != n or not x.any():
        raise ValueError(f'empty or truncated clip: {path}')
    return x


def level(x, rms):
    import numpy as np
    return x * (rms / max(float(np.sqrt(np.mean(x * x))), 1e-6))


def mix(speech, split, seed, db):
    from acoustics import device, music
    bed = music(len(speech), split, seed)
    return device(speech + level(bed, .06 * 10 ** (-db / 20)), seed)


def trial(rows, root, split, size, predict):
    """Score continuous one-minute blocks without resetting history at joins."""
    import numpy as np
    if split not in ('val', 'test') or any(r['split'] != split for r in rows):
        raise ValueError('wrong stream split')
    rng = np.random.default_rng(431 if split == 'val' else 557)
    negatives = [level(read_clip(root / r['path']), .06) for r in rows
                 if r['label'] in ('command', 'negative')]
    if not negatives:
        raise ValueError('no negative speech')
    positives = []
    for i, row in enumerate(rows):
        if row['label'] not in ('wake', 'combined'):
            continue
        clip = read_clip(root / row['path'])
        active = np.flatnonzero(np.abs(clip) > np.abs(clip).max() * .01)
        lead = int(rng.integers(size, size + RATE))
        speech = np.pad(level(clip, .06), (lead, RATE))
        db = int(rng.choice([3, 9, 15]))
        x = mix(speech, split, 10000 + i, db)
        scores = predict(x)
        # The first complete window ends at size. Never credit a late command hit.
        onset = lead + int(active[0])
        end = lead + int(active[-1]) + 1
        if row['label'] == 'combined':
            end = min(end, onset + RATE * 12 // 10)
        positives.append((row['voice'], row['label'], db, size - onset,
                          end - onset + RATE // 4, scores))
    if not positives:
        raise ValueError('no wake speech')

    minutes = 60 if split == 'val' else 240
    history = np.zeros(size - STEP, dtype=np.float32)
    scores = []
    remaining = np.empty(0, dtype=np.float32)
    order = []
    for minute in range(minutes):
        chunks = [remaining]
        length = len(remaining)
        while length < 60 * RATE:
            if not order:
                order = list(rng.permutation(len(negatives)))
            clip = negatives[order.pop()]
            gap = np.zeros(int(rng.integers(RATE // 4, 3 * RATE)), dtype=np.float32)
            chunks.extend((gap, clip))
            length += len(gap) + len(clip)
        raw = np.concatenate(chunks)
        remaining = raw[60 * RATE:]
        x = mix(raw[:60 * RATE], split, minute, (3, 9, 15)[minute % 3])
        block = np.concatenate((history, x))
        history = block[-(size - STEP):].copy()
        batch = predict(block)
        if len(batch) != 60 * RATE // STEP:
            raise ValueError('wrong prediction cadence')
        scores.extend(batch)
    return positives, scores


def report(data, threshold):
    positives, negatives = data
    hours = len(negatives) * STEP / (3600 * RATE)
    false = sum(1 for _ in triggers(negatives, threshold))
    groups = defaultdict(lambda: dict(total=0, misses=0, repeats=0, outside=0, firstHitMs=[]))
    for voice, label, db, offset, deadline, scores in positives:
        hits = [offset + i * STEP for i in triggers(scores, threshold)]
        valid = [t for t in hits if RATE // 4 <= t <= deadline]
        for key in ('all', voice, label, f'{db}dB'):
            g = groups[key]
            g['total'] += 1
            g['misses'] += not valid
            g['outside'] += len(hits) - len(valid)
            g['repeats'] += max(0, len(valid) - 1)
            if valid:
                g['firstHitMs'].append(round(valid[0] * 1000 / RATE))
    recall = 1 - groups['all']['misses'] / len(positives)
    return dict(hours=hours, falseWakes=false, falsePerHour=false / hours,
                recall=recall, groups=dict(groups))


def choose(validation):
    """Return no threshold rather than advancing an unusable detector."""
    eligible = []
    for t in [i / 100 for i in range(1, 100)] + [.995, .999, .9999]:
        m = report(validation, t)
        if m['recall'] >= .9 and m['falsePerHour'] < 1:
            eligible.append((m['falseWakes'], -m['recall'], t))
    if not eligible:
        raise SystemExit('STOP: no validation threshold meets both wake targets')
    return min(eligible)[2]
