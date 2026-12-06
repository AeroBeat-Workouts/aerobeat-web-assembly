# Actual 9: restored Home succeeded, later single sample failed

## Exact observed failure
The consumed private case ended with `FAIL`. The only failing assertion is `restored native current tracking at Home` (result lines 145–147). Its stage is `reload same device profile without new choice or T-pose`. Source controls and the consumed build remain unchanged.

## Expected behavior
A saved guest should return to Home using its saved geometry and current native tracking, without another input choice or T-pose. Tracking must remain genuinely fresh; a test must not latch old readiness or weaken the 750 ms producer rule. A bounded observation should evaluate Home and restored/current calibration together.

## Execution path
The native first-run webcam choice and Continue clicks consumed their intended IDs. Initial measured/current Home passed. The page reloaded, and driver lines 318–323 waited for restored/current calibration and retained the matching sample. It then separately awaited the Home route (line 324) and took another single calibration sample for the assertion (line 325).

The retained `reload-restored-current` observation is already at Home, 11507.699999809265 ms. It has webcam source, restored status, fresh and tracking true, calibration ID present, and no new measured profile. Its native checklist does not require a new T-pose, and the input count did not increase. The failure observation at 11781.89999961853 ms is also at Home but pending/not fresh/not tracking, with no current public calibration ID. Later retained history again contains restored/current observations, including at 14783.800000190735 ms, followed by another loss. No raw body geometry or identity is needed for this diagnosis.

## Most likely root cause
The driver discarded a qualifying saved-return/Home sample and required a later, unbounded-in-time single sample to remain current across a native tracking fluctuation. The source directly confirms the extra sample; the retained good Home sample and subsequent pending sample explain the assertion failure. This is the same sampling-pattern problem previously corrected for first measured Home, but that correction did not cover reload Home.

This does not prove continuous good tracking or rule out normal input starvation on software-rendered synthetic footage. It does show that this assertion failure is not evidence that saved return never reached current Home.

## Alternative hypotheses
1. Native inference/freshness fluctuation: observed and compatible with the diagnosis. Native inference is about 400 ms; dropped frames are recorded. Do not repair this test by changing producer freshness or reporting old poses as current.
2. Saved profile cannot restore: contradicted by the retained restored/current Home sample and later recovery.
3. Input choice or new measurement was forced: contradicted by the zero-new-input assertion and no newly measured status.
4. Paid fixture or API failure: contradicted by execution order. The failure occurs before dynamic account-helper import and actor construction.

## Why previous fixes did not cover it
The existing same-sample `readMeasuredHome` protects initial measured Home only. Reload still uses a restored sample, a separate route wait, then a fresh single assertion. The earlier producer repair remains separate; changing producer time again would not address this discarded-sample assertion.

## Unknowns
The result does not identify which native frame/anchor became unavailable at the failing sample, and does not establish continuous affinity or camera performance. None of these unknowns justifies relaxing current tracking. Future real guest music navigation and Flow gameplay remain untested by this consumed case.

## Minimal reproduction
The observed sequence is first calibration → Continue → measured Home → reload → restored/current Home → a brief tracking loss between the restored sample and the next single assertion. This run demonstrates the sequence, not a guarantee that every run reproduces it.

## Proposed verification
In the future fresh driver, use a focused source test where the first returned sample is Home/restored/current and the next sample loses tracking. Require the bounded Home/restored predicate to return the qualifying sample and validate that exact sample. Also reject non-Home, stale, tracking-lost, newly measured, or missing-ID samples. Then exercise the genuine affected build once under a newly approved window. No consumed9 retry/reconnect/rebuild.

## Recommended fix
For a future driver only, reuse the existing same-sample Home pattern for restored Home. Keep the original freshness, genuine input, whole-camera fixture, hold and deadline controls. Do not change calibration product code based on this evidence. The next guest run must replace the obsolete paid-music flow with free Search → Select → Preview → Flow, preserving actual paid Boxing/modifier boundaries.

## Account and other results
The driver failed before importing/constructing `OwnedSyntheticPro` (lines 339–340), so its account prepare and cleanup branches were not entered. The result contains no account summary or account-cleanup failure. No synthetic actor was created by this case, and no account recovery is required. The generic `accountScope` and pending-cleanup gap are template text, not proof that an actor existed.

Network violations: zero. Page errors: zero. Public Search results: empty because Search was not reached. Five screenshot states were captured; fidelity was not assessed. No workout, paid persistence, physical-camera/headset, sign-in, or golden acceptance is claimed.

## Debugging record
Problem: saved-return assertion fails after reload.
Observed symptom: retained current/restored Home, then failed later single current assertion.
Root cause: driver re-samples instead of validating its qualifying Home sample; native tracking fluctuation supplies the failure condition.
Evidence: actual9 result lines 145–147, 3489–3544, 3547 onward, later history; driver lines 318–325.
Failed approaches: first-Home same-sample fix did not update reload Home; no new attempted fix to consumed9.
Corrective action: future driver only, bounded same-sample restored Home; product calibration unchanged.
Verification test: good Home sample followed by loss; reject stale/non-Home/newly-measured samples; one future genuine guest music/Flow run.
Related files/components: `.tmp/014-menu-smoke9-driver.mjs`, `.tmp/m14s9/product/014-smoke9-result.json` (both immutable).
Remaining uncertainty: future free guest music/Flow and broad physical acceptance remain pending.
