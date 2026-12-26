import test from 'node:test';
import assert from 'node:assert/strict';
import { Vec3 } from 'playcanvas';
import { bindMenuTheme, menuMetrics, menuLayout, getScrollRegions } from '@aerobeat/web-ui/menu-kit';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';
import { createUploadBody } from '../src/integration/upload-v2.js';

bindMenuTheme(primitives);
function fixture(t, width, height, xr = false) {
  const viewport = Object.assign(new EventTarget(), { height });
  const file = { name: 'sample.wav' };
  const globals = { innerWidth: width, innerHeight: height, visualViewport: viewport,
    document: { createElement: () => ({ files: [file], click() { this.onchange(); } }) } };
  const prior = Object.fromEntries(Object.keys(globals).map(k => [k, globalThis[k]]));
  Object.assign(globalThis, globals);
  const menu = { hands: { targets: [] }, xr: { active: xr }, context: { worldAt: (x, y) => new Vec3(x, y, 0) }, app: { on() {}, off() {} } };
  const kit = { menu, get metrics() { return menuMetrics(menu); }, get layout() { return menuLayout(menu); },
    add(spec) { return { ...spec, alive: true, base: new Vec3(), root: {}, redraw() {}, setCrop() {} }; },
    remove(p) { p.alive = false; }, reveal() {} };
  const state = { file, viewport, kit, cancelled: 0 };
  const body = createUploadBody(kit, {
    music: { current: () => true, library: { state: {}, async upload(data) { state.data = data; return { state: 'ready', title: data.title }; } } },
    requestQuery(options) { state.entry = options; return () => state.cancelled++; },
  }, () => {});
  t.after(() => { body.remove(); Object.assign(globalThis, prior); });
  state.get = id => body.parts.find(p => p.name === `upload-${id}`);
  return state;
}
for (const [w, h] of [[412, 810], [568, 320]]) test(`phone upload fills ${w}×${h} below header`, t => {
  const { get, kit } = fixture(t, w, h);
  const panel = get('panel'), end = kit.layout.bottom - kit.layout.inset;
  assert.equal(panel.y + panel.h / 2, end);
  assert.ok(get('status').h > 0);
  let bottom = get('status').y + get('status').h / 2;
  for (const id of ['file', 'link', 'title', 'artist', 'rights']) {
    const p = get(id);
    assert.equal(p.w, panel.w - 48);
    assert.ok(p.y - p.h / 2 > bottom);
    bottom = p.y + p.h / 2;
  }
  assert.equal(get('close').w * 2 + kit.metrics.TARGET_GAP, get('file').w);
  assert.equal(get('close').y, get('add').y);
  assert.ok(get('add').y + get('add').h / 2 <= end);
});
test('rotation and keyboard preserve upload and active entry while moving actions above keyboard', async t => {
  const f = fixture(t, 412, 810), { get, viewport } = f;
  get('file').onSelect(); get('rights').onSelect(); get('title').onSelect();
  f.entry.onChange('Before');
  globalThis.innerWidth = 568; globalThis.innerHeight = 320; viewport.height = 180;
  viewport.dispatchEvent(new Event('resize'));
  assert.ok(get('add').y + get('add').h / 2 <= 180 * 1000 / 320);
  const [region] = getScrollRegions(f.kit.menu);
  assert.ok(region);
  assert.equal(get('title').disabled, false);
  const footer = get('add').y;
  assert.ok(region.beginDrag(100));
  region.dragBy(900, 130);
  region.endDrag(500);
  assert.equal(get('add').y, footer);
  assert.ok(get('rights').y + get('rights').h / 2 < footer - get('add').h / 2);
  assert.equal(f.cancelled, 0);
  f.entry.onChange('After');
  await get('add').onSelect();
  assert.equal(f.data.file, f.file);
  assert.equal(f.data.attest, true);
  assert.equal(f.data.title, 'After');
});
for (const xr of [false, true]) test(`unchanged ${xr ? 'VR' : 'desktop'} upload geometry`, t => {
  const { get, kit } = fixture(t, 1600, 1000, xr);
  const c = kit.layout.homeCentre;
  assert.equal(get('panel').h, c.h);
  assert.equal(get('title').y, get('artist').y);
  assert.equal(get('title').w, (c.w - 48 - kit.metrics.TARGET_GAP) / 2);
  assert.equal(get('add').y, c.bottom - 24 - kit.metrics.TARGET_MIN / 2);
});
