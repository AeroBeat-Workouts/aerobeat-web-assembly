"""One bounded pinned-Blender discriminator; no candidate render/export."""
import bpy, json, math, os, sys
from pathlib import Path

root=Path('/home/derrick/aerobeat-asset-pilot/ghosts-r7-001')
out=root/'diagnostic-001'
out.mkdir(exist_ok=False)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16)
obj=bpy.context.object
obj.data.remesh_voxel_size=.1
result={'version':bpy.app.version_string,'buildHash':bpy.app.build_hash.decode(),
        'openvdb':bool(bpy.app.build_options.openvdb),
        'sphereBefore':{'vertices':len(obj.data.vertices),'polygons':len(obj.data.polygons)}}
try:
    bpy.ops.object.voxel_remesh()
    result['sphereVoxel']={'pass':True,'vertices':len(obj.data.vertices),'polygons':len(obj.data.polygons)}
except RuntimeError as exc:
    result['sphereVoxel']={'pass':False,'error':str(exc)}
result['actualBlenderThreads']={p.name:sorted(os.sched_getaffinity(int(p.name))) for p in Path('/proc/self/task').iterdir()}
assert all(set(mask)<=set(range(8)) for mask in result['actualBlenderThreads'].values())
print('R7_DISCRIMINATOR '+json.dumps(result),flush=True)
(out/'result.json').write_text(json.dumps(result,indent=2)+'\n')
if not result['openvdb'] and not result['sphereVoxel']['pass']:
    # Confirm the existing native non-VDB modifier works on the same positive
    # sphere, without making a body or changing product source.
    mod=obj.modifiers.new('Non-VDB native probe','REMESH')
    mod.mode='SMOOTH';mod.octree_depth=5;mod.use_remove_disconnected=False
    try:
        bpy.ops.object.modifier_apply(modifier=mod.name)
        result['nativeRemesh']={'pass':len(obj.data.vertices)>0,'vertices':len(obj.data.vertices),'polygons':len(obj.data.polygons)}
    except RuntimeError as exc:
        result['nativeRemesh']={'pass':False,'error':str(exc)}
    (out/'result.json').write_text(json.dumps(result,indent=2)+'\n')
    print('R7_BACKEND_RESULT '+json.dumps(result),flush=True)
else:
    # Only if the discriminator does NOT establish unsupported backend, capture
    # actual candidate state immediately before its remesh, then stop.
    source=(root/'scripts/ghosts-r7-reference-blender.py').read_text()
    boundary="    bpy.ops.object.voxel_remesh()"
    assert source.count(boundary)==1
    instrument="""    coords=[tuple(v.co) for v in high.data.vertices]
    facts={'vertices':len(coords),'polygons':len(high.data.polygons),
           'finite':all(all(math.isfinite(x) for x in v) for v in coords),
           'bounds':[[min(v[i] for v in coords),max(v[i] for v in coords)] for i in range(3)]}
    bm=bmesh.new();bm.from_mesh(high.data);todo=set(bm.verts);components=0
    while todo:
        components+=1;stack=[todo.pop()]
        while stack:
            for edge in stack.pop().link_edges:
                for vertex in edge.verts:
                    if vertex in todo:todo.remove(vertex);stack.append(vertex)
    bm.free();facts['components']=components
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'pre-remesh.blend'))
    (out/'joined-mesh.json').write_text(json.dumps(facts,indent=2)+'\\n')
    print('R7_JOINED_BOUNDARY '+json.dumps(facts),flush=True)
    raise SystemExit(0)
"""
    sys.argv=['probe','--','--front',str(root/'design/ghosts/evidence/round7-reference-001/trial-012-concept-b-pose-reference/front/front.png'),
              '--out',str(root/'design/ghosts/evidence/round7-blender-001/diagnostic-joined-001'),'--neutral-only']
    scope={'__name__':'__main__','__file__':str(root/'scripts/ghosts-r7-reference-blender.py'),'out':out}
    exec(compile(source.replace(boundary,instrument),'<instrumented actual R7 boundary>','exec'),scope)
