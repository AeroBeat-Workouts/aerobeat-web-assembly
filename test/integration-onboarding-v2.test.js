// @ts-check
// SOURCE ONLY: actual onboarding composition and public menu-kit/Aqua bindings.
// Minimal kit/menu/canvas doubles do not prove native calibration or browser fidelity.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { bindMenuTheme, setPalette, setTheme, onboardingGeometry, menuMetrics, menuLayout } from '@aerobeat/web-ui/menu-kit';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';
import { ONBOARDING_V2_ROUTES, renderOnboardingV2 } from '../src/integration/onboarding-v2.js';

bindMenuTheme(primitives);
const ROUTES = ['setup', 'setup-webcam', 'setup-vr', 'birthday', 'handle', 'rights'];
const defaults = {
  setup: { signedIn: false, handle: '', busy: false },
  'setup-webcam': { step: 'permission', videoImage: null, status: 'Host camera status', error: '', busy: false, continueEnabled: false },
  'setup-vr': { xrActive: false, busy: false, status: 'Host XR status', error: '', continueEnabled: false },
  birthday: { month: 12, day: 5, year: 2000, confirming: false, under13Notice: false, invalidDate: false,
    saving: false, error: '', happyBirthday: false, editing: false },
  handle: { names: ['HostOne#0123', 'HostTwo#2345', 'HostThree#4567', 'NotDisplayed#6789'], saving: false, error: '' },
  rights: { checked: false, saving: false, error: '' },
};
function vector(x = 0, y = 0, z = 0) {
  return { x, y, z, clone() { return vector(this.x, this.y, this.z); },
    sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; },
    set(x, y, z) { Object.assign(this, { x, y, z }); } };
}
function freeze(value) {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}
function fixture(route, { narrow = false, xr = false, patch = {} } = {}) {
  const previous = [globalThis.innerWidth, globalThis.innerHeight],previousDocument=globalThis.document;
  if(patch.step==='tracking')globalThis.document={createElement:()=>({getContext:()=>({measureText:s=>({width:String(s).length*6})})})};
  globalThis.innerWidth = narrow ? 390 : 1600; globalThis.innerHeight = narrow ? 844 : 1000;
  const items = new Set(), updates = new Set(), callbacks = [], calls = [], removals = [], materialWrites = [], reveals = [], redraws = new Map();
  let serial = 0, cleaned = false;
  const menu = { xr: { active: xr }, hands: { targets: [] }, context: { worldAt: (x, y) => vector(x, y) },
    app: { on(_event, fn) { updates.add(fn); }, off(_event, fn) { updates.delete(fn); } },
    addTarget(name, _root, handlers) { const target = { name, ...handlers }; this.hands.targets.push(target); return target; } };
  const kit = { menu, items, get metrics(){return menuMetrics(menu);},get layout(){return menuLayout(menu);},add(spec) {
    const p = { ...spec, key: spec.name, id: `${spec.name}#${serial++}`, alive: true, show: 1, want: 1, mats: [],
      glassMats: [{ setParameter(name, value) { materialWrites.push([spec.name, name, value]); } }],
      base: vector(spec.x, spec.y), root: { enabled: true, setPosition() {} },inner:{setLocalEulerAngles(){}},
      redraw() { redraws.set(this.id, (redraws.get(this.id) ?? 0) + 1); },
      // The genuine public part.set redraws immediately; count that cost too.
      set(patch) { Object.assign(this, patch); this.redraw(); } };
    if (spec.onSelect) p.target = menu.addTarget(p.id, p.root, { onSelect: spec.onSelect });
    items.add(p); p.redraw(); return p;
  }, remove(p) { removals.push(p); p.alive = false; items.delete(p); },
  reveal(parts, options) { reveals.push({ parts: [...parts], options }); }, onDispose(fn) { callbacks.push(fn); } };
  const view = freeze({ firstRun: true, ...defaults[route], ...patch });
  const actions = Object.fromEntries(['selectInput', 'signIn', 'switchAccount', 'allowCamera', 'retry', 'back', 'continue',
    'enterVr', 'action', 'cancel', 'pick', 'more', 'toggle', 'save'].map(key => [key, (...args) => calls.push([key, ...args])]));
  const screen = renderOnboardingV2(kit, route, view, actions), find = name => [...items].find(p => p.name === name);
  return { screen, view, kit, menu, items, updates, calls, materialWrites, removals, reveals, redraws, find,
    press(name) { const p = find(name); assert.ok(p, `native part ${name} exists`); assert.equal(typeof p.onSelect, 'function'); p.onSelect(p); },
    cleanup() {
      if (cleaned) return; cleaned = true;
      screen.remove(); for (const fn of callbacks) fn();
      [globalThis.innerWidth, globalThis.innerHeight] = previous;
      if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;
    } };
}
function paintedText(f, name = null) {
  const output = [], images = [], noop = () => {}, gradient = { addColorStop() {} };
  const g = new Proxy({ measureText: s => ({ width: String(s).length * 6 }), fillText: s => output.push(String(s)),
    drawImage: image => images.push(image), createLinearGradient: () => gradient, createRadialGradient: () => gradient },
  { get: (target, key) => key in target ? target[key] : noop });
  // Same Path2D call-boundary recorder as published5eb's menu-kit API check;
  // this text/image recorder does not render or assert pixels.
  const originalPath2D = globalThis.Path2D;
  if (originalPath2D === undefined) globalThis.Path2D = class { constructor(data) { this.data = data; } };
  try { for (const p of name ? [f.find(name)] : f.items) p?.draw?.(g, p.w, p.h ?? p.w, p); }
  finally { if (originalPath2D === undefined) delete globalThis.Path2D; else globalThis.Path2D = originalPath2D; }
  return { text: output, images };
}
function enabled(f, name, expected) {
  const p = f.find(name); assert.ok(p, name);
  assert.equal(!p.disabled && !p.hidden, expected, name);
  if (p.target && !p.hidden) assert.equal(Boolean(p.target.disabled), !expected, `${name} native target`);
}

test('only the six actual onboarding routes are exported, frozen and side-effect free', () => {
  assert.deepEqual(ONBOARDING_V2_ROUTES, ROUTES); assert.equal(Object.isFrozen(ONBOARDING_V2_ROUTES), true);
  for (const route of ROUTES) {
    const f = fixture(route);
    try { assert.deepEqual(f.calls, [], route); assert.ok(f.screen.parts.length); }
    finally { f.cleanup(); }
  }
});

test('all routes use public single-panel geometry across palette, phone and XR', () => {
  try {
    for (const palette of ['light', 'dark']) for (const [narrow, xr] of [[false, false], [true, false], [true, true]]) {
      setPalette(palette);
      for (const route of ROUTES) {
        const f = fixture(route, { narrow, xr });
        try {
          // Exact published5eb nominal geometry, not the obsolete650-high profile.
          const expected = narrow && !xr ? [600, 1048.3384615384616, -126.16923076923081, 1115.1692307692308] :
            xr ? [1560, 1128, -175, 1164] : [760, 646, 75, 914];
          const geo = onboardingGeometry(f.menu), centre = [...f.items].filter(p => p.v2Centre && p.h === geo.panelH);
          assert.deepEqual([geo.w, geo.panelH, geo.trackerY, geo.navY], expected, 'published nominal profile remains exact');
          assert.ok(centre.length, `${route} central shared panel`);
          for (const p of centre) assert.deepEqual([p.x, p.y, p.w, p.h], [800, 489, expected[0], expected[1]]);
          assert.equal(f.find('ob-tracker').y, expected[2]);
          assert.equal(f.find('ob-nav').y, expected[3]);
          assert.equal([...f.items].some(p => /-tabs-bg$/.test(p.name)), false, 'single panel needs no switcher');
          assert.deepEqual([...f.items].filter(p => /^ob-step-/.test(p.name)).map(p => p.name),
            ['input', 'calibrate', 'birthday', 'handle', 'rights'].map(key => `ob-step-${key}`));
        } finally { f.cleanup(); }
      }
    }
  } finally { setPalette('dark'); }
});

test('step tracker requires explicit firstRun and is omitted for account editing', () => {
  for (const route of ROUTES) for (const patch of [{ firstRun: false }, { firstRun: undefined }, { editing: true }]) {
    const f = fixture(route, { patch });
    try { assert.equal(f.find('ob-tracker'), undefined); assert.equal([...f.items].some(p => /^ob-step-/.test(p.name)), false); }
    finally { f.cleanup(); }
  }
});

test('actual public native callback preserves flat mouse dwell into the real Setup VR intent', () => {
  // Execute the supplier's exact native target closure, not a rewritten guard.
  // Graphics remain the existing source-only fixture; Parent owns built flow proof.
  const source = readFileSync(new URL('./kit.js', import.meta.resolve('@aerobeat/web-ui/menu-kit')), 'utf8');
  const registration = source.indexOf('if (o.onSelect)'), start = source.indexOf('(input) => {', registration);
  const end = source.indexOf('\n        },', start);
  assert.ok(registration >= 0 && start > registration && end > start);
  const callbackSource = source.slice(start, end + '\n        }'.length);
  for (const input of ['click', 'dwell']) {
    const f = fixture('setup'), nativePart = f.find('setup-vr');
    try {
      f.menu.hands.tracking = false;
      const nativeSelect = vm.runInNewContext(`(${callbackSource})`, {
        it: nativePart, menu: f.menu, o: { onSelect: nativePart.onSelect }, webcam: () => f.menu.hands.tracking === true,
        showTip: () => assert.fail('free Setup must never upsell'),
      });
      nativeSelect(input);
      assert.deepEqual(f.calls, [['selectInput', 'vr']], `actual ${input} must reach the native Setup intent`);
      assert.equal(nativePart.flash, 1);
      f.screen.update({ ...f.view, busy: true }); f.calls.length = 0; nativeSelect(input);
      assert.deepEqual(f.calls, [], 'disabled/busy native guard stays intact');
    } finally { f.cleanup(); }
  }
});

test('setup requests input/sign-in only and preserves controlled state through busy/account updates', t => {
  const f = fixture('setup'); t.after(() => f.cleanup());
  const before = JSON.stringify(f.view), webcam = f.find('setup-webcam');
  f.press('setup-webcam'); f.press('setup-webcam'); f.press('setup-vr'); f.press('setup-signin');
  assert.deepEqual(f.calls, [['selectInput', 'webcam'], ['selectInput', 'webcam'], ['selectInput', 'vr'], ['signIn']]);
  assert.equal(JSON.stringify(f.view), before); assert.equal(f.find('setup-webcam'), webcam);
  f.screen.update({ ...f.view, busy: true });
  for (const name of ['setup-webcam', 'setup-vr', 'setup-signin']) { enabled(f, name, false); f.press(name); }
  assert.equal(f.calls.length, 4);
  const oldSignIn = f.find('setup-signin');
  f.screen.update({ ...f.view, signedIn: true, handle: 'ActualHandle#1234' });
  assert.equal(f.find('setup-signin'), undefined); assert.equal(oldSignIn.alive, false);
  f.press('setup-switch'); assert.deepEqual(f.calls.at(-1), ['switchAccount']);
});

test('webcam permission/retry/Continue depend only on exact host step, busy and explicit completion', t => {
  const f = fixture('setup-webcam'); t.after(() => f.cleanup());
  for (const step of ['permission', 'blocked', 'framing']) for (const busy of [false, true]) for (const continueEnabled of [false, true]) {
    f.screen.update({ ...f.view, step, busy, continueEnabled });
    for (const [name, action, allowed] of [['allow-camera', 'allowCamera', step === 'permission' && !busy],
      ['camera-retry', 'retry', step === 'blocked' && !busy],
      ['camera-continue', 'continue', step === 'framing' && continueEnabled && !busy]]) {
      const p = f.find(name), count = f.calls.length;
      if (p) { enabled(f, name, allowed); if (p.onSelect) f.press(name); }
      else assert.equal(allowed, false, `${name} must exist when enabled`);
      assert.equal(f.calls.length, count + Number(allowed), `${step}/${busy}/${continueEnabled}/${name}`);
      if (allowed) assert.deepEqual(f.calls.at(-1), [action]);
    }
  }
  f.screen.update({ ...f.view, step: 'framing', continueEnabled: false, cameraPermission: true,
    readyState: 4, videoImage: { width: 640, height: 480, readyState: 4 }, status: 'Host still calibrating', error: 'Host framing error' });
  enabled(f, 'camera-continue', false);
  const output = paintedText(f); assert.ok(output.text.join('\n').includes('Host framing error'));
  f.press('back'); assert.deepEqual(f.calls.at(-1), ['back']);
});

test('webcam displays actual status/frame and never fabricates readiness or progress', t => {
  const f = fixture('setup-webcam', { patch: { step: 'framing', status: 'step back into frame', continueEnabled: false, progress: 0.37 } });
  t.after(() => f.cleanup());
  const ring = f.find('tpose-ring'); assert.ok(ring?.manualProg);
  assert.equal(Boolean(ring.done), false); assert.deepEqual(f.calls, []);
  assert.equal(ring.kind, 'plate'); assert.equal(ring.noMat, true, 'approved ring uses the flat public Canvas painter');
  assert.equal(ring.progress, 0.37, 'only the actual host fraction drives the public ring');
  assert.ok(paintedText(f).text.join('\n').includes('step back into frame'));
  assert.equal(paintedText(f).images.length, 0, 'no video fixture is fabricated');
  const image = { width: 640, height: 480 };
  f.screen.update({ ...f.view, videoImage: image });
  assert.ok(paintedText(f).images.includes(image), 'only the host-supplied real frame is drawn');
  assert.deepEqual(f.calls, []); assert.equal(Boolean(ring.done), false);
});

test('returning native profile shows framing status without asking for another T-pose and preserves cancellation',t=>{
  const f=fixture('setup-webcam',{patch:{step:'framing',returning:true,status:'step back into frame',busy:true,
    continueEnabled:false,cameraPermission:'granted'}});t.after(()=>f.cleanup());
  assert.equal(f.find('tpose-ring'),undefined);assert.match(paintedText(f).text.join('\n'),/step back into frame/);
  f.press('camera-continue');assert.deepEqual(f.calls,[]);
  f.press('back');assert.deepEqual(f.calls,[['back']],'real native cancellation remains available while busy');
  f.screen.update({...f.view,busy:false,continueEnabled:true});f.press('camera-continue');
  assert.deepEqual(f.calls,[['back'],['continue']]);assert.equal(f.find('tpose-ring'),undefined);
});

test('live framing changes rebuild phone geometry and native XR entry always returns to wide',t=>{
  const f=fixture('setup-vr',{narrow:true});t.after(()=>f.cleanup());
  assert.equal(f.find('ob-panel').w,600);
  f.menu.xr.active=true;f.screen.update({...f.view,xrActive:true});
  assert.equal(f.find('ob-panel').w,1560,'native XR entry uses the exact published nominal XR span, not the phone panel');
  assert.equal(f.find('ob-panel').w,onboardingGeometry(f.menu).w,'adapter delegates actual XR geometry to the public layout');
  assert.equal(f.find('enter-vr').y,1164,'native XR entry uses the published XR footer, not the phone footer');
  f.menu.xr.active=false;f.screen.update({...f.view,xrActive:false});
  assert.equal(f.find('ob-panel').w,600);
  globalThis.innerWidth=1600;f.screen.update(f.view);
  assert.equal(f.find('ob-panel').w,760,'normal framing refresh responds to the actual viewport');
});

test('framing-only refresh retains supplied birthday date, confirmation and native actions',t=>{
  const f=fixture('birthday',{patch:{confirming:true}});t.after(()=>f.cleanup());
  globalThis.innerWidth=390;globalThis.innerHeight=844;f.screen.update();
  assert.equal(f.find('ob-panel').w,600);
  assert.match(paintedText(f,'age-confirm-card').text.join('\n'),/Is this date correct\? December 5, 2000/);
  f.press('age-yes');assert.deepEqual(f.calls,[['action','confirm']]);
});

test('VR has explicit Enter request and does not own XR entry or calibration success', t => {
  const f = fixture('setup-vr'); t.after(() => f.cleanup());
  f.press('enter-vr'); f.press('enter-vr'); assert.deepEqual(f.calls, [['enterVr'], ['enterVr']]);
  f.screen.update({ ...f.view, xrActive: true, continueEnabled: false, status: 'Waiting for native tracking' });
  assert.ok(paintedText(f, 'body-calibration-status').text.join('\n').includes('Waiting for native tracking'));
  assert.equal(f.calls.length, 2, 'XR host update is not an implicit action');
  f.screen.update({ ...f.view, busy: true, error: 'Host XR failure' }); enabled(f, 'enter-vr', false);
  f.press('enter-vr'); assert.equal(f.calls.length, 2);
  assert.ok(paintedText(f).text.join('\n').includes('Host XR failure'));
  f.press('back'); assert.deepEqual(f.calls.at(-1), ['back']);
});

test('birthday native IDs preserve exact controller action mappings and never confirm on Save', t => {
  const f = fixture('birthday'); t.after(() => f.cleanup());
  const pairs = [['age-month-prev', 'month-down'], ['age-month-next', 'month'], ['age-year-down', 'year-down'],
    ['age-year-up', 'year-up'], ['age-day-prev', 'day-down'], ['age-day-next', 'day-up'],
    ['age-year-down-10', 'year-down-10'], ['age-year-up-10', 'year-up-10'], ['age-save', 'save']];
  const before = JSON.stringify(f.view);
  for (const [name] of pairs) f.press(name);
  assert.deepEqual(f.calls, pairs.map(([, id]) => ['action', id])); assert.equal(JSON.stringify(f.view), before);
  assert.equal(f.find('age-confirm-card'), undefined); assert.equal(f.find('age-yes'), undefined);
  f.screen.update({ ...f.view, confirming: true });
  for (const [name] of pairs.slice(0, -1)) { enabled(f, name, false); f.press(name); }
  assert.equal(f.calls.length, pairs.length);
  f.press('age-change'); f.press('age-yes'); f.press('age-cancel');
  assert.deepEqual(f.calls.slice(-3), [['action', 'edit'], ['action', 'confirm'], ['cancel']]);
});

test('birthday uses exact host birthday text and leaves unknown day unknown', t => {
  const f = fixture('birthday', { patch: { confirming: true, happyBirthday: true } }); t.after(() => f.cleanup());
  assert.deepEqual(paintedText(f, 'age-confirm-card').text, ['Happy Birthday!']);
  f.screen.update({ ...f.view, confirming: true, happyBirthday: false });
  assert.deepEqual(paintedText(f, 'age-confirm-card').text, ['Is this date correct? December 5, 2000']);
  f.screen.update({ ...f.view, day: null });
  const day = paintedText(f, 'age-day-value').text.join(' ');
  assert.match(day, /Day|unknown|—/i); assert.doesNotMatch(day, /\b(?:1|5)\b/);
  assert.deepEqual(f.calls, []); assert.equal(f.view.day, 5, 'host view remains untouched');
});

test('invalid/saving dates cannot save or confirm; under-13 notice only continues as guest', t => {
  const f = fixture('birthday'); t.after(() => f.cleanup());
  for (const confirming of [false, true]) for (const saving of [false, true]) {
    f.screen.update({ ...f.view, confirming, saving, invalidDate: true, error: 'Host invalid date' });
    const name = confirming ? 'age-yes' : 'age-save'; enabled(f, name, false); f.press(name);
    assert.ok(paintedText(f, 'age-error').text.includes('Host invalid date'));
  }
  assert.deepEqual(f.calls, []);
  f.screen.update({ ...f.view, under13Notice: true });
  assert.ok(f.find('age-guest-notice')); assert.ok(f.find('age-guest-continue'));
  for (const name of ['age-month-value', 'age-year-value', 'age-day-value', 'age-save', 'age-yes']) assert.equal(f.find(name), undefined);
  f.press('age-guest-continue'); assert.deepEqual(f.calls, [['cancel']]);
});

test('handle suggestions use actual first three names and same-shape redraw updates callbacks', t => {
  const f = fixture('handle'); t.after(() => f.cleanup());
  assert.equal(f.find('handle-3'), undefined); const original = f.find('handle-0');
  for (let i = 0; i < 3; i++) { assert.ok(paintedText(f, `handle-${i}`).text.includes(f.view.names[i])); f.press(`handle-${i}`); }
  f.press('handle-more'); f.press('back');
  assert.deepEqual(f.calls, [...f.view.names.slice(0, 3).map(name => ['pick', name]), ['more'], ['cancel']]);
  f.screen.update({ ...f.view, names: ['Updated#1111', 'Updated#2222', 'Updated#3333', 'Ignored#4444'] });
  assert.equal(f.find('handle-0'), original); f.press('handle-0'); assert.deepEqual(f.calls.at(-1), ['pick', 'Updated#1111']);
  const count = f.calls.length;
  f.screen.update({ ...f.view, saving: true });
  for (const name of ['handle-0', 'handle-1', 'handle-2', 'handle-more', 'back']) { enabled(f, name, false); f.press(name); }
  assert.equal(f.calls.length, count);
});

test('rights checkbox is request-only and Save requires explicit checked host state', t => {
  const f = fixture('rights'); t.after(() => f.cleanup());
  enabled(f, 'rights-continue', false); f.press('rights-continue'); assert.deepEqual(f.calls, []);
  f.press('rights-checkbox'); f.press('rights-checkbox');
  assert.deepEqual(f.calls, [['toggle'], ['toggle']]); assert.equal(f.view.checked, false); enabled(f, 'rights-continue', false);
  const checkbox = f.find('rights-checkbox');
  f.screen.update({ ...f.view, checked: true }); assert.equal(f.find('rights-checkbox'), checkbox);
  enabled(f, 'rights-continue', true); f.press('rights-continue'); assert.deepEqual(f.calls.at(-1), ['save']);
  const count = f.calls.length;
  f.screen.update({ ...f.view, checked: true, saving: true });
  for (const name of ['rights-checkbox', 'rights-continue', 'back']) { enabled(f, name, false); f.press(name); }
  assert.equal(f.calls.length, count);
});

test('same-context updates retain all native parts and reveal/remove preserve scoped lifetimes', () => {
  for (const route of ROUTES) {
    const f = fixture(route);
    try {
      const own = [...f.screen.parts], saved = own.map(p => ({ p, target: p.target }));
      f.screen.update({ ...f.view, status: 'Updated actual status', error: '' });
      saved.forEach(({ p, target }) => { assert.equal(f.find(p.name), p, `${route}/${p.name}`); assert.equal(p.target, target); });
      const foreign = f.kit.add({ name: 'foreign-screen', x: 0, y: 0, w: 1, h: 1 }), foreignTick = () => {};
      f.menu.app.on('update', foreignTick);
      f.screen.reveal({ delay: 0 }); assert.ok(f.reveals.length);
      const selected = own.filter(p => typeof p.onSelect === 'function').map(p => p.onSelect);
      f.screen.remove(); const count = f.removals.length;
      assert.ok(own.every(p => !p.alive)); assert.equal(foreign.alive, true);
      assert.ok([...f.items].every(p => p === foreign || p.keep)); assert.ok(f.updates.has(foreignTick));
      selected.forEach(fn => fn()); f.screen.update(f.view); f.screen.remove();
      assert.deepEqual(f.calls, [], `${route} stale callbacks are inert`); assert.equal(f.removals.length, count);
      f.cleanup(); assert.deepEqual([...f.updates], [foreignTick]);
    } finally { f.cleanup(); }
  }
});

test('real host lock is presentation-only and retired public celebration stops at its next tick', t => {
  const intervals = new Map(), timeouts = []; let serial = 0;
  t.mock.method(globalThis, 'setInterval', fn => { const id = ++serial; intervals.set(id, fn); return id; });
  t.mock.method(globalThis, 'clearInterval', id => { intervals.delete(id); });
  t.mock.method(globalThis, 'setTimeout', fn => { timeouts.push(fn); return ++serial; });
  const f = fixture('setup-webcam', { patch: { step: 'framing', progress: 0.2, continueEnabled: false } });
  t.after(() => f.cleanup());
  assert.equal(intervals.size, 0); assert.equal(timeouts.length, 0, 'no timed readiness simulation');
  const ring = f.find('tpose-ring'); assert.equal(Boolean(ring.done), false);
  const before = new Map(f.redraws), go = f.find('camera-continue'), target = go.target;
  f.screen.update({ ...f.view, progress: 1, continueEnabled: true });
  assert.equal(f.find('camera-continue'), go); assert.equal(go.target, target); enabled(f, go.name, true);
  assert.ok(f.redraws.get(go.id) > before.get(go.id)); assert.ok(f.redraws.get(ring.id) > before.get(ring.id));
  for (const name of ['ob-panel', 'ob-nav', 'ob-tracker']) {
    const p = f.find(name); assert.equal(f.redraws.get(p.id), before.get(p.id), `${name}: lock does not redraw static panels`);
  }
  assert.equal(ring.done, true); assert.deepEqual(f.calls, [], 'host lock must never call Continue/calibration');
  assert.ok(intervals.size > 0, 'public visual-only celebration starts on actual host lock');
  f.screen.remove();
  // The genuine public helper owns its private interval; it checks alive/removing
  // before drawing or completing. No consumer timer interception or copied burst.
  for(const tick of intervals.values())tick();
  assert.equal(intervals.size, 0, 'retired public burst releases its interval on the next 33ms tick');
  assert.equal(timeouts.length, 0); assert.deepEqual(f.calls, []);
});

test('unchanged views retain static textures and native targets on every onboarding route', () => {
  for (const route of ROUTES) {
    const f = fixture(route);
    try {
      const before = new Map(f.redraws), targets = f.menu.hands.targets.slice();
      for (let i = 0; i < 30; i++) { f.screen.update({ ...f.view }); f.screen.update(); }
      assert.deepEqual(f.redraws, before, `${route}: no static redraws on polling/reframe with unchanged geometry`);
      assert.deepEqual(f.menu.hands.targets, targets, `${route}: targets retained`);
    } finally { f.cleanup(); }
  }
});

test('held-progress updates repaint only the changed public Canvas ring and retain static textures/targets', t => {
  const f = fixture('setup-webcam', { patch: { step: 'framing', progress: 0 } }); t.after(() => f.cleanup());
  const before = new Map(f.redraws), targets = f.menu.hands.targets.slice(), ring = f.find('tpose-ring');
  for (let i = 1; i <= 30; i++) f.screen.update({ ...f.view, progress: i / 40 });
  for (const p of f.items) assert.equal(f.redraws.get(p.id), before.get(p.id) + (p === ring ? 30 : 0), `${p.name}: only changed progress repaints its ring`);
  assert.equal(ring.progress, 0.75);
  const changed = new Map(f.redraws);
  for (let i = 0; i < 30; i++) f.screen.update({ ...f.view, progress: 0.75 });
  assert.deepEqual(f.redraws, changed, 'unchanged progress never repaints even the ring');
  assert.deepEqual(f.menu.hands.targets, targets, 'native targets remain unchanged');
  assert.equal(f.find('tpose-ring'), ring); assert.equal(Boolean(ring.done), false);
  enabled(f, 'camera-continue', false); assert.deepEqual(f.calls, []);
});

test('changed status and errors repaint their text only, not static calibration panels', t => {
  const f = fixture('setup-webcam', { patch: { step: 'framing' } }); t.after(() => f.cleanup());
  const status = f.find('camera-preview'), panel = f.find('ob-panel'), before = new Map(f.redraws);
  f.screen.update({ ...f.view, status: 'Keep your arms level' });
  assert.equal(f.redraws.get(status.id), before.get(status.id) + 1);
  assert.equal(f.redraws.get(panel.id), before.get(panel.id));
  assert.ok(paintedText(f, status.name).text.includes('Keep your arms level'));
  f.screen.update({ ...f.view, error: 'Current camera error' });
  assert.ok(paintedText(f, status.name).text.includes('Current camera error'));
  const after = new Map(f.redraws);
  f.screen.update({ ...f.view, status: 'Hidden by the same error', error: 'Current camera error' });
  assert.deepEqual(f.redraws, after, 'unchanged actual rendered text is not repainted');
});

test('live video repaints at every existing refresh even with the same image reference', t => {
  const image = { videoWidth: 640, videoHeight: 360 };
  const f = fixture('setup-webcam', { patch: { step: 'framing', videoImage: image } }); t.after(() => f.cleanup());
  const preview = f.find('camera-preview'), before = new Map(f.redraws), targets = f.menu.hands.targets.slice();
  for (let i = 0; i < 20; i++) f.screen.update({ ...f.view });
  assert.equal(f.redraws.get(preview.id), before.get(preview.id) + 20);
  for (const p of f.items) if (p !== preview) assert.equal(f.redraws.get(p.id), before.get(p.id), p.name);
  assert.deepEqual(f.menu.hands.targets, targets); assert.deepEqual(paintedText(f, preview.name).images, [image]);
});

test('actual public palette/theme changes repaint retained canvases once; unchanged polls remain idle', t => {
  setTheme('frutiger-aqua'); setPalette('dark');
  const f = fixture('rights'); t.after(() => { f.cleanup(); setTheme('frutiger-aqua'); setPalette('dark'); });
  const panel = f.find('ob-panel'), target = f.find('rights-checkbox').target;
  for (const change of [() => setPalette('light'), () => setTheme('winter-holidays')]) {
    const before = new Map(f.redraws); assert.equal(change(), true); f.screen.update();
    for (const p of f.items) assert.equal(f.redraws.get(p.id), before.get(p.id) + 1, p.name);
    assert.equal(f.find('ob-panel'), panel); assert.equal(f.find('rights-checkbox').target, target);
    const after = new Map(f.redraws); f.screen.update({ ...f.view }); assert.deepEqual(f.redraws, after);
  }
});

test('date, rights and busy-label visual changes repaint their existing parts without stale callbacks', () => {
  const age = fixture('birthday');
  try {
    const before = new Map(age.redraws), save = age.find('age-save');
    age.screen.update({ ...age.view, month: 11, day: 9, year: 2001, error: 'Invalid date', saving: true });
    for (const name of ['age-month-value', 'age-day-value', 'age-year-value', 'age-error', 'age-save']) {
      const p = age.find(name); assert.ok(age.redraws.get(p.id) > before.get(p.id), name);
    }
    assert.equal(age.find('age-save'), save); assert.ok(paintedText(age, 'age-save').text.includes('Saving…'));
    assert.equal(age.redraws.get(age.find('ob-panel').id), before.get(age.find('ob-panel').id));
    enabled(age, 'age-save', false);
  } finally { age.cleanup(); }
  const rights = fixture('rights');
  try {
    const p = rights.find('rights-checkbox'), before = rights.redraws.get(p.id), target = p.target;
    rights.screen.update({ ...rights.view, checked: true, error: 'Actual rights message' });
    assert.equal(rights.redraws.get(p.id), before + 1); assert.equal(rights.find(p.name), p); assert.equal(p.target, target);
    assert.ok(paintedText(rights, p.name).text.includes('Actual rights message'));
    enabled(rights, 'rights-continue', true); rights.press('rights-continue'); assert.deepEqual(rights.calls.at(-1), ['save']);
  } finally { rights.cleanup(); }
});

const trackingView={step:'tracking',progress:null,continueEnabled:false,tracking:{state:'loading',
  guidance:'Step back so your whole body is in frame',label:'Getting body tracking ready…',error:null,feed:null,retry:null,framing:null}};
test('native Tracking thin adapter uses the real public SDK body and only the existing host Next',t=>{
  const f=fixture('setup-webcam',{patch:trackingView});t.after(()=>f.cleanup());
  assert.ok(f.find('calibration-tracking-ring'));assert.ok(f.find('calibration-tracking-feed'));
  assert.equal(f.find('tpose-ring'),undefined);assert.equal(f.find('allow-camera'),undefined);
  enabled(f,'camera-continue',false);f.press('camera-continue');assert.deepEqual(f.calls,[]);
  const ready={...f.view,continueEnabled:true,tracking:{...trackingView.tracking,state:'ready',
    framing:{inFrame:false,label:'Keep your head, shoulders and wrists in frame.'}}};
  f.screen.update(ready);enabled(f,'camera-continue',true);f.press('camera-continue');
  assert.deepEqual(f.calls,[['continue']],'false/unknown framing cannot gate the host Next');
  assert.equal(f.find('tpose-ring'),undefined,'model ready while visible is not native calibration');
  f.screen.update({...ready,progress:.25,continueEnabled:false,tracking:{...trackingView.tracking,state:'error',error:'actual native model failure',
    retry:{label:'Retry',available:true,disabled:false}}});
  const retry=[...f.items].find(p=>p.name.startsWith('calibration-retry')&&p.onSelect);assert.ok(retry);f.press(retry.name);
  assert.deepEqual(f.calls.at(-1),['retry']);assert.equal(f.find('tpose-ring'),undefined);
  assert.deepEqual(new Set(f.screen.parts),new Set(f.items),'factory structural replacement remains included in the public parts');
});

test('native Tracking adapter preserves real feed identity/version and disposes SDK replacement parts exactly once',t=>{
  const source={width:640,height:480},feed={source,frameVersion:7,width:640,height:480};
  const f=fixture('setup-webcam',{patch:{...trackingView,tracking:{...trackingView.tracking,feed}}});t.after(()=>f.cleanup());
  const p=f.find('calibration-tracking-feed'),count=f.redraws.get(p.id);
  f.screen.update({...f.view,tracking:{...f.view.tracking,feed:{...feed}}});assert.equal(f.redraws.get(p.id),count,'equal frame facts do not redraw/upload');
  f.screen.update({...f.view,tracking:{...f.view.tracking,feed:{...feed,frameVersion:8}}});assert.equal(f.redraws.get(p.id),count+1);
  const all=[...f.items];f.screen.update({...f.view,step:'permission'});
  for(const item of all)assert.equal(f.removals.filter(p=>p===item).length,1,'old owned SDK/body and chrome parts removed exactly once');
  assert.equal(f.find('calibration-tracking-feed'),undefined);assert.ok(f.find('allow-camera'));
  f.screen.remove();assert.equal(f.items.size,0);assert.equal(f.updates.size,0);
});
