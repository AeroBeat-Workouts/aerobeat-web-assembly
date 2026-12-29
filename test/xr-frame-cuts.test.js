import test from 'node:test';
import assert from 'node:assert/strict';
import { discardHeadsetBuffers, reuseEyeUploads } from '../src/menu/xr-frame-cuts.js';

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

function deviceFixture() {
  const log = [], gl = { FRAMEBUFFER: 1, DEPTH_ATTACHMENT: 2, STENCIL_ATTACHMENT: 3, COLOR_ATTACHMENT0: 4, invalidateFramebuffer: (_, list) => log.push(list.join()) };
  class Device { gl = gl; defaultFramebuffer = {}; backBuffer = { autoResolve: true }; renderTarget = this.backBuffer; endRenderPass() { log.push('copy'); return 7; } }
  const pass = (color = {}, depth = {}, more = {}) => ({ samples: 4, colorOps: { resolve: true, store: false, clear: true, ...color }, depthStencilOps: { clearDepth: true, clearStencil: true, storeDepth: false, storeStencil: false, resolveDepth: false, ...depth }, ...more });
  return { device: new Device(), log, pass };
}

test('the 4x headset buffers are discarded around the copy, and only when nothing reads them again', () => {
  const { device, log, pass } = deviceFixture(), stop = discardHeadsetBuffers(device);
  const end = p => { log.length = 0; device.endRenderPass(p); return log.join(' '); };
  assert.equal(end(pass()), '2,3 copy 4');
  for (const p of [pass({ store: true }), pass({ clear: false }), pass({ resolve: false }), pass({}, { storeDepth: true }), pass({}, { storeStencil: true }), pass({}, { clearDepth: false }), pass({}, { clearStencil: false }), pass({}, { resolveDepth: true }), pass({}, {}, { samples: 1 })]) assert.equal(end(p), 'copy');
  device.renderTarget = { autoResolve: true }; assert.equal(end(pass()), 'copy', 'other targets'); device.renderTarget = device.backBuffer;
  device.defaultFramebuffer = null; assert.equal(end(pass()), 'copy', 'the page itself'); device.defaultFramebuffer = {};
  stop(); assert.equal(end(pass()), 'copy'); assert.equal(Object.hasOwn(device, 'endRenderPass'), false);
});
