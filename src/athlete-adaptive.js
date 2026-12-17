// @ts-check
// Adaptive difficulty in the live game (athlete-score plan slice 3a, Bead aerobeat-web-assembly-3r8t.4).
// Plan: .plans/2026-12-01-athlete-score.md, sections 2, 3 and 5.
//
// Automatic picks the difficulty; every host can request a fixed chart. A song's packages are
// siblings. At song start the controller (aerobeat-web-gameplay athlete-rating.js) picks the starting
// chart from the athlete's rating; during play it is fed every judgement and asked at each 4-bar
// boundary whether to change level; a change is applied at a chart seam (chart-seam.js) at least one
// visible note lead ahead, in the content runtime first and then in the gameplay coordinator, so the
// score, combo and past judgements carry over and nothing already on screen changes. At song end the
// rating is updated and stored.
//
// Only webcam and VR Play count (Visual Test and recorded Test never create a run).
// Guests keep their four ratings in sessionStorage; signed-in rating storage (slice 4) replaces the
// store through AeroGame.setAthleteRatingStore().

import { athleteRatingKeys, athleteScore, blendScore, chartSeamRules, createDifficultyController, findChartSeam, newRating, songSummary, updateRating } from "@aerobeat/web-gameplay";

/** Chart stars of each BeatSaver difficulty (bsgen: Easy 2 .. ExpertPlus 6). */
export const difficultyLevels = Object.freeze({ Easy: 2, Normal: 3, Hard: 4, Expert: 5, ExpertPlus: 6 });
/** @typedef {{mode: 'automatic'} | {mode: 'fixed', level: keyof typeof difficultyLevels}} AthleteDifficulty */
/** Manual difficulty is free. Invalid/absent difficulty is Automatic; paid is ignored for compatibility.
 * @param {unknown} difficulty @param {{paid?: unknown}} [options] @returns {Readonly<AthleteDifficulty>}
 */
export function effectiveAthleteDifficulty(difficulty, options = {}) {
  if (typeof difficulty === "number" && Number.isInteger(difficulty) && difficulty >= 1 && difficulty <= 5) {
    const level = /** @type {keyof typeof difficultyLevels} */ (Object.keys(difficultyLevels)[difficulty - 1]);
    return Object.freeze({ mode: "fixed", level });
  }
  return Object.freeze({ mode: "automatic" });
}
/** Select the incoming chart before authored Play can pin its package. Automatic
 * retains the family's existing first-entry policy; manual never substitutes.
 * @template {{difficultyId: string, packageId: string}} T
 * @param {readonly T[]} entries @param {unknown} difficulty @returns {T}
 */
export function initialPreparedDifficulty(entries, difficulty) {
  const choice = effectiveAthleteDifficulty(difficulty);
  const entry = choice.mode === "fixed" ? entries.find((entry) => entry.difficultyId === choice.level) : entries[0];
  if (!entry) throw new Error(choice.mode === "fixed" ? `fixed_difficulty_unavailable:${choice.level}` : "Prepared family has no difficulty");
  return entry;
}
/** Bars between controller checks (multiples of 8 close a section). */
export const adaptiveBarsPerCheck = 4;
/** Extra time past the visible note lead before a switch point, covering a frame and the async content swap. */
export const adaptiveSwitchMarginMs = 250;
/** Songs stopped earlier than this (and not completed) do not change the rating (plan section 1). */
export const adaptiveMinimumCountedSeconds = 60;
/** A browser session gap that starts a new session clock. */
export const adaptiveSessionGapMs = 60 * 60 * 1000;
const GUEST_STORAGE_KEY = "aerobeat.athleteScore.guest.v1";

/** @typedef {"flow-webcam" | "flow-vr" | "boxing-webcam" | "boxing-vr"} RatingKey */
/** @typedef {{R:number, sigma:number, sections:number}} Rating */
/**
 * @typedef {{
 *   version: 1,
 *   ratings: Partial<Record<RatingKey, Rating>>,
 *   playSeconds: Partial<Record<RatingKey, number>>,
 *   mostRecentKey: RatingKey | null,
 *   sessionStartedAtMs: number | null,
 *   lastPlayedAtMs: number | null,
 *   songsThisSession: number
 * }} AthleteRatingState
 */
/** @typedef {{eventId?: unknown, centerTimestampMs: number, intervalEndTimestampMs?: number, type?: unknown, authoredBeat?: unknown}} AdaptiveChartEvent */
/** @typedef {{shadow?: boolean, tier?: string, result?: string, beatCenterTimestampMs: number}} AdaptiveJudgement */
/** @typedef {{session?: {state?: string, timelinePositionMs?: number}, generation?: number, judgements?: readonly AdaptiveJudgement[], hazardOutcomes?: readonly {kind: string, result: string, committedTimelinePositionMs: number}[], obstacleOutcomes?: readonly {result: string, intervalStartTimestampMs: number}[]}} AdaptiveGameplaySnapshot */
/** @typedef {{getSnapshot: () => AdaptiveGameplaySnapshot, applyLiveChartSwap: (configuration: Record<string, unknown>) => unknown}} AdaptiveGameplayService */
/** @typedef {{getSnapshot: () => {selectedVariant: {mode: string} | null, resolvedEvents: readonly AdaptiveChartEvent[]}, swapSiblingChart: (difficulty: string, options: {switchAtMs: number, spawnLeadMs: number}) => Promise<unknown>}} AdaptiveContentService */
/** @typedef {{ load: () => AthleteRatingState, save: (state: AthleteRatingState) => void, kind?: string }} AthleteRatingStore */

/** @param {"flow" | "boxing"} mode @param {"xr" | "camera"} input @returns {RatingKey} */
export function athleteRatingKeyFor(mode, input) { return /** @type {RatingKey} */ (`${mode}-${input === "xr" ? "vr" : "webcam"}`); }

/** @returns {AthleteRatingState} */
export function emptyAthleteRatingState() { return { version: 1, ratings: {}, playSeconds: {}, mostRecentKey: null, sessionStartedAtMs: null, lastPlayedAtMs: null, songsThisSession: 0 }; }

/** Validate stored state; anything malformed is dropped (a guest just starts fresh). @param {unknown} value @returns {AthleteRatingState} */
export function normalizeAthleteRatingState(value) {
  const state = emptyAthleteRatingState();
  if (!value || typeof value !== "object") return state;
  const raw = /** @type {Record<string, Record<string, number> | number | string | null>} */ (value);
  if (raw.version !== 1) return state;
  for (const key of athleteRatingKeys) {
    const rating = raw.ratings?.[key];
    if (rating && Number.isFinite(rating.R) && Number.isFinite(rating.sigma) && rating.sigma > 0 && Number.isInteger(rating.sections) && rating.sections >= 0) state.ratings[/** @type {RatingKey} */ (key)] = { R: rating.R, sigma: rating.sigma, sections: rating.sections };
    const seconds = raw.playSeconds?.[key];
    if (Number.isFinite(seconds) && seconds > 0) state.playSeconds[/** @type {RatingKey} */ (key)] = seconds;
  }
  if (athleteRatingKeys.includes(raw.mostRecentKey)) state.mostRecentKey = raw.mostRecentKey;
  if (Number.isFinite(raw.sessionStartedAtMs)) state.sessionStartedAtMs = raw.sessionStartedAtMs;
  if (Number.isFinite(raw.lastPlayedAtMs)) state.lastPlayedAtMs = raw.lastPlayedAtMs;
  if (Number.isInteger(raw.songsThisSession) && raw.songsThisSession >= 0) state.songsThisSession = raw.songsThisSession;
  return state;
}

/**
 * Guest ratings for this browser session (sessionStorage). Storage failures (private mode, quota)
 * degrade to an in-memory copy.
 * @param {Storage | null} [storage]
 * @returns {AthleteRatingStore}
 */
export function createGuestAthleteRatingStore(storage = typeof sessionStorage === "undefined" ? null : sessionStorage) {
  let memory = emptyAthleteRatingState();
  return Object.freeze({
    kind: "guest-session",
    load() {
      try { const text = storage?.getItem(GUEST_STORAGE_KEY); if (text) memory = normalizeAthleteRatingState(JSON.parse(text)); } catch { /* keep memory */ }
      return structuredClone(memory);
    },
    save(state) {
      memory = normalizeAthleteRatingState(state);
      try { storage?.setItem(GUEST_STORAGE_KEY, JSON.stringify(memory)); } catch { /* memory only */ }
    }
  });
}
export const guestAthleteRatingStorageKey = GUEST_STORAGE_KEY;

/**
 * Session clock: a session starts at the first song and ends after an hour without play.
 * @param {AthleteRatingState} state @param {number} nowMs
 * @returns {{state: AthleteRatingState, sessionMinutesAtStart: number, firstSongOfSession: boolean}}
 */
export function beginAthleteSong(state, nowMs) {
  const fresh = state.sessionStartedAtMs === null || state.lastPlayedAtMs === null ? state.sessionStartedAtMs === null || nowMs - state.sessionStartedAtMs > adaptiveSessionGapMs : nowMs - state.lastPlayedAtMs > adaptiveSessionGapMs;
  const next = fresh ? { ...state, sessionStartedAtMs: nowMs, songsThisSession: 0 } : state;
  return { state: next, sessionMinutesAtStart: Math.max(0, (nowMs - Number(next.sessionStartedAtMs)) / 60000), firstSongOfSession: next.songsThisSession === 0 };
}

/**
 * The available sibling closest to a level (ties go to the easier chart).
 * @template {{difficultyId: string}} T
 * @param {readonly T[]} difficulties @param {number} level
 * @returns {T | null}
 */
export function nearestDifficulty(difficulties, level) {
  let best = null, bestDistance = Infinity;
  for (const entry of difficulties) {
    const stars = difficultyLevels[/** @type {keyof typeof difficultyLevels} */ (entry.difficultyId)];
    if (stars === undefined) continue;
    const distance = Math.abs(stars - level);
    if (distance < bestDistance || (distance === bestDistance && best && stars < difficultyLevels[/** @type {keyof typeof difficultyLevels} */ (best.difficultyId)])) { best = entry; bestDistance = distance; }
  }
  return best;
}

/** Blended 0..100 athlete score of a stored state. @param {AthleteRatingState} state */
export function blendedAthleteScore(state) {
  return blendScore(state.ratings, state.playSeconds, state.mostRecentKey ? { mostRecentKey: state.mostRecentKey } : {});
}

/**
 * Plan one Play song: the rating key, the controller and the starting chart.
 * @param {{
 *   store: AthleteRatingStore, nowMs: number, mode: "flow" | "boxing", input: "xr" | "camera", difficulty?: AthleteDifficulty,
 *   carry?: { ratingKey: string, from: string, next: string } | null,
 *   collection: {collectionId: string, difficulties: readonly {difficultyId: string, packageId: string, packageKey: string}[]} | null
 * }} options
 */
export function planAdaptiveSong({ store, nowMs, mode, input, collection, carry = null, difficulty = { mode: "automatic" } }) {
  const ratingKey = athleteRatingKeyFor(mode, input);
  const known = (collection?.difficulties ?? []).filter((entry) => Object.hasOwn(difficultyLevels, entry.difficultyId));
  if (difficulty.mode === "fixed") {
    const start = known.find((entry) => entry.difficultyId === difficulty.level);
    if (!start || !collection) throw new Error(`fixed_difficulty_unavailable:${difficulty.level}`);
    const state = store.load(), begun = beginAthleteSong(state, nowMs);
    return Object.freeze({ disabled: false, difficulty, ratingKey, mode, input, collection, controller: null, ratingBefore: state.ratings[ratingKey] ?? newRating(), scoreBefore: blendedAthleteScore(state), sessionMinutesAtStart: begun.sessionMinutesAtStart, firstSongOfSession: begun.firstSongOfSession, start });
  }
  if (!collection || known.length < 2) return Object.freeze({ disabled: true, ratingKey, reason: collection ? "song has one chart" : "song is not in the library" });
  const begun = beginAthleteSong(store.load(), nowMs);
  store.save(begun.state);
  const before = begun.state.ratings[ratingKey] ?? newRating();
  const options = { rating: before, sessionMinutesAtStart: begun.sessionMinutesAtStart, firstSongOfSession: begun.firstSongOfSession };
  let controller = createDifficultyController(options);
  let start = /** @type {NonNullable<ReturnType<typeof nearestDifficulty>>} */ (nearestDifficulty(known, controller.getLevel()));
  if (!begun.firstSongOfSession && carry?.ratingKey === ratingKey && carry.from === start.difficultyId) {
    const next = known.find(entry => entry.difficultyId === carry.next);
    if (next && difficultyLevels[next.difficultyId] === difficultyLevels[start.difficultyId] + 1) {
      start = next;
      controller = createDifficultyController({ ...options, carriedLevel: difficultyLevels[next.difficultyId] });
    }
  }
  return Object.freeze({ disabled: false, difficulty, ratingKey, mode, input, collection: Object.freeze({ collectionId: collection.collectionId, difficulties: Object.freeze(known) }), controller, ratingBefore: before, scoreBefore: blendedAthleteScore(begun.state), sessionMinutesAtStart: begun.sessionMinutesAtStart, firstSongOfSession: begun.firstSongOfSession, start });
}

/**
 * One live adaptive song. `deps` gives the run the live services (the element's content runtime and
 * gameplay coordinator) and the current visible note lead.
 * @param {Exclude<ReturnType<typeof planAdaptiveSong>, {disabled: true}> & {packageBound?: boolean}} plan
 * @param {{
 *   content: AdaptiveContentService, gameplay: AdaptiveGameplayService,
 *   visibleLeadMs: () => number,
 *   syncContentPlayback: () => void,
 *   siblings: ReadonlyMap<string, {difficulty: string, packageId: string, resolvedEvents: readonly AdaptiveChartEvent[]}>,
 *   timing: {bpm: number, offsetMs: number, beatsPerBar?: number},
 *   sessionGeneration: number,
 *   scheduleMixedStep?: (difficultyId: string, notBeforeMs: number, spawnLeadMs: number) => number | null,
 *   onContentSpliced?: () => void
 * }} deps
 */
export function createAdaptiveSongRun(plan, deps) {
  const { controller } = plan;
  const beatsPerBar = deps.timing.beatsPerBar ?? 4;
  const msPerBoundary = adaptiveBarsPerCheck * beatsPerBar * 60000 / deps.timing.bpm;
  let served = plan.start.difficultyId;
  let boundaryIndex = 1;
  let judgementCursor = 0, hazardCursor = 0, obstacleCursor = 0;
  /** @type {{timeMs: number, tier: string}[]} */
  let pending = [];
  /** @type {string[]} */
  const log = [`start on ${served} (level ${difficultyLevels[/** @type {keyof typeof difficultyLevels} */ (served)]}); siblings ${[...deps.siblings.keys()].join(", ")}; rating ${plan.ratingBefore.R.toFixed(2)} ± ${plan.ratingBefore.sigma.toFixed(2)}`];
  /** @type {{bar: number, from: string, to: string, switchAtMs: number, beat: number, decidedAtMs: number}[]} */
  const swaps = [];
  let swapping = false;
  let disabledReason = /** @type {string | null} */ (null);
  let nextSwitch = /** @type {{to: string, switchAtMs: number} | null} */ (null);
  const modeAtStart = plan.mode;
  // Controller suggestions may run ahead of the accepted Mixed cuts. Rate the
  // actual note times, retaining the open section across sparse boundaries.
  /** @param {string} id */
  const starsOf = id => difficultyLevels[/** @type {keyof typeof difficultyLevels} */ (id)];
  let boundRating = plan.ratingBefore, starSum = 0;
  const levels = new Set();
  /** @type {Array<ReturnType<NonNullable<typeof controller>['getSnapshot']>['sections'][number]>} */
  const boundSections = [];

  /** @param {number} nowMs */
  function advanceMixed(nowMs) {
    if (plan.packageBound && nextSwitch && nowMs >= nextSwitch.switchAtMs) {
      served = nextSwitch.to;
      nextSwitch = null;
    }
  }

  /** @param {number} bar @param {number} nowMs */
  function tryMixedStep(bar, nowMs) {
    if (!controller || !deps.scheduleMixedStep || nextSwitch) return;
    const current = starsOf(served);
    const direction = Math.sign(controller.getLevel() - current);
    if (!direction) return;
    const to = plan.collection.difficulties.find(d => starsOf(d.difficultyId) === current + direction)?.difficultyId;
    if (!to) return;
    const leadMs = Math.max(1, deps.visibleLeadMs());
    const notBeforeMs = nowMs + leadMs + adaptiveSwitchMarginMs;
    try {
      const switchAtMs = deps.scheduleMixedStep(to, notBeforeMs, leadMs);
      if (switchAtMs === null || !Number.isFinite(switchAtMs) || switchAtMs < notBeforeMs) return;
      nextSwitch = Object.freeze({ to, switchAtMs });
      const beat = (switchAtMs - deps.timing.offsetMs) * deps.timing.bpm / 60000;
      swaps.push({ bar, from: served, to, switchAtMs, beat, decidedAtMs: nowMs });
      log.push(`bar ${bar}: scheduled ${served} -> ${to} at ${switchAtMs} ms`);
    } catch (error) {
      log.push(`bar ${bar}: switch to ${to} refused (${String(error)})`);
    }
  }
  /** @param {number} seconds */
  function rateBoundSections(seconds) {
    const sections = controller?.getSnapshot().sections ?? [];
    for (const section of sections.slice(boundSections.length)) {
      const actual = Object.freeze({ ...section, stars: starSum / section.notes, singleLevel: levels.size === 1 ? [...levels][0] : null });
      boundSections.push(actual);
      if (actual.counted) boundRating = updateRating(boundRating, actual, { sessionMinutes: plan.sessionMinutesAtStart + seconds / 60 });
      starSum = 0;
      levels.clear();
    }
  }

  /** Collect new judgements and hazard/wall contacts from the gameplay snapshot. @param {AdaptiveGameplaySnapshot} snapshot */
  function collect(snapshot) {
    const judgements = snapshot.judgements ?? [];
    for (; judgementCursor < judgements.length; judgementCursor += 1) {
      const entry = judgements[judgementCursor];
      if (entry.shadow) continue;
      pending.push({ timeMs: Number(entry.beatCenterTimestampMs), tier: typeof entry.tier === "string" ? entry.tier : entry.result === "hit" ? "great" : entry.result === "ignored" ? "ignored" : "miss" });
    }
    const hazards = snapshot.hazardOutcomes ?? [];
    for (; hazardCursor < hazards.length; hazardCursor += 1) {
      const entry = hazards[hazardCursor];
      if (entry.result === "contact") pending.push({ timeMs: Number(entry.committedTimelinePositionMs), tier: entry.kind === "bomb" ? "bomb" : "wall" });
    }
    // Boxing walls only appear here (Flow walls are already hazard outcomes).
    const obstacles = modeAtStart === "boxing" ? snapshot.obstacleOutcomes ?? [] : [];
    for (; obstacleCursor < obstacles.length; obstacleCursor += 1) {
      const entry = obstacles[obstacleCursor];
      if (entry.result === "contact") pending.push({ timeMs: Number(entry.intervalStartTimestampMs), tier: "wall" });
    }
  }

  /** Feed the controller everything due before `beforeMs`, in note time order. @param {number} beforeMs */
  function feed(beforeMs) {
    const due = pending.filter((entry) => entry.timeMs < beforeMs).sort((a, b) => a.timeMs - b.timeMs);
    pending = pending.filter((entry) => entry.timeMs >= beforeMs);
    for (const entry of due) {
      controller?.recordJudgement(/** @type {import("@aerobeat/web-gameplay").AthleteJudgementTier} */ (entry.tier));
      if (!plan.packageBound || entry.tier === "ignored") continue;
      const cut = swaps.findLast(swap => swap.switchAtMs <= entry.timeMs);
      const stars = starsOf(cut?.to ?? plan.start.difficultyId);
      starSum += stars;
      levels.add(stars);
    }
  }

  /** Called every display frame while Play is running. */
  function frame() {
    if (disabledReason) return;
    const snapshot = deps.gameplay.getSnapshot();
    const variant = deps.content.getSnapshot().selectedVariant;
    if (variant && variant.mode !== modeAtStart) { disable(`mode changed to ${variant.mode}; adaptive difficulty off for this song`); return; }
    // Fixed runs read judgements only at finish; no live controller, section or rating mutation.
    if (!controller) return;
    collect(snapshot);
    if (snapshot.session?.state !== "playing") return;
    const nowMs = Number(snapshot.session.timelinePositionMs);
    advanceMixed(nowMs);
    let crossed = null;
    while (deps.timing.offsetMs + boundaryIndex * msPerBoundary <= nowMs) {
      const boundaryMs = deps.timing.offsetMs + boundaryIndex * msPerBoundary;
      feed(boundaryMs);
      const decision = controller.decide({ bar: boundaryIndex * adaptiveBarsPerCheck, songSeconds: boundaryMs / 1000 });
      if (plan.packageBound) {
        rateBoundSections(boundaryMs / 1000);
        if (boundaryMs + msPerBoundary > nowMs) tryMixedStep(boundaryIndex * adaptiveBarsPerCheck, nowMs);
        boundaryIndex += 1;
        continue;
      }
      if (!/ hold at /u.test(` ${decision.reason.replace(/^bar \d+: /u, "")}`) || decision.reason.includes("stopped")) log.push(decision.reason);
      crossed = { beat: boundaryIndex * adaptiveBarsPerCheck * beatsPerBar, bar: boundaryIndex * adaptiveBarsPerCheck };
      boundaryIndex += 1;
    }
    if (crossed && !swapping) void trySwap(crossed, nowMs);
  }

  /** @param {{beat: number, bar: number}} boundary @param {number} nowMs */
  async function trySwap(boundary, nowMs) {
    const wanted = controller && nearestDifficulty(plan.collection.difficulties, controller.getLevel());
    if (!wanted || wanted.difficultyId === served) return;
    const sibling = deps.siblings.get(wanted.difficultyId);
    if (!sibling) { log.push(`bar ${boundary.bar}: ${wanted.difficultyId} not loaded`); return; }
    const leadMs = Math.max(1, deps.visibleLeadMs());
    const content = deps.content.getSnapshot();
    // 0.1.1 (m5ix.25): the VR chart (and its VR siblings) keeps its 200 ms floor across the seam.
    const vrChart = content.selectedVariant?.rulesetId === "boxing_collider_vr_v1";
    const seam = findChartSeam({ oldEvents: content.resolvedEvents, newEvents: sibling.resolvedEvents, timing: deps.timing, boundaryBeat: boundary.beat, mode: modeAtStart, ...(vrChart ? { gapMs: chartSeamRules.boxingVrGapMs } : {}), notBeforeMs: nowMs + leadMs + adaptiveSwitchMarginMs });
    if (!seam) { log.push(`bar ${boundary.bar}: switch to ${wanted.difficultyId} delayed, no seam in 8 beats after the lead time`); return; }
    const from = served;
    swapping = true; nextSwitch = { to: wanted.difficultyId, switchAtMs: seam.switchAtMs };
    const generation = deps.gameplay.getSnapshot().generation;
    try {
      deps.syncContentPlayback();
      await deps.content.swapSiblingChart(wanted.difficultyId, { switchAtMs: seam.switchAtMs, spawnLeadMs: leadMs });
      deps.onContentSpliced?.();
      if (disabledReason) return;
      const after = deps.content.getSnapshot();
      try {
        deps.gameplay.applyLiveChartSwap({ packageId: sibling.packageId, selectedVariant: after.selectedVariant, resolvedEvents: after.resolvedEvents, switchAtMs: seam.switchAtMs, spawnLeadMs: leadMs });
      } catch (error) {
        // Put the content chart back so what is drawn matches what is judged.
        await deps.content.swapSiblingChart(from, { switchAtMs: seam.switchAtMs, spawnLeadMs: leadMs }).catch(() => disable("content and gameplay charts differ after a refused swap"));
        throw error;
      }
      served = wanted.difficultyId;
      swaps.push({ bar: boundary.bar, from, to: served, switchAtMs: seam.switchAtMs, beat: seam.beat, decidedAtMs: nowMs });
      log.push(`bar ${boundary.bar}: switched ${from} -> ${served} at beat ${seam.beat} (${(seam.switchAtMs / 1000).toFixed(2)} s, slide ${seam.slideBeats} beats)`);
    } catch (error) {
      log.push(`bar ${boundary.bar}: switch to ${wanted.difficultyId} refused (${error instanceof Error ? String(/** @type {{code?: unknown}} */ (error).code ?? error.message) : String(error)}; generation ${generation})`);
    } finally { swapping = false; nextSwitch = null; }
  }

  /** @param {string} reason */
  function disable(reason) { if (!disabledReason) { disabledReason = reason; log.push(reason); } }

  /**
   * End of song: close the last section and return the new rating (null when the song does not count).
   * @param {"completed" | "stopped" | "restart" | "disconnected"} reason
   */
  function finish(reason) {
    const snapshot = deps.gameplay.getSnapshot();
    collect(snapshot);
    advanceMixed(Number(snapshot.session?.timelinePositionMs));
    const songSeconds = Math.max(0, Number(snapshot.session?.timelinePositionMs ?? 0) / 1000);
    if (disabledReason) return { counted: false, why: disabledReason, songSeconds };
    if (reason !== "completed" && songSeconds < adaptiveMinimumCountedSeconds) { log.push(`song ${reason} at ${songSeconds.toFixed(1)} s: not counted`); return { counted: false, why: `${reason} before ${adaptiveMinimumCountedSeconds} s`, songSeconds }; }
    if (!controller) {
      const notes = pending.filter((entry) => entry.tier !== "ignored");
      const weighted = notes.reduce((sum, entry) => sum + (entry.tier === "great" ? 1 : entry.tier === "good" || entry.tier === "almost" ? 0.75 : 0), 0);
      return { counted: true, songSeconds, summary: { accuracy: notes.length ? weighted / notes.length * 100 : 0, avgStars: notes.length ? difficultyLevels[served] : 0, rating: plan.ratingBefore }, sections: [] };
    }
    feed(Infinity);
    let summary = controller.finishSong(songSeconds);
    let sections = controller.getSnapshot().sections;
    if (plan.packageBound) {
      rateBoundSections(songSeconds);
      sections = boundSections;
      summary = { ...songSummary(sections), rating: boundRating };
    }
    log.push(`song ${reason} at ${songSeconds.toFixed(1)} s: accuracy ${summary.accuracy.toFixed(1)}%, avg stars ${summary.avgStars.toFixed(2)}, rating ${plan.ratingBefore.R.toFixed(2)} -> ${summary.rating.R.toFixed(2)}`);
    return { counted: true, songSeconds, summary, sections: sections.filter((x) => x.counted).map((x) => ({ stars: x.stars, notes: x.notes, s: x.s })) };
  }

  return Object.freeze({
    plan, frame, finish, disable, sessionGeneration: deps.sessionGeneration,
    get servedDifficulty() { return served; },
    snapshot() {
      const c = controller?.getSnapshot() ?? { level: difficultyLevels[served], rating: plan.ratingBefore, sections: [], decisions: [] };
      return Object.freeze({
        ratingKey: plan.ratingKey, mode: plan.mode, input: plan.input,
        servedDifficulty: served, servedLevel: difficultyLevels[/** @type {keyof typeof difficultyLevels} */ (served)],
        controllerLevel: c.level, rating: plan.packageBound ? boundRating : c.rating, ratingBefore: plan.ratingBefore,
        sessionMinutesAtStart: plan.sessionMinutesAtStart, firstSongOfSession: plan.firstSongOfSession, siblingLoadMs: /** @type {{siblingLoadMs?: number}} */ (plan).siblingLoadMs ?? null,
        difficulty: plan.difficulty, siblings: Object.freeze([...deps.siblings.keys()]), nextSwitch, nextCheck: controller ? Object.freeze({ bar: boundaryIndex * adaptiveBarsPerCheck, atMs: deps.timing.offsetMs + boundaryIndex * msPerBoundary }) : null, swaps: Object.freeze([...swaps]),
        sections: plan.packageBound ? Object.freeze([...boundSections]) : c.sections, controllerDecisions: c.decisions, log: Object.freeze([...log]), disabled: disabledReason
      });
    }
  });
}

/**
 * Store a finished song's rating and return the results the end-of-song card shows.
 * @param {AthleteRatingStore} store @param {ReturnType<typeof planAdaptiveSong> & {disabled: false}} plan
 * @param {ReturnType<ReturnType<typeof createAdaptiveSongRun>["finish"]>} finished @param {number} nowMs @param {string} reason
 */
export function recordAdaptiveSong(store, plan, finished, nowMs, reason) {
  if (!finished.counted || !("summary" in finished) || !finished.summary) return Object.freeze({ counted: false, reason, difficulty: plan.difficulty, why: finished.why, ratingKey: plan.ratingKey, songSeconds: finished.songSeconds });
  if (plan.difficulty.mode === "fixed") return Object.freeze({
    counted: true, reason, difficulty: plan.difficulty, ratingKey: plan.ratingKey, songSeconds: finished.songSeconds,
    accuracy: finished.summary.accuracy, avgStars: finished.summary.avgStars,
    rating: Object.freeze({ before: plan.ratingBefore.R, after: plan.ratingBefore.R, sigmaAfter: plan.ratingBefore.sigma }),
    ratingKeyScore: Object.freeze({ before: athleteScore(plan.ratingBefore.R), after: athleteScore(plan.ratingBefore.R) }),
    athleteScore: Object.freeze({ before: plan.scoreBefore.score0to100, after: plan.scoreBefore.score0to100, blendedR: plan.scoreBefore.blendedR })
  });
  const state = store.load();
  const key = plan.ratingKey;
  const next = { ...state, ratings: { ...state.ratings, [key]: { R: finished.summary.rating.R, sigma: finished.summary.rating.sigma, sections: finished.summary.rating.sections } }, playSeconds: { ...state.playSeconds, [key]: (state.playSeconds[key] ?? 0) + finished.songSeconds }, mostRecentKey: key, lastPlayedAtMs: nowMs, songsThisSession: state.songsThisSession + 1 };
  store.save(next);
  const after = blendedAthleteScore(next);
  return Object.freeze({
    counted: true, reason, difficulty: plan.difficulty, ratingKey: key, songSeconds: finished.songSeconds,
    accuracy: finished.summary.accuracy, avgStars: finished.summary.avgStars,
    rating: Object.freeze({ before: plan.ratingBefore.R, after: finished.summary.rating.R, sigmaAfter: finished.summary.rating.sigma }),
    ratingKeyScore: Object.freeze({ before: athleteScore(plan.ratingBefore.R), after: athleteScore(finished.summary.rating.R) }),
    athleteScore: Object.freeze({ before: plan.scoreBefore.score0to100, after: after.score0to100, blendedR: after.blendedR })
  });
}

/** Boxing punch families the judge can register as hits (guards and knee strikes are not punches). */
const PUNCH_TYPE = /^(straight|hook|uppercut)_(left|right)$/u;

/**
 * The `song_play` activity event for a counted song (web-api `postPlay`, server schema v2).
 * `accuracy` is a percent (0–100); each section's `s` is 0–1. `punches` (Boxing only) counts the
 * punch targets the judge scored as hits. `region` is the ISO country the host derived from the
 * browser locale (web-api `browserRegion()`), omitted when unknown.
 * @param {{
 *   result: ReturnType<typeof recordAdaptiveSong>, sections: readonly {stars: number, notes: number, s: number}[],
 *   song: string | null, completed: boolean, mode: "flow" | "boxing", input: "xr" | "camera",
 *   score: {points: number, combo: number}, judgements: readonly {shadow?: boolean, result?: string, eventId: string}[],
 *   eventTypes: ReadonlyMap<string, string>, region?: string
 * }} o
 */
export function songPlayEvent(o) {
  if (!o.result.counted || !("accuracy" in o.result)) return null;
  const r = o.result;
  const punches = o.mode === "boxing" ? o.judgements.filter((j) => !j.shadow && j.result === "hit" && PUNCH_TYPE.test(o.eventTypes.get(String(j.eventId)) ?? "")).length : undefined;
  return Object.freeze({
    kind: "song_play", difficulty: r.difficulty ?? { mode: "automatic" }, ...(o.song ? { song: o.song } : {}), durationSec: Math.round(r.songSeconds), completed: o.completed,
    mode: o.mode, input: o.input === "xr" ? "vr" : "webcam",
    score: { points: o.score.points, accuracy: Math.round(r.accuracy * 10) / 10, combo: o.score.combo },
    ratingKey: r.ratingKey, sections: o.sections.slice(0, 64).map((x) => ({ stars: x.stars, notes: x.notes, s: Math.round(x.s * 1000) / 1000 })),
    accuracy: Math.round(r.accuracy * 10) / 10, avgStars: Math.round(r.avgStars * 100) / 100,
    rating: { before: r.rating.before, after: r.rating.after },
    ...(punches === undefined ? {} : { punches }),
    ...(typeof o.region === "string" && /^[A-Z]{2}$/u.test(o.region) ? { region: o.region } : {})
  });
}
