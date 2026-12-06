// Explicit DESIGN fixtures, not recorded motion or inferred tracking truth.
// Calibration2: production forward=-Z consistently. One finite above-floor view
// shows toe/heel depth; 30deg preserves the previous body-plane framing.
// Generated references have no known lens. Lock this reasoned camera, no search.
const camera = { calibration:2, projection:'perspective', position:[0,1.65,-7], target:[0,1.65,0], fov:30, width:1024, height:1024 };
export const cameras = { flow:camera, boxing:camera };
export const defaultProfile = { flowElbow:.60, flowElbowY:1.94, flowWrist:.90, kneeSpread:.55, flowKneeZ:-.16, flowPelvisY:1.53, boxingPelvisY:1.54, flowFootStagger:.30, flowLeftFootYaw:1.05, flowRightFootYaw:1.30, boxingLeftFootYaw:1.10, boxingRightFootYaw:1.30, flowShoulderY:2.44, boxingShoulderY:2.58, boxingElbowY:2.155, boxingWristY:2.51 };
export const defaultAnatomy = { headWidth:1,headHeight:1,chestWidth:1,waistWidth:1,hipWidth:1,hipHeight:1,armRadius:1,thighRadius:1,calfRadius:1,footWidth:1,footLength:1,kneeRadius:1,shoulderCapHeight:1,trapeziusRadius:1 };
export const names = ['head','neck','torso','hips','left-thigh','left-shin','left-foot','right-thigh','right-shin','right-foot','left-upper-arm','left-forearm','left-hand','right-upper-arm','right-forearm','right-hand'];
export function fixtureBones(pc, mode, input = {}, surface, solveArm, solveLeg) {
  if(typeof solveArm!=='function')throw new TypeError('ghost_fit_arm_solver_required');
  if(typeof solveLeg!=='function')throw new TypeError('ghost_fit_leg_solver_required');
  const p = { ...defaultProfile, ...input }, bones = names.map(name => new pc.Entity(`fit-${name}`));
  const size = i => { const v=new pc.Mat4().set(Array.from(surface.bindMatrices.slice(i*16,i*16+16))).getScale();return[v.x,v.y,v.z]; };
  function pose(i, position, scale, yaw = 0, roll = 0) { const e = bones[i]; e.setLocalPosition(...position); e.setLocalScale(...scale); e.setLocalEulerAngles(0, yaw * 180 / Math.PI, roll); }
  function limb(i, a, b, width, depth = width) {
    const delta = new pc.Vec3(...b.map((v,k) => v-a[k]));
    pose(i,a.map((v,k)=>(v+b[k])/2),[width,delta.length(),depth]);
    bones[i].setLocalRotation(new pc.Quat().setFromDirections(pc.Vec3.UP,delta.normalize()));
  }
  // First canonical calibration precedes these explicit poses; production holds its floor.
  const calibrationHeadY=2.95, floorY=calibrationHeadY-2.95;
  const box = mode === 'boxing', head = [0,box?3.10:3.0,0], pelvis = [0,box?p.boxingPelvisY:p.flowPelvisY,0];
  const chest=[0,(box?p.boxingShoulderY:p.flowShoulderY)+.11,0], waist=[0,chest[1]-.92,0];
  const pelvisDrop=waist[1]-.13-pelvis[1];
  // Same existing GhostActor concept-pose bounds; independent hip is a drop, not trunk stretch.
  if(!Number.isFinite(pelvisDrop)||pelvisDrop<-.2||pelvisDrop>.25)throw new RangeError(`ghost_fit_pelvis_drop_invalid:${mode}`);
  const headBase=[0,head[1]-.24*(surface.profile?.headHeight??1),0];
  if(headBase[1]<=chest[1])throw new RangeError(`ghost_fit_neck_unreachable:${mode}`);
  pose(0,head,size(0));
  limb(1,chest,headBase,size(1)[0],size(1)[2]);
  limb(2,waist,chest,size(2)[0],size(2)[2]);
  pose(3,pelvis,size(3),0,180);
  for (let side=0;side<2;side++) {
    const sign=side===0?-1:1, leg=side===0?4:7, arm=side===0?10:13;
    // Legacy production rig remains scale1; ankle targets use the held calibrated floor.
    const ankleZ=!box&&side===0?-p.flowFootStagger:0;
    const hip=[sign*.20,pelvis[1]-.10,ankleZ*.35], kneeX=sign*p.kneeSpread, kneeZ=box?-.08:p.flowKneeZ;
    const kneeHint=[kneeX,hip[1]-Math.sqrt(Math.max(.01,.64**2-(kneeX-hip[0])**2-(kneeZ-hip[2])**2)),kneeZ];
    // Keep the explicit foot pose, but rotate its canonical ankle offset in that foot's frame.
    const footYaw=box?(side===0?p.boxingLeftFootYaw:p.boxingRightFootYaw):(side===0?p.flowLeftFootYaw:p.flowRightFootYaw);
    const footCenter=[sign*((box?.70:.57)+.07),floorY+.10,ankleZ-.10];
    const footOffset=new pc.Quat().setFromEulerAngles(0,-sign*footYaw*180/Math.PI,0).transformVector(new pc.Vec3(0,-.12,-.10)).toArray();
    const ankleTarget=footCenter.map((v,k)=>v-footOffset[k]);
    const {knee,ankle}=solveLeg(hip,ankleTarget,sign,undefined,kneeHint.map((v,k)=>v-hip[k]));
    if(Math.hypot(...ankle.map((v,k)=>v-ankleTarget[k]))>1e-7)throw new RangeError(`ghost_fit_leg_unreachable:${mode}:${sign}`);
    limb(leg,hip,knee,size(leg)[0],size(leg)[2]); limb(leg+1,knee,ankle,size(leg+1)[0],size(leg+1)[2]);
    // Camera sees anatomical right on screen-left: its foot is more lateral.
    pose(leg+2,footCenter,size(leg+2),-sign*footYaw);
    const shoulder=[sign*.39,box?p.boxingShoulderY:p.flowShoulderY,0], elbowHint=box?[sign*.57,p.boxingElbowY,-.30]:[sign*p.flowElbow,p.flowElbowY,0];
    const wrist=box?[sign*.27,p.boxingWristY,-.45]:[sign*p.flowWrist,1.80,-.40];
    // Preserve explicit head/wrist anchors. Elbow fields choose the bend plane,
    // never independent joint positions or variable upper/forearm lengths.
    const {elbow,hand}=solveArm(shoulder,wrist,sign,undefined,elbowHint.map((v,k)=>v-shoulder[k]));
    if(Math.hypot(...hand.map((v,k)=>v-wrist[k]))>1e-7)throw new RangeError(`ghost_fit_arm_unreachable:${mode}:${sign}`);
    // Actor now uses these same canonical bind widths; armRadius is already included.
    limb(arm,shoulder,elbow,size(arm)[0],size(arm)[2]); limb(arm+1,elbow,wrist,size(arm+1)[0],size(arm+1)[2]);
    pose(arm+2,wrist,size(arm+2));
    bones[arm+2].setLocalRotation(box?new pc.Quat().setFromDirections(new pc.Vec3(0,0,1),new pc.Vec3(...elbow.map((v,k)=>v-wrist[k])).normalize()):new pc.Quat().setFromDirections(pc.Vec3.RIGHT,new pc.Vec3(sign*.35,.94,0).normalize()));
  }
  return bones;
}
// Actual production equipment primitives/scales from GhostActor.create/setFrame.
// Flow equipment is excluded; Boxing person-mask includes gloves + wrist cuffs.
export function fixtureEquipment(pc, bones, mode) {
  if(mode!=='boxing')return [];
  return [12,15].flatMap(index=>{
    const wrist=bones[index].getLocalPosition(),rotation=bones[index].getLocalRotation(),gloveOffset=rotation.transformVector(new pc.Vec3(0,0,-.05)),cuffOffset=rotation.transformVector(new pc.Vec3(0,0,.20));
    const glove=new pc.Entity('fit-production-glove');glove.setLocalPosition(wrist.clone().add(gloveOffset));glove.setLocalScale(.48,.42,.58);glove.setLocalRotation(rotation);
    const cuff=new pc.Entity('fit-production-cuff');cuff.setLocalPosition(wrist.clone().add(cuffOffset));cuff.setLocalScale(.32,.16,.32);cuff.setLocalRotation(rotation.clone().mul(new pc.Quat().setFromEulerAngles(90,0,0)));
    return [{entity:glove,geometry:new pc.SphereGeometry({radius:.5,latitudeBands:6,longitudeBands:8})},{entity:cuff,geometry:new pc.CylinderGeometry({radius:.5,height:1,heightSegments:1,capSegments:8})}];
  });
}
// Same column-major LBS as production GhostBodyRender.update/updateBounds/vertex shader.
export function skinSurface(pc, surface, bones) {
  const palette = new Float32Array(256), matrix = new pc.Mat4();
  for (let i=0;i<16;i++) { matrix.mul2(bones[i].getLocalTransform(),new pc.Mat4().set(Array.from(surface.inverseBindMatrices.slice(i*16,i*16+16)))); palette.set(matrix.data,i*16); }
  const positions = new Float32Array(surface.positions.length);
  for (let i=0;i<positions.length/3;i++) for (let k=0;k<4;k++) { const b=surface.joints[i*4+k]*16,w=surface.weights[i*4+k],x=surface.positions[i*3],y=surface.positions[i*3+1],z=surface.positions[i*3+2]; for(let a=0;a<3;a++) positions[i*3+a]+=w*(palette[b+a]*x+palette[b+4+a]*y+palette[b+8+a]*z+palette[b+12+a]); }
  return { positions, palette };
}
