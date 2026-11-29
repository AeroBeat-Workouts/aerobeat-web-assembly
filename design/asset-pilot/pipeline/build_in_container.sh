#!/bin/bash
# runs inside lmsysorg/sglang:nightly-dev-cu13-20260918-20518d85 with host cuda-13.0 at /usr/local/cuda with /w = ~/aerobeat-asset-pilot
set -x
export CUDA_HOME=/usr/local/cuda PATH=/usr/local/cuda/bin:$PATH
export TORCH_CUDA_ARCH_LIST="12.1" MAX_JOBS=16 PIP_CACHE_DIR=/tmp/pipcache

st(){ echo "$(date -Is) STAGE build $*" | tee -a /w/logs/stages.log; }
st start; python -c "import torch;print(torch.__version__, torch.version.cuda, torch.cuda.get_device_capability())"
pip list 2>/dev/null | grep -i -E "^torch|flash|xformers|triton|transformers|diffusers|opencv|pillow"
st basic
pip install imageio imageio-ffmpeg tqdm easydict opencv-python-headless ninja trimesh tensorboard pandas lpips zstandard kornia timm gguf accelerate sentencepiece protobuf plyfile 2>&1 | tail -3
pip install --no-deps /w/src/utils3d 2>&1 | tail -2 ; st basic rc=$?
for e in nvdiffrast nvdiffrec CuMesh FlexGEMM TRELLIS.2/o-voxel; do
  st ext $e begin
  ( cd /w/src/$e && pip install --no-build-isolation --no-deps . ) > /w/logs/build-$(basename $e).log 2>&1
  st ext $e rc=$?
done
python - <<PY
import importlib
for m in ["nvdiffrast.torch","nvdiffrec_render" ,"cumesh","flex_gemm","o_voxel","utils3d","flash_attn","xformers"]:
    try: importlib.import_module(m); print("IMPORT OK", m)
    except Exception as e: print("IMPORT FAIL", m, repr(e)[:200])
PY
st done
chown -R 1000:1000 /w/src /w/logs
