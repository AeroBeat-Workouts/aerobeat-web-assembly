# Installed width R5: premature paging verdict during native scroll

Read-only diagnosis for Bead `aerobeat-web-assembly-mewou`. No source patch, browser connection, cloud call, actor action, or runtime change performed. Shared runner/scenario/tests belong to a841; this report is the only new file. Paths below are relative to the owning repository.

## Exact Observed Failure

`.tmp/014-dec9-installed-four-world-width-r5.log:113–124` records two successful native `theme-down` mouse dwell consumptions, then:

```text
FAIL workout-entitlements native theme paging can reach frutiger-aero :: {"visible":false,"count":13,"canDown":false}
ORACLE integration-e2e FAIL (116/117 steps; ... build 4d1de6c3+; test @e2163428; ...107)
```

The actual saved trace is `.tmp/integration-e2e/public-20261209-150341/workout-entitlements-admin-on-vr-native.json`, not the later `150921` modifier run. The saved `failure-workout-entitlements.png` was inspected directly. It shows the Themes list with Christmas lights, Peppermint, and New Year’s; Aqua remains the current preview/world. The Aero row and Switch were not selected. This is before the c102 theme-switch retirement path.

At trace `12869–13069`, the last attempt is `theme-down#556`, started `103649.19999980927`, native consume `104285.5`, input `mouse`, consumed true. Its native target becomes disabled at consumption, as the scroll starts. No failed hold is indicated.

At trace `15040–15233`, final frame `1673` / `105013.5ms` remains `themes`, flat, requests2/ends2. Visible native rows are:

| Native key | ID | y | disabled |
|---|---|---:|---|
| theme-row-winter-holidays--christmas-lights | #544 | 344.0611874944703 | true |
| theme-row-winter-holidays--peppermint | #545 | 504.0611874944703 | true |
| theme-row-new-years | #546 | 664.0611874944702 | true |
| theme-up | #555 | 802 | true |
| theme-down | #556 | 802 | true |

The final probe intentionally omits hidden rows, `show`, `want`, and motion state (`scripts/e2e-integration.mjs:1898–1899`). These missing fields must not be invented.

## Expected Behavior

After consuming Down, the runner must wait for native scrolling to settle before deciding whether another page is available. A disabled Down during movement is not a terminal end-of-list verdict. It must continue using genuine native controls until the actual Aero row is fully visible and selectable, then Preview and explicit Switch. No direct offset/world changes are permitted.

## Execution Path

1. Width Aqua native Play/Pause/Exit and Home succeed. The runner exits XR, opens Settings → Themes, then tries to reach Aero.
2. `runWidthWorldSmoke` (`scripts/e2e-integration.mjs:2118–2130`) calls `target('theme-down', true)` once. Each loop reads current row readiness and `canDown`; if desired row is not ready, it immediately asserts `list.canDown`, then invokes `select('theme-down')`.
3. `select` confirms the real fresh mouse consumption, rests the pointer, and ends with a fixed `sleep(350)` (`2045–2091`). It does not wait for the component's scrolling state to settle.
4. `utilities-v2.js:77–83` gives Down the action `motion.move(1)`. It moves one row and disables all moving row targets and both arrows during the tween.
5. Pinned UI `src/menu-kit/scroll.js:49–79` makes each scroll 300ms of animation progress, but caps progress to 50ms per delayed frame. Wall-clock sleep350 does not imply animation completion after stalled frames.
6. After the second consumed Down, the driver samples `canDown:false` while the tween is still just short of the second-row offset. It aborts before waiting for another native frame.

## Most Likely Root Cause

**Confirmed driver contract defect: it interprets temporary scroll-disabled Down as permanent inability to reach the row. The actual R5 state is consistent with, and geometrically identifies, an unfinished second native scroll.**

The real catalog (`.tmp/theme-snapshots/aerobeat-web-ui/src/menu-kit/themes.js:5–14`) has 13 entries. Christmas lights, Peppermint, and New Year’s are indices2/3/4. Aero is index7; the maximum offset is10. The component sets row y to `344 + (index - motion.value) * 160`. The saved first-row coordinate therefore gives `motion.value = 1.9996175781595606`, not the settled offset2. All three rows are fully within the viewport (270..738), so cropping does not explain their disabled state. Both arrows being disabled also matches `motion.busy`, not a genuine list boundary; at offset2 the native Down still has eight rows of travel remaining.

The saved trace does not directly expose `motion.busy`. The conclusion follows from the actual fractional row positions, disabled targets, and inspected component formula/animation contract; it is not a claim that this field was captured. At rest the same source would write exact y344/504/664 and leave Down enabled.

## Alternative Hypotheses

1. **Native tween still active — leading, strongly supported.** Explains fractional y, all three full rows disabled, both arrows disabled, two successful Down consumptions, and immediate assertion. Native frame timing distributions were not recorded, so the exact source of delayed frames is unknown.
2. **At actual bottom of catalog — contradicted.** Catalog13/max10, native row keys identify offset approximately2, not10. The screenshot is not a bottom/Aero-styles view.
3. **Lost/hidden Aero catalog item or stale key — unsupported.** The known catalog includes exact `frutiger-aero` at index7, and the helper counted13. Full hidden-row keys were not saved, so a later instrumented snapshot should verify them directly.
4. **Theme save/loading or whole-menu movement — low likelihood.** No Switch occurred, ordinary navigation remains enabled, and native arrow disable logic is explicitly driven by scroll busy/bounds. The last-attempt diagnostic does not expose the component view.loading/view.saving; capture them only if their actual owner is available.
5. **Broken native dwell or duplicate input — contradicted by trace.** Both holds consumed; one-row movements produce the observed offset2. No row/Switch input was sent afterward.
6. **New platform or product UI regression — not established.** The UI deliberately blocks input during visible motion. This run does not establish a physical Quest defect, GPU/CPU cause, changed theme geometry, or new product behavior.

## Why Previous Fixes Failed

- `ec4ffba7` correctly added catalog-aware native paging and explicit Switch. Its assumption was that fixed post-selection delay made the next `canDown` sample settled. The existing source VM increments offset immediately and makes sleep a no-op (`test/integration-round5-account-capture-driver.test.js:758–792`); it cannot exercise the transient all-disabled native tween.
- The earlier actual paging success (R3 / parent72) is genuine but timing-dependent, not a guarantee. `.tmp/014-dec9-installed-four-world-width-r3.log:113–136` shows five consumed Downs and actual Aero row readiness. Its metadata and R5 both report assembly `4d1de6c3+` / UI `e4f9bcb`; there is no observed product-version change explaining the difference. R3's sampled scroll states were settled; R5's second one was not. Identical served bytes were not independently rehashed here.
- `c102aeba` addresses a separate later failure: diagnostic access to the retired kit during actual Switch. R5 never reaches that path. Do not revert or repeat that fix to address this failure.
- Parent88 was an import/launch race before native app effects, not width product evidence. It does not explain R5.

## Unknowns

- Exact `show`/`want` and hidden-row keys at the failing sample: omitted by final probe. Capture these from real live parts on the next authorized run.
- Direct motion busy/value/target: not public in the current trace. Native key/y/disabled transitions are sufficient for a small wait; no new product API is needed.
- Why this run's animation remained incomplete after the fixed delay: no per-update timestamps or resource trace. Frame-stall capping explains how it can happen, not the machine-level cause.
- Whether an additional failure appears after scrolling settles: untested. Keep c102 and all existing native/world/XR guards unchanged.

## Minimal Reproduction

Use the same installed release, cleared admin actor, 13-row native Themes catalog, and width journey after Aqua Play/Exit. Open Themes flat and consume Down twice. If delayed frames leave the second tween unfinished when the helper resumes after its fixed350ms, current code immediately fails with `visible:false,canDown:false`. Faster settling avoids the error, as observed in R3. A deterministic source reproduction should use the existing real scrollMotion implementation with >50ms frame gaps, not another instantaneous offset-only simulation.

## Proposed Verification

Before integrating a fix, on the next authorized parent run record actual part key/id/index/hidden/disabled/show/want/target.live/x/y plus menu.moving at the post-Down sample and again until a native arrow re-enables. Expect the intermediate Christmas/Peppermint/NewYear coordinates to converge to exact344/504/664, Down to become enabled, and genuine further paging to reach Aero. This distinguishes a transient tween from an absent item, true end, or permanent loading state. Retain the same real screenshot/native consumption evidence.

Add a focused existing-test regression that drives the real scrollMotion contract through delayed frames. During motion both arrows are disabled; after enough native ticks Down re-enables. The runner must not send another input while busy or pass a missing-row/end-of-list condition.

## Recommended Fix — proposal only, NOT applied

Smallest change: after each genuine `await select('theme-down')`, add a bounded wait for either real native paging arrow to become ready and enabled before the next immediate `canDown` assertion. Use the same alive/removing/hidden/show/want/target.live/menu.moving checks already present. Both arrows disabled is a transient state here, not permission to bypass input. A literal narrow insertion can be:

```js
must(`${J.j} native theme paging settles`, await until(page, () => {
  const x = window.__integration;
  return [...x.round5.kit.items].some(p => ['theme-up', 'theme-down'].includes(p.key)
    && p.alive && !p.removing && !p.hidden && p.show >= .99 && p.want === 1
    && p.target?.live === true && !p.disabled && !x.menu.moving);
}, null, 6000));
```

This is a proposed insertion, not a committed shared-source patch. It preserves the existing actual row readiness, catalog bound, ordinary select/full native consumption, and c102 Switch gate. It waits for native state rather than extending the arbitrary sleep or forcing an offset. If neither arrow becomes ready in the bounded wait, fail honestly with the native part snapshot. Regression checks: all four installed worlds, enabled/disabled arrow boundaries, delayed frames, missing desired row, actual Preview→Switch, unchanged XR request/end counts. a841 must release source custody before parent integration.

## Debugging Record

```text
Problem: R5 width journey stops before Aero selection.
Observed symptom: After two consumed native Downs, visible=false/count13/canDown=false; final rows2/3/4 and both arrows disabled.
Root cause: Driver treats transient scroll-disabled Down as terminal paging failure; final fractional row geometry identifies unfinished second tween.
Evidence: R5 log113–124; native JSON12869–13069 and15040–15233; actual failure PNG; utilities-v2.js54–83; UI scroll.js49–79.
Failed approaches: Instantaneous paging VM misses tween; fixed350ms not a settled-state contract; c102 solves later unrelated kit retirement.
Corrective action: Proposed width-only bounded native arrow-ready wait after Down; not implemented under current custody.
Verification test: Real delayed-frame scrollMotion regression plus parent native retry recording key/show/want/y/disabled transitions.
Related files/components: Existing runner width paging, Themes component, common UI scrollMotion, existing focused driver test.
Remaining uncertainty: Actual frame-stall origin; omitted hidden/show/want/direct motion fields; any later world-switch failures.
```
