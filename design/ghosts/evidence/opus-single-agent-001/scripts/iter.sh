#!/bin/bash
# iter.sh <tag> <params.py> [extra.py]: rebuild cage in live Blender, render, fetch, compose
E=$(dirname $0)/..; T=$1
cat $E/scripts/cage.py $E/scripts/render.py $2 ${3:-/dev/null} > /tmp/_it.py
cat >> /tmp/_it.py <<PY
ob=build(P)
dg=bpy.context.evaluated_depsgraph_get(); me=ob.evaluated_get(dg).to_mesh()
me.calc_loop_triangles(); print('cage verts',len(ob.data.vertices),'faces',len(ob.data.polygons),'eval tris',len(me.loop_triangles))
render_views('$T')
PY
$E/scripts/run.sh /tmp/_it.py && $E/scripts/fetch.sh $T $E/iter/$T && python3 $E/scripts/compose.py $E/iter/$T
