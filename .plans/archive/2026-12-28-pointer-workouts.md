# Mouse and touch workouts — l2ip5 / #2540

Complete on Latest Game, December 28 at 8:10 PM ET. Derrick approved at 2:29 PM ET. Owner and acceptance tracker: pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. Coordinator GO at 7:51 PM ET. Integration Lead 81cf installed Assembly 9019815b2, UI 5078723, contracts 3356d2c4 and gameplay 9319f08a.

Installed CYQYgmpj passed 4/4 Guest journeys with a silent synthetic chart. Mouse Right and Left, portrait split touch and touch Right reached Home without warning or calibration, then scored 7, 6, 6 and 7 hits respectively. Zero camera calls. Mouse Left and touch Right paused and resumed with visible HUD and 5 and 4 new hits respectively. Touch was Android-emulated Chromium, not a physical phone. Chip slot 2 admission 0.04, samples 0.04–1.43. See `.review/webcam27/pointer-CYQYgmpj/` and `pointer-installed-CYQYgmpj.log` for post-resume hits.

Staged CYQYgmpj passed 2/2 on Chip slot 2 at 8:06 PM ET. Mouse Left and portrait touch Right both regained the score panel and Pause button. Both scored new hits at 11, 12, 13 and 14 seconds with no camera requests. Admission 0.11, samples 0.11–0.42. See `.review/webcam27/pointer-stage-CYQYgmpj/`. Latest Game served the identical script (SHA-256 a38bfeda6db5617d1f0ebb30b83d62082fcd24dce00cde7b9367a174d9733465) at 8:08 PM ET. Physical rapid-tap follow-up: laghs / #2562.

Fresh workout QA 1fe5b194-495e-469a-b039-2b62ac60f7f8 reviewed all 11 local traces and representative game screenshots. GO with follow-ups: rapid taps (laghs) and HUD return after Resume. The first Right resumed frame was too early to establish HUD return. No product change requested.

### Local acceptance — December 28, 7:49 PM ET

Mouse Right and Left, portrait split, Left and Right all scored Flow and Boxing guards. Touch Left and Right each paused and resumed without camera access. The immediate tap after a continuous swipe emitted down and up inside Pause but no click in Chromium. A separate tap after 850 ms emitted click at the same coordinates and worked for both hands. No product delay was added. Follow-up laghs: check rapid taps on a physical phone. An immediate tap may need repeating. Verify there before changing how the game distinguishes a swipe from a tap.

Chip slot 2, one browser, limit 7: Preview admission 0.50, samples 0.78–0.91; Left resume and Right diagnostic 0.74, samples 0.41–0.81; Right resume and remaining three guards 0.41, samples 0.42–0.84. See pointer-parity.log, pointer-taps.log and pointer-arms.log in `.review/webcam27/`.

Parity reviewer 5dabf845-578a-42cc-bc2f-f12e1e910942 passed all 12 comparisons. Static UI interiors varied by at most two channel levels. Animated scenery, cursors and diagnostics varied. Approved 16:10 flat and VR JPEGs are structural references, not the same playlist or viewport. Fresh workout reviewer 1fe5b194-495e-469a-b039-2b62ac60f7f8 verified running to inspect the game captures, arm selection, hits, pause, guard and IWER traces.

### Local build 3MpQKzKO

Assembly 9019815b2 changes the pointer HUD caption to Pause. The focused caption check failed before the fix and passed for pointer and webcam afterward (2/2). Broader HUD and pointer tests passed 51/58. All seven failures also occur on the predecessor (45/52). Guest desktop and split touch scored Flow hits without media requests. Desktop Left paused and resumed. IWER kept both controllers. Evidence: `.review/webcam27/pointer-3MpQKzKO/`.

Matched Preview captures passed the interaction sequence on desktop, portrait and IWER. Against BKIgKnaH the largest per-frame share of pixels differing by more than 25 channel levels was 0.592%. Raw RGB differences reached 26.28%, not byte identity. QA 5dabf845-578a-42cc-bc2f-f12e1e910942 verified running to inspect these 12 pairs and approved Preview references for unintended changes.

### Chip diagnostic — December 28, 7:32 PM ET

Problem: the desktop synthetic Boxing case should reach Preview and score guards. Instead, after the playlist requests, `page.evaluate: Target page, context or browser has been closed` at pointer-check.mjs:111 masked the original error. The catch handler reads the closed page. The likely trigger is the one-second load check closing Chromium: load rose from 3.22 to 5.66 against the 4.5 limit. A browser crash is also possible; no memory kill appeared in the scope log. Earlier identity fixes did not address browser shutdown. At 7:33 PM ET the Coordinator clarified that these are functional checks and directed a limit of 7. The runner now logs admission and each load sample, closes at 7, and retains the original exception. Timing checks keep their 4.5 limit. The synthetic paid fixture and touch resume remain unverified.

### Synthetic Boxing preparation — 7:39 PM ET

Problem: synthetic paid Desktop → Boxing → Workout should load song0 and score a guard. Instead, `pointer-boxing7.log:62–66` reports POST /v1/picks followed by `Failed to fetch` at “Preparing song on server…”. Guest Flow uses a GET. The paid fixture now reaches Preview but falls through to pair28.mjs:10, which aborts every POST locally. This is not a product or permission failure. Activity also aborts but does not prepare songs. Follow current-flat.mjs:156 for a local synthetic pick response bound to song0 and its package hash. Check that the game requests the package and scores the authored guard. Keep all other writes offline. Touch resume is independent.

The pick response worked (`pointer-boxing8.log:60`). Download still failed because song-fixture.cjs:64 rejects every musicalVariants query. Direct checks returned 200 for all three plain song0 endpoints and undefined for each Boxing query. Serve the synthetic song0 Boxing profile from the same validated package and silent audio. Verify the package loads and scores guards; no production API change.

The first batch admitted at 1.81 and stopped at 7.07 during touch Right. Coordinator arranged a quiet slot. With profile responses, desktop Right and split portrait Boxing both scored guards (`pointer-boxing9.log`, admission 0.82, samples 0.70–0.85).

### Touch pause diagnostic

Portrait Right scored Flow hits but remained playing after Pause (`pointer-boxing8.log:191`, timeout after 25 seconds). Desktop Left paused correctly. The saber reached the caption in phone-right-failed.png. hands.js selects on click, not pointerdown. A missing compatibility click after continuous swipes or a hit target mismatch could explain this. Log down, release and click coordinates against Pause before changing product behavior. Compare a deliberate tap with the original immediate tap. Resume is not yet proven.

### Local build 1tB96_0R

Assembly 03dc7296c, Contracts 3356d2c4, Gameplay 9319f08a and UI 5078723 are pushed. Pointer Play now explicitly requires owned audio without camera. The Gameplay regression failed before the lease fix and passed afterward, including foreign-lease rejection. The contracts validator and five pointer input tests passed. The README explains split ownership and one-arm selection.

On Chip, Guest reached Home directly and started Flow without requesting camera access. Desktop defaulted to Right and cycled Left → Right → Left. Android-emulated portrait started with both wrists and kept their identities across the center. Mouse Left, touch Left and split touch each scored six hits after two initial misses. IWER entered play with two controllers and no pointer. Evidence: `.review/webcam27/pointer-1tB96_0R/` JSON and PNG captures. These are local-build results, not Latest or physical phone acceptance.

UI coder e5be3b1a-5a6d-4e1b-8bff-b31982d13096 verified running: remove setup warning and restrict mouse Preview to Left or Right on feat/pointer28-ui. Lead owns assembly and actual game checks. Worker settled: 5078723, tree c829dda3, clean and pushed. Supplier contract passed 1/1. Pinned in assembly; onboarding, free comfort and Preview model tests passed 79/79. Mouse forces one arm in Preview; touch allows Off. Hosted gameplay and real-build checks remain open.

Host coder ba204cb0-0f3d-43f6-bed4-11581e7cb0c6 verified running: connect workout admission and playOptions.pointerMode, replace obsolete mouse warning tests and repair menu-hands boundary. Lead owns runtime input and scoring integration.

Runtime checkpoint: hosted Play samples projected mouse/touch wrists through the shared evidence contract. Five source tests passed for split ownership, crossing, cancellation, disposal and selected-arm movement. Initial development build 2i420vgr compiled before the playlist webcam handoff exclusion. Rebuild after host changes for real browser checks. No athlete-flow pass yet.

### Pause instruction diagnostic

Problem: Guest → Touch → Home → Workout on 1tB96_0R shows “Hold T-pose to pause” instead of an actionable Pause button caption (phone-moved.png). The host passes only xr to the Playing view. playingModel in gameplay-v2.js treats every non-XR input as webcam. A camera fallback is unlikely: the session showed touch coordinates, real hits and no camera request. No previous caption fix. Test the same HUD with mouse, touch, webcam and XR to isolate the presenter. Pass the flat pointer mode from app.js and use “Pause” only there. Verify the existing button still works, including resume, in the build.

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
