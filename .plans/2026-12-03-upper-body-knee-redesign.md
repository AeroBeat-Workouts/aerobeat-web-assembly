# Upper-body knee-strike redesign: planning draft

Status: **planning and reference preparation only; implementation is not approved.** Owner C19, Bead `aerobeat-web-assembly-cmhu8`. Coordinator43415 authorized the plan/ETA after Infinite and explicitly authorized preparation during the hardware wait at19:19 on Dec3. Infinite QA remains the immediate delivery priority.

## Outcome

Teach an overhead two-hand grab/hold, then a controlled downward movement following a visible trail to a knee target. Do not track or require the athlete's actual knee. Support upper-torso webcam capture and VR hand/controller input. Preserve the user's physical calibration.

**Derrick's clarification at19:46 on Dec3, relayed by Coordinator43415: every mode is upper-body-only.** Flow, Boxing and the redesigned knee action must work without visible hips, knees or ankles. Remove lower-body visibility requirements from shared calibration, framing checks, tracking readiness and gameplay judgement; a missing lower-body landmark must never reject an otherwise valid upper-torso session. Audit shared prerequisites, not just the knee toggle. Do not retain a fallback that demands visible legs. Menu layouts owner81394790 is preparing the new camera-instruction mockup; this plan consumes that approved design rather than creating a competing UI.

Use reliable backend-analyzed musical drops and sufficient preparation lead. The backend produces deterministic knee, lane and Mixed annotations from the shared analysis/reservation timeline. Seated, One-handed, mirror, speed, no-obstacles and no-bombs remain explicit pure runtime compatibility transforms, not fresh athlete-specific generation.

## Next evidence and boundaries

1. Inspect both authorized videos and record observed phases, relative motion, target/trail behavior and measured preparation/hold/downstroke intervals. Distinguish what the footage shows from the requested design. Do not infer a musical drop detector or a scoring rule from appearance alone.
2. Current-source inventory is complete. Worker `33d031ca-61d9-4e74-b635-111ead2dee33` returned a bounded read-only report. C19 independently read the chart selection, webcam calibration requirement and knee judgement branches. No implementation or runtime proof was delegated.
3. Agree the annotation/reservation seam with backend6364 and Mixed71ffe. Their reported detector261aef3, backend2f89d2bc, variant plannerbfb6fef and directional-framec5c1112 are dependency handoffs, not installed acceptance of this gesture.
4. Return a concise proposed behavior, smallest affected modules, validation cases and revised ETA for Coordinator/Derrick approval. Only then schedule implementation.

Heavy work, browser use and video decoding remain Spark-only. The later21:45–22:15 media grant expired: both approved FFmpeg setup routes failed before decoding, so **zero frames have been inspected and no motion intervals have been measured**. Static download reset; the Spark wheel download failed its hash check, which was preserved. Coordinator then required verified off-window Pico input preparation before rebooking. The full official ARM64 wheel and extracted tool are now staged in owned Pico scratch; parent hash verification passed22:41. The ARM executable was not run on Pico. Actual frame extraction still needs a fresh resource grant and claim. No alternate-host browser, new model, competing UI or knee implementation is authorized. The28–48hour engineering estimate remains provisional until the visual review.

## Reference inventory — metadata, not visual observations

Read-only authorized copies are in ignored `.tmp/knee-references/`:

- Third-person `Knee-Strike-Example-Les-Mills.mp4`:9.416667s,720×1280,AV1,60fps,1,305,668bytes.
- First-person tutorial `Knee-Strike-Example-First-Person-Les-Mills.mp4`:100.933333s,720×1280,H264,30fps,14,121,707bytes.

These facts came from `ffprobe` container inspection on Dec3 at19:21. Both list only a video stream, so no audio synchronization evidence is available from these copies. **Neither video's frames have been inspected yet.** No movement timing, target behavior or gesture tolerance is claimed.

In a separately approved Spark interval, first sample the short clip at coarse intervals and survey the tutorial sparsely. Then inspect a few adjacent frames around actual visible grab, hold, descent and release phases. Refine only relevant intervals rather than transcoding the whole tutorial. Keep all extracted frames/contact sheets in ignored scratch. Commit original notes and timing measurements only, never third-party video or extracted art.

## Questions to settle from footage and existing source

- What visible event starts the grab, and what demonstrates a hold rather than two unrelated hand contacts?
- Do both hands follow one target together or separate targets? How does the target move relative to the athlete's shoulders and lower torso?
- Is the downstroke continuous tracking, a timed terminal contact, or both? What does release/recovery look like?
- What can a webcam actually observe when the knees are outside its image? Which part of the requested action can VR observe without leg trackers?
- What minimum lead and full reservation are needed for preparation, hold, descent and recovery? Measure first; do not guess constants.
- What is the approved Seated/One-handed behavior? Do not silently replace a two-hand hold with a one-hand hit. Keep mirrored geometry and heading transforms consistent between rendering and judgement.

## Current behavior and concrete changes needed

The current knee action is a **measured leg contact**, not a hand sequence. Gameplay `src/session-coordinator.js:1940–1965` requires fresh measured `kneePose` for the correct side before awarding a hit. It has no overhead acquisition, hand hold or downward-path qualification. Reuse its event clock, duplicate-hit prevention and scoring feedback; do not manufacture leg measurements to satisfy it.

VR currently selects its denser no-knee chart even when the knee option is enabled. Assembly `src/gameplay-mode-selection.js:58–65` makes that selection explicit. The webcam path also requests visible knees when its knee option is on (`src/index.js:3235–3243`). A new upper-body action therefore needs both chart selection and calibration-policy wiring, not just a replacement collision check.

Both inputs already provide measured wrist positions and frame/calibration identities. Webcam coordinates can extend outside the grid, but raised wrists must remain visible. VR supplies hands, not knees or elbows. Its present evidence does not encode an actual grip-button or finger-clench action. The simplest shared interpretation of “grab” is therefore a measured two-hand position held at the cue; a literal grip requirement would be a wider, input-specific change.

Existing knee targets, timing feedback and projection offer useful rendering seams, but the overhead cue, descending trail and hand-progress feedback do not exist in this path. Keep the virtual endpoint distinct from an allegedly tracked knee. Existing legacy knee charts and recordings describe leg contacts; agree an explicit action/version or compatibility policy before changing their meaning. Prefer one new approved path over maintaining two competing recognizers indefinitely.

The likely module set is gameplay judgement plus a small pure hand-sequence helper; assembly chart selection, calibration and target projection; and renderer target/trail drawing. Existing wrist evidence may be sufficient without new input tracking. Backend annotations and full hand reservations remain owner dependencies. The One-handed transform and reachable Seated endpoint need explicit decisions; neither can be improvised by the scorer.

## Smallest candidate approach, subject to evidence

Prefer the existing authored-event, measured-input, judgement and target-rendering seams. Remove actual-leg requirements across every mode, including shared calibration and framing checks. The initial knee and all-mode prerequisite inventories are complete (worker33d, read-only). Shared webcam qualification already requires only nose, shoulders, elbows and wrists; the loss anchors are nose and wrists. Grid bounds use wrists, shoulders and nose, not hips. The remaining explicit lower-body gates are the known knee-enabled calibration requirement and the old knee judgement/visual path. Preserve existing upper-body confidence and elbow requirements; do not redesign calibration geometry or delete optional vendor landmarks without a demonstrated need. Resolve stored leg-contact chart compatibility without retaining a leg-tracking fallback. Keep one shared phase/geometry interpretation for drawing and scoring, with a clear reset on genuine upper-body tracking loss or cancellation. Do not create a second player, parallel gesture simulation, new generation pipeline or mutable athlete-specific backend chart.

Stance switching is not implemented in C19's stable bases. Left/right punch labels, mirror and calibration yaw are not stance states. The sibling cue mockup must not invent stance scheduling; cross-mode and heading semantics remain Coordinator-owned integration work.

## Proposed validation and documentation

After approval, add focused source tests for phase order, measured hand evidence, premature release, stale/absent hands, cancellation, duplicate scoring and compatibility transforms. Exercise a real composed build through upper-body webcam and VR input: the same visible target/trail must agree with the judgement geometry, and a completed gesture scores once. Capture actual states and use the agreed visual references/tolerances; source tests and screenshots alone are not installed or physical comfort acceptance. Test ordinary Boxing and Flow with hips, knees and ankles outside the image: calibration, framing readiness and scoring must still work. Test the same upper-body action in VR without leg trackers. Preserve valid physical scale and input identity; do not fabricate lower-body measurements.

Document how to prepare and perform the action, its upper-body-only limits, compatibility choices and authoring constraints. Preserve the existing safety, timing and same-world contracts. Record actual test/build results in C19's native acceptance tracker when an implementation scope is approved; do not add speculative required rows now.

## Estimate and approval

A final ETA is pending visual reference inspection and the design decisions above. The source-grounded provisional **knee-action-only** allowance is **24–40 engineering hours (3–5 engineering days)**. The completed shared-input inventory adds **4–8 hours** for unconditional upper-body policy, focused Flow/Boxing regressions and a real upper-torso composed check. The combined provisional estimate is therefore **28–48 hours**, excluding the dependencies and elapsed-time allowances below. No additional hip-based geometry rewrite was found necessary in the inspected sources; actual cropped-camera detection remains to be tested. It assumes a positional hold rather than a new grip classifier, reusable backend analysis/reservations, existing target art/primitives and no new model. Backend work and shared heading integration are separate dependencies. Hardware windows, visual approval and Derrick's physical playtest add elapsed time; allow another half to one day for tuning after first physical feedback if needed. This is an estimate for the later approved implementation, not a delivery commitment or permission to start it.
