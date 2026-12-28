import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCvEdge, mountCvReadout } from '../src/cv-edge.js';

test('only explicit cvEdge enables a readout; invalid caps use 480', () => {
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
