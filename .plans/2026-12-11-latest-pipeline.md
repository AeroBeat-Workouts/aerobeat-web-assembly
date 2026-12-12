# Automatic "latest" pipeline (game + UI review)

Owner: Task Lead pico/session-872cbe6e-160d-4704-b373-5e13d75b477b, under C4 (pico/session-43415b9f-d800-4133-977e-393b093a76a8).
Bead: `aerobeat-web-assembly-xkerj`. Approved by Derrick 2026-12-11 11:50 via C4.

## Why

Derrick gives feedback continuously. He should always be able to open the newest game and the newest UI review
mock without asking anyone. Leads should learn quickly when the newest push breaks a build or an e2e test,
instead of finding out at a release candidate.

## What it does

| URL | Built from | Entry |
|---|---|---|
| https://www.aerobeat-workouts.com/review/latest-game/integration.html | `aerobeat-web-assembly` branch `menu-integration` + `aerobeat-web-ui` `main` (replaces the branch's frozen UI pin in a throwaway clone only) | `npx vite build --config vite.integration.config.js` (owner tooling) |
| https://www.aerobeat-workouts.com/review/latest-ui/ | `aerobeat-web-assembly` branch `menu-layouts` + `aerobeat-web-ui` `main` | `AEROBEAT_WEB_UI_ROOT=… node design/menu-layouts/build.mjs` (owner tooling) |

Each page shows a small bottom-left label with the commits, the build time (Eastern) and the last e2e
result (or "tests running or pending"). `latest.json` beside
each entry records the exact commits.

1. **Deploy loop** (`scripts/latest/watch.sh deploy-loop`, on pico). Every 60 s it reads the three branch heads.
   On a change it refreshes local Git mirrors, copies them to Spark-D, builds there, copies the build back,
   uploads it to its own prefix with correct content types (entry HTML last, no deletes), invalidates only that
   prefix and waits until the edge serves the new entry. A push typically appears in 2–4 minutes.
2. **Test loop** (`watch.sh test-loop`, on pico). When a deployed build has not been tested, it runs the existing
   e2e set on Spark-D against the public URL. It also tests each new release candidate under
   `/review/release/<v>/integration.html` once per distinct entry HTML.
   - Game: `scripts/e2e-integration.mjs` journeys `round5-first-vertical` VR (IWER), `round5-first-vertical`
     flat/mouse, `round5-startup` (fake webcam). Results from `metrics.json`.
   - Mock: `design/menu-layouts/tools/e2e.mjs` focused modes `--exit-camera-only`, `--preview35-home-only`,
     `--preview35-content-only`, `--preview37-only --preview37-motion-only`, `--text-audit34-only`.
     Results from the `ok`/`FAIL` lines.
3. **Notifications.** The pipeline keeps the last result of every test (suite + name). It sends a message only
   when a test changes state (pass→fail, or fail→pass), or a test that never ran before fails. One batched
   message per tested build goes to each owner, and a one-line summary goes to C4.
   - Game/RC → menu integration Lead 467; mock → menu layouts Lead 813; UI Lead 92 is added when the UI
     commit moved; VR gameplay Lead C19 is added for new VR failures.
   - A failed build is reported once per commit pair; the previous good build stays live.
   - Each message carries the failing tests, the commit range since the last all-green run, and the log folder.

## Boundaries

- Publishes only `review/latest-game/` and `review/latest-ui/` (agreed with publisher 6364 and C4, 12:10).
  The hub buttons are applied by 6364. RCs and every other page stay with their owners.
- AWS credentials stay on pico. Spark-D has no AWS access and no GitHub key; pico pushes Git mirrors to it.
- Spark-D, claim 91ba2be1 (C4): CPUs 16–19, nice 10, MemoryMax 8 GiB, inside user systemd units. Browsers take
  the shared host lock `~/.aerobeat-sparkrun.lock`, so they never overlap 813/f68 runs.

## Operating it

- Start/stop: `systemctl --user start|stop aerobeat-latest-deploy aerobeat-latest-test` (pico, unit files in
  `~/.config/systemd/user/`). Stop the test loop to hand the Spark-D browser lock to another team.
  Logs: `~/.cache/aerobeat-latest/*.log`; runs: `~/.cache/aerobeat-latest/runs/<stamp>-<kind>/`.
- Force one cycle: `scripts/latest/watch.sh deploy-once game|mock`, `test-once game|mock|rc <url>`.
- State: `~/.cache/aerobeat-latest/{game,mock}.{deployed,tested,state.tsv,lastgood}`.

## Status

- [x] 1 Plan + Bead
- [x] 2 Watcher builds and publishes both URLs (user systemd services `aerobeat-latest-deploy`/`-test` on pico since 13:50; hub has 4 cards since 13:30, applied by 6364)
- [x] 3 E2E after each deploy + state-change notifications (live since 14:00; RCs too; retry-once flaky guard)
- [x] 2b Desktop faux VR (`?view=vr-desktop`, IWER + DevUI, drag-look, Quest 3 FOV; handles hidden unless `?devui=1`)
- [x] 4 Proof with a real UI push, fresh reviewers (9 rounds, last: no further feedback), docs, report to C4

## Log

- 12:10 C4: dedicated `/review/latest-game/`, 4 hub cards, Spark-D CPUs 16–19.
- 13:18 First publish: game ca903ee2 + UI a2ceca28; mock 9b8ebd20 + UI a2ceca28. Both 200, correct MIME.
- 13:50 Loops started as user systemd services. First RC runs: 0.1.4 and 0.1.4-rc2.
- 14:07 Fixed pipeline faults found in the first real runs: build loop cleaned the checkout under a running
  test (tests now use their own checkout at the tested commit); RC driver now the RC's own assembly commit
  (read from the bundle's build stamp); mock test names included run-specific JSON (now cut at the payload).
- 15:13 Test loop paused for f68's exclusive Spark-D browser window (until 15:40).
- Known real failures reported to owners: webcam T-pose "genuinely measured" (game + RCs, 467); VR enter-vr
  readiness (driver guard, 467 diagnosed); mock Home chevron/wheel paint + Seated reversal (813).
- 16:05 Faux VR live (black-frame fix: IWER frameClearEnabled=false for on-demand renderers).
- 16:25 Fresh review round 1: pages/faux VR fine; 8 notes on messages/README applied (honest commit range,
  delivery result logged, RC identity, test status in label, README terms). Exit VR/footer overlap routed (467 fixed).
- 16:42 Webcam fixture switched to the approved held T-pose still (C4); T-pose steps now pass.
- 17:10 Self-inflicted 403 on status.json (label fetch) fixed with a placeholder per deploy; Leads told.
- 17:25 Derrick landed on the legacy mock menu: latest-ui had no review=home-v2. Injected default, then removed
  at 18:05 once 813's 5630767d made the shared Home unconditional. New pipeline guard
  `scripts/latest/checks/mock-home-guard.mjs` runs on every latest-ui deploy.
- 18:00 Fixed RC re-test loop (per-kind marker overwrote rc.tested).
- 18:43 Review round 2 fixes: pending label, build-failure message carries the compiler error and goes only to
  the owner of the repo that changed; faux VR no longer auto-clicks (enters via the page's own VR path).
- 19:05 Review round 3: messages trimmed to stable test names; label moves above emulator panels; docs.
- 19:05–21:13 Review rounds 3–6 fixes: stable short test names; label clears emulator panels (measured, only in XR);
  same-commit redeploy keeps the test result; UI Lead routing vs the latest tested build (e2e and build breaks);
  one timestamp for label and latest.json; deploy hold file for Lead captures.
- Shared Spark-D lock lending: `pause-until` (tests) and `hold-deploys-until` (pages) files; used for 813/f68
  windows 15:13–22:00. 21:50–22:15 pause for the Pico update (timers aerobeat-latest-pause2200/-resume2215).

## Resume point (21:35, before the 22:00 Pico DSH update)

- Done: milestones 1–3 live; faux VR live; fresh reviews rounds 1–7 applied (round 7: product Lead always told of a
  build break). Watchers run as user systemd services and survive the DSH restart.
- Timers: 21:50 stops the deploy loop and sets pause-until 22:15; 22:15 restarts it. Test loop honours pause-until.
- Next: after 22:15 confirm `systemctl --user is-active aerobeat-latest-deploy aerobeat-latest-test`, run one more
  fresh reviewer (round 8) on the live pages and post-21:35 messages; if no further feedback, report complete to C4
  and close Bead aerobeat-web-assembly-xkerj. Branch `latest-pipeline` on aerobeat-web-assembly holds all code.
- 22:15 Watchers resumed after the (deferred) Pico update window; both services active.
- 22:41 Review round 8: strip observed values from mock test names (fixed). 22:50 Round 9: no further change feedback.
- Status: complete. Real UI push proof: web-ui bc86233 pushed 16:16:43 → latest-game live 16:18:49, latest-ui live
  16:20:36, both tested; Leads notified on state change (messages.log).
