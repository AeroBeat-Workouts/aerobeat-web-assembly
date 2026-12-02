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
async function step(name, expect) {
  await click(name);
  await settle();
  const s = await screen();
  ok(s === expect, `${name} → ${expect}${s === expect ? '' : ` (got ${s})`}`);
}

console.log('Setup');
ok(await screen() === 'setup', 'opens on setup');
await step('setup-webcam', 'setup-webcam');
await step('allow-camera', 'setup-webcam');
await step('mock-athlete-steps-back', 'setup-webcam');
await step('to-tpose', 'tpose');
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
await step('mode-boxing', 'playlist');
ok(await page.evaluate(() => window.__ml.state.modes.daily === 'boxing'), 'Boxing remembered');
await step('options', 'options');
await step('opt-seated', 'options');
await step('opt-done', 'playlist');
await step('songs-down', 'playlist');

console.log('Play, pause, results');
await step('play', 'play');
await page.waitForTimeout(800);
await step('hud-pause', 'pause');
await step('rewind', 'pause');
await step('jump-3', 'confirm');
await step('confirm-yes', 'pause');
await step('pause-resume', 'play');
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

console.log('Settings, theme picker, upgrade in VR, friends');
await step('strip-settings', 'settings');
await step('settings-theme', 'settings-theme');
await step('back', 'settings');
await step('settings-comfort', 'settings-comfort');
await step('comfort-reduced', 'settings-comfort');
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
await step('friends-code', 'friends');
await step('friends-invite', 'invite');

await browser.close(); server?.close();
const uniq = [...new Set(errors)];
if (uniq.length) { console.log('PAGE ERRORS\n' + uniq.join('\n')); fail += uniq.length; }
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
