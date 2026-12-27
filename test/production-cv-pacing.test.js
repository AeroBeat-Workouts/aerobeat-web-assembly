import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLockedProductionCvService, createLockedVideoFrameSource } from '../src/production-cv-service.js';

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
