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

### Audio heuristics, first pass (one song only: Back 2 Back, Expert)

Full report: `.research/sbx/heuristics_run.log`, `heuristics_b2b.json`. Script: `heuristics.py` (scratch, not in git).

Tags:
- **[S]** supported by this song
- **[W]** weak
- **[G]** guess, needs more songs

**What we found:**
- **Grid.**
  - Events sit on beats (47%) and half-beats (37%), almost never on quarter-beats (4%).
  - ShadowBoxr keeps 77% of on-beat notes and 75% of half-beat notes, but drops 96% of quarter-beat notes.
  - librosa's beat tracker gave 152 BPM instead of 150 and drifted. A phase-aligned period refinement found 149.97 BPM. Downbeats were found from kick plus chord-change accent, correct in 13 of 13 blocks.
- **Fill.**
  - Beats are filled about 70% of the time, almost regardless of onset strength (AUC 0.55).
  - Half-beats are chosen by onset strength, mostly snare band (AUC 0.77).
  - Percussive onset picking alone scores F 0.78, the same as "every half-beat".
- **Density.**
  - 3.6 events/s average, 5–7 slots per bar, at most 5.6 events/s over a bar.
  - Density does **not** rise with loudness. It is flat or slightly inverse. The two sparse stretches are where the source map has wall sections: ShadowBoxr drops punches while obstacles run.
- **Bursts.**
  - Two thirds of slots are in half-beat bursts of 3–6, which start on beat 1 or 3 and end on beat 2 or 4.
  - Hands alternate 87% of the time (92% inside bursts).
  - Same-hand median gap: 1 beat.
- **Type.**
  - Audio barely predicts punch type: 51% accuracy against a 44% baseline.
  - Type follows source cut direction instead.
  - Sequence structure is strong: straight→uppercut 41%, uppercut→straight 64%, uppercut→guard 2%. Same-type repeats are below chance.
- **Sections.**
  - Novelty segmentation is accurate to about one bar.
  - Boundary downbeats carry a slot 87% of the time, with a short pickup before them.
- **Repetition.** Bars vary around a few rhythm templates; none repeats exactly.

**Draft generator rules for bsgen (Boxing, Expert):**
1. Refine tempo and phase by onset alignment. Find downbeats by low-band accent [S].
2. Candidate slots are beats and half-beats only. Quarter-beats are at most 4%, as pickups [S/W].
3. Fill about 70% of beats, dropping only the quietest 10%. Fill the top ~50% of half-beats by snare/full onset strength [S].
4. Target 6 slots per bar (5–7). Average about 3.6 events/s; cap a bar at 5.6 events/s [S for this map]. Difficulty scaling [G].
5. Do not scale density with loudness. Use ±15% from novelty [W/G]. Leave a 6–10 beat rest around dodge/obstacle runs [S].
6. Build phrases from 3–6 slot half-beat bursts, separated by 1–1.5 beat gaps [S].
7. Alternate hands about 87% of the time. Minimum same-hand gap 0.5 beat (0.25 in under 5% of cases) [S].
8. Type mix: straight 44%, uppercut 30%, hook 14%, guard 12%. Draw types from the transition matrix [S]:
   - straight dominates on beats, especially beat 4;
   - uppercut and guard go on half-beats;
   - guard goes on the weakest slots;
   - never put a guard after an uppercut;
   - cap runs of one type at 3–4.
9. Put a slot on each section-boundary downbeat, with a 2–4 slot pickup before it [S/W].
10. Doubles: about 3% of slots, on strong beats only [W].
11. An audio→type mapping (pitch, syncopation, sustain) is not supported; needs more songs [G].

**Gaps:**
- One constant-tempo song with no real drops or breakdowns, so the energy rules need more recordings.
- Obstacle timing in ShadowBoxr is not extracted yet.

### Metric positions and VR recommendations (sent to the VR gameplay Lead, 2026-12-01 20:15)

**Method.** Every target flies on a straight line toward the eye-level vanishing point. That makes its offset, in units of target size S, constant along the path.
- **Field of view.** The recording's horizontal FOV is about 79° (focal length f ≈ 580 px at 540p), self-calibrated from pure head rotations.
- **Depth at contact.** At contact, depth ≈ 1.9 × the tracker's target size (from the glove vs target ratio over 45 contacts; `glove_report.txt`).
- **What is reliable.** Angles are robust.
- **What is assumed.** Converting to metres assumes a contact depth of about 0.5 m. Glove contacts give no real-world ruler because the glove model is oversized. The floor-lane analysis (`floor_scale_report.txt`) confirms the vanishing point and same-side lanes but gives no clean absolute scale. Treat metres as ±20%.

| Punch | Lateral from centre | Below eye | Body landmark |
|---|---|---|---|
| Straight | ±17° (±0.15 m) | 38° (0.39 m) | shoulder / upper chest, in front of own shoulder |
| Hook | ±18–21° (±0.16–0.19 m) | 35° (0.35 m) | shoulder height, own side |
| Uppercut | ±15–21° | 15° (0.13 m) | chin, own side |
| Guard | centre | 30–38° | chest/face centre |

Targets approach at constant speed and are visible for about 1.0 s (punches) or 0.55 s (guards). Blue targets are left-hand, red are right-hand.

**Recommendations for AeroBeat VR Boxing:**
1. **Keep** the hit plane (0.875 × reach ≈ 0.54 m).
2. **Check straight height.** The converter puts straights in row 0, while row 1 is shoulder height. That may place straights one cell (about 0.4 m) above the shoulder; ShadowBoxr puts them at the shoulder or upper chest.
3. **Keep hook targets on the punching hand's own side** and check only the swing direction. Today we cross the midline.
4. **Uppercut** targets go at chin height, own side.
5. **Lateral spread** of ±span/8 is fine.

### Hook swing direction (sent to the VR Lead for Bead m5ix.23, 2026-12-01 21:09)

**Source:** 22 hooks from the recording where Derrick moves. Directions are measured in the image plane, corrected for head motion. 0° means straight inward toward the body's midline; positive angles point upward.

**Hook direction at contact:**
- median +32°
- IQR +15° to +53°
- 10th–90th percentile −57° to +61°
- 86% of hooks have an inward component

**Recommended check:** an inward cone of ±65° around horizontal, allowing forward motion. It accepts 82% of hooks and 32% of straights.

**Wind-up is not measurable.** At −200 ms the glove is out of view, so the check does not require the hook to start outside the target.

**Decided:** for 0.1.1, hooks go in the punching hand's own inner column and the hit check is direction only.

Raw data: `.research/sbx/hook_path.json`.

### Status (2026-12-02 07:22)

**Playtest entry is live.**
- URL: https://www.aerobeat-workouts.com/review/integration/?research=1
- Path: Library → "Research: Back 2 Back (ShadowBoxr)".
- Verified with Playwright against the public URL:
  - the BeatSaver download and SHA check pass;
  - the map imports, then Boxing Play and Test both run;
  - no page errors with the flag on or off.
- Default variant is knee Boxing. Turn knee strikes off to compare with ShadowBoxr.

**Converter changes for 0.1.1, owned by the VR gameplay Lead (Bead m5ix.23):**
- Split spacing floors:
  - opposite hand ≈ 200 ms in VR, 250 ms on webcam;
  - same hand 400–450 ms.
- Two hands at once → one punch, replacing the guard.
- Hooks on the punching hand's own side, accepted within ±65° of inward.
- A sweep over 5 maps is in the Bead. Tool: `scripts/measure-spacing.mjs` on branch `research/boxing-events-cli`.

**Next:** analyse Derrick's 2–3 extra recordings (songs with drops or breakdowns, standing still, obstacles off) to confirm the audio rules, then write the final bsgen rules.
