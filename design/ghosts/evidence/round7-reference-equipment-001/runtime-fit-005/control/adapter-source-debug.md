# Cuff adapter source-test diagnosis — December 9, 08:41 ET

## Exact observed failure
First ten-test run: four passed, six failed. Five fail on `ENOENT ... .ghosts-renderer/assets/gameplay/0.0.13/...glb`. The new SDK factory test fails on `Cannot set property worldRoot of #<AeroPlayCanvasRenderer> which has only a getter` at test line230. The shell's final diff command returned0 despite the failed test command; no test success was claimed.

## Expected behavior
Run the unchanged pinned-asset checks from the existing actual assembly inventory. Instantiate the SDK factory using its supported hosted root, then test four case selections, one right mirror, bounded reuse and disposal.

## Execution path
The test selects `AEROBEAT_R5_EQUIPMENT_ASSETS` or defaults to the SDK checkout's asset directory. Config reads the original pinned inventory before overrides. This invocation omitted that explicit variable; the SDK checkout has no packaged GLBs there. Separately, the new test assigns `instance.worldRoot` before exercising the adapter.

## Most likely root causes
These are two test setup defects, not demonstrated adapter defects. Glob found the actual original assets under the owning assembly's `assets/gameplay/0.0.13`. SDK renderer-facade line188 defines getter-only `worldRoot` as `hostedWorldRoot ?? app.root`. Its actual factory adds children through that getter.

## Alternatives
1. Missing or corrupt candidate assets: contradicted; the failures occur before candidate files are used, and original catalog tests also fail.
2. Adapter selects the wrong resource: not reached in the factory test. Still requires verification after setup is corrected.
3. SDK incompatibility: getter contract is explicit and has not changed in this slice.

## Previous fixes
None attempted. This is the first test run for the new adapter. No product behavior or pinned validation has been weakened.

## Unknowns
Whether all ten source checks pass after setup correction. Actual004 variant GLBs and C005 browser behavior are not available yet. Source tests do not replace that boundary check.

## Minimal reproduction and proposed verification
Run the test without the equipment-assets environment variable to reproduce missing inventory. Assign renderer.worldRoot directly to reproduce the getter error. Read the supported getter, then rerun with the existing actual assembly inventory and `hostedWorldRoot` test setup. Keep strict length/SHA validation. Use a fail-fast shell so test exit status is not masked.

## Recommended fix
Supply the existing inventory path in the test command; do not create substitute assets or change SDK defaults. Use the supported hosted root field in the test. Run the whole ten-test suite, including actual SDK staging and original behavior checks.

## Debugging record
Problem: first cuff-selection source-test run fails before adapter behavior is reached.
Observed symptom: five inventory ENOENTs and one getter-only assignment error; four existing factory/material checks pass.
Root cause: missing explicit assembly inventory path; unsupported test root assignment.
Evidence: failure stacks, actual asset glob, renderer-facade getter line188.
Failed approaches: none; initial command's last diff hid the nonzero test exit, disclosed above.
Corrective action: explicit existing inventory environment; supported hosted root in test.
Verification test: node --test test/ghosts-reference-equipment.test.js with fail-fast shell.
Related files/components: test/ghosts-reference-equipment.test.js, existing SDK renderer and original inventory.
Remaining uncertainty: actual candidate GLBs/browser fit/readability remain pending.

Verification outcome08:42ET: with the existing owning assembly inventory and supported hosted root, all10/10 source tests PASS in1.155seconds. The explicit fail-fast shell exits0 and scoped diff-check passes. No product-side workaround, altered pin or skipped check was needed.
