#!/bin/bash
# final.sh <params.py>: build cage+LODs, bake normal map, rig (31 joints), export .blend + GLB, verify.
E=$(dirname $0)/..
scp -q -o ControlMaster=no -o ControlPath=none $E/scripts/lods.py spark-b:/home/derrick/aerobeat-opus-single-002/lods.py
cat $E/scripts/cage3.py $E/scripts/render.py $E/scripts/muscles.py $E/scripts/sculpt.py $1 $E/scripts/cam_tq.py > /tmp/_f.py
cat >> /tmp/_f.py <<PY
for n in ('GhostHigh','GhostGame','GhostRig'):
    if n in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[n])
ob=build(P); exec(open('/work/lods.py').read())
PY
cat $E/scripts/bake.py $E/scripts/rig.py $E/scripts/export2.py >> /tmp/_f.py
$E/scripts/run.sh /tmp/_f.py | grep -v "INFO\|Draco\|^Info"
