// Normal integration host only; parent owns serving, fake-camera flags and browser lock.
// No landmark override, route/guard writes, clock forcing, score or record injection.
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { isExpectedReadPixelsWarning, isExpectedPlaycanvasMeshWarning, isExpectedColliderOverlayVertexWarning } from './readpixels-console-policy.js';
import { captureGhostCanvasMotion, captureGhostNativeFrameProfile, isExpectedGhostMovieDecodeAbort } from './ghosts-canvas-motion.mjs';
import { installGhostXrRecordingDriver, exportCurrentGhostRecording } from './ghosts-recording-driver.mjs';
import { judgeToPresentationPoint } from '@aerobeat/web-contracts/equipment-contracts';

import { installGhostFrameObserver } from './ghosts-frame-observer.mjs';

function compareGhostEquipment(frame,wrists,parts){
 if(!frame||frame.opacity<=0||frame.equipmentPoses?.length!==2)return {observed:false};
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
 const quaternionError=(a,b)=>{
  const keys=['x','y','z','w'],an=Math.hypot(...keys.map(k=>a[k])),bn=Math.hypot(...keys.map(k=>b[k]));
  return Math.min(...[1,-1].map(sign=>Math.hypot(...keys.map(k=>a[k]/an-sign*b[k]/bn))));
 };
 const tools=frame.equipmentPoses.map(p=>{
  const side=p.role==='left_wrist'?'left':'right',tool=wrists.find(w=>w.name===`ghost-${side}-equipment`),hand=parts.find(h=>h.name===`ghost-${side}-hand`),hilt=parts.find(h=>h.name===`ghost-${side}-hilt`);
  if(!tool||!hand||!hilt)return {role:p.role,complete:false};
  // Same actor-root-local convention as GhostActor.setFrame: contract projects
  // X/Y; recorded depth and quaternion stay unchanged. Actor placement is outside
  // these local transforms, so neither world offset nor IK is an expected anchor.
  const projected=judgeToPresentationPoint(p.anchor),root={...projected,z:p.anchor.z},q=p.orientation,d=frame.mode==='flow'?.09*p.scale:0;
  const handCenter={x:root.x+d*(1-2*(q.y*q.y+q.z*q.z)),y:root.y+d*2*(q.x*q.y+q.w*q.z),z:root.z+d*2*(q.x*q.z-q.w*q.y)};
  return {role:p.role,complete:true,expected:{root,q,scale:p.scale,handCenter},actual:{root:tool.p,q:tool.q,scale:tool.scale,handCenter:hand.p,handQ:hand.q},rootErrorWU:distance(root,tool.p),quaternionError:quaternionError(q,tool.q),scaleError:Math.max(...['x','y','z'].map(k=>Math.abs(tool.scale[k]-p.scale))),handCenterErrorWU:distance(handCenter,hand.p),handQuaternionError:quaternionError(q,hand.q),...(frame.mode==='flow'?{handHiltCenterErrorWU:distance(hand.world,hilt.world)}:{})};
 });
 const head=parts.find(p=>p.name==='ghost-head'),projectedHead=frame.head?judgeToPresentationPoint(frame.head):null;
 const headBoundary=head&&projectedHead?{positionErrorWU:distance({...projectedHead,z:frame.head.z},head.p),quaternionError:frame.head.orientation?quaternionError(frame.head.orientation,head.q):0}:null;
 return {observed:true,mode:frame.mode,complete:tools.every(t=>t.complete),tools,head:headBoundary};
}
// Read-only fingerprint of the normal retained PB, including exact recording bytes.
async function readGhostBestFingerprint(g){
 const key=g.ghostRunKey;
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('aerobeat-ghost-best-v1');r.onupgradeneeded=()=>{r.transaction.abort();reject(Error('PB database absent'));};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 try{
  const record=await new Promise((resolve,reject)=>{const tx=db.transaction('bests','readonly'),r=tx.objectStore('bests').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
  if(!record)throw Error('Matching original PB absent');
  const bytes=await record.blob.arrayBuffer(),hash=await crypto.subtle.digest('SHA-256',bytes);
  return {key,score:record.score,metadata:record.metadata,bytes:bytes.byteLength,sha256:[...new Uint8Array(hash)].map(v=>v.toString(16).padStart(2,'0')).join('')};
 }finally{db.close();}
}
const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const flag = name => process.argv.includes(`--${name}`);
if (flag('help')) {
 console.log('Parent-owned remote browser only: AEROBEAT_E2E_BROWSER_WS=<Playwright WS> node scripts/e2e-ghosts-ingame.mjs --url=<normal-host-review-entry> --source=camera|xr|all --mode=flow|boxing|all --out=<dir> [--record-only --timeout=600000] [--require-fixed-limbs] [--require-follow-through] [--entry-url=<existing-Ghosts-page>] [--ghost-style=particles|shader --motion-seconds=4] [--profile-seconds=8 (1832x1920 viewport, actual buffers reported)]');
 console.log('Camera: browser must already have --use-fake-device-for-media-stream --use-fake-ui-for-media-stream --use-file-for-fake-video-capture=<whole-640x360.y4m>. The real 69.833333s/2095-frame human video loops during a 176s song; no frame holds. XR: scripted IWER poses through actual Play, not physical-headset evidence.');
 process.exit(0);
}
const url=arg('url'),out=path.resolve(arg('out')??'design/ghosts/evidence/ingame-local');
const source=arg('source')??'xr',modeSelection=arg('mode')??'all',recordOnly=flag('record-only'),timeout=Number(arg('timeout')??600000),proofAfterMs=Number(arg('proof-after-ms')??3000);
const ghostStyle=arg('ghost-style'),motionSeconds=Number(arg('motion-seconds')??0),profileSeconds=Number(arg('profile-seconds')??0);
assert.ok(Number.isFinite(profileSeconds)&&profileSeconds>=0&&profileSeconds<=12,'--profile-seconds=0..12');
assert.ok(ghostStyle===undefined||['particles','shader'].includes(ghostStyle),'--ghost-style=particles|shader');
assert.ok(Number.isFinite(motionSeconds)&&motionSeconds>=0&&motionSeconds<=12,'--motion-seconds=0..12');
assert.ok(!recordOnly||(!ghostStyle&&!motionSeconds&&!profileSeconds&&!flag('require-follow-through')),'Comparison controls never affect recording-only input runs');
assert.ok(Number.isFinite(proofAfterMs)&&proofAfterMs>=0&&proofAfterMs<=150000,'Proof time must be an original naturally reached song time');
assert.ok(url&&/^https?:\/\//u.test(url),'Supply actual --url');
assert.ok(['camera','xr','all'].includes(source),'--source=camera|xr|all');
assert.ok(['flow','boxing','all'].includes(modeSelection),'--mode=flow|boxing|all');
assert.ok(Number.isFinite(timeout)&&timeout>=180000,'--timeout must allow a complete real 176s song');
const ws=process.env.AEROBEAT_E2E_BROWSER_WS;
assert.ok(ws,'Parent must supply AEROBEAT_E2E_BROWSER_WS; this driver never launches a browser');
const qa=process.env.AEROBEAT_QA_REPO??'/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly';
const require=createRequire(path.join(qa,'package.json')),{chromium}=require('playwright');
const sources=source==='all'?['camera','xr']:[source],modes=modeSelection==='all'?['flow','boxing']:[modeSelection];
const iwer=sources.includes('xr')?readFileSync(process.env.AEROBEAT_IWER??path.resolve(qa,'../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js'),'utf8'):null;
const kin=sources.includes('xr')?readFileSync(new URL('./vr-boxing-kinematics.js',import.meta.url),'utf8').replace(/^export /gmu,''):null;
const browser=await chromium.connect(ws);let failed=false;
try {
 const entryUrl=arg('entry-url');
 if(entryUrl){
  const c=await browser.newContext({viewport:{width:1440,height:1200},deviceScaleFactor:1});
  try{const p=await c.newPage(),r=await p.goto(entryUrl,{waitUntil:'load'});assert.ok(r?.ok(),'Existing Ghosts page HTTP success');
   const link=p.getByRole('link',{name:/Play in-game ghost review/i});assert.ok(await link.isVisible(),'Clear existing-page review entry visible');assert.equal(await link.getAttribute('href').then(h=>new URL(h,entryUrl).href),new URL(url).href);
   await link.scrollIntoViewIfNeeded();await p.evaluate(()=>document.fonts.ready);mkdirSync(out,{recursive:true});const shot=path.join(out,'existing-ghosts-entry.png');await p.screenshot({path:shot,animations:'disabled'});
   let destination=p;if(await link.getAttribute('target')==='_blank'){const [opened]=await Promise.all([c.waitForEvent('page'),link.click()]);destination=opened;}else await link.click();
   await destination.waitForURL(url,{timeout:30000});writeFileSync(path.join(out,'existing-ghosts-entry.json'),JSON.stringify({pass:true,entryUrl,destination:destination.url(),label:'Play in-game ghost review',visible:true,screenshot:shot},null,2)+'\n');
  }finally{await c.close();}
 }
 for(const inputKind of sources)for(const mode of modes){
  const dir=path.join(out,`${inputKind}-${mode}`);mkdirSync(dir,{recursive:true});
  const report={pass:false,url,source:inputKind,gameplayMode:mode,recordOnly,checks:[],snapshots:[],captureObservations:[],errors:[],expectedConsole:[],screenshots:[],limitation:inputKind==='camera'?'Real MediaPipe over Derrick human fake-camera video, not continuous176s human performance: the whole69.833333s/2095-frame Y4M loops naturally; no artificial frame hold, no controlled landmarks. Parent owns and verifies browser file flags.':'Real browser/IWER software-emulated poses, not physical Quest or hardware GPU/native72or90Hz proof. Flow input rotates wrists110degrees through cuts with grip swing arcs and head lean; Boxing preserves its punch motion. Recorder samples received XR frames; ordinary calibration/safety and judge remain active.'};
  const context=await browser.newContext({viewport:{width:1440,height:1200},deviceScaleFactor:1,...(inputKind==='camera'?{permissions:['camera']}: {})});
  const page=await context.newPage();page.setDefaultTimeout(30000);let collecting=true;
  const check=(name,condition,detail=null)=>{report.checks.push({name,pass:Boolean(condition),detail});assert.ok(condition,`${inputKind}/${mode}: ${name}`);console.log(`PASS ${inputKind}/${mode} ${name}`);};
  page.on('pageerror',e=>{if(collecting)report.errors.push({type:'pageerror',message:e.message});});
  page.on('console',m=>{
   if(!collecting||!['error','warning'].includes(m.type()))return;
   const l=m.location(),hint=m.text()==='Canvas2D: Multiple readback operations using getImageData are faster with the willReadFrequently attribute set to true. See: https://html.spec.whatwg.org/multipage/canvas.html#concept-canvas-will-read-frequently'&&l.url.startsWith(new URL('assets/',url).href),row={type:m.type(),text:m.text(),location:l};
   if(hint||isExpectedReadPixelsWarning(m.type(),m.text(),l.url,l.lineNumber,l.columnNumber,url)||isExpectedPlaycanvasMeshWarning(m.type(),m.text())||isExpectedColliderOverlayVertexWarning(m.type(),m.text(),l.url))report.expectedConsole.push(row);else report.errors.push(row);
  });
  page.on('requestfailed',r=>{if(collecting)report.errors.push({type:'requestfailed',url:r.url(),resourceType:r.resourceType(),reason:r.failure()?.errorText});});
  page.on('response',r=>{if(collecting&&r.status()>=400)report.errors.push({type:'resource',url:r.url(),status:r.status()});});
  if(inputKind==='xr')await page.addInitScript({content:`${iwer};window.__xrDevice=new IWER.XRDevice(IWER.metaQuest2);window.__xrDevice.installRuntime({forceInstall:true});window.__vrBoxing=(()=>{${kin};return{athlete,tposeGrips,punchMotion,bodyToGrip};})();`});
  const game=page.locator('aero-game');
  const snapshot=async name=>{
   const value=await game.evaluate(g=>{
    const s=g.graph.gameplay.getSnapshot(),r=g.graph.renderer,a=r.ghostActor,x=window.__integration;
    const vec=v=>v?{x:v.x,y:v.y,z:v.z,...('w'in v?{w:v.w}:{})}:null;
    const entity=p=>({name:p.name,enabled:p.enabled,p:vec(p.getLocalPosition()),q:vec(p.getLocalRotation()),scale:vec(p.getLocalScale()),world:vec(p.getPosition()),worldQ:vec(p.getRotation())});
    const movement=g.playMovementRecorder?.snapshot?.(),track=g.graph.video.getRetainedCameraStream()?.getVideoTracks()[0];
    const pose=g.graph.cv.getLatestPoseFrame?.(),observation=window.__ghostFrameObservation;
    const supplied=observation?.actor===a&&a?.visible?observation.lastFrame:null;
    return {ghostFrameObservationCalls:observation?.calls??0,ghostFrameTrace:observation?.trace??[],followTarget:a?.followTarget?.slice()??null,bodyFollow:a?.bodyFollow?{songMs:a.bodyFollow.songMs,position:a.bodyFollow.position.slice(),velocity:a.bodyFollow.velocity.slice()}:null,suppliedGhostEquipment:supplied?{mode:supplied.mode,opacity:supplied.opacity,head:supplied.head,equipmentPoses:supplied.equipmentPoses}:null,state:s.session.state,purpose:s.session.purpose,songMs:s.session.timelinePositionMs,clock:g.graph.audio.getClockSnapshot(),score:s.scorePartitions?.[0]?.score??0,judgements:s.judgements.length,inputKind:g.sessionInputKind,packageId:g.graph.content.getSnapshot().packageId,variant:g.graph.content.getSnapshot().selectedVariant,ghostKey:g.ghostRunKey,eligible:g.ghostRunEligible,adaptiveContentDirty:g.adaptiveContentDirty,ghostMode:g.ghost.mode,ghostStatus:g.ghost.status,ghost:r.describe().ghost,ghostPose:a?.parts?.map(entity)??[],wrists:a?.wrists?.map(entity)??[],ghostRoot:a?.root?entity(a.root):null,opacity:a?.material?.getParameter('u_opacity')?.data,bandSpacing:a?.material?.getParameter('u_bandSpacing')?.data,xr:r.describe().xr,viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},lastError:g.lastError?.message??null,cv:g.graph.cv.getStatus(),camera:track?{state:track.readyState,label:track.label}:null,menuCamera:{status:x.camera?.status,readyState:x.camera?.video?.readyState,poses:x.camera?.session?.cv.getStatus().poseFrameCount??0},measuredPose:pose?{timestampMs:pose.timestampMs,landmarks:pose.landmarks}:null,devicePose:window.__xrDevice?{head:{p:vec(window.__xrDevice.position),q:vec(window.__xrDevice.quaternion)},hands:Object.fromEntries(['left','right'].map(h=>[h,{p:vec(window.__xrDevice.controllers[h].position),q:vec(window.__xrDevice.controllers[h].quaternion)}]))}:null,equipment:g.currentEquipmentPoses,recording:g.sessionInputKind==='xr'?(g.xrCapture??g.lastXrCapture)?.describe?.():movement?{status:movement.status,complete:movement.complete,finalSessionState:movement.finalSessionState,tickCount:movement.tickCount,measuredFrames:movement.measuredFrames}:null};
   });
   const row={name,wallMs:Date.now(),...value,ghostEquipmentBoundary:compareGhostEquipment(value.suppliedGhostEquipment,value.wrists,value.ghostPose)};report.snapshots.push(row);return row;
  };
  const shot=async(name,state)=>{await page.evaluate(()=>document.fonts.ready);const screenshot=path.join(dir,`${name}.png`);await page.screenshot({path:screenshot,animations:'disabled'});report.screenshots.push(screenshot);report.captureObservations.push({...state,name,screenshot,fontsReady:true,cssAnimationsFrozen:true});};
  // The normal native part projection and mouse / ray+trigger strategies from
  // e2e-integration round5-first-vertical. Never call onSelect or write its guards.
  const select=async key=>{
   await page.waitForFunction(key=>{const x=window.__integration,p=[...(x?.round5.kit?.items??[])].find(p=>p.key===key&&p.alive&&!p.removing&&!p.hidden);return p&&p.show>=.99&&p.want===1&&!x.menu.moving&&!p.disabled&&(typeof p.onSelect!=='function'||p.target?.live===true);},key);
   const target=await page.evaluate(key=>{const x=window.__integration,p=[...x.round5.kit.items].find(p=>p.key===key&&p.alive&&!p.removing&&!p.hidden),c=x.menu.app.graphicsDevice.canvas,b=c.getBoundingClientRect(),v=x.menu.context.camera.camera.worldToScreen(p.root.getPosition());return{id:p.id,x:b.left+v.x*b.width/c.width,y:b.top+v.y*b.height/c.height,vr:x.menu.xr.active};},key);
   if(!target.vr){
    check(`native target ${key} in viewport`,target.x>0&&target.x<1440&&target.y>0&&target.y<1200,target);
    await page.mouse.move(target.x,target.y);
    // Genuine camera wrists own hover while tracking. Click is a parallel native
    // path then; without tracking, allow exactly one mouse dwell (no second click).
    const tracking=await page.evaluate(()=>window.__integration.menu.hands.tracking);
    if(tracking)await page.mouse.click(target.x,target.y,{delay:80});
    else await page.waitForFunction(id=>{const p=[...window.__integration.round5.kit.items].find(p=>p.id===id);return!p||p.removing||p.flash>0;},target.id,{timeout:6000});
    const rest=await page.evaluate(()=>{const m=window.__integration.menu,c=m.app.graphicsDevice.canvas,b=c.getBoundingClientRect(),rs=Object.values(m.hands.targetsOnScreen()),spots=[[30,30],[1410,30],[30,1170],[1410,1170]];return spots.find(([x,y])=>rs.every(r=>{const sx=(x-b.left)*c.width/b.width,sy=(y-b.top)*c.height/b.height;return sx<r.left-20||sx>r.right+20||sy<r.top-20||sy>r.bottom+20;}))??spots[0];});
    await page.mouse.move(...rest,{steps:2});
   }else{
    await page.evaluate(()=>{const c=window.__xrDevice.controllers.right;c.updateButtonValue('trigger',0);c.quaternion.set(0,1,0,0);});await page.waitForTimeout(200);
    await page.evaluate(id=>{const x=window.__integration,m=x.menu,d=window.__xrDevice,c=d.controllers.right,p=[...x.round5.kit.items].find(p=>p.id===id),R=m.context.camera.parent.getPosition(),h=d.position;c.position.set(h.x+.18,h.y-.35,h.z-.25);const t=p.root.getPosition(),dx=t.x-R.x-c.position.x,dy=t.y-R.y-c.position.y,dz=t.z-R.z-c.position.z,L=Math.hypot(dx,dy,dz);let q=[dy/L,-dx/L,0,1-dz/L],n=Math.hypot(...q);c.quaternion.set(...q.map(v=>v/n));},target.id);await page.waitForTimeout(400);
    await page.waitForFunction(id=>window.__integration.menu.hands.targets.find(t=>t.name===id)?.hovered===true,target.id);
    await page.evaluate(()=>window.__xrDevice.controllers.right.updateButtonValue('trigger',1));
    try{await page.waitForFunction(id=>{const p=[...window.__integration.round5.kit.items].find(p=>p.id===id);return!p||p.removing||p.flash>0;},target.id,{timeout:6000});await page.waitForTimeout(150);}finally{await page.evaluate(()=>window.__xrDevice.controllers.right.updateButtonValue('trigger',0));}
   }await page.waitForTimeout(350);
  };
  try{
   const response=await page.goto(url,{waitUntil:'load',timeout:90000});check('actual review entry loads',response?.ok());
   report.moduleScripts=await page.locator('script[type=module][src]').evaluateAll(n=>n.map(e=>e.src));
   await page.waitForFunction(()=>{const g=document.querySelector('aero-game');return g?.graph&&g.ghost?.mode==='personal_best'&&g.graph.content.getSnapshot().packageId==='ab-songpkg-bad-hatter-ebcf0c878055-easy'&&!g.pendingLibrarySelection;},null,{timeout:180000});
   await page.waitForFunction(()=>['setup','home'].includes(window.__integration?.round5.route)&&!window.__integration.menu.moving,null,{timeout:60000});
   check('passive facade and actor observers installed',await game.evaluate(installGhostFrameObserver));
    const ready=await snapshot('ready');check('bootstrap selects real chart without starting',ready.state!=='playing'&&!ready.lastError,ready);
   const shell=await page.evaluate(()=>{const x=window.__integration,g=x.game;return{route:x.round5.route,gameControlsRetired:g.shadowRoot.querySelector('[data-role=menu-button]')?.getBoundingClientRect().width===0||getComputedStyle(document.getElementById('game')).visibility==='hidden'};});
   check('actual normal integration host owns review',shell.gameControlsRetired,shell);await shot('review-ready',ready);
   if(inputKind==='camera'){
    assert.equal(shell.route,'setup','Fresh context must use native Webcam Setup, not bypass it');
    await select('setup-webcam');await select('allow-camera');
    await page.waitForFunction(()=>{const c=window.__integration.camera;return c?.session&&c.video?.readyState>=2&&c.session.cv.getStatus().poseFrameCount>3;},null,{timeout:120000});
    const framing=await snapshot('camera-framing');check('real video and MediaPipe before gameplay calibration',framing.menuCamera.poses>3&&framing.songMs===0&&framing.judgements===0&&!framing.eligible,framing.menuCamera);await shot('camera-framing',framing);await select('camera-continue');
   }else{
    if(shell.route==='setup'){await select('setup-vr');await select('enter-vr');}else await page.locator('button.aerobeat-vr-button').click();
    await page.waitForFunction(()=>window.__integration.menu.xr.active);await page.evaluate(()=>{window.__xrDevice.position.set(0,1.6,0);window.__xrDevice.quaternion.set(0,0,0,1);});await page.waitForTimeout(1200);if(shell.route==='setup')await select('enter-vr');
   }
   await page.waitForFunction(()=>window.__integration.round5.route==='home'&&!window.__integration.menu.moving);
   await select('daily');await select('mode-'+mode);await select('play');
   if(inputKind==='xr'){
    await page.evaluate(()=>{for(const [h,x]of[['left',-.2],['right',.2]])window.__xrDevice.controllers[h].position.set(x,1,-.2);});
    await page.waitForFunction(()=>{const g=document.querySelector('aero-game');return g.sessionInputKind==='xr'&&g.graph.renderer.describe().xr.presenting;});
    await page.evaluate(mode=>{const d=window.__xrDevice;if(mode==='boxing'){const t=window.__vrBoxing.tposeGrips(window.__vrBoxing.athlete(d.position.y/.936));for(const h of['left','right']){const p=t[h].position;d.controllers[h].position.set(d.position.x+p.x,p.y,d.position.z+.08+p.z);d.controllers[h].quaternion.set(0,0,0,1);}}else{d.controllers.left.position.set(-.8,1.4,-.05);d.controllers.right.position.set(.8,1.4,-.05);}},mode);
    await page.waitForFunction(()=>['countdown','playing'].includes(document.querySelector('aero-game').graph.gameplay.getSnapshot().session.state),null,{timeout:60000});
    await installGhostXrRecordingDriver(game);
   }else{
    await page.waitForFunction(()=>{const g=document.querySelector('aero-game');return g.sessionInputKind==='camera'&&['calibrating','countdown','playing'].includes(g.graph.gameplay.getSnapshot().session.state)&&g.graph.cv.getStatus().poseFrameCount>3;},null,{timeout:120000});
    await shot('calibration',await snapshot('calibration'));
   }
   await page.waitForFunction(()=>document.querySelector('aero-game').graph.gameplay.getSnapshot().session.state==='playing',null,{timeout:120000});
   const started=await snapshot('started');check('ordinary calibrated Play has correct input and mode',started.purpose==='play'&&started.inputKind===inputKind&&started.variant?.mode===mode&&started.packageId===ready.packageId&&started.eligible&&!started.adaptiveContentDirty,started);
   if(inputKind==='camera')check('real camera lifecycle handed to actual game CV',started.camera?.state==='live'&&started.cv.lifecycleState==='running'&&started.cv.poseFrameCount>3,started.cv);
   if(recordOnly){
    if(inputKind==='camera'){
      const faceData=await page.evaluate(async()=>{const g=document.querySelector('aero-game'),r=g.playMovementRecorder;await r.flush();const stored=await r.readRows('rawPoses',0,Math.min(3,r.snapshot().counts.rawPoses??0)),names=['left_eye','right_eye','mouth_left','mouth_right'],has=row=>names.every(name=>row?.landmarks?.some(p=>p.name===name&&Number.isFinite(p.z)));return{liveNames:g.graph.cv.getLatestPoseFrame()?.landmarks?.map(p=>p.name),storedNames:stored[0]?.landmarks?.map(p=>p.name),liveFaceDepth:has(g.graph.cv.getLatestPoseFrame()),storedFaceDepth:stored.some(has)};});
      check('actual CPU worker and original recorder retain measured face/depth before full run',faceData.liveFaceDepth&&faceData.storedFaceDepth,faceData);
     }
     const began=Date.now();let completed;
    while(Date.now()-began<timeout){
     const s=await snapshot('recording-progress');
     if(s.state==='completed'){completed=s;break;}
     assert.ok(['playing','paused_tracking','calibrating','countdown'].includes(s.state),`Unexpected recording state: ${s.state}`);
     assert.ok(s.eligible&&!s.adaptiveContentDirty&&s.ghostKey===started.ghostKey&&s.packageId===started.packageId,'Recording must remain genuine fixed-chart unseeked Play');
     await page.waitForTimeout(1000);
    }
    check('whole176s song naturally completes in real walltime',completed?.state==='completed'&&completed.songMs>=170000&&completed.judgements>0&&Date.now()-began>=165000,completed??{timeout});
    report.recordingWallMs=Date.now()-began;
    await page.waitForFunction(()=>{const g=document.querySelector('aero-game');return g.ghostCompletedRun?.sessionGeneration===g.sessionGeneration;},null,{timeout:15000});
    const exported=await exportCurrentGhostRecording(game),file=path.join(dir,`${inputKind}-completed-numeric.${inputKind==='xr'?'abxc.gz':'jsonl.gz'}`);
    writeFileSync(file,Buffer.from(exported.bytes));report.exportedCapture={path:file,bytes:exported.bytes.length,score:exported.score,inputKind:exported.inputKind,compatibleIdentity:exported.compatibleIdentity};
    check('export actual current recorder bytes and final score, never older PB',exported.bytes.length>0&&exported.inputKind===inputKind&&exported.score===completed.score,report.exportedCapture);await shot('completed',completed);
   }else{
    report.proofAfterMs=proofAfterMs;
     await page.waitForFunction(ms=>{const g=document.querySelector('aero-game'),r=g.graph.renderer.describe().ghost;return g.graph.gameplay.getSnapshot().session.timelinePositionMs>ms&&g.ghost.status==='Personal best ready'&&r.visible&&r.visiblePartCount>0;},proofAfterMs,{timeout:Math.max(45000,proofAfterMs+15000)});
    if(ghostStyle){
      report.ghostStyle=await game.evaluate((g,style)=>{const actor=g.graph.renderer.ghostActor;actor.setStyle(style);return actor.describe();},ghostStyle);
      check('requested comparison treatment uses one textureless body draw',report.ghostStyle.style===ghostStyle&&report.ghostStyle.bodyDrawCalls===1&&report.ghostStyle.bodyTextureCount===0,report.ghostStyle);
     }
     check('passive actual actor frame observer installed',await game.evaluate(installGhostFrameObserver));
     await page.waitForFunction(()=>{const o=window.__ghostFrameObservation;return o?.calls>0&&o.lastFrame?.opacity>0&&o.actor.visible;},null,{timeout:15000});
     const moviePromise=motionSeconds?captureGhostCanvasMotion(page,motionSeconds):null;moviePromise?.catch(()=>{});
      const samples=[];for(let i=0;i<8;i++){const s=await snapshot(`motion-${i}`);if(s.ghost.visible)samples.push(s);await page.waitForTimeout(400);}
      if(moviePromise){const {base64,...movie}=await moviePromise,file=`${inputKind}-motion.webm`,bytes=Buffer.from(base64,'base64');assert.equal(bytes.length,movie.bytes);assert.ok(bytes.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3])));writeFileSync(path.join(dir,file),bytes);report.nativeMotion={file,style:ghostStyle??'default',...movie};check('actual normal Play canvas motion video decodes with naturally advancing song time',movie.canvasOnly&&movie.naturalNormalPlay&&movie.width>0&&movie.height>0,report.nativeMotion);}
    const first=samples[0],next=samples.at(-1);
    check('matching PB is ready with advancing full-human/tool pose',samples.length>=2&&next.ghost.mode===mode&&next.ghost.actorCount===1&&next.songMs>first.songMs+500&&JSON.stringify(first.ghostPose)!==JSON.stringify(next.ghostPose),{first,next});
    const observed=samples.filter(s=>s.ghostEquipmentBoundary.observed);
     check('actual supplied ghost frames observed at motion snapshots',observed.length>0,{samples:observed.length,setFrameCalls:next.ghostFrameObservationCalls});
     const errors=['rootErrorWU','quaternionError','scaleError','handCenterErrorWU','handQuaternionError',...(mode==='flow'?['handHiltCenterErrorWU']:[])],tolerance=Object.fromEntries(errors.map(k=>[k,k.includes('Quaternion')||k==='quaternionError'?2e-5:1e-4]));
     report.ghostEquipmentPoseErrors={frameSamples:observed.length,setFrameCalls:next.ghostFrameObservationCalls,tolerance,max:Object.fromEntries(errors.map(k=>[k,Math.max(...observed.flatMap(s=>s.ghostEquipmentBoundary.tools.map(t=>t[k]??Infinity)))]))};
     check('supplied recorded equipment roots rotations and visible hands match actual actor transforms',observed.every(s=>s.ghostEquipmentBoundary.mode===mode&&s.ghostEquipmentBoundary.complete&&s.ghostEquipmentBoundary.tools.every(t=>errors.every(k=>Number.isFinite(t[k])&&t[k]<=tolerance[k]))),report.ghostEquipmentPoseErrors);
     if(flag('require-follow-through')){
       const finite8=v=>Array.isArray(v)&&v.length===8&&v.every(Number.isFinite);
       const follows=observed.filter(s=>finite8(s.followTarget)&&finite8(s.bodyFollow?.position)&&finite8(s.bodyFollow?.velocity)&&Number.isFinite(s.bodyFollow.songMs));
       report.followThrough=follows.map(s=>({songMs:s.songMs,springMs:s.bodyFollow.songMs,lag:s.followTarget.map((v,i)=>v-s.bodyFollow.position[i]),velocity:s.bodyFollow.velocity}));
       const movingHead=observed.some((s,i)=>i>0&&s.songMs>observed[i-1].songMs&&JSON.stringify(s.suppliedGhostEquipment.head)!==JSON.stringify(observed[i-1].suppliedGhostEquipment.head));
       const movingWrists=observed.some((s,i)=>i>0&&s.songMs>observed[i-1].songMs&&JSON.stringify(s.suppliedGhostEquipment.equipmentPoses)!==JSON.stringify(observed[i-1].suppliedGhostEquipment.equipmentPoses));
       check('naturally advancing original head and wrists drive nonzero inferred body lag',follows.length>=2&&movingHead&&movingWrists&&follows.at(-1).bodyFollow.songMs>follows[0].bodyFollow.songMs&&report.followThrough.some(s=>s.lag.some(v=>Math.abs(v)>1e-6)),report.followThrough);
       check('follow-through leaves original raw head position and rotation authoritative',observed.every(s=>s.ghostEquipmentBoundary.head&&s.ghostEquipmentBoundary.head.positionErrorWU<=1e-4&&s.ghostEquipmentBoundary.head.quaternionError<=2e-5),observed.map(s=>({songMs:s.songMs,...s.ghostEquipmentBoundary.head})));
      }
      const names=next.ghostPose.filter(p=>p.enabled).map(p=>p.name);
    check('head torso hips legs and mode tools enabled (no fixed part count)', ['head','torso','hips','left-foot','right-foot'].every(n=>names.includes('ghost-'+n))&&['left','right'].every(h=>names.includes(`ghost-${h}-${mode==='flow'?'blade':'glove'}`)),names);
    report.limbLengthSamples=samples.map(s=>({songMs:s.songMs,limbs:s.ghostPose.filter(p=>/upper-arm|forearm/u.test(p.name)).map(p=>({name:p.name,length:p.scale.y}))}));
    if(flag('require-fixed-limbs')||next.ghost.presentationScale===1){
     const base=report.limbLengthSamples[0].limbs;
     check('new rig keeps four arm segment lengths fixed',base.length===4&&report.limbLengthSamples.every(s=>s.limbs.length===4&&s.limbs.every(p=>p.length>0&&Math.abs(p.length-base.find(b=>b.name===p.name)?.length)<1e-5)),report.limbLengthSamples);
    }
    await shot('advancing',next);
     if(profileSeconds){report.nativeFrameProfile=await captureGhostNativeFrameProfile(page,profileSeconds);check('actual normal-game frame profile observes rendered frames with the body present',report.nativeFrameProfile.rows.length>=2&&report.nativeFrameProfile.rows.some(r=>r.ghostVisible&&r.bodyDrawCalls>0),{frames:report.nativeFrameProfile.rows.length,visible:report.nativeFrameProfile.rows.filter(r=>r.ghostVisible).length,canvas:report.nativeFrameProfile.canvas,xrFramebuffer:report.nativeFrameProfile.xrFramebuffer});}
    let paused=false;const deadline=Date.now()+15000;while(Date.now()<deadline&&!paused){paused=await game.evaluate(async g=>{if(!g.graph.renderer.describe().ghost.visible)return false;await g.pause('ghost_review_qa');return true;});if(!paused)await page.waitForTimeout(50);}check('real visible pose manually paused',paused);
    await page.waitForFunction(()=>document.querySelector('aero-game').graph.gameplay.getSnapshot().session.state==='paused_manual');
    await page.addStyleTag({content:'* { animation:none !important; transition:none !important; }'});
    const start=await snapshot('paused-start');await page.waitForTimeout(500);const end=await snapshot('paused-end');
    check('manual pause freezes song-clock and rendered pose',Math.abs(end.songMs-start.songMs)<1&&!end.clock.playing&&JSON.stringify(start.ghostPose)===JSON.stringify(end.ghostPose));
     if(flag('require-follow-through'))check('manual pause freezes exact bodyFollow position velocity and song clock across wall time',start.bodyFollow!==null&&end.songMs===start.songMs&&end.clock.positionSeconds===start.clock.positionSeconds&&!start.clock.playing&&!end.clock.playing&&end.wallMs-start.wallMs>=500&&JSON.stringify(start.bodyFollow)===JSON.stringify(end.bodyFollow),{start:{wallMs:start.wallMs,songMs:start.songMs,bodyFollow:start.bodyFollow},end:{wallMs:end.wallMs,songMs:end.songMs,bodyFollow:end.bodyFollow}});
     await shot(`${inputKind}-paused`,end);
     if(flag('require-follow-through')){
      // Both seeks use normal paused Play: the existing XR driver holds raw devices.
      // Never resume or request another renderer tick to mask a disappearing ghost.
      const originalBest=await game.evaluate(readGhostBestFingerprint);report.seekTests=[];
      const seek=async(label,requestedMs)=>{
       const before=await snapshot(`${label}-before`);
       check(`${label} requests a real large song-time jump`,Math.abs(requestedMs-before.songMs)>=250&&before.state==='paused_manual');
       const mark=await page.evaluate(()=>performance.now());
       const committed=await game.evaluate(async(g,ms)=>{g.enqueueVisualTestSeek(ms);await g.transportIntentTail;return{state:g.graph.gameplay.getSnapshot().session.state,songMs:g.graph.gameplay.getSnapshot().session.timelinePositionMs,clock:g.graph.audio.getClockSnapshot()};},requestedMs);
       const observation={label,requestedMs,committed,firstRendered:null};report.seekTests.push(observation);
       // Await async source sampling, then use the first actual post-scene spring
       // result, not the earlier facade call that only stages its target.
       await page.waitForFunction(({mark,requestedMs})=>window.__ghostFrameObservation.trace.some(r=>r.observedAtMs>=mark&&!r.nullFrame&&r.opacity>0&&r.visible&&Math.abs(r.songMs-requestedMs)<1&&Math.abs(r.renderSongMs-requestedMs)<1),{mark,requestedMs},{timeout:8000}).catch(()=>{});
       observation.firstRendered=await page.evaluate(({mark,requestedMs})=>window.__ghostFrameObservation.trace.find(r=>r.observedAtMs>=mark&&!r.nullFrame&&r.opacity>0&&r.visible&&Math.abs(r.songMs-requestedMs)<1&&Math.abs(r.renderSongMs-requestedMs)<1)??null,{mark,requestedMs});
       const after=await snapshot(`${label}-after`);observation.after=after;observation.bestAfter=await game.evaluate(readGhostBestFingerprint);
       check(`${label} actual audio/gameplay seek commits coherently and remains paused`,committed.state==='paused_manual'&&!committed.clock.playing&&Math.abs(committed.songMs-requestedMs)<1&&Math.abs(committed.clock.positionSeconds*1000-requestedMs)<1,committed);
       const row=observation.firstRendered;
       check(`${label} async seek presents a nonnull newly rendered ghost without resuming`,row!==null&&after.ghost.visible&&after.state==='paused_manual'&&!after.clock.playing,observation);
       check(`${label} first rendered spring resets exactly to actual target with zero velocity`,row.bodyFollow?.position?.length===8&&row.followTarget?.length===8&&row.bodyFollow.position.every((v,i)=>Math.abs(v-row.followTarget[i])<=1e-9)&&row.bodyFollow.velocity.every(v=>v===0)&&Math.abs(row.bodyFollow.songMs-requestedMs)<1,row);
       const boundary=after.ghostEquipmentBoundary;
       check(`${label} new recorded pose is sampled with raw head/tools authoritative`,JSON.stringify(after.suppliedGhostEquipment)!==JSON.stringify(before.suppliedGhostEquipment)&&boundary.observed&&boundary.complete&&boundary.head?.positionErrorWU<=1e-4&&boundary.head.quaternionError<=2e-5&&boundary.tools.every(t=>errors.every(k=>Number.isFinite(t[k])&&t[k]<=tolerance[k])),boundary);
       if(inputKind==='xr')check(`${label} normal seek leaves raw live head/controllers unchanged`,JSON.stringify(before.devicePose)===JSON.stringify(after.devicePose));
       check(`${label} cannot overwrite original PB identity score or bytes`,!after.eligible&&after.ghostKey===before.ghostKey&&JSON.stringify(observation.bestAfter)===JSON.stringify(originalBest),originalBest);
       await page.waitForTimeout(500);const frozen=await snapshot(`${label}-frozen`);
       check(`${label} newly sampled paused pose and spring stay frozen across wall time`,frozen.wallMs-after.wallMs>=500&&frozen.state==='paused_manual'&&!frozen.clock.playing&&frozen.songMs===after.songMs&&frozen.clock.positionSeconds===after.clock.positionSeconds&&frozen.ghost.visible&&JSON.stringify(frozen.bodyFollow)===JSON.stringify(after.bodyFollow)&&JSON.stringify(frozen.ghostPose)===JSON.stringify(after.ghostPose));
       await shot(label,frozen);return frozen;
      };
      const backwardMs=Math.max(500,Math.round(end.songMs)-3000);
      const back=await seek('backward-seek',backwardMs);
      await seek('paused-forward-seek',Math.min(Math.round(back.clock.durationSeconds*1000)-2000,backwardMs+5000));
     }
   }
   const final=await snapshot('final');report.expectedRequests=report.errors.filter(e=>isExpectedGhostMovieDecodeAbort(e,report.nativeMotion));report.errors=report.errors.filter(e=>!isExpectedGhostMovieDecodeAbort(e,report.nativeMotion));check('no actual game or browser errors',report.errors.length===0&&!final.lastError,report.errors);report.pass=true;
  }catch(error){failed=true;report.failure={message:error.message,stack:error.stack};console.error(`FAIL ${inputKind}/${mode}: ${error.message}`);try{await shot('failure',await snapshot('failure'));}catch{}}
  finally{collecting=false;await context.close();writeFileSync(path.join(dir,`${inputKind}-result.json`),JSON.stringify(report,null,2)+'\n');}
 }
}finally{await browser.close();}
if(failed)process.exitCode=1;
