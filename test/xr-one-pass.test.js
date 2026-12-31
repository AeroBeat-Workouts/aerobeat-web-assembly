// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { installOnePassVr, onePassSource, readOnePassFlags } from '../src/menu/xr-one-pass.js';

test('one-pass source keeps extension lines first and redirects the per-eye names', () => {
  const src = '#version 300 es\n#extension GL_ANGLE_multi_draw : enable\n#define attribute in\nvoid main(){gl_Position=matrix_viewProjection*p;}';
  const out = onePassSource(src, true).split('\n');
  assert.deepEqual(out.slice(0, 4), ['#version 300 es', '#extension GL_ANGLE_multi_draw : enable', '#extension GL_OVR_multiview2 : require', 'layout(num_views = 2) in;']);
  assert.ok(out.includes('#define matrix_viewProjection aeroEyes_matrix_viewProjection[gl_ViewID_OVR]'));
  assert.ok(out.indexOf('#define attribute in') > out.indexOf('#define view_position aeroEyes_view_position[gl_ViewID_OVR]'));
  assert.equal(onePassSource(src, false).includes('num_views'), false, 'only the vertex shader declares the view count');
});

test('URL switch', () => {
  assert.deepEqual(readOnePassFlags('?xronepass=0'), { off: true, foveation: false });
  assert.deepEqual(readOnePassFlags('?xrfov=1'), { off: false, foveation: true });
});

function engine({ multiview = true } = {}) {
  const events = () => ({ on() {}, off() {} });
  class Device { isWebGL2 = true; samples = 4; on() {} off() {} gl = { getExtension: (n) => multiview ? (n === 'OCULUS_multiview' ? { framebufferTextureMultisampleMultiviewOVR() {} } : {}) : null }; createShaderImpl() {} createXrBridgeImpl() { return { engine: true }; } }
  class Renderer { setupViewUniformBuffers() {} renderForwardPrepareMaterials() {} renderForward() {} }
  return { pc: { XRTYPE_VR: 'vr', XRTYPE_AR: 'ar' }, app: { graphicsDevice: new Device(), renderer: new Renderer(), xr: { type: 'vr', ...events() } } };
}
const touched = ({ app }) => ['createShaderImpl', 'createXrBridgeImpl'].some(n => Object.hasOwn(app.graphicsDevice, n)) ||
  ['setupViewUniformBuffers', 'renderForwardPrepareMaterials', 'renderForward'].some(n => Object.hasOwn(app.renderer, n));

test('the engine is untouched when switched off or unsupported, and restored on destroy', () => {
  const had = globalThis.XRWebGLBinding;
  globalThis.XRWebGLBinding = class {};
  try {
    const off = engine(); assert.equal(installOnePassVr({ ...off, flags: { off: true, foveation: false } }).enabled, false); assert.equal(touched(off), false);
    const old = engine({ multiview: false }); assert.equal(installOnePassVr({ ...old, flags: { off: false, foveation: false } }).enabled, false); assert.equal(touched(old), false);
    const on = engine(), vr = installOnePassVr({ ...on, flags: { off: false, foveation: false } });
    assert.equal(vr.enabled, true); assert.equal(vr.active, false); assert.equal(touched(on), true);
    on.app.xr.type = 'ar'; assert.deepEqual(on.app.graphicsDevice.createXrBridgeImpl({}), { engine: true }, 'AR keeps the engine session object');
    vr.destroy(); assert.equal(touched(on), false);
    delete globalThis.XRWebGLBinding;
    const none = engine(); installOnePassVr({ ...none, flags: { off: false, foveation: false } }); assert.equal(touched(none), false);
  } finally { if (had) globalThis.XRWebGLBinding = had; else delete globalThis.XRWebGLBinding; }
});
