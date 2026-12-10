// Home v2 CREATE (Derrick Dec 6 00:30): a discussion mockup with four sub-pages as tabs:
// My playlists, New playlist, Upload music and DMCA strikes. Static review-local fixtures only;
// nothing is uploaded, saved, reported or replaced on any service.

/** Derrick 01:17: playlists may mix AeroBeat catalog songs with BeatSaver maps. This ONE flag
 * switches the mix off: false hides the source filter and every BeatSaver track. */
export const ALLOW_BEATSAVER_MIX = true;
import { coverRect, palette, panelSwitcher, isNarrow, narrowFramedScreens, rowBackground, rr, glyph, text, FONT,
  checkbox, progressBar, arrowScrollList, disableTarget } from '@aerobeat/web-ui/menu-kit';
import { TEXT_MIN, BODY, TARGET_MIN, TARGET_GAP, onTokens } from './tokens.js';
import { cover, MUSIC } from './data.js';
import { homeV2State } from './screens-home-v2.js';
import { SEARCH_CATALOG, listArrows, ARROW_ROW, rowsThatFit } from './screens-search-v2.js';
import { demoAction } from './demo-picker.js';
import { SIZE, BODY_TOP, BAND, COLUMNS, narrowColumn, fit, panel, plate, btn, arrowBtn, redrawAll, subPageStrip,
  heading, prose, listRow, attach, rowCentre, listCentre, listBottom, ROW, LIST, fmtTime, divider , twoLineBaselines } from './v2-panels.js';

const ROUTE = 'home-v2-create';
narrowFramedScreens.add(ROUTE);
let H; // Panel height under the sub-page strip (live band; src/tokens.js).
export const CREATE_TABS = [
  { key: 'playlists', label: 'My playlists', short: 'Mine' },
  { key: 'new', label: 'New playlist', short: 'New' },
  { key: 'upload', label: 'Upload music', short: 'Upload' },
  { key: 'dmca', label: 'DMCA strikes', short: 'DMCA' },
];
const NARROW_TABS = {
  playlists: [{ key: 'list', label: 'Playlists' }, { key: 'edit', label: 'Edit' }, { key: 'preview', label: 'Preview' }],
  new: [{ key: 'catalog', label: 'Catalog' }, { key: 'songs', label: 'Songs' }, { key: 'playlist', label: 'Playlist' }],
  upload: [],
  dmca: [{ key: 'strikes', label: 'Strikes' }, { key: 'replace', label: 'Replace' }, { key: 'about', label: 'About' }],
};

// ---- Fixtures ----------------------------------------------------------------------------------
const ready = MUSIC.songs.filter(s => s.state === 'ready');
const mine = (id, name, from, n) => ({ id, name, cover: (from % 8) + 1, songs: ready.slice(from, from + n).map(s => ({ ...s })) });
function seedPlaylists() {
  const lists = [
    ...MUSIC.playlists.map(p => ({ id: p.id, name: p.name, cover: p.cover, songs: p.songs.map(s => ({ ...s })) })),
    mine('mine-4', 'Weekend Long Ride', 30, 12), mine('mine-5', 'Stretch & Breathe', 50, 5),
  ];
  // A mixed playlist: two BeatSaver maps among your own songs (only while the mix is allowed).
  if (BEATSAVER_TRACKS.length) lists[0].songs.splice(1, 0, { ...BEATSAVER_TRACKS[0] }), lists[0].songs.splice(3, 0, { ...BEATSAVER_TRACKS[1] });
  return lists;
}
// Catalog tracks per source. A BeatSaver track credits the map's creator as its mapper.
function tracks(source) {
  const seen = new Map();
  for (const p of SEARCH_CATALOG.filter(e => e.source === source)) for (const t of p.songs)
    if (!seen.has(t.title)) seen.set(t.title, { title: t.title, artist: t.artist, sec: t.sec, genre: p.genre, mapper: source === 'beatsaver' ? p.creator : null });
  return [...seen.values()].map((t, i) => ({ ...t, id: `${source === 'beatsaver' ? 'bs' : 'cat'}-${i}`, source, length: fmtTime(t.sec) }));
}
const AEROBEAT_TRACKS = tracks('aerobeat'), BEATSAVER_TRACKS = ALLOW_BEATSAVER_MIX ? tracks('beatsaver') : [];
/** Interleaved so both sources appear on the first page of All. */
export const CREATE_CATALOG = Array.from({ length: Math.max(AEROBEAT_TRACKS.length, BEATSAVER_TRACKS.length) },
  (_, i) => [AEROBEAT_TRACKS[i], BEATSAVER_TRACKS[i]]).flat().filter(Boolean);
const isBeatSaver = t => t?.source === 'beatsaver';
const SOURCES = [['all', 'All sources'], ['aerobeat', 'AeroBeat'], ['beatsaver', 'BeatSaver']];
const GENRES = ['All', 'Pop', 'Electronic', 'Dance', 'Indie', 'Rock'];
const FILES = [{ name: 'harbour-run.mp3', length: '4:12', size: '9.6 MB' }, { name: 'morning-tide.wav', length: '3:48', size: '38 MB' }];
function seedStrikes() {
  const alt = (title, artist, sec, why) => ({ title, artist, sec, why });
  return [
    { id: 'strike-1', playlist: 'Harbour Mornings', song: { title: 'Blue Horizon', artist: 'Lumen Choir' }, date: 'Dec 2', resolved: null,
      replacements: [alt('Open Water', 'Harbor Nine', 214, 'Same tempo · Pop'), alt('Bright Meadow', 'Mira Vale', 198, 'Similar energy'), alt('High Tide', 'Night Ferry', 226, 'Same mood · Pop')] },
    { id: 'strike-2', playlist: 'Lunch Sprint', song: { title: 'Paper Comet', artist: 'The Glass Kites' }, date: 'Nov 28', resolved: null,
      replacements: [alt('Neon Fern', 'Studio A', 187, 'Same tempo · Rock'), alt('Little Thunder', 'Harbor Nine', 203, 'Similar energy'), alt('Salt Air', 'Lumen Choir', 232, 'Same key')] },
    { id: 'strike-3', playlist: 'Cool Down', song: { title: 'Soft Static', artist: 'Mira Vale' }, date: 'Nov 20', resolved: 'Long Echo',
      replacements: [alt('Long Echo', 'Night Ferry', 240, 'Same tempo · Indie'), alt('Quiet Engine', 'Studio A', 221, 'Calm finish'), alt('Last Light', 'Mira Vale', 208, 'Same mood')] },
  ];
}
/** Review-local CREATE state (exported for screenshot fixtures and E2E). */
export const createV2State = {
  // Read-only mirror of the flag for tests/fixtures (window.__ml.createV2State); change the const above.
  allowBeatSaverMix: ALLOW_BEATSAVER_MIX,
  tab: 'playlists', narrowTab: { playlists: 'edit', new: 'songs', upload: '', dmca: 'replace' },
  playlists: seedPlaylists(), selected: 'mine-1', listOffset: 0, songOffset: 0,
  draft: { name: 'My new mix', songs: [] }, target: null, source: 'all', genre: 'All', query: '', catalogOffset: 0,
  upload: { file: null, rights: false, phase: 'idle', progress: 0 },
  strikes: seedStrikes(), strike: 'strike-1',
};
const original = new Map(createV2State.playlists.map(p => [p.id, JSON.stringify({ name: p.name, songs: p.songs.map(s => s.id) })]));
/** Restore every CREATE fixture (Demo and E2E), keeping the chosen tab. */
export function resetCreateV2() {
  Object.assign(createV2State, { playlists: seedPlaylists(), selected: 'mine-1', listOffset: 0, songOffset: 0,
    draft: { name: 'My new mix', songs: [] }, target: null, source: 'all', genre: 'All', query: '', catalogOffset: 0,
    upload: { file: null, rights: false, phase: 'idle', progress: 0 }, strikes: seedStrikes(), strike: 'strike-1' });
}
/** Fixture: a new playlist holding one AeroBeat song and one BeatSaver map (Demo, screenshots). */
export function mixedDraftV2() {
  Object.assign(createV2State, { tab: 'new', target: null, source: 'all', catalogOffset: 0,
    draft: { name: 'My new mix', songs: [{ ...AEROBEAT_TRACKS[0] }, ...BEATSAVER_TRACKS.slice(0, 1).map(t => ({ ...t }))] } });
}
const selectedPlaylist = () => createV2State.playlists.find(p => p.id === createV2State.selected) ?? createV2State.playlists[0];
const minutes = songs => `${songs.length} song${songs.length === 1 ? '' : 's'} · ${Math.max(1, Math.round(songs.reduce((a, s) => a + s.sec, 0) / 60))} min`;
const changed = p => original.get(p.id) !== JSON.stringify({ name: p.name, songs: p.songs.map(s => s.id) });
const catalogResults = () => CREATE_CATALOG.filter(s => (createV2State.source === 'all' || !ALLOW_BEATSAVER_MIX || s.source === createV2State.source)
  && (createV2State.genre === 'All' || s.genre === createV2State.genre)
  && (!createV2State.query || `${s.title} ${s.artist}`.toLowerCase().includes(createV2State.query.toLowerCase())));

// ---- Shared bits -------------------------------------------------------------------------------
/** The BeatSaver source badge: a filled pill with the word, TEXT_MIN bold. Returns its width. */
function badgeWidth(g) { g.save(); g.font = `700 ${TEXT_MIN}px ${FONT}`; const w = g.measureText('BeatSaver').width + 24; g.restore(); return Math.ceil(w); }
function sourceBadge(g, x, top, align = 'left') {
  const w = badgeWidth(g), h = 34, left = align === 'right' ? x - w : x;
  rr(g, left, top, w, h, h / 2); g.fillStyle = palette.highlight; g.fill();
  text(g, 'BeatSaver', left + w / 2, top + h / 2 + TEXT_MIN * 0.36, { size: TEXT_MIN, align: 'center', color: palette.panelFill });
  return w;
}
const mappedBy = t => `Mapped by ${t.mapper}`;
/** Two-line track row: title (+ BeatSaver badge at the right) / detail (mapper credit for BeatSaver). */
function trackLines(g, W, H, t, title, detail) {
  const badge = isBeatSaver(t) ? badgeWidth(g) + 12 : 0, [y1, y2] = twoLineBaselines(H);
  fit(g, title, 20, y1, BODY, W - 40 - badge);
  if (badge) sourceBadge(g, W - 16, 6, 'right');
  fit(g, isBeatSaver(t) ? `${mappedBy(t)} · ${t.length ?? fmtTime(t.sec)}` : detail, 20, y2, TEXT_MIN, W - 40, { weight: 400, color: palette.mutedText });
}
/** Largest size <= start (floor TEXT_MIN) at which every bold label fits `room`: one shared kit labelSize. */
let fitG = null;
function labelSizeFor(labels, room, start = BODY) {
  fitG ??= document.createElement('canvas').getContext('2d');
  const fits = size => { fitG.font = `700 ${size}px ${FONT}`; return labels.every(l => fitG.measureText(String(l)).width <= room); };
  let size = start; while (size > TEXT_MIN && !fits(size)) size--; return size;
}
let cancelEntry = null, uploadTimer = null;
function stopEntry() { cancelEntry?.(); cancelEntry = null; }
function stopUpload() { clearTimeout(uploadTimer); uploadTimer = null; }
function entry(ctx, { value, label, maxLength = 28, onChange, onEnd }) {
  stopEntry();
  cancelEntry = ctx.textEntry.requestQuery({ value, label, maxLength, onChange,
    onSubmit: () => { cancelEntry = null; onEnd?.(); }, onCancel: () => { cancelEntry = null; onEnd?.(); } });
}
const CENTRE_FIRST = 124; // First centre row below the heading and its subtitle (with TARGET_GAP clearance).
/** Centre-panel song list rows (Derrick Dec 8 10:53). `all`: rows that fit the panel with no arrow row (the slots built);
 * `paged`: rows above the arrow row. visible(n): every item when n fits, else `paged` with the Up/Down pair beneath.
 * Lists change in place (another playlist, a filter), so slots past visible(n) hide instead of rebuilding. */
function songRows() {
  const room = H - SIZE.inner - CENTRE_FIRST, pitch = TARGET_MIN + TARGET_GAP;
  const all = rowsThatFit(room, pitch, TARGET_GAP), paged = rowsThatFit(room - ARROW_ROW(), pitch, TARGET_GAP);
  return { all, paged, visible: n => n <= all ? n : paged };
}
/** The Up/Down pair centred beneath `rows` centre rows; hidden while everything fits (limit() <= 0). */
function listPager(ctx, name, x, rows, offset, limit, onMove) {
  const bottom = BODY_TOP + CENTRE_FIRST + rows * (TARGET_MIN + TARGET_GAP) - TARGET_GAP;
  const [up, down] = listArrows(ctx, name, x, bottom, onMove);
  return [attach(ctx.menu, up, { hidden: () => limit() <= 0, disabled: () => offset() <= 0 }),
    attach(ctx.menu, down, { hidden: () => limit() <= 0, disabled: () => offset() >= limit() })];
}

// ---- a) My playlists ---------------------------------------------------------------------------
function playlistsList(ctx, x, w, views) {
  const { kit, menu } = ctx, s = createV2State, inner = w - SIZE.inner * 2;
  const out = [panel(kit, 'create-playlists-list', x, BODY_TOP, w, H, (g, W) => heading(g, W, 'Your playlists'))];
  // Kit arrowScrollList: native row slots from y80 filling the panel (Derrick Dec 7 18:46 rule 5): every row when
  // they all fit down to the inner padding (then no Up/Down), else as many as fit above the Up/Down row.
  const rows = () => s.playlists.map(p => ({ key: p.id, label: p.name }));
  const room = H - SIZE.inner - (rowCentre(BODY_TOP, 0) - TARGET_MIN / 2 - BODY_TOP), pitch = TARGET_MIN + TARGET_GAP;
  const fitsAll = s.playlists.length * pitch - TARGET_GAP <= room + 0.5;
  const visibleRows = fitsAll ? s.playlists.length : Math.max(1, Math.floor((room + TARGET_GAP + 0.5) / pitch) - 1);
  const list = arrowScrollList(ctx, { name: 'create-playlists', x, y: rowCentre(BODY_TOP, 0), w: inner, rows: rows(), visibleRows,
    offset: s.listOffset, selected: s.selected, labelSize: labelSizeFor(s.playlists.map(p => p.name), inner - 48),
    onSelect: id => { stopEntry(); s.selected = id; s.songOffset = 0; refresh(menu, views); },
    onMove: offset => { s.listOffset = offset; } });
  const hideArrows = () => { if (fitsAll) for (const a of list.arrows) { a.hidden = true; disableTarget(menu, a, true); } };
  list.rows[0].kitSync = () => { list.update({ rows: rows(), offset: s.listOffset, selected: s.selected }); hideArrows(); };
  hideArrows();
  views.list = list.parts;
  return [...out, ...views.list];
}
function playlistEditor(ctx, x, w, views) {
  const { kit, menu } = ctx, s = createV2State, inner = w - SIZE.inner * 2, left = x - inner / 2;
  const R = songRows(), shown = () => R.visible(selectedPlaylist().songs.length), limit = () => Math.max(0, selectedPlaylist().songs.length - shown());
  const owner = panel(kit, 'create-editor', x, BODY_TOP, w, H, (g, W) => {
    const p = selectedPlaylist();
    heading(g, W, p.name, `${minutes(p.songs)}${p.songs.some(isBeatSaver) ? ' · mixed' : ''}`);
  });
  const textW = inner - 3 * TARGET_MIN - 3 * TARGET_GAP;
  const parts = [];
  for (let i = 0; i < R.all; i++) {
    const y = rowCentre(BODY_TOP, i, CENTRE_FIRST), song = () => i < shown() ? selectedPlaylist().songs[s.songOffset + i] : undefined;
    const index = () => s.songOffset + i, gone = () => !song();
    const move = d => { const list = selectedPlaylist().songs, n = index(); [list[n], list[n + d]] = [list[n + d], list[n]]; refresh(menu, views); };
    parts.push(attach(menu, plate(kit, `create-song-${i}`, left + textW / 2, y, textW, TARGET_MIN, (g, W, Hh) => {
      const t = song(); if (!t) return;
      rowBackground(g, W, Hh);
      trackLines(g, W, Hh, t, `${index() + 1}. ${t.title}`, `${t.artist} · ${t.length}`);
    }), { hidden: gone }),
    arrowBtn(kit, `create-song-up-${i}`, x + inner / 2 - 2 * (TARGET_MIN + TARGET_GAP) - TARGET_MIN / 2, y, 'up', () => move(-1), () => !song() || index() === 0),
    arrowBtn(kit, `create-song-down-${i}`, x + inner / 2 - (TARGET_MIN + TARGET_GAP) - TARGET_MIN / 2, y, 'down', () => move(1), () => !song() || index() >= selectedPlaylist().songs.length - 1),
    btn(kit, `create-song-remove-${i}`, x + inner / 2 - TARGET_MIN / 2, y, TARGET_MIN, TARGET_MIN, '', () => {
      selectedPlaylist().songs.splice(index(), 1); s.songOffset = Math.min(s.songOffset, limit()); refresh(menu, views);
    }, { icon: 'close', state: () => ({ disabled: !song() || selectedPlaylist().songs.length <= 1 }) }));
    for (const it of parts.slice(-3)) attach(menu, it, { hidden: gone });
  }
  const arrows = listPager(ctx, 'create-songs', x, R.paged, () => s.songOffset, limit, d => { s.songOffset = Math.max(0, Math.min(limit(), s.songOffset + d)); refresh(menu, views); });
  views.editor = [owner, ...parts, ...arrows];
  return views.editor;
}
function playlistPreview(ctx, x, w, views) {
  const { kit, menu } = ctx, s = createV2State, inner = w - SIZE.inner * 2;
  const owner = panel(kit, 'create-preview', x, BODY_TOP, w, H, (g, W) => {
    const p = selectedPlaylist(), mixed = p.songs.some(isBeatSaver);
    heading(g, W, 'Preview', changed(p) ? 'Saved' : 'No changes');
    coverRect(g, cover(p.cover), SIZE.inner, 108, 60, 60, 10);
    fit(g, p.name, SIZE.inner + 76, 136, TEXT_MIN, W - SIZE.inner * 2 - 76, { color: palette.text });
    fit(g, mixed ? 'AeroBeat + BeatSaver' : 'AeroBeat only', SIZE.inner + 76, 164, TEXT_MIN, W - SIZE.inner * 2 - 76, { weight: 400, color: palette.mutedText });
  });
  // Buttons start TARGET_GAP below the 60-tall cover block (108..168) and its two text lines (critic r1 189).
  const btnY = i => BODY_TOP + 168 + TARGET_GAP + TARGET_MIN / 2 + i * (TARGET_MIN + TARGET_GAP);
  const add = btn(kit, 'create-add-songs', x, btnY(0), inner, TARGET_MIN, 'Add songs', () => {
    stopEntry(); Object.assign(s, { target: selectedPlaylist().id, tab: 'new', catalogOffset: 0, draft: { name: selectedPlaylist().name, songs: [] } });
    ctx.nav.refresh();
  }, { icon: 'search' });
  const rename = btn(kit, 'create-rename', x, btnY(1), inner, TARGET_MIN, 'Rename', () => {
    const p = selectedPlaylist();
    entry(ctx, { value: p.name, label: 'Playlist name', onChange: v => { p.name = v || p.name; refresh(menu, views); }, onEnd: () => refresh(menu, views) });
    refresh(menu, views);
  }, { state: () => ({ selected: Boolean(cancelEntry), label: cancelEntry ? 'Type a new name' : 'Rename' }) });
  const undo = btn(kit, 'create-undo', x, btnY(2), inner, TARGET_MIN, 'Undo changes', () => {
    const p = selectedPlaylist(), seed = seedPlaylists().find(q => q.id === p.id);
    if (seed) Object.assign(p, { name: seed.name, songs: seed.songs });
    s.songOffset = 0; refresh(menu, views);
  }, { state: () => ({ disabled: !changed(selectedPlaylist()) }) });
  views.preview = [owner, add, rename, undo];
  return views.preview;
}

// ---- b) New playlist ---------------------------------------------------------------------------
function catalogFilters(ctx, x, w, views) {
  const { kit, menu } = ctx, s = createV2State, inner = w - SIZE.inner * 2;
  const out = [panel(kit, 'create-catalog-filters', x, BODY_TOP, w, H, (g, W) => heading(g, W, 'Catalog'))];
  const field = btn(kit, 'create-catalog-search', x, rowCentre(BODY_TOP, 0), inner, TARGET_MIN, '', () => {
    entry(ctx, { value: s.query, label: 'Search songs', maxLength: 24, onChange: v => { s.query = v; s.catalogOffset = 0; refresh(menu, views); }, onEnd: () => refresh(menu, views) });
    refresh(menu, views);
  }, { icon: 'search', state: () => ({ label: s.query || (cancelEntry ? 'Typing…' : 'Search'), selected: Boolean(cancelEntry) }) });
  const cell = (inner - TARGET_GAP) / 2, short = g => g === 'Electronic' ? 'EDM' : g;
  const choose = patch => { Object.assign(s, patch, { catalogOffset: 0 }); refresh(menu, views); };
  if (ALLOW_BEATSAVER_MIX) {
    // Source filter: one full-width row each (All sources / AeroBeat / BeatSaver), at body size.
    const sources = SOURCES.map(([key, label], i) => btn(kit, `create-source-${key}`, x, rowCentre(BODY_TOP, 1 + i), inner, TARGET_MIN, label,
      () => choose({ source: key }), { state: () => ({ selected: s.source === key }) }));
    views.filters = [field, ...sources];
  } else {
    const chips = GENRES.map((genre, i) => btn(kit, `create-genre-${genre.toLowerCase()}`, x + (i % 2 ? 1 : -1) * (cell + TARGET_GAP) / 2,
      rowCentre(BODY_TOP, 1 + Math.floor(i / 2)), cell, TARGET_MIN, short(genre), () => choose({ genre }),
      { size: TEXT_MIN, state: () => ({ selected: s.genre === genre }) }));
    views.filters = [field, ...chips];
  }
  return [...out, ...views.filters];
}
function catalogResultsPanel(ctx, x, w, views) {
  const { kit, menu } = ctx, s = createV2State, inner = w - SIZE.inner * 2, left = x - inner / 2;
  const R = songRows(), shown = () => R.visible(catalogResults().length), limit = () => Math.max(0, catalogResults().length - shown());
  const owner = panel(kit, 'create-catalog-results', x, BODY_TOP, w, H, (g, W) => {
    const n = catalogResults().length, where = !ALLOW_BEATSAVER_MIX || s.source === 'aerobeat' ? 'from AeroBeat' : s.source === 'beatsaver' ? 'from BeatSaver' : 'from AeroBeat and BeatSaver';
    heading(g, W, 'Songs', n ? `${n} song${n === 1 ? '' : 's'} ${where}` : 'No songs match. Try another filter.');
  });
  const addW = 180, textW = inner - addW - TARGET_GAP, parts = [];
  for (let i = 0; i < R.all; i++) {
    const y = rowCentre(BODY_TOP, i, CENTRE_FIRST), song = () => i < shown() ? catalogResults()[s.catalogOffset + i] : undefined, gone = () => !song();
    const added = () => s.draft.songs.some(d => d.id === song()?.id);
    parts.push(attach(menu, plate(kit, `create-catalog-${i}`, left + textW / 2, y, textW, TARGET_MIN, (g, W, Hh) => {
      const t = song(); if (!t) return;
      rowBackground(g, W, Hh);
      trackLines(g, W, Hh, t, t.title, `${t.artist} · ${t.genre} · ${fmtTime(t.sec)}`);
    }), { hidden: gone }),
    // Add, then Remove (selected) once the song is in the playlist being built.
    attach(menu, btn(kit, `create-add-${i}`, x + inner / 2 - addW / 2, y, addW, TARGET_MIN, 'Add', () => {
      if (added()) s.draft.songs = s.draft.songs.filter(d => d.id !== song().id); else s.draft.songs.push({ ...song() });
      refresh(menu, views);
    }, { state: () => ({ label: added() ? 'Remove' : 'Add', selected: added(), disabled: !song() }) }), { hidden: gone }));
  }
  const arrows = listPager(ctx, 'create-catalog', x, R.paged, () => s.catalogOffset, limit, d => { s.catalogOffset = Math.max(0, Math.min(limit(), s.catalogOffset + d)); refresh(menu, views); });
  views.results = [owner, ...parts, ...arrows];
  return views.results;
}
let BLOCK;
onTokens(() => { H = BAND.bottom - BODY_TOP; BLOCK = { h: 112, gap: TARGET_GAP, first: 124 }; });
function draftPanel(ctx, x, w, views) {
  const { kit, menu, nav } = ctx, s = createV2State, inner = w - SIZE.inner * 2, left = x - inner / 2;
  const target = () => s.playlists.find(p => p.id === s.target);
  const owner = panel(kit, 'create-draft', x, BODY_TOP, w, H, (g, W) => {
    const n = s.draft.songs.length;
    heading(g, W, target() ? `Add to ${target().name}` : s.draft.name, n ? `${minutes(s.draft.songs)}${s.draft.songs.some(isBeatSaver) ? ' · mixed' : ''}` : 'No songs yet');
  });
  // The two most recent songs, three lines each so a BeatSaver map shows its badge and mapper.
  const recent = i => s.draft.songs[s.draft.songs.length - 1 - i];
  const blocks = [0, 1].map(i => attach(menu, plate(kit, `create-draft-song-${i}`, x, BODY_TOP + BLOCK.first + BLOCK.h / 2 + i * (BLOCK.h + BLOCK.gap), inner, BLOCK.h, (g, W, Hh) => {
    const t = recent(i); if (!t) return;
    rowBackground(g, W, Hh);
    fit(g, t.title, 20, 38, BODY, W - 40);
    if (isBeatSaver(t)) { sourceBadge(g, 20, 48); fit(g, mappedBy(t), 20, 104, TEXT_MIN, W - 40, { weight: 400, color: palette.mutedText }); }
    else {
      fit(g, t.artist, 20, 72, TEXT_MIN, W - 40, { weight: 400, color: palette.mutedText });
      fit(g, i === 1 && s.draft.songs.length > 2 ? `+${s.draft.songs.length - 2} more` : `AeroBeat · ${t.length ?? fmtTime(t.sec)}`, 20, 104, TEXT_MIN, W - 40, { weight: 400, color: palette.mutedText });
    }
  }), { hidden: () => !recent(i) }));
  // Rename and Save widths come from their measured labels (critic r2 190: equal halves cut 'Rename' to 'Ren…' in the
  // narrow VR column). Both share the largest size (<= BODY) at which every state label fits; spare room splits evenly.
  const y = BODY_TOP + BLOCK.first + 2 * (BLOCK.h + BLOCK.gap) + TARGET_MIN / 2;
  const NAME_LABELS = ['Rename', 'Cancel', 'Typing…'], SAVE_LABELS = ['Save', 'Add'], PADX = 40;
  fitG ??= document.createElement('canvas').getContext('2d');
  const need = (labels, size) => { fitG.font = `700 ${size}px ${FONT}`; return Math.max(TARGET_MIN, Math.ceil(Math.max(...labels.map(l => fitG.measureText(l).width))) + PADX); };
  let labelSize = BODY;
  while (labelSize > TEXT_MIN && need(NAME_LABELS, labelSize) + need(SAVE_LABELS, labelSize) + TARGET_GAP > inner) labelSize--;
  const spare = Math.max(0, inner - TARGET_GAP - need(NAME_LABELS, labelSize) - need(SAVE_LABELS, labelSize)) / 2;
  const nameW = need(NAME_LABELS, labelSize) + spare, saveW = inner - TARGET_GAP - nameW;
  const name = btn(kit, 'create-draft-name', left + nameW / 2, y, nameW, TARGET_MIN, 'Rename', () => {
    if (target()) { Object.assign(s, { tab: 'playlists', target: null, draft: { name: 'My new mix', songs: [] } }); nav.refresh(); return; }
    entry(ctx, { value: s.draft.name, label: 'Playlist name', onChange: v => { s.draft.name = v || s.draft.name; refresh(menu, views); }, onEnd: () => refresh(menu, views) });
    refresh(menu, views);
  }, { size: labelSize, state: () => ({ label: target() ? 'Cancel' : cancelEntry ? 'Typing…' : 'Rename', selected: Boolean(cancelEntry) }) });
  const save = btn(kit, 'create-draft-save', left + inner - saveW / 2, y, saveW, TARGET_MIN, 'Save', () => {
    const into = target();
    if (into) into.songs.push(...s.draft.songs.filter(t => !into.songs.some(o => o.id === t.id)).map(t => ({ ...t, length: t.length ?? fmtTime(t.sec) })));
    else {
      const id = `mine-new-${s.playlists.length + 1}`;
      s.playlists.unshift({ id, name: s.draft.name, cover: (s.playlists.length % 8) + 1, songs: s.draft.songs.map(t => ({ ...t, length: t.length ?? fmtTime(t.sec) })) });
      original.set(id, JSON.stringify({ name: s.draft.name, songs: s.draft.songs.map(t => t.id) }));
    }
    Object.assign(s, { selected: into?.id ?? s.playlists[0].id, listOffset: 0, songOffset: 0, tab: 'playlists', target: null, draft: { name: 'My new mix', songs: [] } });
    nav.refresh();
  }, { primary: true, size: labelSize, state: () => ({ label: target() ? 'Add' : 'Save', disabled: !s.draft.songs.length }) });
  views.draft = [owner, ...blocks, name, save];
  return views.draft;
}

// ---- c) Upload music ---------------------------------------------------------------------------
const UPLOAD_COPY = {
  idle: ['Choose a file and confirm your rights', 'Your song is mapped for Flow and Boxing after upload.'],
  uploading: ['Uploading', 'Keep AeroBeat open until the upload finishes.'],
  processing: ['Making your maps…', 'This takes about a minute. You can keep browsing.'],
  ready: ['Ready to play', 'Added to your songs in Library.'],
  failed: ['Upload failed', 'The connection dropped. Your file was not saved.'],
};
function runUpload(menu, views) {
  stopUpload();
  const u = createV2State.upload;
  const tick = () => {
    if (!views.upload?.[0]?.alive) return stopUpload();
    if (u.phase === 'uploading') { u.progress = Math.min(1, u.progress + 0.08); if (u.progress >= 1) u.phase = 'processing'; }
    else if (u.phase === 'processing') u.phase = 'ready';
    refresh(menu, views);
    if (['uploading', 'processing'].includes(u.phase)) uploadTimer = setTimeout(tick, u.phase === 'processing' ? 2200 : 160);
  };
  uploadTimer = setTimeout(tick, 160);
}
function uploadPanel(ctx, x, w, views) {
  const { kit, menu } = ctx, u = createV2State.upload, inner = w - SIZE.inner * 2;
  const busy = () => ['uploading', 'processing'].includes(u.phase);
  const owner = panel(kit, 'create-upload', x, BODY_TOP, w, H, (g, W) =>
    heading(g, W, 'Upload music', `${MUSIC.songs.length} of ${MUSIC.maxSongs} songs · MP3, WAV or FLAC up to 15 minutes`));
  // One column with TARGET_GAP between every block (critic r1 191): file, rights, the 130-tall status, Upload.
  const STATUS_H = 130, pitch = TARGET_MIN + TARGET_GAP;
  const fileY = BODY_TOP + CENTRE_FIRST + TARGET_MIN / 2, rightsY = fileY + pitch;
  const statusY = rightsY + TARGET_MIN / 2 + TARGET_GAP + STATUS_H / 2;
  const actionY = Math.min(statusY + STATUS_H / 2 + TARGET_GAP + TARGET_MIN / 2, BODY_TOP + H - SIZE.inner - TARGET_MIN / 2);
  const file = btn(kit, 'create-upload-file', x, fileY, inner, TARGET_MIN, '', () => {
    u.file = FILES[u.file === FILES[0] ? 1 : 0]; if (u.phase !== 'idle') Object.assign(u, { phase: 'idle', progress: 0 });
    refresh(menu, views);
  }, { icon: 'music', state: () => ({ label: u.file ? `${u.file.name} · ${u.file.length} · ${u.file.size}` : 'Choose an audio file', disabled: busy() }) });
  // Kit checkbox (rights acknowledgement) and kit progressBar (upload status). Host owns the state.
  const rights = checkbox(ctx, { name: 'create-upload-rights', x, y: rightsY, w: inner,
    label: 'I have the rights to upload this music', checked: u.rights, disabled: busy(),
    labelSize: labelSizeFor(['I have the rights to upload this music'], inner - 96),
    onChange: checked => { u.rights = checked; refresh(menu, views); } });
  const statusCopy = () => {
    const [label, hint] = UPLOAD_COPY[u.phase] ?? UPLOAD_COPY.idle;
    return { label, hint, error: u.phase === 'failed', value: u.phase === 'uploading' ? u.progress : ['processing', 'ready'].includes(u.phase) ? 1 : 0 };
  };
  const status = progressBar(ctx, { name: 'create-upload-status', x, y: statusY, w: inner, ...statusCopy(),
    labelSize: labelSizeFor(Object.values(UPLOAD_COPY).map(([label]) => label), inner - 190) });
  rights.part.kitSync = () => rights.update({ checked: u.rights, disabled: busy() });
  status.part.kitSync = () => status.update(statusCopy());
  const action = btn(kit, 'create-upload-action', x, actionY, inner, TARGET_MIN, 'Upload', () => {
    if (busy()) { stopUpload(); Object.assign(u, { phase: 'idle', progress: 0 }); }
    else if (u.phase === 'ready') Object.assign(u, { file: null, rights: false, phase: 'idle', progress: 0 });
    else { Object.assign(u, { phase: 'uploading', progress: 0 }); runUpload(menu, views); }
    refresh(menu, views);
  }, { primary: true, state: () => ({
    label: busy() ? 'Cancel upload' : u.phase === 'ready' ? 'Upload another song' : u.phase === 'failed' ? 'Try again' : 'Upload',
    disabled: u.phase === 'idle' && !(u.file && u.rights) }) });
  views.upload = [owner, file, rights.part, status.part, action];
  return views.upload;
}

// Critic r3 191: Upload music is a three-panel page like the other Create tabs: recent uploads (left), the form
// (centre) and the upload rules (right). Review-local fixtures: the newest four of your songs, one per state.
const UPLOAD_STATE = { making: 'Making maps…', ready: 'Ready', failed: 'Upload failed', removed: 'Removed' };
const RECENT = ['ready', 'making', 'failed', 'removed'].map(st => MUSIC.songs.find(x => x.state === st)).filter(Boolean);
function recentUploads(ctx, x, w, views) {
  const { kit } = ctx, u = createV2State.upload, inner = w - SIZE.inner * 2;
  const owner = panel(kit, 'create-upload-recent', x, BODY_TOP, w, H, (g, W) => heading(g, W, 'Your uploads', `${MUSIC.songs.length} songs in Library`));
  // A finished upload joins the top of the list; the list is static otherwise.
  const recent = () => u.phase === 'ready' && u.file ? [{ title: u.file.name.replace(/\.[a-z0-9]+$/i, ''), length: u.file.length, state: 'ready' }, ...RECENT] : RECENT;
  const n = Math.min(RECENT.length, rowsThatFit(H - SIZE.inner - ROW.firstWithSub, LIST.pitch, TARGET_GAP));
  const rows = Array.from({ length: n }, (_, i) => listRow(kit, `create-upload-recent-${i}`, x, listCentre(BODY_TOP, i, ROW.firstWithSub), inner, {
    title: () => recent()[i].title, detail: () => `${UPLOAD_STATE[recent()[i].state]}${recent()[i].state === 'ready' ? ' · ' + recent()[i].length : ''}`,
    mark: () => recent()[i].state === 'ready' ? 'check' : null }));
  views.recent = [owner, ...rows];
  return views.recent;
}
function uploadRules(ctx, x, w, views) {
  const owner = panel(ctx.kit, 'create-upload-rules', x, BODY_TOP, w, H, (g, W) => {
    heading(g, W, 'Upload rules');
    let y = prose(g, 'Only upload music you own or have permission to use.', SIZE.inner, 104, W - SIZE.inner * 2, { limit: 3 });
    y = prose(g, 'MP3, WAV or FLAC, up to 15 minutes. Up to 12 new songs a day.', SIZE.inner, y + 18, W - SIZE.inner * 2, { limit: 3 });
    prose(g, 'A copyright notice removes the song and adds a strike.', SIZE.inner, y + 18, W - SIZE.inner * 2, { limit: 3 });
    divider(g, H - 92, W);
    fit(g, `${createV2State.upload.phase === 'ready' ? 4 : 3} of 12 today`, SIZE.inner, H - 46, BODY, W - SIZE.inner * 2);
  });
  views.rules = [owner];
  return views.rules;
}

// ---- d) DMCA strikes ---------------------------------------------------------------------------
const currentStrike = () => createV2State.strikes.find(k => k.id === createV2State.strike) ?? createV2State.strikes[0];
function strikesList(ctx, x, w, views) {
  const { kit, menu } = ctx, s = createV2State, inner = w - SIZE.inner * 2;
  const out = [panel(kit, 'create-strikes', x, BODY_TOP, w, H, (g, W) => {
    heading(g, W, 'Strikes');
    const open = s.strikes.filter(k => !k.resolved).length;
    prose(g, open ? `${open} open on your playlists` : 'All strikes resolved', SIZE.inner, listBottom(0, 3) + TARGET_GAP + TEXT_MIN, W - SIZE.inner * 2, { limit: 1 });
  })];
  const rows = s.strikes.slice(0, 3).map((k, i) => listRow(kit, `create-strike-${i}`, x, listCentre(BODY_TOP, i), inner, {
    title: () => k.playlist, detail: () => k.resolved ? `Resolved · ${k.resolved}` : `${k.song.title} · ${k.date}`,
    selected: () => s.strike === k.id, mark: () => k.resolved ? 'check' : null }, () => { s.strike = k.id; refresh(menu, views); }));
  views.strikes = [out[0], ...rows];
  return views.strikes;
}
function replacementsPanel(ctx, x, w, views) {
  const { kit, menu } = ctx, inner = w - SIZE.inner * 2, left = x - inner / 2;
  const owner = panel(kit, 'create-replace', x, BODY_TOP, w, H, (g, W) => {
    const k = currentStrike();
    heading(g, W, k.song.title, `${k.song.artist} · in ${k.playlist}`);
    prose(g, `Removed after a copyright notice on ${k.date}. Pick a similar song already in AeroBeat to replace it.`, SIZE.inner, 128, W - SIZE.inner * 2, { limit: 2 });
  });
  const replaceW = 180, textW = inner - replaceW - TARGET_GAP, parts = [];
  for (let i = 0; i < 3; i++) {
    const y = rowCentre(BODY_TOP, i, 180), alt = () => currentStrike().replacements[i], picked = () => currentStrike().resolved === alt().title;
    parts.push(plate(kit, `create-replacement-${i}`, left + textW / 2, y, textW, TARGET_MIN, (g, W, Hh) => {
      rowBackground(g, W, Hh);
      const [y1, y2] = twoLineBaselines(Hh);
      fit(g, alt().title, 20, y1, BODY, W - 40, { color: picked() ? palette.highlight : palette.text });
      fit(g, `${alt().artist} · ${alt().why} · ${fmtTime(alt().sec)}`, 20, y2, TEXT_MIN, W - 40, { weight: 400, color: palette.mutedText });
    }),
    btn(kit, `create-replace-${i}`, x + inner / 2 - replaceW / 2, y, replaceW, TARGET_MIN, 'Replace', () => {
      currentStrike().resolved = alt().title; refresh(menu, views);
    }, { state: () => ({ label: picked() ? 'Replaced' : 'Replace', icon: picked() ? 'check' : null, selected: picked(), disabled: picked() }) }));
  }
  views.replace = [owner, ...parts];
  return views.replace;
}
function strikeInfo(ctx, x, w, views) {
  const owner = panel(ctx.kit, 'create-strike-info', x, BODY_TOP, w, H, (g, W) => {
    heading(g, W, 'About strikes');
    let y = prose(g, 'A strike means a rights holder asked us to remove a song. It stops playing in every playlist that used it.', SIZE.inner, 104, W - SIZE.inner * 2, { limit: 5 });
    y = prose(g, 'Replacing it keeps your workout the same length and feel. Replacements are songs other athletes already uploaded with rights.', SIZE.inner, y + 18, W - SIZE.inner * 2, { limit: 6 });
    divider(g, H - 92, W);
    const k = currentStrike();
    fit(g, k.resolved ? 'Status: Resolved' : 'Status: Open', SIZE.inner, H - 46, BODY, W - SIZE.inner * 2, { color: k.resolved ? palette.highlight : palette.text });
  });
  views.info = [owner];
  return views.info;
}

// ---- Screen ------------------------------------------------------------------------------------
function refresh(menu, views) {
  const parts = Object.values(views).flat();
  // Kit controls own their state sync; redraw the local v2-panels parts in place.
  for (const it of parts) if (it?.kitSync && it.alive && !it.removing) it.kitSync();
  redrawAll(menu, parts.filter(it => !it?.kitSync));
}
const PAGES = {
  playlists: [['list', playlistsList], ['edit', playlistEditor], ['preview', playlistPreview]],
  new: [['catalog', catalogFilters], ['songs', catalogResultsPanel], ['playlist', draftPanel]],
  upload: [['recent', recentUploads], ['upload', uploadPanel], ['rules', uploadRules]],
  dmca: [['strikes', strikesList], ['replace', replacementsPanel], ['about', strikeInfo]],
};
function demo({ kit, nav, menu }, views) {
  const change = (name, label, fn) => demoAction({ kit, name, label, group: 'Create', onSelect: () => { fn(); nav.refresh(); } });
  for (const [phase, label] of [['idle', 'Upload: ready to choose'], ['uploading', 'Upload: uploading 62%'], ['processing', 'Upload: making maps'], ['ready', 'Upload: ready'], ['failed', 'Upload: failed']])
    change(`create-upload-${phase}`, label, () => { stopUpload(); createV2State.tab = 'upload';
      Object.assign(createV2State.upload, phase === 'idle' ? { file: null, rights: false, phase, progress: 0 } : { file: FILES[0], rights: true, phase, progress: phase === 'uploading' ? 0.62 : 1 }); });
  change('create-reset', 'Create: reset playlists and strikes', resetCreateV2);
  if (ALLOW_BEATSAVER_MIX) change('create-mixed-draft', 'New playlist: AeroBeat + BeatSaver songs', mixedDraftV2);
}
function build(ctx) {
  const { menu, nav } = ctx, s = createV2State, narrow = isNarrow(menu);
  stopEntry(); stopUpload();
  homeV2State.panel = 'create';
  if (!PAGES[s.tab]) s.tab = 'playlists';
  const views = {};
  demo(ctx, views);
  // A screen rebuilt mid-upload resumes the simulated progress.
  if (['uploading', 'processing'].includes(s.upload.phase) && s.tab === 'upload' && !ctx.params.still) queueMicrotask(() => runUpload(menu, views));
  // Choosing New playlist from the strip always starts a fresh playlist (not "Add to" an existing one).
  const strip = subPageStrip(ctx, { id: 'create', tabs: CREATE_TABS, selected: s.tab, onSelect: key => {
    if (key === 'new' && s.target) Object.assign(s, { target: null, draft: { name: 'My new mix', songs: [] } });
    s.tab = key; nav.refresh();
  } });
  const page = PAGES[s.tab];
  if (narrow) {
    const tabs = NARROW_TABS[s.tab], { x, w } = narrowColumn();
    if (tabs.length && !tabs.some(t => t.key === s.narrowTab[s.tab])) s.narrowTab[s.tab] = tabs[1]?.key ?? tabs[0].key;
    // Upload has no phone sub-tabs: its form (keyed like the tab) is the phone page.
    const [, fn] = page.find(([key]) => key === s.narrowTab[s.tab]) ?? page.find(([key]) => key === s.tab) ?? page[0];
    return [...panelSwitcher(ctx, { id: 'create', tabs, selected: s.narrowTab[s.tab], onSelect: key => { s.narrowTab[s.tab] = key; nav.refresh(); } }), ...strip, ...fn(ctx, x, w, views)];
  }
  if (page.length === 1) return [...strip, ...page[0][1](ctx, COLUMNS.centre.x, COLUMNS.centre.w, views)];
  return [...strip, ...page.flatMap(([, fn], i) => fn(ctx, [COLUMNS.left, COLUMNS.centre, COLUMNS.right][i].x, [COLUMNS.left, COLUMNS.centre, COLUMNS.right][i].w, views))];
}
export const createV2Screens = { [ROUTE]: { build, back: () => ['home-v2', { panel: 'home' }] } };
