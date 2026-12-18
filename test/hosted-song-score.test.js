import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { hostedSongScore } from '../src/integration/hosted-song-score.js';
import { songPlayEvent } from '../src/athlete-adaptive.js';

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
  session: { state: 'completed', purpose: 'play', packageId: 'easy' }, judgements: [],
  scorePartitions: [{ score: 60, rulesetId: 'flow_colliders_v1' }, { score: 40, rulesetId: 'boxing_collider_vr_v1' }],
};

test('Auto counts both sides of committed seams, assigning simultaneous targets to the incoming chart', () => {
  const swapped = { ...gameplay, chartSwaps: [{ switchAtMs: 10, toPackageId: 'hard' }] };
  assert.deepEqual(hostedSongScore(swapped, packages, 'xr'), { score: 133, songRankable: true });
  assert.deepEqual(hostedSongScore(swapped, packages, 'camera'), { score: 100, songRankable: false });
});

test('only applied partition modifiers affect the active input and Mix sum', () => {
  const choices = { speed: 1.25, ghostNotes: true, noBombs: true, noObstacles: true };
  assert.equal(hostedSongScore(gameplay, packages, 'camera', choices).score, 119);
  const active = { ...gameplay, scorePartitions: gameplay.scorePartitions.map(part => ({ ...part, modifierIds: ['no_obstacles', 'no_bombs'] })) };
  assert.equal(hostedSongScore(active, packages, 'xr', choices).score, 156);
});

const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const methods = source.slice(source.indexOf('  finishAdaptiveSong(reason) {'), source.indexOf('  /** Host playlist option for the next Play'));
const end = source.slice(source.indexOf('  endHostedPlay(reason ='), source.indexOf('  /** The PlayCanvas module'));
const Native = vm.runInNewContext(`class Native { ${methods} ${end} }; Native`, {
  hostedSongScore, crypto, songPlayEvent, console, CustomEvent,
  libraryPackageTarget: () => ({ difficultyId: 'Easy' }), difficultyLevels: { Easy: 2 }, songActivity: () => ({}),
  recordAdaptiveSong: () => ({ counted: true, ratingKey: 'flow-vr', songSeconds: 90, accuracy: 90, avgStars: 3, rating: { before: 1, after: 2 } }),
});
function finish({ metadata = packages, signedIn = true, eligible = true, adaptive = true } = {}) {
  const posts = [], game = new Native();
  game.setSongLeaderboard(eligible ? { id: '570', context: 'workout' } : null);
  Object.assign(game, {
    graph: { gameplay: { getSnapshot: () => gameplay }, content: { getSnapshot: () => ({ resolvedEvents: [], lineage: { sourceId: '570' } }) } },
    activeMemorySongFamily: { bundle: { packages: metadata } }, sessionInputKind: 'xr', hostedVr: {},
    adaptiveRun: adaptive ? { plan: {}, finish: () => ({ counted: true }) } : null, songLeaderboard: game.nextSongLeaderboard,
    athleteApi: signedIn ? { postPlay: async event => posts.push(event) } : null,
  });
  game.finishAdaptiveSong('completed'); // adaptive frame
  game.finishAdaptiveSong('completed'); // hosted retirement
  return { posts, game };
}

test('one authenticated completed song, one pending post, unique per play, no mixed API mode', async () => {
  const { posts, game } = finish();
  await game.songPost.pending;
  assert.equal(posts.length, 1);
  const [event] = posts;
  assert.equal(event.kind, 'song_play');
  assert.equal(event.mode, 'flow');
  assert.equal(event.song, 'beatsaver:570');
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

test('hosted retirement, next countdown and pending activity all share the same result', async () => {
  const { game, posts } = finish();
  let summary;
  game.graph.renderer = {};
  Object.assign(game, { hostedContinuationFeedback: {}, reconcileTerminalServices() {}, releaseHostedVr() {},
    dispatchEvent(event) { summary = event.detail.summary; } });
  await game.endHostedPlay('completed');
  assert.equal(posts.length, 1);
  assert.equal(summary.score, posts[0].score.points);
  assert.equal(summary.score, game.hostedContinuationFeedback.score);
  assert.equal(summary.songPost.pending, game.songPost.pending);
  assert.equal(summary.missingScore, false);
});

test('guest, unranked and metadata-free plays retain normal results without a song entry', () => {
  assert.equal(finish({ signedIn: false }).posts.length, 0);
  assert.equal(finish({ eligible: false }).posts[0].leaderboard, undefined);
  const { game, posts } = finish({ metadata: [] });
  assert.equal(game.songAward.songRankable, false);
  assert.equal(posts[0].score.points, 100);
  assert.equal(posts[0].leaderboard, undefined);
});
