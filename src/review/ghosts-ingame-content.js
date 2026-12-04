// @ts-check
// Private catalog binding; all ordinary integration preparation/play APIs stay intact.
export * from "../integration/api-content.js";
import { createApiContent as createNormalContent } from "../integration/api-content.js";

export function createApiContent(options) {
  const normal = createNormalContent(options);
  const song = { id: "1dcf4", name: "Bad Hatter", songName: "Bad Hatter", artist: "", mapper: "", cover: null };
  const playlist = { id: "bad-hatter", name: "Bad Hatter", owner: "", source: "beatsaver", cover: null, maps: [song] };
  // The existing menu contract has one daily and exactly three recommendation slots.
  // Every slot uses this same one-song playlist, not an alternate menu or player.
  return { ...normal, load: async () => ({ playlistOfTheDay: playlist, recommended: [playlist, playlist, playlist], sources: { playlistOfTheDay: "beatsaver", recommended: "beatsaver" } }) };
}
