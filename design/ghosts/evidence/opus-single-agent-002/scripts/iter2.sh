#!/bin/bash
# iter2.sh <tag> <params.py> [extra.py]: rebuild cage v2 in the live Blender, render 4 views+mask, fetch, compose
E=$(dirname $0)/..; T=$1
cat $E/scripts/cage2.py $E/scripts/render.py $2 ${3:-/dev/null} > /tmp/_it.py
cat >> /tmp/_it.py <<PY
ob=build(P)
dg=bpy.context.evaluated_depsgraph_get(); me=ob.evaluated_get(dg).to_mesh(); me.calc_loop_triangles()
import bmesh as _b; _bm=_b.new(); _bm.from_mesh(ob.data)
print('cage verts',len(ob.data.vertices),'faces',len(ob.data.polygons),'subd2 tris',len(me.loop_triangles),'nonmanifold',sum(1 for e in _bm.edges if not e.is_manifold and not (abs(e.verts[0].co.x)<1e-6 and abs(e.verts[1].co.x)<1e-6)))
render_views('$T')
PY
$E/scripts/run.sh /tmp/_it.py && $E/scripts/fetch.sh $T $E/iter/$T && python3 $E/scripts/compose.py $E/iter/$T
