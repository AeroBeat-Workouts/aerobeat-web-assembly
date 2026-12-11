"""Hand-only edge rings and controlled volume/isolated-thumb morph repair.
Requires the persistent pass2 BODIES/BASE_WORLD/HAND_FITS. No rig/rest-shape edits.
C4 approved body<=5000 for these two assets, conditional on real Quest performance.
"""
import bmesh,heapq
from math import sin,cos,pi,radians
from mathutils.bvhtree import BVHTree
from mathutils import Matrix,Vector
PRE_RING_BODIES=globals().get('PRE_RING_BODIES',dict(BODIES))
PRE_RING_WORLD=globals().get('PRE_RING_WORLD',dict(BASE_WORLD))
ringreport={}
def weights_from_seeds(adjacency,points,seeds,allowed):
    distances={i:0. for i in seeds};queue=[(0.,i) for i in seeds];heapq.heapify(queue)
    while queue:
        dist,i=heapq.heappop(queue)
        if dist>distances[i]: continue
        for j in adjacency[i]:
            if j not in allowed: continue
            nd=dist+(points[i]-points[j]).length
            if nd<distances.get(j,1e9): distances[j]=nd;heapq.heappush(queue,(nd,j))
    return distances
def blend(a,b,value):
    t=max(0.,min(1.,(value-a)/(b-a)));return t*t*(3-2*t)
for sex,d in PRE_RING_BODIES.items():
    old=d['mesh'];old.data.calc_normals_split();oldpos=[v.co.copy() for v in old.data.vertices]
    oldfaces=[list(f.vertices) for f in old.data.polygons]
    oldnormals=[[old.data.loops[i].normal.copy() for i in f.loop_indices] for f in old.data.polygons]
    m=old.copy();m.data=old.data.copy();m.name=sex+'-HandRings';bpy.context.collection.objects.link(m)
    assert m.data.shape_keys is not old.data.shape_keys
    if m.data.shape_keys: m.shape_key_clear()
    bm=bmesh.new();bm.from_mesh(m.data);layer=bm.faces.layers.int.new('original_face')
    for fi,face in enumerate(bm.faces): face[layer]=fi+1
    for side in ('Right','Left'):
        fit=HAND_FITS[sex][side];w=Vector(fit['joint']);sgn=1 if w.x>0 else -1
        x=sgn*w.x+fit['length']*.60;end=sgn*w.x+fit['length']
        while x<end-.005:
            co=m.matrix_world.inverted()@Vector((sgn*x,0,0));normal=m.matrix_world.to_3x3().transposed()@Vector((sgn,0,0))
            bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),plane_co=co,plane_no=normal,dist=1e-7,clear_outer=False,clear_inner=False)
            x+=.03 # <=38 degrees per fist segment; reserve rings for the thumb too.
        components=json.loads((R/'out'/'v46kl'/'finger-sampling-diagnosis.json').read_text())[sex][side]['components']['0.17']
        thumb_component=max(components,key=lambda c:(c['minY']+c['maxY'])*.5)
        split_y=(thumb_component['minY']+max(c['maxY'] for c in components if c is not thumb_component))*.5
        # CMC/web support, not just distal fingers. Restrict cuts to the real thumb side.
        for offset in (.12,.15):
            selected=[f for f in bm.faces if (lambda p: p.y>split_y-.008 and .065<sgn*(p.x-w.x)<.235 and abs(p.z-w.z)<.18)(m.matrix_world@f.calc_center_median())]
            geom=set(selected)
            for face in selected: geom.update(face.edges);geom.update(face.verts)
            co=m.matrix_world.inverted()@Vector((w.x+sgn*offset,0,0));normal=m.matrix_world.to_3x3().transposed()@Vector((sgn,0,0))
            bmesh.ops.bisect_plane(bm,geom=list(geom),plane_co=co,plane_no=normal,dist=1e-7,clear_outer=False,clear_inner=False)
    bm.to_mesh(m.data);bm.free();m.data.update()
    # Preserve original smooth normals, including unchanged torso/face regions.
    normals=[None]*len(m.data.loops)
    for face in m.data.polygons:
        original=m.data.attributes['original_face'].data[face.index].value-1;assert original>=0
        a,b,c=[oldpos[i] for i in oldfaces[original]];ab=b-a;ac=c-a
        aa=ab.dot(ab);bb=ab.dot(ac);cc=ac.dot(ac);den=aa*cc-bb*bb
        for li in face.loop_indices:
            ap=m.data.vertices[m.data.loops[li].vertex_index].co-a
            if abs(den)<1e-18: normal=oldnormals[original][0]
            else:
                u=(cc*ap.dot(ab)-bb*ap.dot(ac))/den;v=(aa*ap.dot(ac)-bb*ap.dot(ab))/den
                normal=((1-u-v)*oldnormals[original][0]+u*oldnormals[original][1]+v*oldnormals[original][2]).normalized()
            normals[li]=tuple(normal)
    m.data.use_auto_smooth=True;m.data.normals_split_custom_set(normals)
    points=[m.matrix_world@v.co for v in m.data.vertices];BASE_WORLD[sex]=points;BODIES[sex]=dict(d,mesh=m);old.hide_render=True
    assert tris([m])<=5000
    bvh=BVHTree.FromPolygons(PRE_RING_WORLD[sex],oldfaces,all_triangles=True)
    # Weld positional duplicates for topology-distance masks without changing UV seams.
    bykey={};canonical=[];ids=[]
    for p in points:
        key=tuple(round(v,6) for v in p)
        if key not in bykey: bykey[key]=len(canonical);canonical.append(p)
        ids.append(bykey[key])
    adjacency=[set() for p in canonical]
    for edge in m.data.edges:
        a,b=[ids[i] for i in edge.vertices]
        if a!=b: adjacency[a].add(b);adjacency[b].add(a)
    m.shape_key_add(name='Basis');keys={name:m.shape_key_add(name=name) for name in ('grip','fist','ring-control','volume-control')}
    inv=m.matrix_world.inverted();sexreport={'triangles':tris([m]),'vertices':len(points),'hands':{}}
    for side in ('Right','Left'):
        fit=HAND_FITS[sex][side];w=Vector(fit['joint']);sgn=1 if w.x>0 else -1;hinge=fit['hinge'];z0=fit['z']
        allowed={i for i,p in enumerate(canonical) if sgn*(p.x-w.x)>.025 and abs(p.z-w.z)<.23}
        distal={i for i in allowed if sgn*(canonical[i].x-w.x)>.17};groups=[]
        while distal:
            seed=distal.pop();stack=[seed];group={seed}
            while stack:
                for j in adjacency[stack.pop()]:
                    if j in distal: distal.remove(j);stack.append(j);group.add(j)
            groups.append(group)
        assert len(groups)>=2
        thumb=max(groups,key=lambda group:sum(canonical[i].y for i in group)/len(group))
        fingers=set.union(*(group for group in groups if group is not thumb))
        dt=weights_from_seeds(adjacency,canonical,thumb,allowed);df=weights_from_seeds(adjacency,canonical,fingers,allowed)
        thumb_min_y=min(canonical[i].y for i in thumb);finger_max_y=max(canonical[i].y for i in fingers)
        mask={i:blend(-.025,.025,df.get(i,1e9)-dt.get(i,1e9))*blend(.085,.15,sgn*(canonical[i].x-w.x))*blend(finger_max_y-.005,thumb_min_y+.005,canonical[i].y) for i in allowed}
        for i in fingers: mask[i]=0. # Hard-protect the actual index/other finger seeds.
        assert max(mask[i] for i in fingers)<1e-6
        def center_z(x,y,fallback):
            for dy in (0.,.001,-.001):
                top=bvh.ray_cast(Vector((x,y+dy,w.z+.3)),Vector((0,0,-1)),.6)[0]
                bottom=bvh.ray_cast(Vector((x,y+dy,w.z-.3)),Vector((0,0,1)),.6)[0]
                if top is not None and bottom is not None: return (top.z+bottom.z)*.5
            return fallback
        root_section=[p for p in canonical if abs(sgn*(p.x-w.x)-.12)<2e-5 and p.y>(thumb_min_y+finger_max_y)*.5-.012 and abs(p.z-w.z)<.18]
        assert len(root_section)>=3
        root_lo=Vector([min(p[i] for p in root_section) for i in range(3)]);root_hi=Vector([max(p[i] for p in root_section) for i in range(3)])
        local_pivot=(root_lo+root_hi)*.5;local_pivot.x*=sgn
        minima=[]
        for kind,key in keys.items():
            r=fit['radius'] if kind=='grip' else fit['radius']*.88
            thumb_rotation=Matrix.Rotation(radians(35 if kind=='grip' else 48),3,'Y')@Matrix.Rotation(radians(-45 if kind=='grip' else -65),3,'Z')
            pivot=local_pivot
            for vi,p in enumerate(points):
                ci=ids[vi]
                if ci not in allowed: continue
                fp=p.copy();u=sgn*p.x-hinge
                if u>0:
                    if kind=='ring-control': root=z0;mid=z0
                    else: root=center_z(sgn*hinge,p.y,z0);mid=center_z(p.x,p.y,root)
                    dz=p.z-mid;angle=u/r
                    fp.x=sgn*(hinge+(r+dz)*sin(angle));fp.z=root-r+(r+dz)*cos(angle)
                    if kind=='volume-control': minima.append((r+dz)/r)
                if kind in ('grip','fist'):
                    pp=Vector((sgn*p.x,p.y,p.z));opposed=pivot+thumb_rotation@(pp-pivot);opposed.x*=sgn
                    fp=fp.lerp(opposed,mask[ci])
                key.data[vi].co=inv@fp
        # Sculpt only the posed root: Taubin's alternating passes remove the pointed web
        # without changing Basis, wrist, finger seeds, distal thumb or mesh topology.
        fair_weights={i:blend(.065,.10,sgn*(canonical[i].x-w.x))*(1-blend(.14,.17,sgn*(canonical[i].x-w.x)))*blend(finger_max_y-.02,thumb_min_y,canonical[i].y) for i in allowed if .065<sgn*(canonical[i].x-w.x)<.17 and i not in fingers}
        max_fair_shift=0.
        for kind in ('grip','fist'):
            key=keys[kind];q={ids[vi]:m.matrix_world@v.co for vi,v in enumerate(key.data)};before={i:q[i].copy() for i in fair_weights}
            for repeat in range(4):
                for strength in (.5,-.53):
                    updates={i:q[i]+strength*weight*(sum((q[j] for j in adjacency[i]),Vector())/len(adjacency[i])-q[i]) for i,weight in fair_weights.items() if adjacency[i]}
                    q.update(updates)
            max_fair_shift=max(max_fair_shift,max(((q[i]-before[i]).length for i in fair_weights),default=0.))
            for vi,v in enumerate(key.data):
                if ids[vi] in fair_weights: v.co=inv@q[ids[vi]]
        handreport={'maxPosedWebFairingShift':max_fair_shift,'thumbSeeds':len(thumb),'protectedFingerSeeds':len(fingers),'maxProtectedThumbWeight':max(mask[i] for i in fingers),'minLocalRadiusFactor':min(minima),'thumbPivot':list(local_pivot),'thumbRootSectionPoints':len(root_section)}
        sexreport['hands'][side]=handreport
    m.data.update()
    # Isolate ring-only and local-volume changes before judging final thumb opposition.
    if sex=='female':
        w=Vector(HAND_FITS[sex]['Right']['joint'])
        for name in ('ring-control','volume-control'):
            keys[name].value=1.;bpy.context.view_layer.update()
            render_prod([m],w+Vector((.15,0,-.03)),.65,'v46kl/hand-pass7-controls',res=768,tag=name+'-',up=(0,0,1),views={'palm':(0,.001,-3),'threeq':(1,2,2)})
            keys[name].value=0.
    m.shape_key_remove(keys['ring-control']);m.shape_key_remove(keys['volume-control'])
    w=Vector(HAND_FITS[sex]['Right']['joint'])
    for kind in ('grip','fist'):
        keys[kind].value=1.;bpy.context.view_layer.update()
        deformed=[m.matrix_world@v.co for v in keys[kind].data]
        ratios=[(deformed[a]-deformed[b]).length/(points[a]-points[b]).length for e in m.data.edges for a,b in [e.vertices] if (points[a]-points[b]).length>1e-7]
        sexreport[kind]={'maxEdgeStretch':max(ratios),'edgesOver2x':sum(v>2 for v in ratios)}
        render_prod([m],w+Vector((.15,0,-.03)),.65,'v46kl/hand-pass7-'+sex,res=768,tag=kind+'-',up=(0,0,1),views={'top':(0,.001,3),'palm':(0,.001,-3),'front':(0,3,.1),'threeq':(1,2,2)})
        keys[kind].value=0.
    ringreport[sex]=sexreport
(R/'out'/'v46kl'/'hand-pass7-report.json').write_text(json.dumps(ringreport,indent=2))
print(json.dumps(ringreport,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(R/'v46kl-hand-pass7.blend'))
