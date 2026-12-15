"""Run in Blender from the fitted asset directory. Preview uses the approved static jab, cross or lead hook deltas."""
from pathlib import Path
import sys
import bpy
from mathutils import Quaternion, Vector as V
from mathutils.bvhtree import BVHTree
from math import pi, sin, cos
sys.path.insert(0,str(Path('tools').resolve()))
import base_poses as bp
from author_reels import SIDES, two_bone, align


def ease(x):
    x=max(0,min(1,x))
    return x*x*(3-2*x)


def run(output='proof', draw=True, bounce_only=False, style='male', cross=False, hook=False):
    out=Path(output); out.mkdir(exist_ok=True)
    bp.log=open('info','w')
    layers,_=bp.load(style,'boxing',('base',1))
    rig=layers['boxing'].find_armature()
    bones=rig.data.bones
    prefix = 'hook-' if hook else 'cross-' if cross else ''
    poses={(m,p):bp.stance(rig,True,(prefix+p if p!='base' else p,m))
           for m in (1,-1) for p in bp.JAB}
    arms=set(); gear={}
    for key,obj in layers.items():
        arm=obj.find_armature()
        if arm: arms.add(arm)
        else:
            joint='Head' if key=='headgear' else key.split('-')[0].title()+'Hand'
            gear[obj]=(joint,poses[1,'base'][0][joint].inverted()@obj.matrix_world)
    floor=min(v.z for v in bp.vertices(layers['shoes']))
    height=max(v.z for v in bp.vertices(layers['headgear']))-floor
    bp.render('setup',layers,{},560,(),False,height)
    scene=bpy.context.scene; cam=scene.camera
    scene.render.use_persistent_data=True
    scene.cycles.samples=12
    cam.data.ortho_scale=height*1.13
    center=V((0,.125,floor+height/2))
    def tree(k):
        o=layers[k]
        return BVHTree.FromPolygons(bp.vertices(o),[p.vertices[:] for p in o.data.polygons])
    def pose(frame):
        beat=frame/30
        switch=beat-12
        hip=ease((switch-.12)/1.65)
        upper=ease((switch-.32)/1.58)
        left=poses[1,'base'][1]; right=poses[-1,'base'][1]
        q={k:left[k].slerp(right[k],upper) for k in left}
        q['Hips']=left['Hips'].slerp(right['Hips'],hip)
        m=1 if beat<13 else -1
        t=beat-(9 if m==1 else 23)
        keys=[(-.60,'base'),(-.29,'windup'),(0,'contact'),(.11,'follow'),(.37,'recovery'),(.58,'base')]
        for (a,p),(b,r) in zip(keys,keys[1:]):
            if a<=t<=b:
                q={k:poses[m,p][1][k].slerp(poses[m,r][1][k],ease((t-a)/(b-a))) for k in q}
                break
        # Shift onto the support leg, step through, then center. Keep the pelvis low enough for both feet.
        weight=-ease(switch/.24)+2*ease((switch-.80)/.40)-ease((switch-1.76)/.24)
        through=ease(switch/.5)*(1-ease((switch-1.5)/.5))
        bob=sin(beat*2*pi)
        offset=V((.125*weight,.068*bob+.17*through,-.045-.026*cos(beat*2*pi)-.065*through))
        if bounce_only:
            offset=V((0,.008*bob,-.076-.071*cos(beat*2*pi)))
        # World-space rotations, then parent-relative rest deltas as in base_poses.stance.
        hiprest=bones['Hips'].matrix_local.to_quaternion()
        pelvis=hiprest@q['Hips']@hiprest.inverted()
        pivot=bones['Hips'].head_local
        targets={}
        for side,s in SIDES:
            a,b,c=[bones[side+k].head_local for k in ('UpLeg','Leg','Foot')]
            start=pivot+offset+pelvis@(a-pivot)
            u=ease((switch-(.20 if s==1 else 1.20))/.60)
            lift=.135*sin(pi*u)
            old,new=[poses[i,'base'][0][side+'Foot'] for i in (1,-1)]
            goal=(old@c).lerp(new@c,u)+V((0,0,lift))
            targets[side]=goal
            mid,end=two_bone(a,b,c,start,goal,V((s*.44,1,0)))
            foot=old.to_quaternion().slerp(new.to_quaternion(),u)
            parent=pelvis
            for k,rotation in [('UpLeg',align(b-a,mid-start)),('Leg',align(c-b,end-mid)),('Foot',foot),('ToeBase',foot)]:
                base=bones[side+k].matrix_local.to_quaternion()
                q[side+k]=(base.inverted()@parent.inverted()@rotation@base).normalized()
                parent=rotation
        for arm in arms:
            arm.location=offset
            for p in arm.pose.bones:p.rotation_quaternion=q[p.name]
        bpy.context.view_layer.update()
        for obj,(j,mat) in gear.items():
            obj.matrix_world=rig.matrix_world@rig.pose.bones[j].matrix@bones[j].matrix_local.inverted()@mat
        bpy.context.view_layer.update()
        error=max((rig.matrix_world@rig.pose.bones[k+'Foot'].head-goal).length for k,goal in targets.items())
        shoes=bp.vertices(layers['shoes'])
        sole=max(abs(min(v.z for v in shoes if v.x*s>0)-floor) for side,s in SIDES if abs(targets[side].z-(poses[1,'base'][0][side+'Foot']@bones[side+'Foot'].head_local).z)<1e-5)
        head,l,r=[tree(k) for k in ('headgear','left-glove','right-glove')]
        hits=[len(x.overlap(y)) for x,y in [(head,l),(head,r),(l,r)]]
        if error>.0001 or sole>.0001 or any(hits):print(frame,round(error,5),round(sole,5),hits,file=bp.log,flush=True)
    # Reuse the exact cyclic idle frames rather than rendering duplicate bars.
    for frame in range(30 if bounce_only else 720):
        src=frame%30 if frame<252 or 288<=frame<360 else 420+frame%30 if 420<=frame<672 or frame>=708 else frame
        if src!=frame:
            if draw:
                for name in ('front','quarter'):
                    dst=out/f'{name}-{frame:04}.png'; dst.unlink(missing_ok=True)
                    dst.hardlink_to(out/f'{name}-{src:04}.png')
            continue
        pose(frame)
        if draw:
            for name,angle in [('front',0),('quarter',pi/4)]:
                cam.location=center+V((8*sin(angle),8*cos(angle),0))
                cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
                scene.render.filepath=str((out/f'{name}-{frame:04}.png').resolve())
                bpy.ops.render.render(write_still=True)
    bp.log.close()
