// @ts-check
// Radio station host facts (4cfzk.6.5): station list and schedules from web-api, and "now playing"
// from the station clock. The local sample stations are used only with `?stationFixture=1`.
import { answerWithin, unreachable } from './request-limit.js';
import { createStationClock, stationDayStartMs, nowPlaying, upcomingSlots, DAY_MS } from '@aerobeat/web-api';
import { fixtureStations, fixtureSchedule, fixtureStats } from './station-fixture.js';

/** A next slot with less than this left is skipped (plan §5.3 "late in a song"). */
const MIN_REMAINING_MS = 20_000;
/** Do not hold a finished run open for a slot further away than this (the end-of-day final gap). */
const MAX_WAIT_MS = 30_000;
/** Synchronized opens spread their clock reads: a random start, then spaced samples. */
const SYNC_START_JITTER_MS = 1500;
const SYNC_SPACING_MS = 200;
const CLOCK_LIMIT_MS = 5000;
const SYNC_SPACING_JITTER_MS = 100;

/** A station Difficulty choice: AeroBeat charts only, Auto or one of the five levels.
 * @param {unknown} difficulty @param {unknown} charts */
export function stationChoice(difficulty, charts) {
  return charts === 'aerobeat' && [/** @type {unknown} */ ('auto'), 1, 2, 3, 4, 5].includes(difficulty);
}

/** `failReason` of a slot whose song did not load (plan §4.4).
 * @param {unknown} error @returns {"refused"|"fetch"|"decode"|"version"} */
export function loadFailReason(error, phase = '') {
  const { status, message = '' } = /** @type {{status?: number, message?: string}} */ (error ?? {});
  if (/version/i.test(message) && !/archive/i.test(message)) return 'version';
  if ([403, 404, 410, 451].includes(Number(status))) return 'refused';
  if (status === undefined && /decode|sha256|archive|zip|invalid|mismatch|entry/i.test(message)) return 'decode';
  if (status === undefined && ['convert', 'import', 'Applying prepared chart'].includes(phase)) return 'decode';
  return 'fetch';
}

/** `statsOwner` names the athlete allowed to see station stats, or null (free tier).
 * `fixtureEnabled` is the test switch for the sample stations; `pause` is a test hook.
 * @param {{api: {serverTime(): Promise<number>, listStations(): Promise<unknown>, stationSchedule(id: string): Promise<unknown>,
 *   stationStats?: (id: string) => Promise<any>}, imageFor?: (url: string) => unknown, coverFor?: (stationId: string) => unknown,
 *   onChange?: () => void, statsOwner?: () => string|null, fixtureEnabled?: boolean,
 *   pause?: (ms: number) => Promise<unknown>}} options */
export function createStations({ api, imageFor, coverFor, onChange, statsOwner = () => '',
  fixtureEnabled = new URLSearchParams(globalThis.location?.search ?? '').get('stationFixture') === '1',
  pause = ms => new Promise(resolve => setTimeout(resolve, ms)) }) {
  let records = [], dayStartMs = 0, fixture = false, failed = false, loading = null, watched = '', timer = 0, signature = '';
  /** Test hook: play every fixture slot from one already imported library song. */
  let librarySong = null;
  const schedules = new Map(), cache = new Map(), reported = new Set();
  /** Station id → the latest open's stats request and result. */
  const statsById = new Map();
  let clock = null;

  async function read() {
    schedules.clear();
    try {
      const fresh = createStationClock({ fetchServerMs: () => answerWithin(api.serverTime(), CLOCK_LIMIT_MS) });
      await pause(Math.random() * SYNC_START_JITTER_MS);
      // The list first: with no server, it fails before five clock reads are tried.
      const body = await answerWithin(api.listStations());
      await fresh.sync(5, { pause: () => pause(SYNC_SPACING_MS + (Math.random() - .5) * SYNC_SPACING_JITTER_MS) });
      // Published only once synced: the held records keep reading the previous clock meanwhile.
      clock = fresh;
      if (!body?.stations?.length) throw Object.assign(new Error('No stations'), { status: 200 });
      records = body.stations; dayStartMs = body.dayStartMs; fixture = false; failed = false;
    } catch (error) {
      // No stations: `dayStartMs` stays 0, so the next open reads again.
      failed = !fixtureEnabled && unreachable(error);
      if (!fixtureEnabled) { records = []; dayStartMs = 0; fixture = false; return; }
      clock = createStationClock({ fetchServerMs: async () => Date.now() });
      await clock.sync(1);
      records = fixtureStations; dayStartMs = stationDayStartMs(clock.serverNowMs()); fixture = true;
    }
  }
  /** Resample the station clock; a failed read keeps it. @param {{maxStepMs?: number}} [options] */
  async function resync(options) {
    const got = await clock?.resync({ ...options, pause: () => pause(SYNC_SPACING_MS) }).catch(() => null);
    if (got) console.debug(`radio clock: round trip ${Math.round(got.rttMs)} ms, step ${Math.round(got.stepMs)} ms, applied ${Math.round(got.appliedMs)} ms`);
  }
  const stale = () => !dayStartMs || clock.serverNowMs() >= dayStartMs + DAY_MS;
  function load() {
    if (dayStartMs && !stale()) return Promise.resolve();
    return loading ??= read().finally(() => { loading = null; });
  }
  async function schedule(id) {
    await load();
    if (!dayStartMs) return undefined;
    if (!schedules.has(id)) {
      let body = fixture ? fixtureSchedule(id, dayStartMs) : null;
      // A refused or failed read leaves only the list's current slot; it is retried on the next open.
      if (!body) body = await api.stationSchedule(id).catch(() => null);
      if (body) schedules.set(id, body);
    }
    return schedules.get(id);
  }
  const slotView = slot => ({ i: slot.i, startSec: slot.startSec, endSec: slot.endSec, title: slot.title, artist: slot.artist,
    artwork: slot.cover ? imageFor?.(slot.cover) ?? null : null, song: Object.freeze(slotSong(slot)) });
  /** The slot's song for a song Preview: a BeatSaver song plays its published preview, as in a playlist. */
  const slotSong = slot => ({ provider: slot.provider, mapId: slot.mapId,
    ...(slot.provider === 'beatsaver' && /^[0-9a-f]{40}$/u.test(slot.versionHash ?? '')
      && { versionHash: slot.versionHash, previewUrl: `https://cfcdn.beatsaver.com/${slot.versionHash}.mp3` }) });

  /** web-ui Station record; the same object is returned until its facts change. @param {string} id */
  function station(id) {
    const record = records.find(entry => entry.id === id);
    if (!record) {
      // A failed day-rollover read must not remove the station under an open Preview: show it off air.
      const held = id === watched && cache.get(id);
      if (!held) return null;
      held.gone ??= Object.freeze({ ...held.value, offAir: true, now: null, next: Object.freeze([]) });
      return held.gone;
    }
    const today = schedules.get(id), at = clock.serverNowMs();
    let now = record.currentSlot ?? null, next = [];
    if (today) {
      const upcoming = upcomingSlots(today, at, today.dayStartMs ?? dayStartMs, { tomorrow: today.tomorrow ?? undefined });
      now = nowPlaying(today, at, today.dayStartMs ?? dayStartMs).inGap ? null : upcoming.now;
      next = upcoming.next;
    }
    const held = cache.get(id), entry = statsById.get(id);
    const stats = entry && entry.owner === statsOwner() ? entry.stats : null;
    const facts = { id, name: record.name, cover: coverFor?.(id) ?? null, description: record.description ?? '',
      offAir: record.offAir === true, now: now && slotView(now), next: next.map(slotView), ...(stats && { stats }) };
    const key = JSON.stringify([facts.name, facts.offAir, ...[facts.now, ...facts.next].map(s => s && [s.i, s.startSec, Boolean(s.artwork)])]);
    // The cover handle changes when it loads, and again if the menu cover cache reloads it.
    if (held?.key === key && held.value.cover === facts.cover && held.value.stats === facts.stats) return held.value;
    const value = Object.freeze({ ...facts, now: facts.now && Object.freeze(facts.now), next: Object.freeze(facts.next) });
    cache.set(id, { key, value });
    return value;
  }
  /** A one-song queue for a slot. */
  function queue(id, day, slot, startMs) {
    const length = (slot.endSec - slot.startSec) * 1000;
    const map = librarySong
      ? { id: slot.mapId, name: slot.title, songName: slot.title, artist: slot.artist, mapper: '', cover: null, library: librarySong, seconds: slot.endSec - slot.startSec }
      : { id: slot.mapId, provider: slot.provider, mapId: slot.mapId, versionHash: slot.versionHash, name: slot.title,
        songName: slot.title, artist: slot.artist, mapper: '', cover: slot.cover || null, seconds: slot.endSec - slot.startSec };
    const name = records.find(entry => entry.id === id)?.name ?? id;
    return { id: `station:${id}`, name, owner: '', source: 'radio', cover: null, maps: [map],
      station: { id, slot: slot.i, date: day.date ?? new Date(day.dayStartMs ?? dayStartMs).toISOString().slice(0, 10),
        song: `${slot.provider}:${slot.mapId}`, startMs,
        untilStartMs: () => startMs - clock.serverNowMs(),
        untilEndMs: () => startMs + length - clock.serverNowMs(),
        positionMs: () => Math.min(Math.max(0, clock.serverNowMs() - startMs), length - 1000) } };
  }
  const current = () => watched && station(watched);
  /** Read a station's stats once, for this open. A refused or failed read leaves them hidden. */
  function readStats(id) {
    statsById.delete(id);
    const owner = statsOwner();
    if (owner === null) return;
    const entry = { owner, stats: fixture ? fixtureStats(id) : null };
    statsById.set(id, entry);
    if (fixture || !api.stationStats) return;
    void api.stationStats(id).then(body => {
      if (statsById.get(id) !== entry || !Number.isFinite(body?.points)) return;
      entry.stats = body;
      tick();
    }).catch(() => {});
  }
  function tick() {
    if (!watched) return;
    // After a failed read only the next open retries.
    if (dayStartMs && stale()) { void load().then(() => schedule(watched)); return; }
    const next = current();
    if (next !== signature) { signature = next; onChange?.(); }
  }
  return {
    load,
    /** Library records, in the route's order. @param {string} [query] */
    list(query = '') {
      const needle = query.trim().toLowerCase();
      return dayStartMs ? records.filter(r => !needle || r.name.toLowerCase().includes(needle)).map(r => station(r.id)) : [];
    },
    station,
    /** Load one station's schedule and keep its now/next current. @param {string} id */
    async open(id) {
      await schedule(id);
      if (!records.some(entry => entry.id === id)) return null;
      readStats(id);
      watched = id; signature = current();
      timer ||= setInterval(tick, 1000);
      return signature;
    },
    close() { watched = ''; clearInterval(timer); timer = 0; },
    /**
     * A one-song queue joining the station now (in a gap: the next song from its start), or null off air.
     * `station.positionMs()` is read when the song actually starts. @param {string} id
     */
    async tuneIn(id) {
      const today = await schedule(id);
      if (!today) return null;
      await resync({ maxStepMs: Infinity });
      const start = today.dayStartMs ?? dayStartMs, at = clock.serverNowMs();
      const playing = nowPlaying(today, at, start);
      // Too little left to join (plan §5.3): start the next song from its beginning.
      const slot = playing.slot && !playing.inGap && start + playing.slot.endSec * 1000 - at >= MIN_REMAINING_MS
        ? playing.slot : upcomingSlots(today, at, start).next[0];
      if (!slot) return null;
      return queue(id, today, slot, start + slot.startSec * 1000);
    },
    /**
     * The slot after `after` (a queue's `station`), from the schedule already held, so a finished song
     * advances at once. Returns its one-song queue, or null when nothing starts soon.
     * `ahead` looks past that limit, to prefetch while the current song still plays.
     * @param {{id: string, startMs: number}} after @param {{ahead?: boolean}} [options]
     */
    next(after, { ahead = false } = {}) {
      const today = schedules.get(after.id);
      if (!today) return null;
      const at = clock.serverNowMs();
      const days = [today, today.tomorrow].filter(Boolean);
      for (const [k, day] of days.entries()) {
        const start = day.dayStartMs ?? today.dayStartMs + k * DAY_MS;
        for (const slot of day.slots) {
          const startMs = start + slot.startSec * 1000;
          if (startMs <= after.startMs || start + slot.endSec * 1000 - at < MIN_REMAINING_MS) continue;
          return !ahead && startMs - at > MAX_WAIT_MS ? null : queue(after.id, { ...today, date: day.date, dayStartMs: start }, slot, startMs);
        }
      }
      return null;
    },
    /** Once per song: resample the clock, and fetch tomorrow's slots near rollover. @param {string} id */
    async refresh(id) {
      await resync();
      const today = schedules.get(id);
      if (!today) return;
      const rolled = clock.serverNowMs() >= today.dayStartMs + DAY_MS;
      if (!rolled && (fixture || today.tomorrow || clock.serverNowMs() < today.dayStartMs + DAY_MS - 3_600_000)) return;
      const body = fixture ? fixtureSchedule(id, today.dayStartMs + DAY_MS) : await api.stationSchedule(id).catch(() => null);
      if (body) schedules.set(id, body);
    },
    /**
     * Report that a slot's song did not load: at most once per slot, and it earns nothing (§4.4).
     * @param {{id: string, slot: number, date: string, song: string}} at @param {string} failReason
     * @param {(event: Record<string, unknown>) => Promise<unknown>} post
     */
    reportLoadFailure(at, failReason, post) {
      const key = `${at.id}#${at.date}#${at.slot}`;
      if (reported.has(key)) return null;
      reported.add(key);
      return Promise.resolve(post({ kind: 'song_play', context: 'radio', stationId: at.id, stationDate: at.date, slot: at.slot,
        song: at.song, durationSec: 0, partial: true, completed: false, loadFailed: true, failReason }))
        .catch(error => console.warn('Station load report:', error instanceof Error ? error.message : String(error)));
    },
    useLibrarySong(selection) { librarySong = selection; },
    get fixture() { return fixture; },
    /** The last read could not reach the server; an empty list is then not a real answer. */
    get failed() { return failed; },
  };
}
