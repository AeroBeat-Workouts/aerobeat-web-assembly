# Train the Hey Aero detector

On the assigned training host, with Python 3 and PyTorch 2 available, run from the assembly root:

```sh
python3 scripts/voice/train.py /data/manifest.jsonl /data/wake.json --device cuda --epochs 30 --seed 28
```

Use a scratch output directory that already exists. Record the manifest, seed, environment versions and final stdout metrics with the run. GPU kernels may vary between runs. The trainer initializes all weights from scratch. It does not download speech or models.

Each JSON line gives a relative `path` to a 16 kHz mono PCM16 WAV, `voice`, `split` (`train`, `val`, `test`), `label`, `text` and `speed`. Keep each voice in one split across speeds. Only `wake` is positive. `negative` and `command` are negative. Reserve `combined` for streaming checks.

The trainer trims leading and trailing samples at or below 1% of peak magnitude. A wake must fit one window after trimming. Training balances classes by resampling wakes, randomly places short clips or crops long negatives, varies gain and adds white noise. Validation and test use clean centered clips. Validation alone selects the threshold from 0.01 through 0.99 by minimum mean of miss rate and false positive rate, then fewer false positives, then proximity to 0.5. The last stdout line gives separate validation and test counts at that threshold. Do not tune on test. These clip counts do not measure false wakes per hour, command clipping or microphone performance.

The separate `stream` report uses complete test clips, clean and with white noise at 0.01 standard deviation. It scores every 80 ms, requires two consecutive hits and suppresses repeats for two seconds. It counts false wakes over concatenated negatives and commands, reporting both seconds observed and the extrapolated hourly rate. Wake and combined clips each start with cleared history and end with one second of padding. First hits are milliseconds from file start, not from the end of the wake. A hit anywhere in a combined clip is not evidence that the following command was understood. Test actual actions separately.

## Browser inference: `aerobeat-wake-v1`

Use the JSON `frontend` values. Do not trim, peak-normalize or augment the live input.

1. Take the latest `samples` (33,472) mono floats in chronological order at `sampleRate` (16,000 Hz). For signed PCM16 divide by 32,768. Start frame `t` at `t * hop` for `frames` frames (104, hop 320). Multiply each 512-sample frame by `window` elementwise. No extra padding or centering.
2. Compute an unscaled forward real FFT of length `fftSize`. Power is real squared plus imaginary squared, without doubling bins. For each consecutive pair `[lo, hi)` in `edges`, average power across those bins. Take `Math.log(Math.max(powerFloor, average))`. Subtract the single mean over all 104 × 24 log values and divide by `logDivisor`. Store as `[band][time]`.
3. Apply `layers` in order. Each `convReluPool` computes `bias[o] + sum(weight[o][i][k] * input[i][t+k-2])` over input channels and taps 0–4. Use zero outside the time axis. Apply ReLU, then take the maximum of adjacent non-overlapping time pairs per output channel. Two layers leave 24 channels × 26 steps.
4. Flatten channel first (index `channel * 26 + time`). For `denseSigmoid`, add `bias[0]` to the dot product with `weight[0]`. Score is `1 / (1 + Math.exp(-sum))`. A candidate has score `>= threshold`. Streaming cadence, suppression of repeats and command buffering are separate from the classifier.

## Second-round voice attribution and limits

Approved Dec 30 for zh3r4: [Piper en_US-libritts-high](https://huggingface.co/rhasspy/piper-voices/tree/b35e8d70c72a6e090b48d2886a80bce91d8a9593/en/en_US/libritts/high), rhasspy/piper-voices (MIT), trained on train-clean-360 from [LibriTTS](https://www.openslr.org/60/) by Heiga Zen et al. (2019), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Use seven numeric built-in presets only. Generate new speech from our prompts for internal detector training and evaluation, with speed, room and noise variations. No reference speech, cloning or audio distribution. This is not a claim of individual speaker releases.

If a derived detector ships, include this attribution, license links, changes and applicable MIT notices in shipped notices. No microphone integration is approved by this training decision.

## Licensing boundary

The trainer uses Python's standard library (PSF license) and [PyTorch](https://github.com/pytorch/pytorch/blob/main/LICENSE) (BSD-style license with third-party notices). These are training tools, not bundled in the JSON. The export contains numeric parameters and inference settings, not pretrained weights or recordings. Check the exact training environment's notices and the generator, voice and synthetic-output rights separately before using a corpus commercially. A successful run does not establish those rights.
