"""Plan or render the round-two preset-only corpus. See corpus.md."""
import argparse
import json
from pathlib import Path
import random

from generate import VOICES, load_model, write_clip
from phrases import COMMANDS, NEAR, TALK, prompts


ACCENTS = {name: accent for group in VOICES.values() for name, accent in group.items()}
SPLITS = {
    'train': (*VOICES['train'], *VOICES['test'], 'piper-0', 'piper-1', 'piper-2'),
    'val': (*VOICES['val'], 'piper-3'),
    'test': ('piper-4', 'piper-5', 'piper-6'),
}
# Qwen delivery instruction -> Piper phoneme duration multiplier.
DELIVERIES = {'naturally': 1.0, 'briskly': 0.93, 'deliberately': 1.07}
RATES = (85, 95, 100, 105, 115)


def plan():
    rng = random.Random(28)
    wakes = [p['text'] for p in prompts() if p['label'] == 'wake']
    groups = (
        *(('wake', [wake], 15) for wake in wakes),
        ('combined', [f'Hey Aero {c}.' for c in COMMANDS], 45),
        ('combined', [f'Hey Aero, {c}.' for c in COMMANDS], 45),
        ('negative', NEAR, 60), ('negative', TALK, 45), ('command', COMMANDS, 45),
    )
    for split, voices in SPLITS.items():
        for voice in voices:
            index = 0
            for label, texts, count in groups:
                # Balance every delivery/rate pair within each phrase family.
                settings = [(style, rate) for style in DELIVERIES for rate in RATES]
                settings *= count // len(settings)
                rng.shuffle(settings)
                offset = rng.randrange(len(texts))
                for i, (style, rate) in enumerate(settings):
                    key = f'{voice}-{index:03}'
                    yield dict(id=key, path=f'{key}.wav', voice=voice, split=split,
                               text=texts[(offset + i) % len(texts)], label=label,
                               speed=rate / 100, delivery=style)
                    index += 1


def render(row, qwen, piper, path):
    voice, style = row['voice'], row['delivery']
    if voice in ACCENTS:
        clips, sr = qwen.generate_custom_voice(
            text=row['text'], language='English', speaker=voice,
            instruct=f'Speak {style} in {ACCENTS[voice]} English.')
        samples = clips[0]
    else:
        import numpy as np
        from piper import SynthesisConfig
        config = SynthesisConfig(speaker_id=int(voice.split('-')[1]),
                                 length_scale=DELIVERIES[style])
        chunks = piper.synthesize(row['text'], syn_config=config)
        samples = np.concatenate([chunk.audio_float_array for chunk in chunks])
        sr = piper.config.sample_rate
    write_clip(path, samples, sr, round(row['speed'] * 100))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--dry-run', action='store_true')
    parser.add_argument('--qwen', type=Path, help='local CustomVoice snapshot directory')
    parser.add_argument('--piper', type=Path, help='local en_US-libritts-high.onnx')
    args = parser.parse_args()
    if args.dry_run:
        if args.qwen or args.piper:
            parser.error('omit model paths for --dry-run')
    else:
        if not args.qwen or not args.qwen.is_dir():
            parser.error('provide a local --qwen directory')
        if not args.piper or not args.piper.is_file() or not Path(f'{args.piper}.json').is_file():
            parser.error('provide a local --piper model with adjacent .onnx.json config')
        from piper import PiperVoice
        piper = PiperVoice.load(str(args.piper))
        qwen = load_model(args.qwen)

    args.output.mkdir(parents=True, exist_ok=False)
    name = 'preview.jsonl' if args.dry_run else 'manifest.jsonl'
    with (args.output / name).open('x', encoding='utf-8') as manifest:
        for row in plan():
            if not args.dry_run:
                render(row, qwen, piper, args.output / row['path'])
            print(json.dumps(row), file=manifest, flush=True)


if __name__ == '__main__':
    main()
