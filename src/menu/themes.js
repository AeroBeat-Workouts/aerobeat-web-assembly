// @ts-check
// Menu theme registry and selection: register themes by id, list them, choose one and
// remember the choice, and switch the running menu to another theme.
//
// The stored choice is only a hint. If it names a theme that is not registered, or one
// that no longer satisfies the menu theme contract, the registry falls back to the default.

import { menuThemeProblems } from "@aerobeat/web-contracts/menu-theme-contracts";

/** @typedef {import("@aerobeat/web-contracts/menu-theme-contracts").MenuTheme} MenuTheme */

/**
 * Where the chosen theme id is remembered (localStorage by default).
 * @typedef {{getItem(key: string): string | null, setItem(key: string, value: string): void}} ThemeStorage
 */

/**
 * What a theme picker shows for one theme.
 * @typedef {{id: string, name: string, themeVersion: string, typeface: string, palette: Readonly<Record<string, string>>}} ThemeSummary
 */

/** localStorage key holding the chosen menu theme id. */
export const THEME_STORAGE_KEY = "aerobeat.menuTheme";

/** @returns {ThemeStorage | null} */
function browserStorage() {
  try {
    return /** @type {ThemeStorage | undefined} */ (globalThis.localStorage) ?? null;
  } catch {
    return null;   // storage blocked (privacy mode, sandboxed frame)
  }
}

/**
 * Creates a theme registry.
 * @param {Object} options
 * @param {string} options.defaultId Theme used when nothing usable is stored. Register it before reading `current()`.
 * @param {ThemeStorage | null} [options.storage] Defaults to `localStorage`; `null` keeps the choice in memory only.
 * @param {string} [options.storageKey]
 */
export function createThemeRegistry({ defaultId, storage = browserStorage(), storageKey = THEME_STORAGE_KEY }) {
  /** @type {Map<string, MenuTheme>} */
  const themes = new Map();
  /** @type {string | null} */
  let memory = null;

  /** @returns {string | null} */
  function read() {
    if (!storage) return memory;
    try { return storage.getItem(storageKey); } catch { return memory; }
  }
  /** @param {string} id */
  function write(id) {
    memory = id;
    try { storage?.setItem(storageKey, id); } catch { /* storage full or blocked: keep it in memory */ }
  }
  /** A registered theme that still passes the contract, or null. @param {string | null} id */
  function usable(id) {
    const theme = id === null ? undefined : themes.get(id);
    return theme && menuThemeProblems(theme).length === 0 ? theme : null;
  }

  return {
    /**
     * Adds a theme. Throws a TypeError listing every contract problem, or on a duplicate id.
     * @param {MenuTheme} theme
     * @returns {MenuTheme}
     */
    register(theme) {
      const problems = menuThemeProblems(theme);
      if (problems.length) throw new TypeError(`invalid menu theme: ${problems.join("; ")}`);
      if (themes.has(theme.id)) throw new TypeError(`menu theme ${theme.id} is already registered`);
      themes.set(theme.id, theme);
      return theme;
    },
    /** Registered themes in registration order. @returns {ThemeSummary[]} */
    list() {
      return [...themes.values()].map(({ id, name, themeVersion, typeface, palette }) => ({ id, name, themeVersion, typeface, palette }));
    },
    /** @param {string} id @returns {MenuTheme | null} */
    get(id) { return themes.get(id) ?? null; },
    /**
     * The chosen theme: the stored id when it is registered and valid, otherwise the default.
     * @returns {MenuTheme}
     */
    current() {
      const theme = usable(read()) ?? usable(defaultId);
      if (!theme) throw new Error(`default menu theme ${defaultId} is not registered or is invalid`);
      return theme;
    },
    /**
     * Chooses a theme and remembers it. Throws when the id is unknown or the theme is invalid.
     * @param {string} id
     * @returns {MenuTheme}
     */
    choose(id) {
      const theme = usable(id);
      if (!theme) throw new TypeError(`menu theme ${id} is not registered or is invalid`);
      write(id);
      return theme;
    },
    /** The id after the current theme, wrapping around (a one-button picker cycles with it). @returns {string} */
    nextId() {
      const ids = [...themes.keys()];
      return ids[(ids.indexOf(this.current().id) + 1) % ids.length];
    }
  };
}

/** @typedef {ReturnType<typeof createThemeRegistry>} ThemeRegistry */

/**
 * Runs a menu with the registry's chosen theme and switches it at runtime.
 *
 * Every theme gets a fresh canvas: switching destroys the old menu (its listeners, entities
 * and WebGL context), removes its canvas, then starts the new theme. Switches run one at a
 * time; a request made while one is running waits for it.
 *
 * @template {{destroy(): void}} M
 * @param {Object} options
 * @param {ThemeRegistry} options.registry
 * @param {{appendChild(node: HTMLCanvasElement): unknown}} options.container Element the canvas goes into.
 * @param {(theme: MenuTheme, canvas: HTMLCanvasElement) => Promise<M>} options.start Creates the menu (usually `createMenu`).
 * @param {(menu: M, theme: MenuTheme) => Promise<boolean>} [options.retheme] In-place native XR swap; false retains desktop replacement.
 * @param {() => HTMLCanvasElement} [options.makeCanvas]
 */
export function createThemeSwitcher({ registry, container, start, retheme, makeCanvas = () => document.createElement("canvas") }) {
  /** @type {M | null} */
  let menu = null;
  /** @type {HTMLCanvasElement | null} */
  let canvas = null;
  /** @type {MenuTheme | null} */
  let theme = null;
  /** @type {Promise<unknown>} */
  let queue = Promise.resolve();

  /** @param {MenuTheme} next */
  async function run(next) {
    const previous = theme;
    registry.choose(next.id);
    if (menu && retheme) {
      try {
        if (await retheme(menu, next)) { theme = next; return menu; }
      } catch (error) {
        // A host callback may fail after the new world is installed. Keep identity truthful.
        const installed = /** @type {{theme?: MenuTheme}} */ (menu).theme ?? previous;
        if (installed) registry.choose(installed.id);
        throw error;
      }
    }
    menu?.destroy();
    canvas?.remove();
    menu = null;
    theme = null;
    canvas = makeCanvas();
    container.appendChild(canvas);
    menu = await start(next, canvas);
    theme = next;
    return menu;
  }

  return {
    /** The running menu, or null while a switch is in progress. */
    get menu() { return menu; },
    /** The running menu's theme, or null while a switch is in progress. */
    get theme() { return theme; },
    /**
     * Starts the menu with a theme (default: the registry's current choice) and remembers the choice.
     * @param {string} [id]
     * @returns {Promise<M>}
     */
    show(id) {
      const next = id === undefined ? registry.current() : registry.get(id);
      if (!next || menuThemeProblems(next).length) throw new TypeError(`menu theme ${id} is not registered or is invalid`);
      const job = queue.then(() => run(next));
      queue = job.catch(() => {});
      return job;
    },
    /** Destroys the running menu and removes its canvas. @returns {Promise<void>} */
    destroy() {
      const job = queue.then(() => { menu?.destroy(); canvas?.remove(); menu = null; canvas = null; theme = null; });
      queue = job.catch(() => {});
      return job;
    }
  };
}
