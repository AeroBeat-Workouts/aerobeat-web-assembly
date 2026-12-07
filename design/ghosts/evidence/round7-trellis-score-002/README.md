# Final TRELLIS SCORE002 — all four original targets FAIL

**ONE approved final scorer invocation completed. All four whole-body silhouette intersection-over-union (IoU) results remain well below the original0.90 targets. STOP: parent routes the target decision through C4→Derrick. No further authoring, QA or score loop. No art approval.**

| Actual case | Whole silhouette IoU | Original0.90 target |
|---|---:|---|
| Flow LOW |0.7751896293665491|FAIL|
| Boxing LOW |0.7699618552275116|FAIL|
| Flow HIGH |0.7759381176790106|FAIL|
| Boxing HIGH |0.7717646943535268|FAIL|

Scorer2241 collected **exit0/15.893s**. Exit0 means measurement finished, not target acceptance. `result.json`: `capturePass:true`, `numericAllPass:false`, `finalBodyApproval:false`, `errors:[]`, `contextsClosed:true`. Results are numerically higher than SCORE001 but still fail every unchanged target.

## Personally inspected all four raw fronts and all four overlays

Each `{flow,boxing}-{low,high}/render.png` is the raw1024×1024 runtime canvas, not the earlier1192×1193 CSS diagnostic. Each `comparison/composite.png` is the existing original-reference/actual50–50 overlay. All eight were personally opened after capture. Original/solid-GPU/reference/browser-reference/mask/diff/region/score files are preserved unchanged.

- **Flow:** open fingers point down rather than forming the reference grips. Forearm contours project beyond the reference. Knees/shins and foot outline/direction still miss. The upper torso overlaps more closely. Original swords remain visible in the overlay, but the unchanged Flow BODY mask excludes equipment; missing swords are not a scoring excuse.
- **Boxing:** raised OPEN palms are not reference fists/gloves. Actual head shape/outline, elbow contours and foot/heel/boot shapes remain visibly different. The new stance is closer than SCORE001, but the feet still miss substantially. No neutral-rest head-height reauthoring is reopened by these posed2D comparisons.
- LOW faceting/angular elbow contours and knee crease artifacts remain. HIGH reconstruction ripples remain conspicuous over the head, torso and limbs. No clean deformation, full-sole contact or intersection-free-body claim follows from this score.

Selected existing region IoUs (LOW/HIGH; left/right are the metric's fixed labels):

| Region | Flow LOW | Flow HIGH | Boxing LOW | Boxing HIGH |
|---|---:|---:|---:|---:|
| Head |.86897|.86961|.78044|.79761|
| Torso |.92954|.92725|.88654|.88959|
| Left shin |.61685|.62786|.77333|.77938|
| Right shin |.78252|.78752|.86689|.86539|
| Left foot |.51233|.52816|.48959|.50337|
| Right foot |.46546|.47175|.58700|.58861|
| Left hand crop |.39085|.40064|.93048|.93319|
| Right hand crop |.44369|.44868|.91621|.92614|

These region boxes are caller-supplied crops, NOT anatomical segmentation or independent hand/fist approval. In particular, the high Boxing hand-crop scores do not make the visibly OPEN palms into fists. Full regional pixel counts and residuals remain in each original `comparison/score.json`.

## Exact approved execution

No rebuild. Same actual `dist-ghosts-r7-trellis-production-002`, source checkpoint `97c8ffbd6738da119fb34d50d8fb65fefb264c50`, pinned renderer `453d94aa162b4b3a16f3b3922e8787877b3d6082`:

- HIGH `087c1d1d31b8293c71c5bf20fe4e0293f69dc3e8b591bdc92f178f150c0cf2a2`.
- LOW `149dd4bb20ab2ea799373263af37c7957b14b24fcb645e01caa53100e48cb7aa`.

Actual local bundle and remote copied pair matched. Parent had personally opened ALL24 production002 Mesh originals plus desktop/mobile and qualified QA and cleanup before granting this separate score GO. The existing required `production-002/qa-001/lead-disposition.md` records that actual review before the first scorer invocation; no raw QA result was rewritten.

Unchanged `node scripts/capture-ghosts-r6-silhouette.mjs`, same metric library/original masks/all four0.90 targets as successful SCORE001 invocation. Explicit owning WorkingDirectory and only new run identities:

```text
AEROBEAT_R6_ENGINE_EVIDENCE=/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate/design/ghosts/evidence/round7-trellis-production-002/qa-001
AEROBEAT_R6_SCORE_OUT=/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate/design/ghosts/evidence/round7-trellis-score-002
AEROBEAT_R6_QA_URL=http://127.0.0.1:37391/review/ghosts-r5.html
AEROBEAT_R6_ENDPOINT_FILE=/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate/.tmp/round7-trellis-score-002/browser-endpoint.txt
```

Original reference/mask hash assertions passed. Actual fixed camera `[0,1.65,-7]` toward `[0,1.65,0]`, FOV30, raw1024²/DPR1/antialiasfalse;31-joint skin, authored rotation clip, uploaded-stream/index parity and512-value palette checks passed. The generic metric library itself labels camera/DPR caller-supplied; the unchanged capture driver separately asserted these actual runtime facts. No camera/mask/reference/threshold/body/rest/pose/source/test changes or retry.

## Actual containment and physical cleanup

Fresh registry query and actual C host/process/headroom/unused-port admission;121810640896bytes available. Own standing claim `f54952b6c61c43f79c91ed2b1958f83a` retained. Fresh C root `/home/derrick/aerobeat-r7-trellis-score-002`, browser/server unit `aerobeat-r7-trellis-score-002.service`, local scorer unit `aerobeat-r7-trellis-scorer-002.service`,37391/37392. Existing Chromium/Node/Playwright/software renderer and project favicon only; no browser loan/dependencies/GPU model/B workload.

Exact44-line SCORE001 helper reused with ONLY root/unit/port identifiers changed. Native browser180s/local scorer150s limits plus absolute04:00ET stop. C browser's actual8GiB/noSwap/CPU0–7 was verified before endpoint/context:10processes/71actual kernel threads all0–7. Subsequent return/final observations contain95/92TIDs, ALL0–7. **Sampling limitation:** the nominal `actual-during.json` observation was collected after capture completion while the browser remained alive, not during active scoring. The local `driver-during.txt` was also sampled after its unit unloaded and shows inactive/default values; those are NOT live confinement evidence. The local invocation explicitly set150s/8GiB/noSwap/CPU0–7, but live local-thread/limit observations were not collected. No rerun is authorized to repair this evidence gap. Browser scope peak580612096bytes/swap0; local scorer143.8MiB/swap0. Browser2239 collectedexit0/92.455s; scorer2241 collectedexit0; forward2240 stopped and collected.

**Independent physical cleanup verified03:38:28ET, December7,2026.** All10observed ownedPIDs and97unique observedTIDs absent, exact browser cgroup absent, remote private root/profile removed, C and local ports37391/37392 refused, local scorer unit absent/inactive. GPU compute query exit0/empty; host SwapFree unchanged. Raw controls are in `control/`. Local `.tmp/round7-trellis-score-002` control staging was removed after copying them. No owned workload remains.

Parent's staged/checkpoint work and protected old/native/production data remain untouched. No worker stage/commit/publication/default/C4 message. Numeric FAIL is final measurement, not retry permission.

## Lead qualification and stop

The Lead independently opened all four raw1024 fronts and all four original overlays. The Lead also checked the actual case JSONs, exact four reported IoUs, unresized1024 dimensions, pinned453 renderer/31-joint body, and physical10PID/97TID/cgroup/root/ports/driver/GPU absence. The visible residuals above remain. The original capture driver and metric source were not changed; only the two approved authoring scripts differ from the baseline.

The final resource sampling gap remains **UNQUALIFIED**, not an observed escape and not fixed by retrying. Bead `aerobeat-web-assembly-yddvd.11` records the existing-sampler ordering fix for a separately approved future run; C4 owns it. The Lead sent C4 the four overlays and exact failure outcome in message `b2a319fc-1eb7-4783-8a76-df377442504d`. C4 owns the target question for Derrick. No additional product work is authorized.

Native acceptance tracker684882 retains all38 original required rows and unchanged targets. Six local-built technical rows pass; all four original silhouette targets fail. Historical installed/runtime passes are not new-model approval. The hand/installed/art/recorded31-retarget/Quest gates remain open.
