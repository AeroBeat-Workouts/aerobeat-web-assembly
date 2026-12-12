"""Neutral-pose corrections for the already authored 31-bone armature."""
import bmesh
from mathutils import Matrix, Vector

def fit_elbows(d):
    body=d['body'];rig=d['rig']
    for side,sign in SIDES:
        elbow=rig.data.bones[side+'Elbow'].head_local
        assert (elbow-rig.data.bones[side+'ForeArm'].head_local).length<1e-4
        for v in body.data.vertices:
            dx=(v.co.x-elbow.x)*sign
            if abs(dx)>.18 or (v.co-elbow).length>.25:continue
            # The renderer drives the existing elbow helper through half the bend.
            # Blend to this rigid middle section instead of averaging two folded arms.
            # Follow the oblique hinge instead of a vertical x slice. The
            # prior narrow plateau left a shelf at the first forearm ring.
            dx=(v.co-elbow).dot((rig.data.bones[side+'Hand'].head_local-rig.data.bones[side+'Arm'].head_local).normalized())
            factor=.65*(1-ramp(abs(dx),.0,.18))
            if factor<=0:continue
            entries=[(body.vertex_groups[g.group],g.weight) for g in v.groups]
            for group,_ in entries:group.remove([v.index])
            upper=1-ramp(dx,-.07,.07)
            for bone,w in [('ArmTwist',upper*(1-factor)),('Elbow',factor),('ForeArm',(1-upper)*(1-factor))]:
                if w>0:body.vertex_groups[side+bone].add([v.index],w,'REPLACE')

def fit_solids(d):
    # A rigid athletic shoe cannot follow shin weights through the sole.
    shoes=d['garments'][2]
    for group in shoes.vertex_groups:group.remove(range(len(shoes.data.vertices)))
    for v in shoes.data.vertices:
        side='Right' if v.co.x>0 else 'Left'
        shoes.vertex_groups[side+'Foot'].add([v.index],1,'REPLACE')
        v.co.z=max(.008,v.co.z)
    if d is DRESSED['male']:
        # The decimated shoe retained thin raised lace fins. Weld coincident
        # seam copies for smoothing only; keep every original UV split.
        bm=bmesh.new();bm.from_mesh(shoes.data)
        original=[v.co.copy() for v in bm.verts]
        bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.0001)
        lookup={tuple(round(c,5) for c in v.co):v for v in bm.verts}
        for _ in range(2):
            bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if v.co.z>.04 and v.co.y>-.15],factor=.39,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        for v,p in zip(shoes.data.vertices,original):
            new=lookup.get(tuple(round(c,5) for c in p))
            if new:v.co=new.co
        bm.free()
        round_toes(shoes)
    shoes.data.update()

def round_toes(shoes):
    for v in shoes.data.vertices:
        x,y,z=v.co
        edge=.251 if x>0 else .338
        if y<edge-.043:continue
        center=.475 if x>0 else .484
        outer=abs(x)-center
        # Round the widest sole corner back behind the toe box.
        v.co.y=min(y,edge-3.8*outer**2-1.7*(z-.06)**2)
        if outer>.058:v.co.x=math.copysign(center+.058+(outer-.058)*.2,x)

def fit_liner(d,side,sign):
    """Make the glove's missing palm lining around the actual clenched fist."""
    body=d['body'];rig=d['rig'];joint=side+'Hand';key=joint+'-glove'
    obj=d['props'][key][0];wrist=rig.data.bones[joint].head_local
    original=d.setdefault('gloveOriginal',{}).setdefault(side,obj.data)
    obj.data=original.copy()
    fist=body.data.shape_keys.key_blocks['fist']
    pts=[v.co.copy() for v in fist.data if (v.co.x-wrist.x)*sign>-.023]
    center=sum(pts,Vector())/len(pts)
    hull=bmesh.new();vs=[hull.verts.new(p) for p in pts]
    result=bmesh.ops.convex_hull(hull,input=vs)
    bmesh.ops.delete(hull,geom=[v for v in hull.verts if not v.link_faces],context='VERTS')
    hull.normal_update()
    for v in hull.verts:v.co+=v.normal*.009
    bmesh.ops.triangulate(hull,faces=hull.faces[:]);hull.verts.index_update()
    # Keep the original atlas and the 2,000-triangle single primitive budget.
    bpy.ops.object.select_all(action='DESELECT');obj.hide_set(False);obj.select_set(True);bpy.context.view_layer.objects.active=obj
    dec=obj.modifiers.new('Reserve palm lining','DECIMATE');dec.ratio=(1996-len(hull.faces))/2000
    bpy.ops.object.modifier_apply(modifier=dec.name)
    bm=bmesh.new();bm.from_mesh(obj.data)
    uv=bm.loops.layers.uv.active
    # Seat the opaque plates over the liner. Only affected rays move; the
    # wrist opening and the measured proximal transform are left intact.
    from mathutils.bvhtree import BVHTree
    hull.normal_update();tree=BVHTree.FromBMesh(hull)
    for v in bm.verts:
        direction=(v.co-center).normalized()
        p,n,face,distance=tree.ray_cast(center,direction)
        if p is None:continue
        offset=(v.co.x-wrist.x)*sign
        if offset<.015:continue
        delta=distance+.016-(v.co-center).length
        if delta>0:v.co+=direction*(delta*ramp(offset,.015,.055))
    verts={v:bm.verts.new(v.co) for v in hull.verts}
    for f in hull.faces:
        face=bm.faces.new([verts[v] for v in f.verts]);face.smooth=True
        for loop in face.loops:loop[uv].uv=(.005,.005)
    bm.normal_update();bm.to_mesh(obj.data);bm.free();hull.free();obj.data.update()
    print(obj.name,'glove with palm lining',tris([obj]),len(pts),center)
    assert tris([obj])<=2000
