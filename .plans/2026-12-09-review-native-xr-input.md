# Review-only SCRIPTED native XR inputs

Owner: bounded worker for Lead467/C4. Bead: aerobeat-web-assembly-fz8cg.16.
Parent plan: `.plans/2026-12-08-daily-quest-p0.md`.
Status: helper ready for Parent's live calibration check; complete menu automation has a concrete missing seam.

## Scope and result

The separately loaded `scripts/review-native-xr-input.mjs` exports `attachReviewNativeXrInput`.
It has no product imports, default activation, visible UI, SDK edits or pin changes.
Attach requires an existing active session, existing left/right PC wrappers, explicit
`{reviewBuild:true,inputLabel:'SCRIPTED'}`, and a localhost or `/review/` page.
A normal production page is rejected even when explicitly invoked.

Only public wrapper grip/hand/gamepad/pose/selecting/squeezing accessors are temporarily
overridden. An occluded native hand is presented to the consumer as a SCRIPTED controller.
The native `inputSource`, private source, update method, native hand updates, reference
space, frames, head/camera, app and session are unchanged. No new input wrapper is added.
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
- `aim(...)`: deliberately throws the concrete missing-seam error below.

Example calibration attempt (NOT a forced result):

```js
await page.evaluate(() => {
  const h = window.__scriptedNativeInput;
  h.tPose(); h.button('left','squeeze',true); h.button('right','squeeze',true);
});
// Parent observes real game.getBodyCalibrationSnapshot(), native clock and frames.
// Release both via button(...,false) and allow a real native update before detach.
```

## Concrete limitation: native menu aiming

`src/menu/xr.js:158–165` obtains each menu ray directly from
`frame.getPose(s.inputSource.targetRaySpace, referenceSpace)` on the native XRFrame.
It does NOT use public PC `getOrigin/getDirection`. Current occluded native hand spaces
have no usable pose. Overriding public ray accessors therefore cannot aim this menu.
The helper does not claim to fix that; `capabilities.nativeMenuAim` is false.
It does not patch XRFrame.getPose, native spaces, menu.hands or direct callbacks.
Fully scripted current-session menu aim/hold cannot be supplied within these constraints.
Parent must decide a separately approved supported menu input seam in a future build,
or use actual native target-ray input. No replacement session/reload was performed here.

## Validation

`node --test test/review-native-xr-input.test.mjs`: four focused source tests cover
review guards, real PlayCanvas wrapper identity/descriptors, native input event edges,
actual update-driven waits, genuine pure calibration geometry acceptance, missing aim
seam and detach. Node cannot execute browser-native XR hand tracking; these fixtures
are not native hardware acceptance. Syntax and diff checks are required before commit.
No build, preparation, browser, CDP, headset, Spark run or physical pass is claimed.
Parent owns the single live-device check and all performance evidence, labelled SCRIPTED.
