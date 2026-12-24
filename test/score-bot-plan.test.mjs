import test from 'node:test';
import assert from 'node:assert/strict';
import { planOutcome } from '../scripts/score-bot/plan.mjs';

const notes = Array.from({ length: 150 }, (_, i) => ({ id: `n${i}`, ms: 8000 + i * 600 }));

for (const grade of ['S', 'A+', 'A', 'B', 'C', 'D', 'E', 'F']) test(`plan lands grade ${grade}`, () => {
  const p = planOutcome(notes, { grade });
  assert.equal(p.grade, grade === 'F' ? 'E' : grade);
  assert.equal(p.hits + p.misses, notes.length);
});

test('S hits everything and keeps Fever', () => {
  const p = planOutcome(notes, { grade: 'S' });
  assert.equal(p.misses, 0); assert.ok(p.feverShare > 0.9);
});

for (const grade of ['A', 'C']) for (const fever of ['kept', 'lost']) test(`${grade} with Fever ${fever}`, () => {
  const p = planOutcome(notes, { grade, fever });
  assert.ok(p.feasible, p.reason);
  assert.equal(p.grade, grade);
  if (fever === 'kept') assert.ok(p.feverShare >= 0.5); else assert.ok(p.feverShare < 0.5);
});

test('misses are spread through the song, not bunched', () => {
  const p = planOutcome(notes, { grade: 'C', fever: 'lost' });
  const idx = p.miss.map(id => Number(id.slice(1)));
  assert.ok(idx[0] < 20 && idx.at(-1) > 130);
});

test('accuracy target', () => {
  const p = planOutcome(notes, { accuracy: 50 });
  assert.equal(p.hits, 75);
});
