"""Train a small Hey Aero detector from isolated synthetic clips. See training.md."""
import argparse
import json
import random
import wave
from pathlib import Path

RATE = 16000
FFT = 512
HOP = 320
FRAMES = 104
SAMPLES = FFT + (FRAMES - 1) * HOP
EDGES = [2, 5, 8, 11, 14, 17, 20, 24, 28, 32, 37, 42, 48, 55, 63,
         72, 82, 93, 105, 119, 135, 153, 174, 198, 225]
FLOOR = 1e-6
DIVISOR = 4
BATCH = 128


def read_manifest(path):
    splits = {'train': [], 'val': [], 'test': []}
    voices = {}
    for line in path.read_text().splitlines():
        row = json.loads(line)
        split, voice = row['split'], row['voice']
        if voices.setdefault(voice, split) != split:
            raise ValueError(f'voice spans splits: {voice}')
        if row['label'] == 'combined':
            continue
        label = {'wake': 1, 'negative': 0, 'command': 0}[row['label']]
        splits[split].append((path.parent / row['path'], label))
    for split, rows in splits.items():
        if {label for _, label in rows} != {0, 1}:
            raise ValueError(f'{split} requires both classes')
    return splits


def metrics(scores, labels, threshold):
    positives = sum(labels)
    misses = sum(y and s < threshold for s, y in zip(scores, labels))
    false = sum(not y and s >= threshold for s, y in zip(scores, labels))
    return dict(positives=positives, negatives=len(labels) - positives,
                misses=misses, falsePositives=false)


def calibrate(scores, labels):
    def cost(t):
        m = metrics(scores, labels, t)
        fp = m['falsePositives']
        return m['misses'] * m['negatives'] + fp * m['positives'], fp, abs(t - .5)
    return min((i / 100 for i in range(1, 100)), key=cost)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--epochs', type=int, default=30)
    parser.add_argument('--seed', type=int, default=28)
    parser.add_argument('--device', choices=['cpu', 'cuda'], default='cuda')
    args = parser.parse_args()
    if args.epochs < 1:
        parser.error('epochs must be positive')
    splits = read_manifest(args.manifest)

    import torch
    from torch import nn
    torch.manual_seed(args.seed)
    random.seed(args.seed)
    device = args.device
    window = torch.hann_window(FFT, periodic=False, device=device)
    bands = torch.zeros(FFT // 2 + 1, len(EDGES) - 1, device=device)
    for i, (lo, hi) in enumerate(zip(EDGES, EDGES[1:])):
        bands[lo:hi, i] = 1 / (hi - lo)

    def features(audio):
        frames = audio.unfold(1, FFT, HOP) * window
        power = torch.fft.rfft(frames).abs().square()
        logs = (power @ bands).clamp_min(FLOOR).log()
        return ((logs - logs.mean((1, 2), keepdim=True)) / DIVISOR).transpose(1, 2)

    def load(row):
        path, label = row
        with wave.open(str(path), 'rb') as wav:
            if (wav.getframerate(), wav.getnchannels(), wav.getsampwidth()) != (RATE, 1, 2):
                raise ValueError(f'expected 16 kHz mono PCM16: {path}')
            pcm = bytearray(wav.readframes(wav.getnframes()))
        audio = torch.frombuffer(pcm, dtype=torch.int16).float() / 32768
        # Remove synthesis padding, not quiet speech inside the utterance.
        active = (audio.abs() > audio.abs().max() * .01).nonzero().flatten()
        if not len(active):
            raise ValueError(f'silent input: {path}')
        audio = audio[active[0]:active[-1] + 1].clone()
        if label and len(audio) > SAMPLES:
            raise ValueError(f'wake too long for window: {path}')
        return audio, label

    def batch(rows, augment):
        x = torch.zeros(len(rows), SAMPLES)
        for i, (clip, _) in enumerate(rows):
            slack = SAMPLES - len(clip)
            # Random pad for short clips, random crop for long negatives.
            offset = random.randint(min(slack, 0), max(slack, 0)) if augment else slack // 2
            start = max(0, offset)
            x[i, start:start + len(clip)] = clip[max(0, -offset):max(0, -offset) + SAMPLES]
        x = x.to(device)
        if augment:
            x *= torch.empty(len(rows), 1, device=device).uniform_(.25, 1.4)
            noise = torch.empty_like(x[:, :1]).uniform_(-4, -1.7)
            x = (x + torch.randn_like(x) * 10 ** noise).clamp(-1, 1)
        return features(x)

    model = nn.Sequential(
        nn.Conv1d(len(EDGES) - 1, 24, 5, padding=2), nn.ReLU(), nn.MaxPool1d(2),
        nn.Conv1d(24, 24, 5, padding=2), nn.ReLU(), nn.MaxPool1d(2),
        nn.Flatten(), nn.Dropout(.25), nn.Linear(24 * (FRAMES // 4), 1),
    ).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=.002)
    train = [load(row) for row in splits['train']]
    positives = [row for row in train if row[1]]
    negatives = [row for row in train if not row[1]]
    for epoch in range(args.epochs):
        rows = negatives + random.choices(positives, k=len(negatives))
        random.shuffle(rows)
        for i in range(0, len(rows), BATCH):
            chunk = rows[i:i + BATCH]
            y = torch.tensor([label for _, label in chunk], device=device, dtype=torch.float32)
            logits = model(batch(chunk, True)).flatten()
            loss = nn.functional.binary_cross_entropy_with_logits(logits, y)
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
        print(f'epoch {epoch + 1}: last batch loss {loss.item():.5f}', flush=True)

    @torch.no_grad()
    def evaluate(rows):
        scores = []
        for i in range(0, len(rows), BATCH):
            x = batch([load(row) for row in rows[i:i + BATCH]], False)
            scores.extend(model(x).flatten().sigmoid().tolist())
        return scores, [label for _, label in rows]

    model.eval()
    val = evaluate(splits['val'])
    threshold = calibrate(*val)
    test = evaluate(splits['test'])
    # Evaluate full, untrimmed recordings separately from the centered-clip check.
    # Keep test voices out of tuning. No recognition or microphone claim here.
    from stream_check import measure
    stream = measure(args.manifest, SAMPLES, RATE, threshold,
                     lambda x: model(features(x.to(device))).flatten().sigmoid().tolist())
    result = dict(format='aerobeat-wake-v1', threshold=threshold,
                  frontend=dict(sampleRate=RATE, samples=SAMPLES, fftSize=FFT, hop=HOP,
                                frames=FRAMES, window=window.tolist(), edges=EDGES,
                                powerFloor=FLOOR, logDivisor=DIVISOR),
                  layers=[dict(type=kind, weight=model[i].weight.detach().tolist(),
                               bias=model[i].bias.detach().tolist())
                          for i, kind in [(0, 'convReluPool'), (3, 'convReluPool'), (-1, 'denseSigmoid')]])
    args.output.write_text(json.dumps(result, separators=(',', ':'), allow_nan=False) + '\n')
    print(json.dumps(dict(threshold=threshold, val=metrics(*val, threshold),
                          test=metrics(*test, threshold), stream=stream), allow_nan=False))


if __name__ == '__main__':
    main()
