# Boxing map research: learning from ShadowBoxr

Owner: Boxing research Task Lead (Pico). Coordinator: session-43415b9f-d800-4133-977e-393b093a76a8.
Status: waiting for Derrick's first Quest recording (cookie:~/Downloads). Research and internal reference only: no redistribution, no copying of ShadowBoxr maps into the product.

## Goals

1. **Positioning.** Estimate where ShadowBoxr targets appear relative to head and shoulders (height, reach, lateral spread per punch type), plus approach speed and timing. Compare with AeroBeat's VR Boxing geometry (`2026-11-30-vr-gameplay-input-audit.md`, "VR play-space geometry") and send value changes to the VR gameplay Lead (session-c19cd218).
2. **Video → map data.** A tool that extracts the timed target sequence (time, type, side, position) from a recording and writes a Boxing chart AeroBeat can load, so Derrick can replay it side by side.
3. **Heuristics.** Compare extracted maps against audio (beats, onsets, sections, energy) and write rules for the bsgen pipeline that work for any song.

## Key finding: ShadowBoxr's MP3 path goes through BeatSage

ShadowBoxr does not generate boxing from audio itself. Its patch notes show local MP3s are sent to BeatSage (an AI Beat Saber map generator), and the returned Beat Saber map is converted to boxing targets with ShadowBoxr's own rules ([Steam news](https://steamcommunity.com/app/2341610/allnews/), [developer forum post](https://steamcommunity.com/app/2341610/discussions/0/3830914078559348886/)).

Consequence: ShadowBoxr's feel = (a Flow map) + (a Flow → Boxing conversion). That is the same structure as AeroBeat's converter. The most reliable way to learn its rules is to record a song with a known BeatSaver map and align each boxing target with its source note. Asked the Coordinator (2026-12-01) to request the BeatSaver key and difficulty with each recording.

For goal 3, our heuristics still need to start from audio, because our bsgen pipeline is the BeatSage equivalent. Two layers to learn: audio → note timing (compare to the source map's notes), and note → punch type/placement (compare ShadowBoxr's targets to source notes).

## Tooling (pico)

- Python venv: `~/.dsh/projects/aerobeat/.research-venv` (opencv-python-headless 4.x, librosa 0.11, numpy, scipy). ffmpeg system install.
- Video stays on cookie until copied; processing on pico.

## Results

### Recording 1: Back 2 Back (BeatSaver 32ca9, Expert), standing still, obstacles off (2026-12-01)

**Alignment.** Matching audio onsets puts the video at song time + 28.77 s. Target arrival times, from the target growth fit, line up with the source notes after a constant lag. The timing residual is 0.2 ms median with a 23 ms IQR, and 95% of targets fall within 50 ms. ShadowBoxr keeps every note at its exact source time and does not quantize.

**Extraction** (tracker `.research/sbx/extract_targets.py`, scratch, not in git): 468 targets matched one-to-one to source notes, 22 false positives. The source has 1001 notes in 748 time groups; detected targets cover 466 of those groups. Recall is not yet separated from deliberate drops.

**How ShadowBoxr turns a Beat Saber note into a target.** Cut direction decides the punch type (counts are in the mapping table in `report_still.txt`):

| Source cut direction | ShadowBoxr target |
|---|---|
| Down, down-left, down-right, any | Straight (ring icon) |
| Up, up-left, up-right | Uppercut (tile with up chevron) |
| Left, right | Hook (tile with side chevron) |

- **Row is ignored.**
- **Some diagonal-up notes become guards** (green double shield).
- **Two simultaneous notes collapse into one target** of the same family. They become a guard only about 12 times out of 186.
- **Icon colour is independent of the source saber colour**, so ShadowBoxr reassigns the hand itself.

Mix: straight 44%, uppercut 30%, hook 14%, guard 12% (602 events).

**Density compared with AeroBeat's converter, same map.**

| | ShadowBoxr | AeroBeat converter |
|---|---|---|
| Events | ~602 | 494 |
| Punches | 530 | 271 |
| Guards | 72 | 223 |
| Median gap | 0.21 s (half a beat) | at least 0.36 s by rule |
| 10th percentile gap | 0.15 s | — |
| Same-hand median gap | 0.53–0.59 s | — |

- ShadowBoxr keeps notes only 0.1–0.2 s after the previous group at about the same rate (65%) as isolated ones.
- **Implication:** our 360 ms minimum punch spacing and our "both hands → guard" rule are the main reasons our maps feel sparser and more guard-heavy than ShadowBoxr's.

**Positions** (`.research/sbx/geom.py`). All trajectories converge on one vanishing point, the eye-level horizon straight ahead. Offsets are in units of target size S, at the moment of the punch:

| Punch | Lateral | Below eye |
|---|---|---|
| Straight | ±0.55–0.60 S | 1.5 S |
| Hook | ±0.6–0.75 S | 1.3–1.4 S |
| Uppercut | ±0.5–0.75 S | 0.5 S |
| Guard | centred | 1.1–1.5 S |

Approach speed is constant: about 1.07 s visible for punches, 0.55 s for guards. Absolute metres still need a scale anchor (a worker is measuring glove versus target size).

**Replay package.** `.research/boxpkg/b2b-shadowboxr-still.aeropkg`: 602 events, authoring and runtime validators pass. It was built with `build-boxing-package-from-events.mjs` (branch `research/boxing-events-cli` of aerobeat-web-content-authoring; main reverted at 10444ab). Load it from the browser console with the generated `.load.js` snippet; the game UI has no `.aeropkg` import yet (possible follow-up).
