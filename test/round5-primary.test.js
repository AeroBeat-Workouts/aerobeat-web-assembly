// @ts-check
// Source-only renderer/real-kit contract tests. No GPU, native browser input,
// real account, actual-build or mockup-fidelity acceptance is claimed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { createKit } from '../src/menu/kit/index.js';
import { accountSummarySpec, renderHome, renderPlaylistPreview, renderOptions, renderSetupWebcam, renderSetup } from '../src/integration/round5-primary.js';
import { renderIssueChooser } from '../src/integration/round5-issue.js';

test('production chrome binds the summary to current SDK identity and existing redraw', () => {
  const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const chrome = source.slice(source.indexOf('function chromeParts('), source.indexOf('function showRound5('));
  assert.match(chrome, /accountSummarySpec\(kit, \(\) => \(\{/);
  assert.match(chrome, /signedIn: Boolean\(auth\.athlete\)/);
  assert.match(chrome, /handle: auth\.athlete\?\.friends\?\.handle/);
  assert.doesNotMatch(chrome, /friendsCtl|vertical\.account/);
  assert.match(source, /chrome\.find\(\(p\) => p\.key === "account-chip"\)\?\.redraw\(\)/);
});

class Vec3 {
  constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); }
  copy(v) { Object.assign(this, v); return this; }
}
class Entity {
  addChild() {} setPosition() {} setRotation() {} setLocalScale() {} destroy() {}
}
function setup(t, tokens = {}) {
  const previous = globalThis.document, labels = [], fills = [], drawing = [];
  globalThis.document = { createElement() {
    const g = new Proxy({
      measureText(text) { return { width: String(text).length * 8, actualBoundingBoxLeft: 0,
        actualBoundingBoxRight: String(text).length * 8, actualBoundingBoxAscent: 15, actualBoundingBoxDescent: 4 }; },
      fillText(text, x, y) { labels.push({ text, x, y, font: this.font, color: this.fillStyle }); },
      arc(...args) { drawing.push(['arc', ...args]); },
      fill() { fills.push(this.fillStyle); },
      drawImage(...args) { drawing.push(['drawImage', ...args]); },
      translate(...args) { drawing.push(['translate', ...args]); },
      scale(...args) { drawing.push(['scale', ...args]); },
      roundRect(...args) { drawing.push(['roundRect', ...args]); },
      fillRect(...args) { drawing.push(['fillRect', ...args]); },
    }, { get: (o, k) => k in o ? o[k] : () => {} });
    return { getContext: () => g };
  } };
  t.after(() => { if (previous === undefined) delete globalThis.document; else globalThis.document = previous; });
  const app = new EventEmitter(); app.root = new Entity();
  const targets = new Map();
  const menu = { app, hands: { targets: [] },
    context: { time: 0, pxAt: () => 1, worldAt: () => new Vec3(), cameraRotation: {}, texture: () => ({ destroy() {} }) },
    theme: { parts: { tokens, create: () => ({
      build: ({ w, h }) => ({ plateSize: [w, h], setTexture() {}, update() {}, setOverlay() {}, dispose() {} }), dispose() {},
    }) } },
    addTarget(id, entity, { onSelect }) {
      const target = { name: id, onSelect, live: true, arm: 0 };
      targets.set(id, target); this.hands.targets.push(target); return target;
    },
    removeTarget(id) { targets.delete(id); this.hands.targets = this.hands.targets.filter((it) => it.name !== id); },
    onDestroy: () => () => {},
  };
  app.on('update', (dt) => { menu.context.time += dt; });
  const kit = createKit(menu, { Entity, Vec3 });
  t.after(() => kit.dispose());
  const tick = () => { for (let i = 0; i < 7; i++) app.emit('update', 0.1); };
  return { kit, targets, labels, fills, drawing, tick,
    select(part) { const target = targets.get(part.id); if (target && !target.disabled) target.onSelect('click'); },
  };
}
const part = (s, name) => s.parts.find((p) => p.key === name);
const songs = Array.from({ length: 11 }, (_, i) => Object.freeze({ title: `Song ${i}`, artist: 'Artist', length: '3:00' }));
const playlist = Object.freeze({ id: 'real-id', name: 'Real playlist', songs: Object.freeze(songs), total: '33:00', themeNote: 'Theme note', themeName: 'Aqua' });
const home = Object.freeze({ paid: false, signedIn: true, daily: playlist, cards: Object.freeze([playlist, playlist, playlist]) });

test('account chrome restores approved summary roles with real identity and blank unsupported stats', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = setup(t, { typeface: 'Account Font', soft: '#112233', palette: { ink: '#445566', lagoon: '#667788', sun: '#998877' } });
  let view = Object.freeze({ signedIn: true, handle: 'ActualAthlete#1234', tierLabel: 'Free' });
  const openAccount = () => calls.push('existing-account'), calls = [];
  const spec = accountSummarySpec(f.kit, () => view, openAccount);
  const chip = f.kit.add({ ...spec, key: spec.name });
  f.kit.reveal([chip], { delay: 0, stagger: 0 }); t.mock.timers.tick(500); f.tick();
  assert.deepEqual([chip.kind, chip.key, chip.x, chip.y, chip.w, chip.h, chip.depth], ['pill', 'account-chip', 1390, 96, 320, 130, 1.75]);
  assert.deepEqual(chip.canvasSize, [320, 130]);
  assert.equal(spec.onSelect, openAccount, 'destination is the existing host callback, not a new account flow');
  assert.deepEqual(f.labels.map(l => l.text), ['ActualAthlete', 'Free', '', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  assert.ok(f.labels.every(l => l.font.endsWith('Account Font')));
  assert.deepEqual(f.labels.slice(0, 3).map(l => [l.x, l.y, l.font]), [[80,34,'700 20px Account Font'],[80,56,'400 14px Account Font'],[270,51,'700 22px Account Font']]);
  assert.equal(f.labels[1].color, '#112233');
  assert.deepEqual(f.labels.slice(3).map(l => [l.x, l.y]), Array.from({length:7}, (_,i) => [56+i*208/6,86]));
  assert.ok(f.drawing.some(row => row[0] === 'arc' && row[1] === 270 && row[2] === 43 && row[3] === 24));
  assert.equal(f.drawing.some(row => row[0] === 'arc' && row[3] === 9), false, 'unknown weekday completion never paints mock or false progress');
  assert.deepEqual(f.fills, [f.kit.tokens.palette.cloud,'#445566','#445566','#fff'], 'native pill mat, account placeholder and empty score circle only; no invented stamps or sun paint');
  f.select(chip); assert.deepEqual(calls, ['existing-account']);
  const id = chip.id;
  f.labels.length = 0;
  view = Object.freeze({ signedIn: true, handle: 'SwitchedAthlete#5678', tierLabel: 'Premium' });
  chip.redraw();
  assert.equal(chip.id, id);
  assert.deepEqual(f.labels.slice(0, 3).map(l => l.text), ['SwitchedAthlete','Premium','']);
  assert.equal(f.kit.tokens.palette.sun, '#998877', 'summary must not globally recolor sibling crowns/options');
});

test('account chrome keeps unknown identity blank and guest geometry/destination on host rebuild', (t) => {
  const f = setup(t), calls = [];
  const unknown = accountSummarySpec(f.kit, () => ({signedIn:true}), () => calls.push('account'));
  const first = f.kit.add({...unknown,key:unknown.name});
  assert.deepEqual(f.labels.slice(0,3).map(l=>l.text), ['','','']);
  f.kit.remove(first); f.tick(); f.labels.length = 0;
  const guest = accountSummarySpec(f.kit, () => ({signedIn:false,handle:'PreviousAthlete#1234',tierLabel:'Premium'}), () => calls.push('account'));
  const next = f.kit.add({...guest,key:guest.name}); f.tick();
  assert.deepEqual([next.x,next.y,next.w,next.h,next.depth], [1390,66,320,70,1.75]);
  assert.notEqual(first.id,next.id);
  assert.equal(first.alive,false);
  assert.deepEqual(f.labels.map(l=>l.text), ['Guest Athlete']);
  f.select(next); assert.deepEqual(calls,['account']);
});

test('Home keeps approved geometry, three actual inset registrations and selection-only Premium', (t) => {
  const f = setup(t), selected = [];
  const s = renderHome(f.kit, home, { selectPlaylist: (p) => selected.push(p), library() {}, search() {} });
  f.tick();
  assert.equal(s.parts.length, 6);
  assert.equal(f.fills.filter(fill => fill === '#FFC93C').length, 4, 'three recommendation crowns and Search use the approved common paint');
  assert.deepEqual([part(s, 'daily').x, part(s, 'daily').y, part(s, 'daily').w], [430, 420, 500]);
  const cards = s.parts.filter((p) => p.key.startsWith('foryou-'));
  assert.deepEqual(cards.map((p) => [p.x, p.y, p.w]), [[950, 340, 210], [1190, 340, 210], [1430, 340, 210]]);
  assert.ok(cards.every((p) => f.targets.get(p.id).inset === 32));
  assert.equal([...f.kit.items].some((p) => p.key === 'premium-tip'), false);
  f.select(cards[0]); assert.equal(selected.length, 0);
  assert.ok([...f.kit.items].some((p) => p.key === 'premium-tip'));
  f.kit.hideTip(); f.tick();
  f.select(part(s, 'daily')); assert.deepEqual(selected, [playlist]);
  const ids = s.parts.map((p) => p.id);
  s.update({ ...home, paid: true });
  assert.deepEqual(s.parts.map((p) => p.id), ids);
  f.select(cards[1]); assert.deepEqual(selected, [playlist, playlist]);
  assert.equal(home.paid, false);
});

test('preview reports mode/theme/page requests without state mutation or implicit Play', (t) => {
  const f = setup(t), requests = [];
  const view = Object.freeze({ playlist, paid: true, signedIn: true, mode: 'flow', useTheme: true, page: 0,
    progress: Object.freeze({ last: null, community: 'Actual community total' }) });
  const actions = Object.fromEntries(['back', 'play', 'options', 'selectMode', 'setUseTheme', 'setPage']
    .map((key) => [key, (...args) => requests.push([key, ...args])]));
  const s = renderPlaylistPreview(f.kit, view, actions); f.tick();
  assert.equal(part(s, 'playlist-cover').target, undefined);
  f.select(part(s, 'mode-boxing')); f.select(part(s, 'theme-toggle')); f.select(part(s, 'songs-down'));
  assert.deepEqual(requests, [['selectMode', 'boxing'], ['setUseTheme', false], ['setPage', 1]]);
  assert.equal(part(s, 'play').sub, 'Flow'); assert.equal(view.mode, 'flow');
  s.update({ ...view, mode: 'boxing', useTheme: false, page: 1 });
  assert.equal(part(s, 'mode-boxing').accent, true); assert.equal(part(s, 'mode-flow').accent, false);
  assert.equal(part(s, 'play').sub, 'Boxing'); assert.equal(part(s, 'songs-down').disabled, true);
  f.select(part(s, 'play')); assert.deepEqual(requests.at(-1), ['play']);
  assert.ok(f.labels.some((l) => l.text === 'Song 9'));
  s.update({ ...view, playlist: { ...playlist, songs: [] }, loading: true });
  assert.equal(part(s, 'play').disabled, true); assert.equal(part(s, 'songs-down').hidden, true);
  const n = requests.length; f.select(part(s, 'play')); assert.equal(requests.length, n);
});

test('signed preview keeps fixed progress roles and separators while unknown values stay blank', (t) => {
  const f = setup(t), view = { playlist, signedIn: true, paid: true, mode: 'flow' };
  const s = renderPlaylistPreview(f.kit, view, {}), panel = part(s, 'your-progress');
  for (const progress of [undefined, { loading: true }, { last: null, best: null, friends: [] }]) {
    s.update({ ...view, progress }); f.labels.length = 0; f.drawing.length = 0; panel.redraw();
    assert.deepEqual(f.labels.filter(l => l.text).map(l => [l.text, l.x, l.y]),
      [['Your progress',28,44],['Last',28,100],['Best',220,100],['Friends',28,224],['This week',28,390]]);
    assert.deepEqual(f.labels.filter(l => l.y === 132 || l.y === 156).map(l => l.text), ['', '', '', '']);
    assert.deepEqual(f.drawing.filter(row => row[0] === 'fillRect'),
      [['fillRect',24,60,372,1.2],['fillRect',24,190,372,1.2],['fillRect',24,360,372,1.2]]);
  }
  s.update({ ...view, progress: { last: { score: 1234, accuracy: 91, when: 'Today' } } });
  f.labels.length = 0; panel.redraw();
  assert.ok(f.labels.some(l => l.text === '1,234' && l.x === 28 && l.y === 132));
  assert.ok(f.labels.some(l => l.text === '91% · Today'));
  s.update({ ...view, signedIn: false }); f.labels.length = 0; panel.redraw();
  assert.ok(f.labels.some(l => l.text === 'Guests: this run is not kept.'));
  assert.equal(f.labels.some(l => ['Last','Best','Friends'].includes(l.text)), false);
});

test('Options cycles auto and 1..5 as requests; effective host response controls display', (t) => {
  const f = setup(t), requested = [], changed = [];
  const view = Object.freeze({ paid: true, difficulty: 'auto', obstaclesOff: false, oneHanded: false, seated: false });
  const s = renderOptions(f.kit, view, { setDifficulty: (v) => requested.push(v),
    setOption: (...v) => changed.push(v), done() {}, back() {} }); f.tick();
  for (const difficulty of ['auto', 1, 2, 3, 4, 5]) {
    s.update({ ...view, difficulty }); f.select(part(s, 'opt-difficulty'));
  }
  assert.deepEqual(requested, [1, 2, 3, 4, 5, 'auto']);
  s.update(view); f.select(part(s, 'opt-obstaclesOff'));
  assert.deepEqual(changed, [['obstaclesOff', true]]); assert.equal(s.view.obstaclesOff, false);
  for (const key of ['opt-oneHanded', 'opt-seated']) {
    assert.equal(part(s, key).disabled, true); f.select(part(s, key));
  }
  assert.deepEqual(changed, [['obstaclesOff', true]]);
  assert.ok(f.labels.some((l) => l.text === 'Coming soon'));
  s.update({ ...view, paid: false });
  assert.equal(part(s, 'opt-difficulty').locked, true);
  const n = requested.length; f.select(part(s, 'opt-difficulty')); assert.equal(requested.length, n);
  assert.ok([...f.kit.items].some((p) => p.key === 'premium-tip'));
});

test('renderer drawings use this kit typeface/palette and never invent progress', (t) => {
  const f = setup(t, { typeface: 'Other Font', soft: '#112233', palette: { ink: '#445566', sun: '#778899' } });
  const s = renderPlaylistPreview(f.kit, { playlist, signedIn: true, paid: true, mode: 'flow', useTheme: false },
    { back() {}, play() {}, options() {}, selectMode() {}, setUseTheme() {}, setPage() {} });
  assert.ok(f.labels.every((l) => l.font.endsWith('Other Font')));
  assert.ok(f.labels.some((l) => l.color === '#112233'));
  assert.equal(f.labels.some((l) => l.text === 'Not played yet.'), false);
  assert.equal(f.labels.some((l) => l.text.includes('undefined')), false);
  renderOptions(f.kit, { paid: true, difficulty: 2 }, { back() {}, done() {}, setDifficulty() {}, setOption() {} });
  assert.ok(f.fills.includes('#778899'));
  s.remove();
});

test('screen retirement is scoped/idempotent; remount keeps keys with fresh native IDs', (t) => {
  const f = setup(t), actions = { selectPlaylist() {}, library() {}, search() {} };
  const first = renderHome(f.kit, home, actions), other = f.kit.add({ kind: 'pill', name: 'chrome', x: 0, y: 0, w: 60, onSelect() {} });
  first.reveal({ delay: 0, stagger: 0 }); f.tick(); first.remove(); first.remove();
  first.update({ ...home, paid: true });
  assert.equal(first.view.paid, false);
  f.tick(); assert.equal(other.alive, true);
  assert.ok(first.parts.every((p) => !p.alive && !f.targets.has(p.id)));
  const second = renderHome(f.kit, home, actions);
  assert.deepEqual(first.parts.map((p) => p.key), second.parts.map((p) => p.key));
  assert.ok(second.parts.every((p, i) => p.id !== first.parts[i].id));
  f.kit.dispose(); assert.equal(f.targets.size, 0);
});

test('webcam uses reference geometry and real mirrored frames, without fake readiness', (t) => {
  const f = setup(t), requests = [], videoImage = Object.freeze({ videoWidth: 1280, videoHeight: 720 });
  const view = Object.freeze({ step: 'framing', videoImage, status: 'Actual camera status', busy: false, continueEnabled: false });
  const actions = Object.fromEntries(['allowCamera', 'retry', 'back', 'continue'].map((k) => [k, () => requests.push(k)]));
  const s = renderSetupWebcam(f.kit, view, actions); f.tick();
  assert.deepEqual(['heading', 'camera-preview', 'back'].map((key) => {
    const p = part(s, key); return [p.x, p.y, p.h, p.depth ?? 1.75];
  }), [[800, 140, 104, 1.9], [800, 440, 340, 1.8], [300, 830, 120, 1.75]]);
  assert.equal(part(s, 'camera-preview').w, 560);
  assert.equal(part(s, 'camera-preview').target, undefined);
  assert.ok(f.drawing.some((d) => JSON.stringify(d) === JSON.stringify(['roundRect', 20, 20, 520, 244, 18])));
  assert.ok(f.drawing.some((d) => JSON.stringify(d) === JSON.stringify(['roundRect', 150, 34, 260, 216, 14])));
  assert.ok(f.drawing.some((d) => JSON.stringify(d) === JSON.stringify(['translate', 540, 20])));
  assert.ok(f.drawing.some((d) => JSON.stringify(d) === JSON.stringify(['scale', -1, 1])));
  const frame = f.drawing.find((d) => d[0] === 'drawImage');
  assert.deepEqual(frame, ['drawImage', videoImage, 0, -24.25, 520, 292.5]);
  assert.ok(f.labels.some((l) => l.text === 'Actual camera status'));
  assert.equal(f.labels.some((l) => /Calibrated|Body in view|torso-only|Mock/.test(l.text)), false);
  f.select(part(s, 'camera-continue')); assert.deepEqual(requests, []);
  s.update({ ...view, continueEnabled: true, busy: true });
  f.select(part(s, 'camera-continue')); assert.deepEqual(requests, []);
  s.update({ ...view, continueEnabled: true });
  f.select(part(s, 'camera-continue')); assert.deepEqual(requests, ['continue']);
  assert.equal(view.continueEnabled, false); assert.equal('calibrated' in s.view, false);
  const ids = s.parts.map((p) => p.id), oldFrames = f.drawing.filter((d) => d[0] === 'drawImage').length;
  s.update({ ...view, videoImage: null, status: 'Waiting for live camera' });
  assert.deepEqual(s.parts.map((p) => p.id), ids);
  assert.equal(f.drawing.filter((d) => d[0] === 'drawImage').length, oldFrames);
  s.remove(); f.tick(); assert.ok(s.parts.every((p) => !f.targets.has(p.id)));
});

test('webcam permission/retry/Back use native parts and reflect host busy/error state', (t) => {
  const f = setup(t), calls = [], actions = Object.fromEntries(['allowCamera', 'retry', 'back', 'continue'].map((k) => [k, () => calls.push(k)]));
  const s = renderSetupWebcam(f.kit, { step: 'permission', videoImage: null, busy: true }, actions); f.tick();
  assert.equal(part(s, 'allow-camera').hidden, false);
  assert.equal(part(s, 'camera-retry').hidden, true);
  f.select(part(s, 'allow-camera')); assert.deepEqual(calls, []);
  s.update({ step: 'permission', videoImage: null });
  f.select(part(s, 'allow-camera')); assert.deepEqual(calls, ['allowCamera']);
  assert.equal(s.view.step, 'permission');
  s.update({ step: 'blocked', videoImage: null, error: 'Actual permission error' });
  assert.equal(part(s, 'allow-camera').hidden, true); assert.equal(part(s, 'camera-retry').hidden, false);
  assert.ok(f.labels.some((l) => l.text === 'Actual permission error'));
  f.select(part(s, 'allow-camera')); f.select(part(s, 'camera-retry')); f.select(part(s, 'back'));
  assert.deepEqual(calls, ['allowCamera', 'retry', 'back']);
  assert.deepEqual([part(s, 'camera-retry').w, part(s, 'camera-retry').h], [260, 60]);
});

test('setup only requests the chosen real input or account action, never auto-advances', (t) => {
  const f = setup(t), calls = [], actions = { selectInput: (input) => calls.push(input), signIn: () => calls.push('signIn'), switchAccount: () => calls.push('switchAccount') };
  const s = renderSetup(f.kit, { signedIn: false, busy: true }, actions); f.tick();
  assert.deepEqual(s.parts.slice(1, 3).map((p) => [p.x, p.y, p.w]), [[610, 480, 260], [990, 480, 260]]);
  assert.deepEqual(calls, []); f.select(part(s, 'setup-webcam')); assert.deepEqual(calls, []);
  s.update({ signedIn: false });
  f.select(part(s, 'setup-webcam')); f.select(part(s, 'setup-vr')); f.select(part(s, 'setup-signin'));
  assert.deepEqual(calls, ['webcam', 'vr', 'signIn']);
  assert.equal(part(s, 'setup-signin').w, 260); s.remove(); f.tick();
  const signed = renderSetup(f.kit, { signedIn: true, handle: 'ActualAthlete#1234' }, actions); f.tick();
  assert.equal(part(signed, 'setup-switch').w, 320);
  assert.ok(f.labels.some((l) => l.text === 'Welcome Back, ActualAthlete'));
  f.select(part(signed, 'setup-switch')); assert.equal(calls.at(-1), 'switchAccount');
});

test('Issue chooser registers four native choices and Back without submitting or changing worlds', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = setup(t), calls = [];
  const s = renderIssueChooser(f.kit, { choose: (id) => calls.push(id), back: () => calls.push('back') });
  s.reveal(); f.tick();
  f.select(part(s, 'issue-offensive')); assert.deepEqual(calls, []);
  t.mock.timers.tick(500); f.tick();
  assert.equal(s.parts.length, 6);
  for (const id of ['offensive', 'broken', 'copyright', 'other']) f.select(part(s, 'issue-' + id));
  f.select(part(s, 'issue-back'));
  assert.deepEqual(calls, ['offensive', 'broken', 'copyright', 'other', 'back']);
  s.remove(); s.remove(); f.tick();
  for (const it of s.parts) assert.equal(it.alive, false);
});
