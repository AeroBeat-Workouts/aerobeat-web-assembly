// Focused probe for Derrick's binding 08:17 rules, as tools/e2e.mjs asserts them, without the 50-minute full run:
//   nav order Home · Search · Library · Lobby · Create · Recordings · Settings (Nav A and Nav B, footer, VR);
//   Settings reached from its own nav item (wide) or through More (phones, when the kit overflows it);
//   header tooltips 'Personal Settings', 'Fullscreen', 'Calibrate', 'Volume'.
// Native mouse clicks/hover on projected targets; IWER for VR.
//   node design/menu-layouts/tools/nav-rules.mjs   (via spark-run.sh; BROWSER_WS honoured)
import { readFileSync } from 'node:fs';
import { serve, pw, GPU_ARGS, iwerPath } from '../../components/serve.mjs';

const NAV = ['home', 'search', 'library', 'lobby', 'create', 'recordings', 'settings'];
const TIPS = { 'v2-top-bar': 'Personal Settings', 'v2-utility-mode': 'Fullscreen', 'v2-utility-calibrate': 'Calibrate', 'v2-utility-sound': 'Volume' };
let failed = 0;
const ok = (pass, name, detail) => { if (!pass) failed++; console.log(`  ${pass ? 'ok  ' : 'FAIL'} ${name}${detail === undefined ? '' : `: ${JSON.stringify(detail)}`}`); };

const { server, url: base } = await serve(), url = base.replace('/components/', '/menu-layouts/') + '?review=home-v2&screen=home-v2&e2e=1';
const browser = process.env.BROWSER_WS ? await pw.chromium.connect(process.env.BROWSER_WS) : await pw.chromium.launch({ args: GPU_ARGS });
const init = () => {
  window.__mlDrawnText = new WeakMap();
  const fill = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { const rows = window.__mlDrawnText.get(this.canvas) ?? []; rows.push(String(t)); window.__mlDrawnText.set(this.canvas, rows); return fill.call(this, t, ...a); };
  // A redraw starts a fresh canvas record (clearRect of the whole canvas).
  const clear = CanvasRenderingContext2D.prototype.clearRect;
  CanvasRenderingContext2D.prototype.clearRect = function (x, y, w, h) { if (x <= 0 && y <= 0 && w >= this.canvas.width && h >= this.canvas.height) window.__mlDrawnText.delete(this.canvas); return clear.call(this, x, y, w, h); };
};
const settle = p => p.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {}).then(() => p.waitForTimeout(300));
const navKeys = p => p.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && /^v2-nav-(?!bg$)/.test(i.key ?? '')).sort((a, b) => a.x - b.x).map(i => i.key.slice(7)));
const point = (p, key) => p.evaluate(key => {
  const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === key), r = i && window.__ml.menu.hands.targetsOnScreen()[i.id];
  return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
}, key);
async function click(p, key) { await settle(p); const t = await point(p, key); if (!t) return false; await p.mouse.click(t.x, t.y); await p.mouse.move(-10, -10); await settle(p); return true; }
const home = async (p, navOption = 'a') => {
  await p.evaluate(navOption => {
    Object.assign(window.__ml.state, { account: 'free', input: 'webcam', calibrated: true });
    Object.assign(window.__ml.homeV2State, { navOption, panel: 'home', tab: 'workouts' });
    window.__ml.nav.go('home-v2', { panel: 'home' });
  }, navOption);
  await settle(p);
};
/** As e2e openNavSection: the section's own nav item when drawn, else More → v2-more-<key>. */
async function openNavSection(p, key) {
  if (await point(p, `v2-nav-${key}`)) return { via: 'nav', clicked: await click(p, `v2-nav-${key}`) };
  const opened = await click(p, 'v2-nav-more');
  return { via: 'more', opened, clicked: await click(p, `v2-more-${key}`) };
}
const v2Panel = p => p.evaluate(() => ({ screen: window.__screen, panel: window.__ml.homeV2State.panel }));

try {
  // ---- Wide flat: Nav A and B, footer, Settings from its own item, header tooltips --------------------
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } }); await ctx.addInitScript(init);
  const page = await ctx.newPage(); page.on('pageerror', e => ok(false, `page error: ${e.message}`));
  await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
  for (const option of ['a', 'b']) {
    await home(page, option);
    const keys = await navKeys(page);
    ok(JSON.stringify(keys) === JSON.stringify(NAV), `Nav ${option.toUpperCase()}: ${NAV.join(' · ')}, no More`, keys);
  }
  await home(page, 'a');
  const footer = await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden), rects = window.__ml.menu.hands.targetsOnScreen();
    return live.filter(i => /^v2-nav-(?!bg$)/.test(i.key)).sort((a, b) => a.x - b.x).map(i => ({ key: i.key.slice(7), native: !!i.target && !i.disabled && !!rects[i.id] }));
  });
  ok(JSON.stringify(footer.map(f => f.key)) === JSON.stringify(NAV) && footer.every(f => f.native), 'footer: seven genuine native targets in the 08:17 order', footer);
  const s = await openNavSection(page, 'settings');
  ok(s.via === 'nav' && s.clicked && JSON.stringify(await v2Panel(page)) === JSON.stringify({ screen: 'home-v2', panel: 'settings' }), 'wide: Settings opens from its own nav item', { ...s, ...(await v2Panel(page)) });
  const theme = await click(page, 'v2-settings-theme');
  ok(theme && (await v2Panel(page)).screen === 'home-v2-theme', 'wide: Settings → Theme (the e2e journey that broke)', await v2Panel(page));
  await home(page, 'a');
  for (const [key, want] of Object.entries(TIPS)) {
    const t = await point(page, key);
    if (!t) { ok(false, `tooltip ${key}: not projected`); continue; }
    await page.mouse.move(t.x, t.y);
    await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'v2-tooltip' && !i.hidden
      && i.mats.length && i.mats.every(m => (m.getParameter('uAlpha')?.data ?? 0) > 0.9)), null, { timeout: 4000 }).catch(() => {});
    const got = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && i.key === 'v2-tooltip' && !i.hidden).map(i => (window.__mlDrawnText.get(i.canvas) || []).join(' ')));
    ok(got.length === 1 && got[0] === want, `tooltip ${key} reads '${want}'`, got);
    await page.mouse.move(-10, -10); await page.waitForTimeout(400);
  }
  await ctx.close();

  // ---- Phone: every section reachable, Settings through More when the kit overflows it ---------------
  const pctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); await pctx.addInitScript(init);
  const phone = await pctx.newPage();
  await phone.goto(url, { waitUntil: 'load' }); await phone.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
  await home(phone, 'a');
  const bar = await navKeys(phone);
  let more = [];
  if (bar.includes('more')) {
    await click(phone, 'v2-nav-more');
    more = await phone.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && /^v2-more-/.test(i.key)).sort((a, b) => a.y - b.y).map(i => i.key.slice(8)));
    await click(phone, 'v2-nav-more');
  }
  ok(JSON.stringify([...bar.filter(k => k !== 'more'), ...more].sort()) === JSON.stringify([...NAV].sort()) && (bar.length === 7 || bar.at(-1) === 'more')
    && JSON.stringify([...bar.filter(k => k !== 'more'), ...more]) === JSON.stringify(NAV), 'phone: bar + More hold every section in the 08:17 order', { bar, more });
  await home(phone, 'a');
  const ps = await openNavSection(phone, 'settings');
  ok(ps.clicked && (ps.via === 'more') === more.includes('settings') && JSON.stringify(await v2Panel(phone)) === JSON.stringify({ screen: 'home-v2', panel: 'settings' }),
    `phone: Settings opens ${more.includes('settings') ? 'through More' : 'from its own item'}`, { ...ps, ...(await v2Panel(phone)) });
  await pctx.close();

  // ---- VR (IWER): the wider bar shows all seven in the 08:17 order -------------------------------------
  const xctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await xctx.addInitScript({ content: readFileSync(iwerPath, 'utf8') + `;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
  const xp = await xctx.newPage();
  await xp.goto(url, { waitUntil: 'load' }); await xp.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
  await home(xp, 'a'); await xp.evaluate(() => { window.__ml.state.input = 'vr'; window.__ml.nav.refresh(); });
  await xp.waitForFunction(() => window.__ml.menu.xr.available, null, { timeout: 15000 }).catch(() => {});
  let entered = false;
  for (let attempt = 0; attempt < 3 && !entered; attempt++) {
    await settle(xp);
    const t = await point(xp, 'v2-utility-mode'); if (t) { await xp.mouse.click(t.x, t.y); await xp.mouse.move(-10, -10); }
    entered = await xp.waitForFunction(() => window.__ml.menu.xr.active, null, { timeout: 8000 }).then(() => true).catch(() => false);
  }
  ok(entered, 'IWER VR entered');
  if (entered) { await home(xp, 'a'); const vr = await navKeys(xp); ok(JSON.stringify(vr) === JSON.stringify(NAV), `VR bottom nav: ${NAV.join(' · ')}, no More`, vr); }
  await xctx.close();
} finally { await browser.close().catch(() => {}); server.close(); }
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
