# Generated remix research (AeroBeat)

Status: **closed: dead end (2026-12-02).** Derrick listened to v1, v2 and v3, and none reached his quality bar. Test 2 (lyrics) was not started. See Conclusion.
Owner: Task Lead session (pico), reporting to Coordinator session-43415b9f-d800-4133-977e-393b093a76a8.
Review page: `design/remix-tests/index.html` (reads `manifest.json`; published copy at https://www.aerobeat-workouts.com/review/remix-tests/ once the bsgen Lead publishes it).

## Idea

Instead of streaming franchise music from YouTube, AeroBeat would generate its own transformed remixes and store them: an original workout piece remixing a known theme, plus an original album cover ("Zelda × workout").

## Test 1 — Zelda overworld workout remix

Target: instrumental, 128–150 BPM, high energy, 2.5–4 min, recognisable to Derrick.

### Method (melody conditioning)

1. **Melody from MIDI, not from a recording.** `design/remix-tests/src/guide.py` holds a hand transcription of the overworld theme (note names and beat lengths) plus chord roots. It writes a MIDI file and renders it to a plain synth WAV at 140 BPM with a four-on-the-floor drum bed. No copyrighted recording is ever fed to a model.
2. **ACE-Step 1.5 "cover" mode** (`src/remix.py`). The guide WAV is the source audio. ACE-Step encodes it into semantic codes that keep melody, harmony and structure, and the caption sets the new style. `audio_cover_strength` trades melody fidelity (high) against arrangement freedom (low).
3. Iterate on strength, caption, seed and model (2B turbo/sft vs 4B XL sft) until it is recognisable and sounds produced.

Tradeoffs:

| Approach | Pros | Cons |
|---|---|---|
| MIDI transcription → synth render → cover (chosen) | We control the notes and tempo; no copyrighted recording enters the pipeline; tempo/key are exact | Only the composition is referenced (still a derivative work, see Copyright); the guide is plain, so the model must supply all production |
| Original recording → cover | Highest recognisability, easiest | Feeds a copyrighted sound recording in; output may echo the recording's production; adds a second right (the master) on top of the composition |
| Text-only "in the style of" | No reference at all | Models do not reliably reproduce a melody from a name; mostly unrecognisable |

### Hardware

DGX Spark **spark-b**, whole machine, allocated by the Spark Center Coordinator (chip session-0c20067c) for this afternoon. Release by 23:30 ET for the backfill (GPU showing only GRD, then report freed memory). Work lives in `~/aerobeat-remix/` on spark-b only. Pico and cookie do no heavy work.

## Licences (checked 2026-12-01, primary sources)

| Model | Code | Weights | Commercial use | Melody / remix method |
|---|---|---|---|---|
| **ACE-Step 1.5** (chosen) | MIT | MIT | Yes; card says trained on licensed data, "commercial-ready" | Cover mode (src audio → semantic codes, strength 0–1), repaint, reference audio for timbre, LoRA. No direct MIDI input: render MIDI to audio first |
| ACE-Step v1 3.5B | Apache-2.0 | Apache-2.0 | Yes | Audio2audio, repaint, LoRAs |
| YuE v1 | Apache-2.0 | Apache-2.0 | Yes | ~30 s audio prompt (style, not strict melody) |
| YuE2 (current main branch) | Apache-2.0 | CC BY-NC 4.0 + creator permission | Companies need a commercial licence | — |
| DiffRhythm 1.x | Apache-2.0 | DiT Apache-2.0; VAE under Stability Community licence | Mostly; VAE carries the US$1M revenue cap | Style reference, editing |
| DiffRhythm 2 | Apache-2.0 | Apache-2.0 | Yes | Style reference |
| Stable Audio Open 1.0 / Small | MIT | Stability AI Community License | Only under US$1M annual revenue, registration + attribution | Init-audio, inpainting |
| MusicGen / MusicGen-melody | MIT | CC-BY-NC 4.0 | **No** | Chroma melody conditioning |
| JASCO | MIT | CC-BY-NC 4.0 | **No** | Chords/melody/drums conditioning |
| SongBloom | Apache-2.0 (mirrors only) | Apache-2.0 (mirrors only) | Treat as no: official repos removed, paper says research only | Audio prompt |
| LeVo / SongGeneration | Tencent custom | Tencent custom | **No** (academic only) | Audio prompt |
| InspireMusic | Apache-2.0 | Unverified (mirrors say Apache) | Probably; verify before use | Continuation |
| **FLUX.2 [klein] 4B** (covers) | Apache-2.0 | Apache-2.0 | Yes | — |
| FLUX.2 [klein] 9B | Apache-2.0 | FLUX Non-Commercial | **No** | — |

Sources: github.com/ace-step/ACE-Step-1.5 (LICENSE: MIT), huggingface.co/ACE-Step/Ace-Step1.5, github.com/facebookresearch/audiocraft (LICENSE_weights), stability.ai/community-license-agreement, github.com/multimodal-art-projection/YuE, huggingface.co/tencent/SongGeneration, huggingface.co/black-forest-labs/FLUX.2-klein-4B and -9B.

Voice options for test 2 (later): DiffSinger (Apache-2.0 code, MIDI + lyrics in; check each voicebank's licence), RVC (MIT code; base weights unchecked; needs voice-owner consent), Seed-VC (GPL-3.0; archived), so-vits-svc (AGPL-3.0; avoid).

## Album cover

FLUX.2 [klein] 4B (Apache-2.0) on spark-b. Generic original art only: no logos, no trademarked characters, no Triforce, no Link. The "Zelda × workout" idea is carried by mood (green hills, a sword-and-shield silhouette is avoided; instead a generic fantasy meadow, ruins, neon running track) plus our own title text added in the page, not in the image.

## Copyright (for Derrick's decision; does not block the technical test)

- A remix of a composition is a **derivative work of that composition**. Making it "transformative" or regenerating it with AI does not by itself clear it. The overworld theme is owned by Nintendo; distributing our remix needs a licence (or a fair-use argument, which is weak for a commercial workout product).
- Using a MIDI transcription instead of the recording avoids the **sound recording** right, but not the **composition** right.
- Model licence ≠ output clearance: an MIT/Apache model lets us use the model commercially; it says nothing about the melody we feed it.
- Album covers: original art, no trademarks, so the cover itself is low risk; the title must not imply endorsement ("Zelda" is a trademark).

Options:

1. **Original "inspired-by" pieces**: new melodies in the feel of a franchise (genre, instrumentation, mood) with no copied melody. Lowest risk; recognisability comes from style, not tune.
2. **Licensed remixes**: negotiate or use a licensing body for covers of the composition (mechanical/sync style licence). Highest recognisability; costs money and is per-title. Nintendo rarely licenses.
3. **Public-domain themes** remixed (classical, folk). Zero composition risk, very recognisable.
4. **Unlicensed franchise remixes**: what this test does technically; not shippable as a product without 2.

## Tasks

| # | Task | Status |
|---|---|---|
| 1 | Licence research, record in plan | done |
| 2 | Spark allocation (spark-b), env + weights | done |
| 3 | MIDI guide (overworld theme, 140 BPM) | done (`src/guide.py`, `audio/overworld-guide.mid`) |
| 4 | ACE-Step cover sweep, pick best, iterate | done (9 rounds, ~70 takes) |
| 5 | FLUX.2 klein cover art | done (8 candidates, pick c1-s11) |
| 6 | Review page `design/remix-tests/index.html` + `manifest.json` | done |
| 7 | Publish via bsgen Lead, verify, report [question] to Coordinator | pending |
| 8 | Release spark-b by 23:30 ET | pending |
| 9 | Test 2 (lyrics) | waits for Derrick |

## Results

I cannot listen to audio, so takes were ranked with three objective checks (scripts in `design/remix-tests/src/`):

- **Melody match** (`evalmel.py`): for each guide note, how strong that pitch class is in the output's chroma, against a control of wrong pitch classes ("lift"), and how often it is the loudest pitch class ("top").
- **Style** (`judge.py`): LAION CLAP zero-shot over chiptune / EDM / orchestral / rock / piano prompts. A high "chip" score means the take still sounds like the plain guide.
- **Beat**: onset autocorrelation at 140 BPM ("pulse").
- A blind description from ACE-Step's own 5Hz LM (`describe.py`) was tried but turned out to call almost everything "chiptune", so it was not used for ranking.

Findings:

1. `audio_cover_strength` alone barely changes melody fidelity on the turbo model (lift ≈ 0.15). `cover_noise_strength` (starting from the guide audio itself) raises fidelity (lift ≈ 0.33–0.40), but the output keeps the guide's chiptune sound. This is the fidelity-versus-remix tradeoff.
2. The guide's timbre leaks into the output. A harsh saw/square lead gives chiptune; a soft flute-like lead lets the model pick new instruments.
3. Removing drums from the guide loses the beat (the model heard 70 BPM, mostly no drums). Keep drums and bass in the guide.
4. XL sft (4B, 50 steps, ~55 s per song) follows the melody much better than turbo (top up to 0.96 versus 0.5) when the guide is soft.
5. The best recipe: soft lead + full drums guide, XL sft, strength 0.45–0.6, and a caption that names real instruments and says "no chiptune, no 8-bit".

Pick: `r9x-rock-s45-4` (stadium rock): rock 0.99 on the style check, pulse 0.86 (the highest of all takes), melody lift +0.33. Runners-up on the page: orchestral EDM, synthwave, a no-drum-guide take with the tightest melody, a turbo take, and a faithful-but-plain noise-init take.

Cover pick: `c1-s11` (neon running track over fantasy hills and ruins). Rejected: the sword (c2), because it reads too close to a franchise prop, and the shoes (c4), because they show a brand-like swoosh.

Spark time: about 2 h of wall time on spark-b, mostly downloads (the Spark's internet runs at about 10 MB/s). GPU generation time was about 30 minutes.

Reproduce on spark-b: `~/aerobeat-remix/` (`venv` for guide/eval/klein, `ace15/.venv` for ACE-Step). Run `guide.py`, then `remix.py <round>.json`, then `evalmel.py` and `judge.py`.

## Test 1, version 2 — real recording as input (Derrick's instruction, research only)

Derrick listened to v1 and none of the takes passed his bar. He asked for a redo using a real Zelda recording as the audio reference: internal research only, nothing ships, and the original audio is never published.

- **Source:** Ocarina of Time "Hyrule Field" (first 3:00, native 152 BPM), plus the 25th Anniversary orchestra main theme (sped up to 140 BPM), fetched through the spark-d YouTube mirror. Used only on spark-b and deleted from spark-d, spark-b and pico when done.
- **Finding 1:** plain cover mode (`audio_cover_strength` at any value) **ignores the recording**. The takes matched it no better than chance (chroma lift ≈ 0), and XL ran at a different tempo (about 99 BPM).
- **Finding 2:** `cover_noise_strength` (start the diffusion from the recording instead of noise) is the working dial.
  - 0.08–0.16 gives a new production that keeps the original's harmony and timing.
  - 0.2 and above mostly reproduces the original orchestra.
  - Strength has almost no effect once noise is set.
- **Finding 3:** at low noise the caption sets the genre, but the model favours live-band rock. EDM captions still came out as rock.
- **Ranking without ears:** `src/refmatch.py` (chroma correlation against the real recording versus a pitch-shifted chance level), `src/judge.py` (CLAP style), `src/beat.py` (pulse at the target BPM, timbre similarity to the original).
- **Pick:** `v2x-rock-n12` (XL sft, cover-noise 0.12, rock caption).
  - Style: rock 0.89.
  - Beat: pulse 0.80 at 152 BPM, stronger than the original's 0.72.
  - Match: lift +0.20 against the original (the original scores +0.29 against itself).
  - Why it's the pick: it is the best balance between "recognisable" and "sounds like a new workout track". n8 is more remix but less recognisable; n16 is more recognisable but sounds more like the game.
- **Cover:** `v2c1-s52`, a crystal guitar on a fantasy hilltop (FLUX.2 klein 4B).
- **Page:** `design/remix-tests/v2/` (generated takes and covers only), linked to and from v1.
- **Copyright:** v2 also carries the sound-recording right (Nintendo's master), on top of the composition. Research only.

## Test 1, version 3 — creator-workflow research (2026-12-02)

Derrick: v2 is closer but still fails his ear check; the original song as input is the right direction. I researched how gen-AI music creators get good remixes before generating again: Reddit (r/SunoAI, r/udiomusic, r/StableDiffusion), ACE-Step GitHub discussions and issues, tutorials and blogs, plus a code read of ACE-Step 1.5.

### What we were doing wrong (from the ACE-Step code and issues)

- **Plain `cover` compresses the source into coarse 5 Hz codes**, so the melody survives only roughly. `cover-nofsq` (a task type, commit fb90bd4) conditions on the raw source latents and holds melody and harmony much more tightly.
- **`audio_cover_strength` is a step split**: the fraction of steps conditioned on the source, after which the caption alone shapes detail. Lower values hand the late, detail-shaping steps to the caption, which is where production quality comes from.
- **`cover_noise_strength` 0.12 starts at about 88% noise.** It barely anchors anything, which is why v2 needed it.
- **LM "thinking", CoT settings and `audio_codes` are ignored** for cover, repaint, extract, lego and complete.
- **`shift` 3.0 is the recommended value**; we used 1.0.
- **Cover output keeps the source's timing**, so time-stretch the source to the target BPM before covering. We did this for the main-theme take; Hyrule Field is already 152 BPM.

### Techniques creators use (ranked for our setup)

| # | Technique | Why it helps | Licence for commercial use |
|---|---|---|---|
| 1 | **Stem separation, then rebuild around the real melody stem**: keep the original lead or orchestra stem, generate new drums and bass (ACE-Step `lego`/`complete` on the XL base model, or our own), then mix | Melody stays exactly recognisable; production is new | Demucs code MIT; **htdemucs weights have no clear licence** (README: trained partly on research-only MusDB; htdemucs_6s 'likely CC-NC-BY'), so it is research-only until cleared. Mel-RoFormer (Kim Vocal 2) weights reportedly MIT (primary source not checked); BS-RoFormer viperx weights have no stated licence; UVR-team models MIT with credit |
| 2 | **`cover-nofsq` + lower `audio_cover_strength` (0.5–0.7) + `shift` 3** | Tight melody lock without copying the original's timbre | ACE-Step 1.5 MIT |
| 2b | **Two-pass cover** (re-cover the best cover) and **time-stretch the source to the target BPM first** (cover locks timing to the source) | Pulls further from the source sound without losing structure | librosa ISC; Rubber Band GPL-2.0 |
| 3 | **Seed curation at scale** (generate 50–100, screen with chroma/tempo/style scores, listen to the top few) | Quality varies a lot by seed; creators routinely cherry-pick | n/a |
| 4 | **Mastering last** (EQ, glue compression, limiting to about −9 to −11 LUFS) | Generated mixes are quiet and soft; workout tracks are loud and punchy | ffmpeg filters (LGPL/GPL tool; output unencumbered). Matchering GPL-3.0 (tool licence only) |
| 5 | **Section repair with `repaint`** (3–90 s windows) and **DAW-style assembly** of the best sections across takes | Fixes weak bars without regenerating everything | ACE-Step MIT |
| 6 | `reference_audio` for target production style (timbre and mix only) | Cheap production upgrade | Must be a reference we may use; our own generated tracks are safe |
| 7 | LoRA fine-tune on a target genre (about 8+ songs) | Strong style control | ACE-Step MIT; the training data must be licensed |

Models people rate for audio-to-audio: Suno and Udio (closed, upload-and-cover/extend) lead on quality. Among open models, ACE-Step 1.5 is the one with active cover/repaint/lego workflows. Stable Audio Open init-audio is weaker, and MusicGen-melody is non-commercial.

### Applied in v3

The top three: (1) stem rebuild, (2) cover-nofsq with a strength/shift grid, (4) mastering. Results are below.

### v3 results (2026-12-02, spark-b 07:08–08:00)

About 40 new takes. Checks are the same as before: chroma lift against the real recording (the original scores +0.29 against itself), CLAP style, and beat pulse.

- **cover-nofsq strength curve:** at 0.5–0.7 the output copies the original (lift +0.32, chiptune 0.6–0.8). At 0.35 it is mixed. At 0.25–0.30 it is a rock remix (rock 0.75–1.0) with lift +0.10 to +0.17. `cover_noise` adds nothing with nofsq.
- **Seed curation (10 seeds at 0.25/0.30):** lift ranged from +0.07 to +0.17 across seeds at the same settings, so seed choice matters as much as the settings.
- **Stem workflows:**
  - XL-base `complete` around the Demucs melody stem gives pure rock (1.00), but the model re-voices the melody (lift +0.12).
  - `lego` drums alone match no better than chance, as expected.
  - Layering the original melody stem 6 dB under a cover-nofsq take gives the highest recognisability (lift +0.23) but leans orchestral. That take mixes a stem of the recording directly.
- **Mastering** (`src/master.sh`: EQ, compression, limiter): about −10 LUFS against −14 unmastered. An unmastered A/B copy is on the page.
- **Pick:** `v3s-a30-s14`. Rock 0.77, pulse 0.71, the fullest low end of the batch, lift +0.16, mastered.
- **Page:** `design/remix-tests/v3/`. v1, v2 and v3 link to each other.
- **Clean-up:** reference audio and stems deleted from spark-b, spark-d and pico after the run.

## Conclusion (2026-12-02)

**Outcome:** remix generation for AeroBeat is closed as a dead end for now. Derrick listened to all three rounds and none was good enough to use.

**What was tried**

- **v1:** a hand-transcribed MIDI melody, rendered and fed to ACE-Step 1.5 cover mode. About 70 takes.
- **v2:** the real recording as input, with cover-noise. About 50 takes.
- **v3:** applied creator workflows: cover-nofsq with a corrected strength, seed curation, mastering, and stem separation with an AI band built around the original melody. About 40 takes.
- **Album covers:** FLUX.2 klein 4B worked well every time. Cover art is not the bottleneck.

**Why it falls short**

- **One dial, no good setting.** With today's best commercially licensed open model (ACE-Step 1.5, MIT), one dial trades "recognisable" against "sounds like a new produced track", and no setting delivered both to Derrick's ear.
  - High fidelity reproduces the game track.
  - Low fidelity loses the tune, or the model re-voices it.
- **Weaker than the closed services.** Open audio-to-audio quality is behind closed services (Suno, Udio), which creators rely on for good covers.
- **Melody-conditioned open models aren't usable.** The ones with strong explicit melody conditioning (MusicGen-melody, JASCO) have non-commercial weights.
- **No ears in the loop.** The agent cannot listen. The automatic checks (melody match, style classifier, beat) tracked the trends but could not predict Derrick's ear check.
- **Copyright blocks shipping anyway.** Remixes of franchise themes are derivative works and need licences. v2 and v3 also used Nintendo's recording.

**When to revisit**

- An open model with commercial-use weights and explicit melody or MIDI conditioning reaches roughly Suno/Udio cover quality. Watch ACE-Step 2.x, YuE successors, and DiffRhythm.
- The direction shifts to licence-clean content where recognisability matters less: original "inspired-by" workout tracks, or public-domain themes.
- A human producer is in the loop to curate, repaint and master the best AI sections.

**What's kept**

- Scripts in `design/remix-tests/src/`: guide, remix, evalmel, refmatch, judge, beat, stems, mix, master.
- Review pages v1, v2 and v3 under /review/remix-tests/.
- Weights in `~/aerobeat-remix` on spark-b. The Spark Center may delete them.

## Addendum: can an AI "ear" close the loop? (2026-12-02, research only)

Derrick asked: are developers getting AI music that people actually like by letting a model that can hear audio judge each take and iterate, or is the missing "ear" an industry-wide problem?

**Short answer:** it is an industry-wide, known-unsolved problem.
- A critic model can reliably catch broken output and pick better than random from many takes.
- No critic yet tracks human taste well enough to replace a human pick.
- The commercial leader (Suno) gets its quality signal from **human** choices: it makes two takes per request, and the user's pick feeds training.

### How well critics agree with people

Rank agreement with expert scores (1.0 is perfect). For scale, a single human expert agrees with the expert panel at about 0.61 on MusicEval (arXiv 2610.13247).

| Critic | Licence for commercial use | Runs locally on a Spark? | Cost per round (100 × 3 min) | Agreement with people |
|---|---|---|---|---|
| Gemini 3 Pro (API) | Proprietary API | No | ≈ $1.5–4 | **0.60**; ~69% pairwise. Best zero-shot judge (CMI-RewardBench) |
| Gemini 2.5 Pro (API) | Proprietary API | No | ≈ $1–3 | 0.49; ~70% pairwise |
| Gemini 3.x Flash (OpenRouter / Google) | Proprietary API | No | ≈ $0.3–1 | No published music-judge number |
| Qwen3-Omni-30B-A3B | Apache-2.0 ✔ | Yes, tight: ~70 GB BF16; community Spark vLLM recipes; chunk audio to 30–60 s | ≈ $0 local; Flash API ≈ $1 | 0.31 (best open judge); 60% pairwise |
| Qwen2-Audio / Qwen2.5-Omni 7B | Apache-2.0 ✔ | Yes | $0 | 0.11–0.13 |
| Audio Flamingo 3 / Music Flamingo | **Non-commercial** weights | Yes (17 GB) | $0 | 0.21–0.24 |
| Meta Audiobox Aesthetics (production quality, enjoyment, etc.) | CC-BY-4.0 ✔ | Yes (1 GB) | $0 | High on its own data; **only 0.20–0.26 on generated-music preference pairs**; overrates AI music |
| SongEval, MuQ-Eval, other MOS predictors | **Non-commercial** (MuQ weights); SongEval needs vocals | Yes | $0 | 0.84–0.91 on their own test sets; drop sharply on other music |
| LAION-CLAP (our style check) | CC0 ✔ | Yes | $0 | Prompt match only; a CLAP-based scorer reaches ~70% pairwise |

### Real generate, critique, regenerate pipelines

- **MusicRL (Google):** reward models plus 300k human preference pairs raised listener scores from 3.07 to 3.82. Pushing one reward too hard over-optimised the output.
- **DiffRhythm+ and SongBloom:** preference training (DPO) on SongEval/Audiobox or lyric-error rewards. This improved correctness, and Audiobox rated some AI output *above* real recordings.
- **ACE-Step 1.5 (our model):** deliberately avoids external reward models because of their bias.
- **TuneJury best-of-N:** picking the best of up to 32 takes helps, with diminishing gains. Under heavy optimisation the reward kept rising while the music drifted.
- **SMART:** using an aesthetic score as a reinforcement-learning reward collapsed output into repetition while the score climbed.
- **Rubric scoring with Qwen3-Omni (7 dimensions):** the only reward that improved several metrics at once.
- **ComposerX (multi-agent with a review agent):** beat single-agent prompting, but listeners judged it human 32% of the time, versus 55% for real music.
- **Open judges barely use the audio:** they score about the same without it, follow slot order in pairwise tests, and react to prompt wording as much as to which judge is used.

### What it would cost us

- **Local on the Spark:** $0 per round. Qwen3-Omni needs about a day of setup and 30–90 min of scoring per round.
- **Gemini via API:** under $5 per round, so cost is not the constraint. Accuracy is.

### Recommendation: stay closed, with one optional cheap test

A critic loop is unlikely to turn our remixes into something Derrick likes. The best judge picks the wrong winner about 1 time in 3, and generating text feedback and regenerating from it is the weakest link. Our v3 takes already failed on quality, not on picking.

If Derrick wants a one-day falsification test, it needs no Spark and costs a few dollars:
1. **Human ratings:** he blind-rates about 30 of the existing v2/v3 takes (pass/fail plus 1–5).
2. **Critic scores:** run Gemini 3 Pro (rubric, both A/B orders) and Audiobox on the same takes.
3. **Compare:** if the critic's top 5 holds his favourites well above chance, a critic is worth using as a pre-filter for any future generation work.

Even then, the evidence says a critic narrows the field; a human makes the final pick.

Sources: arXiv 2610.13247 (audio-LLM judges); github.com/Haiwen-Xia/CMI-RewardBench; arXiv 2502.05139 and 2504.21815 (Audiobox); arXiv 2505.10793 (SongEval); arXiv 2402.04229 (MusicRL); arXiv 2507.12890 (DiffRhythm+); arXiv 2606.17006 (TuneJury); arXiv 2610.03589 (rubric RL); arXiv 2404.18081 (ComposerX); ACM 10.1145/3769106 (evaluation survey); Suno human-preference statements (Music Business Worldwide, 2026-11); OpenRouter /api/v1/models (Gemini audio input $0.15–4 per M tokens).
