# Quest 3: CPU or GPU, and what the theme costs in AR

Operator guide. The wearer's steps are in `DERRICK-STEPS.md`. The tool changes no product code and
starts no song conversion. It has been run only against a simulator (see "Proof" below).

## Files

| File | What it does |
| --- | --- |
| `device.sh` | Checks the headset claim, keeps it awake, forwards Quest Browser DevTools to port 39223, runs the script, restores the settings (also on Ctrl-C). |
| `vrperf.mjs` | Drives the menus, records the runs, refuses runs that do not match. |
| `probe.mjs` | The in-page recorder and the theme hide/restore. |
| `device.mjs` | Read-only adb reads: VrApi log, headset clock, process names, battery. |
| `report.mjs` | Makes the comparison table and the verdict. |
| `lib.mjs` | Run list, turn marking, log parser, refusal and verdict rules. |
| `offline/` | Simulator rig and unit checks. |

## Runs

| n | What | Wearer in | Seconds |
| --- | --- | --- | --- |
| 1 | Aqua Home menu | VR | 30 |
| 2 | Aqua gameplay | VR | 75 |
| 3 | Aqua gameplay | AR | 75 |
| 4 | Run 3 with the theme hidden | AR | 75 |
| 5 | Gameplay at `?xrscale=0.7` (70% of normal width and height) | VR | 75 |
| 6 | Repeat of run 2 | VR | 75 |

Default order is `5,1,2,3,4,6`: the `?xrscale` page is loaded once and reloaded once, and AR is
entered and left once. Run 6 stays last so drift (heat, throttling) shows.

## Run it (on pico)

1. Claim the headset with `hardware_claims` (machine `quest3`, project `aerobeat`).
2. Derrick signs in and leaves exactly one tab at
   `https://www.aerobeat-workouts.com/review/latest-game/integration.html`.
3. Pick a song. This only reads; it lists which songs have an exact Mixed 360 chart ready:

```bash
cd /home/derrick/.dsh/projects/aerobeat/.uw3ca-evidence/vrperf-q3
bash device.sh <claim_id> <session-id> vrperf.mjs --check
```

4. Run all six with a `READY` song:

```bash
bash device.sh <claim_id> <session-id> vrperf.mjs --session=q3-a --song=<mapId>
node report.mjs out/q3-a
```

Run one at a time (same `--session`, this order). Each command leaves the headset as it is:

```bash
bash device.sh <claim_id> <session-id> vrperf.mjs --session=q3-a --song=<mapId> --runs=5
bash device.sh <claim_id> <session-id> vrperf.mjs --session=q3-a --song=<mapId> --runs=1
bash device.sh <claim_id> <session-id> vrperf.mjs --session=q3-a --song=<mapId> --runs=2
bash device.sh <claim_id> <session-id> vrperf.mjs --session=q3-a --song=<mapId> --runs=3
bash device.sh <claim_id> <session-id> vrperf.mjs --session=q3-a --song=<mapId> --runs=4
bash device.sh <claim_id> <session-id> vrperf.mjs --session=q3-a --song=<mapId> --runs=6
```

To repeat one run, delete its `out/<session>/run<n>.jsonl` first.

Options: `--playlist=<id>` (default Playlist of the Day), `--play=75`, `--menu=30`,
`--difficulty=4` (Expert), `--wait-xr=600`. `KEEP=1` leaves stay-awake and the forward in place.

## When it refuses (exit code 3)

- The headset is in the wrong XR type, or AR is not passthrough.
- The active theme is not `frutiger-aqua`. If the playlist has its own theme, turn off
  "Play in this playlist's theme" on the Preview screen.
- The account is not paid or admin.
- The song's Mixed 360 chart is not confirmed ready. It never presses Workout then.
- Theme, song, difficulty, mode, lanes, build or foveation differ from the first gameplay run.
- The requested render scale is not the one the run needs.

It stops at the first API 429 or 503, or if the service reports a conversion job. Every failed
request goes to `out/<session>/failed-requests.jsonl`. A few 404s are normal: the game asks for
charts that are not converted. Ctrl-C (exit 130) restores the theme, the saved Preview choices
and the plain page address. Songs skipped in Preview are only in page memory; a reload clears them.

A run can finish and still be **invalid** (headset hidden, theme drawn while hidden, song stopped
early, wrong chart). The report shows why.

## Reading the report

`out/<session>/report.md` has one table of all runs, turn marking, the run 5 size check, drift
between runs 2 and 6, the verdict, and the theme cost in AR (run 4 against run 3).

- **GPU-BOUND:** run 5 is at least 15% faster than the mean of runs 2 and 6, and GPU time fell.
- **CPU-BOUND:** less than 5% faster.
- **INCONCLUSIVE:** in between, or drift is bigger than the difference.
- **CAPPED:** already at the refresh rate, so fps cannot show a gain.

Turn marking tags each frame from the loaded chart plan and the song clock: `turn-cue` (600 ms
before a turn), `mode-cue` (2.4 s before a mode switch), `after-cut` (400 ms after either) and
`elsewhere`.

**GPU time** is the `App=` value in the headset's VrApi log: GPU milliseconds for the app's own
frame. It is one value per second, may include time the system compositor interrupted the app,
and is only the browser's if the right process was picked. The report names the process and how
it was chosen. `INFERRED` or `UNKNOWN` there means check `run<n>-vrapi.log` by hand.

## Proof (simulator only)

On `dgx-spark-d` (`~/aerobeat-songprep2/vrperf-q3`): a locally built game in the IWER Quest 3
simulator, a made-up Mixed 360 chart, fixture API answers, all outside hosts blocked, fake adb.

```bash
bash offline/setup.sh                      # once: throwaway build and fixture
node offline/unit.mjs <folder of VrApi logs>
bash rig.sh all --honor-scale -- --song=1436e --play=40 --menu=10
```

The simulator has no real XR layer, so the run 5 size check there uses stubbed sizes
(`--honor-scale`: 1280x720 times the requested scale). Without the stub the sizes do not change
and the report marks run 5 invalid. On the headset the tool reads
`session.renderState.baseLayer.framebufferWidth/Height` and each eye's viewport, the same layer
PlayCanvas renders into.

### Still unproven (needs the headset)

- **glitch's Windows adb path:** the log, clock, process and battery reads over ssh and
  PowerShell have never run against glitch.
- **Real GPU time and fps:** every number so far is made up by the simulator and the fake adb.
- **Browser process name:** how Quest Browser appears in `ps`, and so which VrApi lines are its own.
- That the headset's XR layer really shrinks at `?xrscale=0.7`.
- The foveation value, and how AR looks with the theme hidden.

When runs 2 and 5 both exist, `vrperf.mjs` compares their sizes at the end of the command and
refuses (exit 3, "run 5 size check FAILED") if the 0.7 scale was not applied. `report.mjs` then
marks run 5 invalid. With the default order this happens after run 6.

## Added after the first headset session (2026-12-22)

- `--mode=flow|mixed|boxing` and `--lane=off|90|360|default` (default leaves the Preview's own lane
  setting; use `off` for seated runs so cues are not culled behind the player). `--check` with
  `--lane=default` lists readiness for every lane.
- Foveation is no longer part of the run identity: the game turns it on only once a song starts,
  so a reading taken before the song could falsely refuse a run.
- Helpers (all through `device.sh`): `lists.mjs` (read-only playlists and video songs),
  `settings.mjs` / `pagestate.mjs` (read-only saved Preview choices and page state),
  `theme-off.mjs <playlistId>` (turns "Play in this playlist's theme" off, the same local setting
  the toggle writes). Offline: `spikes.mjs <run.jsonl>...` (every frame gap over 50 ms with the
  frames around it) and `align.mjs` (gaps over 100 ms by song time, to compare plays of one song).
- Lanes-off charts have no turn plan, so those runs report `ok NO` (turn marking impossible);
  their frame and headset data are complete.
