// Public E2E for the moving-train prototype: page loads, both modes run, the train moves, no errors.
import pw from '/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js';
const url = process.argv[2] ?? 'https://www.aerobeat-workouts.com/review/theme-concepts/frutiger-aero-360-v4/train/index.html';
const b = await pw.chromium.launch(); let failed = false;
const ok = (c, l, d = '') => { console.log(`${c ? 'OK  ' : 'FAIL'} ${l}${d ? ': ' + d : ''}`); if (!c) failed = true; };
for (const mode of ['a', 'b']) {
  const p = await b.newPage({ viewport: { width: 1600, height: 1000 } }); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const r = await p.goto(url + '?mode=' + mode); ok(r.status() === 200, `${mode}: page loads`, r.status());
  await p.waitForTimeout(6000);
  const shot = async () => (await p.screenshot({ clip: { x: 0, y: 200, width: 1600, height: 500 } })).toString('base64');
  const s1 = await shot(); await p.waitForTimeout(2500); const s2 = await shot();
  ok(s1 !== s2, `${mode}: the train moves (frames differ 2.5 s apart)`);
  ok(errs.length === 0, `${mode}: no page errors`, errs.join(' | '));
  await p.close();
}
await b.close(); process.exit(failed ? 1 : 0);
