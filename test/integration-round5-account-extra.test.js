// @ts-check
// Source only: public kit with navigation-recovery's scene fixture and recorded canvas paint.
// Synthetic codes only. Not browser, installed, headset, QR-camera or fidelity acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { Layer, LayerComposition, Vec3 } from 'playcanvas';
import { createKit, bindMenuTheme, palette } from '@aerobeat/web-ui/menu-kit';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';
import { qrMatrix } from '../src/integration/device-sign-in.js';
import { renderDeviceSignIn } from '../src/integration/round5-account-extra.js';

class Entity {
  children = []; position = new Vec3(); scale = new Vec3(1, 1, 1); enabled = true;
  constructor(name) { this.name = name; }
  addChild(child) { this.children.push(child); }
  setPosition(x, y, z) { this.position = typeof x === 'object' ? x.clone() : new Vec3(x, y, z); }
  getPosition() { return this.position; }
  setLocalPosition(x, y, z) { this.setPosition(x, y, z); }
  setLocalScale(x, y, z) { this.scale.set(x, y, z); }
  getLocalScale() { return this.scale; }
  setRotation() {} setLocalEulerAngles() {}
  destroy() { this.enabled = false; }
}
class ShaderMaterial {
  parameters = new Map();
  setParameter(k, v) { this.parameters.set(k, { data: v }); }
  getParameter(k) { return this.parameters.get(k); }
  update() {} destroy() {}
}
const mesh = () => ({ incRefCount() {}, decRefCount() {}, destroy() {} });
function canvasContext() {
  const text = [], rectangles = [];
  return new Proxy({ text, rectangles,
    createLinearGradient: () => ({ addColorStop() {} }),
    measureText(s) { return { width: String(s).length * 7, actualBoundingBoxLeft: 0, actualBoundingBoxRight: String(s).length * 7, actualBoundingBoxAscent: 15, actualBoundingBoxDescent: 4 }; },
    fillText(s) { text.push({ s, color: this.fillStyle }); },
    fillRect(x, y, w, h) { rectangles.push({ x, y, w, h, color: this.fillStyle }); },
  }, { get: (target, key) => key in target ? target[key] : () => {} });
}
function setup(t, view, suppliedActions = null) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const globals = ['document', 'innerWidth', 'innerHeight', 'Path2D', '__mlOverflow'].map(key => [key, globalThis[key]]);
  t.after(() => { for (const [key, value] of globals) {
    if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
  } });
  globalThis.Path2D = class {};
  globalThis.document = { createElement() { const g = canvasContext(); return { getContext: () => g, g }; } };
  globalThis.innerWidth = 1600; globalThis.innerHeight = 1000;
  globalThis.__mlOverflow = [];
  bindMenuTheme(primitives);
  const app = new EventEmitter(); app.root = new Entity('root');
  app.root.findByName = () => ({ render: { meshInstances: [{ material: new ShaderMaterial() }] } });
  const worldLayer = new Layer({ name: 'World' });
  app.scene = { layers: new LayerComposition() };
  app.scene.layers.push(worldLayer);
  const extras = new Map(), calls = [], hands = { targets: [] };
  const menu = { app, hands, targets: [], xr: { active: false }, hidden: false,
    context: { time: 0, quad: mesh(), mesh, cameraRotation: {}, pxAt: () => 1, worldLayer,
      camera: { camera: { layers: [worldLayer.id] } },
      worldAt: (x, y, z) => new Vec3(x, y, z), texture: () => ({ destroy() {} }),
      addRender(entity, _mesh, material) { entity.render = { meshInstances: [{ material }] }; } },
    onDestroy: () => () => {},
    addTarget(name, entity, options) {
      const target = { name, entity, ...options, live: true, hover: false, arm: 0 };
      extras.set(name, target); hands.targets.push(target); return target;
    },
    removeTarget(name) { extras.delete(name); hands.targets = hands.targets.filter(p => p.name !== name); },
  };
  app.on('update', (dt) => { menu.context.time += dt; });
  const kit = createKit(menu, { Entity, Vec3, ShaderMaterial, Layer }); t.after(() => kit.dispose());
  const actions = suppliedActions || Object.fromEntries(['cancel', 'retry', 'openBrowser'].map((name) => [name, () => calls.push(name)]));
  const screen = renderDeviceSignIn(kit, view, actions); screen.reveal({ delay: 0 }); t.mock.timers.tick(1000);
  const tick = () => { for (let i = 0; i < 6; i++) app.emit('update', 0.1); }; tick();
  const part = (key) => { const p = screen.parts.find((p) => p.key === key); assert.ok(p, key); return p; };
  return { kit, screen, calls, extras, tick, part,
    select(key) { extras.get(part(key).id).onSelect('ray'); },
    panel() { return part('device-code').canvas.g; },
    text() { return this.panel().text.map((t) => t.s); },
  };
}
const waiting = Object.freeze({ status: 'waiting', userCode: 'TEST', verificationUri: 'https://www.aerobeat-workouts.com/link/', verificationUriComplete: 'https://www.aerobeat-workouts.com/link/?user_code=TEST', remainingSeconds: 123, pollStatus: 'authorization_pending' });

test('public kit groups sign-in content and native controls on the home centre panel', (t) => {
  const h = setup(t, waiting), panel = h.part('signin-panel'), c = h.kit.layout.homeCentre;
  assert.deepEqual([panel.x, panel.y, panel.w, panel.h], [c.x, c.y, c.w, c.h]);
  assert.equal(h.part('device-code').panel, panel);
  for (const key of ['signin-cancel', 'signin-open-browser', 'signin-new-code']) {
    const p = h.part(key);
    assert.equal(p.panel, panel); assert.ok(h.extras.has(p.id));
    assert.ok(p.w >= h.kit.metrics.TARGET_MIN && p.h >= h.kit.metrics.TARGET_MIN);
  }
  assert.ok(h.panel().text.some(p => p.s === waiting.userCode && p.color === palette.text));
  assert.ok(h.text().includes('aerobeat-workouts.com/link'));
  assert.ok(h.text().includes('Code expires in 123s'));
  assert.ok(h.text().includes('Waiting for you to approve…'));
  assert.deepEqual(globalThis.__mlOverflow, []);
  assert.deepEqual(h.calls, []);
});

test('drawn QR uses the real helper and exact supplied complete URI with four-module quiet zone', (t) => {
  const h = setup(t, waiting), matrix = qrMatrix(waiting.verificationUriComplete);
  const [white, ...modules] = h.panel().rectangles;
  assert.equal(white.color, '#fff'); assert.equal(white.w, white.h);
  const n = matrix.length, cell = Math.floor(white.w / (n + 8)), offset = Math.floor((white.w - cell * n) / 2);
  assert.ok(cell > 0 && offset >= 4 * cell);
  const expected = [];
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) expected.push({ x: white.x + offset + x * cell, y: white.y + offset + y * cell, w: cell, h: cell, color: '#000' });
  }));
  assert.deepEqual(modules, expected);
});

test('no response means no invented user code, URI or QR; busy cancellation remains genuine', (t) => {
  const h = setup(t, { busy: true });
  assert.deepEqual(h.panel().rectangles, []);
  assert.deepEqual(h.text(), ['Sign in', 'Getting a code…']);
  h.select('signin-open-browser'); h.select('signin-new-code'); assert.deepEqual(h.calls, []);
  h.select('signin-cancel'); assert.deepEqual(h.calls, ['cancel']);
});

test('updates preserve native identities; expiry/status are host-owned and retry cannot approve locally', (t) => {
  const h = setup(t, waiting), originals = [...h.screen.parts];
  h.select('signin-open-browser'); assert.deepEqual(h.calls, ['openBrowser']);
  h.screen.update({ ...waiting, remainingSeconds: 0, pollStatus: 'network' });
  assert.ok(h.text().includes('Connection interrupted. Still waiting…'));
  assert.equal(h.part('signin-new-code').hidden, true); h.select('signin-new-code'); assert.deepEqual(h.calls, ['openBrowser']);
  h.screen.update({ ...waiting, status: 'expired', remainingSeconds: 0 }); h.tick();
  assert.ok(h.text().includes('This code expired. Get a new one.'));
  assert.ok(!h.text().includes(waiting.userCode)); assert.deepEqual(h.panel().rectangles, []);
  assert.equal(h.part('signin-open-browser').hidden, true); h.select('signin-open-browser');
  h.select('signin-new-code'); assert.deepEqual(h.calls, ['openBrowser', 'retry']);
  assert.ok(h.text().includes('This code expired. Get a new one.'));
  h.screen.update({ ...waiting, status: 'error', error: 'Could not get a code.', busy: true });
  h.select('signin-new-code'); assert.deepEqual(h.calls, ['openBrowser', 'retry']);
  assert.ok(h.text().includes('Could not get a code.'));
  h.screen.update({ ...waiting, status: 'approved' }); assert.ok(h.text().includes('Signed in'));
  originals.forEach(p => assert.equal(h.part(p.key), p));
  h.select('signin-open-browser'); assert.deepEqual(h.calls, ['openBrowser', 'retry']);
});

test('longer synthetic code is not truncated; complete update clears old data', (t) => {
  const h = setup(t, { ...waiting, userCode: 'WXYZ-1234' });
  assert.ok(h.text().includes('WXYZ-1234'));
  h.screen.update({ status: 'starting' });
  assert.deepEqual(h.text(), ['Sign in', 'Getting a code…']);
  assert.deepEqual(h.panel().rectangles, []);
});

test('missing optional host actions disable even otherwise eligible targets', (t) => {
  const h = setup(t, waiting, { cancel() {} });
  assert.equal(h.part('signin-open-browser').target.disabled, true);
  h.screen.update({ status: 'error' });
  assert.equal(h.part('signin-new-code').target.disabled, true);
});

test('terminal removal prevents stale actions, reveal and update', (t) => {
  const h = setup(t, waiting), oldParts = [...h.screen.parts], stale = oldParts.map(p => p.onSelect).filter(Boolean);
  assert.equal(stale.length, 3);
  h.screen.remove(); h.screen.remove(); h.screen.reveal({ delay: 0 }); h.screen.update(waiting); h.tick();
  for (const fn of stale) fn();
  assert.deepEqual(h.calls, []);
  assert.equal(h.screen.parts.length, 0); assert.equal(h.extras.size, 0);
  assert.ok(oldParts.every((p) => p.removing || !p.alive));
});

test('presenter contains no prototype navigation, controller requests, timers, token storage or avatar simulation', () => {
  const source = readFileSync(new URL('../src/integration/round5-account-extra.js', import.meta.url), 'utf8');
  assert.equal(/\bfetch\s*\(|setInterval\s*\(|setTimeout\s*\(|localStorage|document\.|window\.|nav\.|goTo\s*\(|Mock QR|K7QM|state\.avatar|design\/menu-layouts/u.test(source), false);
});
