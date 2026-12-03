// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkoutVideoSurface } from '../src/integration/workout-video-surface.js';
function rig() {
  class Video extends EventTarget {
    currentTime=0; duration=20; videoWidth=640; videoHeight=480; srcObject=null; pauses=0; plays=0;
    pause(){this.pauses++;} async play(){this.plays++;} load(){} removeAttribute(){this.src='';}
  }
  const video = new Video(), updates = new Set(), errors = [], textures = [], materials = [];
  const root = {enabled:false,setPosition(){},setRotation(){},setLocalScale(...scale){this.scale=scale;},destroy(){this.destroyed=true;}};
  class Texture { constructor(){textures.push(this);} setSource(source){this.source=source;} upload(){this.uploads=(this.uploads??0)+1;} destroy(){this.destroyed=true;} }
  class Material {constructor(){materials.push(this);} update(){} destroy(){this.destroyed=true;} }
  const menu = {hidden:false,moving:false,app:{graphicsDevice:{},on:(_n,f)=>updates.add(f),off:(_n,f)=>updates.delete(f)},context:{entity:()=>root,addRender(){},quad:{},pxAt:()=>1,worldAt:()=>({}),cameraRotation:{}},onDestroy:()=>()=>{}};
  const pc = {Texture,StandardMaterial:Material,Color:class{},PIXELFORMAT_RGB8:1,FILTER_LINEAR:1,ADDRESS_CLAMP_TO_EDGE:1,CULLFACE_NONE:1,BLEND_NORMAL:2};
  const surface = createWorkoutVideoSurface({menu,pc,createVideo:()=>video,onError:(code)=>errors.push(code)});
  return {surface,video,menu,root,textures,materials,updates,errors,frame:()=>{for(const f of updates)f();}};
}
test('preview is silent and reuses stream without owning camera; surface stays in same world',async()=>{
  const r=rig(); let stopped=0; const stream={getTracks:()=>[{stop:()=>stopped++}]};
  assert.equal(await r.surface.preview(stream),true); r.frame();
  assert.equal(r.video.muted,true); assert.equal(r.video.playsInline,true); assert.equal(r.video.srcObject,stream);
  assert.equal(r.root.enabled,true); assert.equal(r.textures[0].source,r.video);
  assert.equal(r.materials[0].blendType,2, 'video must sort with transparent native panels, not behind them');
  assert.equal(r.root.scale[0]/-r.root.scale[1],4/3);
  r.surface.dispose(); assert.equal(stopped,0); assert.equal(r.updates.size,0); assert.equal(r.root.destroyed,true);
});
test('private playback refuses insecure and credential-bearing URLs',async()=>{
  const r=rig();
  assert.equal(await r.surface.playback('http://example.test/private'),false);
  assert.equal(await r.surface.playback('https://user:pass@example.test/private'),false);
  assert.equal(r.video.plays,0); assert.deepEqual(r.errors,['video_unavailable','video_unavailable']);
  assert.equal(await r.surface.playback('https://storage.example.test/private?opaque=signature'),true);
  assert.equal(r.video.crossOrigin,'anonymous');
});
test('pause, seek, hide and reset never reset the scene or touch camera tracks',async()=>{
  const r=rig(); await r.surface.playback('https://storage.example.test/private'); r.frame();
  r.surface.seek(40); assert.equal(r.video.currentTime,20); r.surface.seek(-2); assert.equal(r.video.currentTime,20);
  r.surface.hide(); assert.equal(r.root.enabled,false);
  r.surface.clear(); assert.equal(r.video.srcObject,null); assert.equal(r.video.src,'');
  r.surface.dispose(); r.surface.dispose(); assert.equal(r.updates.size,0);
});
test('surface hidden when menu hidden or moving and media error is an honest unavailable state',async()=>{
  const r=rig(); await r.surface.preview({}); r.menu.hidden=true; r.frame(); assert.equal(r.root.enabled,false);
  r.menu.hidden=false; r.menu.moving=true; r.frame(); assert.equal(r.root.enabled,false);
  r.menu.moving=false; r.frame(); assert.equal(r.root.enabled,true);
  r.video.dispatchEvent(new Event('error')); assert.equal(r.root.enabled,false); assert.deepEqual(r.errors,['video_unavailable']);
});
