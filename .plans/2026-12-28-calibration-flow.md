# Calibration flow — Dec 28

**3:55 PM ET Dec 29 — 6wvii source only.** Fresh measurements hold completion for one second before automatic return (3d8c3d23f). Saved headset restore stays silent for the first second (53dd7bcc8). All 132 onboarding, calibration app and Continue tests passed, including the 999/1000 ms boundary. Next: check the outgoing fade and Home handoff in the actual build before integration.

Owner: pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. After P1 installs, start with 6wvii (#2519), then l9h7v (#2521), then 9n8ib (#2520). No installation without bb75 GO through 81cf. No release changes.

**3:43 PM ET Dec 29 — 6wvii source only.** Pushed the three grip prompts and removed the extra remeasure and blocked-camera lines in b4ccdedd3. Seven wider test failures came from the isolated app test missing the new prompt helper. Loading the same helper as the app fixed all seven. Onboarding, calibration app and Continue: 130/130. Next: time the saved headset restore and fresh completion in the setup poll, then verify the actual panel transition in a build. No Latest handoff yet.

**1:03 PM ET baseline captured.** On local DLPCWzas, Guest XR permission denial and a synthetic signed-in GET /v1/friends/me 503 after webcam measurement both showed yellow notices above the panel at (800,75) in a 1600×1000 viewport. The second left the athlete on Calibration complete with Continue instead of Home. Inspected `guest-blocked-xr-notice.png` and `synthetic-webcam-503-notice.png` in `cal-errors-DLPCWzas`. Both errors were injected locally, not service incidents. Next: implement the prompt and completion changes after P1 installs. Prepare checks while the P1 proof waits. No real credentials. QA worker 89815272-7483-4c31-9ac6-e70ce53d8653 verified running at 12:55 PM ET: adapt the existing local browser check for both failures. Lead owns execution and screenshots.

1. 6wvii: use the three exact headset prompts from the ticket. Remove the remeasure suffix and the blocked webcam privacy line. Keep quick restores silent; delay the tracking notice about one second. Hold fresh completion about one second, then fade the panel before Home on VR, AR and webcam. Preserve webcam pose wording and controller logic.
2. l9h7v: allow free AR including surroundings. Remove network waits between calibration and Home. Keep account rights checks at Add Song, per-upload attestations and unrelated Pro protections.
3. 9n8ib: keep failure reason, Retry and Back inside the calibration panel until acted on. Exercise blocked entry, unavailable cameras and model failures.

Update README and focused tests. Verify local IWER and desktop/phone flows with timing and screenshots, request fresh review, then verify Latest after integration. Record actual results separately from source tests.
