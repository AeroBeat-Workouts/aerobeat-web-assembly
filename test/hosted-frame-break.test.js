import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import { hostedFrameBreak } from "../src/hosted-frame-break.js";

test("continues after the next drawn frame, in a later task", async () => {
  const app = new EventEmitter(); let done = false;
  const wait = hostedFrameBreak(app, 5000).then(() => { done = true; });
  await Promise.resolve(); assert.equal(done, false);
  app.emit("frameend"); await Promise.resolve(); await Promise.resolve();
  assert.equal(done, false, "the frame's own task finishes first");
  await wait; assert.equal(app.listenerCount("frameend"), 0);
});

test("a session that stops drawing cannot hold up the next song", async () => {
  const app = new EventEmitter();
  await hostedFrameBreak(app, 5); assert.equal(app.listenerCount("frameend"), 0);
});
