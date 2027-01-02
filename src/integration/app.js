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
// theme picker and available playlists (archive, For You) on the Library place. DMCA (dmca-ui.js): a
// removed playlist shows a grey card with "Play a similar playlist"; a swapped daily gets a line
// under the hero; a signed-in athlete's inbox is a Library row. Inputs: mouse and touch (runtime), webcam
// wrists (menu/webcam, the production CV pipeline), VR (Enter VR; Play continues in the same
// session through game.playInHostedVr).
import frutigerAqua from "@aerobeat/theme-frutiger-aqua";
import frutigerAero from "@aerobeat/theme-frutiger-aero";
import winterHolidays from "@aerobeat/theme-winter-holidays";
import newYears from "@aerobeat/theme-new-years";
import { createOfflineOpening } from './offline-open.js';
import { createMenu, createThemeRegistry, createThemeSwitcher } from "../menu/index.js";
import { bindNativeWebcamWrists } from "../menu/native-webcam.js";
import { createCameraMenuControls, CAMERA_MENU_CONTROLS_SETTING } from "./camera-menu-controls.js";
import { beatsaverDetails, createApiContent, fetchPremiumPlaylists, isApiPlaylist, priorDailies, toMenuPlaylist } from "./api-content.js";
import { createNextSongPreparation, NEXT_SONG_LOOKAHEAD_DELAY_MS, songPreparationWait } from "./next-song.js";
import { createSongPreparation, preparationFailureDetails } from "./song-preparation.js";
import { createRunRecipe, selectedApiRecipe, applyRunAuthoredSelection } from "./run-recipe.js";
import { effectiveAthleteDifficulty, initialPreparedDifficulty, xrInput } from "../athlete-adaptive.js";
import { DAILY_SWAPPED_TEXT, captionCanvas, cardCanvas, createInbox, inboxItem, inboxPlace, isRemovedSong, markReadLocally, messagePageCard, messagePlace, mountMenuQuad, REMOVED_PLAYLIST_TEXT, PLAY_SIMILAR_TEXT, removedPlaylistItem, removedSongCard, removedSongItem, removedSongPlace, withIconArt } from "./dmca-ui.js";
import { createAuth } from "./auth.js";
import { createMyMusic, readView, songsPlaylist, toMusicPlaylist } from "./my-music.js";
import { deviceRecent, recentKey, rememberRecent } from "./device-recent.js";
import { createBookmarkSync } from "./bookmark-sync.js";
import { DAILY_RETRY_MS, DAILY_WAIT_MS, GUEST, LAST_ACCOUNT_KEY, offlineCover, offlineCoverUrls, offlineKey, offlineWorkouts, playableOffline, rememberOffline, saveOfflineCover, songStored } from "./offline-workouts.js";
import { createMusicKit } from "./my-music-kit.js";
import { HELP_COPYRIGHT_PATH } from "./dmca-ui.js";
import { browserRegion } from "@aerobeat/web-api";
import { runDeviceSignIn } from "./device-sign-in.js";
import { renderPlayingV2, renderPausedV2, renderBetweenV2, renderResultsV2 } from "./gameplay-v2.js";
import { createFeverEnvelope } from "./fever.js";
import { songActivity, calorieTotal, addCalories, clearCalories, ownWeight, weightRowValue, weightInUnit, weightDraftText, parseWeightDraft, weightInRange, convertWeightDraft, WEIGHT_CONSENT_TEXT, WEIGHT_UNAVAILABLE_TEXT, weightServiceUnavailable } from "../activity-calories.js";
import { accountProgressView, readAccountProgress } from "./account-progress.js";
import { renderDeviceSignIn } from "./round5-account-extra.js";
import { DEFAULT_THEME_ID, isThemePickerTier, readAthleteThemeId, readPlaylistThemeToggle, resolveTheme, saveAthleteThemeId, savePlaylistThemeToggle, settingsPlaceSpec } from "./theme-picker.js";
import themeCatalogJson from "./theme-catalog.json";
// Original standalone 810 preview artwork, not cropped reference screenshots.
import round5AquaPreview from "./theme-previews/round5-frutiger-aqua.jpg";
import round5AeroPreview from "./theme-previews/round5-frutiger-aero.jpg";
import { ageView, handleSuggestions, createFriendsController } from "./friends.js";
import { createSettingsFriends } from "./settings-friends-v2.js";
import { settingsFamilyAction } from "./settings-family-v2.js";
import { ownBirthday, birthdayDateError, birthdayPayload, stepBirthdayDay, isLocalBirthday } from "./birthday.js";
import { createKitHost } from "./kit/adapter.js";
import { createRound5Host } from "./round5-host.js";
import { bindMenuTypeface, createMenuKit, attachSharedMenuFraming } from "./home-kit.js";
import { menuCovers } from './menu-covers.js';
import { workoutVideo } from './workout-video.js';
import { renderHomeV2, renderWeeklyGoal } from "./home-v2.js";
import { bindHostedSurroundings } from "./hosted-surroundings.js";
import { guestWeek } from "./guest-week.js";
import { renderPreviewV2 } from "./preview-v2.js";
import { renderSearchV2 } from "./search-v2.js";
import { playlistSearchResults } from "./search-playlists.js";
import { videoPreference } from "./video-preference.js";
import { renderLibraryV2 } from "./library-v2.js";
import { createStations, loadFailReason, stationChoice } from "./stations.js";
import { radioCoverStyle, radioCoverVariants } from "./radio-covers.js";
import { stationPreviewModel } from "@aerobeat/web-ui/screens";
import { LIVE_ENTRY, RADIO_SLOT } from "../live-entry.js";
import { chartReadiness, createSearchController } from "./search-controller.js";
import { createTextEntry, setTheme, themeWorlds, profileIcon } from "@aerobeat/web-ui/menu-kit";
import { renderOnboardingV2, ONBOARDING_V2_ROUTES, headsetPosePrompt } from "./onboarding-v2.js";
import { accountSummarySpec } from "./round5-primary.js";
import { ISSUE_CHOICES, playlistIssueContext, issueFormUrl } from "./round5-issue.js";
import { createActorPreview } from "@aerobeat/web-renderer/avatar-preview";
import { renderRemovedPlaylistV2, renderDestinationV2, renderAudioV2, renderAvatarV2, renderIconV2, renderSettingsV2, renderSettingsFriendsV2, renderFriendsV2, renderAccountV2, renderHistoryV2, renderOptionsV2, renderCameraMenuControlsV2, renderMoreV2, renderInfoAboutV2 } from "./settings-v2.js";
import thirdPartyLicensesUrl from "../../THIRD_PARTY_LICENSES.txt?url";
import thirdPartyLicensesText from "../../THIRD_PARTY_LICENSES.txt?raw";
import { renderPrivacyV2, renderThemesV2 } from "./utilities-v2.js";
import { renderSettingsAchievementsV2 } from "./settings-achievements-v2.js";
import { readMyAchievements, readSettingsAchievements } from "./settings-achievements-read.js";
import { knownThemeAwards, themeEquippable, themeLockRows } from "./theme-locks.js";
import { renderSettingsMultiplayerV2 } from "./settings-multiplayer-v2.js";
import { buildIdentityText } from "./build-identity.js";
import { previewScreenModel, songAudioPreviewState, songChartChoice, playlistBeatsaverLevels, playlistCharts } from "./preview-screen-model.js";
import { startingSongScoreFactor } from './hosted-song-score.js';
import { createGlobalScores, leaderboardPreference, publicSharing } from './global-scores.js';
import { leaderboardBoard, leaderboardRun } from './leaderboard-run.js';
import { boardChoices, createSongBoards, songBoard } from './song-boards.js';
import { readScore } from './score-read.js';
import { completedWorkout, workoutBoard } from "./workout-result.js";
import { runSummary } from "./workout-history.js";
import { createHistoryController } from "./workout-history-v2.js";
import { workoutGrade } from "@aerobeat/web-ui/screens";
const sessionBoards = new Map();
function boardKey(playlist) {
  return JSON.stringify([auth.signedIn ? auth.athlete?.athleteId : 'guest', playlist.source, playlist.id]);
}
import { previewQueue, shufflePreview } from "./preview-order.js";
import { BRAND_PROVIDER_LOGO_URL } from "@aerobeat/web-ui/brand";
import { musicLink, previewShareActions, sharedMusicPath, sharedPreview } from "./preview-share.js";
import { getGameSetupSnapshot, setGameSetupSnapshot } from "../game-setup-coordinator.js";
import { getAudioMixSnapshot, setAudioMixSnapshot, subscribeAudioMix } from "../audio-mix-coordinator.js";
import { createSongAudioPreview, songAudioPreviewAvailable } from "./song-audio-preview.js";
import { isBodyMetricsProfile } from "@aerobeat/web-input";
import { playCountdown } from "../play-countdown.js";
import { isXrBodyMetrics } from "../xr-body-metrics.js";
import { createCalibrationProfile, DEVICE_INPUT_KEY } from "./calibration-profile.js";
import { modalPopup, showMenuToast, part as menuPart, T as menuText, palette as menuPalette } from "@aerobeat/web-ui/menu-kit";
import { createFriendsOverlays, canStartSms } from "./friends-screens.js";
import { createBackgroundReads } from "./background-reads.js";

/** The themes this build offers (`aerobeat/theme_catalog` v1). @type {import("./theme-picker.js").ThemeCatalog} */
const themeCatalog = /** @type {import("./theme-picker.js").ThemeCatalog} */ (themeCatalogJson);
const round5ThemePreviews = { "frutiger-aqua": round5AquaPreview, "frutiger-aero": round5AeroPreview };
/* global __AEROBEAT_THEME_KITS__ */
const themeKits = __AEROBEAT_THEME_KITS__;
import { fullPlaylistRun, guestProgress, saveGuestScore, workoutPlaylist } from './playlist-scores.js';
import { completionKey, createCompletionHistory } from './completion-history.js';
import { inviteCodeMessage, shareInvite } from './invite-share.js';
import { arDevice } from './ar-device.js';
/** @returns {import("./theme-picker.js").PickerStorage | null} */
const pickerStorage = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

/** @typedef {import("./catalog.js").CatalogMap} CatalogMap */
/** @typedef {import("./catalog.js").CatalogPlaylist} CatalogPlaylist */

const game = /** @type {HTMLElement & Record<string, any>} */ (document.querySelector("aero-game"));
import { cvExperiment, mountCvReadout } from '../cv-edge.js';
import { mountRenderProbe } from './cv-render-probe.js';
import { webcamDrawBudget } from './cv-render-budget.js';

const layer = /** @type {HTMLElement} */ (document.getElementById("menu"));
const note = /** @type {HTMLElement} */ (document.getElementById("menu-status"));
const backButton = /** @type {HTMLButtonElement} */ (document.getElementById("back-to-menu"));
let sayTimer = 0, clearNotice = () => {};
/** @param {string} text @param {number} [ms] */
function say(text, ms = 6000) {
  clearTimeout(sayTimer); clearNotice(); clearNotice = () => {};
  note.textContent = text; // Screen-reader announcement only.
  const kit = round5Host?.kit;
  if (text && kit?.layout && round5Host.active) {
    if ([...kit.items].some(p => p.alive && !p.removing && ['v2-header-bg', 'ob-tracker'].includes(p.key))) {
      showMenuToast(kit, text);
    } else {
      // Headerless pages (including device approval) still need feedback in both eyes.
      const { homeCentre, headerY, headerH } = kit.layout;
      const bar = menuPart(kit, 'menu-notice', homeCentre.x, headerY, homeCentre.w, headerH, (g, W, H) => {
        const size = kit.metrics.BODY;
        menuText(g, text, W / 2, H / 2 + size * .35, { size, align: 'center', max: W - 32, color: menuPalette.highlightText });
      }, undefined, { pitchDegrees: 45 });
      kit.reveal([bar], { delay: 0 });
      clearNotice = () => { if (bar.alive && !bar.removing) kit.remove(bar); };
    }
  }
  if (text && ms > 0) sayTimer = setTimeout(() => say(''), ms);
}

// Content: a placeholder until the playlists resolve (the runtime needs content to boot). The
// playlist of the day comes from the AeroBeat API when it has one, else from the BeatSaver catalog
// (api-content.js; `content.sources` says which).
/** @type {{playlistOfTheDay: CatalogPlaylist, recommended: CatalogPlaylist[], sources?: Record<string, string>}} */
let content = placeholderContent();
let contentError = "";
/** The browser says there is no connection. A load that works anyway proves it wrong. */
let networkLost = globalThis.navigator?.onLine === false;
// Sign-in: finishes a hosted-page redirect, then loads the athlete (tier). Never blocks the menu.
const auth = createAuth();
const videos = videoPreference(pickerStorage());
const videoEnabled = () => videos.enabled(auth.athlete?.athleteId);
/** POST /v1/picks for a playlist song (bounded: a slow pick must not hold the song). */
const pick = (/** @type {{provider: string, mapId: string}} */ song, /** @type {"daily" | "playlist"} */ via, /** @type {AbortSignal | undefined} */ signal) => Promise.race([auth.api.request("/v1/picks", { method: "POST", body: { ...song, via }, signal }), new Promise((resolve) => setTimeout(resolve, 10000))]);
const apiContent = createApiContent({ game, say, getToken: auth.getToken, signedIn: () => auth.signedIn, tokenReady: auth.tokenReady, pick });
// Preparation belongs to the exact run, not mutable Preview choices at a later poll.
const nextSong = createNextSongPreparation(prepareWorkoutSong, async (selection, { signal }) => {
  if (selection) await game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: selection, signal });
}, workoutSongKey);
function workoutSongKey(run, map) {
  // Modifiers and the theme apply at Workout start; they never change the package.
  return JSON.stringify([map.provider ?? 'beatsaver', map.mapId ?? map.id, map.versionHash ?? null,
    run.recipe, run.settings && { ...run.settings, modifiers: undefined, useTheme: undefined }, run.settings?.songEdits?.get(map), vertical.previewAuthGeneration, state.athleteTier,
    calibrationUi.generation, game.connectedGeneration]);
}
async function prepareWorkoutSong(map, via, options, run, downloadOnly = false) {
  const { difficulty, charts, pending: unresolved } = run.resolvedCharts?.get(map) ?? songChartChoice(map, run.settings ?? {}, run.settings?.songEdits?.get(map));
  if (unresolved) throw new Error('BeatSaver difficulty information is unavailable.');
  const stored = charts === 'beatsaver';
  if (map.library) {
    if (effectiveAthleteDifficulty(difficulty).mode === "automatic") return map.library;
    const song = game.libraryView.songs.find((song) => song.collectionId === map.library.collectionId);
    return { ...map.library, packageId: initialPreparedDifficulty(song?.difficulties ?? [], difficulty).packageId };
  }
  const recipe = stored ? undefined : selectedApiRecipe(run.recipe);
  // Catalog-only BeatSaver cards use the same server preparation as API cards.
  // A cache miss must never generate charts on the athlete's XR render thread.
  const song = apiContent.isApiSong(map) ? map : { ...map, provider: "beatsaver", mapId: map.id };
  // Join an in-flight background download of this song instead of fetching it twice.
  const pending = run.pendingDownload;
  if (!downloadOnly && pending?.promise && pending.map === map && pending.key === workoutSongKey(run, map)) {
    // Show its server queue, which also keeps the loading budget paused.
    pending.observe = options.onProgress;
    if (pending.job) options.onProgress?.({ phase: "job", state: pending.job.state, job: pending.job });
    await songPreparationWait(pending.promise.catch(() => {}), options.signal);
  }
  const staged = run.downloads?.get(map);
  if (staged && staged.key === workoutSongKey(run, map)) {
    try { return await staged.load({ ...options, difficulty, prewarmAudio: options.background }); }
    catch (error) {
      // A failed staged song falls back to normal preparation on the next attempt.
      if (!options.signal.aborted && run.downloads.get(map) === staged) run.downloads.delete(map);
      throw error;
    }
  }
  // wky7j: a background cache hit owes its activity pick until this song plays.
  const deferPick = (/** @type {() => void} */ send) => { (run.owedPicks ??= new Map()).set(map, send); };
  if (downloadOnly) return apiContent.download(song, via, { ...options, recipe, deferPick, ...(stored && { beatsaverDifficulty: difficulty }) });
  // A fresh preparation sends or re-defers its own pick: drop any stale owed one.
  run.owedPicks?.delete(map);
  // A failed background download (for example its provider ZIP) may already hold
  // this song's DONE selected pick or server job: reuse it, never POST it again.
  // One-shot: a later Retry prepares fresh, so a stale identity cannot repeat.
  const known = run.downloadRequests?.get(map), prior = known && known.key === workoutSongKey(run, map) ? known : null;
  if (known) run.downloadRequests.delete(map);
  const reuse = prior ? { selectedPick: prior.selectedPick.done ? prior.selectedPick : options.selectedPick,
    resumeJob: options.resumeJob ?? (prior.job?.state === "failed" ? undefined : prior.job) } : {};
  const selection = await apiContent.prepare(song, via, { ...options, ...reuse, recipe, difficulty, deferRefresh: options.background, deferPick,
    ...(stored && { beatsaverDifficulty: difficulty }),
    // Preview owners have no run purpose until actual Workout promotion.
    // Authorized next-song prefetch already belongs to a real playing run.
    readOnly: options.background && !run.purpose,
    // Audio decode runs off the main thread, so the run-owned lookahead keeps it
    // (that is what makes advance instant). Program warming is GPU/main-thread
    // work already done on this graph before song 1: Preview owners only.
    // Warm on the menu host that hosted play attaches to, not the element's own canvas.
    ...(options.background ? { prewarmAudio: true, ...(!run.purpose && { prewarmPrograms: true,
      ...(menu?.app && menu.context?.camera && { programHost: { app: menu.app, camera: menu.context.camera, parent: menu.rig } }) }) } : {}) });
  options.signal.throwIfAborted();
  if (!selection) throw new Error("The server could not prepare this song");
  return selection;
}

// Download songs 2..N in the background once the current song plays: network
// and raw storage only. Each song's own lookahead parses, imports and decodes it.
// Failures are logged; that song's lookahead then prepares it normally.
async function downloadRemainingSongs(run, via) {
  if (run.purpose !== 'play' || run.downloaded || run.downloadController) return;
  const controller = run.downloadController = new AbortController(), signal = controller.signal;
  const live = () => state.run === run && !run.exiting && !signal.aborted;
  let complete = true;
  try {
    run.downloads ??= new Map();
    for (let index = run.position + 1; index < run.queue.length; index++) {
      const map = run.queue[index];
      if (index <= run.position || map.library || map === run.map) continue;
      const key = workoutSongKey(run, map);
      // The lookahead already owns this song: never fetch it twice.
      if (run.downloads.get(map)?.key === key || nextSong.holds(run, map)) continue;
      // Each song keeps its own pick/job identity for the whole run, so a later
      // fallback preparation of this song can resume it after a failure.
      run.downloadRequests ??= new Map();
      let request = run.downloadRequests.get(map);
      if (request?.key !== key) run.downloadRequests.set(map, request = { map, key, selectedPick: {} });
      run.pendingDownload = request;
      request.promise = prepareWorkoutSong(map, via, { signal, selectedPick: request.selectedPick, resumeJob: request.job?.state === "failed" ? undefined : request.job,
        onProgress(progress) { if (progress.job) { request.job = progress.job; if (progress.job.state !== "failed") request.observe?.(progress); } } }, run, true).then(load => {
        if (!live() || key !== workoutSongKey(run, map)) return;
        run.downloads.set(map, { key, load });
        if (run.pendingDownload === request) run.pendingDownload = null;
      });
      try { await request.promise; }
      catch (error) {
        if (!live()) return;
        console.warn("aerobeat background song download failed:", preparationFailureDetails(error, "download"));
      } finally { request.promise = null; }
      if (!live()) return;
      if (!run.downloads.has(map)) complete = false;
    }
    // Fetch complete videos, not a decoder's partial range. The browser revalidates
    // stale responses by ETag. Keep only compressed blobs until the run ends.
    if (run.video) {
      run.videoFiles ??= new Map();
      for (let index = run.position + 1; index < run.queue.length; index++) {
        const { video } = run.queue[index];
        if (!video || video === run.map.video || run.videoFiles.has(video)) continue;
        let blob = null;
        // Optional media must retain the normal cover fallback on failure.
        try { blob = await workoutVideo(video, signal); } catch { /* cover fallback */ }
        if (!live()) return;
        // Never swap a song's video source after that song has started.
        if (index > run.position) run.videoFiles.set(video, blob);
      }
    }
    if (live() && complete) run.downloaded = true;
  } catch (error) {
    if (live()) console.warn("aerobeat background downloads stopped:", preparationFailureDetails(error, "download"));
  } finally {
    if (run.downloadController === controller) run.downloadController = null;
  }
}
/** GET /v1/inbox, POST /v1/inbox/:id/read (signed in; null = no inbox shown). */
const inbox = createInbox({ request: (path, o) => o?.method ? auth.api.request(path, o) : backgroundRead(path), signedIn: () => auth.signedIn });
// Non-urgent reads share one queue of at most three calls (background-reads.js).
const background = createBackgroundReads();
/** A queued read for the signed-in account; an account change drops it. Library screens start it at once. */
function backgroundRead(path, send = () => auth.api.request(path), options = {}) {
  const owner = auth.athlete?.athleteId;
  const result = background.read(`${owner} ${path}`, send, { priority: 10, screens: ["library", "archive", "for-you"], ...options,
    live: () => auth.athlete?.athleteId === owner && (options.live?.() ?? true) });
  if (round5Host?.active) background.hurry(vertical.route); // Queued while its screen is already open.
  return result;
}
/** A read the player's own action needs: shares a queued or running copy, starting it at once. */
const readNow = (path, send = () => auth.api.request(path)) => background.now(`${auth.athlete?.athleteId} ${path}`, send);
/** The public site, for "Learn more" and message links (the review page may run on another origin). */
const SITE = "https://www.aerobeat-workouts.com";
// Bookmarks are kept on the account (8ok2); this browser's copy is a per-athlete cache.
const bookmarkSync = createBookmarkSync({ storage: pickerStorage, owner: () => auth.athlete?.athleteId,
  // A toggle is sent at once; the list read and the one-time upload wait in the background queue.
  request: (path, o) => o?.method === 'PUT' || o?.method === 'DELETE' ? auth.api.request(path, o)
    : backgroundRead(path, () => auth.api.request(path, o), { priority: 5 }) });
/** Upload this browser's bookmarks once, then show the account's list (sign-in or the first menu load). */
function syncBookmarks() {
  const owner = musicIdentity();
  if (!owner) bookmarkSync.signedOut();
  if (!owner || auth.athlete?.ageRequired) return;
  void bookmarkSync.load(owner).then(changed => {
    if (changed && musicIdentity() === owner && ["library", "archive", "for-you", "preview"].includes(vertical.route)) refreshRound5();
  });
}
// My Music uses the shared glass host lazily (kitHost is initialized later, once the menu is ready).
const musicIdentity = () => auth.signedIn ? auth.athlete?.athleteId : null;
// The input chooser already calls showRound5 during switcher.show().
const historyRoutes = ['home', 'library', 'archive', 'for-you', 'preview', 'search'];
const completion = createCompletionHistory({ storage: pickerStorage,
  request: path => backgroundRead(path, undefined, { priority: 0, screens: [] }),
  refresh: () => { if (historyRoutes.includes(vertical.route)) refreshRound5(); } });
function completionState(kind, item) {
  if (auth.athlete && !musicIdentity()) return 'failed';
  return completion.state(kind, item);
}
const newMusicLibrary = () => createMyMusic({
  onAdd: () => showRound5('create', { openUpload: true }),
  identity: musicIdentity,
  request: (path, o) => o ? auth.api.request(path, o) : readNow(path), say, getMenu: () => menu, tier: () => state.athleteTier,
  createRenderer: (callbacks) => {
    leaveRound5();
    kitHost ??= createKitHost({ menu, pc });
    return createMusicKit({ host: kitHost, ...callbacks });
  },
  learnCopyright: () => { window.open(new URL(HELP_COPYRIGHT_PATH, "https://aerobeat-workouts.com").href, "_blank", "noopener,noreferrer"); },
  play: (p, xr) => p.musicOwner ? selectPlaylist(p) : startRun("play", p, p.maps[0], xr, p.maps), onChange: () => refreshLibraryPlace()
});
let myMusic = newMusicLibrary();
const authReady = auth.ready();
const previewRequested = new URLSearchParams(location.search).get("screen") === "home-v2-preview";
let pendingMusic = previewRequested ? musicLink(location.search) : null;
let pendingReview = !pendingMusic && Boolean(apiContent.reviewId);
const contentReady = apiContent.load().then((c) => {
  // Home may have given up on this request and loaded the Daily again since: never replace that.
  const now = content.playlistOfTheDay.source;
  if (now !== "loading" && (now !== "empty" || c.playlistOfTheDay.source === "empty")) return content;
  content = c; contentError = "";
  if (c.playlistOfTheDay.source !== "empty") networkLost = false;
  return c;
}, (error) => {
  if (content.playlistOfTheDay.source !== "loading") return content;
  contentError = `Could not load playlists: ${error instanceof Error ? error.message : String(error)}`;
  say(contentError, 0);
  throw error;
});

await customElements.whenDefined("aero-game");
// Normal tracking/framing and T-pose Pause remain live; measurement is opt-in.
game.setWebcamCalibrationCaptureEnabled(false);
/** The game's PlayCanvas: the menu must be built with it so VR is one scene. */
const pc = await new Promise((resolve) => { const poll = () => { if (game.playcanvas) resolve(game.playcanvas); else setTimeout(poll, 50); }; poll(); });

// The running theme is held in memory: which theme shows is decided by the picker rules (an athlete
// choice only for picker tiers, else the playlist's theme, else the default), not by a stored id.
const registry = createThemeRegistry({ defaultId: DEFAULT_THEME_ID, storage: null });
registry.register(frutigerAqua);
registry.register(frutigerAero);
registry.register(winterHolidays);
registry.register(newYears);

/** Where the athlete is: the menu, or a run of the game. */
/** athleteTier: GET /v1/me tier when a token is set, else null (guest). theme: the last playlist-start resolution ({themeId, source, reason}). */
/** premium: legacy name for available playlists (archive, For You). homeTheme: the last home/menu resolution. prefs: the athlete's /v1/me prefs (regionOptOut). */
const state = { mode: /** @type {"menu" | "game"} */ ("menu"), run: /** @type {null | {purpose: "play" | "visual_test", map: CatalogMap, playlist: CatalogPlaylist, xr: boolean}} */ (null), lastResult: /** @type {null | Record<string, unknown>} */ (null), athleteTier: /** @type {string | null} */ (null), theme: /** @type {null | import("./theme-picker.js").ResolvedTheme} */ (null),
  premium: /** @type {{archive: CatalogPlaylist[], forYou: {slot: string, title: string, playlist: CatalogPlaylist}[]}} */ ({ archive: [], forYou: [] }),
  homeTheme: /** @type {null | import("./theme-picker.js").ResolvedTheme} */ (null),
  beatEffects: readBeatEffects(),
  prefs: /** @type {{regionOptOut?: boolean}} */ ({}),
  /** The signed-in athlete's inbox, or null (guest, no inbox, failed). */
  inbox: /** @type {import("./dmca-ui.js").Inbox | null} */ (null),
  messageId: /** @type {string | null} */ (null),
  /** The hero card per DMCA place (removed playlist, removed song, an opened message). */
  cards: /** @type {Record<string, import("./dmca-ui.js").CardSpec>} */ ({}),
  birthday: /** @type {{month: number, day: number} | null} */ (null),
  /** The signed-in athlete's own private weight (bfbg.31), tagged with its owner. */
  weight: /** @type {{owner: string, kg: number, unit: "kg" | "lb"} | null} */ (null) };

/** @type {Record<string, any> | null} */
let menu = null;
/** @type {ReturnType<typeof mountMenuQuad> | null} The line under a swapped daily (home; dmca-ui.js). */
let dailyCaption = null;
/** @type {{setVisible:(show:boolean)=>void}|null} Standalone controls are not mounted; native game CV owns webcam input. */
const camera = null;
/** Shared host identity survives theme replacement (My Music retains it); its kit does not. */
/** @type {ReturnType<typeof createKitHost> | null} */ let kitHost = null;
/** @type {ReturnType<typeof createFriendsOverlays> | null} */ let overlays = null;
/** @type {null | {isOpen: () => boolean, close: () => void}} The locked-part Premium tip (bfbg.1). */
let premiumTip = null;
/** Production parts have a separate lifetime from the temporarily unported domain kit. */
let round5Host = null;
const vertical = { route: "setup", removedPlaylist: null, playlist: null, page: 0, difficulty: "auto", error: "", busy: false, input: null, account: null, accountCategory: /** @type {null | {athleteId: string | undefined, id: string}} */ (null), accountAdult: /** @type {null | {athleteId: string, adult: boolean}} */ (null), accountBusy: false, deletionAthleteId: null,
  restoredPreview: readPreviewChoices() };
const calibrationProfile = createCalibrationProfile({ storage: pickerStorage(), native: { webcam: isBodyMetricsProfile, xr: isXrBodyMetrics } });
const cameraMenuControls = createCameraMenuControls({ storage: pickerStorage() });
const ACCOUNT_DELETION_NOTICE_KEY = "aerobeat.account.deletion-notice.v1";
// These flags describe menu flow only; native input alone commits calibration/readiness.
const calibrationUi = { complete: false, busy: false, recalibrating: false, error: "", status: "", generation: 0,
  // savedCommit retains the actual measured candidate, never a transient live ID.
  savedCommit: null, native: null, enteredInput: null, xrMode: /** @type {'vr'|'ar'} */ ('vr'),
  requestKey: null, returning: false, framingOk: false, inGame: false, lastPoll: 0,
  tracking: false, trackingPassed: false,
  vrEntry: /** @type {{host: NonNullable<typeof menu>, pending: boolean, session: XRSession | null, promise: Promise<void> | null} | null} */ (null) };
/* global __AEROBEAT_INTEGRATION_SOURCES__, __AEROBEAT_PACKAGE_VERSION__ */
const build = typeof __AEROBEAT_INTEGRATION_SOURCES__ === "undefined" ? null : __AEROBEAT_INTEGRATION_SOURCES__;
/** @type {import("./build-identity.js").BuildIdentity} */
const settingsIdentity = { product: typeof __AEROBEAT_PACKAGE_VERSION__ === "undefined" ? null : __AEROBEAT_PACKAGE_VERSION__, commit: build?.["@aerobeat/web-assembly"] };
const covers = new Map();
// Declared with covers: boot reaches the queue before this module finishes evaluating.
const imageQueue = [];
let imagesLoading = 0, imageRefreshApp = null;
// Only flat gameplay uses these parts. The game's existing XR B/A pause owner is unchanged.
const feverEnvelope = createFeverEnvelope();
const flatUi = { phase: null, run: null, map: null, session: null, view: null, busy: false, interruption: null };
/** Which way VR pages face, in degrees: the last playfield's, until the next workout, VR entry or recentre. */
let menuYaw = 0;
/** A run is starting (its playlist theme may be switching in). Initialised before menu update hooks. */
let starting = false;
const compareDraws = cvExperiment.dispatch && new URLSearchParams(location.search).get('cvRender') === 'compare';
const setCvReadoutXr = compareDraws
  ? mountRenderProbe(() => game.graph?.cv, () => state.mode === 'menu' && vertical.route === 'home' && !starting && !menu?.xr?.active ? menu?.app : null, cvExperiment.dispatch)
  : mountCvReadout(() => game.graph?.cv, cvExperiment, () => menu?.app.graphicsDevice?.gl);
/** Keeps the game's own files on the device, only while the menu is open. */
const offlineOpening = createOfflineOpening({ mayStore: () => state.mode === "menu" && !starting });
// Only a saved non-default world needs the bounded tier lookup before first paint.
const savedThemeId = readAthleteThemeId(pickerStorage());
if (savedThemeId && savedThemeId !== DEFAULT_THEME_ID && registry.get(savedThemeId)) await authReady;
state.athleteTier = auth.tier;
state.homeTheme = resolveHomeTheme(savedThemeId);
registry.choose(state.homeTheme.themeId);

const switcher = createThemeSwitcher({
  registry, container: layer,
  retheme: async (m, theme) => {
    const entry = calibrationUi.vrEntry;
    if (entry?.host === m && entry.pending) await entry.promise;
    if (menu !== m || m.destroyed || !m.xr?.active) return false;
    await m.switchTheme(theme, () => {
      game.setThemeKit(themeKits[theme.id]);
      bindMenuTypeface(theme);
      syncKitTheme();
      showRound5(vertical.route);
    });
    return true;
  },
  start: async (theme, canvas) => {
    // Apply before hosting the world: Aqua's sea hides a track joined to the default floor.
    game.setThemeKit(themeKits[theme.id]);
    // Stock UI is off, but its runtime still requires a three-slot texture input.
    // Keep that boot-only loading shape isolated from real shared-screen content.
    const m = await createMenu({ pc, canvas, theme, content: placeholderContent(), coverUrl: (p) => p, stockUi: false, onPlay, onItem,
      showXrBeam: () => state.mode !== 'game' || flatUi.phase !== 'playing',
      // Derrick, Dec 31: grips are too easy to squeeze mid-song. Sparklers stay on in menus, Pause and Between.
      verbsPaused: () => state.mode === 'game' && flatUi.phase === 'playing',
      xrBeamCeiling: layer => {
        const kit = round5Host?.kit;
        if (kit?.uiLayer.id !== layer) return;
        for (const part of kit.items) if (part.key === 'v2-tooltip' && !part.hidden) {
          return Math.min(...part.renders.map(({ instance }) => instance.drawOrder));
        }
      },
      // The playfield turns to the athlete, so every page after it opens where they now face.
      hudYaw: () => {
        if (gameRunActive() && state.run.xr && state.run.hostedStarted && !state.run.exiting && (flatUi.phase === 'playing' || flatUi.phase === 'paused'))
          menuYaw = game.hostedHudYaw ?? 0;
        return menuYaw;
      },
      equipmentRayOrigin: (hand) => gameRunActive() && state.run.xr && state.run.hostedStarted && flatUi.phase === 'playing'
        ? game.graph?.renderer?.getXrEquipmentRayOrigin?.(hand) ?? null : null,
      // A headset recentre makes the athlete's new forward zero.
      onXrRecentre: () => { menuYaw = 0; game.recentreHostedVr?.({ reset: true }); },
      onXrEntry: () => { menuYaw = 0; return game.holdContentForXrEntry(); },
      // Hosted gameplay draws in this app: its frames keep synchronous links (its pools are warmed).
      deferProgramLinks: () => state.mode === "menu" });
    // The switcher has destroyed the old menu/app. Retire its overlays (including pending
    // playlist reads) and rebind the shared host before any new-menu update can draw Friends.
    overlays?.destroy(); overlays = null;
    bindMenuTypeface(theme);
    kitHost?.setMenu(m);
    menu = m;
    imageRefreshApp = null; pumpImages(); // A replaced app never emits the update the queue waits for.
    state.coverCache = menuCovers(m, imageFor, refreshRound5);
    // A flat theme switch replaces the app. Free parked gameplay textures while
    // their graphics device is still alive, not when the next workout attaches.
    m.app.on('destroy', () => {
      const renderer = game.graph?.renderer;
      if (renderer?.app === m.app && renderer.hosted?.parked) renderer.detach();
    });
    // Shared calibration owns integration XR entry; standalone toolbar is not mounted.
    // Webcam pointers borrow the game's sole native CV in bindRound5; no standalone camera factory.
    mountPlaylistThemeToggle(m);
    mountDmca(m);
    if (new URLSearchParams(location.search).get("research") === "1") (await import("./research.js")).installResearch(m, game, say);   // ?research=1 only (research.js); remove with it
    await installPlaces(m);
    return m;
  }
});
await switcher.show();
// The review banner belongs to the document, not each replacement theme.
bindLatestBanner();
showAccountDeletionNotice();
/** Resolves once the live playlists replaced the placeholders on the menu. */
const contentShown = contentReady.then(async (c) => {
  // The shared host owns playlists and routes. Legacy setContent rebuilds stock
  // textures and goes Home asynchronously; it must not reset a live Preview.
  dailyCaption?.set(c.playlistOfTheDay?.swapped ? captionCanvas(DAILY_SWAPPED_TEXT).canvas : null);
  refreshRound5();
});
contentShown.catch(() => { refreshRound5(); });
void contentReady.then(checkOffline, checkOffline);
// A request that never answers counts as failed for Home; a late answer still takes over.
setTimeout(() => {
  if (content.playlistOfTheDay.source !== "loading" || contentError) return;
  contentError = "Could not load playlists: no answer";
  void checkOffline();
}, DAILY_WAIT_MS);
// Home shows no Retry beside saved workouts, so it keeps trying by itself while it is open.
setInterval(() => { if (vertical.route === "home" && state.mode === "menu" && !starting && (!document.hidden || menu?.xr?.active)) retryDaily(); }, DAILY_RETRY_MS);
addEventListener("offline", () => { networkLost = true; void checkOffline(); });
addEventListener("online", () => {
  networkLost = false;
  // A bookmark upload that failed while offline gets one more try (z9cy).
  bookmarkSync.online(); syncBookmarks();
  // A Retry already running began without a connection, so it is likely to fail.
  void Promise.resolve(dailyRetry).then(reconnectHome);
});
refreshLibraryPlace();
// An athlete that loads late (retried /v1/me) waits for the menu: a running workout is not touched.
let athletePending = false;
auth.onChange(() => {
  athletePending = Boolean(auth.tier) && state.athleteTier === null && (state.mode !== "menu" || starting || vertical.route === "results");
  if (!athletePending) void applyAthlete();
});
// Play again on the results must not start before a late athlete is applied: its score would be lost.
vertical.claimAthlete = () => {
  if (athletePending) { athletePending = false; void applyAthlete(); }
};
function applyPendingAthlete() {
  // Results keep their world; applying there would switch to the athlete's home theme.
  if (!athletePending || state.mode !== "menu" || starting || vertical.route === "results") return;
  athletePending = false; void applyAthlete();
}
// Relabel the page only when "unknown" itself changes, not on every background recheck.
let shownUnknown = auth.unknown;
auth.onLoadState(() => {
  if (auth.unknown === shownUnknown) return;
  shownUnknown = auth.unknown;
  refreshAppearance();
  void checkOffline(); // Whose workouts these are may have changed.
});

const ACCOUNT_TROUBLE_TEXT = "Connection issue, retrying...";
// Toast it once when the account becomes unreachable (bead ep2gp); tapping Account or Sign in repeats it.
let wasUnreachable = false, troubleToast = false;
auth.onLoadState(() => {
  if (auth.unreachable && !wasUnreachable) troubleToast = true;
  const changed = auth.unreachable !== wasUnreachable;
  wasUnreachable = auth.unreachable;
  if (changed && ["library", "archive", "for-you"].includes(vertical.route)) refreshRound5();
});
/** A workout in progress is not interrupted: the toast waits for the menu. */
function showAccountTrouble() {
  if (!troubleToast || state.mode !== "menu" || !round5Host?.active || !round5Host.kit?.layout) return;
  troubleToast = false;
  if (auth.unreachable) say(ACCOUNT_TROUBLE_TEXT);
}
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
  style.textContent = ".menu-button,.backdrop,.drawer,aero-visual-test-transport,.debug-camera-controls,.status,.fps-counter,.vr-button{display:none!important}" +
    ":host([data-integration-hosted]){background:transparent!important}:host([data-integration-hosted]) .renderer,:host([data-integration-hosted]) .environment{display:none!important}";
  root.appendChild(style);
}

// ---------------------------------------------------------------------------
// Round5 first vertical. Data/controllers remain the existing integration's owners.
// ---------------------------------------------------------------------------

function bindRound5(m) {
  round5Host = createRound5Host({ menu: m, pc, makeSharedKit: createMenuKit,
    sharedRoutes: ["home", "weekly-goal", "preview", "station", "search", "removed", "sign-in", "settings", "lobby", "create", "recordings", "friends", "account", "options", "privacy", "themes", "camera-menu-controls", "audio", "avatar", "icon", "achievements", "multiplayer", "settings-more", "settings-friends", "privacy-policy", "info", "history", "playing", "paused", "between", "results", "library", "archive", "for-you", ...ONBOARDING_V2_ROUTES] });
  const host = round5Host;
  let lastStatus = '';
  m.surroundings = bindHostedSurroundings({ menu: m, game,
    vrSelected: () => vertical.input === 'vr',
    retryDialog: document.getElementById('xr-continue'),
    isInGame: () => state.mode === 'game',
    isPlaying: () => gameRunActive() && flatUi.phase === 'playing',
    changed(view) {
      if (menu !== m || round5Host !== host) return;
      if (view.status && view.status !== lastStatus) say(view.status);
      lastStatus = view.status;
      if (state.mode === 'menu' && host.active) refreshRound5();
    },
  });
  const offHomeFraming = attachSharedMenuFraming(m, host,
    () => state.mode === "menu" && !m.hidden,
    () => {
      if (state.mode !== "menu") return;
      if (!m.xr.active && host.screen?.reframe?.()) return;
      if (["home", "weekly-goal", "preview", "station", "search", "removed", "sign-in", "settings", "lobby", "create", "recordings", "friends", "account", "options", "privacy", "themes", "camera-menu-controls", "audio", "avatar", "icon", "achievements", "multiplayer", "settings-more", "settings-friends", "privacy-policy", "info", "history", "results", "library", "archive", "for-you"].includes(host.route)) showRound5(host.route);
      else if (ONBOARDING_V2_ROUTES.includes(host.route)) host.screen?.update();
    });
  let nativeScreen = m.screen?.id, cameraFrameAt = 0, gameplayService = null, offGameplay = null, tornDown = false, syncedGameplay;
  m.hands.setWebcamControlMode(cameraMenuControls.value);
  const offMenuWrists = bindNativeWebcamWrists(m, game, () => {
    const visible = !tornDown && menu === m && !m.hidden &&
      (state.mode === "menu" || state.mode === "game" && flatUi.phase === "paused" && !flatUi.calibration);
    // Clearing tracked wrists alone restores simulated mouse wrists. Hide the
    // artwork explicitly during Play, without disabling the mouse Pause target.
    m.setSelectorsVisible?.(m.xr.active || visible);
    return visible && !m.xr.active && cameraMenuControls.value !== "mouse-only" &&
      vertical.input !== "mouse" && calibrationProfile.inputMode() === "webcam";
  });
  const disposeHost = host.dispose.bind(host);
  host.dispose = () => {
    if (tornDown) return;
    if (menu === m && round5Host === host) { clearPreviewPreparation(); game.setWebcamCalibrationCaptureEnabled(false); }
    if (flatUi.calibration?.host === host) void closePausedCalibration(flatUi.calibration, null, false);
    tornDown = true; offMenuWrists(); offHomeFraming(); offGameplay?.(); offGameplay = null; disposeHost();
    if (menu === m && round5Host === host) game.setHostedXrHudVisible(true);
  };
  const observeGameplay = () => {
    if (tornDown) return;
    const next = game.graph?.gameplay;
    if (next === gameplayService) return;
    offGameplay?.(); offGameplay = null; gameplayService = next;
    if (typeof next?.subscribe === "function") offGameplay = next.subscribe((snapshot) => {
      if (!tornDown && menu === m && round5Host === host && !m.destroyed) { syncFlatGameplay(snapshot); syncedGameplay = snapshot; }
    });
  };
  const paceDraws = compareDraws ? null : webcamDrawBudget(m.app);
  // Hosted gameplay requests a draw during update. Pace after that request,
  // immediately before PlayCanvas checks autoRender and renderNextFrame.
  const beforeDraw = () => paceDraws?.(!m.xr.active && vertical.input === 'webcam' ? game.graph?.cv : null, performance.now());
  if (paceDraws) m.app.on('framerender', beforeDraw);
  const tick = () => {
    if (tornDown || menu !== m || round5Host !== host || m.destroyed) return;
    observeGameplay();
    parkMenuGameplayWorld();
    preparePreviewSong(true);
    pollCalibrationSetup();
    pollPausedCalibration();
    const id = m.screen?.id;
    if (state.mode === "game") {
      refreshSongPreparation();
      // The gameplay subscription already painted this snapshot this frame.
      syncWebcamInterruption();
      if (syncedGameplay === undefined || syncedGameplay !== flatUi.session) syncFlatGameplay();
      syncedGameplay = undefined;
      camera?.setVisible(false);
      if (!gameRunActive() || !flatUi.phase) { host.suspend(); game.setHostedXrHudVisible(true); }
      nativeScreen = id; return;
    }
    if (kitHost?.open) { host.suspend(); game.setHostedXrHudVisible(true); camera?.setVisible(true); nativeScreen = id; return; }
    camera?.setVisible(!host.active);
    // Native Back from an unported domain screen returns to this Home, not a second menu.
    if (!host.active && id !== nativeScreen && ["home", "settings", "privacy", "account", "preview"].includes(id)) {
      if (id === "preview") selectPlaylist(previewPlaylist());
      else if (id === "account") void showAccountPlace();
      else showRound5(id);
    }
    nativeScreen = id;
    if (host.active && ["setup-webcam", "setup-vr"].includes(vertical.route) && Date.now() - cameraFrameAt > 66) {
      cameraFrameAt = Date.now();
      refreshRound5();
    }
  };
  m.app.on("update", tick);
  let presenting = m.xr.active;
  setCvReadoutXr?.(presenting);
  const offXr = m.xr.onChange(() => {
    if (tornDown || menu !== m || round5Host !== host || m.destroyed) return;
    const entering = !presenting && m.xr.active;
    presenting = m.xr.active;
    setCvReadoutXr?.(presenting);
    if (state.mode === "game") { tick(); return; }
    // Re-entry can start from an existing menu, not just the input picker.
    if (entering && !starting && vertical.route !== "setup-vr" && vertical.input === "vr") {
      chooseCalibrationInput("vr");
      return;
    }
    if (host.active) {
      if (["setup-webcam", "setup-vr"].includes(vertical.route)) refreshRound5();
      else if (ONBOARDING_V2_ROUTES.includes(vertical.route)) host.screen?.update();
      else showRound5(vertical.route);
    }
  });
  m.onDestroy(() => {
    const current = menu === m && round5Host === host;
    if (current) {
      game.setWebcamCalibrationCaptureEnabled(false);
      clearPreviewPreparation();
      if (flatUi.calibration?.host === host) void closePausedCalibration(flatUi.calibration, null, false);
      // t8lvo: a replaced menu (theme, workout) keeps the athlete's last Search.
      if (vertical.searchController) vertical.searchMemory = vertical.searchController.snapshot;
      vertical.searchController?.dispose(); vertical.searchController = null;
    }
    if (!tornDown) { offHomeFraming(); offGameplay?.(); offGameplay = null; if (current) game.setHostedXrHudVisible(true); }
    if (paceDraws) m.app.off('framerender', beforeDraw);
    tornDown = true; m.app.off("update", tick); offXr();
  });
  observeGameplay();
  showRound5(vertical.route);
}

function gameRunActive(run = state.run, map = run?.map) {
  // icydw: an interrupted VR/AR run (Workout Interrupted) stays this run while flat, until Re-enter or End workout.
  return state.mode === "game" && run && state.run === run && run.map === map && (Boolean(run.xr) === Boolean(menu?.xr?.active) || Boolean(run.interrupted));
}
// Project saved gains onto menu steps without rewriting unedited channels.
function menuVolume(mix) {
  return { music: Math.round(mix.musicVolume * 10), sfx: Math.round(mix.sfxVolume * 10) };
}
/**
 * The Playing song list, rebuilt only when something it shows changes. Covers are
 * still asked for on every frame: that is how late artwork arrives, and it keeps
 * the covers in use pinned in the cache. A changed list is always a new object.
 */
function flatPlaylist(run) {
  const { id, name } = run.playlist, queue = run.queue, prior = run.hudPlaylist;
  let songs = prior && prior.songs.length === queue.length ? null : new Array(queue.length);
  for (let i = 0; i < queue.length; i++) {
    const map = queue[i], old = prior?.songs[i];
    const songId = map.id ?? map.mapId ?? map.collectionId, coverImage = menuArtwork(map.cover, map.coverVariants);
    const video = run.video === false ? null : run.videoFiles?.has(map.video) ? run.videoFiles.get(map.video) : map.video;
    const same = old && prior.maps[i] === map && old.id === songId && old.title === map.songName && old.artist === map.artist &&
      old.durationSec === map.seconds && old.coverImage === coverImage && old.video === video;
    if (same && !songs) continue;
    songs ??= prior.songs.slice(0, queue.length);
    songs[i] = same ? old : { id: songId, title: map.songName, artist: map.artist, durationSec: map.seconds,
      coverImage, largeArtwork: () => largeMenuArtwork(map.coverVariants), video };
  }
  if (!songs && prior.value.id === id && prior.value.name === name) return prior.value;
  songs ??= prior.songs;
  run.hudPlaylist = { maps: queue.slice(), songs, value: { id, name, songs } };
  return run.hudPlaylist.value;
}
/** Completed slots; the same array until a song's outcome changes. */
function flatCompleted(run) {
  const prior = run.hudCompleted;
  let count = 0, same = Boolean(prior);
  for (let i = 0; i < run.songs.length; i++) {
    const song = run.songs[i];
    if (song.end === "completed" && same) same = prior[count++] === (song.index ?? i);
  }
  if (same && count === prior.length) return prior;
  return run.hudCompleted = run.songs.flatMap((song, i) => song.end === "completed" ? [song.index ?? i] : []);
}
function flatGameView(snapshot) {
  const run = state.run, gameplay = snapshot?.services?.gameplay ?? flatUi.session;
  const session = gameplay?.session, mix = getAudioMixSnapshot();
  // The native projection selects the actual current score partition and owns
  // judgement age/cues. Never construct the full game snapshot in the frame tick.
  const hud = typeof game.getHostedGameplayHudSnapshot === "function" ? game.getHostedGameplayHudSnapshot() : null;
  const paused = session?.state === "paused_manual";
  const navigation = paused && Boolean(run.recipe) && typeof game.endHostedPlay === "function" &&
    (!run.xr || game.hostedAdvance === true) && !run.preparation && !run.exiting;
  // j5wxz: a station run stays in lock step with the station: no Skip or Next song.
  return { xr: Boolean(run.xr), pointerMode: run.xr ? null : vertical.pointerMode, lockStep: Boolean(run.playlist.station),
    interruption: run.interrupted ? { kind: run.interrupted.kind } : null,
    canRejoin: Boolean(run.interrupted && run.interrupted.kind !== "webcam" && paused && !flatUi.busy && !run.exiting && typeof game.rejoinHostedVr === "function"),
    playlist: flatPlaylist(run),
    playing: session?.state === "playing",
    currentIndex: run.position, nextSongIndex: run.position,
    completedIndices: flatCompleted(run),
    score: hud?.score, combo: hud?.combo, multiplier: hud?.multiplier ?? null, sign: hud?.sign, level: hud?.level, feedback: hud?.feedback,
    positionSec: hud?.positionSec, durationSec: hud?.durationSec, pauseHoldProgress: hud?.pauseHoldProgress,
    beatPhase: hud?.beatPhase ?? null,
    disabled: false,
    canPause: session?.state === "playing" && typeof game.pause === "function",
    canResume: paused && typeof game.resume === "function" && !flatUi.busy && !run.exiting && !run.preparation,
    canRestart: navigation,
    canEnd: gameRunActive(run, run.map) && !flatUi.busy && !run.exiting,
    controlsBusy: Boolean(flatUi.busy || run.exiting),
    canNextSong: navigation && Boolean(run.queue[run.position + 1]),
    canRecalibrate: paused && vertical.input !== "mouse" && !flatUi.busy && !run.exiting && !run.preparation &&
      typeof game.requestPausedBodyCalibration === "function" && typeof game.advancePausedBodyCalibration === "function" &&
      typeof game.cancelPausedBodyCalibration === "function" && game.canRequestPausedBodyCalibration?.() === true,
    volume: menuVolume(mix),
    busy: Boolean(flatUi.busy || run.exiting || !["playing", "countdown", "paused_manual"].includes(session?.state)) };
}

async function navigateWorkoutSong(command) {
  const run = state.run, map = run?.map, position = run?.position;
  if (!["restart", "nextSong"].includes(command) || !gameRunActive(run, map) || flatUi.busy || run.exiting || run.preparation ||
      flatUi.session?.session?.state !== "paused_manual" || !run.recipe || typeof game.endHostedPlay !== "function" ||
      (run.xr && game.hostedAdvance !== true)) return;
  const nextPosition = command === "restart" ? position : position + 1, next = run.queue[nextPosition];
  // Manual Next keeps the prepared lookahead for exactly this run and song.
  if (!next || !await stopHostedForNavigation(run, command === "nextSong" ? next : undefined)) return;
  if (!gameRunActive(run, map) || run.position !== position) return;
  // Next skips a song. Restart keeps the same slot and still requires a full finish.
  if (command === "nextSong") run.navigated = true;
  run.position = nextPosition; run.map = next;
  delete run.songEnding;
  await playSong(run);
}
// Progress callbacks only store data. The existing menu tick coalesces painting;
// preparation never awaits an animation frame or an idle callback.
function refreshSongPreparation() {
  const run = state.run, preparation = run?.preparation;
  if (!gameRunActive() || run.exiting || !preparation?.dirty) return;
  if (preparation.handoffUntil && preparation.status === 'loading' && !preparation.needsPose && performance.now() < preparation.handoffUntil) return;
  preparation.dirty = false;
  const view = flatGameView(), outgoing = run.songs.at(-1), job = preparation.job;
  // Queued/leased means the chart is not on the server yet: show the queue, not Up Next loading.
  const notConverted = preparation.status === "loading" && ["queued", "leased"].includes(job?.state);
  const outgoingIndex = outgoing?.index ?? (run.position - 1);
  const failure = preparation.audioBlocked ? "Click Retry to start audio." : "Couldn't load the next song.";
  showFlatGameplay("between", { ...view, preparing: true, busy: preparation.status === "loading",
    canCancel: true, canSkip: true, canRetry: ["error", "pending"].includes(preparation.status),
    signInRequired: preparation.signInRequired === true, audioBlocked: preparation.audioBlocked === true,
    conversionPending: preparation.status === "pending", detached: preparation.status === "pending",
    notConverted, queueState: notConverted ? job.state : undefined, queuePosition: notConverted ? job.queuePosition : undefined,
    etaSeconds: notConverted ? job.etaSeconds : undefined, etaSecondsMin: notConverted ? job.etaSecondsMin : undefined, etaSecondsMax: notConverted ? job.etaSecondsMax : undefined,
    etaOverdue: notConverted ? job.etaOverdue : undefined,
    pendingState: preparation.job?.state, pendingObservedAt: preparation.job?.observedAt,
    error: preparation.status === "error" ? failure : undefined,
    loadingProgress: preparation.status === "loading" ? preparation.operation?.loadingProgress : undefined,
    loadingProgressLimit: preparation.status === "loading" ? preparation.operation?.loadingProgressLimit : undefined,
    loadingPhase: preparation.phase, needsPose: preparation.needsPose, loadedBytes: preparation.loadedBytes ?? undefined, totalBytes: preparation.totalBytes ?? undefined,
    status: preparation.status === "pending" ? "Server conversion pending (last observed)" : preparation.status === "error" ? failure : "Preparing song",
    remainingSec: undefined, countdownPaused: undefined, score: outgoing?.score,
    nextSong: view.playlist.songs[run.position], lastSong: outgoing ? view.playlist.songs[outgoingIndex] : undefined,
    completionText: outgoing?.end === "completed" ? "Song complete" : "" });
}
function retrySongPreparation() {
  const run = state.run;
  if (!gameRunActive() || run.exiting || !["error", "pending"].includes(run.preparation?.status)) return;
  if (run.preparation.signInRequired && !auth.signedIn) {
    void stopHostedForNavigation(run).then(stopped => {
      if (!stopped || !gameRunActive(run)) return;
      backToMenu();
      if (!auth.signedIn) signIn();
    });
    return;
  }
  run.preparation.operation.cancel();
  nextSong.clear();
  run.stationAutoRetries = 0; // popm9: a manual Retry earns fresh automatic attempts.
  // yaseo: a station has moved on while the song failed: Retry joins the song playing now, with fresh requests.
  if (run.playlist.station) { game.graph?.wakeStationAudio?.(); void retryStation(run); return; }
  void playSong(run);
}
/** popm9: automatic rejoin attempts after a transient station fetch failure, and their spacing. */
const STATION_AUTO_RETRIES = 2, STATION_AUTO_RETRY_MS = 1500;
async function retryStation(run) {
  if (run.retrying) return;
  run.retrying = true;
  try {
    const playlist = await getStations().tuneIn(run.playlist.station.id);
    if (state.run !== run || run.exiting) return;
    if (!playlist) { backToMenu(); return; }
    const [map] = playlist.maps;
    run.queue = [...run.queue.slice(0, run.position), map];
    run.playlist = { ...playlist, maps: run.queue };
    run.map = map; run.afterCompletedSong = false;
    void playSong(run);
  } finally { run.retrying = false; }
}
async function stopHostedForNavigation(run, keepNext) {
  const map = run?.map;
  if (!gameRunActive(run, map) || run.exiting) return false;
  run.exiting = true;
  run.preparation?.operation.cancel();
  if (!keepNext || !nextSong.holds(run, keepNext)) nextSong.clear();
  flatUi.busy = true;
  if (flatUi.view) {
    flatUi.view = { ...flatUi.view, busy: true, controlsBusy: true, canEnd: false, canCancel: false, canSkip: false, canRetry: false };
    round5Host.update(flatUi.view);
  }
  try { await game.endHostedPlay("host"); }
  catch (error) {
    if (gameRunActive(run, map)) {
      run.exiting = false; flatUi.busy = false;
      if (run.preparation) { run.preparation.status = "error"; run.preparation.dirty = true; refreshSongPreparation(); }
      else if (flatUi.view) round5Host.update({ ...flatUi.view, busy: false });
      say("Could not exit the workout. Try again.");
    }
    return false;
  }
  if (!gameRunActive(run, map)) return false;
  run.exiting = false; flatUi.busy = false;
  return true;
}
async function skipPreparingSong() {
  const run = state.run;
  if (!gameRunActive() || !run.preparation || run.exiting) return;
  const next = run.queue[run.position + 1];
  // j5wxz: a station has nothing to skip to; Skip is hidden there, and never ends the workout.
  if (run.playlist.station) return;
  if (!next) { await exitActiveWorkout(); return; }
  if (!await stopHostedForNavigation(run)) return;
  // A skipped, unplayed song has no invented score or completion record.
  run.position += 1; run.map = next; run.afterCompletedSong = false;
  void playSong(run);
}
async function exitActiveWorkout() {
  const run = state.run;
  if (!gameRunActive() || run.exiting) return;
  const preparing = Boolean(run.preparation);
  run.exitSummary = null;
  if (!await stopHostedForNavigation(run)) return;
  if (preparing) backToMenu();
  else songEnded(run, "stopped", run.exitSummary ?? {});
}
function endWorkout() {
  if (!gameRunActive() || flatUi.busy) return;
  void exitActiveWorkout();
}
function showFlatGameplay(phase, view = flatUi.view) {
  if (!gameRunActive() || state.run.exiting || !["playing", "paused", "between"].includes(phase)) return;
  const run = state.run, map = run.map, ownerMenu = menu, ownerHost = round5Host;
  if (phase === "between") {
    if (run.preparation) game.releaseKeptScene?.();
    const priorIndex = view.nextSongIndex - 1;
    const outgoing = run.songs.findLast((song, i) => (song.index ?? i) === priorIndex && song.map?.id === run.queue[priorIndex]?.id);
    const finishedCurrent = !run.preparation && ["completed", "stopped"].includes(flatUi.session?.session?.state);
    // Native completion dwell precedes songEnded. Include its live result once,
    // without counting loading time, skipped songs or the incoming countdown.
    const results = run.songs.filter(song => song.end === "completed");
    if (finishedCurrent && flatUi.session.session.state === "completed" && !results.some(song => song.index === run.position)) {
      const partition = flatUi.session.scorePartitions?.[0];
      results.push({ timelinePositionMs: flatUi.session.session.timelinePositionMs, hits: partition?.hits,
        ...songActivity(flatUi.session.session, game.sessionInputKind, partition, savedWeightKg()) });
    }
    const total = key => results.length && results.every(song => Number.isFinite(song[key]) && song[key] >= 0)
      ? results.reduce((sum, song) => sum + song[key], 0) : undefined;
    const elapsedMs = total("timelinePositionMs"), calories = total("caloriesEstimate");
    view = { ...view, minutesSoFar: elapsedMs === undefined ? undefined : Math.round(elapsedMs / 6000) / 10,
      caloriesEstimate: calories === undefined ? undefined : Math.round(calories),
      hitsSoFar: total("hits"), outgoingSummary: outgoing, score: outgoing?.score ?? (finishedCurrent ? view.score : undefined),
      lastSong: finishedCurrent ? view.playlist.songs[run.position] : outgoing ? view.playlist.songs[priorIndex] : undefined,
      completionText: outgoing?.end === "completed" || (finishedCurrent && flatUi.session.session.state === "completed") ? view.completionText : "" };
  }
  // Use the same mapped beat and multiplier as the Playing HUD in both modes.
  const playing = phase === "playing" && view.playing === true;
  const active = playing && (view.multiplier === "x8" || view.multiplier === "×8");
  const intensity = feverEnvelope(playing, active);
  const beatEffectsEnabled = game.getWorkoutModifiersSnapshot().beatEffects !== false;
  view = { ...view, feverIntensity: beatEffectsEnabled ? intensity : 0 };
  menu.context.gameplayFever = playing && beatEffectsEnabled ? { active, intensity, beatPhase: view.beatPhase, positionSec: view.positionSec } : null;
  game.graph?.renderer?.setFever?.(active && beatEffectsEnabled, view.beatPhase, beatEffectsEnabled ? intensity : 0);
  flatUi.phase = phase; flatUi.view = view;
  // The mounted public host owns presentation in BOTH modes. Native gameplay,
  // controls, notes, field and the existing scene remain the authoritative owners.
  if (menu.hidden) menu.setHidden(false);
  backButton.hidden = true;
  // Workout Interrupted binds different actions: entering or leaving it rebuilds the Pause body.
  const interruption = view.interruption?.kind ?? null, sameBody = flatUi.interruption === interruption;
  flatUi.interruption = interruption;
  if (round5Host.active && round5Host.route === phase && sameBody) round5Host.update(view);
  else round5Host.show(phase, (kit) => (
    // xydoa: Between/Playing paint a few parts per frame too; building either at once stalled Quest 2 ~125 ms.
    kit.paintBudget = { ms: 4, parts: 4, pixels: 1.5e6 },
    phase === "between" ? renderBetweenV2(kit, view, {
    retry: retrySongPreparation, skip: skipPreparingSong, end: endWorkout,
  }) : phase === "paused" ? renderPausedV2(kit, view, {
    // Workout Interrupted: the primary action re-enters VR/AR; the webcam variant waits for the camera.
    resume: view.interruption ? (view.interruption.kind === "webcam" ? undefined : () => rejoinInterruptedRun(run, map))
      : typeof game.resume === "function" ? () => { void flatGameCommand("resume"); } : undefined,
    restart: typeof game.endHostedPlay === "function" && run.recipe && (!run.xr || game.hostedAdvance === true) ? () => { void flatGameCommand("restart"); } : undefined,
    nextSong: view.canNextSong ? () => { void flatGameCommand("nextSong"); } : undefined,
    recalibrate: view.canRecalibrate ? () => {
      if (menu === ownerMenu && round5Host === ownerHost && !ownerMenu.destroyed) void beginPausedCalibration(run, map);
    } : undefined,
    end: endWorkout,
    volume: (key, value) => {
      if (!gameRunActive(run, map) || flatUi.busy || run.exiting || !["music", "sfx"].includes(key) || !Number.isFinite(value)) return;
      const mix = getAudioMixSnapshot();
      setAudioMixSnapshot({ ...mix, [key === "music" ? "musicVolume" : "sfxVolume"]: Math.max(0, Math.min(10, Math.round(value))) / 10 });
      flatUi.view = { ...flatUi.view, volume: menuVolume(getAudioMixSnapshot()) };
      round5Host.update(flatUi.view);
    },
  }) : renderPlayingV2(kit, view, {
    xrVideo: run.xr ? media => { game.xrSongVideo = media; } : undefined,
    pause: typeof game.pause === "function" ? () => { void flatGameCommand("pause"); } : undefined,
  })));
  game.setHostedXrHudVisible(!(round5Host.active && ["playing", "between", "paused"].includes(round5Host.route)));
}
function pausedCalibrationIntentCurrent(intent) {
  return flatUi.calibration === intent && menu === intent.menu && round5Host === intent.host && !menu.destroyed &&
    gameRunActive(intent.run, intent.map) && !intent.run.exiting && !intent.run.preparation &&
    flatUi.session?.session?.state === "paused_manual";
}
function calibrationPrompt(xr, hand = null) {
  if (xr) return headsetPosePrompt(hand);
  return hand ? `Extend your ${hand} arm to the side. Keep your head and shoulders in frame.` : "Hold a T-pose to calibrate.";
}
function pausedCalibrationView(intent) {
  return { autoReturn: true, recalibrating: true, firstRun: false, returning: false, xrActive: Boolean(intent.run.xr),
    step: "framing", busy: true, continueEnabled: false, status: calibrationPrompt(intent.run.xr), error: "" };
}
async function beginPausedCalibration(run = state.run, map = run?.map) {
  if (!gameRunActive(run, map) || flatUi.busy || run.exiting || run.preparation ||
      !flatGameView().canRecalibrate) return;
  const intent = { run, map, menu, host: round5Host, preparing: true, saving: false, closing: false };
  flatUi.calibration = intent; flatUi.busy = true;
  const route = run.xr ? "setup-vr" : "setup-webcam";
  intent.host.show(route, (kit) => {
    kit.paintBudget = null;
    return renderOnboardingV2(kit, route, pausedCalibrationView(intent), {
      back: () => { void closePausedCalibration(intent); },
      // Completion is native-driven; the common view cannot skip the measured hold.
      continue: () => pollPausedCalibration(), enterVr: () => pollPausedCalibration(),
    });
  });
  game.setHostedXrHudVisible(false);
  try {
    // Frozen notes can sit closer than any menu plate. Hide only the playfield
    // while recalibrating, not the environment, camera, or shared UI.
    const field = !run.xr && game.graph?.renderer?.gameplayRoot;
    if (field?.enabled) { intent.hiddenField = field; field.enabled = false; }
    calibrationProfile.clearMode(run.xr ? "xr" : "webcam");
    calibrationUi.complete = false; calibrationUi.savedCommit = null;
    game.setWebcamCalibrationCaptureEnabled(!run.xr);
    await game.requestPausedBodyCalibration();
    if (!pausedCalibrationIntentCurrent(intent)) { await closePausedCalibration(intent, null, false); return; }
    intent.preparing = false;
  } catch (error) { await closePausedCalibration(intent, error); }
}
async function closePausedCalibration(intent, error = null, returnToPause = true) {
  if (flatUi.calibration !== intent || intent.closing) return;
  intent.closing = true;
  if (intent.hiddenField && intent.hiddenField === game.graph?.renderer?.gameplayRoot) intent.hiddenField.enabled = true;
  game.setWebcamCalibrationCaptureEnabled(false);
  try { await game.cancelPausedBodyCalibration(); }
  catch (failure) { error ??= failure; }
  if (flatUi.calibration !== intent) return;
  const current = pausedCalibrationIntentCurrent(intent);
  flatUi.calibration = null;
  if (state.run === intent.run && intent.run.map === intent.map) flatUi.busy = false;
  if (current && returnToPause) {
    showFlatGameplay("paused", flatGameView());
    if (error) say(`Could not recalibrate: ${message(error)}`);
  }
}
function pollPausedCalibration() {
  const intent = flatUi.calibration;
  if (!intent || intent.closing) return;
  if (!pausedCalibrationIntentCurrent(intent)) { void closePausedCalibration(intent, null, false); return; }
  if (intent.preparing) return;
  let snapshot;
  try { snapshot = game.advancePausedBodyCalibration(); }
  catch (error) { void closePausedCalibration(intent, error); return; }
  if (snapshot.status === "cancelled") { void closePausedCalibration(intent, new Error("Calibration was interrupted.")); return; }
  if (snapshot.source !== (intent.run.xr ? "xr" : "webcam")) { void closePausedCalibration(intent, new Error("Calibration input changed.")); return; }
  const frame = intent.run.xr ? null : game.getBodyTrackingSnapshot().feed;
  intent.host.update({ ...pausedCalibrationView(intent), frame, progress: snapshot.progress ?? null });
  if (snapshot.status !== "measured" || !snapshot.measuredProfile || intent.saving) return;
  game.setWebcamCalibrationCaptureEnabled(false);
  // Browser-local only, just like Setup; never adopt a restored or cached candidate.
  intent.saving = true;
  const measuredProfile = snapshot.measuredProfile;
  void persistCurrentBodyCalibration().then((saved) => {
    if (pausedCalibrationIntentCurrent(intent) && !intent.closing) {
      if (!saved) throw new Error("Measured calibration could not be saved.");
      calibrationUi.savedCommit = measuredProfile; calibrationUi.complete = true;
      void closePausedCalibration(intent);
    }
  }).catch((error) => { if (pausedCalibrationIntentCurrent(intent)) void closePausedCalibration(intent, error); })
    .finally(() => { intent.saving = false; });
}
function mountFlatGameplay(run) {
  if (!gameRunActive(run)) return;
  kitHost?.close();
  flatUi.run = run; flatUi.map = run.map;
  // One current service read at mount (not a full app snapshot per frame). The
  // existing native subscription owns subsequent state/countdown observations.
  flatUi.session = game.graph?.gameplay?.getSnapshot?.() ?? flatUi.session;
  if (!syncBetween(flatUi.session)) showFlatGameplay(flatUi.session?.session?.state === "paused_manual" ? "paused" : "playing", flatGameView());
}
async function flatGameCommand(command) {
  if (["restart", "nextSong"].includes(command)) return navigateWorkoutSong(command);
  const run = state.run, map = run?.map, session = flatUi.session?.session;
  if (!["pause", "resume"].includes(command) || !gameRunActive(run, map) || flatUi.busy || run.exiting || run.preparation ||
      typeof game[command] !== "function" || (command === "resume" ? session?.state !== "paused_manual" : !["playing", "countdown"].includes(session?.state))) return;
  flatUi.busy = true;
  round5Host.update({ ...flatUi.view, busy: true });
  try {
    // Public actions return their authoritative full snapshot once. The frame
    // path consumes only native lightweight HUD + observed session snapshots.
    if (command === "resume" && run.playlist?.station) game.graph?.wakeStationAudio?.();
    const snapshot = await (command === "pause" ? game.pause("round5_pause") : game.resume());
    if (!gameRunActive(run, map)) return;
    flatUi.session = snapshot?.services?.gameplay ?? flatUi.session;
    flatUi.busy = false; flatUi.betweenKey = null;
    if (!syncBetween(flatUi.session)) showFlatGameplay(flatUi.session?.session?.state === "paused_manual" ? "paused" : "playing", flatGameView(snapshot));
  } catch (error) {
    if (gameRunActive(run, map)) { flatUi.busy = false; say(`Could not ${command}: ${message(error)}`); syncFlatGameplay(flatUi.session); }
  } finally { if (state.run === run && run?.map === map) flatUi.busy = false; }
}
function showLaneCountdown() {
  const view = flatGameView(), fromPlaying = round5Host.route === "playing";
  // The next song's score is not live until it starts: show its opening values, not blanks.
  if (state.run.preparation && view.score === undefined) Object.assign(view, { score: 0, combo: 0, multiplier: "x1", positionSec: 0, durationSec: state.run.map.seconds });
  showFlatGameplay("playing", { ...view, busy: true });
  if (fromPlaying) return; // Song cards cross-fade.
  // Don't fade the outgoing menu across the digit. The kit owns disposal.
  for (const part of round5Host.kit.items) {
    if (part.removing) { part.hidden = true; part.root.enabled = false; }
  }
}
function syncBetween(gameplay) {
  const run = state.run;
  if (!gameRunActive() || flatUi.run !== run || flatUi.map !== run.map || run.exiting || run.preparation) return false;
  const session = gameplay?.session, countdown = gameplay?.countdown;
  const counting = session?.state === "countdown";
  if (!counting && !["calibrating", "paused_tracking"].includes(session?.state)) return false;
  // Native safety still pauses the clock. Leave the webcam athlete's HUD in place.
  if (!counting && !run.xr && vertical.input === 'webcam') return false;
  const value = counting && typeof countdown?.value === "number" && Number.isFinite(countdown.value) && countdown.value >= 0 ? countdown.value : undefined;
  if (playCountdown(gameplay)) {
    showLaneCountdown();
    return true;
  }
  const outgoing = run.songs.findLast((song, i) => (song.index ?? i) === run.position - 1 && song.map?.id === run.queue[run.position - 1]?.id);
  const view = flatGameView();
  // This also covers INITIAL, restarted and skipped-to songs. Only actual native
  // countdown values are shown; there is no local countdown or Start-now API.
  showFlatGameplay("between", { ...view, busy: false, preparing: true,
    canCancel: typeof game.endHostedPlay === "function", canSkip: false, canRetry: false, nextReady: false,
    score: outgoing?.score, outgoingSummary: outgoing, completionText: outgoing?.end === "completed" ? "Song complete" : "",
    nextSong: view.playlist.songs[run.position], lastSong: outgoing ? view.playlist.songs[run.position - 1] : undefined,
    mode: gameplayMode(), countdownPaused: false, remainingSec: value,
    needsPose: run.xr && game.hostedNeedsPose === true,
    loadingPhase: !counting && run.xr ? game.radioCountIdle?.(gameplay) ? "session-start" : "body-readiness" : counting ? value === undefined ? "Native countdown" : `Starts in ${value}` : session.state === "paused_tracking" ? "Tracking paused" : "Waiting for native calibration" });
  return true;
}
function syncFlatGameplay(gameplay = flatUi.session) {
  if (!gameRunActive() || flatUi.run !== state.run || flatUi.map !== state.run.map || state.run.exiting) return;
  if (gameplay !== undefined) flatUi.session = gameplay;
  // The lane sign can render the first digit before the start promise resolves.
  // A cached or late countdown must not replace Retry or pending recovery.
  if (state.run.preparation?.status === "loading" && playCountdown(gameplay)) {
    showLaneCountdown();
    return;
  }
  // Store actual readiness during preparation, without replacing its owned card.
  // Stop/session events while exiting are ignored before they can poison state.
  if (flatUi.busy || state.run.preparation) return;
  // Workout Interrupted holds the paused body until Re-enter, camera return or End workout.
  if (state.run.interrupted) { showFlatGameplay("paused", flatGameView()); return; }
  const session = gameplay?.session;
  const next = state.run.queue[state.run.position + 1];
  // nxvov: Up Next only when songEnded will actually advance (completed + a next
  // song). The final or a stopped song keeps an inert Playing view through the
  // native dwell; the hosted end then goes straight to Playlist Complete.
  if (session?.state === "completed" && next) {
    // The next song starts at once: keep the finished song's cards instead of flashing Up Next.
    if (state.run.xr && round5Host.route === "playing" && state.run.downloaded && nextSong.ready(state.run, next)) return;
    const run = state.run, view = flatGameView();
    // Native owns the actual completion dwell and end event. Display it without
    // recording a result, advancing a song, or restoring the old bitmap HUD.
    showFlatGameplay("between", { ...view, busy: true, preparing: true,
      canCancel: typeof game.endHostedPlay === "function", canSkip: false, canRetry: false, nextReady: false,
      nextSongIndex: run.position + 1, nextSong: view.playlist.songs[run.position + 1],
      lastSong: view.playlist.songs[run.position], completionText: "Song complete", loadingPhase: "Song complete" });
    return;
  }
  if (syncBetween(gameplay)) return;
  showFlatGameplay(session?.state === "paused_manual" ? "paused" : "playing", flatGameView());
}
function leaveRound5() {
  game.setWebcamCalibrationCaptureEnabled(false);
  vertical.songAudioPreview?.stop();
  clearPreviewPreparation();
  premiumTip?.close(); premiumTip = null;
  round5Host?.suspend(); game.setHostedXrHudVisible(true); overlays?.reset();
  state.coverCache?.beginRoute()();
}
function legacyPlace(id) {
  if (["library", "archive", "for-you"].includes(id)) return showRound5(id);
  // Stock UI is intentionally absent in this host. Never retire the current
  // page for an unbound legacy destination, even if the runtime accepts its ID.
  say(`Could not open ${id}: this page is not available.`);
  return false;
}
function largeMenuArtwork(variants) {
  state.coverCache?.select(variants);
  return state.coverCache?.hero(variants);
}
function menuArtwork(url, variants) {
  return state.coverCache ? state.coverCache.small(url, variants) : imageFor(url);
}
function pumpImages() { while (imagesLoading < 2 && imageQueue.length) imageQueue.shift()(); }
// One repaint per menu frame however many images arrived; a replaced menu app gets its own.
function imagesArrived() {
  const app = menu.app;
  if (imageRefreshApp === app) return;
  imageRefreshApp = app;
  app.once("update", () => { if (imageRefreshApp === app) imageRefreshApp = null; pumpImages(); refreshRound5(); });
}
function imageFor(url, fallback) {
  if (!url) return null;
  if (typeof url !== "string") return url;
  if (!covers.has(url)) {
    const image = new Image(); image.crossOrigin = "anonymous";
    covers.set(url, null);
    const done = (result) => { imagesLoading--; covers.set(url, result); imagesArrived(); };
    // decode() keeps the first drawImage from decoding the file on the main thread.
    // decode() may never settle while frames are paused (hidden page, XR), so it gets one second.
    image.onload = () => {
      let settled = false;
      const ready = () => { if (!settled) { settled = true; clearTimeout(timer); done(image); } };
      const timer = setTimeout(ready, 1000);
      image.decode().then(ready, ready);
    };
    image.onerror = () => done(false);
    imageQueue.push(() => { imagesLoading++; image.src = url; });
    pumpImages();
  }
  const loaded = covers.get(url);
  return loaded === false ? (fallback && fallback !== url ? imageFor(fallback) : null) : loaded;
}
function playlistView(p) {
  if (!p) return null;
  const theme = themeCatalog.themes.find((t) => t.id === (p.themeId ?? registry.current().id));
  const variants = p.coverVariants ?? (p.cover ? undefined : p.maps[0]?.coverVariants);
  return { id: p.id, name: p.name, owner: p.owner, coverImage: menuArtwork(p.cover ?? p.maps[0]?.cover, variants),
    heroArtwork: vertical.route === 'home' ? state.coverCache?.hero(variants) : null,
    songs: p.maps.map((m) => ({ id: m.id, title: m.songName, artist: m.artist,
      coverImage: vertical.route === 'home' ? null : menuArtwork(m.cover, m.coverVariants),
      length: Number.isFinite(m.seconds) ? `${Math.floor(m.seconds / 60)}:${String(Math.floor(m.seconds % 60)).padStart(2, "0")}` : null })),
    themeName: theme?.name ?? "", themeImage: imageFor(round5ThemePreviews[theme?.id] ?? theme?.previewUrl),
    themeNote: p.swapped ? DAILY_SWAPPED_TEXT : "" };
}
function gameplayMode() { return game.lastGameplayRulesetId?.startsWith("boxing_") ? "boxing" : "flow"; }
function syncDifficulty() {
  vertical.difficulty = game.setAthleteDifficulty(vertical.difficulty, { paid: paidWorkoutAccess() });
  return vertical.difficulty;
}
function nativeCalibrationIsCurrent(snapshot) {
  return snapshot?.fresh === true && snapshot?.tracking === true && ["measured", "restored"].includes(snapshot.status);
}
function hasSavedSetupCalibration(snapshot) {
  if (snapshot?.source !== calibrationSource()) return false;
  // Durable, validated geometry is not a claim that this frame is tracking.
  return (calibrationUi.returning || Boolean(calibrationUi.savedCommit)) &&
    !calibrationProfile.setup({ activeHand: calibrationProfile.activeHand() }).needsCalibration;
}
function trackingFailureReason(name) {
  if (["NotAllowedError", "SecurityError"].includes(name)) return "Camera is blocked";
  if (["NotFoundError", "NotReadableError", "OverconstrainedError"].includes(name)) return "Camera unavailable";
  return "Tracking couldn't load";
}
function webcamView() {
  const snapshot = game.getBodyTrackingSnapshot();
  let error = calibrationUi.error || null;
  if (!error && calibrationUi.tracking && snapshot.error) {
    // The snapshot can precede the rejection and carries only a sanitized message.
    // The video facade clears lastError on each new camera request.
    const failure = game.graph?.video?.describeStatus().lastError;
    error = trackingFailureReason(failure?.code === "camera_request_failed" ? failure.name : null);
  }
  if (calibrationUi.tracking && snapshot.downloading && !error) {
    const bytes = snapshot.progress;
    const progress = bytes?.verified === true && Number.isFinite(bytes.receivedBytes) && Number.isFinite(bytes.totalBytes) &&
      bytes.totalBytes > 0 && bytes.receivedBytes >= 0 && bytes.receivedBytes <= bytes.totalBytes ? bytes.receivedBytes / bytes.totalBytes : null;
    return { step: "tracking", busy: false, continueEnabled: false, progress,
      tracking: { state: "loading", label: "Preparing Webcam...", guidance: null, error: null, feed: null, retry: null } };
  }
  // The shared calibration screen mirrors the native feed. Only native pose
  // progress fills the circle, never model bytes or camera readiness.
  return { step: error ? "blocked" : "framing", frame: snapshot.feed ?? null,
    progress: calibrationUi.native?.progress ?? null, status: calibrationUi.status, error,
    busy: calibrationUi.busy, continueEnabled: calibrationUi.complete &&
      hasSavedSetupCalibration(calibrationUi.native) && !calibrationUi.busy };
}
function calibrationSource() { return calibrationProfile.inputMode() === "vr" ? "xr" : "webcam"; }
function chooseCalibrationHand(hand) {
  if (![null, "left", "right"].includes(hand) || hand === calibrationProfile.activeHand()) return;
  calibrationProfile.setActiveHand(hand);
  // Pending camera preparation reads the latest hand when it starts measurement.
  if (calibrationUi.tracking && !calibrationUi.trackingPassed) {
    refreshRound5();
    return;
  }
  ++calibrationUi.generation;
  calibrationUi.busy = false; calibrationUi.complete = false; calibrationUi.savedCommit = null;
  calibrationUi.returning = false; calibrationUi.recalibrating = true;
  calibrationUi.error = ""; calibrationUi.native = null; calibrationUi.requestKey = null;
  void game.cancelBodyCalibration().then(() => beginCalibrationSetup()).catch(error => {
    calibrationUi.error = message(error); refreshRound5();
  });
  refreshRound5();
}
function calibrationConfigurationKey() {
  const modifiers = game.getWorkoutModifiersSnapshot();
  return JSON.stringify([calibrationProfile.inputMode(), gameplayMode(), calibrationProfile.activeHand(), modifiers.seated, modifiers.mirror, Boolean(menu?.xr?.active)]);
}
function beginCameraTracking({ retry = false } = {}) {
  if (calibrationProfile.inputMode() !== "webcam" || vertical.route !== "setup-webcam") return;
  game.setWebcamCalibrationCaptureEnabled(false);
  if (!retry && game.getBodyTrackingSnapshot().state === "ready") {
    calibrationUi.enteredInput = "webcam";
    calibrationUi.tracking = false; calibrationUi.trackingPassed = true;
    void beginCalibrationSetup(); refreshRound5(); return;
  }
  const owner = ++calibrationUi.generation;
  calibrationUi.tracking = true; calibrationUi.trackingPassed = false;
  calibrationUi.busy = false; calibrationUi.error = ""; calibrationUi.requestKey = null;
  stopMenuCamera();
  // Model loading and native permission begin together, without blocking entry,
  // selection, Back or the live borrowed feed on account/profile network work.
  void game.prepareBodyTracking({ retry }).then((snapshot) => {
    if (owner !== calibrationUi.generation || !calibrationUi.tracking || snapshot.state !== "ready") return;
    continueCameraSetup();
  }).catch((error) => {
    if (owner !== calibrationUi.generation || !calibrationUi.tracking || error?.name === "AbortError") return;
    calibrationUi.error = trackingFailureReason(error?.name);
  }).finally(() => { if (owner === calibrationUi.generation) refreshRound5(); });
  refreshRound5();
}
function continueCameraSetup() {
  if (!calibrationUi.tracking) { finishCalibrationSetup(); return; }
  if (game.getBodyTrackingSnapshot().state !== "ready" || calibrationUi.error) return;
  calibrationUi.enteredInput = "webcam";
  calibrationUi.tracking = false; calibrationUi.trackingPassed = true;
  void beginCalibrationSetup();
  refreshRound5();
}
async function beginCalibrationSetup() {
  if (calibrationUi.busy || calibrationUi.tracking && !calibrationUi.trackingPassed) return;
  const input = calibrationProfile.inputMode();
  if (!input) { showRound5("setup"); return; }
  if (input === "vr" && !menu?.xr?.active) { showRound5("setup-vr"); return; }
  const owner = ++calibrationUi.generation;
  calibrationUi.busy = true; calibrationUi.error = ""; calibrationUi.complete = false;
  stopMenuCamera();
  try {
    if (owner !== calibrationUi.generation) return;
    const source = calibrationSource(), modifiers = game.getWorkoutModifiersSnapshot();
    // Webcam entry needs a new T-pose. Later menu changes may reuse that measurement.
    const compatible = (source === "xr" || Boolean(calibrationUi.savedCommit)) &&
      calibrationProfile.setup({ activeHand: calibrationProfile.activeHand() }).needsCalibration === false;
    const profile = !calibrationUi.recalibrating && compatible ? calibrationProfile.metrics()?.profiles[source] ?? null : null;
    calibrationUi.returning = profile !== null;
    if (profile === null && !["setup-webcam", "setup-vr"].includes(vertical.route)) showRound5(input === "vr" ? "setup-vr" : "setup-webcam");
    calibrationUi.restoreStarted = profile && input === "vr" ? Date.now() : null;
    calibrationUi.status = profile ? "" : calibrationPrompt(input === "vr", calibrationProfile.activeHand());
    calibrationUi.requestKey = calibrationConfigurationKey();
    game.setWebcamCalibrationCaptureEnabled(source === "webcam" && profile === null);
    const snapshot = await game.requestBodyCalibration({ source, activeHand: calibrationProfile.activeHand(), ...(profile === null ? {} : { profile }),
      host: { app: menu.app, camera: menu.context.camera, parent: menu.rig } });
    if (owner !== calibrationUi.generation) return;
    calibrationUi.native = snapshot;
    if (profile) calibrationUi.complete = true;
  } catch (error) {
    if (owner === calibrationUi.generation) {
      game.setWebcamCalibrationCaptureEnabled(false);
      calibrationUi.error = input === "webcam" ? trackingFailureReason(error?.name) : message(error);
      calibrationUi.native = null;
    }
  } finally {
    if (owner === calibrationUi.generation) {
      calibrationUi.busy = false;
      if (calibrationUi.complete && calibrationUi.returning) finishCalibrationSetup();
      else refreshRound5();
    }
  }
}
async function persistCurrentBodyCalibration() {
  const snapshot = game.getBodyCalibrationSnapshot();
  if (snapshot.status !== "measured" || !["webcam", "xr"].includes(snapshot.source)) return false;
  const measured = game.captureBodyMetrics(snapshot.source);
  if (!measured) return false;
  await calibrationProfile.saveMeasured({ schemaVersion: 1, profiles: { [snapshot.source]: measured } }, { calibrationMethod: "measured_t_pose" });
  return true;
}
function pollCalibrationSetup() {
  if (state.mode !== "menu") { calibrationUi.inGame = true; return; }
  if (starting || vertical.input === "mouse") return;
  if (calibrationUi.busy || Date.now() - calibrationUi.lastPoll < 66) return;
  calibrationUi.lastPoll = Date.now();
  const input = calibrationProfile.inputMode();
  if (!input) return;
  const setupRoute = ["setup-webcam", "setup-vr"].includes(vertical.route);
  const hold = calibrationUi.completionHold;
  if (hold) {
    if (hold.owner === calibrationUi.generation && hold.route === vertical.route) {
      if (calibrationUi.lastPoll < hold.until) return;
      calibrationUi.completionHold = null;
      finishCalibrationSetup();
      return;
    }
    calibrationUi.completionHold = null;
  }
  if (input === "webcam" && setupRoute && !calibrationUi.trackingPassed && !calibrationUi.requestKey && !calibrationUi.complete) {
    if (!calibrationUi.tracking) beginCameraTracking();
    return; // Preparation starts capture as soon as the camera and model are ready.
  }
  if (input === "vr" && !menu.xr.active) return;
  if (calibrationUi.inGame) {
    calibrationUi.inGame = false;
    calibrationUi.requestKey = null;
  }
  // Completion is a saved setup fact, not ownership of a live presong request.
  // Outside setup, poll only the native owner that was explicitly requested.
  if (!setupRoute && !calibrationUi.requestKey) return;
  const key = calibrationConfigurationKey();
  if (calibrationUi.requestKey !== key && (calibrationUi.complete || setupRoute) && !calibrationUi.error) {
    void beginCalibrationSetup(); return;
  }
  const snapshot = game.getBodyCalibrationSnapshot();
  calibrationUi.native = snapshot.source ? snapshot : null;
  if (snapshot.status === "cancelled") {
    game.setWebcamCalibrationCaptureEnabled(false);
    calibrationUi.complete = hasSavedSetupCalibration(snapshot); calibrationUi.requestKey = null;
    return;
  }
  if (snapshot.status === "measured" && snapshot.measuredProfile && calibrationUi.savedCommit !== snapshot.measuredProfile) {
    game.setWebcamCalibrationCaptureEnabled(false);
    const owner = calibrationUi.generation;
    calibrationUi.busy = true;
    void persistCurrentBodyCalibration().then((saved) => {
      if (owner === calibrationUi.generation && saved) {
        calibrationUi.savedCommit = snapshot.measuredProfile; calibrationUi.complete = true;
        calibrationUi.status = "Calibration complete.";
      }
    }).catch((error) => { if (owner === calibrationUi.generation) calibrationUi.error = message(error); })
      .finally(() => {
        if (owner !== calibrationUi.generation) return;
        calibrationUi.busy = false;
        if (calibrationUi.autoReturn && calibrationUi.savedCommit === snapshot.measuredProfile &&
            state.mode === "menu" && vertical.route === (input === "vr" ? "setup-vr" : "setup-webcam")) {
          calibrationUi.completionHold = { owner, route: vertical.route, until: Date.now() + 1000 };
        }
        refreshRound5();
      });
    return;
  }
  if (!nativeCalibrationIsCurrent(snapshot)) {
    calibrationUi.framingOk = false;
    // Keep completed geometry ready without claiming this frame is tracking.
    if (setupRoute) {
      calibrationUi.complete = hasSavedSetupCalibration(snapshot);
    }
    if (calibrationUi.returning && input === "webcam") calibrationUi.status = "step back into frame";
    // Temporary tracking loss does not replace the native owner or its genuine
    // measured candidate. Let current relaxed tracking recover in that owner.
    return;
  }
  const framing = snapshot.source === "webcam" ? game.getBodyFramingSnapshot() : null;
  const framed = !framing || framing.fresh && framing.fullBodyVisible;
  calibrationUi.framingOk = framed;
  calibrationUi.status = framed ? snapshot.status === "restored" ? "Your calibration is restored." : "Calibration complete." : "step back into frame";
  // Full-body framing is a menu prompt/check, never an added native all-legs
  // calibration/readiness rule and never a reason to overwrite saved geometry.
  calibrationUi.complete = hasSavedSetupCalibration(snapshot);
  // A new measurement still waits for the athlete's Continue gesture.
}
function chooseCalibrationInput(choice) {
  if (calibrationUi.busy) return;
  // AR and VR use the same controllers, calibration profile and page lock.
  const input = choice === "ar" ? "vr" : choice;
  if (input === "mouse") {
    ++calibrationUi.generation;
    vertical.input = "mouse";
    vertical.pointerMode = arDevice.kind() === "handheld" ? "touch" : "mouse";
    stopMenuCamera();
    return finishInputSetup();
  }
  if (!["webcam", "vr"].includes(input)) return;
  if (calibrationUi.enteredInput && calibrationUi.enteredInput !== input) { say("Refresh this page to change input mode."); return; }
  vertical.pointerMode = null;
  calibrationUi.xrMode = choice === "ar" ? "ar" : "vr";
  ++calibrationUi.generation;
  calibrationUi.tracking = false; calibrationUi.trackingPassed = false;
  void game.cancelBodyTracking().catch(() => {});
  if (input === "vr") void game.cancelBodyCalibration().catch(() => {});
  calibrationProfile.setInputMode(input);
  calibrationUi.autoReturn = input === "vr" || vertical.route === "setup";
  vertical.input = input;
  calibrationUi.complete = false; calibrationUi.savedCommit = null; calibrationUi.returning = false;
  calibrationUi.error = ""; calibrationUi.native = null; calibrationUi.requestKey = null;
  stopMenuCamera();
  showRound5(input === "vr" ? "setup-vr" : "setup-webcam");
  if (input === "webcam") { void releaseCalibrationVrEntry().catch((error) => say(message(error))); beginCameraTracking(); }
  else enterCalibrationVr(); // Native request stays on this trusted input-choice stack.
}
function enterCalibrationVr() {
  if (calibrationUi.busy) return;
  if (menu.xr.active) {
    calibrationUi.enteredInput = "vr";
    if (calibrationUi.complete) finishCalibrationSetup();
    else if (calibrationUi.error || !calibrationUi.requestKey) void beginCalibrationSetup();
    return;
  }
  const owner = calibrationUi.generation, host = menu;
  const entry = calibrationUi.vrEntry?.host === host && calibrationUi.vrEntry.pending
    ? calibrationUi.vrEntry : { host, pending: true, session: null, promise: null };
  calibrationUi.vrEntry = entry;
  calibrationUi.error = "";
  entry.promise = host.xr.enter(calibrationUi.xrMode ?? "vr");
  void entry.promise.then(() => {
    entry.pending = false; entry.session = host.app.xr.session;
    if (owner === calibrationUi.generation && vertical.route === "setup-vr") {
      calibrationUi.enteredInput = "vr";
      return beginCalibrationSetup();
    }
  }).catch(() => {
    if (calibrationUi.vrEntry !== entry) return;
    calibrationUi.vrEntry = null;
    if (owner === calibrationUi.generation && vertical.route === "setup-vr") {
      calibrationUi.error = calibrationUi.xrMode === "ar" ? "Couldn't start AR" : "Couldn't start VR";
      refreshRound5();
    }
  });
}
function releaseCalibrationVrEntry() {
  const entry = calibrationUi.vrEntry; calibrationUi.vrEntry = null;
  // End only the entry/session this setup created, never a borrowed existing XR session.
  return entry && (entry.pending || entry.host.app.xr.session === entry.session) ? entry.host.xr.end() : Promise.resolve();
}
function finishCalibrationSetup() {
  if (!calibrationUi.complete || calibrationUi.busy) return;
  const snapshot = game.getBodyCalibrationSnapshot();
  const saved = hasSavedSetupCalibration(snapshot);
  if (!saved) {
    calibrationUi.native = snapshot; calibrationUi.complete = saved; calibrationUi.framingOk = false;
    // No completed local geometry: a Continue gesture cannot manufacture it.
    refreshRound5(); return;
  }
  return finishInputSetup(() => {
    game.setWebcamCalibrationCaptureEnabled(false);
    if (snapshot.source === "xr") {
      calibrationUi.requestKey = null; calibrationUi.native = null;
      void game.cancelBodyCalibration().catch((error) => say(message(error)));
    }
    calibrationUi.autoReturn = false; calibrationUi.recalibrating = false;
    calibrationUi.vrEntry = null;
  });
}
function finishInputSetup(transfer = () => {}) {
  if (calibrationUi.busy) return;
  transfer();
  showRound5("home");
}
function bindLatestBanner() {
  // The loader replaces the banner children and sets the exit URL at DOMContentLoaded.
  function attach() {
    window.removeEventListener("load", attach);
    const banner = document.querySelector("#aerobeat-latest-banner");
    const link = banner?.querySelector("a");
    if (!banner || !link) return;
    const text = link.textContent.trim();
    const label = text === "2D VR emulator" ? `Enter ${text}` : text;
    const href = link.href;
    const identity = buildIdentityText(settingsIdentity);
    if (identity) {
      const version = document.createElement("button");
      version.type = "button";
      version.style.cssText = "pointer-events:auto;background:none;border:0;padding:0;color:inherit;font:inherit;cursor:pointer";
      version.textContent = identity;
      banner.prepend(version, " · ");
    }
    banner.addEventListener("click", event => openDemoMenu(event, label, href));
  }
  if (document.readyState === "complete") attach();
  else {
    window.addEventListener("DOMContentLoaded", attach, { once: true });
    // Async startup can finish between DOMContentLoaded and load.
    window.addEventListener("load", attach, { once: true });
  }
}

/** @param {Event} event @param {string} label @param {string} href */
function openDemoMenu(event, label, href) {
  if (!round5Host?.active || state.mode !== "menu") return;
  event.preventDefault();
  modalPopup({ kit: round5Host.kit, menu }, { name: "demo-menu", w: 540, rows: [
    { key: "setup", label: "Back to pre-shell" },
    { key: "emulator", label },
    { key: "close", label: "Close Demo menu" },
  ], onSelect: key => {
    // Don't let resting simulated wrists dwell on the card revealed under Close.
    if (key === "close") menu.hands.setPointer(null, null);
    if (key === "emulator") window.location.assign(href);
    if (key !== "setup") return;
    try { pickerStorage()?.removeItem(DEVICE_INPUT_KEY); }
    catch { say("Could not clear the remembered input."); return; }
    // A fresh page releases the camera, XR session and entered-input lock.
    window.location.reload();
  } });
}

function requestRecalibration() {
  if (state.mode !== "menu" || calibrationUi.busy || vertical.input === "mouse") return;
  const input = calibrationUi.enteredInput ?? calibrationProfile.inputMode();
  if (!input) { showRound5("setup"); return; }
  try { calibrationProfile.clearMode(input === "vr" ? "xr" : "webcam"); }
  catch (error) { say(message(error)); return; }
  calibrationUi.autoReturn = input === "vr" || vertical.route === "home";
  calibrationUi.recalibrating = true; calibrationUi.returning = false; calibrationUi.savedCommit = null;
  calibrationUi.complete = false; calibrationUi.native = null; calibrationUi.error = "";
  if (input) { vertical.input = input; showRound5(input === "vr" ? "setup-vr" : "setup-webcam"); void beginCalibrationSetup(); }
  else showRound5("setup");
}
async function cancelCalibrationSetup() {
  game.setWebcamCalibrationCaptureEnabled(false);
  ++calibrationUi.generation;
  calibrationUi.tracking = false; calibrationUi.trackingPassed = false;
  calibrationUi.busy = true;
  await releaseCalibrationVrEntry().catch((error) => say(message(error)));
  await game.cancelBodyTracking().catch((error) => say(message(error)));
  await game.cancelBodyCalibration().catch((error) => say(message(error)));
  calibrationUi.busy = false; calibrationUi.error = ""; calibrationUi.native = null;
  // Cancel never changes saved metrics or claims that the reset generation is ready.
  calibrationUi.autoReturn = false; calibrationUi.recalibrating = false; calibrationUi.complete = false; calibrationUi.requestKey = null;
  showRound5("setup"); // Back leaves measurement; a cleared mode is never silently restored.
}
// Read only the current week. A full auth refresh would also restart account setup.
async function refreshHomeWeek() {
  const athlete = auth.athlete;
  if (!athlete || athlete.ageRequired) return;
  const request = vertical.weekRequest = {};
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!tz) return;
    const { body } = await auth.api.request(`/v1/me?tz=${encodeURIComponent(tz)}`);
    if (request !== vertical.weekRequest || auth.athlete !== athlete || body?.athleteId !== athlete.athleteId || !body.progress) return;
    vertical.homeWeek = { athlete, progress: body.progress };
    if (["home", "weekly-goal"].includes(vertical.route)) refreshRound5();
  } catch { /* Keep the last known week if offline. */ }
}

function homePlaylistView(playlist) {
  const status = completionState('playlist', playlist);
  const completed = status === 'completed' ? true : status === 'not-completed' ? false : null;
  return { ...playlistView(playlist), completed };
}

function weekView() {
  const athlete = auth.athlete;
  if (!athlete) return { guestWeek: guestWeek(pickerStorage()) };
  const week = vertical.homeWeek?.athlete === athlete ? vertical.homeWeek.progress : athlete.progress;
  const saving = vertical.goalSave?.athlete === athlete;
  return { savingGoal: saving, progress: { ...week, goalDays: saving ? vertical.goalSave.goalDays : week?.goalDays ?? athlete.prefs?.goalDays ?? 3 } };
}

async function chooseGoal(goalDays) {
  const athlete = auth.athlete;
  if (!Number.isInteger(goalDays) || goalDays < 1 || goalDays > 7 || (athlete && vertical.goalSave?.athlete === athlete)) return;
  try {
    if (!athlete) guestWeek(pickerStorage(), { goalDays });
    else {
      vertical.goalSave = { athlete, goalDays };
      refreshRound5();
      const { status, body } = await auth.api.request("/v1/me/prefs", { method: "PUT", body: { goalDays } });
      if (auth.athlete !== athlete) return;
      if (status !== 200 || body?.prefs?.goalDays !== goalDays) throw new Error("Goal not saved");
      vertical.weekRequest = null;
      vertical.homeWeek = { athlete, progress: weekView().progress };
      void refreshHomeWeek();
    }
  } catch {
    if (auth.athlete === athlete) say("Couldn't save your weekly goal. Please try again.");
  } finally {
    if (vertical.goalSave?.athlete === athlete) vertical.goalSave = null;
    if (auth.athlete === athlete && ["home", "weekly-goal"].includes(vertical.route)) refreshRound5();
  }
}

// Browser-local only. Keep stable playlist IDs, never cached songs or access decisions.
// A BeatSaver Search song is presented as a one-song playlist (a4to5): it is bookmarked by
// its map id, so a newer map version keeps the bookmark, and keeps only display facts.
function searchSong(playlist) {
  return playlist?.source === 'beatsaver-search' && playlist.maps?.length === 1
    && playlist.maps[0].provider === 'beatsaver' && typeof playlist.maps[0].mapId === 'string' ? playlist.maps[0] : null;
}
function bookmarkKey(playlist) {
  const owner = auth.athlete?.athleteId, song = searchSong(playlist);
  const id = song ? `beatsaver:${song.mapId.toLowerCase()}`
    : isApiPlaylist(playlist) && playlist.id && !playlist.generated && !playlist.removed ? playlist.id : null;
  return owner && id ? `aerobeat.bookmark.v1:${JSON.stringify([owner, id])}` : null;
}
/** Song display facts kept with a song bookmark. @param {Record<string, any>} song */
function songBookmarkValue(song) {
  const keep = ['id', 'provider', 'mapId', 'versionHash', 'name', 'songName', 'artist', 'mapper', 'seconds', 'bpm', 'cover', 'coverVariants', 'beatsaverDifficulties', 'previewUrl', 'previewVersionHash'];
  return JSON.stringify(Object.fromEntries(keep.filter(k => song[k] !== undefined).map(k => [k, song[k]])));
}
function bookmarkValue(playlist) {
  const song = searchSong(playlist);
  return song ? songBookmarkValue(song) : '1';
}
// e47l: any BeatSaver song in a playlist Preview is bookmarked by its map id, exactly like a Search song.
/** @param {Record<string, any> | undefined} map */
function bookmarkableSong(map) {
  return map && !map.removed && !map.library && (map.provider ?? 'beatsaver') === 'beatsaver'
    && typeof map.mapId === 'string' && /^[0-9a-f]+$/i.test(map.mapId) ? map : null;
}
/** @param {Record<string, any> | undefined} map */
function songBookmarkKey(map) {
  const song = bookmarkableSong(map);
  return song ? bookmarkKey(searchSongPlaylist({ ...song, provider: 'beatsaver', mapId: song.mapId.toLowerCase() })) : null;
}
/** The song's bookmark state for its Preview panel: undefined when it can't be bookmarked, false for a guest.
 * @param {Record<string, any> | undefined} map */
function songSaved(map) {
  if (!bookmarkableSong(map)) return undefined;
  if (!auth.athlete) return false;
  const key = songBookmarkKey(map), storage = pickerStorage();
  if (!key || !storage) return null;
  try { return Boolean(storage.getItem(key)); } catch { return null; }
}
/** The cache changes at once; the account follows, and a refused change is undone. @param {string} key @param {boolean} saved @param {string} value */
function toggleBookmark(key, saved, value) {
  let sent;
  try { sent = bookmarkSync.toggle(key, saved, value); }
  catch { say("Couldn't update this bookmark. Please try again."); return; }
  refreshRound5();
  const owner = auth.athlete?.athleteId;
  void sent.then(ok => {
    if (ok || auth.athlete?.athleteId !== owner) return;
    say("Couldn't update this bookmark. Please try again.");
    refreshRound5();
  });
}
function playlistSaved(playlist) {
  const key = bookmarkKey(playlist), storage = pickerStorage();
  if (!key || !storage) return null;
  try { return Boolean(storage.getItem(key)); } catch { return null; }
}
/** Bookmarked Search songs for this athlete, as the same one-song playlists Search opens. */
function savedSearchSongs() {
  const owner = auth.athlete?.athleteId, storage = pickerStorage(), songs = [], uncovered = [];
  if (!owner || !storage) return songs;
  bookmarkCovers ??= new Map();
  try {
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      const prefix = 'aerobeat.bookmark.v1:';
      if (!key?.startsWith(prefix)) continue;
      const [who, id] = JSON.parse(key.slice(prefix.length));
      if (who !== owner || !/^beatsaver:[0-9a-f]+$/.test(id)) continue;
      const map = JSON.parse(storage.getItem(key) ?? 'null');
      // A song bookmarked from Recent or a playlist may have no version: Preview reads it from BeatSaver (8ok2).
      if (map?.provider === 'beatsaver' && typeof map.mapId === 'string' && (map.versionHash == null || typeof map.versionHash === 'string')) {
        // 8yh0: a song bookmarked before its BeatSaver details arrived has no cover; show the one looked up on this page.
        const lookup = !map.cover && !map.coverVariants ? map.mapId.toLowerCase() : null, cover = lookup && bookmarkCovers.get(lookup);
        if (lookup && !bookmarkCovers.has(lookup)) uncovered.push(lookup);
        songs.push(searchSongPlaylist({ id: map.mapId, ...map, ...(typeof cover === 'string' && { cover }) }));
      }
    }
  } catch { /* A damaged entry is skipped, never shown. */ }
  if (uncovered.length) lookUpBookmarkCovers(uncovered);
  return songs;
}
/** BeatSaver cover URLs for bookmarked songs saved without one (8yh0), by lowercase map id: the URL,
 * else null (looking it up, or none found). Looked up once per page. @type {Map<string, string|null>|undefined} */
var bookmarkCovers;
function lookUpBookmarkCovers(ids) {
  for (const id of ids) bookmarkCovers.set(id, null);
  void beatsaverDetails([{ songs: ids.map(mapId => ({ provider: 'beatsaver', mapId })) }], fetch).then(details => {
    let found = false;
    for (const id of ids) {
      const cover = details.get(id)?.cover;
      if (typeof cover === 'string') { bookmarkCovers.set(id, cover); found = true; }
    }
    // refreshRound5 repaints whichever menu page is open (History re-reads its known playlists) and never a workout.
    if (found) refreshRound5();
  }, () => {});
}
/** Bookmarked API playlists the loaded catalog no longer lists (8ok2), fetched once per athlete.
 * byId: the playlist, null when the API no longer offers it, 'loading', or 'failed' (retried on the next Library visit).
 * @type {{owner: string, byId: Map<string, ReturnType<typeof toMenuPlaylist>|null|'loading'|'failed'>}|undefined} */
var storedPlaylists;
function savedPlaylists(catalog) {
  const owner = auth.athlete?.athleteId, storage = pickerStorage(), found = [];
  if (!owner || !storage) return found;
  if (storedPlaylists?.owner !== owner) storedPlaylists = { owner, byId: new Map() };
  const cache = storedPlaylists, seen = new Set(catalog.map(p => p?.id));
  const prefix = 'aerobeat.bookmark.v1:';
  try {
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key?.startsWith(prefix)) continue;
      let who, id;
      try { [who, id] = JSON.parse(key.slice(prefix.length)); } catch { continue; }
      if (who !== owner || typeof id !== 'string' || !id || id.startsWith('beatsaver:') || seen.has(id) || storage.getItem(key) !== '1') continue;
      seen.add(id);
      const entry = cache.byId.get(id);
      if (entry?.maps) found.push(entry);
      if (entry !== undefined) continue;
      cache.byId.set(id, 'loading');
      void backgroundRead(`/v1/playlists/${encodeURIComponent(id)}`).catch(error => error?.status ? error : null).then(r => {
        if (storedPlaylists !== cache) return;
        const playlist = r?.status === 200 && r.body && String(r.body.id) === id ? toMenuPlaylist(r.body) : null;
        // A removed or deleted playlist keeps its bookmark but is not shown; any other failure is retried.
        const gone = playlist || r?.status === 404 || r?.status === 410;
        cache.byId.set(id, playlist && !playlist.removed && playlist.maps.length ? playlist : gone ? null : 'failed');
        if (cache.byId.get(id)?.maps && auth.athlete?.athleteId === owner && ["library", "archive", "for-you"].includes(vertical.route)) refreshRound5();
      });
    }
  } catch { /* A damaged entry is skipped, never shown. */ }
  return found;
}
function retryStoredPlaylists() {
  for (const [id, entry] of storedPlaylists?.byId ?? []) if (entry === 'failed') storedPlaylists.byId.delete(id);
}
function searchSongPlaylist(selected) {
  // Without a version the map ID alone names it, so the bookmark key stays beatsaver:<mapId>.
  return { id: selected.versionHash ? `beatsaver:${selected.mapId}@${selected.versionHash}` : `beatsaver:${selected.mapId}`, name: selected.songName,
    owner: selected.mapper, source: "beatsaver-search", cover: selected.cover ?? null,
    ...(selected.coverVariants && { coverVariants: selected.coverVariants }), maps: [selected] };
}

// Offline Home: with no connection, or no Daily, workouts saved on this device take the Daily's place.
/** @type {{owner: string|null, paid: boolean, items: any[]|null, check: number}} */
var offline;
/** The running Retry. @type {Promise<void>|null} */
var dailyRetry;
/** Songs already read back on this page: each read loads the whole song. @type {Set<string>} */
var offlineVerified;
function dailyFailed() { return !apiContent.reviewId && (Boolean(contentError) || content.playlistOfTheDay.source === "empty"); }
function homeOffline() { return dailyFailed() || !apiContent.reviewId && networkLost; }
/** While /v1/me cannot answer, the account last seen here: its sign-in is still stored. */
function offlineOwner() {
  if (auth.athlete) return auth.athlete.athleteId ?? null;
  if (!auth.unknown) return GUEST;
  try { return pickerStorage()?.getItem(LAST_ACCOUNT_KEY) ?? null; } catch { return null; }
}
function rememberOfflineRun(run) {
  const owner = run.guest ? run.accountUnknown ? offlineOwner() : GUEST : run.workoutOwner;
  if (!run.recipe || !run.playedFrom?.size || !owner) return;
  rememberOffline(pickerStorage(), owner, run.playlist, { recipe: run.recipe, selections: run.playedFrom });
  if (!run.playlist.offline) void saveOfflineCover(run.playlist, offlineCoverUrls(pickerStorage())).catch(() => {});
}
/** Undefined until the first check ends, so Home never flashes the error. */
function offlineHome() {
  if (!homeOffline() || !offline?.items) return undefined;
  const retrying = dailyRetry ? { retrying: true } : {};
  return offline.items.length ? { kind: "downloads", items: offline.items.map(homePlaylistView), ...retrying } : { kind: "unavailable", ...retrying };
}
/** Never during a workout: opening Home checks again. */
async function checkOffline() {
  if (!homeOffline() || state.mode !== "menu" || starting) return;
  const owner = offlineOwner(), paid = paidWorkoutAccess(), check = (offline?.check ?? 0) + 1;
  offline = { owner, paid, items: offline?.owner === owner && offline.paid === paid ? offline.items : null, check };
  const current = () => offline.check === check && state.mode === "menu" && !starting;
  const verified = offlineVerified ??= new Set();
  const stored = async saved => {
    const key = `${saved.collectionId}|${saved.packageId}`;
    if (!verified.has(key) && await songStored(game.graph?.authoring, saved)) verified.add(key);
    return verified.has(key);
  };
  let items = [];
  try {
    await game.ensureLibraryListed?.();
    items = await playableOffline({ rows: offlineWorkouts(pickerStorage(), owner), paid, stored, current });
    for (const item of items) {
      item.cover = await offlineCover(item).catch(() => null);
      delete item.coverVariants;
      for (const map of item.maps) { map.cover = item.cover; delete map.coverVariants; }
    }
  } catch { items = []; }
  if (!current()) return;
  offline.items = items;
  refreshHome();
}
function refreshHome() { if (["home", "weekly-goal"].includes(vertical.route)) refreshRound5(); }
/** A fresh load of the Daily and the archive, without reloading the page. */
function retryDaily() {
  if (dailyRetry || !homeOffline()) return;
  const wasLost = networkLost;
  dailyRetry = (async () => {
    if (auth.unknown) void auth.retry();
    let timer;
    try {
      const next = await Promise.race([apiContent.load({ quiet: true }), new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("no answer")), DAILY_WAIT_MS); })]);
      const loaded = next.playlistOfTheDay.source !== "empty";
      if (loaded || dailyFailed()) { // Never swap a loaded Daily or archive for a failed one.
        content = next.recommended.length ? next : { ...next, recommended: content.recommended }; contentError = "";
      }
      if (loaded && wasLost) networkLost = false;
    } catch (error) { if (dailyFailed()) contentError = `Could not load playlists: ${message(error)}`; }
    finally { clearTimeout(timer); }
  })().finally(() => { dailyRetry = null; void checkOffline(); refreshHome(); });
  refreshHome();
}
/** Back online: a loaded Daily returns at once, a failed one is loaded again. Waits for the menu. */
function reconnectHome() {
  if (networkLost || state.mode !== "menu" || starting) return;
  if (dailyFailed()) retryDaily(); else refreshHome();
}

function primaryView() {
  const shared = { paid: paidWorkoutAccess(), signedIn: Boolean(auth.athlete), accountUnknown: auth.unknown, profileIcon: currentProfileIcon(), loading: vertical.busy, error: vertical.error };
  if (["home", "weekly-goal"].includes(vertical.route)) return { ...shared, ...weekView(), handle: accountHandle(), tierLabel: tierLabel(state.athleteTier),
    offline: offlineHome(),
    // Still loading while this device's saved workouts are being checked.
    loading: dailyFailed() ? !offlineHome() : content.playlistOfTheDay.source === "loading" && !contentError, error: vertical.error || contentError,
    // The saved workouts, or the error, replace the Daily; until they are known a loaded Daily stays.
    daily: ["loading", "empty"].includes(content.playlistOfTheDay.source) || offlineHome() ? null : homePlaylistView(content.playlistOfTheDay),
    // With no connection only downloads can play; the newest playable ones are already shown above.
    cards: networkLost && offlineHome() ? [] : priorDailies(content).map(homePlaylistView),
    // Downloaded songs are Library destinations, not playlist-shaped Hero proxies.
    library: [] };
  if (vertical.route === "search") return { ...shared, ...getSearchController().snapshot, completionState,
    playlists: getSearchController().snapshot.tags.length ? [] : playlistSearchResults(content, getSearchController().snapshot.query, vertical.publicMusic),
    infinite: true,
    searchPosition: vertical.searchPosition?.results === getSearchController().snapshot.results ? vertical.searchPosition : null,
    searchFacets: vertical.searchFacets?.results === getSearchController().snapshot.results ? vertical.searchFacets.facets : null,
    searchFilter: vertical.searchFacets?.tab ?? null,
    error: vertical.error || getSearchController().snapshot.error,
    handle: accountHandle(), tierLabel: tierLabel(state.athleteTier) };
  if (vertical.route === "preview") {
    const choices = previewChoices(), modifiers = previewModifiers();
    const needsVr = choices.lane !== "off" && !menu.xr.active;
    syncPreviewReadiness();
    const readiness = previewReadinessView(vertical.playlist, previewQueue(vertical.previewOrder ?? vertical.playlist?.maps ?? [], vertical.songEdits), choices);
    const view = { ...shared, ...choices, modifiers, mouseWorkout: vertical.pointerMode === "mouse", video: videoEnabled(), difficulty: vertical.difficulty, xr: Boolean(menu.xr.active),
      handle: accountHandle(), tierLabel: tierLabel(state.athleteTier),
      obstaclesOff: modifiers.noObstacles ?? !getGameSetupSnapshot().obstaclesEnabled,
      playlist: playlistView(vertical.playlist), page: vertical.page, playDisabled: needsVr || modifiers.locked,
      playLocked: (choices.mode !== "flow" || choices.lane !== "off" || choices.knees === true) && !paidWorkoutAccess(),
      error: vertical.error || (needsVr ? "Lane changes require VR. Enter VR or choose lanes Off." : ""), startHint: readiness.startHint,
      useTheme: isThemePickerTier(state.athleteTier) ? readPlaylistThemeToggle(pickerStorage(), vertical.playlist?.id) !== false : Boolean(vertical.playlist?.themeId), progress: vertical.progress };
    const theme = themeCatalog.themes.find(entry => entry.id === vertical.playlist?.themeId);
    const selection = leaderboardBoard({ mode: choices.mode, difficulty: vertical.difficulty, charts: vertical.charts,
      maps: vertical.playlist.maps, songEdits: vertical.songEdits });
    const boards = boardChoices(vertical.playlist);
    const board = boards.find(item => item.id === vertical.boardSongId) ?? boards[0];
    const boardMap = board?.id && vertical.playlist.maps.find(map => songBoard(vertical.playlist, map)?.id === board.id);
    const song = songBoards.select(board?.id, auth.athlete, friendsCtl?.state.me?.enabled,
      songPosts.get(board?.id), boardMap?.provider);
    const globalScores = !board ? null : song ? { rows: song.global, loading: song.loading } : publicBoard.select(vertical.playlist, selection,
      vertical.playlistPost?.id === vertical.playlist.id ? vertical.playlistPost.pending : undefined);
    checkBoardAccess(song ?? globalScores, song ?? vertical.progress);
    const songProgress = song && (auth.athlete ? { mine: song.mine, last: song.last,
      completions: song.completions, friends: song.friends, loading: song.loading, personalFailed: !song.loading && !song.personal,
      friendsDisabled: !song.friendsEnabled, friendsFailed: !song.loading && !song.friends } : guestProgress(pickerStorage(), `song:${board.id}`) ?? {});
    return { ...view, model: previewScreenModel({ ...view, globalScores, songProgress, completionState, boardTitle: board?.title,
      boardMap,
      selectedSongId: song ? board?.id : null,
      boardCanCycle: boards.length > 1, charts: vertical.charts, sessionBoard: board && !song && sessionBoards.get(boardKey(vertical.playlist)),
      playlist: vertical.playlist, saved: playlistSaved(vertical.playlist), songSaved, songEdits: vertical.songEdits, previewOrder: vertical.previewOrder,
      limitedSongs: readiness.limited, largeArtwork: largeMenuArtwork, modeScoreLinesForSong: previewModeScoreLines,
      imageFor: menuArtwork, providerLogo: imageFor(BRAND_PROVIDER_LOGO_URL), theme, themeAllowed: isThemePickerTier(state.athleteTier),
      themeImage: imageFor(round5ThemePreviews[theme?.id] ?? theme?.previewUrl),
      songAudioPreview: vertical.songAudioPreview?.snapshot() }) };
  }
  if (vertical.route === "station") return stationView(shared);
  if (vertical.route === "options") return { ...shared, difficulty: vertical.difficulty, obstaclesOff: previewModifiers().noObstacles ?? !getGameSetupSnapshot().obstaclesEnabled, oneHanded: Boolean(previewModifiers().oneHanded) };
  return shared;
}
/** Radio station Preview: the normal Preview choices, without song speed (disabled on stations). */
function stationView(shared) {
  const station = getStations().station(vertical.stationId);
  const choices = previewChoices(), modifiers = previewModifiers();
  const needsVr = choices.lane !== "off" && !menu.xr.active;
  const view = { ...shared, ...choices, modifiers, mouseWorkout: vertical.pointerMode === "mouse", video: videoEnabled(), difficulty: vertical.difficulty, xr: Boolean(menu.xr.active),
    // The header names the athlete as the Library that leads here does, even without a handle.
    handle: menuIdentityView({}).handle, tierLabel: tierLabel(state.athleteTier),
    obstaclesOff: modifiers.noObstacles ?? !getGameSetupSnapshot().obstaclesEnabled };
  const base = previewScreenModel({ ...view, playlist: { id: station.id, name: station.name, maps: [] },
    imageFor: menuArtwork, providerLogo: imageFor(BRAND_PROVIDER_LOGO_URL) });
  const songAudioPreview = vertical.songAudioPreview?.snapshot();
  const model = stationPreviewModel(station, { proRequired: !paidWorkoutAccess(), busy: vertical.busy,
    // The same song Preview button as a playlist row.
    audioPreview: slot => slot.song && songAudioPreviewState({ ...slot.song, id: stationSongId(slot) }, { ...shared, songAudioPreview }),
    message: vertical.error || (needsVr ? "Lane changes require VR. Enter VR or choose lanes Off." : "") || null,
    settings: { difficulty: vertical.difficulty, beatsaverDifficulties: [] },
    modes: base.modes, mode: base.mode, modifiers: base.modifiers.filter(choice => choice.id !== "speed"), theme: null });
  const variants = stationCoverVariants(station.id);
  return { ...view, model: variants ? { ...model, playlist: { ...model.playlist, largeArtwork: () => largeMenuArtwork(variants) } } : model };
}
/** The station Preview row ID of a slot (web-ui stationPreviewModel). */
const stationSongId = slot => `slot:${slot.i}:${slot.startSec}`;
function stationCoverVariants(id) {
  return radioCoverVariants(id, radioCoverStyle(location.search), document.baseURI);
}
function stationCover(id) {
  const variants = stationCoverVariants(id);
  return variants ? menuArtwork(variants.png, variants) : null;
}
function getStations() {
  return vertical.stations ??= createStations({ api: { serverTime: () => auth.api.serverTime(), listStations: () => auth.api.listStations(),
  stationSchedule: id => auth.api.stationSchedule(id), stationStats: id => auth.api.stationStats(id) }, imageFor: url => menuArtwork(url),
  statsOwner: () => paidWorkoutAccess() ? auth.athlete?.athleteId ?? "" : null,
  coverFor: stationCover,
  onChange: () => { if (round5Host?.active && vertical.route === "station") refreshRound5(); } });
}
async function openStation(id) {
  const from = vertical.route;
  const stations = getStations();
  if (!await stations.open(id)) return;
  if (vertical.route !== from || state.mode !== "menu") { if (vertical.route !== "station") stations.close(); return; }
  vertical.stationId = id; vertical.error = "";
  showRound5("station");
}
/** Join the station's current song live (4cfzk.6.3 live entry). */
async function tuneIn(id) {
  if (!paidWorkoutAccess() || vertical.busy || starting || state.mode !== "menu") return;
  const playlist = await getStations().tuneIn(id);
  if (!playlist || vertical.route !== "station" || vertical.stationId !== id || starting) return;
  if (!admitWorkout(previewChoices())) return;
  await startRun("play", playlist, playlist.maps[0], Boolean(menu.xr.active), playlist.maps);
}
function getSearchController() {
  return vertical.searchController ??= createSearchController({ vendor: game.graph.vendor, request: (path, options) => auth.api.request(path, options),
    onChange: () => { vertical.error = ""; if (round5Host?.active && vertical.route === "search") refreshRound5(); },
    onSelect: selectSearchResult, initial: vertical.searchMemory ?? null,
    // Phone Search scrolls rows with its controls: cached rows while loading would keep a stale scroll.
    placeholders: () => !round5Host?.kit?.metrics.phonePortrait });
}
function setSongAudioPreview(songId, requestedPlaying, _part, _input) {
  if (!["preview", "station"].includes(vertical.route) || !round5Host?.active || vertical.busy || typeof requestedPlaying !== "boolean") return;
  const map = vertical.route === "station" ? stationSong(songId)
    : vertical.playlist?.maps?.find(entry => (entry.id ?? entry.mapId ?? entry.collectionId) === songId);
  if (!map) return;
  if (!requestedPlaying) {
    if (vertical.songAudioPreview?.snapshot().songId === songId) vertical.songAudioPreview.stop();
    return;
  }
  if (!songAudioPreviewAvailable(map, paidWorkoutAccess())) return;
  vertical.error = "";
  // General refresh also prepares Workout. Media acknowledgements only publish
  // this view; they must not create/change a prepared owner or select content.
  const publish = () => { if (round5Host?.active && ["preview", "station"].includes(vertical.route)) round5Host.update(primaryView()); };
  const preview = vertical.songAudioPreview ??= createSongAudioPreview({
    resolve: (selected, signal) => apiContent.previewAudioSource(selected, paidWorkoutAccess(), signal),
    getMusicVolume: () => getAudioMixSnapshot().musicVolume,
    subscribeMusicVolume: listener => subscribeAudioMix(listener, false),
    onChange: publish,
    onError: error => { vertical.error = message(error); publish(); say(`Could not preview audio: ${message(error)}`); },
  });
  void preview.setPlaying(map, true);
}
/** A listed slot's song on the open station, by its Preview row ID. */
function stationSong(songId) {
  const station = getStations().station(vertical.stationId);
  const slot = station && [station.now, ...station.next].find(entry => entry && stationSongId(entry) === songId);
  return slot?.song ? { ...slot.song, id: songId } : null;
}
/** The playable song a BeatSaver Search record becomes, for Preview and bookmarks alike. */
function searchSongFromMap(map, version = map.versions[0]) {
  // Activity and readiness use lower-case BeatSaver IDs for both Preview and bookmarks.
  const mapId = map.mapId.toLowerCase();
  return { id: mapId, provider: 'beatsaver', mapId, versionHash: version.hash,
    ...(map.coverVariants && { coverVariants: map.coverVariants }),
    ...(map.beatsaverDifficulties && { beatsaverDifficulties: map.beatsaverDifficulties }),
    name: map.mapName, songName: map.songName, artist: map.songAuthorName,
    ...(typeof map.description === 'string' && map.description.trim() && { description: map.description.trim() }),
    mapper: map.levelAuthorName, cover: map.coverVariants?.png ?? null, bpm: map.bpm, seconds: map.durationSeconds,
    ...(version.state === "Published" && typeof version.previewUrl === "string" ? { previewUrl: version.previewUrl } : {}) };
}
function selectSearchResult({ versionHash, map, version }) {
  // The normal generator currently resolves versions[0], never an older selected version.
  if (versionHash !== map.versions[0]?.hash) {
    vertical.error = "Only the latest map version can currently be generated.";
    refreshRound5(); return;
  }
  selectPlaylist(searchSongPlaylist(searchSongFromMap(map, version)));
}
/** Mapper levels for every BeatSaver song in the open Preview, however it was opened. Library
 * lists and older bookmarks may lack the version hash, so read it from BeatSaver first. The
 * hash stays local: map identities are used by song edits and song preparation. */
async function loadStoredLevels(playlist, preview = true) {
  // A song with mapper levels may still lack its published preview (4e0kw): look it up too.
  const pending = playlist.maps.filter(map => map.provider === 'beatsaver' && !map.library && !map.removed && (!Array.isArray(map.beatsaverDifficulties) || !map.previewUrl))
    .map(map => ({ map, mapId: String(map.mapId ?? map.id), versionHash: map.versionHash }));
  if (!pending.length) return;
  const unversioned = pending.filter(row => !row.versionHash);
  if (unversioned.length) {
    const details = await beatsaverDetails([{ songs: unversioned.map(({ mapId }) => ({ provider: 'beatsaver', mapId })) }], fetch);
    let addedDescription = false;
    for (const row of unversioned) {
      const detail = details.get(row.mapId.toLowerCase());
      row.versionHash = detail?.versionHash;
      if (!row.map.description && detail?.description) {
        row.map.description = detail.description;
        addedDescription = true;
      }
      // The row Preview plays BeatSaver's published preview, as a Home playlist row does (4e0kw).
      // Its version stays apart from versionHash, which song edits and preparation key on.
      if (detail?.versionHash && detail.previewUrl && !row.map.previewUrl) {
        row.map.previewUrl = detail.previewUrl; row.map.previewVersionHash = detail.versionHash;
        addedDescription = true;
      }
    }
    if (addedDescription && vertical.playlist === playlist && vertical.route === 'preview' && !vertical.busy && !starting && state.mode === 'menu') refreshRound5();
  }
  const known = pending.filter(row => row.versionHash && !Array.isArray(row.map.beatsaverDifficulties));
  if (!known.length) return;
  const rows = await chartReadiness((path, options) => auth.api.request(path, options), known);
  if (preview && (vertical.playlist !== playlist || vertical.route !== 'preview' || vertical.busy || starting || state.mode !== 'menu')) return;
  for (const { map, mapId, versionHash } of known) {
    const levels = rows.get(`${mapId.toLowerCase()}:${versionHash.toLowerCase()}`)?.beatsaverDifficulties;
    if (levels) map.beatsaverDifficulties = levels;
  }
  if (preview && rows.size) refreshRound5();
}
function selectPlaylist(playlist, initialSongId = null) {
  if (!playlist) return;
  // Presenters return their view object; only the catalog/controller owns playable maps.
  if (!Array.isArray(playlist.maps)) playlist = [...(vertical.route === "home" && homeOffline() ? offline?.items ?? [] : []), content.playlistOfTheDay, ...content.recommended,
    ...state.premium.archive, ...state.premium.forYou.map((entry) => entry.playlist)].find((p) => p.id === playlist.id);
  if (!playlist || playlist.source === "loading") return;
  if (playlist.removed) return openRemovedPlaylist(playlist);
  if (vertical.playlist !== playlist) vertical.songAudioPreview?.stop();
  void loadStoredLevels(playlist);
  vertical.previewReturn = ["search", "library", "archive", "for-you", "history"].includes(vertical.route) ? vertical.route : "home";
  // Provider and difficulty are paired session choices, not navigation defaults.
  vertical.charts ??= 'aerobeat';
  vertical.playlist = playlist; vertical.previewOrder = undefined; vertical.songEdits = undefined; vertical.page = 0; vertical.error = "";
  vertical.progress = auth.athlete ? undefined : guestProgress(pickerStorage(), playlist.id);
  vertical.progressMine = null;
  const boards = boardChoices(playlist);
  // Playlist comes first when available; song-only previews start on their first song.
  vertical.boardSongId = boards[0]?.id;
  songBoards.reset();
  publicBoard.reset();
  showRound5("preview", typeof initialSongId === "string" ? { initialSongId } : null);
  if (boards.some(item => !item.id)) void loadPlaylistProgress(playlist);
}
async function recoverSocialHandle(isCurrent) {
  const athlete = auth.athlete;
  if (!athlete?.athleteId || athlete.ageRequired || setup.handleOpen || !isCurrent()) return;
  // A denial alone can also be a tier or moderation decision. Confirm the
  // signed profile before opening setup, and ignore late account/route reads.
  const profile = await readNow('/v1/me').catch(() => null);
  if (profile?.status !== 200 || profile.body?.athleteId !== athlete.athleteId ||
      profile.body.ageRequired || profile.body.friends?.handle?.trim() ||
      auth.athlete !== athlete || !isCurrent()) return;
  await showHandlePlace();
}
// Preview preloads all audiences. Only act on a denial for the visible tab.
function checkBoardAccess(global, friends) {
  const tab = vertical.boardAudience;
  const denied = tab === 'global' && global?.globalForbidden ? global
    : tab === 'friends' && friends?.friendsForbidden ? friends : null;
  if (vertical.deniedBoard === denied) return;
  vertical.deniedBoard = denied;
  if (denied) void recoverSocialHandle(() => vertical.route === 'preview' && round5Host?.active &&
    !vertical.busy && !starting && vertical.boardAudience === tab && vertical.deniedBoard === denied);
}
const requestScores = (path, options) => auth.api.request(path, options);
function refreshScores() {
  // Score reads must not start song preparation through refreshRound5.
  if (vertical.route === 'preview' && round5Host?.active) round5Host.update(primaryView());
}
const publicBoard = createGlobalScores(requestScores, refreshScores);
const songPosts = new Map();
const songBoards = createSongBoards(requestScores, refreshScores);
async function loadPlaylistProgress(playlist) {
  const athlete = auth.athlete;
  if (!athlete || athlete.ageRequired) return;
  const friendsDisabled = !friendsCtl?.state.me?.enabled;
  const progress = vertical.progress = { loading: true, friendsDisabled };
  refreshScores();
  const current = () => vertical.progress === progress && auth.athlete === athlete && vertical.playlist === playlist && round5Host?.active && vertical.route === 'preview';
  if (vertical.playlistPost?.id === playlist.id) await vertical.playlistPost.pending;
  if (!current()) return;
  const [personal, shared] = await Promise.all([
    readScore(() => readNow(`/v1/leaderboards/playlists/${encodeURIComponent(playlist.id)}?audience=personal`), current),
    friendsDisabled ? null : readScore(() => requestScores(`/v1/friends/playlist/${encodeURIComponent(playlist.id)}`), current),
  ]);
  if (!current()) return;
  const history = personal?.status === 200 ? personal.body : null;
  const friends = shared?.status === 200 ? shared.body?.friends : null;
  vertical.progressMine = history?.mine ?? null;
  vertical.progress = { mine: vertical.progressMine, last: history?.last, completions: history?.completionCount,
    personalFailed: !history || typeof history !== 'object' || !('mine' in history && 'last' in history), friendsDisabled,
    friendsForbidden: shared?.status === 403,
    friendsFailed: !friendsDisabled && !Array.isArray(friends), friends: Array.isArray(friends) ? friends : [] };
  refreshScores();
}
// Three independent axes; knees belongs to game setup, never the six WorkoutModifiers.
function previewChoices() {
  // A downloaded workout can only play the mode its charts were saved in.
  if (vertical.route === "preview" && vertical.playlist?.offline) return vertical.playlist.recipe.musicalVariants;
  const setup = getGameSetupSnapshot();
  // Clear stale On after sign-out/downgrade at the actual native preference owner,
  // not just in the row drawing. Entitled explicit choices survive Preview/runs.
  if (!paidWorkoutAccess()) {
    vertical.previewLane = "off";
    vertical.previewKnees = false;
    if (setup.kneeStrikesEnabled === true && state.mode === "menu" && !game.getWorkoutModifiersSnapshot().locked) setGameSetupSnapshot({ ...setup, kneeStrikesEnabled: false });
  }
  // A restored lane applies only in VR, so a flat session never inherits a VR-only choice.
  const savedLane = vertical.previewLaneXr !== undefined && menu.xr.active ? vertical.previewLaneXr : undefined;
  const choices = { mode: vertical.previewMode ?? gameplayMode(), lane: vertical.previewLane ?? savedLane ?? "off",
    knees: paidWorkoutAccess() && (vertical.previewKnees ?? setup.kneeStrikesEnabled) === true };
  return choices;
}
/**
 * A new centre difficulty/chart choice clears every song's chart edit, but never skips or
 * unrelated edits. A song's BeatSaver chart plays Flow in any setup (Derrick, Jan 1), so a
 * mode, lane or knee change keeps it; this supersedes the Dec 21 cd1v7 reset.
 */
function clearSongChartEdits() {
  if (!vertical.songEdits) return;
  let edits = null;
  for (const [map, edit] of vertical.songEdits) {
    if (edit?.charts == null && edit?.difficulty == null) continue;
    edits ??= new Map(vertical.songEdits);
    const { charts, difficulty, ...rest } = edit;
    if (Object.keys(rest).length) edits.set(map, rest); else edits.delete(map);
  }
  if (edits) vertical.songEdits = edits.size ? edits : undefined;
}
// Existing selected-v1 contract; the run captures it before any await, then
// carries it through pick/poll/package/audio and package-bound native selection.
function previewRecipe() {
  return { musicalVariants: { profile: "selected-v1", ...previewChoices() } };
}
function paidWorkoutAccess() { return state.athleteTier === "paid" || state.athleteTier === "admin"; }
function requirePaidWorkout() {
  if (paidWorkoutAccess()) return true;
  say("Boxing, Mixed and Pro modifiers are part of AeroBeat Premium."); return false;
}
function previewModifiers() {
  const current = game.getWorkoutModifiersSnapshot();
  // Withdraw paid choices on downgrade, but retain free accessibility and never mutate a live run.
  const free = { mirror: false, speed: 1, ghostNotes: false, noHop: false };
  if (!paidWorkoutAccess() && Object.entries(free).some(([key, value]) => vertical.previewModifiers?.[key] !== value)) vertical.previewModifiers = { ...vertical.previewModifiers, ...free };
  const modifiers = { ...current, beatEffects: state.beatEffects, noObstacles: Boolean(current.noObstacles) || getGameSetupSnapshot().obstaclesEnabled === false, ...vertical.previewModifiers, seated: false, locked: current.locked };
  if (vertical.pointerMode === "mouse") {
    modifiers.oneHanded = vertical.mouseHand ?? "right";
    modifiers.mirror = false;
  }
  return modifiers;
}
// Music is free; only the requested workout features require a paid account.
function admitWorkout(choices) {
  const modifiers = previewModifiers();
  if (modifiers.locked) { say("Finish or exit the current workout before starting another."); return false; }
  // Lane charts use native XR equipment and renderer pivots. A retained Preview
  // choice after XR exit must not start a webcam/flat directional workout.
  if (choices.lane !== "off" && !menu.xr.active) { say("Lane changes require VR. Enter VR or choose lanes Off."); return false; }
  const modified = modifiers.speed !== 1 || modifiers.mirror || modifiers.ghostNotes || modifiers.noHop;
  return (choices.mode === "flow" && choices.lane === "off" && choices.knees !== true && !modified) || requirePaidWorkout();
}
async function selectMode(mode) {
  if (vertical.playlist?.offline) { say("This downloaded workout plays in the mode it was saved in."); return; }
  if (vertical.busy || state.mode !== "menu" || game.getWorkoutModifiersSnapshot().locked || !["flow", "boxing", "mixed"].includes(mode)) return;
  if (mode !== "flow" && !requirePaidWorkout()) return;
  // A loaded playlist's mode remains a view choice; only Workout applies it.
  vertical.previewMode = mode; vertical.error = "";
  try { savePreviewChoices(); } catch { /* Keep the session choice when storage is blocked. */ }
  refreshRound5();
}
function selectPreviewLane(lane) {
  if (vertical.playlist?.offline) { say("This downloaded workout plays in the mode it was saved in."); return; }
  if (vertical.busy || state.mode !== "menu" || game.getWorkoutModifiersSnapshot().locked || !menu.xr.active || !["off", "90", "360"].includes(lane)) return;
  if (!requirePaidWorkout()) return;
  vertical.previewLane = lane; vertical.error = "";
  try { savePreviewChoices(); } catch { /* Keep the session choice when storage is blocked. */ }
  refreshRound5();
}
function selectPreviewKnees(on) {
  if (vertical.playlist?.offline) { say("This downloaded workout plays in the mode it was saved in."); return; }
  if (vertical.busy || state.mode !== "menu" || game.getWorkoutModifiersSnapshot().locked) return;
  if (!requirePaidWorkout()) return;
  vertical.previewKnees = on === true;
  try { savePreviewChoices(); } catch { /* Keep the session choice when storage is blocked. */ }
  refreshRound5();
}
function selectPreviewModifier(key, value) {
  if (vertical.busy || state.mode !== "menu" || game.getWorkoutModifiersSnapshot().locked) return;
  if (key === "video") {
    videos.set(auth.athlete?.athleteId, value);
    refreshRound5();
    return;
  }
  if (!["noObstacles", "noBombs", "oneHanded", "mirror", "speed", "ghostNotes", "noHop", "earlySpawn", "beatEffects"].includes(key)) return;
  if (vertical.pointerMode === "mouse" && (key === "mirror" || (key === "oneHanded" && !["left", "right"].includes(value)))) return;
  if (key === "beatEffects" && typeof value !== "boolean") return;
  if (!["oneHanded", "beatEffects", "noObstacles", "noBombs", "earlySpawn"].includes(key) && !requirePaidWorkout()) return;
  // Keep mouse-only hand and mirror overrides out of the other inputs' saved choices.
  if (vertical.pointerMode === "mouse" && key === "oneHanded") {
    vertical.mouseHand = value;
    vertical.error = ""; refreshRound5(); return;
  }
  const { locked, ...current } = vertical.pointerMode === "mouse" ? vertical.previewModifiers ?? {} : previewModifiers();
  vertical.previewModifiers = { ...current, [key]: value };
  if (key !== "beatEffects") try { savePreviewChoices(); } catch { /* Keep the session choice when storage is blocked. */ }
  if (key === "beatEffects") {
    state.beatEffects = value;
    try { pickerStorage()?.setItem("aerobeat.beatEffects", value ? "on" : "off"); }
    catch { /* Keep the session choice when storage is blocked. */ }
  }
  vertical.error = ""; refreshRound5();
}
// p9e00: Preview mode, lanes, knees and modifiers carry across playlists and reloads.
// A function, not a const: `vertical` reads the saved choices before this line runs.
function previewChoicesKey() { return "aerobeat.previewChoices.v1"; }
/** The validated saved choices, or null. Applied by restorePreviewChoices once the tier is known. */
function readPreviewChoices() {
  try {
    const value = JSON.parse(pickerStorage()?.getItem(previewChoicesKey()) ?? "null");
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const saved = value.modifiers && typeof value.modifiers === "object" ? value.modifiers : {}, modifiers = {};
    for (const key of ["noObstacles", "noBombs", "mirror", "ghostNotes", "noHop"]) if (typeof saved[key] === "boolean") modifiers[key] = saved[key];
    if (typeof saved.earlySpawn === 'boolean') modifiers.earlySpawn = saved.earlySpawn ? 'full' : 'off';
    else if (['off', 'half', 'full'].includes(saved.earlySpawn)) modifiers.earlySpawn = saved.earlySpawn;
    if ([0.75, 1, 1.25].includes(saved.speed)) modifiers.speed = saved.speed;
    if ([null, "left", "right"].includes(saved.oneHanded)) modifiers.oneHanded = saved.oneHanded;
    if (modifiers.mirror && modifiers.oneHanded) delete modifiers.mirror; // Never an unsupported combination.
    return { ...(["flow", "boxing", "mixed"].includes(value.mode) && { mode: value.mode }),
      ...(["off", "90", "360"].includes(value.lane) && { lane: value.lane }),
      ...(typeof value.knees === "boolean" && { knees: value.knees }), modifiers };
  } catch { return null; }
}
/** Free choices (Flow, one-handed and comfort modifiers) always restore. Paid choices wait for a paid
 * tier: a Free or Guest athlete with a saved Mixed gets Flow and no upsell. */
function restorePreviewChoices() {
  const paid = paidWorkoutAccess();
  // Free and Guest keep the saved record armed, so saved paid choices apply again
  // when the tier becomes paid on this page (Guest -> paid, paid -> free -> paid).
  if (!paid) vertical.restoredPreview = readPreviewChoices();
  const saved = vertical.restoredPreview;
  if (!saved || state.mode !== "menu" || game.getWorkoutModifiersSnapshot().locked) return;
  const { oneHanded, noObstacles, noBombs, earlySpawn, ...paidModifiers } = saved.modifiers;
  vertical.previewModifiers = { ...vertical.previewModifiers, seated: false, ...(oneHanded !== undefined && { oneHanded }),
    ...(noObstacles !== undefined && { noObstacles }), ...(noBombs !== undefined && { noBombs }), ...(earlySpawn !== undefined && { earlySpawn }),
    ...(paid && paidModifiers) };
  if (!paid) { if (saved.mode !== undefined) vertical.previewMode = "flow"; return; }
  if (saved.mode !== undefined) vertical.previewMode = saved.mode;
  if (saved.knees !== undefined) vertical.previewKnees = saved.knees;
  // The Free/Guest reset forces previewLane "off"; it must not shadow the saved lane.
  if (saved.lane !== undefined) { vertical.previewLaneXr = saved.lane; delete vertical.previewLane; }
  delete vertical.restoredPreview;
}
function savePreviewChoices() {
  const { locked, beatEffects, seated, ...modifiers } = vertical.previewModifiers ?? {};
  // Free and Guest choices change only the free modifiers; saved paid choices wait for a paid tier.
  const prior = paidWorkoutAccess() ? null : readPreviewChoices();
  pickerStorage()?.setItem(previewChoicesKey(), JSON.stringify(prior
    ? { ...prior, modifiers: { ...prior.modifiers, oneHanded: modifiers.oneHanded ?? null,
      noObstacles: modifiers.noObstacles === true, noBombs: modifiers.noBombs === true, earlySpawn: modifiers.earlySpawn ?? 'off' } }
    : { mode: vertical.previewMode, lane: vertical.previewLane ?? vertical.previewLaneXr, knees: vertical.previewKnees, modifiers }));
  // A paid choice supersedes anything still waiting to be restored.
  if (prior) vertical.restoredPreview = readPreviewChoices(); else delete vertical.restoredPreview;
}
/** Preview owns only the existing preparation slot, never native selection or Play. */
function clearPreviewPreparation() {
  if (!vertical.previewPreparation) return;
  vertical.previewPreparation.variants?.abort();
  vertical.previewPreparation = null;
  nextSong.clear();
}
/** p9e00: once song 1's selected variant is prepared, store the other already generated
 * variants' raw package bytes (GET-only, never imported), so a later choice reads
 * them from the cache. Paid only: the service denies selected variants to Free and
 * Guest. Lane variants only in VR. One at a time; a new owner aborts the rest. */
function cachePreviewVariants(owner) {
  const map = owner.map, edit = owner.settings.songEdits?.get(map);
  if (typeof apiContent.cacheVariants !== "function" || !paidWorkoutAccess() || songChartChoice(map, owner.settings, edit).charts === "beatsaver") return;
  const { mode, lane, knees } = owner.recipe.musicalVariants;
  const modes = [mode, ...["flow", "boxing", "mixed"].filter(value => value !== mode)], variants = [];
  for (const l of ["off", ...(menu?.xr?.active ? ["90", "360"] : [])]) for (const m of modes) for (const k of [knees, !knees]) {
    // The ordinary family (Flow, lanes Off, knees Off) has no selector or digest-keyed cache.
    if ((m !== mode || l !== lane || k !== knees) && (m !== "flow" || l !== "off" || k)) variants.push({ mode: m, lane: l, knees: k });
  }
  owner.variants = new AbortController();
  const song = apiContent.isApiSong(map) ? map : { ...map, provider: "beatsaver", mapId: map.id };
  void apiContent.cacheVariants(song, variants, owner.variants.signal);
}
// `selected` is the opened playlist's Preview song choices, if any.
function workoutPreparationSnapshot(playlist, choices = previewChoices(),
  selected = playlist === vertical.playlist ? { charts: vertical.charts, songEdits: vertical.songEdits } : null) {
  const { locked, ...modifiers } = previewModifiers();
  return { recipe: createRunRecipe(choices), settings: Object.freeze({ modifiers: Object.freeze(modifiers),
    difficulty: vertical.difficulty,
    ...(selected && { charts: selected.charts }),
    ...(selected?.songEdits && { songEdits: selected.songEdits }),
    useTheme: isThemePickerTier(state.athleteTier) ? readPlaylistThemeToggle(pickerStorage(), playlist.id) !== false : true }),
    athlete: auth.athlete, tier: state.athleteTier, authGeneration: vertical.previewAuthGeneration,
    graph: game.graph, connectionGeneration: game.connectedGeneration, menu, profileGeneration: calibrationUi.generation,
    profileCommit: calibrationUi.savedCommit };
}
function matchingPreviewPreparation(owner, playlist, map, snapshot) {
  // Only package-relevant settings: modifiers and theme apply at Workout start.
  const prepared = settings => JSON.stringify({ ...settings, modifiers: undefined, useTheme: undefined });
  return owner?.playlist === playlist && owner.map === map && owner.settings.songEdits === snapshot.settings.songEdits &&
    ["athlete", "tier", "authGeneration", "graph", "connectionGeneration", "menu", "profileGeneration", "profileCommit"]
      .every((key) => owner[key] === snapshot[key]) &&
    // Ordinary Flow/Boxing share the same complete family; only selected API axes
    // change acquired data. Native mode is still captured/applied by Workout.
    JSON.stringify(selectedApiRecipe(owner.recipe)) === JSON.stringify(selectedApiRecipe(snapshot.recipe)) && prepared(owner.settings) === prepared(snapshot.settings);
}
// Read only the existing, exact preparation. Tooltip reads never pick a song.
function previewModeScoreLines(map) {
  const owner = vertical.previewPreparation, selection = owner?.scoreSelection;
  if (vertical.route !== 'preview' || !selection || owner.map !== map ||
      !matchingPreviewPreparation(owner, vertical.playlist, map, workoutPreparationSnapshot(vertical.playlist))) return undefined;
  const { mode, knees } = previewChoices();
  // Singleton knee replacement depends on the live authored plan, not these totals.
  if (knees && owner.settings.modifiers.oneHanded) return undefined;
  const family = game.memorySongFamilies?.get(selection.collectionId);
  if (!family || family.signal?.aborted || family.graph !== game.graph || family.generation !== game.connectedGeneration) return undefined;
  const entry = family.bundle?.packages?.find(row => (row.packageId ?? row.package?.packageId) === selection.packageId);
  const factor = startingSongScoreFactor(entry, menu.xr.active ? 'xr' : 'camera', mode);
  return factor === null ? undefined : { [mode]: `${factor.toFixed(2)}× score` };
}

/** The one speculative first song: the open Preview playlist's first queued song. */
function speculativeFirstSong() {
  const playlist = vertical.playlist;
  return { playlist, map: previewQueue(vertical.previewOrder ?? playlist?.maps ?? [], vertical.songEdits)[0] };
}
// Everything preparePreviewSong reads, as cheap identities/generations. A frame
// tick skips the full snapshot (choices, modifiers, theme storage, JSON) when
// none changed. Other callers always recompute, and Workout start re-checks the
// owner against a fresh snapshot, so an unkeyed change costs reuse, not safety.
function previewPreparationKey() {
  const playlist = vertical.playlist;
  return [vertical.route, playlist, playlist?.maps, playlist?.removed, playlist?.source, content.sources?.playlistOfTheDay,
    vertical.previewOrder, vertical.songEdits, vertical.charts, vertical.difficulty, vertical.previewMode, vertical.previewLane,
    vertical.previewKnees, vertical.previewLaneXr, vertical.previewModifiers, vertical.previewAuthGeneration, vertical.input, vertical.previewPreparation,
    state.athleteTier, auth.athlete, calibrationUi.generation, calibrationUi.savedCommit, game.graph, game.connectedGeneration,
    game.isConnected, game.workoutModifiers, game.lastGameplayRulesetId, menu, menu?.xr?.active, round5Host, round5Host?.active];
}
/** @param {boolean} [tick] A per-frame call that may skip unchanged state. */
function preparePreviewSong(tick = false) {
  if (starting || state.mode !== "menu") { vertical.previewPrepKey = null; return; }
  // Only an open Preview starts or replaces the slot. Every other menu route
  // (Home, Settings, Library, ...) leaves the owner untouched, so Preview →
  // Home → Preview does not restart the same work. A stale owner left there
  // is harmless: Workout start re-checks it against a fresh snapshot.
  if (vertical.route !== "preview") return;
  const last = vertical.previewPrepKey;
  if (tick && last && previewPreparationKey().every((value, index) => value === last[index])) return;
  try { syncPreviewPreparation(); } finally { vertical.previewPrepKey = previewPreparationKey(); }
}
/** 51lp1: park the hosted gameplay world as soon as the menu runs (setup included),
 * not after Preview's speculative song downloads, so its one program warm gets the
 * whole menu dwell instead of finishing during song 1. Cheap no-op once parked;
 * parkRendererInHost refuses while a run or XR calibration owns the renderer. */
let menuParkCheckedAt = 0;
function parkMenuGameplayWorld() {
  const now = performance.now();
  if (now - menuParkCheckedAt < 500) return;
  menuParkCheckedAt = now;
  if (starting || state.mode !== "menu" || game.isConnected === false || !game.graph || !menu?.app || !menu.context?.camera) return;
  game.parkRendererInHost?.(game.graph, { app: menu.app, camera: menu.context.camera, parent: menu.rig });
}
/** la63h: which queued songs have no generated selected variant yet. GET-only,
 * paid and signed in only; unknown (denied, error) counts as ready. */
function previewReadinessKey(playlist, queue, choices) {
  const recipe = selectedApiRecipe(createRunRecipe(choices));
  // gpbbp: the chart that plays, so stored levels loading later or a new level re-checks.
  const charts = playlistCharts(playlist?.maps ?? [], vertical.songEdits, vertical.difficulty, vertical.charts);
  return recipe && playlist && paidWorkoutAccess() && apiContent.signedIn && typeof apiContent.variantReady === "function"
    ? JSON.stringify([playlist.id ?? null, queue.map(map => [map.provider, map.mapId ?? map.id, vertical.songEdits?.get(map)?.charts]), recipe, auth.athlete?.athleteId ?? null, state.athleteTier, charts ?? null, vertical.previewAuthGeneration ?? null])
    : null;
}
function syncPreviewReadiness() {
  const playlist = vertical.playlist, choices = previewChoices();
  const queue = previewQueue(vertical.previewOrder ?? playlist?.maps ?? [], vertical.songEdits);
  const key = previewReadinessKey(playlist, queue, choices);
  if (vertical.previewReadiness?.key === key && vertical.previewReadiness.playlist === playlist) return;
  vertical.previewReadiness?.controller.abort();
  vertical.previewReadiness = null;
  if (!key) return;
  const recipe = selectedApiRecipe(createRunRecipe(choices)), controller = new AbortController();
  const readiness = vertical.previewReadiness = { key, controller, playlist, missing: new Set(), limited: new Set(), done: false };
  // gpbbp: a carried BeatSaver choice that plays AeroBeat here still needs AeroBeat readiness.
  const charts = playlistCharts(playlist?.maps ?? [], vertical.songEdits, vertical.difficulty, vertical.charts);
  const songs = queue.filter(map => !map.library && (vertical.songEdits?.get(map)?.charts ?? charts) !== "beatsaver");
  // A few GETs at a time, so a long playlist never bursts the service.
  const next = songs.values(), worker = async () => {
    for (const map of next) {
      if (controller.signal.aborted) return;
      const song = apiContent.isApiSong(map) ? map : { ...map, provider: "beatsaver", mapId: map.id };
      const status = await apiContent.variantReady(song, recipe, controller.signal).catch(() => null);
      if (status === false) readiness.missing.add(map);
      if (status === 'limited') readiness.limited.add(map);
    }
  };
  void Promise.all([worker(), worker(), worker(), worker()]).then(() => {
    if (vertical.previewReadiness !== readiness) return;
    readiness.done = true;
    if (readiness.missing.size || readiness.limited.size) refreshRound5();
  });
}
/** Converting songs never block Workout; they only add a hover hint.
 * @returns {{startHint: string | null, missing: Set<object>, limited: Set<object>}} */
function previewReadinessView(playlist, queue, choices) {
  const readiness = vertical.previewReadiness;
  if (!readiness?.done || readiness.playlist !== playlist || readiness.key !== previewReadinessKey(playlist, queue, choices)) {
    return { startHint: null, missing: new Set(), limited: new Set() };
  }
  const missing = new Set(queue.filter(map => readiness.missing.has(map)));
  return { startHint: missing.size ? "Start workout - some songs are still converting and may take a few minutes" : null,
    missing, limited: readiness.limited };
}
function syncPreviewPreparation() {
  const target = !round5Host?.active || game.isConnected === false ? null : speculativeFirstSong();
  const { playlist, map } = target ?? {};
  if (!target || !map || map.library) {
    clearPreviewPreparation(); return;
  }
  const choices = previewChoices(), modifiers = previewModifiers();
  const modified = modifiers.speed !== 1 || modifiers.mirror || modifiers.ghostNotes || modifiers.noHop;
  // Same admission as Workout, without opening an upsell or changing the button.
  if (modifiers.locked || (choices.lane !== "off" && !menu.xr.active) ||
      (!paidWorkoutAccess() && (choices.mode !== "flow" || choices.lane !== "off" || choices.knees || modified))) {
    clearPreviewPreparation(); return;
  }
  const snapshot = workoutPreparationSnapshot(playlist, choices);
  if (matchingPreviewPreparation(vertical.previewPreparation, playlist, map, snapshot)) {
    if (JSON.stringify(vertical.previewPreparation.recipe) !== JSON.stringify(snapshot.recipe)) vertical.previewPreparation.recipe = snapshot.recipe;
    // A modifier/theme-only change keeps the warmed preparation with the current choices.
    if (JSON.stringify(vertical.previewPreparation.settings) !== JSON.stringify(snapshot.settings)) vertical.previewPreparation.settings = snapshot.settings;
    return;
  }
  clearPreviewPreparation();
  const owner = { ...snapshot, playlist, map };
  vertical.previewPreparation = owner;
  const via = playlist === content.playlistOfTheDay && content.sources?.playlistOfTheDay === "api-daily" ? "daily" : "playlist";
  void nextSong.start(owner, map, via).then(result => {
    if (vertical.previewPreparation !== owner) return;
    // The selected variant goes first. A selected server miss is normal; the others may still hit.
    // Never after a cancellation or once a workout is starting.
    if (state.mode === "menu" && !starting && result.error?.name !== "AbortError") cachePreviewVariants(owner);
    if (!('value' in result)) return;
    owner.scoreSelection = result.value;
    refreshScores();
  });
}
function libraryView(route) {
  // My Music keeps authored playlists separate from incoming shares and downloads.
  const owner = musicIdentity();
  const music = owner && myMusic.owner === owner ? myMusic.state.view : null;
  const authored = music?.playlists.map(p => toMusicPlaylist(p, music.songs)) ?? [];
  // UTC can roll over before Home's published Daily changes.
  const today = content?.sources?.playlistOfTheDay === "api-daily" ? content.playlistOfTheDay?.date : undefined;
  const catalog = [content.playlistOfTheDay, ...content.recommended, ...state.premium.archive,
    ...state.premium.forYou.map(entry => entry.playlist)];
  // Catalog bookmarks first, then bookmarked playlists that have rotated out of it, then songs.
  const bookmarks = catalog.filter(playlistSaved).concat(savedPlaylists(catalog), savedSearchSongs());
  return menuIdentityView({ today: today || undefined, libraryOwner: owner, accountUnreachable: auth.unreachable, music, completionState,
    lastWorkout: owner && vertical.lastWorkout?.owner === owner ? vertical.lastWorkout : null,
    libraryFeeds: { bookmarks, "your-workouts": authored }, deviceRecent: deviceRecent(pickerStorage(), owner),
    libraryState: vertical.libraryStates?.[route] ?? { filter: route === "archive" ? "daily" : route === "for-you" ? route : "recent" } });
}
function friendsMenuView() {
  const enabled = auth.athlete && !auth.athlete.ageRequired && friendsCtl?.state.me?.enabled;
  const friends = enabled ? friendsCtl.friends().map(({ id, handle, profileIconId }) => ({ id, handle, profileIconId, disabled: true })) : [];
  return menuIdentityView({ friends, message: friends.length ? null : friendsCtl?.state.note || friendsCtl?.homeCard()?.title || null });
}
function refreshRound5() {
  if (!round5Host?.active) return;
  // The workout tick owns its views. A late image must not rebuild Preview
  // (vertical.route still names the menu page we started from).
  if (state.mode === 'game') {
    if (state.run?.preparation) state.run.preparation.dirty = true;
    return;
  }
  preparePreviewSong();
  if (vertical.route === "search" && vertical.searchXr !== Boolean(menu.xr.active)) { showRound5("search"); return; }
  if (vertical.route === "results") round5Host.update(resultsView());
  else if (["home", "weekly-goal", "preview", "station", "search", "options"].includes(vertical.route)) round5Host.update(primaryView());
  else if (vertical.route === "setup-webcam") round5Host.update(onboardingView("setup-webcam", webcamView()));
  else if (vertical.route === "setup-vr") round5Host.update(vrSetupView());
  else if (vertical.route === "friends") round5Host.update(friendsMenuView());
  else if (vertical.route === "privacy") round5Host.update(privacyMenuView());
  else if (vertical.route === "camera-menu-controls") round5Host.update(cameraMenuControls.model());
  else if (vertical.route === "themes") round5Host.update(themesView());
  else if (["library", "archive", "for-you"].includes(vertical.route)) round5Host.update(libraryView(vertical.route));
  // 7ok0: a late history cover repaints its row; yb9x: playlists that arrived meanwhile name old rows.
  else if (vertical.route === "history" && vertical.history) { vertical.history.controller.knownChanged?.(); round5Host.update(menuIdentityView({})); }
}
function onboardingView(route, data = {}) {
  data ??= {};
  return { ...data, activeHand: calibrationProfile.activeHand(), autoReturn: calibrationUi.autoReturn, returning: calibrationUi.returning, recalibrating: calibrationUi.recalibrating, lockedInput: calibrationUi.enteredInput,
    accountCreation: ["birthday", "handle"].includes(route) && !data.editing && auth.signedIn === true,
    firstRun: !data.editing && !calibrationUi.returning && !calibrationUi.recalibrating &&
      (["setup", "setup-webcam", "setup-vr"].includes(route) || calibrationUi.complete) };
}
function vrSetupView() {
  const xrMode = menu.xr.mode ?? calibrationUi.xrMode ?? "vr";
  const restoring = calibrationUi.returning && calibrationUi.restoreStarted != null && !calibrationUi.complete;
  const status = restoring ? (Date.now() - calibrationUi.restoreStarted >= 1000 ? "Waiting for headset and controller tracking…" : "")
    : calibrationUi.status || `Enter ${xrMode.toUpperCase()} to begin calibration.`;
  return onboardingView("setup-vr", { xrMode, xrActive: Boolean(menu.xr.active), busy: calibrationUi.busy,
    restoring, status, error: calibrationUi.error,
    progress: calibrationUi.native?.progress ?? null,
    continueEnabled: calibrationUi.complete && !calibrationUi.busy && hasSavedSetupCalibration(calibrationUi.native) });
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
  if (ONBOARDING_V2_ROUTES.includes(vertical.route)) return [];
  return [
    { kind: "pill", name: "strip-fullscreen", x: 696, y: 958, w: 190, h: 58, depth: 1.6, size: 21,
      label: menu.xr.active ? "Exit VR" : "Fullscreen", icon: menu.xr.active ? "exitvr" : "fullscreen",
      onSelect: () => { void (menu.xr.active ? menu.xr.exit() : document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch((e) => say(message(e))); } },
    { kind: "pill", name: "strip-settings", x: 904, y: 958, w: 190, h: 58, depth: 1.6, size: 21, label: "Settings", icon: "settings", onSelect: () => showRound5("settings") },
    accountSummarySpec(kit, () => ({
      signedIn: Boolean(auth.athlete),
      accountUnknown: auth.unknown,
      handle: accountHandle(),
      tierLabel: tierLabel(state.athleteTier),
    }), () => { void showAccountPlace(); }),
  ];
}
import { profileChoices } from './profile-choices.js';
function iconKey(owner) { return `aerobeat.profileIcon.${owner}`; }
function accountChoices() {
  const owner = auth.athlete?.athleteId;
  if (!owner) { vertical.profile = null; return; }
  if (vertical.profile?.owner !== owner) {
    const current = () => auth.athlete?.athleteId === owner && vertical.profile === profile;
    const profile = { owner, ...profileChoices(auth.api, current, key => {
      refreshAppearance();
      say(`Couldn't save your ${key === 'avatar' ? 'avatar' : 'icon'}. Please try again.`);
    }) };
    vertical.profile = profile;
  }
  return vertical.profile;
}
function refreshAppearance() {
  if (!round5Host?.active || state.mode !== 'menu') return;
  if (['avatar', 'icon', 'settings', 'account'].includes(vertical.route)) showRound5(vertical.route);
  else refreshRound5();
}
function guestIcon() {
  if (vertical.guestIcon === undefined) {
    try { vertical.guestIcon = pickerStorage()?.getItem(iconKey('guest')) ?? null; } catch { vertical.guestIcon = null; }
  }
  return vertical.guestIcon;
}
function currentProfileIcon() {
  const profile = accountChoices();
  if (profile) return profileIcon(profile.get('profileIconId'), paidWorkoutAccess());
  return guestIcon() ? profileIcon(guestIcon(), false) : undefined;
}
// A signed-in account without a handle still gets a header label.
function accountHandle() { return auth.athlete?.friends?.handle || (auth.athlete ? 'Your account' : undefined); }
function menuIdentityView(view) {
  return { paid: paidWorkoutAccess(), signedIn: Boolean(auth.athlete), accountUnknown: auth.unknown, profileIcon: currentProfileIcon(),
    handle: accountHandle(), tierLabel: tierLabel(state.athleteTier), ...view };
}
// Validate/persist synchronously; native webcam modes never change gameplay/calibration.
function setCameraControls(id, _part, _input) {
  if (!cameraMenuControls.set(id)) return;
  menu?.hands.setWebcamControlMode(cameraMenuControls.value);
  if (vertical.route === "camera-menu-controls") round5Host?.update(cameraMenuControls.model());
}
async function syncPublicSharing(enabled) {
  const athlete = auth.athlete;
  if (!athlete) return;
  const pref = await publicSharing(requestScores, enabled);
  if (athlete !== auth.athlete) return;
  vertical.publicSharing = pref;
  if (enabled !== undefined) { publicBoard.reset(); songBoards.reset(); }
  if (vertical.route === 'privacy') refreshRound5();
}
function privacyMenuView() {
  const rows = privacyPlace().items
    .filter((item) => item.action === "capture" || item.action === "region")
    .map((item) => ({ id: item.action, label: item.title, sub: item.sub, on: item.on }));
  if (auth.athlete) rows.push(leaderboardPreference(vertical.publicSharing));
  return menuIdentityView({ saving: Boolean(vertical.privacySaving), rows });
}
/**
 * Opens an Issue form in a new tab. In a headset the tab opens during the select gesture and
 * VR then ends so the form is visible, like browser sign-in (5x2lj).
 * @param {any} kit @param {string} url @param {unknown} input
 */
function openIssueForm(kit, url, input) {
  const open = () => {
    window.open(url, "_blank", "noopener,noreferrer");
    if (menu.xr?.active) {
      showMenuToast(kit, "Report form opened in your browser");
      void menu.xr.exit().catch(() => {});
    }
  };
  if (input === "xr" && menu.xr?.active) menu.xr.runAfterSelect(open);
  else open();
}
function openSettingsDocument(path) {
  const url = window.location.pathname.startsWith("/review/latest-game/")
    ? `/review/latest-ui${path}index.html`
    : SITE + path;
  window.open(url, "_blank", "noopener,noreferrer");
}
function showRound5(route, supplied = null, actions = null) {
  if (!round5Host || state.mode !== "menu") return;
  if (route === "home" && !calibrationUi.complete && vertical.input !== "mouse") {
    const input = calibrationUi.enteredInput ?? vertical.input;
    if (input === "vr") calibrationUi.autoReturn = true;
    route = input === "vr" ? "setup-vr" : input === "webcam" ? "setup-webcam" : "setup";
  }
  if (!["home", "weekly-goal", "preview", "station", "search", "removed", "sign-in", "settings", "lobby", "create", "recordings", "friends", "account", "options", "privacy", "themes", "camera-menu-controls", "audio", "avatar", "icon", "achievements", "multiplayer", "settings-more", "settings-friends", "privacy-policy", "info", "history", "results", "library", "archive", "for-you", ...ONBOARDING_V2_ROUTES].includes(route)) {
    say(`Could not open ${route}: this page is not available.`);
    return false;
  }
  // bfbg.50: Workout history is the signed-in athlete's own; signed out, Account offers sign-in.
  if (route === "history" && !auth.athlete?.athleteId) { void showAccountPlace(); return; }
  background.hurry(route);
  if (route === "home") {
    offlineOpening.store();
    void checkOffline();
    if (dailyFailed() && !networkLost) retryDaily(); // The connection may have returned during a workout.
  }
  // Consume a shared link only once, after normal setup, without starting a workout.
  if (route === "home" && pendingMusic) {
    void authReady.then(async () => {
      const atHome = () => round5Host?.active && vertical.route === "home" && state.mode === "menu";
      if (!pendingMusic || !atHome()) return;
      const signInPrompt = "Sign in to open this shared playlist.";
      if (!auth.signedIn) return say(signInPrompt);
      if (note.textContent === signInPrompt) say("");
      const path = pendingMusic;
      pendingMusic = null;
      // Sign-in can apply the same athlete twice while the shared request is in flight.
      // Keep that request, but discard it if the library changes accounts.
      const library = myMusic;
      const current = () => atHome() && auth.signedIn && library === myMusic && library.owner === musicIdentity();
      try {
        const { body } = await auth.api.request(path);
        if (!current()) return;
        const [playlist] = readView({ playlists: [body] }).playlists;
        const target = sharedPreview(location.search, toMusicPlaylist(playlist, []));
        if (target) return selectPlaylist(target.playlist, target.songId);
      } catch { /* Removed or no longer shared. */ }
      if (current()) say("This shared preview is unavailable.");
    });
  }
  if (route === "home" && pendingReview) {
    pendingReview = false;
    void contentReady.then(c => {
      if (!round5Host?.active || vertical.route !== "home" || state.mode !== "menu") return;
      if (c.removedReview) return openRemovedPlaylist(c.removedReview);
      if (!previewRequested) return;
      const target = sharedPreview(location.search, c.playlistOfTheDay);
      if (target) selectPlaylist(target.playlist, target.songId);
      else say("This shared preview is unavailable.");
    }, () => {}); // The content loader already reports service failures.
  }
  if (route !== "setup-webcam") game.setWebcamCalibrationCaptureEnabled(false);
  const previousRoute = vertical.route;
  // A station Preview keeps its song preview across its own refreshes, as a playlist Preview does.
  if (route !== "preview" && !(route === "station" && previousRoute === "station")) vertical.songAudioPreview?.stop();
  if (route !== "station") vertical.stations?.close();
  // Only Preview starts or replaces the speculative first song. Other menu routes
  // (Home, Settings, Account, ...) leave it alone and returning to Preview re-checks
  // the owner. Setup changes input/calibration and runs body tracking: release it.
  if (route.startsWith("setup")) clearPreviewPreparation();
  if (calibrationUi.tracking && route !== "setup-webcam") {
    ++calibrationUi.generation;
    calibrationUi.tracking = false; calibrationUi.trackingPassed = false;
    void game.cancelBodyTracking().catch(() => {});
  }
  try {
  if (vertical.route === "account" && route !== "account") clearAccountDetails();
  if (supplied && ONBOARDING_V2_ROUTES.includes(route)) supplied = onboardingView(route, supplied);
  if (supplied && round5Host.active && round5Host.route === route) { round5Host.update(supplied); return; }
  overlays?.reset(); premiumTip?.close(); premiumTip = null;
  if (kitHost?.open) kitHost.close();
  if (menu.hidden) menu.setHidden(false);
  if (route === "weekly-goal" && previousRoute !== route) vertical.goalEntry = previousRoute === "settings" ? "settings" : "home";
  if (route !== 'search' || previousRoute !== 'search') vertical.searchDraft = undefined;
  vertical.route = route;
  if (historyRoutes.includes(route) && !auth.athlete?.ageRequired) completion.ensure(musicIdentity());
  const commitCovers = state.coverCache?.beginRoute();
  const view = route === "results" ? resultsView() : primaryView();
  if (route === "weekly-goal") view.goalEntry = vertical.goalEntry;
  if (route === "preview" && supplied?.initialSongId) view.model.initialSongId = supplied.initialSongId;
  round5Host.show(route, (kit) => {
    kit.onPremiumNotice = message => showPremiumTip(kit, message);
    // zyfct: these pages paint a few parts per frame, so opening them never stalls one.
    kit.paintBudget = ["home", "search", "library"].includes(route) ? { ms: 4, parts: 4, pixels: 1.5e6 } : null;
    const destinations = {
      audio: () => showRound5("audio"),
      lobby: () => showRound5("lobby"), create: () => showRound5("create"), recordings: () => showRound5("recordings"),
    };
    let screen;
    if (route === "results") {
      const result = state.lastResult;
      const current = () => state.mode === "menu" && state.lastResult === result && round5Host.route === "results";
      return renderResultsV2(kit, view, {
        again: () => { if (current()) onItem({ screen: "results", data: { action: "again" }, xr: Boolean(menu.xr.active) }); },
        test: () => { if (current()) onItem({ screen: "results", data: { action: "test" }, xr: Boolean(menu.xr.active) }); },
        // 1xlab: leaving Playlist Complete for Home leaves the playlist's theme too.
        home: () => { if (current()) { showRound5("home"); void applyHomeTheme(); } },
      });
    } else if (route === "home" || route === "weekly-goal") {
      void refreshHomeWeek();
      const render = route === "home" ? renderHomeV2 : renderWeeklyGoal;
      screen = render(kit, view, {
        goal: () => showRound5("weekly-goal"), chooseDays: chooseGoal, retry: () => retryDaily(),
        homeActions: { heroChanged(id) {
          const p = [content.playlistOfTheDay, ...priorDailies(content)].find(item => item?.id === id);
          state.coverCache?.select(p?.coverVariants ?? (p?.cover ? undefined : p?.maps[0]?.coverVariants));
        } },
        selectPlaylist, home: () => showRound5("home"), library: () => legacyPlace("library"), search: () => showRound5("search"),
        ...destinations, friends: () => showRound5("friends"), account: () => { void showAccountPlace(); }, settings: () => showRound5("settings"),
        calibrate: requestRecalibration,
        fullscreen: () => { void (menu.xr.active ? menu.xr.exit() : document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch((e) => say(message(e))); },
      });
      // Home supplies the common bars; do not overlay the old account/utility chrome.
      return screen;
    } else if (["library", "archive", "for-you"].includes(route)) {
      if (route === "library") void game.ensureLibraryListed?.();
      retryStoredPlaylists();
      let entry;
      screen = renderLibraryV2(kit, libraryView(route), {
        requestQuery: options => (entry ??= createTextEntry(kit, menu)).requestQuery(options),
        request: path => readNow(path), recent: completion.recent,
        wait: ms => new Promise(resolve => setTimeout(resolve, ms)),
        rememberLibrary(next) { (vertical.libraryStates ??= {})[route] = next; },
        openPlaylist: playlist => selectPlaylist(playlist),
        stations: query => getStations().list(query), loadStations: () => getStations().load(), stationsFailed: () => getStations().failed, retryAccount: () => auth.retry(), openStation: id => openStation(id), stationCover,
        imageFor: menuArtwork, catalog: () => [content.playlistOfTheDay, ...content.recommended],
        home: () => showRound5("home"), search: () => showRound5("search"), library: () => showRound5("library"),
        settings: () => showRound5("settings"), ...destinations, friends: () => showRound5("friends"), account: () => { void showAccountPlace(); },
        calibrate: requestRecalibration,
        fullscreen: () => { void (menu.xr.active ? menu.xr.exit() : document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch((e) => say(message(e))); },
        back: () => showRound5(route === "library" ? "home" : "library"),
      });
      if (typeof screen?.remove !== "function") return screen;
      const remove = screen.remove.bind(screen);
      screen.remove = () => { remove(); entry?.dispose(); };
      return screen;
    } else if (route === "search") {
      vertical.searchXr = Boolean(menu.xr.active);
      const controller = getSearchController(), entry = createTextEntry(kit, menu);
      const generation = vertical.previewAuthGeneration;
      let active = true;
      const currentSearch = () => active && round5Host?.active && vertical.route === 'search' && generation === vertical.previewAuthGeneration;
      queueMicrotask(async () => {
        if (!currentSearch()) return;
        void controller.start();
        if (!auth.signedIn) return;
        try {
          const { body } = await auth.api.request('/v1/music/public');
          if (!currentSearch()) return;
          vertical.publicMusic = readView(body).playlists.filter(p => p.visibility === 'public' && p.owner)
            .map(p => ({ ...toMusicPlaylist(p, []), owner: p.ownerHandle || 'AeroBeat' }));
          refreshRound5();
        } catch { if (currentSearch()) say('Public playlists are unavailable.'); }
      });
      screen = renderSearchV2(kit, view, {
        requestQuery: entry.requestQuery, imageFor: menuArtwork, loadMore: controller.loadMore,
        // Closing a phone keyboard can rebuild Search before the next tap.
        initialDraft: vertical.searchDraft,
        rememberDraft(value) { vertical.searchDraft = value; },
        rememberFacets: (facets, tab) => { vertical.searchFacets = { facets, tab, results: controller.snapshot.results }; },
        searchActions: {
          rememberPosition(filter, row, facets) { vertical.searchPosition = { filter, row, facets, results: controller.snapshot.results }; },
          async openResult(id) {
            if (id.startsWith('playlist:')) {
              const row = playlistSearchResults(content, controller.snapshot.query, vertical.publicMusic).find(p => p.mapId === id);
              if (!row) return;
              const list = row.playlist;
              if (list.source !== 'my-music') return selectPlaylist(list);
              const path = sharedMusicPath(list.musicOwner, list.id);
              if (!path || !auth.signedIn || !currentSearch()) return;
              try {
                const { body } = await auth.api.request(path);
                if (!currentSearch()) return;
                const [fresh] = readView({ playlists: [body] }).playlists;
                if (fresh.visibility === 'public' && fresh.owner === list.musicOwner && fresh.id === list.id && fresh.songs.length) {
                  return selectPlaylist({ ...toMusicPlaylist(fresh, []), owner: list.owner });
                }
              } catch { /* The owner may have withdrawn access. */ }
              if (currentSearch()) say('This public playlist is unavailable.');
              return;
            }
            await controller.highlight(id);
            if (round5Host?.active && vertical.route === "search" && controller.snapshot.selected?.mapId === id) controller.select();
          },
        },
        searchRoute: () => showRound5("search"), search: controller.searchInput, setPage: controller.setPage, setOrder: controller.setOrder,
        setTags: controller.setTags, retry: controller.retry, highlight: controller.highlight, selectVersion: (hash) => {
          if (hash !== controller.snapshot.selected?.versions[0]?.hash) {
            vertical.error = "Only the latest map version can currently be generated."; refreshRound5(); return;
          }
          controller.selectVersion(hash);
        }, select: controller.select,
        home: () => showRound5("home"), library: () => legacyPlace("library"),
        ...destinations, friends: () => showRound5("friends"), account: () => { void showAccountPlace(); }, settings: () => showRound5("settings"), calibrate: requestRecalibration,
        fullscreen: () => { void (menu.xr.active ? menu.xr.exit() : document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch((e) => say(message(e))); },
      });
      const remove = screen.remove.bind(screen);
      return { ...screen, remove() { active = false; vertical.publicMusic = []; remove(); entry.dispose(); } };
    } else if (route === "station") {
      return renderPreviewV2(kit, { ...view, previewReturn: "library" }, {
        back: () => showRound5("library"), home: () => showRound5("home"),
        options: () => {}, selectMode, setLane: selectPreviewLane, setKnees: selectPreviewKnees,
        setModifier: (key, value) => { if (key !== "speed") selectPreviewModifier(key, value); },
        previewActions: {
          onTuneIn: id => { void tuneIn(id).catch((error) => { vertical.error = message(error); refreshRound5(); say(`Could not start: ${message(error)}`); }); },
          setSongPreview: setSongAudioPreview,
          // The same paired session choice a playlist Preview sets; stations offer AeroBeat only.
          setChoice: (difficulty, charts) => {
            if (!round5Host?.active || vertical.route !== "station" || vertical.busy || starting || !stationChoice(difficulty, charts)) return;
            vertical.difficulty = difficulty; vertical.charts = charts; vertical.error = ""; refreshRound5();
          },
        },
        search: () => showRound5("search"), library: () => showRound5("library"),
        ...destinations, friends: () => showRound5("friends"), account: () => { void showAccountPlace(); }, settings: () => showRound5("settings"), calibrate: requestRecalibration,
        fullscreen: () => { void (menu.xr.active ? menu.xr.exit() : document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch((e) => say(message(e))); },
      });
    } else if (route === "preview") {
      vertical.boardAudience = 'personal';
      vertical.deniedBoard = null;
      const playlist = vertical.playlist;
      const savedKey = bookmarkKey(playlist);
      const current = () => round5Host?.active && vertical.route === 'preview' && vertical.playlist === playlist && !vertical.busy && !starting;
      const accepts = (settings, difficulty, charts) => {
        if (!current()) return false;
        if (charts === 'aerobeat') return ['auto', 1, 2, 3, 4, 5].includes(difficulty);
        if (charts !== 'beatsaver' || ![1, 2, 3, 4, 5].includes(difficulty)) return false;
        // d1bk7: a playlist BeatSaver level needs a song that stores it, as the picker shows.
        if (!settings) return playlistBeatsaverLevels(vertical.previewOrder ?? playlist.maps, vertical.songEdits).includes(difficulty);
        // A song's BeatSaver chart plays Flow in any setup (Derrick, Jan 1).
        return settings.beatsaverDifficulties?.includes(difficulty) === true;
      };
      const editSong = (id, patch) => {
        if (!current()) return;
        const map = playlist.maps.find(m => (m.id ?? m.mapId ?? m.collectionId) === id);
        if (!map || map.removed) return;
        // Copy on edit: preparation and admitted runs retain their exact choices.
        const edits = new Map(vertical.songEdits);
        if (patch) edits.set(map, { ...edits.get(map), ...patch });
        else edits.delete(map);
        vertical.songEdits = edits.size ? edits : undefined;
        vertical.error = ""; refreshRound5();
      };
      // Normal background preparation never selects content or starts a session.
      screen = renderPreviewV2(kit, { ...view, previewReturn: vertical.previewReturn }, {
        back: () => { showRound5(vertical.previewReturn ?? "home"); void applyHomeTheme(); }, home: () => { showRound5("home"); void applyHomeTheme(); },
        play: () => { const p = vertical.playlist, choices = previewChoices();
          if (vertical.busy) return;
          if (!p?.maps?.length) { vertical.error = "This playlist has no available songs. Choose another playlist."; refreshRound5(); return; }
          const queue = previewQueue(vertical.previewOrder ?? p.maps, vertical.songEdits);
          if (!queue.length) return;
          // Converting songs wait in the Up Next queue; they never block Workout.
          if (!admitWorkout(choices)) return;
          void startRun("play", p, queue[0], Boolean(menu.xr.active), queue).catch((error) => { vertical.error = message(error); refreshRound5(); say(`Could not start: ${message(error)}`); }); },
        options: () => { showRound5("options"); }, selectMode,
        setLane: selectPreviewLane, setKnees: selectPreviewKnees, setModifier: selectPreviewModifier,
        setDifficulty: (value) => { vertical.difficulty = value; refreshRound5(); },
        previewActions: {
          setSaved: !view.signedIn ? id => {
            if (current() && id === playlist.id && !auth.athlete) void showAccountPlace();
          } : !savedKey ? undefined : (id, saved) => {
            if (!current() || id !== playlist.id || savedKey !== bookmarkKey(playlist) || typeof saved !== 'boolean') return;
            toggleBookmark(savedKey, saved, bookmarkValue(playlist));
          },
          // e47l: Bookmark in the song panel saves just that song; a guest goes to Account to sign in.
          setSongSaved: (id, saved) => {
            if (!current() || typeof saved !== 'boolean') return;
            const map = bookmarkableSong(playlist.maps.find(m => (m.id ?? m.mapId ?? m.collectionId) === id));
            if (!map) return;
            if (!auth.athlete) { void showAccountPlace(); return; }
            const key = songBookmarkKey(map);
            // wlds: the stored song uses the lowercase map id everywhere, as a Search bookmark does.
            const mapId = map.mapId.toLowerCase();
            if (key) toggleBookmark(key, saved, songBookmarkValue({ ...map, provider: 'beatsaver', mapId, ...(typeof map.id === 'string' && map.id.toLowerCase() === mapId ? { id: mapId } : {}) }));
          },
          onBoardAudience(tab) {
            if (!current() || vertical.boardAudience === tab) return;
            vertical.boardAudience = tab;
            vertical.deniedBoard = null;
            refreshScores();
          },
          onBoardStep(delta) {
            if (!current() || ![-1, 1].includes(delta)) return;
            const boards = boardChoices(playlist);
            if (boards.length < 2) return;
            const index = boards.findIndex(item => item.id === vertical.boardSongId);
            vertical.boardSongId = boards[(index + delta + boards.length) % boards.length].id;
            refreshScores();
          },
          ...previewShareActions({ playlist, menu, current,
            // The header toast is visible in a headset and on flat screens; one notice, not two (5x2lj).
            copied: () => showMenuToast(kit, "Link copied"),
            failed: () => showMenuToast(kit, "Couldn't share this link") }),
          signIn: view.signedIn ? undefined : signIn,
          shuffle: playlist.maps.length > 1 ? id => {
            if (!round5Host?.active || vertical.route !== "preview" || vertical.playlist !== playlist || playlist.id !== id || vertical.busy || starting) return;
            vertical.previewOrder = shufflePreview(vertical.previewOrder ?? playlist.maps);
            refreshRound5();
          } : undefined,
          setSongPreview: setSongAudioPreview,
          setSongSkipped: (id, skipped) => { if (typeof skipped === "boolean") editSong(id, { skipped }); },
          setChoice(difficulty, charts) {
            if (!accepts(null, difficulty, charts)) return;
            clearSongChartEdits();
            vertical.difficulty = difficulty;
            vertical.charts = charts;
            vertical.error = '';
            refreshRound5();
          },
          setSongChoice(id, difficulty, charts) {
            if (!current()) return;
            const song = primaryView().model.playlist.songs.find(item => item.id === id);
            if (song && accepts(song.settings, difficulty, charts)) editSong(id, { difficulty, charts });
          },
          usePlaylistSettings: id => editSong(id, null),
          reportPlaylist(playlistId, category, part, input) {
            const playlist = vertical.playlist;
            if (!round5Host?.active || vertical.route !== "preview" || vertical.busy || !playlistId ||
                playlist?.id !== playlistId || !ISSUE_CHOICES.some(choice => choice.id === category)) return;
            openIssueForm(kit, issueFormUrl(category, playlistIssueContext(playlist)), input);
          },
          // Song Issue (5x2lj): the same website form, scoped to the one selected song.
          reportSong(songId, category, part, input) {
            const playlist = vertical.playlist, map = playlist?.maps?.find(item => (item.id ?? item.mapId ?? item.collectionId) === songId);
            if (!round5Host?.active || vertical.route !== "preview" || vertical.busy || !map ||
                !ISSUE_CHOICES.some(choice => choice.id === category)) return;
            openIssueForm(kit, issueFormUrl(category, playlistIssueContext({ ...playlist, maps: [map] })), input);
          },
        },
        stopSongPreview: () => vertical.songAudioPreview?.stop(),
        setUseTheme: (on) => {
          if (!isThemePickerTier(state.athleteTier)) { say("Switching themes is a Premium feature."); return; }
          if (vertical.playlist) savePlaylistThemeToggle(pickerStorage(), { tier: state.athleteTier, playlistId: vertical.playlist.id, on }); refreshRound5();
        },
        search: () => showRound5("search"), library: () => legacyPlace("library"),
        ...destinations, friends: () => showRound5("friends"), account: () => { void showAccountPlace(); }, settings: () => showRound5("settings"), calibrate: requestRecalibration,
        fullscreen: () => { void (menu.xr.active ? menu.xr.exit() : document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch((e) => say(message(e))); },
      });
      return screen;
    }
    else if (["removed", "settings", "lobby", "create", "recordings", "friends", "account", "options", "privacy", "themes", "camera-menu-controls", "audio", "avatar", "icon", "achievements", "multiplayer", "settings-more", "settings-friends", "privacy-policy", "info", "history"].includes(route)) {
      const navigation = {
        home: () => showRound5("home"), search: () => showRound5("search"), library: () => legacyPlace("library"),
        ...destinations, friends: () => showRound5("friends"), account: () => { void showAccountPlace(); }, settings: () => showRound5("settings"), calibrate: requestRecalibration,
        fullscreen: () => { void (menu.xr.active ? menu.xr.exit() : document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch((e) => say(message(e))); },
      };
      if (route === "removed") {
        const playlist = vertical.removedPlaylist;
        const replacement = playlist.removed.replacement;
        screen = renderRemovedPlaylistV2(kit, menuIdentityView({}), {
          ...navigation, similar: replacement ? () => playSimilar(replacement.id) : null,
        }, { title: playlist.name, reason: REMOVED_PLAYLIST_TEXT, replacement, label: PLAY_SIMILAR_TEXT });
      }
      else if (route === "achievements") {
        const owner = auth.athlete;
        let mounted = true;
        // A theme lock's View achievement link focuses its card once.
        const focusId = vertical.achievementsFocusId;
        vertical.achievementsFocusId = undefined;
        screen = renderSettingsAchievementsV2(kit, menuIdentityView({ focusId }), navigation);
        const achievementsScreen = screen;
        const remove = screen.remove.bind(screen);
        screen.remove = () => { mounted = false; remove(); };
        if (owner) void readSettingsAchievements({
          request: path => auth.api.request(path),
          isCurrent: () => mounted && auth.athlete === owner && vertical.route === route,
          publish: achievements => achievementsScreen.update(menuIdentityView({ achievements, focusId })),
          unavailable: () => say("Could not load achievements. Open Achievements again to retry."),
        });
      }
      else if (route === "multiplayer") {
        const athlete = auth.athlete;
        screen = renderSettingsMultiplayerV2(kit, menuIdentityView({
          ageBand: athlete?.ageRequired === false ? athlete.friends?.ageBand : undefined,
        }), { ...navigation, keepGuest: navigation.home,
          birthday: () => {
            if (auth.athlete !== athlete) return;
            if (!athlete) return navigation.account();
            return athlete.ageRequired ? showAgePlace() : editBirthday();
          },
        });
      }
      else if (route === "icon") {
        const owner = auth.athlete?.athleteId ?? null;
        const premium = () => Boolean(auth.athlete) && paidWorkoutAccess();
        const iconView = () => menuIdentityView({ premium: premium(), achievements: supplied?.achievements,
          selected: owner ? currentProfileIcon().id : vertical.guestIcon });
        screen = renderIconV2(kit, iconView(), { ...navigation, avatar: () => showRound5("avatar"),
          chooseIcon(id, paid) {
            if ((auth.athlete?.athleteId ?? null) !== owner || (paid && !premium())) return;
            if (owner) void accountChoices().choose('profileIconId', id);
            else {
              vertical.guestIcon = id;
              try { pickerStorage()?.setItem(iconKey('guest'), id); } catch { /* Keep the session choice. */ }
            }
            round5Host.update(iconView());
          },
        });
      }
      else if (route === "avatar") {
        const owner = auth.athlete?.athleteId ?? null;
        if (vertical.avatar?.owner !== owner) vertical.avatar = { owner, mode: "flow",
          value: { style: "A", helmet: true, shoes: true, pads: true, color: "#ffffff", effect: "none" } };
        const profile = accountChoices();
        if (profile) vertical.avatar.value = profile.get('avatar') ?? { style: 'A', helmet: true, shoes: true, pads: true, color: '#ffffff', effect: 'none' };
        screen = renderAvatarV2(kit, menuIdentityView({ avatar: vertical.avatar }), {
          ...navigation, createPreview: createActorPreview,
          change(value, mode) {
            if (accountChoices() !== profile) return;
            if (profile && value !== vertical.avatar.value) void profile.choose('avatar', value);
            vertical.avatar = { owner, value, mode };
          },
        });
      }
      else if (route === "audio") screen = renderAudioV2(kit, menuIdentityView(getAudioMixSnapshot()), {
        ...navigation, adjustVolume(key, delta) {
          const mix = getAudioMixSnapshot(), channel = key === "music" ? "musicVolume" : "sfxVolume";
          const value = Math.max(0, Math.min(10, Math.round(mix[channel] * 10) + delta));
          setAudioMixSnapshot({ ...mix, [channel]: value / 10 });
          round5Host.update(getAudioMixSnapshot());
        },
      });
      else if (Object.hasOwn(destinations, route)) {
        let entry;
        const athleteId = auth.athlete?.athleteId;
        screen = renderDestinationV2(kit, menuIdentityView({}), { ...navigation, back: () => showRound5("home"),
          openUpload: supplied?.openUpload,
          music: route === 'create' && auth.signedIn && athleteId ? {
            library: myMusic, content, showRights: () => showRightsSetup(athleteId),
            current: () => auth.signedIn && athleteId === auth.athlete?.athleteId,
            request: (path, options) => auth.api.request(path, options),
          } : null,
          requestQuery: options => (entry ??= createTextEntry(kit, menu)).requestQuery(options),
        }, route);
      }
      else if (route === "friends") screen = renderFriendsV2(kit, friendsMenuView(), { ...navigation, back: () => showRound5("home") });
      else if (route === "camera-menu-controls") screen = renderCameraMenuControlsV2(kit, menuIdentityView(cameraMenuControls.model()), {
        ...navigation, back: () => showRound5("settings"), setCameraControls,
      });
      else if (route === "themes") {
        // Awards are server truth. Keep the same account's last good read while re-reading.
        const owner = auth.athlete, ownerId = owner?.athleteId ?? null;
        let mounted = true;
        if (!ownerId) vertical.themeAwards = null;
        else if (vertical.themeAwards?.owner !== ownerId || vertical.themeAwards.status !== "ready") vertical.themeAwards = { owner: ownerId, status: "loading" };
        screen = renderThemesV2(kit, themesView(), { ...navigation, imageFor: (url) => imageFor(url),
          back: () => showRound5("settings"), select: (id) => { void selectThemeRow(id); },
          viewAchievement: (id) => { vertical.achievementsFocusId = id; showRound5("achievements"); } });
        const themesScreen = screen;
        const remove = screen.remove.bind(screen);
        screen.remove = () => { mounted = false; remove(); };
        if (owner) void readMyAchievements({
          request: path => auth.api.request(path),
          isCurrent: () => mounted && auth.athlete === owner && vertical.route === route,
          publish: body => { vertical.themeAwards = { owner: ownerId, status: "ready", body }; themesScreen.update(themesView()); void unequipUnearnedTheme(); },
          unavailable: () => {
            vertical.themeAwards = { owner: ownerId, status: "failed" }; themesScreen.update(themesView());
            say("Could not load your theme rewards. Open Theme again to retry.");
          },
        });
      }
      else if (route === "privacy") {
        vertical.publicSharing = undefined;
        void syncPublicSharing();
        screen = renderPrivacyV2(kit, privacyMenuView(), { ...navigation,
          back: () => showRound5("settings"), select: async (id) => {
            if (vertical.privacySaving || !["capture", "region", "leaderboard"].includes(id)) return;
            if (id === 'leaderboard' && !vertical.publicSharing?.eligible) return;
            vertical.privacySaving = true; refreshRound5();
            try {
              if (id === 'leaderboard') await syncPublicSharing(!vertical.publicSharing.enabled);
              else await (id === "capture" ? toggleCapture() : toggleRegion());
            } finally { vertical.privacySaving = false; refreshRound5(); }
          } });
      }
      else if (route === "options") screen = renderOptionsV2(kit, menuIdentityView(view), { ...navigation,
        back: () => showRound5("preview"), done: () => showRound5("preview"),
        setDifficulty: (value) => { vertical.difficulty = value; refreshRound5(); },
        setOption: (key, on) => { if (key === "obstaclesOff") selectPreviewModifier("noObstacles", on); } });
      else if (route === "info") screen = renderInfoAboutV2(kit, menuIdentityView({ title: "Info / About", notices: [{
        id: "third-party-notices", name: "Third-party notices", license: "Full license texts", copyright: null,
        body: `Build: ${buildIdentityText(settingsIdentity)}\n\n${thirdPartyLicensesText}\n\nFull notices file: ${new URL(thirdPartyLicensesUrl, window.location.href).href}`,
        sourceUrl: "https://github.com/AeroBeat-Workouts/aerobeat-web-assembly/blob/menu-integration/THIRD_PARTY_LICENSES.txt",
      }] }), {
        ...navigation, back: () => showRound5("settings-more"),
        openSource: (_noticeId, sourceUrl) => window.open(sourceUrl, "_blank", "noopener,noreferrer"),
      });
      else if (route === "settings-more" || route === "privacy-policy") screen = renderMoreV2(kit, menuIdentityView({ policy: route === "privacy-policy", dataEligible: Boolean(dataAccountId()) }), {
        reviewDeletion: () => {
          if (!dataAccountId() || vertical.accountBusy) return;
          showRound5("account", { signedIn: true });
          confirmAccountDeletion();
        },
        download: () => {
          if (!dataAccountId() || vertical.accountBusy) return;
          showRound5("account", { signedIn: true });
          void downloadAccountData();
        },
        sharing: () => { if (auth.athlete) void menu.setPlace("privacy", privacyPlace()).then(() => showRound5("privacy")); },
        ...navigation, info: () => showRound5("info"), policy: () => showRound5("privacy-policy"), done: () => showRound5("settings-more"),
        copyright: () => openSettingsDocument(HELP_COPYRIGHT_PATH),
        terms: () => openSettingsDocument("/legal/terms/"),
        fullPolicy: () => openSettingsDocument("/legal/privacy/"),
      });
      else if (route === "history") {
        // bfbg.50: a visit from Account starts fresh; returning from Preview keeps the loaded pages.
        const owner = auth.athlete?.athleteId;
        if (supplied?.fresh || vertical.history?.owner !== owner) {
          const isCurrent = () => vertical.route === "history" && Boolean(round5Host?.active) && auth.athlete?.athleteId === owner && vertical.history?.controller === controller;
          const controller = createHistoryController({ request: (path, options) => auth.api.request(path, options), isCurrent,
            refresh: () => round5Host.update(menuIdentityView({})), say, timeZone: browserTimeZone,
            known: historyKnown, coverImage: menuArtwork, openPlaylist: id => { void openHistoryPlaylist(id); },
            onRemoved: () => { vertical.progressReads = null; void refreshHomeWeek(); } });
          vertical.history = { owner, controller };
          queueMicrotask(() => { if (isCurrent()) void controller.load(); });
        }
        screen = renderHistoryV2(kit, menuIdentityView({}), { ...navigation, back: () => { void showAccountPlace(); } }, vertical.history.controller);
      }
      else if (route === "settings-friends") {
        const owner = dataAccountId();
        let mounted = true;
        const isCurrent = () => mounted && owner && owner === dataAccountId() && vertical.route === route;
        const controller = createSettingsFriends({ api: auth.api, isCurrent,
          onForbidden: () => recoverSocialHandle(isCurrent),
          refresh: () => { if (isCurrent()) screen.update(menuIdentityView({})); } });
        screen = renderSettingsFriendsV2(kit, menuIdentityView({}), navigation, controller);
        const remove = screen.remove.bind(screen);
        screen.remove = () => { mounted = false; remove(); };
        if (isCurrent()) void controller.load();
      }
      else if (route === "settings") screen = renderSettingsV2(kit, menuIdentityView({}), {
        ...navigation,
        family: settingsFamilyAction(),
        settingsFriends: dataAccountId() ? () => showRound5("settings-friends") : undefined,
        // bfbg.47: signed-in athletes pick their icon and avatar in Account > Profile; guests keep them here.
        avatar: auth.athlete ? undefined : () => showRound5("avatar"),
        achievements: () => showRound5("achievements"),
        multiplayer: () => showRound5("multiplayer"),
        icon: auth.athlete ? undefined : () => showRound5("icon"),
        weekly: () => showRound5("weekly-goal"),
        theme: () => showRound5("themes"),
        data: () => showRound5("settings-more"),
        [CAMERA_MENU_CONTROLS_SETTING.id]: () => showRound5("camera-menu-controls"),
        privacy: auth.athlete ? () => { void menu.setPlace("privacy", privacyPlace()).then(() => showRound5("privacy")); } : undefined,
      });
      else {
        // Retain the actual host snapshot across native viewport/XR re-framing.
        vertical.account = supplied ?? vertical.account ?? { signedIn: false };
        screen = renderAccountV2(kit, menuIdentityView(vertical.account), { ...navigation, sms: smsActions(), weight: weightActions(),
          selectCategory: (id) => { vertical.accountCategory = { athleteId: auth.athlete?.athleteId, id }; if (vertical.account) vertical.account = { ...vertical.account, category: id }; },
          back: () => showRound5("home"), signIn: signIn,
          select: (id) => onItem({ screen: "account", data: { action: id }, xr: Boolean(menu.xr.active), index: 0 }) });
      }
      const update = screen.update.bind(screen);
      // Only these bodies handle their own resize. Refresh the bars with the
      // mounted view, not a new identity-only model that drops loaded data.
      // Their bodies now rebuild on any flat resize, including the portrait/desktop
      // switch (g3w1d), so keep the mounted screen and its selections in place.
      const friends = route === "friends" || route === "settings-friends";
      const selfResize = ["create", "achievements", "icon", "multiplayer", "settings-more", "privacy-policy"].includes(route);
      if (!menu.xr.active && (friends || selfResize)) {
        const accountId = () => friends ? dataAccountId() : auth.athlete?.athleteId;
        const owner = accountId();
        screen.reframe = () => {
          if (!owner || owner !== accountId()) return false;
          update();
          return true;
        };
      }
      return { ...screen, update(next) {
        if (route === "account") vertical.account = next;
        update(menuIdentityView(next));
      } };
    }
    else if (route === "sign-in") return renderDeviceSignIn(kit, supplied ?? vertical.device ?? { status: "starting", busy: true }, {
      cancel: () => { cancelDeviceSignIn(); showRound5("settings"); },
      retry: () => { void startDeviceSignIn(); }, openBrowser: () => { void openBrowserSignIn(); },
    });
    else if (["birthday", "handle", "rights"].includes(route)) return renderOnboardingV2(kit, route, supplied, actions);
    else if (route === "setup") return renderOnboardingV2(kit, route, onboardingView(route, {
      paid: paidWorkoutAccess(), signedIn: Boolean(auth.athlete), handle: friendsCtl?.state.me?.handle, input: calibrationProfile.inputMode(),
    }), {
      selectInput: chooseCalibrationInput,
      signIn, switchAccount: () => { void showAccountPlace(); },
    });
    else if (route === "setup-webcam") return renderOnboardingV2(kit, route, onboardingView(route, webcamView()), {
      allowCamera: () => { beginCameraTracking(); },
      retry: () => { if (calibrationUi.tracking) beginCameraTracking({ retry: true }); else void beginCalibrationSetup(); },
      back: () => { void cancelCalibrationSetup(); },
      continue: continueCameraSetup, recalibrate: requestRecalibration, selectHand: chooseCalibrationHand,
    });
    else if (route === "setup-vr") return renderOnboardingV2(kit, route, vrSetupView(), {
      enterVr: enterCalibrationVr, recalibrate: requestRecalibration, selectHand: chooseCalibrationHand, back: () => { void cancelCalibrationSetup(); },
    });
    else screen = basicScreen(kit, [round5Heading(kit, "Search", "Coming later: find any song or playlist.", 300), round5Back()]);
    if (route === "preview") {
      const panel = screen.parts.find((p) => p.key === "your-progress"), draw = panel.draw;
      panel.set({ draw(g, W, H) {
        draw(g, W, H);
        const mine = auth.athlete && vertical.progressMine;
        if (mine && Number.isFinite(mine.points)) {
          kit.draw.T(g, mine.points.toLocaleString("en-US"), 220, 132, { size: 30 });
          kit.draw.T(g, mine.when ?? "", 220, 156, { size: 16, weight: 400 });
        }
      } });
    }
    const chrome = chromeParts(kit).map((spec) => kit.add({ ...spec, key: spec.name }));
    const extras = screen.parts.filter((p) => ["home-friends", "daily-swapped"].includes(p.key));
    const remove = screen.remove.bind(screen), reveal = screen.reveal.bind(screen), update = screen.update.bind(screen);
    return { ...screen, parts: [...screen.parts, ...chrome],
      update(next) { update(next); for (const p of extras) p.redraw(); chrome.find((p) => p.key === "account-chip")?.redraw(); },
      reveal(o) { reveal(o); kit.reveal(chrome, o); }, remove() { remove(); for (const p of chrome) kit.remove(p); } };
  });
  // A failed initial fetch can precede the menu. Do not leave the header muted indefinitely.
  if (typeof contentError === 'string' && contentError && note.textContent === contentError) say(contentError, 6000);
  commitCovers?.();
  preparePreviewSong();
  } catch (error) {
    vertical.route = previousRoute;
    say(`Could not open ${route}: ${message(error)}`);
  }
}
function signIn() {
  if (auth.unknown) { say(ACCOUNT_TROUBLE_TEXT); void auth.retry(); return; }
  if (!calibrationUi.complete && vertical.input !== "mouse") { say("Finish calibration before signing in."); return; }
  if (menu.xr.active) { void startDeviceSignIn(); }
  else {
    say("Opening sign-in…", 0);
    void auth.signIn().catch((error) => say(`Sign-in failed: ${message(error)}`));
  }
}

// Only published worlds are selectable, including for admins. Retired styles are not worlds.
function publishedThemeRows() {
  const metadata = themeCatalog.themes.map((t) => ({ id: t.id, previewImage: t.previewUrl }));
  return themeWorlds(metadata).filter((row) => !row.adminOnly &&
    metadata.some((t) => t.id === row.id) && registry.get(row.id));
}
function syncKitTheme() {
  setTheme(registry.current().id);
}
function readBeatEffects() {
  let enabled = true;
  try {
    const storage = pickerStorage();
    const saved = storage?.getItem("aerobeat.beatEffects");
    if (saved === "on" || saved === "off") return saved === "on";
    const legacy = storage?.getItem("aerobeat.reactiveThemes");
    enabled = legacy !== "off";
    if (legacy === "on" || legacy === "off") {
      storage.setItem("aerobeat.beatEffects", legacy);
      storage.removeItem("aerobeat.reactiveThemes");
    }
  } catch { /* Retain a migrated choice even when saving is blocked. */ }
  return enabled;
}
/** This account's server award facts, or null while unknown (guest, loading, failed). */
function currentThemeAwards() {
  return knownThemeAwards(vertical.themeAwards, auth.athlete?.athleteId);
}
function themesView() {
  const picker = isThemePickerTier(state.athleteTier);
  const rows = themeLockRows(publishedThemeRows().map((row) => ({ ...row, sub: "" })),
    { tier: state.athleteTier, awards: currentThemeAwards(), signedIn: Boolean(auth.athlete) });
  return menuIdentityView({ rows, switchLocked: !picker, currentId: registry.current().id,
    me: state.athleteTier === null ? null : { tier: state.athleteTier },
    saving: Boolean(vertical.themeSaving), error: vertical.themeError || "" });
}
async function selectThemeRow(id) {
  const row = vertical.themeSaving || state.mode !== "menu" ? null : themesView().rows.find((entry) => entry.id === id);
  // Locked (unearned, or awards unknown) never switches; the screen shows how to unlock it.
  if (!row || row.locked) return;
  vertical.themeError = "";
  if (row.proLocked || !isThemePickerTier(state.athleteTier)) {
    vertical.themeError = "Switching themes is a Premium feature."; refreshRound5(); return;
  }
  if (id === registry.current().id) {
    syncKitTheme(); refreshRound5(); return;
  }
  if (!saveAthleteThemeId(pickerStorage(), { tier: state.athleteTier, themeId: id, catalog: themeCatalog })) {
    vertical.themeError = "Switching themes is a Premium feature."; refreshRound5(); return;
  }
  vertical.themeSaving = true; refreshRound5();
  try { await switcher.show(id); }
  catch (error) { vertical.themeError = message(error); }
  finally { vertical.themeSaving = false; syncKitTheme(); refreshRound5(); }
}
/** Home wears a saved non-default theme only once this account's awards include it. */
async function refreshThemeAwards() {
  const owner = auth.athlete, ownerId = owner?.athleteId ?? null;
  const saved = readAthleteThemeId(pickerStorage());
  if (!ownerId || !isThemePickerTier(state.athleteTier) || !saved || saved === DEFAULT_THEME_ID) return;
  const known = () => vertical.themeAwards?.owner === ownerId && vertical.themeAwards.status === "ready";
  if (known()) return;
  await readMyAchievements({
    request: path => auth.api.request(path),
    isCurrent: () => auth.athlete === owner && !known(),
    publish: body => { vertical.themeAwards = { owner: ownerId, status: "ready", body }; void unequipUnearnedTheme(); },
    unavailable: () => {},
  });
}
/** A worn personal theme the server says is not earned falls back to Aqua; the saved choice is kept. */
async function unequipUnearnedTheme() {
  const worn = registry.current().id;
  if (vertical.themeSaving || state.mode !== "menu" || worn !== readAthleteThemeId(pickerStorage()) || themeEquippable(worn, currentThemeAwards())) return;
  vertical.themeSaving = true; refreshRound5();
  try { await switcher.show(DEFAULT_THEME_ID); }
  catch (error) { vertical.themeError = message(error); }
  finally { vertical.themeSaving = false; syncKitTheme(); refreshRound5(); }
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
  if (item.screen === "settings" && data?.action === "themes") { showRound5("themes"); return; }
  // VR: device-code sign-in (a code + QR to approve on a phone), or "Open in browser".
  if (item.screen === "settings" && data?.action === "sign-in") { signIn(); return; }
  if (item.screen === "settings" && data?.action === "privacy") { void menu.setPlace("privacy", privacyPlace()).then(() => menu.goTo({ id: "privacy" })); return; }
  if (item.screen === "privacy" && data?.action === "capture") { void toggleCapture(); return; }
  if (item.screen === "privacy" && data?.action === "region") { void toggleRegion(); return; }
  if (item.screen === "settings" && data?.action === "account") { void showAccountPlace(); return; }
  if (item.screen === "account" && data?.action === "profile-icon") { void openIconPicker(); return; }
  if (item.screen === "account" && data?.action === "profile-avatar") { showRound5("avatar"); return; }
  if (item.screen === "account" && data?.action === "workout-history") { showRound5("history", { fresh: true }); return; }
  if (item.screen === "account" && data?.action === "handle") { void editHandle(); return; }
  if (item.screen === "account" && data?.action === "birthday") { void editBirthday(); return; }
  if (item.screen === "account" && data?.action === "weight") { void editWeight(); return; }
  if (item.screen === "account" && data?.action === "sms") { void openSms(); return; }
  if (item.screen === "account" && (data?.action === "manage-billing" || data?.action === "upgrade")) { void openBilling(data.action); return; }
  if (item.screen === "account" && data?.action === "plan") { void openBilling(isPremium(state.athleteTier) ? "manage-billing" : "upgrade"); return; }
  if (item.screen === "account" && data?.action === "invite") { void inviteFriends(); return; }
  // "Requests, remove or block" is the Settings friends manager; the Friends tab when it is unavailable (as in Settings).
  if (item.screen === "account" && data?.action === "friend-list") { showRound5(dataAccountId() ? "settings-friends" : "friends"); return; }
  if (item.screen === "account" && data?.action === "download-data") { void downloadAccountData(); return; }
  if (item.screen === "account" && data?.action === "download-again") { vertical.account?.downloadAgain?.(); return; }
  if (item.screen === "account" && data?.action === "delete-account") { confirmAccountDeletion(); return; }
  if (item.screen === "account" && ["delete-cancel", "data-done"].includes(data?.action)) { void showAccountPlace(); return; }
  if (item.screen === "account" && data?.action === "delete-confirm") { void deleteAccountData(); return; }
  if (item.screen === "account" && data?.action === "sign-out") { say("Signing out…", 0); void auth.signOut().catch((error) => say(`Sign-out failed: ${message(error)}`)); return; }
  if (item.screen === "library" && data?.action === "premium") {
    legacyPlace(data.place); return;
  }
  if ((item.screen === "archive" || item.screen === "for-you") && data?.removedPlaylist) { void openRemovedPlaylist(data.removedPlaylist); return; }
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
    // A station has moved on: go back to it instead of replaying an old slot.
    if (r.playlist?.station) void openStation(r.playlist.station.id);
    else if (r.map.library && !r.playlist?.offline) void playDownloaded(r.map.library, item.xr, purpose);
    else if (r.total > 1 && purpose === "play") startRun(purpose, r.playlist, r.playlist.maps[0], item.xr, r.playlist.maps);
    else startRun(purpose, r.playlist, r.map, item.xr);
  };
  // First sign-in: age (month/year steppers, then confirm) and handle (pick one of 4 suggestions).
  if (item.screen === "results" && data?.action === "again" && state.lastResult) { replay(String(state.lastResult.purpose) === "visual_test" ? "visual_test" : "play"); return; }
  if (item.screen === "results" && data?.action === "test" && state.lastResult) { replay("visual_test"); return; }
}

function previewPlaylist() {
  const s = menu?.screen;
  if (s?.id !== "preview") return null;
  return s.index === 0 ? content.playlistOfTheDay : content.recommended[s.index - 1];
}

async function closeCalibrationForPlay(xr) {
  // VR setup releases its own tracker after measurement. Never reopen it from Play.
  if (xr || vertical.input === "mouse") return true;
  if (calibrationUi.busy) return false;
  game.setWebcamCalibrationCaptureEnabled(false);
  // icydw: a headset athlete whose VR session ended (Quest menu exit, End workout in 2D) goes back into
  // VR setup from Workout, never to webcam setup. Still on the tap's stack, so the XR request is allowed.
  if (calibrationProfile.inputMode() === "vr") {
    const kind = calibrationUi.xrMode === "ar" ? "ar" : "vr";
    if (menu?.xr?.isAvailable?.(kind)) { chooseCalibrationInput(kind); return false; }
  }
  if (calibrationProfile.inputMode() !== "webcam") { chooseCalibrationInput("webcam"); return false; }
  if (!calibrationUi.complete) {
    calibrationUi.requestKey = null;
    showRound5("setup-webcam");
    return false;
  }
  // Native retains committed geometry, releases pre-song media ownership and
  // lets the normal Play path establish its OWN current tracking/evidence.
  calibrationUi.busy = true;
  try {
    await game.cancelBodyCalibration();
    // Play releases the presong owner, not the genuinely completed setup.
    // Results/Home must not poll its cancelled snapshot or start another restore.
    calibrationUi.requestKey = null; calibrationUi.native = null;
    return true;
  }
  catch (error) { calibrationUi.error = message(error); say(calibrationUi.error); return false; }
  finally { calibrationUi.busy = false; }
}

/**
 * Imports the map through the game (BeatSaver, real network) and starts a real session.
 * @param {"play" | "visual_test"} purpose @param {CatalogPlaylist} playlist @param {CatalogMap} map @param {boolean} xr
 */
async function startRun(purpose, playlist, map, xr, queue = [map]) {
  if (state.mode !== "menu" || !map || starting) return;
  vertical.claimAthlete?.();
  // Capture all three independent choices BEFORE calibration/theme can yield.
  const choices = playlist.offline ? playlist.recipe.musicalVariants : previewChoices();
  if (purpose === "play" && !admitWorkout(choices)) return;
  vertical.songAudioPreview?.stop();
  const snapshot = workoutPreparationSnapshot(playlist, choices);
  const { recipe } = snapshot;
  // Song speed is disabled on radio stations: everyone hears the same moment.
  const settings = playlist.station ? Object.freeze({ ...snapshot.settings, modifiers: Object.freeze({ ...snapshot.settings.modifiers, speed: 1 }) }) : snapshot.settings;
  const preview = vertical.previewPreparation;
  const songs = queue.filter((m) => m && m.id);
  starting = true; offlineOpening.pause();
  try {
    if (purpose === "play" && !await closeCalibrationForPlay(xr)) return;
    await applyPlaylistTheme(playlist, xr, settings.useTheme);
    if (state.mode !== "menu") return;
    state.lastResult = null;
    game[Symbol.for("aerobeat.web-assembly.internal-expected-next-song")]?.(null); // sipcu: a new run never inherits an old run's next song.
    // Promote the SAME object: nextSong.take is keyed by exact owner/map identity.
    // Recheck after calibration/theme awaits; Back, auth/profile or host replacement
    // must not lend an obsolete Preview result to the new run.
    const reusable = purpose === "play" && preview && vertical.previewPreparation === preview &&
      matchingPreviewPreparation(preview, playlist, map, snapshot) &&
      matchingPreviewPreparation(preview, playlist, map, workoutPreparationSnapshot(playlist));
    if (!reusable) nextSong.clear();
    // Downloaded variants stay cached; Workout stops fetching more.
    preview?.variants?.abort();
    vertical.previewPreparation = null;
    // kp69: an XR run records the session it plays in (AR or VR): the native mode once presenting, else the setup choice.
    state.run = Object.assign(reusable ? preview : {}, { purpose, video: videoEnabled(), calorieOwner: dataAccountId(), map, playlist, xr, xrMode: xr ? menu.xr.mode ?? calibrationUi.xrMode : null,
      // Fresh settings: the current modifiers/theme, never a Preview owner's older ones.
      recipe: reusable && JSON.stringify(preview.recipe) === JSON.stringify(recipe) ? preview.recipe : recipe, settings,
      guest: !auth.athlete, accountUnknown: auth.unknown, workoutOwner: auth.athlete?.athleteId, completionId: auth.athlete && purpose === 'play' ? crypto.randomUUID?.() : undefined,
      boardOwner: boardKey(playlist), queue: songs, position: Math.max(0, songs.indexOf(map)), songs: [] });
    // Keep Preview's prepared object, but use the same workout identity at both ends.
    state.run.workout = workoutPlaylist(playlist);
    if (purpose === "play" && !playlist.station && !state.run.workout.singleSong && songs.length === playlist.maps.length) apiContent.playlistStarted(playlist);
    await playSong(state.run);
  } finally {
    starting = false;
    // 1xlab: a first load cancelled before this run settled already returned Home
    // while `starting` held the playlist's theme; restore the athlete's own now.
    if (state.mode === "menu" && vertical.route === "home") void applyHomeTheme();
  }
}

// Later songs download in the background. Native import and decode wait for each lookahead.
/** Arm the lookahead once the current song's native start has resolved. @param {Record<string, any>} run */
function scheduleNextSong(run) {
  clearTimeout(run.nextSongTimer);
  const position = run.position, map = run.map;
  run.nextSongTimer = setTimeout(() => {
    run.nextSongTimer = 0;
    if (run.position === position && run.map === map && run.hostedStarted && !run.preparation) prepareNextSong(run);
  }, NEXT_SONG_LOOKAHEAD_DELAY_MS);
}
/** Prepare the next entry in the background while the current song plays.
 * Advance joins this work through nextSong.take, or prepares in the foreground. */
function prepareNextSong(run) {
  if (state.mode !== "game" || state.run !== run || run.purpose !== "play" || run.exiting) return;
  if (run.xr && !(game.hostedAdvance === true && menu?.xr?.active)) return;
  const next = run.queue[run.position + 1] ?? (run.playlist?.station ? peekStationSong(run) : null);
  if (!next || next.library || next === run.map) return;
  const via = run.playlist === content.playlistOfTheDay && content.sources?.playlistOfTheDay === "api-daily" ? "daily" : "playlist";
  // start settles with a value or a failure, never a rejection; take owns the
  // single foreground retry, so a background failure surfaces only at advance.
  void Promise.resolve(nextSong.start(run, next, via)).then(result => {
    // sipcu: name the run's prepared next song so native completion can skip its 1.5 s dwell.
    if (result?.value && state.run === run && run.queue[run.position + 1] === next && nextSong.ready(run, next)) {
      game[Symbol.for("aerobeat.web-assembly.internal-expected-next-song")]?.(result.value);
    }
  });
}

/** A station's queue holds only the song playing now, so look the next slot up to prefetch it.
 * It stays out of the queue (no skipping ahead) until nextStationSong takes it. @param {Record<string, any>} run */
function peekStationSong(run) {
  run.stationNext = getStations().next(run.playlist.station, { ahead: true });
  return run.stationNext?.maps[0] ?? null;
}

/**
 * Plays the run's current song inside the menu's world, in flat or VR.
 * @param {Record<string, any>} run
 */
async function playSong(run) {
  if (state.run !== run) return;
  if (run.settings) game.setAthleteDifficulty(run.settings.songEdits?.get(run.map)?.difficulty ?? run.settings.difficulty, { paid: paidWorkoutAccess() });
  else syncDifficulty();
  run.preparation?.operation.cancel();
  clearTimeout(run.nextSongTimer);
  const map = run.map;
  const preparation = { map, status: "loading", phase: "Preparing song", loadedBytes: null, totalBytes: null, dirty: true, operation: null };
  const owns = () => state.mode === "game" && state.run === run && run.map === map && run.preparation === preparation && !run.exiting;
  preparation.operation = createSongPreparation({ onProgress: (progress) => {
    if (!owns()) return;
    Object.assign(preparation, progress, { dirty: true });
  } });
  run.preparation = preparation;
  run.hostedStarted = false;
  run.startedAt = Date.now();
  Object.assign(flatUi, { run, map, session: null, busy: false });
  state.mode = "game";
  stopMenuCamera();
  if (!run.xr) showHosted(true);
  // Between, Playing and Pause share all queue covers for the workout.
  const commitCovers = state.coverCache?.beginRoute();
  const coversReady = state.coverCache?.prepareWorkout?.(run.queue);
  // A prepared swap can mount the incoming HUD immediately. The lane sign
  // draws native countdown digits. Keep progress available if startup stalls.
  if (run.xr && run.downloaded && nextSong.ready(run, map)) {
    preparation.handoffUntil = performance.now() + 1000;
    showLaneCountdown();
  } else refreshSongPreparation();
  commitCovers?.();
  const via = run.playlist === content.playlistOfTheDay && content.sources?.playlistOfTheDay === "api-daily" ? "daily" : "playlist";
  const station = run.purpose === "play" ? run.playlist.station : undefined;
  let songLoading = false;
  if (station) void getStations().refresh(station.id);
  try {
    await preparation.operation.run(async (options) => {
      const check = () => {
        options.signal.throwIfAborted();
        if (!owns()) throw new DOMException("Song preparation replaced", "AbortError");
      };
      // Override only this song. The next generated song replays the captured recipe.
      const edit = run.settings?.songEdits?.get(map);
      let choice = run.resolvedCharts?.get(map) ?? songChartChoice(map, run.settings ?? {}, edit);
      if (choice.pending) {
        // Preview may have closed before readiness arrived. Retry without mutating a frozen catalog card.
        const card = { ...map, provider: 'beatsaver' };
        await loadStoredLevels({ maps: [card] }, false);
        check();
        choice = songChartChoice(card, run.settings, edit);
        if (choice.pending) throw new Error('BeatSaver difficulty information is unavailable.');
        (run.resolvedCharts ??= new Map()).set(map, choice);
      }
      const recipe = choice.charts === 'beatsaver' ? createRunRecipe({ mode: 'flow', lane: 'off' }) : run.recipe;
      const applyMode = async () => {
        const { mode, knees } = recipe.musicalVariants;
        if (mode !== "mixed" && gameplayMode() !== mode) {
          options.onProgress({ phase: "Applying workout mode" });
          await game.selectGameplayAxes(mode === "boxing" ? "boxing_collider_v1" : "flow_colliders_v1");
          check();
        }
        return knees;
      };
      const knees = await applyMode();
      if (run.settings) {
        const current = game.getWorkoutModifiersSnapshot(), desired = run.settings.modifiers;
        if (Object.keys(desired).some((key) => current[key] !== desired[key])) {
          await game.setWorkoutModifiers(desired);
          check();
        }
      }
      const setup = getGameSetupSnapshot();
      const obstaclesEnabled = run.settings ? !run.settings.modifiers.noObstacles : setup.obstaclesEnabled;
      if ((setup.kneeStrikesEnabled === true) !== knees || setup.obstaclesEnabled !== obstaclesEnabled) setGameSetupSnapshot({ ...setup, kneeStrikesEnabled: knees, obstaclesEnabled });
      songLoading = true;
      const selection = await nextSong.take(run, map, via, options);
      check();
      songLoading = false;
      // wky7j: this is now the playing song; send its deferred background pick once.
      const owedPick = run.owedPicks?.get(map);
      run.owedPicks?.delete(map);
      owedPick?.();
      await coversReady;
      check();
      run.downloads?.delete(map);
      await playLibrarySong(run, selection, options, check, recipe, choice.charts);
      check();
      // A song on its BeatSaver chart plays Flow in any run: saved as Boxing, it could not play again.
      if (JSON.stringify(recipe) === JSON.stringify(run.recipe)) (run.playedFrom ??= new Map()).set(map, selection);
    });
    if (!owns()) return;
    run.preparation = null;
    run.stationAutoRetries = 0;
    run.hostedStarted = true;
    say("");
    mountFlatGameplay(run);
    scheduleNextSong(run);
    // Never before Play: songs 2..N download while this song plays.
    void downloadRemainingSongs(run, via);
  } catch (error) {
    if (!owns()) return;
    run.afterCompletedSong = false; // Retry may come long after the last song.
    // A failed native start may leave the next package staged.
    nextSong.clear();
    const reason = preparation.operation.signal.reason ?? error;
    // A deadline ends this UI observation, not the shared queued generation.
    // Only an actually observed pending response qualifies; failed jobs and
    // package/audio/native startup errors remain ordinary errors.
    const pending = reason?.name === "TimeoutError" && ["queued", "leased"].includes(preparation.job?.state);
    // Keep the current slot until the athlete chooses Retry, Skip or Exit.
    if (!pending) console.error("aerobeat workout preparation failed:", preparationFailureDetails(reason, preparation.phase));
    // popm9: a station song whose fetch failed transiently rejoins the station on its own, up to
    // STATION_AUTO_RETRIES times (1.5 s, then 3 s), before Retry is offered (the manual Retry already recovers).
    preparation.audioBlocked = reason?.code === "audio_autoplay_blocked";
    const transient = station && !preparation.audioBlocked && songLoading && !pending && reason?.signInRequired !== true && reason?.name !== "AbortError"
      && reason?.name !== "TimeoutError" && loadFailReason(reason, preparation.phase) === "fetch";
    if (transient && (run.stationAutoRetries ?? 0) < STATION_AUTO_RETRIES) {
      const attempt = run.stationAutoRetries = (run.stationAutoRetries ?? 0) + 1;
      preparation.phase = "Preparing song"; preparation.dirty = true; refreshSongPreparation();
      setTimeout(() => {
        if (state.run !== run || run.exiting || run.preparation !== preparation) return;
        nextSong.clear(); void retryStation(run);
      }, STATION_AUTO_RETRY_MS * attempt);
      return;
    }
    // A station slot whose song did not load is reported once; it earns nothing.
    if (station && songLoading && !pending && reason?.signInRequired !== true && reason?.name !== "AbortError") {
      void getStations().reportLoadFailure(station, loadFailReason(reason, preparation.phase), event => auth.api.postPlay(event));
    }
    preparation.status = pending ? "pending" : "error";
    preparation.signInRequired = !pending && reason?.signInRequired === true && !auth.signedIn && run.playlist.source === "beatsaver-search";
    if (pending) say(""); // Do not leave an active-preparation toast after detaching.
    preparation.dirty = true;
    // The original error remains at signal.reason; UI copy contains no private URLs.
    refreshSongPreparation();
  }
}

/**
 * Plays the run's current song from the game's library (an imported API song).
 * @param {Record<string, any>} run @param {{collectionId: string, packageId: string}} selection
 */
async function playLibrarySong(run, selection, options, check, recipe = run.recipe, charts) {
  options.onProgress({ phase: "Applying prepared chart" });
  await applyRunAuthoredSelection(game, recipe, selection);
  check();
  // Only normal native Play selects/validates the incoming package. No outgoing
  // snapshot gate or early package activation is used to approve this selector.
  const host = { app: menu.app, camera: menu.context.camera, parent: menu.rig, theme: menu.theme };
  const afterCompletedSong = run.afterCompletedSong === true; run.afterCompletedSong = false; // Not for Restart.
  const playOptions = { ...options, purpose: run.purpose, awaitReady: true, afterCompletedSong };
  if (!run.xr) playOptions.pointerMode = vertical.pointerMode ?? null;
  const songId = run.playlist.station ? undefined : songBoard(run.playlist, run.map)?.id;
  const eligible = run.purpose === 'play' && songId &&
    (run.guest ? !auth.athlete || run.accountUnknown : auth.athlete && run.calorieOwner === dataAccountId());
  const single = run.workout?.singleSong && run.completionId && run.workoutOwner === auth.athlete?.athleteId;
  // bfbg.50: every song of a signed-in run names the run (its playlist completionId) and playlist for
  // Workout history, separately from the per-song completionId the song board dedupes on.
  const inRun = run.completionId && run.workoutOwner === auth.athlete?.athleteId && !run.playlist.station;
  // enm7: a catalog playlist's song plays carry the mode and chart source played; the game adds the served level.
  // p6dfq: one board per playlist/mode/level; BeatSaver originals score against the AeroBeat chart's counts.
  const boardFacts = { mode: recipe?.musicalVariants?.mode, provider: 'aerobeat' };
  game.setSongCharts?.(charts ?? 'aerobeat');
  game.setSongLeaderboard?.(eligible ? { id: songId, provider: run.map.provider, context: 'workout',
    ...(single && { song: run.workout.id, playlist: run.workout.id, completionId: run.completionId }),
    ...(inRun && { runId: run.completionId, ...(isApiPlaylist(run.playlist) && { runPlaylist: run.playlist.id, boardFacts }) }) } : null);
  options.onProgress({ phase: "Starting workout" });
  const station = run.purpose === "play" ? run.playlist.station : undefined;
  if (station) {
    // Read the station time only now, so loading time does not put this athlete behind.
    // A slot still ahead is prepared at once; the game starts its count in time to end on the slot start.
    game[LIVE_ENTRY](station.untilStartMs() > 0 ? null : station.positionMs());
    game[RADIO_SLOT]?.({ stationId: station.id, slot: station.slot, stationDate: station.date, song: station.song,
      untilStartMs: station.untilStartMs, untilEndMs: station.untilEndMs, positionMs: station.positionMs });
  }
  if (run.xr) await game.playInHostedVr(host, selection, playOptions);
  else await game.playInHosted(host, selection, playOptions);
  check();
}

/** @param {{collectionId: string, packageId: string, title: string}} data @param {boolean} xr @param {"play" | "visual_test"} [purpose] */
async function playDownloaded(data, xr, purpose = "play") {
  if (state.mode !== "menu" || starting) return;
  vertical.claimAthlete?.();
  const choices = previewChoices();
  if (purpose === "play" && !admitWorkout(choices)) return;
  const recipe = createRunRecipe(choices);
  const { locked, ...modifiers } = previewModifiers();
  const settings = Object.freeze({ modifiers: Object.freeze(modifiers), difficulty: vertical.difficulty });
  starting = true; offlineOpening.pause();
  try {
    if (purpose === "play" && !await closeCalibrationForPlay(xr)) return;
    if (state.mode !== "menu") return;
    state.lastResult = null;
    game[Symbol.for("aerobeat.web-assembly.internal-expected-next-song")]?.(null);
    nextSong.clear();
    vertical.previewPreparation?.variants?.abort();
    const map = { id: "", name: data.title, songName: data.title, artist: "", mapper: "", cover: null, library: data };
    state.run = { purpose, video: videoEnabled(), calorieOwner: dataAccountId(), map, playlist: { id: "library", name: "Library", owner: "", source: "library", cover: null, maps: [map] }, xr, xrMode: xr ? menu.xr.mode ?? calibrationUi.xrMode : null, recipe, settings, queue: [map], position: 0, songs: [] };
    await playSong(state.run);
  } finally { starting = false; }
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
  // Native diagnostics retain their error/event ownership; they are not athlete toasts.
  // Flat and VR both finish only on aerobeat-hosted-play-end. session_changed completes before
  // hosted teardown; advancing there would finish the same song twice and race the next attachment.
}

/** A station keeps playing: queue the song of its next slot. @param {Record<string, any>} run */
function nextStationSong(run) {
  if (run.purpose !== "play" || !run.playlist.station) return null;
  const following = getStations().next(run.playlist.station);
  if (!following) return null;
  // Reuse the prefetched map object: the prepared song is keyed by it.
  const ahead = run.stationNext;
  run.stationNext = null;
  const [map] = ahead && ahead.station.slot === following.station.slot && ahead.station.date === following.station.date ? ahead.maps : following.maps;
  run.queue = [...run.queue, map];
  run.playlist = { ...following, maps: run.queue };
  return map;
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
  // VR: the next song plays in the same XR session (game.hostedAdvance, m5ix.20: the parked world is
  // reused and the T-pose kept), as long as the menu's session is still running.
  const canAdvance = !run.xr || (game.hostedAdvance === true && Boolean(menu?.xr?.active));
  // Radio: loading outlasted the slot, so the song ended without ever going live (it "joined" at its
  // own end). Nothing was played: record no result and go on to the next slot.
  if (run.playlist.station && end === "completed" && s.joinedAtMs >= s.timelinePositionMs) {
    run.queue = run.queue.slice(0, run.position);
    const following = canAdvance ? nextStationSong(run) : null;
    if (!following) { backToMenu(); return; }
    // A station song that ended with no hit (still warming up) also keeps the no-flash hold.
    run.map = following; delete run.songEnding; run.afterCompletedSong = true;
    void playSong(run);
    return;
  }
  const result = { index: run.position, map: run.map, end, timelinePositionMs: s.timelinePositionMs, score: s.score ?? 0, hits: s.hits ?? 0, misses: s.misses ?? 0, maxCombo: s.maxCombo ?? 0 };
  if (s.missingScore || s.score == null) run.missingScore = true;
  // p6dfq: normalization validity comes from the award itself, not the standalone song board.
  if (s.countsValid === true) result.countsValid = true;
  // The adaptive controller uses stars 2–6; Preview numbers those charts 1–5.
  const served = s.servedLevel;
  if (Number.isInteger(served)) result.difficulty = served - 1;
  result.feverIntervals = s.feverIntervals ?? null;
  result.bombs = Number.isInteger(s.bombs) ? s.bombs : 0; result.walls = Number.isInteger(s.walls) ? s.walls : 0;
  if (s.scoreModifiers) result.scoreModifiers = s.scoreModifiers;
  // Radio live join: a partial, unranked song; only the time after joining was played.
  if (s.joinedAtMs > 0) result.joinedAtMs = s.joinedAtMs;
  if (run.purpose === "play" && Number.isFinite(s.caloriesEstimate) && s.caloriesEstimate >= 0) {
    result.caloriesEstimate = s.caloriesEstimate;
    if (run.calorieOwner && run.calorieOwner === dataAccountId()) addCalories(pickerStorage(), run.calorieOwner, s.caloriesEstimate);
  }
  run.songs.push(result);
  if (run.workout?.singleSong) run.songPending = s.songPost?.pending;
  if (run.purpose === 'play' && s.songPost?.pending) (run.historyWrites ??= []).push(s.songPost.pending);
  if (run.purpose === 'play' && end === 'completed') {
    const id = songBoard(run.playlist, run.map)?.id;
    if (id && run.guest && (!auth.athlete || run.accountUnknown)) saveGuestScore(pickerStorage(), `song:${id}`, result.score ?? 0, s.awards);
    if (id && s.songPost?.id === id) {
      const pending = s.songPost.pending;
      songPosts.set(id, pending);
      const clear = () => { if (songPosts.get(id) === pending) songPosts.delete(id); };
      Promise.resolve(pending).then(clear, clear);
    }
    songBoards.reset();
  }
  // song_play is posted by the game (setAthleteApi); the host only posts it for an older game.
  if (run.purpose === "play" && typeof game.setAthleteApi !== "function") apiContent.songEnded({ playlist: run.playlist, map: run.map, end, score: result.score, maxCombo: result.maxCombo, startedAt: run.startedAt ?? null, xr: run.xr, xrMode: run.xrMode });
  state.lastResult = { purpose: run.purpose, map: run.map, playlist: run.playlist, ...result, songs: run.songs, total: run.queue.length };
  const next = end === "completed" && canAdvance ? run.queue[run.position + 1] ?? nextStationSong(run) : null;
  dispatchEvent(new CustomEvent("aerobeat-integration-song-end", { detail: { index: run.position, map: run.map.id, result, next: next?.id ?? null } }));
  if (!next) { backToMenu(); return; }
  run.position += 1; run.map = next; run.afterCompletedSong = true;
  void playSong(run);
}

// Flat and VR: hosted teardown hands the same world back to the menu, or starts the next song.
game.addEventListener("aerobeat-hosted-play-end", (/** @type {CustomEvent} */ event) => {
  const run = state.run; if (state.mode !== "game" || !run || run.preparation) return;
  // Only commit a manual Exit after cleanup succeeds, with its final song clock and Fever.
  if (run.exiting) {
    if (event.detail?.reason === "host" && run.exitSummary === null) run.exitSummary = event.detail.summary;
    return;
  }
  songEnded(run, event.detail?.reason === "completed" ? "completed" : "stopped", event.detail?.summary ?? {});
});
// Leaving VR during a run (Exit VR, system button): back to the flat menu. The game's presentation
// also ends (without the hosted flag) when endHostedPlay hands the scene back inside the session, so
// "left VR" means the menu's own session is no longer active; checked after the current event, since
// the menu and the game both listen to the session's end.
game.addEventListener("aerobeat-xr-change", (/** @type {CustomEvent} */ event) => {
  if (event.detail?.presenting) return;
  setTimeout(() => {
    const run = state.run;
    if (state.mode !== "game" || !run?.xr || run.exiting || menu?.xr?.active) return;
    // icydw: mid-song, the paused song stays in gameplay (Workout Interrupted), never the pre-shell.
    if (game.hostedInterrupted && !run.preparation) { interruptRun(run, game.hostedInterrupted); return; }
    // Still preparing: stop the held song properly so the next workout and Preview start clean.
    if (game.hostedInterrupted) void game.endHostedPlay("host").catch((error) => say(message(error)));
    backToMenu();
  }, 0);
});
/** @param {Record<string, any>} run @param {"vr"|"ar"|"webcam"} kind */
function interruptRun(run, kind) {
  if (state.run !== run || run.exiting) return;
  run.interrupted = { kind };
  if (flatUi.calibration) void closePausedCalibration(flatUi.calibration, null, false);
  // The pause published while XR was already inactive was not stored (the run did not count as
  // active yet): read the live snapshot before painting, so Re-enter is not stuck disabled.
  const live = game.graph?.gameplay?.getSnapshot?.();
  if (live) flatUi.session = live;
  if (gameRunActive(run, run.map)) showFlatGameplay("paused", flatGameView());
}
/** Re-enter VR/AR from the Workout Interrupted panel: the same paused song joins the new session. */
function rejoinInterruptedRun(run = state.run, map = run?.map) {
  if (!gameRunActive(run, map) || !run.interrupted || run.interrupted.kind === "webcam" || flatUi.busy || run.exiting) return;
  const kind = run.interrupted.kind, host = menu;
  flatUi.busy = true;
  if (flatUi.view) round5Host.update({ ...flatUi.view, busy: true, canRejoin: false });
  // The native request stays on this trusted select stack (user activation).
  const entered = host.xr.active ? Promise.resolve() : host.xr.enter(kind);
  void entered.then(async () => {
    if (state.run !== run || !run.interrupted || menu !== host) return;
    await game.rejoinHostedVr({ app: host.app, camera: host.context.camera, parent: host.rig, theme: host.theme });
    if (state.run !== run) return;
    run.interrupted = null; flatUi.busy = false;
    syncFlatGameplay();
  }).catch((error) => {
    if (state.run !== run) return;
    flatUi.busy = false;
    say(`Could not re-enter ${kind.toUpperCase()}: ${message(error)}`);
    if (gameRunActive(run, map)) showFlatGameplay("paused", flatGameView());
  });
}
/** Webcam Workout Interrupted: only the camera connection itself (track ended, unplugged, permission), never pose loss. */
function syncWebcamInterruption() {
  const run = state.run;
  if (!gameRunActive() || run.xr || run.exiting || run.preparation || vertical.pointerMode || typeof game.isWebcamDisconnected !== "function") return;
  const lost = game.isWebcamDisconnected() === true, session = flatUi.session?.session;
  if (lost && !run.interrupted) interruptRun(run, "webcam");
  else if (!lost && run.interrupted?.kind === "webcam" && !flatUi.busy) {
    run.interrupted = null;
    // The camera is back: resume only the pause the disconnect made, never an athlete's own Pause.
    if (session?.state === "paused_manual" && session.pauseReason === "webcam_disconnected") void flatGameCommand("resume");
    else syncFlatGameplay();
  }
}
// The flat "Menu" button stops the run: the result is this run's (stopped), not an earlier one's.
backButton.addEventListener("click", () => { void exitActiveWorkout(); });

function backToMenu() {
  const run = state.run;
  game.releaseKeptScene?.();
  if (menu?.context) menu.context.gameplayFever = null;
  feverEnvelope(false, false);
  game.graph?.renderer?.setFever?.(false, null, 0);
  state.mode = "menu"; state.run = null;
  run?.preparation?.operation.cancel();
  clearTimeout(run?.nextSongTimer);
  run?.downloadController?.abort();
  nextSong.clear();
  flatUi.phase = null; flatUi.run = null; flatUi.map = null; flatUi.busy = false;
  leaveRound5();
  const result = state.lastResult && run && run.boardOwner === boardKey(run.playlist) ? completedWorkout(run, workoutGrade) : null;
  // Activity v3: the finished playlist (total points; partial when any song was stopped or the run
  // ended early). Friends' playlist bests come only from a non-partial one.
  if (run && run.purpose === "play") {
    const partial = !fullPlaylistRun(run);
    // Each load resets startedAt, including a failed last song. Count only played time.
    const durationSec = run.songs.length && run.songs.every(song => Number.isFinite(song.timelinePositionMs) && song.timelinePositionMs >= 0)
      ? run.songs.reduce((ms, song) => ms + Math.max(0, song.timelinePositionMs - (song.joinedAtMs ?? 0)), 0) / 1000 : null;
    const points = run.songs.reduce((t, song) => t + (song.score ?? 0), 0);
    const sameOwner = run.guest ? !auth.athlete || run.accountUnknown : auth.athlete && run.workoutOwner === auth.athlete?.athleteId;
    const workout = !partial && sameOwner && !run.guest && run.completionId;
    const playlist = run.workout ?? run.playlist;
    const awards = !partial && !playlist.singleSong && result?.complete &&
      Number.isFinite(result.accuracy) && result.accuracy >= 0 && result.accuracy <= 100 ? {
      grade: result.grade, accuracy: result.accuracy,
      ...(run.songs.every(song => Array.isArray(song.feverIntervals)) && typeof result.feverAward === 'boolean'
        ? { feverKept: result.feverAward } : {})
    } : undefined;
    const finish = sameOwner && !playlist.station && (!playlist.singleSong || workout) ? apiContent.playlistFinished(playlist, { partial, points, durationSec,
      ...(awards && { awards }),
      ...(workout && { leaderboard: leaderboardRun({ ...run, playlist }), completionId: run.completionId }),
      // jc61: a partial finish names its run (no completionId), so Workout history joins its summary to the run's row.
      ...(partial && sameOwner && !run.guest && run.completionId && { runId: run.completionId }),
      // bfbg.50 Workout history row: the same Results summary Playlist Complete shows, also for a run
      // ended early or with skipped songs (jc61), which Results still grades.
      // l8wf: the session the songs actually played in wins over the mode chosen at start (an XR run may start before presenting).
      ...(result && { run: runSummary(result, { mode: run.recipe?.musicalVariants?.mode, input: run.xr ? xrInput(game?.sessionXrMode ?? run.xrMode) : vertical.pointerMode ?? "webcam" }) }) }) : undefined;
    // Home needs both the playlist credit and the song's points and calories.
    const pending = run.songPending ? Promise.all([finish, run.songPending]).then(([status]) => status) : finish;
    if (sameOwner) rememberOfflineRun(run);
    if (sameOwner && !run.guest) {
      rememberRecent(pickerStorage(), run.workoutOwner, playlist, { partial, durationSec });
      const expected = run.songs.filter(song => song.end === 'completed').map(song => completionKey('song', song.map));
      if (!partial && isApiPlaylist(playlist)) expected.push(completionKey('playlist', playlist));
      // A stopped workout also changes Recent, without a completion to wait for.
      if (expected.length || run.historyWrites?.length || (partial && finish)) completion.afterWorkout(run.workoutOwner, [finish, ...(run.historyWrites ?? [])], expected);
    }
    if (workout) {
      const last = vertical.lastWorkout = { owner: run.workoutOwner, playlist, pending, at: new Date().toISOString() };
      if (playlist.singleSong) {
        // Readiness can still be stale before the completion writes land.
        last.artwork = Promise.resolve(pending).then(() => {
          if (vertical.lastWorkout === last && last.owner === auth.athlete?.athleteId)
            return vertical.searchController?.refreshPlayed(run.map);
        });
      }
      void pending?.then(status => {
        if (status === 201 && run.workoutOwner === auth.athlete?.athleteId) void refreshHomeWeek();
      });
    } else if (run.guest && sameOwner && !partial && isApiPlaylist(run.playlist)) {
      try { guestWeek(pickerStorage(), { completed: true }); }
      catch { say("Couldn't save this workout on this device."); }
    }
    publicBoard.reset();
    const { id, source, generated } = run.playlist;
    if (!partial && id && !run.playlist.station && !generated && source !== 'library' && source !== 'my-music') {
      if (auth.athlete && !(run.guest && run.accountUnknown)) {
        vertical.playlistPost = { id, pending };
      }
      else if (run.guest) saveGuestScore(pickerStorage(), id, points, awards);
    }
  }
  if (run) dispatchEvent(new CustomEvent("aerobeat-integration-run-end", { detail: { end: run.songs.at(-1)?.end ?? "stopped", songs: run.songs.map((r) => ({ map: r.map.id, end: r.end, score: r.score })), playlist: run.playlist.id } }));
  showHosted(false);
  menu.setHidden(false);
  refreshLibraryPlace();
  if (state.lastResult && run) {
    if (result) {
      state.lastResult.workout = result;
      // Only a full playlist goes on the session board; a partial run still gets Playlist Complete.
      if (result.complete) sessionBoards.set(run.boardOwner, workoutBoard(sessionBoards.get(run.boardOwner), result));
    }
    void showResults();
  }
  // 1xlab: a cancelled load (no song result) goes Home in the athlete's own theme.
  else { showRound5("home"); void applyHomeTheme(); }
}

function resultsView() {
  const r = state.lastResult;
  if (!r) return {};
  // Covers resolve through the menu cache; a late image refreshes this route.
  const workout = r.workout && { ...r.workout, songs: r.workout.songs.map(({ coverUrl, coverVariants, ...song }) =>
    ({ ...song, cover: coverUrl ? menuArtwork(coverUrl, coverVariants) : null })) };
  return { playlistId: r.playlist?.id ?? null, workout,
    canPlayAgain: state.mode === "menu" && Boolean(r.playlist?.id && r.map),
    canHome: state.mode === "menu", busy: Boolean(vertical.busy), disabled: false,
    title: r.total > 1 ? r.playlist.name : r.map.songName, end: r.end,
    score: r.total > 1 ? r.songs.reduce((t, song) => t + (song.score ?? 0), 0) : r.score,
    hits: r.songs.reduce((t, song) => t + (song.hits ?? 0), 0),
    misses: r.songs.reduce((t, song) => t + (song.misses ?? 0), 0), total: r.total,
    completedCount: r.songs.filter(song => song.end === "completed").length, friendLine: vertical.resultsFriendLine };
}
async function showResults() {
  const r = state.lastResult, ownerMenu = menu, ownerHost = round5Host;
  if (!r || state.mode !== "menu") return;
  vertical.resultsFriendLine = null;
  // Mount synchronously, BEFORE the optional network lookup can yield. Stock
  // signs stay suppressed by this same shared host; the world is not replaced.
  // Resolve song covers after beginRoute so Results retains the workout textures.
  showRound5("results");
  if (r.total <= 1 || r.playlist?.source !== "aerobeat-api") return;
  const total = r.songs.reduce((t, song) => t + (song.score ?? 0), 0);
  const friendLine = await (friendsCtl ??= createFriendsController({ api: auth.api })).resultsLine(r.playlist.id, total).catch(() => null);
  if (state.mode !== "menu" || state.lastResult !== r || menu !== ownerMenu || round5Host !== ownerHost ||
      !ownerHost.active || ownerHost.route !== "results") return;
  vertical.resultsFriendLine = friendLine;
  ownerHost.update(resultsView());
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
  // Every world start (picker, home or playlist theme) restyles the kit for that world before any route renders.
  syncKitTheme();
  await m.setPlace("settings", settingsPlace());
  await m.setPlace("library", compactLibraryPlace());
  for (const [id, spec] of premiumPlaces()) await m.setPlace(id, spec);
  bindRound5(m);
  m.app.on("update", () => { if (menu === m && !m.destroyed) { showAccountTrouble(); applyPendingAthlete(); } });
}

// Function declarations (hoisted): installPlaces runs during the first switcher.show(), before
// later top-level consts are initialised.
/** Tier label for Settings. @param {string | null} tier */
// A signed-in athlete whose tier is not applied yet gets no label, never "Guest".
function tierLabel(tier) { return tier === null && (auth.unknown || auth.athlete) ? "" : tier === "admin" ? "Admin" : tier === "paid" ? "Pro" : tier === "free" ? "Free" : "Guest"; }
/** @param {string | null} tier */
function isPremium(tier) { return tier === "paid" || tier === "admin"; }
/** bfbg.37: Derrick approved live checkout/portal from Latest (9:49 AM ET Dec 28). Set false to turn billing actions off. */
const BILLING_LIVE = true;
/** Account > Billing & Pro rows for the athlete's actual tier. @param {string | null} tier */
function billingRows(tier, status = null) {
  const pro = isPremium(tier), admin = tier === "admin";
  const manage = { id: "manage-billing", category: "billing", label: "Manage billing", sub: "Payment method, receipts or cancel Pro", value: "›" };
  // Admin access is not a subscription: an admin can subscribe, and manage a live one. Unknown facts (none
  // recorded, or the read failed) show both, so a subscribed admin is never offered only a second checkout.
  const known = typeof status?.status === "string", live = known && !["canceled", "incomplete_expired"].includes(String(status?.status));
  const subscribe = { id: "upgrade", category: "billing", label: admin ? "Subscribe to Pro" : "Upgrade to Pro", sub: "$5 a month · cancel any time", value: "›" };
  return [{ id: "plan", category: "billing", label: "Plan", sub: pro ? billingLine(status) ?? "Pro features unlocked" : "Free · Use earned themes and see trends with Pro", value: admin ? "Admin" : pro ? "Pro" : "Free", disabled: admin },
    ...(admin ? (!known ? [manage, subscribe] : live ? [manage] : [subscribe]) : [pro ? manage : subscribe])];
}
/** bfbg.37: the real Stripe renewal or end date, or null when unknown (no invented dates).
 * @param {{status?: string | null, currentPeriodEnd?: string | null, cancelAtPeriodEnd?: boolean | null} | null} status */
function billingLine(status) {
  const end = status?.currentPeriodEnd ? new Date(status.currentPeriodEnd) : null;
  if (!end || !Number.isFinite(end.getTime()) || !["active", "trialing", "past_due"].includes(String(status?.status))) return null;
  const day = end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  if (status?.cancelAtPeriodEnd) return `Pro ends ${day}`;
  return status?.status === "past_due" ? `Payment due · renews ${day}` : status?.status === "trialing" ? `Free trial · renews ${day}` : `Renews ${day}`;
}
/** Reads the athlete's own subscription facts; null before the server supports it or on any error. */
async function readBillingStatus() {
  try {
    const { status, body } = await auth.api.request("/v1/billing/status");
    return status === 200 && body && typeof body === "object" ? body : null;
  } catch { return null; }
}
/** The Premium tip for a locked part: its message, Not now, and Upgrade to Pro (checkout; a guest signs in first).
 * @param {any} kit @param {string} message */
function showPremiumTip(kit, message) {
  if (!round5Host?.active || round5Host.kit !== kit || state.mode !== "menu" || premiumTip?.isOpen()) return;
  const centre = kit.layout?.homeCentre;
  premiumTip = modalPopup({ kit, menu }, { name: "premium-tip", ...(centre ? { x: centre.x, y: centre.y } : {}), w: Math.min(560, centre?.w ?? 560), frontFacing: Boolean(menu.xr.active), columns: 2,
    message: `${message}. Use earned themes and see trends with Pro for $5 a month.`,
    rows: [{ key: "later", label: "Not now" }, { key: "upgrade", label: "Upgrade", primary: true }],
    onSelect: key => {
      if (key !== "upgrade") return;
      if (!auth.athlete?.athleteId) { say("Sign in to upgrade to Pro."); void showAccountPlace(); return; }
      void openBilling("upgrade");
    }, onClose: () => { premiumTip = null; } });
}
let billingBusy = false;
/** The page's query while it is away at Stripe (t21x). */
const BILLING_QUERY_KEY = "aerobeat.billing.query.v1";
/** Opens Stripe through the existing API only when live; otherwise says so honestly. @param {"manage-billing" | "upgrade"} action */
async function openBilling(action) {
  if (!BILLING_LIVE) { say(action === "upgrade" ? "Upgrading to Pro from here is coming soon." : "Managing billing from here is coming soon."); return; }
  // One request at a time: a second checkout could create a second Stripe customer (review bfbg.37).
  if (billingBusy) return;
  const id = auth.athlete?.athleteId;
  billingBusy = true;
  say("Opening billing…");
  try {
    const { status, body } = await auth.api.request(action === "upgrade" ? "/v1/billing/checkout" : "/v1/billing/portal", { method: "POST", body: { returnPath: location.pathname } });
    if (auth.athlete?.athleteId !== id) return;
    const url = typeof body?.url === "string" && /^https:\/\/(?:[a-z0-9-]+\.)*stripe\.com\//.test(body.url) ? body.url : null;
    // Only ever leave for a real Stripe page; Pro granted outside Stripe has nothing to manage there.
    // t21x: Stripe returns to the plain path; keep this page's query (dev or review flags) for the return.
    if (status === 200 && url) { try { sessionStorage.setItem(BILLING_QUERY_KEY, location.search); } catch { /* Return without it. */ } location.assign(url); return; }
    say(status === 404 && action === "manage-billing" ? "No paid subscription to manage." : "Couldn't open billing. Please try again.");
  } catch { if (auth.athlete?.athleteId === id) say("Couldn't open billing. Please try again."); }
  finally { billingBusy = false; }
}

/** Stripe sends the athlete back with ?billing=success|cancelled|portal (bfbg.1/.2). Read once, then drop it from the URL,
 * restoring the query the page had when it left for Stripe (t21x). */
const billingReturn = (() => {
  const params = new URLSearchParams(location.search), value = params.get("billing");
  // Back from Stripe without a result (the browser's Back): drop the kept query, so a later return cannot restore it.
  if (!value) { try { sessionStorage.removeItem(BILLING_QUERY_KEY); } catch { /* Nothing kept. */ } return null; }
  params.delete("billing");
  let left = null;
  try { left = sessionStorage.getItem(BILLING_QUERY_KEY); sessionStorage.removeItem(BILLING_QUERY_KEY); } catch { /* Nothing kept. */ }
  for (const [k, v] of new URLSearchParams(left ?? "")) if (k !== "billing" && !params.has(k)) params.append(k, v);
  try { history.replaceState(history.state, "", location.pathname + (String(params) ? `?${params}` : "") + location.hash); } catch { /* Keep the page. */ }
  return ["success", "cancelled", "portal"].includes(value) ? value : null;
})();
/** After checkout the webhook may land a moment later: success re-reads /v1/me until Pro shows; portal reads it once. */
async function finishBillingReturn() {
  if (!billingReturn) return;
  await authReady;
  const shown = async () => { for (let i = 0; i < 60 && !(round5Host?.active && state.mode === "menu" && round5Host.kit?.layout); i++) await new Promise(r => setTimeout(r, 500)); };
  if (billingReturn === "cancelled") { await shown(); say("Checkout cancelled. No charge."); return; }
  const id = auth.athlete?.athleteId;
  if (!id) return;
  const refresh = async () => { try { await auth.api.refresh(); } catch { /* The next read or onChange catches up. */ } };
  if (billingReturn === "portal") await refresh();
  else for (let i = 0; i < 6 && auth.athlete?.athleteId === id && !isPremium(auth.tier); i++) { if (i) await new Promise(r => setTimeout(r, 2500)); await refresh(); }
  await shown();
  if (auth.athlete?.athleteId !== id) return;
  if (billingReturn === "portal") { if (vertical.route === "account") void showAccountPlace(); return; }
  say(isPremium(auth.tier) ? "Welcome to Pro!" : "Paid. Pro unlocks shortly.");
}
void finishBillingReturn();

/** Settings: one Themes entry (the four worlds are listed on the shared Themes route; a place holds at most four items), then Sign in or Sign out. */
function settingsPlace() {
  const spec = settingsPlaceSpec({ catalog: themeCatalog, tier: state.athleteTier, currentId: registry.current().id });
  const signedIn = auth.signedIn && state.athleteTier !== null;
  return {
    ...spec,
    lines: [...spec.lines, signedIn ? `Signed in · ${tierLabel(state.athleteTier)}` : "Not signed in"],
    items: [{ title: "Themes", sub: spec.lines[1], action: "themes" }, ...(signedIn ? [{ title: "Account", sub: tierLabel(state.athleteTier), action: "account" }, { title: "Privacy", sub: "Friends, play data", action: "privacy" }] : [{ title: "Sign in", sub: "Account", action: "sign-in" }])]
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
    ], more: true
  };
}

/**
 * Library: downloaded songs and available archive/For You playlists, without paid music locks.
 * Private My Music and personalized lists retain their genuine account boundaries.
 */
function libraryPlace() {
  const songs = Array.isArray(game.libraryView?.songs) ? game.libraryView.songs : [];
  /** @type {Record<string, unknown>[]} */
  const extras = [myMusic.libraryItem()];
  for (const [place, title, count] of /** @type {[string, string, number][]} */ ([["archive", "Archive", state.premium.archive.length], ["for-you", "For You", state.premium.forYou.length]])) {
    if (count > 0) extras.push({ title, sub: `${count} playlist${count === 1 ? "" : "s"}`, action: "premium", place, locked: false });
  }
  if (state.inbox) extras.push(inboxItem(state.inbox));
  // A song removed after a copyright notice (My Music: `removed`) is a removed row, not playable.
  const songItems = songs.map((/** @type {Record<string, any>} */ s) => isRemovedSong(s) ? removedSongItem(s) : ({ title: s.songName, sub: s.difficulties?.[0]?.label ?? null, collectionId: s.collectionId, packageId: s.activePackageId ?? s.difficulties?.[0]?.packageId }));
  if (!songs.length) return { title: "Library", lines: ["No downloaded songs yet", "Play a playlist first"], items: [{ title: "Empty", sub: "Nothing downloaded" }, ...extras], more: true };
  return { title: "Library", lines: [`${songs.length} downloaded`, "Hold a song to play"], more: true, items: [...songItems, ...extras] };
}

/** The library places (archive, For You): one item per playlist; selecting one plays it (a removed one opens its card). @returns {[string, Record<string, unknown>][]} */
function premiumPlaces() {
  const item = (/** @type {CatalogPlaylist & {removed?: unknown}} */ p, /** @type {string} */ sub) => (p.removed ? removedPlaylistItem(p) : { title: p.name, sub, playlist: p });
  const archive = state.premium.archive.slice(0, 4), forYou = state.premium.forYou.slice(0, 4);
  return [
    ["archive", { title: "Archive", lines: ["Past playlists", `${state.premium.archive.length} playlists`], items: archive.length ? archive.map((p) => item(p, `${p.maps.length} songs`)) : [{ title: "Empty", sub: "No playlists yet" }], more: true }],
    ["for-you", { title: "For You", lines: ["Picked for you", "Hold one to play"], items: forYou.length ? forYou.map((x) => item(x.playlist, x.title)) : [{ title: "Empty", sub: "Nothing yet" }], more: true }]
  ];
}

/** Only the compact menu has a four-slot limit, not the scrolling Library. */
function compactLibraryPlace() {
  const place = libraryPlace();
  return { ...place, items: place.items.slice(0, 4) };
}

let libraryTimer = 0;
function refreshLibraryPlace() {
  clearTimeout(libraryTimer);
  libraryTimer = setTimeout(() => {
    if (!menu || menu.destroyed) return;
    void menu.setPlace("library", compactLibraryPlace());
    if (round5Host?.active && vertical.route === "library") refreshRound5();
  }, 200);
}

/**
 * Playlist start: every tier uses the defined playlist theme automatically. Only paid/admin
 * may override it; guests/free without a defined theme keep the current world. A different
 * theme switches before the song, fading through black in the same native VR session.
 * A paid athlete's "Play in this playlist's theme"
 * toggle (the pill on the preview, remembered per playlist) turns the playlist's theme off.
 * @param {CatalogPlaylist & {themeId?: string | null}} playlist @param {boolean} xr @param {boolean} [useTheme]
 */
async function applyPlaylistTheme(playlist, xr, useTheme) {
  const picker = isThemePickerTier(state.athleteTier);
  const resolved = resolveTheme({ context: "playlist", playlistThemeId: playlist.themeId ?? null,
    athleteTier: state.athleteTier, athleteThemeId: readAthleteThemeId(pickerStorage()),
    playInPlaylistTheme: useTheme ?? (picker ? readPlaylistThemeToggle(pickerStorage(), playlist.id) : true),
    catalog: themeCatalog, defaultThemeId: picker ? DEFAULT_THEME_ID : registry.current().id });
  // A saved workout keeps the current world: a theme that cannot download would leave no menu.
  if (playlist.offline) { state.theme = { ...resolved, themeId: registry.current().id }; return; }
  state.theme = resolved;
  if (resolved.themeId === registry.current().id || !registry.get(resolved.themeId)) return;
  await switcher.show(resolved.themeId);
}

/** @param {string | null} athleteThemeId */
function resolveHomeTheme(athleteThemeId) {
  // Known awards without this theme: wear the default, keep the saved choice.
  const earned = themeEquippable(athleteThemeId, currentThemeAwards());
  return resolveTheme({ context: "home", athleteTier: state.athleteTier, athleteThemeId: earned ? athleteThemeId : null, catalog: themeCatalog, defaultThemeId: DEFAULT_THEME_ID });
}

/** Home and menus: a paid athlete's personal theme, else the default; never replace an active run. */
async function applyHomeTheme() {
  const resolved = resolveHomeTheme(readAthleteThemeId(pickerStorage()));
  state.homeTheme = resolved;
  if (state.mode !== "menu" || starting || resolved.themeId === registry.current().id || !registry.get(resolved.themeId)) return;
  await switcher.show(resolved.themeId);
}

/**
 * The athlete changed (sign-in finished, token override, sign-out): tier, Settings, the paid
 * playlists, and the home theme (a paid athlete's personal theme; back to the default on sign-out).
 */
async function applyAthlete() {
  // A background refresh started during input setup must not redirect the finished session.
  const accountSetup = calibrationUi.complete || vertical.input === "mouse";
  vertical.songAudioPreview?.stop();
  clearPreviewPreparation();
  vertical.previewAuthGeneration = (vertical.previewAuthGeneration ?? 0) + 1;
  state.athleteTier = auth.tier;
  // Drop another account's weight from the game before any awaited work (savedWeight checks the owner).
  syncGameWeight();
  if (auth.athlete?.athleteId) try { pickerStorage()?.setItem(LAST_ACCOUNT_KEY, auth.athlete.athleteId); } catch { /* Storage unavailable. */ }
  void checkOffline();
  completion.reset(musicIdentity());
  if (historyRoutes.includes(vertical.route) && !auth.athlete?.ageRequired) completion.ensure(musicIdentity());
  syncBookmarks();
  if (vertical.lastWorkout && vertical.lastWorkout.owner !== musicIdentity()) {
    vertical.lastWorkout = null;
    vertical.searchController?.dispose(); vertical.searchController = null;
    vertical.searchPosition = null;
  }
  accountChoices();
  if (myMusic.owner !== musicIdentity()) {
    myMusic.dispose();
    myMusic = newMusicLibrary();
    if (vertical.playlist?.source === 'my-music') {
      vertical.playlist = null;
      if (['preview', 'options'].includes(vertical.route)) vertical.route = 'home';
    }
  }
  if (!paidWorkoutAccess()) { previewChoices(); previewModifiers(); }
  vertical.progress = undefined; vertical.progressMine = null;
  syncDifficulty();
  // Saved Preview choices restore once the tier is known (paid choices for paid only).
  restorePreviewChoices();
  syncKitTheme();
  vertical.publicMusic = [];
  if (round5Host?.active && ["setup", "home", "weekly-goal", "preview", "station", "options", "settings", "account", "icon", "avatar", "themes", "create", "search", "achievements"].includes(vertical.route)) {
    if (vertical.route === "account") void showAccountPlace();
    else showRound5(vertical.route);
  }
  // Account permission alone is not a request to display diagnostics.
  game.setDevMode(auth.athlete?.devMode === true && new URLSearchParams(location.search).get("dev") === "1");
  await applyCaptureAccount();
  // Archive, For You and the inbox fill in behind Home; account setup below does not wait for them.
  // Another account never sees the last one's picks or messages while its own are queued.
  if (vertical.listsOwner !== musicIdentity()) { vertical.listsOwner = musicIdentity(); state.premium = { archive: [], forYou: [] }; state.inbox = null; }
  const generation = vertical.previewAuthGeneration;
  const setLists = async () => {
    await menu.setPlace("library", compactLibraryPlace());
    for (const [id, spec] of premiumPlaces()) await menu.setPlace(id, spec);
  };
  void Promise.all([
    fetchPremiumPlaylists((path) => backgroundRead(path), { signedIn: auth.signedIn }),
    state.athleteTier !== null ? inbox.load() : null
  ]).then(async ([premium, messages]) => {
    if (generation !== vertical.previewAuthGeneration) return;
    state.premium = premium; state.inbox = messages;
    if (!menu || menu.destroyed) return;
    await setLists();
    if (["library", "archive", "for-you"].includes(vertical.route)) refreshRound5();
  });
  if (menu && !menu.destroyed) {
    await menu.setPlace("settings", settingsPlace());
    await setLists();
    if (state.athleteTier !== null) await menu.setPlace("privacy", privacyPlace());
  }
  void myMusic.refresh(path => backgroundRead(path, undefined, { screens: ["library", "create"] }));
  await applyHomeTheme();
  void refreshThemeAwards();
  await refreshOwnBirthday().catch(() => {});
  friendsCtl ??= createFriendsController({ api: auth.api });
  void friendsCtl.refresh((name, send) => backgroundRead(`friends/${name}`, send,
    { priority: 11, screens: ["friends", "privacy", "settings-friends"] })).then(() => { overlays?.reset(); syncFriendsOverlays(); refreshRound5(); });
  if (sms.open && auth.athlete?.athleteId !== smsOwner) { closeSms(); void showAccountPlace(); }
  // hk2a: a handle screen opened for another athlete has inert buttons. Leave it for Home, as a sign-out does;
  // the setup check below opens this athlete's own handle screen when they still need one.
  if (auth.athlete && setup.handleOpen && setup.handleOwner !== auth.athlete.athleteId) { setup.handleOpen = false; setup.editing = false; kitHost?.close(); showRound5("home"); }
  // 3vo9: the same for a Birthday or Rights screen opened for another athlete (an under-13 notice stays until dismissed).
  if (auth.athlete && !setup.under13Notice && ((setup.ageOpen && setup.ageOwner !== auth.athlete.athleteId) || (setup.rightsOpen && setup.rightsOwner !== auth.athlete.athleteId))) { setup.ageOpen = false; setup.rightsOpen = false; setup.editing = false; resetBirthdayDraft(); kitHost?.close(); showRound5("home"); }
  if (!auth.athlete && !setup.under13Notice && (setup.ageOpen || setup.handleOpen || setup.rightsOpen)) { setup.ageOpen = false; setup.handleOpen = false; setup.rightsOpen = false; setup.editing = false; resetBirthdayDraft(); kitHost?.close(); showRound5("home"); }
  if (accountSetup && auth.athlete && menu && !menu.destroyed && !setup.ageSaving && (calibrationUi.complete || vertical.input === "mouse")) {
    if (note.textContent === "Opening sign-in…") say("");
    if (auth.athlete.ageRequired) await showAgePlace();
    else {
      const profile = await auth.api.friends.me();
      if (!profile?.handle) await showHandlePlace();
    }
  }
  return state.athleteTier;
}

// ---------------------------------------------------------------------------
// Friends tab (glass kit over the hidden menu; friends-screens.js, controller friends.js)
// ---------------------------------------------------------------------------

/** @type {ReturnType<typeof createFriendsController> | undefined} */ var friendsCtl;   // var: applyAthlete (hoisted) may run first
friendsCtl ??= createFriendsController({ api: auth.api });
/** Birthday greeting and Your progress block (signed in only). */
function syncFriendsOverlays() {
  if (!menu || menu.destroyed) return;
  if (!auth.athlete || auth.athlete.ageRequired) { if (overlays) { overlays.reset(); void overlays.sync(); } }
  kitHost ??= createKitHost({ menu, pc });
  overlays ??= createFriendsOverlays({ kit: kitHost.ensureKit(), ctl: (friendsCtl ??= createFriendsController({ api: auth.api })), menu, content: () => content, isMenu: () => state.mode === "menu" && !round5Host?.active && !kitHost?.open && Boolean(auth.athlete && !auth.athlete.ageRequired), birthdayGreeting: () => isLocalBirthday(state.birthday) ? "Happy Birthday!" : "" });
  void overlays.sync();
}

// ---------------------------------------------------------------------------
// Account setup: birthday → handle. Music rights apply only at Add Song.
// ---------------------------------------------------------------------------

const setup = { month: 1, day: /** @type {number | null} */ (null), year: new Date().getUTCFullYear() - 25, confirming: false, under13Notice: false, ageOpen: false, handleOpen: false, editing: false, ageSaving: false, ageError: "", rightsOpen: false };

function clearAccountDetails() {
  if (sms.open) closeSms();
  if (weightEdit.open) closeWeight();
  if (vertical.account?.downloadAgain) vertical.account = null;
}
async function showAccountPlace() {
  if (vertical.accountBusy) return;
  if (auth.unknown) { say(ACCOUNT_TROUBLE_TEXT); void auth.retry(); return; }
  clearAccountDetails();
  vertical.deletionAthleteId = null;
  const athlete = auth.athlete;
  // Show the two-panel frame straight away (bfbg.34) and return to the athlete's last category.
  const knownAdult = Boolean(athlete && vertical.accountAdult?.athleteId === athlete.athleteId && vertical.accountAdult.adult);
  showRound5("account", { signedIn: Boolean(athlete), saving: Boolean(athlete), ...(athlete ? accountFrame(athlete, knownAdult) : {}) });
  if (!athlete) return;
  // bfbg.36 Your progress: start the reads now, in parallel; the page shows first and fills in after.
  // The loaded athlete's own /v1/me tier: never pending here, unlike state.athleteTier during sign-in.
  const paid = isPremium(athlete.tier ?? state.athleteTier);
  const progressFor = reads => accountProgressView({ server: weekView().progress, localCalories: calorieTotal(pickerStorage(), dataAccountId()), paid, reads });
  // The last reads for this athlete paint at once on a return visit (same tile count, no rebuild), then refresh.
  const lastReads = vertical.progressReads?.athleteId === athlete.athleteId ? vertical.progressReads.reads : undefined;
  const progressReads = Promise.all([readAccountProgress((path) => auth.api.request(path), { paid }), refreshHomeWeek()]);
  const [profile, billing] = await Promise.all([auth.api.friends.me().catch(() => null), paid ? readBillingStatus() : null]);
  if (auth.athlete !== athlete || vertical.route !== "account" || !round5Host?.active) return;
  const adult = profile?.ageBand === "adult";
  vertical.accountAdult = { athleteId: athlete.athleteId, adult };
  void progressReads.then(([reads]) => {
    // Keyed by athleteId: /v1/me refreshes replace the athlete object.
    if (auth.athlete?.athleteId !== athlete.athleteId) return;
    vertical.progressReads = { athleteId: athlete.athleteId, reads };
    if (vertical.route !== "account" || !round5Host?.active || !vertical.account?.signedIn) return;
    vertical.account = { ...vertical.account, progress: progressFor(reads) };
    if (!vertical.account.sms && !vertical.account.dataView) round5Host.update(vertical.account);
  }).catch(() => { /* Each read already falls back to unknown. */ });
  vertical.account = { signedIn: true, handle: profile?.handle || athlete.friends?.handle || 'Your account',
    tierLabel: tierLabel(state.athleteTier), friendCode: profile?.code,
    progress: progressFor(lastReads),
    ...accountFrame(athlete, adult),
    // bfbg.47: icon and avatar sit in Profile beside the name and handle (moved from Settings for signed-in athletes).
    rows: [
      // ftdy: change the username (handle); the server allows one change every 30 days.
      ...(profile?.handle ? [{ id: "handle", category: "profile", label: "Username", sub: "The name friends and leaderboards see", value: handleRowValue(profile.handleChangeableAt) }] : []),
      { id: "profile-icon", category: "profile", label: "Icon", sub: "Your picture beside your name", value: "Change ›" },
      { id: "profile-avatar", category: "profile", label: "Avatar", sub: "How you look in the lobby", value: "Change ›" },
      // bfbg.50: every finished workout, with removal.
      { id: "workout-history", category: "profile", label: "Workout history", sub: "Your past workouts and their results", value: "›" },
      { id: "birthday", category: "personal", label: "Birthday", sub: "Age band and optional month/day", value: "Edit ›" },
      { id: "weight", category: "personal", label: "Weight", sub: "Private. Improves calorie estimates.", value: weightRowValue(savedWeight()) },
      { id: "invite", category: "friends", label: "Invite friends", sub: `Friend code ${profile?.code ?? "—"} · their first month of Pro is free`, value: "Share ›" },
      { id: "friend-list", category: "friends", label: "My friends", sub: "Requests, remove or block", value: "›" },
      ...billingRows(state.athleteTier, billing),
      ...(adult ? [{ id: "sms", category: "notifications", label: "SMS text alerts", sub: "Optional friend alerts", value: "›" }] : []),
      ...(dataAccountId() ? [{ id: "download-data", category: "account", label: "Download my data", sub: "JSON and private file links" },
        { id: "delete-account", category: "account", label: "Delete my account", sub: "Account and saved data" }] : []),
      { id: "sign-out", category: "account", label: "Sign out", sub: "Play as a guest" }] };
  round5Host.update(vertical.account);
}
// The website now serves /f/<token>. Disable to share friend codes without creating links.
const INVITE_LINKS_LIVE = true;
// Invite friends (bfbg.32): phones share the link, desktop and VR copy or show it. The link is kept
// for this page session (it is valid for days), so a repeat tap shares at once.
let inviteBusy = false;
/** @type {{athleteId: string, url: string, expiresAt: number} | null} */
let inviteLink = null;
async function inviteFriends() {
  if (inviteBusy) return;
  const athlete = auth.athlete;
  if (!athlete) { say("Sign in to invite friends."); return; }
  if (!INVITE_LINKS_LIVE) {
    const code = vertical.account?.friendCode ?? (await auth.api.friends.me().catch(() => null))?.code;
    if (auth.athlete !== athlete) return;
    say(inviteCodeMessage(code), 15000);
    return;
  }
  // Phones and tablets (ar-device.js handheld check) get the share sheet; desktop and VR copy.
  const isPhone = arDevice.kind() === "handheld" && !menu?.xr?.active;
  if (inviteLink?.athleteId === athlete.athleteId && inviteLink.expiresAt - Date.now() > 3_600_000) { await shareInvite({ url: inviteLink.url, isPhone, say }); return; }
  inviteBusy = true;
  say("Creating invite link…", 0);
  try {
    const { status, body } = await auth.api.request("/v1/friends/invites", { method: "POST", body: {} });
    if (auth.athlete !== athlete) { say(""); return; }
    if (status !== 201 || typeof body?.url !== "string") throw new Error(`HTTP ${status}`);
    inviteLink = { athleteId: athlete.athleteId, url: body.url, expiresAt: Date.parse(body.expiresAt) || 0 };
    // Share and copy need a recent tap; a slow request can outlast it (iOS Safari). Ask for one more tap.
    const activation = /** @type {any} */ (globalThis.navigator)?.userActivation;
    if (activation && !activation.isActive && (isPhone ? typeof navigator.share === "function" : Boolean(navigator.clipboard))) { say("Invite link ready — choose Invite friends again to share it."); return; }
    say("");
    await shareInvite({ url: body.url, isPhone, say });
  } catch (error) {
    if (auth.athlete === athlete) say(`Could not create an invite link: ${message(error)}`);
  } finally { inviteBusy = false; }
}
/** bfbg.34: Account categories and the athlete's last chosen one. @param {object} athlete @param {boolean} adult */
function accountFrame(athlete, adult) {
  // Keyed by athleteId: /v1/me refreshes replace the athlete object (review bfbg.34).
  return { category: athlete?.athleteId && vertical.accountCategory?.athleteId === athlete.athleteId ? vertical.accountCategory.id : null,
    categories: [{ id: "profile", label: "Profile" }, { id: "personal", label: "Personal details" },
      { id: "friends", label: "Friends & invites" }, { id: "billing", label: "Billing & Pro" }, ...(adult ? [{ id: "notifications", label: "Notifications" }] : []),
      { id: "account", label: "Account & data" }] };
}
function dataAccountId() {
  const athlete = auth.athlete;
  return athlete?.athleteId && athlete.athleteId !== "admin-token" && athlete.ageRequired === false && ["teen", "adult"].includes(athlete.friends?.ageBand) ? athlete.athleteId : null;
}
// The icon picker with the athlete's earned medals (Account > Profile for signed-in athletes, bfbg.47).
// It captures its categories on mount. Never carry awards across accounts.
async function openIconPicker() {
  const owner = auth.athlete?.athleteId;
  if (!owner) return showRound5("icon");
  const from = round5Host?.screen;
  let achievements = [];
  try {
    const { status, body } = await auth.api.request('/v1/me/achievements');
    if (status === 200 && Array.isArray(body?.achievements)) achievements = body.achievements;
  } catch { /* Keep medals locked; the other categories still work. */ }
  if (round5Host?.screen === from && auth.athlete?.athleteId === owner) showRound5("icon", { achievements });
}
function updateAccountDataView(patch) {
  vertical.account = { ...vertical.account, ...patch };
  const view = vertical.account;
  if (view.dataView) {
    const deleting = view.dataView === "delete-confirm", id = dataAccountId();
    const busy = vertical.accountBusy || view.saving === true;
    view.dataRights = {
      view: view.dataView, title: deleting ? "Delete my account" : "Download my data",
      explanation: [{ id: "account-data-explanation", text: deleting
        ? "Delete your account and its saved data? This cannot be undone."
        : view.dataDownloaded ? "Your browser may already have saved the JSON file in Downloads. Private file links expire in one hour."
          : "Download your account information as JSON with private file links." }],
      status: view.dataError ? { id: "account-data-error", text: view.dataError, tone: "error" } : null,
      downloadAgain: !deleting && view.dataDownloaded ? { id: "download-again", label: "Download again", available: Boolean(id), disabled: busy } : null,
      review: null,
      confirm: deleting ? { id: "delete-confirm", label: "Delete my account",
        available: Boolean(id && vertical.deletionAthleteId === id), disabled: busy } : null,
      done: { id: deleting ? "delete-cancel" : view.dataError && id ? "download-data" : "data-done",
        label: deleting ? "Keep my account" : view.dataError && id ? "Try again" : "Done",
        available: true, disabled: busy },
    };
  }
  if (vertical.route === "account" && round5Host?.active) round5Host.update(vertical.account);
}
function saveAccountJson(data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url; link.download = "aerobeat-account-data.json";
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
async function downloadAccountData() {
  const id = dataAccountId();
  if (!id || vertical.accountBusy) return;
  vertical.accountBusy = true;
  updateAccountDataView({ saving: true, error: "", dataError: null, dataView: "download", dataDownloaded: false });
  try {
    const { status, body } = await auth.api.request("/v1/me/data");
    if (dataAccountId() !== id) return;
    if (status !== 200 || body?.schemaVersion !== 1 || body?.account?.athleteId !== id) throw new Error("Could not export account data");
    saveAccountJson(body);
    updateAccountDataView({ dataDownloaded: true, downloadAgain: () => {
      if (dataAccountId() === id && !vertical.accountBusy) saveAccountJson(body);
    } });
  } catch (error) {
    if (dataAccountId() === id) {
      const text = `Could not download your data (${message(error)}).`;
      updateAccountDataView({ error: text, dataError: text });
    }
  }
  finally { vertical.accountBusy = false; if (dataAccountId() === id) updateAccountDataView({ saving: false }); }
}
function confirmAccountDeletion() {
  const id = dataAccountId();
  if (!id || vertical.accountBusy) return;
  vertical.deletionAthleteId = id;
  updateAccountDataView({ saving: false, dataView: "delete-confirm", dataError: null,
    error: "Delete your account and its saved data? This cannot be undone.", rows: [
    { id: "delete-confirm", label: "Delete my account", sub: "Confirm permanent removal" },
    { id: "delete-cancel", label: "Keep my account", sub: "Cancel without deleting" },
  ] });
}
function showAccountDeletionNotice() {
  try {
    const notice = globalThis.sessionStorage?.getItem(ACCOUNT_DELETION_NOTICE_KEY);
    globalThis.sessionStorage?.removeItem(ACCOUNT_DELETION_NOTICE_KEY);
    if (notice === "pending") say("You are signed out. Account deletion was accepted; final identity closure is still pending.", 15000);
    else if (notice === "deleted") say("Your account was deleted. You are now playing as a guest.", 10000);
  } catch { /* transient browser storage unavailable */ }
}
async function deleteAccountData() {
  const id = dataAccountId();
  if (!id || vertical.accountBusy || vertical.deletionAthleteId !== id || vertical.route !== "account") return;
  vertical.accountBusy = true; updateAccountDataView({ saving: true, error: "", dataError: null });
  try {
    const { status, body } = await auth.api.request("/v1/me", { method: "DELETE" });
    if (dataAccountId() !== id) return;
    const pending = status === 202 && body?.deleted === false && body?.deletionPending === true;
    if (!(status === 200 && body?.deleted === true) && !pending) throw new Error("Account deletion was not accepted");
    // Both accepted results invalidate account use. 202 is not final identity closure.
    try { globalThis.sessionStorage?.setItem(ACCOUNT_DELETION_NOTICE_KEY, pending ? "pending" : "deleted"); } catch { /* best effort notice across hosted logout */ }
    clearCalories(pickerStorage(), id);
    if (vertical.profile?.owner === id) vertical.profile = null;
    try { pickerStorage()?.removeItem(iconKey(id)); } catch { /* Storage unavailable. */ }
    try { pickerStorage()?.removeItem(recentKey(id)); pickerStorage()?.removeItem(offlineKey(id)); } catch { /* Storage unavailable. */ }
    videos.clear(id);
    vertical.account = null; vertical.deletionAthleteId = null;
    say(pending ? "Account deletion accepted; final identity closure is pending. Signing out…" : "Account deleted. Signing out…", 15000);
    try {
      await auth.signOutAfterDeletion();
      window.location.reload();
    } catch {
      say("Account deletion was accepted. Browser sign-out could not finish; reload to continue as a guest.", 15000);
    }
  } catch (error) {
    // A failed DELETE leaves the current credential/account state intact for retry.
    if (dataAccountId() === id) {
      const text = `Could not delete your account (${message(error)}). You can retry.`;
      updateAccountDataView({ error: text, dataError: text });
    }
  } finally { vertical.accountBusy = false; if (dataAccountId() === id) updateAccountDataView({ saving: false }); }
}

/** SMS state is exposed for read-only E2E observations, never for code verification. */
const sms = { open: false, step: "consent", phone: "", code: "", checked: false, saving: false, error: "", consentText: "", tz: "", sent: false, available: false, maskedPhone: "" };
function browserTimeZone() {
  try { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (!tz) return ""; new Intl.DateTimeFormat("en", { timeZone: tz }); return tz; } catch { return ""; }
}
let smsOwner = null, smsSession = 0;
async function openSms() {
  if (!auth.athlete || auth.athlete.ageRequired || vertical.route !== "account") return;
  const session = ++smsSession;
  smsOwner = auth.athlete.athleteId;
  Object.assign(sms, { open: true, step: "consent", phone: "", code: "", checked: false, saving: true, error: "", consentText: "", tz: browserTimeZone(), sent: false, available: false, maskedPhone: "" });
  showSms();
  try {
    const prefs = await auth.api.notify.get();
    if (session !== smsSession || auth.athlete?.athleteId !== smsOwner) return;
    sms.consentText = typeof prefs.consentText === "string" ? prefs.consentText : "";
    sms.available = prefs.sms?.available === true;
    // The API omits available for an already subscribed adult.
    if (prefs.sms?.on === true && sms.consentText) { sms.step = "enabled"; sms.maskedPhone = prefs.sms.phone ?? ""; }
  } catch { if (session === smsSession) sms.error = "Could not load text alert settings. Cancel and try again."; }
  finally { finishSmsRequest(session); }
}
function finishSmsRequest(session) {
  if (session !== smsSession) return;
  sms.saving = false;
  showSms();
}
function showSms() {
  if (!sms.open || vertical.route !== "account" || !round5Host.active || auth.athlete?.athleteId !== smsOwner) return;
  const canSubmit = sms.step === "code" ? !sms.saving && /^\d{6}$/.test(sms.code) : canStartSms(sms);
  round5Host.update({ ...vertical.account, sms: { ...sms, canSubmit } });
}
function smsActions() {
  return {
    terms: () => { window.open("https://www.aerobeat-workouts.com/legal/terms/", "_blank", "noopener,noreferrer"); },
    privacy: () => { window.open("https://www.aerobeat-workouts.com/legal/privacy/", "_blank", "noopener,noreferrer"); },
    key: smsKey, toggle: () => { if (!sms.saving) { sms.checked = !sms.checked; showSms(); } },
    submit: () => { void submitSms(); }, change: () => { if (!sms.saving) { sms.step = "consent"; sms.code = ""; sms.checked = false; sms.error = ""; showSms(); } },
    cancel: () => { if (sms.open) void showAccountPlace(); }, stop: () => { void stopSms(); },
  };
}
function closeSms() {
  smsSession++; smsOwner = null;
  Object.assign(sms, { open: false, phone: "", code: "", checked: false, maskedPhone: "", saving: false, error: "" });
  if (vertical.account?.sms) vertical.account = null;
}
/** @param {string} key */
function smsKey(key) {
  if (!sms.open || !round5Host?.active || vertical.route !== "account" || sms.saving || sms.step === "enabled") return;
  const field = sms.step === "code" ? "code" : "phone";
  if (key === "Backspace") sms[field] = sms[field].slice(0, -1);
  else if (key === "Clear" || key === "Delete") sms[field] = "";
  else if (/^\d$/.test(key) && sms[field].length < (field === "code" ? 6 : 11)) sms[field] += key;
  else return;
  sms.error = ""; showSms();
}
window.addEventListener("keydown", (event) => {
  if (!sms.open || !round5Host?.active || vertical.route !== "account" || event.ctrlKey || event.metaKey || event.altKey) return;
  if (/^\d$/.test(event.key) || ["Backspace", "Delete"].includes(event.key)) { event.preventDefault(); smsKey(event.key); }
  else if (event.key === "Enter") { event.preventDefault(); void submitSms(); }
  else if (event.key === "Escape") { event.preventDefault(); void showAccountPlace(); }
});
async function submitSms() {
  if (!sms.open || sms.saving || sms.step === "enabled" || auth.athlete?.athleteId !== smsOwner) return;
  const session = smsSession;
  const code = sms.step === "code";
  if (code ? !/^\d{6}$/.test(sms.code) : !canStartSms(sms)) return;
  sms.saving = true; sms.error = ""; showSms();
  try {
    if (code) {
      const result = await auth.api.notify.smsConfirm(sms.code);
      if (session !== smsSession) return;
      if (result.on !== true) throw new Error("not confirmed");
      sms.step = "enabled"; sms.code = ""; sms.phone = "";
    } else {
      const result = await auth.api.notify.smsStart(sms.phone, sms.checked);
      if (session !== smsSession) return;
      sms.sent = result.sent === true; sms.step = "code"; sms.code = "";
    }
  } catch (error) {
    if (session === smsSession) sms.error = `Could not ${code ? "confirm" : "start"}: ${message(error)}`;
  } finally { finishSmsRequest(session); }
}
async function stopSms() {
  if (!sms.open || sms.saving || sms.step !== "enabled" || auth.athlete?.athleteId !== smsOwner) return;
  const session = smsSession;
  sms.saving = true; sms.error = ""; showSms();
  try { await auth.api.notify.smsStop(); if (session === smsSession) await openSms(); }
  catch { if (session === smsSession) sms.error = "Could not turn off texts. Please retry."; }
  finally { finishSmsRequest(session); }
}
/** Load only the authenticated athlete's own month/day and weight; never from Friends views. */
async function refreshOwnBirthday() {
  const id = auth.athlete?.athleteId;
  state.birthday = null;
  if (state.weight?.owner !== id) { state.weight = null; syncGameWeight(); }
  if (!id) return;
  const { body } = await auth.api.request("/v1/me");
  if (auth.athlete?.athleteId !== id) return;
  state.birthday = ownBirthday(body);
  const weight = ownWeight(body?.weight);
  state.weight = weight ? { owner: id, ...weight } : null;
  syncGameWeight();
}
/** The signed-in athlete's own saved weight, never another account's. */
function savedWeight() {
  const id = auth.athlete?.athleteId;
  return id && state.weight?.owner === id ? { kg: state.weight.kg, unit: state.weight.unit } : null;
}
/** Used only to scale the calorie estimate; never sent or logged itself. */
function savedWeightKg() { return savedWeight()?.kg; }
function syncGameWeight() { try { game.setAthleteWeight?.(savedWeightKg()); } catch { /* older game: 70 kg */ } }

// bfbg.31 Weight editor, opened from Account like Text alerts. Root owns the draft and saves.
const weightEdit = { open: false, owner: /** @type {string | null} */ (null), draft: "", unit: /** @type {"kg" | "lb"} */ ("kg"), typing: false, checked: false, saving: false, error: "" };
let weightSession = 0;
function weightView() {
  const value = parseWeightDraft(weightEdit.draft), saved = Boolean(savedWeight());
  const range = !weightEdit.typing && value !== null && !weightInRange(value, weightEdit.unit) ? "Enter a weight from 25 to 300 kg (56 to 661 lb)." : "";
  return { draft: weightEdit.draft, unit: weightEdit.unit, typing: weightEdit.typing, checked: weightEdit.checked, saving: weightEdit.saving,
    error: weightEdit.error || range, saved, consentText: WEIGHT_CONSENT_TEXT,
    canSave: !weightEdit.saving && !weightEdit.typing && value !== null && !range && (weightEdit.checked || saved) };
}
function weightCurrent(session = weightSession) {
  return weightEdit.open && session === weightSession && vertical.route === "account" && Boolean(round5Host?.active) && auth.athlete?.athleteId === weightEdit.owner;
}
function showWeight() {
  if (weightCurrent()) round5Host.update({ ...vertical.account, weightEdit: weightView() });
}
function closeWeight() {
  weightSession++;
  Object.assign(weightEdit, { open: false, owner: null, draft: "", typing: false, checked: false, saving: false, error: "" });
  if (vertical.account?.weightEdit) vertical.account = null;
}
async function editWeight() {
  const id = auth.athlete?.athleteId;
  if (!id || auth.athlete.ageRequired || vertical.route !== "account" || weightEdit.saving) return;
  try { await refreshOwnBirthday(); }
  catch { say("Could not load your weight. Please retry."); return; }
  if (auth.athlete?.athleteId !== id || vertical.route !== "account" || !vertical.account) return;
  const saved = savedWeight();
  weightSession++;
  Object.assign(weightEdit, { open: true, owner: id, draft: saved ? String(weightInUnit(saved)) : "", unit: saved?.unit ?? "kg",
    typing: false, checked: Boolean(saved), saving: false, error: "" });
  showWeight();
}
function weightActions() {
  return {
    change: (/** @type {string} */ text, typing = false) => { if (weightCurrent() && !weightEdit.saving) { weightEdit.draft = weightDraftText(text); weightEdit.typing = Boolean(typing); weightEdit.error = ""; showWeight(); } },
    unit: (/** @type {"kg" | "lb"} */ unit) => {
      if (!weightCurrent() || weightEdit.saving || weightEdit.unit === unit || !["kg", "lb"].includes(unit)) return;
      weightEdit.draft = convertWeightDraft(weightEdit.draft, unit); weightEdit.unit = unit; weightEdit.error = ""; showWeight();
    },
    toggle: () => { if (weightCurrent() && !weightEdit.saving) { weightEdit.checked = !weightEdit.checked; showWeight(); } },
    save: () => { void saveWeight(); }, clear: () => { void clearWeight(); },
    cancel: () => { if (weightEdit.open && !weightEdit.saving) void showAccountPlace(); },
  };
}
/** @param {"PUT" | "DELETE"} method */
async function writeWeight(method) {
  if (!weightCurrent() || weightEdit.saving) return;
  if (method === "PUT" && !weightView().canSave) return;
  if (method === "DELETE" && !savedWeight()) return;
  const session = weightSession, owner = weightEdit.owner;
  const value = parseWeightDraft(weightEdit.draft);
  weightEdit.saving = true; weightEdit.error = ""; showWeight();
  // Until the weight service is deployed, a 404 or network failure keeps the saved value
  // untouched, returns to Account and says so through the usual notice.
  const unavailable = async () => { weightEdit.saving = false; await showAccountPlace(); say(WEIGHT_UNAVAILABLE_TEXT); };
  try {
    const result = await auth.api.request("/v1/me/weight", method === "PUT"
      ? { method, body: { value, unit: weightEdit.unit, ...(weightEdit.checked ? { consent: true } : {}) } } : { method: "DELETE" });
    if (!weightCurrent(session)) return;
    if (weightServiceUnavailable(result)) { await unavailable(); return; }
    const { status, body } = result;
    const saved = ownWeight(body?.weight);
    // A deployed endpoint's malformed answer is a real error, not "coming soon": give it a status.
    if (status !== 200 || (method === "PUT" ? !saved : body?.weight !== null)) throw Object.assign(new Error(method === "PUT" ? "Missing saved weight" : "Weight was not cleared"), { status });
    state.weight = saved && owner ? { owner, ...saved } : null;
    syncGameWeight();
    await showAccountPlace();
  } catch (error) {
    if (weightCurrent(session) && weightServiceUnavailable(null, error)) { await unavailable(); return; }
    if (weightCurrent(session)) weightEdit.error = `Could not ${method === "PUT" ? "save" : "clear"} your weight (${message(error)}).`;
  } finally { if (weightCurrent(session)) { weightEdit.saving = false; showWeight(); } }
}
const saveWeight = () => writeWeight("PUT");
const clearWeight = () => writeWeight("DELETE");
function resetBirthdayDraft() {
  setup.month = 1; setup.day = null; setup.year = new Date().getUTCFullYear() - 25;
}
async function editBirthday() {
  const id = auth.athlete?.athleteId;
  try { await refreshOwnBirthday(); }
  catch { say("Could not load your birthday. Please retry."); return; }
  if (!id || auth.athlete?.athleteId !== id) return;
  setup.editing = true; setup.confirming = false; setup.under13Notice = false; setup.ageError = "";
  resetBirthdayDraft();
  if (state.birthday) { setup.month = state.birthday.month; setup.day = state.birthday.day; }
  await showAgePlace();
}
async function cancelSetup() {
  if (setup.ageSaving) return;
  const editing = setup.editing, guestNotice = setup.under13Notice;
  setup.ageOpen = false; setup.handleOpen = false; setup.rightsOpen = false; setup.confirming = false; setup.editing = false; setup.under13Notice = false;
  resetBirthdayDraft();
  overlays?.reset();
  if (guestNotice) { kitHost?.close(); showRound5("home"); return; }
  if (editing) { await showAccountPlace(); return; }
  await auth.signOut();
  await applyAthlete(); kitHost?.close(); showRound5("home");
}

function showRightsSetup(athleteId) {
  const view = { checked: false, saving: false, error: '' };
  const current = () => vertical.route === 'rights' && auth.signedIn && auth.athlete?.athleteId === athleteId;
  const paint = () => showRound5('rights', { ...view }, {
    toggle() { if (current() && !view.saving) { view.checked = !view.checked; paint(); } },
    back() { if (current() && !view.saving) { setup.rightsOpen = false; showRound5('create'); } },
    async save() {
      if (!current() || !view.checked || view.saving) return;
      view.saving = true; view.error = ''; paint();
      try {
        const { body, status } = await auth.api.request('/v1/me/rights', { method: 'PUT', body: { accepted: true } });
        if (!current()) return;
        if (status !== 200 || !body?.rightsAcceptedAt) throw new Error('Missing saved confirmation');
        setup.rightsOpen = false;
        showRound5('create', { openUpload: true });
      } catch (error) {
        if (!current()) return;
        view.saving = false; view.error = `Could not save. Please retry (${message(error)}).`; paint();
      }
    },
  });
  setup.rightsOpen = true; setup.rightsOwner = athleteId;
  paint();
}
async function showAgePlace() {
  if (!setup.ageOpen) setup.ageOwner = auth.athlete?.athleteId;
  setup.ageOpen = true; setup.handleOpen = false; setup.rightsOpen = false;
  overlays?.reset();
  const dateError = birthdayDateError(setup);
  showRound5("birthday", { ...setup, happyBirthday: setup.day !== null && isLocalBirthday({ month: setup.month, day: setup.day }), invalidDate: Boolean(dateError), saving: setup.ageSaving, error: setup.ageError || dateError }, {
    action: (id) => { void ageAction(id); }, cancel: () => { void cancelSetup(); },
    selectValue: (key, index) => {
      if (!setup.ageOpen || setup.ageSaving || setup.editing || setup.under13Notice || !Number.isInteger(index) || index < 0) return;
      if (key === "month" && index < 12) setup.month = index + 1;
      else if (key === "day" && index <= 31) setup.day = index || null;
      else if (key === "year" && index <= 100) setup.year = new Date().getUTCFullYear() - index;
      else return;
      setup.ageError = "";
      void showAgePlace();
    },
  });
}
/** @param {string} action */
async function ageAction(action) {
  if (setup.ageSaving) return;
  if (setup.under13Notice) { if (action === "guest") await cancelSetup(); return; }
  if (action === "confirm" && !setup.confirming) return;
  if (setup.confirming && action !== "confirm" && action !== "edit") return;
  setup.ageError = "";
  if (action === "month") setup.month = setup.month % 12 + 1;
  if (action === "year-down") setup.year -= 1;
  if (action === "year-down-10") setup.year -= 10;
  if (action === "month-down") setup.month = (setup.month + 10) % 12 + 1;
  if (action === "year-up") setup.year += 1;
  if (action === "year-up-10") setup.year += 10;
  setup.year = ageView(setup).year;
  if (action === "day-down" || action === "day-up") setup.day = stepBirthdayDay(setup.day, action === "day-down" ? -1 : 1, setup.year, setup.month);
  if ((action === "save" || action === "confirm") && birthdayDateError(setup)) { await showAgePlace(); return; }
  if (action === "save" && !setup.editing) action = "confirm";
  else if (action === "save") setup.confirming = true;
  if (action === "edit") setup.confirming = false;
  if (action !== "confirm") { await showAgePlace(); return; }
  setup.ageSaving = true; await showAgePlace();
  try {
    // The pinned legacy setAge helper accepts only month/year. Use its existing
    // authenticated request path for the additive day contract, then refresh as it does.
    const { body: r, status } = await auth.api.request("/v1/me/age", { method: "PUT", body: birthdayPayload(setup) });
    if (status !== 200 || !["adult", "teen", "under13"].includes(r?.band)) throw new Error("Missing saved age confirmation");
    if (r.band === "under13") {
      // Preserve the explanation across both explicit and auth.onChange guest refreshes.
      setup.confirming = false; setup.under13Notice = true; setup.editing = false;
      resetBirthdayDraft();
      await auth.signOut().catch(() => {}); await applyAthlete();
      return; // finally redraws the persistent notice; only Continue/Back dismisses it.
    }
    await auth.api.refresh();
    await refreshOwnBirthday();
    setup.confirming = false; setup.ageOpen = false;
    const birthday = { month: setup.month, day: setup.day, year: setup.year };
    resetBirthdayDraft();
    overlays?.reset();
    if (setup.editing) { setup.editing = false; await showAccountPlace(); }
    else await showHandlePlace(birthday);
  } catch (error) { setup.ageError = `Could not save your birthday (${message(error)}).`; }
  finally { setup.ageSaving = false; if (setup.ageOpen) await showAgePlace(); }
}
/** ftdy: the next allowed change, when it is still in the future. @param {string | null | undefined} at */
function handleCooldownDate(at) {
  const t = at ? Date.parse(at) : NaN;
  return Number.isFinite(t) && t > Date.now() ? new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : null;
}
/** @param {string | null | undefined} at */
function handleRowValue(at) { const next = handleCooldownDate(at); return next ? `Next change ${next}` : "Change ›"; }
// ftdy: Account › Profile › Username reuses the signup handle screen, prefilled, returning to Account.
async function editHandle() {
  const id = auth.athlete?.athleteId;
  const me = await auth.api.friends.me().catch(() => null);
  if (!id || auth.athlete?.athleteId !== id) return;
  if (!me?.handle) { say("Could not load your username. Please retry."); return; }
  const next = handleCooldownDate(me.handleChangeableAt);
  if (next) { say(`You can change your username once every 30 days. Next change: ${next}.`); return; }
  await showHandlePlace(undefined, me.handle.split("#")[0]);
}
/** @param {{month:number,day:number|null,year:number}} [birthday] @param {string} [editing] the current name when changing it from Account */
async function showHandlePlace(birthday, editing) {
  // Entering VR again replaces this page with VR setup, which comes back here when it is done.
  if (setup.handleOpen && vertical.route === "handle") return;
  const athleteId = auth.athlete?.athleteId;
  const view = { names: handleSuggestions(), draft: editing ?? "", typing: false, saving: false, error: "", editing: Boolean(editing) };
  setup.ageOpen = false; setup.handleOpen = true; setup.handleOwner = athleteId;
  overlays?.reset();
  const current = () => setup.handleOpen && auth.athlete?.athleteId === athleteId;
  function paint() {
    if (current()) showRound5("handle", { ...view }, { pick: change, change, save, back });
  }
  function change(name, typing = false) {
    if (!current() || view.saving) return;
    view.draft = name; view.typing = typing; view.error = ""; paint();
  }
  function back() {
    if (!current() || view.saving || view.typing) return;
    if (editing) { setup.handleOpen = false; void showAccountPlace(); return; }
    if (birthday) Object.assign(setup, birthday);
    void showAgePlace();
  }
  async function save() {
    if (!current() || view.saving || view.typing) return;
    const handle = view.draft;
    if (!/^[a-zA-Z0-9_]{3,16}$/.test(handle)) {
      view.error = "Use 3–16 letters, digits or _."; paint(); return;
    }
    if (editing && handle === editing) { back(); return; }
    view.saving = true; view.error = ""; paint();
    try {
      const me = await auth.api.friends.update({ handle });
      if (!current()) return;
      if (editing) { setup.handleOpen = false; say(`You're ${me.handle}`); await showAccountPlace(); return; }
      setup.handleOpen = false; kitHost?.close(); showRound5('home'); say(`You're ${me.handle}`);
    } catch (error) {
      // e7vt: both are 409; only handle_taken means the name is taken.
      view.error = error?.code === "input_stale" ? "Your profile changed. Try again."
        : error?.code === "handle_taken" || error?.status === 409 ? "Handle taken. Try another."
        : /30 days/.test(error?.message ?? "") ? "You can change your username once every 30 days."
        : error?.status === 400 ? "Choose another handle." : "Could not save. Try again.";
    } finally { view.saving = false; paint(); }
  }
  paint();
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
  const profile = accountChoices();
  if (!profile) return;
  const icon = profile.get('profileIconId'), avatar = profile.get('avatar');
  const prefs = await profile.load().catch(() => undefined);
  if (profile !== accountChoices()) return;
  state.prefs = { regionOptOut: prefs?.regionOptOut === true };
  if (icon !== profile.get('profileIconId') || (vertical.route === 'avatar' && avatar !== profile.get('avatar'))) refreshAppearance();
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
const deviceFlow = { signal: /** @type {{cancelled: boolean} | null} */ (null), start: /** @type {null | import("./device-sign-in.js").DeviceStart} */ (null), polls: /** @type {string[]} */ ([]), result: /** @type {string | null} */ (null), tab: /** @type {Window | null} */ (null), tabSignal: /** @type {{cancelled: boolean} | null} */ (null) };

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
    try {
      await auth.deviceSignedIn();
      if (signal.cancelled || deviceFlow.signal !== signal) return;
      if (!auth.athlete) throw new Error("The signed-in athlete is unavailable");
      await applyAthlete();
    }
    catch {
      if (signal.cancelled || deviceFlow.signal !== signal) return;
      deviceFlow.signal = null;
      deviceFlow.tab = null; deviceFlow.tabSignal = null;
      vertical.device = { status: "error", busy: false, error: "Could not finish sign-in. Try again." };
      if (round5Host?.route === "sign-in") round5Host.update(vertical.device);
      return;
    }
    if (signal.cancelled || deviceFlow.signal !== signal) return;
    const ownedTab = deviceFlow.tabSignal === signal ? deviceFlow.tab : null;
    deviceFlow.tab = null; deviceFlow.tabSignal = null;
    deviceFlow.signal = null;
    // Only this flow's script-opened tab may close, after the original athlete applied.
    try { ownedTab?.close(); } catch { /* COOP may sever the handle; the original still signs in. */ }
    say(`Signed in · ${tierLabel(state.athleteTier)}`);
    if (round5Host?.route === "sign-in") showRound5("settings");
    return;
  }
  deviceFlow.signal = null;
  deviceFlow.tab = null; deviceFlow.tabSignal = null;
  vertical.device = { ...vertical.device, status: result === "expired" ? "expired" : result === "cancelled" ? "cancelled" : "error", busy: false };
  if (round5Host?.route === "sign-in") round5Host.update(vertical.device);
}

function cancelDeviceSignIn() {
  if (deviceFlow.signal) deviceFlow.signal.cancelled = true;
  deviceFlow.signal = null;
  // Cancelling revokes ownership; failed, phone and manually opened tabs never close here.
  deviceFlow.tab = null; deviceFlow.tabSignal = null;
}

/** Open the genuine approval link during the gesture; its original poll owns the session. */
async function openBrowserSignIn() {
  const signal = deviceFlow.signal, url = deviceFlow.start?.verificationUriComplete;
  if (!signal || signal.cancelled || !url) { say("Wait for the sign-in link, then try again."); return; }
  if (deviceFlow.tabSignal === signal && deviceFlow.tab && !deviceFlow.tab.closed) {
    try { deviceFlow.tab.focus(); } catch { /* The approval page may be cross-origin. */ }
    return;
  }
  let tab;
  try { tab = window.open(url, "_blank"); } catch { tab = null; }
  if (!tab) { say("The sign-in tab was blocked. Try Open in browser again.", 8000); return; }
  deviceFlow.tab = tab; deviceFlow.tabSignal = signal;
  // Do not await XR exit before window.open, cancel polling, or replace the original page.
  if (menu.xr?.active) await menu.xr.exit().catch(() => {});
  say("Approve sign-in in the new tab. This tab will update automatically.", 8000);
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
      shown = null; vertical.previewPrepKey = null; // Storage is not in the tick key.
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
function openRemovedPlaylist(playlist) {
  vertical.removedPlaylist = playlist;
  showRound5("removed");
}

/** Only the notice that requested the replacement may open its Preview. */
async function playSimilar(id) {
  const screen = round5Host.screen;
  const current = () => round5Host.screen === screen && state.mode === "menu";
  try {
    const r = await auth.api.request(`/v1/playlists/${encodeURIComponent(id)}`);
    if (!current()) return;
    const playlist = r.status === 200 && r.body ? toMenuPlaylist(r.body) : null;
    if (!playlist || playlist.removed || !playlist.maps.length) { say("That playlist is not available right now."); return; }
    selectPlaylist(playlist);
  } catch (error) { if (current()) say(`Could not load the playlist (${message(error)}).`); }
}

/** Playlists this page already knows, for Workout history rows (title, hover songs, Preview). */
function historyCatalog() {
  return [content.playlistOfTheDay, ...content.recommended, ...priorDailies(content), ...state.premium.archive, ...state.premium.forYou.map((entry) => entry.playlist)];
}
/** 7ok0: everything this page already knows that can name an old history row and give it a cover:
 * the catalog first, then bookmarks, My Music, the last workout and this device's Recent. */
function historyKnown() {
  const catalog = historyCatalog(), owner = musicIdentity();
  const music = owner && myMusic.owner === owner ? myMusic.state.view : null;
  const last = owner && vertical.lastWorkout?.owner === owner ? vertical.lastWorkout.playlist : null;
  // Bookmarked playlists Library already fetched (savedPlaylists' cache); History itself never fetches them.
  const bookmarked = storedPlaylists?.owner === auth.athlete?.athleteId ? [...storedPlaylists.byId.values()].filter(p => typeof p === 'object' && p?.maps) : [];
  return [...catalog, ...bookmarked, ...savedSearchSongs(), ...(music?.playlists.map(p => toMusicPlaylist(p, music.songs)) ?? []),
    ...(music ? [songsPlaylist(music)] : []), last, ...deviceRecent(pickerStorage(), owner).map(row => row.playlist)];
}
/** Workout history Open: the playlist's Preview, as its album art in Search opens it; a song key
 * ("beatsaver:af9", "upload:upload-…") opens that song's Preview alone, as Library Recent does (jc61). @param {string} id */
function openHistoryPlaylist(id) {
  // The row may be named from a bookmark, My Music or this device's Recent: open that playlist, not a lookalike.
  const known = historyKnown().find((p) => p?.id === id && p.source !== "loading" && p.maps?.length);
  return known ? selectPlaylist(known) : /^(?:beatsaver|upload):/.test(id) ? openHistorySong(id) : playSimilar(id);
}
/** A history song alone: a known map, else (BeatSaver only) its details from BeatSaver. An upload My Music no longer has stays closed. @param {string} key */
async function openHistorySong(key) {
  const [provider, id] = [key.slice(0, key.indexOf(":")), key.slice(key.indexOf(":") + 1)];
  const matches = (map) => provider === "upload" ? map?.provider === "upload" && map.songId === id
    : map?.provider === "beatsaver" && String(map.mapId ?? map.id ?? "").toLowerCase() === id;
  let map = historyKnown().flatMap((p) => p?.source !== "loading" ? p?.maps ?? [] : []).find(matches);
  if (!map && provider === "beatsaver") {
    const screen = round5Host.screen;
    const details = await beatsaverDetails([{ songs: [{ provider: "beatsaver", mapId: id }] }], fetch).catch(() => new Map());
    if (round5Host.screen !== screen || state.mode !== "menu") return;
    const found = details.get(id);
    map = found && { ...found, provider: "beatsaver", mapId: id };
  }
  if (!map) { say("That song is not available right now."); return; }
  selectPlaylist({ id: key, name: map.songName || map.name, source: provider === "upload" ? "my-music" : "beatsaver-search",
    owner: map.mapper, cover: map.cover ?? null, ...(map.coverVariants && { coverVariants: map.coverVariants }), maps: [map] });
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

/** Private stock-runtime boot shape while API data loads; never shared Home cards. */
function placeholderContent() {
  const p = (/** @type {string} */ name) => ({ id: name, name, owner: "", source: "loading", cover: null, maps: [{ id: "", name: "Loading…", songName: "Loading…", artist: "", mapper: "", cover: null }] });
  return { playlistOfTheDay: p("Loading playlists…"), recommended: [p("Loading…"), p("Loading…"), p("Loading…")] };
}

// Hooks for scripts/e2e-integration.mjs. `build`: the commit of this branch and of every linked
// package the bundle was built from (vite.integration.config.js), so a run on a deployed copy
// records what it tested.
Object.assign(window, { __integration: { get auth() { return auth; }, get sms() { return Object.freeze({ ...sms }); }, setup, friends: friendsCtl, get kitHost() { return kitHost; }, get menu() { return menu; }, get camera() { return camera; }, get content() { return content; }, game, state, registry, get stations() { return getStations(); }, contentReady, /** Test hook: a run over `maps` (e.g. a short two-song Test run for the advance E2E). */ startRun: (/** @type {"play" | "visual_test"} */ purpose, /** @type {CatalogPlaylist} */ playlist, /** @type {CatalogMap[]} */ maps, xr = false) => startRun(purpose, playlist, maps[0], Boolean(xr), maps), contentShown, build,
  /** Read-only real native-part observations; QA selects through menu.hands, not a routing shortcut. */
  round5: { get route() { return round5Host?.active ? round5Host.route : null; }, get kit() { return round5Host?.kit; },
    /** E2E hook: open the shared Name/Email text entry on the live menu (those screens need a signed-in account). */
    requestText: (options) => createTextEntry(round5Host.kit, menu).requestQuery(options),
    /** E2E hook: the real Handle screen over a local draft (signup needs an account). Save keeps the real typing guard. */
    showHandle() {
      const view = { names: ["SkyOne_1", "SkyTwo_2", "SkyThree_3"], draft: "", typing: false, saving: false, error: "", saves: [] };
      const change = (name, typing = false) => { view.draft = name; view.typing = typing; paint(); };
      const save = () => { if (!view.typing) view.saves.push(view.draft); paint(); };
      const paint = () => showRound5("handle", { ...view }, { pick: change, change, save, back() {} });
      paint(); return view;
    },
    get difficulty() { return vertical.difficulty; }, get playlistId() { return vertical.playlist?.id ?? null; },
    get previewSnapshot() {
      return round5Host?.active && round5Host.route === "preview" ? round5Host.screen?.snapshot?.() ?? null : null;
    },
    get webcamMenu() { const cv = game.graph?.cv, pose = cv?.getLatestPoseFrame(); return Object.freeze({ mode: cameraMenuControls.value,
      tracking: Boolean(menu?.hands.tracking), sourceId: pose?.sourceId ?? null, timestampMs: pose?.timestampMs ?? null,
      nativeCv: cv?.getPerformanceSample?.() ?? null }); } },
  /** E2E-only override: an AeroBeat ID token for API calls (memory only, never persisted or logged). Resolves to the athlete tier once the page applied it. */
  setApiToken: (/** @type {unknown} */ token) => applyApiToken(token), apiContent, themeCatalog, auth, authReady, deviceFlow,
  /** The Settings, Library and Privacy places as the host draws them now. */ settingsPlace, libraryPlace, privacyPlace, myMusic,
  /** DMCA probe hooks: the card per place, the inbox, whether the swapped-daily line shows. */ dmca: { get cards() { return state.cards; }, get inbox() { return state.inbox; }, get dailyLine() { return Boolean(dailyCaption?.visible); } } } });
