# Knee strike: model review before playable work

Status 2026-12-04: **Actual models and native-engine captures are ready for publication and human look review. No playable work is authorized before that approval.**

Owner C19, reporting to C4 `session-43415b9f-d800-4133-977e-393b093a76a8`. Bead `aerobeat-web-assembly-cj4yw.12`. Repository `/home/derrick/.dsh/projects/aerobeat/.vr-height-dec3`, current detached recovery line pushed to `vr-dec3-recovery`. Preserve eight unrelated untracked files.

## Approved direction

Derrick approved these revisions through C4 on December4 at16:11/16:13:
- Grabber: two genuinely hollow gymnastics/ninja-style rings, current normal target colours and stroke, no connector straps. Both tracks, in the two middle top-row slots.
- Target: a solid12-point starburst with sharp evenly spaced triangular points, rotated45degrees. Normal left/right fill and outer stroke. Retain a concentric inner-star detail only if readable at the actual distance.
- Trail: the approved C1 bead stream.
- Deliver actual3D models, an actual spin video, front/side/back views, and actual real-scale VR plus native webcam-framing screenshots on an indexed non-playable review page.

The concept-choice gate is satisfied. **Human approval of the actual models and composed look is still pending.** Only afterwards may knees be authored into a real song and human scored hits demonstrated. Preserve upper-body selected-hand Flow/Boxing/Both/Onehand/Seated, calibration, reach, freshness, safety, timing and judgement. Do not invent leg tracking or an opposite hand.

## Completed model candidate

- Reproducible original geometry: `scripts/build-knee-review-models.py` and three realGLB2 files in `review/knee-strike-models/assets/`. Combined11944 rendered triangles. Generator/topology/deterministic-byte checks PASS. Target SHA64f7b7e0 includes optional `left/detail` and `right/detail`; all caps, normals, directed edges and opaque materials independently checked after the first actual render.
- Actual native scene: `review/knee-strike-models/scene.html`, `scene.js`, and `vite.knee-review.config.js`. Existing createMenu, PlayCanvas renderer, Frutiger Aqua, camera, rig anchor and world. Empty gameplay frame; no chart, playable session or scoring. Normal art build PASS1284modules/762ms; final bundle `scene-CCK2JAd3.js`, SHA7b6e2a6e0e7b176de2e2fe7a5baacc31d8f9ef3361bc54ee01cd620c1582f2d8. Existing authoring release-provenance drift blocks the separate default release build; this art-only build neither changes nor waives that gate.
- Native scale: .70-unit envelope at .40m/cell gives nominal .28m diameter. Reference shoulder1.40m/armspan1.60m, rings1.80m and endpoints1.152m. True contactZ0 maps to physical plane-.45m. This is a declared art reference, not measured calibration or comfort.
- Static gallery: `review/knee-strike-models/index.html`, `review.css` and six media files. Desktop and390px phone layouts inspected; no horizontal overflow. Captions clearly separate emulated VR and native flat/webcam framing from physical-headset and active-camera/tracking proof.

## Actual capture and observed fixes

R1 captured real meshes, five PNGs and a spin video. Its gallery wait then timed out on network-idle media connections. Actual images also exposed two scene integration bugs: default World-layer models were overpainted by the theme's depth-disabled sea, and an extra+.45-world-unit offset moved art.18m headward and clipped VR. These were not missing mesh caps.

The focused correction changed only the review scene: reuse the existing native Gameplay Targets layer, and use `timestampToWorldZ(0,0)` for the contact plane. Model geometry, XY, scale, materials, theme, camera and field of view are unchanged. The driver now waits for actual image/video readiness instead of network idle.

**R2 actual affected-boundary check PASS**, driver146f4078, managed job239 collected0:
- Actual front/side/back, native webcam-framing and native XR screenshots; parent inspected all five. Opaque blue/green star faces and lower beads remain visible over the sea. Both ring outlines and star tips fit the unchanged XR image. Inner-star detail is readable and retained.
- Native render components2/4/42, all on actual target layer9. Real immersive-vr request and one session end; same app, camera, camera-parent rig anchor and renderer world root on return.
- Actual native canvas spun372.486degrees over12.526s. Final VP9 video1280x960,12.377s. Lossless container finalization supplied finite duration; all203 video packet payloads are identical to the raw recording. Parent inspected an extracted actual side-angle video frame.
- Gallery: five images loaded; video decoded/played to.447s without media error;0pageErrors; desktop/phone screenshots inspected; no phone overflow. One unattributed404 console message and the expected aborted preload during explicit video reload are retained, not relabelled as zero console/network errors.
- Raw LOCAL `.tmp/knee-model-proof-r2/raw/`. Published source media contains only the corrected R2 captures, not failed R1 views.

## Resource cleanup — completed before media inspection

C4 standing claim `f54952b6c61c43f79c91ed2b1958f83a` remained held. Fresh native17:35 lookup confirmed live/reachable Spark-C/AeroBeat/GPUfalse/storage admission; memory field absent, not inferred. C19 CPUs8–15,16G/swap0 USERcgroup, all-process/thread admission before browser context; Pico driver2G/swap0;660s cap/min480s fit. R2 controls were independently compared to R1: identity-only changes.

R2 root `/home/derrick/c19km2`, owner `aerobeat-c19-knee-model-r2.service`. Initial strict checks failed only on the captured own unbound SingletonSocket. Fresh same-invocation process/thread/cgroup/profile/root-process/kernel-bind/port proof permitted unlinking that one owned socket. BOTH UNCHANGED strict checks then PASS at22:46:44.712854Z (browserWS38839) and22:46:45.641960Z (HTTP39121), BEFORE product/media review. Pico MainPID0/controlgroup empty/success; local43583 and control socket gone. Owner failed143 retained truthfully. Jobs239 and242 collected0. R1 failure and cleanup records remain separate. No claim release, Center booking, guest replay or new SDK installation.

## Publication and exact next step

Completed static publication package: `/home/derrick/.dsh/projects/aerobeat/.vr-height-dec3/.tmp/knee-model-review-publish/`, eleven files: HTML/CSS, five PNGs, actual spin WebM and three GLBs. It deliberately excludes the capture app, SDK, drivers and any playable entry.

The source checkpoint contains the completed models, scene, gallery and media. Next, ask C4 to use the existing sole publisher for `/review/knee-strike-models/` and an index link labelled **View knee-strike model review**. Keep the old concept page/history and withdrawn playable state. Verify the served static files after publication, then request human model/in-scene look approval. **No model URL is public yet. No further browser run is needed for the completed local capture.**

## Acceptance and history

Native acceptance tracker owner `session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc`; query before writes. Relevant keys: `knee-concept-grabber`, `knee-concept-new-target`, `knee-concept-trail`, `knee-concept-composition`, `knee-model-turntable-scene-proof`, `knee-human-real-song`. This plan is not a duplicate matrix. Model row remains pending publication/human approval; the human-real-song rejection remains FAIL.

`ui_fidelity`: creative3D look review against approved text revision2 and native palette/stroke. No comparable approved3D raster golden exists. Do not invent a self-comparison,5% fidelity pass, physical comfort, live-camera/tracking or human scoring credit. Register actual approved views as design truth only after human review.

Earlier2D concepts46884bef and public publisher proof6654b456 remain history. Derrick rejected the earlier playable at14:09: guard-like cues slid down-left, action was unusable and song integration missing. That candidate used synthetic charts over retained real audio. The publisher withdrew its Play entry, proof4c526f28; folder/history retained. October hover-shell approval is not approval of these new models.

## Other assigned work

- Served35 `f8q9q` CLOSED: actualR4 PASS186/186 in372s/0pageErrors, strict cleanup PASS21:19:38.724869Z before logs. R3FAIL165/166 retained; C4/Integration already informed, source freeze cleared. No further guest replay. Separate served35 plan has the full record.
- Height `4x3av`: source-confirmed sparse32beat proposal ready for choice. BPM/beats exist; real intensity/pitch/phrase detection does not. Preserve existing row/speed/spacing/reach checks, no invented2second rule. No implementation before choice.
- Sky-entry40jkz and missing-blocksatw4a remain queued.
