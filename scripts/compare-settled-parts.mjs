#!/usr/bin/env node
// Compare settled screen parts from two e2e-radio-local --only shots runs (aerobeat-web-assembly-xydoa).
// Usage: node scripts/compare-settled-parts.mjs <dirA> <dirB> [names...]  (default names: between playing)
// A part matches when key, size, place, scale and pixel hash are equal. Mismatched parts are written as PNG pairs.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
const [a, b, ...rest] = process.argv.slice(2);
if (!a || !b) { console.error('usage: compare-settled-parts.mjs <dirA> <dirB> [names...]'); process.exit(2); }
const names = rest.length ? rest : ['between', 'playing'];
let failed = false;
for (const name of names) {
  const load = dir => JSON.parse(readFileSync(path.join(dir, `parts-${name}.json`), 'utf8'));
  const A = load(a), B = load(b), byKey = list => new Map(list.parts.map(p => [p.key, p]));
  const ma = byKey(A), mb = byKey(B), keys = new Set([...ma.keys(), ...mb.keys()]);
  const diffs = [];
  for (const key of keys) {
    const x = ma.get(key), y = mb.get(key);
    if (!x || !y) { diffs.push(`${key}: only in ${x ? 'A' : 'B'}`); continue; }
    const why = ['w', 'h', 'hash'].filter(k => x[k] !== y[k]).concat(JSON.stringify(x.at) === JSON.stringify(y.at) ? [] : ['at'], JSON.stringify(x.scale) === JSON.stringify(y.scale) ? [] : ['scale']);
    if (why.length) {
      diffs.push(`${key}: ${why.join(',')}`);
      const out = path.join(b, 'part-diffs'); mkdirSync(out, { recursive: true });
      for (const [tag, p] of [['A', x], ['B', y]]) writeFileSync(path.join(out, `${name}-${String(key).replace(/[^\w.-]/gu, '_')}-${tag}.png`), Buffer.from(p.png.split(',')[1], 'base64'));
    }
  }
  console.log(`${diffs.length ? 'FAIL' : 'PASS'} ${name}: ${keys.size} parts, ${diffs.length} differ${diffs.length ? ' :: ' + diffs.join('; ') : ''}`);
  failed ||= diffs.length > 0;
}
process.exit(failed ? 1 : 0);
