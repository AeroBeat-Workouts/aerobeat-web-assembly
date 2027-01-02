// @ts-check
// Local, silent Radio Stations run (aerobeat-web-assembly-4cfzk.6.5). Everything is a fixture: the API is
// answered here, every other non-local request is aborted, the sign-in token is a dummy string and the
// song is a generated silent ZIP imported on the page. VR setup and play use the IWER headset emulator.
//
// Run (needs a built dist-integration, ffmpeg and Playwright's Chromium):
//   npx vite build --config vite.integration.config.js
//   node scripts/e2e-radio-local.mjs [--dist <dir>] [--port 5173] [--gpu] [--headed] [--chromium <path>]
//   node scripts/e2e-radio-local.mjs --only quit      short run of the quit check below (same options)
//   node scripts/e2e-radio-local.mjs --only regular   library song outside Radio: pause, resume, 3-2-1, then the warm-up checks
//   node scripts/e2e-radio-local.mjs --only onehand --hand left|right [--flat --y4m <file>]
//       native station Preview choice -> existing ordinary library run, silent authored Flow notes;
//       without --flat, genuine stereo IWER (1440x720 viewport/layer, two views). Run each hand/input separately.
//       Writes onehand.json and actual flat/stereo PNGs. Not Boxing/turn-final/physical-device/comfort proof.
//   node scripts/e2e-radio-local.mjs --only calibration --hand left|right [--flat --y4m <file>] [--url <Game URL>]
//       native input chooser, bottom-nav cycle, remembered choice/reload, selected-only fresh capture;
//       writes calibration.json and prompt/completion PNGs. Physical input fixtures, not device/comfort proof.
//   node scripts/e2e-radio-local.mjs --only songpreview [--phone]   station and playlist row song Preview buttons;
//       set up with Mouse input, or Touch on the 390x844 --phone page (no camera, no XR, --flat ignored)
//   node scripts/e2e-radio-local.mjs --only longpause [--pause-sec 200]   pause slot 0 while the station moves on several
//       slots, then Resume: Up Next joins the slot playing now and it plays (yaseo)
//       Add --flat --stall-resume to hold Web Audio on rejoin until a native Retry click (uk9cq).
//   node scripts/e2e-radio-local.mjs --only lockstep [--vr]   Radio Pause has no Next song, and an Up Next load error has
//       Retry and Exit but no Skip song (j5wxz); Retry joins the slot playing now (yaseo). Screenshots of both screens.
//   node scripts/e2e-radio-local.mjs --self-check     schedule and assertion math only; no browser
//   node scripts/e2e-radio-local.mjs --flat [--only regular] [--y4m <file>]   the same run on the flat page, no XR
//
// --flat plays with the webcam path. Chromium's fake camera plays a held T-pose video (default
// ~/aerobeat-latest/held-tpose.y4m) and the app's own MediaPipe model from the dist reads it. Real input:
// camera capture, inference, body calibration, the T-pose pause and mouse clicks. Simulated: a held video
// cannot move, so after setup the nose, elbow and wrist positions in the MediaPipe worker's results are
// replaced (hits, bombs and walls); body grid, equipment and judging then run as in real play.
//
// Slots (44 s audio in 45 s slots, 10 s apart):
//   0  joined mid-song, ends on its own  -> partial post, joinedAtSec > 0
//      The join starts in warm-up: notes, a wall (head held in it) and a bomb (hand held on it) pass with
//      no miss, contact, muffle or vignette; then one note is hit, and later notes miss as usual.
//   1  whole, ends on its own            -> completed post
//   2  whole, ends on its own            -> completed post
//   3  quit during the song              -> partial, not completed
//   11 a new run on the last slot, ends by itself -> completed post; Recent checked before and after a reload
// --only quit uses 90 s songs: tune in before slot 0, play at least 60 s of the whole song, pause with the
// stick click and Quit -> one post, partial and not completed; Recent checked before and after a reload.
// Every run also records long frames with scripts/frame-probe.js and writes frames.json beside result.json:
// per between-song gap the 5 longest frames with phase and overlapping long tasks. Informational only; the one
// check is that XR frames were recorded. Software rendering is slow throughout, so compare within a run.
// Exit code 0 only when every check passes.
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (/** @type {string} */ name) => {
  const i = args.findIndex(a => a === `--${name}` || a.startsWith(`--${name}=`));
  if (i < 0) return undefined;
  if (args[i].includes('=')) return args[i].slice(args[i].indexOf('=') + 1);
  return args[i + 1] !== undefined && !args[i + 1].startsWith('--') ? args[i + 1] : true;
};

// ---------- fixture schedule and expectations (pure) ----------
const API = 'https://api.aerobeat-workouts.com';
const STATION = 'warm-up-wave', STATION_NAME = 'Warm-Up Wave';
const only = flag('only');
const ONEHAND = only === 'onehand';
const CALIBRATION = only === 'calibration';
const HAND = flag('hand');
if ((ONEHAND || CALIBRATION) && !['left', 'right'].includes(String(HAND))) { console.log(`FAIL setup :: --only ${only} requires --hand left|right`); process.exit(1); }
// Deliberately sparse authored notes: both source hands, every column, all eight directions.
// First four Any notes are a wrong-hand negative control; later Any notes give each column a hit control.
const ONEHAND_NOTES = Array.from({ length: 20 }, (_, i) => ({ _time: 12 + i * 4, _lineIndex: i % 4,
  _lineLayer: 1, _type: Math.floor(i / 4) % 2, _cutDirection: i >= 4 && i < 12 ? i - 4 : 8 }));
const FLOW_DIRECTIONS = ['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right'];
// --only regular: play the local song outside Radio, pause, resume, and run the same warm-up check after the 3-2-1.
if (only !== undefined && !['quit', 'regular', 'songpreview', 'longpause', 'lockstep', 'onehand', 'calibration'].includes(String(only))) { console.log(`FAIL setup :: unknown --only ${only}; "quit", "regular", "songpreview", "longpause", "lockstep", "onehand" and "calibration" are supported`); process.exit(1); }
/** --only longpause: pause in slot 0 for this long (wall time, default 200 s) while the station moves on. */
const LONG_PAUSE_SEC = Number(flag('pause-sec') ?? 200);
const SONGPREVIEW = only === 'songpreview';
const PHONE = Boolean(flag('phone'));
/** --only songpreview --vr: the same check in the emulated headset (IWER). */
const SP_VR = SONGPREVIEW && Boolean(flag('vr')) && !PHONE;
if (PHONE && !SONGPREVIEW) { console.log('FAIL setup :: --phone is only for --only songpreview'); process.exit(1); }
/** A fixture BeatSaver version hash (40 hex). */
const fixtureHash = n => n.toString(16).padStart(40, 'a');
const BS_HASH = fixtureHash(255), BS_ID = 'e2ebs';
const ROW_PREVIEW = 'preview-song-row-preview-';
/** The self-check always uses the full run's song length. */
const QUIT_ONLY = only === 'quit' && !flag('self-check');
/** --only longpause uses the same 90 s songs, so slot 0 is still playing when it pauses. */
const LONG_SONGS = QUIT_ONLY || (['longpause', 'lockstep'].includes(String(only)) && !flag('self-check'));
const FLAT = Boolean(flag('flat')) && !SONGPREVIEW;
const STALL_RESUME = Boolean(flag('stall-resume'));
if (STALL_RESUME && (!FLAT || only !== 'longpause')) { console.log('FAIL setup :: --stall-resume requires --flat --only longpause'); process.exit(1); }
const INPUT = FLAT ? 'webcam' : 'vr';
/** Marks every flat step that depends on the replaced landmarks. */
const SIM = FLAT ? ' [pose simulated through the MediaPipe worker results]' : '';
const MEDIAPIPE_TELEMETRY_HOST = 'odml.pa.googleapis.com';
/** --only quit: one song long enough to quit after QUIT_ONLY_PLAYED_SEC. */
const QUIT_ONLY_AUDIO_SEC = 90, QUIT_ONLY_PLAYED_SEC = 60;
const AUDIO_SEC = LONG_SONGS ? QUIT_ONLY_AUDIO_SEC : 44, SLOT_SEC = AUDIO_SEC + 1, GAP_SEC = 10, PITCH_SEC = SLOT_SEC + GAP_SEC, FIRST_SLOT_SEC = 3600;
/** Station position in slot 0 when Tune in is pressed. */
const JOIN_AT_SEC = 10;
/** A whole song's audio may be this far from the station clock (software rendering). */
export const START_TOLERANCE_MS = Number(process.env.RADIO_E2E_TOLERANCE_MS ?? 500);
/** How long one countdown digit may be on screen. */
const COUNT_DIGIT_MIN_MS = 500, COUNT_DIGIT_MAX_MS = 1200;
const WHOLE_SLOTS = [1, 2], QUIT_SLOT = 3, QUIT_AFTER_SEC = 12;
/** Warm-up check (128 BPM): a wall in column 0, a bomb, then the athlete's first hit. */
const BEAT_MS = 60000 / 128, WALL_BEAT = 48, WALL_BEATS = 8, BOMB_BEAT = 60, HIT_FROM_BEAT = 63;
// Positive control: a second wall and bomb after the first hit and its 500 ms grace must register.
const SOLID_WALL_BEAT = 70, SOLID_WALL_BEATS = 2, SOLID_BOMB_BEAT = 78;

export function makeSchedule(dayStartMs) {
  const slots = Array.from({ length: 12 }, (_, i) => ({ i, startSec: FIRST_SLOT_SEC + i * PITCH_SEC, endSec: FIRST_SLOT_SEC + i * PITCH_SEC + SLOT_SEC,
    provider: 'beatsaver', mapId: `e2e${i}`, versionHash: SONGPREVIEW ? fixtureHash(i) : '', title: `Silent ${i}`, artist: 'Fixture', cover: '', source: 'pool' }));
  return { stationId: STATION, date: new Date(dayStartMs).toISOString().slice(0, 10), dayStartMs, slots, tomorrow: null };
}
/** Clock skew that puts the server `intoSec` seconds into `slot` now. */
export const skewInto = (schedule, slot, intoSec, nowMs) => schedule.dayStartMs + (schedule.slots[slot].startSec + intoSec) * 1000 - nowMs;
export const median = values => [...values].sort((a, b) => a - b)[values.length >> 1];
/** A whole slot's start: offsets are station position minus audio position while playing. */
export function checkStart(samples, slot) {
  const playing = samples.filter(s => s.slot === slot && s.state === 'playing' && s.playing && s.clockMs > 1000);
  if (!playing.length) return { ok: false, why: 'no playing samples' };
  const offsetMs = Math.round(median(playing.map(s => s.sinceStartMs - s.clockMs)));
  // Nothing of the slot may be heard before its start, or the gap was not waited out.
  // A clock near the song's end is still the previous slot's audio.
  const earliestMs = Math.round(Math.min(...samples.filter(s => s.slot === slot && s.playing && s.clockMs > 0 && s.clockMs < (AUDIO_SEC - 5) * 1000).map(s => s.sinceStartMs)));
  return { ok: Math.abs(offsetMs) <= START_TOLERANCE_MS && earliestMs >= -START_TOLERANCE_MS, offsetMs, earliestMs, samples: playing.length };
}
/** A whole slot's count: 3, 2 and 1 each shown about a second, none frozen. A digit's time is from its
 * first sample to the next digit's (or to the first sample after the count). */
export function checkCountdown(samples, slot) {
  const mine = samples.filter(s => s.slot === slot);
  const runs = [];
  let open = null;
  for (const s of mine) {
    const digit = s.state === 'countdown' && !(s.joinedAtMs > 0) ? s.count : null;
    if (open && open.digit !== digit) { open.ms = s.at - open.at; open = null; }
    if (digit != null && !open) runs.push(open = { digit, at: s.at, ms: 0 });
  }
  const shown = runs.map(run => [run.digit, run.ms]);
  return { ok: runs.map(run => run.digit).join() === '3,2,1' && runs.every(run => run.ms >= COUNT_DIGIT_MIN_MS && run.ms <= COUNT_DIGIT_MAX_MS), shown };
}
/** The four posted bodies, in order. `seen` holds what the page reported: the live join point and the date. */
export function checkPosts(posts, seen) {
  const problems = [];
  const check = (ok, text) => { if (!ok) problems.push(text); };
  check(posts.length === 4, `expected 4 posts, got ${posts.length}`);
  posts.slice(0, 4).forEach((body, i) => {
    const at = `post ${i}`;
    const expected = { kind: 'song_play', context: 'radio', stationId: STATION, slot: i, stationDate: seen.date, song: `beatsaver:e2e${i}`, input: seen.input ?? 'vr',
      partial: !WHOLE_SLOTS.includes(i), completed: WHOLE_SLOTS.includes(i) };
    for (const [key, value] of Object.entries(expected)) check(body[key] === value, `${at} ${key} is ${JSON.stringify(body[key])}, expected ${JSON.stringify(value)}`);
    check(Number.isFinite(body.score?.points) && body.score.points >= 0, `${at} score.points missing`);
    check(Number.isInteger(body.durationSec) && body.durationSec > 0 && body.durationSec <= SLOT_SEC + 5, `${at} durationSec ${body.durationSec}`);
    for (const key of ['completionId', 'leaderboard', 'playlist', 'standalone', 'loadFailed']) check(body[key] === undefined, `${at} must not send ${key}`);
    if (i === 0) {
      check(body.joinedAtSec > JOIN_AT_SEC && body.joinedAtSec < SLOT_SEC, `${at} joinedAtSec ${body.joinedAtSec} is not inside the slot after ${JOIN_AT_SEC} s`);
      check(body.joinedAtSec === Math.floor(seen.joinedAtMs / 1000), `${at} joinedAtSec ${body.joinedAtSec} differs from the page's join ${seen.joinedAtMs} ms`);
      check(Math.abs(body.durationSec + body.joinedAtSec - AUDIO_SEC) <= 6, `${at} durationSec ${body.durationSec} plus join is not the rest of the song`);
      check(body.feverSec === undefined, `${at} a partial join must not send feverSec`);
    } else check(body.joinedAtSec === 0, `${at} joinedAtSec ${body.joinedAtSec}, expected 0`);
    if (WHOLE_SLOTS.includes(i)) check(body.durationSec >= AUDIO_SEC - 2, `${at} durationSec ${body.durationSec} is not a whole song`);
    if (i === QUIT_SLOT) check(body.durationSec >= QUIT_AFTER_SEC - 4 && body.durationSec < AUDIO_SEC - 2, `${at} durationSec ${body.durationSec} is not the played part`);
  });
  return problems;
}

/** --only quit: one quit post for whole slot 0. `playedMs` is the audio clock when the run was quit. */
export function checkQuitPost(posts, date, playedMs, input = 'vr') {
  const problems = [];
  const check = (ok, text) => { if (!ok) problems.push(text); };
  check(posts.length === 1, `expected 1 post, got ${posts.length}`);
  const body = posts[0] ?? {};
  const expected = { kind: 'song_play', context: 'radio', stationId: STATION, slot: 0, stationDate: date, song: 'beatsaver:e2e0', input,
    partial: true, completed: false, joinedAtSec: 0 };
  for (const [key, value] of Object.entries(expected)) check(body[key] === value, `${key} is ${JSON.stringify(body[key])}, expected ${JSON.stringify(value)}`);
  check(Number.isFinite(body.score?.points) && body.score.points >= 0, 'score.points missing');
  check(Number.isInteger(body.durationSec) && body.durationSec >= QUIT_ONLY_PLAYED_SEC && body.durationSec < QUIT_ONLY_AUDIO_SEC - 2, `durationSec ${body.durationSec} is not the played part`);
  check(playedMs >= QUIT_ONLY_PLAYED_SEC * 1000, `quit after ${playedMs} ms of song`);
  for (const key of ['completionId', 'leaderboard', 'playlist', 'standalone', 'loadFailed']) check(body[key] === undefined, `must not send ${key}`);
  return problems;
}

function selfCheck() {
  const day = Date.UTC(2026, 11, 25, 5), schedule = makeSchedule(day);
  assert.equal(schedule.date, '2026-12-25');
  assert.equal(schedule.slots[1].startSec - schedule.slots[0].endSec, GAP_SEC);
  assert.ok(GAP_SEC < 30 && SLOT_SEC - JOIN_AT_SEC > 20, 'within stations.js wait and remaining limits');
  assert.equal(skewInto(schedule, 1, 2, 500) + 500, day + (FIRST_SLOT_SEC + PITCH_SEC + 2) * 1000);
  const sample = (slot, sinceStartMs, clockMs) => ({ slot, state: 'playing', playing: true, sinceStartMs, clockMs });
  assert.deepEqual(checkStart([sample(1, 2100, 2000), sample(1, 3100, 3000), sample(1, 4200, 4000)], 1), { ok: true, offsetMs: 100, earliestMs: 2100, samples: 3 });
  assert.equal(checkStart([sample(1, 5000, 2000)], 1).ok, false, 'late start');
  assert.equal(checkStart([sample(1, -3000, 500), sample(1, 2000, 2000)], 1).ok, false, 'heard before the slot started');
  const counting = digits => [...digits].map((digit, i) => ({ slot: 1, at: i * 250, state: digit === '-' ? 'playing' : 'countdown', count: Number(digit) || null, joinedAtMs: null }));
  assert.equal(checkCountdown(counting('333322221111-'), 1).ok, true);
  assert.equal(checkCountdown(counting('333333333322221111-'), 1).ok, false, 'held on 3');
  assert.equal(checkCountdown(counting('333322221111111111-'), 1).ok, false, 'held on 1');
  const seen = { date: schedule.date, joinedAtMs: 18_400 };
  const post = (slot, more) => ({ kind: 'song_play', context: 'radio', stationId: STATION, slot, stationDate: schedule.date, song: `beatsaver:e2e${slot}`,
    input: 'vr', score: { points: 0 }, durationSec: 44, joinedAtSec: 0, partial: false, completed: true, ...more });
  const good = [post(0, { joinedAtSec: 18, durationSec: 26, partial: true, completed: false }), post(1), post(2),
    post(3, { durationSec: 12, partial: true, completed: false })];
  assert.deepEqual(checkPosts(good, seen), []);
  assert.equal(checkPosts([good[0], good[1], post(2, { partial: true, completed: false }), good[3]], seen).length, 2);
  assert.equal(checkPosts(good.slice(0, 3), seen).length, 1);
  const quit = post(0, { durationSec: 63, partial: true, completed: false });
  assert.deepEqual(checkQuitPost([quit], schedule.date, 62_500), []);
  assert.equal(checkQuitPost([{ ...quit, partial: false, completed: true }], schedule.date, 62_500).length, 2);
  assert.equal(checkQuitPost([{ ...quit, durationSec: 40 }], schedule.date, 40_000).length, 2, 'quit too early');
  assert.equal(checkQuitPost([quit, quit], schedule.date, 62_500).length, 1);
  assert.equal(checkQuitPost([], schedule.date, 62_500).length > 0, true, 'no post');
  assert.equal(checkQuitPost([{ ...quit, input: 'webcam' }], schedule.date, 62_500, 'webcam').length, 0);
  assert.equal(checkPosts(good.map(body => ({ ...body, input: 'webcam' })), { ...seen, input: 'webcam' }).length, 0);
  assert.equal(ONEHAND_NOTES.length, 20);
  assert.deepEqual([...new Set(ONEHAND_NOTES.map(n => n._lineIndex))].sort(), [0, 1, 2, 3]);
  assert.deepEqual([...new Set(ONEHAND_NOTES.map(n => n._cutDirection))].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  for (const hand of [0, 1]) assert.equal(new Set(ONEHAND_NOTES.filter(n => n._type === hand).map(n => n._lineIndex)).size, 4);
  assert.ok(ONEHAND_NOTES.every((n, i) => !i || (n._time - ONEHAND_NOTES[i - 1]._time) * BEAT_MS > 400));
  assert.ok(ONEHAND_NOTES.at(-1)._time * BEAT_MS + 700 < 42000 && AUDIO_SEC * 1000 > 42000);
  console.log('self-check passed (schedule/assertion math and sparse onehand fixture only; no product run)');
}
// --only quit --long-tempo: use a converted package because ordinary local ZIP conversion ignores BPM events.
const LONG_TEMPO = flag('long-tempo') === true;
if (LONG_TEMPO && only !== 'quit') throw new Error('--long-tempo requires --only quit');
async function longTempoPackage() {
  const { convertDifficulty, deriveBeatSaberSpawnTiming, exportConvertedPackages, prefixedSha256 } = await import('@aerobeat/web-content-authoring');
  const song = new Uint8Array(execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', String(QUIT_ONLY_AUDIO_SEC), '-c:a', 'libvorbis', '-f', 'ogg', 'pipe:1']));
  const source = {
    colorNotes: Array.from({ length: 86 }, (_, i) => ({ start: 12 + 2 * i, cell: i % 2 ? 6 : 5, hand: i % 2 ? 'right' : 'left', direction: 1, angleOffset: 0, sourceIndex: i })),
    bombNotes: [], obstacles: [], sliders: [], burstSliders: [],
    bpmEvents: Array.from({ length: 167 }, (_, i) => ({ startBeat: i + 1, bpm: i % 2 ? 128 : 129 }))
  };
  const hash = await prefixedSha256(JSON.stringify(source));
  const { package: pkg, packageHash } = await convertDifficulty(source, {
    difficulty: 'Hard', songToken: 'radio-tempo', songName: 'Silent Tempo', bpm: 128,
    noteJumpMovementSpeed: 10, noteJumpStartBeatOffset: 1, spawnTiming: deriveBeatSaberSpawnTiming(128, 10, 1),
    sourceProvider: 'synthetic', sourceId: 'radio-tempo', sourceVersionHash: 'radio-v1',
    sourceInfoFormat: 'v2', sourceInfoVersion: '2.1.0', sourceInfoHash: hash, notePalette: null,
    sourceDifficultyPath: 'Hard.dat', sourceBeatmapFormat: 'v3', sourceBeatmapVersion: '3.3.0', sourceDifficultyHash: hash
  });
  const bundle = { schema: 'aerobeat/generated-converted-charts', version: 1, songFilename: 'song.ogg', audioManifest: null,
    packages: [{ difficulty: 'Hard', packageId: pkg.packageId, packageHash, package: pkg }] };
  const [{ bytes }] = await exportConvertedPackages({ bundle, song });
  return bytes;
}
if (flag('self-check')) {
  selfCheck();
  if (LONG_TEMPO) {
    const { createAeroWebContentAuthoringService } = await import('@aerobeat/web-content-authoring');
    const { createAeroContentRuntime } = await import('@aerobeat/web-content');
    const authoring = createAeroWebContentAuthoringService();
    const runtime = createAeroContentRuntime({ persistenceResolver: authoring });
    const { defaultPackage } = await authoring.importPackage(await longTempoPackage());
    await runtime.loadPersistenceHandle(defaultPackage.handle);
    assert.equal(runtime.getSnapshot().song.timing.tempoSegments.length, 168);
    console.log('silent package imported with 168 tempo segments (Node only)');
    runtime.destroy(); authoring.destroy();
  }
  process.exit(0);
}

// ---------- the run ----------
const { chromium } = await import('playwright');
const { unzipSync, zipSync } = await import('fflate');
const { createSyntheticBeatSaverZip } = await import('../node_modules/@aerobeat/web-vendor-beatsaver/scripts/fixture-helpers.js');

const stamp = new Date().toISOString().replace(/[-:]/gu, '').replace('T', '-').slice(0, 15);
const outDir = path.join(repo, '.tmp/integration-e2e', `radio-local-${stamp}`);
mkdirSync(outDir, { recursive: true });
const results = [];
const step = (name, pass, detail = '') => { results.push({ name, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail ? ` :: ${detail}` : ''}`); return pass; };
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a.map(x => typeof x === 'string' ? x : JSON.stringify(x)));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/** Silent generated audio in the vendor's synthetic v2 map, with a note every second beat. */
function silentSongZip() {
  const egg = path.join(outDir, 'silent.ogg');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', String(AUDIO_SEC), '-c:a', 'libvorbis', egg]);
  const beats = Math.floor((AUDIO_SEC - 3) * 128 / 60);
  const entries = unzipSync(createSyntheticBeatSaverZip(2, { mutateDifficulty: difficulty => {
    difficulty._notes = [];
    for (let beat = 12; beat <= beats; beat += 2) difficulty._notes.push({ _time: beat, _lineIndex: beat % 4 ? 2 : 1, _lineLayer: 1, _type: beat % 4 ? 1 : 0, _cutDirection: 8 });
    difficulty._obstacles = [[WALL_BEAT, WALL_BEATS], [SOLID_WALL_BEAT, SOLID_WALL_BEATS]].map(([time, duration]) => ({ _time: time, _lineIndex: 0, _type: 0, _duration: duration, _width: 1 }));
    // No notes beside the wall or the bomb, so only the hazards are under the athlete there.
    const clear = [[WALL_BEAT - 2, BOMB_BEAT + 2], [SOLID_WALL_BEAT - 2, SOLID_WALL_BEAT + SOLID_WALL_BEATS + 2], [SOLID_BOMB_BEAT - 2, SOLID_BOMB_BEAT + 2]];
    difficulty._notes = difficulty._notes.filter(note => clear.every(([from, to]) => note._time < from || note._time > to));
    for (const time of [BOMB_BEAT, SOLID_BOMB_BEAT]) difficulty._notes.push({ _time: time, _lineIndex: 1, _lineLayer: 1, _type: 3, _cutDirection: 0 });
    difficulty._notes.sort((a, b) => a._time - b._time);
    if (ONEHAND) { difficulty._notes = ONEHAND_NOTES.map(note => ({ ...note })); difficulty._obstacles = []; }
  } }));
  entries['Audio/Song.egg'] = new Uint8Array(readFileSync(egg));
  entries['Cover.PNG'] = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64'));
  return Buffer.from(zipSync(entries, { level: 0 }));
}
// Calibration never starts or imports music; keep its journey media-free.
const zip = CALIBRATION ? Buffer.alloc(0) : LONG_TEMPO ? Buffer.from(await longTempoPackage()) : silentSongZip();
/** --only songpreview: the silent audio served for every BeatSaver song preview. */
let previewMp3 = Buffer.alloc(0);
if (SONGPREVIEW) {
  const file = path.join(outDir, 'preview.mp3');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', '12', '-c:a', 'libmp3lame', file]);
  previewMp3 = readFileSync(file);
}

const installedUrl = flag('url');
const targetUrl = typeof installedUrl === 'string' ? new URL(installedUrl) : null;
const distFlag = flag('dist');
const root = path.resolve(repo, typeof distFlag === 'string' ? distFlag : 'dist-integration');
if (!targetUrl && !existsSync(path.join(root, 'integration.html'))) { console.log(`FAIL setup :: build first; no integration.html in ${root}`); process.exit(1); }
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.ico': 'image/x-icon', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const y4mFlag = flag('y4m');
const y4m = path.resolve(typeof y4mFlag === 'string' ? y4mFlag : path.join(process.env.HOME ?? '', 'aerobeat-latest/held-tpose.y4m'));
if (FLAT) {
  if (!existsSync(y4m)) { console.log(`FAIL setup :: --flat needs a held T-pose video; no file ${y4m} (--y4m <file>)`); process.exit(1); }
  // The fixture is offline: the pose model must come from the dist itself.
  const missing = ['pose_landmarker_lite.task', 'vision_bundle.js', 'wasm'].filter(name => !existsSync(path.join(root, 'assets/mediapipe', name)));
  if (!targetUrl && missing.length) { console.log(`FAIL setup :: --flat needs assets/mediapipe/{${missing.join(',')}} in ${root}`); process.exit(1); }
}
const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://local');
  if (pathname === '/review/integration/__radio-e2e.zip') { res.writeHead(200, { 'content-type': 'application/zip' }); res.end(zip); return; }
  const rel = decodeURIComponent(pathname.replace(/^\/review\/integration\//u, ''));
  const file = path.normalize(path.join(root, rel === '' ? 'integration.html' : rel));
  if (!pathname.startsWith('/review/integration/') || !file.startsWith(root + path.sep)) { res.writeHead(404); res.end(); return; }
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
const port = Number(flag('port') ?? 5173);
if (!targetUrl) await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, 'localhost', () => resolve(undefined)); });
const origin = targetUrl?.origin ?? `http://localhost:${port}`;

// Fixture API. dayStart puts the first slot an hour into the station day; skew moves the server clock.
const schedule = makeSchedule(Date.now() - FIRST_SLOT_SEC * 1000 - 60_000);
let skewMs = skewInto(schedule, 0, 2, Date.now());
/** @type {Record<string, any>[]} */
const posts = [];
const apiLog = [], blocked = new Set(), bad = [], errors = [];
const control = { id: 'radio-e2e-control', title: 'Radio E2E control', date: '2026-11-05', songs: [{ provider: 'upload', mapId: 'control', title: 'Control', bpm: 128, seconds: 60 }, ...(SONGPREVIEW ? [{ provider: 'beatsaver', mapId: BS_ID, title: 'BS fixture', seconds: 60, beatsaverDifficulties: [3, 4] }] : [])] };
/** Song preview audio requests served locally. */
const mp3Requests = [];
const beatsaverMap = { id: BS_ID, name: 'BS fixture', metadata: { songName: 'BS fixture', songAuthorName: 'Fixture', levelAuthorName: 'Fixture', duration: 60, bpm: 128 },
  versions: [{ state: 'Published', hash: BS_HASH, previewURL: `https://cfcdn.beatsaver.com/${BS_HASH}.mp3`, coverURL: '' }] };
const emptyBoard = { weekly: [], allTime: [] };
/** The server's history of the posted plays: a station play is never a standalone song. */
const history = () => [{ kind: 'playlist_play', playlist: control.id, at: new Date().toISOString() },
  ...posts.map(p => ({ kind: 'song_play', song: p.song, partial: p.partial, at: new Date().toISOString() }))];
function answer(method, pathname, body) {
  const key = `${method} ${pathname}`;
  if (key === 'POST /v1/activity') { posts.push(body); return [201, { id: `e2e-${posts.length}` }]; }
  const routes = {
    'GET /v1/me': () => ({ athleteId: 'e2e-radio', tier: 'paid', roles: [], devMode: false, capture: false, prefs: {}, ageRequired: false, friends: { handle: 'radio_fixture#0001', ageBand: 'adult' } }),
    'GET /v1/time': () => ({ serverMs: Date.now() + skewMs }),
    'GET /v1/stations': () => ({ date: schedule.date, dayStartMs: schedule.dayStartMs, stations: [{ id: STATION, name: STATION_NAME, description: 'Silent local fixture', offAir: false }] }),
    [`GET /v1/stations/${STATION}/schedule`]: () => schedule,
    [`GET /v1/stations/${STATION}/stats`]: () => ({ points: 0, weeklyPoints: 0, accuracy: null, grade: null, feverKept: null, leaderboards: { friends: emptyBoard, global: emptyBoard } }),
    'GET /v1/library/recent': () => ({ plays: history() }),
    [`GET /v1/playlists/${control.id}`]: () => control,
    // songpreview: the Library Daily feed lists the control playlist too (opened from there, 4e0kw).
    'GET /v1/playlists': () => ({ playlists: SONGPREVIEW ? [{ ...control, totalSeconds: 120 }] : [] }),
    'GET /v1/playlists/daily': () => control,
    'GET /v1/playlists/mine': () => ({ playlists: [] }),
    'GET /v1/playlists/popular': () => ({ playlists: [] }),
    'GET /v1/music': () => ({ songs: [], rightsAcceptedAt: '2026-12-02T15:00:00.000Z' }),
    'GET /v1/friends/me': () => ({ handle: 'radio_fixture#0001', ageBand: 'adult' }),
    'GET /v1/inbox': () => ({ unread: 0, items: [] }),
    'GET /v1/me/achievements': () => ({ achievements: [] }),
    // The fresh Radio athlete merges an empty list on sign-in, then reads it on reload.
    'POST /v1/me/bookmarks/merge': () => ({ items: [] }),
    'GET /v1/me/bookmarks': () => ({ items: [] }),
    'GET /v1/rating': () => ({ ratings: {} }),
    'POST /v1/picks': () => ({ ok: true }),
  };
  return routes[key] ? [200, routes[key]()] : [404, { code: 'not_found', message: `no fixture for ${key}` }];
}

const chromiumFlag = flag('chromium');
const gl = flag('gpu') ? ['--use-angle=vulkan', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const browser = await chromium.launch({ headless: !flag('headed'), ...(typeof chromiumFlag === 'string' && { executablePath: chromiumFlag }),
  // The resolver rule backs up the request routing: no name but localhost resolves.
  args: [...gl, ...(FLAT ? ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${y4m}`] : []), '--mute-audio', '--autoplay-policy=no-user-gesture-required', `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost${targetUrl ? `, EXCLUDE ${targetUrl.hostname}` : ''}`] });
const context = await browser.newContext({ viewport: { width: ONEHAND || CALIBRATION ? 1440 : 1280, height: 720 }, serviceWorkers: 'block', ...(FLAT && { permissions: ['camera'] }),
  ...(PHONE && { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }) });
const cors = { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS' };
await context.route(/.*/, async route => {
  const request = route.request(), url = new URL(request.url());
  if (url.origin === origin && url.pathname.endsWith('/__radio-e2e.zip')) return route.fulfill({ status: 200, contentType: 'application/zip', body: zip });
  if (url.origin === origin || url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
  if (SONGPREVIEW && url.origin === 'https://cfcdn.beatsaver.com' && url.pathname.endsWith('.mp3')) {
    mp3Requests.push(url.href);
    return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'audio/mpeg', body: previewMp3 });
  }
  if (SONGPREVIEW && url.origin === 'https://api.beatsaver.com' && [`/maps/ids/${BS_ID}`, `/maps/id/${BS_ID}`, `/maps/hash/${BS_HASH}`].includes(url.pathname)) {
    apiLog.push({ at: Date.now(), method: request.method(), path: url.href, status: 200 });
    return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json',
      body: JSON.stringify(url.pathname.startsWith('/maps/ids/') ? { [BS_ID]: beatsaverMap } : beatsaverMap) });
  }
  if (url.origin !== API) { blocked.add(url.hostname); log('blocked', url.href); return route.abort(); }
  if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors, body: '' });
  let body = null; try { body = JSON.parse(request.postData() ?? 'null'); } catch { /* not JSON */ }
  const [status, reply] = answer(request.method(), url.pathname, body);
  apiLog.push({ at: Date.now(), method: request.method(), path: url.pathname, status });
  return route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(reply) });
});
if (SONGPREVIEW && !SP_VR) { /* mouse or touch page: no headset, no camera */ }
else if (!FLAT) {
  const iwer = process.env.AEROBEAT_IWER ?? path.join(repo, '../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js');
  await context.addInitScript({ content: `${readFileSync(iwer, 'utf8')}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest3, ${ONEHAND || CALIBRATION ? '{ stereoEnabled: true }' : '{}'}); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
}
// Flat: move the athlete by rewriting the real MediaPipe results. __pose.on is set after body setup;
// __pose.tpose lets the video's own T-pose through (the app's pause gesture). Lanes and rows are judge units.
else await context.addInitScript(calibration => {
  const w = /** @type {any} */ (window), Native = w.Worker;
  const pose = w.__pose = { on: false, tpose: false, frames: 0, head: 1.5, left: [-1.9, -0.95], right: [4.9, -0.95],
    calibration: calibration ? { hold: true, hand: null, frames: 0, sample: null } : null };
  const rewrite = frame => {
    // Calibration uses this same physical landmark seam BEFORE native calibration. No bounds,
    // readiness, metrics or route are supplied. Hold the arms down until the real UI is selected;
    // then pass the video's selected T-pose arm through with the opposite elbow/wrist absent.
    const fixture = pose.calibration;
    if (fixture) {
      const by = new Map(frame.landmarks.map(l => [l.name, l]));
      if (fixture.hold) for (const side of ['left', 'right']) {
        const shoulder = by.get(`${side}_shoulder`);
        if (shoulder) for (const joint of ['elbow', 'wrist']) {
          const p = by.get(`${side}_${joint}`);
          if (p) { p.x = shoulder.x; p.y = Math.min(.95, shoulder.y + .3); }
        }
      }
      if (fixture.hand) frame.landmarks = frame.landmarks.filter(l => ![`${fixture.hand === 'left' ? 'right' : 'left'}_elbow`, `${fixture.hand === 'left' ? 'right' : 'left'}_wrist`].includes(l.name));
      fixture.frames++;
      fixture.sample = frame.landmarks.map(l => ({ name: l.name, x: l.x, y: l.y }));
      return;
    }
    const input = w.__integration?.game.graph?.input.getSnapshot(), bounds = input?.calibration.bounds;
    // While the app asks for a new T-pose, the video's own pose passes through.
    if (!pose.on || pose.tpose || !bounds || input.tracking.freshCalibrationRequired) return;
    const by = new Map(frame.landmarks.map(l => [l.name, l])), ls = by.get('left_shoulder'), rs = by.get('right_shoulder');
    if (!ls || !rs) return;
    const clamp = v => Math.min(1, Math.max(0, v)), width = Math.hypot(ls.x - rs.x, ls.y - rs.y);
    // The camera preview is mirrored against the athlete's calibrated bounds.
    const px = lane => clamp(1 - (bounds.left + (lane + 0.5) / 4 * (bounds.right - bounds.left)));
    const nose = by.get('nose');
    if (nose) nose.x = px(pose.head);
    for (const side of ['left', 'right']) {
      const [lane, row] = pose[side], wrist = by.get(`${side}_wrist`), elbow = by.get(`${side}_elbow`), shoulder = side === 'left' ? ls : rs;
      if (wrist) { wrist.x = px(lane); wrist.y = clamp(bounds.top + (2.5 - row) / 3 * (bounds.bottom - bounds.top)); }
      // Elbows well below the shoulders, so the moved pose is never read as a T-pose.
      if (elbow) { elbow.x = shoulder.x; elbow.y = clamp(shoulder.y + width); }
    }
    pose.frames++;
  };
  w.Worker = class extends Native {
    constructor(url, options) {
      super(url, options);
      // Added before the app sets onmessage, so it reads the rewritten frame.
      if (options?.name === 'aerobeat-mediapipe') this.addEventListener('message', e => { if (e.data?.type === 'result' && e.data.frame) rewrite(e.data.frame); });
    }
  };
}, CALIBRATION);
// In-page sampler: the station position beside the audio clock, and the run's song ends.
await context.addInitScript(() => {
  const w = /** @type {any} */ (window); w.__radio = { samples: [], ends: [] };
  addEventListener('aerobeat-integration-song-end', e => w.__radio.ends.push({ at: Date.now(), ...JSON.parse(JSON.stringify({ index: /** @type {any} */ (e).detail?.index, end: /** @type {any} */ (e).detail?.result?.end })) }));
  setInterval(() => {
    const x = w.__integration, st = x?.state.run?.playlist?.station;
    if (!st) return;
    const g = x.game.graph.gameplay.getSnapshot(), c = x.game.graph.audio.getClockSnapshot();
    w.__radio.samples.push({ at: Date.now(), slot: st.slot, date: st.date, state: g.session.state, joinedAtMs: g.live?.joinedAtMs ?? null, warmup: g.live?.warmup === true,
      count: g.countdown?.value ?? null, sinceStartMs: Math.round(-st.untilStartMs()), clockMs: Math.round(c.positionSeconds * 1000), playing: c.playing === true });
  }, 100);
});
// Long-frame probe, after IWER so it wraps the emulator's XRSession.
await context.addInitScript({ path: path.join(repo, 'scripts/frame-probe.js') });
await context.addInitScript(() => { /** @type {any} */ (window).__frameProbe.start(); });
// The song preview plays through `new Audio()`, outside the document: record its play and pause calls.
if (SONGPREVIEW) await context.addInitScript(() => {
  const w = /** @type {any} */ (window); w.__mediaPlays = []; w.__mediaPauses = [];
  const { play, pause } = HTMLMediaElement.prototype;
  HTMLMediaElement.prototype.play = function () { w.__mediaPlays.push({ src: this.currentSrc || this.src }); w.__mediaElement = this; return play.call(this); };
  HTMLMediaElement.prototype.pause = function () { w.__mediaPauses.push({ src: this.currentSrc || this.src }); return pause.call(this); };
});
// The muffle binds context methods on first use, so install before the first song.
if (STALL_RESUME) await context.addInitScript(() => {
  const w = /** @type {any} */ (window), resume = AudioContext.prototype.resume;
  AudioContext.prototype.resume = function () {
    const stall = w.__radio?.stall;
    if (stall && !stall.released && w.__integration.state.run?.playlist?.station?.slot > 0) {
      stall.calls++;
      return new Promise(() => {}); // The original browser operation never settles, even on Retry.
    }
    return resume.call(this);
  };
  addEventListener('pointerdown', event => {
    const stall = w.__radio?.stall;
    if (stall && event.isTrusted && w.__integration.state.run?.preparation?.status === 'error') stall.released = true;
  }, true);
});
const page = await context.newPage();
page.on('pageerror', e => { errors.push(e.message); log('pageerror', e.message.slice(0, 300)); });
page.on('console', m => { if (m.text().startsWith('radio ')) log('console', m.text()); });
page.on('response', r => { if (r.status() >= 400) bad.push(`${r.request().method()} ${r.url()} ${r.status()}`); });

const until = (fn, arg, ms = 60_000) => page.waitForFunction(fn, arg, { timeout: ms, polling: 200 }).then(() => true, () => false);
const route = () => page.evaluate(() => /** @type {any} */ (window).__integration?.round5.route ?? null);
const keys = () => page.evaluate(() => [.../** @type {any} */ (window).__integration.round5.kit.items].filter(i => i.alive && !i.hidden && !i.removing).map(i => i.key));
const ready = (key, ms) => until(k => { const x = /** @type {any} */ (window).__integration; return !x.menu.moving && [...x.round5.kit.items].some(p => p.key === k && p.alive && !p.removing && !p.hidden && p.show >= .99); }, key, ms);
let inXr = false;
/** Mouse click on a flat page; in VR the part's own select, as the controller ray would call it. */
async function press(key, direct = inXr) {
  if (!await ready(key, 60_000)) throw new Error(`no part ${key} on ${await route()}: ${(await keys()).join(',')}`);
  if (direct) {
    const selected = await page.evaluate(k => { const it = [.../** @type {any} */ (window).__integration.round5.kit.items].find(x => x.key === k && x.alive && !x.removing);
      if (typeof it.onSelect !== 'function') return false; it.onSelect(it, 'ray'); return true; }, key);
    if (!selected) return pressVr(key);
  } else {
    const p = await page.evaluate(k => { const m = /** @type {any} */ (window).__integration.menu, q = [.../** @type {any} */ (window).__integration.round5.kit.items].find(x => x.key === k && x.alive && !x.removing);
      const c = m.app.graphicsDevice.canvas, b = c.getBoundingClientRect(), t = m.context.camera.camera.worldToScreen(q.root.getPosition());
      return { x: b.left + t.x * b.width / c.width, y: b.top + t.y * b.height / c.height }; }, key);
    if (PHONE) await page.touchscreen.tap(p.x, p.y);
    else { await page.mouse.move(p.x, p.y); await sleep(500); await page.mouse.click(p.x, p.y, { delay: 80 }); await page.mouse.move(2, 2); }
  }
  await sleep(900);
}
/** The in-game HUD and pause parts have no onSelect: point the right controller at the part and hold the trigger. */
async function pressVr(key) {
  if (!await ready(key, 60_000)) throw new Error(`no part ${key} on ${await route()}: ${(await keys()).join(',')}`);
  await page.evaluate(k => {
    const x = /** @type {any} */ (window).__integration, d = /** @type {any} */ (window).__xrDevice, c = d.controllers.right;
    const part = [...x.round5.kit.items].find(q => q.key === k && q.alive && !q.removing), r = x.menu.context.camera.parent.getPosition(), h = d.position;
    c.position.set(h.x + 0.18, h.y - 0.35, h.z - 0.25);
    const t = part.root.getPosition(), v = { x: t.x - r.x - c.position.x, y: t.y - r.y - c.position.y, z: t.z - r.z - c.position.z };
    const l = Math.hypot(v.x, v.y, v.z), q = [v.y / l, -v.x / l, 0, 1 - v.z / l], n = Math.hypot(...q);
    c.quaternion.set(...q.map(e => e / n));
  }, key);
  await sleep(400);
  const trigger = v => page.evaluate(value => /** @type {any} */ (window).__xrDevice.controllers.right.updateButtonValue('trigger', value), v);
  await trigger(1); await sleep(800); await trigger(0); await sleep(900);
}
/** In the emulated headset the page shows only the backdrop: also save the left eye of the XR layer. */
const eyeShot = name => page.evaluate(stereo => new Promise((resolve, reject) => {
  const app = /** @type {any} */ (window).__integration.menu.app;
  const done = () => { app.off('postrender', done); clearTimeout(timer);
    try {
      const gl = app.graphicsDevice.gl, layer = app.xr.session?.renderState.baseLayer;
      let v = app.xr.views.list.find(e => e.eye === 'left')?.viewport;
      if (!gl || !layer || !v) throw new Error('no XR layer');
      const w = layer.framebufferWidth, h = layer.framebufferHeight, px = new Uint8Array(w * h * 4);
      if (stereo) {
        if (w !== 1440 || h !== 720 || app.xr.views.list.length !== 2) throw new Error('expected genuine two-view 1440x720 stereo');
        v = { x: 0, y: 0, z: w, w: h };
      }
      const prev = gl.getParameter(gl.FRAMEBUFFER_BINDING); gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, prev);
      const c = document.createElement('canvas'); c.width = v.z; c.height = v.w;
      const g = c.getContext('2d'), img = g.createImageData(v.z, v.w);
      for (let y = 0; y < v.w; y++) img.data.set(px.subarray(((v.y + v.w - 1 - y) * w + v.x) * 4, ((v.y + v.w - 1 - y) * w + v.x + v.z) * 4), y * v.z * 4);
      g.putImageData(img, 0, 0); resolve(c.toDataURL('image/png'));
    } catch (e) { reject(e); } };
  const timer = setTimeout(() => { app.off('postrender', done); reject(new Error('no XR frame')); }, 10_000);
  app.on('postrender', done);
}), ONEHAND || CALIBRATION).then(url => writeFileSync(path.join(outDir, `${name}-${ONEHAND || CALIBRATION ? 'stereo' : 'left-eye'}.png`), Buffer.from(url.split(',')[1], 'base64'))).catch(e => { if (ONEHAND || CALIBRATION) step(`stereo capture ${name}`, false, e.message); else log('eye shot', name, e.message); });
const shot = name => page.screenshot({ path: path.join(outDir, `${name}.png`), timeout: 60_000 }).catch(e => { if (ONEHAND || CALIBRATION) step(`page capture ${name}`, false, e.message); else log('screenshot', name, e.message); })
  .then(() => inXr ? eyeShot(name) : undefined);

async function open() {
  await page.goto(targetUrl?.href ?? `${origin}/review/integration/`, { waitUntil: 'load', timeout: 120_000 });
  if (!await until(() => /** @type {any} */ (window).__integration?.menu && /** @type {any} */ (window).__integration.round5.route && /** @type {any} */ (window).__integration.game.graph, null, 180_000)) throw new Error('page did not boot');
  const tier = await page.evaluate(() => /** @type {any} */ (window).__integration.setApiToken('e2e-radio-dummy-token'));
  assert.equal(tier, 'paid', 'fixture athlete tier');
}
/** Calibration-only uses the native chooser and direct hand targets; only physical inputs are fixtures. */
async function calibrationRun() {
  const evidence = { hand: HAND, input: INPUT, states: [] };
  const save = () => writeFileSync(path.join(outDir, 'calibration.json'), JSON.stringify(evidence, null, 1));
  const inspect = () => page.evaluate(() => {
    const w = /** @type {any} */ (window), x = w.__integration, game = x.game;
    const choices = ['two', 'left', 'right'].map(value => {
      const p = [...x.round5.kit.items].find(p => (p.key ?? p.name) === `ob-hand-${value}` && p.alive && !p.removing);
      return p ? { key: p.key ?? p.name, label: p.obLabel, selected: p.obSelected, hoverText: p.hoverText, disabled: Boolean(p.disabled || p.target?.disabled), x: p.x, y: p.y, w: p.w, h: p.h } : null;
    });
    const hand = choices.find(p => p?.selected);
    const host = game.bodyCalibration?.host;
    const position = p => p ? { x: p.x, y: p.y, z: p.z } : null;
    const xrPose = host?.app.xr.active ? {
      head: position(host.camera.getLocalPosition()),
      grips: Object.fromEntries(host.app.xr.input.inputSources.filter(s => s.grip && !s.hand).map(s => [s.handedness, position(s.getLocalPosition())]))
    } : null;
    return { route: x.round5.route, label: hand?.label ?? null, choices, activeHand: game.bodyCalibration?.activeHand, xrPose,
      native: game.getBodyCalibrationSnapshot(), grid: game.graph.input.getCalibrationModel(),
      xrBody: game.hostedVrCalibration?.body ?? null, fixture: w.__pose?.calibration ?? null,
      xrInputs: x.menu.app.xr.session ? [...x.menu.app.xr.session.inputSources].map(s => s.handedness) : [],
      workout: game.getWorkoutModifiersSnapshot(), build: x.build };
  });
  const record = async name => { const state = await inspect(); evidence.states.push({ name, ...state }); save(); await shot(`calibration-${INPUT}-${HAND}-${name}`); return state; };
  // Do not use press()'s direct onSelect shortcut in XR: exercise the controller ray and trigger.
  const click = async key => {
    if (!await until(k => { const x = /** @type {any} */ (window).__integration; return [...x.round5.kit.items].some(p => p.key === k && p.alive && !p.removing && !p.hidden && !p.disabled && !p.target?.disabled && p.show >= .99); }, key, 60_000)) throw new Error(`calibration target ${key} is not enabled`);
    return inXr ? pressVr(key) : press(key, false);
  };
  const enter = async () => {
    if (FLAT) {
      await press('setup-webcam', false);
      if (!await until(() => /** @type {any} */ (window).__integration.game.getBodyTrackingSnapshot().state === 'ready', null, 240_000)) throw new Error('camera/model did not become ready');
      assert.equal(await ready('camera-continue', 250), false, 'no framing step');
    } else {
      if (!await until(() => /** @type {any} */ (window).__integration.menu.xr.available, null, 30_000)) throw new Error('XR unavailable');
      await press('setup-vr', false);
      if (!await until(() => /** @type {any} */ (window).__integration.menu.xr.active, null, 60_000)) throw new Error('XR did not start');
      inXr = true;
      await page.evaluate(() => {
        const d = /** @type {any} */ (window).__xrDevice;
        d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1);
        for (const side of ['left', 'right']) { const c = d.controllers[side]; c.position.set(side === 'left' ? -.25 : .25, 1.0, -.4); c.updateButtonValue('squeeze', 0); c.updateButtonValue('trigger', 0); }
      });
    }
    if (!await until(() => { const x = /** @type {any} */ (window).__integration; return ['two', 'left', 'right'].every(value => [...x.round5.kit.items].some(p => (p.key ?? p.name) === `ob-hand-${value}` && p.alive && !p.removing && !p.hidden && !p.disabled && !p.target?.disabled && p.show >= .99)); }, null, 60_000)) throw new Error(`no enabled three-option calibration toggle on ${await route()}`);
  };
  const assertChoices = (state, hand, enabled = true) => {
    assert.deepEqual(state.choices.map(p => p?.label), ['Two Handed', 'Left', 'Right'], 'all three direct choices are visible');
    assert.deepEqual(state.choices.map(p => p.hoverText), ['Calibrate with both arms out', 'Calibrate with only your left arm', 'Calibrate with only your right arm'], 'friendly per-option hover descriptions');
    assert.deepEqual(state.choices.filter(p => p.selected).map(p => p.key), [`ob-hand-${hand ?? 'two'}`], 'exactly the acknowledged hand is selected');
    if (enabled) assert.ok(state.choices.every(p => !p.disabled), 'waiting keeps all three choices enabled');
    for (let i = 1; i < state.choices.length; i++) {
      const a = state.choices[i - 1], b = state.choices[i];
      assert.ok(a.x + a.w / 2 <= b.x - b.w / 2, 'direct hand choices do not overlap');
    }
  };
  await enter();
  let state = await record('default-two-handed');
  assertChoices(state, null);
  assert.equal(state.activeHand, null);
  step('new browser defaults to Two Handed calibration', true);
  if (FLAT) {
    // A one-arm athlete may need longer than the stalled-pose hint to choose a hand.
    await sleep(22000);
    state = await record('waiting-choice');
    assertChoices(state, null);
  }
  const workout = state.workout.oneHanded;
  // Deliberately choose out of the old cycle order to prove direct selection.
  for (const hand of ['right', 'left', null]) {
    await click(`ob-hand-${hand ?? 'two'}`);
    if (!await until(expected => { const g = /** @type {any} */ (window).__integration.game; return g.bodyCalibration?.activeHand === expected && g.getBodyCalibrationSnapshot().status === 'pending'; }, hand, 30_000)) throw new Error(`hand choice did not restart pending ${hand} capture`);
    state = await record(`select-${hand ?? 'two'}`);
    assertChoices(state, hand);
    assert.equal(state.workout.oneHanded, workout, 'calibration must not change workout hand');
  }
  step('bottom navigation directly selects Right, Left and Two Handed', true);
  await click(`ob-hand-${HAND}`);
  if (!await until(hand => { const g = /** @type {any} */ (window).__integration.game; return g.bodyCalibration?.activeHand === hand && g.getBodyCalibrationSnapshot().status === 'pending'; }, HAND, 30_000)) throw new Error('selected hand did not start pending capture');
  state = await record('selected-before-reload');
  assertChoices(state, HAND);
  assert.equal(state.activeHand, HAND);
  assert.notEqual(state.native.status, 'measured', 'no completion while fixture arms are down');
  // Same context/storage, real page reload through the normal chooser. No local-store writes.
  inXr = false;
  await open();
  await enter();
  state = await record('remembered-before-capture');
  assert.equal(state.activeHand, HAND, 'selected arm survives reload');
  assertChoices(state, HAND);
  assert.equal(state.native.status, 'pending', 'a new measurement is required before capture');
  assert.equal(state.native.measuredProfile, null);
  step('selected calibration arm survives reload without a fabricated measurement', true);
  if (FLAT) {
    await page.evaluate(hand => { const f = /** @type {any} */ (window).__pose.calibration; f.hand = hand; f.hold = false; }, HAND);
  } else {
    await page.evaluate(hand => {
      const d = /** @type {any} */ (window).__xrDevice, other = hand === 'left' ? 'right' : 'left';
      d.controllers[other].connected = false;
      const c = d.controllers[hand]; c.connected = true; c.position.set(hand === 'left' ? -.8 : .8, 1.4, 0); c.quaternion.set(0, 0, 0, 1);
    }, HAND);
    await sleep(1500);
    state = await record('selected-pose-before-squeeze');
    assert.equal(state.native.status, 'pending', 'pose alone cannot capture VR calibration');
    assert.deepEqual(state.xrInputs, [HAND], 'opposite controller is absent from XR input sources');
    await page.evaluate(hand => /** @type {any} */ (window).__xrDevice.controllers[hand].updateButtonValue('squeeze', 1), HAND);
  }
  if (!await until(() => /** @type {any} */ (window).__integration.game.getBodyCalibrationSnapshot().status === 'measured', null, 120_000)) throw new Error(`selected-only capture failed: ${JSON.stringify(await inspect())}`);
  state = await record('measured');
  assert.equal(state.workout.oneHanded, workout);
  if (FLAT) {
    const f = state.fixture, points = new Map(f.sample.map(p => [p.name, p]));
    const other = HAND === 'left' ? 'right' : 'left';
    assert.ok(f.frames > 0 && !points.has(`${other}_elbow`) && !points.has(`${other}_wrist`), 'worker frames omit opposite arm');
    assert.equal(state.native.measuredProfile.shoulderToWristWorldUnits[other], null, 'native metrics do not invent an opposite wrist');
    assert.ok(state.native.measuredProfile.shoulderToWristWorldUnits[HAND] > 0);
    const center = 1 - (points.get('left_shoulder').x + points.get('right_shoulder').x) / 2;
    const reach = Math.abs(1 - points.get(`${HAND}_wrist`).x - center), b = state.grid.bounds;
    assert.ok(b && reach > .05);
    // Allow inference jitter between the averaged commit and the most recent camera frame.
    assert.ok(Math.abs((b.left + b.right) / 2 - center) < .05, 'full grid remains centered on shoulders');
    assert.ok(b.right - b.left >= reach * 1.8, 'selected half-span produces a full, not collapsed grid');
    step('fresh webcam half T-pose measures with opposite elbow/wrist absent', true);
  } else {
    assert.equal(state.native.measuredProfile.spanMeasurement, `${HAND}-derived`);
    // IWER's controller device origin differs from its native grip-space pose.
    // Compare against observed grip/viewer geometry, not the fixture's device origin.
    const before = evidence.states.find(s => s.name === 'selected-pose-before-squeeze').xrPose;
    const grip = before.grips[HAND], head = before.head;
    const expectedSpan = 2 * Math.hypot(grip.x - head.x, grip.z - head.z);
    assert.ok(expectedSpan > 1.5 && expectedSpan < 1.8, 'fixture exposes a full-width extended arm');
    assert.ok(Math.abs(state.xrBody.armSpanM - expectedSpan) < .001, 'selected native half-span doubles into full span');
    assert.ok(Math.abs(state.xrBody.cellMetres - expectedSpan / 4) < .001, 'four full-width cells');
    await page.evaluate(hand => /** @type {any} */ (window).__xrDevice.controllers[hand].updateButtonValue('squeeze', 0), HAND);
    step('selected controller alone measures the full symmetric four-column grid', true);
  }
  if (!await until(() => /** @type {any} */ (window).__integration.round5.route === 'home', null, 5000)) {
    assert.ok(!FLAT || !await ready('camera-continue', 250), 'no manual Continue');
  }
  assert.ok(await until(() => /** @type {any} */ (window).__integration.round5.route === 'home', null, 60_000), 'native calibration returns Home');
  await record('home');
  step('native calibration returns Home', true);
  if (FLAT) {
    // This reload has real saved metrics, unlike the earlier selection-only reload.
    // The native camera flow must still demand and commit a fresh half T-pose.
    await open();
    await enter();
    state = await record('saved-metrics-still-needs-fresh-pose');
    assert.equal(state.activeHand, HAND);
    assert.equal(state.native.status, 'pending');
    assert.equal(state.native.measuredProfile, null, 'saved webcam metrics cannot substitute for fresh capture');
    await page.evaluate(hand => { const f = /** @type {any} */ (window).__pose.calibration; f.hand = hand; f.hold = false; }, HAND);
    assert.ok(await until(() => /** @type {any} */ (window).__integration.game.getBodyCalibrationSnapshot().status === 'measured', null, 120_000), 'fresh capture after saved-metrics reload');
    await record('fresh-measured-after-reload');
    assert.ok(!await ready('camera-continue', 250), 'no manual Continue on reload');
    assert.ok(await until(() => /** @type {any} */ (window).__integration.round5.route === 'home', null, 60_000));
    await record('fresh-home');
    step('saved webcam metrics still require fresh selected-arm capture after reload', true);
  }
  step('no page error', errors.length === 0, errors.slice(0, 5).join('; '));
  const others = [...blocked].filter(host => !(FLAT && host === MEDIAPIPE_TELEMETRY_HOST));
  step('calibration sends no workout activity or unexpected-host requests', others.length === 0 && posts.length === 0, others.join(', '));
}
/** Body setup in the emulated headset (arms out, squeeze), ending on Home. */
async function setup() {
  if (SONGPREVIEW && !SP_VR) return pointerSetup();
  if (FLAT) return flatSetup();
  await sleep(3000);
  if (await route() === 'home' && !await ready('setup-vr', 8000)) return;
  await until(() => /** @type {any} */ (window).__integration.menu.xr.available, null, 30_000);
  await press('setup-vr', false);
  if (!await until(() => { const x = /** @type {any} */ (window).__integration; return x.menu.xr.active && ['setup-vr', 'home'].includes(x.round5.route); }, null, 60_000)) throw new Error('XR did not start');
  inXr = true;
  const grips = (l, r) => page.evaluate(([a, b]) => { const d = /** @type {any} */ (window).__xrDevice; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1);
    d.controllers.left.position.set(...a); d.controllers.right.position.set(...b); d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1); }, [l, r]);
  const squeeze = v => page.evaluate(value => { for (const h of ['left', 'right']) /** @type {any} */ (window).__xrDevice.controllers[h].updateButtonValue('squeeze', value); }, v);
  await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]); await sleep(1500); await squeeze(1);
  const measured = await until(() => { const x = /** @type {any} */ (window).__integration, c = x.game.getBodyCalibrationSnapshot(); return x.round5.route === 'home' || (c.source === 'xr' && c.status === 'measured' && c.tracking === true); }, null, 90_000);
  await sleep(300); await squeeze(0); await grips([-0.25, 1.3, -0.4], [0.25, 1.3, -0.4]);
  if (!measured || !await until(() => /** @type {any} */ (window).__integration.round5.route === 'home', null, 60_000)) throw new Error(`VR setup stuck on ${await route()}`);
}
/** The Mouse (phone: Touch) input choice needs no camera or body setup; browsing and previews work with it. */
async function pointerSetup() {
  await sleep(3000);
  if (await route() === 'home') return;
  if (await route() !== 'setup-mouse') await press('setup-mouse');
  if (!await until(() => /** @type {any} */ (window).__integration.round5.route === 'setup-mouse', null, 30_000)) throw new Error(`no Mouse/Touch notice, on ${await route()}`);
  const next = (await keys()).find(k => /continue|next/i.test(k ?? ''));
  if (!next) throw new Error(`no Next on the Mouse/Touch notice: ${(await keys()).join(',')}`);
  await press(next);
  if (!await until(() => /** @type {any} */ (window).__integration.round5.route === 'home', null, 60_000)) throw new Error(`Mouse/Touch setup stuck on ${await route()}`);
}
/** Body setup on the flat page: camera, model, T-pose measured from the video, ending on Home. */
async function flatSetup() {
  await page.evaluate(() => { /** @type {any} */ (window).__pose.on = false; });
  await sleep(3000);
  if (await route() !== 'home') {
    if (await route() !== 'setup-webcam') await press('setup-webcam');
    const end = Date.now() + 240_000;
    // Next (tracking ready) and Continue (measured) share one key; a disabled one ignores the click.
    while (await route() !== 'home' && Date.now() < end) {
      if (await ready('camera-continue', 2000)) await press('camera-continue').catch(e => log(e.message));
      else await sleep(1000);
    }
    if (await route() !== 'home') { const why = await page.evaluate(() => { const g = /** @type {any} */ (window).__integration.game; return { tracking: g.getBodyTrackingSnapshot().state, error: g.getBodyTrackingSnapshot().error ?? null, calibration: g.getBodyCalibrationSnapshot().status }; }); throw new Error(`webcam setup stuck on ${await route()}: ${JSON.stringify(why)}`); }
  }
  await page.evaluate(() => { /** @type {any} */ (window).__pose.on = true; });
}
async function openLibrary(filter) {
  if (await route() !== 'library') {
    if (PHONE && (await keys()).includes('v2-hamburger')) await press('v2-hamburger');
    const nav = (await keys()).find(k => /library/i.test(k)) ?? 'v2-nav-library';
    await press(nav);
    if (!await until(() => /** @type {any} */ (window).__integration.round5.route === 'library', null, 30_000)) throw new Error(`no Library, on ${await route()}`);
  }
  // The list may have been left scrolled: go up for the first choices, down for the later ones.
  for (let i = 0; i < 8 && !await ready(`search-radio-${filter}`, 3000); i++) await press(filter < 3 ? 'search-filter-up' : 'search-filter-down');
  await press(`search-radio-${filter}`); await sleep(4000);
}
const RECENT_FILTER = 0, DAILY_FILTER = 2, STATIONS_FILTER = 5;
const waitPosts = async (n, ms) => { const end = Date.now() + ms; while (posts.length < n && Date.now() < end) await sleep(500); return posts.length >= n; };
const sessionState = () => page.evaluate(() => { const x = /** @type {any} */ (window).__integration, g = x.game.graph.gameplay.getSnapshot(); return { mode: x.state.mode, state: g.session.state, slot: x.state.run?.playlist?.station?.slot ?? null, error: x.game.lastError?.message ?? null }; });

async function checkRecent(when) {
  await openLibrary(RECENT_FILTER);
  await sleep(4000); await shot(`recent-${when}-reload`);
  const recent = await page.evaluate(() => ({ tiles: [.../** @type {any} */ (window).__integration.round5.kit.items].filter(i => i.alive && !i.removing && /^search-result-\d+$/.test(i.key ?? '')).map(i => i.readPlaylist?.().name ?? i.key),
    device: localStorage.getItem('aerobeat.recent.v1:e2e-radio') }));
  step(`Recent ${when} the reload shows the control playlist and one station tile`,
    recent.tiles.length === 2 && recent.tiles.includes(control.title) && recent.tiles.includes(STATION_NAME), JSON.stringify(recent.tiles));
  const rows = JSON.parse(recent.device ?? '[]');
  step(`the on-device Recent list holds one station row and no song ${when} the reload`,
    rows.length === 1 && rows[0].id === `station:${STATION}` && rows[0].station?.id === STATION && !/e2e\d/u.test(recent.device), recent.device ?? 'empty');
  return recent.tiles.indexOf(STATION_NAME);
}
/** Results shows the slot's length (aerobeat-web-assembly-3dgms). */
async function checkResultLength() {
  const lengths = await page.evaluate(() => /** @type {any} */ (window).__integration.state.lastResult?.workout?.songs.map(s => s.seconds) ?? []);
  step('Results has the length of every song', lengths.length > 0 && lengths.every(s => s === SLOT_SEC), JSON.stringify(lengths));
}

let framesSaved = false;
/** Write frames.json and one line per gap. Call before any reload, which drops the recording. */
async function saveFrames() {
  if (framesSaved || SONGPREVIEW) return;
  const report = await page.evaluate(() => /** @type {any} */ (window).__frameProbe.report()).catch(e => { log('frame probe', e.message); return null; });
  if (!report) return;
  framesSaved = true;
  writeFileSync(path.join(outDir, 'frames.json'), JSON.stringify(report, null, 1));
  for (const gap of report.gaps) {
    const worst = gap.top.map(f => `${Math.round(f.ms)}ms ${f.phase}${f.longTasks.length ? ` (long task ${f.longTasks.map(t => Math.round(t.ms)).join('+')}ms)` : ''}`).join(', ');
    console.log(`frames: slot ${gap.fromSlot} -> ${gap.toSlot} ${gap.stream}${gap.complete ? '' : ' (incomplete)'}: ${gap.longFrames}/${gap.frames} over ${report.longFrameOverMs}ms; top ${worst}`);
  }
  step(`frame probe recorded ${FLAT ? 'page' : 'XR'} frames`, (FLAT ? report.window : report.xr).frames > 0, `xr ${JSON.stringify(report.xr)}, window ${report.window.frames} frames, ${report.gaps.length} gaps`);
}

async function pauseSong() {
  if (FLAT) {
    // Real input: the video's own held T-pose is the flat pause gesture.
    await page.evaluate(() => { /** @type {any} */ (window).__pose.tpose = true; });
    const paused = await until(() => /** @type {any} */ (window).__integration.game.graph.gameplay.getSnapshot().session.state === 'paused_manual', null, 30_000);
    await page.evaluate(() => { /** @type {any} */ (window).__pose.tpose = false; });
    step('holding the T-pose on camera pauses the song', paused, JSON.stringify(await sessionState()));
    await sleep(900);
    return;
  }
  // VR pauses on the thumbstick click held for one second (stick-pause-hold.js); the HUD part is only a label.
  const stick = v => page.evaluate(value => /** @type {any} */ (window).__xrDevice.controllers.right.updateButtonValue('thumbstick', value), v);
  await stick(1); await sleep(1600); await stick(0); await sleep(900);
  step('holding the stick click pauses the song', await until(() => /** @type {any} */ (window).__integration.game.graph.gameplay.getSnapshot().session.state === 'paused_manual', null, 15_000), JSON.stringify(await sessionState()));
}
async function pauseAndQuit() {
  await pauseSong();
  if (FLAT) await press('pause-exit'); else await pressVr('pause-exit');
  step('Exit on the pause panel quits', await until(() => /** @type {any} */ (window).__integration.state.mode === 'menu', null, 60_000), JSON.stringify(await sessionState()));
}
async function checkRecentAndTraffic() {
  await saveFrames();
  // Recent: one entry per station from the on-device list; its songs in the server history stay out.
  await checkRecent('before');
  inXr = false;
  await open();
  await setup();
  const tile = await checkRecent('after');
  if (tile >= 0) {
    await press(`search-result-${tile}`);
    step('the Recent station tile opens the station Preview', await until(() => /** @type {any} */ (window).__integration.round5.route === 'station', null, 30_000), await route());
  }
  step('no 4xx or 5xx response', bad.length === 0, bad.join('; '));
  step('no page error', errors.length === 0, errors.slice(0, 5).join('; '));
  // MediaPipe's own usage ping (vision_bundle.js); Tasks Vision 1.0.1 has no option to turn it off.
  // It is still aborted. Only the webcam path loads MediaPipe.
  const telemetry = FLAT && blocked.has(MEDIAPIPE_TELEMETRY_HOST);
  if (telemetry) console.log(`KNOWN MediaPipe telemetry attempt, blocked :: ${MEDIAPIPE_TELEMETRY_HOST}`);
  const others = [...blocked].filter(host => !(FLAT && host === MEDIAPIPE_TELEMETRY_HOST));
  step(`no external request attempted${telemetry ? ' (other than MediaPipe telemetry)' : ''}`, others.length === 0, others.join(', '));
}
/** --only quit: tune in before slot 0, play the whole song for over a minute, pause and Quit. */
async function quitOnly() {
  skewMs = skewInto(schedule, 0, -30, Date.now());
  await press('preview-workout-cta');
  if (!step('tune in starts a run', await until(() => /** @type {any} */ (window).__integration.state.mode === 'game', null, 120_000))) throw new Error('tune in did not start');
  const played = await until(sec => /** @type {any} */ (window).__radio.samples.some(s => s.slot === 0 && s.state === 'playing' && s.clockMs >= sec * 1000), QUIT_ONLY_PLAYED_SEC + 2, (QUIT_ONLY_PLAYED_SEC + 90) * 1000);
  if (!step(`slot 0 plays at least ${QUIT_ONLY_PLAYED_SEC} s`, played, JSON.stringify(await sessionState()))) throw new Error('no song to quit');
  if (LONG_TEMPO) {
    const count = await page.evaluate(() => /** @type {any} */ (window).__integration.game.graph.content.getSnapshot().song?.timing?.tempoSegments?.length);
    step('Tune In plays the imported 168-segment map', count === 168, `runtime tempo segments: ${count}`);
  }
  step('nothing posts before the quit', posts.length === 0, `${posts.length} posts`);
  await shot('before-quit');
  await pauseAndQuit();
  step('quit posts', await waitPosts(1, 20_000));
  await sleep(5000); // nothing may post after the quit
  await shot('after-quit');
  const all = await page.evaluate(() => /** @type {any} */ (window).__radio);
  const playedMs = Math.max(0, ...all.samples.filter(s => s.slot === 0 && s.state === 'playing').map(s => s.clockMs));
  const problems = checkQuitPost(posts, all.samples.find(s => s.date)?.date, playedMs, INPUT);
  step('the post is partial and not completed', problems.length === 0, problems.join('; ') || JSON.stringify(posts[0]));
  step('the whole song was played from its start', all.samples.every(s => s.slot === 0 && !(s.joinedAtMs > 0)), `${all.samples.length} samples`);
  await checkResultLength();
  if (await ready('results-home', 10_000)) await press('results-home');
  await checkRecentAndTraffic();
}
/** Warm-up on a running song (Radio join, or a regular resume when `resume` is given): hazards are real chart
 * events, driven with the emulated headset. @param {(() => Promise<void>)} [resume] Press Resume on a paused run. */
async function warmupCheck(resume) {
  const what = resume ? 'the resume' : 'the mid-song join';
  const times = { wallMs: WALL_BEAT * BEAT_MS, wallEndMs: (WALL_BEAT + WALL_BEATS) * BEAT_MS, bombMs: BOMB_BEAT * BEAT_MS, hitFromMs: HIT_FROM_BEAT * BEAT_MS,
    solidWallMs: SOLID_WALL_BEAT * BEAT_MS, solidWallEndMs: (SOLID_WALL_BEAT + SOLID_WALL_BEATS) * BEAT_MS, solidBombMs: SOLID_BOMB_BEAT * BEAT_MS };
  if (!resume && !step('the mid-song join plays in warm-up', await until(() => /** @type {any} */ (window).__radio.samples.some(s => s.slot === 0 && s.state === 'playing' && s.warmup), null, 90_000), JSON.stringify(await sessionState()))) throw new Error('no warm-up');
  await page.evaluate(({ wallMs, wallEndMs, bombMs, hitFromMs, solidWallMs, solidWallEndMs, solidBombMs, flat }) => {
    const w = /** @type {any} */ (window), game = w.__integration.game, r = game.graph.renderer;
    /** @type {(jx: number) => void} */ let head;
    /** @type {(h: 'left' | 'right', jx: number, jy: number) => void} */ let hand;
    if (flat) {
      head = jx => { w.__pose.head = jx; };
      // The VR parking spot (-2 or 5 at note height) would be off camera; park low and wide instead.
      hand = (h, jx, jy) => { w.__pose[h] = jx === (h === 'left' ? -2 : 5) ? [h === 'left' ? -1.9 : 4.9, -0.95] : [jx, jy]; };
      // The drawn frame is what ghosts the lane: keep its latest livePreview.
      for (const name of ['renderGameplayFrame', 'renderGameplayFrameWithCursors', 'renderGameplayFrameWithCursorsAndEquipment']) {
        if (typeof r[name] !== 'function') continue;
        const draw = r[name].bind(r); r[name] = (frame, ...rest) => { w.__livePreview = frame?.livePreview === true; return draw(frame, ...rest); };
      }
    } else {
      const c = game.xrPresentation.calibration, d = w.__xrDevice;
      const co = Math.cos(c.facingYawRad), sn = Math.sin(c.facingYawRad), base = { x: d.position.x, y: d.position.y, z: d.position.z };
      const f0 = -(base.x - c.bodyCentreM.x) * sn - (base.z - c.bodyCentreM.z) * co;
      head = jx => { const right = (jx - 1.5) * c.cellMetres; d.position.set(c.bodyCentreM.x + right * co - f0 * sn, base.y, c.bodyCentreM.z - right * sn - f0 * co); };
      hand = (h, jx, jy) => { const rr = (jx - 1.5) * c.cellMetres, f = c.hitPlaneDistanceM + (1 / (1 - (0.18 / 0.75) / 2)) * (0.18 / 0.75) / 2; d.controllers[h].position.set(c.bodyCentreM.x + rr * co - f * sn, c.shoulderHeightM + (jy - 1) * c.cellMetres, c.bodyCentreM.z - rr * sn - f * co); d.controllers[h].quaternion.set(0, Math.sin(c.facingYawRad / 2), 0, Math.cos(c.facingYawRad / 2)); };
    }
    // Counts are measured from here: a regular run has already missed notes before its pause.
    const first = game.graph.gameplay.getSnapshot(), count = (g, key) => (g.scorePartitions ?? []).reduce((sum, part) => sum + (part[key] ?? 0), 0);
    const outcomes = g => (g.hazardOutcomes ?? []).length + (g.obstacleOutcomes ?? []).length;
    const start = { misses: count(first, 'misses'), hits: count(first, 'hits'), judged: first.judgements.length, hazards: outcomes(first) };
    const S = { rows: [], pulses: 0 }; w.__warmup = S;
    const pulse = r.pulseXrHaptics.bind(r); r.pulseXrHaptics = (...args) => { if (game.graph.gameplay.getSnapshot().warmup?.armed) S.pulses++; return pulse(...args); };
    S.timer = setInterval(() => {
      const g = game.graph.gameplay.getSnapshot(), song = g.session.timelinePositionMs, warmup = g.warmup?.armed === true;
      if (g.session.state === 'paused_manual') return;
      const inWall = song >= wallMs - 200 && song <= wallEndMs + 200;
      const inSolidWall = song >= solidWallMs - 200 && song <= solidWallEndMs + 200;
      head(inWall || inSolidWall ? 0 : 1.5);
      if ((warmup && Math.abs(song - bombMs) <= 300) || Math.abs(song - solidBombMs) <= 300) { hand('left', 1, 1 - 0.04 / 0.6); hand('right', 5, 1); }
      else if (warmup && song >= hitFromMs) { hand('left', 1, 1); hand('right', 2, 1); }
      else { hand('left', -2, 1); hand('right', 5, 1); }
      // null (not false) when the renderer or muffle property is missing, so the "off" checks cannot pass on nothing.
      const muffle = game.graph.hazardMuffle, glow = r.hazardGlowEntity;
      const total = key => count(g, key);
      S.rows.push({ state: g.session.state, count: g.countdown.value, song: Math.round(song), warmup, joinedAtMs: g.live?.joinedAtMs ?? null, inWall, inSolidWall, wallContacts: total('obstacleContacts'), bombContacts: total('bombContacts'), inside: g.hazardContact?.active === true,
        hazards: outcomes(g) - start.hazards, hits: total('hits') - start.hits, misses: total('misses') - start.misses, judged: g.judgements.length - start.judged,
        muffled: muffle ? muffle.muffled : null, glow: glow ? glow.enabled : null, preview: w.__livePreview ?? null, poseFrames: w.__pose?.frames ?? null });
    }, 20);
  }, { ...times, flat: FLAT });
  if (resume) await resume();
  if (!await until(() => /** @type {any} */ (window).__warmup.rows.some(r => r.state === 'playing'), null, 60_000)) throw new Error(`${what} never played: ${JSON.stringify(await sessionState())}`);
  const liveAtMs = await page.evaluate(() => /** @type {any} */ (window).__warmup.rows.find(r => r.state === 'playing').song);
  if (!step('the run is live before the warm-up wall', liveAtMs < times.wallMs - 200, `live at song ${liveAtMs} ms, wall at ${times.wallMs} ms; a later start means this machine is too slow for the chart`)) throw new Error(`${what} came too late for the warm-up hazards`);
  await until(x => (/** @type {any} */ (window).__warmup.rows.at(-1)?.song ?? 0) >= x, times.wallMs + 1000, 60_000);
  await shot('warmup-in-wall');
  const missed = await until(() => /** @type {any} */ (window).__warmup.rows.at(-1)?.misses > 0, null, 60_000);
  await until(x => (/** @type {any} */ (window).__warmup.rows.at(-1)?.song ?? 0) >= x, times.solidBombMs + 1000, 60_000);
  const { rows, pulses } = await page.evaluate(() => { const S = /** @type {any} */ (window).__warmup; clearInterval(S.timer); return { rows: S.rows, pulses: S.pulses }; });
  if (FLAT) console.log('SKIP warm-up: no controller rumble :: VR only, the flat page has no controllers');
  else step('warm-up: no controller rumble', pulses === 0, `${pulses} pulses`);
  writeFileSync(path.join(outDir, 'warmup-samples.json'), JSON.stringify({ times, rows }));
  if (resume) {
    const counting = rows.filter(r => r.state === 'countdown');
    step('resume counts 3-2-1 in warm-up', [3, 2, 1].every(n => counting.some(r => r.count === n)) && counting.every(r => r.warmup), `counts ${[...new Set(counting.map(r => r.count))].join(',')}`);
  }
  const playing = rows.filter(r => r.state === 'playing'), before = playing.filter(r => r.warmup), after = playing.filter(r => !r.warmup);
  if (FLAT) {
    step('the replaced pose reaches the app during the run', rows.at(-1)?.poseFrames > rows[0]?.poseFrames, `${rows[0]?.poseFrames}-${rows.at(-1)?.poseFrames} frames`);
    // A row can be read one drawn frame before the state changes: skip the edges.
    step('the drawn frame is ghosted (livePreview) in warm-up and solid after the first hit', before.length > 10 && before.slice(5, -5).every(r => r.preview === true) && after.length > 10 && after.slice(5).every(r => r.preview === false), JSON.stringify({ warmupSolid: before.slice(5, -5).filter(r => r.preview !== true).length, afterGhosted: after.slice(5).filter(r => r.preview !== false).length }));
  }
  step('warm-up lasts until the first hit, past the wall and the bomb' + SIM, before.length > 0 && before[0].song < times.wallMs && before.at(-1).song > times.bombMs && before.some(r => r.inWall), `warm-up song ${before[0]?.song}-${before.at(-1)?.song}`);
  step(('warm-up: no judgement, miss, hazard contact, outcome, muffle or vignette') + SIM, before.every(r => !r.judged && !r.misses && !r.inside && !r.hazards && r.muffled === false && r.glow === false && r.joinedAtMs === null), JSON.stringify(before.find(r => r.judged || r.misses || r.inside || r.hazards || r.muffled !== false || r.glow !== false || r.joinedAtMs !== null) ?? null));
  step((resume ? 'one hit ends the warm-up; a regular run has no join time' : 'one hit ends the warm-up and sets the join time') + SIM, after.length > 0 && after[0].hits > 0 && (resume ? after.every(r => r.joinedAtMs === null) : after[0].joinedAtMs >= times.hitFromMs - 500), JSON.stringify(after[0] ?? null));
  step(('after the first hit a passed note is a miss again') + SIM, missed, JSON.stringify(after.at(-1) ?? null));
  const solid = after.filter(r => r.inSolidWall);
  step(('control: after the first hit the wall collides, muffles and shows the vignette') + SIM, solid.some(r => r.inside) && solid.some(r => r.muffled === true) && solid.some(r => r.glow === true) && after.at(-1)?.wallContacts >= 1, JSON.stringify({ samples: solid.length, inside: solid.some(r => r.inside), muffled: solid.some(r => r.muffled), glow: solid.some(r => r.glow), wallContacts: after.at(-1)?.wallContacts }));
  step(('control: after the first hit the bomb is a contact') + SIM, after.at(-1)?.bombContacts >= 1, `bombContacts ${after.at(-1)?.bombContacts}, last song ${after.at(-1)?.song}`);
}
/** --only longpause (yaseo): tune in to slot 0, pause, let the station move on, Resume. The run joins the slot
 * playing now and plays it; a Retry from an error must load the slot playing at that moment. */
async function longPauseRun() {
  skewMs = skewInto(schedule, 0, JOIN_AT_SEC, Date.now());
  await press('preview-workout-cta');
  if (!step('tune in starts a run', await until(() => /** @type {any} */ (window).__integration.state.mode === 'game', null, 120_000))) throw new Error('tune in did not start');
  if (!step('slot 0 plays', await until(() => /** @type {any} */ (window).__radio.samples.some(s => s.slot === 0 && s.state === 'playing'), null, 90_000), JSON.stringify(await sessionState()))) throw new Error('no song to pause');
  await sleep(3000);
  // The athlete's pause (T-pose / stick) is covered by the other runs; here the HUD Pause is pressed.
  if (FLAT) await page.evaluate(() => { /** @type {any} */ (window).__pose.tpose = true; });
  if (!await until(() => /** @type {any} */ (window).__integration.game.graph.gameplay.getSnapshot().session.state === 'paused_manual', null, 15_000)) {
    await page.evaluate(() => /** @type {any} */ (window).__integration.game.pause('round5_pause'));
  }
  if (FLAT) await page.evaluate(() => { /** @type {any} */ (window).__pose.tpose = false; });
  if (!step('slot 0 is paused', await until(() => /** @type {any} */ (window).__integration.game.graph.gameplay.getSnapshot().session.state === 'paused_manual', null, 15_000), JSON.stringify(await sessionState()))) throw new Error('could not pause');
  log(`paused; waiting ${LONG_PAUSE_SEC} s`);
  await sleep(LONG_PAUSE_SEC * 1000);
  await shot('long-pause-before-resume');
  const expected = () => page.evaluate(() => { const x = /** @type {any} */ (window).__integration, st = x.state.run?.playlist?.station; return st ? x.stations.next({ id: st.id, startMs: st.startMs }, { ahead: true })?.station.slot ?? null : null; });
  const nowSlot = await expected();
  log('station slot expected after resume', nowSlot);
  if (STALL_RESUME) await page.evaluate(() => {
    /** @type {any} */ (window).__radio.stall = { calls: 0, released: false };
  });
  if (FLAT) await press('pause-resume'); else await pressVr('pause-resume');
  if (STALL_RESUME) return retryStalledResume();
  const t0 = Date.now();
  const playing = await until(min => { const x = /** @type {any} */ (window).__integration, st = x.state.run?.playlist?.station, g = x.game.graph.gameplay.getSnapshot();
    return Boolean(st && st.slot >= min && !x.state.run.preparation && g.session.state === 'playing'); }, Math.max(1, (nowSlot ?? 1) - 1), 120_000);
  const at = await sessionState();
  await shot(playing ? 'long-pause-joined' : 'long-pause-stuck');
  const prep = await page.evaluate(() => { const p = /** @type {any} */ (window).__integration.state.run?.preparation; return p ? { status: p.status, phase: p.phase } : null; });
  step('after a long pause, Resume joins the station slot playing now and plays it', playing, JSON.stringify({ ...at, prep, expectedSlot: nowSlot, waitedSec: Math.round((Date.now() - t0) / 1000) }));
  step('no page error', errors.length === 0, errors.slice(0, 5).join('; '));
}
/** A stalled rejoin must offer Retry before the generic 120-second startup timeout. */
async function retryStalledResume() {
  const retry = await until(() => {
    const w = /** @type {any} */ (window), p = w.__integration.state.run?.preparation;
    return w.__radio.stall.calls > 0 && !w.__radio.stall.released && p?.status === 'error' && !p.signInRequired;
  }, null, 30_000) && await ready('between-retry', 5000);
  await shot(retry ? 'long-pause-retry' : 'long-pause-stuck');
  const failed = await sessionState();
  const stall = await page.evaluate(() => /** @type {any} */ (window).__radio.stall);
  if (!step('stalled audio resume offers Retry', retry, JSON.stringify({ ...failed, stall }))) return;

  // Advance the fixture while Retry is visible. Resuming the failed slot cannot pass.
  const slot = failed.slot + 1;
  if (!schedule.slots[slot]) throw new Error('no later fixture slot for Retry');
  skewMs = skewInto(schedule, slot, JOIN_AT_SEC, Date.now());
  await press('between-retry', false);
  const playing = await until(expected => {
    const w = /** @type {any} */ (window), run = w.__integration.state.run;
    const last = w.__radio.samples.at(-1);
    return w.__radio.stall.released && run?.playlist?.station?.slot === expected && !run.preparation &&
      last?.slot === expected && last.state === 'playing' && last.playing && last.clockMs > 0;
  }, slot, 60_000);
  const sample = () => page.evaluate(() => /** @type {any} */ (window).__radio.samples.at(-1));
  const before = await sample();
  if (playing) await sleep(1500);
  const after = await sample();
  const advanced = playing && after.slot === slot && after.state === 'playing' && after.playing && after.clockMs - before.clockMs >= 500;
  await shot(advanced ? 'long-pause-retry-joined' : 'long-pause-retry-stuck');
  step('native Retry joins the current station slot with advancing audio', advanced, JSON.stringify({ expectedSlot: slot, before, after }));
  step('no page error', errors.length === 0, errors.slice(0, 5).join('; '));
}
/** --only lockstep (j5wxz, yaseo): Pause and a failed Up Next on a station never offer to leave its lock step. */
async function lockStepRun() {
  const visible = () => keys();
  skewMs = skewInto(schedule, 0, JOIN_AT_SEC, Date.now());
  await press('preview-workout-cta');
  if (!step('tune in starts a run', await until(() => /** @type {any} */ (window).__integration.state.mode === 'game', null, 120_000))) throw new Error('tune in did not start');
  if (!step('slot 0 plays', await until(() => /** @type {any} */ (window).__radio.samples.some(s => s.slot === 0 && s.state === 'playing'), null, 90_000), JSON.stringify(await sessionState()))) throw new Error('no song');
  await sleep(2000);
  await page.evaluate(() => /** @type {any} */ (window).__integration.game.pause('round5_pause'));
  await until(() => /** @type {any} */ (window).__integration.round5.route === 'paused', null, 15_000);
  await ready('pause-resume', 15_000); await sleep(1500);
  await shot('lockstep-pause');
  const pausedKeys = await visible();
  step('Radio Pause has no Next song', !pausedKeys.includes('pause-next') && pausedKeys.includes('pause-resume') && pausedKeys.includes('pause-exit'), pausedKeys.filter(k => /^pause-/.test(k ?? '')).join(','));
  if (FLAT) {
    // The same paused Pause reframed as a portrait phone: the shown actions stack with no empty row.
    await page.setViewportSize({ width: 390, height: 844 }); await sleep(3000);
    await shot('lockstep-pause-phone');
    const rows = await page.evaluate(() => [.../** @type {any} */ (window).__integration.round5.kit.items].filter(i => i.alive && !i.removing && /^pause-(resume|restart|next|recalibrate)$/.test(i.key ?? i.name)).map(i => [i.key ?? i.name, Math.round(i.y), Math.round(i.h)]).sort((a, b) => a[1] - b[1]));
    const pitch = rows.slice(1).map((r, i) => r[1] - rows[i][1]);
    step('phone Pause stacks its three actions evenly, with no empty row', rows.length === 3 && pitch.every(d => Math.abs(d - pitch[0]) <= 1), JSON.stringify(rows));
    await page.setViewportSize({ width: 1280, height: 720 }); await sleep(3000);
  }
  // The next slot's song is not on this fixture server: its load fails.
  await page.evaluate(() => { const x = /** @type {any} */ (window).__integration; x.stations.useLibrarySong(null); if (x.state.run) x.state.run.stationNext = null; });
  skewMs = skewInto(schedule, 1, 30, Date.now());
  if (FLAT) await press('pause-resume'); else await pressVr('pause-resume');
  const failed = await until(() => { const p = /** @type {any} */ (window).__integration.state.run?.preparation; return p?.status === 'error'; }, null, 150_000);
  if (!step('the next slot fails to load and Up Next shows the error', failed, JSON.stringify(await sessionState()))) throw new Error('no load error');
  await ready('between-retry', 30_000); await sleep(1500);
  await shot('lockstep-upnext-error');
  const errorKeys = await visible();
  step('a failed Up Next on Radio has Retry and Exit but no Skip song', !errorKeys.includes('between-skip') && errorKeys.includes('between-retry') && errorKeys.includes('between-exit'), errorKeys.filter(k => /^between-/.test(k ?? '')).join(','));
  const before = await page.evaluate(() => /** @type {any} */ (window).__integration.state.run.playlist.station.slot);
  skewMs = skewInto(schedule, 3, 10, Date.now());
  await page.evaluate(() => /** @type {any} */ (window).__integration.stations.useLibrarySong(/** @type {any} */ (window).__radioSong));
  await press('between-retry');
  const joined = await until(() => { const x = /** @type {any} */ (window).__integration, r = x.state.run; return r?.playlist?.station?.slot === 3 && !r.preparation && x.game.graph.gameplay.getSnapshot().session.state === 'playing'; }, null, 120_000);
  step('Retry joins the slot playing now and plays it', joined, JSON.stringify({ failedSlot: before, ...(await sessionState()) }));
  await shot('lockstep-retry-joined');
}
/** --only onehand: native Preview intent, then the existing ordinary library-run seam.
 * No chart/store/judgement injection: only camera landmarks or native XR controller poses move.
 * This is Flow coverage; turn-final exceptions, Boxing and physical reach/comfort are not proved. */
async function oneHandRun(song) {
  await openLibrary(STATIONS_FILTER);
  await page.evaluate(selection => /** @type {any} */ (window).__integration.stations.useLibrarySong(selection), song);
  await press('search-result-0');
  if (!await until(() => /** @type {any} */ (window).__integration.round5.route === 'station', null, 30_000)) throw new Error('no native Preview');
  await press('preview-mode-flow');
  // Accessibility is near the top of Settings; scroll the actual panel if needed, never move its parts.
  for (let i = 0; i < 12; i++) {
    const visible = await page.evaluate(() => {
      const x = /** @type {any} */ (window).__integration;
      const p = [...x.round5.kit.items].find(p => p.key === 'preview-mod-oneHanded' && p.alive && !p.removing && !p.hidden && !p.disabled && p.show >= .99);
      return Boolean(p && p.want === 1 && p.target && !p.target.disabled);
    });
    if (visible) break;
    await page.mouse.move(1080, 450); await page.mouse.wheel(0, 150); await sleep(600);
  }
  for (let i = 0; i < 3; i++) {
    const current = await page.evaluate(() => JSON.parse(localStorage.getItem('aerobeat.previewChoices.v1') ?? '{}').modifiers?.oneHanded);
    if (current === HAND) break;
    await press('preview-mod-oneHanded');
  }
  const modifiers = await page.evaluate(() => JSON.parse(localStorage.getItem('aerobeat.previewChoices.v1') ?? '{}').modifiers ?? {});
  if (!step('native Preview selects only the chosen hand, without Mirror', modifiers.oneHanded === HAND && !modifiers.mirror, JSON.stringify(modifiers))) throw new Error('native One-handed choice failed');
  await shot(`onehand-${HAND}-preview`);
  await page.evaluate(({ hand, flat }) => {
    const w = /** @type {any} */ (window), game = w.__integration.game, r = game.graph.renderer;
    const S = w.__onehand = { targets: {}, icons: {}, judgements: {}, rows: [], stereo: null };
    // Observe the real projection and the actual renderer's output, retaining no synthesized targets.
    const draw = r.renderGameplayScene.bind(r);
    r.renderGameplayScene = (frame, ...rest) => {
      const result = draw(frame, ...rest);
      for (const t of frame.targets ?? []) if (t.kind === 'flow') S.targets[t.id] = { ...t };
      for (const o of r.lastModel?.objects ?? []) if (o.kind === 'icon' && o.targetId && o.alpha > .5 && o.state !== 'hit' && o.state !== 'miss') S.icons[o.targetId] = { ...o };
      return result;
    };
    const move = (h, x, y) => {
      if (flat) { w.__pose[h] = [x, y]; return; }
      const c = game.xrPresentation.calibration, d = w.__xrDevice;
      if (!c) return;
      const co = Math.cos(c.facingYawRad), sn = Math.sin(c.facingYawRad), rr = (x - 1.5) * c.cellMetres;
      const f = c.hitPlaneDistanceM + (1 / (1 - (0.18 / 0.75) / 2)) * (0.18 / 0.75) / 2;
      d.controllers[h].position.set(c.bodyCentreM.x + rr * co - f * sn, c.shoulderHeightM + (y - 1) * c.cellMetres, c.bodyCentreM.z - rr * sn - f * co);
      d.controllers[h].quaternion.set(0, Math.sin(c.facingYawRad / 2), 0, Math.cos(c.facingYawRad / 2));
    };
    const vectors = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0], 'up-left': [-.707, .707], 'up-right': [.707, .707], 'down-left': [-.707, -.707], 'down-right': [.707, -.707] };
    S.timer = setInterval(() => {
      const g = game.graph.gameplay.getSnapshot(), time = g.session.timelinePositionMs;
      for (const j of g.judgements) S.judgements[j.eventId] = { ...j };
      if (g.session.state !== 'playing') return;
      move('left', -1.9, -.95); move('right', 4.9, -.95);
      const target = Object.values(S.targets).filter(t => t.beatCenterMs >= time - 300 && t.beatCenterMs <= time + 450).sort((a, b) => a.beatCenterMs - b.beatCenterMs)[0];
      if (target) {
        // The first four notes deliberately receive only the unchosen hand.
        const wrong = target.beatCenterMs < 26 * (60000 / 128);
        const actor = wrong ? (hand === 'left' ? 'right' : 'left') : hand;
        const v = vectors[target.direction] ?? [0, 0], offset = Math.max(-.7, Math.min(.7, (time - target.beatCenterMs) / 220));
        move(actor, target.cell % 4 + v[0] * offset, 2 - Math.floor(target.cell / 4) + v[1] * offset);
      }
      const app = w.__integration.menu.app, layer = app.xr.session?.renderState.baseLayer;
      if (layer) S.stereo = { width: layer.framebufferWidth, height: layer.framebufferHeight, eyes: app.xr.views.list.map(v => v.eye) };
      S.rows.push({ time, state: g.session.state, purpose: g.session.purpose, poseFrames: w.__pose?.frames ?? null });
    }, 20);
  }, { hand: HAND, flat: FLAT });
  // Same ordinary library entry as regularRun; Root acquires and transforms the imported package.
  await startRegularSong(song);
  for (const time of [8000, 20000, 34000, 42000]) {
    if (!await until(ms => (/** @type {any} */ (window).__onehand.rows.at(-1)?.time ?? 0) >= ms, time, 180_000)) throw new Error(`onehand did not reach ${time} ms: ${JSON.stringify(await sessionState())}`);
    await shot(`onehand-${HAND}-${time}`);
  }
  const evidence = await page.evaluate(() => { const s = /** @type {any} */ (window).__onehand; clearInterval(s.timer); return { targets: Object.values(s.targets), icons: s.icons, judgements: s.judgements, rows: s.rows, stereo: s.stereo, modifiers: /** @type {any} */ (window).__integration.game.getWorkoutModifiersSnapshot(), build: /** @type {any} */ (window).__integration.build }; });
  writeFileSync(path.join(outDir, 'onehand.json'), JSON.stringify({ hand: HAND, input: INPUT, authored: ONEHAND_NOTES, ...evidence }, null, 1));
  step('Game applies the native Preview hand without Mirror', evidence.modifiers.oneHanded === HAND && !evidence.modifiers.mirror, JSON.stringify(evidence.modifiers));
  const targets = evidence.targets.sort((a, b) => a.beatCenterMs - b.beatCenterMs);
  const matches = targets.length === ONEHAND_NOTES.length && targets.every((t, i) => {
    const n = ONEHAND_NOTES[i];
    return Math.abs(t.beatCenterMs - n._time * BEAT_MS) < 2 && t.cell === 4 + n._lineIndex && t.hand === HAND && (t.direction ?? null) === (FLOW_DIRECTIONS[n._cutDirection] ?? null);
  });
  step('production transform retains every sparse authored position/direction and assigns chosen hand', matches, `${targets.length}/${ONEHAND_NOTES.length} notes; columns ${[...new Set(targets.map(t => t.cell % 4))]}`);
  const rotations = { up: 0, down: Math.PI, left: Math.PI / 2, right: -Math.PI / 2, 'up-left': Math.PI / 4, 'up-right': -Math.PI / 4, 'down-left': Math.PI * 3 / 4, 'down-right': -Math.PI * 3 / 4 };
  step('actual renderer paints chosen-hand notes at authored columns and arrow rotations', matches && targets.every(t => {
    const o = evidence.icons[t.id];
    return o && o.role === HAND && Math.abs(o.position.x - (t.cell % 4 - 1.5)) < .001 && Math.abs(o.rotationZRad - (rotations[t.direction] ?? 0)) < .001;
  }));
  step('wrong-hand actor attempts produce no hits on the first four notes (not a contact witness)', targets.length >= 4 && targets.slice(0, 4).every(t => evidence.judgements[t.id]?.result === 'miss'));
  step('all retained notes reach native judging', matches && targets.every(t => ['hit', 'miss'].includes(evidence.judgements[t.id]?.result)));
  const directional = targets.filter(t => t.direction != null);
  step('chosen hand earns native hits on all eight authored directions' + SIM, matches && directional.length === 8 && directional.every(t => evidence.judgements[t.id]?.result === 'hit'), JSON.stringify(directional.map(t => ({ direction: t.direction, result: evidence.judgements[t.id]?.result ?? null }))));
  const hits = targets.filter(t => evidence.judgements[t.id]?.result === 'hit');
  step('chosen hand earns native hits in all four authored columns' + SIM, new Set(hits.map(t => t.cell % 4)).size === 4, `${hits.length} hits; columns ${[...new Set(hits.map(t => t.cell % 4))]}`);
  step('ordinary Game judging advances, not visual_test', evidence.rows.length > 0 && evidence.rows.every(r => r.purpose === 'play'));
  if (FLAT) step('actual MediaPipe worker-result actor advances', evidence.rows.at(-1)?.poseFrames > evidence.rows[0]?.poseFrames);
  else step('genuine IWER stereo has two views in a 1440x720 layer', evidence.stereo?.width === 1440 && evidence.stereo?.height === 720 && evidence.stereo?.eyes.join() === 'left,right', JSON.stringify(evidence.stereo));
  step('no page error or failed HTTP response', errors.length === 0 && bad.length === 0, [...errors, ...bad].join('; '));
  const others = [...blocked].filter(host => !(FLAT && host === MEDIAPIPE_TELEMETRY_HOST));
  step('no nonlocal media/network attempted (blocked MediaPipe telemetry excepted)', others.length === 0, others.join(', '));
}

async function startRegularSong(song) {
  await page.evaluate(({ selection, xr }) => {
    const map = { id: 'e2e-regular', name: selection.title, songName: selection.title, artist: '', mapper: '', cover: null, library: selection };
    void /** @type {any} */ (window).__integration.startRun('play', { id: 'library', name: 'Library', owner: '', source: 'library', cover: null, maps: [map] }, [map], xr);
  }, { selection: song, xr: !FLAT });
}
/** --only regular: a library song, paused early and resumed. */
async function regularRun(song) {
  await startRegularSong(song);
  if (!step('the library song plays', await until(() => { const g = /** @type {any} */ (window).__integration.game.graph.gameplay.getSnapshot(); return g.session.state === 'playing' && g.session.timelinePositionMs >= 12_000; }, null, 180_000), JSON.stringify(await sessionState()))) throw new Error('no song to pause');
  step('a first start has no warm-up', await page.evaluate(() => { const g = /** @type {any} */ (window).__integration.game.graph.gameplay.getSnapshot(); return g.warmup === undefined && g.judgements.length > 0; }));
  await pauseSong();
  await warmupCheck(() => press('pause-resume'));
}
async function fullRun() {
  // 1. Join mid-song. The clock is moved just before the press; tune-in resamples it.
  skewMs = skewInto(schedule, 0, JOIN_AT_SEC, Date.now());
  await press('preview-workout-cta');
  if (!step('tune in starts a run', await until(() => /** @type {any} */ (window).__integration.state.mode === 'game', null, 120_000))) throw new Error('tune in did not start');
  await warmupCheck();
  if (!await until(() => /** @type {any} */ (window).__radio.samples.some(s => s.slot === 0 && s.joinedAtMs > 0), null, 10_000)) throw new Error(`slot 0 never joined: ${JSON.stringify(await sessionState())}`);
  await shot('slot0-joined');
  step('slot 0 ends on its own and posts', await waitPosts(1, (SLOT_SEC + 30) * 1000), JSON.stringify(await sessionState()));

  // 2 and 3. Two whole songs, each after its gap.
  for (const slot of WHOLE_SLOTS) {
    step(`slot ${slot} plays whole and posts`, await waitPosts(slot + 1, (PITCH_SEC + 40) * 1000), JSON.stringify(await sessionState()));
  }
  const samples = await page.evaluate(() => /** @type {any} */ (window).__radio.samples);
  for (const slot of WHOLE_SLOTS) {
    const start = checkStart(samples, slot);
    step(`slot ${slot} starts on time after the gap (within ${START_TOLERANCE_MS} ms)`, start.ok, JSON.stringify(start));
    const count = checkCountdown(samples, slot);
    step(`slot ${slot} counts 3, 2, 1 without a freeze (each at most ${COUNT_DIGIT_MAX_MS} ms)`, count.ok, JSON.stringify(count));
  }

  // 4. Quit during the next song.
  const playingQuit = await until(([slot, sec]) => /** @type {any} */ (window).__radio.samples.some(s => s.slot === slot && s.state === 'playing' && s.clockMs >= sec * 1000), [QUIT_SLOT, QUIT_AFTER_SEC], (PITCH_SEC + 40) * 1000);
  if (!step(`slot ${QUIT_SLOT} plays`, playingQuit, JSON.stringify(await sessionState()))) throw new Error('no song to quit');
  await shot('slot3-before-quit');
  await pauseAndQuit();
  step('quit posts', await waitPosts(4, 20_000));
  await sleep(5000); // nothing may post after the quit
  await shot('after-quit');
  await checkResultLength();

  const all = await page.evaluate(() => /** @type {any} */ (window).__radio);
  const seen = { input: INPUT, date: all.samples.find(s => s.date)?.date, joinedAtMs: all.samples.find(s => s.slot === 0 && s.joinedAtMs > 0)?.joinedAtMs };
  const problems = checkPosts(posts, seen);
  step('posted bodies: join partial, two completed, quit partial', problems.length === 0, problems.join('; '));
  step('songs ran in slot order 0,1,2,3', [...new Set(all.samples.map(s => s.slot))].join() === '0,1,2,3', [...new Set(all.samples.map(s => s.slot))].join());

  // The quit run is a partial exit after more than 60 s of play, so Recent keeps its station.
  const playedSec = posts.reduce((total, body) => total + (body.durationSec ?? 0), 0);
  step('the quit run is a partial exit of at least 60 s', posts[QUIT_SLOT]?.partial === true && playedSec >= 60, `${playedSec} s over ${posts.length} songs`);

  // A whole station run that ends by itself: the last slot of the schedule has nothing after it.
  // This is the run that records the host's last workout.
  if (await ready('results-home', 10_000)) await press('results-home');
  await openLibrary(STATIONS_FILTER);
  await press('search-result-0');
  if (!await until(() => /** @type {any} */ (window).__integration.round5.route === 'station', null, 30_000)) throw new Error(`no station Preview, on ${await route()}`);
  const last = schedule.slots.length - 1;
  skewMs = skewInto(schedule, last, -20, Date.now());
  await press('preview-workout-cta');
  step('the last slot posts as a whole song', await waitPosts(5, 150_000), JSON.stringify(await sessionState()));
  step('the whole station run ends by itself', await until(() => /** @type {any} */ (window).__integration.state.mode === 'menu', null, 60_000), JSON.stringify(await sessionState()));
  const whole = posts[4] ?? {};
  step('its post is completed, not partial, from the start', whole.slot === last && whole.completed === true && whole.partial === false && whole.joinedAtSec === 0, JSON.stringify(whole));
  await sleep(3000);
  if (await ready('results-home', 10_000)) await press('results-home');

  await checkRecentAndTraffic();
}

/** Live row Preview buttons with their size, place and whether their centre is on screen. */
const rowPreviewParts = () => page.evaluate(prefix => {
  const x = /** @type {any} */ (window).__integration, m = x.menu, c = m.app.graphicsDevice.canvas, b = c.getBoundingClientRect();
  return [...x.round5.kit.items].filter(i => i.alive && !i.removing && i.key?.startsWith(prefix)).map(i => {
    const p = i.root.getPosition(), t = m.context.camera.camera.worldToScreen(p);
    const screen = { x: Math.round(b.left + t.x * b.width / c.width), y: Math.round(b.top + t.y * b.height / c.height) };
    return { key: i.key, w: i.w, h: i.h, position: { x: p.x, y: p.y, z: p.z }, screen, hidden: Boolean(i.hidden), disabled: Boolean(i.disabled || i.selectionDisabled || i.target?.disabled),
      onScreen: !i.hidden && i.show >= .99 && screen.x > 0 && screen.x < innerWidth && screen.y > 0 && screen.y < innerHeight };
  });
}, ROW_PREVIEW);
/** The first row Preview button on screen, scrolling the Playlist column down until one is (phones). */
async function visibleRowPreview(prefix) {
  for (let i = 0; i < 24; i++) {
    await sleep(700);
    const part = (await rowPreviewParts()).find(p => p.key.startsWith(prefix) && p.onScreen && !p.disabled);
    if (part) return part;
    const size = page.viewportSize() ?? { width: 1280, height: 720 };
    await page.mouse.move(size.width / 2, size.height * .7);
    await page.mouse.wheel(0, 120);
  }
}
/** --only songpreview, from the open station Preview: its rows' Preview button plays and stops the song
 * preview; the daily playlist's Preview is captured for a side-by-side size comparison. */
async function songPreview() {
  const geometry = {};
  const save = () => writeFileSync(path.join(outDir, 'songpreview-parts.json'), JSON.stringify(geometry, null, 1));
  const station = await visibleRowPreview(`${ROW_PREVIEW}slot:`);
  geometry.station = await rowPreviewParts(); save();
  await shot('station-preview-buttons');
  if (!step('station song rows have a Preview button', Boolean(station), station ? `${station.key} ${station.w}x${station.h}, ${geometry.station.length} buttons` : (await keys()).join(','))) return;
  await press(station.key);
  const playing = await until(() => { const w = /** @type {any} */ (window), a = w.__mediaElement; return a && !a.paused && a.currentTime > 0 && w.__mediaPlays.some(p => p.src.startsWith('https://cfcdn.beatsaver.com/')); }, null, 15_000);
  const plays = await page.evaluate(() => /** @type {any} */ (window).__mediaPlays);
  const slot = Number(station.key.slice(`${ROW_PREVIEW}slot:`.length).split(':')[0]);
  const url = `https://cfcdn.beatsaver.com/${schedule.slots[slot]?.versionHash}.mp3`;
  await shot('station-preview-playing');
  step('station song Preview plays its song preview', playing && mp3Requests.includes(url) && plays.at(-1)?.src === url, JSON.stringify({ url, plays, requests: mp3Requests }));
  await press(station.key);
  const paused = await until(src => { const w = /** @type {any} */ (window); return w.__mediaElement?.paused === true && w.__mediaPauses.some(p => p.src === src); }, url, 15_000);
  await shot('station-preview-stopped');
  step('pressing it again stops the song preview', paused, JSON.stringify(await page.evaluate(() => /** @type {any} */ (window).__mediaPauses)));
  // Home's daily playlist: it carries BeatSaver's published preview, so its row button is enabled.
  // (A playlist opened from the Library has no previewUrl, and its BeatSaver rows stay greyed.)
  if (PHONE) await press('v2-hamburger');
  await press('v2-nav-home');
  await press('v2-hero');
  if (!step('the daily playlist Preview opens', await until(() => /** @type {any} */ (window).__integration.round5.route === 'preview', null, 30_000), await route())) return;
  await sleep(3000);
  const row = await visibleRowPreview(`${ROW_PREVIEW}${BS_ID}`);
  geometry.playlist = await rowPreviewParts(); save();
  await shot('playlist-preview');
  step('the playlist BeatSaver row has an enabled Preview button', Boolean(row), row ? `${row.key} ${row.w}x${row.h}` : (await keys()).join(','));
  step('station and playlist row Preview buttons are the same size', Boolean(row) && row.w === station.w && row.h === station.h, `station ${station.w}x${station.h}, playlist ${row?.w}x${row?.h}`);
  // The same playlist opened from the Library Daily feed: its BeatSaver row learns the preview at Preview (4e0kw).
  await openLibrary(DAILY_FILTER);
  await press('search-result-0');
  if (step('the Library Daily playlist Preview opens', await until(() => /** @type {any} */ (window).__integration.round5.route === 'preview', null, 30_000), await route())) {
    await sleep(3000);
    const library = await visibleRowPreview(`${ROW_PREVIEW}${BS_ID}`);
    geometry.library = await rowPreviewParts(); save();
    await shot('library-playlist-preview');
    step('the Library-opened BeatSaver row has an enabled Preview button', Boolean(library), library ? `${library.key} ${library.w}x${library.h}` : (await keys()).join(','));
    if (library) {
      await press(library.key);
      const src = `https://cfcdn.beatsaver.com/${BS_HASH}.mp3`;
      const heard = await until(src => { const a = /** @type {any} */ (window).__mediaElement; return a?.src === src && !a.paused && a.currentTime > 0; }, src, 15_000) && mp3Requests.includes(src);
      step('the Library-opened BeatSaver row plays its song preview', heard, JSON.stringify({ plays: await page.evaluate(() => /** @type {any} */ (window).__mediaPlays.slice(-2)), requests: mp3Requests.slice(-2)}));
      await press(library.key);
    }
  }
  step('no page error', errors.length === 0, errors.slice(0, 5).join('; '));
  const others = [...blocked].filter(host => !(FLAT && host === MEDIAPIPE_TELEMETRY_HOST));
  step('no external request attempted', others.length === 0, others.join(', '));
}

try {
  await open();
  if (CALIBRATION) await calibrationRun();
  else {
  await setup();
  const song = await page.evaluate(async longTempo => {
    const w = /** @type {any} */ (window), game = w.__integration.game;
    const bytes = new Uint8Array(await (await fetch('__radio-e2e.zip')).arrayBuffer());
    if (longTempo) {
      await game.graph.authoring.importPackage(bytes);
      await game.refreshLibrary(undefined, { autoSelect: false });
    } else await game.importLocalZip(bytes);
    const collection = game.libraryView.collections.find(c => c.songName === (longTempo ? 'Silent Tempo' : 'Synthetic Two'));
    if (!collection) return null;
    const packageId = game.libraryView.selectedCollectionId === collection.collectionId ? game.libraryView.selectedPackageId : collection.difficulties[0].packageId;
    return { collectionId: collection.collectionId, packageId, title: collection.songName };
  }, LONG_TEMPO);
  if (!step(LONG_TEMPO ? 'silent converted package imports locally' : 'silent ZIP imports locally', Boolean(song), JSON.stringify(song))) throw new Error('no imported song');
  if (ONEHAND) await oneHandRun(song);
  else if (only === 'regular') await regularRun(song);
  else {
    await openLibrary(STATIONS_FILTER);
    await page.evaluate(selection => /** @type {any} */ (window).__integration.stations.useLibrarySong(selection), song);
    await press('search-result-0');
    if (!await until(() => /** @type {any} */ (window).__integration.round5.route === 'station', null, 30_000)) throw new Error(`no station Preview, on ${await route()}`);
    await sleep(2000); await shot('station-preview');

    await page.evaluate(selection => { /** @type {any} */ (window).__radioSong = selection; }, song);
    await (SONGPREVIEW ? songPreview() : QUIT_ONLY ? quitOnly() : only === 'longpause' ? longPauseRun() : only === 'lockstep' ? lockStepRun() : fullRun());
  }
  }
} catch (error) {
  step('run completed', false, error instanceof Error ? error.message : String(error));
  await shot('failure');
} finally {
  await saveFrames();
  const samples = await page.evaluate(() => /** @type {any} */ (window).__radio).catch(() => null);
  writeFileSync(path.join(outDir, 'result.json'), JSON.stringify({ results, posts, api: apiLog, blockedHosts: [...blocked], bad, errors, radio: samples }, null, 1));
  console.log('blocked hosts:', [...blocked].join(', ') || 'none');
  console.log('evidence:', outDir);
  await browser.close().catch(() => {});
  if (!targetUrl) server.close();
}
process.exit(results.length && results.every(r => r.pass) ? 0 : 1);
