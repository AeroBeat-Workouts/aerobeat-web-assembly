#!/bin/bash
# iter4.sh <tag> <params.py>: cage -> HIGH (subd3 + muscles) & GAME (subd1 + muscles); render HIGH views + mask
E=$(dirname $0)/..; T=$1
cat $E/scripts/cage3.py $E/scripts/render.py $E/scripts/muscles.py $E/scripts/sculpt.py $2 $E/scripts/cam_tq.py > /tmp/_it.py
cat >> /tmp/_it.py <<PY
for n in ('GhostHigh','GhostGame'):
    if n in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[n])
ob=build(P)
exec(open('/work/lods.py').read())
render_views('$T')
PY
scp -q -o ControlMaster=no -o ControlPath=none $E/scripts/lods.py spark-b:/home/derrick/aerobeat-opus-single-002/lods.py
$E/scripts/run.sh /tmp/_it.py && $E/scripts/fetch.sh $T $E/iter/$T && python3 $E/scripts/compose.py $E/iter/$T
