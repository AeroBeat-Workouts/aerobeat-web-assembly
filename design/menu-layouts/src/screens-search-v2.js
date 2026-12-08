// Home v2 Search: Filters (left), Results (centre), Details (right). Review-local
// fake catalogue only; no search, bookmark or playlist service is called.
import { FONT, T, rr, glyph, coverRect, wrapLines, palette, fillPanel, hoverTip, panelSwitcher, NARROW, text, part,
  INNER, homeV2Chevron, disableTarget as setDisabled, movingPart, scrollMotion, attachScrollTicker, strokeWidth } from '@aerobeat/web-ui/menu-kit';
import { twoLineBaselines } from './v2-panels.js';
import { TEXT_MIN, BODY, H2, H3, TARGET_MIN, TARGET_GAP, CENTRE, onTokens, SWITCHED } from './tokens.js';
import { state, cover, PLAYLISTS } from './data.js';

// The shared Home v2 panel band: the live centre between the bars (kit.layout.centre).
let TOP = 198, BOTTOM = 848;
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
function fit(g, s, max, size, weight = 700) {
  g.save(); g.font = `${weight} ${size}px ${FONT}`;
  let t = String(s);
  if (g.measureText(t).width > max) {
    while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1);
    t = t.trimEnd() + '…';
  }
  g.restore(); return t;
}
/** Word-wrap s into at most n lines of width max; a cut last line ends on a whole word plus '…'. */
export function clampLines(g, s, max, size, n, weight = 400) {
  const lines = wrapLines(g, s, max, { size, weight });
  if (lines.length <= n) return lines;
  const out = lines.slice(0, n);
  g.save(); g.font = `${weight} ${size}px ${FONT}`;
  let last = out[n - 1].split(' ');
  while (last.length > 1 && g.measureText(last.join(' ') + '…').width > max) last.pop();
  out[n - 1] = last.join(' ').replace(/[\s,.;:·–-]+$/, '') + '…';
  g.restore(); return out;
}
let measureCtx = null;
function measure(s, size, weight = 700) {
  measureCtx ??= document.createElement('canvas').getContext('2d');
  measureCtx.font = `${weight} ${size}px ${FONT}`; return measureCtx.measureText(String(s)).width;
}
// Legibility grid (design px): 75 targets, 25 between them, 24 coloured-inner padding.
const PAD = INNER;
let GAP, HIT, PITCH, ROW0;
onTokens(() => { TOP = SWITCHED.top; BOTTOM = SWITCHED.bottom; GAP = TARGET_GAP; HIT = TARGET_MIN; PITCH = HIT + GAP; ROW0 = TOP + PAD; });
const panel = (kit, name, x, w, draw) => part(kit, name, x, (TOP + BOTTOM) / 2, w, BOTTOM - TOP, draw);
const plate = (kit, name, x, y, w, h, draw, onSelect, extra = {}) =>
  part(kit, name, x, y, w, h, draw, onSelect, { kind: 'plate', noMat: true, depth: 1.7, ...extra });
function tabIcon(g, kind, cx, cy, ink) {
  g.save(); g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = strokeWidth(2.4); g.lineCap = 'round'; g.lineJoin = 'round';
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

// ---- Clipped scrolling: the shared kit tween/crop/fade; this module owns the registries ----------
// Search, Playlist preview and Theme share these host-owned Sets and one ticker per runtime.
const motions = new Set(), movers = new Set();
/** True while any Search/Preview/Theme/Avatar list tween runs (e2e waits on it before the next click). */
export const searchScrollBusy = () => [...motions].some(m => m.busy);
let tickerMenu = null;
function ensureTicker(menu) {
  if (tickerMenu === menu) return;
  tickerMenu = menu; attachScrollTicker(menu, motions, movers);
}
/** viewport is read live, so a list can move its window when the tab changes. */
// it.scrollViewports: the live clip windows, for the e2e scroll probes.
const mover = (menu, it, viewport) => trackMover(it, movingPart({ menu }, it, viewport, movers), viewport);
// For the e2e layout-rule probes (tools/e2e.mjs checkLayoutRules): it.scrollViewports are the live clip windows;
// it.scrollList is the id of the list motion that first placed it (its chevrons carry the same id);
// it.scrollAbsent marks a pooled row with no item right now (not merely scrolled out of view).
let painting = null, listIds = 0;
export function trackMover(it, place, viewport) {
  it.scrollViewports = Array.isArray(viewport) ? viewport : [viewport];
  return (x, y, busy = false, absent = false) => { it.scrollAbsent = absent; it.scrollList ??= painting?.listId; place(x, y, busy, absent); };
}
// The kit's scrollMotion caps tween advance per frame (menu-kit 8f009ad), so a first-scroll
// GPU hitch pauses the slide instead of skipping it.
function motion(menu, owner, limit, commit, apply) {
  return fitArrows(menu, scrollMotion(menu, 0, limit, commit, apply, motions, owner));
}
/** Derrick Dec 7 18:46 rule 5: a list whose items all fit shows no chevrons at all. Wraps the motion's paint
 * (run by every reset/move/tick), so a list whose content changes (filters, tabs) shows/hides them live. */
export function fitArrows(menu, m) {
  const paint = m.paint;
  m.listId = ++listIds;
  m.paint = () => {
    const outer = painting; painting = m;
    try { paint(); } finally { painting = outer; }
    const none = m.limit() <= 0;
    for (const it of m.arrows) {
      it.scrollList = m.listId;
      if (it.hidden !== none) { it.hidden = none; if (!none) it.redraw(); }
      if (none) setDisabled(menu, it, true);
    }
  };
  return m;
}
/** Whole rows of `pitch` (row + gap) that fit `room` design px (at least one): no artificial max height. */
export const rowsThatFit = (room, pitch, gap) => Math.max(1, Math.floor((room + gap + 0.5) / pitch));

// ---- Text entry: the kit's shared query entry (hidden DOM input flat, world keyboard in XR) ------
// ctx.textEntry is the ONE entry for this kit. `cancel` is the active request's silent cleanup.
let views = {}, cancel = null, typingField = null;
function setQuery(value) {
  const tab = searchV2State.tab;
  if (!FIELD_TABS.has(tab)) return;
  searchV2State.query[tab] = value.slice(0, 32);
  views.field?.redraw();
  views.filters?.update(true);
  if (tab === 'search') filtersChanged();
}
/** The request ended (Done/Enter/blur submit, Escape cancel, or a silent stop). */
function endTyping() {
  cancel = null;
  const field = typingField; typingField = null;
  if (field?.alive && !field.removing) field.redraw();
  if (searchV2State.typing) { searchV2State.typing = false; views.results?.update(false); }
}
function stopTyping() { cancel?.(); endTyping(); }
function startTyping(ctx, field) {
  const { menu, textEntry } = ctx;
  if (menu.xr.active && cancel) return;
  stopTyping();
  // XR: the world keyboard temporarily replaces the result rows.
  if (menu.xr.active) { searchV2State.typing = true; views.results?.update(false); }
  typingField = field;
  cancel = textEntry.requestQuery({ value: searchV2State.query[searchV2State.tab] ?? '', label: 'Search', maxLength: 32,
    onChange: value => { if (field.alive && !field.removing) setQuery(value); },
    onSubmit: endTyping, onCancel: endTyping });
  field.redraw();
}
function filtersChanged() {
  recompute();
  views.results?.update(true);
  views.detail?.update();
}

// ---- Geometry ----------------------------------------------------------------------------------
/** Wide three-panel layout across the 1600 frame (20 between panels). Narrow: one 600 panel. */
const WIDE = { filters: { x: 255, w: 470 }, results: { x: 800, w: 580 }, detail: { x: 1345, w: 470 } };
const mid = top => top + HIT / 2;

// ---- Left: Filters ----------------------------------------------------------------------------
// Sources (one row), six labelled tabs (3×2), then the radio list with its chevrons in the right column.
function filters(ctx, x, width) {
  const { kit, menu } = ctx, inner = width - PAD * 2, left = x - inner / 2, out = [];
  const tabsTop = ROW0 + PITCH, listTop = tabsTop + 2 * PITCH; // 322, 522
  const owner = panel(kit, 'search-filters', x, width, (g, W) => {
    g.fillStyle = palette.divider; g.fillRect(PAD, listTop - TOP - GAP / 2 - 0.75, W - PAD * 2, 1.5);
  });
  out.push(owner);
  // Source segments: widths follow their labels, all >= 75 with 25 between.
  const natural = SOURCES.map(([, label]) => measure(label, TEXT_MIN));
  const avail = inner - GAP * (SOURCES.length - 1);
  let extra = (avail - natural.reduce((a, b) => a + b, 0)) / SOURCES.length;
  const floor = natural.filter(w => w + extra < HIT);
  if (floor.length) extra = (avail - HIT * floor.length - natural.filter(w => w + extra >= HIT).reduce((a, b) => a + b, 0)) / (SOURCES.length - floor.length);
  const segW = natural.map(w => Math.max(HIT, w + extra));
  let cursor = left;
  const segments = SOURCES.map(([key, label], i) => {
    const sx = cursor + segW[i] / 2; cursor += segW[i] + GAP;
    return plate(kit, `search-source-${key}`, sx, mid(ROW0), segW[i], HIT, (g, W, H) => {
      const on = searchV2State.source === key;
      rr(g, 1, 1, W - 2, H - 2, H / 2);
      if (on) { g.fillStyle = palette.text; g.fill(); } else { g.fillStyle = palette.rowFill; g.fill(); }
      text(g, label, W / 2, H / 2 + TEXT_MIN * 0.36, { size: TEXT_MIN, align: 'center', color: on ? palette.panelFill : palette.text, max: W - 8 });
    }, () => {
      searchV2State.source = key;
      if (searchV2State.tag && !SEARCH_TAGS.some(t => t.label === searchV2State.tag && (key === 'all' || t.source === key))) searchV2State.tag = null;
      segments.forEach(s => s.redraw()); views.filters.update(false); filtersChanged();
    }, { depth: 1.69 });
  });
  out.push(...segments);
  // Tabs, three per row: icon left of its label with a gap, the pair centred (Derrick Dec 7 18:55: never draw
  // text under an icon). A label too wide for that stacks icon over label, only where the tab is tall enough.
  const tabW = (inner - GAP * 2) / 3, ICON = 24, ICON_GAP = 10;
  const tabs = TABS.map(([key, label], i) => {
    const tab = plate(kit, `search-tab-${key}`, left + tabW / 2 + (i % 3) * (tabW + GAP), mid(tabsTop + Math.floor(i / 3) * PITCH), tabW, HIT, (g, W, H) => {
      const on = searchV2State.tab === key, ink = on ? palette.highlight : palette.text;
      rr(g, 1, 1, W - 2, H - 2, 16);
      if (on) { g.fillStyle = palette.selectedFill; g.fill(); } else { g.strokeStyle = palette.divider; g.lineWidth = strokeWidth(2); g.stroke(); }
      const labelW = measure(label, TEXT_MIN), row = ICON + ICON_GAP + labelW;
      if (row <= W - 16 || H < ICON + TEXT_MIN + 24) {
        const x0 = Math.max(8, (W - row) / 2);
        tabIcon(g, key, x0 + ICON / 2, H / 2, ink);
        text(g, label, x0 + ICON + ICON_GAP, H / 2 + TEXT_MIN * 0.36, { size: TEXT_MIN, color: ink, max: W - 8 - (x0 + ICON + ICON_GAP) });
        return;
      }
      tabIcon(g, key, W / 2, 8 + ICON / 2, ink);
      text(g, label, W / 2, H - 12, { size: TEXT_MIN, align: 'center', color: ink, max: W - 8 });
    }, () => setTab(key), { depth: 1.69 });
    hoverTip(kit, tab, label, { width: 220, height: HIT });
    return tab;
  });
  out.push(...tabs);
  const placeholder = { artist: 'Search artists', creator: 'Search creators', search: 'Playlists or songs' };
  const FIELD = 32;
  const field = plate(kit, 'search-field', x, mid(listTop), inner, HIT, (g, W, H, it) => {
    const focused = Boolean(cancel) && typingField === it;
    rr(g, 1, 1, W - 2, H - 2, 18); g.fillStyle = palette.rowFill; g.fill();
    g.strokeStyle = focused ? palette.highlight : palette.mutedText; g.lineWidth = strokeWidth(2); g.stroke();
    glyph(g, 'search', 32, H / 2, 11, palette.mutedText);
    const q = searchV2State.query[searchV2State.tab] ?? '';
    const shown = q ? fit(g, q, W - 84, FIELD) : placeholder[searchV2State.tab] ?? '';
    const w = text(g, shown, 60, H / 2 + FIELD * 0.36, { size: FIELD, weight: q ? 700 : 400, color: q ? palette.text : palette.mutedText, max: W - 80 });
    if (focused) { g.fillStyle = palette.highlight; g.fillRect(60 + (q ? w : 0) + 2, H / 2 - 16, 2, 32); }
  }, () => startTyping(ctx, field), { depth: 1.69, hidden: !FIELD_TABS.has(searchV2State.tab) });
  setDisabled(menu, field, field.hidden);
  const hintW = inner - PITCH;
  const hint = plate(kit, 'search-hint', left + hintW / 2, mid(listTop + PITCH), hintW, HIT, (g, W) =>
    wrapLines(g, 'Matches playlist and song names.', W, { size: TEXT_MIN, weight: 400 }).slice(0, 2)
      .forEach((line, i) => text(g, line, 0, 30 + i * 34, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: W })),
  undefined, { hidden: searchV2State.tab !== 'search' });
  views.field = field;
  out.push(field, hint);

  // Radio rows (TARGET_MIN tall, TARGET_GAP apart) fill the panel down to its inner padding: as many whole rows
  // as fit (Derrick Dec 7 18:46 rule 5), one fewer under the text field.
  const fits = withField => rowsThatFit(BOTTOM - PAD - (withField ? listTop + PITCH : listTop), PITCH, GAP);
  // The chevron column is only reserved when some tab's list can scroll; otherwise rows span the chip row's width.
  const rowW = POOL_ROWS <= fits(true) ? inner : inner - PITCH, rowX = left + rowW / 2;
  const viewport = { x: left, y: listTop, w: rowW, h: fits(false) * PITCH - GAP };
  let items = searchV2FilterItems();
  const visible = () => fits(FIELD_TABS.has(searchV2State.tab));
  const rows = [], places = [];
  const list = motion(menu, owner, () => Math.max(0, items.length - visible()), n => { searchV2State.filterOffset = n; },
    (value, busy) => places.forEach((place, i) => place(rowX, viewport.y + HIT / 2 + (i - value) * PITCH, busy, i >= items.length)));
  for (let i = 0; i < POOL_ROWS; i++) {
    const row = plate(kit, `search-radio-${i}`, rowX, viewport.y + HIT / 2 + i * PITCH, rowW, HIT, (g, W, H) => {
      const item = items[i]; if (!item) return;
      const key = searchV2State.tab === 'search' ? undefined : searchV2State[searchV2State.tab];
      const on = item.key === key, ink = on ? palette.text : palette.disabled;
      rr(g, 1, 1, W - 2, H - 2, 18); g.strokeStyle = ink; g.lineWidth = strokeWidth(2); g.stroke();
      g.beginPath(); g.arc(36, H / 2, 11, 0, Math.PI * 2); g.stroke();
      if (on) { g.beginPath(); g.arc(36, H / 2, 5.5, 0, Math.PI * 2); g.fillStyle = palette.text; g.fill(); }
      const max = W - 64 - 16;
      if (item.sub) {
        text(g, fit(g, item.label, max, 28), 64, 32, { size: 28, max });
        text(g, item.sub, 64, 63, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max });
      } else text(g, fit(g, item.label, max, 30), 64, H / 2 + 11, { size: 30, max });
    }, () => {
      const item = items[i]; if (!item || searchV2State.tab === 'search') return;
      searchV2State[searchV2State.tab] = item.key;
      rows.forEach((r, k) => { if (k < items.length) r.redraw(); });
      filtersChanged();
    });
    rows.push(row); places.push(mover(menu, row, viewport));
  }
  out.push(...rows);
  // Chevrons share the right column beside the bottom two rows (both list heights end on the same row).
  const chevX = left + inner - HIT / 2, bottom = listTop + viewport.h;
  list.arrows = [homeV2Chevron(ctx, 'search-filter-up', chevX, bottom - PITCH - HIT / 2, 'up', false, () => list.move(-1)),
    homeV2Chevron(ctx, 'search-filter-down', chevX, bottom - HIT / 2, 'down', false, () => list.move(1))];
  out.push(...list.arrows);
  views.filters = { update(reset) {
    const withField = FIELD_TABS.has(searchV2State.tab);
    viewport.y = withField ? listTop + PITCH : listTop; viewport.h = visible() * PITCH - GAP;
    items = searchV2FilterItems();
    list.reset(reset ? 0 : searchV2State.filterOffset);
    rows.forEach((r, k) => { if (k < items.length && !r.hidden) r.redraw(); });
  } };
  function setTab(key) {
    if (searchV2State.tab === key) return;
    stopTyping();
    searchV2State.tab = key;
    tabs.forEach(t => t.redraw());
    field.hidden = !FIELD_TABS.has(key); setDisabled(menu, field, field.hidden); field.redraw();
    hint.hidden = key !== 'search';
    views.filters.update(true);
  }
  views.filters.update(false);
  return out;
}

// ---- Centre: Results ----------------------------------------------------------------------------
// Header (title, count, chevrons) then 100px rows, TARGET_GAP apart, filling the panel.
function resultsPanel(ctx, x, width, narrow) {
  const { kit, menu, nav } = ctx, inner = width - PAD * 2, left = x - inner / 2, out = [];
  const owner = panel(kit, 'search-results', x, width);
  const headW = inner - 2 * PITCH;
  // Title and count share the header row (HIT tall), so the count never runs under the first row at ROW0 + PITCH.
  const header = plate(kit, 'search-results-header', left + headW / 2, mid(ROW0), headW, HIT, (g, W, H) => {
    const [y1, y2] = twoLineBaselines(H, H2, TEXT_MIN);
    text(g, 'Results', 0, y1, { size: H2, max: W });
    const n = results.length;
    text(g, `${n} workout${n === 1 ? '' : 's'} · Popular first`, 0, y2, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: W });
  });
  // As many 100px rows as fit below the header, down to the panel's inner padding (rule 5).
  const ROW_H = 100, ROW_P = ROW_H + GAP, VISIBLE = rowsThatFit(BOTTOM - PAD - (ROW0 + PITCH), ROW_P, GAP);
  const viewport = { x: left, y: ROW0 + PITCH, w: inner, h: VISIBLE * ROW_H + (VISIBLE - 1) * GAP };
  const empty = plate(kit, 'search-results-empty', x, viewport.y + 120, inner, 130, (g, W) => {
    text(g, 'No workouts found', W / 2, 50, { size: H3, align: 'center', max: W });
    text(g, 'Try a different filter or search.', W / 2, 100, { size: TEXT_MIN, weight: 400, color: palette.mutedText, align: 'center', max: W });
  }, undefined, { hidden: results.length > 0 });
  out.push(owner, header, empty);
  const rows = [], places = [];
  const list = motion(menu, owner, () => Math.max(0, results.length - VISIBLE), n => { searchV2State.resultsOffset = n; },
    (value, busy) => places.forEach((place, i) => place(x, viewport.y + ROW_H / 2 + (i - value) * ROW_P, busy, searchV2State.typing || i >= results.length)));
  for (let i = 0; i < SEARCH_CATALOG.length; i++) {
    const row = plate(kit, `search-result-${i}`, x, viewport.y + ROW_H / 2 + i * ROW_P, inner, ROW_H, (g, W, H) => {
      const p = results[i]; if (!p) return;
      rr(g, 0, 0, W, H, 16); g.fillStyle = palette.rowFill; g.fill();
      coverRect(g, cover(p.cover), 0, 0, H, H, 16); // Full-bleed art, distinct from text padding.
      if (p.id === searchV2State.selected) { rr(g, 1, 1, W - 2, H - 2, 16); g.strokeStyle = palette.text; g.lineWidth = strokeWidth(2); g.stroke(); }
      const tx = H + 24, textW = W - tx - 20, q = searchV2State.query.search.trim().toLowerCase();
      const song = q && !p.name.toLowerCase().includes(q) ? p.songs.find(s => s.title.toLowerCase().includes(q)) : null;
      text(g, fit(g, p.name, textW, 30), tx, 34, { size: 30, max: textW });
      const sub = song ? `Includes ${song.title}` : `${p.creator} · ${p.genre} · ${p.songs.length} song${p.songs.length === 1 ? '' : 's'}`;
      text(g, fit(g, sub, textW, TEXT_MIN, 400), tx, 63, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: textW });
      const label = p.source === 'beatsaver' ? 'BeatSaver' : 'AeroBeat';
      const tw = text(g, `${p.total} · ${label}`, tx, 91, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: textW - 30 });
      if (p.source === 'beatsaver' && uploaderIcon.complete && uploaderIcon.naturalWidth) g.drawImage(uploaderIcon, tx + tw + 8, 72, 22, 22);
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
  const right = left + inner;
  list.arrows = [homeV2Chevron(ctx, 'search-results-up', right - PITCH - HIT / 2, mid(ROW0), 'up', false, () => list.move(-1)),
    homeV2Chevron(ctx, 'search-results-down', right - HIT / 2, mid(ROW0), 'down', false, () => list.move(1))];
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
// Name + bookmark, cover with facts, Select, two-line description (opens the popup), songs.
function detail(ctx, x, width) {
  const { kit, menu, nav } = ctx, inner = width - PAD * 2, left = x - inner / 2, out = [];
  const COVER = 110, coverTop = ROW0 + HIT + 12; // 309
  const ctaTop = coverTop + COVER + 13, descTop = ctaTop + PITCH, songsTop = descTop + PITCH; // 432, 532, 632
  const owner = panel(kit, 'search-detail', x, width, (g, W, H) => {
    const p = selected();
    if (!p) { text(g, 'Choose a workout', W / 2, H / 2, { size: BODY, color: palette.mutedText, align: 'center', max: W - PAD * 2 }); return; }
    const nameW = W - PAD * 2 - PITCH;
    text(g, fit(g, p.name, nameW, BODY), PAD, PAD + HIT / 2 + 13, { size: BODY, max: nameW });
    const ct = coverTop - TOP;
    coverRect(g, cover(p.cover), PAD, ct, COVER, COVER, 16);
    const fx = PAD + COVER + 24, fw = W - fx - PAD;
    text(g, `${p.total} · ${p.songs.length} song${p.songs.length === 1 ? '' : 's'}`, fx, ct + 30, { size: TEXT_MIN, max: fw });
    text(g, fit(g, `By ${p.creator}`, fw, TEXT_MIN, 400), fx, ct + 66, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: fw });
    text(g, `${p.genre} · ${p.source === 'beatsaver' ? 'BeatSaver' : 'AeroBeat'}`, fx, ct + 102, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: fw });
  });
  const bookmark = plate(kit, 'search-bookmark', left + inner - HIT / 2, mid(ROW0), HIT, HIT, (g, W, H) => {
    const p = selected(), saved = Boolean(p && searchV2State.saved.has(p.id)), cx = W / 2, cy = H / 2;
    g.beginPath(); g.moveTo(cx - 11, cy - 15); g.lineTo(cx + 11, cy - 15); g.lineTo(cx + 11, cy + 15); g.lineTo(cx, cy + 7); g.lineTo(cx - 11, cy + 15); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = strokeWidth(2.6); g.strokeStyle = saved ? palette.highlight : palette.text; g.stroke();
    if (saved) { g.fillStyle = palette.highlight; g.fill(); }
  }, () => {
    const p = selected(); if (!p) return;
    if (state.account === 'guest') { nav.go('signin', { from: 'home-v2', fromParams: { panel: 'search' } }); return; }
    if (searchV2State.saved.has(p.id)) searchV2State.saved.delete(p.id); else searchV2State.saved.add(p.id);
    bookmark.redraw();
  }, { depth: 1.69 });
  hoverTip(kit, bookmark, () => selected() && searchV2State.saved.has(selected().id) ? 'Remove bookmark' : 'Bookmark', { width: 300, height: HIT });
  const workout = plate(kit, 'search-workout', x, mid(ctaTop), inner, HIT, (g, W, H) => {
    rr(g, 0, 0, W, H, H / 2); g.fillStyle = palette.cta; g.fill();
    T(g, 'Select', W / 2, H / 2 + BODY * 0.36, { size: BODY, color: palette.ctaText, align: 'center', max: W - 40 });
  // Select always opens the Playlist preview first; only the preview's Workout starts gameplay.
  }, () => { const p = selected(); if (!p) return; nav.go('home-v2-preview', { id: p.id, from: 'home-v2', fromParams: { panel: 'search' } }); }, { depth: 1.69 });
  const desc = plate(kit, 'search-desc-more', x, mid(descTop), inner, HIT, (g, W) => {
    const p = selected(); if (!p) return;
    // Wrap to the two lines, then end the second on a whole word with an ellipsis (never mid-word).
    const lines = clampLines(g, p.description, W, TEXT_MIN, 2), second = lines[1];
    const [y1, y2] = twoLineBaselines(HIT, TEXT_MIN, TEXT_MIN);
    text(g, lines[0] ?? '', 0, y1, { size: TEXT_MIN, weight: 400, max: W });
    if (second) text(g, second, 0, y2, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: W });
  }, () => openPopup(ctx), { depth: 1.69 });
  hoverTip(kit, desc, 'Read more', { width: 240, height: HIT });
  out.push(owner, bookmark, workout, desc);
  // Songs: TARGET_MIN rows beside the chevron column, as many as fit the panel.
  const SONGS = rowsThatFit(BOTTOM - PAD - songsTop, PITCH, GAP); // fill the panel (rule 5)
  const rowW = MAX_SONGS <= SONGS ? inner : inner - PITCH, rowX = left + rowW / 2;
  const viewport = { x: left, y: songsTop, w: rowW, h: SONGS * PITCH - GAP };
  const rows = [], places = [];
  const songs = () => selected()?.songs ?? [];
  const list = motion(menu, owner, () => Math.max(0, songs().length - SONGS), n => { searchV2State.songsOffset = n; },
    (value, busy) => places.forEach((place, i) => place(rowX, viewport.y + HIT / 2 + (i - value) * PITCH, busy, i >= songs().length)));
  for (let i = 0; i < MAX_SONGS; i++) {
    const row = plate(kit, `search-song-${i}`, rowX, viewport.y + HIT / 2 + i * PITCH, rowW, HIT, (g, W) => {
      const s = songs()[i]; if (!s) return;
      const lenW = 64, max = W - lenW - 12, size = Math.min(28, BODY), [y1, y2] = twoLineBaselines(HIT, size);
      text(g, fit(g, s.title, max, size), 0, y1, { size, max });
      text(g, fit(g, s.artist, max, TEXT_MIN, 400), 0, y2, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max });
      text(g, s.length, W, y1, { size: TEXT_MIN, weight: 400, align: 'right', max: lenW });
    });
    hoverTip(kit, row, () => { const s = songs()[i]; return s ? `${s.title} · ${s.artist}` : ''; }, { width: 420 });
    rows.push(row); places.push(mover(menu, row, viewport));
  }
  out.push(...rows);
  // Same placement as the Filters chevrons: the right column beside the list's last two rows (critic r1 214).
  const chevX = left + inner - HIT / 2, songsBottom = songsTop + viewport.h, upY = SONGS > 1 ? songsBottom - PITCH - HIT / 2 : mid(songsTop);
  list.arrows = [homeV2Chevron(ctx, 'search-songs-up', chevX, upY, 'up', false, () => list.move(-1)),
    homeV2Chevron(ctx, 'search-songs-down', chevX, SONGS > 1 ? songsBottom - HIT / 2 : mid(songsTop + PITCH), 'down', false, () => list.move(1))];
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
// 600 wide on the panel band so it fits the narrow phone frame too; body 38 (34 past seven lines).
function openPopup(ctx) {
  const { kit, menu } = ctx, p = selected();
  if (!p || searchV2State.popup) return;
  stopTyping();
  searchV2State.popup = true;
  const W0 = 600, H0 = BOTTOM - TOP, Y = (TOP + BOTTOM) / 2, M = 32; // Covers the centre panel exactly.
  const pop = kit.add({ kind: 'panel', name: 'search-popup', x: 800, y: Y, w: W0, h: H0, depth: 1.35,
    draw: (g, W, H) => {
      fillPanel(g, W, H);
      text(g, fit(g, p.name, W - M * 2, H2), M, M + 46, { size: H2, max: W - M * 2 });
      let size = BODY, lines = wrapLines(g, p.description, W - M * 2, { size, weight: 400 });
      if (lines.length > 7) { size = 34; lines = wrapLines(g, p.description, W - M * 2, { size, weight: 400 }); }
      const pitch = Math.round(size * 1.28);
      lines.slice(0, Math.floor((H - M * 2 - 46 - 24 - HIT - GAP) / pitch))
        .forEach((line, i) => text(g, line, M, M + 46 + 24 + pitch * (i + 0.8), { size, weight: 400, max: W - M * 2 }));
    } });
  const close = plate(kit, 'search-popup-close', 800, Y + H0 / 2 - M - HIT / 2, 240, HIT, (g, W, H) =>
    text(g, 'Close', W / 2, H / 2 + BODY * 0.36, { size: BODY, color: palette.highlight, align: 'center', max: W - 24 }), () => closePopup(), { depth: 1.3 });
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

/** Host scroll registries + kit helpers shared with the Playlist preview and Theme screens. */
export const searchV2Scroll = { mover, motion, ensureTicker };

/** Search body for Home v2. The shell supplies the shared top/bottom bars. */
export function buildSearchV2(ctx, narrow = false) {
  const { kit, nav, menu } = ctx;
  // Previous parts are already cleared by the shell: end any request silently, then drop their views.
  cancel?.(); cancel = null; typingField = null;
  views = { kit }; searchV2State.popup = false; searchV2State.typing = false;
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
  } else out.push(...filters(ctx, WIDE.filters.x, WIDE.filters.w), ...resultsPanel(ctx, WIDE.results.x, WIDE.results.w, false),
    ...detail(ctx, WIDE.detail.x, WIDE.detail.w));
  return out;
}
