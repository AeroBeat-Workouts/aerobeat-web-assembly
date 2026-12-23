# Offline refusal and restore cases, one rig run each. Run on dgx-spark-d in the work folder.
cd "$(dirname "$0")/.."
B="--song=1436e --play=8"
bash rig.sh r-wrongxr --wrong-xr -- $B --runs=2 --wait-xr=45
bash rig.sh r-free --tier=free -- $B --runs=2
bash rig.sh r-dailytheme --daily-theme=winter-holidays -- $B --runs=2
bash rig.sh r-athletetheme --athlete-theme=frutiger-aero -- $B --runs=2
bash rig.sh r-notready --not-ready -- $B --runs=2
bash rig.sh r-429 --api429=/v1/maps/beatsaver/1436e -- $B --runs=2
bash rig.sh r-reference '--seed-reference={"themeId":"frutiger-aqua","mapId":"1436e","difficulty":4,"mode":"mixed","lane":"360","build":"other-build","foveation":0.5}' -- $B --runs=2
bash rig.sh r-noscale -- --song=1436e --play=8 --runs=5,2
bash rig.sh r-sigint '--sigint-after=theme hidden' -- --song=1436e --play=40 --runs=4
