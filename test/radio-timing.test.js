import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Exercise the assembly methods without loading the browser-only CSS and renderer.
const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
function section(start, end) {
  const i = source.indexOf(start), j = source.indexOf(end, i + 1);
  assert.ok(i >= 0 && j > i, start);
  return source.slice(i, j);
}
const createGame = new Function("content", `
  const GAME_EVENT_NAME = "aero-game-event";
  ${source.match(/const GAME_EVENT_ARRAY_LIMIT = \d+;/)[0]}
  ${source.slice(source.indexOf("function safeData("))}
  ${section("function contentTelemetry(", "function gameplayTelemetry(")}
  const empty = () => null, appMetadata = {}, lockedProductionCvProfile = {};
  const aeroGameMediaLeaseCoordinator = {snapshot: empty};
  const inputTelemetry = empty, profileTelemetry = empty, gameplayTelemetry = empty, rendererTelemetry = empty;
  const service = {snapshot: empty, getSnapshot: empty, describeStatus: empty, getStatus: empty, getSource: empty, describe: empty};
  return new class extends EventTarget {
    eventSequence = 0;
    graph = {content: {getSnapshot: () => content}, vendor: service, authoring: service, video: service,
      cv: service, input: service, audio: service, profiles: service, gameplay: service, renderer: service};
    capabilities = empty; fullscreenSnapshot = empty; cadenceSnapshot = empty; renderPresenters = empty;
    ${section("  getSnapshot() {", "  /**\n   * Read-only accessor for the live equipment")}
    ${section("  publish(type) {", "  handleError(error) {")}
  };
`);

function songWithTempo(length) {
  return { title: "Silent station", timing: { anchorMs: 0,
    tempoSegments: Array.from({ length }, (_, startBeat) => ({ startBeat, bpm: 120 + startBeat % 2 })),
    stopSegments: [], timeSignatureSegments: [{ startBeat: 0, numerator: 4, denominator: 4 }]
  } };
}

for (const length of [96, 97, 168, 2048, 2049, 4096]) {
  test(`Radio publishes content and ready with ${length} tempo segments`, () => {
    const song = songWithTempo(length);
    const game = createGame({ song, resolvedEvents: [] });
    const events = [];
    game.addEventListener("aero-game-event", ({ detail }) => events.push(detail.payload.snapshot));
    game.publish("content_changed");
    game.publish("ready");
    assert.equal(events.length, 2);
    for (const content of [events[0], events[1].services.content]) {
      assert.equal(content.song.title, song.title);
      assert.deepEqual(content.song.timing, length <= 96 ? song.timing : undefined);
      assert.ok(Object.isFrozen(content.song));
    }
    assert.deepEqual(game.getSnapshot().services.content.song.timing, length <= 2048 ? song.timing : undefined);
    assert.equal(song.timing.tempoSegments.length, length);
  });
}

test("oversized stops or time signatures omit the entire event timing map", () => {
  for (const key of ["stopSegments", "timeSignatureSegments"]) {
    const song = songWithTempo(1);
    song.timing[key] = Array.from({ length: 97 }, (_, startBeat) => key === "stopSegments"
      ? { startBeat, durationMs: 10 } : { startBeat, numerator: 4, denominator: 4 });
    const game = createGame({ song });
    assert.equal(game.snapshotForType("content_changed").song.timing, undefined);
    assert.deepEqual(game.getSnapshot().services.content.song.timing, song.timing);
  }
});

test("long timing and playback IDs are bounded independently", () => {
  const playback = { judgedEventIds: Array.from({length: 101}, (_, i) => String(i)), activeEventIds: [] };
  const game = createGame({ song: songWithTempo(168), playback });
  for (const content of [game.snapshotForType("content_changed"), game.snapshotForType("ready").services.content]) {
    assert.equal(content.playback.judgedEventCount, 101);
    assert.equal(content.playback.judgedEventIds.length, 96);
    assert.equal(content.song.timing, undefined);
  }
  assert.equal(game.getSnapshot().services.content.playback.judgedEventIds.length, 101);
});

test("unrelated oversized and malformed public arrays still fail", () => {
  const game = createGame({ song: songWithTempo(168) });
  assert.throws(() => game.emitGameEvent("error", { data: Array(97).fill(0) }), /Invalid public array/);
  assert.throws(() => game.emitGameEvent("error", { data: Array(2) }), /extra fields|Sparse/);
});
