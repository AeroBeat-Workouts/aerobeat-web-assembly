# Recording QA: remote request namespace

Observed2026-12-03 20:52ET, frozen33c5d6eb, actual-backend paired journey on independently verified Spark-B.

## Exact observed failure

`route.fetch: connect ECONNREFUSED 127.0.0.1:43374` at scripts/e2e-integration.mjs1557, forwarding the first explicit front-camera POST /v1/workout-recordings/sessions. The process exited1. Native setup, camera/CV and explicit consent checks had progressed; paired capture was not reached. This is a runner transport failure, not demonstrated product/API rejection.

## Expected behavior

Forward unchanged camera requests to the actual handler on Pico through the existing reverse tunnel. Browser-facing origin is localhost5173; the driver-local listener is127.0.0.1:43374. Keep both meanings distinct.

## Execution path

Explicit Enable → real client API request → Playwright route callback → route.fetch with pairedBackend.origin → connected BrowserServer's API request context on Spark → Spark loopback43374 (not listening) → refused connection → unhandled route exception. Static page loading uses Spark5173→Pico43374 and works.

## Most likely root cause, now confirmed

route.fetch executes in the connected browser server's network namespace, not the Pico JavaScript driver's namespace. The runner incorrectly supplies Pico's loopback listener. Independent bounded probe on this exact live browser: context.request GET127.0.0.1:43437 returned200 `Running`; Pico's ordinary fetch to the SAME port returnedECONNREFUSED.43437 is the verified private browser-server listener on Spark. Existing contexts were0; probe created and closed one empty context.

## Alternative hypotheses

1. API server crashed first: contradicted by the independent namespace probe, prior anonymous401/Pro200/list3 startup check and working static reverse forwarding. Could explain some other failure, not this address selection.
2. SSH tunnel absent: contradicted by actual page loads and independent forwarded browser verification.
3. Auth/CORS/product rejection: no actual handler response was received; these remain later checks, not the observed refusal.

## Why previous fixes did not cover this

Serialized native setup addresses earlier focus contention. This run passed native Allow-camera and reached a later, previously unexercised forwarding boundary. More setup delays cannot fix the wrong loopback namespace. The old camera-focus root cause is not declared proven or fully resolved.

## Unknowns

Whether side setup, VR start, capture, upload and finalize pass after forwarding works. Resolve with the same actual paired journey; do not waive assertions. No natural-completion or new-policy acceptance is claimed.

## Minimal reproduction

Run a connected remote BrowserServer with its page origin forwarded5173→Pico43374; use route.fetch with127.0.0.1:43374. It fails because that URL is interpreted on Spark. Local browser and driver sharing a namespace can conceal the bug.

## Proposed verification

The namespace probe above distinguishes the cause without changing the product. After correction, rerun the existing remote paired journey: first camera creation and subsequent actual API checks must reach the handler, while driver-side auth/limits checks keep using Pico's local listener.

## Recommended fix

Retain pairedBackend.origin for driver-local fetches. Add browserOrigin from the existing AEROBEAT_E2E_BROWSER_ORIGIN selection and use it ONLY for route.fetch forwarding. No new API, server, copied state machine, assertion waiver or test framework. Syntax-check and rerun the existing actual-backend startup and remote paired checks.

## Debugging record

Problem: remote paired runner sends API forwarding to wrong loopback namespace.
Observed symptom: first consent POST exits with ECONNREFUSED127.0.0.1:43374.
Root cause: connected route.fetch runs on Spark, but URL names Pico's local port.
Evidence: remote request43437=200 Running; driver fetch43437=ECONNREFUSED; actual static reverse forwarding works.
Failed approaches: serial setup fixes an earlier phase, not API namespace.
Corrective action: separate driver-local and browser-facing existing origins.
Verification test: same remote actual-backend paired journey, unchanged product/assertions.
Related files/components: scripts/e2e-integration.mjs startServer and forwardActual; existing SSH reverse5173→43374.
Remaining uncertainty: all downstream paired/natural/failure flows still need real checks.
