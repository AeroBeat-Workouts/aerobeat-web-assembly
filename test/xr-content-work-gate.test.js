// @ts-check
// Source checkpoint/lifecycle proof only; no SDK, native XR or GPU performance claim.
import test from "node:test";
import assert from "node:assert/strict";
import { getEventListeners } from "node:events";
import { createXrContentWorkGate } from "../src/xr-content-work-gate.js";

/** @param {Promise<void>} promise */
function settlement(promise) {
  let settled = false;
  promise.then(() => { settled = true; }, () => { settled = true; });
  return () => settled;
}

test("unheld waits resolve, but already-aborted signals reject with their exact reason", async () => {
  const gate = createXrContentWorkGate(), controller = new AbortController();
  await gate.wait(); await gate.wait(controller.signal);
  assert.equal(getEventListeners(controller.signal, "abort").length, 0);
  const reason = { cancelled: true }; controller.abort(reason);
  await assert.rejects(gate.wait(controller.signal), error => error === reason);
  const release = gate.hold();
  await assert.rejects(gate.wait(controller.signal), error => error === reason);
  assert.equal(getEventListeners(controller.signal, "abort").length, 0);
  release();
});

test("overlapping holds block every waiter until each distinct token is released", async () => {
  const gate = createXrContentWorkGate(), first = gate.hold(), second = gate.hold();
  const a = gate.wait(), b = gate.wait(), settledA = settlement(a), settledB = settlement(b);
  first(); first(); await Promise.resolve();
  assert.equal(settledA(), false); assert.equal(settledB(), false);
  const third = gate.hold(); second(); await Promise.resolve();
  assert.equal(settledA(), false);
  third(); await Promise.all([a, b]);
  assert.equal(settledA(), true); assert.equal(settledB(), true);
  second(); third(); await gate.wait();
});

test("aborting one waiter rejects only that waiter and removes its abort listener", async () => {
  const gate = createXrContentWorkGate(), release = gate.hold();
  const a = new AbortController(), b = new AbortController();
  const waitingA = gate.wait(a.signal), waitingB = gate.wait(b.signal), settledB = settlement(waitingB);
  assert.equal(getEventListeners(a.signal, "abort").length, 1);
  assert.equal(getEventListeners(b.signal, "abort").length, 1);
  const reason = new Error("content cancelled");
  const rejection = assert.rejects(waitingA, error => error === reason);
  a.abort(reason); await rejection;
  assert.equal(getEventListeners(a.signal, "abort").length, 0);
  assert.equal(settledB(), false);
  release(); await waitingB;
  assert.equal(getEventListeners(b.signal, "abort").length, 0);
});

test("releaseAll resolves current waits and invalidates old tokens without releasing new holds", async () => {
  const gate = createXrContentWorkGate(), oldA = gate.hold(), oldB = gate.hold();
  const controller = new AbortController(), previous = gate.wait(controller.signal);
  gate.releaseAll();
  const current = gate.hold(), pending = gate.wait(), settled = settlement(pending);
  oldA(); oldB(); oldA(); await previous; await Promise.resolve();
  assert.equal(settled(), false, "stale releases cannot release a fresh token");
  assert.equal(getEventListeners(controller.signal, "abort").length, 0);
  current(); await pending;
  gate.releaseAll(); gate.releaseAll(); await gate.wait();
});

test("first synchronous release/abort wins and the losing operation leaves no listener", async () => {
  for (const abortFirst of [true, false]) {
    const gate = createXrContentWorkGate(), release = gate.hold(), controller = new AbortController();
    const pending = gate.wait(controller.signal), reason = new Error("race cancellation");
    if (abortFirst) {
      const rejected = assert.rejects(pending, error => error === reason);
      controller.abort(reason); release(); gate.releaseAll(); await rejected;
    } else {
      release(); controller.abort(reason); gate.releaseAll(); await pending;
    }
    assert.equal(getEventListeners(controller.signal, "abort").length, 0);
  }
});

test("releaseAll resolves multiple listeners on one signal, and later abort cannot affect new waits", async () => {
  const gate = createXrContentWorkGate(), controller = new AbortController();
  gate.hold();
  const a = gate.wait(controller.signal), b = gate.wait(controller.signal);
  assert.equal(getEventListeners(controller.signal, "abort").length, 2);
  gate.releaseAll(); controller.abort(); await Promise.all([a, b]);
  assert.equal(getEventListeners(controller.signal, "abort").length, 0);
  const release = gate.hold(), pending = gate.wait(), settled = settlement(pending);
  await Promise.resolve(); assert.equal(settled(), false);
  release(); await pending;
});

test("instances are independent; default abort reason is preserved", async () => {
  const a = createXrContentWorkGate(), b = createXrContentWorkGate(), controller = new AbortController();
  const release = a.hold(), pending = a.wait(controller.signal);
  const rejected = assert.rejects(pending, error => error === controller.signal.reason);
  await b.wait(); b.releaseAll(); controller.abort(); await rejected;
  assert.equal(controller.signal.reason.name, "AbortError");
  assert.equal(getEventListeners(controller.signal, "abort").length, 0);
  release(); await a.wait();
});
