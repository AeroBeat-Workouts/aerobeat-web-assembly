# Hazard feedback review page

Status: source implementation ready for built QA; not accepted or published.
Owner: pico/session-06f3d9d1-7928-4bf7-9598-040351850733.
Bead: aerobeat-web-assembly-8t3we (assigned to owner).
Branch: review/06f3-hazard-feedback, base c480f087b.

## Current decision
Build the smallest standalone real-game page, following knee-tuning. Derrick requested desktop and VR testing without hunting songs. Use a short silent synthetic chart with early walls, bombs, Boxing squat/weave and hits. Offer Flow/Boxing and one-handed off/LEFT/RIGHT. Allow Boxing lane changes both directions. Do not publish without Coordinator arrangement.

## Tasks
1. Implement page, chart and Vite entry using existing game services, renderer and feedback.
2. Run existing relevant tests plus a real built desktop and IWER flow; capture screenshots. Physical Quest results remain untested.
3. Fresh independent review of built page and evidence. Fix concrete in-scope issues.
4. Document controls and limits in README, commit and push. Send Coordinator review URL and exact evidence.

## Source checkpoint
- Implemented the standalone entry, real service graph, native content loader, silent PCM clock, native one-handed modifiers and genuine XR startup. Desktop supplies body landmarks, not injected score outcomes.
- README documents controls, timings and limits. Registered six focused regressions in the unit command.
- Focused hazard/feedback/early-spawn/lane-final/knee suites: 45/45 passed. Latest focused hazard rerun: 6/6 passed. New modules and Vite config pass `node --check`; `git diff --check` and import gate pass.
- Full `npm run check` is not green. JSDoc gate reports existing files only after new-file fixes; component gate reports existing knee-tuning and integration-shared-ui controls; docs gate cannot open missing `docs/aerobeat-backup.md`. Source console gate passed and explicitly skipped browser checks.
- Authored-transition suite: 66 passed, 4 failed, 1 skipped. Failures involve existing host fixtures reading an undefined `station` in `playLibrarySong`; no baseline rerun establishes whether they predate this branch. Existing transition source was not changed.
- Supplier install succeeded. Its unrelated package-lock changes were discarded.
- No build or browser ran on Pico, per assignment. Desktop collision outcomes, renderer visuals, XR startup/calibration/controller actions and actual lane turns still require Spark B built QA. Fresh independent built-artifact review remains pending with the Coordinator. Physical Quest and audible muffling remain untested.

## Resume / built QA
1. Stage integration suppliers in an isolated Spark checkout, then run `npx vite build -c vite.hazard-feedback.config.js`. Serve `dist-hazard-feedback` and open `hazard-feedback.html` using the existing approved runner.
2. Desktop: start Flow with hand Off and deliberate contact; inspect real wall/bomb feedback at 5/7/10/12/17 s, then restart with Avoid. Switch Boxing and inspect squat/weaves at 5/10/15 s and normal hits. Verify repeated restart, Stop and LEFT/RIGHT.
3. IWER: use genuine Play in VR, calibrate tracked input, then Boxing Off. Observe left/right lane changes ending at 22.5/32.5 s. Repeat LEFT and RIGHT for native chosen-hand final hits. Exercise A restart, B mode, X hand and Y exit; confirm desktop contact cannot move tracked input.
4. Capture screenshots and functional results, update parent tracker rows, and run the fresh independent review. Report concrete source defects back to the implementation Lead; do not claim source tests as built acceptance.

## Native QA runner follow-up
- Coordinator requested a bounded Playwright runner, not browser execution on Pico. Added `scripts/qa-hazard-feedback.mjs`, following the free-comfort IWER setup/framebuffer capture but using this page's real controls and native read-only gameplay snapshots.
- Covers desktop Flow contact/avoid walls and bombs, Boxing squat and both weaves, LEFT/RIGHT, restart and Stop. IWER covers genuine native calibration/play, both Boxing lane cuts, and A/B/X/Y controls. No clock seek or injected outcome path exists. External requests are blocked; local generated silent WAV/chart remain available.
- README records command/environment. Syntax and whitespace checks are source-only; parent must run the built runner on Spark B and review screenshots. Fresh built-artifact review and acceptance remain owned by the Coordinator.

## Evidence and boundaries
Acceptance tracker owner is the session above; row keys hazard.desktop and hazard.xr. No approved visual mockup; knee-tuning is an architecture reference, not a pixel golden. Spark B slot 2 under bb75 claim c25c719e is approved, one serial browser, isolated 8G scope, D-Bus unset, load below 14. Coordinate runner usage with parent. Silent chart only; no music fetched or reconstructed. No unrelated product or pricing changes.
