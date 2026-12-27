# Fever entry on low-end webcam phones

**In progress — aerobeat-web-assembly-ra5vg #2460**, linked to cuck7 #1822. Owner: Pico session-ca010869-8681-4c6d-8e62-e388edf20df5. Coordinator bb75 owns browser scheduling and GO. Goal cap: Maximum safe integer.

Dec 27, 2:27 PM ET: Derrick reported a hitch whenever Fever starts on a Moto G Power. Next check: compare frames around first and repeated ×8 entries on a CPU-throttled local Game webcam run, separating transition cost from normal play. No Pico browser. Wait for explicit Chip slot 2 clearance from bb75 after Daily and the queue (last listed: 4e22, 81cf, 5824). No headset use. QA 983ad2e4 and research a6c7de46 completed the trace and input checks below. Original Quest acceptance remains separate under web-ui/.plans/2026-12-17-fever-gameplay.md.

1. Filed and claimed ra5vg. Prepare the current Assembly build and existing input and trace tools in isolation from shared edits.
2. Profile entry, steady play and re-entry. Correlate CPU stacks, WebGL programs, texture uploads and allocations with frame times before choosing a fix.
3. Test the smallest measured fix. Preserve the exact look and timing; no delays or frame splitting. Document any changed lifecycle in the owning README.
4. Compare matched before/after frames and visuals, including Quest 90 fps (11.11 ms budget). Record evidence separately for mobile emulation and Quest. Obtain fresh artifact review and request GO before integration. Commit and push scoped changes only; coordinate tracker updates and closure after verification.

## Baseline — Dec 27, 2:34 PM ET

The isolated Vite integration build of Assembly 4e82c27bc with all 20 published supplier revisions produced the same integration-DSpinjqI.js bytes as Latest Game (SHA-256 57b75536fd2277084777f4d023a994825f573ee0d2754f6a2ffb69970e0e2c01). Scratch: `/media/derrick/gambit-sdxc/aerobeat-92/ra5vg/`. No browser run yet. Assembly app.js:839–852 passes intensity and beat phase to the theme, renderer and HUD. Renderer setFever only updates two existing values; downstream shaders, canvas painting, uploads and theme work remain unmeasured.

Both workers finished. 5ba9 and QA found no timed ×8 marker in 19 Quest 2 frame captures. The one setFever CPU sample in 20261226-211300/s4-profile-6 has no state. Song-change timing cannot establish Fever performance. Research identified the local webcam score bot at c2dd45f67. Use Boxing A without forced Fever to attempt repeated entries, verifying actual transitions. Synthetic landmarks bypass inference; do not treat this as handset or installed timing.

## Ready for local profiling — Dec 27, 3:25 PM ET

Score planner 15/15 and Assembly Fever tests 2/2 passed. Scratch `scripts/score-bot/run.mjs` and `chip/run-mixed.sh` passed syntax checks. The runner uses a 390×844 Android viewport at 2× pixel density, 4× CPU throttling, local synthetic routes and 640×360 webcam input. The playing route exposes the actual ×8 flag and intensity. Capture frame intervals separately from CPU/WebGL diagnostics and before/full/after screenshots. Require at least two observed entries. Check achieved grade separately from transitions.

Next: once cleared, stage the untouched baseline and runner in Chip scratch with the existing local fixture and dependencies. Verify navigation and actual ×8 entries before interpreting timings. No product edit or causal conclusion yet.

References: Assembly verification standard and release process; existing Fever plan. Acceptance keys: fever-mobile-entry, fever-quest-entry under the owner session. No rollout or original Quest signoff implied.
