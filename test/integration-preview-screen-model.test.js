// @ts-check
// Root facts only. Actual disabled-hover acceptance requires the public supplier.
import test from 'node:test';
import assert from 'node:assert/strict';
import { previewScreenModel } from '../src/integration/preview-screen-model.js';

import { toMenuPlaylist } from '../src/integration/api-content.js';
import { previewQueue, shufflePreview } from '../src/integration/preview-order.js';
import { videoPreference } from '../src/integration/video-preference.js';

test('Video defaults on, is free and persists separately for each athlete and guest', () => {
  const data = new Map();
  const storage = { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) };
  const prefs = videoPreference(storage);
  const row = video => previewScreenModel({ playlist: { maps: [] }, imageFor: () => null, modifiers: {}, paid: false, video }).modifiers.find(m => m.id === 'video');
  assert.deepEqual(row(undefined), { id: 'video', kind: 'video', label: 'Video', selected: true, locked: false, disabled: false });
  prefs.set('a', false);
  const reload = videoPreference(storage);
  assert.equal(row(reload.enabled('a')).selected, false);
  assert.equal(reload.enabled('b'), true);
  assert.equal(reload.enabled(), true);
  reload.clear('a');
  assert.equal(reload.enabled('a'), true);
  const session = videoPreference(null);
  session.set(undefined, false);
  assert.equal(session.enabled(), false);
});

test('comfort modifiers are free while unrelated Pro controls stay locked', () => {
  for (const paid of [false, true]) for (const locked of [false, true]) {
    const rows = previewScreenModel({ playlist: { maps: [] }, imageFor: () => null, paid,
      modifiers: { locked, noObstacles: true, noBombs: true, earlySpawn: true } }).modifiers;
    for (const id of ['noObstacles', 'noBombs', 'earlySpawn']) {
      const row = rows.find(row => row.id === id);
      assert.equal(row.locked, false, id);
      assert.equal(row.disabled, locked, id);
      assert.equal(row.selected, true, id);
    }
    for (const id of ['mirror', 'speed', 'ghostNotes', 'noHop']) assert.equal(rows.find(row => row.id === id).locked, !paid, id);
  }
});

test('Preview keeps public song text separate from playlist text and private notices', () => {
  const playlist = toMenuPlaylist({ description: 'Playlist only', songs: [
    { provider: 'beatsaver', mapId: 'a', description: '  Song notes  ' },
    { provider: 'beatsaver', mapId: 'b', description: ' ' },
    { provider: 'beatsaver', mapId: 'c' },
  ] }, new Map([['b', { id: 'b', name: 'B', songName: 'B', artist: '', mapper: '', cover: null, description: 'Mapper notes' }]]));
  const descriptions = source => previewScreenModel({ playlist: { ...playlist, source }, modifiers: {}, imageFor: () => null })
    .playlist.songs.map(song => song.description);
  assert.deepEqual(descriptions('api-daily'), ['Song notes', 'Mapper notes', null]);
  assert.deepEqual(descriptions('library'), Array(3).fill('Private download. No public link to share.'));
});

test('Preview checks each original song against history regardless of the selected board', () => {
  const maps = ['a', 'b'].map(id => ({ id, provider: 'beatsaver' }));
  for (const selectedSongId of ['a', 'b']) {
    const { playlist } = previewScreenModel({ playlist: { maps }, modifiers: {}, imageFor: () => null,
      selectedSongId, songProgress: { mine: { points: 100 } }, completedSongs: new Set(['beatsaver:a']),
      completionState: (kind, record) => kind === 'song' && record === maps[1] ? 'completed' : 'failed' });
    assert.deepEqual(playlist.songs.map(song => song.playedBefore), [false, true]);
  }
});

test('Preview requests large covers lazily and keeps the original playlist art through shuffle', () => {
  const maps = ['a', 'b'].map(id => ({ id, coverVariants: { ktx256: id + '-small', ktx512: id + '-large' } }));
  const calls = [];
  const { playlist } = previewScreenModel({ playlist: { maps }, previewOrder: [...maps].reverse(), modifiers: {},
    imageFor: (_, variants) => variants?.ktx256, largeArtwork: variants => calls.push(variants.ktx512) });
  assert.equal(playlist.artwork, 'a-small');
  assert.equal(playlist.songs[0].artwork, 'b-small');
  assert.deepEqual(calls, []);
  playlist.largeArtwork();
  playlist.songs[0].largeArtwork();
  assert.deepEqual(calls, ['a-large', 'b-large']);
});

test('A distinct playlist cover without variants never upgrades to a song cover', () => {
  const maps = [{ cover: 'song.jpg', coverVariants: { ktx256: 'song-small', ktx512: 'song-large' } }];
  const { playlist } = previewScreenModel({ playlist: { cover: 'playlist.jpg', maps }, modifiers: {},
    imageFor: (url, variants) => variants?.ktx256 ?? url, largeArtwork: variants => variants?.ktx512 });
  assert.equal(playlist.artwork, 'playlist.jpg');
  assert.equal(playlist.largeArtwork?.(), undefined);
  assert.equal(playlist.songs[0].largeArtwork(), 'song-large');
});

test('Shuffle changes Preview and Workout together without moving edits or mutating the catalog', () => {
  const maps = Object.freeze(['a', 'b', 'c', 'd'].map(id => ({ id, removed: id === 'c' })));
  const songEdits = new Map([[maps[1], { skipped: true }], [maps[3], { difficulty: 4 }]]);
  const previewOrder = shufflePreview(maps, () => .999);
  const shown = playlist(maps, { previewOrder, songEdits });
  assert.equal(shown.shuffled, true);
  assert.deepEqual(shown.songs.map(s => s.id), ['b', 'c', 'd', 'a']);
  assert.equal(shown.songs[2].settings.difficulty, 4);
  const queue = previewQueue(previewOrder, songEdits);
  assert.equal(queue[0], maps[3]);
  assert.deepEqual(queue.map(m => m.id), shown.songs.filter(s => !s.skipped).map(s => s.id));
  assert.notDeepEqual(shufflePreview(previewOrder, () => 0), previewOrder);
  assert.deepEqual(playlist(maps).songs.map(s => s.id), ['a', 'b', 'c', 'd']);
});

const provider = { id: 'beatsaver:63ea', provider: 'beatsaver', songName: 'Actual provider song',
  versionHash: 'd18d33e15faab989cc67b7a1ce0b03950295764f',
  previewUrl: 'https://cfcdn.beatsaver.com/d18d33e15faab989cc67b7a1ce0b03950295764f.mp3' };
function scores(progress, signedIn = false, state = 'not-completed') {
  return previewScreenModel({ playlist: { maps: [] }, modifiers: {}, imageFor: () => null, signedIn, progress,
    completionState: () => state });
}

test('Friends off is distinct from a failed read and has no second line', () => {
  assert.deepEqual(scores({ friendsDisabled: true }, true).progress.audienceCopy.friends, { label: 'Friends disabled', detail: '' });
  assert.deepEqual(scores({ friendsFailed: true }, true).progress.audienceCopy.friends, { label: 'Results unavailable', detail: 'Try again later.' });
});

test('Personal keeps the v3 empty playlist copy and shows only supplied whole counts', () => {
  const { progress } = scores({ completions: 0 }, true);
  assert.deepEqual(progress.audienceCopy.personal, { empty: true, label: 'No results yet', detail: 'Finish this playlist to score.' });
  assert.equal(progress.completions, '0 completions');
  for (const completions of [undefined, -1, 1.5]) assert.equal(scores({ completions }, true).progress.completions, null);
  assert.equal(scores({ completions: 1 }, true, 'completed').progress.completions, '1 completion');
});

test('Playlist award uses only the winning score, never Latest or inferred Fever', () => {
  const mine = { points: 46650, grade: 'A', accuracy: 93.5, feverKept: true };
  const last = { points: 2400, grade: 'D', accuracy: 62, feverKept: false };
  assert.deepEqual(scores({ mine, last }).progress.award, { grade: 'A', accuracy: 93.5, feverKept: true });
  assert.equal(scores({ mine: { points: 46650 }, last }).progress.award, null);
  assert.equal(scores({ mine: { ...mine, grade: 'Z' } }).progress.award, null);
  assert.deepEqual(scores({ mine: { points: 0, grade: 'E' } }).progress.award,
    { grade: 'E', accuracy: null, feverKept: false });
});

test('Song awards use Best only, retaining the completion check for legacy scores', () => {
  const view = { playlist: { maps: [] }, modifiers: {}, imageFor: () => null, signedIn: true,
    boardTitle: 'Song', boardMap: { id: 'one' }, completionState: () => 'completed' };
  const last = { points: 2, grade: 'S', accuracy: 100, feverKept: true };
  const song = mine => previewScreenModel({ ...view, songProgress: { mine, last, completions: 3 } }).progress;
  const best = { points: 1234, grade: 'B', accuracy: 81.5, achievedAt: '2026-12-18T15:00:00Z' };
  const progress = song(best);
  assert.deepEqual(progress.award, { grade: 'B', accuracy: 81.5, feverKept: false });
  assert.equal(progress.best.value, '1,234');
  assert.match(progress.best.detail, /2026/);
  assert.equal(progress.completions, '3 completions');
  assert.equal(song({ ...best, feverKept: true }).award.feverKept, true);
  assert.equal(song({ points: 1 }).award, null);
  assert.equal(song({ points: 1 }).completionState, 'completed');
  assert.equal(song(undefined).award, null);
});

test('Song boards preserve playlist completion, dates, ranks and a single self row', () => {
  const mine = { points: 46650, achievedAt: '2026-12-18T15:00:00Z' };
  const view = { playlist: { maps: [] }, modifiers: {}, imageFor: () => null, signedIn: true,
    boardTitle: 'Song', songProgress: { mine, friends: [{ ...mine, handle: 'You', rank: 1 }] },
    globalScores: { rows: [{ ...mine, rank: 1, handle: 'Sky' }] } };
  const { progress, playlist } = previewScreenModel(view);
  assert.equal(playlist.completed, false);
  assert.equal(progress.boardCanCycle, false);
  assert.equal(progress.best.value, '46,650');
  assert.deepEqual(progress.friends, [['You', '46,650', true, 1, progress.best.detail]]);
  assert.deepEqual(progress.global, [['Sky', '46,650', false, 1, progress.best.detail]]);
  assert.match(progress.best.detail, /2026/);
  const empty = previewScreenModel({ ...view, songProgress: { friends: [] }, globalScores: { rows: [] } });
  assert.equal(empty.progress.audienceCopy.friends, null);
  assert.equal(empty.progress.audienceCopy.global, null);
  const boardMap = { id: 'sky' };
  const reopened = previewScreenModel({ ...view, boardMap, songProgress: {}, progress: { mine },
    completionState: (kind, record) => kind === 'playlist' && record === view.playlist ? 'completed' : 'not-completed' });
  assert.equal(reopened.playlist.completed, true);
  assert.equal(reopened.progress.completionState, 'not-completed');
  assert.equal(reopened.progress.best, null);
  const song = previewScreenModel({ ...view, boardMap, handle: 'Sky', songProgress: { personalFailed: true },
    completionState: (kind, record) => kind === 'song' && record === boardMap ? 'completed' : 'failed' });
  assert.equal(song.progress.completionState, 'completed');
  assert.equal(song.progress.global[0][2], true);
  assert.equal(song.progress.audienceCopy.personal.label, 'Results unavailable');
});

test('A lower graded session best does not replace an earlier device personal best', () => {
  const sessionBoard = { kind: 'scores', best: { label: 'Best', value: '1,500', detail: 'E' } };
  const model = previewScreenModel({ playlist: { maps: [] }, modifiers: {}, imageFor: () => null,
    signedIn: false, sessionBoard, progress: { mine: { points: 2400, when: 'Monday' } } });
  assert.deepEqual(model.sessionBoard, sessionBoard);
  assert.deepEqual(model.progress.best, { label: 'Personal Best', value: '2,400', detail: 'Monday' });
  assert.deepEqual(model.progress.friends, []);
});

test('Guest keeps local best separate from latest completion and sees no social scores', () => {
  const model = scores({ mine: { points: 1250, when: 'Monday' }, last: { points: 0, when: 'Tuesday' },
    completions: 2, friends: [{ handle: 'Hidden', points: 300, when: 'Monday' }] }, false, 'completed');
  assert.equal(model.progress.kind, 'scores');
  assert.deepEqual(model.progress.best, { label: 'Personal Best', value: '1,250', detail: 'Monday' });
  assert.deepEqual(model.progress.last, { label: 'Last', value: '0', detail: 'Tuesday' });
  assert.equal(model.progress.completions, '2 completions');
  assert.equal(model.playlist.completed, true);
  assert.equal(model.playlist.completedOn, 'Tuesday');
  assert.deepEqual(model.progress.friends, []);
  assert.match(model.progress.audienceCopy.friends.detail, /sign in/i);
});

test('Friends ranks real bests by numeric points, not recency, without changing source order', () => {
  const friends = Object.freeze([{ handle: 'Recent', points: 90, when: 'Today' },
    { handle: 'Higher', points: 2000, when: 'Yesterday' }]);
  const model = scores({ mine: { points: 400, when: 'Monday' }, friends }, true);
  assert.deepEqual(model.progress.friends, [['Higher', '2,000', false, undefined, 'Yesterday'],
    ['You', '400', true, undefined, 'Monday'], ['Recent', '90', false, undefined, 'Today']]);
  assert.equal(model.progress.last, null);
  assert.equal(model.playlist.completedOn, 'Monday');
  assert.equal(friends[0].handle, 'Recent');
  assert.deepEqual(model.progress.global, []);
  assert.match(model.progress.audienceCopy.global.detail, /unavailable/i);
  assert.equal(scores({ friends }, true).playlist.completed, false);
});

test('Missing and loading scores never imply completion or a ranking', () => {
  for (const input of [undefined, { loading: true, mine: null, last: null, friends: [] }]) {
    const model = scores(input, true);
    assert.equal(model.playlist.completed, false);
    assert.equal(model.playlist.completedOn, null);
    assert.equal(model.progress.best, null);
    assert.equal(model.progress.last, null);
    assert.deepEqual(model.progress.friends, []);
    if (input) assert.match(model.progress.audienceCopy.friends.detail, /loading/i);
    else assert.equal(model.progress.audienceCopy.friends, null);
  }
});

function playlist(maps, patch = {}) {
  const view = { playlist: { id: 'actual', maps }, modifiers: { oneHanded: null, speed: 1 },
    difficulty: 'easy', mode: 'flow', lane: 'off', paid: true, signedIn: false, loading: false,
    imageFor: () => null, ...patch };
  return previewScreenModel(view).playlist;
}
function song(map, patch = {}) {
  return playlist([map], patch).songs[0];
}

test('1zyr: playlist levels stay available while song edits retain their own eligibility', () => {
  const first = { ...provider, beatsaverDifficulties: [2, 4] };
  const second = { ...provider, id: 'second', beatsaverDifficulties: [3, 4] };
  const view = { playlist: { maps: [first, second] }, mode: 'flow', lane: 'off', difficulty: 4,
    charts: 'beatsaver', modifiers: {}, imageFor: () => null,
    songEdits: new Map([[second, { difficulty: 'auto', charts: 'aerobeat' }]]) };
  const model = previewScreenModel(view);
  assert.deepEqual(model.settings.beatsaverDifficulties, [2, 3, 4], '2ggmz: playlist levels are the songs\' stored levels');
  assert.equal(model.settings.beatsaverAvailable, true);
  assert.deepEqual(model.playlist.songs[0].settings.beatsaverDifficulties, [2, 4]);
  assert.equal(model.playlist.songs[0].source.kind, 'beatsaver');
  assert.equal(model.playlist.songs[1].source.kind, 'aerobeat');
  assert.equal(model.playlist.songs[1].settings.difficulty, 'auto');
  assert.equal(song({ ...provider, aerobeatReady: true }).settings.beatsaverAvailable, false);
  for (const axes of [{ knees: true }, { mode: 'boxing' }, { lane: '90' }]) {
    const mixed = previewScreenModel({ ...view, ...axes, difficulty: 2, songEdits: undefined });
    assert.equal(mixed.settings.beatsaverAvailable, true);
    // Jan 1 (Derrick): a song's BeatSaver chart plays Flow in any setup, so its picker keeps its stored levels.
    assert.equal(mixed.playlist.songs[0].settings.beatsaverAvailable, true);
    assert.deepEqual(mixed.playlist.songs[0].settings.beatsaverDifficulties, [2, 4]);
    assert.deepEqual(mixed.playlist.songs.map(s => [s.source.kind, s.settings.difficulty]), [['beatsaver', 2], ['aerobeat', 2]]);
    const none = previewScreenModel({ ...view, ...axes, difficulty: 5, songEdits: undefined });
    assert.equal(none.settings.charts, 'aerobeat', 'plj99: no song stores Expert+, so Settings reads what plays');
    assert.ok(none.playlist.songs.every(s => s.source.kind === 'aerobeat' && s.settings.difficulty === 5));
  }
});

test('2f4qp: Preview no longer reports BeatSaver charts as still being prepared', () => {
  const pending = { ...provider, id: 'pending', beatsaverDifficulties: [] };
  const model = previewScreenModel({ playlist: { maps: [pending] }, mode: 'flow', lane: 'off', difficulty: 'auto',
    charts: 'aerobeat', modifiers: {}, imageFor: () => null });
  assert.equal('beatsaverPreparing' in model.settings, false);
  assert.equal('beatsaverPreparing' in model.playlist.songs[0].settings, false);
});

test('guest daily forwards the decoded logo and rounds the total once', () => {
  const providerLogo = {}, beatsaver = {};
  const daily = playlist([210, 210, 270, 272].map(seconds => ({ ...provider, seconds })),
    { paid: false, providerLogo, imageFor: url => url?.endsWith('/beatsaver.png') ? beatsaver : null });
  assert.equal(daily.providerIcons.aerobeat, providerLogo);
  assert.equal(daily.providerIcons.beatsaver, beatsaver);
  assert.equal(daily.length, '16 min');
  for (const row of daily.songs) assert.equal(row.source.logo, providerLogo);
  assert.equal(song(provider).source.logo, null);
  assert.equal(playlist([{ seconds: 0 }, { seconds: 90 }]).length, '2 min');
});

test('empty or partially known playlists do not claim a total', () => {
  assert.equal(playlist([]).length, null);
  for (const seconds of [undefined, null, -1, NaN, Infinity, '120']) {
    assert.equal(playlist([{ seconds: 120 }, { seconds }]).length, null);
  }
});

test('unavailable provider metadata keeps a disabled Preview with a generic reason', () => {
  for (const map of [
    { ...provider, previewUrl: null },
    { ...provider, previewUrl: 'http://example.invalid/preview.mp3' },
    { ...provider, versionHash: null },
    { ...provider, provider: undefined, previewUrl: null },
  ]) {
    assert.deepEqual(song(map).audioPreview, { playing: false, enabled: false,
      reason: 'Audio preview is unavailable right now.' });
    assert.equal(song(map).playEnabled, true, 'preview metadata never disables the Workout song');
    assert.equal(song(map).unavailableReason, null, 'do not turn this into a missing chart/song claim');
  }
});

test('present metadata is not relabeled missing after a media/network failure or while pending', () => {
  const preview = song(provider, { songAudioPreview: { songId: provider.id, playing: false,
    pending: false }, error: "This preview couldn't play. Please try again." }).audioPreview;
  assert.deepEqual(preview, { playing: false, enabled: true });
  assert.deepEqual(song(provider, { songAudioPreview: { songId: provider.id, playing: true } }).audioPreview,
    { playing: true, enabled: true });
  assert.deepEqual(song(provider, { songAudioPreview: { pending: true } }).audioPreview,
    { playing: false, enabled: false });
  assert.deepEqual(song(provider, { loading: true }).audioPreview, { playing: false, enabled: false });
});

test('copyright removal, unsupported sources and upload entitlement keep their existing behavior', () => {
  const removed = song({ ...provider, removed: true });
  assert.equal(removed.audioPreview, null);
  assert.equal(removed.playEnabled, false);
  assert.equal(removed.unavailableReason, 'Removed after a copyright notice');
  assert.equal(song({ ...provider, provider: 'unsupported' }).audioPreview, null);
  const upload = { id: 'upload:actual', provider: 'upload', mapId: 'actual' };
  assert.equal(song(upload, { paid: false }).audioPreview, null);
  assert.deepEqual(song(upload).audioPreview, { playing: false, enabled: true });
});

test('every host-described modifier has a one-line hover description, Mirror included (ni1ej)', () => {
  const model = previewScreenModel({ playlist: { maps: [provider] }, mode: 'flow', lane: 'off', difficulty: 'auto',
    charts: 'aerobeat', modifiers: { oneHanded: null, speed: 1 }, imageFor: () => null });
  const reasons = Object.fromEntries(model.modifiers.map(m => [m.id, m.reason]));
  assert.equal(reasons.mirror, 'Reverses left and right notes to spice up your workout');
  for (const id of ['ghostNotes', 'noHop', 'beatEffects']) assert.match(reasons[id], /^[A-Z].{20,}[^.]$/);
});

test('2ggmz: a playlist BeatSaver level needs a song that stores it, or unknown levels', () => {
  // af9-like song: the server stores no BeatSaver chart, so readiness returns [].
  const none = { ...provider, id: 'af9', mapId: 'af9', beatsaverDifficulties: [] };
  const hard = { ...provider, id: '75ba', mapId: '75ba', beatsaverDifficulties: [3] };
  const pending = { ...provider, id: 'pending', mapId: 'pending', beatsaverDifficulties: undefined };
  const base = { mode: 'flow', lane: 'off', difficulty: 3, charts: 'beatsaver', modifiers: {}, imageFor: () => null };
  const only = previewScreenModel({ ...base, playlist: { maps: [none] } });
  // Center Settings (playlist picker): every BeatSaver level is disabled, not a silent AeroBeat fallback.
  assert.deepEqual(only.settings.beatsaverDifficulties, []);
  assert.equal(only.settings.beatsaverAvailable, false);
  // Right-panel song picker: same fact, and the song never claims a BeatSaver source.
  assert.deepEqual(only.playlist.songs[0].settings.beatsaverDifficulties, []);
  assert.equal(only.playlist.songs[0].source.kind, 'aerobeat');
  const mixed = previewScreenModel({ ...base, playlist: { maps: [none, hard] } });
  assert.deepEqual(mixed.settings.beatsaverDifficulties, [3]);
  assert.deepEqual(mixed.playlist.songs.map(s => s.source.kind), ['aerobeat', 'beatsaver']);
  assert.deepEqual(mixed.playlist.songs[1].settings.beatsaverDifficulties, [3]);
  const easy = { ...hard, id: '26f95', mapId: '26f95', beatsaverDifficulties: [1] };
  const selected = previewScreenModel({ ...base, difficulty: 1, playlist: { maps: [easy, hard, none] } });
  assert.deepEqual(selected.settings.beatsaverDifficulties, [1, 3]);
  assert.deepEqual(selected.playlist.songs.map(s => s.settings.beatsaverDifficulties), [[1], [3], []]);
  assert.deepEqual(selected.playlist.songs.map(s => s.source.kind), ['beatsaver', 'aerobeat', 'aerobeat']);
  // Easy needs a confirmed original; other levels retain existing pending behavior.
  assert.deepEqual(previewScreenModel({ ...base, playlist: { maps: [none, pending] } }).settings.beatsaverDifficulties, [2, 3, 4, 5]);
  // Library and removed songs never offer BeatSaver levels.
  assert.deepEqual(previewScreenModel({ ...base, playlist: { maps: [{ ...hard, library: true }, { ...pending, removed: true }] } }).settings.beatsaverDifficulties, []);
});

test('plj99/d1bk7: a carried BeatSaver choice reads as what plays, and skipped songs offer no level', () => {
  const expert = { ...provider, id: 'x', mapId: 'x', beatsaverDifficulties: [4] };
  const hard = { ...provider, id: 'h', mapId: 'h', beatsaverDifficulties: [3] };
  const base = { mode: 'flow', lane: 'off', difficulty: 4, charts: 'beatsaver', modifiers: {}, imageFor: () => null };
  // Carried into a playlist that stores no Expert chart: Settings and songs say AeroBeat Expert.
  const carried = previewScreenModel({ ...base, playlist: { maps: [hard] } });
  assert.equal(carried.settings.charts, 'aerobeat');
  assert.equal(carried.settings.difficulty, 4);
  assert.equal(carried.playlist.songs[0].source.kind, 'aerobeat');
  // A playlist that stores it keeps BeatSaver.
  assert.equal(previewScreenModel({ ...base, playlist: { maps: [expert] } }).settings.charts, 'beatsaver');
  // Unknown levels still read BeatSaver while they load.
  assert.equal(previewScreenModel({ ...base, playlist: { maps: [{ ...hard, beatsaverDifficulties: undefined }] } }).settings.charts, 'beatsaver');
  // A skipped song does not add its levels.
  const skipped = previewScreenModel({ ...base, playlist: { maps: [expert, hard] }, songEdits: new Map([[expert, { skipped: true }]]) });
  assert.deepEqual(skipped.settings.beatsaverDifficulties, [3]);
  assert.equal(skipped.settings.charts, 'aerobeat');
});

test('5adly: a song set to BeatSaver at a level it lacks names the AeroBeat fallback, without changing what plays', () => {
  const hard = { ...provider, id: 'h', mapId: 'h', beatsaverDifficulties: [3, 4] };
  const other = { ...provider, id: 'o', mapId: 'o', beatsaverDifficulties: [2] };
  const pending = { ...provider, id: 'p', mapId: 'p', beatsaverDifficulties: undefined };
  const base = { mode: 'flow', lane: 'off', difficulty: 2, charts: 'aerobeat', modifiers: {}, imageFor: () => null };
  const rows = songEdits => previewScreenModel({ ...base, playlist: { maps: [hard, other, pending] }, songEdits }).playlist.songs;
  // Not swapped: no field at all, so the row paints as before.
  assert.ok(rows().every(song => !('providerFallback' in song)));
  // A song edit asks for BeatSaver Hard and the song stores it: BeatSaver plays, no fallback.
  const stored = rows(new Map([[hard, { difficulty: 3, charts: 'beatsaver' }]]))[0];
  assert.equal(stored.source.kind, 'beatsaver');
  assert.equal('providerFallback' in stored, false);
  // BeatSaver Expert+ is not stored: AeroBeat Expert+ plays and the row says why.
  const swapped = rows(new Map([[hard, { difficulty: 5, charts: 'beatsaver' }]]))[0];
  assert.deepEqual(swapped.providerFallback, { level: 5, requested: 'beatsaver' });
  assert.equal(swapped.source.kind, 'aerobeat');
  assert.deepEqual([swapped.settings.difficulty, swapped.settings.charts], [5, 'aerobeat']);
  // The playlist asks for BeatSaver Easy: only the song without it falls back; unknown levels stay BeatSaver.
  const playlist = previewScreenModel({ ...base, charts: 'beatsaver', playlist: { maps: [hard, other, pending] } }).playlist.songs;
  assert.deepEqual(playlist.map(song => song.providerFallback ?? null), [{ level: 2, requested: 'beatsaver' }, null, null]);
  assert.deepEqual(playlist.map(song => song.source.kind), ['aerobeat', 'beatsaver', 'beatsaver']);
  // Library and other-provider songs never had a BeatSaver chart: no fallback mark.
  const others = previewScreenModel({ ...base, charts: 'beatsaver', playlist: { maps: [other, { ...other, id: 'l', mapId: 'l', library: true }, { id: 'u', provider: 'aerobeat' }] } }).playlist.songs;
  assert.deepEqual(others.map(song => song.providerFallback ?? null), [null, null, null]);
  assert.deepEqual(others.map(song => song.source.kind), ['beatsaver', 'aerobeat', 'aerobeat']);
  // An AeroBeat choice never reads as a fallback.
  assert.equal('providerFallback' in rows(new Map([[hard, { difficulty: 5, charts: 'aerobeat' }]]))[0], false);
});

test('Jan 1 Quest 3: the song picker lists every stored BeatSaver chart in any mode, lane or knee setup', () => {
  // Today's Daily shape: stored levels [4], [3, 4, 5], [2, 3, 4, 5] and none.
  const maps = [[4], [3, 4, 5], [2, 3, 4, 5], []].map((levels, i) => ({ ...provider, id: `s${i}`, mapId: `s${i}`, beatsaverDifficulties: levels }));
  const base = { playlist: { maps }, mode: 'flow', lane: 'off', knees: false, difficulty: 4, charts: 'beatsaver', modifiers: {}, imageFor: () => null };
  for (const axes of [{}, { knees: true }, { lane: '90' }, { lane: '360' }, { mode: 'boxing' }, { mode: 'mixed', knees: true }]) {
    const model = previewScreenModel({ ...base, ...axes });
    assert.deepEqual(model.playlist.songs.map(s => s.settings.beatsaverDifficulties), [[4], [3, 4, 5], [2, 3, 4, 5], []], JSON.stringify(axes));
    assert.deepEqual(model.playlist.songs.map(s => s.settings.beatsaverAvailable), [true, true, true, false], JSON.stringify(axes));
    assert.deepEqual(model.settings.beatsaverDifficulties, [2, 3, 4, 5], 'the playlist picker was already setup-independent');
  }
  // Library and other-provider songs still have no BeatSaver chart to offer.
  const other = previewScreenModel({ ...base, playlist: { maps: [{ ...maps[2], library: { collectionId: 'c' } }, { ...maps[2], id: 'x', provider: 'aerobeat' }] } });
  assert.deepEqual(other.playlist.songs.map(s => s.settings.beatsaverDifficulties), [[], []]);
});
