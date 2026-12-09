"""Flow saber008: bounded rounded-box grip, layered swept head and broad luminous core.

Literal front/side/back/3q and emitter/strap details are the design source.
TRELLIS remains hidden silhouette/proportion reference ONLY, not required mesh.
All dimensions below are asset units; factory scale2. Built with DINOv3.
Execute only after separate native job release. Written specification: flow/PREP.md.
"""
import json
import math
from pathlib import Path

# Approximate literal530px product,240px visible blade,72px front guard,
# 32px outer front waist/25px dark insert/35px side waist. Actual8views decide.
LENGTH = 0.2544010857213576  #+.060 keeps literal blade fraction after hardware-only axial move
GRIP_Y = 0.055404309430586905  #003 frame/socket retained exactly
# (Y,centerX,centerZ,radiusX,radiusZ), curved low-sided ergonomic shell.
# Source: runtime-fit-001/control/flow-opening.json, all4source-posed cases.
# GLB XY parallel HandXY. Blender XZ is this section; HandZ=2*(GRIP_Y-BlenderY).
# Parent seats L(.042,.073),R(-.040,.0735) are PRIVATE PER-HAND transforms.
# This shared mesh has NO X translation masquerading as a handed seat correction.
#007 uses actual360degree rays/all4cases at recommended seats and2mm axial samples.
# Only local depth/center growth; explicit thumb constriction from observed+.074Z bottleneck.
# Null/far rays are not permission to fill the cage. Actual app/contact remains unaccepted.
HILT_SECTIONS = [
    (0,0,.0005,.0056,.0056),(.002,0,-.0001,.0074,.0075),
    (GRIP_Y-.095/2,0,-.001625,.00850,.01050),
    (GRIP_Y-.079899/2,0,-.001500,.00720,.01075),
    (GRIP_Y-.074/2,0,-.001500,.00687,.01050),
    (GRIP_Y-.060/2,0,-.001750,.00765,.01090),
    (GRIP_Y-.040/2,0,.000750,.00789,.01300),
    (GRIP_Y-.020/2,0,.001000,.00758,.01300),
    (GRIP_Y,0,.001500,.00744,.01400),
    (GRIP_Y+.033437/2,0,.001000,.00782,.01350),
    (GRIP_Y+.040/2,0,.001000,.00791,.01350),
    (.081,0,.001000,.00836,.01325),
    (GRIP_Y+.060/2,0,.001000,.00872,.01300),
    (GRIP_Y+.080/2,0,.001000,.00950,.01200),
    (GRIP_Y+.095/2,0,.003000,.00920,.01250),
    (.1165,0,0,.00920,.00860),
]
#008 restrained rounded boxes, capped by PRIOR007 all4case numeric walls.
# Cardinal dimensions/centers unchanged.350um sampled radial inset is NOT contact.
# LOW-R +.070/121deg limits the thumb zone; do not square every station uniformly.
HILT_EXPONENTS = [2.8,2.8,2.061,2.061,2.05,2.05,2.368,2.8,
                  2.763,2.763,2.763,2.763,2.309,2.309,2.669,2.8]
# Actual saved hand-majority forwardmost HandZ=-.11545023355933237.
# Lowest broad hardwareY=.1155 =>4.741mm WORLD beyond that selected geometry.
# Swept underside, wide white shoulder, recessed seam, cyan tabs, dark top/well.
GUARD_SECTIONS = [
    (.1155,0,0,.0090,.0083),(.1180,0,0,.0146,.0115),
    (.1210,0,0,.0170,.0135),(.1240,0,.0003,.0164,.0130),
    (.1250,0,.0003,.0148,.0124),(.1260,0,0,.0140,.0119),
    (.1270,0,0,.0106,.0106),(.1230,0,0,.0089,.0089),
]
GUARD_SWEEP = [0,.0016,.0032,.0038,.0038,.0032,.0018,0]
BLADE_PROFILE = [(.1280,.0078),(.2300,.0052),(.2486,.0034),
                 (.2534,.00145),(LENGTH,.00018)]
CORE_PROFILE = [(.1320,.0063),(.2520,.0015)]  #closed28tri octagon; more luminous AREA, same emission
COLLAR_PROFILE = [(.0089,.1231),(.0103,.1300),(.0079,.1300),(.0079,.1231)]
EMITTER_RING = (.1308,.00845,.00090)
BASE_RING_RADIUS, BASE_RING_TUBE = .0048,.00055
CONTROL_Y, CONTROL_RADIUS = .108,.0028
# Two joined cubic ribbon center curves. BOTH roots are at the lower base.
STRAP_CURVES = [
    [(-.0055,.0080,-.0042),(-.0250,.0050,-.0042),(-.0290,.0400,0),(-.0200,.0520,.0030)],
    [(-.0200,.0520,.0030),(-.0110,.0640,.0060),(-.0100,.0100,.0060),(-.0055,.0065,.0042)],
]
STRAP_WIDTH, STRAP_THICKNESS = .0090,.00065
# Ordered circumferential surfaces: rightSIDE, BACK, leftSIDE, FRONT.
# Lower panels start.0239; front/side end.081, BACK has a white shield above.065.
MAIN_HALVES = [.60,.86,.60,.88]
PANEL_EXTRA_HEIGHTS = {.0239,.065}  #reuse existing.075404 shoulder row;40tri reallocated to head/core/ribbon


def lathe(sections, sides):
    vertices=[(cx+rx*math.cos(2*math.pi*i/sides),y,cz+rz*math.sin(2*math.pi*i/sides))
              for y,cx,cz,rx,rz in sections for i in range(sides)]
    faces=[tuple(reversed(range(sides)))]
    for j in range(len(sections)-1):
        for i in range(sides):
            k=(i+1)%sides
            faces.append((j*sides+i,j*sides+k,(j+1)*sides+k,(j+1)*sides+i))
    faces.append(tuple((len(sections)-1)*sides+i for i in range(sides)))
    return vertices,faces


def section_at(y,sections=HILT_SECTIONS):
    for a,b in zip(sections,sections[1:]):
        if a[0]<=y<=b[0]:break
    t=max(0,min(1,(y-a[0])/(b[0]-a[0])))
    return [a[k]*(1-t)+b[k]*t for k in range(len(a))]


def panel_at(quadrant,y):
    """Broad rounded terminations replace pointed chevrons; same joined surface."""
    end=.081
    full_end=GRIP_Y+.040/2
    if quadrant==1 and .065<=y<=end:return .86,(.0239,end)
    start=.0239;bottom_full=GRIP_Y-.040/2
    if start<=y<=end:
        half=MAIN_HALVES[quadrant]
        if y<bottom_full:
            t=(y-start)/(bottom_full-start);half=.35+(half-.35)*math.sin(t*math.pi/2)
        if y>full_end:
            t=(end-y)/(end-full_end);half=.35+(half-.35)*math.sin(t*math.pi/2)
        return half,(start,end)
    start=GRIP_Y+.060/2
    if quadrant!=1 and start<=y<=HILT_SECTIONS[-1][0]:
        half=.65 if quadrant==3 else .40
        t=max(0,min(1,(y-start)/(GRIP_Y+.080/2-start)))
        return .30+(half-.30)*math.sin(t*math.pi/2),(start,HILT_SECTIONS[-1][0])
    return .35,None


def hilt_data(sides):
    """Closed shared surface: long FRONT/SIDE grips, BACK shield, upper control strip.

    A thin cyan boundary is adjoining topology, not a floating chord overlay.
    Same axis extrema; bounded superellipse fills diagonal space, not uniform growth.
    """
    heights=sorted({s[0] for s in HILT_SECTIONS}|PANEL_EXTRA_HEIGHTS)
    exponent_sections=list(zip((s[0] for s in HILT_SECTIONS),HILT_EXPONENTS))
    per=sides//4;dark=per-3;vertices=[]
    for y in heights:
        _,cx,cz,rx,rz=section_at(y)
        power=2/section_at(y,exponent_sections)[1]
        for quadrant in range(4):
            center=quadrant*math.pi/2;half,band=panel_at(quadrant,y)
            tongue=quadrant==1 and .065<=y<=.081
            inner=(.30+(.86-.055-.30)*min(1,(y-.065)/(.081-.065))) if tongue else half-.055
            angles=[center-half]
            angles += [center-inner+inner*k/(dark//2) for k in range(dark//2)]
            angles += [center+inner*k/(dark//2) for k in range(dark//2)]
            angles += [center+inner,center+half]
            for k,angle in enumerate(angles):
                recess=.00002 if band and 1<k<dark+1 else 0
                c,s=math.cos(angle),math.sin(angle)
                vertices.append((cx+(rx-recess)*math.copysign(abs(c)**power,c),y,
                                 cz+(rz-recess)*math.copysign(abs(s)**power,s)))
    faces=[tuple(reversed(range(sides)))];materials=[0]
    for j in range(len(heights)-1):
        for quadrant in range(4):
            _,band=panel_at(quadrant,heights[j])
            active=band and band[0]<=heights[j] and heights[j+1]<=band[1]
            for k in range(per):
                i=quadrant*per+k;n=(i+1)%sides
                faces.append((j*sides+i,j*sides+n,(j+1)*sides+n,(j+1)*sides+i))
                if quadrant==1 and .065<=heights[j] and heights[j+1]<=.081:
                    materials.append(1 if k in (0,dark+1) else 0)  #white central tongue over dark shoulders
                else:
                    materials.append((2 if k in (0,dark+1) else 1 if 1<=k<=dark else 0) if active else 0)
    faces.append(tuple((len(heights)-1)*sides+i for i in range(sides)));materials.append(0)
    return vertices,faces,materials


def guard_data(sides):
    vertices,faces=lathe(GUARD_SECTIONS,sides)
    vertices=[(x,y+GUARD_SWEEP[i//sides]*math.sin(2*math.pi*(i%sides)/sides),z)
              for i,(x,y,z) in enumerate(vertices)]
    materials=[0]
    for j in range(len(GUARD_SECTIONS)-1):
        for i in range(sides):
            tab=j==4 and abs(math.sin(2*math.pi*(i+.5)/sides))>.70
            materials.append(2 if tab else 1 if j in (3,5,6) else 0)
    materials.append(1)
    return vertices,faces,materials


def strap_data(steps):
    """Thin broad solid ribbon on two smooth cubics; both capped roots at base."""
    points=[]
    for c,curve in enumerate(STRAP_CURVES):
        for i in range(steps+1):
            if c and i==0:continue
            t=i/steps;u=1-t;weights=(u*u*u,3*u*u*t,3*u*t*t,t*t*t)
            points.append(tuple(sum(w*p[k] for w,p in zip(weights,curve)) for k in range(3)))
    vertices=[]
    for i,p in enumerate(points):
        a,b=points[max(0,i-1)],points[min(len(points)-1,i+1)]
        t=[b[k]-a[k] for k in range(3)];length=math.sqrt(sum(v*v for v in t));t=[v/length for v in t]
        w=[-t[2]*t[0],-t[2]*t[1],1-t[2]*t[2]];length=math.sqrt(sum(v*v for v in w));w=[v/length for v in w]
        n=[t[1]*w[2]-t[2]*w[1],t[2]*w[0]-t[0]*w[2],t[0]*w[1]-t[1]*w[0]]
        roll=math.radians(40);co,si=math.cos(roll),math.sin(roll)
        w,n=([co*w[k]+si*n[k] for k in range(3)],
             [co*n[k]-si*w[k] for k in range(3)])  #broad face readable in front/back too
        width=STRAP_WIDTH*(.35+.65*min(1,i/2,(len(points)-1-i)/2))  #narrow root tabs enter base
        for sn,sw in [(-1,-1),(1,-1),(1,1),(-1,1)]:
            vertices.append(tuple(p[k]+sn*n[k]*STRAP_THICKNESS/2+sw*w[k]*width/2 for k in range(3)))
    faces=[(3,2,1,0)]
    for i in range(len(points)-1):
        for k in range(4):faces.append((4*i+k,4*i+(k+1)%4,4*(i+1)+(k+1)%4,4*(i+1)+k))
    faces.append(tuple(4*(len(points)-1)+k for k in range(4)))
    return vertices,faces


def button_data(center,radius,sign,sides):
    vertices=[(center[0]+radius*math.cos(2*math.pi*i/sides),
               center[1]+radius*math.sin(2*math.pi*i/sides),center[2]+sign*depth)
              for depth in (-.0012,.0003) for i in range(sides)]
    faces=[tuple(reversed(range(sides))),tuple(range(sides,2*sides))]
    faces += [(i,(i+1)%sides,sides+(i+1)%sides,sides+i) for i in range(sides)]
    return vertices,faces


def run(source,output):
    import bpy
    import bmesh
    source,output=Path(source),Path(output)
    output.mkdir(parents=True,exist_ok=False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    scene=bpy.context.scene
    # Retain original generated shape as hidden reference ONLY; no raw fitting.
    bpy.ops.wm.ply_import(filepath=str(source))
    raw=bpy.context.object;raw.name='REFERENCE ONLY — unchanged TRELLIS silhouette'
    raw.hide_render=True;raw.hide_set(True);raw.select_set(False)

    def material(name,color,metallic,roughness,transmission=0,emission=None):
        mat=bpy.data.materials.new(name);mat.use_nodes=True;mat.diffuse_color=(*color,1)
        bsdf=mat.node_tree.nodes['Principled BSDF']
        bsdf.inputs['Base Color'].default_value=(*color,1)
        bsdf.inputs['Metallic'].default_value=metallic
        bsdf.inputs['Roughness'].default_value=roughness
        bsdf.inputs['IOR'].default_value=1.46
        bsdf.inputs['Transmission Weight'].default_value=transmission
        if emission:
            bsdf.inputs['Emission Color'].default_value=(*emission,1)
            bsdf.inputs['Emission Strength'].default_value=3.0  #007 brighter physical family; no unlit/halo
        return mat
    shell=material('mat/reference-shell',(.82,.88,.91),.24,.25)
    grip=material('mat/reference-grip',(.018,.027,.035),.05,.62)
    glass=material('mat/reference-glass',(.25,.78,.94),0,.12,.88)
    glow=material('mat/reference-glow',(.015,.52,.74),.08,.22,emission=(.015,.6,.85))

    def mesh(name,vertices,faces,mat):
        data=bpy.data.meshes.new(name);data.from_pydata(vertices,[],faces);data.update()
        bm=bmesh.new();bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(data);bm.free()
        obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj)
        data.materials.append(mat);obj['credit']='Built with DINOv3'
        for poly in data.polygons:poly.use_smooth=len(poly.vertices)<=4
        return obj

    def torus(name,y,radius,tube,sides,axis='Y',center=(0,0,0)):
        vertices=[]
        for i in range(sides):
            a=2*math.pi*i/sides
            for j in range(3):
                b=2*math.pi*j/3;r=radius+tube*math.cos(b)
                if axis=='Y':p=(r*math.cos(a),y+tube*math.sin(b),r*math.sin(a))
                else:p=(center[0]+r*math.cos(a),center[1]+r*math.sin(a),center[2]+tube*math.sin(b))
                vertices.append(p)
        faces=[(i*3+j,((i+1)%sides)*3+j,((i+1)%sides)*3+(j+1)%3,i*3+(j+1)%3)
               for i in range(sides) for j in range(3)]
        return mesh(name,vertices,faces,glow)

    levels={}
    for level,sides,ring_sides in [('high',36,24),('low',20,12)]:
        prefix=level.upper();objects=[]
        vertices,faces,regions=hilt_data(sides)
        hilt=mesh(prefix+' — one closed hilt with integrated grip boundaries',vertices,faces,shell)
        hilt.data.materials.append(grip);hilt.data.materials.append(glow)
        for poly,region in zip(hilt.data.polygons,regions):poly.material_index=region
        objects.append(hilt)
        vertices,faces,regions=guard_data(32 if level=='high' else 12)
        guard=mesh(prefix+' — broad swept guard with recessed emitter well',vertices,faces,shell)
        guard.data.materials.append(grip);guard.data.materials.append(glow)
        for poly,region in zip(guard.data.polygons,regions):poly.material_index=region
        objects.append(guard)
        vertices,faces=lathe([(y,0,0,r,r) for y,r in BLADE_PROFILE],24 if level=='high' else 8)
        objects.append(mesh(prefix+' — rounded solid glass blade',vertices,faces,glass))
        vertices,faces=lathe([(y,0,0,r,r) for y,r in CORE_PROFILE],8)
        objects.append(mesh(prefix+' — broad closed octagonal luminous blade core',vertices,faces,glow))
        n=24 if level=='high' else 8
        vertices=[(r*math.cos(2*math.pi*i/n),y,r*math.sin(2*math.pi*i/n)) for r,y in COLLAR_PROFILE for i in range(n)]
        faces=[(j*n+i,j*n+(i+1)%n,((j+1)%4)*n+(i+1)%n,((j+1)%4)*n+i) for j in range(4) for i in range(n)]
        objects.append(mesh(prefix+' — layered hollow emitter collar',vertices,faces,grip))
        objects.append(torus(prefix+' — full emitter cyan ring',*EMITTER_RING,ring_sides))
        button_sides=16 if level=='high' else 8
        _,cx,cz,_,rz=section_at(CONTROL_Y)
        vertices,faces=button_data((cx,CONTROL_Y,cz-rz-.00035),CONTROL_RADIUS,-1,button_sides)
        objects.append(mesh(prefix+' — upper circular cyan control in FRONT dark strip',vertices,faces,glow))
        _,cx,cz,_,rz=section_at(.0125)
        for label,sign in [('front',-1),('back',1)]:
            z=cz+sign*(rz+.00075)
            center=(cx,.0125,z)
            objects.append(torus(prefix+' — integrated lower cyan ring '+label,0,BASE_RING_RADIUS,BASE_RING_TUBE,ring_sides,'Z',center))
            vertices,faces=button_data(center,.0041,sign,button_sides)
            objects.append(mesh(prefix+' — inset pommel control '+label,vertices,faces,grip))
        vertices,faces=strap_data(13 if level=='high' else 7)
        objects.append(mesh(prefix+' — broad thin ribbon with BOTH roots at lower base',vertices,faces,grip))
        levels[level]=objects
        for obj in objects:obj.hide_render=True;obj.hide_set(True)

    report={'method':'procedural008 bounded rounded-box grip, layered swept head and broad physical octagonal core',
            'productPass':'December9 FINALpass2ofMAX2; source changes not art/contact acceptance',
            'glowEmissionStrength':3.0,
            'lengthDeltaFrom005':.060,'broadHardwareStartY':.1155,
            'sourceForwardmostHandZ':-.11545023355933237,
            'panelLayout':'FRONT upper circular control/dark descending strip and long grip; BACK white shield over lower dark grip; SIDE long dark panel/cyan edge',
            'gripDimensionsStatus':'source loft from all4 actual FlowGripHand cases/common per-hand seats; actual contact/fit NOT accepted',
            'parentSeatsHandXY':{'left':[.042,.073],'right':[-.040,.0735]},
            'sourceAnalyticRadialInsetWorld':.00035,
            'sourceSampledMinimumRadialGapWorld':None,  #008 mesh/contact NOT measured; do not carry007 claim
            'sourceSampling':'PRIOR007 cached4case numeric walls only; analytic superellipse implicit fixture/360degrees/120planes; NOT008mesh or continuous collision/contact',
            'sourceLimitingCase':'LOW-R HandZ+.070/121deg; exponent2.05 near thumb, not a promise to fill cage',
            'hiltSuperellipseExponents':HILT_EXPONENTS,
            'hiltSectionsBlender':HILT_SECTIONS,'guardSectionsBlender':GUARD_SECTIONS,
            'gripBandBlenderY':[.043,.067],
            'integratedPanelBoundary':True,
            'rawRole':'hidden unchanged silhouette reference ONLY','rawSource':str(source),
            'units':'asset units; world=factory scale2 * asset units','factoryScaleUnchanged':2,
            'gripPointBlender':[0,GRIP_Y,0],'gripPointGLB':[0,0,-GRIP_Y],
            'assetAxisBlender':'+Y','assetAxisGLB':'-Z','referenceLength':LENGTH,
            'gripSizing':'bounded varying superellipse with unchanged cardinal extrema/centers; no shared snug-fit or .034 diameter assumption',
            'materials':[m.name for m in (shell,grip,glass,glow)],'imageMaps':0,
            'DINOv3Credit':'Built with DINOv3','levels':{}}
    for level,objects in levels.items():
        parts=[];triangles=0
        for obj in objects:
            obj.data.calc_loop_triangles();triangles+=len(obj.data.loop_triangles)
            bm=bmesh.new();bm.from_mesh(obj.data)
            parts.append({'name':obj.name,'triangles':len(obj.data.loop_triangles),
                          'boundaryEdges':sum(e.is_boundary for e in bm.edges),
                          'nonmanifoldEdges':sum(not e.is_manifold for e in bm.edges),
                          'degenerateFaces':sum(f.calc_area()<1e-18 for f in bm.faces),
                          'inconsistentWindingEdges':sum(len(e.link_faces)==2 and not e.is_contiguous for e in bm.edges)})
            bm.free()
        coords=[v.co for obj in objects for v in obj.data.vertices]
        bounds=[[min(p[i] for p in coords) for i in range(3)],[max(p[i] for p in coords) for i in range(3)]]
        dims=[bounds[1][i]-bounds[0][i] for i in range(3)]
        band=[v.co for obj in objects if 'hilt' in obj.name or 'grip' in obj.name for v in obj.data.vertices if .043-1e-7<=v.co.y<=.067+1e-7]
        grip_dims=[max(p[i] for p in band)-min(p[i] for p in band) for i in (0,2)]
        report['levels'][level]={'triangles':triangles,'objects':len(objects),'parts':parts,
             'boundsBlender':bounds,'dimensionsGLB':[dims[0],dims[2],dims[1]],
             'gripBandDiametersXZ':grip_dims,'gripBandWorldDiametersXZ':[d*2 for d in grip_dims]}
    report['budgetMet']=report['levels']['low']['triangles']<=1500
    report['topologyValid']=all(not any(p[k] for k in ('boundaryEdges','nonmanifoldEdges','degenerateFaces','inconsistentWindingEdges')) for level in report['levels'].values() for p in level['parts'])
    report['reviewStatus']='Actual eight views must be opened; no reference/fit acceptance from counts alone'
    (output/'asset.json').write_text(json.dumps(report,indent=2)+'\n')
    # Always keep editable source and all views, including budget NOT YET.
    bpy.ops.wm.save_as_mainfile(filepath=str(output/'saber.blend'),compress=True)
    for level,objects in levels.items():
        for obj in bpy.context.selected_objects:obj.select_set(False)
        for obj in objects:obj.hide_render=False;obj.hide_set(False);obj.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(output/(level+'.glb')),export_format='GLB',use_selection=True,
                                  export_yup=True,export_materials='EXPORT',export_extras=True,
                                  export_cameras=False,export_lights=False)
        for obj in objects:obj.hide_render=True;obj.hide_set(True);obj.select_set(False)
        before=set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=str(output/(level+'.glb')),merge_vertices=True)
        reopened=[obj for obj in bpy.data.objects if obj not in before]
        imported_triangles=0;imported_parts=[]
        for obj in reopened:
            if obj.type=='MESH':
                obj.data.calc_loop_triangles();imported_triangles+=len(obj.data.loop_triangles)
                bm=bmesh.new();bm.from_mesh(obj.data)
                # GLB normal/material seams may duplicate positions; inspect the geometric closure.
                bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-8)
                imported_parts.append({'name':obj.name,'boundaryEdgesAfterPositionWeld':sum(e.is_boundary for e in bm.edges),
                    'nonmanifoldEdgesAfterPositionWeld':sum(not e.is_manifold for e in bm.edges),
                    'degenerateFaces':sum(f.calc_area()<1e-18 for f in bm.faces),
                    'inconsistentWindingEdges':sum(len(e.link_faces)==2 and not e.is_contiguous for e in bm.edges)})
                bm.free()
        report['levels'][level]['reopenedGLBTriangles']=imported_triangles
        report['levels'][level]['reopenedPartsPositionWeldTolerance']=1e-8
        report['levels'][level]['reopenedParts']=imported_parts
        render_four(scene,output/level)
        for obj in reopened:bpy.data.objects.remove(obj,do_unlink=True)
    report['renderSource']='Reopened actual exported GLBs, not authoring meshes'
    report['luminousCore']={'profileBlender':CORE_PROFILE,'trianglesPerLevel':28,'material':glow.name}
    (output/'asset.json').write_text(json.dumps(report,indent=2)+'\n')
    for obj in levels['low']:obj.hide_render=False;obj.hide_set(False)
    bpy.ops.wm.save_as_mainfile(filepath=str(output/'saber.blend'),compress=True)
    print(json.dumps(report),flush=True)


def render_four(scene,output):
    import bpy
    from mathutils import Vector,Matrix
    output.mkdir()
    scene.render.engine='CYCLES';scene.cycles.device='CPU'
    scene.cycles.samples=24;scene.cycles.use_denoising=False
    scene.render.threads_mode='FIXED';scene.render.threads=8
    scene.render.resolution_x=scene.render.resolution_y=768;scene.render.resolution_percentage=100
    scene.world=bpy.data.worlds.new('Product neutral studio');scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.16,.2,.23,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value=.6
    target=Vector((0,LENGTH*.5,0));lights=[]
    for name,offset,energy in [('key',(-2,2,-3),450),('fill',(3,1,-1),250),('rim',(0,2,3),350)]:
        data=bpy.data.lights.new(name,'AREA');data.energy=energy*LENGTH*LENGTH;data.size=LENGTH*2
        obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj)
        obj.location=target+Vector(offset)*LENGTH
        obj.rotation_euler=(target-obj.location).to_track_quat('-Z','Y').to_euler();lights.append(obj)
    data=bpy.data.cameras.new('Corrected fixed four views');data.type='ORTHO';data.ortho_scale=LENGTH*1.16
    camera=bpy.data.objects.new('Corrected fixed four views',data);scene.collection.objects.link(camera);scene.camera=camera
    up=Vector((0,1,0))
    for name,offset in [('front',(0,0,-3)),('side',(3,0,0)),('back',(0,0,3)),('three-quarter',(2.12,.08,-2.12))]:
        camera.location=target+Vector(offset)*LENGTH
        forward=(target-camera.location).normalized();right=forward.cross(up).normalized();vertical=right.cross(forward).normalized()
        camera.rotation_euler=Matrix((right,vertical,-forward)).transposed().to_euler()
        scene.render.filepath=str(output/(name+'.png'));bpy.ops.render.render(write_still=True)
    for obj in [camera,*lights]:bpy.data.objects.remove(obj,do_unlink=True)
