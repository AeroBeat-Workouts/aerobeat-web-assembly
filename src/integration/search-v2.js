// @ts-check
// Exact provider display adapter. The public body owns layout, cropping and native targets.
import { createSearchScreen } from '@aerobeat/web-ui/screens';
import { withPrimaryChrome } from './home-v2.js';

const time = seconds => Number.isFinite(seconds) && seconds > 0
  ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}` : '';

// BeatSaver returns a page of maps, not a catalog-wide facet index.
const genres = new Set(['pop', 'electronic', 'hip-hop', 'rock', 'latin', 'dance', 'indie', 'metal', 'j-pop', 'k-pop', 'classical', 'jazz', 'house', 'dubstep', 'drum-and-bass', 'techno', 'trance', 'alternative']);
const lengths = ['Under 5 min', '5–15 min', '15–30 min', '30–45 min', '45+ min'];
const lengthOf = ({ durationSeconds: s }) => Number.isFinite(s) && s > 0
  ? lengths[[300, 900, 1800, 2700, Infinity].findIndex(end => s < end)] : '';

// Readiness belongs to the displayed first version, not the map's origin.
const hasChart = m => m.providerId === 'beatsaver' && m.aerobeatReady === true && Boolean(m.versions?.[0]?.hash);
const matchesAeroBeat = m => m.providerId === 'aerobeat' || hasChart(m);

const LEVELS = { Easy: 'Easy', Normal: 'Normal', Hard: 'Hard', Expert: 'Expert', ExpertPlus: 'Expert+' };
const providerLabel = m => m.playlist ? 'AeroBeat playlist' : m.providerId === 'beatsaver'
  ? hasChart(m) ? 'BeatSaver · AeroBeat chart' : 'BeatSaver' : m.providerId === 'aerobeat' ? 'AeroBeat' : '';
/** Hover rows (ve5kl): a playlist lists its songs; a song lists artist, chart author and difficulties. */
function hoverRows(m) {
  if (m.playlist) return (m.playlist.maps ?? []).map(s => ({ title: s.songName || s.name, length: time(s.seconds) }));
  const levels = [...new Set((m.versions?.[0]?.difficulties ?? []).filter(d => d.characteristic === 'Standard').map(d => LEVELS[d.difficulty]).filter(Boolean))];
  return [m.songAuthorName && { title: m.songAuthorName, length: '' },
    m.levelAuthorName && { title: `Chart by ${m.levelAuthorName}`, length: '' },
    levels.length && { title: levels.join(', '), length: '' }].filter(Boolean);
}

export function searchScreenModel(view, imageFor, query = view.query ?? '', typing = false, facets = {}) {
  // Provider metadata is not an artwork fallback. Only playlists have a catalog original.
  const image = (record, version) => {
    if (!version || version !== record.versions[0]) return null;
    const variants = record.coverVariants;
    const original = (record.playlist && version.coverUrl) || variants?.png;
    return original || variants ? imageFor?.(original, variants) ?? null : null;
  };
  const map = view.selected;
  const version = map?.versions?.find(v => v.hash === view.versionHash);
  const tags = [...new Set([...(view.tags ?? []), ...(view.results ?? []).flatMap(m => m.tags ?? [])])];
  const source = facets.source ?? 'all';
  // A duration alone is a workout search, not the default songs-only browse.
  const browsing = !facets.time && !String(view.query ?? '').trim() && source !== 'aerobeat';
  const seen = new Set();
  const all = [...(view.playlists ?? []), ...(view.results ?? [])].filter(m => {
    const key = `${m.providerId}:${m.mapId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const page = browsing ? all.filter(m => !m.playlist) : all;
  const results = page.filter(m => (source === 'aerobeat' ? matchesAeroBeat(m) : source === 'all' || m.providerId === source)
    && (!facets.genre || m.tags?.includes(facets.genre))
    && (!facets.artist || m.songAuthorName === facets.artist)
    && (!facets.creator || m.levelAuthorName === facets.creator)
    && (!facets.time || lengthOf(m) === facets.time));
  function facet(key, label, values) {
    const options = [...new Set(values.filter(Boolean))];
    return { disabled: !options.length, options: [{ id: '', label, selected: !facets[key] },
      ...options.map(id => ({ id, label: id, selected: facets[key] === id }))] };
  }
  return { query, typing, queryDisabled: false, disabled: Boolean(view.loading), initialPanel: 'results',
    failed: Boolean(view.failed && !results.length), retrying: Boolean(view.retrying),
    initialFilter: view.searchPosition?.filter ?? view.searchFilter ?? 'tag', initialRow: view.searchPosition?.row ?? 0,
    filters: { genre: facet('genre', 'All genres', page.flatMap(m => m.tags ?? []).filter(tag => genres.has(tag.toLowerCase()))),
      artist: facet('artist', 'Any artist', page.map(m => m.songAuthorName)),
      creator: facet('creator', 'Any creator', page.map(m => m.levelAuthorName)),
      time: facet('time', 'Any length', lengths),
      tag: { options: [{ id: '', label: 'Any tag', selected: !view.tags?.length }, ...tags.map(tag => ({ id: tag, label: tag, selected: Boolean(view.tags?.includes(tag)) }))] },
      source: { options: [{ id: 'all', label: 'All providers', selected: source === 'all' },
        { id: 'aerobeat', label: 'AeroBeat', selected: source === 'aerobeat', disabled: !all.some(matchesAeroBeat) },
        { id: 'beatsaver', label: 'BeatSaver', selected: source === 'beatsaver', disabled: !page.some(m => m.providerId === 'beatsaver') }] } },
    // ve5kl: a tile shows only its name and length; who made it and where it comes from is hover detail.
    results: results.map(m => ({ id: m.mapId, name: m.songName || m.mapName, duration: time(m.durationSeconds) || undefined,
      completed: view.completionState?.(m.playlist ? 'playlist' : 'song', m.playlist ?? m) === 'completed',
      subtitle: [m.songAuthorName, m.levelAuthorName].filter(Boolean).join(' · '),
      summary: [time(m.durationSeconds), providerLabel(m)].filter(Boolean).join(' · '),
      songs: hoverRows(m), artwork: image(m, m.versions?.[0]) })),
    selectedId: map?.mapId ?? null,
    detail: map ? { id: map.mapId, name: map.songName || map.mapName, artwork: image(map, version),
      summary: time(map.durationSeconds), creator: map.levelAuthorName ?? '', provider: map.providerId,
      description: map.description ?? '', bookmarked: null, bookmarkDisabled: true,
      selectDisabled: !version || Boolean(view.loading), items: (map.versions ?? []).map(v => ({ id: v.hash,
        title: v.hash, artist: [v.state, v.createdAt].filter(Boolean).join(' · '), length: '', selected: v.hash === view.versionHash })) } : null,
    feed: { status: view.loading ? 'loading' : view.error ? 'error' : results.length ? 'ready' : 'empty',
      detail: view.error || '', summary: view.error || (view.loading ? 'Loading…' : `${results.length} on this page · ${view.order ?? 'Relevance'} · ${(view.page ?? 0) + 1}${view.pages > 0 ? `/${view.pages}` : ''}`) },
    paging: { id: view.infinite ? JSON.stringify([view.query, view.order, view.tags, facets]) : String(view.page ?? 0),
      loading: Boolean(view.loading && view.results?.length), canPrevious: Boolean(view.canPrevious),
      canNext: Boolean(view.canNext) } };
}

export function renderSearchV2(kit, initial, actions) {
  let view = initial, draft = actions.initialDraft ?? initial.query ?? '', typing = false, removed = false, epoch = 0, submitted = 0, body;
  let facets = initial.searchFacets ?? initial.searchPosition?.facets ?? {};
  // t8lvo: the host keeps the athlete's local filters for the next visit to Search.
  let facetTab = initial.searchFilter ?? null;
  const keepFacets = (next, key = facetTab) => { facets = next; facetTab = key; actions.rememberFacets?.(facets, facetTab); };
  const model = () => view.model ?? { ...searchScreenModel(view, actions.imageFor, draft, typing, facets), submitted };
  const refresh = () => { if (!removed) body?.update(model()); };
  const submitDraft = (finish = refresh) => {
    if (removed) return;
    const query = draft;
    submitted++;
    finish();
    actions.rememberDraft?.(undefined);
    actions.search?.(query);
  };
  const requestQuery = actions.requestQuery && ((value, part, input) => {
    const token = ++epoch; typing = true; draft = value; refresh();
    const active = () => !removed && token === epoch && typing;
    let cleanup = null, closed = false;
    const close = () => {
      if (closed) return; closed = true;
      // Hiding keeps the typed value without searching.
      if (token === epoch) { epoch++; typing = false; }
      cleanup?.(); refresh();
    };
    try {
      const result = actions.requestQuery({ value, part, input,
        onChange(value) {
          if (!active() || typeof value !== 'string') return;
          draft = value.slice(0, 256);
          // VR: the keyboard readout shows the text; results stay put until Enter.
          if (!kit.menu?.xr?.active) refresh();
        },
        onSubmit(value, { entered = false } = {}) {
          if (!active()) return;
          if (typeof value === 'string') draft = value.slice(0, 256);
          if (entered) submitDraft(close);
          else { actions.rememberDraft?.(draft); close(); }
        },
        onCancel() { if (active()) close(); },
      });
      if (typeof result === 'function') { if (closed) result(); else cleanup = result; }
    } catch (error) { close(); throw error; }
    return close;
  });
  return withPrimaryChrome(kit, initial, actions, 'search', () => {
    body = createSearchScreen({ kit }, { model: model(), actions: {
      requestQuery,
      submitQuery: () => submitDraft(),
      retry: () => { if (!removed) actions.retry?.(); },
      selectFilter(key, id, part, input) {
        if (key === 'tag') { facetTab = 'tag'; actions.rememberFacets?.(facets, facetTab); return actions.setTags?.(id === '' ? [] : view.tags?.includes(id) ? view.tags.filter(t => t !== id) : [...(view.tags ?? []), id], part, input); }
        if (!['genre', 'artist', 'creator', 'time', 'source'].includes(key)) return;
        keepFacets({ ...facets, [key]: id }, key);
        // The provider has no duration bounds. Restart its paged search and
        // match fresh songs and catalog playlists against the selected range.
        if (key === 'time') return submitDraft();
        refresh();
      },
      ...(actions.highlight && { selectResult: (id, part, input) => actions.highlight(id, part, input) }),
      ...(actions.selectVersion && { selectDetailItem: (_id, hash, part, input) => actions.selectVersion(hash, part, input) }),
      ...(actions.select && { openResult: (_id, part, input) => actions.select(part, input) }),
      ...(actions.setPage && { previousPage: (_id, part, input) => actions.setPage(view.page - 1, part, input),
        nextPage: (_id, part, input) => actions.setPage(view.page + 1, part, input) }),
      ...(actions.loadMore && { async loadMore(id) {
        const count = model().results.length;
        // A sparse local filter must not drain the entire remote catalog in one scroll.
        for (let attempt = 0; attempt < 3 && !removed && !view.loading && !view.error; attempt++) {
          const { paging } = model();
          if (paging.id !== id || !paging.canNext) break;
          const page = view.page;
          await actions.loadMore();
          if (view.page === page || model().results.length > count) break;
        }
      } }),
      ...actions.searchActions,
      rememberPosition(filter, row) { actions.searchActions?.rememberPosition?.(filter, row, facets); },
    } });
    return { get parts() { return body.parts; }, reveal: options => body.reveal(options),
      update(next) {
        // A readiness refresh replaces records, not the user's search.
        if (next.query !== view.query || next.order !== view.order || next.tags !== view.tags
          || (next.page !== view.page && !(next.infinite && next.page > view.page))) keepFacets(facets.time ? { time: facets.time } : {});
        else if (next.results !== view.results && facets.time) keepFacets(facets);
        if (!typing && next.query !== view.query) draft = next.query ?? '';
        view = next; refresh();
      },
      remove() { if (!removed) { removed = true; epoch++; body.remove(); } } };
  });
}
