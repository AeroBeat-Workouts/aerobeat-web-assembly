# Cage v3 (002): fingers extruded from the knuckle cap, ears extruded from the head ring.
# Cage v2: half body (x>=0) + Mirror + Subdivision. Quad box-model rings = deliberate edge loops.
# Torso: 9 half-verts per ring (16 around). Arm: 12 around. Leg: 10 around. Hand with thumb; feet with toe block.
import bpy, bmesh, math
from mathutils import Vector
TH=[0,22.5,45,67.5,90,112.5,135,157.5,180]
ARM_A=[210,240,270,300,330,0,30,60,90,120,150,180]
LEG_A=[-144,-108,-72,-36,0,36,72,108,144,180]
def torso_ring(z,rx,fy,by,cy=0.0,mul=None,dz=None):
    mul=mul or [1]*9; dz=dz or [0]*9; pts=[]
    for i,t in enumerate(TH):
        r=math.radians(t); s,c=math.sin(r),math.cos(r)
        y=cy-(fy if c>0 else by)*c*mul[i]; x=0.0 if t in (0,180) else rx*s*mul[i]
        pts.append(Vector((x,y,z+dz[i])))
    return pts
def arm_ring(x,cy,cz,ry,rz,mul=None):
    mul=mul or [1]*12
    return [Vector((x,cy+ry*math.cos(math.radians(a))*m,cz+rz*math.sin(math.radians(a))*m)) for a,m in zip(ARM_A,mul)]
def leg_ring(cx,cy,z,rx,ry,mul=None):
    mul=mul or [1]*10
    return [Vector((cx+rx*math.cos(math.radians(a))*m,cy+ry*math.sin(math.radians(a))*m,z)) for a,m in zip(LEG_A,mul)]
def foot_ring(cx,cy,z,yaw,front,back,half_w,wf=1.0,sq=1.0):
    # LEG_A angles: sin<0 forward(-y). local frame u=lateral, f=forward
    c,s=math.cos(math.radians(yaw)),math.sin(math.radians(yaw)); out=[]
    for a in LEG_A:
        ca,sa=math.cos(math.radians(a)),math.sin(math.radians(a))
        u=half_w*ca*(wf if sa<0 else 1.0)
        if sa<0: u=math.copysign(abs(ca)**(1/sq),ca)*half_w*wf; f=front*(abs(sa)**(1/sq))
        else: f=-back*sa
        out.append(Vector((cx+u*c+f*s, cy-f*c+u*s, z)))
    return out
def build(P,name='GhostCage'):
    if name in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[name])
    bm=bmesh.new(); V=bm.verts.new
    def face(vs):
        try: return bm.faces.new(vs)
        except ValueError: return None
    def bridge(A,B):
        n=len(A)
        for i in range(n): face((A[i],A[(i+1)%n],B[(i+1)%n],B[i]))
    T=[[V(p) for p in torso_ring(*r)] for r in P['torso']]
    ka=P['ka']
    for k in range(len(T)-1):
        for j in range(8):
            if ka<=k<ka+2 and 2<=j<=5: continue
            face((T[k][j],T[k][j+1],T[k+1][j+1],T[k+1][j]))
    for j in (3,4,5): bm.verts.remove(T[ka+1][j])
    sock=[T[ka][2],T[ka][3],T[ka][4],T[ka][5],T[ka][6],T[ka+1][6],T[ka+2][6],T[ka+2][5],T[ka+2][4],T[ka+2][3],T[ka+2][2],T[ka+1][2]]
    prev=sock
    for r in P['arm']:
        R=[V(p) for p in arm_ring(*r)]; bridge(prev,R); prev=R
    # thumb: extrude front-lower face between hand rings i,i+1 at ARM_A indices 11(180) & 0(210)
    hr=P['thumb_ring']; rings=P['_armrings']=None
    # finger tip cap: quad strip closing (12 verts -> 5 quads)
    R=prev
    if P.get('fingers'):
        fq=[face((R[0],R[1],R[9],R[10])),face((R[1],R[2],R[8],R[9])),face((R[2],R[3],R[7],R[8])),face((R[3],R[4],R[6],R[7]))]
        face((R[11],R[0],R[10])); face((R[4],R[5],R[6]))
        P['_finger_faces']=fq
    else:
        face((R[0],R[1],R[10],R[11])); face((R[1],R[2],R[9],R[10])); face((R[2],R[3],R[8],R[9])); face((R[3],R[4],R[7],R[8])); face((R[4],R[5],R[6],R[7]))
    # neck/head
    prev=T[-1]
    for r in P['neckhead']:
        R=[V(p) for p in torso_ring(*r)]
        for j in range(8): face((prev[j],prev[j+1],R[j+1],R[j]))
        prev=R
    m=V(Vector((0,P['crown'][1],P['crown'][0])))
    for j in (0,2,4,6): face((prev[j],prev[j+1],prev[j+2],m) if j==0 else (m,prev[j],prev[j+1],prev[j+2]))
    # legs
    C=V(Vector(P['crotch'])); prev=T[0][:]+[C]
    for r in P['leg']:
        R=[V(p) for p in leg_ring(*r)]; bridge(prev,R); prev=R
    for r in P['foot']:
        R=[V(p) for p in foot_ring(*r)]; bridge(prev,R); prev=R
    # sole: quad strip across (10 verts, index 0..9 ; front indices 1..3, back 6..8)
    R=prev; face((R[0],R[1],R[2],R[3])) ; face((R[0],R[3],R[4],R[9])); face((R[4],R[5],R[8],R[9])); face((R[5],R[6],R[7],R[8]))
    bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
    # thumb extrusion
    th=P.get('thumb')
    if th:
        k0=th['ring']; base=len(P['torso'])*9  # not used
        # find face by its vertex positions: arm ring k0 and k0+1, indices 11 and 0
        arm_vs=[v for v in bm.verts]
        ax=[r[0] for r in P['arm']]
        def ringverts(k):
            x=ax[k]; return sorted([v for v in bm.verts if abs(v.co.x-x)<1e-6], key=lambda v: math.atan2(v.co.z-P['arm'][k][2], v.co.y-P['arm'][k][1]))
        A=[v for v in bm.verts if abs(v.co.x-ax[k0])<1e-6]; B=[v for v in bm.verts if abs(v.co.x-ax[k0+1])<1e-6]
        def pick(vs,ang,k):
            _,cy,cz,ry,rz=P['arm'][k][:5]
            return min(vs,key=lambda v:(math.degrees(math.atan2((v.co.z-cz)/rz,(v.co.y-cy)/ry))%360-ang)**2)
        quad=[pick(A,180,k0),pick(A,210,k0),pick(B,210,k0+1),pick(B,180,k0+1)]
        f=None
        for fc in quad[0].link_faces:
            if set(fc.verts)==set(quad): f=fc
        if f:
            for step in th['steps']:
                res=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.delete(bm,geom=[f],context='FACES_ONLY')
                nv=[e for e in res['geom'] if isinstance(e,bmesh.types.BMVert)]
                f=[e for e in res['geom'] if isinstance(e,bmesh.types.BMFace)][0]
                cen=sum((v.co for v in nv),Vector())/len(nv)
                if th.get('round'):
                    # re-shape the extruded quad into a square cross-section (round finger after subd)
                    dvec=Vector(step[:3]).normalized(); a=dvec.cross(Vector((0,0,1)));
                    if a.length<1e-6: a=dvec.cross(Vector((0,1,0)))
                    a.normalize(); b=dvec.cross(a)
                    ang=sorted(nv,key=lambda v:math.atan2((v.co-cen).dot(b),(v.co-cen).dot(a)))
                    a0=math.atan2((ang[0].co-cen).dot(b),(ang[0].co-cen).dot(a)); r=step[3]
                    for k,v in enumerate(ang):
                        t=a0+k*math.pi/2; v.co=cen+(a*math.cos(t)+b*math.sin(t))*r+Vector(step[:3])
                else:
                    for v in nv: v.co=cen+(v.co-cen)*step[3]+Vector(step[:3])
            bm.faces.remove if False else None
        else: print('THUMB FACE NOT FOUND')
    def extrude_chain(f,steps,uniform=False,roundr=None):
        for k,(dx,dy,dz,sy,sz) in enumerate(steps):
            res=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.delete(bm,geom=[f],context='FACES_ONLY')
            nv=[e for e in res['geom'] if isinstance(e,bmesh.types.BMVert)]
            f=[e for e in res['geom'] if isinstance(e,bmesh.types.BMFace)][0]
            cen=sum((v.co for v in nv),Vector())/len(nv)
            if roundr and k>=1:
                r=roundr*(sz if k==len(steps)-1 else 1.0)
                ax=Vector((dx,dy,dz)).normalized()
                for v in nv:
                    d=v.co-cen; dd=d-ax*d.dot(ax)
                    if dd.length>1e-9: dd=dd.normalized()*r
                    v.co=cen+dd+Vector((dx,dy,dz))
                continue
            for v in nv:
                d=v.co-cen; v.co=cen+(Vector((d.x*sy,d.y*sy,d.z*sz)) if uniform else Vector((d.x*0.5,d.y*sy,d.z*sz)))+Vector((dx,dy,dz))
        return f
    if P.get('fingers'):
        for f,steps,rr in zip(P['_finger_faces'],P['fingers'],P.get('finger_r',[None]*4)): extrude_chain(f,steps,roundr=rr)
    if P.get('toes'):
        bm.normal_update(); fr=P['foot']; yaw=math.radians(fr[-1][3]); fwd=Vector((math.sin(yaw),-math.cos(yaw),0))
        z0,z1=fr[-2][2],fr[-3][2]
        cand=[f for f in bm.faces if len(f.verts)==4 and all(v.co.x>0.05 for v in f.verts)
              and all(z0-1e-4<=v.co.z<=z1+1e-4 for v in f.verts)]   # face normals are not yet consistent here: pick by position
        cand.sort(key=lambda f:-f.calc_center_median().dot(fwd))
        cand=sorted(cand[:len(P['toes'])],key=lambda f:f.calc_center_median().x)  # medial first
        for f,(steps,rr) in zip(cand,P['toes']): extrude_chain(f,[(fwd.x*d,fwd.y*d,dz,1,1) for d,dz in steps],roundr=rr)
        print('TOE FACES',len(cand),[tuple(round(a,3) for a in f.calc_center_median()) for f in cand],[round(f.calc_area()*1e4,1) for f in cand])
    if P.get('ear'):
        er=P['ear']; zr=[r[0] for r in P['neckhead']]
        cand=[f for f in bm.faces if all(v.co.x>0.03 for v in f.verts) and min(v.co.z for v in f.verts)>=zr[er['ring']]-1e-4 and max(v.co.z for v in f.verts)<=zr[er['ring']+1]+1e-4]
        cand=[f for f in cand if abs(sum(v.co.y for v in f.verts)/4-er['y'])<0.03]
        if cand:
            f=max(cand,key=lambda f:sum(v.co.x for v in f.verts)); extrude_chain(f,er['steps'])
        else: print('EAR FACE NOT FOUND')
    for v in bm.verts:
        if abs(v.co.x)<1e-6: v.co.x=0.0
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
    mi=ob.modifiers.new('Mirror','MIRROR'); mi.use_clip=True; mi.use_mirror_merge=True; mi.merge_threshold=1e-4
    sd=ob.modifiers.new('Subd','SUBSURF'); sd.levels=P.get('subd',2); sd.render_levels=P.get('subd',2)
    for p in me.polygons: p.use_smooth=True
    return ob
