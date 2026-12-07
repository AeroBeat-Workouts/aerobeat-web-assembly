# Neutral002: wrong AST API in pose-only setup

Actual `bash-2146` exited1 after10.042sec. Native remeshing, decimation and spatial skinning completed; no render or export was reached. Builder277 evaluated the real R6 `TARGETS` assignment using `ast.literal_eval`, which failed with `ValueError: malformed node or string on line26: <ast.Call ...>`.

The owned R6 assignment contains `dict(...)` calls. `literal_eval` accepts literal data syntax, not constructor calls. This is the direct source/API mismatch; no native diagnostic or anatomy change is needed. Neutral-only also unnecessarily executes pose setup before checking its flag.

Minimal correction: guard all pose-target/function setup under `not neutral_only`. A shared small source loader compiles/executes ONLY the extracted trusted TARGETS assignment AST and extracts `apply_pose`; it never executes the old module's load/model/export stages. The existing CPU self-check must call that exact loader against the real R6 source without importing or executing bpy, validating both pose names and target values. This catches the002 failure path rather than merely compiling the surrounding builder.

Keep geometry, armature, radii, compatible remesh, camera and8body/8hand/front-overlay contract unchanged. Source checks and positive front-only003 input check precede parent checkpoint+GO. No actual003 run is implied. The parent selected a fresh20:40ET bound for the next new call; no active unit is extended.

Raw002 run/resource/partial source/parameter/preflight/cleanup evidence is retained. Unit cleanup20:18:23 had MainPID0/emptyControlGroup/noBlender/GPUcomputeempty. The attempted live-thread snapshot found the cgroup already gone, so actual002 all-thread proof remains unavailable.001 and the backend probe remain unchanged.
