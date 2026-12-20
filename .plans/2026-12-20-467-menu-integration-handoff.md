# Latest menu integration — December 20, 2026 rollover

**Resume at the XR results, not the build.** The two Game builds are ready. Neither candidate is published. Ask the Coordinator to route any outstanding replies to the successor. Do not rerun the builds or start an independent browser check while the XR owner is testing.

- Coordinator: `pico/session-bb753827-0df8-4e8c-ab91-f9a08e21b1d1`. Outgoing Lead and acceptance tracker: `pico/session-4672642e-3b18-4eaa-b364-1df9269fb221`. No automatic goal, ticket or tracker transfer. Coordinator handles rollover after Pico restart.
- Workspace `/home/derrick/.dsh/projects/aerobeat`. Active assembly plan `.plans/2026-12-11-shared-screens-release-candidate.md` at `9e9581d2` on `review/467-preview-renderer`, clean detached checkout `.intake467`. The shared `aerobeat-web-assembly-menu-integration` has unrelated dirty plans, hands/camera code and tests. Do not reset, stage them or push that tree wholesale.

## Published baseline

Rechecked `/home/derrick/.cache/aerobeat-latest/{game,mock}.deployed` at 11:21 AM ET. Both use UI `e3f410e3999a2dae25b1cce3a34b0cc97495593a`, not Game's baked UI `74202977`. Leave `frozen` and `pause-until` alone.

- Game `.avatar467-game` `c3c1899016a0de6ffe5a76d8ed259f41c979db20`, `integration-BDIvg9HV.js`, gameplay `27460161`, renderer `ba7833bd`, Aqua `0fc444d8`. Automatic 357 passed, 0 failed after VR retry. Next source checks 134/134, no manual play.
- Demo `.combined467-demo` `bb5ec9bcaac1d9cb8605d73315958ab5b98e6613`, `index-D5heqNCa.js`, published 8:48 AM ET. Both old and new runs had 277 passed and the same 14 failures (Preview, Home, text audit). See `0ruxr` and cache `runs/20261220-{044800,084916}-mock/status.json`. Do not republish unchanged.

## Pending work, in order

1. `pico/session-0b3dada8-2539-43c3-bd36-32de19a405b6` owns `5yftn` and `gev46`. Await matched XR measurements and angled IWER panel captures across four themes. Handoff message `13240270-04a4-4a63-8dbb-19d39d653718`. Spark-C root `/tmp/ab467-ar.OCDLC10I/build1/panels467.oVLwP1qF/aerobeat-web-assembly/`: `dist-base/integration.html` (`integration-BPOS3LZL.js`) and `dist-candidate/integration.html` (`integration-CqeYj_4Y.js`). Preserve scratch, sibling symlinks and Git alternates. Both Vite integration builds exited 0; see `.review/panels467/ab.log`. No measured win yet.
2. Same Game, renderer, shaders and depth. Candidate `.review/panels467/ui` `f53b8953c280b995de332968cfd0a5630fe4696c` is local only: deployed UI plus `4458df8` footer repaint and `f66bc36` sparse flat panel geometry. Aqua `447eb38789d96833e4c199d602ff8930431915e7` on `perf/sujsv-panels`. Coordinate durable pins with UI `pico/session-92c70166-d9d1-4bfd-bc39-71e66ccde096` and XR owner. Only if measurements are good and angled checks pass did Coordinator allow normal Latest process. Confirm Derrick approval, release controls, approved baseline and independent parity checks first. Verify both installed Demo and Game afterward. No RC, Live or promotion.
3. Separately await formal pushed shader SHA and before/after measurements from `pico/session-5ba9b6d3-929e-42a2-b3df-772acf81661a`. Do not chase or integrate exploratory `5941d1cd` on `perf/kft3r-song-prep-latest-r2`. Dry merge against Game flagged one Preview caller test conflict near line 431: retain named `prepareWorkoutSong` extraction and bind `menu` to null. Preserve Latest cache and Next behavior. Keep this change out of panel measurements.

## Retests already performed

- UI `gc1s.7` #415 / assembly `bludz` closed: Game More links use explicit Latest UI legal index pages. Earlier installed Game `dbcdbb24` passed 6/6 desktop and resized portrait documents (`.review/shell1`). Current retest under #1727: Guest Mouse, Demo and Game at desktop and phone widths, Settings → Data → More. All four journeys passed. Copyright, Terms and Privacy opened locally with HTTP 200 in 12/12 cases; Done restored More. Info opened. No production fallback, account write, native touch or physical device proof.
- Delete, Download and Sharing were visible and greyed out for Guest in all four journeys. Not clicked. This is intended for supported signed actions; hide only unsupported destinations. No duplicate privacy route. `0ruxr.44.6.4` Guest closed, not signed acceptance. Evidence `.review/settings1727-467/` (`run.log`, `check-*.png`, `doc-*.png`, `settings/measurements.json`). Independent review: 28 images, eight pairs, 656/656 tokens; framing, scenery, pointer and Info copy differences, not a golden pass. Tracker key `settings1727-guest-actions`; last snapshot 2/199 current, 70/199 ever, not transferable as new passes.
- #1733 `0fo2n` closed: served Terms/Privacy byte-matched Demo files (`.review/legal1733-467.pF1O4lp4/`). Reopen only for specific additional wording. #1724 and #1726 Guest checks closed.

## Open Beads and art coverage

Use assembly `bd list --assignee session-4672642e-3b18-4eaa-b364-1df9269fb221 --limit 0 --json` for full historical inventory. Reconcile ownership with Coordinator before claiming; ready does not mean cleared. Priority open scope:

- `0ruxr` #1380 integration; `dc445` #1883 Guest chart filtering 20→10, evidence `/mnt/dsh-volume/aerobeat-captures/dc445-467-nt5wPL/`; `ilkos` UI #412 signed awards held.
- `0ruxr.44.6` #1722 and `0ruxr.44.6.2` #1725 Multiplayer/linked-parent Family held. `0ruxr.29` #1479 off-menu NY only when cleared. `0ruxr.45` #436 eligible shared catalog only, no play. Signed `xyquq.3` held after four 403s; Derrick decision required. Do not retry denied requests or change sibling tickets.
- Derrick wants all playlist and song art served by AeroBeat. `.e5-recovery/covers/` sampled Demo Hero Showdown 4/4 PNG and Game Search 20/20 KTX2 HTTP 200. `.review/installed-covers467/` earlier Game Search 20 beatsaver + 20 daily HTTP 200; another run only daily because chart readiness failed. No missing/external image proven in those samples; not a catalog guarantee. File each confirmed miss for Spark repair with covers owner `pico/session-e5a42381-4b4d-4ec5-acb8-1ba73ec55cdb` and coordinate KTX2 with `pico/session-992441ca-a9bb-4f92-a9b7-2649d179e59b`.

## Browsers, claims and holds

No outgoing Lead browser, server, background job, child, held lock or personal claim remains. Leave Derrick's browser and lock state exactly unchanged. Last confirmed 10:43 AM ET: Coordinator owns CPU-only Spark-C `a783a362f8754f7c91a8687fc321441a` and Spark-D `ac984e43928f4cf89d4912c53bfe58e7`, 8 GiB each. Do not release. Reconfirm assignment and hostname before any use. Spark-C shared with covers and XR; Pico-side `exec 9>>/tmp/aerobeat-sparkc-browser.lock; flock -w 180 9` released naturally. Never remove locks. Spark-D only if assigned and correct lock confirmed. No Pico builds or browser.

No production or `/releases` probes, signed actions, Derrick account, Home left-panel interaction or edits, workouts, HUD replay, generation, submission, song replacement, purchases, account creation/deletion, Reset, Scheduler, Admin, NY reruns, manual webcam #1815 or Spider Dance `198f3`. Do not reuse old automation on Latest; particularly `.latest42-467/.tmp/runner467.mjs` deletes an account. Never serve `4ee7ac3d` or `f926c4a1`. No bypassing authorization or retrying denied actions.
