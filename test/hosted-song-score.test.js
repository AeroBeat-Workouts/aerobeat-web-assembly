import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { workoutGrade } from '@aerobeat/web-ui/screens';
import { completedWorkout, hostedSongStats, songAwards } from '../src/integration/workout-result.js';
import { appliedScoreModifiers, hostedSongScore } from '../src/integration/hosted-song-score.js';
import { songPlayEvent, xrInput } from '../src/athlete-adaptive.js';
import { songActivity } from '../src/activity-calories.js';
import { activeWorkoutHand } from '../src/workout-modifiers.js';

const packages = [
  { packageId: 'easy', scoreMetadata: {
    xr: { forward: 3, selected: 2, forwardMs: [5, 10, 15], selectedMs: [5, 6] },
    camera: { forward: 3, selected: 3 },
  } },
  { packageId: 'hard', scoreMetadata: {
    xr: { forward: 4, selected: 2, forwardMs: [1, 10, 10, 18], selectedMs: [1, 10] },
  } },
];
const gameplay = {
  session: { state: 'completed', purpose: 'play', packageId: 'easy', timelinePositionMs: 90000 }, judgements: [],
  scorePartitions: [{ score: 60, rulesetId: 'flow_colliders_v1' }, { score: 40, rulesetId: 'boxing_collider_vr_v1' }],
};

test('Auto counts both sides of committed seams, assigning simultaneous targets to the incoming chart', () => {
  const swapped = { ...gameplay, chartSwaps: [{ switchAtMs: 10, toPackageId: 'hard' }] };
  assert.deepEqual(hostedSongScore(swapped, packages, 'xr'), { score: 133, songRankable: true, countsValid: true });
  assert.deepEqual(appliedScoreModifiers(swapped, packages, 'xr', { speed: 1.25, ghostNotes: true }),
    { speed: 1.25, ghostNotes: true, earlySpawn: 'off', removedObstacles: false, removedFlowBombs: false });
  assert.equal(appliedScoreModifiers(swapped, packages, 'camera'), null);
  assert.deepEqual(hostedSongScore(swapped, packages, 'camera'), { score: 100, songRankable: false, countsValid: false });
});

test('Early Spawn scales normalized points but not the unrankable fallback', () => {
  for (const [earlySpawn, tier, score] of [
    ['off', 'off', 150], ['half', 'half', 143], ['full', 'full', 135], [false, 'off', 150], [true, 'full', 135],
  ]) {
    const modifiers = { earlySpawn };
    assert.deepEqual(hostedSongScore(gameplay, packages, 'xr', modifiers), { score, songRankable: true, countsValid: true });
    assert.deepEqual(hostedSongScore(gameplay, [], 'xr', modifiers), { score: 100, songRankable: false, countsValid: false });
    assert.equal(appliedScoreModifiers(gameplay, packages, 'xr', modifiers).earlySpawn, tier);
    assert.equal(appliedScoreModifiers(gameplay, [], 'xr', modifiers), null);
  }
});

test('only applied partition modifiers affect the active input and Mix sum', () => {
  const choices = { speed: 1.25, ghostNotes: true, noBombs: true, noObstacles: true };
  assert.equal(hostedSongScore(gameplay, packages, 'camera', choices).score, 119);
  const active = { ...gameplay, scorePartitions: gameplay.scorePartitions.map(part => ({ ...part, modifierIds: ['no_obstacles', 'no_bombs'] })) };
  const song = { timing: { anchorMs: 0, tempoSegments: [{ startBeat: 0, bpm: 120 }], stopSegments: [], timeSignatureSegments: [{ startBeat: 0, numerator: 4, denominator: 4 }] } };
  const withHazards = beats => [{ ...packages[0], package: { song, charts: [{ mode: 'flow', beats }] } }, packages[1]];
  assert.equal(hostedSongScore(active, withHazards([{ type: 'note', start: 0 }]), 'xr', choices).score, 179);
  const charts = withHazards([{ type: 'bomb', start: 1 }, { type: 'obstacle', start: 2 }]);
  assert.equal(hostedSongScore(active, charts, 'xr', choices).score, 156);
  const annotations = { durationMs: 30000, plans: [{ variant: 'mixed', initialState: { mode: 'flow' }, transitions: [{ cutTimeMs: 1000, state: { mode: 'boxing' } }] }] };
  assert.equal(hostedSongScore(active, charts, 'xr', choices, { mode: 'mixed', annotations }).score, 164);
  const swapped = { ...active, chartSwaps: [{ switchAtMs: 10, toPackageId: 'hard' }] };
  assert.equal(hostedSongScore(swapped, charts, 'xr', choices).score, 159);
});

test('p6dfq: a BeatSaver original scores against the AeroBeat forward count and never its own', () => {
  const original = [{ packageId: 'easy', scoreMetadata: { xr: { forward: 2, selected: 2, aerobeatForward: 3 } } }];
  // 100 raw x AeroBeat forward 3 / selected 2, rounded once.
  assert.deepEqual(hostedSongScore(gameplay, original, 'xr', {}, { charts: 'beatsaver' }), { score: 150, songRankable: true, countsValid: true });
  // The AeroBeat chart itself keeps its own forward count.
  assert.deepEqual(hostedSongScore(gameplay, original, 'xr', {}, { charts: 'aerobeat' }), { score: 100, songRankable: true, countsValid: true });
  for (const aerobeatForward of [undefined, 0, -3, 2.5, '3']) {
    const missing = [{ packageId: 'easy', scoreMetadata: { xr: { forward: 2, selected: 2, aerobeatForward } } }];
    assert.deepEqual(hostedSongScore(gameplay, missing, 'xr', {}, { charts: 'beatsaver' }), { score: 100, songRankable: false, countsValid: false });
    assert.equal(appliedScoreModifiers(gameplay, missing, 'xr', {}, { charts: 'beatsaver' }), null);
  }
  const swapped = { ...gameplay, chartSwaps: [{ switchAtMs: 10, toPackageId: 'easy' }] };
  assert.equal(hostedSongScore(swapped, original, 'xr', {}, { charts: 'beatsaver' }).countsValid, false);
});

const loggedErrors = [];
const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const methods = source.slice(source.indexOf('  finishAdaptiveSong(reason) {'), source.indexOf('  /** Host playlist option for the next Play'));
const end = source.slice(source.indexOf('  endHostedPlay(reason ='), source.indexOf('  /** The PlayCanvas module'));
const Native = vm.runInNewContext(`class Native { ${methods} ${end} }; Native`, {
  hostedSongScore, appliedScoreModifiers, activeWorkoutHand, crypto, songPlayEvent, activityXrInput: xrInput, CustomEvent,
  console: { ...console, error: (...args) => loggedErrors.push(args.join(' ')) },
  libraryPackageTarget: () => ({ difficultyId: 'Easy' }), difficultyLevels: { Easy: 2 }, songActivity, hostedSongStats, songAwards, workoutGrade, songBoardFacts: (...args) => songBoardFacts(...args),
  recordAdaptiveSong: (_store, _plan, finished) => finished.counted ? { counted: true, ratingKey: 'flow-vr', songSeconds: 90, accuracy: 90, avgStars: 3, rating: { before: 1, after: 2 } } : { counted: false },
});
function finish({ metadata = packages, signedIn = true, eligible = true, adaptive = true, counted = true, throws = false, standalone, selectedVariant, kneePlans, provider, chartSwaps, songFever, hazardOutcomes, mixed = false, scorePartitions = gameplay.scorePartitions, run, reason = 'completed', xrMode, charts } = {}) {
  const posts = [], game = new Native();
  if (charts) game.setSongCharts(charts);
  game.setSongLeaderboard(eligible ? { id: '570', provider, context: 'workout', ...standalone, ...run } : null);
  Object.assign(game, {
    authoredTransitionSelection: mixed ? { mode: 'mixed' } : undefined,
    songFever,
    graph: { gameplay: { getSnapshot: () => ({ ...gameplay, scorePartitions, selectedVariant, chartSwaps, hazardOutcomes }) }, content: {
      getSnapshot: () => ({ resolvedEvents: [], lineage: { sourceId: '570' } }), getMusicalVariants: () => ({ kneePlans }),
    } },
    activeSessionSetup: { kneeStrikesEnabled: Boolean(kneePlans) },
    activeMemorySongFamily: { bundle: { packages: metadata } }, sessionInputKind: 'xr', sessionXrMode: xrMode, hostedVr: {},
    adaptiveRun: adaptive ? { plan: {}, finish: () => { if (throws) throw new Error('rating store'); return { counted }; } } : null, songLeaderboard: game.nextSongLeaderboard, songCharts: game.nextSongCharts,
    athleteApi: signedIn ? { postPlay: async event => posts.push(event) } : null,
  });
  game.finishAdaptiveSong(reason); // adaptive frame
  game.finishAdaptiveSong(reason); // hosted retirement
  return { posts, game };
}

test('base Boxing uses its input schedule while selected Boxing and Mix keep the selected totals', () => {
  const selectedVariant = { mode: 'boxing' };
  const metadata = [{ package: { packageId: 'easy' }, scoreMetadata: {
    ...packages[0].scoreMetadata, boxing: { xr: { forward: 3, selected: 4 } },
  } }];
  assert.equal(finish({ metadata, selectedVariant }).game.songAward.score, 75);
  assert.equal(finish({ metadata, selectedVariant: { mode: 'flow' } }).game.songAward.score, 150);
  assert.equal(finish({ selectedVariant }).game.songAward.score, 150);
  assert.equal(hostedSongScore(gameplay, metadata, 'camera', {}, selectedVariant).songRankable, false);
});

test('host replaces both-hand knees with the chosen singleton and requires its plan', () => {
  const selectedVariant = { mode: 'flow', modifierIds: ['one_handed_right'] };
  const metadata = [{ packageId: 'easy', scoreMetadata: { xr: { forward: 3, selected: 5, kneeMs: [5, 10] } } }];
  const kneePlans = [{ hands: ['left'], cues: [] }, { hands: ['right'], cues: [{ phases: { contactMs: 7 } }] }];
  assert.equal(finish({ metadata, selectedVariant, kneePlans }).posts[0].score.points, 75);
  assert.equal(finish({ metadata, selectedVariant, kneePlans: [] }).game.songAward.songRankable, false);
  assert.equal(finish({ metadata, kneePlans }).game.songAward.score, 60);
});

test('Auto replaces knees once across a seam without removing simultaneous non-knee targets', () => {
  const swapped = { ...gameplay, chartSwaps: [{ switchAtMs: 10, toPackageId: 'hard' }] };
  const metadata = packages.map(({ packageId, scoreMetadata: { xr } }) => ({ package: { packageId }, scoreMetadata: {
    xr: { ...xr, selected: 4, selectedMs: [...xr.selectedMs, 5, 10], kneeMs: [5, 10] },
  } }));
  assert.deepEqual(hostedSongScore(swapped, metadata, 'xr', {}, { singletonKneeMs: [10] }), { score: 100, songRankable: true, countsValid: true });
});

test('one authenticated completed song, one pending post, unique per play, no mixed API mode', async () => {
  const { posts, game } = finish();
  await game.songPost.pending;
  assert.equal(posts.length, 1);
  const [event] = posts;
  assert.equal(event.kind, 'song_play');
  assert.equal(event.mode, 'flow');
  assert.equal(event.song, 'beatsaver:570');
  const created = finish({ provider: 'aerobeat' }).posts[0];
  assert.equal(created.song, 'aerobeat:570');
  assert.equal(created.leaderboard.id, event.leaderboard.id);
  assert.equal(event.context, 'workout');
  assert.equal(event.completed, true);
  assert.equal(event.partial, false);
  assert.equal(event.leaderboard.id, '570');
  assert.equal(event.score.points, 150);
  assert.equal(event.score.points, game.songAward.score);
  assert.notEqual(event.completionId, finish().posts[0].completionId);
  const fixed = finish({ adaptive: false });
  assert.equal(fixed.posts.length, 1);
  assert.equal(fixed.posts[0].score.points, 150);
  assert.equal(fixed.posts[0].mode, undefined);
});

test('kp69: a song played in an AR session posts input ar; VR and unknown post vr', async () => {
  for (const [xrMode, input] of [['ar', 'ar'], ['vr', 'vr'], [undefined, 'vr']]) {
    const { posts, game } = finish({ xrMode });
    await game.songPost.pending;
    assert.equal(posts[0].input, input, String(xrMode));
  }
});

test('6tcm: each new run resets the XR session mode to the session presenting now, or none', () => {
  const start = source.slice(source.indexOf('this.sessionInputKind = xrInput ? "xr" : "camera";'));
  assert.match(start.slice(0, 400), /this\.sessionXrMode = xrInput \? this\.xrPresentation\?\.xrMode \?\? null : null;/);
  // The XR end handler keeps it, so a song interrupted by the session's end still posts as played in that session.
  const onEnd = source.slice(source.indexOf('onEnd: () => {'), source.indexOf('onEnd: () => {') + 3000);
  assert.doesNotMatch(onEnd, /sessionXrMode =/);
});

test('standalone workouts post one playlist-of-one completion with a bare leaderboard ID', () => {
  for (const provider of ['beatsaver', 'aerobeat']) {
    const song = `${provider}:570`;
    const standalone = { song, playlist: song, completionId: `run-${provider}` };
    for (const adaptive of [true, false]) {
      const { posts } = finish({ provider, standalone, adaptive });
      assert.equal(posts.length, 1);
      const [event] = posts;
      assert.equal(event.kind, 'song_play');
      assert.equal(event.song, song);
      assert.equal(event.playlist, song);
      assert.equal(event.completionId, standalone.completionId);
      assert.equal(event.context, 'workout');
      assert.equal(event.completed, true);
      assert.equal(event.partial, false);
      assert.equal(event.leaderboard.id, '570');
    }
    assert.equal(finish({ provider, standalone, signedIn: false }).posts.length, 0);
    assert.equal(finish({ provider }).posts[0].playlist, undefined);
  }
});

test('private standalone Mix completions retain activity without leaderboard feedback', async () => {
  const song = 'aerobeat:570';
  const scorePartitions = [{ ...gameplay.scorePartitions[0], hits: 60 }, gameplay.scorePartitions[1]];
  for (const adaptive of [true, false]) {
    for (const rankable of [true, false]) {
      const standalone = { song, playlist: song, completionId: 'private-570', rankable };
      const { posts, game } = finish({ adaptive, mixed: true, standalone, scorePartitions, metadata: rankable ? [] : packages });
      const summary = await hostedSummary(game);
      assert.equal(posts.length, 1);
      const [event] = posts;
      assert.equal(event.kind, 'song_play');
      assert.equal(event.song, song);
      assert.equal(event.playlist, song);
      assert.equal(event.completionId, standalone.completionId);
      assert.equal(event.context, 'workout');
      assert.equal(event.completed, true);
      assert.equal(event.partial, false);
      assert.equal(event.durationSec, 90);
      assert.equal(event.calories, 4.9);
      assert.equal(event.mode, adaptive ? 'flow' : undefined);
      assert.equal('leaderboard' in event, false);
      assert.equal(summary.songRankable, false);
      assert.equal(summary.songPost.pending, game.songPost.pending);
    }
  }
});

async function hostedSummary(game) {
  let summary;
  game.graph.renderer = {};
  Object.assign(game, { hostedContinuationFeedback: {}, reconcileTerminalServices() {}, releaseHostedVr() {},
    dispatchEvent(event) { summary = event.detail.summary; } });
  await game.endHostedPlay('completed');
  return summary;
}

test('completed fixed and Auto posts use the song Results grade, accuracy and measured Fever only', async () => {
  const scorePartitions = gameplay.scorePartitions.map(part => ({ ...part, hits: 4, misses: 0, maxCombo: 4 }));
  for (const adaptive of [false, true]) {
    for (const [feverIntervals, expectedFever] of [
      [null, undefined], [[], false], [[[0, .49]], false], [[[0, .5]], true],
    ]) {
      let finishes = 0;
      const songFever = { finish() { finishes++; return { feverIntervals }; } };
      const { game, posts } = finish({ adaptive, scorePartitions, songFever,
        hazardOutcomes: [{ kind: 'wall', result: 'contact' }] });
      const summary = await hostedSummary(game);
      const [event] = posts;
      assert.equal(finishes, 1);
      assert.equal(event.score.grade, 'A+');
      assert.equal(event.score.accuracy, 100);
      assert.equal(event.score.points, summary.score);
      assert.equal('feverKept' in event.score, feverIntervals !== null);
      assert.equal(event.score.feverKept, expectedFever);
      assert.equal(summary.awards.feverKept, event.score.feverKept);
      if (adaptive) {
        assert.equal(event.accuracy, 90); // Athlete rating is independent of Results.
        assert.equal(event.score.combo, 4);
      }
    }
    const unjudged = finish({ adaptive }).posts[0].score;
    assert.equal('grade' in unjudged, false);
    assert.equal('feverKept' in unjudged, false);
  }
});

test('hosted Results grade every judged target across Mix partitions and preserve Flow alone', async () => {
  const flow = { ...gameplay.scorePartitions[0], hits: 59, misses: 23 };
  const boxing = { ...gameplay.scorePartitions[1], hits: 28, misses: 123 };
  const map = { songName: 'Pulse' };
  for (const [scorePartitions, hits, misses, grade] of [[[flow], 59, 23, 'C'], [[flow, boxing], 87, 146, 'E']]) {
    const { game } = finish({ scorePartitions, mixed: scorePartitions.length > 1 });
    const summary = await hostedSummary(game);
    const result = completedWorkout({ purpose: 'play', playlist: { maps: [map] }, queue: [map],
      songs: [{ ...summary, index: 0, end: 'completed', map, timelinePositionMs: 90000 }] }, workoutGrade);
    assert.deepEqual([result.hits, result.misses, result.grade], [hits, misses, grade]);
    assert.equal(result.songs[0].accuracy, 100 * hits / (hits + misses));
    assert.equal(game.lastAthletePlayEvent.score.accuracy, result.songs[0].accuracy);
    assert.equal(game.lastAthletePlayEvent.score.grade, result.songs[0].grade);
  }
});

test('Auto Mix retirement, next countdown and pending activity share one rounded result', async () => {
  const { game, posts } = finish({ mixed: true, selectedVariant: { mode: 'boxing' },
    chartSwaps: [{ switchAtMs: 10, toPackageId: 'hard' }] });
  const summary = await hostedSummary(game);
  assert.equal(posts.length, 1);
  assert.equal(summary.score, 133); // (60 Flow + 40 Boxing) × 4 forward / 3 selected
  assert.equal(posts[0].leaderboard.id, '570');
  assert.equal(posts[0].mode, 'flow');
  assert.equal(summary.score, posts[0].score.points);
  assert.equal(summary.score, game.hostedContinuationFeedback.score);
  assert.equal(summary.songPost.pending, game.songPost.pending);
  assert.equal(summary.missingScore, false);
});

test('every song_play of a host run names its run and playlist; the song finish keeps its own completionId', () => {
  const run = { runId: 'run-77', runPlaylist: 'daily-1' };
  for (const adaptive of [true, false]) {
    const [ranked] = finish({ adaptive, run }).posts;
    assert.equal(ranked.runId, 'run-77');
    assert.equal(ranked.playlist, 'daily-1');
    assert.equal(ranked.leaderboard.id, '570');
    assert.equal(typeof ranked.completionId, 'string');
    assert.notEqual(ranked.completionId, 'run-77', 'song board dedupes per song finish, not per run');
    assert.notEqual(ranked.completionId, finish({ adaptive, run }).posts[0].completionId);
  }
  const [stopped] = finish({ run, reason: 'stopped' }).posts;
  assert.equal(stopped.completed, false);
  assert.equal(stopped.runId, 'run-77');
  assert.equal(stopped.playlist, 'daily-1');
  assert.equal('completionId' in stopped, false);
  // A standalone playlist-of-one keeps its own playlist and completionId.
  const song = 'beatsaver:570';
  const [single] = finish({ run, standalone: { song, playlist: song, completionId: 'one-570' } }).posts;
  assert.deepEqual([single.playlist, single.completionId, single.runId], [song, 'one-570', 'run-77']);
  // Without run fields nothing changes.
  for (const reason of ['completed', 'stopped']) {
    const [plain] = finish({ reason }).posts;
    assert.equal('runId' in plain, false);
    assert.equal('playlist' in plain, false);
  }
  assert.equal('runId' in finish({ run: { runId: '' } }).game.nextSongLeaderboard, false);
});

const boardFactsSource = source.slice(source.indexOf('function songBoardFacts('), source.indexOf('function libraryPackageTarget('));
const levels = { Easy: 2, Normal: 3, Hard: 4, Expert: 5, ExpertPlus: 6 };
const songBoardFacts = vm.runInNewContext(`${boardFactsSource}; songBoardFacts`, { difficultyLevels: levels, Object, Number,
  libraryPackageTarget: (_collections, packageId) => ({ easy: { difficultyId: 'Easy' }, hard: { difficultyId: 'Hard' } })[packageId] ?? null });

test('enm7: a catalog playlist song_play carries its played mode, served level and chart source', () => {
  const run = { runId: 'run-77', runPlaylist: 'daily-1' };
  for (const [adaptive, reason] of [[true, 'completed'], [false, 'completed'], [true, 'stopped']]) {
    const [post] = finish({ adaptive, reason, run: { ...run, boardFacts: { mode: 'boxing', provider: 'aerobeat' } } }).posts;
    assert.deepEqual({ ...post.board }, { mode: 'boxing', difficulty: 1, provider: 'aerobeat' }, `${adaptive} ${reason}`);
  }
  // Auto: the level actually served is the last chart switched to.
  const [swapped] = finish({ run: { ...run, boardFacts: { mode: 'flow', provider: 'beatsaver' } }, chartSwaps: [{ switchAtMs: 10, toPackageId: 'hard' }] }).posts;
  assert.deepEqual({ ...swapped.board }, { mode: 'flow', difficulty: 3, provider: 'beatsaver' });
  // Any unknown fact, or a run outside a catalog playlist, sends no board.
  for (const boardFacts of [{ mode: 'mixed', provider: 'aerobeat' }, { mode: 'flow' }, { provider: 'aerobeat' }]) {
    assert.equal('board' in finish({ run: { ...run, boardFacts } }).posts[0], false);
  }
  assert.equal('board' in finish({ run: { runId: 'run-77', boardFacts: { mode: 'flow', provider: 'aerobeat' } } }).posts[0], false);
  assert.equal('board' in finish({ run }).posts[0], false);
  assert.equal(songBoardFacts({ mode: 'flow', provider: 'aerobeat' }, { session: { packageId: 'unknown' } }, []), null);
});

test('enm7: Workout passes the played mode and chart source only for catalog playlist runs', async () => {
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const start = app.indexOf('async function playLibrarySong(');
  const boards = [];
  const charts = [];
  const game = { setSongLeaderboard: board => boards.push(board), setSongCharts: value => charts.push(value), async playInHosted() {} };
  const play = vm.runInNewContext(`${app.slice(start, app.indexOf('\n/** @param {{collectionId:', start))}\nplayLibrarySong`, {
    game, songBoard: (_playlist, map) => ({ id: map.id }), applyRunAuthoredSelection: async () => {}, auth: { athlete: { athleteId: 'a' } },
    isApiPlaylist: playlist => playlist.source === 'aerobeat-api', dataAccountId: () => 'a', vertical: {}, menu: { app: {}, context: { camera: {} }, rig: {}, theme: {} },
  });
  const map = { id: '570', provider: 'beatsaver' };
  const run = (source, extra = {}) => ({ map, playlist: { id: 'daily-1', source, maps: [map] }, purpose: 'play', calorieOwner: 'a',
    completionId: 'run-77', workoutOwner: 'a', xr: false, recipe: { musicalVariants: { mode: 'boxing' } }, ...extra });
  const options = { onProgress() {} };
  for (const [source, chartSource, expected] of [['aerobeat-api', 'aerobeat', { mode: 'boxing', provider: 'aerobeat' }], ['beatsaver-search', 'aerobeat', undefined]]) {
    boards.length = 0;
    await play(run(source), { collectionId: '570', packageId: 'easy' }, options, () => {}, undefined, chartSource);
    assert.deepEqual(boards[0]?.boardFacts && { ...boards[0].boardFacts }, expected, source);
  }
  // p6dfq: a BeatSaver original posts on the AeroBeat board and tells the game which counts it played.
  boards.length = 0; charts.length = 0;
  await play(run('aerobeat-api'), { collectionId: '570', packageId: 'easy' }, options, () => {}, undefined, 'beatsaver');
  assert.deepEqual({ ...boards[0].boardFacts }, { mode: 'boxing', provider: 'aerobeat' });
  assert.deepEqual(charts, ['beatsaver']);
});

test('a completed fixed track without ranking metadata records private history once', () => {
  const { game, posts } = finish({ adaptive: false, metadata: [], scorePartitions: gameplay.scorePartitions.map(p => ({ ...p, score: 0 })) });
  assert.equal(posts.length, 1);
  assert.equal(posts[0].song, 'beatsaver:570');
  assert.equal(posts[0].completed, true);
  assert.equal(posts[0].score.points, 0);
  assert.equal(posts[0].leaderboard, undefined);
  assert.equal(posts[0].playlist, undefined);
  assert.equal(game.songPost.id, '570');
  assert.equal(finish({ adaptive: false, metadata: [], eligible: false }).posts.length, 0);
});

test('z4vuv: every finished workout song posts one completed play with a completion ID, ranked or not', () => {
  for (const [label, options] of [['fixed, no score counts', { adaptive: false, metadata: [] }], ['adaptive not counted', { counted: false }],
    ['adaptive not counted, no score counts', { counted: false, metadata: [] }], ['adaptive counted, no score counts', { metadata: [] }],
    ['adaptive run throws', { throws: true }]]) {
    const { posts } = finish(options);
    assert.equal(posts.length, 1, label);
    assert.equal(posts[0].song, 'beatsaver:570', label);
    assert.equal(posts[0].completed, true, label);
    assert.equal(posts[0].partial, false, label);
    assert.equal(posts[0].context, 'workout', label);
    assert.match(posts[0].completionId, /^[A-Za-z0-9_.:-]{1,128}$/, label);
    assert.equal(posts[0].leaderboard?.id, options.metadata ? undefined : '570', label);
  }
  assert.equal(finish({ counted: false, signedIn: false }).posts.length, 0);
  assert.equal(finish({ counted: false, reason: 'stopped' }).posts.length, 0);
  const ranked = finish().posts;
  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].leaderboard.id, '570');
});

test('guest, unranked and metadata-free plays retain normal results without a song entry', () => {
  assert.equal(finish({ signedIn: false }).posts.length, 0);
  assert.equal(finish({ eligible: false }).posts[0].leaderboard, undefined);
  const { game, posts } = finish({ metadata: [] });
  assert.equal(game.songAward.songRankable, false);
  assert.equal(posts[0].score.points, 100);
  assert.equal(posts[0].leaderboard, undefined);
});

const stationBits = readFileSync(new URL('../src/live-entry.js', import.meta.url), 'utf8');
const Station = vm.runInNewContext(`${stationBits.slice(stationBits.indexOf('export function livePartialJoinMs')).replaceAll('export ', '')}
  class Station { ${methods} }; Station`, { console, songActivity, recordAdaptiveSong: (_s, _p, finished) => ({ counted: finished.counted }) });
function quit({ atMs, live, joined, counted = false, adaptive = true, state = 'playing', reason = 'stopped', judgements = [{}] }) {
  const posts = [], game = new Station();
  Object.assign(game, { radioSlot: { stationId: 'otaku-arena', slot: 431, stationDate: '2026-12-23', song: 'beatsaver:7606' }, songPost: null, livePartialPosted: false,
    athleteApi: { postPlay: async event => posts.push(event) }, sessionInputKind: 'camera', stationFollow: { whole: !joined }, lifecycle: 'idle',
    adaptiveRun: adaptive ? { plan: {}, finish: () => ({ counted }) } : null, postAthletePlay() {},
    graph: { gameplay: { getSnapshot: () => ({ session: { state, purpose: 'play', timelinePositionMs: atMs }, judgements, scorePartitions: [{ score: 7 }],
      ...(live && { live: { joinedAtMs: joined ?? null } }) }) } } });
  game.finishAdaptiveSong(reason);
  game.finishAdaptiveSong(reason); // hosted teardown, then stop()
  return posts.map(p => [p.partial, p.completed, p.joinedAtSec, p.durationSec, p.context]);
}
test('a station song stopped before its end posts one partial play with its played time', () => {
  const whole = [[true, false, 0, 80, 'radio']];
  assert.deepEqual(quit({ atMs: 80_000, live: true }), whole);
  assert.deepEqual(quit({ atMs: 80_000, live: false, adaptive: false }), whole);
  assert.deepEqual(quit({ atMs: 80_000, live: true, reason: 'restart' }), whole);
  assert.deepEqual(quit({ atMs: 31_000, live: true, joined: 11_000 }), [[true, false, 11, 20, 'radio']], 'live join under a minute');
  assert.deepEqual(quit({ atMs: 8_000, live: true, judgements: [] }), [[true, false, 0, 8, 'radio']], 'before the first judged note');
  assert.deepEqual(quit({ atMs: 0, live: false }), []);
  assert.deepEqual(quit({ atMs: 80_000, live: false, state: 'completed' }), []);
});

test('p6dfq: the host scores the chart it played, keeps count validity apart from the standalone board, and logs bad counts', () => {
  const original = [{ packageId: 'easy', scoreMetadata: { xr: { forward: 2, selected: 2, aerobeatForward: 3 } } }];
  loggedErrors.length = 0;
  assert.equal(finish({ metadata: original, charts: 'beatsaver' }).game.songAward.score, 150);
  assert.equal(finish({ metadata: original }).game.songAward.score, 100);
  // A standalone song board that cannot rank does not make normalized counts invalid.
  const unranked = finish({ metadata: original, charts: 'beatsaver', standalone: { rankable: false } });
  assert.equal(unranked.posts[0].leaderboard, undefined);
  assert.equal(unranked.game.songAward.countsValid, true);
  assert.equal(loggedErrors.length, 0);
  // Missing reference: raw points still post for credit, unranked, and the content bug is logged.
  const missing = finish({ metadata: [{ packageId: 'easy', scoreMetadata: { xr: { forward: 2, selected: 2 } } }], charts: 'beatsaver' });
  assert.equal(missing.game.songAward.countsValid, false);
  assert.equal(missing.posts[0].score.points, 100);
  assert.equal(missing.posts[0].leaderboard, undefined);
  assert.equal(loggedErrors.length, 1);
  assert.match(loggedErrors[0], /Song score counts unavailable/);
  assert.match(loggedErrors[0], /"charts":"beatsaver"/);
});
