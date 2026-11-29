cd ~/aerobeat-splat-pilot/src/gsplat && . ../../venv/bin/activate
export CPATH=/home/derrick/aerobeat-splat-pilot/pyhdr/usr/include/python3.12:/home/derrick/aerobeat-splat-pilot/pyhdr/usr/include
export CUDA_HOME=/usr/local/cuda-13.0 PATH=/usr/local/cuda-13.0/bin:$PATH TORCH_CUDA_ARCH_LIST=12.1 MAX_JOBS=16 BUILD_NO_CUDA=0
echo STAGE gsplat build start $(date +%T)
pip install -v --no-build-isolation --no-deps . && echo STAGE gsplat build ok $(date +%T) || echo STAGE gsplat build FAILED $(date +%T)
