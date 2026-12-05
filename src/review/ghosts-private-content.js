// Import-only review: keep the normal host/library contracts, but no remote song feed.
export * from '../integration/api-content.js';
import { createApiContent as createNormalContent } from '../integration/api-content.js';
export async function fetchPremiumPlaylists() { return { archive: [], forYou: [] }; }
export function createApiContent(options) {
 const normal = createNormalContent(options);
 const empty = { id: 'ghosts-local-import', name: 'Import your own map', owner: 'This browser', source: 'local', cover: null, maps: [] };
 return { ...normal, load: async () => ({ playlistOfTheDay: empty, recommended: [empty, empty, empty], sources: { playlistOfTheDay: 'local', recommended: 'local' } }) };
}
