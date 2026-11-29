# usage: colmap_run.sh dataset_dir [matcher] ; CPU COLMAP 4.2.1 (conda-forge, BSD-3 / LGPL build)
D=$1; M=${2:-exhaustive}; C=~/aerobeat-splat-pilot/mamba/colmap/bin/colmap
export LD_LIBRARY_PATH=~/aerobeat-splat-pilot/mamba/colmap/lib QT_QPA_PLATFORM=offscreen
cd $D && rm -rf db.db sparse && mkdir -p sparse
t=$(date +%s)
$C feature_extractor --database_path db.db --image_path images --ImageReader.mask_path masks --ImageReader.single_camera 1 --ImageReader.camera_model SIMPLE_PINHOLE --FeatureExtraction.use_gpu 0 --SiftExtraction.max_num_features 8192 > colmap_feat.log 2>&1 || $C feature_extractor --database_path db.db --image_path images --ImageReader.mask_path masks --ImageReader.single_camera 1 --ImageReader.camera_model SIMPLE_PINHOLE > colmap_feat.log 2>&1
echo STAGE colmap features $(( $(date +%s)-t ))s
$C ${M}_matcher --database_path db.db --FeatureMatching.use_gpu 0 > colmap_match.log 2>&1 || $C ${M}_matcher --database_path db.db > colmap_match.log 2>&1
echo STAGE colmap match $(( $(date +%s)-t ))s
$C mapper --database_path db.db --image_path images --output_path sparse > colmap_map.log 2>&1
echo STAGE colmap mapper $(( $(date +%s)-t ))s
for m in sparse/*/; do $C model_analyzer --path $m 2>&1 | grep -E "Registered images|Points|Mean reprojection|Mean track" | sed "s#^#$m #"; done
