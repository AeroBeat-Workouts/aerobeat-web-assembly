// @ts-check
// Root display adapter. The shared presenter receives actual host facts only;
// it does not resolve charts, capabilities, readiness or account policy.
import { ISSUE_CHOICES } from './round5-issue.js';
import { songAudioPreviewAvailable } from './song-audio-preview.js';
import { songScorePercent } from './song-score.js';
import { normalizeEarlySpawn } from '../workout-modifiers.js';
const modifierScoreLine = options => `${songScorePercent(options) / 100}× score`;
const BEATSAVER_LOGO_URL = new URL('./beatsaver.png', import.meta.url).href;
const finite = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const copy = value => typeof value === 'string' ? value : '';
const length = seconds => finite(seconds) ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}` : null;

/** A song row's Preview button state, shared by playlist and station rows: null shows no button.
 * @param {object} map @param {{paid?:boolean,loading?:boolean,songAudioPreview?:{songId:string|null,playing:boolean,pending:boolean}}} view */
export function songAudioPreviewState(map, view) {
  return songAudioPreviewAvailable(map, view.paid === true) ? {
    playing: view.songAudioPreview?.songId === (map.id ?? map.mapId ?? map.collectionId) && view.songAudioPreview.playing === true,
    enabled: !view.loading && view.songAudioPreview?.pending !== true,
  } : (!map.provider || map.provider === 'beatsaver') && !map.removed
    ? { playing: false, enabled: false, reason: 'Audio preview is unavailable right now.' }
    : null;
}

/** Unknown inventory remains unresolved: do not mistake a failed lookup for a missing level. */
export function songChartChoice(map, settings, edit) {
  const difficulty = edit?.difficulty ?? settings.difficulty;
  const requested = edit?.charts ?? settings.charts;
  if (requested !== 'beatsaver' || map.library || (map.provider && map.provider !== 'beatsaver')) {
    return { difficulty, charts: 'aerobeat' };
  }
  if (!Array.isArray(map.beatsaverDifficulties)) return { difficulty, charts: 'beatsaver', pending: true };
  return { difficulty, charts: map.beatsaverDifficulties.includes(difficulty) ? 'beatsaver' : 'aerobeat' };
}

/** 2ggmz: a playlist BeatSaver level is offered only when some song stores it, or a
 * song's stored levels are still unknown (except Easy, which needs a confirmed chart).
 * Songs play their own chart in Flow, so this,
 * like each song's picker, ignores the mode, lane and knee axes.
 * d1bk7: a song skipped in song edit does not play, so it offers no level. */
export function playlistBeatsaverLevels(maps, songEdits) {
  const stored = maps.filter(map => map.provider === 'beatsaver' && !map.library && !map.removed && !songEdits?.get(map)?.skipped);
  return [1, 2, 3, 4, 5].filter(level => stored.some(map =>
    Array.isArray(map.beatsaverDifficulties) ? map.beatsaverDifficulties.includes(level) : level !== 1));
}

/** plj99/gpbbp: the playlist chart that actually plays. A BeatSaver choice carried to a
 * playlist where no counted song stores that level plays (and scores) as AeroBeat. */
export function playlistCharts(maps, songEdits, difficulty, charts) {
  return charts === 'beatsaver' && !playlistBeatsaverLevels(maps, songEdits).includes(difficulty) ? 'aerobeat' : charts;
}

// Preview repaints its leaderboard when this object changes, so an equal one keeps its identity (66iaw).
let lastProgress = { key: '', value: null };
function sameProgress(value) {
  const key = JSON.stringify(value);
  if (key !== lastProgress.key) lastProgress = { key, value };
  return lastProgress.value;
}

/** @param {object} view Complete actual Root preview snapshot, including raw playlist. */
export function previewScreenModel(view) {
  const playlist = view.playlist, maps = view.previewOrder ?? playlist?.maps ?? [];
  // Stored mapper charts are independent of generated-chart readiness.
  const playlistLevels = playlistBeatsaverLevels(maps, view.songEdits);
  const choices = (map, difficulty, charts = 'aerobeat') => {
    const levels = [1, 2, 3, 4, 5];
    // A song on its BeatSaver chart plays Flow in any setup, as a playlist BeatSaver choice does
    // (Derrick, Jan 1): the song picker offers every level the song stores, whatever the mode or modifiers.
    const beatsaverDifficulties = !map ? playlistLevels : !map.library && map.provider === 'beatsaver'
      ? levels.filter(level => map.beatsaverDifficulties?.includes(level)) : [];
    const beatsaverAvailable = beatsaverDifficulties.length > 0;
    // 2f4qp (Derrick, Dec 22): conversion in progress is only told on the Workout hover and Up Next queue.
    return { difficulty, charts, chartsLocked: !beatsaverAvailable, beatsaverAvailable, beatsaverDifficulties };
  };
  // plj99: a BeatSaver choice carried from another playlist reads as what plays here,
  // AeroBeat at that level; the host keeps the choice for playlists that store it.
  const settings = choices(null, view.difficulty, playlistCharts(maps, view.songEdits, view.difficulty, view.charts));
  const hand = view.modifiers.oneHanded === null ? 'off'
    : ['left', 'right'].includes(view.modifiers.oneHanded) ? view.modifiers.oneHanded : null;
  const spawn = normalizeEarlySpawn(view.modifiers.earlySpawn);
  const rate = [1, 1.25, 0.75].includes(view.modifiers.speed) ? view.modifiers.speed : null;
  const locked = view.modifiers.locked === true, paid = view.paid === true;
  const modifier = (id, label, selected, premium, extra = {}) => ({
    id, label, selected: selected === true, locked: premium && !paid,
    disabled: locked, ...extra,
  });
  const theme = playlist?.themeId ? view.theme : null;
  const providerIcons = {
    aerobeat: view.providerLogo ?? null,
    beatsaver: view.imageFor(BEATSAVER_LOGO_URL),
  };
  const opener = playlist.maps?.[0];
  const variants = playlist.coverVariants ?? (playlist.cover ? undefined : opener?.coverVariants);
  const privateNotice = playlist.source === 'library' ? 'Private download. No public link to share.' : null;
  const songs = maps.map(map => {
    const edit = view.songEdits?.get(map);
    const choice = songChartChoice(map, settings, edit);
    // 5adly: a BeatSaver song asks for BeatSaver but stores no chart at its level, so the
    // AeroBeat chart plays. The row says so; which chart plays is unchanged. Library and
    // other-provider songs never had a BeatSaver chart and keep their plain AeroBeat tag.
    const fallback = map.provider === 'beatsaver' && !map.library
      && (edit?.charts ?? settings.charts) === 'beatsaver' && choice.charts === 'aerobeat';
    const modeScoreLines = view.modeScoreLinesForSong?.(map);
    return {
      id: map.id ?? map.mapId ?? map.collectionId,
      title: copy(map.songName), artist: copy(map.artist), length: length(map.seconds),
      playedBefore: view.completionState?.('song', map) === 'completed',
      // e47l: the song panel's Bookmark, only for a song the host can bookmark.
      ...(view.songSaved?.(map) !== undefined && { saved: view.songSaved(map) }),
      settingsLimited: view.limitedSongs?.has(map) ?? false,
      description: privateNotice || copy(map.description).trim() || null,
      reportOptions: ISSUE_CHOICES,
      ...(modeScoreLines && { modeScoreLines }),
      source: choice.charts === 'beatsaver'
        ? { kind: 'beatsaver', label: 'BeatSaver', mapper: map.mapper ?? null, logo: providerIcons.beatsaver ?? null }
        : { kind: 'aerobeat', label: 'AeroBeat', mapper: null, logo: view.providerLogo ?? null },
      settings: choices(map, choice.difficulty, choice.charts),
      ...(fallback && { providerFallback: { level: choice.difficulty, requested: 'beatsaver' } }),
      skipped: Boolean(map.removed || edit?.skipped), overridden: Boolean(edit), playEnabled: !map.removed,
      unavailableReason: map.removed ? 'Removed after a copyright notice' : null,
      artwork: view.imageFor(map.cover, map.coverVariants),
      ...(map.coverVariants && view.largeArtwork && { largeArtwork: () => view.largeArtwork(map.coverVariants) }),
      audioPreview: songAudioPreviewState(map, view),
    };
  });
  const skippedCount = songs.filter(song => song.skipped).length;
  const { mine, last, friends = [], completions, loading, personalFailed, friendsFailed, friendsDisabled } = view.songProgress ?? view.progress ?? {};
  const playlistState = view.completionState?.('playlist', playlist) ?? 'loading';
  const completionState = view.songProgress
    ? (view.boardMap && view.completionState?.('song', view.boardMap)) ?? 'loading' : playlistState;
  const unavailable = { label: 'Results unavailable', detail: 'Try again later.' };
  const points = value => value.toLocaleString('en-US');
  const date = result => {
    const value = copy(result.achievedAt ?? result.when);
    return view.boardTitle && Number.isFinite(Date.parse(value))
      ? new Date(value).toLocaleDateString('en-US', { dateStyle: 'medium' }) : value;
  };
  const score = (label, result) => finite(result?.points)
    ? { label, value: points(result.points), detail: date(result) } : null;
  const best = score('Personal Best', mine);
  const latest = score('Last', last);
  const board = view.signedIn ? friends.filter(friend => finite(friend.points) && copy(friend.handle).trim()) : [];
  if (!view.songProgress && view.signedIn && best && board.length) board.push({ ...mine, handle: 'You', self: true });
  const ranking = (row, self, ...details) => {
    const iconId = copy(row.profileIconId).trim();
    return [row.handle, points(row.points), self, ...(iconId ? [details[0], details[1], iconId] : details)];
  };
  const playlistBest = score('Personal Best', view.progress?.mine);
  const playlistLatest = score('Last', view.progress?.last);
  const progress = {
    ...(view.boardTitle && { boardTitle: view.boardTitle, boardCanCycle: Boolean(view.boardCanCycle), playlistBoard: !view.songProgress }),
    kind: 'scores', name: copy(view.handle), completionState, best, last: latest,
    award: best && ['E', 'D', 'C', 'B', 'A', 'A+', 'S'].includes(mine.grade)
      ? { grade: mine.grade, accuracy: finite(mine.accuracy) && mine.accuracy >= 0 && mine.accuracy <= 100 ? mine.accuracy : null,
          feverKept: mine.feverKept === true } : null,
    completions: Number.isInteger(completions) && completions >= 0 ? `${completions} ${completions === 1 ? 'completion' : 'completions'}` : null,
    friends: board.sort((a, b) => b.points - a.points)
      .map(row => view.songProgress ? ranking(row, row.handle === 'You', row.rank, date(row))
        : ranking(row, row.self === true, row.rank, date(row))),
    global: (view.globalScores?.rows ?? []).filter(row => finite(row?.points) && copy(row.handle).trim() && Number.isInteger(row.rank) && row.rank > 0)
      .slice(0, 10).map(row => ranking(row, Boolean(view.signedIn && row.handle === view.handle), row.rank, ...(row.achievedAt ? [date(row)] : []))),
    audienceCopy: {
      personal: loading ? { label: 'Loading results…', detail: '' } : personalFailed ? unavailable
        : !view.songProgress && !best && !latest && completionState === 'not-completed'
          ? { empty: true, label: 'No results yet', detail: 'Finish this playlist to score.' } : null,
      friends: friendsDisabled ? { label: 'Friends disabled', detail: '' } : friendsFailed ? unavailable
        : !view.signedIn ? { label: 'Friends', detail: 'Sign in to see friend scores.' }
        : loading ? { label: 'Friends', detail: 'Loading friend scores…' } : null,
      global: view.globalScores?.loading ? { label: 'Global', detail: 'Loading global scores…' }
        : view.globalScores?.rows ? null : { label: 'Global', detail: 'Global scores are unavailable.' },
    },
  };
  const startEnabled = maps.length > skippedCount && !view.playDisabled && !view.playLocked && !view.loading;
  return {
    selectedSongId: view.selectedSongId ?? null,
    playlist: {
      providerIcons,
      completed: playlistState === 'completed',
      completedOn: playlistLatest?.detail || playlistBest?.detail || null,
      id: playlist.id, name: copy(playlist.name), summary: `${maps.length} ${maps.length === 1 ? 'song' : 'songs'}`,
      length: maps.length && maps.every(map => finite(map.seconds))
        ? `${Math.round(maps.reduce((sum, map) => sum + map.seconds, 0) / 60)} min` : null,
      artwork: view.imageFor(playlist.cover ?? opener?.cover, variants),
      ...(variants && view.largeArtwork && { largeArtwork: () => view.largeArtwork(variants) }),
      description: privateNotice || copy(playlist.description).trim() || null,
      reportOptions: ISSUE_CHOICES,
      saved: view.signedIn ? view.saved ?? null : false, shuffled: Boolean(view.previewOrder), unavailableSkippedCount: skippedCount, songs,
      creator: typeof playlist.owner === 'string' ? playlist.owner : null,
    },
    modes: [['flow', 'Flow'], ['boxing', 'Boxing'], ['mixed', 'Mix']].map(([id, label]) => ({
      id, label, selected: view.mode === id, locked: id !== 'flow' && !paid, disabled: locked,
    })),
    mode: view.mode,
    modifiers: [
      modifier('oneHanded', 'One handed', hand === 'left' || hand === 'right', false,
        { kind: 'one-handed', hand, disabled: locked || hand === null }),
      modifier('lanes', 'Lane changes', view.lane !== 'off', true,
        { kind: 'lane-changes', lane: view.lane, options: ['off', '90', '360'].map(value => ({
          value, disabled: value !== 'off' && (!view.xr || !paid),
        })) }),
      modifier('noObstacles', 'No obstacles', view.modifiers.noObstacles, false,
        { kind: 'obstacles', scoreLine: modifierScoreLine({ removedObstacles: true }) }),
      modifier('noBombs', 'No bombs', view.modifiers.noBombs, false, { kind: 'no-bombs',
        ...(['flow', 'mixed'].includes(view.mode) && { scoreLine: modifierScoreLine({ removedFlowBombs: true, hasFlow: true }) }) }),
      modifier('knees', 'Knee strikes', view.knees, true, { kind: 'knee-strikes' }),
      modifier('speed', 'Playback speed', rate !== null && rate !== 1, true,
        { kind: 'playback-speed', rate, disabled: locked || rate === null,
          ...(rate !== null && rate !== 1 && { scoreLine: modifierScoreLine({ speed: rate }) }) }),
      modifier('video', 'Video', view.video !== false, false, { kind: 'video' }),
      modifier('mirror', 'Mirror', view.modifiers.mirror, true, { reason: 'Reverses left and right notes to spice up your workout' }),
      modifier('ghostNotes', 'Ghost Notes', view.modifiers.ghostNotes, true, { reason: 'Notes fade out as they approach for an extra challenge', scoreLine: modifierScoreLine({ ghostNotes: true }) }),
      modifier('noHop', 'No Hop', view.modifiers.noHop, true, { reason: 'Notes, obstacles and bombs glide in without hopping for a calmer workout' }),
      modifier('earlySpawn', 'Early Spawn', spawn !== 'off', false, {
        kind: 'early-spawn', spawn,
        ...(spawn !== 'off' && { scoreLine: modifierScoreLine({ earlySpawn: spawn }) }),
        reason: {
          off: 'Notes, obstacles and bombs appear at the normal distance. Your score is unchanged.',
          half: 'Notes, obstacles and bombs appear halfway between normal and the far end of the lane.',
          full: 'Notes, obstacles and bombs appear at the far end of the lane for the most reaction time.',
        }[spawn],
      }),
      modifier('beatEffects', 'Beat Effects', view.modifiers.beatEffects !== false, false, { reason: 'Theme visuals pulse with the beat and Fever without changing your score' }),
    ],
    settings,
    theme: theme ? { available: true, enabled: view.useTheme === true, locked: !view.themeAllowed,
      name: theme.name, artwork: view.themeImage, disabled: locked } : null,
    progress: sameProgress(progress),
    ...(view.sessionBoard ? { sessionBoard: view.sessionBoard } : {}),
    start: { label: 'Workout', enabled: startEnabled,
      // The converting hint only ever describes a Workout the athlete can press.
      reason: view.playLocked ? 'This workout uses Premium features.' : view.error || (startEnabled && view.startHint) || null },
    busy: view.loading === true, message: view.error || null,
  };
}
