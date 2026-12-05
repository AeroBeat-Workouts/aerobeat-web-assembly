import test from 'node:test';
import assert from 'node:assert/strict';
import { installGhostXrRecordingDriver } from '../scripts/ghosts-recording-driver.mjs';

const rotate = (q,v) => {
  const [x,y,z,w]=q,[a,b,c]=v;
  return [(1-2*(y*y+z*z))*a+2*(x*y-z*w)*b+2*(x*z+y*w)*c,2*(x*y+z*w)*a+(1-2*(x*x+z*z))*b+2*(y*z-x*w)*c,2*(x*z-y*w)*a+2*(y*z+x*w)*b+(1-2*(x*x+y*y))*c];
};
const vector=(x=0,y=0,z=0)=>({x,y,z,set(a,b,c){this.x=a;this.y=b;this.z=c;}});
const quaternion=()=>({values:[0,0,0,1],set(...q){this.values=q;}});
const dirs={up:[0,1],down:[0,-1],left:[-1,0],right:[1,0],'up-left':[-Math.SQRT1_2,Math.SQRT1_2],'up-right':[Math.SQRT1_2,Math.SQRT1_2],'down-left':[-Math.SQRT1_2,-Math.SQRT1_2],'down-right':[Math.SQRT1_2,-Math.SQRT1_2]};

async function driver(direction,hand='left',facingYawRad=0,extraEvents=[]){
  let tick,ms=0,state='playing';
  const device={position:vector(0,1.6,0),quaternion:quaternion(),controllers:Object.fromEntries(['left','right'].map(h=>[h,{position:vector(),quaternion:quaternion()}]))};
  const calibration={cellMetres:.6,shoulderHeightM:1.4,hitPlaneDistanceM:.9,facingYawRad,bodyCentreM:{x:0,z:0}};
  const events=[{centerTimestampMs:1000,authoredBeat:{type:'note',hand,placement:5,direction}},...extraEvents];
  const game={xrPresentation:{calibration},graph:{gameplay:{getSnapshot:()=>({session:{state}})},content:{getSnapshot:()=>({resolvedEvents:events})},audio:{getClockSnapshot:()=>({positionSeconds:ms/1000})}}};
  const oldWindow=globalThis.window,oldInterval=globalThis.setInterval;
  try{
    globalThis.window={__xrDevice:device};
    globalThis.setInterval=(callback,interval)=>{assert.equal(interval,4);tick=callback;return 0;};
    await installGhostXrRecordingDriver({evaluate:async fn=>fn(game)});
  }finally{globalThis.window=oldWindow;globalThis.setInterval=oldInterval;}
  return {sample(time){ms=time;tick();const d=device.controllers[hand];return {p:[d.position.x,d.position.y,d.position.z],q:[...d.quaternion.values],head:[device.position.x,device.position.y,device.position.z]};},pause(){state='paused';}};
}

for(const [direction,axis] of Object.entries(dirs))test(`recording input ${direction}: wrist rotates through the cut with a forward swing arc`,async()=>{
  const d=await driver(direction),before=d.sample(800),mid=d.sample(1000),after=d.sample(1200);
  const dot=Math.min(1,Math.abs(before.q.reduce((n,x,i)=>n+x*after.q[i],0)));
  assert.ok(2*Math.acos(dot)*180/Math.PI>80,'real controller rotation across cut, not quiet-only variation');
  assert.ok(Math.hypot(...after.p.map((x,i)=>x-before.p[i]))>.15,'controller translates along an actual arc');
  const tip=pose=>rotate(pose.q,[0,0,-1]).map((v,i)=>pose.p[i]+v);
  const a=tip(before),b=tip(after);
  assert.ok((b[0]-a[0])*axis[0]+(b[1]-a[1])*axis[1]>.5,'blade sweeps in authored cut direction');
  const forward=rotate(mid.q,[0,0,-1]),hit=mid.p.map((x,i)=>x+forward[i]*.82);
  [-.3,1.4,-.9].forEach((v,i)=>assert.ok(Math.abs(hit[i]-v)<1e-9,'note crosses actual blade, not controller at hit plane'));
  assert.ok(-mid.p[2]<.5,'relaxed hand reach behind the hit plane');
  assert.ok(Math.hypot(...mid.head.map((x,i)=>x-[0,1.6,0][i]))>.01,'body lean remains during cut');
  for(const p of[before,mid,after])assert.ok(Math.abs(Math.hypot(...p.q)-1)<1e-12);
  d.pause();assert.deepEqual(d.sample(1400),after,'paused input does not animate from a wall clock');
});

test('recording input completes follow-through and recovers continuously between notes',async()=>{
  const d=await driver('up','left',0,[{centerTimestampMs:1600,authoredBeat:{type:'note',hand:'left',placement:5,direction:'left'}}]);
  for(const time of [1200,1300,1900,2200]){
    const a=d.sample(time-.01),b=d.sample(time+.01);
    assert.ok(Math.hypot(...a.p.map((x,i)=>x-b.p[i]))<.001,'no grip teleport at event handoff/recovery');
    const dot=Math.min(1,Math.abs(a.q.reduce((n,x,i)=>n+x*b.q[i],0)));
    assert.ok(2*Math.acos(dot)<.005,'no orientation snap at event handoff/recovery');
  }
  assert.deepEqual(d.sample(2300).p,d.sample(2400).p,'last note settles at rest');
});

test('recording input respects calibrated facing and both controller hands',async()=>{
  const yaw=Math.PI/3,d=await driver('up-right','right',yaw),mid=d.sample(1000),f=rotate(mid.q,[0,0,-1]);
  const hit=mid.p.map((x,i)=>x+f[i]*.82),expected=[-.3*Math.cos(yaw)-.9*Math.sin(yaw),1.4,.3*Math.sin(yaw)-.9*Math.cos(yaw)];
  expected.forEach((x,i)=>assert.ok(Math.abs(hit[i]-x)<1e-9));
});
