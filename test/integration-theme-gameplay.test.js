// @ts-check
// Source boundary regression: execute the real build mapping and menu-start binding without DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { EventHandler, Mat4, Quat, Vec3 } from 'playcanvas';
// Default exercises the actual pinned supplier; an explicit source URL permits pre-intake supplier checks without repinning or rewriting snapshots.
const { buildGameplaySceneModel, defaultRendererThemeTokens, gameplayAssetForRole, resolveGameplayAssetUrl, xrTrackJoinGeometry } = await import(process.env.AEROBEAT_RENDERER_SOURCE_URL ?? '@aerobeat/web-renderer');
import { deriveObstacleGridMask } from '@aerobeat/web-contracts/obstacle-contracts';
import { createXrCalibration, xrModeCalibration, xrRendererRig } from '../src/xr-equipment-source.js';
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
  const loadingBegin = app.indexOf('function placeholderContent() {');
  const loadingEnd = app.indexOf('\n}', loadingBegin) + 2;
  assert.ok(loadingBegin >= 0 && loadingEnd > loadingBegin, 'actual private stock boot input exists');
  const start = vm.runInNewContext(`${kitDeclaration}\n${app.slice(loadingBegin, loadingEnd)}\n${app.slice(bindingBegin, bindingEnd)}\nswitcher.start`, {
    __AEROBEAT_THEME_KITS__: kits, game, registry: {}, layer: {}, pc: {}, content: {}, onPlay: noop, onItem: noop,
    createThemeSwitcher: options => options,
    async createMenu(options) {
      events.push('world');
      worldCalls.push({ themeId: options.theme.id, settings: game.themeKitSettings, floor: renderer.floor, colors: renderer.theme });
      return { app: new EventHandler() };
    },
    overlays: null, kitHost: null, menu: null, camera: null,
    bindMenuTypeface: noop, imageRefreshApp: null, pumpImages: noop,
    state: {}, menuCovers: noop, imageFor: noop, refreshRound5: noop,
    prepareNextSong: noop, mountVrButton: noop, mountCameraButton: noop, mediapipeAssets: noop,
    mountPlaylistThemeToggle: noop, mountDmca: noop, installPlaces: async () => {},
    URLSearchParams, location: { search: '' }
  });
  return { start, game, renderer, events, worldCalls };
}

test('theme replacement releases only the parked world owned by the retiring app', async () => {
  const f = startup();
  const aero = await f.start({ id: 'frutiger-aero' }, {});
  const detached = [];
  Object.assign(f.renderer, { app: aero.app, hosted: { parked: true }, detach() { detached.push(this.app); } });
  assert.equal(detached.length, 0);
  aero.app.fire('destroy', aero.app);
  assert.deepEqual(detached, [aero.app]);
  const aqua = await f.start({ id: 'frutiger-aqua' }, {});
  aqua.app.fire('destroy', aqua.app);
  assert.equal(detached.length, 1, 'another app must not release the renderer');
});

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

// Read real vertex positions, not manifest dimensions or scene-object scale (track scale is 1).
// These pinned assets have one identity mesh node; reject drift rather than ignore GLB transforms.
const assetVertices = new Map();
function verticesFor(assetId) {
  if (assetVertices.has(assetId)) return assetVertices.get(assetId);
  const bytes = readFileSync(new URL(resolveGameplayAssetUrl(assetId)));
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8'));
  assert.equal(gltf.nodes.length, 1);
  const node = gltf.nodes[0];
  assert.ok(!node.matrix && !node.translation && !node.rotation && !node.scale, 'account for any new authored node transform');
  const binaryOffset = 20 + jsonLength + 8;
  const points = [];
  for (const primitive of gltf.meshes[node.mesh].primitives) {
    // Test the glass that supports the targets, not decorative rails or unused vertices.
    if (assetId === gameplayAssetForRole('track').id && gltf.materials[primitive.material].name !== 'mat/blue_glass') continue;
    const accessor = gltf.accessors[primitive.attributes.POSITION], view = gltf.bufferViews[accessor.bufferView];
    assert.equal(accessor.componentType, 5126);
    assert.equal(accessor.type, 'VEC3');
    assert.ok(!accessor.sparse);
    const indices = gltf.accessors[primitive.indices], indexView = gltf.bufferViews[indices.bufferView];
    assert.ok(!indices.sparse);
    const indexReaders = { 5121: ['readUInt8', 1], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4] };
    const reader = indexReaders[indices.componentType];
    assert.ok(reader, 'supported GLB index component type');
    for (let i = 0; i < indices.count; i++) {
      const vertex = bytes[reader[0]](binaryOffset + (indexView.byteOffset ?? 0) + (indices.byteOffset ?? 0) + i * reader[1]);
      assert.ok(vertex < accessor.count);
      const offset = binaryOffset + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0) + vertex * (view.byteStride ?? 12);
      points.push(new Vec3(bytes.readFloatLE(offset), bytes.readFloatLE(offset + 4), bytes.readFloatLE(offset + 8)));
    }
  }
  assert.ok(points.length, 'actual indexed mesh must be present');
  assetVertices.set(assetId, points);
  return points;
}

function lateralExtent(object) {
  // Same local TRS as renderer-facade; preserve mesh size, target scale and authored rotation.
  const matrix = new Mat4().setTRS(new Vec3(object.position.x, object.position.y, object.position.z),
    new Quat().setFromEulerAngles(0, 0, object.rotationZRad * 180 / Math.PI),
    new Vec3(object.scale.x, object.scale.y, object.scale.z));
  const xs = verticesFor(object.assetId).map(p => matrix.transformPoint(p, new Vec3()).x);
  return { min: Math.min(...xs), max: Math.max(...xs) };
}

for (const id of ids) test(`${id}: actual startup track contains real outer note and authored obstacle edges`, async t => {
  const f = startup();
  await f.start({ id }, {});
  const geometry = (x, width) => ({ schema: 'aerobeat/obstacle_gameplay_geometry', version: 1,
    coordinateSpace: 'aerobeat_top_left_grid', x, y: -1.5, width, height: 4.5 });
  const obstacles = [['full', 0, 4], ['left', 0, 2], ['right', 2, 2]].map(([name, x, width]) => {
    const gameplayGeometry = geometry(x, width);
    return { id: `wall-${name}`, kind: 'obstacle', family: 'obstacle', hand: 'neutral', lane: null,
      cell: null, cells: deriveObstacleGridMask(gameplayGeometry), gameplayGeometry,
      beatCenterMs: 10000, intervalStartMs: 10000, intervalEndMs: 11000 };
  });
  // Include both outer columns, both hands, round notes and directional mesh rotations.
  const notes = [0, 3].flatMap(cell => [null, 'up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right'].map(direction => ({
    id: `note-${cell}-${direction}`, kind: 'flow', family: 'flow', hand: cell === 0 ? 'left' : 'right',
    lane: cell === 0 ? 'left' : 'right', cell, cells: [cell], beatCenterMs: 10000, direction
  })));
  const targets = [...notes, ...obstacles];
  const unchanged = JSON.stringify(targets);
  for (const [mode, armSpanM] of [['flow', 1.7], ['boxing', 1.6], ['boxing', 1.7], ['boxing', 2.8]]) {
    // Genuine mode mapping: .6m Flow; .4/.425m normal Boxing; .7m large
    // Boxing must keep the full native track rather than shrink it to2.52m.
    const rig = xrRendererRig(xrModeCalibration(createXrCalibration({ armSpanM }), mode));
    const join = xrTrackJoinGeometry(f.renderer.floor, rig);
    assert.ok(join);
    const xrTrackJoin = { nearZ: join.nearZ, edgeZ: join.edgeZ, floorTopY: join.floorTopY, trackY: join.trackY, joinWidth: join.joinWidthWU, depthWU: join.depthWU };
    const theme = { ...defaultRendererThemeTokens, leftHandColor: f.renderer.theme.noteColors.left, rightHandColor: f.renderer.theme.noteColors.right };
    const model = buildGameplaySceneModel({ presentation: mode === 'flow' ? 'flow' : 'boxing_collider', nowMs: 10000, targets, xrTrackJoin }, theme);
    const track = model.objects.find(o => o.kind === 'track');
    assert.ok(track);
    assert.equal(track.assetId, gameplayAssetForRole('track').id);
    const bounds = lateralExtent(track);
    const widthM = (bounds.max - bounds.min) / rig.scale;
    assert.equal(track.position.y, join.trackY);
    assert.ok(join.trackY < join.floorTopY, 'retain raised platform clearance');
    const drawn = model.objects.filter(o => o.kind === 'icon' || o.kind === 'obstacle');
    assert.equal(drawn.length, targets.length, 'all authored targets are actually modeled');
    const extents = drawn.map(o => ({ id: o.targetId, ...lateralExtent(o) }));
    for (const extent of extents) assert.ok(extent.min >= bounds.min - 1e-6 && extent.max <= bounds.max + 1e-6,
      `${id}/${mode}/${extent.id}: outer edges [${extent.min}, ${extent.max}] exceed real track [${bounds.min}, ${bounds.max}] WU`);
    for (const target of obstacles) {
      const wall = drawn.find(o => o.targetId === target.id), g = target.gameplayGeometry;
      assert.equal(wall.position.x, g.x + (g.width - 1) / 2 - 1.5, 'no recenter/clamp');
      assert.equal(wall.scale.x, (g.width - .06) / .94, 'retain authored span and native gap');
    }
    for (const note of drawn.filter(o => o.kind === 'icon')) {
      assert.equal(note.scale.x, 1, 'no target shrink to fit');
      assert.equal(note.position.x, note.targetId.startsWith('note-0-') ? -1.5 : 1.5);
    }
    assert.ok(widthM > f.renderer.floor.radius, 'track width must exceed the standing radius');
    // Use the narrow Aqua radius for the clipping counterexample. A 1.75 m
    // standing radius already spans all targets at the smallest Boxing scale.
    const radiusHalfWidthWU = bundledKits()['frutiger-aqua'].floor.radius * rig.scale / 2;
    assert.ok(extents.some(e => e.min < -radiusHalfWidthWU || e.max > radiusHalfWidthWU), 'detect radius-as-track-width regression');
    const noteExtents = extents.filter(e => e.id.startsWith('note-'));
    t.diagnostic(`${mode}: track [${bounds.min.toFixed(6)}, ${bounds.max.toFixed(6)}] WU (${widthM.toFixed(6)}m); note outer edges [${Math.min(...noteExtents.map(e => e.min)).toFixed(6)}, ${Math.max(...noteExtents.map(e => e.max)).toFixed(6)}] WU; ${extents.filter(e => e.id.startsWith('wall-')).map(e => `${e.id} [${e.min.toFixed(6)}, ${e.max.toFixed(6)}]`).join('; ')}; track/floor Y ${join.trackY.toFixed(6)}/${join.floorTopY.toFixed(6)} WU`);
    assert.equal(JSON.stringify(targets), unchanged, 'renderer must not alter authored targets');
    // Product invariant measured from indexed glass and actual object scale, not
    // the renderer's joinWidthWU bookkeeping or the theme's narrower join opening.
    const nativeBounds = lateralExtent({ ...track, scale: { ...track.scale, x: 1 } });
    const nativeWidthM = (nativeBounds.max - nativeBounds.min) / rig.scale;
    assert.ok(track.scale.x >= 1, 'large calibration must never shrink the native track');
    assert.ok(Math.abs(widthM - Math.max(2.52, nativeWidthM)) < 1e-6,
      `${id}/${mode}/${armSpanM}m span: full2.52m minimum while retaining native width (actual ${widthM}m, native ${nativeWidthM}m)`);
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
