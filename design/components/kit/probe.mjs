// Probe for the theme kit components (design/components/kit/preview.html).
//   flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node design/components/kit/probe.mjs
// Serves design/ on a local static server (127.0.0.1, random port), opens the preview in Chromium
// and checks, for every component:
//   - it builds and disposes without page errors, and dispose removes its entities and verbs;
//   - every state switches (setState) without errors, and an unknown state is refused;
//   - its draw calls and triangles, read from the PlayCanvas app (stats of the rendered frame with
//     and without the component, and the component's own mesh instances);
// plus:
//   - snow-draw-surface: a real mouse drag on the draw area records a stroke and the stroke texture changes;
//   - fireworks loop+launch: a real mouse click on open sky spawns a burst (and loop mode does not launch);
// and writes a JPEG (<= 300 KB) of every state to design/components/kit/shots/. Exit 1 on any failure.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdirSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = (await import('/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js')).default;

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');            // design/
const shots = join(here, 'shots');
mkdirSync(shots, { recursive: true });
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.json': 'application/json', '.css': 'text/css' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname));
  const file = join(root, path);
  if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(undefined)));
const base = `http://127.0.0.1:${server.address().port}/components/kit/preview.html`;

let failed = false;
const ok = (cond, what, detail) => { if (!cond) failed = true; console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}${detail === undefined ? '' : ': ' + JSON.stringify(detail)}`); };
const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const errors = [];
tab.on('pageerror', (e) => errors.push(e.message));
tab.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const frames = (n = 3) => tab.evaluate((n) => new Promise((ok) => { let k = 0; const f = () => (++k >= n ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const shot = async (name) => {
  let q = 80, bytes;
  for (;;) {
    bytes = await tab.screenshot({ type: 'jpeg', quality: q });
    if (bytes.length <= 300 * 1024 || q <= 40) break;
    q -= 10;
  }
  writeFileSync(join(shots, name + '.jpg'), bytes);
  return bytes.length;
};
const costs = {};

try {
  await tab.goto(base + '?c=none', { waitUntil: 'load' });
  await tab.waitForFunction(() => window.__kit?.ready === true, null, { timeout: 90000 });
  await tab.waitForFunction(() => !window.__menu.moving, null, { timeout: 30000 });
  await tab.mouse.move(800, 2);
  await frames(5);
  const entries = await tab.evaluate(() => window.__kit.entries);
  ok(entries.map((e) => e.id).join() === 'snow-particles,snow-draw-surface,aurora,fireworks', 'four components in entries.js', entries.map((e) => e.id));

  for (const entry of entries) {
    // baseline frame at the component's view, then with the component
    const before = errors.length;
    await tab.evaluate((p) => window.__kit.show('none', { pitch: p }), entry.view.pitch);
    await frames(4);
    const empty = await tab.evaluate(() => window.__kit.stats());
    const entities0 = await tab.evaluate(() => window.__menu.app.root.find(() => true).length);
    await tab.evaluate((id) => { window.__kit.show(id); window.__kit.track(); }, entry.id);
    await frames(4);
    const full = await tab.evaluate(() => window.__kit.stats());
    const own = await tab.evaluate(() => window.__kit.current.cost());
    costs[entry.id] = { meshInstances: own.drawCalls, meshTriangles: own.triangles, renderedDraws: full.componentDraws, renderedTriangles: full.componentTriangles,
      frame: { without: { draws: empty.frameDraws, triangles: empty.frameTriangles }, with: { draws: full.frameDraws, triangles: full.frameTriangles } } };
    ok(errors.length === before, `${entry.id}: builds without errors`, errors.slice(before));
    ok(own.drawCalls >= 1 && own.drawCalls <= 3 && full.componentDraws === own.drawCalls && full.componentTriangles === own.triangles,
      `${entry.id}: ${full.componentDraws} draw call(s), ${full.componentTriangles} triangles rendered by the PlayCanvas app (frame ${empty.frameDraws} -> ${full.frameDraws} draws)`);

    // states
    for (const s of entry.states) {
      const e0 = errors.length;
      await tab.evaluate((s) => { window.__kit.setState(s); window.__kit.current.settle?.(); }, s);
      if (entry.id === 'fireworks') await tab.evaluate(() => window.__kit.current.burstAll());
      await tab.waitForTimeout(entry.id === 'snow-particles' ? 600 : 250);
      await frames(3);
      const st = await tab.evaluate(() => window.__kit.current.state);
      const size = await shot(`${entry.id}--${s.replace('+', '-')}`);
      ok(st === s && errors.length === e0 && size <= 300 * 1024, `${entry.id}: state ${s} (shot ${(size / 1024).toFixed(0)} KB)`, errors.slice(e0));
    }
    const refused = await tab.evaluate(() => { try { window.__kit.current.setState('nope'); return false; } catch { return true; } });
    ok(refused, `${entry.id}: an unknown state is refused`);

    // component-specific input checks with the real mouse
    if (entry.id === 'snow-draw-surface') {
      await tab.evaluate(() => window.__kit.setState('clean'));
      await frames(2);
      const a = await tab.evaluate(() => {
        const k = window.__kit, A = k.current.area, pts = [];
        for (let i = 0; i <= 10; i++) { const u = 0.15 + 0.7 * i / 10; pts.push(k.toScreen(A.cx + (u - 0.5) * A.w, 0, A.cz + 0.4)); }
        return { pts, inBand: pts.map((p) => k.inBand(p.x, p.y)), v0: k.current.version, ink0: k.current.ink(), s0: k.current.strokes, surfaces: k.verbs().surfaces };
      });
      ok(a.surfaces === 1 && a.inBand.every((b) => !b) && a.pts.every((p) => p.x > 0 && p.x < 1600 && p.y > 0 && p.y < 1000), 'snow-draw-surface: draw area registered (ctx.verbs.draw) and on screen, clear of the menu band', { surfaces: a.surfaces, first: a.pts[0], last: a.pts.at(-1) });
      const shotPx = async () => (await tab.screenshot({ type: 'png', clip: { x: Math.min(a.pts[0].x, a.pts.at(-1).x) - 20, y: a.pts[5].y - 30, width: Math.abs(a.pts.at(-1).x - a.pts[0].x) + 40, height: 60 } }));
      const px0 = await shotPx();
      await tab.mouse.move(a.pts[0].x, a.pts[0].y);
      await tab.mouse.down();
      for (const p of a.pts.slice(1)) await tab.mouse.move(p.x, p.y, { steps: 3 });
      await tab.mouse.up();
      await frames(4);
      const b = await tab.evaluate(() => ({ v: window.__kit.current.version, ink: window.__kit.current.ink(), s: window.__kit.current.strokes }));
      const px1 = await shotPx();
      ok(b.s === a.s0 + 1, 'snow-draw-surface: a real mouse drag records one stroke', { before: a.s0, after: b.s });
      ok(b.v > a.v0 && b.ink > a.ink0 + 50, 'snow-draw-surface: the stroke texture changed (uploaded, groove depth up)', { version: [a.v0, b.v], ink: [Math.round(a.ink0), Math.round(b.ink)] });
      ok(!px0.equals(px1), 'snow-draw-surface: the groove shows on screen (pixels under the drag changed)');
      await shot('snow-draw-surface--mouse-stroke');
    }
    if (entry.id === 'fireworks') {
      // open sky: high in the view, away from the menu band and the UI bar
      const sky = await tab.evaluate(() => { const k = window.__kit; for (let y = 120; y < 400; y += 20) for (let x = 900; x < 1500; x += 40) if (!k.inBand(x, y)) return { x, y }; return null; });
      ok(Boolean(sky), 'fireworks: an open-sky point on screen', sky);
      await tab.evaluate(() => window.__kit.setState('loop'));
      await tab.waitForTimeout(600);
      let s0 = await tab.evaluate(() => ({ l: window.__kit.current.launched, e: window.__kit.current.launchEnabled }));
      await tab.mouse.click(sky.x, sky.y);
      await frames(2);
      let s1 = await tab.evaluate(() => window.__kit.current.launched);
      ok(!s0.e && s1 === s0.l, 'fireworks: loop mode ignores a sky click (launch off)', { before: s0.l, after: s1 });
      await tab.evaluate(() => window.__kit.setState('loop+launch'));
      await tab.waitForTimeout(600);
      s0 = await tab.evaluate(() => ({ l: window.__kit.current.launched, sp: window.__kit.current.spawned, e: window.__kit.current.launchEnabled, skies: window.__kit.verbs().skies }));
      await tab.mouse.click(sky.x, sky.y);
      await frames(2);
      s1 = await tab.evaluate(() => ({ l: window.__kit.current.launched, sp: window.__kit.current.spawned, live: window.__kit.current.live }));
      ok(s0.e && s0.skies === 1 && s1.l === s0.l + 1 && s1.sp >= s0.sp + 1, 'fireworks loop+launch: a real click on open sky spawns a burst', { before: s0, after: s1 });
      await tab.mouse.click(sky.x + 40, sky.y);
      const s2 = await tab.evaluate(() => window.__kit.current.launched);
      ok(s2 === s1.l, 'fireworks: a second click within 0.5 s is rate limited', { launched: s2 });
      for (let i = 0; i < 10; i++) { await tab.waitForTimeout(550); await tab.mouse.click(sky.x + (i % 5) * 30, sky.y); }
      const s3 = await tab.evaluate(() => ({ live: window.__kit.current.live, launched: window.__kit.current.launched }));
      ok(s3.live <= 6 && s3.launched >= s1.l + 8, 'fireworks: at most 6 bursts live under repeated launches', s3);
      await tab.waitForTimeout(900);
      await shot('fireworks--launched');
    }

    // dispose
    const e0 = errors.length;
    await tab.evaluate(() => window.__kit.show('none'));
    await frames(3);
    const after = await tab.evaluate(() => ({ entities: window.__menu.app.root.find(() => true).length, verbs: window.__kit.verbs(), stats: window.__kit.stats() }));
    ok(errors.length === e0 && after.entities === entities0 && after.verbs.surfaces === 0 && after.verbs.skies === 0,
      `${entry.id}: disposes without errors (entities ${entities0} -> ${after.entities}, verbs removed)`, errors.slice(e0));
  }

  // build and dispose every component again in the other palette (reuse after dispose)
  const e0 = errors.length;
  for (const entry of entries) {
    await tab.evaluate((id) => window.__kit.show(id, { palette: 'new-years' }), entry.id);
    await frames(2);
  }
  await tab.evaluate(() => window.__kit.show('none'));
  await frames(2);
  ok(errors.length === e0, 'every component builds again in the new-years palette and disposes', errors.slice(e0));
  // all four together (a theme would combine them)
  await tab.evaluate(() => window.__kit.look(10));
  const together = await tab.evaluate(async () => {
    const mods = await import('./entries.js');
    const ctx = window.__menu.context;
    const list = mods.default.map((e) => e.build(ctx, { palette: 'winter-holidays' }));
    list[3].burstAll(); list[1].setState('with-demo-strokes'); list[0].setState('heavy'); list[2].setState('active');
    await new Promise((ok) => setTimeout(ok, 500));
    const sum = list.reduce((a, c) => { const k = c.cost(); return { drawCalls: a.drawCalls + k.drawCalls, triangles: a.triangles + k.triangles }; }, { drawCalls: 0, triangles: 0 });
    window.__together = list;
    return sum;
  });
  await frames(3);
  await shot('all-four-together');
  await tab.evaluate(() => window.__together.forEach((c) => c.dispose()));
  await frames(2);
  ok(errors.length === e0, `all four together: ${together.drawCalls} draw calls, ${together.triangles} triangles; no errors`, errors.slice(e0));
} catch (e) {
  ok(false, 'probe ran', String(e?.stack ?? e));
} finally {
  console.log('\ncosts (device.draw calls in the PlayCanvas app that drew the component; whole frame without -> with it):');
  for (const [id, c] of Object.entries(costs)) console.log(`  ${id.padEnd(18)} ${c.renderedDraws} draw call(s), ${String(c.renderedTriangles).padStart(6)} triangles a frame (per eye); whole frame ${c.frame.without.draws} -> ${c.frame.with.draws} draws, ${c.frame.without.triangles} -> ${c.frame.with.triangles} tris`);
  writeFileSync(join(shots, 'costs.json'), JSON.stringify(costs, null, 2) + '\n');
  ok(errors.length === 0, 'no page errors overall', errors);
  await browser.close();
  server.close();
  process.exit(failed ? 1 : 0);
}
