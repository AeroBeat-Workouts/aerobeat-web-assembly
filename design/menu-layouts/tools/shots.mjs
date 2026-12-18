// Screenshots of every screen, flat (1600x1000) and in VR (IWER emulated Quest 3, local-floor).
//   flock ~/.dsh/projects/aerobeat/.browser.lock node design/menu-layouts/tools/shots.mjs [url] [--home-v2-only | --next-release-only] [only...]
// Flat full pass closes before VR full pass; never holds two contexts at once.
// Next-release captures use explicit mock fixtures, not interaction/backend evidence.
// Writes design/menu-layouts/shots/<n>-<screen>-flat.jpg and -vr.jpg, and shots/index.html (a sheet).
// Exit 1 on any page error.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, pw, GPU_ARGS, iwerPath } from '../../components/serve.mjs';
import { checkWebcamBounds } from './webcam-bounds.mjs';
import { checkAccountChipBounds } from './account-chip-bounds.mjs';

const here = dirname(fileURLToPath(import.meta.url));
// Public-boundary captures may be retained separately from the published gallery.
const out = process.env.SHOTS_OUT || join(here, '../shots');
// Recheck all real states without rewriting already-current images; all validators remain active.
const checksOnly = process.env.SHOTS_CHECKS_ONLY === '1';
mkdirSync(out, { recursive: true });
const arg = process.argv[2]?.startsWith('http') ? process.argv[2] : null;
const newFirst = process.argv.includes('--new-first');
const nextReleaseOnly = process.argv.includes('--next-release-only');
const homeV2Only = process.argv.includes('--home-v2-only');
// Matched flat Home BEFORE/AFTER capture without an unnecessary XR fixture pass.
const flatOnly = process.argv.includes('--flat-only');
if (nextReleaseOnly && homeV2Only) throw new Error('Choose one focused capture flag');
const only = process.argv.slice(arg ? 3 : 2).filter(a => !['--new-first', '--next-release-only', '--home-v2-only', '--flat-only'].includes(a));
let server = null, url = arg;
if (!url) { const s = await serve(); server = s.server; url = s.url.replace('/components/', '/menu-layouts/'); }
// Home v2 review launch opens first-run setup for a new player; captures start from Home itself.
if (homeV2Only) { const home = new URL(url); home.searchParams.set('review', 'home-v2'); url = home.href; }
if (homeV2Only || new URL(url).pathname.includes('/home-v2/')) { const home = new URL(url); home.searchParams.set('screen', 'home-v2'); url = home.href; }

// Explicit screenshot fixture setup, NOT native-input or service proof. Keep this
// inventory representative rather than multiplying every tier/modifier combination.
const nextFixture = (screen, family, patch = {}, params = {}) =>
  `Object.assign(window.__ml.${family}, ${JSON.stringify(patch)}); window.__ml.nav.go(${JSON.stringify(screen)}, ${JSON.stringify(params)});`;
const homeFixture = (screen, patch = {}, params = {}) =>
  `Object.assign(window.__ml.nextHomeState, { feed: 'ready', saved: new Set(), useTheme: true }); ${nextFixture(screen, 'nextHomeState', patch, params)}`;
// Mirror and Playback Speed are Playlist preview modifiers (Derrick Dec 9 08:55): a fixture's mirror/speed seeds the
// per-athlete modifier store (state.prefs.modifiers); Workout options keeps only its own choices.
const optionsFixture = ({ mirror = false, speed = 1, ...patch } = {}) =>
  `Object.assign(window.__ml.state.prefs.modifiers ??= {}, ${JSON.stringify({ mirror, speed })}); ` + nextFixture('next-options', 'nextOptionsState', {
  phase: 'ready', seated: false, oneHanded: 'off', noObstacles: false, noBombs: false,
  knees: true, mode: 'flow', difficulty: 'auto',
  learned: { mode: 'flow', difficulty: 3 }, ...patch,
});
const themeFixture = (patch = {}) => nextFixture('next-themes', 'nextSocialState.themes', {
  fixture: 'capture fixture', tier: 'free', account: 'fixture-owner', collection: 'ready',
  earnedThemeIds: [], completedWorkouts: 0, savedThemeId: 'aqua', ...patch,
});
const ghostFixture = (patch = {}) => nextFixture('next-ghosts', 'nextSocialState.ghosts', {
  fixture: 'capture fixture', tier: 'free', account: 'fixture-owner', source: 'off', localBest: true,
  friend: 'accepted', eligibleCurrentRun: true, busy: false, currentRunId: 'current-run',
  currentStatus: 'unshared', manage: false, selectedRunId: 'older-run',
  ownedRuns: [{ id: 'older-run', label: 'Earlier shared run', status: 'shared' }], ...patch,
});
// Form baseline is cloned from the source's own page-load seed (three owned slots).
const formFixture = (screen, patch = {}) =>
  `Object.assign(window.__ml.nextFormState, structuredClone(window.__mlShotFormSeed), { preview: false, notice: '', fixture: 'Capture fixture' }, ${JSON.stringify(patch)}); window.__ml.nav.go(${JSON.stringify(screen)}, {});`;
const formAllowed = { consent: { 'review-owner:front': true, 'review-owner:side': true }, permission: { front: 'Allowed', side: 'Allowed' } };
const pendingForm = (status) => ({ id: 'capture-pending', owner: 'review-owner', title: 'Latest workout', views: ['Front', 'Side'], setup: ['front:camera-a:position-1', 'side:camera-b:position-1'], status, finalized: false, partial: false, analysis: true });

// Home v2 fixtures initialise named visual anchors only; E2E proves native interactions.
// Scroll offsets are presentation-local in the shared screens: scrolled anchors reach them
// through the real chevrons after settling (SCROLL_PRESSES), never through host state.
const v2Fixture = (patch = {}) => nextFixture('home-v2', 'homeV2State', {
  navOption: 'a', view: 'three-rows', narrow: 'tabs', bodyX: 0, panel: 'home', tab: 'workouts', community: 'friends', friends: 'mixed', feed: 'ready', ...patch,
});
// Search anchors reset the exact exported review state, including nested query
// and Set identity. Scroll offsets and the description popup are presentation-local:
// the popup is opened after settling through its existing control.
const searchFixture = (patch = {}) => `
  if (!window.__ml.searchV2State) throw new Error('Missing Search capture contract: __ml.searchV2State');
  Object.assign(window.__ml.searchV2State, {
    source: 'all', tab: 'genre', genre: null, artist: null, creator: null, tag: null, time: null,
    query: { search: '' }, selected: null, saved: new Set(),
    typing: false, narrowTab: 'results'
  }, ${JSON.stringify(patch)});
  ${v2Fixture({ panel: 'search' })}`;
// [label, screen, params, state patch, setup js, optional flat viewport]
// A narrow anchor runs once, in the sequential flat context, never as a misleading XR duplicate.
export const SHOTS = [
  ['welcome', 'setup', {}, { account: 'guest' }],
  ['welcome-back', 'setup', {}, { account: 'free' }],
  ['setup-webcam-permission', 'setup-webcam', {}, {}],
  ['setup-webcam-framing', 'setup-webcam', { step: 'framing' }, {}],
  ['setup-webcam-upper-body-alias', 'setup-webcam', { step: 'torso' }, {}],
  ['tpose', 'tpose', {}, {}],
  // Signed-in Home captures include the account chip's score + second-row week stamps.
  ['home-guest', 'home', {}, { account: 'guest' }],
  ['home-free', 'home', {}, { account: 'free', score: 54, handle: 'tidal_fox#4821' }],
  ['home-premium', 'home', {}, { account: 'premium', score: 54, handle: 'tidal_fox#4821' }],
  ['premium-toast', 'home-v2-preview', { id: 'daily', from: 'home-v2', fromParams: { panel: 'home' } }, { account: 'free', input: 'webcam', calibrated: true }],
  ['playlist', 'playlist', { id: 'daily' }, { account: 'premium' }],
  ['playlist-free-locked', 'playlist', { id: 'popular' }, { account: 'free' }],
  ['options', 'options', { id: 'daily' }, { account: 'free', score: 54, handle: 'tidal_fox#4821' }],
  ['library', 'library', {}, { account: 'premium' }],
  ['play', 'play', { id: 'daily' }, { account: 'premium' }, "window.__mlStart('daily')"],
  ['between-stats-a', 'between', {}, { account: 'premium' }, "window.__mlBetween({ paused: true, option: 'A' })"],
  ['between-stats-b', 'between', {}, { account: 'premium' }, "window.__mlBetween({ paused: true, option: 'B' })"],
  ['between-stats-c', 'between', {}, { account: 'premium' }, "window.__mlBetween({ paused: true, option: 'C' })"],
  ['pause', 'pause', {}, {}, "window.__mlStart('daily', true)"],
  ['confirm-exit', 'confirm', {}, {}, "window.__mlStart('daily', true); window.__ml.nav.go('pause', {}); window.__ml.nav.go('confirm', { title: 'Exit this workout?', body: 'You go to Results. Songs you did not play are not counted.', yes: 'Exit', onYes: () => {} })"],
  ['results', 'results', { played: 4, quit: false }, { account: 'premium' }, "window.__mlStart('daily', true)"],
  ['settings', 'settings', {}, { account: 'premium' }],
  ['settings-theme', 'settings-theme', {}, { account: 'free' }],
  ['settings-comfort', 'settings-comfort', {}, {}],
  ['settings-audio', 'settings-audio', {}, {}],
  ['account', 'account', {}, { account: 'premium' }],
  ['privacy-teen', 'privacy', {}, { account: 'free', age: 'teen' }],
  ['notifications-sms', 'notifications', { sms: 'phone' }, { account: 'free', age: 'adult' }],
  ['signin-flat', 'signin', {}, { account: 'guest' }],
  ['signin-device-code', 'signin', { vr: true }, { account: 'guest' }],
  ['signin-expired', 'signin', { vr: true, status: 'expired' }, { account: 'guest' }],
  ['age', 'age', { m: 4, d: 1, y: 1994 }, { account: 'free' }],
  // Retired confirm step (Derrick Dec 7): the confirm param is ignored, so this ID shows the picker.
  ['age-confirm', 'age', { m: 4, d: 1, y: 1994, confirm: true }, { account: 'free' }],
  ['handle', 'handle', { name: 'tidal_fox' }, { account: 'free', age: 'adult' }],
  ['handle-vr', 'handle', { name: 'tidal_fox', vr: true }, { account: 'free', age: 'adult' }],
  ['upgrade-flat', 'upgrade', {}, { account: 'free' }],
  ['upgrade-vr', 'upgrade', { vr: true }, { account: 'free' }],
  ['upgrade-link', 'upgrade', { vr: true, link: true }, { account: 'free' }],
  ['friends-activity', 'friends', { sec: 'activity' }, { account: 'premium' }],
  ['friends-you', 'friends', { sec: 'you' }, { account: 'premium' }],
  ['friends-add-keypad', 'friends', { sec: 'add', code: 'K7Q' }, { account: 'premium' }],
  ['invite', 'invite', {}, { account: 'premium' }],
  // My Music (screens-music.js); 'library' above is the Songs tab
  ['music-songs-play', 'library', { tab: 'songs', sel: 1 }, { account: 'premium' }],
  ['music-add', 'library', { tab: 'add' }, { account: 'premium' }],
  ['music-add-form', 'library', { tab: 'add' }, { account: 'premium' }],
  ['music-add-vr', 'library', { tab: 'add', vr: true }, { account: 'premium' }],
  ['music-playlists', 'library', { tab: 'playlists', pl: 'mine-1' }, { account: 'premium' }],
  ['music-share', 'music-share', { id: 'mine-1' }, { account: 'premium' }],
  ['music-new-playlist', 'music-new', { name: 'Weekend' }, { account: 'premium' }],
  ['music-shared', 'library', { tab: 'shared' }, { account: 'premium' }],
  ['music-free', 'library', {}, { account: 'free' }],
  ['music-copyright', 'music-copyright', { page: 0 }, { account: 'premium' }],
  // Keep existing screenshot numbers stable; new round3 anchors are appended.
  ['birthday-account-confirm', 'age', { m: 4, d: 1, y: 1994, confirm: true, edit: true }, { account: 'premium' }],
  ['home-free-week-stamps', 'home', {}, { account: 'free', score: 54, handle: 'tidal_fox#4821' }],
  // Round4 anchors are additive: existing returning-login captures keep their original meaning.
  ['signin-new-account-flat', 'signin', { newAccount: true, from: 'setup' }, { account: 'guest' }],
  ['signin-new-account-code', 'signin', { newAccount: true, vr: true, from: 'setup' }, { account: 'guest' }],
  ['signin-returning-flat', 'signin', { newAccount: false, from: 'account' }, { account: 'guest' }],
  ['signin-returning-code', 'signin', { newAccount: false, vr: true, from: 'account' }, { account: 'guest' }],
  ['pause-next-page', 'pause', { scroll: 5 }, { account: 'premium' }, "window.__mlStart('daily', true)"],
  ['pause-five-songs', 'pause', {}, { account: 'premium' }, "window.__mlStart('mine-3', true)"],
  ['music-own-playlist-preview', 'playlist', { id: 'mine-2', from: 'library', fromParams: { tab: 'playlists', pl: 'mine-2' } }, { account: 'premium' }],
  ['music-shared-playlist-preview', 'playlist', { id: 'shared-1', from: 'library', fromParams: { tab: 'shared' } }, { account: 'free' }],
  // Additive signup/day fixtures: never reuse a previous capture ID for a different screen.
  ['avatar-premade', 'avatar', { avatar: 'leaf' }, { account: 'free' }],
  ['birthday-day-editor', 'age', { m: 4, d: 17, y: 1994 }, { account: 'free' }],
  ['birthday-today-create', 'age', { confirm: true }, { account: 'free' }, "const t = new Date(); window.__ml.nav.go('age', { m: t.getMonth(), d: t.getDate(), y: 2000, confirm: true });"],
  ['birthday-today-edit', 'age', { confirm: true, edit: true }, { account: 'premium' }, "const t = new Date(); window.__ml.nav.go('age', { m: t.getMonth(), d: t.getDate(), y: 2000, confirm: true, edit: true });"],
  ['birthday-other-day-create', 'age', { confirm: true }, { account: 'free' }, "const t = new Date(), n = new Date(2000, t.getMonth() + 1, 0).getDate(); window.__ml.nav.go('age', { m: t.getMonth(), d: t.getDate() % n + 1, y: 2000, confirm: true });"],
  ['birthday-other-day-edit', 'age', { confirm: true, edit: true }, { account: 'premium' }, "const t = new Date(), n = new Date(2000, t.getMonth() + 1, 0).getDate(); window.__ml.nav.go('age', { m: t.getMonth(), d: t.getDate() % n + 1, y: 2000, confirm: true, edit: true });"],
  ['playlist-theme-on', 'playlist', { id: 'daily' }, { account: 'premium' }, "window.__ml.state.prefs.useTheme = true; window.__ml.nav.go('playlist', { id: 'daily' });"],
  ['playlist-theme-off', 'playlist', { id: 'daily' }, { account: 'premium' }, "window.__ml.state.prefs.useTheme = false; window.__ml.nav.go('playlist', { id: 'daily' });"],
  ['options-fixed-level', 'options', { id: 'daily' }, { account: 'premium' }, "window.__ml.state.prefs.options.difficulty = 3; window.__ml.nav.go('options', { id: 'daily' });"],
  ['fixed-level-play', 'play', { id: 'daily' }, { account: 'premium' }, "window.__ml.state.prefs.options.difficulty = 1; window.__mlStart('daily');"],
  // Discovery is additive: retain all original72 IDs and validators; new mock candidates73–88.
  ['official-calendar', 'official', { year: 2026, month: 11 }, { account: 'guest' }],
  ['official-year-2025', 'official', { year: 2025, month: 0 }, { account: 'free' }],
  ['official-search-artist', 'official', {}, { account: 'premium' }, "const p = window.__ml.discoveryPlaylists.find(p => p.id === 'discovery-official-2026-12'); window.__ml.nav.go('official', { year: 2026, month: 11, q: p.songs[0].artist.split(' ')[0] });"],
  ['official-favourites', 'official', { tab: 'favourites' }, { account: 'premium' }],
  ['official-replay', 'official', { tab: 'replay' }, { account: 'premium' }],
  ['community-premium-locked', 'community', {}, { account: 'free' }],
  ['community-first-warning', 'community-warning', {}, { account: 'premium' }, "window.__ml.discoveryState.acceptedWarning = false; window.__ml.nav.go('community-warning', {});"],
  ['community-trending', 'community', { tab: 'trending' }, { account: 'premium' }, "window.__ml.discoveryState.acceptedWarning = true; window.__ml.nav.go('community', { tab: 'trending' });"],
  ['community-new', 'community', { tab: 'new' }, { account: 'premium' }, "window.__ml.discoveryState.acceptedWarning = true; window.__ml.nav.go('community', { tab: 'new' });"],
  ['community-saved', 'community', { tab: 'saved' }, { account: 'premium' }, "window.__ml.discoveryState.acceptedWarning = true; window.__ml.nav.go('community', { tab: 'saved' });"],
  ['community-filtered', 'community', { genre: 'Pop', intensity: 'Steady' }, { account: 'premium' }, "window.__ml.discoveryState.acceptedWarning = true; window.__ml.nav.go('community', { genre: 'Pop', intensity: 'Steady' });"],
  ['community-creator', 'community-creator', { creator: 'sam#4821' }, { account: 'premium' }, "window.__ml.discoveryState.acceptedWarning = true; window.__ml.nav.go('community-creator', { creator: 'sam#4821' });"],
  ['community-create', 'community-create', {}, { account: 'premium' }, "window.__ml.discoveryState.acceptedWarning = true; window.__ml.nav.go('community-create', {});"],
  ['discovery-preview-feedback', 'discovery-preview', { id: 'discovery-official-2026-12', from: 'official', fromParams: { year: 2026, month: 11 } }, { account: 'premium' }],
  ['discovery-positive-reactions', 'playlist-reactions', { id: 'discovery-official-2026-12', from: 'official' }, { account: 'premium' }],
  ['discovery-issue-categories', 'playlist-issue', { id: 'discovery-official-2026-12', from: 'official' }, { account: 'premium' }],
  ['discovery-ranking-alternatives', 'discovery-alternatives', { id: 'discovery-official-2026-12', from: 'official', fromParams: { year: 2026, month: 11 } }, { account: 'premium' }],
  // Next-release candidates: fixture-driven visual anchors, not input proof.
  ['next-home-ready', 'next-home', {}, { account: 'free' }, homeFixture('next-home')],
  ['next-home-loading', 'next-home', {}, { account: 'free' }, homeFixture('next-home', { feed: 'loading' })],
  ['next-home-empty', 'next-home', {}, { account: 'free' }, homeFixture('next-home', { feed: 'insufficient_catalog' })],
  ['next-home-error', 'next-home', {}, { account: 'free' }, homeFixture('next-home', { feed: 'error' })],
  ['next-library-community', 'next-library', { tab: 'Community' }, { account: 'free' }, homeFixture('next-library', {}, { tab: 'Community' })],
  ['next-library-favorites-empty', 'next-library', { tab: 'Favorites' }, { account: 'free' }, homeFixture('next-library', {}, { tab: 'Favorites' })],
  ['next-preview-for-you', 'next-preview', { id: 'next-for-you' }, { account: 'free' }, homeFixture('next-preview', {}, { id: 'next-for-you' })],
  ['next-options-free', 'next-options', {}, { account: 'free' }, optionsFixture({ seated: true, knees: false, noObstacles: true, noBombs: true })],
  ['next-options-pro-boxing', 'next-options', {}, { account: 'premium' }, optionsFixture({ mode: 'boxing', difficulty: 4, speed: 0.75, noBombs: true })],
  ['next-options-mirror-conflict', 'next-options', {}, { account: 'premium' }, optionsFixture({ mirror: true, speed: 1.25 })],
  ['next-options-one-handed-conflict', 'next-options', {}, { account: 'premium' }, optionsFixture({ oneHanded: 'left' })],
  ['next-options-pause-locked', 'next-options', {}, { account: 'premium' }, optionsFixture({ phase: 'pause', difficulty: 3, speed: 1.25 })],
  ['next-options-stopped-downgrade', 'next-options', {}, { account: 'free' }, optionsFixture({ phase: 'stopped', mode: 'boxing', difficulty: 4, speed: 0.75, mirror: true })],
  ['next-themes-unearned', 'next-themes', {}, { account: 'free' }, themeFixture()],
  ['next-themes-earned-free', 'next-themes', {}, { account: 'free' }, themeFixture({ earnedThemeIds: ['frutiger-aero', 'winter-holidays', 'new-years'], completedWorkouts: 5 })],
  ['next-themes-earned-pro', 'next-themes', {}, { account: 'premium' }, themeFixture({ tier: 'paid', earnedThemeIds: ['frutiger-aero', 'winter-holidays', 'new-years'], completedWorkouts: 5, savedThemeId: 'frutiger-aero' })],
  ['next-themes-collection-failed', 'next-themes', {}, { account: 'premium' }, themeFixture({ tier: 'paid', collection: 'failed', savedThemeId: 'frutiger-aero' })],
  ['next-ghosts-personal-best-free', 'next-ghosts', {}, { account: 'free' }, ghostFixture({ source: 'personal-best' })],
  ['next-ghosts-friend-pro', 'next-ghosts', {}, { account: 'premium' }, ghostFixture({ tier: 'paid', source: 'friend' })],
  ['next-ghosts-friend-revoked', 'next-ghosts', {}, { account: 'premium' }, ghostFixture({ tier: 'paid', friend: 'revoked', source: 'friend' })],
  ['next-ghosts-withdrawn-owner', 'next-ghosts', {}, { account: 'free' }, ghostFixture({ manage: true, ownedRuns: [{ id: 'older-run', label: 'Earlier shared run', status: 'withdrawn' }] })],
  ['next-form-consent-off', 'next-form', {}, { account: 'premium' }, formFixture('next-form')],
  ['next-form-free-locked', 'next-form', {}, { account: 'free' }, formFixture('next-form', { account: 'free' })],
  ['next-form-one-camera', 'next-form', {}, { account: 'premium' }, formFixture('next-form', { ...formAllowed, preview: true })],
  ['next-form-two-cameras', 'next-form', {}, { account: 'premium' }, formFixture('next-form', { ...formAllowed, side: true, preview: true, compare: true })],
  ['next-form-permission-denied', 'next-form', {}, { account: 'premium' }, formFixture('next-form', { consent: { 'review-owner:front': true }, permission: { front: 'Denied', side: 'Not requested' } })],
  ['next-form-three-slots', 'next-form', {}, { account: 'premium' }, formFixture('next-form', { page: 'workouts' })],
  ['next-feedback-uploading', 'next-feedback', {}, { account: 'premium' }, formFixture('next-feedback', { pending: pendingForm('Uploading') })],
  ['next-feedback-upload-failed', 'next-feedback', {}, { account: 'premium' }, formFixture('next-feedback', { pending: pendingForm('Upload failed') })],
  ['next-feedback-ready', 'next-feedback', {}, { account: 'premium' }, formFixture('next-feedback')],
  ['next-feedback-partial', 'next-feedback', {}, { account: 'premium' }, formFixture('next-feedback', { slots: [{ ...pendingForm('Ready'), finalized: true, partial: true, analysis: false, views: ['Front'] }], selected: 'capture-pending' })],
  ['next-settings-upper-body', 'next-settings', {}, { account: 'free' }],
  ['next-settings-camera-framing', 'setup-webcam', { step: 'framing', from: 'next-settings' }, { account: 'free' }],
  // Additive final coverage: global account controls these textual design states.
  ['next-history-free', 'next-history', {}, { account: 'free' }],
  ['next-history-pro', 'next-history', {}, { account: 'premium' }],
  ['next-plan', 'next-plan', {}, { account: 'free' }],
  // Additive IDs: retain previous capture meanings and numbering.
  ['home-v2-guest', 'home-v2', {}, { account: 'guest' }, v2Fixture()],
  ['home-v2-free', 'home-v2', {}, { account: 'free' }, v2Fixture()],
  ['home-v2-pro', 'home-v2', {}, { account: 'premium' }, v2Fixture()],
  ...['loading', 'empty', 'error'].map(feed => [`home-v2-${feed}`, 'home-v2', {}, { account: 'free' }, v2Fixture({ feed })]),
  // Wide Activity shows one legible entry per page (VR legibility): page 2 is Rio's achievement.
  ['home-v2-activity', 'home-v2', {}, { account: 'free' }, v2Fixture({ community: 'activity' })],
  ['home-v2-friends-offline', 'home-v2', {}, { account: 'free' }, v2Fixture({ friends: 'offline' })],
  ['home-v2-friends-empty', 'home-v2', {}, { account: 'free' }, v2Fixture({ friends: 'empty' })],
  ['home-v2-two-rows', 'home-v2', {}, { account: 'premium' }, v2Fixture({ view: 'two-rows' })],
  ['home-v2-two-rows-lower', 'home-v2', {}, { account: 'premium' }, v2Fixture({ view: 'two-rows' })],
  ['home-v2-settings', 'home-v2', {}, { account: 'free' }, v2Fixture({ panel: 'settings' })],
  ['home-v2-narrow-settings', 'home-v2', {}, { account: 'free' }, v2Fixture({ panel: 'settings', narrow: 'tabs' }), { width: 390, height: 844 }],
  ['home-v2-lobby', 'home-v2', {}, { account: 'free' }, v2Fixture({ panel: 'lobby' })],
  ['home-v2-weekly-settings', 'weekly-goal', { from: 'next-settings', edit: true, days: 5 }, { account: 'free' }],
  ['home-v2-weekly-signup', 'weekly-goal', { from: 'setup', next: 'account', days: 3 }, { account: 'free' }],
  // Retired by Derrick 21:34 (mobile tabs locked in); kept registered so capture IDs never shift, never captured.
  ...['pan', 'rotate'].flatMap(narrow => [-1, 0, 1].map(bodyX => [`home-v2-narrow-${narrow}-${bodyX + 1}`, 'home-v2', {}, { account: 'free' }, v2Fixture({ narrow, bodyX }), { width: 390, height: 844 }])),
  ...['stats', 'workouts', 'community'].map(tab => [`home-v2-narrow-tabs-${tab}`, 'home-v2', {}, { account: 'free' }, v2Fixture({ narrow: 'tabs', tab }), { width: 390, height: 844 }]),
  // Append round2 anchors: original25 state IDs/40 historical image provenance
  // stay unchanged. These are new actual captures, not relabelled older images.
  // Three legible Friends rows (VR legibility): the last page (offset 2) shows Lee.
  ['home-v2-friends-scrolled', 'home-v2', {}, { account: 'free' }, v2Fixture()],
  ['home-v2-activity-scrolled', 'home-v2', {}, { account: 'free' }, v2Fixture({ community: 'activity' })],
  // Both playlist-detail families now retain the shared review bars. These
  // append-only anchors keep all historical capture IDs unchanged.
  // Both labels now show the current kit Playlist preview (the review redirects the legacy light previews).
  ['home-v2-preview', 'home-v2-preview', { id: 'next-for-you', from: 'home-v2', fromParams: { panel: 'home' } }, { account: 'premium', input: 'webcam', calibrated: true }],
  ['home-v2-playlist-preview', 'home-v2-preview', { id: 'daily', from: 'home-v2', fromParams: { panel: 'home' } }, { account: 'premium', input: 'webcam', calibrated: true }],
  // Round3 utility anchors: one per distinct calibration input, one Audio
  // limit pair (normal values are interaction-covered by the existing E2E).
  ['home-v2-calibrate-webcam', 'home-v2-calibration', { from: 'home-v2', fromParams: { panel: 'settings' } }, { account: 'free', input: 'webcam', calibrated: true }],
  ['home-v2-calibrate-vr', 'home-v2-calibration', { from: 'home-v2', fromParams: { panel: 'settings' } }, { account: 'free', input: 'vr', calibrated: true }],
  ['home-v2-achievements', 'home-v2-achievements', { achievementId: 'first-steps', animateAchievement: true, from: 'home-v2', fromParams: { panel: 'home' } }, { account: 'free' }],
  ['home-v2-audio-limits', 'home-v2-audio', { from: 'home-v2', fromParams: { panel: 'settings' } }, { account: 'free' }, "Object.assign(window.__ml.state.audio, { music: 0, sfx: 10 }); window.__ml.nav.go('home-v2-audio', { from: 'home-v2', fromParams: { panel: 'settings' } });"],
];
// Explicit drafts are visual fixtures, not evidence of saved/default preferences.
SHOTS.push(
  ['home-v2-signup-multiplayer-adult', 'multiplayer-options', { draft: { presence: true, movement: true, friendsCanJoin: true, voice: true }, next: 'account' }, { account: 'free', age: 'adult', birthday: { y: 1994, m: 4, d: 1 } }],
  ['home-v2-signup-multiplayer-teen', 'multiplayer-options', { draft: { presence: false, movement: false, friendsCanJoin: false, voice: false }, next: 'account' }, { account: 'free', age: 'teen', birthday: { y: 2011, m: 4, d: 1 } }],
  ['home-v2-settings-multiplayer', 'settings-multiplayer', { draft: { presence: true, movement: false, friendsCanJoin: true, voice: false }, from: 'home-v2', fromParams: { panel: 'settings' } }, { account: 'free', age: 'adult', birthday: { y: 1994, m: 4, d: 1 } }],
  ['home-v2-settings-safety', 'settings-safety', {}, { account: 'free' }],
  ['home-v2-settings-data', 'settings-data', {}, { account: 'free' }],
  ['home-v2-safety-block-confirm', 'safety-confirm', { action: 'block', handle: 'sam#4821', fromParams: { panel: 'settings' } }, { account: 'free' }],
  ['home-v2-data-delete-confirm', 'account-data-delete', { confirm: true, fromParams: { panel: 'settings' } }, { account: 'free' }],
);
// Append-only Search IDs166–169; original126–165 remain unchanged.
SHOTS.push(
  ['home-v2-search-genre', 'home-v2', { panel: 'search' }, { account: 'free' }, searchFixture()],
  ['home-v2-search-time', 'home-v2', { panel: 'search' }, { account: 'free' }, searchFixture({ tab: 'time' })],
  ['home-v2-search-creator', 'home-v2', { panel: 'search' }, { account: 'free' }, searchFixture({ tab: 'creator', creator: 'kitebeat', selected: 'search-4' })],
  ['home-v2-search-description', 'home-v2', { panel: 'search' }, { account: 'free' }, searchFixture({ selected: 'search-1' })],
);
// Append-only Light colour IDs170–173 (Derrick16:16); Dark remains every earlier state.
SHOTS.push(
  ['home-v2-light-home', 'home-v2', { panel: 'home' }, { account: 'free', palette: 'light' }],
  ['home-v2-light-search', 'home-v2', { panel: 'search' }, { account: 'free', palette: 'light' }, searchFixture()],
  ['home-v2-light-settings', 'home-v2', { panel: 'settings' }, { account: 'free', palette: 'light' }],
  ['home-v2-light-audio', 'home-v2-audio', { from: 'home-v2', fromParams: { panel: 'settings' } }, { account: 'free', palette: 'light' }],
);
// Append-only birthday under-13 guest notice (Derrick 21:01).
SHOTS.push(['home-v2-birthday-under13-guest', 'age', { result: 'under13' }, { account: 'guest' }]);
// Playlist preview (Derrick 13:38) replaces the Mixed Mode Turns comparison in place (IDs 175–178).
// songOverrides: {} keeps one state's per-song mock overrides from leaking into the next capture.
const previewState = (input, mode, lane = 'off') => ({ account: 'premium', input, calibrated: true, songOverrides: {}, prefs: { mode, useTheme: true, charts: 'auto',
  options: { obstaclesOff: false, oneHanded: false, seated: false, difficulty: 'auto' },
  modifiers: { lane, obstacles: true, noBombs: false, oneHanded: false, seated: false } } });
const previewParams = { id: 'search-1', from: 'home-v2', fromParams: { panel: 'search' } };
SHOTS.push(
  ['home-v2-preview-default', 'home-v2-preview', previewParams, previewState('vr', 'flow')],
  ['home-v2-preview-lane-90', 'home-v2-preview', previewParams, previewState('vr', 'mixed', '90')],
  ['home-v2-preview-webcam', 'home-v2-preview', previewParams, previewState('webcam', 'flow')],
  ['home-v2-preview-boxing', 'home-v2-preview', previewParams, previewState('vr', 'boxing')],
);
// Append-only signup Country step after Birthday (ID 179); default comes from the browser locale.
SHOTS.push(['home-v2-signup-country', 'country', { ageParams: { m: 4, d: 1, y: 1994 }, next: 'account' }, { account: 'free', age: 'adult', birthday: { y: 1994, m: 4, d: 1 }, country: null }]);
// Append-only signup finish (ID 180): Multiplayer Next saves, then the onboarding "You're ready" panel.
SHOTS.push(['home-v2-signup-ready', 'multiplayer-options', { ready: true, ageParams: { m: 4, d: 1, y: 1994 }, next: 'account' }, { account: 'free', age: 'adult', birthday: { y: 1994, m: 4, d: 1 } }]);
// Append-only common narrow panel switcher (Derrick 15:08) IDs 181–182; flat 390x844 only.
SHOTS.push(
  ['home-v2-narrow-search-results', 'home-v2', { panel: 'search' }, { account: 'free' }, searchFixture({ narrowTab: 'results' }), { width: 390, height: 844 }],
  ['home-v2-narrow-preview-workout', 'home-v2-preview', previewParams, previewState('vr', 'flow'),
    `window.__ml.previewV2State.narrowTab = 'workout'; window.__ml.nav.go('home-v2-preview', ${JSON.stringify(previewParams)});`, { width: 390, height: 844 }],
);
// Append-only Settings > Theme (Derrick 16:07, 0.1.4 mockup) ID 183: Winter selected while Aqua is current.
SHOTS.push(['home-v2-theme', 'home-v2-theme', { selected: 'winter-holidays', from: 'home-v2', fromParams: { panel: 'settings' } }, { account: 'free', admin: false, theme: 'frutiger-aqua' }]);
// Append-only webcam out-of-frame prompt (Derrick 16:53) ID 184: calibrated webcam player on Home.
SHOTS.push(['home-v2-frame-prompt', 'home-v2', {}, { account: 'free', input: 'webcam', calibrated: true, outOfFrame: true }, v2Fixture()]);
// Append-only 0.1.4 gameplay HUD, Pause and Between/loading (Derrick 21:37/21:43) IDs 185-188.
// Hold a mode at 24.5 seconds or the 90° left cue at 30.5. Optional canvas checks frame substitution, not playback.
const videoFixture = process.env.BASELINE_VIDEO === '1' ? `{
  const frame = document.createElement('canvas'); frame.width = 320; frame.height = 180;
  const g = frame.getContext('2d'); g.fillStyle = '#007755'; g.fillRect(0, 0, 320, 180);
  window.__mlRun.videoFrame = frame;
}` : '';
const runFixture = "window.__ml.state.prefs.modifiers = { ...(window.__ml.state.prefs.modifiers || {}), lane: '90' }; window.__mlStart('daily');";
SHOTS.push(
  ['home-v2-play-hud', 'play', { id: 'daily' }, { account: 'premium', input: 'vr', calibrated: true }, `${runFixture} ${videoFixture} window.__mlRun.t = ${process.env.BASELINE_MODE === 'turn' ? 30.5 : 24.5}; window.__mlRun.mode = '${process.env.BASELINE_MODE === 'boxing' ? 'boxing' : 'flow'}'; window.__mlRun.feedbackHold = 'Great'; window.__mlRun.feedbackNotes = ${process.env.BASELINE_MODE === 'boxing' ? '[.3,.3,-.3]' : '[-.3,-.3,.3]'};`],
  ['home-v2-pause', 'pause', {}, { account: 'premium', input: 'vr', calibrated: true }, "window.__mlStart('daily', true);"],
  ['home-v2-between-loading', 'between', {}, { account: 'premium', input: 'vr', calibrated: true }, "window.__mlBetweenV2({ phase: 'loading', progress: 0.62, hold: true });"],
  ['home-v2-between-error', 'between', {}, { account: 'premium', input: 'vr', calibrated: true }, "window.__mlBetweenV2({ phase: 'error' });"],
);
// Append-only CREATE / RECORDINGS discussion mockups (Derrick Dec 6 00:30) IDs 189-194.
// New playlist shows a mixed draft (AeroBeat + BeatSaver, Derrick 01:17) when the mix flag is on.
const createFixture = tab => `window.__ml.resetCreateV2(); window.__ml.createV2State.tab = ${JSON.stringify(tab)};${tab === 'new' ? ' if (window.__ml.ALLOW_BEATSAVER_MIX) window.__ml.mixedDraftV2();' : ''} window.__ml.nav.go('home-v2-create', {});`;
const recordingsFixture = (tab, t = 0) => `window.__ml.resetRecordingsV2(); Object.assign(window.__ml.recordingsV2State, { tab: ${JSON.stringify(tab)}, t: ${t} }); window.__ml.nav.go('home-v2-recordings', {});`;
SHOTS.push(
  ...[['playlists', 'playlists'], ['new', 'new'], ['upload', 'upload'], ['dmca', 'dmca']].map(([id, tab]) => [`home-v2-create-${id}`, 'home-v2-create', {}, { account: 'premium' }, createFixture(tab)]),
  ['home-v2-recordings', 'home-v2-recordings', {}, { account: 'premium' }, recordingsFixture('library')],
  ['home-v2-recordings-playback', 'home-v2-recordings', {}, { account: 'premium' }, recordingsFixture('playback', 318)],
);
// Append-only VR legibility republish set (Derrick/C4 Dec 6 00:30–00:47) IDs 195+: the onboarding
// Webcam/VR choice on the standard frame (flat + VR), then flat viewport variants of the onboarding
// choice, Home, Search and Preview at the required republish sizes (continuous fit framing).
const firstRunChoice = { account: 'guest', input: null, calibrated: false, birthday: null, age: null, country: null };
SHOTS.push(['home-v2-onboarding-choice', 'setup', {}, firstRunChoice]);
export const LEGIBILITY_VIEWPORTS = [[360, 780], [768, 1024], [900, 900], [1024, 768], [2560, 1080]];
for (const [width, height] of LEGIBILITY_VIEWPORTS) SHOTS.push(
  [`home-v2-onboarding-choice-${width}x${height}`, 'setup', {}, firstRunChoice, null, { width, height }],
  [`home-v2-home-${width}x${height}`, 'home-v2', {}, { account: 'free' }, v2Fixture(), { width, height }],
  [`home-v2-search-${width}x${height}`, 'home-v2', { panel: 'search' }, { account: 'free' }, searchFixture({ narrowTab: 'results' }), { width, height }],
  [`home-v2-preview-${width}x${height}`, 'home-v2-preview', previewParams, previewState('vr', 'flow'),
    `window.__ml.previewV2State.narrowTab = 'workout'; window.__ml.nav.go('home-v2-preview', ${JSON.stringify(previewParams)});`, { width, height }],
);
// Append-only free-account Playlist preview (Derrick 08:06): Flow/Workout free; Boxing, Mixed and modifiers crowned.
SHOTS.push(['home-v2-preview-free', 'home-v2-preview', previewParams, { ...previewState('vr', 'flow'), account: 'free' }]);
// Append-only Charts package states (Derrick 11:40 items 2–5): Charts BeatSaver with greyed/counted unavailable songs
// and override markers (a per-athlete per-playlist mock store entry), and the per-song editor opened by its row.
const chartsState = (charts, overrides = {}) => ({ ...previewState('vr', 'flow'), handle: 'sam_e#4821',
  prefs: { ...previewState('vr', 'flow').prefs, charts: charts === 'auto' ? 'aerobeat' : charts,
    options: { ...previewState('vr', 'flow').prefs.options, difficulty: charts === 'beatsaver' ? 3 : 'auto' } },
  songOverrides: { 'sam_e#4821': { 'search-1': overrides } } });
// Append-only bottom-nav comparison (Derrick 08:46): Nav A / Nav B on Home with More open, flat + VR.
const navFixture = option => v2Fixture({ navOption: option });
SHOTS.push(['home-v2-nav-a', 'home-v2', {}, { account: 'free' }, navFixture('a')], ['home-v2-nav-b', 'home-v2', {}, { account: 'free' }, navFixture('b')]);
// #291: title only until mockup approval. Reserve retired ID 220 to preserve later capture numbers.
SHOTS.push(['home-v2-avatar', 'home-v2-avatar', { from: 'home-v2', fromParams: { panel: 'settings' } }, { account: 'free', input: 'webcam', calibrated: true }],
  ['home-v2-avatar-icons']);
// Append-only under-13 child accounts with parental consent (plan 2026-12-04 under13; Bead z16y6) IDs 221-225:
// parent email, waiting, all set, the parent's dashboard and the child's Settings with parent-managed locks.
const u13Fixture = (consent, who, route, params = {}, patch = {}) => `Object.assign(window.__ml.homeV2State, { navOption: 'a' }); window.__ml.resetU13();
  Object.assign(window.__ml.u13State, { consent: ${JSON.stringify(consent)}, email: 'parent@example.com' }, ${JSON.stringify(patch)}); Object.assign(window.__ml.u13State.parent, window.__ml.SAMPLE_GRANTS);
  window.__ml.${who === 'parent' ? 'becomeParent()' : `becomeChild(${JSON.stringify(consent === 'none' ? 'none' : consent)})`}; window.__ml.nav.go(${JSON.stringify(route)}, ${JSON.stringify(params)});`;
SHOTS.push(
  ['home-v2-u13-parent-email', 'u13-parent', {}, { account: 'guest', input: 'webcam', calibrated: true }, u13Fixture('none', 'child', 'u13-parent', { email: 'parent@example.com' })],
  ['home-v2-u13-pending', 'u13-pending', {}, { account: 'guest', input: 'webcam', calibrated: true }, u13Fixture('pending', 'child', 'u13-pending')],
  ['home-v2-u13-approved', 'u13-approved', {}, { account: 'free', input: 'webcam', calibrated: true }, u13Fixture('approved', 'child', 'u13-approved')],
  ['home-v2-u13-parent-dashboard', 'u13-parent-dashboard', {}, { account: 'free', input: 'webcam', calibrated: true }, u13Fixture('approved', 'parent', 'u13-parent-dashboard')],
  ['home-v2-u13-child-settings', 'settings-multiplayer', {}, { account: 'free', input: 'webcam', calibrated: true }, u13Fixture('approved', 'child', 'settings-multiplayer', { from: 'home-v2', fromParams: { panel: 'settings' } })],
);
// Append-only common-kit ports (Derrick Dec 6 16:46): screens reachable from Home v2 that used legacy glass.
const legacyPort = (route, params = {}, js = '') => `Object.assign(window.__ml.homeV2State, { navOption: 'a' }); ${js} window.__ml.nav.go(${JSON.stringify(route)}, ${JSON.stringify(params)});`;
const signedV2 = { account: 'free', input: 'webcam', calibrated: true };
SHOTS.push(
  ['home-v2-account', 'account', {}, signedV2, legacyPort('account', { from: 'home-v2', fromParams: { panel: 'home' } })],
  ['home-v2-friends-activity', 'friends', {}, signedV2, legacyPort('friends', { sec: 'activity' })],
  ['home-v2-notifications', 'notifications', {}, signedV2, legacyPort('notifications', {})],
  ['home-v2-privacy', 'privacy', {}, signedV2, legacyPort('privacy', {})],
  ['home-v2-birthday-edit', 'age', {}, signedV2, legacyPort('age', { edit: true, confirm: true, m: 4, d: 1, y: 1994 })],
  ['home-v2-upgrade', 'upgrade', {}, signedV2, legacyPort('upgrade', {})],
  ['home-v2-results', 'results', { played: 4, quit: false }, signedV2, "window.__mlStart('daily', true)"],
  ['home-v2-next-options', 'next-options', { from: 'home-v2', fromParams: { panel: 'settings' } }, signedV2, legacyPort('next-options', { from: 'home-v2', fromParams: { panel: 'settings' } })],
);
// Append-only under-13 decisions (Derrick Dec 6 17:01): parent's Settings > Family (1 and 2 linked children),
// a child's dashboard with read-only permissions and the Kai Family Connect link, and a 14-year-old in Germany
// (mock Kai consent age 16) on the parent step.
const familyFixture = (children, route, params = {}) => `Object.assign(window.__ml.homeV2State, { navOption: 'a' }); window.__ml.resetU13();
  Object.assign(window.__ml.u13State, { consent: 'approved', email: 'parent@example.com' }); Object.assign(window.__ml.u13State.parent, window.__ml.SAMPLE_GRANTS);
  window.__ml.becomeParent(${children}); window.__ml.nav.go(${JSON.stringify(route)}, ${JSON.stringify(params)});`;
const signedFamily = { account: 'free', input: 'webcam', calibrated: true };
SHOTS.push(
  ['home-v2-u13-settings-family', 'home-v2', { panel: 'settings' }, signedFamily, familyFixture(1, 'home-v2', { panel: 'settings' })],
  ['home-v2-u13-family', 'u13-family', {}, signedFamily, familyFixture(2, 'u13-family', { from: 'home-v2', fromParams: { panel: 'settings' } })],
  ['home-v2-u13-dashboard-kai', 'u13-parent-dashboard', {}, signedFamily, familyFixture(2, 'u13-parent-dashboard', { child: 'pip-lark' })],
  ['home-v2-u13-teen-parent', 'u13-parent', {}, { account: 'guest', input: 'webcam', calibrated: true, age: 'teen',
    birthday: { y: new Date().getFullYear() - 15, m: 0, d: 2 }, country: { code: 'DE', name: 'Germany' } }, `window.__ml.resetU13(); window.__ml.nav.go('u13-parent', { email: 'parent@example.de' });`],
);
// Append-only next-release Settings pages re-laid out to the legibility tokens (C4 Dec 7) IDs 238-245:
// Workout options (Comfort tab), Themes, Ghosts (Ghost and Sharing tabs), Form & Record setup and camera
// preview, Recording and private Feedback. 233 keeps its label and now shows the Workout tab.
const nextSettings = { from: 'home-v2', fromParams: { panel: 'settings' } };
const nextPage = (route, js = '', params = {}) => legacyPort(route, { ...nextSettings, ...params }, js);
const formSeed = patch => `Object.assign(window.__ml.nextFormState, structuredClone(window.__mlShotFormSeed), { preview: false, notice: '' }, ${JSON.stringify(patch)});`;
const formOn = { consent: { 'review-owner:front': true, 'review-owner:side': true }, permission: { front: 'Allowed', side: 'Allowed' } };
const signedPro = { account: 'premium', input: 'webcam', calibrated: true };
SHOTS.push(
  ['home-v2-next-options-comfort', 'next-options', nextSettings, signedV2, nextPage('next-options', `Object.assign(window.__ml.state.prefs.modifiers ??= {}, { mirror: false }); Object.assign(window.__ml.nextOptionsState, { phase: 'ready', seated: true, oneHanded: 'left', mode: 'flow' });`, { nkTab: 'comfort' })],
  ['home-v2-next-themes', 'next-themes', nextSettings, signedPro, nextPage('next-themes', `Object.assign(window.__ml.nextSocialState.themes, { tier: 'paid', account: 'fixture-owner', collection: 'ready', earnedThemeIds: ['frutiger-aero', 'winter-holidays', 'new-years'], completedWorkouts: 5, savedThemeId: 'frutiger-aero' });`)],
  ['home-v2-next-ghosts', 'next-ghosts', nextSettings, signedPro, nextPage('next-ghosts', `Object.assign(window.__ml.nextSocialState.ghosts, { tier: 'paid', account: 'fixture-owner', source: 'friend', localBest: true, friend: 'accepted', eligibleCurrentRun: true, busy: false, currentStatus: 'unshared', manage: false });`)],
  ['home-v2-next-ghosts-sharing', 'next-ghosts', nextSettings, signedV2, nextPage('next-ghosts', `Object.assign(window.__ml.nextSocialState.ghosts, { tier: 'free', account: 'fixture-owner', source: 'off', eligibleCurrentRun: true, busy: false, currentStatus: 'unshared', manage: false });`, { nkTab: 'sharing' })],
  ['home-v2-next-form', 'next-form', nextSettings, signedPro, nextPage('next-form', formSeed({ account: 'paid', page: 'setup', side: true, consent: { 'review-owner:front': true }, permission: { front: 'Allowed', side: 'Not requested' } }))],
  ['home-v2-next-form-preview', 'next-form', nextSettings, signedPro, nextPage('next-form', formSeed({ account: 'paid', page: 'setup', side: true, preview: true, ...formOn }))],
  ['home-v2-next-recording', 'next-recording', nextSettings, signedPro, nextPage('next-recording', formSeed({ account: 'paid', ...formOn }) + ` window.__ml.nextFormState.recording = { started: Date.now(), offset: 754, paused: false, gap: false, source: 'camera', views: ['Front', 'Side'], setup: [], compare: false, unavailable: false };`)],
  ['home-v2-next-feedback', 'next-feedback', nextSettings, signedPro, nextPage('next-feedback', formSeed({ account: 'paid', selected: '03', pending: null, view: 'Front', playing: false, deleting: false }))],
);
// Append-only Quest 3 review (Derrick Dec 7 12:22) IDs 246-250: the two-step preshell with VR calibration
// waiting for both grips (no auto-start), the Create Account Birthday with Back/Next only (no confirm step),
// Happy Birthday, Create Account Handle with its ceremony tracker, and the preshell Camera choice tracker.
const accountBirthday = { account: 'free', input: 'webcam', calibrated: true, age: 'adult', birthday: { y: 1994, m: 4, d: 1 }, country: null };
SHOTS.push(
  ['home-v2-calibrate-vr-grips', 'tpose', {}, { ...firstRunChoice, input: 'vr' }],
  ['home-v2-account-birthday', 'age', { m: 4, d: 1, y: 1994 }, { ...accountBirthday, birthday: null }],
  ['home-v2-happy-birthday', 'birthday-hello', { ageParams: { m: 4, d: 1, y: 1994 } }, accountBirthday],
  ['home-v2-account-handle', 'handle', { name: 'tidal_fox' }, { account: 'free', input: 'webcam', calibrated: true }],
  ['home-v2-preshell-calibrate-webcam', 'tpose', {}, { ...firstRunChoice, input: 'webcam' }],
);
// Append-only Quest 3 review items 10/13/16 (Derrick Dec 7 12:22) IDs 251-255: Country search for an alias ("uk"),
// You're ready with Continue in the bottom-right nav slot, the webcam permission step (Allow as Next), Waiting for
// your parent (Check as Next) and Home with all seven bottom-nav sections (no More). Multiplayer copy (item 11)
// shows in the existing 159/161 states.
SHOTS.push(
  ['home-v2-country-alias', 'country', { ageParams: { m: 4, d: 1, y: 1994 }, next: 'account', query: 'uk', code: 'GB' }, { account: 'free', age: 'adult', birthday: { y: 1994, m: 4, d: 1 }, country: null }],
  ['home-v2-ready-continue', 'multiplayer-options', { ready: true, ageParams: { m: 4, d: 1, y: 1994 }, next: 'account' }, { account: 'free', age: 'adult', birthday: { y: 1994, m: 4, d: 1 } }],
  ['home-v2-camera-allow', 'setup-webcam', {}, { ...firstRunChoice, input: 'webcam' }],
  ['home-v2-u13-pending-check', 'u13-pending', {}, { account: 'guest', input: 'webcam', calibrated: true }, u13Fixture('pending', 'child', 'u13-pending')],
  ['home-v2-nav-seven', 'home-v2', {}, { account: 'free' }, v2Fixture({ navOption: 'a' })],
);
// Append-only Derrick Dec 7 18:46: live-camera framing (Chromium's fake camera stands in for a webcam), Pause >
// Recalibrate with the large "Hold your arms out" status, and the Preview's named difficulty (Expert+).
SHOTS.push(
  ['home-v2-camera-framing', 'setup-webcam', { step: 'framing' }, { ...firstRunChoice, input: 'webcam' }],
  ['home-v2-pause-calibration', 'pause-calibration', {}, { account: 'premium', input: 'webcam', calibrated: true }, "window.__mlStart('daily', true); window.__ml.nav.go('pause-calibration', {}, {});"],
  ['home-v2-preview-expert-plus-vr', 'home-v2-preview', previewParams, { ...previewState('vr', 'flow'), prefs: { ...previewState('vr', 'flow').prefs, options: { ...previewState('vr', 'flow').prefs.options, difficulty: 5 } } }],
);
// Append-only layout rules (Derrick Dec 7 18:46: live resize, panels between the bars, lists that fill their
// panel and hide chevrons when everything fits): Home, Search, Preview and Settings at 1280x800 and 390x844
// (2560x1080 and VR reuse the sizes above: home-v2-*-2560x1080, and the flat+VR home-v2-nav-seven, -search-genre,
// -preview-default and -settings states).
for (const [width, height] of [[1280, 800], [390, 844]]) SHOTS.push(
  [`home-v2-layout-home-${width}x${height}`, 'home-v2', {}, { account: 'free' }, v2Fixture(), { width, height }],
  [`home-v2-layout-search-${width}x${height}`, 'home-v2', { panel: 'search' }, { account: 'free' }, searchFixture({ narrowTab: 'results' }), { width, height }],
  [`home-v2-layout-preview-${width}x${height}`, 'home-v2-preview', previewParams, previewState('vr', 'flow'),
    `window.__ml.previewV2State.narrowTab = 'modifiers'; window.__ml.nav.go('home-v2-preview', ${JSON.stringify(previewParams)});`, { width, height }],
  [`home-v2-layout-settings-${width}x${height}`, 'home-v2', {}, { account: 'free' }, v2Fixture({ panel: 'settings' }), { width, height }],
);
SHOTS.push(['home-v2-layout-settings-2560x1080', 'home-v2', {}, { account: 'free' }, v2Fixture({ panel: 'settings' }), { width: 2560, height: 1080 }]);
// Append-only: the kit toggle's off/locked tracks (kit a61814d) on the Light palette, beside dark 160/161/225.
SHOTS.push(
  ['home-v2-light-signup-multiplayer-teen', 'multiplayer-options', { draft: { presence: false, movement: false, friendsCanJoin: false, voice: false }, next: 'account' }, { account: 'free', age: 'teen', birthday: { y: 2011, m: 4, d: 1 }, palette: 'light' }],
  ['home-v2-light-settings-multiplayer', 'settings-multiplayer', { draft: { presence: true, movement: false, friendsCanJoin: true, voice: false }, from: 'home-v2', fromParams: { panel: 'settings' } }, { account: 'free', age: 'adult', birthday: { y: 1994, m: 4, d: 1 }, palette: 'light' }],
  ['home-v2-light-u13-child-settings', 'settings-multiplayer', {}, { account: 'free', input: 'webcam', calibrated: true, palette: 'light' }, u13Fixture('approved', 'child', 'settings-multiplayer', { from: 'home-v2', fromParams: { panel: 'settings' } })],
);
// Append-only Charts states (chartsState above): pushed last so every earlier capture ID stays unchanged (IDs are positions).
SHOTS.push(['home-v2-preview-charts-beatsaver', 'home-v2-preview', previewParams, chartsState('beatsaver', { 1: { skipped: true }, 2: { difficulty: 4 } })],
  ['home-v2-preview-song-editor', 'home-v2-preview', previewParams, chartsState('auto', { 0: { skipped: true, difficulty: 2 } })]);
// Append-only, last (after Light 268-270 and Charts 271-272; IDs are list positions) Derrick Dec 8 items 2/3/8: wide Home columns (1920x1080, 2560x1080; 1280x800 above), and the playlist
// hover card under a genuine pointer (flat) / controller ray (VR) resting on a tile.
SHOTS.push(
  ['home-v2-layout-home-1920x1080', 'home-v2', {}, { account: 'free' }, v2Fixture(), { width: 1920, height: 1080 }],
  ['home-v2-layout-home-2560x1080', 'home-v2', {}, { account: 'free' }, v2Fixture(), { width: 2560, height: 1080 }],
  ['home-v2-playlist-hover', 'home-v2', {}, { account: 'free' }, v2Fixture()],
);
// Append-only kit pin 8c93bfb: scroll peeks at both edges of a mid-scrolled row and Friends list, and a header
// tooltip (opens below the top bar) under a genuine pointer hover.
SHOTS.push(
  ['home-v2-scroll-peek', 'home-v2', {}, { account: 'free' }, v2Fixture()],
  ['home-v2-header-tip', 'home-v2', {}, { account: 'free' }, v2Fixture()],
);
// Append-only Derrick Dec 9 08:55: Mirror and Playback Speed are Preview MODIFIERS (Mirror On, Speed 1.25×), the
// Modifiers list paged to its end through the real chevron (wide) and the phone Modifiers tab.
const mirrorSpeedState = { ...previewState('vr', 'flow'), prefs: { ...previewState('vr', 'flow').prefs,
  modifiers: { ...previewState('vr', 'flow').prefs.modifiers, mirror: true, speed: 1.25 } } };
SHOTS.push(
  ['home-v2-preview-mirror-speed', 'home-v2-preview', previewParams, mirrorSpeedState],
  ['home-v2-preview-mirror-speed-phone', 'home-v2-preview', previewParams, mirrorSpeedState,
    `window.__ml.previewV2State.narrowTab = 'modifiers'; window.__ml.nav.go('home-v2-preview', ${JSON.stringify(previewParams)});`, { width: 390, height: 844 }],
);
// Append-only Derrick Dec 9 09:31: a guest's Modifiers list paged to its end: Knee strikes, Mirror and Playback Speed all
// locked under the crown, Knee strikes OFF.
SHOTS.push(['home-v2-preview-modifiers-guest', 'home-v2-preview', previewParams, { ...previewState('vr', 'flow'), account: 'guest' }]);
// Append-only Derrick 13:34: the top of a guest's Modifiers list: One-handed and Seated FREE (no crown) first, the Pro
// rows locked after them.
SHOTS.push(['home-v2-preview-modifiers-guest-top', 'home-v2-preview', previewParams, { ...previewState('vr', 'flow'), account: 'guest' }]);
// Append-only Derrick Dec 9 11:13 + 11:34: the preshell body-tracking view (shared Calibration presenter, view 'tracking')
// after camera permission: loading with real progress, loading with unknown size (spinning segment), ready with soft
// framing info, and a failed load with Retry; flat (+VR) and phone. A test-only canvas camera stands in for a webcam
// (tools/tracking-checks.mjs FAKE_CAMERA); the mock load is pinned with __mlTracking.holdTracking (fixture, not proof).
const { FAKE_CAMERA } = await import('./tracking-checks.mjs');
const trackingFixture = (state, progress = null) => `if (!window.__mlFakeCameraInstalled) { (0, eval)(${JSON.stringify(FAKE_CAMERA)}); window.__mlFakeCameraInstalled = true; }
  window.__mlFakeCamera = true; window.__mlTracking.setTrackingInFrame(true); window.__mlTracking.holdTracking(${JSON.stringify(state)}, ${JSON.stringify(progress)});
  window.__ml.nav.go('setup-tracking', {});`;
// Tracking is a flat/webcam/mobile view (kit contract), so these are flat-only (explicit 1600x1000), no VR mirror.
for (const [suffix, viewport] of [['', { width: 1600, height: 1000 }], ['-phone', { width: 390, height: 844 }]]) SHOTS.push(
  [`home-v2-tracking-loading${suffix}`, 'setup-tracking', {}, { ...firstRunChoice, input: 'webcam' }, trackingFixture('loading', 0.62), viewport],
  [`home-v2-tracking-indeterminate${suffix}`, 'setup-tracking', {}, { ...firstRunChoice, input: 'webcam' }, trackingFixture('loading', null), viewport],
  [`home-v2-tracking-ready${suffix}`, 'setup-tracking', {}, { ...firstRunChoice, input: 'webcam' }, trackingFixture('ready'), viewport],
  [`home-v2-tracking-error${suffix}`, 'setup-tracking', {}, { ...firstRunChoice, input: 'webcam' }, trackingFixture('error'), viewport],
);
// Append-only Derrick Dec 9 14:21/14:28: Settings > Camera Menu Controls (kit shared single-choice body) at the host
// default, Two-Hand Hold selected (flat + VR).
SHOTS.push(['home-v2-settings-camera-controls', 'home-v2-camera-controls', { from: 'home-v2', fromParams: { panel: 'settings' } }, { account: 'free' },
  "delete window.__ml.state.prefs.cameraControls; window.__ml.nav.go('home-v2-camera-controls', { from: 'home-v2', fromParams: { panel: 'settings' } });"]);
// Append-only Dec 10: Between READY (shared Between presenter, VR fit kit 19da28f1): the next song loaded, Start now enabled,
// the countdown held (fixture, not proof).
SHOTS.push(['home-v2-between-ready', 'between', {}, { account: 'premium', input: 'vr', calibrated: true }, "window.__mlBetweenV2({ phase: 'ready', progress: 1, hold: true });"]);
// Append-only Dec 10: Setup bodies on the kit's shared Setup presenter (createSetupScreen): blocked camera, VR setup,
// live framing with the test-only canvas camera (FAKE_CAMERA; the Spark browser has no fake-media device) flat/VR and
// 390x844, and the Settings re-entry body Allow camera action (fixture, not proof).
const liveCameraFixture = (params) => `if (!window.__mlFakeCameraInstalled) { (0, eval)(${JSON.stringify(FAKE_CAMERA)}); window.__mlFakeCameraInstalled = true; }
  window.__mlFakeCamera = true; window.__ml.nav.go('setup-webcam', ${JSON.stringify(params)});`;
SHOTS.push(
  ['home-v2-camera-blocked', 'setup-webcam', { step: 'blocked' }, { ...firstRunChoice, input: 'webcam' }],
  ['home-v2-setup-vr', 'setup-vr', {}, { ...firstRunChoice, input: 'vr' }],
  ['home-v2-camera-framing-live', 'setup-webcam', { step: 'framing' }, { ...firstRunChoice, input: 'webcam' }, liveCameraFixture({ step: 'framing' })],
  ['home-v2-camera-framing-live-phone', 'setup-webcam', { step: 'framing' }, { ...firstRunChoice, input: 'webcam' }, liveCameraFixture({ step: 'framing' }), { width: 390, height: 844 }],
  ['home-v2-settings-camera-allow', 'setup-webcam', { from: 'home-v2', fromParams: { panel: 'settings' } }, { account: 'free' }],
);
// Append-only Dec 10: the under-13 / family bodies on the kit presenters (parent email, consent status, approved, child
// options, parent dashboard, Family list/confirmation): the states without a gallery image yet (expired, declined,
// withdraw confirmation, a withdrawn dashboard) flat + VR, and the 390x844 phone composition of each (the dashboard's
// Features and Data tabs reached through the kit's own tab controls). Fixtures, not proof.
const u13Phone = { width: 390, height: 844 };
const u13Child = { account: 'guest', input: 'webcam', calibrated: true }, u13Signed = { account: 'free', input: 'webcam', calibrated: true };
const settingsFrom = { from: 'home-v2', fromParams: { panel: 'settings' } };
SHOTS.push(
  ['home-v2-u13-expired', 'u13-pending', {}, u13Child, u13Fixture('expired', 'child', 'u13-pending')],
  ['home-v2-u13-declined', 'u13-pending', {}, u13Child, u13Fixture('declined', 'child', 'u13-pending', {}, { email: '' })],
  ['home-v2-u13-withdraw-confirm', 'u13-parent-confirm', {}, signedFamily, familyFixture(1, 'u13-parent-confirm', { action: 'withdraw', child: 'tidal-fox' })],
  ['home-v2-u13-dashboard-withdrawn', 'u13-parent-dashboard', {}, signedFamily, familyFixture(1, 'u13-parent-dashboard', { child: 'tidal-fox' }) + ` window.__ml.u13State.consent = 'withdrawn'; for (const k of Object.keys(window.__ml.u13State.parent)) window.__ml.u13State.parent[k] = false; window.__ml.nav.refresh();`],
  ['home-v2-u13-parent-email-phone', 'u13-parent', {}, u13Child, u13Fixture('none', 'child', 'u13-parent', { email: 'parent@example.com' }), u13Phone],
  ['home-v2-u13-pending-phone', 'u13-pending', {}, u13Child, u13Fixture('pending', 'child', 'u13-pending'), u13Phone],
  ['home-v2-u13-approved-phone', 'u13-approved', {}, u13Signed, u13Fixture('approved', 'child', 'u13-approved'), u13Phone],
  ['home-v2-u13-child-settings-phone', 'settings-multiplayer', {}, u13Signed, u13Fixture('approved', 'child', 'settings-multiplayer', settingsFrom), u13Phone],
  ['home-v2-u13-family-phone', 'u13-family', {}, signedFamily, familyFixture(2, 'u13-family', settingsFrom), u13Phone],
  ['home-v2-u13-dashboard-child-phone', 'u13-parent-dashboard', {}, signedFamily, familyFixture(1, 'u13-parent-dashboard', { child: 'tidal-fox' }), u13Phone],
  ['home-v2-u13-dashboard-features-phone', 'u13-parent-dashboard', {}, signedFamily, familyFixture(1, 'u13-parent-dashboard', { child: 'tidal-fox' }), u13Phone],
  ['home-v2-u13-dashboard-data-phone', 'u13-parent-dashboard', {}, signedFamily, familyFixture(1, 'u13-parent-dashboard', { child: 'tidal-fox' }), u13Phone],
);
// Append-only Dec 10: Create New playlist and Recordings on the kit's shared Create / Recordings presenters, and the
// under-consent guest notice on the kit Age Notice: the Recordings delete confirmation flat + VR, and the 390x844 phone
// composition of each (fixtures, not proof).
const adoptPhone = { width: 390, height: 844 };
SHOTS.push(
  ['home-v2-recordings-delete-confirm', 'home-v2-recordings', {}, { account: 'premium' }, recordingsFixture('library') + ' window.__ml.recordingsV2State.confirm = true; window.__ml.nav.refresh();'],
  ['home-v2-create-new-phone', 'home-v2-create', {}, { account: 'premium' }, createFixture('new'), adoptPhone],
  ['home-v2-recordings-phone', 'home-v2-recordings', {}, { account: 'premium' }, recordingsFixture('library'), adoptPhone],
  ['home-v2-recordings-playback-phone', 'home-v2-recordings', {}, { account: 'premium' }, recordingsFixture('playback', 318), adoptPhone],
  ['home-v2-birthday-under13-guest-phone', 'age', { result: 'under13' }, { account: 'guest' }, undefined, adoptPhone],
);
// Append-only Dec11: observed crown/word-wrap regression and changed phone calibration art.
SHOTS.push(
  ['home-v2-preview-locked-off', 'home-v2-preview', previewParams, { ...previewState('vr', 'flow'), account: 'free' }],
  ['home-v2-narrow-preview-locked-off', 'home-v2-preview', previewParams, { ...previewState('vr', 'flow'), account: 'free' },
    `window.__ml.previewV2State.narrowTab = 'workout'; window.__ml.nav.go('home-v2-preview', ${JSON.stringify(previewParams)});`, adoptPhone],
  ['home-v2-narrow-calibrate-vr', 'home-v2-calibration', settingsFrom, { account: 'free', input: 'vr', calibrated: true }, undefined, adoptPhone],
);
SHOTS.push(['mouse-workout-toast', 'home-v2-preview', previewParams, { ...previewState('mouse', 'flow'), account: 'guest', calibrated: false }, undefined, { width: 1600, height: 1000 }]);
const ALL = SHOTS.map(([l]) => l);
const RETIRED = /^home-v2-(narrow-(pan|rotate)-|avatar-icons$)/;
SHOTS.splice(0, SHOTS.length, ...SHOTS.filter(([l]) => !RETIRED.test(l) && (!homeV2Only || l.startsWith('home-v2-')) && (!nextReleaseOnly || l.startsWith('next-')) && (!only.length || only.includes(l))));
if (!SHOTS.length) throw new Error('No matching capture states');
// Legacy labels must NEVER silently capture the replacement Home/Settings.
// Explicit next-* routes work without review mode, so mixed/full passes remove
// the query alias. /home-round5/ forces aliases in source and has no bypass:
// reject legacy Home/Settings there rather than relabel different content.
const captureUrl = new URL(url);
if (SHOTS.some(([, screen]) => ['home', 'settings'].includes(screen))) {
  if (captureUrl.pathname.includes('/home-round5/')) {
    server?.close();
    throw new Error('Legacy Home/Settings require a non-/home-round5/ URL; use --next-release-only for this public route.');
  }
  if (captureUrl.searchParams.get('review') === 'next') captureUrl.searchParams.delete('review');
} else if (!arg && nextReleaseOnly) captureUrl.searchParams.set('review', 'next');
url = captureUrl.href;
// Inspect affected designs early without skipping baseline states or changing stable image IDs.
if (newFirst) SHOTS.sort((a, b) => Number(ALL.indexOf(a[0]) < 72) - Number(ALL.indexOf(b[0]) < 72));

const browser = process.env.BROWSER_WS
  ? await pw.chromium.connect(process.env.BROWSER_WS)
  // Chromium's fake camera (a moving test pattern) gives the framing picture a real MediaStream.
  : await pw.chromium.launch({ args: [...GPU_ARGS, '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
let activeContext = null;
const errors = [];
async function open(xr) {
  if (activeContext) throw new Error('Close the preceding context before opening another');
  const context = await browser.newContext({ viewport: xr ? { width: 1280, height: 800 } : { width: 1600, height: 1000 } });
  activeContext = context;
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__mlShotText = new WeakMap();
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function(text, ...args) {
      const rows = window.__mlShotText.get(this.canvas) || [];
      rows.push(String(text)); window.__mlShotText.set(this.canvas, rows);
      return fillText.call(this, text, ...args);
    };
  });
  page.on('pageerror', (e) => errors.push(`${xr ? 'vr' : 'flat'}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${xr ? 'vr' : 'flat'}: ${m.text()} @ ${m.location().url || '(unknown resource URL)'}`); });
  if (xr) await page.addInitScript({ content: readFileSync(iwerPath, 'utf8') + `
    ;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
  await page.evaluate(() => {
    if (window.__ml.nextFormState) window.__mlShotFormSeed = structuredClone(window.__ml.nextFormState);
    if (location.pathname.includes('/home-v2/') || new URLSearchParams(location.search).get('review') === 'home-v2') {
      // Mode glyph/action changes with selected input/XR; its root is invariant.
      const keys = ['v2-top-bar', 'v2-utility-mode', 'v2-utility-calibrate', 'v2-utility-sound', ...['home', 'search', 'settings', 'create', 'more'].map(n => `v2-nav-${n}`)];
      // More is an overflow fallback (kit f831c22; Quest 3 item 16): nav keys present depend on what fits.
      window.__mlShotBars = keys.filter(key => !key.startsWith('v2-nav-') || [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === key)).map(key => {
        const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
        if (!i) throw new Error(`Missing shared bar item: ${key}`);
        return { key, id: i.id, root: i.root };
      });
    }
  });
  return page;
}
// Scrolled anchors: [chevron key, presses] run through the real native control after the
// screen settles, each tween landing before the next press. A chevron that is absent,
// hidden (the list fits, rule 5) or disabled at rest (at its limit) stops that list's
// presses, as the former fixture offsets clamped; the capture validators check identities.
const SCROLL_PRESSES = {
  'home-v2-activity': [['v2-activity-down', 1]],
  'home-v2-two-rows-lower': [['v2-rows-down', 1]],
  'home-v2-friends-scrolled': [['v2-friends-down', 2]],
  'home-v2-activity-scrolled': [['v2-activity-down', 3]],
  'home-v2-scroll-peek': [['v2-row-next-0', 2], ['v2-row-next-1', 1], ['v2-friends-down', 1]],
  // 'end': the Modifiers rows are variable-height, so a fixed count can stop mid-list. Press until the native Down
  // chevron is disabled at rest (verified end of list), at most END_PRESS_CAP presses; the log records the result.
  // The third field names the list's row keys (prefix), used to measure the final offset.
  'home-v2-preview-mirror-speed': [['preview-modifiers-down', 'end', 'preview-mod-']],
  'home-v2-preview-mirror-speed-phone': [['preview-modifiers-down', 'end', 'preview-mod-']],
  'home-v2-preview-modifiers-guest': [['preview-modifiers-down', 'end', 'preview-mod-']],
};
const END_PRESS_CAP = 12;
async function scrollPresses(page, label, presses = SCROLL_PRESSES, mode = '') {
  for (const [key, count, rowPrefix] of presses[label] ?? []) {
    const toEnd = count === 'end';
    // The list's scroll offset, read from a row the list moves: its design y now vs. at the start (px scrolled).
    const rowY = row => page.evaluate(([prefix, row]) => {
      const rows = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && i.key?.startsWith(prefix));
      const it = row ? rows.find(i => i.key === row) : rows[0];
      return it ? { key: it.key, y: it.y } : null;
    }, [rowPrefix, row]);
    const first = toEnd ? await rowY() : null;
    let pressed = 0;
    for (; pressed < (toEnd ? END_PRESS_CAP : count); pressed++) {
      await page.waitForFunction(() => !window.__ml.scrollBusy(), null, { timeout: 5000 });
      const ready = await page.evaluate(key => {
        const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
        return Boolean(it?.target && !it.hidden && !it.disabled);
      }, key);
      if (!ready) break;
      if (!await page.evaluate(key => window.__ml.select(key), key)) throw new Error(`Scroll control unavailable: ${key} (${label})`);
      // Kit scroll tween is 300 ms; then wait until no shared part has moved for a frame window.
      await page.waitForTimeout(350);
      await page.waitForFunction(() => !window.__ml.scrollBusy(), null, { timeout: 5000 });
    }
    if (!toEnd) continue;
    // Verified end: at rest the Down chevron exists, shows and is disabled (the kit disables it at the list limit).
    await page.waitForTimeout(100);
    const down = await page.evaluate(key => {
      const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
      return it ? { hidden: Boolean(it.hidden), disabled: Boolean(it.disabled || it.target?.disabled) } : null;
    }, key);
    const last = first && await rowY(first.key), offset = first && last ? Math.round(first.y - last.y) : null;
    console.log(`  scroll ${label} ${mode}: ${key} pressed ${pressed}, offset ${offset ?? '?'} px (${first?.key ?? 'no row'}), down ${down ? down.hidden ? 'hidden' : down.disabled ? 'disabled' : 'ENABLED' : 'absent'}`);
    // Preview's merged eight-row Modifiers list can fit without any chevrons (notably phones).
    // Absence alone is not an end condition: prove the complete expected list is actually visible
    // inside its real clip viewport, and that viewport is inside its rendered owning panel.
    let fitted = null;
    if (!down && key === 'preview-modifiers-down' && rowPrefix === 'preview-mod-' && pressed === 0 && offset === 0) {
      fitted = await page.evaluate(() => {
        const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing);
        const expected = ['onehanded', 'seated', 'lane', 'obstacles', 'nobombs', 'knees', 'mirror', 'speed'];
        const modelIds = window.__ml.previewV2Model()?.modifiers.map(m => m.id);
        const panel = live.find(i => i.key === 'preview-modifiers');
        const rect = i => ({ x: i.x - i.w / 2, y: i.y - i.h / 2, w: i.w, h: i.h });
        const valid = r => r && [r.x, r.y, r.w, r.h].every(Number.isFinite) && r.w > 0 && r.h > 0;
        const contains = (outer, inner) => valid(outer) && valid(inner) && inner.x >= outer.x - .01 && inner.y >= outer.y - .01
          && inner.x + inner.w <= outer.x + outer.w + .01 && inner.y + inner.h <= outer.y + outer.h + .01;
        const visible = i => i && !i.hidden && i.root.enabled && i.show >= .99 && i.want === 1;
        const rows = expected.map(id => live.find(i => i.key === `preview-mod-${id}`));
        const viewport = rows[0]?.scrollViewports?.[0];
        const parts = live.filter(i => i.key?.startsWith('preview-mod-') && i.scrollViewports?.length);
        const sameViewport = v => valid(v) && valid(viewport) && ['x', 'y', 'w', 'h'].every(k => Math.abs(v[k] - viewport[k]) < .01);
        const fits = JSON.stringify(modelIds) === JSON.stringify(expected) && visible(panel) && contains(rect(panel), viewport)
          && !live.some(i => /^preview-modifiers-(up|down)$/.test(i.key))
          && rows.every(i => visible(i) && i.target && contains(viewport, rect(i))) && parts.length >= expected.length
          && parts.every(i => visible(i) && i.scrollViewports.length === 1 && sameViewport(i.scrollViewports[0]) && contains(viewport, rect(i)));
        return { fits, modelIds, viewport, panel: panel && rect(panel), rows: rows.map(i => i && ({ key: i.key, hidden: i.hidden, bounds: rect(i) })) };
      });
      console.log(`  fit ${label} ${mode}: ${JSON.stringify(fitted)}`);
    }
    if ((!down || down.hidden || !down.disabled) && !fitted?.fits)
      throw new Error(`Scroll did not reach the verified end: ${key} (${label} ${mode}) after ${pressed} presses: ${JSON.stringify({ down, fitted })}`);
  }
  if (presses[label]) await page.waitForTimeout(100);
}
// Pre-capture presses through real native controls (state the shared screens keep local, e.g. the open song editor).
const OPEN_PRESSES = { 'home-v2-preview-song-editor': ['preview-song-0'],
  'home-v2-u13-dashboard-features-phone': ['u13-dash-tab-perms'], 'home-v2-u13-dashboard-data-phone': ['u13-dash-tab-data'] };
async function openPresses(page, label) {
  if (label === 'home-v2-preview-song-editor' || label === 'home-v2-narrow-preview-workout') {
    const narrow = await page.evaluate(() => window.__ml.isNarrow());
    // The composite playlist header may scroll with the songs. Reach controls through
    // its real chevrons, never by replacing presenter-local offsets or model facts.
    const press = async (key, arrow = 'preview-songs-down') => {
      for (let n = 0; n <= END_PRESS_CAP; n++) {
        await page.waitForFunction(() => !window.__ml.scrollBusy(), null, { timeout: 5000 });
        const ready = await page.evaluate(key => [...window.__ml.kit.items].some(i => i.alive && !i.removing
          && i.key === key && i.target && !i.target.disabled && !i.hidden && !i.disabled && i.show >= .99), key);
        if (ready) {
          if (!await page.evaluate(key => window.__ml.select(key), key)) throw new Error(`Preview control unavailable: ${key}`);
          await page.waitForFunction(() => window.__ml.settled(), null, { timeout: 5000 });
          await page.waitForTimeout(150); return;
        }
        if (n === END_PRESS_CAP || !await page.evaluate(key => window.__ml.select(key), arrow))
          throw new Error(`Preview control unreachable: ${key} (${label})`);
        await page.waitForTimeout(350);
      }
    };
    // Theme belongs to Modifiers, which narrow Workout/Playlist intentionally do
    // not mount. Verify that owner first; don't invent a persistent Workout child.
    const checkThemeOwner = async () => {
      const facts = await page.evaluate(() => {
        const ml = window.__ml, theme = ml.previewV2Model().theme;
        const expected = Boolean(theme && theme.available !== false && theme.name?.trim());
        const live = [...ml.kit.items].filter(i => i.alive && !i.removing), items = live.filter(i => i.key === 'preview-theme');
        const owner = live.find(i => i.key === 'preview-modifiers' && i.kind === 'panel'), v = items[0]?.scrollViewports?.[0];
        const inModifiers = Boolean(owner && v && v.x >= owner.x - owner.w / 2 && v.x + v.w <= owner.x + owner.w / 2
          && v.y >= owner.y - owner.h / 2 && v.y + v.h <= owner.y + owner.h / 2);
        return { expected, count: items.length, inModifiers };
      });
      if (facts.expected ? facts.count !== 1 || !facts.inModifiers : facts.count !== 0)
        throw new Error(`Preview Theme ownership/availability mismatch: ${JSON.stringify(facts)}`);
    };
    if (narrow) { await press('preview-tab-modifiers'); await checkThemeOwner(); await press('preview-tab-workout'); }
    else await checkThemeOwner();
    await page.evaluate(() => {
      const theme = window.__ml.previewV2Model().theme, available = Boolean(theme && theme.available !== false && theme.name?.trim());
      const keys = ['preview-workout', 'preview-mode-flow', 'preview-difficulty', 'preview-charts', 'preview-progress',
        ...(window.__ml.isNarrow() ? [] : ['preview-modifiers', 'preview-playlist', ...(available ? ['preview-theme'] : [])])];
      window.__mlShotPreviewParts = keys.map(key => {
        const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
        if (!it) throw new Error(`Missing Preview baseline: ${key}`);
        return { it, root: it.root, x: it.x, y: it.y, w: it.w, h: it.h };
      });
    });
    const check = async (overlay = null) => {
      const valid = await page.evaluate(overlay => {
        const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing);
        const panel = key => live.find(i => i.key === key && i.kind === 'panel');
        const baseline = window.__mlShotPreviewParts;
        const center = baseline.find(({ it }) => it.key === 'preview-workout');
        const theme = window.__ml.previewV2Model().theme;
        const themeMounted = !window.__ml.isNarrow() && Boolean(theme && theme.available !== false && theme.name?.trim());
        return live.filter(i => i.key === 'preview-theme').length === (themeMounted ? 1 : 0)
          && baseline.every(({ it, root }) => live.includes(it) && it.root === root)
          && Boolean(center.it.hidden) === Boolean(overlay)
          && (!overlay || (() => { const p = panel(overlay); return p && !p.hidden && ['x', 'y', 'w', 'h'].every(k => p[k] === center[k]); })())
          && (overlay !== 'preview-description' || live.some(i => i.key === 'preview-description-copy-text'))
          && (overlay !== 'preview-report' || (() => {
            const options = window.__ml.previewV2Model()?.playlist.reportOptions;
            return options?.length > 0 && options.every(option => live.some(i => i.key === `preview-report-option-${option.id}`));
          })())
          && (window.__ml.isNarrow() ? (overlay ? !live.some(i => !i.hidden && (i.switcherTab || ['preview-modifiers', 'preview-playlist'].includes(i.key)))
            : !center.it.hidden && live.some(i => i.key === 'preview-tab-workout' && !i.hidden))
            : ['preview-modifiers', 'preview-playlist'].every(key => !panel(key)?.hidden))
          // preview-report is ALSO the playlist toolbar plate; only kind:panel is an overlay.
          && ['preview-description', 'preview-report', 'preview-song-editor'].every(key => key === overlay || !panel(key));
      }, overlay);
      if (!valid) throw new Error(`Preview center lifecycle mismatch: ${overlay ?? 'Settings'}`);
    };
    if (narrow) await press('preview-tab-playlist');
    await press('preview-playlist-description'); await check('preview-description');
    await press('preview-overlay-close'); await check();
    if (narrow) await press('preview-tab-playlist');
    await press('preview-report', 'preview-songs-up'); await check('preview-report');
    await press('preview-overlay-close'); await check();
    if (narrow) await press('preview-tab-playlist');
    await press('preview-song-0'); await check('preview-song-editor');
    const description = await page.evaluate(() => { const p = window.__ml.previewV2Model()?.playlist;
      return p?.id === 'search-1' && p.songs[0]?.id === '0' ? p.songs[0].description : null; });
    if (typeof description !== 'string' || !description.trim()) throw new Error('Required search-1 first-song description fixture missing; not exercised/accepted');
    await press('preview-song-description', 'preview-editor-up'); await check('preview-description');
    const fullDescription = await page.evaluate(() => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-description-copy-text');
      return i ? (window.__mlShotText.get(i.canvas) ?? []).join(' ') : null; });
    if (fullDescription !== description) throw new Error('Required search-1 native song Read More does not draw its full supplied description');
    await press('preview-overlay-close'); await check('preview-song-editor');
    await press('preview-song-report', 'preview-editor-up'); await check('preview-report');
    await press('preview-overlay-close'); await check('preview-song-editor');
    await press('preview-song-close'); await check();
    if (label === 'home-v2-preview-song-editor') { await press('preview-song-0'); await check('preview-song-editor'); }
    return; // Keep the existing editor/phone Settings images and IDs; no intermediate captures.
  }
  for (const key of OPEN_PRESSES[label] ?? []) {
    await page.waitForFunction(key => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === key && i.target && !i.hidden && !i.disabled && i.show >= 1), key, { timeout: 5000 });
    if (!await page.evaluate(key => window.__ml.select(key), key)) throw new Error(`Control unavailable: ${key} (${label})`);
    await page.waitForFunction(() => window.__ml.settled(), null, { timeout: 5000 });
    await page.waitForTimeout(150);
  }
}
const jpg = (png, dst, extra = []) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', png, ...extra, '-q:v', '3', dst]);
let rayAimed = false;
async function show(page, [label, screen, params, patch, js]) {
  if (rayAimed) { await page.evaluate(() => window.__xrDevice?.controllers.right.quaternion.set(0, 1, 0, 0)); await page.mouse.move(-10, -10); rayAimed = false; }
  await page.evaluate(([screen, params, patch, js]) => {
    const ml = window.__ml;
    // Standalone menu captures must finish the preceding workout fixture through its
    // real Results screen. Generic nav alone does not retire the mock highway.
    const runScreens = ['play', 'pause', 'pause-calibration', 'between', 'confirm'];
    if (runScreens.includes(ml.nav.current) && !runScreens.includes(screen) && screen !== 'results')
      ml.nav.go('results', { played: 0, quit: true });
    // Colours default to Dark; light-* states select Light through the same Demo hook.
    if (ml.palette.name !== (patch.palette ?? 'dark')) ml.applyPalette(patch.palette ?? 'dark');
    const { palette: _palette, ...statePatch } = patch;
    // The out-of-frame review flag belongs only to the state that asks for it.
    Object.assign(ml.state, { outOfFrame: false }, statePatch); ml.state.chrome.rebuild();
    // Every standalone anchor owns its footer origin, never the previous Lobby.
    // Home fixtures may then select their explicit panel in setup JS.
    ml.homeV2State.panel = screen === 'weekly-goal' ? (params.edit ? 'settings' : 'home')
      : screen.startsWith('settings') || ['home-v2-calibration', 'home-v2-audio', 'home-v2-camera-controls', 'home-v2-achievements', 'home-v2-theme', 'home-v2-avatar', 'u13-parent-dashboard', 'u13-family'].includes(screen) ? 'settings'
      : params.fromParams?.panel || params.panel || 'home';
    if (js) { (0, eval)(js); if (screen === 'results') ml.nav.go('results', params); else if (screen === 'pause') ml.nav.go('pause', params); }
    else ml.nav.go(screen, params);
  }, [screen, params, patch, js ?? null]);
  await page.waitForTimeout(400);
  await page.waitForFunction(() => window.__ml.settled(), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(500);
  if (label.startsWith('home-v2-nav-')) {
    // Quest 3 item 16: all seven sections with no More menu (wide flat and VR), in Derrick's binding 08:17 order
    // for both options (kit NAV_ITEMS): Home, Search, Library, Lobby, Create, Recordings, Settings.
    const ok = await page.evaluate(() => {
      const keys = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && /^v2-nav-(?!bg$)/.test(i.key ?? '')).sort((a, b) => a.x - b.x).map(i => i.key.slice(7));
      return keys.join() === 'home,search,library,lobby,create,recordings,settings';
    });
    if (!ok) throw new Error(`Nav option capture contract mismatch: ${label}`);
  }
  if (label === 'home-v2-header-tip' && !await page.evaluate(() => window.__ml.menu.xr.active)) {
    const r = await page.evaluate(() => { const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-utility-calibrate');
      const r = it && window.__ml.menu.hands.targetsOnScreen()[it.id]; return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; });
    if (!r) throw new Error('Header calibrate utility not projected');
    await page.mouse.move(r.x, r.y); rayAimed = true;
    await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'v2-tooltip' && !i.hidden
      && i.mats.every(m => (m.getParameter('uAlpha')?.data ?? 0) > 0.9)), null, { timeout: 5000 })
      .catch(() => { throw new Error('Header tooltip did not show'); });
  }
  if (label === 'home-v2-playlist-hover' || label === 'premium-toast' || label === 'mouse-workout-toast') {
    const key = label === 'premium-toast' ? 'preview-mode-boxing' : label === 'mouse-workout-toast' ? 'preview-workout-cta' : 'v2-card-1-1';
    const xr = await page.evaluate(() => window.__ml.menu.xr.active);
    if (xr) {
      rayAimed = true;
      await page.evaluate(key => {
        const ml = window.__ml, dev = window.__xrDevice, it = [...ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && !i.disabled && i.key === key);
        const c = dev.controllers.right, R = ml.menu.context.camera.parent.getPosition(), head = dev.position;
        c.position.set(head.x + 0.15, head.y - 0.3, head.z - 0.2);
        const t = it.root.getPosition(), o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z };
        const L = Math.hypot(t.x - o.x, t.y - o.y, t.z - o.z), d = [(t.x - o.x) / L, (t.y - o.y) / L, (t.z - o.z) / L];
        const q = [d[1], -d[0], 0, 1 - d[2]], n = Math.hypot(...q); c.quaternion.set(...q.map(v => v / n));
      }, key);
      if (label === 'premium-toast') {
        await page.waitForTimeout(300);
        await page.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 1));
        await page.waitForTimeout(150);
        await page.evaluate(() => { const c = window.__xrDevice.controllers.right; c.updateButtonValue('trigger', 0); c.quaternion.set(0, 1, 0, 0); });
      }
    } else {
      const r = await page.evaluate(key => { const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
        const r = it && window.__ml.menu.hands.targetsOnScreen()[it.id]; return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; }, key);
      if (!r) throw new Error(`${key} not projected`);
      if (label.endsWith('-toast')) { await page.mouse.click(r.x, r.y); await page.mouse.move(-10, -10); }
      else { await page.mouse.move(r.x, r.y); rayAimed = true; }
    }
    if (label.endsWith('-toast')) {
      await page.waitForFunction(message => {
        const ml = window.__ml, live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
        const bg = live.find(i => i.key === 'v2-header-bg');
        return ml.nav.current === 'home-v2-preview' && bg?.root.enabled && bg.show >= .9
          && live.some(i => i.key === 'v2-top-bar' && !i.root.enabled)
          && window.__mlShotText.get(bg.canvas)?.at(-1) === message;
      }, label === 'premium-toast' ? 'Part of AeroBeat Premium' : 'Workouts require webcam or VR', { timeout: 3000 });
    } else await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'v2-playlist-card' && !i.hidden
      && i.mats.every(m => (m.getParameter('uAlpha')?.data ?? 0) > 0.9)), null, { timeout: 5000 })
      .catch(() => { throw new Error(`Playlist hover card did not show (${xr ? 'VR' : 'flat'})`); });
  }
  if (label === 'home-v2-search-description') {
    // Fixture setup via the real existing callback, not fabricated popup state.
    if (!await page.evaluate(() => window.__ml.select('search-desc-more')))
      throw new Error('Search description control unavailable');
    await page.waitForFunction(() => [...window.__ml.kit.items]
      .some(i => i.alive && !i.removing && !i.hidden && i.key === 'search-popup' && i.show >= 1));
    await page.waitForTimeout(100);
  }
  await scrollPresses(page, label, SCROLL_PRESSES, await page.evaluate(() => window.__ml.menu.xr.active) ? 'VR' : 'flat');
  await openPresses(page, label);
  if (label === 'music-add-form') {
    const r = await page.evaluate(() => {
      const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'music-add-open');
      const r = it && window.__ml.menu.hands.targetsOnScreen()[it.id];
      return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
    });
    if (!r) throw new Error('Add-song form target not projected');
    await page.mouse.click(r.x, r.y); await page.mouse.move(-10, -10);
    await page.locator('#music-link').fill('https://www.youtube.com/watch?v=example');
    await page.locator('#music-title').fill('Harbour Run');
  }
  const actual = await page.evaluate(() => window.__screen);
  if (actual !== screen) throw new Error(`Capture state mismatch: expected ${screen}, got ${actual}`);
  if (['playlist', 'discovery-preview', 'playlist-reactions', 'playlist-issue', 'next-preview'].includes(screen) && !await page.evaluate((id) => window.__ml.nav.params.id === id, params.id))
    throw new Error(`Capture playlist mismatch: expected ${params.id}`);
  if (screen === 'signin' && !await page.evaluate((isNew) => (window.__ml.nav.params.newAccount === true) === isNew, params.newAccount === true))
    throw new Error('Capture sign-in path mismatch');
}

async function rebaseShotBars(page) {
  // Main explicitly rebuilds geometry at flat/narrow/XR boundaries. Menu
  // transitions must retain identity; only those test-owned boundaries rebase.
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    if (!window.__mlShotBars) return;
    // A resize can switch between all nav items and the phone's More overflow: nav keys are optional.
    const live = key => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
    window.__mlShotBars = window.__mlShotBars.filter(({ key }) => !key.startsWith('v2-nav-') || live(key)).map(({ key }) => {
      const i = live(key);
      if (!i) throw new Error(`Missing resized shared bar item: ${key}`);
      return { key, id: i.id, root: i.root };
    });
  });
}
async function checkCornerGeometry(page, label) {
  const bad = await page.evaluate(() => [...window.__ml.kit.items]
    .filter((i) => i.alive && !i.removing && !i.hidden && (i.corner || i.kind === 'dome' || (i.kind !== 'plate' && ['back', 'play', 'results-home', 'play-again'].includes(i.key))))
    .flatMap((i) => {
      const children = (i.inner?.children ?? []).map((c) => c.name);
      const plates = i.plate?.render?.meshInstances ?? [];
      const slabs = (i.inner?.children ?? []).find((c) => c.name === 'slab')?.render?.meshInstances ?? [];
      const plateAboveGlass = plates.length > 0 && slabs.length > 0 && plates.every((p) =>
        p.material?.depthTest === false && p.material?.depthWrite === false && Number.isFinite(p.drawOrder)
        && slabs.every((s) => Number.isFinite(s.drawOrder) && p.drawOrder > s.drawOrder));
      const layers = { plate: plates.map((p) => ({ order: p.drawOrder, depthTest: p.material?.depthTest, depthWrite: p.material?.depthWrite })), slab: slabs.map((s) => s.drawOrder) };
      return i.kind === 'pill' && i.corner === true && i.h === 120 && !i.domeFloor && plateAboveGlass
        && children.includes('slab') && !children.some((n) => ['ball', 'dome', 'ring'].includes(n))
        ? [] : [{ part: i.key, kind: i.kind, corner: i.corner, height: i.h, children, domeFloor: Boolean(i.domeFloor), layers }];
    }));
  if (bad.length) errors.push(`Corner pill geometry on ${label}: ${JSON.stringify(bad)}`);
}
async function checkBackBounds(page, label) {
  const bad = await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter((i) => i.alive && !i.removing && !i.hidden && (i.label === 'Back' || i.key === 'v2-back'));
    const bounds = typeof window.__mlTextBounds === 'function' ? window.__mlTextBounds() : [];
    return live.flatMap((i) => {
      const rows = bounds.filter((b) => b.id === i.id);
      const roles = i.sub ? ['label', 'subtitle'] : ['label'];
      return roles.every((role) => rows.some((r) => r.role === role && r.text === (role === 'label' ? 'Back' : i.sub))) && rows.every((r) => Number.isFinite(r.local.deltaX)
        && Number.isFinite(r.projected.deltaX) && Math.abs(r.local.deltaX) <= 1 && Math.abs(r.projected.deltaX) <= 1)
        ? [] : [{ part: i.key, expected: roles, bounds: rows }];
    });
  });
  if (bad.length) errors.push(`Back text centering on ${label}: ${JSON.stringify(bad)}`);
}
async function nativeXrScroll(page, key, prefixes, contentKey, axis, direction, viewport) {
  // Lists that fit show no arrows (Derrick 18:46 rule 5): nothing to scroll, so skip.
  if (!await page.evaluate(k => [...window.__ml.kit.items].some(i => i.alive && !i.removing && !i.hidden && i.key === k), key)) return;
  // Reuse the existing components E2E's IWER controller ray + trigger. Only
  // hardware pose/button state is supplied; normal XR input guards run.
  // The preceding scroll's tween must finish (its arrows re-enable) before the next press.
  await page.waitForFunction(key => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === key && i.target && !i.disabled), key, { timeout: 5000 }).catch(() => {});
  await page.evaluate(({ key, prefixes, contentKey, viewport }) => {
    const ml = window.__ml, menu = ml.menu, dev = window.__xrDevice;
    if (!menu.xr.active) throw new Error('Native scroll check requires actual XR');
    const live = () => [...ml.kit.items].filter(i => i.alive && !i.removing);
    const arrow = live().find(i => i.key === key), content = live().find(i => i.key === contentKey);
    if (!arrow?.target || arrow.disabled || !content) throw new Error(`XR target unavailable: ${key}`);
    const moving = i => prefixes.some(p => i.key?.startsWith(p));
    const statics = live().filter(i => !i.hidden && !moving(i)).map(i => ({ i, root: i.root, base: i.base.clone(), p: i.root.getPosition().clone() }));
    // Offset = index of the first listed (shown, not decorative peek) entry of the moving list.
    const entry = key.startsWith('v2-row-') ? /^v2-card-0-\d+$/ : key.startsWith('v2-friends-') ? /^v2-friend-/ : /^v2-activity-\d+$/;
    const readOffset = () => live().filter(i => entry.test(i.key ?? '')).findIndex(i => !i.hidden && !i.peeking);
    const probe = { frames: [], changed: [], leaks: [], partialTargets: [], partial: 0, ink: 0, before: readOffset() };
    window.__mlXrScrollProbe = probe;
    const start = performance.now();
    const sample = () => {
      const p = content.root.getPosition();
      probe.frames.push({ x: content.x, y: content.y, world: [p.x, p.y, p.z] });
      for (const s of statics) if (!s.i.alive || s.i.removing || s.i.root !== s.root || s.i.base.distance(s.base) > 0.00001
        || (!s.i.target && s.i.root.getPosition().distance(s.p) > 0.00001)) probe.changed.push(s.i.key);
      for (const i of live().filter(i => moving(i) && !i.hidden)) {
        const left = i.x - i.w / 2, top = i.y - i.h / 2, v = viewport;
        if (left >= v.x && left + i.w <= v.x + v.w && top >= v.y && top + i.h <= v.y + v.h) continue;
        probe.partial++;
        if (i.target && !i.disabled) probe.partialTargets.push(i.key);
        const c = i.canvas, data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        if (data.some((value, n) => n % 4 === 3 && value > 0)) probe.ink++;
        let leak = false;
        for (let y = 0; y < c.height && !leak; y++) for (let x = 0; x < c.width; x++) {
          const dx = left + (x + 0.5) * i.w / c.width, dy = top + (y + 0.5) * i.h / c.height;
          if ((dx < v.x - 1 || dx > v.x + v.w + 1 || dy < v.y - 1 || dy > v.y + v.h + 1) && data[(y * c.width + x) * 4 + 3] > 0) { leak = true; break; }
        }
        if (leak) probe.leaks.push(i.key);
      }
      if (performance.now() - start >= 1500) { menu.app.off('update', sample); probe.after = readOffset(); probe.done = true; }
    };
    sample(); menu.app.on('update', sample);
    const c = dev.controllers.right, R = menu.context.camera.parent.getPosition(), head = dev.position;
    c.position.set(head.x + 0.15, head.y - 0.3, head.z - 0.2);
    const t = arrow.root.getPosition(), o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z };
    const length = Math.hypot(t.x - o.x, t.y - o.y, t.z - o.z), d = [(t.x - o.x) / length, (t.y - o.y) / length, (t.z - o.z) / length];
    const q = [d[1], -d[0], 0, 1 - d[2]], n = Math.hypot(...q);
    c.quaternion.set(...q.map(v => v / n));
  }, { key, prefixes, contentKey, viewport });
  await page.waitForTimeout(200);
  await page.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 1));
  // A trigger press selects at once (hold-to-activate is webcam-only); keep it down briefly like a real press.
  await page.waitForTimeout(150);
  await page.evaluate(() => {
    const c = window.__xrDevice.controllers.right;
    c.updateButtonValue('trigger', 0); c.quaternion.set(0, 1, 0, 0);
  });
  await page.waitForFunction(() => window.__mlXrScrollProbe?.done === true, null, { timeout: 5000 });
  const p = await page.evaluate(() => window.__mlXrScrollProbe);
  const values = p.frames.map(f => f[axis]), first = values[0], last = values.at(-1), delta = last - first;
  const worldDistance = (a, b) => Math.hypot(...a.map((v, n) => v - b[n]));
  const moved = worldDistance(p.frames[0].world, p.frames.at(-1).world);
  const intermediate = p.frames.some(f => (f[axis] - first) / delta > 0.02 && (f[axis] - first) / delta < 0.98
    && worldDistance(f.world, p.frames[0].world) > 0.00001 && worldDistance(f.world, p.frames.at(-1).world) > 0.00001);
  if (!(p.after - p.before === -direction && delta * direction > 0 && moved > 0.00001 && intermediate && !p.changed.length && p.partial && p.ink && !p.leaks.length && !p.partialTargets.length))
    throw new Error(`Native IWER ${key} tween/static-root/clip failure: ${JSON.stringify({ before: p.before, after: p.after, delta, moved, intermediate, changed: [...new Set(p.changed)], partial: p.partial, ink: p.ink, leaks: [...new Set(p.leaks)], partialTargets: [...new Set(p.partialTargets)] })}`);
  console.log(`  native IWER ${key}: intermediate mesh movement, static roots and clipped alpha`);
}
const rows = [];
try {
// Pico has a ONE-context budget: finish every flat capture and close that
// context before opening IWER. Keep every validator active in both full passes.
for (const xr of (flatOnly ? [false] : [false, true])) {
  const page = await open(xr), mode = xr ? 'VR' : 'flat';
  if (xr) {
    if (homeV2Only) {
      // Home review hides the redundant floating DOM VR control. Enter through
      // the real world-space utility with a genuine trusted mouse selection.
      await show(page, ['home-v2-xr-entry', 'home-v2', {}, { account: 'free', input: 'vr', calibrated: true }, v2Fixture()]);
      if (await page.locator('#vr').isVisible()) throw new Error('Home review must hide its redundant floating VR button');
      const target = await page.evaluate(() => {
        const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === 'v2-utility-mode');
        const r = it && window.__ml.menu.hands.targetsOnScreen()[it.id];
        return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
      });
      if (!target) throw new Error('Native Home VR utility is not projected');
      await page.mouse.click(target.x, target.y); await page.mouse.move(-10, -10);
    } else {
      // Capture setup is an explicit fixture, not first-run acceptance. Enter XR
      // through the real preshell card, never the removed floating DOM button.
      await show(page, ['xr-entry', 'setup-vr', {}, { input: 'vr', calibrated: false }]);
      if (await page.locator('#vr').count()) throw new Error('Floating VR button must be absent');
      const target = await page.evaluate(() => {
        const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && !i.disabled && i.key === 'enter-vr');
        const r = it && window.__ml.menu.hands.targetsOnScreen()[it.id];
        return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
      });
      if (!target) throw new Error('Native preshell VR entry is not projected');
      await page.mouse.click(target.x, target.y); await page.mouse.move(-10, -10);
    }
    await page.waitForFunction(() => window.__ml.menu.xr.active, null, { timeout: 15000 }).catch(async error => {
      console.error('XR entry diagnostic', await page.evaluate(() => ({ screen: window.__ml.nav.current, xr: { available: window.__ml.menu.xr.available, active: window.__ml.menu.xr.active }, controls: [...window.__ml.kit.items].filter(i => i.alive && !i.removing && ['v2-top-bar', 'v2-utility-mode'].includes(i.key)).map(i => ({ key: i.key, disabled: i.disabled, show: i.show, want: i.want, rect: window.__ml.menu.hands.targetsOnScreen()[i.id] })) })));
      throw error;
    });
    await rebaseShotBars(page);
    if (await page.locator('#demo').isVisible()) throw new Error('Flat Demo button must hide in XR; world-space Demo replaces it');
    await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'demo-open'), null, { timeout: 15000 });
    await page.evaluate(() => { const p = -6 * Math.PI / 360; window.__xrDevice.quaternion.set(Math.sin(p), 0, 0, Math.cos(p)); });
  } else if (!await page.evaluate(() => !!window.__ml.demo?.open)) throw new Error('Demo picker unavailable');
  let pendingRebase = false;
  for (const s of SHOTS) {
    if (xr && s[5]) continue;
    // Bars rebuild for a flat/narrow boundary only once a shared-bar screen shows,
    // so rebase identities after show() (a hidden-bar onboarding screen may precede).
    let crossed = false;
    if (!xr) {
      const before = page.viewportSize(), next = s[5] || { width: 1600, height: 1000 };
      await page.setViewportSize(next);
      // Bars rebuild whenever the kit profile/layout changes (any viewport size change), not only at the narrow boundary.
      crossed = before.width !== next.width || before.height !== next.height;
    }
    const id = `${String(ALL.indexOf(s[0]) + 1).padStart(2, '0')}-${s[0]}`;
    if (xr && ['home-v2-friends-scrolled', 'home-v2-activity-scrolled'].includes(s[0])) {
      const feed = s[0].includes('friends') ? 'friends' : 'activity';
      await show(page, ['home-v2-native-xr-scroll', 'home-v2', {}, { account: 'free' }, v2Fixture({ community: feed })]);
      if (feed === 'friends') {
        const viewport = await page.evaluate(() => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-card-0-1').scrollViewports[0]);
        await nativeXrScroll(page, 'v2-row-next-0', ['v2-card-0-'], 'v2-card-0-1', 'x', -1, viewport);
        await nativeXrScroll(page, 'v2-row-prev-0', ['v2-card-0-'], 'v2-card-0-1', 'x', 1, viewport);
      }
      const x = await page.evaluate(() => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-community').x);
      // Same clip windows as screens-home-v2.js COMMUNITY_VIEW (Friends 316/358, Activity 312/420).
      const shift = await page.evaluate(() => { const p = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-community'); return p.y - p.h / 2 - 198; });
      // The live clip window recorded on the list's parts (peek bands included); the authored window as a fallback.
      const live = await page.evaluate(feed => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === (feed === 'friends' ? 'v2-friend-sam' : 'v2-activity-0'))?.scrollViewports?.[0] ?? null, feed);
      const viewport = live ?? { x: x - 156, y: (feed === 'friends' ? 316 : 312) + shift, w: 312, h: feed === 'friends' ? 358 : 420 };
      const prefixes = feed === 'friends' ? ['v2-friend-', 'v2-join-'] : ['v2-react-', 'v2-activity-cover-', 'v2-activity-achievement-', ...[0, 1, 2, 3, 4].map(i => `v2-activity-${i}`)];
      const content = feed === 'friends' ? 'v2-friend-rio' : 'v2-activity-1';
      await nativeXrScroll(page, `v2-${feed}-down`, prefixes, content, 'y', -1, viewport);
      await nativeXrScroll(page, `v2-${feed}-up`, prefixes, content, 'y', 1, viewport);
      // Restore the named integral capture anchor only AFTER native observations.
    }
    const navBefore = await page.evaluate(() => window.__ml.homeV2State.navOption);
    await show(page, s);
    if (s[0] === 'home-v2-narrow-settings') {
      await page.waitForTimeout(700);
      const target = await page.evaluate(() => {
        const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === 'v2-nav-more');
        const r = it && window.__ml.menu.hands.targetsOnScreen()[it.id];
        return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
      });
      if (!target) throw new Error('No projected More button');
      await page.screenshot({ path: join(out, 'narrow-closed.jpg') });
      await page.mouse.click(target.x, target.y); await page.mouse.move(-10, -10);
      await page.waitForTimeout(500);
      const keys = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && /^v2-more-/.test(i.key)).map(i => i.key));
      console.log(keys); if (keys.length < 2) throw new Error('Missing More destinations');
      await page.screenshot({ path: join(out, 'narrow-open.jpg') });
      await page.mouse.click(target.x, target.y); await page.mouse.move(-10, -10);
    }
    // A nav-option change rebuilds the bars only once a shared-bar screen shows (like a size crossing below).
    if (await page.evaluate(() => window.__ml.homeV2State.navOption) !== navBefore) pendingRebase = true;
    // Bars rebuild at a flat/narrow crossing only when a shared-bar screen shows; an onboarding
    // screen at the new size defers it, so keep the rebase pending until bars are visible.
    if (crossed) pendingRebase = true;
    if (pendingRebase && !await page.evaluate(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && !i.hidden && i.key === 'ob-nav'))) {
      await rebaseShotBars(page); pendingRebase = false;
    }
    const dx = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden)
      .flatMap(i => window.__mlShotText.get(i.canvas) || []).filter(t => /\b(mock|sample|fixture|placeholder|prototype|developer)\b/i.test(t)));
    if (dx.length) errors.push(`Superseded developer copy on ${s[0]} ${mode}: ${JSON.stringify(dx)}`);
    if (s[1] === 'home-v2') {
      const meaningful = await page.evaluate(() => {
        const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
        return live.some(i => i.key?.startsWith('v2-')) && live.some(i => (window.__mlShotText.get(i.canvas) || []).some(Boolean));
      });
      if (!meaningful) throw new Error(`Empty Home v2 capture: ${s[0]} ${mode}`);
    }
    if (s[0].startsWith('home-v2-search-')) {
      const valid = await page.evaluate(label => {
        const ml = window.__ml, state = ml.searchV2State;
        const live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
        const has = key => live.some(i => i.key === key);
        const ink = key => window.__mlShotText.get(live.find(i => i.key === key)?.canvas) || [];
        const narrow = window.__ml.isNarrow();
        if (!state || ml.homeV2State.panel !== 'search'
          || !(narrow ? ['search-results', 'search-result-0'] : ['search-filters', 'search-results', 'search-detail', 'search-result-0', 'search-bookmark', 'search-workout']).every(has)) return false;
        // Derrick Dec 8 10:53: no source row; the Search input first, then five icon-only filter buttons (no labels).
        if (!narrow && (live.some(i => /^search-source-/.test(i.key)) || !has('search-field')
          || JSON.stringify(live.filter(i => i.filterTab).sort((a, b) => a.y - b.y || a.x - b.x).map(i => i.filterTab)) !== '["genre","artist","creator","tag","time","source"]'
          || live.filter(i => i.filterTab).some(i => ink(i.key).some(t => /\w/.test(t))))) return false;
        const popup = has('search-popup');
        if (/-\d+x\d+$/.test(label)) return state.tab === 'genre' && !popup;
        if (label.endsWith('-creator')) return state.source === 'all' && state.tab === 'creator'
          && state.creator === 'kitebeat' && state.selected === 'search-4'
          && ink('search-result-0').includes('Neon Fern Rush') && ink('search-result-1').includes('Little Thunder');
        if (label.endsWith('-time')) return state.tab === 'time' && state.time === null
          && ink('search-radio-1').includes('Under 5 min'); // 3 filter rows fit at the VR legibility size; later rows scroll
        if (label.endsWith('-description')) return popup && state.selected === 'search-1'
          && has('search-popup') && has('search-popup-close') && ink('search-popup').includes('Harbour Sprint');
        return state.tab === 'genre' && state.source === 'all' && state.genre === null
          && state.selected === 'search-1' && ink('search-radio-0').includes('All genres') && !popup;
      }, s[0]);
      if (!valid) throw new Error(`Search capture contract mismatch: ${s[0]} ${mode}`);
    }
    // The kit's live narrow decision (kit 963bd68: aspect < 0.6 OR desktop text below 12 CSS px), not the aspect alone.
    const liveNarrow = !xr && await page.evaluate(() => window.__ml.isNarrow());
    // Kit 963bd68 pin: the tablet/square legibility sizes are MOBILE (switcher, one panel); 2560x1080 stays DESKTOP.
    const sized = /^home-v2-(home|search|preview|onboarding-choice)-(\d+)x(\d+)$/.exec(s[0]);
    if (sized && !xr) {
      const want = ['768x1024', '900x900', '1024x768', '360x780'].includes(`${sized[2]}x${sized[3]}`);
      if (liveNarrow !== want) throw new Error(`Kit profile pin mismatch: ${s[0]} expected ${want ? 'MOBILE' : 'DESKTOP'}`);
    }
    const narrowVariant = Boolean(s[5]) && liveNarrow && /^home-v2-(home|search|preview)-\d+x\d+$/.test(s[0]);
    if (s[0] === 'home-v2-narrow-search-results' || s[0] === 'home-v2-narrow-preview-workout' || narrowVariant) {
      // Common narrow switcher: section + one tab per panel, and ONLY the selected panel built.
      const valid = await page.evaluate(label => {
        const ml = window.__ml, live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
        const has = key => live.some(i => i.key === key);
        const search = label.includes('search'), home = /^home-v2-home-/.test(label), id = search ? 'search' : home ? 'v2' : 'preview';
        const panels = search ? ['search-filters', 'search-results', 'search-detail'] : home ? ['v2-stats', 'v2-workouts', 'v2-community'] : ['preview-modifiers', 'preview-workout', 'preview-playlist'];
        const selected = search ? 'search-results' : home ? 'v2-workouts' : 'preview-workout';
        const tabs = live.filter(i => i.switcherTab).map(i => i.key);
        return has(`${id}-tabs-bg`) && tabs.length === 3 && tabs.every(k => k.startsWith(`${id}-tab-`))
          && panels.filter(has).join() === selected
          && (search ? ml.searchV2State.narrowTab === 'results' && has('search-result-0')
            : home ? ml.homeV2State.tab === 'workouts' && has('v2-card-0-0')
            : ml.previewV2State.narrowTab === 'workout' && has('preview-mode-flow'));
      }, s[0]);
      if (!valid) throw new Error(`Narrow panel switcher capture contract mismatch: ${s[0]} ${mode}`);
    } else if (s[1] === 'home-v2-preview' && !liveNarrow) {
      const valid = await page.evaluate(([label, patch, from]) => {
        const ml = window.__ml, live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
        // A Modifiers list paged to its end (SCROLL_PRESSES) hides the first rows: its locked/greyed rule is read off
        // the rows actually shown (Knee strikes, Mirror, Playback Speed), not the hidden Lane changes row.
        // Lane Changes is one cycling pill with option authorization, never a native Pro lock.
        const paged = !live.some(i => i.key === 'preview-mod-lane');
        const proRows = live.filter(i => /^preview-mod-(videos|obstacles|nobombs|knees|mirror|speed)$/.test(i.key));
        const freeRows = ['preview-mod-onehanded', 'preview-mod-seated'].filter(k => live.some(i => i.key === k));
        if (freeRows.some(k => live.some(i => i.key === k && i.locked))) return false;
        const lane = live.find(i => i.key === 'preview-mod-lane'), laneModel = ml.previewV2Model()?.modifiers.find(m => m.id === 'lane');
        const paid = patch.account === 'premium', vr = patch.input === 'vr';
        if (!laneModel || laneModel.kind !== 'lane-changes' || laneModel.lane !== (paid && vr ? patch.prefs.modifiers.lane : 'off')
          || JSON.stringify(laneModel.options) !== JSON.stringify(['off', '90', '360'].map(value => ({ value, disabled: value !== 'off' && (!paid || !vr), locked: value !== 'off' && !paid })))) return false;
        // Song editing replaces only the CENTER presentation. Settings stays mounted
        // but suspended; the wide Modifiers and Playlist scopes survive unchanged.
        const mounted = [...ml.kit.items].filter(i => i.alive && !i.removing);
        const has = key => mounted.some(i => i.key === key), visible = key => live.some(i => i.key === key);
        const panel = key => mounted.find(i => i.key === key && i.kind === 'panel');
        const editor = label === 'home-v2-preview-song-editor', settings = panel('preview-workout');
        const center = panel('preview-song-editor');
        const required = ['preview-playlist-header', 'preview-cover', 'preview-bookmark', 'preview-share', 'preview-report',
          'preview-workout-cta', 'preview-shuffle', 'preview-song-0', 'preview-mode-flow', 'preview-difficulty', 'preview-charts'];
        if (!required.every(has) || !visible('preview-modifiers') || !visible('preview-playlist')
          || !settings || Boolean(settings.hidden) !== editor || Boolean(center) !== editor
          || mounted.some(i => i.kind === 'panel' && ['preview-description', 'preview-report'].includes(i.key))) return false;
        const preview = mounted.find(i => i.key === 'preview-song-preview');
        if (editor && (!center || center.hidden || center.x !== settings.x || center.w !== settings.w
          || !['preview-song-editor-header', 'preview-song-cover', 'preview-song-share', 'preview-song-report', 'preview-song-preview',
            'preview-song-play', 'preview-song-skip', 'preview-song-difficulty', 'preview-song-charts', 'preview-song-reset', 'preview-song-close'].every(has)
          || preview?.selectionDisabled !== true || preview.greyed !== true
          || ml.previewV2Model()?.playlist.songs[0]?.audioPreview?.enabled !== false
          || ml.previewV2Model()?.playlist.songs[0]?.audioPreview?.playing !== false)) return false;
        return (editor || visible('preview-mode-flow'))
          && ml.homeV2State.panel === (from ?? 'search') && (!patch.prefs || (ml.state.prefs.mode === patch.prefs.mode && ml.previewModifiers().lane === patch.prefs.modifiers.lane))
          && (paged || (!lane.locked && Boolean(lane.greyed) === (!paid || !vr)))
          // Free content (Derrick 08:06): the Workout CTA and Flow are never locked; non-Pro locks only Boxing/Mixed/modifiers.
          && !live.some(i => ['preview-workout-cta', 'preview-mode-flow', 'preview-difficulty'].includes(i.key) && i.locked)
          && (paid ? !live.some(i => i.locked) : proRows.length > 0 && proRows.every(i => i.locked)
            && ['preview-mode-boxing', 'preview-mode-mixed', 'preview-theme'].every(k => live.some(i => i.key === k && i.locked)));
      }, [s[0], s[3], s[2].fromParams?.panel]);
      if (!valid) throw new Error(`Playlist preview capture contract mismatch: ${s[0]} ${mode}`);
    }
    if (s[0] === 'home-v2-theme') {
      const valid = await page.evaluate(() => {
        const ml = window.__ml, live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
        const ink = key => window.__mlShotText.get(live.find(i => i.key === key)?.canvas) || [];
        // Every public row is built; as many show as fit above the centred chevron pair beneath the list (Derrick
        // Dec 8 10:53), all four (and no chevrons) when the taller VR centre fits them (rule 5).
        const built = [...ml.kit.items].filter(i => i.alive && !i.removing);
        const scrolls = live.some(i => i.key === 'theme-row-frutiger-aero') ? 0 : 1;
        return ['theme-list', 'theme-preview', 'theme-switch', ...(scrolls ? ['theme-up', 'theme-down'] : []), 'theme-row-frutiger-aqua', 'theme-row-winter-holidays'].every(key => live.some(i => i.key === key))
          && ['theme-row-new-years', 'theme-row-frutiger-aero'].every(key => built.some(i => i.key === key))
          && built.some(i => i.key === 'theme-row-frutiger-aero') && (scrolls || !live.some(i => ['theme-up', 'theme-down'].includes(i.key)))
          && ml.homeV2State.panel === 'settings' && ml.state.theme === 'frutiger-aqua' && ml.themeV2State.selected === 'winter-holidays'
          && !built.some(i => i.key?.startsWith('theme-row-frutiger-aero--'))
          && ink('theme-preview').includes(ml.themeRows().find(r => r.id === 'winter-holidays')?.label) && ink('theme-switch').includes('Switch theme') && ink('theme-row-frutiger-aqua').includes('Current theme');
      });
      if (!valid) throw new Error(`Theme selector capture contract mismatch: ${mode}`);
    }
    if (s[0].startsWith('home-v2-create-') || s[0].startsWith('home-v2-recordings')) {
      const expected = { 'home-v2-create-playlists': ['create-playlists-list', 'create-editor', 'create-preview'], 'home-v2-create-new': ['create-catalog-panel', 'create-songs-panel', 'create-playlist-panel'],
        'home-v2-create-upload': ['create-upload', 'create-upload-rights', 'create-upload-action'], 'home-v2-create-dmca': ['create-strikes', 'create-replace', 'create-strike-info'],
        'home-v2-recordings': ['rec-slots', 'rec-summary', 'rec-manage'], 'home-v2-recordings-playback': ['rec-info', 'rec-watch', 'rec-moments'],
        'home-v2-recordings-delete-confirm': ['rec-slots', 'rec-manage', 'rec-delete-confirm-0'], 'home-v2-create-new-phone': ['create-catalog-panel', 'create-songs-panel', 'create-playlist-panel'],
        'home-v2-recordings-phone': ['rec-slots', 'rec-summary', 'rec-manage'], 'home-v2-recordings-playback-phone': ['rec-info', 'rec-watch', 'rec-moments'] }[s[0]];
      const valid = await page.evaluate(keys => {
        const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
        return keys.every(key => live.some(i => i.key === key)) && live.some(i => /^v2-nav-(create|recordings|more)$/.test(i.key));
      }, xr || !s[5] ? expected : expected.slice(1, 2));
      if (!valid) throw new Error(`Create/Recordings capture contract mismatch: ${s[0]} ${mode}`);
    }
    if (/^home-v2-(light-)?u13-/.test(s[0])) {
      const want = { 'home-v2-u13-parent-email': ['u13-email-field', 'ob-step-parent'], 'home-v2-u13-pending': ['ob-next', 'u13-pending-status'], 'home-v2-u13-pending-check': ['ob-next', 'u13-pending-status', 'u13-resend'],
        'home-v2-u13-approved': ['u13-approved-features', 'ob-next'], 'home-v2-u13-parent-dashboard': ['u13-dash-child', 'child-consent', 'u13-withdraw'],
        'home-v2-u13-child-settings': ['u13-child-voice', 'u13-child-friends'],
        'home-v2-light-u13-child-settings': ['u13-child-voice', 'u13-child-friends'],
        'home-v2-u13-settings-family': ['v2-settings-family'], 'home-v2-u13-family': ['u13-family-child-tidal-fox', 'u13-family-child-pip-lark'],
        'home-v2-u13-dashboard-kai': ['u13-dash-child', 'u13-kai-link'], 'home-v2-u13-teen-parent': ['u13-email-field', 'ob-step-parent'],
        'home-v2-u13-expired': ['ob-next', 'u13-change', 'u13-guest'], 'home-v2-u13-declined': ['ob-next', 'u13-ask-again'],
        'home-v2-u13-withdraw-confirm': ['u13-confirm-panel', 'u13-confirm-body', 'u13-confirm-cancel', 'u13-confirm-yes'],
        'home-v2-u13-dashboard-withdrawn': ['child-consent', 'u13-perms-status', 'u13-withdraw'],
        'home-v2-u13-parent-email-phone': ['u13-email-field', 'u13-guest'], 'home-v2-u13-pending-phone': ['u13-pending-status', 'u13-resend'],
        'home-v2-u13-approved-phone': ['u13-approved-features', 'ob-next'], 'home-v2-u13-child-settings-phone': ['u13-child-friends'],
        'home-v2-u13-family-phone': ['u13-family-child-tidal-fox', 'u13-family-child-pip-lark'],
        'home-v2-u13-dashboard-child-phone': ['u13-dash-tab-child', 'child-profile', 'child-consent'],
        'home-v2-u13-dashboard-features-phone': ['u13-dash-tab-perms', 'u13-perm-friends', 'u13-kai-link'],
        'home-v2-u13-dashboard-data-phone': ['u13-dash-tab-data', 'data-week', 'u13-withdraw'] }[s[0]];
      const valid = await page.evaluate(([want, phone]) => {
        const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
        // The new -phone states check their own narrow composition, with no narrow exemption.
        return want.every(k => live.some(i => i.key === k || (!phone && window.__ml.isNarrow() && /^u13-(dash|withdraw|child)/.test(k))));
      }, [want, s[0].endsWith('-phone')]);
      if (!valid) throw new Error(`Under-13 capture contract mismatch: ${s[0]} ${mode}`);
    }
    if (s[0] === 'home-v2-avatar') {
      const valid = await page.evaluate(() => {
        const ml = window.__ml, body = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden
          && i.root.enabled && !i.key?.startsWith('v2-'));
        return ml.homeV2State.panel === 'settings' && body.length === 1 && body[0].key === 'avatar-panel';
      });
      if (!valid) throw new Error(`Avatar capture contract mismatch: ${s[0]} ${mode}`);
    }
    if (s[0] === 'home-v2-frame-prompt') {
      const valid = await page.evaluate(() => {
        const ml = window.__ml, live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
        const prompt = live.filter(i => i.key === 'frame-prompt');
        return prompt.length === 1 && !prompt[0].target && ml.state.input === 'webcam' && ml.state.calibrated && ml.homeV2State.panel === 'home'
          && JSON.stringify(window.__mlShotText.get(prompt[0].canvas) || []) === JSON.stringify(['Step back into frame']);
      });
      if (!valid) throw new Error(`Frame prompt capture contract mismatch: ${mode}`);
    }
    if (['home-v2-play-hud', 'home-v2-pause', 'home-v2-between-loading', 'home-v2-between-error', 'home-v2-between-ready'].includes(s[0])) {
      const valid = await page.evaluate(label => {
        const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
        const has = key => live.some(i => i.key === key);
        const ink = key => (window.__mlShotText.get(live.find(i => i.key === key)?.canvas) || []).join(' ');
        if (label === 'home-v2-play-hud') {
          const score = live.find(i => i.key === 'hud-score')?.root.getPosition(), ws = window.__mlRun.world?.sign, sign = ws?.e.enabled && ws.e.getPosition();
          const run = window.__mlRun, song = live.find(i => i.key === 'hud-song')?.root.getPosition();
          const feedback = live.find(i => i.key === 'hud-feedback'), vr = window.__ml.kit.metrics.id === 'vr';
          if (feedback?.y !== (vr && run.mode === 'boxing' ? 750 : 600)) return false;
          if (vr && live.find(i => i.key === 'hud-song-panel')?.h !== 752) return false;
          return score && sign && song && score.x < sign.x && song.x > sign.x && has('hud-song-panel')
            && [score, song].every(p => p.z < run.world.farZ && Math.abs(p.z - sign.z) < 0.1)
            && feedback && (run.mode === 'boxing' ? feedback.root.getPosition().x > sign.x : feedback.root.getPosition().x < sign.x)
            && !live.some(i => i.key === 'hud-sign') && ws.kind === (run.t >= 30 ? 'left' : run.mode) && (() => { // the kit drew the V6 sign into the world sign quad: opaque pixels at its centre
              const c = ws.canvas, d = c.getContext('2d').getImageData(Math.floor(c.width / 2) - 4, Math.floor(c.height / 2) - 4, 8, 8).data;
              return [...d].some((v, n) => n % 4 === 3 && v > 200); })()
            && !(window.__mlShotText.get(ws.canvas) || []).includes('Turn left 90°') && has('hud-pause') && has('hud-panel') && has('hud-song')
            && has('hud-feedback') && ink('hud-feedback') === 'Great';
        }
        if (label === 'home-v2-pause') return ['pause-panel', 'pause-resume', 'pause-restart', 'pause-next', 'pause-recalibrate', 'pause-exit', 'v2-utility-mode'].every(has)
          && live.filter(i => (window.__mlShotText.get(i.canvas) || []).some(t => t === 'Exit workout')).length === 1 && !has('v2-nav-home');
        const b = window.__mlRun.between;
        if (label === 'home-v2-between-loading') return b?.phase === 'loading' && ink('between-progress').includes('62%') && has('between-exit') && has('between-next');
        if (label === 'home-v2-between-ready') { const next = live.find(i => i.key === 'between-next');
          return b?.phase === 'ready' && ink('between-progress').includes('100%') && ink('between-progress').includes('Ready')
            && Boolean(next?.target && !next.disabled && !next.target.disabled) && has('between-exit') && !has('between-retry'); }
        return b?.phase === 'error' && ink('between-progress').includes('Couldn\u2019t load the next song.') && ['between-retry', 'between-skip', 'between-exit'].every(has);
      }, s[0]);
      if (!valid) {
        const why = await page.evaluate(() => { const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden); const f = k => live.find(i => i.key === k);
          const ws = window.__mlRun?.world?.sign, sc = f('hud-score')?.root.getPosition(), sg = ws?.e.getPosition(); const c = ws?.canvas;
          return { screen: window.__screen, live: live.map(i => i.key).filter(k => /^(pause|v2-|between)/.test(k ?? '')), exitInk: live.filter(i => (window.__mlShotText.get(i.canvas) || []).some(t => t === 'Exit workout')).map(i => i.key),
            score: sc && [sc.y, sc.z], sign: sg && [sg.y, sg.z], farZ: window.__mlRun?.world?.farZ, kind: ws?.kind, canvas: c && [c.width, c.height], keys: ['hud-pause','hud-panel','hud-feedback'].map(k => !!f(k)), fb: (window.__mlShotText.get(f('hud-feedback')?.canvas) || []) }; });
        throw new Error(`Gameplay v2 capture contract mismatch: ${s[0]} ${mode} ${JSON.stringify(why)}`);
      }
    }
    if (s[0] === 'home-v2-activity') {
      // The existing Activity anchor already contains Rio's achievement event;
      // do not add a redundant feed screenshot for the same visible state.
      const valid = await page.evaluate(() => {
        const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
        const row = live.find(i => i.key === 'v2-activity-1');
        // Compact (short-band) entries prefix the friend's name: "Rio · Achievement earned".
        return row && (window.__mlShotText.get(row.canvas) || []).join(' ').includes('Achievement earned')
          && live.some(i => i.key === 'v2-activity-achievement-1' && i.target && !i.disabled);
      });
      if (!valid) throw new Error(`Activity achievement anchor missing: ${mode}`);
    }
    // The child's Settings (home-v2-u13-child-settings) has its own under-13 contract above.
    if (['home-v2-calibration', 'home-v2-audio', 'multiplayer-options', 'settings-multiplayer', 'settings-safety', 'settings-data', 'safety-confirm', 'account-data-delete'].includes(s[1]) && !/^home-v2-(light-)?u13-/.test(s[0])) {
      const valid = await page.evaluate(([screen, params]) => {
        const ml = window.__ml, live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
        const expected = screen === 'home-v2-calibration' ? ['calibration-panel']
          : screen === 'home-v2-audio' ? ['v2-audio-panel', 'v2-audio-music-value', 'v2-audio-sfx-value']
          : screen === 'multiplayer-options' && params.ready ? ['ob-panel', 'ob-ready-badge', 'ob-ready-continue', 'ob-tracker', 'ob-back']
          : screen === 'multiplayer-options' ? ['ob-panel', 'ob-tracker', 'ob-next', 'multiplayer-presence', 'multiplayer-movement', 'multiplayer-friendsCanJoin', 'multiplayer-voice']
          : screen === 'settings-multiplayer' ? ['multiplayer-panel', 'multiplayer-presence', 'multiplayer-movement', 'multiplayer-friendsCanJoin', 'multiplayer-voice']
          : screen === 'settings-safety' ? ['safety-mute', 'safety-block', 'safety-report']
          : screen === 'settings-data' ? ['data-download', 'data-delete', 'data-policy']
          : screen === 'safety-confirm' ? ['safety-confirm-cancel', 'safety-confirm-yes'] : ['data-delete-confirm', 'account-rights-done'];
        // Legible rows scroll (VR legibility): every expected part is built; the list's first row is visible.
        const built = [...ml.kit.items].filter(i => i.alive && !i.removing);
        return expected.every(key => built.some(i => i.key === key)) && live.some(i => i.key === expected[0])
          && (!expected.includes('multiplayer-presence') || live.some(i => i.key === 'multiplayer-presence'))
          && ml.homeV2State.panel === (screen === 'multiplayer-options' ? 'home' : 'settings')
          && (!params.draft || Object.entries(params.draft).every(([key, value]) => ml.nav.params.draft[key] === value));
      }, [s[1], s[2]]);
      if (!valid) throw new Error(`Round3 capture contract missing: ${s[0]} ${mode}`);
    }
    // Setup routes mount the kit's shared Setup body (createSetupScreen): its panel and the state's kit parts exist,
    // and no local drawing of the replaced layout remains (ob-panel / allow-camera / camera-retry).
    if (['setup', 'setup-webcam', 'setup-vr'].includes(s[1])) {
      const r = await page.evaluate(([screen, params]) => {
        const ml = window.__ml, live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden), has = k => live.some(i => i.key === k);
        const step = params.step === 'torso' ? 'framing' : params.step ?? 'permission';
        const want = screen === 'setup' ? ['setup-panel', 'setup-header', 'setup-webcam', 'setup-vr']
          : screen === 'setup-vr' ? ['setup-panel', 'setup-header', ...(ml.menu.xr.active ? [] : ['enter-vr'])]
          : ['framing', 'framing-ok'].includes(step) ? ['setup-panel', 'setup-header', 'camera-preview', 'setup-camera-guide', 'setup-camera-status']
          : ['setup-panel', 'setup-header', 'camera-preview', ...(has('ob-next') ? [] : ['setup-camera-action'])] // shell Next owns Allow / Try again;
        return { missing: want.filter(k => !has(k)), stale: ['ob-panel', 'allow-camera', 'camera-retry'].filter(has) };
      }, [s[1], s[2]]);
      if (r.missing.length || r.stale.length) throw new Error(`Setup capture contract mismatch: ${s[0]} ${mode} ${JSON.stringify(r)}`);
    }
    if (['home-v2-friends-scrolled', 'home-v2-activity-scrolled'].includes(s[0])) {
      const feed = s[0].includes('friends') ? 'friends' : 'activity';
      const valid = await page.evaluate(feed => {
        // Listed rows only: a decorative scroll peek (kit scrollViewport, input disabled) is not a shown entry.
        const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && !i.peeking);
        // Offset = index of the first listed entry among the built list entries (creation order).
        const entries = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && (feed === 'friends' ? /^v2-friend-/ : /^v2-activity-\d+$/).test(i.key ?? ''));
        const offset = entries.findIndex(i => !i.hidden && !i.peeking);
        // A list that fits its panel (rule 5: VR's taller centre fits every friend) has no scroll: it clamps to 0.
        if (!live.some(i => i.key === `v2-${feed}-down`)) return offset === 0 && live.some(i => i.key === (feed === 'friends' ? 'v2-friend-lee' : 'v2-activity-4'));
        return offset === (feed === 'friends' ? 2 : 3) && live.some(i => i.key === `v2-${feed}-up` && !i.disabled)
          && live.some(i => i.key === (feed === 'friends' ? 'v2-friend-lee' : 'v2-activity-3'))
          && !live.some(i => i.key === (feed === 'friends' ? 'v2-friend-sam' : 'v2-activity-0'));
      }, feed);
      if (!valid) throw new Error(`Scrolled ${feed} capture has wrong actual identities: ${mode}`);
    }
    if (!['play', 'pause', 'pause-calibration', 'between', 'confirm'].includes(s[1])) {
      const bars = await page.evaluate(() => {
        if (!window.__mlShotBars) return null; // Other review families keep their own chrome.
        const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
        // Onboarding routes (signup Birthday/Country/Multiplayer, first-run setup) replace the shared bars.
        if (live.some(i => i.key === 'ob-nav')) return window.__mlShotBars.some(b => live.some(i => i.key === b.key)) ? false : null;
        const modeKeys = ['v2-utility-fullscreen', 'v2-utility-vr', 'v2-utility-mode'];
        const expectedMode = 'v2-utility-mode';
        if (live.filter(i => modeKeys.includes(i.key)).length !== 1 || !live.some(i => i.key === expectedMode)
          || live.filter(i => i.key === 'v2-utility-calibrate').length !== 1) return false;
        return window.__mlShotBars.every(b => live.filter(i => i.key === b.key).length === 1
          && live.some(i => i.key === b.key && i.id === b.id && i.root === b.root))
          && live.every(i => i.key?.startsWith('v2-nav-') || (!['Back', 'Home'].includes(i.label) && !/-(back|home)$/.test(i.key)));
      });
      if (bars === false) {
        const why = await page.evaluate(() => { const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
          return { bars: (window.__mlShotBars || []).map(b => [b.key, live.filter(i => i.key === b.key).length, live.some(i => i.key === b.key && i.id === b.id && i.root === b.root)]),
            backHome: live.filter(i => !i.key?.startsWith('v2-nav-') && (['Back', 'Home'].includes(i.label) || /-(back|home)$/.test(i.key))).map(i => i.key) }; });
        throw new Error(`Shared bars must persist without redundant per-screen Back/Home: ${s[0]} ${mode} ${JSON.stringify(why)}`);
      }
    }
    await checkCornerGeometry(page, `${s[0]} ${mode}`);
    await checkBackBounds(page, `${s[0]} ${mode}`);
    await checkWebcamBounds(page, `${s[0]} ${mode}`);
    await checkAccountChipBounds(page, `${s[0]} ${mode}`);
    // text-overflow check (kit.js T): every label on this screen fits its part
    const over = await page.evaluate(() => { const live = new Set([...window.__ml.kit.items].filter((i) => i.alive && !i.removing).map((i) => i.key ?? i.id)); return (window.__mlOverflow ?? []).filter((r) => live.has(r.part)); });
    if (over.length) errors.push(`text overflow on ${s[0]} ${mode}: ${JSON.stringify(over.slice(0, 6))}`);
    if (!checksOnly) {
      if (homeV2Only && s[0] === 'home-v2-free') {
        // Actual current transforms/sizes accompany the required matched Home images.
        // These fixture facts are geometry evidence, not native-input acceptance.
        const facts = await page.evaluate(() => {
          const ml = window.__ml;
          return { viewport: { width: innerWidth, height: innerHeight, devicePixelRatio },
            profile: ml.kit.profile, layout: ml.kit.layout,
            items: [...ml.kit.items].filter(i => i.alive && !i.removing &&
              /^(v2-hero|v2-workouts|v2-card-|v2-carousel-)/.test(i.key ?? '')).map(i => ({
                key: i.key, w: i.w, h: i.h, x: i.x, y: i.y, hidden: i.hidden,
                show: i.show, want: i.want, rootEnabled: i.root.enabled,
                worldTransform: Array.from(i.root.getWorldTransform().data),
              })) };
        });
        writeFileSync(join(out, `${id}-${xr ? 'vr' : 'flat'}-geometry.json`), JSON.stringify(facts, null, 2));
      }
      const png = join(out, `${id}-${xr ? 'vr' : 'flat'}.png`);
      if (xr) {
        for (let i = 0; i < 30; i++) { const b = await page.screenshot({ path: png }); if (b.length > 30000) break; await page.waitForTimeout(80); }
      } else await page.screenshot({ path: png });
      jpg(png, png.replace(/\.png$/, '.jpg')); rmSync(png);
    }
    // The shared header persists across routes; do not leak a notice into the next shot.
    if (s[0].endsWith('-toast')) await page.waitForFunction(() => [...window.__ml.kit.items].some(i =>
      i.alive && !i.removing && i.key === 'v2-top-bar' && i.root.enabled && i.show >= .9), null, { timeout: 6500 });
    if (s[0] === 'home-v2-play-hud' && videoFixture) {
      const pixel = await page.evaluate(() => {
        const c = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'hud-song').canvas;
        return [...c.getContext('2d').getImageData(c.width / 2, c.height / 4, 1, 1).data];
      });
      if (pixel.join() !== '0,119,85,255') throw new Error(`Video frame missing: ${pixel}`);
      console.log('Sample video frame replaced cover', pixel);
    }
    if (['home-v2-preview-boxing', 'home-v2-preview-free'].includes(s[0])) {
      const paid = s[3].account === 'premium';
      const valid = await page.evaluate(paid => {
        const ml = window.__ml, model = ml.previewV2Model();
        const live = key => [...ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === key);
        const videos = model.modifiers.find(m => m.id === 'videos');
        return videos.selected === paid && videos.locked === !paid && Boolean(live('preview-mod-videos').locked) === !paid
          && live('preview-mod-videos').y > live('preview-theme').y && live('preview-playlist-description').label === 'Read More'
          && !model.playlist.unavailableSkippedCount && !live('preview-unavailable-count');
      }, paid);
      if (!valid) throw new Error('Preview videos, description or count mismatch');
      if (!xr && paid) {
        const click = async key => {
          const point = await page.evaluate(key => {
            const ml = window.__ml, it = [...ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === key);
            const r = ml.menu.hands.targetsOnScreen()[it.id];
            return [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
          }, key);
          await page.mouse.click(...point); await page.mouse.move(-10, -10); await page.waitForTimeout(500);
        };
        for (const expected of [false, true]) {
          await click('preview-mod-videos');
          if (await page.evaluate(() => window.__ml.previewV2Model().modifiers.find(m => m.id === 'videos').selected) !== expected) throw new Error('Use Videos toggle failed');
        }
        await click('preview-playlist-description');
        const full = await page.evaluate(() => {
          const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === 'preview-description-copy-text');
          return it && window.__mlShotText.get(it.canvas).join(' ').includes('give yourself time to recover.');
        });
        if (!full) throw new Error('Read More did not render the end of the description');
        console.log('Pro video off/on and Read More passed');
      }
    }
    // Green success auto-advances after1.6s: inspect its draw immediately,
    // without show()'s settling delay, in BOTH passes (also next-only Settings).
    if (['setup-webcam-framing', 'next-settings-camera-framing'].includes(s[0])) {
      await page.evaluate(() => window.__ml.nav.go('setup-webcam', { step: 'framing-ok' }));
      await checkWebcamBounds(page, `framing-ok ${mode}`);
    }
    if (!xr) rows.push({ id, viewport: s[5] || null });
    console.log(checksOnly ? 'checked (images retained)' : 'shot', id, mode);
  }
  await activeContext.close();
  activeContext = null;
}
if (!only.length) writeFileSync(join(out, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Menu layouts: screenshots</title>
<style>body{font:14px system-ui;background:#eef4f8;color:#0B4566;margin:20px}figure{display:inline-block;margin:6px;vertical-align:top}img{width:480px;display:block;border:1px solid #9bb}h2{margin:18px 6px 4px}</style>
<h1>Menu layouts mockup: ${homeV2Only ? 'Home v2 candidates' : nextReleaseOnly ? 'next-release candidates' : 'every screen'}, ${flatOnly ? 'flat only' : 'flat and VR (IWER Quest 3)'}</h1>
<p>Next-release anchors use explicit mock fixture setup. Captures are design candidates, not native-input, service, entitlement, camera or stored-footage proof.</p>
${rows.map(({ id, viewport }) => `<h2>${id}</h2><figure><img src="${id}-flat.jpg"><figcaption>flat ${viewport ? `${viewport.width}×${viewport.height}` : '1600×1000'}</figcaption></figure>${flatOnly || viewport ? '' : `<figure><img src="${id}-vr.jpg"><figcaption>VR (IWER Quest 3 browser mirror, 1280×800)</figcaption></figure>`}`).join('\n')}`);
} finally {
  try { await activeContext?.close(); }
  finally { await browser.close(); server?.close(); }
}
if (errors.length) { console.log('ERRORS\n' + [...new Set(errors)].join('\n')); process.exit(1); }
console.log(`${rows.length} states: ${rows.filter(r => !r.viewport).length} ${flatOnly ? 'flat-only' : 'flat + VR'}, ${rows.filter(r => r.viewport).length} narrow flat-only; no page errors`);
