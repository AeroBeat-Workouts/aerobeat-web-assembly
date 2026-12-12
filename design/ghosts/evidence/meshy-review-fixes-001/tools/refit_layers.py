"""Fit original textured layers to the neutral 31-joint body in live Blender."""
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform

def ramp(x,a,b):
    t=max(0,min(1,(x-a)/(b-a)))
    return t*t*(3-2*t)

def bind_nearest(layer,body):
    # Interpolate the actual body's weights, not the distance to a bone.
    m=body.data
    m.calc_loop_triangles()
    faces=[tuple(t.vertices) for t in m.loop_triangles]
    points=[v.co.copy() for v in m.vertices]
    surface=BVHTree.FromPolygons(points,faces,all_triangles=True)
    for group in layer.vertex_groups: group.remove(range(len(layer.data.vertices)))
    for v in layer.data.vertices:
        p,n,i,dist=surface.find_nearest(v.co)
        ids=faces[i]
        factors=barycentric_transform(p,*(points[j] for j in ids),Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1)))
        weights={}
        for j,k in zip(ids,factors):
            for g in m.vertices[j].groups:
                name=body.vertex_groups[g.group].name
                weights[name]=weights.get(name,0)+max(0,k)*g.weight
        top=sorted(weights.items(),key=lambda item:-item[1])[:4]
        total=sum(w for _,w in top)
        for name,w in top:
            if w>0:layer.vertex_groups[name].add([v.index],w/total,'REPLACE')

def fit_layers(sex,d):
    rig=d['rig'];body=d['body'];female=sex=='female'
    for pb in rig.pose.bones:pb.matrix_basis=Matrix.Identity(4)
    d['root'].matrix_basis=Matrix.Identity(4)
    bpy.context.view_layer.update()
    shirt,shorts,shoes=d['garments']
    if 'original' not in shorts:shorts['original']=[tuple(v.co) for v in shorts.data.vertices]
    for v,(x,y,z) in zip(shorts.data.vertices,shorts['original']):
        belt=ramp(z,1.73,2.24)
        center=.1 if female else .01
        z-=.18*belt
        x*=1-(.16 if female else .09)*belt
        y=center+(y-center)*(1-(.23 if female else .01)*belt)
        z+=max(0,y-center)*(.46 if female else .22)*belt
        ease=1-ramp(z,1.53,1.74)
        # Contour the leg opening around its own thigh axis, not the pelvis.
        x-=(x-math.copysign(.235,x))*(.045 if female else -.045)*ease
        y-=(y-center)*(.025 if female else -.12)*ease
        # Long triangles above the opening need additional ease over the quad.
        if y>center:y+=.034*ramp(y-center,.045,.145)*(1-ramp(z,1.6,1.82))
        v.co=(x,y,z)
    shorts.data.update()
    bind_nearest(shorts,body)
    for v in shorts.data.vertices:
        if v.co.z>1.64:continue
        for g in shorts.vertex_groups:g.remove([v.index])
        shorts.vertex_groups[('Right' if v.co.x>0 else 'Left')+'UpLeg'].add([v.index],1,'REPLACE')
    d['garments'][0]=build_jersey(sex,d)
    body.data.materials[-1]=bpy.data.materials['Review-only native coverage']
    for f in body.data.polygons:
        x,y,z=f.center
        # Do not remove a crossing triangle just because its center is hidden.
        hidden=all(1.55<body.data.vertices[i].co.z<2.87 and abs(body.data.vertices[i].co.x)<.43 for i in f.vertices) or z<.19
        f.material_index=len(body.data.materials)-1 if hidden else 0
    bpy.context.view_layer.update()
