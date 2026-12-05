# Ghost round 4: correct anatomy, measured silhouette fit, Quest review

Status: **Approved execution by Derrick23:16 ET via C4; native goal revision25. Round3 effects look promising but its underlying body/rig was REJECTED.** Owner pico/session-ac7c7ec8-461f-4036-a216-16f142311665; Coordinator pico/session-43415b9f-d800-4133-977e-393b093a76a8. Existing Beads ofpsj/0rkgj remain active. Keep both detached source worktrees and pushed refs; no branch switch.

## Next passing checks and ownership

1. **Renderer worker f8b189dc:** diagnose actual hip/arm skin cross-influence, torso-contained hands and wrong Flow posture before editing. Rebuild shared unisex body/skin and correct anatomical bindings; retain shader/particles. Add isolated-bone and actual deformed-vertex checks (hip vertices must not follow arm-only transforms), clean limb separation and hands outside torso. Implement natural torso/hip/shoulder lag from head/wrists, Flow light squat and Boxing guard. Head/controller poses remain authoritative; secondary body motion is explicitly inferred. Pause/seek must not create wall-clock drift. One-argument setGhostFrame remains.
2. **Assembly/fit worker a0c80e68:** implement the explicitly requested automated shape loop. Render the actual production skin in the exact B Flow/Boxing concept poses from a matched camera, extract binary silhouettes, measure IoU and per-limb errors, adjust anatomical proportions/pose/weights and re-render until BOTH IoU>=0.90 and no unintended limb/torso penetration. Retain EVERY iteration's actual render, binary masks, overlay and score. Do not claim success from self-generated expected pixels, a replacement drawing, arbitrary image warping or copied reference geometry. Camera/segmentation choices must be documented and visually checked. Diagnostic solid-body masks may isolate underlying geometry from intentionally sparse particles; label that distinction explicitly. Include actual equipment where the person silhouette includes gloves, and report tool exclusion consistently.
3. **Parent:** integrate the renderer and fit contract early; build and exercise the actual affected renderer, not only logical part nodes. Inspect original fast-motion clips and deformed hips/hands; report real remaining defects. Retain original recordings/scores, strict PB identities and raw tool positions/quaternions. Old source tests and round3 screenshots do NOT establish corrected anatomy.
4. **Parent:** ONE import-only Aqua private review playable, with in-game particle/shader toggle usable in Quest. No hosted audio/chart. Use normal browser package import and real game flow; never invent matching PBs/scores. Reuse the model-review route/index button via SourceOps when ready rather than adding another comparison page. Keep existing approved/protected ghosts-ingame playable unchanged until Derrick chooses/approves the new production proof. Resolve any materially different first-run preview semantics with C4, rather than silently adding synthetic ghost playback.
5. **Parent/SourceOps:** actual desktop/mobile normal import/toggle/Play proof, actual public entry/media/errors proof, and handoff for Derrick's Quest. Physical Quest acceptance is Derrick's, not SwiftShader. Then actual treatment choice and final approval before production playable republish.
6. **Documentation/cleanup:** keep Beads, source commits, measured loop artifacts and native acceptance current. Commit/push coherent source and reports. Remove only superseded owned temporary outputs after checking liveness, pushed/reproducible source and plan references; keep latest/reference artifacts, Beads/plans and other owners' work.

## Design truth and UI fidelity

```yaml
ui_fidelity:
  design_truth:
    repo: /home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate
    files: [design/ghosts/concepts/round3/b-contour-flow.png, design/ghosts/concepts/round3/b-contour-boxing.png]
    approved: 2026-12-04
    revision: 3
  viewports:
    concept: {width: 1024, height: 1024, deviceScaleFactor: 1}
    desktop: {width: 1440, height: 1200, deviceScaleFactor: 1}
    mobile: {width: 390, height: 844, deviceScaleFactor: 1}
  states:
    - {state: concept-flow, tier: structural, threshold: 'body/person silhouette IoU >= 0.90; explicit user override, per-limb errors and no unintended intersections'}
    - {state: concept-boxing, tier: structural, threshold: 'body/person silhouette IoU >= 0.90; explicit user override, per-limb errors and no unintended intersections'}
    - {state: in-game-flow-boxing-both-treatments, tier: freeform, threshold: 'real error-free screenshots/video plus correct anatomy and original authoritative head/tools'}
  real_app: {build: 'exact pinned renderer in existing normal game/menu Aqua review build; same production skin in diagnostic matched-concept views'}
  human_gate: 'Derrick reviews Quest playable; choice/final approval before production republish'
```

Flow reference SHA671fb46914c25c3509be07f0470d74e6f6a4b8d001897ac971507551b3ca7d00; Boxing SHAf0433c441e1a949532ee5b02e2f1be70ed57f78566a3a4ef2ec3c5970dcf9c51. Preserve original1024-square bytes. Generate same-host/DPR1 reference and actual captures, property/feature parity table, real/reference/diff/composite, numeric pixel metrics and explicit residuals. The old FREEFORM whole-scene advisory metric is NOT the new silhouette IoU gate. No token asserts are invented for generated artwork; state geometry/pose/segmentation correspondences explicitly.

## Hardware and source rails

- Standing C4 SparkC claim f54952b6c61c43f79c91ed2b1958f83a; CPUs0-7,8GiB/swap0; no release by Lead. SparkB GPU is now explicitly allowed by Derrick if needed; use actual project claim/registered capacity and coordinate any active Spark Center recipe window. Start with the smallest CPU/software render loop if sufficient.
- R7 is CLOSED: actual public round3 desktop/mobile20plays PASS; independent cleanup at23:09:44 proves0known/escapedPIDs/ports/profiles/controlfiles. Launcher exit1 was after-snapshot vanished/proc PID, not product failure; do not claim clean launcher0. Origin/tunnel stopped. No browser/control endpoint is live.
- R3 source checkpoint76ef8e07 is pushed. Renderer round4 source838719d5ad52236587cd7a621f4e0cfb134bba82/tree6b5bae94a54736fd629c1b3afc47e684227cda7d is pushed and pinned. Keep source refs ghosts-xke31-ingame-review and ghosts-7s3p-renderer-eaf4d05; do not switch detached trees.
- R8 software browser window CLOSED at its hard limit. Launcher exit1 was systemd timeout, main process exited0; fit stopped at iteration24 when the browser closed. Independent cleanup2026-12-05T05:30:51Z PASS: inactive unit,0known/escapedPIDs/listeners, own profiles/control endpoint absent. Local origin/forward stopped. Claim retained. Before/after/cleanup metadata: `.tmp/round4-r8-{containment-before-context,containment-after-context,cleanup-independent}.json`.
- Native acceptance stays with this Lead; required21rows retain prior17keys and add concept-flow-iou/concept-boxing-iou/follow-through/private-toggle-import. Human rejection overrides any old body-quality assumption; functional playback success alone is not anatomy acceptance.

## Dec5 00:35 ET checkpoint and exact resume

- Renderer worker completed/pushed838719d. It removes global arm influence on hips/legs and arm/hip bind bridges, preserves supplied-profile packed geometry, corrects the upside-down neck blend and bounds vertical spring lag. Source regressions/types pass. Full renderer check still has a pre-existing missing asset-inventory payload; no physical Quest or silhouette approval is claimed.
- Parent built immutable838 production-skin fit and corrected fixture neck direction. Actual GPU baseline Flow0.6553108 / Boxing0.7022484. Actual shared-profile loop `design/ghosts/evidence/round4-parent-gpu-fit-002/history.json` retains24completed paired trials, all actual renders/masks/overlays/scores and uploaded streams. Best common profile is iteration023: Flow0.6981201 / Boxing0.7041709. Still FAIL0.90. **Console contacts:false means NO forbidden contacts found**, not a failed contact gate. Trial024 was interrupted by the R8 hard browser limit; its error is retained. CPU-only earlier trials remain diagnostic, never acceptance.
- Parent actually inspected both originals, attempt003 masks and the current actual-GPU Flow composite. Reference003/004 body/equipment/union hashes match;004 is technically approved and locked, not human model approval. Original references unchanged. Neck pinch and hip tether are gone in the current solid view; limbs/feet still lack the reference volume/shape.
- New `vite.ghosts-private.config.js` / `src/review/ghosts-private-{entry,content}.js` use the normal Aqua game/menu and local ZIP importer, with no research chart, remote feed, hosted audio or recording seed. Actual desktop/mobile startup and reversible real-actor page toggle PASS at `design/ghosts/evidence/round4-private-shell-6b/result.json`. This is shell/control proof only, NOT import/PB/Quest acceptance. VR left-stick axes select the surface during play/pause; actual controller proof remains pending.
- Primary source/checkpoint includes the fit/segmentation/metric helpers and private entry;14metric regressions, syntax and diff checks pass. Renderer worker is ready; previous fit worker idle with no live jobs. A bounded QA-script worker3d00e0bb-fc81-49cb-96e5-6d8cee6c6bbc owns only `scripts/e2e-ghosts-private.mjs` and any tiny owned input generator, no browser/hardware/runtime edits. Parent runs the actual assigned browser check after handoff.
- **Next:** checkpoint/push coherent assembly source; start a new bounded software window under the retained C4 claim after the proven R8 cleanup; rebuild private entry on838; continue actual GPU fit from iteration023, using observed thin limbs/feet to guide only real3D anatomy/pose changes. Keep locked cameras/masks and all failed trials. In parallel run the QA script's real local-import → completed Play → strict matching PB replay and page/Quest-axis switches, then corrected original fast-motion/pause/seek checks. Do not publish or call anatomy accepted until BOTH actual-GPU IoU>=0.90/no intersections, then SourceOps installed review and actual human Quest/choice/final approval. Protected production playable remains untouched.
