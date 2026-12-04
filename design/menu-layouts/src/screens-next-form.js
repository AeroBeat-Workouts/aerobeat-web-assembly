// Design candidate only. No media, permissions, network, storage or backend calls.
// Parent registers nextFormScreens. All fixture controls use the shared Round5 kit.
import { C, SOFT, T, wrapLines, rr } from './kit.js';

const setup = side => ['front:camera-a:position-1', ...(side ? ['side:camera-b:position-1'] : [])];
const workout = (id, views, cameraSetup, status = 'Ready') => ({
  id, owner: 'review-owner', title: `Mock workout ${id}`, views, setup: cameraSetup,
  status, partial: false, analysis: true,
});
const seed = () => [workout('03', ['Front', 'Side'], setup(true)),
  workout('02', ['Front'], setup(false)), workout('01', ['Front'], setup(false))];
export const nextFormState = {
  account: 'paid', owner: 'review-owner', page: 'setup', fixturePage: 0,
  consent: {}, permission: { front: 'Not requested', side: 'Not requested' },
  side: false, position: 1, compare: false, slots: seed(), selected: '03',
  pending: null, view: 'Front', playing: false, deleting: false,
  recording: null, serial: 4, notice: '', fixture: 'Paid · consent OFF',
};
const s = nextFormState;
const paid = () => s.account === 'paid';
const owned = () => s.account !== 'guest' ? s.slots.filter(w => w.owner === s.owner) : [];
const actualSetup = () => setup(s.side).map(v => v.replace('position-1', `position-${s.position}`));
const matches = () => !!owned()[0] && JSON.stringify(actualSetup()) === JSON.stringify(owned()[0].setup);
const consentKey = role => `${s.owner}:${role}`;
const enabled = role => !!s.consent[consentKey(role)] && s.permission[role] === 'Allowed (mock)';
const canPlay = () => paid() && enabled('front') && (!s.side || enabled('side'));
const elapsed = () => s.recording ? Math.floor((Date.now() - s.recording.started) / 1000) + s.recording.offset : 0;
const clock = sec => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
function text(kit, name, x, y, w, h, lines, size = 21) {
  return kit.add({ kind: 'panel', name, x, y, w, h, draw: g => {
    let yy = 34;
    for (const line of lines) {
      for (const row of wrapLines(g, line, w - 48, { size, weight: 400 })) {
        T(g, row, 24, yy, { size, weight: 400, max: w - 48 }); yy += size + 8;
      }
      yy += 7;
    }
  } });
}
function button(kit, prefix, id, label, x, y, w, onSelect, extra = {}) {
  return kit.add({ kind: 'pill', name: `${prefix}-${id}`, label, x, y, w, h: 62, size: 21, onSelect, ...extra });
}
function shell(kit, nav, prefix, title, backLabel, backAction) {
  return [text(kit, `${prefix}-heading`, 740, 142, 1100, 92, [title], 28),
    text(kit, `${prefix}-mock-label`, 800, 240, 1280, 66,
      ['DESIGN MOCK · No camera, footage, audio, uploads or saved data.'], 19),
    button(kit, prefix, 'back', 'Back', 300, 830, 320, backAction, { corner: true, h: 120, sub: backLabel, icon: 'back', size: undefined })];
}
function resetCapture() {
  s.consent = {}; s.permission = { front: 'Not requested', side: 'Not requested' };
  s.compare = false; s.playing = false; s.recording = null; s.pending = null; s.deleting = false;
}
function start(nav, source) {
  if (!canPlay()) { s.notice = 'New capture requires Pro, explicit Enable and allowed Front (plus Side if selected).'; nav.refresh(); return; }
  s.recording = { started: Date.now(), offset: 0, paused: false, gap: false, source,
    setup: actualSetup(), views: s.side ? ['Front', 'Side'] : ['Front'], compare: s.compare && matches(), unavailable: false };
  s.pending = null; s.playing = false; nav.go('next-recording');
}
function end(nav, reason = 'Ended explicitly') {
  if (s.recording) {
    const r = s.recording;
    s.pending = { id: `new-${s.serial++}`, title: 'New mock workout', owner: s.owner,
      views: r.unavailable ? ['Front'] : [...r.views], setup: [...r.setup],
      status: 'Uploading', partial: r.unavailable, analysis: !r.unavailable,
      duration: elapsed(), reason, compare: r.compare, finalized: false };
    s.recording = null; s.view = 'Front'; s.playing = false;
  }
  nav.go('next-feedback');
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
function framing(kit, role, x) {
  return kit.add({ kind: 'panel', name: `next-form-preview-${role.toLowerCase()}`, x, y: 450, w: 570, h: 200,
    draw: g => {
      T(g, `${role} · abstract framing only`, 24, 35, { size: 22, max: 522 });
      rr(g, 210, 56, 150, 90, 12); g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke();
      g.setLineDash([7, 6]); g.strokeRect(230, 72, 110, 58); g.setLineDash([]);
      T(g, 'UPPER BODY ONLY · knees not tracked', 24, 180, { size: 19, color: SOFT, max: 522 });
    } });
}
function form({ kit, nav }) {
  const p = 'next-form';
  const parts = shell(kit, nav, p, 'FormTips + Record · Pro', 'Home', () => nav.go('next-home'));
  ['setup', 'workouts', 'fixtures'].forEach((page, i) => parts.push(button(kit, p, `tab-${page}`,
    page === 'fixtures' ? 'Mock fixtures' : page === 'workouts' ? '3 workout slots' : 'Camera setup',
    470 + i * 330, 320, 300, () => { s.page = page; nav.refresh(); }, { accent: s.page === page })));
  if (s.page === 'fixtures') { fixtureControls(kit, nav, parts); return parts; }
  if (s.page === 'workouts') {
    parts.push(text(kit, `${p}-retention`, 800, 426, 1230, 110, [
      'Three owned workout slots · newest first. A finalized new save replaces the oldest.',
      'Uploading / Processing is pending, not a fourth slot. Failed upload keeps all old workouts.',
    ], 19));
    for (let i = 0; i < 3; i++) {
      const w = owned()[i];
      parts.push(button(kit, p, `slot-${i + 1}`, w ? `${i + 1} · ${w.title} · ${w.status}` : `${i + 1} · Empty`,
        800, 540 + i * 82, 1050, () => { if (w) { s.selected = w.id; s.pending = null; s.view = w.views[0]; s.playing = false; s.deleting = false; nav.go('next-feedback'); } }, { disabled: !w }));
    }
    return parts;
  }
  // Two compact setup pages, rather than shrinking permission and retention copy.
  if (s.preview) {
    parts.push(framing(kit, 'Front', s.side ? 490 : 800));
    if (s.side) parts.push(framing(kit, 'Side', 1110));
    parts.push(text(kit, `${p}-preview-help`, 800, 610, 1230, 112, [
      'Front required · Side optional · maximum two cameras, each enabled by this same account.',
      'Knee strikes use an overhead two-hand grab. These boxes are not a camera feed.',
    ], 19));
    parts.push(button(kit, p, 'play-camera', 'Play from camera', 570, 715, 380, () => start(nav, 'camera'), { disabled: !canPlay(), accent: canPlay() }));
    parts.push(button(kit, p, 'play-headset', 'Play from headset', 1030, 715, 380, () => start(nav, 'headset'), { disabled: !canPlay() }));
    parts.push(button(kit, p, 'edit-setup', 'Edit setup', 1260, 842, 290, () => { s.preview = false; nav.refresh(); }));
    return parts;
  }
  parts.push(text(kit, `${p}-consent-copy`, 800, 420, 1230, 125, [
    `${s.account === 'paid' ? 'Pro review owner' : s.account === 'downgraded' ? 'Downgraded owner · existing clips remain viewable / deletable' : s.account === 'guest' ? 'Guest · no owned clips' : 'Free owner'} · capture ${paid() ? 'available' : 'Pro locked'}`,
    'Enable EACH camera explicitly. Browser controls permission; no Always Allow promise.',
    'Consent starts OFF. No real permission prompt is opened in this design.',
  ], 19));
  ['front', ...(s.side ? ['side'] : [])].forEach((role, i) => {
    const y = 530 + i * 80;
    parts.push(button(kit, p, `enable-${role}`, `${s.consent[consentKey(role)] ? 'Disable' : 'Enable'} ${role} · ${paid() ? 'mock consent' : 'Pro locked'}`,
      500, y, 560, () => {
        s.consent[consentKey(role)] = !s.consent[consentKey(role)]; s.compare = false; nav.refresh();
      }, { disabled: !paid(), accent: !!s.consent[consentKey(role)] }));
    parts.push(button(kit, p, `permission-${role}`, `${role}: ${s.permission[role]}`, 1110, y, 560, () => {
      s.permission[role] = s.permission[role] === 'Allowed (mock)' ? 'Denied (mock)' : 'Allowed (mock)'; nav.refresh();
    }, { disabled: !paid() || !s.consent[consentKey(role)] }));
  });
  if (!s.side) parts.push(text(kit, `${p}-one-camera`, 800, 610, 1200, 62, ['One camera: Front only. Add Side for a two-camera review.'], 19));
  parts.push(button(kit, p, 'toggle-side', s.side ? 'Remove optional Side' : 'Add optional Side', 440, 700, 460, () => {
    s.side = !s.side; s.compare = false; s.consent[consentKey('side')] = false; s.permission.side = 'Not requested'; nav.refresh();
  }, { disabled: !paid() }));
  parts.push(button(kit, p, 'same-setup', `Same setup: ${s.compare ? 'ON' : 'OFF'} · ${matches() ? 'matches latest' : 'does not match'}`,
    1080, 700, 740, () => { s.compare = !s.compare && matches(); nav.refresh(); }, { disabled: !paid() || !matches() }));
  parts.push(button(kit, p, 'preview', 'Preview roles', 1260, 842, 300, () => { s.preview = true; nav.refresh(); }));
  parts.push(text(kit, `${p}-bound`, 800, 936, 1230, 64,
    [s.notice || '60-minute capture bound · owner design contract 19:39 ET; not backend-tested.'], 18));
  return parts;
}
function recording({ kit, nav, menu }) {
  const p = 'next-recording';
  const parts = shell(kit, nav, p, 'FormTips + Record · whole playlist', 'End → Feedback', () => end(nav));
  const r = s.recording;
  if (!r) {
    parts.push(text(kit, `${p}-not-active`, 800, 470, 1200, 130, ['Recording is not active. No implicit resume.', 'Back opens Feedback; start a new capture explicitly from setup.']));
    return parts;
  }
  const timer = text(kit, `${p}-rec`, 800, 380, 1160, 100, ['']); parts.push(timer);
  const redraw = () => timer.redraw(g => {
    T(g, `${r.unavailable ? 'REC · PARTIAL / UNAVAILABLE' : 'REC'}  ${clock(elapsed())} / 60:00`, 32, 44, { size: 30, max: 1096 });
    T(g, `${r.paused ? 'Paused · server-aligned design' : r.gap ? 'Between songs · recording continues' : 'Playlist running'} · wall time continues`, 32, 78, { size: 21, max: 1096 });
  });
  redraw();
  // One owned listener; removed on screen transition/refresh. No media work or interval.
  let second = elapsed();
  const tick = () => {
    if (timer.removing || !timer.alive || nav.current !== 'next-recording') { menu?.app.off('update', tick); return; }
    if (elapsed() >= 3600) { end(nav, '60-minute design bound reached'); return; }
    if (elapsed() !== second) { second = elapsed(); redraw(); }
  };
  menu?.app.on('update', tick);
  parts.push(text(kit, `${p}-scope`, 800, 520, 1160, 140, [
    `${r.views.join(' + ')} · started from ${r.source}. Entire playlist, including gaps.`,
    r.unavailable ? 'Recording unavailable; workout can continue. Known missing view shown in Feedback.' : 'Pause / Resume follows server state in the design; elapsed wall time never pauses.',
    '60-minute maximum is an owner design contract, not tested backend behavior.',
  ], 20));
  parts.push(button(kit, p, 'pause-resume', r.paused ? 'Resume playlist' : 'Pause playlist', 480, 665, 450, () => { r.paused = !r.paused; nav.refresh(); }));
  parts.push(button(kit, p, 'end', 'End · whole playlist', 1110, 665, 500, () => end(nav), { accent: true }));
  parts.push(button(kit, p, 'camera-stop', 'Stop from camera', 1220, 842, 340, () => end(nav, 'Stopped from camera')));
  parts.push(button(kit, p, 'mock-gap', 'Mock: song / gap', 530, 936, 340, () => { r.gap = !r.gap; nav.refresh(); }));
  parts.push(button(kit, p, 'mock-natural', 'Mock: natural end', 940, 936, 340, () => end(nav, 'Natural playlist completion')));
  parts.push(button(kit, p, 'mock-limit', 'Mock: 60 min', 1330, 936, 300, () => { r.offset = 3600; end(nav, '60-minute design bound reached'); }));
  return parts;
}
function feedback({ kit, nav }) {
  // Entering Feedback from declared recording Back ends the capture; querying Back is pure.
  if (s.recording) end({ go: () => {} }, 'Back ended playlist');
  const p = 'next-feedback';
  const parts = shell(kit, nav, p, 'Private workout feedback', 'Home', () => { s.playing = false; nav.go('next-home'); });
  const w = s.account === 'guest' ? null : s.pending ?? owned().find(v => v.id === s.selected);
  if (!w) { parts.push(text(kit, `${p}-empty`, 800, 470, 1200, 130, ['No selected owned workout.', 'Use Camera setup → 3 workout slots. Nothing resumes automatically.'])); return parts; }
  const saved = owned().some(v => v.id === w.id);
  parts.push(text(kit, `${p}-status`, 800, 385, 1240, 160, [
    `${w.title} · ${w.status}${saved ? ' · saved (mock)' : ' · pending, old slots unchanged'}`,
    w.partial ? 'Partial capture · Side missing. Only known available Front can be shown.' : `${w.views.join(' + ')} ${saved ? 'saved views' : 'capture views · playback waits for finalization'}`,
    !w.analysis || w.status !== 'Ready' ? 'Analysis unavailable. No form tips invented.' : 'Ready fixture · no analysis results supplied; no tips invented.',
  ], 20));
  ['Front', 'Side'].forEach((view, i) => parts.push(button(kit, p, `view-${view.toLowerCase()}`, `${view}${w.views.includes(view) && saved ? '' : ' unavailable'}`,
    570 + i * 460, 520, 400, () => { s.view = view; s.playing = false; nav.refresh(); }, { disabled: !saved || !w.views.includes(view), accent: s.view === view && saved })));
  parts.push(text(kit, `${p}-player`, 800, 620, 1240, 100, [saved ? `${s.view} · private mock player · ${s.playing ? 'Playing (simulation)' : 'Paused'} · no footage` : 'Immediate Feedback while Uploading / Processing. No playable saved view yet.'], 20));
  parts.push(button(kit, p, 'play-pause', s.playing ? 'Pause private clip' : 'Play private clip', 480, 726, 450, () => { s.playing = !s.playing; nav.refresh(); }, { disabled: !saved || !w.views.includes(s.view) }));
  parts.push(button(kit, p, 'refresh', 'Refresh · mock status', 1040, 726, 460, () => {
    if (s.pending?.status === 'Uploading') finalize('Processing');
    else if (s.pending?.status === 'Processing') finalize('Ready');
    s.notice = 'Mock refresh only; no service queried.'; nav.refresh();
  }));
  parts.push(button(kit, p, 'delete', s.deleting ? `Confirm delete ${w.id}` : `Delete selected ${w.id}`, 1230, 842, 390, () => {
    if (!s.deleting) { s.deleting = true; s.playing = false; nav.refresh(); return; }
    s.slots = s.slots.filter(v => v.id !== w.id);
    if (s.pending?.id === w.id) s.pending = null;
    s.selected = null; s.deleting = false; s.playing = false; nav.refresh();
  }, { disabled: !saved }));
  if (s.deleting) parts.push(button(kit, p, 'cancel-delete', 'Cancel delete', 760, 842, 300, () => { s.deleting = false; nav.refresh(); }));
  else parts.push(button(kit, p, 'library', '3 workout slots', 760, 842, 300, () => { s.pending = null; s.page = 'workouts'; s.playing = false; nav.go('next-form'); }));
  parts.push(text(kit, `${p}-refresh-note`, 800, 936, 1240, 64, [s.notice || 'Private owner-only review. Downgrade preserves view / delete, not capture.'], 18));
  return parts;
}
const FIXTURES = [
  ['Paid · consent OFF', () => { resetCapture(); s.account = 'paid'; s.side = false; }],
  ['Guest · Pro locked', () => { resetCapture(); s.account = 'guest'; }],
  ['Free · Pro locked', () => { resetCapture(); s.account = 'free'; }],
  ['1 camera · allowed', () => allow(false)],
  ['2 cameras · allowed', () => allow(true)],
  ['Permission denied', () => { allow(false); s.permission.front = 'Denied (mock)'; }],
  ['3 owned slots', () => { resetCapture(); s.account = 'paid'; s.slots = seed(); s.page = 'workouts'; }],
  ['Setup matches latest', () => { allow(true); s.slots = seed(); s.position = 1; }],
  ['Setup mismatch', () => { allow(true); s.slots = seed(); s.position = 2; }],
  ['Uploading', () => pendingFixture('Uploading')],
  ['Processing', () => pendingFixture('Processing')],
  ['Ready · finalized', () => { pendingFixture('Processing'); finalize('Ready'); }],
  ['Failed upload · old kept', () => pendingFixture('Upload failed')],
  ['Partial · Side missing', () => { pendingFixture('Processing'); s.pending.views = ['Front']; s.pending.partial = true; s.pending.analysis = false; finalize('Ready'); }],
  ['Analysis unavailable', () => { pendingFixture('Processing'); s.pending.analysis = false; finalize('Ready'); }],
  ['Downgraded owner', () => { resetCapture(); s.slots = seed(); s.account = 'downgraded'; s.selected = '03'; }],
  ['Recording unavailable', () => { allow(true); s.recording = { started: Date.now(), offset: 62, paused: false, source: 'camera', views: ['Front', 'Side'], setup: actualSetup(), unavailable: true }; }],
];
function allow(side) {
  resetCapture(); s.account = 'paid'; s.side = side; s.position = 1;
  for (const role of ['front', ...(side ? ['side'] : [])]) { s.consent[consentKey(role)] = true; s.permission[role] = 'Allowed (mock)'; }
}
function pendingFixture(status) {
  resetCapture(); s.account = 'paid'; s.slots = seed();
  s.pending = { ...workout(`fixture-${s.serial++}`, ['Front', 'Side'], setup(true), status), finalized: false };
}
function fixtureControls(kit, nav, parts) {
  const pageSize = 6, pages = Math.ceil(FIXTURES.length / pageSize);
  parts.push(text(kit, 'next-form-fixture-label', 800, 400, 1240, 84,
    [`LABELLED MOCK FIXTURES ${s.fixturePage + 1}/${pages} · selected: ${s.fixture}`], 19));
  FIXTURES.slice(s.fixturePage * pageSize, (s.fixturePage + 1) * pageSize).forEach(([label, apply], i) => {
    const index = s.fixturePage * pageSize + i;
    parts.push(button(kit, 'next-form', `fixture-${index}`, `Mock: ${label}`, 480 + (i % 2) * 650, 495 + Math.floor(i / 2) * 90, 600, () => {
      s.notice = ''; s.preview = false; s.compare = false; s.deleting = false; apply(); s.fixture = label;
      if (s.recording) { nav.go('next-recording'); return; }
      if (s.pending || label === 'Downgraded owner') { s.view = 'Front'; nav.go('next-feedback'); return; }
      if (label !== '3 owned slots') s.page = 'setup';
      nav.refresh();
    }));
  });
  parts.push(button(kit, 'next-form', 'fixture-prev', 'Previous fixtures', 710, 842, 340, () => { s.fixturePage = (s.fixturePage + pages - 1) % pages; nav.refresh(); }));
  parts.push(button(kit, 'next-form', 'fixture-next', 'Next fixtures', 1160, 842, 340, () => { s.fixturePage = (s.fixturePage + 1) % pages; nav.refresh(); }));
}
export const nextFormScreens = {
  'next-form': { build: form, strip: false, back: () => ['next-home', {}] },
  // Recording Back has End semantics, never implicit resume or a silent Home escape.
  'next-recording': { build: recording, strip: false, back: () => ['next-feedback', {}] },
  'next-feedback': { build: feedback, strip: false, back: () => { s.playing = false; return ['next-home', {}]; } },
};
