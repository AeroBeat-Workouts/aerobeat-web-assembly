// @ts-check
// Thin host adapters only. The public supplier owns every gameplay screen body;
// Root owns run identity, native capabilities, preparation and all action outcomes.
import { createPlayingScreen, createPauseScreen, createBetweenScreen, createResultsScreen } from '@aerobeat/web-ui/screens';
import { lockWebcamHud } from './webcam-hud.js';
import { portraitHudScale } from '../portrait-hud.js';

const known = n => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const copy = value => typeof value === 'string' && value ? value : null;
const id = copy;
// toLocaleString is slow enough to matter per frame; keep the last result.
const formatter = () => { let last, text; return value => { if (!Object.is(value, last)) { last = value; text = value.toLocaleString('en-US'); } return text; }; };
const formatNumber = formatter(), formatScore = formatter();
const number = value => known(value) ? formatNumber(value) : null;
const score = value => typeof value === 'number' && Number.isFinite(value) ? formatScore(value) : null;
const time = value => known(value) ? `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}` : null;
const songs = view => view.playlist?.songs ?? [];
const index = view => Number.isInteger(view.currentIndex) && view.currentIndex >= 0 && view.currentIndex < songs(view).length ? view.currentIndex : null;
const current = view => index(view) === null ? null : songs(view)[index(view)];
const duration = view => known(view.durationSec) ? view.durationSec : current(view)?.durationSec;
const progress = view => known(view.positionSec) && known(duration(view)) && duration(view) > 0 ? Math.min(1, view.positionSec / duration(view)) : null;
const songPosition = (view, at = index(view)) => Number.isInteger(at) && at >= 0 && at < songs(view).length ? `Song ${at + 1} of ${songs(view).length}` : null;
const songTime = view => {
  const elapsed = time(view.positionSec), total = copy(current(view)?.length) ?? time(duration(view));
  return elapsed !== null && total !== null ? `${elapsed} / ${total}` : null;
};
const volume = (view, key) => known(view.volume?.[key]) && view.volume[key] <= 10 ? view.volume[key] : null;
const has = (actions, key) => typeof actions[key] === 'function';
const available = (view, actions, key, capability) => capability === true && has(actions, key) && !view.unavailable?.[key];
const control = (label, enabled) => ({ label, enabled, disabled: !enabled });
const identities = view => Boolean(id(view.playlist?.id) && id(current(view)?.id));

// Complete replacement snapshots, with update() retaining the last actual view.
// The shared presenter alone owns part allocation, rendering and stale native input.
function present(factory, kit, initial, actions, model, intents, playing = false) {
  let view = initial ?? {}, removed = false, lockedParts = [], lockedXr, unlock = () => {};
  const getView = () => view;
  const video = playing ? songVideo() : null;
  // What the Playing screen was last drawn with, besides the view itself.
  let drawn = null;
  // HUD parts are placed against the menu camera, which recentre and VR turn or raise.
  const eye = new Array(7);
  const moved = () => {
    const p = kit.ctx?.cameraPosition, r = kit.ctx?.cameraRotation;
    return p?.x !== eye[0] || p?.y !== eye[1] || p?.z !== eye[2] || r?.x !== eye[3] || r?.y !== eye[4] || r?.z !== eye[5] || r?.w !== eye[6];
  };
  const remember = state => {
    if (!playing) return;
    const p = kit.ctx?.cameraPosition, r = kit.ctx?.cameraRotation;
    eye[0] = p?.x; eye[1] = p?.y; eye[2] = p?.z; eye[3] = r?.x; eye[4] = r?.y; eye[5] = r?.z; eye[6] = r?.w;
    drawn = { profile: kit.metrics?.id, artwork: state.artwork, hudScale: state.hudScale };
  };
  // A song video is never skipped: each update drives its decoder and frames.
  const unchanged = next => {
    // Song time and beat phase move on every playing frame: leave at once then.
    if (!drawn || next.positionSec !== view.positionSec || next.beatPhase !== view.beatPhase) return false;
    if (current(next)?.video || !sameView(view, next) || kit.metrics?.id !== drawn.profile) return false;
    if (moved()) return false;
    const song = current(next);
    // The large cover arrives (and stays pinned in the cache) through this call.
    return (song?.largeArtwork?.() ?? song?.coverImage ?? null) === drawn.artwork &&
      (next.xr ? null : portraitHudScale()) === drawn.hudScale;
  };
  const snapshot = () => {
    const state = model(view, actions, video);
    if (playing) actions.xrVideo?.(state.videoFrame);
    return state;
  };
  const initialState = snapshot();
  const shared = factory({ kit, menu: kit.menu }, { model: initialState, actions: intents(getView, actions) });
  const syncHudLock = () => {
    if (!playing) return;
    // Keep every left HUD/scroll part screen-stable regardless of hudPlate.
    // Intentional world-anchored feedback retains its separate native policy.
    const parts = shared.parts.filter(part => part.name !== 'hud-feedback' && part.name !== 'hud-feedback-right');
    if (lockedXr === view.xr && parts.length === lockedParts.length && parts.every((part, i) => part === lockedParts[i])) return;
    unlock(); lockedParts = parts; lockedXr = view.xr;
    unlock = view.xr === false ? lockWebcamHud(kit, parts) : () => {};
  };
  syncHudLock();
  remember(initialState);
  return {
    get parts() { return shared.parts; },
    get view() { return view; },
    reveal(options) { if (!removed) shared.reveal(options); },
    update(next) {
      if (removed || (next && playing && unchanged(next))) return;
      view = next ?? view;
      drawn = null;
      const state = snapshot();
      shared.update(state);
      syncHudLock();
      remember(state);
    },
    remove() { if (!removed) { removed = true; if (playing) actions.xrVideo?.(null); video?.release(); unlock(); shared.remove(); } },
  };
}

// Views are plain data rebuilt each frame; images, video and callbacks compare by identity.
function sameView(a, b, depth = 0) {
  if (Object.is(a, b)) return true;
  if (depth > 2 || !a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (!Array.isArray(a)) {
    const proto = Object.getPrototypeOf(a);
    if (proto && Object.getPrototypeOf(proto)) return false;
  } else if (!Array.isArray(b) || a.length !== b.length) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const key of keys) if (!Object.hasOwn(b, key) || !sameView(a[key], b[key], depth + 1)) return false;
  return true;
}

const named = (actions, publicName, hostName = publicName) => has(actions, hostName) ? { [publicName]: () => actions[hostName]() } : {};

function pauseModel(view, actions) {
  const song = current(view), identity = identities(view);
  const enabled = (name, capability) => identity && available(view, actions, name, capability);
  const interruption = view.interruption?.kind;
  const base = {
    playlist: { id: id(view.playlist?.id), name: copy(view.playlist?.name) },
    song: { id: id(song?.id), title: copy(song?.title), artist: copy(song?.artist), artwork: song?.coverImage ?? null,
      time: songTime(view), position: songPosition(view), progress: progress(view) },
    pausedLabel: 'Paused', score: score(view.score),
    resumeCountdown: view.resumeCountdown && { label: view.resumeCountdown.label, progress: view.resumeCountdown.progress },
    channels: ['music', 'sfx'].map(key => {
      const value = volume(view, key), enabled = available(view, actions, 'volume', value !== null);
      return { id: key, label: key === 'music' ? 'Music' : 'SFX', value: number(value), enabled, disabled: !enabled,
        canDecrease: value !== null && value > 0, canIncrease: value !== null && value < 10 };
    }),
    busy: view.busy, disabled: view.disabled,
  };
  // icydw Workout Interrupted (Derrick): the VR/AR session ended, or the webcam connection was lost.
  // One main action (Re-enter, or a waiting note that resumes by itself) and End workout.
  if (interruption) return { ...base, title: 'Workout Interrupted', pausedLabel: null, resumeCountdown: undefined, controls: {
    resume: interruption === 'webcam' ? control('Waiting for camera…', false)
      : control(interruption === 'ar' ? 'Re-enter AR' : 'Re-enter VR', enabled('resume', view.canRejoin)),
    restartSong: null, nextSong: null, recalibrate: null,
    exitWorkout: control('End workout', enabled('end', view.canEnd)),
  } };
  return {
    ...base,
    controls: {
      resume: control('Resume', enabled('resume', view.canResume)),
      restartSong: control('Restart song', enabled('restart', view.canRestart)),
      // j5wxz: a lock-step run (Radio; later a lobby) has no Next song: it would leave the station.
      nextSong: view.lockStep === true ? null : control('Next song', enabled('nextSong', view.canNextSong)),
      recalibrate: control('Recalibrate', enabled('recalibrate', view.canRecalibrate)),
      exitWorkout: control('Exit workout', enabled('end', view.canEnd)),
    },
  };
}

export function renderPausedV2(kit, view, actions = {}) {
  return present(createPauseScreen, kit, view, actions, pauseModel, (getView, host) => {
    const audio = delta => channelId => {
      if (!['music', 'sfx'].includes(channelId)) return;
      const value = volume(getView(), channelId);
      if (value !== null) host.volume(channelId, Math.max(0, Math.min(10, value + delta)));
    };
    return { ...named(host, 'resume'), ...named(host, 'restartSong', 'restart'), ...named(host, 'nextSong'),
      ...named(host, 'recalibrate'), ...named(host, 'exitWorkout', 'end'),
      ...(has(host, 'volume') ? { decreaseAudio: audio(-1), increaseAudio: audio(1) } : {}) };
  });
}

const preparationError = view => view.conversionPending === true ? 'Server conversion pending'
  : view.signInRequired === true ? 'Sign in to play this song.'
  : copy(view.error) ? "Couldn't load the next song." : null;
const preparing = view => view.preparing === true || Boolean(preparationError(view) || copy(view.loadingPhase));
function preparationHint(view) {
  if (view.conversionPending === true && ['queued', 'leased'].includes(view.pendingState) && known(view.pendingObservedAt)) {
    return `Last seen: ${view.pendingState} · ${new Date(view.pendingObservedAt).toLocaleTimeString('en-GB', { hour12: false })}`;
  }
  return known(view.loadedBytes) ? `${view.loadedBytes.toLocaleString('en-US')}${known(view.totalBytes) ? ` / ${view.totalBytes.toLocaleString('en-US')}` : ''} bytes` : null;
}
// The chart is not on the server yet: the athlete sees the queue, not a loader.
const notConverted = view => view.notConverted === true && ['queued', 'leased'].includes(view.queueState);
const minutes = sec => Math.max(1, Math.round(sec / 60));
/** Queue position and time estimate from optional server fields, or null. */
export function queueEstimateHint(view) {
  const position = known(view.queuePosition) && view.queuePosition >= 1 ? `#${Math.round(view.queuePosition)}` : null;
  let eta = null;
  if (known(view.etaSecondsMin) && known(view.etaSecondsMax) && view.etaSecondsMax >= view.etaSecondsMin) {
    const low = minutes(view.etaSecondsMin), high = minutes(view.etaSecondsMax);
    eta = low === high ? `about ${low} min` : `about ${low}–${high} min`;
  } else if (known(view.etaSeconds)) eta = `about ${minutes(view.etaSeconds)} min`;
  if (view.etaOverdue === true) eta = 'taking longer than usual';
  // '•' as in the kit's preview copy: a middle dot is near-invisible at the muted hint size.
  if (view.queueState === 'leased') return ['Converting now', eta].filter(Boolean).join(' • ');
  if (position) return eta ? `${position} • ${eta}` : `${position} in line`;
  return eta;
}
function preparationLabel(phase) {
  if (!phase) return null;
  if (phase === 'Preparing song on server…' || phase === 'queued') return 'Preparing your workout';
  if (['Loading saved song', 'download', 'metadata', 'acquiring'].includes(phase)) return 'Loading your song';
  if (['package', 'import', 'inspecting'].includes(phase)) return 'Opening your song';
  if (['convert', 'converting', 'validating', 'persisting'].includes(phase)) return 'Creating your moves';
  if (phase === 'Applying workout mode') return 'Setting your workout mode';
  if (phase === 'Applying prepared chart') return 'Loading your moves';
  if (['Starting workout', 'host-attach', 'xr-presentation', 'selection-settling', 'session-start',
    'camera-acquisition', 'video-readiness', 'tracking-model'].includes(phase)) return 'Starting your workout';
  // Initial preparation and unrecognized producer phases must never expose internal tags.
  return 'Getting your song ready';
}
function betweenModel(view, actions) {
  const song = view.nextSong, playlistId = id(view.playlist?.id), songId = id(song?.id);
  const identity = Boolean(playlistId && songId), queued = notConverted(view);
  const error = queued ? null : preparationError(view), loading = preparing(view);
  // A detached pending operation uses the public recovery footer (Check/Skip/
  // Cancel), not an invented fourth presenter phase or a second loading body.
  const phase = queued ? 'queued' : error ? 'error' : loading ? 'loading' : view.nextReady === true ? 'ready' : null;
  const enabled = (key, capability) => identity && available(view, actions, key, capability);
  const pct = known(view.progressPercent) && view.progressPercent <= 100 ? view.progressPercent : null;
  const fill = phase === 'loading' && !queued && known(view.loadingProgress) && view.loadingProgress <= 1 ? view.loadingProgress : null;
  const waiting = !error && !queued && view.loadingPhase === 'body-readiness';
  let label = queued ? view.queueState === 'leased' ? 'AeroBeat conversion in progress, please wait or try later'
    : 'In line for AeroBeat conversion, please wait or try later' : error ?? preparationLabel(copy(view.loadingPhase));
  if (waiting) label = !view.xr ? 'Step into camera view' : view.needsPose ? 'Hold a T-pose' : 'Keep controllers in view';
  if (label === null && phase === 'ready') label = `Ready${view.countdownPaused === true ? ' · paused'
    : view.countdownPaused === false && known(view.remainingSec) ? ` · starting in ${Math.ceil(view.remainingSec)}` : ''}`;
  if (label === null && phase === 'loading') label = 'Loading next song…';
  const position = songPosition(view, view.nextSongIndex ?? null);
  return {
    playlistId, song: { id: songId, title: copy(song?.title),
      subtitle: [copy(song?.artist), copy(song?.length) ?? time(song?.durationSec)].filter(Boolean).join(' · ') || null,
      artwork: song?.coverImage ?? null },
    phase, heading: 'Up next', positionLabel: [position, copy(view.playlist?.name)].filter(Boolean).join(' · ') || null,
    status: { label, hint: queued ? queueEstimateHint(view) : waiting && view.xr && view.needsPose ? 'Arms out · hold both grips for 1 second' : preparationHint(view), percent: pct === null ? null : `${Math.round(pct)}%`, progress: pct === null ? fill : pct / 100,
      progressLimit: pct === null && fill !== null && !waiting ? view.loadingProgressLimit : null },
    lastSong: view.lastSong || known(view.hitsSoFar) || known(view.minutesSoFar) ? { heading: 'Workout so far', group: null,
      stats: [
        { id: 'minutes', label: 'Minutes', value: number(view.minutesSoFar) ?? 'Unavailable' },
        { id: 'moves', label: 'Hits', value: number(view.hitsSoFar) ?? 'Unavailable' },
        ...(known(view.caloriesEstimate) ? [{ id: 'calories', label: 'Calories (est.)', value: number(view.caloriesEstimate) }] : []),
      ] } : null,
    controls: {
      retry: queued ? null : control(view.conversionPending === true ? 'Check' : view.signInRequired === true ? 'Sign in' : 'Retry', enabled('retry', view.canRetry)),
      skipSong: view.lockStep === true ? null : control('Skip song', enabled('skip', view.canSkip)),
      exitWorkout: control(queued ? 'Return home' : loading ? 'Cancel' : 'Exit workout', enabled('end', loading ? view.canCancel : view.canEnd)),
    },
    // Root distinguishes a cancellable in-flight preparation from an exclusive
    // navigation/exit mutation. Never infer a clear presenter lock from progress.
    busy: view.controlsBusy, disabled: view.disabled,
  };
}

export function renderBetweenV2(kit, view, actions = {}) {
  return present(createBetweenScreen, kit, view, actions, betweenModel, (_getView, host) => ({
    ...named(host, 'retry'), ...named(host, 'skipSong', 'skip'), ...named(host, 'exitWorkout', 'end'),
  }));
}

function resultsModel(view, actions) {
  const stats = [{ id: 'score', label: 'Score', value: score(view.score), emphasis: true }];
  if (known(view.total) && view.total > 1) {
    stats.push({ id: 'songs', label: 'Songs', value: known(view.completedCount) ? `${view.completedCount} of ${view.total}` : null });
  } else {
    stats.push({ id: 'hits', label: 'Hits', value: number(view.hits) }, { id: 'misses', label: 'Misses', value: number(view.misses) });
  }
  const again = Boolean(id(view.playlistId)) && available(view, actions, 'again', view.canPlayAgain);
  const home = available(view, actions, 'home', view.canHome);
  return { playlistId: id(view.playlistId), title: copy(view.title), status: view.end === 'completed' && !view.workout ? 'Completed' : view.end === 'stopped' ? 'Stopped' : null,
    ...(view.workout ? { workout: view.workout } : {}), stats, accountLine: copy(view.accountLine), friendLine: copy(view.friendLine),
    playAgain: { available: again, disabled: !again, label: 'Play again' },
    home: { available: home, disabled: !home, label: view.workout ? 'Home' : 'Back Home' }, busy: view.busy, disabled: view.disabled };
}

export function renderResultsV2(kit, view, actions = {}) {
  return present(createResultsScreen, kit, view, actions, resultsModel, (_getView, host) => ({
    ...named(host, 'playAgain', 'again'), ...named(host, 'home'),
  }));
}

// Preserve the existing feedback lifetime/pop from genuine native event age.
// Unknown age is not a new event; neither this adapter nor the supplier owns a clock.
function feedback(view) {
  const label = copy(view.feedback?.label), age = view.feedback?.ageSec;
  const visible = label !== null && known(age) && age < .5;
  const k = visible ? Math.min(1, age / .12) : 1, c = 1.70158;
  const pop = 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);
  return { label, visible, side: view.feedback?.side === 'right' ? 'right' : 'left', tone: label === 'Miss' ? 'muted' : label === 'Good' ? 'text' : 'highlight',
    opacity: !visible ? 0 : age < .3 ? 1 : Math.max(0, 1 - (age - .3) / .2), scale: .6 + .4 * pop };
}
// The Playing screen owns the decoder, never the clock. Removing it (including
// manual Pause) cancels downloads; resume rejoins at the native HUD position.
function songVideo() {
  let element, source, objectUrl, index, failed = false, lastCheckSec = -Infinity;
  function release() {
    if (!element) return;
    element.pause();
    element.removeAttribute('src');
    element.load();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = null;
    element = null;
  }
  function frame(url, at, seconds, playing) {
    if (url !== source || at !== index) {
      release();
      source = url; index = at; failed = false;
    }
    if (!url || failed) return null;
    if (!element) {
      element = document.createElement('video');
      element.crossOrigin = 'anonymous';
      element.muted = true;
      element.playsInline = true;
      element.preload = 'auto';
      if (typeof url !== 'string') objectUrl = URL.createObjectURL(url);
      element.src = objectUrl ?? url;
    }
    const media = element;
    if (media.error) { failed = true; release(); return null; }
    if (!known(seconds) || seconds >= media.duration) {
      if (!media.paused) media.pause();
      return null;
    }
    if (!playing && !media.paused) media.pause();
    if (!media.readyState || media.seeking) return null;
    // Start at the latest native position, including a nonzero cut or resume.
    // Don't chase a moving target while the decoder is still buffering.
    if (media.paused) {
      if (playing || Math.abs(media.currentTime - seconds) > .04) media.currentTime = seconds;
      lastCheckSec = -Infinity;
    } else if (media.readyState >= 2 && (seconds < lastCheckSec || seconds - lastCheckSec >= .5)) {
      // Check the first decoded frame, then twice per song second.
      lastCheckSec = seconds;
      if (Math.abs(media.currentTime - seconds) > .1) media.currentTime = seconds;
    }
    if (playing && media.paused) media.play().catch(error => {
      if (element === media && error.name !== 'AbortError') { failed = true; release(); }
    });
    return !media.seeking && media.readyState >= 2 && media.videoWidth && media.videoHeight ? media : null;
  }
  return { frame, release };
}

const LEVELS = Array.from({ length: 6 }, (_, level) => Object.freeze({ label: 'Level',
  dots: Object.freeze(Array.from({ length: 5 }, (_, i) => i < level)) }));
function playingModel(view, actions, video) {
  const song = current(view), at = index(view), next = at === null ? null : songs(view)[at + 1];
  const level = Number.isInteger(view.level) && view.level >= 0 && view.level <= 5 ? view.level : null;
  const enabled = identities(view) && available(view, actions, 'pause', view.canPause);
  const hold = known(view.pauseHoldProgress) && view.pauseHoldProgress <= 1 ? view.pauseHoldProgress : null;
  const pauseLabel = view.pointerMode ? 'Pause' : view.xr === false ? `Hold T-pose to pause${hold === null ? '' : ` · ${Math.round(hold * 100)}%`}` : 'Click stick to pause';
  return { playlistId: id(view.playlist?.id), songId: id(song?.id), playlist: copy(view.playlist?.name), title: copy(song?.title), artist: copy(song?.artist),
    position: songPosition(view), time: songTime(view), next: at === null ? null : next ? (copy(next.title) ? `Next: ${next.title}` : null) : 'Last song',
    artwork: song?.largeArtwork?.() ?? song?.coverImage ?? null, progress: progress(view),
    videoFrame: video?.frame(song?.video, at, view.positionSec, view.playing === true) ?? null,
    difficulty: level === null ? null : LEVELS[level],
    scoreLabel: 'SCORE', score: score(view.score), comboLabel: 'Combo',
    combo: view.combo === 0 ? '0' : known(view.combo) ? `×${view.combo}` : null,
    multiplier: view.combo === 0 && view.multiplier === 'x1' ? '1x' : copy(view.multiplier),
    beatPhase: view.playing === true && known(view.beatPhase) && view.beatPhase < 1 ? view.beatPhase : null,
    feverIntensity: view.feverIntensity,
    feedback: feedback(view),
    // Retain the prior host HUD's actual glance appearance, not supplier policy.
    glance: view.glance ?? { panelOpacity: .55, pauseOpacity: .6 },
    // Phone portrait only (the presenter ignores it elsewhere): URL variant or camTune slider.
    hudScale: view.xr ? null : portraitHudScale(),
    pause: { ...control(pauseLabel, enabled), holdProgress: hold ?? 0 }, busy: view.busy, disabled: view.disabled };
}

export function renderPlayingV2(kit, view, actions = {}) {
  return present(createPlayingScreen, kit, view, actions, playingModel, (_getView, host) => named(host, 'pause'), true);
}
