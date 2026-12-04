# Pro: Form Tips + Record Workout

Status: approved product direction from Derrick, 2026-12-03 16:32; implementation in progress. Backend route summary approved by Coordinator at 16:42; contract handed to bsgen for implementation/deployment.
Owner: session-aea0dbac-1652-439d-97e6-f016fdc9eb49. Coordinator: session-43415b9f-d800-4133-977e-393b093a76a8. API implementation: Backend Lead2 session-e5a42381-4b4d-4ec5-acb8-1ba73ec55cdb. Deployment: bsgen session-6364dc40-67fe-4170-9abf-f676429d7b6c.
Beads: delivery f0hw; original design rpno (closed); browser recorder g505i; API client xw72t. Goal cap: Maximum safe integer.
Implementation modules were developed in isolated `/home/derrick/.dsh/projects/aerobeat/.form-recording-work` (initial base 778e1109). The production host patch and built checks now use isolated `/home/derrick/.dsh/projects/aerobeat/.form-recording-host`, based on menu owner-approved c0b6688480f1d62f0331cbec69c8db8335e73e02 with renderer445e1d18801c522f1ce1a6e6ffc12d54ec23d0ba. Never modify/rebase the shared dirty checkout or menu owner's live tree. Menu owner retains live integration; this does not authorize0.1.3/public enablement.

## Current decision and next check

**One Pro feature, not separate Form and recording products.** Requires one webcam; supports two. Sign into AeroBeat on each camera device, enable recording mode, place front/side cameras, then play webcam or VR from either page (or the headset). Video is private on our server, not local-only. Record the entire playlist from its start until completion or early end. Route straight to feedback after either ending.

**Three workout slots per Pro athlete**, visibly shown. Each slot contains up to two camera videos and its analysis. Oldest is automatically replaced. This supersedes the initial local-first proposal, ten-recording costing, free-Form split, and deferred camera pairing.

Current checkpoint20:25ET. Continue this goal; do not land or enable publicly. Wireframes remain proposals (`ui_fidelity: not_declared`).

1. **Complete source slice:** consent/privacy/retention design, actual positive v1 HTTP feedback, saving-only camera lease, failed-player end and explicit default-off previous-camera-setup choice. Product0d44f0e3 passed110 checks and the1445-module build; coherent changes pushed through89f67196. Current source additionally contains private hit metadata eb2dd6b1 and explicit v1/v2 plus budget-pause projection22f56cc6. Their combined affected build still needs validation.
2. **In progress: newly approved analysis timing and limits.** Root relayed Derrick's19:39 decision: analyze the whole private video at2fps, with10fps in ±0.75s windows around each game's actual scored-hit commits; maximum60min, $10/month compute hard cap, one job at a time and no idle worker. Keep old modest2d-v1 feedback readable; new sampling uses explicit modest2d-v2 and cannot compare across versions. Budget exhaustion must say analysis is paused, not queued. Root20:17 selected local recording stop at59:30, a last-minute countdown, and API60:00+15s in-flight/finalize grace; analysis never exceeds60:00. API Lead2 accepted this policy. Actual byte/chunk capacity still must fit two cameras at the chosen encoder rate.
3. **Next product check:** build the committed client in the existing isolated QA worktree and request a fresh Spark window for the paired-control retry; do not wait for independent timing work to begin that check. In parallel, finish actual scorer-commit capture, per-camera pause timing and the approved graceful cap, then rebuild and exercise those changes plus the actual v2 HTTP body. Each run must name its actual built source; a baseline control pass is not final new-policy acceptance. Worker2aa2 owns the controller/feature/panel/indicator/recorder slice and tests; no app API extension is needed. Existing full gameplay subscriptions supply real commits in the monotonic performance clock. Store private session-relative wall milliseconds, including pauses, only in the authenticated end body. Use the game's own scored-hit rule, including Almost when the scorer counts it; never authored beat times or guessed contact. Finalize uses existing `pauses:[{startMs,endMs}]` in server-aligned epochs, measured from actual encoder pause/resume events; absent legacy timing is unknown, not an empty interval list.
4. **Actual QA remains incomplete:** independently verified Spark-B webcam826e0f60+/runner e460 passed50/51. Explicit consent, camera handoff, native early end and final-tail ordering passed; its last processing assertion hit an obsolete synthetic response shape. Fixture7385db6b fixes that shape with two source regressions, not a browser rerun. Current0d44f0e3+ actual-backend three-context case passed36/37, then failed native Allow-camera hover during simultaneous setup. Focus contention is a hypothesis, not an established product defect. Runnerfad1293 serializes only native setup at actual readiness milestones; optional natural-completion runner3a503093 is ready. Neither has been browser-rerun. Old Spark-C IWER60/60 remains historical partial scope. No consent assertion was waived.
5. **Pending installed acceptance:** private storage, three-slot durable replacement/playback/delete, live worker and complete paired/natural/failure journeys. Actual local HTTP/CPU proof is not deployment. Deployment owner6364 and API Lead2 own origins, capacity and runtime. Test-owned HTTP never counts as installed acceptance.

**Hardware is released.** Spark-B tests ended19:52; unit/browser/root were absent20:02:07 and the bounded tunnel expired20:02. Independent final readback confirmed launcher1795093/browser1795117, remote41437/5173, local42437/42374 and owned root absent. Claimd444b2db8fab4c159fc02d24a570c39c released20:05:53 after an interrupted readback retry:53s late registry release, no workload after20:02. Center received completion. All old GO instructions are void. Never message retired worker95. Obtain a new authorized window and exact claim, then independently verify hostname/PIDs/private WS before any new browser test.

## Product flow

1. Signed-in Pro athlete opens **Form Tips + Record Workout**. Show **“3 recording slots · oldest automatically replaced”**, occupancy, newest/oldest times, and Delete. When full, identify the recording that the next workout replaces before arming.
2. On each camera device choose **Enable recording mode**, explicitly agreeing to private server video and automated form analysis. Camera permission is a separate browser prompt. At least one camera must be ready; second is optional and labelled Side. Camera-device page stays awake/foreground with its preview and clear Ready/Recording/Disconnected state. Never imply locked/background phones keep capturing reliably.
3. Same-account camera devices join the account's active setup, identified by a temporary device ID and front/side role. Maximum two cameras; headset/player may participate without a camera. No public pairing code, cross-account camera admission or token in a URL. Either page may start Play; server atomically selects the first controlling player for that session.
4. Start the playlist only after ready cameras acknowledge the scheduled recording start. Show countdown and persistent **REC + elapsed + End workout** on player and each camera page. Record continuous playlist footage, including inter-song gaps; pause is visibly marked and video pauses where supported. Never stop at each song boundary. Remote-camera failure leaves the game playable, marks the missing view and tells the athlete. One valid view can still be analyzed.
5. Complete playlist or **End workout** triggers the same stop/finalize path. The player immediately opens the **Feedback** screen, showing upload/analysis progress, retry or partial-data reasons. It must not pretend analysis is instant. Camera pages drain final chunks before indicating Saved. Recording is never started again by retrying an upload.
6. Feedback offers synchronized front/side playback, measured observations, one actionable pointer, comparison to available earlier comparable workouts, and Delete. Not enough data is a normal explicit result. No clinical grade or fabricated improvement. The athlete can leave and return while analysis runs.

## Consent, persistent permissions and personal video

Recording mode is explicit per device/setup, and the preview explains automatic playlist-linked start. Browser permission alone does not authorize recording/upload. Explain who stores it (AeroBeat), automated analysis, the three-slot replacement rule, and camera surroundings/bystanders. No mic, song audio or screen capture by default; video pixels only. Do not use it for training, sharing or face recognition. Numeric Capture Data opt-out remains independent and unchanged; never put video in its queue.

Where a browser supports persistent camera permission, request camera through the usual user-gesture `getUserMedia` flow and explain **“Choose Always allow if your browser offers it.”** Web apps cannot force persistence or choose that browser option. Otherwise re-prompt as required. Do not repeatedly prompt after denial. Camera teardown ends tracks on sign-out, removal, explicit Stop camera or page disconnect; persistent permission does not mean persistent capture. Existing webcam-play streams should be shared rather than opening a competing camera/inference loop.

Private playback requires authenticated ownership checks and short-lived read URLs. Never publish customer video, raw landmarks or credentials in reports or shared evidence. QA uses synthetic media or existing project test recordings; the Coordinator explicitly approved the existing athlete fixture for local server-analysis proof18:34 ET. Test videos stay in owned private scratch, not shared documentation or public buckets. Existing account eligibility/age and Pro entitlement remain authoritative. Downgrade stops new recording; do not paywall deletion or the athlete's access/export of retained personal items.

## Retention and deletion

- Exactly three visible workout slots per athlete, each with front/optional side streams plus analysis. Server enforces ownership, Pro creation gate, camera count and slot reservation atomically; client displays server truth, not its own counter.
- Oldest slot replacement is automatic and disclosed. Reserve the slot at start; retain old content until the new recording is durably finalized, then remove old video/analysis and swap atomically. A failed new upload must not destroy the previous useful workout. The in-progress reservation is not an extra browseable fourth slot; temporary old/new bytes can overlap until finalization/cleanup.
- No arbitrary 30-day expiry is imposed by this revised design. Retention lasts until replacement, athlete deletion or existing account deletion. Delete removes video, derived analysis and associated comparison history for that workout. If longer-lived summary history is desired later, it needs an explicit retention choice; v1 compares the three retained workouts only.
- Partial/abandoned uploads and superseded objects are cleaned up by the backend owner's existing job mechanism; proposed operational target within 24 hours. Playback access is revoked immediately upon delete/replacement. Do not claim backup erasure is immediate; backend owner must document actual backup lifetime and delete completion semantics before launch.
- Upload failure preserves previous slot and supports bounded retry while the camera page remains open. Never promise full recovery after a page close without durable browser buffering. Use bounded temporary local disk buffering if needed for intermittent networks; disclose quota failure, clean successful/stopped buffers and never treat them as the permanent library.

## Two-camera control and synchronization

Use authenticated short polling first, not a new realtime infrastructure service. Device registration/heartbeat responses include server time and authoritative session state/version; one-second polling while armed/recording, slower while idle. Expired heartbeats cannot start recording. No cross-account or cross-session control reuse.

Measure clock offset from several request/response midpoint samples, choosing the lowest-latency sample. Server schedules start a short interval ahead; camera uses its monotonic clock and reports actual first/final media timestamp, offset estimate and uncertainty. Controller emits playlist/song/pause/end markers in its own monotonic timeline mapped to the same session epoch. Commands carry increasing version and run identity; duplicates are idempotent and old commands ignored. Stop/end is terminal even if a delayed start arrives later.

Store per-camera start offsets and timed discontinuities. Align playback and analysis to the measured overlap, not upload arrival time. If clock uncertainty or drift is too high, mark alignment approximate and suppress cross-view fusion; independent side/front feedback remains useful. Reconnect does not silently resume a new camera segment without a visible recording state. A camera disappearing must not deadlock playlist completion.

A side webcam helps observe forward/backward reach and torso lean hidden in a front image. Two uncalibrated 2D views do **not** automatically give metric 3D depth. Start with front/side view-specific observations and synchronized comparisons. Metric triangulation would need camera intrinsics/extrinsics and scale calibration, which is not claimed by this slice. Headset occlusion and body rotation reduce confidence; do not invent missing joints.

## Approved server routes (response fields and limits being finalized by bsgen)

All routes authenticated, scoped to the current athlete. Prefix `/v1/workout-recordings` to avoid conflating personal video with existing numeric `/v1/captures`. JSON errors have stable code/message and HTTP status; no media/token data in errors.

| Route | Purpose / minimum response |
| --- | --- |
| `GET /` | `{limit:3, slots:[{id,createdAt,state,cameraCount,durationSec,replacesId?}]}`. Include in-progress reservation/status, no public video URL. |
| `POST /sessions` | Create or get active setup (idempotent requestId), return sessionId, state/version, serverTimeMs, existing camera readiness, oldest replacement notice. Pro required. |
| `POST /sessions/:id/devices` | Register current camera/player with role front/side/player and consentVersion. Return opaque deviceId, max two camera participants, server time. Account auth required on every request; device ID is not an authorization credential. |
| `POST /sessions/:id/devices/:deviceId/heartbeat` | Device readiness/capabilities, last command version and local timing; return state/version, scheduled start/stop, server time and participant readiness. Camera removal uses `DELETE` on the same device path. |
| `POST /sessions/:id/start` | Atomic controller claim plus playlist metadata/idempotent requestId; reject no ready camera; return scheduled start epoch/version and reserved slot/replacesId. All clients observe same state. |
| `POST /sessions/:id/end` | Controller completion or early-end reason with playlist timeline markers; idempotent; terminal state/version and expected camera finalization. Do not require a completed song to keep an early-ended workout. |
| `POST /sessions/:id/devices/:deviceId/chunks` | Declare sequence, byte size, MIME, media timing; return expiring presigned PUT URL and object/part reference. PUT bytes directly, never via JSON/base64. Validate sizes and membership. Retry same sequence idempotently. |
| `POST /sessions/:id/devices/:deviceId/finalize` | Ordered chunk manifest plus actual start/end, pause segments and clock uncertainty; validate stored parts and duration; mark view complete/partial. Last finalization queues server analysis and commits replacement. |
| `GET /:id` | Owned feedback status `uploading/processing/ready/partial/failed`, timing/coverage, previous comparable session summaries, analysis version and structured observations; retryable errors explicit. |
| `GET /:id/playback?view=front|side` | Expiring private playback URL only for this athlete; MIME/expiry and timing offset; view unavailable is explicit. |
| `DELETE /:id` | Revoke playback immediately, remove recording and derived data, cancel active work, return deletion state. Idempotent. |

Backend owner may simplify route names or merge session/status objects before client contract freeze, but must preserve the listed behaviors. Chunk objects from a single MediaRecorder stream form one continuous container: assemble/stream them in sequence, never assume each chunk is independently decodable. Set actual byte/duration/upload limits with the API owner; three slots limit count, not unbounded GB. If existing multipart upload is reused, honor its minimum-part rules with bounded aggregation rather than inventing invalid tiny parts. Session cannot finalize after deletion/replacement or resurrect an old object through delayed retries.

## Server analysis and honest metrics

A backend worker reads private video, decodes sampled frames, runs a commercially permissible pose model, computes measured per-view metrics, compares retained comparable workouts, and writes versioned structured feedback. No external video/LLM API is assumed or authorized. Reuse existing server job/storage patterns; bsgen owns executable worker/runtime selection and deployment. CPU batch is the first baseline; GPU only if existing capacity and measured throughput justify it. Extracting on client is not a substitute for approved server analysis.

| Metric | Initial server measurement | Limits communicated to athlete |
| --- | --- | --- |
| Arm balance | Per-hand reach/travel normalized to shoulder width; compare comparable movement opportunities/families | Chart demand differs by hand; symmetry is not a universal goal. |
| Punch speed | Per-view projected displacement divided by measured frame time/body scale; report typical/upper-percentile relative rate | Not m/s, power or peak fist velocity without calibrated 3D/scale. Side view sees forward movement better. |
| Squat depth | Visible hip lowering from measured standing baseline; optional image-plane hip–knee–ankle bend | Not clinical knee/spine assessment. Need visible hips/legs and usable standing reference; VR headset-only head dip is NOT squat depth. |
| Posture / stance | View-specific torso lean, shoulder-line tilt, guard-return consistency and ankle-width consistency when visible | Avoid diagnosis, prescriptive universal angles and punishment for occlusion. |

Existing live camera normalization exports 13 2D joints/confidence at a target 15 fps, not metric depth. Server video can be sampled at a suitable measured rate without putting more CV load on live play; compare decode/analysis throughput before promising a result ETA. Preserve aspect/mirror metadata. Exclude low-confidence joints, identity/source/calibration jumps and tracking gaps. Never infer missing fast-punch movement by interpolating long gaps.

Structured result: status, algorithm/model version, valid duration/opportunities, source/view, estimate/unit, coverage/uncertainty, timestamped observation, optional evidence interval and short pointer. Missing measurements are null with a reason, not zero/bad form. Show one positive observation and one practical pointer; no authoritative aggregate “correct form” or medical claim. Reference prior retained sessions only when mode, view/setup and metric version are comparable; deletion/replacement removes those references. With only one retained session, say baseline established, not “improved.”

## Storage and operational costs: three slots

Planning arithmetic, not a vendor quote or paid provisioning authority. Decimal GB; bitrate 2–4 Mbps per camera, provisional 720p24/30 target depending actual encoder support.

| Per-athlete use | Retained bytes for three 30-minute workouts | Illustrative storage at $0.02/GB-month |
| --- | --- | --- |
| One camera | 1.35–2.7 GB | $0.027–0.054/month |
| Two cameras | 2.7–5.4 GB | $0.054–0.108/month |

At 1,000 fully used two-camera accounts: 2.7–5.4 TB, $54–108/month for primary video storage alone. Sixty-minute workouts double it. Three slots do not cap cost without an actual maximum duration/bitrate/bytes policy. One new two-camera 30-minute upload is 0.9–1.8 GB; at illustrative paid egress $0.09/GB, one complete playback is $0.081–0.162. Replays multiply traffic. Replacement can temporarily hold old and incoming files (up to another workout's bytes), and analysis scratch/derived output/backups add space.

Server pose analysis adds CPU/GPU time, decode, object requests and job overhead. A 30-minute two-camera workout sampled at 10 fps is 36,000 frames. At hypothetical measured throughput 20 frames/s, that is 1,800 worker-seconds (0.5 worker-hour); at illustrative $0.10/hour, $0.05/workout for worker time, excluding decode and all infrastructure. These are arithmetic scenarios, NOT measured throughput or actual provider rates. Benchmark the actual worker and report ETA/cost before launch. Do not sell unlimited duration or promise instant analysis.

## Wireframes (illustrative values, not visual acceptance)

```text
FORM TIPS + RECORD WORKOUT · PRO
2 of 3 recording slots used · Oldest automatically replaced
Front camera: Ready        Side camera: [Enable recording mode]
Private video on AeroBeat · Silent · Automated form analysis
[Camera preview] [Always allow guidance]             [Play]

During playlist: ● REC 04:12 · Front + Side     [End workout]

FEEDBACK · Workout ended early at 12:06
Saving front video… Side saved                 [Leave and return]
Analysis processing… / Ready / Not enough tracking
[Front replay] [Side replay]  [Comparison to previous workout]
Arm travel L48/R52 · Relative hand speed · Hip drop estimate
Your next focus: return hands toward your starting guard.
3 of 3 slots · Next recording replaces Dec 1            [Delete]
```

Same panels in webcam/VR, same theme world. Text+color REC indicator; readable XR targets, pointer/touch/keyboard equivalents. Permission denial, camera loss, background suspension, expired Pro, slow upload, replacement, partial analysis and early end are first-class states. No replacement of scoring/calibration safety gates.

## Historical implementation checkpoints (through19:35)

1. **Complete: approved design.** Coordinator approved16:42. Privacy, whole-playlist routes, two cameras and durable three-slot replacement remain unchanged.
2. **Implemented: client contract and failure cleanup.** Source87/87 passes through96210b21; runner7b1d505f and the1445-module integration build also pass. Feedback uses actual server fields. Pause waits for genuine server-start acknowledgment. A winning player retains one authenticated end command after local capture failure; an aborted scheduled start ends paired recording without starting gameplay. Numeric Capture Data remains separate. New source needs affected-flow QA.
3. **In progress: actual analysis and deployment.** Backend Lead2 has a positive CPU result from approved test footage:69 sampled poses/414decodedframes, four modest2D observations and an honest visibility pointer. Same-clip comparison has zero deltas, not improvement. Actual HTTP feedback wiring, known comparable setup, production capacity/private storage and deployment remain pending. The128MiB cap is local-test-only. Frontend must consume the real positive API response, not invent its shape.
4. **Actual Spark result: VR passes; webcam needs diagnosis.** Parent independently verified Spark-C browser3134958/launcher3134933 and socket before tests. Built dcc08673 IWER60/60 passes: real calibration→playing→Bpause/end,22orderedfragments,321fullydecoded silentVP8frames and exactly-one partial finalize. Evidence `.tmp/integration-e2e/local-20261203-232809`. Webcam first hit a duplicate Continue race (runner fixed), then failed30/31 because API activity preceded the runner's Enable step. Exact input source is not established; no consent assertion is waived. Evidence `local-20261203-233041`, Bead f0hw.4. Earlier Pico-local54/54 and60/60 remain local-only evidence. Natural completion/song advance, independent paired cameras and installed checks remain pending.
5. **In progress: help and release handoff.** README explains consent, permissions, three slots and private processing. Final limits must match production. Coordinator owns physical phone/Quest and live integration decisions.

Resume18:56ET: current built source7b1d505f has no browser acceptance yet. Worker2aa2 owns f0hw.3 actual-backend diagnosis of upload-drain heartbeats and may change controller/feature plus their tests only after reproducing loss. Workerafb4 owns read-only local-artifact diagnosis for f0hw.4; no browser/SSH/retry. Worker53 is idle after completed DTO/start-abort fixes. Oldworker95 stays retired; its unauthorized post-release Spark-A attempt and verified cleanup are recorded in Beads/Coordinator reports. Spark-C unit/browser/ports/taskroot and parent tunnelbash109 were independently absent; nativeclaim1952aa196b60413cbfe1420ccebc0630 released18:38. No current hardware claim, remote job or parent shell job. Schedule-4 cleanup reminder deleted; hourly timer remains armed. Next integrate actual positive feedback, finish the two observed failure checks, then request a new Spark window for the affected current build. Continue this goal; do not land.

Comparison interaction approved by Coordinator19:00ET: add an optional “Same camera setup as previous workout” choice to the existing Form panel. Off means a fresh opaque setup ID and no historical match; on reuses the previous owned setup only after explicit selection. Mode comes from the actual player. Backend9f0eb57 now exposes owned comparisonContext on feedback/list and passes394/394. No new route, wizard, device-based setup inference or improvement claim. Next client check: default-off/new ID, selected prior setup, actual VR/webcam mode, stale selection/account reset, actual positive observations and scalar comparison.

Checkpoint19:15ET: upload-drain loss was reproduced against the actual local backend HTTP handler before fixing it. No heartbeat made a valid slow side upload disappear; ready:false heartbeat preserved both views. Source0a9a01ac passes90/90; parent must merge isolated positive-feedback03881091+869e97e7 (94/94 there), then build and exercise the combined product. Consent diagnosis found no implicit account-change enable path, but existing artifacts lack activation times/source; runner-only passive observation is next under f0hw.4. No consent waiver or hypothetical product fix. No current hardware claim or browser.

Execution19:35ET: combined positive feedback and drain fix826e0f60 passed97/97 and1445-module build, pushed. Ordinary failed-capture feature end delegation2358fafe is committed; worker2aa2 continues the approved comparison control in six product/test files. Worker53 owns only the existing runner's actual-backend paired-context preparation. For the first consent probe, `.form-recording-qa` isolates committed runner e46009f3 from those edits and serves the owning host's built dist by symlink. Fresh helperc053a3c3-aee1-469b-b527-fc00838bf991 prepares local staging only until parent GO. Center granted Spark-B19:35–20:05, CPU8–15/8GiB/one software Chromium/up to three contexts/no GPU. Nativeclaimd444b2db8fab4c159fc02d24a570c39c; no browser launched yet. Parent must verify final build/runner and fresh exact claim before GO, then independently verify remote PIDs/WS before tests. Stop tests20:00, browser20:02, cleanup/release20:05; reminder schedule-5 at19:58. If not ready, rebook rather than overrun.

Required acceptance remains in owning Lead session's tracker; last configured build form-recording-7b1d505f must advance to the actual next tested build. Keys: `recording.webcam`, `recording.two-cameras`, `recording.vr`, `recording.early-end`, `recording.private-three-slots`, `recording.server-analysis`. Whole-row requirements remain pending until broader pairing/interruption and installed checks are met; no partial flow is promoted to complete feature acceptance.

## Existing source references

Assembly src/menu/webcam.js; src/play-movement-recording.js; src/xr-capture.js; src/capture-upload.js; ../aerobeat-web-vendor-mediapipe/src/mediapipe-normalize.js; ../aerobeat-web-input/README.md; .plans/2026-11-30-vr-gameplay-input-audit.md numeric capture policy. Prior design-only commit be4e2298 remains history, not the active product direction.
