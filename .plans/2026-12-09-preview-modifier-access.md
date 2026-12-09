# Free accessibility and paid Preview modifiers

Approved by C4/Derrick13:34 December9. Parent plan: `.plans/2026-12-08-daily-quest-p0.md`. Bounded Bead: `aerobeat-web-assembly-fz8cg.9`. Task Lead reports to assigned Parent3e5f84c5-240b-49f0-8ac0-521abe744917.

## Delivery

One-handed (Off→Left→Right→Off) and Seated are free and first. Other rows retain relative order lane90,lane360,obstacles,noBombs,knees,mirror,speed and require paid/admin for either direction. Guest/free see disabled paid controls with crowns: positive Obstacles truthfully retains its ordinary On baseline (native noObstacles=false); all other Pro features remain Off/normal (speed1×). Accessibility may remove effective hazards without changing the paid noObstacles preference. Stale paid choices cannot survive downgrade or affect a new free run. Flow stays free; Boxing/Mixed paid. Preserve native active-run locks, view-only Preview and frozen Workout captures.

## Scope and custody

- Own `preview-v2.js`, focused existing Preview/round5-host tests, this plan.
- app.js policy `previewChoices` through `selectPreviewModifier` (initial973–1031), needed Preview model920–928/auth reset1872 only. Announced before edits. Leave app UNSTAGED for Parent combined camera/policy commit.
- 06 owns app camera663–780/index/onboarding. Do not edit those, SDK/pins/runner/README/Main plan.
- No browser/build/publication; Parent owns later genuine built/installed checks. Source tests are not visual/native acceptance.

## Steps

1. Inspect actual render/host functions and native preferences.
2. One coder pass, renderer and host policy in disjoint files/regions; use existing handlers and row drawing, no policy framework.
3. Existing tests exercise real free Left/Right/Seated requests and captured Workout effect, Pro both directions/default OFF/stale entitlement, native lock and recipe freezing.
4. Run focused tests, syntax/imports/components. Commit separate coherent owned files only; app remains unstaged. Document exact app diff and release custody to Parent.

## Current state — source handoff, December9 14:04 ET

One coder pass is complete. Child782ce89e-115a-4648-b2d6-70f691fcdc3c changed only renderer/test; Lead changed only app policy/auth reset and host test. No camera/index/SDK/pin/runner edits. Parent camera commit landed independently during this pass, so the current unstaged app diff contains ONLY this policy. Parent must combine/commit it; this lane never stages app.

- One-handed/Seated free and first; seven paid rows disabled with actual existing crown glyph and denied callbacks for guest/free. All Pro controls draw Off/normal except positive Obstacles, which truthfully reflects the existing On baseline.
- Actual host handlers deny Pro changes in either direction, while free Left/Right/Seated reach actual `playSong` and native modifier port. All handlers honor the actual native lock; stale Preview `locked:false` cannot override it.
- Auth downgrade immediately withdraws lane/knees/mirror/speed/noBombs/noObstacles Preview preferences while preserving accessibility and active native state. Preview stays deferred; frozen Workout settings are unchanged.
- **Obstacle decision resolved by Parent14:09:** preserve noObstacles=false / positive Obstacles On. Earlier “all Pro Off” shorthand was overbroad. Renderer now draws truthful positive On but disabled/crowned; both directions remain rejected. Other Pro defaults Off/normal and knees Off. Existing free accessibility hazard-removal effects do not imply paid noObstacles=true. No app, SDK, native-content or active-paid-run change for this correction. The same eight renderer policy checks pass after correction; product syntax/diff checks pass. No second worker/review chain.
- Noncritical README update deferred to Parent's combined publication, avoiding stale claims about the currently published build. No browser/build/publication by this lane.

## Validation (source only)

- `node --test test/integration-round5-host.test.js test/integration-run-recipe.test.js test/integration-auth.test.js`: **131/131 PASS**, exit0. Includes8 free actual-host hand/seated combinations, both Pro directions for guest/free/dev, paid/admin behavior, auth withdrawal and frozen/native lock.
- `node --test --test-name-pattern='guest/free paid rows|free accessibility requests|native modifier lock|modifier list keeps|knees default|modifier requests preserve|Mirror and Playback Speed|existing native scroll' test/integration-preview-v2.test.js`: **8/8 PASS**, exit0.
- Full `node --test test/integration-preview-v2.test.js`: **17/20 PASS, 3 FAIL**, exit1. Retained all geometry assertions, no waiver or baseline/golden rewrite.
- Broader optional run adding held-input and birthday tests:171 total,137 pass,34 fail. These are30 public-kit fixture scene/layers failures and4 birthday first-match source-extraction failures; not a claimed published regression. Relevant host/auth/recipe run above is green.
- `node --check src/integration/app.js`, `node --check src/integration/preview-v2.js`, `npm run check:imports`, `npm run check:components`, scoped `git diff --check`: PASS.
- Logs: `.tmp/modifier-policy-final-20261209.log`, `.tmp/modifier-preview-policy-20261209.log`, `.tmp/modifier-preview-final-20261209.log`, `.tmp/modifier-host-final-20261209.log`.

Live native acceptance in this lane is source-only, linked to Bead. Keys: free-accessibility-host, paid-modifier-host, modifier-renderer-policy, existing-preview-suite. The last remains FAIL; built/installed acceptance belongs to Parent and is not claimed.

## Bounded diagnosis / follow-up

Tracked as `aerobeat-web-assembly-fz8cg.10`, not repaired in this pass.

**Observed failure / expected:** wide public bars[75,914] versus old expectation[114,915]; phone bars/tabs[-126.1692,16.8308,1115.1692] versus[-53,98,958]; narrow modifier arrow gap-3 versus TARGET_GAP. Full Preview command above reproduces it. Broader held-input fails inside installed public createKit on missing scene.layers before host activation; birthday fixture fails during initial const setup extraction on missing getGameSetupSnapshot.

**Execution path / likely cause:** Preview→unchanged buildHomeV2Bars/homeV2Chevron public helpers→current installed UI responsive geometry. The policy diff does not change bar/arrow geometry constants. Test fixtures/current supplier metrics appear misaligned. Alternate hypothesis is fixture environment affecting helper metrics. No baseline rerun or real browser check establishes the exact product cause.

**Previous fixes / unknowns / verification:** no geometry fix attempted and no assertion weakened. Unknown whether current real build reproduces any layout issue. Parent should reconcile supplier/fixture shape and run the actual next build rather than infer a published regression from these source failures.

**Recommended fix:** retain policy delivery, address the demonstrated fixture mismatches in the follow-up only after current helper metrics and real UI are checked. A single shared public responsive metric might simplify arrow sizes/stride, but changing layout is not approved in this lane.

Debugging record: Problem=source geometry/fixture disagreement; symptom=3 Preview and34 broader failures; cause=current public-helper/test shape mismatch is inferred; evidence=exact commands/logs and unchanged geometry diff; failed approaches=none; corrective action=filed .10, no layout change; verification=Parent current built UI/held input plus updated genuine fixture contract; remaining uncertainty=baseline/installed behavior untested.
