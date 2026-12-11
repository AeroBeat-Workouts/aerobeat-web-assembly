"""Inspect untouched nude Meshy bases in the persistent v46kl Blender session."""
exec(open('/home/derrick/aerobeat-solo-equipment-001/lib.py').read())
setup_scene()
bpy.context.scene.render.threads = 4
POSTER = False
GLASSBOOST = False
clear()
BODIES = {}
manifest = {'scope': 'v46kl Meshy equipment fitting; untouched source inspection',
            'axes': 'Blender +Z up, +Y front; export glTF +Y up, -Z front',
            'referenceWins': 'Derrick original Meshy source shape; approved wrist-trace01 branding; current game saber functional length',
            'parts': []}
def world_bounds(obj):
    pts = [obj.matrix_world @ v.co for v in obj.data.vertices]
    lo = [min(p[i] for p in pts) for i in range(3)]
    hi = [max(p[i] for p in pts) for i in range(3)]
    return {'min': lo, 'max': hi, 'dimensions': [hi[i]-lo[i] for i in range(3)]}
for sex in ('male', 'female'):
    before = set(bpy.data.objects)
    path = R/'meshy3out'/('ghost-'+sex+'-meshy-001.glb')
    bpy.ops.import_scene.gltf(filepath=str(path))
    added = [o for o in bpy.data.objects if o not in before]
    rig = next(o for o in added if o.type == 'ARMATURE')
    mesh = next(o for o in added if o.type == 'MESH')
    rig.name = 'BaseRig_'+sex
    mesh.name = 'NudeBase_'+sex
    BODIES[sex] = {'rig': rig, 'mesh': mesh}
    joints = {b.name: list(rig.matrix_world @ b.head_local) for b in rig.data.bones}
    bounds = world_bounds(mesh)
    hand_vertices = {}
    for side in ('Left', 'Right'):
        g = mesh.vertex_groups.get(side+'Hand')
        pts = [mesh.matrix_world @ v.co for v in mesh.data.vertices
               if g and any(e.group == g.index and e.weight > .5 for e in v.groups)]
        hand_vertices[side] = {'count': len(pts), 'positions': [list(p) for p in pts]}
    manifest['parts'].append({'name': 'nude-'+sex, 'source': str(path),
        'parent': None, 'position': list(mesh.location), 'rotation': list(mesh.rotation_euler),
        'material': [m.name for m in mesh.data.materials], 'method': 'untouched imported Meshy base; no garment imports',
        'bounds': bounds, 'restJoints': joints, 'handVertices': hand_vertices})
    height = bounds['dimensions'][2]
    render_prod([mesh], (0, 0, height*.5), height*1.12, 'v46kl/nude-'+sex,
        res=640, up=(0,0,1), views={'front': (0,3,.15), 'side': (3,0,.15), 'back': (0,-3,.15)})
    p = Vector(joints['RightHand'])
    render_prod([mesh], p + Vector((.08,0,0)), .5, 'v46kl/nude-'+sex,
        res=640, tag='hand-', up=(0,0,1), views={'top': (0,.001,3), 'palm': (0,.001,-3), 'front': (0,3,.1)})
    print(sex, 'bounds', bounds, 'RightHand', joints['RightHand'], 'hand vertices', hand_vertices['Right']['count'])
(R/'out'/'v46kl'/'PARTS.json').write_text(json.dumps(manifest, indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(R/'v46kl-inspection.blend'))
print('Untouched nude-base and hand inspection rendered; no body or prop geometry modified.')
