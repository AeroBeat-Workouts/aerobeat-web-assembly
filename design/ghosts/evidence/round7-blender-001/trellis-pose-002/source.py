"""Later-only TRELLIS pose/export adapter: consume NEW validated rigged.blend.
Never build a body/rig, reskin, patch an old GLB, or run a source module's stages.
Opt-in --low-elbow-024 only widens the existing saved LOW elbow weight lobe.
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

# One hand-authored TRELLIS stance, informed by SCORE001, not a fit/search.
# Keep Flow's upper arm/torso and both poses' forearm pronation unchanged.
POSE_REVISION='trellis-alignment-002'
POSE_TARGETS={
    'Flow':dict(fore=(.68,-.10,-.73),hand=(.35,-.80,-.48),ankleX=.60,
                kneePole=(.25,0,-1),stanceDepth=.16,ankleZ=(.16,-.08),footYawDegrees=(25,20)),
    'Boxing':dict(ankleX=.64,kneePole=(.15,0,-1),stanceDepth=.10,
                  ankleZ=(.10,-.08),footYawDegrees=(55,25)),
}


def pose_function(existing,lib,namespace,meshes=None):
    base=existing.load_pose(namespace)
    for name,target in POSE_TARGETS.items():namespace['TARGETS'][name].update(target)
    if meshes is None:return base  # Source-only loading never imports bpy/mathutils.
    placements={name:lib.root_translation(name) for name in ('Neutral','Flow','Boxing')}
    lib.root_translation=lambda name:placements[name]

    def apply_pose(rig,name):
        base(rig,name)  # Reuse unchanged torso/arm FK and serial elbow/wrist handling.
        target=namespace['TARGETS'][name];Vector=namespace['Vector'];Quaternion=namespace['Quaternion']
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
            tuple(tuple((g.group,g.weight) for g in v.groups) for v in obj.data.vertices))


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
    reaches={};spec={n:(h,t) for n,_,h,t in lib.bone_spec()}
    for name,target in POSE_TARGETS.items():
        for index,(side,s) in enumerate((('Left',1),('Right',-1))):
            hip=spec[side+'UpLeg'][0];rest=spec[side+'Foot'][0]
            ankle=(s*target['ankleX'],rest[1]+target['stanceDepth'],target['ankleZ'][index])
            pole=target['kneePole'];pole=(s*pole[0],pole[1],pole[2])
            lengths=[math.dist(*spec[side+n]) for n in ('UpLeg','Leg')]
            knee=lib._two_bone_knee(hip,ankle,*lengths,pole)
            assert abs(math.dist(hip,knee)-lengths[0])<1e-8 and abs(math.dist(knee,ankle)-lengths[1])<1e-8
            reaches[name+side]={'hip':hip,'knee':knee,'ankle':ankle,'lengths':lengths}
    assert 'bpy' not in sys.modules
    print(json.dumps({'sourceOnly':True,'bpyLoaded':False,'actualDictCallTargetsLoaded':True,
                      'existingRenderFunctionExtracted':True,'existingExportFunctionsImported':True,
                      'poseRevision':POSE_REVISION,'unstretchedLegs':reaches,
                      'jointNamesAndHierarchy':31,'nativeInputPosesExportsImages':'NOT RUN'}))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input',type=Path);parser.add_argument('--out',type=Path)
    parser.add_argument('--self-check',action='store_true')
    parser.add_argument('--low-elbow-024',action='store_true',help='Saved rig only: widen LOW elbow helper half-lobe .14 to .24; preserve HIGH/rest/geometry; R7-local pose revision is reported separately')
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
    elbow_report=None
    if args.low_elbow_024:
        correction=module(ROOT/'scripts/ghosts-r7-trellis-hands-rig.py','r7_low_elbow')
        rest={b['name']:b for b in contract['bones']};obj=meshes['low']
        groups={g.name:g for g in obj.vertex_groups};by_index={g.index:g.name for g in obj.vertex_groups}
        eligible=set();changed=0
        for v in obj.data.vertices:
            old={by_index[g.group]:g.weight for g in v.groups}
            new=correction.low_elbow_weights(tuple(v.co),old,rest)
            if new is None:continue
            eligible.add(v.index)
            if new==old:continue
            for g in list(v.groups):obj.vertex_groups[g.group].remove([v.index])
            for name,w in new.items():groups[name].add([v.index],w,'REPLACE')
            changed+=1
        corrected={n:body_state(obj) for n,obj in meshes.items()}
        if original['high']!=corrected['high'] or original['low'][:3]!=corrected['low'][:3] or any(
                old!=new for i,(old,new) in enumerate(zip(original['low'][3],corrected['low'][3])) if i not in eligible):
            raise ValueError('LOW-only correction changed HIGH, geometry, group layout or outside-band weights')
        facts=lib.mesh_summary(meshes['low'])
        if facts['maxInfluences']>4 or facts['unweightedVertices'] or facts['maxWeightSumError']>1e-5:
            raise ValueError('LOW elbow correction violates existing skin limits')
        elbow_report={'halfWidth':.24,'eligibleVertices':len(eligible),'changedVertices':changed,'weights':facts}
        original=corrected
    for action in list(bpy.data.actions):
        if action.name in ('Flow','Boxing'):bpy.data.actions.remove(action)
    namespace={'riglib':lib,'bpy':bpy,'Vector':Vector,'Quaternion':Quaternion,'math':math}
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
    if elbow_report is not None:report['lowElbowCorrection']=elbow_report
    for pose in ('Neutral','Flow','Boxing'):
        rig.location=(0,0,0);lib.reset_pose(rig)
        if pose!='Neutral':lib.apply_pose(rig,pose)
        if any(p.location.length>1e-8 or max(abs(x-1) for x in p.scale)>1e-8 for p in rig.pose.bones):
            raise ValueError('Bone translation/scale introduced during rotation-only posing')
        rig.location=lib.root_translation(pose);report['root_translation'][pose]=list(rig.location)
        bpy.context.view_layer.update();report['images']+=render_four(meshes,out,pose)
    rig.location=(0,0,0);lib.reset_pose(rig);bpy.context.view_layer.update()
    for label,obj in meshes.items():lib.export_glb(obj,rig,out/(label+'.glb'),low=label=='low')
    report['export_validation']=lib.validate_pair(out/'high.glb',out/'low.glb')
    if contract!=actual_contract(rig,lib) or original!={n:body_state(obj) for n,obj in meshes.items()}:
        raise ValueError('Input body/rest/weights changed; pose/export must preserve them')
    meshes['high'].hide_render=False;meshes['low'].hide_render=True
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'character.blend'))
    report['visualAcceptance']='PENDING actual diagnostic review; no browser/scoring acceptance'
    (out/'build.json').write_text(json.dumps(report,indent=2)+'\n')
    print('R7_TRELLIS_POSE_EXPORT_RESULT '+json.dumps({'out':str(out),'images':len(report['images']),'nativePairValidated':True,'productionScored':False}),flush=True)


if __name__=='__main__':main()
