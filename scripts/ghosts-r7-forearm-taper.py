"""One neutral forearm-only taper from saved011; never reauthor hands or clips.
Pure taper_positions() is standard-library-only. Native execution belongs to the
parent's single admitted Blender call, not to a source check.
"""
import argparse
import importlib.util
import json
import math
from pathlib import Path
import struct
import sys

ROOT = Path(__file__).resolve().parents[1]
MAX_REDUCTION = .12
START = .94
PEAK = 1.14
COLLAR = .020
EXPECTED_COUNTS = {'high': 2686, 'low': 114}


def module(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


def f32(co):
    return struct.unpack('<3f', struct.pack('<3f', *co))


def smooth(t):
    t = max(0., min(1., t))
    return t*t*(3.-2.*t)


def section(positions, triangles, x):
    """Actual neutral surface/plane intersections, not a joint-centered proxy."""
    points = []
    for tri in triangles:
        vertices = [positions[i] for i in tri]
        if x < min(v[0] for v in vertices)-1e-7 or x > max(v[0] for v in vertices)+1e-7:
            continue
        for i, a in enumerate(vertices):
            b = vertices[(i+1) % 3]
            dx = b[0]-a[0]
            if abs(dx) < 1e-12:
                if abs(a[0]-x) < 1e-6:
                    points.extend((a, b))
            else:
                t = (x-a[0])/dx
                if -1e-7 <= t <= 1.+1e-7:
                    points.append(tuple(a[k]+t*(b[k]-a[k]) for k in range(3)))
    points = [v for v in points if 2.30 < v[1] < 2.90 and -.10 < v[2] < .40]
    if not points:
        raise ValueError('Missing actual forearm cross-section')
    bounds = [[min(v[k] for v in points), max(v[k] for v in points)] for k in (1, 2)]
    return {'x': x, 'centerYZ': [(lo+hi)/2 for lo, hi in bounds],
            'boundsYZ': bounds, 'diametersYZ': [hi-lo for lo, hi in bounds]}


def taper_positions(positions, anchors, triangles):
    """Return (Float32 positions, report); X and all non-mask rows stay exact.

    Hand/cuff protection is geometric: ALL rows at or beyond cut-.020 are
    immutable, including every authored hand row, not only morph support.
    """
    output = list(positions)
    report = {'indices': [], 'sides': {}, 'maximumRadialReduction': MAX_REDUCTION,
              'startAbsX': START, 'peakAbsX': PEAK, 'fixedBodyCollar': COLLAR}
    for side, sign in (('Left', 1), ('Right', -1)):
        cut = abs(anchors[side][0])
        end = cut-COLLAR
        if not START < PEAK < end:
            raise ValueError('Unexpected011 wrist anchor')
        stations = [.96, 1.08, 1.20, cut]
        profile = [section(positions, triangles, sign*x) for x in stations]
        ids = [i for i, v in enumerate(positions)
               if START < sign*v[0] < end and 2.30 < v[1] < 2.90 and -.10 < v[2] < .40]
        maximum_offset = 0.
        for i in ids:
            co = positions[i]
            x = sign*co[0]
            amount = MAX_REDUCTION*(smooth((x-START)/(PEAK-START)) if x <= PEAK
                                    else 1.-smooth((x-PEAK)/(end-PEAK)))
            segment = next((j for j in range(3) if x <= stations[j+1]), 2)
            t = max(0., min(1., (x-stations[segment])/(stations[segment+1]-stations[segment])))
            center = tuple((1-t)*profile[segment]['centerYZ'][k]+t*profile[segment+1]['centerYZ'][k]
                           for k in range(2))
            out = f32((co[0], *(center[k]+(co[k+1]-center[k])*(1.-amount) for k in range(2))))
            if not all(math.isfinite(v) for v in out):
                raise ValueError('Nonfinite taper')
            output[i] = out
            maximum_offset = max(maximum_offset, math.dist(co, out))
        measurements = [.96, 1.08, 1.14, 1.20, 1.24, cut-.010, cut, cut+.018, cut+.050]
        report['sides'][side] = {'indices': ids, 'count': len(ids), 'meshCenterProfile': profile,
            'maximumOffset': maximum_offset,
            'before': [section(positions, triangles, sign*x) for x in measurements],
            'after': [section(output, triangles, sign*x) for x in measurements]}
        report['indices'].extend(ids)
    report['indices'].sort()
    report['count'] = len(report['indices'])
    if len(set(report['indices'])) != report['count']:
        raise ValueError('Taper masks overlap')
    return output, report


def accessor_bytes(doc, chunks, index):
    """Raw accessor component bytes; remove only buffer-view interleaving."""
    acc = doc['accessors'][index]
    view = doc['bufferViews'][acc['bufferView']]
    components = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[acc['type']]
    width = components*{5121: 1, 5123: 2, 5125: 4, 5126: 4}[acc['componentType']]
    start = view.get('byteOffset', 0)+acc.get('byteOffset', 0)
    stride = view.get('byteStride', width)
    binary = next(data for kind, data in chunks if kind == b'BIN\x00')
    return b''.join(binary[start+i*stride:start+i*stride+width] for i in range(acc['count']))


def check_export(old_path, new_path, lib, anchors):
    old, oc = lib._read_glb(old_path)
    new, nc = lib._read_glb(new_path)
    op = old['meshes'][0]['primitives'][0]
    np = new['meshes'][0]['primitives'][0]
    before = lib._accessor(old, oc, op['attributes']['POSITION'])
    after = lib._accessor(new, nc, np['attributes']['POSITION'])
    indices = [r[0] for r in lib._accessor(old, oc, op['indices'])]
    predicted, scope = taper_positions(before, anchors, [indices[i:i+3] for i in range(0, len(indices), 3)])
    if after != predicted:
        raise ValueError('Actual exported base differs from pure Float32 taper prediction')
    for name in ('JOINTS_0', 'WEIGHTS_0'):
        if accessor_bytes(old, oc, op['attributes'][name]) != accessor_bytes(new, nc, np['attributes'][name]):
            raise ValueError(name+' changed')
    if accessor_bytes(old, oc, op['indices']) != accessor_bytes(new, nc, np['indices']):
        raise ValueError('Actual topology changed')
    for i in range(2):
        if accessor_bytes(old, oc, op['targets'][i]['POSITION']) != accessor_bytes(new, nc, np['targets'][i]['POSITION']):
            raise ValueError('Entire011 POSITION morph buffer changed')
    if old['nodes'] != new['nodes'] or old['skins'] != new['skins']:
        raise ValueError('Nodes/skin/rest structure changed')
    for os, ns in zip(old['skins'], new['skins']):
        if accessor_bytes(old, oc, os['inverseBindMatrices']) != accessor_bytes(new, nc, ns['inverseBindMatrices']):
            raise ValueError('Inverse binds changed')
    if len(old['animations']) != 2 or len(new['animations']) != 2:
        raise ValueError('Expected TWO unchanged clips')
    if old['animations'] != new['animations']:
        raise ValueError('Entire clip JSON changed, including calibrated rootTranslation')
    for oa, na in zip(old['animations'], new['animations']):
        if oa['name'] != na['name'] or oa['channels'] != na['channels'] or len(oa['channels']) != 31:
            raise ValueError('Clip channel structure changed')
        if len(oa['samplers']) != len(na['samplers']):
            raise ValueError('Clip sampler count changed')
        for os, ns in zip(oa['samplers'], na['samplers']):
            if os.get('interpolation', 'LINEAR') != ns.get('interpolation', 'LINEAR'):
                raise ValueError('Clip interpolation changed')
            for field in ('input', 'output'):
                if accessor_bytes(old, oc, os[field]) != accessor_bytes(new, nc, ns[field]):
                    raise ValueError('Clip sampler bytes changed')
    normal_changes = {}
    for label, oi, ni in [('base', op['attributes']['NORMAL'], np['attributes']['NORMAL'])]+[
            (name, op['targets'][i]['NORMAL'], np['targets'][i]['NORMAL']) for i, name in enumerate(('grip', 'fist'))]:
        ov = lib._accessor(old, oc, oi); nv = lib._accessor(new, nc, ni)
        normal_changes[label] = sum(struct.pack('<3f', *a) != struct.pack('<3f', *b) for a, b in zip(ov, nv))
    return {'exportedMask': scope, 'allOtherBasePositionExact011': True,
            'entirePositionMorphBuffersRawExact011': True, 'indicesJointsWeightsIBMsExact011': True,
            'twoClipsAll31ChannelsSamplerBytesExact011': True, 'normalChangedRows': normal_changes}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path, required=True)
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else None)
    if args.input.suffix != '.blend' or not args.input.is_file() or args.out.exists():
        parser.error('Saved011 blend and fresh output directory required')
    metadata = json.loads(args.input.with_name('build.json').read_text())
    for lod in ('high', 'low'):
        if not args.input.with_name(lod+'.glb').is_file():
            parser.error('Read-only original011 high/low.glb must be adjacent to input')
    import bpy
    from mathutils import Vector, Matrix
    adapter = module(ROOT/'scripts/ghosts-r7-trellis-pose-export.py', 'taper_adapter')
    existing = module(ROOT/'scripts/ghosts-r7-reference-blender.py', 'taper_reference')
    lib = existing.rig_module()
    lib.root_translation = lambda mode: metadata['root_translation'][mode]
    bpy.ops.wm.open_mainfile(filepath=str(args.input))
    rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    meshes = {n: bpy.data.objects['TRELLIS '+n] for n in ('high', 'low')}
    contract = adapter.actual_contract(rig, lib)
    original = {n: adapter.body_state(o) for n, o in meshes.items()}
    shapes = {n: {k.name: [tuple(v.co) for v in k.data] for k in o.data.shape_keys.key_blocks}
              for n, o in meshes.items()}
    tracks = list(rig.animation_data.nla_tracks)
    if len(tracks) != 2 or {t.name for t in tracks} != {'Flow', 'Boxing'}:
        raise ValueError('Expected saved011 TWO NLA tracks')
    saved = {}
    for mode in ('Flow', 'Boxing'):
        track = next(t for t in tracks if t.name == mode)
        for t in tracks:
            t.mute = True
        rig.animation_data.action = track.strips[0].action
        bpy.context.scene.frame_set(1)
        bpy.context.view_layer.update()
        saved[mode] = {p.name: tuple(p.rotation_quaternion) for p in rig.pose.bones}
    rig.animation_data.action = None
    report = {'input': str(args.input), 'baseline': 'frozen011', 'pass': 'equipment-taper-001',
              'root_translation': metadata['root_translation'], 'staticHandMorphs': metadata['staticHandMorphs'],
              'images': [], 'taper': {}, 'preservation': {}, 'equipment': 'NOT Blender stand-ins; parent renderer lane',
              'visualAcceptance': 'PENDING actual review; no score or hidden-contact claim'}
    for name, obj in meshes.items():
        keys = obj.data.shape_keys.key_blocks
        if set(shapes[name]) != {'Basis', 'grip', 'fist'}:
            raise ValueError('Unexpected saved011 shape keys')
        obj.data.calc_loop_triangles()
        triangles = [tuple(t.vertices) for t in obj.data.loop_triangles]
        base = [tuple(v.co) for v in obj.data.vertices]
        anchors = metadata['staticHandMorphs'][name]['anchors']
        if base != shapes[name]['Basis']:
            raise ValueError('Saved mesh differs from neutral Basis')
        output, facts = taper_positions(base, anchors, triangles)
        if facts['count'] != EXPECTED_COUNTS[name]:
            raise ValueError('Unexpected actual011 native taper mask count')
        for i in facts['indices']:
            if any(shapes[name][k][i] != base[i] for k in ('grip', 'fist')):
                raise ValueError('Taper mask intersects nonzero hand morph')
            obj.data.vertices[i].co = output[i]
            for key in keys:
                key.data[i].co = output[i]
        obj.data.update()
        report['taper'][name] = facts
        now = adapter.body_state(obj)
        if now[0] != tuple(output) or now[1:] != original[name][1:]:
            raise ValueError('Native base/topology/weights/materials escaped taper')
        mask = set(facts['indices'])
        for key in keys:
            for i, point in enumerate(key.data):
                expected = output[i] if i in mask else shapes[name][key.name][i]
                if tuple(point.co) != expected:
                    raise ValueError('Key offset differs from Basis or escaped mask')
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'; scene.cycles.samples = 32
    scene.cycles.use_denoising = False; scene.render.threads_mode = 'FIXED'; scene.render.threads = 4
    scene.render.resolution_x = scene.render.resolution_y = 768; scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'; scene.render.film_transparent = False; scene.use_nodes = False
    scene.view_settings.view_transform = 'Standard'; scene.view_settings.exposure = -2.
    scene.world = scene.world or bpy.data.worlds.new('Hands loop world'); scene.world.color = (.18, .18, .18)
    material = bpy.data.materials.new('Taper inspection plain neutral gray')
    material.diffuse_color = (.42, .42, .42, 1); material.use_nodes = True
    bsdf = material.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (.42, .42, .42, 1); bsdf.inputs['Roughness'].default_value = .8
    materials = {n: list(o.data.materials) for n, o in meshes.items()}
    for obj in meshes.values():
        obj.data.materials.clear(); obj.data.materials.append(material)
    review = adapter.review_function({'bpy': bpy, 'Vector': Vector, 'Matrix': Matrix})
    args.out.mkdir(parents=True, exist_ok=False)
    for mode in ('Neutral', 'Flow', 'Boxing'):
        rig.location = (0, 0, 0)
        lib.reset_pose(rig)
        if mode != 'Neutral':
            for bone, q in saved[mode].items():
                rig.pose.bones[bone].rotation_quaternion = q
        values = {'Neutral': (0., 0.), 'Flow': (1., 0.), 'Boxing': (0., 1.)}[mode]
        for obj in meshes.values():
            for key, value in zip(('grip', 'fist'), values):
                obj.data.shape_keys.key_blocks[key].value = value
        rig.location = metadata['root_translation'][mode]
        bpy.context.view_layer.update()
        report['images'] += review(meshes, args.out, mode)
    rig.location = (0, 0, 0)
    lib.reset_pose(rig)
    for name, obj in meshes.items():
        for key in obj.data.shape_keys.key_blocks:
            key.value = 0.
        obj.data.materials.clear()
        for mat in materials[name]:
            obj.data.materials.append(mat)
    bpy.context.view_layer.update()
    if contract != adapter.actual_contract(rig, lib):
        raise ValueError('Rig/rest contract changed')
    for name, obj in meshes.items():
        adapter.export_morphed(obj, rig, args.out/(name+'.glb'), lib)
        report['preservation'][name] = check_export(args.input.with_name(name+'.glb'), args.out/(name+'.glb'),
                                                    lib, metadata['staticHandMorphs'][name]['anchors'])
    report['export_validation'] = lib.validate_pair(args.out/'high.glb', args.out/'low.glb')
    (args.out/'rig-contract.json').write_text(json.dumps(contract, indent=2)+'\n')
    meshes['high'].hide_render = False; meshes['low'].hide_render = True
    bpy.ops.wm.save_as_mainfile(filepath=str(args.out/'character.blend'))
    (args.out/'build.json').write_text(json.dumps(report, indent=2)+'\n')
    print('FOREARM_TAPER_RESULT '+json.dumps({'images': len(report['images']), 'preservation': report['preservation']}), flush=True)


if __name__ == '__main__':
    main()
