// End-to-end click-through of the menu layouts mockup with real mouse clicks on the canvas.
//   flock ~/.dsh/projects/aerobeat/.browser.lock node design/menu-layouts/tools/e2e.mjs [url]
// Default url: a local server over design/. Pass https://www.aerobeat-workouts.com/review/menu-layouts/
// to run on the published page. Each step clicks a named part where it is drawn (its projected
// screen rectangle from the runtime's hit test) and checks the screen that follows. Exit 1 on failure.
import { serve, pw, GPU_ARGS } from '../../components/serve.mjs';

const arg = process.argv[2];
let server = null, url = arg;
if (!url) { const s = await serve(); server = s.server; url = s.url.replace('/components/', '/menu-layouts/'); }
const browser = await pw.chromium.launch({ args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url + (url.includes('?') ? '&' : '?') + 'e2e=1', { waitUntil: 'load' });
await page.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });

let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) { pass++; console.log('  ok  ', msg); } else { fail++; console.log('  FAIL', msg); } };
const screen = () => page.evaluate(() => window.__screen);
const settle = async () => { await page.waitForTimeout(250); await page.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(150); };
/** Clicks a part by name at the centre of its on-screen hit rectangle (as the runtime's hands.js sees it). */
async function click(name) {
  await settle();
  const r = await page.evaluate((n) => {
    const it = [...window.__ml.kit.items].find((i) => i.key === n && i.alive && !i.removing);
    if (!it) return null;
    const rect = window.__ml.menu.hands.targetsOnScreen()[it.id];
    return rect ? { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 } : null;
  }, name);
  if (!r) {
    const why = await page.evaluate((n) => { const it = [...window.__ml.kit.items].find((i) => i.key === n && i.alive && !i.removing); const h = it && window.__ml.menu.hands.targets.find((t) => t.name === it.id);
      return it ? { show: it.show, want: it.want, disabled: h?.disabled ?? null, enabled: it.root.enabled } : { missing: true, have: [...window.__ml.kit.items].map((i) => i.key).filter(Boolean) }; }, name);
    ok(false, `click ${name}: not on screen ${JSON.stringify(why)}`); return false;
  }
  // the mouse also drives the runtime's simulated wrists (hover, then a 520 ms hold selects), so
  // it leaves the canvas after each click instead of resting on whatever rises there next
  await page.mouse.move(r.x, r.y);
  await page.mouse.down(); await page.mouse.up();
  await page.mouse.move(2, 2); await page.mouse.move(-10, -10);
  return true;
}
/** Text-overflow check: every label drawn on the current screen fits its part (kit.js records any
 *  that was cut or spills past its panel or out of its bubble's disc in window.__mlOverflow). */
const seenScreens = new Set();
async function checkText() {
  const s = await screen();
  if (seenScreens.has(s)) return;
  seenScreens.add(s);
  const bad = await page.evaluate(() => {
    const live = new Set([...window.__ml.kit.items].filter((i) => i.alive && !i.removing).map((i) => i.key ?? i.id));
    return (window.__mlOverflow ?? []).filter((r) => live.has(r.part));
  });
  ok(bad.length === 0, `text fits on ${s}${bad.length ? ': ' + JSON.stringify(bad.slice(0, 4)) : ''}`);
}
async function step(name, expect) {
  await click(name);
  await settle();
  const s = await screen();
  ok(s === expect, `${name} → ${expect}${s === expect ? '' : ` (got ${s})`}`);
  if (s === expect) await checkText();
}

console.log('Setup');
ok(await screen() === 'setup', 'opens on setup');
await settle(); await checkText();
await step('setup-webcam', 'setup-webcam');
await step('allow-camera', 'setup-webcam');
await step('mock-only-torso-in-view', 'setup-webcam');
await step('back', 'setup');
await step('setup-webcam', 'setup-webcam');
await step('allow-camera', 'setup-webcam');
await click('mock-whole-body-in-view');
await page.waitForFunction(() => window.__screen === 'tpose', null, { timeout: 10000 }).catch(() => {});
ok(await screen() === 'tpose', 'body in view → T-pose starts on its own');
await page.waitForFunction(() => window.__screen === 'home', null, { timeout: 15000 }).catch(() => {});
ok(await screen() === 'home', 'T-pose completes → home');

console.log('Home (guest)');
await click('foryou-popular'); await settle();
ok(await page.evaluate(() => [...window.__ml.kit.items].some((i) => i.key === 'premium-tip' && i.alive)), 'crowned For You shows "Part of AeroBeat Premium"');
await click('premium-close'); await settle();
ok(await page.evaluate(() => ![...window.__ml.kit.items].some((i) => i.key === 'premium-tip' && i.alive && !i.removing)), 'Premium tip closes');
await click('foryou-popular'); await page.waitForTimeout(6000);
ok(await page.evaluate(() => [...window.__ml.kit.items].some((i) => i.key === 'premium-tip' && i.alive && !i.removing)), 'a tapped tip stays open');
await step('premium-upgrade', 'upgrade');
await step('back', 'home');
await step('daily', 'playlist');
const plBuilds = await page.evaluate(() => window.__screenLog.length);
await step('mode-boxing', 'playlist');
ok(await page.evaluate(() => window.__ml.state.prefs.mode === 'boxing'), 'Boxing remembered per athlete');
ok(await page.evaluate((n) => window.__screenLog.length === n, plBuilds), 'Flow/Boxing redraws only its panel');
await step('options', 'options');
await step('opt-seated', 'options');
await step('opt-done', 'playlist');
await step('back', 'home');
await step('daily', 'playlist');
ok(await page.evaluate(() => [...window.__ml.kit.items].find((i) => i.key === 'mode-boxing' && i.alive && !i.removing)?.accent === true), 'next playlist opens with Boxing preselected');
await step('songs-down', 'playlist');

console.log('Play, pause, results');
await step('play', 'play');
await page.waitForTimeout(800);
await step('hud-pause', 'pause');
await step('rewind', 'pause');
await step('jump-3', 'confirm');
await step('confirm-yes', 'pause');
await step('pause-resume', 'play');
await page.evaluate(() => { window.__mlFast = 400; });
await page.waitForFunction(() => window.__screen === 'between', null, { timeout: 15000 }).catch(() => {});
await page.evaluate(() => { window.__mlFast = 1; });
ok(await screen() === 'between', 'a song ending shows the between-songs screen');
await settle(); await checkText();
await step('mock-stats-option', 'between');
await step('between-pause', 'between');
await step('between-next', 'play');
await step('hud-pause', 'pause');
await step('pause-quit', 'confirm');
await step('confirm-yes', 'results');
ok(await page.evaluate(() => window.__ml.kit.items.size > 0 && window.__screenLog.includes('results')), 'results shown');
await step('results-home', 'home');

console.log('Sign in (device code), first sign-in, handle');
await step('account-chip', 'signin');
await step('signin-code', 'signin');
await step('mock-approved-on-phone', 'age');
await step('year-prev', 'age');
await step('age-continue', 'age');
await step('age-confirm', 'handle');
await step('suggest-1', 'handle');
await step('key-x', 'handle');
await step('handle-save', 'home');
ok(await page.evaluate(() => window.__ml.state.account === 'free' && window.__ml.state.handle.startsWith('glass_kitex#')), 'signed in with handle');

console.log('My Music (free): Library opens on Shared with me, the rest crowned');
await step('library', 'library');
ok(await page.evaluate(() => { const live = (n) => [...window.__ml.kit.items].find((i) => i.key === n && i.alive && !i.removing);
  return live('music-tab-shared')?.accent === true && ['songs', 'add', 'playlists'].every((t) => live('music-tab-' + t)?.locked === true) && !live('music-tab-shared').locked; }),
  'free: Shared with me is open; Songs, Add song and My playlists are crowned');
await click('music-tab-songs'); await settle();
ok(await page.evaluate(() => window.__screen === 'library' && [...window.__ml.kit.items].some((i) => i.key === 'premium-tip' && i.alive && !i.removing)), 'free: a crowned tab shows the Premium tip');
await click('premium-close'); await settle();
await step('music-shared-play-0', 'play');
ok(await page.evaluate(() => window.__ml.state.account === 'free'), 'free athlete plays a playlist a friend shared');
await step('hud-pause', 'pause');
await step('pause-quit', 'confirm');
await step('confirm-yes', 'results');
await step('results-home', 'home');

console.log('Settings, theme picker, upgrade in VR, friends');
await step('strip-settings', 'settings');
await step('settings-theme', 'settings-theme');
await step('back', 'settings');
await step('settings-comfort', 'settings-comfort');
const comfortBuilds = await page.evaluate(() => window.__screenLog.length);
await step('comfort-reduced', 'settings-comfort');
ok(await page.evaluate((n) => window.__screenLog.length === n, comfortBuilds), 'a toggle redraws only its row');
await step('back', 'settings');
await step('back', 'home');
await step('strip-account', 'account');
await step('account-subscription', 'upgrade');
await step('upgrade-vr', 'upgrade');
await step('pay-send-link', 'upgrade');
await step('mock-paid-on-phone', 'upgrade-done');
ok(await page.evaluate(() => window.__ml.state.account === 'premium'), 'tier is Premium after payment');
await step('upgrade-home', 'home');
await step('strip-settings', 'settings');
await step('settings-theme', 'settings-theme');
await step('theme-winter-holidays', 'theme-swap');
await page.waitForTimeout(1600);
ok(await screen() === 'settings-theme', 'theme swap returns to the picker');
await step('back', 'settings');
await step('back', 'home');
await step('strip-account', 'account');
await step('account-friends', 'friends');
await step('friends-add', 'friends');
await step('kp-2', 'friends');
await step('friends-you', 'friends');
await step('friends-activity', 'friends');
await step('friends-code', 'friends');
await step('friends-invite', 'invite');

console.log('My Music (Premium)');
await step('back', 'friends');
await step('back', 'home');
await step('library', 'library');
ok(await page.evaluate(() => [...window.__ml.kit.items].find((i) => i.key === 'music-tab-songs' && i.alive && !i.removing)?.accent === true), 'Premium: Library opens on Songs');
ok(await page.evaluate(() => (window.__mlOverflow ?? []).length >= 0 && [...window.__ml.kit.items].some((i) => i.key === 'music-counter' && i.alive && !i.removing)), 'song counter shown ("212 of 500 songs")');
await step('music-songs-more', 'library');
ok(await page.evaluate(() => window.__ml.nav.params.page === 1), 'More pages the song list');
await step('music-songs-up', 'library');
await step('music-learn-3', 'music-copyright');
await step('back', 'library');
await step('music-row-1', 'library');
await step('music-song-play', 'play');
await step('hud-pause', 'pause');
await step('pause-quit', 'confirm');
await step('confirm-yes', 'results');
await step('results-home', 'home');
await step('library', 'library');
await step('music-tab-add', 'library');
await click('music-add-open');
await page.waitForSelector('#music-add', { timeout: 5000 }).catch(() => {});
const addDisabled = () => page.evaluate(() => document.getElementById('music-add-submit')?.disabled);
ok(await page.evaluate(() => document.querySelector('#music-file')?.accept === 'audio/*'), 'add form: audio file input');
ok(await addDisabled() === true, 'add form: Add is disabled before anything is chosen');
await page.fill('#music-link', 'https://www.youtube.com/watch?v=example');
await page.fill('#music-title', 'Harbour Run');
ok(await addDisabled() === true, 'add form: Add stays disabled until the rights box is ticked');
await page.check('#music-rights');
ok(await addDisabled() === false, 'add form: ticking "I have the rights to upload this" enables Add');
const formOpen = await page.evaluate(() => document.querySelectorAll('#music-add').length === 1);
await page.click('#music-add-submit');
await settle();
ok(await page.evaluate(() => !document.getElementById('music-add') && window.__screen === 'library' && window.__ml.nav.params.tab === 'songs'), 'Add closes the form and shows Songs');
ok(formOpen, 'Choose file / Paste link opened the form');
await step('music-tab-playlists', 'library');
const plBuilds2 = await page.evaluate(() => window.__screenLog.length);
await step('music-pl-1', 'library');
ok(await page.evaluate((n) => window.__screenLog.length === n, plBuilds2), 'choosing a playlist redraws in place');
await step('music-pl-share', 'music-share');
await step('share-friend-0', 'music-share');
await step('share-done', 'library');
await step('music-pl-new', 'music-new');
await step('key-r', 'music-new');
await step('key-u', 'music-new');
await step('key-n', 'music-new');
await step('music-new-create', 'library');
ok(await page.evaluate(() => window.__ml.nav.params.tab === 'playlists' && String(window.__ml.nav.params.pl).startsWith('mine-')), 'new playlist created and selected');
await step('music-tab-shared', 'library');
await step('music-shared-play-1', 'play');

await browser.close(); server?.close();
const uniq = [...new Set(errors)];
if (uniq.length) { console.log('PAGE ERRORS\n' + uniq.join('\n')); fail += uniq.length; }
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
