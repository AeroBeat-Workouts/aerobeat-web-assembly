// @ts-check
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
/** @param {string} head */
const method = (head) => { const start = source.indexOf(`\n  ${head} {`); assert.ok(start > 0, head); return source.slice(start, source.indexOf("\n  }\n", start) + 4); };
const names = ["setPresenter", "comboMultiplierLabel", "runtimeStatus", "transientCue", "actionableRuntimeMessage", "renderPlayCalibrationChecklist", "contentPresenterDataSignature", "HTMLElement"];

function game() {
  /** @type {{score:number,combo:number,multiplier:string}[]} */
  const hud = [];
  const counts = { runtime: 0 };
  const stubs = [(/** @type {unknown} */ _host, /** @type {string} */ selector, /** @type {{score:number,combo:number,multiplier:string}} */ value) => { if (selector === "aero-flow-hud") hud.push(value); }, (/** @type {number} */ combo) => `x${combo}`, () => "", () => "", () => "", () => {}, (/** @type {{data:string}} */ snapshot) => snapshot.data, class {}];
  const methods = new Function(...names, `return {${method("renderRuntimePresentation()")},${method("bindGraph()")}}`)(...stubs);
  let content = (/** @type {object} */ _snapshot) => {};
  const partition = { score: 0, combo: 0 };
  const target = { ...methods, hud, counts, partition, unsubscribe: [], contentPresenterSignature: "a", runtimeUiSignature: "", runtimeUiCommitCount: 0, xrPresentation: /** @type {object|null} */ (null), musicPrerequisite: "",
    syncVrButton() { counts.runtime += 1; }, syncCameraPresentation() {}, capabilities: () => ({ limitations: [] }), applyContentVisualTruth() {}, emitGameEvent() {}, snapshotForType: () => ({}),
    graph: { content: { subscribe(/** @type {(snapshot: object) => void} */ listener) { content = listener; return () => {}; }, getSnapshot: () => ({}) }, input: { getSnapshot: () => ({}) }, profiles: { subscribe: () => () => {} }, authoring: {},
      gameplay: { getSnapshot: () => ({ session: {}, scorePartitions: [partition] }) } },
    hit(data = "a") { partition.score += 100; partition.combo += 1; content({ data, playback: { state: "running" } }); } };
  target.bindGraph();
  return target;
}

test("on a flat screen every hit still updates the page", () => {
  const target = game(); target.hit(); target.hit();
  assert.deepEqual(target.hud.map((value) => value.score), [100, 200]);
});

test("in VR a hit does not touch the hidden page", () => {
  const target = game(); target.xrPresentation = {}; target.hit(); target.hit();
  assert.equal(target.counts.runtime, 0); assert.equal(target.hud.length, 0);
  target.renderRuntimePresentation(); // the 4 Hz refresh
  assert.equal(target.counts.runtime, 1); assert.equal(target.hud.length, 0);
  target.hit("b"); assert.equal(target.counts.runtime, 2, "new song data is still shown at once");
});

test("leaving VR brings the page up to date", () => {
  const target = game(); target.renderRuntimePresentation(); target.xrPresentation = {}; target.hit(); target.renderRuntimePresentation();
  target.xrPresentation = null; target.renderRuntimePresentation();
  assert.deepEqual(target.hud.at(-1), { score: 100, combo: 1, multiplier: "x1" });
  const end = source.slice(source.indexOf("          this.xrPresentation = null;\n          this.xrEquipment = null;"));
  assert.match(end.slice(0, end.indexOf("options.signal?.throwIfAborted();")), /this\.renderRuntimePresentation\?\.\(\)/u);
});
