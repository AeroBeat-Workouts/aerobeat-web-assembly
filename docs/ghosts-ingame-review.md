# Play the in-game Ghost review

## Current round3 status

Derrick **rejected the round2 model on December4 at18:42 ET**. Round3 corrects full VR controller pose, webcam Flow swing direction, calibrated proportions and athletic stances. The actual new-seed build passes72/72 normal camera/XR Flow/Boxing checks with zero errors. Both new176-second XR captures completed genuinely; captured Flow cut medians are about98°, versus near0° before. Actual scores remain8700/146900. This is15–17Hz software XR, not physical Quest or native90Hz proof. Across32 naturally observed rendered frames, equipment root/quaternion error is0; the old angular/translucent mesh is still retained and unapproved.

Six actual Spark-generated faceless cyan athlete concepts are published at https://www.aerobeat-workouts.com/review/ghosts-concepts/ with buttons on both existing review indexes. Actual desktop/mobile/navigation checks pass18/18. **Derrick’s A/B/C choice remains pending.** After that choice, the chosen production model needs actual motion/stance/turntable/in-scene proof and explicit approval **before playable republishing**. The old playable and public game root are unchanged. See `.plans/2026-12-04-ghosts-round3.md`, `docs/ghost-playback.md`, `design/ghosts/evidence/round3-qa-summary.json` and `design/ghosts/evidence/round3-motion-metrics.json`.

## Historical round2 candidate versus published review

The existing review is at **https://www.aerobeat-workouts.com/review/ghosts/** → **Play in-game ghost review**. Published product source `a1107ed548e56f6c217166227b1f8845f071f563` contains two XR personal bests, Flow and Boxing. It does not yet contain the round2 human-sized model or four-input/mode candidate. The public game root is unchanged.

The **unpublished round2 candidate** now has four genuine compatible personal bests: webcam Flow/Boxing and XR Flow/Boxing. Both corrected camera recordings completed176seconds through the actual CPU worker with17points plus depth after vendor `72a98f5`; original final scores are11450/3650 (Flow/Boxing). The strict four-seed build and24focused tests pass with zero skips. A70second real camera fixture loops during recording; this is not a continuous176second human performance.

All four private built native Play cases now pass:18checks per camera case and12per XR case, zero errors. **Human model-proof approval, public installed four-case verification and physical VR review remain pending.** Derrick must approve the model packet before playable republishing. Physical Quest human review remains final before promotion (`aerobeat-web-assembly-kx9vq`).

## On Quest: current published review

1. Let the ordinary song import finish. First load needs BeatSaver access.
2. Choose **VR → Enter VR → Continue** to reach the normal Home menu.
3. Open **Bad Hatter**, choose **Flow** or **Boxing**, then **Play**.
4. Complete normal calibration and play alongside the recorded cyan mannequin.
5. Return through the ordinary menu and choose the other mode.

The Easy song lasts about176seconds. Keep default settings; changed input/chart/setup can correctly have no matching best. No sign-in, Premium override or automatic Start is added. The published review still has XR seeds only; the unpublished candidate has all four.

## Round2 production-model and actual Play evidence

The14:09 redesign brief is design revision3: human world scale and connected human proportions, readable recorded head/equipment orientation, head-driven cosmetic torso/hip movement and fixed-length arms. Preserve design-A cyan rim/bands, **not the rejected small oval silhouette**. The old SVG is historical concept art, not an exact body, camera or game-world golden.

Safe summary `design/ghosts/evidence/round2-proof/native-four-case.json` records real rendered motion sampled after naturally reaching24seconds, fixed upper arms0.58WU/forearms0.55WU, and frozen manual pause. In cameraFlow/cameraBoxing/XRFlow/XRBoxing order, distinct rendered head quaternions are **8/8/7/6**; head, torso and hip positions have the same respective distinct counts. CameraFlow wrists have8distinct quaternions each; XRFlow wrists have7each. These observations replace the earlier pending webcam-head-motion diagnosis; they are actual playback evidence, not source-test inference.

Safe actual gameplay anchors are `design/ghosts/evidence/round2-proof/{camera-flow,camera-boxing,xr-flow,xr-boxing}.png`. All four cases use ordinary native controls, matching PBs and the unchanged Aqua scene. XR uses fresh moving IWER input, not a physical-headset performance measurement. Full private calibration reports are not public packet content.

Current production-model stills/movies are under `design/ghosts/evidence/round2-model-r2/`: `xr-flow`, `xr-boxing`, `camera-flow-frozen`, `camera-boxing-frozen`. **Camera orbit movies freeze the original10second pose: they show shape, not motion.** Separate `camera-flow-motion` is a real2second fixed-front source24–26second motion sample. Parent QA decoded all five actual videos in-browser at1440×1200, loaded20images, and checked desktop/mobile gallery with zero errors. The separate gallery source is `ghosts-model-proof.html`; studio views are not in-game substitutes. Torso, hips, elbows and legs remain cosmetic inference, not tracked anatomy; world units are not an independently measured metre guarantee.

The **model-only** page is now published at https://www.aerobeat-workouts.com/review/ghosts-model/ with clear links from both Ghosts and the root Review index. Source checkpoint is `673e66dc`; website publication is `85a1922161b6bace23df397bad3d057f8562bb9c`. SourceOps verified all25archive files against frozen tar SHA256 `691c99350267329aefe4010338d4e3f12febbbd719c63a5f20a844933a269693`:18unique PNGs (20image elements),5canvas-only WebMs, one safe test summary and the page. Every file returned HTTP200 with exact original bytes; WebM range requests returned206. No human model approval is asserted. The old playable page remains unchanged.

## Fidelity and residual limits

The revision3 FREEFORM report is `.ui-fidelity/evidence/ghosts-round2-revision3/`; the earlier `ghosts-ingame-a1107ed5` packet remains historical. Existing five diff sets are unchanged: exact whole-frame RGBA difference100%, advisory concept-versus-game/studio comparisons, **not5%matches**. New four-case anchors and motion proof are linked separately; no new pixel metrics are implied. Historical reference/actual renders were cross-host, which remains a disclosed measurement limitation, not an additional capture/publication gate.

- Human size/proportions intentionally differ from the old SVG. Joint seams, angular volumes and rounded feet remain aesthetic review items.
- Cyan is faint against bright water; transparent limbs/tools and foreground notes/HUD can overlap. Earlier advancing anchors show lower-body overlap; studio full-body views cannot guarantee unobstructed game framing.
- Shader gradients/bands, recorded pose, perspective and full game background differ from the concept board. No exact color or effective screen-alpha match is asserted.
- Private four-case and recorded head/body motion checks are complete. Human model-proof approval, public installed four-case proof and physical VR final remain open.

## Recording compatibility and rebuild

The review-only entry seeds the ordinary best-recording store, imports the real song and loads `integration.html` / `src/integration/app.js`. Setup, menu, theme, calibration and hosted Play/XR remain native. No replacement menu, auth bypass or cross-input key relabeling is added. Normal Clear remains available. Preserve original scores and strict chart/setup/input identity; never rewrite keys to hide a mismatch or clear unrelated player bests.

Bad Hatter is BeatSaver `1dcf4`, version `ebcf0c8780551bfe0feb96fbc255accad548798b`, Easy. Rebuild the tested four-seed candidate with these original recordings and their actual camera Results scores:

```sh
AEROBEAT_GHOST_FLOW_CAPTURE=design/ghosts/evidence/round2-seeds/xr-flow.abxc.gz \
AEROBEAT_GHOST_BOXING_CAPTURE=design/ghosts/evidence/round2-seeds/xr-boxing.abxc.gz \
AEROBEAT_GHOST_CAMERA_FLOW_CAPTURE=design/ghosts/evidence/round2-seeds/camera-flow.jsonl.gz \
AEROBEAT_GHOST_CAMERA_FLOW_SCORE=11450 \
AEROBEAT_GHOST_CAMERA_BOXING_CAPTURE=design/ghosts/evidence/round2-seeds/camera-boxing.jsonl.gz \
AEROBEAT_GHOST_CAMERA_BOXING_SCORE=3650 \
  npx vite build --config vite.ghosts-ingame.config.js
```

Do not reuse these scores for different recordings. The output is `dist-ghosts-ingame`; publishing it still requires the model approval gate. Published Flow/Boxing XR scores99750/141600 are historical, not the new camera scores. Historical two-XR build command (not the new strict four-seed publication recipe):

```sh
AEROBEAT_GHOST_BOXING_CAPTURE=design/ghosts/evidence/ingame-boxing-xr-recording/xr-completed-numeric.abxc.gz \
  npx vite build --config vite.ghosts-ingame.config.js
```

The actual browser IndexedDB regression now passes all10checks: only exact old bundled XR rows are replaced; genuine lower-scoring nonidentical XR and both original camera PBs retain their bytes, scores and saved revisions. A stale conditional removal preserves the newer genuine row. This uses normal bundled migration and the real existing store module; it is not an interposed race inside the compiled bootstrap.

Existing camera bests without face points remain honest: head position still follows the recording, but missing head rotation stays neutral. Never overwrite a genuine PB just to add head motion. A newly earned compatible best can carry the optional recorded face points.

The actual public model page also passes desktop/mobile navigation through the existing Ghosts Model review button, all20image elements and all5video decodes, with zero errors. See `design/ghosts/evidence/round2-model-installed-r3/`. This is installed model-page proof, not installed gameplay acceptance or human approval.

Parent owns final candidate QA; SourceOps alone owns public writes. Do not overwrite the playable review before model-proof approval and approved publication handoff.

## Privacy

Use only selected safe gameplay and cyan studio images. `camera-framing.png` contains private webcam video: do not open, copy, publish or commit it. Raw webcam media/Y4M and full native calibration reports stay private. No production-root promotion, physical Quest proof or hardware-performance guarantee follows from the software-emulated checks.
