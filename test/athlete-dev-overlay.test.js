// @ts-check
// Athlete score dev mode overlay text (Bead aerobeat-web-assembly-3r8t.6).
import test from "node:test";
import assert from "node:assert/strict";
import { athleteDevLog, athleteDevOverlayLines, devModeFromUrl } from "../src/athlete-dev-overlay.js";

test("?dev=1 only counts on a dev build or a local host", () => {
  assert.equal(devModeFromUrl({ search: "?dev=1", hostname: "www.aerobeat-workouts.com" }, false), false);
  assert.equal(devModeFromUrl({ search: "?dev=1", hostname: "www.aerobeat-workouts.com" }, true), true);
  assert.equal(devModeFromUrl({ search: "?dev=1", hostname: "localhost" }, false), true);
  assert.equal(devModeFromUrl({ search: "?dev=1", hostname: "127.0.0.1" }, false), true);
  assert.equal(devModeFromUrl({ search: "?dev=0", hostname: "localhost" }, true), false);
  assert.equal(devModeFromUrl({ search: "", hostname: "localhost" }, true), false);
  assert.equal(devModeFromUrl(null, true), false);
});

const song = {
  ratingKey: "flow-vr", servedDifficulty: "Normal", servedLevel: 3, controllerLevel: 3,
  rating: { R: 2.4567, sigma: 1.21, sections: 3 }, nextSwitch: null, nextCheck: { bar: 40, atMs: 61234 }, disabled: null,
  controllerDecisions: ["start at 2 (warm-up, one below target), rating 2.00", "bar 16: up to 3, last two sections 95%, 93%", "bar 20: hold at 3"],
  log: ["start on Easy (level 2); siblings Easy, Normal", "bar 16: up to 3, last two sections 95%, 93%", "bar 16: switched Easy -> Normal at beat 72 (31.20 s, slide 0 beats)"]
};
const debug = { ratings: { "flow-vr": { R: 2, sigma: 1.5, sections: 0 }, "boxing-webcam": { R: 5.4, sigma: 0.3, sections: 80 } }, blended: { blendedR: 3.2, score0to100: 34 }, note: null, song };

test("the overlay shows the four ratings as R x 100 and sigma, the blend, the level, the next switch point and the log", () => {
  const lines = athleteDevOverlayLines(debug);
  const text = lines.join("\n");
  for (const key of ["flow-webcam", "flow-vr", "boxing-webcam", "boxing-vr"]) assert.ok(lines.some((line) => line.startsWith(key)), key);
  assert.match(text, /flow-vr\* +R 246 {2}σ 1\.21 {2}n 3 live/u, "the song's live rating replaces the stored one");
  assert.match(text, /boxing-webcam +R 540 {2}σ 0\.30/u);
  assert.match(text, /flow-webcam +R {3}- {2}\(no play\)/u);
  assert.match(text, /blend R 3\.20 \(320\) {2}score 34\/100/u);
  assert.match(text, /now Normal \(level 3\)/u);
  assert.match(text, /no switch planned; next check bar 40 \(61\.2 s\)/u);
  assert.match(text, /bar 16: switched Easy -> Normal/u);
  assert.ok(lines.length <= 18 && lines.every((line) => line.length <= 72), "fits the VR panel");
});

test("a planned switch shows its switch point", () => {
  assert.match(athleteDevOverlayLines({ ...debug, song: { ...song, nextSwitch: { to: "Hard", switchAtMs: 70500 } } }).join("\n"), /next switch: to Hard at 70\.50 s/u);
  assert.match(athleteDevOverlayLines({ ...debug, song: { ...song, controllerLevel: 4 } }).join("\n"), /next switch: to Hard at bar 40/u);
});

test("the log keeps the last 8 decisions and switches in bar order, switches after their decision", () => {
  const decisions = Array.from({ length: 12 }, (_, i) => `bar ${4 * (i + 1)}: hold at 2`);
  const log = athleteDevLog({ controllerDecisions: decisions, log: ["bar 44: switched Easy -> Normal at beat 180 (70.00 s, slide 0 beats)"] });
  assert.equal(log.length, 8);
  assert.equal(log.at(-1), "bar 48: hold at 2");
  assert.equal(log.at(-2), "bar 44: switched Easy -> Normal at beat 180 (70.00 s, slide 0 beats)");
  assert.equal(log.at(-3), "bar 44: hold at 2");
});

test("without an adaptive song the overlay says why", () => {
  const lines = athleteDevOverlayLines({ ...debug, song: null, note: "adaptive difficulty off: song has one chart" });
  assert.equal(lines.at(-1), "adaptive difficulty off: song has one chart");
});
