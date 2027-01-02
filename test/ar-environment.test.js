import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as pc from 'playcanvas';
import { createArEnvironment } from '../src/menu/ar-environment.js';
import { createThemeWorld } from '../src/menu/theme-world.js';

test('AR isolates scenery before the aperture and restores World across theme swaps', () => {
  const composition = new pc.LayerComposition();
  const skyLayer = new pc.Layer({ name: 'Sky' }), worldLayer = new pc.Layer({ name: 'World' });
  composition.push(skyLayer); composition.push(worldLayer);
  const camera = { layers: [skyLayer.id, worldLayer.id], clearColor: new pc.Color() };
  const ctx = { worldLayer, addRender(entity, mesh, material, order, layer = worldLayer) {
    entity.render = { layers: [layer.id] };
  } };
  let world = createThemeWorld(pc, ctx);
  const env = createArEnvironment({ pc, composition, camera, skyLayer, getWorld: () => world });
  const scenery = composition.getLayerByName('AR theme'), aperture = new pc.Layer();
  composition.insertTransparent(aperture, env.layerIndex);
  camera.layers.push(aperture.id);
  assert.deepEqual(composition.layerList, [skyLayer, skyLayer, scenery, scenery, aperture, worldLayer, worldLayer]);
  assert.equal(scenery.transparentSortMode, pc.SORTMODE_MANUAL);
  assert.deepEqual(env.themeLayers, [skyLayer, scenery], 'the aperture masks Sky and AR theme, never World');
  env.loadWorld(1, 0, 0);
  const water = {}, wrist = {}, prop = {};
  world.context.addRender(water); world.foreground.addRender(wrist);
  assert.deepEqual(water.render.layers, [worldLayer.id]);
  env.setPhase('menu');
  assert.deepEqual(camera.clearColor, new pc.Color(0, 0, 0, 0));
  assert.equal(skyLayer.enabled, false); assert.equal(scenery.enabled, false);
  assert.deepEqual(water.render.layers, [scenery.id]);
  assert.deepEqual(wrist.render.layers, [worldLayer.id]);
  env.setPhase('gameplay');
  assert.equal(skyLayer.enabled, true); assert.equal(scenery.enabled, true);
  world.context.addRender(prop);
  assert.deepEqual(prop.render.layers, [scenery.id]);
  env.setPhase('menu');
  world.dispose(); world = createThemeWorld(pc, ctx);
  env.loadWorld(0, 1, 0);
  const replacement = {};
  world.context.addRender(replacement);
  assert.deepEqual(replacement.render.layers, [scenery.id]);
  assert.equal(camera.clearColor.a, 0);
  env.setPhase(null);
  assert.deepEqual(camera.clearColor, new pc.Color(0, 1, 0, 1));
  assert.deepEqual(replacement.render.layers, [worldLayer.id]);
  assert.equal(skyLayer.enabled, true); assert.equal(scenery.enabled, false);
  assert.deepEqual(camera.layers, [skyLayer.id, worldLayer.id, scenery.id, aperture.id]);
});

test('only opaque scenery without depth writes marks the stencil the sky skips', () => {
  const worldLayer = new pc.Layer({ name: 'World' });
  const world = createThemeWorld(pc, { worldLayer, addRender() {} });
  const snow = { blendType: pc.BLEND_NONE, depthWrite: false }, floor = { blendType: pc.BLEND_NONE, depthWrite: true };
  const glass = { blendType: pc.BLEND_PREMULTIPLIED, depthWrite: false };
  for (const material of [snow, floor, glass]) world.context.addRender({}, null, material);
  assert.equal(snow.stencilFront.ref, 1); assert.equal(snow.stencilBack.zpass, pc.STENCILOP_REPLACE);
  assert.equal(floor.stencilFront, undefined); assert.equal(glass.stencilFront, undefined);
});

test('blended scenery draws before Ghost notes regardless of distance; foreground and solid meshes stay in World', () => {
  const worldLayer = new pc.Layer({ name: 'World' }), backdropLayer = new pc.Layer({ name: 'Backdrop' });
  const world = createThemeWorld(pc, { worldLayer, backdropLayer, addRender(entity, mesh, material, order, layer) {
    entity.render = { layers: [layer.id] };
  } });
  const at = (...positions) => ({ getPositions(out) { out.push(...positions); return positions.length / 3; } });
  const ring = at(-180, 20, 0, 0, 20, -180, 180, 20, 0), near = at(-180, 0, 0, 0, 0, -2);
  const blend = { blendType: pc.BLEND_NORMAL }, solid = { blendType: pc.BLEND_NONE, depthWrite: true };
  const layerOf = (mesh, material) => { const entity = {}; world.context.addRender(entity, mesh, material); return entity; };
  const skyline = layerOf(ring, blend);
  assert.deepEqual(skyline.render.layers, [backdropLayer.id], 'the skyline');
  assert.deepEqual(layerOf(near, blend).render.layers, [backdropLayer.id], 'nearby waterfall');
  assert.deepEqual(layerOf(at(0, 0, 0), blend).render.layers, [backdropLayer.id], 'shader-placed glass');
  const wrist = {};
  world.foreground.addRender(wrist, near, blend, 0, worldLayer);
  assert.deepEqual(wrist.render.layers, [worldLayer.id], 'foreground bypasses scenery ordering');
  assert.deepEqual(layerOf(ring, solid).render.layers, [worldLayer.id], 'solid scenery writes depth');
  const ar = new pc.Layer({ name: 'AR theme' });
  world.setEnvironmentLayer(ar); assert.deepEqual(skyline.render.layers, [ar.id]);
  world.setEnvironmentLayer(null); assert.deepEqual(skyline.render.layers, [backdropLayer.id], 'back after AR');
});

test('the real layer order is sky, skyline, then every gameplay layer', () => {
  const source = readFileSync(new URL('../src/menu/runtime.js', import.meta.url), 'utf8');
  const start = source.indexOf('const skyLayer = new pc.Layer'), end = source.indexOf('// Hit planes live on');
  const composition = new pc.LayerComposition(), worldLayer = new pc.Layer({ name: 'World' });
  composition.push(worldLayer);
  const camera = { layers: [worldLayer.id] };
  new Function('pc', 'app', 'camera', 'worldLayer', source.slice(start, end))(pc, { scene: { layers: composition } }, camera, worldLayer);
  // The renderer inserts its layers at World's blended step (createGameplayLayers).
  const notes = new pc.Layer({ name: 'Aero Gameplay Targets' });
  composition.insert(notes, composition.getTransparentIndex(worldLayer));
  const steps = composition.layerList.map((layer, i) => `${layer.name}${composition.subLayerList[i] ? ' blended' : ''}`);
  assert.deepEqual(steps, ['Sky', 'Sky blended', 'World', 'Sky late', 'Backdrop blended',
    'Aero Gameplay Targets', 'Aero Gameplay Targets blended', 'World blended']);
  assert.ok(camera.layers.includes(composition.getLayerByName('Backdrop').id), 'the camera draws it');
});
