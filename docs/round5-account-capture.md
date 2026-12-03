# Native Round5 account captures (source preparation)

Bead: aerobeat-web-assembly-zffk.3.10. Owning plan: `.plans/2026-12-02-round5-real-menu.md`.

This opt-in journey is prepared source, not an executed account or fidelity result. It creates no accounts and changes no product/auth protocol. Backend and the Coordinator must first supply genuine fixtures, clear their use, and assign the actual auth/browser window. The clearance flag acknowledges that approval; it does not grant it.

## Inputs and commands after approval

Use the existing `AEROBEAT_API_TOKEN_FREE` input for a genuine free account. Paid capture additionally requires `AEROBEAT_API_TOKEN` for a genuine **paid**, not admin, account. Never print these inputs or put them in CLI arguments, evidence or source. Do not supply them during source validation.

Both fixtures must already have genuinely completed birthday, handle and rights setup. Missing/blank inputs, absent clearance, a refused token, wrong server tier or incomplete setup must fail, not substitute guest/mock state or complete account setup silently.

With the approved existing built-page URL and supplied environment:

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

The journey reuses existing `target`, `select`, `route`, `probe` and `snapshot`; no capture observer or screenshot plumbing is added here. Prefixes are `round5-account-free-flat`, `round5-account-paid-flat` (or `-vr`); anchor labels are `signed-free-home` and `paid-options-fixed3`. Parent owns observer import/snapshot wiring and must label its native JSON scope `account-capture` rather than the legacy first-vertical fallback. Do not serialize the token-bearing configuration. Auth may legitimately replace the menu/theme; any observer must follow the current menu rather than retain the guest menu instance.

Parent should add `test/integration-round5-account-capture-driver.test.js` to its explicitly listed ordinary unit command. Source checks exercise only configuration with opaque noncredential strings and inspect the actual driver; they do not claim authenticated server, native UI, screenshot or fidelity acceptance. No product rebuild is required for this driver-only change, but the genuine authorized account runs and registered comparison/observer evidence remain required.
