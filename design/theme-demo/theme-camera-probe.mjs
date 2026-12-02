// Camera probe for any theme review copy: real webcam wrists through the real AeroBeat CV path.
// The generic form of aqua-360-camera-probe.mjs (unchanged, still the Aqua probe): same checks, but it
// takes the exact page URL, so it works on any published or locally served review copy.
//
//   node design/theme-demo/theme-camera-probe.mjs <page URL> <y4m> [outDir] [--seconds N]
//     page URL   the exact review page, e.g. https://www.aerobeat-workouts.com/review/theme-demo/new-years/index.html
//     y4m        the fake webcam video (a recorded athlete; how to make it: CAMERA-PROBE.md next to this file)
//     outDir     screenshots (default ./camera-probe-shots/<last path folder of the URL>)
//     --seconds  sampling time after the CV starts (default 30)
//   PLAYWRIGHT=/path/to/playwright/index.js overrides the fleet Playwright path.
//   node design/theme-demo/theme-camera-probe.mjs --check-args <same arguments>   parse and print only (no browser)
//
// Chromium gets a fake camera (--use-fake-device-for-media-stream --use-file-for-fake-video-capture).
// The probe clicks "Use camera" (a real user gesture), waits for the production CV service to run, then
// samples. Nothing is injected: no setWrists, no fake CV, no synthetic activation. It passes when:
//   - poses arrive (at least one a second) and both wrists are detected in at least 10 samples;
//   - the wrist markers move (travel over 150 px) and sit on the wrists hands.js used (within 2 px);
//   - a two-wrist hold selects a target (the menu screen changes) with the mouse off the canvas;
//   - no page errors.
// The screen is read from window.__screen when the demo sets it, else window.__menu.screen.id (the pilot
// review copies). Exit 0 pass, 1 fail, 2 bad arguments or the page never became ready.
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';

export function parseArgs(argv) {
  const a = [...argv];
  let seconds = 30, checkOnly = false;
  const si = a.indexOf('--seconds');
  if (si >= 0) { seconds = Number(a[si + 1]); a.splice(si, 2); }
  const ci = a.indexOf('--check-args');
  if (ci >= 0) { checkOnly = true; a.splice(ci, 1); }
  const [url, y4m, outArg] = a;
  const problems = [];
  let u = null;
  try { u = new URL(url); } catch { problems.push(`page URL missing or invalid: ${url ?? '(none)'}`); }
  if (u && !/^https?:$/.test(u.protocol)) problems.push(`page URL must be http(s): ${url}`);
  if (u && !/\.html?$/.test(u.pathname)) problems.push(`page URL must be the exact page (…/index.html): ${url}`);
  if (!y4m) problems.push('y4m fixture missing');
  else if (!/\.y4m$/.test(y4m)) problems.push(`fixture must be a .y4m file: ${y4m}`);
  if (!(seconds > 0)) problems.push('--seconds must be a positive number');
  const name = u ? (u.pathname.split('/').filter(Boolean).slice(-2, -1)[0] ?? 'page') : 'page';
  const out = resolve(outArg ?? join('camera-probe-shots', name));
  return { url, y4m, out, seconds, checkOnly, problems };
}

const isMain = import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('theme-camera-probe.mjs');
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  if (args.problems.length) { console.error(`theme-camera-probe: ${args.problems.join('; ')}\nusage: node theme-camera-probe.mjs <page URL> <y4m> [outDir] [--seconds N]`); process.exit(2); }
  if (args.checkOnly) { console.log(JSON.stringify({ url: args.url, y4m: args.y4m, out: args.out, seconds: args.seconds, y4mExists: existsSync(args.y4m) })); process.exit(0); }
  if (!existsSync(args.y4m)) { console.error(`missing ${args.y4m}: see design/theme-demo/CAMERA-PROBE.md for the ffmpeg command`); process.exit(2); }
  process.exit(await run(args));
}

async function run({ url, y4m, out, seconds }) {
  const pw = (await import(process.env.PLAYWRIGHT ?? '/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js')).default;
  mkdirSync(out, { recursive: true });
  const browser = await pw.chromium.launch({
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${y4m}`],
  });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  await context.grantPermissions(['camera'], { origin: new URL(url).origin });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url, { waitUntil: 'load' });
  const ready = await page.waitForFunction(() => window.__compReady === true && window.__camera, null, { timeout: 60000 }).then(() => true, () => false);
  if (!ready) { console.error(`${url}: the page never set __compReady with a camera button (__camera); is it a --camera review copy?`); await browser.close(); return 2; }
  await page.waitForFunction(() => !window.__menu.moving, null, { timeout: 15000 }).catch(() => {});
  // What hands.js used each frame (its wrist discs), to check the markers sit on them.
  await page.evaluate(() => { window.__used = [null, null]; window.__hands.onState((st) => { window.__used = st.wrists.map((w) => (w ? { x: w.x, y: w.y } : null)); }); });
  await page.click('.aerobeat-camera-button');
  await page.mouse.move(1599, 999);   // a corner with no target; the camera owns the wrists
  const t0 = Date.now();
  const cvOk = await page.waitForFunction(() => window.__camera.session?.cv.getStatus().poseFrameCount > 3, null, { timeout: 60000 }).then(() => true, () => false);
  if (!cvOk) {
    console.log(`FAIL the CV never produced poses (status: ${await page.evaluate(() => window.__camera.status)})${errors.length ? '; errors: ' + errors.join(' | ') : ''}`);
    await page.screenshot({ path: join(out, 'camera-end.png') });
    await browser.close();
    return 1;
  }
  console.log(`CV running after ${Date.now() - t0} ms: ${await page.evaluate(() => JSON.stringify(window.__camera.session.cv.getStatus()))}`);

  const samples = [];
  const screens = [];
  let shotWrists = false, shotArming = false;
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    const s = await page.evaluate(() => {
      const st = window.__camera.session.cv.getStatus();
      const w = window.__camera.session.wrists;
      const hovered = window.__hands.targets.filter((t) => t.hovered).map((t) => t.name);
      const used = window.__used;
      const marks = [0, 1].map((i) => (used[i] ? window.__menu.wristCentre(i) : null));
      const screen = window.__screen ?? window.__menu.screen?.id;
      return { t: performance.now(), poses: st.poseFrameCount, w, used, marks, hovered, screen, status: window.__camera.status };
    });
    samples.push(s);
    if (screens.at(-1)?.screen !== s.screen) screens.push({ screen: s.screen, t: s.t });
    if (!shotWrists && s.w[0] && s.w[1]) { shotWrists = true; await page.screenshot({ path: join(out, 'camera-wrists.png') }); }
    if (!shotArming && s.w[0] && s.w[1] && s.hovered.length) { shotArming = true; await page.screenshot({ path: join(out, 'camera-hover.png') }); }
    if (screens.length === 2 && !screens[1].shot) { screens[1].shot = true; await page.waitForTimeout(400); await page.screenshot({ path: join(out, 'camera-selected.png') }); }
    await page.waitForTimeout(100);
  }
  const both = samples.filter((s) => s.w[0] && s.w[1]);
  const pts = samples.flatMap((s) => s.w.filter(Boolean));
  const travel = pts.length ? Math.max(Math.max(...pts.map((p) => p.x)) - Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.y)) - Math.min(...pts.map((p) => p.y))) : 0;
  let align = 0;
  for (const s of samples) for (const i of [0, 1]) if (s.used[i] && s.marks[i]) align = Math.max(align, Math.hypot(s.used[i].x - s.marks[i].x, s.used[i].y - s.marks[i].y));
  const poses = samples.at(-1).poses - samples[0].poses;
  const problems = [];
  if (poses < seconds) problems.push(`only ${poses} poses in ${seconds} s`);
  if (both.length < 10) problems.push(`both wrists seen in only ${both.length} samples`);
  if (travel < 150) problems.push(`wrist travel ${travel.toFixed(0)} px < 150`);
  if (align > 2) problems.push(`marker off its wrist by ${align.toFixed(1)} px`);
  if (screens.length < 2) problems.push('no two-wrist hold selected anything');
  if (errors.length) problems.push('errors: ' + errors.join(' | '));
  console.log(`page ${url}`);
  console.log(`poses ${poses} in ${seconds} s; both wrists in ${both.length}/${samples.length} samples; wrist travel ${travel.toFixed(0)} px; marker alignment ${align.toFixed(2)} px`);
  console.log(`screens: ${screens.map((s) => `${s.screen}@${((s.t - samples[0].t) / 1000).toFixed(1)}s`).join(' -> ')}`);
  console.log(`sample: ${JSON.stringify(both.slice(0, 3).map((s) => s.w))}`);
  await page.screenshot({ path: join(out, 'camera-end.png') });
  await browser.close();
  console.log(`screenshots: ${out}`);
  console.log(problems.length ? `FAIL ${problems.join('; ')}` : 'OK');
  return problems.length ? 1 : 0;
}
