# Ghost review round2: human-sized, recorded movement, both inputs

Status: camera fix APPROVED14:06; four model corrections requested14:09; model-proof approval gate added14:12. Short plan submitted to C4 before model edits.
Owner: pico/session-ac7c7ec8-461f-4036-a216-16f142311665. Coordinator: pico/session-43415b9f-d800-4133-977e-393b093a76a8.
Repos: assembly `.ghosts-runtime-candidate` (current detached af5d0a3f; retain review ref), producer `.ghosts-renderer` (current detached eaf4d05). Never edit generated snapshots.
Beads: camera bug `aerobeat-web-assembly-ofpsj`; model corrections and model-proof/QA tasks to be linked below; human gate `aerobeat-web-assembly-kx9vq` stays open.
Goal: existing goal-b9ef313c-8a7e-4745-b3b6-48f3cd960915 reopened by C4, maximum safe integer rounds.
Current action: implement the already-approved four-recording bootstrap; inspect original motion and prepare the model corrections. Next acceptance: existing parser validates genuine camera identities; fresh private build has matching camera Flow/Boxing as well as XR.
Dependencies: NEW Center GO plus C4-owned Spark claim before remote copying/renders/Play; model proof approval BEFORE playable republish. SourceOps6364 owns public writes. Integration4672642e owns the real webcam derivative handoff and current Pico browser; honor shared lock.

## Short execution plan

1. **Restore both input modes.** Reuse the genuine complete camera Boxing recording if its chart/setup matches. Find or record missing camera Flow through real Bad Hatter flat Play. Keep four genuine compatible personal bests, two input kinds by two game modes, with original scores and strict keys. Inspect source motion; if existing XR captures hold the headset/controller still, record fresh motion-rich XR Play instead of inventing rotation in saved data. Preserve the original recordings as history.
2. **Correct the actual production mannequin.** Restore human world scale instead of the current0.6 shrink. Use a connected human torso/hips and proper limb proportions, retaining cyan rim/bands. Apply the recording's head and equipment poses; give orientation a readable head shape. Have torso/hips lean and shift from the recorded head. Use a small two-bone arm solver with fixed lengths and clamped unreachable targets, not stretched segments. No scorer, recording identity, theme-world or runtime UI changes. Adjust presentation placement only if full-sized framing actually needs it; do not solve framing by shrinking the human again.
3. **Show the model before another playable review.** On a NEW assigned Spark, render the production model, not a copied mock. Produce a turntable video and front/side/back stills, plus real-scale in-scene VR and webcam views. Capture before/after anchors for size/silhouette, head motion, saber rotation and body-following-head/natural arms in BOTH inputs. Reuse anchors where they show multiple fixes; pair screenshots with pose/rotation/length measurements and short motion samples. SourceOps publishes a separate model-proof page with a clear button on the existing Ghosts index. Derrick approves that packet BEFORE playable republish; physical VR is the final human check.
4. **Prove and publish the playable fix.** After model approval, run normal-menu webcam Setup/Play/calibration in Flow and Boxing plus the XR regression, then narrowly republish the same existing playable link. Verify all four actual installed combinations. Keep the ordinary menu/theme/scene, visible body/tools, advancing recorded motion, natural arm lengths and stable manual pause. Update README/review instructions, the plan, Beads, acceptance and reusable evidence; commit/push both producers and assembly. Report the verified outcome to C4.

## Boundaries and simple implementation

Use existing recorder/readers, PB store, production renderer, browser drivers and containment scripts. No new replay format, cross-input fallback, relabeling, fabricated score or inferred tracked legs. Derived torso/hips/elbows are cosmetic inference, not tracked anatomy. A small production two-bone solver is required by the observed stretching; no general animation framework or skeleton library. The requested model-proof page is separate review UI, never a developer panel in the game. Raw webcam video and Y4M remain private/outside Git/publication. A repeated70s camera fixture must be disclosed if needed to complete176s real Play; never claim it was a continuous176s human performance.

## Concrete diagnosis and references

- Source/public probe: `design/ghosts/evidence/ingame-flat-diagnosis/{diagnosis.md,published-store-diagnosis.json}`. Actual public store2XR/0camera; camera lookup missing/null. Earlier XR-only acceptance does NOT cover webcam.
- Existing completed baseline: `.plans/2026-12-04-ghosts-ingame-review.md`, actual product a1107ed5, review ref af5d0a3f, renderer eaf4d05. Its original4XR/private/public checks remain historical, not round2 completion.
- Actual current renderer ALREADY copies optional head quaternion and equipment quaternion. The earlier Flow driver fixes controller pitch60degrees and webcam driver fixes nose(.5,.2). Determine capture variation before blaming the decoder or claiming a rotation fix.
- Genuine camera Boxing: `design/ghosts/evidence/runtime-4abecada-camera-boxing-live-r3/camera-completed-numeric.jsonl.gz`, actual score58750, chart boxing-collider-knee-easy, camera. Match the full recorded setup before seeding.
- Integration handoff: owned whole real fixture under `aerobeat-web-assembly-menu-integration/.tmp/013-real-capture/`: webcam-capture.webm23,061,785B/SHA2ede3cf32eb79e0bdc8915c72ff71ab1e6979c2a16c9e70106a9ddc18cb68a1c; whole-640x360.y4m724,044,648B/SHA260c86797bb819550d0755462f6d5e971828da67848a5b2d6aed8207e34c1696. Original70s/2095frames/variable timestamps; Y4M2095frames at30fps69.833333s. Whole scale/colorspace only, no trim/insert/hold/splice. Copy only inside a new remote window.
- Existing actual integration driver and retained single-QA helper supplied by Integration; use its native webcam journey, not route/input-guard mutation. New long driver must run in a Pico USER systemd unit per C4.

## Acceptance and fidelity

Live matrix owner is this session's native acceptance_tracker. Row keys: `ingame-flow`, `ingame-boxing`, `review-isolation`, `published-review`, `camera-flow`, `camera-boxing`, `human-scale-silhouette`, `recorded-head-motion`, `recorded-tools-orientation`, `natural-length-ik`, `model-proof-approval`. Configure round2 scope/build; retain old evidence as history and never call it current round2 proof. Functional rows link real screenshots plus executable checks. The last row requires Derrick's actual model-proof disposition before playable publication.

Coverage: four actual input/mode Play states are visual anchors; head/equipment quaternions, fixed limb lengths, head/body following and pause are interaction/rule-covered using real sampled poses. Front/side/back and the turntable are model-proof anchors, not installed-game substitutes. Physical Quest/performance and real-person CV accuracy remain explicit gaps until actually measured.

ui_fidelity:
  design_truth:
    repo: aerobeat-web-assembly
    files: [design/ghosts/index.html, design/ghosts/ghost-board.svg]
    approved: 2026-12-04
    revision: 3
    commit: a0994ad9
    approved_delta: Derrick14:09 requests human scale/proportions and head/hand/body movement; preserve design-A cyan rim/bands, not the rejected tiny oval silhouette
  viewports:
    desktop: { width: 1440, height: 1200 }
  states:
    - { state: camera-flow-ghost, tier: freeform, mockup: { file: design/ghosts/ghost-board.svg, anchor: '#mannequin' }, drive: ordinary webcam Flow Play with genuine camera PB }
    - { state: camera-boxing-ghost, tier: freeform, mockup: { file: design/ghosts/ghost-board.svg, anchor: '#mannequin' }, drive: ordinary webcam Boxing Play with genuine camera PB }
    - { state: xr-flow-ghost, tier: freeform, mockup: { file: design/ghosts/ghost-board.svg, anchor: '#mannequin' }, drive: ordinary emulated XR Flow Play with genuine XR PB }
    - { state: xr-boxing-ghost, tier: freeform, mockup: { file: design/ghosts/ghost-board.svg, anchor: '#mannequin' }, drive: ordinary emulated XR Boxing Play with genuine XR PB }
  real_app: { build: explicit private normal integration host, pinned updated renderer }
  human_gate: Derrick approves published turntable/front-side-back/real-scale VR+webcam model packet BEFORE playable republish; physical Quest final before promotion

Retain complete per-state reference/actual/diff/composite/metrics, parity and residuals. Same-host reference/actual renders on assigned Spark,1440x1200 DPR1; freeze CSS, await fonts. FREEFORM has no pixel threshold or claim that reference boards are game-world pixel matches. Revision3 records the explicit approved design delta; any stale source-board proportions require a linked mockup update, not false exact-fidelity assertions.

## Current work record

- Diagnosis complete and reported to C4; product source still unchanged when this plan was first written. Actual public bootstrap/store probe completed exit0 and browser closed.
- C4 approved camera bootstrap at14:06, supplied the four model fixes14:09 and new model-proof approval gate14:12. Video requested only to clarify the reported movement; source work need not wait on an unavailable video.
- No current Spark claim/window. Previous r2 service/claim were actually cleaned/released and MUST NOT be reused.
- Next: checkpoint diagnostic/plan, claim ofpsj; delegate camera-bootstrap and, after plan shape review, production mannequin slices. Parent owns recording/real QA/turntable/publication integration. Update this section at real milestones, not each source read.
