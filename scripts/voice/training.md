# Train the Hey Aero detector

On the assigned training host, with Python 3 and PyTorch 2 available, run from the assembly root:

```sh
python3 scripts/voice/train.py /data/manifest.jsonl /data/wake.json --device cuda --epochs 30 --seed 28
```

Use a scratch output directory that already exists. Record the manifest, seed, environment versions and final stdout metrics with the run. GPU kernels may vary between runs. The trainer initializes all weights from scratch. It does not download speech or models.

Use NumPy and the [train and validation render](corpus.md) in generation order. The trainer checks exactly 3,900 entries against the speaker-disjoint plan. Do not supply the historical 4,800-row preview or old test audio. It trims outer silence at 1% of peak and inserts each wake twice: alone and followed by a same-speaker command within 100 ms. Scores refer to a wake ending in the preceding 250 ms. Ignore the 200 ms just before the end and 250 ms after the target interval. Never infer training labels from naturally joined speech. Commands alone, near misses, conversation and original synthetic music supply negatives. Upweight the strongest adjacent negative pair per training example. Apply room and device effects before scoring.

Validation uses one hour of continuous music and shuffled, repeated negative speech. Keep only thresholds meeting both targets. If none qualify, stop without exporting or testing. Among eligible thresholds choose fewest false triggers, then highest timed recall, then lowest threshold. Save validation scores beside the output. Freeze and export before separate testing; never reuse the round-two test clips. Test uses four hours of separate music with repeated held-out speech. Music changes each minute without resetting detector history. Score every 80 ms, require two consecutive hits and suppress repeats for two seconds. Targets: ≥90% timed recall and <1 false trigger/hour. Repeated speech and synthetic rooms are not independent real-world hours.

Positive trials include music before and after speech. Report first hits from estimated speech onset, with an allowed interval from 250 ms to 250 ms past active speech end. For continuous wake-plus-command renders, cap the interval at 1,450 ms from onset. This proxy can overlap command speech: neither engine supplies word timestamps. Report isolated and combined counts separately. Do not claim verified wake boundaries, command recognition, clipping or device acceptance from these trials.

## Frozen evaluation: `aerobeat-wake-tcn-v2`

Use the same checkout and environment for both commands. The first score uses 40,832 samples (127 frames). Each 512-sample Hann frame starts 320 samples after the previous one. Center the 24 log-power bands within each frame. Six three-tap convolutions with dilation 1 through 32 in powers of two use no padding or future samples. The JSON contains PyTorch weights, timing, validation metrics and threshold. It is not a browser model.

Run `python3 -B -m unittest discover -s scripts/voice` first, including the PyTorch rolling-window and JSON round-trip test. If validation stops, do not generate or score any test clips. Only after validation passes, with a new directory and the approved local Piper preset model:

```sh
python3 scripts/voice/corpus.py /data/fresh --fresh-test --validation /data/wake.json --piper "$PIPER_MODEL"
python3 scripts/voice/train.py /data/fresh/manifest.jsonl /data/test.json --evaluate /data/wake.json
```

Report the single frozen result even on failure. Never adjust settings based on test results. The fresh prompts and rates use the same three held-out presets as round two, not new speakers.

## Second-round voice attribution and limits

Approved Dec 30 for zh3r4: [Piper en_US-libritts-high](https://huggingface.co/rhasspy/piper-voices/tree/b35e8d70c72a6e090b48d2886a80bce91d8a9593/en/en_US/libritts/high), rhasspy/piper-voices (MIT), trained on train-clean-360 from [LibriTTS](https://www.openslr.org/60/) by Heiga Zen et al. (2019), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Use seven numeric built-in presets only. Generate new speech from our prompts for internal detector training and evaluation, with speed, room and noise variations. No reference speech, cloning or audio distribution. This is not a claim of individual speaker releases.

The MIT label above applies to the voice repository, not the synthesis runtime. [piper-tts 1.3.0](https://pypi.org/project/piper-tts/1.3.0/) is GPL-3.0-or-later. Keep it on the internal synthesis host only. Do not bundle the runtime, its dependencies, voice files or generated recordings in Game or the detector export.

If a derived detector ships, include this attribution, license links, changes and applicable MIT notices in shipped notices. No microphone integration is approved by this training decision.

## Licensing boundary

The trainer uses Python's standard library (PSF license) and [PyTorch](https://github.com/pytorch/pytorch/blob/main/LICENSE) (BSD-style license with third-party notices). These are training tools, not bundled in the JSON. The export contains numeric parameters and inference settings, not pretrained weights or recordings. Check the exact training environment's notices and the generator, voice and synthetic-output rights separately before using a corpus commercially. A successful run does not establish those rights.
