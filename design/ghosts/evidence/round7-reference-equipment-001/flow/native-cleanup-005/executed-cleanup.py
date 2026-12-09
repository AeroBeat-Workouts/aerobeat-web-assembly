"""Flow saber005: one closed hilt with continuous grip boundary topology.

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
LENGTH = 0.19440108572135759
GRIP_Y = 0.055404309430586905  #003 frame/socket retained exactly
# (Y,centerX,centerZ,radiusX,radiusZ), curved low-sided ergonomic shell.
# Source: runtime-fit-001/control/flow-opening.json, all4source-posed cases.
# GLB XY parallel HandXY. Blender XZ is this section; HandZ=2*(GRIP_Y-BlenderY).
# Parent seats L(.042,.073),R(-.040,.0735) are PRIVATE PER-HAND transforms.
# This shared mesh has NO X translation masquerading as a handed seat correction.
# Sections use all finite15degree radial limits, with1.5mm WORLD radial allowance.
# Null rays are open, not permission to inflate: body fullwidth capped.038world.
# Rounded-down values are a source starting fit, NOT continuous collision/contact proof.
HILT_SECTIONS = [
    (0,0,.0005,.0056,.0056),(.002,0,-.0001,.0074,.0075),
    (GRIP_Y-.095/2,0,-.001625,.00850,.01050),
    (GRIP_Y-.079899/2,0,-.001500,.00695,.01022),
    (GRIP_Y-.060/2,0,-.002000,.00762,.01120),
    (GRIP_Y-.040/2,0,.000375,.00759,.01116),
    (GRIP_Y-.020/2,0,0,.00723,.01063),
    (GRIP_Y,0,0,.00699,.01028),
    (.067,0,0,.00732,.01076),
    (GRIP_Y+.033437/2,0,0,.00747,.01098),
    (GRIP_Y+.040/2,0,0,.00756,.01111),
    (.081,0,0,.00800,.01175),
]
# Separate layered shoulder. Hardware inside the measured hand span also narrows;
# retain the original collar/blade above it rather than enlarge hardware to fake contact.
GUARD_SECTIONS = [
    (.0805,0,0,.00810,.01185),(.082,0,0,.00820,.01170),
    (GRIP_Y+.060/2,0,0,.00837,.01005),(.092,0,0,.00910,.00810),
    (GRIP_Y+.080/2,0,0,.00918,.00780),
    (GRIP_Y+.080/2+.0007,0,0,.00910,.00780),
    (.101,0,0,.00800,.00760),
]
BLADE_PROFILE = [(.1014773667,.0039852223),(.1057517906,.0039852223),
                 (.1788490,.0034020),(.1895411,.0031104),(.1922627,.0027216),
                 (.1940123,.0015552),(LENGTH,.0001944)]  #Y,radius; solid round tip
# One closed tapered four-sided luminous core,12triangles, inside unchanged glass.
# Reuses the ring glow family so the existing private blue/green tint also reaches it.
CORE_PROFILE = [(.1088,.00080),(.1920,.00025)]  #Y,radius; no halo/new material
COLLAR_PROFILE = [(.00855,.1007),(.00661,.10692),(.003985,.10692),(.003985,.1007)]
EMITTER_RING = (.1077944,.0052488,.0006804)  #Y,radius,tube; ABOVE collar
BASE_RING_RADIUS, BASE_RING_TUBE = .0036,.00045
# Closed webbing-loop outer boundary and inner return; real air gap off shell.
STRAP_PATH = [(-.0055,.0049,-.0012),(-.0194,.0039,-.0004),(-.0240,.0078,0),(-.0255,.0146,.0008),
              (-.0251,.0282,.0019),(-.0228,.0359,.0024),(-.0189,.0420,.0027),(-.0078,.0467,.0027),
              (-.0070,.0435,.0027),(-.0163,.0393,.0023),(-.0199,.0345,.0020),(-.0218,.0272,.0016),
              (-.0220,.0156,.0006),(-.0210,.0099,.0001),(-.0175,.0074,-.0004),(-.0055,.0082,-.0012)]
# Back has shorter lower dark insert, preserving its longer white center spine.
PANELS = [('front',1.5*math.pi,.026,.078,.88),('back',.5*math.pi,.023,.058,1.05)]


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
    return [a[k]*(1-t)+b[k]*t for k in range(5)]


def hilt_data(sides):
    """One watertight outer shell: white and dark regions share every seam vertex.

    Ring vertices follow rounded panel edges, not a face-center colour test.
    There is NO white surface behind a dark panel and no overlapping patch.
    """
    heights=sorted({s[0] for s in HILT_SECTIONS}|{.023,.026,.0285,.058,.0755,.078})
    black=2 if sides==16 else 6
    white=sides//2-black
    counts=[black,white,black,white]  #back insert, side, front insert, side
    vertices=[]
    for y in heights:
        _,cx,cz,rx,rz=section_at(y)
        halves=[]
        for spec in (PANELS[1],PANELS[0]):
            phase=max(0,min(1,(y-spec[2])/(spec[3]-spec[2])))
            halves.append(.04+spec[4]*math.sqrt(max(0,1-(2*phase-1)**2)))
        back,front=halves
        anchors=[.5*math.pi-back,.5*math.pi+back,1.5*math.pi-front,
                 1.5*math.pi+front,2.5*math.pi-back]
        for region,count in enumerate(counts):
            for k in range(count):
                angle=anchors[region]+(anchors[region+1]-anchors[region])*k/count
                spec=PANELS[1] if region==0 else PANELS[0]
                # Tiny integrated recess, with common unrecessed border vertices.
                recess=.00002 if region in (0,2) and k>0 and spec[2]<y<spec[3] else 0
                vertices.append((cx+(rx-recess)*math.cos(angle),y,cz+(rz-recess)*math.sin(angle)))
    faces=[tuple(reversed(range(sides)))];materials=[0]
    for j in range(len(heights)-1):
        start=0
        for region,count in enumerate(counts):
            spec=PANELS[1] if region==0 else PANELS[0]
            dark=region in (0,2) and spec[2]<=heights[j] and heights[j+1]<=spec[3]
            for i in range(start,start+count):
                k=(i+1)%sides
                faces.append((j*sides+i,j*sides+k,(j+1)*sides+k,(j+1)*sides+i))
                materials.append(int(dark))
            start+=count
    faces.append(tuple((len(heights)-1)*sides+i for i in range(sides)));materials.append(0)
    return vertices,faces,materials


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
            bsdf.inputs['Emission Strength'].default_value=.45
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
            for j in range(4):
                b=2*math.pi*j/4;r=radius+tube*math.cos(b)
                if axis=='Y':p=(r*math.cos(a),y+tube*math.sin(b),r*math.sin(a))
                else:p=(center[0]+r*math.cos(a),center[1]+r*math.sin(a),center[2]+tube*math.sin(b))
                vertices.append(p)
        faces=[(i*4+j,((i+1)%sides)*4+j,((i+1)%sides)*4+(j+1)%4,i*4+(j+1)%4)
               for i in range(sides) for j in range(4)]
        return mesh(name,vertices,faces,glow)

    levels={}
    for level,sides,ring_sides in [('high',32,24),('low',16,12)]:
        prefix=level.upper();objects=[]
        vertices,faces,regions=hilt_data(sides)
        hilt=mesh(prefix+' — one closed hilt with integrated grip boundaries',vertices,faces,shell)
        hilt.data.materials.append(grip)
        for poly,region in zip(hilt.data.polygons,regions):poly.material_index=region
        objects.append(hilt)
        vertices,faces=lathe(GUARD_SECTIONS,sides)
        guard=mesh(prefix+' — separate layered shoulder guard',vertices,faces,shell)
        guard.data.materials.append(grip)
        # One deliberate thin hardware seam follows a complete parametric ring.
        for poly in list(guard.data.polygons)[1+4*sides:1+5*sides]:poly.material_index=1
        objects.append(guard)
        vertices,faces=lathe([(y,0,0,r,r) for y,r in BLADE_PROFILE],24 if level=='high' else 12)
        objects.append(mesh(prefix+' — rounded solid glass blade',vertices,faces,glass))
        vertices,faces=lathe([(y,0,0,r,r) for y,r in CORE_PROFILE],4)
        objects.append(mesh(prefix+' — slim closed luminous blade core',vertices,faces,glow))
        n=24 if level=='high' else 12
        vertices=[(r*math.cos(2*math.pi*i/n),y,r*math.sin(2*math.pi*i/n)) for r,y in COLLAR_PROFILE for i in range(n)]
        faces=[(j*n+i,j*n+(i+1)%n,((j+1)%4)*n+(i+1)%n,((j+1)%4)*n+i) for j in range(4) for i in range(n)]
        objects.append(mesh(prefix+' — layered hollow emitter collar',vertices,faces,grip))
        objects.append(torus(prefix+' — full emitter cyan ring',*EMITTER_RING,ring_sides))
        _,cx,cz,_,rz=section_at(.0107)
        for label,sign in [('front',-1),('back',1)]:
            z=cz+sign*(rz+.00075)  #follow oval housing; never bury the full rings
            center=(cx,.0107,z)
            objects.append(torus(prefix+' — full base cyan ring '+label,0,BASE_RING_RADIUS,BASE_RING_TUBE,ring_sides,'Z',center))
            vertices=[(center[0]+.0029*math.cos(2*math.pi*i/12),center[1]+.0029*math.sin(2*math.pi*i/12),depth)
                      for depth in (z-sign*.0012,z+sign*.0003) for i in range(12)]
            faces=[tuple(reversed(range(12))),tuple(range(12,24))]+[(i,(i+1)%12,12+(i+1)%12,12+i) for i in range(12)]
            objects.append(mesh(prefix+' — base button '+label,vertices,faces,grip))
        vertices=[]
        for x,y,z in STRAP_PATH:vertices.extend([(x,y,z-.0031),(x,y,z+.0031)])
        count=len(STRAP_PATH)
        faces=[(2*i,2*((i+1)%count),2*((i+1)%count)+1,2*i+1) for i in range(count)]
        for i in range(count//2-1):
            a,b,c,d=i,i+1,count-1-i,count-2-i
            faces.extend([(2*a,2*b,2*d,2*c),(2*a+1,2*c+1,2*d+1,2*b+1)])
        objects.append(mesh(prefix+' — open arched solid webbing loop',vertices,faces,grip))
        levels[level]=objects
        for obj in objects:obj.hide_render=True;obj.hide_set(True)

    report={'method':'procedural005 single closed hilt with shared grip boundary topology',
            'gripDimensionsStatus':'source loft from all4 actual FlowGripHand cases/common per-hand seats; actual contact/fit NOT accepted',
            'parentSeatsHandXY':{'left':[.042,.073],'right':[-.040,.0735]},
            'sectionRadialAllowanceWorld':.0015,
            'hiltSectionsBlender':HILT_SECTIONS,'guardSectionsBlender':GUARD_SECTIONS,
            'gripBandBlenderY':[.043,.067],
            'integratedPanelBoundary':True,
            'rawRole':'hidden unchanged silhouette reference ONLY','rawSource':str(source),
            'units':'asset units; world=factory scale2 * asset units','factoryScaleUnchanged':2,
            'gripPointBlender':[0,GRIP_Y,0],'gripPointGLB':[0,0,-GRIP_Y],
            'assetAxisBlender':'+Y','assetAxisGLB':'-Z','referenceLength':LENGTH,
            'gripSizing':'varying oval, not a uniform .027world circle; no .034 diameter fit assumption',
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
    report['luminousCore']={'profileBlender':CORE_PROFILE,'trianglesPerLevel':12,'material':glow.name}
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
