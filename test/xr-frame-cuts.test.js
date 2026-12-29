import test from 'node:test';
import assert from 'node:assert/strict';
import { reuseEyeUploads } from '../src/menu/xr-frame-cuts.js';

const id = value => ({ value });
function rendererFixture() {
  const calls = [], texture = id({}), eye = n => ({ viewOffMat: { data: new Float32Array(16).fill(n) }, projMat: { data: new Float32Array(16).fill(n) }, positionData: new Float32Array(3).fill(n) });
  class Renderer {
    device = { renderVersion: 1, scope: { resolve: () => texture } };
    viewportSize = new Float32Array([1440, 1584, 0, 0]); exposureId = id(1); skyboxIntensityId = id(1); cubeMapRotationMatrixId = id({});
    setupViewUniformBuffers(format, views) { calls.push([format, views]); }
  }
  return { renderer: new Renderer(), calls, texture, views: [eye(1), eye(2)] };
}

test('both eyes are uploaded once per frame, and again whenever anything in the block changes', () => {
  const { renderer, calls, texture, views } = rendererFixture(), format = {};
  const stop = reuseEyeUploads(renderer), draw = (f = format, v = views) => { const n = calls.length; renderer.setupViewUniformBuffers(f, v); return calls.length - n; };
  assert.equal(draw(), 1); assert.equal(draw(), 0); assert.equal(draw(), 0);
  renderer.device.renderVersion++; assert.equal(draw(), 1, 'a new frame'); assert.equal(draw(), 0);
  for (const change of [() => { views[1].viewOffMat.data[12] = 9; }, () => { views[0].projMat.data[8] = 9; }, () => { views[0].positionData[1] = 9; },
    () => { renderer.exposureId.value = 2; }, () => { renderer.skyboxIntensityId.value = 2; }, () => { renderer.cubeMapRotationMatrixId.value = {}; },
    () => { renderer.viewportSize[0] = 700; }, () => { texture.value = {}; }]) { change(); assert.equal(draw(), 1, String(change)); assert.equal(draw(), 0); }
  assert.equal(draw({}), 1, 'another format'); assert.equal(draw(), 1);
  assert.equal(draw(format, null), 1, 'shadow and flat passes always upload'); assert.equal(draw(), 1, 'and are never reused for the eyes');
  stop(); assert.equal(Object.hasOwn(renderer, 'setupViewUniformBuffers'), false); assert.equal(draw(), 1); assert.equal(draw(), 1);
});
