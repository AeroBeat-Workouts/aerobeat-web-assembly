# Missing webcam ghost: confirmed review-fixture omission

## Exact observed failure

Derrick reported playing the published in-game review in WEBCAM/flat mode and seeing no ghost on either side. This report is human-observed. The local fresh-browser diagnostic actually loaded the published page, awaited its normal import/bootstrap, inspected its IndexedDB and called the existing missing-camera lookup. It did not run flat Play or inject scoring/input.

## Expected behavior

The private review should show the approved cyan mannequin beside the athlete in both input modes, in Flow and Boxing. Existing chart/setup/input compatibility must remain intact.

## Execution path

`vite.ghosts-ingame.config.js:7–11` emits only two XR `.abxc.gz` files. `src/review/ghosts-ingame.js:24–34,40–45` requires `inputKind === xr`, parses them as XR and keys them as XR. Ordinary Play in `src/index.js:803–807` sets `sessionInputKind` to camera when not using XR and computes its own strict key. `ghostBestKey` includes input kind at index9 (`src/ghost-playback.js:9–14`). `ghost-session.js:45–50` finds no matching record, sets “No matching personal best yet” and never creates a source; `render` then returns null.

## Most likely root cause — confirmed

The review supplies no camera recording. Actual fresh published storage has exactly2 records: genuine XR Flow99750 and XR Boxing141600, zero camera records. Calling the existing camera lookup returns the stated missing-best status and a null frame. See `published-store-diagnosis.json`. This is a fixture/bootstrap and QA coverage omission, not an XR-only ghost feature.

## Alternative hypotheses

1. XR-only renderer gate: contradicted by the shared Play visibility condition (`src/index.js:4023–4025`), existing webcam decoder (`src/ghost-playback.js:73–89`) and pinned renderer's `setGhostFrame`. None requires XR.
2. Off-screen placement: not the cause of a null source. Pinned eaf4d05 places the visual root at(-3.3,-0.3,-4.5), scale0.6. Default flat camera is(0.05,1,5) for Flow and(0.05,2,5), pitch-5degrees for Boxing, vertical FOV48. The ghost is9.5world units ahead, left of center, not behind the camera. A neutral body center projects near17% of1440x1200 width under default Flow projection. This is source/default-camera analysis, not an actual flat Play framing claim; reaches/parallax/viewport still need screenshots.
3. Existing changed settings: can additionally prevent a compatible PB in either input mode, but cannot explain the fresh profile's complete absence of camera records.

## Why previous fixes failed

The earlier standalone-to-normal-host fix addressed a different real presentation failure. Its actual local/Spark/public QA covered XR only. We incorrectly narrowed this review's fixtures to XR and even documented camera as intentionally unseeded. That assumption must be corrected; the engine's strict input separation is correct and should not be weakened.

## Unknowns

An existing genuine complete camera Boxing recording is present under `runtime-4abecada-camera-boxing-live-r3`; its exact setup must be checked. Camera Flow has not yet been found. Actual webcam Play full-body/tool visibility and physical Quest feedback remain to be established. No hardware performance or vision-accuracy claim follows from this diagnostic.

## Minimal reproduction

Fresh browser → published private review → finish import → choose webcam and ordinary Flow/Boxing Play. Its camera-key PB is absent. The local boundary probe establishes the missing record/source without pretending to prove full flat gameplay. Existing XR default-key behavior is covered by the earlier actual XR reports.

## Proposed verification

Require four genuine compatible seed records on fresh load, then use the ordinary normal-game webcam Setup/menu/Play/calibration in both modes. Confirm camera input identity, matching PB ready, an advancing complete visible mannequin with correct tools, and manual-pause clock/pose stability. Capture full frames at1440x1200, inspect lane clearance and viewport edges. Run both XR modes again. Then verify the actual published page's four combinations; do not substitute a hash/source check for installed behavior.

## Recommended fix and approval

Add genuine camera Flow and Boxing recordings alongside the unchanged two XR clips, validated by the existing camera reader and their ORIGINAL chart/setup/input/score identity. No renderer/camera/scene change, cross-input fallback, relabeling, score fabrication or new runtime UI. C4 approved this at14:06:35: reuse matching genuine camera captures; if missing, record Bad Hatter through actual flat Play on a NEW Center/C4-authorized Spark window using Derrick's new webcam fixture, coordinated with Integration4672642e. New owned bug: `aerobeat-web-assembly-ofpsj`.

## Debugging record

Problem: missing first-run camera companion in private review.
Observed symptom: no left/right ghost; fresh published bootstrap has0camera PBs.
Root cause: private entry seeds only two XR-specific records.
Evidence: actual published-store-diagnosis.json plus explicit source chain above.
Failed approaches: earlier XR-only QA could not cover the missing camera fixture.
Corrective action: approved four genuine input/mode recordings; preserve compatibility.
Verification test: real normal-menu webcam both modes, XR regression, then four installed combinations.
Related files/components: private Vite/entry/bootstrap, strict PB key/store/session, existing webcam decoder and pinned renderer.
Remaining uncertainty: matching camera fixture availability, actual flat framing and human Quest acceptance.
