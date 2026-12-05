# Console integration fixture missing the authored-content reader

## Exact observed failure

Dec5 09:38ET, `npm run check`, `check:console`, candidate source b9fe986a:

`page.evaluate: TypeError: this.graph.content.getMusicalVariants is not a function`

Stack: `AeroGame.composeSelectedKneeContent`, index.js211, called by index.js913 lifecycle work; page evaluation begins in scripts/validate-playwright-console-noise.js189. The first three checks passed. Private prototype bootstrap was not loaded by this normal-app check.

## Expected behavior

The injected content-service fixture must implement the current public read contract. Its ordinary fixture has no musical annotations, so its accessor should return null. Real content already implements this accessor.

## Execution path

The console test first passes real content/gameplay integration. At189 it creates a separate synthetic integration graph. `factory` returns its content stub at199. At209–213, elements install that factory, start, pause and select another variant. Normal selection composes optional knee content and reads `graph.content.getMusicalVariants()`. The injected object has no such method, producing the TypeError before the existing lease/variant assertions complete.

## Most likely root cause

The test double predates the existing authored-content accessor. Its literal content object has getSnapshot, subscribe and variant methods, but omits getMusicalVariants. This is directly visible at199; its use is directly identified by the stack. No new private import entry is involved.

## Alternative hypotheses

1. Wrong real content dependency: contradicted by the earlier real-content integration passing and failure occurring only after serviceGraphFactory replacement.
2. New private bootstrap side effect: contradicted by normal entry not loading it.
3. Vite design-demo dependency-scan warnings: warnings exist, but the failing stack is a missing method on the explicit synthetic object, not a module-load failure.

## Why previous fixes failed

No fix has been attempted. This was the first executable candidate console check; source checkout previously could not load Playwright.

## Unknowns

Whether later independent assertions also fail is unknown until the existing check completes. No assumption is made about their outcome. The actual new file-chooser/VR journey is a separate pending check, not established by this fixture.

## Minimal reproduction

Use candidate b9fe986a with its existing installed dev dependencies and run `node scripts/validate-playwright-console-noise.js`. The normal app reaches the injected factory section and throws on its first authored-content read. Real content does not lack that method.

## Proposed verification

Add only the missing null-returning accessor to this no-annotation fixture. Rerun the exact unchanged console integration assertions. Success would distinguish the stale double from a real dependency/runtime defect. Do not suppress errors, bypass assertions or change production code.

## Recommended fix

Add `getMusicalVariants: () => null` to the one synthetic content-service factory. Keep the actual content runtime and private review code unchanged. This adds the existing contract rather than weakening the check. Run the existing console validator once afterward; it already closes its owned browser/server in finally.

## Debugging record

Problem: console integration fixture contract is stale.
Observed symptom: missing getMusicalVariants TypeError at injected integration evaluation.
Root cause: factory content object omits the existing accessor.
Evidence: test199 plus runtime211 stack; prior real-content section passed.
Failed approaches: none.
Corrective action: add null accessor to no-annotation test double only.
Verification test: existing validate-playwright-console-noise.js, assertions unchanged.
Related files/components: console fixture and composeSelectedKneeContent.
Remaining uncertainty: subsequent assertion outcome and actual prototype browser journey.

## Second observed fixture defect,09:44ET

The null accessor removed the first TypeError. The unchanged runner then reaches `Content changed during knee composition`, index.js916. This is a different failed assertion with the same stale-double cause: factory contentSnapshot194 constructs a new `resolvedEvents: []` on every read. Runtime913–916 captures base events, awaits composition, and checks stable event-array identity. Its real service preserves this identity until content changes; this factory changes it on every read despite unchanged generation/selection.

Expected: ordinary unchanged fixture events remain the same immutable array. Execution: fake Start -> composeSelectedKneeContent -> second fake getSnapshot -> different empty array -> native stale-content rejection. Wrong real dependencies/private entry remain contradicted by factory injection and the same explicit stack. No production fix or assertion suppression is appropriate. Unknown: assertions after this stale-double check have not yet completed.

Verification/fix proposed before editing: allocate one frozen empty resolvedEvents array inside factory, use it in each snapshot, and rerun the existing console check. Keep knee behavior and all stale-content assertions enabled; do not turn knee handling off to skip the path. This corrects the double's identity semantics, not the native guard. New private UI/product b9fe986a remains unchanged and does not need rebuilding.

## Verified result,09:50ET

Candidate source4763b658, product remainsb9fe986a: exact console validator PASS, all original assertions retained. Documentation coherence PASS. Focused suite:34tests,33PASS/0FAIL/1SKIP; the skipped optional old five-cue private artifact is absent in the isolated candidate and is not required for the new prototype. All five new import-only tests PASS. Job979 exit0, collected. The missing accessor and unstable fake event-array identity were the two actual stale-double defects; no runtime guard or knee path was disabled. This concludes this fixture repair; stop its verification. Actual R2 package-file/VR journey remains separate and pending producer delivery.
