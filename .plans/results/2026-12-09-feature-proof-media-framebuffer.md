# Feature video rejected the emulator's valid default framebuffer

## Exact observed failure
Installed run51 fails33/35 before gameplay. `feature-proof/matrix.json` in `.tmp/integration-e2e/public-20261209-133942/` records zero frames, `Public XR WebGL layer unavailable`,54ms, and no WebM bytes. Native Home XR still capture passed immediately earlier. All six actors were deleted. This is a recording failure, not evidence that knee gameplay failed.

## Expected behavior
The standing feature suite must record actual installed XR pixels and retain video/stills alongside state assertions. The existing frame helper already reads this browser's real left-eye pixels.

## Execution path
Native account/calibration → XR Home → actual API Daily Preview → installFeatureProofMedia → first app postrender → layer guard → stop/flush with zero frames. The scenario never reached its knee input or Mixed run.

## Most likely root cause
The new guard rejects a falsy `layer.framebuffer`. The existing working capture helper checks that the layer exists, then binds its framebuffer value. IWER's public `XRWebGLLayer.framebuffer` getter intentionally returns null without a host swapchain; null selects WebGL's real default framebuffer. Its public dimensions come from the same drawing buffer. The new guard incorrectly treats that valid value as a missing layer.

## Alternatives and unknowns
A genuinely absent GL/layer or inactive XR would also hit the guard; those fields were not separately serialized. Earlier real XR capture and unchanged native Daily navigation argue against these alternatives. The next actual run will distinguish them. A present layer must still have valid view dimensions, complete framebuffer and nonblack actual pixels; none of these checks may be removed.

## Why the source check missed it
The recorder fixture used a non-null framebuffer string. It did not represent IWER's documented default-framebuffer value. No earlier media fix was attempted.

## Minimal reproduction and proposed verification
Install the serialized recorder with an active XR layer whose framebuffer is null and valid public dimensions. A source regression must show real readPixels/recording and restored GL bindings on that boundary. Then rerun the actual installed scenario and inspect WebM frames and stills. Missing layer/inactive XR must still fail.

## Recommended correction
Require the layer object, not a truthy framebuffer handle. Keep actual completeness, dimensions, nonblack pixels, MediaRecorder flush and cleanup checks. Parent owns only the media helper and its existing observation tests; worker3e5 owns width/driver corrections.

## Debugging record
Problem: feature video never starts.
Observed symptom: zero frames, public-layer error at first postrender.
Root cause: valid null default framebuffer rejected by the new guard (leading source-confirmed contract mismatch; actual rerun pending).
Evidence: installed51 matrix; existing successful captureVrSmokeFrame; IWER XRWebGLLayer.js77–87.
Failed approaches: fixture omitted the valid null handle; no previous code repair.
Corrective action: accept present layer with null framebuffer; preserve pixel and GL checks.
Verification test: serialized null-framebuffer regression, then installed video/frame inspection.
Related files/components: feature-proof-media.mjs; round5-capture-observation.test.mjs; IWER layer.
Remaining uncertainty: actual recorder/media validity and subsequent knee/Mixed behavior.
