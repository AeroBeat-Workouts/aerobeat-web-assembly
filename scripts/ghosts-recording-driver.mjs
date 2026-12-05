// IWER pose driver, adapted from installXrDriver in e2e-ghost-play.mjs.
// Only device poses change. The real XR input, calibration, equipment and judge run.
export async function installGhostXrRecordingDriver(game) {
  await game.evaluate(g => {
    const DIRS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0], 'up-left': [-Math.SQRT1_2, Math.SQRT1_2], 'up-right': [Math.SQRT1_2, Math.SQRT1_2], 'down-left': [-Math.SQRT1_2, -Math.SQRT1_2], 'down-right': [Math.SQRT1_2, -Math.SQRT1_2] };
    const NAMES = ['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right'];
    const yawQ = yaw => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
    const mul = (a, b) => [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0], a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
    const pitchQ = deg => { const h=deg*Math.PI/360; return [Math.sin(h),0,0,Math.cos(h)]; };
    const normal=v=>{const n=Math.hypot(...v);return v.map(x=>x/n);};
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const turn=(v,a,t)=>{const c=Math.cos(t),s=Math.sin(t),d=v.reduce((n,x,i)=>n+x*a[i],0),k=cross(a,v);return v.map((x,i)=>x*c+k[i]*s+a[i]*d*(1-c));};
    // Controller forward is -Z. This changes its true rotation, not saved data.
    const gripQ=v=>v[2]>.999999?[0,1,0,0]:normal([v[1],-v[0],0,1-v[2]]);
    const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
    const blendQ=(a,b,t)=>{const sign=a.reduce((n,x,i)=>n+x*b[i],0)<0?-1:1;return normal(a.map((x,i)=>x+(sign*b[i]-x)*t));};
    const device=window.__xrDevice, baseHead={x:device.position.x,y:device.position.y,z:device.position.z};
    let between=0, now=0;
    const put = (hand,p,q) => {
      const c=g.xrPresentation?.calibration;if(!c)return;
      const sn=Math.sin(c.facingYawRad),co=Math.cos(c.facingYawRad),d=device.controllers[hand];
      d.position.set(c.bodyCentreM.x+p[0]*co+p[2]*sn,p[1],c.bodyCentreM.z-p[0]*sn+p[2]*co);
      d.quaternion.set(...mul(yawQ(c.facingYawRad),q));
    };
    const rest = hand => {
      const c=g.xrPresentation.calibration,side=hand==='left'?-1:1;
      return {p:[side*.24,c.shoulderHeightM-.25,-.32],q:gripQ(normal([side*.08,-.25,-1]))};
    };
    const flowCut = (hand,event,previous,next) => {
      const c=g.xrPresentation.calibration,b=event.authoredBeat,r=rest(hand);
      const direction=DIRS[typeof b.direction==='number'?NAMES[b.direction]:b.direction]??DIRS.down;
      const cut=[direction[0],direction[1],0],col=b.placement%4,row=Math.floor(b.placement/4);
      const target=[(col-1.5)*c.cellMetres,c.shoulderHeightM+(1-row)*c.cellMetres,-c.hitPlaneDistanceM];
      const aim=normal(target.map((x,i)=>x-r.p[i])),axis=normal(cross(aim,cut));
      const room=Math.min(previous?event.centerTimestampMs-previous.centerTimestampMs:1e9,next?next.centerTimestampMs-event.centerTimestampMs:1e9);
      const duration=Math.max(90,Math.min(520,room*.55)),ramp=Math.min(240,Math.max(1,(room-duration)/2));
      const progress=Math.max(0,Math.min(1,(now-event.centerTimestampMs)/duration+.5)),angle=(smooth(progress)-.5)*110*Math.PI/180;
      const forward=turn(aim,axis,angle);
      // Aim a point .82m along the actual 1m blade through the note at mid-cut.
      // Unlike R2, the controller is not placed at the .9m hit plane itself.
      const centre=target.map((x,i)=>x-aim[i]*.82);
      const arc=centre.map((x,i)=>x+cut[i]*Math.sin(angle)*.13+aim[i]*(Math.cos(angle)-1)*.05);
      const approach=smooth((now-(event.centerTimestampMs-duration/2-ramp))/ramp);
      const recovery=1-smooth((now-(event.centerTimestampMs+duration/2))/ramp),weight=approach*recovery;
      // Fit preparation/recovery between notes, without a truncated-pose teleport.
      put(hand,r.p.map((x,i)=>x+(arc[i]-x)*weight),blendQ(r.q,gripQ(forward),weight));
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
      // Coordinated modest lean remains present THROUGH cuts, not only rests.
      // These are actual simulated device poses; calibration/scoring stay normal.
      device.position.set(baseHead.x+.065*Math.sin(now/1800),baseHead.y-.025*(1+Math.sin(now/1300)),baseHead.z+.045*Math.sin(now/1600));
      device.quaternion.set(...mul(yawQ(.11*Math.sin(now/2000)),pitchQ(5*Math.sin(now/1500))));
      const poses=g.currentEquipmentPoses;
      if(poses&&poses!==lastPoses){if(lastPoseMs!==null&&now>lastPoseMs&&now-lastPoseMs<400)frameMs=frameMs?frameMs*.9+(now-lastPoseMs)*.1:now-lastPoseMs;lastPoses=poses;lastPoseMs=now;}
      for(const hand of ['left','right']){
        const list=byHand[hand],flow=list[0]?.authoredBeat?.type==='note';
        const i=flow?list.findIndex((e,j)=>j===list.length-1||now<=(e.centerTimestampMs+list[j+1].centerTimestampMs)/2):list.findIndex(e=>e.centerTimestampMs+200>=now),e=i>=0?list[i]:null;
        if(!e){const r=rest(hand);put(hand,r.p,r.q);continue;}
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
        flowCut(hand,e,list[i-1],list[i+1]);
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
