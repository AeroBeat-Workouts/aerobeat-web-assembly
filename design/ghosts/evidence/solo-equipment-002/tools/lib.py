import bpy, bmesh, math, json
from mathutils import Vector, Matrix
from pathlib import Path
R=Path('/home/derrick/aerobeat-solo-equipment-001')
def g2b(v): return (v[0],-v[2],v[1])   # GLB(x,y,z) -> Blender (x,-z,y); export_yup inverts
def load_obj(path,name):
    vs=[];fs=[]
    for line in open(path):
        p=line.split()
        if not p: continue
        if p[0]=='v': vs.append(g2b(tuple(map(float,p[1:4]))))
        elif p[0]=='f': fs.append(tuple(int(x)-1 for x in p[1:]))
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update()
    ob=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(ob);return ob
def mat(name,col,rough=.35,metal=0,emit=None,es=0,trans=0,alpha=1):
    m=bpy.data.materials.get(name) or bpy.data.materials.new(name);m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1)
    b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=(*emit,1);b.inputs['Emission Strength'].default_value=es
    b.inputs['Transmission Weight'].default_value=trans;b.inputs['Alpha'].default_value=alpha
    if alpha<1: m.blend_method='BLEND'
    return m
def clear(keep=()):
    for o in list(bpy.data.objects):
        if o.name not in keep: bpy.data.objects.remove(o,do_unlink=True)
def setup_scene(bg=(.35,.42,.5)):
    sc=bpy.context.scene;sc.render.engine='BLENDER_EEVEE' if False else 'CYCLES'
    sc.cycles.device='CPU';sc.cycles.samples=16;sc.cycles.use_denoising=False
    sc.render.threads_mode='FIXED';sc.render.threads=8
    sc.render.resolution_x=sc.render.resolution_y=640
    w=bpy.data.worlds.get('W') or bpy.data.worlds.new('W');w.use_nodes=True;sc.world=w
    w.node_tree.nodes['Background'].inputs[0].default_value=(*bg,1);w.node_tree.nodes['Background'].inputs[1].default_value=.9
    sc.view_settings.view_transform='Standard';sc.view_settings.look='None'
def render_views(objs,target,size,outdir,views=('front','side','top','threeq'),res=640,tag=''):
    sc=bpy.context.scene;sc.render.resolution_x=sc.render.resolution_y=res
    out=R/'out'/outdir;out.mkdir(parents=True,exist_ok=True)
    vis={o.name:o.hide_render for o in bpy.data.objects}
    for o in bpy.data.objects:
        if o.type=='MESH': o.hide_render = o not in objs
    target=Vector(target)
    cams={'front':(0,-3,0),'side':(3,0,0),'back':(0,3,0),'top':(0,0,3),'threeq':(2.1,-2.1,.6),'bottom':(0,0,-3)}
    # lights
    for n in [o for o in bpy.data.objects if o.name.startswith('L_')]: bpy.data.objects.remove(n,do_unlink=True)
    for nm,off,e in [('L_key',(-2,-3,2),160),('L_fill',(3,-1,1),70),('L_rim',(0,3,2),140),('L_low',(0,-2,-2),30)]:
        d=bpy.data.lights.new(nm,'AREA');d.energy=e*size*size;d.size=size*1.5
        o=bpy.data.objects.new(nm,d);sc.collection.objects.link(o);o.location=target+Vector(off)*size
        o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
    cd=bpy.data.cameras.get('C') or bpy.data.cameras.new('C');cd.type='ORTHO';cd.ortho_scale=size
    cam=bpy.data.objects.get('C') or bpy.data.objects.new('C',cd)
    if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
    sc.camera=cam;files=[]
    for v in views:
        off=Vector(cams[v]);cam.location=target+off*size
        up=Vector((0,1,0)) if v in('top','bottom') else Vector((0,0,1))
        f=(target-cam.location).normalized();r=f.cross(up).normalized();u=r.cross(f).normalized()
        cam.rotation_euler=Matrix((r,u,-f)).transposed().to_euler()
        sc.render.filepath=str(out/(tag+v+'.png'));bpy.ops.render.render(write_still=True);files.append(sc.render.filepath)
    for o in bpy.data.objects:
        if o.name in vis: o.hide_render=vis[o.name]
    return files
def tris(objs):
    n=0
    for o in objs:
        dg=bpy.context.evaluated_depsgraph_get();m=o.evaluated_get(dg).to_mesh();m.calc_loop_triangles();n+=len(m.loop_triangles);o.evaluated_get(dg).to_mesh_clear()
    return n
print('lib ok')
def render_prod(objs,target,size,outdir,res=512,tag='',up=(0,1,0),views=None):
    # long axis +Y vertical; front looks along +Z (from -Z)
    sc=bpy.context.scene;sc.render.resolution_x=res;sc.render.resolution_y=res
    out=R/'out'/outdir;out.mkdir(parents=True,exist_ok=True)
    vis={o.name:o.hide_render for o in bpy.data.objects}
    for o in bpy.data.objects:
        if o.type=='MESH': o.hide_render = o not in objs
    target=Vector(target);up=Vector(up)
    cams=views or {'front':(0,0,-3),'side':(3,0,0),'back':(0,0,3),'threeq':(2.1,.35,-2.1),'top':(0,3,.001)}
    for n in [o for o in bpy.data.objects if o.name.startswith('L_')]: bpy.data.objects.remove(n,do_unlink=True)
    for nm,off,e in [('L_key',(-2,2,-3),110),('L_fill',(3,1,-1),50),('L_rim',(0,2,3),90),('L_low',(0,-2,-2),20)]:
        d=bpy.data.lights.new(nm,'AREA');d.energy=e*size*size;d.size=size*1.5
        o=bpy.data.objects.new(nm,d);sc.collection.objects.link(o);o.location=target+Vector(off)*size
        o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
    cd=bpy.data.cameras.get('C') or bpy.data.cameras.new('C');cd.type='ORTHO';cd.ortho_scale=size
    cam=bpy.data.objects.get('C') or bpy.data.objects.new('C',cd)
    if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
    sc.camera=cam
    for v,off in cams.items():
        cam.location=target+Vector(off)*size;u0=Vector((0,0,1)) if v=='top' else up
        f=(target-cam.location).normalized();r=f.cross(u0).normalized();u=r.cross(f).normalized()
        cam.rotation_euler=Matrix((r,u,-f)).transposed().to_euler()
        sc.render.filepath=str(out/(tag+v+'.png'));bpy.ops.render.render(write_still=True)
    for o in bpy.data.objects:
        if o.name in vis: o.hide_render=vis[o.name]
def reload_hands():
    global hands
    for o in list(bpy.data.objects):
        if o.name.startswith('H_'): bpy.data.objects.remove(o,do_unlink=True)
    hands={};hm=mat('hand',(.1,.7,.8),.6)
    for lod in ('low','high'):
        for h in ('left','right'):
            o=load_obj(R/'hands'/f'hand-{lod}-{h}.obj','H_'+lod+h);o.data.materials.append(hm);o.hide_render=True;hands[lod+h]=o
    return hands
if (R/'out'/'free16.json').exists():
    FREE={float(k):v for k,v in json.load(open(R/'out'/'free16.json')).items()}
GD=json.load(open(R/'glovepts.json'));PTS=[g2b(p) for p in GD['pts']]
