"""Authored athletic motion for review. Blender +Y faces forward, +Z is up.
Only rigid rotations are applied to the 31 existing joints. Scene placement
moves the entire rig; every foot and equipment attachment uses the same pose.
"""
from math import sin,cos,pi,sqrt
from mathutils import Vector,Matrix,Quaternion
V=Vector
Z=V((0,0,1));Y=V((0,1,0));X=V((1,0,0))
SIDES=[('Left',-1),('Right',1)]

def two_bone(a,b,c,start,target,pole):
    u=(b-a).length;v=(c-b).length
    direction=(target-start).normalized()
    length=max(abs(u-v)+.01,min((target-start).length,(u+v)*.985))
    along=(u*u-v*v+length*length)/(2*length)
    normal=(pole-direction*pole.dot(direction)).normalized()
    joint=start+direction*along+normal*sqrt(max(0,u*u-along*along))
    return joint,start+direction*length

def align(a,b):return a.normalized().rotation_difference(b.normalized())

def pose_reel(d,mode,t,action='guard',side=-1,height=0,amount=0,phase=0,double=False):
    rig=d['rig'];bones=rig.data.bones
    rest={b.name:b.head_local for b in bones}
    q={};skin={};boxing=mode=='boxing';knee=action=='knee'
    def turn(name,rotation):
        b=bones[name];parent=skin[b.parent.name] if b.parent else Matrix.Identity(4)
        pivot=parent@rest[name]
        skin[name]=Matrix.Translation(pivot)@rotation.to_matrix().to_4x4()@Matrix.Translation(-rest[name]);q[name]=rotation
    idle=sin(pi*t);bob=sin(2*pi*t)
    yaw=(-.23 if boxing else 0)+.035*idle+side*amount*(.16 if knee else .46)
    dip=.095+.015*bob+(.16*amount if boxing and height<0 else 0)
    shift=V(((.072 if boxing else .035)*idle-(side*.32*amount if knee else 0),(.17 if knee else .04)*amount,-dip))
    turn('Root',Quaternion());turn('Hips',Quaternion(Z,yaw*.48))
    for k,f in [('Spine',.63),('Spine1',.83),('Spine2',1.)]:
        turn(k,Quaternion(Z,yaw*f)@Quaternion(X,-.09+.035*idle+(.13*amount if knee else -.055*amount)))
    turn('Neck',Quaternion(Z,yaw*.35)@Quaternion(X,-.08));turn('Head',Quaternion(Z,yaw*.1)@Quaternion(X,-.06))
    for prefix,s in SIDES:
        a,b,c=[rest[prefix+k] for k in ('UpLeg','Leg','Foot')]
        origin=skin['Hips']@a
        ankle=c+V((s*.07,(-s*.28 if boxing else -.035*s),0))-shift
        lift=amount if knee and s==side else 0
        ankle=ankle.lerp(origin+V((s*.19,.015,-.72)),lift)
        mid,end=two_bone(a,b,c,origin,ankle,V((s*.26,1,.02)))
        turn(prefix+'UpLeg',align(b-a,mid-origin));turn(prefix+'Leg',align(c-b,end-mid))
        foot_q=Quaternion(Z,-s*.10)@Quaternion(X,-.54*lift)
        turn(prefix+'Foot',foot_q);turn(prefix+'ToeBase',foot_q)
        a,b,c=[rest[prefix+k] for k in ('Arm','ForeArm','Hand')]
        power=amount if (s==side or double) and not knee else 0
        turn(prefix+'Shoulder',Quaternion(Z,yaw+s*.17*power)@Quaternion(Y,-s*.045*power))
        origin=skin['Spine2']@rest[prefix+'Shoulder']+q[prefix+'Shoulder']@(a-rest[prefix+'Shoulder'])
        if boxing:
            reach=(c-a).length
            wrist=V((s*(.30+.035*idle),origin.y+.62*reach-.074*s+.025*bob,2.96-.075*s+.025*idle))
            pole=V((s*(.28+.08*idle),-.35,-1))
            if knee:wrist+=amount*V((s*.07,.09,-.27))
            elif s!=side:wrist+=amount*V((s*.095,.08,-.09))
            if action in ('jab','cross'):
                target=V((s*.16,1.22,2.8+height*.39))
                wrist=wrist.lerp(target,power)
            elif action=='hook':
                wrist=wrist.lerp(V((s*(.53-.37*phase),.75,2.76+height*.31)),power)
                pole=pole.lerp(V((s*1.3,-.1,-.45+.39*height)),power)
            elif action=='uppercut':
                wrist=wrist.lerp(V((s*.33,.71,2.37+phase*.65+height*.26)),power)
            elif action=='guard':wrist+=V((s*.07,.04,-.2))*amount
        else:
            dx,dz=action
            if double and s!=side:dx=-dx
            wrist=V((s*.50,.51,2.46))
            if dx==dz==0:dx,dz=s*.48,-.42
            offset=phase*2-1
            target=V((s*.53+dx*.38*offset,.65+.16*(1-offset**2),2.72+dz*.44*offset))
            wrist=wrist.lerp(target,power);pole=V((s*.56,-.28,-1))
        mid,end=two_bone(a,b,c,origin,wrist,pole)
        upper=align(b-a,mid-origin);lower=align(c-b,end-mid)
        # Orient the palm around the forearm without a wrist hinge discontinuity.
        axis=(end-mid).normalized()
        if boxing:
            hand=Quaternion(axis,s*.23)@lower
        else:
            # Keep each trail on its own side, sweeping through a forward arc.
            tilt=.52+s*dx*power*(phase-.5)*.58
            desired=V((s*sin(tilt),-.36,cos(tilt)))
            trail=(desired-axis*desired.dot(axis)).normalized()
            forward=s*axis
            hand=Matrix((forward,trail,forward.cross(trail))).transposed().to_quaternion()
            # Follow through in screen space, instead of just translating a fixed V.
            pitch=power*(.22-.29*dz*offset)
            hand=Quaternion(trail.cross(axis).normalized(),pitch)@hand
        for name,rot in [('Arm',upper),('ArmTwist',upper),('Elbow',upper.slerp(lower,.5)),('ForeArm',lower),('ForeArmTwist',lower.slerp(hand,.52)),('Wrist',hand),('Hand',hand)]:turn(prefix+name,rot)
    assert len(skin)==31
    for b in bones:
        world=b.matrix_local.to_quaternion()
        local=world.inverted()@(q[b.parent.name].inverted() if b.parent else Quaternion())@q[b.name]@world
        pb=rig.pose.bones[b.name];pb.rotation_mode='QUATERNION';pb.rotation_quaternion=local.normalized();pb.location=(0,0,0);pb.scale=(1,1,1)
    d['root'].matrix_basis=Matrix.Translation(shift)
    for key in d['body'].data.shape_keys.key_blocks:key.value=float(key.name==('fist' if boxing else 'grip'))
    active=[d['body']]+d['garments']
    for key,(obj,joint) in d['props'].items():
        if not obj.find_armature():obj.matrix_basis=skin[joint]@d['propRest'][key]
        if (boxing and not key.endswith('saber')) or (not boxing and (key.endswith('saber') or key in ('LeftLeg','RightLeg'))):active.append(obj)
    bpy.context.view_layer.update()
    error=max((rig.pose.bones[k].head-skin[k]@rest[k]).length for k in skin)
    assert error<1e-4,error
    return active
