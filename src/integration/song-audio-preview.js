// @ts-check
// Host-only preview media. Never loads/selects the Workout graph or persists audio.
import { validateGeneratedAudioManifest } from '@aerobeat/web-content-authoring';

/** @param {unknown} value */
function httpsUrl(value) {
  if (typeof value !== 'string' || !value) return null;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : null; }
  catch { return null; }
}

/** @param {object} map @param {boolean} paid */
export function songAudioPreviewAvailable(map, paid) {
  if (map.removed) return false;
  if (map.provider === 'upload') return paid && typeof map.mapId === 'string' && !!map.mapId;
  return (!map.provider || map.provider === 'beatsaver') && !!(map.versionHash || map.previewVersionHash) && !!httpsUrl(map.previewUrl);
}

/** Resolve only existing audio; no acquisition/import/generation or prepared-cache work.
 * @param {object} map
 * @param {{paid:boolean,api:import('./api-content.js').ApiClient,signal?:AbortSignal}} options
 */
export async function resolveSongAudioPreview(map, { paid, api, signal }) {
  if (!songAudioPreviewAvailable(map, paid)) throw new Error('Audio preview is unavailable for this song.');
  signal?.throwIfAborted();
  if (map.provider !== 'upload') {
    // This is the provider's published preview, not the generated Workout source.
    // BeatSaver preview metadata supplies no source dB transform.
    return { url: httpsUrl(map.previewUrl), gainDb: 0, maximumSeconds: 0 };
  }
  const base = `/v1/maps/upload/${encodeURIComponent(map.mapId)}`;
  const response = await api.getJson(`${base}/package`, { signal });
  if (response.status !== 200 || !response.body) throw new Error('Existing song package is unavailable for preview.');
  const manifest = validateGeneratedAudioManifest(response.body.audioManifest);
  if (manifest.source.provider !== 'upload' || manifest.source.mapId !== map.mapId) throw new Error('Preview package does not match this song.');
  // Same existing signed package-audio access as normal content, without preparing
  // or altering that content. The media request never receives the API bearer.
  const signed = await api.getJson(`${base}/audio?as=url`, { signal });
  const url = signed.status === 200 ? httpsUrl(signed.body?.url) : null;
  if (!url) throw new Error('Existing package audio is unavailable for preview.');
  signal?.throwIfAborted();
  return { url, gainDb: manifest.edits.gainDb, maximumSeconds: 10 };
}

/** One ordinary browser media element, independent native gain, acknowledged state.
 * @param {{resolve:(map:object,signal:AbortSignal)=>Promise<object>,getMusicVolume:()=>number,onChange:()=>void,onError?:(error:unknown)=>void,subscribeMusicVolume?:(listener:()=>void)=>()=>void,createMedia?:()=>HTMLAudioElement,createContext?:()=>AudioContext}} options
 */
export function createSongAudioPreview({ resolve, getMusicVolume, onChange, onError, subscribeMusicVolume,
  createMedia = () => new Audio(), createContext = () => new AudioContext() }) {
  let media, context, sourceNode, gainNode, active = null, disposed = false;
  const snapshot = () => ({ songId: active?.id ?? null, playing: active?.playing === true, pending: active?.pending === true });
  const current = owner => active === owner && !owner.abort.signal.aborted && !disposed;
  const notify = () => onChange();
  function updateGain() {
    if (!active) return;
    if (gainNode) gainNode.gain.value = getMusicVolume() * 10 ** (active.gainDb / 20);
    else if (media) media.volume = getMusicVolume(); // Published provider previews have no source dB transform.
  }
  function stop() {
    const prior = active; active = null;
    if (!prior) return;
    prior.abort.abort();
    if (prior.timer) clearTimeout(prior.timer);
    for (const [event, listener] of prior.listeners) media?.removeEventListener(event, listener);
    if (media) { media.pause(); media.removeAttribute('src'); media.load(); }
    notify();
  }
  function fail(owner, error) {
    if (!current(owner)) return;
    stop(); onError?.(new Error("This preview couldn't play. Please try again.", { cause: error }));
  }
  async function setPlaying(map, requestedPlaying) {
    if (disposed) return;
    if (!requestedPlaying) { if (active?.id === map.id) stop(); return; }
    if (active?.id === map.id && (active.pending || active.playing)) return;
    stop();
    const owner = { id: map.id, abort: new AbortController(), playing: false, pending: true,
      gainDb: 0, maximumSeconds: 0, timer: null, listeners: [] };
    active = owner;
    try {
      const useWebAudio = map.provider === 'upload';
      // Published BeatSaver previews need not grant CORS: play them as ordinary
      // native media, not a CORS-tainted/silent MediaElementAudioSourceNode.
      // That node permanently captures its element, so changing route needs a
      // fresh element after stop() has unloaded the previous owner.
      if (!media || Boolean(sourceNode) !== useWebAudio) {
        sourceNode?.disconnect(); gainNode?.disconnect(); sourceNode = null; gainNode = null;
        media = createMedia(); media.preload = 'none'; media.volume = 1;
        if (useWebAudio) media.crossOrigin = 'anonymous';
      }
      if (useWebAudio && !sourceNode) {
        context ??= createContext(); sourceNode = context.createMediaElementSource(media); gainNode = context.createGain();
        sourceNode.connect(gainNode); gainNode.connect(context.destination);
      }
      // Hosted package gain still unlocks in the actual gesture, before metadata.
      const resumed = useWebAudio ? context.resume() : Promise.resolve();
      notify();
      const [source] = await Promise.all([resolve(map, owner.abort.signal), resumed]);
      if (!current(owner)) return;
      owner.gainDb = source.gainDb; owner.maximumSeconds = source.maximumSeconds;
      updateGain();
      const listen = (event, listener) => { owner.listeners.push([event, listener]); media.addEventListener(event, listener); };
      listen('playing', () => {
        if (!current(owner)) return;
        owner.playing = true; owner.pending = false;
        if (owner.maximumSeconds > 0 && !owner.timer) owner.timer = setTimeout(() => { if (current(owner)) stop(); }, owner.maximumSeconds * 1000);
        notify();
      });
      // Buffering does not pause the acknowledged media session. Keep Stop
      // reachable; only the initial unacknowledged start is pending.
      listen('pause', () => { if (current(owner)) stop(); });
      listen('ended', () => { if (current(owner)) stop(); });
      listen('error', () => fail(owner, new Error('Audio preview playback failed.')));
      listen('timeupdate', () => { if (current(owner) && owner.maximumSeconds > 0 && media.currentTime >= owner.maximumSeconds) stop(); });
      media.src = source.url; media.load();
      await media.play();
      // A fulfilled play() also acknowledges playback; the intent alone never does.
      if (current(owner) && !media.paused && !owner.playing) { owner.playing = true; owner.pending = false; notify(); }
    } catch (error) { fail(owner, error); }
  }
  const unsubscribe = subscribeMusicVolume?.(updateGain);
  return { snapshot, setPlaying, stop, updateGain,
    dispose() { if (disposed) return; stop(); disposed = true; unsubscribe?.(); sourceNode?.disconnect(); gainNode?.disconnect(); void context?.close(); } };
}
