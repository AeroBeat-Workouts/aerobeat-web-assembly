import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCvEdge, mountCvReadout } from '../src/cv-edge.js';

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
  mountCvReadout(()=>({getPerformanceSample:()=>stats}), parseCvEdge('?cvDispatch=newest'));
  assert.equal(panel.style.bottom, 'auto');
  assert.match(panel.textContent, /100 ms \(capture\)/);
  now = 1500;
  Object.assign(stats, {poseFrameCount:6, poseCaptureTimeMs:null, posePresentationTimeMs:1480});
  tick();
  assert.match(panel.textContent, /CV newest · 480 px · 10.0 fps\nMedian pose age: 20 ms \(presentation\)\nInference: 12.5 ms/);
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
