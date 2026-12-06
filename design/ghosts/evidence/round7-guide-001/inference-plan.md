# Trial005 guide conditioning — execution plan

## Resource and approval boundary

CPU-only local preparation completed08:53 ET Dec6. No SSH, B/C access, native unit, Torch/model import, inference, install or download occurred in this preparation. The original12:00 estimate is superseded: C4 confirmed Form finished09:28 with cleanup verified and explicitly released Spark-B09:32. Parent resumed the worker for this bounded batch now, subject to fresh preflight; the clock alone is never clearance. Use C4 claim14933e47ae114fcb9a5479bca18a7c0a, same existing Klein4B/cache/environment, one workload, CPUs0–7,110GiB/noSwap and existing host-memory watchdog. C remainsgpu:false. No polling agent/job is scheduled.

Parent accepted `front-guide.png` ONLY as input for a conditioning test. SHA256 `3b36dce5c361a623742d8982be44a7671b8ea5a68d7adf9a832dce99ac0c2298`. It measures B's outer proportions but infers neutral lengths, shoulder joints/depth and generic hands/feet; torso/upper arms deliberately fuller. It is not exact design truth, a3Dmodel or a Derrick-approved reference. Input-image downsampling inside the existing pipeline is not a guarantee of pixel-boundary fidelity.

## One bounded batch

1. After actual B clearance and explicit parent resume, verify hostname, current GPU/process/headroom and actual native/thread constraints. Stage this exact guide and updated existing helper; no new models/packages.
2. Generate ONE guide-conditioned FRONT with `--guide-front`, seed7120605,1536square,4steps/guidance1. New remote output: `/home/derrick/aerobeat-asset-pilot/ghosts-r7-reference-001/trial-005-guide-front/front`. Collect into `design/ghosts/evidence/round7-reference-001/trial-005-guide-front/front`, separate from trials001–004. Do not create or overwrite any old output.
3. Open actual front, record surface/pose/proportion/framing defects, send parent exact PNG immediately. STOP if unusable. No correction/free-prompt loop. No angle inference before parent opens front and accepts it for reference-task continuation.
4. ONLY if usable and parent permits, at most ONE individual true profile, back and FRONT-three-quarter inference each, from that front alone with existing direction-first modes. Stop on an unusable result; no repair loop. Front continuation acceptance is NOT Derrick modelling approval.
5. Collect every job; stop exact owned processes and verify GPU compute gone/native unit inactive/cgroup empty before handing hardware back. Retain C4 claim. Record actual runtime, prompts/input hashes/output defects and cleanup. No modelling/rigging/TRELLIS/scoring/publication.

## Exact future CLI example — DO NOT execute during preparation

The following is an example to run ON confirmed Spark-B only after the resource gate above. It assumes the updated helper and hash-verified guide have been staged at the shown paths and this output/log do not exist. It is not permission to create a unit now.

```sh
root=/home/derrick/aerobeat-asset-pilot/ghosts-r7-reference-001
systemd-run --user --pipe --wait --unit=aerobeat-r7-guide005-front \
  -p AllowedCPUs=0-7 -p CPUAffinity=0-7 \
  -p MemoryMax=110G -p MemorySwapMax=0 \
  -p KillMode=control-group -p TimeoutStopSec=20s -p RuntimeMaxSec=900s \
  /usr/bin/python3 /home/derrick/aerobeat-asset-pilot/ghosts-r5-001/ghosts-r5-run-stage.py \
  --log "$root/trial005-front-memory.jsonl" --timeout 850 -- \
  /usr/bin/env OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=4 MKL_NUM_THREADS=4 \
  HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 \
  /home/derrick/aerobeat-remix/venv/bin/python \
  "$root/ghosts-r7-flux-single-view.py" "$root/front-guide.png" \
  "$root/trial-005-guide-front/front" --view front --seed 7120605 --guide-front
```

Existing watchdog stops host used≥102GiB or available<8GiB. Native/runtime caps do not replace current headroom and actual-thread checks. No other process is authorized to be stopped.

## Local source checks actually run

- `python3 -m py_compile scripts/ghosts-r7-flux-single-view.py`:PASS.
- `python3 scripts/ghosts-r7-flux-single-view.py --help`:PASS; displays mutually exclusive text-only/guide-front modes.
- Standard-library-only prompt/argument checks: six valid mode/view selections PASS (legacy front, guide front, text front, three legacy angles); four invalid combinations rejected with parser exit2 (both flags, guide side, guide reference `-`, text mode with image).
- Checks asserted Torch/diffusers/transformers/Pillow were NOT imported. Exact guide SHA256 matched above.
- `git diff --check`:PASS. No actual model test or inference result claimed.

Guide mode uses the existing image-conditioning API, a short positive shading/preservation prompt and honest `guideFront`/inputStatus/reference hash metadata. Legacy prompts/modes remain available. Only helper and this note changed; guide assets/README and parent plan untouched. Parent owns integration/commit; nothing staged. Beadkgjil: C4 verified actual Form completion/cleanup and released B09:32; parent resumed the bounded trial005 worker09:34. The earlier noon estimate is superseded. Actual inference results belong in the new trial005 evidence, not these source-only preparation checks.
