// @ts-check
// Exact provider display adapter. The public body owns layout, cropping and native targets.
import { createSearchScreen } from '@aerobeat/web-ui/screens';
import { withPrimaryChrome } from './home-v2.js';

const time = seconds => Number.isFinite(seconds) && seconds > 0
  ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}` : '';

export function searchScreenModel(view, imageFor, query = view.query ?? '', typing = false) {
  const image = url => url ? imageFor?.(url) ?? null : null;
  const map = view.selected;
  const version = map?.versions?.find(v => v.hash === view.versionHash);
  const tags = [...new Set([...(view.tags ?? []), ...(view.results ?? []).flatMap(m => m.tags ?? [])])];
  const unavailable = { options: [], disabled: true };
  return { query, typing, queryDisabled: Boolean(view.loading), disabled: Boolean(view.loading), initialPanel: 'results',
    initialFilter: view.searchPosition?.filter ?? 'tag', initialRow: view.searchPosition?.row ?? 0,
    filters: { genre: unavailable, artist: unavailable, creator: unavailable, time: unavailable,
      tag: { options: [{ id: '', label: 'Any tag', selected: !view.tags?.length }, ...tags.map(tag => ({ id: tag, label: tag, selected: Boolean(view.tags?.includes(tag)) }))] },
      source: { options: [{ id: 'all', label: 'All providers', selected: false, disabled: true },
        { id: 'aerobeat', label: 'AeroBeat', selected: false, disabled: true },
        { id: 'beatsaver', label: 'BeatSaver', selected: true, disabled: true }] } },
    results: (view.results ?? []).map(m => ({ id: m.mapId, name: m.songName || m.mapName,
      subtitle: [m.songAuthorName, m.levelAuthorName].filter(Boolean).join(' · '),
      summary: [time(m.durationSeconds), m.providerId].filter(Boolean).join(' · '), artwork: image(m.versions?.[0]?.coverUrl) })),
    selectedId: map?.mapId ?? null,
    detail: map ? { id: map.mapId, name: map.songName || map.mapName, artwork: image(version?.coverUrl),
      summary: time(map.durationSeconds), creator: map.levelAuthorName ?? '', provider: map.providerId,
      description: map.description ?? '', bookmarked: null, bookmarkDisabled: true,
      selectDisabled: !version || Boolean(view.loading), items: (map.versions ?? []).map(v => ({ id: v.hash,
        title: v.hash, artist: [v.state, v.createdAt].filter(Boolean).join(' · '), length: '', selected: v.hash === view.versionHash })) } : null,
    feed: { status: view.loading ? 'loading' : view.error ? 'error' : view.results?.length ? 'ready' : 'empty',
      detail: view.error || '', summary: view.error || (view.loading ? 'Loading…' : `${view.results?.length ?? 0} on this page · ${view.order ?? 'Relevance'} · ${(view.page ?? 0) + 1}${view.pages > 0 ? `/${view.pages}` : ''}`) },
    paging: { id: String(view.page ?? 0), canPrevious: Boolean(view.canPrevious), canNext: Boolean(view.canNext) } };
}

export function renderSearchV2(kit, initial, actions) {
  let view = initial, draft = initial.query ?? '', typing = false, removed = false, epoch = 0, body;
  const model = () => view.model ?? searchScreenModel(view, actions.imageFor, draft, typing);
  const refresh = () => { if (!removed) body?.update(model()); };
  const requestQuery = actions.requestQuery && ((value, part, input) => {
    const token = ++epoch; typing = true; draft = value; refresh();
    const active = () => !removed && token === epoch && typing;
    let cleanup = null, closed = false;
    const close = () => {
      if (closed) return; closed = true;
      if (token === epoch) { epoch++; typing = false; draft = view.query ?? ''; }
      cleanup?.(); refresh();
    };
    try {
      const result = actions.requestQuery({ value, part, input,
        onChange(value) { if (active() && typeof value === 'string') { draft = value.slice(0, 256); refresh(); } },
        onSubmit(value) {
          if (!active()) return;
          const query = typeof value === 'string' ? value.slice(0, 256) : draft;
          close(); actions.search?.(query);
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
      ...(actions.setTags && { selectFilter(key, id, part, input) {
        if (key === 'tag') actions.setTags(id === '' ? [] : view.tags?.includes(id) ? view.tags.filter(t => t !== id) : [...(view.tags ?? []), id], part, input);
      } }),
      ...(actions.highlight && { selectResult: (id, part, input) => actions.highlight(id, part, input) }),
      ...(actions.selectVersion && { selectDetailItem: (_id, hash, part, input) => actions.selectVersion(hash, part, input) }),
      ...(actions.select && { openResult: (_id, part, input) => actions.select(part, input) }),
      ...(actions.setPage && { previousPage: (_id, part, input) => actions.setPage(view.page - 1, part, input),
        nextPage: (_id, part, input) => actions.setPage(view.page + 1, part, input) }),
      ...actions.searchActions,
    } });
    return { get parts() { return body.parts; }, reveal: options => body.reveal(options),
      update(next) { view = next; if (!typing) draft = view.query ?? ''; refresh(); },
      remove() { if (!removed) { removed = true; epoch++; body.remove(); } } };
  });
}
