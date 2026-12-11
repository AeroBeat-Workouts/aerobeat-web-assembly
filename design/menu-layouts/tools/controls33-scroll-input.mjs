// Controls33: actual built-host input boundary probe. No synthetic regions or direct scroll actions.
// Parent runs on the assigned Spark AFTER build/captures:
// BROWSER_WS=ws://... node design/menu-layouts/tools/controls33-scroll-input.mjs [actual-host-url]
// Uses the established serve/Playwright/IWER/fixture helpers. Exit 1 = failure; exit 2 = coverage gap.
import { serve, pw, iwerPath } from '../../components/serve.mjs';
import { showFixture } from './legibility.mjs';
import { aimController } from './input-timing.mjs';
import { readFileSync } from 'node:fs';

// Observe real frozen kit regions before their ABI is sealed. The wrappers delegate unchanged.
// This is necessary because the real registry is private and each region is Object.freeze'd.
// No replacement renderer, new region, fake scroll return, direct action or hand injection.
function installObservers() {
  const p = window.__controls33 = { regions: [], calls: [], selections: [], native: [], phase: null };
  const freeze = Object.freeze;
  Object.freeze = function(value) {
    if (value && ['x', 'y'].includes(value.axis) && typeof value.scrollBy === 'function'
        && typeof value.contains === 'function' && Object.hasOwn(value, 'viewports') && value.owner) {
      const id = p.regions.length, original = value.scrollBy;
      value.scrollBy = function(delta) {
        const result = original.call(this, delta);
        p.calls.push({ id, axis: value.axis, delta, result, at: performance.now() });
        return result;
      };
      p.regions.push(value);
    }
    return freeze(value);
  };
  p.live = () => p.regions.map((r, id) => ({ r, id })).filter(({r}) => r.viewports.length);
  p.watch = () => {
    const ml = window.__ml;
    for (const t of ml.menu.hands.targets) if (!t.__controls33 && t.onSelect) {
      const select = t.onSelect; t.__controls33 = true;
      t.onSelect = function(input) {
        p.selections.push({ name: t.name, input, phase: p.phase, at: performance.now() });
        return select.call(this, input);
      };
    }
    if (!p.watchingXr) {
      p.watchingXr = true;
      const input = ml.menu.app.xr.input, fire = input.fire;
      input.fire = function(event, ...args) {
        const previous = p.phase;
        if (['selectstart', 'select', 'selectend', 'remove'].includes(event)) {
          p.phase = `native-${event}`;
          p.native.push({event, hand:args[0]?.handedness, at:performance.now()});
        }
        try { return fire.call(this,event,...args); } finally { p.phase = previous; }
      }; // Observer only: never synthesize an input event.
    }
  };
  p.snap = () => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && i.scrollViewports).map(i => {
    const w = i.root.getPosition();
    return { id: i.id, key: i.key, x: i.x, y: i.y, world: [w.x, w.y, w.z], visible: !i.hidden && i.root.enabled && i.show >= .99 };
  });
  p.moved = (before, axis) => {
    const after = p.snap(), out = [];
    for (const a of before) {
      const b = after.find(b => b.id === a.id);
      if (b && (a.visible || b.visible) && Math.abs(b[axis] - a[axis]) > .25
          && Math.hypot(...b.world.map((v, i) => v - a.world[i])) > 1e-6)
        out.push({ key: a.key, offset: b[axis] - a[axis], from: a.world, to: b.world });
    }
    return out;
  };
  p.choose = (axis, angled = false) => {
    const V = window.__ml.menu.context.camera.getPosition().constructor;
    return p.live().find(({r}) => {
      if (r.axis !== axis || typeof r.rayToDesign !== 'function') return false;
      if (!angled) return true;
      const normal = r.owner.root.getWorldTransform().transformVector(new V(0, 0, 1));
      const camera = window.__ml.menu.context.camera;
      return Math.abs(normal.clone().normalize().dot(camera.forward)) < .995;
    })?.id ?? null;
  };
  p.target = id => {
    const ml = window.__ml, r = p.regions[id];
    const it = [...ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && !i.disabled && i.scrollViewports && i.target
      && r.contains(i.x,i.y) && ml.menu.hands.targets.some(t => t.name === i.id && !t.disabled));
    const rect = it && ml.menu.hands.targetsOnScreen()[it.id];
    return rect && {name:it.id,key:it.key,x:it.x,y:it.y,screen:{x:(rect.left+rect.right)/2,y:(rect.top+rect.bottom)/2}};
  };
  p.point = (id, dx = 0, dy = 0) => {
    const r = p.regions[id], v = r.viewports[0], x = v.x + v.w / 2 + dx, y = v.y + v.h / 2 + dy;
    const menu = window.__ml.menu, V = menu.context.camera.getPosition().constructor;
    const world = r.owner.root.getWorldTransform().transformPoint(new V(x - r.owner.x, r.owner.y - y, 0));
    const screen = menu.context.camera.camera.worldToScreen(world);
    const rect = menu.app.graphicsDevice.canvas.getBoundingClientRect();
    // Native CameraComponent.worldToScreen already returns CSS clientRect coordinates.
    return { x, y, world: [world.x, world.y, world.z], screen: { x: screen.x + rect.left, y: screen.y + rect.top } };
  };
  // Same world-target quaternion construction as input-timing.mjs aimController, generalized
  // to either controller and an exact owner-face point (also usable outside the viewport).
  p.aim = (hand, id, dx = 0, dy = 0) => {
    const t = p.point(id, dx, dy).world, ml = window.__ml, dev = window.__xrDevice;
    const c = dev.controllers[hand], rig = ml.menu.context.camera.parent, head = dev.position;
    c.position.set(head.x + (hand === 'left' ? -.15 : .15), head.y - .3, head.z - .2);
    const V = rig.getPosition().constructor, local = rig.getWorldTransform().clone().invert().transformPoint(new V(...t));
    const d = [local.x-c.position.x, local.y-c.position.y, local.z-c.position.z], L = Math.hypot(...d); d.forEach((v, i) => d[i] = v / L);
    const q = [d[1], -d[0], 0, 1 - d[2]], n = Math.hypot(...q); c.quaternion.set(...q.map(v => v / n));
    return { point: t, design: p.point(id, dx, dy), axis: p.regions[id].axis };
  };
}

let server, browser, failed = 0, gaps = 0;
const check = (name, pass, detail) => { if (!pass) failed++; console.log(`${pass ? 'PASS' : 'FAIL'} ${name} ${JSON.stringify(detail)}`); };
const gap = (name, detail) => { gaps++; console.log(`GAP ${name} ${JSON.stringify(detail)}`); };
const fixtures = ['home', 'search', 'theme', 'preview', 'preview-modifiers'];
const settle = async page => {
  await page.waitForFunction(() => window.__ml.settled() && !window.__ml.scrollBusy(), null, { timeout: 25000 });
  await page.waitForTimeout(350);
};
async function fixture(page, axis, angled = false) {
  for (const name of fixtures) {
    await showFixture(page, name); await settle(page);
    const id = await page.evaluate(([axis, angled]) => { window.__controls33.watch(); return window.__controls33.choose(axis, angled); }, [axis, angled]);
    if (id !== null) return { name, id };
  }
  throw new Error(`Existing fixtures have no ${angled ? 'angled ' : ''}${axis} scroll region; no replacement fixture manufactured`);
}
// Debug record (immutable33 input log lines2/6): false boundary calls left9.21/.706px
// of PRIOR spring travel. scrollTo(false) preserves an in-flight value;350 wall-ms
// is not350 animation-ms when producer tick caps progress at50ms/frame. Observe
// exact logical AND root stability on delivered app updates, not a looser delta.
async function stablePositions(page) {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const p = window.__controls33, app = window.__ml.menu.app, started = performance.now();
    let previous = null, stableSince = started, stableFrames = 0, samples = 0;
    const finish = error => {
      clearTimeout(timer); app.off('update', sample);
      if (error) reject(error);
      else resolve({samples, stableFrames, stableMs:performance.now()-stableSince, elapsedMs:performance.now()-started});
    };
    const sample = () => {
      const rows = p.snap(), signature = JSON.stringify([p.calls.length, rows]), now = performance.now();
      samples++;
      if (rows.length && signature === previous) stableFrames++;
      else { previous = signature; stableSince = now; stableFrames = rows.length ? 1 : 0; }
      if (stableFrames >= 4 && now-stableSince >= 350) finish();
    };
    const timer = setTimeout(() => finish(new Error(`Scroll parts never reached exact logical/root stability: ${samples} delivered updates; ${stableFrames} consecutive stable samples`)),25000);
    app.on('update',sample);
  }));
}
const mark = page => page.evaluate(() => ({ before: window.__controls33.snap(), call: window.__controls33.calls.length, selected: window.__controls33.selections.length, native: window.__controls33.native.length, screen: window.__screen }));
async function result(page, m, axis) {
  await settle(page);
  return page.evaluate(({m, axis}) => ({ calls: window.__controls33.calls.slice(m.call), moved: window.__controls33.moved(m.before, axis), selections: window.__controls33.selections.slice(m.selected), native: window.__controls33.native.slice(m.native), screen: window.__screen }), {m, axis});
}
const scrollOk = r => r.calls.some(c => c.result === true) && r.moved.length > 0;
async function trigger(page, hand, value) {
  const edge = value ? 'selectstart' : 'select', n = await page.evaluate(() => window.__controls33.native.length);
  await page.evaluate(([hand,value]) => window.__xrDevice.controllers[hand].updateButtonValue('trigger',value), [hand,value]);
  await page.waitForFunction(({hand,edge,n}) => window.__controls33.native.slice(n).some(e => e.event === edge && e.hand === hand), {hand,edge,n}, {timeout:8000});
}
const frames = page => page.evaluate(() => new Promise(done => { let n = 0; const tick = () => ++n >= 4 ? done() : requestAnimationFrame(tick); requestAnimationFrame(tick); }));
const hoverTarget = (page,name) => page.waitForFunction(name => [...window.__ml.kit.items].some(i => i.id === name && i.target?.hover),name,{timeout:8000});
async function aimScrollingTarget(page,hand,id) {
  const start = await page.evaluate(([hand,id]) => {
    const p = window.__controls33, v = p.regions[id].viewports[0], target = p.target(id);
    if (!target) return null;
    const dx = target.x-(v.x+v.w/2), dy = target.y-(v.y+v.h/2);
    p.aim(hand,id,dx,dy); return {target,dx,dy};
  },[hand,id]);
  if (!start) throw new Error('No enabled native selectable scrolling part in existing fixture');
  await frames(page); return start; // Left becomes the native primary ray on its trigger press.
}
async function wheel(page, id, axis, delta) {
  const point = await page.evaluate(id => window.__controls33.point(id).screen, id);
  await page.mouse.move(point.x, point.y); await page.mouse.wheel(axis === 'x' ? delta : 0, axis === 'y' ? delta : 0);
}
async function flatChecks(page) {
  for (const axis of ['x', 'y']) {
    const f = await fixture(page, axis), m = await mark(page);
    await wheel(page, f.id, axis, 130); const r = await result(page, m, axis);
    check(`wheel ${axis}: native region call AND live rendered part displacement`, scrollOk(r) && r.selections.length === 0, {fixture: f.name, ...r});
    // Drive the genuine input to its actual boundary; never call scrollBy directly.
    let boundary = false;
    for (let n = 0; n < 12; n++) {
      const beforeStable = await stablePositions(page), b = await mark(page);
      await wheel(page, f.id, axis, 10000);
      const afterStable = await stablePositions(page), q = await result(page, b, axis);
      if (q.calls.length && q.calls.every(c => !c.result)) {
        const unchanged = await page.evaluate(before => JSON.stringify(before) === JSON.stringify(window.__controls33.snap()), b.before);
        boundary = true;
        check(`wheel ${axis} boundary remains clamped`, q.moved.length === 0 && unchanged, {beforeStable,afterStable,unchanged,...q});
        break;
      }
    }
    check(`wheel ${axis} reached genuine false boundary`, boundary, {fixture: f.name});
    await fixture(page, axis);
    const id = await page.evaluate(axis => window.__controls33.choose(axis), axis), target = await page.evaluate(id => window.__controls33.target(id), id);
    if (!target) throw new Error(`No native selectable ${axis} scrolling part for pointer suppression test`);
    const p = target.screen, d = await mark(page);
    await page.mouse.move(p.x, p.y); await hoverTarget(page,target.name); await page.mouse.down();
    await page.mouse.move(p.x - (axis === 'x' ? 100 : 0), p.y - (axis === 'y' ? 100 : 0), {steps: 6});
    await page.mouse.up(); const dragged = await result(page, d, axis);
    check(`pointer ${axis} drag moves rendered parts and suppresses native target click`, scrollOk(dragged) && dragged.selections.length === 0 && dragged.screen === d.screen, dragged);
  }
  // Only real overlapping regions qualify as a bubbling fixture. Never insert a fake parent region.
  let pair = null;
  for (const name of fixtures) {
    await showFixture(page, name); await settle(page);
    pair = await page.evaluate(() => {
      const rows = window.__controls33.live();
      for (const a of rows) for (const b of rows) if (a.id !== b.id && a.r.axis === b.r.axis) {
        const v = a.r.viewports[0], x = v.x + v.w / 2, y = v.y + v.h / 2;
        if (b.r.contains(x, y)) return { id: a.id, other: b.id, axis: a.r.axis };
      }
      return null;
    });
    if (pair) break;
  }
  if (!pair) gap('boundary bubbling', 'No overlapping same-axis regions in existing approved fixtures. False boundary is covered above; actual parent bubbling cannot be claimed.');
  else {
    let bubbled = null;
    for (let n = 0; n < 12 && !bubbled; n++) {
      const m = await mark(page); await wheel(page, pair.id, pair.axis, 180); const r = await result(page, m, pair.axis);
      const i = r.calls.findIndex(c => c.result === false);
      if (i >= 0 && r.calls.slice(i + 1).some(c => c.result && c.id !== r.calls[i].id)) bubbled = r;
    }
    check('real nested wheel boundary bubbles to outer region AND moves rendered parts', Boolean(bubbled?.moved.length), bubbled ?? pair);
  }
}
async function xrChecks(page) {
  await showFixture(page, 'home'); await page.evaluate(() => { window.__ml.state.input = 'vr'; window.__ml.nav.refresh(); }); await settle(page);
  await page.waitForFunction(() => window.__ml.menu.xr.available, null, {timeout: 15000});
  const mode = await page.evaluate(() => { const ml = window.__ml, it = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-utility-mode'); const r = it && ml.menu.hands.targetsOnScreen()[it.id]; return r && {x:(r.left+r.right)/2,y:(r.top+r.bottom)/2}; });
  if (!mode) throw new Error('Native mode utility target missing');
  await page.mouse.click(mode.x, mode.y); await page.mouse.move(-10, -10);
  await page.waitForFunction(() => window.__ml.menu.xr.active, null, {timeout:15000});
  await page.evaluate(() => window.__controls33.watch());
  for (const hand of ['left', 'right']) for (const axis of ['x', 'y']) {
    const f = await fixture(page, axis), m = await mark(page);
    const supported = await page.evaluate(([hand, id, axis]) => {
      const p = window.__controls33; p.aim(hand, id);
      const c = window.__xrDevice.controllers[hand];
      if (typeof c.updateAxis !== 'function') return {ok:false, methods:Object.getOwnPropertyNames(Object.getPrototypeOf(c))};
      c.updateAxis('thumbstick', axis === 'x' ? 'x-axis' : 'y-axis', .7); return {ok:true};
    }, [hand, f.id, axis]);
    if (!supported.ok) { gap(`IWER ${hand} ${axis} native held axis`, supported); continue; }
    await page.waitForTimeout(650);
    const nativeAxes = await page.evaluate(hand => [...window.__ml.menu.app.xr.input.inputSources].filter(s => s.handedness === hand).map(s => ({mapping:s.gamepad?.mapping, axes:[...(s.gamepad?.axes ?? [])]})), hand);
    await page.evaluate(([hand, axis]) => window.__xrDevice.controllers[hand].updateAxis('thumbstick', axis === 'x' ? 'x-axis' : 'y-axis', 0), [hand, axis]);
    const r = await result(page, m, axis);
    check(`${hand} XR ${axis} thumbstick through native xr-standard axes AND rendered movement`, scrollOk(r) && nativeAxes.some(s => s.mapping === 'xr-standard' && Math.abs(s.axes[axis === 'x' ? 2 : 3]) > .2), {fixture:f.name, nativeAxes, ...r});
  }
  for (const hand of ['left', 'right']) {
    const f = await fixture(page, 'y', true), start = await aimScrollingTarget(page,hand,f.id), m = await mark(page);
    await trigger(page,hand,1); await hoverTarget(page,start.target.name); await frames(page);
    await page.evaluate(([hand,id,dx,dy]) => window.__controls33.aim(hand,id,dx,dy-1000), [hand,f.id,start.dx,start.dy]); await frames(page);
    await trigger(page,hand,0);
    const r = await result(page,m,'y');
    check(`${hand} angled-face native trigger drag past viewport suppresses activation`, scrollOk(r) && r.selections.length === 0 && r.native.some(e => e.event === 'selectstart' && e.hand === hand), {fixture:f.name,...r});

    const clickFixture = await fixture(page,'y',true);
    const {target} = await aimScrollingTarget(page,hand,clickFixture.id), clickMark = await mark(page);
    await trigger(page,hand,1); await hoverTarget(page,target.name); await frames(page);
    const early = await page.evaluate(n => window.__controls33.selections.slice(n),clickMark.selected);
    check(`${hand} in-scroll no-drag press reserves activation until native release`,early.length === 0,{target,early});
    await trigger(page,hand,0); const clicked = await result(page,clickMark,'y');
    check(`${hand} in-scroll no-drag selects initial target once inside native select`,clicked.selections.length === 1
      && clicked.selections[0].name === target.name && clicked.selections[0].input === 'xr'
      && clicked.selections[0].phase === 'native-select', {target,...clicked});
  }
  await showFixture(page,'home'); await settle(page); await page.evaluate(() => window.__controls33.watch());
  const aimed = await page.evaluate(aimController,'v2-utility-sound'); const m = await mark(page);
  if (!aimed) throw new Error('Existing native XR utility target unavailable');
  await frames(page); await trigger(page,'right',1); await frames(page);
  await trigger(page,'right',0);
  const normal = await result(page,m,'y');
  check('outside-scroll no-drag native XR target activation uses xr input', normal.selections.length === 1 && normal.selections[0].input === 'xr' && normal.screen === 'home-v2-audio',normal);
  // A pending captured gesture is retired by real screen lifecycle, not direct router cancellation.
  const f = await fixture(page,'y',true), life = await mark(page);
  await page.evaluate(id => window.__controls33.aim('right',id),f.id); await frames(page);
  await trigger(page,'right',1); await frames(page);
  await showFixture(page,'home'); await settle(page);
  await trigger(page,'right',0); await settle(page);
  const retired = await result(page,life,'y');
  check('native held trigger screen replacement never produces stale click', retired.selections.length === 0 && retired.screen === 'home-v2',retired);
}

try {
  if (!process.env.BROWSER_WS) throw new Error('BROWSER_WS required: this bounded probe must not launch another browser');
  let url = process.argv[2];
  if (!url) { const s = await serve(); server = s.server; url = s.url.replace('/components/','/menu-layouts/'); }
  const u = new URL(url); u.searchParams.set('review','home-v2'); u.searchParams.set('screen','home-v2'); u.searchParams.set('e2e','1');
  browser = await pw.chromium.connect(process.env.BROWSER_WS);
  const context = await browser.newContext({viewport:{width:1600,height:1000}}), page = await context.newPage();
  page.on('pageerror', e => check('flat pageerror',false,e.message)); await page.addInitScript(installObservers);
  await page.goto(u.href); await page.waitForFunction(() => window.__mlReady === true,null,{timeout:90000}); await page.waitForTimeout(2500);
  await flatChecks(page); await context.close();
  if (!iwerPath) gap('XR native input coverage','Existing serve.mjs iwerPath unavailable; no simulated replacement');
  else {
    const xc = await browser.newContext({viewport:{width:1280,height:800}}), xp = await xc.newPage();
    xp.on('pageerror', e => check('XR pageerror',false,e.message)); await xp.addInitScript(installObservers);
    await xp.addInitScript({content:readFileSync(iwerPath,'utf8') + ';const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({forceInstall:true}); window.__xrDevice = d;'});
    await xp.goto(u.href); await xp.waitForFunction(() => window.__mlReady === true,null,{timeout:90000}); await xp.waitForTimeout(2500);
    await xrChecks(xp); await xc.close();
  }
} catch(e) { check('probe execution',false,e.stack); }
finally { await browser?.close().catch(() => {}); server?.close(); }
console.log(`controls33: ${failed} failures; ${gaps} explicit coverage gaps`);
process.exitCode = failed ? 1 : gaps ? 2 : 0;
