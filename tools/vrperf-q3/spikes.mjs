// node spikes.mjs <run.jsonl>...: frame gaps over 50 ms with what the frame around them shows.
// Per spike: seconds into the recording, song position s, gap ms, script ms of the frame before and of
// the late frame (high script = work inside our frame; low script = time spent outside it, e.g. GC,
// network/decode, compositor), draw calls before -> after, and any long task overlapping the gap.
import { readFileSync } from 'node:fs';
for (const file of process.argv.slice(2)) {
  const rows = readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const frames = rows.filter((r) => r.type === 'chunk').flatMap((r) => r.frames);
  const long = rows.filter((r) => r.type === 'chunk').flatMap((r) => r.long ?? []);
  const t0 = frames[0]?.[0] ?? 0, out = [];
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1], b = frames[i], g = b[0] - a[0];
    if (g <= 50 || g > 2000) continue;
    const lt = long.filter(([s, d]) => s < b[0] && s + d > a[0]).map(([, d]) => d);
    const win = frames.slice(Math.max(0, i - 3), i + 4).map((f, k, w) => (k ? (f[0] - w[k - 1][0]).toFixed(0) : null)).filter(Boolean).join('/');
    out.push({ t: ((b[0] - t0) / 1000).toFixed(1), song: b[5] >= 0 ? (b[5] / 1000).toFixed(1) : '-', gap: g.toFixed(0), scriptBefore: a[2], scriptLate: b[2], draws: `${a[3]}->${b[3]}`, longTask: lt.length ? lt.join('+') : '', around: win });
  }
  const inside = out.filter((s) => Math.max(s.scriptBefore, s.scriptLate) > s.gap * 0.5).length;
  console.log(`${file}: ${frames.length} frames, ${out.length} gaps >50 ms, ${out.filter((s) => s.gap > 100).length} >100 ms; ${inside} mostly inside our frame script, ${out.length - inside} mostly outside it`);
  for (const s of out) console.log(`  t=${s.t}s song=${s.song}s gap=${s.gap}ms script ${s.scriptBefore}/${s.scriptLate}ms draws ${s.draws}${s.longTask ? ' longtask ' + s.longTask + 'ms' : ''} gaps around ${s.around}`);
}
