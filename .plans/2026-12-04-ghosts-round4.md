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
- Assembly source e47b01d0; renderer6349fcd/treebf07a08; push source refs ghosts-xke31-ingame-review and ghosts-7s3p-renderer-eaf4d05. Checkpoint completed round3 helper/data-strip/docs before consequential round4 changes.
- Native acceptance stays with this Lead; retain prior17row keys from round3 plan and add concept-flow-iou/concept-boxing-iou/follow-through/private-toggle-import rows. Human rejection overrides any old body-quality assumption; functional playback success alone is not anatomy acceptance.
