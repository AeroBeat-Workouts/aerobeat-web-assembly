// @ts-check
// cg4q6: the VR HUD is compared field by field; every change still reaches the renderer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const start = source.indexOf('  syncXrHud(graph) {');
const method = source.slice(start, source.indexOf('\n  }\n', start) + 4);

test('an unchanged HUD is sent once; score, combo, countdown, pause and clearing still reach the renderer', () => {
  const context = vm.createContext({ comboMultiplierLabel: combo => `x${combo}` });
  const game = new (vm.runInContext(`(class { ${method} })`, context))();
  const sent = [];
  let gameplay = { session: { purpose: 'play', state: 'playing' }, scorePartitions: [{ score: 1, combo: 1 }], countdown: null };
  Object.assign(game, { xrHudKey: '', sessionInputKind: 'xr', sessionStartRequested: true,
    hostedCountdownFeedback: () => null, radioCountIdle: () => false });
  const graph = { gameplay: { getSnapshot: () => gameplay }, renderer: { setXrHud: hud => sent.push(hud && [...hud.lines]) } };
  const step = (patch, expected) => {
    gameplay = { ...gameplay, ...patch };
    const before = sent.length;
    game.syncXrHud(graph);
    game.syncXrHud(graph);
    assert.equal(sent.length, before + 1);
    if (expected !== undefined) assert.deepEqual(sent.at(-1), expected);
  };
  step({}, ['Score 1', 'Combo 1 x1']);
  step({ scorePartitions: [{ score: 2, combo: 1 }] }, ['Score 2', 'Combo 1 x1']);
  step({ scorePartitions: [{ score: 2, combo: 3 }] }, ['Score 2', 'Combo 3 x3']);
  step({ session: { purpose: 'play', state: 'paused_manual' } });
  step({ session: { purpose: 'play', state: 'countdown' }, countdown: { value: 3 } }, ['3']);
  step({ countdown: { value: 2 } }, ['2']);
  step({ session: { purpose: 'play', state: 'idle' } }, null);
});
