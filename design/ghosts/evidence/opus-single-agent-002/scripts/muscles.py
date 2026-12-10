# Muscle-form layer: an analytic displacement field (ellipsoid bumps/grooves, mirrored in X) applied along vertex normals.
# The same field is applied to the HIGH mesh (subd 3, normal-map source) and the GAME mesh (subd 1), so large forms change
# the game silhouette and fine forms come through a baked normal map.
import bpy, bmesh, math
from mathutils import Vector
GAIN=1.0
def field(p, M, blur=1.0):
    x=abs(p.x); d=0.0
    for (cx,cy,cz,rx,ry,rz,amp,*rot) in M:
        if blur!=1.0 and min(rx,ry,rz)<0.03: rx,ry,rz,amp=rx*blur,ry*blur,rz*blur,amp/blur
        u=(x-cx)/rx; v=(p.y-cy)/ry; w=(p.z-cz)/rz
        if rot:  # rotate (u,w) in the x-z plane by angle deg (for diagonal forms like pec border / sartorius)
            a=math.radians(rot[0]); u,w=(u*math.cos(a)-w*math.sin(a)),(u*math.sin(a)+w*math.cos(a))
        if len(rot)>1:  # optional rotation in the x-y (ground) plane, for foot-aligned forms
            u=(x-cx); v=(p.y-cy); b=math.radians(rot[1])
            u,v=(u*math.cos(b)+v*math.sin(b))/rx,(-u*math.sin(b)+v*math.cos(b))/ry
        r2=u*u+v*v+w*w
        if r2<1: d+=amp*(1-r2)**2
    return d*GAIN
def make_lod(name, level, M, src='GhostCage', blur=1.0):
    ob=bpy.data.objects[src]
    if name in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[name])
    sd=ob.modifiers['Subd']; old=(sd.levels,sd.render_levels); sd.levels=level; sd.render_levels=level
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); sd.levels,sd.render_levels=old
    me.name=name; o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    bm=bmesh.new(); bm.from_mesh(me); bm.normal_update()
    disp=[(v, field(v.co,M,blur)) for v in bm.verts]
    for v,dd in disp:
        if dd: v.co=v.co+v.normal*dd
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth=True
    if me.has_custom_normals:
        me.free_normals_split() if hasattr(me,'free_normals_split') else None
        bpy.context.view_layer.objects.active=o
        try: bpy.ops.mesh.customdata_custom_splitnormals_clear()
        except Exception as e: print('clear normals',e)
    if hasattr(me,'use_auto_smooth'): me.use_auto_smooth=False
    o.data.materials.clear(); o.data.materials.append(bpy.data.materials['clay'])
    return o
