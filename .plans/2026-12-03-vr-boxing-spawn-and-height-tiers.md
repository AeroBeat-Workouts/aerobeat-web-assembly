# 0.1.3 VR Boxing: earlier appearance and three height tiers

## Status and outcome

**Narrow plan approved by Coordinator43415 at12:46 ET.** The20–40minute existing-recording measurement is authorized now; product implementation waits for kpb9. Publication is not authorized here. Keep the current punch-family classification; any replacement is a separate Derrick decision. Coordinator43415 relayed Derrick's Dec3 12:14 ET Quest feedback. The original height correction is accepted and Bead `aerobeat-web-assembly-m5ix.26` is closed. Keep that comfortable height and no-hop approach.

Next, make live VR Boxing targets appear at one default distance at every difficulty, using ShadowBoxr recordings as the reference. Add high, middle and low target placements based on the observed conversion behavior. kpb9 remains the first priority: its new latency and visuals pass, but one whole-run292ms interval still fails250ms. This proposal does not clear that gate or start the next product change.

Owner: C19. Owning assembly: `.vr-height-dec3`; related source owners: content-authoring and gameplay. Existing VR audit plan remains the parent execution record. Owned Beads: `aerobeat-web-assembly-m5ix.27` (measurement in progress) and `aerobeat-web-assembly-m5ix.28` (open). Both implementations depend on kpb9; do not reopen the accepted height defect. Read-only measurement worker0ae89c1f started the bounded existing-data pass at12:51 ET; its sole output is the measurement note, not runtime code.

## What the evidence actually establishes

Read-only research0ae89c1f located commit `c1824a19140aceab96f1e4442341cc8a8cb89d4a` and existing recordings/detections in the project's `.research/sbx` and `.research/sbx2` directories. The research's final correction says source rows affect height. Earlier claims that rows were ignored are superseded.

The recordings show clear straight-punch height tiers: Crab Expert bottom/middle/top medians1.647/1.000/.343 target-size units below the horizon. That is roughly.65 target widths between tiers, **not metres**. Uppercut behavior has song-dependent exceptions; a universal exact clamp rule has not been recovered.

Visible target lifetimes are about1.09–1.10s on the sampled Expert songs and1.26–1.36s on Hard. These are visible lifetimes, not proven configured spawn lead or absolute distance. The existing metric estimates assume a contact depth and carry about±20% uncertainty. Do not invent an exact ShadowBoxr distance or equate seconds with metres. AeroBeat world units must also not be mislabeled as metres.

## Slice A — one live VR Boxing default distance

1. Spend one bounded20–40minute pass on the **existing** detections and recordings. Compare first-visible target size and fitted trajectory against a common contact-size reference, separated by type and difficulty. Record a candidate distance in AeroBeat world units, its assumptions and uncertainty. No new media or measurement framework is needed.
2. Replace only the live VR Boxing default at `selectedNormalSpawnDistanceWorldUnits` in `src/gameplay-visual-runtime.js`. Today it derives distance from the selected chart's Beat Saber reaction time, so source BPM/note-jump settings can change appearance distance between difficulties.
3. Apply the same constant to all five difficulties and adaptive chart swaps. Keep explicit custom overrides, recorded replay, Flow and webcam behavior unchanged. Use the existing presentation/timing seams, not a new setting or UI.

**Acceptance:** equal default distance and lead across all five difficulties and adaptive swaps; custom override still works; unrelated modes unchanged. Exercise the actual composed VR build and capture the visible approach. Derrick then confirms that targets no longer spawn too close. Describe this as recording-informed matching until an absolute ShadowBoxr scale is known.

## Slice B — VR-only high/middle/low placements

1. Write down a small deterministic row-placement policy using existing spatial-target cells. No new chart schema. Reuse the accepted upper-chest anchor as **middle**; derive high/low spacing from the recording-informed target-size ratio, then verify it in the real calibrated coordinate system.
2. Update only VR conversion and its existing reprocess route. Preserve timings, density,200ms event floor,400ms same-hand floor, no knees and own-side hooks. Standard/webcam, knee and Flow conversions remain unchanged. Existing saved charts require explicit reimport/reprocess; do not silently rewrite them.
3. Fix the actual flattening, not just the converter. Current assembly `boxingHeightTuning`/`rendererFrame`, gameplay `boxingTargetCenter`, and assembly aftermath `atBoxingHeight` replace authored rows with one family anchor. Use the same tier calculation for rendering, judging and aftermath. Preserve the accepted middle height and zero approach bounce.

**Approved scope boundary:** retain current punch-family choices for this bounded slice. Current AeroBeat chooses families from source rows; ShadowBoxr research uses a different direction-based family mapping. Replacing that classification is a separate conversion-rule change, not merely adding heights. Coordinator12:46 accepted the retained-family, recording-informed tier-placement plan and will ask Derrick about classification replacement separately. Do not claim exact ShadowBoxr conversion parity. Amend the plan and estimate if that replacement is later approved. Name unresolved uppercut exceptions in the placement policy instead of disguising them as recovered constants.

**Acceptance:** real high/middle/low targets are reachable and scored at exactly the displayed position across representative body sizes. Middle stays at the already accepted height. Approach stays hop-free. Reprocess works; original mode variants and timing floors remain unchanged. Actual built screenshots cover the three tiers and adaptive switching; preserve existing5% comparisons for unchanged states. Physical Quest comfort and reachability remain Derrick's acceptance, not an IWER claim.

## Existing checks and documentation

Extend the existing assembly visual-runtime checks and `test/xr-equipment-source.test.js` height/judge comparison, gameplay Boxing scoring checks, and authoring `validate-boxing-vr.js`. Use the existing real VR Boxing/pinned Boxing journey for composed-build proof, with Flow/webcam controls. No parallel simulator, new dashboard or added generic gate.

Document the chosen distance, tier policy, uncertainty, source-Expert versus converted-chart distinction, and reimport requirement. Keep the native acceptance matrix in C19: add approved feature rows only when execution scope is agreed, with actual build/test/screenshot evidence. Publication belongs to the existing release owner after integration approval.

## Estimate and next decision

After kpb9 is cleared and this plan is approved: measurement20–40min; distance source/checks1–2h; cross-owner tier source/checks2–4h; composed-build/IWER regression45–90min. Total approximately4–8 engineering hours, plus hardware and Derrick's Quest availability. This is not a promise of a0.1.3 release today.

Next: complete the approved bounded measurement and review its candidate values and uncertainty. C19 continues the one remaining kpb9 native-delay diagnosis in parallel, without speculative product changes or weakened timing limits. Implementation remains ordered after kpb9.
