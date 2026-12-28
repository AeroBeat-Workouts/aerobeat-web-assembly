// @ts-check
// Workouts this device can play without the API. The server's Recent holds only IDs, so each account keeps
// its own copy here: the playlist's songs, and for each song the saved chart and audio it was played from.
// A song is saved by the game only once it really plays, so a row can hold songs that are not saved yet.
const LIMIT = 20, SHOWN = 8;
export const offlineKey = owner => `aerobeat.offlineWorkouts.v1:${owner}`;
/** The account last seen on this device. Used only while its sign-in is still stored but /v1/me cannot answer. */
export const LAST_ACCOUNT_KEY = 'aerobeat.lastAccount.v1';
export const GUEST = 'guest';
/** A Daily with no answer after this long counts as failed. */
export const DAILY_WAIT_MS = 15000;
export const DAILY_RETRY_MS = 60000;

const songKey = map => `${map.provider ?? 'beatsaver'}:${map.mapId ?? map.id}`;
const text = value => typeof value === 'string' ? value : '';

/** @param {Pick<Storage, 'getItem'>|null|undefined} storage @param {string|null} owner @returns {any[]} Newest first. */
export function offlineWorkouts(storage, owner) {
  if (!owner) return [];
  try {
    const rows = JSON.parse(storage?.getItem(offlineKey(owner)) ?? '[]');
    return Array.isArray(rows) ? rows.filter(row => typeof row?.id === 'string' && row.recipe?.musicalVariants && Array.isArray(row.songs) && row.songs.length) : [];
  } catch { return []; }
}

/**
 * Remember a played workout. `selections` holds what each song of this run played from.
 * A later run of the same playlist and mode keeps the songs an earlier run already saved; another mode is its own row.
 * @param {Storage|null|undefined} storage @param {string|null} owner @param {any} playlist
 * @param {{recipe: any, selections: Map<any, {collectionId: string, packageId: string}>, at?: string}} run
 */
export function rememberOffline(storage, owner, playlist, { recipe, selections, at = new Date().toISOString() }) {
  if (!owner || !playlist?.id || playlist.station || playlist.source === 'library' || !playlist.maps?.length || !selections?.size) return;
  const old = offlineWorkouts(storage, owner), same = JSON.stringify(recipe), isSame = item => item.id === playlist.id && JSON.stringify(item.recipe) === same;
  const write = row => { try { storage?.setItem(offlineKey(owner), JSON.stringify([row, ...old.filter(item => !isSame(item))].slice(0, LIMIT))); } catch { /* Storage may be full or disabled. */ } };
  // Replayed from this device: its row is complete, and the playlist here carries temporary picture URLs.
  if (playlist.offline) { const row = old.find(isSame); if (row) write({ ...row, at }); return; }
  const before = old.find(isSame);
  const songs = playlist.maps.map(map => {
    const played = selections.get(map), saved = played ?? before?.songs.find(song => songKey(song) === songKey(map))?.saved;
    return { id: map.id, provider: map.provider ?? 'beatsaver', mapId: map.mapId ?? map.id, name: text(map.name), songName: text(map.songName),
      artist: text(map.artist), mapper: text(map.mapper), seconds: map.seconds ?? null, bpm: map.bpm ?? null, cover: map.cover ?? null,
      ...(map.songId && { songId: map.songId }), ...(map.coverVariants && { coverVariants: map.coverVariants }),
      ...(saved && { saved: { collectionId: saved.collectionId, packageId: saved.packageId } }) };
  });
  const row = { id: playlist.id, at, recipe, name: text(playlist.name), owner: text(playlist.owner), source: playlist.source, cover: playlist.cover ?? null,
    ...(playlist.coverVariants && { coverVariants: playlist.coverVariants }), ...(playlist.themeId && { themeId: playlist.themeId }),
    ...(playlist.date && { date: playlist.date }), ...(playlist.generated && { generated: true }), ...(playlist.singleSong && { singleSong: true }), songs };
  write(row);
}

/** The stored row as a playable menu playlist. `library` is the app's
 * existing mark for a song that plays from this device, with no download or lookup. */
function playlistFrom(row) {
  const { songs, at: _at, ...playlist } = row;
  return { ...playlist, offline: true, maps: songs.map(({ saved, ...map }) => ({ ...map, library: { ...saved, title: map.songName } })) };
}

/**
 * The workouts that can really be played now, newest first. Every song's chart and audio is read back:
 * the browser may have cleared them since. A playlist saved in two modes is offered once, as last played.
 * Free athletes and Guests are never offered a paid mode.
 * @param {{rows: any[], paid: boolean, stored: (saved: {collectionId: string, packageId: string}) => Promise<boolean>, current?: () => boolean}} options
 */
export async function playableOffline({ rows, paid, stored, current = () => true }) {
  const checked = new Map(), playlists = [];
  for (const row of rows) {
    if (playlists.length === SHOWN) break; // Each check reads whole songs back.
    if (playlists.some(item => item.id === row.id)) continue;
    const { mode, lane, knees } = row.recipe.musicalVariants;
    if (!paid && (mode !== 'flow' || lane !== 'off' || knees)) continue;
    let ready = true;
    for (const { saved } of row.songs) {
      if (!saved) { ready = false; break; }
      const key = `${saved.collectionId}|${saved.packageId}`;
      if (!checked.has(key)) checked.set(key, await stored(saved).catch(() => false));
      if (!current()) return [];
      if (!checked.get(key)) { ready = false; break; }
    }
    if (ready) playlists.push(playlistFrom(row));
  }
  return playlists;
}

/** Whether the game's own store still has this song: its chart must load and its audio must have bytes.
 * @param {any} authoring @param {{collectionId: string, packageId: string}} saved */
export async function songStored(authoring, { collectionId, packageId }) {
  const collection = await authoring?.getCollection(collectionId);
  const entry = collection?.packages.find(item => item.packageId === packageId);
  if (!entry) return false;
  const handle = { key: entry.packageKey, packageId };
  const loaded = await authoring.loadPackage(handle), path = loaded?.package?.song?.audio?.filePath;
  if (typeof path !== 'string') return false;
  const asset = await authoring.readAsset(handle, path);
  return (asset?.bytes ?? asset)?.byteLength > 0;
}

const COVERS = 'aerobeat-offline-covers-v1';
const coverUrl = item => item?.coverVariants?.png ?? item?.cover ?? item?.maps?.[0]?.coverVariants?.png ?? item?.maps?.[0]?.cover ?? null;
const keepable = url => /^https:/.test(url ?? '');

/** Keep one small picture per remembered workout, and drop pictures no remembered workout uses.
 * @param {any} playlist @param {string[]} keep Cover URLs still needed by any account's rows. */
export async function saveOfflineCover(playlist, keep, { caches = globalThis.caches, fetch = globalThis.fetch } = {}) {
  const url = coverUrl(playlist);
  if (!caches) return;
  const cache = await caches.open(COVERS);
  for (const request of await cache.keys()) if (request.url !== url && !keep.includes(request.url)) await cache.delete(request);
  if (!keepable(url) || await cache.match(url)) return;
  const response = await fetch(url);
  if (response.ok) await cache.put(url, response);
}
/** One local URL per picture for the life of the page. @type {Map<string, string>} */
const pictures = new Map();
/** @returns {Promise<string|null>} A local picture URL, or null when none is stored. */
export async function offlineCover(playlist, { caches = globalThis.caches } = {}) {
  const url = coverUrl(playlist);
  if (pictures.has(url)) return pictures.get(url) ?? null;
  const hit = keepable(url) ? await (await caches?.open(COVERS))?.match(url) : null;
  if (!hit) return null;
  const picture = URL.createObjectURL(await hit.blob());
  pictures.set(url, picture);
  return picture;
}
/** Every cover any account on this device still needs. @param {Storage|null|undefined} storage */
export function offlineCoverUrls(storage) {
  const prefix = offlineKey(''), urls = [];
  for (let i = 0; i < (storage?.length ?? 0); i++) {
    const key = storage.key(i);
    if (key?.startsWith(prefix)) for (const row of offlineWorkouts(storage, key.slice(prefix.length))) urls.push(coverUrl({ ...row, maps: row.songs }));
  }
  return urls.filter(Boolean);
}
