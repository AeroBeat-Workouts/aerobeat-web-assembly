"""Observed raw-saber correction; Blender-only, separately released native stage.

Not a substitute prop: retain and reconstruct the actual generated asymmetric
hilt/guard. Correct its observed flat paddle blade and torn multiple straps.
Built with DINOv3. Do not execute while another lane owns heavy hardware.
"""
import json
import math
from pathlib import Path


def run(source, output):
    import bpy
    import bmesh
    from mathutils import Vector
    source, output = Path(source), Path(output)
    output.mkdir(parents=True, exist_ok=False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    bpy.ops.wm.ply_import(filepath=str(source))
    raw = bpy.context.object
    raw.name = 'SOURCE — unchanged raw TRELLIS saber'
    # Register the DERIVED copy with the actual measured principal XZ axis.
    # Raw coordinates: side(-az,0,ax), length(ax,0,az), depth(0,1,0).
    points = [tuple(v.co) for v in raw.data.vertices]
    center = [sum(p[i] for p in points)/len(points) for i in range(3)]
    xx = sum((p[0]-center[0])**2 for p in points)
    zz = sum((p[2]-center[2])**2 for p in points)
    xz = sum((p[0]-center[0])*(p[2]-center[2]) for p in points)
    angle = .5*math.atan2(2*xz, xx-zz)
    ax, az = math.cos(angle), math.sin(angle)
    if az < 0:
        ax, az = -ax, -az
    registered = [(-az*(x-center[0])+ax*(z-center[2]),
                   ax*(x-center[0])+az*(z-center[2]), y-center[1]) for x,y,z in points]
    ymin = min(p[1] for p in registered)
    span = max(p[1] for p in registered)-ymin
    # First inspection: generated guard lies at t~.35-.48; the thin paddle
    # starts at t~.49. Reference hilt occupies ~53% of the complete product.
    hilt_fraction = .53
    raw_cut = .485
    # The actual measured raw hilt is too broad/flat relative to literal views.
    # These transverse corrections target reference proportions, not hand edits.
    width_correction, depth_correction = .45, 1.10
    normalized = [(x/span*width_correction,
                   (y-ymin)/span/raw_cut*hilt_fraction,
                   z/span*depth_correction) for x,y,z in registered]
    working = raw.copy()
    working.data = raw.data.copy()
    scene.collection.objects.link(working)
    working.name = 'CLEAN HIGH — reconstructed generated hilt and guard'
    for vertex, point in zip(working.data.vertices, normalized):
        vertex.co = point
    working.data.update()
    bpy.context.view_layer.objects.active = working
    raw.select_set(False)
    working.select_set(True)
    bm = bmesh.new()
    bm.from_mesh(working.data)
    # Remove the visibly wrong blade at its emitter seam and torn outer straps.
    # Lower shell remains the generated surface, not a replacement cylinder.
    remove = [v for v in bm.verts if v.co.y > hilt_fraction or
              (v.co.y < .22 and abs(v.co.x) > .044)]
    bmesh.ops.delete(bm, geom=remove, context='VERTS')
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.0002)
    bm.to_mesh(working.data)
    bm.free()
    # Voxel reconstruction closes the observed scanline tears and internal
    # layered scraps. Keep an unreconstructed derived copy for editing too.
    derived = working.copy()
    derived.data = working.data.copy()
    scene.collection.objects.link(derived)
    derived.name = 'SOURCE — registered and isolated generated hilt before reconstruction'
    derived.hide_render = True
    derived.hide_set(True)
    working.data.remesh_voxel_size = 1/280
    working.data.use_remesh_preserve_volume = True
    bpy.ops.object.voxel_remesh()
    modifier = working.modifiers.new('Repair scanned seam roughness', 'SMOOTH')
    modifier.factor, modifier.iterations = .35, 3
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    # Remove disconnected reconstruction scraps; the main generated shell wins.
    bm = bmesh.new()
    bm.from_mesh(working.data)
    unseen = set(bm.verts)
    components = []
    while unseen:
        stack = [unseen.pop()]
        group = []
        while stack:
            vertex = stack.pop()
            group.append(vertex)
            for edge in vertex.link_edges:
                other = edge.other_vert(vertex)
                if other in unseen:
                    unseen.remove(other)
                    stack.append(other)
        components.append(group)
    largest = max(components, key=len)
    keep = set(largest)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in keep], context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(working.data)
    bm.free()
    # Use NEW asset internal uniform size to fit the reference neck without
    # independently pinching its waist. Factory scale2 remains unchanged.
    grip_band = [v.co.copy() for v in working.data.vertices if .23 <= v.co.y <= .34]
    if not grip_band:
        raise ValueError('Generated grip band missing; no primitive fallback')
    grip_center_x = (min(p.x for p in grip_band)+max(p.x for p in grip_band))/2
    grip_center_z = (min(p.z for p in grip_band)+max(p.z for p in grip_band))/2
    grip_extent = max(max(p[i] for p in grip_band)-min(p[i] for p in grip_band) for i in (0,2))
    uniform_size = .0135/grip_extent
    grip_y = .285
    # Derived asset grip is the origin transversely, at explicit authored +Y.
    def asset(point):
        x,y,z = point
        return ((x-grip_center_x)*uniform_size, y*uniform_size,
                (z-grip_center_z)*uniform_size)
    for obj in (working, derived):
        for v in obj.data.vertices:
            v.co = asset(v.co)
        obj.data.update()
    grip_point = (0, grip_y*uniform_size, 0)
    raw.hide_render = True
    raw.hide_set(True)

    def material(name, color, metallic, roughness, transmission=0, emission=None):
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.diffuse_color = (*color, 1)
        bsdf = mat.node_tree.nodes['Principled BSDF']
        bsdf.inputs['Base Color'].default_value = (*color, 1)
        bsdf.inputs['Metallic'].default_value = metallic
        bsdf.inputs['Roughness'].default_value = roughness
        bsdf.inputs['IOR'].default_value = 1.46
        bsdf.inputs['Transmission Weight'].default_value = transmission
        if emission:
            bsdf.inputs['Emission Color'].default_value = (*emission, 1)
            bsdf.inputs['Emission Strength'].default_value = .45
        return mat
    shell = material('mat/reference-shell', (.82,.88,.91), .24, .25)
    grip = material('mat/reference-grip', (.018,.027,.035), .05, .62)
    glass = material('mat/reference-glass', (.25,.78,.94), 0, .12, transmission=.88)
    glow = material('mat/reference-glow', (.015,.52,.74), .08, .22, emission=(.015,.6,.85))
    for mat in (shell, grip):
        working.data.materials.append(mat)
    working.data.update()
    for poly in working.data.polygons:
        p = poly.center/uniform_size
        # Dark broad grip inset on front/back; white sculpted edge frame remains.
        poly.material_index = int(.075 < p.y < .37 and
                                  abs(poly.center.x/uniform_size) < .022 and
                                  abs(poly.normal.z) > .25)
        poly.use_smooth = True

    def mesh(name, vertices, faces, mat):
        data = bpy.data.meshes.new(name)
        data.from_pydata(vertices, [], faces)
        data.update()
        bm = bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(data)
        bm.free()
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        data.materials.append(mat)
        for poly in data.polygons:
            poly.use_smooth = True
        return obj

    # Proper rounded solid volume, not the observed flat generated paddle.
    # Reference blade occupies47% of length and narrows slightly toward its cap.
    sides = 12
    blade_r = .0205
    profile = [(hilt_fraction-.008,blade_r),
               (hilt_fraction+.014,blade_r),(.92,.0175),(.975,.016),
               (.989,.014),(.998,.008),(1.0,.001)]
    verts = [asset((math.cos(2*math.pi*i/sides)*r, y,
                    math.sin(2*math.pi*i/sides)*r)) for y,r in profile for i in range(sides)]
    faces = []
    faces.append(tuple(reversed(range(sides))))
    for j in range(len(profile)-1):
        for i in range(sides):
            k = (i+1)%sides
            faces.append((j*sides+i,j*sides+k,(j+1)*sides+k,(j+1)*sides+i))
    faces.append(tuple((len(profile)-1)*sides+i for i in range(sides)))
    blade = mesh('CLEAN HIGH — rounded solid glass blade',verts,faces,glass)

    # One genuine thick loop follows the reference side strap, not torn ribbons.
    # A swept rectangular band keeps the inside opening visibly real from side.
    path = [(-.023,.032,-.010),(-.056,.025,-.010),(-.067,.07,-.010),
            (-.067,.15,-.010),(-.057,.218,-.010),(-.038,.255,-.010),
            (-.025,.24,-.010),(-.045,.208,-.010),(-.053,.145,-.010),
            (-.053,.078,-.010),(-.047,.045,-.010),(-.023,.046,-.010)]
    strap_vertices=[]
    for x,y,z in path:
        strap_vertices.extend([asset((x,y,z-.005)),asset((x,y,z+.005))])
    strap_faces=[]
    for i in range(len(path)):
        j=(i+1)%len(path)
        strap_faces.append((2*i,2*j,2*j+1,2*i+1))
    # End faces span the annular polygon; explicit near/far quads preserve hole.
    # Inner route is the second half of path in reverse geometric direction.
    for i in range(5):
        a,b=i,i+1
        c,d=11-i,10-i
        strap_faces.extend([(2*a,2*b,2*d,2*c),
                            (2*a+1,2*c+1,2*d+1,2*b+1)])
    strap = mesh('CLEAN HIGH — one secure strap loop',strap_vertices,strap_faces,grip)

    def ring(name, y, radius, tube, axis='Y', center=(0,0,0)):
        n,m=16,4
        vertices=[]
        for i in range(n):
            angle=2*math.pi*i/n
            for j in range(m):
                b=2*math.pi*j/m
                r=radius+tube*math.cos(b)
                if axis=='Y':p=(r*math.cos(angle),y+tube*math.sin(b),r*math.sin(angle))
                else:p=(center[0]+r*math.cos(angle),center[1]+r*math.sin(angle),center[2]+tube*math.sin(b))
                vertices.append(asset(p))
        faces=[(i*m+j,((i+1)%n)*m+j,((i+1)%n)*m+(j+1)%m,i*m+(j+1)%m) for i in range(n) for j in range(m)]
        return mesh(name,vertices,faces,glow)
    collar=ring('CLEAN HIGH — cyan emitter ring',hilt_fraction-.005,.023,.002)
    tracking=ring('CLEAN HIGH — cyan base tracking ring',0,.013,.0018,'Z',(0,.055,-.037))
    high = [working,blade,strap,collar,tracking]
    # Keep reconstruction high; make game copies, not destructive source reduction.
    low=[]
    for obj in high:
        clone=obj.copy();clone.data=obj.data.copy()
        scene.collection.objects.link(clone)
        clone.name=obj.name.replace('CLEAN HIGH','GAME LOW')
        low.append(clone)
    obj=low[0]
    bpy.context.view_layer.objects.active=obj
    obj.data.calc_loop_triangles()
    modifier=obj.modifiers.new('Game retopology from reconstructed hilt','DECIMATE')
    modifier.ratio=min(1,850/max(1,len(obj.data.loop_triangles)))
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    report={'source':str(source),'rawRetainedUnchanged':True,
            'axisFromRawXZ':[ax,0,az],'rawAxialSpan':span,
            'observedRawCutFraction':raw_cut,'referenceHiltFraction':hilt_fraction,
            'referenceWidthCorrection':width_correction,'referenceDepthCorrection':depth_correction,
            'assetUniformSize':uniform_size,'gripPointBlender':list(grip_point),
            'gripPointGLB':[0,0,-grip_point[1]],'assetAxisBlender':'+Y','assetAxisGLB':'-Z',
            'factoryScaleUnchanged':2,'targetGripBandDiameter':.0135,
            'intendedWorldGripBandDiameterAtScale2':.027,
            'materials':[m.name for m in (shell,grip,glass,glow)],'imageMaps':0,
            'DINOv3Credit':'Built with DINOv3','levels':{}}
    for name,objects in [('high',high),('low',low)]:
        triangles=0
        parts=[]
        for obj in objects:
            obj.data.calc_loop_triangles();triangles+=len(obj.data.loop_triangles)
            bm=bmesh.new();bm.from_mesh(obj.data)
            parts.append({'name':obj.name,'triangles':len(obj.data.loop_triangles),
                          'boundaryEdges':sum(e.is_boundary for e in bm.edges),
                          'nonmanifoldEdges':sum(not e.is_manifold for e in bm.edges)})
            bm.free()
        report['levels'][name]={'triangles':triangles,'objects':len(objects),'parts':parts}
    (output/'asset.json').write_text(json.dumps(report,indent=2)+'\n')
    if report['levels']['low']['triangles']>1500:
        raise ValueError('Actual game low exceeds1500 triangles; retain source and stop')
    for obj in bpy.context.selected_objects:
        obj.select_set(False)
    for name,objects,other in [('high',high,low),('low',low,high)]:
        for obj in other:obj.hide_render=True;obj.hide_set(True)
        for obj in objects:obj.hide_render=False;obj.hide_set(False);obj.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(output/(name+'.glb')),export_format='GLB',
                                  use_selection=True,export_yup=True,export_materials='EXPORT',
                                  export_cameras=False,export_lights=False)
        for obj in objects:obj.select_set(False)
        render_four(scene,objects,output/name,uniform_size)
    for obj in high:obj.hide_render=True;obj.hide_set(True)
    for obj in low:obj.hide_render=False;obj.hide_set(False)
    bpy.ops.wm.save_as_mainfile(filepath=str(output/'saber.blend'))
    print(json.dumps(report),flush=True)


def render_four(scene, objects, output, size):
    import bpy
    from mathutils import Vector
    output.mkdir()
    scene.render.engine='CYCLES';scene.cycles.device='CPU'
    scene.cycles.samples=24;scene.cycles.use_denoising=False
    scene.render.threads_mode='FIXED';scene.render.threads=8
    scene.render.resolution_x=scene.render.resolution_y=768
    scene.render.resolution_percentage=100
    scene.world=bpy.data.worlds.new('Product neutral studio')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.16,.2,.23,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value=.6
    target=Vector((0,size*.5,0))
    lights=[]
    for name,offset,energy in [('key',(-2,2,-3),450),('fill',(3,1,-1),250),('rim',(0,2,3),350)]:
        data=bpy.data.lights.new(name,'AREA');data.energy=energy*size*size;data.size=size*2
        obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj)
        obj.location=target+Vector(offset)*size
        obj.rotation_euler=(target-obj.location).to_track_quat('-Z','Y').to_euler()
        lights.append(obj)
    data=bpy.data.cameras.new('Corrected fixed four views');data.type='ORTHO';data.ortho_scale=size*1.16
    camera=bpy.data.objects.new('Corrected fixed four views',data);scene.collection.objects.link(camera);scene.camera=camera
    up=Vector((0,1,0))
    from mathutils import Matrix
    for name,offset in [('front',(0,0,-3)),('side',(3,0,0)),('back',(0,0,3)),('three-quarter',(2.12,.08,-2.12))]:
        camera.location=target+Vector(offset)*size
        forward=(target-camera.location).normalized();right=forward.cross(up).normalized();vertical=right.cross(forward).normalized()
        camera.rotation_euler=Matrix((right,vertical,-forward)).transposed().to_euler()
        scene.render.filepath=str(output/(name+'.png'));bpy.ops.render.render(write_still=True)
    for obj in [camera,*lights]:bpy.data.objects.remove(obj,do_unlink=True)
