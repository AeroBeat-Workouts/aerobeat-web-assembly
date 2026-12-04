# Served35 R2: missing default headless shell, before context

December4,15:17 ET. Owner C19; Bead `aerobeat-web-assembly-f8q9q`.

Update15:24 ET: C4 approved the private one-property owner correction at15:21. New helper6500e3fe differs from frozen4852 ONLY by explicit executablePath; Node syntax/exact-delta test pass. R3 actually started the retained browser and ran the identical case: the executable-selection correction worked. Case result165/166FAIL378s on a later Resume transient-state assertion, despite native trace showing fresh3 then playing. This is not the original startup failure. Exact strict cleanup passed20:34:06Z after safely removing one proven unbound own socket; original failed state and raw proof remain. C4 approved one corrected-checkpoint R4 after Integration's regression-tested handoff; current status is in the main guest plan. Original R1/R2 files, root cause and cleanup evidence below are preserved.

## Exact observed failure

R2 started15:10:45 under C4's standing spark-c claim. The generic browser owner exited before providing a WebSocket endpoint. `owner.log`9 says:

`Error: Executable doesn't exist at /home/derrick/aerobeat-menu-int/.cache/ms-playwright/chromium_headless_shell-1234/chrome-linux/headless_shell`

Playwright's `_prepareToLaunch` raised the error before creating a browser. The owner user unit exited1 after258ms. No endpoint, driver, forward or test context was created. Guest case **NOT RUN**; this is NOT a product FAIL or PASS. Orchestrator job75 collected exit0 reports the operational error, not test success.

## Expected behavior

Start one existing software Chromium server using the retained runtime, prove all owner PID/TID boundaries, then execute the unchanged served35 guest VR Flow first-song+Between case. No installation or module copying is authorized.

## Execution path

1. R2 used the retained C Node v22.23.5 and `createRequire` at the virtual absolute anchor.
2. Real `require('playwright')`, `chromium.launchServer` API and module/package resolution succeeded. Actual package root is `/home/derrick/aerobeat-menu-int/aerobeat-web-assembly-release-candidate/node_modules/playwright`.
3. Fresh R2 root linked that resolved package. Frozen owner4852 and neutral86bd hashes passed.
4. The generic owner calls `chromium.launchServer({headless:true,...})` without an explicit executable path.
5. Playwright selects its default headless-shell1234 binary, which is absent. Preflight checked the separate retained full Chromium1234 binary, not that selected default.
6. No admission or product driver ran. The orchestrator stopped the exact owner unit and ended its SSH session.

## Root cause

The frozen owner's default executable selection does not match the retained binary. Full Chromium1234 is executable by the actual preflight check, but default headless-shell1234 is absent by the actual launch error. The resolver correction worked; it exposed this separate startup mismatch.

## Alternative hypotheses

- Module/API resolution failure is ruled out by actual Node/module JSON from both preflight and owner startup.
- A driver assertion, IWER failure or product regression is ruled out: no driver/context existed.
- Memory exhaustion or affinity admission is not the observed cause; executable preparation failed before browser launch/admission.
- Full Chromium dependencies or runtime compatibility remain untested. They might be a later issue, not the demonstrated cause of this failure.

## Why the earlier correction was insufficient

R1 falsely required the literal resolution-anchor package.json. R2 removed that false prerequisite and resolved the actual module successfully. Neither selected an explicit executable for the frozen owner. A check that full Chromium exists cannot establish that Playwright's different default headless shell exists.

## Unknowns and minimal reproduction

Known reproduction is this actual R2 owner invocation with the retained cache and unchanged generic owner4852. No additional toy browser was run. Full Chromium startup and the actual guest case remain untested. The full frozen runnercf6649/helper4852/neutral86bd and served35 product pins are unchanged.

## Proposed verification and smallest fix

Ask C4 to approve one private copy of the generic operational owner with only `executablePath` set to the already retained full Chromium1234. Preserve the original owner4852, failed R1/R2, all case arguments and product/fixture hashes. Do not install/download, replace a binary or change product code. Use a fresh R3 root/unit/profile/socket.

Verify through the actual unchanged case, not a parallel test: owner endpoint appears, complete precontext PID/TID admission passes, driver runs one guest first-song+Between case, actual assertions/native artifacts are collected, then independent full cleanup completes before product-log inspection. A successful startup alone is not a product PASS. No retry before C4's answer because this is beyond the previously bounded resolver-only correction.

## Cleanup actually verified

Job80 fresh independent nonmultiplexed SSH at20:16:24.776896Z: owner MainPID0, empty cgroup, zero exact-root processes; unit truthfully remains failed/exit-code1, not hidden with reset-failed. Pico driver not-found/inactive/MainPID0/empty cgroup; control socket absent. No endpoint or forward was ever created. R2 root is intentionally retained for diagnosis; C4 standing claim remains held. Raw `.tmp/served35-r2/precontext-absence.json`, `operational.json`, `owner.log`, `retained-runtime.txt`. Jobs75 and80 collected0; no owned processes remain.

## Debugging record

Problem: unchanged served35 guest case has not reached a context.
Observed symptom: owner chooses absent headless-shell1234.
Root cause: default executable differs from retained full Chromium checked in preflight.
Evidence: actual owner.log9–27; successful resolver JSON; no endpoint/driver; fresh cleanup proof.
Failed approaches: R1 literal anchor-file gate; R2 corrected that gate but did not override owner executable selection.
Corrective action: proposed one-property private operational-owner copy, pending C4 approval; no source edit performed yet.
Verification test: the actual one existing guest VR Flow first-song+Between case under identical limits, followed by independent cleanup.
Related files/components: frozen generic owner4852; new R2 orchestrator8d4e1e7d/launcher0b9ade26; retained C Playwright/cache.
Remaining uncertainty: full Chromium startup/dependencies and actual product-case result.
