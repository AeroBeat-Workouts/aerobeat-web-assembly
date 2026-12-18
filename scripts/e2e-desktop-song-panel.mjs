// Desktop Guest subset of e2e-integration.mjs (Round5 native mouse + fake webcam).
// node scripts/e2e-desktop-song-panel.mjs <built-game-url> <output-directory> [--score-reset | --countdown]
// --countdown records Guest startup through 3, 2, 1 and gameplay instead of comparing artwork.
// --score-reset runs the start/restart journey instead of the artwork comparison.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [, , url, out] = process.argv;
const scoreReset = process.argv.includes('--score-reset');
const countdown = process.argv.includes('--countdown');
assert(!(scoreReset && countdown), 'Choose either --score-reset or --countdown');
const { AEROBEAT_E2E_BROWSER_WS: ws, AEROBEAT_E2E_CAMERA_Y4M: camera } = process.env;
assert(url && out && (ws || camera), 'Supply Game URL, output directory and an assigned browser WS or absolute T-pose Y4M');
await mkdir(out, { recursive: true });

// Observe the actual paint on each kit backing canvas, not catalog metadata alone.
function observePaint(reset) {
  const paints = new WeakMap();
  window.songPaint = canvas => paints.get(canvas);
  const proto = CanvasRenderingContext2D.prototype;
  if (reset) {
    const clear = proto.clearRect;
    proto.clearRect = function (...args) {
      const result = clear.apply(this, args);
      paints.delete(this.canvas);
      return result;
    };
  }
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
    const p = [...(x?.round5?.kit?.items ?? [])].find(p => p.key === key && p.alive && !p.removing && !p.hidden);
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

function playingHud(reset) {
  const x = window.__integration, run = x.state.run, graph = x.game.graph;
  if (x.round5.route !== 'playing' || !run || !graph) return false;
  const session = graph.gameplay.getSnapshot().session, clock = graph.audio.getClockSnapshot();
  if (session?.state !== 'playing' || !clock.playing || clock.positionSeconds < (reset ? 0 : .25)) return false;
  const parts = [...x.round5.kit.items].filter(p => p.alive && !p.removing && !p.hidden && p.show >= .99);
  const find = key => parts.find(p => p.key === key);
  if (reset) {
    // Sample the first visible playing panel, never wait for the expected values.
    if (!find('hud-panel')) return false;
    const text = window.songPaint(find('hud-score')?.canvas)?.text ?? [];
    return { guest: run.guest && !x.auth.signedIn, desktop: !run.xr && !x.menu.xr.active, purpose: session.purpose,
      build: x.build?.['@aerobeat/web-assembly'], map: run.map.id, seconds: clock.positionSeconds,
      text: text.slice(Math.max(0, text.lastIndexOf('SCORE'))) };
  }
  const score = find('hud-panel'), song = find('hud-song-panel'), plate = find('hud-song');
  if (!score || !song || !plate) return false;
  const bounds = ({ x, y, w, h }) => ({ left: x - w / 2, top: y - h / 2, w, h });
  return { guest: run.guest && !x.auth.signedIn, desktop: !run.xr && !x.menu.xr.active, purpose: session.purpose,
    build: x.build?.['@aerobeat/web-assembly'], map: run.map.id, title: run.map.songName,
    cover: new URL(run.map.cover, document.baseURI).href, seconds: clock.positionSeconds,
    score: bounds(score), song: bounds(song), plate: bounds(plate), paint: window.songPaint(plate.canvas) };
}

async function checkScoreReset(page) {
  async function start(label) {
    const hud = await (await page.waitForFunction(playingHud, true, { timeout: 180000 })).jsonValue();
    const path = join(out, `${label}.png`);
    await page.screenshot({ path });
    console.log(JSON.stringify({ label, path, hud }));
    assert(hud.guest && hud.desktop && hud.purpose === 'play' && hud.map, 'Expected desktop Guest play');
    return hud;
  }
  const first = await start('desktop-score-start');
  // The held T-pose webcam pauses the song before the three-second mark.
  await page.waitForFunction(() => {
    const x = window.__integration;
    return x.round5.route === 'paused' && x.game.graph.gameplay.getSnapshot().session?.state === 'paused_manual';
  });
  await select(page, 'pause-restart');
  const restarted = await start('desktop-score-restart');
  assert.equal(restarted.map, first.map, 'Restart must replay the same song');
  for (const hud of [first, restarted]) {
    assert(hud.seconds < 3, `Missed song start: ${hud.seconds}s`);
    assert.deepEqual(hud.text, ['SCORE', '0', 'Combo', '0', 'Multiplier', '1x'], 'Unexpected starting hud-score paint');
  }
  console.log('PASS desktop Guest starting score and Pause > Restart');
}

async function checkCountdown(page, reason, prefix) {
  let map;
  for (const digit of [3, 2, 1]) {
    const frame = await (await page.waitForFunction(digit => {
      const x = window.__integration;
      if (x.round5?.route !== 'paused') return false;
      const { session, countdown } = x.game.graph.gameplay.getSnapshot();
      if (session?.state !== 'countdown' || countdown?.value !== digit) return false;
      const parts = [...x.round5.kit.items].filter(p => p.alive && !p.removing && !p.hidden && p.show >= .99);
      if ([...x.round5.kit.items].some(p => p.alive && p.show > 0 && p.key?.startsWith('between-'))) return false;
      const plate = parts.find(p => p.key === 'resume-countdown');
      if (!plate || window.songPaint(plate.canvas)?.text.at(-1) !== String(digit)) return false;
      return { digit, reason: countdown.reason, map: x.state.run.map.id, visible: parts.map(p => p.key) };
    }, digit, { timeout: digit === 3 && reason === 'initial_start' ? 180000 : 6000 })).jsonValue();
    const path = join(out, `${prefix}-${digit}.png`);
    await page.screenshot({ path });
    console.log(JSON.stringify({ path, frame }));
    assert.equal(frame.reason, reason);
    assert(!frame.visible.includes('pause-panel') && !frame.visible.includes('pause-resume'), 'Pause UI overlaps countdown');
    if (digit === 3) map = frame.map;
    assert.equal(frame.map, map);
  }
  const hud = await (await page.waitForFunction(playingHud, true, { timeout: 6000 })).jsonValue();
  const path = join(out, `${prefix}-gameplay.png`);
  await page.screenshot({ path });
  console.log(JSON.stringify({ path, hud }));
  assert(hud.guest && hud.desktop && hud.purpose === 'play' && hud.map, 'Expected desktop Guest play');
  assert.equal(hud.map, map);
  return hud;
}

async function compareCountdown(page) {
  const first = await checkCountdown(page, 'initial_start', 'desktop-countdown');
  // The held T-pose triggers a real manual pause.
  await select(page, 'pause-resume');
  const resumed = await checkCountdown(page, 'manual_resume', 'desktop-resume');
  assert.equal(resumed.map, first.map);
  assert(resumed.seconds > first.seconds, 'Expected playback to continue');
}

async function capture(browser, blockedCover) {
  const label = blockedCover ? 'desktop-no-cover' : 'desktop-cover';
  const viewport = { width: 1280, height: 720 };
  const context = await browser.newContext({ viewport, permissions: ['camera'],
    recordVideo: countdown ? { dir: out, size: viewport } : undefined });
  let video;
  try {
    const page = await context.newPage();
    if (countdown) video = page.video();
    page.on('pageerror', error => console.error(error.message));
    page.on('requestfailed', request => console.error(request.failure()?.errorText, new URL(request.url()).hostname));
    page.on('console', msg => { if (msg.type() === 'error') console.error(msg.text().slice(0, 150)); });
    await page.addInitScript(observePaint, scoreReset || countdown);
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
    if (countdown) return await compareCountdown(page);
    if (scoreReset) return await checkScoreReset(page);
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
  } finally {
    await context.close();
    if (video) {
      const path = join(out, 'desktop-countdown.webm');
      await video.saveAs(path);
      await video.delete();
      console.log('Recorded', path);
    }
  }
}

const browser = ws ? await chromium.connect(ws) : await chromium.launch({ args: [
  ...(process.env.AEROBEAT_VULKAN === '1' ? ['--use-angle=vulkan'] : []),
  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
  `--use-file-for-fake-video-capture=${camera}`, '--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader',
] });
try {
  if (countdown) {
    await capture(browser);
    console.log('PASS desktop Guest song-start countdown and gameplay');
  } else if (scoreReset) await capture(browser);
  else {
    const covered = await capture(browser);
    const compact = await capture(browser, covered.cover);
    assert.equal(compact.map, covered.map);
    assert.equal(compact.song.top, covered.song.top);
    assert.equal(compact.song.w, covered.song.w);
    assert(compact.song.h < covered.song.h, 'Missing artwork still reserves its height');
    console.log('PASS desktop Guest song panel');
  }
} finally { await browser.close(); }
