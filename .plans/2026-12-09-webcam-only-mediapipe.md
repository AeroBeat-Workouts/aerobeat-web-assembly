# Load MediaPipe only for chosen webcam input

Approved bounded P0 from Parent467 under fz8cg. Child aerobeat-web-assembly-kuszq. Branch menu-integration. Owner worker06; Parent owns actual browser/build. No graphics fixes, CSP widening, app.js/modifier/recipe/CLI/E2E changes. README and current main plan read. Source03 architecture lane is read-only.

## Diagnosis before edits

Observed: C4 relays unwanted MediaPipe loading/telemetry in controller/XR sessions. Actual old Quest console also has graphics errors; those are separate and expressly outside this task. No local actual browser reproduction is claimed.

Expected: cold controller/VR boot and run must not import MediaPipe, initialize a task or fetch vision/model/WASM assets. Explicit webcam selection must still load and run genuine tracking, with real errors preserved. Disable vendor analytics at task initialization, without relaxing CSP.

Execution path: index statically imports vendor solely for model download byte count. service-graph statically imports vendor and private-gameplay-cv (also a static vendor importer), constructs production adapter immediately, and creates production-cv-service. Integration app statically imports menu/webcam, which statically imports vendor as well. Vendor barrel exports adapters and constants together. The pinned worker adapter itself does NOT create a worker at construction; load creates it. production-cv-service.start calls adapter.load. Existing root startSession and body calibration already branch XR away from CV; no evidence requires changing their input policy or faking a webcam selection.

Root cause supported by source: vendor code is in the eager application graph even when webcam is never chosen. Runtime asset requests additionally require an actual CV start; exact old-console session history is unknown. Alternative: an earlier real webcam selection started a task before XR. Parent cold request capture distinguishes these. No previous fix attempted in this lane.

Telemetry finding: the pinned self-hosted classic Tasks Vision1.0.1 bundle unconditionally constructs its analytics logger inside task creation (Jh -> t.m=new Ph). Logger starts a timer and sends POST to odml.pa.googleapis.com/v1/log. Its exported TaskRunnerOptions contains no disableLogging boolean. An invented option would be ignored. Producer/runtime initialization change or explicit asset change is required; Parent was asked for ownership because supplier snapshots/pins/build config are outside the named root region. No unapproved supplier change will be made.

Unknowns: genuine cold installed request behavior; whether old console started webcam first; approved owner for vendor logging initialization. Parent's existing BrowserContext request capture before navigation should record mediapipe/tasks-vision/vision_bundle/pose_landmarker/odml URLs through cold controller and VR paths and assert zero. Separate genuine webcam start/stop must show model/worker/WASM requests and no analytics request. No new browser job is permitted in this lane.

## Minimal source pass

1. Defer production adapter factory import/construction until production CV start, retaining existing service ownership, cancellation, stop/dispose and genuine errors. Keep exported adapter factory inspection usable with its now-async import.
2. Remove eager vendor imports from private candidate and menu webcam paths; dynamic import only inside their actual webcam start. Remove the root byte-count-only vendor dependency without pulling the adapter chunk into boot.
3. Add focused source/module regressions for cold no-start/status/stop/dispose and explicit webcam load, import graph separation and existing source-specific input branches. Run relevant existing CV validators and source checks. Do not create a parallel browser harness.
4. Resolve logging ownership through Parent, then implement only the approved init change, or record exact remaining gap. Document actual checks, commit/push coherent owned source and plan and hand off to Parent.

Debug record: Problem=MediaPipe eager module graph and unsolicited analytics; symptom=vendor present outside webcam and classic runtime logs externally; root=static vendor barrel dependencies plus unconditional classic logger creation; evidence=index/service-graph/private-gameplay-cv/menu-webcam imports and pinned runtime initialization; failed approaches=none; corrective action=webcam-only dynamic loading plus approved producer init logging change; verification=focused real module/service tests and Parent existing request capture; uncertainty=actual installed cold requests and logging producer authority.

## Source handoff: lazy loading implemented; logging producer decision pending

The four eager vendor imports are removed. Production graph now passes an adapter factory to the existing CV service; only its explicit webcam start invokes the factory and dynamic vendor import. Status/performance/progress reads and stop/dispose on a cold controller/VR graph never construct/import/load an adapter. Stop/dispose/replacement during import cannot start tracking afterward. Existing injected-adapter serialization remains unchanged. The optional private candidate imports inside its real start and preserves GPU-first/CPU initialization-only fallback. Menu webcam imports after genuine getUserMedia/video readiness; a failed module import stops that stream and propagates the real camera error. The root progress-only model byte count is pinned locally and checked against the actual vendor constant, without a runtime import.

The exported inspection factory now returns a Promise; the existing assembly validator awaits it. The existing private graph validator expects no eager adapter and waits for its actual controlled service-start port instead of two fixed microtasks before exercising source replacement. These are focused validators, not browser/CLI changes.

89/89 source tests PASS: node --test test/webcam-only-mediapipe.test.js test/body-calibration-facade.test.js test/integration-calibration-app.test.js test/integration-calibration-profile.test.js test/public-model-download-progress.test.js. Existing validate-private-gameplay-cv-graph.js, validate-private-beatsaver-access.js and validate-aero-game-assembly.js PASS. check:imports, check:jsdoc, check:components and git diff check PASS. Initial new test ports lacked HTMLVideoElement; corrected that DOM port, not product guards. Private replacement test needed to wait for real adapter entry after asynchronous import. No actual browser/build or graphics work performed.

Actual gap: cold VR/controller ZERO request capture remains Parent-owned; source tests are not actual VR proof. A genuine webcam request/pose smoke also remains Parent-owned. Analytics is NOT yet disabled for a chosen webcam: the pinned classic vendor runtime unconditionally starts its logger, has no disableLogging task option, and requires an owning producer/runtime init change or explicit runtime asset change. Parent has the precise question and minimal existing BrowserContext request hook; do not weaken CSP or claim this subtask complete. No supplier tree, pin, runtime asset or build inventory was modified in this root-only source pass. No app.js/modifier/recipe/CI/CLI/E2E edits made; concurrent Parent changes there are preserved unstaged.

