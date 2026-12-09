"""Flow saber004 procedural-first rigid prop, approved18:19ET.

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
HILT_SECTIONS = [
    (0,0,.0005,.0056,.0056),(.002,0,.0004,.0074,.0068),
    (.006,-.0002,.0003,.0089,.0075),(.012,-.0004,.0002,.0091,.0077),
    (.022,-.0005,.0001,.0075,.0071),(.032,-.00025,0,.0062,.0067),
    (.043,0,0,.00575,.00665),(GRIP_Y,0,0,.0058,.00665),
    (.067,.00015,0,.0059,.0066),(.076,.0002,-.0003,.0064,.0067),
    (.081,0,-.0005,.0070,.0071),(.085,-.0002,-.0007,.0084,.0079),
]
# Separate broad shoulder, near-parallel walls, small bevel into collar.
GUARD_SECTIONS = [
    (.082,-.0001,-.0005,.0083,.0075),(.084,-.0002,-.0006,.0105,.0086),
    (.087,-.0002,-.0007,.0124,.0095),(.092,-.0001,-.0005,.0132,.0097),
    (.096,0,-.00025,.0131,.0097),(.098,0,0,.0120,.0090),
    (.101,0,0,.0091,.0078),
]
BLADE_PROFILE = [(.1014773667,.0039852223),(.1057517906,.0039852223),
                 (.1788490,.0034020),(.1895411,.0031104),(.1922627,.0027216),
                 (.1940123,.0015552),(LENGTH,.0001944)]  #Y,radius; solid round tip
COLLAR_PROFILE = [(.00855,.1007),(.00661,.10692),(.003985,.10692),(.003985,.1007)]
EMITTER_RING = (.1077944,.0052488,.0006804)  #Y,radius,tube; ABOVE collar
BASE_RING_RADIUS, BASE_RING_TUBE = .0036,.00045
# Closed webbing-loop outer boundary and inner return; real air gap off shell.
STRAP_PATH = [(-.0055,.0049,-.0012),(-.0194,.0039,-.0004),(-.0255,.0146,.0008),
              (-.0251,.0282,.0019),(-.0189,.0420,.0027),(-.0078,.0467,.0027),
              (-.0070,.0435,.0027),(-.0163,.0393,.0023),(-.0218,.0272,.0016),
              (-.0220,.0156,.0006),(-.0175,.0074,-.0004),(-.0055,.0082,-.0012)]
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


def shell_point(y,angle):
    a,b=HILT_SECTIONS[0],HILT_SECTIONS[-1]
    for lower,upper in zip(HILT_SECTIONS,HILT_SECTIONS[1:]):
        if lower[0]<=y<=upper[0]:a,b=lower,upper;break
    t=max(0,min(1,(y-a[0])/(b[0]-a[0])))
    p=[a[k]*(1-t)+b[k]*t for k in range(5)]
    return p[1]+p[3]*math.cos(angle),y,p[2]+p[4]*math.sin(angle)


def panel_data(spec,rows,across):
    _,front,ymin,ymax,width=spec
    outer=[];inner=[]
    for j in range(rows):
        t=j/(rows-1);y=ymin+(ymax-ymin)*t
        half=.09+width*min(1,math.sin(math.pi*t)*2.8)
        for i in range(across):
            angle=front+half*(2*i/(across-1)-1)
            p=shell_point(y,angle);radial=(math.cos(angle),0,math.sin(angle))
            outer.append(tuple(p[k]+radial[k]*.00005 for k in range(3)))
            inner.append(tuple(p[k]-radial[k]*.00020 for k in range(3)))
    vertices=outer+inner;n=len(outer);faces=[]
    for j in range(rows-1):
        for i in range(across-1):
            a=j*across+i;b=a+1;c=a+across+1;d=a+across
            faces.extend([(a,b,c,d),(n+a,n+d,n+c,n+b)])
    boundary=list(range(across))+[j*across+across-1 for j in range(1,rows)]+list(range((rows-1)*across+across-2,(rows-1)*across-1,-1))+[j*across for j in range(rows-2,0,-1)]
    for a,b in zip(boundary,boundary[1:]+boundary[:1]):faces.append((a,n+a,n+b,b))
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
    for level,sides,ring_sides,rows,across in [('high',32,24,13,7),('low',16,12,7,3)]:
        prefix=level.upper();objects=[]
        for name,sections in [('ergonomic hilt',HILT_SECTIONS),('separate shoulder guard',GUARD_SECTIONS)]:
            vertices,faces=lathe(sections,sides)
            objects.append(mesh(prefix+' — '+name,vertices,faces,shell))
        for spec in PANELS:
            vertices,faces=panel_data(spec,rows,across)
            objects.append(mesh(prefix+' — closed rounded grip '+spec[0],vertices,faces,grip))
        vertices,faces=lathe([(y,0,0,r,r) for y,r in BLADE_PROFILE],24 if level=='high' else 12)
        objects.append(mesh(prefix+' — rounded solid glass blade',vertices,faces,glass))
        n=24 if level=='high' else 12
        vertices=[(r*math.cos(2*math.pi*i/n),y,r*math.sin(2*math.pi*i/n)) for r,y in COLLAR_PROFILE for i in range(n)]
        faces=[(j*n+i,j*n+(i+1)%n,((j+1)%4)*n+(i+1)%n,((j+1)%4)*n+i) for j in range(4) for i in range(n)]
        objects.append(mesh(prefix+' — layered hollow emitter collar',vertices,faces,grip))
        objects.append(torus(prefix+' — full emitter cyan ring',*EMITTER_RING,ring_sides))
        for label,z in [('front',-.0089),('back',.0089)]:
            center=(-.0003,.0107,z)
            objects.append(torus(prefix+' — full base cyan ring '+label,0,BASE_RING_RADIUS,BASE_RING_TUBE,ring_sides,'Z',center))
            sign=-1 if z<0 else 1
            vertices=[(center[0]+.0029*math.cos(2*math.pi*i/12),center[1]+.0029*math.sin(2*math.pi*i/12),depth)
                      for depth in (z-sign*.0004,z+sign*.0003) for i in range(12)]
            faces=[tuple(reversed(range(12))),tuple(range(12,24))]+[(i,(i+1)%12,12+(i+1)%12,12+i) for i in range(12)]
            objects.append(mesh(prefix+' — base button '+label,vertices,faces,grip))
        vertices=[]
        for x,y,z in STRAP_PATH:vertices.extend([(x,y,z-.0031),(x,y,z+.0031)])
        faces=[(2*i,2*((i+1)%12),2*((i+1)%12)+1,2*i+1) for i in range(12)]
        for i in range(5):
            a,b,c,d=i,i+1,11-i,10-i
            faces.extend([(2*a,2*b,2*d,2*c),(2*a+1,2*c+1,2*d+1,2*b+1)])
        objects.append(mesh(prefix+' — open arched solid webbing loop',vertices,faces,grip))
        levels[level]=objects
        for obj in objects:obj.hide_render=True;obj.hide_set(True)

    report={'method':'procedural-first literal-reference parametric rigid saber004',
            'rawRole':'hidden unchanged silhouette reference ONLY','rawSource':str(source),
            'units':'asset units; world=factory scale2 * asset units','factoryScaleUnchanged':2,
            'gripPointBlender':[0,GRIP_Y,0],'gripPointGLB':[0,0,-GRIP_Y],
            'assetAxisBlender':'+Y','assetAxisGLB':'-Z','referenceLength':LENGTH,
            'gripBandTargetDiameter':.0135,'intendedWorldGripDiameter':.027,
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
        render_four(scene,output/level)
        for obj in objects:obj.hide_render=True;obj.hide_set(True);obj.select_set(False)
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
