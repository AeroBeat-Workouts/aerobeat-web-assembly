// @ts-check
// Adaptive difficulty wiring (src/athlete-adaptive.js, Bead aerobeat-web-assembly-3r8t.4): the real
// controller and seam finder from @aerobeat/web-gameplay drive a song through stand-ins for the content
// runtime and gameplay coordinator that splice charts the same way (old events before the switch, new
// ones from it). Checks: start level from the stored rating, a live step-up when every note is hit,
// a step-down when the athlete misses, no note lost or duplicated across a switch, the switch point
// is beyond the visible lead, guest ratings in sessionStorage, and short stopped songs not counted.
import test from "node:test";
import assert from "node:assert/strict";
const live = (plan) => { assert.equal(plan.disabled, false); return /** @type {LivePlan} */ (plan); };
/** @param {ReturnType<typeof recordAdaptiveSong>} r @returns {CountedResult} */
const counted = (r) => { assert.equal(r.counted, true); return /** @type {CountedResult} */ (r); };
import { songPlayEvent, athleteRatingKeyFor, beginAthleteSong, createAdaptiveSongRun, createGuestAthleteRatingStore, emptyAthleteRatingState, guestAthleteRatingStorageKey, nearestDifficulty, planAdaptiveSong, recordAdaptiveSong } from "../src/athlete-adaptive.js";
/** @typedef {Exclude<ReturnType<typeof planAdaptiveSong>, {disabled: true}>} LivePlan */
/** @typedef {Extract<ReturnType<typeof recordAdaptiveSong>, {counted: true}>} CountedResult */
/** @param {ReturnType<typeof planAdaptiveSong>} plan @returns {LivePlan} */

const BPM = 120, BEAT = 60000 / BPM, LEAD = 1500;
const DIFFS = [["Easy", 2], ["Normal", 1], ["Hard", 1], ["Expert", 0.5], ["ExpertPlus", 0.5]];

/** A Flow chart: one note every `step` beats on alternating hands, for `beats` beats. @param {string} d @param {number} step @param {number} beats */
function chart(d, step, beats = 400) {
  const events = [];
  for (let b = 4; b < beats; b += step) events.push(Object.freeze({ eventId: `${d}-${b}`, variantId: `v-${d}`, chartId: `c-${d}`, centerTimestampMs: b * BEAT, type: "note", authoredBeat: { type: "note", hand: events.length % 2 ? "left" : "right" } }));
  return Object.freeze(events);
}

/** @param {(note: {eventId: string, centerTimestampMs: number}, t: number) => boolean} hits */
function song(hits) {
  const charts = new Map(DIFFS.map(([d, step]) => [String(d), chart(String(d), Number(step))]));
  const collection = { collectionId: "c1", difficulties: DIFFS.map(([d]) => ({ difficultyId: String(d), packageId: `pkg-${d}`, packageKey: `key-${d}` })) };
  let events = /** @type {readonly any[]} */ ([]);
  let t = 0, served = "";
  const judgements = [];
  const judged = new Set();
  const swaps = [];
  const content = {
    getSnapshot: () => ({ selectedVariant: { mode: "flow" }, resolvedEvents: events }),
    async swapSiblingChart(/** @type {string} */ d, /** @type {{switchAtMs:number, spawnLeadMs:number}} */ o) {
      assert.ok(o.switchAtMs >= t + o.spawnLeadMs, `switch ${o.switchAtMs} must be at least one lead (${o.spawnLeadMs}) past now ${t}`);
      events = [...events.filter((e) => e.centerTimestampMs < o.switchAtMs), ...(charts.get(d) ?? []).filter((e) => e.centerTimestampMs >= o.switchAtMs)];
      swaps.push({ from: served, to: d, switchAtMs: o.switchAtMs }); served = d;
    }
  };
  const gameplay = {
    getSnapshot: () => ({ generation: 1, session: { state: "playing", timelinePositionMs: t }, judgements, hazardOutcomes: [], obstacleOutcomes: [] }),
    applyLiveChartSwap(/** @type {{switchAtMs: number, spawnLeadMs: number}} */ c) { assert.ok(c.switchAtMs >= t + c.spawnLeadMs); }
  };
  return {
    charts, collection, content, gameplay, swaps, judgements,
    start(/** @type {string} */ d) { served = d; events = charts.get(d) ?? []; },
    /** Advance the song in 16 ms frames to `to`, judging every note whose time passed. @param {ReturnType<typeof createAdaptiveSongRun>} run @param {number} to */
    async playTo(run, to) {
      for (; t <= to; t += 16) {
        for (const e of events) if (e.centerTimestampMs <= t - 200 && !judged.has(e.eventId)) { judged.add(e.eventId); judgements.push({ eventId: e.eventId, beatCenterTimestampMs: e.centerTimestampMs, tier: hits(e, t) ? "great" : "miss", shadow: false }); }
        run.frame();
        await Promise.resolve(); await Promise.resolve();
      }
    },
    get events() { return events; }, get t() { return t; }
  };
}

/** In-memory Storage. */
function memoryStorage() { const map = new Map(); return /** @type {Storage} */ (/** @type {unknown} */ ({ getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k), map })); }

function run(/** @type {ReturnType<typeof song>} */ s, /** @type {ReturnType<typeof planAdaptiveSong>} */ plan) {
  const p = live(plan);
  s.start(p.start.difficultyId);
  const siblings = new Map([...s.charts].map(([d, events]) => [d, { difficulty: d, packageId: `pkg-${d}`, resolvedEvents: events }]));
  return createAdaptiveSongRun(p, { content: s.content, gameplay: s.gameplay, siblings, timing: { bpm: BPM, offsetMs: 0 }, sessionGeneration: 1, visibleLeadMs: () => LEAD, syncContentPlayback() {} });
}

test("rating keys per mode and input", () => {
  assert.equal(athleteRatingKeyFor("flow", "xr"), "flow-vr");
  assert.equal(athleteRatingKeyFor("boxing", "camera"), "boxing-webcam");
});

test("nearest available difficulty (ties to the easier chart)", () => {
  const list = [{ difficultyId: "Easy" }, { difficultyId: "Hard" }, { difficultyId: "ExpertPlus" }];
  assert.equal(nearestDifficulty(list, 2)?.difficultyId, "Easy");
  assert.equal(nearestDifficulty(list, 3)?.difficultyId, "Easy");
  assert.equal(nearestDifficulty(list, 5)?.difficultyId, "Hard");
  assert.equal(nearestDifficulty(list, 6)?.difficultyId, "ExpertPlus");
});

test("a song with one chart does not adapt", () => {
  const plan = planAdaptiveSong({ store: createGuestAthleteRatingStore(memoryStorage()), nowMs: 0, mode: "flow", input: "xr", collection: { collectionId: "c", difficulties: [{ difficultyId: "Expert", packageId: "p", packageKey: "k" }] } });
  assert.equal(plan.disabled, true);
});

test("session clock: first song of a session, then minutes since it; a new session after an hour idle", () => {
  let state = emptyAthleteRatingState();
  const first = beginAthleteSong(state, 1_000_000);
  assert.equal(first.firstSongOfSession, true); assert.equal(first.sessionMinutesAtStart, 0);
  state = { ...first.state, songsThisSession: 1, lastPlayedAtMs: 1_000_000 + 180_000 };
  const second = beginAthleteSong(state, 1_000_000 + 600_000);
  assert.equal(second.firstSongOfSession, false); assert.equal(second.sessionMinutesAtStart, 10);
  const later = beginAthleteSong(state, 1_000_000 + 180_000 + 3_700_000);
  assert.equal(later.firstSongOfSession, true); assert.equal(later.sessionMinutesAtStart, 0);
});

test("hitting every note steps up mid-song with no note lost; the guest rating rises and is stored", async () => {
  const storage = memoryStorage(), store = createGuestAthleteRatingStore(storage);
  const s = song(() => true);
  const plan = planAdaptiveSong({ store, nowMs: 5_000, mode: "flow", input: "xr", collection: s.collection });
  assert.equal(plan.disabled, false);
  assert.equal(live(plan).start.difficultyId, "Easy", "a new athlete's warm-up first song starts on Easy");
  const runner = run(s, plan);
  await s.playTo(runner, 120_000);
  const snap = runner.snapshot();
  assert.ok(s.swaps.length >= 1 && s.swaps[0].from === "Easy" && s.swaps[0].to === "Normal", `steps up from Easy: ${JSON.stringify(s.swaps)} log ${snap.log.join(" | ")}`);
  assert.equal(snap.servedDifficulty, s.swaps.at(-1)?.to);
  // No note lost or duplicated: every event of the spliced stream comes from the chart served at its time.
  const ids = s.events.map((e) => e.eventId);
  assert.equal(new Set(ids).size, ids.length);
  for (const e of s.events) {
    const swap = [...s.swaps].reverse().find((w) => e.centerTimestampMs >= w.switchAtMs);
    assert.ok(e.eventId.startsWith(`${swap ? swap.to : "Easy"}-`), `${e.eventId} at ${e.centerTimestampMs} comes from the chart served then`);
  }
  for (const swap of s.swaps) { const prior = s.charts.get(swap.from) ?? []; assert.ok(!s.events.some((e) => e.centerTimestampMs >= swap.switchAtMs && prior.includes(e) && e.eventId.startsWith(`${swap.from}-`))); }
  const finished = runner.finish("completed");
  const result = recordAdaptiveSong(store, live(plan), finished, 130_000, "completed");
  assert.equal(result.counted, true);
  const r = counted(result);
  assert.ok(r.accuracy > 99, `accuracy ${r.accuracy}`);
  assert.ok(r.rating.after > r.rating.before, `rating ${r.rating.before} -> ${r.rating.after}`);
  assert.ok(r.avgStars > 2, `avg stars ${r.avgStars}`);
  assert.ok(r.athleteScore.after > r.athleteScore.before);
  const stored = JSON.parse(storage.getItem(guestAthleteRatingStorageKey) ?? "{}");
  assert.equal(stored.ratings["flow-vr"].R, r.rating.after);
  assert.equal(stored.songsThisSession, 1);
  // The next song of the session starts from the new rating (no warm-up step down).
  const again = planAdaptiveSong({ store, nowMs: 140_000, mode: "flow", input: "xr", collection: s.collection });
  assert.equal(live(again).firstSongOfSession, false);
  assert.ok(live(again).ratingBefore.R === r.rating.after);
});

test("a struggling athlete steps down", async () => {
  const store = createGuestAthleteRatingStore(memoryStorage());
  store.save({ ...emptyAthleteRatingState(), ratings: { "boxing-webcam": { R: 5.4, sigma: 0.3, sections: 80 } }, sessionStartedAtMs: 0, lastPlayedAtMs: 60_000, songsThisSession: 2 });
  // Hits the first 30 s, then misses 60% of notes.
  const s = song((e) => e.centerTimestampMs < 30_000 || Number(e.eventId.split("-").at(-1)) % 5 < 2);
  const plan = planAdaptiveSong({ store, nowMs: 120_000, mode: "boxing", input: "camera", collection: s.collection });
  assert.equal(live(plan).start.difficultyId, "Expert");
  const runner = run(s, plan);
  s.content.getSnapshot = () => ({ selectedVariant: { mode: "boxing" }, resolvedEvents: s.events });
  await s.playTo(runner, 90_000);
  assert.ok(s.swaps.some((w) => w.from === "Expert" && w.to === "Hard"), `steps down: ${JSON.stringify(s.swaps)} log ${runner.snapshot().log.join(" | ")}`);
  const result = counted(recordAdaptiveSong(store, live(plan), runner.finish("completed"), 200_000, "completed"));
  assert.ok(result.rating.after < result.rating.before, `rating ${result.rating.before} -> ${result.rating.after}`);
});

test("a song stopped in its first minute does not change the rating", async () => {
  const storage = memoryStorage(), store = createGuestAthleteRatingStore(storage);
  const s = song(() => true);
  const plan = planAdaptiveSong({ store, nowMs: 0, mode: "flow", input: "camera", collection: s.collection });
  const runner = run(s, plan);
  await s.playTo(runner, 20_000);
  const result = recordAdaptiveSong(store, live(plan), runner.finish("stopped"), 21_000, "stopped");
  assert.equal(result.counted, false);
  assert.equal(JSON.parse(storage.getItem(guestAthleteRatingStorageKey) ?? "{}").ratings?.["flow-webcam"], undefined);
});

test("malformed guest storage starts fresh", () => {
  const storage = memoryStorage(); storage.setItem(guestAthleteRatingStorageKey, "{not json");
  assert.deepEqual(createGuestAthleteRatingStore(storage).load().ratings, {});
});

test("song_play event: accuracy as a percent, sections 0-1, punches for Boxing only, region from the host", () => {
  const result = /** @type {ReturnType<typeof recordAdaptiveSong>} */ (Object.freeze({ counted: true, reason: "completed", ratingKey: "boxing-vr", songSeconds: 181.4, accuracy: 97.234, avgStars: 4.567, rating: { before: 4.1, after: 4.3, sigmaAfter: 0.4 }, ratingKeyScore: { before: 52, after: 56 }, athleteScore: { before: 52, after: 56, blendedR: 4.3 } }));
  const judgements = [{ eventId: "a", result: "hit" }, { eventId: "b", result: "hit" }, { eventId: "c", result: "miss" }, { eventId: "g", result: "hit" }, { eventId: "k", result: "hit" }, { eventId: "a2", result: "hit", shadow: true }];
  const eventTypes = new Map([["a", "straight_left"], ["b", "hook_right"], ["c", "uppercut_left"], ["g", "guard"], ["k", "knee_left"], ["a2", "straight_left"]]);
  const boxing = songPlayEvent({ result, sections: [{ stars: 4, notes: 20, s: 0.95123 }], song: "beatsaver:1dcf4", completed: true, mode: "boxing", input: "xr", score: { points: 12345, combo: 40 }, judgements, eventTypes, region: "US" });
  assert.ok(boxing);
  assert.equal(boxing.accuracy, 97.2, "accuracy is a percent");
  assert.equal(boxing.score.accuracy, 97.2);
  assert.equal(boxing.sections[0].s, 0.951, "section s stays 0..1");
  assert.equal(boxing.punches, 2, "hit straights/hooks/uppercuts only; guards, knees, misses and shadow judgements do not count");
  assert.equal(boxing.region, "US");
  assert.equal(boxing.input, "vr"); assert.equal(boxing.mode, "boxing"); assert.equal(boxing.ratingKey, "boxing-vr"); assert.equal(boxing.durationSec, 181);
  const flow = songPlayEvent({ result: { ...result, ratingKey: "flow-webcam" }, sections: [], song: null, completed: false, mode: "flow", input: "camera", score: { points: 1, combo: 1 }, judgements, eventTypes, region: "nope" });
  assert.ok(flow);
  assert.equal("punches" in flow, false, "Flow omits punches");
  assert.equal("region" in flow, false, "an invalid region is omitted");
  assert.equal("song" in flow, false);
  assert.equal(flow.input, "webcam");
  assert.equal(songPlayEvent({ result: /** @type {ReturnType<typeof recordAdaptiveSong>} */ (/** @type {unknown} */ ({ counted: false })), sections: [], song: null, completed: false, mode: "flow", input: "camera", score: { points: 0, combo: 0 }, judgements: [], eventTypes: new Map() }), null);
});

// 0.1.1 (m5ix.25): a VR Boxing run plays the VR chart (boxing_collider_vr_v1, 200 ms floor), so its
// difficulty switches may cut where the old and new charts are 200 ms apart; the webcam chart needs 250 ms.
test("VR Boxing seams use the VR chart's 200 ms floor; webcam Boxing seams keep 250 ms", async () => {
  // Old chart: a left punch 0.6 beat after every beat; new chart: a right punch on every beat. On a whole
  // beat T the last old punch is 0.4 beat (200 ms) before the first new one: VR may cut there, webcam slides half a beat.
  const punches = (d, offset, hand) => Object.freeze(Array.from({ length: 380 }, (_, i) => 4 + i + offset).map((b) => Object.freeze({ eventId: `${d}-${b}`, centerTimestampMs: b * BEAT, type: `straight_${hand}`, authoredBeat: { type: `straight_${hand}` } })));
  const firstSwap = async (rulesetId) => {
    const s = song(() => true);
    for (const [d] of DIFFS) s.charts.set(String(d), d === "Easy" ? punches("Easy", 0.6, "left") : punches(String(d), 0, "right"));
    const plan = planAdaptiveSong({ store: createGuestAthleteRatingStore(memoryStorage()), nowMs: 5_000, mode: "boxing", input: rulesetId === "boxing_collider_vr_v1" ? "xr" : "camera", collection: s.collection });
    assert.equal(live(plan).start.difficultyId, "Easy");
    const runner = run(s, plan);
    s.content.getSnapshot = () => ({ selectedVariant: { mode: "boxing", rulesetId }, resolvedEvents: s.events });
    await s.playTo(runner, 120_000);
    return s.swaps[0] ?? null;
  };
  const vr = await firstSwap("boxing_collider_vr_v1"), webcam = await firstSwap("boxing_collider_v1");
  assert.ok(vr && webcam && vr.to === webcam.to, `both runs step up the same way: ${JSON.stringify({ vr, webcam })}`);
  assert.equal(webcam.switchAtMs - vr.switchAtMs, BEAT / 2, `VR cuts on the beat (200 ms after the last old punch); webcam slides half a beat: ${JSON.stringify({ vr, webcam })}`);
});
