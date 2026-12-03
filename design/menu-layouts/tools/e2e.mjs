// End-to-end click-through of the menu layouts mockup with real mouse clicks on the canvas.
//   flock ~/.dsh/projects/aerobeat/.browser.lock node design/menu-layouts/tools/e2e.mjs [url] [--discovery-only | --test-mode-only | --guest-reaction-only]
// Default runs every retained check plus discovery; --discovery-only uses genuine setup then new flows.
// Website form PNGs go to shots/ (or SHOTS_OUT), using only simulated native submissions.
// Default url: a local server over design/. Pass https://www.aerobeat-workouts.com/review/menu-layouts/
// to run on the published page. Each step clicks a named part where it is drawn (its projected
// screen rectangle from the runtime's hit test) and checks the screen that follows. Exit 1 on failure.
import { serve, pw, GPU_ARGS } from '../../components/serve.mjs';
import { checkAccountChipBounds } from './account-chip-bounds.mjs';

import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const discoveryOnly = process.argv.includes('--discovery-only');
const testModeOnly = process.argv.includes('--test-mode-only');
const guestReactionOnly = process.argv.includes('--guest-reaction-only');
const arg = process.argv.slice(2).find((a) => !a.startsWith('--'));
const shotsOut = process.env.SHOTS_OUT || join(dirname(fileURLToPath(import.meta.url)), '../shots');
let server = null, url = arg;
if (!url) { const s = await serve(); server = s.server; url = s.url.replace('/components/', '/menu-layouts/'); }
// A launchServer endpoint keeps Chromium on the assigned Spark. Closing a connected
// Browser disconnects this client, not the shared launchServer process.
const browser = process.env.BROWSER_WS
  ? await pw.chromium.connect(process.env.BROWSER_WS)
  : await pw.chromium.launch({ args: GPU_ARGS });
const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
const errors = [];
let pass = 0, fail = 0;
try {
const page = await context.newPage();
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
// Observe text and fill colours sent to the real canvas renderer, without injecting state.
await page.addInitScript(() => {
  window.__mlDrawnText = new WeakMap();
  window.__mlDrawnFills = new WeakMap();
  window.__mlInputClicks = [];
  window.__mlOpenedIssues = [];
  const open = window.open;
  window.open = function (url, target, features) {
    window.__mlOpenedIssues.push({ url: String(url), target, features });
    return open.call(this, url, target, features);
  };
  // Observe navigation at the end of the real click dispatch, not after an RPC wait
  // that might accidentally allow a 520ms hover hold to masquerade as immediate input.
  window.addEventListener('click', (e) => {
    const at = performance.now();
    setTimeout(() => window.__mlInputClicks.push({
      trusted: e.isTrusted, button: e.button, pointerType: e.pointerType,
      screen: window.__screen, logLength: window.__screenLog?.length, elapsed: performance.now() - at,
    }), 0);
  }, true);
  const fill = CanvasRenderingContext2D.prototype.fill;
  CanvasRenderingContext2D.prototype.fill = function (...args) {
    const colours = window.__mlDrawnFills.get(this.canvas) ?? [];
    colours.push(String(this.fillStyle).replace(/\s/g, '').toLowerCase()); window.__mlDrawnFills.set(this.canvas, colours);
    return fill.apply(this, args);
  };
  const fillText = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
    const texts = window.__mlDrawnText.get(this.canvas) ?? [];
    texts.push(String(text)); window.__mlDrawnText.set(this.canvas, texts);
    return fillText.call(this, text, ...args);
  };
});
await page.goto(url + (url.includes('?') ? '&' : '?') + 'e2e=1', { waitUntil: 'load' });
await page.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });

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
  // One Playwright call avoids a slow round trip between hover and click completing a wrist hold too.
  await page.mouse.click(r.x, r.y);
  await page.mouse.move(2, 2); await page.mouse.move(-10, -10);
  return true;
}
/** Text-overflow check: every label drawn on the current screen fits its part (kit.js records any
 *  that was cut or spills past its panel or out of its bubble's disc in window.__mlOverflow). */
const seenScreens = new Set();
async function checkText() {
  const s = await screen();
  const stateKey = await page.evaluate(() => {
    const p = window.__ml.nav.params, today = new Date();
    const birthdayGreeting = window.__screen === 'age' && p.confirm ? p.m === today.getMonth() && p.d === today.getDate() : undefined;
    const discovery = /^(official|community|discovery-|playlist-issue|playlist-reactions)/.test(window.__screen) ? { discoveryParams: p } : {};
    return `${window.__screen}:${JSON.stringify({ confirm: p.confirm, edit: p.edit, birthdayGreeting, newAccount: p.newAccount, vr: p.vr, from: p.from, fromTab: p.fromParams?.tab, ...discovery })}`;
  });
  if (seenScreens.has(stateKey)) return;
  seenScreens.add(stateKey);
  const bad = await page.evaluate(() => {
    const live = new Set([...window.__ml.kit.items].filter((i) => i.alive && !i.removing).map((i) => i.key ?? i.id));
    return (window.__mlOverflow ?? []).filter((r) => live.has(r.part));
  });
  ok(bad.length === 0, `text fits on ${s}${bad.length ? ': ' + JSON.stringify(bad.slice(0, 4)) : ''}`);
  const badCorners = await page.evaluate(() => [...window.__ml.kit.items]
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
  ok(badCorners.length === 0, `corner targets are 120px pills with slab geometry, not bubbles, on ${s}: ${JSON.stringify(badCorners)}`);
  const back = await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter((i) => i.alive && !i.removing && !i.hidden && i.label === 'Back');
    const bounds = typeof window.__mlTextBounds === 'function' ? window.__mlTextBounds() : [];
    return live.map((i) => ({ name: i.key, subtitle: Boolean(i.sub), subtitleText: i.sub, bounds: bounds.filter((b) => b.id === i.id) }));
  });
  for (const b of back) {
    const roles = b.subtitle ? ['label', 'subtitle'] : ['label'];
    ok(roles.every((role) => b.bounds.some((r) => r.role === role && r.text === (role === 'label' ? 'Back' : b.subtitleText))), `expected Back label${b.subtitle ? ' and subtitle' : ''} texts have measured bounds on ${s}`);
    ok(b.bounds.length > 0 && b.bounds.every((r) => Number.isFinite(r.local.deltaX) && Number.isFinite(r.projected.deltaX)
      && Math.abs(r.local.deltaX) <= 1 && Math.abs(r.projected.deltaX) <= 1), `Back ink is centered locally and on screen on ${s}: ${JSON.stringify(b.bounds.map((r) => ({ role: r.role, local: r.local.deltaX, projected: r.projected.deltaX })))}`);
  }
}
async function step(name, expect) {
  await click(name);
  await settle();
  const s = await screen();
  ok(s === expect, `${name} → ${expect}${s === expect ? '' : ` (got ${s})`}`);
  if (s === expect) await checkText();
}

const part = (name) => page.evaluate((n) => {
  const it = [...window.__ml.kit.items].find((i) => i.key === n && i.alive && !i.removing);
  return it ? { kind: it.kind, h: it.h, label: it.label, sub: it.sub, icon: it.icon, locked: Boolean(it.locked), disabled: Boolean(it.disabled), interactive: Boolean(it.target && !it.target.disabled),
    text: window.__mlDrawnText.get(it.canvas) ?? [], fills: window.__mlDrawnFills.get(it.canvas) ?? [] } : null;
}, name);
async function checkHome(signedIn) {
  await settle();
  ok(await part('strip-account') === null, 'no duplicate Account strip button');
  const homeText = await page.evaluate(() => [...window.__ml.kit.items].filter((i) => i.alive && !i.removing)
    .flatMap((i) => window.__mlDrawnText.get(i.canvas) ?? []));
  ok(await part('progress') === null && await part('home-progress') === null && !homeText.includes('Your progress'), 'Home has no detailed progress panel');
  ok(!homeText.includes('Daily Free'), 'Home has no Daily Free badge');
  ok(await part('home-week') === null, 'Home has no separate week panel');
  ok(!homeText.includes('For You'), 'Home omits only the For You heading');
  const paid = await page.evaluate(() => window.__ml.state.account === 'premium');
  for (const id of ['recommended', 'popular', 'newToYou']) {
    const card = await part('foryou-' + id);
    ok(Boolean(card?.interactive) && card.locked === !paid, `${id} Home card is present and ${paid ? 'unlocked for Premium' : 'crowned/locked for guest or free athlete'}`);
  }
  const homeRects = await page.evaluate(() => {
    const rects = window.__ml.menu.hands.targetsOnScreen();
    return ['daily', 'foryou-recommended', 'foryou-popular', 'foryou-newToYou'].map((key) => {
      const it = [...window.__ml.kit.items].find((i) => i.key === key && i.alive && !i.removing);
      return it ? rects[it.id] ?? null : null;
    });
  });
  console.log('Home projected target rectangles', JSON.stringify(homeRects));
  ok(homeRects.every((r) => r && [r.left, r.right, r.top, r.bottom].every(Number.isFinite))
    && homeRects.every((a, i) => homeRects.slice(i + 1).every((b) => a && b
      && (a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top))),
    'Daily hero and all three paid Home cards have nonoverlapping actual projected targets');
  const chip = await part('account-chip');
  // The shared helper measures the live drawing against the actual Aqua capsule,
  // including transparent padding and rounded ends; metadata height alone is not proof.
  await checkAccountChipBounds(page, `Home ${signedIn ? (paid ? 'Premium' : 'free') : 'guest'}`);
  ok(true, `actual ${signedIn ? (paid ? 'Premium' : 'free') : 'guest'} account-chip drawing stays inside the Aqua capsule with 4px inset`);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  ok(signedIn ? Boolean(chip && chip.h >= 120 && chip.text.includes(String(await page.evaluate(() => window.__ml.state.score))) && days.every((d) => chip.text.includes(d))) : !days.some((d) => chip?.text.includes(d)),
    signedIn ? 'signed-in account chip includes Mon–Sun week stamps' : 'guest account chip has no personal week stamps');
  for (const [name, icon] of [['library', 'library'], ['search', 'search']]) {
    const p = await part(name);
    ok(p?.kind === 'bubble' && p.icon === icon && !p.sub, `${name} is an icon bubble without a subtitle`);
  }
}
async function checkLockedHomeCard(id, tier) {
  const start = await page.evaluate(() => window.__screenLog.length);
  await click('foryou-' + id); await settle();
  ok(Boolean(await part('premium-tip')) && await screen() === 'home'
    && await page.evaluate((n) => window.__screenLog.length === n, start), `${tier} ${id} card opens Premium feedback without navigating to a paid preview or gameplay`);
  await click('premium-close'); await settle();
  ok(await part('premium-tip') === null, `${tier} card Premium feedback closes`);
}
async function checkPaidHomePreviews() {
  for (const [id, title] of [['recommended', 'Lagoon Drive'], ['popular', 'Cloud Steps'], ['newToYou', 'Night Lights']]) {
    const start = await page.evaluate(() => window.__screenLog.length);
    await step('foryou-' + id, 'playlist');
    ok(await page.evaluate(([id, start, title]) => window.__ml.nav.params.id === id
      && JSON.stringify(window.__screenLog.slice(start)) === JSON.stringify(['playlist'])
      && [...window.__ml.kit.items].some((i) => i.alive && !i.removing && (window.__mlDrawnText.get(i.canvas) ?? []).includes(title)), [id, start, title])
      && Boolean(await part('play')), `Premium ${id} card opens its real ${title} preview with explicit Play, not gameplay`);
    await step('back', 'home');
  }
}
async function songEndsBetween() {
  await page.evaluate(() => { window.__mlFast = 400; });
  await page.waitForFunction(() => {
    if (window.__ml.nav.current === 'between') window.__mlFast = 1;
    return window.__screen === 'between';
  }, null, { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => { window.__mlFast = 1; });
  ok(await screen() === 'between', 'a song ending shows the between-songs screen');
  await settle(); await checkText();
}
async function checkHudLevel(level, precedingRows) {
  // gameplay.songRows draws five radius9 dots at x92+26k, y84+48*precedingRows+107.
  // Read the actual HUD canvas, not prefs or private gameplay state; C.sun is #FFD978.
  const dots = await page.evaluate((precedingRows) => {
    const it = [...window.__ml.kit.items].find((i) => i.key === 'hud-panel' && i.alive && !i.removing);
    if (!it) return null;
    const g = it.canvas.getContext('2d'), sx = it.canvas.width / it.plateSize[0], sy = it.canvas.height / it.plateSize[1];
    return Array.from({ length: 5 }, (_, k) => [...g.getImageData(Math.round((92 + k * 26) * sx), Math.round((191 + precedingRows * 48) * sy), 1, 1).data]);
  }, precedingRows);
  ok(Boolean(dots) && dots.every(([r, g, b, a], k) => (a === 255 && Math.abs(r - 255) <= 3 && Math.abs(g - 217) <= 3 && Math.abs(b - 120) <= 3) === (k < level)),
    `actual HUD renders exactly ${level} filled level dots on song${precedingRows + 1}: ${JSON.stringify(dots)}`);
}
async function checkThemeColour() {
  const on = await page.evaluate(() => window.__ml.state.prefs.useTheme);
  const fills = (await part('theme-toggle'))?.fills ?? [];
  ok(on ? fills.includes('#2ec9cf') && !fills.includes('rgba(11,69,102,0.18)')
    : fills.includes('rgba(11,69,102,0.18)') && !fills.includes('#2ec9cf'), `actual canvas draws Use Theme ${on ? 'On in lagoon' : 'Off in grey'}: ${JSON.stringify([...new Set(fills)])}`);
}
async function guestSignin() {
  await step('strip-settings', 'settings');
  await step('settings-account', 'account');
  await step('account-signin', 'signin');
}
async function handleAndAvatar() {
  await step('suggest-1', 'handle');
  await step('key-x', 'handle');
  await step('handle-save', 'avatar');
  ok(await page.evaluate(() => window.__ml.nav.params.avatar === 'cat'), 'avatar picker defaults to the premade cat');
  for (const name of ['cat', 'dog', 'bolt', 'star', 'orb', 'diamond', 'leaf', 'flower']) ok(Boolean(await part('avatar-' + name)), `premade placeholder ${name} is present`);
  for (const category of ['pets', 'icons', 'shapes', 'nature']) ok(Boolean(await part('avatar-category-' + category)), `avatar includes ${category} category`);
  ok((await part('heading'))?.text.join(' ').includes('Placeholder art mock')
    && await page.locator('input[type="file"]').count() === 0, 'avatar picker honestly shows premade placeholder art without photo upload');
  for (const name of ['cat', 'bolt', 'orb', 'leaf']) await step('avatar-' + name, 'avatar');
  await step('avatar-continue', 'age');
  ok(await page.evaluate(() => window.__ml.state.avatar === 'leaf'), 'selected premade avatar persists into birthday');
}
async function codeApproved(toBirthday = true) {
  ok((await part('signin-account-path'))?.label === 'Mock · returning', 'sign-in defaults to returning athlete');
  await step('signin-account-path', 'signin');
  ok((await part('signin-account-path'))?.label === 'Mock · new account'
    && await page.evaluate(() => window.__ml.nav.params.newAccount === true), 'single account-path click selects new account before switching to code');
  await step('signin-code', 'signin');
  ok((await part('signin-account-path'))?.label === 'Mock · new account', 'new-account selection survives switching to device code');
  await step('mock-approved-on-phone', 'handle');
  if (toBirthday) await handleAndAvatar();
}
async function returningSignin(method, expect) {
  ok((await part('signin-account-path'))?.label === 'Mock · returning', 'returning login is the default');
  const logStart = await page.evaluate(() => window.__screenLog.length);
  if (method === 'code') await step('signin-code', 'signin');
  await step(method === 'code' ? 'mock-approved-on-phone' : 'signin-flat', expect);
  ok(await page.evaluate((start) => window.__ml.state.account !== 'guest'
    && !window.__screenLog.slice(start).some((s) => s === 'age' || s === 'handle' || s === 'avatar'), logStart), `returning ${method} login skips Handle, Avatar and Birthday`);
}
async function signout() {
  await step('account-chip', 'account');
  await step('account-signout', 'home');
}
async function playlistPreview(selector, id, tab) {
  const start = await page.evaluate(() => window.__screenLog.length);
  await step(selector, 'playlist');
  ok(await page.evaluate(([start, id, tab]) => window.__ml.nav.params.id === id
    && window.__ml.nav.params.from === 'library' && window.__ml.nav.params.fromParams?.tab === tab
    && !window.__screenLog.slice(start).includes('play'), [start, id, tab]), `${selector} opens the correct ${tab} playlist preview without starting playback`);
  ok(Boolean(await part('play')), 'preview exposes the explicit Play control');
  const title = { 'mine-2': 'Lunch Sprint', 'shared-1': 'Sweat Set', 'shared-2': 'Friday Rounds' }[id];
  ok(Boolean(title) && await page.evaluate((title) => [...window.__ml.kit.items].filter((i) => i.alive && !i.removing)
    .some((i) => (window.__mlDrawnText.get(i.canvas) ?? []).includes(title)), title), `preview renders ${title}, not a fallback playlist`);
  ok((await part('back'))?.sub === 'My Music', 'preview Back names My Music');
}
async function checkBirthdayConfirmation() {
  ok(Boolean(await part('age-change') && await part('age-confirm') && await part('age-confirm-card')), 'birthday confirmation shows Change and Confirm');
  const editor = ['heading', 'month-prev', 'month', 'month-next', 'year-dec', 'year-prev', 'year', 'year-next', 'year-inc', 'day-prev', 'day', 'day-next', 'age-continue'];
  ok((await Promise.all(editor.map(part))).every((p) => p === null), 'birthday confirmation has no editing controls');
  const expected = await page.evaluate(() => {
    const p = window.__ml.nav.params, today = new Date();
    const month = new Date(2000, p.m, 1).toLocaleString('en-US', { month: 'long' });
    return { date: `${month} ${p.d}, ${p.y}: is your birthday?`, happy: p.m === today.getMonth() && p.d === today.getDate() };
  });
  const text = (await part('age-confirm-card'))?.text.join(' ') ?? '';
  ok(text.includes(expected.date), 'birthday confirmation renders full month, day and year');
  ok(text.includes('Happy Birthday!') === expected.happy, 'Happy Birthday appears if and only if month/day is today');
}
async function birthdayYear(target) {
  const diff = target - Number((await part('year'))?.text[0]);
  ok(Number.isFinite(diff), 'year control renders a numeric year');
  if (!Number.isFinite(diff)) return;
  for (let i = 0; i < Math.floor(Math.abs(diff) / 10); i++) await step(diff > 0 ? 'year-inc' : 'year-dec', 'age');
  for (let i = 0; i < Math.abs(diff) % 10; i++) await step(diff > 0 ? 'year-next' : 'year-prev', 'age');
}
async function birthdayToday() {
  const today = await page.evaluate(() => { const d = new Date(); return { m: d.getMonth(), d: d.getDate() }; });
  if (today.m === 1 && today.d === 29) {
    for (let i = 0; i < 8 && !await page.evaluate(() => new Date(window.__ml.nav.params.y, 2, 0).getDate() === 29); i++) await step('year-next', 'age');
  }
  let current = await page.evaluate(() => ({ ...window.__ml.nav.params }));
  for (let i = 0, steps = (today.m - current.m + 12) % 12; i < steps; i++) await step('month-next', 'age');
  current = await page.evaluate(() => ({ ...window.__ml.nav.params }));
  const days = await page.evaluate(() => { const p = window.__ml.nav.params; return new Date(p.y, p.m + 1, 0).getDate(); });
  for (let i = 0, steps = (today.d - current.d + days) % days; i < steps; i++) await step('day-next', 'age');
  ok(Number((await part('day'))?.text[0]) === today.d, 'day selector displays today for birthday greeting test');
}

async function checkGuestReactions() {
  const origin = await page.evaluate(() => ({ ...window.__ml.nav.params }));
  const reactions = () => page.evaluate(() => JSON.stringify(window.__ml.feedbackState.reactions));
  const before = await reactions();
  ok(await page.evaluate(() => window.__ml.state.account === 'guest' && window.__ml.nav.current === 'discovery-preview'), 'guest reaction regression starts on the actual signed-out Official preview');
  await step('discovery-heart', 'signin');
  ok(await reactions() === before, 'guest heart opens Sign In without mutating any reaction');
  await step('back', 'home');
  ok(await page.evaluate(() => window.__ml.state.account === 'guest') && await reactions() === before,
    'native Sign In Back after guest heart follows retained Home contract without signing in or changing reactions');
  // Explicit fixture setup between independent A/B cases, not a claim about Sign In Back.
  const restorePreviewFixture = async () => {
    await page.evaluate((p) => window.__ml.nav.go('discovery-preview', p), origin);
    await settle();
    ok(await screen() === 'discovery-preview' && await page.evaluate((p) => JSON.stringify(window.__ml.nav.params) === JSON.stringify(p), origin),
      'explicit navigation fixture restores original Official preview for the next independent case/journey');
  };
  await restorePreviewFixture();
  await step('discovery-emojis', 'playlist-reactions');
  await step('discovery-reaction-1', 'signin');
  ok(await reactions() === before, 'guest popup fire opens Sign In without mutating any reaction');
  await step('back', 'home');
  ok(await page.evaluate(() => window.__ml.state.account === 'guest') && await reactions() === before,
    'native Sign In Back after guest emoji follows retained Home contract with reaction store unchanged');
  await restorePreviewFixture();
}
if (guestReactionOnly) {
  await page.evaluate(() => {
    window.__ml.state.account = 'guest'; window.__ml.state.calibrated = true; window.__ml.state.input = 'webcam';
    window.__ml.nav.go('discovery-preview', { id: 'discovery-official-2026-12', from: 'official', fromParams: { year: 2026, month: 11 } });
  });
  await settle(); await checkGuestReactions();
}
const testMode = page.locator('#test-mode');
if (!discoveryOnly && !guestReactionOnly) {
console.log('Setup');
ok(await screen() === 'setup', 'opens on setup');
// Exercise the actual flat input path before the retained journeys. All gestures below are
// browser mouse/touch input; the scene hooks only locate targets and read camera/navigation.
async function targetPoint(name) {
  return page.evaluate((name) => {
    const it = [...window.__ml.kit.items].find((i) => i.key === name && i.alive && !i.removing);
    const r = it && window.__ml.menu.hands.targetsOnScreen()[it.id];
    return r ? { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 } : null;
  }, name);
}
async function emptyPoint(near = null) {
  // Match the shared helper's two real hit boundaries (targets and finite verb rays).
  return page.evaluate((near) => {
    const { menu } = window.__ml, { camera, pc } = menu.context;
    const canvas = menu.app.graphicsDevice.canvas, rect = canvas.getBoundingClientRect();
    const targets = Object.values(menu.hands.targetsOnScreen());
    const origin = camera.getPosition().clone(), direction = new pc.Vec3();
    const candidates = [];
    for (let y = 130; y < rect.height - 80; y += 30) for (let x = 80; x < rect.width - 80; x += 30) candidates.push({ x, y });
    if (near) candidates.sort((a, b) => Math.hypot(a.x - near.x, a.y - near.y) - Math.hypot(b.x - near.x, b.y - near.y));
    for (const p of candidates) {
      if (targets.some((r) => p.x >= r.left - 12 && p.x <= r.right + 12 && p.y >= r.top - 12 && p.y <= r.bottom + 12)) continue;
      camera.camera.screenToWorld(p.x, p.y, 1, direction); direction.sub(origin).normalize();
      if (!Number.isFinite(menu.verbs.nearestOnRay(origin, direction))) return { x: rect.left + p.x, y: rect.top + p.y };
    }
    return null;
  }, near);
}
const cameraAngles = () => page.evaluate(() => {
  const a = window.__ml.menu.context.camera.getLocalEulerAngles(); return [a.x, a.y, a.z];
});
const angleDistance = (a, b) => Math.max(...a.map((v, i) => Math.abs(((v - b[i] + 540) % 360) - 180)));
async function resetView() {
  const p = await emptyPoint();
  if (!p) { ok(false, 'empty scenery is available for physical double-click reset'); return; }
  await page.mouse.dblclick(p.x, p.y);
  await page.mouse.move(-10, -10); await settle();
}
console.log('Test mode and scenery look (physical input)');
await settle();
ok(await testMode.isVisible(), 'Test mode toggle is visible in flat mode');
ok(await testMode.getAttribute('aria-pressed') === 'true', 'Test mode defaults ON');
const toggleBounds = await testMode.boundingBox();
ok(Boolean(toggleBounds) && Math.abs(toggleBounds.x - 16) <= 1 && Math.abs(toggleBounds.y - 16) <= 1, 'Test mode is at the approved top-left 16px inset');
let inputTarget = await targetPoint('setup-signin');
ok(Boolean(inputTarget), 'immediate-click regression uses the actual setup Sign In target');
if (inputTarget) {
  const before = await page.evaluate(() => window.__screenLog.length);
  await page.mouse.click(inputTarget.x, inputTarget.y);
  await page.mouse.move(2, 2); await page.mouse.move(-10, -10);
  // A click must navigate before the 520ms hold could complete, not merely eventually.
  await page.waitForFunction((n) => window.__mlInputClicks.some((e) => e.trusted && e.button === 0 && e.logLength === n + 1), before, { timeout: 2000 }).catch(() => {});
  ok(await screen() === 'signin' && await page.evaluate((n) => window.__mlInputClicks.some((e) => e.trusted && e.button === 0
    && e.pointerType === 'mouse' && e.screen === 'signin' && e.logLength === n + 1 && e.elapsed < 520), before), 'short left click navigates immediately with Test mode ON (before a hold can complete)');
  await page.waitForTimeout(1000); await settle();
  ok(await page.evaluate((n) => JSON.stringify(window.__screenLog.slice(n)) === JSON.stringify(['signin']), before), 'one short click causes exactly one activation, including after the hold interval');
  await step('back', 'setup');
}
const lookLog = await page.evaluate(() => window.__screenLog.length);
const initialAngles = await cameraAngles();
inputTarget = await targetPoint('setup-signin');
const rightStart = await emptyPoint(inputTarget);
ok(Boolean(rightStart && inputTarget), 'right-drag starts in genuinely empty scenery beside a live UI target');
if (rightStart && inputTarget) {
  await page.mouse.move(rightStart.x, rightStart.y); await page.mouse.down({ button: 'right' });
  await page.mouse.move(rightStart.x + 12, rightStart.y, { steps: 3 });
  // Cross the currently projected UI, not a stale design-coordinate approximation.
  const crossing = await targetPoint('setup-signin');
  ok(Boolean(crossing), 'right-drag crosses a currently projected Sign In target');
  if (crossing) await page.mouse.move(crossing.x, crossing.y, { steps: 6 });
  await page.waitForTimeout(1000);
  await page.mouse.up({ button: 'right' }); await page.mouse.move(-10, -10);
  ok(angleDistance(await cameraAngles(), initialAngles) > 0.2, 'actual right-mouse drag rotates the scene camera');
  await settle();
  ok(await screen() === 'setup' && await page.evaluate((n) => window.__screenLog.length === n, lookLog), 'right-drag across UI never selects it, even after a full hold interval');
  await resetView();
  ok(angleDistance(await cameraAngles(), initialAngles) < 0.05, 'physical scenery double-click restores the initial camera');
}
const touch = await context.newCDPSession(page);
try {
  await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const sendTouch = (type, p) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] });
  const touchStart = await emptyPoint();
  ok(Boolean(touchStart), 'touch-drag starts in genuinely empty scenery');
  if (touchStart) {
    const before = await cameraAngles();
    await sendTouch('touchStart', touchStart);
    await sendTouch('touchMove', { x: touchStart.x + 70, y: touchStart.y + 25 });
    await sendTouch('touchEnd'); await page.waitForTimeout(100);
    ok(angleDistance(await cameraAngles(), before) > 0.2, 'empty-space touch drag rotates the actual camera');
    await settle();
    ok(await screen() === 'setup' && await page.evaluate((n) => window.__screenLog.length === n, lookLog), 'completed touch scenery drag causes no accidental activation');
    await resetView();
  }
  const cancelStart = await emptyPoint();
  ok(Boolean(cancelStart), 'canceled touch-drag has an empty-scene starting point');
  if (cancelStart) {
    await sendTouch('touchStart', cancelStart);
    await sendTouch('touchMove', { x: cancelStart.x + 45, y: cancelStart.y + 15 });
    await sendTouch('touchCancel'); await page.waitForTimeout(800);
    ok(await screen() === 'setup' && await page.evaluate((n) => window.__screenLog.length === n, lookLog), 'canceled scenery drag never activates UI');
    const canceledAngles = await cameraAngles();
    await page.mouse.move(cancelStart.x + 90, cancelStart.y + 30);
    ok(angleDistance(await cameraAngles(), canceledAngles) < 0.05, 'ordinary mouse motion after touch cancel does not rotate the camera');
    await page.mouse.move(-10, -10); await resetView();
  }
  const tapTarget = await targetPoint('setup-signin');
  ok(Boolean(tapTarget), 'touch tap uses the actual projected UI target after cancel');
  if (tapTarget) {
    const before = await cameraAngles(), log = await page.evaluate(() => window.__screenLog.length);
    await sendTouch('touchStart', tapTarget); await sendTouch('touchEnd');
    await page.waitForFunction((n) => window.__mlInputClicks.some((e) => e.trusted && e.pointerType === 'touch' && e.logLength === n + 1), log, { timeout: 2000 }).catch(() => {});
    ok(await screen() === 'signin' && await page.evaluate((n) => window.__mlInputClicks.some((e) => e.trusted && e.pointerType === 'touch'
      && e.screen === 'signin' && e.logLength === n + 1 && e.elapsed < 520), log), 'short touch tap immediately selects UI instead of starting scenery look (before a hold can complete)');
    ok(angleDistance(await cameraAngles(), before) < 0.05, 'touch tap on UI leaves the camera unchanged');
    await page.waitForTimeout(800); await settle();
    ok(await page.evaluate((n) => JSON.stringify(window.__screenLog.slice(n)) === JSON.stringify(['signin']), log), 'tap after canceled drag activates exactly once without inherited suppression');
    await step('back', 'setup');
  }
} finally {
  await touch.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await touch.detach();
}
// Restore the default flat camera and input policy through product gestures before
// the retained 643 + 48 checks, rather than assigning camera or hands state.
await resetView();
ok(angleDistance(await cameraAngles(), initialAngles) < 0.05, 'default camera is restored before the retained journeys');
await testMode.click(); await page.mouse.move(-10, -10);
await testMode.click(); await page.mouse.move(-10, -10);
ok(await testMode.getAttribute('aria-pressed') === 'true', 'real OFF/ON toggles restore default Test mode before the retained journeys');

} // retained physical input checks (skipped only by --discovery-only)

// Focus flags never alter the default full old + new gate.
if (!testModeOnly && !discoveryOnly && !guestReactionOnly) {
await settle(); await checkText();
await step('setup-signin', 'signin');
await step('back', 'setup');
ok(await page.evaluate(() => window.__ml.state.account === 'guest' && !window.__ml.state.calibrated), 'welcome sign-in Back preserves uncalibrated guest setup');
await step('setup-signin', 'signin');
await returningSignin('hosted', 'setup');
await step('setup-switch', 'signin');
await returningSignin('code', 'setup');
await step('setup-switch', 'signin');
await step('signin-account-path', 'signin');
ok((await part('signin-flat'))?.label === 'Continue to sign up', 'new hosted path offers sign up');
await step('signin-flat', 'handle');
await handleAndAvatar();
await step('age-continue', 'age'); await checkBirthdayConfirmation();
await step('age-confirm', 'setup');
ok(await page.evaluate(() => window.__ml.state.account === 'free' && !window.__ml.state.calibrated), 'new hosted signup completes Handle→Avatar→Birthday but still requires setup');
await step('setup-switch', 'signin');
await step('signin-account-path', 'signin');
await step('signin-flat', 'handle');
await step('back', 'setup');
ok(await page.evaluate(() => window.__ml.state.account === 'guest'), 'canceling hosted signup restores guest setup');
await step('setup-webcam', 'setup-webcam');
await step('allow-camera', 'setup-webcam');
await step('mock-only-torso-in-view', 'setup-webcam');
await step('back', 'setup');
await step('setup-signin', 'signin');
await step('back', 'setup');
ok(await page.evaluate(() => window.__ml.state.input === 'webcam' && !window.__ml.state.calibrated), 'choosing webcam without calibration does not let sign-in Back bypass setup');
await step('setup-webcam', 'setup-webcam');
await step('allow-camera', 'setup-webcam');
await click('mock-whole-body-in-view');
await page.waitForFunction(() => window.__screen === 'tpose', null, { timeout: 10000 }).catch(() => {});
ok(await screen() === 'tpose', 'body in view → T-pose starts on its own');
await page.waitForFunction(() => window.__screen === 'home', null, { timeout: 15000 }).catch(() => {});
ok(await screen() === 'home', 'T-pose completes → home');

console.log('Home (guest)');
const guestChip = await part('account-chip');
ok(guestChip?.text.includes('Guest Athlete') && !guestChip.interactive, 'guest chip says Guest Athlete and is noninteractive');
await checkHome(false);
await checkLockedHomeCard('recommended', 'guest');
await guestSignin();
await step('back', 'home');
ok(await page.evaluate(() => window.__ml.state.input === 'webcam' && window.__ml.state.calibrated), 'sign-in Back returns to Home only after real webcam setup and calibration');
await guestSignin();
await returningSignin('hosted', 'account');
await step('back', 'home');
await signout();
const lockedSearch = await page.evaluate(() => {
  const it = [...window.__ml.kit.items].find((i) => i.key === 'search' && i.alive && !i.removing);
  const r = it && window.__ml.menu.hands.targetsOnScreen()[it.id];
  return r ? { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 } : null;
});
ok(Boolean(lockedSearch), 'locked Search has a real projected target');
if (lockedSearch) {
  await page.mouse.move(lockedSearch.x, lockedSearch.y);
  await page.waitForTimeout(150);
  ok(await part('premium-tip') === null, 'hover without a click or completed hold does not open Premium');
  await page.mouse.move(-10, -10);
}
await click('search'); await settle();
ok(await page.evaluate(() => [...window.__ml.kit.items].some((i) => i.key === 'premium-tip' && i.alive)), 'clicking crowned Search shows "Part of AeroBeat Premium"');
await click('premium-close'); await settle();
ok(await page.evaluate(() => ![...window.__ml.kit.items].some((i) => i.key === 'premium-tip' && i.alive && !i.removing)), 'Premium tip closes');
await testMode.click(); await page.mouse.move(-10, -10);
ok(await testMode.getAttribute('aria-pressed') === 'false', 'Test mode can be switched OFF for the retained wrist-hold path');
if (lockedSearch) {
  await page.mouse.click(lockedSearch.x, lockedSearch.y);
  await page.mouse.move(2, 2); await page.mouse.move(-10, -10);
  ok(await part('premium-tip') === null, 'Test mode OFF suppresses an actual short native click');
  await page.mouse.move(lockedSearch.x, lockedSearch.y);
  await page.waitForTimeout(150);
  ok(await part('premium-tip') === null, 'Test mode OFF hover alone does not select before the hold completes');
  await page.mouse.move(-10, -10); await page.waitForTimeout(100);
  await page.mouse.move(lockedSearch.x, lockedSearch.y);
  await page.waitForTimeout(1000);
  await page.mouse.move(-10, -10); await settle();
  ok(Boolean(await part('premium-tip')), 'a completed simulated wrist hold opens Premium');
}
await testMode.click(); await page.mouse.move(-10, -10);
ok(await testMode.getAttribute('aria-pressed') === 'true', 'Test mode toggles back ON after the legacy hold regression');
if (lockedSearch) { await click('premium-close'); await settle(); }
await click('search'); await page.waitForTimeout(6000);
ok(await page.evaluate(() => [...window.__ml.kit.items].some((i) => i.key === 'premium-tip' && i.alive && !i.removing)), 'a tapped tip stays open');
await step('premium-upgrade', 'upgrade');
await step('upgrade-signin', 'signin');
await returningSignin('code', 'upgrade');
await step('back', 'home');
await signout();
await step('daily', 'playlist');
await checkThemeColour();
const plBuilds = await page.evaluate(() => window.__screenLog.length);
await step('mode-boxing', 'playlist');
ok(await page.evaluate(() => window.__ml.state.prefs.mode === 'boxing'), 'Boxing remembered per athlete');
ok(await page.evaluate((n) => window.__screenLog.length === n, plBuilds), 'Flow/Boxing redraws only its panel');
await step('options', 'options');
ok((await part('opt-difficulty'))?.locked === true && (await part('opt-difficulty'))?.text.includes('Automatic'), 'guest difficulty defaults to Automatic; fixed levels are Premium-locked');
await click('opt-difficulty'); await settle();
ok(Boolean(await part('premium-tip')) && await page.evaluate(() => window.__ml.state.prefs.options.difficulty === 'auto'), 'locked fixed difficulty opens Premium without changing Automatic');
await click('premium-close'); await settle();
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
const pauseRows = () => page.evaluate(() => [...window.__ml.kit.items].filter((i) => i.alive && !i.removing && /^jump-\d+$/.test(i.key ?? '')).map((i) => i.key).sort());
ok(JSON.stringify(await pauseRows()) === JSON.stringify(['jump-0', 'jump-1', 'jump-2', 'jump-3', 'jump-4']), 'pause initially shows five taller song rows including jump-3');
ok((await part('pause-up'))?.disabled === true && (await part('pause-down'))?.disabled === false, 'long-playlist Up starts disabled and Down enabled');
await step('pause-down', 'pause');
ok(Boolean(await part('jump-5')) && await part('jump-0') === null && (await pauseRows()).length === 5, 'Down pages to the next five songs');
await step('pause-up', 'pause');
ok(Boolean(await part('jump-0') && await part('jump-3')) && (await part('pause-up'))?.disabled === true, 'Up restores the first page and stops at its boundary');
await step('rewind', 'pause');
await step('jump-3', 'confirm');
await step('confirm-yes', 'pause');
await step('pause-resume', 'play');
await songEndsBetween();
await step('mock-stats-option', 'between');
await step('between-pause', 'between');
await step('between-next', 'play');
await step('hud-pause', 'pause');
await step('pause-quit', 'confirm');
await step('confirm-yes', 'results');
ok(await page.evaluate(() => window.__ml.kit.items.size > 0 && window.__screenLog.includes('results')), 'results shown');
await step('results-home', 'home');

console.log('Sign in (device code), birthday, cancellation, handle');
await guestSignin(); await codeApproved();
ok((await part('heading'))?.text.includes('What is your birthday?'), 'birthday editor asks What is your birthday?');
const initialYear = Number((await part('year'))?.text[0]);
ok(Number.isInteger(initialYear) && initialYear > 1900, 'birthday editor renders an initial year');
for (const [name, delta] of [['year-dec', -10], ['year-prev', -11], ['year-next', -10], ['year-inc', 0]]) {
  await step(name, 'age');
  ok(Number((await part('year'))?.text[0]) === initialYear + delta, `${name} changes the displayed year by the expected amount`);
}
const years = await Promise.all(['year-dec', 'year-prev', 'year', 'year-next', 'year-inc'].map((name) => page.evaluate((n) =>
  [...window.__ml.kit.items].find((i) => i.key === n && i.alive && !i.removing)?.x, name)));
ok(years.every((x, i) => Number.isFinite(x) && (!i || x > years[i - 1])), 'birthday year controls run prev10 / prev / year / next / next10');
await birthdayYear(2000);
const birthMonth = await page.evaluate(() => window.__ml.nav.params.m);
for (let i = 0; i < birthMonth; i++) await step('month-prev', 'age');
const birthDay = Number((await part('day'))?.text[0]);
for (let i = 0; i < birthDay; i++) await step('day-prev', 'age');
ok(Number((await part('day'))?.text[0]) === 31, 'January day selector wraps back to31');
await step('month-next', 'age');
ok(Number((await part('day'))?.text[0]) === 29, 'January31 clamps to February29 in leap year2000');
await birthdayYear(1900);
ok(Number((await part('day'))?.text[0]) === 28, 'year change clamps February29 to28 in non-leap century1900');
await birthdayYear(2000);
await step('day-next', 'age');
ok(Number((await part('day'))?.text[0]) === 29, 'leap century2000 allows February29');
await step('year-prev', 'age');
ok(Number((await part('day'))?.text[0]) === 28, 'year change clamps February29 to28 in1999');
await step('age-continue', 'age'); await checkBirthdayConfirmation();
await step('age-change', 'age');
ok(Boolean(await part('year') && await part('age-continue')) && await part('age-confirm') === null, 'Change returns to the birthday editor');
await step('back', 'home');
ok(await page.evaluate(() => window.__ml.state.account === 'guest'), 'birthday Back resets account creation to guest');
await guestSignin(); await codeApproved();
await step('age-continue', 'age'); await checkBirthdayConfirmation();
await step('back', 'home');
ok(await page.evaluate(() => window.__ml.state.account === 'guest'), 'birthday confirmation Back cancels account creation and resets guest');
await guestSignin(); await codeApproved(false);
await step('back', 'home');
ok(await page.evaluate(() => window.__ml.state.account === 'guest'), 'handle Back resets account creation to guest');
await guestSignin(); await codeApproved(false);
await step('suggest-0', 'handle');
await step('handle-save', 'avatar');
await step('back', 'home');
ok(await page.evaluate(() => window.__ml.state.account === 'guest'), 'avatar Back resets account creation to guest');
await guestSignin(); await codeApproved();
await birthdayToday();
await step('day-next', 'age');
await step('age-continue', 'age'); await checkBirthdayConfirmation();
await step('age-change', 'age');
await step('day-prev', 'age');
await step('age-continue', 'age'); await checkBirthdayConfirmation();
const selectedBirthday = await page.evaluate(() => { const p = window.__ml.nav.params; return { m: p.m, d: p.d, y: p.y }; });
await step('age-confirm', 'account');
ok(await page.evaluate((birthday) => ['m', 'd', 'y'].every((k) => window.__ml.state.birthday?.[k] === birthday[k]), selectedBirthday), 'Confirm saves the full selected month/day/year');
ok(await page.evaluate(() => window.__ml.state.account === 'free' && window.__ml.state.handle.startsWith('glass_kitex#') && window.__ml.state.avatar === 'leaf'), 'new Handle→Avatar→Birthday signup returns signed-in to its Account origin');
await step('back', 'home');
await checkHome(true);
await checkLockedHomeCard('popular', 'free athlete');
ok((await part('account-chip'))?.interactive === true, 'signed-in account chip is the Account entry');
await step('account-chip', 'account');
ok(Boolean(await part('account-progress')), 'detailed progress lives in Account');
await step('account-birthday', 'age');
await step('age-continue', 'age'); await checkBirthdayConfirmation();
await step('age-change', 'age');
await step('day-next', 'age');
await step('age-continue', 'age'); await checkBirthdayConfirmation();
await step('back', 'account');
ok(await page.evaluate(() => window.__ml.state.account === 'free'), 'canceling an existing athlete birthday edit keeps the signed-in account');
await step('back', 'home');

console.log('My Music (free): Library opens on Shared with me, the rest crowned');
await step('library', 'library');
ok(await page.evaluate(() => { const live = (n) => [...window.__ml.kit.items].find((i) => i.key === n && i.alive && !i.removing);
  return live('music-tab-shared')?.accent === true && ['songs', 'add', 'playlists'].every((t) => live('music-tab-' + t)?.locked === true) && !live('music-tab-shared').locked; }),
  'free: Shared with me is open; Songs, Add song and My playlists are crowned');
await click('music-tab-songs'); await settle();
ok(await page.evaluate(() => window.__screen === 'library' && [...window.__ml.kit.items].some((i) => i.key === 'premium-tip' && i.alive && !i.removing)), 'free: a crowned tab shows the Premium tip');
await click('premium-close'); await settle();
await playlistPreview('music-shared-0', 'shared-1', 'shared');
await step('back', 'library');
ok(await page.evaluate(() => window.__ml.nav.params.tab === 'shared'), 'shared preview Back returns to Shared with me');
await playlistPreview('music-shared-play-0', 'shared-1', 'shared');
await step('play', 'play');
ok(await page.evaluate(() => window.__ml.state.account === 'free'), 'free athlete explicitly starts a friend playlist from preview');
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
await step('account-chip', 'account');
await step('account-subscription', 'upgrade');
await step('upgrade-vr', 'upgrade');
await step('pay-send-link', 'upgrade');
await step('mock-paid-on-phone', 'upgrade-done');
ok(await page.evaluate(() => window.__ml.state.account === 'premium'), 'tier is Premium after payment');
await step('upgrade-home', 'home');
await checkHome(true);
await checkPaidHomePreviews();
await step('strip-settings', 'settings');
await step('settings-theme', 'settings-theme');
const themeLogStart = await page.evaluate(() => window.__screenLog.length);
await click('theme-winter-holidays');
await page.waitForFunction((start) => window.__screen === 'settings-theme' && window.__screenLog.slice(start).includes('theme-swap'), themeLogStart, { timeout: 15000 }).catch(() => {});
await settle();
ok(await page.evaluate((start) => window.__screenLog.slice(start).includes('theme-swap'), themeLogStart), 'theme selection navigates through theme-swap');
ok(await screen() === 'settings-theme', 'theme swap returns to the picker');
await checkText();
await step('back', 'settings');
await step('back', 'home');
await step('account-chip', 'account');
await step('account-friends', 'friends');
await step('friends-add', 'friends');
await step('kp-2', 'friends');
await step('friends-you', 'friends');
await step('friends-activity', 'friends');
await step('friends-code', 'friends');
await step('friends-invite', 'invite');

console.log('My Music (Premium)');
await step('back', 'friends');
await step('back', 'account');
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
ok(await part('pause-up') === null && await part('pause-down') === null && (await pauseRows()).length === 1, 'single-song pause has no paging controls');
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
await playlistPreview('music-pl-1', 'mine-2', 'playlists');
const themeBefore = await page.evaluate(() => window.__ml.state.prefs.useTheme);
await checkThemeColour();
await step('theme-toggle', 'playlist');
ok(await page.evaluate(() => window.__ml.state.prefs.useTheme) === !themeBefore, 'Premium Use Theme changes the actual On/Off preference');
await checkThemeColour();
await step('theme-toggle', 'playlist');
ok(await page.evaluate(() => window.__ml.state.prefs.useTheme) === themeBefore, 'Use Theme returns to its prior preference');
await checkThemeColour();
await step('options', 'options');
ok((await part('opt-difficulty'))?.locked === false && (await part('opt-difficulty'))?.text.includes('Automatic'), 'Premium difficulty also starts Automatic');
await step('opt-difficulty', 'options');
ok((await part('opt-difficulty'))?.text.includes('Level 1'), 'Premium can select a fixed difficulty level');
for (let i = 0; i < 5; i++) await step('opt-difficulty', 'options');
ok((await part('opt-difficulty'))?.text.includes('Automatic'), 'fixed difficulty levels cycle back to Automatic');
await step('opt-difficulty', 'options');
ok((await part('opt-difficulty'))?.text.includes('Level 1'), 'select Fixed1 through Options before the workout');
await step('opt-done', 'playlist');
ok(await page.evaluate(() => window.__ml.nav.params.id === 'mine-2' && window.__ml.nav.params.from === 'library'
  && window.__ml.nav.params.fromParams?.pl === 'mine-2'), 'Options round trip preserves own playlist and My Music return destination');
await step('back', 'library');
ok(await page.evaluate(() => window.__ml.nav.params.tab === 'playlists' && window.__ml.nav.params.pl === 'mine-2'), 'own preview Back restores My playlists and its selection');
await playlistPreview('music-pl-play', 'mine-2', 'playlists');
await step('play', 'play');
await checkHudLevel(1, 0);
await songEndsBetween();
await step('between-next', 'play');
await checkHudLevel(1, 1);
await step('hud-pause', 'pause');
await step('pause-quit', 'confirm');
await step('confirm-yes', 'results');
await step('results-home', 'home');
await step('library', 'library');
await step('music-tab-playlists', 'library');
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
await playlistPreview('music-shared-play-1', 'shared-2', 'shared');
await step('play', 'play');
} // full retained journeys

if (!testModeOnly && !guestReactionOnly) {
console.log('Official / Community discovery (physical native targets)');
if (discoveryOnly) {
  await step('setup-webcam', 'setup-webcam');
  await step('allow-camera', 'setup-webcam');
  await click('mock-whole-body-in-view');
  await page.waitForFunction(() => window.__screen === 'home', null, { timeout: 20000 });
  ok(await screen() === 'home', 'focused discovery reaches Home through genuine setup/calibration');
} else {
  // The retained suite ends in a real workout. Retire it normally, never patch navigation/state.
  await step('hud-pause', 'pause');
  await step('pause-quit', 'confirm');
  await step('confirm-yes', 'results');
  await step('results-home', 'home');
  await signout();
}
// Regression for the observed generic-route Community bypass. These direct-route fixtures
// call the real canonical navigation boundary, never a screen builder or assigned handler.
const gateSourceState = await page.evaluate(() => ({ account: window.__ml.state.account,
  acceptedWarning: window.__ml.discoveryState.acceptedWarning, route: window.__ml.nav.current, params: { ...window.__ml.nav.params } }));
try {
  for (const account of ['guest', 'free']) for (const route of ['playlist', 'options', 'play', 'discovery-preview', 'playlist-reactions', 'playlist-issue']) {
    for (const spoof of [false, true]) {
      const immediate = await page.evaluate(([account, route, spoof]) => {
        const { state, discoveryState, nav, kit } = window.__ml;
        state.account = account; discoveryState.acceptedWarning = false;
        const start = window.__screenLog.length;
        nav.go(route, { id: 'discovery-community-1', ...(spoof ? { previewRoute: 'playlist', from: 'official', fromParams: { year: 2026, month: 11 } } : {}) });
        return { current: nav.current, log: window.__screenLog.slice(start), exposed: [...kit.items]
          .filter((it) => it.alive && !it.removing && (['songs', 'play', 'hud-panel', 'hud-pause', 'discovery-heart', 'discovery-issue-0', 'discovery-reaction-0'].includes(it.key) || String(it.key).startsWith('opt-')))
          .map((it) => it.key) };
      }, [account, route, spoof]);
      ok(immediate.current === 'community' && immediate.log.length > 0 && immediate.log.every((s) => s === 'community') && immediate.exposed.length === 0,
        `${account} direct ${route}${spoof ? ' with previewRoute/origin spoof' : ''} is gated before any Community song/options/reaction/gameplay build: ${JSON.stringify(immediate)}`);
      await settle();
      ok(await screen() === 'community' && await part('songs') === null && await part('hud-panel') === null && await part('play') === null
        && await page.evaluate(() => !window.__ml.discoveryState.acceptedWarning), `${account} direct ${route}${spoof ? ' spoof' : ''} remains gated after settling; no Community songs, Play or warning acceptance`);
    }
  }
  const premiumGate = await page.evaluate(() => {
    const { state, discoveryState, nav, kit } = window.__ml;
    state.account = 'premium'; discoveryState.acceptedWarning = false;
    const start = window.__screenLog.length;
    nav.go('playlist', { id: 'discovery-community-1', previewRoute: 'playlist', from: 'official', fromParams: { year: 2026, month: 11 } });
    return { route: nav.current, next: nav.params.next, id: nav.params.nextParams?.id,
      log: window.__screenLog.slice(start), exposed: [...kit.items].some((it) => it.alive && !it.removing && ['songs', 'play', 'hud-panel'].includes(it.key)) };
  });
  ok(premiumGate.route === 'community-warning' && premiumGate.next === 'discovery-preview' && premiumGate.id === 'discovery-community-1'
    && premiumGate.log.every((s) => s === 'community-warning') && !premiumGate.exposed,
    'Premium unaccepted generic playlist is warned before rendering and its continuation is canonical discovery-preview');
  await settle();
  await step('discovery-warning-continue', 'discovery-preview');
  ok(await page.evaluate(() => window.__ml.discoveryState.acceptedWarning && window.__ml.nav.params.id === 'discovery-community-1')
    && Boolean(await part('songs') && await part('play')), 'genuine warning Continue accepts once and opens the requested Community discovery preview');
} finally {
  await page.evaluate((saved) => {
    window.__ml.state.account = saved.account;
    window.__ml.discoveryState.acceptedWarning = saved.acceptedWarning;
    window.__ml.nav.go(saved.route, saved.params);
    window.__ml.state.chrome.rebuild();
  }, gateSourceState);
  await settle();
}
ok(await page.evaluate((saved) => window.__ml.state.account === saved.account && window.__ml.discoveryState.acceptedWarning === saved.acceptedWarning
  && window.__ml.nav.current === saved.route && JSON.stringify(window.__ml.nav.params) === JSON.stringify(saved.params), gateSourceState),
  'direct-route regression restores source account, warning state and navigation before the existing discovery journeys');
const params = () => page.evaluate(() => ({ ...window.__ml.nav.params }));
const savedIds = () => page.evaluate(() => [...window.__ml.discoveryState.saved].sort());
const reaction = () => page.evaluate(() => {
  const key = `${window.__ml.state.handle}:${window.__ml.nav.params.id}`;
  return { key, value: window.__ml.feedbackState.reactions[key] ?? null,
    highlighted: [...window.__ml.kit.items].filter((i) => i.alive && !i.removing && /^discovery-reaction-\d+$/.test(i.key ?? '') && i.accent).length };
});
async function lockedCommunity(tier) {
  await click('discovery-community'); await settle();
  ok(Boolean(await part('premium-tip')) && !['community-warning', 'community-create', 'discovery-preview'].includes(await screen()), `${tier} Community entry uses native Premium feedback, not browse/create/preview`);
  ok(await page.evaluate(() => !window.__ml.discoveryState.acceptedWarning), `${tier} cannot accept the Community warning`);
  await click('premium-close'); await settle();
}
await lockedCommunity('guest');
await step('discovery-official', 'official');
ok((await part('discovery-year'))?.text.join(' ').includes('2026'), 'Official opens its rendered 2026 year header');
for (let m = 1; m <= 12; m++) ok(Boolean(await part('discovery-month-' + m)), `Official calendar has month ${m}`);
await step('discovery-year-prev', 'official');
ok((await params()).year === 2025, 'Previous changes the selected calendar year');
await step('discovery-year-next', 'official');
await step('discovery-month-1', 'official');
await step('discovery-row-0', 'discovery-preview');
ok((await params()).id === 'discovery-official-2026-01', 'calendar month opens the matching real playlist, not a fallback');
ok(Boolean(await part('play') && await part('theme-toggle')), 'discovery preview reuses explicit Play and Use Theme');
await step('back', 'official');
ok((await params()).month === 0 && (await params()).year === 2026, 'preview Back preserves calendar month/year');
await step('discovery-month-12', 'official');
const officialSaved = await savedIds();
await step('discovery-favourite-0', 'official');
ok(JSON.stringify(await savedIds()) !== JSON.stringify(officialSaved), 'Official Favourite updates the shared saved Set');
await step('discovery-favourite-0', 'official');
ok(JSON.stringify(await savedIds()) === JSON.stringify(officialSaved), 'Official Favourite toggles back without a duplicate bookmark');
await step('discovery-official-favourites', 'official');
ok(Boolean(await part('discovery-row-0')), 'Official favourites contains the seeded saved playlist');
await step('discovery-official-replay', 'official');
await step('discovery-row-0', 'discovery-preview');
ok(await page.evaluate(() => window.__ml.discoveryState.replay.has(window.__ml.nav.params.id)), 'Replay opens a playlist in the actual replay Set');
await step('back', 'official');
await step('discovery-official-month', 'official');
await step('discovery-search', 'discovery-search');
// Search actual catalogue artist and song text using the existing world keyboard.
const searchTerms = await page.evaluate(() => {
  const p = window.__ml.discoveryPlaylists.find((p) => p.id === 'discovery-official-2026-12');
  return [p.songs[0].artist, p.songs[0].title].map((s) => s.toLowerCase().match(/[a-z]+/)[0]);
});
for (const [i, term] of searchTerms.entries()) {
  if (i) await step('discovery-search', 'discovery-search');
  await step('discovery-search-clear', 'discovery-search');
  for (const key of term) await click('key-' + key);
  await step('discovery-search-submit', 'official');
  ok((await params()).q === term && Boolean(await part('discovery-row-0')), `${i ? 'song' : 'artist'} keyboard search returns actual matching catalogue rows`);
  ok((await part('discovery-row-0'))?.text.join(' ').toLowerCase().includes(term), 'search result renders matching song/artist text');
}
await step('discovery-reset', 'official');
await step('discovery-back', 'home');
await guestSignin(); await returningSignin('hosted', 'account'); await step('back', 'home');
await lockedCommunity('free athlete');
await step('account-chip', 'account');
await step('account-subscription', 'upgrade');
await step('upgrade-vr', 'upgrade'); await step('pay-send-link', 'upgrade');
await step('mock-paid-on-phone', 'upgrade-done'); await step('upgrade-home', 'home');
await step('discovery-community', 'community-warning');
ok((await part('discovery-warning'))?.text.join(' ').includes('unmoderated'), 'first Premium entry clearly warns about unmoderated content');
await step('discovery-warning-continue', 'community');
ok(await page.evaluate(() => window.__ml.discoveryState.acceptedWarning), 'Continue records first-use warning acceptance');
await step('discovery-back', 'home'); await step('discovery-community', 'community');
ok(await screen() === 'community', 'subsequent Community entry does not repeat the accepted warning');
for (const tab of ['new', 'saved', 'trending']) {
  await step('discovery-community-' + tab, 'community');
  ok((await params()).tab === tab, `Community selects ${tab}`);
}
await step('discovery-page-more', 'community');
ok((await params()).page === 1, 'Community More pages the real list');
await step('discovery-page-up', 'community');
await step('discovery-genre', 'community');
ok((await params()).genre === 'Pop', 'Community genre filter selects Pop');
await step('discovery-intensity', 'community');
ok((await params()).intensity === 'Steady', 'Community intensity filter selects Steady');
await step('discovery-reset', 'community');
await step('discovery-creator-0', 'community-creator');
const creator = (await params()).creator;
await step('discovery-row-0', 'discovery-preview');
ok(await page.evaluate((who) => window.__ml.discoveryPlaylists.find((p) => p.id === window.__ml.nav.params.id)?.creator === who, creator), 'creator page opens that creator’s real playlist');
await step('back', 'community');
ok((await params()).creator === creator, 'preview Back preserves the creator origin');
await step('discovery-back', 'community');
await step('discovery-row-0', 'discovery-preview');
const previewId = (await params()).id;
const beforeSave = await savedIds();
await step('discovery-save-bookmark', 'discovery-preview');
ok(JSON.stringify(await savedIds()) !== JSON.stringify(beforeSave), 'bookmark changes the shared saved Set');
await step('discovery-save-star', 'discovery-preview');
ok(JSON.stringify(await savedIds()) === JSON.stringify(beforeSave), 'star comparison toggles the same saved Set back, not a second favourite');
const beforeTheme = await page.evaluate(() => window.__ml.state.prefs.useTheme);
await step('theme-toggle', 'discovery-preview'); await checkThemeColour();
ok(await page.evaluate(() => window.__ml.state.prefs.useTheme) === !beforeTheme, 'discovery Use Theme changes its real preference');
await step('theme-toggle', 'discovery-preview');
await step('discovery-heart', 'discovery-preview');
ok((await reaction()).value === '❤️', 'heart stores one positive reaction for this handle + playlist');
await step('discovery-heart', 'discovery-preview');
ok((await reaction()).value === null, 'second heart click removes that reaction');
await step('discovery-emojis', 'playlist-reactions');
ok(Boolean(await part('discovery-reaction-popup') && await part('theme-toggle') && await part('discovery-heart'))
  && (await part('play'))?.disabled === true, 'six emojis are a real popup over the preserved preview with underlying Play disabled');
for (const [i, emoji] of ['❤️', '🔥', '👏', '🙌', '✨', '💪'].entries()) {
  ok(Boolean(await part('discovery-reaction-' + i)), `positive popup exposes real choice ${i}`);
  await step('discovery-reaction-' + i, 'playlist-reactions');
  const r = await reaction();
  ok(r.value === emoji && r.highlighted === 1, `emoji ${i} replaces the same account/playlist reaction and highlights exactly one real choice`);
}
await step('discovery-reaction-5', 'playlist-reactions');
ok((await reaction()).value === null, 'reselecting the active popup emoji removes it');
// Only handle switching is a fixture; edits/redraws use physical native controls.
const firstHandle = await page.evaluate(() => window.__ml.state.handle);
const secondHandle = 'qa_second#2468';
const switchMockHandle = (handle) => page.evaluate((handle) => { window.__ml.state.handle = handle; }, handle);
const accountReaction = (handle) => page.evaluate(([handle, id]) => window.__ml.feedbackState.reactions[`${handle}:${id}`] ?? null, [handle, previewId]);
async function drawnReactionCount(index) {
  const texts = (await part('discovery-reaction-' + index))?.text ?? [];
  const number = texts.filter((s) => /^\d+$/.test(s)).at(-1);
  return number === undefined ? NaN : Number(number);
}
const baseHeartCount = await drawnReactionCount(0), baseFireCount = await drawnReactionCount(1);
ok(Number.isFinite(baseHeartCount) && Number.isFinite(baseFireCount), 'two-handle regression reads numeric counts drawn on the real popup');
await step('discovery-reaction-0', 'playlist-reactions');
ok(await drawnReactionCount(0) === baseHeartCount + 1 && await accountReaction(firstHandle) === '❤️', 'first mock handle adds one rendered heart');
await switchMockHandle(secondHandle);
await step('discovery-reactions-close', 'discovery-preview');
ok((await reaction()).value === null && (await part('discovery-heart'))?.label === `♥ ${baseHeartCount + 1}`, 'second handle sees the first contribution but has no inherited selection');
await step('discovery-heart', 'discovery-preview');
ok((await part('discovery-heart'))?.label === `♥ ${baseHeartCount + 2}` && await accountReaction(firstHandle) === '❤️'
  && await accountReaction(secondHandle) === '❤️', 'two genuine heart clicks from different mock handles accumulate in the rendered count');
await step('discovery-emojis', 'playlist-reactions');
ok(await drawnReactionCount(0) === baseHeartCount + 2, 'popup also renders both handles’ accumulated hearts');
await step('discovery-reaction-1', 'playlist-reactions');
ok(await drawnReactionCount(0) === baseHeartCount + 1 && await drawnReactionCount(1) === baseFireCount + 1
  && await accountReaction(firstHandle) === '❤️' && await accountReaction(secondHandle) === '🔥', 'editing second handle replaces only its heart: first heart remains and fire count increases');
await switchMockHandle(firstHandle);
await step('discovery-reactions-close', 'discovery-preview');
ok((await reaction()).value === '❤️', 'returning first handle retains its own chosen heart');
await step('discovery-heart', 'discovery-preview');
ok((await part('discovery-heart'))?.label === `♥ ${baseHeartCount}` && await accountReaction(firstHandle) === null
  && await accountReaction(secondHandle) === '🔥', 'removing first handle’s heart leaves the second handle’s fire untouched');
await step('discovery-emojis', 'playlist-reactions');
ok(await drawnReactionCount(0) === baseHeartCount && await drawnReactionCount(1) === baseFireCount + 1,
  'popup aggregate counts retain the other handle’s reaction after first-handle removal');
// Remove the second synthetic contribution natively and restore the original identity.
await switchMockHandle(secondHandle);
await step('discovery-reactions-close', 'discovery-preview');
await step('discovery-emojis', 'playlist-reactions');
await step('discovery-reaction-1', 'playlist-reactions');
ok(await drawnReactionCount(0) === baseHeartCount && await drawnReactionCount(1) === baseFireCount
  && await accountReaction(firstHandle) === null && await accountReaction(secondHandle) === null, 'native cleanup restores both aggregate counts and independent empty selections');
await switchMockHandle(firstHandle);
await step('discovery-reactions-close', 'discovery-preview');
ok((await params()).id === previewId, 'closing reactions preserves the current preview');
const rankingPreviewParams = await params();
await step('mock-ranking-alternatives', 'discovery-alternatives');
for (const [i, label] of ['Recent activity', 'Most hearts this week', 'Completed workouts'].entries()) {
  await step('discovery-ranking-' + i, 'discovery-alternatives');
  ok(await page.evaluate(([index, label]) => {
    const choices = [...window.__ml.kit.items].filter((it) => it.alive && !it.removing && /^discovery-ranking-\d+$/.test(it.key ?? ''));
    return window.__ml.feedbackState.ranking === label && choices.length === 3
      && choices.filter((it) => it.accent).length === 1
      && choices.find((it) => it.key === 'discovery-ranking-' + index)?.accent === true;
  }, [i, label]) && (await part('discovery-ranking-' + i))?.text.includes(label), `ranking choice ${i} stores ${label} and visibly highlights only its real control`);
}
await step('back', 'discovery-preview');
ok(JSON.stringify(await params()) === JSON.stringify(rankingPreviewParams), 'ranking alternatives explicit Back preserves the full current playlist preview origin');

async function formShot(formPage, name) {
  mkdirSync(shotsOut, { recursive: true });
  ok(await formPage.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), `${name} has no horizontal document overflow`);
  await formPage.screenshot({ path: join(shotsOut, `discovery-form-${name}.png`), fullPage: true });
}
async function issueForm(index, guest = false) {
  const originParams = await params(), opens = await page.evaluate(() => window.__mlOpenedIssues.length);
  const newPage = context.waitForEvent('page', { timeout: 10000 }).catch(() => null);
  await click('discovery-issue-' + index);
  const formPage = await newPage;
  ok(Boolean(formPage), `Issue ${index} opens a genuine new browser tab`);
  if (!formPage) return;
  const submissions = [];
  let formLoaded = false;
  formPage.on('pageerror', (e) => errors.push(`form: ${e.message}`));
  formPage.on('console', (m) => { if (m.type() === 'error') errors.push(`form: ${m.text()}`); });
  // A regression must never deliver a real report while running this mock suite.
  await formPage.route('**/*', (route) => {
    const request = route.request();
    if (!['GET', 'HEAD'].includes(request.method()) || new URL(request.url()).origin !== new URL(url).origin
      || ['fetch', 'xhr'].includes(request.resourceType()) || (formLoaded && request.isNavigationRequest())) {
      submissions.push(request.url()); return route.abort();
    }
    return route.continue();
  });
  try {
    await formPage.waitForLoadState('load');
    await formPage.locator('#email').waitFor();
    formLoaded = true;
    const target = new URL(formPage.url()), category = ['offensive/profanity', 'broken map/song', 'copyright', 'other'][index];
    ok(target.pathname.endsWith(index === 2 ? '/copyright.html' : '/report.html') && target.searchParams.get('category') === category, `Issue ${index} opens its matching separate website route/category`);
    ok([...target.searchParams.keys()].every((k) => ['playlist', 'song', 'category'].includes(k)) && target.searchParams.get('playlist') === originParams.id,
      'report URL contains only current playlist/song/category, no contact data');
    const expectedSongs = await page.evaluate((id) => window.__ml.discoveryPlaylists.find((p) => p.id === id).songs.map((s) => String(s.id)), originParams.id);
    ok(JSON.stringify(target.searchParams.getAll('song')) === JSON.stringify(expectedSongs), 'report URL retains exactly the current playlist song IDs');
    const opened = await page.evaluate((n) => window.__mlOpenedIssues[n], opens);
    ok(opened?.target === '_blank' && opened?.features?.split(',').includes('noopener') && await formPage.evaluate(() => window.opener === null), 'real window.open uses _blank + noopener and tab has no opener');
    ok(await screen() === 'playlist-issue' && JSON.stringify(await params()) === JSON.stringify(originParams), 'opening website form preserves the issue popup and current preview parameters');
    ok(await formPage.locator('#email').inputValue() === (guest ? '' : 'review@example.test')
      && await formPage.locator('#handle').inputValue() === (guest ? '' : await page.evaluate(() => window.__ml.state.handle)), guest ? 'guest form has editable empty contact fields' : 'signed-in form prefills contact from same-origin mock session, not URL');
    if (index !== 2) ok(await formPage.locator('#category').inputValue() === category, 'ordinary native select shows requested category');
    if (index === 0 || index === 2) await formShot(formPage, `${guest ? 'guest' : 'prefilled'}-${index === 2 ? 'copyright' : 'report'}`);
    const submit = formPage.getByRole('button', { name: index === 2 ? 'Simulate copyright report' : 'Simulate report', exact: true });
    await submit.click();
    ok(await formPage.locator('#confirmation').isHidden(), 'native required fields reject empty submission without confirmation');
    await formPage.locator('#email').fill('not-an-email');
    await formPage.locator('#handle').fill(guest ? 'guest_qa#1234' : 'edited_qa#1234');
    await formPage.locator('#details').fill('Synthetic design QA only. No report should leave this browser.');
    await submit.click();
    ok(await formPage.locator('#confirmation').isHidden() && await formPage.locator('#email').evaluate((e) => e.validity.typeMismatch), 'native email validity blocks invalid contact');
    await formPage.locator('#email').fill('guest-qa@example.test');
    if (index === 2) {
      const songs = formPage.locator('#songs input[type="checkbox"]');
      ok(await songs.count() === expectedSongs.length, 'copyright lists every playlist song as a genuine native checkbox');
      await formPage.locator('#rights-holder').check();
      await submit.click();
      ok(await formPage.locator('#confirmation').isHidden() && await songs.first().evaluate((e) => !e.checkValidity()), 'copyright rejects zero songs even when rights declaration is checked');
      await songs.first().check();
      await formPage.locator('#rights-holder').uncheck(); await submit.click();
      ok(await formPage.locator('#confirmation').isHidden(), 'copyright also requires the rights-holder declaration');
      await formPage.locator('#rights-holder').check();
    }
    await submit.click();
    ok(await formPage.locator('#confirmation').isVisible() && /Simulation complete/.test(await formPage.locator('#confirmation').innerText())
      && /No .* (sent|saved)/.test(await formPage.locator('#confirmation').innerText()), 'valid native form submission clearly confirms simulation only');
    ok(submissions.length === 0, 'mock submission makes no non-GET network request');
    if (index === 0 || index === 2) {
      await formPage.setViewportSize({ width: 390, height: 844 });
      await formShot(formPage, `${guest ? 'guest' : 'prefilled'}-${index === 2 ? 'copyright' : 'report'}-mobile-confirmation`);
    }
  } finally { await formPage.close(); }
}
await step('discovery-issue', 'playlist-issue');
for (let i = 0; i < 4; i++) await issueForm(i);
await step('back', 'discovery-preview');
ok((await params()).id === previewId, 'Issue Back returns to the same preview');
await step('back', 'community');
await step('discovery-community-saved', 'community');
const savedBeforeRemove = await savedIds();
await step('discovery-save-0', 'community');
ok((await savedIds()).length === savedBeforeRemove.length - 1, 'Saved tab removes a playlist immediately from the common saved Set');
await step('discovery-create', 'community-create');
ok((await part('discovery-publish'))?.disabled === true, 'mock publish starts disabled with no name/songs');
await step('discovery-draft-name', 'discovery-name');
for (const key of 'qarun') await click('key-' + key);
await step('discovery-name-done', 'community-create');
await step('discovery-draft-song-0', 'community-create');
ok((await part('discovery-publish'))?.disabled === true, 'one song is insufficient for mock creation');
await step('discovery-draft-song-1', 'community-create');
ok((await part('discovery-publish'))?.disabled === false, 'named draft with two ready songs enables immediate mock publishing');
await step('discovery-publish', 'discovery-preview');
const publishedId = (await params()).id;
ok(await page.evaluate((id) => {
  const p = window.__ml.discoveryPlaylists.find((p) => p.id === id);
  return p?.mockPublished === true && p.name === 'qarun' && p.songs.length >= 2 && window.__ml.discoveryState.published.includes(id);
}, publishedId), 'Publish now immediately creates the named mock playlist with selected songs, no review queue');
await step('play', 'play');
ok(await page.evaluate((id) => window.__ml.discoveryState.replay.has(id), publishedId), 'explicit discovery Play records this playlist in the common Replay Set');
await step('hud-pause', 'pause'); await step('pause-quit', 'confirm');
await step('confirm-yes', 'results'); await step('results-home', 'home');
await step('discovery-community', 'community'); await step('discovery-community-new', 'community');
await step('discovery-row-0', 'discovery-preview');
ok((await params()).id === publishedId, 'newly published playlist is immediately first in New');
await step('back', 'community'); await step('discovery-back', 'home'); await signout();
await step('discovery-official', 'official'); await step('discovery-row-0', 'discovery-preview');
await checkGuestReactions();
await step('discovery-issue', 'playlist-issue');
await issueForm(0, true); await issueForm(2, true);
await step('back', 'discovery-preview');
// Invalid links are a website boundary too: no canvas/state mutation or service submission.
const badLinkPage = await context.newPage();
try {
  const bad = new URL('report.html', url); bad.search = '?playlist=qa&category=copyright';
  await badLinkPage.goto(bad.href);
  ok(await badLinkPage.locator('#link-error').isVisible() && await badLinkPage.locator('#issue-form').isHidden(), 'wrong category/form route shows a clear error instead of accepting a report');
  await formShot(badLinkPage, 'invalid-route');
  bad.search = '?playlist=qa&category=other&email=forbidden@example.test';
  await badLinkPage.goto(bad.href);
  ok(await badLinkPage.locator('#link-error').isVisible() && await badLinkPage.locator('#issue-form').isHidden(), 'contact-in-URL link is rejected, not silently prefilled');
} finally { await badLinkPage.close(); }
} // additive discovery journeys

} finally {
  try { await context.close(); }
  finally { await browser.close(); server?.close(); }
}
const uniq = [...new Set(errors)];
if (uniq.length) { console.log('PAGE ERRORS\n' + uniq.join('\n')); fail += uniq.length; }
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
