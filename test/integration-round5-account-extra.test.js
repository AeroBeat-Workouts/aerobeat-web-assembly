// @ts-check
// Source-only checks with the actual production kit + existing core-test PC/canvas fixture.
// Synthetic codes only. Not browser, installed, headset, QR-camera or fidelity acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { createKit } from '../src/menu/kit/index.js';
import { qrMatrix } from '../src/integration/device-sign-in.js';
import { renderDeviceSignIn } from '../src/integration/round5-account-extra.js';

class Vec3 {
  constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); }
  copy(v) { Object.assign(this, v); return this; }
}
class Entity {
  children = []; position = new Vec3();
  addChild(child) { this.children.push(child); }
  setPosition(x, y, z) { this.position = typeof x === 'object' ? new Vec3().copy(x) : new Vec3(x, y, z); }
  getPosition() { return this.position; }
  setRotation() {} setLocalScale() {}
  destroy() { this.destroyed = true; for (const c of this.children) c.destroy(); }
}
function canvasContext() {
  const text = [], rectangles = [], rounds = [];
  return new Proxy({ text, rectangles, rounds,
    measureText(s) { return { width: String(s).length * 7, actualBoundingBoxLeft: 0, actualBoundingBoxRight: String(s).length * 7, actualBoundingBoxAscent: 15, actualBoundingBoxDescent: 4 }; },
    fillText(s, x, y) { text.push({ s, x, y, font: this.font, color: this.fillStyle }); },
    fillRect(x, y, w, h) { rectangles.push({ x, y, w, h, color: this.fillStyle }); },
    roundRect(...args) { rounds.push(args); },
  }, { get: (target, key) => key in target ? target[key] : () => {} });
}
function setup(t, view = {}, suppliedActions = null) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const previous = globalThis.document;
  globalThis.document = { createElement() { const g = canvasContext(); return { getContext: () => g, g }; } };
  t.after(() => { if (previous === undefined) delete globalThis.document; else globalThis.document = previous; });
  const app = new EventEmitter(); app.root = new Entity();
  const extras = new Map(), calls = [], views = [];
  const menu = { app, hands: { targets: [] },
    context: { time: 0, pxAt: () => 1, worldAt: (x, y, z) => new Vec3(x, y, z), cameraRotation: {}, texture(canvas) { return { canvas, destroy() {} }; } },
    theme: { parts: { tokens: { typeface: 'Device Fixture Sans', palette: { lagoon: '#135790', ink: '#246802' }, soft: '#556677' }, create() { return { build(options) {
      const v = { plateSize: [options.w, options.h], setTexture() {}, update() {}, setOverlay() {}, dispose() {} }; views.push(v); return v;
    }, dispose() {} }; } } },
    addTarget(id, entity, { onSelect }) { const state = { hover: false, live: true, arm: 0, blocked: false }; extras.set(id, { entity, onSelect }); this.hands.targets.push({ name: id, disabled: false }); return state; },
    removeTarget(id) { const index = this.hands.targets.findIndex((p) => p.name === id); if (index >= 0) this.hands.targets.splice(index, 1); return extras.delete(id); },
    onDestroy() { return () => {}; },
  };
  app.on('update', (dt) => { menu.context.time += dt; });
  const kit = createKit(menu, { Entity, Vec3 }); t.after(() => kit.dispose());
  const actions = suppliedActions || Object.fromEntries(['cancel', 'retry', 'openBrowser'].map((name) => [name, () => calls.push(name)]));
  const screen = renderDeviceSignIn(kit, view, actions); screen.reveal({ delay: 0 }); t.mock.timers.tick(1000);
  const tick = () => { for (let i = 0; i < 6; i++) app.emit('update', 0.1); }; tick();
  const part = (key) => { const p = screen.parts.find((p) => p.key === key); assert.ok(p, key); return p; };
  return { app, menu, kit, screen, calls, extras, tick, part,
    select(key) { extras.get(part(key).id)?.onSelect(); },
    panel() { return part('device-code').canvas.g; },
    text() { return this.panel().text.map((t) => t.s); },
  };
}
const waiting = Object.freeze({ status: 'waiting', userCode: 'TEST', verificationUri: 'https://www.aerobeat-workouts.com/link/', verificationUriComplete: 'https://www.aerobeat-workouts.com/link/?user_code=TEST', remainingSeconds: 123, pollStatus: 'authorization_pending' });

test('production kit retains pinned geometry, stable keys and supplied theme tokens', (t) => {
  const h = setup(t, waiting), panel = h.part('device-code');
  assert.deepEqual([panel.x, panel.y, panel.w, panel.h, panel.depth], [800, 400, 820, 400, 1.75]);
  assert.deepEqual(h.panel().rounds.filter((r) => r[1] === 172), [[40, 172, 84, 104, 16], [136, 172, 84, 104, 16], [232, 172, 84, 104, 16], [328, 172, 84, 104, 16]]);
  assert.deepEqual(h.panel().text.filter((p) => p.y === 248).map((p) => [p.s, p.x, p.color, p.font]), Array.from('TEST', (s, i) => [s, 82 + i * 96, '#246802', '700 64px Device Fixture Sans']));
  for (const [key, geometry] of [['signin-open-browser', [640, 680, 360, 66]], ['signin-new-code', [1000, 680, 280, 66]], ['back', [300, 830, 320, 120]]]) {
    const p = h.part(key); assert.deepEqual([p.x, p.y, p.w, p.h], geometry);
    assert.ok(h.extras.has(p.id)); assert.equal(h.menu.hands.targets.find((t) => t.name === p.id).inset, 0);
  }
  assert.ok(h.text().includes('aerobeat-workouts.com/link'));
  assert.ok(h.text().includes('Code expires in 123s'));
  assert.ok(h.text().includes('Waiting for you to approve…'));
  assert.equal(h.kit.draw.overflow.length, 0);
  assert.deepEqual(h.calls, []);
});

test('drawn QR uses the real helper and exact supplied complete URI with four-module quiet zone', (t) => {
  const h = setup(t, waiting), matrix = qrMatrix(waiting.verificationUriComplete), n = matrix.length, cell = Math.floor(260 / (n + 8)), offset = Math.floor((260 - cell * n) / 2);
  const expected = [];
  matrix.forEach((row, y) => row.forEach((dark, x) => { if (dark) expected.push({ x: 520 + offset + x * cell, y: 60 + offset + y * cell, w: cell, h: cell, color: '#000' }); }));
  assert.deepEqual(h.panel().rectangles.filter((r) => r.color === '#000'), expected);
  assert.ok(h.panel().rectangles.some((r) => r.x === 520 && r.y === 60 && r.w === 260 && r.h === 260 && r.color === '#fff'));
  assert.ok(offset >= 4 * cell);
});

test('no response means no invented user code, URI or QR; busy cancellation remains genuine', (t) => {
  const h = setup(t, { busy: true });
  assert.equal(h.panel().rectangles.some((r) => r.color === '#000'), false);
  assert.equal(h.text().filter((s) => /^[A-Z0-9]$/u.test(s)).length, 0);
  h.select('signin-open-browser'); h.select('signin-new-code'); assert.deepEqual(h.calls, []);
  h.select('back'); assert.deepEqual(h.calls, ['cancel']);
  assert.equal(h.text().some((s) => /K7QM|Mock|approved on phone/u.test(s)), false);
});

test('updates preserve native identities; expiry/status are host-owned and retry cannot approve locally', (t) => {
  const h = setup(t, waiting), originals = [...h.screen.parts];
  h.screen.update({ ...waiting, remainingSeconds: 0, pollStatus: 'network' });
  assert.ok(h.text().includes('Connection interrupted. Still waiting…'));
  assert.equal(h.part('signin-new-code').hidden, true); h.select('signin-new-code'); assert.deepEqual(h.calls, []);
  h.screen.update({ ...waiting, status: 'expired', remainingSeconds: 0 });
  assert.ok(h.text().includes('This code expired. Get a new one.'));
  assert.ok(h.panel().text.filter((p) => p.y === 248).every((p) => p.color === '#556677'));
  h.select('signin-new-code'); assert.deepEqual(h.calls, ['retry']);
  assert.ok(h.text().includes('This code expired. Get a new one.'));
  h.screen.update({ ...waiting, status: 'error', error: 'Could not get a code.', busy: true });
  h.select('signin-new-code'); assert.deepEqual(h.calls, ['retry']);
  assert.ok(h.part('signin-error').canvas.g.text.some((p) => p.s === 'Could not get a code.'));
  h.screen.update({ ...waiting, status: 'approved' }); assert.ok(h.text().includes('Signed in'));
  assert.deepEqual(h.screen.parts, originals);
  h.select('signin-open-browser'); assert.deepEqual(h.calls, ['retry', 'openBrowser']);
});

test('real longer code is not silently truncated to prototype four letters; complete update clears old data', (t) => {
  const h = setup(t, { ...waiting, userCode: 'WXYZ-1234' });
  assert.equal(h.panel().text.filter((p) => p.y === 248).map((p) => p.s).join(''), 'WXYZ-1234');
  h.screen.update({ status: 'starting' });
  assert.equal(h.panel().text.filter((p) => p.y === 248).map((p) => p.s).join(''), '');
  assert.equal(h.panel().rectangles.some((r) => r.color === '#000'), false);
  assert.equal(h.text().some((s) => s.includes('expires in')), false);
});

test('missing optional host actions disable targets; terminal removal prevents stale actions/reveal/update', (t) => {
  let cancels = 0;
  const h = setup(t, { status: 'error' }, { cancel() { cancels++; } });
  assert.equal(h.part('signin-new-code').disabled, true); assert.equal(h.part('signin-open-browser').disabled, true);
  const oldParts = [...h.screen.parts], stale = oldParts.map((p) => p.onSelect).filter(Boolean);
  h.screen.remove(); h.screen.remove(); h.screen.reveal({ delay: 0 }); h.screen.update(waiting); h.tick();
  for (const fn of stale) fn();
  assert.equal(cancels, 0);
  assert.equal(h.screen.parts.length, 0); assert.equal(h.extras.size, 0);
  assert.ok(oldParts.every((p) => p.removing || !p.alive));
});

test('presenter contains no prototype navigation, controller requests, timers, token storage or avatar simulation', () => {
  const source = readFileSync(new URL('../src/integration/round5-account-extra.js', import.meta.url), 'utf8');
  assert.equal(/\bfetch\s*\(|setInterval\s*\(|setTimeout\s*\(|localStorage|document\.|window\.|nav\.|goTo\s*\(|Mock QR|K7QM|state\.avatar|design\/menu-layouts/u.test(source), false);
});
