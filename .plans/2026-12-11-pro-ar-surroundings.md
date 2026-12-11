# Pro AR Show Surroundings

Date:2026-12-11. Status:IN PROGRESS — approved resume of xp5kw, not a release.
Owner:C19/session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc. Coordinator:C4/session-43415b9f-d800-4133-977e-393b093a76a8.
Bead:aerobeat-web-assembly-xp5kw. C4 relays Derrick's08:46 “yes absolutely” approval.

## Current decision and next product check

**C4's11:27 decision: KEEP HOLDING.** Derrick's physical Quest check of release candidate2 found two highest-priority failures: VR input soft-lock and audio lead pause.467 is repairing them in the same shared files. AR intake opens only AFTER both repairs pass on real Quest AND C4 explicitly tells C19 it is open. This supersedes the earlier publication-only condition and target times. Do not request an early467 slot, apply shared patches, or start an AR build/device journey while held. The isolated source/three proposals are already pushed; recheck them against the then-current tip only after handoff.92's final public utility-only update API/pin is separately pending.

Quest3's ec4 lane records C4's10:33 human stop and release for Derrick. Do not issue device/CDP/navigation/retry/reclaim/restoration commands there without explicit C4 authorization. C19 has no hardware window. The earlier10:08 request to commit the coherent native/defaultVR baseline was completed; it did not authorize shared AR wiring or acceptance.

Build the Pro-only top-nav Show Surroundings control using the existing shared UI icon/control. On Quest, a real immersive-ar session shows the room instead of the theme in menus. Gameplay shows a large, world-anchored, feathered circular theme window around the lane, with the room outside. Reuse the existing renderer AR/session/aperture implementation and recover paused host work; do not build a second rendering system.

Next acceptance check: after a real local build, enter AR through the actual native top-nav control, navigate a menu, enter real gameplay and return. Capture real Quest video of menus and gameplay. Source/IWER results are useful but are not this assignment's physical-device acceptance.

60uom collision feedback remains HELD. No gameplay judging/height/tier changes, public rollout, paid action, new art generation or unrelated producer unfreeze is authorized by this assignment.

## Ownership and dependencies

- C19 owns isolated AR runtime helpers/tests and the recovered AR seam. Agree shared Root edits directly with467 before modifying its files.
-467 owns current menu-integration app.js/shared-screens migration, Root supplier intake and build serialization. Protect its dirty README, app/settings/round5/account and plan work.
-92 owns shared UI. Normal top-nav controls use the existing public bars and supplied SVG. Pause/Between needs92's approved utility-only extraction after A2 alongside/after B; do not hand-draw or fork a Root control.
- C4 supplies the quest2-chip window/claim when the candidate is ready. No device or Pico browser use before an explicit window; use quest-device under the assigned claim.
- Audit evidence goes to Lead839/session-839aed8b-fb9f-48e7-9ac7-c2583ba3e7c4.

## Existing source and approved design

1. Renderer `.plans/2026-12-08-quest-ar-passthrough.md` and `docs/decisions/quest-ar-passthrough.md` document the completed native AR session/aperture seam. Package IWER evidence exists; it is not current assembled-host or physical proof. Confirm current public APIs before reuse.
2. AR means genuine immersive-ar with alpha-blend, transparent clears and actual permission/support truth. Never label VR or a webcam image as passthrough. On denial/unsupported AR, retain honest state and offer explicit VR fallback; no silent session-mode substitution.
3. Menus hide the complete theme world, not UI/hands. Gameplay masks all environment draws, then clears theme depth before foreground gameplay/UI/hands. Reuse the native feathered lane-facing circular window, not a ground disk or full-size offscreen compositor. Preserve the same application/world ownership; no independent scene/app or second XR session at the same time.
4. Preserve the known PlayCanvas first-real-view startup guard and restore saved rendering/camera state on first views, error, cancel and end. Do not patch the engine or ignore GL warnings. Session-mode changes require genuine supported activation/lifecycle handling; restore ordinary VR/theme state on exit.
5. Pro availability follows the actual current entitlement source, not a test-only account. Guests/free see the existing locked crown and Upgrade route; they cannot enter AR. Active state reflects the actual successful mode, not an optimistic click. Downgrade/sign-out/teardown must clear protected active state.
6. Shared UI source already includes `aerobeat-web-ui/assets/show-surroundings-icon.svg`, SHA25605979aeebd6fab086d7e08ab04fe1fc1da0fd7362975525e1eba9bf0eaa90f26. Reuse glyph `show-surroundings`/SHOW_SURROUNDINGS_ICON_SVG/drawShowSurroundingsIcon and existing top-nav utilities `{id,icon,onSelect,selected,locked,tip}` with bars.update patches. Exact public API remains92-owned; hover text is “Show Surroundings”. No substitute artwork.

ui_fidelity: no approved AR screenshot/mockup is supplied. The supplied SVG and existing shared-kit geometry remain design truth for the control. Real screenshots/video support functional and visual review; do not invent a golden or claim pixel parity to the analogy in the brief.

## Execution slices

1. DONE — recovered prior xp5kw host work, current renderer/UI APIs and the actual paid/admin entitlement policy; claimed the Bead and agreed ownership with467.
2. ACTIVE — implement the smallest host helper/control wiring using the existing native APIs. Add focused lifecycle/entitlement/mode tests. Isolate shared-file handoff rather than overwrite the migration. Keep normal VR and webcam behavior unchanged.
3. Build the real normal host through467's approved supplier intake. Run relevant existing session/layer/top-nav/entitlement tests and one affected-build journey early. Do not add another proof framework or fabricate entitlement/session evidence.
4. Request C4's Quest window when ready. On the assigned real Quest, capture menus and gameplay video; inspect actual passthrough/compositor alpha, lane-window feathering/anchoring during head motion, foreground/controller visibility, permission/failure/re-entry and VR restoration. Record actual device/build and performance limits. Release the claim when finished.
5. Use fresh reviewer subagents to review the actual video/captures/build against this brief, fix their in-scope change feedback and rerun affected checks. Repeat fresh review until no change feedback remains, as explicitly required by Derrick/C4. Do not substitute source-only review or endless speculative redesign. Preserve concrete review results and residual limitations.
6. Update affected API/README documentation, commit/push only owned files, deliver exact candidate pins and Quest/reviewer evidence to839 and C4. No publication is included. Close xp5kw only after the required physical evidence and clean fresh review exist.

## Live acceptance

Owner:C19/session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc; Bead xp5kw. Required keys: ar-pro-topnav, ar-menu-passthrough, ar-theme-aperture, ar-mode-lifecycle, ar-quest-video-review. Reuse existing AR rows where their expected scope already covers this host integration; do not duplicate an accepted package check or relabel it installed. Preserve all historical and held60uom rows. Every new/expanded host/device row starts pending; no current feature acceptance is claimed.

Local-built checks establish the actual Pro/free action route, native session lifecycle and normal host layer wiring. Installed evidence must include the required real Quest menus/gameplay video, correct icon/active/locked states and fresh reviewers with no change feedback. Package tests, mocked actuators and screenshots alone cannot prove room passthrough or physical comfort.

## Resume facts

- C4 supplied the exact existing icon/API at08:54; no icon dependency remains. Quest window is requested when ready, not occupied during coding.
- Root source currently has another lane's dirty app.js/settings/README/round5 changes. File ownership is being agreed with467; none has been overwritten.
- Active-agent memory search failed on a read-only audit path. Use repo plans, source and Beads as truth; no platform repair is in scope.
- Recovery found scoped stash e19a191b07c66d51f6ae1e46d4e3a7579133c8a3; its third parent cbd5f85ed5afb1524c2b9f4dca91032bf6c1e967 holds the eight isolated helpers/tests, now recovered without restoring shared files. Source base is the current menu-integration branch, not the Dec8 build. Read-only recovery child c16bc52c-5696-4801-90d8-cbbd08989c68 completed; the same verified child now owns the bounded native XR merge/tests.467 explicitly grants xr.js/xr-startup.js and new isolated helpers/tests; app.js/index.js/runtime.js remain proposed hunks only.
- C4 confirmed at09:10 that Pro means paid OR admin through the existing isPremium predicate fed actual auth state.athleteTier. No new entitlement service or forceTier.
- Initial recovered-helper source run:32/54 PASS,22 FAIL. All14 controller and14 startup-guard checks pass; four real-engine environment checks pass. Twenty-one stale presenter tests fail before reaching AR because the current public-screen migration needs kit.metrics/layout and an authoritative PreviewModel. One environment source assertion fails because the shared runtime binding has intentionally not yet been applied. No actual build/browser/device acceptance is claimed. Do not keep the old custom header/Pause drawing: reuse public buildHomeV2Bars descriptor/update instead.

### Recovery diagnosis before UI edits

Observed failure: old presenter fixtures throw `Cannot read properties of undefined (reading 'id')` and `Preview requires the authoritative public PreviewModel from Root.` Their stack starts in current shared screen creation, before any AR control is created. Expected behavior is a real current public screen plus the existing native utility, not a restored old presenter. The old test imports all ten legacy Root presenter adapters, gives them a bare kit without current metrics/layout and no public PreviewModel, then expects stashed AR wiring which is absent from those current files. This causal mismatch explains the21 failures; it is not evidence of a compositor or entitlement defect. The separate runtime regex failure is an explicit pending integration dependency, not a renderer failure. No fixes have yet been attempted. Alternatives such as missing SVG or wrong AR shader cannot cause a synchronous missing-model/metrics error before control construction. Minimal reproduction is the recovered integration-surroundings-v2 test against the current migration. Verification: exercise the isolated helper against the current public bars API, then rerun current adapter tests after Parent binds it; retain all real host/device acceptance pending. Recommended smallest change is a descriptor/update adapter with no duplicated header/body/Pause rendering, and current fixtures using the existing kit/profile model. Old presenter/body geometry must not be restored. Unknown: actual normal host behavior and Quest compositor remain untested.

Problem: paused AR UI tests predate the public-screen migration. Observed symptom:21 constructor failures plus one intentionally missing runtime binding. Root cause: stale kit/view fixtures and unapplied old presenter wiring. Evidence: recovered32/54 run and current home-v2/settings-v2/preview adapters. Failed approaches:none. Corrective action:reuse current public bars APIs and hand current bindings to467, not whole stash restore. Verification:focused source checks then actual assembled host and required Quest video. Remaining uncertainty:integration and physical acceptance.

## Dec11 09:33 source handoff — ready for467's shared-file intake

The native XR worker completed. Combined native XR/controller/public-utility/host-binding source run passes85/85. Native lane-math checks pass4/4; real-engine environment helper checks pass5/5. The full environment file still includes one deliberately failing runtime-binding assertion until467 applies the integration below. These are source checks, not an assembled AR build or physical acceptance. Tracker revision872011 has50 required historical/current rows; new AR host/device rows remain pending. Preserve the existing renderer AR rows.

Changed native API: `m.xr.enter(mode='vr')`, `m.xr.isAvailable(mode='vr')`, `arAvailable`, validated `mode` and `starting`. Actual AR must be immersive-ar with alpha-blend. Current flat prewarm and two matching XR-update/postrender readiness are preserved. The guard is now internal to native enter, after the legitimate flat render and before request; do not add a second guard. Same-mode pending calls share the promise; a different active/pending mode rejects. End first and require another actual action. The worker changed xr.js, its focused test and the recovered guard/test only; xr-startup.js is unchanged.

C19's new isolated bindings:
- `bindHostedSurroundings` in src/integration/hosted-surroundings.js owns the public aperture, controller, explicit existing VR-button fallback and render hook. Supply actual live `entitled`, `isInGame`, `isPlaying` and `changed` callbacks. It keeps AR menus transparent until an actual native lane frame exists, never exposes a whole-theme startup frame, and ends protected AR on live entitlement loss without automatically requesting VR. Menu teardown restores the environment and unregisters only its own listeners.
- src/integration/surroundings-v2.js is now a host descriptor/update adapter only. `surroundingsUtilities(getView, actions)` supplies the existing public utility descriptor. `syncSurroundingsUtility(bars, menu, view, actions)` patches selected/locked through bars.update and disables busy/unavailable/missing actions. A locked control is NOT disabled: the shared kit must route it to existing Upgrade. There is no restored custom header, footer, Pause drawing or hand-drawn glyph. The obsolete uncommitted presenter fixture tests were replaced with focused tests of this actual adapter; complete current-screen/browser coverage remains required after intake.
- src/menu/ar-environment.js now exposes `scope(baseContext)`, retaining the current theme-world allocation owner while routing only environment entities/draws. Never scope wrist/target builders as environment.
- src/ar-theme-window.js exports `arThemeWindowForLane({pc,worldTransform,lane})`. IMPORTANT09:45 correction: actual renderer.gameplayRoot ALREADY includes the native authored yaw around the body pivot. The earlier claim that the stashed vectors ignored turns was WRONG. The helper must consume the full actual gameplayRoot matrix without applying lane.yawDegrees again. Initial source tests supplied a baseline rig matrix, hiding this proposed double-yaw defect. Corrected tests now supply a native turned-root matrix; the smallest fix removes the extra quaternion, preserving the original correct native-matrix approach. This is unshipped source, not an installed failure. Evidence: renderer-facade.js249–261 getter/applyGameplayLaneFrame; native turns occur in the gameplay child, not the world root. Expected center/right follow this child matrix exactly once; no camera/head dependency. Alternatives such as a missing authored pivot do not explain the deterministic90° extra turn. Verification uses actual PC matrices for the native pivoted turn plus a scaled/yawed parent. Initial recovered radius2.5m/feather0.5m/3m distance remain candidate tuning, subject to actual Quest review, not newly approved dimensions.

### Exact shared-file merge recipe (467-owned; C19 has not applied it)

**runtime.js:** current source is newer than the stash and already uses createThemeWorld/fadeTheme. A blind old-patch apply check fails at the import and native lane hunk. Do not restore the old file or replace world.context with bare ctx.
1. Import createArEnvironment and create one after the existing Sky layer is inserted, with `{pc,app,camera:cam,skyLayer}`.
2. Next to `let world = createThemeWorld(pc, ctx)`, add `let environmentContext = arEnvironment.scope(world.context)`.
3. Pass environmentContext to theme.load, theme.environment.build/update, theme.update, including initial/global updates. Preserve world.context for theme.wrist.build/update and sky entity/resource ownership; target builders remain ctx. This is the current-source rebase of the old scoped environment idea.
4. After BOTH current theme-switch assignments of a new createThemeWorld result (next theme and rollback), recreate environmentContext from the new world.context. Preserve all current fade, prewarm and disposal behavior.
5. Expose arEnvironment in the menu return and destroy it during teardown, before app.destroy. Keep all normal foreground layers unchanged. AR's transparent clear is owned by this helper and restored on end.

**index.js:** recover the immutable stash's beginHostedXrSwitch/resumeHostedXrSwitch methods and its hostedXrSwitchPending reset/end-retention guards; preserve the current unrelated SDK knee mapping and all audio/difficulty changes. Add the isolated geometry import and this method instead of its old vector calculation:
```js
getHostedArThemeWindow() {
  const renderer = this.graph?.renderer;
  if (!this.hostedVr || !this.xrPresentation || !renderer) return null;
  return arThemeWindowForLane({ pc: renderer.playcanvas,
    worldTransform: renderer.gameplayRoot.getWorldTransform(), lane: this.hostedArLaneFrame });
}
```
Pass actual host mode to renderer.startXrPresentation:
```js
mode: this.hostedVr?.app?.xr?.type === 'immersive-ar' ? 'ar' : 'vr',
```
At the CURRENT return immediately below kneeEnabled, preserving the new native knee sequence map:
```js
const gameplayLaneFrame = this.xrPresentation ? authoredXrLaneState(this.xrPresentation.calibration,
  authored ? authoredTransitionStateAt(authored.timeline, nowMs).headingDegrees : 0).lane : null;
this.hostedArLaneFrame = gameplayLaneFrame;
// replace the existing inline gameplayLaneFrame return field only:
...(authored && gameplayLaneFrame ? { gameplayLaneFrame } : {}),
```

**app.js:** import bindHostedSurroundings, keep one current owner, and bind it to the existing mountVrButton return after menu creation. Use existing paidWorkoutAccess (paid OR admin from state.athleteTier), actual state.mode and actual playing phase/session; exclude calibration/countdown/Pause/Between/results. In changed(view), patch the actual gameplay view/round5Host if active, otherwise refreshRound5, and announce only a changed nonempty status. Add a current surroundings snapshot to primary/menu-identity/gameplay views and wire the protected surroundings action. Keep existing Upgrade routing. Clear only this owner's reference on its menu teardown. Do not add renderer imports/extra guards or second controllers to app.js.

**Current host chrome adapters:** in withPrimaryChrome/home-v2 and utilityScreen/settings-v2, append surroundingsUtilities to the existing utilities, keep a live view reference and call syncSurroundingsUtility on initial/update snapshots. Rebuild native bars through the existing lifecycle ONLY when availability changes their topology; retain targets for active/locked/busy changes. Include availability in any existing bar-frame signature. Do not restore the stale old presenters or change public screen bodies. Current Pause/Between bodies have no shared top-nav option.92 verified this is a real public API gap: header() unavoidably adds account/background. At09:40 C4 APPROVED92's bounded extraction of the existing native utility loop as headerUtilities after urgent A2, alongside or after B. Continue normal menus now; add Pause/Between when that producer pin lands. Do not revive the old custom Pause control.

### Checks, gaps and next executable step

- Full core command: `node --test test/menu-xr.test.js test/menu-xr-startup.test.js test/xr-startup-guard.test.js test/integration-surroundings-controller.test.js test/integration-surroundings-v2.test.js test/integration-hosted-surroundings.test.js` →85/85 PASS. Live-auth binding refinement reran its7/7 checks. `node --test test/ar-theme-window.test.js` →4/4 PASS.
- Environment helper runs with a positive test-name selector excluding the unimplemented runtime-binding assertion →5/5 PASS. The initial new disposal fixture failed because its synthetic GPU-free render component has no registered component system; clearing that synthetic component before real Entity.destroy fixed the fixture. No product change was made for this fixture error. The old runtime assertion's wrist expectation now matches current world.context, not the obsolete ctx, preserving both foreground role and current allocation ownership.
-10:10 requested source baseline is COMMITTED/PUSHED as56003eacbb922203708195da342465ae92d1ef57:14 explicit C19 XR/isolated helper/test files only. Fresh combined93/93 source checks and GLOBAL check:jsdoc PASS after fixing the journey module/test's missing@ts-check. Sourcepublic defaultVR/no-argument entry, existing VR floor fallback, prewarm, cancellation/resolution and two-real-update/render gate are covered. Untracked ar-environment.js and its full binding test remain OUT of urgentRC until native runtime integration; no gate was removed or weakened. Shared app/index/runtime/mainE2E remain untouched by C19; protected foreign dirty work remains.
-09:47 native-matrix regression: the corrected actual turned-root tests failed2/4 against the proposed duplicate quaternion (center0,1.4,4.5 instead of3,1.4,1.5); removing that extra yaw now passes4/4, with syntax/whitespace checks. Caller stays renderer.gameplayRoot.getWorldTransform. Current PlayCanvas webgl-xr-bridge.js54–60 explicitly creates XRWebGLLayer with alpha:true, so do not change flat canvas alpha:false merely to support AR.
-09:58 child c16 COMPLETED the bounded actual-journey test slice: scripts/surroundings-journey.mjs plus test/surroundings-journey.test.js. Parent read both and independently repeats4/4 source checks plus syntax PASS. It reuses current workout-entitlements/native input/capture infrastructure; main runner hooks are proposed to467 only and NOT APPLIED. No new runner/framework, browser, server, accounts, forceTier or device use occurred. Existing main E2E script remained read-only. Its earlier native XR implementation result was already collected and parent-verified. There are now no active ordinary workers or Bash jobs. Current09:59 grep confirms runtime/app/index contain NONE of the AR bindings yet; actual candidate remains unavailable, not a feature pass.
- Next:467 applies the bounded shared-file recipe, then rerun the FULL environment test and the real normal build/journey. C19 collects the existing-runner test hook, continues actual AR browser/Quest video and fresh-review acceptance, and adds Pause/Between only when92's C4-approved producer pin lands. No completion or publication claim.

## Existing-runner intake hooks (C19 source-ready09:58;467 applies)

1. Import surroundingsJourneyConfig/createSurroundingsJourney from `./surroundings-journey.mjs` in scripts/e2e-integration.mjs. After workoutAccount config, derive `const surroundings = surroundingsJourneyConfig(flag,{journeys,account:workoutAccount,mode:round5Mode})`.
2. Install the EXISTING captureVrSmokeFrame init hook for `vrSmoke || surroundings`. Retain actual installed IWER profile/session recorder unchanged; unsupported alpha AR must fail, not mutate capabilities or relabel VR.
3. Existing select signature already supports an observed XR-ending hold via widthExit. Widen only its current allowed-condition to permit `(surroundings && key === 'v2-utility-surroundings')` in addition to its existing width-world mode utility. Retain !allowDisabled, genuine hovered/pressed/full-hold observation, ends+1, unchanged request list and Home postcondition. Supply `selectXrEnd: key => select(key,false,null,true)`; do not introduce direct onSelect calls or private mode setters.
4. At workoutOnly's real Home AFTER actual server-tier verification, construct `arJourney=createSurroundingsJourney({J,expected,target,select,selectXrEnd,until,route,sameWorld,record:s=>probes.push(s),capture:surroundingsCapture})` and call home(). Paid/admin then continues the ordinary workout in genuine AR; guest/free stays in VR after an actual locked→Upgrade check. The module uses a fresh trusted mouse click after native VR ends, never a chained request or static captured vrMode.
5. surroundingsCapture reuses snapshot(label), the existing postrender captureVrSmokeFrame and existing outDir/prefix/files. Save its ACTUAL canvasPng and leftEyePng with existing writeFileSync/Buffer handling. DOM-only J.shot is not an XR image. The module also records sanitized alpha counts, explicitly not aperture-shape/stereo/physical proof.
6. Call playing() at actual native playing, paused() after existing B Pause, and restoreVr() after ordinary pause-exit→Results→results-home. Always dispose() in existing finally. Actual public Pause keys are pause-exit, pause-resume, pause-next; no stale pause-quit/pause-exitvr assumptions.
7. REQUIRED Between coverage still needs a genuine queued next song: in selected paid surroundings flow use ordinary enabled pause-next→real between→between()→next native playing→playing(), then exit normally. Current generic legacy --round5-between assumes a nonexistent between-pause target: do not copy that. Phase is rechecked after capture; a transient Between missed by capture is a concrete gap, not PASS. Do not add a private clock/route/readiness injection to keep it visible.
8. Candidate command (NOT RUN): existing parent-owned CDP and cleared real-actor token environment, then `node scripts/e2e-integration.mjs --journey=workout-entitlements --workout-account=paid --workout-account-cleared --round5-mode=vr --surroundings <actual-built-candidate>`. Repeat guest/free/admin-on separately with existing cleared actors and approved warm server packages. No fresh cold-job submission, deleted-fixture reuse, account provisioning, credential logging or public publication is authorized by this test module.

##10:32 held source proposals ready; next actual check

C4 holds shared intake until467's urgent zero-prep RC is published. Do not ask for the slot again before then. All three exact patches are ready in `.plans/patches/`:
- `2026-12-11-pro-ar-native.patch`: runtime/index only; worker checked base b7b2638e and Parent independently repeats nonmutating index/worktree applicability PASS.
- `2026-12-11-pro-ar-app-chrome.patch`: app/Home/Settings only; checked base67879b7e, both applicability checks and proposed syntax3/3 PASS. Existing auth-driven full-screen replacement is preserved; only state-only surroundings bars updates retain targets. Pause/Between still needs the approved producer pin.
- `2026-12-11-pro-ar-journey.patch`: existing runner only; checked current eecf622c worktree/index applicability and in-memory proposed syntax PASS. Uses real native Next for required Between, postrender XR captures, separate trusted entry actions and ordinary Results/Home/VR restoration. Genuine queued warm songs and capture timing must be verified in the actual run; no injected readiness/countdown/route.

These files are proposals, NOT applied product code. No build/browser/server/device was started. Both implementation workers completed and no Bash jobs remain. On actual intake, recheck patches against467's then-current tip, apply only under its handoff, rerun full environment-binding/affected tests, then the serialized normal build and real journey. Do not treat the target clock time as hold release.

Parent source review also corrected two concrete journey-consumer bugs: applied entitlement now reads the REAL `window.__integration.state.athleteTier` (game.access does not exist), and restoration navigates through the current native `v2-nav-settings` key. Added a focused observer regression; affected journey5/5 plus global JSDoc PASS. Earlier93/93 combined source result remains historical; no combined94 run or real-feature pass is claimed. Candidate URL above is POSITIONAL, as the actual runner parser requires, not an unsupported --url flag.

C4's separate10:27 B2/hhe pin question was answered: producer fix746ecb26adf8006e26d949dcbd5a34347810cbab is published and included in merged normal gameplay44bcfcd7ae7acc78c916820ac1e8498d2a8777e0, already pinned by current Root. No new Root repair/pin was needed.467/C4 must still verify the actual frozen RC supplier and clean-dodge/contact Auto-rating flow. This does not release60uom.
