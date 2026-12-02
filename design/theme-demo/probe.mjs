// Review probe for the theme picker page (design/theme-demo/index.html).
//   node design/theme-demo/probe.mjs [url]     exit 1 on any failure
// Switches themes by mouse click, touch tap and the two-wrist hold; checks the resting-wrist
// gate on the picker, targets registered per theme, no leaked canvases or window listeners,
// the choice surviving a reload, no page errors, and wrist-marker alignment after switching.
import pw from '/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js';
const { chromium } = pw;
const URL_ = process.argv[2] ?? 'https://pico.tail613fcb.ts.net:8460/theme-demo/index.html';
// Twelve theme targets, the runtime's always-registered Exit VR, and the host picker.
const EXPECTED_TARGETS = ['hero', 'rec-1', 'rec-2', 'rec-3', 'bubble-1', 'bubble-2', 'bubble-3', 'bubble-4', 'library', 'back', 'more', 'play', 'exit-vr', 'theme-picker'].sort();
const browser = await chromium.launch();
let failed = false;
const ok = (cond, msg) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) failed = true; };

// Counts live window/visualViewport listeners so a leak across switches shows up.
const countListeners = () => {
  const live = new Map();
  for (const [obj, label] of [[window, 'window'], [window.visualViewport, 'vv']]) {
    if (!obj) continue;
    const add = obj.addEventListener.bind(obj), rem = obj.removeEventListener.bind(obj);
    obj.addEventListener = (t, fn, o) => { const k = `${label}:${t}:${!!(o === true || o?.capture)}`; const s = live.get(k) ?? new Set(); s.add(fn); live.set(k, s); return add(t, fn, o); };
    obj.removeEventListener = (t, fn, o) => { live.get(`${label}:${t}:${!!(o === true || o?.capture)}`)?.delete(fn); return rem(t, fn, o); };
  }
  window.__listenerCount = () => Object.fromEntries([...live].map(([k, s]) => [k, s.size]));
};

async function open(ctx, url = URL_) {
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(countListeners);
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__compReady === true && window.__themeReady, null, { timeout: 60000 });
  await idle(page);
  return { page, errors };
}
const idle = (page) => page.waitForFunction(() => window.__themeReady && window.__menu && !window.__menu.moving && window.__picker.live, null, { timeout: 30000 });
const theme = (page) => page.evaluate(() => window.__themeReady);
const pickerRect = (page) => page.evaluate(() => window.__hands.targetsOnScreen()['theme-picker']);
async function waitTheme(page, id) {
  await page.waitForFunction((t) => window.__themeReady === t, id, { timeout: 60000 });
  await idle(page);
}
async function registered(page, label) {
  const r = await page.evaluate(() => ({ names: window.__hands.targets.map((t) => t.name), exitVrDisabled: window.__hands.targets.find(t => t.name === 'exit-vr')?.disabled, onScreen: Object.keys(window.__hands.targetsOnScreen()), canvases: document.querySelectorAll('canvas').length, listeners: window.__listenerCount() }));
  ok(JSON.stringify([...r.names].sort()) === JSON.stringify(EXPECTED_TARGETS), `${label}: exact registered target roster (12 menu + Exit VR + picker): ${[...r.names].sort().join(', ')}`);
  ok(r.exitVrDisabled === true && !r.onScreen.includes('exit-vr'), `${label}: Exit VR stays registered but disabled and offscreen in flat view`);
  ok(r.onScreen.includes('theme-picker') && r.onScreen.includes('hero'), `${label}: picker and hero on screen (${r.onScreen.join(', ')})`);
  ok(r.canvases === 1, `${label}: one canvas in the page (${r.canvases})`);
  // The real createMenu wrapper once omitted this method despite green controller fixtures.
  ok(await page.evaluate(() => typeof window.__menu.verbs.nearestOnRay === 'function' && typeof window.__look?.reset === 'function'), `${label}: real menu exposes the ray query required by its mounted preview look`);
  return r;
}
const centre = (r) => [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

// ---- 1. Desktop: default, click, wrist hold, resting gate, listener leak, reload ----
{
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, ignoreHTTPSErrors: true });
  const { page, errors } = await open(ctx);
  await page.evaluate(() => localStorage.clear());
  await page.reload(); await page.waitForFunction(() => window.__compReady && window.__themeReady); await idle(page);
  ok(await theme(page) === 'frutiger-aqua', 'fresh storage starts with the default theme (frutiger-aqua)');
  const base = await registered(page, 'frutiger-aqua');
  const pr = await pickerRect(page);
  const others = await page.evaluate(() => Object.entries(window.__hands.targetsOnScreen()).filter(([n]) => n !== 'theme-picker'));
  ok(others.every(([, r]) => !overlaps(pr, r)), `picker (${pr.left.toFixed(0)},${pr.top.toFixed(0)})-(${pr.right.toFixed(0)},${pr.bottom.toFixed(0)}) overlaps no home target`);

  // mouse click
  const [px, py] = centre(pr);
  await page.mouse.click(px, py);
  await waitTheme(page, 'frutiger-aero');
  ok(true, 'click on the picker switched to frutiger-aero');
  await registered(page, 'frutiger-aero');

  // resting wrists: the mouse is still on the picker; it must not fire again by itself
  await page.waitForTimeout(1500);
  ok(await theme(page) === 'frutiger-aero', 'picker that appears under resting wrists does not fire (still frutiger-aero after 1.5 s)');
  ok(await page.evaluate(() => window.__picker.blocked), 'picker is blocked until the wrists leave it');

  // wrists leave, come back and hold
  await page.mouse.move(800, 600); await page.waitForTimeout(300);
  const [qx, qy] = centre(await pickerRect(page));
  await page.mouse.move(qx, qy, { steps: 4 });
  await page.waitForTimeout(250);
  const midHold = await page.evaluate(() => window.__picker.arm);
  ok(midHold > 0.1 && midHold < 1, `two-wrist hold arms the picker (arm ${midHold.toFixed(2)} mid-hold)`);
  await waitTheme(page, 'frutiger-aqua');
  ok(true, 'two-wrist hold on the picker switched back to frutiger-aqua');

  // more switches by hold (leave and return each time), then compare listeners and canvases
  for (const want of ['frutiger-aero', 'frutiger-aqua', 'frutiger-aero']) {
    await page.mouse.move(800, 600); await page.waitForTimeout(300);
    const [x, y] = centre(await pickerRect(page));
    await page.mouse.move(x, y, { steps: 4 });
    await waitTheme(page, want);
  }
  const after = await registered(page, 'after 5 switches');
  ok(JSON.stringify(after.listeners) === JSON.stringify(base.listeners), `window/viewport listeners unchanged after 5 switches ${JSON.stringify(after.listeners)}`);
  const stored = await page.evaluate(() => localStorage.getItem('aerobeat.menuTheme'));
  ok(stored === 'frutiger-aero', `choice stored in localStorage (${stored})`);

  // menu flow still works after switching: hero hold reaches the preview screen
  const hero = centre((await page.evaluate(() => window.__hands.targetsOnScreen())).hero);
  await page.mouse.move(800, 600); await page.waitForTimeout(200);
  await page.mouse.move(hero[0], hero[1], { steps: 4 });
  await page.waitForFunction(() => window.__screen === 'preview', null, { timeout: 10000 }).then(() => ok(true, 'hero hold opens the playlist preview after switching'), () => ok(false, 'hero hold opens the playlist preview after switching'));

  // reload keeps the choice
  await page.reload(); await page.waitForFunction(() => window.__compReady && window.__themeReady, null, { timeout: 60000 });
  ok(await theme(page) === 'frutiger-aero', 'reload keeps the chosen theme (frutiger-aero)');
  await idle(page);
  await page.mouse.move(800, 600);
  await page.waitForTimeout(400);
  await page.screenshot({ path: new URL('./shot-picker-frutiger-aero.png', import.meta.url).pathname });

  // an unknown stored id falls back to the default
  await page.evaluate(() => localStorage.setItem('aerobeat.menuTheme', 'retired-theme'));
  await page.reload(); await page.waitForFunction(() => window.__compReady && window.__themeReady, null, { timeout: 60000 });
  ok(await theme(page) === 'frutiger-aqua', 'unknown stored theme id falls back to frutiger-aqua');
  await idle(page); await page.mouse.move(800, 600); await page.waitForTimeout(400);
  await page.screenshot({ path: new URL('./shot-picker-frutiger-aqua.png', import.meta.url).pathname });
  ok(errors.length === 0, `desktop: no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await ctx.close();
}

// ---- 2. Phone: touch tap switches ----
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ignoreHTTPSErrors: true });
  const { page, errors } = await open(ctx);
  const start = await theme(page);
  const [x, y] = centre(await pickerRect(page));
  await page.touchscreen.tap(x, y);
  const want = start === 'frutiger-aqua' ? 'frutiger-aero' : 'frutiger-aqua';
  await waitTheme(page, want);
  ok(true, `touch tap on the picker switched ${start} -> ${want} (390x844 DPR 2)`);
  await registered(page, 'phone');
  ok(errors.length === 0, `phone: no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await ctx.close();
}

// ---- 3. Wrist alignment after switching, at four sizes and DPR 1 and 2 ----
let worst = 0;
for (const [w, h] of [[1600, 1000], [1715, 1032], [844, 390], [390, 844]]) for (const dpr of [1, 2]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, ignoreHTTPSErrors: true });
  const { page, errors } = await open(ctx, URL_ + '?dpr=native');
  const first = await theme(page);
  await page.evaluate(() => window.__switcher.show(window.__registry.nextId()));
  await page.waitForFunction((t) => window.__themeReady && window.__themeReady !== t, first, { timeout: 60000 });
  await idle(page);
  const id = await theme(page);
  await page.evaluate(() => { window.__hands.onState((s) => { window.__probeWrists = s.wrists.map((v) => v && { ...v }); }); });
  const rects = await page.evaluate(() => window.__hands.targetsOnScreen());
  // bottom corners: just above the Use camera / Enter VR buttons (DOM, 16 px from the corners)
  const pts = [[w / 2, h / 2], [30, 30], [w - 30, 30], [30, h - 90], [w - 30, h - 90], ...Object.values(rects).map((r) => [(r.left + r.right) / 2, Math.min((r.top + r.bottom) / 2, h - 20)])];
  let vp = 0;
  for (const [x, y] of pts) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(140);
    const m = await page.evaluate(() => ({ wrists: window.__probeWrists, marks: [0, 1].map((i) => window.__menu.wristCentre(i)) }));
    if (!m.wrists?.[0]) { ok(false, `no wrist state at ${x},${y}`); continue; }
    m.wrists.forEach((wr, i) => { vp = Math.max(vp, Math.hypot(m.marks[i].x - wr.x, m.marks[i].y - wr.y)); });
  }
  worst = Math.max(worst, vp);
  ok(vp <= 0.5 && errors.length === 0, `${w}x${h} DPR ${dpr} after switching ${first} -> ${id}: wrist alignment ${vp.toFixed(2)} px over ${pts.length} points${errors.length ? ' ERRORS ' + errors.join(' | ') : ''}`);
  // leave the stored choice where it was for the next viewport
  await ctx.close();
}
console.log(`worst wrist alignment ${worst.toFixed(2)} px`);
await browser.close();
console.log(failed ? 'FAILED' : 'PASSED');
process.exit(failed ? 1 : 0);
