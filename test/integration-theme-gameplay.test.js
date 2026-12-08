// @ts-check
// Source boundary regression: execute the real build mapping and menu-start binding without DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { themeKitGameplay, applyThemeKitGameplay, defaultThemeKitGameplay } from '../src/theme-kit-gameplay.js';

const text = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = text('../src/integration/app.js');
const config = text('../vite.integration.config.js');
const gameSource = text('../src/index.js');
const ids = ['frutiger-aqua', 'frutiger-aero', 'winter-holidays', 'new-years'];
const packages = ids.map(id => ({ name: `@aerobeat/theme-${id}`, path: fileURLToPath(new URL(`../node_modules/@aerobeat/theme-${id}`, import.meta.url)) }));
const manifests = Object.fromEntries(packages.map(({ path }) => { const kit = JSON.parse(readFileSync(`${path}/theme.json`, 'utf8')); return [kit.id, kit]; }));

function bundledKits() {
  const begin = config.indexOf('const themeKits =');
  const end = config.indexOf('export default', begin);
  assert.ok(begin >= 0 && end > begin, 'actual build manifest mapping exists');
  const define = config.match(/__AEROBEAT_THEME_KITS__:\s*([^,\n]+)/u)?.[1];
  assert.ok(define, 'actual build exports the manifest define');
  // Never import the config: its supplier preparation would rewrite shared snapshots.
  return JSON.parse(vm.runInNewContext(`${config.slice(begin, end)}\n${define}`, { packages: [...packages, { name: '@aerobeat/web-renderer', path: '/not-a-theme' }], readFileSync }));
}

function startup(kits = bundledKits()) {
  const events = [];
  const renderer = {
    setGameplayTheme(value) { this.theme = value; events.push('colors'); },
    setXrFloor(value) { this.floor = value; events.push('floor'); }
  };
  const begin = gameSource.indexOf('  setThemeKit(kit) {');
  const end = gameSource.indexOf('\n  /**', begin);
  assert.ok(begin >= 0 && end > begin);
  const game = vm.runInNewContext(`({${gameSource.slice(begin, end)}})`, { themeKitGameplay, applyThemeKitGameplay });
  game.graph = { renderer };
  game.themeKitSettings = defaultThemeKitGameplay;
  const bindingBegin = app.indexOf('const switcher = createThemeSwitcher({');
  const bindingEnd = app.indexOf('await switcher.show();', bindingBegin);
  assert.ok(bindingBegin >= 0 && bindingEnd > bindingBegin, 'real shared initial/switch startup binding exists');
  const kitDeclaration = app.match(/const themeKits = __AEROBEAT_THEME_KITS__;/u)?.[0];
  assert.ok(kitDeclaration, 'app consumes the build define');
  const worldCalls = [];
  const noop = () => {};
  const start = vm.runInNewContext(`${kitDeclaration}\n${app.slice(bindingBegin, bindingEnd)}\nswitcher.start`, {
    __AEROBEAT_THEME_KITS__: kits, game, registry: {}, layer: {}, pc: {}, content: {}, onPlay: noop, onItem: noop,
    createThemeSwitcher: options => options,
    async createMenu(options) {
      events.push('world');
      worldCalls.push({ themeId: options.theme.id, settings: game.themeKitSettings, floor: renderer.floor, colors: renderer.theme });
      return { app: { on: noop } };
    },
    overlays: null, kitHost: null, menu: null, camera: null,
    prepareNextSong: noop, mountVrButton: noop, mountCameraButton: noop, mediapipeAssets: noop,
    mountPlaylistThemeToggle: noop, mountDmca: noop, installPlaces: async () => {},
    URLSearchParams, location: { search: '' }
  });
  return { start, game, renderer, events, worldCalls };
}

function assertApplied(call, kit) {
  assert.equal(call.themeId, kit.id);
  assert.deepEqual(call.settings, themeKitGameplay(kit));
  assert.deepEqual(call.floor, { radius: kit.floor.radius, topHeight: kit.floor.topHeight, trackJoin: kit.floor.trackJoin });
  assert.deepEqual(call.colors, { noteColors: kit.gameplay.noteColors, playfieldColor: kit.gameplay.playfieldColor });
}

test('build define includes exact gameplay and floor from all four pinned package manifests', () => {
  const kits = bundledKits();
  assert.deepEqual(Object.keys(kits).sort(), [...ids].sort());
  for (const id of ids) {
    const { gameplay, floor } = manifests[id];
    assert.deepEqual(kits[id], { id, gameplay, floor });
  }
  assert.equal(kits['frutiger-aqua'].floor.radius, 1.5);
  assert.equal(kits['frutiger-aqua'].floor.topHeight, 0.012);
  assert.equal(kits['frutiger-aqua'].floor.trackJoin.width, 2.52);
});

test('actual first Aqua startup applies its raised floor and authored colors before world creation', async () => {
  const f = startup();
  await f.start({ id: 'frutiger-aqua' }, {});
  assert.deepEqual(f.events, ['colors', 'floor', 'world']);
  assertApplied(f.worldCalls[0], manifests['frutiger-aqua']);
  assert.notEqual(f.renderer.floor.topHeight, defaultThemeKitGameplay.xrFloor.topHeight);
});

test('every actual theme-switch startup replaces prior floor and colors, including return to Aqua', async () => {
  const f = startup();
  for (const id of [...ids, 'frutiger-aqua']) {
    f.events.length = 0;
    await f.start({ id }, {});
    assert.deepEqual(f.events, ['colors', 'floor', 'world'], id);
    assertApplied(f.worldCalls.at(-1), manifests[id]);
  }
});

test('invalid current manifest cannot create a world while retaining stale gameplay settings', async () => {
  const kits = bundledKits();
  kits['frutiger-aqua'].floor.topHeight = 'invalid';
  const f = startup(kits);
  await assert.rejects(f.start({ id: 'frutiger-aqua' }, {}), /floor.topHeight/u);
  assert.equal(f.worldCalls.length, 0);
  assert.equal(f.game.themeKitSettings, defaultThemeKitGameplay);
});
