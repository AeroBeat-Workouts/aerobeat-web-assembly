# Paid fixture launch: local dependencies missing

## Exact observed failure

Owned job `bash-243` exited1 at23:26:26 ET, eight milliseconds after `fixture-setup`. It never emitted `fixture-ready` or `case-start`. The broker suppressed raw diagnostics and returned no cleanup result.

A subsequent inert local module-resolution probe returned `MODULE_NOT_FOUND` for `@aws-sdk/client-cognito-identity-provider`, `@aws-sdk/lib-dynamodb`, and `@aws-sdk/client-dynamodb` beneath the helper's default `.recordings-production-vendor` package. Importing that package's `src/index.js` returned `ERR_MODULE_NOT_FOUND` for `@aws-sdk/client-s3`.

## Expected behavior and execution path

C4 approved one genuine synthetic paid account through the unchanged normal helper. The broker calls `createOwnedWorkoutFixtures({parentGo:true,kinds:['paid']})`. The helper first resolves the vendor's AWS dependencies at lines38–44. Its first cloud operation occurs at line107, and actual account creation occurs later. The first dependency fails at line39, before any cloud request or account creation. No account or token was created; the one-account grant has not been consumed.

## Root cause and alternatives

The frozen local vendor checkout lacks its installed dependencies. Its package.json explicitly declares all four missing packages, and its package-lock.json exists. This explains both the eight-millisecond exit and the missing cleanup result: dependency loading precedes the helper's setup/cleanup try block.

Credential, cloud authorization, API, and browser failures are contradicted by the failure occurring before any of those operations. A helper source defect is not established. The first broker attempt had no previous fix; syntax checks could not prove dependency availability because Node's syntax checker does not resolve imports executed inside the helper.

## Minimal reproduction and verification

Resolve the declared modules with `createRequire` rooted at the default vendor package.json, then import its local store module. This performs no AWS calls or account creation and reproduces the failure.

Restore only the existing lockfile dependencies with `npm ci --ignore-scripts`, without changing package.json or package-lock.json. Repeat the same inert resolution/import probe. Only after it passes, run the same approved one-paid broker once. Retain the earlier failed job; it is not product acceptance.

## Actual corrective result

At23:29, `npm ci --ignore-scripts --no-audit --no-fund` completed successfully:45 packages installed in one second. npm reported replacing a non-directory node_modules entry; its former target is unknown. The vendor's tracked source and lockfile remained clean. At23:30 the same inert probe resolved all three required AWS modules and imported the normal `createDynamoAthleteStore` successfully, without cloud calls. Parent then started job `bash-245` for the first actual paid setup. This is a diagnosed dependency correction, not a blind retry of a product failure.

## Remaining uncertainty

Job245 actually bootstrapped exactly one paid actor at23:30:44. C4 then ordered migration quiet by23:48. Parent stopped the broker gracefully; its owned OFF service terminated at23:39 after8min28s, and the helper returned full verified deletion at23:39:16. The remote unit is absent/inactive and port5173 is free. No90/Expert/Boxing case started. The captured OFF run is interrupted, not a natural-completion pass. Its systemd stop returned exit0, so the original broker's `passed:true` field is not acceptance; the retained service output explicitly says killed/TERM. The local broker now labels a stopping case interrupted rather than passed. No new account may be created without renewed approval after migration.

The remaining paid natural-playlist and VR/Expert/Boxing checks are still unproved. Successful dependency restoration and cleanup are not product or release acceptance.

## Debugging record

Problem: Paid P0 runner could not begin.
Observed symptom: Immediate setup failure; no fixture-ready/case-start.
Root cause: Declared AWS SDK dependencies absent from the normal frozen vendor checkout.
Evidence: Four inert local module-resolution/import failures; helper's sequential execution path.
Failed approaches: Syntax-only preparation did not resolve runtime dependencies.
Corrective action: Restore existing lockfile dependencies; no helper/product/backend change.
Verification test: Inert module probe, then one real approved broker invocation and existing full deletion/readbacks.
Related files/components: scripts/workout-account-fixture.mjs38–44; .tmp/paid467-broker.mjs; default .recordings-production-vendor package/lock.
Remaining uncertainty: Actual paid bootstrap, all five serial cases, cleanup.
