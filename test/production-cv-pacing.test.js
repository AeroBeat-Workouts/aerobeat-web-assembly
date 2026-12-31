import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLockedProductionCvService, createLockedVideoFrameSource } from '../src/production-cv-service.js';

for (const [width,height,w,h,cap] of [[640,360,480,270],[720,1280,270,480],[320,240,320,240],
  ...[64,128,192,256,320,384,480,512,640].map(n => [1280,720,n,n*9/16,n]), [1280,720,1280,720,Infinity]]) {
  test(`worker input ${width}x${height} at ${cap ?? 'default'} keeps aspect and normalized landmarks`, async t => {
    const {adapter,video,doc,pending,start,tick,cv} = fixture(t,cap);
    video.videoWidth = width; video.videoHeight = height;
    const canvas = {}, draws = [];
    doc.createElement = () => ({getContext:()=>({canvas,drawImage:(...args)=>draws.push(args)})});
    globalThis.VideoFrame = class { constructor(input) { this.input = input; }
      get displayWidth() { assert.notEqual(cap, undefined); return w; }
      get displayHeight() { assert.notEqual(cap, undefined); return h; } };
    t.after(()=>delete globalThis.VideoFrame);
    adapter.getExecutionStatus = () => ({mode:'worker'});
    await start(); await tick(0);
    const {frame,options,resolve} = pending[0];
    assert.deepEqual([options.frameWidth,options.frameHeight],[w,h]);
    assert.equal(frame.input,width===w ? video : canvas);
    const sample = cv.getPerformanceSample();
    const dimensions = {sourceWidth:width, sourceHeight:height, transferWidth:w, transferHeight:h};
    for (const [key,value] of Object.entries(dimensions)) {
      if (cap === undefined) assert.equal(key in sample, false);
      else assert.equal(sample[key], value);
    }
    assert.deepEqual(draws,width===w ? [] : [[video,0,0,w,h]]);
    const pose = {landmarks:[{x:.1,y:.8}]};
    resolve(pose); await tick(0);
    assert.equal(cv.getLatestPoseFrame(),pose);
    assert.equal(cv.getStatus().resizePath,width===w ? 'none' : `canvas-${cap ?? 480}`);
    video.videoWidth = Math.min(128, cap ?? 480);
    video.videoHeight = video.videoWidth * 3 / 4;
    video.callback(); await tick(67);
    assert.equal(cv.getStatus().resizePath,'none');
  });
}

test('timer alone caps fast estimates and waits for slow ones', async t => {
  const {video,pending,start,tick,cv} = fixture(t);
  video.requestVideoFrameCallback = undefined;
  await start(); await tick(0);
  pending[0].resolve({}); await tick(0); await tick(66);
  assert.equal(pending.length,1);
  await tick(1); await tick(200);
  assert.equal(pending.length,2);
  assert.equal(cv.getStatus().droppedFrameCount,0);
  pending[1].resolve({}); await tick(0); await tick(0);
  assert.deepEqual(pending.map(p=>p.start),[0,67,267]);
});

test('watchdog skips frozen, paused and ended frames until playback advances', async t => {
  const {video,pending,start,tick} = fixture(t);
  video.currentTime = 0;
  await start(); await tick(0);
  pending[0].resolve({}); await tick(0); await tick(134);
  video.currentTime = 1; video.paused = true; await tick(67);
  video.paused = false; video.ended = true; await tick(67);
  assert.equal(pending.length,1);
  video.ended = false; await tick(67);
  assert.equal(pending.length,2);
});

for (const reason of ['stop','detection error']) {
  test(`restart after ${reason} accepts the first frame again`, async t => {
    const {video,pending,start,tick,cv} = fixture(t);
    video.currentTime = 1;
    await start(); await tick(0);
    if (reason === 'stop') {
      await cv.stop(); pending[0].resolve({});
    } else pending[0].reject(new Error('detection failed'));
    await tick(0); await tick(200);
    assert.equal(cv.getStatus().lifecycleState,reason === 'stop' ? 'stopped' : 'error');
    assert.equal(video.callback,null);
    assert.equal(pending.length,1);
    await start(); await tick(0);
    pending[1].resolve({}); await tick(0);
    assert.equal(cv.getStatus().poseFrameCount,1);
    assert.equal(cv.getStatus().error,null);
  });
}

for (const mode of ['current', 'newest']) {
  test(`${mode} binds the last presentation before dispatch to the completed pose`, async t => {
    const {video,pending,start,tick,cv} = fixture(t,480,mode);
    await start(); await tick(0);
    for (const time of [30, 60, 90]) {
      await tick(30);
      video.callback(time, {presentationTime:time, captureTime:time-10});
    }
    assert.equal(pending.length,1);
    pending[0].resolve({}); await tick(0);
    assert.equal(pending.length,mode === 'newest' ? 2 : 1);
    await tick(0);
    assert.equal(pending[1].start,90);
    assert.equal(cv.getPerformanceSample().poseCaptureTimeMs,null);
    await tick(30); video.callback(120,{presentationTime:120});
    pending[1].resolve({}); await tick(0);
    assert.equal(cv.getPerformanceSample().poseCaptureTimeMs,80);
    assert.equal(cv.getPerformanceSample().posePresentationTimeMs,90);
    await tick(36); assert.equal(pending.length,2);
    await tick(1); assert.equal(pending[2].start,157);
    pending[2].resolve({}); await tick(0);
    assert.equal(cv.getPerformanceSample().poseCaptureTimeMs,null);
    assert.equal(cv.getPerformanceSample().posePresentationTimeMs,120);
    await cv.stop(); assert.equal(video.callback,null);
    assert.equal(cv.getPerformanceSample().posePresentationTimeMs,undefined);
  });
}

for (const mode of ['current', 'newest', undefined]) {
  test(`${mode ?? 'default'}: only dispatch comparisons accumulate timed worker results`, async t => {
    const {adapter,video,pending,start,tick,cv} = fixture(t,480,mode);
    video.videoWidth = 480;
    globalThis.VideoFrame = class {};
    t.after(() => delete globalThis.VideoFrame);
    adapter.getExecutionStatus = () => ({mode:'worker'});
    let duration = 12.5;
    adapter.getExecutionTelemetry = () => ({runtimeInferenceDurationMs:duration, estimateDurationMs:50});
    const totals = ({inferenceTotalMs,inferenceCount,detectedCount}) => [inferenceTotalMs,inferenceCount,detectedCount];
    await start(); await tick(0);
    const before = cv.getPerformanceSample();
    pending[0].resolve({landmarks:[{x:.2,y:.5}]}); await tick(0);
    if (!mode) {
      const sample = cv.getPerformanceSample();
      for (const key of ['inferenceTotalMs','inferenceCount','detectedCount']) assert.equal(key in sample,false);
      return;
    }
    cv.submitFrame(); await tick(0);
    pending[1].resolve({landmarks:[]}); await tick(0);
    assert.deepEqual(totals(before),[0,0,0]);
    assert.deepEqual(totals(cv.getPerformanceSample()),[25,2,1]);
    assert.deepEqual(totals(cv.getPerformanceSample()),[25,2,1]);
    duration = NaN;
    cv.submitFrame(); await tick(0);
    pending[2].resolve({landmarks:[{}]}); await tick(0);
    assert.deepEqual(totals(cv.getPerformanceSample()),[25,2,1]);
    duration = 10;
    cv.submitFrame(); await tick(0);
    await cv.stop();
    const restarted = start();
    pending[3].resolve({landmarks:[{}]}); await restarted;
    assert.deepEqual(totals(cv.getPerformanceSample()),[0,0,0]);
  });
}

function fixture(t, cvEdge, cvDispatch) {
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
      return new Promise((resolve,reject) => pending.push({frame, options, resolve, reject, start:Date.now()}));
    }
  };
  const cv = createLockedProductionCvService({poseAdapter:adapter, cvEdge, cvDispatch, now:Date.now});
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
