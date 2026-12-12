# Latest pipeline

Keeps two public review pages always on the newest pushes, then tests them and tells the owning Lead
when a test changes state. Plan: `.plans/2026-12-11-latest-pipeline.md` (Bead `aerobeat-web-assembly-xkerj`).

| Page | Source |
|---|---|
| https://www.aerobeat-workouts.com/review/latest-game/integration.html | `menu-integration` branch + `aerobeat-web-ui` main |
| https://www.aerobeat-workouts.com/review/latest-ui/ | `menu-layouts` branch + `aerobeat-web-ui` main |

Both pages (hub cards say "untested" because a newly pushed build always starts untested) carry a small bottom-left label with the commits and build time. Until its tests finish, the label
reads "latest, tests running or pending". After the run it shows "latest — e2e N pass / M fail (time)". Hover
over the label to list the failing tests. Beside each entry, `latest.json` has the full SHAs of the build and
`status.json` has the last test result.

## Desktop faux VR

Add `?view=vr-desktop` (or `?vr=emulate`) to either URL, or tap "2D VR emulator" in the label. The page then
runs its real WebXR code inside an emulated Quest 3, so layout, curvature and scale match the headset. The
emulator is Meta's IWER (Immersive Web Emulation Runtime) plus its DevUI control overlay.

- Enter VR the way a headset user would. Mock: pick VR, Next, then Enter VR. Game: pick VR (it goes straight
  into VR calibration).
- Drag with the left or right mouse button to look around.
- The right controller's laser follows the cursor. A plain click pulls its trigger.
- "Emulator controls" (top right) shows the controller panels and handles. The small icon toolbar at the top
  centre always stays visible because it holds the emulator's Exit VR and pointer-lock buttons.

On a real headset, open the URL without the query.

## Pieces

- `watch.sh` (runs on pico, the only host with the AWS publishing profile):
  - `deploy-loop` checks the three branch heads every minute, builds a change on Spark-D, and publishes it
    to its own prefix (no deletes, entry HTML last, invalidates only that prefix).
  - `test-loop` runs the existing e2e suites on Spark-D against each new deploy and each new release
    candidate, then messages owners when a test changes state.
- `spark/latest-worker.sh` (copied to Spark-D by `watch.sh`) does the builds and test runs:
  - builds run on CPUs 16–19, nice 10, 8 GiB;
  - browsers take the shared `~/.aerobeat-sparkrun.lock`.
- `xr-emulator/` holds the IWER + DevUI bundle and `loader.js` behind the faux VR mode.

## Operate

- Services:
  - `systemctl --user status|stop|start aerobeat-latest-deploy aerobeat-latest-test` on pico.
  - Logs are in `~/.cache/aerobeat-latest/{deploy,test}.log`.
  - Every message sent is in `messages.log`.
  - Run folders are under `runs/`.
- Lend the Spark-D browser lock to another team until a given time:
  `date -d '16:25' +%s > ~/.cache/aerobeat-latest/pause-until`.
- Freeze both pages while a Lead captures against them (deploys resume after):
  `date -d '20:55' +%s > ~/.cache/aerobeat-latest/hold-deploys-until`.
- Force a cycle: `scripts/latest/watch.sh deploy-once game|mock`, `scripts/latest/watch.sh test-once game|mock`.

## Rules the notifications follow

- Tests always run against the newest deploy. A deploy replaced before its test run started is skipped, not
  tested later; the label shows "tests running or pending" until the newest build's run finishes.

- A test counts as failed only if it also fails on an immediate retry.
- Messages go out only when a test changes state (pass→fail, fail→pass, or a first-ever failure). There is one
  batched message per tested build to each owner, plus one summary line to the AeroBeat Coordinator (C4).
- Owners:
  - game and RCs: menu integration Lead
  - mock: menu layouts Lead
  - UI Lead: added when the UI commit moved
  - VR gameplay Lead: added for new VR failures
- A failed build is reported once. The previous good build stays live.
