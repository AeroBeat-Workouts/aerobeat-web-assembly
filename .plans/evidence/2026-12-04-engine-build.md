# Normal transition-engine build

**Current,16:48ET:** final normal private assembly060eb93c/renderer475a/SDK7a8 builds1380modules and passes actual native five-cue/audio/transport/restart checks on Pico and Spark. The earlier dependency/build history below is retained; current full results are in `2026-12-04-engine-native-qa.md`. Private HTTPS publication is now independently verified at the transition-engine review URL; see the current native QA record.

## Dependency diagnosis,13:24 ET

**Observed failure:** normal `npm run build` in owned `.mixed-engine-review-71/build/aerobeat-web-assembly` exited1 (bash-161): `Rolldown failed to resolve import "@mediapipe/tasks-vision"` from the pinned vendor adapter. It should resolve the existing browser dependency.

**Execution path:** npm→Vite/Rolldown→vendor-mediapipe/src/mediapipe-adapter.js→staged Node module lookup.

**Root cause:** the new shared node_modules links omitted the vendor's @mediapipe scope. Actual inspection found it absent in staging and present in the canonical vendor installation. `createRequire(staged/package.json).resolve(...)` returned MODULE_NOT_FOUND; canonical resolution returned vision_bundle.cjs.

**Alternatives:** a removed or renamed dependency is contradicted by canonical resolution. Source syntax was not the reported failure. Other missing links remain possible until the real rebuild.

**Previous attempt:** initial external links came from four packages, not the vendor; no corrective attempt had yet run.

**Minimal reproduction and verification:** resolve the same import from the staged and canonical vendor roots. Add only the existing scope link in owned staging, confirm resolution, then rerun the real normal build. Do not externalize the dependency, install a different version, or weaken source/asset checks.

**Recommended fix:** reuse canonical vendor node_modules/@mediapipe from owned shared node_modules. No product source change is needed.

```text
Problem: isolated normal build dependency resolution
Observed symptom: @mediapipe/tasks-vision MODULE_NOT_FOUND
Root cause: existing vendor external scope omitted from staged links
Evidence: staged lookup fails; canonical vendor lookup succeeds
Failed approaches: initial four-package external linkage was incomplete
Corrective action: link the existing @mediapipe scope in owned staging
Verification test: actual module resolution, then npm run build
Related files/components: staged node_modules and vendor adapter
Remaining uncertainty: actual browser and five-event behavior, not compilation
```

## Corrected normal build

Bash-3 confirmed actual module resolution, checked out final Aqua-only assembly70294ccc, and ran the unchanged normal `npm run build`: PASS exit0,1380modules,1.35s, entry assets/index-BKqc9d6n.js. Existing PlayCanvas node:worker_threads compatibility and chunk-size warnings remained. No source or fingerprint/asset gate was bypassed.

Local preview subsequently started on127.0.0.1:4187 and was stopped for C4's planned service restart before any browser launched. The startup helper passed `node --check` only. Compilation is not browser, visual, five-event, performance or device acceptance.
