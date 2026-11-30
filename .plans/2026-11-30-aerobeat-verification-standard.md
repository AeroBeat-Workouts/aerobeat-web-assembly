# AeroBeat verification standard

Status: REQUIRED for every AeroBeat Task Lead slice, set by Derrick 2026-11-30. Owner: Pico (Coordinator, session-43415b9f).

## Why

Twice now a "verified" page failed for Derrick on first use: the Tailscale-only review link, and BeatSaver "Failed to fetch" on the published VR Visual Test. Both times the checks only loaded the page and never did what a user does.

## Rule 1: end-to-end tests of real user journeys

- Every slice that changes user-visible behaviour ships an automated end-to-end test that performs the real journey a human would, on the real build. For example: search BeatSaver, import a song, start Test, enter VR (emulated), hit a note, see the score.
- Run it against the deployed target the human will use, when one exists (for review pages, the public `https://www.aerobeat-workouts.com/review/...` URL, not a local server).
- "Page loads with no console errors" is not an end-to-end test.
- Network-dependent steps (BeatSaver, AWS API) are exercised for real, not mocked, in the published-target run.
- Report the test file, the command and its output in the [complete] message. A slice without them is not complete.

## Rule 2: visual checks against accepted goldens

- Visual states are captured as screenshots and compared pixel-wise against an accepted golden image. Default tolerance is 5% unless a tighter tolerance is set.
- A golden becomes "accepted" only when Derrick approves it. Until then, captures are candidates. Record them in a goldens folder with a manifest (state, viewport, build, date, status: candidate/accepted).
- Report diff metric and diff image per state. A visual check without a diff against a golden or candidate is not evidence.
- When behaviour changes intentionally, update the golden and note it as a candidate for Derrick's re-approval.

## How the Coordinator applies it

- Every Task Lead assignment includes this file.
- [complete] reports are rejected without the end-to-end test output and, for visual work, golden diffs.
- Golden candidates are batched for Derrick's approval.
