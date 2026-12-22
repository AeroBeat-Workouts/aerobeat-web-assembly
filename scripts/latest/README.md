# Latest pipeline

Keeps two public review pages always on the newest pushes, then tests them and tells the owning Lead
when a test changes state. Plan: `.plans/2026-12-11-latest-pipeline.md` (Bead `aerobeat-web-assembly-xkerj`).

| Page | Source |
|---|---|
| https://www.aerobeat-workouts.com/review/latest-game/integration.html | `menu-integration` branch + `aerobeat-web-ui` main |
| https://www.aerobeat-workouts.com/review/latest-ui/ | `menu-layouts` branch + `aerobeat-web-ui` main + installed Game renderer |

Demo follows the renderer commit in the installed Game’s `scripts/release-fingerprint.js`. Its deploy/test key is `menu-layouts renderer ui`, with UI last. A renderer-only change rebuilds Demo. Other Game changes do not. Missing pins stop the Demo build. The worker extracts that commit from the renderer mirror into a temporary directory and passes it as `AEROBEAT_WEB_RENDERER_ROOT`; the fallback sibling is untouched. Check `renderer` in Demo’s `latest.json` against the Game pin before a future candidate freeze. Keep that same pin in the frozen Assembly fingerprint, not renderer branch HEAD.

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

### One-time Demo renderer conversion

Run `bash scripts/latest/test-mock-pin.sh` for an offline rehearsal. For the actual conversion get publish clearance first. Verify the current Demo output matches the installed page, no deployment freeze is active, and the watched heads have not moved. Pause tests with `pause-until` and allow the current cycle to finish. Stop only the deploy service. Do not restart the test service: its startup stops remote tests.

- If Game changes too, first fetch the approved Assembly commit into the local Assembly mirror only. Run `bash scripts/latest/watch.sh install-game /absolute/path/to/tested-game FULL_ASSEMBLY_SHA FULL_UI_SHA`. Check the served Game entry and bundle before continuing. This is a forward install, not a Game rollback command.
- Demo must use the installed Game’s UI and renderer, even when the previous Demo used a different UI. `bash scripts/latest/watch.sh install-mock /absolute/path/to/tested-output` saves the previous Demo and served test status under `mock-rollback`, then publishes the prepared directory without a remote build. Include the loader, emulator, banner, `latest.json` and pending `status.json` in the tested output.
- To undo while still paused and stopped, run **`bash scripts/latest/watch.sh rollback-mock`**. It republishes the previous Demo and restores the old two-field key. It does not change Game or the worker checkout.
- Check the served entry, assets and metadata. Restart deploys only with the matching watcher (new version after install, original version after rollback) and clearance for automatic builds. A mismatched watcher will immediately rebuild Demo. Resume tests only when Spark-D is available.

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
