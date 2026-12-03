# Quest 2 between-song freeze: measured investigation

Status: approved vendor SHA1 slice implemented and actually measured. Worst native gap1707.3→1096.3ms, stillFAIL250; end→ready+6.382s. Normal1.15%/1.24%PASS. Spark fully cleaned01:52:26. kpb9 OPEN; next inspection-scheduling scope awaits parent approval.

## Latest actual result: partial improvement, not a fixed transition

Frozen vendor6caf915/tree710b55a and separate one-row repin53275e4 were tested
against vendor4c5d08d/tree029126a on accepted8d920f1+content273bd95, without the
unhelpful43771a1 render RPC. Actual two builds differ only in vendor SDK and
assembly repin metadata; all other SDK versions are identical (including contracts
5b6e536). No provenance guard was weakened; the earlier unrelated full-check
contracts93da740-vs5b6e536 drift is not waived or relabeled green.

Actual short1d436→849a, fresh Spark-cCPU4–7/CDPx4/SwiftShader, no visual barrier:
full/predecode-overlap max1707.3→1096.3ms (-611ms/35.8%), end→ready31.1413→37.5233s
(+6.382s), predecode4.7783→11.2569s (+6.4786s). Frame inclusion uses
`f.t >= start && f.t - f.dt <= end`, including the interval spanning completion.
Both actual performance runners exit1; their wrapperexit0 only collected results.
One application/world/XRsession and preserved calibration PASS. Natural daily
was NOT run: the prerequisite short test still exceeds250ms.

Exact remaining1033ms main task starts35632.6ms: inspectBeatSaverArchive →
inflateArchiveEntry → fflate Inflate.push, plus crc32 and buildSourceManifest →
Sha256.update. It is NOT remaining monolithic raw/provider SHA1. Owning vendor
archive.js loci: inspection38–62, inflate674, crc705, metadataSHA256287/340.
Secondary441ms authoring persistence structuredClone/canonicalJson remains.
Ask parent for inspection scheduling scope before editing beyond SHA1; none made.
SDK6caf915 is a partial-improvement candidate, NOT accepted by this child for the
+6.382s tradeoff or automatically cleared for Integration.

Normal visual-only actual-clock45/100 run: song1 1.15%, song2 1.24%, unchanged5%,
no masks/reduced-motion/synthetic time. Runner8/9, exit1 only performance gate.
Evidence: `.tmp/kpb9-vendor-{before,after}/{phase-profile.json,advance-trace.json}`,
`.tmp/kpb9-vendor-animated-after/` PNG+clock sidecars, `.tmp-kpb9-vendor-*.log`,
`.tmp-kpb9-vendor-tuples.jsonl`. Native tracker owner15c61965-db0f-4194-88f5-7ad09ef4475b
retains same three row keys; new build results supersede old render-candidate
rows. This is remote local-built proof, not physicalQuest/installed/public proof.

All owned browser/tunnel jobs collected. Launcher2905130/browser2905142 and own
remote19671+5173/local19671+19673 verified absent01:52:26; own remote script and
directory removed. Parent notified to tell Center complete before01:55. No more
browser authorized in this slice after cleanup. Source SDK npm test, both Vite
builds and assembly243/243PASS0skip; temporary dependency aliases restored.
Bead: `aerobeat-web-assembly-kpb9`; parent VR Lead retains claim.

## Current approved vendor SHA1 slice

43415 approved isolated web-vendor-beatsaver work at01:19ET (delivered01:28).
Before vendor commit4c5d08d71d261e1eff6d8e26dd8bd1785da603ae,
tree029126af61b64b27b9089b2a2ac58ce7e42fcc62, exactly matches the previous
actual before tuple and existing release guard. Working SDK directory:
`../.vr-vendor-sha-kpb9`; no live SDK/installed files may be edited.

Assembly is detached924163e: approved8d920f1 package worker, SDK273bd95,
useful normal-capture runner, EXCLUDING unaccepted43771a1 render RPC. A fresh
before build is `dist-kpb9-vendor-before`. The same worker owns minimal budgeted
cooperative SHA1 chunks using existing public incremental Sha1; every archive,
version, map SHA1, schema/privacy check and transport/cache/public contract stays.
Only actual source/npm gates plus same-pair real Spark before/after count. Keep
normal5%/no masks and one world. Natural daily follows only if short pair meets
strict250 ms and the granted window has time.

Center granted Spark-c CPU4–7/up to8GiB/one CPU-only SwiftShader Chromium
01:30–01:55, delivered to this child01:44:39. New owned launcher2905130/browser
2905142 started after01:45; own WS19671/localstatic19673/reverse5173, new profile.
Hard browser stop01:53:30, full cleanup due01:54, parent tells Center by01:55.
Actual short before/after is running, no visual clock barrier in performance runs.
Do not use the expired01:00–01:20 window or duplicate Integration's public height
proof (that older request is explicitly cancelled).

Frozen vendor candidate6caf9152a3209bb156931687a0217c08354785b4,
tree710b55a75de3d8c9b640266ebe68e26919f532b0, pushed on
`fix/kpb9-cooperative-vendor-sha1`. Standalone one-row assembly repin
53275e4b094d52cf0810f1338879e6dcd67b7718 is pushed `fix/kpb9-package-worker`;
no provenance guard changed. Full SDK npm testPASS; assembly Node243/243PASS0skip;
fresh exact before and after Vite builds PASS. Temporary dependency aliases were
restored after builds. These source/build results alone are NOT performance
acceptance. Actual fresh vendor proof updates the same native tracker row keys.

## Normal animation fixed; next vendor task remains open

Coordinator43415 conditionally accepts SDK273bd95 and repin65dded6. The required
normal-animation comparison now PASS: **song1 0.93%, song2 0.51%** difference.
No reduced motion, changed masks, changed5% tolerance, clock assignment, or
synthetic rendering. Both are actual frames of the existing scene and song.

Why the old9.46% comparison failed: menu/runtime.js advances its scene clock by
`min(0.1, elapsed)` per real frame. Different long tasks discard different amounts
of scene time; the same song countdown therefore reached different water/bobbing
phases. The existing runner's optional `--capture-scene-starts=45,100` waits on
the ACTUAL advancing scene clock after real song preparation before releasing
normal countdown. Screenshots record actual scene/song clocks on both sides.
Song2 baseline bracket100.420→101.407s, candidate100.389→101.387s, songtime0,
HUD3→2. Animation continues normally throughout capture. This real-time visual
barrier is omitted for every performance result below. No previous golden failure
was erased or relabeled; new actual aligned captures replace that invalid-phase
comparison for judging the code's visual effect.

Remote runner options reuse the existing hosted runner: `--browser-ws=...`,
`--local-port=19573`, `--url=http://localhost:5173/review/integration.html`.
Add `--compare-dir=.tmp/kpb9-animated-before` only on the after visual run;
references remain actual baseline screenshots with unchanged5%/no-mask matcher.
Both use normal animation, same1d436→current daily849a, CPU throttle4.
Evidence `.tmp/kpb9-animated-{before,after}/`, including actual screenshot-clock
JSON. The reference build is worker-fixed SDK471902d; candidate uses unchanged
runtime bytes later committed273bd95. This is built, not installed acceptance.

## Render-worker attempt: compatible, NOT the dominant-stall fix

A separate unaccepted assembly candidate runs unchanged authoring
renderGeneratedSong once in the existing package Worker and RPCs real host codecs.
No authoring SDK edits, repeated verification or omitted hashes. Final frozen
build passes;246/246 Node tests0skip pass, including real worker transfers,
duration/two-decode/edit parity and hash/codec rejection tests. An initial mixed
old-client/new-worker test failure during the last edit was reconciled by a fresh
frozen rebuild and full rerun; that earlier artifact is not accepted evidence.
Normal candidate captures also PASS1.07%/0.63% against the SDK273bd95 reference.

But actual unmodified performance runs show **NO improvement**:

| Spark-c CPU4–7 / CDPx4 native XR | Before | Render-worker candidate |
|---|---:|---:|
| Full boundary max | 1650.7 ms | 1732.4 ms |
| End → next ready | 30507.3 ms | 31178.2 ms |
| Adaptive max overlap | 277.4 ms | 281.1 ms |

Raw `.tmp/kpb9-render-{before,after}/{phase-profile.json,advance-trace.json}`;
`.tmp-kpb9-render-analysis.json` records actual tuple and phase calculations.
The render worker DID execute (dedicated worker profile0x7/tid2759451); it did not
remove the earlier vendor task. Do not consume this optional candidate as a fix
for the dominant freeze. Keep its source commit separate from the useful runner
capture correction and original worker8d920f1.

Corrected exact caller stack for the1.670s post-change main task:
`_compress → Sha1.update → sha1ArchiveHex / computeBeatSaverMapHash → acquireVersion`.
The owning source is **aerobeat-web-vendor-beatsaver**, service.js91–105 and
archive.js96–121: ZIP SHA1, archive inflate/inspection and selected-version map
hash. Earlier attribution to authoring verification was incomplete because shared
hash code was bundled in the API chunk. A simple outer yield cannot split this.
Before any vendor SDK edit, Coordinator must grant that owner/scope. Preserve
original archive/map/song/privacy/schema/hash checks and current transport/cache
semantics. No vendor SDK change was made. kpb9 remains OPEN,250 ms still FAIL.

Native acceptance lives in implementation session15c61965-db0f-4194-88f5-7ad09ef4475b,
keys `kpb9-normal-song1`, `kpb9-normal-song2`, `kpb9-native-xr-250ms`; source-only
unit passes are not installed acceptance. Physical Quest remains untested.

Remote cleanup completed01:16ET: one CPU-only SwiftShader Chromium on Spark-c,
CPU4–7/up to8GiB, no local browsers. Owned launcher2716948 exited0 after graceful
close; owned tunnels19571/5173 removed, listeners/PID absent, remote task directory
removed. Parent ports/PID were untouched. Coordinator notified to tell Center
[complete]. No further browser starts are authorized by this expired window.

## Follow-up adaptive validation slice — scope approved

Coordinator43415 explicitly authorized this content-SDK scope, superseding the
queued wait-for-approval direction. SDK273bd95 is now ready for Integration's
0.1.3 consumption and final-tuple verification. This is ownership authorization,
not a claim that the remaining250 ms performance requirement passes. Height work
stays with its separate owner; no live source or installed dependency was changed.

The matching assembly repin is the `@aerobeat/web-content` row in
`scripts/release-fingerprint.js`: commit273bd9537f6669c9585ae075c833d3e3bf180167,
tree6dbc0ed8043a8dab6a589210b7b8c18c896a0f20. Existing provenance guards remain
unchanged; Integration must consume that exact SDK before testing the final tuple.

Content SDK candidate **273bd95** (`fix/kpb9-cooperative-validation`) adds only
budgeted task yields between existing runtime checks, after cloning/freezing input.
All package/parity/map/score hashes and refusal checks remain unchanged. On current
same short fixture1d436→849a, the adaptive-overlapping native XR maximum drops
1933.1→378.9 ms (255.2 ms for later intervals starting within the phase). This costs
2.72 s extra adaptive wall time under CPU-emulated SwiftShader. Full transition max
is still2315.5 ms before offline decode; overall250 ms remains FAIL, kpb9 OPEN.

Actual reduced-motion visual comparison uses the existing browser preference:
both songs0.00% different. Normal animated captures remain recorded4.10%/9.46%,
including the latter failure due different water/floating-shape animation phases.
Do not replace normal performance figures with static visual-test figures.

Exact SDK source, checks, tradeoffs and resume scope:
`../.vr-adaptive-content-kpb9/.plans/2026-12-03-cooperative-validation.md`.
Integration owns whether/when to repin the SDK alongside assembly8d920f1.
The runner's optional `--reduced-motion` affects visual-test context only.

## Current correction and result (2026-12-03)

The approved patch moves generated package export, checks and persistence into one
disposable Worker. It retains the same `exportConvertedPackages` and
`persistPackages` functions, full package/asset/hash checks and atomic storage.
Main-thread audio acquisition, original-source verification and rendering are
unchanged. The worker receives rendered audio by transfer and returns only the
committed selection. The host then refreshes the library. It always cleans up the
worker. A game's native `importAuthoredPackages` method still wins when present.
Existing direct `buildSongPackages` callers retain their return contract. Invalid
export errors still allow BeatSaver fallback; storage errors still propagate.

**Measured improvement: native XR maximum drops 47%, from 3200.8 to 1695.3 ms;
next countdown is 3.39 seconds earlier.** The independent adaptive task remains,
so the full 250 ms performance assertion still FAILS. Do not close the overall
freeze ticket or waive that threshold. No public root was accessed or changed
for this product before/after comparison.

### Same-source local before/after

Isolated branch `fix/kpb9-package-worker` starts at clean observed menu-integration
head `a49512abcdb454120b8540f8dfd8b90658eb0d75`. Both builds use the same linked
packages. Differences from the earlier public observation: content `471902d`
(public `435e96a`), contracts `5b6e536` (public `93da740`), pinned renderer
`445e1d1` (public `c0a94f3`). Other pins match the public table below.
The exact historical human tuple remains unknown.

Both runs: fresh guest, Aqua/Flow, IWER Quest 2, SwiftShader, CPU ×4,
`daily-2026-12-02`, explicit short outgoing `1d436`, actual second API song `2144`.
No API response was mocked. This is local-built, not physical Quest GPU proof.

| Full boundary measurement | Before | After |
|---|---:|---:|
| Native XR maximum frame gap | 3200.8 ms | 1695.3 ms |
| End → next countdown ready | 23.823 s | 20.433 s |
| Main package materialization task | 3191.121 ms | removed from main |
| Remaining main adaptive task | 1641.481 ms | 1671.457 ms |
| Offline API decode wall time | 593.2 ms | 598.2 ms |
| Playback decode wall time | 1644.1 ms | 1689.6 ms |
| Adaptive preparation wall time | 4426.2 ms | 4484.6 ms |
| Hosted world attach | 1.5 ms | 1.9 ms |

One app/session, reused world and retained calibration pass in both. Both runs
stop at next countdown; remaining-playlist/final-exit assertions were not run.

Build command for each side:

```sh
node_modules/.bin/vite build --config vite.integration.config.js --outDir dist-kpb9-before
# Apply package-worker patch, then build dist-kpb9-after with the same command.
```

Run each `SIDE=before` / `SIDE=after` serially:

```sh
flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node scripts/e2e-hosted-scene.mjs --journey=advance --quest2 --profile --cpu-rate=4 --integration --integration-build=dist-kpb9-$SIDE --port=5173 --maps=daily --lead-in-map=1d436 --song-timeout-ms=600000 --stop-after-next-start --out-dir=.tmp/kpb9-$SIDE
```

Localhost 5173 is the API's existing allowed local origin. API/BeatSaver requests
remain real. Preserve the resolved second song when repeating after daily rotation.
Retained `.tmp/kpb9-{before,after}/` contains real screenshots, XR frame arrays,
phase JSON and sampled Chrome trace. Logs: `.tmp-kpb9-{before,after}.log` and
`.tmp-kpb9-build-{before,after}.log`. The old 3191 ms `HandlePostMessage` continuation
is absent from the after main thread. After maximum is the adaptive call at
+38374.938 ms, lasting 1671.457 ms.

### Natural full-song pair confirmation

The Coordinator requested an additional natural before/after on the rebuilt product.
Both runs resolved the new daily `daily-2026-12-03`, Neon Synth Night: actual `155`
Midnight City → `849a` Sandstorm. The first song completed naturally in 233.736 s;
both runs counted the same 3 hits / 283 misses. This daily rotated before both runs,
so this is a same-pair comparison, but NOT the earlier December 2 pair or the unknown
historical human tuple. No short replacement, seek, mock API or forced chart.

Use the same local command above without `--lead-in-map=1d436`, with output
`.tmp/kpb9-natural-before` / `.tmp/kpb9-natural-after` and matching built side.
The paired managed job completed with both exits 1, preserving performance and old
candidate comparison failures rather than weakening assertions.

| Natural full boundary | Before | After |
|---|---:|---:|
| Native XR max gap | 4215.8 ms | 2555.2 ms |
| Stable median frame | 49 ms | 46 ms |
| End → next countdown ready | 31.435 s | 26.5945 s |
| Offline decode wall time | 1054.3 ms | 1230.3 ms |
| Playback decode wall time | 2203.2 ms | 2197.8 ms |
| Adaptive preparation wall time | 4848.8 ms | 4066.9 ms |

Maximum gap drops about 39%; readiness improves 4.8405 s. The 250 ms requirement
still FAILS. Largest remaining gap ends at 275190 ms, as offline decode starts at
275187.8 ms, about 5.64 s after outgoing end. Thus remaining work is not solely
adaptive; preparation before offline decode also stalls. A later 1540.1 ms gap
remains around adaptive completion. One world/session and retained calibration
pass in both. Stop remains bounded at second countdown.

Full phase JSON, native XR arrays, CPU traces and real screenshots are retained in
`.tmp/kpb9-natural-{before,after}/`; logs `.tmp-kpb9-natural-{before,after}.log`.
An extra natural-pair pixel comparator timed out at 20 s, so no additional natural
visual-comparison pass is claimed. The already-passing short-fixture before/after
visual comparison below remains the validated no-visual-change check.

### Validation and integration handoff

- Focused API/research plus new worker/persistence tests: **27/27 PASS**.
- All Node files (`node --test test/*.test.js`): **243/243 PASS**, zero skips.
- New tests are wired into `test:unit`. They cover unchanged hashes/shared audio,
  malformed second-package rejection before publication, corrupted-export rejection,
  worker cleanup, source-audio verification, error-stage behavior and direct APIs.
- JSDoc/import/component checks pass. Full `npm run check` stops at the existing
  release-config provenance guard for linked contracts `5b6e536`; it differs from
  that config's required pin. No guard or sibling source was changed to hide this.
- Actual before/after screenshots pass the existing loose 1/8-size metric: song 1
  **0.01%**, song 2 **0.86%**, below 5%. Diff PNGs are in
  `.tmp/kpb9-after/hosted-advance-song{1,2}-before-diff.png`.
  The older committed handoff candidate is a different chart state: song 2 differs
  9.91% before / 9.78% after. Preserve both original failed comparisons; do not
  update a golden or relabel this as accepted live visual evidence.
- No publishing, public-root change, hardware, scene/height change, whole-chart
  preload, auth configuration mutation or credential use.

Integration owns consuming this bounded patch for 0.1.3 and rebuilding its final tuple.
The residual task reaches assembly `prepareAdaptiveSong` → content SDK
`loadSiblingPackages` → `validateRuntimePackage` (`aerobeat-web-content`,
`src/content-runtime.js` and `src/package-content.js`). Sampled inclusive runtime
validation accounts for about 1349 ms of its 1671 ms task; canonical JSON
serialization accounts for about 597 ms (inclusive, not additive). A separate content-owner slice would need cooperative validation
checkpoints or off-main preparation while preserving every runtime integrity check.
Merely yielding around the assembly call cannot split that internal task. No sibling
SDK change was made under this bounded patch. Physical Quest 2 and installed/public
acceptance remain Coordinator-owned. The historical diagnostic record follows unchanged.

## Original diagnostic record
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
