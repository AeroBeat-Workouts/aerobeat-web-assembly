# Ghost round 3: faithful swings, athletic stances and model choice

Status: Derrick rejected round2 model at18:42 ET. C4 approved diagnosis and plan at18:47, including realistic scripted VR input while he requests a physical Quest recording. No playable republish before explicit model approval.
Owner: pico/session-ac7c7ec8-461f-4036-a216-16f142311665; Coordinator pico/session-43415b9f-d800-4133-977e-393b093a76a8.
Repos: assembly `.ghosts-runtime-candidate` detached49d0426c; renderer `.ghosts-renderer`26bb60b6; preserve current refs and other owners. Beads ofpsj/0rkgj remain active; physicalVR kx9vq and old-reference8jc7r stay open.

## Diagnosis before changes

Observed: Derrick sees no convincing VR wrist rotation or swings. R2 driver holds pitch60° during every cut and permits modest rotation only away from all note windows. Recorder writes complete position/quaternion on every received XR frame, without a sample throttle. Decoder and equipment conversion retain orientation. R2 files contain roughly16–18 valid samples/sec, not a physical90Hz recording. Exact timestamp gaps remain to be measured.

Renderer also moves equipment to its clamped IK hand rather than preserving the recorded controller anchor. This demonstrably shortens unreachable trajectories. Equipment quaternion is copied, but the separate visible hand mesh is reset to identity. Distinct-pose counts did not prove faithful or realistic motion.

Expected: recorded VR controller position and orientation remain authoritative, sampled against the recording clock at each display update. Inferred body/elbows follow the hands, not vice versa; no stretched arms or invented recorded data. Webcam Flow derives saber orientation from calibrated wrist motion mapped onto the player's note-grid plane.

Path: real input → per-frame capture → recorded source/clock interpolation → ghost frame → cosmetic rig/equipment. No evidence yet of quaternion fields being dropped. Alternatives to investigate narrowly: sparse input/render timing and presentation-scale mismatch. Earlier changes proved variation but did not measure angular amplitude or raw-to-render endpoint error. Reproduce with existing exact recordings and measure timestamp gaps, rotations and endpoint errors before/after; preserve source data. No recorder/scorer/identity change is justified without a demonstrated loss.

## Approved execution

1. **Motion:** quantify existing rate/pose loss; preserve full VR equipment pose and readable hand rotation. Fix the rig using recorded/calibrated proportions and body following, not wrist clamping. Update scripted XR input to real cut rotations/arcs and small coordinated body lean; record naturally through normal Play with actual scores. A physical Quest recording is preferred; C4 asks Derrick. Never call IWER physical/native90Hz proof.
2. **Webcam Flow:** derive orientation from calibrated wrist displacement in the same mirrored note-grid coordinates, with correct local blade+X axis. Use recorded timestamps, stable rest behavior and explicit seek/gap reset; no chart-predicted or wall-clock animation. Keep scoring and original data untouched.
3. **Stance:** Flow starts in a light squat, spread feet and slightly bent knees. Boxing starts in orthodox/southpaw guard matching recorded stance where observable; document inference/fallback when source has no tracked feet or stance. Blend body motion from these bases. Do not invent a runtime settings panel.
4. **Model choice:** ask Chip's Spark Center for available image-generation/image-to-3D inventory, commercial-use license and compatible GPU window. Generate a small set of genuinely generated faceless cyan-A athlete concepts, publish a separate choice page with existing-index button through SourceOps. Derrick chooses before final model construction; do not substitute primitive screenshots for generated concepts.
5. **Chosen production model:** implement the chosen design using the motion/stance rig, then actual production turntable/front-side-back and real-scale camera/XR scene proof. Explicit model approval BEFORE same playable link republish; then actual public4native checks.
6. **Documentation:** update review instructions, FREEFORM fidelity references/residuals, live acceptance, Beads and focused regressions; commit/push coherent checkpoints. R2 evidence is historical, not current round3 acceptance.

## Ownership and validation

Use bounded parallel ordinary workers: renderer/rig+stance; assembly webcam orientation. Parent owns XR source timing/driver, integration, concept generation, hardware and publication handoff. No shared-file overlap. Relevant existing tests plus focused regressions and one actual affected-build boundary check per change; stop when agreed checks pass. Assert rendered VR endpoint/quaternion against source, cut angular excursion and fixed limb lengths—not merely distinct values.

Standing spark-c claim belongs to C4: CPUs0–7/8GiB/swap0/software-only for this Lead, one browser context, unique run root/unit, whole-cgroup/all-thread check before context and independent physical cleanup afterward. No GPU image work under that CPU allocation; coordinate an actual compatible GPU lane first. No new Center recipe, paid endpoint or download unless approved. Raw webcam footage remains private. Existing strict recording identities/PBs, ordinary menu/theme/shared world, scoring and ordinary-upload privacy remain protected.

ui_fidelity: FREEFORM cyan-A family; Derrick18:42 supersedes rejected round2 shape and generic stance. Existing R2 comparisons remain historical. New generated concepts are choice candidates, not approved design truth. Pin the chosen reference and record residuals after the actual choice; human model approval remains mandatory.

Resume: first diagnosis sent to C4 at18:46; plan approved18:47. Chip inventory request7f8db46a sent18:48. Next launch bounded workers, measure XR timing, then exercise actual affected build early. No live browser/remote jobs at round3 start.
