// vrperf.mjs: Quest 3 CPU-or-GPU and AR theme cost measurement on the real Latest build.
// Run through device.sh. Derrick enters VR or AR himself; this script only drives the menus
// after that, records, and leaves the page as it found it. See README.md.
//
//   node vrperf.mjs --session=<name> --song=<mapId> [--runs=5,1,2,3,4,6] [--playlist=<id>]
//   node vrperf.mjs --check [--playlist=<id>]        list songs and whether Mixed 360 is ready
//   options: --hide-theme (also on any gameplay run) --play=75 --menu=30 --difficulty=4 --wait-xr=600 --url=<page>
import { appendFileSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { THEME, RUNS, DEFAULT_ORDER, referenceMismatch, resolutionCheck, parseVrApi, pickBrowserPid, summarizeVrApi } from './lib.mjs';
import { installProbe, resolution, facts, served as servedFacts } from './probe.mjs';
import { device as deviceReader } from './device.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const flag = (name, d) => { const a = process.argv.find((x) => x === `--${name}` || x.startsWith(`--${name}=`)); return a === undefined ? d : a.includes('=') ? a.slice(name.length + 3) : true; };
const check = flag('check', false) === true;
const session = String(flag('session', new Date().toISOString().slice(0, 10)));
const order = String(flag('runs', DEFAULT_ORDER.join(','))).split(',').map(Number);
const songId = String(flag('song', ''));
const difficulty = Number(flag('difficulty', 4)), mode = String(flag('mode', 'mixed')), laneDefault = flag('lane', '360') === 'default';
let lane = laneDefault ? null : String(flag('lane', '360'));
const playSeconds = Number(flag('play', 75)), menuSeconds = Number(flag('menu', 30)), waitXr = Number(flag('wait-xr', 600));
const forceHide = flag('hide-theme', false) === true;
const baseUrl = String(flag('url', 'https://www.aerobeat-workouts.com/review/latest-game/integration.html'));
if (order.some((n) => !RUNS[n])) throw Error('bad --runs');
if (!check && !songId) throw Error('--song=<mapId> is required (find one with --check)');

const outDir = path.resolve(String(flag('out', path.join(here, 'out'))), session);
const log = (...a) => console.log(new Date().toLocaleTimeString('en-US', { timeZone: 'America/New_York' }) + ' ET', ...a);
const tell = (text) => log('DERRICK:', text);

// ---- stop rules ---------------------------------------------------------------
class Refused extends Error {}
let stop = null; // reason string: set by Ctrl-C, 429/503 or an unexpected conversion job
const halt = (why) => { if (!stop) { stop = why; log('STOP:', why); } };
let signals = 0;
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { if (++signals > 2) process.exit(130); halt(`${s}: restoring the page, then exiting`); });
const alive = () => { if (stop) throw new Refused(stop); };

const { chromium } = await import(process.env.VRPERF_PLAYWRIGHT ? pathToFileURL(process.env.VRPERF_PLAYWRIGHT).href
  : new URL('../../aerobeat-web-assembly-menu-integration/node_modules/playwright/index.mjs', import.meta.url).href);
const port = process.env.VRPERF_PORT ?? '39223';
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
const dev = deviceReader();
const bare = (u) => u.split('#')[0].split('?')[0];
const pages = browser.contexts().flatMap((c) => c.pages()).filter((x) => bare(x.url()) === baseUrl);
if (pages.length !== 1) { await browser.close(); throw Error(`expected exactly one tab at ${baseUrl}, found ${pages.length}`); }
const p = pages[0];
const ev = (fn, a) => p.evaluate(fn, a);
const sleep = async (ms) => { const end = Date.now() + ms; for (;;) { alive(); const left = end - Date.now(); if (left <= 0) return; await new Promise((r) => setTimeout(r, Math.min(250, left))); } };
async function until(fn, a, seconds, what) {
  const end = Date.now() + seconds * 1000;
  for (;;) {
    alive();
    try { const v = await ev(fn, a); if (v) return v; } catch (e) { if (!/context was destroyed|navigat/i.test(String(e))) throw e; }
    if (Date.now() > end) throw new Refused(`timed out waiting for ${what}`);
    await new Promise((r) => setTimeout(r, 250));
  }
}

// Every failed request is logged; the first API 429/503 (or a queued conversion) stops everything.
let failed = 0;
const safeUrl = (u) => { const url = new URL(u); const mv = url.searchParams.get('musicalVariants'); return url.origin + url.pathname + (mv ? `?musicalVariants=${mv}` : ''); };
const note = (row) => { failed++; mkdirSync(outDir, { recursive: true }); appendFileSync(path.join(outDir, 'failed-requests.jsonl'), JSON.stringify(row) + '\n'); log('request failed:', row.method, row.url, row.status); };
p.on('response', (r) => {
  const url = r.url(), method = r.request().method(), status = r.status();
  if (!/^https?:/.test(url)) return;
  const isApi = /\/v1\//.test(new URL(url).pathname);
  if (status >= 400) note({ at: new Date().toISOString(), method, url: safeUrl(url), status });
  if (isApi && (status === 429 || status === 503)) halt(`API ${status} on ${method} ${safeUrl(url)}`);
  if (isApi && method === 'POST' && /\/v1\/picks$/.test(new URL(url).pathname)) r.json().then((b) => { if (b?.state && b.state !== 'done') halt(`the service reports a conversion job (${b.state}) after POST /v1/picks; this tool must not start one`); }).catch(() => {});
});
p.on('requestfailed', (r) => { if (/^https?:/.test(r.url())) note({ at: new Date().toISOString(), method: r.method(), url: safeUrl(r.url()), status: r.failure()?.errorText ?? 'failed' }); });

// ---- menu driving (same onSelect('ray') contract as the original script) -------
const live = (k) => ev((k) => [...window.__integration.round5.kit.items].some((i) => [i.key, i.name, i.id].includes(k) && i.alive && !i.hidden && !i.removing && !i.disabled && i.target?.live && !i.target.disabled), k);
async function ray(k) {
  try { await until((k) => {
    const x = window.__integration, m = x.menu;
    if (!m.xr.active || m.app.xr.session.visibilityState !== 'visible' || m.moving) return false;
    const items = [...x.round5.kit.items].filter((i) => [i.key, i.name, i.id].includes(k) && i.alive && !i.hidden && !i.removing && !i.disabled && i.target?.live && !i.target.disabled);
    if (items.length !== 1) return false;
    // The game silently ignores a press on a control that is still animating in.
    if ((items[0].show ?? 1) < 0.99 || (items[0].want ?? 1) !== 1) return false;
    const hits = m.hands.targets.filter((t) => t.name === items[0].id && !t.disabled);
    if (hits.length !== 1 || !hits[0].onSelect) return false;
    hits[0].onSelect('ray');
    return true;
  }, k, 30, `menu control ${k}`); }
  catch (error) {
    if (stop) throw error;
    const seen = await ev(() => { const x = window.__integration, m = x.menu; return { route: x.round5.route, session: x.game.graph?.gameplay?.getSnapshot?.()?.session?.state, moving: m.moving, controls: [...x.round5.kit.items].filter((i) => i.alive && !i.removing && i.target).map((i) => `${i.key}/${i.name}${i.hidden ? ':hidden' : ''}${i.disabled || i.target.disabled ? ':disabled' : ''}${i.target.live ? '' : ':not-live'}`) }; }).catch((e) => e.message);
    throw new Refused(`${error.message}; screen ${JSON.stringify(seen)}`);
  }
  await sleep(1300);
}
/** Scroll (first direction, then the other) until control k is live. */
async function reach(k, ...scrolls) {
  for (const s of scrolls) for (let n = 0; n < 12; n++) { if (await live(k)) return; if (!(await live(s))) break; await ray(s); }
}
const route = () => ev(() => window.__integration.round5.route);

const XR_TYPE = { vr: 'immersive-vr', ar: 'immersive-ar' };
const xrNow = () => ev(() => { const x = window.__integration?.menu; return x?.app?.xr?.active && !x.xr.starting ? x.app.xr.type : null; }).catch(() => null);
const urlScale = () => ev(() => new URLSearchParams(location.search).get('xrscale'));

/** Load the page with or without ?xrscale, then wait for Derrick to be in the right XR mode. */
async function enter(run) {
  const want = run.scale ? String(run.scale) : null;
  if (await urlScale() !== want) {
    log(`reloading the page ${want ? `with ?xrscale=${want}` : 'without ?xrscale'} (the headset leaves VR)`);
    await p.goto(want ? `${baseUrl}?xrscale=${want}` : baseUrl, { waitUntil: 'load', timeout: 90000 });
    await until(() => Boolean(window.__integration?.round5?.route), null, 90, 'the game to load');
    await until(() => ['paid', 'admin'].includes(window.__integration.state?.athleteTier), null, 90, 'the signed-in paid account after reload');
  }
  const type = XR_TYPE[run.xr];
  if (await xrNow() !== type) {
    const now = await xrNow();
    tell(now ? `switch to ${run.xr.toUpperCase()} (button on the Home screen)` : `enter ${run.xr.toUpperCase()} in the headset`);
    const end = Date.now() + waitXr * 1000;
    while (await xrNow() !== type) {
      alive();
      if (Date.now() > end) throw new Refused(`run needs ${type}; the headset is in ${await xrNow() ?? 'no XR session'}`);
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  await until(() => { const x = window.__integration; return ['home', 'preview', 'results'].includes(x.round5.route) && !x.menu.moving && x.menu.app.xr.session?.visibilityState === 'visible'; }, null, waitXr, 'a menu screen in XR (finish any calibration pose)');
  if (await route() === 'results') { await sleep(1000); await ray('results-home'); }
  await contentLoaded();
  await sleep(2000);
}

function checkFacts(run, f) {
  const want = XR_TYPE[run.xr];
  if (f.xrType !== want) throw new Refused(`requested ${want} but the session is ${f.xrType}`);
  if (run.xr === 'ar' && f.blend !== 'alpha-blend') throw new Refused(`AR session is not alpha-blend passthrough (${f.blend})`);
  if (f.themeId !== THEME) throw new Refused(`active theme is ${f.themeId}, not ${THEME}`);
}

const referenceFile = path.join(outDir, 'reference.json');
const reference = () => existsSync(referenceFile) ? JSON.parse(readFileSync(referenceFile, 'utf8')) : null;

// ---- Preview setup -------------------------------------------------------------
/** After a reload Home shows a placeholder until the playlists arrive; its id must not be used. */
const contentLoaded = () => until(() => { const l = window.__integration.content?.playlistOfTheDay; return Boolean(l?.id) && !['loading', 'empty'].includes(l.source); }, null, 90, 'the playlists to load');
async function playlistId() {
  await contentLoaded();
  return String(flag('playlist', await ev(() => window.__integration.content.playlistOfTheDay?.id)));
}
async function openPreview(id) {
  if (await route() === 'preview' && await ev((id) => window.__integration.round5.playlistId === id, id)) return;
  if (await route() !== 'home') throw new Refused(`expected Home, found ${await route()}`);
  for (let i = 0; ; i++) {
    const info = await ev((id) => { const a = [...window.__integration.round5.kit.items].filter((i) => i.alive && !i.hidden && !i.removing);
      const hero = a.find((i) => [i.key, i.name, i.id].includes('v2-hero') && i.playlist?.id === id), card = a.find((i) => i.target?.live && !i.target.disabled && !i.disabled && i.playlist?.id === id && /^v2-card-\d+-\d+$/.test(i.key));
      return { hero: Boolean(hero), card: card?.key ?? null }; }, id);
    if (info.hero || info.card) { await ray(info.hero ? 'v2-hero' : info.card); break; }
    if (i === 13) throw new Refused('playlist not on Home: ' + id);
    await ray('v2-carousel-next');
  }
  await until((id) => window.__integration.round5.playlistId === id && Boolean(window.__integration.round5.previewSnapshot), id, 20, 'Preview');
  await sleep(2400);
}
const choices = () => ev(() => { const x = window.__integration, v = x.round5.previewSnapshot, c = x.content, m = Object.fromEntries(v.modifiers.map((o) => [o.id, o]));
  const list = [c.playlistOfTheDay, ...(c.recommended ?? [])].find((l) => l?.id === x.round5.playlistId), items = [...x.round5.kit.items].filter((i) => i.alive && !i.removing);
  return { mode: v.modes.find((o) => o.selected)?.id ?? null, lane: m.lanes?.lane ?? null, knees: Boolean(m.knees?.selected), modal: Boolean(v.modal), difficulty: x.round5.difficulty,
    themeToggle: (() => { try { return JSON.parse(localStorage.getItem('aerobeat.playInPlaylistTheme') ?? '{}')[x.round5.playlistId] !== false; } catch { return true; } })(),
    // A skipped song's row is greyed; skipped is null when the row is not built.
    songs: (list?.maps ?? []).map((s) => { const id = String(s.id ?? s.mapId), row = items.find((i) => i.key === 'preview-song-' + id); return { id, title: s.songName, skipped: row ? Boolean(row.greyed || row.baseFade === 0.5) : null }; }) }; });

/** GET only (the product's own readiness call). true = the exact mode/lane chart is already converted. */
const ready = (id, ids, ln = lane) => ev(async ([id, ids, recipe]) => {
  const x = window.__integration, c = x.content, list = [c.playlistOfTheDay, ...(c.recommended ?? [])].find((l) => l?.id === id);
  const out = [];
  for (const m of list?.maps ?? []) {
    const mapId = String(m.mapId ?? m.id);
    if (ids && !ids.includes(mapId) && !ids.includes(String(m.id))) continue;
    out.push({ mapId, title: m.songName, themeId: list.themeId ?? null, ready: await x.apiContent.variantReady({ ...m, provider: m.provider ?? 'beatsaver', mapId }, recipe, new AbortController().signal) });
  }
  return out;
}, [id, ids, { musicalVariants: { profile: 'selected-v1', mode, lane: ln, knees: false } }]);

async function applyRecipe(id) {
  await openPreview(id);
  if ((await choices()).modal && await live('preview-song-close')) await ray('preview-song-close');
  if ((await choices()).mode !== mode) await ray('preview-mode-' + mode);
  if (laneDefault) { await sleep(1500); lane = (await choices()).lane; log('lane left at its default:', lane); }
  for (let i = 0; i < 3 && (await choices()).lane !== lane; i++) { await reach('preview-mod-lanes', 'preview-workout-down', 'preview-workout-up'); await ray('preview-mod-lanes'); }
  if ((await choices()).knees) { await reach('preview-mod-knees', 'preview-workout-down', 'preview-workout-up'); await ray('preview-mod-knees'); }
  // The option list can ignore a press on a slow frame, so press, check, and press again.
  for (let i = 0; i < 4 && (await choices()).difficulty !== difficulty; i++) {
    if (!(await live(`aerobeat-${difficulty}`))) { await reach('preview-difficulty', 'preview-workout-up', 'preview-workout-down'); await ray('preview-difficulty'); }
    await reach(`aerobeat-${difficulty}`, 'preview-difficulty-options-down'); await ray(`aerobeat-${difficulty}`);
    await sleep(2000);
  }
  if ((await choices()).difficulty !== difficulty) throw new Refused(`difficulty stayed ${(await choices()).difficulty}; screen ${JSON.stringify(await ev(() => [...window.__integration.round5.kit.items].filter((i) => i.alive && !i.removing && i.target && /difficulty|aerobeat|preview-song/.test(i.key + i.name)).map((i) => `${i.key || i.name}${i.hidden ? ':hidden' : ''}${i.disabled || i.target.disabled ? ':disabled' : ''}${i.target.live ? '' : ':not-live'}`)))}`);
  if (!(await choices()).songs.some((s) => s.id === songId)) throw new Refused(`song ${songId} is not in playlist ${id} (songs there: ${JSON.stringify((await choices()).songs)})`);
  // Only the chosen song stays in the queue, so nothing else is prepared or converted.
  for (const s of (await choices()).songs) {
    const row = 'preview-song-' + s.id, rows = ['preview-songs-down', 'preview-songs-up'];
    const is = async () => (await choices()).songs.find((o) => o.id === s.id).skipped;
    if (s.skipped === null) await reach(row, ...rows);
    for (let i = 0; i < 4 && (await is()) !== (s.id !== songId); i++) {
      if (!(await choices()).modal) { await reach(row, ...rows); await ray(row); }
      await reach('preview-song-skip', 'preview-editor-down'); await ray('preview-song-skip');
      if ((await choices()).modal && await live('preview-song-close')) await ray('preview-song-close');
      await sleep(1500);
    }
  }
  const final = await choices();
}

const took = (c) => c.mode === mode && c.lane === lane && !c.knees && c.difficulty === difficulty && !c.modal && c.songs.filter((s) => !s.skipped).map((s) => s.id).join() === songId;

async function prepare(id) {
  // Preview can rebuild while the account and playlists are still settling (seen right after a
  // reload), which drops the choices. Every step checks before pressing, so apply it again.
  let final;
  for (let attempt = 1; ; attempt++) {
    await applyRecipe(id);
    await sleep(2000);
    final = await choices();
    if (took(final) || attempt === 3) break;
    log('Preview did not keep the recipe, applying it again:', JSON.stringify({ ...final, songs: final.songs.map((s) => [s.id, s.skipped]) }), 'frames/s', await ev(async () => { const a = window.__integration.menu.app, f = a.frame; await new Promise((r) => setTimeout(r, 2000)); return (a.frame - f) / 2; }));
  }
  // "Play in this playlist's theme" would switch away from Aqua when the song starts.
  const themeId = await ev((id) => { const c = window.__integration.content; return [c.playlistOfTheDay, ...(c.recommended ?? [])].find((l) => l?.id === id)?.themeId ?? null; }, id);
  if (final.themeToggle && themeId && themeId !== THEME) throw new Refused(`the playlist would switch the theme to ${themeId}; turn off "Play in this playlist's theme" on this screen, then run again`);
  const left = final.songs.filter((s) => !s.skipped).map((s) => s.id);
  if (final.mode !== mode || final.lane !== lane || final.knees || final.difficulty !== difficulty || final.modal || left.join() !== songId) throw new Refused(`Preview did not take the requested recipe: ${JSON.stringify({ ...final, songs: left })}`);
  await reach('preview-workout-cta', 'preview-songs-up', 'preview-workout-down');
  return final;
}

const screenState = () => ev(() => { const x = window.__integration, m = x.menu; return { route: x.round5.route, session: x.game.graph?.gameplay?.getSnapshot?.()?.session?.state, moving: m.moving,
  controls: [...x.round5.kit.items].filter((i) => i.alive && !i.removing && i.target && /pause|between|results/.test(i.key + i.name)).map((i) => `${i.name || i.key}${i.hidden ? ':hidden' : ''}${i.disabled || i.target.disabled ? ':disabled' : ''}${i.target.live ? '' : ':not-live'}:${m.hands.targets.filter((t) => t.name === i.id && t.onSelect && !t.disabled).length}`) }; }).catch((e) => e.message);
async function endWorkout() {
  // Pause (the game's own pause), then Exit workout as an athlete would. Press again if the screen did not react.
  const out = () => ev(() => ['results', 'home', 'preview'].includes(window.__integration.round5.route) && !window.__integration.menu.moving);
  if (!(await out())) {
    if (await route() === 'playing') await ev(() => window.__integration.game.pause('vrperf_run_done'));
    await sleep(2000);
    for (let i = 0; i < 4 && !(await out()); i++) {
      if (await route() === 'paused' && await live('pause-exit')) await ray('pause-exit');
      else if (await live('between-exit')) await ray('between-exit');
      for (let t = 0; t < 20 && !(await out()); t++) await sleep(500);
      if (!(await out())) log('still in the workout after Exit:', JSON.stringify(await screenState()));
    }
  }
  if (!(await out())) throw new Refused('could not leave the workout; screen ' + JSON.stringify(await screenState()));
  await sleep(2500);
  if (await route() === 'results') await ray('results-home');
}

// ---- one run -------------------------------------------------------------------
async function measure(n) {
  const run = { ...RUNS[n] };
  if (forceHide && run.kind === 'game') run.hideTheme = true;
  const file = path.join(outDir, `run${n}.jsonl`);
  if (existsSync(file)) throw new Refused(`${file} exists; use a new --session or delete that file to repeat the run`);
  log(`---- run ${n}: ${run.name} ----`);
  await enter(run);
  const f = await ev(facts);
  checkFacts(run, f);
  if (!['paid', 'admin'].includes(f.tier)) throw new Refused(`Mixed 360 needs a paid account; this tab is ${f.tier ?? 'guest'}`);
  const res = await ev(resolution);
  if (!res) throw new Refused('no XR layer');
  if (run.scale && (res.urlScale !== String(run.scale) || Math.abs(res.requestedScale - run.scale) > 1e-6)) throw new Refused(`?xrscale=${run.scale} was not applied (requested scale ${res.requestedScale})`);
  if (!run.scale && (res.urlScale !== null || (res.requestedScale ?? 1) !== 1)) throw new Refused(`this run needs full resolution but the requested scale is ${res.requestedScale}`);

  const id = run.kind === 'game' ? await playlistId() : null;
  let recipe = null, identity = null;
  if (run.kind === 'game') {
    recipe = await prepare(id);
    const [song] = await ready(id, [songId]);
    if (song?.ready !== true) throw new Refused(`Mixed 360 is not confirmed ready for song ${songId} (answer: ${song ? song.ready : 'song not found'}); not pressing Workout`);
    const now = await ev(facts);
    checkFacts(run, now);
    identity = { themeId: now.themeId, mapId: songId, difficulty, mode, lane, build: now.build, foveation: now.foveation };
    const ref = reference();
    if (ref) { const diff = referenceMismatch(ref, identity); if (diff.length) throw new Refused('differs from the first gameplay run. ' + diff.join('; ')); }
  } else if (await route() !== 'home') throw new Refused(`the menu run is measured on Home; the screen is ${await route()}`);

  // Headset facts before the run.
  const clock = await dev.clock(), batteryBefore = await dev.battery();
  mkdirSync(outDir, { recursive: true });
  const row = (v) => appendFileSync(file, JSON.stringify(v) + '\n');
  row({ type: 'meta', run: n, name: run.name, kind: run.kind, xr: run.xr, scale: run.scale ?? 1, hideTheme: Boolean(run.hideTheme), at: new Date().toISOString(), playlist: id, recipe, identity, ...f, resolution: res, clock, batteryBefore });

  const invalid = new Set();
  let hostStart = null, hostEnd = null, resEnd = null, census = null, restored = null;
  const drain = async () => {
    const v = await ev(() => window.__vrperf.drain());
    row({ type: 'chunk', ...v });
    for (const s of v.samples) {
      if (s.xrType !== XR_TYPE[run.xr]) invalid.add(`XR type changed to ${s.xrType}`);
      if (s.visible !== 'visible') invalid.add('headset view was hidden (system menu or headset off)');
      if (s.themeId !== THEME) invalid.add(`theme changed to ${s.themeId}`);
      if (run.hideTheme && (s.themeVisible || s.themeLayersOn.length)) invalid.add(`theme still drawable: ${s.themeVisible} meshes, layers [${s.themeLayersOn}]`);
    }
    if (run.hideTheme && v.frames.some((r) => r[7] > 0)) invalid.add('the theme was drawn while it should be hidden');
    return v;
  };
  await ev(installProbe);
  try {
    if (run.kind === 'menu') {
      await sleep(2000); await ev(() => window.__vrperf.drain());
      hostStart = Date.now() / 1000;
      for (let t = 0; t < menuSeconds; t += 2) { await sleep(Math.min(2, menuSeconds - t) * 1000); await drain(); if (await route() !== 'home') invalid.add('left Home during the menu run'); }
      hostEnd = Date.now() / 1000;
      census = await ev(() => window.__vrperf.census());
    } else {
      await ray('preview-workout-cta');
      log('Workout pressed; waiting for the song.');
      const queue = await until(() => window.__integration.state.run?.queue?.map((m) => String(m.id ?? m.mapId)), null, 30, 'the workout queue');
      if (queue.join() !== songId) { await ray('between-exit').catch(() => ray('pause-exit')); throw new Refused(`the workout queue is ${queue.join()}, not only ${songId}`); }
      await until(() => { const x = window.__integration; return x.game.graph.gameplay.getSnapshot().session?.state === 'playing' && x.game.graph.audio.getClockSnapshot().playing; }, null, 240, 'the song to start (do any pose the headset asks for)');
      if (run.hideTheme) { await ev(() => window.__vrperf.hideTheme()); log('theme hidden'); await sleep(500); }
      await ev(() => window.__vrperf.drain()); // nothing before this instant is measured
      hostStart = Date.now() / 1000;
      const servedRow = await ev(servedFacts);
      row({ type: 'served', ...servedRow });
      if (difficulty === 4 && !/-expert$/.test(servedRow.packageId ?? '')) invalid.add(`served package is not Expert: ${servedRow.packageId}`);
      if (String(servedRow.mapId) !== songId) throw new Refused(`served song is ${servedRow.mapId}, not ${songId}`);
      if (servedRow.themeId !== THEME) throw new Refused(`theme at song start is ${servedRow.themeId}, not ${THEME}`);
      if (!servedRow.timeline) invalid.add('no authored plan loaded: turn marking impossible');
      if (!reference()) writeFileSync(referenceFile, JSON.stringify(identity, null, 1));
      log(`playing ${servedRow.song}; recording ${playSeconds} s`);
      for (let t = 0; t < playSeconds; t += 2) {
        await sleep(Math.min(2, playSeconds - t) * 1000);
        const last = (await drain()).samples.at(-1);
        if (last && last.state !== 'playing') { invalid.add(`song stopped early (${last.state} on ${last.route})`); break; }
      }
      hostEnd = Date.now() / 1000;
      census = await ev(() => window.__vrperf.census());
      resEnd = await ev(resolution);
      if (run.hideTheme) {
        const before = await ev(() => { const d = window.__vrperf.drain(); window.__vrperf.restoreTheme(); return d.themeDrawTotal; });
        await sleep(1500);
        const after = await ev(() => ({ total: window.__vrperf.drain().themeDrawTotal, sample: window.__vrperf.sample(), census: window.__vrperf.census() }));
        restored = { themeDraws: after.total - before, themeLayersOn: after.sample.themeLayersOn, themeMeshes: after.census.theme };
        log('theme restored:', restored.themeDraws, 'theme draws since, layers', restored.themeLayersOn.join(', '));
        if (!restored.themeDraws) invalid.add('theme did not draw again after restore');
      }
    }
    resEnd ??= await ev(resolution);
  } catch (error) {
    invalid.add(`aborted: ${error.message ?? error}`);
    row({ type: 'result', valid: false, reasons: [...invalid] });
    throw error;
  } finally {
    await ev(() => window.__vrperf?.uninstall()).catch(() => {});
  }

  const batteryAfter = await dev.battery(), text = await dev.vrapi(), processes = await dev.processes();
  let vrapi;
  if (typeof text === 'string') {
    const offset = clock?.offsetSeconds ?? 0;
    const lines = parseVrApi(text).filter((l) => l.t - offset >= hostStart && l.t - offset <= hostEnd + 1);
    writeFileSync(path.join(outDir, `run${n}-vrapi.log`), text);
    const names = processes && !processes.error ? processes : {};
    const pick = pickBrowserPid(lines, names);
    vrapi = { pid: pick.pid, how: pick.how, pids: Object.fromEntries([...new Set(lines.map((l) => l.pid))].map((pid) => [pid, names[pid] ?? null])), summary: summarizeVrApi(lines.filter((l) => l.pid === pick.pid)) };
  } else vrapi = { error: text?.error ?? 'no adb command (VRPERF_ADB unset)' };
  row({ type: 'result', valid: invalid.size === 0, reasons: [...invalid], window: { hostStart, hostEnd }, resolutionEnd: resEnd, census, restored, batteryAfter, vrapi });
  log(`run ${n}`, invalid.size ? 'INVALID: ' + [...invalid].join('; ') : 'ok.', 'Headset log:', vrapi.summary ? `${vrapi.summary.fps} fps, App ${vrapi.summary.appGpuMs} ms (${vrapi.how})` : vrapi.error ?? vrapi.how);
  if (run.kind === 'game') await endWorkout();
}

// ---- main ----------------------------------------------------------------------
const SAVED_KEY = 'aerobeat.previewChoices.v1';
let saved, code = 0;
try {
  await until(() => Boolean(window.__integration?.round5?.route), null, 90, 'the game to load');
  if (check) {
    const id = await playlistId(), f = await ev(facts);
    log('playlist', id, '| tier', f.tier, '| active theme', f.themeId);
    for (const ln of laneDefault ? ['off', '90', '360'] : [lane]) for (const s of await ready(id, null, ln)) log(`  ${mode}/${ln}`,`  ${s.mapId}  ${s.ready === true ? 'READY    ' : s.ready === false ? 'not ready' : 'unknown  '}  ${s.title}${s.themeId ? `  (playlist theme ${s.themeId})` : ''}`);
  } else {
    saved = await ev((k) => ({ value: localStorage.getItem(k) }), SAVED_KEY);
    for (const n of order) await measure(n);
    const sizes = (n) => { const f = path.join(outDir, `run${n}.jsonl`); if (!existsSync(f)) return null;
      const rows = readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)), meta = rows.find((r) => r.type === 'meta'), end = rows.find((r) => r.type === 'result')?.resolutionEnd;
      return meta?.resolution && { ...meta.resolution, end }; };
    if (order.some((n) => n === 2 || n === 5) && sizes(2) && sizes(5)) {
      const c = resolutionCheck(sizes(2), sizes(5));
      if (!c.valid) throw new Refused(`run 5 size check FAILED, the 0.7 scale was not applied: ${c.why}`);
      log('run 5 size check ok:', c.why);
    }
    log(`all runs done. Next: node report.mjs ${path.relative(here, outDir) || outDir}`);
    tell('finished. You can take the headset off.');
  }
} catch (error) {
  code = stop?.startsWith('SIG') ? 130 : error instanceof Refused ? 3 : 1;
  log(error instanceof Refused ? `REFUSED: ${error.message}` : error.stack ?? error);
  // Pause a running song locally so nothing more plays or is requested.
  await ev(() => { const g = window.__integration?.game; if (g?.graph?.gameplay.getSnapshot().session?.state === 'playing') return g.pause('vrperf_stop'); }).catch(() => {});
} finally {
  await ev(() => window.__vrperf?.uninstall()).catch(() => {});
  if (saved) await ev(([k, v]) => { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }, [SAVED_KEY, saved.value]).catch((e) => log('could not restore saved Preview choices:', e.message));
  // Never leave the tab on the reduced-resolution address.
  if (!check && await urlScale().catch(() => null) !== null) await p.goto(baseUrl, { waitUntil: 'load', timeout: 60000 }).catch((e) => log('could not reload the plain page:', e.message));
  await browser.close().catch(() => {});
  if (failed) log(`${failed} failed requests; see ${path.join(outDir, 'failed-requests.jsonl')}`);
}
process.exit(code);
