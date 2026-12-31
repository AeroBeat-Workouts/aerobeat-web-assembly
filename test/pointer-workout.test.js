import test from 'node:test';
import assert from 'node:assert/strict';
import { isGameplayEvidenceSnapshot } from '@aerobeat/web-contracts';
import { bindPointerWorkout } from '../src/pointer-workout.js';

function fixture(mode, hand) {
  const canvas = Object.assign(new EventTarget(), {
    style: { touchAction: 'auto' }, getBoundingClientRect: () => ({ left: 10, width: 100 }), setPointerCapture() {}
  });
  const renderer = { projectDebugEquipmentAnchor: (x,y) => ({ x: (x-10)/100, y: y/100 }) };
  const binding = bindPointerWorkout(canvas, renderer, mode, hand, 2);
  let time = 0;
  return {
    canvas, binding,
    send(type, pointerId, clientX, clientY, pointerType = mode) {
      canvas.dispatchEvent(Object.assign(new Event(type), { pointerId, pointerType, clientX, clientY }));
    },
    points() {
      const input = binding.sample(++time);
      assert.ok(isGameplayEvidenceSnapshot(input.latestEvidence));
      return input.anchors.map(a => [a.x, a.y]);
    }
  };
}

test('touch owns both starting halves independently through crossing, cancel and replacement', () => {
  const { send, points, binding, canvas } = fixture('touch', null);
  send('pointerdown', 1, 20, 30); send('pointerdown', 2, 90, 40);
  send('pointerdown', 3, 35, 50);
  assert.deepEqual(points(), [[.1,.3],[.8,.4]]);
  send('pointermove', 1, 85, 15); send('pointermove', 2, 25, 55);
  assert.deepEqual(points(), [[.75,.15],[.15,.55]]);
  send('pointercancel', 1); send('pointermove', 1, 15, 40);
  send('pointerup', 2); send('pointerdown', 4, 100, 65);
  assert.deepEqual(points(), [[.75,.15],[.9,.65]]);
  binding.dispose();
  assert.equal(canvas.style.touchAction, 'auto');
  send('pointermove', 4, 30, 40);
  assert.deepEqual(points(), [[.75,.15],[.9,.65]]);
});

for (const mode of ['mouse','touch']) for (const hand of ['left','right']) {
  test(`${mode} moves only ${hand} on the opposite half`, () => {
    const { send, points } = fixture(mode, hand);
    const left = hand === 'left';
    send(mode === 'mouse' ? 'pointermove' : 'pointerdown', 1, left ? 90 : 30, 20);
    assert.deepEqual(points(), left ? [[.8,.2],[1,.5]] : [[0,.5],[.2,.2]]);
  });
}
