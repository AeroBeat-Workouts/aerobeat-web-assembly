# Approved upper-body knee-strike implementation

Status: **implementation APPROVED by Derrick at23:48 Dec3, relayed by Coordinator43415; start only AFTER the Boxing comparison is published and publicly verified.** Owner C19. Planning Bead `aerobeat-web-assembly-cmhu8` is complete. Implementation Bead `aerobeat-web-assembly-cj4yw` depends on public verification `aerobeat-web-assembly-oavfu`. Coordinator confirmed the Pico restart complete at23:52 and released the publication hold. Publication/public verification remains the immediate priority.

## Approved decisions — Dec3,23:48

- **Seated is the same move as normal.** The overhead grab already uses calibrated upper reach. Do not create a Seated-specific geometry or gesture variant.
- **One-handed is an explicit one-hand hold-and-path variant**, using the same phase helper rather than counting a single hit as the two-hand gesture.
- **Drop or ignore old knee charts.** There are no players to protect. Add no compatibility layer and retain no leg-tracking fallback.
- Tune timing on a real device. Coarse video observations do not supply exact timing constants.
- Keep every mode upper-body-only. Menu camera-instruction design remains owned by81394790; do not invent a competing UI.

## Outcome

Teach an overhead two-hand grab/hold, then a controlled downward movement following a visible trail to a knee target. Do not track or require the athlete's actual knee. Support upper-torso webcam capture and VR hand/controller input. Preserve the user's physical calibration.

**Derrick's clarification at19:46 on Dec3, relayed by Coordinator43415: every mode is upper-body-only.** Flow, Boxing and the redesigned knee action must work without visible hips, knees or ankles. Remove lower-body visibility requirements from shared calibration, framing checks, tracking readiness and gameplay judgement; a missing lower-body landmark must never reject an otherwise valid upper-torso session. Audit shared prerequisites, not just the knee toggle. Do not retain a fallback that demands visible legs. Menu layouts owner81394790 is preparing the new camera-instruction mockup; this plan consumes that approved design rather than creating a competing UI.

Use reliable backend-analyzed musical drops and sufficient preparation lead. The backend produces deterministic knee, lane and Mixed annotations from the shared analysis/reservation timeline. Seated, One-handed, mirror, speed, no-obstacles and no-bombs remain explicit pure runtime compatibility transforms, not fresh athlete-specific generation.

## Next evidence and boundaries

1. Inspect both authorized videos and record observed phases, relative motion, target/trail behavior and measured preparation/hold/downstroke intervals. Distinguish what the footage shows from the requested design. Do not infer a musical drop detector or a scoring rule from appearance alone.
2. Current-source inventory is complete. Worker `33d031ca-61d9-4e74-b635-111ead2dee33` returned a bounded read-only report. C19 independently read the chart selection, webcam calibration requirement and knee judgement branches. No implementation or runtime proof was delegated.
3. Agree the annotation/reservation seam with backend6364 and Mixed71ffe. Their reported detector261aef3, backend2f89d2bc, variant plannerbfb6fef and directional-framec5c1112 are dependency handoffs, not installed acceptance of this gesture.
4. Return a concise proposed behavior, smallest affected modules, validation cases and revised ETA for Coordinator/Derrick approval. Only then schedule implementation.

Heavy work, browser use and video decoding remain Spark-only. The earlier21:45–22:15 setup failures remain historical: no frames were decoded then. After verified off-window preparation, the fresh23:00–23:30 grant used Coordinator-owned claim `ed4aa0ced7d54f27bab781cdbad7038a`. The official ARM64 tool passed its hash check on Spark. Exactly two sequential CPU4–7 extractions passed as job39 after the browser closed. Parent inspected both sheets. All owned remote processes and relevant listeners were absent at23:15:05; the actual Coordinator owner is responsible for native release. The tool was never executed on Pico. No knee implementation, new model or competing menu UI was authorized.

## Observed reference behavior — Dec3 review

The short clip was sampled every0.5s into a900×1280 sheet. Its first three samples show both hands overhead around one shared object, the arms descending toward the front of the torso, then a raised knee with the hands/object near the lower torso. Later samples show ordinary punches and ducking before another overhead acquisition. It demonstrates a staged action, not an isolated knee collider. It does not establish what the game actually tracks.

The tutorial was sampled every4s into a1260×1280 sheet. Visible captions explicitly distinguish grabbing the first target with both hands, waiting/following the trail, and pulling down when the second target arrives. Target and trail graphics are visible. This supports a preparation/hold phase separated from the final downward action. The footage is reference material, not art to copy into AeroBeat.

**Timing limits:** the short clip begins with hands already overhead, so preparation and hold durations cannot be measured from its start. Descent and the raised-knee/end state appear across roughly two0.5s sample steps; this is a coarse sequence observation, not an exact1s scoring window. The tutorial's4s spacing cannot resolve a hold or downstroke duration. Neither file contains audio. Do not claim measured musical-drop alignment, exact hold tolerance or a minimum preparation lead from these sheets. Those values need targeted timing review/device tuning before being frozen; they do not justify guessing constants now.

## Proposed behavior for approval

Use one shared positional phase sequence: **prepare → two-hand acquisition/hold → wait/follow → measured descent → terminal contact → recovery**. Acquisition requires both fresh measured hands at the overhead cue. Sustained position defines the shared webcam/VR “grab”; it is not a new grip-button or finger model. The target clock opens descent only after the hold. Measure hand progress along the displayed trail and accept one terminal contact at the virtual knee target. Do not synthesize a knee pose or score a real knee lift. A physical knee lift can be coached, but is not measured evidence.

Keep the same event identity, timing and geometry for drawing and judgement. Premature departure, stale hands, genuine upper-body loss, cancellation or recalibration must reset/prohibit progress; no stale held pose may complete the action. Backend annotations reserve the whole preparation-through-recovery interval and provide enough lead before the musical drop. Ordinary punch approach settings must not be silently stretched to hide inadequate preparation time.

Approved compatibility decisions: **Seated uses the same calibrated upper-reach action as normal, without a special variant.** One-handed deliberately changes the required hand count within the same hold-and-path helper; it does not turn an unrelated hit into a completed gesture. Mirror, speed, no-obstacles and no-bombs remain deterministic runtime transforms of the shared backend annotation. Drop/ignore old leg-contact knee charts instead of adding a compatibility layer. No fresh athlete-specific generation is needed.

## Reference inventory — metadata, not visual observations

Read-only authorized copies are in ignored `.tmp/knee-references/`:

- Third-person `Knee-Strike-Example-Les-Mills.mp4`:9.416667s,720×1280,AV1,60fps,1,305,668bytes.
- First-person tutorial `Knee-Strike-Example-First-Person-Les-Mills.mp4`:100.933333s,720×1280,H264,30fps,14,121,707bytes.

These metadata facts came from `ffprobe` on Dec3 at19:21. Both copies contain video only. Parent inspected the two coarse contact sheets after the23:00 Spark interval; the observations and timing limits are recorded above. No audio synchronization or exact gesture tolerance is claimed.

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

Existing knee targets, timing feedback and projection offer useful rendering seams, but the overhead cue, descending trail and hand-progress feedback do not exist in this path. Keep the virtual endpoint distinct from an allegedly tracked knee. Existing legacy knee charts and recordings describe leg contacts. Derrick approved dropping or ignoring them; replace the path without a compatibility layer or leg-tracking fallback.

The likely module set is gameplay judgement plus a small pure hand-sequence helper; assembly chart selection, calibration and target projection; and renderer target/trail drawing. Existing wrist evidence may be sufficient without new input tracking. Backend annotations and full hand reservations remain owner dependencies. The approved One-handed transform changes the required hand count. Seated uses the normal calibrated upper reach unchanged; the scorer must not invent another variant.

## Smallest candidate approach, subject to evidence

Prefer the existing authored-event, measured-input, judgement and target-rendering seams. Remove actual-leg requirements across every mode, including shared calibration and framing checks. The initial knee and all-mode prerequisite inventories are complete (worker33d, read-only). Shared webcam qualification already requires only nose, shoulders, elbows and wrists; the loss anchors are nose and wrists. Grid bounds use wrists, shoulders and nose, not hips. The remaining explicit lower-body gates are the known knee-enabled calibration requirement and the old knee judgement/visual path. Preserve existing upper-body confidence and elbow requirements; do not redesign calibration geometry or delete optional vendor landmarks without a demonstrated need. Drop or ignore stored leg-contact charts; add no compatibility layer or leg-tracking fallback. Keep one shared phase/geometry interpretation for drawing and scoring, with a clear reset on genuine upper-body tracking loss or cancellation. Do not create a second player, parallel gesture simulation, new generation pipeline or mutable athlete-specific backend chart.

Stance switching is not implemented in C19's stable bases. Left/right punch labels, mirror and calibration yaw are not stance states. The sibling cue mockup must not invent stance scheduling; cross-mode and heading semantics remain Coordinator-owned integration work.

## Proposed validation and documentation

After approval, add focused source tests for phase order, measured hand evidence, premature release, stale/absent hands, cancellation, duplicate scoring and compatibility transforms. Exercise a real composed build through upper-body webcam and VR input: the same visible target/trail must agree with the judgement geometry, and a completed gesture scores once. Capture actual states and use the agreed visual references/tolerances; source tests and screenshots alone are not installed or physical comfort acceptance. Test ordinary Boxing and Flow with hips, knees and ankles outside the image: calibration, framing readiness and scoring must still work. Test the same upper-body action in VR without leg trackers. Preserve valid physical scale and input identity; do not fabricate lower-body measurements.

Document how to prepare and perform the action, its upper-body-only limits, compatibility choices and authoring constraints. Preserve the existing safety, timing and same-world contracts. Record actual test/build results in C19's native acceptance tracker when an implementation scope is approved; do not add speculative required rows now.

## Estimate and approval

Reference inspection did not expand the identified module set. Derrick approved the compatibility and legacy-chart choices at23:48. Timing remains tunable and must be checked on a real device. The source-grounded provisional **knee-action-only** allowance is **24–40 engineering hours (3–5 engineering days)**. The completed shared-input inventory adds **4–8 hours** for unconditional upper-body policy, focused Flow/Boxing regressions and a real upper-torso composed check. The combined provisional estimate is therefore **28–48 hours**, excluding the dependencies and elapsed-time allowances below. No additional hip-based geometry rewrite was found necessary in the inspected sources; actual cropped-camera detection remains to be tested. It assumes a positional hold rather than a new grip classifier, reusable backend analysis/reservations, existing target art/primitives and no new model. Backend work and shared heading integration are separate dependencies. Hardware windows, visual approval and Derrick's physical playtest add elapsed time; allow another half to one day for tuning after first physical feedback if needed. Implementation is now approved, but starts only after public comparison verification. This estimate is not a delivery deadline.
