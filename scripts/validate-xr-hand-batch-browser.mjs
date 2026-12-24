// Browser check for tracked-hand joint batching in the VR menu (aerobeat-web-assembly-t4ia3,
// src/menu/xr-hand-batch.js), with IWER as the WebXR runtime.
//
// Usage: node scripts/validate-xr-hand-batch-browser.mjs --url <local integration.html URL> --out <dir>
//          [--chrome <path>] [--iwer <path to iwer.min.js>] [--expect-legacy]
//
// Onboards to Home in VR, counts XRFrame joint calls for 2 s with two tracked hands, then aims the
// right hand at the Home hero and pinches it, expecting Preview. --expect-legacy is the control for
// a build without batching: getJointPose must be used and fillPoses must not.
// All requests outside the URL's origin are aborted, except the two API playlist reads Home needs,
// which are answered by the fixtures below (no daily playlist means no selectable hero). IWER: --iwer, AEROBEAT_IWER, node_modules/iwer
// or ../aerobeat-theme-frutiger-aero/node_modules/iwer.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';

const { values: args } = parseArgs({ options: {
  url: { type: 'string' }, out: { type: 'string' }, chrome: { type: 'string' }, iwer: { type: 'string' },
  'expect-legacy': { type: 'boolean', default: false }
} });
if (!args.url || !args.out) {
  console.error('Usage: node scripts/validate-xr-hand-batch-browser.mjs --url <integration.html URL> --out <dir> [--chrome <path>] [--iwer <path>] [--expect-legacy]');
  process.exit(2);
}
const url = new URL(args.url), legacy = args['expect-legacy'];
const iwerPath = args.iwer ?? process.env.AEROBEAT_IWER ?? [
  '../node_modules/iwer/build/iwer.min.js', '../../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js'
].map(p => fileURLToPath(new URL(p, import.meta.url))).find(existsSync);
if (!iwerPath || !existsSync(iwerPath)) { console.error('IWER not found; pass --iwer or set AEROBEAT_IWER'); process.exit(2); }
const iwer = await readFile(iwerPath, 'utf8');
await mkdir(args.out, { recursive: true });

// Counters wrap IWER's XRFrame after it has replaced the browser's.
const daily = { id: 'hand-batch-fixture', title: 'Hand batch fixture',
  songs: [{ provider: 'aerobeat', mapId: 'fixture-song', title: 'Fixture song', bpm: 120, seconds: 90 }] };
const fixtures = new Map([['/v1/playlists/daily', daily], ['/v1/playlists', { playlists: [] }]]);

const init = `${iwer}
;(() => {
  const device = window.__xrDevice = new IWER.XRDevice(IWER.metaQuest2);
  device.installRuntime({ forceInstall: true });
  const counts = window.__jointCalls = { getJointPose: 0, fillPoses: 0, fillJointRadii: 0 };
  for (const name of Object.keys(counts)) {
    const original = window.XRFrame.prototype[name];
    if (typeof original !== 'function') continue;
    window.XRFrame.prototype[name] = function (...rest) { counts[name]++; return original.apply(this, rest); };
  }
})();`;

const report = { url: url.href, expect: legacy ? 'legacy' : 'batched', iwer: iwerPath, passed: false,
  steps: [], screenshots: {}, stubbed: {}, blocked: {}, pageErrors: [], counts: null };
const step = text => { report.steps.push(text); console.log(text); };
let browser, page;

const route = () => page.evaluate(() => window.__integration?.round5?.route);
const waitRoute = name => page.waitForFunction(name => window.__integration?.round5?.route === name, name);

/** Waits for a settled, selectable kit item and returns its id. */
async function item(key) {
  const handle = await page.waitForFunction(key => {
    const x = window.__integration, m = x.menu;
    const p = [...x.round5.kit.items].find(p => (p.key ?? p.name) === key && p.alive && !p.removing);
    return !m.moving && p?.target?.live && !p.hidden && !p.disabled && !p.locked && p.show >= .99 && p.want === 1 ? p.id : false;
  }, key);
  return handle.jsonValue();
}

/** Flat page: click the item. */
async function click(key) {
  const id = await item(key);
  const handle = await page.waitForFunction(id => {
    const x = window.__integration, m = x.menu;
    const p = [...x.round5.kit.items].find(p => p.id === id);
    const canvas = m.app.graphicsDevice.canvas, b = canvas.getBoundingClientRect();
    const pt = m.context.camera.camera.worldToScreen(p.root.getPosition()), hit = m.hands.targetsOnScreen()[id];
    return hit && pt.x >= hit.left && pt.x <= hit.right && pt.y >= hit.top && pt.y <= hit.bottom &&
      { x: b.left + pt.x * b.width / canvas.width, y: b.top + pt.y * b.height / canvas.height };
  }, id);
  const { x, y } = await handle.jsonValue();
  await page.mouse.click(x, y, { delay: 80 });
  await page.mouse.move(1, 1);
}

/** In VR: point the right controller's or hand's ray at the item. */
async function aim(id, kind) {
  await page.evaluate(({ id, kind }) => {
    const x = window.__integration, d = window.__xrDevice, c = d[kind].right, h = d.position;
    const t = [...x.round5.kit.items].find(p => p.id === id).root.getPosition();
    const r = x.menu.context.camera.parent.getPosition();
    c.position.set(h.x + .18, h.y - .35, h.z - .25);
    const dx = t.x - r.x - c.position.x, dy = t.y - r.y - c.position.y, dz = t.z - r.z - c.position.z;
    const q = [dy, -dx, 0, Math.hypot(dx, dy, dz) - dz];
    c.quaternion.set(...q.map(v => v / Math.hypot(...q)));
  }, { id, kind });
  await page.waitForFunction(id => window.__integration.menu.hands.targets.some(t => t.name === id && t.hovered), id, { polling: 80 });
}

/** Both inputs resting at the sides, away from the panel. */
const rest = kind => page.evaluate(kind => {
  const d = window.__xrDevice;
  d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1);
  for (const [hand, x] of [['left', -.8], ['right', .8]]) {
    d[kind][hand].position.set(x, 1.4, -.05); d[kind][hand].quaternion.set(0, 0, 0, 1);
  }
}, kind);

const handState = () => page.evaluate(() => {
  const m = window.__integration.menu;
  return m.app.xr.input.inputSources.map(s => ({ handedness: s.handedness, hand: Boolean(s.hand),
    tracking: Boolean(s.hand?.tracking), batched: Boolean(s.hand?.aeroBatchedPoses) }));
});
const waitHands = () => page.waitForFunction(() => {
  const s = window.__integration.menu.app.xr.input.inputSources;
  return s.length === 2 && s.every(s => s.hand?.tracking);
});

/** Flat page to Home in VR. Body calibration needs controller squeeze, so hands pause for it. */
async function onboard() {
  await page.waitForFunction(() => ['setup', 'setup-vr', 'home'].includes(window.__integration?.round5?.route));
  await page.evaluate(() => { window.__xrDevice.primaryInputMode = 'hand'; });
  if (await route() === 'setup') await click('setup-vr'); // this gesture may already enter VR
  await page.waitForFunction(() => window.__integration.round5.route === 'setup-vr' && window.__integration.menu.xr.available);
  await page.waitForTimeout(1000);
  if (!await page.evaluate(() => window.__integration.menu.xr.active)) await click('enter-vr');
  await page.waitForFunction(() => window.__integration.menu.xr.active);
  await rest('hands');
  await waitHands();
  step('entered VR with two tracked hands');
  if (await route() === 'setup-vr') {
    await page.evaluate(() => { window.__xrDevice.primaryInputMode = 'controller'; });
    await rest('controllers');
    await page.waitForFunction(() => {
      const s = window.__integration.menu.app.xr.input.inputSources;
      return s.length === 2 && s.every(s => !s.hand);
    });
    const squeeze = v => page.evaluate(v => { for (const h of ['left', 'right']) window.__xrDevice.controllers[h].updateButtonValue('squeeze', v); }, v);
    // The app asks to release and hold again when a measurement does not take.
    for (let attempt = 1; ; attempt++) {
      await page.waitForTimeout(1000);
      await squeeze(1);
      try {
        await page.waitForFunction(() => {
          const x = window.__integration, s = x.game.getBodyCalibrationSnapshot();
          return x.round5.route === 'home' || (s.source === 'xr' && s.fresh && s.tracking && s.calibrationId && ['measured', 'restored'].includes(s.status));
        }, null, { timeout: 60000 });
        break;
      } catch (error) {
        if (attempt === 4) throw error;
        step(`calibration hold ${attempt} did not take; holding again`);
      } finally {
        await squeeze(0);
      }
    }
    await page.waitForTimeout(1200);
    if (await route() === 'setup-vr') {
      const id = await item('enter-vr'); // Continue
      await aim(id, 'controllers');
      await page.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 1));
      await page.waitForTimeout(400);
      await page.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 0));
    }
    step('body calibration done with controllers');
  }
  await waitRoute('home');
  await rest('controllers');
  await page.evaluate(() => { window.__xrDevice.primaryInputMode = 'hand'; });
  await rest('hands');
  await waitHands();
  step('Home reached in VR; back to tracked hands');
}

/**
 * Saves the canvas as drawn by one frame. page.screenshot can miss the WebGL buffer between slow XR
 * frames and save only the page background, so read it in postrender and fail on a blank image.
 */
async function shot(name) {
  const image = await page.evaluate(() => new Promise(resolve => {
    const app = window.__integration.menu.app;
    app.once('postrender', () => {
      const source = app.graphicsDevice.canvas, sample = document.createElement('canvas');
      sample.width = 160; sample.height = 100;
      const g = sample.getContext('2d');
      g.drawImage(source, 0, 0, sample.width, sample.height);
      const data = g.getImageData(0, 0, sample.width, sample.height).data, colours = new Set();
      let opaque = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] > 250) opaque++;
        colours.add((data[i] >> 3) << 10 | (data[i + 1] >> 3) << 5 | data[i + 2] >> 3);
      }
      resolve({ url: source.toDataURL('image/png'), opaque: opaque / (data.length / 4), colours: colours.size });
    });
  }));
  await writeFile(join(args.out, name), Buffer.from(image.url.split(',')[1], 'base64'));
  report.screenshots[name] = { opaque: image.opaque, colours: image.colours };
  assert(image.opaque > .9 && image.colours > 100, `${name} is blank: ${JSON.stringify(report.screenshots[name])}`);
}

try {
  browser = await chromium.launch({ executablePath: args.chrome, headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, serviceWorkers: 'block' });
  await context.route('**/*', request => {
    const target = new URL(request.request().url());
    if (target.origin === url.origin) return request.continue();
    const name = target.origin + target.pathname;
    const fixture = target.origin === 'https://api.aerobeat-workouts.com' && fixtures.get(target.pathname);
    if (fixture && request.request().method() === 'GET') {
      report.stubbed[name] = (report.stubbed[name] ?? 0) + 1;
      return request.fulfill({ json: fixture, headers: { 'access-control-allow-origin': '*' } });
    }
    report.blocked[name] = (report.blocked[name] ?? 0) + 1;
    return request.abort('blockedbyclient');
  });
  page = await context.newPage();
  page.setDefaultTimeout(180000);
  page.on('pageerror', error => report.pageErrors.push(error.message));
  await page.addInitScript({ content: init });
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });

  await onboard();
  const hero = await item('v2-hero');
  await shot('home-before-pinch.png');

  const read = () => page.evaluate(() => ({ ...window.__jointCalls, at: performance.now() }));
  const before = await read();
  await page.waitForTimeout(2000);
  const after = await read();
  report.hands = await handState();
  report.counts = { ms: Math.round(after.at - before.at), getJointPose: after.getJointPose - before.getJointPose,
    fillPoses: after.fillPoses - before.fillPoses, fillJointRadii: after.fillJointRadii - before.fillJointRadii };
  step(`joint calls on Home: ${JSON.stringify(report.counts)}`);
  assert(report.hands.length === 2 && report.hands.every(h => h.hand && h.tracking), 'expected two tracked hands');
  if (legacy) {
    assert(report.counts.getJointPose > 0, 'legacy build: expected getJointPose calls');
    assert.equal(report.counts.fillPoses, 0, 'legacy build: expected no fillPoses calls');
  } else {
    assert(report.counts.fillPoses > 0, 'expected fillPoses calls');
    assert(report.counts.fillJointRadii > 0, 'expected fillJointRadii calls');
    assert.equal(report.counts.getJointPose, 0, 'expected no getJointPose calls');
  }

  await aim(hero, 'hands');
  assert.equal(await route(), 'home');
  const selects = await page.evaluate(() => window.__integration.menu.xr.selects);
  await shot('home-hero-aimed.png');
  // A real IWER pinch: the runtime raises selectstart/select from the hand's pinch value.
  await page.evaluate(() => window.__xrDevice.hands.right.updatePinchValue(1));
  await page.waitForFunction(n => window.__integration.menu.xr.selects > n, selects, { polling: 80 });
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__xrDevice.hands.right.updatePinchValue(0));
  await waitRoute('preview');
  await page.waitForFunction(() => !window.__integration.menu.moving);
  await page.waitForTimeout(1500);
  report.route = await route();
  report.selects = await page.evaluate(() => window.__integration.menu.xr.selects) - selects;
  await shot('preview-after-pinch.png');
  step(`pinch selected the Home hero; route ${report.route}`);
  assert.equal(report.route, 'preview');
  assert.deepEqual(report.pageErrors, [], 'page errors');
  report.passed = true;
} catch (error) {
  report.error = String(error?.stack ?? error);
  console.error(report.error);
  if (page) {
    report.route = await route().catch(() => null);
    report.menu = await page.evaluate(() => {
      const x = window.__integration, m = x?.menu;
      return m && { moving: m.moving, vr: m.xr.available, active: m.xr.active, items: [...x.round5.kit.items].filter(p => p.alive)
        .map(p => ({ key: p.key ?? p.name, show: p.show, want: p.want, live: Boolean(p.target?.live), hidden: Boolean(p.hidden), disabled: Boolean(p.disabled) })) };
    }).catch(error => String(error));
    await page.screenshot({ path: join(args.out, 'failure.png') }).catch(() => {});
  }
  process.exitCode = 1;
} finally {
  await browser?.close();
  await writeFile(join(args.out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(`${report.passed ? 'PASS' : 'FAIL'} (${report.expect}) ${join(args.out, 'report.json')}`);
}
