// @ts-check
// Integration build: the shared AeroBeat menu is the front door of the real game.
//
//   <aero-game> (the real game: content, import, gameplay, renderer) fills the page.
//   The menu (src/menu, a theme package) is drawn on its own canvas on top, built with the game's
//   own PlayCanvas (one engine copy), so in VR both share one application and one XR session.
//
// Menu content is the curated catalog resolved live from BeatSaver (catalog.js). Library lists the
// game's downloaded songs. Play / Test on a playlist preview import the chosen song through the
// game and start the real session; when it ends (completed, stopped, or the athlete opens the game
// menu after the end), the menu returns with a results screen. More -> Settings lists the theme
// catalog (theme-picker.js, theme kit contract "Playlist themes and the paid-athlete picker"): paid
// and admin athletes pick their own theme (aerobeat.athleteThemeId); guests and free athletes see
// the themes locked. Themes resolve by the contract's resolveTheme: home and menus show a paid
// athlete's personal theme (others the default); playing a playlist shows its theme. Sign-in
// (auth.js: aerobeat-web-api + Cognito hosted page) lives in Settings; the athlete's tier gates the
// theme picker and the paid playlists (archive, For You) on the Library place. DMCA (dmca-ui.js): a
// removed playlist shows a grey card with "Play a similar playlist"; a swapped daily gets a line
// under the hero; a signed-in athlete's inbox is a Library row. Inputs: mouse and touch (runtime), webcam
// wrists (menu/webcam, the production CV pipeline), VR (Enter VR; Play continues in the same
// session through game.playInHostedVr).
import frutigerAqua from "@aerobeat/theme-frutiger-aqua";
import frutigerAero from "@aerobeat/theme-frutiger-aero";
import { createMenu, createThemeRegistry, createThemeSwitcher, mountVrButton } from "../menu/index.js";
import { mountCameraButton } from "../menu/webcam.js";
import { createApiContent, fetchPremiumPlaylists, toMenuPlaylist } from "./api-content.js";
import { createNextSongPreparation } from "./next-song.js";
import { createWorkoutRecordingFeature } from "./workout-recording.js";
import { DAILY_SWAPPED_TEXT, captionCanvas, cardCanvas, createInbox, inboxItem, inboxPlace, isRemovedSong, markReadLocally, messagePageCard, messagePlace, mountMenuQuad, removedPlaylistCard, removedPlaylistItem, removedPlaylistPlace, removedSongCard, removedSongItem, removedSongPlace, withIconArt } from "./dmca-ui.js";
import { createAuth } from "./auth.js";
import { createMyMusic } from "./my-music.js";
import { createMusicKit } from "./my-music-kit.js";
import { HELP_COPYRIGHT_PATH } from "./dmca-ui.js";
import { browserRegion } from "@aerobeat/web-api";
import { runDeviceSignIn } from "./device-sign-in.js";
import { renderPlaying, renderPaused, renderBetween } from "./round5-gameplay.js";
import { renderDeviceSignIn } from "./round5-account-extra.js";
import { DEFAULT_THEME_ID, readAthleteThemeId, readPlaylistThemeToggle, resolveTheme, saveAthleteThemeId, savePlaylistThemeToggle, settingsPlaceSpec } from "./theme-picker.js";
import themeCatalogJson from "./theme-catalog.json";
import { ageView, handleSuggestions, createFriendsController } from "./friends.js";
import { ownBirthday, birthdayDateError, birthdayPayload, stepBirthdayDay, isLocalBirthday } from "./birthday.js";
import { createKitHost } from "./kit/adapter.js";
import { createRound5Host } from "./round5-host.js";
import { renderHome, renderPlaylistPreview, renderOptions, renderSetup, renderSetupWebcam } from "./round5-primary.js";
import { renderIssueChooser, playlistIssueContext, issueFormUrl } from "./round5-issue.js";
import { renderSettings, renderAccount, renderSetupBirthday, renderSetupHandle, renderSetupRights } from "./round5-account.js";
import { buildIdentityText } from "./build-identity.js";
import { getGameSetupSnapshot, setGameSetupSnapshot } from "../game-setup-coordinator.js";
import { getAudioMixSnapshot, setAudioMixSnapshot } from "../audio-mix-coordinator.js";
import { friendsTab, inviteScreen, reportScreen, createFriendsOverlays, smsScreen, canStartSms } from "./friends-screens.js";

/** The themes this build offers (`aerobeat/theme_catalog` v1). @type {import("./theme-picker.js").ThemeCatalog} */
const themeCatalog = /** @type {import("./theme-picker.js").ThemeCatalog} */ (themeCatalogJson);
/** @returns {import("./theme-picker.js").PickerStorage | null} */
const pickerStorage = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

/** @typedef {import("./catalog.js").CatalogMap} CatalogMap */
/** @typedef {import("./catalog.js").CatalogPlaylist} CatalogPlaylist */

const game = /** @type {HTMLElement & Record<string, any>} */ (document.querySelector("aero-game"));
const layer = /** @type {HTMLElement} */ (document.getElementById("menu"));
const note = /** @type {HTMLElement} */ (document.getElementById("note"));
const backButton = /** @type {HTMLButtonElement} */ (document.getElementById("back-to-menu"));
/** @param {string} text @param {number} [ms] */
function say(text, ms = 6000) {
  note.textContent = text; note.hidden = !text;
  clearTimeout(sayTimer); if (text && ms > 0) sayTimer = setTimeout(() => { note.hidden = true; }, ms);
}
let sayTimer = 0;

// Content: a placeholder until the playlists resolve (the runtime needs content to boot). The
// playlist of the day comes from the AeroBeat API when it has one, else from the BeatSaver catalog
// (api-content.js; `content.sources` says which).
/** @type {{playlistOfTheDay: CatalogPlaylist, recommended: CatalogPlaylist[], sources?: Record<string, string>}} */
let content = placeholderContent();
// Sign-in: finishes a hosted-page redirect, then loads the athlete (tier). Never blocks the menu.
const auth = createAuth();
/** POST /v1/picks for a playlist song (bounded: a slow pick must not hold the song). */
const pick = (/** @type {{provider: string, mapId: string}} */ song, /** @type {"daily" | "playlist"} */ via) => Promise.race([auth.api.request("/v1/picks", { method: "POST", body: { ...song, via } }), new Promise((resolve) => setTimeout(resolve, 10000))]);
const apiContent = createApiContent({ game, say, getToken: auth.getToken, signedIn: () => auth.signedIn, tokenReady: auth.tokenReady, pick });
const nextSong = createNextSongPreparation(apiContent.prepare, async (selection) => {
  if (selection) await game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: selection });
});
/** GET /v1/inbox, POST /v1/inbox/:id/read (signed in; null = no inbox shown). */
const inbox = createInbox({ request: (path, o) => auth.api.request(path, o), signedIn: () => auth.signedIn });
/** The public site, for "Learn more" and message links (the review page may run on another origin). */
const SITE = "https://www.aerobeat-workouts.com";
// My Music uses the shared glass host lazily (kitHost is initialized later, once the menu is ready).
const myMusic = createMyMusic({
  request: (path, o) => auth.api.request(path, o), say, getMenu: () => menu, tier: () => state.athleteTier,
  createRenderer: (callbacks) => {
    leaveRound5();
    kitHost ??= createKitHost({ menu, pc });
    return createMusicKit({ host: kitHost, ...callbacks });
  },
  learnCopyright: () => { window.open(new URL(HELP_COPYRIGHT_PATH, "https://aerobeat-workouts.com").href, "_blank", "noopener,noreferrer"); },
  play: (p, xr) => startRun("play", p, p.maps[0], xr, p.maps), onChange: () => refreshLibraryPlace()
});
const authReady = auth.ready();
const contentReady = apiContent.load().then((c) => { content = c; return c; }, (error) => {
  say(`Could not load playlists: ${error instanceof Error ? error.message : String(error)}`, 0);
  throw error;
});

await customElements.whenDefined("aero-game");
/** The game's PlayCanvas: the menu must be built with it so VR is one scene. */
const pc = await new Promise((resolve) => { const poll = () => { if (game.playcanvas) resolve(game.playcanvas); else setTimeout(poll, 50); }; poll(); });

// The running theme is held in memory: which theme shows is decided by the picker rules (an athlete
// choice only for picker tiers, else the playlist's theme, else the default), not by a stored id.
const registry = createThemeRegistry({ defaultId: DEFAULT_THEME_ID, storage: null });
registry.register(frutigerAqua);
registry.register(frutigerAero);

/** Where the athlete is: the menu, or a run of the game. */
/** athleteTier: GET /v1/me tier when a token is set, else null (guest). theme: the last playlist-start resolution ({themeId, source, reason}). */
/** premium: the paid playlists (archive, For You) once loaded for a paid athlete. homeTheme: the last home/menu resolution. prefs: the athlete's /v1/me prefs (regionOptOut). */
const state = { mode: /** @type {"menu" | "game"} */ ("menu"), run: /** @type {null | {purpose: "play" | "visual_test", map: CatalogMap, playlist: CatalogPlaylist, xr: boolean}} */ (null), lastResult: /** @type {null | Record<string, unknown>} */ (null), athleteTier: /** @type {string | null} */ (null), theme: /** @type {null | import("./theme-picker.js").ResolvedTheme} */ (null),
  premium: /** @type {{archive: CatalogPlaylist[], forYou: {slot: string, title: string, playlist: CatalogPlaylist}[]}} */ ({ archive: [], forYou: [] }),
  homeTheme: /** @type {null | import("./theme-picker.js").ResolvedTheme} */ (null),
  prefs: /** @type {{regionOptOut?: boolean}} */ ({}),
  /** The signed-in athlete's inbox, or null (guest, no inbox, failed). */
  inbox: /** @type {import("./dmca-ui.js").Inbox | null} */ (null),
  messageId: /** @type {string | null} */ (null),
  /** The hero card per DMCA place (removed playlist, removed song, an opened message). */
  cards: /** @type {Record<string, import("./dmca-ui.js").CardSpec>} */ ({}),
  birthday: /** @type {{month: number, day: number} | null} */ (null) };

/** @type {Record<string, any> | null} */
let menu = null;
/** @type {ReturnType<typeof mountMenuQuad> | null} The line under a swapped daily (home; dmca-ui.js). */
let dailyCaption = null;
/** @type {ReturnType<typeof mountCameraButton> | null} The running menu's "Use camera" control. */
let camera = null;
// One opt-in feature on the existing authenticated menu/game host; never per-song.
let quietCameraScreen = false;
const workoutRecording = createWorkoutRecordingFeature({ auth,
  getTier: () => state.athleteTier, getMenu: () => menu,
  getCameraStream: () => camera?.video?.srcObject,
  navigate: (route) => { if (state.mode === "menu") showRound5(route); },
  playPlaylist: () => { const p = vertical.playlist ?? content.playlistOfTheDay; return startRun("play", p, p.maps[0], Boolean(menu?.xr.active), p.maps, true); },
  quitPlaylist: () => { if (state.mode === "game" && state.run) backButton.click(); },
  onChange: () => {
    const snapshot = workoutRecording.view();
    camera?.setMenuInputEnabled(!snapshot.cameraOnly);
    const quiet = Boolean(snapshot.cameraOnly && snapshot.cameraArmed), changed = quiet !== quietCameraScreen;
    quietCameraScreen = quiet;
    if (quiet && (changed || vertical.route !== "workout-recording")) showRound5("workout-recording");
    else if (changed && round5Host?.active) showRound5(vertical.route);
    else if (round5Host?.active && ["workout-recording", "workout-feedback"].includes(vertical.route)) round5Host.update({});
  }
});
window.addEventListener("pagehide", () => workoutRecording.suspend());
/** Shared host identity survives theme replacement (My Music retains it); its kit does not. */
/** @type {ReturnType<typeof createKitHost> | null} */ let kitHost = null;
/** @type {ReturnType<typeof createFriendsOverlays> | null} */ let overlays = null;
/** Production parts have a separate lifetime from the temporarily unported domain kit. */
let round5Host = null;
const vertical = { route: "setup", playlist: null, page: 0, difficulty: "auto", error: "", busy: false, input: null, account: null };
/* global __AEROBEAT_INTEGRATION_SOURCES__, __AEROBEAT_PACKAGE_VERSION__ */
const build = typeof __AEROBEAT_INTEGRATION_SOURCES__ === "undefined" ? null : __AEROBEAT_INTEGRATION_SOURCES__;
/** @type {import("./build-identity.js").BuildIdentity} */
const settingsIdentity = { product: typeof __AEROBEAT_PACKAGE_VERSION__ === "undefined" ? null : __AEROBEAT_PACKAGE_VERSION__, commit: build?.["@aerobeat/web-assembly"] };
const covers = new Map();
// Only flat gameplay uses these parts. The game's existing XR B/A pause owner is unchanged.
const flatUi = { phase: null, run: null, map: null, session: null, view: null, busy: false };
const switcher = createThemeSwitcher({
  registry, container: layer,
  start: async (theme, canvas) => {
    const m = await createMenu({ pc, canvas, theme, content, coverUrl: (p) => p, onPlay, onItem });
    // The switcher has destroyed the old menu/app. Retire its overlays (including pending
    // playlist reads) and rebind the shared host before any new-menu update can draw Friends.
    overlays?.destroy(); overlays = null;
    kitHost?.setMenu(m);
    menu = m;
    // Observe the real host playback, not a timer or a fabricated song duration.
    m.app.on("update", prepareNextSong);
    mountVrButton(m);
    camera = mountCameraButton(m, mediapipeAssets());
    camera.setMenuInputEnabled(!workoutRecording.view().cameraOnly);
    mountPlaylistThemeToggle(m);
    mountDmca(m);
    if (new URLSearchParams(location.search).get("research") === "1") (await import("./research.js")).installResearch(m, game, say);   // ?research=1 only (research.js); remove with it
    await installPlaces(m);
    return m;
  }
});
await switcher.show();
/** Resolves once the live playlists replaced the placeholders on the menu. */
const contentShown = contentReady.then(async (c) => {
  await menu?.setContent(c);
  dailyCaption?.set(c.playlistOfTheDay?.swapped ? captionCanvas(DAILY_SWAPPED_TEXT).canvas : null);
  if (round5Host?.active && vertical.route === "home") showRound5("home");
  else refreshRound5();
  // A removed playlist opened by link (?playlist=<id>): its removed card.
  if (c.removedReview) await openRemovedPlaylist(c.removedReview);
});
contentShown.catch(() => {});
refreshLibraryPlace();
auth.onChange(() => { void applyAthlete(); });
void authReady.then(() => applyAthlete());
game.addEventListener("aero-game-event", onGameEvent);
hideGameControls();

/**
 * Integrated flat mode: the menu (and later the themed gameplay panel) replaces the game's own DOM
 * controls, so its configuration drawer, menu button, transport bar, Test authoring panel and
 * status/fps lines are hidden. The gameplay HUD (score, cues, calibration checklist) stays.
 */
function hideGameControls() {
  const root = game.shadowRoot; if (!root) return;
  const style = document.createElement("style");
  style.dataset.integration = "hide-game-controls";
  // Hosted flat play uses the menu canvas; keep only the game's HUD above that world.
  style.textContent = ".menu-button,.backdrop,.drawer,aero-visual-test-transport,.debug-camera-controls,.status,.fps-counter{display:none!important}" +
    ":host([data-integration-hosted]){background:transparent!important}:host([data-integration-hosted]) .renderer,:host([data-integration-hosted]) .environment{display:none!important}";
  root.appendChild(style);
}

// ---------------------------------------------------------------------------
// Round5 first vertical. Data/controllers remain the existing integration's owners.
// ---------------------------------------------------------------------------

function bindRound5(m) {
  round5Host = createRound5Host({ menu: m, pc });
  const host = round5Host;
  let nativeScreen = m.screen?.id, cameraFrameAt = 0, gameplayService = null, offGameplay = null, tornDown = false;
  const disposeHost = host.dispose.bind(host);
  host.dispose = () => { tornDown = true; offGameplay?.(); offGameplay = null; disposeHost(); };
  const observeGameplay = () => {
    if (tornDown) return;
    const next = game.graph?.gameplay;
    if (next === gameplayService) return;
    offGameplay?.(); offGameplay = null; gameplayService = next;
    if (typeof next?.subscribe === "function") offGameplay = next.subscribe((snapshot) => {
      if (!tornDown && menu === m && !m.destroyed) {
        if (state.run?.workoutRecording) workoutRecording.observeGameplay(snapshot);
        syncFlatGameplay(snapshot);
      }
    });
  };
  const tick = () => {
    if (menu !== m || m.destroyed) return;
    observeGameplay();
    const id = m.screen?.id;
    if (state.mode === "game") {
      camera?.setVisible(false);
      if (state.run?.xr || m.xr.active || !flatUi.phase) host.suspend();
      nativeScreen = id; return;
    }
    if (kitHost?.open) { host.suspend(); camera?.setVisible(true); nativeScreen = id; return; }
    camera?.setVisible(!host.active);
    // Native Back from an unported domain screen returns to this Home, not a second menu.
    if (!host.active && id !== nativeScreen && ["home", "settings", "more", "account", "preview"].includes(id)) {
      if (id === "preview") selectPlaylist(previewPlaylist());
      else if (id === "account") void showAccountPlace();
      else showRound5(id);
    }
    nativeScreen = id;
    if (host.active && vertical.route === "setup-webcam" && Date.now() - cameraFrameAt > 66) {
      cameraFrameAt = Date.now();
      host.update(webcamView());
    }
  };
  m.app.on("update", tick);
  const offXr = m.xr.onChange(() => {
    if (state.mode === "game") { if (m.xr.active) host.suspend(); return; }
    if (host.active) showRound5(vertical.route);
  });
  m.onDestroy(() => { tornDown = true; offGameplay?.(); offGameplay = null; m.app.off("update", tick); offXr(); });
  observeGameplay();
  showRound5(vertical.route);
}

function flatGameActive(run = state.run, map = run?.map) {
  return state.mode === "game" && run && state.run === run && run.map === map && !run.xr && !menu?.xr?.active;
}
function flatGameView(snapshot) {
  const run = state.run, gameplay = snapshot?.services?.gameplay ?? flatUi.session;
  const session = gameplay?.session, mix = getAudioMixSnapshot();
  return { xr: false, playlist: { name: run.playlist.name, songs: run.queue.map((map) => ({ title: map.songName, artist: map.artist, coverImage: imageFor(map.cover) })) },
    currentIndex: run.position, completedIndices: run.songs.flatMap((song, i) => song.end === "completed" ? [i] : []),
    score: gameplay?.scorePartitions?.[0]?.score,
    positionSec: Number.isFinite(session?.timelinePositionMs) ? session.timelinePositionMs / 1000 : undefined,
    durationSec: snapshot?.services?.audio?.durationSeconds ?? flatUi.view?.durationSec,
    volume: { music: mix.musicVolume * 10, sfx: mix.sfxVolume * 10 },
    busy: !["playing", "countdown", "paused_manual"].includes(session?.state) };
}
function showFlatGameplay(phase, view = flatUi.view) {
  if (!flatGameActive()) return;
  flatUi.phase = phase; flatUi.view = view;
  // Hidden disables ALL native extras. Keep it false while these parts own input;
  // createRound5Host suppresses only stock roots/handles on every update.
  if (menu.hidden) menu.setHidden(false);
  backButton.hidden = true;
  if (round5Host.active && round5Host.route === phase) { round5Host.update(view); return; }
  round5Host.show(phase, (kit) => phase === "between" ? renderBetween(kit, view, {
    countdownPause: (paused) => { void flatGameCommand(paused ? "pause" : "resume"); },
    end: () => { if (!flatUi.busy && flatGameActive()) backButton.click(); },
  }) : phase === "paused"
    ? renderPaused(kit, view, {
      resume: () => { void flatGameCommand("resume"); },
      calibrate: state.run?.purpose === "play" && typeof game.forceCalibrate === "function" ? () => { void flatGameCommand("calibrate"); } : undefined,
      end: () => { if (!flatUi.busy && flatGameActive()) backButton.click(); },
      fullscreen: document.documentElement?.requestFullscreen ? () => { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch((error) => say(message(error))); } : undefined,
      scroll: (scroll) => { flatUi.view = { ...flatUi.view, scroll }; round5Host.update(flatUi.view); },
      volume: (key, value) => {
        if (!flatGameActive() || flatUi.busy) return;
        const mix = getAudioMixSnapshot();
        setAudioMixSnapshot({ ...mix, [key === "music" ? "musicVolume" : "sfxVolume"]: value / 10 });
        flatUi.view = { ...flatUi.view, volume: { music: getAudioMixSnapshot().musicVolume * 10, sfx: getAudioMixSnapshot().sfxVolume * 10 } };
        round5Host.update(flatUi.view);
      },
    }) : renderPlaying(kit, view, { pause: typeof game.pause === "function" ? () => { void flatGameCommand("pause"); } : undefined }));
}
function mountFlatGameplay(run) {
  if (!flatGameActive(run)) return;
  kitHost?.close();
  flatUi.betweenDone = false; flatUi.betweenKey = null;
  flatUi.run = run; flatUi.map = run.map;
  if (!syncBetween(flatUi.session)) showFlatGameplay("playing", flatGameView());
}
async function flatGameCommand(command) {
  const run = state.run, map = run?.map;
  if (!flatGameActive(run, map) || flatUi.busy) return;
  flatUi.busy = true; round5Host.update({ ...flatUi.view, busy: true });
  try {
    // Public methods already return their one authoritative full snapshot. Do not
    // call getSnapshot again, and never build full snapshots in the frame tick.
    const snapshot = await (command === "pause" ? game.pause("round5_pause") : command === "calibrate" ? game.forceCalibrate() : game.resume());
    if (!flatGameActive(run, map)) return;
    flatUi.session = snapshot?.services?.gameplay ?? flatUi.session;
    const paused = flatUi.session?.session?.state === "paused_manual";
    flatUi.betweenKey = null;
    if (!syncBetween(flatUi.session)) showFlatGameplay(paused ? "paused" : "playing", flatGameView(snapshot));
  } catch (error) { if (flatGameActive(run, map)) { say(`Could not ${command}: ${message(error)}`); round5Host.update(flatUi.view); } }
  finally { if (state.run === run && run?.map === map) flatUi.busy = false; }
}
function syncBetween(gameplay) {
  const run = state.run, outgoing = run?.songs?.[run.position - 1];
  if (!flatGameActive() || flatUi.run !== run || flatUi.map !== run.map || run.position <= 0 || outgoing?.end !== "completed" || outgoing.map?.id !== run.queue[run.position - 1]?.id || flatUi.betweenDone) return false;
  const session = gameplay?.session, countdown = gameplay?.countdown;
  if (session?.state === "playing") {
    flatUi.betweenDone = true;
    if (flatUi.phase === "between") { showFlatGameplay("playing", flatGameView()); return true; }
    return false;
  }
  const counting = session?.state === "countdown" && [3, 2, 1].includes(countdown?.value);
  const paused = flatUi.phase === "between" && session?.state === "paused_manual";
  const preparing = session?.state === "calibrating";
  if (!counting && !paused && !preparing) return false;
  const key = JSON.stringify([session.state, countdown?.state, counting ? countdown.value : null]);
  if (flatUi.phase === "between" && flatUi.betweenKey === key) return true;
  flatUi.betweenKey = key;
  const view = flatGameView();
  // Only the outgoing recorded result owns these summary fields. Workout stats
  // have no current source: leave them absent, never infer moves/calories/time.
  showFlatGameplay("between", { ...view, busy: false, score: outgoing.score, outgoingSummary: outgoing, completionText: "Song complete",
    lastSong: view.playlist.songs[run.position - 1], nextSong: view.playlist.songs[run.position],
    mode: gameplayMode(), countdownPaused: paused, remainingSec: counting ? countdown.value : undefined,
    status: paused ? "Paused · Resume starts a new countdown" : counting ? "Starts in" : "Preparing next song" });
  return true;
}
function syncFlatGameplay(gameplay) {
  flatUi.session = gameplay;
  if (!flatGameActive() || flatUi.run !== state.run || flatUi.map !== state.run.map || flatUi.busy) return;
  const session = gameplay?.session;
  if (["completed", "stopped"].includes(session?.state)) {
    // Preserve the game's real Song complete dwell; no invented between-song clock.
    if (flatUi.phase !== null) { flatUi.phase = null; leaveRound5(); }
    if (!menu.hidden) menu.setHidden(true);
    return;
  }
  if (syncBetween(gameplay)) return;
  if (session?.state === "paused_manual" && flatUi.phase !== "paused") {
    showFlatGameplay("paused", flatGameView(game.getSnapshot()));
  } else if (flatUi.phase === "paused" && session?.state !== "paused_manual") {
    showFlatGameplay("playing", flatGameView());
  } else if (flatUi.phase === "playing") {
    const busy = !["playing", "countdown"].includes(session?.state);
    if (flatUi.view.busy !== busy) showFlatGameplay("playing", { ...flatUi.view, busy });
  }
}
function leaveRound5() { round5Host?.suspend(); overlays?.reset(); }
function legacyPlace(id) {
  leaveRound5();
  kitHost?.close({ id });
  if (menu.hidden) menu.setHidden(false);
  return menu.goTo({ id });
}
function imageFor(url) {
  if (!url) return null;
  if (typeof url !== "string") return url;
  if (!covers.has(url)) {
    const image = new Image(); image.crossOrigin = "anonymous";
    covers.set(url, null);
    image.onload = () => { covers.set(url, image); refreshRound5(); };
    image.onerror = () => {};
    image.src = url;
  }
  return covers.get(url);
}
function playlistView(p) {
  if (!p) return null;
  const theme = themeCatalog.themes.find((t) => t.id === p.themeId);
  return { id: p.id, name: p.name, coverImage: imageFor(p.cover ?? p.maps[0]?.cover),
    songs: p.maps.map((m) => ({ title: m.songName, artist: m.artist, coverImage: imageFor(m.cover) })),
    themeName: theme?.name ?? "", themeImage: imageFor(theme?.previewUrl),
    themeNote: p.swapped ? DAILY_SWAPPED_TEXT : "" };
}
function gameplayMode() { return game.lastGameplayRulesetId?.startsWith("boxing_") ? "boxing" : "flow"; }
function syncDifficulty() {
  vertical.difficulty = game.setAthleteDifficulty(vertical.difficulty, { paid: state.athleteTier === "paid" });
  return vertical.difficulty;
}
function webcamView() {
  const video = camera?.video, status = camera?.status ?? "";
  const blocked = !camera?.session && status.startsWith("Camera unavailable:");
  return { step: camera?.session ? "framing" : blocked ? "blocked" : "permission",
    videoImage: video && video.readyState >= 2 ? video : null,
    status, error: blocked ? status : "", busy: Boolean(camera?.busy),
    // This returns to Home only. The existing hosted Play still owns real calibration.
    continueEnabled: Boolean(camera?.session && video && video.readyState >= 2) };
}
function primaryView() {
  const shared = { paid: state.athleteTier === "paid", signedIn: Boolean(auth.athlete), loading: vertical.busy, error: vertical.error };
  if (vertical.route === "home") return { ...shared, loading: content.playlistOfTheDay.source === "loading", daily: playlistView(content.playlistOfTheDay), cards: content.recommended.map(playlistView) };
  if (vertical.route === "preview") return { ...shared, playlist: playlistView(vertical.playlist), page: vertical.page, mode: gameplayMode(),
    useTheme: readPlaylistThemeToggle(pickerStorage(), vertical.playlist?.id) !== false, progress: vertical.progress };
  if (vertical.route === "options") return { ...shared, difficulty: vertical.difficulty, obstaclesOff: !getGameSetupSnapshot().obstaclesEnabled, oneHanded: false, seated: false };
  return shared;
}
function selectPlaylist(playlist) {
  if (!playlist) return;
  // Presenters return their view object; only the catalog/controller owns playable maps.
  if (!Array.isArray(playlist.maps)) playlist = [content.playlistOfTheDay, ...content.recommended,
    ...state.premium.archive, ...state.premium.forYou.map((entry) => entry.playlist)].find((p) => p.id === playlist.id);
  if (!playlist || playlist.source === "loading") return;
  if (playlist.removed) { leaveRound5(); void openRemovedPlaylist(playlist); return; }
  vertical.playlist = playlist; vertical.page = 0; vertical.error = "";
  vertical.progress = undefined; vertical.progressMine = null;
  showRound5("preview");
  void loadPlaylistProgress(playlist);
}
async function loadPlaylistProgress(playlist) {
  const athlete = auth.athlete;
  // Same real Friends endpoint and privacy gate used by the existing overlay.
  if (!athlete || athlete.ageRequired || !friendsCtl?.state.me?.enabled) return;
  vertical.progress = { loading: true }; refreshRound5();
  const progress = await auth.api.friends.playlist(playlist.id).catch(() => null);
  if (auth.athlete !== athlete || vertical.playlist !== playlist || !round5Host?.active) return;
  vertical.progress = progress ? { friends: (progress.friends ?? []).map((f) => ({ handle: f.handle, score: f.points, when: f.when })) } : undefined;
  vertical.progressMine = progress?.mine ?? null;
  refreshRound5();
}
async function selectMode(mode) {
  if (vertical.busy || state.mode !== "menu") return;
  vertical.busy = true; vertical.error = ""; refreshRound5();
  try { await game.selectGameplayAxes(mode === "boxing" ? "boxing_collider_v1" : "flow_colliders_v1"); }
  catch (error) { vertical.error = message(error); }
  finally { vertical.busy = false; refreshRound5(); }
}
function refreshRound5() {
  if (!round5Host?.active) return;
  if (["home", "preview", "options"].includes(vertical.route)) round5Host.update(primaryView());
  else if (vertical.route === "setup-webcam") round5Host.update(webcamView());
}
function basicScreen(kit, specs) {
  const parts = specs.map((spec) => kit.add({ ...spec, key: spec.name }));
  return { parts, update() { for (const p of parts) p.redraw(); }, reveal(o) { kit.reveal(parts, o); }, remove() { for (const p of parts) kit.remove(p); } };
}
function round5Heading(kit, label, sub = "", y = 150) {
  return { kind: "panel", name: "heading", x: 800, y, w: 1000, h: sub ? 104 : 70, depth: 1.9,
    draw(g, W) { kit.draw.T(g, label, W / 2, sub ? 50 : 48, { size: 38, align: "center", max: W - 40 });
      if (sub) kit.draw.T(g, sub, W / 2, 84, { size: 21, weight: 400, align: "center", max: W - 40 }); } };
}
function round5Back(to = "home") { return { kind: "pill", name: "back", corner: true, x: 300, y: 830, w: 320, h: 120, label: "Back", icon: "back", onSelect: () => showRound5(to) }; }
function chromeParts(kit) {
  if (["setup", "setup-webcam", "setup-vr", "birthday", "handle", "rights"].includes(vertical.route)) return [];
  return [
    { kind: "pill", name: "strip-fullscreen", x: 696, y: 958, w: 190, h: 58, depth: 1.6, size: 21,
      label: menu.xr.active ? "Exit VR" : "Fullscreen", icon: menu.xr.active ? "exitvr" : "fullscreen",
      onSelect: () => { void (menu.xr.active ? menu.xr.exit() : document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch((e) => say(message(e))); } },
    { kind: "pill", name: "strip-settings", x: 904, y: 958, w: 190, h: 58, depth: 1.6, size: 21, label: "Settings", icon: "settings", onSelect: () => showRound5("settings") },
    { kind: "pill", name: "account-chip", x: 1390, y: 66, w: 320, h: 70, icon: "account",
      label: auth.athlete ? (friendsCtl?.state.me?.handle?.split("#")[0] ?? "Your account") : "Guest Athlete", onSelect: () => { void showAccountPlace(); } },
  ];
}
function showRound5(route, supplied = null, actions = null) {
  if (!round5Host || state.mode !== "menu") return;
  const recording = workoutRecording.view();
  if (recording.cameraOnly && recording.cameraArmed && route !== "workout-recording") {
    route = "workout-recording"; supplied = null; actions = null;
  }
  if (supplied && round5Host.active && round5Host.route === route) { round5Host.update(supplied); return; }
  overlays?.reset();
  if (kitHost?.open) kitHost.close();
  if (menu.hidden) menu.setHidden(false);
  vertical.route = route;
  const view = primaryView();
  round5Host.show(route, (kit) => {
    kit.onUpgrade = () => say("This choice is part of AeroBeat Premium.");
    let screen;
    if (route === "home") {
      screen = renderHome(kit, view, { selectPlaylist, library: () => legacyPlace("library"), search: () => showRound5("search") });
      if (auth.athlete && !auth.athlete.ageRequired) screen.parts.push(kit.add({ kind: "panel", key: "home-friends", name: "home-friends", x: 1190, y: 585, w: 520, h: 150, depth: 1.85,
        onSelect: () => { void openFriends(); }, draw(g, W) {
          const card = friendsCtl.homeCard();
          kit.draw.T(g, card.title, 24, 36, { size: 22 });
          if (card.seeAll) kit.draw.T(g, `${card.seeAll} ›`, W - 24, 36, { size: 16, weight: 400, align: "right", color: kit.tokens.soft });
          const greeting = isLocalBirthday(state.birthday) ? "Happy Birthday!" : "";
          (greeting ? [greeting, ...card.lines] : card.lines).slice(0, 3).forEach((line, i) => kit.draw.T(g, line, 24, 70 + i * 28, { size: i ? 16 : 17, weight: i ? 400 : 700, max: W - 48 }));
        } }));
      if (content.playlistOfTheDay.swapped) screen.parts.push(kit.add({ kind: "panel", key: "daily-swapped", name: "daily-swapped", x: 430, y: 705, w: 520, h: 60,
        draw(g, W) { kit.draw.T(g, DAILY_SWAPPED_TEXT, W / 2, 37, { size: 16, weight: 400, align: "center", max: W - 30 }); } }));
    } else if (route === "preview") screen = renderPlaylistPreview(kit, view, {
      back: () => { showRound5("home"); void applyHomeTheme(); },
      play: () => { const p = vertical.playlist; if (p && !vertical.busy) void startRun("play", p, p.maps[0], Boolean(menu.xr.active), p.maps).catch((error) => { vertical.error = message(error); refreshRound5(); say(`Could not start: ${message(error)}`); }); },
      options: () => { syncDifficulty(); showRound5("options"); }, selectMode,
      setUseTheme: (on) => { if (vertical.playlist) savePlaylistThemeToggle(pickerStorage(), { tier: state.athleteTier, playlistId: vertical.playlist.id, on }); refreshRound5(); },
      setPage: (page) => { vertical.page = page; refreshRound5(); },
    });
    else if (route === "workout-recording" || route === "workout-feedback") screen = workoutRecording.render(kit, route === "workout-feedback");
    else if (route === "issue") screen = renderIssueChooser(kit, {
      back: () => showRound5("preview"),
      choose: (category) => {
        if (!vertical.playlist) return;
        window.open(issueFormUrl(category, playlistIssueContext(vertical.playlist)), "_blank", "noopener,noreferrer");
      },
    });
    else if (route === "options") {
      screen = renderOptions(kit, view, { back: () => showRound5("preview"), done: () => showRound5("preview"),
        setDifficulty: (value) => { vertical.difficulty = value; syncDifficulty(); refreshRound5(); },
        setOption: (key, on) => { if (key === "obstaclesOff") setGameSetupSnapshot({ ...getGameSetupSnapshot(), obstaclesEnabled: !on }); syncDifficulty(); refreshRound5(); } });
    } else if (route === "settings") screen = renderSettings(kit, { versionText: buildIdentityText(settingsIdentity), groups: [
      { id: "theme", label: "Personal theme", icon: "crown" }, { id: "account", label: "Account", icon: "account" },
      ...(auth.athlete ? [{ id: "privacy", label: "Privacy", icon: "settings" }] : []),
      { id: "input", label: "Input", icon: "calibrate" }, { id: "more", label: "More", icon: "settings" },
    ] }, { back: () => showRound5("home"), select: (id) => {
      if (id === "theme") { void menu.setPlace("themes", settingsPlaceSpec({ catalog: themeCatalog, tier: state.athleteTier, currentId: registry.current().id })).then(() => legacyPlace("themes")); }
      else if (id === "privacy") void menu.setPlace("privacy", privacyPlace()).then(() => legacyPlace("privacy"));
      else if (id === "account") void showAccountPlace();
      else showRound5(id === "input" ? "setup" : "more");
    } });
    else if (route === "account") screen = renderAccount(kit, supplied ?? { signedIn: false }, { back: () => showRound5("home"), signIn: signIn, select: (id) => onItem({ screen: "account", data: { action: id }, xr: Boolean(menu.xr.active), index: 0 }) });
    else if (route === "sign-in") screen = renderDeviceSignIn(kit, supplied ?? vertical.device ?? { status: "starting", busy: true }, {
      cancel: () => { cancelDeviceSignIn(); showRound5("settings"); },
      retry: () => { void startDeviceSignIn(); }, openBrowser: () => { void openBrowserSignIn(); },
    });
    else if (route === "birthday") screen = renderSetupBirthday(kit, supplied, actions);
    else if (route === "handle") screen = renderSetupHandle(kit, supplied, actions);
    else if (route === "rights") screen = renderSetupRights(kit, supplied, actions);
    else if (route === "setup") screen = renderSetup(kit, { signedIn: Boolean(auth.athlete), handle: friendsCtl?.state.me?.handle }, {
      selectInput: (input) => { vertical.input = input; if (input === "vr") stopMenuCamera(); showRound5(input === "vr" ? "setup-vr" : "setup-webcam"); },
      signIn, switchAccount: () => { void showAccountPlace(); },
    });
    else if (route === "setup-webcam") screen = renderSetupWebcam(kit, webcamView(), {
      allowCamera: () => { if (!camera?.session && !camera?.busy) document.querySelector(".aerobeat-camera-button")?.click(); },
      retry: () => { if (!camera?.session && !camera?.busy) document.querySelector(".aerobeat-camera-button")?.click(); },
      back: () => showRound5("setup"),
      continue: () => { if (webcamView().continueEnabled) showRound5("home"); },
    });
    else if (route === "setup-vr") screen = basicScreen(kit, [round5Heading(kit, "VR setup", "Put on your headset and press Enter VR.", 200),
      { kind: "bubble", name: "enter-vr", x: 800, y: 470, w: 260, icon: "headset", label: menu.xr.active ? "Continue" : "Enter VR", onSelect: () => { if (menu.xr.active) showRound5("home"); else void menu.xr.enter().catch((e) => say(message(e))); } }, round5Back("setup")]);
    else if (route === "more") screen = basicScreen(kit, [round5Heading(kit, "More"),
      { kind: "bubble", name: "more-settings", x: 610, y: 440, w: 240, icon: "settings", label: "Settings", onSelect: () => showRound5("settings") },
      { kind: "bubble", name: "more-library", x: 990, y: 440, w: 240, icon: "library", label: "Library", onSelect: () => legacyPlace("library") },
      { kind: "pill", name: "more-workout-recording", x: 800, y: 675, w: 680, h: 100, label: "Form Tips + Record Workout", sub: "Pro · 3 private workout slots", onSelect: () => workoutRecording.open() }, round5Back()]);
    else screen = basicScreen(kit, [round5Heading(kit, "Search", "Coming later: find any song or playlist.", 300), round5Back()]);
    if (route === "preview") {
      const panel = screen.parts.find((p) => p.key === "your-progress"), draw = panel.draw;
      panel.set({ draw(g, W, H) {
        draw(g, W, H);
        const mine = auth.athlete && vertical.progressMine;
        if (mine && Number.isFinite(mine.points)) {
          kit.draw.T(g, "Best", 220, 100, { size: 16, weight: 400, color: kit.tokens.soft });
          kit.draw.T(g, mine.points.toLocaleString("en-US"), 220, 132, { size: 30 });
          kit.draw.T(g, mine.when ?? "", 220, 156, { size: 16, weight: 400 });
        }
      } });
    }
    if (route === "preview") screen.parts.push(kit.add({ kind: "pill", key: "playlist-issue", name: "playlist-issue",
      x: 1310, y: 160, w: 220, h: 60, size: 20, label: "⚠ Issue", onSelect: () => showRound5("issue") }));
    const recording = workoutRecording.view();
    const chrome = recording.cameraOnly && recording.cameraArmed ? [] : chromeParts(kit).map((spec) => kit.add({ ...spec, key: spec.name }));
    const extras = screen.parts.filter((p) => ["home-friends", "daily-swapped"].includes(p.key));
    const remove = screen.remove.bind(screen), reveal = screen.reveal.bind(screen), update = screen.update.bind(screen);
    return { ...screen, parts: [...screen.parts, ...chrome],
      update(next) { update(next); for (const p of extras) p.redraw(); },
      reveal(o) { reveal(o); kit.reveal(chrome, o); }, remove() { remove(); for (const p of chrome) kit.remove(p); } };
  });
}
function signIn() {
  if (menu.xr.active) { leaveRound5(); void startDeviceSignIn(); }
  else { say("Opening sign-in…", 0); void auth.signIn().catch((error) => say(`Sign-in failed: ${message(error)}`)); }
}

// ---------------------------------------------------------------------------
// Menu → game
// ---------------------------------------------------------------------------

/** @param {{index: number, playlist: CatalogPlaylist, name: string, xr: boolean}} item */
function onPlay(item) { startRun("play", item.playlist, item.playlist.maps[0], item.xr, item.playlist.maps); }

/** @param {{screen: string, index: number, data: unknown, xr: boolean}} item */
function onItem(item) {
  const data = /** @type {Record<string, any> | null} */ (item.data);
  if (myMusic.onItem(item)) return;
  if (item.screen === "preview") {
    // The unported native preview is only a navigation entry, never an implicit Play.
    const playlist = previewPlaylist();
    if (data && playlist) selectPlaylist(playlist);
    return;
  }
  if (item.screen === "more" && data?.title === "Settings") { void menu.goTo({ id: "settings" }); return; }
  if ((item.screen === "settings" || item.screen === "themes") && data?.action === "theme") { void pickTheme(data.themeId); return; }
  // VR: device-code sign-in (a code + QR to approve on a phone), or "Open in browser".
  if (item.screen === "settings" && data?.action === "sign-in" && item.xr) { void startDeviceSignIn(); return; }
  if (item.screen === "sign-in" && data?.action === "open-browser") { void openBrowserSignIn(); return; }
  if (item.screen === "sign-in" && data?.action === "cancel") { cancelDeviceSignIn(); void menu.goTo({ id: "settings" }); return; }
  if (item.screen === "settings" && data?.action === "sign-in") { say("Opening sign-in…", 0); void auth.signIn().catch((error) => say(`Sign-in failed: ${message(error)}`)); return; }
  if (item.screen === "settings" && data?.action === "privacy") { void menu.setPlace("privacy", privacyPlace()).then(() => menu.goTo({ id: "privacy" })); return; }
  if (item.screen === "privacy" && data?.action === "capture") { void toggleCapture(); return; }
  if (item.screen === "privacy" && data?.action === "region") { void toggleRegion(); return; }
  if (item.screen === "settings" && data?.action === "account") { void showAccountPlace(); return; }
  if (item.screen === "account" && data?.action === "birthday") { void editBirthday(); return; }
  if (item.screen === "account" && data?.action === "sms") { void openSms(); return; }
  if (item.screen === "account" && data?.action === "sign-out") { say("Signing out…", 0); void auth.signOut().catch((error) => say(`Sign-out failed: ${message(error)}`)); return; }
  if (item.screen === "library" && data?.action === "premium") {
    if (data.locked) { say(`${data.title} is part of AeroBeat Premium.`); return; }
    void menu.goTo({ id: data.place }); return;
  }
  if ((item.screen === "archive" || item.screen === "for-you") && data?.removedPlaylist) { void openRemovedPlaylist(data.removedPlaylist); return; }
  if (item.screen === "removed" && data?.action === "similar") { void playSimilar(data.replacementId, item.xr); return; }
  if (item.screen === "library" && data?.action === "inbox") { void openInbox(); return; }
  if (item.screen === "message" && data?.action === "inbox") { void openInbox(); return; }
  if (item.screen === "message" && data?.action === "message-page") { void showMessagePage(data.page); return; }
  if (item.screen === "inbox" && data?.messageId) { void openMessage(data.messageId); return; }
  if (item.screen === "library" && data?.action === "removed-song") { void openRemovedSong(data.removedSong); return; }
  if (data?.href && (data.action === "learn-more" || data.action === "link")) { openLink(data.href, item.xr); return; }
  if ((item.screen === "archive" || item.screen === "for-you") && data?.playlist) { selectPlaylist(data.playlist); return; }
  if (item.screen === "settings" && data?.action === "test") { if (state.lastResult?.map) startRun("visual_test", state.lastResult.playlist, state.lastResult.map, item.xr); return; }
  if (item.screen === "library" && data?.collectionId) { void playDownloaded(data, item.xr); return; }
  const replay = (/** @type {"play" | "visual_test"} */ purpose) => {
    const r = /** @type {Record<string, any>} */ (state.lastResult);
    if (r.map.library) void playDownloaded(r.map.library, item.xr, purpose);
    else if (r.total > 1 && purpose === "play") startRun(purpose, r.playlist, r.playlist.maps[0], item.xr, r.playlist.maps);
    else startRun(purpose, r.playlist, r.map, item.xr);
  };
  // First sign-in: age (month/year steppers, then confirm) and handle (pick one of 4 suggestions).
  if (item.screen === "privacy" && data?.action === "friends") { void openFriends("privacy"); return; }
  if (item.screen === "results" && data?.action === "again" && state.lastResult) { replay(String(state.lastResult.purpose) === "visual_test" ? "visual_test" : "play"); return; }
  if (item.screen === "results" && data?.action === "test" && state.lastResult) { replay("visual_test"); return; }
}

function previewPlaylist() {
  const s = menu?.screen;
  if (s?.id !== "preview") return null;
  return s.index === 0 ? content.playlistOfTheDay : content.recommended[s.index - 1];
}

/** A run is starting (its playlist theme may be switching in). */
let starting = false;

/**
 * Imports the map through the game (BeatSaver, real network) and starts a real session.
 * @param {"play" | "visual_test"} purpose @param {CatalogPlaylist} playlist @param {CatalogMap} map @param {boolean} xr
 */
async function startRun(purpose, playlist, map, xr, queue = [map], recordingRequired = false) {
  if (state.mode !== "menu" || !map || starting || workoutRecording.view().cameraOnly) return;
  // The playlist's theme first (a flat switch rebuilds the menu); one start at a time meanwhile.
  starting = true;
  syncDifficulty();
  try { await applyPlaylistTheme(playlist, xr); } finally { starting = false; }
  if (state.mode !== "menu" || workoutRecording.view().cameraOnly) return;
  // A run plays its queue in order: the whole playlist from Play, one song from a song bubble.
  const songs = queue.filter((m) => m && m.id);
  state.lastResult = null;
  nextSong.clear();
  const fullPlaylist = purpose === "play" && queue === playlist.maps;
  const run = state.run = { purpose, map, playlist, xr, queue: songs, position: Math.max(0, songs.indexOf(map)), songs: [], fullPlaylist, workoutRecording: false };
  if (purpose === "play" && songs.length === playlist.maps.length) apiContent.playlistStarted(playlist);
  if (fullPlaylist) {
    starting = true;
    try { run.workoutRecording = await workoutRecording.startPlaylist({ purpose, playlistId: playlist.id, fullPlaylist, queue: songs.map((song) => song.id) }); }
    finally { starting = false; }
    if (recordingRequired && !run.workoutRecording) { state.run = null; showRound5("workout-recording"); return; }
  }
  if (state.run !== run || state.mode !== "menu") return;
  await playSong(run);
}

/** Prepare only the next queue entry once the current song is actually playing.
 * No library selection, adaptive planning, audio lease or scene attachment occurs here.
 */
function prepareNextSong() {
  const run = state.run;
  if (state.mode !== "game" || run?.purpose !== "play" || !run.hostedStarted || run.prefetchPosition === run.position) return;
  // Match songEnded: flat advances, VR requires the reusable host and its live session.
  const canAdvance = !run.xr || (game.hostedAdvance === true && Boolean(menu?.xr?.active));
  if (!canAdvance) return;
  const next = run.queue[run.position + 1];
  if (!next || !apiContent.isApiSong(next) || game.graph?.gameplay.getSnapshot().session.state !== "playing") return;
  run.prefetchPosition = run.position;
  const via = run.playlist === content.playlistOfTheDay && content.sources?.playlistOfTheDay === "api-daily" ? "daily" : "playlist";
  nextSong.start(run, next, via);
}

/**
 * Plays the run's current song inside the menu's world, in flat or VR.
 * @param {Record<string, any>} run
 */
async function playSong(run) {
  syncDifficulty();
  Object.assign(flatUi, { phase: null, run: null, map: null, session: null, view: null, busy: false });
  leaveRound5();
  run.hostedStarted = false;
  const { purpose, map, xr } = run;
  run.startedAt = Date.now();
  if (apiContent.isApiSong(map)) {
    // An API playlist song: the service's charts + the song's audio, imported into the library.
    // null = use the BeatSaver import below (package unavailable, or no game import method yet).
    state.mode = "game"; stopMenuCamera(); menu.setHidden(true);
    say(`Loading ${map.songName}…`, 0);
    let selection = null;
    const via = run.playlist === content.playlistOfTheDay && content.sources?.playlistOfTheDay === "api-daily" ? "daily" : "playlist";
    try { selection = await nextSong.take(run, map, via); } catch (error) { if (state.run === run && run.map === map) { say(`Could not start ${map.songName}: ${message(error)}`); backToMenu(); } return; }
    if (state.run !== run || run.map !== map) return;
    if (selection) { say(""); return playLibrarySong(run, selection); }
  }
  if (xr) {
    // One VR scene: the game plays inside the menu's app and its running session.
    state.mode = "game";
    menu.setHidden(true);
    stopMenuCamera();
    try { await game.playInHostedVr({ app: menu.app, camera: menu.context.camera, parent: menu.rig }, { maps: [{ id: map.id, name: map.songName }] }); run.hostedStarted = true; }
    catch (error) { say(`Could not start VR play: ${message(error)}`); backToMenu(); }
    return;
  }
  state.mode = "game";
  stopMenuCamera();
  menu.setHidden(true);
  showHosted(true);
  say(`Loading ${map.songName}…`, 0);
  try {
    await game.playInHosted({ app: menu.app, camera: menu.context.camera, parent: menu.rig }, { maps: [{ id: map.id, name: map.songName }] }, { purpose });
    run.hostedStarted = true;
    if (state.run === run && run.map === map) { say(""); mountFlatGameplay(run); }
  } catch (error) { if (state.run === run && run.map === map) { say(`Could not start ${map.songName}: ${message(error)}`); backToMenu(); } }
}

/**
 * Plays the run's current song from the game's library (an imported API song).
 * @param {Record<string, any>} run @param {{collectionId: string, packageId: string}} selection
 */
async function playLibrarySong(run, selection) {
  state.mode = "game";
  try {
    if (run.xr) await game.playInHostedVr({ app: menu.app, camera: menu.context.camera, parent: menu.rig }, selection);
    else {
      showHosted(true);
      await game.playInHosted({ app: menu.app, camera: menu.context.camera, parent: menu.rig }, selection, { purpose: run.purpose });
      if (state.run === run) mountFlatGameplay(run);
    }
    run.hostedStarted = true;
  } catch (error) { say(`Could not start ${run.map.songName}: ${message(error)}`); backToMenu(); }
}

/** @param {{collectionId: string, packageId: string, title: string}} data @param {boolean} xr @param {"play" | "visual_test"} [purpose] */
async function playDownloaded(data, xr, purpose = "play") {
  if (state.mode !== "menu") return;
  syncDifficulty(); leaveRound5();
  Object.assign(flatUi, { phase: null, run: null, map: null, session: null, view: null, busy: false });
  state.lastResult = null;
  // A downloaded song plays from the game's library: the run keeps its collection, so Play again
  // and Test on its results replay it from the library.
  const map = { id: "", name: data.title, songName: data.title, artist: "", mapper: "", cover: null, library: data };
  state.run = { purpose, map, playlist: { id: "library", name: "Library", owner: "", source: "library", cover: null, maps: [map] }, xr, queue: [map], position: 0, songs: [] };
  state.mode = "game";
  stopMenuCamera();
  menu.setHidden(true);
  try {
    if (xr) { await game.playInHostedVr({ app: menu.app, camera: menu.context.camera, parent: menu.rig }, { collectionId: data.collectionId, packageId: data.packageId }); return; }
    showHosted(true);
    const run = state.run;
    await game.playInHosted({ app: menu.app, camera: menu.context.camera, parent: menu.rig }, { collectionId: data.collectionId, packageId: data.packageId }, { purpose });
    if (state.run === run) mountFlatGameplay(run);
  } catch (error) { say(`Could not start ${data.title}: ${message(error)}`); backToMenu(); }
}

// ---------------------------------------------------------------------------
// Game → menu
// ---------------------------------------------------------------------------

/** @param {Event} event */
function onGameEvent(event) {
  const detail = /** @type {CustomEvent<Record<string, any>>} */ (event).detail;
  // The game updates libraryView after its last import_changed without a library_changed event, so
  // content_changed (the imported song selected) refreshes too, and so does every return to the menu.
  if (detail?.type === "library_changed" || detail?.type === "import_changed" || detail?.type === "content_changed") refreshLibraryPlace();
  if (detail?.type === "session_changed" && state.mode === "game") syncFlatGameplay(detail.payload?.snapshot);
  // The game's drawer is hidden, so its errors are shown in the page note.
  if (detail?.type === "error" && state.mode === "game") say(String(detail.payload?.message ?? "The game reported an error"), 8000);
  // Flat and VR both finish only on aerobeat-hosted-play-end. session_changed completes before
  // hosted teardown; advancing there would finish the same song twice and race the next attachment.
}

/**
 * One song of the run ended: record it, then play the next song (a completed song with more in the
 * queue) or end the run. Signals: window "aerobeat-integration-song-end" {index, map, result, next}
 * and "aerobeat-integration-run-end" {end, songs, playlist}.
 * @param {Record<string, any>} run @param {string} end "completed" | "stopped" @param {Record<string, any>} s score summary
 */
function songEnded(run, end, s) {
  if (run.songEnding === run.position) return;    // completed and stopped can both arrive
  run.songEnding = run.position;
  const result = { map: run.map, end, score: s.score ?? 0, hits: s.hits ?? 0, misses: s.misses ?? 0, maxCombo: s.maxCombo ?? 0 };
  run.songs.push(result);
  // song_play is posted by the game (setAthleteApi); the host only posts it for an older game.
  if (run.purpose === "play" && typeof game.setAthleteApi !== "function") apiContent.songEnded({ playlist: run.playlist, map: run.map, end, score: result.score, maxCombo: result.maxCombo, startedAt: run.startedAt ?? null, xr: run.xr });
  state.lastResult = { purpose: run.purpose, map: run.map, playlist: run.playlist, ...result, songs: run.songs, total: run.queue.length };
  // VR: the next song plays in the same XR session (game.hostedAdvance, m5ix.20: the parked world is
  // reused and the T-pose kept), as long as the menu's session is still running.
  const canAdvance = !run.xr || (game.hostedAdvance === true && Boolean(menu?.xr?.active));
  const next = end === "completed" && canAdvance ? run.queue[run.position + 1] ?? null : null;
  dispatchEvent(new CustomEvent("aerobeat-integration-song-end", { detail: { index: run.position, map: run.map.id, result, next: next?.id ?? null } }));
  if (!next) { backToMenu(); return; }
  run.position += 1; run.map = next;
  say(`Next: ${next.songName} (${run.position + 1} of ${run.queue.length})`, 4000);
  void playSong(run);
}

// Flat and VR: hosted teardown hands the same world back to the menu, or starts the next song.
game.addEventListener("aerobeat-hosted-play-end", (/** @type {CustomEvent} */ event) => {
  const run = state.run; if (state.mode !== "game" || !run) return;
  songEnded(run, event.detail?.reason === "completed" ? "completed" : "stopped", event.detail?.summary ?? {});
});
// Leaving VR during a run (Exit VR, system button): back to the flat menu. The game's presentation
// also ends (without the hosted flag) when endHostedPlay hands the scene back inside the session, so
// "left VR" means the menu's own session is no longer active; checked after the current event, since
// the menu and the game both listen to the session's end.
game.addEventListener("aerobeat-xr-change", (/** @type {CustomEvent} */ event) => {
  if (event.detail?.presenting) return;
  setTimeout(() => { if (state.mode === "game" && state.run?.xr && !menu?.xr?.active) backToMenu(); }, 0);
});
// The flat "Menu" button stops the run: the result is this run's (stopped), not an earlier one's.
backButton.addEventListener("click", () => {
  const run = state.run;
  if (run) {
    const scores = game.graph?.gameplay.getSnapshot().scorePartitions;
    const partition = Array.isArray(scores) ? scores.at(-1) : null;
    run.position = run.queue.length;   // leaving ends the run, no next song
    songEnded(run, "stopped", partition ?? {});
  }
  // songEnded has cleared the run, so the teardown's hosted-end event cannot finish it again.
  void (game.hostedFlat ? game.endHostedPlay("host") : game.stop())?.catch(() => {});
  if (state.mode === "game") backToMenu();
});

function backToMenu() {
  nextSong.clear();
  const run = state.run;
  state.mode = "menu"; state.run = null;
  flatUi.phase = null; flatUi.run = null; flatUi.map = null; flatUi.busy = false;
  leaveRound5();
  // Activity v3: the finished playlist (total points; partial when any song was stopped or the run
  // ended early). Friends' playlist bests come only from a non-partial one.
  if (run && run.purpose === "play") {
    const partial = run.songs.length < run.queue.length || run.songs.some((/** @type {Record<string, any>} */ r) => r.end !== "completed");
    if (run.workoutRecording) void workoutRecording.endPlaylist({ partial, reason: partial ? "early_end" : "complete" });
    apiContent.playlistFinished(run.playlist, { partial, points: run.songs.reduce((/** @type {number} */ t, /** @type {Record<string, any>} */ r) => t + (r.score ?? 0), 0), durationSec: run.startedAt ? (Date.now() - run.startedAt) / 1000 : null });
  }
  if (run) dispatchEvent(new CustomEvent("aerobeat-integration-run-end", { detail: { end: run.songs.at(-1)?.end ?? "stopped", songs: run.songs.map((r) => ({ map: r.map.id, end: r.end, score: r.score })), playlist: run.playlist.id } }));
  showHosted(false);
  menu.setHidden(false);
  refreshLibraryPlace();
  if (run?.workoutRecording) showRound5("workout-feedback");
  else if (state.lastResult && run) void showResults();
  else showRound5("home");
}

async function showResults() {
  const r = /** @type {Record<string, any>} */ (state.lastResult);
  // Friends: one line after a finished API playlist ("You beat sam's best…" / "sam's best: 48,200").
  const total = r.songs.reduce((/** @type {number} */ t, /** @type {Record<string, any>} */ x) => t + (x.score ?? 0), 0);
  const friendLine = r.total > 1 && r.playlist?.source === "aerobeat-api" ? await (friendsCtl ??= createFriendsController({ api: auth.api })).resultsLine(r.playlist.id, total).catch(() => null) : null;
  await menu.setPlace("results", {
    title: r.total > 1 ? r.playlist.name : r.map.songName,
    lines: r.total > 1
      ? [`${r.songs.filter((x) => x.end === "completed").length} of ${r.total} songs`, `Score ${total}`, ...(friendLine ? [friendLine] : [])]
      : [r.end === "completed" ? `Score ${r.score}` : "Stopped", `${r.hits} hits · ${r.misses} misses`],
    art: r.map.cover,
    items: [
      { title: "Play again", sub: r.map.songName, action: "again" },
      { title: "Test", sub: "Practice view", action: "test" }
    ]
  });
  leaveRound5();
  menu.goTo({ id: "results" });
}

/** Keep the menu world rendering; show only the game's HUD over it. @param {boolean} on */
function showHosted(on) {
  document.body.classList.toggle("hosted", on);
  game.toggleAttribute("data-integration-hosted", on);
  backButton.hidden = !on;
}

// ---------------------------------------------------------------------------
// Places: Library (downloaded songs), More -> Settings -> Theme
// ---------------------------------------------------------------------------

/** @param {Record<string, any>} m */
async function installPlaces(m) {
  await m.setPlace("settings", settingsPlace());
  await m.setPlace("library", libraryPlace());
  for (const [id, spec] of premiumPlaces()) await m.setPlace(id, spec);
  bindRound5(m);
}

// Function declarations (hoisted): installPlaces runs during the first switcher.show(), before
// later top-level consts are initialised.
/** Tier label for Settings. @param {string | null} tier */
function tierLabel(tier) { return tier === "admin" ? "Admin" : tier === "paid" ? "Premium" : tier === "free" ? "Free" : "Guest"; }
/** @param {string | null} tier */
function isPremium(tier) { return tier === "paid" || tier === "admin"; }

/** Settings: the theme catalog (locked unless a picker tier), then Sign in or Sign out. */
function settingsPlace() {
  const spec = settingsPlaceSpec({ catalog: themeCatalog, tier: state.athleteTier, currentId: registry.current().id });
  const signedIn = auth.signedIn && state.athleteTier !== null;
  return {
    ...spec,
    lines: [...spec.lines, signedIn ? `Signed in · ${tierLabel(state.athleteTier)}` : "Not signed in"],
    items: [...spec.items, ...(signedIn ? [{ title: "Account", sub: tierLabel(state.athleteTier), action: "account" }, { title: "Privacy", sub: "Friends, play data", action: "privacy" }] : [{ title: "Sign in", sub: "Account", action: "sign-in" }])]
  };
}

/**
 * Privacy place, for signed-in athletes (Settings → Privacy; a place holds at most four items, and
 * Settings already shows two themes and Sign out): "Share my play data" (Capture Data, state
 * !game.captureSettings.optedOut) and "Show my country in community totals" (PUT /v1/me/prefs
 * {regionOptOut}).
 */
function privacyPlace() {
  const share = !game.captureSettings?.optedOut;
  const region = !state.prefs.regionOptOut;
  return {
    title: "Privacy", lines: ["Your data choices", tierLabel(state.athleteTier)],
    items: [
      { title: "Share my play data", sub: share ? "On" : "Off", action: "capture", on: share },
      { title: "Show my country", sub: region ? "On · community totals" : "Off · community totals", action: "region", on: region },
      ...(auth.athlete && !auth.athlete.ageRequired ? [{ title: "Friends", sub: "Code, requests, feed", action: "friends" }] : [])
    ], more: true
  };
}

/**
 * Library: downloaded songs (up to two), then the paid playlists: the archive and For You,
 * unlocked for paid athletes when non-empty, locked ("Premium") for guests and free athletes.
 */
function libraryPlace() {
  const songs = Array.isArray(game.libraryView?.songs) ? game.libraryView.songs : [];
  const premium = isPremium(state.athleteTier);
  /** @type {Record<string, unknown>[]} */
  const extras = [myMusic.libraryItem()];
  for (const [place, title, count] of /** @type {[string, string, number][]} */ ([["archive", "Archive", state.premium.archive.length], ["for-you", "For You", state.premium.forYou.length]])) {
    if (!premium) extras.push({ title, sub: "Premium", action: "premium", place, locked: true });
    else if (count > 0) extras.push({ title, sub: `${count} playlist${count === 1 ? "" : "s"}`, action: "premium", place, locked: false });
  }
  if (state.inbox) extras.push(inboxItem(state.inbox));
  // A song removed after a copyright notice (My Music: `removed`) is a removed row, not playable.
  const songItems = songs.slice(0, 4 - extras.length).map((/** @type {Record<string, any>} */ s) => isRemovedSong(s) ? removedSongItem(s) : ({ title: s.songName, sub: s.difficulties?.[0]?.label ?? null, collectionId: s.collectionId, packageId: s.activePackageId ?? s.difficulties?.[0]?.packageId }));
  if (!songs.length) return { title: "Library", lines: ["No downloaded songs yet", "Play a playlist first"], items: [{ title: "Empty", sub: "Nothing downloaded" }, ...extras].slice(0, 4), more: true };
  return { title: "Library", lines: [`${songs.length} downloaded`, "Hold a song to play"], more: true, items: [...songItems, ...extras] };
}

/** The paid places (archive, For You): one item per playlist; selecting one plays it (a removed one opens its card). @returns {[string, Record<string, unknown>][]} */
function premiumPlaces() {
  const item = (/** @type {CatalogPlaylist & {removed?: unknown}} */ p, /** @type {string} */ sub) => (p.removed ? removedPlaylistItem(p) : { title: p.name, sub, playlist: p });
  const archive = state.premium.archive.slice(0, 4), forYou = state.premium.forYou.slice(0, 4);
  return [
    ["archive", { title: "Archive", lines: ["Past playlists", `${state.premium.archive.length} playlists`], items: archive.length ? archive.map((p) => item(p, `${p.maps.length} songs`)) : [{ title: "Empty", sub: "No playlists yet" }], more: true }],
    ["for-you", { title: "For You", lines: ["Picked for you", "Hold one to play"], items: forYou.length ? forYou.map((x) => item(x.playlist, x.title)) : [{ title: "Empty", sub: "Nothing yet" }], more: true }]
  ];
}

let libraryTimer = 0;
function refreshLibraryPlace() {
  clearTimeout(libraryTimer);
  libraryTimer = setTimeout(() => { if (menu && !menu.destroyed) void menu.setPlace("library", libraryPlace()); }, 200);
}

/** @param {string} id */
async function switchTheme(id) {
  if (id === registry.current().id) return;
  if (menu?.xr?.active) { say("Leave VR to switch the theme."); return; }
  await switcher.show(id);
  menu.goTo({ id: "settings" });
}

/**
 * A theme item on Settings. Picker tiers (paid, admin) save the choice (kept if they later
 * downgrade) and switch; guests and free athletes get a note, and nothing changes.
 * @param {string} id
 */
async function pickTheme(id) {
  if (!saveAthleteThemeId(pickerStorage(), { tier: state.athleteTier, themeId: id, catalog: themeCatalog })) {
    say("Picking a theme is a Premium feature. Playlists still bring their own themes.");
    return;
  }
  await switchTheme(id);
}

/**
 * Playlist start: resolve the theme for playing it (contract resolveTheme, context "playlist": the
 * playlist's theme; with none, a paid athlete's personal theme, else the default). In the flat menu
 * a different theme switches before the song; in VR the run keeps the running theme (the
 * fade-to-black theme swap in VR comes later). A paid athlete's "Play in this playlist's theme"
 * toggle (the pill on the preview, remembered per playlist) turns the playlist's theme off.
 * @param {CatalogPlaylist & {themeId?: string | null}} playlist @param {boolean} xr
 */
async function applyPlaylistTheme(playlist, xr) {
  const resolved = resolveTheme({ context: "playlist", playlistThemeId: playlist.themeId ?? null, athleteTier: state.athleteTier, athleteThemeId: readAthleteThemeId(pickerStorage()), playInPlaylistTheme: readPlaylistThemeToggle(pickerStorage(), playlist.id), catalog: themeCatalog, defaultThemeId: DEFAULT_THEME_ID });
  state.theme = resolved;
  if (resolved.themeId === registry.current().id || !registry.get(resolved.themeId)) return;
  if (xr || menu?.xr?.active) return;   // VR: no switch until the fade-to-black swap exists
  await switcher.show(resolved.themeId);
}

/** Home and menus: a paid athlete's personal theme, else the default (flat menu only, not in VR or a run). */
async function applyHomeTheme() {
  const resolved = resolveTheme({ context: "home", athleteTier: state.athleteTier, athleteThemeId: readAthleteThemeId(pickerStorage()), catalog: themeCatalog, defaultThemeId: DEFAULT_THEME_ID });
  state.homeTheme = resolved;
  if (state.mode !== "menu" || menu?.xr?.active || resolved.themeId === registry.current().id || !registry.get(resolved.themeId)) return;
  await switcher.show(resolved.themeId);
}

/**
 * The athlete changed (sign-in finished, token override, sign-out): tier, Settings, the paid
 * playlists, and the home theme (a paid athlete's personal theme; back to the default on sign-out).
 */
async function applyAthlete() {
  state.athleteTier = auth.tier;
  workoutRecording.accountChanged();
  vertical.progress = undefined; vertical.progressMine = null;
  syncDifficulty();
  if (round5Host?.active && ["home", "preview", "options", "settings", "account"].includes(vertical.route)) {
    if (vertical.route === "account") void showAccountPlace();
    else showRound5(vertical.route);
  }
  // Only the signed-in account's explicit API flag enables the read-only developer panel.
  game.setDevMode(auth.athlete?.devMode === true);
  await applyCaptureAccount();
  [state.premium, state.inbox] = await Promise.all([
    isPremium(state.athleteTier) ? fetchPremiumPlaylists((path) => auth.api.request(path)) : { archive: [], forYou: [] },
    state.athleteTier !== null ? inbox.load() : null
  ]);
  if (menu && !menu.destroyed) {
    await menu.setPlace("settings", settingsPlace());
    await menu.setPlace("library", libraryPlace());
    for (const [id, spec] of premiumPlaces()) await menu.setPlace(id, spec);
    if (state.athleteTier !== null) await menu.setPlace("privacy", privacyPlace());
  }
  await myMusic.refresh();
  await applyHomeTheme();
  await refreshOwnBirthday().catch(() => {});
  friendsCtl ??= createFriendsController({ api: auth.api });
  void friendsCtl.refresh().then(() => { overlays?.reset(); syncFriendsOverlays(); refreshRound5(); });
  if (!auth.athlete && sms.open) { closeSms(); kitHost?.close(); }
  if (!auth.athlete && (setup.ageOpen || setup.handleOpen || setup.rightsOpen)) { setup.ageOpen = false; setup.handleOpen = false; setup.rightsOpen = false; setup.editing = false; resetBirthdayDraft(); kitHost?.close(); showRound5("home"); }
  if (auth.athlete && menu && !menu.destroyed && !setup.ageSaving) {
    if (auth.athlete.ageRequired) await showAgePlace();
    else {
      const profile = await auth.api.friends.me();
      if (!profile?.handle) await showHandlePlace();
      else await checkRightsSetup();
    }
  }
  return state.athleteTier;
}

// ---------------------------------------------------------------------------
// Friends tab (glass kit over the hidden menu; friends-screens.js, controller friends.js)
// ---------------------------------------------------------------------------

/** @type {ReturnType<typeof createFriendsController> | undefined} */ var friendsCtl;   // var: applyAthlete (hoisted) may run first
friendsCtl ??= createFriendsController({ api: auth.api });
const friendsNav = {
  onBack: () => { kitHost?.close({ id: "privacy" }); overlays?.reset(); },
  onInvite: async () => { await friendsCtl.invite(); kitHost?.show((a) => inviteScreen(a, friendsCtl.state.invite, friendsCtl.state.me?.code ?? "", () => showFriendsTab())); },
  onReport: (/** @type {string} */ id, /** @type {string} */ who) => kitHost?.show((a) => reportScreen(a, who, async (reason) => { await friendsCtl.report(id, reason); showFriendsTab(); }, () => showFriendsTab())),
};
function showFriendsTab() { leaveRound5(); kitHost?.show((a) => friendsTab(a, friendsCtl, friendsNav)); }
/** Home card and Your progress block: start once the menu is up (signed in only). */
function syncFriendsOverlays() {
  if (!menu || menu.destroyed) return;
  if (!auth.athlete || auth.athlete.ageRequired) { if (overlays) { overlays.reset(); void overlays.sync(); } }
  kitHost ??= createKitHost({ menu, pc });
  overlays ??= createFriendsOverlays({ kit: kitHost.ensureKit(), ctl: (friendsCtl ??= createFriendsController({ api: auth.api })), menu, content: () => content, isMenu: () => state.mode === "menu" && !round5Host?.active && !kitHost?.open && Boolean(auth.athlete && !auth.athlete.ageRequired), onOpen: () => void openFriends(), birthdayGreeting: () => isLocalBirthday(state.birthday) ? "Happy Birthday!" : "" });
  void overlays.sync();
}
/** Settings opens choices; Home opens the normal tab unless Friends is off.
 * @param {string} [section]
 */
async function openFriends(section = "code") {
  myMusic.close();
  kitHost ??= createKitHost({ menu, pc });
  await friendsCtl.refresh();
  friendsCtl.section(friendsCtl.state.me?.enabled ? section : "privacy");
  showFriendsTab();
}

// ---------------------------------------------------------------------------
// Account setup: birthday → handle → rights, with birthday re-entry from Account settings.
// ---------------------------------------------------------------------------

const setup = { month: 1, day: /** @type {number | null} */ (null), year: new Date().getUTCFullYear() - 25, confirming: false, ageOpen: false, handleOpen: false, editing: false, ageSaving: false, ageError: "", rightsOpen: false, rightsChecked: false, rightsSaving: false, rightsError: "", rightsAcceptedAt: null };

async function showAccountPlace() {
  const athlete = auth.athlete;
  showRound5("account", { signedIn: Boolean(athlete), saving: Boolean(athlete) });
  if (!athlete) return;
  const profile = await auth.api.friends.me().catch(() => null);
  if (auth.athlete !== athlete || vertical.route !== "account" || !round5Host?.active) return;
  const adult = profile?.ageBand === "adult";
  vertical.account = { signedIn: true, handle: profile?.handle, tierLabel: tierLabel(state.athleteTier), friendCode: profile?.code,
    rows: [{ id: "birthday", label: "Edit birthday", sub: "Age band and optional month/day" },
      ...(adult ? [{ id: "sms", label: "SMS text alerts", sub: "Optional friend alerts" }] : []),
      { id: "sign-out", label: "Sign out", sub: "Play as a guest" }] };
  round5Host.update(vertical.account);
}
/** SMS state is exposed for read-only E2E observations, never for code verification. */
const sms = { open: false, step: "consent", phone: "", code: "", checked: false, saving: false, error: "", consentText: "", tz: "", sent: false, available: false, maskedPhone: "" };
function browserTimeZone() {
  try { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (!tz) return ""; new Intl.DateTimeFormat("en", { timeZone: tz }); return tz; } catch { return ""; }
}
async function openSms() {
  if (!auth.athlete || auth.athlete.ageRequired) return;
  leaveRound5();
  Object.assign(sms, { open: true, step: "consent", phone: "", code: "", checked: false, saving: true, error: "", consentText: "", tz: browserTimeZone(), sent: false, available: false, maskedPhone: "" });
  showSms();
  try {
    const prefs = await auth.api.notify.get();
    if (!sms.open || !auth.athlete) return;
    sms.consentText = typeof prefs.consentText === "string" ? prefs.consentText : "";
    sms.available = prefs.sms?.available === true;
    // The API omits available for an already subscribed adult.
    if (prefs.sms?.on === true && sms.consentText) { sms.step = "enabled"; sms.maskedPhone = prefs.sms.phone ?? ""; }
  } catch { sms.error = "Could not load text alert settings. Cancel and try again."; }
  finally { sms.saving = false; if (sms.open) showSms(); }
}
function showSms() {
  overlays?.reset(); kitHost ??= createKitHost({ menu, pc });
  kitHost.show((a) => smsScreen(a, sms, {
    terms: () => { window.open("https://www.aerobeat-workouts.com/legal/terms/", "_blank", "noopener,noreferrer"); },
    privacy: () => { window.open("https://www.aerobeat-workouts.com/legal/privacy/", "_blank", "noopener,noreferrer"); },
    key: smsKey, toggle: () => { if (!sms.saving) { sms.checked = !sms.checked; showSms(); } },
    submit: () => { void submitSms(); }, change: () => { if (!sms.saving) { sms.step = "consent"; sms.code = ""; sms.checked = false; sms.error = ""; showSms(); } },
    cancel: () => { if (!sms.saving) { closeSms(); void showAccountPlace(); } }, stop: () => { void stopSms(); },
  }));
}
function closeSms() { sms.open = false; sms.phone = ""; sms.code = ""; sms.checked = false; }
/** @param {string} key */
function smsKey(key) {
  if (!sms.open || !kitHost?.open || sms.saving || sms.step === "enabled") return;
  const field = sms.step === "code" ? "code" : "phone";
  if (key === "Backspace") sms[field] = sms[field].slice(0, -1);
  else if (key === "Clear" || key === "Delete") sms[field] = "";
  else if (/^\d$/.test(key) && sms[field].length < (field === "code" ? 6 : 11)) sms[field] += key;
  else return;
  sms.error = ""; showSms();
}
window.addEventListener("keydown", (event) => {
  if (!sms.open || !kitHost?.open || event.ctrlKey || event.metaKey || event.altKey) return;
  if (/^\d$/.test(event.key) || ["Backspace", "Delete"].includes(event.key)) { event.preventDefault(); smsKey(event.key); }
  else if (event.key === "Enter") { event.preventDefault(); void submitSms(); }
  else if (event.key === "Escape" && !sms.saving) { event.preventDefault(); closeSms(); void showAccountPlace(); }
});
async function submitSms() {
  if (!sms.open || sms.saving || !auth.athlete) return;
  const code = sms.step === "code";
  if (code ? !/^\d{6}$/.test(sms.code) : !canStartSms(sms)) return;
  sms.saving = true; sms.error = ""; showSms();
  try {
    if (code) {
      const result = await auth.api.notify.smsConfirm(sms.code);
      if (result.on !== true) throw new Error("not confirmed");
      sms.step = "enabled"; sms.code = ""; sms.phone = "";
    } else {
      const result = await auth.api.notify.smsStart(sms.phone, sms.checked);
      sms.sent = result.sent === true; sms.step = "code"; sms.code = "";
    }
  } catch (error) {
    // API messages are short actionable errors; never log a phone or configuration.
    sms.error = `Could not ${code ? "confirm" : "start"}: ${message(error)}`;
  } finally { sms.saving = false; if (sms.open) showSms(); }
}
async function stopSms() {
  if (!sms.open || sms.saving) return;
  sms.saving = true; sms.error = ""; showSms();
  try { await auth.api.notify.smsStop(); await openSms(); }
  catch { sms.error = "Could not turn off texts. Please retry."; }
  finally { sms.saving = false; if (sms.open) showSms(); }
}
/** Load only the authenticated athlete's own month/day; never from Friends views. */
async function refreshOwnBirthday() {
  const id = auth.athlete?.athleteId;
  state.birthday = null;
  if (!id) return;
  const { body } = await auth.api.request("/v1/me");
  if (auth.athlete?.athleteId === id) state.birthday = ownBirthday(body);
}
function resetBirthdayDraft() {
  setup.month = 1; setup.day = null; setup.year = new Date().getUTCFullYear() - 25;
}
async function editBirthday() {
  const id = auth.athlete?.athleteId;
  try { await refreshOwnBirthday(); }
  catch { say("Could not load your birthday. Please retry."); return; }
  if (!id || auth.athlete?.athleteId !== id) return;
  setup.editing = true; setup.confirming = false; setup.ageError = "";
  resetBirthdayDraft();
  if (state.birthday) { setup.month = state.birthday.month; setup.day = state.birthday.day; }
  await showAgePlace();
}
async function cancelSetup() {
  if (setup.ageSaving || setup.rightsSaving) return;
  const editing = setup.editing;
  setup.ageOpen = false; setup.handleOpen = false; setup.rightsOpen = false; setup.confirming = false; setup.editing = false;
  resetBirthdayDraft();
  overlays?.reset();
  if (editing) { await showAccountPlace(); return; }
  await auth.signOut();
  await applyAthlete(); kitHost?.close(); showRound5("home");
}

/** @param {boolean} [goHome] */
async function checkRightsSetup(goHome = false) {
  try {
    const { body: music, status } = await auth.api.request("/v1/music");
    if (status !== 200 || !music) throw new Error("Music account unavailable");
    if (!auth.athlete) return;
    setup.rightsAcceptedAt = music.rightsAcceptedAt ?? null;
    if (!setup.rightsAcceptedAt) {
      setup.rightsChecked = false; setup.rightsError = "";
      showRightsSetup();
    } else if (goHome) { setup.handleOpen = false; kitHost?.close(); showRound5("home"); }
  } catch (error) { say(`Could not check music rights. Please sign in again to retry (${message(error)}).`, 10000); }
}
function showRightsSetup() {
  myMusic.close();
  setup.ageOpen = false; setup.handleOpen = false; setup.rightsOpen = true;
  overlays?.reset();
  showRound5("rights", { checked: setup.rightsChecked, saving: setup.rightsSaving, error: setup.rightsError }, {
    toggle: () => { if (setup.rightsSaving) return; setup.rightsChecked = !setup.rightsChecked; showRightsSetup(); },
    save: () => { void saveRightsSetup(); }, cancel: () => { void cancelSetup(); },
  });
}
async function saveRightsSetup() {
  if (!setup.rightsChecked || setup.rightsSaving) return;
  setup.rightsSaving = true; setup.rightsError = ""; showRightsSetup();
  try {
    const { body: result } = await auth.api.request("/v1/me/rights", { method: "PUT", body: { accepted: true } });
    if (!result.rightsAcceptedAt) throw new Error("Missing saved confirmation");
    setup.rightsAcceptedAt = result.rightsAcceptedAt;
    // close() already restores Home; a concurrent second goTo can sink the new targets.
    setup.rightsOpen = false; kitHost?.close(); overlays?.reset(); showRound5("home");
  } catch (error) { setup.rightsError = `Could not save. Please retry (${message(error)}).`; }
  finally { setup.rightsSaving = false; if (setup.rightsOpen) showRightsSetup(); }
}
async function showAgePlace() {
  setup.ageOpen = true; setup.handleOpen = false; setup.rightsOpen = false;
  overlays?.reset();
  const dateError = birthdayDateError(setup);
  showRound5("birthday", { ...setup, invalidDate: Boolean(dateError), saving: setup.ageSaving, error: setup.ageError || dateError }, { action: (id) => { void ageAction(id); }, cancel: () => { void cancelSetup(); } });
}
/** @param {string} action */
async function ageAction(action) {
  if (setup.ageSaving) return;
  setup.ageError = "";
  if (action === "month") setup.month = setup.month % 12 + 1;
  if (action === "year-down") setup.year -= 1;
  if (action === "year-down-10") setup.year -= 10;
  if (action === "month-down") setup.month = (setup.month + 10) % 12 + 1;
  if (action === "year-up") setup.year += 1;
  if (action === "year-up-10") setup.year += 10;
  setup.year = ageView(setup).year;
  if (action === "day-down" || action === "day-up") setup.day = stepBirthdayDay(setup.day, action === "day-down" ? -1 : 1, setup.year, setup.month);
  if ((action === "continue" || action === "confirm") && birthdayDateError(setup)) { await showAgePlace(); return; }
  if (action === "continue") setup.confirming = true;
  if (action === "edit") setup.confirming = false;
  if (action !== "confirm") { await showAgePlace(); return; }
  setup.ageSaving = true; await showAgePlace();
  try {
    // The pinned legacy setAge helper accepts only month/year. Use its existing
    // authenticated request path for the additive day contract, then refresh as it does.
    const { body: r, status } = await auth.api.request("/v1/me/age", { method: "PUT", body: birthdayPayload(setup) });
    if (status !== 200 || !["adult", "teen", "under13"].includes(r?.band)) throw new Error("Missing saved age confirmation");
    if (r.band === "under13") { setup.confirming = false; setup.ageOpen = false; setup.editing = false; resetBirthdayDraft(); await auth.signOut().catch(() => {}); await applyAthlete(); kitHost?.close(); say("AeroBeat accounts are for 13 and over. You can keep playing as a guest.", 10000); return; }
    await auth.api.refresh();
    await refreshOwnBirthday();
    setup.confirming = false; setup.ageOpen = false;
    resetBirthdayDraft();
    overlays?.reset();
    if (setup.editing) { setup.editing = false; say("Birthday updated. Birth year is not saved."); await showAccountPlace(); }
    else await showHandlePlace();
  } catch (error) { setup.ageError = `Could not save your age (${message(error)}).`; }
  finally { setup.ageSaving = false; if (setup.ageOpen) await showAgePlace(); }
}
async function showHandlePlace() {
  const names = handleSuggestions();
  setup.ageOpen = false; setup.handleOpen = true;
  overlays?.reset();
  showRound5("handle", { names }, { pick: (handle) => { void chooseHandle(handle); }, more: () => { void showHandlePlace(); }, cancel: () => { void cancelSetup(); } });
}
/** @param {string} handle */
async function chooseHandle(handle) {
  try { const me = await auth.api.friends.update({ handle }); say(`You're ${me.handle}`, 4000); await checkRightsSetup(true); }
  catch (error) { say(`That handle isn't available (${message(error)}).`); await showHandlePlace(); }
}

/**
 * Capture Data account: signed in → game.setCaptureAccount({apiBase, getAccessToken}) (the game
 * reads /v1/me capture and resends queued uploads), plus the athlete's prefs for the Privacy
 * place; signed out → setCaptureAccount(null). Failures only lose capture uploads, never sign-in.
 */
async function applyCaptureAccount() {
  if (state.athleteTier === null) {
    state.prefs = {};
    await Promise.resolve(game.setCaptureAccount?.(null)).catch(() => {});
    try { game.setAthleteApi?.(null); } catch { /* older game */ }
    return;
  }
  // The game posts song_play itself (athlete score, community totals) once it has the signed-in client.
  try { game.setAthleteApi?.(auth.api, { region: browserRegion }); } catch (error) { console.warn("aerobeat athlete api:", message(error)); }
  await Promise.resolve(game.setCaptureAccount?.({ apiBase: "https://api.aerobeat-workouts.com", getAccessToken: () => auth.getToken() })).catch((error) => console.warn("aerobeat capture account:", message(error)));
  try { const me = await auth.api.request("/v1/me"); const prefs = me.body?.prefs; state.prefs = prefs && typeof prefs === "object" ? { regionOptOut: prefs.regionOptOut === true } : {}; } catch { state.prefs = {}; }
}

/** "Share my play data": flips Capture Data opt-out through the game (local + PUT /v1/me/prefs). */
async function toggleCapture() {
  const share = !game.captureSettings?.optedOut;
  try { await game.captureSettings.setOptedOut(share); say(share ? "Play data sharing is off." : "Play data sharing is on.", 3000); }
  catch (error) { say(`Could not change play data sharing (${message(error)}).`, 6000); }
  if (menu && !menu.destroyed) await menu.setPlace("privacy", privacyPlace());
}

/** "Show my country in community totals": PUT /v1/me/prefs {regionOptOut}. */
async function toggleRegion() {
  const optOut = !state.prefs.regionOptOut;
  try {
    await auth.api.request("/v1/me/prefs", { method: "PUT", body: { regionOptOut: optOut } });
    state.prefs = { ...state.prefs, regionOptOut: optOut };
    say(optOut ? "Your country is hidden from community totals." : "Your country counts in community totals.", 3000);
  } catch (error) { say(`Could not change the country setting (${message(error)}).`, 6000); }
  if (menu && !menu.destroyed) await menu.setPlace("privacy", privacyPlace());
}

/**
 * E2E only: an ID token for every API call (memory only, never persisted or logged); the athlete
 * (tier) reloads from /v1/me. Resolves to the tier once the page has applied it.
 * @param {unknown} token
 */
async function applyApiToken(token) {
  await auth.setOverrideToken(token);
  return applyAthlete();
}

// ---------------------------------------------------------------------------
// VR sign-in: device code (device-sign-in.js)
// ---------------------------------------------------------------------------

/** The running device sign-in: its cancel flag, the code shown and the last poll answer (E2E). */
const deviceFlow = { signal: /** @type {{cancelled: boolean} | null} */ (null), start: /** @type {null | import("./device-sign-in.js").DeviceStart} */ (null), polls: /** @type {string[]} */ ([]), result: /** @type {string | null} */ (null) };

/**
 * Settings → Sign in in VR: show the user code and a QR code of the approval link (drawn locally)
 * on a "sign-in" place, and poll until the athlete approves on /link/. Then the athlete reloads
 * (tier, Settings, home theme) and Settings shows again.
 */
async function startDeviceSignIn() {
  cancelDeviceSignIn();
  const signal = { cancelled: false };
  Object.assign(deviceFlow, { signal, start: null, polls: [], result: null });
  kitHost?.close();
  vertical.device = { status: "starting", busy: true };
  showRound5("sign-in", vertical.device);
  let expiresAt = null;
  const result = await runDeviceSignIn({
    session: auth.device, signal,
    onStart: (start) => {
      if (signal.cancelled || deviceFlow.signal !== signal) return;
      deviceFlow.start = start;
      expiresAt = Date.now() + start.expiresIn * 1000;
      // Copy display fields explicitly. The controller alone retains deviceCode/session data.
      vertical.device = { userCode: start.userCode, verificationUri: start.verificationUri,
        verificationUriComplete: start.verificationUriComplete, status: "waiting", busy: false, remainingSeconds: start.expiresIn };
      if (round5Host?.route === "sign-in") round5Host.update(vertical.device);
    },
    onPoll: (code) => {
      if (signal.cancelled || deviceFlow.signal !== signal) return;
      deviceFlow.polls.push(code);
      vertical.device = { ...vertical.device, pollStatus: code, remainingSeconds: expiresAt === null ? null : Math.max(0, (expiresAt - Date.now()) / 1000) };
      if (round5Host?.route === "sign-in") round5Host.update(vertical.device);
    }
  }).catch(() => /** @type {const} */ ("error"));
  if (signal.cancelled || deviceFlow.signal !== signal) return;
  deviceFlow.result = result;
  if (result === "approved") {
    vertical.device = { status: "approved", busy: true };
    if (round5Host?.route === "sign-in") round5Host.update(vertical.device);
    try { await auth.deviceSignedIn(); await applyAthlete(); }
    catch {
      if (signal.cancelled || deviceFlow.signal !== signal) return;
      deviceFlow.signal = null;
      vertical.device = { status: "error", busy: false, error: "Could not finish sign-in. Try again." };
      if (round5Host?.route === "sign-in") round5Host.update(vertical.device);
      return;
    }
    if (signal.cancelled || deviceFlow.signal !== signal) return;
    deviceFlow.signal = null;
    say(`Signed in · ${tierLabel(state.athleteTier)}`);
    if (round5Host?.route === "sign-in") showRound5("settings");
    return;
  }
  deviceFlow.signal = null;
  vertical.device = { ...vertical.device, status: result === "expired" ? "expired" : result === "cancelled" ? "cancelled" : "error", busy: false };
  if (round5Host?.route === "sign-in") round5Host.update(vertical.device);
}

function cancelDeviceSignIn() {
  if (deviceFlow.signal) deviceFlow.signal.cancelled = true;
  deviceFlow.signal = null;
}

/**
 * "Open in browser": end the VR session, then open the hosted sign-in in a new tab. The flat page
 * keeps running; signing in there stores the Cognito session, which this page picks up on reload.
 */
async function openBrowserSignIn() {
  cancelDeviceSignIn();
  if (round5Host?.route === "sign-in") showRound5("settings");
  const url = new URL(location.href);
  url.search = ""; url.searchParams.set("signin", "1");
  if (menu.xr?.active) await menu.xr.exit().catch(() => {});
  await new Promise((resolve) => setTimeout(resolve, 0));
  window.open(url.href, "_blank", "noopener");
  say("Sign in in the new tab, then come back.", 8000);
}

// A page opened by "Open in browser" (?signin=1): go straight to the hosted sign-in page.
if (new URLSearchParams(location.search).get("signin") === "1" && !auth.signedIn) {
  history.replaceState(null, "", location.pathname);
  say("Opening sign-in…", 0);
  void auth.signIn().catch((error) => say(`Sign-in failed: ${message(error)}`));
}

// ---------------------------------------------------------------------------
// "Play in this playlist's theme" (paid): a pill on the playlist preview
// ---------------------------------------------------------------------------

/**
 * A host-owned target (menu.addTarget) drawn as a pill above the preview's hero, shown only on a
 * playlist preview for paid athletes. Selecting it flips the playlist's toggle (remembered per
 * playlist in localStorage). Also: going home after a run shows the home theme again (a paid
 * athlete's personal theme), since a run may have switched to the playlist's theme.
 * @param {Record<string, any>} m
 */
function mountPlaylistThemeToggle(m) {
  const { pc, ctx } = { pc: m.context.pc, ctx: m.context };
  /** @param {boolean} on */
  const draw = (on) => {
    const c = document.createElement("canvas"); c.width = 760; c.height = 128;
    const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
    g.beginPath(); g.roundRect(4, 4, 752, 120, 60);
    g.fillStyle = "rgba(255,255,255,0.92)"; g.fill(); g.lineWidth = 6; g.strokeStyle = "#0B4566"; g.stroke();
    g.fillStyle = on ? "#1F8A4C" : "#8A99A6"; g.beginPath(); g.roundRect(28, 34, 104, 60, 30); g.fill();
    g.fillStyle = "#FFFFFF"; g.beginPath(); g.arc(on ? 102 : 58, 64, 24, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#0B4566"; g.font = "700 44px system-ui, sans-serif"; g.textBaseline = "middle";
    g.fillText("Play in this playlist's theme", 156, 66);
    return ctx.texture(c, { mips: false });
  };
  const textures = { on: draw(true), off: draw(false) };
  const material = new pc.StandardMaterial();
  material.useLighting = false; material.useSkybox = false; material.useFog = false; material.useTonemap = false;
  material.emissive = new pc.Color(1, 1, 1); material.diffuse = new pc.Color(0, 0, 0);
  material.emissiveMap = textures.on; material.opacityMap = textures.on; material.opacityMapChannel = "a";
  material.blendType = pc.BLEND_NORMAL; material.depthWrite = false; material.cull = pc.CULLFACE_NONE; material.update();
  const pill = ctx.entity("playlist-theme-toggle");
  ctx.addRender(ctx.entity("playlist-theme-toggle-visual", pill), ctx.quad, material, 190);
  const depth = 2.2, px = ctx.pxAt(depth), w = 420, h = 70;
  // Negative Y scale: the runtime quad maps the canvas's top row to v=0 (upside down otherwise); cull is off.
  pill.setPosition(ctx.worldAt(800, 105, depth)); pill.setRotation(ctx.cameraRotation); pill.setLocalScale(w * px, -h * px, 1);
  pill.enabled = false;
  let shown = /** @type {boolean | null} */ (null);
  const target = m.addTarget("playlist-theme-toggle", pill, {
    onSelect: () => {
      const playlist = previewPlaylist(); if (!playlist) return;
      const on = readPlaylistThemeToggle(pickerStorage(), playlist.id) !== false;
      if (savePlaylistThemeToggle(pickerStorage(), { tier: state.athleteTier, playlistId: playlist.id, on: !on })) say(`Play in this playlist's theme: ${on ? "off" : "on"}`, 3000);
      shown = null;
    }
  });
  let lastScreen = "";
  m.app.on("update", () => {
    if (m.destroyed) return;
    const playlist = previewPlaylist();
    const visible = Boolean(!round5Host?.active && playlist && isPremium(state.athleteTier) && !m.hidden && state.mode === "menu");
    pill.enabled = visible;
    if (visible && playlist) {
      const on = readPlaylistThemeToggle(pickerStorage(), playlist.id) !== false;
      if (shown !== on) { material.emissiveMap = on ? textures.on : textures.off; material.opacityMap = material.emissiveMap; material.update(); shown = on; }
      const k = target.hover ? 1.06 : 1;
      pill.setLocalScale(w * px * k, -h * px * k, 1);
    }
    const id = m.screen?.id ?? "";
    if (id !== lastScreen) { lastScreen = id; if (id === "home" && state.mode === "menu") void applyHomeTheme(); syncFriendsOverlays(); }
    else if (overlays && (state.mode !== "menu" || m.hidden) && overlays.parts.length && !kitHost?.open) void overlays.sync();
  });
}

// ---------------------------------------------------------------------------
// DMCA (dmca-ui.js): removed playlist / song cards, the swapped-daily line, the inbox
// ---------------------------------------------------------------------------

/**
 * The card over the hero on the DMCA places (state.cards) and the swapped-daily line under the
 * hero at home: host-drawn quads in the menu's world, flat and VR alike.
 * @param {Record<string, any>} m
 */
function mountDmca(m) {
  const card = mountMenuQuad(m, "dmca-card", (menu, hero) => (state.cards[menu.screen?.id] ? { x: hero.x, y: hero.y, w: 470, h: 330 } : null));
  let shownFor = /** @type {unknown} */ (null);
  m.app.on("update", () => {
    const spec = state.cards[m.screen?.id] ?? null;
    if (spec !== shownFor) { shownFor = spec; card.set(spec ? cardCanvas(spec, 470, 330) : null); }
  });
  const captionHeight = captionCanvas(DAILY_SWAPPED_TEXT).h;
  dailyCaption = mountMenuQuad(m, "dmca-daily-swapped", (menu, hero) => (!round5Host?.active && menu.screen?.id === "home" && Number.isFinite(hero.bottom) ? { x: hero.x, y: hero.bottom + 50, w: 520, h: captionHeight } : null));
  const swapped = /** @type {{swapped?: boolean}} */ (content.playlistOfTheDay).swapped;
  dailyCaption.set(swapped ? captionCanvas(DAILY_SWAPPED_TEXT).canvas : null);
}

/** A removed playlist (archive, For You, a link): its grey card and "Play a similar playlist". @param {CatalogPlaylist & {removed?: any}} playlist */
async function openRemovedPlaylist(playlist) {
  leaveRound5();
  state.cards.removed = removedPlaylistCard(playlist);
  const place = removedPlaylistPlace(playlist);
  await menu.setPlace("removed", { ...place, items: place.items.map(withIconArt) });
  await menu.goTo({ id: "removed" });
}

/** "Play a similar playlist": GET /v1/playlists/<replacement id>, then play it. @param {string} id @param {boolean} xr */
async function playSimilar(id, xr) {
  say("Loading a similar playlist…", 0);
  try {
    const r = await auth.api.request(`/v1/playlists/${encodeURIComponent(id)}`);
    const playlist = r.status === 200 && r.body ? toMenuPlaylist(r.body) : null;
    if (!playlist || playlist.removed || !playlist.maps.length) { say("That playlist is not available right now."); return; }
    say("");
    selectPlaylist(playlist);
  } catch (error) { say(`Could not load the playlist (${message(error)}).`); }
}

/** A removed library song: its card and "Learn more". @param {Record<string, any>} song */
async function openRemovedSong(song) {
  state.cards["removed-song"] = removedSongCard(song);
  await menu.setPlace("removed-song", removedSongPlace(song));
  await menu.goTo({ id: "removed-song" });
}

async function openInbox() {
  if (!state.inbox) return;
  await menu.setPlace("inbox", inboxPlace(state.inbox));
  await menu.goTo({ id: "inbox" });
}

/** Page turns only redraw the current message; they never reload or mark it read. @param {number} page */
async function showMessagePage(page) {
  const m = state.inbox?.items.find((x) => x.id === state.messageId); if (!m) return;
  const card = messagePageCard(m, page);
  state.cards.message = card;
  await menu.setPlace("message", messagePlace(m, card));
}

/** Opens one message (its body on the card) and marks it read. @param {string} id */
async function openMessage(id) {
  const m = state.inbox?.items.find((x) => x.id === id); if (!m || !state.inbox) return;
  state.messageId = id;
  await showMessagePage(0);
  await menu.goTo({ id: "message" });
  if (m.read) return;
  markReadLocally(state.inbox, id);
  void inbox.markRead(id);
  await menu.setPlace("inbox", inboxPlace(state.inbox));
  refreshLibraryPlace();
}

/** "Learn more" / a message link: a new tab when flat; in VR a note (no browser tab in the headset). @param {string} href @param {boolean} xr */
function openLink(href, xr) {
  const url = new URL(href, SITE).href;
  if (xr || menu?.xr?.active) { say(`Open ${url.replace(/^https:\/\/(www\.)?/u, "")} in a browser.`, 8000); return; }
  window.open(url, "_blank", "noopener");
}

// ---------------------------------------------------------------------------
// Camera
// ---------------------------------------------------------------------------

function mediapipeAssets() {
  const at = (/** @type {string} */ f) => new URL(`assets/mediapipe/${f}`, document.baseURI).href;
  return { modelUrl: at("pose_landmarker_lite.task"), wasmRootUrl: at("wasm"), tasksVisionScriptUrl: at("vision_bundle.js") };
}

function stopMenuCamera() {
  const button = /** @type {HTMLButtonElement | null} */ (document.querySelector(".aerobeat-camera-button"));
  if (button && button.textContent === "Stop camera") button.click();
}

// ---------------------------------------------------------------------------

/** @param {unknown} error */
function message(error) { return error instanceof Error ? error.message : String(error); }

/** Content the menu boots with while BeatSaver loads: names only, no covers. */
function placeholderContent() {
  const p = (/** @type {string} */ name) => ({ id: name, name, owner: "", source: "loading", cover: null, maps: [{ id: "", name: "Loading…", songName: "Loading…", artist: "", mapper: "", cover: null }] });
  return { playlistOfTheDay: p("Loading playlists…"), recommended: [p("Loading…"), p("Loading…"), p("Loading…")] };
}

// Hooks for scripts/e2e-integration.mjs. `build`: the commit of this branch and of every linked
// package the bundle was built from (vite.integration.config.js), so a run on a deployed copy
// records what it tested.
Object.assign(window, { __integration: { get auth() { return auth; }, get sms() { return Object.freeze({ ...sms }); }, setup, friends: friendsCtl, get kitHost() { return kitHost; }, openFriends, get menu() { return menu; }, get camera() { return camera; }, get workoutRecording() { return workoutRecording.view(); }, get content() { return content; }, game, state, registry, contentReady, /** Test hook: a run over `maps` (e.g. a short two-song Test run for the advance E2E). */ startRun: (/** @type {"play" | "visual_test"} */ purpose, /** @type {CatalogPlaylist} */ playlist, /** @type {CatalogMap[]} */ maps, xr = false) => startRun(purpose, playlist, maps[0], Boolean(xr), maps), contentShown, build,
  /** Read-only real native-part observations; QA selects through menu.hands, not a routing shortcut. */
  round5: { get route() { return round5Host?.active ? round5Host.route : null; }, get kit() { return round5Host?.kit; }, get difficulty() { return vertical.difficulty; }, get playlistId() { return vertical.playlist?.id ?? null; } },
  /** E2E-only override: an AeroBeat ID token for API calls (memory only, never persisted or logged). Resolves to the athlete tier once the page applied it. */
  setApiToken: (/** @type {unknown} */ token) => applyApiToken(token), apiContent, themeCatalog, auth, authReady, deviceFlow,
  /** The Settings, Library and Privacy places as the host draws them now. */ settingsPlace, libraryPlace, privacyPlace, myMusic,
  /** DMCA probe hooks: the card per place, the inbox, whether the swapped-daily line shows. */ dmca: { get cards() { return state.cards; }, get inbox() { return state.inbox; }, get dailyLine() { return Boolean(dailyCaption?.visible); } } } });
