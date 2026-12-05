// Bounded local-built functional proof, NOT installed/public or mockup acceptance.
// Requires parent-assigned remote Playwright browser + reverse forwards for UI5173/API8176.
// AEROBEAT_E2E_BROWSER_WS=ws://... AEROBEAT_PLAYWRIGHT_MODULE=/absolute/playwright/index.mjs node scripts/e2e-birthday-day-local.mjs
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { startBirthdayApi } from './birthday-day-local-api.mjs';

const ws = process.env.AEROBEAT_E2E_BROWSER_WS;
const playwrightModule = process.env.AEROBEAT_PLAYWRIGHT_MODULE;
assert.ok(ws && playwrightModule, 'Require AEROBEAT_E2E_BROWSER_WS and AEROBEAT_PLAYWRIGHT_MODULE; no local browser fallback');
const url = process.env.AEROBEAT_BIRTHDAY_BASE || 'http://localhost:5173/integration.html';
assert.ok(['localhost', '127.0.0.1'].includes(new URL(url).hostname), 'isolated local UI only; never public review');
const out = resolve(process.env.AEROBEAT_BIRTHDAY_OUT || `.tmp/birthday-day-local/${new Date().toISOString().replace(/[:.]/g, '-')}`);
const { chromium } = await import(playwrightModule.startsWith('/') ? pathToFileURL(playwrightModule).href : playwrightModule);
let api, browser, context, page;
let checks = 0;
const results = [], captures = [], pageErrors = [];
function ok(condition, label) { assert.ok(condition, label); checks++; results.push(label); console.log('PASS', label); }
const wait = (fn, arg, timeout = 20000) => page.waitForFunction(fn, arg, { timeout, polling: 100 });
const state = () => page.evaluate(() => ({ ...window.__integration.setup }));
const screen = (id) => wait((id) => { const m = window.__integration.menu; return m.screen.id === id && !m.moving; }, id);
const saves = (token) => api.requests.filter((r) => r.method === 'PUT' && r.path === '/v1/me/age' && r.token === token);
const names = () => page.evaluate(() => Object.keys(window.__integration.menu.hands.targetsOnScreen()));
const drawn = () => page.evaluate(() => window.__birthdayDrawn.map((x) => x.text));
async function shot(name) {
  await page.waitForTimeout(800);
  const file = join(out, name + '.png');
  await page.screenshot({ path: file }); captures.push(file);
}
async function rest() {
  const rs = await page.evaluate(() => Object.values(window.__integration.menu.hands.targetsOnScreen()));
  const spots = [[1250, 360], [30, 360], [640, 700], [30, 30], [1250, 30], [640, 30]];
  const p = spots.find(([x, y]) => rs.every((r) => x < r.left - 20 || x > r.right + 20 || y < r.top - 20 || y > r.bottom + 20)) || spots[0];
  await page.mouse.move(...p);
}
async function press(key, kit = false) {
  await wait(([key, kit]) => {
    const x = window.__integration, m = x.menu;
    const on = m.hands.targetsOnScreen();
    if (kit) return [...(x.kitHost?.kit?.items || [])].some((it) => it.alive && !it.removing && it.key === key && !it.disabled) && Object.keys(on).some((n) => n.startsWith(key + '#'));
    return !m.moving && m.targets.some((it) => it.name === key && it.visible) && Boolean(on[key]);
  }, [key, kit]);
  await page.waitForTimeout(700); // Native parts rise; don't hit an outgoing/sinking part.
  const r = await page.evaluate(([key, kit]) => {
    const on = window.__integration.menu.hands.targetsOnScreen();
    const n = kit ? Object.keys(on).filter((n) => n.startsWith(key + '#')).sort((a, b) => Number(b.split('#')[1]) - Number(a.split('#')[1]))[0] : key;
    return on[n];
  }, [key, kit]);
  assert.ok(r, `visible target ${key}`);
  await page.mouse.click((r.left + r.right) / 2, (r.top + r.bottom) / 2);
  await rest();
}
const kit = (key) => press(key, true);
async function inlineConfirmation(label) {
  await wait(() => {
    const x = window.__integration;
    const items = [...x.kitHost.kit.items].filter((it) => it.alive && !it.removing);
    const keys = ['age-month-prev', 'age-month-next', 'age-year-down', 'age-year-up', 'age-year-down-10', 'age-year-up-10', 'age-day-prev', 'age-day-next'];
    return x.setup.confirming && keys.every((key) => items.some((it) => it.key === key && it.disabled))
      && ['month', 'year', 'day'].every((key) => items.some((it) => it.key === `age-${key}-value`))
      && ['age-change', 'age-yes'].every((key) => items.some((it) => it.key === key && !it.disabled));
  });
  ok(true, label);
}
async function year(target) {
  for (let n = 0; n < 30; n++) {
    const before = (await state()).year;
    if (before === target) return;
    const d = target - before;
    await kit(`age-year-${d < 0 ? 'down' : 'up'}${Math.abs(d) >= 10 ? '-10' : ''}`);
    await wait((old) => window.__integration.setup.year !== old, before);
  }
  throw new Error(`Could not select year ${target} through native arrows`);
}
async function open(token) {
  if (context) await context.close();
  context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, timezoneId: 'America/New_York' });
  // The only substitution is the transport destination. Every status/body/header comes
  // from the actual local HTTP handler. route.fetch runs through the remote browser's
  // request service, so parent must reverse-forward this SAME API port on its host.
  await context.route('https://api.aerobeat-workouts.com/**', async (route) => {
    const original = new URL(route.request().url());
    const response = await route.fetch({ url: api.base + original.pathname + original.search, maxRedirects: 0 });
    await route.fulfill({ response });
  });
  await context.addInitScript(() => {
    // Observe the actual canvas render, never replace its output or product state.
    window.__birthdayDrawn = [];
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      window.__birthdayDrawn.push({ text: String(text), width: this.canvas.width, height: this.canvas.height });
      if (window.__birthdayDrawn.length > 20000) window.__birthdayDrawn.splice(0, 10000);
      return fillText.call(this, text, ...args);
    };
  });
  page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(error.message));
  const response = await page.goto(url, { waitUntil: 'load', timeout: 90000 });
  assert.equal(response.status(), 200, 'actual local UI available');
  await wait(() => Boolean(window.__integration?.menu), null, 90000);
  await page.evaluate(() => window.__integration.contentShown);
  await screen('home');
  await page.evaluate((token) => window.__integration.setApiToken(token), token);
}
async function account() {
  await screen('home'); await press('more'); await screen('more');
  await press('bubble-1'); await screen('settings');
  // Existing public E2E read-only menu descriptor, not a controller invocation.
  const index = await page.evaluate(() => window.__integration.settingsPlace().items.findIndex((it) => it.action === 'account'));
  assert.ok(index >= 0, 'signed-in Account menu item');
  await press(`bubble-${index + 1}`); await screen('account');
}
async function edit() { await press('bubble-1'); await wait(() => window.__integration.setup.ageOpen && window.__integration.setup.editing); }
async function noGreeting(label) {
  await wait(() => Object.keys(window.__integration.menu.hands.targetsOnScreen()).some((n) => n.startsWith('home-friends#')));
  await page.waitForTimeout(1000);
  ok(!(await drawn()).some((s) => s.includes('Happy Birthday')), label);
}
async function persisted(token, expected, transientYear) {
  const me = await api.call('GET', '/v1/me', token);
  assert.deepEqual(me.body.birthday, expected);
  ok(!JSON.stringify(me.body).includes(String(transientYear)) && !Object.hasOwn(me.body.birthday, 'year'), 'own GET persists exact month/day and no birth year');
  const profile = await api.call('GET', '/v1/friends/me', token);
  ok(!Object.hasOwn(profile.body, 'birthday') && !JSON.stringify(profile.body).includes(String(transientYear)), 'Friends view excludes birthday/year');
  const s = await state();
  ok(s.month === 1 && s.day === null && s.year === new Date().getUTCFullYear() - 25 && !s.confirming, 'save resets transient birthday draft');
  const storage = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
  ok(!JSON.stringify(storage).includes(String(transientYear)) && !Object.keys(storage).some((k) => /birthday|birthyear|dob/i.test(k)), 'no birth date/year persisted in localStorage');
}

try {
  await mkdir(out, { recursive: true });
  api = await startBirthdayApi();
  browser = await chromium.connect(ws);
  await open('new');
  await wait(() => window.__integration.setup.ageOpen);
  ok((await state()).day === null, 'new setup does not invent a day');
  await shot('setup-unknown');
  await kit('age-cancel');
  await wait(() => !window.__integration.auth.signedIn && !window.__integration.setup.ageOpen);
  ok(saves('new').length === 0, 'initial Cancel signs out without age write');

  await open('legacy');
  await noGreeting('legacy unknown birthday has no Home greeting');
  await account(); await edit();
  ok((await state()).day === null && (await api.call('GET', '/v1/me', 'legacy')).body.birthday === null, 'legacy unknown day stays unknown from real own GET');
  ok((await drawn()).includes('Day') && (await drawn()).includes("When's your birthday?"), 'native editor draws birthday title and unknown Day placeholder');
  await shot('editor-unknown');
  let count = saves('legacy').length;
  await kit('age-save'); await wait(() => window.__integration.setup.confirming);
  await inlineConfirmation('inline confirmation retains all three values, disables every date arrow and offers Yes/Change');
  ok(saves('legacy').length === count, 'Save opens inline confirmation without an age write');
  await shot('confirmation-unknown');
  await kit('age-change'); await wait(() => !window.__integration.setup.confirming);
  await kit('age-cancel'); await screen('account');
  ok(saves('legacy').length === count, 'Change then Cancel makes no unintended age write');
  await edit(); await kit('age-save'); await kit('age-yes'); await screen('account');
  await wait(() => !window.__integration.setup.ageOpen);
  const legacySave = saves('legacy').at(-1);
  ok(saves('legacy').length === count + 1 && !Object.hasOwn(legacySave.body, 'day'), 'unknown-day save omits day (never null)');
  ok((await api.call('GET', '/v1/me', 'legacy')).body.birthday === null, 'legacy month/year-only save does not invent persisted birthday');
  await edit(); await year(1988); await kit('age-day-next');
  ok((await state()).day === 1, 'native day-next explicitly selects first day');
  await kit('age-save'); await wait(() => window.__integration.setup.confirming);
  await inlineConfirmation('known-day confirmation keeps disabled pickers visible');
  await wait(() => {
    const d = new Date();
    const prompt = d.getMonth() === 0 && d.getDate() === 1 ? 'Happy birthday!' : 'Is this date correct?';
    return window.__birthdayDrawn.some((x) => x.text === `${prompt} January 1, 1988`);
  });
  ok((await drawn()).includes('1'), 'confirmation visibly draws exact selected month/day/year and numeric known day');
  await shot('confirmation-selected-day');
  await kit('age-yes'); await screen('account'); await wait(() => !window.__integration.setup.ageOpen);
  assert.deepEqual(saves('legacy').at(-1).body, { month: 1, year: 1988, day: 1 });
  ok(true, 'explicit native day reaches actual HTTP PUT payload only on Confirm');
  await persisted('legacy', { month: 1, day: 1 }, 1988);

  await open('leap'); await account(); await edit();
  let s = await state();
  ok(s.month === 2 && s.day === 29 && s.year !== 1988, 'known own month/day prefills without recovering saved birth year');
  await year(1988); await shot('editor-known-leap');
  count = saves('leap').length;
  await kit('age-year-up'); await wait(() => window.__integration.setup.year === 1989);
  await wait(() => [...window.__integration.kitHost.kit.items].some((it) => it.alive && !it.removing && it.key === 'age-save' && it.disabled));
  ok((await state()).day === 29 && !(await state()).confirming && saves('leap').length === count, 'invalid leap date stays visible, Save disabled, no write');
  ok((await drawn()).includes('Choose a valid day for that month and year.'), 'invalid date has actual rendered correction message');
  await shot('editor-invalid-leap');
  await kit('age-day-prev');
  ok((await state()).day === 28, 'native day arrow corrects invalid leap draft');
  await kit('age-save'); await wait(() => window.__integration.setup.confirming);
  await shot('confirmation-corrected');
  await kit('age-change'); await wait(() => !window.__integration.setup.confirming);
  ok(saves('leap').length === count && (await state()).day === 28, 'Change preserves corrected draft without writing');
  await kit('age-save'); await kit('age-yes'); await screen('account'); await wait(() => !window.__integration.setup.ageOpen);
  assert.deepEqual(saves('leap').at(-1).body, { month: 2, year: 1989, day: 28 });
  ok(saves('leap').length === count + 1, 'exact corrected date saves once after explicit confirmation');
  await persisted('leap', { month: 2, day: 28 }, 1989);
  await edit(); s = await state();
  ok(s.month === 2 && s.day === 28 && s.year !== 1989, 'Account re-entry uses persisted own month/day only');
  count = saves('leap').length; await kit('age-day-next'); await kit('age-cancel'); await screen('account');
  ok(saves('leap').length === count && (await api.call('GET', '/v1/me', 'leap')).body.birthday.day === 28, 'Cancel known-date edit leaves real saved value unchanged');

  // Browser's actual local calendar, not UTC or a manually injected product date.
  const local = await page.evaluate(() => { const d = new Date(); return { month: d.getMonth() + 1, day: d.getDate(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }; });
  await api.seed('today', { year: 1988, month: local.month, day: local.day });
  await api.seed('other', { year: 1988, month: local.month === 12 ? 1 : local.month + 1, day: 1 });
  await open('today');
  await wait(() => Object.keys(window.__integration.menu.hands.targetsOnScreen()).some((n) => n.startsWith('home-friends#')));
  await wait(() => window.__birthdayDrawn.some((x) => x.text === 'Happy Birthday!'));
  ok(await page.evaluate(() => window.__integration.auth.signedIn && window.__integration.menu.screen.id === 'home'), 'matching signed-in local calendar birthday draws Happy Birthday in existing Home Friends card');
  await shot('home-happy-birthday');
  await account(); await edit(); await year(1988);
  count = saves('today').length;
  await kit('age-save');
  await inlineConfirmation('local-today birthday still requires inline Yes/Change');
  const todayDate = await page.evaluate(() => {
    const s = window.__integration.setup;
    return `${new Date(s.year, s.month - 1, s.day).toLocaleString('en-US', { month: 'long' })} ${s.day}, ${s.year}`;
  });
  await wait((date) => window.__birthdayDrawn.some((x) => x.text === `Happy birthday! ${date}`), todayDate);
  ok(saves('today').length === count, 'actual local-today confirmation greets without writing before Yes');
  await kit('age-cancel'); await screen('account');
  await open('other'); await noGreeting('nonmatching own birthday has no Home greeting'); await shot('home-no-greeting');

  await open('child'); await wait(() => window.__integration.setup.ageOpen);
  await year(2020); count = saves('child').length;
  await kit('age-save'); await inlineConfirmation('under13 draft requires inline confirmation before server removal');
  await kit('age-change'); await wait(() => !window.__integration.setup.confirming);
  ok(saves('child').length === count && (await api.call('GET', '/v1/me', 'child')).status === 200, 'under13 Change neither writes nor erases the account');
  await kit('age-save'); await kit('age-yes');
  await wait(() => { const x = window.__integration; return !x.auth.signedIn && x.setup.ageOpen && x.setup.under13Notice && !x.setup.ageSaving; });
  ok(saves('child').length === count + 1 && (await api.call('GET', '/v1/me', 'child')).status === 401, 'actual under13 Yes removes synthetic identity and signs out while explanation stays open');
  await wait(() => window.__birthdayDrawn.some((x) => x.text === 'You need to be 13 or older to have an AeroBeat account.') && window.__birthdayDrawn.some((x) => x.text === 'You can keep playing as a guest.'));
  await shot('under13-notice');
  ok((await state()).ageOpen && (await state()).under13Notice, 'rendered age13+/guest explanation remains open until explicit guest continuation');
  await kit('age-guest-continue');
  await wait(() => { const x = window.__integration; return !x.auth.signedIn && !x.setup.ageOpen && !x.setup.under13Notice; });
  ok(true, 'Continue as guest explicitly clears notice and age editor');
  await shot('under13-guest');
  ok(pageErrors.length === 0, 'no browser page errors');
  console.log(`Birthday local-built: ${checks}/${checks}; synthetic identity + actual reviewed API ${api.serverPin}; NOT installed/public acceptance`);
  await writeFile(join(out, 'result.json'), JSON.stringify({ level: 'local-built', serverPin: api.serverPin, ui: url, localCalendar: local, checks, results, captures, pageErrors }, null, 2));
} catch (error) {
  if (page && !page.isClosed()) { await shot('failure').catch(() => {}); console.error('Observed UI:', await state().catch(() => null), await names().catch(() => [])); }
  await writeFile(join(out, 'failure.json'), JSON.stringify({ message: error.message, checks, results, captures, pageErrors }, null, 2)).catch(() => {});
  throw error;
} finally {
  try {
    if (context) await context.close();
  } finally {
    try {
      if (browser) await browser.close(); // Disconnect from assigned BrowserServer; never kill its process.
    } finally { if (api) await api.close(); }
  }
}
