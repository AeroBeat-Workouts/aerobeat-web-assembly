// @ts-check
// Re-judge a VR Capture Data file offline through the same gameplay coordinator and XR source
// (Bead aerobeat-web-assembly-m5ix.17). Prints one line per judged event (result + reason) and
// verifies the replay reproduces the recorded judgements, score partitions and outcomes exactly.
//
//   node scripts/replay-vr-capture.mjs <capture.abxc.gz> [--json] [--quiet]
//   node scripts/replay-vr-capture.mjs <capture.abxc.gz> --render [--speed=1] [--headed]   watch it (emulated headset)
//
// Exit 0 when identical, 1 when the replay diverges or is only partial (old Mixed captures), 2 on a bad file.
import { readFileSync } from 'node:fs';
import { parseXrCapture, replayXrCapture } from '../src/xr-capture-replay.js';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const flag = (name) => args.some((a) => a === `--${name}` || a.startsWith(`--${name}=`));
if (!file) { console.error('usage: node scripts/replay-vr-capture.mjs <capture.abxc.gz> [--json] [--quiet] [--render]'); process.exit(2); }

let capture;
try { capture = await parseXrCapture(readFileSync(file)); } catch (error) { console.error(`bad capture: ${error instanceof Error ? error.message : String(error)}`); process.exit(2); }
const h = capture.header;
if (flag('render')) {
  const { renderXrCapture } = await import('./replay-vr-capture-render.mjs');
  await renderXrCapture(capture, { file, speed: Number((args.find((a) => a.startsWith('--speed=')) ?? '--speed=1').split('=')[1]), headed: flag('headed') });
  process.exit(0);
}
const t0 = performance.now();
const report = replayXrCapture(capture);
const ms = performance.now() - t0;
if (flag('json')) { console.log(JSON.stringify(report, null, 2)); process.exit(report.identical ? 0 : 1); }
if (report.flowOnly) console.log(`  PARTIAL: Mixed run recorded without its Boxing chart; Flow segments ${report.flowOnly.identical ? "IDENTICAL" : "DIVERGED"}, ${report.flowOnly.boxingJudgementsSkipped} Boxing judgements not replayed`);

const m = h.map ?? {};
console.log(`capture ${file}`);
console.log(`  ${h.purpose} input ${h.inputKind}; ${m.songName ?? '?'} (BeatSaver ${m.beatSaverMapId ?? '?'} ${m.beatSaverVersionHash ? m.beatSaverVersionHash.slice(0, 8) : ''} ${m.difficulty ?? ''}); ${m.rulesetId} variant ${m.variantId}; build ${h.build?.version} ${h.build?.buildStamp ?? ''}`);
console.log(`  recorded ${h.capturedAt} .. ${h.finishedAt}: ${h.summary.xrFrames} XR frames, ${h.summary.advances} judge advances, ${h.summary.calls} other calls, final state ${h.finalState}${h.complete ? '' : ' (incomplete run)'}`);
if (!flag('quiet')) {
  for (const e of report.events) {
    const r = e.recorded, p = e.replayed;
    const why = (j) => j ? `${j.result}${j.tier ? `/${j.tier}` : ''}${j.diagnostics?.length ? ` (${j.diagnostics.join(', ')})` : ''}${typeof j.timingOffsetMs === 'number' ? ` ${j.timingOffsetMs >= 0 ? '+' : ''}${j.timingOffsetMs.toFixed(1)} ms` : ''}` : 'NOT JUDGED';
    console.log(`  ${e.identical ? 'same' : 'DIFF'} ${(r.beatCenterTimestampMs / 1000).toFixed(2).padStart(7)} s ${e.eventId}${e.shadow ? ' [shadow]' : ''}: ${why(p)}${e.identical ? '' : `   recorded: ${why(r)}`}`);
  }
  for (const x of report.extra) console.log(`  EXTRA ${x.eventId}: ${x.result} (judged on replay only)`);
}
for (const p of report.problems.slice(0, 10)) console.log(`  problem: ${p}`);
if (report.firstDivergence) console.log(`  first divergence: advance ${report.firstDivergence.advance} at song ${(report.firstDivergence.songMs / 1000).toFixed(3)} s: recorded ${JSON.stringify(report.firstDivergence.recorded)}, replayed ${JSON.stringify(report.firstDivergence.replayed)}`);
const counts = report.events.reduce((a, e) => { const k = e.replayed?.result ?? 'unjudged'; a[k] = (a[k] ?? 0) + 1; return a; }, /** @type {Record<string, number>} */ ({}));
console.log(`  replayed in ${ms.toFixed(0)} ms: ${report.events.length} judgements ${JSON.stringify(counts)}; score ${report.score.map((s) => `${s.score} (hits ${s.hits}, misses ${s.misses}, max combo ${s.maxCombo})`).join('; ')}`);
console.log(`  checks: ${JSON.stringify(report.checks)}`);
console.log(`REPLAY ${report.identical ? 'IDENTICAL' : report.flowOnly?.identical ? 'PARTIAL' : 'DIVERGED'} (${report.events.filter((e) => e.identical).length}/${report.events.length} judgements identical${report.extra.length ? `, ${report.extra.length} extra` : ''})`);
process.exit(report.identical ? 0 : 1);
