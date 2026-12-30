# Round two: preset-only speech corpus

From the repository root, preview with Python 3 and the standard library only. Use a new output directory for each run, outside the repository.

```sh
python3 -BS scripts/voice/corpus.py /tmp/voice28-preview --dry-run
wc -l /tmp/voice28-preview/preview.jsonl  # 4800
```

The preview writes no audio and loads no models. Each JSON line describes one independent synthesis call: `id` (unique render prompt), `path` (relative WAV filename), `text`, `label`, `voice`, `split`, `speed` (numeric playback multiplier) and `delivery`. The schedule uses seed 28; actual audio is not guaranteed reproducible.

| Split | Qwen presets | Piper speaker IDs | Rows |
| --- | --- | --- | ---: |
| train | Ryan, Vivian, Dylan, Sohee, Uncle_Fu, Aiden, Ono_Anna | 0, 1, 2 | 3000 |
| val | Serena, Eric | 3 | 900 |
| test | none | 4, 5, 6 | 900 |

Piper names are `piper-0` through `piper-6`. All variants stay with their voice. Round-one test voices are now training voices; only the three new Piper presets are held out for final testing. Tune on validation only.

Each voice has 60 `wake` rows (four punctuation variants), 90 `combined` rows (45 immediate and 45 comma pause requests), 105 `negative` rows (60 near phrases and 45 conversational examples), and 45 standalone `command` rows. Each family balances 0.85, 0.95, 1.00, 1.05 and 1.15× playback across natural, brisk and deliberate delivery. Piper varies phoneme duration by 1.00, 0.93 and 1.07 respectively; Qwen receives spoken-style instructions. Punctuation requests a pause but does not guarantee timing. Check pronunciation, delivery and pauses on approved training samples before relying on the corpus.

## Offline rendering (approved compute window only)

Use the local Qwen environment from `speech.md`: `qwen-tts==0.1.1`, CUDA PyTorch with bfloat16 support, NumPy and SciPy. Also provision `piper-tts==1.3.0` with its CPU ONNX Runtime dependency and bundled phonemizer data. Both models must already be local:

- Qwen3-TTS-12Hz-1.7B-CustomVoice, revision `6c3e96b6a2c593ce3e546ee699a5d944de81850e`, complete snapshot including `speech_tokenizer/`.
- `rhasspy/piper-voices` revision `b35e8d70c72a6e090b48d2886a80bce91d8a9593`, `en/en_US/libritts/high/en_US-libritts-high.onnx` and adjacent `en_US-libritts-high.onnx.json`.

```sh
python3 scripts/voice/corpus.py /tmp/voice28-render \
  --qwen /path/to/CustomVoice-snapshot \
  --piper /path/to/en_US-libritts-high.onnx
```

Qwen uses visible CUDA device 0. Piper runs on CPU. The shared writer produces mono 16 kHz PCM16 WAVs. `manifest.jsonl` receives a row after each successful write. An interrupted run is partial; check counts before training. No reference recordings, cloning, effects or background mixing are used here. Internal detector training only; do not redistribute models or speech. Follow `training.md` for attribution and notice requirements.
