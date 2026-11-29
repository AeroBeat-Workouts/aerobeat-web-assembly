# Shared helpers: render 5 views of whatever mesh objects are in the scene.
import bpy, math, mathutils, sys, os
VIEWS = [("front",0,8),("threequarter",45,22),("side",90,8),("top",0,89),("back",180,8)]
def scene_bbox(objs=None):
    objs = objs or [o for o in bpy.context.scene.objects if o.type=="MESH"]
    pts=[o.matrix_world @ mathutils.Vector(c) for o in objs for c in o.bound_box]
    mn=mathutils.Vector([min(p[i] for p in pts) for i in range(3)]); mx=mathutils.Vector([max(p[i] for p in pts) for i in range(3)])
    return mn,mx
def setup_world(bright=True):
    s=bpy.context.scene
    s.render.engine="CYCLES"; s.cycles.device="CPU"; s.cycles.samples=64; s.cycles.use_denoising=False
    s.cycles.max_bounces=12; s.cycles.transmission_bounces=12; s.cycles.transparent_max_bounces=16
    s.render.resolution_x=640; s.render.resolution_y=640; s.render.film_transparent=False
    try: s.view_settings.look="Medium High Contrast"
    except Exception: pass
    s.view_settings.view_transform="Filmic"
    w=bpy.data.worlds.get("PilotWorld") or bpy.data.worlds.new("PilotWorld"); s.world=w; w.use_nodes=True
    nt=w.node_tree; nt.nodes.clear()
    out=nt.nodes.new("ShaderNodeOutputWorld"); bg=nt.nodes.new("ShaderNodeBackground")
    tc=nt.nodes.new("ShaderNodeTexCoord"); sep=nt.nodes.new("ShaderNodeSeparateXYZ"); ramp=nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(tc.outputs["Generated"],sep.inputs[0]); nt.links.new(sep.outputs[2],ramp.inputs[0])
    # Generated z: 0.5 horizon, 1 zenith (world coords mapped -1..1 -> 0..1)
    e=ramp.color_ramp.elements; e[0].position=0.0; e[0].color=(0.80,0.90,1.0,1); e[1].position=0.75; e[1].color=(0.18,0.45,1.0,1)
    m=e.new(0.2); m.color=(0.55,0.75,1.0,1)
    nt.links.new(ramp.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=0.7; nt.links.new(bg.outputs[0],out.inputs[0])
    if "PilotSun" not in bpy.data.objects:
        ld=bpy.data.lights.new("PilotSun","SUN"); ld.energy=3.0; ld.angle=0.08
        lo=bpy.data.objects.new("PilotSun",ld); s.collection.objects.link(lo); lo.rotation_euler=(0.75,0.0,0.6)
    if "PilotFill" not in bpy.data.objects:
        ld=bpy.data.lights.new("PilotFill","AREA"); ld.energy=10; ld.size=1.0
        lo=bpy.data.objects.new("PilotFill",ld); s.collection.objects.link(lo)
    return s
def render_views(outdir, prefix, objs=None):
    s=setup_world(); os.makedirs(outdir,exist_ok=True)
    mn,mx=scene_bbox(objs); c=(mn+mx)/2; r=max((mx-mn).length/2,1e-3)
    cam=bpy.data.objects.get("PilotCam")
    if not cam:
        cd=bpy.data.cameras.new("PilotCam"); cam=bpy.data.objects.new("PilotCam",cd); s.collection.objects.link(cam)
    cam.data.lens=50; cam.data.clip_start=r*0.01; cam.data.clip_end=r*100; s.camera=cam
    fill=bpy.data.objects["PilotFill"]; fill.data.size=r*2; fill.data.energy=8*(r**2)/0.04
    dist=r/math.tan(cam.data.angle/2)*1.15
    files=[]
    for name,az,el in VIEWS:
        a=math.radians(az); e=math.radians(el)
        # Blender -Y is glTF front (+Z)
        d=mathutils.Vector((math.sin(a)*math.cos(e), -math.cos(a)*math.cos(e), math.sin(e)))
        cam.location=c+d*dist
        cam.rotation_euler=(c-cam.location).to_track_quat("-Z","Y" if el<80 else "Y").to_euler()
        fill.location=c+mathutils.Vector((math.sin(a-0.9),-math.cos(a-0.9),0.8)).normalized()*dist
        fill.rotation_euler=(c-fill.location).to_track_quat("-Z","Y").to_euler()
        f=os.path.join(outdir,f"{prefix}_{name}.png"); s.render.filepath=f
        bpy.ops.render.render(write_still=True); files.append(f)
    print("RENDERED",files,flush=True); return files
def stats(tag):
    tris=0; ms=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    for o in ms:
        me=o.data; me.calc_loop_triangles(); tris+=len(me.loop_triangles)
    mn,mx=scene_bbox(ms) if ms else (None,None)
    imgs=[(i.name,tuple(i.size)) for i in bpy.data.images if i.size[0]>0]
    print(f"STATS {tag}: objects={len(ms)} tris={tris} bbox_min={tuple(round(v,4) for v in mn)} bbox_max={tuple(round(v,4) for v in mx)} images={imgs} mats={[m.name for m in bpy.data.materials]}",flush=True)
    return tris
