import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPublicVrThresholds, installVrLegibilityObserver, readVrLegibilityGeometry, captureVrLegibility } from '../scripts/vr-legibility-observation.mjs';

const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const thresholds = { TEXT_MIN: 1, BODY: 1.5, H3: 1.6, H2: 1.8, H1: 2.2, TARGET_MIN: 3, HAND: 3.75 };
const publicMetrics = { TEXT_MIN: 25, BODY: 38, H3: 40, H2: 45, H1: 55, TARGET_MIN: 75, TARGET_HAND: 94, TARGET_GAP: 25 };
const vec = (x, y, z) => ({ x, y, z });
const aabb = (min, max) => ({ getMin: () => vec(...min), getMax: () => vec(...max) });

function setup(t) {
  const saved = new Map(['window', 'CanvasRenderingContext2D', 'OffscreenCanvasRenderingContext2D'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  t.after(() => {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  class CanvasContext {
    constructor() {
      this.canvas = { width: 200, height: 100 };
      this.font = '20px sans-serif'; this.globalAlpha = 1;
      this.globalCompositeOperation = 'source-over'; this.filter = 'none';
      this.matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
      this.draws = [];
    }
    getTransform() { return this.matrix; }
    measureText() { return { actualBoundingBoxRight: 0, actualBoundingBoxLeft: 0, actualBoundingBoxAscent: 0, actualBoundingBoxDescent: 0 }; }
    fillText(...args) { if (this.drawFailure) throw this.drawFailure; this.draws.push({ receiver: this, method: 'fillText', args }); return 'original-fill'; }
    strokeText(...args) { this.draws.push({ receiver: this, method: 'strokeText', args }); return 'original-stroke'; }
    clearRect(...args) { this.draws.push({ receiver: this, method: 'clearRect', args }); }
    drawImage(...args) { this.draws.push({ receiver: this, method: 'drawImage', args }); }
  }
  globalThis.window = {};
  globalThis.CanvasRenderingContext2D = CanvasContext;
  delete globalThis.OffscreenCanvasRenderingContext2D;
  installVrLegibilityObserver();
  return new CanvasContext();
}

function scene(ctx) {
  ctx.fillText('private label never retained', 100, 50);
  const matrix = [...I]; matrix[14] = -2;
  const mesh = { aabb: aabb([-1, -0.5, 0], [1, 0.5, 0]) };
  const entity = {
    enabled: true, children: [], getWorldTransform: () => ({ data: matrix }),
    render: { meshInstances: [{ mesh, visible: true, aabb: aabb([-0.2, -0.2, -2], [0.2, 0.2, -2]) }] },
  };
  const part = { id: 'setup-continue#12', alive: true, hidden: false, show: 1, want: 1, removing: false, plate: entity, canvas: ctx.canvas, target: { live: true } };
  const root = { enabled: true, children: [entity] };
  entity.parent = root;
  const renderer = { xrHud: null, xrDevPanel: null, feedbackPool: [] };
  window.__integration = {
    menu: { xr: { active: true }, context: { xr: true, headPosition: vec(0, 0, 0) }, app: { root, xr: { session: { inputSources: [] } } }, hands: { targets: [{ name: part.id, entity, disabled: false }] }, moving: false },
    round5: { kit: { items: [part] } }, game: { graph: { renderer } },
  };
  return { part, entity, renderer };
}

const page = { evaluate: async fn => fn() }; // Node fake browser boundary; no browser/network.

test('public threshold loader uses injection and rejects missing/stale metrics without fallback', async () => {
  let calls = 0;
  assert.deepEqual(await loadPublicVrThresholds(async () => { calls++; return { BODY: 24, SIZE_PROFILES: { VR: publicMetrics } }; }), thresholds);
  assert.equal(calls, 1);
  await assert.rejects(loadPublicVrThresholds(async () => publicMetrics), /NOT PROVEN/);
  for (const metrics of [{}, { ...publicMetrics, BODY: 37 }, { ...publicMetrics, TARGET_HAND: undefined }]) {
    await assert.rejects(loadPublicVrThresholds(async () => ({ SIZE_PROFILES: { VR: metrics } })), /NOT PROVEN/);
  }
  const failure = new Error('supplier unavailable');
  await assert.rejects(loadPublicVrThresholds(async () => { throw failure; }), error => error === failure);
});

test('Canvas wrapper forwards original draw/receiver/arguments/result without retaining raw text', t => {
  const ctx = setup(t);
  const label = 'private account label';
  assert.equal(ctx.fillText(label, 12, 34, 80), 'original-fill');
  assert.equal(ctx.strokeText(label, 56, 78), 'original-stroke');
  assert.equal(ctx.draws[0].receiver, ctx);
  assert.deepEqual(ctx.draws[0].args, [label, 12, 34, 80]);
  assert.equal(ctx.draws[1].method, 'strokeText');
  const record = window.__vrLegibilityObservation.read(ctx.canvas);
  assert.equal(record.rows.length, 2);
  assert.deepEqual(Object.keys(record.rows[0]).sort(), ['fontPx', 'transform', 'x', 'y']);
  assert.doesNotMatch(JSON.stringify(record), /private|account|label/);
  const wrapper = CanvasRenderingContext2D.prototype.fillText;
  installVrLegibilityObserver();
  assert.equal(CanvasRenderingContext2D.prototype.fillText, wrapper);
});

test('ink metrics locate the actual glyph centre but never replace nominal font em height', t => {
  const ctx = setup(t);
  ctx.measureText = () => ({ actualBoundingBoxRight: 14, actualBoundingBoxLeft: 6, actualBoundingBoxAscent: 12, actualBoundingBoxDescent: 4 });
  ctx.fillText('private glyphs', 100, 50);
  const row = window.__vrLegibilityObservation.read(ctx.canvas).rows[0];
  // Canvas baseline/alignment are already reflected in actual bounding-box offsets.
  assert.equal(row.x, 104);
  assert.equal(row.y, 46);
  assert.equal(row.fontPx, 20); // nominal em, NOT the 16px ink height
  assert.doesNotMatch(JSON.stringify(row), /private glyphs|Ascent|Descent|Bounding/);
});

test('native feedback root is detected but desired CSS height cannot prove bitmap font em', async t => {
  const ctx = setup(t); const { renderer } = scene(ctx);
  renderer.feedbackPool.push({ root: { enabled: true }, quad: {}, text: 'private feedback', apparentHeightPx: 1000 });
  let result = await captureVrLegibility(page, thresholds);
  assert.equal(result.pass, false);
  assert.ok(result.coverage.includes('native-feedback'));
  assert.deepEqual(result.unsupported, ['BITMAP_FONT_EM_UNAVAILABLE']);
  assert.doesNotMatch(JSON.stringify(result), /private feedback|apparentHeightPx|1000/);
  renderer.feedbackPool[0].root.enabled = false;
  result = await captureVrLegibility(page, thresholds);
  assert.equal(result.pass, true);
});

test('missing native renderer cannot pass using menu-only geometry', async t => {
  const ctx = setup(t); scene(ctx);
  window.__integration.game.graph.renderer = {};
  assert.equal((await captureVrLegibility(page, thresholds)).pass, true);
  delete window.__integration.game.graph.renderer;
  const result = await captureVrLegibility(page, thresholds);
  assert.equal(result.pass, false);
  assert.deepEqual(result.unsupported, ['NATIVE_RENDERER_UNAVAILABLE']);
});

test('disabled render components supply neither observed text nor target dimensions', t => {
  const ctx = setup(t); const { entity } = scene(ctx);
  entity.render.enabled = false;
  const transient = readVrLegibilityGeometry();
  assert.deepEqual(transient.texts, []);
  assert.deepEqual(transient.targets, []);
});

test('closed unsupported suffix codes never retain source identifiers', async t => {
  const ctx = setup(t); const { part } = scene(ctx);
  part.id = 'private identifier with account text'; part.show = 0.5;
  window.__integration.menu.hands.targets = [];
  const result = await captureVrLegibility(page, thresholds);
  assert.equal(result.pass, false);
  assert.ok(result.unsupported.includes('PART_TRANSITION_NOT_SETTLED'));
  assert.doesNotMatch(JSON.stringify(result), /private identifier|account text|part-transition/);
});

test('observer instrumentation errors cannot corrupt a successful original draw', t => {
  const ctx = setup(t);
  ctx.getTransform = () => { throw new Error('instrumentation failure'); };
  assert.equal(ctx.fillText('private', 10, 20), 'original-fill');
  assert.equal(ctx.draws.length, 1);
  assert.equal(window.__vrLegibilityObservation.errors(), 1);
});

test('original Canvas exceptions propagate unchanged without storing failed draws', t => {
  const ctx = setup(t);
  const error = new Error('original drawing failed');
  ctx.drawFailure = error;
  assert.throws(() => ctx.fillText('private', 10, 20), caught => caught === error);
  assert.equal(window.__vrLegibilityObservation.read(ctx.canvas), null);
  assert.equal(window.__vrLegibilityObservation.errors(), 0);
});

test('transparent/blank draws omitted and full identity clear resets stale observations', t => {
  const ctx = setup(t);
  ctx.fillText('one', 100, 50);
  ctx.globalAlpha = 0; ctx.fillText('invisible', 100, 50);
  ctx.globalAlpha = 1; ctx.fillText('   ', 100, 50);
  assert.equal(window.__vrLegibilityObservation.read(ctx.canvas).rows.length, 1);
  ctx.clearRect(0, 0, 200, 100);
  assert.equal(window.__vrLegibilityObservation.read(ctx.canvas).rows.length, 0);
  ctx.drawImage({ privatePixels: true }, 0, 0);
  assert.equal(window.__vrLegibilityObservation.read(ctx.canvas).unsupported.length, 1);
  assert.doesNotMatch(JSON.stringify(window.__vrLegibilityObservation.read(ctx.canvas)), /privatePixels/);
});

test('realistic Canvas/scene/page bridge passes only measured sufficient text/target angles', async t => {
  const ctx = setup(t); scene(ctx);
  const result = await captureVrLegibility(page, thresholds);
  assert.equal(result.pass, true);
  assert.deepEqual(result.rows.map(row => row.kind), ['text', 'target']);
  assert.ok(result.rows.every(row => row.id === 'setup-continue#12' && row.pass));
  assert.ok(result.rows[0].angularDeg > 5 && result.rows[0].angularDeg < 6);
  assert.ok(result.rows[1].angularDeg > 11 && result.rows[1].angularDeg < 12);
  assert.deepEqual(result.coverage, ['menu-kit']);
  for (const row of result.rows) assert.deepEqual(Object.keys(row), ['id', 'kind', 'angularDeg', 'minimumDeg', 'pass']);
  assert.doesNotMatch(JSON.stringify(result), /private label|worldMatrix|quadBounds|headPosition|fontPx/);
  ctx.font = '1px sans-serif'; ctx.clearRect(0, 0, 200, 100); ctx.fillText('too small', 100, 50);
  const failed = await captureVrLegibility(page, thresholds);
  assert.equal(failed.pass, false);
  assert.equal(failed.rows[0].pass, false);
});

test('tracked hands use HAND threshold and still provide target coverage', async t => {
  const ctx = setup(t); scene(ctx);
  window.__integration.menu.app.xr.session.inputSources = [{ hand: {} }];
  const result = await captureVrLegibility(page, thresholds);
  assert.equal(result.pass, true);
  assert.equal(result.rows[1].kind, 'hand');
  assert.equal(result.rows[1].minimumDeg, thresholds.HAND);
});

test('missing native geometry/eye/observer remains fail-safe rather than silent skip', async t => {
  const ctx = setup(t); const { entity } = scene(ctx);
  delete entity.render;
  let result = await captureVrLegibility(page, thresholds);
  assert.equal(result.pass, false);
  assert.ok(result.unsupported.length);
  scene(ctx); window.__integration.menu.context.headPosition = null;
  result = await captureVrLegibility(page, thresholds);
  assert.equal(result.pass, false);
  scene(ctx); delete window.__vrLegibilityObservation;
  result = await captureVrLegibility(page, thresholds);
  assert.equal(result.pass, false);
});

test('hidden/disabled targets do not excuse disabled visible text from inspection', async t => {
  const ctx = setup(t); const { part } = scene(ctx);
  part.disabled = true;
  let result = await captureVrLegibility(page, thresholds);
  // Snapshot has no interactive target; journey-wide coverage is checked separately.
  assert.equal(result.pass, true);
  assert.equal(result.rows.filter(row => row.kind === 'text').length, 1);
  assert.equal(result.rows.filter(row => row.kind === 'target').length, 0);
  assert.ok(!result.unsupported.includes('EMPTY_TARGETS'));
  ctx.font = '1px sans-serif'; ctx.clearRect(0, 0, 200, 100); ctx.fillText('disabled small text', 100, 50);
  result = await captureVrLegibility(page, thresholds);
  assert.equal(result.pass, false);
  assert.equal(result.rows[0].pass, false);
});

test('native XR not active, text raster and partial transition prevent proof', async t => {
  const ctx = setup(t); const { part } = scene(ctx);
  window.__integration.menu.xr.active = false;
  assert.equal((await captureVrLegibility(page, thresholds)).pass, false);
  window.__integration.menu.xr.active = true; part.show = 0.5;
  assert.equal((await captureVrLegibility(page, thresholds)).pass, false);
  part.show = 1; ctx.drawImage({}, 0, 0);
  assert.equal((await captureVrLegibility(page, thresholds)).pass, false);
});

test('unknown visible Canvas/native text surfaces prevent false pass', async t => {
  const ctx = setup(t); scene(ctx);
  window.__integration.menu.app.root.children.push({ enabled: true, children: [], element: { type: 'text' } });
  let result = await captureVrLegibility(page, thresholds);
  assert.equal(result.pass, false);
  assert.ok(result.unsupported.length);
  scene(ctx);
  const other = new CanvasRenderingContext2D(); other.fillText('unmapped private label', 10, 20);
  window.__integration.menu.app.root.children.push({ enabled: true, children: [], render: { meshInstances: [{ visible: true, material: { emissiveMap: { getSource: () => other.canvas } } }] } });
  result = await captureVrLegibility(page, thresholds);
  assert.equal(result.pass, false);
  assert.ok(result.unsupported.length);
  assert.doesNotMatch(JSON.stringify(result), /unmapped private label/);
});
