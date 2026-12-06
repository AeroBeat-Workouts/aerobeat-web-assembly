"""CPU Blender preparation of the actual TRELLIS master; all outputs are derived.
Run with blender -b -t 8 --python SCRIPT -- inspect|build INPUT OUTPUT [TEMPLATE].
The inspection previews choose the longest bounding-box axis provisionally; the
build alignment is specified only after those actual renders are reviewed.
"""
import argparse
import json
import math
from pathlib import Path
import sys
import bpy
from mathutils import Vector


def bounds(obj):
    return [[min(v.co[k] for v in obj.data.vertices) for k in range(3)],
            [max(v.co[k] for v in obj.data.vertices) for k in range(3)]]


def setup_scene():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 12
    scene.cycles.use_denoising = False  # Installed ARM Blender lacks OIDN.
    scene.render.resolution_x = 512
    scene.render.resolution_y = 640
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 8
    scene.world.color = (0.25, 0.25, 0.25)
    scene.view_settings.view_transform = 'Standard'
    return scene


def clay(obj):
    mat = bpy.data.materials.new('Solid cyan geometry inspection — no maps')
    mat.diffuse_color = (0.12, 0.65, 0.72, 1)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (0.12, 0.65, 0.72, 1)
    bsdf.inputs['Roughness'].default_value = .7
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    for face in obj.data.polygons:
        face.use_smooth = True


def previews(obj, output, up_axis=None, prefix='view'):
    scene = bpy.context.scene
    lo, hi = bounds(obj)
    center = Vector([(a + b) / 2 for a, b in zip(lo, hi)])
    extents = [b-a for a, b in zip(lo, hi)]
    axis = max(range(3), key=lambda k: extents[k]) if up_axis is None else up_axis
    up = Vector([int(k == axis) for k in range(3)])
    horizontal = Vector([int(k == (axis + 1) % 3) for k in range(3)])
    other = up.cross(horizontal)
    height = max(extents)
    camera_data = bpy.data.cameras.new('Inspection camera')
    camera = bpy.data.objects.new('Inspection camera', camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera_data.type = 'ORTHO'
    camera_data.ortho_scale = height * 1.2
    camera_data.clip_end = 100
    lights = []
    for name, direction, energy, size in [
            ('key', horizontal + other + up*2, 650, 3),
            ('fill', -horizontal + other + up, 400, 3),
            ('rim', -other + up, 500, 2)]:
        data = bpy.data.lights.new(name, 'AREA')
        data.energy = energy
        data.shape = 'DISK'
        data.size = size * height
        light = bpy.data.objects.new(name, data)
        scene.collection.objects.link(light)
        light.location = center + direction.normalized() * height * 2.5
        light.rotation_euler = (center-light.location).to_track_quat('-Z', 'Y').to_euler()
        lights.append(light)
    cameras = []
    for index in range(8):
        angle = index * math.pi / 4
        direction = horizontal * math.cos(angle) + other * math.sin(angle)
        camera.location = center + direction * height * 2.5 + up * height * .12
        camera.rotation_euler = (center-camera.location).to_track_quat('-Z', 'Y').to_euler()
        # The look-at local Y is upright only for world Z. Force image-up to the
        # measured provisional axis for other raw coordinate systems.
        forward = (center-camera.location).normalized()
        right = forward.cross(up).normalized()
        image_up = right.cross(forward).normalized()
        from mathutils import Matrix
        camera.rotation_euler = Matrix((right, image_up, -forward)).transposed().to_euler()
        path = output / f'{prefix}-{index:02d}.png'
        scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        cameras.append({'image': path.name, 'position': list(camera.location),
                        'azimuth_degrees': index*45})
    for item in [camera, *lights]:
        bpy.data.objects.remove(item, do_unlink=True)
    return {'bounds': [lo, hi], 'extent': extents, 'provisional_up_axis': axis,
            'vertices': len(obj.data.vertices), 'triangles': len(obj.data.polygons),
            'cameras': cameras}


def activate(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def decimate(obj, target):
    if obj.data.users > 1:
        obj.data = obj.data.copy()
    activate(obj)
    obj.data.calc_loop_triangles()
    before = len(obj.data.loop_triangles)
    mod = obj.modifiers.new(f'Derived review budget {target}', 'DECIMATE')
    mod.ratio = min(1., target / before)
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.calc_loop_triangles()
    count = len(obj.data.loop_triangles)
    if count > target:
        mod = obj.modifiers.new('Strict budget correction', 'DECIMATE')
        mod.ratio = (target-4)/count
        mod.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.calc_loop_triangles()
    return {'before': before, 'after': len(obj.data.loop_triangles), 'target': target}


def cleanup(obj):
    import bmesh
    bm=bmesh.new();bm.from_mesh(obj.data)
    before=(len(bm.verts),len(bm.faces))
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.0001)
    bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=.00001)
    loose=[v for v in bm.verts if not v.link_faces]
    if loose:bmesh.ops.delete(bm,geom=loose,context='VERTS')
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if bm.calc_volume(signed=True)<0:
        bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
    bm.to_mesh(obj.data);bm.free();obj.data.update()
    return {'before_vertices':before[0],'before_faces':before[1],
            'after_vertices':len(obj.data.vertices),'after_faces':len(obj.data.polygons)}


def rig_segments(source=False):
    # Conventional heat bones are only offline tools. GLB uses exact canonical
    # affine palette from the renderer, not Blender's normalized bone matrices.
    specs = [((0,2.74,0),(0,3.15,0)), ((0,2.50,0),(0,2.74,0)),
             ((0,1.65,0),(0,2.50,0)), ((0,1.38,0),(0,1.65,0))]
    for sign in [-1,1]:
        knee, ankle = (.35,.49) if source else (.20,.20)
        specs.extend([((sign*.20,1.38,0),(sign*knee,.72,0)),
                      ((sign*knee,.72,0),(sign*ankle,0,0)),
                      ((sign*ankle,0,0),(sign*ankle,-.12,-.22))])
    for sign in [-1,1]:
        shoulder = (sign*.335,2.4,0)
        elbow = (sign*(.61 if source else .60),1.96 if source else 1.92,0)
        hand = (sign*(.80 if source else .72),1.42 if source else 1.39,0)
        specs.extend([(shoulder,elbow),(elbow,hand),
                      (hand,(hand[0]+sign*.02,hand[1]-.17,0))])
    return specs


def segment_matrix(segment):
    from mathutils import Matrix
    head, tail = map(Vector, segment)
    along = tail-head
    y = along.normalized()
    z = Vector((0,0,1))
    if abs(y.dot(z))>.95:
        z = Vector((1,0,0))
    x = y.cross(z).normalized()
    z = x.cross(y).normalized()
    matrix = Matrix((x, along, z)).transposed().to_4x4()
    matrix.translation = head
    return matrix


def allowed_chain(p, source=False):
    x,y,z = p
    ax = abs(x)
    arm = 10 if x<0 else 13
    leg = 4 if x<0 else 7
    # Anatomical regions isolate hanging arms from pelvis/thighs before pruning.
    if y<1.10 or (y<1.25 and ax<.60) or (y<1.8 and ax<.40):
        return [2,3,leg,leg+1,leg+2] if y>1.25 else [3,leg,leg+1,leg+2]
    if y>2.72:
        return [0,1]
    if y>2.50 and ax<.25:
        return [0,1,2]
    # Torso boundaries taper from hip to armpit; shoulder caps belong to arms.
    limit = .32 if y>2.25 else .34
    if ax<limit:
        return [1,2,3]
    return [arm,arm+1,arm+2,2] if y>2.25 else [arm,arm+1,arm+2]


def prune_weights(obj, source=False):
    groups = {g.index:int(g.name.split('-')[-1]) for g in obj.vertex_groups
              if g.name.startswith('actor-part-')}
    out = []
    fallback = 0
    rigid = [0,0]
    segments = rig_segments(source)
    for vertex in obj.data.vertices:
        p = vertex.co
        allowed = allowed_chain(p, source)
        candidates = [(groups[g.group], g.weight) for g in vertex.groups
                      if g.group in groups and groups[g.group] in allowed and g.weight>1e-8]
        # Distal hand geometry, including fingers, is rigid; not global proximity.
        arm = 10 if p.x<0 else 13
        wrist = Vector(segments[arm+2][0])
        direction = (Vector(segments[arm+2][1])-wrist).normalized()
        if arm+2 in allowed and (p-wrist).dot(direction)>-.10 and abs(p.x)>.62:
            candidates = [(arm+2,1.)]
            rigid[int(p.x>0)] += 1
        if not candidates:
            # Disconnected tiny surfaces can receive no heat solution. A local
            # chain-only segment fallback cannot jump across hips/arms.
            fallback += 1
            distances=[]
            for j in allowed:
                a,b=map(Vector,segments[j]); d=b-a
                t=max(0.,min(1.,(p-a).dot(d)/d.length_squared))
                distances.append(((p-(a+d*t)).length_squared,j))
            candidates=[(min(distances)[1],1.)]
        candidates.sort(key=lambda pair:-pair[1])
        candidates=candidates[:4]
        total=sum(w for j,w in candidates)
        candidates=[(j,w/total) for j,w in candidates]
        while len(candidates)<4:
            candidates.append((candidates[0][0],0.))
        out.append(candidates)
    return out, {'unweighted_chain_fallback':fallback,'rigid_hand_vertices':rigid}


def set_groups(obj, weights):
    obj.vertex_groups.clear()
    groups=[obj.vertex_groups.new(name=f'actor-part-{j}') for j in range(16)]
    for i,row in enumerate(weights):
        for j,w in row:
            if w>0:
                groups[j].add([i],w,'REPLACE')


def heat_and_fit(obj):
    source, target = rig_segments(True), rig_segments(False)
    data=bpy.data.armatures.new('Offline heat bones')
    arm=bpy.data.objects.new('Offline heat bones — not exported',data)
    bpy.context.scene.collection.objects.link(arm)
    activate(arm)
    bpy.ops.object.mode_set(mode='EDIT')
    bones=[]
    for j,(head,tail) in enumerate(source):
        bone=data.edit_bones.new(f'actor-part-{j}')
        bone.head=head;bone.tail=tail
        bones.append(bone)
    parents={0:1,1:2,2:3,4:3,5:4,6:5,7:3,8:7,9:8,10:2,11:10,12:11,13:2,14:13,15:14}
    for child,parent in parents.items():
        bones[child].parent=bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    # Actual trial002: direct heat solve on decimated TRELLIS topology failed
    # with zero assigned vertices. A closed voxel proxy is used ONLY for heat;
    # original derived surface positions/topology are not remeshed or baked.
    proxy=obj.copy();proxy.data=obj.data.copy()
    bpy.context.scene.collection.objects.link(proxy)
    proxy.name='Closed offline weight proxy — never exported'
    activate(proxy)
    # Installed ARM Blender has no OpenVDB (sphere control also failed).
    # The existing SMOOTH octree modifier uses Blender dual contouring instead.
    remesh=proxy.modifiers.new('Closed heat proxy — supported octree','REMESH')
    remesh.mode='SMOOTH'
    remesh.octree_depth=8
    remesh.scale=.9
    remesh.use_remove_disconnected=True
    remesh.threshold=.01
    remesh.use_smooth_shade=True
    bpy.ops.object.modifier_apply(modifier=remesh.name)
    cleanup(proxy)
    proxy_vertices=len(proxy.data.vertices)
    bpy.ops.object.select_all(action='DESELECT')
    proxy.select_set(True);arm.select_set(True)
    bpy.context.view_layer.objects.active=arm
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    proxy_assigned=sum(bool(v.groups) for v in proxy.data.vertices)
    if not proxy_assigned:
        raise RuntimeError('Actual Blender closed-proxy bone heat assigned no vertices')
    for j in range(16):obj.vertex_groups.new(name=f'actor-part-{j}')
    activate(obj)
    transfer=obj.modifiers.new('Closed-proxy bone heat weights only','DATA_TRANSFER')
    transfer.object=proxy
    transfer.use_vert_data=True
    transfer.data_types_verts={'VGROUP_WEIGHTS'}
    transfer.vert_mapping='POLYINTERP_NEAREST'
    transfer.layers_vgroup_select_src='ALL'
    transfer.layers_vgroup_select_dst='NAME'
    bpy.ops.object.modifier_apply(modifier=transfer.name)
    assigned=sum(bool(v.groups) for v in obj.data.vertices)
    if not assigned:raise RuntimeError('Actual Blender heat-weight transfer assigned no vertices')
    bpy.data.objects.remove(proxy,do_unlink=True)
    weights, stats=prune_weights(obj,source=True)
    transforms=[segment_matrix(b) @ segment_matrix(a).inverted() for a,b in zip(source,target)]
    for vertex,row in zip(obj.data.vertices,weights):
        original=vertex.co.copy()
        vertex.co=sum(((transforms[j] @ original)*w for j,w in row),Vector())
    obj.parent=None
    for mod in list(obj.modifiers):
        if mod.type=='ARMATURE': obj.modifiers.remove(mod)
    obj.data.update()
    set_groups(obj,weights)
    # Keep an inspectable conventional target armature in the .blend only.
    activate(arm)
    bpy.ops.object.mode_set(mode='EDIT')
    for j,(head,tail) in enumerate(target):
        data.edit_bones[f'actor-part-{j}'].head=head
        data.edit_bones[f'actor-part-{j}'].tail=tail
    bpy.ops.object.mode_set(mode='OBJECT')
    arm.hide_render=True
    return {'method':'Blender ARMATURE_AUTO bone heat, chain constraints, 3D rest-fit',
            'heat_assigned_vertices':assigned, 'closed_heat_proxy_vertices':proxy_vertices,
            'closed_heat_proxy_assigned':proxy_assigned, 'proxy_method':'SMOOTH octree depth 8',
            'source_segments':source,
            'target_segments':target, **stats}


def write_glb(obj, weights, template, path):
    import numpy as np
    import struct
    mesh=obj.data
    mesh.update()
    mesh.calc_loop_triangles()
    positions=np.array([v.co[:] for v in mesh.vertices],dtype='<f4')
    normals=np.array([v.normal[:] for v in mesh.vertices],dtype='<f4')
    lengths=np.linalg.norm(normals,axis=1)
    if (lengths<1e-8).any(): raise RuntimeError('Zero geometry normals')
    normals/=lengths[:,None]
    indices=np.array([t.vertices[:] for t in mesh.loop_triangles],
                     dtype='<u4' if len(mesh.vertices)>65535 else '<u2')
    joints=np.array([[j for j,w in row] for row in weights],dtype='u1')
    values=np.array([[w for j,w in row] for row in weights],dtype='<f4')
    inverse=np.array(template['inverseBindMatrices'],dtype='<f4').reshape((16,16))
    blob=bytearray(); views=[]; accessors=[]
    def add(array,kind,component,target=None):
        while len(blob)%4: blob.append(0)
        raw=array.tobytes()
        view={'buffer':0,'byteOffset':len(blob),'byteLength':len(raw)}
        if target: view['target']=target
        views.append(view);blob.extend(raw)
        accessor={'bufferView':len(views)-1,'componentType':component,
                  'count':int(array.size)//{'VEC3':3,'VEC4':4,'MAT4':16,'SCALAR':1}[kind],
                  'type':kind}
        if kind=='VEC3':
            accessor['min']=array.min(axis=0).tolist();accessor['max']=array.max(axis=0).tolist()
        accessors.append(accessor)
        return len(accessors)-1
    attributes={'POSITION':add(positions,'VEC3',5126,34962),
                'NORMAL':add(normals,'VEC3',5126,34962),
                'JOINTS_0':add(joints,'VEC4',5121,34962),
                'WEIGHTS_0':add(values,'VEC4',5126,34962)}
    index=add(indices,'SCALAR',5125 if indices.dtype.itemsize==4 else 5123,34963)
    ibm=add(inverse,'MAT4',5126)
    while len(blob)%4:blob.append(0)
    binds=template['bindMatrices']
    doc={'asset':{'version':'2.0','generator':'Ghost R5 actual TRELLIS/Blender heat rig'},
         'extensionsUsed':['KHR_materials_unlit'], 'scene':0,
         'scenes':[{'nodes':list(range(17))}],
         'nodes':[{'name':'R5 derived body','mesh':0,'skin':0}]+[
             {'name':f'actor-part-{j}','matrix':binds[j*16:(j+1)*16]} for j in range(16)],
         'meshes':[{'primitives':[{'attributes':attributes,'indices':index,'material':0,'mode':4}]}],
         'skins':[{'joints':list(range(1,17)),'inverseBindMatrices':ibm}],
         'materials':[{'name':'Cyan zero-map body','extensions':{'KHR_materials_unlit':{}},
                       'pbrMetallicRoughness':{'baseColorFactor':[.12,.85,.92,1],
                                              'metallicFactor':0,'roughnessFactor':1}}],
         'buffers':[{'byteLength':len(blob)}],'bufferViews':views,'accessors':accessors}
    text=json.dumps(doc,separators=(',',':')).encode()
    text+=b' '*((-len(text))%4)
    result=(struct.pack('<III',0x46546c67,2,28+len(text)+len(blob))+
            struct.pack('<II',len(text),0x4e4f534a)+text+
            struct.pack('<II',len(blob),0x004e4942)+blob)
    path.write_bytes(result)
    return {'file':path.name,'bytes':len(result),'vertices':len(positions),
            'triangles':int(indices.size)//3,'bounds':[positions.min(axis=0).tolist(),positions.max(axis=0).tolist()]}


def build(obj,args):
    import numpy as np
    template=json.loads(args.template.read_text())
    raw=bounds(obj)
    # Reviewed eight actual views: raw +Z up, -Y front; transform is a rotation
    # (det +1), NOT reflection. Canonical +Y up/-Z forward, no presentation offset.
    center_x=(raw[0][0]+raw[1][0])/2
    center_depth=(raw[0][1]+raw[1][1])/2
    scale=3.42/(raw[1][2]-raw[0][2])
    for v in obj.data.vertices:
        x,y,z=v.co
        v.co=(-(x-center_x)*scale,(z-raw[0][2])*scale-.22,(y-center_depth)*scale)
    obj.data.update()
    report={'raw_bounds':raw,'raw_up':'+Z','raw_front':'-Y',
            'canonical_up':'+Y','canonical_front':'-Z','rotation':'(-x,z,y)',
            'scale':scale,'canonical_floor':-.22,'raw_master_changed':False}
    report['high_decimation']=decimate(obj,150000)
    report['high_cleanup']=cleanup(obj)
    obj.name='R5 high derived heat-rigged body'
    report['rig']=heat_and_fit(obj)
    weights,stats=prune_weights(obj)
    set_groups(obj,weights)
    report['high_weights']=stats
    report['high']=write_glb(obj,weights,template,args.output/'high.glb')
    # Mesh positions, normals and skin streams are evaluated directly, not the
    # Blender armature exporter: its scaled hierarchical binds are incompatible.
    obj.hide_render=True
    low=obj.copy();low.data=obj.data.copy()
    bpy.context.scene.collection.objects.link(low)
    low.name='R5 low derived heat-rigged body'
    low.hide_render=False
    # Actual trial004 hit Blender collapse's nonmanifold reduction floor at
    # 47,257 triangles. Rebuild ONLY this derived VR surface with supported
    # octree remesh, retaining the unreconstructed high and whole raw master.
    activate(low)
    remesh=low.modifiers.new('VR manifold surface from actual high','REMESH')
    remesh.mode='SMOOTH';remesh.octree_depth=8;remesh.scale=.9
    remesh.use_remove_disconnected=True;remesh.threshold=.01
    remesh.use_smooth_shade=True
    bpy.ops.object.modifier_apply(modifier=remesh.name)
    report['low_remesh_cleanup']=cleanup(low)
    low.vertex_groups.clear()
    for j in range(16):low.vertex_groups.new(name=f'actor-part-{j}')
    transfer=low.modifiers.new('High heat weights to VR surface','DATA_TRANSFER')
    transfer.object=obj;transfer.use_vert_data=True
    transfer.data_types_verts={'VGROUP_WEIGHTS'}
    transfer.vert_mapping='POLYINTERP_NEAREST'
    transfer.layers_vgroup_select_src='ALL';transfer.layers_vgroup_select_dst='NAME'
    bpy.ops.object.modifier_apply(modifier=transfer.name)
    report['low_decimation']=decimate(low,5990)
    report['low_cleanup']=cleanup(low)
    low_weights,stats=prune_weights(low)
    set_groups(low,low_weights)
    report['low_weights']=stats
    report['low']=write_glb(low,low_weights,template,args.output/'low.glb')
    (args.output/'build-partial.json').write_text(json.dumps(report,indent=2)+'\n')
    if not report['low']['triangles']<6000:raise RuntimeError('Strict low budget exceeded')
    bpy.context.scene.view_settings.exposure=-1.5
    report['low_preview']=previews(low,args.output,up_axis=1,prefix='low')
    low.hide_render=True;obj.hide_render=False
    report['high_preview']=previews(obj,args.output,up_axis=1,prefix='high')
    obj.hide_render=False;low.hide_render=True
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output/'rig.blend'))
    (args.output/'build.json').write_text(json.dumps(report,indent=2)+'\n')
    print('R5_BUILD_RESULT '+json.dumps(report),flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('mode', choices=['inspect', 'build'])
    parser.add_argument('input', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('template', nargs='?', type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    args.output.mkdir(parents=True, exist_ok=False)
    (args.output / 'run-script.py').write_text(Path(__file__).read_text())
    setup_scene()
    bpy.ops.wm.ply_import(filepath=str(args.input))
    obj = bpy.context.object
    obj.name = 'Actual TRELLIS master — derived working copy'
    clay(obj)
    if args.mode == 'inspect':
        report = previews(obj, args.output, prefix='raw')
        (args.output / 'inspection.json').write_text(json.dumps(report, indent=2)+'\n')
    else:
        if not args.template:
            parser.error('Build requires exact renderer template JSON')
        build(obj, args)


if __name__ == '__main__':
    main()
