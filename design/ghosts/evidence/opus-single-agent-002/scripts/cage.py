# Box-model cage for the AeroBeat male ghost base. Half body (x>=0) + Mirror + Subdivision.
# Topology: torso rings of 7 half-verts (12 around), arms/legs/neck rings of 8. Every ring is a deliberate edge loop.
import bpy, bmesh, math
from mathutils import Vector
TH=[0,30,60,90,120,150,180]
def torso_ring(z,rx,fy,by,cy=0.0,sq=1.0):
    pts=[]
    for t in TH:
        r=math.radians(t); s=math.sin(r); c=math.cos(r)
        # squareness: push 30/60/120/150 verts outward slightly for blocky muscular torso
        k=sq if t not in (0,90,180) else 1.0
        y=cy-(fy if c>0 else by)*c*k; x=rx*s*k
        if t in (0,180): x=0.0
        pts.append(Vector((x,y,z)))
    return pts
def limb_ring(center,axis,r1,r2,angles,e1=None):
    # axis 'x' (arm): angle in (y,z); axis 'z' (leg): angle in (x,y)
    c=Vector(center); pts=[]
    for a in angles:
        ra=math.radians(a); ca,sa=math.cos(ra),math.sin(ra)
        if axis=='x': pts.append(c+Vector((0,r1*ca,r2*sa)))
        else: pts.append(c+Vector((r1*ca,r2*sa,0)))
    return pts
ARM_A=[225,270,315,0,45,90,135,180]
LEG_A=[-120,-90,-45,0,45,90,120,180]
def build(P,name='GhostCage'):
    if name in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[name])
    bm=bmesh.new(); V=lambda p: bm.verts.new(p)
    def quad(a,b,c,d):
        try: bm.faces.new((a,b,c,d))
        except ValueError: pass
    def bridge(A,B,closed=True):
        n=len(A)
        for i in range(n if closed else n-1):
            quad(A[i],A[(i+1)%n],B[(i+1)%n],B[i])
    # torso
    T=[[V(p) for p in torso_ring(*r)] for r in P['torso']]
    ka=P['ka']
    for k in range(len(T)-1):
        for j in range(6):
            if ka<=k<ka+2 and j in (2,3): continue
            quad(T[k][j],T[k][j+1],T[k+1][j+1],T[k+1][j])
    bm.verts.remove(T[ka+1][3])
    # arm
    loop=[T[ka][2],T[ka][3],T[ka][4],T[ka+1][4],T[ka+2][4],T[ka+2][3],T[ka+2][2],T[ka+1][2]]
    prev=loop
    for (x,cy,cz,ry,rz) in P['arm']:
        R=[V(p) for p in limb_ring((x,cy,cz),'x',ry,rz,ARM_A)]; bridge(prev,R); prev=R
    hx=P['handcap']; R=prev
    tip=[V(Vector((hx,v.co.y*0.8,v.co.z*0.5+R[0].co.z*0))) for v in R]
    for v,t in zip(R,tip): t.co.z=v.co.z*0.6+sum(w.co.z for w in R)/8*0.4
    bridge(R,tip); quad(tip[0],tip[1],tip[2],tip[3]); quad(tip[4],tip[5],tip[6],tip[7]); quad(tip[0],tip[3],tip[4],tip[7])
    # neck + head
    prev=T[-1]
    for r in P['neckhead']:
        R=[V(p) for p in torso_ring(*r)]
        for j in range(6): quad(prev[j],prev[j+1],R[j+1],R[j])
        prev=R
    m=V(Vector((0,P['crown'][1],P['crown'][0])))
    quad(prev[0],prev[1],prev[2],m); quad(m,prev[2],prev[3],prev[4]); quad(m,prev[4],prev[5],prev[6])
    # legs
    C=V(Vector(P['crotch']))
    B=T[0]; loop=[B[0],B[1],B[2],B[3],B[4],B[5],B[6],C]
    prev=loop
    for (cx,cy,z,rx,ry) in P['leg']:
        R=[V(p) for p in limb_ring((cx,cy,z),'z',rx,ry,LEG_A)]; bridge(prev,R); prev=R
    # foot: top contour ring then sole ring then cap (8 verts each, same angular order)
    for ring in P['foot']:
        R=[V(Vector(p)) for p in ring]; bridge(prev,R); prev=R
    quad(prev[0],prev[1],prev[2],prev[3]); quad(prev[4],prev[5],prev[6],prev[7]); quad(prev[0],prev[3],prev[4],prev[7])
    for v in bm.verts:
        if abs(v.co.x)<1e-6: v.co.x=0.0
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
    mi=ob.modifiers.new('Mirror','MIRROR'); mi.use_clip=True; mi.use_mirror_merge=True; mi.merge_threshold=1e-4
    sd=ob.modifiers.new('Subd','SUBSURF'); sd.levels=P.get('subd',2); sd.render_levels=P.get('subd',2)
    for p in me.polygons: p.use_smooth=True
    return ob
def foot_rings(cx,yaw,L,heel,W,top):
    # angular order matches LEG_A: front-medial, front, front-lateral, lateral, back-lateral, back, back-medial, medial
    # local foot frame: u=lateral(+x), f=forward(-y)
    c=math.cos(math.radians(yaw)); s=math.sin(math.radians(yaw))
    def P(u,f,z): return (cx+u*c+f*s, -f*c+u*s, z)
    w=W/2
    upper=[P(-w*0.75,L*0.55,top*0.55),P(0,L*0.62,top*0.5),P(w*0.85,L*0.45,top*0.45),P(w*0.95,0,top*0.75),
           P(w*0.8,-heel*0.8,top*0.7),P(0,-heel,top*0.75),P(-w*0.8,-heel*0.8,top*0.7),P(-w*0.9,0,top*0.85)]
    sole=[P(-w*0.7,L*0.95,0.0),P(0,L,0.0),P(w*0.75,L*0.85,0.0),P(w,0.05,0.0),
          P(w*0.8,-heel*0.9,0.0),P(0,-heel,0.0),P(-w*0.8,-heel*0.9,0.0),P(-w*0.9,0.05,0.0)]
    return [upper,sole]
