// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createStations, loadFailReason, stationChoice } from "../src/integration/stations.js";
import { radioSongPlay } from "../src/live-entry.js";
import { radioCoverStyle, radioCoverVariants } from "../src/integration/radio-covers.js";
import { STATION_IDS, stationPreviewModel } from "@aerobeat/web-ui/screens";
import { effectiveAthleteDifficulty } from "../src/athlete-adaptive.js";

// The sample stations read the wall clock, and their day has no next song in its last minutes
// (before 05:00 UTC). Run this file at midday UTC so it passes at any hour.
const wallStart = Date.now(), realNow = Date.now.bind(Date);
Date.now = () => Date.UTC(2026, 11, 22, 17) + (realNow() - wallStart);
const offline = async () => { throw new Error("not deployed"); };
const api = { serverTime: offline, listStations: offline, stationSchedule: offline };
const noPause = async () => {};
/** The sample stations, behind their test switch. */
const sample = (options = {}) => createStations({ api, fixtureEnabled: true, pause: noPause, ...options });

test("without the station routes the fixture supplies sixteen stations, now playing and the next three", async (t) => {
  const stations = sample();
  t.after(() => stations.close());
  assert.deepEqual(stations.list(), []);
  await stations.load();
  assert.equal(stations.fixture, true);
  assert.deepEqual(stations.list().map((s) => s.id), [...STATION_IDS]);
  assert.deepEqual(stations.list("neon").map((s) => s.id), ["neon-drive"]);
  const station = await stations.open("warm-up-wave");
  assert.equal(station.next.length, 3);
  assert.equal(station.cover, null);
  assert.equal(stations.station("warm-up-wave"), station, "unchanged facts keep the same record");
});

test("tune in queues the current slot's song at the station position", async () => {
  const stations = sample();
  const playlist = await stations.tuneIn("chill-flow");
  assert.equal(playlist.station.id, "chill-flow");
  assert.equal(playlist.maps.length, 1);
  const position = playlist.station.positionMs();
  assert.ok(position >= 0 && position < playlist.maps[0].seconds * 1000);
  stations.useLibrarySong({ collectionId: "c", packageId: "p" });
  const [map] = (await stations.tuneIn("chill-flow")).maps;
  assert.deepEqual(map.library, { collectionId: "c", packageId: "p" });
  assert.equal(map.seconds, playlist.maps[0].seconds, "Results shows the slot's length");
});

const DAY = Date.UTC(2026, 11, 22, 5);
const slot = (i, startSec, endSec) => ({ i, startSec, endSec, provider: "beatsaver", mapId: `m${i}`, versionHash: "h",
  title: `Song ${i}`, artist: "A", cover: "", source: "pool" });
/** A served station whose server time the test moves. */
function served() {
  const time = { ms: DAY + 50_000 };
  const stations = createStations({ pause: noPause, api: {
    serverTime: async () => time.ms,
    listStations: async () => ({ date: "2026-12-22", dayStartMs: DAY, stations: [{ id: "chill-flow", name: "Chill Flow" }] }),
    stationSchedule: async () => ({ stationId: "chill-flow", date: "2026-12-22", dayStartMs: DAY,
      slots: [slot(0, 0, 180), slot(1, 190, 390), slot(2, 400, 600)],
      tomorrow: { date: "2026-12-23", dayStartMs: DAY + 86_400_000, slots: [slot(0, 0, 100)] } }),
  } });
  return { stations, time };
}

test("a queue names its slot and station day, and a finished song advances to the next slot", async () => {
  const { stations, time } = served();
  const first = await stations.tuneIn("chill-flow");
  assert.deepEqual([first.station.slot, first.station.date, first.station.song], [0, "2026-12-22", "beatsaver:m0"]);
  assert.ok(first.station.untilStartMs() < 0, "mid-song: live join");

  // The clock only moves with resampling, so read the next slot from the song's end gap.
  time.ms = DAY + 182_000;
  await stations.refresh("chill-flow");
  const second = stations.next(first.station);
  assert.equal(second.station.slot, 1);
  assert.equal(second.maps[0].mapId, "m1");
  assert.ok(Math.abs(second.station.untilStartMs() - 8_000) < 500);

  time.ms = DAY + 230_000;
  await stations.refresh("chill-flow");
  assert.equal(stations.next(first.station).station.slot, 1, "late: still the slot playing now");
  assert.ok(Math.abs(stations.next(first.station).station.positionMs() - 40_000) < 500);
  time.ms = DAY + 385_000;
  await stations.refresh("chill-flow");
  assert.equal(stations.next(first.station).station.slot, 2, "almost over: skipped");

  time.ms = DAY + 600_000;
  await stations.refresh("chill-flow");
  assert.equal(stations.next({ id: "chill-flow", startMs: DAY + 400_000 }), null, "final gap");
  time.ms = DAY + 86_400_000 - 5_000;
  await stations.refresh("chill-flow");
  const tomorrow = stations.next({ id: "chill-flow", startMs: DAY + 400_000 });
  assert.deepEqual([tomorrow.station.slot, tomorrow.station.date], [0, "2026-12-23"]);
});

test("the next slot can be looked up for prefetch while the current song still has minutes to play", async () => {
  const { stations } = served();
  const { station } = await stations.tuneIn("chill-flow");
  assert.equal(stations.next(station), null, "140 s away: too far to advance to");
  const ahead = stations.next(station, { ahead: true });
  assert.deepEqual([ahead.station.slot, ahead.maps[0].mapId], [1, "m1"]);
});

/** The host's actual prefetch and song-end functions over one station run of slot 0. */
async function hostRun() {
  const { stations, time } = served();
  const playlist = await stations.tuneIn("chill-flow");
  const app = readFileSync(new URL("../src/integration/app.js", import.meta.url), "utf8");
  const between = (start, end) => app.slice(app.indexOf(start), app.indexOf(end));
  const run = { purpose: "play", playlist, map: playlist.maps[0], queue: [...playlist.maps], position: 0, songs: [] };
  const prefetched = [], played = [];
  const context = { state: { mode: "game", run, lastResult: null }, game: { setAthleteApi() {} }, menu: {}, content: {},
    getStations: () => stations, songBoard: () => null, songBoards: { reset() {} }, dispatchEvent() {}, CustomEvent: class {},
    nextSong: { start: (_run, map) => { prefetched.push(map); return Promise.resolve({}); }, ready: () => false },
    playSong: async (at) => { played.push(at.map); }, backToMenu: () => assert.fail("left the station") };
  const host = vm.runInNewContext(between("function prepareNextSong(", "async function playSong(run)") +
    between("function nextStationSong(", "// Flat and VR: hosted teardown") + "\n({ prepareNextSong, songEnded })", context);
  return { stations, time, run, host, prefetched, played };
}

test("a station prefetches the next slot while the current song plays, and advances to that same song", async () => {
  const { stations, time, run, host, prefetched, played } = await hostRun();
  host.prepareNextSong(run);
  assert.deepEqual(prefetched.map((map) => map.mapId), ["m1"]);
  assert.equal(run.queue.length, 1, "not queued: nothing to skip ahead to");
  time.ms = DAY + 182_000;
  await stations.refresh("chill-flow");
  host.songEnded(run, "completed", { timelinePositionMs: 180_000, score: 10 });
  assert.equal(played[0], prefetched[0], "the prepared song is keyed by this object");
  assert.equal(run.playlist.station.slot, 1);
});

test("a song whose slot ended before it could start is skipped without a result", async () => {
  const { stations, time, run, host, played } = await hostRun();
  time.ms = DAY + 182_000;
  await stations.refresh("chill-flow");
  host.songEnded(run, "completed", { joinedAtMs: 180_000, timelinePositionMs: 180_000, score: 0 });
  assert.deepEqual([run.songs.length, run.queue.length, run.position, run.map.mapId], [0, 1, 0, "m1"]);
  assert.deepEqual(played, [run.map]);
});

test("a radio song_play carries its slot and join, and is never ranked", () => {
  const radio = { stationId: "chill-flow", slot: 4, stationDate: "2026-12-22", song: "beatsaver:m4" };
  const event = { kind: "song_play", completed: true, durationSec: 90, playlist: "p", completionId: "c", leaderboard: { id: "x" } };
  assert.deepEqual(radioSongPlay(event, radio, null), { kind: "song_play", completed: true, durationSec: 90, ...radio,
    context: "radio", partial: false, joinedAtSec: 0 });
  const joined = radioSongPlay(event, radio, 61_200);
  assert.deepEqual([joined.partial, joined.joinedAtSec, joined.completed], [true, 61, false]);
});

test("a song that does not load is reported once per slot with no playing time", async () => {
  const { stations } = served();
  const { station } = await stations.tuneIn("chill-flow");
  const posts = [];
  const post = async (event) => { posts.push(event); };
  await stations.reportLoadFailure(station, "refused", post);
  assert.equal(stations.reportLoadFailure(station, "fetch", post), null);
  assert.deepEqual(posts, [{ kind: "song_play", context: "radio", stationId: "chill-flow", stationDate: "2026-12-22",
    slot: 0, song: "beatsaver:m0", durationSec: 0, partial: true, completed: false, loadFailed: true, failReason: "refused" }]);
});

test("load failures are classed as refused, fetch, decode or version", () => {
  const error = (message, status) => Object.assign(new Error(message), status === undefined ? {} : { status });
  assert.equal(loadFailReason(error("taken down", 410)), "refused");
  assert.equal(loadFailReason(error("HTTP 503", 503)), "fetch");
  assert.equal(loadFailReason(new TypeError("Failed to fetch"), "download"), "fetch");
  assert.equal(loadFailReason(error("BeatSaver source archive SHA256 mismatch"), "download"), "decode");
  assert.equal(loadFailReason(error("EncodingError"), "import"), "decode");
  assert.equal(loadFailReason(error("BeatSaver source Published version mismatch"), "download"), "version");
});

test("station covers are bundled files keyed by station id, and a newly loaded cover renews the record", async (t) => {
  assert.equal(radioCoverStyle(""), "aero");
  assert.equal(radioCoverStyle("?radioCoverStyle=poster"), "poster");
  assert.equal(radioCoverStyle("?radioCoverStyle=../x"), "aero");
  assert.equal(radioCoverVariants("../x", "aero", "http://127.0.0.1/g/integration.html"), null);
  assert.deepEqual(radioCoverVariants("neon-drive", "badge", "http://127.0.0.1/g/integration.html"), {
    png: "http://127.0.0.1/g/assets/radio-covers/badge/neon-drive/256.png",
    ktx256: "http://127.0.0.1/g/assets/radio-covers/badge/neon-drive/256.ktx2",
    ktx512: "http://127.0.0.1/g/assets/radio-covers/badge/neon-drive/512.ktx2" });

  let handle = null;
  const stations = sample({ coverFor: () => handle });
  t.after(() => stations.close());
  const before = await stations.open("neon-drive");
  assert.equal(before.cover, null);
  handle = { coverTexture: {} };
  const loaded = stations.station("neon-drive");
  assert.equal(loaded.cover, handle);
  assert.equal(stations.station("neon-drive"), loaded);
});

const settle = () => new Promise((resolve) => setImmediate(resolve));
/** A served station whose stats reads are counted and answered by `answer`. */
function withStats(answer, statsOwner) {
  const reads = [], changes = { count: 0 };
  const stations = createStations({ pause: noPause, statsOwner, onChange: () => { changes.count += 1; }, api: {
    serverTime: async () => DAY + 50_000,
    listStations: async () => ({ date: "2026-12-22", dayStartMs: DAY, stations: [{ id: "chill-flow", name: "Chill Flow" }] }),
    stationSchedule: async () => ({ stationId: "chill-flow", date: "2026-12-22", dayStartMs: DAY, slots: [slot(0, 0, 180)] }),
    stationStats: async (id) => { reads.push(id); return answer(); },
  } });
  return { stations, reads, changes };
}
const body = { points: 10, weeklyPoints: 10, accuracy: null, grade: null, feverKept: null,
  leaderboards: { friends: { weekly: [], allTime: [] }, global: { weekly: [], allTime: [] } } };

test("station stats are read once per open and put on the Preview's station", async (t) => {
  const { stations, reads, changes } = withStats(async () => body, () => "athlete");
  t.after(() => stations.close());
  await stations.open("chill-flow");
  await settle();
  assert.equal(changes.count, 1, "the Preview is told the stats arrived");
  const station = stations.station("chill-flow");
  assert.equal(station.stats, body);
  assert.equal(stations.station("chill-flow"), station);
  assert.deepEqual(reads, ["chill-flow"], "redraws do not read again");
  stations.close();
  await stations.open("chill-flow");
  await settle();
  assert.deepEqual(reads, ["chill-flow", "chill-flow"]);
});

test("a failed or refused stats read, the free tier and another account show no stats", async (t) => {
  for (const answer of [async () => { throw new Error("403"); }, async () => ({ code: "not_found" })]) {
    const { stations } = withStats(answer, () => "athlete");
    t.after(() => stations.close());
    await stations.open("chill-flow");
    await settle();
    assert.equal("stats" in stations.station("chill-flow"), false);
  }
  const free = withStats(async () => body, () => null);
  t.after(() => free.stations.close());
  await free.stations.open("chill-flow");
  assert.deepEqual(free.reads, []);
  assert.equal("stats" in free.stations.station("chill-flow"), false);

  let owner = "athlete";
  const switched = withStats(async () => body, () => owner);
  t.after(() => switched.stations.close());
  await switched.stations.open("chill-flow");
  await settle();
  owner = null;
  assert.equal("stats" in switched.stations.station("chill-flow"), false);
});

test("without the station routes the fixture supplies the three stats cases", async (t) => {
  const stations = sample();
  t.after(() => stations.close());
  const stats = async (id) => { await stations.open(id); return stations.station(id).stats; };
  assert.equal((await stats("warm-up-wave")).feverKept, true);
  const chill = await stats("chill-flow");
  assert.deepEqual([chill.accuracy, chill.grade], [null, null]);
  const neon = await stats("neon-drive");
  assert.deepEqual(neon.leaderboards.friends, { weekly: [], allTime: [] });
  assert.equal(await stats("bass-drop"), undefined);
});

test("station difficulty is Auto or any AeroBeat level, never a BeatSaver chart", async (t) => {
  for (const level of ["auto", 1, 2, 3, 4, 5]) {
    assert.equal(stationChoice(level, "aerobeat"), true);
    assert.equal(stationChoice(level, "beatsaver"), false);
    assert.equal(effectiveAthleteDifficulty(level).mode, level === "auto" ? "automatic" : "fixed");
  }
  assert.equal(stationChoice(6, "aerobeat"), false);
  const stations = sample();
  t.after(() => stations.close());
  const station = await stations.open("warm-up-wave");
  const model = stationPreviewModel(station, { proRequired: false, settings: { difficulty: 5, beatsaverDifficulties: [] },
    modes: [], mode: "flow", modifiers: [], theme: null });
  assert.equal(model.station.stats, station.stats);
  assert.deepEqual([model.settings.difficulty, model.settings.charts, model.settings.chartsLocked, model.settings.beatsaverAvailable],
    [5, "aerobeat", true, false]);
});


test("without the test switch a failed or empty read shows no stations and the next open retries", async (t) => {
  let answer = offline, lists = 0, schedules = 0;
  const stations = createStations({ pause: noPause, api: {
    serverTime: async () => DAY + 50_000,
    listStations: async () => { lists += 1; return answer(); },
    stationSchedule: async () => { schedules += 1; return { dayStartMs: DAY, slots: [slot(0, 0, 180)] }; },
  } });
  t.after(() => stations.close());
  for (const empty of [offline, async () => ({ dayStartMs: DAY, stations: [] })]) {
    answer = empty;
    await stations.load();
    assert.deepEqual([stations.fixture, stations.list().length, stations.station("chill-flow")], [false, 0, null]);
    assert.equal(await stations.open("chill-flow"), null);
    assert.equal(await stations.tuneIn("chill-flow"), null);
  }
  assert.equal(schedules, 0);
  const failed = lists;
  answer = async () => ({ dayStartMs: DAY, stations: [{ id: "chill-flow", name: "Chill Flow" }] });
  assert.equal((await stations.open("chill-flow")).id, "chill-flow");
  assert.equal(lists, failed + 1);
});

test("a served station with no slots is off air and cannot be tuned in", async (t) => {
  const stations = createStations({ pause: noPause, api: {
    serverTime: async () => DAY + 50_000,
    listStations: async () => ({ dayStartMs: DAY, stations: [{ id: "chill-flow", name: "Chill Flow", offAir: true, currentSlot: null }] }),
    stationSchedule: async () => ({ dayStartMs: DAY, slots: [] }),
  } });
  t.after(() => stations.close());
  const station = await stations.open("chill-flow");
  assert.deepEqual([station.offAir, station.now, station.next.length], [true, null, 0]);
  assert.equal(await stations.tuneIn("chill-flow"), null);
});

test("opening staggers the clock reads, and Tune in reads once without waiting", async () => {
  const log = [];
  const stations = createStations({ pause: async (ms) => { log.push(ms); }, api: {
    serverTime: async () => { log.push("time"); return DAY + 50_000; },
    listStations: async () => ({ dayStartMs: DAY, stations: [{ id: "chill-flow", name: "Chill Flow" }] }),
    stationSchedule: async () => ({ dayStartMs: DAY, slots: [slot(0, 0, 180)] }),
  } });
  await stations.load();
  assert.deepEqual(log.map((entry) => typeof entry === "number" ? "pause" : entry), Array(5).fill(["pause", "time"]).flat());
  const [start, ...gaps] = log.filter((entry) => typeof entry === "number");
  assert.ok(start >= 0 && start <= 1500);
  assert.ok(gaps.every((gap) => gap >= 150 && gap <= 250));
  log.length = 0;
  await stations.tuneIn("chill-flow");
  assert.deepEqual(log, ["time"]);
});

test("tune in with under 20 s of the song left queues the next song", async () => {
  const { stations, time } = served();
  time.ms = DAY + 161_000;
  assert.equal((await stations.tuneIn("chill-flow")).station.slot, 1);
});

test("each listed slot names its song, and a BeatSaver slot plays its published preview like a playlist song", async (t) => {
  const { songAudioPreviewState } = await import("../src/integration/preview-screen-model.js");
  const hash = "a".repeat(40);
  const stations = createStations({ pause: noPause, api: {
    serverTime: async () => DAY + 50_000,
    listStations: async () => ({ date: "2026-12-22", dayStartMs: DAY, stations: [{ id: "chill-flow", name: "Chill Flow" }] }),
    stationSchedule: async () => ({ stationId: "chill-flow", date: "2026-12-22", dayStartMs: DAY, tomorrow: null,
      slots: [{ ...slot(0, 0, 180), versionHash: hash }, slot(1, 190, 390), { ...slot(2, 400, 600), provider: "upload" }] }),
  } });
  t.after(() => stations.close());
  const station = await stations.open("chill-flow");
  const [now, ...next] = [station.now, ...station.next];
  assert.deepEqual(now.song, { provider: "beatsaver", mapId: "m0", versionHash: hash, previewUrl: `https://cfcdn.beatsaver.com/${hash}.mp3` });
  assert.deepEqual(next.map((s) => s.song), [{ provider: "beatsaver", mapId: "m1" }, { provider: "upload", mapId: "m2" }]);
  const view = { paid: true, loading: false, songAudioPreview: { songId: "row0", playing: true, pending: false } };
  assert.deepEqual(songAudioPreviewState({ ...now.song, id: "row0" }, view), { playing: true, enabled: true });
  assert.deepEqual(songAudioPreviewState({ ...next[0].song, id: "row1" }, view),
    { playing: false, enabled: false, reason: "Audio preview is unavailable right now." }, "a BeatSaver song without a known version shows the unavailable button");
  assert.equal(songAudioPreviewState({ ...next[1].song, id: "row2" }, { ...view, paid: false }), null);
});
