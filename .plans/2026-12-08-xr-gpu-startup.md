# Prepare the actual menu GPU before VR readiness

## Approved scope and owner
C4 approved real-session sizing before the first XR frame, available shader preparation before entry, and genuine-session-only work before readiness. Lead467 relayed approval18:34ET; no further ownership approval is needed. Assembly Bead `aerobeat-web-assembly-igyin` is discovered from P0fz8cg. Renderer diagnosis Bead `aerobeat-web-renderer-p6d` records why gameplay prewarm is the wrong owner for initial onboarding.

This slice owns menu `xr.js`, its small sizing helper and focused tests. No app.js/navigation/content source, Root admission predicatefffbe, SDK pins, builds, browser, console, servers or publication. Parent owns the existing required acceptance rows, integrated Spark build and physical Quest retake. The SDK's f1 runtime stays pinned; this fix needs no supplier API change.

## Diagnosis before edits
Physical Quest trace reports a152.407ms first XR task: roughly50ms canvas resizing,26ms shader queries,17ms layout and8ms framebuffer-format queries. Program/material identity was not recorded. Asynchronous requestSession elapsed time is not a CPU task.

Initial onboarding calls menu.xr.enter on the menu's own PlayCanvas Application. Gameplay renderer attachHosted occurs only after XR is active. Warming its earlier standalone device cannot prepare menu programs. Actual PC2.21.4 real draws already synchronously activate/finalize submitted shader programs; no public Shader finalize method exists. WebGL XR draws the same prepared shader per eye, not a special multiview program.

Exact presentation-layer dimensions genuinely exist at session start. PC first XR update nevertheless calls setResolution with its initially empty private dimensions; setResolution unconditionally assigns both canvas dimensions. Simply sizing early would repeat that allocation. No private dimensions or native flags may be primed.

## Implemented source behavior
- `enter()` synchronously calls the actual owning AppBase.render before camera.startXr, preparing current real host materials/passes without ticking the clock, creating poses, awaiting or losing the trusted gesture stack. This does not claim to warm hidden/later-created resources.
- The real XR start event reads actual presentationLayer dimensions (real baseLayer fallback only), allocates once, and temporarily makes this device's public setResolution idempotent for canvas assignments only. The first manager repeat performs no native canvas assignments, but still emits the exact public resizecanvas notification expected by existing listeners. Actual PC2.21.4 setResolution has no other side effects. Existing app-owned setter overrides are delegated unchanged rather than replaying only part of unknown bookkeeping. Changed dimensions still delegate normally. The adapter restores after the first genuine render, end, destroy or preparation exception; it never overwrites a newer owner.
- Existing `menu.xr.enter()` resolves only after the same actual session has a nonempty native view update followed by postrender. Session callback alone, a stale flat render, another session or an update without views is insufficient. XR-dependent programs are submitted by the actual native first render before readiness. No claim is made that their work disappeared from that first render.
- End/destroy reject pending entry. A cancelled but unsettled native request cannot overlap a retry; late callback/start cannot re-enter the host. A fresh gesture may retry after native cleanup. A public device-lost event clears the pending native-view marker; after restoration, entry still needs a fresh native update and render. Known lost contexts cannot satisfy readiness, and the owned device listener is removed on host disposal.
- Missing/invalid startup layer dimensions are not guessed. In that case early preparation is unavailable; readiness still requires the genuine first native update/render, not a fabricated pass.

Parent was asked to relay contenta2f coordination: continue awaiting genuine existing renderer assets/whenReady prerequisites, and use the existing menu enter promise for the host's additional first-render barrier. Different GPU contexts must not share assumed readiness.

## Validation
SOURCE ONLY: four explicit existing checks (jsdoc/imports/components/docs), targeted TypeScript on both source files, git diff --check and93/93 Node tests pass after the explicit event/context-restoration follow-up. The initial54f643fd candidate passed90/90 before these three regressions were added. Command:

```
npm run check:jsdoc && npm run check:imports && npm run check:components && npm run check:docs &&
npx tsc --noEmit --allowJs --checkJs --skipLibCheck --target ES2022 --module NodeNext --moduleResolution NodeNext --lib ES2022,DOM src/menu/xr.js src/menu/xr-startup.js &&
node --test test/menu-xr.test.js test/menu-xr-startup.test.js test/menu-hands.test.js test/integration-calibration-app.test.js test/integration-calibration-continue-app.test.js test/integration-preview-held-input.test.js && git diff --check
```

The helper tests use actual GraphicsDevice.prototype.setResolution through NullGraphicsDevice and count native canvas-property assignments: two before the first frame, zero on the repeated manager call. They check changed dimensions, invalid/session-missing data, faithful receiver/context-loss delegation, descriptor restoration, exceptions and newer-owner preservation. Menu-seam tests protect trusted call order, actual-update/postrender matching, fallback request order and cancellation/destruction. These are source sequence/cleanup proofs, not real XR/GPU performance or installed acceptance.

Worker cfc64ddd implemented the helper/tests and reviewed pinned API/first-render semantics. Review's late-cancel ordering case is fixed/tested. A pre-existing reference-space failure fallback issue is a separate non-blocking follow-up: PC ends a created session asynchronously before clearing its manager, so immediate local fallback can reject as already started. It was not the physical trace failure and is not expanded into this GPU patch.

## Next actual check
Parent integrates navigation/content/GPU changes first, then tests the actual build on approved Spark. Verify genuine size/first-render order and shader/resource coverage; Spark/IWER is not physical timing proof. Retake physical Quest entry and compare first XR task, resize/program/layout/format costs. No152ms or26ms improvement, installed pass, screenshot/golden acceptance or new publication is claimed here.
