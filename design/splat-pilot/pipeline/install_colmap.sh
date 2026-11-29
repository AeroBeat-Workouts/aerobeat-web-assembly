cd ~/aerobeat-splat-pilot/mamba
export MAMBA_ROOT_PREFIX=$PWD/root
echo STAGE colmap install start $(date +%T)
./bin/micromamba create -y -p $PWD/colmap -c conda-forge "colmap=4.2.1=cpu_lgpl*" && echo STAGE colmap ok $(date +%T) || echo STAGE colmap FAILED
