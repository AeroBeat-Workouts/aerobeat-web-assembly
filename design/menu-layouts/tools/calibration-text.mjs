// Calibration ring text (kit 041f466: calibrationPanel({ caption: false }) also drops the lock-burst "Locked!" pill).
// For every entry point — first run, Settings › Recalibrate, Pause › Recalibrate; webcam, and VR after a both-grip
// lock — no text is drawn inside the ring (the tpose-ring canvas and the ob-celebrate burst canvas over it) at idle
// or during the lock celebration (sampled at ~0.15 / 0.5 / 0.9 of the burst); "Calibrated!" is drawn below the
// ring; and Next (first run) or the return (Settings → Settings, Pause → Pause) still works.
// Shared by tools/e2e.mjs; standalone: node design/menu-layouts/tools/calibration-text.mjs [--shot DIR] [--vr-only]

/** Entry points: in-page setup JS, the expected follow-up, and whether it runs in VR (IWER, both grips). */
export const CALIBRATION_CASES = [
  { name: 'first run · webcam', setup: `Object.assign(window.__ml.state, { account: 'guest', input: 'webcam', calibrated: false, birthday: null, age: null, country: null }); window.__ml.nav.go('tpose', {});`, after: 'next' },
  { name: 'Settings › Recalibrate · webcam', setup: `Object.assign(window.__ml.state, { account: 'free', input: 'webcam', calibrated: true }); window.__ml.homeV2State.panel = 'settings'; window.__ml.nav.go('home-v2-calibration', { from: 'home-v2', fromParams: { panel: 'settings' } });`, after: 'home-v2' },
  { name: 'Pause › Recalibrate · webcam', setup: `Object.assign(window.__ml.state, { account: 'premium', input: 'webcam', calibrated: true }); window.__mlStart('daily', true); window.__ml.nav.go('pause', {}, {}); window.__ml.nav.go('pause-calibration', {}, {});`, after: 'pause' },
  { name: 'first run · VR', vr: true, setup: `Object.assign(window.__ml.state, { account: 'guest', input: 'vr', calibrated: false, birthday: null, age: null, country: null }); window.__ml.nav.go('tpose', {});`, after: 'next' },
  { name: 'Settings › Recalibrate · VR', vr: true, setup: `Object.assign(window.__ml.state, { account: 'free', input: 'vr', calibrated: true }); window.__ml.homeV2State.panel = 'settings'; window.__ml.nav.go('home-v2-calibration', { from: 'home-v2', fromParams: { panel: 'settings' } });`, after: 'home-v2' },
  { name: 'Pause › Recalibrate · VR', vr: true, setup: `Object.assign(window.__ml.state, { account: 'premium', input: 'vr', calibrated: true }); window.__mlStart('daily', true); window.__ml.nav.go('pause', {}, {}); window.__ml.nav.go('pause-calibration', {}, {});`, after: 'pause' },
];

/** In-page: install a fillText recorder keyed by canvas (each kit redraw makes a new canvas, so it is per frame). */
export function installRingTextHook() {
  if (window.__mlRingText) return;
  window.__mlRingText = new WeakMap();
  const fillText = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
    const rows = window.__mlRingText.get(this.canvas) ?? []; rows.push(String(text)); window.__mlRingText.set(this.canvas, rows);
    return fillText.call(this, text, ...args);
  };
}

/** In-page: watch the calibration screen until the burst has finished (or `ms` passes). Records the text drawn on the
 * ring and burst canvases at idle (first frame), and the burst samples nearest 0.15 / 0.5 / 0.9 of its progress;
 * the status line below the ring at lock; and where the status sits relative to the ring. */
export function watchRing(ms) {
  return new Promise(done => {
    const live = () => [...window.__ml.kit.items].filter(i => i.alive && !i.removing), find = k => live().find(i => i.key === k);
    const text = it => (it && window.__mlRingText.get(it.canvas)) || [];
    const end = performance.now() + ms, burstSamples = [];
    let idle = null, statusAtLock = null, geometry = null, sawBurst = false;
    const tick = () => {
      const ring = find('tpose-ring'), burst = find('ob-celebrate'), status = find('calibration-status');
      if (ring && !idle) idle = { ring: [...text(ring)], burst: burst?.hidden ? [] : [...text(burst)], status: [...text(status)], screen: window.__screen };
      if (burst && !burst.hidden && burst.burst > 0) {
        sawBurst = true;
        burstSamples.push({ p: burst.burst, ring: [...text(ring)], burst: [...text(burst)], done: Boolean(ring?.done) });
        if (!statusAtLock && status) {
          statusAtLock = [...text(status)];
          geometry = { ringBottom: ring.y + ring.w / 2, statusTop: status.y - status.h / 2, statusCx: status.x, ringCx: ring.x };
        }
      } else if (sawBurst) { finish(); return; }
      if (performance.now() < end) requestAnimationFrame(tick); else finish();
    };
    const finish = () => {
      const nearest = t => burstSamples.reduce((best, s) => !best || Math.abs(s.p - t) < Math.abs(best.p - t) ? s : best, null);
      done({ idle, sawBurst, frames: burstSamples.length, samples: [0.15, 0.5, 0.9].map(t => ({ at: t, ...(nearest(t) ?? {}) })),
        anyRingText: burstSamples.some(s => s.ring.length || s.burst.length), statusAtLock, geometry, screen: window.__screen });
    };
    requestAnimationFrame(tick);
  });
}
/** Pass rule: no ring/burst text at idle or at any burst frame (incl. the 3 samples), "Calibrated!" drawn below the ring. */
export function ringOk(r) {
  return Boolean(r?.idle) && r.idle.ring.length === 0 && r.idle.burst.length === 0 && r.sawBurst && !r.anyRingText
    && r.samples.every(s => Number.isFinite(s.p) && s.ring.length === 0 && s.burst.length === 0)
    && (r.statusAtLock ?? []).includes('Calibrated!') && r.geometry && r.geometry.statusTop >= r.geometry.ringBottom - 0.5
    && Math.abs(r.geometry.statusCx - r.geometry.ringCx) <= 1;
}

/** Node side: run one case on `page` (VR cases need an active IWER session); returns { ring, follow, ok }.
 * `shot(name)` (optional) is called at the lock moment for a screenshot. */
export async function runCalibrationCase(page, c, { shot } = {}) {
  await page.evaluate(js => { window.__ml.kit.hideTip?.(); (0, eval)(js); }, c.setup);
  const grip = (hand, v) => page.evaluate(([hand, v]) => window.__xrDevice.controllers[hand].updateButtonValue('squeeze', v), [hand, v]);
  const watching = page.evaluate(watchRing, 15000);
  if (c.vr) { await page.waitForTimeout(600); await grip('left', 1); await grip('right', 1); }
  if (shot) {
    // Screenshot as the burst starts (the lock moment).
    await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'ob-celebrate' && !i.hidden && i.burst > 0.1), null, { timeout: 12000 }).catch(() => {});
    await shot(c.name);
  }
  const ring = await watching;
  let follow;
  if (c.after === 'next') {
    await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'ob-next' && !i.disabled), null, { timeout: 5000 }).catch(() => {});
    const before = await page.evaluate(() => window.__screen);
    // Next via its real projected target (as a click), then where it goes.
    const t = await page.evaluate(() => { const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'ob-next' && !i.disabled); const r = it && window.__ml.menu.hands.targetsOnScreen()[it.id]; return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; });
    if (t && !c.vr) { await page.mouse.click(t.x, t.y); await page.mouse.move(-10, -10); }
    else if (t) await page.evaluate(() => window.__ml.select('ob-next'));
    await page.waitForFunction(b => window.__screen !== b, before, { timeout: 5000 }).catch(() => {});
    follow = { nextEnabled: Boolean(t), from: before, to: await page.evaluate(() => window.__screen) };
    follow.ok = follow.nextEnabled && follow.from === 'tpose' && follow.to !== 'tpose';
  } else {
    await page.waitForFunction(w => window.__screen === w, c.after, { timeout: 6000 }).catch(() => {});
    follow = { to: await page.evaluate(() => window.__screen), want: c.after };
    follow.ok = follow.to === c.after;
  }
  if (c.vr) { await grip('left', 0); await grip('right', 0); }
  return { name: c.name, ring, follow, ok: ringOk(ring) && follow.ok };
}

// ---- Standalone runner ----------------------------------------------------------------------------
if (import.meta.url === `file://${process.argv[1]}`) {
  const { readFileSync, mkdirSync } = await import('node:fs');
  const { serve, pw, GPU_ARGS, iwerPath } = await import('../../components/serve.mjs');
  const shotDir = process.argv.includes('--shot') ? process.argv[process.argv.indexOf('--shot') + 1] : null;
  if (shotDir) mkdirSync(shotDir, { recursive: true });
  const { server, url: base } = await serve(), url = base.replace('/components/', '/menu-layouts/') + '?review=home-v2&screen=home-v2&e2e=1';
  const browser = process.env.BROWSER_WS ? await pw.chromium.connect(process.env.BROWSER_WS) : await pw.chromium.launch({ args: GPU_ARGS });
  let failed = 0;
  const report = r => { if (!r.ok) failed++; console.log(`  ${r.ok ? 'ok  ' : 'FAIL'} ${r.name}: ${JSON.stringify({ follow: r.follow, idle: r.ring?.idle, samples: r.ring?.samples?.map(s => ({ at: s.at, p: s.p && Math.round(s.p * 100) / 100, ring: s.ring, burst: s.burst })), frames: r.ring?.frames, status: r.ring?.statusAtLock, geometry: r.ring?.geometry })}`); };
  const file = n => `${shotDir}/${n.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`;
  try {
    if (!process.argv.includes('--vr-only')) {
      const page = await (await browser.newContext({ viewport: { width: 1600, height: 1000 } })).newPage();
      page.on('pageerror', e => { failed++; console.log(`  FAIL page error: ${e.message}`); });
      await page.addInitScript(installRingTextHook);
      await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
      for (const c of CALIBRATION_CASES.filter(c => !c.vr)) report(await runCalibrationCase(page, c, { shot: shotDir && (n => page.screenshot({ path: file(n) })) }));
      await page.context().close();
    }
    const xc = await browser.newContext({ viewport: { width: 1280, height: 800 } }), xp = await xc.newPage();
    xp.on('pageerror', e => { failed++; console.log(`  FAIL vr page error: ${e.message}`); });
    await xp.addInitScript(installRingTextHook);
    await xp.addInitScript({ content: readFileSync(iwerPath, 'utf8') + `;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
    await xp.goto(url, { waitUntil: 'load' }); await xp.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
    await xp.evaluate(() => { window.__ml.state.input = 'vr'; window.__ml.homeV2State.panel = 'home'; window.__ml.nav.go('home-v2', { panel: 'home' }); });
    await xp.waitForFunction(() => window.__ml.menu.xr.available, null, { timeout: 15000 }).catch(() => {});
    let entered = false;
    for (let attempt = 0; attempt < 3 && !entered; attempt++) {
      await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {}); await xp.waitForTimeout(400);
      const t = await xp.evaluate(() => { const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === 'v2-utility-mode'); const r = it && window.__ml.menu.hands.targetsOnScreen()[it.id]; return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; });
      if (t) { await xp.mouse.click(t.x, t.y); await xp.mouse.move(-10, -10); }
      entered = await xp.waitForFunction(() => window.__ml.menu.xr.active, null, { timeout: 8000 }).then(() => true).catch(() => false);
    }
    report({ name: 'IWER VR entered', ok: entered, follow: { entered } });
    if (entered) for (const c of CALIBRATION_CASES.filter(c => c.vr)) report(await runCalibrationCase(xp, c, { shot: shotDir && (n => xp.screenshot({ path: file(n) })) }));
    await xc.close();
  } finally { await browser.close().catch(() => {}); server.close(); }
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
}
