// End-to-end check of the published v2 panorama review page: every candidate loads, the viewer
// turns to all 10 directions on drag/buttons, crops and inputs resolve, no page errors.
//   node design/theme-concepts/frutiger-aero-360-v2/e2e.mjs [url]
import pw from '/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js';
const url = process.argv[2] ?? 'https://www.aerobeat-workouts.com/review/theme-concepts/frutiger-aero-360-v3/index.html';
const b = await pw.chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
let failed = false; const ok = (c, l, d = '') => { console.log(`${c ? 'OK  ' : 'FAIL'} ${l}${d ? ': ' + d : ''}`); if (!c) failed = true; };
const r = await p.goto(url); ok(r.status() === 200, 'page loads', r.status());
await p.waitForFunction(() => window.__panoReady, null, { timeout: 20000 });
const ids = await p.$$eval('#bar button', (bs) => bs.map((x) => x.textContent));
ok(ids.length >= 4 && ids[0].includes('V3r3s5'), 'candidate buttons, ranked pick first', ids.slice(0, 4).join(' | '));
// the WebGL canvas has no preserved buffer: sample the centre from a real screenshot of the view
const center = async () => { const box = await p.locator('#view').boundingBox(); const buf = await p.screenshot({ clip: { x: box.x + box.width / 2 - 20, y: box.y + box.height / 2 - 20, width: 40, height: 40 } }); return [buf.length, buf.subarray(buf.length - 64, buf.length - 32).toString('hex')]; };
for (const bt of await p.$$('#bar button')) {
  await bt.click(); const id = (await bt.textContent()).replace(/^#\d+ /, '').replace(' ★', '');
  await p.waitForTimeout(700);
  const imgs = await p.$$eval('#info img', (is) => Promise.all(is.map((i) => i.decode().then(() => [i.src.split('/').slice(-2).join('/'), i.naturalWidth], () => [i.src, 0]))));
  ok(imgs.length >= 2 && imgs.every((i) => i[1] > 0), `${id}: crops, input and full image load`, imgs.map((i) => i[0]).join(', '));
}
await (await p.$('#bar button')).click(); await p.waitForTimeout(700);
const seen = new Set();
for (const d of ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'Up', 'Down']) { await p.click(`#jumps button:text-is("${d}")`); await p.waitForTimeout(100); seen.add((await center()).join(',')); }
ok(seen.size >= 8, 'the 10 direction buttons turn the view (distinct centre crops)', `${seen.size} distinct of 10`);
const box = await p.locator('#view').boundingBox(); const before = (await center()).join(','); const hud0 = await p.textContent('#hud');
await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); await p.mouse.move(box.x + box.width / 2 + 300, box.y + box.height / 2, { steps: 8 }); await p.mouse.up();
const hud1 = await p.textContent('#hud'); ok(hud1 !== hud0 && (await center()).join(',') !== before, 'dragging turns the view', `${hud0} -> ${hud1}`);
const readme = await p.request.get(new URL('README.md', url).href); ok(readme.ok(), 'README.md reachable', readme.status());
ok(errors.length === 0, 'no page errors', errors.join(' | '));
await p.screenshot({ path: new URL('./e2e-shot.jpg', import.meta.url).pathname, type: 'jpeg', quality: 80 });
await b.close(); process.exit(failed ? 1 : 0);
