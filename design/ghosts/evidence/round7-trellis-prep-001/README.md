# R7 TRELLIS plain-shape comparison — CPU preparation only

Owner: Bead aerobeat-web-assembly-yddvd.9. Blender remains first priority. Do not run this command until parent checkpoint/explicit GO, the current Blender workload is physically cleaned up, and fresh standing B14933e47 registry/hostname/process/GPU/headroom checks pass. No 2D generation or new model work ran during preparation.

## Exact successful path reused, no product-source change

Use unchanged `scripts/ghosts-r5-trellis-geometry.py` and its already installed copy `/home/derrick/aerobeat-asset-pilot/ghosts-r5-001/ghosts-r5-trellis-geometry.py`. Local and remote SHA256 match: 0811105cde04fcab16d506ec9e6853eedbedac8f64b103eb00d288cedb89ff1e. It is already parameterized by image, new output directory, seed, pipeline type and root. No new R7 driver is necessary.

Actual R5 success is retained in `design/ghosts/evidence/round5-trellis-geometry-001/run.log` and counts.json: seed42, 1024_cascade, 119.18 seconds, 1,057,256 raw vertices/2,113,344 triangles; processed=false/textured=false, exit0. Remote journal still records its exact successful launch. Its transient systemd unit has expired (systemctl cat returns no files); this is not a missing container or helper. Cached image metadata confirms exact immutable ID `sha256:272362ad83946ee92df8610d4f8a885d47e456314f07a457f41a337bffee2924` (aerobeat-pilot-trellis:local), workdir /w. No container was started for this inspection.

Installed TRELLIS.2 checkout: `/home/derrick/aerobeat-asset-pilot/src/TRELLIS.2`, commit75fbf0183001ed9876c8dbb35de6b68552ee08bd. Existing host root `/home/derrick/aerobeat-asset-pilot` mounts as /w. Existing shim `/w/shim`, CUDA13.0 host mount, flash_attn attention and sparse-attention backends match the successful R5 launch. Do not use the unrelated Blender container or change its active files.

Existing cache snapshots, each singular and present by metadata:
- microsoft/TRELLIS.2-4B: af44b45f2e35a493886929c6d786e563ec68364d.
- microsoft/TRELLIS-image-large sparse decoder: 25e0d31ffbebe4b5a97464dd851910efc3002d96.
- camenduru/dinov3-vitl16-pretrain-lvd1689m: 3c276edd87d6f6e569ff0c4400e086807d0f3881.
- Existing BiRefNet/config/weights in /w/models_local/BiRefNet.

## Plain geometry API, never nvdiffrast

The unchanged helper strips texture weights from a private config, then calls preprocess_image → get_cond → sample_sparse_structure → sample_shape_slat_cascade → decode_shape_slat → raw vertex/face tensor copy → its own binary PLY writer. It NEVER calls pipeline.run, decode_latent, texture samplers/exporters, Mesh cleanup/fill_holes, CuMesh or a rasterizer.

Its existing import guard denies nvdiffrast and O-Voxel postprocess/rasterize imports. It bypasses only O-Voxel's eager package initializer, keeps real geometry extension paths and provides a fail-on-use CuMesh placeholder. The geometry converter uses O-Voxel CUDA hashmap operations, not BVH/rasterization. Existing five CPU tests cover config texture exclusion, geometry-only orchestration, denied imports and raw PLY validity/preservation. This is the already successful guarded path, not a new bypass. Runtime failures must stop, not cause a full pipeline fallback.

License facts inspected in cached sources/cards: TRELLIS.2 source and TRELLIS.2-4B model declare MIT; BiRefNet card declares MIT. DINOv3 card declares the custom DINOv3 license, NOT MIT. The container carries NVIDIA's Deep Learning Container License. No blanket license clearance for every binary/dependency is newly asserted; this reuses the already approved R5 stack without downloads or changed dependencies. Excluding nvdiffrast is an explicit enforced execution requirement, not a claim that all transitive software is MIT.

## Exact R7 input and existing preprocessing

ONLY `/w/ghosts-r7-reference-001/trial-012-concept-b-pose-reference/front/front.png`, SHA256 ab550a19a6a902665b812bbf68aae5a8aed2a1c892bf4acc75240b61b4a4a228, the approved 012 body. Never failed013/014 or a substitute silhouette. Leave 012 unchanged; recheck exact remote hash before GO.

The installed preprocess_image implementation uses existing nonopaque RGBA alpha when present; otherwise it invokes the existing cached BiRefNet background remover. It reduces dimensions above1024, derives a square crop from alpha>0.8, and premultiplies RGB by alpha. Approved012 is RGB1536², so pass it unchanged and reuse that native cached background removal at inference. No authored alpha or threshold silhouette is needed now. Helper saves actual preprocessed.png for later inspection; segmentation and inferred hidden volumes are not already validated for this new input. Do not load BiRefNet now merely to produce a prep mask.

## ONE concrete later command — NOT EXECUTED

After parent GO, on verified dgx-spark-b, with unique output/log/container names absent:

```sh
systemd-run --user --pipe --wait --unit=aerobeat-r7-trellis-001 \
  -p AllowedCPUs=0-7 -p CPUAffinity=0-7 -p MemoryMax=110G -p MemorySwapMax=0 \
  -p KillMode=control-group -p TimeoutStopSec=20s -p RuntimeMaxSec=900s \
  /usr/bin/python3 /home/derrick/aerobeat-asset-pilot/ghosts-r5-001/ghosts-r5-run-stage.py \
  --log /home/derrick/aerobeat-asset-pilot/ghosts-r7-reference-001/trellis-001-memory.jsonl \
  --timeout 850 --container aerobeat-r7-trellis-001 -- \
  docker run --rm --pull=never --network=none --name aerobeat-r7-trellis-001 \
  --memory=110g --memory-swap=110g --cpuset-cpus=0-7 --gpus all --ipc=host --ulimit memlock=-1 \
  -v /home/derrick/aerobeat-asset-pilot:/w -v /usr/local/cuda-13.0:/usr/local/cuda:ro -w /w \
  -e HF_HOME=/w/hf -e HF_HUB_OFFLINE=1 -e TRANSFORMERS_OFFLINE=1 -e HOME=/w/home \
  -e OMP_NUM_THREADS=4 -e OPENBLAS_NUM_THREADS=4 -e MKL_NUM_THREADS=4 -e PYTHONUNBUFFERED=1 \
  -e PYTHONPATH=/w/shim:/w/src/TRELLIS.2 -e ATTN_BACKEND=flash_attn -e SPARSE_ATTN_BACKEND=flash_attn \
  sha256:272362ad83946ee92df8610d4f8a885d47e456314f07a457f41a337bffee2924 \
  python -c 'import runpy,sys,torch; torch.set_num_threads(4); torch.set_num_interop_threads(1); sys.argv=["/w/ghosts-r5-001/ghosts-r5-trellis-geometry.py","/w/ghosts-r7-reference-001/trial-012-concept-b-pose-reference/front/front.png","/w/ghosts-r7-reference-001/trellis-geometry-001","--seed","42","--pipeline-type","1024_cascade"]; runpy.run_path(sys.argv[0],run_name="__main__")'
```

The command only adds the current CPU/no-swap limits and explicit thread counts to the recorded R5 recipe; both Docker and native controls are needed because Docker's process cgroup is separate from the invoking client unit. No image pull/network, weight download or installation is permitted. The command's torch import occurs ONLY in the future authorized inference, not during this prep. The unchanged guard runs before TRELLIS imports; torch itself is not a prohibited rasterizer. Verify ALL actual live model thread affinities, not environment alone. Existing watchdog stops at102GiB host used or available<8GiB, or850 seconds; it stops its named container. Independently collect the job, prove named container/PIDs/cgroups/helper/GPU compute are gone and retain claim/unrelated processes afterward. No automatic retry.

## Actual CPU checks and scope

Existing geometry test suite passes5/5; --help passes; source compilation passes without execution; local/remote helper hashes agree; source012 hash/mode/dimensions checked; planned output is outside shared trellis_local; bootstrap syntax compiles without importing torch. Only metadata/text copies were read remotely; no container/native/Blender/GPU/model workload or background job was started. No hardware claim/release, new dependencies/downloads, product-source edits, stages, commits, publication or deletion. This README is the only owned new repo file.

Remaining work is explicitly later: inspect actual extracted master/preprocessed image, then clean/rig proper hands on R6's31-joint twist/wrist/hand hierarchy with normalized weights, high/low<6000 and zero maps; four actual neutral views BEFORE unchanged original-B0.90 comparison and rotation-only poses. This preparation neither produces geometry nor passes any model/art/score requirement. Parent checkpoint and separate post-Blender GO are the next action.
