// Rule 6 input-timing probes (webcam hold, XR trigger), shared by tools/e2e.mjs and the standalone runner below.
// Both measure the INPUT DECISION (when hands.js calls the target's onSelect), not frame/render latency, so a
// software-GPU host (Spark, ~10–20 fps) reports the same decision as a real GPU.
//   standalone: node design/menu-layouts/tools/input-timing.mjs [--runs N]   (via spark-run.sh; BROWSER_WS honoured)

/** In-page (page.evaluate): two simulated webcam wrists dwell on `key`. Returns null when it is not on screen.
 * selectedAt: ms from the wrists landing to hands.js calling the target's onSelect. at200: the screen 200 ms in.
 * bump: max of the target's inner scale (kit: 1 + 0.06 × clamp((arm − 0.8) / 0.2)) over every requestAnimationFrame
 * sample across the hold AND one sample inside the onSelect wrapper, taken before the kit's select handler runs (the
 * visible "bump before the click"; the handler's own 1.06 select scale is never counted). The extra sample covers a
 * software-GPU frame stride (~80 ms) that can skip the last ~100 ms ramp. */
export async function webcamHoldProbe(key) {
  const ml = window.__ml, hands = ml.menu.hands, it = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
  const r = it && hands.targetsOnScreen()[it.id];
  if (!r) return null;
  const target = hands.targets.find(t => t.name === it.id), select = target.onSelect;
  const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, start = performance.now(), samples = [];
  let at200 = null, selectAt = null, preSelect = null;
  target.onSelect = input => {
    if (selectAt === null) { selectAt = performance.now() - start; preSelect = it.inner.getLocalScale().x; }
    return select(input);
  };
  hands.setWrists([{ x: x - 24, y }, { x: x + 24, y }]);
  try {
    await new Promise(done => {
      const f = () => {
        const dt = performance.now() - start;
        if (selectAt === null && it.alive && !it.removing) samples.push({ dt, fill: it.holdProgress ?? 0, scale: it.inner.getLocalScale().x });
        if (at200 === null && dt >= 200) at200 = window.__screen;
        if (window.__screen !== 'home-v2' || dt > 3000) done(); else requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    });
  } finally { target.onSelect = select; hands.setWrists(null); }
  // Why a hold never armed (diagnostic only): the native target and kit part gates the hold depends on.
  const gate = { targetDisabled: Boolean(target.disabled), blocked: it.target?.blocked, live: it.target?.live, partDisabled: Boolean(it.disabled),
    show: it.show, want: it.want, input: hands.input, inRects: Boolean(hands.targetsOnScreen()[it.id]) };
  return { at200, selectedAt: selectAt, gate, screen: window.__screen, maxFill: Math.max(0, ...samples.map(s => s.fill)),
    partial: samples.some(s => s.fill > 0.05 && s.fill < 0.95), frameBump: Math.max(1, ...samples.map(s => s.scale)), preSelect,
    bump: Math.max(1, preSelect ?? 1, ...samples.map(s => s.scale)),
    frames: samples.length, frameMs: samples.length > 1 ? Math.round((samples.at(-1).dt - samples[0].dt) / (samples.length - 1)) : null,
    tracking: hands.tracking };
}
/** Node side (page = a Playwright page on Home v2): hold the persistent top-bar `key`, go back Home on the SAME page
 * (the shared bar keeps its registration), hold again. Product bug fixed in src/menu/hands.js (both copies): a
 * completed hold left the target "consumed" after the wrists dropped out, so the second hold never armed. */
export async function repeatHoldProbe(page, key) {
  const home = async () => {
    await page.evaluate(() => window.__ml.nav.go('home-v2', { panel: 'home' }));
    await page.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(400);
  };
  await home();
  const first = await page.evaluate(webcamHoldProbe, key);
  await home();
  const second = await page.evaluate(webcamHoldProbe, key);
  return { first, second };
}
/** Hold rule on every run (and for the repeat hold): not selected at 200 ms, the fill progresses past 0.8, a drawn
 * bump had started before the click (> 1.0), and it selects after ~HOLD_MS. */
export const holdBaseOk = h => Boolean(h) && h.at200 === 'home-v2' && h.partial && h.maxFill > 0.8 && h.bump > 1.0
  && h.screen === 'home-v2-audio' && Number.isFinite(h.selectedAt) && h.selectedAt >= 450 && !h.tracking;
/** Frame interval (ms) below which the full drawn bump (>= 1.03) is asserted: a hardware GPU. On a software GPU
 * (Spark, ~80 ms frames) the frame before the click often lands while the kit's smoothed bump is still ramping. */
export const FAST_FRAME_MS = 30;
/** The main hold's full drawn-bump check applies (frames measured fast enough). */
export const fullBumpApplies = h => Number.isFinite(h?.frameMs) && h.frameMs < FAST_FRAME_MS;
export const repeatHoldOk = h => holdBaseOk(h);
/** Pass rule for the main hold: holdBaseOk, plus bump >= 1.03 when the measured frame interval is < FAST_FRAME_MS. */
export const webcamHoldOk = h => holdBaseOk(h) && (!fullBumpApplies(h) || h.bump >= 1.03);
/** One-line note for logs: whether the 1.03 drawn-bump check ran, and the bump/frame figures. */
export const bumpNote = h => !h ? 'no hold' : fullBumpApplies(h) ? `full bump check ran (frame ${h.frameMs} ms): bump ${h.bump.toFixed(3)} >= 1.03`
  : `full bump check skipped: frame ${h.frameMs} ms >= ${FAST_FRAME_MS} (software GPU); drawn bump ${h.bump.toFixed(3)}`;

/** In-page (page.evaluate, IWER XR session, controller already aimed at `key`): press the right trigger once.
 * elapsed: ms from the PlayCanvas xr.input 'selectstart' event to hands.js calling the target's onSelect. The
 * emulator's delivery delay before selectstart and the next screen's build/render both fall outside it. */
export async function xrPressProbe(key) {
  const ml = window.__ml, it = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
  const hover = Boolean(it.target?.hover), n = window.__screenLog.length, xr = ml.menu.xr, selects0 = xr.selects, start = performance.now();
  const target = ml.menu.hands.targets.find(t => t.name === it.id), select = target.onSelect, input = ml.menu.app.xr.input;
  let arm = 0, pressAt = null, selectAt = null;
  const frameTimes = [];
  const onStart = () => { pressAt ??= performance.now(); };
  input.on('selectstart', onStart);
  target.onSelect = how => { selectAt ??= performance.now(); return select(how); };
  try {
    window.__xrDevice.controllers.right.updateButtonValue('trigger', 1);
    await new Promise(done => { const f = () => { arm = Math.max(arm, it.target?.arm ?? 0); frameTimes.push(performance.now());
      window.__screen !== 'home-v2' || performance.now() - start > 2000 ? done() : requestAnimationFrame(f); }; requestAnimationFrame(f); });
    // A few more frames after navigation so short presses still yield a frame-interval measurement.
    for (let n = 0; n < 4; n++) await new Promise(r => requestAnimationFrame(() => { frameTimes.push(performance.now()); r(); }));
  } finally { input.off('selectstart', onStart); target.onSelect = select; }
  const elapsed = pressAt === null || selectAt === null ? Infinity : selectAt - pressAt;
  await new Promise(r => setTimeout(r, 300));
  window.__xrDevice.controllers.right.updateButtonValue('trigger', 0);
  await new Promise(r => setTimeout(r, 300));
  const gaps = frameTimes.slice(1).map((t, i) => t - frameTimes[i]).sort((a, b) => a - b);
  const frameMs = gaps.length ? Math.round(gaps[Math.floor(gaps.length / 2)]) : null;   // median rAF interval
  return { hover, elapsed, frameMs, pressed: pressAt !== null, selected: selectAt !== null, arm, presses: xr.selects - selects0,
    screen: window.__screen, log: window.__screenLog.slice(n), input: ml.menu.hands.input };
}
/** XR latency limit: 200 ms when frames are fast (< FAST_FRAME_MS, hardware GPU); otherwise 3 measured frame
 * intervals (selectstart lands in the WebXR input step and hands.js sees the press on a following frame update). */
export const xrLimit = p => Number.isFinite(p?.frameMs) && p.frameMs < FAST_FRAME_MS ? 200 : 3 * (p?.frameMs ?? Infinity);
/** Pass rule for xrPressProbe: selectstart → onSelect within xrLimit, no hold, exactly one press and one navigation. */
export const xrPressOk = p => Boolean(p) && p.hover && p.screen === 'home-v2-audio' && (p.frameMs < FAST_FRAME_MS ? p.elapsed < 200 : p.elapsed <= xrLimit(p))
  && p.arm === 0 && p.presses === 1 && p.log.length === 1 && p.input === 'xr';
/** One-line note for logs: which XR limit applied and the measured value. */
export const xrNote = p => !p ? 'no press' : `selectstart → onSelect ${Math.round(p.elapsed)} ms, frame ${p.frameMs} ms: `
  + (p.frameMs < FAST_FRAME_MS ? 'limit 200 ms (hardware GPU)' : `limit 3 frames = ${xrLimit(p)} ms (software GPU)`);

/** In-page: aim the IWER right controller's ray at `key` (world position). Returns false when it has no target. */
export function aimController(key) {
  const ml = window.__ml, dev = window.__xrDevice, it = [...ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === key);
  if (!it?.target) return false;
  const c = dev.controllers.right, R = ml.menu.context.camera.parent.getPosition(), head = dev.position;
  c.position.set(head.x + 0.15, head.y - 0.3, head.z - 0.2);
  const t = it.root.getPosition(), o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z };
  const L = Math.hypot(t.x - o.x, t.y - o.y, t.z - o.z), d = [(t.x - o.x) / L, (t.y - o.y) / L, (t.z - o.z) / L];
  const q = [d[1], -d[0], 0, 1 - d[2]], n = Math.hypot(...q);
  c.quaternion.set(...q.map(v => v / n));
  return true;
}

// ---- Standalone runner: only these two checks, N times each, on the Home v2 Sound utility ----------------
if (import.meta.url === `file://${process.argv[1]}`) {
  const { readFileSync } = await import('node:fs');
  const { serve, pw, GPU_ARGS, iwerPath } = await import('../../components/serve.mjs');
  const { showFixture } = await import('./legibility.mjs');
  const runs = Number(process.argv[process.argv.indexOf('--runs') + 1]) || 3;
  const { server, url: base } = await serve(), url = base.replace('/components/', '/menu-layouts/') + '?review=home-v2&screen=home-v2&e2e=1';
  const browser = process.env.BROWSER_WS ? await pw.chromium.connect(process.env.BROWSER_WS) : await pw.chromium.launch({ args: GPU_ARGS });
  let failed = 0;
  const report = (name, pass, r) => { if (!pass) failed++; console.log(`  ${pass ? 'ok  ' : 'FAIL'} ${name}: ${JSON.stringify(r)}`); };
  const home = async page => {
    await page.evaluate(() => {
      Object.assign(window.__ml.state, { account: 'free', input: 'webcam', calibrated: true });
      Object.assign(window.__ml.homeV2State, structuredClone(window.__mlV2Seed), { navOption: 'a', view: 'three-rows', narrow: 'tabs', bodyX: 0, panel: 'home', tab: 'workouts', community: 'friends', feed: 'ready' });
      window.__ml.nav.go('home-v2', {});
    });
    await page.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(400);
  };
  try {
    // A fresh page per hold run, then a same-page repeat hold on the persistent bar button.
    const flat = await (await browser.newContext({ viewport: { width: 1600, height: 1000 } })).newPage();
    flat.on('pageerror', e => console.log(`  page error: ${e.message}`)); flat.on('console', m => { if (m.type() === 'error') console.log(`  console error: ${m.text()}`); });
    for (let i = 0; i < runs; i++) {
      await flat.goto(url, { waitUntil: 'load' }); await flat.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
      await home(flat); const h = await flat.evaluate(webcamHoldProbe, 'v2-utility-sound'); report(`webcam hold #${i + 1}`, webcamHoldOk(h), h);
      console.log(`  info webcam hold #${i + 1}: ${bumpNote(h)}`);
    }
    // Same page, same persistent bar button: the second hold must arm and select too.
    await home(flat); const rep = await repeatHoldProbe(flat, 'v2-utility-sound');
    report('same-page repeat hold: first', repeatHoldOk(rep.first), rep.first);
    report('same-page repeat hold: second arms and selects again', repeatHoldOk(rep.second), rep.second);
    const xc = await browser.newContext({ viewport: { width: 1280, height: 800 } }), xp = await xc.newPage();
    await xp.addInitScript({ content: readFileSync(iwerPath, 'utf8') + `;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
    await xp.goto(url, { waitUntil: 'load' }); await xp.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
    await showFixture(xp, 'home'); await xp.evaluate(() => { window.__ml.state.input = 'vr'; window.__ml.nav.refresh(); });
    await xp.waitForFunction(() => window.__ml.menu.xr.available, null, { timeout: 15000 }).catch(() => {});
    let entered = false;
    for (let attempt = 0; attempt < 3 && !entered; attempt++) {
      await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {}); await xp.waitForTimeout(400);
      const t = await xp.evaluate(() => { const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === 'v2-utility-mode'); const r = it && window.__ml.menu.hands.targetsOnScreen()[it.id]; return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; });
      if (t) { await xp.mouse.click(t.x, t.y); await xp.mouse.move(-10, -10); }
      entered = await xp.waitForFunction(() => window.__ml.menu.xr.active, null, { timeout: 8000 }).then(() => true).catch(() => false);
    }
    report('IWER VR entered', entered, { entered });
    if (entered) for (let i = 0; i < runs; i++) {
      await showFixture(xp, 'home');
      await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {}); await xp.waitForTimeout(400);
      const aimed = await xp.evaluate(aimController, 'v2-utility-sound');
      await xp.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'v2-utility-sound' && i.target?.hover), null, { timeout: 5000 }).catch(() => {});
      const p = aimed && await xp.evaluate(xrPressProbe, 'v2-utility-sound');
      report(`XR trigger #${i + 1}`, xrPressOk(p), p);
      console.log(`  info XR trigger #${i + 1}: ${xrNote(p)}`);
    }
  } finally { await browser.close().catch(() => {}); server.close(); }
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
}
