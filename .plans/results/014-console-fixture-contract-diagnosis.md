# Console regression fixture and stale library refresh diagnosis

## Current result — December 6, 17:12 ET

Resolved. The unchanged real Chromium console regression and complete `npm run check` now pass. The fixture getter/stable event identity and owned dev favicon corrections exposed a real teardown race; one post-wait graph-ownership check fixes it. Its149 affected source checks pass, and actual owner4dd closed `.69.28` after Root's console verification. Logs: `.tmp/014-menu-integration-profile-console6.log`, `.tmp/014-menu-full-check-final.log`. Genuine17 includes that product fix and passes65/65 bounded native workout steps. The sections below preserve the earlier diagnosis and handoff, not current failures. Whole `test:unit` separately stops at the unchanged canonical Vite filesystem validator's live-supplier provenance guard; that is not a console failure or a waived gate.

## Exact observed failure
Root's `npm run check:console` fails at validator line192 with `TypeError: this.graph.content.getMusicalVariants is not a function`, called by `AeroGame.composeSelectedKneeContent` at index.js302. Log: `.tmp/014-menu-integration-profile-console.log` (job2025, exit1).

## Expected behavior
The existing synthetic lifecycle fixture must implement the public content methods called by the real assembly. A fixture with no musical annotations should return null, just like the real content service.

## Execution path
The browser first exercises the real public component successfully. The later integration section replaces its service graph with the validator's local `factory`. Starting that fixture enters the real session-start path, which calls the knee compositor and its content getter.

## Most likely root cause
The local factory at validator line202 has snapshot, subscription and selection methods but no `getMusicalVariants`. The pinned real service implements that method in `content-runtime.js408`. The fixture's package has no musical annotations. Its interface is stale; the runtime API is present.

## Alternative hypotheses
A missing supplier API is contradicted by the pinned implementation and the earlier real-component checks. The integration configuration and actual guest15 playback also reach real native sessions. This is not evidence for changing production knee behavior.

## Why previous fixes did not resolve it
The approved snapshot-profile correction lets this existing browser regression run past the old live-sibling provenance failure. It does not update the later synthetic graph. No fix for this newly observed fixture failure has been attempted.

## Unknowns
Later assertions have not completed. They must be assessed from the next actual regression run rather than assumed green.

## Minimal reproduction
Run `npm run check:console` on the approved integration profile. It reaches the local graph factory and fails on the first missing getter call.

## Proposed verification
Add only the real getter's null/no-annotations behavior to that local fixture. Rerun the unchanged actual console regression. Its existing lifecycle, audio, lease and reconnect assertions must all remain.

## Recommended fix
Add `getMusicalVariants() { return null; }` to the validator's content fixture. Do not change production assembly, supplier code, pins, musical annotations or existing assertions. This corrects the demonstrated interface mismatch without creating simulated product acceptance.

## Debugging record
Problem: stale console-test service graph.
Observed symptom: missing getMusicalVariants at real session start.
Root cause: the synthetic content fixture omits the real public method.
Evidence: failed browser stack, validator202 and pinned content-runtime408.
Failed approaches: none for this failure; snapshot-profile work addressed an earlier boundary.
Corrective action: fixture-only null getter.
Verification test: existing full console regression; later failures remain separate.
Related files: console validator, index.js knee compositor, pinned content runtime.
Remaining uncertainty: later assertions and complete npm tasks.

## Follow-up: stable event-array identity (before the second correction)
- **Observed failure:** job2036 now reaches index.js1032 and throws `Content changed during knee composition`; retained in `.tmp/014-menu-integration-profile-console2.log`.
- **Expected behavior:** reading unchanged content must not replace its event collection. The pinned service returns its cached snapshot at content-runtime.js406.
- **Execution path:** real session start reads a base snapshot, awaits composition, then checks package, selected variant and event-array identity against a second read.
- **Root cause:** the local `contentSnapshot` function at validator197 allocates `resolvedEvents: []` on every read. Package and variant are unchanged, but the fresh empty array necessarily fails the real guard.
- **Alternatives:** actual content mutation is contradicted by the fixture's fixed package and selected variant along this path. No asynchronous content operation runs inside the null-annotation compositor.
- **Previous correction:** adding the missing null getter fixed the first demonstrated interface mismatch. It exposed, rather than caused, the older fresh-array fixture mismatch.
- **Unknown:** later assertions still have not completed.
- **Minimal reproduction:** run the console regression with the null getter and the old snapshot factory.
- **Verification and fix:** use one empty event array per local factory instance, with no production change. Two unchanged reads must return that same collection. Rerun the full existing browser regression without changing its assertions.
- **Persistent record:** stale synthetic snapshot identity; evidence validator197, real guard1032 and pinned getSnapshot406; preserve the production content-change guard. Remaining uncertainty is the rest of the console suite and full npm tasks.

## Follow-up: the integration dev server does not serve its existing favicon
- **Observed failure:** job2041 reaches the unchanged branding assertion at validator262: `/favicon.ico must serve 200`, actual404. Log: `.tmp/014-menu-integration-profile-console3.log`.
- **Expected behavior:** the approved integration profile must serve the same hash-anchored favicon as the normal dev configuration and the integration build.
- **Execution path:** the console check starts the integration Vite config, exercises its existing browser cases, then fetches the root icon URL.
- **Root cause:** integration config38–39 reads and verifies the correct bytes, but its only owned-assets plugin at97–100 applies exclusively to builds. No development middleware serves this emitted-only file. The normal config65–79 already provides that route.
- **Alternatives:** absent or corrupt icon bytes are contradicted by the successful hash check and the actual environment/build validation. This is not a reason to remove the branding assertion or restore live-sibling configuration.
- **Previous corrections:** the getter and event-array fixture corrections let the existing test reach this later, unrelated HTTP failure.
- **Unknown:** later console assertions have not completed.
- **Minimal reproduction:** run the console check with the integration profile and fetch `/favicon.ico`.
- **Verification and fix:** add a serve-only hook for that existing route using the already verified icon bytes. Preserve build emission, pin/hash checks, request assertions and default release config. Rerun the real existing console regression after resource16 returns; do not run another snapshot-preparing build concurrently.
- **Persistent record:** integration dev favicon404; emitted build asset had no dev route. The smallest fix is a serve-only middleware, with no change to frozen16 bytes or production UI.

The same third log contains a transient input-module pre-transform error while Root ran environment validation concurrently. Both Vite config loads call `prepareIntegrationSuppliers`, whose unconditional remove-and-extract at33–35 rewrites the shared snapshot paths. That timing and the subsequently present input file support a staging race. Keep these tasks sequential now; file shared-staging simplification separately rather than expanding this fix or weakening supplier checks. Actual environment validation itself passed all431 package files.

## Follow-up: real assembly refresh survives synchronous teardown

### Exact observed failure
The existing console regression with stack collection fails at its unchanged final zero-noise assertion with three `AeroContentAuthoringError: Authoring service is destroyed` page errors. Serialized job `bash-2053` exited1; its browser/server shutdown completed. Log: `.tmp/014-menu-integration-profile-console5-stack.log`. All three stacks are identical: pinned authoring `assertOpen` (service.js376) → `listPackages` (285) → assembly `readLibrarySnapshot` (index.js231) → `refreshLibrary` (5551).

### Expected behavior
Connecting then synchronously removing or reconnecting a real public component must not let an obsolete asynchronous refresh call a destroyed service graph. Keep the lifecycle test and zero-noise assertion; do not delay teardown to hide the race.

### Execution path
1. The existing programmatic-constructor test appends a real `aero-game`, removes it immediately, appends it again, then removes it again. It also appends/removes a second real persisted-scale instance (validator80–92). These are three real connections followed by immediate teardown, not the later synthetic service factory.
2. `connectedCallback` creates each real graph and starts `void this.refreshLibrary(this.connectedGeneration)` at index.js685.
3. `refreshLibrary` captures that graph, then unconditionally awaits `freshNextFamily(this)` at5542. Even its no-prepared-family return is an async promise, so execution yields.
4. Synchronous removal destroys the captured authoring service at teardown6212; reconnect can replace the active graph and generation.
5. The old refresh resumes and invokes `readLibrarySnapshot` at5551 without checking whether its captured generation/graph is still current.
6. `readLibrarySnapshot` calls the captured graph's authoring list methods at229–231. Its first ownership check is only after those calls, at232. Pinned `listPackages` immediately rejects because the graph was destroyed. The connection callback's fire-and-forget refresh has no rejection handler, producing the page error.

### Most likely root cause
A real assembly ownership check is missing after the awaited freshness read and before the next service read. The three observed actual browser stacks agree with the three synchronous teardown cases. The caller and callee source establish the missing-check race independently of supplier staging or fixture interfaces.

### Alternative hypotheses
- **Stale synthetic factory:** contradicted by the stack entering the pinned real authoring service, not the later synthetic authoring object.
- **Supplier/archive race:** no concurrent config load occurred during this reproduction; the failure is a deliberately destroyed service, not a missing module. All three stacks reach intact pinned code.
- **SDK destroy contract bug:** the SDK correctly rejects new calls after destruction. Assembly already uses graph/generation ownership checks, but performs this one too late.

### Why previous fixes did not resolve it
The null musical getter and stable event array repaired separate synthetic-contract failures. The favicon middleware repaired a separate dev route. None changes real asynchronous library-refresh lifetime; reaching the final assertion exposes this additional real product defect.

### Unknowns
The exact initiating connection is not named in the error stack because the await separates its caller. The count and synchronous teardown sequence strongly identify these three constructor cases; no additional browser harness or delay was added to prove an otherwise unnecessary per-instance attribution. Broader teardown while authoring reads are already in flight remains outside this bounded diagnosis.

### Minimal reproduction
The existing console regression already supplies the reproduction: append/remove the real public component in the same JavaScript task. The next microtask resumes the captured refresh against the destroyed graph. No fake authoring rejection or simulated native acceptance is needed.

### Proposed verification
In the owning assembly source, test the actual refresh method with a controlled pending freshness read: start refresh, invalidate/destroy its captured graph, resolve freshness, and assert zero authoring read calls and no rejected promise. Repeat with reconnect to another graph. Then rerun the unchanged serialized console regression and preserve all three immediate lifecycle cases and the final zero-noise assertion.

### Recommended fix (not implemented in this assignment)
The product owner should add `if (!this.isCurrent(generation, graph)) return;` immediately after `await freshNextFamily(this)` in `refreshLibrary`, before any captured authoring snapshot/list access. This stops obsolete work rather than catching or suppressing a genuine service error. Consider an entry check in the shared read helper only if another demonstrated caller needs it. Do not edit SDK destruction semantics, pins, fixture timing or the zero-noise rule. This assignment permits fixture-only corrections but explicitly requires reporting real product defects before editing product source.

### Debugging record
Problem: obsolete real library refresh resumes after teardown.
Observed symptom: three destroyed-authoring page errors at final zero-noise assertion.
Root cause: ownership not rechecked after awaited freshness read and before authoring access.
Evidence: serialized actual browser stacks plus assembly5540–5552/read-helper228–232/connection685/teardown6212.
Failed approaches: prior fixes addressed separate fixture and favicon failures, not this race.
Corrective action: retain page-error stacks; no product fix or noise suppression performed.
Verification test: actual refresh invalidation/reconnect regression, then unchanged existing console browser regression.
Related files/components: real assembly refresh/read helper; pinned authoring destroy contract; existing constructor lifecycle test.
Remaining uncertainty at diagnosis: owner-authorized product fix and full console/npm QA remained pending.

## Authorized consumer repair (.69.28)

Root authorized the one-line owning assembly repair after personally checking the absent guard. The actual actor4dd claimed `.69.28`. `refreshLibrary` now returns when its captured graph/generation is no longer current immediately after the freshness await and before any authoring snapshot/list access. No supplier, pin, fixture timing, error catch or noise-policy changes are part of this repair.

Two focused regressions reuse the existing `familyConsumer` harness that extracts the actual assembly method. The first holds the real prepared family's freshness promise, invalidates its graph/generation for both teardown and reconnect, makes every old authoring read throw, then resolves freshness. It requires no old reads, rejected refresh, view publication or render. The second reproduces the actual no-prepared-family microtask yield with immediate detach/reconnect and requires zero library reads. Before the product guard, both tests failed (0/2,217.331785ms): destroyed-authoring error and three stale inventory reads. Existing live refresh/prepared-cache/foreground continuation checks are retained.

After the guard, the affected existing cohort (`integration-next-song`, `integration-next-song-recipe`, `native-continuation-feedback`) passed149/149 with0fail/cancel/skip in12058.901887ms, including both new regressions. Both changed JavaScript syntax checks and `git diff --check` passed. Job `bash-2056` was collected with exit0.

Browser verification remains Root-owned and serialized after the approved UI supplier intake; this worker did not load integration configuration or launch a browser for this authorized product repair. Writes stopped at READY; `.69.28` remains open for Root QA.
