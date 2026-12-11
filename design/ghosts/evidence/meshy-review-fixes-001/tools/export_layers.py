"""Export the fitted neutral bodies and garments with their own coverage groups.
Run in the live authoring scene. Keep the unmasked Basis and both hand morphs.
"""
import struct,json
from pathlib import Path

def export_layer(d,sex,kind,obj,out):
    rig=d['rig']
    for pb in rig.pose.bones:pb.matrix_basis=Matrix.Identity(4)
    d['root'].matrix_basis=Matrix.Identity(4)
    bpy.context.view_layer.update()
    stem='ghost-'+sex+('-'+kind if kind else '')+'-meshy-001'
    if kind.endswith('-pad'):stem='ghost-'+sex+'-'+kind
    path=out/(stem+'.glb')
    model=obj.copy();model.data=obj.data.copy();bpy.context.collection.objects.link(model)
    if not kind:
        for key in model.data.shape_keys.key_blocks:key.value=0
        for p in model.data.polygons:p.material_index=0
        while len(model.data.materials)>1:model.data.materials.pop(index=1)
    bpy.ops.object.select_all(action='DESELECT')
    for ob in (rig,model):ob.hide_set(False);ob.select_set(True)
    bpy.context.view_layer.objects.active=model
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,
        export_image_format='JPEG',export_jpeg_quality=90,export_animations=False,
        export_skins=True,export_yup=True,export_extras=False,export_apply=False,
        export_normals=True,export_morph=True,export_morph_normal=True,export_morph_tangent=False,
        export_try_sparse_sk=False)
    bpy.data.objects.remove(model,do_unlink=True)
    raw=path.read_bytes();size=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+size]);blob=bytearray(raw[28+size:])
    assert len(doc['meshes'])==1 and len(doc['skins'][0]['joints'])==31
    mesh=doc['meshes'][0];assert len(mesh['primitives'])==1
    prim=mesh['primitives'][0]
    extras=doc['asset'].setdefault('extras',{});extras['aerobeatRig']='standard-v1'
    if kind.endswith('-pad'):
        joint=kind.split('-')[0].title()+'Leg'
        extras['aerobeatProp']=dict(body='ghost-'+sex+'-meshy-001',joint=joint,scale='body',modes=['flow','boxing'])
    elif kind:
        extras['aerobeatGarment']={'slot':kind,'covers':[{'shirt':'torso','shorts':'hips','shoes':'feet'}[kind]]}
    else:
        extras['aerobeatBody']=stem
        assert mesh['extras']['targetNames']==['grip','fist']
        def unpack(index,fmt):
            a=doc['accessors'][index];v=doc['bufferViews'][a['bufferView']]
            off=v.get('byteOffset',0)+a.get('byteOffset',0)
            stride=v.get('byteStride',struct.calcsize(fmt))
            return [struct.unpack_from(fmt,blob,off+i*stride) for i in range(a['count'])]
        coords=unpack(prim['attributes']['POSITION'],'<fff')
        indices=[i[0] for i in unpack(prim['indices'],'<H' if doc['accessors'][prim['indices']]['componentType']==5123 else '<I')]
        assert len(indices)//3<=5000
        groups={'torso':[],'hips':[],'feet':[]}
        for t in range(len(indices)//3):
            pts=[coords[i] for i in indices[3*t:3*t+3]]
            center=sum(p[1] for p in pts)/3
            if center<.19:groups['feet'].append(t)
            elif all(1.55<y<2.87 and abs(x)<.43 for x,y,z in pts):
                groups['hips' if center<2.04 else 'torso'].append(t)
        coverage={}
        for name,ids in groups.items():
            assert ids
            blob.extend(bytes(-len(blob)%4));data=struct.pack('<%dH'%len(ids),*ids)
            doc['bufferViews'].append({'buffer':0,'byteOffset':len(blob),'byteLength':len(data)});blob.extend(data)
            coverage[name]=len(doc['accessors'])
            doc['accessors'].append({'bufferView':len(doc['bufferViews'])-1,'componentType':5123,'count':len(ids),'type':'SCALAR','name':'coverage-'+name})
        mesh['extras']['aerobeatCoverage']=coverage
        print(stem,'hidden', {name:len(ids) for name,ids in groups.items()})
    blob.extend(bytes(-len(blob)%4));doc['buffers'][0]['byteLength']=len(blob)
    js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
    path.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(js)+len(blob),len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\x00')+blob)
    print('Export',path,doc['accessors'][prim['indices']]['count']//3)

out=R/'layers-review';out.mkdir(exist_ok=True)
for sex,d in DRESSED.items():
    export_layer(d,sex,'',d['body'],out)
    for kind,layer in zip(('shirt','shorts','shoes'),d['garments']):export_layer(d,sex,kind,layer,out)
    for side,sign in SIDES:
        export_layer(d,sex,side.lower()+'-pad',d['props'][side+'Leg'][0],out)
        glove=d['props'][side+'Hand-glove'][0]
        glove.matrix_basis=d['propRest'][side+'Hand-glove']
        bpy.context.view_layer.update()
        export_prop(glove,out/('ghost-'+sex+'-'+side.lower()+'-glove.glb'),'ghost-'+sex+'-meshy-001',side+'Hand','body',['boxing'])
