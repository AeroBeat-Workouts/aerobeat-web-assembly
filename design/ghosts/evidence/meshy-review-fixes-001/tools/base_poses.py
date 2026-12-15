"""Static B Contour targets. Run in Blender from meshy-review-fixes-001.
The GLBs remain untouched. Positive Y is forward, Z up. Output quaternions
are parent-relative rest deltas in imported Blender bone space (w,x,y,z).
"""
import bpy, json, sys
from pathlib import Path
from mathutils.bvhtree import BVHTree
sys.path.insert(0, str(Path('tools').resolve()))
from author_reels import V, X, Y, Z, Quaternion, Matrix, SIDES, two_bone, align, sin, cos, pi


def stance(rig, boxing):
    bones = rig.data.bones
    rest = {b.name: b.head_local for b in bones}
    transforms, rotations = {}, {}

    def turn(name, q):
        parent = bones[name].parent
        base = transforms[parent.name] if parent else Matrix.Identity(4)
        pivot = base @ rest[name]
        transforms[name] = Matrix.Translation(pivot) @ q.to_matrix().to_4x4() @ Matrix.Translation(-rest[name])
        rotations[name] = q

    yaw = -.13 if boxing else 0
    turn('Root', Quaternion())
    turn('Hips', Quaternion(Z, yaw*.55))
    for joint in ('Spine', 'Spine1', 'Spine2'):
        turn(joint, Quaternion(Z, yaw) @ Quaternion(X, -.105 if boxing else -.045))
    turn('Neck', Quaternion(X, -.16 if boxing else -.04))
    turn('Head', Quaternion(Z, .075 if boxing else 0) @ Quaternion(X, -.15 if boxing else -.035))
    scale = rest['Neck'].z / 2.88
    style_a = 'male' in rig.name and 'female' not in rig.name
    for prefix, s in SIDES:
        a, b, c = [rest[prefix+k] for k in ('UpLeg', 'Leg', 'Foot')]
        start = transforms['Hips'] @ a
        target = V((s*(.744 if boxing else .525), .035-s*.235 if boxing else .086, c.z/scale+(.154 if boxing else .36))) * scale
        mid, end = two_bone(a,b,c,start,target,V((s*(.44 if boxing else .53),1,0)))
        turn(prefix+'UpLeg',align(b-a,mid-start))
        turn(prefix+'Leg',align(c-b,end-mid))
        foot = Quaternion(Z, -s*(.29 if boxing else .35))
        turn(prefix+'Foot',foot)
        turn(prefix+'ToeBase',foot)
        a,b,c = [rest[prefix+k] for k in ('Arm','ForeArm','Hand')]
        drop = .325 if style_a else .235
        turn(prefix+'Shoulder', Quaternion(Z,yaw+s*(.245 if boxing else .06)) @ Quaternion(Y,s*(drop if boxing else 0)))
        start = transforms[prefix+'Shoulder'] @ a
        if boxing:
            target = V((s*(.24 if style_a else .263),.413-s*.011,2.739-s*.01))*scale
            pole = V((s*.74,-.35,-1))
        else:
            target = V((s*.754,.205,2.224))*scale
            pole = V((-s*.05,-.62,-1)) if style_a else V((s*.14,-.85,-1))
        mid,end = two_bone(a,b,c,start,target,pole)
        upper,lower = align(b-a,mid-start),align(c-b,end-mid)
        axis = (end-mid).normalized()
        if boxing:
            hand = Quaternion(axis,s*(2.52 if style_a else 2.75)) @ lower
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


def load(style,mode):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    boxing = mode=='boxing'
    layers = {}
    for path in sorted(Path('fitted').rglob('ghost-'+style+'-*.glb')):
        key = path.stem[len('ghost-'+style+'-'):].replace('-meshy-001','')
        if key in ('boxing','meshy-001') and (key=='boxing')!=boxing: continue
        if ('glove' in key or key=='headgear') and not boxing: continue
        if 'saber' in key and boxing: continue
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
        w = min(1,max(0,(2.19-p.z)/.18))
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
        start = 1.82 if male else 1.91
        w = min(1,max(0,(p.z-start)/.085))
        if w:
            p.y -= cy
            r = ((p.x/(rx-.031))**2 + (p.y/(ry-.027))**2)**.5
            p.xy *= 1-w*max(0,1-1/r)
            if p.y < 0: p.y *= 1-.18*w
            p.y += cy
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
    # The fitted shorts end at 1.39–1.41. Include the neutral upper-thigh
    # triangles below the old 1.55 cutoff, retaining a band above each hem.
    for face in body.data.polygons:
        pts = [body.data.vertices[i].co for i in face.vertices]
        hem = 1.41 if style == 'female' and abs(face.center.x) < .10 else 1.425
        if 1.49 < face.center.z < 1.70 and all(p.z > hem and abs(p.x) < .43 for p in pts):
            face.material_index = len(body.data.materials)-1
        if male and abs(face.center.x) > .14 and 1.36 < face.center.z < 1.61 and min(p.z for p in pts) < 1.47:
            face.material_index = 0
    transforms,delta = stance(rig,boxing)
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
                pivot = rig.data.bones[joint].head_local
                ratio = 2.5253 / (.9074 if style == 'male' else .9065)
                o.matrix_world = Matrix.Translation(pivot) @ Matrix.Scale(ratio,4) @ Matrix.Translation(-pivot) @ o.matrix_world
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
        offset = (center-q)*.72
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
    bpy.context.view_layer.update()
    for p in rig.pose.bones:
        assert (p.head-transforms[p.name]@p.bone.head_local).length < .0001,p.name
    return layers,delta


def vertices(o):
    obj=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return [obj.matrix_world@v.co for v in obj.data.vertices]


def render(label,layers,delta,res,views,save):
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
    hi=max(v.z for o in layers.values() for v in vertices(o))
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
        t=angle*pi/180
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


def run(styles,modes,res=384,views=('front','quarter','side','back','top'),save=False):
    global log
    with open('info','w') as log:
        for style in styles:
            for mode in modes:
                render(style+'-'+mode,*load(style,mode),res,views,save)
