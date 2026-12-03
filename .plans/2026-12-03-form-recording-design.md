# Form stats and Pro workout recording

Status: design proposal for Derrick's review; implementation NOT approved.
Date: 2026-12-03. Owner: Form & recording Task Lead, reporting to Coordinator session-43415b9f-d800-4133-977e-393b093a76a8.
Design task: aerobeat-web-assembly-rpno. Goal rounds: Maximum safe integer.

## Decision in one minute

Build a **Form** page with honest movement observations, one useful post-workout pointer, and comparable-session trends. Add **Pro: Record this workout**, initially saving silent webcam video locally. Both are accessible from webcam and VR menus/results in the existing theme world.

Do not promise a technique judge, punch power, or accurate webcam speed in metres per second. Existing webcam output is sparse 2D tracking at a target 15 frames per second. VR provides head and hand/controller positions, not a measured whole-body skeleton.

Recommended first slice: local Form summaries/history and local Pro recording on supported webcam/computer configurations. Cloud video and standalone-headset/phone pairing are separate later choices. Existing numeric Capture Data rules remain unchanged; personal video never silently enters that upload path.

Next acceptance: Derrick reviews the product scope, entitlement split and storage choice. No implementation, deployment, paid service or real-person capture is authorized by this document. Proposed layouts below are wireframes, not approved visual goldens (`ui_fidelity: not_declared`).

## What already exists

Inspected current working-tree source on 2026-12-03; several shared assembly files were already dirty and were not edited for this design. This is source feasibility research, not an installed-build test.

- `src/menu/webcam.js`: existing camera permission/lifecycle and mirrored preview; shared production CPU-WASM pose service, target 15 fps. Reuse the existing camera stream and pose service, not another inference loop.
- `../aerobeat-web-vendor-mediapipe/src/mediapipe-normalize.js`: nose, shoulders, elbows, wrists, hips, knees and ankles: 13 named joints, normalized image x/y and confidence. No metric-depth/world-landmark output. Worker normalization has the same reduced shape.
- `../aerobeat-web-input/README.md`: measured-only calibration and confidence/freshness gates; guard, squat/weave and hand-motion observations already exist. Input owns measurement and calibration; gameplay owns score.
- `src/play-movement-recording.js`: disk-backed numeric poses, calibration, input and timeline references, export and local replay. Optional z fields in its generic recorder do not mean the current camera adapter supplies depth.
- `src/xr-capture.js`: reference-space head, controller grips and tracked-hand poses with song-clock references. No measured pelvis, knees or feet.
- `src/capture-upload.js` and `.plans/2026-11-30-vr-gameplay-input-audit.md` lines 587–598: signed-in finished numeric captures upload unless opted out; account capture eligibility, idle-only upload, 10 MiB/file ceiling and 20-item queue. This is not a video service or video consent.
- Assembly README records existing numeric movement replay and explicitly distinguishes it from camera/audio recording. Some historical README release details predate the current VR/capture policy; use the current capture code and dated policy above for that policy.

## Form: what the athlete sees

Entry points: existing main menu **Form** and results **View Form**. Same panel works with pointer/touch, wrist interaction and XR selection. No scene transition. Show one selected session plus a 4-week trend; filter webcam/VR and Flow/Boxing separately. Unsupported measures say why rather than showing a zero.

Top: tracking coverage and a short explanation: “Movement estimates, not a medical assessment.” Avoid a single authoritative form grade. Default to one positive observation and one optional practice suggestion after play, not constant live correction.

Proposed entitlement split for review: basic per-session observations available to everyone; saved comparisons and recording/review are Pro. Safety/tracking warnings and the ability to export/delete personal data are never paywalled. Entitlement expiry stops new Pro recording but must not block access to, export of, or deletion of existing local recordings.

### Metric feasibility and definitions

| Measure | Webcam | VR without external camera | Presentation and limit |
| --- | --- | --- | --- |
| Arm balance | Compare per-hand reach and travelled distance relative to calibrated shoulder width, using valid paired samples. Compare matched punch families when available. | Compare measured hand travel/reach relative to head/body calibration. | “Left/right travel 48/52%”, not a demand for perfect symmetry. Separate chart demand from movement; do not penalize a one-handed passage. |
| Punch speed / velocity | Only projected hand-motion rate: aspect-corrected image displacement divided by elapsed measured time and shoulder-width scale. Prefer typical speed over noisy peaks. | Timestamped XR hand/controller displacement can support m/s within stable XR reference space. | Webcam label “Relative hand speed (shoulder-widths/s)”, not m/s. VR label “Controller/hand speed estimate”, not fist speed/power. Show sample coverage and compare same source kind. |
| Squat depth | Relative hip lowering from standing baseline normalized to body scale; optional projected hip–knee–ankle bend when all joints visible. | Head lowering from standing baseline only. | Webcam “Hip drop estimate”; VR “Head dip”, explicitly NOT squat depth. Do not infer knee alignment or prescribe a safe depth. Require optional standing baseline/full-body framing; normal T-pose alone is not a squat calibration. |
| Posture pointers | Camera-plane shoulder-line tilt, torso lean and guard return relative to personal baseline; stance-width consistency only when both ankles are visible. | Head/hand movement and guard-return proxies only. | Describe observed movement: “Hands returned near your starting guard on 7/10 eligible punches.” Avoid “unsafe spine”, “bad knees”, or clinical advice. |

Velocity uses measured timestamps, never rendered/predicted positions. Exclude tracking gaps, source changes, recalibration jumps and implausible discontinuities; do not interpolate a fast punch across a missing segment. At 15 fps (~67 ms between observations), peak punch velocity can be missed entirely. Use a robust session median/upper percentile only after device/fixture validation; no public technique threshold is established yet.

Guard-return timing uses a small stable measured interval after a matching punch, not the instant a single noisy sample crosses the face region. Report only eligible opportunities. Projected angles need source-aspect correction and remain view-dependent; camera facing changes make cross-session angle comparisons invalid.

Each metric retains valid duration/opportunity count, source, setup/calibration summary and algorithm version. Missing joints yield **not enough tracking**, not poor form. Do not combine metrics across calibration/source changes without segmenting them. Form analysis is read-only and must not alter scoring, calibration or tracking-loss behavior.

### Progress over time

Keep compact session summaries locally: date, duration, mode/input/source, map/difficulty or workout identity, measure values, eligible counts, coverage and metric version. Raw video/trajectories are not required for trends. Show last session versus the median of recent comparable sessions, not a noisy best-ever peak.

Separate webcam relative speed from XR m/s, controllers from hands, and setup changes from apparent improvement. Allow session deletion and “Clear Form history.” Proposed local history has no automatic expiry but remains athlete-deletable; disclose browser/site-data clearing and lack of cross-device recovery. Account summary sync is an optional later feature requiring its own disclosed storage policy, not piggybacking on training-data capture.

## Pro recording: minimal useful flow

1. Athlete selects **Record this workout** before Start (default OFF every session). Explain “Silent personal video, saved on this device. Nothing uploaded.” Browser camera permission alone is not recording consent.
2. Preview/framing and storage availability check. Reuse webcam-play stream; recording failure cannot stop the workout. Choose a supported actual codec using browser capability checks; provisional target 720p, 24/30 fps, 2–4 Mbps, not a guaranteed setting.
3. Short visible countdown. Persistent red **REC + elapsed time + Stop recording** in flat and XR UI. Pause stops adding workout footage; clearly show paused state. No hidden background recording; end/disconnect stops it. A fresh session always requires Start again.
4. Results: private video replay, timeline markers and optional measured skeleton/observation overlay. Preserve source orientation; a mirrored preview must not silently reverse left/right analysis. Save locally / Export / Delete. No social button in v1.
5. Record video chunks incrementally to browser-local storage with a bounded write queue and explicit failure. Do not retain a full workout Blob in RAM. Verify recoverability/codec chunk handling before choosing the container path; the numeric recorder is a lifecycle precedent, not a reusable video format.

Record only webcam pixels by default: not the whole screen, microphone, song audio or bystander audio. Avoid copyrighted soundtrack copies. Markers reference the song clock plus recording timestamps and pause segments. They are observations, not frame-exact proof. Numeric replay remains distinct from personal video replay.

### Webcam recording during VR

- **Computer + webcam + supported headset/browser:** optional external webcam can record the athlete during VR. Ask explicitly for that camera; ordinary VR play remains camera-free. Avoid starting full pose inference merely to record video. If camera Form is also enabled, it adds separate inference cost and needs performance validation.
- **Standalone Quest:** a phone or computer must film from outside. A paired-camera companion with explicit pairing, a countdown and clock/segment synchronization is a later slice. Expect headset occlusion and uncertain head/face observations. Never imply the headset's passthrough or tracked controller poses are a recording of the athlete.
- Form/history/replay panels remain accessible in VR even when recording is unavailable; show the supported setup explanation. No silent fallback to screen capture or a network camera.

## Privacy, consent and retention choices

| Option | Benefits | Cost/trade-off | Recommendation |
| --- | --- | --- | --- |
| Local summaries only | Small, no media upload, useful trends | Browser/device-specific; no automatic recovery | First Form slice |
| Local personal video | No server video bill or upload; offline replay | Hundreds of MB/run, browser quota/eviction; local device access matters | First Pro recording slice |
| Private cloud video | Cross-device library/recovery | Storage, playback bandwidth, deletion/retention operations, stronger personal-data exposure | Later explicit opt-in, capped plan |
| Cloud video analysis | Potential heavier models | Upload/privacy burden plus compute/transcode cost; current requirements do not need it | Do not build now |

Existing numeric Capture Data account opt-out and finished-run/idle upload rules remain in force. Local video permission is separate; numeric opt-in/default eligibility must never authorize video upload. Turning numeric capture off must not be undone by enabling Pro recording. Video stays out of numeric capture queues, training datasets, logs, Beads and QA artifacts. No face recognition or training reuse.

Proposed local retention: temporary unsaved video is removed on explicit Discard or replacement after warning; Save creates a deliberate local library entry. Saved items remain until athlete deletion/site-data eviction, with an estimated size and delete controls. Never silently delete a saved recording to make room. Storage full/unavailable means a clear error and a playable workout, not an unexpected cloud upload.

If cloud is approved later: separate per-item “Save privately to cloud”, no public URLs by default, authenticated owner-only access, explicit quota; proposed 30-day expiry displayed before upload with athlete deletion at any time. Define primary-object deletion timing and backup expiry honestly before launch; do not promise immediate erasure from backups. Costs below exclude backups. Existing account deletion/age rules must be reviewed with the account owner before personal-video launch; this design does not rewrite those rules. Warn that the camera can include other people/home surroundings; recording is not consent to share them.

## Storage and cost envelope

Planning arithmetic, not a vendor quote or paid authorization. Decimal GB; video bitrate dominates, container overhead is extra.

- 30 min at 2–4 Mbps: `bitrate × 1800 / 8` = **450–900 MB**.
- Ten saved workouts: **4.5–9 GB per athlete**. One thousand athletes at that allowance: **4.5–9 TB**.
- Illustrative cloud storage at **$0.02/GB-month**: **$0.09–0.18/athlete-month**, or **$90–180/month per 1,000 athletes**. Not a current provider price.
- At illustrative paid egress **$0.09/GB**, one complete playback of all ten: **$0.41–0.81/athlete**. Repeated plays multiply that; some providers price egress differently.
- Add request fees, database/index cost, transcodes (avoid for local-first), backups, operations and support. A 30-day rolling library caps retained storage but not upload/playback traffic.
- Local-only: no server video storage/inference API cost. Athlete still pays device space, energy, browser encoding cost and possible network data when exporting elsewhere.

Rough engineering range: **2–3 engineer-weeks** for initial metrics/history/confidence UX; **2–3 more** for local recording/review and cross-browser/VR coexistence QA. Paired standalone camera: **+2–4 weeks**. Cloud library: **+2–4 weeks**, pending existing account/storage API fit. These are sizing estimates, not promises; phone encoder/storage support is the first uncertainty. No subscription price recommendation until entitlement and cost cap are chosen.

## Wireframes (illustrative values only)

```text
FORM                      Webcam · Boxing     [Last 4 weeks]
Tracking: 87% useful samples                 [What this means]
Arm travel     L 48% | R 52%     Similar to recent sessions
Hand speed     2.1 shoulder-widths/s          Relative estimate
Hip drop       Not enough lower-body tracking
Your next focus: return hands toward your starting guard.
[Session details]   [History]   [Record next workout · Pro]
```

```text
RECORD THIS WORKOUT · PRO                 [Camera preview]
Silent video · This device only · Estimated 450–900 MB / 30 min
[ ] Record this session                  [Check framing]
[Back]                                              [Start]

During play:   ● REC 04:12     [Stop recording]
Results:      [Play video] [Save locally] [Export] [Delete]
```

XR uses the same readable panels and controller/hand targets, not a scene swap. Show a text REC label as well as color. Permission denied, unsupported recording, low disk, paused, interrupted and video-unavailable states require clear actions; Form statistics remain usable independently.

## Delivery order if approved

1. **Metrics definitions and proof:** Form owner collaborates with input/XR owner on read-only observations. Test known synthetic movement, missing/occluded joints, left/right mirroring, source/reset boundaries and comparable-session math. Establish uncertainty with real consenting athlete trials before technique claims.
2. **Local Form/history:** menu integration owner places panels in the existing theme; summaries only. Documentation explains estimated units and unavailable metrics.
3. **Local Pro recording:** assembly/video owner handles camera/encoder/storage lifecycle, entitlement and timeline review. Browser capability spike first; no second inference pipeline.
4. **Affected-build QA:** real composed review build, fake-camera scenarios plus IWER; actual permission/start/stop/pause/save/export/delete, quota/interruption, offline/no-video-upload and unchanged scoring/capture opt-out. Capture candidate goldens for approval. Physical low-end phone/Quest/computer checks must verify recording does not harm tracking/play comfort. This is a future validation plan, not completed acceptance.
5. **Documentation and approval:** update product docs, account privacy copy, supported-device matrix and retention explanations before release. Cloud/pairing require separate approved slices and owners.

No product test suite or screenshots were needed to validate this design-only document. Source references were checked, metrics separated by available data, storage arithmetic checked, and changes scoped to this document. No product QA, performance, visual fidelity or installed acceptance is claimed.

## Review choices

Approve or revise: (1) local-first scope, (2) basic-session versus Pro-history entitlement, (3) webcam relative speed instead of unsupported m/s, (4) VR head dip instead of invented squat depth, (5) external-camera pairing and cloud deferred. Implementation tasks are intentionally not created until this design is approved; rpno covers the design deliverable only.
