# Train the Hey Aero detector

On the assigned training host, with Python 3 and PyTorch 2 available, run from the assembly root:

```sh
python3 scripts/voice/train.py /data/manifest.jsonl /data/wake.json --device cuda --epochs 30 --seed 28
```

Use a scratch output directory that already exists. Record the manifest, seed, environment versions and final stdout metrics with the run. GPU kernels may vary between runs. The trainer initializes all weights from scratch. It does not download speech or models.

Use NumPy and the complete [round-two manifest](corpus.md) in generation order. The trainer checks all 4,800 entries against the speaker-disjoint plan. `wake` and `combined` are positive. `negative` and `command` are negative. Training trims outer silence at 1% of peak, rejects overlong isolated wakes, retains the beginning of combined speech and varies placement. It mixes original music and applies room and device effects.

Validation uses one hour of continuous music and shuffled, repeated negative speech. Keep only thresholds meeting both targets. If none qualify, stop without exporting or testing. Among eligible thresholds choose fewest false triggers, then highest timed recall, then lowest threshold. Save validation scores beside the output. Freeze and export before separate testing; never reuse the round-two test clips. Test uses four hours of separate music with repeated held-out speech. Music changes each minute without resetting detector history. Score every 80 ms, require two consecutive hits and suppress repeats for two seconds. Targets: ≥90% timed recall and <1 false trigger/hour. Repeated speech and synthetic rooms are not independent real-world hours.

Positive trials include music before and after speech. Report first hits from estimated speech onset, with an allowed interval from 250 ms to 250 ms past active speech end. For continuous wake-plus-command renders, cap the interval at 1,450 ms from onset. This proxy can overlap command speech: neither engine supplies word timestamps. Report isolated and combined counts separately. Do not claim verified wake boundaries, command recognition, clipping or device acceptance from these trials.

## Browser inference: `aerobeat-wake-v1`

Use the JSON `frontend` values. Do not trim, peak-normalize or augment the live input.

1. Take the latest `samples` (33,472) mono floats in chronological order at `sampleRate` (16,000 Hz). For signed PCM16 divide by 32,768. Start frame `t` at `t * hop` for `frames` frames (104, hop 320). Multiply each 512-sample frame by `window` elementwise. No extra padding or centering.
2. Compute an unscaled forward real FFT of length `fftSize`. Power is real squared plus imaginary squared, without doubling bins. For each consecutive pair `[lo, hi)` in `edges`, average power across those bins. Take `Math.log(Math.max(powerFloor, average))`. Subtract the single mean over all 104 × 24 log values and divide by `logDivisor`. Store as `[band][time]`.
3. Apply `layers` in order. Each `convReluPool` computes `bias[o] + sum(weight[o][i][k] * input[i][t+k-2])` over input channels and taps 0–4. Use zero outside the time axis. Apply ReLU, then take the maximum of adjacent non-overlapping time pairs per output channel. Two layers leave 24 channels × 26 steps.
4. Flatten channel first (index `channel * 26 + time`). For `denseSigmoid`, add `bias[0]` to the dot product with `weight[0]`. Score is `1 / (1 + Math.exp(-sum))`. A candidate has score `>= threshold`. Streaming cadence, suppression of repeats and command buffering are separate from the classifier.

## Second-round voice attribution and limits

Approved Dec 30 for zh3r4: [Piper en_US-libritts-high](https://huggingface.co/rhasspy/piper-voices/tree/b35e8d70c72a6e090b48d2886a80bce91d8a9593/en/en_US/libritts/high), rhasspy/piper-voices (MIT), trained on train-clean-360 from [LibriTTS](https://www.openslr.org/60/) by Heiga Zen et al. (2019), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Use seven numeric built-in presets only. Generate new speech from our prompts for internal detector training and evaluation, with speed, room and noise variations. No reference speech, cloning or audio distribution. This is not a claim of individual speaker releases.

The MIT label above applies to the voice repository, not the synthesis runtime. [piper-tts 1.3.0](https://pypi.org/project/piper-tts/1.3.0/) is GPL-3.0-or-later. Keep it on the internal synthesis host only. Do not bundle the runtime, its dependencies, voice files or generated recordings in Game or the detector export.

If a derived detector ships, include this attribution, license links, changes and applicable MIT notices in shipped notices. No microphone integration is approved by this training decision.

## Licensing boundary

The trainer uses Python's standard library (PSF license) and [PyTorch](https://github.com/pytorch/pytorch/blob/main/LICENSE) (BSD-style license with third-party notices). These are training tools, not bundled in the JSON. The export contains numeric parameters and inference settings, not pretrained weights or recordings. Check the exact training environment's notices and the generator, voice and synthetic-output rights separately before using a corpus commercially. A successful run does not establish those rights.
