"""Static B Contour targets. Run in Blender from meshy-review-fixes-001.
The GLBs remain untouched. Positive Y is forward, Z up. Output quaternions
are parent-relative rest deltas in imported Blender bone space (w,x,y,z).
"""
import bpy, json, sys
from pathlib import Path
from mathutils.bvhtree import BVHTree
sys.path.insert(0, str(Path('tools').resolve()))
from author_reels import V, X, Y, Z, Quaternion, Matrix, SIDES, two_bone, align, sin, cos, pi


# Static silhouettes: torso yaw, lean, lead shoulder drop, wrist, reach, roll.
JAB = {
    'base': (-.42, -.105, .22, (-.282,.586,2.754), None, 0),
    'windup': (-.24, -.055, .27, (-.345,.379,2.68), None, 0),
    'contact': (-.76, -.125, .02, (-.13,2,3.01), .926, .85),
    'follow': (-.965, -.205, -.025, (-.09,2,3.035), .994, 1.05),
    'recovery': (-.54, -.124, .165, (-.225,.815,2.818), None, .25),
}


# Rear straight, orthodox signs. Keep jab-v2's guard and foot placement.
# Yaw, lean, punching shoulder drop, wrist, reach, roll, hip yaw.
CROSS = {
    'windup': (-.59, -.065, .32, (.429,.215,2.81), None, 0, -.4),
    # Keep the front leg within reach of its planted ankle on both rigs.
    'contact': (.57, -.15, .025, (.105,2,3.01), .935, .85, -.09),
    'follow': (.805, -.21, -.025, (.055,2,3.035), .994, 1.05, -.015),
    'recovery': (-.14, -.125, .19, (.295,.665,2.84), None, .24, -.20),
}


# Lead hook: sweep the bent arm across the centerline. Last field sets elbow height.
HOOK = {
    'windup': (-.10, -.08, .19, (-.61,.375,2.76), .15, -.24, -.65),
    'contact': (-.84, -.12, .015, (-.105,.85,2.96), .85, -.46, .18),
    'follow': (-1.13, -.15, .015, (.235,.765,2.95), 1, -.55, .20),
    'recovery': (-.67, -.115, .14, (-.17,.56,2.84), .38, -.38, -.7),
}


# Rear arm starts deeper. Keep the same elbow arc without reversing the feet.
REAR_HOOK = {
    'windup': (-.58, -.075, .23, (.59,.205,2.76), .15, -.4, -.65),
    'contact': (.72, -.14, .015, (.105,.85,2.96), .85, -.09, .18),
    'follow': (1.01, -.17, .015, (-.235,.78,2.95), 1, -.015, .20),
    'recovery': (.04, -.115, .14, (.25,.56,2.84), .38, -.18, -.7),
}


def stance(rig, boxing, pose=None):
    bones = rig.data.bones
    rest = {b.name: b.head_local for b in bones}
    transforms, rotations = {}, {}

    def turn(name, q):
        parent = bones[name].parent
        base = transforms[parent.name] if parent else Matrix.Identity(4)
        pivot = base @ rest[name]
        transforms[name] = Matrix.Translation(pivot) @ q.to_matrix().to_4x4() @ Matrix.Translation(-rest[name])
        rotations[name] = q

    mirror = 1
    yaw = -.13 if boxing else 0
    hip = yaw*.55
    lean = -.105 if boxing else -.045
    rear = hook = False
    if pose:
        phase, mirror = pose
        kind, _, key = phase.rpartition('-')
        rear = kind in ('cross', 'rear-hook')
        hook = kind in ('hook', 'rear-hook')
        if hook:
            table = REAR_HOOK if rear else HOOK
            yaw, lean, drop_active, wrist, roll, hip, elbow = table[key]
            reach = None
        elif rear:
            yaw, lean, drop_active, wrist, reach, roll, hip = CROSS[key]
        else:
            yaw, lean, drop_active, wrist, reach, roll = JAB[phase]
            hip = -.32
        yaw *= mirror
        hip *= mirror
    turn('Root', Quaternion())
    turn('Hips', Quaternion(Z, hip))
    for joint, weight in zip(('Spine', 'Spine1', 'Spine2'), (.25,.65,1)):
        # Advance the lead shoulder and withdraw the opposite side; feet stay fixed.
        twist = hip + (yaw-hip)*weight if pose else yaw
        turn(joint, Quaternion(Z, twist) @ Quaternion(X, lean))
    turn('Neck', Quaternion(X, -.16 if boxing else -.04))
    turn('Head', Quaternion(Z, .075*mirror if boxing else 0) @ Quaternion(X, -.15 if boxing else -.035))
    scale = rest['Neck'].z / 2.88
    style_a = 'male' in rig.name and 'female' not in rig.name
    for prefix, s in SIDES:
        a, b, c = [rest[prefix+k] for k in ('UpLeg', 'Leg', 'Foot')]
        start = transforms['Hips'] @ a
        target = V((s*(.744 if boxing else .525), .035-s*.235 if boxing else .086, c.z/scale+(.154 if boxing else .36))) * scale
        lead = pose and s*mirror < 0
        if pose:
            target = V((s*.575, .03-s*mirror*.527, c.z/scale+.19))*scale
        mid, end = two_bone(a,b,c,start,target,V((s*(.44 if boxing else .53),1,0)))
        turn(prefix+'UpLeg',align(b-a,mid-start))
        turn(prefix+'Leg',align(c-b,end-mid))
        foot = Quaternion(Z, -s*(.29 if boxing else .35))
        if pose:
            foot = Quaternion(Z, mirror*(-.11 if lead else -.65))
        turn(prefix+'Foot',foot)
        turn(prefix+'ToeBase',foot)
        a,b,c = [rest[prefix+k] for k in ('Arm','ForeArm','Hand')]
        active = not lead if rear else lead
        drop = drop_active if active else (.325 if style_a else .235)
        turn(prefix+'Shoulder', Quaternion(Z,yaw+s*(.245 if boxing else .06)) @ Quaternion(Y,s*(drop if boxing else 0)))
        start = transforms[prefix+'Shoulder'] @ a
        if boxing:
            target = V((s*(.24 if style_a else .263),.413-s*.011,2.739-s*.01))*scale
            pole = V((s*.74,-.35,-1))
            if active:
                target = V(wrist)*scale
                target.x *= mirror
                if hook:
                    pole = V((s, .35, elbow))
                    # B's longer forearm needs more depth to clear the guarding glove.
                    if not style_a:
                        target.y += .145*scale
                if reach:
                    target = start + (target-start).normalized()*reach*((b-a).length+(c-b).length)
            elif pose:
                target = V((s*(.327 if style_a else .418),(.19 if style_a else .28)-lean,2.91))*scale
        else:
            target = V((s*.754,.205,2.224))*scale
            pole = V((-s*.05,-.62,-1)) if style_a else V((s*.14,-.85,-1))
        mid,end = two_bone(a,b,c,start,target,pole)
        upper,lower = align(b-a,mid-start),align(c-b,end-mid)
        axis = (end-mid).normalized()
        if boxing:
            hand = Quaternion(axis,s*(2.52 if style_a else 2.75)) @ lower
            if active:
                hand = Quaternion(axis,-s*roll) @ hand
            lower = Quaternion(axis,s*.85) @ lower
        else:
            trail = V((s*.38,.13,.916)).normalized()
            forward = s*(axis-trail*trail.dot(axis)).normalized()
            hand = Matrix((forward,trail,forward.cross(trail))).transposed().to_quaternion()
        for name,q in [('Arm',upper),('ArmTwist',upper),('Elbow',upper.slerp(lower,.5)),
                       ('ForeArm',lower),('ForeArmTwist',lower.slerp(hand,.52)),('Wrist',hand),('Hand',hand)]:
            turn(prefix+name,q)
    delta = {}
    for b in bones:
        base = b.matrix_local.to_quaternion()
        parent = rotations[b.parent.name] if b.parent else Quaternion()
        delta[b.name] = (base.inverted() @ parent.inverted() @ rotations[b.name] @ base).normalized()
    assert len(delta)==31
    return transforms,delta


def garment_coverage(body, path):
    # GLB importer retains triangle order for the single indexed primitive.
    import struct
    data = path.read_bytes()
    length = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:20+length])
    mesh = doc['meshes'][0]
    faces = body.data.polygons
    assert len(faces)*3 == doc['accessors'][mesh['primitives'][0]['indices']]['count']
    hidden = bpy.data.materials.new('Under garments')
    hidden.use_nodes = True
    nodes = hidden.node_tree.nodes
    shader = nodes.new('ShaderNodeBsdfTransparent')
    hidden.node_tree.links.new(shader.outputs[0],nodes.get('Material Output').inputs[0])
    body.data.materials.append(hidden)
    for group in ('torso','hips','feet'):
        accessor = doc['accessors'][mesh['extras']['aerobeatCoverage'][group]]
        view = doc['bufferViews'][accessor['bufferView']]
        offset = 28+length+view.get('byteOffset',0)+accessor.get('byteOffset',0)
        code = {5123:'H',5125:'I'}[accessor['componentType']]
        for index in struct.unpack_from('<'+str(accessor['count'])+code,data,offset):
            faces[index].material_index = len(body.data.materials)-1


def side_panels(mesh):
    # One continuous side stripe instead of the split, pre-warped print on
    # the atlas. Measure around each leg from the outer seam in rest space.
    uv = mesh.uv_layers.active
    for loop in mesh.loops:
        x,y,z = mesh.vertices[loop.vertex_index].co
        uv.data[loop.index].uv = (.5+1.35*(y+.022), abs(x))
    mat = mesh.materials[0] = bpy.data.materials.new('Contour shorts')
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes.get('Principled BSDF')
    coords = tree.nodes.new('ShaderNodeTexCoord')
    split = tree.nodes.new('ShaderNodeSeparateXYZ')
    stripe = tree.nodes.new('ShaderNodeValToRGB')
    tree.links.new(coords.outputs['UV'],split.inputs[0])
    tree.links.new(split.outputs['X'],stripe.inputs[0])
    navy,ice,white = (.018,.029,.049,1),(.18,.71,.84,1),(.8,.85,.91,1)
    ramp = stripe.color_ramp
    ramp.elements[0].color = ramp.elements[1].color = navy
    for pos,color in [(.38,navy),(.382,ice),(.397,ice),(.399,white),
                      (.601,white),(.603,ice),(.618,ice),(.62,navy)]:
        ramp.elements.new(pos).color = color
    outer = tree.nodes.new('ShaderNodeMath')
    outer.operation = 'GREATER_THAN'
    outer.inputs[1].default_value = .17
    tree.links.new(split.outputs['Y'],outer.inputs[0])
    mix = tree.nodes.new('ShaderNodeMixRGB')
    mix.inputs[1].default_value = navy
    tree.links.new(outer.outputs[0],mix.inputs[0])
    tree.links.new(stripe.outputs[0],mix.inputs[2])
    tree.links.new(mix.outputs[0],bsdf.inputs['Base Color'])


def grip_cover(o, side):
    # In the hand's rest frame the thin loop is fused at both ends. Between
    # the two roots it is a separate strip, split again at atlas seams.
    sign = 1 if side == 'RightHand' else -1
    points = [o.matrix_world @ v.co for v in o.data.vertices]
    start = min(p.y for p in points)
    keys = [tuple(round(a,5) for a in p) for p in points]
    links = {}
    for edge in o.data.edges:
        a,b = (keys[i] for i in edge.vertices)
        if all(.058 < p[1]-start < .173 for p in (a,b)):
            links.setdefault(a,set()).add(b)
            links.setdefault(b,set()).add(a)
    todo = [max(links,key=lambda p: sign*p[0])]
    arc = set()
    while todo:
        p = todo.pop()
        arc.add(p)
        todo.extend(links.pop(p,set())-arc)
    assert 20 < len(arc) < 40
    import bmesh
    inv = o.matrix_world.inverted()
    x = 1.335 if sign<0 else 1.339
    z = 2.728
    for v,p in zip(o.data.vertices,points):
        t = p.y-start
        # Recess the remaining flared tabs into the dark end fittings.
        if t < .24 and sign*p.x > x+.034:
            p.x = sign*(x+.034+.08*(sign*p.x-x-.034))
        p.y += .15+.067*max(0,1-abs(t-.19)/.14)
        v.co = inv @ p
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if keys[v.index] in arc],context='VERTS')
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000001)
    bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=24)
    bm.to_mesh(o.data)
    bm.free()

    # Both avatars use A's padded band (height, depth, half width).
    profile = [(-208,14,15),(-208,60,18),(-175,87,26),(-115,103,34),
               (-55,107,35),(-8,102,31),(25,82,24),(42,54,18),(43,14,15)]
    section = [(-1,0),(-.95,5),(-.78,6),(0,8),(.78,6),(.95,5),(1,0),(.94,-5),(0,-6),(-.94,-5)]
    verts,faces = [],[]
    n = len(section)
    for i,(y,h,w) in enumerate(profile):
        a,b = profile[max(i-1,0)],profile[min(i+1,len(profile)-1)]
        normal = V((0,a[1]-b[1],b[0]-a[0])).normalized()
        for u,v in section:
            p = V((sign*x+u*w*.001,y*.001,z+h*.001))+normal*(v*.001)
            verts.append(inv @ p)
        if i:
            for j in range(n):
                k = (i-1)*n+j
                l = (i-1)*n+(j+1)%n
                faces.append((k,l,l+n,k+n))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))])
    mesh = bpy.data.meshes.new('Padded webbing')
    mesh.from_pydata(verts,[],faces)
    strap = bpy.data.objects.new(side+' strap',mesh)
    bpy.context.collection.objects.link(strap)
    strap.parent = o
    for face in mesh.polygons: face.use_smooth=True
    smooth = strap.modifiers.new('Rolled edges','SUBSURF')
    smooth.levels = smooth.render_levels = 2
    mat = bpy.data.materials.new('Black woven fabric')
    mesh.materials.append(mat)
    mat.use_nodes = True
    tree = mat.node_tree
    shader = tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (.008,.009,.012,1)
    shader.inputs['Roughness'].default_value = .88
    shader.inputs['Sheen Weight'].default_value = .24
    # Bound selvedges and a cross-grain visible at hand-review distance.
    trim = mat.copy()
    trim.name = 'Webbing edge'
    mesh.materials.append(trim)
    edge = trim.node_tree.nodes.get('Principled BSDF')
    edge.inputs['Base Color'].default_value = (.034,.038,.046,1)
    for face in mesh.polygons:
        if face.index % n in (1,4): face.material_index = 1
    noise = tree.nodes.new('ShaderNodeTexWave')
    noise.bands_direction = 'Y'
    noise.inputs['Scale'].default_value = 19
    noise.inputs['Distortion'].default_value = 1.2
    yarn = tree.nodes.new('ShaderNodeMixRGB')
    yarn.inputs[1].default_value = (.002,.002,.003,1)
    yarn.inputs[2].default_value = (.026,.028,.031,1)
    tree.links.new(noise.outputs['Fac'],yarn.inputs[0])
    tree.links.new(yarn.outputs[0],shader.inputs['Base Color'])
    bump = tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .35
    bump.inputs['Distance'].default_value = .001
    tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
    tree.links.new(bump.outputs['Normal'],shader.inputs['Normal'])


def load(style,mode,pose=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    boxing = mode=='boxing'
    layers = {}
    for path in sorted(Path('fitted').rglob('ghost-'+style+'-*.glb')):
        key = path.stem[len('ghost-'+style+'-'):].replace('-meshy-001','')
        if key in ('boxing','meshy-001') and (key=='boxing')!=boxing: continue
        if ('glove' in key or key=='headgear') and not boxing: continue
        if 'saber' in key:
            if boxing: continue
            path = path.with_name(path.name.replace('ghost-female-', 'ghost-male-'))
        bpy.ops.object.select_all(action='DESELECT')
        bpy.ops.import_scene.gltf(filepath=str(path.resolve()),bone_heuristic='BLENDER')
        layers[key], = [o for o in bpy.context.selected_objects if o.type=='MESH']
    body = layers['boxing' if boxing else 'meshy-001']
    body.data.shape_keys.key_blocks['fist' if boxing else 'grip'].value = 1
    garment_coverage(body,Path('fitted')/('ghost-'+style+('-boxing' if boxing else '')+'-meshy-001.glb'))
    rig = body.find_armature()
    # Fit in neutral space so both endpoints use identical equipment.
    shoes = layers['shoes']
    if style == 'male':
        # A's baked shoe has folded triangular fins across the toe. Fit the
        # intact 496-triangle trainer to A's own armature and asymmetric feet.
        bpy.ops.object.select_all(action='DESELECT')
        existing = set(bpy.data.objects)
        path = Path('fitted/ghost-female-shoes-meshy-001.glb')
        bpy.ops.import_scene.gltf(filepath=str(path.resolve()),bone_heuristic='BLENDER')
        source, = [o for o in bpy.context.selected_objects if o.type=='MESH']
        assert [g.name for g in source.vertex_groups] == [g.name for g in shoes.vertex_groups]
        shoes.data = source.data
        # The importer also creates a hidden, unselected bone widget.
        for obj in set(bpy.data.objects) - existing:
            bpy.data.objects.remove(obj, do_unlink=True)
    for v in shoes.data.vertices:
        p = v.co
        s = 1 if p.x > 0 else -1
        p.y = .82*p.y + (.046 if style == 'female' else (-.008 if s > 0 else .004))
        p.x = s*(.45 if style == 'female' else .40) + .91*(p.x-s*.45)
        p.z *= .9
        # Lift and open the rear collar around the bent ankle, not the toe.
        collar = min(1,max(0,(p.z-.12)/.09)) * min(1,max(0,(.07-p.y)/.12))
        p.z += .052*collar
        p.x += .24*collar*(p.x-s*(.45 if style=='female' else .40))
        # Pull the projecting outsole corners inside the toe cap and seat the
        # long bottom edges on a common plane, retaining the raised toe.
        toe = p.y - (.046 if style=='female' else 0)
        if p.z < .1 and toe > .17:
            reach = abs(p.x) - (.45 if style=='female' else .40)
            if reach > .15:
                p.x -= s*.029*min(1,(toe-.17)/.09)
            elif reach > .125 and toe > .28:
                p.x -= s*.015
                p.z -= .012
        if p.z < .036:
            p.z = .0072 + max(0,toe-.185)*.29
    if style == 'male':
        # Lift the recessed cheek point out of the fold. All UV copies and
        # all shape keys must move together to keep the face closed.
        for v in body.data.vertices:
            if (v.co-V((-.11759,.06922,3.25649))).length < .001:
                v.co += V((-.004,.018,0))
                for key in body.data.shape_keys.key_blocks:
                    key.data[v.index].co = v.co
    shirt = layers['shirt'].data
    if style == 'female':
        for v in shirt.vertices:
            p = v.co
            if abs(p.x) < .07 and p.y > .13 and p.z > 2.91:
                p.z = 2.889 + .12*abs(p.x)
    else:
        # The V-neck has a disconnected-looking two-triangle tongue in rest.
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(shirt)
        tip = [v for v in bm.verts if abs(v.co.x)<.03 and v.co.y>0 and v.co.z>2.98]
        assert len(tip)==2
        bmesh.ops.delete(bm,geom=tip,context='VERTS')
        bm.to_mesh(shirt)
        bm.free()
        for v in shirt.vertices:
            p = v.co
            if abs(p.x)<.08 and p.y>0 and p.z>2.921:
                p.z = 2.923 + .39*abs(p.x)
    # Ease the lower shirt into a smooth oval outside the waistband.
    male = style == 'male'
    cy, rx, ry = (0,.277,.208) if male else (.13,.286,.185)
    for v in shirt.vertices:
        p = v.co
        if male:
            w = min(1,max(0,(2.19-p.z)/.18))
        else:
            # Straight fall from the ribs to the hem, rather than flaring
            # the last two rows to meet the old hip width.
            rx = .248 + .024*min(1,max(0,(2.33-p.z)/.34))
            w = min(1,max(0,(2.46-p.z)/.16))
        if w:
            r = ((p.x/rx)**2 + ((p.y-cy)/ry)**2)**.5
            p.y -= cy
            p.xy *= 1+w*(1/r-1)
            p.y += cy
            if p.z < 1.99: p.z = 1.985
    for v in layers['shorts'].data.vertices:
        p = v.co
        if male:
            waist = min(1,max(0,(p.z-1.76)/.27))
            p.x *= .955-.067*waist
            p.y *= .91 if p.y > 0 else .97
        # The deeper Flow crouch lifts the outer thigh into the shirt.
        if not male:
            rx = .272
            fit = min(1,max(0,(p.z-1.46)/.2))
            p.x *= 1-.115*fit
            p.y = .084 + (p.y-.084)*(1-.21*fit)
            # The lower front flared away from the thigh below the taper.
            # Ease off over the outer quad so the bent thigh clears the hem.
            taper = .36-.21*min(1,max(0,(abs(p.x)-.14)/.08))
            p.y -= taper*max(0,p.y-.14)*min(1,max(0,(1.71-p.z)/.21))
        start = 1.82 if male else 1.69
        w = min(1,max(0,(p.z-start)/(.085 if male else .25)))
        if w:
            p.y -= cy
            r = ((p.x/(rx-.031))**2 + (p.y/(ry-.027))**2)**.5
            p.xy *= 1-w*max(0,1-1/r)
            if p.y < 0: p.y *= 1-.18*w
            p.y += cy
    if male:
        side_panels(layers['shorts'].data)
    # Keep both overlapping edges on the pelvis, not opposing thighs.
    for garment in (layers['shirt'], layers['shorts']):
        for v in garment.data.vertices:
            blend = (v.co.z-1.67)/.25 if male else (v.co.z-1.87)/.105
            w = min(1,blend,(2.32-v.co.z)/.18)
            if w <= 0: continue
            for index,weight in [(g.group,g.weight) for g in v.groups]:
                group = garment.vertex_groups[index]
                if w == 1: group.remove([v.index])
                else: group.add([v.index],weight*(1-w),'REPLACE')
            garment.vertex_groups['Hips'].add([v.index],w,'ADD')
    if not male:
        # Long thigh triangles span the coverage boundary. Tuck their upper
        # ends inside the fitted seat without hiding exposed leg at the hem.
        for v in body.data.vertices:
            p = v.co
            if 1.46 < p.z < 1.86 and .21 < abs(p.x) < .44:
                p.x *= 1-.17*min(1,(p.z-1.46)/.135,(1.86-p.z)/.12)
                for key in body.data.shape_keys.key_blocks:
                    key.data[v.index].co.x = p.x
    # The fitted shorts end at 1.39–1.41. Include the neutral upper-thigh
    # triangles below the old 1.55 cutoff, retaining a band above each hem.
    for face in body.data.polygons:
        pts = [body.data.vertices[i].co for i in face.vertices]
        hem = 1.41 if style == 'female' and abs(face.center.x) < .10 else 1.425
        if 1.49 < face.center.z < 1.70 and all(p.z > hem and abs(p.x) < .43 for p in pts):
            face.material_index = len(body.data.materials)-1
        if male and abs(face.center.x) > .14 and 1.36 < face.center.z < 1.61 and min(p.z for p in pts) < 1.47:
            face.material_index = 0
    transforms,delta = stance(rig,boxing,pose)
    for key,o in layers.items():
        arm = o.find_armature()
        if arm:
            for p in arm.pose.bones:
                p.rotation_mode='QUATERNION'
                p.rotation_quaternion=delta[p.name]
        else:
            joint = 'Head' if key=='headgear' else key.split('-')[0].title()+'Hand'
            if 'saber' in key:
                # Restore equipment units about Hand exactly as in fit_hand_props.
                # Source GLBs are authored about A's left and right hand origins.
                left = joint == 'LeftHand'
                pivot = V((-1.148791432,-.092714995,2.767477274) if left else (1.156397700,-.083989710,2.759865761))
                o.matrix_world = Matrix.Translation(pivot) @ Matrix.Scale(2.5253/.9074,4) @ Matrix.Translation(-pivot) @ o.matrix_world
                grip_cover(o,joint)
                if not male:
                    o.matrix_world = Matrix.Translation((-.082 if left else .089,.099,-.047)) @ o.matrix_world
            o.matrix_world = transforms[joint] @ o.matrix_world
    bpy.context.view_layer.update()
    # Tuck the bent ankle inside the rigid shoe. Keep this corrective
    # separate from the imported shape keys and fade out above the collar.
    posed = vertices(body)
    tuck = body.shape_key_add(name='Ankle fit',from_mix=False)
    for v,world in zip(body.data.vertices,posed):
        if not .12 < v.co.z < .43: continue
        side = 'Right' if v.co.x > 0 else 'Left'
        foot = transforms[side+'Foot']
        q = foot.inverted() @ world
        weight = min(1,max(0,(.39-q.z)/.145))
        x = .45 if style=='female' else .40
        center = V((x if v.co.x > 0 else -x,-.055 if style=='female' else -.105,q.z))
        inset = min(1,max(0,(.29-q.z)/.075))
        offset = (center-q)*(.11+.42*inset) + V((.017 if side=='Right' else -.009,.018,0))
        if style=='male':
            # Center the shin in the asymmetric opening without collapsing it.
            offset = (center-q)*.12 + V((.009,.016,0))
            if side=='Left':
                # The rear panel is shallower on this side. Only tighten the
                # part below the rim; translating it alone clips the tongue.
                center.x, center.y = -.371, -.066
                inset = min(1,max(0,(.32-q.z)/.09))
                offset = (center-q)*(.12+.29*inset) + V((.027,.025,0))
        shift = foot.to_3x3() @ (offset*weight)
        skin = sum((transforms[body.vertex_groups[g.group].name].to_3x3()*g.weight for g in v.groups),Matrix.Identity(3)*0)
        tuck.data[v.index].co += skin.inverted_safe() @ shift
    tuck.value = 1
    if not boxing:
        # Open the inside of the grip morph around the shared prop. Keep the
        # skeleton and the outer knuckle silhouette at the approved pose.
        fit = body.shape_key_add(name='Grip clearance',from_mix=False)
        for side,s in SIDES:
            hand = transforms[side+'Hand']
            inv = hand.inverted()
            origin = V((s*(1.335 if s<0 else 1.339),0,2.728))
            if not male:
                origin += V((-.082 if s<0 else .089,.099,-.047))
            prop = layers[side.lower()+'-saber']
            grip = BVHTree.FromPolygons([inv @ p for p in vertices(prop)],
                                         [f.vertices[:] for f in prop.data.polygons])
            points = [inv @ p for p in posed]
            faces = [f.vertices[:] for f in body.data.polygons if (points[f.vertices[0]]-origin).length < .4]
            # Keep split UV vertices together while fitting the inner fingers.
            welded = {}
            root = {k:welded.setdefault(tuple(round(x,5) for x in points[k]),k)
                    for face in faces for k in face}
            faces = [tuple(root[k] for k in face) for face in faces]
            changed = set()
            for k in welded.values():
                p = points[k]
                q = p-origin
                if not -.205 < q.y < .066: continue
                radial = V((q.x,0,q.z))
                radius = .045 + .009*min(1,max(0,(-q.y-.115)/.042))
                if radial.length >= radius: continue
                p += radial.normalized()*radius-radial
                changed.add(k)

            # A wide triangle can still bridge the cavity. Push its corners
            # together along the shortest direction away from the grip axis.
            def nearest(a,b):
                edge = b-a
                return a + edge*min(1,max(0,-a.dot(edge)/max(1e-10,edge.length_squared)))
            # Relax tight folds at the thumb before the last clearance pass.
            neighbors = {}
            for face in faces:
                for k in face: neighbors.setdefault(k,set()).update(face)
            for step in range(40):
                if step < 4:
                    relaxed = {k:points[k].lerp(sum((points[j] for j in neighbors[k]),V())/len(neighbors[k]),.5)
                               for k in changed}
                    for k,p in relaxed.items(): points[k] = p
                if step == 4:
                    # Keep the short thumb pad curled around the near side.
                    for k in welded.values():
                        q = inv @ posed[k] - origin
                        weight = max(0,1-((q.x/.046)**2+((q.y-.004)/.032)**2+((q.z+.035)/.043)**2))
                        if weight:
                            target = origin + V((q.x+s*.012,q.y,min(-.049,q.z-.021)))
                            points[k] = points[k].lerp(target,min(1,weight*1.4))
                            changed.add(k)
                hits = BVHTree.FromPolygons(points,faces).overlap(grip)
                if not hits and step < 4: continue
                if not hits: break
                moves = {}
                for i in sorted({i for i,j in hits}):
                    ring = [points[k]-origin for k in faces[i]]
                    for p in ring: p.y = 0
                    edges = zip(ring,ring[1:]+ring[:1])
                    direction = min((nearest(a,b) for a,b in edges),key=lambda p:p.length).normalized()
                    if direction.dot(sum(ring,V())) < 0: direction.negate()
                    for k in faces[i]: moves[k] = moves.get(k,V()) + direction
                for k,direction in moves.items():
                    points[k] += direction.normalized()*.002
                    changed.add(k)
            else:
                raise ValueError('Unresolved grip crossing: '+style+side)
            for k,j in root.items():
                if j not in changed: continue
                v = body.data.vertices[k]
                shift = hand.to_3x3() @ (points[j] - inv @ posed[k])
                skin = sum((transforms[body.vertex_groups[g.group].name].to_3x3()*g.weight for g in v.groups),Matrix.Identity(3)*0)
                fit.data[k].co += skin.inverted_safe() @ shift
        fit.value = 1
    bpy.context.view_layer.update()
    for p in rig.pose.bones:
        assert (p.head-transforms[p.name]@p.bone.head_local).length < .0001,p.name
    return layers,delta


def vertices(o):
    obj=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return [obj.matrix_world@v.co for v in obj.data.vertices]


def render(label,layers,delta,res,views,save,frame_height=None,mirror=1):
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    scene.cycles.samples=6 if res<600 else 32
    scene.cycles.max_bounces=1
    scene.cycles.sample_clamp_indirect=1.0
    scene.cycles.use_denoising=False
    scene.render.resolution_x=scene.render.resolution_y=res
    scene.render.resolution_percentage=100
    scene.world=bpy.data.worlds.new('Studio')
    scene.world.color=(.14,.17,.2)
    scene.render.film_transparent=True
    scene.render.image_settings.color_mode='RGBA'
    def aim(obj,point):
        obj.rotation_euler=(point-obj.location).to_track_quat('-Z','Y').to_euler()
    lo=min(v.z for v in vertices(layers['shoes']))
    hi=lo+frame_height if frame_height else max(v.z for o in layers.values() for v in vertices(o))
    center=V((0,0,(lo+hi)/2))
    for loc,power in [((4,4,6),550),((-3,3,4),260),((0,-4,5),640)]:
        bpy.ops.object.light_add(type='AREA',location=loc)
        light=bpy.context.object
        light.data.energy=power
        light.data.size=4
        aim(light,center)
    bpy.ops.object.camera_add()
    cam=scene.camera=bpy.context.object
    cam.data.type='ORTHO'
    cam.data.ortho_scale=(hi-lo)*1.095
    for view,angle in [('front',0),('quarter',45),('side',90),('back',180),('top',0)]:
        if view not in views:continue
        t=mirror*angle*pi/180
        cam.location=center+ (V((0,0,8)) if view=='top' else V((8*sin(t),8*cos(t),0)))
        aim(cam,center)
        scene.render.filepath=str(Path(label+'-'+view+'.png').resolve())
        bpy.ops.render.render(write_still=True)
    if save:
        Path(label+'.json').write_text(json.dumps({'groundOffsetZ':-lo,'restDeltaWXYZ':{k:list(q) for k,q in delta.items()}},indent=2)+'\n')
        bpy.ops.wm.save_as_mainfile(filepath=str(Path(label+'.blend').resolve()),compress=True)
    if 'headgear' in layers:
        def tree(o):return BVHTree.FromPolygons(vertices(o),[p.vertices[:] for p in o.data.polygons])
        head=tree(layers['headgear'])
        print(label,[len(head.overlap(tree(layers[k]))) for k in ('left-glove','right-glove')],file=log)


def jab_sheet(res=896):
    punch_sheet('jab-v2', res)


def cross_sheet(res=896):
    punch_sheet('cross-v1', res)


def hook_sheet(res=896):
    punch_sheet('lead-hook-v1', res)


def rear_hook_sheet(res=896):
    punch_sheet('rear-hook-v1', res)


def punch_sheet(folder, res):
    global log
    prefix = {'jab-v2':'', 'cross-v1':'cross-', 'lead-hook-v1':'hook-', 'rear-hook-v1':'rear-hook-'}[folder]
    Path(folder).mkdir(exist_ok=True)
    with open('info','w') as log:
        for style in ('male','female'):
            for guard, mirror in [('orthodox',1),('southpaw',-1)]:
                for phase in JAB:
                    key = prefix+phase if phase != 'base' else phase
                    layers,delta = load(style,'boxing',(key,mirror))
                    if phase == 'base':
                        height = max(v.z for v in vertices(layers['headgear'])) - min(v.z for v in vertices(layers['shoes']))
                    label = f'{folder}/{style}-{guard}-boxing-{phase}'
                    render(label,layers,delta,res,('front','quarter','side'),True,height,mirror)


def run(styles,modes,res=384,views=('front','quarter','side','back','top'),save=False):
    global log
    with open('info','w') as log:
        for style in styles:
            for mode in modes:
                render(style+'-'+mode,*load(style,mode),res,views,save)
