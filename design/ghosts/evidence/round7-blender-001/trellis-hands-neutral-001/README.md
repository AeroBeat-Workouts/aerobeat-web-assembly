# First actual TRELLIS hands-neutral call — technical pass, art not qualified

**ONE call executed; no retry or source fix.** Native exit0 / managed job bash-2185 exit0. Actual Blender4.0.2 ran40.037seconds and physically cleaned up at22:38:08ET on2026-12-06, well before the parent22:50ET bound. `rigged=false`. No poses, GLBs, scores or publication.

## Actual mesh result

`neutral-001/result.json` is the real native output, not a simulation. Each final Right.summary includes BOTH replaced hands.

| LOD | Final vertices | Final triangles | Components | Boundary / nonmanifold / degenerate / inconsistent-winding | Maps |
|---|---:|---:|---:|---|---:|
| high |55892|111780|1|0 / 0 / 0 / 0|0|
| low |2723|5442|1|0 / 0 / 0 / 0|0|

Both fit the high120k/lowSTRICT<6000 budgets. Low has558triangles spare. The actual cuts were exactly Left+1.300137/Right−1.290137; native cut vertices78/74 high and17/16 low agree with the read-only measurements. Canonical coordinates/import counts were checked without any second rotation/scale/floor refit. Saved actual `neutral-001/hands.blend` includes the unrigged new bodies. Frozen rig remains only a reference; unweighted vertices are EXPECTED in this hands-before-rig stage, not rig acceptance. Closed-manifold mesh statistics do not independently prove absence of all triangle self-intersections.

## Personal inspection of ALL16 actual PNGs

Inspected high and low: front, back, side, threequarter, Left dorsal/palm, Right dorsal/palm. All are in `neutral-001/`; body views768², hand views512²,64CPU samples. No image has been composited, substituted or rerendered.

**Clear progress:** the source curled loops/fists are gone. Both hands are open/flat, with four distinct straight parallel fingers and a separate outward thumb. They attach to the retained forearms; no detached hand shell or open seam is visible. Body continuity is retained.

**Concrete residual defects — NOT an art PASS:**

1. The palms remain broad angular/paddle-like forms, with hard planar bands rather than convincing anatomical palm/knuckle shaping. Fingertips are visibly polygonal; thumbs read stiff/pointed rather than softly relaxed. This is clearest in Left-palm and Right-dorsal closeups at BOTH LODs.
2. High-LOD wrists show fan-like pinching/triangular creases and an abrupt surface-quality transition, especially `high-Left-palm.png`; high Right also has a jagged/faceted transition. They are topologically closed, but I would not call the wrists cleanly blended artistically. Low transitions are smoother, with angular palm/heel corners still visible.
3. The actual full-body renders are very bright/washed out, losing face, torso and hand detail; Left-dorsal closeups also clip detail.64samples reduce noise but do not solve this contrast/exposure limitation. Side/front views see the flat hands mostly edge-on; closeups are essential. No rendering adjustment was made under this one-call GO.
4. High retains source reconstruction ridges/facets; low visibly loses source muscle/face detail. These are visible LOD/body residuals, not repaired here.

Parent should inspect/send the four actual high-body views (`high-front.png`, `high-side.png`, `high-back.png`, `high-threequarter.png`) with these caveats and inspect hand closeups. **Do not infer C4 approval from topology/budget success.** No rig or second native call is authorized by this completed GO.

## Actual resource and physical cleanup evidence

Fresh preflight confirmed dgx-spark-b, no active Docker containers/compute GPU apps/load helpers, host used6.574GiB/available115.116GiB. Existing host swap use1.968GiB was pre-existing; THIS native/container cgroup swap remained0. The standing parent claim was not changed/released. Registry list was refreshed twice. Exactly four approved source/frozen files were staged; all seven source/input/frozen-character SHA256 identities matched local files. Native hashes are retained in `identities.sha256`.

The same-shell observer was started BEFORE issuing the native call. `live-threads.jsonl` contains ACTUAL live native and Docker cgroup limits and every observed kernel TID affinity, not launcher flags alone:

- native:134live samples;1404TID-affinity observations; observed memory peak18391040bytes.
- Docker:127live samples;2527TID-affinity observations; observed memory peak234217472bytes.
- EVERY observed mask was exactly0–7; every live sample had memory.max34359738368, memory.swap.max0, cpuset.cpus.effective0–7; observed memory.swap.current0 for both.
- Blender/library threads configured4; actual log reports Blender4.0.2 and64samples. Runtime300/watchdog270, networknone/nopull/noGPU requests/CUDA hidden; immutable image828c…555. `memory.jsonl`, `run.log`, `native-exit.txt`, `start.txt`, `cleanup.txt` are retained.

At22:38:08ET: native inactive/dead/MainPID0/ControlGroupempty/Resultsuccess, owned container ABSENT, no load helpers or GPU compute apps. Fresh read-only recheck22:43:25ET again found inactive/dead/MainPID0/emptycgroup, no containers or GPU compute apps. At22:46:06ET, `cleanup-physical.json` directly confirms BOTH actual recorded native/Docker cgroup paths no longer exist and ALL46 distinct observed kernel TIDs have exited. Observer was waited/stopped. No owned models/helpers remain running; all data and evidence remain, including staged approved files and results. No protected data was deleted; standing claim retained. There was NO fallback, second Blender load, optional rig, pose adapter execution, export, scorer or GPU model load.
