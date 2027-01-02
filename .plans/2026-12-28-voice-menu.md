# Voice Menu Control — zh3r4

## Jan 1 — third trial design approved for local work only

**January 2 (#2523, aerobeat-web-assembly-zh3r4):** bb75 approved local preparation at 8:43 AM ET. 4e22 owns the training stop first: prove the silent detector cannot export or access held-out speech. Then prepare timed training, new held-out speech inputs and training.md. bb75 assigned Spark C for 11:00 AM–1:30 PM ET January 2: wait for Backend3 “C released” and 47a2 guard pause before claiming via hardware_claims for aerobeat. One GPU, 60 GiB maximum. Release by 1:30 PM ET including cleanup, earlier on validation stop. No microphone or Game integration. At 8:55 AM ET bb75 confirmed regeneration of 3,900 train/validation clips within this window (only seven retained). Reuse isolated scratch venv and public Qwen/Piper preset downloads if absent. No credentials, spend or installs outside scratch. If time is tight, stop at validation and remove scratch before release.

1. Detect the end of “Hey Aero” in a rolling stream instead of classifying an entire clip. Train a small causal temporal convolution on the existing features, with one score per step and enough history for a complete phrase. Use known insertion times for isolated wakes and wakes followed immediately by commands. Mask uncertain boundaries; do not label command audio as a wake.
2. Train against near misses (“hey” alone, “Aero” alone, similar phrases), commands without a wake and synthetic backgrounds. Mine false triggers only from training streams. Keep speakers separate across splits. Save validation scores, timestamps and per-speaker results so misses and false alarms can be diagnosed without touching test speech.
3. Reject any candidate unless the same validation threshold reaches at least 90% on-time recall and fewer than one false wake per hour. Freeze timing, threshold and suppression before fresh held-out speech, including naturally joined commands. Require the same targets there. No microphone, command execution or Game changes in this trial.

Local check January 2: 4/4 synthetic score tests passed. The trainer stops before export on silence, 80% recall or one false wake per hour; 90% recall with zero false wakes advanced. The training command no longer opens the old test clips. Fresh speech worker delivered fab0f9a27 (900 planned clips, no generation). Timed training and frozen evaluation are prepared. Offline checks: 10 passed, one PyTorch forward/serialization check skipped because local NumPy and PyTorch are absent. Run that test on C after handoff before training. Use scripts/voice/training.md; stop immediately if validation misses either target. No Spark D work without its explicit handoff. Never use Spark B. Keep the Voice branch separate from Experiments.

**Decision, Dec 31: do not integrate the detector.** The second model missed all 450 held-out wakes. The validation rule chose a threshold that suppressed every timely detection. Coordinator bb75 accepted the NO-GO. Microphone integration remains off. No further Spark windows for zh3r4 until there is a new detector design. Before any held-out trial, require one validation threshold with at least 90% timely wake recall and fewer than one false trigger per hour. If none qualifies, stop at validation. Otherwise freeze the detector, threshold and suppression before testing on fresh held-out speech. Do not tune against this test set. Owner: 4e22.

**Dec 30 history: no microphone integration.** bb75 agreed the detector misses too many wakes and triggers too often. All 2,862 clips passed after the window fix. Thirty epochs on Spark C (PyTorch 2.9.1 cu130, seed 28) exported two 24 × 24 × 5 convolutions and a 624-input classifier. Verified copied results, removed Spark scratch and returned C at 3:40 PM ET with 115 GiB available. Independent QA 8ff4fd00-a601-4f25-b74d-2f25957e3785 verified running to check the export, speaker split and results.

Validation chose threshold 0.79. Centered test accuracy was 393/420, but only 8/24 wakes detected and 11/396 negative clips misclassified. Streaming detected 16/24 isolated wakes and triggered on 121/216 wake-plus-command clips. White noise (standard deviation 0.01) reduced these to 11/24 and 68/216. In 535.912 seconds of negative speech the detector fired 11 times clean and 8 with noise (73.9 and 53.7 per hour extrapolated). These are not command recognition results. No music or real-device test. Private evidence: speech30/export.log, manifest.jsonl and wake.json. Screenshot not applicable.

QA confirmed disjoint speakers and finite export weights. Centered accuracy was below the 396/420 always-negative baseline. Four combined hits across both conditions were at least 2.4 seconds late relative to clip start. Do not credit arbitrary command hits as wake recognition.

### Round two — Dec 31 Spark C trial failed recall

After 30 epochs the one-hour validation stream selected 0.999 with zero false triggers but 0/450 timed hits. Four out-of-window triggers were on combined clips (Serena 1, Eric 3; 3/9/15 dB: 1/1/2). All three validation voices missed 150 each. At 3/9/15 dB the misses were 141/144/165.

With that frozen threshold, four hours of music-backed negative speech produced zero false triggers. The detector missed 180/180 isolated and 270/270 combined wakes, versus a 90% recall target. Piper presets 4–6 missed 150 each. At 3/9/15 dB the misses were 144/140/166. One combined trigger fell outside the timing window (preset 6, 15 dB). Neither split had valid repeats or measurable first-hit latency. Negative-stream counts are aggregate, not attributed to individual speakers. No field reliability claim.

Private `trial31.gMOXLY` evidence: `wake.json`, `train.log`, `train.err`, `check31.log` verified against Spark checksums, plus `clips/manifest.jsonl` and `retakes.log`. Screenshot N/A for this offline trial. Fresh QA 9123b303-eddc-488f-b120-0eb266172bd0 was verified running and independently confirmed NO-GO, disjoint voice IDs, finite export and threshold agreement. The four hours reused 450 negative clips under synthetic music. No raw scores were saved to replay selection. Reserve fresh held-out speech for any future viable candidate. Returned C at 11:45 AM ET with trial scope inactive, GPU empty and 115 GiB available after removing owned scratch.

Backend3 handed off Spark C from 10:30 AM to 1:00 PM ET after uploads and repairs paused. At 10:32 AM ET the assigned host had 115 GiB available and no GPU compute jobs. The isolated PyTorch 2.9.1 cu130 environment detected CUDA. All 4,800 files passed input checks. Training started at 11:43 AM ET. The run used one GPU job on cores 4–9 at nice 19 within the 60 GiB budget and finished before the 12:39 PM ET compute cutoff.

#### Dec 31 input verification

Exactly six of 600 isolated training wakes failed. Sohee had a long internal pause and Uncle_Fu had a loud vocalization before the wake. The replacements each sounded like one clean “Hey Aero”. Verified the files against the listened copies before replacing only those six training clips. Seeds: Ryan 005/050/059 = 310015/310150/310177, Vivian 037 = 311011, Sohee 041 = 312823, Uncle_Fu 030 = 313690. The unchanged loader accepted all 3,000 training rows (3,969.37 seconds of full audio). Validation and test remained untouched: 900 files each, 1,146.13 and 864.93 seconds respectively. All files decoded and the manifest matched the planned split.

#### Dec 31 training input diagnosis

- **Exact observed failure:** `wake too long for window: clips/Ryan-005.wav` from `train.load`. Six of the first 300 isolated training wakes failed, including Ryan 005/050/059, Vivian 037, Sohee 041 and Uncle_Fu 030.
- **Expected behavior and execution path:** `corpus.render` synthesizes each prompt, then `write_clip` writes speed-adjusted 16 kHz mono. `train.load` trims edges below 1% of peak. The complete isolated wake must fit 33,472 samples (2.092 seconds).
- **Most likely root cause:** synthesis produced extra speech or a long internal pause. Listening confirmed unwanted sounds after three Ryan wakes. Their active spans were 124,147, 40,337 and 42,805 samples. Vivian sounds like a single phrase with a pause, not a repeated wake.
- **Alternative hypotheses, ranked:** quiet tail unlikely (Vivian has strong audio at 80–580 and 1,340–2,220 ms); sample rate mismatch contradicted by 16 kHz headers and normal Ryan 000 at 10,813 active samples. No fix attempted. The prior window change does not control synthesis.
- **Unknowns and minimal reproduction:** run `load(row, Path('clips'))` for each isolated train row. The other 294 passed. Check remaining training rows when generation completes. Length alone cannot verify words.
- **Proposed verification and recommended fix:** re-render only rejected training wakes with identical metadata, up to three recorded seeds. Check the first fitting take by ear before replacing. Check all training rows with the unchanged loader. Keep validation and test untouched, even for slow speech. Do not crop, remove rows or increase the window.

```text
Problem: isolated training wakes exceed input duration.
Observed symptom: six loader rejections in 300 wakes.
Root cause: generated speech can continue or pause too long.
Evidence: listening and 20 ms activity measurements above.
Failed approaches: none for this run.
Corrective action: bounded new takes for rejected training rows only.
Verification test: listen, verify manifest and load every training row.
Related files/components: scripts/voice/{corpus,generate,train}.py.
Remaining uncertainty: other malformed speech and held-out recall.
```

At 3:44 PM ET verified coders running: aac6caf9-8795-4ba8-8962-84b7025d0909 prepares the 16-voice corpus CLI and 8573c16f-cef7-4e3d-9d6c-e231192c83a0 prepares original procedural backgrounds and device effects. Parent owns streaming evaluation and training integration. Workers delivered ab254aeee and 7ad04d8f4. Parent verified 3,000/900/900 planned files with disjoint voices, tested augmentation shapes and checked timed misses, a trigger across a minute boundary and threshold selection in ed7aae908. Combined speech has no word timestamps: the 250–1,450 ms onset window is a proxy, not verified wake alignment. GPU training and full evaluation depend on a complete corpus.

Experiments mpop7 comes first. At 3:43 PM ET bb75 cleared seven built-in numeric Piper en_US-libritts-high presets at b35e8d70 for internal detector training only. No reference audio, cloning or distribution. See scripts/voice/training.md for attribution and required shipped notices. Requested a new Dec 31 daytime C window from f979 and Backend3. Never B or during the Daily (4:50–10:30 AM ET).

- Budget one GPU for 2.5 hours. At 1,078 seconds per 954 renders, 4,800 renders take about 1.51 hours. Reserve 20 minutes for setup and sampling, 25 minutes for training and streamed validation, and 14 minutes for variability and cleanup. Stop early or report partial coverage at the cap.
- First verify rights and quality of additional English presets from a second open model. Target 16 distinct voices (10 train, 3 validation, 3 previously unseen test), no cloning. Keep each voice and all its speed variants together. Use 300 renders per voice: 60 diverse isolated wakes, 90 immediate or paused commands with wake, 150 near phrases, commands and conversational negatives. Vary delivery and 0.85–1.15× speed. Simulate room reflections, device filtering, hiss and gain. Use original procedural music with separate training, validation and test material; no streamed songs or extraction.
- Train on wake and wake-plus-command examples against continuous negatives. Tune only on validation streams, including difficult false triggers. Freeze model, threshold and suppression before testing. Count one detection per annotated wake within its allowed interval, not arbitrary later command hits. Report misses, repeats, timing and false triggers by voice and condition. Require ≥90% streaming wake recall with music and <1 false trigger/hour on at least four hours of separate music-backed negative streams including speech. Report actual counts and duration, not a field reliability guarantee. No integration without review.

### First window history

Dec 30: Backend3 confirmed uploads held on Spark C from 3:05 PM to 5:05 PM ET, superseding the D proposal. Coordinator approved a 30–60 minute pilot, then generation only if healthy. Use the existing Backend3 claim, cores 4–9, nice 19, one GPU job and at most 60 GiB combined. Report memory, render rate and remaining time. Stop early if requested, checkpoint, confirm all own processes stopped and at least 109 GiB available, then notify Backend3 and the coordinators. At 3:16 PM ET bb75 requested training after full generation, then early return. No microphone integration. All 954 renders (2,862 files) generated. Next: validate lengths, train, report held-out performance and return C.

### Dec 30 export diagnosis

Problem: Write the trained dense weights and held-out results after evaluation.
Observed symptom: `train.py:156 AttributeError: 'Dropout' object has no attribute 'weight'` after epoch 30 and stream evaluation.
Root cause: The exporter reads `model[7].weight`; index 7 is dropout, not the final linear layer.
Evidence: The sequential model ends with flatten, dropout, linear (6, 7, 8). Accessing index 7 alone reproduces the issue. The CUDA warning and prior length error do not explain a missing Python attribute after successful evaluation.
Failed approaches: None. The longer window passed all 2,862 files.
Verification test: Check export for a 1 × 624 final matrix and one bias, plus both convolution matrices and evaluation results.
Corrective action: Read the final layer by negative index. Rerun with unchanged seed and settings because no weights were saved.
Related files/components: train.py model construction and export.
Remaining uncertainty: Accuracy and false wakes were not printed before the crash.

### Dec 30 wake window diagnosis

Problem: Preserve complete wake words across all three rates.
Observed symptom: `merge30.py:30 assert not long` raised `AssertionError` for four training clips and one validation clip.
Root cause: After trimming edges below 1% of peak, five wake spans exceed the 80-frame input to train.py. The loader rejects them rather than cropping speech.
Evidence: Uncle_Fu wake-003 at 90% alone reproduces this: 32,133 samples versus 25,792 allowed. All files passed format, label and completeness checks. Listening to the three affected 90% renders matched “Hey, Aero!”, “Hey Aero?” and “Hey Aero!” with a pause, breath or sustained vowel. Misreading is less likely; malformed files less likely still.
Failed approaches: None attempted.
Verification test: Recheck the same spans against 33,472 samples, run the unchanged rejection logic on all wakes, check export dimensions and stream results.
Corrective action: Use 104 frames, keeping both pooling stages aligned and allowing an extra 80 ms hop beyond the longest observed wake. No drops or cropping.
Related files/components: scripts/voice/train.py and training.md.
Remaining uncertainty: Longer windows may increase delay or false triggers. Measure on held-out voices; browser performance remains separate.

Derrick approved via bb75 at 10:38 AM ET Dec 28. Owner and acceptance tracker: pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. Training prep in progress; no integration until 6wvii → l9h7v → mpop7. No mockups.

At 10:44 AM ET, verified both workers running: 98a73c9e-5868-410e-a75e-23b2f6a7f1d1 (speech generation and licenses), 3bcffb2f-3702-4b09-870b-6aa97e71da15 (scratch wake training and export). Parent validated 106 distinct prompts: 4 wake variants, 48 negatives, 18 standalone commands, 36 combined commands with and without pauses. No audio yet. Wait for Backend3 and ARM before claiming D; if unavailable use A/C only after conversion ends and clearance, estimated Dec 29 3–5 PM ET.

At 10:47 AM ET, training worker finished. Parent checked manifest separation, calibration and trigger suppression; added a sliding-window evaluator. Generation dry run produced 2,862 distinct paths with 24 isolated wakes and 216 combined examples on the two held-out voices. No actual speech, training or inference yet. PyTorch is absent here; run tensor checks on the cleared Spark.

At 10:48 AM ET both workers finished. Confirmed pinned Qwen3-TTS CustomVoice 1.7B revision 6c3e96b6a2c593ce3e546ee699a5d944de81850e includes speech tokenizer. Code and both model cards declare Apache-2.0; PyTorch is BSD-style. No explicit output warranty or speaker releases confirmed. See scripts/voice/speech.md. Do not assert unconditional commercial clearance. At 10:49 AM ET bb75 accepted this model for tests and wake training. Use built-in presets only, never clone real people, and ship only our trained detector weights. Next: confirm D fit and check sample speech before training. Camera timing separately awaits 81cf after three b30vb checks.

1. Check commercial use of the speech model, voices, outputs and training dependencies. Generate synthetic speech and train our own compact Hey Aero detector on an assigned Spark. Protect Backend3 and the first ARM window on D. Never B. A/C only after conversion and clearance. Remove temporary data. Tracker voice-license, voice-wake.
2. Hold out voices across rates and accents. Measure misses, false wakes per hour, command accuracy and immediate command clipping. Include near phrases, continuous speech, noise and only clearly licensed local game stock through normal gameplay. Never extract streamed audio or use hold songs 19496, 24550, 27b73. Record missing checks separately.
3. Off by default in Experiments. Explicit mic opt-in, menu only, stop when hidden or playing. No cloud fallback. Allow one unique visible enabled safe button label or applicable back, scroll up/down, next or previous per wake. Exclude payments, deletion, permissions and account changes. Show shared mic icon and exact hover phrase. Document behavior and limits.
4. Check real desktop, phone and Quest 2 runs, frame times off/on and screenshots (voice-desktop, voice-phone, voice-quest). Fresh review, bb75 GO, 81cf install, verify Latest game and UI before reporting ready (voice-installed).
