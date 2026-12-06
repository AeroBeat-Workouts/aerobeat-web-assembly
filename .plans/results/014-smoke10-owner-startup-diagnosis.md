# Smoke10 browser-owner startup diagnosis

## Exact observed failure
The single native attempt began at09:24:17ET on December6. Preflight resolved Playwright1.62.1 and verified the executable. Staging copied and checked the complete724044648-byte fixture. At09:25:38.529 the controller reported `Browser owner exited before READY 1`. No READY, driver, app page, HTTP server or tunnel followed. This is not an observed AeroBeat product failure.

The controller's native invocation was `20a25e72cf2242b59a7eb9f20ef9e274`; the remote invocation was `0d110dd47840441dbc10287bc9f56373`. Both known owners stopped. Original resource return remains104 pass,3 false,2 unavailable after the one authorized empty-directory rmdir. Those results are not relabelled green.

## Expected behavior
The owned Chromium server should start under the existing CPU8–15,16GiB,swap0,guest-only controls and report READY. Only then may the existing native guest journey run. The product's genuine calibration and playback requirements remain unchanged.

## Execution path
`controller.browser()` sets `TMPDIR` to the remote root plus `/tmp`, then starts the unchanged browser helper in the native user unit. Playwright's `chromium.launchServer()` launches Chromium. Chromium's process-singleton socket is normally beneath `TMPDIR/org.chromium.Chromium.<six characters>/SingletonSocket`. Smoke10 left exactly one empty directory of that shape; no socket/cookie or live owner remained.

The controller captures the SSH child's stderr in memory, but its pre-READY rejection retained only the exit code. Its native unit uses `--pipe`. Consequently the bounded09:25:37–41 remote journal contains only service start/exit messages, not the actual Chromium error. Diagnostic job1864 exited0; it did not launch a browser. C4 explicitly clarified09:41 that diagnostic reads are always allowed, without a separate request.

## Most likely cause
**A UNIX socket pathname limit, strongly supported but not confirmed by retained Chromium stderr.** The observed smoke10 directory would produce a108-byte `SingletonSocket` pathname. The otherwise identical single-digit smoke9 shape is107 bytes. Linux `sockaddr_un.sun_path` has108 bytes including the terminator. A local, disposable socket experiment bound107 bytes successfully and rejected108 with `AF_UNIX path too long`. This is OS-level diagnosis, not browser or product acceptance.

All browser helpers for cases4–10 have the same hash `6cebb5dbbeaca30c20ea9169a6de22ebc093ce3c1c5a2c585d122c49640d05c7`. Earlier single-digit cases reached READY. The extra digit, empty Chromium socket directory and immediate startup exit fit the pathname boundary.

## Alternative hypotheses
1. Another Chromium startup failure: still possible because its stderr was discarded. A fresh authorized attempt must retain bounded pre-READY stderr.
2. Missing executable or Playwright module: contradicted by successful actual preflight, though dependent-library failure is not excluded by an executable check.
3. Product, account, calibration, search or API defect: not exercised; no app page or driver started.
4. Fixture truncation or stale helper: contradicted by the whole-fixture size/hash and owned-helper hash verification.

## Previous attempts
No repair or retry of consumed10 has occurred. The earlier saved-Home driver correction concerns a later phase and cannot explain this pre-READY failure. Source tests and artifact hashes never demonstrated successful browser startup.

## Unknowns and verification
The exact Chromium diagnostic was not persisted. No fourth port or historical browser/thread roster was reported; none is fabricated. Confirm the leading cause with one fresh authorized smoke11 using a substantially shorter owned remote root and the same helper/build/fixture/controls. Preserve bounded pre-READY stderr in the existing error, so any different failure is visible. Do not add a new preflight/browser probe or proof framework.

## Minimal reproduction
The observed failing condition is smoke10's108-byte Chromium socket pathname. The local OS experiment establishes the107/108 boundary only. A genuine browser reproduction is deliberately not repeated in consumed10; only the next separately authorized case may exercise it.

## Recommended smallest correction
Prepare new smoke11 controls with a short, still-owned and exact-validation remote root, e.g.`/home/derrick/aerobeat-release/qa014-m11-4672642e`. Keep its existing `/tmp` layout, all original classifier predicates and native limits; mechanically update only the namespace/root literals and actual arguments. Keep consumed4–10 immutable. Reuse the immutable final product build if source is unchanged; do not rebuild10. Surface bounded pre-READY owner stderr through the existing failure message, without new records, files or gates. Update the affected existing namespace tests, then book a fresh standing window with C4 before any run.

## Debugging record
Problem: Native smoke10 browser owner did not reach READY.
Observed symptom: Exit1 immediately after fixture stage; no product journey.
Root cause: Leading hypothesis is108-byte UNIX socket pathname; exact Chromium stderr unavailable.
Evidence: Observed empty Chromium directory; path10=108/path9=107; local bind107 succeeds/bind108 fails; helper unchanged across4–10; actual preflight/stage succeeded.
Failed approaches: None; no blind retry or consumed-file modification.
Corrective action: Short owned smoke11 root and bounded existing-error stderr preservation.
Verification test: Existing source/native checks followed by one newly authorized genuine smoke11, not a parallel simulated product test.
Related components: Future11 controller remote root/TMPDIR, existing Chromium server helper, original resource classifier's mechanically ported root literal.
Remaining uncertainty: Fresh browser startup must confirm the hypothesis; all product, physical and golden acceptance remains open.
