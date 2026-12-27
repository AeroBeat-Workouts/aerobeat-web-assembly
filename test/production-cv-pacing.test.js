import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLockedProductionCvService, createLockedVideoFrameSource } from '../src/production-cv-service.js';

for (const [width,height,w,h] of [[640,360,480,270],[720,1280,270,480],[320,240,320,240]]) {
  test(`worker input ${width}x${height} keeps aspect and normalized landmarks`, async t => {
    const {adapter,video,doc,pending,start,tick,cv} = fixture(t);
    video.videoWidth = width; video.videoHeight = height;
    const canvas = {}, draws = [];
    doc.createElement = () => ({getContext:()=>({canvas,drawImage:(...args)=>draws.push(args)})});
    globalThis.VideoFrame = class { constructor(input) { this.input = input; } };
    t.after(()=>delete globalThis.VideoFrame);
    adapter.getExecutionStatus = () => ({mode:'worker'});
    await start(); await tick(0);
    const {frame,options,resolve} = pending[0];
    assert.deepEqual([options.frameWidth,options.frameHeight],[w,h]);
    assert.equal(frame.input,width===w ? video : canvas);
    assert.deepEqual(draws,width===w ? [] : [[video,0,0,w,h]]);
    const pose = {landmarks:[{x:.1,y:.8}]};
    resolve(pose); await tick(0);
    assert.equal(cv.getLatestPoseFrame(),pose);
  });
}

function fixture(t) {
  t.mock.timers.enable({apis:['setTimeout','Date']});
  class Video {
    readyState = 2; videoWidth = 640; videoHeight = 360;
    requestVideoFrameCallback(cb) { this.callback = cb; return 1; }
    cancelVideoFrameCallback() { this.callback = null; }
  }
  const doc = new EventTarget();
  globalThis.document = doc;
  globalThis.HTMLVideoElement = Video;
  t.after(() => { delete globalThis.HTMLVideoElement; delete globalThis.document; });
  const video = new Video(), pending = [];
  const adapter = {
    async load() {},
    estimateNormalizedPoseFrame(frame, options) {
      return new Promise(resolve => pending.push({frame, options, resolve, start:Date.now()}));
    }
  };
  const cv = createLockedProductionCvService({poseAdapter:adapter, now:Date.now});
  t.after(() => cv.stop());
  return {video, doc, adapter, pending, cv, start:()=>cv.start(createLockedVideoFrameSource(video, {})),
    async tick(ms) { t.mock.timers.tick(ms); await new Promise(resolve => setImmediate(resolve)); }};
}

test('slow results use an already presented frame immediately; fast results respect 15/s', async t => {
  const {video,pending,start,tick} = fixture(t);
  await start(); await tick(0);
  video.callback(); await tick(108);
  assert.equal(pending.length, 1);
  pending[0].resolve({}); await tick(0); await tick(0);
  assert.equal(pending[1].start,108);
  pending[1].resolve({}); await tick(0); video.callback();
  await tick(66); assert.equal(pending.length,2);
  await tick(1); assert.equal(pending[2].start,175);
});

test('stalled presentation recovers, hidden and stopped sources cancel wakes', async t => {
  const {video,doc,pending,cv,start,tick} = fixture(t);
  await start(); await tick(0);
  pending[0].resolve({}); await tick(0); await tick(134);
  assert.equal(pending.length,2);
  doc.hidden = true; doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(video.callback,null);
  pending[1].resolve({}); await tick(0); await tick(500);
  assert.equal(pending.length,2);
  doc.hidden = false; doc.dispatchEvent(new Event('visibilitychange')); await tick(0);
  assert.equal(pending.length,3);
  await cv.stop(); assert.equal(video.callback,null);
  pending[2].resolve({}); await tick(0); await tick(500);
  assert.equal(pending.length,3);
});
