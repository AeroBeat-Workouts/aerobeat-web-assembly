"""Bounded CPU diagnosis for observed heat/voxel failure; not an exporter."""
import bpy
import importlib.util
import json
from pathlib import Path
import sys
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
spec=importlib.util.spec_from_file_location('rig',args[0])
rig=importlib.util.module_from_spec(spec);spec.loader.exec_module(rig)
output=Path(args[2]);output.mkdir(exist_ok=False)
report={'blender':bpy.app.version_string,'openvdb':bpy.app.build_options.openvdb}
rig.setup_scene()
bpy.ops.mesh.primitive_uv_sphere_add()
control=bpy.context.object
control.data.remesh_voxel_size=.1
try:
    bpy.ops.object.voxel_remesh()
    report['sphere_voxel']={'vertices':len(control.data.vertices),'faces':len(control.data.polygons)}
except Exception as e:report['sphere_voxel_error']=str(e)
bpy.data.objects.remove(control,do_unlink=True)
bpy.ops.wm.ply_import(filepath=args[1])
obj=bpy.context.object
report['objects']=[{'name':o.name,'type':o.type} for o in bpy.context.scene.objects]
report['raw']={'vertices':len(obj.data.vertices),'faces':len(obj.data.polygons),'users':obj.data.users,'bounds':rig.bounds(obj),'matrix':list(map(list,obj.matrix_world))}
lo,hi=rig.bounds(obj);scale=3.42/(hi[2]-lo[2]);cx=(lo[0]+hi[0])/2;cy=(lo[1]+hi[1])/2
for v in obj.data.vertices:
    x,y,z=v.co;v.co=(-(x-cx)*scale,(z-lo[2])*scale-.22,(y-cy)*scale)
obj.data.update()
report['decimate']=rig.decimate(obj,150000)
report['decimated']={'vertices':len(obj.data.vertices),'faces':len(obj.data.polygons),'bounds':rig.bounds(obj)}
import bmesh
bm=bmesh.new();bm.from_mesh(obj.data)
report['topology']={'boundary_edges':sum(e.is_boundary for e in bm.edges),'nonmanifold_edges':sum(not e.is_manifold for e in bm.edges),'loose_vertices':sum(not v.link_faces for v in bm.verts),'zeroarea_faces':sum(f.calc_area()<1e-14 for f in bm.faces),'volume':bm.calc_volume(signed=True)}
bm.free()
bpy.ops.wm.save_as_mainfile(filepath=str(output/'decimated.blend'))
activate=rig.activate;activate(obj)
obj.data.remesh_voxel_size=.025
try:
    bpy.ops.object.voxel_remesh()
    report['body_voxel']={'vertices':len(obj.data.vertices),'faces':len(obj.data.polygons),'bounds':rig.bounds(obj)}
except Exception as e:report['body_voxel_error']=str(e)
(output/'diagnosis.json').write_text(json.dumps(report,indent=2)+'\n')
print('R5_DIAGNOSIS '+json.dumps(report),flush=True)
