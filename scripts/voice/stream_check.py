"""Measure sliding-window wake candidates on held-out synthetic speakers."""
import json
import wave


CONSECUTIVE = 2
SUPPRESSION_STEPS = 25


def triggers(scores, threshold):
    # Two adjacent hits, then suppress another trigger for 25 hops (2 seconds).
    streak = ready = 0
    for i, score in enumerate(scores):
        streak = streak + 1 if score >= threshold else 0
        if streak >= CONSECUTIVE and i >= ready:
            yield i
            ready = i + SUPPRESSION_STEPS


def measure(manifest, size, rate, threshold, predict):
    import torch
    hop = rate * 80 // 1000
    rows = [json.loads(line) for line in manifest.read_text().splitlines()]
    rows = [r for r in rows if r['split'] == 'test']

    def read(row):
        with wave.open(str(manifest.parent / row['path']), 'rb') as wav:
            if (wav.getframerate(), wav.getnchannels(), wav.getsampwidth()) != (rate, 1, 2):
                raise ValueError(row['path'])
            raw = bytearray(wav.readframes(wav.getnframes()))
        return torch.frombuffer(raw, dtype=torch.int16).float() / 32768

    @torch.no_grad()
    def check(audio, noise):
        audio = torch.cat((torch.zeros(size - hop), audio))
        if noise:
            audio.add_(torch.randn_like(audio) * noise).clamp_(-1, 1)
        windows = audio.unfold(0, size, hop)
        scores = (score for batch in windows.split(128) for score in predict(batch))
        return list(triggers(scores, threshold))

    negatives = torch.cat([read(r) for r in rows if r['label'] in ('negative', 'command')])
    seconds = len(negatives) / rate
    report = {}
    for noise in (0, .01):
        count = len(check(negatives, noise))
        result = dict(negativeSeconds=seconds, falseWakes=count, falsePerHour=count * 3600 / seconds)
        for label in ('wake', 'combined'):
            clips = [r for r in rows if r['label'] == label]
            if not clips:
                raise ValueError(f'no held-out {label} clips')
            hits = [check(torch.cat((read(r), torch.zeros(rate))), noise) for r in clips]
            result[label] = dict(total=len(hits), misses=sum(not h for h in hits),
                                 repeats=sum(max(0, len(h) - 1) for h in hits),
                                 firstHitMs=[(h[0] + 1) * 80 if h else None for h in hits])
        report[f'noiseStd{noise}'] = result
    return report
