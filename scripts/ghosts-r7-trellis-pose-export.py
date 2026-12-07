"""R7 alignment003 + static hand morphs from existing pose002 character.blend.
Never build a body/rig, reskin, patch an old GLB, or reapply the LOW weight fix.
Additive grip/fist deltas sculpt only the actual open-hand digit geometry.
Diagnostic Blender ORTHO768 views are NOT production-renderer/scoring proof.
"""
import argparse
import ast
import importlib.util
import json
import math
from pathlib import Path
import sys

ROOT=Path(__file__).resolve().parents[1]

# ONE artist-authored stance from SCORE002 overlays and original B.
# Bring Boxing elbows in/up, grip knuckles toward cheeks, reduce foot turnout.
# No numeric image fitting/search, camera adjustment or body deformation.
POSE_REVISION='trellis-alignment-003'
POSE_TARGETS={
    'Flow':dict(upper=(.34,-.88,-.28),fore=(.72,-.04,-.69),hand=(.20,.91,-.36),ankleX=.58,
                kneePole=(.18,0,-1),stanceDepth=.15,ankleZ=(.12,-.06),footYawDegrees=(20,15)),
    'Boxing':dict(upper=(.30,-.68,-.67),fore=(-.40,.85,-.34),hand=(-.20,.95,-.23),
                  ankleX=.64,kneePole=(.10,0,-1),stanceDepth=.08,
                  ankleZ=(.08,-.06),footYawDegrees=(45,20)),
}


def pose_function(existing,lib,namespace,meshes=None):
    base=existing.load_pose(namespace)
    for name,target in POSE_TARGETS.items():namespace['TARGETS'][name].update(target)
    if meshes is None:return base  # Source-only loading never imports bpy/mathutils.
    placements={name:lib.root_translation(name) for name in ('Neutral','Flow','Boxing')}
    lib.root_translation=lambda name:placements[name]

    def apply_pose(rig,name):
        base(rig,name)  # Existing serial arm/elbow/wrist FK; rest T/S unchanged.
        namespace['morphs'].select_mode(meshes,name)
        target=namespace['TARGETS'][name];Vector=namespace['Vector'];Quaternion=namespace['Quaternion']
        if name=='Boxing':
            head=rig.pose.bones['Head']
            head.rotation_quaternion=head.rotation_quaternion@Quaternion((0,1,0),math.radians(-5))
        for index,(side,s) in enumerate((('Left',1),('Right',-1))):
            thigh=rig.pose.bones[side+'UpLeg'];shin=rig.pose.bones[side+'Leg'];hip=thigh.head.copy()
            rest=rig.data.bones[side+'Foot'].head_local
            # Less Boxing knee flexion and a staggered, not translated, stance.
            ankle=Vector((s*target['ankleX'],rest.y+target['stanceDepth'],target['ankleZ'][index]))
            pole=target['kneePole'];pole=(s*pole[0],pole[1],pole[2])
            knee=Vector(lib._two_bone_knee(hip,ankle,thigh.bone.length,shin.bone.length,pole))
            lib._aim_world(rig,side+'UpLeg',knee-hip)
            lib._set_world_quaternion(rig,side+'Leg',lib._transport_world(thigh.matrix.to_quaternion(),ankle-knee))
            yaw=Quaternion((0,1,0),-s*math.radians(target['footYawDegrees'][index]))
            for suffix in ('Foot','ToeBase'):
                bone=side+suffix
                lib._set_world_quaternion(rig,bone,yaw@rig.data.bones[bone].matrix_local.to_quaternion())
            if (rig.pose.bones[side+'Foot'].head-ankle).length>1e-4:
                raise ValueError('R7 ankle failed unstretched rotation-only solve')
        # Physical common floor of the ACTUAL deformed pair, not an image offset.
        # Root X/Z remain zero; placement is exported outside the skin palette.
        bpy=namespace['bpy'];bpy.context.view_layer.update();graph=bpy.context.evaluated_depsgraph_get()
        floor=math.inf
        for obj in meshes.values():
            evaluated=obj.evaluated_get(graph);mesh=evaluated.to_mesh()
            try:floor=min(floor,min((evaluated.matrix_world@v.co).y for v in mesh.vertices))
            finally:evaluated.to_mesh_clear()
        if not math.isfinite(floor):raise ValueError('Cannot ground empty/nonfinite posed pair')
        placements[name]=[0,-floor,0]
        return {p.name:list(p.rotation_quaternion) for p in rig.pose.bones}
    return apply_pose


def module(path,name):
    spec=importlib.util.spec_from_file_location(name,path)
    result=importlib.util.module_from_spec(spec);spec.loader.exec_module(result)
    return result


def review_function(namespace):
    path=ROOT/'scripts/ghosts-r6-standard-blender.py'
    tree=ast.parse(path.read_text(),filename=str(path))
    function=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='render_four')
    exec(compile(ast.Module(body=[function],type_ignores=[]),str(path),'exec'),namespace)
    return namespace['render_four']


def actual_contract(rig,lib):
    # Existing R6 guide field/layout convention, read from THIS loaded rig.
    # Do NOT call build_armature just to get a guide: that would create a rig.
    guide={'schema':'aerobeat-r6-full29-v1','up':'+Y','front':'-Z','layoutRevision':2,
           'jointCount':len(rig.data.bones),'floorY':0,'matrixLayout':'column-major',
           'jointOrder':list(lib.BONE_NAMES),'objectMatrix':lib._flat(rig.matrix_world),'bones':[]}
    for name in lib.BONE_NAMES:
        b=rig.data.bones[name]
        local=b.parent.matrix_local.inverted()@b.matrix_local if b.parent else b.matrix_local
        t,q,scale=local.decompose()
        guide['bones'].append({'name':b.name,'parent':b.parent.name if b.parent else None,
            'head':list(b.head_local),'tail':list(b.tail_local),'restWorld':lib._flat(b.matrix_local),
            'restLocal':lib._flat(local),'inverseBind':lib._flat(b.matrix_local.inverted()),
            'restLocalTranslation':list(t),'restLocalRotation':[q.x,q.y,q.z,q.w],'restLocalScale':list(scale)})
    return guide


def body_state(obj):
    return (tuple(tuple(v.co) for v in obj.data.vertices),
            tuple(tuple(p.vertices) for p in obj.data.polygons),
            tuple((g.name,g.index) for g in obj.vertex_groups),
            tuple(tuple((g.group,g.weight) for g in v.groups) for v in obj.data.vertices),
            tuple(m.name if m else None for m in obj.data.materials))


def source_check(existing,lib):
    namespace={};pose=pose_function(existing,lib,namespace);review=review_function({})
    assert callable(pose) and callable(review)
    assert set(namespace['TARGETS'])=={'Flow','Boxing'}
    assert namespace['TARGETS']['Flow']['shaftRollDegrees']==15
    assert namespace['TARGETS']['Boxing']['shaftRollDegrees']==-10
    parents={n:p for n,p,_,_ in lib.bone_spec()}
    assert len(parents)==31
    for side in ('Left','Right'):
        assert parents[side+'Hand']==side+'Wrist' and parents[side+'Wrist']==side+'ForeArmTwist'
    for name in ('author_static_clips','export_glb','validate_pair','reset_pose'):
        assert callable(getattr(lib,name))
    tree=ast.parse(Path(__file__).read_text())
    assert not any(isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute) and n.func.attr in ('build_armature','skin_mesh') for n in ast.walk(tree))
    actual=json.loads((ROOT/'design/ghosts/evidence/round7-blender-001/trellis-pose-002/pose-export-002/rig-contract.json').read_text())
    reaches={};spec={b['name']:(b['head'],b['tail']) for b in actual['bones']}
    for name,target in POSE_TARGETS.items():
        for index,(side,s) in enumerate((('Left',1),('Right',-1))):
            hip=spec[side+'UpLeg'][0];rest=spec[side+'Foot'][0]
            ankle=(s*target['ankleX'],rest[1]+target['stanceDepth'],target['ankleZ'][index])
            pole=target['kneePole'];pole=(s*pole[0],pole[1],pole[2])
            lengths=[math.dist(*spec[side+n]) for n in ('UpLeg','Leg')]
            knee=lib._two_bone_knee(hip,ankle,*lengths,pole)
            assert abs(math.dist(hip,knee)-lengths[0])<1e-8 and abs(math.dist(knee,ankle)-lengths[1])<1e-8
            reaches[name+side]={'hip':hip,'knee':knee,'ankle':ankle,'lengths':lengths}
    morph_checks=check_actual_morphs(existing,lib)
    assert 'bpy' not in sys.modules
    print(json.dumps({'sourceOnly':True,'bpyLoaded':False,'actualMorphChecks':morph_checks,'actualDictCallTargetsLoaded':True,
                      'existingRenderFunctionExtracted':True,'existingExportFunctionsImported':True,
                      'poseRevision':POSE_REVISION,'unstretchedLegs':reaches,
                      'jointNamesAndHierarchy':31,'nativeInputPosesExportsImages':'NOT RUN'}))


def check_actual_morphs(existing,lib):
    """Offline exercise of the same authoring function against actual pose002 GLBs."""
    root=ROOT/'design/ghosts/evidence/round7-blender-001'
    base=root/'trellis-pose-002/pose-export-002'
    metadata=json.loads((root/'trellis-hands-neutral-002/neutral-002/result.json').read_text())
    contract=json.loads((base/'rig-contract.json').read_text())
    assert len(contract['bones'])==31
    morphs=module(ROOT/'scripts/ghosts-r7-hand-morphs.py','check_static_morphs')
    hand=module(ROOT/'scripts/ghosts-r7-trellis-hands-rig.py','check_open_hands')
    result={}
    for label in ('high','low'):
        doc,chunks=lib._read_glb(base/(label+'.glb'));prim=doc['meshes'][0]['primitives'][0]
        attrs=prim['attributes'];positions=lib._accessor(doc,chunks,attrs['POSITION'])
        joints=lib._accessor(doc,chunks,attrs['JOINTS_0']);weights=lib._accessor(doc,chunks,attrs['WEIGHTS_0'])
        names=[doc['nodes'][i]['name'] for i in doc['skins'][0]['joints']]
        assert len(names)==31 and set(names)=={b['name'] for b in contract['bones']}
        anchors={side:metadata['hands'][label][side]['actualWristCenter'] for side in ('Left','Right')}
        targets,hands,digits=morphs.target_positions(positions,anchors,hand.hand_geometry,existing.parameters(None))
        for i in digits:
            side='Left' if positions[i][0]>0 else 'Right'
            assert {names[j] for j,w in zip(joints[i],weights[i]) if w>0}=={side+'Hand'}
        idx=[row[0] for row in lib._accessor(doc,chunks,prim['indices'])]
        counts={}
        for name,values in targets.items():
            changed={i for i,(a,b) in enumerate(zip(values,positions)) if a!=b}
            assert changed<=digits and len(changed)==304  # Thumb-root rings stay exact.
            assert all(a==b for i,(a,b) in enumerate(zip(values,positions)) if i not in hands)
            for a,b,c in zip(idx[::3],idx[1::3],idx[2::3]):
                if not digits.intersection((a,b,c)):continue
                u=tuple(x-y for x,y in zip(values[b],values[a]));v=tuple(x-y for x,y in zip(values[c],values[a]))
                assert sum(x*x for x in morphs._cross(u,v))>1e-18,'Degenerate morph triangle'
            counts[name]={'actualDigitDeltas':len(changed),'outsideHandUnchanged':len(positions)-len(hands)}
        result[label]={'vertices':len(positions),'joints':len(names),'targets':counts,'baseAndWeights':'read-only, unmodified'}
    return result


def export_morphed(obj,rig,path,lib):
    """R7 export needs explicit static morph flags absent from frozen R6 helper."""
    import bpy
    facts=lib.mesh_summary(obj)
    if any(facts[k] for k in ('boundaryEdges','nonmanifoldEdges','degenerateFaces','inconsistentWindingEdges','unweightedVertices')) or facts['connectedComponents']!=1 or facts['maxInfluences']>4 or facts['maxWeightSumError']>1e-5:
        raise ValueError('Unsound base mesh/skin before morph export')
    if obj.name.endswith('low') and facts['triangles']>=6000:raise ValueError('LOW exceeds fixed budget')
    lib._activate(obj);rig.select_set(True);lib.reset_pose(rig)
    if obj.data.shape_keys.animation_data is not None:
        raise ValueError('Static hand keys must have no animation data/drivers/NLA')
    for key in obj.data.shape_keys.key_blocks:key.value=0.
    tracks=rig.animation_data.nla_tracks;rig.animation_data.action=None
    for track in tracks:track.mute=False
    options=dict(filepath=str(path),export_format='GLB',use_selection=True,export_yup=False,
                 export_animations=True,export_skins=True,export_materials='NONE',export_texcoords=False,
                 export_normals=True,export_morph=True,export_morph_normal=True,export_morph_tangent=False,
                 export_morph_animation=False,export_try_sparse_sk=False,export_force_sampling=True,export_frame_range=True,
                 export_all_influences=False,export_def_bones=False,export_nla_strips=True,
                 export_animation_mode='NLA_TRACKS',export_anim_slide_to_zero=True,
                 export_optimize_animation_size=False)
    properties=bpy.ops.export_scene.gltf.get_rna_type().properties
    # Inspect actual pinned RNA INSIDE this one native call, never a probe run.
    print('R7_STATIC_MORPH_EXPORT_RNA '+json.dumps(sorted(p.identifier for p in properties if 'morph' in p.identifier or 'sparse' in p.identifier)),flush=True)
    if any(k not in properties for k in ('export_morph','export_morph_normal')):
        raise ValueError('Pinned exporter must support explicit static POSITION/NORMAL morph export')
    try:bpy.ops.export_scene.gltf(**{k:v for k,v in options.items() if k in properties})
    finally:
        for track in tracks:track.mute=True
        lib.reset_pose(rig);bpy.context.view_layer.update()
    lib._rotation_only_export(path)
    doc,chunks=lib._read_glb(path)
    for mesh in doc['meshes']:
        if mesh.get('extras',{}).get('targetNames')!=['grip','fist'] or mesh.get('weights',[0.,0.])!=[0.,0.]:
            raise ValueError('Morph target names/defaults differ from SDK contract')
        for prim in mesh['primitives']:
            if len(prim.get('targets',[]))!=2 or any(set(t)!={'POSITION','NORMAL'} for t in prim['targets']):
                raise ValueError('Expected actual POSITION and NORMAL deltas for BOTH static targets')
            count=doc['accessors'][prim['attributes']['POSITION']]['count']
            for target in prim['targets']:
                for index in target.values():
                    accessor=doc['accessors'][index]
                    if accessor.get('componentType')!=5126 or accessor.get('type')!='VEC3' or accessor.get('count')!=count or 'sparse' in accessor:
                        raise ValueError('SDK requires dense base-sized float32 VEC3 POSITION/NORMAL targets')
    if any(node.get('weights',[0.,0.])!=[0.,0.] for node in doc['nodes'] if 'mesh' in node):
        raise ValueError('SDK requires absent/zero initial node morph weights')
    return lib.validate_glb(path,low=obj.name.endswith('low'))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input',type=Path);parser.add_argument('--out',type=Path)
    parser.add_argument('--self-check',action='store_true')
    # Input is pose002, already LOW.24. No weight-edit option in this slice.
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else None)
    existing=module(ROOT/'scripts/ghosts-r7-reference-blender.py','r7_pose_reuse')
    lib=existing.rig_module()
    if args.self_check:source_check(existing,lib);return
    if not args.input or not args.input.is_file() or args.input.suffix!='.blend' or not args.out or args.out.exists():
        parser.error('Actual NEW validated TRELLIS rigged.blend and fresh output required')
    import bpy
    from mathutils import Matrix,Quaternion,Vector
    bpy.ops.wm.open_mainfile(filepath=str(args.input))
    rig=bpy.data.objects['R6Rig'];meshes={n:bpy.data.objects['TRELLIS '+n] for n in ('high','low')}
    lib._identity(rig)
    if {b.name:b.parent.name if b.parent else None for b in rig.data.bones}!={n:p for n,p,_,_ in lib.bone_spec()}:
        raise ValueError('Expected actual R6 31-joint hierarchy including serial Wrist/Hand')
    for obj in meshes.values():
        lib._identity(obj)
        if [m.object for m in obj.modifiers if m.type=='ARMATURE']!=[rig]:
            raise ValueError('High/low must already use the same actual R6Rig')
    original={n:body_state(obj) for n,obj in meshes.items()}
    rig.animation_data_clear();lib.reset_pose(rig)
    contract=actual_contract(rig,lib)
    morphs=module(ROOT/'scripts/ghosts-r7-hand-morphs.py','r7_static_hand_morphs')
    hand=module(ROOT/'scripts/ghosts-r7-trellis-hands-rig.py','r7_open_hand_generator')
    morph_report={n:morphs.author(obj,hand.hand_geometry,existing.parameters(None)) for n,obj in meshes.items()}
    for action in list(bpy.data.actions):
        if action.name in ('Flow','Boxing'):bpy.data.actions.remove(action)
    namespace={'riglib':lib,'bpy':bpy,'Vector':Vector,'Quaternion':Quaternion,'math':math,'morphs':morphs}
    lib.apply_pose=pose_function(existing,lib,namespace,meshes)
    render_four=review_function({'bpy':bpy,'Vector':Vector,'Matrix':Matrix})
    args.out.mkdir(parents=True,exist_ok=False);out=args.out
    (out/'rig-contract.json').write_text(json.dumps(contract,indent=2)+'\n')
    lib.author_static_clips(rig)
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=64
    scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=4
    scene.render.resolution_x=scene.render.resolution_y=768;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False;scene.use_nodes=False
    scene.world=scene.world or bpy.data.worlds.new('R6 world');scene.world.color=(.18,.18,.18)
    scene.view_settings.view_transform='Standard';scene.view_settings.exposure=-.7
    report={'source':str(args.input),'poseRevision':POSE_REVISION,'targets':namespace['TARGETS'],'images':[],
            'grounding':'Common actual deformed high/low minimum Y; rigid Y only outside palette',
            'diagnosticCamera':'Blender 768x768 ORTHO4.15; NOT production 1024 perspective FOV30',
            'productionRendererScoring':'NOT RUN','root_translation':{}}
    report['staticHandMorphs']=morph_report
    report['weights']='Existing LOW.24/HIGH retained exactly; no correction reapplied'
    for pose in ('Neutral','Flow','Boxing'):
        rig.location=(0,0,0);lib.reset_pose(rig);morphs.select_mode(meshes,'Neutral')
        if pose!='Neutral':lib.apply_pose(rig,pose)
        actual_keys={n:[obj.data.shape_keys.key_blocks[k].value for k in ('grip','fist')] for n,obj in meshes.items()}
        if any(tuple(values)!=morphs.MODE_WEIGHTS[pose] for values in actual_keys.values()):
            raise ValueError('Native review selected wrong per-mode static hand keys')
        report.setdefault('nativeReviewMorphWeights',{})[pose]=actual_keys
        print('R7_NATIVE_REVIEW_HAND_KEYS '+json.dumps({'pose':pose,'weights':actual_keys}),flush=True)
        if any(p.location.length>1e-8 or max(abs(x-1) for x in p.scale)>1e-8 for p in rig.pose.bones):
            raise ValueError('Bone translation/scale introduced during rotation-only posing')
        rig.location=lib.root_translation(pose);report['root_translation'][pose]=list(rig.location)
        bpy.context.view_layer.update();report['images']+=render_four(meshes,out,pose)
    rig.location=(0,0,0);lib.reset_pose(rig);morphs.select_mode(meshes,'Neutral');bpy.context.view_layer.update()
    for label,obj in meshes.items():export_morphed(obj,rig,out/(label+'.glb'),lib)
    report['export_validation']=lib.validate_pair(out/'high.glb',out/'low.glb')
    if contract!=actual_contract(rig,lib) or original!={n:body_state(obj) for n,obj in meshes.items()}:
        raise ValueError('Input body/rest/weights changed; pose/export must preserve them')
    meshes['high'].hide_render=False;meshes['low'].hide_render=True
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'character.blend'))
    report['visualAcceptance']='PENDING actual diagnostic review; no browser/scoring acceptance'
    (out/'build.json').write_text(json.dumps(report,indent=2)+'\n')
    print('R7_TRELLIS_POSE_EXPORT_RESULT '+json.dumps({'out':str(out),'images':len(report['images']),'nativePairValidated':True,'productionScored':False}),flush=True)


if __name__=='__main__':main()
