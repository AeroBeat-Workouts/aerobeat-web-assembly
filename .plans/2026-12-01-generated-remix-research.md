# Generated remix research (AeroBeat)

Status: **test 1 v2 ready for Derrick to listen.** v1 (MIDI sketch input) did not pass Derrick's quality bar; v2 uses the real recording as input (research only). Test 2 (lyrics) waits for Derrick's approval of test 1.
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
