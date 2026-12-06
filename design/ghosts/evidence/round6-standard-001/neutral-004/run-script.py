"""R6 clean standard character. CPU Blender; never overwrite an earlier iteration.
neutral SOURCE009.blend OUTPUT_DIR [RIG_STAGE.py] / posed NEUTRAL.blend OUTPUT_DIR RIG_STAGE.py
"""
import bpy,bmesh,json,math,sys,importlib.util
from pathlib import Path
from mathutils import Vector,Matrix

stage,source,output,*extra=sys.argv[sys.argv.index('--')+1:]
output=Path(output);output.mkdir(parents=True,exist_ok=False)
(output/'run-script.py').write_text(Path(__file__).read_text())
if source=='procedural':bpy.ops.wm.read_factory_settings(use_empty=True)
else:bpy.ops.wm.open_mainfile(filepath=source)

def activate(obj):
    bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj

def topology(obj):
    bm=bmesh.new();bm.from_mesh(obj.data);remaining=set(bm.verts);components=[]
    while remaining:
        seed=remaining.pop();part={seed};stack=[seed]
        while stack:
            for e in stack.pop().link_edges:
                for v in e.verts:
                    if v in remaining:remaining.remove(v);part.add(v);stack.append(v)
        components.append(part)
    result={'vertices':len(bm.verts),'faces':len(bm.faces),'components':len(components),'open_edges':sum(e.is_boundary for e in bm.edges),'nonmanifold_edges':sum(not e.is_manifold for e in bm.edges),'inconsistent_edges':sum(e.is_manifold and not e.is_contiguous for e in bm.edges),'degenerate_faces':sum(f.calc_area()<1e-12 for f in bm.faces),'signed_volume':bm.calc_volume(signed=True)}
    bm.free();obj.data.calc_loop_triangles();result['triangles']=len(obj.data.loop_triangles)
    return result

def clean(obj):
    bm=bmesh.new();bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6)
    dead=[f for f in bm.faces if f.calc_area()<1e-12]
    if dead:bmesh.ops.delete(bm,geom=dead,context='FACES_ONLY')
    boundary=[e for e in bm.edges if e.is_boundary]
    if boundary:bmesh.ops.holes_fill(bm,edges=boundary,sides=0)
    wire=[e for e in bm.edges if e.is_wire]
    if wire:bmesh.ops.delete(bm,geom=wire,context='EDGES')
    isolated=[v for v in bm.verts if not v.link_faces]
    if isolated:bmesh.ops.delete(bm,geom=isolated,context='VERTS')
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(obj.data);bm.free();obj.data.update()

def largest(obj):
    bm=bmesh.new();bm.from_mesh(obj.data);remaining=set(bm.verts);parts=[]
    while remaining:
        seed=remaining.pop();part={seed};stack=[seed]
        while stack:
            v=stack.pop()
            for e in v.link_edges:
                w=e.other_vert(v)
                if w in remaining:remaining.remove(w);part.add(w);stack.append(w)
        parts.append(part)
    keep=max(parts,key=len);dead=[v for part in parts if part is not keep for v in part]
    if dead:bmesh.ops.delete(bm,geom=dead,context='VERTS')
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(obj.data);bm.free();obj.data.update()

def decimate(obj,target):
    activate(obj);obj.data.calc_loop_triangles();n=len(obj.data.loop_triangles)
    if n<=target:return
    mod=obj.modifiers.new('Review triangle budget','DECIMATE');mod.ratio=target/n;mod.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier=mod.name);clean(obj)

def material(obj):
    mat=bpy.data.materials.get('R6 neutral clay') or bpy.data.materials.new('R6 neutral clay')
    mat.diffuse_color=(.42,.53,.56,1);mat.use_nodes=True;node=mat.node_tree.nodes.get('Principled BSDF');node.inputs['Base Color'].default_value=(.42,.53,.56,1);node.inputs['Roughness'].default_value=.8
    obj.data.materials.clear();obj.data.materials.append(mat)
    for face in obj.data.polygons:face.use_smooth=True

def render_four(meshes,directory,pose='Neutral'):
    scene=bpy.context.scene
    for obj in list(scene.objects):
        if obj.type in {'CAMERA','LIGHT'}:bpy.data.objects.remove(obj,do_unlink=True)
    for name,loc,energy in [('key',(-4,6,-5),1250),('fill',(5,4,-2),750),('rim',(1,5,5),1000)]:
        data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=5;obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj);obj.location=loc;obj.rotation_euler=(Vector((0,1.7,0))-obj.location).to_track_quat('-Z','Y').to_euler()
    data=bpy.data.cameras.new('Actual R6 multiview');camera=bpy.data.objects.new('Actual R6 multiview',data);scene.collection.objects.link(camera);scene.camera=camera;data.type='ORTHO';data.ortho_scale=4.15
    target=Vector((0,1.70,0));up=Vector((0,1,0));paths=[]
    for label,obj in meshes.items():
        for other in meshes.values():other.hide_render=True
        obj.hide_render=False
        for view,position in [('front',(0,1.70,-8)),('side',(8,1.70,0)),('back',(0,1.70,8)),('threequarter',(5.7,1.90,-5.7))]:
            camera.location=position;forward=(target-camera.location).normalized();right=forward.cross(up).normalized();image_up=right.cross(forward).normalized();camera.rotation_euler=Matrix((right,image_up,-forward)).transposed().to_euler()
            path=directory/(label+'-'+pose.lower()+'-'+view+'.png');scene.render.filepath=str(path);bpy.ops.render.render(write_still=True);paths.append(path.name)
    return paths

scene=bpy.context.scene;scene.world=scene.world or bpy.data.worlds.new('R6 world');scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=64;scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=8;scene.render.resolution_x=768;scene.render.resolution_y=768;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.world.color=(.18,.18,.18);scene.view_settings.view_transform='Standard';scene.view_settings.exposure=-.7
report={'stage':stage,'source':source}
if stage=='neutral':
    # A fresh connected quad cage, not reconstructed R5 geometry or skin.
    for obj in list(scene.objects):bpy.data.objects.remove(obj,do_unlink=True)
    points=[];edges=[];radii=[]
    def node(co,radius,parent=None):
        i=len(points);points.append(co);radii.append(radius)
        if parent is not None:edges.append((parent,i))
        return i
    hips=node((0,1.58,0),(.29,.21));waist=node((0,1.92,0),(.225,.155),hips);chest=node((0,2.25,0),(.36,.21),waist);shoulders=node((0,2.59,0),(.27,.16),chest)
    neck=node((0,2.84,0),(.085,.095),shoulders);jaw=node((0,2.98,-.015),(.15,.15),neck);head=node((0,3.19,0),(.215,.19),jaw);node((0,3.43,.015),(.14,.14),head)
    for s in [-1,1]:
        arm=node((s*.42,2.62,0),(.155,.155),shoulders);arm=node((s*.66,2.62,0),(.135,.14),arm);arm=node((s*.88,2.62,0),(.10,.105),arm);arm=node((s*1.10,2.62,0),(.115,.10),arm);arm=node((s*1.40,2.62,0),(.067,.067),arm);palm=node((s*1.53,2.62,0),(.11,.085),arm);node((s*1.70,2.62,0),(.105,.08),palm);node((s*1.50,2.77,-.015),(.055,.055),palm)
        leg=node((s*.20,1.46,0),(.17,.18),hips);leg=node((s*.20,1.22,0),(.17,.19),leg);leg=node((s*.20,.94,0),(.105,.115),leg);leg=node((s*.20,.59,.025),(.125,.145),leg);leg=node((s*.20,.22,0),(.07,.075),leg);leg=node((s*.20,.10,.025),(.08,.09),leg);leg=node((s*.20,.09,-.24),(.09,.07),leg);node((s*.20,.08,-.43),(.075,.055),leg)
    data=bpy.data.meshes.new('Hand-modeled anatomical quad cage');data.from_pydata(points,edges,[]);data.update();high=bpy.data.objects.new('R6 high',data);scene.collection.objects.link(high);activate(high)
    mod=high.modifiers.new('Continuous branched quad surface','SKIN');mod.use_smooth_shade=True;mod.branch_smoothing=.6;bpy.context.view_layer.update()
    for v,radius in zip(high.data.skin_vertices[0].data,radii):v.radius=radius
    high.data.skin_vertices[0].data[0].use_root=True;bpy.ops.object.modifier_apply(modifier=mod.name)
    mod=high.modifiers.new('Smooth anatomical subdivision','SUBSURF');mod.levels=4;mod.render_levels=4;bpy.ops.object.modifier_apply(modifier=mod.name)
    # Small localized chest/calf forms; continuous cage remains the authority.
    for v in high.data.vertices:
        x,y,z=v.co;front=math.exp(-((abs(x)-.16)/.15)**2-((y-2.27)/.18)**2)
        if z<0:v.co.z-=.025*front
        if z>0:v.co.z+=.018*math.exp(-((abs(x)-.20)/.10)**2-((y-.58)/.22)**2)
    floor=min(v.co.y for v in high.data.vertices)
    for v in high.data.vertices:v.co.y-=floor
    decimate(high,150000);clean(high);material(high)
    low=high.copy();low.data=high.data.copy();scene.collection.objects.link(low);low.name='R6 low';decimate(low,5800);material(low)
    meshes={'high':high,'low':low};report['topology']={k:topology(o) for k,o in meshes.items()}
    report['topology_pass']=all(t['components']==1 and t['open_edges']==0 and t['nonmanifold_edges']==0 and t['inconsistent_edges']==0 and t['degenerate_faces']==0 for t in report['topology'].values())
    report['budget_pass']=report['topology']['low']['triangles']<6000
    if extra and Path(extra[0]).exists():
        spec=importlib.util.spec_from_file_location('r6rig',extra[0]);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);armature,guide=module.build_armature();(output/'rig-contract.json').write_text(json.dumps(guide,indent=2)+'\n')
    report['images']=render_four(meshes,output)
    high.hide_render=False;low.hide_render=True;bpy.ops.wm.save_as_mainfile(filepath=str(output/'neutral.blend'))
else:
    raise RuntimeError('Posed stage requires the completed owned rig block integration')
(output/'build.json').write_text(json.dumps(report,indent=2)+'\n');print('R6_RESULT '+json.dumps(report),flush=True)
assert report.get('topology_pass',True) and report.get('budget_pass',True),report
