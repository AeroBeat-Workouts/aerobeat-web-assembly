// @ts-check
// Source-only native-kit adapter regression; not browser layout or XR acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createWorkoutRecordingIndicator } from '../src/integration/workout-recording-indicator.js';

class Vec3 {
  constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); }
  copy(value) { Object.assign(this, value); return this; }
}
class Entity {
  children = []; position = new Vec3();
  addChild(child) { this.children.push(child); }
  setPosition(x, y, z) { this.position = typeof x === 'object' ? new Vec3().copy(x) : new Vec3(x, y, z); }
  getPosition() { return this.position; }
  setRotation() {} setLocalScale() {}
  destroy() { for (const child of this.children) child.destroy(); }
}
function fixture(t) {
  const prior = globalThis.document, drawn = [], views = [], targets = new Map(), destroyers = new Set();
  globalThis.document = { createElement() { return { getContext: () => new Proxy({
    measureText: (text) => ({ width: String(text).length * 10 }), fillText: (text) => drawn.push(text)
  }, { get: (object, key) => key in object ? object[key] : () => {} }) }; } };
  t.after(() => { if (prior === undefined) delete globalThis.document; else globalThis.document = prior; });
  const app = new EventEmitter(); app.root = new Entity();
  const menu = { app, hands: { targets: [] }, context: { pc: { Entity, Vec3 }, pxAt: () => 1,
    worldAt: (x, y, z) => new Vec3(x, y, z), cameraRotation: {}, texture: () => ({ destroy() {} }) },
    theme: { parts: { create: () => ({ build(options) {
      views.push(options); return { plateSize: [options.w, options.h], setTexture() {}, update() {}, setOverlay() {}, dispose() {} };
    }, dispose() {} }) } },
    addTarget(id, entity, { onSelect }) { targets.set(id, { onSelect, entity }); this.hands.targets.push({ name: id }); return { hover: false, live: true, arm: 0, blocked: false }; },
    removeTarget(id) { targets.delete(id); this.hands.targets = this.hands.targets.filter((target) => target.name !== id); },
    onDestroy(fn) { destroyers.add(fn); return () => destroyers.delete(fn); }
  };
  let snapshot = { sessionId: 'session-a', state: 'recording', scheduledStartMs: 10000, offsetMs: 10000, recordingLimitRemainingMs: 60001 }, ended = 0;
  const indicator = createWorkoutRecordingIndicator({ menu, getSnapshot: () => snapshot, now: () => 40000, onEnd: () => ended++ });
  t.after(() => indicator.dispose());
  return { app, drawn, views, targets, indicator, get ended() { return ended; },
    update(extra = {}) { snapshot = { ...snapshot, ...extra }; drawn.length = 0; for (let i = 0; i < 5; i++) app.emit('update', 0.1); } };
}

test('existing REC pill shows approved last-minute countdown even paused, without new layout or targets', (t) => {
  const f = fixture(t); f.update();
  assert.equal(f.drawn.some((text) => String(text).includes('left')), false);
  f.update({ recordingLimitRemainingMs: 60000 }); assert.ok(f.drawn.includes('REC · 01:00 left'));
  f.update({ state: 'paused', recordingLimitRemainingMs: 29999 });
  assert.ok(f.drawn.includes('REC · 00:30 left')); assert.ok(f.drawn.includes('Paused · End workout'));
  assert.equal(f.targets.size, 1); assert.equal(f.views.length, 1);
  const position = f.targets.values().next().value.entity.getPosition();
  assert.deepEqual([position.x, position.y, f.views[0].w, f.views[0].h], [1450, 720, 280, 104]);
  f.targets.values().next().value.onSelect(); assert.equal(f.ended, 1);
});

test('existing REC pill never claims native pause when this browser keeps recording', (t) => {
  const f = fixture(t);
  f.update({ state: 'paused', pauseSupported: false, recordingLimitRemainingMs: 61000 });
  assert.ok(f.drawn.includes('REC continues 00:40')); assert.ok(f.drawn.includes('Pause unsupported'));
  assert.equal(f.drawn.some((text) => String(text).includes('REC paused')), false);
  f.update({ recordingLimitRemainingMs: 30000 });
  assert.ok(f.drawn.includes('REC · 00:30 left')); assert.ok(f.drawn.includes('Pause unsupported'));
});

test('capacity stop uses the same REC notice and cannot issue another End', (t) => {
  const f = fixture(t); f.update({ state: 'failed', error: 'capacity_limit', recordingLimitRemainingMs: null });
  assert.ok(f.drawn.includes('Recording stopped')); assert.ok(f.drawn.includes('Storage limit reached'));
  assert.equal(f.targets.size, 1); assert.equal(f.views.length, 1);
  const position = f.targets.values().next().value.entity.getPosition();
  assert.deepEqual([position.x, position.y, f.views[0].w, f.views[0].h], [1450, 720, 280, 104]);
  f.targets.values().next().value.onSelect(); assert.equal(f.ended, 0);
});

test('capped saving and saved notice say workout continues, cannot end again, and dispose removes updates', (t) => {
  const f = fixture(t);
  f.update({ state: 'saving', recordingLimitReached: true, recordingLimitRemainingMs: null });
  assert.ok(f.drawn.includes('Saving video…')); assert.ok(f.drawn.includes('Workout continues'));
  f.update({ state: 'saved' }); assert.ok(f.drawn.includes('Recording stopped'));
  assert.ok(f.drawn.includes('Workout continues'));
  f.targets.values().next().value.onSelect(); assert.equal(f.ended, 0);
  f.indicator.dispose(); assert.equal(f.targets.size, 0); assert.equal(f.app.listenerCount('update'), 0);
});
