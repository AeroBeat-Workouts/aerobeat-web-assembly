import test from 'node:test';
import assert from 'node:assert/strict';
import { webcamDrawBudget } from '../src/integration/cv-render-budget.js';

function setup() {
  const app = { autoRender: true, renderNextFrame: false };
  const s = { running: true, poseFrameCount: 0, runtimeInferenceDurationMs: 160 };
  const cv = { getPerformanceSample: () => s };
  const update = webcamDrawBudget(app);
  function batch(ms) {
    s.runtimeInferenceDurationMs = ms;
    for (let i = 0; i < 6; i++) update(cv, ++s.poseFrameCount * 160);
  }
  return { app, s, cv, update, batch };
}

test('slow webcam reduces draws, not updates, and recovers without oscillating', () => {
  const { app, cv, update, batch } = setup();
  batch(24);
  assert.equal(app.autoRender, true);
  batch(160);
  assert.equal(app.autoRender, false);
  let draws = 0;
  for (let i = 1; i <= 60; i++) {
    update(cv, 1920 + i * 1000 / 60);
    if (app.renderNextFrame) draws++;
  }
  assert.equal(draws, 20);
  batch(75);
  assert.equal(app.autoRender, false);
  batch(32);
  assert.equal(app.autoRender, true);
});

test('one slow pose cannot trigger pacing; stopped camera or input change releases it', () => {
  const { app, s, cv, update, batch } = setup();
  s.poseFrameCount = 1;
  for (let i = 0; i < 30; i++) update(cv, i * 16);
  assert.equal(app.autoRender, true);
  batch(150);
  s.running = false;
  update(cv, 1200);
  assert.equal(app.autoRender, true);
  s.running = true;
  batch(150);
  update(null, 2300);
  assert.equal(app.autoRender, true);
  assert.equal(app.renderNextFrame, true);
});

test('leave manually controlled rendering untouched', () => {
  const { app, batch } = setup();
  app.autoRender = false;
  batch(150);
  batch(25);
  assert.deepEqual(app, { autoRender: false, renderNextFrame: false });
});
