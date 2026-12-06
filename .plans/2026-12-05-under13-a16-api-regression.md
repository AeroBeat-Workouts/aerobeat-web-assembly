# Installed under-13 A16 regression — new production API

## Approved scope

Coordinator `session-43415b9f-d800-4133-977e-393b093a76a8` requested this bounded rerun at December5 21:41 ET. Owning Bead: `da54-26q`, assigned to this Task Lead. Report actual PASS or FAIL to that Coordinator and backend2 `session-e5a42381-4b4d-4ec5-acb8-1ba73ec55cdb`.

Target: production `aerobeat-api`, CodeSha256 `1wSV+I93nXOQa+LTsABuei9mYlo+GSRDAC1/buu4ECg=`, revision `30840e79-9fb4-4b2c-a645-7c6989f7745f`. Direct configuration read at21:43 confirmed Active/Successful, modified02:37:30Z. No deployment or product edit is authorized.

## Execution

1. Reuse `scripts/e2e-friends-owned-public.mjs --under13-auth` and its existing three genuine synthetic-account fixtures. The runner's old hard-coded API metadata is stale; replace only the API-only metadata read with direct deployed Lambda configuration. Leave test assertions, UI binding and cleanup unchanged.
2. Exercise the existing16 expected HTTP responses: fresh/existing live users200; own rights and two opposite age-band audits populated before under-13 erasure; original JWT GET and adult-age PUT401; exact absent data before/after both denied requests. No fake authentication, clock, data-state bypass or new simulation.
3. Verify exact owned cleanup and unchanged notification flagsOFF. Record installed results against the requested SHA; screenshot N/A because this is API-only. No browser, fleet claim, UI, gallery,0.1.4 wording or unrelated API checks.
4. Update this plan and Bead, relevant native evidence, commit/push the coherent runner metadata/documentation change, and report exact results. Close only after cleanup and result collection. Retain prior required acceptance rows; do not reinterpret older UI evidence as this API run.

## Current state

**PASS: all16 expected HTTP responses matched the installed API at21:45:03–21:45:32 ET.** There were14 successful200s and two401 denials using the same original token. Own rights and two distinct adult→teen/teen→adult audits were populated before erasure. Cognito, athlete, identity, email, social and activity data were absent before replay and after each denied request. Fresh/existing users retained200 with stable identities.

Cleanup passed: all3 owned identities and22 exact registered keys read absent; owned partitions empty; email/SMS flags remainedOFF; errors empty. No other actors, global ledger, browser, hardware, UI, gallery, product source or deployed API was changed. No repeat run is needed.

The exact requested code hash and full revision matched direct Lambda reads before, during and after the run, Active/Successful. Job `bash-1485` exited0 and was collected. Syntax and diff checks passed. Only API-only test metadata changed: it now reads the installed function instead of reporting the old hard-coded service receipt. Test assertions, fixture setup and cleanup were not changed.

Private evidence: `.tmp/friends-under13-A16-20261205-2145/result.json`, `controller.log`, `deployment-before.json`, `deployment-after.json`. These raw account details are not committed. Backend2 confirmed the same receipt and no further API deployment pending. PASS and exact cleanup were sent to C4 (`65cb7859`) and backend2 (`0c2963b5`).

Native acceptance record: this session's existing `under13-rights-audit-erasure` row is freshly installed-PASS at revision409976, current build `api:1wSV+I93nXOQ:30840e79`. All22 required rows, expectations, references and evidence levels were retained. Only this one row is current;21 unrelated results remain historical/stale. This is not UI, golden or combined-release acceptance.

Technical execution and cleanup are complete. `da54-26q` records the delivery/closure state; branch history records the exact metadata/documentation commit. Final handoff goes to C4 and backend2. Disarm the task timer when that handoff is sent. No further actors or repeat passing checks are needed.
