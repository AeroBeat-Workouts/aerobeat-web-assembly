# Review-only SCRIPTED native XR inputs

Owner: bounded worker for Lead467/C4. Bead: aerobeat-web-assembly-fz8cg.16.
Parent plan: `.plans/2026-12-08-daily-quest-p0.md`.
Status: Parent reports actual live native calibration PASS (19:22), same session preserved. Helper now resolves ready shared-kit parts when legacy targets are empty. Source tests6/6 pass; actual kit hold/UI check remains Parent-owned.

## Scope and result

The separately loaded `scripts/review-native-xr-input.mjs` exports `attachReviewNativeXrInput`.
It has no product imports, default activation, visible UI, SDK edits or pin changes.
Attach requires an existing active session, existing left/right PC wrappers, explicit
`{reviewBuild:true,inputLabel:'SCRIPTED'}`, and a localhost or `/review/` page.
A normal production page is rejected even when explicitly invoked.

Public wrapper grip/hand/gamepad/pose/selecting/squeezing accessors are temporarily
overridden. An occluded native hand is presented to the consumer as a SCRIPTED controller.
On explicit ray/aim, the SAME native input-source object's public `targetRaySpace` is
shadowed with a real native offset reference space, restored exactly on detach.
The native `inputSource` and private source object IDENTITIES, update method, native hand
updates, base reference space, frames, head/camera, app and session are unchanged.
No new input wrapper is added. The target-ray value is SCRIPTED, not hardware tracking.
The helper emits ordinary PC source and manager input events, NOT native session events
or trusted hardware/user activation. It cannot provide browser activation for audio or
permissions. No calibration/readiness/profile result is assigned.

## Attach without reload

Parent can import the module in its Node controller, then evaluate its self-contained
export on the CURRENT page, without serving/rebuilding/reloading any product:

```js
import { attachReviewNativeXrInput } from './scripts/review-native-xr-input.mjs';
await page.evaluate(`window.__scriptedNativeInput = (${attachReviewNativeXrInput.toString()})(window.__integration, {reviewBuild:true,inputLabel:'SCRIPTED'})`);
```

Alternatively load this browser-safe ES module separately from an approved accessible
location and call its export. Merely importing it does nothing.

Exact browser API on `window.__scriptedNativeInput`:

- `tPose({halfSpan:0.75,shoulderDrop:0.22})`: snapshot REAL local head position and place
  two SCRIPTED grips on its local X axis. No viewer pose modification. Native validation
  may fail, especially when the unattended head is too low. It does not follow head motion.
- `pose('left'|'right', {x,y,z}, {x,y,z,w})`: set local-reference input grip pose. Orientation
  defaults to identity. Native consumers still apply their ordinary rig/world transforms.
- `button(hand, 'squeeze'|'select', true|false)`: queue edge for NEXT actual XR update.
  Buttons 1/0 and public squeezing/selecting change together. PC source/manager events
  carry that actual frame and explicit SCRIPTED/isTrusted:false labels. Parent should
  press, let actual native frames/time pass, observe real calibration/UI, then release.
- `await waitFrames(n)`: wait for n ACTUAL XR updates, no new animation loop or timers.
  This does not guarantee a duration; use ordinary elapsed time for timed native holds.
- `snapshot()`: SCRIPTED label, frame count, attachment/session equality and input states.
- `detach()`: release held PC inputs, remove listeners and restore exact original own
  descriptors (or delete shadows to restore prototype accessors). Idempotent. Source
  removal or XR end also detaches. Pending frame waits reject on detach.
- `ray(hand, {x,y,z}, {x,y,z,w})`: native-base-local SCRIPTED input ray via a native
  offset reference space. Identity orientation points along native -Z. Throws explicitly
  if native space APIs or own-property shadowing are unavailable; no fallback forgery.
- `aim('actual-target-name', 'right'|'left')`: real target `.hit.getPosition()` (or
  `exit-vr`) transformed through actual rig inverse; head-relative local input-ray origin.
  Uses `ray` above. Does not move grip pose: keep grips independently measured/current.
  Re-aim after menu movement settles. Press/release through `button` as before.
  When legacy targets are empty, resolves `integration.round5.kit.items` by actual `key`,
  using the existing runner's readiness checks: alive, not removing/hidden, show>=0.99,
  want===1, menu not moving, not disabled, and target.live===true for selectable parts.
  The target is the actual native part.root.getPosition(), never a copied UI fixture.

Example calibration attempt (NOT a forced result):

```js
await page.evaluate(() => {
  const h = window.__scriptedNativeInput;
  h.tPose(); h.button('left','squeeze',true); h.button('right','squeeze',true);
});
// Parent observes real game.getBodyCalibrationSnapshot(), native clock and frames.
// Release both via button(...,false) and allow a real native update before detach.
```

## Native menu ray contract and limits

The first revision reported that public PC ray overrides cannot reach the menu.
That remains true: `src/menu/xr.js:158–165` directly calls native
`frame.getPose(s.inputSource.targetRaySpace, referenceSpace)`.
Parent then explicitly approved a smaller existing native API path, without product edits.
An `XRReferenceSpace` extends `XRSpace`; `getOffsetReferenceSpace(XRRigidTransform)`
returns a valid native space, usable as `getPose`'s first argument relative to the unchanged
base space. The SCRIPTED transform affects only that supplied input ray, not viewer/base.
Contract references: https://www.w3.org/TR/webxr/ and
https://developer.mozilla.org/en-US/docs/Web/API/XRReferenceSpace/getOffsetReferenceSpace .

The helper shadows the public native object's ray-space accessor, not `inputSource`
itself: PlayCanvas native event lookup uses strict `inputSource === nativeSource`.
That identity remains valid. Native private hand updates still use their original hand.
It does not patch XRFrame.getPose, fabricate XRPose, change menu.hands or call UI callbacks.
If this browser disallows own-property shadowing, `ray/aim` reports that concrete gap.
`capabilities.nativeMenuAim` reports API availability only, not installed acceptance.
Parent's19:13 native capability probe reports a genuine offset space resolving through
actual native XRFrame.getPose in the same session (artifact
`.tmp/quest3-native-scripted-space-capability.json`). This is Parent-reported native API
capability, not this worker's device execution or UI acceptance. Ordinary menu hold/UI
still needs Parent's actual check. `ray/aim` return and `snapshot` explicitly label
`rayData` as SCRIPTED fixture-offset-reference-space and `physicalControllerTruth:false`.
A native `emulatedPosition:false` flag does NOT establish physical-controller origin.
The private source object pointer remains unchanged, but its PUBLIC targetRaySpace
accessor is shadowed on that same object. A proxy public inputSource would break PC's
native strict-identity event lookup and is intentionally not used.

## Validation

Parent reports19:22 actual SCRIPTED T-pose+squeeze over120 real frames reached genuine
normal native calibration: measured/fresh/tracking, real calibrationId, armSpan1.52648.
Release over3frames retained it; zero page errors and same physical session. Public ray
shadow was accepted by actual menu update. Parent artifact:
`.tmp/quest3-manual-scripted-calibration-r2.json`. This is Parent-reported bounded native
SCRIPTED-input evidence, not physical tracking accuracy or this worker's device execution.

`node --test test/review-native-xr-input.test.mjs`: six focused source tests PASS.
Coverage: review guards, real PC wrapper identity/descriptors, input event edges,
update-driven waits, genuine pure calibration geometry, offset-space API calls,
world-to-local target aim/direction and exact descriptor restoration. The offset-space
case is explicitly a source fixture, NOT a native browser getPose result. Node cannot
execute browser-native XR hand tracking. Syntax and diff checks also PASS.
No build, preparation, browser, CDP, headset, Spark run or physical pass is claimed.
Parent owns the single live-device check and all performance evidence, labelled SCRIPTED.
