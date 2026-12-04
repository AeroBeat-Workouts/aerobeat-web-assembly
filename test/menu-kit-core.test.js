// @ts-check
// Source-only core ownership/regressions. Not real-menu, GPU, browser or visual acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createKit } from '../src/menu/kit/index.js';
import { createDrawing } from '../src/menu/kit/drawing.js';
import { createWorkoutRecordingPanel } from '../src/menu/workout-recording-panel.js';

class Vec3 {
  constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); }
  copy(v) { Object.assign(this, v); return this; }
}
class Entity {
  children = [];
  position = new Vec3();
  addChild(child) { this.children.push(child); }
  setPosition(x, y, z) { this.position = typeof x === 'object' ? new Vec3().copy(x) : new Vec3(x, y, z); }
  getPosition() { return this.position; }
  setRotation() {}
  setLocalScale() {}
  destroy() { this.destroyed = true; for (const child of this.children) child.destroy(); }
}
function canvasContext() {
  const fills = [], texts = [];
  return new Proxy({ fills, texts, fillText(text, x, y) { texts.push({ text, x, y }); }, measureText(s) { return { width: String(s).length * 10,
    actualBoundingBoxLeft: 0, actualBoundingBoxRight: String(s).length * 10,
    actualBoundingBoxAscent: 15, actualBoundingBoxDescent: 4 }; },
  fill() { fills.push(this.fillStyle); }, fillRect() { fills.push(this.fillStyle); } },
  { get(target, key) { return key in target ? target[key] : () => {}; } });
}
function setup(t, partsTokens = {}) {
  const document = globalThis.document;
  globalThis.document = { createElement() { const g = canvasContext(); return { getContext: () => g, g }; } };
  t.after(() => { if (document === undefined) delete globalThis.document; else globalThis.document = document; });
  const views = [], textures = [], extras = new Map(), removed = [], callbacks = new Set();
  const app = new EventEmitter(); app.root = new Entity();
  let supplierDisposals = 0;
  const menu = { app, hands: { targets: [] },
    context: { pxAt: () => 1, worldAt: (x, y, z) => new Vec3(x, y, z), cameraRotation: {},
      texture(canvas) { const texture = { canvas, destroyCount: 0, destroy() { this.destroyCount++; } }; textures.push(texture); return texture; } },
    theme: { parts: { tokens: partsTokens, create(context) {
      assert.equal(context.menu, menu); assert.equal(context.app, app);
      return { build(options) {
        const view = { options, plateSize: [options.w, options.h], states: [], destroyCount: 0,
          setTexture(texture) { this.texture = texture; }, update(state) { this.states.push(state); },
          setOverlay(value) { this.overlay = value; }, dispose() { this.destroyCount++; } };
        views.push(view); return view;
      }, dispose() { supplierDisposals++; } };
    } } },
    addTarget(id, entity, { onSelect }) {
      assert.ok(!extras.has(id));
      const state = { hover: false, live: true, arm: 0, blocked: false };
      extras.set(id, { state, entity, onSelect });
      this.hands.targets.push({ name: id, disabled: false });
      return state;
    },
    removeTarget(id) {
      const had = extras.delete(id);
      const index = this.hands.targets.findIndex((target) => target.name === id);
      if (index >= 0) this.hands.targets.splice(index, 1);
      if (had) removed.push(id);
      return had;
    },
    onDestroy(fn) { callbacks.add(fn); return () => callbacks.delete(fn); },
  };
  const kit = createKit(menu, { Entity, Vec3 });
  t.after(() => kit.dispose());
  return { menu, kit, views, textures, extras, removed, callbacks,
    supplierDisposals: () => supplierDisposals,
    tick(n = 6) { for (let i = 0; i < n; i++) app.emit('update', 0.1); } };
}
const part = { kind: 'pill', x: 800, y: 500, w: 320, h: 120, name: 'action', label: 'Back', corner: true };

for (const cameraRole of ['front', 'side']) for (const fromSetup of [false, true]) {
  test(`quiet ${cameraRole} stop text stays in front of its panel (${fromSetup ? 'reused setup target' : 'direct entry'})`, (t) => {
    const s = setup(t), calls = [];
    const panel = createWorkoutRecordingPanel({ kit: s.kit, onAction: (...args) => calls.push(args) });
    const find = (key) => [...s.kit.items].find((it) => it.key === key && !it.removing);
    const state = { pro: true, cameraOnly: true, cameraRole, cameraMode: `${cameraRole}-only`, state: 'ready' };
    panel.show({ ...state, cameraArmed: !fromSetup, cameraOnlyScreen: !fromSetup });
    const stop = find('recording-stop-camera');
    if (fromSetup) panel.update({ cameraArmed: true, cameraOnlyScreen: true });
    assert.equal(find('recording-stop-camera'), stop, 'polling/reuse retains the same native target');
    for (const [state, label] of [['ready', 'Stop camera'], ['recording', 'End camera recording']]) {
      panel.update({ state }); s.tick();
      const content = find('recording-content');
      assert.ok(stop.canvas.g.texts.some((row) => row.text === label), 'real kit drawing receives the visible caption');
      assert.ok(stop.base.z < content.base.z - 0.05,
        'stop texture must be in front of the overlapping depth-writing panel, not just later in draw order');
      assert.equal(stop.root.getPosition().z, stop.base.z);
      assert.equal(stop.w, 350); assert.equal(stop.h, 76);
    }
    s.extras.get(stop.id).onSelect();
    assert.deepEqual(calls, [['stop-camera', undefined]], 'native pointer target still stops only this camera');
    assert.equal([...s.kit.items].some((it) => !it.removing && it.key === 'recording-play'), false);
    panel.dispose();
  });
}

test('malformed supplier/view reports a clear shape error without falling back or leaking a root', (t) => {
  const s = setup(t), pc = { Entity, Vec3 };
  s.menu.theme.parts.create = 42;
  assert.throws(() => createKit(s.menu, pc), /parts.create must be a function/);
  s.menu.theme.parts.create = () => ({});
  assert.throws(() => createKit(s.menu, pc), /supplier must provide build\(\) and dispose\(\)/);
  const factoryFailure = new Error('factory failed');
  s.menu.theme.parts.create = () => { throw factoryFailure; };
  assert.throws(() => createKit(s.menu, pc), (error) => error === factoryFailure);
  let viewDisposals = 0;
  s.menu.theme.parts.create = () => ({ build: () => ({ plateSize: [100, 0], dispose() { viewDisposals++; } }), dispose() {} });
  const malformed = createKit(s.menu, pc);
  t.after(() => malformed.dispose());
  assert.throws(() => malformed.add(part), /view must provide positive plateSize/);
  assert.equal(s.menu.app.root.children.at(-1).destroyed, true);
  assert.equal(malformed.items.size, 0); assert.equal(viewDisposals, 1);
});

test('set binds current callback; inset updates registration, not draw state; kit IDs never collide', (t) => {
  const s = setup(t);
  let first = 0, second = 0;
  const it = s.kit.add({ ...part, inset: 18, onSelect: () => first++ });
  s.tick();
  assert.equal(s.menu.hands.targets[0].inset, 18);
  assert.equal(it.target.inset, undefined);
  s.extras.get(it.id).onSelect();
  it.set({ onSelect: () => second++, inset: 30, id: 'not-allowed', key: 'not-allowed' });
  assert.notEqual(it.id, 'not-allowed'); assert.equal(it.key, 'action');
  assert.equal(s.menu.hands.targets[0].inset, 30);
  s.extras.get(it.id).onSelect();
  assert.deepEqual([first, second], [1, 1]);
  it.set({ onSelect: null }); assert.equal(s.extras.size, 0);
  it.set({ onSelect: () => second++ }); assert.equal(s.extras.size, 1);
  const other = createKit(s.menu, { Entity, Vec3 });
  t.after(() => other.dispose());
  assert.notEqual(other.add({ ...part, onSelect() {} }).id, it.id);
});

test('raw smoothed hold and explicit finite progress reach supplier; resting guard survives', (t) => {
  const s = setup(t);
  const it = s.kit.add({ ...part, accent: true, onSelect() {} });
  it.target.hover = true;
  s.tick(1);
  assert.equal(it.target.blocked, true);
  assert.equal(s.views[0].states.at(-1).arm, 0); // no accent floor in core
  it.target.arm = 0.25; s.tick();
  assert.equal(s.views[0].states.at(-1).arm, 0.25);
  it.set({ progress: 0.72 }); s.tick(1);
  assert.equal(s.views[0].states.at(-1).arm, 0.72);
  it.set({ progress: NaN }); s.tick(1);
  assert.equal(s.views[0].states.at(-1).arm, 0.25);
});

test('redraw replaces textures; dispose removes targets, listeners, subscription and supplier once', (t) => {
  const s = setup(t);
  const it = s.kit.add({ ...part, onSelect() {} });
  const old = s.textures[0]; it.set({ label: 'Next' });
  assert.equal(old.destroyCount, 1);
  assert.equal(s.menu.app.listenerCount('update'), 1); assert.equal(s.callbacks.size, 1);
  s.kit.dispose(); s.kit.dispose();
  assert.equal(s.menu.app.listenerCount('update'), 0); assert.equal(s.callbacks.size, 0);
  assert.equal(s.extras.size, 0); assert.equal(s.menu.hands.targets.length, 0);
  assert.deepEqual(s.removed, [it.id]); assert.equal(it.root.destroyed, true);
  assert.equal(s.views[0].destroyCount, 1); assert.equal(s.supplierDisposals(), 1);
  assert.ok(s.textures.every((texture) => texture.destroyCount === 1));
  assert.throws(() => s.kit.add(part), /disposed/);
});

test('reveal timers are replaced/cancelled and cannot resurrect removed or disposed items', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = setup(t);
  const it = s.kit.add(part);
  s.kit.reveal([it], { delay: 1 });
  s.kit.reveal([it], { delay: 2 });
  t.mock.timers.tick(1000); assert.equal(it.want, 0);
  t.mock.timers.tick(1000); assert.equal(it.want, 1);
  s.kit.reveal([it], { delay: 1 }); s.kit.remove(it);
  t.mock.timers.tick(1000); assert.equal(it.want, 0);
  s.tick(); assert.equal(it.alive, false);
  const next = s.kit.add(part); s.kit.reveal([next], { delay: 1 });
  s.kit.dispose(); t.mock.timers.tick(1000);
  assert.equal(next.want, 0); assert.equal(next.alive, false);
});

test('premium opens only on completed selection and applies supplier overlay to four parts', (t) => {
  const s = setup(t);
  const it = s.kit.add({ ...part, locked: true, onSelect() { assert.fail('locked callback'); } });
  s.tick(); assert.equal(s.kit.items.size, 1);
  s.extras.get(it.id).onSelect();
  assert.equal(s.kit.items.size, 5);
  assert.ok(s.views.slice(1).every((view) => view.overlay === true));
  let upgraded;
  s.kit.onUpgrade = (source) => { upgraded = source; };
  s.tick();
  const upgrade = [...s.kit.items].find((item) => item.key === 'premium-upgrade');
  s.extras.get(upgrade.id).onSelect(); assert.equal(upgraded, it);
  s.tick(); assert.equal(s.kit.items.size, 1);
});

test('a premium modal keeps neighbouring-kit registrations muted across updates', (t) => {
  const s = setup(t);
  const other = createKit(s.menu, { Entity, Vec3 });
  t.after(() => other.dispose());
  const locked = s.kit.add({ ...part, locked: true, onSelect() {} });
  const neighbour = other.add({ ...part, onSelect() {} });
  s.tick(); s.extras.get(locked.id).onSelect(); s.tick();
  const registration = s.menu.hands.targets.find((target) => target.name === neighbour.id);
  assert.equal(registration.disabled, true);
  s.kit.hideTip(); assert.equal(registration.disabled, false);
});

test('menu destruction invokes kit teardown and failed redraw restores diagnostics', (t) => {
  const s = setup(t);
  const it = s.kit.add(part), texture = it.tex;
  assert.throws(() => it.redraw(() => { throw new Error('content failed'); }), /content failed/);
  assert.equal(s.kit.draw.TEXT_BOX.current, null);
  assert.equal(texture.destroyCount, 0);
  for (const fn of [...s.callbacks]) fn();
  assert.equal(s.kit.items.size, 0); assert.equal(s.callbacks.size, 0);
  assert.equal(s.supplierDisposals(), 1);
});

test('drawing tokens and overflow diagnostics are kit-owned, and corner content stays white', (t) => {
  const s = setup(t, { palette: { ink: '#123456', cloud: '#ffffff' } });
  const it = s.kit.add({ ...part, accent: true });
  assert.ok(it.canvas.g.fills.includes('#ffffff'));
  const a = createDrawing({ ...s.kit.tokens, palette: { ...s.kit.tokens.palette, ink: '#111111' } });
  const b = createDrawing({ ...s.kit.tokens, palette: { ...s.kit.tokens.palette, ink: '#222222' } });
  const g = canvasContext();
  a.TEXT_BOX.current = { name: 'a', w: 20, h: 20 };
  a.T(g, 'long label', 0, 16, { max: 20 });
  assert.equal(a.overflow.length, 1); assert.equal(b.overflow.length, 0);
  assert.notEqual(a.TEXT_BOX, b.TEXT_BOX);
  assert.equal(globalThis.__mlOverflow, undefined); assert.equal(globalThis.__mlTextBounds, undefined);
});
