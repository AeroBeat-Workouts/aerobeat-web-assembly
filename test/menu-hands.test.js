// @ts-check
// Actual hands module/events/update; source regression, not browser/installed acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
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
import { createHands, HOLD_MS, ONE_HAND_HOLD_MS, WEBCAM_CONTROL_MODES, SWIPE_POINT_MS } from '../src/menu/hands.js';

function fixture(t, onSelect) {
  let now = 0, selections = 0;
  const inputs = [], arms = [];
  // A true second setRay argument models the existing native selectstart event;
  // unmarked setRay calls are XR frame polls and must never activate.
  t.mock.method(performance, 'now', () => now);
  const canvas = new EventTarget();
  canvas.getBoundingClientRect = () => ({ left: 10, top: 20, width: 800, height: 600 });
  const app = new EventEmitter(); app.graphicsDevice = { canvas };
  const hands = createHands(pc, app, null, { project: (p, out) => out.copy(p) });
  const bounds = { min: new Vec3(30, 60, 0.9), max: new Vec3(170, 140, 1.1) };
  hands.register('between-pause', { findComponents: () => [{ enabled: true, entity: { enabled: true }, meshInstances: [{ aabb: bounds }] }] }, { onArm: (progress) => arms.push(progress), onSelect: onSelect ?? ((input) => { selections++; inputs.push(input); }) });
  const event = (type, x = 100, y = 100, pointerType = 'mouse') => {
    const e = new Event(type); Object.assign(e, { clientX: x + 10, clientY: y + 20, pointerType }); canvas.dispatchEvent(e);
  };
  const frame = (ms) => { now = ms; app.emit('update'); };
  t.after(() => hands.destroy());
  const wrist = (ms, y = 90, hand = 0, x = 100, timestampMs = undefined) => {
    now = ms;
    const wrists = [null, null]; wrists[hand] = { x, y };
    hands.setWrists(wrists, timestampMs); frame(ms);
  };
  return { hands, event, frame, wrist, inputs, arms, canvas, count: () => selections };
}

test('Demo menu Close does not dwell-select the restored Home card before footer input', t => {
  const f = fixture(t);
  const card = f.hands.targets[0];
  const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const open = vm.runInNewContext(`(${source.slice(source.indexOf('function openDemoMenu('), source.indexOf('function requestRecalibration('))})`, {
    menu: { hands: f.hands }, round5Host: { active: true }, state: { mode: 'menu' },
    modalPopup(_, options) {
      card.disabled = true;
      const close = f.hands.register('close', card.entity, { onSelect() {
        close.disabled = true;
        card.disabled = false;
        options.onSelect('close');
      } });
    },
  });
  open(new Event('click'));
  f.event('pointermove'); f.frame(0); f.event('click');
  assert.equal(card.disabled, false);
  f.frame(16); f.frame(600);
  assert.deepEqual(f.inputs, []);
  f.event('pointermove', 105); f.frame(620); f.frame(620 + HOLD_MS);
  assert.deepEqual(f.inputs, [], 'moving over the restored card cannot select it');
  f.event('click'); assert.deepEqual(f.inputs, ['click']);
});

test('pre-shell hover highlights without arming; only tracked wrists can dwell-select', (t) => {
  const f = fixture(t);
  const states = [];
  f.hands.onState(({ hover, arming }) => states.push({ target: hover[0], arming }));
  f.event('pointermove'); f.frame(0); f.frame(HOLD_MS); f.frame(ONE_HAND_HOLD_MS);
  assert.equal(states.at(-1).target, f.hands.targets[0]);
  assert.ok(states.every(s => s.arming === null));
  assert.deepEqual(f.inputs, []);
  f.event('click'); f.event('click', 100, 100, 'touch');
  f.hands.setWrists([{ x: 400, y: 400 }, { x: 440, y: 400 }]); f.frame(2 * HOLD_MS);
  f.hands.setWrists([{ x: 80, y: 100 }, { x: 120, y: 100 }]);
  f.frame(3 * HOLD_MS); f.frame(4 * HOLD_MS);
  f.hands.setRay({ x: 100, y: 100, pressed: false }); f.frame(5 * HOLD_MS);
  assert.deepEqual(f.inputs, ['click', 'click', 'dwell']);
  f.hands.setRay({ x: 100, y: 100, pressed: true }, true); f.frame(6 * HOLD_MS); f.frame(7 * HOLD_MS);
  assert.deepEqual(f.inputs, ['click', 'click', 'dwell', 'ray']);
});

test('pointer help remains available during tracking without taking wrist ownership', t => {
  const f = fixture(t);
  f.event('pointermove'); f.frame(0);
  assert.equal(f.hands.pointerTargetName, 'between-pause');
  f.hands.setWrists([null, null]); f.frame(1);
  assert.equal(f.hands.pointerTargetName, 'between-pause');
  f.wrist(20, 400, 0, 400); f.frame(2 * HOLD_MS);
  assert.equal(f.hands.pointerTargetName, 'between-pause');
  assert.equal(f.hands.targets[0].hovered, false);
  assert.deepEqual(f.inputs, []);
  f.event('click'); f.event('pointerleave');
  assert.deepEqual(f.inputs, ['click']);
  assert.equal(f.hands.pointerTargetName, null);
});

test('phone Pause arrow tap cannot select the larger Exit control below it', t => {
  const f = fixture(t), selected = [];
  function register(id, left, top, right, bottom) {
    const aabb = { min: new Vec3(left, top, 0.9), max: new Vec3(right, bottom, 1.1) };
    const entity = { findComponents: () => [{ enabled: true, entity: { enabled: true }, meshInstances: [{ aabb }] }] };
    f.hands.register(id, entity, { onSelect: () => selected.push(id) });
  }
  register('pause-exit', 161, 494, 229, 514);
  register('pause-body-down', 202, 475, 212, 485);
  f.frame(0);
  f.event('click', 207, 480, 'touch');
  assert.deepEqual(selected, ['pause-body-down']);
  f.event('click', 207, 490, 'touch'); // gap
  assert.deepEqual(selected, ['pause-body-down']);
  f.event('click', 195, 504, 'touch');
  assert.deepEqual(selected, ['pause-body-down', 'pause-exit']);
});

test('tracked-camera click synchronously emits real consumption and the route after its callback', (t) => {
  let route = 'setup-webcam';
  const order = [];
  const f = fixture(t, (input) => {
    order.push(input);
    route = 'home';
  });
  const target = f.hands.targets[0];
  f.hands.setWrists([null, null]); f.frame(0);
  const rows = [];
  f.hands.onState((state) => {
    order.push('state');
    rows.push({ consumed: state.consumed, arming: state.arming, route });
  });
  f.event('click');
  assert.deepEqual(order, ['click', 'state'], 'callback completes before the synchronous notification');
  assert.deepEqual(rows, [{ consumed: target, arming: null, route: 'home' }]);
  f.frame(1);
  assert.equal(rows.at(-1).consumed, null, 'later missing wrists still clear consumption normally');
});

test('click notification reports callback-updated state rather than a reconstructed hit', (t) => {
  const f = fixture(t, () => f.hands.setWrists([null, null]));
  f.hands.setWrists([{ x: 400, y: 400 }, null]); f.frame(0);
  const rows = [];
  f.hands.onState((state) => rows.push(state.consumed));
  f.event('click');
  assert.deepEqual(rows, [null], 'callback reset is visible, not overwritten by an emitted receipt');
});

for (const rejection of ['disabled', 'no callback', 'miss']) {
  test(`rejected ${rejection} click does not emit or select`, (t) => {
    const f = fixture(t), target = f.hands.targets[0];
    if (rejection === 'disabled') target.disabled = true;
    if (rejection === 'no callback') target.onSelect = undefined;
    f.frame(0);
    let emissions = 0;
    f.hands.onState(() => emissions++);
    f.event('click', rejection === 'miss' ? 400 : 100, 100);
    assert.equal(emissions, 0);
    assert.equal(f.count(), 0);
  });
}

test('state unsubscribe and disposal remove click notifications and dispatch', (t) => {
  const f = fixture(t);
  f.frame(0);
  let emissions = 0;
  const unsubscribe = f.hands.onState(() => emissions++);
  f.event('click');
  assert.equal(emissions, 1); assert.equal(f.count(), 1);
  unsubscribe(); f.event('click');
  assert.equal(emissions, 1); assert.equal(f.count(), 2);
  f.hands.onState(() => emissions++);
  f.hands.destroy(); f.event('click'); f.frame(HOLD_MS);
  assert.equal(emissions, 1); assert.equal(f.count(), 2);
});

test('Mouse requires deliberate clicks even after leaving and returning', (t) => {
  const f = fixture(t);
  f.event('pointermove'); f.frame(0); f.frame(100);
  f.event('click'); assert.equal(f.count(), 1);
  f.frame(HOLD_MS + 100); f.frame(3 * HOLD_MS);
  assert.equal(f.count(), 1, 'stationary emulated wrists must not toggle the same target after the click');
  f.event('click'); assert.equal(f.count(), 2, 'another deliberate click still selects immediately');
  f.frame(4 * HOLD_MS); assert.equal(f.count(), 2);
  f.event('pointermove', 400, 400); f.frame(5 * HOLD_MS);
  f.event('pointermove'); f.frame(6 * HOLD_MS); f.frame(7 * HOLD_MS + 1);
  assert.equal(f.count(), 2, 'returning and hovering cannot select');
  f.event('click'); assert.deepEqual(f.inputs, ['click', 'click', 'click']);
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
    f.hands.setRay({ x: 100, y: 100, pressed: true }, true); f.frame(3 * HOLD_MS);
    assert.equal(f.count(), 2, 'fresh trigger press selects immediately without arming');
    f.frame(4 * HOLD_MS - 1); assert.equal(f.count(), 2);
    f.frame(4 * HOLD_MS); assert.equal(f.count(), 2, 'observed release clears the prior direct-click latch');
    f.frame(6 * HOLD_MS); assert.equal(f.count(), 2, 'remaining pressed cannot repeat');
    f.hands.setRay({ x: 100, y: 100, pressed: false }); f.frame(7 * HOLD_MS);
    f.hands.setRay({ x: 100, y: 100, pressed: true }, true); f.frame(8 * HOLD_MS); f.frame(9 * HOLD_MS);
    assert.equal(f.count(), 3, 'another genuine release/press permits the next selection');
  });
}

test('pointer hover then ray leave cancels pointer arming before a fresh trigger hold', (t) => {
  const f = fixture(t);
  f.event('pointermove'); f.frame(0); f.frame(100);
  f.hands.setRay({ x: 400, y: 400, pressed: false }); f.frame(200);
  f.frame(2 * HOLD_MS); assert.equal(f.count(), 0);
  f.hands.setRay({ x: 100, y: 100, pressed: false }); f.frame(3 * HOLD_MS);
  f.hands.setRay({ x: 100, y: 100, pressed: true }, true); f.frame(4 * HOLD_MS);
  assert.equal(f.count(), 1, 'fresh trigger is immediate, independent of prior pointer arming');
  f.frame(5 * HOLD_MS - 1); assert.equal(f.count(), 1);
  f.frame(5 * HOLD_MS); f.frame(7 * HOLD_MS); assert.equal(f.count(), 1);
  // Holding while leaving and reentering is NOT a fresh physical trigger.
  f.hands.setRay({ x: 400, y: 400, pressed: true }); f.frame(8 * HOLD_MS);
  f.hands.setRay({ x: 100, y: 100, pressed: true }); f.frame(9 * HOLD_MS); f.frame(10 * HOLD_MS);
  assert.equal(f.count(), 1);
});

test('webcam enum defaults and validates without adding persistence', (t) => {
  const f = fixture(t);
  assert.equal(f.hands.webcamControlMode, 'two-hand-hold');
  assert.equal(f.hands.setWebcamControlMode('point-swipe'), 'point-swipe');
  assert.equal(f.hands.webcamControlMode, 'point-swipe');
  assert.throws(() => { f.hands.webcamControlMode = 'one-hand-hold'; }, TypeError);
  assert.equal(f.hands.webcamControlMode, 'point-swipe');
  assert.equal(f.hands.setWebcamControlMode(), 'two-hand-hold');
  assert.equal(f.hands.setWebcamControlMode('invalid'), 'two-hand-hold');
  f.wrist(0); f.frame(2000); assert.equal(f.count(), 0);
});

for (const hand of [0, 1]) {
  test(`one-hand hold uses full 780ms and arm animation for wrist ${hand}`, (t) => {
    const f = fixture(t); f.hands.setWebcamControlMode('one-hand-hold');
    f.wrist(0, 90, hand); f.frame(390); assert.equal(f.arms.at(-1), 0.5);
    f.frame(ONE_HAND_HOLD_MS - 1); assert.equal(f.count(), 0);
    f.frame(ONE_HAND_HOLD_MS); f.frame(2000);
    assert.deepEqual(f.inputs, ['dwell']); assert.equal(f.arms.at(-1), 0);
  });
  test(`rapid downward on-target swipe selects only once for wrist ${hand}`, (t) => {
    const f = fixture(t); f.hands.setWebcamControlMode('point-swipe');
    f.wrist(0, 80, hand); f.wrist(SWIPE_POINT_MS, 80, hand);
    f.wrist(160, 95, hand); assert.equal(f.count(), 0);
    f.wrist(200, 115, hand); f.wrist(240, 140, hand);
    assert.deepEqual(f.inputs, ['dwell']);
  });
}

for (const motion of ['idle', 'slow', 'fly-through', 'upward', 'horizontal', 'tiny-fast', 'off-target-finish']) {
  test(`point-swipe never selects from ${motion}`, (t) => {
    const f = fixture(t); f.hands.setWebcamControlMode('point-swipe');
    f.wrist(0, 80); f.wrist(120, 80);
    if (motion === 'idle') { f.wrist(1000, 80); f.frame(5000); }
    if (motion === 'slow') for (let i = 1; i <= 8; i++) f.wrist(120 + i * 100, 80 + i * 8);
    if (motion === 'fly-through') {
      f.hands.setWrists([null, null]); f.frame(200);
      f.wrist(220, 40); f.wrist(250, 85); f.wrist(280, 130); f.wrist(310, 190);
    }
    if (motion === 'upward') { f.wrist(160, 60); f.wrist(200, 40); }
    if (motion === 'horizontal') { f.wrist(160, 80, 0, 130); f.wrist(200, 80, 0, 160); }
    if (motion === 'tiny-fast') { f.wrist(130, 85); f.wrist(140, 90); f.wrist(150, 90); f.frame(2000); }
    if (motion === 'off-target-finish') { f.wrist(160, 95); f.wrist(200, 200); }
    assert.equal(f.count(), 0);
  });
}

for (const interruption of ['loss', 'exit', 'mode', 'hand', 'pause', 'reverse']) {
  test(`partial swipe cannot carry through ${interruption}`, (t) => {
    const f = fixture(t); f.hands.setWebcamControlMode('point-swipe');
    f.wrist(0, 80); f.wrist(120, 80); f.wrist(160, 95);
    if (interruption === 'loss') f.hands.setWrists([null, null]);
    if (interruption === 'exit') f.hands.setWrists(null);
    if (interruption === 'mode') {
      f.hands.setWebcamControlMode('one-hand-hold'); f.hands.setWebcamControlMode('point-swipe');
    }
    const hand = interruption === 'hand' ? 1 : 0;
    if (interruption === 'pause') f.wrist(200, 95);
    if (interruption === 'reverse') f.wrist(200, 90);
    f.wrist(240, 110, hand); assert.equal(f.count(), 0);
  });
}

for (const mode of ['one-hand-hold', 'point-swipe']) {
  test(`${mode} rejects conflicting targets and keeps deterministic hand ownership`, (t) => {
    const f = fixture(t); f.hands.setWebcamControlMode(mode);
    const bounds = { min: new Vec3(300, 60, 0.9), max: new Vec3(440, 140, 1.1) };
    f.hands.register('other', { findComponents: () => [{ enabled: true, entity: { enabled: true }, meshInstances: [{ aabb: bounds }] }] }, { onSelect: () => assert.fail('conflicting target selected') });
    f.hands.setWrists([{ x: 100, y: 80 }, { x: 370, y: 80 }]); f.frame(0); f.frame(2000);
    assert.equal(f.count(), 0);
    f.hands.setWrists([{ x: 100, y: 80 }, { x: 100, y: 80 }]); f.frame(2100); f.frame(2220);
    // Right moves rapidly while left remains the deterministic owner: no swipe.
    f.hands.setWrists([{ x: 100, y: 80 }, { x: 100, y: 120 }]); f.frame(2260);
    assert.equal(f.count(), 0);
    f.wrist(2500, 100, 1); f.frame(2500 + ONE_HAND_HOLD_MS - 1);
    assert.equal(f.count(), 0, 'switching hands starts a fresh hold/stroke');
    if (mode === 'one-hand-hold') { f.frame(2500 + ONE_HAND_HOLD_MS); assert.equal(f.count(), 1); }
  });
}

for (const primary of ['left', 'right']) {
  test(`only a fresh opposite wrist confirms a filled ${primary} target`, t => {
    const f = fixture(t), point = { x: 100, y: 90 }, confirm = { x: 600, y: 500 };
    let visible = false;
    f.hands.setWristConfirm((side, other) => {
      visible = !!side;
      if (visible) assert.equal(side, primary);
      return other?.x === confirm.x;
    });
    f.hands.setWebcamControlMode(`wrist-confirm-${primary}`);
    const sample = (ms, a, b) => {
      f.hands.setWrists(primary === 'left' ? [a, b] : [b, a], ms); f.frame(ms);
    };
    sample(0, confirm, point); sample(600, confirm, point); assert.equal(visible, false);
    sample(700, point, confirm); f.frame(1500); assert.equal(visible, false);
    sample(1600, point, confirm); assert.equal(visible, true); assert.equal(f.count(), 0);
    sample(1700, point, null); assert.equal(visible, false);
    sample(1800, point, point); sample(1900, point, confirm); assert.equal(f.count(), 0);
    sample(2400, point, point); assert.equal(visible, true);
    sample(2500, point, confirm); assert.equal(visible, false);
    sample(3300, point, point); sample(3400, point, confirm);
    assert.deepEqual(f.inputs, ['dwell']);
  });
}

for (const [reason, interrupt] of Object.entries({
  mode: h => h.setWebcamControlMode('two-hand-hold'),
  disable: h => h.setEnabled(false),
  target: h => { h.targets[0].disabled = true; },
  ray: h => h.setRay({ x: 100, y: 90, pressed: false }),
  detach: h => h.setWristConfirm(null),
  destroy: h => h.destroy(),
})) {
  test(`filled wrist confirmation clears immediately on ${reason}`, t => {
    const f = fixture(t);
    let visible = false;
    f.hands.setWristConfirm(side => { visible = !!side; return false; });
    f.hands.setWebcamControlMode('wrist-confirm-left');
    for (const ms of [0, 260, HOLD_MS]) {
      f.hands.setWrists([{ x: 100, y: 90 }, { x: 400, y: 400 }], ms);
      f.frame(ms);
    }
    assert.equal(visible, true);
    interrupt(f.hands);
    assert.equal(visible, false);
    assert.equal(f.arms.at(-1), 0);
    assert.deepEqual(f.inputs, []);
  });
}

test('Mouse Only releases an active hold and ignores new camera samples until switched back', t => {
  const f = fixture(t), wrists = [{ x: 80, y: 100 }, { x: 120, y: 100 }];
  f.hands.setWrists(wrists); f.frame(0); f.frame(HOLD_MS - 1);
  assert.equal(f.hands.setWebcamControlMode('mouse-only'), 'mouse-only');
  assert.equal(f.hands.tracking, false);
  f.event('click'); f.hands.setWrists(wrists); f.frame(HOLD_MS); f.frame(3 * HOLD_MS);
  assert.equal(f.hands.tracking, false);
  assert.deepEqual(f.inputs, ['click']);
  f.hands.setWebcamControlMode('two-hand-hold');
  f.hands.setWrists(wrists); f.frame(4 * HOLD_MS); f.frame(5 * HOLD_MS);
  assert.deepEqual(f.inputs, ['click', 'dwell']);
});

for (const mode of WEBCAM_CONTROL_MODES) {
  test(`mouse/touch and VR retain original rules with webcam setting ${mode}`, (t) => {
    const f = fixture(t); f.hands.setWebcamControlMode(mode);
    f.event('pointermove'); f.frame(0); f.frame(HOLD_MS - 1); assert.equal(f.count(), 0);
    f.frame(HOLD_MS); f.frame(ONE_HAND_HOLD_MS);
    assert.deepEqual(f.inputs, [], 'desktop hover cannot use webcam dwell');
    f.event('click'); f.event('click', 100, 100, 'touch');
    assert.deepEqual(f.inputs, ['click', 'click']);
    f.hands.setRay({ x: 100, y: 100, pressed: false }); f.frame(1000); f.frame(2000);
    assert.equal(f.count(), 2);
    f.hands.setRay({ x: 100, y: 100, pressed: true }, true); f.frame(2100); f.frame(2100 + HOLD_MS - 1);
    assert.equal(f.count(), 3); f.frame(2100 + HOLD_MS);
    assert.deepEqual(f.inputs, ['click', 'click', 'ray']);
  });
}

test('render repeats between native CV samples do not break a rapid stroke', (t) => {
  const f = fixture(t); f.hands.setWebcamControlMode('point-swipe');
  f.wrist(0, 80, 0, 100, 10000); f.frame(60);
  f.wrist(120, 80, 0, 100, 10120);
  f.wrist(160, 95, 0, 100, 10160);
  f.wrist(175, 95, 0, 100, 10160); f.wrist(190, 95, 0, 100, 10160);
  f.wrist(200, 115, 0, 100, 10200); assert.equal(f.count(), 1);
});

test('15fps slow native motion repeated at60fps cannot become a fast swipe', (t) => {
  const f = fixture(t); f.hands.setWebcamControlMode('point-swipe');
  const samples = [80, 80, 80, 95, 110, 125, 140];
  for (let sample = 0; sample < samples.length; sample++) {
    const timestampMs = 10000 + sample * (1000 / 15);
    for (let repeat = 0; repeat < 4; repeat++) {
      f.wrist(sample * (1000 / 15) + repeat * (1000 / 60), samples[sample], 0, 100, timestampMs);
    }
  }
  assert.equal(f.count(), 0, '15px per66.7ms is225px/s, not the900px/s implied by a16.7ms render');
});

test('duplicate measurement timestamps cannot advance acquisition or stroke distance', (t) => {
  const f = fixture(t); f.hands.setWebcamControlMode('point-swipe');
  f.wrist(0, 80, 0, 100, 0);
  f.wrist(500, 80, 0, 100, 0);
  f.wrist(516, 115, 0, 100, 0); assert.equal(f.count(), 0);
  f.wrist(532, 80, 0, 100, 120);
  f.wrist(548, 95, 0, 100, 160);
  f.wrist(564, 125, 0, 100, 160); assert.equal(f.count(), 0);
  f.wrist(580, 115, 0, 100, 200); assert.equal(f.count(), 1);
});

test('fresh stationary measurement cancels a partial stroke', (t) => {
  const f = fixture(t); f.hands.setWebcamControlMode('point-swipe');
  f.wrist(0, 80); f.wrist(120, 80); f.wrist(160, 95);
  f.wrist(180, 95); f.wrist(200, 110); assert.equal(f.count(), 0);
});

test('webcam preference changes and exit cannot turn Mouse hover into dwell', (t) => {
  const f = fixture(t);
  f.event('pointermove'); f.frame(0); f.frame(100);
  f.hands.setWebcamControlMode('point-swipe'); f.frame(HOLD_MS);
  f.hands.setWebcamControlMode('one-hand-hold'); f.frame(600); f.frame(2000);
  assert.deepEqual(f.inputs, []);
  f.hands.setWrists(null); f.frame(3000); f.frame(4000);
  assert.deepEqual(f.inputs, []);
  f.event('click'); assert.deepEqual(f.inputs, ['click']);
});

for (const updateWebcam of ['mode-only', 'exit', 'missing', 'loss']) {
  test(`webcam ${updateWebcam} preserves active ray hold and consumed latch`, (t) => {
    const f = fixture(t);
    f.hands.setWrists([{ x: 80, y: 100 }, { x: 120, y: 100 }]);
    f.hands.setRay({ x: 100, y: 100, pressed: true }, true); f.frame(0); f.frame(100);
    const update = (mode) => {
      f.hands.setWebcamControlMode(mode);
      if (updateWebcam === 'exit') f.hands.setWrists(null);
      if (updateWebcam === 'missing') f.hands.setWrists([null, null]);
      if (updateWebcam === 'loss') f.hands.setWrists([null, { x: 120, y: 100 }]);
    };
    update('point-swipe'); f.frame(HOLD_MS - 1); assert.equal(f.count(), 1);
    f.frame(HOLD_MS); assert.deepEqual(f.inputs, ['ray']);
    update('one-hand-hold'); f.frame(600); f.frame(2000);
    assert.equal(f.count(), 1, 'webcam setters cannot rearm a held trigger');
    f.hands.setRay({ x: 100, y: 100, pressed: false }); f.frame(2100);
    f.hands.setRay({ x: 100, y: 100, pressed: true }, true); f.frame(2200); f.frame(2200 + HOLD_MS);
    assert.deepEqual(f.inputs, ['ray', 'ray'], 'genuine trigger release still rearms');
  });
}

test('a long rapid fly-through never acquires the stable point', (t) => {
  const f = fixture(t); f.hands.setWebcamControlMode('point-swipe');
  for (let i = 0; i <= 12; i++) f.wrist(i * 25, 35 + i * 10);
  assert.equal(f.count(), 0, 'even >120ms inside a target is not a stationary point');
});

for (const mode of ['two-hand-hold', 'one-hand-hold']) {
  for (const loss of ['missing', 'exit', 'invalid', 'disabled']) {
    test(`${mode} ${loss} cancels pending hold without carrying time`, (t) => {
      const f = fixture(t); f.hands.setWebcamControlMode(mode);
      const wrists = [{ x: 80, y: 100 }, { x: 120, y: 100 }];
      const duration = mode === 'two-hand-hold' ? HOLD_MS : ONE_HAND_HOLD_MS;
      f.hands.setWrists(wrists); f.frame(0); f.frame(400);
      if (loss === 'missing') f.hands.setWrists([null, null]);
      if (loss === 'exit') f.hands.setWrists(null);
      if (loss === 'invalid') f.hands.setWrists([{ x: NaN, y: 100 }, null]);
      if (loss === 'disabled') { f.hands.setEnabled(false); f.frame(410); f.hands.setEnabled(true); }
      f.hands.setWrists(wrists); f.frame(500); f.frame(500 + duration - 1);
      assert.equal(f.count(), 0); f.frame(500 + duration); assert.equal(f.count(), 1);
    });
  }
}

test('swipe thresholds scale to CSS canvas height', (t) => {
  const f = fixture(t); f.hands.setWebcamControlMode('point-swipe');
  f.canvas.getBoundingClientRect = () => ({ left: 10, top: 20, width: 1600, height: 1200 });
  f.wrist(0, 60); f.wrist(120, 60);
  f.wrist(160, 80); f.wrist(200, 100); assert.equal(f.count(), 0, '40px at500px/s is below both scaled thresholds');
  f.wrist(240, 100); f.wrist(250, 130); f.wrist(290, 160);
  assert.equal(f.count(), 1, '60px with600–750px/s samples exceeds54px and540px/s');
});

test('mode changes clear pending holds and consumed targets; missing frames reset even between updates', (t) => {
  const f = fixture(t);
  f.hands.setWrists([{ x: 80, y: 100 }, { x: 120, y: 100 }]); f.frame(0); f.frame(500);
  f.hands.setWebcamControlMode('one-hand-hold'); f.frame(510); f.frame(1289); assert.equal(f.count(), 0);
  f.frame(1290); assert.equal(f.count(), 1);
  f.hands.setWebcamControlMode('two-hand-hold'); f.frame(1300); f.frame(1819); assert.equal(f.count(), 1);
  f.frame(1820); assert.equal(f.count(), 2);
  f.hands.setWrists([null, null]);
  f.hands.setWrists([{ x: 80, y: 100 }, { x: 120, y: 100 }]); f.frame(2000); f.frame(2519); assert.equal(f.count(), 2);
  f.frame(2520); assert.equal(f.count(), 3);
});

test('brief native trigger press is immediate, never arms, and a three-second hold fires once', (t) => {
  const f = fixture(t);
  f.hands.setRay({ x: 100, y: 100, pressed: true }, true);
  assert.deepEqual(f.inputs, ['ray'], 'no render tick or hold duration needed');
  f.hands.setRay({ x: 100, y: 100, pressed: false });
  f.frame(1); f.frame(3000); assert.equal(f.count(), 1);
  assert.ok(f.arms.every(progress => progress === 0), 'controller never arms');
  f.hands.setRay({ x: 100, y: 100, pressed: true }, true); f.frame(6000);
  assert.equal(f.count(), 2, 'another press fires once; continued hold does not repeat');
});

test('holding across targets or eligibility changes cannot activate without a new press', (t) => {
  const f = fixture(t), native = f.hands.targets[0];
  native.disabled = true;
  f.hands.setRay({ x: 100, y: 100, pressed: true }, true); native.disabled = false;
  f.frame(3000); assert.equal(f.count(), 0, 'disabled press is not deferred');
  f.hands.setRay({ x: 400, y: 400, pressed: true });
  f.hands.setRay({ x: 100, y: 100, pressed: true }); f.frame(6000);
  assert.equal(f.count(), 0, 'moving while held cannot create a press');
  f.hands.setRay({ x: 100, y: 100, pressed: false });
  f.hands.setRay({ x: 100, y: 100, pressed: true }, true); assert.equal(f.count(), 1);
});

test('actual native selectstart edges between frame polls are preserved without double firing', (t) => {
  const f = fixture(t);
  f.hands.setRay({ x: 100, y: 100, pressed: true }, true);
  assert.equal(f.count(), 1);
  f.hands.setRay({ x: 100, y: 100, pressed: true }); f.frame(10);
  assert.equal(f.count(), 1, 'polling the same press is not another event');
  // The real adapter can observe release+press between render polls.
  f.hands.setRay({ x: 100, y: 100, pressed: true }, true);
  assert.equal(f.count(), 2, 'second actual selectstart is not lost');
  f.frame(3010); assert.equal(f.count(), 2);
});

test('ray press remains once until trigger release and accepts another immediate press', (t) => {
  const f = fixture(t);
  f.hands.setRay({ x: 100, y: 100, pressed: true }, true); f.frame(0); f.frame(HOLD_MS);
  f.frame(3 * HOLD_MS); assert.equal(f.count(), 1);
  f.hands.setRay({ x: 100, y: 100, pressed: false }); f.frame(4 * HOLD_MS);
  f.hands.setRay({ x: 100, y: 100, pressed: true }, true); f.frame(5 * HOLD_MS); f.frame(6 * HOLD_MS);
  assert.equal(f.count(), 2);
});
