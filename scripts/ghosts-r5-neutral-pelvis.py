"""Polish the observed R5-005 anterior groin defect, preserving vertices/skin.
CPU Blender only. Input retained blend, output exclusive new trial directory.
No raw-master, image, camera or runtime-solver changes.
"""
import bpy
import importlib.util
import json
from pathlib import Path
import sys

args=sys.argv[sys.argv.index('--')+1:]
helper, source, template_path, output=map(Path,args)
output.mkdir(parents=True,exist_ok=False)
(output/'run-script.py').write_text(Path(__file__).read_text())
spec=importlib.util.spec_from_file_location('rig',helper)
rig=importlib.util.module_from_spec(spec);spec.loader.exec_module(rig)
template=json.loads(template_path.read_text())
bpy.ops.wm.open_mainfile(filepath=str(source))

def smoothstep(a,b,x):
    t=max(0.,min(1.,(x-a)/(b-a)))
    return t*t*(3-2*t)

def neutralize(obj):
    moved=0; maximum=0.
    # Canonical front is -Z. A softly feathered, smooth pelvic surface replaces
    # only the protruding central anterior detail. Back, hip outline, outer
    # thighs and skin groups remain untouched; small local holes may be filled.
    for v in obj.data.vertices:
        x,y,z=v.co
        lateral=1-smoothstep(.085,.205,abs(x))
        vertical=smoothstep(1.12,1.25,y)*(1-smoothstep(1.55,1.72,y))
        anterior=1-smoothstep(-.075,-.025,z)
        influence=lateral*vertical*anterior
        plane=-.08-.38*(y-1.22)
        target=max(z,plane)
        dz=(target-z)*influence
        if dz>1e-8:
            v.co.z+=dz;moved+=1;maximum=max(maximum,dz)
    # The first retained polish006 still exposed a short dangling crease in
    # high front view. Locally relax that dense anterior patch and close only
    # its small existing boundary holes; do not alter the surrounding thighs.
    import bmesh
    bm=bmesh.new();bm.from_mesh(obj.data)
    def patch(v):
        x,y,z=v.co
        return (1-smoothstep(.07,.18,abs(x)))*smoothstep(1.16,1.28,y)*(1-smoothstep(1.48,1.66,y))*(1-smoothstep(-.07,-.025,z))
    for _ in range(60 if len(bm.verts)>10000 else 6):
        updates=[]
        for v in bm.verts:
            weight=patch(v)
            if weight>0 and v.link_edges:
                average=sum((e.other_vert(v).co for e in v.link_edges),v.co*0)/len(v.link_edges)
                updates.append((v,v.co.lerp(average,.45*weight)))
        for v,co in updates:v.co=co
    edges=[e for e in bm.edges if e.is_boundary and all(patch(v)>.05 for v in e.verts)]
    filled=bmesh.ops.holes_fill(bm,edges=edges,sides=12)['faces'] if edges else []
    added_faces=len(filled)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(obj.data);bm.free()
    obj.data.update()
    return {'changed_vertices':moved,'maximum_front_retraction_wu':maximum,'small_patch_holes_filled':added_faces,
            'region':'abs(x)<.205,1.12<y<1.72,z<-.025; smooth feather',
            'vertex_count_and_skin_groups_preserved':True,'local_patch_relaxation':True}

report={'source_blend':str(source),'method':'local anterior 3D pelvis retraction; no camera/image warp'}
meshes={label:next(o for o in bpy.context.scene.objects if o.type=='MESH' and o.name.startswith('R5 '+label+' derived')) for label in ['high','low']}
for label,obj in meshes.items():
    report[label+'_polish']=neutralize(obj)
    # Reuse exact existing weights rather than re-solving/pruning the skin.
    groups={g.index:int(g.name.rsplit('-',1)[1]) for g in obj.vertex_groups}
    weights=[]
    for v in obj.data.vertices:
        row=sorted([(groups[g.group],g.weight) for g in v.groups if g.weight>0],key=lambda p:-p[1])
        if not 1<=len(row)<=4:raise RuntimeError('Existing skin does not have 1..4 influences')
        while len(row)<4:row.append((row[0][0],0.))
        weights.append(row)
    report[label]=rig.write_glb(obj,weights,template,output/(label+'.glb'))
    for other in meshes.values():other.hide_render=True
    obj.hide_render=False
    for item in list(bpy.context.scene.objects):
        if item.type in {'LIGHT','CAMERA'}:bpy.data.objects.remove(item,do_unlink=True)
    report[label+'_preview']=rig.previews(obj,output,up_axis=1,prefix=label)
meshes['high'].hide_render=False;meshes['low'].hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=str(output/'rig.blend'))
(output/'build.json').write_text(json.dumps(report,indent=2)+'\n')
print('R5_NEUTRAL_PELVIS '+json.dumps(report),flush=True)
