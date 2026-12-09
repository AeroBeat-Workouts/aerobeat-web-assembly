#!/usr/bin/env python3
"""Owned glove authoring stages. CPU fist measurements; Blender source inspection.

No model runner is imported. Use the existing guarded R5 shape extractor first.
The source stage is an inspectable starting mesh, NOT a finished hollow glove.
"""
import argparse
import json
import math
from pathlib import Path
import struct
import sys


def read_glb(path):
    data = Path(path).read_bytes()
    if data[:4] != b'glTF':
        raise ValueError('Expected GLB')
    length = struct.unpack_from('<I', data, 12)[0]
    document = json.loads(data[20:20 + length])
    binary = data[28 + length:]

    def accessor(index):
        item = document['accessors'][index]
        if 'sparse' in item:
            raise ValueError('Sparse accessor not supported by this source reader')
        view = document['bufferViews'][item['bufferView']]
        kind = {5121: 'B', 5123: 'H', 5125: 'I', 5126: 'f'}[item['componentType']]
        width = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[item['type']]
        fmt = '<' + str(width) + kind
        stride = view.get('byteStride', struct.calcsize(fmt))
        offset = view.get('byteOffset', 0) + item.get('byteOffset', 0)
        return [struct.unpack_from(fmt, binary, offset + n * stride)
                for n in range(item['count'])]
    return document, accessor


def bounds(points):
    return [[operation(p[axis] for p in points) for axis in range(3)]
            for operation in (min, max)]


def measure_fists(paths, output, scale=.75, asset_frame=False):
    """Fist morph in a bind-local design frame, NOT application socket proof."""
    report = {'frame': ('Proposed asset: Hand bind origin, +Y distal, +X thumb, +Z dorsal'
                        if asset_frame else 'wrist bone bind-local; +Y along hand'),
              'morph': 'fist', 'vertex_selection': 'hand+wrist summed influence >0.5',
              'runtime_default_scale': scale,
              'limits': 'No posed skinning/socket or child-offset transform applied. '
                        'Parent must resolve factory pose and +Z0.05 child correction.',
              'sources': [], 'left_convention_points_before_socket': []}
    if asset_frame:
        report['socket_proposal'] = ('Left frame Y+90deg; Right Y-90deg with existing '
            'factory child X mirror ONCE. Root anchor=posed Hand minus '
            'frame*(0,0,0.05)*0.75; compensates child offset so asset origin is Hand. '
            'This is a proposed NEW socket for parent verification, not the old socket.')
    for path in paths:
        document, accessor = read_glb(path)
        skin = document['skins'][0]
        primitive = document['meshes'][0]['primitives'][0]
        target_names = document['meshes'][0]['extras']['targetNames']
        target = primitive['targets'][target_names.index('fist')]
        positions = accessor(primitive['attributes']['POSITION'])
        deltas = accessor(target['POSITION'])
        positions = [tuple(x + y for x, y in zip(a, b))
                     for a, b in zip(positions, deltas)]
        weights = accessor(primitive['attributes']['WEIGHTS_0'])
        joints = accessor(primitive['attributes']['JOINTS_0'])
        inverse_binds = accessor(skin['inverseBindMatrices'])
        entry = {'path': str(Path(path).resolve()), 'sides': {}}
        for side in ('Left', 'Right'):
            indices = {}
            for part in ('Hand', 'Wrist'):
                node = next(i for i, n in enumerate(document['nodes'])
                            if n.get('name') == side + part)
                indices[part] = skin['joints'].index(node)
            matrix = inverse_binds[indices['Hand' if asset_frame else 'Wrist']]
            points = []
            for point, influence, joint in zip(positions, weights, joints):
                if sum(w for w, j in zip(influence, joint)
                       if j in indices.values()) <= .5:
                    continue
                points.append(tuple(sum(matrix[column * 4 + row] * value
                                        for column, value in enumerate((*point, 1)))
                                    for row in range(3)))
            entry['sides'][side] = {'count': len(points), 'bounds': bounds(points)}
            # Both real fists are retained; design registration is never written
            # into the body. The NEW-frame proposal turns thumb-local -Z into
            # asset +X; the old inspection mode remains wrist-local unchanged.
            if asset_frame:
                design = [(-p[2]/scale, p[1]/scale,
                           p[0]/scale * (-1 if side == 'Right' else 1)) for p in points]
            else:
                design = [(p[0] * (-1 if side == 'Right' else 1) / scale,
                           p[1] / scale, p[2] / scale) for p in points]
            entry['sides'][side]['design_bounds'] = bounds(design)
            report['left_convention_points_before_socket'].extend(design)
        report['sources'].append(entry)
    report['left_convention_bounds_before_socket'] = bounds(
        report['left_convention_points_before_socket'])
    destination = Path(output)
    if destination.exists():
        raise FileExistsError(destination)
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({k: v for k, v in report.items()
                      if k != 'left_convention_points_before_socket'}, indent=2))


def source_stage(args):
    """Register/inspect actual raw starting geometry before deciding cleanup."""
    import bpy
    from mathutils import Vector, Matrix
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=False)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    bpy.ops.wm.ply_import(filepath=str(args.raw.resolve()))
    source = bpy.context.object
    source.name = 'reference-glove-trellis-source'
    # Blender4 import produced shared data in inspect001; transform_apply needs
    # a single-user mesh. Copy only the datablock, leaving raw PLY untouched.
    imported_state = {'users': source.data.users,
                      'use_fake_user': source.data.use_fake_user}
    source.data = source.data.copy()
    source.data.use_fake_user = False
    print(json.dumps({'mesh_before_copy': imported_state,
                      'mesh_after_copy': {'users': source.data.users,
                                          'use_fake_user': source.data.use_fake_user}}),
          flush=True)
    # Raw TRELLIS is Z-up. The complete SIDE input is the first reconstruction;
    # this explicit registration is provisional until its actual views are read.
    source.rotation_euler.z = math.radians(args.raw_z_rotation)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    raw_bounds = bounds([tuple(v.co) for v in source.data.vertices])
    factor = args.height / (raw_bounds[1][2] - raw_bounds[0][2])
    center = [(raw_bounds[0][i] + raw_bounds[1][i]) / 2 for i in range(3)]
    for vertex in source.data.vertices:
        x, y, z = vertex.co
        vertex.co = ((x - center[0]) * factor, (y - center[1]) * factor,
                     (z - raw_bounds[0][2]) * factor + args.bottom)
    source.data.update()
    for polygon in source.data.polygons:
        polygon.use_smooth = True
    material = bpy.data.materials.new('mat/reference-shell')
    material.use_nodes = True
    shader = material.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (.72, .75, .78, 1)
    shader.inputs['Roughness'].default_value = .48
    source.data.materials.clear()
    source.data.materials.append(material)
    source['credit'] = 'Built with DINOv3'
    source['status'] = 'Raw registered shape source; not game geometry or hollow cuff'
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 12
    scene.cycles.use_denoising = False
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 4
    scene.render.resolution_x = scene.render.resolution_y = 640
    scene.render.resolution_percentage = 100
    scene.world = bpy.data.worlds.new('Reference glove studio')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.16, .18, .21, 1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = .55
    scene.view_settings.view_transform = 'Standard'
    target = Vector((0, 0, args.bottom + args.height / 2))
    for name, location, energy in (
            ('key', (1.2, -1.8, 2), 110),
            ('fill', (-1.8, -1, 1), 65),
            ('rim', (.6, 1.4, 1.8), 100)):
        data = bpy.data.lights.new(name, 'AREA')
        data.energy, data.size = energy, 1.2
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        obj.location = location
        obj.rotation_euler = (target - obj.location).to_track_quat('-Z', 'Y').to_euler()
    camera_data = bpy.data.cameras.new('Literal-axis source views')
    camera = bpy.data.objects.new('Literal-axis source views', camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera_data.type, camera_data.ortho_scale = 'ORTHO', args.height * 1.25
    # Blender (X,Y,Z) exports to glTF (X,Z,-Y). Dorsal +Z_glTF
    # is Blender -Y. Thus sheet FRONT = dorsal, BACK = palm.
    views = [('front', (0, -2, target.z)), ('side', (2, 0, target.z)),
             ('back', (0, 2, target.z)),
             ('three-quarter', (1.5, -1.5, target.z + .12))]
    camera.location = views[0][1]
    camera.rotation_euler = (target - camera.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'glove-source.blend'))
    bpy.ops.object.select_all(action='DESELECT')
    source.select_set(True)
    bpy.context.view_layer.objects.active = source
    bpy.ops.export_scene.gltf(filepath=str(output / 'glove-source.glb'),
                              export_format='GLB', use_selection=True,
                              export_apply=True, export_yup=True,
                              export_materials='EXPORT', export_texcoords=False,
                              export_colors=False)
    for name, location in views:
        camera.location = location
        forward = (target - camera.location).normalized()
        right = forward.cross(Vector((0, 0, 1))).normalized()
        up = right.cross(forward).normalized()
        camera.rotation_euler = Matrix((right, up, -forward)).transposed().to_euler()
        scene.render.filepath = str(output / (name + '.png'))
        bpy.ops.render.render(write_still=True)
    report = {'source': str(args.raw.resolve()), 'stage': 'raw registered source only',
              'raw_bounds_after_rotation': raw_bounds, 'uniform_scale': factor,
              'raw_z_rotation_degrees': args.raw_z_rotation,
              'blender_bounds': bounds([tuple(v.co) for v in source.data.vertices]),
              'triangles': sum(len(p.vertices) - 2 for p in source.data.polygons),
              'export_axes': 'glTF +Y distal; +Z dorsal; +X thumb; cuff opens -Y',
              'grip_point_gltf': [0, 0, 0],
              'origin': 'Proposed Hand origin, not Wrist; raw registration provisional until views inspected',
              'render_device': 'Cycles CPU, four threads; GPU visible but not rendering',
              'hollow_cuff': False, 'fist_clearance_verified': False,
              'credit': 'Built with DINOv3', 'game_export': False}
    (output / 'source.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report), flush=True)


def organic_profiles(points, angular, outer_rows, inner_rows):
    """Production loop coordinates, in Blender axes. All lengths are asset units.

    Circumscribed support planes contain EVERY unchanged fist witness, unlike
    cleanup001's inscribed low-row hull slices. The full-width cavity continues
    through the cuff; rounding begins strictly beyond the distal fist extent.
    """
    margin, wall = .012, .018
    step = 2*math.pi/angular
    normals = [(math.cos((i+.5)*step),math.sin((i+.5)*step)) for i in range(angular)]
    supports = [max([0]+[nx*p[0]-ny*p[2] for p in points])+margin for nx,ny in normals]
    base=[]
    for i,(bx,by) in enumerate(normals):
        ax,ay=normals[i-1]; a,b=supports[i-1],supports[i]
        determinant=ax*by-ay*bx
        base.append(((a*by-ay*b)/determinant,(ax*b-a*bx)/determinant))
    cuff=min(p[1] for p in points)-.070
    shoulder=max(p[1] for p in points)+.020
    inner_tip=shoulder+.055; outer_tip=shoulder+.110
    body_rows=round(inner_rows*.7); cap_rows=inner_rows-body_rows
    inner_heights=[cuff+(shoulder-cuff)*j/(body_rows-1) for j in range(body_rows)]
    inner_factors=[1.0]*body_rows
    for j in range(1,cap_rows+1):
        phi=j*math.pi/(2*(cap_rows+1))
        inner_heights.append(shoulder+.055*math.sin(phi)); inner_factors.append(math.cos(phi))
    # Every inner height is also an outer height. Extra cuff rows make clean
    # bounded bands, while remaining rows round the knuckle, not a pointed cap.
    extra=outer_rows-inner_rows-4
    outer_heights=sorted(inner_heights+[cuff+d for d in (.012,.022,.075,.085)]+
        [inner_heights[-1]+(outer_tip-.003-inner_heights[-1])*j/extra for j in range(1,extra+1)])
    assert len(outer_heights)==outer_rows and len(set(outer_heights))==outer_rows
    def cavity_factor(h):
        if h<=shoulder:
            return 1.0
        hs=inner_heights+[inner_tip]; fs=inner_factors+[0.0]
        for k in range(len(hs)-1):
            if hs[k]<=h<=hs[k+1]:
                t=(h-hs[k])/(hs[k+1]-hs[k]); return fs[k]*(1-t)+fs[k+1]*t
        return 0.0
    outer=[]; inner=[]; gaps=[]
    for h,factor in zip(inner_heights,inner_factors):
        inner.append([(x*factor,y*factor,h) for x,y in base])
    for h in outer_heights:
        dome=math.sqrt(max(0,1-(max(0,h-shoulder-.010)/.100)**2))
        row=[]
        for x,y in base:
            radius=math.hypot(x,y); theta=math.atan2(y,x)
            angle=math.atan2(math.sin(theta-.4),math.cos(theta-.4))
            thumb=.045*math.exp(-((h+.035)/.075)**2-(angle/.55)**2)
            fullness=.016*math.exp(-((h-.055)/.140)**2)
            cuff_roll=.008*math.exp(-((h-cuff-.045)/.035)**2)
            r=(radius+wall)*dome+thumb+fullness+cuff_roll
            row.append((x*r/radius,y*r/radius,h))
            if h<=inner_tip:
                gaps.append(r-radius*cavity_factor(h))
        outer.append(row)
    return {'outer':outer,'inner':inner,'outer_apex':(0,0,outer_tip),
        'inner_apex':(0,0,inner_tip),'cuff':cuff,'minimum_radial_wall':min(gaps),
        'distal_axial_wall':outer_tip-inner_tip,'support_normals':normals,'support_distances':supports,
        'cavity_margin_asset_units':margin,'outer_method':'authorized organic mitten, fused thumb and rolled cuff',
        'fist_points':len(points),'nesting':'circumscribed full-width cavity; shared ring heights; later/larger outer dome'}


def cleanup_stage(args):
    """HEAVY, separate release: preserve sculpt; cut a real fist-derived void."""
    import bpy
    import bmesh
    from mathutils import Vector, Matrix
    from mathutils.bvhtree import BVHTree
    out = args.output.resolve()
    out.mkdir(parents=True, exist_ok=False)
    bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
    high = bpy.data.objects['reference-glove-trellis-source']
    # Compression happens within this already released authoring job, not a new job.
    bpy.ops.wm.save_as_mainfile(filepath=str(out / 'retained-raw-compressed.blend'), compress=True)
    for obj in list(bpy.data.objects):
        if obj.type == 'MESH' and obj != high:
            bpy.data.objects.remove(obj, do_unlink=True)
    def triangle_count(obj):
        return sum(len(p.vertices)-2 for p in obj.data.polygons)
    def export(objects, path):
        bpy.ops.object.select_all(action='DESELECT')
        for obj in objects:
            obj.hide_set(False)
            obj.select_set(True)
        bpy.context.view_layer.objects.active = objects[0]
        bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB',
            use_selection=True, export_apply=True, export_yup=True,
            export_materials='EXPORT', export_texcoords=False, export_colors=False)
    # The frozen sculpt is retained in the compressed archive. Cleanup001's
    # measured profile/cavity crossing makes the explicitly authorized organic
    # mitten+fused-thumb+cuff route simpler than repairing its bad polar slices.
    mats = []
    for name, color, rough, metal in (
        ('shell', (.82,.87,.90,1), .35, .06),
        ('padding', (.012,.025,.035,1), .72, .08),
        ('glass', (.015,.46,.60,1), .22, .25),
        ('glow', (.01,.73,1,1), .24, .0)):
        material = (bpy.data.materials.get('mat/reference-' + name) or
                    bpy.data.materials.new('mat/reference-' + name))
        material.use_nodes = True
        bsdf = material.node_tree.nodes.get('Principled BSDF')
        bsdf.inputs['Base Color'].default_value = color
        bsdf.inputs['Roughness'].default_value = rough
        bsdf.inputs['Metallic'].default_value = metal
        if name == 'glass':
            bsdf.inputs['Transmission Weight'].default_value = .22
            bsdf.inputs['IOR'].default_value = 1.45
        if name == 'glow':
            bsdf.inputs['Emission Color'].default_value = color
            bsdf.inputs['Emission Strength'].default_value = 2
        mats.append(material)
    design = json.loads(args.envelope.read_text())
    points = design['left_convention_points_before_socket']
    def blender(point):
        return Vector((point[0], -point[2], point[1]))
    def inside_volume(tree, origin):
        direction = Vector((.721,.439,.534)).normalized()
        hits = 0
        for unused in range(32):
            hit = tree.ray_cast(origin, direction, 3)
            if hit[0] is None:
                return bool(hits % 2)
            hits += 1; origin = hit[0] + direction * 1e-5
        return False
    retopo_results = {}
    def retopo(name, angular, outer_rows, inner_rows):
        profile=organic_profiles(points,angular,outer_rows,inner_rows)
        vertices=[v for row in profile['outer'] for v in row]
        faces=[]; material_ids=[]
        def face(indices, material):
            faces.append(indices); material_ids.append(material)
        for j in range(outer_rows-1):
            for i in range(angular):
                q=(i+1)%angular
                face((j*angular+i,j*angular+q,(j+1)*angular+q,(j+1)*angular+i),0)
        outer_cap=len(vertices); vertices.append(profile['outer_apex'])
        for i in range(angular):
            face(((outer_rows-1)*angular+i,(outer_rows-1)*angular+(i+1)%angular,outer_cap),0)
        inner_start=len(vertices)
        vertices.extend(v for row in profile['inner'] for v in row)
        for j in range(inner_rows-1):
            for i in range(angular):
                q=(i+1)%angular; a=inner_start+j*angular; b=a+angular
                face((a+i,b+i,b+q,a+q),1)
        inner_cap=len(vertices)
        vertices.append(profile['inner_apex'])
        for i in range(angular):
            q=(i+1)%angular; top=inner_start+(inner_rows-1)*angular
            face((top+q,top+i,inner_cap),1)
            face((i,inner_start+i,inner_start+q,q),1)
        mesh=bpy.data.meshes.new(name); mesh.from_pydata(vertices,[],faces); mesh.update()
        for material in mats:
            mesh.materials.append(material)
        for polygon,material in zip(mesh.polygons,material_ids):
            cuff_height=polygon.center.z-profile['cuff']
            if material==0 and .012<cuff_height<.075:
                material=3 if cuff_height<.022 else 1
            polygon.material_index=material; polygon.use_smooth=True
        obj=bpy.data.objects.new(name,mesh); bpy.context.scene.collection.objects.link(obj)
        bm=bmesh.new(); bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces)); bm.normal_update()
        if bm.calc_volume(signed=True)<0:
            bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
        bm.to_mesh(mesh); bm.free(); mesh.update()
        # Standalone closed cavity for real fist-point containment, separate from
        # the prop shell. This is not exported or substituted for the outer form.
        cv=vertices[inner_start:inner_cap+1]
        bottom_center=sum((Vector(v) for v in cv[:angular]),Vector())/angular
        cv.append(tuple(bottom_center)); bottom_cap=len(cv)-1
        cf=[tuple(v-inner_start for v in f) for f in faces if
            all(inner_start<=v<=inner_cap for v in f)]
        cf.extend((bottom_cap,i,(i+1)%angular) for i in range(angular))
        cavity_bvh=BVHTree.FromPolygons(cv,cf,all_triangles=False)
        escaped=sum(not inside_volume(cavity_bvh,blender(p)) for p in points)
        retopo_results[name]={'angular_samples':angular,'outer_rows':outer_rows,'inner_rows':inner_rows,
            'minimum_radial_wall':profile['minimum_radial_wall'],
            'distal_axial_wall':profile['distal_axial_wall'],
            'cavity_margin_asset_units':profile['cavity_margin_asset_units'],
            'actual_fist_points_outside_cavity':escaped,'outer_method':profile['outer_method'],
            'nesting':profile['nesting'],'raw_profile_used':False,
            'voxel_used':False,'mesh_boolean_used':False}
        return obj
    original=high
    original.name=original.data.name='reference-glove-observed-contour-donor'
    high=retopo('reference-glove-clean-high',96,64,33)
    game=retopo('reference-glove-game',28,25,13)
    bpy.data.objects.remove(original,do_unlink=True)
    bm=bmesh.new(); bm.from_mesh(game.data)
    projection_bvh=BVHTree.FromBMesh(bm); bm.free()
    # Small window/rings project onto the organic shell. Sixteen segments keep
    # all accent geometry within the unchanged complete-game budget.
    def surface(x, hand_y, offset):
        hit = projection_bvh.ray_cast(Vector((x,-1.1,hand_y)), Vector((0,1,0)), 3)
        if hit[0] is None:
            raise RuntimeError('Dorsal window misses organic shell')
        return (x, hit[0].y-offset, hand_y)
    accents = []
    def accent(name, vertices, faces, material):
        name = 'reference-glove-' + name.lower().replace(' ', '-')
        mesh = bpy.data.meshes.new(name); mesh.from_pydata(vertices, [], faces); mesh.update()
        obj = bpy.data.objects.new(name, mesh); bpy.context.scene.collection.objects.link(obj)
        obj.data.materials.append(mats[material]); accents.append(obj)
        for face in mesh.polygons:
            face.use_smooth = True
    for name, radius, tube, index in (('Dorsal white collar',.062,.004,0),
                                       ('Cyan light ring',.052,.0018,3)):
        vertices=[]; faces=[]
        for i in range(16):
            theta=2*math.pi*i/16
            for j in range(4):
                phi=2*math.pi*j/4; r=radius+tube*math.cos(phi)
                vertices.append(surface(r*math.cos(theta),.08+r*math.sin(theta),
                                        .006+tube*math.sin(phi)))
        for i in range(16):
            for j in range(4):
                faces.append((i*4+j,((i+1)%16)*4+j,((i+1)%16)*4+(j+1)%4,i*4+(j+1)%4))
        accent(name,vertices,faces,index)
    vertices=[surface(0,.08,.002),surface(0,.08,.006)]; faces=[]
    for offset in (.002,.006):
        vertices.extend(surface(.048*math.cos(2*math.pi*i/16),
                                .08+.048*math.sin(2*math.pi*i/16),offset) for i in range(16))
    for i in range(16):
        j=(i+1)%16
        faces.extend(((0,2+j,2+i),(1,18+i,18+j),(2+i,2+j,18+j,18+i)))
    accent('Cyan glass window',vertices,faces,2)
    for obj in (high,game):
        obj['credit']='Built with DINOv3'
        obj['axes']='glTF +Y distal,+X thumb,+Z dorsal; opening-Y; Hand origin0,0,0'
    count = triangle_count(game)+sum(triangle_count(o) for o in accents)
    issues=[]
    if count > 2500:
        issues.append('Complete game glove exceeds2500 triangles: '+str(count))
    bm=bmesh.new(); bm.from_mesh(game.data)
    nonmanifold=sum(not e.is_manifold for e in bm.edges)
    shell_bvh=BVHTree.FromBMesh(bm); bm.free()
    opening_hit=shell_bvh.ray_cast(Vector((0,0,-.40)),Vector((0,0,1)),2)
    open_cuff=opening_hit[0] is not None and opening_hit[0].z > .10
    if nonmanifold or not open_cuff:
        issues.append('Shell topology or open-cuff centerline is NOTYET')
    game_fit=retopo_results['reference-glove-game']
    if game_fit['actual_fist_points_outside_cavity'] or game_fit['minimum_radial_wall'] < .004:
        issues.append('Fist containment or real wall clearance is NOTYET')
    export([high,*accents],out/'glove-high.glb')
    export([game,*accents],out/'glove-game.glb')
    exported, unused_accessor = read_glb(out/'glove-game.glb')
    exported_names = {m['name'] for m in exported.get('materials', [])}
    if exported_names != {'mat/reference-'+s for s in ('shell','padding','glass','glow')} or exported.get('images'):
        issues.append('Actual game GLB violates exact four PBR names / zero-image contract')
    exported_triangles = sum(exported['accessors'][p['indices']]['count']//3
        for mesh in exported['meshes'] for p in mesh['primitives'])
    if exported_triangles != count or exported_triangles > 2500:
        issues.append('Actual game GLB count differs from complete scene budget')
    high.hide_render=True; high.hide_set(True)
    for mesh in list(bpy.data.meshes):
        if mesh.users==0:
            bpy.data.meshes.remove(mesh)
    scene=bpy.context.scene; camera=scene.camera
    target=Vector((0,0,.02)); camera.data.ortho_scale=.75
    views=[('front',(0,-2,.02)),('side',(2,0,.02)),
           ('back',(0,2,.02)),('three-quarter',(1.5,-1.5,.14))]
    def camera_at(location):
        camera.location=location
        forward=(target-camera.location).normalized()
        right=forward.cross(Vector((0,0,1))).normalized(); up=right.cross(forward).normalized()
        camera.rotation_euler=Matrix((right,up,-forward)).transposed().to_euler()
    camera_at(views[0][1])
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'glove-editable.blend'),compress=True)
    # Reopen BOTH actual exports and render their four literal views IN THIS JOB.
    reopened={}
    for lod in ('high','game'):
        before=set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=str(out/('glove-'+lod+'.glb')))
        imported=[o for o in bpy.data.objects if o not in before and o.type=='MESH']
        reopened[lod]=imported
        for obj in imported:
            obj.hide_render=True
    for obj in [game,*accents]:
        obj.hide_render=True
    rendered_views=[]
    for lod,objects in reopened.items():
        for obj in objects:
            obj.hide_render=False
        for name,location in views:
            camera_at(location)
            filename=lod+'-'+name+'.png'
            scene.render.filepath=str(out/filename); bpy.ops.render.render(write_still=True)
            rendered_views.append(filename)
        for obj in objects:
            obj.hide_render=True
    report={'stage':'Organic mitten correction candidate; pending native views and app fit',
        'retained_raw_source':str(args.source),'geometry_route':'authorized organic mitten + fused thumb + cuff',
        'hand_registration_shift_y':0,'axes':'glTF +Y distal,+X thumb,+Z dorsal; opening-Y',
        'grip_point_gltf':[0,0,0],'raw_sculpt_retained_separately':True,
        'cavity_source':str(args.envelope),'cavity_margin_asset_units':.012,'hollow_cuff_center_ray':open_cuff,
        'units':'asset units, not physically calibrated','unused_voxel_probe_omitted':True,
        'reopened_exports':{lod:bool(objects) for lod,objects in reopened.items()},
        'rendered_views':rendered_views,
        'surface_retopology':retopo_results,'asset_voxel_used':False,'mesh_boolean_used':False,
        'bind_wall_candidate':game_fit['actual_fist_points_outside_cavity']==0 and game_fit['minimum_radial_wall']>=.006,
        'acceptance_issues':issues,'topology_budget_candidate':not issues,
        'game_triangles_including_accents':count,'game_shell_nonmanifold_edges':nonmanifold,
        'high_triangles_including_accents':triangle_count(high)+sum(triangle_count(o) for o in accents),
        'actual_export_reopened':bool(imported),'image_maps':len(exported.get('images',[])),
        'material_families':len(exported_names),'exported_material_names':sorted(exported_names),
        'exported_triangle_count':exported_triangles,
        'registered_game_bounds_gltf':bounds([(v.co.x,v.co.z,-v.co.y) for v in game.data.vertices]),
        'orientation_visually_verified':False,
        'render_device':'Cycles CPU four threads','actual_posed_factory_fit_verified':False,
        'credit':'Built with DINOv3','retained_raw_blend_bytes':(out/'retained-raw-compressed.blend').stat().st_size,
        'editable_blend_bytes':(out/'glove-editable.blend').stat().st_size}
    (out/'cleanup.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report),flush=True)
    # Even NOTYET budget/topology/fit candidates retain the editable mesh, actual
    # exported GLB and all four real diagnostic views before a failing exit.
    if issues:
        raise RuntimeError('; '.join(issues))


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='stage', required=True)
    measure = sub.add_parser('measure-fists', help='Light CPU-only binary GLB read')
    measure.add_argument('--body', type=Path, nargs='+', required=True)
    measure.add_argument('--output', type=Path, required=True)
    measure.add_argument('--asset-frame', action='store_true',
                         help='Proposed Hand-origin asset design frame, not old socket')
    source = sub.add_parser('source', help='Blender raw source/4 views; requires parent release')
    source.add_argument('--raw', type=Path, required=True)
    source.add_argument('--output', type=Path, required=True)
    source.add_argument('--raw-z-rotation', type=float, default=-90)
    source.add_argument('--height', type=float, default=.60)
    source.add_argument('--bottom', type=float, default=-.20)
    cleanup = sub.add_parser('cleanup', help='HEAVY: requires separate explicit cleanup release')
    cleanup.add_argument('--source', type=Path, required=True, help='Actual inspect002 source blend')
    cleanup.add_argument('--envelope', type=Path, required=True, help='Both actual Hand-design fist frames')
    cleanup.add_argument('--output', type=Path, required=True, help='Fresh candidate directory')
    args = parser.parse_args(argv)
    if args.stage == 'measure-fists':
        measure_fists(args.body, args.output, asset_frame=args.asset_frame)
    elif args.stage == 'cleanup':
        cleanup_stage(args)
    else:
        source_stage(args)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else None)
