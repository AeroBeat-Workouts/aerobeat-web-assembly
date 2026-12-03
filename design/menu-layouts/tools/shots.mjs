// Screenshots of every screen, flat (1600x1000) and in VR (IWER emulated Quest 3, local-floor).
//   flock ~/.dsh/projects/aerobeat/.browser.lock node design/menu-layouts/tools/shots.mjs [url] [only...]
// Writes design/menu-layouts/shots/<n>-<screen>-flat.jpg and -vr.jpg, and shots/index.html (a sheet).
// Exit 1 on any page error.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, pw, GPU_ARGS, iwerPath } from '../../components/serve.mjs';
import { checkWebcamBounds } from './webcam-bounds.mjs';
import { checkAccountChipBounds } from './account-chip-bounds.mjs';

const here = dirname(fileURLToPath(import.meta.url));
// Public-boundary captures may be retained separately from the published gallery.
const out = process.env.SHOTS_OUT || join(here, '../shots');
// Recheck all real states without rewriting already-current images; all validators remain active.
const checksOnly = process.env.SHOTS_CHECKS_ONLY === '1';
mkdirSync(out, { recursive: true });
const arg = process.argv[2]?.startsWith('http') ? process.argv[2] : null;
const newFirst = process.argv.includes('--new-first');
const only = process.argv.slice(arg ? 3 : 2).filter(a => a !== '--new-first');
let server = null, url = arg;
if (!url) { const s = await serve(); server = s.server; url = s.url.replace('/components/', '/menu-layouts/'); }

// [label, screen, params, state patch, setup js]
export const SHOTS = [
  ['welcome', 'setup', {}, { account: 'guest', returning: false }],
  ['welcome-back', 'setup', {}, { account: 'free', returning: false }],
  ['setup-webcam-permission', 'setup-webcam', {}, {}],
  ['setup-webcam-framing', 'setup-webcam', { step: 'framing' }, {}],
  ['setup-webcam-torso-only', 'setup-webcam', { step: 'torso' }, {}],
  ['tpose', 'tpose', {}, {}],
  // Signed-in Home captures include the account chip's score + second-row week stamps.
  ['home-guest', 'home', {}, { account: 'guest' }],
  ['home-free', 'home', {}, { account: 'free', score: 54, handle: 'tidal_fox#4821' }],
  ['home-premium', 'home', {}, { account: 'premium', score: 54, handle: 'tidal_fox#4821' }],
  ['premium-tip', 'home', {}, { account: 'free' }, "window.__ml.nav.go('home', {}); setTimeout(() => { const it = [...window.__ml.kit.items].find(i => i.key === 'search' && !i.removing); window.__ml.kit.showTip(it, true); }, 1500)"],
  ['playlist', 'playlist', { id: 'daily' }, { account: 'premium' }],
  ['playlist-free-locked', 'playlist', { id: 'popular' }, { account: 'free' }],
  ['options', 'options', { id: 'daily' }, { account: 'free', score: 54, handle: 'tidal_fox#4821' }],
  ['library', 'library', {}, { account: 'premium' }],
  ['play', 'play', { id: 'daily' }, { account: 'premium' }, "window.__mlStart('daily')"],
  ['between-stats-a', 'between', {}, { account: 'premium' }, "window.__mlBetween({ paused: true, option: 'A' })"],
  ['between-stats-b', 'between', {}, { account: 'premium' }, "window.__mlBetween({ paused: true, option: 'B' })"],
  ['between-stats-c', 'between', {}, { account: 'premium' }, "window.__mlBetween({ paused: true, option: 'C' })"],
  ['pause', 'pause', {}, {}, "window.__mlStart('daily', true)"],
  ['confirm-exit', 'confirm', {}, {}, "window.__mlStart('daily', true); window.__ml.nav.go('pause', {}); window.__ml.nav.go('confirm', { title: 'Exit this workout?', body: 'You go to Results. Songs you did not play are not counted.', yes: 'Exit', onYes: () => {} })"],
  ['results', 'results', { played: 4, quit: false }, { account: 'premium' }, "window.__mlStart('daily', true)"],
  ['settings', 'settings', {}, { account: 'premium' }],
  ['settings-theme', 'settings-theme', {}, { account: 'free' }],
  ['settings-comfort', 'settings-comfort', {}, {}],
  ['settings-audio', 'settings-audio', {}, {}],
  ['account', 'account', {}, { account: 'premium' }],
  ['privacy-teen', 'privacy', {}, { account: 'free', age: 'teen' }],
  ['notifications-sms', 'notifications', { sms: 'phone' }, { account: 'free', age: 'adult' }],
  ['signin-flat', 'signin', {}, { account: 'guest' }],
  ['signin-device-code', 'signin', { vr: true }, { account: 'guest' }],
  ['signin-expired', 'signin', { vr: true, status: 'expired' }, { account: 'guest' }],
  ['age', 'age', { m: 4, d: 1, y: 1994 }, { account: 'free' }],
  // Separate non-editing confirmation: birthday sentence, Change, Confirm and Back (cancel creation).
  ['age-confirm', 'age', { m: 4, d: 1, y: 1994, confirm: true }, { account: 'free' }],
  ['handle', 'handle', { name: 'tidal_fox' }, { account: 'free', age: 'adult' }],
  ['handle-vr', 'handle', { name: 'tidal_fox', vr: true }, { account: 'free', age: 'adult' }],
  ['upgrade-flat', 'upgrade', {}, { account: 'free' }],
  ['upgrade-vr', 'upgrade', { vr: true }, { account: 'free' }],
  ['upgrade-link', 'upgrade', { vr: true, link: true }, { account: 'free' }],
  ['friends-activity', 'friends', { sec: 'activity' }, { account: 'premium' }],
  ['friends-you', 'friends', { sec: 'you' }, { account: 'premium' }],
  ['friends-add-keypad', 'friends', { sec: 'add', code: 'K7Q' }, { account: 'premium' }],
  ['invite', 'invite', {}, { account: 'premium' }],
  // My Music (screens-music.js); 'library' above is the Songs tab
  ['music-songs-play', 'library', { tab: 'songs', sel: 1 }, { account: 'premium' }],
  ['music-add', 'library', { tab: 'add' }, { account: 'premium' }],
  ['music-add-form', 'library', { tab: 'add' }, { account: 'premium' }, "window.__ml.nav.go('library', { tab: 'add' }); window.__ml.select('music-add-open'); const l = document.getElementById('music-link'); if (l) { l.value = 'https://www.youtube.com/watch?v=example'; document.getElementById('music-title').value = 'Harbour Run'; }"],
  ['music-add-vr', 'library', { tab: 'add', vr: true }, { account: 'premium' }],
  ['music-playlists', 'library', { tab: 'playlists', pl: 'mine-1' }, { account: 'premium' }],
  ['music-share', 'music-share', { id: 'mine-1' }, { account: 'premium' }],
  ['music-new-playlist', 'music-new', { name: 'Weekend' }, { account: 'premium' }],
  ['music-shared', 'library', { tab: 'shared' }, { account: 'premium' }],
  ['music-free', 'library', {}, { account: 'free' }],
  ['music-copyright', 'music-copyright', { page: 0 }, { account: 'premium' }],
  // Keep existing screenshot numbers stable; new round3 anchors are appended.
  ['birthday-account-confirm', 'age', { m: 4, d: 1, y: 1994, confirm: true, edit: true }, { account: 'premium' }],
  ['home-free-week-stamps', 'home', {}, { account: 'free', score: 54, handle: 'tidal_fox#4821' }],
  // Round4 anchors are additive: existing returning-login captures keep their original meaning.
  ['signin-new-account-flat', 'signin', { newAccount: true, from: 'setup' }, { account: 'guest' }],
  ['signin-new-account-code', 'signin', { newAccount: true, vr: true, from: 'setup' }, { account: 'guest' }],
  ['signin-returning-flat', 'signin', { newAccount: false, from: 'account' }, { account: 'guest' }],
  ['signin-returning-code', 'signin', { newAccount: false, vr: true, from: 'account' }, { account: 'guest' }],
  ['pause-next-page', 'pause', { scroll: 5 }, { account: 'premium' }, "window.__mlStart('daily', true)"],
  ['pause-five-songs', 'pause', {}, { account: 'premium' }, "window.__mlStart('mine-3', true)"],
  ['music-own-playlist-preview', 'playlist', { id: 'mine-2', from: 'library', fromParams: { tab: 'playlists', pl: 'mine-2' } }, { account: 'premium' }],
  ['music-shared-playlist-preview', 'playlist', { id: 'shared-1', from: 'library', fromParams: { tab: 'shared' } }, { account: 'free' }],
  // Additive signup/day fixtures: never reuse a previous capture ID for a different screen.
  ['avatar-premade', 'avatar', { avatar: 'leaf' }, { account: 'free' }],
  ['birthday-day-editor', 'age', { m: 4, d: 17, y: 1994 }, { account: 'free' }],
  ['birthday-today-create', 'age', { confirm: true }, { account: 'free' }, "const t = new Date(); window.__ml.nav.go('age', { m: t.getMonth(), d: t.getDate(), y: 2000, confirm: true });"],
  ['birthday-today-edit', 'age', { confirm: true, edit: true }, { account: 'premium' }, "const t = new Date(); window.__ml.nav.go('age', { m: t.getMonth(), d: t.getDate(), y: 2000, confirm: true, edit: true });"],
  ['birthday-other-day-create', 'age', { confirm: true }, { account: 'free' }, "const t = new Date(), n = new Date(2000, t.getMonth() + 1, 0).getDate(); window.__ml.nav.go('age', { m: t.getMonth(), d: t.getDate() % n + 1, y: 2000, confirm: true });"],
  ['birthday-other-day-edit', 'age', { confirm: true, edit: true }, { account: 'premium' }, "const t = new Date(), n = new Date(2000, t.getMonth() + 1, 0).getDate(); window.__ml.nav.go('age', { m: t.getMonth(), d: t.getDate() % n + 1, y: 2000, confirm: true, edit: true });"],
  ['playlist-theme-on', 'playlist', { id: 'daily' }, { account: 'premium' }, "window.__ml.state.prefs.useTheme = true; window.__ml.nav.go('playlist', { id: 'daily' });"],
  ['playlist-theme-off', 'playlist', { id: 'daily' }, { account: 'premium' }, "window.__ml.state.prefs.useTheme = false; window.__ml.nav.go('playlist', { id: 'daily' });"],
  ['options-fixed-level', 'options', { id: 'daily' }, { account: 'premium' }, "window.__ml.state.prefs.options.difficulty = 3; window.__ml.nav.go('options', { id: 'daily' });"],
  ['fixed-level-play', 'play', { id: 'daily' }, { account: 'premium' }, "window.__ml.state.prefs.options.difficulty = 1; window.__mlStart('daily');"],
  // Discovery is additive: retain all original72 IDs and validators; new mock candidates73–88.
  ['official-calendar', 'official', { year: 2026, month: 11 }, { account: 'guest' }],
  ['official-year-2025', 'official', { year: 2025, month: 0 }, { account: 'free' }],
  ['official-search-artist', 'official', {}, { account: 'premium' }, "const p = window.__ml.discoveryPlaylists.find(p => p.id === 'discovery-official-2026-12'); window.__ml.nav.go('official', { year: 2026, month: 11, q: p.songs[0].artist.split(' ')[0] });"],
  ['official-favourites', 'official', { tab: 'favourites' }, { account: 'premium' }],
  ['official-replay', 'official', { tab: 'replay' }, { account: 'premium' }],
  ['community-premium-locked', 'community', {}, { account: 'free' }],
  ['community-first-warning', 'community-warning', {}, { account: 'premium' }, "window.__ml.discoveryState.acceptedWarning = false; window.__ml.nav.go('community-warning', {});"],
  ['community-trending', 'community', { tab: 'trending' }, { account: 'premium' }, "window.__ml.discoveryState.acceptedWarning = true; window.__ml.nav.go('community', { tab: 'trending' });"],
  ['community-new', 'community', { tab: 'new' }, { account: 'premium' }, "window.__ml.discoveryState.acceptedWarning = true; window.__ml.nav.go('community', { tab: 'new' });"],
  ['community-saved', 'community', { tab: 'saved' }, { account: 'premium' }, "window.__ml.discoveryState.acceptedWarning = true; window.__ml.nav.go('community', { tab: 'saved' });"],
  ['community-filtered', 'community', { genre: 'Pop', intensity: 'Steady' }, { account: 'premium' }, "window.__ml.discoveryState.acceptedWarning = true; window.__ml.nav.go('community', { genre: 'Pop', intensity: 'Steady' });"],
  ['community-creator', 'community-creator', { creator: 'sam#4821' }, { account: 'premium' }, "window.__ml.discoveryState.acceptedWarning = true; window.__ml.nav.go('community-creator', { creator: 'sam#4821' });"],
  ['community-create', 'community-create', {}, { account: 'premium' }, "window.__ml.discoveryState.acceptedWarning = true; window.__ml.nav.go('community-create', {});"],
  ['discovery-preview-feedback', 'discovery-preview', { id: 'discovery-official-2026-12', from: 'official', fromParams: { year: 2026, month: 11 } }, { account: 'premium' }],
  ['discovery-positive-reactions', 'playlist-reactions', { id: 'discovery-official-2026-12', from: 'official' }, { account: 'premium' }],
  ['discovery-issue-categories', 'playlist-issue', { id: 'discovery-official-2026-12', from: 'official' }, { account: 'premium' }],
  ['discovery-ranking-alternatives', 'discovery-alternatives', { id: 'discovery-official-2026-12', from: 'official', fromParams: { year: 2026, month: 11 } }, { account: 'premium' }],
];
const ALL = SHOTS.map(([l]) => l);
SHOTS.splice(0, SHOTS.length, ...SHOTS.filter(([l]) => !only.length || only.includes(l)));
// Inspect affected designs early without skipping baseline states or changing stable image IDs.
if (newFirst) SHOTS.sort((a, b) => Number(ALL.indexOf(a[0]) < 72) - Number(ALL.indexOf(b[0]) < 72));

const browser = process.env.BROWSER_WS
  ? await pw.chromium.connect(process.env.BROWSER_WS)
  : await pw.chromium.launch({ args: GPU_ARGS });
const contexts = [];
const errors = [];
async function open(xr) {
  const context = await browser.newContext({ viewport: xr ? { width: 1280, height: 800 } : { width: 1600, height: 1000 } });
  contexts.push(context);
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`${xr ? 'vr' : 'flat'}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${xr ? 'vr' : 'flat'}: ${m.text()}`); });
  if (xr) await page.addInitScript({ content: readFileSync(iwerPath, 'utf8') + `
    ;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
  return page;
}
const jpg = (png, dst, extra = []) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', png, ...extra, '-q:v', '3', dst]);
async function show(page, [, screen, params, patch, js]) {
  await page.evaluate(([screen, params, patch, js]) => {
    const ml = window.__ml;
    // Standalone menu captures must finish the preceding workout fixture through its
    // real Results screen. Generic nav alone does not retire the mock highway.
    const runScreens = ['play', 'pause', 'between', 'confirm'];
    if (runScreens.includes(ml.nav.current) && !runScreens.includes(screen) && screen !== 'results')
      ml.nav.go('results', { played: 0, quit: true });
    Object.assign(ml.state, patch); ml.state.chrome.rebuild();
    if (js) { (0, eval)(js); if (screen === 'results') ml.nav.go('results', params); else if (screen === 'pause') ml.nav.go('pause', params); }
    else ml.nav.go(screen, params);
  }, [screen, params, patch, js ?? null]);
  await page.waitForTimeout(400);
  await page.waitForFunction(() => window.__ml.settled(), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(500);
  const actual = await page.evaluate(() => window.__screen);
  if (actual !== screen) throw new Error(`Capture state mismatch: expected ${screen}, got ${actual}`);
  if (['playlist', 'discovery-preview', 'playlist-reactions', 'playlist-issue'].includes(screen) && !await page.evaluate((id) => window.__ml.nav.params.id === id, params.id))
    throw new Error(`Capture playlist mismatch: expected ${params.id}`);
  if (screen === 'signin' && !await page.evaluate((isNew) => (window.__ml.nav.params.newAccount === true) === isNew, params.newAccount === true))
    throw new Error('Capture sign-in path mismatch');
}

async function checkCornerGeometry(page, label) {
  const bad = await page.evaluate(() => [...window.__ml.kit.items]
    .filter((i) => i.alive && !i.removing && !i.hidden && (i.corner || i.kind === 'dome' || ['back', 'play', 'results-home', 'play-again'].includes(i.key)))
    .flatMap((i) => {
      const children = (i.inner?.children ?? []).map((c) => c.name);
      const plates = i.plate?.render?.meshInstances ?? [];
      const slabs = (i.inner?.children ?? []).find((c) => c.name === 'slab')?.render?.meshInstances ?? [];
      const plateAboveGlass = plates.length > 0 && slabs.length > 0 && plates.every((p) =>
        p.material?.depthTest === false && p.material?.depthWrite === false && Number.isFinite(p.drawOrder)
        && slabs.every((s) => Number.isFinite(s.drawOrder) && p.drawOrder > s.drawOrder));
      const layers = { plate: plates.map((p) => ({ order: p.drawOrder, depthTest: p.material?.depthTest, depthWrite: p.material?.depthWrite })), slab: slabs.map((s) => s.drawOrder) };
      return i.kind === 'pill' && i.corner === true && i.h === 120 && !i.domeFloor && plateAboveGlass
        && children.includes('slab') && !children.some((n) => ['ball', 'dome', 'ring'].includes(n))
        ? [] : [{ part: i.key, kind: i.kind, corner: i.corner, height: i.h, children, domeFloor: Boolean(i.domeFloor), layers }];
    }));
  if (bad.length) errors.push(`Corner pill geometry on ${label}: ${JSON.stringify(bad)}`);
}
async function checkBackBounds(page, label) {
  const bad = await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter((i) => i.alive && !i.removing && !i.hidden && i.label === 'Back');
    const bounds = typeof window.__mlTextBounds === 'function' ? window.__mlTextBounds() : [];
    return live.flatMap((i) => {
      const rows = bounds.filter((b) => b.id === i.id);
      const roles = i.sub ? ['label', 'subtitle'] : ['label'];
      return roles.every((role) => rows.some((r) => r.role === role && r.text === (role === 'label' ? 'Back' : i.sub))) && rows.every((r) => Number.isFinite(r.local.deltaX)
        && Number.isFinite(r.projected.deltaX) && Math.abs(r.local.deltaX) <= 1 && Math.abs(r.projected.deltaX) <= 1)
        ? [] : [{ part: i.key, expected: roles, bounds: rows }];
    });
  });
  if (bad.length) errors.push(`Back text centering on ${label}: ${JSON.stringify(bad)}`);
}
const rows = [];
try {
const flat = await open(false);
if (!await flat.locator('#test-mode').isVisible()) throw new Error('Test mode must be visible in flat view');
const vr = await open(true);
await vr.waitForFunction(() => !document.getElementById('vr').hidden, null, { timeout: 15000 });
await vr.locator('#vr').click();
await vr.waitForFunction(() => window.__ml.menu.xr.active, null, { timeout: 15000 });
if (await vr.locator('#test-mode').isVisible()) throw new Error('Flat Test mode must hide in XR');
await vr.evaluate(() => { const p = -6 * Math.PI / 360; window.__xrDevice.quaternion.set(Math.sin(p), 0, 0, Math.cos(p)); });
for (const s of SHOTS) {
  const id = `${String(ALL.indexOf(s[0]) + 1).padStart(2, '0')}-${s[0]}`;
  await show(flat, s);
  await checkCornerGeometry(flat, `${s[0]} flat`);
  await checkBackBounds(flat, `${s[0]} flat`);
  await checkWebcamBounds(flat, `${s[0]} flat`);
  await checkAccountChipBounds(flat, `${s[0]} flat`);
  // text-overflow check (kit.js T): every label on this screen fits its part
  const over = await flat.evaluate(() => { const live = new Set([...window.__ml.kit.items].filter((i) => i.alive && !i.removing).map((i) => i.key ?? i.id)); return (window.__mlOverflow ?? []).filter((r) => live.has(r.part)); });
  if (over.length) errors.push(`text overflow on ${s[0]}: ${JSON.stringify(over.slice(0, 6))}`);
  if (!checksOnly) {
    const fp = join(out, `${id}-flat.png`); await flat.screenshot({ path: fp }); jpg(fp, fp.replace(/\.png$/, '.jpg')); rmSync(fp);
  }
  await show(vr, s);
  await checkCornerGeometry(vr, `${s[0]} VR`);
  await checkBackBounds(vr, `${s[0]} VR`);
  await checkWebcamBounds(vr, `${s[0]} VR`);
  await checkAccountChipBounds(vr, `${s[0]} VR`);
  const vrOver = await vr.evaluate(() => { const live = new Set([...window.__ml.kit.items].filter((i) => i.alive && !i.removing).map((i) => i.key ?? i.id)); return (window.__mlOverflow ?? []).filter((r) => live.has(r.part)); });
  if (vrOver.length) errors.push(`text overflow on ${s[0]} VR: ${JSON.stringify(vrOver.slice(0, 6))}`);
  if (!checksOnly) {
    const vp = join(out, `${id}-vr.png`);
    for (let i = 0; i < 30; i++) { const b = await vr.screenshot({ path: vp }); if (b.length > 30000) break; await vr.waitForTimeout(80); }
    jpg(vp, vp.replace(/\.png$/, '.jpg')); rmSync(vp);
  }
  // The green success state auto-advances after1.6s: check its actual draw immediately.
  if (s[0] === 'setup-webcam-framing') {
    for (const [page, mode] of [[flat, 'flat'], [vr, 'VR']]) {
      await page.evaluate(() => window.__ml.nav.go('setup-webcam', { step: 'framing-ok' }));
      await checkWebcamBounds(page, `framing-ok ${mode}`);
    }
  }
  rows.push(id);
  console.log(checksOnly ? 'checked (images retained)' : 'shot', id);
}
if (!only.length) writeFileSync(join(out, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Menu layouts: screenshots</title>
<style>body{font:14px system-ui;background:#eef4f8;color:#0B4566;margin:20px}figure{display:inline-block;margin:6px;vertical-align:top}img{width:480px;display:block;border:1px solid #9bb}h2{margin:18px 6px 4px}</style>
<h1>Menu layouts mockup: every screen, flat and VR (IWER Quest 3)</h1>
${rows.map((id) => `<h2>${id}</h2><figure><img src="${id}-flat.jpg"><figcaption>flat 1600×1000</figcaption></figure><figure><img src="${id}-vr.jpg"><figcaption>VR (IWER Quest 3 browser mirror, 1280×800)</figcaption></figure>`).join('\n')}`);
} finally {
  try { await Promise.all(contexts.map((context) => context.close())); }
  finally { await browser.close(); server?.close(); }
}
if (errors.length) { console.log('ERRORS\n' + [...new Set(errors)].join('\n')); process.exit(1); }
console.log(`${rows.length} screens, flat + VR, no page errors`);
