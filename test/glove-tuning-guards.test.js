import assert from "node:assert/strict";
import test from "node:test";
import fixture from "../src/glove-tuning/im-here-expert-boxing.json" with { type: "json" };
import { createTuningSong } from "../src/glove-tuning/song.js";
import { createSessionTargetIndex, projectSessionTargets } from "../src/session-render-projection.js";

test("practice guards reach both hands without moving any original beat", () => {
  const { content } = createTuningSong(Promise.resolve(new Uint8Array()));
  const events = content.getSnapshot().resolvedEvents;
  const byId = new Map(events.map(event => [event.eventId, event]));
  assert.equal(byId.size, events.length);
  const beatMs = 60_000 / fixture.bpm;
  for (const beat of fixture.beats) {
    const original = byId.get(beat.eventId);
    assert.deepEqual(original.authoredBeat, beat);
    assert.equal(original.centerTimestampMs, beat.start * beatMs);
    byId.delete(beat.eventId);
  }
  const added = [...byId.values()];
  assert.deepEqual(added.map(event => event.centerTimestampMs), [43.011 * beatMs, 59.011 * beatMs]);
  const index = createSessionTargetIndex(events);
  for (const event of added) {
    assert.deepEqual(event.authoredBeat.checkpoint, { kind: "instantaneous", freshnessMs: 150, timingWindowMs: 180 });
    const targets = projectSessionTargets(events, {}, event.centerTimestampMs, index, 180, false);
    const guard = targets.find(target => target.id === event.eventId);
    assert.equal(guard.kind, "guard");
    assert.equal(guard.hand, "both");
    assert.deepEqual(guard.cells, [9, 10]);
    assert.equal(guard.judgement, "pending");
  }
});
