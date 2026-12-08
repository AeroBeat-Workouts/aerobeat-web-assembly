// Home v2 RECORDINGS (Derrick Dec 6 00:30): a discussion mockup of your three recording slots,
// playback with a ghost comparison, a form feedback summary per recording and delete with
// confirm. Static review-local fixtures: no camera, footage, upload, analysis or storage.
import { palette, panelSwitcher, isNarrow, narrowFramedScreens, rowBackground, rr, strokeWidth } from '@aerobeat/web-ui/menu-kit';
import { TEXT_MIN, BODY, H3, TARGET_MIN, TARGET_GAP, onTokens } from './tokens.js';
import { homeV2State } from './screens-home-v2.js';
import { demoAction } from './demo-picker.js';
import { SIZE, BODY_TOP, BAND, COLUMNS, narrowColumn, fit, panel, plate, btn, redrawAll, subPageStrip,
  heading, prose, listRow, attach, rowCentre, listCentre, listBottom, fmtTime, divider , twoLineBaselines } from './v2-panels.js';

const ROUTE = 'home-v2-recordings';
narrowFramedScreens.add(ROUTE);
let H; // Panel height under the sub-page strip (live band; src/tokens.js).
onTokens(() => { H = BAND.bottom - BODY_TOP; });
export const RECORDING_TABS = [{ key: 'library', label: 'Saved', short: 'Saved' }, { key: 'playback', label: 'Playback', short: 'Playback' }];
const NARROW_TABS = {
  library: [{ key: 'slots', label: 'Slots' }, { key: 'summary', label: 'Summary' }, { key: 'manage', label: 'Manage' }],
  playback: [{ key: 'info', label: 'Info' }, { key: 'watch', label: 'Watch' }, { key: 'moments', label: 'Moments' }],
};
const RATING = { good: 'Looking good', work: 'Work on this' };
function seedSlots() {
  return [
    { id: 'rec-1', title: 'Harbour Sprint', date: 'Today', mode: 'Boxing', sec: 1452, views: 'Front and side', score: 86,
      feedback: [['Guard up', 'good'], ['Full extension', 'work'], ['Hips turn on hooks', 'good']],
      moments: [[42, 'Guard dropped after a hook'], [318, 'Short jabs in the chorus'], [905, 'Strong, even rhythm']] },
    { id: 'rec-2', title: 'Glass Garden', date: 'Dec 3', mode: 'Flow', sec: 1980, views: 'Front only', score: 78,
      feedback: [['Smooth, wide arcs', 'good'], ['Relaxed shoulders', 'work'], ['Soft knees', 'work']],
      moments: [[96, 'Shoulders lifted on fast arcs'], [640, 'Wide, even sweeps'], [1510, 'Knees locked on low reaches']] },
    null,
  ];
}
/** Review-local RECORDINGS state (exported for screenshot fixtures and E2E). */
export const recordingsV2State = {
  tab: 'library', narrowTab: { library: 'summary', playback: 'watch' },
  slots: seedSlots(), selected: 0, confirm: false, playing: false, t: 0,
};
export function resetRecordingsV2() {
  Object.assign(recordingsV2State, { slots: seedSlots(), selected: 0, confirm: false, playing: false, t: 0 });
}
const current = () => recordingsV2State.slots[recordingsV2State.selected];
const used = () => recordingsV2State.slots.filter(Boolean).length;

// ---- Figure: a drawn stand-in for recorded movement, with a translucent ghost -----------------
function figure(g, cx, base, h, t, { alpha = 1, color = palette.text, punch = 1 } = {}) {
  g.save(); g.globalAlpha = alpha; g.strokeStyle = color; g.fillStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = strokeWidth(Math.max(4, h * 0.045));
  const u = h / 10, head = base - 9 * u, neck = base - 7.9 * u, hip = base - 4.2 * u, sway = Math.sin(t * 2.4) * u * 0.25;
  g.beginPath(); g.arc(cx + sway, head, u * 0.95, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(cx + sway, neck); g.lineTo(cx, hip); g.stroke();
  const legs = [[-1, 0], [1, Math.PI]];
  for (const [side, phase] of legs) {
    g.beginPath(); g.moveTo(cx, hip); g.lineTo(cx + side * u * 1.1, base - 2.1 * u + Math.sin(t * 2.4 + phase) * u * 0.15); g.lineTo(cx + side * u * 1.5, base); g.stroke();
  }
  for (const [side, phase] of legs) {
    const reach = Math.max(0, Math.sin(t * 3.1 + phase)) * punch;
    const sx = cx + sway + side * u * 1.05, sy = neck + u * 0.35;
    const hx = sx + side * u * (0.9 + reach * 1.9), hy = sy - u * (0.2 + reach * 0.9);
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + side * u * 0.9, sy + u * 1.1 - reach * u * 0.9); g.lineTo(hx, hy); g.stroke();
    g.beginPath(); g.arc(hx, hy, u * 0.35, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}
function stage(g, x, y, w, h, t, ghost = true) {
  rr(g, x, y, w, h, 16); g.fillStyle = palette.rowFill; g.fill();
  g.fillStyle = palette.divider; g.fillRect(x + 24, y + h - 26, w - 48, 2);
  if (ghost) figure(g, x + w / 2 + h * 0.18, y + h - 26, h * 0.8, t + 0.35, { alpha: 0.35, color: palette.highlight, punch: 1.1 });
  figure(g, x + w / 2 - h * 0.12, y + h - 26, h * 0.8, t);
}

// ---- Library -----------------------------------------------------------------------------------
function slotsPanel(ctx, x, w, views) {
  const { kit, menu } = ctx, s = recordingsV2State, inner = w - SIZE.inner * 2;
  const owner = panel(kit, 'rec-slots', x, BODY_TOP, w, H, (g, W) => {
    heading(g, W, 'Recordings');
    prose(g, `${used()} of 3 slots used`, SIZE.inner, listBottom(0, 3) + TARGET_GAP + TEXT_MIN, W - SIZE.inner * 2, { limit: 1 });
  });
  const rows = s.slots.map((_, i) => listRow(kit, `rec-slot-${i}`, x, listCentre(BODY_TOP, i), inner, {
    title: () => s.slots[i]?.title ?? `Slot ${i + 1} · Empty`,
    detail: () => s.slots[i] ? `${s.slots[i].date} · ${s.slots[i].mode} · ${fmtTime(s.slots[i].sec)}` : 'Ready to record',
    selected: () => s.selected === i }, () => { Object.assign(s, { selected: i, confirm: false, playing: false, t: 0 }); refresh(menu, views); }));
  views.slots = [owner, ...rows];
  return views.slots;
}
function summaryPanel(ctx, x, w, views) {
  const { kit, menu, nav } = ctx, s = recordingsV2State, inner = w - SIZE.inner * 2, narrow = w < 700;
  const owner = panel(kit, 'rec-summary', x, BODY_TOP, w, H, (g, W) => {
    const r = current();
    if (!r) {
      heading(g, W, 'Empty slot', 'Nothing recorded here yet');
      prose(g, 'Turn on Form & Record in Settings, then finish a workout. Your recording and its form feedback appear here.', SIZE.inner, 150, W - SIZE.inner * 2, { size: BODY, limit: 5, color: palette.text });
      return;
    }
    heading(g, W, r.title, `${r.date} · ${r.mode} · ${fmtTime(r.sec)} · ${r.views}`);
    const stageW = narrow ? 0 : 260;
    if (stageW) stage(g, SIZE.inner, 116, stageW, 240, 0.6);
    const left = SIZE.inner + (stageW ? stageW + 28 : 0), room = W - left - SIZE.inner;
    fit(g, `Form score ${r.score}`, left, 140, BODY, room, { color: palette.highlight });
    r.feedback.forEach(([label, rating], i) => {
      const y = 192 + i * 64;
      fit(g, label, left, y, BODY, room);
      fit(g, RATING[rating], left, y + 27, TEXT_MIN, room, { weight: 400, color: rating === 'good' ? palette.highlight : palette.mutedText });
    });
  });
  // At the panel's inner bottom: row 3 ran over the third feedback line and the stage (overlap check, Dec 7).
  const watch = attach(menu, btn(kit, 'rec-watch', x, BODY_TOP + H - SIZE.inner - TARGET_MIN / 2, inner, TARGET_MIN, 'Watch recording', () => {
    Object.assign(s, { tab: 'playback', playing: false, t: 0 }); nav.refresh();
  }, { primary: true, icon: 'play' }), { hidden: () => !current() });
  views.summary = [owner, watch];
  return views.summary;
}
function managePanel(ctx, x, w, views) {
  const { kit, menu } = ctx, s = recordingsV2State, inner = w - SIZE.inner * 2;
  const owner = panel(kit, 'rec-manage', x, BODY_TOP, w, H, (g, W) => {
    const r = current();
    if (s.confirm && r) {
      heading(g, W, 'Delete it?');
      prose(g, `${r.title} from ${r.date} and its form feedback are removed for good.`, SIZE.inner, 108, W - SIZE.inner * 2, { size: BODY, limit: 4, color: palette.text });
      return;
    }
    heading(g, W, 'Slots');
    prose(g, 'You keep three recordings. When all three are full, the oldest is replaced only after a new one finishes saving.', SIZE.inner, 104, W - SIZE.inner * 2, { limit: 6 });
  });
  // The panel's actions sit on its inner bottom, level with Watch recording (critic r1 193: Delete floated mid-panel).
  const bottomY = BODY_TOP + H - SIZE.inner - TARGET_MIN / 2;
  const del = attach(menu, btn(kit, 'rec-delete', x, bottomY, inner, TARGET_MIN, 'Delete', () => { s.confirm = true; refresh(menu, views); }),
    { hidden: () => !current() || s.confirm });
  const cancel = attach(menu, btn(kit, 'rec-delete-cancel', x, bottomY - TARGET_MIN - TARGET_GAP, inner, TARGET_MIN, 'Keep it', () => { s.confirm = false; refresh(menu, views); }),
    { hidden: () => !s.confirm });
  const yes = attach(menu, btn(kit, 'rec-delete-confirm', x, bottomY, inner, TARGET_MIN, 'Delete recording', () => {
    s.slots[s.selected] = null; Object.assign(s, { confirm: false, playing: false, t: 0 }); refresh(menu, views);
  }, { primary: true }), { hidden: () => !s.confirm });
  views.manage = [owner, del, cancel, yes];
  return views.manage;
}

// ---- Playback ----------------------------------------------------------------------------------
let timer = null;
function stopPlayback() { clearInterval(timer); timer = null; }
function play(menu, views) {
  stopPlayback();
  timer = setInterval(() => {
    const s = recordingsV2State, r = current();
    if (!views.watch?.[0]?.alive || !s.playing || !r) { stopPlayback(); return; }
    s.t = Math.min(r.sec, s.t + 0.25);
    if (s.t >= r.sec) s.playing = false;
    redrawAll(menu, views.watch);
  }, 100);
}
function infoPanel(ctx, x, w, views) {
  const { kit, menu, nav } = ctx, s = recordingsV2State, inner = w - SIZE.inner * 2;
  const owner = panel(kit, 'rec-info', x, BODY_TOP, w, H, (g, W) => {
    const r = current();
    heading(g, W, 'Details');
    if (!r) { prose(g, 'This slot is empty.', SIZE.inner, 108, W - SIZE.inner * 2, { size: BODY, color: palette.text }); return; }
    fit(g, r.title, SIZE.inner, 122, BODY, W - SIZE.inner * 2);
    fit(g, `${r.date} · ${r.mode}`, SIZE.inner, 156, TEXT_MIN, W - SIZE.inner * 2, { weight: 400, color: palette.mutedText });
    fit(g, r.views, SIZE.inner, 186, TEXT_MIN, W - SIZE.inner * 2, { weight: 400, color: palette.mutedText });
    fit(g, `Form score ${r.score}`, SIZE.inner, 232, BODY, W - SIZE.inner * 2, { color: palette.highlight });
  });
  const library = btn(kit, 'rec-to-library', x, BODY_TOP + H - SIZE.inner - TARGET_MIN / 2, inner, TARGET_MIN, 'All saved', () => {
    Object.assign(s, { tab: 'library', playing: false }); nav.refresh();
  }, { icon: 'library' });
  views.info = [owner, library];
  return views.info;
}
const textW = (g, v, size) => { g.save(); g.font = `700 ${size}px sans-serif`; const w = g.measureText(v).width; g.restore(); return w; };
/** Player rows from the panel's inner bottom up: transport (TARGET_MIN), TARGET_GAP, scrub line (24), TARGET_GAP;
 * the stage fills what is left under the heading. Panel-local y. */
function scrubLayout(panelH) {
  const transportY = panelH - SIZE.inner - TARGET_MIN / 2, scrubY = transportY - TARGET_MIN / 2 - TARGET_GAP - 12;
  return { transportY, scrubY, stageH: Math.max(120, scrubY - 12 - TARGET_GAP - 108) };
}
function watchPanel(ctx, x, w, views) {
  const { kit, menu } = ctx, s = recordingsV2State, inner = w - SIZE.inner * 2;
  const owner = panel(kit, 'rec-player', x, BODY_TOP, w, H, (g, W) => {
    const r = current();
    if (!r) { heading(g, W, 'Nothing to play', 'Choose a recording in Saved'); return; }
    heading(g, W, r.title, 'You (white) with your best run as a ghost (gold)');
    const L = scrubLayout(H);
    stage(g, SIZE.inner, 108, W - SIZE.inner * 2, L.stageH, s.t * 1.7);
    // Scrub row (critic r1 194): times on the left/right of their own line, the bar under them, then a clear
    // TARGET_GAP before the transport row.
    const timeW = textW(g, '00:00', TEXT_MIN) + 16, track = W - SIZE.inner * 2 - timeW * 2, k = r.sec ? s.t / r.sec : 0, x0 = SIZE.inner + timeW, cy = L.scrubY;
    fit(g, fmtTime(s.t), SIZE.inner, cy + TEXT_MIN * 0.36, TEXT_MIN, timeW - 8);
    fit(g, fmtTime(r.sec), W - SIZE.inner, cy + TEXT_MIN * 0.36, TEXT_MIN, timeW - 8, { align: 'right' });
    rr(g, x0, cy - 6, track, 12, 6); g.fillStyle = palette.progressTrack; g.fill();
    rr(g, x0, cy - 6, Math.max(12, track * k), 12, 6); g.fillStyle = palette.highlight; g.fill();
    for (const [at] of r.moments) { g.beginPath(); g.arc(x0 + track * at / r.sec, cy, 7, 0, Math.PI * 2); g.fillStyle = palette.text; g.fill(); }
    g.beginPath(); g.arc(x0 + track * k, cy, 11, 0, Math.PI * 2); g.fillStyle = palette.highlight; g.fill();
  });
  const y = BODY_TOP + scrubLayout(H).transportY, step = 200 + TARGET_GAP, none = () => !current();
  const seek = d => { const r = current(); s.t = Math.max(0, Math.min(r.sec, s.t + d)); redrawAll(menu, views.watch); };
  const back10 = attach(menu, btn(kit, 'rec-rewind', x - step, y, 200, TARGET_MIN, '10 s', () => seek(-10), { icon: 'rewind', size: TEXT_MIN }), { disabled: none });
  const toggle = attach(menu, btn(kit, 'rec-play', x, y, 200, TARGET_MIN, 'Play', () => {
    const r = current(); if (s.t >= r.sec) s.t = 0;
    s.playing = !s.playing; if (s.playing) play(menu, views); redrawAll(menu, views.watch);
  }, { primary: true, state: () => ({ label: s.playing ? 'Pause' : 'Play', icon: s.playing ? 'pause' : 'play' }) }), { disabled: none });
  const fwd10 = attach(menu, btn(kit, 'rec-forward', x + step, y, 200, TARGET_MIN, '10 s', () => seek(10), { icon: 'skip', size: TEXT_MIN }), { disabled: none });
  views.watch = [owner, back10, toggle, fwd10];
  return views.watch;
}
function momentsPanel(ctx, x, w, views) {
  const { kit, menu } = ctx, s = recordingsV2State, inner = w - SIZE.inner * 2;
  const owner = panel(kit, 'rec-moments', x, BODY_TOP, w, H, (g, W) => {
    heading(g, W, 'Moments');
    if (current()) prose(g, 'Tap a moment to jump there', SIZE.inner, listBottom(0, 3) + TARGET_GAP + TEXT_MIN, W - SIZE.inner * 2, { limit: 1 });
  });
  const rows = [0, 1, 2].map(i => listRow(kit, `rec-moment-${i}`, x, listCentre(BODY_TOP, i), inner, {
    title: () => current() ? fmtTime(current().moments[i][0]) : '', detail: () => current()?.moments[i][1] ?? '',
    selected: () => Boolean(current()) && Math.abs(s.t - current().moments[i][0]) < 1, hidden: () => !current() },
  () => { s.t = current().moments[i][0]; refresh(menu, views); }));
  views.moments = [owner, ...rows];
  return views.moments;
}

// ---- Screen ------------------------------------------------------------------------------------
function refresh(menu, views) { redrawAll(menu, Object.values(views).flat()); }
const PAGES = {
  library: [['slots', slotsPanel], ['summary', summaryPanel], ['manage', managePanel]],
  playback: [['info', infoPanel], ['watch', watchPanel], ['moments', momentsPanel]],
};
function demo({ kit, nav }) {
  demoAction({ kit, name: 'rec-reset', label: 'Recordings: two filled, one empty', group: 'Recordings', onSelect: () => { resetRecordingsV2(); nav.refresh(); } });
  demoAction({ kit, name: 'rec-empty', label: 'Recordings: all slots empty', group: 'Recordings', onSelect: () => {
    Object.assign(recordingsV2State, { slots: [null, null, null], selected: 0, confirm: false, playing: false, t: 0, tab: 'library' }); nav.refresh(); } });
}
function build(ctx) {
  const { menu, nav } = ctx, s = recordingsV2State, narrow = isNarrow(menu);
  stopPlayback();
  homeV2State.panel = 'recordings';
  if (!PAGES[s.tab]) s.tab = 'library';
  const views = {};
  demo(ctx);
  if (s.playing) queueMicrotask(() => play(menu, views));
  const strip = subPageStrip(ctx, { id: 'rec', tabs: RECORDING_TABS, selected: s.tab, onSelect: key => { s.tab = key; s.confirm = false; nav.refresh(); } });
  const page = PAGES[s.tab];
  if (narrow) {
    const tabs = NARROW_TABS[s.tab], { x, w } = narrowColumn();
    if (!tabs.some(t => t.key === s.narrowTab[s.tab])) s.narrowTab[s.tab] = tabs[1].key;
    const [, fn] = page.find(([key]) => key === s.narrowTab[s.tab]);
    return [...panelSwitcher(ctx, { id: 'rec', tabs, selected: s.narrowTab[s.tab], onSelect: key => { s.narrowTab[s.tab] = key; nav.refresh(); } }), ...strip, ...fn(ctx, x, w, views)];
  }
  const cols = [COLUMNS.left, COLUMNS.centre, COLUMNS.right];
  return [...strip, ...page.flatMap(([, fn], i) => fn(ctx, cols[i].x, cols[i].w, views))];
}
export const recordingsV2Screens = { [ROUTE]: { build, back: () => ['home-v2', { panel: 'home' }] } };
