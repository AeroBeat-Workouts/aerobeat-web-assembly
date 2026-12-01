// @ts-check
// Browser render mode for scripts/replay-vr-capture.mjs --render (Bead aerobeat-web-assembly-m5ix.17).
// Opens the VR review page in Chromium with the IWER emulated Quest (as scripts/e2e-vr-visual-test.mjs
// does), imports the captured BeatSaver map and difficulty, starts "Play in VR", and drives the emulated
// head, controllers and tracked hands from the recorded poses: before the run plays by recorded wall time
// (the T-pose), then locked to the song clock. Watch with --headed; --shots=N saves N screenshots.
// This is a viewer: the page judges live again, so its result can differ by frame timing. The exact
// re-judge is the offline replay (no --render).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { xrCaptureFramePoses } from '../src/xr-capture-replay.js';

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PUBLIC_URL = 'https://www.aerobeat-workouts.com/review/vr-visual-test/index.html';

/** Compact rows for the page: [tMs, songMs, srcL, srcR, head7, gripL7, gripR7, handL7, handR7] (NaN = absent -> null). */
function frameRows(capture) {
  const rows = [], n = capture.header.tables.xr.rows, src = { none: 0, controller: 1, hand: 2 };
  const flat = (p) => p ? [p.position.x, p.position.y, p.position.z, p.orientation.x, p.orientation.y, p.orientation.z, p.orientation.w] : [null, null, null, null, null, null, null];
  for (let r = 0; r < n; r++) { const f = xrCaptureFramePoses(capture, r); rows.push([f.tMs, Number.isNaN(f.songMs) ? null : f.songMs, src[f.sources.left], src[f.sources.right], ...flat(f.head), ...flat(f.grips.left), ...flat(f.grips.right), ...flat(f.hands.left), ...flat(f.hands.right)]); }
  return rows;
}

/** @param {any} capture @param {{file:string, speed?:number, headed?:boolean, url?:string, shots?:number}} options */
export async function renderXrCapture(capture, options) {
  const h = capture.header, map = h.map ?? {};
  const args = process.argv.slice(2), arg = (n) => args.find((a) => a.startsWith(`--${n}=`))?.split('=').slice(1).join('=');
  const url = options.url ?? arg('url') ?? process.env.AEROBEAT_E2E_URL ?? PUBLIC_URL;
  const shots = Number(options.shots ?? arg('shots') ?? 0);
  if (!map.beatSaverMapId) throw new Error('render needs a BeatSaver map id in the capture header');
  const iwerPath = process.env.AEROBEAT_IWER ?? path.resolve(repo, '../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js');
  if (!existsSync(iwerPath)) throw new Error(`IWER emulator not found at ${iwerPath} (set AEROBEAT_IWER)`);
  const outDir = path.join(repo, '.tmp/vr-capture-render'); mkdirSync(outDir, { recursive: true });
  const rows = frameRows(capture);
  console.log(`render ${options.file}: ${map.songName ?? map.beatSaverMapId} ${map.difficulty ?? ''} ${map.rulesetId}; ${rows.length} recorded XR frames; page ${url}`);
  const browser = await chromium.launch({ headless: options.headed !== true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
    page.on('pageerror', (e) => console.log(`  page error: ${e.message}`));
    await page.addInitScript({ content: `${readFileSync(iwerPath, 'utf8')}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => Boolean(/** @type {any} */ (document.querySelector('aero-game'))?.graph), null, { timeout: 60000 });
    const game = page.locator('aero-game');
    // Import the captured map + difficulty, then select the captured ruleset.
    await game.evaluate(async (g, m) => { await g.importBeatSaverById(m.beatSaverMapId, m.beatSaverVersionHash ?? undefined, { difficulty: m.difficulty ?? undefined, sourceId: m.beatSaverMapId }); if (g.pendingLibrarySelection) await g.pendingLibrarySelection; }, map);
    await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return !g.pendingLibrarySelection && g.downloadedPlayable(); }, null, { timeout: 120000 });
    const radio = game.locator(`aero-prototype-selector input[data-intent='gameplay-mode-select'][value='${map.rulesetId === 'boxing_collider_knee_v1' ? 'boxing_collider_v1' : map.rulesetId}']`);
    if (await radio.count()) await radio.check();
    await page.waitForTimeout(800);
    const menuButton = game.locator('[data-role="menu-button"]');
    if ((await menuButton.getAttribute('data-menu-state')) !== 'open') await menuButton.click();
    // Page-side driver: recorded poses onto the emulated headset, by wall time until playing, then by song time.
    await page.evaluate((frames) => {
      const w = /** @type {any} */ (window), g = /** @type {any} */ (document.querySelector('aero-game')), d = w.__xrDevice;
      const firstPlay = frames.findIndex((f) => f[1] !== null && f[1] > 0);
      let i = 0, wall0 = null;
      const set = (target, o, f) => { if (f[o] === null) return false; target.position.set(f[o], f[o + 1], f[o + 2]); target.quaternion.set(f[o + 3], f[o + 4], f[o + 5], f[o + 6]); return true; };
      const apply = (f) => {
        set(d, 4, f);
        const hands = f[2] === 2 || f[3] === 2;
        if (d.primaryInputMode !== (hands ? 'hand' : 'controller')) d.primaryInputMode = hands ? 'hand' : 'controller';
        ['left', 'right'].forEach((side, k) => {
          const gripAt = 11 + k * 7, handAt = 25 + k * 7;
          if (hands && f[handAt] !== null) d.hands[side].setPin({ anchor: 'middle-finger-metacarpal', target: [f[handAt], f[handAt + 1], f[handAt + 2]], wristRotation: [f[handAt + 3], f[handAt + 4], f[handAt + 5], f[handAt + 6]] });
          else set(d.controllers[side], gripAt, f);
        });
      };
      w.__render = { index: () => i, total: frames.length };
      w.__renderTimer = setInterval(() => {
        const state = g.graph.gameplay.getSnapshot().session?.state, song = g.graph.audio.getClockSnapshot().positionSeconds * 1000;
        if (state === 'playing' && firstPlay >= 0) { if (i < firstPlay) i = firstPlay; while (i + 1 < frames.length && frames[i + 1][1] !== null && frames[i + 1][1] <= song) i++; }
        else if (i < (firstPlay < 0 ? frames.length - 1 : firstPlay)) { wall0 ??= performance.now() - frames[0][0]; while (i + 1 < frames.length && frames[i + 1][0] <= performance.now() - wall0 && (firstPlay < 0 || i + 1 < firstPlay)) i++; }
        apply(frames[i]);
      }, 4);
    }, rows);
    await game.locator('[data-role="vr-play-button"]').waitFor({ state: 'visible', timeout: 20000 });
    await game.locator('[data-role="vr-play-button"]').click();
    const songEnd = rows.reduce((m, r) => (r[1] !== null && r[1] > m ? r[1] : m), 0);
    const started = Date.now(); let shot = 0, last = '';
    while (Date.now() - started < songEnd + 120000) {
      const s = await game.evaluate((g) => { const x = g.graph.gameplay.getSnapshot(); return { state: x.session?.state, song: g.graph.audio.getClockSnapshot().positionSeconds * 1000, judged: x.judgements.length, score: x.scorePartitions[0]?.score ?? 0, frame: /** @type {any} */ (window).__render.index() }; });
      const line = `${s.state} song ${(s.song / 1000).toFixed(1)} s, frame ${s.frame}/${rows.length}, judged ${s.judged}, score ${s.score}`;
      if (line !== last) { console.log(`  ${line}`); last = line; }
      if (shots > 0 && s.state === 'playing' && s.song >= (shot + 0.5) * songEnd / shots) { const file = path.join(outDir, `frame-${String(shot).padStart(2, '0')}.png`); writeFileSync(file, await page.screenshot()); console.log(`  screenshot ${path.relative(repo, file)}`); shot++; }
      if (s.frame >= rows.length - 1 || s.state === 'completed' || (s.state === 'paused_manual' && s.song >= songEnd - 50)) break;
      await page.waitForTimeout(1000);
    }
    const recorded = h.final.judgements.length, live = await game.evaluate((g) => g.graph.gameplay.getSnapshot().judgements.map((j) => `${j.eventId}:${j.result}`));
    const same = h.final.judgements.filter((j, k) => live[k] === `${j.eventId}:${j.result}`).length;
    console.log(`render done: the page judged ${live.length} events live (recorded ${recorded}; ${same} match by id and result). The exact re-judge is the offline replay.`);
  } finally { await browser.close(); }
}
