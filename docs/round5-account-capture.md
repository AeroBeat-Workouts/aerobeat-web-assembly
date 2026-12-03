# Native Round5 account captures (source preparation)

Bead: aerobeat-web-assembly-zffk.3.10. Owning plan: `.plans/2026-12-02-round5-real-menu.md`.

This opt-in journey is prepared source, not an executed account or fidelity result. It creates no accounts and changes no product/auth protocol. C4 cleared the existing Backend-owned genuine free/paid fixtures at14:36; Backend owns the secret-safe procedure and the parent assigns the actual cleared auth/browser slot. The clearance flag acknowledges that approval; it does not grant it. Results from this token hook are **fixture-authenticated states**, not proof of genuine hosted-login or device-login completion.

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

C4 delegated the next fixture window to Backend after its DMCA deployment. Agree that time directly with Backend, then obtain the normal fresh Center window and native claim. The expired14:50–15:20 grant is not authority for a later run. There is no new design-approval gate.
