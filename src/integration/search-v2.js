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
  const page = [...(view.playlists ?? []), ...(view.results ?? [])];
  const source = facets.source ?? 'all';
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
    initialFilter: view.searchPosition?.filter ?? 'tag', initialRow: view.searchPosition?.row ?? 0,
    filters: { genre: facet('genre', 'All genres', page.flatMap(m => m.tags ?? []).filter(tag => genres.has(tag.toLowerCase()))),
      artist: facet('artist', 'Any artist', page.map(m => m.songAuthorName)),
      creator: facet('creator', 'Any creator', page.map(m => m.levelAuthorName)),
      time: facet('time', 'Any length', lengths.filter(label => page.some(m => lengthOf(m) === label))),
      tag: { options: [{ id: '', label: 'Any tag', selected: !view.tags?.length }, ...tags.map(tag => ({ id: tag, label: tag, selected: Boolean(view.tags?.includes(tag)) }))] },
      source: { options: [{ id: 'all', label: 'All providers', selected: source === 'all' },
        { id: 'aerobeat', label: 'AeroBeat', selected: source === 'aerobeat', disabled: !page.some(matchesAeroBeat) },
        { id: 'beatsaver', label: 'BeatSaver', selected: source === 'beatsaver', disabled: !page.some(m => m.providerId === 'beatsaver') }] } },
    results: results.map(m => {
      const ready = hasChart(m);
      return { id: m.mapId, name: m.songName || m.mapName, chartLabel: ready ? 'AeroBeat chart' : undefined,
        subtitle: [m.songAuthorName, m.levelAuthorName].filter(Boolean).join(' · '),
        summary: [time(m.durationSeconds), m.providerId, ready && 'AeroBeat chart available'].filter(Boolean).join(' · '),
        completed: m.completed === true || Boolean(view.completedSongs?.has(`${m.providerId}:${m.mapId.toLowerCase()}`)),
        artwork: image(m, m.versions?.[0]) };
    }),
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
  let view = initial, draft = initial.query ?? '', typing = false, removed = false, epoch = 0, body;
  let facets = initial.searchPosition?.facets ?? {};
  const model = () => view.model ?? searchScreenModel(view, actions.imageFor, draft, typing, facets);
  const refresh = () => { if (!removed) body?.update(model()); };
  const requestQuery = actions.requestQuery && ((value, part, input) => {
    // The VR keyboard searches only from Enter; flat typing searches after a pause.
    const live = !kit.menu?.xr?.active;
    const token = ++epoch; typing = true; draft = value; refresh();
    let timer, sent;
    function send(query) {
      clearTimeout(timer);
      if (query === sent && !view.error) return;
      sent = query;
      actions.search?.(query);
    }
    const active = () => !removed && token === epoch && typing;
    let cleanup = null, closed = false;
    const close = () => {
      if (closed) return; closed = true;
      clearTimeout(timer);
      // Like the system keyboard, hiding keeps the typed value without searching.
      if (token === epoch) { epoch++; typing = false; }
      cleanup?.(); refresh();
    };
    try {
      const result = actions.requestQuery({ value, part, input,
        onChange(value) {
          if (!active() || typeof value !== 'string') return;
          draft = value.slice(0, 256);
          // VR: the keyboard readout shows the text; results stay put until Enter.
          if (!live) return;
          refresh();
          clearTimeout(timer);
          timer = setTimeout(() => { if (active()) send(draft); }, 1500);
        },
        onSubmit(value) {
          if (!active()) return;
          const query = typeof value === 'string' ? value.slice(0, 256) : draft;
          close(); send(query);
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
      selectFilter(key, id, part, input) {
        if (key === 'tag') return actions.setTags?.(id === '' ? [] : view.tags?.includes(id) ? view.tags.filter(t => t !== id) : [...(view.tags ?? []), id], part, input);
        if (!['genre', 'artist', 'creator', 'time', 'source'].includes(key)) return;
        facets = { ...facets, [key]: id };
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
          || (next.page !== view.page && !(next.infinite && next.page > view.page))) facets = {};
        if (!typing && next.query !== view.query) draft = next.query ?? '';
        view = next; refresh();
      },
      remove() { if (!removed) { removed = true; epoch++; body.remove(); } } };
  });
}
