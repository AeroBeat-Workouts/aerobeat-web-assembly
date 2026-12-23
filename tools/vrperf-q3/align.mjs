// node align.mjs: song time (s) of every frame gap >100 ms, per run, grouped by song.
import { readFileSync } from 'node:fs';
const runs = { 'Louisiana Mixed360 Expert': ['q3-a/run2', 'q3-a/run3', 'q3-a/run4', 'q3-a/run5', 'q3-a/run6'], 'Louisiana Flow360 Expert+': ['q3-b-360/run2', 'q3-b-360/run3'], 'Louisiana FlowOff Expert+': ['q3-b/run2', 'q3-b/run3'], 'New Divide FlowOff Expert+': ['q3-v/run2', 'q3-v/run3'] };
for (const [song, list] of Object.entries(runs)) { console.log(song); for (const r of list) {
  const f = readFileSync(r + '.jsonl', 'utf8').trim().split('\n').map(JSON.parse).filter((x) => x.type === 'chunk').flatMap((x) => x.frames), s = [];
  for (let i = 1; i < f.length; i++) { const g = f[i][0] - f[i - 1][0]; if (g > 100 && g < 2000 && f[i][5] >= 0) s.push(`${(f[i - 1][5] / 1000).toFixed(1)}(${g.toFixed(0)})`); }
  console.log(`  ${r}: ${s.join(' ') || '-'}`); } }
