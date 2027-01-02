"""Plan preset speech or render a validation-gated fresh test. See corpus.md."""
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
    yield from schedule(rng, groups, SPLITS, RATES, '')


# Keep the approved test speakers, but change both synthesis and playback timing.
FRESH_LENGTHS = {'naturally': 1.02, 'briskly': 0.96, 'deliberately': 1.10}
FRESH_COMMANDS = (
    'go back', 'scroll up a bit', 'scroll down please', 'next song',
    'previous song', 'go home', 'open settings', 'play this one', 'show more',
    'retry that', 'continue please', 'open experiments', 'start boxing',
    'switch to flow', 'select mixed', 'move left', 'move right', 'cancel that',
)


def fresh_plan():
    near = ('Hey Ari', 'Hey Erin', 'Hey Errol', 'Hey Harold', 'Hey Arrowhead',
            'Hey air traffic', 'Hey are we late?', 'Hey over here', 'Grey arrow',
            'A row of chairs', 'They wrote back', 'Where did the air go?',
            'Hey wait', 'Aero mode', 'Hey aerobics class')
    talk = ('Let me catch my breath.', 'How many rounds are left?',
            'I need a sip of water.', 'My shoes came untied.', 'Keep moving!',
            'The fan is too loud.', 'That was a tough workout.', 'Almost there.',
            'We finished just in time.', 'Watch your step.', 'I missed the turn.',
            'Can we do another one?', 'This is my favorite part.',
            'I am ready now.', 'Try the other side.')
    groups = (
        *(('wake', [wake], 15) for wake in ('Hey Aero', 'Hey, Aero?', 'Hey, Aero.', 'Hey Aero…')),
        ('combined', [f'Hey Aero {c}.' for c in FRESH_COMMANDS], 90),
        ('negative', near, 60), ('negative', talk, 45), ('command', FRESH_COMMANDS, 45),
    )
    yield from schedule(random.Random(302), groups, {'test': SPLITS['test']},
                        (88, 94, 99, 106, 112), 'trial3-')


def schedule(rng, groups, splits, rates, prefix):
    for split, voices in splits.items():
        for voice in voices:
            index = 0
            for label, texts, count in groups:
                # Balance every delivery/rate pair within each phrase family.
                settings = [(style, rate) for style in DELIVERIES for rate in rates]
                if prefix:
                    # Rotate each block so repeated prompts get distinct settings.
                    rng.shuffle(settings)
                    settings = [settings[(i + i // 15) % 15] for i in range(count)]
                else:
                    settings *= count // len(settings)
                    rng.shuffle(settings)
                offset = rng.randrange(len(texts))
                for i, (style, rate) in enumerate(settings):
                    key = f'{prefix}{voice}-{index:03}'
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
        lengths = FRESH_LENGTHS if row['id'].startswith('trial3-') else DELIVERIES
        config = SynthesisConfig(speaker_id=int(voice.split('-')[1]),
                                 length_scale=lengths[style])
        chunks = piper.synthesize(row['text'], syn_config=config)
        samples = np.concatenate([chunk.audio_float_array for chunk in chunks])
        sr = piper.config.sample_rate
    write_clip(path, samples, sr, round(row['speed'] * 100))


def validated(candidate):
    """Check both targets for the same frozen threshold, before model access."""
    try:
        threshold = candidate['threshold']
        val = candidate['val']
        group = val['groups']['all']
        total, misses = group['total'], group['misses']
        hours, false = val['hours'], val['falseWakes']
        recall, rate = val['recall'], val['falsePerHour']
        return (all(type(n) in (int, float) for n in (threshold, hours, recall, rate))
                and all(type(n) is int for n in (total, misses, false))
                and 0 < threshold <= 1 and total == 450 and 0 <= misses <= 45
                and 1 <= hours < float('inf') and 0 <= false < hours
                and .9 <= recall <= 1 and 0 <= rate < 1
                and abs(recall - (1 - misses / total)) < 1e-9
                and abs(rate - false / hours) < 1e-9)
    except (KeyError, TypeError):
        return False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--dry-run', action='store_true')
    parser.add_argument('--qwen', type=Path, help='local CustomVoice snapshot directory')
    parser.add_argument('--piper', type=Path, help='local en_US-libritts-high.onnx')
    parser.add_argument('--fresh-test', action='store_true', help='only the new held-out split')
    parser.add_argument('--validation', type=Path, help='frozen candidate JSON with threshold and val')
    args = parser.parse_args()
    if args.dry_run:
        if args.qwen or args.piper or args.validation:
            parser.error('omit model and validation paths for --dry-run')
    else:
        if args.fresh_test:
            if args.qwen or not args.validation:
                parser.error('fresh test requires --validation and no --qwen')
            try:
                candidate = json.loads(args.validation.read_text(encoding='utf-8'))
            except (OSError, ValueError) as exc:
                parser.error(f'cannot read validation: {exc}')
            if not validated(candidate):
                parser.error('validation did not meet both wake targets')
        elif args.validation or not args.qwen or not args.qwen.is_dir():
            parser.error('provide a local --qwen directory')
        if not args.piper or not args.piper.is_file() or not Path(f'{args.piper}.json').is_file():
            parser.error('provide a local --piper model with adjacent .onnx.json config')
        from piper import PiperVoice
        piper = PiperVoice.load(str(args.piper))
        qwen = None if args.fresh_test else load_model(args.qwen)

    args.output.mkdir(parents=True, exist_ok=False)
    name = 'preview.jsonl' if args.dry_run else 'manifest.jsonl'
    with (args.output / name).open('x', encoding='utf-8') as manifest:
        for row in fresh_plan() if args.fresh_test else plan():
            if not args.dry_run:
                if not args.fresh_test and row['split'] == 'test':
                    break  # Historical test rows are for manifest compatibility only.
                render(row, qwen, piper, args.output / row['path'])
            print(json.dumps(row), file=manifest, flush=True)


if __name__ == '__main__':
    main()
