import test from 'node:test';
import assert from 'node:assert/strict';
import { angularDegrees, transformPoint, canvasTextSegment, angularTargetSize, assessLegibility } from '../scripts/vr-legibility-math.mjs';

const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const quad = { minX: -1, maxX: 1, minY: -0.5, maxY: 0.5 };
// Approved final December 6 00:40 degree thresholds: fixtures only, not defaults.
const thresholds = Object.freeze({ TEXT_MIN: 1, BODY: 1.5, H3: 1.6, H2: 1.8, H1: 2.2, TARGET_MIN: 3, HAND: 3.75 });
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} != ${expected}`);
const nearPoint = (actual, expected) => actual.forEach((n, i) => near(n, expected[i]));
const text = { id: 'text-1', kind: 'text', angularDeg: 1, visible: true, enabled: true };
const target = { id: 'target-1', kind: 'target', angularDeg: 3, visible: true, enabled: true };
const assess = (rows, extra = {}) => assessLegibility({ rows, thresholds, ...extra });
const canvas = {
  fontPx: 20, x: 100, y: 50, transform: [1, 0, 0, 1, 0, 0],
  canvasWidth: 200, canvasHeight: 100, worldMatrix: I, quadBounds: quad,
};

test('exact ray angles vary with actual eye distance, not small-angle approximation', () => {
  near(angularDegrees([-1, 0, -1], [1, 0, -1], [0, 0, 0]), 90);
  near(angularDegrees([-1, 0, -2], [1, 0, -2], [0, 0, 0]), 2 * Math.atan(0.5) * 180 / Math.PI);
  near(angularDegrees([-1, 0, 0], [1, 0, 0], [0, 0, 0]), 180);
  near(angularDegrees([1, 0, 0], [2, 0, 0], [0, 0, 0]), 0);
  near(angularDegrees([2, 4, 4], [4, 4, 4], [3, 4, 5]), 90);
});

test('column-major PlayCanvas transform includes translation, rotation and nonuniform scale', () => {
  // Local X becomes world +Y scaled 2; local Y becomes world -X scaled 3.
  const m = [0, 2, 0, 0, -3, 0, 0, 0, 0, 0, 4, 0, 10, 20, 30, 1];
  assert.deepEqual(transformPoint(m, [1, 2, 3]), [4, 22, 42]);
  assert.deepEqual(transformPoint(new Float32Array(m), new Float32Array([1, 2, 3])), [4, 22, 42]);
});

test('nominal em is centred at baseline; Canvas top maps to quad maxY', () => {
  const [a, b] = canvasTextSegment(canvas);
  nearPoint(a, [0, 0.1, 0]);
  nearPoint(b, [0, -0.1, 0]);
  const [top, bottom] = canvasTextSegment({ ...canvas, fontPx: 100 });
  nearPoint(top, [0, quad.maxY, 0]);
  nearPoint(bottom, [0, quad.minY, 0]);
});

test('backing DPI and actual Canvas CTM are applied once', () => {
  const normal = canvasTextSegment(canvas);
  const dpi = canvasTextSegment({ ...canvas, canvasWidth: 400, canvasHeight: 200, transform: [2, 0, 0, 2, 0, 0] });
  dpi.forEach((point, i) => nearPoint(point, normal[i]));
  const translated = canvasTextSegment({ ...canvas, transform: [2, 0, 0, 2, 20, 10], canvasWidth: 400, canvasHeight: 200 });
  nearPoint(translated[0], [0.1, 0.05, 0]);
  nearPoint(translated[1], [0.1, -0.15, 0]);
});

test('Canvas rotation/shear transform the em endpoints, not just font size', () => {
  const rotated = canvasTextSegment({ ...canvas, x: 0, y: 0, transform: [0, 1, -1, 0, 100, 50] });
  nearPoint(rotated[0], [0.1, 0, 0]);
  nearPoint(rotated[1], [-0.1, 0, 0]);
  const sheared = canvasTextSegment({ ...canvas, transform: [1, 0, 2, 1, 0, 0] });
  nearPoint(sheared[0], [0.8, 0.1, 0]);
  nearPoint(sheared[1], [1.2, -0.1, 0]);
});

test('Canvas mapping uses actual asymmetric quad bounds and world transform', () => {
  const m = [...I]; m[0] = 3; m[5] = 2; m[12] = 7; m[13] = 8; m[14] = -5;
  const result = canvasTextSegment({ ...canvas, quadBounds: { minX: 2, maxX: 6, minY: -4, maxY: 2 }, worldMatrix: m });
  nearPoint(result[0], [19, 7.2, -5]);
  nearPoint(result[1], [19, 4.8, -5]);
});

test('target uses edge midpoints and the smaller dimension under nonuniform scaling', () => {
  const m = [...I]; m[0] = 0.1; m[5] = 2; m[14] = -2;
  near(angularTargetSize({ worldMatrix: m, quadBounds: quad, eye: [0, 0, 0] }), 2 * Math.atan(0.1 / 2) * 180 / Math.PI);
  const far = [...m]; far[14] = -4;
  near(angularTargetSize({ worldMatrix: far, quadBounds: quad, eye: [0, 0, 0] }), 2 * Math.atan(0.1 / 4) * 180 / Math.PI);
});

test('target orientation is world-space, including edge-on collapse', () => {
  const edgeOn = [0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, -3, 1];
  near(angularTargetSize({ worldMatrix: edgeOn, quadBounds: quad, eye: [0, 0, 0] }), 0);
  // Tilted width rays subtend atan(1/2) + atan(1/4), height is larger here.
  const tilted = [1, 0, 1, 0, 0, 10, 0, 0, -1, 0, 1, 0, 0, 0, -3, 1];
  near(angularTargetSize({ worldMatrix: tilted, quadBounds: quad, eye: [0, 0, 0] }), (Math.atan(1 / 2) + Math.atan(1 / 4)) * 180 / Math.PI);
});

test('geometry rejects missing, nonfinite, degenerate and nonaffine input', () => {
  assert.throws(() => angularDegrees([0, 0, 0], [1, 0, 0], [0, 0, 0]), RangeError);
  assert.throws(() => angularDegrees([NaN, 0, 0], [1, 0, 0], [0, 0, 0]), TypeError);
  assert.throws(() => transformPoint([], [0, 0, 0]), TypeError);
  assert.throws(() => transformPoint(I, [Infinity, 0, 0]), TypeError);
  const perspective = [...I]; perspective[3] = 1;
  assert.throws(() => transformPoint(perspective, [0, 0, 0]), TypeError);
  for (const patch of [{ fontPx: 0 }, { canvasWidth: 0 }, { canvasHeight: NaN }, { transform: null }, { worldMatrix: null }, { quadBounds: { ...quad, maxX: -1 } }]) {
    assert.throws(() => canvasTextSegment({ ...canvas, ...patch }), TypeError);
  }
  assert.throws(() => angularTargetSize({ worldMatrix: I, eye: [0, 0, 1] }), TypeError);
});

test('explicit thresholds support inclusive minima and real text role metadata only', () => {
  const rows = [text, target, ...['BODY', 'H3', 'H2', 'H1'].map(role => ({ ...text, id: role, role, angularDeg: thresholds[role] })),
    { id: 'hand-1', kind: 'hand', visible: true, enabled: true, angularDeg: 3.75 }];
  const result = assess(rows);
  assert.equal(result.pass, true);
  assert.deepEqual(result.rows.map(row => row.minimumDeg), [1, 3, 1.5, 1.6, 1.8, 2.2, 3.75]);
  assert.equal(assess([{ ...text, content: 'Heading', fontPx: 100 }, target]).rows[0].minimumDeg, 1);
  assert.equal(assess([{ ...text, role: 'heading' }, target]).pass, false);
});

test('below-threshold text, targets and hands fail independently', () => {
  for (const row of [{ ...text, angularDeg: 0.999 }, { ...target, angularDeg: 2.999 }, { id: 'hand', kind: 'hand', visible: true, enabled: true, angularDeg: 3.749 }, { ...text, role: 'BODY', angularDeg: 1.499 }]) {
    const result = assess([text, target, row]);
    assert.equal(result.pass, false);
    assert.equal(result.rows.at(-1).pass, false);
  }
});

test('hidden rows and disabled targets excluded, but disabled text remains checked', () => {
  const result = assess([text, target, { ...text, id: 'hidden', visible: false, angularDeg: NaN }, { ...target, id: 'disabled', enabled: false, angularDeg: undefined }]);
  assert.equal(result.pass, true);
  assert.equal(result.rows.length, 2);
  assert.equal(assess([{ ...text, enabled: false, angularDeg: 0.5 }, target]).pass, false);
  assert.equal(assess([{ ...text, enabled: false }, target]).pass, true);
});

test('missing/nonfinite geometry is sanitized not-proven failure, never skipped', () => {
  for (const angularDeg of [undefined, NaN, Infinity, -Infinity, -1, 181, '2', null]) {
    const result = assess([{ ...text, angularDeg }, target]);
    assert.equal(result.pass, false);
    assert.equal(result.rows.length, 2);
    assert.equal(result.rows[0].angularDeg, null);
    assert.ok(result.unsupported.includes('GEOMETRY_NOT_PROVEN'));
  }
  for (const row of [{ ...text, visible: undefined }, { ...target, enabled: undefined }, { ...text, id: undefined }, { ...text, kind: undefined }, null]) {
    assert.equal(assess([text, target, row]).pass, false);
  }
});

test('empty/missing text or target coverage cannot pass', () => {
  for (const rows of [[], undefined, [text], [target], [{ ...text, visible: false }, target], [text, { ...target, enabled: false }]]) {
    assert.equal(assess(rows).pass, false);
  }
  assert.deepEqual(assess([]).unsupported, ['EMPTY_TEXT', 'EMPTY_TARGETS']);
});

test('explicit per-frame coverage opt-out permits genuine empty/HUD-only snapshots', () => {
  for (const rows of [[], [text], [target], [{ ...target, kind: 'hand', angularDeg: thresholds.HAND }]]) {
    const snapshot = assess(rows, { requireCoverage: false });
    assert.equal(snapshot.pass, true);
    assert.deepEqual(snapshot.unsupported, []);
    assert.equal(assess(rows).pass, false);
    assert.equal(assess(rows, { requireCoverage: true }).pass, false);
  }
  assert.equal(assess([text, target]).pass, true);
});

test('coverage opt-out never bypasses unsupported, malformed, missing or failing measurements', () => {
  for (const rows of [undefined, [null], [{ ...text, angularDeg: NaN }], [{ ...target, enabled: undefined }], [{ ...text, angularDeg: 0.5 }]]) {
    assert.equal(assess(rows, { requireCoverage: false }).pass, false);
  }
  assert.equal(assess([], { requireCoverage: false, unsupported: ['GEOMETRY_NOT_PROVEN'] }).pass, false);
  assert.equal(assess([], { requireCoverage: false, thresholds: undefined }).pass, false);
  for (const requireCoverage of [null, 0, '', 'false']) {
    const result = assess([text, target], { requireCoverage });
    assert.equal(result.pass, false);
    assert.ok(result.unsupported.includes('INVALID_COVERAGE_OPTION'));
  }
});

test('real kit # identifiers and hand-only target coverage are supported', () => {
  const result = assess([{ ...text, id: 'setup-continue#12' }, { ...target, kind: 'hand', id: 'hand-target#13', angularDeg: 3.75 }]);
  assert.equal(result.pass, true);
  assert.equal(result.rows[0].id, 'setup-continue#12');
  assert.equal(result.rows[1].minimumDeg, 3.75);
});

test('hand targets require explicit visibility/enabled and exclude hidden or disabled hands', () => {
  const hand = { ...target, kind: 'hand', angularDeg: thresholds.HAND };
  assert.equal(assess([text, hand]).pass, true);
  for (const patch of [{ visible: undefined }, { visible: 1 }, { enabled: undefined }, { enabled: 1 }, { enabled: null }]) {
    const result = assess([text, { ...hand, ...patch }]);
    assert.equal(result.pass, false);
    assert.equal(result.rows[1].pass, false);
    assert.ok(result.unsupported.includes('ENABLED_NOT_PROVEN') || result.unsupported.includes('VISIBILITY_NOT_PROVEN'));
  }
  for (const patch of [{ visible: false }, { enabled: false }]) {
    const excluded = { ...hand, ...patch, angularDeg: NaN };
    const alone = assess([text, excluded]);
    assert.equal(alone.pass, false);
    assert.equal(alone.rows.length, 1);
    assert.ok(alone.unsupported.includes('EMPTY_TARGETS'));
    const otherTarget = assess([text, target, excluded]);
    assert.equal(otherTarget.pass, true);
    assert.equal(otherTarget.rows.length, 2);
  }
});

test('thresholds are required, finite and positive, with no copied defaults', () => {
  for (const value of [undefined, null, {}, { ...thresholds, H1: NaN }, { ...thresholds, HAND: 0 }]) {
    const result = assessLegibility({ rows: [text, target], thresholds: value });
    assert.equal(result.pass, false);
    assert.ok(result.unsupported.includes('INVALID_THRESHOLDS'));
    assert.ok(result.rows.every(row => row.minimumDeg === null && !row.pass));
  }
  const custom = assess([text, target], { thresholds: { ...thresholds, TEXT_MIN: 2 } });
  assert.equal(custom.rows[0].minimumDeg, 2);
  assert.equal(custom.pass, false);
});

test('assessment is pure and emits only sanitized schema, no text/content/pose/geometry/account', () => {
  const input = Object.freeze({ ...text, content: 'private label', text: 'private text', pose: [1, 2, 3], eye: [4, 5, 6], worldMatrix: I, account: { id: 'secret' }, role: 'BODY', angularDeg: 1.5 });
  const rows = Object.freeze([input, Object.freeze({ ...target })]);
  const unsupported = Object.freeze(['MISSING_QUAD', 'MISSING_QUAD']);
  const result = assess(rows, { unsupported });
  assert.deepEqual(result, {
    pass: false,
    rows: [{ id: 'text-1', kind: 'text', angularDeg: 1.5, minimumDeg: 1.5, pass: true }, { id: 'target-1', kind: 'target', angularDeg: 3, minimumDeg: 3, pass: true }],
    unsupported: ['MISSING_QUAD'],
  });
  assert.deepEqual(Object.keys(result), ['pass', 'rows', 'unsupported']);
  for (const row of result.rows) assert.deepEqual(Object.keys(row), ['id', 'kind', 'angularDeg', 'minimumDeg', 'pass']);
  const unsafe = assess([{ ...text, id: 'private text with spaces' }, target], { unsupported: ['private text with spaces', { account: 'secret' }] });
  assert.equal(unsafe.rows[0].id, null);
  assert.deepEqual(unsafe.unsupported, ['UNSUPPORTED', 'INVALID_ID']);
  assert.doesNotMatch(JSON.stringify(result), /private|secret|content|worldMatrix|account|pose/);
});
