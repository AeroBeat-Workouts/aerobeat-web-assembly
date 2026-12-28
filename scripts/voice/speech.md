# Offline speech for Hey Aero

Use **Qwen3-TTS-12Hz-1.7B-CustomVoice** for internal synthetic prompts. This is a commercial-use candidate, not a certification of speaker rights. Use only the built-in presets and our own text. No reference recordings, cloning, impersonation, hosted service or voice packs. Keep the generator, weights and speech out of the game. Delete temporary data after evaluation.

## License decision

- The [inference code](https://github.com/QwenLM/Qwen3-TTS/blob/main/LICENSE), [CustomVoice checkpoint](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice) and [12 Hz speech tokenizer](https://huggingface.co/Qwen/Qwen3-TTS-Tokenizer-12Hz) declare Apache-2.0. The [checkpoint configuration](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice/blob/main/config.json) maps all nine presets to `spk_id` tokens. They are part of the model, not separately downloaded assets. No additional preset-specific terms were evident on the card.
- Apache-2.0 §§2–3 grant royalty-free copyright and patent permissions without a noncommercial or field-of-use restriction. Section 4 governs redistribution of the work and derivatives (license, retained notices, changed-file markings and applicable NOTICE). We use the model internally, not as a component of the detector. Nothing in the reviewed license or card bars training an independent wake detector on generated audio. **That is an inference from the terms, not an express grant of output rights.** Neither source establishes individual speaker releases, full training-data provenance or an explicit downstream training warranty. If affirmative permission is required, obtain it from Qwen before generating a commercial training corpus. Do not claim legal clearance from an Apache label alone.
- Direct compute libraries [PyTorch](https://github.com/pytorch/pytorch/blob/main/LICENSE), [NumPy](https://github.com/numpy/numpy/blob/main/LICENSE.txt) and [SciPy](https://github.com/scipy/scipy/blob/main/LICENSE.txt) have permissive BSD-style terms, including notice retention on redistribution and no endorsement. This is not an audit of the Spark environment, bundled libraries, GPU runtime or all transitive dependencies. Check the actual installed stack before sign-off.

## Run from the assembly root

```sh
work=$(mktemp -d)
python3 scripts/voice/phrases.py > "$work/prompts.jsonl"
python3 scripts/voice/generate.py "$work/prompts.jsonl" "$work/plan" --dry-run
```

Dry run uses the standard library only and writes `preview.jsonl` without WAVs. For real synthesis on an assigned Spark, provision [qwen-tts 0.1.1](https://pypi.org/project/qwen-tts/0.1.1/) and its dependencies, CUDA-compatible PyTorch with bfloat16 support, NumPy and SciPy. Point `MODEL` at a complete local [CustomVoice snapshot](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice/tree/6c3e96b6a2c593ce3e546ee699a5d944de81850e) including `speech_tokenizer/`. The script uses offline loading and [generate_custom_voice](https://github.com/QwenLM/Qwen3-TTS/blob/main/README.md), not the Base or VoiceDesign API.

```sh
python3 scripts/voice/generate.py "$work/prompts.jsonl" "$work/clips" --model "$MODEL"
```

Use a new output directory. Each input line needs a unique alphanumeric/dash/underscore `id`, `text` and `label` (`wake`, `negative`, `command`, `combined`). Only consume `clips/manifest.jsonl` after a successful exit. Each row gives `path` relative to the manifest, `text`, `label`, `voice`, `split` and numeric `speed`. WAVs are mono 16 kHz PCM16. Each utterance is rendered once per preset and resampled at 0.9×, 1× and 1.1× playback speed, changing pitch too. These are correlated augmentations, not independent speakers.

Five training presets, two validation presets and two test presets never cross splits. The script requests American, Australian and British English; those are instructions, not verified accents. Only Ryan and Aiden are listed as native English. Listen for correct words, wake pronunciation, accent coverage and clipping before training. Use held-out combined phrases to check immediate commands; synthetic scores do not establish real-world accuracy.
