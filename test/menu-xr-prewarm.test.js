// @ts-check
// Native PlayCanvas resource/state sequence proof only, not shader or GPU performance proof.
import test from "node:test";
import assert from "node:assert/strict";
import * as pc from "playcanvas";
import { prewarmMenuXrParticipants } from "../src/menu/xr-prewarm.js";

import { createXrBeam } from '../src/menu/xr-beam.js';

let fixtureId = 0;

test('XR control beam keeps visible angular width from equipment tip to distant HUD', () => {
  const f = fixture();
  const beam = createXrBeam(pc, f.app);
  try {
    const eye = new pc.Vec3(0, 1.6, 0), tip = new pc.Vec3(-0.2, 1.97, -0.75);
    const hit = new pc.Vec3(-8, 3, -20);
    assert.equal(beam.entity.enabled, false);
    beam.show(eye, tip, hit, new pc.Color(1, 1, 1, 0.75));
    const mi = beam.entity.render.meshInstances[0];
    assert.equal(beam.entity.enabled, true);
    assert.equal(mi.material.opacity, 0.75);
    assert.equal(mi.material.depthTest, false);
    const positions = [];
    assert.equal(mi.mesh.getPositions(positions), 4);
    for (const [i, point] of [[0, tip], [6, hit]]) {
      const a = new pc.Vec3(positions.slice(i, i+3)), b = new pc.Vec3(positions.slice(i+3, i+6));
      assert.ok(Math.abs(a.distance(b) / point.distance(eye) - 0.005) < 1e-6);
      assert.ok(a.lerp(a, b, 0.5).distance(point) < 1e-5);
    }
  } finally { beam.destroy(); f.cleanup(); }
});
function fixture() {
  const canvas = { id: `xr-prewarm-${++fixtureId}`, width: 640, height: 480, style: {} };
  const device = new pc.NullGraphicsDevice(canvas), app = new pc.AppBase(canvas);
  app.init({ graphicsDevice: device, componentSystems: [pc.CameraComponentSystem, pc.RenderComponentSystem], resourceHandlers: [] });
  app.tick = () => assert.fail("prewarm never ticks the application");
  const cam = new pc.Entity("menu-camera", app);
  cam.addComponent("camera", { gammaCorrection: pc.GAMMA_NONE, toneMapping: pc.TONEMAP_LINEAR });
  cam.setPosition(1, 2, 3); app.root.addChild(cam);
  const root = new pc.Entity("exit-vr", app), visual = new pc.Entity("exit-vr-visual", app), nested = new pc.Entity("nested", app);
  root.setPosition(4, 5, 6); visual.setLocalScale(2, 3, 4); nested.setLocalEulerAngles(10, 20, 30);
  root.addChild(visual); visual.addChild(nested); app.root.addChild(root);
  root.enabled = false; visual.enabled = false; nested.enabled = true;
  const wrist = new pc.Entity("wrist", app); wrist.enabled = false; app.root.addChild(wrist);
  const unrelated = new pc.Entity("unrelated", app); unrelated.enabled = false; app.root.addChild(unrelated);
  const existingTexture = new pc.Texture(device, { width: 16, height: 16 });
  const existingTarget = new pc.RenderTarget({ colorBuffer: existingTexture, depth: true });
  cam.camera.renderTarget = existingTarget; device.setRenderTarget(existingTarget);
  const entities = [root, visual, nested, wrist, unrelated];
  const saved = entities.map(entity => ({ entity, enabled: entity.enabled, p: entity.getLocalPosition().clone(), q: entity.getLocalRotation().clone(), s: entity.getLocalScale().clone() }));
  const textures = [], targets = [], destroyedTextures = [], destroyedTargets = [], lines = [];
  const trackedPc = { ...pc,
    Texture: class extends pc.Texture { constructor(...args) { super(...args); textures.push(this); } destroy() { destroyedTextures.push(this); super.destroy(); } },
    RenderTarget: class extends pc.RenderTarget { constructor(...args) { super(...args); targets.push(this); } destroy() { destroyedTargets.push(this); super.destroy(); } }
  };
  const drawLine = app.drawLine.bind(app);
  app.drawLine = (from, to, color, depthTest) => { lines.push({ from: from.clone(), to: to.clone(), depthTest }); drawLine(from, to, color, depthTest); };
  const assertRestored = () => {
    assert.equal(cam.camera.renderTarget, existingTarget); assert.equal(device.getRenderTarget(), existingTarget);
    assert.equal(cam.camera.frustumCulling, true);
    for (const { entity, enabled, p, q, s } of saved) {
      assert.equal(entity.enabled, enabled, entity.name);
      assert.deepEqual(entity.getLocalPosition(), p); assert.deepEqual(entity.getLocalRotation(), q); assert.deepEqual(entity.getLocalScale(), s);
    }
    // PC enabled getter includes ancestors: reveal them to verify LOCAL descendant flags too.
    root.enabled = true;
    assert.equal(visual.enabled, false, "original disabled visual stays disabled once root is shown");
    visual.enabled = true;
    assert.equal(nested.enabled, true, "original enabled grandchild was not overwritten by its hidden parent");
    visual.enabled = false; root.enabled = false;
    assert.deepEqual(destroyedTargets, targets); assert.deepEqual(destroyedTextures, textures);
    assert.ok(!destroyedTargets.includes(existingTarget)); assert.ok(!destroyedTextures.includes(existingTexture));
  };
  const options = { pc: trackedPc, app, camera: cam.camera, roots: [root, wrist, visual] };
  const cleanup = () => { app.root.destroy(); existingTarget.destroy(); existingTexture.destroy(); device.destroy(); };
  return { options, app, device, cam, root, wrist, visual, nested, unrelated, textures, targets, lines, assertRestored, cleanup };
}

test("one native AppBase render uses actual host device/32px target, existing hierarchy and one immediate line", () => {
  const f = fixture(); let renders = 0;
  try {
    const nativeDraw = f.device.draw;
    f.app.renderComposition = composition => {
      renders++;
      assert.equal(composition, f.app.scene.layers);
      // 66iaw: a second pass only starts the gameplay-gamma links and draws nothing.
      assert.equal(f.cam.camera.gammaCorrection, renders === 1 ? pc.GAMMA_NONE : pc.GAMMA_SRGB);
      assert.equal(f.device.draw === nativeDraw, renders === 1);
      assert.equal(f.cam.camera.frustumCulling, false);
      for (const entity of [f.root, f.visual, f.nested, f.wrist]) assert.equal(entity.enabled, true);
      assert.equal(f.unrelated.enabled, false);
      assert.ok(f.targets[0] instanceof pc.RenderTarget); assert.ok(f.textures[0] instanceof pc.Texture);
      assert.equal(f.targets[0].device, f.device); assert.equal(f.textures[0].device, f.device);
      assert.equal(f.targets[0].colorBuffer, f.textures[0]); assert.equal(f.targets[0].depth, true);
      assert.equal(f.textures[0].width, 32); assert.equal(f.textures[0].height, 32);
      assert.equal(f.textures[0].format, pc.PIXELFORMAT_RGBA8);
      assert.equal(f.cam.camera.renderTarget, f.targets[0]);
      f.device.setRenderTarget(f.targets[0]);
    };
    prewarmMenuXrParticipants(f.options);
    assert.equal(renders, 2); assert.equal(f.lines.length, 1);
    assert.equal(f.device.draw, nativeDraw);
    assert.deepEqual(f.lines[0], { from: f.cam.getPosition(), to: f.root.getPosition(), depthTest: false });
    assert.equal(f.cam.camera.gammaCorrection, pc.GAMMA_NONE); assert.equal(f.cam.camera.toneMapping, pc.TONEMAP_LINEAR);
    f.assertRestored();
  } finally { f.cleanup(); }
});

test("render failure restores exact entity/camera/device state and destroys only owned resources", () => {
  const f = fixture(), failure = new Error("actual draw failed");
  try {
    f.app.renderComposition = () => { f.device.setRenderTarget(f.targets[0]); throw failure; };
    assert.throws(() => prewarmMenuXrParticipants(f.options), error => error === failure);
    f.assertRestored();
  } finally { f.cleanup(); }
});

test("render-target allocation failure destroys its already-created texture and changes no scene state", () => {
  const f = fixture(), failure = new Error("target allocation failed");
  try {
    f.options.pc.RenderTarget = class extends pc.RenderTarget { constructor() { throw failure; } };
    assert.throws(() => prewarmMenuXrParticipants(f.options), error => error === failure);
    assert.equal(f.lines.length, 0); f.assertRestored();
  } finally { f.cleanup(); }
});

test("empty participants do not allocate or render", () => {
  const f = fixture();
  try {
    f.options.roots = []; f.app.render = () => assert.fail("empty prewarm must not render");
    prewarmMenuXrParticipants(f.options);
    assert.equal(f.targets.length, 0); assert.equal(f.textures.length, 0); assert.equal(f.lines.length, 0);
    f.assertRestored();
  } finally { f.cleanup(); }
});

test("the control ray also draws once, alone, with the gameplay gamma, and everything is restored", () => {
  const f = fixture(), draws = [];
  try {
    const beam = createXrBeam(pc, f.app), layers = [...f.cam.camera.layers], beamLayers = [...beam.entity.render.layers], count = f.app.scene.layers.layerList.length;
    f.app.renderComposition = () => draws.push({ gamma: f.cam.camera.gammaCorrection, shown: beam.entity.enabled,
      alone: f.cam.camera.layers.length === 1 && beam.entity.render.layers[0] === f.cam.camera.layers[0] });
    prewarmMenuXrParticipants({ ...f.options, beam });
    assert.equal(draws.length, 3); assert.equal(draws[0].gamma, pc.GAMMA_NONE);
    assert.deepEqual(draws[2], { gamma: pc.GAMMA_SRGB, shown: false, alone: false });
    assert.deepEqual(draws[1], { gamma: pc.GAMMA_SRGB, shown: true, alone: true });
    assert.equal(f.cam.camera.gammaCorrection, pc.GAMMA_NONE); assert.equal(beam.entity.enabled, false);
    assert.deepEqual([...f.cam.camera.layers], layers); assert.deepEqual([...beam.entity.render.layers], beamLayers);
    assert.equal(f.app.scene.layers.layerList.length, count);
    f.assertRestored(); beam.destroy();
  } finally { f.cleanup(); }
});
