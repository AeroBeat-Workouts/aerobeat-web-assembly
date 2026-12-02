// @ts-check
// Source-only input/camera regressions. These stubs do not claim browser or XR acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mountPreviewLook } from '../src/menu/preview-look.js';
import { createVerbs } from '../src/menu/verbs.js';

class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); }
  set(x, y, z) { Object.assign(this, { x, y, z }); return this; }
  copy(v) { return this.set(v.x, v.y, v.z); }
  clone() { return new Vec3(this.x, this.y, this.z); }
  sub(v) { return this.set(this.x - v.x, this.y - v.y, this.z - v.z); }
  sub2(a, b) { return this.copy(a).sub(b); }
  add(v) { return this.set(this.x + v.x, this.y + v.y, this.z + v.z); }
  mulScalar(k) { return this.set(this.x * k, this.y * k, this.z * k); }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  lengthSq() { return this.dot(this); }
  length() { return Math.sqrt(this.lengthSq()); }
  normalize() { return this.mulScalar(1 / (this.length() || 1)); }
  cross(a, b) { return this.set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
}

// Model capture before bubble listeners, including stopImmediatePropagation. This catches
// regressions where runtime's simulated-wrist handler would run before look's move handler.
class Events {
  listeners = [];
  addEventListener(type, fn, options = false) {
    this.listeners.push({ type, fn, capture: typeof options === 'boolean' ? options : !!options.capture });
  }
  removeEventListener(type, fn, options = false) {
    const capture = typeof options === 'boolean' ? options : !!options.capture;
    this.listeners = this.listeners.filter(l => l.type !== type || l.fn !== fn || l.capture !== capture);
  }
  emit(type, props = {}) {
    const e = {
      type, pointerType: 'mouse', pointerId: 1, isPrimary: true, button: 2,
      clientX: 110, clientY: 220, defaultPrevented: false, stopped: false,
      preventDefault() { this.defaultPrevented = true; },
      stopImmediatePropagation() { this.stopped = true; },
      ...props,
    };
    for (const capture of [true, false]) {
      for (const l of [...this.listeners]) {
        if (l.type === type && l.capture === capture && !e.stopped) l.fn(e);
      }
    }
    return e;
  }
}

function setup(t, options) {
  const previousWindow = globalThis.window;
  const win = new Events();
  globalThis.window = win;
  const canvas = new Events();
  canvas.ownerDocument = { defaultView: win };
  canvas.clientHeight = 500;
  canvas.style = { touchAction: 'pan-y' };
  canvas.getBoundingClientRect = () => ({ left: 10, top: 20, width: 800, height: 500 });
  const captured = new Set();
  canvas.setPointerCapture = id => captured.add(id);
  canvas.hasPointerCapture = id => captured.has(id);
  canvas.releasePointerCapture = id => captured.delete(id);
  const writes = [], pointers = [], rayPoints = [], changes = new Set();
  const design = new Vec3(-8, 12, 3);
  const camera = {
    getLocalEulerAngles: () => design.clone(),
    getPosition: () => new Vec3(0, 1.6, 0),
    setLocalEulerAngles: (...args) => writes.push(args),
    camera: {
      fov: 50,
      screenToWorld(x, y, depth, out = new Vec3()) {
        rayPoints.push([x, y]);
        return out.set(0, 1.6, -depth);
      },
    },
  };
  const menu = {
    app: { graphicsDevice: { canvas } },
    context: { pc: { Vec3 }, camera },
    screen: { id: 'home' },
    hands: { targetsOnScreen: () => ({}), setPointer: p => pointers.push(p) },
    verbs: { nearestOnRay: () => null },
    xr: { active: false, onChange(fn) { changes.add(fn); return () => changes.delete(fn); } },
  };
  const look = mountPreviewLook(menu, options);
  t.after(() => { look.dispose(); globalThis.window = previousWindow; });
  const down = props => canvas.emit('pointerdown', props);
  const move = props => canvas.emit('pointermove', { clientX: 210, clientY: 270, ...props });
  const up = props => win.emit('pointerup', props);
  const xr = active => { menu.xr.active = active; for (const fn of changes) fn(); };
  return { menu, look, canvas, win, writes, pointers, rayPoints, captured, changes, down, move, up, xr };
}

function near(actual, expected) { assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`); }

test('default right drag uses fov/clientHeight and preserves design rotation offsets', t => {
  const s = setup(t);
  s.down(); s.move();
  near(s.look.yaw, 10); near(s.look.pitch, 5);
  assert.equal(s.look.looking, true);
  assert.deepEqual(s.writes.at(-1), [-3, 22, 3]);
  assert.deepEqual(s.rayPoints[0], [100, 200], 'hit ray uses canvas CSS coordinates');
  s.up();
});

test('six-pixel threshold leaves taps intact and begins look at exactly six pixels', t => {
  const s = setup(t);
  s.down();
  const small = s.move({ clientX: 113, clientY: 224 }); // five pixels
  assert.equal(s.writes.length, 0);
  assert.equal(small.defaultPrevented, false);
  const threshold = s.move({ clientX: 116, clientY: 220 });
  near(s.look.yaw, 0.6);
  assert.equal(threshold.defaultPrevented, true);
});

test('ordinary left mouse drag is unchanged unless leftButton is explicitly enabled', t => {
  const s = setup(t);
  s.down({ button: 0 }); s.move({ button: 0 });
  assert.equal(s.writes.length, 0);
  assert.equal(s.canvas.emit('click', { button: 0 }).defaultPrevented, false);
});

test('leftButton option accepts left mouse scenery drag', t => {
  const s = setup(t, { leftButton: true });
  s.down({ button: 0 }); s.move({ button: 0 });
  near(s.look.yaw, 10);
});

test('primary touch can look; secondary touches cannot start or steer its gesture', t => {
  const s = setup(t);
  s.down({ pointerType: 'touch', button: 0, isPrimary: false });
  s.move({ pointerType: 'touch', button: 0 });
  assert.equal(s.writes.length, 0);
  s.down({ pointerType: 'touch', button: 0 });
  s.move({ pointerType: 'touch', pointerId: 2 });
  assert.equal(s.writes.length, 0);
  s.move({ pointerType: 'touch', button: 0 });
  near(s.look.yaw, 10);
});

test('yaw is unrestricted and pitch clamps to sixty degrees in both directions', t => {
  const s = setup(t);
  s.down(); s.move({ clientX: 5110, clientY: 2220 });
  near(s.look.yaw, 500); near(s.look.pitch, 60);
  s.move({ clientX: -4890, clientY: -1780 });
  near(s.look.yaw, -500); near(s.look.pitch, -60);
});

test('menu targets take precedence without consuming their gesture or context menu', t => {
  const s = setup(t);
  s.menu.hands.targetsOnScreen = () => ({ hero: { left: 90, right: 110, top: 190, bottom: 210 } });
  s.down();
  assert.equal(s.move().defaultPrevented, false);
  assert.equal(s.writes.length, 0);
  assert.equal(s.canvas.emit('contextmenu').defaultPrevented, false);
});

for (const kind of ['pop', 'spin', 'draw']) {
  test(`actual ${kind} ray hit takes precedence over look, including right-button context menu`, t => {
    const s = setup(t);
    const verbs = createVerbs({ pc: { Vec3 } });
    const entity = { enabled: true, getPosition: () => new Vec3(0, 1.6, -3) };
    if (kind === 'pop') verbs.addPoppable(entity, { radius: 0.5, onPop() {} });
    if (kind === 'spin') verbs.addSpinnable(entity, { radius: 0.5 });
    if (kind === 'draw') verbs.addDrawSurface(entity, { plane: { normal: [0, 0, 1] }, extent: [4, 4], onStroke() {} });
    s.menu.verbs = verbs;
    assert.ok(Number.isFinite(verbs.nearestOnRay(new Vec3(0, 1.6, 0), new Vec3(0, 0, -1))));
    s.down();
    assert.equal(s.move().defaultPrevented, false);
    assert.equal(s.writes.length, 0);
    assert.equal(s.canvas.emit('contextmenu').defaultPrevented, false);
  });
}

test('Infinity open-sky hit still permits look', t => {
  const s = setup(t);
  const verbs = createVerbs({ pc: { Vec3 } });
  verbs.addSkyLaunch({ minElevationDeg: 0, onLaunch() {} });
  s.menu.verbs = verbs;
  assert.equal(verbs.nearestOnRay(new Vec3(0, 1.6, 0), new Vec3(0, 0, -1)), Infinity);
  s.down(); s.move(); near(s.look.yaw, 10);
});

test('touch drawing reaches the registered surface unchanged while look remains idle', t => {
  const s = setup(t), phases = [];
  const verbs = createVerbs({ pc: { Vec3 } });
  const entity = { enabled: true, getPosition: () => new Vec3(0, 1.6, -3) };
  verbs.addDrawSurface(entity, { plane: { normal: [0, 0, 1] }, extent: [4, 4], onStroke: e => phases.push(e.phase) });
  s.menu.verbs = verbs;
  const pointer = { x: 100, y: 200, o: new Vec3(0, 1.6, 0), d: new Vec3(0, 0, -1), onTarget: false, inBand: false };
  s.canvas.addEventListener('pointerdown', e => verbs.press(e.pointerId, pointer));
  s.canvas.addEventListener('pointermove', e => verbs.move(e.pointerId, pointer));
  s.win.addEventListener('pointerup', e => verbs.release(e.pointerId));
  s.down({ pointerType: 'touch', button: 0 });
  assert.equal(s.move({ pointerType: 'touch', button: 0 }).defaultPrevented, false);
  s.up({ pointerType: 'touch', button: 0 });
  assert.deepEqual(phases, ['start', 'move', 'end']);
  assert.equal(s.look.looking, false);
  assert.equal(s.writes.length, 0);
});

test('right sky drag suppresses launch and context menu; a fresh ordinary sky click still launches', t => {
  const s = setup(t);
  let launches = 0;
  const verbs = createVerbs({ pc: { Vec3 } });
  verbs.addSkyLaunch({ minElevationDeg: 0, onLaunch: () => launches++ });
  s.menu.verbs = verbs;
  const pointer = { x: 100, y: 200, o: new Vec3(0, 1.6, 0), d: new Vec3(0, 0, -1), onTarget: false, inBand: false };
  s.canvas.addEventListener('click', () => verbs.click(pointer));
  s.down(); s.move(); s.up();
  assert.equal(s.canvas.emit('contextmenu').defaultPrevented, true);
  assert.equal(s.canvas.emit('click').defaultPrevented, true);
  assert.equal(launches, 0);
  s.down({ button: 0 }); s.up({ button: 0 });
  assert.equal(s.canvas.emit('click', { button: 0 }).defaultPrevented, false);
  assert.equal(launches, 1);
});

test('look move capture blocks simulated wrists, clears pointer, and suppresses following click', t => {
  const s = setup(t);
  let wristMoves = 0, clicks = 0;
  s.canvas.addEventListener('pointermove', () => wristMoves++);
  s.canvas.addEventListener('click', () => clicks++);
  s.down();
  const e = s.move();
  assert.equal(e.defaultPrevented, true);
  assert.equal(wristMoves, 0);
  assert.equal(s.pointers.at(-1), null);
  s.up();
  assert.equal(s.canvas.emit('click').defaultPrevented, true);
  assert.equal(clicks, 0);
  assert.equal(s.canvas.emit('click').defaultPrevented, false, 'suppression is consumed once');
});

test('fresh pointerdown clears stale look-click suppression, even when it lands on a target', t => {
  const s = setup(t);
  s.down({ pointerType: 'touch', button: 0 }); s.move({ pointerType: 'touch' }); s.up();
  s.menu.hands.targetsOnScreen = () => ({ hero: { left: 90, right: 110, top: 190, bottom: 210 } });
  s.down({ button: 0 });
  assert.equal(s.canvas.emit('click', { button: 0 }).defaultPrevented, false);
});

test('context menu is suppressed only for an accepted right scenery press, even without movement', t => {
  const s = setup(t);
  assert.equal(s.canvas.emit('contextmenu').defaultPrevented, false);
  s.down();
  assert.equal(s.canvas.emit('contextmenu').defaultPrevented, true, 'browser may open context menu on down');
  s.up();
  assert.equal(s.canvas.emit('contextmenu').defaultPrevented, true);
  s.down({ button: 0 });
  assert.equal(s.canvas.emit('contextmenu').defaultPrevented, false);
});

test('XR change cancels look and zeroes offsets without writing the XR camera', t => {
  const s = setup(t);
  s.down(); s.move();
  const count = s.writes.length;
  s.xr(true);
  assert.equal(s.look.yaw, 0); assert.equal(s.look.pitch, 0); assert.equal(s.look.looking, false);
  s.move(); s.look.reset();
  assert.equal(s.writes.length, count);
  assert.equal(s.captured.size, 0);
  s.xr(false); s.move();
  assert.equal(s.writes.length, count, 'old gesture must not resume after XR');
  s.down(); s.move(); near(s.look.yaw, 10);
});

test('hidden menu ignores look and cancels an in-progress gesture', t => {
  const s = setup(t);
  s.menu.screen.id = 'hidden'; s.down(); s.move();
  assert.equal(s.writes.length, 0);
  s.menu.screen.id = 'home'; s.down(); s.move();
  const count = s.writes.length;
  s.menu.screen.id = 'hidden'; s.move();
  s.menu.screen.id = 'home'; s.move();
  assert.equal(s.writes.length, count);
});

test('pointercancel releases capture and stops the old gesture', t => {
  const s = setup(t);
  s.down(); s.move();
  assert.equal(s.captured.has(1), true);
  const count = s.writes.length;
  s.win.emit('pointercancel');
  assert.equal(s.captured.size, 0);
  s.move(); assert.equal(s.writes.length, count);
});

test('reset restores the design view in flat mode', t => {
  const s = setup(t);
  s.down(); s.move(); s.up(); s.look.reset();
  assert.equal(s.look.yaw, 0); assert.equal(s.look.pitch, 0); assert.equal(s.look.looking, false);
  assert.deepEqual(s.writes.at(-1), [-8, 12, 3]);
});

test('double-click resets only flat empty scenery, not targets or finite verbs', t => {
  const s = setup(t);
  s.down(); s.move(); s.up();
  s.menu.hands.targetsOnScreen = () => ({ hero: { left: 90, right: 110, top: 190, bottom: 210 } });
  s.canvas.emit('dblclick');
  assert.equal(s.look.yaw, 10, 'target double-click stays with the target');
  s.menu.hands.targetsOnScreen = () => ({});
  for (const distance of [0.5, 3, 10]) {
    s.menu.verbs.nearestOnRay = () => distance;
    s.canvas.emit('dblclick');
    assert.equal(s.look.yaw, 10, 'finite toy/draw hits do not reset');
  }
  s.menu.verbs.nearestOnRay = () => Infinity;
  s.menu.screen.id = 'hidden';
  const count = s.writes.length;
  s.canvas.emit('dblclick');
  assert.equal(s.writes.length, count);
  s.menu.screen.id = 'home';
  s.canvas.emit('dblclick');
  assert.equal(s.look.looking, false);
  assert.deepEqual(s.writes.at(-1), [-8, 12, 3]);
  s.down(); s.move(); s.up();
  s.menu.verbs.nearestOnRay = () => null;
  s.canvas.emit('dblclick');
  assert.equal(s.look.looking, false, 'no verb hit also counts as empty scenery');
  s.xr(true);
  const xrCount = s.writes.length;
  s.canvas.emit('dblclick');
  assert.equal(s.writes.length, xrCount, 'never writes a tracked XR camera');
  s.xr(false); s.look.dispose();
  const disposedCount = s.writes.length;
  s.canvas.emit('dblclick');
  assert.equal(s.writes.length, disposedCount, 'listener removed on disposal');
});

test('dispose restores touchAction, removes only owned listeners/subscription, and releases capture', t => {
  const s = setup(t);
  let unrelated = 0;
  s.canvas.addEventListener('pointermove', () => unrelated++);
  assert.equal(s.canvas.style.touchAction, 'none');
  s.down(); s.move();
  s.look.dispose();
  assert.equal(s.canvas.style.touchAction, 'pan-y');
  assert.equal(s.captured.size, 0);
  assert.equal(s.changes.size, 0);
  assert.equal(s.win.listeners.length, 0);
  assert.equal(s.canvas.listeners.length, 1);
  const count = s.writes.length;
  s.down(); s.move(); s.up();
  assert.equal(unrelated, 1);
  assert.equal(s.writes.length, count);
});

test('reset and dispose while hidden never write the camera', t => {
  const s = setup(t);
  s.down(); s.move();
  s.menu.screen.id = 'hidden';
  const count = s.writes.length;
  s.look.reset();
  assert.equal(s.look.yaw, 0); assert.equal(s.look.pitch, 0);
  assert.equal(s.captured.size, 0);
  assert.equal(s.writes.length, count);
  s.look.dispose();
  assert.equal(s.writes.length, count);
});

test('dispose while XR is active never writes the camera', t => {
  const s = setup(t);
  s.down(); s.move(); s.xr(true);
  const count = s.writes.length;
  s.look.dispose();
  assert.equal(s.writes.length, count);
});
