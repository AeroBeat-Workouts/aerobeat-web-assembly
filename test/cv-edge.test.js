import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCvEdge, mountCvReadout } from '../src/cv-edge.js';
import { mountRenderProbe } from '../src/integration/cv-render-probe.js';
import { EventEmitter } from 'node:events';

test('Home probe differences worker totals and restores drawing after interruption or completion', t => {
  const panel = {style:{}};
  const app = Object.assign(new EventEmitter(), {autoRender:true});
  let now = 0, tick;
  globalThis.document = {createElement:()=>panel, body:{append(){}}, addEventListener(){}};
  t.after(()=>{ delete globalThis.document; });
  t.mock.method(globalThis, 'setInterval', cb=>{ tick = cb; });
  t.mock.method(performance, 'now', ()=>now);
  const stats = {running:true, inferenceCount:7, detectedCount:3, inferenceTotalMs:400};
  const cv = {getPerformanceSample:()=>({...stats})};
  const setXr = mountRenderProbe(()=>cv, ()=>app, 'current');
  function windowAfter(delay, count, ms) {
    now += delay; tick();
    stats.inferenceCount += count;
    stats.detectedCount += count / 2;
    stats.inferenceTotalMs += count * ms;
    now += 10000; tick();
  }
  tick(); windowAfter(2500, 50, 180);
  assert.equal(app.autoRender, false);
  setXr(true);
  assert.equal(app.autoRender, true);
  assert.equal(app.listenerCount('update'), 0);
  assert.equal(panel.hidden, true);
  setXr(false); tick(); windowAfter(2500, 60, 150);
  assert.equal(app.autoRender, false);
  windowAfter(1000, 100, 70);
  assert.equal(app.autoRender, true);
  windowAfter(1000, 50, 175);
  assert.equal(app.listenerCount('prerender'), 0);
  assert.match(panel.textContent, /Done/);
  assert.deepEqual(panel.textContent.split('\n').slice(2).map(row=>row.split(/\s+/).slice(0,4)), [
    ['Normal','6.0','150.0','50%'], ['Reduced','10.0','70.0','50%'], ['Normal','5.0','175.0','50%']
  ]);
});

test('only valid dispatch comparisons override cvEdge and lock to 480', () => {
  for (const dispatch of ['current', 'newest']) {
    assert.deepEqual(parseCvEdge(`?cvDispatch=${dispatch}&cvEdge=native`), {enabled:true, edge:480, dispatch});
  }
  for (const invalid of ['', 'Newest', 'other']) {
    assert.deepEqual(parseCvEdge(`?cvDispatch=${invalid}`), {enabled:false, edge:480});
    assert.deepEqual(parseCvEdge(`?cvDispatch=${invalid}&cvEdge=128`), {enabled:true, edge:128});
  }
});

test('comparison separates pose age by origin from runtime inference', t => {
  const panel = {style:{}};
  let tick, now = 1000;
  const mocks = {
    document: {createElement:()=>panel, body:{append(){}}},
    matchMedia:()=>({matches:true, addEventListener(){}}),
    requestAnimationFrame:cb=>{ tick = cb; return 1; },
  };
  Object.assign(globalThis, mocks);
  t.after(()=>{ for (const key in mocks) delete globalThis[key]; });
  t.mock.method(performance, 'now', ()=>now);
  const stats = {running:true, transferWidth:480, poseFrameCount:1,
    poseCaptureTimeMs:900, posePresentationTimeMs:990, runtimeInferenceDurationMs:12.5};
  const gl = {drawingBufferWidth:540, drawingBufferHeight:1200, canvas:{clientWidth:360, clientHeight:800}};
  mountCvReadout(()=>({getPerformanceSample:()=>stats}), parseCvEdge('?cvDispatch=newest'), ()=>gl);
  assert.match(panel.textContent, /GL 540×1200 · CSS 360×800 · 1\.50×$/);
  gl.drawingBufferWidth = 720;
  gl.drawingBufferHeight = 1600;
  now = 1499;
  tick();
  assert.match(panel.textContent, /1\.50×$/);
  assert.equal(panel.style.bottom, 'auto');
  assert.match(panel.textContent, /100 ms \(capture\)/);
  now = 1500;
  Object.assign(stats, {poseFrameCount:6, poseCaptureTimeMs:null, posePresentationTimeMs:1480});
  tick();
  assert.match(panel.textContent, /CV newest · 480 px · 10.0 fps\nMedian pose age: 20 ms \(presentation\)\nInference: 12.5 ms/);
  assert.match(panel.textContent, /GL 720×1600 · CSS 360×800 · 2\.00×$/);
  now = 2000;
  stats.posePresentationTimeMs = 1960;
  tick();
  assert.match(panel.textContent, /30 ms \(presentation\)/);
  now = 2500;
  stats.posePresentationTimeMs = stats.runtimeInferenceDurationMs = null;
  tick();
  assert.match(panel.textContent, /Median pose age: — ms\nInference: — ms/);
});

test('explicit cvEdge enables a readout; invalid caps use 480', () => {
  const absent = parseCvEdge('?other=128');
  assert.deepEqual(absent, {enabled:false, edge:480});
  mountCvReadout(assert.fail, absent); // no document or animation loop in Node
  for (const value of ['', '0128', '-1', '128px', '900', 'Native']) {
    assert.deepEqual(parseCvEdge('?cvEdge='+value), {enabled:true, edge:480});
  }
  for (const edge of [64,128,192,256,320,384,480,512,640]) {
    assert.deepEqual(parseCvEdge('?other=1&cvEdge='+edge), {enabled:true, edge});
  }
  assert.deepEqual(parseCvEdge('?cvEdge=native'), {enabled:true, edge:Infinity});
});

test('XR hides and cancels sampling; repeated exit leaves one loop', t => {
  const panel = {style:{}, hidden:false};
  const frames = new Set();
  let id = 0, reads = 0;
  const mocks = {
    document: {createElement:()=>panel, body:{append(){}}},
    matchMedia:()=>({addEventListener(){}}),
    requestAnimationFrame:()=>{ frames.add(++id); return id; },
    cancelAnimationFrame:key=>frames.delete(key),
  };
  Object.assign(globalThis, mocks);
  t.after(()=>{ for (const key in mocks) delete globalThis[key]; });
  const setXr = mountCvReadout(()=>{ reads++; }, parseCvEdge('?cvEdge=128'));
  assert.equal(frames.size, 1);
  setXr(true);
  assert.equal(panel.hidden, true);
  assert.equal(frames.size, 0);
  assert.equal(reads, 1);
  setXr(false);
  setXr(false);
  assert.equal(panel.hidden, false);
  assert.equal(frames.size, 1);
  assert.equal(reads, 2);
});
