// @ts-check
// Source-only core ownership/regressions. Not real-menu, GPU, browser or visual acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createKit } from '../src/menu/kit/index.js';
import { createDrawing } from '../src/menu/kit/drawing.js';
import { createHands, HOLD_MS } from '../src/menu/hands.js';

class Vec3 {
  constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); }
  copy(v) { Object.assign(this, v); return this; }
  set(x, y, z) { Object.assign(this, { x, y, z }); return this; }
}
// Same minimal AABB projection stub as menu-hands.test.js; input policy stays production-owned.
class BoundingBox {
  copy(b) { this.min = b.min; this.max = b.max; return this; }
  getMin() { return this.min; }
  getMax() { return this.max; }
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
  const fills = [];
  return new Proxy({ fills, measureText(s) { return { width: String(s).length * 10,
    actualBoundingBoxLeft: 0, actualBoundingBoxRight: String(s).length * 10,
    actualBoundingBoxAscent: 15, actualBoundingBoxDescent: 4 }; },
  fill() { fills.push(this.fillStyle); }, fillRect() { fills.push(this.fillStyle); } },
  { get(target, key) { return key in target ? target[key] : () => {}; } });
}
function setup(t, partsTokens = {}, beforeKit = () => {}) {
  const document = globalThis.document;
  globalThis.document = { createElement() { const g = canvasContext(); return { getContext: () => g, g }; } };
  t.after(() => { if (document === undefined) delete globalThis.document; else globalThis.document = document; });
  const views = [], textures = [], extras = new Map(), removed = [], callbacks = new Set();
  const app = new EventEmitter(); app.root = new Entity();
  let supplierDisposals = 0;
  const menu = { app, hands: { targets: [] },
    context: { time: 0, pxAt: () => 1, worldAt: (x, y, z) => new Vec3(x, y, z), cameraRotation: {},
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
  beforeKit(menu);
  const kit = createKit(menu, { Entity, Vec3 });
  t.after(() => kit.dispose());
  const frame = (elapsed, dt = elapsed) => { menu.context.time += elapsed; app.emit('update', dt); };
  return { menu, kit, views, textures, extras, removed, callbacks, frame,
    supplierDisposals: () => supplierDisposals,
    tick(n = 6) { for (let i = 0; i < n; i++) frame(0.1); } };
}
const part = { kind: 'pill', x: 800, y: 500, w: 320, h: 120, name: 'action', label: 'Back', corner: true };

// Reuse the core scene/supplier fixture, replacing only its fake input registration.
function nativeSetup(t) {
  let now = 0, state;
  t.mock.method(performance, 'now', () => now);
  const s = setup(t, {}, (menu) => {
    const app = menu.app, canvas = new EventTarget();
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0 });
    app.graphicsDevice = { canvas };
    const hands = createHands({ Vec3, BoundingBox }, app, null, { project: (p, out) => out.copy(p) });
    t.after(() => hands.destroy());
    hands.onState((value) => { state = value; });
    const source = readFileSync(new URL('../src/menu/runtime.js', import.meta.url), 'utf8');
    const declarations = source.slice(source.indexOf('  let busyUntil ='), source.indexOf('  function showAt('));
    const api = source.slice(source.indexOf('    addTarget(name, entity,'), source.indexOf('    /**\n     * Tears the menu down:'));
    const clockStart = source.indexOf('    const now = performance.now() / 1000;', source.indexOf('  app.on("update", () =>'));
    const clock = source.slice(clockStart, source.indexOf('    ctx.headPosition.copy', clockStart));
    const updateStart = source.indexOf('    for (const x of extras)');
    const update = source.slice(updateStart, source.indexOf('    theme.update(world.context, dt, true);', updateStart));
    assert.ok(api.includes('removeTarget(name)') && clock.includes('ctx.time +=') && update.includes('x.live = !moving'));
    // Owning add/removeTarget, animation clock and extra-target lifecycle, unmodified.
    // createHands registered first; this runtime listener is second; createKit is third.
    const context = vm.createContext({ app, ctx: menu.context, hands, objs: [], destroyed: false, changingTheme: false, lastClick: -1e9, performance });
    vm.runInContext(`${declarations}\nlet last = performance.now() / 1000;\nglobalThis.api = {${api}};\napp.on('update', () => { if (destroyed) return; ${clock}\nconst moving = busy();\n${update}\n});`, context);
    menu.hands = hands; menu.addTarget = context.api.addTarget; menu.removeTarget = context.api.removeTarget;
  });
  return { ...s, frame(ms) {
    now += ms; s.menu.app.emit('update', Math.min(0.1, ms / 1000));
    return { ms: now, arming: state?.arming?.startedAt ?? null, consumed: state?.consumed?.name ?? null };
  } };
}
test('Root returned disabled handle bridges the separate native target and ray picking', (t) => {
  const s = nativeSetup(t), selected = [];
  const entity = z => ({ enabled: true, findComponents: () => [{ enabled: true, entity: { enabled: true },
    meshInstances: [{ aabb: { min: new Vec3(30, 60, z), max: new Vec3(170, 140, z + 0.1) } }] }] });
  const front = s.menu.addTarget('disabled-front', entity(0.8), { onSelect: () => selected.push('front') });
  const behind = s.menu.addTarget('enabled-behind', entity(1.0), { onSelect: () => selected.push('behind') });
  const native = s.menu.hands.targets.find(target => target.name === 'disabled-front');
  assert.notEqual(front, native, 'runtime drawing handle is not the actual native registration');
  assert.equal(front.disabled, false);
  s.frame(3000); // Settle before fresh entry; preserve the existing resting-wrist guard.
  s.menu.hands.setRay({ x: 100, y: 100, pressed: true }, true); s.frame(1); s.frame(100);
  assert.equal(front.hover, true); assert.equal(front.arm, 0);
  assert.deepEqual(selected, ['front'], 'fresh trigger selected immediately');
  front.disabled = true;
  assert.equal(native.disabled, true); assert.equal(native.hovered, false);
  assert.equal(front.hover, false); assert.equal(front.arm, 0);
  s.frame(1);
  assert.equal(behind.hover, true, 'real picker ignores the disabled nearer plane');
  assert.equal(s.menu.hands.targetsOnScreen()['disabled-front'], undefined);
  s.frame(HOLD_MS);
  assert.deepEqual(selected, ['front'], 'held trigger cannot transfer to the revealed target');
  s.menu.hands.setRay({ x: 100, y: 100, pressed: false });
  s.menu.hands.setRay({ x: 100, y: 100, pressed: true }, true);
  assert.deepEqual(selected, ['front', 'behind']);
  front.disabled = false;
  assert.equal(native.disabled, false); assert.equal(front.disabled, false);
  s.frame(1); s.frame(HOLD_MS);
  assert.deepEqual(selected, ['front', 'behind'], 'reenabling under held trigger cannot select');
  s.menu.hands.setRay({ x: 100, y: 100, pressed: false });
  s.menu.hands.setRay({ x: 100, y: 100, pressed: true }, true);
  assert.deepEqual(selected, ['front', 'behind', 'front'], 're-enabled plane accepts a fresh press immediately');
  for (const value of [1, 0, 'false', '', null, {}]) {
    front.disabled = value;
    assert.equal(native.disabled, Boolean(value), 'setter coerces rather than copying arbitrary values');
    assert.equal(front.disabled, Boolean(value));
  }
  native.disabled = true;
  assert.equal(front.disabled, true, 'getter reads actual native state, not a detached wrapper flag');
});

test('a keyboard hit mesh wins over the larger Search filter behind it until disabled', (t) => {
  const s = nativeSetup(t), selected = [];
  const add = (name, radius, overlay) => s.menu.addTarget(name, {
    enabled: true, tags: new Set(overlay ? ['ray-overlay'] : []),
    findComponents: () => [{ enabled: true, entity: { enabled: true }, meshInstances: [{ visible: !overlay,
      aabb: { min: new Vec3(100 - radius, 100 - radius, 1), max: new Vec3(100 + radius, 100 + radius, 1.1) } }] }],
  }, { onSelect: () => selected.push(name) });
  add('filter', 70, false);
  const key = add('shift', 10, true);
  s.frame(3000);
  s.menu.hands.setRay({ x: 100, y: 100, pressed: true }, true);
  assert.deepEqual(selected, ['shift']);
  s.menu.hands.setRay({ x: 100, y: 100, pressed: false });
  key.disabled = true;
  s.menu.hands.setRay({ x: 100, y: 100, pressed: true }, true);
  assert.deepEqual(selected, ['shift', 'filter']);
});

test('fresh native trigger selects a resting revealed target without weakening disabled eligibility', (t) => {
  const s = nativeSetup(t), selected = [];
  const entity = { enabled: true, findComponents: () => [{ enabled: true, entity: { enabled: true },
    meshInstances: [{ aabb: { min: new Vec3(30, 60, 1), max: new Vec3(170, 140, 1.1) } }] }] };
  const target = s.menu.addTarget('fresh-resting-press', entity, { onSelect: input => selected.push(input) });
  s.menu.hands.setRay({ x: 100, y: 100, pressed: false }); s.frame(1); s.frame(3000);
  assert.equal(target.blocked, true, 'passive resting anti-dwell guard remains');
  s.menu.hands.setRay({ x: 100, y: 100, pressed: true }, true);
  assert.deepEqual(selected, ['ray'], 'genuine explicit press needs no physical leave or hold');
  assert.equal(target.arm, 0);
  s.menu.hands.setRay({ x: 100, y: 100, pressed: false }); target.disabled = true;
  s.menu.hands.setRay({ x: 100, y: 100, pressed: true }, true); target.disabled = false; s.frame(3000);
  assert.deepEqual(selected, ['ray'], 'disabled press cannot become deferred activation');
  s.menu.hands.setRay({ x: 100, y: 100, pressed: false });
  s.menu.hands.setRay({ x: 100, y: 100, pressed: true }, true);
  assert.deepEqual(selected, ['ray', 'ray']);
});

test('native eligibility loss releases hover ownership so disabled resting target can reenter after ray leaves', (t) => {
  const s = nativeSetup(t), selected = [];
  const entity = { enabled: true, findComponents: () => [{ enabled: true, entity: { enabled: true },
    meshInstances: [{ aabb: { min: new Vec3(30, 60, 1), max: new Vec3(170, 140, 1.1) } }] }] };
  const target = s.menu.addTarget('resting-muted', entity, { onSelect: input => selected.push(input) });
  s.menu.hands.setRay({ x: 100, y: 100, pressed: false }); s.frame(1); s.frame(3000);
  assert.equal(target.blocked, true, 'original resting-ray guard is intact before actual leave');
  target.disabled = true;
  s.menu.hands.setRay(null); s.frame(16);
  target.disabled = false;
  s.menu.hands.setRay({ x: 100, y: 100, pressed: true }, true); s.frame(16); s.frame(HOLD_MS);
  assert.deepEqual(selected, ['ray'], 'genuine off-target interval and eligible reentry must not retain stale blocked ownership');
  const native = s.menu.hands.targets.find(row => row.name === 'resting-muted');
  native.disabled = true; // SDK modal ownership also writes the registration directly.
  assert.equal(target.hover, false); assert.equal(target.arm, 0);
  s.menu.hands.setRay(null); s.frame(16); native.disabled = false;
  s.menu.hands.setRay({ x: 100, y: 100, pressed: true }, true); s.frame(16); s.frame(HOLD_MS);
  assert.deepEqual(selected, ['ray', 'ray']);
});

for (const cadence of [16, 1000]) {
  for (const resting of [true, false]) {
    test(`native initial reveal at ${cadence}ms: ${resting ? 'already-positioned wrists wait for leave/reenter' : 'fresh settled entry selects after 520ms'}`, (t) => {
      const s = nativeSetup(t), under = [{ x: 780, y: 500 }, { x: 820, y: 500 }];
      const away = [{ x: 2000, y: 2000 }, { x: 2040, y: 2000 }];
      s.menu.hands.setWrists(resting ? under : away); s.frame(0);
      let selected = 0;
      const it = s.kit.add({ ...part, onSelect() { selected++; } });
      // Same AABB projection stub as hands tests, following the REAL kit root's lift/enabled state.
      it.root.findComponents = () => {
        const p = it.root.getPosition();
        return [{ enabled: true, entity: it.root, meshInstances: [{ aabb: {
          min: new Vec3(p.x - part.w / 2, p.y - part.h / 2, 0.9),
          max: new Vec3(p.x + part.w / 2, p.y + part.h / 2, 1.1),
        } }] }];
      };
      const firstFrames = [];
      for (let i = 0; i < Math.ceil(3000 / cadence); i++) {
        const native = s.frame(cadence);
        if (i < 3) firstFrames.push({ ...native, show: it.show, hover: it.target.hover, live: it.target.live, blocked: it.target.blocked,
          rootEnabled: it.root.enabled, nativeHit: Boolean(s.menu.hands.targetsOnScreen()[it.id]), selected });
      }
      assert.equal(firstFrames[0].rootEnabled, true);
      assert.equal(firstFrames[0].live, true);
      assert.equal(firstFrames[0].nativeHit, false, 'kit publishes visibility/live after the first hands cache');
      if (cadence === 1000) assert.equal(firstFrames[0].show, 1, 'even full visual reveal can precede native geometry');
      assert.equal(firstFrames[1].nativeHit, true, 'the next actual hands update publishes this target geometry');
      assert.equal(it.show, 1);
      const beforeEntry = selected, wasBlocked = it.target.blocked;
      if (resting) { s.menu.hands.setWrists(away); s.frame(cadence); }
      s.menu.hands.setWrists(under); const entry = s.frame(cadence);
      assert.equal(entry.arming, entry.ms, 'real fresh native arm, not an old pending hold');
      s.frame(HOLD_MS - 1); assert.equal(selected, beforeEntry, 'cannot select at 519ms');
      const completed = s.frame(1);
      assert.equal(selected, beforeEntry + 1, 'genuine entry selects at the unchanged 520ms');
      assert.equal(completed.consumed, it.id);
      s.frame(1000); assert.equal(selected, beforeEntry + 1, 'resting after selection cannot repeat');
      t.diagnostic(JSON.stringify({ cadence, resting, firstFrames, beforeEntry, wasBlocked, entry, completed }));
      assert.equal(beforeEntry, 0, resting ? 'wrists present before reveal must leave before selecting' : 'settling off-target cannot select');
      assert.equal(wasBlocked, resting, 'resting policy is independent of reveal frame cadence');
    });
  }
}

for (const passive of ['tracked', 'pointer']) for (const deliberate of ['mouse', 'touch', 'ray']) {
test(`native locked control ignores ${passive} dwell; deliberate ${deliberate} still opens Premium and Upgrade works`, (t) => {
  const s = nativeSetup(t), hands = s.menu.hands, canvas = s.menu.app.graphicsDevice.canvas;
  const away = [{ x: 2000, y: 2000 }, { x: 2040, y: 2000 }];
  // Existing fixture AABB projection follows each real kit root, including modal controls.
  const project = (it) => {
    it.root.findComponents = () => {
      const p = it.root.getPosition(), h = it.h ?? it.w;
      return [{ enabled: true, entity: it.root, meshInstances: [{ aabb: {
        min: new Vec3(p.x - it.w / 2, p.y - h / 2, 0.9),
        max: new Vec3(p.x + it.w / 2, p.y + h / 2, 1.1),
      } }] }];
    };
    return it;
  };
  const click = (x, y, pointerType = 'mouse') => {
    const event = new Event('click'); Object.assign(event, { clientX: x, clientY: y, pointerType });
    canvas.dispatchEvent(event); // Production hands' registered canvas listener, never a callback substitute.
  };
  let selected = 0;
  hands.setWrists(away);
  const theme = project(s.kit.add({ kind: 'pill', name: 'theme-toggle', x: 800, y: 580, w: 400, h: 86,
    locked: true, onSelect() { assert.fail('locked Theme must not run its paid action'); } }));
  const issue = project(s.kit.add({ kind: 'pill', name: 'playlist-issue', x: 1100, y: 160, w: 220, h: 60,
    onSelect() { selected++; } }));
  const registration = (it) => hands.targets.find((target) => target.name === it.id);
  for (let i = 0; i < 3; i++) s.frame(1000);
  assert.equal(s.kit.items.size, 2);
  if (passive === 'tracked') hands.setWrists([{ x: 780, y: 580 }, { x: 820, y: 580 }]);
  else { hands.setWrists(null); hands.setPointer(theme.x, theme.y); }
  const armed = s.frame(16);
  assert.equal(armed.arming, passive === 'tracked' ? armed.ms : null, 'only tracked wrists arm dwell');
  assert.equal(theme.target.hover, true);
  // The observed49/50 ordering must no longer interrupt another valid native control.
  assert.deepEqual(hands.targetsOnScreen()[issue.id], { left: 990, top: 130, right: 1210, bottom: 190 });
  assert.equal(issue.target.live, true); assert.equal(issue.target.blocked, false);
  assert.equal(issue.show, 1); assert.equal(issue.want, 1);
  assert.equal(Boolean(registration(issue).disabled), false);
  s.frame(HOLD_MS - 1); assert.equal(s.kit.items.size, 2);
  assert.equal(s.frame(1).consumed, passive === 'tracked' ? theme.id : null);
  s.frame(1000); s.frame(1000);
  assert.equal(s.kit.items.size, 2, 'even a completed resting locked hold cannot open Premium');
  assert.equal(theme.flash, 0); assert.equal(Boolean(registration(issue).disabled), false);
  click(issue.x, issue.y); assert.equal(selected, 1, 'unrelated direct click remains available');
  // Unlocked camera dwell must remain functional, not globally suppressed while tracking.
  hands.setWrists(away); s.frame(16);
  hands.setWrists([{ x: 1080, y: 160 }, { x: 1120, y: 160 }]); s.frame(16); s.frame(HOLD_MS);
  assert.equal(selected, 2);
  hands.setWrists(away); s.frame(16);
  hands.setWrists([{ x: 780, y: 580 }, { x: 820, y: 580 }]); s.frame(16);
  assert.equal(hands.tracking, true);
  if (deliberate === 'ray') {
    hands.setRay({ x: theme.x, y: theme.y, pressed: false }); s.frame(1000);
    assert.equal(s.kit.items.size, 2, 'unpressed ray hover cannot open Premium');
    hands.setRay({ x: theme.x, y: theme.y, pressed: true }, true);
    assert.equal(s.kit.items.size, 6, 'genuine fresh ray opens Premium synchronously, with no hold');
  } else click(theme.x, theme.y, deliberate);
  const modal = [...s.kit.items].filter((it) => it.key.startsWith('premium-'));
  assert.deepEqual(modal.map((it) => it.key).sort(), ['premium-close', 'premium-dim', 'premium-tip', 'premium-upgrade']);
  assert.equal(registration(issue).disabled, true);
  for (const it of modal) project(it);
  // As in49, allow the next real hands update to rebuild its modal-filtered hit cache.
  s.frame(1000); s.frame(16);
  assert.equal(hands.targetsOnScreen()[issue.id], undefined);
  assert.equal(Boolean(issue.disabled), false, 'logical part flag does not override native modal muting');
  assert.equal(issue.target.live, true); assert.equal(issue.show, 1);
  const flashBeforeMutedClick = issue.flash;
  click(issue.x, issue.y);
  assert.equal(selected, 2, 'a valid earlier projection must not select through deliberately opened Premium');
  assert.equal(issue.flash, flashBeforeMutedClick, 'muted click cannot flash an earlier successful action again');
  const close = modal.find((it) => it.key === 'premium-close');
  assert.ok(hands.targetsOnScreen()[close.id]); assert.equal(close.target.live, true);
  click(close.x, close.y);
  assert.equal(registration(issue).disabled, false, 'native close restores the muted registration');
  hands.setWrists(away); // Natural tracked release, not global input suppression or a guard reset.
  if (deliberate === 'ray') {
    hands.setRay({ x: theme.x, y: theme.y, pressed: false }); s.frame(16); hands.setRay(null);
  }
  const released = s.frame(1000); s.frame(16);
  assert.equal(released.consumed, null); assert.equal(released.arming, null);
  assert.ok(modal.every((it) => !it.alive)); assert.equal(s.kit.items.size, 2);
  assert.deepEqual(hands.targetsOnScreen()[issue.id], { left: 990, top: 130, right: 1210, bottom: 190 });
  assert.equal(hands.tracking, true, 'camera wrist ownership remains active for the parallel direct click');
  click(issue.x, issue.y);
  assert.equal(selected, 3, 'restored direct click selects without any mouse-dwell prerequisite');
  assert.equal(issue.flash, 1);
  let upgraded;
  s.kit.onUpgrade = (source) => { upgraded = source; };
  click(theme.x, theme.y, deliberate === 'touch' ? 'touch' : 'mouse');
  const reopened = [...s.kit.items].filter((it) => it.key.startsWith('premium-'));
  for (const it of reopened) project(it);
  s.frame(1000); s.frame(16);
  const upgrade = reopened.find((it) => it.key === 'premium-upgrade');
  assert.ok(hands.targetsOnScreen()[upgrade.id]);
  click(upgrade.x, upgrade.y);
  assert.equal(upgraded, theme, 'existing Upgrade receives the originating locked part');
  assert.equal(registration(issue).disabled, false);
  s.frame(1000); s.frame(16); assert.equal(s.kit.items.size, 2);
});
}

test('kit reveal/hide follows normal animation time and not capped engine delta after a dropped frame', (t) => {
  const s = setup(t), it = s.kit.add({ ...part, onSelect() {} });
  s.frame(0.05); assert.ok(Math.abs(it.show - 0.1) < 1e-12);
  it.target.hover = true;
  s.frame(0.05); assert.equal(it.target.blocked, true);
  it.flash = 1;
  s.frame(1, 0.1); // Engine delta may already be capped; ctx.time retains real elapsed time.
  assert.equal(it.show, 1);
  assert.equal(it.flash, 0.75, 'feedback smoothing still uses bounded delta');
  assert.equal(it.target.blocked, true, 'full reveal never clears the resting-pointer gate');
  it.flash = 1; s.frame(1, 1); assert.equal(it.flash, 0.75, 'kit also caps an uncapped engine delta');
  s.kit.remove(it); s.frame(1, 0.1);
  assert.equal(it.alive, false); assert.equal(s.extras.has(it.id), false);
});
test('kit normal frames retain reveal duration and disabled/hidden selection guards', (t) => {
  let selected = 0;
  const s = setup(t), it = s.kit.add({ ...part, onSelect() { selected++; } });
  for (let i = 0; i < 4; i++) s.frame(0.1);
  assert.ok(Math.abs(it.show - 0.8) < 1e-12);
  s.extras.get(it.id).onSelect(); assert.equal(selected, 0, 'partial reveal remains ineligible');
  s.frame(0.1); assert.equal(it.show, 1);
  it.set({ disabled: true }); s.extras.get(it.id).onSelect(); assert.equal(selected, 0);
  it.set({ disabled: false, hidden: true }); s.extras.get(it.id).onSelect(); assert.equal(selected, 0);
  it.set({ hidden: false }); s.extras.get(it.id).onSelect(); assert.equal(selected, 1);
});
test('actual runtime frame deadlines catch up, while smoothing/physics and native guards stay bounded', () => {
  const source = readFileSync(new URL('../src/menu/runtime.js', import.meta.url), 'utf8');
  const timing = source.slice(source.indexOf('const BEAT ='), source.indexOf('/** Software rasterisers'));
  const loop = source.slice(source.indexOf('  let busyUntil ='), source.indexOf('  const rayTmp ='));
  assert.ok(timing && loop.includes('app.on("update"'));
  const app = new EventEmitter(), ctx = { time: 0, readyAt: 0, headPosition: new Vec3() }, steps = [];
  const base = { copy() {}, clone() { return this; }, lerp() {} };
  const hero = { role: 'hero', base, spots: { home: base, center: base }, root: {}, handle: {}, segs: [],
    show0: 0, visible: false, hover: true, live: false, arm: 0.8, hoverAmt: 0, armSm: 0, flashRaw: 1, dipT: 0 };
  const motion = { show: { duration: 0.5, ease: (k) => k }, hide: { duration: 0.32, ease: (k) => k },
    showDelay: 0, hideStagger: 0, showStagger: 0, glide: { delay: 0, duration: 0.5 }, swap: { out: 0.1, in: 0.1 } };
  const context = vm.createContext({ app, ctx, pc: {}, createThemeWorld: (_pc, context) => ({ context }), changingTheme: false, loadingTheme: false,
    stockUi: true, hero, objs: [hero], recs: [], bubbles: [],
    library: {}, more: {}, back: {}, play: {}, screen: { id: 'boot' }, destroyed: false,
    PL: [{ key: 'first', info: 'info' }], PLACE: {}, TEX: { heroHome: 'home', heroCue: 'cue' },
    theme: { motion, targets: { hero: { setContent() {}, update(_ctx, _o, dt) { steps.push(dt); } } },
      update(_ctx, dt) { steps.push(dt); } },
    cam: { getPosition: () => new Vec3() }, xr: null, hands: { tracking: false, setRay() {} },
    verbs: { active: true, wrists() {}, update(dt) { steps.push(dt); } },
    placeWrists(dt) { steps.push(dt); }, updateVrStrokes() {}, updateExitVr() {},
    clock: 0, performance: { now: () => context.clock },
  });
  // Execute the owning flow and COMPLETE update callback, not a copied clock/predicate.
  vm.runInContext(`${timing}\n${loop}\nglobalThis.flow = { goTo, busy, extras,
    beat: () => beatT, play: () => playT, setBeat: () => { beatT = 0; }, setPlay: () => { playT = 0; } };`, context);
  const flow = context.flow, extra = { hover: true, live: false, arm: 0.7, blocked: false };
  flow.extras.push(extra); flow.goTo({ id: 'home' });
  const frame = (ms) => { context.clock += ms; app.emit('update'); };
  frame(10);
  assert.equal(flow.busy(), true); assert.equal(extra.live, false); assert.equal(extra.arm, 0);
  frame(1000);
  assert.ok(Math.abs(ctx.time - 1.01) < 1e-12); assert.equal(hero.show, 1); assert.equal(hero.content, 'home');
  assert.equal(flow.busy(), false); assert.equal(extra.live, true); assert.equal(extra.blocked, true);
  assert.equal(hero.blocked, true); assert.ok(Math.abs(hero.flashRaw - 0.725) < 1e-12);
  assert.ok(steps.every((dt) => dt <= 0.1), 'all theme, wrist and verb physics deltas remain capped');
  flow.setBeat(); frame(1000);
  assert.equal(flow.beat(), -1); assert.equal(context.screen.id, 'preview', 'reward beat does not stretch across dropped frames');
  flow.setPlay(); frame(1700); assert.ok(Math.abs(flow.play() - 1.7) < 1e-12);
  frame(300); assert.equal(flow.play(), -1, 'Play feedback ends on elapsed animation time');
  assert.equal(hero.dipT, -1, 'dip feedback deadline also completes');
  flow.goTo({ id: 'hidden' }); frame(1000);
  assert.equal(hero.live, false); assert.equal(hero.handle.disabled, true, 'hidden native target remains ineligible');
});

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
  s.extras.get(it.id).onSelect('dwell'); assert.equal(s.kit.items.size, 1);
  s.extras.get(it.id).onSelect('click');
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
  s.tick(); s.extras.get(locked.id).onSelect('click'); s.tick();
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

test('approved crown gold is component paint, independent of theme sunlight and cue pills', (t) => {
  const s = setup(t);
  for (const sun of ['#FFD978', '#ABCDEF']) {
    const tokens = { ...s.kit.tokens, palette: { ...s.kit.tokens.palette, sun, ink: '#123456' } };
    const draw = createDrawing(tokens), crown = canvasContext(), badge = canvasContext(), cue = canvasContext();
    draw.crown(crown, 20, 20, 12);
    assert.deepEqual(crown.fills, ['#FFC93C']);
    assert.equal(crown.strokeStyle, '#123456', 'crown outline still uses this kit ink');
    draw.crownBadge(badge, 20, 20, 12);
    assert.deepEqual(badge.fills, ['#fff', '#FFC93C']);
    draw.sunPill(cue, 'Cue', 0, 0);
    assert.deepEqual(cue.fills, [sun], 'cue pill retains the supplied sunlight color');
    assert.equal(tokens.palette.sun, sun, 'crown must not mutate shared tokens');
  }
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

// Same actual-runtime VM seam as the frame-deadline test above. This is source-only,
// not a substitute for first-frame observations from the built integration page.
test('actual stock boot block builds/registers/warms only in standalone mode; host routes never revive stock', async () => {
  const source = readFileSync(new URL('../src/menu/runtime.js', import.meta.url), 'utf8');
  const start = source.lastIndexOf('  if (stockUi) {');
  const boot = source.slice(start, source.indexOf('  return {', start));
  const want = source.slice(source.indexOf('  function want(s)'), source.indexOf('  function goTo(next)'));
  assert.ok(boot.includes('hands.register') && boot.includes('await frames(2)'));
  for (const stockUi of [false, true]) {
    const built = [], registered = [], warmed = [], waited = [], routes = [];
    const context = vm.createContext({ stockUi, ctx: { time: 10 }, marks: [],
      PL: Array.from({ length: 4 }, (_, i) => ({ key: String(i), disc: i, bubbles: [0, 1, 2, 3] })), PLACE: {},
      TEX: { heroHome: 'home', library: 'library', more: 'more', back: 'back', play: 'play' },
      makeTarget: (name, role) => ({ name, role, hit: {} }), build: o => { built.push(o.name); return o; },
      hands: { register: name => { registered.push(name); return {}; } },
      theme: { warmUp: (_ctx, _scene, on) => warmed.push(on) }, setContent() {}, select() {},
      frames: async n => { waited.push(n); }, routes });
    await vm.runInContext(`(async () => {
      let hero, library, back, more, play, recs = [], bubbles = [], objs = [];
      ${want}
      function goTo(s) { routes.push([s.id, want(s).size]); }
      ${boot}
      return { count: objs.length, readyAt: ctx.readyAt,
        hidden: want({ id: 'hidden' }).size, preview: stockUi ? null : want({ id: 'preview', index: 0 }).size };
    })()`, context).then(result => {
      assert.equal(result.count, stockUi ? 12 : 0); assert.equal(result.readyAt, 10);
      assert.equal(result.hidden, 0); if (!stockUi) assert.equal(result.preview, 0);
    });
    assert.equal(built.length, stockUi ? 12 : 0); assert.deepEqual([...registered].sort(), [...built].sort());
    assert.deepEqual(warmed, stockUi ? [true, false] : []);
    assert.deepEqual(waited, stockUi ? [4, 2] : [2]);
    assert.equal(routes[0][0], 'home'); assert.equal(routes[0][1], stockUi ? 6 : 0);
  }
});
