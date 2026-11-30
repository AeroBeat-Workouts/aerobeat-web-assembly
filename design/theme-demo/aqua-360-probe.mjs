// Review probe for design/theme-demo/aqua-360 (the helvetica-aqua 360-degree theme).
//   node design/theme-demo/aqua-360-probe.mjs [baseUrl]
// Default baseUrl: the tailnet HTTPS review server (https://pico.tail613fcb.ts.net:8460/).
// For each aspect ratio (32:9, 16:10, 16:9, 844x390 landscape phone, 390x844 portrait phone):
// loads the page, checks a secure context with navigator.xr present (WebXR needs HTTPS), no page
// errors, every target inside the window with the flow script's size and gap rules, and saves a
// screenshot to design/theme-demo/aqua-360-shots/. The XR flow itself is the theme repo's
// `npm run test:xr` (run it against this page with `node tools/xr.mjs <url>`).
import pw from '/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const base = process.argv[2] ?? 'https://pico.tail613fcb.ts.net:8460/';
const url = new URL('theme-demo/aqua-360/index.html', base).href;
const out = join(dirname(fileURLToPath(import.meta.url)), 'aqua-360-shots');
const browser = await pw.chromium.launch();
let failed = false;
for (const [w, h, label] of [[2560, 720, '32x9'], [1600, 1000, '16x10'], [1600, 900, '16x9'], [844, 390, 'phone-landscape'], [390, 844, 'phone-portrait']]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__compReady === true, null, { timeout: 30000 });
  await page.waitForFunction(() => !window.__menu.moving, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(600);
  const r = await page.evaluate(() => ({ secure: window.isSecureContext, xr: 'xr' in navigator, rects: window.__hands.targetsOnScreen() }));
  const problems = [];
  if (base.startsWith('https') && !(r.secure && r.xr)) problems.push(`secure ${r.secure} navigator.xr ${r.xr}`);
  const names = Object.keys(r.rects);
  // Target sizes are design-frame rules, so they scale with the frame: the frame fills the short side.
  const k = Math.min(w / 1600, h / 1000);
  for (const n of names) {
    const a = r.rects[n];
    if (a.left < -1 || a.top < -1 || a.right > w + 1 || a.bottom > h + 1) problems.push(`${n} outside the window`);
    const need = (['more', 'back', 'play'].includes(n) ? 170 : 180) * k;
    if (Math.min(a.right - a.left, a.bottom - a.top) < need) problems.push(`${n} short side < ${need.toFixed(0)}`);
  }
  let gap = Infinity;
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const a = r.rects[names[i]], b = r.rects[names[j]];
    gap = Math.min(gap, Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom));
  }
  if (gap < 60 * k) problems.push(`gap ${gap.toFixed(0)} < ${(60 * k).toFixed(0)}`);
  if (errors.length) problems.push('errors: ' + errors.join(' | '));
  await page.screenshot({ path: join(out, `aqua-360-${label}-${w}x${h}.png`) });
  console.log(`${label} ${w}x${h}: ${names.length} targets, min gap ${gap.toFixed(0)} px, secure ${r.secure}, navigator.xr ${r.xr}${problems.length ? '  FAIL ' + problems.join('; ') : '  OK'}`);
  if (problems.length) failed = true;
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
