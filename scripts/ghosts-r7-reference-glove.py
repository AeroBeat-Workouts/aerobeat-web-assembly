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


def organic_face_material(theta, height, cuff, shoulder):
    """Topology-bounded major product panels; no logos or microcircuits."""
    if height<=cuff+.105:
        return 0  # Broad WHITE cuff hardware; padding stays inside the opening.
    theta=math.atan2(math.sin(theta),math.cos(theta))
    rail=min(abs(math.atan2(math.sin(theta-a),math.cos(theta-a)))
             for a in (-math.pi/4,-3*math.pi/4))
    if height<shoulder+.012 and rail<.36:
        return 2
    if shoulder-.040<height<shoulder+.055 and abs(math.sin(theta))<.68:
        return 2  # Cyan shoulder panels wrap both sides of the white knuckle.
    palm_low=cuff+.105; palm_high=shoulder-.025
    palm_t=(2*height-palm_low-palm_high)/(palm_high-palm_low)
    palm_half_angle=.58*math.sqrt(max(0,1-palm_t*palm_t))
    if abs(theta-2.10)<palm_half_angle:
        return 1  # Narrow curved inset; no broad constant-angle black slab.
    return 0


def cuff_case_indices(design, case_key=None):
    """Hand-union prefix plus selected cuff indices; never mirror or edit inputs.

    None keeps the legacy four-case union. Explicit keys select body-high-left,
    body-high-right, body-low-left or body-low-right in canonical LEFT convention.
    """
    hand_count=design['original_bind_witness_count']+design['posed_witness_count']
    cases={'body-'+lod+'-'+hand:(lod,hand)
           for lod in ('high','low') for hand in ('left','right')}
    if case_key is not None and case_key not in cases:
        raise ValueError('Unknown cuff case: '+str(case_key))
    sections=[s for s in design['cuff_sections'] if case_key is None or
              (s['lod'],s['hand'])==cases[case_key]]
    if case_key is not None and (len(sections)!=4 or
            len({s['plane_glb_y'] for s in sections})!=4):
        raise ValueError('Expected four cuff sections for '+case_key)
    return list(range(hand_count))+sorted(i for s in sections
        for i in range(s['witness_start'],s['witness_start']+s['witness_count']))


def organic_profiles(design, angular, outer_rows, inner_rows, case_key=None):
    """Shared hand union above an optional case-specific, open forearm cuff.

    Lower rows fit only that case's actual section clouds. The upper hand shape
    is shared unchanged. All lengths are uncalibrated asset units, Blender axes.
    """
    points=design['left_convention_points_before_socket']
    hand_count=design['original_bind_witness_count']+design['posed_witness_count']
    hands=points[:hand_count]
    validation_indices=cuff_case_indices(design,case_key)
    matched_cuff_indices=validation_indices[hand_count:]
    cuff_points=[points[i] for i in matched_cuff_indices]
    cuff=design['existing_cuff_glb_y']  # Never subtract .070 from forearm sections.
    planes=sorted({s['plane_glb_y'] for s in design['cuff_sections']})
    margin, wall = .012, .018
    step=2*math.pi/angular
    normals=[(math.cos((i+.5)*step),math.sin((i+.5)*step)) for i in range(angular)]
    def section_support(cloud, clearance=margin):
        return [max(nx*p[0]-ny*p[2] for p in cloud)+clearance for nx,ny in normals]
    def polygon(ss,h):
        row=[]
        for i,(bx,by) in enumerate(normals):
            ax,ay=normals[i-1]; a,b=ss[i-1],ss[i]; determinant=ax*by-ay*bx
            row.append(((a*by-ay*b)/determinant,(ax*b-a*bx)/determinant,h))
        return row
    supports=section_support(hands)
    # The hand origin remains inside the upper cavity, not the off-axis wrist.
    supports=[max(margin,s) for s in supports]
    base=polygon(supports,0)
    shoulder=max(p[1] for p in hands)+.020
    inner_tip=shoulder+.055; outer_tip=shoulder+.110
    body_rows=round(inner_rows*.7); cap_rows=inner_rows-body_rows
    full_start=planes[-1]+.020
    inner_heights=[cuff,*planes[1:]]+[
        full_start+(shoulder-full_start)*j/(body_rows-len(planes)-1)
        for j in range(body_rows-len(planes))]
    inner=[]; inner_supports=[]; centers=[]
    for j,h in enumerate(inner_heights):
        if h<full_start:
            # Fit only the selected case at this plane, never a next-band max.
            plane=planes[0] if j==0 else h
            cloud=[p for p in cuff_points if abs(p[1]-plane)<1e-6]
            ss=section_support(cloud,.003)
            if j==0:
                next_cloud=[p for p in cuff_points if abs(p[1]-planes[1])<1e-6]
                nxt=section_support(next_cloud,.003)
                t=(cuff-planes[0])/(planes[1]-planes[0])
                ss=[a+(b-a)*t for a,b in zip(ss,nxt)]
            if inner_heights[j+1]==full_start:
                # Minimal shared hand constraint at the -.17 -> -.15 blend.
                # Keep the full-start row unchanged, lifting only this lower row
                # enough for ALL hand witnesses between the two planes.
                for p in hands:
                    if h<=p[1]<full_start:
                        t=(p[1]-h)/(full_start-h)
                        ss=[max(a,(nx*p[0]-ny*p[2]+margin-t*b)/(1-t))
                            for a,b,(nx,ny) in zip(ss,supports,normals)]
            # Lifted constraints and tiny negative mouth extrapolation can
            # create redundant planes. Re-envelope the loop with the SAME
            # normals so adjacent intersections form a convex section.
            section=polygon(ss,h)
            ss=[max(nx*v[0]+ny*v[1] for v in section)+1e-6 for nx,ny in normals]
            row=polygon(ss,h)
            center=(sum(v[0] for v in row)/angular,sum(v[1] for v in row)/angular)
        else:
            ss=supports[:]; row=polygon(ss,h); center=(0.,0.)
        inner.append(row); inner_supports.append(ss); centers.append(center)
    for j in range(1,cap_rows+1):
        phi=j*math.pi/(2*(cap_rows+1)); factor=math.cos(phi)
        h=shoulder+.055*math.sin(phi); inner_heights.append(h)
        ss=[s*factor for s in supports]
        inner.append(polygon(ss,h)); inner_supports.append(ss); centers.append((0.,0.))
    def at_height(rows,h,tip):
        hs=inner_heights+[inner_tip]
        for j in range(len(hs)-1):
            if hs[j]<=h<=hs[j+1]:
                t=(h-hs[j])/(hs[j+1]-hs[j]); a=rows[j]; b=rows[j+1] if j+1<len(rows) else tip
                return [x*(1-t)+y*t for x,y in zip(a,b)]
        return tip
    extra=outer_rows-inner_rows-5
    thumb_heights=[-.120,-.085,-.045,-.005,.035,.075,.115,.145]
    cap_extra=extra-len(thumb_heights)
    assert cap_extra>0
    outer_heights=sorted(inner_heights+[cuff+d for d in (.012,.035,.065,.085)]+[shoulder+.012]+
        thumb_heights+[inner_heights[-1]+(outer_tip-.003-inner_heights[-1])*j/cap_extra
        for j in range(1,cap_extra+1)])
    assert len(outer_heights)==outer_rows and len(set(outer_heights))==outer_rows
    outer=[]; gaps=[]; support_gaps=[]
    for h in outer_heights:
        ss=at_height(inner_supports,h,[0.]*angular)
        cx,cy=at_height(centers,h,(0.,0.))
        body=polygon(ss,h) if h<full_start else base
        if h>=full_start: cx=cy=0.
        dome=math.sqrt(max(0,1-(max(0,h-shoulder-.010)/.100)**2))
        row=[]; cavity_row=polygon(ss,h)
        # Parallel support-plane cuff walls preserve strip nesting even where
        # the matched wrist center shifts toward the common hand at -.15.
        cuff_outer=polygon([s+.009+.004*math.exp(-((h-cuff-.035)/.035)**2)
                            for s in ss],h) if h<full_start else None
        for i,(x,y,unused) in enumerate(body):
            x-=cx; y-=cy
            radius=math.hypot(x,y); theta=math.atan2(y,x)
            fullness=.012*math.exp(-((h-.055)/.140)**2)
            cuff_roll=.004*math.exp(-((h-cuff-.035)/.035)**2)
            knuckle=.020*math.exp(-((h-shoulder)/.065)**2)
            rail_angle=min(abs(math.atan2(math.sin(theta-a),math.cos(theta-a)))
                           for a in (-math.pi/4,-3*math.pi/4))
            rail=.014*math.exp(-(rail_angle/.27)**2)*max(0,min(1,(h-cuff-.085)/.020))*max(0,min(1,(shoulder+.030-h)/.018))
            border=min(abs(theta-1.35),abs(theta-2.85))
            palm_frame=.005*math.exp(-(border/.18)**2) if cuff+.105<h<shoulder else 0
            wrist_blend=max(0,min(1,(h-(cuff+.065))/.060))
            local_wall=.009+(wall-.009)*wrist_blend
            r=(radius+local_wall)*dome+(fullness+knuckle+rail+palm_frame)*wrist_blend+cuff_roll
            vertex=cuff_outer[i] if cuff_outer is not None else (cx+x*r/radius,cy+y*r/radius,h)
            row.append(vertex)
            if h<=inner_tip:
                for k in ((i-1)%angular,i):
                    nx,ny=normals[k]; support_gaps.append(nx*vertex[0]+ny*vertex[1]-ss[k])
                inner_vertex=cavity_row[i]
                gaps.append(math.hypot(vertex[0]-cx,vertex[1]-cy)-math.hypot(inner_vertex[0]-cx,inner_vertex[1]-cy))
        # Compact smooth maxima round only the thumb/body joins, not the whole
        # glove. Taper centers too: a zero-radius off-axis end must disappear
        # inside the body instead of leaving a suddenly truncated support shelf.
        thumb_sections=[(tx,ty,rx,ry,math.sqrt(1-((h-th)/rh)**2))
            for tx,ty,th,rx,ry,rh in ((.165,.060,-.015,.085,.080,.115),
                                      (.155,.120,.065,.085,.082,.080))
            if abs(h-th)<rh]
        if thumb_sections:
            rounded_supports=[]
            for nx,ny in normals:
                support=max(nx*v[0]+ny*v[1] for v in row)
                for tx,ty,rx,ry,factor in thumb_sections:
                    thumb=(nx*tx+ny*ty+math.hypot(nx*rx,ny*ry)+.004)*factor
                    blend=max(.016-abs(support-thumb),0)/.016
                    support=max(support,thumb)+.004*blend*blend
                rounded_supports.append(support)
            row=polygon(rounded_supports,h)
        outer.append(row)
    panels=[[organic_face_material((i+.5)*step,(outer_heights[j]+outer_heights[j+1])/2,cuff,shoulder)
             for i in range(angular)] for j in range(outer_rows-1)]
    return {'outer':outer,'inner':inner,'outer_materials':panels,'outer_apex':(0,0,outer_tip),
        'inner_apex':(0,0,inner_tip),'cuff':cuff,'cuff_center':centers[0],
        'cuff_window_center':at_height(centers,cuff+.035,(0.,0.)),
        'minimum_radial_wall':min(gaps),'minimum_support_plane_wall':min(support_gaps),
        'distal_axial_wall':outer_tip-inner_tip,'support_normals':normals,'support_distances':supports,
        'inner_support_rows':inner_supports,'inner_centers':centers,
        'cavity_margin_asset_units':margin,'cuff_clearance_asset_units':.003,
        'cuff_wall_asset_units':.009,'cuff_boundary_tolerance':1e-6,
        'outer_method':'organic thumb/palm/rails/white cuff, locally tapered around actual forearm',
        'fist_points':len(points),'hand_points':hand_count,'cuff_points':len(matched_cuff_indices),
        'case_key':case_key,'validation_indices':validation_indices,
        'matched_cuff_indices':matched_cuff_indices,'matched_cuff_count':len(matched_cuff_indices),
        'foreign_cuff_points_excluded':len(points)-hand_count-len(matched_cuff_indices),
        'excluded_foreign_cuff_count':len(points)-hand_count-len(matched_cuff_indices),
        'full_start':full_start,
        'nesting':'case-local section supports; shared hand-constrained transition; full hand upper cavity'}


def cleanup_case(args):
    """One matched cuff, inside the single explicitly released authoring job."""
    import bpy
    import bmesh
    from mathutils import Vector, Matrix
    from mathutils.bvhtree import BVHTree
    out = args.output.resolve()
    assert args.case_key in ('body-high-left','body-high-right','body-low-left','body-low-right')
    assert out.is_dir()
    bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
    high = bpy.data.objects['reference-glove-trellis-source']
    # Compression happens within this already released authoring job, not a new job.
    if args.case_key=='body-high-left':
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
    retopo_results = {}; profiles={}
    def retopo(name, angular, outer_rows, inner_rows):
        profile=organic_profiles(design,angular,outer_rows,inner_rows,case_key=args.case_key)
        profiles[name]=profile
        vertices=[v for row in profile['outer'] for v in row]
        faces=[]; material_ids=[]
        def face(indices, material):
            faces.append(indices); material_ids.append(material)
        for j in range(outer_rows-1):
            for i in range(angular):
                q=(i+1)%angular
                face((j*angular+i,j*angular+q,(j+1)*angular+q,(j+1)*angular+i),profile['outer_materials'][j][i])
        outer_cap=len(vertices); vertices.append(profile['outer_apex'])
        for i in range(angular):
            face(((outer_rows-1)*angular+i,(outer_rows-1)*angular+(i+1)%angular,outer_cap),0)
        inner_start=len(vertices)
        vertices.extend(v for row in profile['inner'] for v in row)
        for j in range(inner_rows-1):
            for i in range(angular):
                q=(i+1)%angular; a=inner_start+j*angular; b=a+angular
                face((a+i,b+i,b+q,a+q),0 if profile['inner'][j+1][0][2]<=profile['cuff']+.065 else 1)
        inner_cap=len(vertices)
        vertices.append(profile['inner_apex'])
        for i in range(angular):
            q=(i+1)%angular; top=inner_start+(inner_rows-1)*angular
            face((top+q,top+i,inner_cap),1)
            face((i,inner_start+i,inner_start+q,q),0)  # White cuff lip, not a black annulus.
        mesh=bpy.data.meshes.new(name); mesh.from_pydata(vertices,[],faces); mesh.update()
        for material in mats:
            mesh.materials.append(material)
        for polygon,material in zip(mesh.polygons,material_ids):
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
        escaped=0; mouth_boundary_points=0
        for witness_index in profile['validation_indices']:
            query=blender(points[witness_index])
            # A witness ON the finite mouth belongs to its boundary. Nudge only
            # this containment query within tolerance, never the geometry/input.
            if abs(query.z-profile['cuff'])<=profile['cuff_boundary_tolerance']:
                query.z=profile['cuff']+profile['cuff_boundary_tolerance']
                mouth_boundary_points+=1
            escaped+=not inside_volume(cavity_bvh,query)
        retopo_results[name]={'angular_samples':angular,'outer_rows':outer_rows,'inner_rows':inner_rows,
            'minimum_radial_wall':profile['minimum_radial_wall'],
            'minimum_support_plane_wall':profile['minimum_support_plane_wall'],
            'cuff_y':profile['cuff'],'cuff_center_blender_xy':profile['cuff_center'],
            'cuff_boundary_tolerance':profile['cuff_boundary_tolerance'],
            'mouth_boundary_query_points':mouth_boundary_points,
            'hand_witnesses':profile['hand_points'],'forearm_witnesses':profile['matched_cuff_count'],
            'input_forearm_witnesses':design['cuff_witness_count'],
            'case_key':args.case_key,'tested_witnesses':len(profile['validation_indices']),
            'foreign_cuff_points_excluded':profile['excluded_foreign_cuff_count'],
            'foreign_cuff_exclusion_reason':'Other body/side case sections remain in input, not in this matched cavity criterion',
            'distal_axial_wall':profile['distal_axial_wall'],
            'cavity_margin_asset_units':profile['cavity_margin_asset_units'],
            'cuff_clearance_asset_units':profile['cuff_clearance_asset_units'],
            'cuff_wall_asset_units':profile['cuff_wall_asset_units'],
            'actual_fist_points_outside_cavity':escaped,'outer_method':profile['outer_method'],
            'nesting':profile['nesting'],'raw_profile_used':False,
            'voxel_used':False,'mesh_boolean_used':False}
        return obj
    original=high
    original.name=original.data.name='reference-glove-observed-contour-donor'
    high=retopo('reference-glove-clean-high',96,65,33)
    game=retopo('reference-glove-game',32,25,9)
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
            for j in range(3):
                phi=2*math.pi*j/3; r=radius+tube*math.cos(phi)
                vertices.append(surface(r*math.cos(theta),.08+r*math.sin(theta),
                                        .006+tube*math.sin(phi)))
        for i in range(16):
            for j in range(3):
                faces.append((i*3+j,((i+1)%16)*3+j,((i+1)%16)*3+(j+1)%3,i*3+(j+1)%3))
        accent(name,vertices,faces,index)
    vertices=[surface(0,.08,.002),surface(0,.08,.006)]; faces=[]
    for offset in (.002,.006):
        vertices.extend(surface(.048*math.cos(2*math.pi*i/12),
                                .08+.048*math.sin(2*math.pi*i/12),offset) for i in range(12))
    for i in range(12):
        j=(i+1)%12
        faces.extend(((0,2+j,2+i),(1,14+i,14+j),(2+i,2+j,14+j,14+i)))
    accent('Cyan glass window',vertices,faces,2)
    # Reallocate the SAME320 accent triangles:96+96+48 lens parts,32 cuff
    # window,48 cuff rim. The broad white strap is the existing shell loft.
    game_profile=profiles['reference-glove-game']
    cuff_y=game_profile['cuff']+.035
    cuff_u=game_profile['cuff_window_center'][1]
    def cuff_surface(u,v,offset):
        hit=projection_bvh.ray_cast(Vector((1.1,cuff_u+u,cuff_y+v)),Vector((-1,0,0)),3)
        if hit[0] is None:
            raise RuntimeError('Cuff window misses white strap')
        return (hit[0].x+offset,cuff_u+u,cuff_y+v)
    outline=[(.032,-.018),(.040,-.010),(.040,.010),(.032,.018),
             (-.032,.018),(-.040,.010),(-.040,-.010),(-.032,-.018)]
    # Closed hardware follows the actual wrist taper instead of becoming a
    # thick axis-aligned wedge. Bound the clipped existing strap triangles,
    # including either triangulation of each quad, not a few surface samples.
    slope=(cuff_surface(0,.022,0)[0]-cuff_surface(0,-.022,0)[0])/.044
    band_lo,band_hi=cuff_y-.025,cuff_y+.025
    band_points=[]
    for face in game.data.polygons:
        vs=[game.data.vertices[i].co for i in face.vertices]
        if min(v.z for v in vs)>band_hi or max(v.z for v in vs)<band_lo: continue
        band_points.extend(v for v in vs if band_lo<=v.z<=band_hi)
        for i,v in enumerate(vs):
            for w in vs[i+1:]:
                for cut in (band_lo,band_hi):
                    if min(v.z,w.z)<cut<max(v.z,w.z):
                        band_points.append(v.lerp(w,(cut-v.z)/(w.z-v.z)))
    cuff_front=max(v.x-slope*(v.z-cuff_y) for v in band_points)+.009
    def cuff_front_point(u,v):
        return (cuff_front+slope*v,cuff_u+u,cuff_y+v)
    vertices=[cuff_surface(0,0,.002),cuff_front_point(0,0)];faces=[]
    vertices.extend(cuff_surface(u,v,.002) for u,v in outline)
    vertices.extend(cuff_front_point(u,v) for u,v in outline)
    for i in range(8):
        q=(i+1)%8
        faces.extend(((0,2+q,2+i),(1,10+i,10+q),(2+i,2+q,10+q,10+i)))
    accent('Cuff cyan window',vertices,faces,2)
    vertices=[];faces=[]
    for i,(u,v) in enumerate(outline):
        a=outline[i-1];b=outline[(i+1)%8]
        nx,ny=b[1]-a[1],a[0]-b[0];length=math.hypot(nx,ny)
        for j in range(3):
            phi=2*math.pi*j/3
            rim_v=v+.002*math.cos(phi)*ny/length
            vertices.append((cuff_front+slope*rim_v+.002+.002*math.sin(phi),
                cuff_u+u+.002*math.cos(phi)*nx/length,cuff_y+rim_v))
    for i in range(8):
        for j in range(3):
            faces.append((i*3+j,((i+1)%8)*3+j,((i+1)%8)*3+(j+1)%3,i*3+(j+1)%3))
    accent('Cuff cyan rim',vertices,faces,3)
    for lod,obj in (('high',high),('game',game)):
        obj.name=obj.data.name='reference-glove-'+args.case_key+'-'+lod+'-shell'
        obj['credit']='Built with DINOv3'
        obj['case_key']=args.case_key
        obj['axes']='glTF +Y distal,+X thumb,+Z dorsal; opening-Y; Hand origin0,0,0; RIGHT NOT premirrored'
    for obj in accents:
        obj.name=obj.data.name=args.case_key+'-'+obj.name
    count = triangle_count(game)+sum(triangle_count(o) for o in accents)
    issues=[]
    if count > 2500:
        issues.append('Complete game glove exceeds2500 triangles: '+str(count))
    bm=bmesh.new(); bm.from_mesh(game.data)
    nonmanifold=sum(not e.is_manifold for e in bm.edges)
    shell_bvh=BVHTree.FromBMesh(bm); bm.free()
    cx,cy=game_profile['cuff_center']
    opening_hit=shell_bvh.ray_cast(Vector((cx,cy,game_profile['cuff']-.15)),Vector((0,0,1)),2)
    open_cuff=opening_hit[0] is not None and opening_hit[0].z > .10
    if nonmanifold or not open_cuff:
        issues.append('Shell topology or fitted open-cuff centerline is NOTYET')
    game_fit=retopo_results['reference-glove-game']
    for name,fit in retopo_results.items():
        if fit['actual_fist_points_outside_cavity'] or min(fit['minimum_radial_wall'],fit['minimum_support_plane_wall']) < .004:
            issues.append(name+': shared Hand plus matched cuff containment or wall clearance is NOTYET')
    game_path=out/('game-'+args.case_key+'.glb')
    high_path=out/('high-'+args.case_key+'.glb')
    export([high,*accents],high_path)
    export([game,*accents],game_path)
    exported, unused_accessor = read_glb(game_path)
    exported_high,unused_high_accessor=read_glb(high_path)
    exported_names = {m['name'] for m in exported.get('materials', [])}
    if exported_names != {'mat/reference-'+s for s in ('shell','padding','glass','glow')} or exported.get('images'):
        issues.append('Actual game GLB violates exact four PBR names / zero-image contract')
    exported_triangles = sum(exported['accessors'][p['indices']]['count']//3
        for mesh in exported['meshes'] for p in mesh['primitives'])
    if exported_triangles != count or exported_triangles > 2500:
        issues.append('Actual game GLB count differs from complete scene budget')
    high_exported_triangles=sum(exported_high['accessors'][p['indices']]['count']//3
        for mesh in exported_high['meshes'] for p in mesh['primitives'])
    if {m['name'] for m in exported_high.get('materials',[])}!=exported_names or exported_high.get('images'):
        issues.append('Actual high GLB violates same four PBR families / zero-image contract')
    if high_exported_triangles!=triangle_count(high)+sum(triangle_count(o) for o in accents):
        issues.append('Actual high GLB count differs from complete scene')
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
    # Reopen BOTH matched-case exports and render their four literal views IN THIS JOB.
    reopened={}
    for lod in ('high','game'):
        before=set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=str(out/(lod+'-'+args.case_key+'.glb')))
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
            filename=lod+'-'+args.case_key+'-'+name+'.png'
            scene.render.filepath=str(out/filename); bpy.ops.render.render(write_still=True)
            rendered_views.append(filename)
        for obj in objects:
            obj.hide_render=True
    report={'stage':'005 Dec9 final product pass2: smooth thumb joins and curved palm; frozen004 cuffs; pending native/app',
        'case_key':args.case_key,'canonical_frame':'LEFT convention; RIGHT factory mirror ONCE, no premirror',
        'game':game_path.name,'high':high_path.name,
        'game_bytes':game_path.stat().st_size,'high_bytes':high_path.stat().st_size,
        'game_binary_buffer_bytes':sum(b['byteLength'] for b in exported.get('buffers',[])),
        'high_binary_buffer_bytes':sum(b['byteLength'] for b in exported_high.get('buffers',[])),
        'matched_cuff_points':game_profile['matched_cuff_count'],
        'foreign_cuff_points_excluded':game_profile['excluded_foreign_cuff_count'],
        'tested_witnesses_per_detail':len(game_profile['validation_indices']),
        'criterion':'ALL2630 immutable bind+posed Hand witnesses plus matched-case cuff sections; foreign cuff sections retained in3577 input, not tested as this case',
        'retained_raw_source':str(args.source),'geometry_route':'authorized organic mitten + fused thumb + cuff',
        'hand_registration_shift_y':0,'axes':'glTF +Y distal,+X thumb,+Z dorsal; opening-Y',
        'grip_point_gltf':[0,0,0],'raw_sculpt_retained_separately':True,
        'cavity_source':str(args.envelope),'cavity_margin_asset_units':.012,'hollow_cuff_center_ray':open_cuff,
        'input_witness_counts':{'bind':design['original_bind_witness_count'],
            'corrected_posed_hand':design['posed_witness_count'],'forearm_sections':design['cuff_witness_count'],
            'total':len(points)},'fixed_cuff_glb_y':game_profile['cuff'],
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
        'credit':'Built with DINOv3','retained_raw_blend_bytes':(out/'retained-raw-compressed.blend').stat().st_size}
    (out/('cleanup-'+args.case_key+'.json')).write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report),flush=True)
    return report


def cleanup_stage(args):
    """ONE released authoring job, four static cuffs, unchanged shared upper hand."""
    import bpy
    assert args.cuff_variants, 'Explicit approved matched-cuff mode required'
    out=args.output.resolve()
    out.mkdir(parents=True,exist_ok=False)
    reports={}
    for case_key in ('body-high-left','body-high-right','body-low-left','body-low-right'):
        args.case_key=case_key
        reports[case_key]=cleanup_case(args)
    # The single editable holds all eight actual meshes, named by case+detail.
    # Reuse the existing GLB importer; no new intermediate geometry pipeline.
    for obj in list(bpy.data.objects):
        if obj.type=='MESH':
            bpy.data.objects.remove(obj,do_unlink=True)
    for case_key,report in reports.items():
        for lod in ('game','high'):
            before=set(bpy.data.objects)
            bpy.ops.import_scene.gltf(filepath=str(out/report[lod]))
            imported=[o for o in bpy.data.objects if o not in before and o.type=='MESH']
            assert imported, 'Editable import empty: '+report[lod]
            for i,obj in enumerate(imported):
                obj.name=obj.data.name=lod+'-'+case_key+'-'+str(i)
                obj['case_key']=case_key;obj['detail']=lod
                obj.hide_render=case_key!='body-high-left' or lod!='game'
                obj.hide_set(obj.hide_render)
                for slot in obj.material_slots:
                    canonical=bpy.data.materials.get(slot.material.name.split('.')[0])
                    if canonical is not None:slot.material=canonical
    for mesh in list(bpy.data.meshes):
        if mesh.users==0:bpy.data.meshes.remove(mesh)
    for material in list(bpy.data.materials):
        if material.users==0:bpy.data.materials.remove(material)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'glove-editable.blend'),compress=True)
    manifest={'stage':'005 final product pass2; frozen004 matched cuffs; actual native/app/art acceptance pending',
        'canonical_frame':'All files LEFT convention; factory mirrors right ONCE',
        'input_witness_count':3577,'shared_upper_hand_witnesses':2630,
        'variants':reports,
        'game_triangles_each':{k:r['game_triangles_including_accents'] for k,r in reports.items()},
        'aggregate_game_triangles':sum(r['game_triangles_including_accents'] for r in reports.values()),
        'aggregate_high_triangles':sum(r['high_triangles_including_accents'] for r in reports.values()),
        'aggregate_game_glb_bytes':sum(r['game_bytes'] for r in reports.values()),
        'aggregate_high_glb_bytes':sum(r['high_bytes'] for r in reports.values()),
        'aggregate_game_binary_buffer_bytes':sum(r['game_binary_buffer_bytes'] for r in reports.values()),
        'aggregate_high_binary_buffer_bytes':sum(r['high_binary_buffer_bytes'] for r in reports.values()),
        'byte_accounting':'Actual file and declared BIN buffer bytes; actual runtime GPU residency not measured here',
        'material_families':['mat/reference-'+n for n in ('shell','padding','glass','glow')],
        'game_file_material_instances':sum(r['material_families'] for r in reports.values()),
        'image_maps':sum(r['image_maps'] for r in reports.values()),
        'rendered_views':[v for r in reports.values() for v in r['rendered_views']],
        'editable_blend_bytes':(out/'glove-editable.blend').stat().st_size,
        'retained_raw_blend_bytes':(out/'retained-raw-compressed.blend').stat().st_size,
        'acceptance_issues':[k+': '+e for k,r in reports.items() for e in r['acceptance_issues']]}
    assert len(manifest['rendered_views'])==32
    (out/'variants.json').write_text(json.dumps(manifest,indent=2)+'\n')
    (out/'cleanup.json').write_text(json.dumps(manifest,indent=2)+'\n')
    print(json.dumps(manifest),flush=True)
    if manifest['acceptance_issues']:
        raise RuntimeError('; '.join(manifest['acceptance_issues']))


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
    cleanup.add_argument('--envelope', type=Path, required=True, help='Final corrected bind+posed Hand and local ForeArm-section fixture')
    cleanup.add_argument('--output', type=Path, required=True, help='Fresh candidate directory')
    cleanup.add_argument('--cuff-variants',action='store_true',required=True,
                         help='Approved four bodyLOD/side cuff variants; no premirror')
    args = parser.parse_args(argv)
    if args.stage == 'measure-fists':
        measure_fists(args.body, args.output, asset_frame=args.asset_frame)
    elif args.stage == 'cleanup':
        cleanup_stage(args)
    else:
        source_stage(args)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else None)
