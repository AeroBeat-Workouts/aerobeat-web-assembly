// Derrick Dec 8 10:53 (binding): a list's Up/Down chevrons are a centred pair BENEATH the list, never at its sides or in
// a header, and they show only when the list overflows. This probe covers the lists fixed in fix-a: Account/Friends
// shared scroll lists (screens-account.js groupList), the multiplayer/U13 scroll list (screens-multiplayer.js
// scrollList), Country, the next-release pages (next-kit.js page Up/Down) and Create's song lists. Shared by
// tools/e2e.mjs and the standalone runner below.
//   standalone: node design/menu-layouts/tools/list-arrows.mjs [--shot DIR]   (via spark-run.sh; BROWSER_WS honoured)

/** Cases: a state setup (in-page JS), the pair's key prefix, a regex for the list's item keys, and whether the
 * content overflows there (overflow: the pair must show beneath; fits: no pair). */
export const LIST_CASES = [
  { name: 'friends activity (Account groupList)', setup: `Object.assign(window.__ml.state, { account: 'free', input: 'webcam', calibrated: true }); window.__ml.nav.go('friends', { sec: 'activity' });`,
    pair: 'activity-list', rows: '^(activity-(summary|\\d+)|react-\\d+-\\d+)$', overflow: true },
  { name: 'parent dashboard permissions (kit ParentDashboard Features; phones via the Features tab)', setup: `window.__ml.resetU13(); Object.assign(window.__ml.u13State, { consent: 'approved', email: 'parent@example.com' }); Object.assign(window.__ml.u13State.parent, window.__ml.SAMPLE_GRANTS); window.__ml.becomeParent(); window.__ml.homeV2State.panel = 'settings'; window.__ml.nav.go('u13-parent-dashboard', {}); window.__ml.select('u13-dash-tab-perms');`,
    pair: 'u13-perms', rows: '^u13-perm-[a-z]+$', overflow: true },
  { name: 'Country, all countries', setup: `Object.assign(window.__ml.state, { account: 'free', input: 'webcam', calibrated: true, age: 'adult', birthday: { y: 1994, m: 4, d: 1 }, country: null }); window.__ml.nav.go('country', { ageParams: { m: 4, d: 1, y: 1994 }, next: 'account' });`,
    pair: 'country', rows: '^country-row-\\d+$', overflow: true },
  { name: 'Country, "uk" (2 matches fit)', setup: `Object.assign(window.__ml.state, { account: 'free', input: 'webcam', calibrated: true, age: 'adult', birthday: { y: 1994, m: 4, d: 1 }, country: null }); window.__ml.nav.go('country', { ageParams: { m: 4, d: 1, y: 1994 }, next: 'account', query: 'uk', code: 'GB' });`,
    pair: 'country', rows: '^country-row-\\d+$', overflow: false },
  { name: 'Workout options (next-kit pages)', setup: `Object.assign(window.__ml.state, { account: 'free', input: 'webcam', calibrated: true }); window.__ml.homeV2State.panel = 'settings'; window.__ml.nav.go('next-options', { from: 'home-v2', fromParams: { panel: 'settings' } });`,
    pair: 'next-options-page', rows: '^next-options-(?!tab-|page$|page-up$|page-down$)', overflow: 'paged' },
  { name: 'Create: Harbour Mornings editor (11 songs)', setup: `Object.assign(window.__ml.state, { account: 'premium', input: 'webcam', calibrated: true }); window.__ml.resetCreateV2(); Object.assign(window.__ml.createV2State, { tab: 'playlists', selected: 'mine-1' }); window.__ml.createV2State.narrowTab.playlists = 'edit'; window.__ml.nav.go('home-v2-create', { panel: 'create' });`,
    pair: 'create-songs', rows: '^create-song-(\\d+|up-\\d+|down-\\d+|remove-\\d+)$', overflow: true },
  { name: 'Create: Stretch & Breathe editor (5 songs; fit depends on the panel)', setup: `Object.assign(window.__ml.state, { account: 'premium', input: 'webcam', calibrated: true }); window.__ml.resetCreateV2(); Object.assign(window.__ml.createV2State, { tab: 'playlists', selected: 'mine-5' }); window.__ml.createV2State.narrowTab.playlists = 'edit'; window.__ml.nav.go('home-v2-create', { panel: 'create' });`,
    pair: 'create-songs', rows: '^create-song-(\\d+|up-\\d+|down-\\d+|remove-\\d+)$', overflow: 'auto',
    total: 'window.__ml.createV2State.playlists.find(p => p.id === window.__ml.createV2State.selected).songs.length', count: '^create-song-\\d+$' },
  { name: 'Create: New playlist catalog (48 songs)', setup: `Object.assign(window.__ml.state, { account: 'premium', input: 'webcam', calibrated: true }); window.__ml.resetCreateV2(); Object.assign(window.__ml.createV2State, { tab: 'new' }); window.__ml.createV2State.narrowTab.new = 'songs'; window.__ml.nav.go('home-v2-create', { panel: 'create' });`,
    pair: 'create-songs', rows: '^create-(result|add)-\\[', overflow: true },
];

/** In-page: where `${pair}-up/down` sit relative to the visible items matching `rows`. */
export function pairGeometry([pair, rows, total, count]) {
  const re = new RegExp(rows), live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing);
  // 'auto' cases: overflow when fewer item rows show than the list holds (the fit depends on the live panel size).
  const auto = total ? { total: (0, eval)(total), shown: live.filter(i => !i.hidden && new RegExp(count).test(i.key ?? '')).length } : null;
  const items = live.filter(i => !i.hidden && re.test(i.key ?? ''));
  const [up, down] = ['up', 'down'].map(d => live.find(i => i.key === `${pair}-${d}`));
  const shown = a => Boolean(a) && !a.hidden;
  const box = a => a && { x: Math.round(a.x), y: Math.round(a.y), w: Math.round(a.w), h: Math.round(a.h) };
  if (!items.length) return { items: 0, auto, up: box(up), down: box(down), upShown: shown(up), downShown: shown(down) };
  const left = Math.min(...items.map(i => i.x - i.w / 2)), right = Math.max(...items.map(i => i.x + i.w / 2));
  // A row partly under a clipping scroll viewport (kit scroll lists) ends visually at that viewport's bottom edge.
  const bottom = Math.max(...items.map(i => Math.min(i.y + i.h / 2, ...(i.scrollViewports ?? []).map(v => v.y + v.h))));
  return { items: items.length, auto, list: { cx: Math.round((left + right) / 2), left: Math.round(left), right: Math.round(right), bottom: Math.round(bottom) },
    up: box(up), down: box(down), upShown: shown(up), downShown: shown(down),
    pages: window.__ml.nav.params?.nkPage !== undefined || live.some(i => i.key === `${pair}-up`) };
}
/** Pass rule: overflow → both shown on one row, up left of down, their midpoint on the list's centre x (±1 px) and
 * their tops at or below the list's bottom; fits → neither shown. 'paged' (next-kit): whichever the page reports. */
export function pairOk(g, overflow) {
  if (overflow === 'auto') overflow = g.auto.shown < g.auto.total;
  const showing = g.upShown && g.downShown;
  if (overflow === false) return !g.upShown && !g.downShown;
  if (overflow === 'paged' && !g.upShown && !g.downShown) return true;   // a page whose rows fit shows no pair
  return showing && g.items > 0 && Math.abs(g.up.y - g.down.y) < 0.5 && g.up.x < g.down.x
    && Math.abs((g.up.x + g.down.x) / 2 - g.list.cx) <= 1 && g.up.y - g.up.h / 2 >= g.list.bottom - 0.5;
}
/** Runs every case on `page` at its current viewport; returns [{ name, ok, g }]. */
export async function checkListArrows(page, { shot } = {}) {
  const out = [];
  for (const c of LIST_CASES) {
    await page.evaluate(js => { window.__ml.kit.hideTip?.(); (0, eval)(js); }, c.setup);
    await page.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(500);
    const g = await page.evaluate(pairGeometry, [c.pair, c.rows, c.total ?? null, c.count ?? null]);
    out.push({ name: c.name, ok: pairOk(g, c.overflow), overflow: c.overflow, g });
    if (shot) await shot(c);
  }
  return out;
}

// ---- Standalone runner ----------------------------------------------------------------------------
if (import.meta.url === `file://${process.argv[1]}`) {
  const { mkdirSync } = await import('node:fs');
  const { serve, pw, GPU_ARGS } = await import('../../components/serve.mjs');
  const shotDir = process.argv.includes('--shot') ? process.argv[process.argv.indexOf('--shot') + 1] : null;
  if (shotDir) mkdirSync(shotDir, { recursive: true });
  const { server, url: base } = await serve(), url = base.replace('/components/', '/menu-layouts/') + '?review=home-v2&screen=home-v2&e2e=1';
  const browser = process.env.BROWSER_WS ? await pw.chromium.connect(process.env.BROWSER_WS) : await pw.chromium.launch({ args: GPU_ARGS });
  let failed = 0;
  try {
    for (const vp of [{ width: 1600, height: 1000 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
      const page = await (await browser.newContext({ viewport: vp })).newPage();
      page.on('pageerror', e => { failed++; console.log(`  FAIL page error: ${e.message}`); });
      await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
      const tag = `${vp.width}x${vp.height}`;
      const rows = await checkListArrows(page, { shot: shotDir && (c => page.screenshot({ path: `${shotDir}/${tag}-${c.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png` })) });
      for (const r of rows) { if (!r.ok) failed++; console.log(`  ${r.ok ? 'ok  ' : 'FAIL'} ${tag} ${r.name}: ${JSON.stringify(r.g)}`); }
      await page.context().close();
    }
  } finally { await browser.close().catch(() => {}); server.close(); }
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
}
