// Home v2 RECORDINGS (Derrick Dec 6 00:30): your three recording slots, playback with a ghost comparison, a form
// feedback summary per recording and delete with confirm. The body is the kit's shared Recordings presenter
// (@aerobeat/web-ui/screens createRecordingsScreen: Saved/Playback strip, three columns or phone panes). This host owns
// the review-local fixtures, selection, delete outcome, the playback clock and the decoded "video" frame (a drawn
// stand-in figure with its gold ghost, painted into a host canvas). No camera, footage, upload, analysis or storage.
import { palette, narrowFramedScreens, strokeWidth } from '@aerobeat/web-ui/menu-kit';
import { createRecordingsScreen } from '@aerobeat/web-ui/screens';
import { homeV2State } from './screens-home-v2.js';
import { demoAction } from './demo-picker.js';
import { fmtTime } from './v2-panels.js';
import { mountScreen } from './shared-screen.js';

const ROUTE = 'home-v2-recordings';
narrowFramedScreens.add(ROUTE);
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
/** Review-local RECORDINGS state (exported for screenshot fixtures and E2E). narrowTab seeds the kit's phone panes. */
export const recordingsV2State = {
  tab: 'library', narrowTab: { library: 'summary', playback: 'watch' },
  slots: seedSlots(), selected: 0, confirm: false, playing: false, t: 0,
};
export function resetRecordingsV2() {
  Object.assign(recordingsV2State, { slots: seedSlots(), selected: 0, confirm: false, playing: false, t: 0 });
}
const current = () => recordingsV2State.slots[recordingsV2State.selected];
const used = () => recordingsV2State.slots.filter(Boolean).length;

// ---- Decoded frame: a drawn stand-in for recorded movement, with a translucent ghost -------------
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
// Two alternating canvases: the kit repaints the frame when the supplied image changes identity.
const frames = [document.createElement('canvas'), document.createElement('canvas')];
let frameTurn = 0;
/** Paint the current moment at the size of the kit's live frame box (Watch) or its Summary still (260×240). */
function frameFor(size) {
  const c = frames[frameTurn = 1 - frameTurn], g = c.getContext('2d'), { w, h } = size;
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  g.clearRect(0, 0, c.width, c.height);
  const s = recordingsV2State, t = s.tab === 'playback' ? s.t * 1.7 : 0.6, base = h - 26;
  g.fillStyle = palette.divider; g.fillRect(24, base, w - 48, 2);
  figure(g, w / 2 + h * 0.18, base, h * 0.8, t + 0.35, { alpha: 0.35, color: palette.highlight, punch: 1.1 });
  figure(g, w / 2 - h * 0.12, base, h * 0.8, t);
  return c;
}

// ---- Model: every fact formatted here; the kit only lays it out ---------------------------------
function model(frameSize) {
  const s = recordingsV2State, r = current();
  const selected = r ? {
    id: r.id, title: r.title, detail: `${r.date} · ${r.mode} · ${fmtTime(r.sec)}`, viewsLabel: r.views, scoreLabel: `Form score ${r.score}`,
    feedback: r.feedback.map(([label, rating], i) => ({ id: String(i), label, ratingLabel: RATING[rating] })),
    moments: r.moments.map(([at, detail], i) => ({ id: String(i), timeLabel: fmtTime(at), detail })),
    frame: frameFor(frameSize), positionLabel: fmtTime(s.t), durationLabel: fmtTime(r.sec), progress: r.sec ? s.t / r.sec : 0,
    playing: s.playing, watchDisabled: false, playDisabled: false, seekDisabled: false, deleteDisabled: false,
  } : null;
  return {
    capability: 'available', status: 'ready', disabled: false, tab: s.tab,
    // Slot IDs are the slot positions, so row keys stay rec-slot-0..2.
    slots: s.slots.map((slot, i) => ({ id: String(i), recordingId: slot?.id ?? null, title: slot?.title ?? `Slot ${i + 1} · Empty`,
      detail: slot ? `${slot.date} · ${slot.mode} · ${fmtTime(slot.sec)}` : 'Ready to record', selected: s.selected === i })),
    selected, slotsLabel: `${used()} of 3 slots used`,
    emptyTitle: 'Empty slot', emptyDetail: 'Turn on Form & Record in Settings, then finish a workout. Your recording and its form feedback appear here.',
    manageTitle: 'Slots', manageDetail: 'You keep three recordings. When all three are full, the oldest is replaced only after a new one finishes saving.',
    deleteConfirmation: s.confirm && r ? { title: 'Delete it?', detail: `${r.title} from ${r.date} and its form feedback are removed for good.`, confirmLabel: 'Delete recording' } : null,
    initialLibraryPanel: s.narrowTab.library, initialPlaybackPanel: s.narrowTab.playback,
  };
}

// ---- Screen ------------------------------------------------------------------------------------
let timer = null, live = null;
function stopPlayback() { clearInterval(timer); timer = null; }
function demo({ kit, nav }) {
  demoAction({ kit, name: 'rec-reset', label: 'Recordings: two filled, one empty', group: 'Recordings', onSelect: () => { resetRecordingsV2(); nav.refresh(); } });
  demoAction({ kit, name: 'rec-empty', label: 'Recordings: all slots empty', group: 'Recordings', onSelect: () => {
    Object.assign(recordingsV2State, { slots: [null, null, null], selected: 0, confirm: false, playing: false, t: 0, tab: 'library' }); nav.refresh(); } });
}
function build(ctx) {
  const { kit, nav } = ctx, s = recordingsV2State;
  stopPlayback();
  homeV2State.panel = 'recordings';
  if (!['library', 'playback'].includes(s.tab)) s.tab = 'library';
  demo(ctx);
  // The frame box comes from the kit's own laid-out Watch frame; Summary shows a fixed 260×240 still.
  const frameSize = () => {
    const box = s.tab === 'playback' && [...kit.items].find(i => i.alive && !i.removing && i.key === 'rec-frame');
    return box ? { w: box.w, h: box.h } : { w: 260, h: 240 };
  };
  const publish = () => screen.update(model(frameSize()));
  const ownsRecording = id => current()?.id === id;
  const play = () => {
    stopPlayback();
    timer = setInterval(() => {
      const r = current();
      if (live !== screen || nav.current !== ROUTE || !s.playing || !r) { stopPlayback(); return; }
      s.t = Math.min(r.sec, s.t + 0.25);
      if (s.t >= r.sec) s.playing = false;
      publish();
    }, 100);
  };
  const screen = mountScreen(ctx, createRecordingsScreen, { model: model(frameSize()), actions: {
    selectSlot(id) { Object.assign(s, { selected: Number(id), confirm: false, playing: false, t: 0 }); publish(); },
    changeTab(tab) { Object.assign(s, { tab, confirm: false, playing: tab === 'playback' && s.playing }); publish(); publish(); },
    openPlayback(id) { if (ownsRecording(id)) { Object.assign(s, { tab: 'playback', playing: false, t: 0 }); publish(); publish(); } },
    requestDelete(id) { if (ownsRecording(id)) { s.confirm = true; publish(); } },
    cancelDelete() { s.confirm = false; publish(); },
    confirmDelete(id) { if (!ownsRecording(id)) return; stopPlayback(); s.slots[s.selected] = null; Object.assign(s, { confirm: false, playing: false, t: 0 }); publish(); },
    togglePlayback(id) {
      const r = current(); if (!ownsRecording(id)) return;
      if (s.t >= r.sec) s.t = 0;
      s.playing = !s.playing; if (s.playing) play(); else stopPlayback(); publish();
    },
    seekBy(id, seconds) { const r = current(); if (ownsRecording(id)) { s.t = Math.max(0, Math.min(r.sec, s.t + seconds)); publish(); } },
    selectMoment(id, momentId) { const r = current(); if (ownsRecording(id)) { s.t = r.moments[Number(momentId)][0]; publish(); } },
  } });
  live = screen;
  // The Watch frame box is known once the kit has laid out Playback: repaint the frame at its size.
  if (s.tab === 'playback') publish();
  if (s.playing) queueMicrotask(play);
  return screen.parts;
}
export const recordingsV2Screens = { [ROUTE]: { build, back: () => ['home-v2', { panel: 'home' }] } };
