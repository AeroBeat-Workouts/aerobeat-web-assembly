"""Generate local Qwen CustomVoice clips. See speech.md before running."""
import argparse
import json
import os
from pathlib import Path
import re
import wave

# Hold out whole preset IDs, not just texts, accents or rates.
VOICES = {
    'train': {'Ryan': 'American', 'Vivian': 'British', 'Dylan': 'Australian',
              'Sohee': 'American', 'Uncle_Fu': 'British'},
    'val': {'Serena': 'American', 'Eric': 'Australian'},
    'test': {'Aiden': 'American', 'Ono_Anna': 'British'},
}
RATES = (90, 100, 110)


def load_prompts(path):
    prompts = {}
    for line in path.read_text(encoding='utf-8').splitlines():
        row = json.loads(line)
        key, text, label = row['id'], row['text'], row['label']
        if not re.fullmatch(r'[A-Za-z0-9_-]+', key) or key in prompts:
            raise ValueError(f'invalid or duplicate prompt id: {key}')
        if not text.strip() or label not in ('wake', 'negative', 'command', 'combined'):
            raise ValueError(f'invalid prompt: {key}')
        prompts[key] = (text, label)
    if not prompts:
        raise ValueError('no prompts')
    return prompts


def load_model(path):
    os.environ['HF_HUB_OFFLINE'] = '1'
    import torch
    from qwen_tts import Qwen3TTSModel
    torch.manual_seed(28)
    return Qwen3TTSModel.from_pretrained(
        str(path.resolve()), device_map='cuda:0', dtype=torch.bfloat16,
        local_files_only=True)


def write_clip(path, samples, sr, rate):
    import numpy as np
    from scipy.signal import resample_poly
    audio = resample_poly(samples, 16000 * 100, sr * rate)
    if audio.ndim != 1 or not np.isfinite(audio).all() or not audio.any():
        raise ValueError(f'invalid mono audio: {path}')
    pcm = np.clip(np.rint(audio * 32768), -32768, 32767).astype('<i2')
    with wave.open(str(path), 'wb') as wav:
        wav.setparams((1, 2, 16000, 0, 'NONE', 'not compressed'))
        wav.writeframes(pcm.tobytes())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('prompts', type=Path)
    parser.add_argument('output', type=Path)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--dry-run', action='store_true')
    mode.add_argument('--model', type=Path, help='local 1.7B CustomVoice snapshot')
    args = parser.parse_args()
    prompts = load_prompts(args.prompts)
    if args.model and not args.model.is_dir():
        parser.error('expected a local snapshot directory')
    model = None if args.dry_run else load_model(args.model)
    args.output.mkdir(parents=True, exist_ok=False)
    name = 'preview.jsonl' if args.dry_run else 'manifest.jsonl'
    with (args.output / name).open('x', encoding='utf-8') as manifest:
        for split, speakers in VOICES.items():
            for voice, accent in speakers.items():
                for key, (text, label) in prompts.items():
                    if model is not None:
                        clips, sr = model.generate_custom_voice(
                            text=text, language='English', speaker=voice,
                            instruct=f'Speak naturally in {accent} English.')
                    for rate in RATES:
                        filename = f'{voice}-{key}-{rate}.wav'
                        if model is not None:
                            write_clip(args.output / filename, clips[0], sr, rate)
                        row = dict(path=filename, text=text, label=label,
                                   voice=voice, split=split, speed=rate / 100)
                        print(json.dumps(row), file=manifest)


if __name__ == '__main__':
    main()
