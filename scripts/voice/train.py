"""Train or evaluate a frozen causal Hey Aero detector. See training.md."""
import argparse
import json
import random
from pathlib import Path

from corpus import fresh_plan, plan, validated
from stream_check import CONSECUTIVE, SUPPRESSION_STEPS
from stream_trial import RATE, STEP, choose, level, mix, read_clip, report, trial

FFT = 512
HOP = 320
DILATIONS = (1, 2, 4, 8, 16, 32)
SAMPLES = FFT + 2 * sum(DILATIONS) * HOP
STEPS = 48
LENGTH = SAMPLES + (STEPS - 1) * STEP
EDGES = [2, 5, 8, 11, 14, 17, 20, 24, 28, 32, 37, 42, 48, 55, 63,
         72, 82, 93, 105, 119, 135, 153, 174, 198, 225]
BATCH = 64
FORMAT = 'aerobeat-wake-tcn-v2'
TIMING = dict(rate=RATE, samples=SAMPLES, step=STEP, consecutive=CONSECUTIVE,
              suppressionSteps=SUPPRESSION_STEPS)


def read_manifest(path, fresh=False):
    rows = [json.loads(line) for line in path.read_text().splitlines()]
    expected = list(fresh_plan()) if fresh else [r for r in plan() if r['split'] != 'test']
    if rows != expected:
        raise ValueError('wrong corpus or generation order')
    return rows


def targets(end):
    # A positive refers to a completed wake in recent history, not the next word.
    # Ignore uncertain trailing silence and the transition back to background.
    if end is None:
        return [0] * STEPS
    def label(delta):
        if 0 <= delta <= RATE // 4:
            return 1
        if -RATE // 5 < delta < RATE // 2:
            return -1
        return 0
    return [label(SAMPLES + i * STEP - end) for i in range(STEPS)]


def load(row, root):
    import numpy as np
    audio = read_clip(root / row['path'])
    active = np.flatnonzero(np.abs(audio) > np.abs(audio).max() * .01)
    audio = audio[active[0]:active[-1] + 1]
    if row['label'] == 'wake' and len(audio) > SAMPLES:
        raise ValueError(f"wake too long for window: {row['path']}")
    return level(audio, .06)


def example(clip, command=None, wake=False):
    import numpy as np
    x = np.zeros(LENGTH, dtype=np.float32)
    end = None
    if wake:
        end = random.randint(SAMPLES + STEP, LENGTH - RATE)
        x[end-len(clip):end] = clip
        if command is not None:
            start = end + random.randint(0, RATE // 10)
            part = command[:LENGTH-start]
            x[start:start+len(part)] = part
    else:
        start = random.randint(0, SAMPLES)
        part = clip[:LENGTH-start]
        x[start:start+len(part)] = part
    return mix(x, 'train', random.randrange(2**31), random.uniform(0, 21)), targets(end)


def detector(device):
    import torch
    from torch import nn
    window = torch.hann_window(FFT, periodic=False, device=device)
    bands = torch.zeros(FFT // 2 + 1, len(EDGES) - 1, device=device)
    for i, (lo, hi) in enumerate(zip(EDGES, EDGES[1:])):
        bands[lo:hi, i] = 1 / (hi - lo)
    layers = []
    channels = len(EDGES) - 1
    for dilation in DILATIONS:
        layers.extend([nn.Conv1d(channels, 64, 3, dilation=dilation), nn.ReLU(), nn.Dropout(.1)])
        channels = 64
    model = nn.Sequential(*layers, nn.Conv1d(channels, 1, 1)).to(device)

    def logits(audio):
        frames = audio.unfold(1, FFT, HOP) * window
        power = torch.fft.rfft(frames).abs().square()
        logs = (power @ bands).clamp_min(1e-6).log()
        # No future frames in normalization or valid convolutions. Index 0
        # ends at SAMPLES, even when scoring an entire minute in one call.
        features = (logs - logs.mean(2, keepdim=True)) / 4
        return model(features.transpose(1, 2))[:, 0, ::STEP // HOP]

    @torch.no_grad()
    def predict(audio):
        return logits(torch.from_numpy(audio).to(device)[None])[0].sigmoid().tolist()

    return model, logits, predict


def fit(rows, root, args, model, logits):
    import numpy as np
    import torch
    from collections import defaultdict
    commands = defaultdict(list)
    train = []
    for row in rows:
        # Natural joins have no known boundary. Use same-speaker splices instead.
        if row['split'] != 'train' or row['label'] == 'combined':
            continue
        clip = load(row, root)
        if row['label'] == 'command':
            commands[row['voice']].append(clip)
        train.append((clip, row['voice'] if row['label'] == 'wake' else None))
    optimizer = torch.optim.AdamW(model.parameters(), lr=.002)
    weight = torch.tensor(16., device=args.device)
    for epoch in range(args.epochs):
        random.shuffle(train)
        for i in range(0, len(train), BATCH):
            batch = []
            for clip, voice in train[i:i+BATCH]:
                if voice:
                    batch.extend([example(clip, wake=True),
                                  example(clip, random.choice(commands[voice]), wake=True)])
                else:
                    batch.append(example(clip))
            audio, labels = zip(*batch)
            x = torch.from_numpy(np.stack(audio)).to(args.device)
            y = torch.tensor(labels, device=args.device, dtype=torch.float32)
            scores = logits(x)
            losses = torch.nn.functional.binary_cross_entropy_with_logits(
                scores, y.clamp_min(0), pos_weight=weight, reduction='none')
            # Mine the strongest adjacent false candidates within training streams only.
            pairs = torch.minimum(scores[:, 1:], scores[:, :-1])
            negative = (y[:, 1:] == 0) & (y[:, :-1] == 0)
            hard = pairs.masked_fill(~negative, -torch.inf).amax(1)
            loss = losses[y >= 0].mean() + .1 * torch.nn.functional.softplus(hard).mean()
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
        print(f'epoch {epoch + 1}: last batch loss {loss.item():.5f}', flush=True)


def frozen(candidate):
    if (not validated(candidate) or candidate.get('format') != FORMAT
            or candidate.get('timing') != TIMING or not candidate.get('weights')):
        raise SystemExit('STOP: expected a frozen, validated timed detector')
    return candidate['threshold']


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--evaluate', type=Path, help='frozen candidate; use fresh test manifest only')
    parser.add_argument('--epochs', type=int, default=30)
    parser.add_argument('--seed', type=int, default=28)
    parser.add_argument('--device', choices=['cpu', 'cuda'], default='cuda')
    args = parser.parse_args()
    if args.epochs < 1 or args.output.exists():
        parser.error('use positive epochs and a new output path')
    if args.evaluate:
        candidate = json.loads(args.evaluate.read_text())
        threshold = frozen(candidate)
    import torch
    torch.manual_seed(args.seed)
    random.seed(args.seed)
    model, logits, predict = detector(args.device)
    root = args.manifest.parent
    if args.evaluate:
        model.load_state_dict({k: torch.tensor(v) for k, v in candidate['weights'].items()})
        model.eval()
        rows = read_manifest(args.manifest, fresh=True)
        result = report(trial(rows, root, 'test', SAMPLES, predict), threshold)
        passed = result['recall'] >= .9 and result['falsePerHour'] < 1
        args.output.write_text(json.dumps(dict(threshold=threshold, test=result, passed=passed), allow_nan=False))
        print(f"test recall={result['recall']} false/hour={result['falsePerHour']}")
        if not passed:
            raise SystemExit('STOP: frozen detector missed held-out targets')
        return

    rows = read_manifest(args.manifest)
    fit(rows, root, args, model, logits)
    model.eval()
    val = trial([r for r in rows if r['split'] == 'val'], root, 'val', SAMPLES, predict)
    args.output.with_suffix('.validation.json').write_text(json.dumps(
        dict(rate=RATE, step=STEP, positives=val[0], negatives=val[1]), allow_nan=False))
    threshold = choose(val)
    result = dict(format=FORMAT, threshold=threshold, val=report(val, threshold), timing=TIMING,
                  weights={k: v.tolist() for k, v in model.state_dict().items()})
    frozen(result)
    args.output.write_text(json.dumps(result, separators=(',', ':'), allow_nan=False) + '\n')
    print(f"validation threshold={threshold} recall={result['val']['recall']} false/hour={result['val']['falsePerHour']}")


if __name__ == '__main__':
    main()
