import test from 'node:test';
import assert from 'node:assert/strict';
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

test('opaque scenery without depth writes follows the sky, and returns there after AR', () => {
  const worldLayer = new pc.Layer({ name: 'World' }), lateLayer = new pc.Layer({ name: 'Sky late' });
  const scenery = new pc.Layer({ name: 'AR theme' });
  const world = createThemeWorld(pc, { worldLayer, lateLayer, addRender(entity, mesh, material, order, layer) {
    entity.render = { layers: [layer.id] };
  } });
  const snow = {}, floor = {}, glass = {};
  world.context.addRender(snow, null, { blendType: pc.BLEND_NONE, depthWrite: false });
  world.context.addRender(floor, null, { blendType: pc.BLEND_NONE, depthWrite: true });
  world.context.addRender(glass, null, { blendType: pc.BLEND_PREMULTIPLIED, depthWrite: false });
  const layers = () => [snow, floor, glass].map(entity => entity.render.layers[0]);
  assert.deepEqual(layers(), [lateLayer.id, worldLayer.id, worldLayer.id]);
  world.setEnvironmentLayer(scenery);
  assert.deepEqual(layers(), [scenery.id, scenery.id, scenery.id]);
  world.setEnvironmentLayer(null);
  assert.deepEqual(layers(), [lateLayer.id, worldLayer.id, worldLayer.id]);
});
