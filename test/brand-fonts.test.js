import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMenuBrandFonts } from '../src/integration/brand-fonts.js';
test('menu brand fonts load under the names menu text asks for; a failed font never stops the menu', async t => {
  const FontFace = globalThis.FontFace, warn = console.warn, added = [];
  t.after(() => { globalThis.FontFace = FontFace; console.warn = warn; });
  console.warn = () => {};
  let broken = '';
  globalThis.FontFace = class { constructor(family, url, o) { Object.assign(this, { family, url, ...o }); } async load() { if (this.family === broken) throw new Error('offline'); return this; } };
  const doc = { fonts: { add: face => added.push(`${face.family} ${face.weight}`) } };
  await loadMenuBrandFonts(doc);
  assert.deepEqual(added.sort(), ['AeroBeat Barlow 300', 'AeroBeat Michroma 400']);
  added.length = 0; broken = 'AeroBeat Michroma';
  await loadMenuBrandFonts(doc);
  assert.deepEqual(added, ['AeroBeat Barlow 300']);
});
