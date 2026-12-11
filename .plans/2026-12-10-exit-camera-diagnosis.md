# Gameplay Exit camera diagnosis

Approved slice: aerobeat-web-assembly-u6gdb; parent owns claim and integration. No build, browser, generated assets, commit or publication in the original coder lane.

**Parent current result — Dec10 21:04:** the host repair is locally verified on isolated supplier26b / CHr/c461. Actual112 passed154/0 at desktop+phone, including all189 delivered modal frames across Pause/Between, unchanged camera/FOV/rig/world, exact Cancel restoration and truthful partial Results. Original native text gates remain. Parent inspected actual before/modal images. Home105 also passed17/0. Source/generated client/tests/docs are committed and pushed as consumer `ce0a5d0a`. No34/XR/Quest/public/golden acceptance is claimed. Separate34 intake follows; the observed mobile Pause availability issue is independently filed as `aerobeat-web-assembly-2ydvk` for C4 triage.

## Observed failure / expectation
Derrick reports Home-v2 Exit confirmation fills the view and camera zooms/jumps on open/close. This lane has source evidence only; parent must reproduce on unchanged consumer304e4f86 / supplier26b166c2 / index-DSM6ruac.js before rebuilding. Expected: a modal above the existing paused workout view, unchanged FOV/camera/ancestor rig; Cancel restores the identical paused view; Exit still ends the partial workout at Results.

## Causal execution path
Native hud-pause → pause → pause-exit → gameplay.js exitConfirm → nav.go('confirm'). main.js nav.go removes every adopted screen and kit.clear() retires the existing UI. buildConfirm mounts the shared bounded Workout confirmation (800px maximum), not a fullscreen presenter. framing-fit.js measure then includes that small confirmation as the new active panel set; only 'play' bypasses panel-fit measurement. Each update eases the FOV toward this smaller set. Cancel rebuilds Pause and eases out again. Confirm ends the run through finish(nav,true) → Results and inherits the intermediate modal FOV before normal Results fit.

## Root cause / alternatives
The host treats a gameplay modal as a replacement route and as framing content. The bounded shared presenter's geometry contradicts a supplier fullscreen defect. No explicit camera position/rotation writer occurs on these Exit callbacks; the apparent positional jump may be projection/FOV rather than rig mutation. attachHomeV2 resets pose only when leaving its narrow-framed route set; Pause and Confirm are both outside it. Actual local/world/ancestor readings are required to disambiguate. No prior repair was attempted in this lane.

## Minimal reproduction / distinguishing verification
Through native Start → HUD Pause → Exit: sample FOV, camera local/world matrices and every ancestor, world root identity/enablement and live Pause part identities before and on delivered frames through modal open/Cancel. Repeat Exit → Confirm: require Results, quit=true, playing=false and the same world root (normal Results hides it). Capture before/modal/Cancel/Results. A bounded modal plus changed FOV on baseline identifies host fitting rather than shared geometry as the cause. No model injection or forced callback acceptance.

## Recommended bounded repair
Opt only native Home-v2 gameplay Exit into a retained host modal. Keep the existing Pause/Between body and handles alive but inert; remove only modal ownership on Cancel, without rebuilding the background. Freeze flat-fit updates/snap while that modal is open. Confirm discards modal/background ownership through ordinary Results routing and normal Results framing. Other generic confirmation, safety and auth flows remain unchanged. Use the existing kit overlay material policy for modal parts; no shared source edits.

## Debugging record
Problem: gameplay Exit changes view.
Observed symptom: reported fullscreen confirmation and zoom/jump.
Root cause: replacement-route cleanup plus small-card FOV fitting.
Evidence: main.js nav.go; gameplay.js exitConfirm/buildConfirm/finish; framing-fit.js measure/tick.
Failed approaches: none in this lane.
Corrective action: retained, inert-background gameplay Exit overlay; suspend modal fit.
Verification test: existing native Exit journey plus tools/exit-camera-checks.mjs, parent-wired into e2e.mjs.
Remaining uncertainty: actual baseline/fixed browser frames and rig observations are parent-owned and not run here.

## Coder handoff / exact smallest parent check
Source patch ready, not built or browser-verified. Modified only host main.js, gameplay.js and framing-fit.js; new existing-runner helper tools/exit-camera-checks.mjs. The supplied shared presenter stays unchanged. Four `node --check` commands and scoped `git diff --check` pass (exit0). No generated assets, e2e.mjs, commit, push, Bead ownership or closure changed by this lane. Concurrent parent/sibling edits to the parent plan, build.mjs and e2e.mjs are outside this patch; pre-existing `:memory:.ses` is untouched.

Parent wiring (not applied by coder): add `import { checkExitCamera } from './exit-camera-checks.mjs';` to the existing e2e imports. In checkGameplayV2's native Resume → HUD Pause → Exit block, keep `pause-resume` and `hud-pause`; replace only the four original Exit/Cancel/Exit/Yes `step` calls (original lines4114–4117) with:

```js
await checkExitCamera({ page, ok, change: click, settle, shotsOut, from: 'pause', exit: 'pause-exit', label: 'pause' });
```

Likewise replace the existing Between error Exit/Cancel/Exit/Yes quartet (original4165–4168, after `demoAction('between-error')`) with:

```js
await checkExitCamera({ page, ok, change: click, settle, shotsOut, from: 'between', exit: 'between-exit', label: 'between-error' });
```

Use `change: click` deliberately: the existing physical-input click helper targets native controls; do not use `__ml.select`, model writes or forced callbacks. Existing surrounding native setup and Results/Play-again assertions remain. If selecting only this regression, expose the already-existing checkGameplayV2 in the same lexical Home-v2 suite, not a new runner. Run flat1600×1000 first, then the same native Pause Exit at phone390×844; existing stationary IWER can reuse this helper without new fixture state. Its JSON records delivered-frame FOV and every local/world camera+ancestor matrix, world identity/state and run/background identity. It captures before/modal/Cancel/Results screenshots. Actual QA must inspect modal over current gameplay, not simply count image files.

Order: (1) parent runs this unchanged helper against frozen DSM6ruac bytes before any build, retaining expected modal-FOV/background failures and real captures; (2) build the patch normally against isolated supplier26b, never pending34; (3) repeat identical controls/helper and inspect captures. Confirm goes to partial Results and normal Results framing may change FOV; every modal frame and camera/rig transform must remain unchanged. No FOV excursion inherited from modal is permitted. These are proposed executable checks, not claimed passes.

## Parent actual results — Dec10 20:43
- Baseline85 ran before any rebuild on unchanged DSM/49eff797:112PASS/28FAIL. Desktop Pause FOV changed40.8814044669→22.4395225169, confirming projection zoom. The original background was disposed. Camera/ancestor pose checks did not find a transform mutation. Raw baseline and actual before/modal/Cancel/Results captures are retained under `.review/exit-camera-20261210/baseline`.
- Normal host build against isolated supplier26b produced `index-CHr5eCWG.js`, SHA256 `c4612c6e64fb540e9ea9be013542ca41fd11257b200c38f04091546501ecf65e`. Separate34 was not consumed. Parent wired the same helper into the original Pause/Between quartets and the bounded `--exit-camera-only` selector.
- Actual fixed94 and fixed2/99 each140PASS/14FAIL. ALL desktop Pause/Between and phone Between Exit camera/FOV/rig/world/background/Cancel/partial-Results assertions pass. Inspected phone Between modal is legible over the retained scene. All14 failures cascade from phone HUD Pause entry, before Exit opens. This is partial local-built proof, not overall acceptance.
- Initial phone setup was corrected to click the existing Playlist tab/reveal the actual CTA, and to rebase bar identity only at explicit viewport resize, as existing profile tests already do. No Exit invariant was removed.

## Additional phone HUD failure — diagnosis open
### Exact failure / expectation
Fixed94 and99 log109: `click hud-pause: not on screen {show:0,want:1,disabled:false,partDisabled:false,enabled:false,x:800,y:841.3,w:520,h:88,live:true,scrollBusy:false}`. Expected: an actually rendered/enabled native Pause target can be physically clicked before the Exit regression begins. A later actual screenshot shows the HUD button painted; permanent absence is contradicted.
### Execution path / leading hypothesis
Native Home card→Preview Playlist tab→Workout starts `play`. Host `buildPlayingV2` mounts supplier `createPlayingScreen`; gameplay tick updates its model. Supplier `playing.js` computes `geometry.shape`, including camera-ray-dependent scoreDepth/feedbackDepth, and can install a replacement body when shape changes. The runner observes the live target ready, then its original click helper waits400ms and samples the native projected hit rectangle. At that sample the live part is show0/root-disabled. Replacement/reveal during that interval is plausible, not yet proven.
### Alternatives and previous failed approach
A simple initial reveal delay was the first hypothesis. The added read-only native-ready wait succeeds, but the same14-failure chain returns in99; do not add blind sleeps. Bad projected coordinates are less likely because no rectangle exists before clicking. A continuously changing geometry key, score wrapping, or another rebuild cause remains possible. No gameplay Escape binding has been established; only Demo-panel Escape is found. Do not invent a shortcut or force a pause callback.
### Unknowns / minimal reproduction / proposed verification
Reproduce the phone native Start→HUD Pause path at390×844 on CHr. Record delivered-frame live part/root identities, show/enabled flags, FOV, layout and score geometry before/after the ready observation and normal mouse attempt. This distinguishes body replacement from a simple reveal and a pointer mapping failure. Coder068 owns this bounded diagnosis; parent owns e2e.mjs. No source fix is recommended until that causal record exists. No new product source or supplier change is authorized by this diagnosis alone.
### Debugging record
Problem: phone Pause entry blocks one Exit regression.
Observed symptom: target ready observation succeeds, later native hit sample sees show0/root disabled.
Root cause: unknown; shape-driven body replacement is the leading hypothesis.
Evidence: fixed94/fixed2 logs109 and later native phone screenshot; supplier playing geometry/install/update.
Failed approaches: initial native-ready wait, not repeated.
Corrective action: observe identities/geometry; no speculative product patch or callback bypass.
Verification test: one bounded native phone HUD diagnostic, then the existing affected Exit check.
Related components: host gameplay tick/click helper; shared Playing geometry/reveal.
Remaining uncertainty: exact replacement trigger and whether pointer failure is a product or runner race.

## Independent Home runner tail failure
Home98 passed every moving-paint, partial/public-busy target and unchanged mask assertion on the retained post-chevron state. C4-approved outward sampling gives left255→1/right255→0 across all40samples, with exact geometry in the raw result. Its new final screenshot then threw `ReferenceError: resolve is not defined` because e2e imports `join`, not `resolve`. This is an established runner-path-name error, not a product/mask defect. Use the already imported `join`, keep all assertions/samples/state, and require one clean bounded exit plus the actual retained-state screenshot before promoting Home. Raw72/82/98 remain retained. Actual105 subsequently completed17PASS/0FAIL exit0; parent inspected the retained-state screenshot.

## Phone HUD actual108 — causal diagnosis confirmed
One bounded SparkD trace, owned/collected by coder068, completed exit0 with no page errors. Parent read its native log. Evidence: `/home/derrick/.dsh/projects/aerobeat/.review/exit-camera-20261210/phone-hud-diag068` (raw log, delivered-frame JSON, native pointer timestamps and screenshots; no product source edit).

- First ready: frame12, shownScore480, Pause#179/root5/show1/enabled, score plate height250/y146/depth19.8928214664. At frame24 shownScore1200, score plate becomes#180/height374.4/y208.2/depth19.9124004358; Pause becomes#184/root11/show0/want1/disabledfalse/rootdisabled/revealDelay.3467. Viewport/profile/layout and FOV103.1373642103 remain unchanged.
- Cause: mobile score text wraps in280designpx. Extra score line changes score height/y/depth in the strict Playing shape. update→install rebuilds the entire body and replays reveal, including unrelated Pause. The root replacement and score-height delta were actually observed. This explains how an instantaneous ready observation can be invalidated during the generic click helper's additional400ms settle. The diagnostic did not claim to reproduce run99's exact failing millisecond.
- Correction to the earlier hypothesis: runtime rayAt uses constant design TAN/cached rotation, not current camera FOV. The actual replacement occurred at unchanged FOV/layout. Do not round depths, freeze the camera/clock, invent Escape or patch host fitting.
- Distinguishing physical verification: a fresh current native Pause rectangle followed immediately by actual mouse click, without a second settle, reached route Pause; one attempt, no callback/nav/score/clock writes. This is input-boundary evidence, not a pass of the Exit suite.
- Minimal runner repair: keep generic click unchanged. In the focused live-HUD dependency, obtain the CURRENT finite projected rectangle only when the current native target is fully visible/enabled, then immediately physical mouse-click and assert Pause. Run the unchanged Exit invariant helper afterward on the same CHr client. This removes the fixture's time-of-check/time-of-use gap, not an Exit assertion. A supplier improvement to preserve unrelated Pause roots across score wrapping is a separate follow-up, not required host code.

Debugging record: Problem=live phone HUD Pause precondition; observed=ready→different root/show0; root cause=score-wrap geometry triggers whole-body replacement/reveal; evidence=actual108 frame12/24 plus supplier playing geometry/install; failed approach=extra ready wait before generic400ms gap; corrective action=fresh native projected physical click with no intervening settle; verification=repeat only --exit-camera-only on unchanged CHr; verification completed=final112154/0 with all original native text and Exit gates,189 invariant modal frames; remaining uncertainty=supplier follow-up disposition only. Separate consumer Bead `aerobeat-web-assembly-2ydvk` records the observed score-wrap/Pause availability issue; it does not block the verified host Exit correction.
