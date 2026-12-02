// @ts-check
// Screenshots of the My Music glass-kit screens (src/integration/my-music-kit.js) on the REAL
// integration page: the live menu runtime, the vendored kit behind ./kit/adapter.js, the frutiger-aqua
// world. The view is a fixed GET /v1/music-shaped object handed in through getView (no API, no
// sign-in), and the screens are driven by real mouse clicks on the kit parts' on-screen hit rectangles
// (the friends journey's pressKit). It records the callbacks each click fired.
//
//   npx vite --config vite.integration.config.js        (dev server on 127.0.0.1:5210)
//   node scripts/shots-my-music-kit.mjs [url]           default http://127.0.0.1:5210/integration.html
// Writes .tmp/my-music-kit-shots/<state>.png; exit 1 on a failed step or a page error.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const url = process.argv[2] ?? 'http://127.0.0.1:5210/integration.html';
const out = path.join(repo, '.tmp/my-music-kit-shots');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/u.test(m.text())) errors.push(m.text().slice(0, 200)); });
let fail = 0;
const ok = (c, msg) => { console.log(`${c ? 'PASS' : 'FAIL'} ${msg}`); if (!c) fail++; };
const sleep = (ms) => page.waitForTimeout(ms);

await page.goto(url, { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => Boolean(/** @type {any} */ (window).__integration?.menu?.screen), null, { timeout: 90000 });
await sleep(3000);

// Mount My Music on its own kit host over the live menu, with a live-shaped view.
await page.evaluate(async () => {
  const w = /** @type {any} */ (window), menu = w.__integration.menu;
  const { createKitHost } = await import('/src/integration/kit/adapter.js');
  const { createMusicKit } = await import('/src/integration/my-music-kit.js');
  const STATES = ['generating', 'ready', 'failed', 'removed', 'ready', 'ready', 'uploading'];
  const TITLES = ['Sunrise Run', 'Blue Horizon', 'Glass Garden', 'Cloud Steps', 'Tidal Drift', 'Paper Comet', 'Lantern Bay', 'Soft Static', 'Orbit Lane', 'Morning Signal', 'Silver Tide', 'Open Water'];
  const songs = TITLES.map((title, i) => ({ sha: (i.toString(16) + 'a').repeat(32).slice(0, 64), provider: 'upload', mapId: (i.toString(16) + 'a').repeat(32).slice(0, 64), title, artist: ['Studio A', 'Mira Vale', 'Harbor Nine'][i % 3],
    state: STATES[i % STATES.length], ...(i % 3 === 0 ? { source: 'youtube' } : {}), ...(STATES[i % STATES.length] === 'removed' ? { removed: { reason: 'copyright' } } : {}) }));
  const pl = (id, title, idx, shares, ownerHandle = null) => ({ id, owner: ownerHandle ? 'friend' : 'me', title, songs: idx.map((i) => ({ provider: 'upload', mapId: songs[i].sha })), shares, ownerHandle });
  w.__mmView = { tier: 'paid', limits: { maxSongs: 500, maxPlaylists: 50, maxShareFriends: 25 }, usage: { songs: 212, bytes: 1 }, songs,
    playlists: [pl('p1', 'Harbour Mornings', [1, 4, 5, 3, 7, 8, 9], ['a', 'b', 'c']), pl('p2', 'Lunch Sprint', [4, 5], ['d']), pl('p3', 'Cool Down', [5, 1], []), pl('p4', 'Long Run', [1, 4, 5], []), pl('p5', 'Weekend', [1], [])],
    sharedWithMe: [pl('s1', 'Sweat Set', [1, 4, 5], [], 'sam#4821'), pl('s2', 'Friday Rounds', [4, 5], [], 'rio_k#1093'), pl('s3', 'Night Ride', [1, 5], [], 'juno#7720'), pl('s4', 'Boxing Basics', [4], [], 'pax#3307'), pl('s5', 'Easy Sunday', [1], [], 'lee_m#5512')] };
  w.__mmTier = 'paid'; w.__mmXr = false; w.__mmCalls = [];
  const rec = (name) => (...a) => w.__mmCalls.push([name, JSON.parse(JSON.stringify(a))]);
  const host = createKitHost({ menu, pc: menu.context.pc });
  host.ensureKit().onUpgrade = rec('upgrade');
  w.__mm = createMusicKit({ host, getView: () => w.__mmView, getTier: () => w.__mmTier, isXr: () => w.__mmXr,
    onAdd: rec('add'), onPlaySong: rec('playSong'), onPlayPlaylist: rec('playPlaylist'), onNewPlaylist: rec('newPlaylist'), onShare: rec('share'), onRetry: rec('retry'), onLearnCopyright: rec('learn'), onClose: rec('close') });
  w.__mmHost = host;
});

const rects = () => page.evaluate(() => /** @type {any} */ (window).__integration.menu.hands.targetsOnScreen());
/** Click the newest kit part named `key` at the centre of its on-screen hit rectangle. */
async function press(key) {
  const okShown = await page.waitForFunction((k) => Object.keys(/** @type {any} */ (window).__integration.menu.hands.targetsOnScreen()).some((n) => n.startsWith(k + '#')), key, { timeout: 15000 }).then(() => true, () => false);
  if (!okShown) { ok(false, `${key} on screen`); return; }
  await sleep(900);
  const all = await rects(); const name = Object.keys(all).filter((n) => n.startsWith(key + '#')).sort((x, y) => Number(y.split('#')[1]) - Number(x.split('#')[1]))[0];
  const r = all[name]; await page.mouse.click((r.left + r.right) / 2, (r.top + r.bottom) / 2); await page.mouse.move(2, 2);
}
const settle = async () => { await sleep(400); await page.waitForFunction(() => [...(/** @type {any} */ (window).__mmHost.kit?.items ?? [])].every((it) => it.removing || (it.want === 1 && it.show >= 1)), null, { timeout: 20000 }).catch(() => {}); await sleep(500); };
const shot = async (state) => { await settle(); writeFileSync(path.join(out, `${state}.png`), await page.screenshot()); console.log(`shot ${state}`); };
const lastCall = () => page.evaluate(() => /** @type {any} */ (window).__mmCalls.at(-1) ?? null);
const tab = () => page.evaluate(() => /** @type {any} */ (window).__mm.tab);

// Paid
await page.evaluate(() => /** @type {any} */ (window).__mm.show('songs'));
await shot('music-kit-songs');
ok(await page.evaluate(() => /** @type {any} */ (window).__integration.menu.hidden === true), 'My Music takes over the menu (runtime targets hidden)');
await press('music-row-1'); await shot('music-kit-songs-play');
await press('music-song-play'); ok((await lastCall())?.[0] === 'playSong' && (await lastCall())[1][0].title === 'Blue Horizon', 'Ready row → Play calls onPlaySong');
await press('music-learn-3'); ok((await lastCall())?.[0] === 'learn', 'removed row → Learn more calls onLearnCopyright');
await press('music-retry-2'); ok((await lastCall())?.[0] === 'retry', 'Failed row → Try again calls onRetry');
await press('music-songs-more'); await settle();
ok(await page.evaluate(() => /** @type {any} */ (window).__mm.state.songsPage === 1), 'More pages the songs');
await shot('music-kit-songs-page2');
await press('music-tab-add'); await shot('music-kit-add');
await press('music-add-open'); ok(JSON.stringify(await lastCall()) === JSON.stringify(['add', [{ xr: false }]]), 'Choose file / Paste link calls onAdd({xr:false})');
await page.evaluate(() => { const w = /** @type {any} */ (window); w.__mmXr = true; w.__mm.refresh(); });
await shot('music-kit-add-vr');
await press('music-add-browser'); ok(JSON.stringify(await lastCall()) === JSON.stringify(['add', [{ xr: true }]]), 'VR: Open in browser calls onAdd({xr:true})');
await page.evaluate(() => { /** @type {any} */ (window).__mmXr = false; });
await press('music-tab-playlists'); await shot('music-kit-playlists');
await press('music-pl-more'); await settle(); await shot('music-kit-playlists-page2');
await press('music-pl-4'); await settle();
await press('music-pl-share'); ok((await lastCall())?.[0] === 'share' && (await lastCall())[1][0].id === 'p5', 'Share calls onShare(playlist)');
await press('music-pl-new'); ok((await lastCall())?.[0] === 'newPlaylist', 'New playlist calls onNewPlaylist');
await press('music-tab-shared'); await shot('music-kit-shared');
await press('music-shared-play-1'); ok((await lastCall())?.[0] === 'playPlaylist' && (await lastCall())[1][1].shared === true, 'Shared Play calls onPlayPlaylist(p, {shared:true})');

// Free
await page.evaluate(() => { const w = /** @type {any} */ (window); w.__mmTier = 'free'; w.__mmView = { ...w.__mmView, tier: 'free', limits: { maxSongs: 0, maxPlaylists: 0, maxShareFriends: 0 }, usage: { songs: 0 }, songs: [], playlists: [] }; w.__mm.show('songs'); });
await shot('music-kit-free');
ok(await tab() === 'shared', 'free: opens on Shared with me');
await press('music-tab-songs'); await settle();
ok(await page.evaluate(() => [...(/** @type {any} */ (window).__mmHost.kit.items)].some((i) => i.key === 'premium-tip' && i.alive && !i.removing)), 'free: a crowned tab shows the Premium tip');
await shot('music-kit-free-premium-tip');
await press('premium-upgrade'); ok((await lastCall())?.[0] === 'upgrade', 'Premium tip Upgrade reaches the host (kit.onUpgrade)');

// Back
await page.evaluate(() => /** @type {any} */ (window).__mm.show());
await press('music-back'); await sleep(1200);
ok((await lastCall())?.[0] === 'close' && await page.evaluate(() => /** @type {any} */ (window).__integration.menu.hidden === false), 'Back closes My Music and gives the menu back');

await browser.close();
for (const e of [...new Set(errors)]) { console.log(`PAGE ERROR ${e}`); fail++; }
console.log(`${fail ? 'FAIL' : 'PASS'} shots in ${path.relative(repo, out)}`);
process.exit(fail ? 1 : 0);
