# Installed Form check: second workout stopped

## Decision

Live analysis passed. The private three-slot browser check is unfinished. Diagnose the test driver before changing product code or running another case. The exact runtime cause is still unknown.

## Exact observed failure

Run `recording-form-1796528374468-1c38c12f1de1`, frozen client83, driver4bf837aa and the live API1wSV/revision30840e79 exited1. Its retained failure is exactly `{ "stage": "native-workout-2", "status": "failed", "errorType": "Error" }`. The error projector discarded the call label and message. No page errors were observed.

The first workout passed silent native recording, real gameplay, live analysis, private playback and foreign-owner404. The second reached its actual Feedback-saving screenshot. Its finalize and analysis jobs ultimately succeeded. Cleanup also observes jobs, so their final success does not locate the earlier failure within the main check. Three slots, durable fourth replacement and native workout deletion were not reached.

## Expected behavior

The driver should wait through normal asynchronous job submission, require real provider job IDs and successful durable results before passing, then finish the private library checks. Account cleanup must still wait for every owned submission, job and reservation to settle. Diagnostics must identify the failing operation without retaining credentials, signed URLs or response bodies.

## Execution path

1. Native consent and the real player start recording. The first workout reaches gameplay; later short workouts may end during loading.
2. Native End opens Feedback and sends the genuine finalize request. The driver observes its200 response and captures Feedback-saving.
3. The driver repeatedly calls `observeJobs`, reads the account and shared compute ledger, then checks durable finalization and finished analysis admission.
4. Once settled, it validates provider jobs, Feedback, foreign404 and library slots, refreshes native Feedback and exercises native private playback.
5. The second failure is bounded to driver473–522, but the retained artifact cannot distinguish these operations.

## Most likely root cause

**Runtime cause: not established.** The strongest source-supported candidate is a test-driver race. `observeJobs`160 throws a plain Error whenever an admission exists without a provider ID. The normal runtime first saves an admission and provider name, waits for Batch submission and deadline scheduling, and only then saves the provider ID (`recording-cloud-runtime.js113–140`). A two-second observer can see this legitimate intermediate state. A later successful worker and successful cleanup fit that sequence.

The same observer also throws for a finalization name without an ID. Normal finalization likewise saves the name before submitting and persisting the ID (runtime150–163), though observing finalize200 makes this branch less likely in the main poll. These are invalid pending-state assumptions in the observer, not evidence that either branch caused this particular runtime failure.

## Alternative hypotheses

1. A transient object-store or transport error could escape without an HTTP diagnostic. No retained detail selects or excludes it.
2. A Playwright page-evaluation failure could arise in Feedback or playback. Playwright may report an in-page exception as Error. Playback was not proved reached. The material teardown hypothesis is unsupported; ordinary short-video exhaustion should instead make the readiness wait time out.
3. A general API, content-security-policy or codec failure is less likely because the first actual save, analysis and28MB decoded private playback passed. This does not exclude a transient problem.

## Why previous fixes failed

No fix or retry has been attempted for this failure. Earlier local transport incidents are separate and remain recorded separately. Do not reuse their proposed causes here.

## Unknowns

The exact failing call, reservation state at failure, and whether the second native playback began are unknown. Fixed substep labels distinguish the call. Pending-state observations distinguish the submission race. If playback is reached, only secret-safe error names and video/root/material presence and playback state may be retained; never source URLs, messages, stacks or bodies.

## Minimal reproduction

A source regression can call the actual extracted observer while the real submission contract is represented by an existing reservation with no provider ID, then supply that ID. The current observer throws in the first state even though submission is still progressing. This demonstrates the observer defect, not the discarded runtime cause. No reliable installed reproduction has yet been established.

## Proposed verification

Add focused source tests for pending analysis and finalization IDs and for cleanup remaining held while either ID is unknown. Preserve the eventual successful-provider requirement. In the next separately authorized native case, use fixed substeps to identify any remaining failure, and execute the remaining three-slot/durable-replacement/delete boundary. Reuse the already passed analysis and60-minute policy evidence; no new full-duration benchmark.

## Recommended fix

Make job inventory report an unresolved submission as pending rather than immediately throwing. Keep cleanup blocked on that pending result and keep all final successful-provider and reservation gates. Add fixed, secret-safe operation labels because the actual failure lost its diagnostic context. Do not change the app, API, worker, budget, timing policy, auth or native containment based on the unproved runtime hypothesis.

## Actual cleanup and evidence

Both new accounts were deleted through the real account API; original JWTs returned401 without recreating profiles. Aliases, owned media and rows were absent. Four finalize/analysis jobs and ten cleanup jobs succeeded. Global charge history was preserved. The owned self-deleting backstop `ab-rec-clean-b4766caa8861ccc0bc4920eb284ef548cf496aaf`, due1796614818000, remains intentionally until its scheduled expiry.

The FIRST final unmodified native proof at22:52:06.112 passed109threads/10PIDs. All native PIDs, groups, units, root, profile and ports were absent afterward. Parent independently proved its own Pico unit, full group, all six recorded PIDs and ports absent at22:55:43.349. Both3506-byte diagnostic archives contain only the launcher and launch log, not browser state or camera media. C4's standing claim is retained for C4 to manage.

Primary artifacts: `.tmp/qa2215-installed-results/results.json`, its real PNGs, `.tmp/qa2215-installed-case.status`, `.tmp/qa2215-installed-native-FIRST-final-proof.json`, `.tmp/qa2215-installed-native-ALL-absence.json`, and `.tmp/qa2215-installed-Parent-Pico-AFTEREXIT.json`.

## Debugging record

Problem: Remaining live private-library check stopped during its second workout.
Observed symptom: Generic Error after the second Feedback-saving screenshot; exact call discarded.
Root cause: Runtime unknown; observer incorrectly rejects legitimate pending provider-ID states.
Evidence: Actual result/screenshots and runtime113–163 versus observer151–163.
Failed approaches: None for this incident; no blind retry.
Corrective action: Pending inventory result, unchanged cleanup/final-result gates, safe operation labels.
Verification test: Actual observer pending→provider regression; cleanup stays held; next authorized native library case.
Related files/components: Installed driver, focused driver tests, recording cloud runtime.
Remaining uncertainty: Whether the pending-ID race caused the original Error, or another operation failed.
