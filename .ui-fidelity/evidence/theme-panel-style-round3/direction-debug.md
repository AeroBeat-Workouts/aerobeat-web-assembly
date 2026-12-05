# Gold bubble direction correction

## Exact observed failure

Source review of renderer.js line54 found `mod(across-uTime*5.+seed*10.,12.)` for BOTH horizontal rails. This is a source-semantic finding, not a failed browser assertion or a claimed optical-flow measurement. Comment line52 promises upward motion on both rails.

## Expected behavior

Derrick requested rising champagne bubbles. Native positive world Y projects upward on the face.

## Execution path

Play advances parent seconds → setTime updates uTime → gold frame fragment computes p from native local XY → across=min(p.y,650-p.y) → ring position follows the phase expression. On the top rail, across=650-p.y; increasing across therefore decreases world Y.

## Most likely root cause

The phase subtracts time on both mirrored rails. Holding the pre-wrap phase constant gives bottom dY/dt=+5 but top dY/dt=-5. The vertical side-rail branch already rises correctly. At seed0, time0 the horizontal centre is across6; time0.1 moves it to6.5. Top world Y moves644→643.5, downward.

## Alternative hypotheses

A reversed camera/UV convention is contradicted by the native worldToScreen/projectFace mapping: design Y increases downward while native world Y increases upward. Periodic wrap is intentional and separate from the wrong continuous top-rail sign.

## Why the previous fix was incomplete

The coder corrected side-rail direction, but the shared horizontal expression did not account for the top rail's mirrored distance coordinate. Existing pixel-change tests establish animation, not its signed direction.

## Unknowns

The top motion is tiny and may be hard to distinguish visually. No optical-flow direction measurement is claimed. Source algebra is unambiguous away from a wrap.

## Minimal reproduction

Select New Year → Gold sparkle → Play. The top-rail horizontal branch uses the inverted distance coordinate; the bottom and side branches do not exhibit this sign error.

## Proposed verification

Review the pre-wrap derivative on each rail against native projected Y. Then rebuild and run the existing actual WebGL checker to verify shader compilation/binding, all moving modes, Pause, stable uploads and preserved Home paint. Do not construct another renderer or substitute a simulated browser pass.

## Recommended fix

Use positive time phase on the top rail and negative time phase on the bottom rail. This makes both world-Y derivatives positive. Do not change side motion, shapes, textures, geometry or timing magnitude.

## Debugging record

Problem: top horizontal bubble direction.
Observed symptom: source equation contradicts upward-motion comment/request.
Root cause: mirrored top distance treated like bottom distance.
Evidence: top across=650-Y; old centre across=constant+5t.
Failed approaches: earlier side-only sign repair did not cover this branch.
Corrective action: conditional sign for horizontal-rail time phase.
Verification test: derivative review plus rebuilt actual WebGL page check.
Related files/components: webgl/renderer.js gold FRAME branch and generated bundle.
Remaining uncertainty: no physical/headset or optical-flow measurement claimed.
