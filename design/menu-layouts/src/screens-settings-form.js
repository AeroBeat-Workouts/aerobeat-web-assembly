// Design candidate only. No media, permissions, network, storage or backend calls.
// Parent registers formSettingsScreens. All fixture controls use the shared Round5 kit.
import { T, rr, palette, strokeWidth } from '@aerobeat/web-ui/menu-kit';
import { H3, TEXT_MIN, TARGET_GAP } from './tokens.js';
import { nkPage, nkInner, firstPage } from './settings-page.js';
import { demoAction } from './demo-picker.js';
import { state } from './data.js';

const setup = side => ['front:camera-a:position-1', ...(side ? ['side:camera-b:position-1'] : [])];
const workout = (id, views, cameraSetup, status = 'Ready') => ({
  id, owner: 'review-owner', title: `Workout ${id}`, views, setup: cameraSetup,
  status, partial: false, analysis: true,
});
const seed = () => [workout('03', ['Front', 'Side'], setup(true)),
  workout('02', ['Front'], setup(false)), workout('01', ['Front'], setup(false))];
export const formSettingsState = {
  account: 'paid', owner: 'review-owner', page: 'setup', fixturePage: 0,
  consent: {}, permission: { front: 'Not requested', side: 'Not requested' },
  side: false, position: 1, compare: false, slots: seed(), selected: '03',
  pending: null, view: 'Front', playing: false, deleting: false,
  recording: null, serial: 4, notice: '', fixture: 'Pro · cameras off',
};
const s = formSettingsState;
const paid = () => s.account === 'paid';
const owned = () => s.account !== 'guest' ? s.slots.filter(w => w.owner === s.owner) : [];
const actualSetup = () => setup(s.side).map(v => v.replace('position-1', `position-${s.position}`));
const matches = () => !!owned()[0] && JSON.stringify(actualSetup()) === JSON.stringify(owned()[0].setup);
const consentKey = role => `${s.owner}:${role}`;
const enabled = role => !!s.consent[consentKey(role)] && s.permission[role] === 'Allowed';
const canPlay = () => paid() && enabled('front') && (!s.side || enabled('side'));
const elapsed = () => s.recording ? Math.floor((Date.now() - s.recording.started) / 1000) + s.recording.offset : 0;
const clock = sec => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
// Common kit pages (settings-page.js) at the VR legibility tokens. Every capture state keeps its keys; dense
// sub-views page whole rows behind the kit chevrons instead of shrinking text.
const btn = (prefix, id, label, onSelect, extra = {}) => ({ name: `${prefix}-${id}`, label, onSelect, ...extra });
const back = (sub, onSelect) => ({ sub, onSelect });
function resetCapture() {
  s.consent = {}; s.permission = { front: 'Not requested', side: 'Not requested' };
  s.compare = false; s.playing = false; s.recording = null; s.pending = null; s.deleting = false;
}
function start(nav, source) {
  if (state.input === 'mouse') return nav.go('settings-form-recording');
  if (!canPlay()) { s.notice = 'New capture requires Pro, explicit Enable and allowed Front (plus Side if selected).'; nav.refresh(); return; }
  s.recording = { started: Date.now(), offset: 0, paused: false, gap: false, source,
    setup: actualSetup(), views: s.side ? ['Front', 'Side'] : ['Front'], compare: s.compare && matches(), unavailable: false };
  s.pending = null; s.playing = false; nav.go('settings-form-recording');
}
function end(nav, reason = 'Ended explicitly') {
  if (s.recording) {
    const r = s.recording;
    s.pending = { id: `new-${s.serial++}`, title: 'New workout', owner: s.owner,
      views: r.unavailable ? ['Front'] : [...r.views], setup: [...r.setup],
      status: 'Uploading', partial: r.unavailable, analysis: !r.unavailable,
      duration: elapsed(), reason, compare: r.compare, finalized: false };
    s.recording = null; s.view = 'Front'; s.playing = false;
  }
  nav.go('settings-form-feedback');
}
function finalize(status) {
  if (!s.pending) return;
  s.pending.status = status;
  // Replacement is atomic in this in-memory mock, only after successful durable-finalization simulation.
  if (status === 'Ready' && !s.pending.finalized) {
    s.pending.finalized = true;
    s.slots = [s.pending, ...s.slots.filter(w => w.id !== s.pending.id)].slice(0, 3);
    s.selected = s.pending.id;
  }
}
const FRAME_H = 160;
/** One camera framing sample: a row-filled plate with the upper-body guide (not a camera feed). */
function framing(kit, role, x, top, w) {
  return kit.add({ kind: 'plate', noMat: true, name: `settings-form-preview-${role.toLowerCase()}`, x, y: top + FRAME_H / 2, w, h: FRAME_H, depth: 1.72, draw: (g, W, H) => {
    rr(g, 0, 0, W, H, 16); g.fillStyle = palette.rowFill; g.fill();
    T(g, `${role} camera`, 24, 50, { size: H3, color: palette.text, max: W - 48 });
    const cx = W * 0.72;
    rr(g, cx - 70, 18, 140, 84, 12); g.strokeStyle = palette.text; g.lineWidth = strokeWidth(3); g.stroke();
    g.setLineDash([7, 6]); g.strokeRect(cx - 50, 32, 100, 56); g.setLineDash([]);
    T(g, 'Upper body only · knees not tracked', 24, 140, { size: TEXT_MIN, weight: 400, color: palette.mutedText, max: W - 48 });
  } });
}
function form(ctx) {
  const { kit, nav } = ctx;
  const p = 'settings-form';
  fixtureControls(kit, nav);
  if (s.page === 'fixtures') s.page = 'setup';
  const tabs = [{ key: 'setup', label: 'Camera setup' }, { key: 'workouts', label: '3 workout slots' }];
  const page = rows => nkPage(ctx, { prefix: p, title: 'Form Tips + Record · Pro', shortTitle: 'Form Tips + Record', tabs, tab: s.page,
    onTab: key => { s.page = key; firstPage(nav); }, rows, back: back('Home', () => nav.go('home-v2', { panel: 'settings' })) }).parts;
  if (s.page === 'workouts') {
    const rows = [{ key: `${p}-retention`, title: 'Three owned workout slots · newest first.', detail: [
      'A finalized new save replaces the oldest.',
      'Uploading / Processing is pending, not a fourth slot. Failed upload keeps all old workouts.'] }];
    for (let i = 0; i < 3; i++) {
      const w = owned()[i];
      rows.push({ plain: true, choices: [btn(p, `slot-${i + 1}`, w ? `${i + 1} · ${w.title} · ${w.status}` : `${i + 1} · Empty`,
        () => { if (w) { s.selected = w.id; s.pending = null; s.view = w.views[0]; s.playing = false; s.deleting = false; nav.go('settings-form-feedback'); } }, { disabled: !w, w: 'full' })] });
    }
    return page(rows);
  }
  // Camera preview sub-view: framing samples, then explicit Play from camera or headset.
  if (s.preview) {
    const roles = ['Front', ...(s.side ? ['Side'] : [])];
    return page([
      // Side by side when each sample keeps its 440-wide copy on one line; otherwise one per row.
      ...(roles.length * 440 + TARGET_GAP <= nkInner(ctx.menu) ? [roles] : roles.map(r => [r])).map(group => ({ custom: { h: () => FRAME_H, make: (left, top, W) => {
        const w = (W - TARGET_GAP * (group.length - 1)) / group.length;
        return group.map((role, i) => framing(kit, role, left + w / 2 + i * (w + TARGET_GAP), top, w));
      } } })),
      { key: `${p}-preview-help`, title: 'Front required · Side optional', detail: [
        'Maximum two cameras, each enabled by this same account.', 'Knee strikes use an overhead two-hand grab.'],
      choices: [btn(p, 'play-camera', 'Play from camera', () => start(nav, 'camera'), { disabled: !canPlay(), accent: canPlay() }),
        btn(p, 'play-headset', 'Play from headset', () => start(nav, 'headset'), { disabled: !canPlay() }),
        btn(p, 'edit-setup', 'Edit setup', () => { s.preview = false; firstPage(nav); })] },
    ]);
  }
  const roles = ['front', ...(s.side ? ['side'] : [])];
  roles.forEach(role => demoAction({ kit, name: `${p}-permission-${role}`, group: 'Camera permission', label: `Form Tips · ${role === 'front' ? 'Front' : 'Side'} camera · ${s.permission[role] === 'Allowed' ? 'Deny permission' : 'Allow permission'}`,
    onSelect: () => { if (!paid() || !s.consent[consentKey(role)]) return;
      s.permission[role] = s.permission[role] === 'Allowed' ? 'Denied' : 'Allowed'; nav.refresh(); } }));
  return page([
    { key: `${p}-consent-copy`,
      title: `${s.account === 'paid' ? 'Pro Athlete' : s.account === 'downgraded' ? 'Free Athlete' : s.account === 'guest' ? 'Guest' : 'Free Athlete'} · ${paid() ? 'Recording available' : 'Recording requires Pro'}`,
      detail: [s.account === 'downgraded' ? 'Keep viewing and deleting your clips.' : s.account === 'guest' ? 'No saved clips.' : '',
        'Enable each camera to record. Your browser controls camera permission.', 'Cameras stay off until you enable them.'],
      choices: [btn(p, 'preview', 'Preview cameras', () => { s.preview = true; firstPage(nav); })] },
    ...roles.map(role => ({ key: `${p}-camera-${role}`, title: `${role === 'front' ? 'Front' : 'Side'} camera: ${s.permission[role]}`,
      choices: [btn(p, `enable-${role}`, `${s.consent[consentKey(role)] ? 'Disable' : 'Enable'} ${role} camera${paid() ? '' : ' · Pro required'}`, () => {
        s.consent[consentKey(role)] = !s.consent[consentKey(role)]; s.compare = false; nav.refresh();
      }, { disabled: !paid(), accent: !!s.consent[consentKey(role)] })] })),
    { key: s.side ? `${p}-two-cameras` : `${p}-one-camera`,
      title: s.side ? 'Two cameras: Front and optional Side.' : 'One camera: Front only. Add Side for a second view.',
      detail: [{ text: s.notice || 'Record up to 60 minutes per workout.', color: s.notice ? 'text' : 'muted' }],
      choices: [btn(p, 'toggle-side', s.side ? 'Remove optional Side' : 'Add optional Side', () => {
        s.side = !s.side; s.compare = false; s.consent[consentKey('side')] = false; s.permission.side = 'Not requested'; nav.refresh();
      }, { disabled: !paid() }),
      btn(p, 'same-setup', `Same setup: ${s.compare ? 'ON' : 'OFF'} · ${matches() ? 'matches latest' : 'does not match'}`,
        () => { s.compare = !s.compare && matches(); nav.refresh(); }, { disabled: !paid() || !matches() })] },
  ]);
}
function recording(ctx) {
  const { kit, nav, menu } = ctx;
  const p = 'settings-form-recording';
  fixtureControls(kit, nav);
  const page = rows => nkPage(ctx, { prefix: p, title: 'Form Tips + Record · whole playlist', shortTitle: 'Recording', rows, back: back('End → Feedback', () => end(nav)) }).parts;
  const r = s.recording;
  if (!r) return page([{ key: `${p}-not-active`, title: 'Recording is not active. No implicit resume.',
    detail: ['Back opens Feedback; start a new capture explicitly from setup.'] }]);
  // The REC row redraws in place each second (draw-time title); no media work or interval.
  const parts = page([
    { key: `${p}-rec`, titleSize: H3,
      title: () => `${r.unavailable ? 'REC · PARTIAL / UNAVAILABLE' : 'REC'}  ${clock(elapsed())} / 60:00`,
      detail: [`${r.paused ? 'Playlist paused · recording continues' : r.gap ? 'Between songs · recording continues' : 'Playlist running'} · elapsed time continues`] },
    { key: `${p}-scope`, title: `${r.views.join(' + ')} · started from ${r.source}`, detail: [
      'Entire playlist, including gaps.',
      r.unavailable ? 'Recording unavailable; you can continue your workout.' : 'Recording continues while the playlist is paused.',
      'Recording ends automatically at 60 minutes.'],
    choices: [btn(p, 'pause-resume', r.paused ? 'Resume playlist' : 'Pause playlist', () => { r.paused = !r.paused; nav.refresh(); }),
      btn(p, 'end', 'End · whole playlist', () => end(nav), { accent: true })] },
    { plain: true, choices: [btn(p, 'camera-stop', 'Stop from camera', () => end(nav, 'Stopped from camera'))] },
  ]);
  const timer = parts.find(it => it.key === `${p}-rec`);
  // One owned listener; removed on screen transition/refresh.
  let second = elapsed();
  const tick = () => {
    if (!timer || timer.removing || !timer.alive || nav.current !== 'settings-form-recording') { menu?.app.off('update', tick); return; }
    if (elapsed() >= 3600) { end(nav, '60-minute design bound reached'); return; }
    if (elapsed() !== second) { second = elapsed(); timer.redraw(); }
  };
  menu?.app.on('update', tick);
  demoAction({ kit, name: `${p}-mock-gap`, label: r.gap ? 'Recording · Next song starts' : 'Recording · Between songs',
    onSelect: () => { r.gap = !r.gap; nav.refresh(); } });
  demoAction({ kit, name: `${p}-mock-natural`, label: 'Recording · Playlist finishes',
    onSelect: () => end(nav, 'Natural playlist completion') });
  demoAction({ kit, name: `${p}-mock-limit`, label: 'Recording · 60-minute limit reached',
    onSelect: () => { r.offset = 3600; end(nav, '60-minute limit reached'); } });
  return parts;
}
function feedback(ctx) {
  const { kit, nav } = ctx;
  // Entering Feedback from declared recording Back ends the capture; querying Back is pure.
  if (s.recording) end({ go: () => {} }, 'Back ended playlist');
  const p = 'settings-form-feedback';
  fixtureControls(kit, nav);
  const page = rows => nkPage(ctx, { prefix: p, title: 'Private workout feedback', rows,
    back: back('Home', () => { s.playing = false; nav.go('home-v2', { panel: 'settings' }); }) }).parts;
  const w = s.account === 'guest' ? null : s.pending ?? owned().find(v => v.id === s.selected);
  if (!w) return page([{ key: `${p}-empty`, title: 'No selected owned workout.', detail: ['Use Camera setup → 3 workout slots. Nothing resumes automatically.'] }]);
  const saved = owned().some(v => v.id === w.id);
  demoAction({ kit, name: `${p}-refresh`, label: 'Feedback · Advance upload or processing', onSelect: () => {
    if (s.pending?.status === 'Uploading') finalize('Processing');
    else if (s.pending?.status === 'Processing') finalize('Ready');
    s.notice = ''; nav.refresh();
  } });
  return page([
    { key: `${p}-status`, title: `${w.title} · ${w.status}${saved ? ' · Saved' : ''}`, detail: [
      saved ? '' : 'Your earlier workouts are kept.',
      w.partial ? 'Partial capture · Side missing. Only known available Front can be shown.' : `${w.views.join(' + ')} ${saved ? 'saved views' : 'capture views · playback waits for finalization'}`,
      { text: !w.analysis || w.status !== 'Ready' ? 'Form tips unavailable.' : 'Your workout is ready to view.', color: 'text' }] },
    { key: `${p}-player`, title: saved ? `${s.view} camera · ${s.playing ? 'Playing' : 'Paused'}` : 'Playback will be available when it is ready.',
      detail: [saved ? '' : 'Your workout is uploading or processing.'],
      choices: [...['Front', 'Side'].map(view => btn(p, `view-${view.toLowerCase()}`, `${view}${w.views.includes(view) && saved ? '' : ' unavailable'}`,
        () => { s.view = view; s.playing = false; nav.refresh(); }, { disabled: !saved || !w.views.includes(view), accent: s.view === view && saved })),
      btn(p, 'play-pause', s.playing ? 'Pause private clip' : 'Play private clip', () => { s.playing = !s.playing; nav.refresh(); }, { disabled: !saved || !w.views.includes(s.view) })] },
    { key: `${p}-refresh-note`, title: s.notice || 'Only you can view these workouts.', titleSize: TEXT_MIN,
      detail: ['Playback and deletion stay available on Free.'],
      choices: [s.deleting ? btn(p, 'cancel-delete', 'Cancel delete', () => { s.deleting = false; nav.refresh(); })
        : btn(p, 'library', '3 workout slots', () => { s.pending = null; s.page = 'workouts'; s.playing = false; nav.go('settings-form'); }),
      btn(p, 'delete', s.deleting ? 'Confirm delete workout' : 'Delete selected workout', () => {
        if (!s.deleting) { s.deleting = true; s.playing = false; nav.refresh(); return; }
        s.slots = s.slots.filter(v => v.id !== w.id);
        if (s.pending?.id === w.id) s.pending = null;
        s.selected = null; s.deleting = false; s.playing = false; nav.refresh();
      }, { disabled: !saved })] },
  ]);
}
const FIXTURES = [
  ['Pro · cameras off', () => { resetCapture(); s.account = 'paid'; s.side = false; }],
  ['Guest · Pro locked', () => { resetCapture(); s.account = 'guest'; }],
  ['Free · Pro locked', () => { resetCapture(); s.account = 'free'; }],
  ['1 camera · allowed', () => allow(false)],
  ['2 cameras · allowed', () => allow(true)],
  ['Permission denied', () => { allow(false); s.permission.front = 'Denied'; }],
  ['3 owned slots', () => { resetCapture(); s.account = 'paid'; s.slots = seed(); s.page = 'workouts'; }],
  ['Cameras match latest workout', () => { allow(true); s.slots = seed(); s.position = 1; }],
  ['Camera positions changed', () => { allow(true); s.slots = seed(); s.position = 2; }],
  ['Uploading', () => pendingFixture('Uploading')],
  ['Processing', () => pendingFixture('Processing')],
  ['Workout saved', () => { pendingFixture('Processing'); finalize('Ready'); }],
  ['Failed upload · old kept', () => pendingFixture('Upload failed')],
  ['Partial · Side missing', () => { pendingFixture('Processing'); s.pending.views = ['Front']; s.pending.partial = true; s.pending.analysis = false; finalize('Ready'); }],
  ['Analysis unavailable', () => { pendingFixture('Processing'); s.pending.analysis = false; finalize('Ready'); }],
  ['Downgraded owner', () => { resetCapture(); s.slots = seed(); s.account = 'downgraded'; s.selected = '03'; }],
  ['Recording unavailable', () => { allow(true); s.recording = { started: Date.now(), offset: 62, paused: false, source: 'camera', views: ['Front', 'Side'], setup: actualSetup(), unavailable: true }; }],
];
function allow(side) {
  resetCapture(); s.account = 'paid'; s.side = side; s.position = 1;
  for (const role of ['front', ...(side ? ['side'] : [])]) { s.consent[consentKey(role)] = true; s.permission[role] = 'Allowed'; }
}
function pendingFixture(status) {
  resetCapture(); s.account = 'paid'; s.slots = seed();
  s.pending = { ...workout(`fixture-${s.serial++}`, ['Front', 'Side'], setup(true), status), title: 'Latest workout', finalized: false };
}
function fixtureControls(kit, nav) {
  FIXTURES.forEach(([label, apply], index) => {
    demoAction({ kit, name: `settings-form-fixture-${index}`, group: 'Form Tips + Record', label: 'Form Tips · ' + label, onSelect: () => {
      s.notice = ''; s.preview = false; s.compare = false; s.deleting = false; apply(); s.fixture = label;
      state.account = s.account === 'guest' ? 'guest' : paid() ? 'premium' : 'free';
      state.chrome?.rebuild();
      if (s.recording) { nav.go('settings-form-recording'); return; }
      if (s.pending || label === 'Downgraded owner') { s.view = 'Front'; nav.go('settings-form-feedback'); return; }
      if (label !== '3 owned slots') s.page = 'setup';
      nav.go('settings-form');
    } });
  });
}
export const formSettingsScreens = {
  'settings-form': { build: form, strip: false, back: () => ['home-v2', { panel: 'settings' }] },
  // Recording Back has End semantics, never implicit resume or a silent Home escape.
  'settings-form-recording': { build: recording, strip: false, back: () => ['settings-form-feedback', {}] },
  'settings-form-feedback': { build: feedback, strip: false, back: () => { s.playing = false; return ['home-v2', { panel: 'settings' }]; } },
};
