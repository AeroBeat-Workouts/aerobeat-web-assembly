# Theme kit checkpoint — December 2, 13:49 ET

Approved parent: `.plans/2026-12-01-theme-kit.md`. Same Task Lead session-92c70166-d9d1-4bfd-bc39-71e66ccde096; Coordinator session-43415b9f-d800-4133-977e-393b093a76a8. This is a non-terminal checkpoint, not a release claim.

## Current product state

- Winter main `1025e0c`: panorama v2, floor rings fixed, no-UI preview; menu canvases reduced2x→1.5x and manifest/download arithmetic validated. Whole-page memory on this newest snapshot NOT measured yet. Earlier Winter `0497a3f` passed npm test, contrast (88 lines ≥5.29:1;24edges ≥3.37:1), two22-state candidate-golden runs (0.39–0.74%); these are software local-built, not installed acceptance.
- Pipeline branch `theme-kit-pipeline` latest observed `9658af4` includes whole-page GPU meter `8e65a53` and generic E2E repair. Old generic runner `18d0ec2` crashed on undefined target.right and has no valid full E2E verdict. Corrected runner not yet verified. Branch remains unmerged.
- Coordinator ruled96MiB covers ALL scene textures including menu canvases. Meter now gates actual device texture allocation; scenery-only sums diagnostic. Bead qoql remains open until real measurement and legibility/goldens.
- Winter v2 reviewer resolved zenith wedge, sky block, ghost NE forest, open-water pool, floor rings and preview names/UI. Two demonstrated small defects remain: residual ghost/partial west facades -58..-37°, and hard-edged rectangular frozen channel. Repaint needed; no clone/paste. Preview finding withdrawn: current docs already require no UI.
- New Year's panorama main `5dfc9ff` has bounded screenshot-review GO WITH FOLLOW-UPS: no demonstrated blocker. Optional sky band/stale raw notes filed mxf5. Runtime motion/parallax not verified by screenshots.
- New Year's fitLine source fix still uncommitted at last observation. Remote QA snapshot base5dfc9ff + art.js SHA256 ed9c347a7a8a41b469e0ccb973bdf7f55f4335854756452dd0078424c840c9e9 + theme.json189472f691f368185a2501e765bcd4cd41cd9b33dfa4ea9995e30a81813c9592. Map to final commit only if bytes match.

## Live work and deadlines

- QA child `53e7d6b0-0a1b-4ad3-a3a9-7e842eb92869` owns spark-b software lane, own `~/theme-kit-check`. Latest NY snapshot test batch started13:48, hard stop14:04/cleanup14:05; allocation ends14:15. No GPU, no foreign processes touched. Parent must send release [complete] to chip Spark Center after cleanup. Old Winter results copied to `.review/spark-b-2026-12-02/`. Current latest Winter memory/text/goldens may NOT fit this slot; do not claim them passed.
- Panorama child `0d60c06e-52e1-4079-b67b-70f2e6f63fca` preparing only. Spark Center offered spark-c GPU14:00–14:45, shared with bsgen (~32GB). MUST WAIT explicit chip GO; work in `~/theme-kit-pano` using gpu.lock, hard stop14:40. Only repair west facades and bridge channel; v3 outputs `.winter-4k/W4s16v3*` and `.review/winter-holidays/v3/`. Do not stop bsgen or expect GRD-only on shared GPU.
- NY coder `71a72571-a975-4950-8f6d-e96c59b73d13` interrupted13:47 to cancel own queued pico browser work and commit coherent art/manifest with static checks only. Do not launch more pico browser work.
- Guide coder `d586a952-9523-43e4-8cbc-f733b7092290` owns generic E2E and NY tools/package additions; explicit-file commits only, preserve NY art worker changes. Guide cold-read2 had20 concrete issues; fixes largely committed but generic E2E pass still missing.
- Winter coder `a9dd1146-3360-4acd-9bf6-4e37d0805c1d` owns remaining provenance/evidence, not art resolution (completed by93a712ab). Original reviewer9b58d14c completed follow-up; no more review needed merely for paperwork.

Ordinary child messages queue until next turn; they do not steer an active turn. Avoid piling contradictory pin handoffs or assuming a queued cancellation took effect. Parent cannot see host processes inside PID sandbox; ps shows only isolated shell. Native child jobs can disappear across turns; remote PGID+owned timeout was used by QA to collect and clean without touching foreign jobs.

## Next executable steps

1. Collect NY results and spark-b cleanup/release on time; preserve partial evidence, no scope extension.
2. Wait explicit GPU GO, execute two local panorama repairs, cleanup own jobs before14:45.
3. Verify newest Winter texture allocation/text/goldens on an allocated browser lane; verify corrected generic E2E and NY committed fix.
4. Integrate v3 only if visibly better; do focused seam/preview checks, not full unrelated rerun loops.
5. Publish/retest through approved release lane, obtain Derrick candidate-golden/theme approval, merge pipeline/docs with integration owner, refresh acceptance rows and close only satisfied Beads.

Tracker owner same session. Historical seven-of-eleven count contains old snapshot evidence, not whole objective completion. No installed pilot acceptance yet. Goal stays active; hourly timer armed. Open Beads: snxb,tq9k,ue5k,10yc,upra,qoql,htep; nonblocking mxf5; 08ga/y53q owner follow-ups. All Bead IDs prefixed aerobeat-web-assembly-.

Contacts: local menu themes session-f68f86c2-3be7-4e7a-af0b-65670940c67e; menu integration session-4672642e-3b18-4eaa-b364-1df9269fb221; VR gameplay session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc; chip Spark Center session-0c20067c-e726-47ae-b07c-ffe81bedf425. No cookie authority.
