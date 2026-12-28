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
  for (const edge of [128,192,256,320,384,480,512,640]) {
    assert.deepEqual(parseCvEdge('?other=1&cvEdge='+edge), {enabled:true, edge});
  }
  assert.deepEqual(parseCvEdge('?cvEdge=native'), {enabled:true, edge:Infinity});
});
