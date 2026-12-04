# Native Round5 account capture protocol and actual results

Bead: aerobeat-web-assembly-zffk.3.10. Owning plan: `.plans/2026-12-02-round5-real-menu.md`.

This opt-in journey creates no accounts and changes no product/auth protocol. C4 authorized the two existing Backend-owned free/paid fixtures; Backend genuinely completed their normal handle/rights setup at17:12 on Dec3, retaining adult status and authoritative tiers. Every live batch still needs a NEW Backend window and Center browser window/native claim. The clearance flag acknowledges approval; it does not grant it. The recorded attempts below are not a completed account or fidelity pass. Results from this token hook are **fixture-authenticated states**, not proof of genuine hosted-login or device-login completion.

## Inputs and commands after approval

Use the existing `AEROBEAT_API_TOKEN_FREE` input for a genuine free account. Paid capture additionally requires `AEROBEAT_API_TOKEN` for a genuine **paid**, not admin, account. Never print these inputs or put them in CLI arguments, evidence or source. Do not supply them during source validation.

Both fixtures must already have genuinely completed birthday, handle and rights setup. Missing/blank inputs, absent clearance, a refused token, wrong server tier or incomplete setup must fail, not substitute guest/mock state or complete account setup silently.

Run the Node client **on Pico**, with the existing `AEROBEAT_E2E_BROWSER_WS` connection to the assigned remote browser. Set that connection explicitly before an actual run: the generic driver's local Chromium fallback is **not allowed** for this protocol. No new runner or connection protocol is needed.

Keep tokens, refresh secrets, credential handling and AWS on Pico. Never put bearer/refresh secrets in Spark environment files, systemd units, files or command arguments. The existing page token hook sends normal credentials only to the intended approved website; it does not require a secret-bearing remote process environment. This source task reads no credentials and launches no connection.

With the approved existing built-page URL and supplied **Pico Node environment**:

```sh
node scripts/e2e-integration.mjs <approved-built-page-url> --journey=round5-account-capture --round5-account=free --round5-account-cleared --round5-mode=flat
node scripts/e2e-integration.mjs <approved-built-page-url> --journey=round5-account-capture --round5-account=paid --round5-account-cleared --round5-mode=flat
```

`--round5-mode=vr` reuses the existing IWER protocol when separately assigned. Flat capture retains actual recorded camera/video/CV onboarding; neither mode starts Play or calibration. Existing camera, Settings, first-vertical and default journeys remain unchanged. This journey is not in `all`.

## Actual boundary to check next

1. Complete normal native Setup to Home, then apply the supplied token only through `__integration.setApiToken`. That existing hook refreshes actual server `/v1/me` and applies the normal setup/entitlement rules. No mocked server response or athlete/tier write is allowed.
2. Require signed-in state, matching server/auth/applied tier, completed setup, native Home and idle gameplay. Confirm saved rights through the existing read-only `/v1/music` API: the product only warns if its own lookup fails, so Home alone is insufficient proof. Free captures `signed-free-home`; no guest Home screenshot is renamed as signed-free.
3. Paid uses native Daily → Options → difficulty clicks, checking actual game preferences for Fixed1–5. Capture `paid-options-fixed3` only at actual paid Fixed3, matching the original approved reference recipe. This does not remove functional1–5 coverage.
4. While Fixed5 is selected, apply the supplied genuine free account through the same hook. Require Automatic plus a locked native control; a completed locked selection must not restore Fixed or start gameplay. This checks account-switch entitlement downgrade, **not** subscription/billing downgrade of the same account.

## Parent integration interface

The journey reuses existing `target`, `select`, `route`, `probe` and `snapshot`. Prefixes are `round5-account-free-flat`, `round5-account-paid-flat` (or `-vr`); anchor labels are `signed-free-home` and `paid-options-fixed3`. Native JSON is labeled `fixture-account-capture`; the token-bearing configuration is never serialized. The existing same-world check runs after each identity application. Auth does not create an exception to the one-theme-world rule.

Add `--round5-capture-observation` for live Canvas/font/geometry/token observations around each actual screenshot attempt. The final PNG has a hash-bound `.observation.json` sibling. It samples before/after the screenshot, not an atomic GPU frame. CSS animations/transitions are disabled and font readiness is awaited; JS/game/shader/video animation is not frozen. Unknown fields remain unknown. URL query/fragment are excluded. This instrumentation does not make a fidelity verdict.

The explicit ordinary unit command includes the account driver and capture-observation tests. These are source-only checks with opaque noncredential strings, not authenticated/native/fidelity proof. No product rebuild is required for driver-only edits. Hosted/device-login completion proof is separate and remains unclaimed.

## Dec3 attempted slot and next run

The 15:05 Center slot stopped on its first check, **0/1**, before app load or page authentication. Pico's copied fixture path differed from the actual recorded fixture path in Spark's Chrome arguments. This was a driver preflight mismatch, not a product/auth failure. All browser contexts, owner processes, owned unit/cgroup and forwarded ports were independently cleared at15:09; exact claim `37b3d3e087ea40f1a21809eef2c553a0` was released at15:10:14, before analysis. No free/paid PNG or fidelity result was produced.

For the next remote run, set `AEROBEAT_E2E_BROWSER_CAMERA_Y4M` to the **actual Spark-side fixture file** used by the owner. `AEROBEAT_E2E_CAMERA_Y4M` remains the actual copied client-side recorded file. The driver compares Chrome's exact recorded-file argument against the browser-side path only when a remote browser is configured. Actual fake-device and fake-permission flags remain mandatory; no flag is inferred or bypassed. Local behavior is unchanged. `AEROBEAT_E2E_DIST` optionally selects the existing pinned local built directory; it does not rebuild it.

Agree each new fixture window directly with Backend, then obtain the normal fresh Center window and native claim. An expired or returned grant is not authority for a later run. There is no new design-approval gate.

## Dec3 native selection diagnostic (not a product fix)

The actual c0b/f6 attempt at17:22 failed **6/7 in26s**, before camera capture or authentication: `mouse hovers setup-webcam`. The strict recorded-camera flags and native target projection passed. Its final native state and actual failure PNG already show **Webcam permission**, not the initial Setup chooser. The new returning-user fixture setup was therefore not exercised. Evidence remains in `.tmp/integration-e2e/local-20261203-222212/`; the earlier same-c0b17/18 camera/CV success and genuine missing-handle failure remain separate.

Native mouse selection supports a520ms dwell as well as a click. Source traces mouse movement → two simulated wrists → arming/consumption → Setup selection callback → route rebuild and old target retirement. The driver moves, waits for that old target's hover, then clicks. The leading explanation is that native dwell already navigated while a remote await was pending. **Exact timing and input source were not retained, so this is not a confirmed latency cause or product regression.** Flat mode previously saved only current rectangles, not the hands history; empty `rayEvents` did not prove absent activity. Bead`zffk.3.11` completed this offline diagnosis without product/test changes.

The next diagnostic only extends existing passive observations:

- Both flat and VR retain up to500 native hands samples in `rayEvents`: hover/arming/consumed IDs, route, target lifetime/guards and browser time. A raw epoch timestamp complements the existing monotonic timestamp.
- The existing event log also retains bounded trusted pointermove/down/up facts and coordinates. It dispatches no input and changes no callbacks.
- `inputAttempts` records Node-side times around the existing mouse move, tracking read and hover wait, including an unfinished attempt when an assertion throws. These are not completed inputs.
- The original hover predicate,6000ms timeout, native mouse click order, route/CV checks and all product behavior remain unchanged. No additional page RPC is introduced by the Node timing marks; no auth configuration is serialized.

Use the existing **guest `round5-camera`** journey on unchanged c0b under a new assigned window. It needs no token or fixture write. Retain failure if it recurs, then return all browser/claim resources before analysis. A consumed Setup ID and route retirement before the hover sample would support the dwell race. Persistent Setup with a live target but no hover points elsewhere. A normal pass without that trace is a non-reproduction, not proof of cause. Only after supported diagnosis consider a minimal driver correction that recognizes actual intended selection and avoids an obsolete click; do not simply delete the hover check, accept an arbitrary route or weaken a product gate.

### Actual passive trace:18:21 guest run

Unchanged c0b product with driver49eaf0b6 passed **15/15 in78s** in `.tmp/integration-e2e/local-20261203-232130/`: both mouse hover checks, real recorded video`readyState4`/4 production CV poses, same app/camera/root/rig/theme and no gameplay calibration or page errors. Parent viewed the actual1027224-byte1600×1000 webcam-framing PNG (SHA256`db482990d6b3759ecca2aba4e7625808425a06e43e35b8f0a43c35bc01b75f17`). It shows the recorded T-pose, native Continue/Back and the unchanged theme world. This is **camera-only local-built proof**, not Home/auth/paid/IWER/fidelity/installed/Quest proof.

The384 retained native samples confirm **dwell selection before the driver's later click** on this run, even though hover passed. Within the same browser clock: pointer/arming started30789.2ms; actual`setup-webcam#0:1` consumption plus Webcam route/removal appeared31378ms,588.8ms later; trusted canvas click arrived31827ms,449ms after consumption, with no old target remaining. Node await durations were391ms for move,177ms for tracking read and222ms for hover wait. These are recorded timings, not a claim about the earlier6/7 failure: that exact missed-hover condition did not recur and its original timing is still unknown. The trace supports correcting the driver to recognize fresh intended native consumption. C4 explicitly approved that narrow driver correction at18:33: accept only fresh actual consumption of the intended ID and skip its obsolete click, while retaining native input,6000ms and all route/CV/same-world assertions. Worker94e2 implemented Bead3.13 and handed it to parent QA; no such correction is included in49eaf0b6. The existing readiness read now starts a browser-clock attempt for the exact intended ID. The passive observer latches only a new mouse-native consumption with a same-ID arm started during this attempt and an eligible native part; stale, wrong-ID, pre-attempt, held, ray and tracked consumption cannot authorize a skipped click. This constant-space latch works after the500-event history cap. The final read skips the click only when consumption is already observed; a later consumption between that read and native click remains a known async limit. Ordinary hover/click, disabled/tracking, touch/VR and all route/CV/same-world checks remain intact. The final read replaces the former diagnostic-key write RPC rather than adding one to the normal path. Source/VM tests are not runtime proof; the next fresh returning-fixture run must exercise the actual boundary.

C4 expressly removed the Backend-freeze prerequisite for this **guest/no-auth/no-write** check. Public`GET /v1/health` at23:21:29Z actually returned400`invalid_request`/no route and no version header (`apigw-requestid:H1PrAgggoAMEc2g=`). The service does not self-identify its version in that read. Backend confirmed there is **no existing health/version route or version header**, so do not add an endpoint or a new gate. Its timestamped18:49 AWS readback reports ActiveSuccessful service4690541/vendor1a81875/template62, ZIP SHA`UmoXWPzCL9SSmcxgqZ2Vow8UzmdY15EK+ayWnjvIUsk=`. Keep the actual400/request ID alongside that explicitly owner-reported metadata; the UI result itself does not prove the deployment pin.

Resources were returned **before analysis**: independent SSH18:23:52 proved exact owner1671420/browser1671432 absent, own guest5 unit inactive/dead/not-found/MainPID0/no cgroup and remote34601/5173 plus Pico43927/5297 absent. Native claim`c6abd891083f4ed2bb7780f5d8ffd2ad` released18:24:20; Center completion18:24:39; logs first read18:24:59. Jobs92(normal deliberate143),95(owned tunnel SIGTERM),101(actual driver0) are collected. No live process/context/server/tunnel/claim or token remains; no replay or fixture write occurred.

### Actual corrected returning-account run:19:36

The unchanged c0b/X_Yyermn product, renderer445, with corrected driver8f156e4e (run metadata HEAD687d0a58) passed all **161/161 functional steps** across four serial contexts:

| Actual capture directory under `.tmp/integration-e2e/` | Existing identity / mode | Steps | Seconds |
|---|---|---:|---:|
| `local-20261204-003658` | free / flat |22/22|50|
| `local-20261204-003749` | paid / flat |52/52|137|
| `local-20261204-004008` | free / IWER |21/21|45|
| `local-20261204-004053` | paid / IWER |66/66|101|

Actual normal provider authentication reached Home with completed existing identities and correct server tiers. Both flat runs used the recorded camera and production CV. Paid Options exercised Fixed levels1–5; a genuine switch to the existing free identity cleared Fixed, restored Automatic and locked the paid control without starting gameplay. VR used actual IWER ray hover and completed triggers. All route/world assertions and page-error checks passed. Parent viewed free flat Home and paid IWER Fixed3 PNGs; the latter is not black. This is local-built functional proof, **not physical Quest, full first-vertical, golden/fidelity or public-release acceptance**.

The fresh free-IWER Setup entry also exercised the corrected mouse-dwell branch before entering XR: actual`setup-vr#0:2` consumption/route retirement was recorded at browser22500ms/epoch1796344833164; Node marked`native-dwell-consumed`11ms later and skipped that obsolete click. Only the separate Enter VR click remains in that run's trusted click record. Thus the new branch has actual affected-boundary proof, not just VM coverage. The four histories retain321/500/231/500 samples; capped histories do not prove every later transition, and source tests—not those capped logs—cover latch behavior past the cap. The final read/click gap remains asynchronous; no atomic dispatch guarantee is claimed.

The new Backend19:33–57 freeze/auth GO was explicit, with19:24 owner-reported AWS ActiveSuccessful4690541/vendor1a81875/template62 and the same ZIP SHA above. Fresh helper tokens stayed in Pico memory and the intended provider browser. No profile/role/rights/global-notification write or Play occurred. No token was reused or stored on Spark.

All compute was returned early **before result analysis**: independent SSH19:44:40 proved exact owner1788465/browser1788484 absent, unit`aerobeat-round5-4672642e-auth6-owner.service` not-found/inactive/dead/MainPID0/no cgroup, remote41263/5173 and Pico43927/5297 refused. Native claim`054f3112db664807b5545b82f2603463` released19:45:04; Center completion19:45:15; first product log read19:45:45. Jobs78(deliberate143),80(owned tunnel SIGTERM),83(driver0) are collected. The freeze ended early; no live claim/browser/server/tunnel/context/token remains. Raw log:`.tmp/013-auth6-capture.log`; summary:`.tmp/013-auth6-trace-summary.json`; independent cleanup:`.tmp/013-auth6-cleanup.log`.
