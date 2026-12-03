# Genuine staged login observer diagnosis — 2026-12-02 21:26 ET

## Exact observed failure
First real run exited1: PASS check1, FAIL check2, oracle1/4. Safe result records token endpoint HTTP200 with parseFailed:true, zero page/console errors and browserConnectionClosed:true. Failure stage was returned-menu. The prepared runner reached its exact callback target and awaited auth.signedIn successfully before check2. No paid/profile checks ran.

## Expected behavior
Keep all four genuine login checks: real Settings/Cognito/PKCE, live code exchange with ID/access/Bearer tokens, exact target/paid rendered menu, completed real dev3 backend profile and zero errors. No fixture-token injection, new account, profile writes, fabricated response or navigation interception.

## Execution path
Real Settings sign-in -> Cognito owned client5mu/S256 -> existing dev3 form submission -> real shared callback -> token HTTP200 -> returned target/auth.signedIn -> Node response.json observer reports parseFailed -> check2 stops the remaining checks.

## Most likely root cause
A private observer failure, not an established product failure. The CDP-side response-body reader is likely unavailable across callback document navigation. Exact low-level cause is unknown because raw errors are deliberately suppressed. HTTP200 plus genuine returned signedIn distinguish it from a failed login. The website provider stores ID+refresh only, so reading localStorage would not preserve the original access-token assertion.

## Alternative hypotheses
Unexpected token-response JSON is possible but less likely because the real SDK accepted the session. Wrong credentials, callback, client or PKCE are contradicted by check1, HTTP200 and signedIn. Paid/dev3 profile correctness remains unknown, not assumed.

## Why previous fixes failed
No login fix has been attempted. Original prepared observer assumed the remote CDP response body survives navigation. Do not replace the requirement with HTTP200 alone or fabricate missing fields.

## Minimal reproduction and unknowns
One actual hosted login reproduced the failure; its result/log/screens remain under staged-7846600-2026-12-03T02-23-06-324Z. Exact response-reader failure classification is unknown and not necessary to weaken or bypass anything. Existing SDK stores no accessToken, so that is not a sufficient alternate observation.

## Proposed verification and recommended fix
Use one read-only browser fetch observer installed before document scripts. Call the real original fetch with unchanged arguments, clone only the real token response for the exact existing ID/access/Bearer checks, send only safe booleans/status to Pico, and return the SAME original Response unchanged to the SDK. No route fulfillment, response replacement, navigation interception or token writes. Reading the clone before returning prevents the callback navigation from racing the observer. Rerun the same four checks once on the assigned slot; preserve the first failure and report actual outcomes before BROWSERFREE.

## Debugging record
Problem: genuine staged-login observer cannot read the live response body after callback navigation.
Observed symptom: HTTP200/parseFailed, returned signedIn, oracle1/4, zeroerrors.
Root cause: observer timing/transport is most likely; exact protocol cause not asserted.
Evidence: safe first result and runner execution order; provider storage omits accessToken.
Failed approaches: original Node response.json observer; no product fix attempted.
Corrective action: read-only early browser Response.clone observer, original network/Response unchanged.
Verification test: one unchanged full four-check genuine existing-dev3 login.
Related files/components: .tmp/real-menu-signin.mjs; first safe result/log/screens.
Remaining uncertainty at the first attempt: actual paid profile/dev flags and full four-check rerun result.

## Actual rerun outcome

The unchanged four-check real-account journey passed4/4 at21:29 ET on the exact staged784/BPSfkvfe target. The real exchange provided ID/access/Bearer tokens; the exact returned menu rendered signed-in paid; actual backend profile was adult with handle/rights complete, API and game developer flags true, no setup open, and zero page/console errors. Safe result/profile and all four screenshots are preserved in `../attempt2-pass/`. Browser returned to Release. No product fix, response replacement, profile write or fixture-token injection was used. Exact CDP protocol cause remains unasserted; the successful minimal observer correction supports the timing diagnosis.
