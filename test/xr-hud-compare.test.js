// @ts-check
// cg4q6: the VR HUD is compared field by field; every change still reaches the renderer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const start = source.indexOf('function sameXrHud(');
const same = vm.runInNewContext(`(${source.slice(start, source.indexOf('\n}', start) + 2)})`);

test('equal HUDs match; any changed line, count, emphasis or first send does not', () => {
  const hud = { lines: ['Score 1', 'Combo 2 x1'] };
  assert.ok(same(hud, { lines: [...hud.lines] }));
  assert.ok(same(null, null));
  for (const [last, next] of [['', null], ['', hud], [null, hud], [hud, null], [hud, { lines: ['Score 2', 'Combo 2 x1'] }],
    [hud, { lines: ['Score 1', 'Combo 3 x1'] }], [hud, { lines: ['Score 1'] }], [hud, { lines: hud.lines, emphasis: 'countdown' }]]) {
    assert.ok(!same(last, next), JSON.stringify([last, next]));
  }
});
