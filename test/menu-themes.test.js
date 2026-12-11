// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { createThemeRegistry, createThemeSwitcher, THEME_STORAGE_KEY } from "../src/menu/themes.js";
import { createThemeWorld, fadeTheme } from '../src/menu/theme-world.js';
import { EventHandler } from 'playcanvas';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

/** @typedef {import("@aerobeat/web-contracts/menu-theme-contracts").MenuTheme} MenuTheme */

/** A minimal theme that satisfies the menu theme contract. @param {string} id @returns {MenuTheme} */
function fakeTheme(id) {
  const noop = () => {};
  const step = { duration: 0.3, ease: (/** @type {number} */ k) => k };
  const visual = { build: () => ({ depth: 1, position: [0, 0], center: [0, 0], hit: { width: 1, height: 1 } }), update: noop, setContent: noop };
  return /** @type {MenuTheme} */ ({
    schema: "aerobeat/menu_theme", version: 2, id, name: id.toUpperCase(), themeVersion: "0.1.0",
    palette: { ink: "#112233" }, typeface: "Sans",
    view: { eyeHeight: 1, horizonY: 500, clearColor: "#000000", farClip: 100 },
    motion: { hide: step, show: step, showDelay: 0, hideStagger: 0, showStagger: 0, glide: { delay: 0, duration: 1 }, swap: { out: 0.1, in: 0.1 } },
    load: async () => {}, environment: { sky: { kind: "equirect", url: "sky.jpg" } }, update: noop, warmUp: noop,
    art: { info: noop, recommendation: noop, song: noop, label: noop, action: noop },
    targets: { hero: visual, recommendation: visual, songItem: visual, secondary: visual, primaryAction: visual },
    wrist: { build: () => ({ entity: null, rim: 1 }), update: noop }
  });
}

function memoryStorage(initial = /** @type {Record<string, string>} */ ({})) {
  const data = new Map(Object.entries(initial));
  return { data, getItem: (/** @type {string} */ k) => data.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data.set(k, v); } };
}

function registry(storage = memoryStorage()) {
  const r = createThemeRegistry({ defaultId: "aqua", storage });
  r.register(fakeTheme("aqua"));
  r.register(fakeTheme("aero"));
  return r;
}

test("register, list and choose themes; the choice is remembered in storage", () => {
  const storage = memoryStorage();
  const r = registry(storage);
  assert.deepEqual(r.list().map((t) => [t.id, t.name]), [["aqua", "AQUA"], ["aero", "AERO"]]);
  assert.equal(r.current().id, "aqua", "nothing stored: the default");
  assert.equal(r.choose("aero").id, "aero");
  assert.equal(storage.data.get(THEME_STORAGE_KEY), "aero");
  assert.equal(registry(storage).current().id, "aero", "a new registry on the same storage (a reload) keeps the choice");
  assert.equal(r.nextId(), "aqua", "nextId wraps around");
});

test("register rejects invalid themes and duplicate ids", () => {
  const r = registry();
  assert.throws(() => r.register(/** @type {MenuTheme} */ ({ ...fakeTheme("bad"), view: { eyeHeight: -1 } })), /invalid menu theme: .*view\.eyeHeight/);
  assert.throws(() => r.register(fakeTheme("aqua")), /already registered/);
  assert.throws(() => r.choose("missing"), TypeError);
});

test("an unknown stored id falls back to the default", () => {
  const r = registry(memoryStorage({ [THEME_STORAGE_KEY]: "retired-theme" }));
  assert.equal(r.current().id, "aqua");
});

test("a stored theme that no longer passes the contract falls back to the default", () => {
  const r = registry(memoryStorage({ [THEME_STORAGE_KEY]: "aero" }));
  const aero = /** @type {MenuTheme} */ (r.get("aero"));
  /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (aero.targets)).hero = undefined;   // broken after registration
  assert.equal(r.current().id, "aqua");
  assert.throws(() => r.choose("aero"), TypeError);
});

test("blocked storage keeps the choice in memory; a missing default is an error", () => {
  const throwing = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  const r = registry(/** @type {ReturnType<typeof memoryStorage>} */ (/** @type {unknown} */ (throwing)));
  r.choose("aero");
  assert.equal(r.current().id, "aero");
  const empty = createThemeRegistry({ defaultId: "aqua", storage: null });
  assert.throws(() => empty.current(), /default menu theme aqua/);
});

test("the switcher destroys the old menu and its canvas before starting the next theme", async () => {
  const r = registry();
  /** @type {string[]} */
  const log = [];
  /** @type {{id: number, removed: boolean, remove(): void}[]} */
  const canvases = [];
  let n = 0;
  const container = { appendChild: (/** @type {unknown} */ c) => c };
  const switcher = createThemeSwitcher({
    registry: r, container,
    makeCanvas: () => {
      const c = { id: ++n, removed: false, remove() { this.removed = true; log.push(`remove canvas ${this.id}`); } };
      canvases.push(c);
      return /** @type {HTMLCanvasElement} */ (/** @type {unknown} */ (c));
    },
    start: async (theme, canvas) => {
      const id = /** @type {{id: number}} */ (/** @type {unknown} */ (canvas)).id;
      log.push(`start ${theme.id} on ${id}`);
      await new Promise((ok) => setTimeout(ok, 5));
      return { theme: theme.id, destroy: () => log.push(`destroy ${theme.id}`) };
    }
  });
  await switcher.show();
  // two switches requested at once run one after the other
  const a = switcher.show("aero"), b = switcher.show("aqua");
  await Promise.all([a, b]);
  assert.equal(switcher.theme?.id, "aqua");
  assert.equal(r.current().id, "aqua");
  await switcher.destroy();
  assert.deepEqual(log, [
    "start aqua on 1",
    "destroy aqua", "remove canvas 1", "start aero on 2",
    "destroy aero", "remove canvas 2", "start aqua on 3",
    "destroy aqua", "remove canvas 3"
  ]);
  assert.ok(canvases.every((c) => c.removed));
  assert.equal(switcher.menu, null);
});

test('native in-place swaps serialize rapidly requested worlds and preserve the menu/canvas', async () => {
  const r = registry(), events = [];
  const native = { destroy() { events.push('destroy'); }, xr: { active: true } };
  const switcher = createThemeSwitcher({ registry: r, container: { appendChild() {} },
    makeCanvas: () => ({ remove() { events.push('remove'); } }), start: async () => native,
    retheme: async (menu, theme) => { assert.equal(menu, native); events.push(theme.id); await Promise.resolve(); return true; } });
  await switcher.show();
  await Promise.all([switcher.show('aero'), switcher.show('aqua')]);
  assert.deepEqual(events, ['aero', 'aqua']);
  assert.equal(switcher.menu, native); assert.equal(r.current().id, 'aqua');
  await switcher.destroy(); assert.deepEqual(events, ['aero', 'aqua', 'destroy', 'remove']);
});

test('failed native fade leaves the previous choice and queue usable', async () => {
  const r = registry(); let fail = true;
  const switcher = createThemeSwitcher({ registry: r, container: { appendChild() {} }, makeCanvas: () => ({ remove() {} }),
    start: async () => ({ destroy() {} }), retheme: async () => { if (fail) throw new Error('cancelled'); return true; } });
  await switcher.show(); await assert.rejects(switcher.show('aero'), /cancelled/);
  assert.equal(r.current().id, 'aqua'); fail = false;
  await switcher.show('aero'); assert.equal(r.current().id, 'aero'); await switcher.destroy();
});

test('fade uses rendered app frames, reaches black before resolving, and detaches listeners', async () => {
  const app = new EventHandler(), values = [], material = { setParameter(_key, value) { values.push(value); } };
  let done = false;
  const task = fadeTheme(app, material, 0, 1, () => true).then(() => { done = true; });
  app.fire('update', .125); app.fire('postrender'); await Promise.resolve();
  assert.equal(done, false); assert.equal(values.at(-1), .5);
  app.fire('update', .125); await Promise.resolve(); assert.equal(done, false);
  app.fire('postrender'); await task; assert.equal(values.at(-1), 1);
  for (const event of ['update', 'postrender', 'destroy']) assert.equal(app.hasEvent(event), false);
  const back = fadeTheme(app, material, 1, 0, () => true); app.fire('update', .25); app.fire('postrender'); await back;
  assert.equal(values.at(-1), 0);
});

for (const reason of ['exit', 'destroy']) test(`fade cancels on ${reason} without retaining frame listeners`, async () => {
  const app = new EventHandler(); let active = true;
  const task = fadeTheme(app, { setParameter() {} }, 0, 1, () => active);
  if (reason === 'exit') { active = false; app.fire('update', .1); } else app.fire('destroy');
  await assert.rejects(task, { name: 'AbortError' });
  for (const event of ['update', 'postrender', 'destroy']) assert.equal(app.hasEvent(event), false);
});

test('world disposal retires supplier entities and GPU allocations, not the shared app or quad', () => {
  const created = [];
  class Resource { constructor() { this.releases = 0; created.push(this); } destroy() { this.releases++; } }
  const shared = { quad: new Resource(), time: 7, entity: () => new Resource(), mesh: () => new Resource(), texture: () => new Resource() };
  const world = createThemeWorld(Object.fromEntries(['Mesh', 'Texture', 'StandardMaterial', 'ShaderMaterial'].map(name => [name, Resource])), shared);
  const ctx = world.context;
  ctx.entity('world'); ctx.mesh(); ctx.texture(); new ctx.pc.Mesh(); new ctx.pc.Texture(); new ctx.pc.ShaderMaterial();
  assert.equal(ctx.quad, shared.quad); shared.time = 8; assert.equal(ctx.time, 8);
  world.dispose(); world.dispose();
  assert.equal(shared.quad.releases, 0);
  for (const resource of created.slice(1)) assert.equal(resource.releases, 1);
  assert.equal(new ctx.pc.Texture().releases, 1, 'late asynchronous allocations are immediately released');
});

function nativeWorldSwitch(overrides = {}) {
  const source = readFileSync(new URL('../src/menu/runtime.js', import.meta.url), 'utf8');
  const begin = source.indexOf('  async function switchTheme(next, apply) {');
  const end = source.indexOf('\n  // content textures', begin);
  const events = [], session = {}, cover = { root: { enabled: false }, material: { setParameter() {} } };
  const f = { assertMenuTheme() {}, stockUi: false, destroyed: false, changingTheme: false, loadingTheme: false,
    theme: { id: 'aqua' }, app: { xr: { session } }, xr: { active: true }, marks: [], sky: {},
    themeFade: () => cover, fadeTheme: async (_app, _material, from, to, valid) => { assert.equal(valid(), true); events.push(`fade:${from}-${to}`); },
    verbs: { destroy() { events.push('verbs'); } }, world: { dispose() { events.push('dispose'); } }, pc: {}, ctx: {},
    createThemeWorld: () => ({ dispose() { events.push('dispose-new'); } }), loadWorld: async () => { events.push('load'); }, ...overrides };
  const context = vm.createContext(f);
  const swap = vm.runInContext(`${source.slice(begin, end)}\nswitchTheme`, context);
  return { swap, f, events, cover, session };
}

test('real runtime swap fades black before retiring world, installs before fade-in, and preserves native session', async () => {
  const { swap, f, events, cover, session } = nativeWorldSwitch();
  await swap({ id: 'aero' }, () => events.push('apply'));
  assert.deepEqual(events, ['fade:0-1', 'verbs', 'dispose', 'load', 'apply', 'fade:1-1', 'fade:1-0']);
  assert.equal(f.app.xr.session, session); assert.equal(f.theme.id, 'aero');
  assert.equal(f.changingTheme, false); assert.equal(cover.root.enabled, false);
});

test('real runtime cancellation before black does not dispose the running world', async () => {
  const error = Object.assign(new Error('exit'), { name: 'AbortError' });
  const { swap, events, f, cover } = nativeWorldSwitch({ fadeTheme: async () => { throw error; } });
  await assert.rejects(swap({ id: 'aero' }, () => {}), { name: 'AbortError' });
  assert.deepEqual(events, []); assert.equal(f.theme.id, 'aqua'); assert.equal(cover.root.enabled, false);
});

test('real runtime exit during loading completes the installed world as desktop without another native fade', async () => {
  const f = nativeWorldSwitch();
  f.f.loadWorld = async () => { f.events.push('load'); f.f.xr.active = false; };
  await f.swap({ id: 'aero' }, () => f.events.push('apply'));
  assert.deepEqual(f.events, ['fade:0-1', 'verbs', 'dispose', 'load', 'apply']);
  assert.equal(f.f.theme.id, 'aero'); assert.equal(f.cover.root.enabled, false);
});

test('real runtime rejects overlapping direct swaps without disposing either world', async () => {
  const f = nativeWorldSwitch({ changingTheme: true });
  await assert.rejects(f.swap({ id: 'aero' }, () => {}), /already running/);
  assert.deepEqual(f.events, []);
});

test('real runtime destruction while supplier load awaits retires every late allocation and never applies or fades in', async () => {
  const allocated = [];
  class Resource { constructor() { this.releases = 0; allocated.push(this); } destroy() { this.releases++; } }
  const pc = Object.fromEntries(['Mesh', 'Texture', 'StandardMaterial', 'ShaderMaterial'].map(name => [name, Resource]));
  const ctx = { entity: () => new Resource(), mesh: () => new Resource(), texture: () => new Resource() };
  let resume, entered;
  const pendingImage = new Promise(resolve => { resume = resolve; });
  const loading = new Promise(resolve => { entered = resolve; });
  const run = nativeWorldSwitch({ pc, ctx, createThemeWorld });
  run.f.loadWorld = async () => {
    const context = run.f.world.context;
    context.entity('before-image'); new context.pc.Texture();
    entered(); await pendingImage;
    // A supplier continuation can still allocate after the owning runtime has gone away.
    context.entity('late-image-root'); context.mesh(); context.texture();
    for (const Type of [context.pc.Mesh, context.pc.Texture, context.pc.StandardMaterial, context.pc.ShaderMaterial]) new Type();
    run.f.world.own(new Resource());
  };
  const swapping = run.swap({ id: 'aero' }, () => run.events.push('apply'));
  await loading;
  // Same owning actions as runtime.destroy while theme.load is pending.
  run.f.destroyed = true; run.f.world.dispose();
  assert.equal(allocated.length, 2); assert.ok(allocated.every(resource => resource.releases === 1));
  resume(); await swapping;
  run.f.world.dispose();
  assert.equal(allocated.length, 10);
  assert.ok(allocated.every(resource => resource.releases === 1), 'late resources/entities retire immediately, not on a second dispose');
  assert.deepEqual(run.events, ['fade:0-1', 'verbs', 'dispose']);
  assert.equal(run.f.changingTheme, false); assert.equal(run.f.loadingTheme, false); assert.equal(run.cover.root.enabled, false);
});

test('real runtime failed world load disposes partial resources and restores the previous world', async () => {
  let calls = 0;
  const { swap, events, f } = nativeWorldSwitch({ loadWorld: async () => { if (++calls === 1) throw new Error('asset load'); } });
  await assert.rejects(swap({ id: 'aero' }, () => {}), /asset load/);
  assert.equal(calls, 2); assert.equal(f.theme.id, 'aqua'); assert.ok(events.includes('dispose-new'));
  assert.equal(f.changingTheme, false); assert.equal(f.loadingTheme, false);
});

test("a failed start leaves the switcher usable", async () => {
  const r = registry();
  let fail = true;
  const switcher = createThemeSwitcher({
    registry: r, container: { appendChild: (c) => c },
    makeCanvas: () => /** @type {HTMLCanvasElement} */ (/** @type {unknown} */ ({ remove() {} })),
    start: async (theme) => { if (fail) throw new Error("no WebGL"); return { id: theme.id, destroy() {} }; }
  });
  await assert.rejects(switcher.show("aero"), /no WebGL/);
  fail = false;
  assert.equal((await switcher.show()).id, "aero", "the choice was remembered even though the start failed");
});
