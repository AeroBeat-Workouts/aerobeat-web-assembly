// @ts-check
// Layouts gameplay31ef9ecb presentation; the real host owns every run/action/value.
// No mock world, notes, sign schedule, calibration owner or autonomous countdown.
// Complete update(next) replaces the view; update() retains it for framing only.
import { part, onboardingButton, homeV2Chevron, disableTarget, text, fitText, palette,
  rr, glyph, coverDisc, FONT, TEXT_MIN, BODY, H3, H2, H1,
  TARGET_MIN, TARGET_HAND, TARGET_GAP, drawCalibrationIcon } from '@aerobeat/web-ui/menu-kit';

import { lockWebcamHud } from './webcam-hud.js';

const known = n => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const time = n => known(n) ? `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}` : '—';
const display = n => known(n) ? String(n) : '';
const songs = v => v.playlist?.songs ?? [];
const index = v => Number.isInteger(v.currentIndex) && v.currentIndex >= 0 && v.currentIndex < songs(v).length ? v.currentIndex : null;
const current = v => index(v) === null ? null : songs(v)[index(v)];
const nextIndex = v => Number.isInteger(v.nextSongIndex) && v.nextSongIndex >= 0 && v.nextSongIndex < songs(v).length ? v.nextSongIndex : null;
const duration = v => known(v.durationSec) ? v.durationSec : current(v)?.durationSec;
const progress = v => known(v.positionSec) && known(duration(v)) && duration(v) > 0 ? Math.min(1, v.positionSec / duration(v)) : null;
const same = (a, b) => a.length === b.length && a.every((value, i) => Object.is(value, b[i]));
const preparationError = v => v.conversionPending === true ? 'Server conversion pending'
  : typeof v.error === 'string' && v.error ? "Couldn't load the next song." : '';
const preparationPhase = v => typeof v.loadingPhase === 'string' ? v.loadingPhase : '';
const preparing = v => v.preparing === true || Boolean(preparationError(v) || preparationPhase(v));
const byteProgress = v => v.conversionPending === true && ['queued', 'leased'].includes(v.pendingState) && known(v.pendingObservedAt)
  ? `Last seen: ${v.pendingState} · ${new Date(v.pendingObservedAt).toLocaleTimeString('en-GB', { hour12: false })}` : known(v.loadedBytes) ? `${v.loadedBytes.toLocaleString('en-US')}${known(v.totalBytes) ? ` / ${v.totalBytes.toLocaleString('en-US')}` : ''} bytes` : '';
// Only the host's explicit percentage is a percentage. Byte totals can describe
// one download rather than the entire preparation operation; do not invent one.
const preparationPercent = v => known(v.progressPercent) && v.progressPercent <= 100 ? v.progressPercent : null;
const preparationState = v => v.conversionPending === true ? 'pending' : preparationError(v) ? 'error' : preparing(v) ? 'loading' : v.nextReady === true ? 'ready' : 'unknown';
const volume = (v, key) => known(v.volume?.[key]) && v.volume[key] <= 10 ? v.volume[key] : null;

function progressBar(g, x, y, w, h, fraction, muted = false) {
  rr(g, x, y, w, h, h / 2); g.fillStyle = palette.progressTrack; g.fill();
  if (fraction !== null && fraction > 0) {
    g.save(); rr(g, x, y, w, h, h / 2); g.clip();
    g.fillStyle = muted ? palette.disabled : palette.highlight;
    g.fillRect(x, y, w * fraction, h); g.restore();
  }
}

// Initial metadata and decoration are composed BEFORE the real kit's eager add.
// Binding stamps contain only visible primitives and image references, not views.
function screen(kit, initial, actions, build, shape = () => null) {
  let view = initial ?? {}, removed = false, generation = 0, signature;
  const parts = [], bindings = [];
  const s = {
    parts, get view() { return view; },
    track(p, values, patch = () => ({})) {
      const state = patch(view), changed = Object.entries(state).some(([key, value]) => !Object.is(p[key], value));
      Object.assign(p, state);
      if (Object.hasOwn(state, 'disabled')) disableTarget(kit.menu, p, state.disabled);
      bindings.push({ p, values, patch, stamp: [...values(view), ...Object.values(state)] });
      if (changed) p.redraw();
      parts.push(p); return p;
    },
    add(spec, draw, values, patch = () => ({})) {
      return s.track(part(kit, spec.name, spec.x, spec.y, spec.w, spec.h, draw, null, { ...spec, ...patch(view) }), values, patch);
    },
    action(spec, name, args = () => [], enabled = () => true, patch = () => ({}), values = () => [], allowBusy = () => false) {
      const owner = generation, actionName = v => typeof name === 'function' ? name(v) : name;
      const state = v => {
        const extra = patch(v), key = actionName(v);
        return { ...extra, sub: v.unavailable?.[key], disabled: Boolean(extra.hidden || (v.busy && !allowBusy(v)) || v.unavailable?.[key] || typeof actions[key] !== 'function' || !enabled(v)) };
      };
      const select = () => {
        if (!removed && owner === generation && !state(view).disabled) return actions[actionName(view)](...args(view));
      };
      const buttonPatch = v => {
        const current = state(v);
        return { label: spec.label, icon: spec.icon, ...current, obLabel: patch(v).label ?? spec.label, obEnabled: !current.disabled };
      };
      const initial = buttonPatch(view);
      let p;
      if (spec.draw) {
        const { draw, ...extra } = spec;
        p = part(kit, spec.name, spec.x, spec.y, spec.w, spec.h, draw, select,
          { ...extra, noMat: spec.noMat ?? true, ...initial });
      } else {
        const buttonKit = { menu: kit.menu, add(options) {
          return kit.add({ ...options, ...initial, w: spec.w, h: spec.h, draw(g, W, H, item) {
            options.draw(g, W, H, item);
            if (spec.chevron) return;
            const ink = item.disabled ? palette.disabled : spec.accent ? palette.ctaText : palette.text;
            if (item.icon && !spec.icon) glyph(g, item.icon, 30, H / 2, 9, ink);
            if (item.sub) text(g, item.sub, W / 2, H - 5, { size: TEXT_MIN, weight: 400, align: 'center', color: palette.mutedText, max: W - 16 });
          } });
        } };
        p = spec.chevron ? homeV2Chevron({ kit: buttonKit, menu: kit.menu }, spec.name, spec.x, spec.y, spec.chevron, initial.disabled, select)
          : onboardingButton(buttonKit, spec.name, spec.x, spec.y, spec.w, spec.h,
            spec.label ?? '', select, { primary: Boolean(spec.accent), icon: spec.icon ?? null, labelSize: spec.labelSize ?? TEXT_MIN, fit: Boolean(spec.fit), enabled: initial.obEnabled, depth: spec.depth ?? 1.69 });
      }
      return s.track(p, values, buttonPatch);
    },
    update(next) {
      if (removed) return;
      view = next ?? view;
      if (!Object.is(signature, shape(view))) {
        generation++; for (const p of parts) kit.remove(p);
        parts.length = 0; bindings.length = 0; build(s); signature = shape(view); kit.reveal(parts, { delay: 0 });
        return;
      }
      for (const binding of bindings) {
        const { p, values, patch } = binding, state = patch(view), stamp = [...values(view), ...Object.values(state)];
        if (same(binding.stamp, stamp)) continue;
        binding.stamp = stamp; Object.assign(p, state);
        if (Object.hasOwn(state, 'disabled')) disableTarget(kit.menu, p, state.disabled);
        p.redraw();
      }
    },
    reveal(options) { if (!removed) kit.reveal(parts, options); },
    remove() {
      if (removed) return; removed = true; generation++;
      for (const p of parts) kit.remove(p);
      parts.length = 0; bindings.length = 0;
    },
  };
  build(s); signature = shape(view); return s;
}

// New intents nextSong/recalibrate require strict matching capabilities and actual
// handlers. The host implements shared calibration -> back to Pause and confirms
// Exit. The shared utility bar alone owns Fullscreen/Exit VR; no local duplicates.
export function renderPausedV2(kit, view, actions = {}) {
  return screen(kit, view, actions, s => {
    // Layouts813 confirmed this intentional900x650 fit: compact110px header,
    // four94px rows/25px gaps and412.5px columns. This is not a golden approval.
    const W = 900, H = 650, X = 800, Y = 523, TOP = Y - H / 2, GAP = TARGET_GAP;
    const cellW = (W - 3 * GAP) / 2, left = X - W / 2 + GAP;
    const colX = i => left + cellW / 2 + i * (cellW + GAP);
    const firstY = TOP + 24 + 110 + GAP + TARGET_HAND / 2;
    const secondY = firstY + TARGET_HAND + GAP;
    const audioY = secondY + TARGET_HAND + GAP;
    const exitY = audioY + TARGET_HAND + GAP;
    s.add({ name: 'pause-panel', x: X, y: Y, w: W, h: H, depth: 1.8, v2Centre: true }, g => {
      const v = s.view, song = current(v);
      coverDisc(g, song?.coverImage, 78, 79, 38);
      const nameW = text(g, v.playlist?.name ?? '—', 141, 69, { size: H2, max: 300 });
      g.save(); g.font = `700 ${TEXT_MIN}px ${FONT}`; const badgeW = g.measureText('Paused').width + 26; g.restore();
      rr(g, 141 + nameW + 14, 43, badgeW, TEXT_MIN + 16, 16); g.fillStyle = palette.cta; g.fill();
      text(g, 'Paused', 141 + nameW + 14 + badgeW / 2, 69, { size: TEXT_MIN, align: 'center', color: palette.ctaText });
      text(g, known(v.score) ? v.score.toLocaleString('en-US') : '—', W - 40, 69, { size: H1, align: 'right', max: 180 });
      text(g, [song?.title ?? '—', song?.artist].filter(Boolean).join(' · '), 141, 118, { size: BODY, max: W - 374 });
      // Actual IWER metadata at25px measured0.989/0.998° against the public1° minimum.
      // One additional pixel keeps the approved panel/field geometry and public floor unchanged.
      text(g, `${time(v.positionSec)} / ${song?.length ?? time(duration(v))}`, W - 40, 104,
        { size: TEXT_MIN + 1, weight: 400, align: 'right', max: 168 });
      text(g, index(v) === null ? 'Song —' : `Song ${index(v) + 1} of ${songs(v).length}`, W - 40, 134,
        { size: TEXT_MIN + 1, align: 'right', color: palette.mutedText, max: 168 });
      progressBar(g, 141, 137, W - 374, 8, progress(v));
      ['Music', 'SFX'].forEach((label, i) => {
        const x = GAP + i * (cellW + GAP);
        rr(g, x, audioY - TOP - TARGET_HAND / 2, cellW, TARGET_HAND, 16); g.fillStyle = palette.rowFill; g.fill();
        fitText(g, label, x + 16, audioY - TOP + BODY * 0.36, { size: BODY, minSize: TEXT_MIN, color: palette.text, max: cellW - (2 * TARGET_HAND + 2 * GAP + 52) - 16 });
      });
    }, v => { const song = current(v); return [v.playlist?.name, v.score, song?.coverImage, song?.title, song?.artist,
      time(v.positionSec), song?.length ?? time(duration(v)), progress(v), index(v), songs(v).length]; });
    [
      ['resume', 'Resume', 'resume', 'resume', () => true, true],
      ['restart', 'Restart song', 'restart', 'restart', () => true, false],
      ['next', 'Next song', 'skip', 'nextSong', v => v.canNextSong === true, false],
      ['recalibrate', 'Recalibrate', 'calibrate', 'recalibrate', v => v.canRecalibrate === true, false],
    ].forEach(([id, label, icon, action, enabled, accent], i) => s.action({ name: `pause-${id}`, x: colX(i % 2), y: i < 2 ? firstY : secondY,
      w: cellW, h: TARGET_HAND, label, icon, accent, labelSize: BODY }, action, () => [], enabled));
    ['music', 'sfx'].forEach((key, i) => {
      const end = left + i * (cellW + GAP) + cellW, valueW = 52;
      const nextX = end - TARGET_HAND / 2, valueX = end - TARGET_HAND - GAP - valueW / 2;
      const prevX = end - TARGET_HAND - 2 * GAP - valueW - TARGET_HAND / 2;
      s.add({ kind: 'plate', noMat: true, name: `pause-${key}-value`, x: valueX, y: audioY, w: valueW, h: TARGET_HAND, depth: 1.7 },
        (g, w, h) => text(g, volume(s.view, key) === null ? '—' : String(volume(s.view, key)), w / 2, h / 2 + BODY * 0.36,
          { size: BODY, align: 'center', max: w - 4 }), v => [volume(v, key)]);
      [[-2, 'prev', prevX, 'left'], [2, 'next', nextX, 'right']].forEach(([delta, id, x, chevron]) => s.action({ name: `pause-${key}-${id}`,
        x, y: audioY, w: TARGET_HAND, h: TARGET_HAND, chevron }, 'volume', v => [key, Math.max(0, Math.min(10, volume(v, key) + delta))],
      v => volume(v, key) !== null && (delta < 0 ? volume(v, key) > 0 : volume(v, key) < 10)));
    });
    s.action({ name: 'pause-exit', x: X, y: exitY, w: cellW, h: TARGET_HAND, label: 'Exit workout', icon: 'quit', labelSize: BODY }, 'end');
  });
}

// Between accepts real loadingPhase/loadedBytes/totalBytes/progressPercent/error.
// No mock percentage, phase duration or 5-second timer. A supplied native ready
// countdown is display-only; actual next/retry/skip/end stay entirely host-owned.
export function renderBetweenV2(kit, view, actions = {}) {
  const errorMode = v => Boolean(preparationError(v));
  return screen(kit, view, actions, s => {
    const W = 760, H = 650, X = 800, Y = 523, GAP = TARGET_GAP, TOP = Y - H / 2;
    s.add({ name: 'between-panel', x: X, y: Y, w: W, h: H, depth: 1.8, v2Centre: true }, g => {
      const v = s.view, next = v.nextSong, last = v.lastSong, idx = nextIndex(v);
      text(g, 'Up next', 40, 62, { size: H2, max: W - 80 });
      text(g, `${idx === null ? 'Song —' : `Song ${idx + 1} of ${songs(v).length}`} · ${v.playlist?.name ?? '—'}`, 40, 100,
        { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: W - 80 });
      rr(g, GAP, 124, W - 2 * GAP, 132, 16); g.fillStyle = palette.rowFill; g.fill();
      coverDisc(g, next?.coverImage, 96, 190, 46);
      text(g, next?.title ?? '—', 168, 182, { size: BODY, max: W - 210 });
      text(g, [next?.artist, next?.length ?? (known(next?.durationSec) ? time(next.durationSec) : '')].filter(Boolean).join(' · '), 168, 224,
        { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: W - 210 });
      if (last?.title) text(g, `Last song: ${last.title}`, 40, 440, { size: TEXT_MIN, color: palette.mutedText, max: W - 80 });
      const colW = (W - 80) / 3;
      [['Minutes so far', v.minutesSoFar], [v.mode === 'boxing' ? 'Punches' : v.mode === 'flow' ? 'Swings' : 'Moves', v.movesLastSong], ['Calories (est.)', v.caloriesEstimate]].forEach(([label, value], i) => {
        const x = 40 + i * colW;
        text(g, label, x, 480, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: colW - 16 });
        text(g, display(value), x, 528, { size: H3, max: colW - 16 });
      });
    }, v => [v.playlist?.name, nextIndex(v), songs(v).length, v.nextSong?.coverImage, v.nextSong?.title, v.nextSong?.artist,
      v.nextSong?.length, v.nextSong?.durationSec, v.lastSong?.title, v.mode, v.minutesSoFar, v.movesLastSong, v.caloriesEstimate]);
    s.add({ kind: 'plate', noMat: true, name: 'between-progress', x: X, y: 548, w: W - 2 * GAP, h: 124, depth: 1.7 }, (g, w) => {
      const v = s.view, state = preparationState(v), pct = preparationPercent(v);
      let label = preparationError(v) || preparationPhase(v);
      if (!label) label = state === 'ready' ? `Ready${v.countdownPaused === true ? ' · paused' : v.countdownPaused === false && known(v.remainingSec) ? ` · starting in ${Math.ceil(v.remainingSec)}` : ''}`
        : state === 'loading' ? 'Loading next song…' : '—';
      text(g, label, 16, 40, { size: BODY, max: w - 32 });
      text(g, byteProgress(v), 16, 80, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: w - 170 });
      text(g, pct === null ? '—' : `${Math.round(pct)}%`, w - 16, 80, { size: BODY, align: 'right', color: palette.mutedText, max: 140 });
      progressBar(g, 16, 98, w - 32, 16, pct === null ? null : pct / 100, state === 'error');
    }, v => [preparationError(v), preparationPhase(v), preparationState(v), byteProgress(v), preparationPercent(v),
      preparationState(v) === 'ready' ? v.countdownPaused : null, preparationState(v) === 'ready' ? v.remainingSec : null],
    v => ({ betweenPhase: preparationState(v), actualProgressPercent: preparationPercent(v), progressDeterminate: preparationPercent(v) !== null }));
    const y = TOP + H - GAP - TARGET_MIN / 2;
    if (errorMode(s.view)) {
      const base = (W - 4 * GAP) / 3, widths = [base - GAP, base, base + GAP];
      // Keep the full Exit label at the public font size rather than compress it
      // beside its icon. The three actions/order/25px gaps remain the reference's.
      const x = i => X - W / 2 + GAP + widths.slice(0, i).reduce((sum, w) => sum + w + GAP, 0) + widths[i] / 2;
      s.action({ name: 'between-retry', x: x(0), y, w: widths[0], h: TARGET_MIN, label: 'Retry', icon: 'restart', accent: true }, 'retry', () => [], v => v.canRetry === true,
        v => ({ label: v.conversionPending === true ? 'Check' : 'Retry' }));
      s.action({ name: 'between-skip', x: x(1), y, w: widths[1], h: TARGET_MIN, label: 'Skip song', icon: 'skip' }, 'skip', () => [], v => v.canSkip === true, () => ({}), () => [], v => v.canSkip === true);
      s.action({ name: 'between-exit', x: x(2), y, w: widths[2], h: TARGET_MIN, label: 'Exit workout', icon: 'quit' }, 'end', () => [], () => true, v => ({ label: preparing(v) ? 'Cancel' : 'Exit workout' }), () => [], v => v.canCancel === true);
    } else {
      const w = (W - 3 * GAP) / 2, x = i => X + (i ? 1 : -1) * (w + GAP) / 2;
      s.action({ name: 'between-exit', x: x(0), y, w, h: TARGET_MIN, label: 'Exit workout', icon: 'quit' }, 'end', () => [], () => true, v => ({ label: preparing(v) ? 'Cancel' : 'Exit workout' }), () => [], v => v.canCancel === true);
      s.action({ name: 'between-next', x: x(1), y, w, h: TARGET_MIN, accent: true }, v => preparing(v) ? 'skip' : 'next', () => [],
        v => preparing(v) ? v.canSkip === true : v.nextReady === true,
        v => ({ label: preparing(v) ? 'Skip song' : 'Start now', icon: preparing(v) ? 'skip' : 'play' }), () => [], v => preparing(v) && v.canSkip === true);
    }
  }, errorMode);
}

// Existing Results, migrated to the same common panel and button primitives.
// No run computation or replay policy lives here: all values/actions are host-owned.
export function renderResultsV2(kit, view, actions = {}) {
  return screen(kit, view, actions, s => {
    const W = 900, H = 650, X = 800, Y = 523, GAP = TARGET_GAP;
    s.add({ name: 'results-panel', x: X, y: Y, w: W, h: H, depth: 1.8 }, g => {
      const v = s.view;
      text(g, v.title ?? '—', 40, 66, { size: H2, max: W - 80 });
      coverDisc(g, v.coverImage, 112, 180, 64);
      text(g, v.end === 'completed' ? 'Completed' : v.end === 'stopped' ? 'Stopped' : '', 216, 150,
        { size: BODY, color: palette.mutedText, max: W - 256 });
      text(g, Number.isFinite(v.score) ? `Score ${v.score.toLocaleString('en-US')}` : 'Score —', 216, 218, { size: H1, max: W - 256 });
      if (!(v.total > 1)) text(g, `${known(v.hits) ? v.hits : '—'} hits · ${known(v.misses) ? v.misses : '—'} misses`, 40, 316,
        { size: BODY, max: W - 80 });
      if (v.total > 1) text(g, `${v.completedCount} of ${v.total} songs`, 40, 384, { size: BODY, max: W - 80 });
      if (v.friendLine) text(g, v.friendLine, 40, 452, { size: BODY, color: palette.mutedText, max: W - 80 });
    }, v => [v.title, v.coverImage, v.end, v.score, v.hits, v.misses, v.total, v.completedCount, v.friendLine]);
    const w = (W - 4 * GAP) / 3, y = Y + H / 2 - GAP - TARGET_HAND / 2;
    [['again', 'Play again', 'restart'], ['test', 'Test', 'play'], ['home', 'Back Home', 'home']].forEach(([id, label, icon], i) =>
      s.action({ name: `results-${id}`, x: X + (i - 1) * (w + GAP), y, w, h: TARGET_HAND,
        label, icon, labelSize: BODY, fit: id === 'home', accent: i === 0 }, id));
  });
}

// Confirmed3118e873 feedback animation, driven ONLY by genuine host event age.
// Unknown age is not an invented new event; no timer or mock judgement sequence.
const feedbackState = v => {
  const label = typeof v.feedback?.label === 'string' ? v.feedback.label : '';
  const age = v.feedback?.ageSec, on = Boolean(label) && known(age) && age < 0.5;
  const k = on ? Math.min(1, age / 0.12) : 1, c = 1.70158;
  const pop = 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);
  return { label, on, scale: 0.6 + 0.4 * pop, fade: !on ? 0 : age < 0.3 ? 1 : Math.max(0, 1 - (age - 0.3) / 0.2) };
};

// Optional host-bound Playing presenter. kit.ctx.rayAt is the real shared menu
// projection API: the far score plate is placed on the SAME z=-20 plane.
// Host supplies score/combo/position/duration/level/pause plus real feedback:
// {label,ageSec}. Feedback has no hit target, backing plate or generated events.
export function renderPlayingV2(kit, view, actions = {}) {
  let feedback, lastScale;
  const presented = screen(kit, view, actions, s => {
    const K = 1.6, depth = (x, y) => -20 / kit.ctx.rayAt(x, y).z;
    s.add({ name: 'hud-score', x: 800, y: 146, w: 900, h: 250, depth: depth(800, 146), order: 16, hudPlate: true }, (g, w) => {
      const v = s.view;
      text(g, 'SCORE', w / 2, 40 * K, { size: TEXT_MIN * K, align: 'center', color: palette.mutedText });
      text(g, known(v.score) ? v.score.toLocaleString('en-US') : '—', w / 2, 120 * K, { size: H1 * K * 1.5, align: 'center', max: w - 200 * K });
      const combo = known(v.combo) ? `×${v.combo}` : '—';
      g.save(); g.font = `700 ${H3}px ${FONT}`; const cw = g.measureText(combo).width + 30 * K; g.restore();
      rr(g, w - 30 * K - cw, 88 * K, cw, H3 + TEXT_MIN, (H3 + TEXT_MIN) / 2); g.fillStyle = palette.cta; g.fill();
      text(g, combo, w - 30 * K - cw / 2, 116 * K, { size: H3, align: 'center', color: palette.ctaText });
      text(g, 'Combo', w - 30 * K - cw / 2, 76 * K, { size: TEXT_MIN, align: 'center', color: palette.mutedText });
    }, v => [v.score, v.combo]);
    // Transition signs remain the genuine renderer V6 timeline, never a text plate.
    const initialFeedback = feedbackState(s.view);
    feedback = s.add({ name: 'hud-feedback', kind: 'plate', noMat: true, x: 800, y: 540, w: 620, h: 130,
      depth: -14 / kit.ctx.rayAt(800, 540).z, order: 21, hudPlate: true,
      hidden: !initialFeedback.on, fade: initialFeedback.fade }, (g, w, h, item) => {
      const label = item.feedbackLabel, color = label === 'Miss' ? palette.mutedText : label === 'Good' ? palette.text : palette.highlight;
      g.save(); g.font = `800 84px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = palette.panelFill; g.strokeText(label, w / 2, h / 2 + 30); g.restore();
      text(g, label, w / 2, h / 2 + 30, { size: 84, weight: 800, align: 'center', color, max: w - 24 });
    }, v => [feedbackState(v).label], v => ({ feedbackLabel: feedbackState(v).label }));
    // The approved world anchor is explicit, not a guessed pixel-to-height result.
    // Keep base in sync because the actual public kit animates root from this Vec3.
    feedback.base.set(0, 0.89, -14); feedback.root.setPosition(feedback.base);
    s.add({ name: 'hud-panel', x: 260, y: 650, w: 440, h: 230, depth: 1.6 }, (g, w) => {
      const v = s.view, song = current(v), idx = index(v), next = idx === null ? null : songs(v)[idx + 1];
      text(g, v.playlist?.name ?? '—', 24, 40, { size: TEXT_MIN, max: w - 190 });
      text(g, idx === null ? 'Song —' : `Song ${idx + 1} of ${songs(v).length}`, w - 24, 40, { size: TEXT_MIN, align: 'right', color: palette.mutedText, max: 150 });
      coverDisc(g, song?.coverImage, 46, 90, 22);
      text(g, song?.title ?? '—', 80, 86, { size: BODY, max: w - 104 });
      text(g, song?.artist ?? '', 80, 122, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: w - 104 });
      progressBar(g, 24, 146, w - 48, 10, progress(v));
      text(g, 'Level', 24, 188, { size: TEXT_MIN, color: palette.mutedText });
      if (Number.isInteger(v.level) && v.level >= 0 && v.level <= 5) for (let d = 0; d < 5; d++) {
        g.beginPath(); g.arc(116 + d * 24, 180, 8, 0, 7); if (d < v.level) { g.fillStyle = palette.highlight; g.fill(); }
        g.lineWidth = 1.5; g.strokeStyle = palette.disabled; g.stroke();
      } else text(g, '—', 116, 188, { size: TEXT_MIN });
      text(g, `${time(v.positionSec)} / ${song?.length ?? time(duration(v))}`, w - 24, 188,
        { size: TEXT_MIN, align: 'right', weight: 400, color: palette.mutedText, max: 160 });
      text(g, idx === null ? '' : next ? `Next: ${next.title ?? '—'}` : 'Last song', 24, 224,
        { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: w - 48 });
    }, v => { const song = current(v), idx = index(v); return [v.playlist?.name, idx, songs(v).length, song?.coverImage, song?.title, song?.artist,
      idx === null ? null : songs(v)[idx + 1]?.title, progress(v), time(v.positionSec), song?.length ?? time(duration(v)), v.level]; }, () => ({ fade: 0.55 }));
    s.action({ name: 'hud-pause', kind: 'panel', noMat: false, x: 260, y: 821, w: 440, h: TARGET_MIN, depth: 1.55,
      label: 'Pause workout', draw(g, w, h, item) {
        const ink = item.disabled ? palette.disabled : palette.text;
        if (item.webcamPause) {
          drawCalibrationIcon(g, 16, (h - 52) / 2, 52, ink);
          fitText(g, 'Hold T-pose to pause', 82, h / 2 + 8, { size: BODY, minSize: TEXT_MIN, color: ink, max: w - 98 });
          progressBar(g, 0, h - 6, w, 6, item.pauseHoldProgress);
          return;
        }
        g.save(); g.font = `700 ${BODY}px ${FONT}`; const tw = g.measureText('Pause workout').width; g.restore();
        const x = (w - tw - 36) / 2;
        glyph(g, 'pause', x + 10, h / 2, 11, ink);
        text(g, 'Pause workout', x + 36, h / 2 + 8, { size: BODY, color: ink, max: w - 60 });
      } }, 'pause', () => [], v => v.canPause === true, v => ({ fade: 0.6, webcamPause: !v.xr,
        pauseHoldProgress: known(v.pauseHoldProgress) ? Math.min(1, v.pauseHoldProgress) : 0 }));
  });
  // Age changes affect native transform/material only, never allocate/repaint a
  // texture. Seed these before any label-change draw on the next complete view.
  const syncFeedback = v => {
    if (!presented.parts.includes(feedback)) return;
    const state = feedbackState(v);
    feedback.hidden = !state.on; feedback.fade = state.fade;
    if (lastScale !== state.scale) { feedback.inner.setLocalScale(state.scale, state.scale, 1); lastScale = state.scale; }
  };
  const update = presented.update;
  presented.update = next => { syncFeedback(next ?? presented.view); update(next); };
  syncFeedback(presented.view);
  const unlockHud = !view.xr ? lockWebcamHud(kit, presented.parts.filter(p =>
    ['hud-score', 'hud-panel', 'hud-pause'].includes(p.name))) : () => {};
  const remove = presented.remove;
  presented.remove = () => { unlockHud(); remove(); };
  return presented;
}
