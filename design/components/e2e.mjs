// End-to-end check of the component gallery (exit 1 on any failure or page error):
//   - the page loads (both themes, the runtime, the registry) and lists every registry entry;
//   - every entry builds, switches through all its states, takes its action, and is disposed when
//     the next one is selected, with no page errors and no leaked poppables or spinnables;
//   - the theme kit's four entries (snow particles, snow draw surface, aurora, fireworks) build on the
//     runtime's theme context, open on the night backdrop with the far clip >= 650 m for the sky ones;
//     a real mouse drag draws in the snow (draw verb) and a real click on open sky launches a firework
//     (launch verb);
//   - no real names or cover art on the page: the hidden menu and every component use generic content;
//   - the frutiger-aero bubble pops on a real mouse click and the glass shape spins on a real mouse
//     flick through the runtime's spin verb;
//   - Enter VR works under IWER (emulated Quest 3): local-floor, eye 1.6 m, the component 1.75 m in
//     front; the thumbstick and the trigger on the side arrows step between components; Exit VR.
//   flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node design/components/e2e.mjs
import { readFileSync } from 'node:fs';
import { serve, pw, GPU_ARGS, iwerPath } from './serve.mjs';

const PUBLIC = process.argv[2]; // e.g. https://www.aerobeat-workouts.com/review/components/index.html
const { server, url } = PUBLIC ? { server: { close() {} }, url: PUBLIC } : await serve();
const browser = await pw.chromium.launch({ args: GPU_ARGS });
let failed = false;
const ok = (cond, label, detail = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${label}${detail ? ': ' + detail : ''}`); if (!cond) failed = true; };
const errorsOf = (page) => { const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); return errs; };

// --- flat -----------------------------------------------------------------------------------
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const errs = errorsOf(page);
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => window.__galleryReady === true, null, { timeout: 90000 }).catch(() => {});
ok(await page.evaluate(() => window.__galleryReady === true), 'page loads (gallery ready)');
const entries = await page.evaluate(() => window.__gallery.entries);
const listed = await page.locator('#list .item').count();
ok(entries.length >= 25 && listed === entries.length, `the list shows every registry entry`, `${listed} of ${entries.length}`);
const KIT = ['snow-particles', 'snow-draw-surface', 'aurora', 'fireworks'];
ok(KIT.every((id) => entries.some((e) => e.id === id && e.view)), 'the four theme kit entries are in the registry', entries.filter((e) => e.group === 'Theme kit').map((e) => e.id).join(', '));
ok(entries.some((e) => e.id === 'aqua-floor') && entries.some((e) => e.id === 'aero-floor'), 'floor entries: aqua glass disc and the aero placeholder (TODO)');
const content = await page.evaluate(() => { const c = window.__gallery.menu.context; return { covers: [...document.querySelectorAll('img')].length, data: typeof window.AEROBEAT_PROTOTYPE }; });
ok(content.data === 'undefined', 'generic content: the prototype playlist data (real names, covers) is not loaded', JSON.stringify(content));
const verbCount = () => page.evaluate(() => { const v = window.__gallery.menu.verbs; return { pop: v.poppables.length, spin: v.spinnables.length, draw: v.surfaces.length, launch: v.skies.length }; });
const baseline = await verbCount();
const designFar = await page.evaluate(() => window.__gallery.current().farClip);
for (const e of entries) {
  const before = errs.length;
  await page.locator(`#list .item[data-id="${e.id}"]`).click();
  await page.waitForTimeout(150);
  for (const s of e.states) { await page.locator(`#states button[data-state="${s}"]`).click(); await page.waitForTimeout(120); }
  if (await page.locator('#action').isVisible()) { await page.locator('#action').click(); await page.waitForTimeout(200); }
  const st = await page.evaluate(() => ({ cur: window.__gallery.current(), errors: window.__gallery.errors.length, approval: document.getElementById('approval').textContent }));
  ok(st.cur.id === e.id && st.cur.state === e.states.at(-1) && errs.length === before && st.errors === 0 && st.approval.includes(e.id === 'aero-floor' ? 'TODO' : 'candidate'),
    `${e.id}: builds, ${e.states.length} states, approval line`, errs.slice(before).join(' | '));
  if (KIT.includes(e.id)) ok(st.cur.backdrop === 'night' && (!['aurora', 'fireworks'].includes(e.id) || st.cur.farClip >= 650), `${e.id}: night backdrop${['aurora', 'fireworks'].includes(e.id) ? ', far clip >= 650 m' : ''}`, `${st.cur.backdrop}, far ${st.cur.farClip} m`);
}
await page.evaluate(() => window.__gallery.select('aero-hero'));
const after = await verbCount();
ok(JSON.stringify(after) === JSON.stringify(baseline), 'every entry disposed: no leaked poppables, spinnables, draw surfaces or skies', JSON.stringify({ baseline, after }));
const farAfter = await page.evaluate(() => window.__gallery.current().farClip);
ok(farAfter === designFar, 'far clip back to the design value after the sky entries', `${farAfter} m`);

// the aqua floor is the theme's own floor module (a disc 1.0 m in radius at the origin, top at the sea)
await page.evaluate(() => window.__gallery.select('aqua-floor'));
await page.waitForTimeout(300);
const fl = await page.evaluate(() => { const i = window.__gallery.instance(), p = i.root.getPosition(); return { floor: i.floor ?? null, error: i.error ?? null, at: [p.x, p.y, p.z], meshes: i.root.find((e) => Boolean(e.render)).length }; });
ok(fl.floor?.radius === 1 && fl.at.every((v) => Math.abs(v) < 1e-6) && fl.meshes >= 2, 'aqua floor: the theme floor.build (glass disc and rim) at the origin', JSON.stringify(fl));
// theme kit: a real mouse drag across the draw area draws a groove (the runtime's draw verb)
await page.evaluate(() => window.__gallery.select('snow-draw-surface', 'clean'));
await page.waitForTimeout(400);
const area = await page.evaluate(() => {
  const a = window.__gallery.instance().area, cam = window.__gallery.menu.context.camera.camera, pc = window.__gallery.menu.context.pc;
  const p = (x, z) => { const v = cam.worldToScreen(new pc.Vec3(x, 0, z)); return [v.x, v.y]; };
  return { a: p(a.cx - a.w * 0.3, a.cz), b: p(a.cx + a.w * 0.3, a.cz), ink: window.__gallery.instance().ink() };
});
await page.mouse.move(...area.a); await page.mouse.down(); await page.mouse.move(...area.b, { steps: 12 }); await page.mouse.up();
await page.waitForTimeout(200);
const drawn = await page.evaluate(() => ({ strokes: window.__gallery.instance().strokes, ink: window.__gallery.instance().ink() }));
ok(drawn.strokes === 1 && drawn.ink > area.ink, 'snow draw surface: a real mouse drag draws one groove (draw verb)', JSON.stringify(drawn));
// theme kit: a real click on open sky launches a firework (the runtime's launch verb)
await page.evaluate(() => window.__gallery.select('fireworks', 'loop+launch'));
await page.waitForTimeout(400);
await page.mouse.click(1200, 160);
await page.waitForTimeout(150);
const fw = await page.evaluate(() => ({ launched: window.__gallery.instance().launched, live: window.__gallery.instance().live }));
ok(fw.launched === 1 && fw.live >= 1, 'fireworks: a real click on open sky launches a burst (launch verb)', JSON.stringify(fw));

// a real click on the aero bubble pops it (the runtime's pop verb)
await page.evaluate(() => window.__gallery.select('aero-bubble', 'idle'));
await page.waitForTimeout(300);
const bub = await page.evaluate(() => { const v = window.__gallery.menu.verbs.poppables.at(-1), p = window.__gallery.menu.context.camera.camera.worldToScreen(v.entity.getPosition()); return { x: p.x, y: p.y, enabled: v.enabled }; });
await page.mouse.click(bub.x, bub.y);
await page.waitForTimeout(80);
const popped = await page.evaluate(() => window.__gallery.menu.verbs.poppables.at(-1).enabled);
ok(bub.enabled && !popped, 'aero bubble: a real mouse click on it pops it', JSON.stringify(bub));

// a real mouse flick spins the glass shape (the runtime's spin verb)
await page.evaluate(() => window.__gallery.select('aqua-spinner', 'at rest'));
await page.waitForTimeout(300);
const sp = await page.evaluate(() => { const v = window.__gallery.menu.verbs.spinnables.at(-1), p = window.__gallery.menu.context.camera.camera.worldToScreen(v.entity.getPosition()); return { x: p.x, y: p.y }; });
await page.mouse.move(sp.x - 60, sp.y); await page.mouse.down();
await page.mouse.move(sp.x + 90, sp.y, { steps: 6 });
await page.mouse.up();
await page.waitForTimeout(30);
const w = await page.evaluate(() => window.__gallery.menu.verbs.spinnables.at(-1).angularVelocity);
ok(Math.abs(w[1]) > 0.3, 'glass shape: a real mouse flick spins it (runtime spin verb)', `angular velocity y ${w[1].toFixed(2)} rad/s`);
await page.close();

// --- VR ---------------------------------------------------------------------------------------
const vr = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const verrs = errorsOf(vr);
await vr.addInitScript({ content: readFileSync(iwerPath, 'utf8') + `
  ;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
await vr.goto(url + '?id=aero-hero', { waitUntil: 'load' });
await vr.waitForFunction(() => window.__galleryReady === true, null, { timeout: 90000 });
await vr.waitForFunction(() => !document.getElementById('vr').hidden, null, { timeout: 15000 }).catch(() => {});
ok(await vr.locator('#vr').isVisible(), 'Enter VR button shown (immersive VR available)');
await vr.locator('#vr').click();
await vr.waitForFunction(() => window.__gallery.menu.xr.active, null, { timeout: 15000 }).catch(() => {});
await vr.waitForTimeout(500);
const pose = await vr.evaluate(() => {
  const m = window.__gallery.menu, cam = m.context.camera.getPosition(), st = window.__gallery.stage.getPosition();
  return { active: m.xr.active, space: m.xr.space, eye: cam.y, dist: Math.hypot(st.x - cam.x, st.z - cam.z), y: st.y, label: document.getElementById('vr').textContent };
});
ok(pose.active && pose.space === 'local-floor', 'VR session presenting, local-floor', JSON.stringify(pose));
ok(Math.abs(pose.eye - 1.6) < 0.02 && Math.abs(pose.dist - 1.75) < 0.02 && Math.abs(pose.y - 1.6) < 0.01, 'eye 1.6 m, component 1.75 m in front at eye height', `eye ${pose.eye.toFixed(2)} m, ${pose.dist.toFixed(2)} m`);
const cur = () => vr.evaluate(() => window.__gallery.current());
// thumbstick right, then back to centre: next component
const stick = (x, y) => vr.evaluate(([a, b]) => window.__xrDevice.controllers.right.updateAxes('thumbstick', a, b), [x, y]);
await stick(1, 0); await vr.waitForTimeout(250); await stick(0, 0); await vr.waitForTimeout(250);
ok((await cur()).id === entries[1].id, 'thumbstick right: next component', (await cur()).id);
await stick(0, 1); await vr.waitForTimeout(250); await stick(0, 0); await vr.waitForTimeout(250);
ok((await cur()).state === entries[1].states[1], 'thumbstick down: next state', (await cur()).state);
// aim the right controller at an arrow and pull the trigger
async function aimAt(which) {
  await vr.evaluate((w) => {
    const g = window.__gallery, dev = window.__xrDevice, c = dev.controllers.right, R = g.menu.context.camera.parent.getPosition(), head = dev.position;
    c.position.set(head.x + 0.15, head.y - 0.3, head.z - 0.2);
    const o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z };
    const t = (w === 'label' ? g.vr.label : g.vr.arrows[w === 'prev' ? 0 : 1]).getPosition();
    let d = { x: t.x - o.x, y: t.y - o.y, z: t.z - o.z }; const L = Math.hypot(d.x, d.y, d.z); d = { x: d.x / L, y: d.y / L, z: d.z / L };
    let q = [d.y, -d.x, 0, 1 - d.z]; const n = Math.hypot(...q); q = q.map((v) => v / n);
    c.quaternion.set(q[0], q[1], q[2], q[3]);
  }, which);
  await vr.waitForTimeout(200);
}
const trigger = async () => { await vr.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 1)); await vr.waitForTimeout(150); await vr.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 0)); await vr.waitForTimeout(200); };
await aimAt('next'); await trigger();
ok((await cur()).id === entries[2].id, 'trigger on the right arrow: next component', (await cur()).id);
await aimAt('prev'); await trigger(); await trigger();
ok((await cur()).id === entries[0].id, 'trigger on the left arrow (twice): back to the first', (await cur()).id);
await aimAt('label'); await trigger();
ok((await cur()).state === entries[0].states[1], 'trigger on the label: next state', (await cur()).state);
// step through every component in VR with the thumbstick: each builds without errors
const vbefore = verrs.length;
for (let i = 0; i < entries.length; i++) { await stick(1, 0); await vr.waitForTimeout(120); await stick(0, 0); await vr.waitForTimeout(120); }
ok((await cur()).id === entries[0].id && verrs.length === vbefore && (await vr.evaluate(() => window.__gallery.errors.length)) === 0, `thumbstick through all ${entries.length} components in VR and round again, no errors`, verrs.slice(vbefore).join(' | '));
await vr.locator('#vr').dispatchEvent('click');
await vr.waitForFunction(() => !window.__gallery.menu.xr.active, null, { timeout: 10000 }).catch(() => {});
ok(!(await vr.evaluate(() => window.__gallery.menu.xr.active)), 'Exit VR: session ended');
await vr.close();

await browser.close(); server.close();
const all = [...errs, ...verrs];
ok(all.length === 0, 'no page errors', all.join(' | '));
process.exit(failed ? 1 : 0);
