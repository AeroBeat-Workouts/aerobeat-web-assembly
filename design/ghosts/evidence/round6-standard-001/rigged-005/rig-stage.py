"""R6 standard31 rig stage. Import with importlib; importing does not touch Blender.

Parent integration (Blender Python):
    rig, guide = build_armature(guide_path=out / 'rest-guide.json')
    # guide is available now, before a mesh exists.
    skin_mesh(high, rig); skin_mesh(low, rig)
    author_static_clips(rig)
    export_glb(high, rig, out / 'high.glb')
    export_glb(low, rig, out / 'low.glb', low=True)
    validate_pair(out / 'high.glb', out / 'low.glb')

Inputs: already-remeshed neutral +Y-up/-Z-front mesh, source shifted +Y .220525,
floor Y=0. Mesh/rig objects must have identity transforms. No mesh edits or
pose-dependent translations/scales occur here. Static poses are authored art,
NOT recorded motion. Parent owns Blender execution and all visual approval.
"""
import json
import math
import struct
from pathlib import Path


# Each row: actual export name, parent name, head, tail. No hidden bones.
# Layout revision2: real serial ForeArmTwist pronates the distal shaft.
# Separate Elbow siblings preserve the elbow rim. Parent owns final rest weights.
def bone_spec():
    rows = [
        ('Root', None, (0, 0, 0), (0, .15, 0)),
        ('Hips', 'Root', (0, 1.58, 0), (0, 1.90, 0)),
        ('Spine', 'Hips', (0, 1.90, 0), (0, 2.18, 0)),
        ('Spine1', 'Spine', (0, 2.18, 0), (0, 2.52, 0)),
        ('Spine2', 'Spine1', (0, 2.52, 0), (0, 2.78, 0)),
        ('Neck', 'Spine2', (0, 2.78, 0), (0, 2.92, 0)),
        ('Head', 'Neck', (0, 3.00, 0), (0, 3.34, 0)),
    ]
    for side, s in [('Left', 1), ('Right', -1)]:
        p = lambda x, y=2.62, z=0: (s*x, y, z)
        rows += [
            (side+'Shoulder', 'Spine2', p(.10, 2.52), p(.34)),
            (side+'Arm', side+'Shoulder', p(.34), p(.61)),
            (side+'ArmTwist', side+'Arm', p(.61), p(.88)),
            (side+'ForeArm', side+'ArmTwist', p(.88), p(1.15)),
            (side+'ForeArmTwist', side+'ForeArm', p(1.15), p(1.42)),
            (side+'Wrist', side+'ForeArmTwist', p(1.42), p(1.50)),
            (side+'Hand', side+'Wrist', p(1.50), p(1.68)),
        ]
    for side, s in [('Left', 1), ('Right', -1)]:
        rows += [
            (side+'UpLeg', 'Hips', (s*.20, 1.58, 0), (s*.20, .94, 0)),
            (side+'Leg', side+'UpLeg', (s*.20, .94, 0), (s*.20, .22, 0)),
            (side+'Foot', side+'Leg', (s*.20, .22, 0), (s*.20, .10, -.24)),
            (side+'ToeBase', side+'Foot', (s*.20, .10, -.24), (s*.20, .10, -.40)),
        ]
    # Append helpers after the unchanged core29 name order; parents exist first.
    for side, s in [('Left', 1), ('Right', -1)]:
        rows.append((side+'Elbow', side+'ArmTwist',
                     (s*.88, 2.62, 0), (s*1.15, 2.62, 0)))
    assert len(rows) == 31 and len(rows) <= 32
    return rows


BONE_NAMES = tuple(row[0] for row in bone_spec())


def _activate(obj):
    import bpy
    if bpy.context.object and bpy.context.object.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def _identity(obj):
    from mathutils import Matrix
    if max(abs(obj.matrix_world[r][c] - Matrix.Identity(4)[r][c])
           for r in range(4) for c in range(4)) > 1e-6:
        raise ValueError(f'{obj.name}: identity world transform required')


def _flat(matrix):
    """glTF column-major, not Blender row-major."""
    return [float(matrix[r][c]) for c in range(4) for r in range(4)]


def build_armature(name='R6Rig', guide_path=None):
    """Create actual hierarchy; return (object, JSON-ready actual rest guide).

    guide restWorld/restLocal/inverseBind are COLUMN-MAJOR +Y-up matrices.
    restLocalRotation is glTF xyzw. Exported GLB is final quaternion authority.
    Non-connected children retain exact published joint-head locations.
    """
    import bpy
    from mathutils import Vector
    if bpy.data.objects.get(name):
        raise ValueError(f'Object {name!r} already exists; reuse the returned rig')
    data = bpy.data.armatures.new(name)
    rig = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(rig)
    _activate(rig)
    bpy.ops.object.mode_set(mode='EDIT')
    for name_, parent, head, tail in bone_spec():
        b = data.edit_bones.new(name_)
        b.head, b.tail = head, tail
        # Consistent front-facing roll; arm axes are not guessed at pose time.
        b.align_roll(Vector((0, 0, 1)))
        if parent:
            b.parent = data.edit_bones[parent]
        b.use_connect = False
        b.use_deform = True  # Root retained in standard skin, though unweighted.
    bpy.ops.object.mode_set(mode='OBJECT')
    data.pose_position = 'POSE'
    rig.show_in_front = True
    guide = {'schema': 'aerobeat-r6-full29-v1', 'up': '+Y', 'front': '-Z',
             'layoutRevision': 2, 'jointCount': len(BONE_NAMES),
             'floorY': 0, 'matrixLayout': 'column-major', 'jointOrder': list(BONE_NAMES),
             'objectMatrix': _flat(rig.matrix_world), 'bones': []}
    for b in data.bones:
        local = b.parent.matrix_local.inverted() @ b.matrix_local if b.parent else b.matrix_local
        t, q, scale = local.decompose()
        guide['bones'].append({'name': b.name, 'parent': b.parent.name if b.parent else None,
            'head': list(b.head_local), 'tail': list(b.tail_local),
            'restWorld': _flat(b.matrix_local), 'restLocal': _flat(local),
            'inverseBind': _flat(b.matrix_local.inverted()),
            'restLocalTranslation': list(t), 'restLocalRotation': [q.x, q.y, q.z, q.w],
            'restLocalScale': list(scale)})
        rig.pose.bones[b.name].rotation_mode = 'QUATERNION'
    if guide_path is not None:
        Path(guide_path).write_text(json.dumps(guide, indent=2)+'\n')
    return rig, guide


def _smooth(t):
    t = max(0., min(1., t))
    return t*t*(3-2*t)


def _segment_distance(p, a, b):
    d = b-a
    t = max(0., min(1., (p-a).dot(d)/d.length_squared))
    return (p-(a+t*d)).length


def skin_mesh(mesh, rig, auto_heat=True):
    """Heat weights, explicit serial-twist partition, normalize/prune to max4.

    Heat failure is reported and uses deterministic inverse-distance weights on
    anatomical segments (not rigid boxes). Old16 groups are always removed.
    Twist assignment uses neutral arm-axis position, never deformed coordinates.
    Parent must apply final Elbow-ring and ForeArm-to-ForeArmTwist shaft weight
    fields afterward; this heat/partition pass is only the initial distribution.
    Returns actual topology/weight summary, including heat outcome.
    """
    import bpy
    _identity(mesh)
    _identity(rig)
    if mesh.type != 'MESH':
        raise ValueError('skin_mesh requires a mesh object')
    _activate(mesh)
    for modifier in list(mesh.modifiers):
        if modifier.type == 'ARMATURE':
            mesh.modifiers.remove(modifier)
    mesh.vertex_groups.clear()
    heat_error = None
    heat_ok = False
    if auto_heat:
        mesh.select_set(True)
        rig.select_set(True)
        bpy.context.view_layer.objects.active = rig
        try:
            bpy.ops.object.parent_set(type='ARMATURE_AUTO')
            heat_ok = all(sum(g.weight for g in v.groups) > 1e-8 for v in mesh.data.vertices)
            if not heat_ok:
                heat_error = 'Heat produced unweighted vertices; spatial fallback used for those vertices'
        except RuntimeError as exc:
            heat_error = str(exc)
    mesh.parent = rig
    mesh.matrix_parent_inverse.identity()
    if not any(m.type == 'ARMATURE' and m.object == rig for m in mesh.modifiers):
        modifier = mesh.modifiers.new('R6Skin', 'ARMATURE')
        modifier.object = rig
    # LBS is the shipping runtime behavior; do not preview dual-quaternion skin.
    for m in mesh.modifiers:
        if m.type == 'ARMATURE':
            m.use_deform_preserve_volume = False
    for name in BONE_NAMES:
        if mesh.vertex_groups.get(name) is None:
            mesh.vertex_groups.new(name=name)
    by_index = {g.index: g.name for g in mesh.vertex_groups}
    from mathutils import Vector
    # Anatomical segments combine serial halves BEFORE fallback weighting.
    segments = [(n, Vector(a), Vector(b)) for n, _, a, b in bone_spec()
                if n not in ('Root',) and not n.endswith(('ArmTwist', 'ForeArmTwist'))]
    for i, (n, a, b) in enumerate(segments):
        if n.endswith('Arm') and not n.endswith('ForeArm'):
            b = Vector((math.copysign(.88, a.x), 2.62, 0))
        elif n.endswith('ForeArm'):
            b = Vector((math.copysign(1.42, a.x), 2.62, 0))
        segments[i] = n, a, b
    for v in mesh.data.vertices:
        weights = {by_index[g.group]: g.weight for g in v.groups
                   if by_index[g.group] in BONE_NAMES and g.weight > 1e-9}
        weights.pop('Root', None)
        if not weights:
            nearest = sorted((_segment_distance(v.co, a, b), n) for n, a, b in segments)[:4]
            weights = {n: 1/max(.025, d)**4 for d, n in nearest}
        for side, s in [('Left', 1), ('Right', -1)]:
            x = s*v.co.x
            for base, twist, begin, end in [('Arm', 'ArmTwist', .34, .88),
                                          ('ForeArm', 'ForeArmTwist', .88, 1.42)]:
                a, b = side+base, side+twist
                total = weights.pop(a, 0)+weights.pop(b, 0)
                if total:
                    t = _smooth((x-begin)/(end-begin))
                    weights[a], weights[b] = total*(1-t), total*t
        kept = sorted(((w, n) for n, w in weights.items() if w > 1e-8), reverse=True)[:4]
        total = sum(w for w, _ in kept)
        if not total:
            raise ValueError(f'No weights for vertex {v.index}')
        for group in mesh.vertex_groups:
            group.remove([v.index])
        for w, n in kept:
            mesh.vertex_groups[n].add([v.index], w/total, 'REPLACE')
    summary = mesh_summary(mesh)
    summary.update(heatComplete=heat_ok, heatError=heat_error)
    return summary


def mesh_summary(mesh):
    """CPU topology and weight facts; not a visual approval."""
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(mesh.data)
    boundary = sum(e.is_boundary for e in bm.edges)
    nonmanifold = sum(not e.is_manifold for e in bm.edges)
    degenerate = sum(f.calc_area() < 1e-12 for f in bm.faces)
    inconsistent = sum(e.is_manifold and not e.is_contiguous for e in bm.edges)
    components, seen = 0, set()
    for v in bm.verts:
        if v in seen:
            continue
        components += 1
        pending = [v]
        seen.add(v)
        while pending:
            for edge in pending.pop().link_edges:
                for neighbor in edge.verts:
                    if neighbor not in seen:
                        seen.add(neighbor)
                        pending.append(neighbor)
    bm.free()
    mesh.data.calc_loop_triangles()
    groups = {g.index: g.name for g in mesh.vertex_groups}
    counts = [sum(g.weight > 1e-8 for g in v.groups) for v in mesh.data.vertices]
    errors = [abs(sum(g.weight for g in v.groups)-1) for v in mesh.data.vertices]
    return {'vertices': len(mesh.data.vertices), 'triangles': len(mesh.data.loop_triangles),
        'boundaryEdges': boundary, 'nonmanifoldEdges': nonmanifold,
        'degenerateFaces': degenerate, 'inconsistentWindingEdges': inconsistent,
        'connectedComponents': components,
        'maxInfluences': max(counts, default=0), 'unweightedVertices': counts.count(0),
        'maxWeightSumError': max(errors, default=0),
        'usedBones': sorted({groups[g.group] for v in mesh.data.vertices for g in v.groups if g.weight > 1e-8})}


def reset_pose(rig):
    """Clear art pose without touching rest transforms or mesh vertices."""
    for p in rig.pose.bones:
        p.location = (0, 0, 0)
        p.scale = (1, 1, 1)
        p.rotation_mode = 'QUATERNION'
        p.rotation_quaternion = (1, 0, 0, 0)


def _aim_world(rig, name, direction):
    """Set local quaternion to a desired world bone axis, preserving rest roll.

    Parent must already have been posed. Translation stays zero even for serial
    twist joints, so limb segment lengths are invariant.
    """
    import bpy
    from mathutils import Vector
    p = rig.pose.bones[name]
    rest = p.bone.matrix_local.to_quaternion()
    desired = (rest @ Vector((0, 1, 0))).rotation_difference(Vector(direction).normalized()) @ rest
    _set_world_quaternion(rig, name, desired)


def _set_world_quaternion(rig, name, desired):
    """Derive rotation-only local basis from an explicit world orientation."""
    import bpy
    p = rig.pose.bones[name]
    rest = p.bone.matrix_local.to_quaternion()
    if p.parent:
        relative_rest = p.parent.bone.matrix_local.inverted() @ p.bone.matrix_local
        basis = relative_rest.to_quaternion().inverted() @ p.parent.matrix.to_quaternion().inverted() @ desired
    else:
        basis = rest.inverted() @ desired
    p.rotation_quaternion = basis.normalized()
    bpy.context.view_layer.update()


def _transport_world(parent_world, direction):
    """Shortest swing from parent's posed axis; retain its roll continuously."""
    from mathutils import Vector
    source_axis = parent_world @ Vector((0, 1, 0))
    return source_axis.rotation_difference(Vector(direction).normalized()) @ parent_world


def _two_bone_knee(hip, ankle, upper_length, lower_length, pole=(0, 0, -1)):
    """Analytic two-link solve. Reject unreachable goals instead of stretching.

    Plain Python so source-only checks can exercise the actual authoring math.
    Pole is a world direction, projected perpendicular to hip-to-ankle axis.
    """
    axis = tuple(b-a for a, b in zip(hip, ankle))
    distance = math.sqrt(sum(x*x for x in axis))
    if not abs(upper_length-lower_length)+1e-6 < distance < upper_length+lower_length-1e-6:
        raise ValueError('Grounded ankle target outside unstretched leg reach')
    axis = tuple(x/distance for x in axis)
    along = (upper_length**2-lower_length**2+distance**2)/(2*distance)
    height = math.sqrt(max(0, upper_length**2-along**2))
    projection = sum(a*b for a, b in zip(pole, axis))
    bend = tuple(p-projection*a for p, a in zip(pole, axis))
    magnitude = math.sqrt(sum(x*x for x in bend))
    if magnitude < 1e-6:
        raise ValueError('Knee pole parallel to leg axis')
    return tuple(h+along*a+height*b/magnitude for h, a, b in zip(hip, axis, bend))


def root_translation(name):
    """Whole-character rigid placement metadata; never a skeletal animation key."""
    return {'Flow': [0, -.16, 0], 'Boxing': [0, -.21, 0],
            'Neutral': [0, 0, 0]}[name]


def apply_pose(rig, name):
    """Rotation-only skeleton, upright torso and grounded two-link legs.

    Root remains identity. Ankle object-space targets compensate for the plain
    rootTranslation metadata. Parent applies that rigid offset only for preview
    or runtime placement; this function never moves the rig object. All local
    translations stay rest and all scales stay one. Export uses identity objects.
    """
    import bpy
    if name not in ('Flow', 'Boxing'):
        raise ValueError(name)
    reset_pose(rig)
    bpy.context.view_layer.update()
    boxing = name == 'Boxing'
    placement_y = root_translation(name)[1]
    for n in ('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'):
        _aim_world(rig, n, (0, 1, -.035 if n in ('Spine', 'Spine1', 'Spine2') else 0))
    for side, s in [('Left', 1), ('Right', -1)]:
        # Out/down upper arm, then up/front forearm: anatomically bent guard.
        upper = (s*.38, -.80, -.25) if boxing else (s*.28, -.93, -.05)
        fore = (-s*.18, .76, -.58) if boxing else (s*.72, -.22, -.66)
        hand = (s*.02, .85, -.40) if boxing else (s*.10, .40, -.85)
        for n in ('Arm', 'ArmTwist'):
            _aim_world(rig, side+n, upper)
        upper_world = rig.pose.bones[side+'ArmTwist'].matrix.to_quaternion()
        fore_world = _transport_world(upper_world, fore)
        _set_world_quaternion(rig, side+'ForeArm', fore_world)
        # Elbow sibling bisects continuous-roll frames and never drives FK.
        _set_world_quaternion(rig, side+'Elbow', upper_world.slerp(fore_world, .5))
        # Actual distal shaft pronation about local bone Y; positions stay fixed.
        from mathutils import Quaternion
        pronation = math.radians(-s*10 if boxing else s*15)
        twist_world = fore_world @ Quaternion((0, 1, 0), pronation)
        _set_world_quaternion(rig, side+'ForeArmTwist', twist_world)
        hand_world = _transport_world(twist_world, hand)
        for n in ('Wrist', 'Hand'):
            _set_world_quaternion(rig, side+n, hand_world)
        from mathutils import Vector
        thigh = rig.pose.bones[side+'UpLeg']
        shin = rig.pose.bones[side+'Leg']
        hip = thigh.head.copy()
        rest_ankle = rig.data.bones[side+'Foot'].head_local
        ankle = Vector((s*.60, rest_ankle.y-placement_y, 0))
        knee = Vector(_two_bone_knee(hip, ankle, thigh.bone.length, shin.bone.length))
        _aim_world(rig, side+'UpLeg', knee-hip)
        thigh_world = rig.pose.bones[side+'UpLeg'].matrix.to_quaternion()
        _set_world_quaternion(rig, side+'Leg', _transport_world(thigh_world, ankle-knee))
        # Pure world-Y toe-out: Left(+X) uses -30 degrees, never sole tilt.
        from mathutils import Quaternion
        yaw = Quaternion((0, 1, 0), -s*math.pi/6)
        for suffix in ('Foot', 'ToeBase'):
            bone_name = side+suffix
            rest_world = rig.data.bones[bone_name].matrix_local.to_quaternion()
            _set_world_quaternion(rig, bone_name, yaw @ rest_world)
        actual_ankle = rig.pose.bones[side+'Foot'].head
        if (actual_ankle-ankle).length > 1e-4:
            raise ValueError(f'{side} ankle failed rotation-only grounding solve')
    for p in rig.pose.bones:
        if p.location.length > 1e-8 or max(abs(x-1) for x in p.scale) > 1e-8:
            raise ValueError('Pose authoring changed translation or scale')
    return {p.name: list(p.rotation_quaternion) for p in rig.pose.bones}


def author_static_clips(rig):
    """Create two constant, two-sample quaternion-only actions/NLA tracks.

    Owned rig must not contain other actions/tracks. Exporter's produced glTF
    local rotations, not these Blender basis quaternions, drive the renderer.
    """
    import bpy
    rig.animation_data_create()
    if rig.animation_data.nla_tracks or rig.animation_data.action:
        raise ValueError('author_static_clips expects a fresh owned rig animation state')
    actions = {}
    scene = bpy.context.scene
    scene.frame_start, scene.frame_end = 1, 2
    for name in ('Flow', 'Boxing'):
        action = bpy.data.actions.new(name)
        rig.animation_data.action = action
        apply_pose(rig, name)
        for p in rig.pose.bones:
            for frame in (1, 2):
                p.keyframe_insert(data_path='rotation_quaternion', frame=frame, group=p.name)
        actions[name] = action
        rig.animation_data.action = None
        track = rig.animation_data.nla_tracks.new()
        track.name = name
        track.strips.new(name, 1, action)
        track.mute = True
    reset_pose(rig)
    bpy.context.view_layer.update()
    return actions


def _read_glb(path):
    blob = Path(path).read_bytes()
    magic, version, length = struct.unpack_from('<4sII', blob)
    if magic != b'glTF' or version != 2 or length != len(blob):
        raise ValueError('Invalid GLB header')
    chunks, offset = [], 12
    while offset < length:
        size, kind = struct.unpack_from('<I4s', blob, offset)
        offset += 8
        chunks.append((kind, blob[offset:offset+size]))
        offset += size
    doc = json.loads(next(data for kind, data in chunks if kind == b'JSON'))
    return doc, chunks


def _write_glb(path, doc, chunks):
    data = json.dumps(doc, separators=(',', ':')).encode()
    data += b' '*((-len(data)) % 4)
    out = [(b'JSON', data)] + [(kind, data) for kind, data in chunks if kind != b'JSON']
    body = b''.join(struct.pack('<I4s', len(data), kind)+data for kind, data in out)
    Path(path).write_bytes(struct.pack('<4sII', b'glTF', 2, len(body)+12)+body)


def _accessor(doc, chunks, index):
    a = doc['accessors'][index]
    if 'sparse' in a:
        raise ValueError('Sparse accessors not supported by R6 validation')
    view = doc['bufferViews'][a['bufferView']]
    if view.get('buffer', 0) != 0:
        raise ValueError('R6 GLB must contain one embedded buffer')
    binary = next(data for kind, data in chunks if kind == b'BIN\x00')
    size = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
    fmt = {5121: 'B', 5123: 'H', 5125: 'I', 5126: 'f'}[a['componentType']]
    step = struct.calcsize('<'+fmt*size)
    stride = view.get('byteStride', step)
    start = view.get('byteOffset', 0)+a.get('byteOffset', 0)
    values = [struct.unpack_from('<'+fmt*size, binary, start+i*stride) for i in range(a['count'])]
    if a.get('normalized'):
        divisor = {5121: 255, 5123: 65535}[a['componentType']]
        values = [tuple(v/divisor for v in row) for row in values]
    return values


def _rotation_only_export(path):
    """Discard exporter-generated constant T/S channels, never mesh/pose data.

    Some Blender exporter versions always sample T/R/S together. Reject any
    non-rest animated T/S before stripping those redundant channels.
    """
    doc, chunks = _read_glb(path)
    doc.setdefault('asset', {}).setdefault('extras', {})['aerobeatRig'] = 'standard-v1'
    for animation in doc.get('animations', []):
        if animation['name'] not in ('Flow', 'Boxing'):
            raise ValueError('Unexpected exported animation '+animation['name'])
        animation.setdefault('extras', {})['rootTranslation'] = root_translation(animation['name'])
        keep = []
        for channel in animation['channels']:
            target = channel['target']
            if target['path'] == 'rotation':
                keep.append(channel)
                continue
            if target['path'] not in ('translation', 'scale'):
                raise ValueError('Unsupported animation channel')
            node = doc['nodes'][target['node']]
            default = [0, 0, 0] if target['path'] == 'translation' else [1, 1, 1]
            rest = node.get(target['path'], default)
            sampler = animation['samplers'][channel['sampler']]
            values = _accessor(doc, chunks, sampler['output'])
            if any(max(abs(x-y) for x, y in zip(row, rest)) > 1e-5 for row in values):
                raise ValueError('Non-rest T/S animation cannot be removed')
        animation['channels'] = keep
    _write_glb(path, doc, chunks)


def export_glb(mesh, rig, path, low=False):
    """Export one selected mesh/standard skin and exactly two static clips.

    No object-root basis rotation: source is already semantic glTF +Y-up.
    export_yup=False is intentional. Validates the resulting actual GLB bytes.
    """
    import bpy
    _identity(mesh)
    _identity(rig)
    summary = mesh_summary(mesh)
    if any(summary[k] for k in ('boundaryEdges', 'nonmanifoldEdges', 'degenerateFaces', 'inconsistentWindingEdges', 'unweightedVertices')):
        raise ValueError(f'Unsound mesh: {summary}')
    if summary['connectedComponents'] != 1 or summary['maxInfluences'] > 4 or summary['maxWeightSumError'] > 1e-5:
        raise ValueError(f'Invalid mesh/weights: {summary}')
    if low and summary['triangles'] >= 6000:
        raise ValueError('Low must be strictly below 6000 triangles')
    _activate(mesh)
    rig.select_set(True)
    reset_pose(rig)
    animation = rig.animation_data
    if not animation or {t.name for t in animation.nla_tracks} != {'Flow', 'Boxing'}:
        raise ValueError('Author Flow/Boxing clips first')
    animation.action = None
    for t in animation.nla_tracks:
        t.mute = False
    properties = bpy.ops.export_scene.gltf.get_rna_type().properties
    options = dict(filepath=str(path), export_format='GLB', use_selection=True,
        export_yup=False, export_animations=True, export_skins=True,
        export_materials='NONE', export_texcoords=False, export_normals=True,
        export_force_sampling=True, export_frame_range=True,
        export_all_influences=False, export_def_bones=False,
        export_nla_strips=True, export_animation_mode='NLA_TRACKS',
        export_anim_slide_to_zero=True, export_optimize_animation_size=False)
    # Blender versions differ in optional export property names.
    options = {k: v for k, v in options.items() if k in properties}
    try:
        bpy.ops.export_scene.gltf(**options)
    finally:
        for t in animation.nla_tracks:
            t.mute = True
        reset_pose(rig)
        bpy.context.view_layer.update()
    _rotation_only_export(path)
    result = validate_glb(path, low=low)
    result['sourceMesh'] = summary
    return result


def _matmul(a, b):
    return [sum(a[k*4+r]*b[c*4+k] for k in range(4))
            for c in range(4) for r in range(4)]


def _node_matrix(node):
    if 'matrix' in node:
        return node['matrix']
    x, y, z, w = node.get('rotation', [0, 0, 0, 1])
    sx, sy, sz = node.get('scale', [1, 1, 1])
    tx, ty, tz = node.get('translation', [0, 0, 0])
    return [(1-2*(y*y+z*z))*sx, 2*(x*y+z*w)*sx, 2*(x*z-y*w)*sx, 0,
            2*(x*y-z*w)*sy, (1-2*(x*x+z*z))*sy, 2*(y*z+x*w)*sy, 0,
            2*(x*z+y*w)*sz, 2*(y*z-x*w)*sz, (1-2*(x*x+y*y))*sz, 0,
            tx, ty, tz, 1]


def validate_glb(path, low=False):
    """Validate actual hierarchy/binds/rotation samples/skin bounds and return facts."""
    doc, chunks = _read_glb(path)
    if len(doc.get('skins', [])) != 1 or len(doc.get('meshes', [])) != 1:
        raise ValueError('Expected one skin and one mesh')
    if doc.get('images') or doc.get('textures'):
        raise ValueError('R6 must have zero maps')
    nodes, skin = doc['nodes'], doc['skins'][0]
    joints = skin['joints']
    names = [nodes[i].get('name') for i in joints]
    joint_count = len(bone_spec())
    if joint_count > 32 or len(joints) != joint_count or set(names) != set(BONE_NAMES):
        raise ValueError(f'Not actual standard{joint_count}: {names}')
    parents = {child: i for i, node in enumerate(nodes) for child in node.get('children', [])}
    expected = {n: p for n, p, _, _ in bone_spec()}
    for i in joints:
        node = nodes[i]
        parent = parents.get(i)
        actual = nodes[parent].get('name') if parent in joints else None
        if actual != expected[node['name']]:
            raise ValueError('Wrong parent for '+node['name'])
    for node in nodes:
        if max(abs(x-1) for x in node.get('scale', [1, 1, 1])) > 1e-6:
            raise ValueError('Non-unit node scale')
    binds = _accessor(doc, chunks, skin['inverseBindMatrices'])
    if len(binds) != joint_count or any(not math.isfinite(x) for row in binds for x in row):
        raise ValueError('Invalid inverse binds')
    world_cache = {}
    def world(index):
        if index not in world_cache:
            local = _node_matrix(nodes[index])
            world_cache[index] = _matmul(world(parents[index]), local) if index in parents else local
        return world_cache[index]
    mesh_nodes = [i for i, n in enumerate(nodes) if n.get('mesh') == 0]
    identity = [1 if r == c else 0 for c in range(4) for r in range(4)]
    if len(mesh_nodes) != 1 or max(abs(a-b) for a, b in zip(world(mesh_nodes[0]), identity)) > 1e-5:
        raise ValueError('Exported mesh must have identity world transform')
    for joint, inverse in zip(joints, binds):
        if max(abs(a-b) for a, b in zip(_matmul(world(joint), inverse), identity)) > 1e-4:
            raise ValueError('Inverse bind does not invert actual rest world: '+nodes[joint]['name'])
    primitives = doc['meshes'][0]['primitives']
    if len(primitives) != 1:
        raise ValueError('Expected exactly one primitive')
    primitive = primitives[0]
    if primitive.get('mode', 4) != 4:
        raise ValueError('Expected triangle primitive')
    attrs = primitive['attributes']
    weights = _accessor(doc, chunks, attrs['WEIGHTS_0'])
    joint_values = _accessor(doc, chunks, attrs['JOINTS_0'])
    if any(key.startswith(('JOINTS_', 'WEIGHTS_')) and key not in ('JOINTS_0', 'WEIGHTS_0') for key in attrs):
        raise ValueError('More than four exported influences')
    errors = [abs(sum(row)-1) for row in weights]
    if len(joint_values) != len(weights) or any(len(row) != 4 for row in weights):
        raise ValueError('Invalid weight shape')
    if any(not math.isfinite(w) or w < 0 or w > 1 for row in weights for w in row):
        raise ValueError('Weight outside [0,1]')
    if max(errors, default=0) > 1e-4 or any(j < 0 or j >= joint_count for row in joint_values for j in row):
        raise ValueError('Weights or joint indices out of bounds')
    triangles = doc['accessors'][primitive['indices']]['count']//3 if 'indices' in primitive else len(weights)//3
    if low and triangles >= 6000:
        raise ValueError('Low triangle budget exceeded')
    animations = doc.get('animations', [])
    if len(animations) != 2 or {a['name'] for a in animations} != {'Flow', 'Boxing'}:
        raise ValueError('Expected exactly Flow and Boxing')
    clips = {}
    for a in animations:
        if a.get('extras', {}).get('rootTranslation') != root_translation(a['name']):
            raise ValueError('Missing or incorrect rigid rootTranslation metadata')
        if not a['channels']:
            raise ValueError('Empty animation')
        pose = {}
        for channel in a['channels']:
            target = channel['target']
            if target['path'] != 'rotation' or target['node'] not in joints:
                raise ValueError('Only joint rotation channels allowed')
            sampler = a['samplers'][channel['sampler']]
            if sampler.get('interpolation', 'LINEAR') not in ('LINEAR', 'STEP'):
                raise ValueError('Static quaternion clips require LINEAR or STEP')
            values = _accessor(doc, chunks, sampler['output'])
            if not values:
                raise ValueError('No rotation samples')
            q = values[0]
            if any(len(row) != 4 or abs(sum(x*x for x in row)-1) > 1e-4 for row in values):
                raise ValueError('Invalid quaternion')
            if any(min(max(abs(x-y) for x, y in zip(row, q)), max(abs(x+y) for x, y in zip(row, q))) > 1e-5 for row in values):
                raise ValueError('Clip is not static')
            pose[nodes[target['node']]['name']] = list(q)
        clips[a['name']] = pose
    return {'path': str(path), 'jointNames': names, 'triangles': triangles,
        'vertices': len(weights), 'maxInfluences': 4,
        'maxWeightSumError': max(errors, default=0), 'clips': clips,
        'parents': expected, 'inverseBinds': [list(row) for row in binds],
        'restNodes': {nodes[i]['name']: {k: nodes[i][k] for k in ('translation', 'rotation', 'scale', 'matrix') if k in nodes[i]} for i in joints}}


def validate_pair(high_path, low_path):
    high, low = validate_glb(high_path), validate_glb(low_path, low=True)
    for key in ('jointNames', 'parents', 'inverseBinds', 'restNodes', 'clips'):
        if high[key] != low[key]:
            raise ValueError('High/low skeleton or clips differ: '+key)
    return {'sameSkeletonAndClips': True, 'high': high, 'low': low}
