// Source-only regression for the observed disabled-thumbnail/chevron collision.
// Actual controller picking is covered separately by the real native XR journey.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function setup() {
  const source = readFileSync(new URL('../../theme-demo/frutiger-aqua/lib/menu/runtime.js', import.meta.url), 'utf8');
  const start = source.indexOf('    addTarget(name, entity,');
  const end = source.indexOf('    /**\n     * Tears the menu down:', start);
  assert(start >= 0 && end > start, 'exercise the actual review runtime registration');
  let native;
  const hands = { register(name, entity, handlers) {
    native = { name, entity, ...handlers }; return native;
  } };
  const context = vm.createContext({ hands, objs: [], extras: [], destroyed: false });
  vm.runInContext(`globalThis.api = {${source.slice(start, end)}}`, context);
  const handle = context.api.addTarget('masked-thumbnail', {}, {});
  return { handle, native };
}

test('disabled handle excludes the actual registration and immediately releases visual hover/arm', () => {
  const { handle, native } = setup();
  handle.hover = true; handle.arm = .7;
  handle.disabled = true;
  assert.equal(native.disabled, true);
  assert.equal(handle.disabled, true);
  assert.equal(handle.hover, false);
  assert.equal(handle.arm, 0);
  handle.disabled = false;
  assert.equal(native.disabled, false);
  assert.equal(handle.disabled, false);
});

test('native host mute is visible through the same handle without changing resting ownership', () => {
  const { handle, native } = setup();
  handle.blocked = true;
  native.disabled = true;
  assert.equal(handle.disabled, true);
  assert.equal(handle.blocked, true);
  native.disabled = false;
  assert.equal(handle.disabled, false);
  assert.equal(handle.blocked, true);
  handle.disabled = 1;
  assert.equal(native.disabled, true);
  handle.disabled = 0;
  assert.equal(native.disabled, false);
});
