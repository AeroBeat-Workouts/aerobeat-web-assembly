"""Derrick review: real clothing, current hand targets/props, recorded-retarget motion.
Private Blender authoring previews, NOT game footage or physical Quest proof.
Uses original GLB coverage; never masks hands or changes original Basis/rig/props.
"""
from mathutils import Quaternion
DRESSED_C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
def dressed_matrix(values):return Matrix([values[i:i+4] for i in range(0,16,4)]).transposed()
def dressed_key(points):return tuple(sorted(tuple(round(c,4) for c in p) for p in points))
def prepare_dressed_review():
    result={};source=R/'dressed-inputs'
    transparent=bpy.data.materials.new('Review-only native coverage');transparent.use_nodes=True
    nodes=transparent.node_tree.nodes;nodes.clear();surface=nodes.new('ShaderNodeBsdfTransparent');output=nodes.new('ShaderNodeOutputMaterial');transparent.node_tree.links.new(surface.outputs[0],output.inputs['Surface'])
    for sex,original in BODIES.items():
        meta=json.loads((source/(sex+'-rig.json')).read_text())
        root=bpy.data.objects.new('ReviewRoot-'+sex,None);bpy.context.collection.objects.link(root)
        rig=original['rig'].copy();rig.data=original['rig'].data.copy();bpy.context.collection.objects.link(rig);rig.parent=root;rig.matrix_world=original['rig'].matrix_world.copy()
        body=original['mesh'].copy();body.data=original['mesh'].data.copy();bpy.context.collection.objects.link(body);body.parent=rig;body.matrix_world=original['mesh'].matrix_world.copy()
        for modifier in body.modifiers:
            if modifier.type=='ARMATURE':modifier.object=rig
        hidden={dressed_key(triangle) for triangle in meta['hiddenRestTriangles']};count=0
        body.data.materials.append(transparent);slot=len(body.data.materials)-1
        for face in body.data.polygons:
            if dressed_key([body.matrix_world@body.data.vertices[i].co for i in face.vertices]) in hidden:face.material_index=slot;count+=1
        assert count==meta['hiddenTriangleCount'],(sex,'native coverage did not match unchanged rest',count,meta['hiddenTriangleCount'])
        garments=[]
        for kind in ('shirt','shorts','shoes'):
            before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(source/('ghost-'+sex+'-'+kind+'-meshy-001.glb')));created=set(bpy.data.objects)-before
            meshes=[o for o in created if o.type=='MESH' and len(o.data.polygons)>0]
            for obj in meshes:
                world=obj.matrix_world.copy();obj.parent=rig;obj.matrix_world=world
                for modifier in obj.modifiers:
                    if modifier.type=='ARMATURE':modifier.object=rig
                garments.append(obj)
            for obj in created-set(meshes):bpy.data.objects.remove(obj,do_unlink=True)
        props={};rest={}
        sources={'LeftHand-saber':(FIT_PROPS[sex]['Left']['preview'],'LeftHand'),'RightHand-saber':(FIT_PROPS[sex]['Right']['preview'],'RightHand'),'LeftHand-glove':(FIT_PROPS[sex]['Left']['glove'],'LeftHand'),'RightHand-glove':(FIT_PROPS[sex]['Right']['glove'],'RightHand')}
        sources.update({key:(obj,'Head' if key=='headgear' else key) for key,obj in FITTED_GEAR[sex].items()})
        for key,(original_prop,joint) in sources.items():
            obj=original_prop.copy();bpy.context.collection.objects.link(obj);obj.parent=root;obj.matrix_world=original_prop.matrix_world.copy();props[key]=(obj,joint);rest[key]=original_prop.matrix_world.copy()
        parents={child:i for i,node in enumerate(meta['nodes']) for child in node.get('children',[])}
        result[sex]=dict(root=root,rig=rig,body=body,garments=garments,props=props,propRest=rest,meta=meta,parents=parents,rigRest=original['rig'].matrix_world.copy(),clips={mode:json.loads((source/(sex+'-'+mode+'.json')).read_text()) for mode in ('flow','boxing')})
        print('DRESSED_SETUP',sex,'actual covered body triangles',count,'garments',len(garments),'joints',len(rig.data.bones))
    return result

def apply_dressed_frame(data,mode,index):
    frame=data['clips'][mode]['frames'][index];nodes=data['meta']['nodes'];cache={}
    def world(i):
        if i in cache:return cache[i]
        node=nodes[i]
        if 'matrix' in node:translation,rotation,scale=dressed_matrix(node['matrix']).decompose()
        else:
            translation=Vector(node.get('translation',(0,0,0)));q=node.get('rotation',(0,0,0,1));rotation=Quaternion((q[3],q[0],q[1],q[2]));scale=Vector(node.get('scale',(1,1,1)))
        q=frame['rotations'].get(node.get('name'))
        if q is not None:rotation=Quaternion((q[3],q[0],q[1],q[2])).normalized()
        local=Matrix.LocRotScale(translation,rotation,scale);parent=data['parents'].get(i);cache[i]=world(parent)@local if parent is not None else local;return cache[i]
    skin={nodes[node]['name']:DRESSED_C@world(node)@dressed_matrix(inverse)@DRESSED_C.inverted() for node,inverse in zip(data['meta']['joints'],data['meta']['inverseBind'])}
    rig=data['rig'];r0=data['rigRest'];targets={bone.name:r0.inverted()@skin[bone.name]@r0@bone.matrix_local for bone in rig.data.bones}
    for bone in rig.data.bones:
        basis=bone.matrix_local.inverted()@targets[bone.name]
        if bone.parent:basis=bone.matrix_local.inverted()@bone.parent.matrix_local@targets[bone.parent.name].inverted()@targets[bone.name]
        rig.pose.bones[bone.name].matrix_basis=basis
    data['root'].location=Vector(g2b(frame['rootTranslation']));data['root'].scale=(frame['scale'],)*3
    for key in data['body'].data.shape_keys.key_blocks:key.value=1. if key.name==('grip' if mode=='flow' else 'fist') else 0.
    active=[data['body']]+data['garments']
    for key,(obj,joint) in data['props'].items():
        if not obj.find_armature():obj.matrix_basis=skin[joint]@data['propRest'][key]
        if (mode=='flow' and (key.endswith('saber') or key in ('LeftLeg','RightLeg'))) or (mode=='boxing' and not key.endswith('saber')):active.append(obj)
    bpy.context.view_layer.update()
    residual=max(abs(rig.pose.bones[name].matrix[row][column]-target[row][column]) for name,target in targets.items() for row in range(4) for column in range(4))
    assert residual<1e-4,('pose conversion mismatch',residual)
    facing=skin['Hips'].to_3x3()@Vector((0,1,0));facing.z=0;facing.normalize()
    return active,facing,frame

def dressed_bounds(objects):
    points=[];graph=bpy.context.evaluated_depsgraph_get()
    for obj in objects:
        evaluated=obj.evaluated_get(graph);mesh=evaluated.to_mesh();points.extend(evaluated.matrix_world@v.co for v in mesh.vertices);evaluated.to_mesh_clear()
    lo=Vector(tuple(min(p[i] for p in points) for i in range(3)));hi=Vector(tuple(max(p[i] for p in points) for i in range(3)));return lo,hi

def render_dressed_static(probe=False):
    for sex,data in DRESSED.items():
        for mode in ('flow','boxing'):
            active,facing,frame=apply_dressed_frame(data,mode,120);lo,hi=dressed_bounds(active);center=(lo+hi)/2;span=max(hi-lo)*1.15
            right=facing.cross(Vector((0,0,1)))
            views={'front':facing*3+Vector((0,0,.12)),'threeq':facing*2.5+right*1.8+Vector((0,0,.65)),'side':right*3+Vector((0,0,.12))}
            if probe:views={'front':views['front']}
            render_prod(active,center,span,'v46kl/dressed-equipped-pass1/'+sex+'-'+mode,res=1024,up=(0,0,1),views=views)
            print('DRESSED_STILL',sex,mode,'songMs',frame['songMs'],'span',span)
            if probe:return

def render_dressed_loops():
    scene=bpy.context.scene;old_samples=scene.cycles.samples;scene.cycles.samples=8
    for sex,data in DRESSED.items():
        for mode in ('flow','boxing'):
            # Full12s input interval sampled at10fps. Fixed camera, actual recorded poses.
            indices=list(range(0,len(data['clips'][mode]['frames']),3));all_lo=[];all_hi=[]
            for i in indices[::5]:
                active,facing,_=apply_dressed_frame(data,mode,i);lo,hi=dressed_bounds(active);all_lo.append(lo);all_hi.append(hi)
            lo=Vector(tuple(min(p[k] for p in all_lo) for k in range(3)));hi=Vector(tuple(max(p[k] for p in all_hi) for k in range(3)));center=(lo+hi)/2;span=max(hi-lo)*1.2
            active,facing,_=apply_dressed_frame(data,mode,120);camera=facing*3+facing.cross(Vector((0,0,1)))*.8+Vector((0,0,.35))
            for n,i in enumerate(indices):
                active,_,frame=apply_dressed_frame(data,mode,i)
                render_prod(active,center,span,'v46kl/dressed-equipped-pass1/'+sex+'-'+mode+'/frames',res=640,tag='frame-'+str(n).zfill(4)+'-',up=(0,0,1),views={'front':camera})
            print('DRESSED_LOOP',sex,mode,'frames',len(indices),'fps10; IWER-recorded-retarget authoring preview, not game footage')
    scene.cycles.samples=old_samples

DRESSED=prepare_dressed_review()
render_dressed_static(probe=True)
