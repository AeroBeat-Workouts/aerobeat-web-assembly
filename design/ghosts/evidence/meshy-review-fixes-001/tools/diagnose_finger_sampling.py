"""Read-only diagnosis of curl chord errors and thumb/finger connectivity.
Only temporary BMesh copies are cut to measure the triangle cost of edge rings.
"""
import bmesh
from math import degrees,cos
report={}
for sex,d in BODIES.items():
    m=d['mesh'];positions=BASE_WORLD[sex]
    bykey={};ids=[];points=[]
    for p in positions:
        k=tuple(round(v,6) for v in p)
        if k not in bykey: bykey[k]=len(points);points.append(p)
        ids.append(bykey[k])
    adjacency=[set() for p in points]
    for edge in m.data.edges:
        a,b=[ids[i] for i in edge.vertices]
        if a!=b: adjacency[a].add(b);adjacency[b].add(a)
    result={}
    for side in ('Right','Left'):
        fit=HAND_FITS[sex][side];w=Vector(fit['joint']);sgn=1 if w.x>0 else -1;r=fit['radius']*.88
        faces=[]
        for face in m.data.polygons:
            pts=[positions[i] for i in face.vertices]
            if not all(abs(p.z-w.z)<.23 and sgn*(p.x-w.x)>.025 for p in pts): continue
            angles=[max(0.,(sgn*p.x-fit['hinge'])/r) for p in pts]
            delta=max(angles)-min(angles)
            if delta: faces.append(dict(face=face.index,spanDegrees=degrees(delta),chordSagitta=r*(1-cos(delta/2)),points=[list(p) for p in pts]))
        faces.sort(key=lambda f:f['spanDegrees'],reverse=True)
        components={}
        for cut in (.14,.17,.20,.23,.26,.29):
            candidates={i for i,p in enumerate(points) if sgn*(p.x-w.x)>cut and abs(p.z-w.z)<.23}
            groups=[]
            while candidates:
                seed=candidates.pop();stack=[seed];group=[seed]
                while stack:
                    for other in adjacency[stack.pop()]:
                        if other in candidates: candidates.remove(other);stack.append(other);group.append(other)
                groups.append(dict(count=len(group),minY=min(points[i].y for i in group),maxY=max(points[i].y for i in group),minX=min(sgn*points[i].x for i in group),maxX=max(sgn*points[i].x for i in group)))
            components[str(cut)]=sorted(groups,key=lambda c:c['count'],reverse=True)
        distal=[p for p in positions if sgn*p.x>fit['hinge'] and abs(p.z-w.z)<.23]
        radial={}
        for kind,rr in [('grip',fit['radius']),('fist',fit['radius']*.88)]:
            factors=[(rr+p.z-fit['z'])/rr for p in distal]
            radial[kind]=dict(minJacobian=min(factors),invertedVertices=sum(v<=0 for v in factors),verticesUnderQuarterThickness=sum(v<.25 for v in factors))
        result[side]=dict(radial=radial,facesOver45Degrees=sum(f['spanDegrees']>45 for f in faces),worstFaces=faces[:5],components=components)
    # Estimate a deterministic 0.025-WU ring spacing without modifying the object.
    bm=bmesh.new();bm.from_mesh(m.data)
    for side in ('Right','Left'):
        fit=HAND_FITS[sex][side];w=Vector(fit['joint']);sgn=1 if w.x>0 else -1
        start=sgn*w.x+fit['length']*.60
        end=sgn*w.x+fit['length']
        x=start
        while x<end-.005:
            co=m.matrix_world.inverted()@Vector((sgn*x,0,0))
            normal=m.matrix_world.to_3x3().transposed()@Vector((sgn,0,0))
            bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),plane_co=co,plane_no=normal,dist=1e-7,clear_outer=False,clear_inner=False)
            x+=.025
    result['ringTrialTriangles']=sum(len(face.verts)-2 for face in bm.faces);result['ringTrialVertices']=len(bm.verts);bm.free()
    report[sex]=result
path=R/'out'/'v46kl'/'finger-sampling-diagnosis.json';path.write_text(json.dumps(report,indent=2))
print('READONLY diagnosis',path)
for sex,res in report.items():
    print(sex,'ring trial triangles',res['ringTrialTriangles'])
    for side in ('Right','Left'): print(side,'faces>45deg',res[side]['facesOver45Degrees'],'maxSpan',res[side]['worstFaces'][0]['spanDegrees'],'radial',res[side]['radial'])
