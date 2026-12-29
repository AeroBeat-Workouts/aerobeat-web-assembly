// @ts-check
// cg4q6: a hidden debug panel is written once, then costs nothing until shown again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const start = source.indexOf('  syncDebugCameraControlState(snapshot');
const method = source.slice(start, source.indexOf('\n  }\n', start) + 4);

test('hidden panel state is written once; showing it again refreshes', () => {
  class HTMLElement {}
  const context = vm.createContext({ HTMLElement, HTMLButtonElement: class {}, HTMLOutputElement: class {},
    DEBUG_CAMERA_CAPTURE_MODES: ['none'], DEBUG_CAMERA_SPEED_MODES: ['normal', 'boost'], DEBUG_CAMERA_MOVEMENT_INTENTS: [] });
  const game = new (vm.runInContext(`(class { ${method} })`, context))();
  let described = 0, writes = 0;
  Object.assign(game, { graph: { renderer: { describe: () => (described++, {}) } }, debugCameraSpeedMode: 'normal',
    debugCameraControlPointers: new Map(), environmentLoadState: 'ready', debugCameraUiSignature: '',
    shadowRoot: { querySelector: () => (writes++, null), querySelectorAll: () => [] } });
  const sync = visible => game.syncDebugCameraControlState({ visible, enabled: visible });
  sync(false); assert.ok(writes > 0);
  const [d, w] = [described, writes];
  sync(false); assert.deepEqual([described, writes], [d, w]);
  sync(true); assert.ok(writes > w);
  const shown = writes;
  sync(true); assert.equal(writes, shown);
  sync(false); assert.ok(writes > shown);
});
