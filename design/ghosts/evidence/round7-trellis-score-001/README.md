# TRELLIS SCORE001 — measured FAIL, captures complete

**ONE unchanged scorer execution. All four original0.90 silhouette targets FAIL. No retry, fitting or art approval.** Bead `aerobeat-web-assembly-yddvd.9`; known LOW deformation remains `.10`.

## Actual result

| Case | Whole silhouette IoU | Original0.90 target |
|---|---:|---|
| Flow low |0.7353163278315533|FAIL|
| Boxing low |0.6566275397337019|FAIL|
| Flow high |0.7328140545000121|FAIL|
| Boxing high |0.6569522181477294|FAIL|

Actual job2226 exited0 in19.174s: `capturePass:true`, `numericAllPass:false`, `finalBodyApproval:false`, `errors:[]`, `contextsClosed:true`. Exit0 means the measurement completed, not that the body passed. `result.json` retains every case, actual runtime state, original hashes, uploaded-stream checks, mask results, region measurements and unchanged gates.

Each `{flow,boxing}-{low,high}/` preserves actual `render.png`, `solid-gpu.png`, original/browser references, `render-mask.png`, and `comparison/` containing reference/actual masks, `diff.png`, overlay `composite.png`, and `score.json`. All actual render/solid canvas captures are raw1024×1024—not the earlier1192×1193 CSS locator screenshots.

## Personally opened all four actual fronts and four overlays

- **Flow:** torso overlaps relatively well: low0.92395/high0.92120. Main misses are open hands versus the reference grips (left/right low0.38284/0.35938; high0.40033/0.35739), bent shin/calf contours (low0.47602/0.58356; high0.48500/0.59229), and foot shape/rotation (about0.582–0.593). Forearms also extend beyond the reference contours. The overlay visibly shows these discrepancies. Reference swords are visible in the overlay, but Flow uses the unchanged BODY mask; absence of swords is not an excuse or a new mask rule.
- **Boxing:** feet are the largest regional mismatch (left/right low0.26620/0.18915; high0.28420/0.19223). Shin IoUs are low0.45164/0.51472 and high0.46058/0.51938. The actual stance/foot directions do not follow the reference boot contours. The posed head sits lower within the reference head outline (low0.62186/high0.63430); torso0.85331/0.85589. Open hands are not reference fists/gloves. The original Boxing body/equipment-union mask remains untouched.
- LOW elbow notches and knee creases remain obvious in the raw front renders. HIGH reconstruction ripples remain heavy. These are existing art findings, not repaired or waived by scoring. No neutral head-height diagnosis is reopened by this posed2D comparison.

## Exact execution scope

Repository head `d37e68522ff6508f5eda91cf479c246fcb8c5ebf`. Same already-built `dist-ghosts-r7-trellis-production-001`, highSHA256 `54b46cd44e4b64806bc53a338f8f8234ed4e141b4e74a331059ca39b060f7f1d`, low `22636afbb3117b68bbe6474e5fac600905e96d650274ba03ba768ab5bd7a29f2`; local/remote hashes match. Renderer remains `453d94aa162b4b3a16f3b3922e8787877b3d6082`.

Exactly one `node scripts/capture-ghosts-r6-silhouette.mjs`, unchanged, with explicit owning WorkingDirectory `/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate` and:

```text
AEROBEAT_R6_ENGINE_EVIDENCE=/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate/design/ghosts/evidence/round7-trellis-production-001/qa-003
AEROBEAT_R6_SCORE_OUT=/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate/design/ghosts/evidence/round7-trellis-score-001
AEROBEAT_R6_QA_URL=http://127.0.0.1:37371/review/ghosts-r5.html
AEROBEAT_R6_ENDPOINT_FILE=/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate/.tmp/round7-trellis-score-001/browser-endpoint.txt
```

Parent's all24 inspection and lead-disposition were read before execution. Existing original-reference/mask hash assertions passed. Camera `[0,1.65,-7]` toward `[0,1.65,0]`, FOV30,1024²/DPR1/AAfalse and all0.90 targets remained fixed. No functional QA rerun, fourth run, model/source/renderer/driver/test/dependency/native/installed/public/default change.

## Containment and completed physical cleanup

Fresh registry query and actual Spark-C admission: no Chrome/helper/Blender workload or conflicting37371/37372 listener;121894498304bytes available. Standing C4 gpu:false claim `f54952b6c61c43f79c91ed2b1958f83a` retained. Existing binary/Node/Playwright and software rendering only. Existing validated project favicon copied into private leaf; actual requests200/304, no ignored404.

Actual retained44-line recipe reused with ONLY fresh root/unit/port identifiers. Owned root `/home/derrick/aerobeat-r7-trellis-score-001`, browser/server unit `aerobeat-r7-trellis-score-001.service`, scorer unit `aerobeat-r7-trellis-scorer-001.service`. Native8GiB/noSwap/CPU0–7; BEFORE app context10processes/71actual kernel threads all0–7. Before/during/final samples71/100/84threads all0–7. Actual browser scope peak581406720bytes, swap0; local scorer97.8M/swap0. Native600s maximum plus absolute01:49:30ET stop, tighter than assigned01:50ET/max900s.

**Physical cleanup completed01:41:03ET, Dec7,2026.** All11observed owned PIDs absent, browser scope absent, private root/profile removed, local/remote37371/37372 refused, local scorer unit absent. Browser2224 collected exit0; scorer2226 collected exit0; tunnel2225 stopped/collected. Host MemAvailable119008144KiB (~113.5GiB), existing host swap unchanged, GPU compute list empty. No live owned jobs. All control logs, before/during/final actual-thread observations and independent cleanup receipts are preserved under `control/`. Old helpers/data and all QA attempts are untouched.

Parent also personally opened all4 raw fronts and all4 overlays, then qualified the actual result/case pixel arithmetic, raw1024 dimensions, unchanged source, fixed actual camera/DPR/AA/31skin, confinement data and independent physical cleanup. The helper differs from the reviewed production recipe only in fresh root/unit/port identifiers. The observed failure is accepted as a measurement, NOT as a passing body. Parent owns checkpoint, C4 reporting and the next bounded correction decision. No extra scorer or QA is authorized by queued or duplicate messages.
