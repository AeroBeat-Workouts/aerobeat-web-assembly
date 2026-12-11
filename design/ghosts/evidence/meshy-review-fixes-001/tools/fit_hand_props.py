"""Fit real static props to the actual shaped hands; no proxies or grip thinning.
Saber uses the measured ox93x gameplay/body scale ratio. Gloves remain body-scaled.
"""
import struct
from math import pi
from mathutils import Matrix
FIT_PROPS={}
# Actual cuff/forearm sections at min wrist-outX+.025, then aperture rays.
# shiftY,shiftZ,depthScale,pivotZ: center the cuff and leave .005WU per wall.
# This fits the prop only; the nude Basis/wrist and API topology/UV are untouched.
CUFF_FIT={
    ('male','Right'):(.0168244038,.0576319695,1.3325909065,2.7390484810),
    ('male','Left'):(.0258672070,.0532780886,1.2985242665,2.7405050993),
    ('female','Right'):(.0247227214,.0624649525,1.0765457745,2.6896116734),
    ('female','Left'):(.0245649889,.0656682253,1.1363605522,2.6868755817),
}
folder=R/'fitted';(folder/'saber').mkdir(exist_ok=True);(folder/'gloves').mkdir(exist_ok=True)
def transformed_copy(source,name,transform):
    mesh=source.data.copy();source.data.calc_normals_split()
    source_normals={loop.vertex_index:loop.normal.copy() for loop in source.data.loops}
    normal_matrix=transform.to_3x3().inverted().transposed()
    mesh.transform(transform)
    if transform.to_3x3().determinant()<0: mesh.flip_normals()
    mesh.use_auto_smooth=True
    mesh.normals_split_custom_set([tuple((normal_matrix@source_normals[loop.vertex_index]).normalized()) for loop in mesh.loops])
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj);return obj
def export_prop(obj,path,body,joint,scale,modes):
    # Meshy base maps can be2048 even when the other packed maps are1024.
    # Cap actual export materials without changing retained source images or UVs.
    material=obj.data.materials[0]
    if any(n.type=='TEX_IMAGE' and n.image and max(n.image.size)>1024 for n in material.node_tree.nodes):
        material=material.copy();obj.data.materials[0]=material;scaled={}
        for node in material.node_tree.nodes:
            if node.type!='TEX_IMAGE' or not node.image or max(node.image.size)<=1024: continue
            original=node.image
            if original not in scaled:
                image=original.copy();factor=1024/max(image.size)
                image.scale(max(1,round(image.size[0]*factor)),max(1,round(image.size[1]*factor)));image.pack()
                scaled[original]=image
            node.image=scaled[original]
    bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_image_format='AUTO',export_animations=False,export_skins=False,export_morph=False,export_apply=False,export_normals=True)
    data=path.read_bytes();length=struct.unpack_from('<I',data,12)[0];doc=json.loads(data[20:20+length]);tail=data[20+length:]
    doc['asset'].setdefault('extras',{})['aerobeatProp']=dict(body=body,joint=joint,scale=scale,modes=modes)
    assert len(doc['meshes'])==1 and len(doc['meshes'][0]['primitives'])==1
    encoded=json.dumps(doc,separators=(',',':')).encode();encoded+=b' '*((-len(encoded))%4)
    path.write_bytes(struct.pack('<4sII',b'glTF',2,20+len(encoded)+len(tail))+struct.pack('<I4s',len(encoded),b'JSON')+encoded+tail)
    print('PROP',path.name,'triangles',tris([obj]),'bytes',path.stat().st_size,'joint',joint,'scale',scale)
    # A small editable source scene, without original references or the other body.
    scene=bpy.data.scenes.new(obj.name+'-source');scene.collection.objects.link(obj)
    bpy.data.libraries.write(str(path.with_suffix('.blend')),{scene},fake_user=True,compress=True);bpy.data.scenes.remove(scene)
for sex,d in BODIES.items():
    m=d['mesh'];body='ghost-'+sex+'-meshy-001';FIT_PROPS[sex]={}
    for side in ('Right','Left'):
        f=HAND_FITS[sex][side];w=Vector(f['joint']);sign=1 if side=='Right' else -1
        ratio=2.5253/(.9074 if sex=='male' else .9065)
        rotation=Matrix.Rotation(0 if side=='Right' else pi,4,'Y')
        pivot=Vector((.0014,.055,0))
        contact=Vector((sign*f['hinge'],w.y-.035,f['z']-f['radius']))
        translation=w+(contact-w)/ratio-rotation.to_3x3()@pivot
        transform=Matrix.Translation(translation)@rotation
        saber=transformed_copy(SABER_ATLAS,sex+'-'+side+'-saber',transform)
        export_prop(saber,folder/'saber'/('ghost-'+sex+'-'+side.lower()+'-saber.glb'),body,side+'Hand','equipment',['flow'])
        # Equivalent rest-body preview: enlarge about the actual Hand joint only.
        preview_transform=Matrix.Translation(w)@Matrix.Scale(ratio,4)@Matrix.Translation(-w)
        preview=transformed_copy(saber,sex+'-'+side+'-saber-preview',preview_transform)
        # Original source is a left glove: mirrored geometry makes the right glove.
        # Keep original UVs/PBR; no voxel rebake, floating decals or cyan boost.
        glsrc=PROPS['glove-current'][0]
        ax=.18;ay=.23;az=.19
        rotation_scale=Matrix(((0,0,sign*ax,0),(ay,0,0,0),(0,-az,0,0),(0,0,0,1)))
        center=Vector((w.x+sign*.08,w.y-.025,f['z']-.04))
        dy,dz,depth,pivot_z=CUFF_FIT[(sex,side)]
        cuff_fit=Matrix.Translation(Vector((0,dy,dz)))@Matrix.Translation(Vector((0,0,pivot_z)))@Matrix.Diagonal(Vector((1,1,depth,1)))@Matrix.Translation(Vector((0,0,-pivot_z)))
        glove=transformed_copy(glsrc,sex+'-'+side+'-glove',cuff_fit@Matrix.Translation(center)@rotation_scale@glsrc.matrix_world)
        material=glove.data.materials[0].copy();glove.data.materials[0]=material
        material.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].links[0].from_node.image=GLOVE_BRAND_IMAGES[side]
        export_prop(glove,folder/'gloves'/('ghost-'+sex+'-'+side.lower()+'-glove.glb'),body,side+'Hand','body',['boxing'])
        FIT_PROPS[sex][side]=dict(saber=saber,preview=preview,glove=glove,ratio=ratio)
    # Inspect both right and left hands, not a guessed attachment or proxy.
    for side in ('Right','Left'):
        f=HAND_FITS[sex][side];w=Vector(f['joint']);sign=1 if side=='Right' else -1
        center=w+Vector((sign*.16,0,-.025));props=FIT_PROPS[sex][side]
        for key in m.data.shape_keys.key_blocks: key.value=0.
        m.data.shape_keys.key_blocks['grip'].value=1.;bpy.context.view_layer.update()
        render_prod([m,props['preview']],center,.78,'v46kl/fit-pass4-'+sex+'-'+side.lower(),res=768,tag='saber-',up=(0,0,1),views={'front':(0,3,.2),'palm':(0,.001,-3),'top':(0,.001,3),'threeq':(sign*1.5,2,2)})
        m.data.shape_keys.key_blocks['grip'].value=0.;m.data.shape_keys.key_blocks['fist'].value=1.;bpy.context.view_layer.update()
        render_prod([m,props['glove']],center,.78,'v46kl/fit-pass4-'+sex+'-'+side.lower(),res=768,tag='glove-',up=(0,0,1),views={'front':(0,3,.2),'palm':(0,.001,-3),'top':(0,.001,3),'threeq':(sign*1.5,2,2)})
        m.data.shape_keys.key_blocks['fist'].value=0.
for sex,d in BODIES.items():
    for key in d['mesh'].data.shape_keys.key_blocks: key.value=0.
# Import the two next actual sources for measurement, retaining the persistent scene.
GEAR={}
for name,file in [('headgear','headgear-meshy-remesh-001.glb'),('pad','knee-pad-meshy-remesh-001.glb')]:
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(R/'inputs'/file))
    objects=[o for o in bpy.data.objects if o not in before and o.type=='MESH'];GEAR[name]=objects
    pts=[o.matrix_world@v.co for o in objects for v in o.data.vertices]
    print('GEAR',name,'bounds',[[min(p[i] for p in pts) for i in range(3)],[max(p[i] for p in pts) for i in range(3)]],'triangles',tris(objects))
    for obj in objects: obj.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=str(R/'v46kl-hand-props-fit-pass4.blend'))
