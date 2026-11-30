// @ts-check
// Menu VR handoff hooks (src/menu/xr.js): end({ restoreFlat: false }) leaves the camera where it is
// for a host that takes over, and runAfterSelect runs work inside the next WebXR "select" event
// (a user activation on Quest), so the host can start its own VR session from it.
import test from "node:test";
import assert from "node:assert/strict";
import { createXr } from "../src/menu/xr.js";

/** A tiny event emitter like PlayCanvas's. */
function emitter() {
  /** @type {Map<string, Set<Function>>} */
  const map = new Map();
  return {
    on(/** @type {string} */ n, /** @type {Function} */ fn) { (map.get(n) ?? map.set(n, new Set()).get(n))?.add(fn); },
    off(/** @type {string} */ n, /** @type {Function} */ fn) { map.get(n)?.delete(fn); },
    fire(/** @type {string} */ n, /** @type {unknown[]} */ ...a) { for (const fn of [...(map.get(n) ?? [])]) fn(...a); }
  };
}

function fakeXr() {
  const input = Object.assign(emitter(), { inputSources: [] });
  const xr = Object.assign(emitter(), {
    supported: true, input,
    isAvailable: () => true,
    end(/** @type {(() => void) | undefined} */ cb) { xr.fire("end"); cb?.(); }
  });
  /** @type {string[]} */
  const ends = [];
  const pc = /** @type {typeof import("playcanvas")} */ (/** @type {unknown} */ ({ XRTYPE_VR: "immersive-vr", XRSPACE_LOCALFLOOR: "local-floor", XRSPACE_LOCAL: "local", Vec3: class { set() { return this; } }, Quat: class {}, Color: class {} }));
  const hands = /** @type {ReturnType<typeof import("../src/menu/hands.js").createHands>} */ (/** @type {unknown} */ ({ setRay() {} }));
  const api = createXr({
    pc, app: /** @type {import("playcanvas").AppBase} */ (/** @type {unknown} */ ({ xr, drawLine() {} })),
    cam: /** @type {import("playcanvas").Entity} */ (/** @type {unknown} */ ({})), rig: /** @type {import("playcanvas").Entity} */ (/** @type {unknown} */ ({})),
    hands, rayToDesign: () => null,
    onStart: () => {}, onEnd: (restoreFlat) => { ends.push(restoreFlat ? "flat" : "kept"); }
  });
  return { xr, api, ends };
}

test("end({ restoreFlat: false }) ends VR without restoring the flat view; a later end() restores it", async () => {
  const { xr, api, ends } = fakeXr();
  xr.fire("start");
  assert.equal(api.active, true);
  await api.end({ restoreFlat: false });
  assert.equal(api.active, false);
  assert.deepEqual(ends, ["kept"]);
  await api.end();
  assert.deepEqual(ends, ["kept", "flat"], "the flat view is restored once, on request");
  await api.end();
  assert.deepEqual(ends, ["kept", "flat"], "nothing left to restore");
  xr.fire("start");
  await api.exit();
  assert.deepEqual(ends, ["kept", "flat", "flat"], "exit() still returns to the flat view");
});

test("runAfterSelect runs inside the next XR select event while presenting, else at once", () => {
  const { xr, api } = fakeXr();
  /** @type {string[]} */
  const log = [];
  api.runAfterSelect(() => log.push("flat"));
  assert.deepEqual(log, ["flat"], "not presenting: runs right away");
  xr.fire("start");
  api.runAfterSelect(() => log.push("vr"));
  assert.deepEqual(log, ["flat"], "waits for the select event");
  xr.input.fire("select", {}, {});
  assert.deepEqual(log, ["flat", "vr"]);
  xr.input.fire("select", {}, {});
  assert.deepEqual(log, ["flat", "vr"], "runs once");
  api.runAfterSelect(() => log.push("dropped"));
  xr.fire("end");
  xr.input.fire("select", {}, {});
  assert.deepEqual(log, ["flat", "vr"], "dropped when the session ends first");
});
