// @ts-check
// Radio station host facts (4cfzk.6.5): station list and schedules from web-api, or the local
// fixture while the routes are not available, and "now playing" from the station clock.
import { createStationClock, stationDayStartMs, nowPlaying, upcomingSlots, DAY_MS } from '@aerobeat/web-api';
import { fixtureStations, fixtureSchedule } from './station-fixture.js';

/** Approved bundled cover art by station ID. None yet, so the kit's cover fallback is shown. */
const STATION_COVERS = Object.freeze(/** @type {Record<string, unknown>} */ ({}));

/** @param {{api: {serverTime(): Promise<number>, listStations(): Promise<unknown>, stationSchedule(id: string): Promise<unknown>},
 *   imageFor?: (url: string) => unknown, onChange?: () => void}} options */
export function createStations({ api, imageFor, onChange }) {
  let records = [], dayStartMs = 0, fixture = false, loading = null, watched = '', timer = 0, signature = '';
  /** Test hook: play every fixture slot from one already imported library song. */
  let librarySong = null;
  const schedules = new Map(), cache = new Map();
  let clock = null;

  async function read() {
    schedules.clear();
    try {
      clock = createStationClock({ fetchServerMs: () => api.serverTime() });
      await clock.sync();
      const body = await api.listStations();
      if (!body?.stations?.length) throw new Error('No stations');
      records = body.stations; dayStartMs = body.dayStartMs; fixture = false;
    } catch {
      clock = createStationClock({ fetchServerMs: async () => Date.now() });
      await clock.sync(1);
      records = fixtureStations; dayStartMs = stationDayStartMs(clock.serverNowMs()); fixture = true;
    }
  }
  const stale = () => !dayStartMs || clock.serverNowMs() >= dayStartMs + DAY_MS;
  function load() {
    if (dayStartMs && !stale()) return Promise.resolve();
    return loading ??= read().finally(() => { loading = null; });
  }
  async function schedule(id) {
    await load();
    if (!schedules.has(id)) {
      let body = fixture ? fixtureSchedule(id, dayStartMs) : null;
      // A refused or failed read leaves only the list's current slot; it is retried on the next open.
      if (!body) body = await api.stationSchedule(id).catch(() => null);
      if (body) schedules.set(id, body);
    }
    return schedules.get(id);
  }
  const slotView = slot => ({ i: slot.i, startSec: slot.startSec, endSec: slot.endSec, title: slot.title, artist: slot.artist,
    artwork: slot.cover ? imageFor?.(slot.cover) ?? null : null });

  /** web-ui Station record; the same object is returned until its facts change. @param {string} id */
  function station(id) {
    const record = records.find(entry => entry.id === id);
    if (!record) return null;
    const today = schedules.get(id), at = clock.serverNowMs();
    let now = record.currentSlot ?? null, next = [];
    if (today) {
      const upcoming = upcomingSlots(today, at, today.dayStartMs ?? dayStartMs, { tomorrow: today.tomorrow ?? undefined });
      now = nowPlaying(today, at, today.dayStartMs ?? dayStartMs).inGap ? null : upcoming.now;
      next = upcoming.next;
    }
    const facts = { id, name: record.name, cover: STATION_COVERS[id] ?? null, description: record.description ?? '',
      offAir: record.offAir === true, now: now && slotView(now), next: next.map(slotView) };
    const key = JSON.stringify([facts.name, facts.offAir, ...[facts.now, ...facts.next].map(s => s && [s.i, s.startSec, Boolean(s.artwork)])]);
    const held = cache.get(id);
    if (held?.key === key) return held.value;
    const value = Object.freeze({ ...facts, now: facts.now && Object.freeze(facts.now), next: Object.freeze(facts.next) });
    cache.set(id, { key, value });
    return value;
  }
  const current = () => watched && station(watched);
  function tick() {
    if (!watched) return;
    if (stale()) { void load().then(() => schedule(watched)); return; }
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
      await clock.resync().catch(() => {});
      const start = today.dayStartMs ?? dayStartMs, at = clock.serverNowMs();
      const playing = nowPlaying(today, at, start);
      const slot = playing.slot && !playing.inGap ? playing.slot : upcomingSlots(today, at, start).next[0];
      if (!slot) return null;
      const length = (slot.endSec - slot.startSec) * 1000;
      const map = librarySong
        ? { id: slot.mapId, name: slot.title, songName: slot.title, artist: slot.artist, mapper: '', cover: null, library: librarySong }
        : { id: slot.mapId, provider: slot.provider, mapId: slot.mapId, versionHash: slot.versionHash, name: slot.title,
          songName: slot.title, artist: slot.artist, mapper: '', cover: slot.cover || null, seconds: slot.endSec - slot.startSec };
      const name = records.find(entry => entry.id === id)?.name ?? id;
      return { id: `station:${id}`, name, owner: '', source: 'radio', cover: null, maps: [map],
        station: { id, positionMs: () => Math.min(Math.max(0, clock.serverNowMs() - start - slot.startSec * 1000), length - 1000) } };
    },
    useLibrarySong(selection) { librarySong = selection; },
    get fixture() { return fixture; },
  };
}
