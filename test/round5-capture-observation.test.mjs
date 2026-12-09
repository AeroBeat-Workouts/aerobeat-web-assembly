// Observer delegation/data-shape tests only; NOT fake product flows or render proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { installFeatureProofMedia } from '../scripts/feature-proof-media.mjs';
import { installRound5CanvasObserver, observeRound5Capture, captureRound5Snapshot } from '../scripts/round5-capture-observation.mjs';

function browserRealm() {
  const realm = vm.createContext({});
  vm.runInContext(`
    globalThis.window = globalThis;
    class CanvasRenderingContext2D {
      constructor() { this.canvas = {}; this.fillStyle = '#123456'; this.strokeStyle = '#abcdef'; this.lineWidth = 7; this.calls = []; }
      get font() { return '17px ObserverTest'; }
      getTransform() { return { toFloat64Array: () => new Float64Array([1,0,0,1,4,5]) }; }
    }
    globalThis.CanvasRenderingContext2D = CanvasRenderingContext2D;
    for (const name of ['fillText','strokeText','roundRect','fill','stroke','fillRect','strokeRect'])
      Object.defineProperty(CanvasRenderingContext2D.prototype, name, { configurable:true, writable:true, enumerable:false,
        value:function(...args) { if (args[0] === 'throw') throw sentinel; this.calls.push({receiver:this,args}); return result; } });
    globalThis.sentinel = new Error('native failure'); globalThis.result = {};
    globalThis.ctx = new CanvasRenderingContext2D();
  `, realm);
  return realm;
}
const run = (realm, fn, arg) => vm.runInContext(`(${fn.toString()})(${arg === undefined ? '' : JSON.stringify(arg)})`, realm);

test('opt-in Canvas delegation preserves receiver, arguments, return, exceptions and existing getters', () => {
  const realm = browserRealm();
  const proto = realm.CanvasRenderingContext2D.prototype;
  const fontDescriptor = Object.getOwnPropertyDescriptor(proto, 'font');
  const originalFlags = Object.getOwnPropertyDescriptor(proto, 'fillText');
  run(realm, installRound5CanvasObserver);
  const installed = proto.fillText;
  run(realm, installRound5CanvasObserver);
  assert.equal(proto.fillText, installed, 'installation is idempotent');
  assert.equal(realm.ctx.fillText('recorded', 4, 5), realm.result);
  assert.equal(realm.ctx.calls[0].receiver, realm.ctx);
  assert.deepEqual(Array.from(realm.ctx.calls[0].args), ['recorded',4,5]);
  assert.throws(() => realm.ctx.fillText('throw'), error => error === realm.sentinel);
  assert.deepEqual(Object.getOwnPropertyDescriptor(proto, 'font'), fontDescriptor);
  for (const key of ['enumerable','configurable','writable']) assert.equal(Object.getOwnPropertyDescriptor(proto, 'fillText')[key], originalFlags[key]);
  const reading = realm.__round5CaptureObservation.read(realm.ctx.canvas);
  assert.equal(reading.operations.length, 1);
  assert.equal(reading.operations[0].font, '17px ObserverTest');
  assert.equal(reading.operations[0].fill, '#123456');
});

test('observation failure cannot replace native result; records are bounded and copied', () => {
  const realm = browserRealm();
  run(realm, installRound5CanvasObserver);
  const transform = realm.ctx.getTransform;
  realm.ctx.getTransform = () => { throw new Error('unobservable'); };
  assert.equal(realm.ctx.fillRect(1,2,3,4), realm.result);
  realm.ctx.getTransform = transform;
  for (let n=0; n<4097; n++) realm.ctx.roundRect(1,2,3,4,[5,6]);
  const first = realm.__round5CaptureObservation.read(realm.ctx.canvas);
  assert.equal(first.operations.length,4096);
  assert.equal(first.dropped,1);
  assert.equal(first.observerErrors,1);
  first.operations[0].args[4][0] = 999;
  assert.equal(realm.__round5CaptureObservation.read(realm.ctx.canvas).operations[0].args[4][0],5);
});

test('production-shaped data reads observed values only; absent fields stay unknown and app callbacks untouched', async () => {
  const realm = browserRealm();
  run(realm, installRound5CanvasObserver);
  vm.runInContext(`
    let clock=0; globalThis.performance={timeOrigin:71,now:()=>++clock};
    globalThis.location={href:'https://example.invalid/observed?code=DO NOT SERIALIZE#token=DO NOT SERIALIZE'};
    globalThis.innerWidth=1600; globalThis.innerHeight=1000; globalThis.devicePixelRatio=1.25;
    globalThis.document={fonts:Object.assign([], {status:'loaded',ready:Promise.resolve(),check:()=>true})};
    ctx.fillText('actual recorded call',1,2);
    globalThis.part={key:'observed-part',id:'unique-part',kind:'panel',alive:true,want:1,show:1,x:23,y:47,w:111,
      canvasSize:[111,91],plateSize:[111,91],canvas:ctx.canvas,textBounds:[],
      inner:{name:'inner',children:[],render:{meshInstances:[{material:{name:'observed-material',depthTest:true,
        getParameter:key=> key==='uBase'?{data:0.37}:undefined}}]}},
      onSelect:()=>{throw new Error('must not select');},set:()=>{throw new Error('must not redraw');}};
    part.canvas.width=222; part.canvas.height=182;
    globalThis.__integration={round5:{kit:{items:new Set([part]),tokens:{typeface:'ObservedFont',palette:{ink:'#123456'}}},route:'observed-route'},
      menu:{moving:false,xr:{active:false},theme:{id:'actual-theme'}},auth:{signedIn:true,secret:'DO NOT SERIALIZE'},state:{athleteTier:'free'}};
  `, realm);
  const observed = await run(realm, observeRound5Capture, {label:'one'});
  assert.equal(observed.viewport.dpr,1.25);
  assert.equal(observed.fontReadyAwaited,true);
  assert.equal(observed.parts[0].x,23);
  assert.equal(observed.parts[0].h,91);
  assert.equal(observed.parts[0].heightSource,'part.canvasSize[1]');
  assert.equal(observed.parts[0].depth,null, 'never invent source default depth');
  assert.equal(observed.parts[0].materials.rows[0].parameters.uBase,0.37);
  assert.equal(observed.parts[0].materials.rows[0].parameters.uTube,null);
  assert.equal(observed.parts[0].materials.meshRadius,null);
  assert.equal(observed.runtimeTokens.palette.ink,'#123456');
  assert.equal(observed.nativeAnimationFreeze,null);
  assert.equal(observed.cssFreeze,null);
  assert.ok(!JSON.stringify(observed).includes('DO NOT SERIALIZE'));
  assert.equal(realm.part.x,23);
});

test('screenshot seam delegates once, hashes exact bytes and reports changed binding without a verdict', async () => {
  const png = Buffer.from('opaque screenshot bytes supplied by existing driver');
  const events=[];
  const page={evaluate:async(fn, arg)=>{
    assert.equal(fn,observeRound5Capture); events.push(arg.phase);
    return {timeOrigin:arg.phase==='before'?1:2,url:'one-url',kitInstance:3,menuInstance:4,route:'home',parts:[{id:'one'}]};
  }};
  const result = await captureRound5Snapshot(page,async()=>{events.push('existing screenshot');return png;},{label:'one'});
  assert.deepEqual(events,['before','existing screenshot','after']);
  assert.equal(result.png,png);
  assert.equal(result.observation.pngSha256,createHash('sha256').update(png).digest('hex'));
  assert.equal(result.observation.binding.sameLoad,false);
  assert.equal(result.observation.binding.sameKit,true);
  assert.ok(!('verdict' in result.observation));
  const failure=new Error('existing screenshot failure');
  await assert.rejects(captureRound5Snapshot(page,()=>{throw failure;}),error=>error===failure);
});

// Source-only execution of the serialized observer, not browser/render acceptance.
function mediaRealm() {
  const realm = vm.createContext({ Blob, btoa: value => Buffer.from(value, 'binary').toString('base64') });
  vm.runInContext(`
    globalThis.window=globalThis;
    globalThis.clock=0; globalThis.performance={now:()=>clock};
    globalThis.timers=new Map(); let timerId=0;
    globalThis.setTimeout=(fn,ms)=>{timers.set(++timerId,{fn,ms});return timerId;};
    globalThis.clearTimeout=id=>timers.delete(id);
    globalThis.listeners=new Set(); globalThis.reads=[]; globalThis.encodes=0;
    globalThis.track={stops:0,stop(){this.stops++;}};
    globalThis.stream={getTracks:()=>[track]}; globalThis.canvases=[];
    globalThis.document={createElement:()=>{
      const canvas={width:0,height:0, getContext:()=>context,
        captureStream:fps=>{canvas.streamFps=fps;return stream;},
        toDataURL:()=>{encodes++;return 'data:image/png;base64,'+btoa(String.fromCharCode(...canvas.copied));}};
      const context={createImageData:(w,h)=>({data:new Uint8Array(w*h*4)}),
        putImageData:image=>{canvas.copied=Array.from(image.data);}};
      canvases.push(canvas); return canvas;
    }};
    globalThis.bindings=new Map([[2,'old-read'],[4,'old-pack'],[10,8],[11,9],[12,3],[13,4],[15,'old-draw']]);
    globalThis.gl={READ_FRAMEBUFFER:1,READ_FRAMEBUFFER_BINDING:2,PIXEL_PACK_BUFFER:3,PIXEL_PACK_BUFFER_BINDING:4,
      FRAMEBUFFER_COMPLETE:5,RGBA:6,UNSIGNED_BYTE:7,PACK_ALIGNMENT:10,PACK_ROW_LENGTH:11,PACK_SKIP_PIXELS:12,PACK_SKIP_ROWS:13,
      getParameter:key=>bindings.get(key),bindFramebuffer:(target,value)=>bindings.set(2,value),
      bindBuffer:(target,value)=>bindings.set(4,value),pixelStorei:(key,value)=>bindings.set(key,value),
      checkFramebufferStatus:()=>5,
      readPixels:(x,y,w,h,format,type,pixels)=>{
        reads.push({x,y,w,h,read:bindings.get(2),pack:bindings.get(4),alignment:bindings.get(10),row:bindings.get(11)});
        if (globalThis.readError) throw new Error('read failed');
        if (!globalThis.black) for(let i=0;i<pixels.length;i+=4) {pixels[i]=i/4+10+reads.length;pixels[i+3]=255;}
      }};
    globalThis.app={on:(name,fn)=>{if(name!=='postrender')throw new Error('wrong event');listeners.add(fn);},
      off:(name,fn)=>listeners.delete(fn),graphicsDevice:{gl},
      xr:{active:true,session:{renderState:{baseLayer:{framebuffer:'actual-xr',framebufferWidth:8,framebufferHeight:4}}},
        views:{list:[{eye:'left',viewport:{x:2,y:1,z:2,w:2}}]}}};
    globalThis.__integration={menu:{app}};
    globalThis.MediaRecorder=class {
      static isTypeSupported(type){return type==='video/webm;codecs=vp8';}
      constructor(stream,options){if(globalThis.constructorError)throw new Error('recorder constructor failed');
        this.state='inactive';this.mimeType=options.mimeType;this.options=options;globalThis.recorder=this;}
      start(timeslice){this.timeslice=timeslice;this.state='recording';}
      stop(){this.state='inactive';globalThis.pendingFlush=()=>{
        this.ondataavailable?.({data:new Blob(['webm-final'])});this.onstop?.();};}
    };
    globalThis.tick=ms=>{clock=ms;for(const fn of [...listeners])fn();};
    globalThis.fireTimer=ms=>{const pair=[...timers].find(([,t])=>t.ms===ms);if(!pair)throw new Error('timer absent');timers.delete(pair[0]);pair[1].fn();};
  `, realm);
  return realm;
}
function assertMediaCleanup(realm) {
  assert.equal(realm.listeners.size,0);
  assert.equal(realm.timers.size,0);
  assert.equal(realm.track.stops,1);
  // VM Map entries have foreign Array prototypes; compare host arrays, not realm identity.
  assert.deepEqual(Array.from(realm.bindings, entry => Array.from(entry)),[[2,'old-read'],[4,'old-pack'],[10,8],[11,9],[12,3],[13,4],[15,'old-draw']]);
}

test('serialized media copies changing XR left-eye pixels, flips rows, throttles and flushes WebM without per-frame PNG', async () => {
  const realm=mediaRealm();
  const config=run(realm,installFeatureProofMedia,{fps:15,maxDurationMs:5000,videoBitsPerSecond:2000000});
  assert.equal(config.fps,15);
  realm.tick(0);
  assert.equal(realm.reads[0].read,'actual-xr');
  assert.equal(realm.reads[0].pack,null);
  assert.equal(realm.reads[0].alignment,1);
  assert.equal(realm.reads[0].row,0);
  assert.deepEqual([realm.reads[0].x,realm.reads[0].y,realm.reads[0].w,realm.reads[0].h],[2,1,2,2]);
  assert.deepEqual(Array.from(realm.canvases[0].copied),[13,0,0,255,14,0,0,255,11,0,0,255,12,0,0,255]);
  const first=realm.__featureProofMedia.still('first');
  realm.tick(20); realm.tick(67); realm.tick(134);
  assert.equal(realm.reads.length,3);
  assert.equal(realm.canvases.length,1,'persistent capture canvas');
  assert.equal(realm.encodes,1,'only explicit still encodes PNG');
  assert.notEqual(realm.__featureProofMedia.still('later').png,first.png);
  assert.equal(realm.recorder.options.videoBitsPerSecond,2000000);
  assert.equal(realm.recorder.timeslice,1000);
  assert.equal(realm.canvases[0].streamFps,15);
  const promise=realm.__featureProofMedia.stop();
  assert.equal(realm.__featureProofMedia.stop(),promise);
  assert.equal(realm.listeners.size,0);
  assert.equal(realm.track.stops,0,'tracks stay live until final recorder flush');
  realm.pendingFlush();
  const result=await promise;
  assert.equal(result.ok,true);
  assert.equal(result.base64,Buffer.from('webm-final').toString('base64'));
  assert.equal(result.mime,'video/webm;codecs=vp8');
  assert.equal(result.frames,3);
  assert.equal(result.durationMs,134);
  assert.equal(result.stills.length,2);
  assertMediaCleanup(realm);
});

test('media read failure restores GL and retains preceding still and final recorder bytes', async () => {
  const realm=mediaRealm(); run(realm,installFeatureProofMedia);
  realm.tick(0); realm.__featureProofMedia.still('before failure');
  realm.readError=true; realm.tick(70);
  const promise=realm.__featureProofMedia.stop(); realm.pendingFlush();
  const result=await promise;
  assert.equal(result.ok,false);
  assert.match(result.errors.join(),/read failed/);
  assert.equal(result.frames,1);
  assert.equal(result.stills[0].label,'before failure');
  assert.ok(result.base64);
  assertMediaCleanup(realm);
});

test('IWER public XR layer records its valid null default framebuffer and restores bindings', async () => {
  const realm=mediaRealm();
  realm.app.xr.session.renderState.baseLayer.framebuffer=null;
  run(realm,installFeatureProofMedia);
  realm.tick(0); realm.__featureProofMedia.still('actual default framebuffer');
  realm.tick(70);
  assert.equal(realm.reads.length,2);
  assert.ok(realm.reads.every(read=>read.read===null));
  const promise=realm.__featureProofMedia.stop(); realm.pendingFlush();
  const result=await promise;
  assert.equal(result.ok,true);
  assert.equal(result.frames,2);
  assert.equal(result.stills.length,1);
  assert.ok(result.base64);
  assertMediaCleanup(realm);
});

test('missing, black, incomplete and out-of-bounds actual XR frames fail closed', async () => {
  for (const fault of ['missing','missing-layer','black','incomplete','viewport']) {
    const realm=mediaRealm(); run(realm,installFeatureProofMedia);
    if(fault==='missing')realm.app.xr.active=false;
    if(fault==='missing-layer')realm.app.xr.session.renderState.baseLayer=null;
    if(fault==='black')realm.black=true;
    if(fault==='incomplete')realm.gl.checkFramebufferStatus=()=>0;
    if(fault==='viewport')realm.app.xr.views.list[0].viewport.x=99;
    realm.tick(0);
    const result=await realm.__featureProofMedia.stop();
    assert.equal(result.ok,false,fault);
    assert.equal(result.frames,0);
    assert.equal(result.base64,'');
    assert.ok(result.errors.length>0);
    assert.equal(realm.listeners.size,0);
    assert.equal(realm.timers.size,0);
    assert.equal(realm.track.stops,0,'no stream allocated before valid pixels');
    assert.equal(realm.bindings.get(2),'old-read');
    assert.equal(realm.bindings.get(4),'old-pack');
    assert.throws(()=>realm.__featureProofMedia.still('invalid'),/No current valid/);
  }
});

test('duration and frame bounds stop capture; recorder failure and flush timeout clean up', async () => {
  for (const bound of ['duration','frames','recorder','timeout','constructor']) {
    const realm=mediaRealm(); run(realm,installFeatureProofMedia,{maxFrames:bound==='frames'?1:10,maxDurationMs:500});
    if(bound==='constructor')realm.constructorError=true;
    realm.tick(0);
    if(bound==='duration')realm.fireTimer(500);
    if(bound==='recorder')realm.recorder.onerror({error:new Error('encoder failed')});
    const promise=realm.__featureProofMedia.stop();
    if(bound==='timeout')realm.fireTimer(10000);
    else if(bound!=='constructor')realm.pendingFlush();
    const result=await promise;
    assert.equal(result.ok,['duration','frames'].includes(bound),bound);
    if(bound==='timeout')assert.match(result.errors.join(),/flush timed out/);
    assertMediaCleanup(realm);
  }
});

test('WebGL1 uses the same actual framebuffer path without pixel-pack-buffer operations', async () => {
  const realm=mediaRealm();
  realm.gl.READ_FRAMEBUFFER=undefined; realm.gl.FRAMEBUFFER=1; realm.gl.FRAMEBUFFER_BINDING=2;
  realm.gl.bindBuffer=()=>{throw new Error('WebGL1 has no pixel pack buffer');};
  run(realm,installFeatureProofMedia); realm.tick(0);
  const promise=realm.__featureProofMedia.stop();realm.pendingFlush();
  assert.equal((await promise).ok,true);
  assertMediaCleanup(realm);
});

test('no-render timeout, failed PNG and recorder start/stop errors leave no capture resources', async () => {
  for (const fault of ['no-render','png','start','stop']) {
    const realm=mediaRealm();run(realm,installFeatureProofMedia,{maxDurationMs:500});
    if(fault==='no-render')realm.fireTimer(500);
    else {
      if(fault==='start')realm.MediaRecorder.prototype.start=()=>{throw new Error('start failure');};
      realm.tick(0);
      if(fault==='png') {
        realm.canvases[0].toDataURL=()=>{throw new Error('PNG failure');};
        assert.throws(()=>realm.__featureProofMedia.still('failed'),/PNG failure/);
      }
      if(fault==='stop')realm.recorder.stop=()=>{throw new Error('stop failure');};
    }
    const promise=realm.__featureProofMedia.stop();
    if(fault==='png')realm.pendingFlush();
    const result=await promise;
    assert.equal(result.ok,false,fault);
    assert.equal(realm.listeners.size,0);assert.equal(realm.timers.size,0);
    assert.equal(realm.track.stops,fault==='no-render'?0:1);
  }
});

test('sequential scenario recordings replace only settled controllers and preserve caller-held results', async () => {
  const realm=mediaRealm();
  const config=run(realm,installFeatureProofMedia,{fps:15,maxDurationMs:1020000,maxStills:32,videoBitsPerSecond:1000000});
  assert.equal(config.maxDurationMs,1020000);assert.equal(config.maxFrames,15300);
  assert.equal(config.maxStills,32);assert.equal(config.videoBitsPerSecond,1000000);
  const first=realm.__featureProofMedia;
  assert.equal(first.stopped,false);assert.equal(first.settled,false);
  realm.tick(0);first.still('knees');
  assert.throws(()=>run(realm,installFeatureProofMedia),/not settled/);
  const promise=first.stop();
  assert.equal(first.stopped,true);assert.equal(first.settled,false);
  assert.throws(()=>run(realm,installFeatureProofMedia),/not settled/);
  realm.pendingFlush();
  assert.throws(()=>run(realm,installFeatureProofMedia),/not settled/,'serialization still pending');
  const result=await promise;
  assert.equal(result.mimeType,'video/webm;codecs=vp8');assert.equal(result.ok,true);
  assert.equal(first.settled,true);assertMediaCleanup(realm);
  run(realm,installFeatureProofMedia,{maxDurationMs:30000});
  const second=realm.__featureProofMedia;
  assert.notEqual(second,first);assert.equal(realm.listeners.size,1);
  realm.tick(70);second.still('mixed');realm.fireTimer(30000);
  assert.equal(second.stopped,true);assert.equal(second.settled,false);
  const next=second.stop();realm.pendingFlush();const nextResult=await next;
  assert.equal(nextResult.ok,true);assert.equal(nextResult.stills[0].label,'mixed');
  assert.equal(result.stills[0].label,'knees');
  assert.equal(await first.stop(),result,'old result remains available on caller-held controller');
  assert.equal(second.settled,true);assert.equal(realm.listeners.size,0);
  assert.equal(realm.timers.size,0);assert.equal(realm.track.stops,2);
});

test('recorder constructor failure settles into a replaceable cleaned controller', async () => {
  const realm=mediaRealm();run(realm,installFeatureProofMedia);
  const failed=realm.__featureProofMedia;
  realm.constructorError=true;realm.tick(0);
  assert.equal(failed.stopped,true);assert.equal(failed.settled,false);
  assert.throws(()=>run(realm,installFeatureProofMedia),/not settled/);
  const failure=await failed.stop();
  assert.equal(failure.ok,false);assert.equal(failed.settled,true);assertMediaCleanup(realm);
  realm.constructorError=false;run(realm,installFeatureProofMedia,{maxDurationMs:30000});
  realm.tick(70);const next=realm.__featureProofMedia.stop();realm.pendingFlush();
  assert.equal((await next).ok,true);
  assert.match(failure.errors.join(),/constructor failed/);
  assert.equal(realm.listeners.size,0);assert.equal(realm.timers.size,0);assert.equal(realm.track.stops,2);
});

test('media rejects invalid configuration before attaching and bounds stills', async () => {
  for(const options of [{fps:0},{fps:16},{maxDurationMs:1200001},{maxFrames:18001},{maxStills:33},{flushTimeoutMs:0},{videoBitsPerSecond:Infinity}]) {
    const realm=mediaRealm();
    // Infinity is not JSON serializable, so call directly for that numeric boundary.
    if(options.videoBitsPerSecond===Infinity)assert.throws(()=>vm.runInContext('('+installFeatureProofMedia.toString()+')({videoBitsPerSecond:Infinity})',realm),/Invalid/);
    else assert.throws(()=>run(realm,installFeatureProofMedia,options),/Invalid/);
    assert.equal(realm.listeners.size,0); assert.equal(realm.timers.size,0);
  }
  const realm=mediaRealm();run(realm,installFeatureProofMedia,{maxStills:1});
  assert.throws(()=>realm.__featureProofMedia.still('early'),/No current valid/);
  assert.throws(()=>run(realm,installFeatureProofMedia),/already installed/);
  realm.tick(0);realm.__featureProofMedia.still('one');
  assert.throws(()=>realm.__featureProofMedia.still('two'),/still limit/);
  const promise=realm.__featureProofMedia.stop();realm.pendingFlush();await promise;
  assertMediaCleanup(realm);
});
