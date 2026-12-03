// Observer delegation/data-shape tests only; NOT fake product flows or render proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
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
