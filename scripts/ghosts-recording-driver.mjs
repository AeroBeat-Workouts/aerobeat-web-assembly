// IWER pose driver, adapted from installXrDriver in e2e-ghost-play.mjs.
// Only device poses change. The real XR input, calibration, equipment and judge run.
export async function installGhostXrRecordingDriver(game) {
  await game.evaluate(g => {
    const DIRS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0], 'up-left': [-Math.SQRT1_2, Math.SQRT1_2], 'up-right': [Math.SQRT1_2, Math.SQRT1_2], 'down-left': [-Math.SQRT1_2, -Math.SQRT1_2], 'down-right': [Math.SQRT1_2, -Math.SQRT1_2] };
    const NAMES = ['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right'];
    const yawQ = yaw => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
    const mul = (a, b) => [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0], a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
    const pitchQ = deg => { const h=deg*Math.PI/360; return [Math.sin(h),0,0,Math.cos(h)]; };
    const device=window.__xrDevice, baseHead={x:device.position.x,y:device.position.y,z:device.position.z};
    let between=0, now=0;
    const pose = (hand,jx,jy) => {
      const c=g.xrPresentation?.calibration; if(!c)return;
      const right=(jx-1.5)*c.cellMetres, up=c.shoulderHeightM+(jy-1)*c.cellMetres, f=c.hitPlaneDistanceM, sn=Math.sin(c.facingYawRad), co=Math.cos(c.facingYawRad), d=device.controllers[hand];
      d.position.set(c.bodyCentreM.x+right*co-f*sn,up,c.bodyCentreM.z-right*sn-f*co);
      // Original 60-degree scoring grip, with smooth modest rotations ONLY outside
      // all scoring windows. Smoothstep returns to exactly the scoring grip early.
      d.quaternion.set(...mul(yawQ(c.facingYawRad+between*.18*Math.sin(now/1700+(hand==='left'?0:1))),pitchQ(60+between*14*Math.sin(now/1300))));
    };
    let cacheSource=null, byHand={left:[],right:[]}, scoreTimes=[];
    const motions=new Map(); let frameMs=0,lastPoses=null,lastPoseMs=null;
    const tick=()=>{
      if(!g.xrPresentation||g.graph.gameplay.getSnapshot().session?.state!=='playing')return;
      const events=g.graph.content.getSnapshot().resolvedEvents;
      if(events!==cacheSource){
        cacheSource=events;byHand={left:[],right:[]};motions.clear();
        for(const e of events){const b=e.authoredBeat;
          if(b?.type==='note'&&['left','right'].includes(b.hand)&&Number.isInteger(b.placement))byHand[b.hand].push(e);
          else if(/^(straight|hook|uppercut)_(left|right)$/u.test(b?.type??'')&&Number.isInteger(e.spatialTarget?.targetCell??b.spatialTarget?.targetCell))byHand[b.type.endsWith('_left')?'left':'right'].push(e);
        }
        for(const h of ['left','right'])byHand[h].sort((a,b)=>a.centerTimestampMs-b.centerTimestampMs);
        scoreTimes=[...byHand.left,...byHand.right].map(e=>e.centerTimestampMs);
      }
      now=g.graph.audio.getClockSnapshot().positionSeconds*1000;
      const nearest=scoreTimes.reduce((d,t)=>Math.min(d,Math.abs(t-now)),Infinity);
      const v=Math.max(0,Math.min(1,(nearest-450)/550));between=v*v*(3-2*v);
      // At most 3cm translation / 5deg yaw / 3deg pitch, back at neutral before
      // a scoring trajectory. Calibration, bounds and safety remain untouched.
      device.position.set(baseHead.x+between*.03*Math.sin(now/1800),baseHead.y+between*.015*Math.sin(now/2100),baseHead.z+between*.025*Math.sin(now/1600));
      device.quaternion.set(...mul(yawQ(between*.087*Math.sin(now/2000)),pitchQ(between*3*Math.sin(now/1500))));
      const poses=g.currentEquipmentPoses;
      if(poses&&poses!==lastPoses){if(lastPoseMs!==null&&now>lastPoseMs&&now-lastPoseMs<400)frameMs=frameMs?frameMs*.9+(now-lastPoseMs)*.1:now-lastPoseMs;lastPoses=poses;lastPoseMs=now;}
      for(const hand of ['left','right']){
        const list=byHand[hand],i=list.findIndex(e=>e.centerTimestampMs+200>=now),e=i>=0?list[i]:null;
        if(!e){pose(hand,hand==='left'?-.6:3.6,-.7);continue;}
        const b=e.authoredBeat;
        if(b.type!=='note'){
          const c=g.xrPresentation.calibration,kin=window.__vrBoxing;let plan=motions.get(e);
          if(!plan){const cell=e.spatialTarget?.targetCell??b.spatialTarget.targetCell,family=b.type.split('_')[0],row=Math.floor(cell/4),tuning=g.boxingHeightTuning(g.graph),setup=g.activeSessionSetup??g.desiredGameSetup??{};
            const jy=tuning?tuning.shoulderWorldY+(tuning.offsets?.[family]??0):row===0?1+(setup.topRowReachWU??.25):row===2?1-(setup.bottomRowReachWU??.25):1;
            const athlete=kin.athlete(baseHead.y/.936),target={right:(cell%4-1.5)*c.cellMetres,up:c.shoulderHeightM+(jy-1)*c.cellMetres};
            plan={athlete,motion:kin.punchMotion(athlete,family,hand,target,c.hitPlaneDistanceM,4)};motions.set(e,plan);
          }
          const grip=kin.bodyToGrip(plan.athlete,hand,plan.motion.at(now-e.centerTimestampMs+Math.min(150,frameMs))),sn=Math.sin(c.facingYawRad),co=Math.cos(c.facingYawRad),r=grip.position.x,f=-grip.position.z,d=device.controllers[hand];
          d.position.set(c.bodyCentreM.x+r*co-f*sn,grip.position.y,c.bodyCentreM.z-r*sn-f*co);
          d.quaternion.set(...mul(mul(yawQ(c.facingYawRad),[grip.orientation.x,grip.orientation.y,grip.orientation.z,grip.orientation.w]),yawQ(between*.18*Math.sin(now/1400))));continue;
        }
        const col=b.placement%4,row=Math.floor(b.placement/4),dir=DIRS[typeof b.direction==='number'?NAMES[b.direction]:b.direction]??DIRS.down;
        const prev=list[i-1],next=list[i+1],room=Math.min(prev?e.centerTimestampMs-prev.centerTimestampMs:1e9,next?next.centerTimestampMs-e.centerTimestampMs:1e9),duration=Math.max(140,Math.min(360,room*.8)),length=2.4*duration/360,t=Math.max(0,Math.min(1,(now-(e.centerTimestampMs-duration/2))/duration)),s=(t-.5)*length;
        pose(hand,col+dir[0]*s,2-row+dir[1]*s);
      }
    };
    clearInterval(window.__ghostSwingTimer);window.__ghostSwingTimer=setInterval(tick,4);
  });
}

// Same current-run sharing/export boundary as e2e-ghost-play.mjs. Never read PB
// storage: an older, higher PB must not replace the run that just completed.
export async function exportCurrentGhostRecording(game) {
  return game.evaluate(async g => {
    const run=g.ghostCompletedRun;
    if(!run||!Number.isFinite(run.score)||run.score<0||run.sessionGeneration!==g.sessionGeneration)throw Error('No actual current completed run to export');
    const blob=await run.exportBlob();
    return {bytes:[...new Uint8Array(await blob.arrayBuffer())],score:run.score,inputKind:run.inputKind,compatibleIdentity:run.compatibleIdentity};
  });
}
