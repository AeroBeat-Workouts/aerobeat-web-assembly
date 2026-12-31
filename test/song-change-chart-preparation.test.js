import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const start = source.indexOf("  async prepareSongChangeChart() {"), end = source.indexOf("\n  }\n", start) + 4;
const { prepareSongChangeChart } = new Function(`return {${source.slice(start, end)}}`)();

function game({ events = 100, active = true, sliceMs = 9, prepare } = {}) {
  const calls = [], selectedVariant = { variantId: "v", chartId: "c" };
  const resolvedEvents = Array.from({ length: events }, (_, i) => ({ eventId: `e${i}`, variantId: i === 0 ? "old" : "v", chartId: "c" }));
  const wait = () => { const until = performance.now() + sliceMs; while (performance.now() < until); };
  const target = { frames: 0, hostedVr: { preparing: true, app: Object.assign(new EventEmitter(), { xr: { active } }) },
    graph: { content: { getSnapshot: () => ({ selectedVariant, resolvedEvents }) },
      gameplay: { prepareContentEvents: prepare ?? ((chart, at, count) => { wait(); calls.push([at, count, chart.resolvedEvents.length]); return Math.min(at + count, chart.resolvedEvents.length); }) } },
    authoredTransitionsForContent: () => null, preparedKneeForContent: () => null,
    async songChangeFrame() { this.frames += 1; }, prepareSongChangeChart };
  return { target, calls };
}

test("the next chart is prepared in slices, with a frame after each slice", async () => {
  const { target, calls } = game();
  await target.prepareSongChangeChart();
  assert.deepEqual(calls.map(([at]) => at), [0, 25, 50, 75]);
  assert.equal(calls[0][2], 99, "events of the outgoing chart are left out");
  assert.equal(target.frames, 4);
});

test("short batches share a frame, so a small chart adds no wait", async () => {
  const { target, calls } = game({ sliceMs: 0 });
  await target.prepareSongChangeChart();
  assert.equal(calls.length, 4); assert.equal(target.frames, 0);
});

test("nothing is prepared outside a VR song change", async () => {
  const flat = game({ active: false }); await flat.target.prepareSongChangeChart(); assert.equal(flat.calls.length, 0);
  const playing = game(); playing.target.hostedVr.preparing = false; await playing.target.prepareSongChangeChart(); assert.equal(playing.calls.length, 0);
});

test("it stops when VR play ends, and leaves a rejected chart to the configure call", async () => {
  const { target, calls } = game(); target.songChangeFrame = async () => { target.hostedVr = null; };
  await target.prepareSongChangeChart(); assert.equal(calls.length, 1);
  await game({ prepare: () => { throw new Error("bad event"); } }).target.prepareSongChangeChart();
});
