# Create: direct upload — aerobeat-web-ui-3ar6

In progress, owner pico/session-c5fe8402-4064-4112-8ebd-ea22b18862a6. See UI plan of same name for scope and tracker keys desktop, phone, iwer, latest. Goal cap Maximum safe integer.

Derrick via bb75 8:36 PM ET. Next: check direct category entry from authoring on host 9019815b2 and UI 5078723. Keep create-v2's form, close and account lifecycle. Use a1c9 shared Search field in upload-v2. Run music tests and signed read-only form entry, typing and close without save or submission. Verify flat, phone, emulated VR, fresh artifact review and bb75 GO before installer. Check both Latest routes; sign out. Update README, record results and push.

### Integration checkpoint
UI 0f42464 opens the form directly. Draft tests 8/8; music 37/37. Upload host now uses the agreed field API and repaints on focus/cancel. The first build stopped at `MISSING_EXPORT paintTextField` from UI 5078723 as expected: bfbg.47 is not in this snapshot yet. Use a1c9's isolated painter commit with UI 0f42464, not a duplicate implementation. Rebuild via `node_modules/.bin/vite build --config vite.integration.config.js` and run staged desktop, phone and XR on assigned Chip slot 2. Signed read-only check in scripts/check-create-upload.mjs runs after installation.

### Baseline diagnostic
Problem: both shared UI guards fail alongside 37 passing music tests. Expected: no unmatched mounts or HTML. Observed: `integration-shared-ui.test.js` scans integration sources and compares HTML with literals. It flags `kit.paintBudget` in app.js, the adapter kit import and preparation-worker.js in integration.html. Root cause: baseline differs from test expectations. Evidence: `node --test test/integration-shared-ui.test.js` on a clean git archive of 9019815b2 fails identically. This rules out the upload change and supplier setup. No fixes attempted. Leave the unrelated guards intact; their owner should reconcile against intended hosts and rerun both tests. Remaining uncertainty: whether these earlier changes were intended.
