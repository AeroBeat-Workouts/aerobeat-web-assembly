# Portable native XR body calibration

This is the 0.1.4 source API for one-time body calibration and return without another T-pose. The client owns user flow, current-pose freshness and commit authority. The backend owns athlete-specific storage. This module owns only capture, closed profile validation and native restore geometry.

## Public entry

```js
import { captureXrBodyMetrics, isXrBodyMetrics, restoreXrBodyMetrics }
  from '@aerobeat/web-assembly/xr-body-metrics';
```

- `captureXrBodyMetrics({committed, calibrationId, calibration, head, grips, activeHand?, seated?})` returns a frozen profile or null. Call at the real native T-pose commit, with that commit's actual head/controllers and calibration, not later cached poses. It requires explicit committed authority/nonempty ID and recomputes native T-pose geometry to reject defaults or retained calibration. Body calibration and its normal per-mode projection are accepted.
- `isXrBodyMetrics(value)` validates the closed profile.
- `restoreXrBodyMetrics(profile, {head, grips, activeHand?})` returns frozen `{calibration, modeCalibrations:{flow,boxing}}` or null. Current real head and currently required controller(s) are mandatory. Controllers may be relaxed: no T-pose is required. The caller's current global selected hand controls required controllers; the saved measurement tag is not a mode selection.

The helper accepts bare native poses, so the caller must supply them from the current XR frame, never stale cached poses. It returns no ID, readiness, tracking evidence, history or score. Commit restored geometry through fresh caller-owned calibration authority and continue the existing native tracking/loss checks. Use `modeCalibrations` or the normal `xrModeCalibration` helper for gameplay; base geometry is mode-neutral with hit-plane distance zero.

## Exact portable profile

```js
{
  version: 1,
  units: 'metres',
  armSpanM,          // positive finite native span
  shoulderHeightM,   // positive finite native shoulder geometry at capture
  eyeToShoulderM,    // positive finite capture head.y - shoulderHeightM
  spanMeasurement: 'both' // or 'left-derived' / 'right-derived'
}
```

Unknown keys/versions, nonfinite/nonpositive dimensions, or nonfinite shoulder-plus-eye sum reject. Storage contains no world position/yaw, device identity, active input choice, controller frames or calibration ID. The backend envelope is `{schemaVersion:1,profiles:{webcam?:profile,xr?:profile}}`; webcam is a different normalized profile, never a conversion from XR or invented metres.

### Measurement meaning

These are metre-coordinate **native projection dimensions**, not independently measured anatomical body dimensions. Native two-controller calibration derives the span using actual controller/head geometry and existing shoulder-width policy; one-controller calibration derives grid extent from its measured side and records the corresponding derived tag. Standing shoulder height retains the existing headset-height ratio policy. Seated/selected-hand calibration uses its existing controller-height rule. The eye offset is the actual same-commit difference from that committed native geometry, not a new guessed anatomical constant.

`shoulderHeightM + eyeToShoulderM` is captured headset eye level above the local floor, **not full-body height**. The native half-shoulder-width constant is not measured shoulder width and is not stored or displayed as one. No new literal full height/width measurement is promised. C4 confirmed portable native calibration and honest labels as the approved seam.

At restore, head orientation determines current yaw and local placement. The shoulder height is current head.y minus the saved offset, including Seated or changed local-floor placement. Old standing height/world anchors are not copied. The existing native mode helpers retain Flow/Boxing scale and hit-distance rules. Missing/incompatible source data needs a genuine first calibration; never substitute a different source or adult defaults to make it ready.

## Source validation

`node --test test/xr-body-metrics.test.js test/xr-equipment-source.test.js test/xr-capture.test.js` covers the public export, native capture/JSON/relaxed-pose restore, moved/yawed placement, changed head height, selected-hand requirements, invalid profiles/poses, immutable output and valid native equipment/coordinator use. The new test also runs in normal `npm run test:unit`.

These are source API regressions with controlled native-pose fixtures. They are not a browser/physical/cross-device runtime result. Integration owns the actual new-client first-use/return/recalibration journey and its freshly admitted product checks. Existing published 0.1.3/knee artifacts are unchanged.
