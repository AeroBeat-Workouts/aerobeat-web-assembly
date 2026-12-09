# Prepare menu XR startup and pause competing content work

## Scope and ownership
C4 approved actual-session sizing before the first native XR frame, genuine available-program preparation and readiness after actual XR-only work. The19:05 content extension approves the narrow menu→Root callback, Root/factory content-hook wiring and two-native-update barrier. Bead `aerobeat-web-assembly-igyin` is discovered from P0fz8cg; renderer diagnosis is `aerobeat-web-renderer-p6d`.

This lane owns menu XR startup, its helpers/tests, and only the callback bridge in menu runtime, integration/app.js, Root index.js and service-graph.js. Navigation behavior and Root admission predicatefffbe are unchanged. No SDK source/pins, node_modules, builds, browser, console, dist, servers or publication are owned here. Parent's required acceptance tracker, integrated Spark build and physical Quest proof remain authoritative. Active diagnostic build976/probe979 must not be rebuilt by this lane.

## Why the owning host matters
The physical Quest report records a152.407ms first XR task: about50ms canvas resize,26ms program queries,17ms layout and8ms framebuffer-format query. Program/material identity was not captured. The initial menu has its own PlayCanvas Application/device; gameplay renderer attachHosted occurs later. Renderer-only warming cannot prepare that earlier menu context.

Actual PC2.21.4 normal draws already activate/finalize submitted shaders synchronously. WebGL XR uses the same shader per eye, not multiview variants. No new renderer finalizer/API is warranted; renderer1ba2738 is documentation-only and its f1 runtime is unchanged.

## Implemented contract
1. The optional menu `onXrEntry` callback returns an idempotent release function. createXr invokes it synchronously before AppBase.render and camera.startXr; no await interrupts the trusted native-request stack. The real host draw prepares only currently available real programs, without app.tick, clock advancement or invented poses.
2. Genuine session start sizes from its actual presentation layer. A temporary owning-device public setResolution adapter omits only repeated same-size canvas assignments. It still emits resizecanvas exactly as actual PC does. Existing app-owned overrides and changed sizes delegate unchanged. Actual PC's only side effects are those assignments and resize notification. No private dimensions/native flags are primed.
3. The first genuine native update/render restores that setter. The existing enter promise and content hold remain pending until TWO distinct same-session native updates with nonempty views have occurred, followed by real postrender. Callback success, stale flat render, wrong session, no views, duplicate frame or a lost graphics context cannot satisfy readiness. Device loss resets the pending view/count marker; restoration needs fresh native updates.
4. Denial, cancel, native end, destroy or synchronous preparation failure release the captured content hold and reject entry. A cancelled native request cannot overlap a retry or re-enter the host on late callback/start. Device listener and setter ownership are removed on disposal.
5. Root owns one abort-aware content gate per instance. `holdContentForXrEntry()` acquires its token. Factory wiring passes `beforeContentWork: signal => rootXrGate.wait(signal)` to createAeroContentRuntime. The approved integration callback forwards this through createMenu without changing navigation. Teardown releases all holds; stale tokens cannot release later holds, and aborted waiters clean up listeners.

Contenta2f owns the NEW supplier hook implementation before persistence export/parse and at cooperative validation checkpoints. Parent must integrate that supplier candidate; an older SDK may ignore the new option. Already-running synchronous calls cannot be preempted. The gate is a checkpoint, not a lock on work after it resolves. No timer heuristic or synthetic frame pump is used.

Native menu active/onChange means session start, NOT readiness. Await the menu enter promise for this host barrier; retain genuine renderer assets/whenReady separately when gameplay attaches. Different GPU contexts must not share assumed readiness. The exact callback contract was relayed to Parent early.

## Source proof
Latest explicit validators (jsdoc/imports/components/docs), syntax checks on the four bridge files, targeted TypeScript on XR/sizing/gate helpers, diffcheck and236/236 affected Node tests PASS (bash1021). The initial source candidates were54f643fd then event-faithful6432a0d9; the Bead records the final content-bridge SHA.

The native GraphicsDevice setter/NullGraphicsDevice tests count two initial canvas assignments and zero on manager repeat while preserving native event order/arguments/listener receiver/bookkeeping. Gate tests use actual AbortController and verify listener cleanup, overlapping holds, stale-token releaseAll and abort/release ordering. Menu tests protect synchronous hold→draw→request, two distinct native updates/render, all terminal releases and context-restored readiness. Root's actual extracted hold/teardown methods also release its real gate. Existing constructor-omitting native fixtures were updated to include the new real gate; their four initial missing-field failures are corrected, not bypassed in product code.

Worker cfc64ddd implemented the31-line gate/tests and performed one bounded read-only lifecycle review: GO, no demonstrated coupling regression or unnecessary framework. Source event/sequence tests are NOT actual SDK hook integration, GPU context restoration, browser timing, screenshots or installed acceptance.

## Parent's next actual check
Integrate the content supplier hook and this source candidate without disturbing the current diagnostic probe. Then exercise the real built flow on approved Spark, verify shader/resource ownership and hold/release timing, and retake physical Quest entry. The60s diagnostic cap is not full natural-song proof. No152ms/26ms improvement or installed pass is claimed here. Separate inherited reference-space rejection fallback issue `aerobeat-web-assembly-2e8yg` remains non-blocking and outside this patch.
