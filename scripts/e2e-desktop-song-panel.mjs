// Desktop Guest subset of e2e-integration.mjs (Round5 native mouse + fake webcam).
// node scripts/e2e-desktop-song-panel.mjs <built-game-url> <output-directory>
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [, , url, out] = process.argv;
const { AEROBEAT_E2E_BROWSER_WS: ws, AEROBEAT_E2E_CAMERA_Y4M: camera } = process.env;
assert(url && out && (ws || camera), 'Supply Game URL, output directory and an assigned browser WS or absolute T-pose Y4M');
await mkdir(out, { recursive: true });

// Observe the actual paint on each kit backing canvas, not catalog metadata alone.
function observePaint() {
  const paints = new WeakMap();
  window.songPaint = canvas => paints.get(canvas);
  const proto = CanvasRenderingContext2D.prototype;
  for (const name of ['drawImage', 'fillText']) {
    const original = proto[name];
    proto[name] = function (value, ...args) {
      const result = original.call(this, value, ...args);
      const paint = paints.get(this.canvas) ?? { media: [], text: [] };
      if (name === 'drawImage') paint.media.push(value.currentSrc || value.src || value.constructor.name);
      else paint.text.push(String(value));
      paints.set(this.canvas, paint);
      return result;
    };
  }
}

async function select(page, key) {
  console.log('Selecting', key);
  const point = await page.waitForFunction(key => {
    const x = window.__integration, menu = x?.menu;
    const p = [...(x?.round5.kit?.items ?? [])].find(p => p.key === key && p.alive && !p.removing && !p.hidden);
    if (!p || p.disabled || p.show < .99 || p.want !== 1 || !p.target?.live || menu.moving) return false;
    const hit = menu.hands.targetsOnScreen()[p.id];
    const pos = menu.context.camera.camera.worldToScreen(p.root.getPosition());
    if (!hit || pos.x < hit.left || pos.x > hit.right || pos.y < hit.top || pos.y > hit.bottom) return false;
    const canvas = menu.app.graphicsDevice.canvas, b = canvas.getBoundingClientRect();
    return [b.left + pos.x * b.width / canvas.width, b.top + pos.y * b.height / canvas.height];
  }, key, { timeout: 120000 });
  const [x, y] = await point.jsonValue();
  await page.mouse.click(x, y, { delay: 80 });
  await page.mouse.move(1, 1);
}

function playingHud() {
  const x = window.__integration, run = x.state.run, graph = x.game.graph;
  if (x.round5.route !== 'playing' || !run || !graph) return false;
  const session = graph.gameplay.getSnapshot().session, clock = graph.audio.getClockSnapshot();
  if (session?.state !== 'playing' || !clock.playing || clock.positionSeconds < .25) return false;
  const parts = [...x.round5.kit.items].filter(p => p.alive && !p.removing && !p.hidden && p.show >= .99);
  const find = key => parts.find(p => p.key === key);
  const score = find('hud-panel'), song = find('hud-song-panel'), plate = find('hud-song');
  if (!score || !song || !plate) return false;
  const bounds = ({ x, y, w, h }) => ({ left: x - w / 2, top: y - h / 2, w, h });
  return { guest: run.guest && !x.auth.signedIn, desktop: !run.xr && !x.menu.xr.active, purpose: session.purpose,
    build: x.build?.['@aerobeat/web-assembly'], map: run.map.id, title: run.map.songName,
    cover: new URL(run.map.cover, document.baseURI).href, seconds: clock.positionSeconds,
    score: bounds(score), song: bounds(song), plate: bounds(plate), paint: window.songPaint(plate.canvas) };
}

async function capture(browser, blockedCover) {
  const label = blockedCover ? 'desktop-no-cover' : 'desktop-cover';
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, permissions: ['camera'] });
  try {
    const page = await context.newPage();
    page.on('pageerror', error => console.error(error.message));
    page.on('requestfailed', request => console.error(request.failure()?.errorText, new URL(request.url()).hostname));
    page.on('console', msg => { if (msg.type() === 'error') console.error(msg.text().slice(0, 150)); });
    await page.addInitScript(observePaint);
    const report = () => page.evaluate(() => {
      const x = window.__integration;
      return { route: x?.round5?.route, calibration: x?.game.getBodyCalibrationSnapshot()?.status,
        targets: [...(x?.round5?.kit?.items ?? [])].filter(p => p.target?.live && !p.hidden).map(p => p.key).slice(0, 10) };
    }).then(console.log).catch(() => {});
    const timer = setInterval(report, 15000);
    page.once('close', () => clearInterval(timer));
    let blocked = 0;
    if (blockedCover) await page.route(u => u.href === blockedCover, route => {
      if (route.request().resourceType() !== 'image') return route.continue();
      blocked++;
      return route.abort('blockedbyclient');
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await select(page, 'setup-webcam');
    await page.waitForFunction(() => {
      const t = window.__integration.game.getBodyTrackingSnapshot();
      return t.state === 'ready' && !t.error && t.feed?.source.readyState >= 2 && t.feed.width > 0 && t.feed.height > 0;
    }, null, { timeout: 120000 });
    await select(page, 'camera-continue'); // Next; successful first calibration returns to Home automatically.
    await page.screenshot({ path: join(out, 'calibration.png') });
    await select(page, 'v2-hero');
    await select(page, 'preview-workout-cta');
    await page.waitForFunction(playingHud, null, { timeout: 180000 });
    const path = join(out, `${label}.png`);
    await page.screenshot({ path });
    const hud = await page.evaluate(playingHud);
    console.log(JSON.stringify({ label, path, blocked, hud }));
    assert(hud.guest && hud.desktop && hud.purpose === 'play', 'Expected desktop Guest still playing');
    assert(hud.map && hud.title && hud.song.w > 0 && hud.song.h > 0 && hud.score.h > 0);
    assert.equal(hud.song.top, hud.score.top, 'Song panel must align with hud-panel');
    assert.deepEqual(hud.plate, hud.song, 'Backing plate must match the song panel');
    assert(hud.paint.text.join(' ').includes(hud.title), 'Missing song title on HUD');
    assert.deepEqual(hud.paint.media, blockedCover ? [] : [hud.cover], 'Unexpected song artwork/video');
    if (blockedCover) assert(blocked > 0 && hud.cover === blockedCover, 'Expected the exact map image to be blocked');
    return hud;
  } finally { await context.close(); }
}

const browser = ws ? await chromium.connect(ws) : await chromium.launch({ args: [
  ...(process.env.AEROBEAT_VULKAN === '1' ? ['--use-angle=vulkan'] : []),
  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
  `--use-file-for-fake-video-capture=${camera}`, '--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader',
] });
try {
  const covered = await capture(browser);
  const compact = await capture(browser, covered.cover);
  assert.equal(compact.map, covered.map);
  assert.equal(compact.song.top, covered.song.top);
  assert.equal(compact.song.w, covered.song.w);
  assert(compact.song.h < covered.song.h, 'Missing artwork still reserves its height');
  console.log('PASS desktop Guest song panel');
} finally { await browser.close(); }
