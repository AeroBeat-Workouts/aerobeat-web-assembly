import test from 'node:test';
import assert from 'node:assert/strict';
import { createStickPauseHold } from '../src/stick-pause-hold.js';

const controller = () => ({ gamepad: { mapping: 'xr-standard', buttons: [{pressed:true}, {}, {}, {pressed:true}] } });
test('stick click must stay down on one controller for one continuous second, then release', () => {
  const hold = createStickPauseHold(), left = controller(), right = controller();
  const step = (t, input = left, enabled = true) => hold.advance([input], enabled, t);
  assert.equal(step(0), false);
  step(200); assert.equal(hold.progress, .2);
  left.gamepad.buttons[3].pressed = false;
  step(300); assert.equal(hold.progress, 0);
  step(400, right); step(600, right);
  left.gamepad.buttons[3].pressed = true;
  step(700); assert.equal(hold.progress, 0);
  step(900); step(1300); assert.equal(hold.progress, 0);
  for (let i = 1; i < 5; i++) assert.equal(step(1300 + i * 200), false);
  assert.equal(step(2300), true);
  step(2400, left, false);
  for (let i = 1; i <= 7; i++) assert.equal(step(2400 + i * 200), false);
  hold.advance([], true, 3900);
  for (let i = 0; i <= 5; i++) assert.equal(step(4000 + i * 200, right), i === 5);
});
