import test from 'node:test';
import assert from 'node:assert/strict';
import { loadThemeTexture } from '../src/menu/theme-texture.js';
import { createThemeWorld } from '../src/menu/theme-world.js';

function setup(t) {
  globalThis.document = { baseURI: 'https://example.org/game/' };
  t.after(() => { delete globalThis.document; });
  const pc = { basisInitialize() {}, FILTER_LINEAR: 1, FILTER_LINEAR_MIPMAP_NEAREST: 2,
    ADDRESS_REPEAT: 3, ADDRESS_CLAMP_TO_EDGE: 4 };
  const loader = { load: t.mock.fn(), clearCache: t.mock.fn() };
  const texture = { _compressed: true, destroy: t.mock.fn() };
  const loadTexture = options => loadThemeTexture({ loader }, pc, 'sky.ktx2', options);
  return { loader, texture, loadTexture, respond: () => loader.load.mock.calls[0].arguments[2](null, texture) };
}

test('compressed sky leaves loader cache and is retired with its world', async t => {
  const { loader, texture, loadTexture, respond } = setup(t);
  const Type = class {};
  const world = createThemeWorld({ Mesh: Type, Texture: Type, StandardMaterial: Type, ShaderMaterial: Type }, { loadTexture });
  const result = world.context.loadTexture({ repeat: true, mips: false });
  respond();
  assert.equal(await result, texture);
  assert.deepEqual(loader.clearCache.mock.calls[0].arguments, ['sky.ktx2', 'texture']);
  assert.deepEqual([texture.srgb, texture.mipmaps, texture.minFilter, texture.magFilter, texture.addressU, texture.addressV], [false, false, 1, 1, 3, 4]);
  world.dispose();
  assert.equal(texture.destroy.mock.callCount(), 1);
});

test('uncompressed transcode rejects for fallback and is released', async t => {
  const { texture, loadTexture, respond } = setup(t);
  texture._compressed = false;
  const result = loadTexture();
  respond();
  await assert.rejects(result, /Expected compressed/);
  assert.equal(texture.destroy.mock.callCount(), 1);
});

test('a late response is discarded after image fallback', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { texture, loadTexture, respond } = setup(t);
  const result = loadTexture();
  t.mock.timers.tick(15000);
  await assert.rejects(result, /timed out/);
  respond();
  assert.equal(texture.destroy.mock.callCount(), 1);
});
