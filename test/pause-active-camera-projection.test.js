// @ts-check
// SOURCE ONLY: actual public kit + Pause, runtime projection helpers and Root
// framing attachment. Real PlayCanvas scene transforms/projection; no GPU/pixels.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EventEmitter } from 'node:events';
import * as pc from 'playcanvas';
import { createKit, bindMenuTheme } from '@aerobeat/web-ui/menu-kit';
import * as aqua from '@aerobeat/theme-frutiger-aqua/primitives';
import { menuDesignFrame } from '@aerobeat/web-contracts/menu-theme-contracts';
import { AeroPlayCanvasRenderer, defaultGameplayCameraPose, normalizeGameplayCameraPose } from '@aerobeat/web-renderer';
import { renderPlayingV2, renderPausedV2, renderBetweenV2 } from '../src/integration/gameplay-v2.js';
import { attachSharedMenuFraming } from '../src/integration/home-kit.js';

bindMenuTheme(aqua);
const runtime = readFileSync(new URL('../src/menu/runtime.js', import.meta.url), 'utf8');
const helpers = runtime.slice(runtime.indexOf('  const baseRotation ='), runtime.indexOf('  /**\n   * Where a menu target stands.'));
const defaults = { xr: false, busy: false, disabled: false,
  playlist: { id: 'playlist', name: 'Playlist', songs: [{ id: 'song', title: 'Song', artist: 'Artist' }] },
  currentIndex: 0, volume: { music: 8, sfx: 8 }, canResume: true, canRestart: true, canNextSong: true, canRecalibrate: true, canEnd: true };
const close = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < .001, `${message}: ${actual} != ${expected}`);
function fixture(t, width, height) {
  globalThis.innerWidth = width; globalThis.innerHeight = height;
  const context2d = new Proxy({ measureText: s => ({ width: String(s).length * 10 }),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) },
  { get: (o, key) => key in o ? o[key] : () => {} });
  const oldDocument = globalThis.document, oldWindow = globalThis.window, oldPath = globalThis.Path2D;
  globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => context2d }) };
  globalThis.window = new EventTarget(); globalThis.Path2D = class {};
  const root = new pc.Entity(), rig = new pc.Entity(), camera = new pc.Entity(); root._enabledInHierarchy = true; // Match an attached PlayCanvas app root.
  root.addChild(rig); rig.addChild(camera);
  const eye = new pc.Vec3(0, 1.6, 0), rotation = new pc.Quat().setFromEulerAngles(-8, 0, 0);
  rig.setPosition(eye);
  camera.setPosition(eye); camera.setRotation(rotation);
  const projection = new pc.Camera(); projection.fov = menuDesignFrame.fovDegrees;
  projection.aspectRatio = width / height; projection.node = camera;
  camera.camera = projection; projection.layers = [];
  const DW = menuDesignFrame.width, DH = menuDesignFrame.height, TAN = Math.tan(menuDesignFrame.fovDegrees * Math.PI / 360);
  const project = Function('pc', 'CAM_ROT', 'CAM_POS', 'DW', 'DH', 'TAN', 'eyeHeight', `${helpers}; return {worldAt, pxAt, rayAt};`)(pc, rotation, eye, DW, DH, TAN, eye.y);
  const mesh = () => ({ incRefCount() {}, decRefCount() {}, destroy() {} });
  const app = new EventEmitter(); app.root = root;
  const worldLayer = new pc.Layer({ name: 'World' }), layers = new pc.LayerComposition(); layers.push(worldLayer);
  app.scene = { layers }; app.graphicsDevice = { canvas: { clientWidth: width, clientHeight: height } };
  const sky = new pc.Entity('sky'); sky.render = { meshInstances: [{ material: { getParameter: () => null } }] }; root.addChild(sky);
  const ctx = { ...project, pc, camera, cameraPosition: eye, cameraRotation: rotation, worldLayer, quad: mesh(), mesh, time: 0,
    texture: () => ({ destroy() {} }), addRender(entity, _mesh, material) { entity.render = { meshInstances: [{ material, drawOrder: 0 }] }; } };
  const menu = { app, context: ctx, xr: { active: false }, hands: { targets: [], tracking: false },
    addTarget(name, entity) { const target = { name, entity, live: true, disabled: false }; this.hands.targets.push(target); return target; },
    removeTarget(name) { this.hands.targets = this.hands.targets.filter(p => p.name !== name); } };
  const kit = createKit(menu, pc), screen = renderPausedV2(kit, defaults, {});
  const host = { active: true, route: 'paused', kit, screen };
  const off = attachSharedMenuFraming(menu, host, () => false, () => {});
  screen.reveal();
  // Use PlayCanvas's real render events without a GPU. AppBase never emits 'postupdate'.
  Object.assign(app, { fire: app.emit, updateCanvasSize() {}, renderComposition() {}, stats: { frame: {} } });
  Object.assign(app.graphicsDevice, { frameStart() {}, frameEnd() {} });
  const tick = (afterLayout = () => {}) => {
    ctx.time += .1; app.emit('update', .1); afterLayout(); pc.AppBase.prototype.render.call(app);
  };
  for (let i = 0; i < 20; i++) tick();
  t.after(() => {
    off(); screen.remove(); kit.dispose();
    globalThis.document = oldDocument; globalThis.window = oldWindow; globalThis.Path2D = oldPath;
  });
  return { menu, host, camera, projection, kit, screen, tick, off, project };
}
test('XR Pause and Resume targets stay with the score after a 180 degree turn', t => {
  const { menu, kit, screen, tick } = fixture(t, 1600, 1000);
  screen.remove();
  menu.xr.active = true;
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const phase = { phase: 'playing' }, game = { hostedHudYaw: 0 };
  const state = { run: { xr: true, hostedStarted: true } };
  const part = (from, to) => app.slice(app.indexOf(from) + from.length, app.indexOf(to, app.indexOf(from)));
  const { yaw, recentre, enter } = Function('gameRunActive', 'state', 'flatUi', 'game', `let menuYaw = 0;
    return { yaw: ${part('hudYaw: ', ',\n      equipmentRayOrigin:')},
      recentre: ${part('onXrRecentre: ', ',\n      onXrEntry:')},
      enter: ${part('onXrEntry: ', ',\n      // Hosted gameplay draws')} };`)(
    () => Boolean(state.run), state, phase, game);
  const frame = () => { menu.context.cameraRotation.setFromEulerAngles(-8, yaw(), 0); tick(); };
  const view = { ...defaults, xr: true, canPause: true };
  const playing = renderPlayingV2(kit, view, { pause() {} });
  playing.reveal();
  for (let i = 0; i < 20; i++) frame();
  const score = playing.parts.find(p => p.name === 'hud-score');
  const pause = playing.parts.find(p => p.name === 'hud-pause');
  game.hostedHudYaw = 180;
  frame();
  const position = p => p.root.getPosition();
  assert.ok(position(score).z > 0 && position(pause).y < position(score).y);
  close(position(pause).x, position(score).x, 'aligned under score');
  close(position(pause).clone().sub(position(score)).dot(score.root.forward), 0, 'same score plane');
  const checkTarget = part => {
    assert.ok(position(part).z > 0 && part.root.forward.z > 0, `${part.name} follows turned lane`);
    close(part.target.entity.getPosition().distance(position(part)), 0, 'hit centered on control');
  };
  assert.ok(pause.root.forward.z > 0, 'stick indicator follows turned lane');
  assert.ok(!pause.target, 'VR gameplay does not register a pause ray target');
  playing.remove();
  phase.phase = 'paused';
  const paused = renderPausedV2(kit, view, { resume() {} });
  paused.reveal();
  for (let i = 0; i < 20; i++) frame();
  const resume = paused.parts.find(p => p.name === 'pause-resume');
  checkTarget(resume);
  paused.remove();
  // Exit teardown reports zero before the run ends; Results and later pages keep the final facing.
  state.run.exiting = true; game.hostedHudYaw = 0;
  assert.equal(yaw(), 180);
  phase.phase = null; state.run = null;
  assert.equal(yaw(), 180);
  // The next workout takes over only once its playfield is live.
  state.run = { xr: true, hostedStarted: false }; phase.phase = 'between'; game.hostedHudYaw = 45;
  assert.equal(yaw(), 180);
  state.run.hostedStarted = true; phase.phase = 'playing';
  assert.equal(yaw(), 45);
  phase.phase = null; state.run = null;
  recentre();
  assert.equal(yaw(), 0);
  game.holdContentForXrEntry = () => 'release';
  state.run = { xr: true, hostedStarted: true }; phase.phase = 'playing'; yaw(); state.run = null;
  assert.equal(enter(), 'release');
  assert.equal(yaw(), 0);
});
function projected(s, point) {
  // Fresh real camera projection: the Node fixture has no renderer to invalidate
  // the view cache when its entity moves. No replacement projection formula.
  const view = new pc.Camera(); view.aspectRatioMode = pc.ASPECT_MANUAL;
  view.aspectRatio = innerWidth / innerHeight; view.fov = s.projection.fov;
  view.node = s.camera;
  return view.worldToScreen(point, innerWidth, innerHeight);
}
test('flat Up Next keeps the gameplay camera; Results recovers the menu frame', t => {
  const s = fixture(t, 1600, 1000);
  const boxing = () => {
    s.camera.setPosition(0, 2, 0); s.camera.setEulerAngles(-5, 0, 0); s.projection.fov = 48;
  };
  for (const route of ['between', 'playing', 'results']) {
    s.host.route = route;
    s.tick(boxing);
    if (route !== 'results') {
      close(s.camera.getPosition().y, 2, `${route} gameplay eye`);
      close(s.projection.fov, 48, `${route} gameplay FOV`);
      continue;
    }
    for (const [x, y] of [[0, 0], [1600, 1000]]) {
      const p = projected(s, s.project.worldAt(x, y, 1));
      close(p.x, x, `${route} horizontal edge`);
      close(p.y, y, `${route} vertical edge`);
    }
  }
  s.menu.xr.active = true; s.tick(boxing);
  close(s.camera.getPosition().y, 2, 'XR eye');
  close(s.projection.fov, 48, 'XR FOV');
});
test('Up Next loading panel and footer fit after Boxing completes at 1280x720', t => {
  const s = fixture(t, 1280, 720);
  s.screen.remove();
  const screen = renderBetweenV2(s.kit, { ...defaults, preparing: true, lastSong: true,
    nextSong: { id: 'boxing2', title: 'Boxing 2' }, nextSongIndex: 1 });
  Object.assign(s.host, { route: 'between', screen });
  screen.reveal();
  for (let i = 0; i < 20; i++) s.tick(() => {
    s.camera.setPosition(0, 2, 0); s.camera.setEulerAngles(-5, 0, 0); s.projection.fov = 48;
  });
  assert.ok(screen.parts.some(p => p.name === 'between-exit'));
  assert.ok(!screen.parts.some(p => p.name === 'between-next'));
  assertCorners(s, screen);
  screen.remove();
});
function assertContained(s) {
  const panel = s.screen.parts.find(p => p.name === 'pause-panel'); assert.ok(panel);
  const layout = s.kit.layout, fitHeight = Math.max(layout.height, layout.width / (innerWidth / innerHeight));
  const centre = projected(s, panel.root.getPosition());
  close(centre.x, innerWidth / 2, 'Pause horizontally centered');
  close(centre.y, innerHeight / 2 + (panel.y - 500) * innerHeight / fitHeight, 'Pause retains public safe-band vertical position');
  assertCorners(s, s.screen);
}
function assertCorners(s, screen) {
  // Include the native frame's 12px outset and front face, not just centers.
  for (const part of screen.parts.filter(p => !p.hidden)) {
    for (const x of [-part.w / 2 - 12, part.w / 2 + 12]) for (const y of [-part.h / 2 - 12, part.h / 2 + 12]) {
      const corner = part.root.getWorldTransform().transformPoint(new pc.Vec3(x, y, 12));
      const p = projected(s, corner);
      assert.ok(p.x >= 0 && p.x <= innerWidth && p.y >= 0 && p.y <= innerHeight, `${part.name} contained: ${p}`);
    }
  }
}
for (const [width, height] of [[1600, 1000], [1920, 1080], [648, 1000], [390, 844]]) {
  test(`actual Pause roots fit Flow and raised/rotated Boxing at ${width}x${height}`, t => {
    const s = fixture(t, width, height);
    for (const [name, position, angles, fov] of [
      ['Flow', [0, 1.6, 0], [-8, 0, 0], 60],
      ['Boxing', [.18, 2.5, .3], [-22, 17, 6], 48],
      ['Boxing moved', [-.15, 2.7, -.2], [-12, -9, -4], 72],
    ]) {
      s.camera.setPosition(...position); s.camera.setEulerAngles(...angles); s.projection.fov = fov;
      s.tick(); assertContained(s);
      const bases = s.screen.parts.map(p => p.base.clone()), positions = s.screen.parts.map(p => p.root.getPosition().clone());
      for (let i = 0; i < 5; i++) s.tick();
      s.screen.parts.forEach((p, i) => { assert.ok(p.base.equals(bases[i]), `${name}: public base unchanged`); assert.ok(p.root.getPosition().equalsApprox(positions[i], 1e-6), `${name}: no cumulative drift`); });
    }
    // The old menu-basis panel is genuinely offscreen with this raised camera.
    const panel = s.screen.parts.find(p => p.name === 'pause-panel');
    s.camera.setPosition(0, 4, 0); s.camera.setEulerAngles(0, 0, 0); s.projection.fov = 48;
    const before = projected(s, panel.base); assert.ok(before.y > height || before.y < 0, 'unfixed placement clips');
    s.tick(); assertContained(s);
    s.screen.update({ ...defaults, score: 1234 }); s.tick(); assertContained(s);
  });
}
test('native hosted default Flow/Boxing poses and live viewport resize retain Pause containment', t => {
  const s = fixture(t, 1600, 1000);
  const native = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  const declaration = native.slice(native.indexOf('const defaultBoxingCameraPose ='), native.indexOf('const VISUAL_TEST_CONTENT_OPTIONS'));
  const boxing = Function('defaultGameplayCameraPose', 'normalizeGameplayCameraPose', `${declaration}; return defaultBoxingCameraPose;`)(defaultGameplayCameraPose, normalizeGameplayCameraPose);
  const renderer = { hosted: { rig: s.camera.parent }, app: s.menu.app, cameraEntity: s.camera,
    hostedWorldRoot: new pc.Entity(), gameplayCameraPoses: { flow: defaultGameplayCameraPose },
    stopHostedFlat() {}, resetProductionCameraParallax() {}, describe() {} };
  AeroPlayCanvasRenderer.prototype.startHostedFlat.call(renderer, { onFrame() {} });
  const offFrame = renderer.hosted.flat.offUpdate;
  for (const pose of [defaultGameplayCameraPose, boxing]) {
    AeroPlayCanvasRenderer.prototype.applyHostedFlatPose.call(renderer, pose);
    const before = s.camera.getWorldTransform().clone(), fov = s.projection.fov;
    s.tick(); assertContained(s);
    assert.ok(s.camera.getWorldTransform().equals(before), 'framing does not change native pose');
    assert.equal(s.projection.fov, fov, 'framing does not change native FOV');
  }
  globalThis.innerWidth = 390; globalThis.innerHeight = 844;
  s.screen.update(defaults); s.tick(); assertContained(s);
  offFrame();
});

test('Pause → webcam calibration keeps the same projection at wide portrait FOV', t => {
  const s = fixture(t, 412, 810);
  s.camera.setPosition(.2, 2.5, .3); s.projection.fov = 96; s.tick();
  const transforms = s.screen.parts.map(p => p.root.getWorldTransform().clone());
  s.host.route = 'setup-webcam'; s.tick();
  s.screen.parts.forEach((p, i) => assert.ok(p.root.getWorldTransform().equals(transforms[i])));
});

test('disposing flat framing inside XR leaves native poses intact', t => {
  const s = fixture(t, 1600, 1000);
  s.camera.setPosition(.3, 2.5, .2); s.tick();
  s.menu.xr.active = true; s.tick();
  const native = s.screen.parts.map(p => p.root.getWorldTransform().clone());
  s.off();
  s.screen.parts.forEach((p, i) => assert.ok(p.root.getWorldTransform().equals(native[i])));
});

test('XR and other routes keep public placement; teardown relinquishes roots/listeners', t => {
  const s = fixture(t, 1600, 1000), part = s.screen.parts[0];
  s.camera.setPosition(.3, 2.5, .2); s.camera.setEulerAngles(-20, 15, 4); s.tick();
  assert.ok(!part.root.getPosition().equalsApprox(part.base));
  s.menu.xr.active = true;
  let native;
  s.tick(() => { native = s.screen.parts.map(p => p.root.getWorldTransform().clone()); });
  s.screen.parts.forEach((p, i) => assert.ok(p.root.getWorldTransform().equals(native[i]), 'XR public placement is untouched'));
  const pose = s.camera.getWorldTransform().clone(), fov = s.projection.fov;
  s.tick(); assert.ok(s.camera.getWorldTransform().equals(pose)); assert.equal(s.projection.fov, fov);
  s.menu.xr.active = false; s.host.route = 'playing'; s.tick();
  assert.ok(part.root.getPosition().equalsApprox(part.base, 1e-6));
  s.host.route = 'paused'; s.tick(); s.off();
  assert.equal(s.menu.app.listenerCount('prerender'), 0);
  assert.ok(part.root.getPosition().equalsApprox(part.base, 1e-6));
});

// Derrick's 12-29 bug: the phone HUD ignored the gameplay camera's height, pitch
// and FOV. The cards must land at the same screen spot for every camera.
for (const [width, height] of [[412, 810], [390, 844]]) {
  test(`phone Playing HUD follows the live camera at ${width}x${height}`, t => {
    const s = fixture(t, width, height);
    s.screen.remove();
    const playing = renderPlayingV2(s.kit, { ...defaults, canPause: true }, { pause() {} });
    Object.assign(s.host, { route: 'playing', screen: playing });
    playing.reveal();
    const box = name => {
      const part = playing.parts.find(p => p.name === name), xs = [], ys = [];
      for (const x of [-part.w / 2 - 12, part.w / 2 + 12]) for (const y of [-part.h / 2 - 12, part.h / 2 + 12]) {
        const p = projected(s, part.root.getWorldTransform().transformPoint(new pc.Vec3(x, y, 0)));
        xs.push(p.x); ys.push(p.y);
      }
      return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
    };
    for (const [name, position, pitch, fov] of [
      ['menu eye', [0, 1.6, 0], -8, menuDesignFrame.fovDegrees],
      ['Flow new default', [.05, 1, 5], 0, 85],
      ['Boxing new default', [.05, 2, 3], -5, 95],
      ['Boxing old default', [.05, 2, 5], -5, 94.47],
      ['camTune extreme', [.05, 3.5, 1], -30, 60],
    ]) {
      s.camera.setPosition(...position); s.camera.setEulerAngles(pitch, 0, 0); s.projection.fov = fov;
      for (let i = 0; i < 3; i++) s.tick();
      const score = box('hud-panel'), song = box('hud-song-panel'), gap = .05 * width;
      close(score.left / 100, gap / 100, `${name}: score side gap`);
      close(score.top / 100, gap / 100, `${name}: top gap equals side gap`);
      close(song.top / 100, gap / 100, `${name}: song shares the top gap`);
      close((width - song.right) / 100, gap / 100, `${name}: right gap mirrors left`);
      close((score.right - score.left) / 100, .32 * width / 100, `${name}: card is 32% of the screen width`);
    }
    playing.remove();
  });
}

// A note near the camera must not cover the paused game's flat UI.
for (const [width, height, xr] of [[412, 810, false], [1600, 1000, false], [1600, 1000, true]]) {
  test(`Pause draws over notes in flat, keeps stereo depth in VR (${width}x${height} xr=${xr})`, t => {
    const s = fixture(t, width, height);
    s.screen.remove(); s.menu.xr.active = xr;
    const paused = renderPausedV2(s.kit, { ...defaults, xr }, { resume() {} });
    paused.reveal(); s.tick();
    const mats = paused.parts.flatMap(p => p.mats);
    assert.ok(mats.length > 0);
    for (const m of mats) assert.equal(m.depthTest, xr, 'Pause depth test');
    paused.remove();
    const resume = renderPausedV2(s.kit, { ...defaults, xr, resumeCountdown: { label: '3', progress: .2 } }, {});
    resume.reveal(); s.tick();
    for (const m of resume.parts.flatMap(p => p.mats)) assert.equal(m.depthTest, xr, 'countdown depth test');
    resume.remove();
  });
}
