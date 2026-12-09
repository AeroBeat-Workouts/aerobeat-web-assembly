// Gameplay transition sign (Derrick Dec 8 19:56): smooth V6 motion, and the sign sits behind the notes.
// 1. Placement/draw order: the sign is a gameplay-world quad beyond the note spawn (z −16.4), on the World layer
//    before the notes (painter order: notes do not write depth, so the later draw wins any overlap).
// 2. Motion: the sign is repainted on every frame the song clock moves, with exactly the clock's elapsed time
//    (no 20 fps quantisation), at full and slowed speed and across a 6 s schedule slot boundary (no restart).
// 3. Pixels: a note pinned in front of the sign's centre is actually visible in the frame (orange note pixels
//    appear over the opaque sign disc); the old kit-UI-layer sign painted over it.
// Shared by tools/e2e.mjs (flat + IWER VR); standalone: node design/menu-layouts/tools/sign-checks.mjs [--shot DIR]

/** In-page: start a premium Flow run on the play screen (lane changes off unless `lane`). */
export const START_RUN = (lane = 'off') => `(() => { const ml = window.__ml; Object.assign(ml.state, { account: 'premium', calibrated: true });
  ml.state.prefs.modifiers = { ...(ml.state.prefs.modifiers || {}), lane: '${lane}' }; window.__mlStart('daily'); })()`;

/** In-page: where the sign is and how it is drawn relative to the notes. */
export function signFacts() {
  const ml = window.__ml, w = window.__mlRun.world, s = w?.sign, scene = ml.menu.app.scene, cam = ml.menu.context.camera.camera;
  if (!s) return null;
  const idx = id => scene.layers.layerList.findIndex(l => l.id === id), name = id => scene.layers.getLayerById(id)?.name;
  const note = w.notes[0].e, smi = s.e.render.meshInstances[0], nmi = note.render.meshInstances[0];
  const ui = ml.kit.uiLayer;
  return { enabled: s.e.enabled && w.root.enabled, kind: s.kind, theme: s.theme, draws: s.draws, z: s.e.getPosition().z, spawnZ: w.spawnZ, farZ: w.farZ,
    rect: s.rect, layer: name(s.e.render.layers[0]), noteLayer: name(note.render.layers[0]),
    layerIndex: idx(s.e.render.layers[0]), noteLayerIndex: idx(note.render.layers[0]), uiIndex: idx(ui.id),
    drawOrder: smi.drawOrder, noteDrawOrder: nmi.drawOrder, depthWrite: smi.material.depthWrite || nmi.material.depthWrite,
    onCamera: cam.layers.includes(s.e.render.layers[0]),
    kitSign: [...ml.kit.items].some(i => i.alive && !i.removing && i.key === 'hud-sign'),
    score: (() => { const it = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'hud-score'); return it && { z: it.root.getPosition().z, y: it.root.getPosition().y }; })(),
    y: s.e.getPosition().y };
}
export const factsOk = f => Boolean(f?.enabled) && f.z < f.spawnZ - 1 && f.z < f.farZ && f.layerIndex >= 0 && f.onCamera
  && (f.layerIndex < f.noteLayerIndex || (f.layerIndex === f.noteLayerIndex && f.drawOrder < f.noteDrawOrder))
  && f.layerIndex < f.uiIndex && !f.depthWrite && !f.kitSign && f.draws > 0;

/** In-page: sample the sign over `frames` consecutive animation frames at clock speed `fast` (from run.t = `t0`). */
export function sampleMotion([frames, fast, t0]) {
  return new Promise(done => {
    const r = window.__mlRun, s = r.world.sign, keep = window.__mlFast;
    window.__mlFast = fast; if (t0 != null) r.t = t0;
    const rows = [];
    const app = window.__ml.menu.app;
    let n = -2;   // skip two frames (the clock and paint settle after the seek)
    // One row per rendered app frame (flat and XR: XR frames do not follow window.requestAnimationFrame).
    const f = () => {
      if (n++ >= 0) rows.push({ t: r.t, kind: s.drawn?.kind, start: s.drawn?.start, elapsed: s.drawn?.elapsed, drawnT: s.drawn?.t, draws: s.draws });
      if (n >= frames) { app.off('frameend', f); if (keep === undefined) delete window.__mlFast; else window.__mlFast = keep; done(rows); }
    };
    app.on('frameend', f);
  });
}
/** V6 animation phase (0..1) of a sign kind `e` seconds into its cue (kit defaults: flow/boxing 2.4 s, arrow 0.6 s,
 * stance 1 s one way, ping-pong). Same loop math as the kit's drawTransitionSign / the V6 preview. */
export function phaseOf(kind, e) {
  const d = { flow: 2.4, boxing: 2.4, left: 0.6, right: 0.6, stance: 1 }[kind];
  if (kind === 'stance') { const c = e % (2 * d), p = (c > d ? 2 * d - c : c) / d; return (1 - Math.cos(p * Math.PI)) / 2; }
  return (e % d) / d;
}
/** Motion verdict: every sampled frame painted the current clock exactly, elapsed advanced by the clock step (no
 * stale or quantised frames, no restart within one kind), and the phase step per frame stays within
 * max(1.5 × the clock step's phase, 0.01) (circular: the V6 loop wrap 1 → 0 counts as 0). */
export function motionVerdict(rows) {
  const steps = [], bad = [];
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i], dt = b.t - a.t;
    if (b.drawnT !== b.t) bad.push({ i, why: 'stale paint', t: b.t, drawnT: b.drawnT });
    if (a.kind !== b.kind) continue;   // a new cue kind starts from 0, as in V6
    const de = b.elapsed - a.elapsed;
    if (Math.abs(de - dt) > 1e-6) bad.push({ i, why: 'elapsed jump', dt, de });
    const d = { flow: 2.4, boxing: 2.4, left: 0.6, right: 0.6, stance: 1 }[b.kind];
    let dp = Math.abs(phaseOf(b.kind, b.elapsed) - phaseOf(a.kind, a.elapsed)); dp = Math.min(dp, 1 - dp);
    const limit = Math.max(1.5 * Math.abs(dt) / d, 0.01);
    steps.push(+dp.toFixed(4));
    if (dp > limit + 1e-9) bad.push({ i, why: 'phase step', dp, limit });
  }
  const moving = rows.filter((r, i) => i && r.t !== rows[i - 1].t).length;
  return { ok: rows.length > 5 && moving >= rows.length - 3 && !bad.length, frames: rows.length, moving, maxStep: Math.max(0, ...steps), bad: bad.slice(0, 4), kinds: [...new Set(rows.map(r => r.kind))] };
}

/** In-page: pin (or release) note 1 at the sign centre, on the note spawn plane, `size` m wide (a real note is
 * 0.24 m; the probe is larger so its pixels are countable in VR), and freeze the clock. */
export function pinNote([on, size]) {
  const r = window.__mlRun, ctx = window.__ml.kit.ctx, s = r.world.sign, n = r.world.notes[1];
  window.__mlFast = 0;
  if (!on) { r.noteProbe = null; n.e.enabled = false; return true; }
  const ray = ctx.rayAt(s.rect.x, s.rect.y), d = r.world.spawnZ / ray.z, p = ctx.worldAt(s.rect.x, s.rect.y, d);
  r.noteProbe = { x: p.x, y: p.y, z: p.z, size }; n.e.enabled = true;
  return r.noteProbe;
}
/** In-page: count note-orange (#FF8A5B) pixels in a PNG (base64). */
export async function orangePixels(b64) {
  const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  const c = new OffscreenCanvas(bmp.width, bmp.height), g = c.getContext('2d'); g.drawImage(bmp, 0, 0);
  const d = g.getImageData(0, 0, bmp.width, bmp.height).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i] > 215 && d[i + 1] > 105 && d[i + 1] < 175 && d[i + 2] > 55 && d[i + 2] < 125) n++;
  return n;
}
const shotB64 = async (page, path) => {
  let b;   // an XR frame can be caught blank: retry like shots.mjs
  for (let i = 0; i < 30; i++) { b = await page.screenshot(path ? { path } : {}); if (b.length > 30000) break; await page.waitForTimeout(80); }
  return b.toString('base64');
};
const frames = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));

/** Node side: note-over-sign pixel check on `page` (already on the play screen). `shot(name)` returns a PNG path or null. */
export async function noteOverSign(page, shot = () => null) {
  await page.evaluate(pinNote, [false, 1.0]); await frames(page); await page.waitForTimeout(300);
  const off = await page.evaluate(orangePixels, await shotB64(page, shot('note-hidden')));
  const at = await page.evaluate(pinNote, [true, 1.0]); await frames(page); await page.waitForTimeout(300);
  const on = await page.evaluate(orangePixels, await shotB64(page, shot('note-over-sign')));
  await page.evaluate(() => { const r = window.__mlRun; r.noteProbe = null; r.world.notes[1].e.enabled = true; delete window.__mlFast; });
  return { off, on, gained: on - off, at, ok: on - off >= 150 };
}

/** Node side: all three checks on `page` (play screen). Returns rows { name, ok, detail }. */
export async function runSignChecks(page, { shot } = {}) {
  const out = [];
  const facts = await page.evaluate(signFacts);
  out.push({ name: 'sign is a world quad beyond the note spawn, drawn before the notes', ok: factsOk(facts), detail: facts });
  // Flow (lane changes off): one kind across the 6 s slot boundary — it must keep its clock (no restart).
  for (const [label, fast, t0] of [['full speed across the 6 s slot boundary', 1, 5.5], ['slowed clock (x0.2)', 0.2, 1.0]]) {
    const v = motionVerdict(await page.evaluate(sampleMotion, [40, fast, t0]));
    out.push({ name: `sign animation advances smoothly, every frame (${label})`, ok: v.ok, detail: v });
  }
  const px = await noteOverSign(page, shot);
  out.push({ name: 'a note in front of the sign is drawn over it (orange note pixels visible over the sign disc)', ok: px.ok, detail: px });
  return out;
}

// ---- Standalone runner (flat 1600x1000 + IWER VR) ----------------------------------------------------------
if (import.meta.url === `file://${process.argv[1]}`) {
  const { readFileSync, mkdirSync } = await import('node:fs');
  const { serve, pw, GPU_ARGS, iwerPath } = await import('../../components/serve.mjs');
  const shotDir = process.argv.includes('--shot') ? process.argv[process.argv.indexOf('--shot') + 1] : null;
  if (shotDir) mkdirSync(shotDir, { recursive: true });
  const { server, url: base } = await serve(), url = base.replace('/components/', '/menu-layouts/') + '?review=home-v2&screen=home-v2&e2e=1';
  const browser = process.env.BROWSER_WS ? await pw.chromium.connect(process.env.BROWSER_WS) : await pw.chromium.launch({ args: GPU_ARGS });
  let failed = 0;
  const report = (mode, rows) => { for (const r of rows) { if (!r.ok) failed++; console.log(`  ${r.ok ? 'ok  ' : 'FAIL'} [${mode}] ${r.name}: ${JSON.stringify(r.detail)}`); } };
  const start = async (page, vr) => {
    await page.evaluate(js => (0, eval)(js), START_RUN('off'));
    if (vr) await page.evaluate(() => { window.__ml.state.input = 'vr'; });
    await page.waitForFunction(() => window.__ml.nav.current === 'play' && window.__mlRun.world?.sign?.e.enabled, null, { timeout: 10000 });
    await page.waitForTimeout(1200);
  };
  try {
    const page = await (await browser.newContext({ viewport: { width: 1600, height: 1000 } })).newPage();
    page.on('pageerror', e => { failed++; console.log(`  FAIL flat pageerror ${e.message}`); });
    await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
    await start(page, false);
    report('flat', await runSignChecks(page, { shot: n => shotDir && `${shotDir}/flat-${n}.png` }));
    if (shotDir) { await page.evaluate(() => { window.__mlRun.t = 1.2; window.__mlFast = 0; }); await frames(page); await page.screenshot({ path: `${shotDir}/flat-play.png` }); }

    const xc = await browser.newContext({ viewport: { width: 1280, height: 800 } }), xp = await xc.newPage();
    xp.on('pageerror', e => { failed++; console.log(`  FAIL vr pageerror ${e.message}`); });
    await xp.addInitScript({ content: readFileSync(iwerPath, 'utf8') + `;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
    await xp.goto(url, { waitUntil: 'load' }); await xp.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
    await xp.evaluate(() => { window.__ml.state.input = 'vr'; window.__ml.nav.refresh(); });
    await xp.waitForFunction(() => window.__ml.menu.xr.available, null, { timeout: 15000 }).catch(() => {});
    let entered = false;
    for (let attempt = 0; attempt < 3 && !entered; attempt++) {
      await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {}); await xp.waitForTimeout(400);
      const t = await xp.evaluate(() => { const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === 'v2-utility-mode'); const r = it && window.__ml.menu.hands.targetsOnScreen()[it.id]; return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; });
      if (t) { await xp.mouse.click(t.x, t.y); await xp.mouse.move(-10, -10); }
      entered = await xp.waitForFunction(() => window.__ml.menu.xr.active, null, { timeout: 8000 }).then(() => true).catch(() => false);
    }
    if (!entered) { failed++; console.log('  FAIL [vr] IWER VR did not start'); }
    else {
      // Same head pitch as the shots.mjs VR captures (6° down), so the sign sits in the frame.
      await xp.evaluate(() => { const q = window.__xrDevice.quaternion, a = -6 * Math.PI / 360; q.set(Math.sin(a), 0, 0, Math.cos(a)); });
      await start(xp, true);
      report('vr', await runSignChecks(xp, { shot: n => shotDir && `${shotDir}/vr-${n}.png` }));
      if (shotDir) { await xp.evaluate(() => { window.__mlRun.t = 1.2; window.__mlFast = 0; }); await frames(xp); await xp.screenshot({ path: `${shotDir}/vr-play.png` }); }
    }
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `sign checks: ${failed} failed` : 'sign checks: all ok');
  process.exit(failed ? 1 : 0);
}
