// @ts-check
// Actual hands module/events/update; source regression, not browser/installed acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
// Minimal projection/bounds input; selection logic is the imported production module.
class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); }
  set(x, y, z) { Object.assign(this, { x, y, z }); return this; }
  copy(p) { return this.set(p.x, p.y, p.z); }
}
class BoundingBox {
  copy(bounds) { this.min = bounds.min; this.max = bounds.max; return this; }
  getMin() { return this.min; }
  getMax() { return this.max; }
}
const pc = { Vec3, BoundingBox };
import { createHands, HOLD_MS } from '../src/menu/hands.js';

function fixture(t) {
  let now = 0, selections = 0;
  const inputs = [];
  t.mock.method(performance, 'now', () => now);
  const canvas = new EventTarget();
  canvas.getBoundingClientRect = () => ({ left: 10, top: 20 });
  const app = new EventEmitter(); app.graphicsDevice = { canvas };
  const hands = createHands(pc, app, null, { project: (p, out) => out.copy(p) });
  const bounds = { min: new Vec3(30, 60, 0.9), max: new Vec3(170, 140, 1.1) };
  hands.register('between-pause', { findComponents: () => [{ enabled: true, entity: { enabled: true }, meshInstances: [{ aabb: bounds }] }] }, { onSelect: (input) => { selections++; inputs.push(input); } });
  const event = (type, x = 100, y = 100, pointerType = 'mouse') => {
    const e = new Event(type); Object.assign(e, { clientX: x + 10, clientY: y + 20, pointerType }); canvas.dispatchEvent(e);
  };
  const frame = (ms) => { now = ms; app.emit('update'); };
  t.after(() => hands.destroy());
  return { hands, event, frame, inputs, count: () => selections };
}

test('selection origin distinguishes passive pointer/camera dwell from mouse/touch click and pressed ray', (t) => {
  const f = fixture(t);
  f.event('pointermove'); f.frame(0); f.frame(HOLD_MS);
  f.event('click'); f.event('click', 100, 100, 'touch');
  f.hands.setWrists([{ x: 400, y: 400 }, { x: 440, y: 400 }]); f.frame(2 * HOLD_MS);
  f.hands.setWrists([{ x: 80, y: 100 }, { x: 120, y: 100 }]);
  f.frame(3 * HOLD_MS); f.frame(4 * HOLD_MS);
  f.hands.setRay({ x: 100, y: 100, pressed: false }); f.frame(5 * HOLD_MS);
  assert.deepEqual(f.inputs, ['dwell', 'click', 'click', 'dwell']);
  f.hands.setRay({ x: 100, y: 100, pressed: true }); f.frame(6 * HOLD_MS); f.frame(7 * HOLD_MS);
  assert.deepEqual(f.inputs, ['dwell', 'click', 'click', 'dwell', 'ray']);
});

test('direct click consumes the pending pointer hold without suppressing a second explicit click', (t) => {
  const f = fixture(t);
  f.event('pointermove'); f.frame(0); f.frame(100);
  f.event('click'); assert.equal(f.count(), 1);
  f.frame(HOLD_MS + 100); f.frame(3 * HOLD_MS);
  assert.equal(f.count(), 1, 'stationary emulated wrists must not toggle the same target after the click');
  f.event('click'); assert.equal(f.count(), 2, 'another deliberate click still selects immediately');
  f.frame(4 * HOLD_MS); assert.equal(f.count(), 2);
  f.event('pointermove', 400, 400); f.frame(5 * HOLD_MS);
  f.event('pointermove'); f.frame(6 * HOLD_MS); f.frame(7 * HOLD_MS + 1);
  assert.equal(f.count(), 3, 'leaving then returning still permits a genuine pointer hold');
});

test('tracked two-wrist hold remains once until release and direct clicks remain parallel', (t) => {
  const f = fixture(t);
  f.hands.setWrists([{ x: 80, y: 100 }, { x: 120, y: 100 }]);
  f.frame(0); f.frame(HOLD_MS); f.frame(3 * HOLD_MS); assert.equal(f.count(), 1);
  f.event('click'); assert.equal(f.count(), 2);
  f.frame(4 * HOLD_MS); assert.equal(f.count(), 2);
  f.hands.setWrists([{ x: 400, y: 400 }, { x: 440, y: 400 }]); f.frame(5 * HOLD_MS);
  f.hands.setWrists([{ x: 80, y: 100 }, { x: 120, y: 100 }]);
  f.frame(6 * HOLD_MS); f.frame(7 * HOLD_MS); assert.equal(f.count(), 3);
});

for (const [release, point] of [['same target', { x: 100, y: 100 }], ['off target', { x: 400, y: 400 }]]) {
  test(`direct click then unpressed ray on ${release} permits a full genuine trigger hold`, (t) => {
    const f = fixture(t);
    f.event('pointermove'); f.frame(0); f.frame(100); f.event('click');
    assert.equal(f.count(), 1);
    f.hands.setRay({ ...point, pressed: false }); f.frame(200); f.frame(2 * HOLD_MS);
    assert.equal(f.count(), 1, 'unpressed ray cannot select even with a resting mouse pointer');
    f.hands.setRay({ x: 100, y: 100, pressed: true }); f.frame(3 * HOLD_MS);
    f.frame(4 * HOLD_MS - 1); assert.equal(f.count(), 1, 'trigger requires its own full hold');
    f.frame(4 * HOLD_MS); assert.equal(f.count(), 2, 'observed release clears the prior direct-click latch');
    f.frame(6 * HOLD_MS); assert.equal(f.count(), 2, 'remaining pressed cannot repeat');
    f.hands.setRay({ x: 100, y: 100, pressed: false }); f.frame(7 * HOLD_MS);
    f.hands.setRay({ x: 100, y: 100, pressed: true }); f.frame(8 * HOLD_MS); f.frame(9 * HOLD_MS);
    assert.equal(f.count(), 3, 'another genuine release/press permits the next selection');
  });
}

test('pointer hover then ray leave cancels pointer arming before a fresh trigger hold', (t) => {
  const f = fixture(t);
  f.event('pointermove'); f.frame(0); f.frame(100);
  f.hands.setRay({ x: 400, y: 400, pressed: false }); f.frame(200);
  f.frame(2 * HOLD_MS); assert.equal(f.count(), 0);
  f.hands.setRay({ x: 100, y: 100, pressed: false }); f.frame(3 * HOLD_MS);
  f.hands.setRay({ x: 100, y: 100, pressed: true }); f.frame(4 * HOLD_MS);
  f.frame(5 * HOLD_MS - 1); assert.equal(f.count(), 0, 'old pointer arming cannot shorten the ray hold');
  f.frame(5 * HOLD_MS); f.frame(7 * HOLD_MS); assert.equal(f.count(), 1);
  // Leaving the target also releases consumption, without a fabricated trigger edge.
  f.hands.setRay({ x: 400, y: 400, pressed: true }); f.frame(8 * HOLD_MS);
  f.hands.setRay({ x: 100, y: 100, pressed: true }); f.frame(9 * HOLD_MS); f.frame(10 * HOLD_MS);
  assert.equal(f.count(), 2);
});

test('ray hold remains once until trigger release and can arm again', (t) => {
  const f = fixture(t);
  f.hands.setRay({ x: 100, y: 100, pressed: true }); f.frame(0); f.frame(HOLD_MS);
  f.frame(3 * HOLD_MS); assert.equal(f.count(), 1);
  f.hands.setRay({ x: 100, y: 100, pressed: false }); f.frame(4 * HOLD_MS);
  f.hands.setRay({ x: 100, y: 100, pressed: true }); f.frame(5 * HOLD_MS); f.frame(6 * HOLD_MS);
  assert.equal(f.count(), 2);
});
