// @ts-check
// Production presenters for registered Round5 PAUSE and BETWEEN-A, design810b438.
// No prototype imports, run state, timers, input controller, audio or game mutation.
// All images are decoded CanvasImageSource|null supplied by the host.
// Each export returns {parts,update(nextView),reveal(options),remove()}; update
// replaces the view and redraws with stable native IDs. Host owns kit disposal.
// Shared view: {playlist?:{name,songs:[{title,artist,length?,durationSec?,coverImage?}]},
// currentIndex?:integer,score?:number,positionSec?:number,durationSec?:number,
// completedIndices?:integer[],busy?:boolean,status?:string}.
// Missing callback/capability or required real value disables its native part.
// Callbacks request actions only; host owns confirmations and effective state.

const known = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
// C4: unknown Between-A workout statistics are blank; a measured zero stays 0.
const display = (n) => known(n) ? String(n) : '';
const time = (n) => known(n) ? `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}` : '—';
const clamp = (n, max) => Math.min(max, Math.max(0, n));
const songs = (v) => v.playlist?.songs ?? [];
const index = (v) => Number.isInteger(v.currentIndex) && v.currentIndex >= 0 && v.currentIndex < songs(v).length ? v.currentIndex : null;
const current = (v) => index(v) === null ? null : songs(v)[index(v)];
const duration = (v) => known(v.durationSec) ? v.durationSec : current(v)?.durationSec;
const completed = (v, i) => v.completedIndices?.includes(i) === true;
const progress = (v) => known(v.positionSec) && known(duration(v)) && duration(v) > 0 ? clamp(v.positionSec / duration(v), 1) : null;
const start = (v) => clamp(Number.isInteger(v.scroll) ? v.scroll : index(v) === null ? 0 : index(v) - 1, Math.max(0, songs(v).length - 5));
// Theme-owned ink/lagoon tints, exact to the approved rgba tokens in Aqua.
function tint(hex, alpha) {
  const value = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!value) return hex;
  const n = Number.parseInt(value[1], 16);
  return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${alpha})`;
}
function screen(kit, initial, actions) {
  let view = initial, removed = false;
  const parts = [], bindings = [];
  const s = {
    parts, get view() { return view; },
    add(spec, patch = () => ({})) {
      const part = kit.add({ ...spec, key: spec.name, ...patch(view) });
      parts.push(part); bindings.push([part, patch]); return part;
    },
    action(spec, name, args = () => [], enabled = () => true, patch = () => ({})) {
      return s.add({ ...spec, onSelect: () => {
        if (!removed && !view.busy && !view.unavailable?.[name] && typeof actions[name] === 'function' && enabled(view)) actions[name](...args(view));
      } }, (v) => ({ ...patch(v), sub: v.unavailable?.[name], disabled: Boolean(v.busy || v.unavailable?.[name] || typeof actions[name] !== 'function' || !enabled(v)) }));
    },
    update(nextView) { if (removed) return; view = nextView; for (const [part, patch] of bindings) part.set(patch(view)); },
    reveal(options) { if (!removed) kit.reveal(parts, options); },
    remove() { if (removed) return; removed = true; for (const part of parts) kit.remove(part); },
  };
  return s;
}
function soft(kit, g, w, h, on = false, radius = 16) {
  kit.draw.rr(g, 1, 1, w - 2, h - 2, radius);
  g.fillStyle = tint(on ? kit.tokens.palette.lagoon : kit.tokens.palette.ink, on ? 0.16 : 0.05); g.fill();
}

/** Minimal live-game affordance, not a second HUD. actions:{pause()}. */
export function renderPlaying(kit, view, actions) {
  const s = screen(kit, view, actions);
  s.action({ kind: 'pill', x: 260, y: 892, w: 440, h: 74, depth: 1.55,
    icon: 'pause', label: 'Pause workout', size: 26, name: 'hud-pause', fade: 0.6, glance: true }, 'pause');
  return s;
}

/**
 * Pause view adds {xr:boolean,scroll?:integer,volume?:{music?:0..10,sfx?:0..10}}.
 * Optional unavailable[action] reasons keep unsupported native parts visible and disabled.
 * REMOUNT on xr change: the approved flat and VR columns have different geometry.
 * actions:{resume(),restart(),calibrate(),fullscreen(),recenter(),exitVr(),end(),
 * rewind(seconds),seek(seconds),songJump(index),scroll(start),volume(key,value)}.
 * Music here is volume only, NOT the deferred Music-library screen/navigation.
 */
export function renderPaused(kit, view, actions) {
  const s = screen(kit, view, actions), { T, coverDisc, rr, glyph, sunPill } = kit.draw;
  const C = kit.tokens.palette, SOFT = kit.tokens.soft, W = 720, H = 620, L = 200, TOP = 160;
  s.add({ kind: 'panel', x: 560, y: 470, w: W, h: H, depth: 1.6, name: 'pause-panel', draw: (g) => {
    const v = s.view, song = current(v), p = progress(v);
    const nameW = T(g, v.playlist?.name ?? '—', 30, 46, { size: 28, max: 380 });
    sunPill(g, 'Paused', 30 + nameW + 14, 22, 15);
    T(g, known(v.score) ? v.score.toLocaleString('en-US') : '—', W - 30, 44, { size: 26, align: 'right', max: 160 });
    g.save(); g.translate(22, 72); soft(kit, g, W - 44, 170, true, 20); g.restore();
    coverDisc(g, song?.coverImage, 64, 118, 26);
    T(g, song?.title ?? '—', 104, 112, { size: 22, max: W - 290 });
    T(g, song?.artist ?? '', 104, 136, { size: 15, weight: 400, max: W - 290 });
    T(g, `${time(v.positionSec)} / ${song?.length ?? time(duration(v))}`, W - 40, 120, { size: 18, weight: 400, align: 'right', max: 140 });
    const tx = 40, tw = W - 80, ty = 160;
    rr(g, tx, ty, tw, 14, 7); g.fillStyle = tint(C.ink, 0.10); g.fill();
    if (p !== null) {
      rr(g, tx + 1.5, ty + 1.5, Math.max(4, tw * p), 11, 5.5); g.fillStyle = C.sun; g.fill();
      g.beginPath(); g.arc(tx + tw * p, ty + 7, 9, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = C.ink; g.stroke();
    }
    T(g, index(v) === null ? 'Song —' : `Song ${index(v) + 1} of ${songs(v).length}`, 30, 250, { size: 15, weight: 400, color: SOFT, max: 300 });
  } });
  const seekPart = (spec, action, args, enabled) => s.action({ kind: 'plate', y: 362, h: 50, depth: 1.56, noMat: true, ...spec,
    draw: (g, w, h) => {
      soft(kit, g, w, h, false, h / 2);
      const reason = s.view.unavailable?.[action], cy = reason ? h / 2 - 8 : h / 2;
      if (spec.icon) { glyph(g, spec.icon, 30, cy, 9); T(g, spec.label, 52, cy + 6, { size: 17, max: w - 60 }); }
      else T(g, spec.label, w / 2, cy + 6, { size: 17, align: 'center', max: w - 16 });
      if (reason) T(g, reason, w / 2, h - 5, { size: 9, weight: 400, align: 'center', color: SOFT, max: w - 12 });
    } }, action, args, enabled);
  seekPart({ x: 310, w: 140, icon: 'rewind', label: '10 s', name: 'rewind' }, 'rewind', () => [10], (v) => known(v.positionSec) && v.positionSec > 0);
  [0.25, 0.5, 0.75].forEach((fraction, i) => seekPart({ x: 485 + i * 126, w: 110, label: `${fraction * 100}%`, name: 'seek-' + fraction * 100 },
    'seek', (v) => [duration(v) * fraction], (v) => progress(v) !== null));
  const rowW = W - 44 - 96;
  for (let slot = 0; slot < 5; slot++) {
    s.action({ kind: 'plate', x: L + 22 + rowW / 2, y: TOP + 262 + slot * 66 + 29, w: rowW, h: 58,
      depth: 1.56, noMat: true, name: 'pause-song-' + slot, draw: (g, w, h) => {
        const v = s.view, i = start(v) + slot, song = songs(v)[i], now = index(v) === i;
        if (!song) return;
        soft(kit, g, w, h, now, 14);
        if (completed(v, i)) glyph(g, 'check', 30, h / 2, 7, SOFT);
        else T(g, String(i + 1), 30, h / 2 + 6, { size: 16, color: SOFT, align: 'center', max: 36 });
        coverDisc(g, song.coverImage, 74, h / 2, 20);
        T(g, song.title, 106, h / 2 - 2, { size: 19, max: w - 200 });
        T(g, [v.unavailable?.songJump, song.artist].filter(Boolean).join(' · '), 106, h / 2 + 17, { size: 13, weight: 400, color: SOFT, max: w - 200 });
        T(g, now ? 'Now' : completed(v, i) ? 'Played' : song.length ?? time(song.durationSec), w - 22, h / 2 + 6,
          { size: 15, weight: 400, align: 'right', color: SOFT, max: 72 });
      } }, 'songJump', (v) => [start(v) + slot], (v) => Boolean(songs(v)[start(v) + slot]) && index(v) !== start(v) + slot,
    (v) => ({ hidden: !songs(v)[start(v) + slot] }));
  }
  const bx = 858, listTop = 422, listH = 322;
  [-1, 1].forEach((dir) => s.action({ kind: 'plate', x: bx, y: dir < 0 ? listTop + 44 : listTop + listH - 44,
    w: 76, h: 84, depth: 1.56, noMat: true, name: dir < 0 ? 'pause-up' : 'pause-down', draw: (g, w, h) => {
      soft(kit, g, w, h, false, 18); g.save(); g.translate(w / 2, h / 2 - 8); g.rotate(dir < 0 ? -Math.PI / 2 : Math.PI / 2);
      glyph(g, 'next', 0, 0, 12); g.restore(); T(g, dir < 0 ? 'Up' : 'Down', w / 2, h - 12, { size: 14, align: 'center', max: w - 8 });
    } }, 'scroll', (v) => [clamp(start(v) + dir * 5, Math.max(0, songs(v).length - 5))],
  (v) => dir < 0 ? start(v) > 0 : start(v) < songs(v).length - 5, (v) => ({ hidden: songs(v).length <= 5 })));
  s.add({ kind: 'plate', x: bx, y: listTop + listH / 2, w: 76, h: 40, depth: 1.58, noMat: true, name: 'pause-range',
    draw: (g, w, h) => T(g, `${start(s.view) + 1}–${Math.min(songs(s.view).length, start(s.view) + 5)}`, w / 2, h / 2 + 6,
      { size: 14, weight: 400, align: 'center', color: SOFT, max: w - 4 }) }, (v) => ({ hidden: songs(v).length <= 5 }));
  const col = [['resume', 'Resume', 'resume', true], ['restart', 'Restart song', 'restart'], ['calibrate', 'Calibrate', 'calibrate'],
    ...(view.xr ? [['recenter', 'Recenter', 'recenter'], ['exitvr', 'Exit VR', 'exitVr']] : [['fullscreen', 'Fullscreen', 'fullscreen']]),
    ['quit', 'Exit workout', 'end']];
  col.forEach(([icon, label, action, accent], i) => s.action({ kind: 'pill', x: 1150, y: 200 + i * 84,
    w: 300, h: 64, icon, label, accent, size: 22, name: 'pause-' + icon }, action));
  [['music', 'Music'], ['sfx', 'Sound effects']].forEach(([key, label], j) => s.action({ kind: 'pill', x: 1150,
    y: 200 + (col.length + j) * 84 + 12, w: 300, h: 64, depth: 1.75, name: 'vol-' + key, draw: (g, w, h) => {
      T(g, label, 24, h / 2 + 6, { size: 17, max: 120 });
      const volume = s.view.volume?.[key];
      if (!known(volume)) { T(g, '—', w - 24, h / 2 + 6, { size: 17, align: 'right' }); return; }
      for (let k = 0; k < 10; k++) { rr(g, 150 + k * 13, h / 2 - 9, 9, 18, 3); g.fillStyle = k < volume ? C.lagoon : tint(C.ink, 0.15); g.fill(); }
    } }, 'volume', (v) => [key, v.volume[key] >= 10 ? 0 : Math.min(10, v.volume[key] + 2)],
  (v) => known(v.volume?.[key]) && v.volume[key] <= 10));
  return s;
}

/**
 * Workout stats A only. Adds {nextSong?,lastSong?,mode:'flow'|'boxing',
 * minutesSoFar?,movesLastSong?,caloriesEstimate?,remainingSec?,countdownDurationSec?,
 * countdownPaused?:boolean,nextReady?:boolean,completionText?:string}. No default countdown or formulas.
 * actions:{next?(),countdownPause(nextPaused:boolean),end()}.
 * Approved C4 residual: 0.1.3 shows the actual incoming initial 3-second
 * countdown, not a new rest timer. Start now is hidden without a real next
 * capability; unknown workout stats stay blank. Pause cancels the countdown
 * (remainingSec:null); Resume requests a NEW full countdown from the host,
 * never a frozen old remaining value. No countdown state is retained here.
 * C4 actual-feedback residual against810b438: host completionText replaces the
 * existing footer copy at the same coordinates; completion is never inferred.
 */
export function renderBetween(kit, view, actions) {
  const s = screen(kit, view, actions), { T, coverDisc, hairline } = kit.draw;
  const C = kit.tokens.palette, SOFT = kit.tokens.soft, W = 720, H = 460;
  s.add({ kind: 'panel', x: 800, y: 430, w: W, h: H, depth: 1.6, name: 'between-panel', draw: (g) => {
    const v = s.view, next = v.nextSong, paused = v.countdownPaused;
    T(g, 'Up next', 32, 46, { size: 18, weight: 400, color: SOFT });
    coverDisc(g, next?.coverImage, 70, 100, 36);
    T(g, next?.title ?? '—', 124, 94, { size: 28, max: 330 });
    T(g, next ? [next.artist, next.length ?? (known(next.durationSec) ? time(next.durationSec) : null)].filter(Boolean).join(' · ') : '—',
      124, 122, { size: 17, weight: 400, max: 330 });
    const cx = W - 104, cy = 96, r = 64;
    g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = paused === true ? '#EEF2F4' : C.sun; g.fill();
    g.lineWidth = 8; g.strokeStyle = tint(C.ink, 0.12); g.beginPath(); g.arc(cx, cy, r - 4, 0, 7); g.stroke();
    if (known(v.remainingSec) && known(v.countdownDurationSec) && v.countdownDurationSec > 0) {
      const k = clamp(v.remainingSec / v.countdownDurationSec, 1);
      g.strokeStyle = C.lagoon; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, r - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); g.stroke(); g.lineCap = 'butt';
    }
    T(g, known(v.remainingSec) ? String(Math.ceil(v.remainingSec)) : '—', cx, cy + 22, { size: 60, align: 'center', max: r * 1.6 });
    T(g, v.status ?? (paused === true ? 'Paused' : paused === false && known(v.remainingSec) ? 'Starts in' : '—'), cx, cy + r + 24,
      { size: 15, weight: 400, align: 'center', color: SOFT, max: 2 * r + 30 });
    hairline(g, 26, 196, W - 52);
    T(g, index(v) === null ? 'Song —' : `Song ${index(v) + 1} of ${songs(v).length}`, 32, 232, { size: 20 });
    T(g, v.playlist?.name ?? '—', W - 32, 232, { size: 16, weight: 400, align: 'right', color: SOFT, max: 300 });
    const n = songs(v).length, dx = Math.min(30, (W - 80) / Math.max(1, n - 1));
    for (let i = 0; i < n; i++) {
      g.beginPath(); g.arc(40 + i * dx, 256, i === index(v) ? 8 : 6, 0, 7);
      g.fillStyle = completed(v, i) ? C.lagoon : i === index(v) ? C.sun : tint(C.ink, 0.12); g.fill();
      if (i === index(v)) { g.lineWidth = 1.4; g.strokeStyle = C.ink; g.stroke(); }
    }
    hairline(g, 26, 284, W - 52);
    T(g, `Last song: ${v.lastSong?.title ?? '—'}`, 32, 316, { size: 17, max: W - 310 });
    T(g, 'Stats option A · Workout', W - 32, 316, { size: 14, weight: 400, align: 'right', color: SOFT, max: 240 });
    const rows = [['Minutes so far', v.minutesSoFar], [v.mode === 'boxing' ? 'Punches this song' : v.mode === 'flow' ? 'Swings this song' : 'Moves this song', v.movesLastSong]];
    if (known(v.caloriesEstimate)) rows.push(['Calories (estimate)', v.caloriesEstimate]);
    const column = (W - 64) / rows.length;
    rows.forEach(([label, value], i) => {
      const x = 32 + i * column;
      T(g, label, x, 352, { size: 15, weight: 400, color: SOFT, max: column - 16 });
      T(g, display(value), x, 398, { size: 34, max: column - 16 });
    });
    T(g, v.completionText ?? 'Workout numbers only: no hits or misses here.', 32, H - 24, { size: 14, weight: 400, color: SOFT, max: W - 64 });
  } });
  s.action({ kind: 'pill', x: 550, y: 720, w: 220, h: 70, size: 22, name: 'between-pause' },
    'countdownPause', (v) => [!v.countdownPaused], (v) => v.countdownPaused === true || (v.countdownPaused === false && known(v.remainingSec)),
    (v) => ({ icon: v.countdownPaused === true ? 'resume' : 'pause', label: v.countdownPaused === true ? 'Resume' : 'Pause' }));
  s.action({ kind: 'pill', x: 800, y: 720, w: 240, h: 70, icon: 'play', label: 'Start now', accent: true, size: 22, name: 'between-next' },
    'next', () => [], (v) => v.nextReady === true, () => ({ hidden: typeof actions.next !== 'function' }));
  s.action({ kind: 'pill', x: 1060, y: 720, w: 240, h: 70, icon: 'quit', label: 'Exit workout', size: 22, name: 'between-exit' }, 'end');
  return s;
}
