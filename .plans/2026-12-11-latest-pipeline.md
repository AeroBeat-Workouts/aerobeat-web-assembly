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

Each page shows a small bottom-left label: `latest, untested — <commits> · built <time>`. `latest.json` beside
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

- Start: `tmux new -d -s aerobeat-latest-deploy scripts/latest/watch.sh deploy-loop` and the same for `test-loop`.
  Logs: `~/.cache/aerobeat-latest/*.log`; runs: `~/.cache/aerobeat-latest/runs/<stamp>-<kind>/`.
- Force one cycle: `scripts/latest/watch.sh deploy-once game|mock`, `test-once game|mock|rc <url>`.
- State: `~/.cache/aerobeat-latest/{game,mock}.{deployed,tested,state.tsv,lastgood}`.

## Status

- [x] 1 Plan + Bead
- [ ] 2 Watcher builds and publishes both URLs (first manual deploy 13:16–13:18 OK; loop not started yet)
- [ ] 3 E2E after each deploy + state-change notifications
- [ ] 4 Proof with a real UI push, fresh reviewers, docs, report to C4

## Log

- 12:10 C4: dedicated `/review/latest-game/`, 4 hub cards, Spark-D CPUs 16–19.
- 13:18 First publish: game ca903ee2 + UI a2ceca28; mock 9b8ebd20 + UI a2ceca28. Both 200, correct MIME.
