# Boxing map research: learning from ShadowBoxr

Owner: Boxing research Task Lead (Pico). Coordinator: session-43415b9f-d800-4133-977e-393b093a76a8.
Status (15:18 ET): assigned research complete and reported. Three-song findings checked (ff51ebe); unbuilt stance-switch proposal delivered (b1bad41). Replay calibration correction b101179 is published in integration build b058771 and its actual browser import/Visual Test timing is verified. Research and internal reference only; no redistribution of reference audio/maps.

### Final delivery and evidence
- Delivered relative body/target geometry measurements, calibrated 602-event Back 2 Back replay, and three-song conversion/audio/difficulty findings. Absolute metres and physical contact-plane/output latency remain unmeasured; no false precision claimed. VR Lead owns product converter implementation and hardware playtests.
- Published entry `integration-CJ4n5EMd.js` → `research-BkoRbGTA.js` → `https://www.aerobeat-workouts.com/review/integration/assets/b2b-shadowboxr-DYTuMwJN.json`. JSON is semantically identical to tested b101179 (asset SHA256 fa7e4906089af43d6be9a4c6e52b74d6cb01cadc31afdfea6acc290494da369b). Both charts have corrected first/middle/last starts 2.0015 / 84.2175 / 164.9965 s.
- Actual published Chromium journey downloaded original 32ca9 audio, imported research song, and ran Boxing Visual Test: audio playing at 6.02 / 167.26 s; runtime resolved 602 events with corresponding center timestamps 2001.5 / 84217.5 / 164996.5 ms. No page errors. Flag-off requests no research module/data. Screenshot inspected: `.research/boxpkg/research-entry-public-corrected.png`; raw log `.research/boxpkg/public-corrected-check.log`.
- Caveat: old checker B4 CSS `body.playing` condition timed out while actual Play session was calibrating, with Boxing selected and no lastError. Menu→Test then passed. Entire old checker is **not green**; this does not invalidate measured imported replay timestamps. Physical scoring/webcam/headset output latency are NOT tested here.
- Native acceptance record: owning session `session-10760dfa-bedb-466f-ad9c-9f4232e5d9a7`, rows `research.flag-isolation` and `research.calibrated-replay`, build b058771. Scope is published research isolation/timing replay, not overall game release acceptance.
- Stance-switch schedule is an unbuilt proposal only. No remaining owned implementation or publication task. Retire the research hourly timer after final report.

### Historical 12:13 checkpoint (superseded by final delivery above)
- Sync worker `dc39c821-000d-4888-aca2-d3400c5db1fc` finished; parent reran `node --test test/integration-research.test.js`: **7 pass, 0 fail, 0 skip**, including genuine source audio rebuild. Correction commit `b1011793d81f29ae7a35528752149326c41a0d3a` is pushed on `research/shadowboxr-b2b` and ready for Integration Lead's requested isolated cherry-pick. Bead `aerobeat-web-assembly-0jml` closed by worker.
- Confirmed timing bug: raw event times were about 262.5 ms early against the source-note reference. Both Boxing charts and trace event lists now move +0.2625 s exactly once. Hashes regenerated. No importer/audioManifest/audio bytes, tempo anchors, durations or geometry changed. Both exports validate; every original interval preserved. First event 2.0015 s vs source 2.000; last 164.9965 vs source 165.000. Retained 584-match median residual −0.5 ms, p95 absolute 60.5 ms. Hardware latency remains unknown.
- Focused files: `design/integration-research/b2b-shadowboxr.json`, `test/integration-research.test.js`, `test/fixtures/b2b-shadowboxr-timing.json`. Diagnosis in scratch `.research/boxpkg/sync-diagnosis.md`.
- **Next:** wait for Integration Lead publication message; then verify published bundle carries calibrated first/middle/late times and browser import/Test still work. Do not publish or modify another owner's live tree. Report final limits to Coordinator, then complete goal only when delivered evidence supports it. No active workers or parent jobs remain. `schedule-17` was a worker-collection wait and is obsolete; hourly `schedule-1` stays armed while public verification remains open.

## Proposal: energy-aware stance switches (not implemented)

Requested by Coordinator under Derrick's direction, 2026-12-02. Bead `aerobeat-web-assembly-aqp2`. The intent is to alternate the lead foot so both sides receive comparable work, without asking the athlete to turn during a busy phrase. ShadowBoxr provides a reference cadence (~60 s, ~3 s target-free), **not evidence for the new music-aware policy**. All thresholds below are proposed starting values for playtesting, not safety findings.

### Placement rule

1. Opt-in Dynamic Stance. Keep the chosen starting stance; alternate lead foot at each switch. Do not swap left/right anatomical tracking labels. No switches in songs shorter than 90 s by default.
2. Aim near 60, 120, 180… seconds of song audio, searching ±15 s around each. Use downbeats as candidates; prefer a detected section boundary within one bar, but quiet takes priority over a loud drop. Never switch before 40 s, within the final 30 s, or less than 45 s after another switch. Candidate windows imply roughly 45–90 s between switches.
3. Rank candidates by the RMS audio energy over the upcoming 3 s (RMS means root-mean-square amplitude). Normalize by percentile **within the song**, excluding intro/outro candidates through the timing limits above; never compare absolute dB across songs. Prefer the quietest 40% of candidates. Look for the low-energy side of a transition, not automatically the downbeat of a loud chorus.
4. Choose the sequence for the whole song, not each switch independently. Aim for 45–55% of scheduled non-pause time on each stance. Score = sum(energy percentile + 0.20 × distance from nominal / 15 s − 0.15 × section-boundary bonus) + 0.75 × number of switches × relative stance-time imbalance. Prefer sequences meeting the 45–55% split; otherwise keep the closest feasible split and flag the residual. Do not force an extra awkward switch just to hit a clock target.
5. If a window has no quiet candidate, skip/defer that opportunity rather than force a switch during a drop. Re-evaluate later opportunities and balance. Silence is useful only when it is inside the playable song, not its tail. With missing audio features, use a sparse chart gap/section boundary; with neither available, leave dynamic stance off rather than pretend the analysis ran.
6. At the chosen moment, give a 3 s target-free interval for the lead-foot change. Keep music running; remove or regenerate affected actions rather than shifting all later events. Include punches, guards, knees and obstacles. Clear lingering holds/collision windows at entry and respect pre/post movement margins; exact margins and cue/confirmation design belong to gameplay implementation and playtesting. Resume on the next suitable beat. The example times below are the proposed start of that interval.

### Calculated examples from the actual source audio

An offline scratch script (`.research/sbx2/propose_stance.py`) evaluates downbeats and saved novelty-derived sections; it changes no chart or runtime. RMS values use the same 11,025 Hz mono decode per song and 3 s windows. The example search prefers the 45–55% split, then the score above. Energy percentile is relative to eligible downbeats, not population loudness. These are **proposal calculations**, not an E2E or headset result.

| Source | Proposed switches (audio seconds; map beat) | 3 s RMS dB / energy percentile | Section relation |
|---|---|---|---|
| Back 2 Back, 32ca9, 150 BPM, 167.26 s | 58.0 (145), 134.8 (337) | −12.65 / 16%; −12.79 / 13% | Neither is within one bar of detected boundary; quiet wins. The quieter boundary candidate at 123.6 s was rejected because it leaves too much time in starting stance. |
| Shelter, 1ad55, 200 BPM, 219.89 s | 62.4 (208), 120.0 (400), 165.6 (552) | −12.04 / 39%; −12.78 / 28%; −13.59 / 10% | First is a section start; the others are within one bar of detected boundaries (404 and 548). |

Back 2 Back intervals are 58.0 / 76.8 / 32.46 s including pause time. After removing each 3 s switch pause, scheduled stance exposure is **87.46 vs 73.80 s (54.2/45.8%)**. Shelter is **105.00 vs 105.89 s (49.8/50.2%)**. This counts song-clock time outside proposed pauses, including source rests; it does **not** prove equal punches, muscular effort, or equal exposure after implementation adds safety margins. Before adoption, compare per-stance target/effort counts too, and test the same schedule with either starting foot.

### Ownership and next check if approved for implementation

Bsgen supplies energy/section features and may propose the switch schedule. The converter applies it once after difficulty selection, preserving shared section anchors across levels where possible; do not independently delete targets in both stages. Runtime owns lead-foot state, clear cueing, and pause/resume behavior. The chart representation still needs agreement with those owners; this proposal adds no new schema or UI.

Acceptance would require: no overlapping action windows, no early/late switches, adequate stance duration, music unchanged, clear flat/webcam/VR cues, both starting-foot permutations, chart/effort balance across difficulties, and a real athlete playtest of the 3 s pause. Do not treat score-based difficulty changes as permission to move the athlete's stance without the dynamic-stance setting.

## RESUME — 2026-12-02 12:01 ET

**Current owner:** Pico Task Lead `session-10760dfa-bedb-466f-ad9c-9f4232e5d9a7`; report to Coordinator `session-43415b9f-d800-4133-977e-393b093a76a8`. Remain a bounded research Lead; do not publish releases.

**Done and durable:**
- Back 2 Back extraction, geometry research and replay tool. Research Library entry commit `d9cbcd7` (branch `research/shadowboxr-b2b`) is merged into menu-integration/release branches. Public URL: https://www.aerobeat-workouts.com/review/integration/?research=1 . Library → Research: Back 2 Back (ShadowBoxr). Browser download/import, Play calibration and audio Test verified 07:21 ET; screenshot `.research/boxpkg/research-entry-public.png`. VR hardware and webcam scoring NOT verified. Two checker assertions failed because placeholder counts changed, not because import/play failed.
- Plan status commit `2c9fd45`. Authoring tools on `research/boxing-events-cli`: package builder `58ebd04`, spacing sweep `2229c89`. Product main was reverted cleanly (`10444ab`); do not restore tooling there.
- VR Lead owns converter implementation and Boxing E2Es/goldens on Bead `aerobeat-web-assembly-m5ix.23`: own-side hooks, opposite-hand spacing around 200 ms VR / 250 ms webcam, same-hand 400–450 ms, simultaneous notes → one punch. These are proposals/accepted settings, not this Lead's verified shipped results.
- Five new videos were pulled from Quest using cookie adb, renamed by Derrick, and copied to `.research/sbx2/`: Crab Rave Expert/Hard, Shelter Expert/Hard, calibration. Originals remain in cookie Downloads. Sources: Crab Rave `30560` (Phøenix, 125 BPM), Shelter `1ad55` (TzurS11, 200 BPM). Maps in `.research/maps/`.

**Worker state:** ordinary child `b272a9a1-4e51-4427-8fef-fcdf449970ab` resumed after reboot and has now FINISHED. No new delegation needed. Its scripts, proxies, detections and reports are in `.research/sbx2/`; start with `SUMMARY_sbx2.md`, `compare_hard.log`, `thin_rules.log`, `thin_rule_check.log`, `energy_density.log`, `panel_intervals.log`, `calibration_report.md`. Python venv: `.research-venv/bin/python`. Earlier tools/data in `.research/sbx/`. No parent background shell job remains.

**New findings (worker-reported; inspect supporting files before final claims):**
- Four new extractions: Crab Expert 409 targets/386 source matches; Crab Hard 312/279; Shelter Expert 418/399; Shelter Hard 368/326. Residual timing IQR 25–35 ms after fitted constant offset. Detection misses remain mixed with deliberate thinning.
- Crab Hard uses mapper-authored Hard (427 source notes vs Expert 576). Shelter has no source Hard; Expert/ExpertPlus notes are identical (623), and ShadowBoxr apparently derives Hard from them. Hard is not a strict subset of observed Expert.
- Replace the earlier grid-only rule with minimum elapsed-time thinning: Expert roughly 0.18–0.20 s, Hard roughly 0.35 s. Fitted ranges vary; these are observational models, not recovered code. Hard approach time 1.26–1.36 s vs Expert 1.05–1.10 s, with similar positions/type mix.
- Expert→Hard events/s: Crab 2.65→2.01, Shelter 2.10→1.83. Guards about 4–7% in the new songs. Hand alternation 75–87%.
- Source-map density explains output better than loudness. Shelter quiet sections can remain dense; no supported automatic drop boost/breakdown thinning. This does NOT prove audio energy should be ignored by bsgen; ShadowBoxr is converting an already-authored map.
- CORRECTION: apparent wall suppression is a footsteps/stance panel around every 60 s, with roughly 3 s target-free. Worker reports this across all three songs. Confirm frames/intervals. Do not describe all missed source notes as walls.
- Calibration: height button; arms straight forward while holding both grips; manual glove offsets. No T-pose wizard, measured numbers or target preview. Inspect `calibration_report.md` and frames.

**Important unresolved accuracy limits:**
- No absolute metric geometry ruler was recovered. Earlier metre values assuming 0.5 m contact distance are hypothetical, not measured. Target row DOES affect height; old “row ignored” wording below is superseded. VR heights stay unchanged pending Derrick playtest.
- ±65° hook evidence was 2D image motion on 22 hooks, not validated 3D acceptance performance; 82% hooks/32% straights are image-plane statistics.
- Potential replay sync defect: original extraction had fitted arrival lag −0.263 s. Package may have exported raw `t_song` without +0.263 s correction. Inspect builder/events and verify audio synchronization before calling replay timing exact; notify Integration Lead if a correction is needed.
- Do not infer audio→punch-family rules from Beat Saber cut-direction correlations. Do not turn observed rates into validated safety caps. Easy 0.45 s is extrapolation only, not measured.

**Next executable steps:**
1. Read worker's reports and a few calibration/panel frames; check thinning and energy claims. Resolve hand terminology: target blue=left/red=right, but source saber colour does not determine the assigned target hand.
2. Add verified second-batch findings to this plan, explicitly superseding old grid/wall claims. Send Coordinator `[progress]` with energy/density, Hard-vs-Expert, and calibration conclusions. Share converter-relevant corrections with VR Lead.
3. Inspect/fix replay +0.263 s sync issue with Integration Lead; do not alter its live dirty worktree. Check research on `/review/latest/` only after Release Lead reports publication. Never publish yourself.
4. Update goal/todos and Beads to reflect actual remaining work. Timer remains armed hourly (`schedule-1`; query revision before edits). Existing wait `schedule-16` rev1 was for post-reboot resume and is now obsolete; query/cancel or replace when appropriate.

**Contacts:** Coordinator above; VR gameplay `session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc`; integration `session-4672642e-3b18-4eaa-b364-1df9269fb221`; release `session-4c3a4f76-3b21-4ed8-8d63-f2aa8b810958`; bsgen/publish helper `session-6364dc40-67fe-4170-9abf-f676429d7b6c`. Use exact IDs; milestone reports only.

**Git hygiene:** shared assembly main has other Leads' dirty files and divergent commits. Never reset/rebase it. Make plan-only commits through a clean temporary worktree from origin/main; stage only this Markdown path, push non-force and rebase only that isolated worktree if needed. Scratch data is not pushed, so keep its paths in this section. Historical sections below contain preliminary findings superseded here.

## Second batch: checked findings — 2026-12-02

Parent reviewed energy, thinning, Hard-comparison and panel-interval logs, calibration frames at 10.5/17.0 s, and Shelter's footsteps frame at video 88.5 s. These checks support the conclusions below; they do not recover proprietary code or eliminate tracker errors.

- **Energy:** Crab Rave section loudness/output-density correlation is 0.64, but source/output density is 0.90. Shelter loudness/output is −0.05; quiet beats 516–548 still produce 3.33 events/s. No cross-song evidence for an extra conversion-stage boost at drops or thinning in breakdowns. Musical structure may still help upstream bsgen generation.
- **Difficulty:** detected events/s Expert→Hard: Crab 2.65→2.01; Shelter 2.10→1.83. Crab uses its authored Hard source; Shelter's absent Hard is apparently derived from Expert. Sequential time-thinning at 0.20 s fits Expert with 87%/90%/84% agreement across Back 2 Back/Crab/Shelter; 0.35 s fits Hard with 95%/81% on Crab/Shelter. Broad threshold plateaus and tracker errors remain: these are approximate models, not recovered constants. Regenerated Hard need not be a strict subset of observed Expert.
- **Approach:** visible lifetime Expert→Hard is 1.09→1.26 s (Crab), 1.10→1.36 s (Shelter), consistent with slower Hard targets. Relative positions and broad family mix remain similar. Absolute metres are unmeasured.
- **Correction:** periodic footsteps cards around each 60 s explain the previously misattributed wall gaps. Shelter's card is visually confirmed at song time about 60 s. Panel detection also has short false positives; only repeated roughly 3 s intervals support this finding. Dynamic Stance Mode was enabled: do not force breaks into every AeroBeat chart from this observation.
- **Calibration:** independent Height, Arms and Controller Offset controls. Arms explicitly asks hands straight forward and both grips held; no T-pose instruction. The shown 0 Meters is a manual offset, not measured height. No target preview observed. UI alone does not establish measurement internals.

**Generator recommendation:** collapse simultaneous candidates; preserve source musical timing; use difficulty-specific elapsed-time thinning plus separate hand-recovery constraints; prefer authored easier sources where present; allow slower Hard approach independently of density. Do not add loudness-based boxing conversion rules or periodic interruptions without a product decision. Source cut-direction/family correlation does not establish an audio-to-family classifier.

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
