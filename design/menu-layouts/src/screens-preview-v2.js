// Home v2 Playlist preview: the shared @aerobeat/web-ui/screens createPreviewScreen body (Modifiers, Workout,
// Playlist + per-song editor). This module owns the review-local fixtures and rules the kit leaves to the host:
// effective mode/modifiers/theme, atomic difficulty/provider choice (AeroBeat-only first slice;
// BeatSaver Coming-disabled), availability and per-athlete/playlist overrides (state.songOverrides).
// Latest supplies a public daily playlist. Save, entitlement, chart and tracking remain simulated.
import { narrowFramedScreens } from '@aerobeat/web-ui/menu-kit';
import { createPreviewScreen } from '@aerobeat/web-ui/screens';
import { songScorePercent } from '@aerobeat/game/song-score';
import { providerLogo, providerLogosReady } from './provider-logos.js';
import { state, cover, isPaid, signedIn } from './data.js';
import { gameplay } from './gameplay.js';
import { homeV2State, libraryPlaylist, openAccount } from './screens-home-v2.js';
import { SEARCH_CATALOG, searchV2State } from './screens-search-v2.js';
import { playlistById, previewImg } from './screens.js';
import { nextPlaylists } from './playlist-samples.js';
import { DIFFICULTY_NAMES } from './difficulty.js';
import { ISSUE_CATEGORIES, openIssue } from './issue-links.js';

const LANE_TIP = 'Lane changes need VR. A webcam can\'t follow you when you turn away.';
const MODES = [
  ['flow', 'Flow', 'Sweep through the notes in smooth arcs.'],
  ['boxing', 'Boxing', 'Jab, hook and uppercut to the beat.'],
  ['mixed', 'Mix', 'Switches between Flow and Boxing within each song.'],
];
const modeInfo = m => MODES.find(x => x[0] === m) ?? MODES[0];
/** Review-local narrow-phone state: the panel the shared switcher opens on. */
export const previewV2State = { narrowTab: 'workout' };
// Narrow phones frame one centre panel, like Home v2 (camera tick in screens-home-v2.js).
narrowFramedScreens.add('home-v2-preview');

/** Same data source as Search, then every other review playlist by id. */
export function previewPlaylist(id) { return libraryPlaylist(id) ?? SEARCH_CATALOG.find(p => p.id === id) ?? nextPlaylists.find(p => p.id === id) ?? playlistById(id); }
// Free content (Derrick 08:06, binding): guests and free accounts get full Search, Library and song
// play; Flow is free and difficulty is free (Charts package item 1). Only Boxing (and Mixed, which includes Boxing)
// and the gameplay modifiers are Pro; non-Pro sees the kit crown/lock there and plays Flow with no modifiers.
export const PAID_MODES = new Set(['boxing', 'mixed']);
export const effectiveMode = () => isPaid() || !PAID_MODES.has(state.prefs.mode) ? state.prefs.mode : 'flow';
// Theme rule (Derrick 09:04): a playlist's theme applies for everyone; only Premium can turn it off.
export const effectiveUseTheme = () => !isPaid() || state.prefs.useTheme !== false;

/** state.prefs.modifiers, kept in sync with the shared prefs.options (Options screen, gameplay). */
export function previewModifiers() {
  const pref = state.prefs;
  const o = pref.options ??= { obstaclesOff: false, oneHanded: false, seated: false };
  const m = pref.modifiers ??= { lane: 'off', obstacles: true, noBombs: false, oneHanded: null, seated: false, knees: false, mirror: false, speed: 1 };
  // The former Theme preference lived in this session's prefs, not localStorage.
  // Keep an explicit modifier choice; otherwise migrate Reactive once (default ON).
  m.beatEffects ??= pref.reactiveTheme !== false;
  delete pref.reactiveTheme;
  if (!['off', '90', '360'].includes(m.lane)) m.lane = 'off';
  const key = videoKey(), saved = pref.videoByAthlete ??= {};
  if (!(key in saved)) {
    saved[key] = true;
    try { saved[key] = localStorage.getItem(key) !== 'false'; } catch { /* Session only. */ }
  }
  m.video = saved[key];
  m.noBombs = Boolean(m.noBombs);
  // Mirror and Playback Speed are modifiers (Derrick Dec 9 08:55), stored with the others per athlete.
  m.mirror = Boolean(m.mirror);
  if (!SPEEDS.includes(m.speed)) m.speed = 1;
  // Knee strikes default OFF for everyone (Derrick Dec 9 09:31); independent of mode and lane changes (never auto-changed
  // or greyed). Toggling is Pro-only: non-Pro sees it locked OFF with the crown (all modifier rows share the Pro lock).
  m.knees = m.knees === true;
  // prefs.options stays the source of truth for the three choices it already owns.
  // One-handed is the game's hand choice (C4 Dec 9): null (both hands) | 'left' | 'right'. A legacy boolean true from the old
  // Options screen reads as 'left'.
  m.obstacles = !o.obstaclesOff; m.seated = Boolean(o.seated);
  m.oneHanded = o.oneHanded === 'left' || o.oneHanded === 'right' ? o.oneHanded : o.oneHanded ? 'left' : null;
  return m;
}
function writeModifiers(m) {
  const o = state.prefs.options;
  o.obstaclesOff = !m.obstacles; o.oneHanded = m.oneHanded; o.seated = m.seated;
}
/** Playback Speed rates (game: 0.75 / 1 / 1.25); the row cycles 1× → 1.25× → 0.75× → 1× like the game (default 1×). */
export const SPEEDS = [0.75, 1, 1.25];
const speedLabel = v => `${v}×`;
// Rows: [id, label, detail(m), on(m), toggle(m), laneOnly, reason(m)?]. Mirror reverses the layout and cannot combine
// with One-handed (same rule as before in Workout options); Speed is a cycling row whose detail shows its value.
const videoKey = () => `aerobeat.demo.video:${state.account === 'guest' ? 'guest' : `athlete:${state.handle}`}`;
function toggleVideo(m) {
  const key = videoKey();
  state.prefs.videoByAthlete[key] = !m.video;
  try { localStorage.setItem(key, String(!m.video)); } catch { /* Session only. */ }
}
export const FREE_MODIFIERS = new Set(['video', 'beatEffects', 'onehanded', 'seated']);
/** What a guest/free athlete plays and sees for each locked Pro modifier (Obstacles is ON; the rest are off). */
export const PRO_BASELINE = Object.freeze({ lane: 'off', obstacles: true, noBombs: false, knees: false, mirror: false, speed: 1 });
const MODIFIERS = [
  ['video', 'Video', null, m => m.video, toggleVideo],
  ['beatEffects', 'Beat Effects', () => 'Theme beat effects and Fever visuals', m => m.beatEffects, m => { m.beatEffects = !m.beatEffects; }],
  // Game (menu-integration preview-v2.js @ 00c8b6e5): cycles Left → Right → Off; the detail shows the chosen hand, else
  // "Choose Left, Right or both hands". Mirror ⟂ One-handed: turning it on is rejected while Mirror is on (no auto-clear).
  ['onehanded', 'One-handed', m => m.oneHanded ? `${m.oneHanded === 'left' ? 'Left' : 'Right'} hand` : m.mirror ? 'Turn Mirror off first' : 'Choose Left, Right or both hands',
    m => Boolean(m.oneHanded), m => { if (m.oneHanded === 'left') m.oneHanded = 'right'; else if (m.oneHanded === 'right') m.oneHanded = null; else if (!m.mirror) m.oneHanded = 'left'; }],
  ['seated', 'Seated', () => 'Moves stay within reach', m => m.seated, m => { m.seated = !m.seated; }],
  // Lane choices use independent option targets; the row itself must never cycle or lock Off.
  ['lane', 'Lane Changes', () => '', m => m.lane !== 'off', () => {}],
  ['obstacles', 'Obstacles', m => m.obstacles ? 'Walls to duck and dodge' : 'Obstacles off', m => m.obstacles, m => { m.obstacles = !m.obstacles; }],
  ['nobombs', 'No Bombs', () => 'No bombs to avoid in your workout', m => m.noBombs, m => { m.noBombs = !m.noBombs; }],
  ['knees', 'Knee strikes', m => m.knees ? 'Knee strikes in every song' : 'Knee strikes off', m => m.knees, m => { m.knees = !m.knees; }],
  // ids, labels and rates match the game's Preview (menu-integration src/integration/preview-v2.js @ 00c8b6e5). Mirror and
  // One-handed are mutually exclusive: like the game, the second one is rejected with no auto-clear of the first.
  ['mirror', 'Mirror', m => m.oneHanded ? 'Turn One-handed off first' : 'Swap the chart left and right', m => m.mirror, m => { if (!m.oneHanded) m.mirror = !m.mirror; }],
  ['speed', 'Playback Speed', m => speedLabel(m.speed), m => m.speed !== 1, m => { m.speed = SPEEDS[(SPEEDS.indexOf(m.speed) + 1) % SPEEDS.length]; }],
];
// Producer PreviewModifier `kind` (Derrick 18:49 Preview design). The kit owns those rows' cycles, controls, hover copy
// and titles; One-handed reports through setOneHanded and Playback Speed through setPlaybackRate, the other kinds keep
// selectModifier. Rows without a kind (Seated, No Bombs, Mirror) are unchanged. The current kit ignores these fields.
const MODIFIER_KINDS = { video: 'video', onehanded: 'one-handed', lane: 'lane-changes', obstacles: 'obstacles', knees: 'knee-strikes', speed: 'playback-speed' };
// Adapt the Demo's positive Obstacles row to the scorer's hazard-removal facts.
// Each tooltip describes that modifier alone, not a multiplicative stack.
function modifierScoreLine(id, m, mode) {
  const normal = songScorePercent();
  const percent = songScorePercent({
    speed: id === 'speed' ? m.speed : 1,
    removedObstacles: id === 'obstacles' && !m.obstacles,
    removedFlowBombs: id === 'nobombs' && m.noBombs,
    hasFlow: mode !== 'boxing',
  });
  return percent === normal ? null : `${percent / 100}× score`;
}

// ---- Charts (Derrick 11:40 items 3–5) ---------------------------------------------------------------------------
// First slice has no approved pre-baked BeatSaver assets. Never infer availability from fixture metadata.
const validChoice = (difficulty, provider) => ['auto', 1, 2, 3, 4, 5].includes(difficulty) && provider === 'aerobeat';
function chartSettings(difficulty) {
  const chartsLocked = ![2, 3, 4, 5].includes(difficulty);
  return { difficulty, charts: 'aerobeat', chartsLocked, beatsaverAvailable: false };
}
// Fixture provider catalogue: which songs have a human (BeatSaver) chart, its mapper and the exact difficulties it
// covers. Provider charts are Flow-only and have no lane changes, so Boxing/Mixed and lane modifiers fall back to
// AeroBeat. Deterministic by song title so the same song resolves the same way in every playlist.
const MAPPERS = ['kitebeat', 'glassmapper', 'beatsmith', 'tidecoach'];
const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
function providerChart(song, playlist) {
  const h = hash(song.title), provider = playlist.source === 'beatsaver' || h % 3 !== 0;
  if (!provider) return null;
  // Future provider charts begin at Medium; fixture metadata does not enable them.
  return { mapper: MAPPERS[h % MAPPERS.length], difficulties: new Set([2, 3, ...(h % 2 ? [4] : []), ...(h % 5 === 0 ? [5] : [])]) };
}
const AUTO_LEVEL = 3; // Automatic difficulty resolves to the athlete's current level (mock: Hard)
const reportOptions = ISSUE_CATEGORIES.map(id => ({ id, label: id === 'copyright' ? 'Copyright' : id === 'offensive/profanity' ? 'Offensive content' : id === 'broken map/song' ? 'Broken map or song' : 'Other' }));
/** Per-athlete per-playlist song overrides: state.songOverrides[athlete][playlistId][songId] = { skipped, difficulty, charts }. */
const athlete = () => state.account === 'guest' ? 'guest' : state.handle;
function overridesFor(playlistId) {
  const all = state.songOverrides ??= {}, mine = all[athlete()] ??= {};
  return mine[playlistId] ??= {};
}
// Song ids are stable positions within one playlist (overrides are already keyed per playlist).
const songId = (p, i) => String(i);
/** One song's effective display record: resolved settings, chart source, availability and override truth. */
function songRecord(p, s, i, playlistSettings, mode) {
  const id = songId(p, i), o = overridesFor(p.id)[id] ?? {};
  const difficulty = o.difficulty ?? playlistSettings.difficulty;
  const settings = chartSettings(difficulty);
  const { charts } = settings;
  const level = difficulty === 'auto' ? AUTO_LEVEL : difficulty;
  const lane = isPaid() && state.input === 'vr' && previewModifiers().lane !== 'off';
  const chart = providerChart(s, p);
  // A map removed from the provider has no audio either: unavailable whatever the Charts choice.
  const removed = p.source === 'beatsaver' && i === 3;
  const fits = chart && mode === 'flow' && !lane && chart.difficulties.has(level);
  const unavailableReason = removed ? 'Removed from BeatSaver' : null;
  const useProvider = !removed && charts === 'beatsaver' && Boolean(fits);
  const source = useProvider || removed
    ? { kind: 'provider', label: 'BeatSaver', mapper: chart?.mapper ?? null, logo: providerLogo('beatsaver') }
    : { kind: 'aerobeat', label: 'AeroBeat', mapper: null, logo: providerLogo('aerobeat') };
  const playEnabled = !unavailableReason;
  return { id, title: s.title, artist: s.artist, length: s.length ?? null, artwork: cover(s.cover),
    description: s.description ?? null, audioPreview: { playing: false, enabled: false }, reportOptions, source, settings,
    skipped: o.skipped ?? !playEnabled, overridden: ['skipped', 'difficulty', 'charts'].some(k => k in o), playEnabled, unavailableReason };
}
// ---- Shuffle (Derrick Dec 9 10:17) --------------------------------------------------------------------------------
// Host-owned order for the CURRENT Preview only: indices into p.songs. A new opening of Preview restores the default order;
// a rebuild of the same opening (live resize, XR switch, palette) keeps it. Song ids stay their playlist positions, so the
// per-song overrides follow their songs through any order. The order and overrides carry into gameplay (start).
const session = { params: null, order: null, shuffled: false, boardSong: null };
const songOrder = p => session.order ?? p.songs.map((_, i) => i);
// shuffled is the host's display fact (kit paints only true as pressed): true after any Shuffle in this opening.
const isShuffled = () => session.shuffled;
/** The current Preview's supplied shuffled fact (e2e probe). */
export const previewShuffled = () => session.shuffled;
function shuffleOrder(p) {
  const n = p.songs.length; if (n < 2) return;
  const before = songOrder(p).join();
  let next;
  do { next = songOrder(p).slice(); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [next[i], next[j]] = [next[j], next[i]]; } }
  while (next.join() === before); // a press always shows a new order
  session.order = next; session.shuffled = true;
}
// The Demo catalog has no server IDs. Seed its repeated tracks by artist/title, never by
// the playlist-local override index. A supplied song ID takes precedence over fixture copy.
const handles = ['Nova', 'Echo', 'Luna', 'Pulse', 'Orbit', 'Tempo', 'Ember', 'Flux', 'Wave', 'Sol'];
const points = [98750, 96200, 96200, 94350, 93100, 92800, 91600, 91600, 89450, 88900];
const fmt = v => v.toLocaleString('en-US');
function sampleBoard(song, playlist) {
  const key = song ? String(song.id ?? `${song.artist}:${song.title}`) : playlist.id;
  let seed = 0;
  for (const c of key) seed = (seed * 31 + c.codePointAt(0)) % 10007;
  const score = value => value + seed * 3;
  const date = i => `Dec ${1 + (seed + i * 5) % 17}, 2026`;
  const global = points.map((value, i) => [handles[(seed + i) % handles.length], fmt(score(value)), false, points.indexOf(value) + 1, date(i)]);
  if (!song) return { global,
    last: playlist.last && { score: playlist.last.score, when: 'Dec 18, 2026' },
    best: playlist.best && { score: playlist.best.score, when: 'Dec 15, 2026' } };
  const best = { score: score(87420), when: date(10) };
  const last = { score: score(85100), when: 'Dec 18, 2026' };
  const friends = [global[0], global[1], global[2], [state.handle, fmt(best.score), true, 4, best.when]];
  return { global, last, best, friends };
}
// Search in this Demo includes full playlists as well as the single-song result.
const canCycle = p => p.songs.length > 1 || (p.songs.length === 1 && !p.id.startsWith('search-'));
function previewModel(p) {
  const pref = state.prefs, o = pref.options, paid = isPaid(), mode = effectiveMode(), m = previewModifiers(), webcam = state.input !== 'vr';
  o.difficulty ??= 'auto';
  if (!pref.charts || pref.charts === 'auto') pref.charts = 'aerobeat';
  const settings = chartSettings(o.difficulty);
  const songs = songOrder(p).map(i => songRecord(p, p.songs[i], i, settings, mode));
  const n = songs.length, playable = songs.filter(s => !s.skipped && s.playEnabled).length;
  const song = p.songs[session.boardSong];
  const board = sampleBoard(song, p);
  const cell = (label, r) => signedIn() && r ? { label, value: fmt(r.score), detail: r.when } : null;
  const progress = {
    kind: 'scores', boardTitle: song?.title ?? 'Playlist', boardCanCycle: canCycle(p), playlistBoard: !song,
    last: cell('LAST', board.last), best: cell('BEST', board.best), global: board.global,
    friends: signedIn() ? board.friends : undefined,
    audienceCopy: signedIn() && board.friends ? {} : {
      friends: signedIn()
        ? { label: 'No shared scores', detail: 'Friends scores are not connected in this demo.' }
        : { label: 'Sign in to see Friends scores', detail: 'Friends scores require an account.' },
    },
  };
  return {
    playlist: { id: p.id, name: p.name, summary: `${modeInfo(mode)[1]} · ${p.total} · ${n} song${n === 1 ? '' : 's'}`,
      creator: p.creator ?? p.owner ?? null, length: p.total, description: p.id === 'search-1'
        ? [p.description ?? p.themeNote, 'Start with a steady warmup, then follow the beat through faster combinations. Keep your movements relaxed as the tempo builds. Take a breather between songs, or adjust the difficulty of individual tracks before you start. Finish with a smooth cooldown and give yourself time to recover.'].filter(Boolean).join(' ')
        : p.description ?? p.themeNote ?? null,
      // Completion is an explicit review-fixture fact, never inferred from a score.
      completed: signedIn() && p.completed === true, reportOptions,
      providerIcons: { aerobeat: providerLogo('aerobeat'), beatsaver: providerLogo('beatsaver') },
      artwork: previewCover(p), saved: searchV2State.saved.has(p.id), shuffled: isShuffled(),
      unavailableSkippedCount: songs.filter(s => s.skipped || !s.playEnabled).length, songs },
    modes: MODES.map(([id, label, detail]) => ({ id, label, detail, selected: mode === id, locked: !paid && PAID_MODES.has(id), disabled: false })),
    mode,
    selectedSongId: song ? songId(p, session.boardSong) : null,
    modifiers: MODIFIERS.map(([id, label, sub, on, , lane]) => {
      if (id === 'lane') return {
        id, label, kind: 'lane-changes', lane: paid && !webcam ? m.lane : 'off',
        selected: paid && !webcam && m.lane !== 'off', locked: false, disabled: false,
        options: ['off', '90', '360'].map(value => ({ value,
          disabled: value !== 'off' && (webcam || !paid), locked: value !== 'off' && !paid })),
      };
      const grey = Boolean(lane && webcam);
      // Integration (Dec 9): a locked Pro row shows its BASELINE, not a saved Pro value. Obstacles is a positive row whose
      // baseline is ON (obstacles present), so guest/free see it locked ON; every other Pro row's baseline is OFF
      // (lanes off, no-bombs off, knees off, mirror off, speed 1×). The free accessibility rows (One-handed, Seated)
      // always show their real value and never flip Obstacles (their gameplay effect removes hazards on its own).
      // Non-Pro plays the Pro baseline everywhere, so the free rows' rules (Mirror ⟂ One-handed) read the baseline too:
      // a Mirror saved in an earlier Pro session never blocks a guest's One-handed.
      const free = FREE_MODIFIERS.has(id), locked = !paid && !free;
      const kind = MODIFIER_KINDS[id];
      const shown = paid ? m : { ...m, ...PRO_BASELINE };
      // The kit owns kinded rows' titles/hovers; only One-handed keeps visible detail (kit d5d22f44 contract).
      const detail = grey ? 'VR only' : kind ? undefined : sub(shown);
      return { id, label, ...(detail !== undefined ? { detail } : {}), selected: !grey && on(shown), locked, disabled: grey, ...(grey ? { reason: LANE_TIP } : {}),
        ...(kind ? { kind } : {}), ...(id === 'beatEffects' ? {} : { scoreLine: modifierScoreLine(id, shown, mode) }),
        // One-handed: the stored hand (prefs.options.oneHanded; both hands = 'off'). Speed: the rate played (baseline 1× when locked).
        ...(kind === 'one-handed' ? { hand: shown.oneHanded ?? 'off' } : {}),
        ...(kind === 'playback-speed' ? { rate: shown.speed } : {}) };
    }),
    settings,
    theme: { available: Boolean(p.theme), enabled: effectiveUseTheme(), locked: !paid, name: p.themeName ?? 'Frutiger Aqua', artwork: previewImg(p.theme, () => publish()), disabled: false,
      reason: paid ? null : 'Premium can turn off playlist themes' },
    progress,
    start: { label: 'Workout', enabled: playable > 0, reason: playable ? null : 'Every song is unavailable or skipped' },
    busy: false, message: null, initialPanel: previewV2State.narrowTab,
  };
}
const previewCover = p => cover(p.cover);

let screen = null, current = null, lastModel = null;
const publish = () => { if (screen && current) screen.update(lastModel = previewModel(current)); };
/** The PreviewModel last handed to the shared screen (e2e probe: the host's supplied facts, e.g. locked/selected/hand/rate). */
export const previewV2Model = () => lastModel;
providerLogosReady.then(() => publish());

function build(ctx) {
  const { kit, menu, nav, params } = ctx;
  // Footer highlight follows the panel this preview was opened from.
  homeV2State.panel = params.fromParams?.panel ?? 'home';
  const p = current = previewPlaylist(params.id);
  // nav.refresh() rebuilds with the same params object; any other nav.go is a new opening (default order).
  if (session.params !== params) {
    session.params = params; session.order = null; session.shuffled = false;
    session.boardSong = p.songs.length ? 0 : null;
  }
  const song = id => p.songs.findIndex((_, i) => songId(p, i) === id);
  const override = (id, patch) => {
    if (song(id) < 0) return;
    const all = overridesFor(p.id), next = { ...all[id], ...patch };
    for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k];
    if (Object.keys(next).length) all[id] = next; else delete all[id];
    publish();
  };
  let copied;
  const share = async songId => {
    // Use main.js's Preview entry point, never the sender's session/query flags.
    const url = new URL(window.location.pathname, window.location.origin);
    url.searchParams.set('review', 'home-v2'); url.searchParams.set('screen', 'home-v2-preview');
    url.searchParams.set('params', JSON.stringify({ id: p.id, songId, from: 'home-v2', fromParams: { panel: 'home' } }));
    const selected = songId === undefined ? null : p.songs[song(songId)];
    const payload = selected
      ? { title: selected.title, text: `${selected.title} — ${selected.artist}`, url: url.href }
      : { title: p.name, text: p.name, url: url.href };
    try {
      if (typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare(payload))) {
        await navigator.share(payload);
        return;
      }
      if (!navigator.clipboard?.writeText) return;
      await navigator.clipboard.writeText(url.href);
    } catch { return; } // Never copy after cancellation or claim success after rejection.
    if (nav.current !== 'home-v2-preview' || nav.params !== params) return;
    if (copied?.alive && !copied.removing) kit.remove(copied);
    const notice = copied = kit.add({ kind: 'pill', name: 'preview-link-copied', label: 'Link copied',
      x: 800, y: 500, w: 260, h: 64, depth: 1.2, order: 450, overlay: true });
    kit.reveal([notice], { delay: 0 });
    setTimeout(() => { if (notice.alive && !notice.removing) kit.remove(notice); }, 1600);
  };
  // Native XR activation is delivered on select, not the earlier controller poll.
  // Keep popup/share calls in that event, as the runtime does for Play/Item intents.
  const nativeIntent = (part, input, action) => {
    const invoke = () => { if (!part || (part.alive && !part.removing)) action(); };
    if (input === 'xr' && menu.xr?.active) menu.xr.runAfterSelect(invoke); else invoke();
  };
  const signIn = () => nav.go('signin', { from: 'home-v2-preview', fromParams: { ...params } });
  const model = previewModel(p);
  if (song(params.songId) >= 0) model.initialSongId = params.songId;
  screen = ctx.adopt(createPreviewScreen({ kit, menu }, { model: lastModel = model, actions: {
    sharePlaylist: (id, part, input) => { if (id === p.id) nativeIntent(part, input, () => { void share(); }); },
    shareSong: (id, part, input) => { if (song(id) >= 0) nativeIntent(part, input, () => { void share(id); }); },
    reportPlaylist: (id, option, part, input) => {
      if (id === p.id && ISSUE_CATEGORIES.includes(option)) nativeIntent(part, input, () => openIssue({ ...p, songs: p.songs.map((s, i) => ({ ...s, id: songId(p, i) })) }, option));
    },
    reportSong: (id, option, part, input) => {
      const i = song(id);
      if (i >= 0 && ISSUE_CATEGORIES.includes(option)) nativeIntent(part, input, () => openIssue({ ...p, songs: [{ ...p.songs[i], id }] }, option));
    },
    // No audio fixture is approved yet: supplied playing/enabled facts remain false.
    setSongPreview: () => {},
    onBoardStep: delta => {
      if (!canCycle(p) || (delta !== 1 && delta !== -1)) return;
      const boards = [null, ...songOrder(p)]; // null is the playlist, independent of playback.
      session.boardSong = boards[(boards.indexOf(session.boardSong) + delta + boards.length) % boards.length];
      publish();
    },
    selectMode: id => { state.prefs.mode = id; publish(); },
    selectModifier: id => {
      const row = MODIFIERS.find(r => r[0] === id), m = previewModifiers();
      if (!row || (row[5] && state.input !== 'vr') || (!isPaid() && !FREE_MODIFIERS.has(id))) return;
      // Non-Pro toggles a free row against the Pro baseline it plays (e.g. Mirror off), keeping saved Pro values intact.
      if (isPaid()) row[4](m);
      else { const view = { ...m, ...PRO_BASELINE }; row[4](view); m.oneHanded = view.oneHanded; m.seated = view.seated; m.beatEffects = view.beatEffects; }
      if (id !== 'beatEffects') writeModifiers(m);
      publish();
    },
    // Producer One-handed row (kind 'one-handed'): stores the hand the kit chose. A free accessibility row (never Pro
    // locked). Mirror ⟂ One-handed: a hand is refused while Mirror is on (non-Pro plays Mirror off), with no auto-clear.
    setOneHanded: (id, value) => {
      if (id !== 'onehanded' || !['off', 'left', 'right'].includes(value)) return;
      const m = previewModifiers(), mirror = isPaid() && m.mirror;
      if (value !== 'off' && mirror) return;
      m.oneHanded = value === 'off' ? null : value;
      writeModifiers(m); publish();
    },
    // Producer Playback Speed row (kind 'playback-speed'): stores the rate the kit chose; Pro-locked like before.
    setLane: (id, value) => {
      if (id !== 'lane' || !['off', '90', '360'].includes(value)) return;
      if (value !== 'off' && (!isPaid() || state.input !== 'vr')) return;
      previewModifiers().lane = value;
      publish();
    },
    setPlaybackRate: (id, value) => {
      if (id !== 'speed' || !SPEEDS.includes(value) || !isPaid()) return;
      previewModifiers().speed = value; publish();
    },
    setChoice: (difficulty, provider, part, input) => {
      if (!validChoice(difficulty, provider)) return;
      state.prefs.options.difficulty = difficulty;
      state.prefs.charts = provider;
      publish();
    },
    setUseTheme: enabled => { if (isPaid()) { state.prefs.useTheme = enabled; publish(); } },
    signIn: signedIn() ? undefined : signIn,
    setSaved: (id, saved) => {
      if (id !== p.id || nav.current !== 'home-v2-preview' || nav.params !== params) return;
      if (!signedIn()) return openAccount(nav);
      if (saved) searchV2State.saved.add(id); else searchV2State.saved.delete(id);
      publish();
    },
    // Workout plays the Preview's current order (shuffled or default), skipping skipped and unavailable songs.
    start: () => {
      const model = previewModel(p), keep = new Set(model.playlist.songs.filter(s => !s.skipped && s.playEnabled).map(s => s.id));
      if (!keep.size) return;
      gameplay.start({ ...p, songs: songOrder(p).filter(i => keep.has(songId(p, i))).map(i => p.songs[i]) }, effectiveMode());
      nav.go('play', { id: p.id });
    },
    // Shuffle randomizes this Preview's song order only; no loading or readiness change (Workout stays ready).
    shuffle: () => { shuffleOrder(p); publish(); },
    setSongSkipped: (id, skipped) => override(id, { skipped }),
    setSongChoice: (id, difficulty, provider, part, input) => {
      if (!validChoice(difficulty, provider)) return;
      override(id, { difficulty, charts: provider });
    },
    usePlaylistSettings: id => { if (song(id) >= 0) { delete overridesFor(p.id)[id]; publish(); } },
  } }));
  return [];
}
export const previewV2Screens = {
  'home-v2-preview': { build, back: p => [p.from ?? 'home-v2', p.fromParams ?? { panel: 'home' }] },
};
