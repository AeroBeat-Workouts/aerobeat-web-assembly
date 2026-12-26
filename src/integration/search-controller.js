// @ts-check
import { artwork } from './cover-variants.js';

/** @typedef {import('@aerobeat/web-vendor-beatsaver').AeroBeatSaverVendorService} Vendor */
/** @typedef {Awaited<ReturnType<Vendor['getMapById']>> & {readonly completed?:boolean, readonly aerobeatReady?:boolean, readonly coverVariants?:import('./cover-variants.js').CoverVariants, readonly beatsaverDifficulties?:readonly number[]}} MapRecord */
/** @typedef {Readonly<{query:string, tags:readonly string[], order:string, page:number, pages:number, total:number|null, results:readonly MapRecord[], selected:MapRecord|null, versionHash:string|null, loading:boolean, error:string, canNext:boolean, canPrevious:boolean}>} SearchSnapshot */
/** @typedef {{provider:'beatsaver', mapId:string, versionHash:string, map:MapRecord, version:MapRecord['versions'][number]}} Selection */

/** Resolve generated availability and stored levels independently, only for exact source versions.
 * @param {ReturnType<typeof import('@aerobeat/web-api').createAeroWebApi>['request']} request
 * @param {readonly {mapId:string, versionHash?:string}[]} records */
export async function chartReadiness(request, records) {
  const maps = records.map(m => ({ mapId: m.mapId.toLowerCase(), sourceVersionHash: m.versionHash?.toLowerCase() }))
    .filter(m => /^[a-f0-9]+$/.test(m.mapId) && /^[a-f0-9]{40}$/.test(m.sourceVersionHash ?? ''));
  const ready = new Map();
  for (let i = 0; i < maps.length; i += 50) {
    const batch = maps.slice(i, i + 50);
    try {
      const { status, body } = await request('/v1/charts/readiness', { method: 'POST', auth: false, body: { maps: batch } });
      if (status !== 200 || !Array.isArray(body?.maps)) continue;
      batch.forEach(({ mapId, sourceVersionHash }, index) => {
        const row = body.maps[index];
        if (row?.mapId === mapId && row.sourceVersionHash === sourceVersionHash && typeof row.ready === 'boolean')
          ready.set(`${mapId}:${sourceVersionHash}`, {
            aerobeatReady: row.ready, ...artwork(row.coverVariants),
            ...(Array.isArray(row.beatsaverDifficulties) && {
              beatsaverDifficulties: Object.freeze([2, 3, 4, 5].filter(level => row.beatsaverDifficulties.includes(level))),
            }),
          });
      });
    } catch { /* Keep the playlist usable when readiness is unknown. */ }
  }
  return ready;
}

const ORDERS = new Set(['Relevance', 'Latest', 'Rating', 'Curated', 'Random', 'Duration']);

/**
 * Inject Root's normal graph.vendor. This controller only reads provider metadata;
 * explicit select() is the sole handoff to the host. Pages are zero-based.
 * No requests or initial notification occur until an action is taken.
 * `initial` is a previous controller's snapshot (t8lvo): its query, tags, order and
 * settled results return with the athlete; an unsettled one searches again on start().
 * @param {{vendor:Vendor, request?:ReturnType<typeof import('@aerobeat/web-api').createAeroWebApi>['request'], onSelect?:(selection:Selection)=>unknown, onChange?:(snapshot:SearchSnapshot)=>void, initial?:SearchSnapshot|null}} options
 */
export function createSearchController({ vendor, request, onSelect, onChange, initial = null }) {
  /** Only annotate the version that Game actually plays. @param {readonly MapRecord[]} records */
  async function withReadiness(records) {
    if (!request || !records.length) return records;
    const ready = await chartReadiness(request, records.map(m => ({ mapId: m.mapId, versionHash: m.versions[0]?.hash })));
    return Object.freeze(records.map(m => {
      const available = ready.get(`${m.mapId.toLowerCase()}:${m.versions[0]?.hash?.toLowerCase()}`);
      return available === undefined ? m : Object.freeze({ ...m, ...available });
    }));
  }
  /** @type {SearchSnapshot} */
  let state = Object.freeze({ query: '', tags: Object.freeze([]), order: 'Relevance', page: 0, pages: 0,
    total: null, results: Object.freeze([]), selected: null, versionHash: null,
    loading: false, error: '', canNext: false, canPrevious: false });
  const settled = Boolean(initial && !initial.loading && !initial.error);
  if (initial) state = Object.freeze({ ...state, query: initial.query, tags: initial.tags, order: initial.order,
    ...(settled && { page: initial.page, pages: initial.pages, total: initial.total, results: initial.results,
      canNext: initial.canNext, canPrevious: initial.canPrevious }) });
  let disposed = false, started = settled;
  let searchGeneration = 0;
  let detailGeneration = 0;
  /** @type {AbortController|null} */
  let searchAbort = null;
  /** @type {AbortController|null} */
  let detailAbort = null;

  /** @param {Partial<SearchSnapshot>} patch */
  function publish(patch) {
    if (disposed) return;
    const next = { ...state, ...patch };
    next.loading = searchAbort !== null || detailAbort !== null;
    next.canPrevious = next.page > 0;
    next.canNext = next.pages > 0 && next.page + 1 < next.pages;
    state = Object.freeze(next);
    onChange?.(state);
  }
  function cancelDetail() {
    detailGeneration += 1;
    detailAbort?.abort();
    detailAbort = null;
  }
  /** @param {unknown} error */
  function message(error) { return error instanceof Error ? error.message : String(error); }

  const cache = new Map();
  // Placeholder cache only: every selection still sends its own request. The key must name every
  // request parameter. TODO(jm4r9): add the time option here and to fetchPage once it reaches the request.
  const keyOf = (query, order, page, tags) => JSON.stringify([query, order, page, [...tags].sort()]);
  async function fetchPage(query, order, page, tags, signal) {
    const collection = await vendor.searchMaps({ text: query, order, page, tags }, { signal });
    if (signal?.aborted) throw signal.reason;
    return { results: await withReadiness(collection.maps), pages: collection.pages, total: collection.total };
  }
  function cached(key) {
    const entry = cache.get(key);
    if (entry && Date.now() - entry.at < 300000) return entry;
    cache.delete(key);
  }
  function keep(key, entry) {
    cache.set(key, entry);
    if (cache.size > 20) cache.delete(cache.keys().next().value);
  }
  function prefetch(query, order, tags) {
    const key = keyOf(query, order, 0, tags);
    if (disposed || order === 'Random' || cached(key)) return;
    const entry = { at: Date.now(), value: null, promise: null };
    entry.promise = fetchPage(query, order, 0, tags).then(value => (entry.value = value),
      error => { cache.delete(key); throw error; });
    entry.promise.catch(() => {});
    keep(key, entry);
  }

  /** @param {string} query @param {string} order @param {number} page @param {readonly string[]} [tags] */
  async function load(query, order, page, tags = state.tags) {
    if (disposed) return;
    const generation = ++searchGeneration;
    searchAbort?.abort();
    cancelDetail();
    const key = keyOf(query, order, page, tags), hit = cached(key);
    const abort = new AbortController();
    searchAbort = abort;
    publish({ query, tags, order, page, pages: 0, total: null, results: Object.freeze([]), selected: null, versionHash: null, error: '', ...hit?.value });
    if (hit && !hit.value) hit.promise.then(value => { if (!disposed && searchAbort === abort) publish(value); }, () => {});
    try {
      const value = await fetchPage(query, order, page, tags, abort.signal);
      if (order !== 'Random') keep(key, { at: Date.now(), value, promise: Promise.resolve(value) });
      if (disposed || generation !== searchGeneration) return;
      searchAbort = null;
      publish(value);
    } catch (error) {
      if (disposed || generation !== searchGeneration) return;
      searchAbort = null;
      publish({ results: Object.freeze([]), pages: 0, total: null, error: message(error) });
    }
  }

  return {
    /** Speculative first page for a query not yet submitted. @param {string} query */
    prefetchQuery(query) {
      const text = query.trim().slice(0, 256);
      if (text !== state.query) prefetch(text, text ? 'Relevance' : 'Rating', state.tags);
    },
    /** @param {readonly string[]} tags */
    prefetchTags(tags) { prefetch(state.query, state.order, tags); },
    get snapshot() { return state; },
    start() {
      if (started || searchGeneration) return;
      started = true;
      return initial ? load(state.query, state.order, 0, state.tags) : load('', 'Rating', 0);
    },
    /** @param {string} query */
    searchInput(query) {
      const text = query.trim().slice(0, 256);
      return load(text, text ? 'Relevance' : 'Rating', 0);
    },
    /** @param {string} query */
    search(query) { return load(String(query).trim().slice(0, 256), state.order, 0); },
    /** Real provider tags, not local genre facets. @param {readonly string[]} tags */
    setTags(tags) {
      if (disposed) return Promise.resolve();
      if (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string')) throw new TypeError('Tags must be an array of strings');
      const normalized = Object.freeze(tags.map((tag) => tag.trim().slice(0, 64)).filter(Boolean).slice(0, 16));
      return load(state.query, state.order, 0, normalized);
    },
    /** Called only for completed plays in the current account.
     * @param {{provider:string, mapId:string, versionHash?:string}} map */
    async refreshPlayed(map) {
      if (disposed || !map.mapId || !map.versionHash) return;
      const mapId = map.mapId.toLowerCase(), versionHash = map.versionHash.toLowerCase();
      /** @param {MapRecord} m */
      const matches = m => m.providerId === map.provider && m.mapId.toLowerCase() === mapId
        && m.versions[0]?.hash.toLowerCase() === versionHash;
      const row = state.results.find(matches);
      cache.clear();
      if (!row) return;
      /** @param {MapRecord} previous @param {Partial<MapRecord>} patch */
      function update(previous, patch) {
        const next = Object.freeze({ ...previous, ...patch });
        publish({ results: Object.freeze(state.results.map(m => m === previous ? next : m)),
          selected: state.selected && matches(state.selected) ? Object.freeze({ ...state.selected, ...patch }) : state.selected });
        return next;
      }
      // The frozen row doubles as a token: a new search or replay replaces it.
      const completed = update(row, { completed: true });
      if (!request) return;
      const ready = await chartReadiness(request, [{ mapId, versionHash }]);
      const available = ready.get(`${mapId}:${versionHash}`);
      if (!disposed && available && state.results.includes(completed)) return update(completed, available).coverVariants;
    },
    async loadMore() {
      if (disposed || state.loading || !state.canNext || state.error) return;
      const { query, order, page, tags, results } = state;
      const generation = ++searchGeneration;
      const abort = new AbortController();
      searchAbort = abort;
      publish({});
      try {
        const next = await vendor.searchMaps({ text: query, order, page: page + 1, tags }, { signal: abort.signal });
        if (disposed || generation !== searchGeneration) return;
        const existing = new Set(results.map(m => m.mapId));
        const incoming = await withReadiness(next.maps.filter(m => !existing.has(m.mapId)));
        if (disposed || generation !== searchGeneration) return;
        // Completion may have refreshed retained rows while this page loaded.
        const merged = new Map(state.results.map(m => [m.mapId, m]));
        for (const map of incoming) if (!merged.has(map.mapId)) merged.set(map.mapId, map);
        searchAbort = null;
        publish({ page: page + 1, pages: next.pages, total: next.total, results: Object.freeze([...merged.values()]) });
      } catch (error) {
        if (disposed || generation !== searchGeneration) return;
        searchAbort = null;
        publish({ error: message(error) });
      }
    },
    /** @param {number} page */
    setPage(page) {
      if (disposed || !Number.isFinite(page)) return Promise.resolve();
      const target = Math.max(0, Math.min(Math.trunc(page), Math.max(0, state.pages - 1)));
      if (target === state.page) return Promise.resolve();
      return load(state.query, state.order, target);
    },
    /** @param {string} order */
    setOrder(order) {
      if (disposed || !ORDERS.has(order) || order === state.order) return Promise.resolve();
      return load(state.query, order, 0);
    },
    /** Fetch full detail, retaining the service's normalized map and versions verbatim. @param {string} mapId */
    async highlight(mapId) {
      if (disposed || searchAbort !== null) return;
      cancelDetail();
      const generation = detailGeneration;
      const abort = new AbortController();
      detailAbort = abort;
      publish({ selected: null, versionHash: null, error: '' });
      try {
        const map = await vendor.getMapById(mapId, { signal: abort.signal });
        if (disposed || generation !== detailGeneration) return;
        detailAbort = null;
        const versionHash = map.versions[0]?.hash ?? null;
        const row = state.results.find(m => m.mapId === map.mapId && m.versions[0]?.hash === versionHash);
        const selected = row?.beatsaverDifficulties || row?.coverVariants ? Object.freeze({ ...map,
          ...(row.beatsaverDifficulties && { beatsaverDifficulties: row.beatsaverDifficulties }),
          ...(row.coverVariants && { coverVariants: row.coverVariants }) }) : map;
        publish({ selected, versionHash });
      } catch (error) {
        if (disposed || generation !== detailGeneration) return;
        detailAbort = null;
        publish({ error: message(error) });
      }
    },
    /** @param {string} hash */
    selectVersion(hash) {
      if (disposed || !state.selected) return;
      const normalized = String(hash).trim().toLowerCase();
      const version = state.selected.versions.find((item) => item.hash === normalized);
      if (!version) { publish({ error: 'Requested BeatSaver version is unavailable' }); return; }
      publish({ versionHash: version.hash, error: '' });
    },
    select() {
      if (disposed || state.loading || state.error || !state.selected) return null;
      const map = state.selected;
      const version = map.versions.find((item) => item.hash === state.versionHash);
      if (!version) return null;
      /** @type {Selection} */
      const selection = { provider: 'beatsaver', mapId: map.mapId, versionHash: version.hash, map, version };
      onSelect?.(selection);
      return selection;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      searchGeneration += 1;
      searchAbort?.abort();
      searchAbort = null;
      cancelDetail();
      state = Object.freeze({ ...state, loading: false });
    }
  };
}
