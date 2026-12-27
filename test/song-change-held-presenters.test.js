import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const method = (head) => { const start = source.indexOf(`\n  ${head} {`); assert.ok(start > 0, head); return source.slice(start, source.indexOf("\n  }\n", start) + 4); };
const { songChangeSlice, flushHeldPresenters } = new Function(`return {${method("async songChangeSlice()")},${method("flushHeldPresenters()")}}`)();
// Only the guard at the top of renderPresenters runs here; a full redraw is counted instead of drawn.
const body = method("renderPresenters()"), cut = body.indexOf("const versionLabel");
const { renderPresenters } = new Function(`return {${body.slice(0, cut)} this.redraws += 1; }}`)();

function game(host) {
  return { graph: {}, hostedVr: host, redraws: 0, synced: 0, runtime: 0, frames: 0, presentersHeld: false,
    syncKneeCalibrationRequirement() { this.synced += 1; }, renderRuntimePresentation() { this.runtime += 1; },
    async songChangeFrame() { this.frames += 1; this.hostedVr.lastFrameBreakAt = performance.now(); },
    renderPresenters, flushHeldPresenters, songChangeSlice };
}
const change = () => ({ preparing: true, afterCompletedSong: true, app: { xr: { active: true } } });

test("the flat page is drawn once after a VR song change, not at every step", () => {
  const target = game(change());
  target.renderPresenters(); target.renderPresenters(); target.renderPresenters();
  assert.equal(target.redraws, 0);
  assert.equal(target.synced, 3, "active hand still follows the content"); assert.equal(target.runtime, 3);
  target.hostedVr.preparing = false;
  assert.equal(target.presentersHeld, true); target.flushHeldPresenters();
  assert.equal(target.redraws, 1); assert.equal(target.presentersHeld, false);
});

test("a normal redraw after the change clears the held one", () => {
  const target = game(change()); target.renderPresenters();
  target.hostedVr = null; target.renderPresenters();
  assert.equal(target.redraws, 1); assert.equal(target.presentersHeld, false);
});

test("first songs, flat play, a running song and a closed headset redraw at once", () => {
  for (const host of [null, { ...change(), afterCompletedSong: false }, { ...change(), preparing: false }, { ...change(), app: { xr: { active: false } } }]) {
    const target = game(host); target.renderPresenters(); assert.equal(target.redraws, 1);
  }
});

test("a frame is let through only after about 8 ms of work, and only at a song change", async () => {
  const target = game(change());
  await target.songChangeSlice(); await target.songChangeSlice(); assert.equal(target.frames, 1);
  target.hostedVr.lastFrameBreakAt -= 9; await target.songChangeSlice(); assert.equal(target.frames, 2);
  const first = game({ ...change(), afterCompletedSong: false }); await first.songChangeSlice(); assert.equal(first.frames, 0);
});
