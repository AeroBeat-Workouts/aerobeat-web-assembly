// Review only: sample music and in-memory draft, no service writes.
import { narrowFramedScreens } from '@aerobeat/web-ui/menu-kit';
import { createAuthoringScreen, createDraft } from '@aerobeat/web-ui/screens';
import { mountScreen } from './shared-screen.js';
import { cover, MUSIC } from './data.js';
import { homeV2State } from './screens-home-v2.js';
import { SEARCH_CATALOG } from './screens-search-v2.js';

const ROUTE = 'home-v2-create';
narrowFramedScreens.add(ROUTE);

function tracks(source) {
  const seen = new Map();
  for (const p of SEARCH_CATALOG.filter(e => e.source === source)) for (const t of p.songs)
    if (!seen.has(t.title)) seen.set(t.title, { title: t.title, artist: t.artist, mapper: source === 'beatsaver' ? p.creator : null });
  return [...seen.values()].map((t, i) => ({ ...t, id: `${source}-${i}`, source }));
}
const songs = tracks('aerobeat'), maps = tracks('beatsaver');
const catalog = Array.from({ length: Math.max(songs.length, maps.length) },
  (_, i) => [songs[i], maps[i]]).flat().filter(Boolean);

let draft, authoring;
function build(ctx) {
  homeV2State.panel = 'create';
  draft ??= createDraft({ catalog, playlists: MUSIC.playlists, textEntry: ctx.textEntry, cover,
    refresh: () => authoring?.update(draft.model()) });
  authoring = mountScreen(ctx, createAuthoringScreen, { model: draft.model(), actions: draft.actions });
  return authoring.parts;
}
export const createV2Screens = { [ROUTE]: { build, back: () => ['home-v2', { panel: 'home' }] } };
