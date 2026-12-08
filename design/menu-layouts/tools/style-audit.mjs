// Common-kit style audit for the Home v2 review (Derrick Dec 6 16:46): every reachable home-v2 state must
// draw with the shared @aerobeat/web-ui/menu-kit look, never the legacy Aqua glass screens.
//   flock ~/.dsh/projects/aerobeat/.browser.lock node design/menu-layouts/tools/style-audit.mjs [--depth 3] [--max 900] [--json out.json]
// Classification of every live kit item (alive, not removing, not hidden):
//   kit-common: kind 'panel' whose canvas painted the palette panel fill (kit fillPanel / part / onboardingPanel),
//               kind 'plate' with noMat (button(), chevrons, onboarding buttons, shared bars, tooltips).
//   LEGACY:     kind 'pill' | 'bubble' | 'ring' (glass corner()/heading() pills, orbs, rings), kind 'plate' with the
//               white cloud mat, a 'panel' that never painted the panel fill (old heading plates / glass panels),
//               and any visible DOM element other than the canvas, the Demo button and the hidden text input.
// The Demo picker (demo-*) and the producer-owned Premium tip (premium-*) are review/kit chrome and are skipped.
// Reachability: crawl from the legibility fixtures (every approved state) through every live target and every
// Demo action, replaying paths with the page's own onSelect callbacks (state discovery, not input proof).
import { FIXTURES } from './legibility.mjs';

export const SKIP = /^(demo-|premium-)/;
// Parts the shared kit itself creates (producer aerobeat-web-ui): the XR world keyboard keys and Done. They are
// the common kit by definition; restyling them is a producer change. calibrationPanel's tpose-ring is a flat
// palette plate since producer f1023406, so it is checked like every other part.
export const KIT_OWNED = /^(key-.+|(name|email|search)-keyboard-done)$/;

const ROOT_JS = FIXTURES; // every approved state (tools/legibility.mjs), including the style-audit states


/** Record every fill colour per canvas (e2e installs the same __mlDrawnFills registry itself). */
export async function installStyleHooks(page) {
  await page.addInitScript(() => {
    if (window.__mlDrawnFills) return;
    window.__mlDrawnFills = new WeakMap();
    const fill = CanvasRenderingContext2D.prototype.fill;
    CanvasRenderingContext2D.prototype.fill = function (...args) {
      const colours = window.__mlDrawnFills.get(this.canvas) ?? [];
      colours.push(String(this.fillStyle).replace(/\s/g, '').toLowerCase()); window.__mlDrawnFills.set(this.canvas, colours);
      return fill.apply(this, args);
    };
  });
}

/** Current-state classification. Returns { screen, items, legacy: [{key, kind, why}], dom: [...] }. */
export function auditLive(page) {
  return page.evaluate(([SKIP, KIT_OWNED]) => {
    const ml = window.__ml, skip = new RegExp(SKIP), kitOwned = new RegExp(KIT_OWNED);
    const norm = c => { const g = document.createElement('canvas').getContext('2d'); g.fillStyle = c; return String(g.fillStyle).replace(/\s/g, '').toLowerCase(); };
    const panelFill = norm(ml.palette.panelFill);
    const live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && !skip.test(i.key ?? ''));
    const legacy = [];
    for (const i of live) {
      const key = i.key ?? i.id;
      if (kitOwned.test(key)) continue;
      if (['pill', 'bubble', 'ring'].includes(i.kind)) legacy.push({ key, kind: i.kind, why: `glass ${i.kind}${i.corner ? ' (corner)' : ''}` });
      else if (i.kind === 'plate' && !i.noMat) legacy.push({ key, kind: i.kind, why: 'plate with legacy cloud mat' });
      else if (i.kind === 'panel' && !i.noMat && !(window.__mlDrawnFills?.get(i.canvas) ?? []).includes(panelFill))
        legacy.push({ key, kind: i.kind, why: 'panel without kit fillPanel' });
    }
    // DOM: anything visible besides the canvas, the review Demo button and the shared hidden text input.
    const allowed = el => el.id === 'c' || el.id === 'demo' || el.id === 'progress' || el.id === 'fade' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE'
      || (el.tagName === 'INPUT' && el.closest('body') && getComputedStyle(el).opacity === '0');
    const visible = el => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0.01 && r.width > 1 && r.height > 1; };
    const dom = [...document.body.children].filter(el => !allowed(el) && visible(el))
      .filter(el => !(el.id === 'fade' && !el.classList.contains('on')))
      .map(el => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}`);
    return { screen: window.__screen, items: live.length, legacy, dom };
  }, [SKIP.source, KIT_OWNED.source]);
}
export const auditClean = a => a.items > 0 && !a.legacy.length && !a.dom.length;

// ---- Kit render policy (Derrick Dec 7 18:53: every mesh, every state) -----------------------------
// Reference: .review/flicker/check.mjs. Walks every kit item (live, hidden and fading out) and every render
// meshInstance under its root. Material/layer policy applies to every mesh, hidden or not (kit owner review Dec 8):
// on kit.uiLayer only; depthWrite false; depthBias/slopeDepthBias 0; depthTest true unless the part is overlay/corner (kit modals, tooltips and the Premium tip set overlay); blended
// (transparent). Only drawn meshes (item not hidden, entity enabled in hierarchy) enter the drawOrder-uniqueness and
// parent-before-child checks.
export function meshWalk(page) { return page.evaluate(WALK); }
/** In-page walker (also run inside one evaluate with a fault injected, for the e2e negative control). */
export function WALK() {
  {
    const ml = window.__ml, kit = ml.kit, ui = kit.uiLayer, scene = ml.menu.app.scene;
    const name = id => scene.layers.getLayerById(id)?.name ?? String(id);
    const items = [...kit.items], bad = [], orders = new Map();
    const meshesOf = i => i.root.find(e => e.render).flatMap(e => e.render.meshInstances.map(mi => ({ e, mi })));
    const span = new Map();
    for (const i of items) {
      const key = i.key ?? i.id, overlay = Boolean(i.overlay || i.corner), why = new Set();
      let lo = Infinity, hi = -Infinity;
      for (const { e, mi } of meshesOf(i)) {
        const m = mi.material, layers = e.render.layers;
        if (layers.length !== 1 || layers[0] !== ui.id) why.add(`layer ${layers.map(name).join('+')}`);
        if (m.depthWrite) why.add('depthWrite');
        if (m.depthBias || m.slopeDepthBias) why.add(`depthBias ${m.depthBias}/${m.slopeDepthBias}`);
        if (m.depthTest === overlay) why.add(`depthTest ${m.depthTest}${overlay ? ' on overlay' : ''}`);
        if (!m.transparent) why.add('opaque');
        if (i.hidden || !(e.enabled && e.render.enabled)) continue; // drawOrder checks: drawn meshes only
        (orders.get(mi.drawOrder) ?? orders.set(mi.drawOrder, []).get(mi.drawOrder)).push(key);
        lo = Math.min(lo, mi.drawOrder); hi = Math.max(hi, mi.drawOrder);
      }
      if (why.size) bad.push({ key, why: [...why].join(', ') });
      span.set(i, [lo, hi]);
    }
    const dup = [...orders].filter(([, keys]) => keys.length > 1).map(([order, keys]) => ({ order, keys: [...new Set(keys)] }));
    const parent = [];
    for (const i of items) {
      const p = i.renderParent; if (!p || !span.has(p)) continue;
      const [clo] = span.get(i), [, phi] = span.get(p);
      if (Number.isFinite(clo) && Number.isFinite(phi) && clo <= phi) parent.push({ child: i.key ?? i.id, parent: p.key ?? p.id, parentMax: phi, childMin: clo });
    }
    const meshes = items.reduce((n, i) => n + meshesOf(i).length, 0);
    return { screen: window.__screen, items: items.length, meshes, hidden: items.filter(i => i.hidden).length, removing: items.filter(i => i.removing).length,
      overlays: items.filter(i => i.overlay || i.corner).map(i => i.key ?? i.id), policy: bad, duplicates: dup, parentOrder: parent };
  }
}
export const meshClean = w => w.meshes > 0 && !w.policy.length && !w.duplicates.length && !w.parentOrder.length;
export const meshSummary = w => JSON.stringify({ policy: w.policy.slice(0, 6).map(v => `${v.key}: ${v.why}`), dup: w.duplicates.slice(0, 4), parent: w.parentOrder.slice(0, 4), n: [w.policy.length, w.duplicates.length, w.parentOrder.length] });
export const auditSummary = a => JSON.stringify({ legacy: a.legacy.slice(0, 8).map(l => `${l.key}:${l.why}`), dom: a.dom, n: a.legacy.length });

// ---- Reachable-state crawl ---------------------------------------------------------------------
// Edges are either a live target key (its own onSelect) or `demo:<name>` (a Demo action). Keys that
// leave the page (fullscreen / XR / legal tabs) are not edges.
const NO_EDGE = /^(v2-utility-mode|demo-|premium-)/;
/** Replays a path from a fixture synchronously; returns false if a step is missing. */
export function replay(page, fixture, path) {
  return page.evaluate(async ([js, path]) => {
    window.open = () => null;
    const ml = window.__ml; ml.kit.hideTip?.(); ml.demo.close(); (0, eval)(js);
    for (const step of path) {
      await new Promise(r => setTimeout(r, 0));
      if (step.startsWith('demo:')) {
        const a = ml.demo.actions.find(x => x.name === step.slice(5)); if (!a) return false; a.onSelect?.();
      } else {
        const it = [...ml.kit.items].find(i => i.key === step && i.alive && !i.removing && !i.hidden && !i.disabled);
        if (!it?.target) return false; it.onSelect?.(it, 'click');
      }
    }
    await new Promise(r => setTimeout(r, 0));
    return true;
  }, [ROOT_JS[fixture], path]);
}
/** Live edges of the current state plus a signature for dedupe. */
export function edges(page) {
  return page.evaluate((NO_EDGE) => {
    const ml = window.__ml, no = new RegExp(NO_EDGE);
    const live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
    const keys = live.map(i => i.key ?? '').filter(Boolean);
    const targets = live.filter(i => i.target && !i.disabled && i.key && !no.test(i.key)).map(i => i.key);
    const sig = `${window.__screen}|${[...new Set(keys)].sort().join(',')}`;
    const area = `${window.__screen}:${ml.homeV2State?.panel ?? ''}:${ml.createV2State?.tab ?? ''}:${ml.recordingsV2State?.tab ?? ''}`;
    return { screen: window.__screen, area, sig, targets: [...new Set(targets)], demo: ml.demo.actions.map(a => 'demo:' + a.name) };
  }, NO_EDGE.source);
}

/** Breadth-first crawl over every fixture root. onState(state, audit) is called once per distinct signature. */
export async function crawl(page, { depth = 3, max = 900, perScreen = 4, roots = Object.keys(ROOT_JS), onState } = {}) {
  const seen = new Set(), queue = roots.map(fixture => ({ fixture, path: [] })), expanded = new Map(), tried = new Set();
  const demoSeen = new Set(); // global Demo actions: expand each once (their result does not depend on the screen)
  let n = 0;
  while (queue.length && n < max) {
    const node = queue.shift();
    // A target already followed from the same screen leads to the same place; skip the replay.
    const edgeKey = `${node.from}|${node.path.at(-1)}`;
    if (node.path.length && tried.has(edgeKey)) continue;
    if (node.path.length) tried.add(edgeKey);
    if (!await replay(page, node.fixture, node.path).catch(() => false)) continue;
    const e = await edges(page);
    if (seen.has(e.sig)) continue;
    seen.add(e.sig); n++;
    const audit = await auditLive(page), mesh = await meshWalk(page);
    if (process.env.AUDIT_VERBOSE) console.log(`${n} ${e.screen} ${node.fixture} > ${node.path.join(' > ')} ${audit.legacy.length ? 'LEGACY ' + audit.legacy.length : ''}${meshClean(mesh) ? '' : ' MESH ' + meshSummary(mesh)}`);
    await onState?.({ ...node, screen: e.screen }, audit, mesh);
    if (node.path.length >= depth || ['play'].includes(e.screen)) continue;
    // Bound breadth: each screen is expanded from at most perScreen distinct states.
    // Fixture roots always expand; otherwise each screen area (screen + Home/Create/Recordings tab) at most perScreen times.
    const x = expanded.get(e.area) ?? 0; if (node.path.length && x >= perScreen) continue; expanded.set(e.area, x + 1);
    const from = e.sig;
    for (const t of e.targets) queue.push({ fixture: node.fixture, path: [...node.path, t], from });
    for (const d of e.demo) {
      const k = `${e.screen}|${d}`;
      if (demoSeen.has(d) && !/^demo:(account-|interaction)/.test(d) && demoSeen.has(k)) continue;
      demoSeen.add(d); demoSeen.add(k);
      queue.push({ fixture: node.fixture, path: [...node.path, d], from: d });
    }
  }
  return { states: n, pending: queue.length };
}

// ---- Standalone runner -------------------------------------------------------------------------
if (import.meta.url === `file://${process.argv[1]}`) {
  const { serve, pw, GPU_ARGS } = await import('../../components/serve.mjs');
  const argv = process.argv.slice(2), opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
  const { server, url } = await serve();
  const browser = await pw.chromium.launch({ args: GPU_ARGS });
  const offenders = new Map(), screens = new Map();
  let bad = 0, meshBad = 0;
  try {
    const page = await (await browser.newContext({ viewport: { width: 1600, height: 1000 } })).newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await installStyleHooks(page);
    await page.goto(url.replace('/components/', '/menu-layouts/') + '?review=home-v2&screen=home-v2&e2e=1');
    await page.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
    const roots = opt('--roots')?.split(',');
    const r = await crawl(page, { depth: Number(opt('--depth') ?? 3), perScreen: Number(opt('--per-screen') ?? 4), max: Number(opt('--max') ?? 900), ...(roots ? { roots } : {}),
      onState: (s, a, w) => {
        screens.set(s.screen, (screens.get(s.screen) ?? 0) + 1);
        if (!meshClean(w)) { meshBad++; if (meshBad <= 20) console.log(`MESH ${s.screen} (${s.fixture} > ${s.path.join(' > ')}) ${meshSummary(w)}`); }
        if (auditClean(a)) return;
        bad++;
        const o = offenders.get(s.screen) ?? { keys: new Map(), dom: new Set(), via: `${s.fixture} > ${s.path.join(' > ')}` };
        for (const l of a.legacy) o.keys.set(l.key.replace(/\d+$/, '#'), l.why);
        for (const d of a.dom) o.dom.add(d);
        offenders.set(s.screen, o);
      } });
    console.log(`crawled ${r.states} distinct states (${r.pending} unexpanded) over ${screens.size} screens: ${[...screens.keys()].sort().join(' ')}`);
    const out = {};
    for (const [screen, o] of [...offenders].sort()) {
      out[screen] = { keys: Object.fromEntries(o.keys), dom: [...o.dom], via: o.via };
      console.log(`LEGACY ${screen}  (via ${o.via})\n   ${[...o.keys].map(([k, w]) => `${k} [${w}]`).join('\n   ')}${o.dom.size ? '\n   DOM ' + [...o.dom].join(', ') : ''}`);
    }
    if (opt('--json')) (await import('node:fs')).writeFileSync(opt('--json'), JSON.stringify({ screens: Object.fromEntries(screens), offenders: out }, null, 1));
    if (errors.length) console.log('page errors', [...new Set(errors)].slice(0, 8));
    console.log(bad ? `${offenders.size} screens with legacy renderers` : 'clean: no legacy renderers');
    console.log(meshBad ? `${meshBad} states break the kit render policy` : `render policy clean on all ${r.states} states`);
    bad += meshBad;
  } finally { await browser.close(); server.close(); }
  process.exit(bad ? 1 : 0);
}
