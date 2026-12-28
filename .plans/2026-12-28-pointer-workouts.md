# Mouse and touch workouts — l2ip5 / #2540

In progress. Derrick approved December 28 at 2:29 PM ET. Owner and acceptance tracker: pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. Base: 698e1003. Next check: select Mouse and reach Home without a warning or calibration, then start a Right workout.

UI coder e5be3b1a-5a6d-4e1b-8bff-b31982d13096 verified running: remove setup warning and restrict mouse Preview to Left or Right on feat/pointer28-ui. Lead owns assembly and actual game checks. Worker settled: 5078723, tree c829dda3, clean and pushed. Supplier contract passed 1/1. Pinned in assembly; onboarding, free comfort and Preview model tests passed 79/79. Mouse forces one arm in Preview; touch allows Off. Hosted gameplay and real-build checks remain open.

Host coder ba204cb0-0f3d-43f6-bed4-11581e7cb0c6 verified running: connect workout admission and playOptions.pointerMode, replace obsolete mouse warning tests and repair menu-hands boundary. Lead owns runtime input and scoring integration.

Runtime checkpoint: hosted Play samples projected mouse/touch wrists through the shared evidence contract. Five source tests passed for split ownership, crossing, cancellation, disposal and selected-arm movement. Initial development build 2i420vgr compiled before the playlist webcam handoff exclusion. Rebuild after host changes for real browser checks. No athlete-flow pass yet.

### Built workout start diagnostic — BiQyv5ed

Host worker settled at 573a8d77d. Assembly d2e861e22 and UI 5078723 passed Integration's isolated 426-test replay with the Account and Preview fixture patches. This did not exercise a browser workout.

Problem: Guest → Mouse or Touch → Home → Morning Run → Workout should start without camera access. Both desktop and Android-emulated portrait stalled on “Step into camera view” for 25 seconds. No media calls or page errors. Evidence: `.review/webcam27/pointer-BiQyv5ed/` desktop-failed.png and phone.json. Phone reported `paused_manual`, `media_lease_unavailable`, `touch:2:grid`, zero timeline and no equipment.

Root cause: assembly requests audio only, then sends the default Play request. Gameplay requestStart treats it as camera input. hasRequiredLeaseSnapshot requires camera in addition to audio, so Play pauses before countdown. Hosted readiness waits for countdown and presents a camera cue. A camera permission failure is ruled out by zero calls. Input selection is not the cause: correcting the emulated Android user agent changed Right to Off and selected touch but left the stall. No product fix attempted yet.

Verification test: distinguish the lease failure from a missing input sample by testing audio-only Play with explicit pointer input and unchanged camera input. Require camera Play to continue rejecting an audio-only lease. Then verify countdown, movement, scoring and no body prompt on Chip. Corrective action: identify pointer Play explicitly in the start contract and lease policy, retaining ordinary flat scoring and real audio ownership. Remaining uncertainty: actual hits and resume after startup.

## Goal and tasks
1. Trace setup, Preview and live workout input. Remove the browse-only restriction without changing account checks.
2. In the shared UI and assembly, require Left or Right for mouse (default Right). On portrait touch, let both fingers control their respective halves simultaneously, or use the whole screen for the selected arm. Drive actual sabers, gloves and guards. No changes to scoring, tracking, streaks, calories, webcam or VR.
3. Exercise the real build with silent charts, desktop mouse and portrait touch. Compare against approved baseline and unchanged desktop/IWER states. Tracker keys: pointer-mouse, pointer-touch, pointer-parity, pointer-installed. No mockup.
4. Update the README, run fresh artifact review, get Coordinator GO and hand off to Integration for Latest Game only. Repeat the athlete journeys there and record results before closure.

### Entry diagnostic
Problem: signed-in selection tests expected birthday, handle or rights but got [] at integration-calibration-app.test.js:187. Guest entry passed. Direct fixture reproduction exposed “syncGameWeight is not defined” in the caught notice. Selection calls finishInputSetup then applyAthlete, which calls syncGameWeight before any route change. The isolated host omitted that unrelated dependency. Account rejection and delayed routing cannot explain this synchronous error. No earlier fix attempted. Supply the missing host double, then check all three destinations and Guest again. The setup route itself also refreshes during account loading; distinguish that repaint from an extra screen. After supplying the missing double, 5/5 focused integration-calibration-app source tests passed for direct Guest entry and signed-in prerequisites. Real build still unverified. Next: connect Preview and hosted Play to pointer input.

References: assembly verification standard and release process, December 28 approval in aerobeat-web-assembly-l2ip5. No RC or Live promotion.
