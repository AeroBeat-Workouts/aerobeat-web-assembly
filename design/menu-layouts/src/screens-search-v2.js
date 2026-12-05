// Home v2 Search: Filters (left), Results (centre), Details (right). Review-local
// fake catalogue only; no search, bookmark or playlist service is called.
import { FONT, T, rr, glyph, coverRect, wrapLines } from './kit.js';
import { state, cover, PLAYLISTS } from './data.js';
import { homeV2Chevron } from './screens-home-v2.js';
import { hoverTip, scrollFadeMask, panelSwitcher, NARROW } from './v2-common.js';
import { keyboard } from './screens-account.js';
import { palette, fillPanel } from './palette.js';

const TOP = 198, BOTTOM = 848; // Shared Home v2 panel band (650 tall, centred at y523).
const uploaderIcon = new Image();
uploaderIcon.src = new URL('./art/beatsaver.png', import.meta.url).href;

// ---- Fake catalogue ---------------------------------------------------------------------------
/** Approved length buckets (Derrick 15:36). Swap only this array to change the Time tab.
 * Minutes: min inclusive, max exclusive. No Mode/Difficulty filters: content is generated. */
export const SEARCH_TIME_BUCKETS = [
  { label: 'Under 5 min', min: 0, max: 5 },
  { label: '5–15 min', min: 5, max: 15 },
  { label: '15–30 min', min: 15, max: 30 },
  { label: '30–45 min', min: 30, max: 45 },
  { label: '45+ min', min: 45, max: Infinity },
];
export const SEARCH_GENRES = ['Pop', 'Electronic', 'Hip-Hop', 'Rock', 'Latin', 'Dance', 'Indie'];
export const SEARCH_TAGS = [
  ...['High energy', 'Low impact', 'Seated friendly', 'Warm-up', 'Cool-down', 'Holiday'].map(label => ({ label, source: 'aerobeat' })),
  ...['Ranked', 'Curated', 'Speed', 'Tech', 'Fitness', 'Dance'].map(label => ({ label, source: 'beatsaver' })),
];
const SOURCES = [['all', 'All'], ['aerobeat', 'AeroBeat'], ['beatsaver', 'BeatSaver']];
const TABS = [['genre', 'Genre'], ['artist', 'Artist'], ['creator', 'Creator'], ['tag', 'Tag'], ['time', 'Time'], ['search', 'Search']];
const FIELD_TABS = new Set(['artist', 'creator', 'search']);
const POOL = [...new Map(Object.values(PLAYLISTS).flatMap(p => p.songs).map(s => [s.title, s])).values()];
const ABOUT = 'Every song is mapped for Flow and Boxing, with a gentle warm-up at the start and an easy cool-down to finish.';
function entry(n, name, creator, source, genre, tags, plays, count, about) {
  const songs = Array.from({ length: count }, (_, i) => ({ ...POOL[(i * 5 + n) % POOL.length] }));
  const totalSec = songs.reduce((a, s) => a + s.sec, 0);
  return { id: `search-${n}`, name, owner: creator, creator, source, genre, tags, plays, cover: n % 8 + 1, songs, totalSec,
    total: `${Math.max(1, Math.round(totalSec / 60))} min`, description: `${about} ${ABOUT}`,
    theme: 'frutiger-aqua', themeName: 'Frutiger Aqua', themeNote: about, community: `By ${creator}`, last: null, best: null };
}
export const SEARCH_CATALOG = [
  entry(1, 'Harbour Sprint', 'AeroBeat', 'aerobeat', 'Pop', ['High energy'], 98200, 6, 'Bright pop hooks drive short punching blocks that build toward a fast final chorus.'),
  entry(2, 'Glass Garden Flow', 'mira_moves', 'aerobeat', 'Electronic', ['Low impact', 'Cool-down'], 87400, 11, 'Long, rolling arcs over shimmering synths for a steady, flowing session.'),
  entry(3, 'Quick Warm-up', 'AeroBeat', 'aerobeat', 'Pop', ['Warm-up', 'Low impact'], 76100, 1, 'One easy song to loosen shoulders and wake up your arms before a longer workout.'),
  entry(4, 'Neon Fern Rush', 'kitebeat', 'beatsaver', 'Electronic', ['Speed', 'Fitness'], 71800, 7, 'Quick patterns and bright drops that keep your heart rate up from the first beat.'),
  entry(5, 'Coral Steps', 'tidecoach', 'aerobeat', 'Latin', ['Seated friendly'], 66300, 4, 'Warm Latin rhythms with wide reaches that work just as well from a chair.'),
  entry(6, 'Paper Comet', 'glassmapper', 'beatsaver', 'Rock', ['Tech', 'Curated'], 60950, 12, 'Crunchy guitar riffs with crossing patterns that reward clean, precise swings.'),
  entry(7, 'Lantern Bay Groove', 'nova_fit', 'aerobeat', 'Dance', ['Holiday', 'High energy'], 54200, 8, 'A friendly dance mix with simple, repeating patterns that are easy to learn.'),
  entry(8, 'Open Water Ride', 'AeroBeat', 'aerobeat', 'Indie', ['Low impact', 'Cool-down'], 48700, 15, 'Mellow indie tracks for a long, comfortable session at an even pace.'),
  entry(9, 'Little Thunder', 'kitebeat', 'beatsaver', 'Hip-Hop', ['Ranked', 'Fitness'], 43100, 3, 'Heavy beats and punchy accents in three short, intense songs.'),
  entry(10, 'Orbit Lane', 'glassmapper', 'beatsaver', 'Dance', ['Dance', 'Curated'], 39800, 18, 'A long dance marathon that rolls from bouncy grooves into big, sweeping finales.'),
  entry(11, 'Salt Air Boxing', 'tidecoach', 'aerobeat', 'Hip-Hop', ['High energy', 'Warm-up'], 35600, 5, 'Jabs, hooks and uppercuts timed to laid-back hip-hop grooves.'),
  entry(12, 'Silver Tide', 'beatsmith', 'beatsaver', 'Pop', ['Ranked', 'Speed'], 30400, 2, 'Two upbeat pop songs with quick streams for a short, sharp burst.'),
  entry(13, 'Kite Season', 'mira_moves', 'aerobeat', 'Indie', ['Seated friendly', 'Holiday'], 27100, 9, 'Soft indie songs and roomy patterns for a relaxed, seated-friendly workout.'),
  entry(14, 'Northern Glow Marathon', 'beatsmith', 'beatsaver', 'Rock', ['Fitness', 'Tech'], 21900, 20, 'A big rock set that keeps climbing, built for athletes who want a real challenge.'),
];
const SEARCH_ARTISTS = [...new Set(SEARCH_CATALOG.flatMap(p => p.songs.map(s => s.artist)))].sort();
const SEARCH_CREATORS = [...new Set(SEARCH_CATALOG.map(p => p.creator))].sort();

/** Review-local Search state. Filters combine; results are always most popular first. */
export const searchV2State = {
  source: 'all', tab: 'genre', genre: null, artist: null, creator: null, tag: null, time: null,
  query: { artist: '', creator: '', search: '' },
  selected: null, saved: new Set(), filterOffset: 0, resultsOffset: 0, songsOffset: 0,
  popup: false, typing: false, narrowTab: 'results',
};
export function searchV2Results(s = searchV2State) {
  const q = s.query.search.trim().toLowerCase(), bucket = s.time == null ? null : SEARCH_TIME_BUCKETS[s.time];
  return SEARCH_CATALOG.filter(p => (s.source === 'all' || p.source === s.source)
    && (!s.genre || p.genre === s.genre) && (!s.tag || p.tags.includes(s.tag))
    && (!bucket || (p.totalSec / 60 >= bucket.min && p.totalSec / 60 < bucket.max))
    && (!s.artist || p.songs.some(x => x.artist === s.artist)) && (!s.creator || p.creator === s.creator)
    && (!q || p.name.toLowerCase().includes(q) || p.songs.some(x => x.title.toLowerCase().includes(q))))
    .sort((a, b) => b.plays - a.plays);
}
/** Rows for the current left-panel tab; key null means "any". */
export function searchV2FilterItems(s = searchV2State) {
  if (s.tab === 'genre') return [{ key: null, label: 'All genres' }, ...SEARCH_GENRES.map(g => ({ key: g, label: g }))];
  if (s.tab === 'tag') return [{ key: null, label: 'Any tag' }, ...SEARCH_TAGS.filter(t => s.source === 'all' || t.source === s.source)
    .map(t => ({ key: t.label, label: t.label, sub: t.source === 'beatsaver' ? 'BeatSaver' : 'AeroBeat' }))];
  if (s.tab === 'time') return [{ key: null, label: 'Any length' }, ...SEARCH_TIME_BUCKETS.map((b, i) => ({ key: i, label: b.label }))];
  if (s.tab === 'artist' || s.tab === 'creator') {
    const q = s.query[s.tab].trim().toLowerCase();
    return [{ key: null, label: s.tab === 'artist' ? 'Any artist' : 'Any creator' },
      ...(s.tab === 'artist' ? SEARCH_ARTISTS : SEARCH_CREATORS).filter(n => !q || n.toLowerCase().includes(q)).map(n => ({ key: n, label: n }))];
  }
  return [];
}
const POOL_ROWS = Math.max(SEARCH_GENRES.length, SEARCH_TAGS.length, SEARCH_TIME_BUCKETS.length, SEARCH_ARTISTS.length, SEARCH_CREATORS.length) + 1;
const MAX_SONGS = Math.max(...SEARCH_CATALOG.map(p => p.songs.length));

let results = [];
function recompute() {
  results = searchV2Results();
  searchV2State.selected = (results.find(p => p.id === searchV2State.selected) ?? results[0])?.id ?? null;
}
const selected = () => SEARCH_CATALOG.find(p => p.id === searchV2State.selected) ?? null;

// ---- Drawing helpers ------------------------------------------------------------------------
const text = (g, s, x, y, opt = {}) => T(g, s, x, y, { color: palette.text, ...opt });
function fit(g, s, max, size, weight = 700) {
  g.save(); g.font = `${weight} ${size}px ${FONT}`;
  let t = String(s);
  if (g.measureText(t).width > max) {
    while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1);
    t = t.trimEnd() + '…';
  }
  g.restore(); return t;
}
const divider = (g, y, W) => { g.fillStyle = palette.divider; g.fillRect(24, y, W - 48, 1.5); };
function panel(kit, name, x, w, draw) {
  return kit.add({ kind: 'panel', name, x, y: (TOP + BOTTOM) / 2, w, h: BOTTOM - TOP, depth: 1.8,
    draw: (g, W, H, it) => { fillPanel(g, W, H); draw?.(g, W, H, it); } });
}
const plate = (kit, name, x, y, w, h, draw, onSelect, extra = {}) =>
  kit.add({ kind: 'plate', noMat: true, name, x, y, w, h, depth: 1.7, draw, onSelect, ...extra });
function tabIcon(g, kind, cx, cy, ink) {
  g.save(); g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'genre') {
    g.beginPath(); g.ellipse(cx - 4, cy + 7, 5.5, 4.2, -0.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(cx + 1, cy + 6); g.lineTo(cx + 1, cy - 10); g.quadraticCurveTo(cx + 3, cy - 4, cx + 9, cy - 3); g.stroke();
  } else if (kind === 'artist') glyph(g, 'mic', cx, cy, 11, ink);
  else if (kind === 'creator') glyph(g, 'account', cx, cy + 1, 12, ink);
  else if (kind === 'tag') {
    g.beginPath(); g.moveTo(cx - 10, cy - 8); g.lineTo(cx + 3, cy - 8); g.lineTo(cx + 11, cy); g.lineTo(cx + 3, cy + 8); g.lineTo(cx - 10, cy + 8); g.closePath(); g.stroke();
    g.beginPath(); g.arc(cx - 4, cy, 2, 0, Math.PI * 2); g.fill();
  } else if (kind === 'time') {
    g.beginPath(); g.arc(cx, cy, 10, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(cx, cy - 6); g.lineTo(cx, cy); g.lineTo(cx + 5, cy + 2); g.stroke();
  } else glyph(g, 'search', cx, cy, 11, ink);
  g.restore();
}

// ---- Clipped scrolling (same 300ms tween, real crop and full-visibility targets as Home) -------
const motions = new Set(), movers = new Set();
let tickerMenu = null;
function ensureTicker(menu) {
  if (tickerMenu === menu) return;
  tickerMenu = menu;
  menu.app.on('update', () => {
    const now = performance.now();
    for (const m of motions) { if (!m.owner.alive) motions.delete(m); else m.tick(now); }
    // Keep moving planes on their clip coordinates (no hover lift outside the mask).
    for (const it of movers) { if (!it.alive) movers.delete(it); else if (it.show >= 0.99) it.root.setPosition(it.base); }
  });
}
function setDisabled(menu, it, disabled) {
  const changed = it.disabled !== disabled;
  it.disabled = disabled;
  const target = menu.hands.targets.find(t => t.name === it.id);
  if (target) target.disabled = disabled;
  if (disabled && it.target) { it.target.hover = false; it.target.arm = 0; }
  return changed;
}
/** viewport is read live, so a list can move its window when the tab changes. */
function mover(menu, it, viewport) {
  const draw = it.draw, origin = { x: it.x, y: it.y, base: it.base.clone() };
  const c = menu.context, dx = c.worldAt(it.x + 1, it.y, it.depth).sub(it.base), dy = c.worldAt(it.x, it.y + 1, it.depth).sub(it.base);
  let lastCrop = null;
  it.draw = (g, W, H, item) => {
    const left = item.x - W / 2, top = item.y - H / 2, v = viewport;
    const local = { x: v.x - left, y: v.y - top, w: v.w, h: v.h };
    g.save(); g.beginPath(); g.rect(local.x, local.y, local.w, local.h); g.clip(); draw?.(g, W, H, item);
    scrollFadeMask(g, W, H, local, { axis: 'y', start: top < v.y - 0.01, end: top + H > v.y + v.h + 0.01 });
    g.restore();
  };
  movers.add(it);
  return (x, y, busy = false, absent = false) => {
    it.x = x; it.y = y;
    const ox = x - origin.x, oy = y - origin.y, v = viewport;
    it.base.set(origin.base.x + dx.x * ox + dy.x * oy, origin.base.y + dx.y * ox + dy.y * oy, origin.base.z + dx.z * ox + dy.z * oy);
    const left = x - it.w / 2, top = y - it.h / 2;
    it.hidden = absent || !(left < v.x + v.w && left + it.w > v.x && top < v.y + v.h && top + it.h > v.y);
    const full = left >= v.x - 0.01 && left + it.w <= v.x + v.w + 0.01 && top >= v.y - 0.01 && top + it.h <= v.y + v.h + 0.01;
    setDisabled(menu, it, busy || !full || it.hidden);
    // Inactive partial rows must not dim the artwork; baseFade keeps an intentional grey (e.g. VR-only rows).
    it.fade = (it.disabled ? 1 / 0.45 : 1) * (it.baseFade ?? 1);
    const crop = full ? 'full' : [Math.max(0, v.x - left), Math.max(0, v.y - top), Math.min(it.w, v.x + v.w - left), Math.min(it.h, v.y + v.h - top)].join(',');
    if (!it.hidden && crop !== lastCrop) it.redraw();
    lastCrop = it.hidden ? null : crop;
    it.root.enabled = !it.hidden && it.show > 0.001;
    if (it.show >= 0.99) it.root.setPosition(it.base);
  };
}
function motion(menu, owner, limit, commit, apply) {
  const m = { owner, value: 0, target: 0, from: 0, start: 0, busy: false, arrows: [], limit,
    paint() {
      apply(m.value, m.busy);
      const lim = m.limit();
      m.arrows.forEach((it, i) => { if (setDisabled(menu, it, m.busy || (i === 0 ? m.target <= 0 : m.target >= lim))) it.redraw(); });
    },
    reset(v) { m.value = m.target = m.from = Math.max(0, Math.min(m.limit(), v)); m.busy = false; commit(m.target); m.paint(); },
    move(delta) {
      if (m.busy) return;
      const next = Math.max(0, Math.min(m.limit(), m.target + delta));
      if (next === m.target) return;
      m.from = m.value; m.target = next; m.start = performance.now(); m.busy = true; commit(next); m.paint();
    },
    tick(now) {
      if (!m.busy) return;
      const p = Math.min(1, Math.max(0, (now - m.start) / 300));
      m.value = m.from + (m.target - m.from) * p * p * (3 - 2 * p);
      if (p === 1) m.busy = false;
      m.paint();
    } };
  motions.add(m); return m;
}

// ---- Text entry: hidden DOM input (flat) or the shared world keyboard (VR) ----------------------
let input = null, typing = null, views = {};
function domInput() {
  if (input) return input;
  input = document.createElement('input');
  Object.assign(input, { type: 'search', id: 'search-v2-input', autocomplete: 'off', spellcheck: false });
  input.setAttribute('aria-label', 'Search');
  input.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;border:0;padding:0;pointer-events:none;';
  input.addEventListener('input', () => typing?.set(input.value));
  input.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') input.blur(); });
  for (const type of ['focus', 'blur']) input.addEventListener(type, () => { if (typing?.field.alive) typing.field.redraw(); });
  document.body.appendChild(input);
  return input;
}
function setQuery(value) {
  const tab = searchV2State.tab;
  if (!FIELD_TABS.has(tab)) return;
  searchV2State.query[tab] = value.slice(0, 32);
  views.field?.redraw();
  views.filters?.update(true);
  if (tab === 'search') filtersChanged();
}
function stopTyping() {
  if (input && document.activeElement === input) input.blur();
  typing = null;
  if (views.keyboard) { for (const k of views.keyboard) views.kit.remove(k); views.keyboard = null; }
  if (searchV2State.typing) { searchV2State.typing = false; views.results?.update(false); }
}
function startTyping(ctx, field) {
  const { kit, menu } = ctx;
  if (menu.xr.active) {
    if (views.keyboard) return;
    // The existing world-space keyboard temporarily replaces the result rows.
    searchV2State.typing = true; views.results?.update(false);
    const keys = keyboard(kit, { x: 800, y: 420, onKey: k => {
      const q = searchV2State.query[searchV2State.tab] ?? '';
      setQuery(k === 'back' ? q.slice(0, -1) : q + (k === '_' ? ' ' : k));
    } });
    keys.push(kit.add({ kind: 'pill', name: 'search-keyboard-done', x: 800, y: 680, w: 220, h: 58, label: 'Done', size: 21, depth: 1.7, onSelect: () => stopTyping() }));
    views.keyboard = keys; kit.reveal(keys, { delay: 0 });
    return;
  }
  typing = { field, set: v => { if (!field.alive || field.removing) { stopTyping(); return; } setQuery(v); } };
  const el = domInput();
  el.value = searchV2State.query[searchV2State.tab] ?? '';
  el.focus({ preventScroll: true });
  field.redraw();
}
function filtersChanged() {
  recompute();
  views.results?.update(true);
  views.detail?.update();
}

// ---- Left: Filters ----------------------------------------------------------------------------
// Width 360 beside Results; 600 alone on narrow phones (same 24px coloured-inner padding).
function filters(ctx, x, width = 360) {
  const { kit, menu } = ctx, inner = width - 48, left = x - inner / 2, out = [];
  const segW = inner / SOURCES.length, tabPitch = (inner - 48) / (TABS.length - 1);
  const owner = panel(kit, 'search-filters', x, width, (g, W) => {
    rr(g, 24, 24, W - 48, 40, 20); g.fillStyle = palette.rowFill; g.fill();
    divider(g, 140, W); divider(g, 566, W);
  });
  out.push(owner);
  const segments = SOURCES.map(([key, label], i) => plate(kit, `search-source-${key}`, x + (i - (SOURCES.length - 1) / 2) * segW, 242, segW, 40, (g, W, H) => {
    const on = searchV2State.source === key;
    if (on) { rr(g, 3, 3, W - 6, H - 6, 17); g.fillStyle = palette.text; g.fill(); }
    text(g, label, W / 2, H / 2 + 5, { size: 15, align: 'center', color: on ? palette.panelFill : palette.text, max: W - 12 });
  }, () => {
    searchV2State.source = key;
    if (searchV2State.tag && !SEARCH_TAGS.some(t => t.label === searchV2State.tag && (key === 'all' || t.source === key))) searchV2State.tag = null;
    segments.forEach(s => s.redraw()); views.filters.update(false); filtersChanged();
  }, { depth: 1.69 }));
  out.push(...segments);
  const tabs = TABS.map(([key, label], i) => {
    const tab = plate(kit, `search-tab-${key}`, left + 24 + i * tabPitch, 302, 48, 48, (g, W, H) => {
      const on = searchV2State.tab === key;
      if (on) { rr(g, 1, 1, W - 2, H - 2, 14); g.fillStyle = palette.selectedFill; g.fill(); }
      tabIcon(g, key, W / 2, H / 2, on ? palette.highlight : palette.text);
    }, () => setTab(key), { depth: 1.69 });
    hoverTip(kit, tab, label, { width: 160, height: 52 });
    return tab;
  });
  out.push(...tabs);
  const title = plate(kit, 'search-filter-title', x, 360, inner, 28, (g) =>
    text(g, TABS.find(t => t[0] === searchV2State.tab)[1].toUpperCase(), 0, 20, { size: 15, color: palette.mutedText, max: inner }));
  const placeholder = { artist: 'Search artists', creator: 'Search creators', search: 'Playlists or songs' };
  const field = plate(kit, 'search-field', x, 410, inner, 56, (g, W, H, it) => {
    const focused = (input && document.activeElement === input && typing?.field === it) || (searchV2State.typing && FIELD_TABS.has(searchV2State.tab));
    rr(g, 1, 1, W - 2, H - 2, 16); g.fillStyle = palette.rowFill; g.fill();
    g.strokeStyle = focused ? palette.highlight : palette.mutedText; g.lineWidth = 2; g.stroke();
    glyph(g, 'search', 28, H / 2, 9, palette.mutedText);
    const q = searchV2State.query[searchV2State.tab] ?? '';
    const shown = q ? fit(g, q, W - 76, 18) : placeholder[searchV2State.tab] ?? '';
    const w = text(g, shown, 48, H / 2 + 6, { size: 18, weight: q ? 700 : 400, color: q ? palette.text : palette.mutedText, max: W - 72 });
    if (focused) { g.fillStyle = palette.highlight; g.fillRect(48 + (q ? w : 0) + 2, H / 2 - 11, 2, 22); }
  }, () => startTyping(ctx, field), { depth: 1.69, hidden: !FIELD_TABS.has(searchV2State.tab) });
  setDisabled(menu, field, field.hidden);
  const hint = plate(kit, 'search-hint', x, 482, inner, 40, (g) =>
    text(g, 'Matches playlist and song names.', 0, 24, { size: 15, weight: 400, color: palette.mutedText, max: inner }), undefined, { hidden: searchV2State.tab !== 'search' });
  views.field = field;
  out.push(title, field, hint);

  const viewport = { x: left, y: 382, w: inner, h: 374 };
  let items = searchV2FilterItems();
  const visible = () => FIELD_TABS.has(searchV2State.tab) ? 4 : 5;
  const rows = [], places = [];
  const list = motion(menu, owner, () => Math.max(0, items.length - visible()), n => { searchV2State.filterOffset = n; },
    (value, busy) => places.forEach((place, i) => place(x, viewport.y + 34 + (i - value) * 76, busy, i >= items.length)));
  for (let i = 0; i < POOL_ROWS; i++) {
    const row = plate(kit, `search-radio-${i}`, x, viewport.y + 34 + i * 76, inner, 68, (g, W, H) => {
      const item = items[i]; if (!item) return;
      const key = searchV2State.tab === 'search' ? undefined : searchV2State[searchV2State.tab];
      const on = item.key === key, ink = on ? palette.text : palette.disabled;
      rr(g, 1, 1, W - 2, H - 2, 16); g.strokeStyle = ink; g.lineWidth = 2; g.stroke();
      g.beginPath(); g.arc(34, H / 2, 9, 0, Math.PI * 2); g.stroke();
      if (on) { g.beginPath(); g.arc(34, H / 2, 4.5, 0, Math.PI * 2); g.fillStyle = palette.text; g.fill(); }
      const subW = item.sub ? 76 : 0;
      text(g, fit(g, item.label, W - 78 - subW, 17), 54, H / 2 + 6, { size: 17, max: W - 78 - subW });
      if (item.sub) text(g, item.sub, W - 24, H / 2 + 5, { size: 13, weight: 400, color: palette.mutedText, align: 'right', max: subW - 6 });
    }, () => {
      const item = items[i]; if (!item || searchV2State.tab === 'search') return;
      searchV2State[searchV2State.tab] = item.key;
      rows.forEach((r, k) => { if (k < items.length) r.redraw(); });
      filtersChanged();
    });
    rows.push(row); places.push(mover(menu, row, viewport));
  }
  out.push(...rows);
  list.arrows = [homeV2Chevron(ctx, 'search-filter-up', x - 36, 794, 'up', false, () => list.move(-1)),
    homeV2Chevron(ctx, 'search-filter-down', x + 36, 794, 'down', false, () => list.move(1))];
  out.push(...list.arrows);
  views.filters = { update(reset) {
    const field = FIELD_TABS.has(searchV2State.tab);
    viewport.y = field ? 452 : 382; viewport.h = field ? 304 : 374;
    items = searchV2FilterItems();
    list.reset(reset ? 0 : searchV2State.filterOffset);
    rows.forEach((r, k) => { if (k < items.length && !r.hidden) r.redraw(); });
  } };
  function setTab(key) {
    if (searchV2State.tab === key) return;
    stopTyping();
    searchV2State.tab = key;
    tabs.forEach(t => t.redraw()); title.redraw();
    field.hidden = !FIELD_TABS.has(key); setDisabled(menu, field, field.hidden); field.redraw();
    hint.hidden = key !== 'search';
    views.filters.update(true);
  }
  views.filters.update(false);
  return out;
}

// ---- Centre: Results ----------------------------------------------------------------------------
function resultsPanel(ctx, x, width, narrow) {
  const { kit, menu, nav } = ctx, inner = width - 48, out = [];
  const owner = panel(kit, 'search-results', x, width, (g, W) => divider(g, 574, W));
  const header = plate(kit, 'search-results-header', x, 238, inner, 32, (g, W) => {
    text(g, 'Results', 0, 24, { size: 24, max: W * 0.4 });
    const n = results.length;
    text(g, `${n} workout${n === 1 ? '' : 's'} · Most popular first`, W, 23, { size: 15, weight: 400, color: palette.mutedText, align: 'right', max: W * 0.58 });
  });
  const empty = plate(kit, 'search-results-empty', x, 470, inner, 110, (g, W) => {
    text(g, 'No workouts found', W / 2, 44, { size: 22, align: 'center', max: W });
    text(g, 'Try a different filter or search.', W / 2, 80, { size: 16, weight: 400, color: palette.mutedText, align: 'center', max: W });
  }, undefined, { hidden: results.length > 0 });
  out.push(owner, header, empty);
  const viewport = { x: x - inner / 2, y: 270, w: inner, h: 494 };
  const rows = [], places = [];
  // Five 88px rows fit the viewport exactly; overflow scrolls by one row.
  const list = motion(menu, owner, () => Math.max(0, results.length - 5), n => { searchV2State.resultsOffset = n; },
    (value, busy) => places.forEach((place, i) => place(x, viewport.y + 47 + (i - value) * 100, busy, searchV2State.typing || i >= results.length)));
  for (let i = 0; i < SEARCH_CATALOG.length; i++) {
    const row = plate(kit, `search-result-${i}`, x, viewport.y + 47 + i * 100, inner, 88, (g, W, H) => {
      const p = results[i]; if (!p) return;
      rr(g, 0, 0, W, H, 14); g.fillStyle = palette.rowFill; g.fill();
      coverRect(g, cover(p.cover), 0, 0, H, H, 14); // Full-bleed art, distinct from text padding.
      if (p.id === searchV2State.selected) { rr(g, 1, 1, W - 2, H - 2, 14); g.strokeStyle = palette.text; g.lineWidth = 2; g.stroke(); }
      const textW = W - H - 24 - 24 - 104, q = searchV2State.query.search.trim().toLowerCase();
      const song = q && !p.name.toLowerCase().includes(q) ? p.songs.find(s => s.title.toLowerCase().includes(q)) : null;
      text(g, fit(g, p.name, textW, 20), H + 24, 40, { size: 20, max: textW });
      const sub = song ? `Includes ${song.title}` : `${p.creator} · ${p.genre} · ${p.songs.length} song${p.songs.length === 1 ? '' : 's'}`;
      text(g, fit(g, sub, textW, 15, 400), H + 24, 64, { size: 15, weight: 400, color: palette.mutedText, max: textW });
      text(g, p.total, W - 24, 40, { size: 17, align: 'right', max: 96 });
      const label = p.source === 'beatsaver' ? 'BeatSaver' : 'AeroBeat';
      const lw = text(g, label, W - 24, 64, { size: 13, weight: 400, color: palette.mutedText, align: 'right', max: 80 });
      if (p.source === 'beatsaver' && uploaderIcon.complete && uploaderIcon.naturalWidth) g.drawImage(uploaderIcon, W - 24 - lw - 22, 50, 16, 16);
    }, () => {
      const p = results[i]; if (!p) return;
      searchV2State.selected = p.id;
      if (narrow) { searchV2State.narrowTab = 'detail'; nav.refresh(); return; }
      rows.forEach((r, k) => { if (k < results.length && !r.hidden) r.redraw(); });
      views.detail?.update();
    });
    rows.push(row); places.push(mover(menu, row, viewport));
  }
  out.push(...rows);
  list.arrows = [homeV2Chevron(ctx, 'search-results-up', x - 36, 802, 'up', false, () => list.move(-1)),
    homeV2Chevron(ctx, 'search-results-down', x + 36, 802, 'down', false, () => list.move(1))];
  out.push(...list.arrows);
  views.results = { update(reset) {
    header.redraw();
    empty.hidden = results.length > 0 || searchV2State.typing;
    list.reset(reset ? 0 : searchV2State.resultsOffset);
    rows.forEach((r, k) => { if (k < results.length && !r.hidden) r.redraw(); });
  } };
  uploaderIcon.addEventListener('load', () => { if (owner.alive) rows.forEach(r => { if (!r.hidden) r.redraw(); }); }, { once: true });
  views.results.update(false);
  return out;
}

// ---- Right: Details -----------------------------------------------------------------------------
// Width 360 beside Results; 600 alone on narrow phones (same 24px coloured-inner padding).
function detail(ctx, x, width = 360) {
  const { kit, menu, nav } = ctx, inner = width - 48, left = x - inner / 2, out = [];
  const owner = panel(kit, 'search-detail', x, width, (g, W, H) => {
    const p = selected();
    if (!p) { text(g, 'Choose a workout', W / 2, H / 2, { size: 20, color: palette.mutedText, align: 'center', max: W - 48 }); return; }
    text(g, fit(g, p.name, W - 48 - 52, 26), 24, 48, { size: 26, max: W - 48 - 52 });
    coverRect(g, cover(p.cover), W / 2 - 70, 72, 140, 140, 16);
    text(g, `${p.total} · ${p.songs.length} song${p.songs.length === 1 ? '' : 's'}`, W / 2, 306, { size: 14, weight: 400, color: palette.mutedText, align: 'center', max: W - 48 });
    divider(g, 566, W);
  });
  const bookmark = plate(kit, 'search-bookmark', x + inner / 2 - 22, 244, 44, 44, (g, W, H) => {
    const p = selected(), saved = Boolean(p && searchV2State.saved.has(p.id)), cx = W / 2, cy = H / 2;
    g.beginPath(); g.moveTo(cx - 8, cy - 11); g.lineTo(cx + 8, cy - 11); g.lineTo(cx + 8, cy + 11); g.lineTo(cx, cy + 5); g.lineTo(cx - 8, cy + 11); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = 2.2; g.strokeStyle = saved ? palette.highlight : palette.text; g.stroke();
    if (saved) { g.fillStyle = palette.highlight; g.fill(); }
  }, () => {
    const p = selected(); if (!p) return;
    if (state.account === 'guest') { nav.go('signin', { from: 'home-v2', fromParams: { panel: 'search' } }); return; }
    if (searchV2State.saved.has(p.id)) searchV2State.saved.delete(p.id); else searchV2State.saved.add(p.id);
    bookmark.redraw();
  }, { depth: 1.69 });
  hoverTip(kit, bookmark, () => selected() && searchV2State.saved.has(selected().id) ? 'Remove bookmark' : 'Bookmark', { width: 200, height: 52 });
  const workout = plate(kit, 'search-workout', x, 454, inner, 56, (g, W, H) => {
    rr(g, 0, 0, W, H, H / 2); g.fillStyle = palette.cta; g.fill();
    T(g, 'Select', W / 2, H / 2 + 8, { size: 23, color: palette.ctaText, align: 'center', max: W - 40 });
  // Select always opens the Playlist preview first; only the preview's Workout starts gameplay.
  }, () => { const p = selected(); if (!p) return; nav.go('home-v2-preview', { id: p.id, from: 'home-v2', fromParams: { panel: 'search' } }); }, { depth: 1.69 });
  const desc = plate(kit, 'search-desc-more', x, 542, inner, 48, (g, W) => {
    const p = selected(); if (!p) return;
    const lines = wrapLines(g, p.description, W, { size: 15, weight: 400 });
    const second = lines.length > 2 ? fit(g, lines.slice(1).join(' ') + '…', W, 15, 400) : lines[1];
    text(g, lines[0] ?? '', 0, 16, { size: 15, weight: 400, max: W });
    if (second) text(g, second, 0, 38, { size: 15, weight: 400, color: palette.mutedText, max: W });
  }, () => openPopup(ctx), { depth: 1.69 });
  hoverTip(kit, desc, 'Read more', { width: 180, height: 52 });
  out.push(owner, bookmark, workout, desc);
  const viewport = { x: left, y: 592, w: inner, h: 164 };
  const rows = [], places = [];
  const songs = () => selected()?.songs ?? [];
  const list = motion(menu, owner, () => Math.max(0, songs().length - 3), n => { searchV2State.songsOffset = n; },
    (value, busy) => places.forEach((place, i) => place(x, viewport.y + 24 + (i - value) * 58, busy, i >= songs().length)));
  for (let i = 0; i < MAX_SONGS; i++) {
    const row = plate(kit, `search-song-${i}`, x, viewport.y + 24 + i * 58, inner, 48, (g, W) => {
      const s = songs()[i]; if (!s) return;
      text(g, fit(g, s.title, W - 64, 17), 0, 18, { size: 17, max: W - 64 });
      text(g, fit(g, s.artist, W - 64, 13, 400), 0, 38, { size: 13, weight: 400, color: palette.mutedText, max: W - 64 });
      text(g, s.length, W, 18, { size: 15, weight: 400, align: 'right', max: 56 });
    });
    hoverTip(kit, row, () => { const s = songs()[i]; return s ? `${s.title} · ${s.artist}` : ''; }, { width: 320, height: 56 });
    rows.push(row); places.push(mover(menu, row, viewport));
  }
  out.push(...rows);
  list.arrows = [homeV2Chevron(ctx, 'search-songs-up', x - 36, 794, 'up', false, () => list.move(-1)),
    homeV2Chevron(ctx, 'search-songs-down', x + 36, 794, 'down', false, () => list.move(1))];
  out.push(...list.arrows);
  let shownId;
  views.detail = { update() {
    const p = selected(), changed = p?.id !== shownId; shownId = p?.id;
    owner.redraw();
    for (const it of [bookmark, workout, desc]) { it.hidden = !p; setDisabled(menu, it, !p); it.redraw(); }
    list.reset(changed ? 0 : searchV2State.songsOffset);
    rows.forEach((r, k) => { if (k < songs().length && !r.hidden) r.redraw(); });
  } };
  shownId = selected()?.id;
  views.detail.update();
  return out;
}

// ---- Full description popup (in-world, like discovery-reaction-popup) ------------------------------
function openPopup(ctx) {
  const { kit, menu } = ctx, p = selected();
  if (!p || searchV2State.popup) return;
  stopTyping();
  searchV2State.popup = true;
  const pop = kit.add({ kind: 'panel', name: 'search-popup', x: 800, y: 523, w: 600, h: 420, depth: 1.35,
    draw: (g, W, H) => {
      fillPanel(g, W, H);
      text(g, fit(g, p.name, W - 64, 26), 32, 56, { size: 26, max: W - 64 });
      wrapLines(g, p.description, W - 64, { size: 18, weight: 400 }).slice(0, 8)
        .forEach((line, i) => text(g, line, 32, 100 + i * 28, { size: 18, weight: 400, max: W - 64 }));
    } });
  const close = plate(kit, 'search-popup-close', 800, 683, 200, 52, (g, W, H) =>
    text(g, 'Close', W / 2, H / 2 + 7, { size: 20, color: palette.highlight, align: 'center', max: W - 24 }), () => closePopup(), { depth: 1.3 });
  // Underlying controls stay inactive while the popup is open; Close restores them.
  const muted = menu.hands.targets.filter(t => !t.disabled && t.name !== close.id && t.name !== pop.id);
  for (const t of muted) t.disabled = true;
  views.popup = { parts: [pop, close], muted };
  kit.reveal([pop, close], { delay: 0, stagger: 0 });
  function closePopup() {
    if (!views.popup) return;
    for (const t of views.popup.muted) if (menu.hands.targets.includes(t)) t.disabled = false;
    kit.remove(pop); kit.remove(close);
    views.popup = null; searchV2State.popup = false;
  }
}

/** Clipped scrolling shared with the Playlist preview (same tween, crop and fade). */
export const searchV2Scroll = { mover, motion, ensureTicker };

/** Search body for Home v2. The shell supplies the shared top/bottom bars. */
export function buildSearchV2(ctx, narrow = false) {
  const { kit, nav, menu } = ctx;
  // Previous parts are already cleared by the shell: drop their views before blurring.
  views = { kit }; typing = null; searchV2State.popup = false; searchV2State.typing = false;
  if (input && document.activeElement === input) input.blur();
  motions.clear(); movers.clear(); ensureTicker(menu);
  recompute();
  const out = [];
  if (narrow) {
    // Common mobile panel switcher (v2-common): search-tabs-bg + search-tab-filters|results|detail.
    // Only the selected panel is built, 600 wide at the centre position.
    if (!['filters', 'results', 'detail'].includes(searchV2State.narrowTab)) searchV2State.narrowTab = 'results';
    out.push(...panelSwitcher(ctx, { id: 'search', selected: searchV2State.narrowTab,
      tabs: [{ key: 'filters', label: 'Filters' }, { key: 'results', label: 'Results' }, { key: 'detail', label: 'Playlist' }],
      onSelect: tab => { searchV2State.narrowTab = tab; nav.refresh(); } }));
    const tab = searchV2State.narrowTab, { x, width } = NARROW;
    out.push(...(tab === 'filters' ? filters(ctx, x, width) : tab === 'detail' ? detail(ctx, x, width) : resultsPanel(ctx, x, width, true)));
  } else out.push(...filters(ctx, 220), ...resultsPanel(ctx, 800, 760, false), ...detail(ctx, 1380));
  return out;
}
