// @ts-check
// Existing place items map to public display IDs. Root still owns every item action.
import { createLibraryScreen } from '@aerobeat/web-ui/screens';
import { publicUtility } from './settings-v2.js';

export function renderLibraryV2(kit, view, actions) {
  let itemsById = new Map();
  const model = v => {
    itemsById = new Map();
    const cards = (v.items ?? []).flatMap((item, index) => {
      // Empty-place copy is not a saved playlist. Keep actual Root action ordinals.
      if (!(item.action || item.collectionId || item.playlist)) return [];
      const identity = [item.id ?? null, item.action ?? null, item.place ?? null, item.collectionId ?? null,
        item.packageId ?? null, item.playlist?.id ?? null];
      const id = JSON.stringify(identity.some(value => value !== null) ? identity : ['placeholder', index]);
      itemsById.set(id, { item, index });
      // Archive summaries omit art. Reuse Home's hydrated map only for the same playlist and opener.
      const playlist = item.playlist, first = playlist?.maps?.[0];
      const cover = playlist?.cover ?? first?.cover ?? (first?.id && actions.catalog?.().find(p =>
        p.id === playlist.id && p.maps[0]?.id === first.id && p.maps[0].provider === first.provider)?.maps[0].cover);
      const artwork = item.artwork ?? (cover ? actions.imageFor(cover) : null);
      return [{ id, name: item.title ?? '', artwork,
        completed: typeof item.completed === 'boolean' ? item.completed : null,
        disabled: Boolean(v.loading || v.saving || item.disabled || item.locked || !actions.select),
        hover: item.sub ? { summary: item.sub, songs: [] } : null }];
    });
    return { view: 'three-rows', feed: { status: v.error ? 'error' : v.loading ? 'loading' : cards.length ? 'ready' : 'empty',
      title: v.error || v.title || 'Library', detail: (v.lines ?? []).join(' · ') },
      rows: cards.length ? [{ id: 'place-items', label: v.title || 'Library', cards }] : [] };
  };
  return publicUtility(kit, view, actions, 'library', createLibraryScreen, model,
    request => ({ selectLibraryItem: actions.select && ((id, p, input) => {
      const record = itemsById.get(id);
      if (record) return request(actions.select, record.item, record.index, p, input);
    }), retry: actions.retry && ((p, input) => request(actions.retry, p, input)) }),
    parts => { for (const p of parts) if (p.playlist?.id) {
      const record = itemsById.get(p.playlist.id); if (record) p.name = 'library-row-' + record.index;
    } });
}
