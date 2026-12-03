# Quest 2 between-song freeze: measured investigation

Status: measured diagnosis delivered; product fix remains open. Bead: `aerobeat-web-assembly-kpb9`.
Owning plan: `.plans/2026-11-30-vr-gameplay-input-audit.md`.
Branch: `fix/kpb9-transition-profile`, isolated from `origin/main` at `7effc55`.

## Current decision and next check

The public daily boundary is measured. Next implement in the integration/authoring
owner's actual built tuple and compare the same full loading interval.
Do not assume audio decode is the cause. Preserve the one-world contract, existing
chart loading bounds, and height calibration. No publishing or hardware is authorized.

The Bead remains assigned to parent lane `session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc`;
this child's claim attempt refused because that ownership already exists. Parent informed.

## Exact observed failure

Derrick reported headset freezing **between** songs in live Quest 2/Aqua daily
playlist Flow while individual songs were smooth. His exact tested build, playlist,
song pair, frame interval, and freeze duration were not supplied. That is a human
report, not yet a reproduced local trace.

## Expected behavior

The next song loads and starts while the same Aqua world and XR session continue
rendering. The gameplay world is reused; no scene swap or full-chart preloading.

## Execution path

Live integration: playlist start -> `startRun` -> `playSong` -> API chart preparation
(or BeatSaver fallback) -> library persistence/selection -> `playInHostedVr` ->
`playInVr` -> `startWhenPlayable` -> `startSession` -> adaptive sibling preparation
-> calibrated countdown. At completion, `endHostedPlay` parks the existing world;
`aerobeat-hosted-play-end` advances the integration run to its next song.

API songs can do additional work before `playInHostedVr`; measuring just that method
would miss acquisition, generated-audio editing/encoding, or package persistence.

## Initial measured control (not the reported live tuple)

Command:

```sh
flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node scripts/e2e-hosted-scene.mjs --journey=advance --quest2 --profile --cpu-rate=4
```

Committed Aqua review build: `design/vr-menu-handoff/game/assets/index-BumkN89-.js`.
Real short BeatSaver maps: `1d436` -> `268df`. Chromium headless SwiftShader,
IWER Quest 2 and CDP CPU slowdown 4. SwiftShader is software rendering, **not**
Quest 2 GPU emulation or a hardware performance equivalence claim.

- Next hosted start: 3401.2 ms wall elapsed.
- BeatSaver import inclusive: 2999.3 ms.
- Library selection inclusive: 977.0 ms.
- Selected audio load: 94.5 ms; actual Web Audio decode: 88.0 ms.
- Adaptive preparation inclusive: 307.5 ms.
- Reattach reused world: 0.2 ms. XR presentation join: 1.0 ms.
- Existing short transition window: median 36 ms, longest 219.7 ms.
- 12/12 existing journey/golden assertions passed; candidate screenshot diffs
  0.69% and 3.67%. One Canvas2D performance warning, no thrown page error.
- Kept one XR session and one application, world builds 1 / reuses 1.

Inclusive spans overlap; **do not sum them**. These tiny charts do not establish
behavior of full daily charts. Audio decode and world recreation are not dominant
in this control, but neither is ruled out on a different tuple.

Evidence: `.tmp-kpb9-profile.log`, `.tmp/kpb9-short-profile.json`,
`.tmp/kpb9-short-trace.json`, `.tmp/hosted-e2e/hosted-advance-song1.png`,
`.tmp/hosted-e2e/hosted-advance-song2.png` (local retained artifacts).

## Live tuple caveats

On 2026-12-03 around 04:42 UTC, public root HTML served
`assets/integration-Ddn1EKpt.js`. Public hosted review instead served
`game/assets/index-B-VjJ4ES.js`; committed local review uses `index-BumkN89-.js`.
All HTML release-proof metadata says `0.0.153`, so that label alone is insufficient
build identification. The profiling runner records `window.__integration.build`,
actual script URLs and the resolved daily playlist when present.

## Actual public daily boundary (natural completion)

Command (serialized with the same browser lock):

```sh
node scripts/e2e-hosted-scene.mjs --journey=advance --quest2 --profile --cpu-rate=4 --url=https://www.aerobeat-workouts.com/ --integration --maps=daily --song-timeout-ms=600000 --stop-after-next-start
```

Resolved playlist: `daily-2026-12-02`, December Kickoff. Aqua, Flow, fresh guest
browser profile. First song `13760` Dancing Queen completed naturally (232.171 s),
then `2144` Shut Up and Dance started countdown. No fast-forward or mocked API.
The first song's synthetic controller posture naturally produced a low score and
adaptive difficulty changes. That does not reproduce Derrick's athlete history.

Embedded live tuple:

| Package | Commit |
|---|---|
| assembly | 44f69eaa |
| theme Aqua | 39234ac |
| theme Aero | 9b5f2a1 |
| API | 3789129 |
| audio | c74fcb0 |
| content | 435e96a |
| content-authoring | d500752 |
| contracts | 93da740 |
| CV | c76057d |
| gameplay | 10b294c |
| hash | 60de87b |
| input | 77f52d3 |
| renderer | c0a94f3 |
| style | c6f11dc |
| UI | efa45a6 |
| BeatSaver vendor | 4c5d08d |
| Cognito vendor | 5730d85 |
| MediaPipe vendor | 8514747 |
| video | eb48431 |

Actual loaded scripts: `assets/integration-Ddn1EKpt.js` and
`assets/api-content-D_cDXQ9Z.js`.

- Song end at 273735 ms; hosted start begins 288941.3 ms (15.206 s later).
- Next countdown ready about 298148.3 ms (24.413 s after song end).
- Capture continued through 298867 ms: 25.132 s total observation after end.
- Biggest window frame gap **3059 ms**, ending at 285333.6 ms, before hosted start.
- Other gaps: 1599.1, 1069.2, 1025.6, 866.8 and 800.3 ms.
- Hosted start inclusive 9207 ms; selection 4771.6 ms; playback decode 1876.7 ms;
  adaptive preparation 4341.3 ms. These are wall times, not CPU stall measurements.
- World attach/reuse 1.4 ms; one app, one session, world builds 1/reuses 1.
- The old +/-1.5 s assertion incorrectly passed at 196.9 ms. It never measured the
  3-second freeze ending 11.6 seconds after the outgoing song ended.

Evidence: `.tmp-kpb9-live-profile.log`, `.tmp/kpb9-live-profile.json`,
`.tmp/kpb9-live-trace.json`. Chrome trace main thread: pid 43/tid 43.
Navigation origin trace timestamp 43445779698 us. Main `HandlePostMessage` at
+282284.924 ms lasts **3043.576 ms**. The ffmpeg `EXEC` worker runs on a different
thread; its 3568 ms computation is not itself a main-thread freeze.

### Short lead-in repeat: sampled attribution and regression

Repeat command adds `--lead-in-map=1d436 --out-dir=.tmp/kpb9-live-fast` to the
public command above. It replaces only the outgoing song, preserving the actual
second daily API song and package path. This is an explicit diagnostic fixture,
not an exact daily-pair replay.

- Native XR frame gap **3190.5 ms**; baseline median 33 ms. Full loading-window
  assertion now correctly **FAILS**, rather than hiding the later work.
- Next hosted start begins 16.697 s after outgoing end; ready 26.103 s after end.
- Offline API audio decode 640.7 ms; playback decode 1807.7 ms.
- Library refresh 1361.6 ms; selection 4857.9 ms; adaptive prepare 4442.6 ms.
- Main thread pid 41/tid 41: `HandlePostMessage` at +32245.319 ms lasts
  **3177.789 ms**. Further main task at +45380.899 ms lasts 1708.676 ms,
  inside adaptive preparation.
- The 3.178 s task follows the ffmpeg worker response. Sampled stacks in the
  matching interval map to canonical JSON serialization, native SHA input copies,
  package export/import verification, structured cloning and persistence validation.

Exact live `api-content-D_cDXQ9Z.js` line 2 function columns (zero-based):
`jn` 82357 = `exportConvertedPackages`; `_n` 60131 = `validateAuthoredPackage`;
`pt` 21896 = authored export; `mt` 24139 = authored read/verification;
`Ce` 11316 = canonical JSON; `xe` 10475 = hash input copying/native digest;
`Rn` 84801 = integration `packageParts`; `zn` 85116 = `collectionBatch`;
`Bn` 86506 = `persistPackages`; `putCollection` 32738 calls `Jt` 51465
(batch validation), `V` 44226 (record validation), and `Te` 12999 (`structuredClone`).

These functions run in a promise continuation chain before a browser frame can
paint. Moving audio decode alone cannot remove this observed package task. The
later adaptive task also remains independently actionable.

Evidence: `.tmp-kpb9-live-fast.log`, `.tmp/kpb9-live-fast/phase-profile.json`,
`.tmp/kpb9-live-fast/advance-trace.json`, screenshots in that same directory.
Both public runs intentionally stop at next countdown (remaining playlist/end/exit
assertions were **not run**). Public screenshots differ roughly 19–23% from the old
local handoff candidates. Those are different build/chart references, not accepted
live goldens and not evidence of a new visible regression. The runner reports these
comparison failures rather than updating or weakening the candidate gate.

## Recommended correction and remaining acceptance

The demonstrated culprit boundary is package materialization/import, not a world
swap. The lowest-risk next implementation is to reuse the existing authoring worker
mechanism for generated export/import preparation, preserving validation and hashes,
then transfer the result for the minimal persistence commit. Do not bypass checks,
preload the whole chart, or move scene creation. Measure remaining adaptive work
after that first correction; avoid assuming one worker change fixes every stall.

No such worker change was committed here: the served integration-specific
`src/integration/api-content.js` and `library-import.js` are absent from approved
`origin/main` (`7effc55`), and live packages differ from its linked checkout tuple.
A patch must be built in the integration owner's isolated lane with its actual
pins to permit an honest before/after. This handoff therefore contains a measured
diagnosis and a regression-runner correction, **not a product freeze fix**.

The owning parent can reuse the short lead-in command for fast iteration, then run
the natural exact daily pair with the corrected loading window. Final acceptance
still needs the intended live build, an accepted live screenshot reference where
required, and an assigned physical Quest 2 claim/playtest. No hardware was used,
no height calibration changed, no scene changed, and nothing was published.

## Initial hypotheses (superseded by measured package-task attribution)

1. Main-thread package parsing/validation/hashing, chart conversion, or repeated
   selection/adaptive preparation: plausible; compare long-task intervals and trace
   stacks against measured method/worker spans on the full daily boundary.
2. API acquisition or generated audio work before hosted start: plausible on live
   integration; capture full end-to-next-ready interval, network and native decode.
3. Audio decode blocks the headset: unproven; the short control decode is only 88 ms.
   Native asynchronous decode wall time must not be called main-thread blocking.
4. World recreation: contradicted in the short control (reused once, 0.2 ms reattach),
   but inspect the actual live tuple before concluding.

No product fix has been attempted in this lane. Previous unrelated fixes are not
assumed to explain this failure. The initial runner examined only +/-1.5 s around
song end; its next-ready boundary was 3.4 s later, so that window can omit the work
under investigation. Extend the existing runner, not a parallel proof framework.

## Final runner validation

After all profiling and full-window edits, reran the complete local built journey:

```sh
flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node scripts/e2e-hosted-scene.mjs --journey=advance --quest2 --profile --cpu-rate=4 --out-dir=.tmp/kpb9-local-final
```

Result: **12/12 PASS**, exit 0; native XR transition maximum242 ms, median36 ms;
full two-song completion and exactly one session exit; one application and reused
world. Candidate screenshot diffs3.01% /4.72% (within existing5% threshold).
Only the known Canvas2D readback warning. This validates the runner on its original
fixture, not the live product fix. `node --check` and `git diff --check` also pass.
Log: `.tmp-kpb9-local-final.log`; phase JSON, CPU trace and captures:
`.tmp/kpb9-local-final/`. No full source unit suite was needed or claimed because
no product source changed. No counterfactual product fix-removal test was run.

## Debugging record

Problem: Quest 2/Aqua daily playlist between-song freeze.
Observed symptom: public natural daily pair has3059ms main frame gap;
short-lead-in repeat has3190.5ms native XR gap; tiny local control stays below250ms.
Root cause: demonstrated main-thread generated-package materialization/import chain;
individual hot functions and later adaptive work still require correction in the owning build.
Evidence: public natural-pair trace and sampled repeat, plus built control timings above.
Failed approaches: none; no speculative product edits.
Corrective action: measure full live boundary, then smallest demonstrated correction.
Verification test: existing hosted advance journey, whole loading interval and XR frames.
Related components: integration playSong/API preparation, assembly selection/adaptive,
content-authoring worker/persistence, audio decode, renderer hosted world reuse.
Remaining uncertainty: exact human tuple and actual Quest hardware timing.
