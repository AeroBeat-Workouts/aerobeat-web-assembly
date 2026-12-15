// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { wristsOnShoulderCanvas } from '../src/menu/shoulder-pointer.js';
import { createAeroBodyGridService } from '@aerobeat/web-input';

const size = { videoWidth: 1000, videoHeight: 500, width: 800, height: 600 };
const point = (name, x, y, confidence = 1) => ({ name, x, y, confidence });
const pose = () => ({ landmarks: [
  point('left_shoulder', 0.4, 0.4), point('right_shoulder', 0.6, 0.4),
  point('left_wrist', 0.4, 0.4), point('right_wrist', 0.6, 0.4)
] });
const get = (frame, name) => frame.landmarks.find((p) => p.name === name);
const atShoulders = [{ x: 680, y: 600 * 0.6 / 1.3 }, { x: 120, y: 600 * 0.6 / 1.3 }];
function near(actual, expected) {
  assert.equal(actual.length, expected.length);
  actual.forEach((p, i) => {
    if (expected[i] === null) return assert.equal(p, null);
    assert.ok(p);
    assert.ok(Math.abs(p.x - expected[i].x) < 1e-9, `x: ${p.x} != ${expected[i].x}`);
    assert.ok(Math.abs(p.y - expected[i].y) < 1e-9, `y: ${p.y} != ${expected[i].y}`);
  });
}

for (const side of ['left', 'right']) {
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    test(`${side} wrist independently reaches raw-pose corner ${x},${y}`, () => {
      const frame = pose();
      const shoulder = get(frame, `${side}_shoulder`);
      const wrist = get(frame, `${side}_wrist`);
      // S=200px, fallback R=320px. Raw x reverses the player-facing box.
      // Both diagonals fit within 91% of R, unlike the old 272px horizontal fixture.
      const outward = y === 0 ? 216 : 184;
      const rawX = side === 'left' ? [outward, -48] : [48, -outward];
      wrist.x = shoulder.x + rawX[x] / 1000;
      wrist.y = shoulder.y + (y === 0 ? -192 : 224) / 500;
      const expected = atShoulders.map((p) => ({ ...p }));
      expected[side === 'left' ? 0 : 1] = { x: x * 800, y: y * 600 };
      near(wristsOnShoulderCanvas(frame, size), expected);
    });
  }
}

test('asymmetric own-shoulder boxes mirror raw x exactly once', () => {
  const frame = pose();
  near(wristsOnShoulderCanvas(frame, size), atShoulders);
  get(frame, 'left_wrist').x -= 0.04;
  get(frame, 'right_wrist').x += 0.04;
  near(wristsOnShoulderCanvas(frame, size), [
    { x: 780, y: atShoulders[0].y }, { x: 20, y: atShoulders[1].y }
  ]);
});

test('each approved box center maps to canvas center, not the shoulder', () => {
  const frame = pose();
  Object.assign(get(frame, 'left_wrist'), { x: 0.512, y: 0.432 });
  Object.assign(get(frame, 'right_wrist'), { x: 0.488, y: 0.432 });
  near(wristsOnShoulderCanvas(frame, size), [{ x: 400, y: 300 }, { x: 400, y: 300 }]);
});

test('translation and uniform physical body scale preserve coordinates', () => {
  const frame = pose();
  Object.assign(get(frame, 'left_wrist'), { x: 0.3, y: 0.6 });
  Object.assign(get(frame, 'right_wrist'), { x: 0.65, y: 0.3 });
  const expected = wristsOnShoulderCanvas(frame, size);
  for (const scale of [0.3, 1, 2.5]) {
    const moved = { landmarks: frame.landmarks.map((p) => ({ ...p, x: p.x * scale + 0.12, y: p.y * scale - 0.17 })) };
    near(wristsOnShoulderCanvas(moved, size), expected);
  }
});

test('landscape and portrait source aspects use the full diagonal pixel span for both axes', () => {
  for (const [videoWidth, videoHeight] of [[1000, 500], [500, 1000], [800, 800]]) {
    // Shoulder displacement 60px x 80px gives a physical 100px span.
    const frame = { landmarks: [
      point('left_shoulder', 200 / videoWidth, 200 / videoHeight),
      point('right_shoulder', 260 / videoWidth, 280 / videoHeight),
      // R=160px; left box right/bottom = +24,+112 player-facing pixels.
      point('left_wrist', 176 / videoWidth, 312 / videoHeight),
      // Right box left/top = -24,-96 player-facing pixels.
      point('right_wrist', 284 / videoWidth, 184 / videoHeight)
    ] };
    near(wristsOnShoulderCanvas(frame, { ...size, videoWidth, videoHeight }), [{ x: 800, y: 600 }, { x: 0, y: 0 }]);
  }
});

test('clamps overreach to canvas bounds', () => {
  const frame = pose();
  Object.assign(get(frame, 'left_wrist'), { x: -2, y: 3 });
  Object.assign(get(frame, 'right_wrist'), { x: 3, y: -2 });
  near(wristsOnShoulderCanvas(frame, size), [{ x: 800, y: 600 }, { x: 0, y: 0 }]);
});

test('confidence .5 is accepted for both shoulders and wrists', () => {
  const frame = pose();
  frame.landmarks.forEach((p) => { p.confidence = 0.5; });
  near(wristsOnShoulderCanvas(frame, size), atShoulders.map((p) => ({ ...p })));
});

test('missing or invalid wrist disappears independently, never inventing the other wrist', () => {
  for (const side of ['left', 'right']) {
    const index = side === 'left' ? 0 : 1;
    for (const patch of [null, { confidence: 0.499 }, { confidence: NaN }, { confidence: Infinity }, { x: NaN }, { x: Infinity }, { y: -Infinity }]) {
      const frame = pose();
      if (patch === null) frame.landmarks = frame.landmarks.filter((p) => p.name !== `${side}_wrist`);
      else Object.assign(get(frame, `${side}_wrist`), patch);
      const expected = atShoulders.map((p) => ({ ...p }));
      expected[index] = null;
      near(wristsOnShoulderCanvas(frame, size), expected);
    }
  }
  const frame = pose();
  frame.landmarks = frame.landmarks.filter((p) => !p.name.endsWith('_wrist'));
  assert.deepEqual(wristsOnShoulderCanvas(frame, size), [null, null]);
});

test('requires two valid confident shoulders and a nonzero span', () => {
  for (const side of ['left', 'right']) {
    for (const patch of [null, { confidence: 0.499 }, { confidence: NaN }, { confidence: Infinity }, { x: NaN }, { y: Infinity }]) {
      const frame = pose();
      if (patch === null) frame.landmarks = frame.landmarks.filter((p) => p.name !== `${side}_shoulder`);
      else Object.assign(get(frame, `${side}_shoulder`), patch);
      assert.deepEqual(wristsOnShoulderCanvas(frame, size), [null, null]);
    }
  }
  const frame = pose();
  Object.assign(get(frame, 'right_shoulder'), { x: 0.4, y: 0.4 });
  assert.deepEqual(wristsOnShoulderCanvas(frame, size), [null, null]);
  for (const empty of [undefined, null, {}, { landmarks: [] }]) {
    assert.deepEqual(wristsOnShoulderCanvas(empty, size), [null, null]);
  }
});

test('invalid camera or canvas dimensions produce no pointers', () => {
  for (const key of Object.keys(size)) {
    for (const value of [0, -1, NaN, Infinity]) {
      assert.deepEqual(wristsOnShoulderCanvas(pose(), { ...size, [key]: value }), [null, null]);
    }
  }
});

test('menu projection leaves original native input calibration and gameplay projection unchanged', t => {
  const original = createAeroBodyGridService(), withMenu = createAeroBodyGridService();
  t.after(() => { original.destroy(); withMenu.destroy(); });
  const points = { nose: [.5, .3], left_shoulder: [.6, .4], right_shoulder: [.4, .4],
    left_elbow: [.7, .4], right_elbow: [.3, .4], left_wrist: [.8, .4], right_wrist: [.2, .4] };
  for (let timestampMs = 0; timestampMs <= 2500; timestampMs += 250) {
    const raw = { timestampMs, sourceId: 'camera', mirrored: true,
      landmarks: Object.entries(points).map(([name, [x, y]]) => point(name, x, y, .95)) };
    if (timestampMs > 2000) Object.assign(get(raw, 'left_wrist'), { x: .59, y: .7 });
    const expected = original.processPoseSample(structuredClone(raw));
    const before = structuredClone(raw);
    wristsOnShoulderCanvas(raw, size);
    assert.deepEqual(raw, before);
    // Each independent service legitimately generates its own calibration ID; compare every other native field.
    const geometry = value => JSON.parse(JSON.stringify(value, (key, field) => key === 'calibrationId' && field !== null ? 'per-instance-calibration' : field));
    assert.deepEqual(geometry(withMenu.processPoseSample(raw)), geometry(expected));
  }
  assert.ok(original.captureBodyMetrics(), 'the comparison includes genuinely committed native calibration');
  assert.deepEqual(withMenu.captureBodyMetrics(), original.captureBodyMetrics());
});

test('does not mutate frozen raw poses or dimensions', () => {
  const frame = pose();
  frame.landmarks.forEach(Object.freeze);
  Object.freeze(frame.landmarks);
  Object.freeze(frame);
  const frozenSize = Object.freeze({ ...size });
  const before = JSON.stringify(frame);
  near(wristsOnShoulderCanvas(frame, frozenSize), atShoulders.map((p) => ({ ...p })));
  assert.equal(JSON.stringify(frame), before);
});
