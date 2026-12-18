import test from 'node:test';
import assert from 'node:assert/strict';
import { loadKtx2Texture } from '../src/menu/ktx2-texture.js';

for (const first of ['sky', 'cover']) {
  test(`one Basis decoder when ${first} loads first`, t => {
    globalThis.document = { baseURI: 'https://example.org/review/' };
    t.after(() => { delete globalThis.document; });
    const configs = [], loaded = [];
    const basisInitialize = config => configs.push(config);
    const app = { loader: { load(url, type, callback) {
      assert.equal(type, 'texture');
      callback(null, { url });
    } } };
    const urls = [first, first === 'sky' ? 'cover' : 'sky'].map(name => `${name}.ktx2`);
    for (const url of urls) loadKtx2Texture(app, { basisInitialize }, url, (error, texture) => {
      assert.ifError(error);
      loaded.push(texture.url);
    });
    assert.deepEqual(loaded, urls);
    const glueUrl = 'https://example.org/review/assets/rock/basis/basis.wasm.js';
    assert.deepEqual(configs, [{ numWorkers: 1, glueUrl, fallbackUrl: glueUrl,
      wasmUrl: 'https://example.org/review/assets/rock/basis/basis.wasm.wasm',
      rgbPriority: ['etc2', 'dxt', 'etc1'], rgbaPriority: ['astc', 'dxt', 'etc2'] }]);
  });
}

test('failed initialization does not prevent the next consumer from trying', t => {
  globalThis.document = { baseURI: 'https://example.org/' };
  t.after(() => { delete globalThis.document; });
  let attempts = 0;
  const pc = { basisInitialize() { if (++attempts === 1) throw Error('unavailable'); } };
  const app = { loader: { load: t.mock.fn() } };
  assert.throws(() => loadKtx2Texture(app, pc, 'sky.ktx2', () => {}), /unavailable/);
  loadKtx2Texture(app, pc, 'cover.ktx2', () => {});
  assert.equal(attempts, 2);
  assert.equal(app.loader.load.mock.callCount(), 1);
});
