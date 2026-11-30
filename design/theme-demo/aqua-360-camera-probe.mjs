// Camera probe for design/theme-demo/aqua-360: real webcam wrists through the real AeroBeat CV path.
//   node design/theme-demo/aqua-360-camera-probe.mjs [baseUrl] [y4m]
// Default baseUrl: the tailnet HTTPS review server; default y4m: /tmp/wc/person-shifted.y4m. Make it with
//   ffmpeg -i "<aerobeat-input-camera-tracking>/.testbed/assets/fixtures/flow/swings/left-and-right-hands/same-direction/lr6->lr12/flow_swing_lr6->lr12_repeat_04_take_01.mp4" \
//     -vf "scale=640:360,fps=15" -pix_fmt yuv420p /tmp/wc/person.y4m
// (a recorded athlete; Chromium loops it as a fake webcam). He stands mid-frame, so his raised wrists
// meet above the targets; for the hold check shift the picture as if he stood lower-left of centre:
//   ... -vf "scale=640:360,fps=15,crop=608:240:32:0,pad=640:360:0:120:black" ... /tmp/wc/person-shifted.y4m
// so raised wrists land together on a recommendation bubble. The MediaPipe files must be in place
// (node design/theme-demo/mediapipe-assets.mjs).
//
// Chromium gets a fake camera (--use-fake-device-for-media-stream --use-file-for-fake-video-capture).
// The probe clicks "Use camera" (a real user gesture), waits for the production CV service to run,
// then samples for 30 s. It passes when:
//   - poses arrive and both wrists are detected (the page's own CV, no injected wrists);
//   - the wrist markers move (cursor travel over 150 px) and sit on the mapped wrists (within 2 px);
//   - a two-wrist hold selects a target (the menu screen changes) with the mouse off the canvas;
//   - no page errors.
// Screenshots go to design/theme-demo/aqua-360-shots/camera-*.png.
import pw from '/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const base = process.argv[2] ?? 'https://pico.tail613fcb.ts.net:8460/';
const y4m = process.argv[3] ?? '/tmp/wc/person-shifted.y4m';
if (!existsSync(y4m)) { console.error(`missing ${y4m}: see the header for the ffmpeg command`); process.exit(2); }
const url = new URL('theme-demo/aqua-360/index.html', base).href;
const out = join(dirname(fileURLToPath(import.meta.url)), 'aqua-360-shots');
const browser = await pw.chromium.launch({
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${y4m}`],
});
const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
await context.grantPermissions(['camera'], { origin: new URL(base).origin });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => window.__compReady === true && window.__camera, null, { timeout: 30000 });
await page.waitForFunction(() => !window.__menu.moving, null, { timeout: 15000 }).catch(() => {});
// What hands.js used each frame (its wrist discs), to check the markers sit on them.
await page.evaluate(() => { window.__used = [null, null]; window.__hands.onState((st) => { window.__used = st.wrists.map((w) => (w ? { x: w.x, y: w.y } : null)); }); });
await page.click('.aerobeat-camera-button');
await page.mouse.move(1599, 999);   // a corner with no target; the camera owns the wrists
const t0 = Date.now();
await page.waitForFunction(() => window.__camera.session?.cv.getStatus().poseFrameCount > 3, null, { timeout: 60000 });
console.log(`CV running after ${Date.now() - t0} ms: ${await page.evaluate(() => JSON.stringify(window.__camera.session.cv.getStatus()))}`);

const samples = [];
const screens = [];
let shotWrists = false, shotArming = false;
const end = Date.now() + 30000;
while (Date.now() < end) {
  const s = await page.evaluate(() => {
    const st = window.__camera.session.cv.getStatus();
    const w = window.__camera.session.wrists;
    const hands = window.__hands;
    const armed = hands.targets.filter((t) => t.hovered).map((t) => t.name);
    const used = window.__used;
    const marks = [0, 1].map((i) => (used[i] ? window.__menu.wristCentre(i) : null));
    return { t: performance.now(), poses: st.poseFrameCount, w, used, marks, hovered: armed, screen: window.__screen, status: window.__camera.status };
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
if (poses < 30) problems.push(`only ${poses} poses in 30 s`);
if (both.length < 10) problems.push(`both wrists seen in only ${both.length} samples`);
if (travel < 150) problems.push(`wrist travel ${travel.toFixed(0)} px < 150`);
if (align > 2) problems.push(`marker off its wrist by ${align.toFixed(1)} px`);
if (screens.length < 2) problems.push('no two-wrist hold selected anything');
if (errors.length) problems.push('errors: ' + errors.join(' | '));
console.log(`poses ${poses} in 30 s; both wrists in ${both.length}/${samples.length} samples; wrist travel ${travel.toFixed(0)} px; marker alignment ${align.toFixed(2)} px`);
console.log(`screens: ${screens.map((s) => `${s.screen}@${((s.t - samples[0].t) / 1000).toFixed(1)}s`).join(' -> ')}`);
console.log(`sample: ${JSON.stringify(both.slice(0, 3).map((s) => s.w))}`);
await page.screenshot({ path: join(out, 'camera-end.png') });
await browser.close();
console.log(problems.length ? `FAIL ${problems.join('; ')}` : 'OK');
process.exit(problems.length ? 1 : 0);
