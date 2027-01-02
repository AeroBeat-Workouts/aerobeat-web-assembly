"""Train a compact Hey Aero detector from the round-two corpus. See training.md."""
import argparse
import json
import random
from pathlib import Path

import numpy as np
from acoustics import RATE
from corpus import plan
from stream_trial import STEP, choose, level, mix, read_clip, report, trial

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
    rows = [json.loads(line) for line in path.read_text().splitlines()]
    if rows != list(plan()):
        raise ValueError('expected complete round-two corpus in generation order')
    return {s: [r for r in rows if r['split'] == s] for s in ('train', 'val', 'test')}


def load(row, root):
    path = root / row['path']
    audio = read_clip(path)
    active = np.flatnonzero(np.abs(audio) > np.abs(audio).max() * .01)
    audio = audio[active[0]:active[-1] + 1]
    if row['label'] == 'wake' and len(audio) > SAMPLES:
        raise ValueError(f'wake too long for window: {path}')
    return level(audio, .06), row['label']


def example(clip, label):
    # Keep the entire isolated wake. For combined speech always keep the onset.
    if label == 'combined':
        offset = random.randint(0, max(0, SAMPLES - int(1.45 * RATE)))
    else:
        slack = SAMPLES - len(clip)
        offset = random.randint(min(slack, 0), max(slack, 0))
    x = np.zeros(SAMPLES, dtype=np.float32)
    start = max(0, offset)
    part = clip[max(0, -offset):max(0, -offset) + SAMPLES - start]
    x[start:start + len(part)] = part
    return mix(x, 'train', random.randrange(2**31), random.uniform(0, 21))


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
    root = args.manifest.parent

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

    model = nn.Sequential(
        nn.Conv1d(len(EDGES) - 1, 24, 5, padding=2), nn.ReLU(), nn.MaxPool1d(2),
        nn.Conv1d(24, 24, 5, padding=2), nn.ReLU(), nn.MaxPool1d(2),
        nn.Flatten(), nn.Dropout(.25), nn.Linear(24 * (FRAMES // 4), 1),
    ).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=.002)
    train = [load(row, root) for row in splits['train']]
    for epoch in range(args.epochs):
        random.shuffle(train)
        for i in range(0, len(train), BATCH):
            chunk = train[i:i + BATCH]
            x = torch.from_numpy(np.stack([example(*row) for row in chunk])).to(device)
            y = torch.tensor([label in ('wake', 'combined') for _, label in chunk],
                             device=device, dtype=torch.float32)
            logits = model(features(x)).flatten()
            loss = nn.functional.binary_cross_entropy_with_logits(logits, y)
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
        print(f'epoch {epoch + 1}: last batch loss {loss.item():.5f}', flush=True)

    @torch.no_grad()
    def predict(audio):
        windows = torch.from_numpy(audio).to(device).unfold(0, SAMPLES, STEP)
        return [score for x in windows.split(BATCH)
                for score in model(features(x)).flatten().sigmoid().tolist()]

    model.eval()
    val = trial(splits['val'], root, 'val', SAMPLES, predict)
    args.output.with_suffix('.validation.json').write_text(json.dumps(
        dict(rate=RATE, step=STEP, positives=val[0], negatives=val[1]), allow_nan=False))
    threshold = choose(val)
    result = dict(format='aerobeat-wake-v1', threshold=threshold, val=report(val, threshold),
                  frontend=dict(sampleRate=RATE, samples=SAMPLES, fftSize=FFT, hop=HOP,
                                frames=FRAMES, window=window.tolist(), edges=EDGES,
                                powerFloor=FLOOR, logDivisor=DIVISOR),
                  layers=[dict(type=kind, weight=model[i].weight.detach().tolist(),
                               bias=model[i].bias.detach().tolist())
                          for i, kind in [(0, 'convReluPool'), (3, 'convReluPool'), (-1, 'denseSigmoid')]])
    args.output.write_text(json.dumps(result, separators=(',', ':'), allow_nan=False) + '\n')
    print(json.dumps(dict(threshold=threshold, val=result['val']), allow_nan=False))


if __name__ == '__main__':
    main()
