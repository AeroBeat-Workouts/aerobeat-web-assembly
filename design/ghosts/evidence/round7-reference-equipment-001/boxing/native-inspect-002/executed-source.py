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
    args = parser.parse_args(argv)
    if args.stage == 'measure-fists':
        measure_fists(args.body, args.output, asset_frame=args.asset_frame)
    else:
        source_stage(args)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else None)
