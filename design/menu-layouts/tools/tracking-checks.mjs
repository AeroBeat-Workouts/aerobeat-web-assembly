// Preshell body-tracking flow (Derrick Dec 9 11:13 + 11:34): choosing Webcam starts the (mock) MediaPipe load; after
// camera permission the shared Calibration tracking view shows the live feed, guidance and the load's progress ring;
// ready shows soft framing info that never gates Next; Next goes to the T-pose; a load that is already ready skips
// the view; a failed load shows its error and Retry restarts it. Flat 1600x1000 and phone 390x844.
// Shared by tools/e2e.mjs; standalone: node design/menu-layouts/tools/tracking-checks.mjs
//
// FAKE_CAMERA: a test-only stand-in webcam (a canvas stream of a swaying figure) used when the browser has no camera
// device (the Spark launch has no fake-media flags). Pages opt in with window.__mlFakeCamera = true; a real or
// Chromium fake camera is used when one exists.
export const FAKE_CAMERA = `(() => {
  const md = navigator.mediaDevices; if (!md?.getUserMedia) return;
  const real = md.getUserMedia.bind(md);
  const fake = () => {
    const c = document.createElement('canvas'); c.width = 640; c.height = 480; const g = c.getContext('2d');
    const paint = () => { const t = performance.now() / 1000, sway = Math.sin(t * 2) * 30;
      const bg = g.createLinearGradient(0, 0, 0, 480); bg.addColorStop(0, '#6d8796'); bg.addColorStop(1, '#3d4f5a'); g.fillStyle = bg; g.fillRect(0, 0, 640, 480);
      g.fillStyle = '#2a3740'; g.fillRect(0, 380, 640, 100);
      g.fillStyle = '#e9c9a8'; g.beginPath(); g.arc(320 + sway, 120, 42, 0, 7); g.fill();
      g.fillStyle = '#d95f3b'; g.beginPath(); g.roundRect(262 + sway, 170, 116, 170, 30); g.fill();
      g.strokeStyle = '#d95f3b'; g.lineWidth = 26; g.lineCap = 'round'; g.beginPath();
      g.moveTo(275 + sway, 195); g.lineTo(200 + sway, 270 + Math.sin(t * 3) * 20); g.moveTo(365 + sway, 195); g.lineTo(440 + sway, 270 - Math.sin(t * 3) * 20); g.stroke();
      g.strokeStyle = '#33454f'; g.lineWidth = 30; g.beginPath(); g.moveTo(295 + sway, 335); g.lineTo(285 + sway, 470); g.moveTo(345 + sway, 335); g.lineTo(355 + sway, 470); g.stroke(); };
    paint(); setInterval(paint, 33); return c.captureStream(30);
  };
  md.getUserMedia = async (constraints) => {
    if (!window.__mlFakeCamera || !constraints?.video) return real(constraints);
    try { return await real(constraints); } catch { return fake(); }
  };
})();`;

const model = page => page.evaluate(() => window.__mlTrackingModel ?? null);
const facts = page => page.evaluate(() => {
  const ml = window.__ml, live = [...ml.kit.items].filter(i => i.alive && !i.removing), find = k => live.find(i => i.key === k);
  const next = find('ob-next'), retry = find('calibration-retry'), hit = i => i && ml.menu.hands.targets.find(t => t.name === i.id);
  const feedPart = find('calibration-tracking-feed');
  let feedInk = 0;
  if (feedPart?.canvas) {
    const g = feedPart.canvas.getContext('2d'), { width: w, height: h } = feedPart.canvas;
    const px = g.getImageData(Math.floor(w * 0.3), Math.floor(h * 0.3), Math.max(1, Math.floor(w * 0.4)), Math.max(1, Math.floor(h * 0.4))).data;
    for (let i = 3; i < px.length; i += 4) if (px[i] > 200) feedInk++;
    feedInk /= px.length / 4;
  }
  const t = window.__mlTracking.tracking;
  return { screen: window.__screen, state: t.state, progress: t.progress, attempt: t.attempt,
    next: next ? { disabled: Boolean(next.disabled), hit: hit(next)?.disabled ?? null, label: next.obLabel ?? next.label } : null,
    retry: retry ? { disabled: Boolean(retry.disabled) } : null, ring: Boolean(find('calibration-tracking-ring')), feedInk,
    stream: Boolean(window.__mlCameraStream?.()) };
});

/** Runs the flow on `page` (already on the Home v2 review, any screen). h: { click, ok, settle, demoAction }. */
export async function runTrackingChecks(page, { click, ok, settle, demoAction, where = 'flat' }) {
  const wait = (fn, arg, ms = 10000) => page.waitForFunction(fn, arg, { timeout: ms }).then(() => true).catch(() => false);
  const startFirstRun = async () => {
    await page.evaluate(() => { window.__mlFakeCamera = true; });
    await demoAction('onboarding-start'); await settle();
    // A 10 s mock load (default 4 s) so the slow software-GL test browser reaches the view while it still loads.
    await page.evaluate(() => window.__mlTracking.resetTracking({ durationMs: 10000, progress: 'known', failAttempts: 0 }));
  };
  // 1. Choosing Camera starts the load at once (still on the choice screen, before permission).
  await startFirstRun();
  const before = await facts(page);
  ok(before.screen === 'setup' && before.state === 'idle', `${where} tracking: first-run choice starts with no body-tracking load: ${JSON.stringify(before)}`);
  await click('setup-webcam'); await settle();
  const chosen = await facts(page);
  ok(chosen.screen === 'setup' && chosen.state === 'loading' && chosen.attempt === before.attempt + 1,
    `${where} tracking: choosing Webcam starts the body-tracking load at once: ${JSON.stringify(chosen)}`);
  await click('ob-next'); await settle();      // → camera permission
  await click('ob-next'); await settle();      // Allow → tracking view (the load takes ~4 s, so it is still loading)
  const m0 = await model(page), f0 = await facts(page);
  ok(f0.screen === 'setup-tracking' && m0?.view === 'tracking' && m0.tracking.state === 'loading'
    && m0.tracking.guidance === 'Step back so your whole body is in frame' && m0.tracking.label === 'Getting body tracking ready…'
    && !m0.tracking.framing && !m0.tracking.retry && f0.ring,
    `${where} tracking: after permission the tracking view shows guidance, the loading label and the ring: ${JSON.stringify({ f0, m0 })}`);
  ok(f0.next && f0.next.disabled && f0.next.hit !== false, `${where} tracking: Next waits while body tracking loads: ${JSON.stringify(f0.next)}`);
  // 2. Live feed: a real source with real dimensions and a new frameVersion each frame (~30 Hz), drawn in the ring.
  await wait(() => Boolean(window.__mlTrackingModel?.tracking?.feed), null, 8000);
  const v0 = await model(page); await page.waitForTimeout(1000); const v1 = await model(page);
  const fv = [v0?.tracking.feed?.frameVersion, v1?.tracking.feed?.frameVersion];
  const feed = v1?.tracking.feed, fd = await facts(page);
  ok(feed && feed.source === 'CANVAS' && feed.width > 0 && feed.height > 0 && fv[1] - fv[0] >= 8 && fd.feedInk > 0.5 && fd.stream,
    `${where} tracking: the live camera feed is published (~30 Hz) and drawn inside the ring (new frame each tick; ~30 Hz on real hardware, fewer on software GL): ${JSON.stringify({ feed, perSecond: fv[1] - fv[0], ink: fd.feedInk, stream: fd.stream })}`);
  // 3. Progress advances monotonically 0..1 while loading.
  const samples = [];
  for (let i = 0; i < 6; i++) { const m = await model(page); if (m?.tracking.state === 'loading') samples.push(m.progress); await page.waitForTimeout(250); }
  ok(samples.length >= 2 && samples.every(p => Number.isFinite(p) && p >= 0 && p <= 1) && samples.every((p, i) => !i || p >= samples[i - 1]) && samples.at(-1) > samples[0],
    `${where} tracking: loading progress is a real fraction that advances: ${JSON.stringify(samples)}`);
  // 4. Ready on this step: soft framing info, Next live whatever inFrame says, Next → T-pose.
  ok(await wait(() => window.__mlTracking.tracking.state === 'ready', null, 20000), `${where} tracking: the load finishes`);
  await page.waitForTimeout(200);
  const r1 = await model(page), fr1 = await facts(page);
  ok(r1.tracking.state === 'ready' && r1.progress === null && r1.tracking.framing?.label === 'Upper body visible ✓' && r1.tracking.framing.inFrame === true
    && fr1.screen === 'setup-tracking' && fr1.next && !fr1.next.disabled,
    `${where} tracking: ready stays on this step with "Upper body visible ✓" and Next live: ${JSON.stringify({ r: r1.tracking, next: fr1.next })}`);
  await demoAction('tracking-framing'); await settle();
  const r2 = await model(page), fr2 = await facts(page);
  ok(r2.tracking.framing?.label === 'Move back a little' && r2.tracking.framing.inFrame === false && fr2.next && !fr2.next.disabled && fr2.next.hit === false,
    `${where} tracking: out of frame shows "Move back a little" and never gates Next: ${JSON.stringify({ framing: r2.tracking.framing, next: fr2.next })}`);
  await click('ob-next'); await settle();
  const tp = await facts(page);
  ok(tp.screen === 'tpose', `${where} tracking: Next (even out of frame) goes to the T-pose: ${tp.screen}`);
  await page.evaluate(() => window.__mlTracking.setTrackingInFrame(true));
  // 5. Already ready when the athlete reaches calibration: Allow goes straight to the T-pose.
  await startFirstRun();
  const log0 = await page.evaluate(() => window.__screenLog.length);
  await click('setup-webcam'); await settle(); await click('ob-next'); await settle();
  ok(await wait(() => window.__mlTracking.tracking.state === 'ready', null, 20000), `${where} tracking: load finishes while on camera permission`);
  await click('ob-next'); await settle();
  const skip = await page.evaluate(n => ({ screen: window.__screen, log: window.__screenLog.slice(n) }), log0);
  ok(skip.screen === 'tpose' && !skip.log.includes('setup-tracking'), `${where} tracking: already ready skips straight to the T-pose: ${JSON.stringify(skip)}`);
  // 6. Failure: error copy + Retry; Retry restarts the load, which then completes.
  await startFirstRun();
  await click('setup-webcam'); await settle(); await click('ob-next'); await settle(); await click('ob-next'); await settle();
  await demoAction('tracking-fail'); await settle();
  ok(await wait(() => window.__mlTracking.tracking.state === 'error', null, 8000), `${where} tracking: the failing load reports an error`);
  await page.waitForTimeout(300); await settle();
  const e1 = await model(page), fe = await facts(page);
  ok(e1.tracking.state === 'error' && e1.tracking.error && e1.tracking.retry?.available === true && fe.retry && !fe.retry.disabled && fe.next?.disabled,
    `${where} tracking: error shows its message and a live Retry, and Next stays off: ${JSON.stringify({ t: e1.tracking, retry: fe.retry, next: fe.next })}`);
  await click('calibration-retry'); await settle();
  const fr = await facts(page);
  ok(fr.state === 'loading' && fr.attempt === fe.attempt + 1 && fr.screen === 'setup-tracking', `${where} tracking: Retry restarts the load: ${JSON.stringify(fr)}`);
  ok(await wait(() => window.__mlTracking.tracking.state === 'ready', null, 20000), `${where} tracking: the retried load reaches ready`);
  // 7. Indeterminate fixture: null progress while loading (the kit spins a constant segment).
  await demoAction('tracking-indeterminate'); await settle(); await page.waitForTimeout(600);
  const ind = await model(page);
  ok(ind.tracking.state === 'loading' && ind.progress === null, `${where} tracking: a load without a known size publishes null progress: ${JSON.stringify({ s: ind.tracking.state, p: ind.progress })}`);
  await page.evaluate(() => { window.__mlTracking.resetTracking({ durationMs: 4000, progress: 'known', failAttempts: 0 }); });
}

// ---- Standalone runner (flat 1600x1000 + phone 390x844) ----------------------------------------------------------
if (import.meta.url === `file://${process.argv[1]}`) {
  const { mkdirSync } = await import('node:fs');
  const { serve, pw, GPU_ARGS } = await import('../../components/serve.mjs');
  const shotDir = process.env.OUT ? `${process.env.OUT}/tracking` : null;
  if (shotDir) mkdirSync(shotDir, { recursive: true });
  const { server, url: base } = await serve(), url = base.replace('/components/', '/menu-layouts/') + '?review=home-v2&screen=home-v2';
  const browser = process.env.BROWSER_WS ? await pw.chromium.connect(process.env.BROWSER_WS) : await pw.chromium.launch({ args: GPU_ARGS });
  let failed = 0, passed = 0;
  try {
    for (const [where, viewport] of [['flat', { width: 1600, height: 1000 }], ['phone', { width: 390, height: 844 }]]) {
      const page = await (await browser.newContext({ viewport })).newPage();
      page.on('pageerror', e => { failed++; console.log(`  FAIL [${where}] pageerror ${e.message}`); });
      await page.addInitScript({ content: FAKE_CAMERA });
      await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
      const settle = async () => { await page.waitForTimeout(250); await page.waitForFunction(() => window.__ml.settled(), null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(150); };
      const ok = (c, m) => { if (c) passed++; else failed++; console.log(`  ${c ? 'ok  ' : 'FAIL'} ${m}`); };
      const demoAction = async name => { const a = await page.evaluate(n => { const a = window.__ml.demo.actions.find(x => x.name === n); if (!a) return false; a.onSelect(); return true; }, name); if (!a) throw new Error(`demo action ${name} unavailable`); };
      const click = async name => {
        await settle();
        const r = await page.evaluate(n => { const it = [...window.__ml.kit.items].find(i => i.key === n && i.alive && !i.removing && !i.hidden);
          const rect = it && window.__ml.menu.hands.targetsOnScreen()[it.id]; return rect && { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 }; }, name);
        if (!r) { ok(false, `[${where}] click ${name}: not on screen`); return false; }
        await page.mouse.click(r.x, r.y); await page.mouse.move(-10, -10); return true;
      };
      const shoot = async name => shotDir && page.screenshot({ path: `${shotDir}/${where}-${name}.png` });
      // Screens along the way, for a look.
      const capture = { ...{ click: async n => { const r = await click(n); const s = await page.evaluate(() => window.__screen + ':' + window.__mlTracking.tracking.state); if (/setup-tracking/.test(s)) await shoot(`${n}-${s.replace(':', '-')}`); return r; } } };
      await runTrackingChecks(page, { click: capture.click, ok, settle, demoAction, where });
      await page.context().close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `tracking checks: ${failed} failed, ${passed} passed` : `tracking checks: all ${passed} ok`);
  process.exit(failed ? 1 : 0);
}
