"""Reconstruct equipment002 neutral forearm sections; preserve hand seams and rig.
Reuses the existing Blender exporter, four-view renderer and raw preservation checks.
No pose authoring, reskinning, topology replacement or bell-mask contraction.
"""
import argparse
import bisect
import importlib.util
import json
import math
from pathlib import Path
import struct
import sys

ROOT = Path(__file__).resolve().parents[1]
START = .94  # Existing proximal forearm crest; elbow/upper-arm side stays exact.


def module(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


old = module(ROOT/'scripts/ghosts-r7-forearm-taper.py', 'remodel_existing_utilities')
f32 = old.f32
smooth = old.smooth
section = old.section
accessor_bytes = old.accessor_bytes


def interpolate(profile, x, key):
    j = max(0, min(len(profile)-2, bisect.bisect_right([s['x'] for s in profile], x)-1))
    a, b = profile[j:j+2]
    t = max(0., min(1., (x-a['x'])/(b['x']-a['x'])))
    return [(1-t)*v+t*w for v, w in zip(a[key], b[key])]


def ring_radial(positions, sign, cut, center, radius):
    rows = [v for v in positions if abs(sign*v[0]-cut)<1e-5
            and 2.3<v[1]<2.9 and -.1<v[2]<.4]
    samples = sorted((math.atan2((v[2]-center[1])/radius[1], (v[1]-center[0])/radius[0]),
                     math.hypot((v[1]-center[0])/radius[0], (v[2]-center[1])/radius[1])) for v in rows)
    if len(samples)<8:
        raise ValueError('Actual immutable hand seam not found')
    extended = [(samples[-1][0]-2*math.pi, samples[-1][1])]+samples+[(samples[0][0]+2*math.pi, samples[0][1])]
    def radial(theta):
        j = max(0, min(len(extended)-2, bisect.bisect_right([a for a, _ in extended], theta)-1))
        a, b = extended[j:j+2]
        t = (theta-a[0])/max(1e-12, b[0]-a[0])
        return (1-t)*a[1]+t*b[1]
    return radial, len(rows)


def hermite(a, b, ma, mb, t, length):
    return (2*t**3-3*t*t+1)*a+(t**3-2*t*t+t)*length*ma+(-2*t**3+3*t*t)*b+(t**3-t*t)*length*mb


def reconstruct(positions, anchors, triangles):
    output = list(positions)
    report = {'indices': [], 'sides': {}, 'startAbsX': START,
              'method': 'New smooth oval envelope and cubic center trajectory; fixed actual hand seam; no collar freeze'}
    for side, sign in (('Left', 1), ('Right', -1)):
        cut = abs(anchors[side][0]); length = cut-START
        stations = [START+length*i/40 for i in range(41)]
        source = [section(positions, triangles, sign*x) for x in stations]
        # The section helper reports signed X. Store outward X for interpolation.
        for s, x in zip(source, stations):
            s['x'] = x
        first, last = source[0], source[-1]
        radii0 = [v/2 for v in first['diametersYZ']]
        radii1 = [v/2 for v in last['diametersYZ']]
        seam_radial, seam_count = ring_radial(positions, sign, cut, last['centerYZ'], radii1)
        proximal = section(positions, triangles, sign*(START-.01))
        distal = section(positions, triangles, sign*(cut+.01))
        slopes0 = [max(-.5, min(.5, (a-b)/.01)) for a, b in zip(first['centerYZ'], proximal['centerYZ'])]
        slopes1 = [max(-.5, min(.5, (a-b)/.01)) for a, b in zip(distal['centerYZ'], last['centerYZ'])]
        # Constrain center tangents to their endpoint secant: the old scan's
        # local slope must not create a new bowed centerline or distal waist.
        for k, (a, b) in enumerate(zip(first['centerYZ'], last['centerYZ'])):
            secant = (b-a)/length
            for slopes in (slopes0, slopes1):
                slopes[k] = math.copysign(min(abs(slopes[k]), 3*abs(secant)), secant) if slopes[k]*secant>0 else 0.
        ids = [i for i, v in enumerate(positions)
               if START < sign*v[0] < cut-1e-5 and 2.3<v[1]<2.9 and -.1<v[2]<.4]
        for i in ids:
            co = positions[i]; x = sign*co[0]; t = (x-START)/length
            src_center = interpolate(source, x, 'centerYZ')
            src_radius = [v/2 for v in interpolate(source, x, 'diametersYZ')]
            u, v = [(co[k+1]-src_center[k])/src_radius[k] for k in range(2)]
            theta = math.atan2(v, u)
            # Discard scan bumps in the interior, retaining proximal and exact seam
            # angular character only at the joins. This is a newly authored surface.
            proximal_mix = 1-smooth((x-START)/.035)
            seam_mix = smooth((x-(cut-.045))/.045)
            radial = (math.hypot(u, v) if len(positions)<6000 else
                      1+proximal_mix*(math.hypot(u, v)-1)+seam_mix*(seam_radial(theta)-1))
            radius = [(1-smooth(t))*a+smooth(t)*b for a, b in zip(radii0, radii1)]
            center = [hermite(a, b, ma, mb, t, length) for a, b, ma, mb in
                      zip(first['centerYZ'], last['centerYZ'], slopes0, slopes1)]
            # Avoid an abrupt proximal center offset while joining the original mesh.
            center = [(1-proximal_mix)*a+proximal_mix*b for a, b in zip(center, src_center)]
            output[i] = f32((co[0], center[0]+radius[0]*math.cos(theta)*radial,
                            center[1]+radius[1]*math.sin(theta)*radial))
        samples = sorted(set([START-.01, START]+[START+length*i/18 for i in range(1,19)]+[cut-.01, cut, cut+.01]))
        report['sides'][side] = {'indices': ids, 'count': len(ids), 'handBoundaryAbsX': cut,
            'immutableBoundaryVertices': seam_count, 'startRadiiYZ': radii0, 'endRadiiYZ': radii1,
            'centerEndpointSlopesYZ': [slopes0, slopes1],
            'maximumOffset': max(math.dist(positions[i], output[i]) for i in ids),
            'before': [section(positions, triangles, sign*x) for x in samples],
            'after': [section(output, triangles, sign*x) for x in samples]}
        report['indices'].extend(ids)
    report['indices'].sort(); report['count'] = len(report['indices'])
    if len(set(report['indices'])) != report['count']:
        raise ValueError('Overlapping forearm masks')
    return output, report


def check_export(before, after, lib, anchors):
    # Reuse the existing complete raw-stream/clip checker with this reconstruction,
    # not its former bell taper prediction. No old source is modified.
    previous = old.taper_positions
    old.taper_positions = reconstruct
    try:
        result = old.check_export(before, after, lib, anchors)
    finally:
        old.taper_positions = previous
    return {k.replace('011', '002'): v for k, v in result.items()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path, required=True)
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else None)
    if not args.input.is_file() or args.out.exists():
        parser.error('Read-only002 blend and fresh output directory required')
    metadata = json.loads(args.input.with_name('build.json').read_text())
    import bpy
    from mathutils import Vector, Matrix
    adapter = module(ROOT/'scripts/ghosts-r7-trellis-pose-export.py', 'remodel_adapter')
    existing = module(ROOT/'scripts/ghosts-r7-reference-blender.py', 'remodel_reference')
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
        raise ValueError('Expected TWO saved002 NLA tracks')
    saved = {}
    for mode in ('Flow', 'Boxing'):
        track = next(t for t in tracks if t.name == mode)
        for t in tracks: t.mute = True
        rig.animation_data.action = track.strips[0].action
        bpy.context.scene.frame_set(1); bpy.context.view_layer.update()
        saved[mode] = {p.name: tuple(p.rotation_quaternion) for p in rig.pose.bones}
    rig.animation_data.action = None
    report = {'input': str(args.input), 'baseline': 'equipment-taper002', 'pass': 'remodel-fit-001',
              'root_translation': metadata['root_translation'], 'staticHandMorphs': metadata['staticHandMorphs'],
              'images': [], 'reconstruction': {}, 'preservation': {},
              'visualAcceptance': 'PENDING actual review; no score or hidden-contact claim'}
    for name, obj in meshes.items():
        keys = obj.data.shape_keys.key_blocks
        if set(shapes[name]) != {'Basis', 'grip', 'fist'}: raise ValueError('Unexpected shape keys')
        obj.data.calc_loop_triangles()
        triangles = [tuple(t.vertices) for t in obj.data.loop_triangles]
        base = [tuple(v.co) for v in obj.data.vertices]
        if base != shapes[name]['Basis']: raise ValueError('Mesh differs from neutral Basis')
        output, facts = reconstruct(base, metadata['staticHandMorphs'][name]['anchors'], triangles)
        for i in facts['indices']:
            if any(shapes[name][k][i] != base[i] for k in ('grip', 'fist')):
                raise ValueError('Forearm mask touches hand morph')
            obj.data.vertices[i].co = output[i]
            for key in keys: key.data[i].co = output[i]
        obj.data.update(); report['reconstruction'][name] = facts
        now = adapter.body_state(obj)
        if now[0] != tuple(output) or now[1:] != original[name][1:]:
            raise ValueError('Topology/weights/materials changed')
        mask = set(facts['indices'])
        for key in keys:
            for i, point in enumerate(key.data):
                if tuple(point.co) != (output[i] if i in mask else shapes[name][key.name][i]):
                    raise ValueError('Shape escaped approved scope')
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'; scene.cycles.samples = 32
    scene.cycles.use_denoising = False; scene.render.threads_mode = 'FIXED'; scene.render.threads = 4
    scene.render.resolution_x = scene.render.resolution_y = 768; scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'; scene.render.film_transparent = False; scene.use_nodes = False
    scene.view_settings.view_transform = 'Standard'; scene.view_settings.exposure = -2.
    scene.world = scene.world or bpy.data.worlds.new('Remodel world'); scene.world.color = (.18, .18, .18)
    material = bpy.data.materials.new('Remodel inspection plain neutral gray')
    material.diffuse_color = (.42, .42, .42, 1); material.use_nodes = True
    bsdf = material.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (.42, .42, .42, 1); bsdf.inputs['Roughness'].default_value = .8
    materials = {n: list(o.data.materials) for n, o in meshes.items()}
    for obj in meshes.values(): obj.data.materials.clear(); obj.data.materials.append(material)
    review = adapter.review_function({'bpy': bpy, 'Vector': Vector, 'Matrix': Matrix})
    args.out.mkdir(parents=True, exist_ok=False)
    for mode in ('Neutral', 'Flow', 'Boxing'):
        rig.location = (0, 0, 0); lib.reset_pose(rig)
        if mode != 'Neutral':
            for bone, q in saved[mode].items(): rig.pose.bones[bone].rotation_quaternion = q
        values = {'Neutral': (0., 0.), 'Flow': (1., 0.), 'Boxing': (0., 1.)}[mode]
        for obj in meshes.values():
            for key, value in zip(('grip', 'fist'), values): obj.data.shape_keys.key_blocks[key].value = value
        rig.location = metadata['root_translation'][mode]; bpy.context.view_layer.update()
        report['images'] += review(meshes, args.out, mode)
    rig.location = (0, 0, 0); lib.reset_pose(rig)
    for name, obj in meshes.items():
        for key in obj.data.shape_keys.key_blocks: key.value = 0.
        obj.data.materials.clear()
        for mat in materials[name]: obj.data.materials.append(mat)
    bpy.context.view_layer.update()
    if contract != adapter.actual_contract(rig, lib): raise ValueError('Rest rig changed')
    for name, obj in meshes.items():
        adapter.export_morphed(obj, rig, args.out/(name+'.glb'), lib)
        report['preservation'][name] = check_export(args.input.with_name(name+'.glb'), args.out/(name+'.glb'),
                                                    lib, metadata['staticHandMorphs'][name]['anchors'])
    report['export_validation'] = lib.validate_pair(args.out/'high.glb', args.out/'low.glb')
    (args.out/'rig-contract.json').write_text(json.dumps(contract, indent=2)+'\n')
    meshes['high'].hide_render = False; meshes['low'].hide_render = True
    bpy.ops.wm.save_as_mainfile(filepath=str(args.out/'character.blend'))
    (args.out/'build.json').write_text(json.dumps(report, indent=2)+'\n')
    print('FOREARM_REMODEL_RESULT '+json.dumps({'images': len(report['images']), 'preservation': report['preservation']}), flush=True)


if __name__ == '__main__':
    main()
