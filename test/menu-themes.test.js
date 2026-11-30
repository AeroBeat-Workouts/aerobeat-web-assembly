// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { createThemeRegistry, createThemeSwitcher, THEME_STORAGE_KEY } from "../src/menu/themes.js";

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
