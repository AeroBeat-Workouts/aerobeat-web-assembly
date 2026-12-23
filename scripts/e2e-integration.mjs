// @ts-check
// End-to-end tests of the menu integration build (Bead aerobeat-web-assembly-jcxy).
// Binding rules: .plans/2026-11-30-aerobeat-verification-standard.md; plan: .plans/2026-12-01-menu-integration.md.
//
// The BUILT page (integration.html + src/integration/app.js, `npx vite build --config
// vite.integration.config.js` -> dist-integration/, or the published /review/integration/ copy): the shared
// menu (src/menu + theme packages) drawn over the real <aero-game>. Every journey runs in a fresh browser
// context (empty library, fresh storage) and is driven the way a person drives it: mouse clicks, touchscreen
// taps, an emulated Meta Quest 3 (IWER: controller ray + trigger, B button) and Chromium's fake webcam playing
// a recorded athlete. BeatSaver is real (no mocks): the home playlists resolve live and every Play / Test
// imports the song through the game. One browser at a time (Pico's RAM is shared); journeys run in order.
//
//   home            page opens; home shows the four live playlists (Silver Songs, Linkin Park, Mega Man,
//                   Game Grumps) on the hero and the three recommendations; no page errors.
//   flat-play       mouse: rec-1 -> preview; Play -> the playlist's first map imports through the game ->
//                   body.hosted, a hosted flat Play session starts; Menu button -> the menu returns on "results" with
//                   that run's result; Back, rec-2 -> a song bubble on its preview plays that song; Menu.
//   flat-test       rec-1 -> Play -> Menu -> results; the "Test" bubble -> a Visual Test runs (playing);
//                   Menu -> results again (purpose visual_test).
//   touch           touchscreen taps (hasTouch context): rec-1 -> preview, Back -> home.
//   settings-theme  More -> Settings lists the theme catalog. Guest: every theme locked ("Premium"); a pick
//                   updates the screen-reader status and switches nothing. With AEROBEAT_API_TOKEN (a paid/admin athlete; the
//                   token is handed to the page through __integration.setApiToken and never printed):
//                   themes unlocked; frutiger-aero bubble -> the menu reloads in frutiger-aero, saved in
//                   localStorage aerobeat.athleteThemeId; page reload + token again -> frutiger-aero; back.
//   library         Library before any download says so; rec-1 -> Play -> Menu; Library lists the
//                   downloaded song; its bubble plays it.
//   vr              IWER Quest 3: Enter VR (menu button); controller ray + trigger hold on rec-1 -> preview;
//                   on Play -> ONE XR session: the menu hides, the game plays hosted in the menu's scene
//                   (requestSession 1, no session end); T-pose -> countdown -> playing; B pauses, the
//                   hosted pause panel offers "B / Y: menu"; B -> aerobeat-hosted-play-end {reason: menu}
//                   -> the menu is back IN VR on results; the in-VR Exit VR pill -> flat (one session end).
//   webcam          fake camera (recorded athlete): "Use camera" -> the production CV runs; both wrists are
//                   seen, move, drive the wrist markers (and a two-wrist hold may select); a click on a
//                   recommendation and on Play starts the game: the menu camera stops (button resets).
//   auth            sign-in gating (src/integration/auth.js). Guest: Settings shows the themes locked and
//                   "Sign in"; Library shows Archive and For You locked ("Premium") and a pick updates the screen-reader status;
//                   "Sign in" navigates to the Cognito hosted page with this page's client_id and
//                   redirect_uri (intercepted, not completed). Free (AEROBEAT_API_TOKEN_FREE) and paid
//                   (AEROBEAT_API_TOKEN) ID tokens go in through __integration.setApiToken (the hosted page
//                   takes no password sign-in in E2E; tokens are never printed): free sees themes locked,
//                   "Account" (Free) and Premium locked; paid sees themes unlocked, "Account" (Premium),
//                   and the archive / For You loaded from the API.
//   vr-signin       IWER Quest 3: Enter VR; More -> Settings -> Sign in (ray + trigger) shows the device-code
//                   place: the user code from the live POST /v1/auth/device on the hero with a QR code of the
//                   approval link (made locally); the poll answers authorization_pending; Cancel stops it.
//                   Approval in a browser is not done here (aerobeat-web-api scripts/validate-device-link.mjs).
//   vr-advance      IWER Quest 3: Enter VR, then a two-song run (short BeatSaver maps 1d436, 268df, as
//                   scripts/e2e-hosted-scene.mjs) started like Play in VR: song 1 T-pose -> plays -> completes;
//                   song 2 starts in the SAME session (requestSession 1, session ends 0) with no T-pose prompt
//                   (game.hostedAdvance), then the run ends on results in VR. Songs play to their end (no seek:
//                   the transport seek is a Visual Test control, and hosted VR runs are Play).
//   sms-consent     adult Account -> SMS: unchecked consent and gated Send, explicit opt-in -> live
//                   sms/start returns sent:false -> editable code screen -> Cancel (never confirm).
//                   Requires AEROBEAT_API_TOKEN_SMS (else _A) and explicit AEROBEAT_SMS_TEST_PHONE.
//   goldens         stable states compared with design/integration-goldens (accepted, else candidate;
//                   a missing one is written as a candidate): a state fails when more than 5% of compared
//                   pixels differ. Diff images + metrics: .tmp/integration-e2e/<run>/.
//
// Usage:
//   node scripts/e2e-integration.mjs                    local static server for dist-integration under
//                                                       /review/integration/ with the public CSP (--local)
//   node scripts/e2e-integration.mjs <url>              a deployment, e.g. https://www.aerobeat-workouts.com/review/integration/
//   --journey=home,vr                                   a subset (default all)
//   --update-candidates[=state,state] --update-reason="..."   rewrite candidate goldens
//   --headed   --gpu (Chromium's GPU path instead of SwiftShader)
// Feature proof (cleared parent browser): existing workout-entitlements VR
// + --today-daily=YYYY-MM-DD --feature-proof[=knees,mixed] [--feature-proof-timeout-ms=600000].
// =preview-views runs admin-on returning setup/cache and native Flow→Boxing→Flow/first Workout.
// =knee-lock runs genuine guest/free row7 locked OFF/Premium plus ordinary free Flow start.
// Other cases require admin-on. --round5-play-mode=flow|boxing selects the knee scenario. One unchanged context;
// .tmp/integration-e2e/public-<stamp>/feature-proof/{matrix.json,*.webm,*.png}.
// Other feature rows remain pending inventory; early native Exit is not full-daily proof.
// Output: PASS/FAIL per step, a final ORACLE line; exit 1 on any failure.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { inspectBeatSaverArchive, computeBeatSaverMapHash } from '@aerobeat/web-vendor-beatsaver';
import { preparationFailureDetails } from '../src/integration/song-preparation.js';
import { installRound5CanvasObserver, captureRound5Snapshot } from './round5-capture-observation.mjs';
import { installRound5BootObserver, assessRound5Boot } from './round5-boot-observation.mjs';
import { menuToastMatches, witnessedBetweenResume } from './round5-checkpoint-witness.mjs';
import { checkSharedMenuExits } from './shared-menu-exits.mjs';
import { workoutAccountConfig } from './workout-account-fixture.mjs';
import { featureProofConfig, readKneeLockFeature, readPreviewViewsFeature, readPreviewFeatureIntent, observeFeatureMediaPipeRequests, installFeatureFailureSanitizer, installKneeFeatureInput, installModifierFeatureObservation, assessMirroredFeature, assessAccessibilityFeature, assessPlaybackFeature } from './feature-proof-scenarios.mjs';
import { installFeatureProofMedia } from './feature-proof-media.mjs';
import { remuxProofVideo } from './remux-proof-video.mjs';
import { installVrLegibilityObserver, loadPublicVrThresholds, captureVrLegibility } from './vr-legibility-observation.mjs';

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const projects = path.resolve(repo, '..');
const args = process.argv.slice(2);
const flag = (name) => { const hit = args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`)); return hit === undefined ? undefined : hit.includes('=') ? hit.slice(hit.indexOf('=') + 1) : true; };
const urlArg = flag('local') === true ? '' : args.find((a) => !a.startsWith('--')) ?? process.env.AEROBEAT_E2E_URL ?? '';
// Round5: --journey=round5-first-vertical --round5-mode=flat|vr
// --round5-play-mode=flow|boxing; --round5-input=mouse|touch (flat only).
// Reuses the actual built entry, camera fixture, IWER runtime, results and disposal below.
// PNGs/probes are capture evidence, NOT approved mockup parity or physical-headset proof.
const ALL = ['home', 'flat-play', 'flat-test', 'touch', 'settings-theme', 'library', 'vr', 'webcam', 'advance', 'controls', 'auth', 'vr-signin', 'vr-advance', 'friends-setup', 'friends', 'friends-privacy', 'sms-consent', 'round5-first-vertical', 'playlist-complete'];
// Opt-in only: --journey=quest2-legibility --round5-play-mode=flow|boxing [--round5-between].
// Uses the unchanged native first-vertical admission/input journey, but Quest2 and privacy-safe angular results.
const quest2Legibility = String(flag('journey') ?? '').split(',').includes('quest2-legibility');
const round5Mode = quest2Legibility ? 'vr' : String(flag('round5-mode') ?? 'flat');
const round5PlayMode = String(flag('round5-play-mode') ?? 'flow');
const round5Input = String(flag('round5-input') ?? 'mouse');
if (!['flat', 'vr'].includes(round5Mode) || !['flow', 'boxing', 'mixed'].includes(round5PlayMode) || !['mouse', 'touch'].includes(round5Input) || (round5Mode === 'vr' && round5Input === 'touch')) throw new Error('Invalid Round5 mode/play-mode/input combination');
const journeyFlag = String(flag('journey') ?? 'all');
const journeys = journeyFlag === 'all' ? ALL : journeyFlag.split(',');
// The focused camera diagnosis is opt-in, never a substitute for the full default suite.
if (!journeys.every((j) => ALL.includes(j) || j === 'round5-camera' || j === 'round5-shared-exits' || j === 'round5-settings-version' || j === 'round5-settings-icon' || j === 'round5-account-capture' || j === 'round5-startup' || j === 'quest2-legibility' || j === 'workout-entitlements')) { console.log(`FAIL setup :: unknown --journey=${journeyFlag} (${ALL.join(' | ')} | all)`); process.exit(1); }
if (quest2Legibility && (journeys.length !== 1 || flag('round5-mode') === 'flat')) throw new Error('quest2-legibility requires its own native VR journey');
// Fail before browser launch when the approved public metrics have not been published/intaken.
// Focused private-review smoke: existing Round5 runner, real guest Flow, no account/options detours.
// Root supplies its built entry URL and sole owned Playwright browser. Captures are candidates only.
if (flag('native-brief-menu') !== undefined && flag('native-brief-menu') !== true) throw new Error('--native-brief-menu accepts only a bare boolean flag; string values cannot fall through to a full journey');
const nativeBriefMenu = flag('native-brief-menu') === true;
if (nativeBriefMenu && (journeys.length !== 1 || journeys[0] !== 'round5-first-vertical' || round5Mode !== 'vr' || !urlArg || !process.env.AEROBEAT_E2E_BROWSER_WS)) throw new Error('--native-brief-menu requires explicit built URL/browser WS and only round5-first-vertical VR');
const vrSmoke = flag('round5-vr-smoke') === true;
if (vrSmoke && (journeys.length !== 1 || journeys[0] !== 'round5-first-vertical' || round5Mode !== 'vr' || round5PlayMode !== 'flow' || flag('round5-between'))) throw new Error('--round5-vr-smoke requires --journey=round5-first-vertical --round5-mode=vr --round5-play-mode=flow (no Between)');
if (vrSmoke && (!urlArg || !process.env.AEROBEAT_E2E_BROWSER_WS)) throw new Error('VR smoke requires an explicit built URL and Root-owned AEROBEAT_E2E_BROWSER_WS; no local server/browser fallback');
const quest2Thresholds = quest2Legibility || vrSmoke ? await loadPublicVrThresholds() : null;
// Explicit fixture clearance is an operator acknowledgement, not an authorization grant.
// This config never inspects token inputs for existing/default journeys; missing inputs fail before launch.
function accountCaptureConfig(names, readFlag, env) {
  if (!names.includes('round5-account-capture')) return null;
  const tier = readFlag('round5-account');
  if (!['free', 'paid'].includes(tier) || readFlag('round5-account-cleared') !== true) throw new Error('Account capture requires --round5-account=free|paid and --round5-account-cleared after fixture/slot approval');
  const free = env.AEROBEAT_API_TOKEN_FREE;
  const paid = tier === 'paid' ? env.AEROBEAT_API_TOKEN : null;
  if (typeof free !== 'string' || !free.trim() || (tier === 'paid' && (typeof paid !== 'string' || !paid.trim()))) throw new Error('Account capture requires supplied cleared free token; paid capture also requires supplied cleared paid token');
  return { tier, free, paid };
}
const accountCapture = accountCaptureConfig(journeys, flag, process.env);
// Opt-in only; fixture authority and genuine credentials validated before any browser/server.
const workoutAccount = workoutAccountConfig(journeys, flag, process.env);
if (workoutAccount && (!urlArg || !process.env.AEROBEAT_E2E_BROWSER_WS || !['flat', 'vr'].includes(round5Mode))) throw new Error('workout-entitlements requires native flat/VR mode, explicit built URL and parent-owned browser; no fallback');
// Exact normal Search → Preview → fixed Expert → Workout regression. Opt-in:
// --journey=workout-entitlements --workout-account=admin-on --workout-account-cleared
// --round5-mode=vr --beatsaver-search="Linkin Park" --beatsaver-map=<C4-approved id>
// Add --beatsaver-expect-ready for the approved cached case; otherwise requires real
// cold pending/Cancel/re-entry/Check/native Play. Never rerun a source as cold after submission.
// Separate --beatsaver-search-only (no map) proves keyboard space/row0 without Workout.
// Separate --vr-theme-smoke proves normal in-session VR world switches incl Aero.
// Requires parent-owned browser + existing real account; never seeds/evicts server content.
const beatSaverSearch = flag('beatsaver-search');
const beatSaverMap = flag('beatsaver-map');
const beatSaverExpectError = flag('beatsaver-expect-error') === true;
const beatSaverExpectReady = flag('beatsaver-expect-ready') === true;
const beatSaverNaturalEnd = flag('beatsaver-natural-end') === true;
if (beatSaverNaturalEnd && (!beatSaverSearch || !beatSaverMap || !beatSaverExpectReady || round5Mode !== 'vr' || beatSaverExpectError)) throw new Error('--beatsaver-natural-end requires the approved cached-ready exact-map VR Search journey');
// Input/containment proof only: native row0 selection, NEVER a Workout submission.
const beatSaverSearchOnly = flag('beatsaver-search-only') === true;
if (flag('beatsaver-search-only') !== undefined && (!beatSaverSearchOnly || !beatSaverSearch || round5Mode !== 'vr' || beatSaverMap || beatSaverExpectReady || beatSaverExpectError)) throw new Error('--beatsaver-search-only requires VR Search alone, without map/ready/error');
if (beatSaverSearch && !beatSaverSearchOnly && !beatSaverMap) throw new Error('Workout Search requires an explicit C4-approved --beatsaver-map; never choose a model source automatically');
if (flag('beatsaver-expect-ready') !== undefined && !beatSaverExpectReady) throw new Error('--beatsaver-expect-ready is a boolean flag');
if (beatSaverExpectReady && (!beatSaverSearch || !beatSaverMap || beatSaverExpectError)) throw new Error('--beatsaver-expect-ready requires Search and an explicit approved map, mutually exclusive with --beatsaver-expect-error');
if (beatSaverExpectError && !beatSaverSearch) throw new Error('--beatsaver-expect-error requires an explicitly arranged real failing Search case');
// Approved free-policy migration: only exact cached5E, native VR Flow, no premium journey.
const guestCached5E = workoutAccount?.kind === 'guest' && beatSaverMap?.toLowerCase() === '5e'
  && beatSaverExpectReady && !beatSaverExpectError && round5Mode === 'vr' && round5PlayMode === 'flow';
if (beatSaverSearch !== undefined && (typeof beatSaverSearch !== 'string' || !beatSaverSearch.trim()
  || (!workoutAccount?.paid && !guestCached5E) || journeys.length !== 1 || !['flat', 'vr'].includes(round5Mode)
  || flag('feature-proof') !== undefined || flag('today-daily') !== undefined || flag('width-world-smoke') !== undefined
  || flag('vr-theme-smoke') !== undefined)) throw new Error('--beatsaver-search requires cleared paid journey or exact cached5E guest VR Flow alone');
if (beatSaverMap !== undefined && (!beatSaverSearch || typeof beatSaverMap !== 'string' || !/^[a-f0-9]+$/iu.test(beatSaverMap))) throw new Error('--beatsaver-map requires --beatsaver-search and a genuine BeatSaver id');
const widthWorldSmoke = flag('width-world-smoke') === true;
if (widthWorldSmoke && (workoutAccount?.kind !== 'admin-on' || flag('workout-account-cleared') !== true
  || journeys.length !== 1 || journeys[0] !== 'workout-entitlements' || round5Mode !== 'vr' || round5PlayMode !== 'boxing'
  || flag('today-daily') !== undefined)) throw new Error('--width-world-smoke requires cleared owned admin-on workout-entitlements VR Boxing, separate from today-daily');
const vrThemeSmoke = flag('vr-theme-smoke') === true;
if (flag('vr-theme-smoke') !== undefined && (!vrThemeSmoke || workoutAccount?.kind !== 'admin-on' || round5Mode !== 'vr'
  || beatSaverSearch || widthWorldSmoke || flag('today-daily') !== undefined || flag('feature-proof') !== undefined)) throw new Error('--vr-theme-smoke requires cleared admin-on workout-entitlements VR alone');
// Urgent exact-day regression, opt-in only; the parent supplies/cleans the same
// genuine owned identities. No date clock override or account/readiness injection.
const todayDaily = flag('today-daily');
const dailyProfile = flag('daily-profile') === true;
if (todayDaily !== undefined && (typeof todayDaily !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(todayDaily)
  || !workoutAccount || (!['guest', 'admin-on'].includes(workoutAccount.kind) && !(workoutAccount.kind === 'free' && flag('feature-proof') === 'knee-lock')) || journeys.length !== 1 || round5Mode !== 'vr')) throw new Error('--today-daily=YYYY-MM-DD requires the cleared guest/admin-on workout-entitlements VR journey, or signed-free knee-lock alone');
if (dailyProfile && !todayDaily) throw new Error('--daily-profile requires --today-daily=YYYY-MM-DD');
if (round5PlayMode === 'mixed' && (!todayDaily || workoutAccount?.kind !== 'admin-on')) throw new Error('Mixed mode requires the approved genuine admin-on today-daily diagnostic');
// Full natural Daily (~16min) stays within the existing20min media bound.
const dailyFullVideo = flag('today-daily-full-video') === true;
const dailyVideo = flag('today-daily-video') === true || dailyFullVideo;
if (dailyVideo && (!todayDaily || flag('feature-proof') !== undefined)) throw new Error('--today-daily-video requires the focused today-daily journey');
const returningPrelude = flag('returning-prelude') === true;
if (returningPrelude && (!todayDaily || !['guest', 'admin-on'].includes(workoutAccount?.kind))) throw new Error('--returning-prelude requires the existing cleared guest/admin-on today-daily VR journey');
const dailyCompletionTimeout = Number(flag('daily-completion-timeout-ms') ?? 3600000);
if (todayDaily && (!Number.isSafeInteger(dailyCompletionTimeout) || dailyCompletionTimeout < 60000 || dailyCompletionTimeout > 7200000)) throw new Error('Invalid --daily-completion-timeout-ms (60000..7200000)');
const featureProof = featureProofConfig(flag, { account: workoutAccount, mode: round5Mode, daily: todayDaily, width: widthWorldSmoke, returning: returningPrelude });
const round5CaptureObservation = flag('round5-capture-observation') === true;
const updateFlag = flag('update-candidates');
const updateCandidates = (state) => updateFlag === true || (typeof updateFlag === 'string' && updateFlag.split(',').includes(state));
const updateReason = typeof flag('update-reason') === 'string' ? String(flag('update-reason')) : null;
const viewport = { width: 1280, height: 720 };
const EXPECTED_PLAYLISTS = [/silver/iu, /linkin park/iu, /mega man/iu, /game grumps/iu];
const goldensDir = path.join(repo, 'design/integration-goldens');
const head = (() => { try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: repo }).toString().trim(); } catch { return '?'; } })();
const stamp = new Date().toISOString().replace(/[-:]/gu, '').replace('T', '-').slice(0, 15);
const runLabel = `${urlArg ? 'public' : 'local'}-${stamp}`;
const outDir = path.join(repo, '.tmp/integration-e2e', runLabel);
mkdirSync(outDir, { recursive: true });
for (const d of ['candidates', 'accepted']) mkdirSync(path.join(goldensDir, d), { recursive: true });

// The public /review/ header (read from the live site 2026-11-30 after the BeatSaver fix; see e2e-vr-visual-test.mjs),
// plus the Cognito token endpoint (sign-in) and the charts bucket (Capture Data uploads) in connect-src,
// as published in policy aerobeat-site-review-v5 (2026-12-01); the auth journey's step 7 checks the
// target's real header.
const FIXED_CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://cdn.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://eu.cdn.beatsaver.com https://na.cdn.beatsaver.com; font-src 'self'; connect-src 'self' blob: data: https://api.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://api.aerobeat-workouts.com https://aerobeat-workouts.auth.us-east-1.amazoncognito.com https://aerobeat-charts-843645575621.s3.amazonaws.com https://aerobeat-charts-843645575621.s3.us-east-1.amazonaws.com https://cdn.jsdelivr.net https://storage.googleapis.com; media-src 'self' blob: https://cfcdn.beatsaver.com https://r2cdn.beatsaver.com; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'";

// ---------- reporting ----------
const results = [];
let currentJourney = '';
const step = (name, pass, detail = '') => {
  // Existing native driver diagnostics can contain poses/text. The angular journey logs no such details.
  if (currentJourney === 'quest2-legibility') { name = `quest2-legibility checkpoint-${results.length + 1}`; detail = ''; }
  results.push({ journey: currentJourney, name, pass }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail ? ' :: ' + detail : ''}`); return pass;
};
class StepFailure extends Error {}
const must = (name, pass, detail = '') => { if (!step(name, pass, detail)) throw new StepFailure(name); };

// ---------- local static server: dist-integration under /review/integration/ with the public CSP ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.ico': 'image/x-icon', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.ply': 'application/octet-stream', '.task': 'application/octet-stream', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.otf': 'font/otf', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.ktx2': 'image/ktx2' };
async function startServer() {
  const root = path.resolve(repo, process.env.AEROBEAT_E2E_DIST ?? 'dist-integration');
  if (!existsSync(path.join(root, 'integration.html'))) { console.log('FAIL setup :: dist-integration/integration.html missing: npx vite build --config vite.integration.config.js'); process.exit(1); }
  const server = http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url ?? '/', 'http://local');
    const rel = decodeURIComponent(pathname.replace(/^\/review\/integration\//u, ''));
    const file = path.normalize(path.join(root, rel === '' || rel === 'index.html' ? 'integration.html' : rel));
    if (!pathname.startsWith('/review/integration/') || !file.startsWith(root + path.sep)) { res.writeHead(404); res.end(); return; }
    try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'content-security-policy': FIXED_CSP, 'cache-control': 'no-cache' }); res.end(body); }
    catch { res.writeHead(404, { 'content-security-policy': FIXED_CSP }); res.end(); }
  });
  // localhost:5173: the AeroBeat API's CORS allows only that origin and the public site, so the
  // page's real API calls (daily playlist) answer here as they do on the published copy.
  // Port 5173 is shared with dev servers and other runs: wait for it (up to 2 min) instead of failing.
  for (let attempt = 0; ; attempt++) {
    try { await new Promise((resolve, reject) => { server.once('error', reject); server.listen(Number(process.env.AEROBEAT_E2E_PORT ?? 5173), '127.0.0.1', () => { server.off('error', reject); resolve(undefined); }); }); break; }
    catch (error) { if (/** @type {any} */ (error).code !== 'EADDRINUSE' || attempt >= 24) throw error; console.log('port 5173 busy; waiting 5 s'); await new Promise((r) => setTimeout(r, 5000)); }
  }
  // A remote browser can reach this dedicated local port through a reverse tunnel at
  // localhost:5173, preserving the real API CORS origin while another Lead owns 5173 here.
  const origin = process.env.AEROBEAT_E2E_BROWSER_ORIGIN ?? `http://localhost:${process.env.AEROBEAT_E2E_PORT ?? 5173}`;
  return { server, url: `${origin}/review/integration/` };
}

// ---------- fake webcam: the recorded athlete, shifted lower-left so raised wrists meet on targets ----------
// (design/theme-demo/aqua-360-camera-probe.mjs, review-e2e.mjs)
const FIXTURE = path.join(projects, 'aerobeat-input-camera-tracking/.testbed/assets/fixtures/flow/swings/left-and-right-hands/same-direction/lr6->lr12/flow_swing_lr6->lr12_repeat_04_take_01.mp4');
// Explicit existing recorded input for mouse/calibration journeys; default motion oracle unchanged.
const Y4M = process.env.AEROBEAT_E2E_CAMERA_Y4M ?? path.join(repo, '.tmp/integration-e2e/cache/person-shifted.y4m');
function fakeCamera() {
  if (existsSync(Y4M)) return Y4M;
  if (process.env.AEROBEAT_E2E_CAMERA_Y4M || !existsSync(FIXTURE)) return null;
  mkdirSync(path.dirname(Y4M), { recursive: true });
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', FIXTURE, '-vf', 'scale=640:360,fps=15,crop=608:240:32:0,pad=640:360:0:120:black', '-pix_fmt', 'yuv420p', Y4M]);
  return Y4M;
}

// ---------- goldens ----------
// strict: full resolution; loose: both images box-averaged to 1/8 resolution first (moving notes blur out).
// A pixel differs when any channel differs by more than `threshold`; a state fails above 5% differing pixels.
const MAX_DIFF_RATIO = 0.05;
const MENU_THRESHOLD = 40;   // review-e2e.mjs: ignores water shimmer and dithering on the theme scenes
const GAME_THRESHOLD = 25;   // e2e-vr-visual-test.mjs
const WATER = [{ x: 0, y: 470, w: 1280, h: 250, why: 'animated water / ground ripples' }];
const VR_WORLD = [...WATER, { x: 0, y: 140, w: 280, h: 160, why: 'drifting cloud (left)' }, { x: 1000, y: 140, w: 280, h: 160, why: 'drifting cloud (right)' }];
const STATES = {
  'friends-privacy-adult': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [], what: 'Real adult Friends privacy: on, all categories shared and searchable; immediate-save checkboxes' },
  'friends-privacy-custom': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [], what: 'Real adult persisted unchecked sharing categories and searchable, with Friends still on' },
  'friends-privacy-off': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [], what: 'Friends disabled: privacy controls remain available and social content is cleared' },
  'friends-privacy-teen': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [], what: 'Teen Friends privacy: score and searchable visibly locked off, 18+; other choices available' },
  'friends-code': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [[560, 190, 330, 90], [1150, 155, 190, 190]], what: 'Friends tab (glass kit), Your code: section pills, code panel with QR, Invite and New code, Back (code and QR masked: per account)' },
  'friends-requests': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [[540, 130, 860, 120]], what: 'Friends tab, Requests: one request with Accept and Decline (handle masked)' },
  'friends-feed': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [[540, 130, 600, 110]], what: 'Friends tab, Feed: a friend\'s workout (handle masked), today, five reaction bubbles' },
  'friends-add': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [], what: 'Friends tab, Add friend: six code boxes (K7 typed), the paged 6-key keypad, Keys n/6, backspace, Send request (disabled until 6)' },
  'friends-home-card': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [[170, 110, 400, 350], [930, 520, 420, 130]], what: 'Home, signed in: the Friends half-card between the recommendations and More (card text masked: per account; hero masked: the daily changes)' },
  'friends-preview-progress': { compare: 'loose', threshold: MENU_THRESHOLD, masks: [[0, 0, 1280, 450]], what: 'Playlist detail (today\'s API playlist): the Your progress block bottom centre between Back and Play with a friend\'s best (upper screen masked: the daily and its art change)' },
  'friends-rights-unchecked': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [[400, 0, 480, 70]], what: 'Third account step: exact rights statement, empty checkbox and disabled Continue' },
  'friends-rights-checked': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [[400, 0, 480, 70]], what: 'Third account step: explicit checked checkbox and enabled Continue before save' },
  'friends-birthday': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [], what: 'Birthday editor: centered month row, -10/<year>/+10 row, Continue and Cancel; December 2 approved revision' },
  'friends-birthday-confirm': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [], what: 'Birthday confirm only: full month/year question, Change and Confirm, Cancel; no steppers' },
  'friends-birthday-edit': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [], what: 'Account birthday re-entry explicitly says date is not retained; Cancel and Continue' },
  'friends-birthday-account': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [[400, 0, 480, 70]], what: 'Account settings: Edit birthday, SMS notifications and Sign out (intentional layout change; existing golden retained)' },
  'sms-consent-unchecked': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [], what: 'SMS opt-in: consent text, initially unchecked checkbox, empty phone and disabled Send' },
  'sms-consent-checked': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [], what: 'SMS opt-in: entered test phone, explicit checked consent and browser time zone, Send enabled before start' },
  'sms-consent-code': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [], what: 'SMS verification after real sent:false: editable code, Confirm, Change phone and Cancel; no confirmation submitted' },
  'friends-handle-cancellable': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [[400, 185, 480, 230]], what: 'Handle suggestions (random names masked), More and Cancel' },
  'friends-age': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [[460, 250, 360, 90], [200, 185, 150, 30], [200, 385, 150, 30], [930, 185, 150, 30]], what: 'First sign-in, age step, year page: Year -10, Year -1, Year +1, Next around the year (follows the current year, masked)' },
  'friends-age-month': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [[460, 260, 360, 60]], what: 'Age, month page: Month −1, Month +1, Year (back), Next around "<Month> <year>" (year masked)' },
  'friends-age-confirm': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [[500, 260, 280, 80]], what: 'Age confirm: "Born February <year>?" with Yes and Change (year masked)' },
  'friends-handle': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [[200, 150, 160, 90], [200, 350, 160, 90], [940, 150, 160, 90]], what: 'Handle step: three suggested names (random, masked) and More around "Pick a handle"' },
  'home-frutiger-aqua': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [{ x: 170, y: 110, w: 400, h: 350, why: 'hero: the playlist of the day (API daily) changes every day' }], what: 'Flat home, frutiger-aqua: the live playlist of the day on the hero and three recommendations (covers from BeatSaver), Library, More, Enter VR / Use camera buttons' },
  'preview-frutiger-aqua': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [], what: 'Flat preview of rec-1 (Linkin Park): hero info, three song bubbles + "more songs", Back, Play' },
  'results-flat': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [], what: 'Flat results after a Play stopped with the Menu button: song title, "Stopped", hits/misses, Play again and Test bubbles' },
  'settings-frutiger-aqua': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [], what: 'More -> Settings as a guest: Theme, current theme, one bubble per catalog theme, each locked ("Premium")' },
  'home-frutiger-aero': { compare: 'strict', threshold: MENU_THRESHOLD, masks: [{ x: 170, y: 110, w: 400, h: 350, why: 'hero: the playlist of the day (API daily) changes every day' }], what: 'Flat home after a paid athlete switched the theme to frutiger-aero in Settings (captured only with AEROBEAT_API_TOKEN)' },
  'game-test-flat': { compare: 'loose', threshold: GAME_THRESHOLD, masks: [{ x: 270, y: 0, w: 70, h: 45, why: 'fps counter' }, { x: 440, y: 470, w: 520, h: 190, why: 'near track lane: notes pass at song-dependent times' }, { x: 200, y: 150, w: 1080, h: 510, why: 'approaching and near notes at song-dependent positions (the whole play area right of the Test panel)' }], what: 'Visual Test of the first Linkin Park map running flat from the results Test bubble: environment, track, HUD, the Menu button' },
  'vr-home': { compare: 'loose', threshold: GAME_THRESHOLD, masks: VR_WORLD, what: 'Just after Enter VR on the menu: frutiger-aqua menu in the headset (emulated Quest 3 left eye), home with the live playlists' },
  'vr-results': { compare: 'loose', threshold: GAME_THRESHOLD, masks: VR_WORLD, what: 'Back in the VR menu after "B / Y: menu" on the hosted pause panel: results of the song, same XR session' }
};
async function compareImages(browser, actualPng, goldenPng, spec) {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    return await page.evaluate(async ({ a, g, mode, masks, threshold }) => {
      const load = async (b64) => createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
      const [ia, ig] = await Promise.all([load(a), load(g)]);
      if (ia.width !== ig.width || ia.height !== ig.height) return { ratio: 1, differing: -1, compared: 0, note: `size ${ia.width}x${ia.height} vs golden ${ig.width}x${ig.height}`, diffPng: null };
      const f = mode === 'loose' ? 8 : 1, w = Math.ceil(ia.width / f), h = Math.ceil(ia.height / f);
      const pixels = (img) => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
      const pa = pixels(ia), pg = pixels(ig);
      const masked = (px, py) => masks.some((m) => px * f + f > m.x && px * f < m.x + m.w && py * f + f > m.y && py * f < m.y + m.h);
      const out = new OffscreenCanvas(w, h), ox = out.getContext('2d'), od = ox.createImageData(w, h);
      let differing = 0, compared = 0;
      for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
        const i = (py * w + px) * 4, grey = 170 + (pa[i] + pa[i + 1] + pa[i + 2]) / 9;
        if (masked(px, py)) { od.data.set([40, 40, 160, 255], i); continue; }
        compared++;
        const d = Math.max(Math.abs(pa[i] - pg[i]), Math.abs(pa[i + 1] - pg[i + 1]), Math.abs(pa[i + 2] - pg[i + 2]));
        if (d > threshold) { differing++; od.data.set([255, 0, 0, 255], i); } else od.data.set([grey, grey, grey, 255], i);
      }
      ox.putImageData(od, 0, 0);
      const blob = await out.convertToBlob({ type: 'image/png' });
      const bytes = new Uint8Array(await blob.arrayBuffer()); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return { ratio: compared ? differing / compared : 1, differing, compared, note: `${mode} ${w}x${h} channel>${threshold}`, diffPng: btoa(bin) };
    }, { a: actualPng.toString('base64'), g: goldenPng.toString('base64'), mode: spec.compare, masks: spec.masks, threshold: spec.threshold });
  } finally { await context.close(); }
}

// ---------- IWER + XR session recorder (e2e-vr-visual-test.mjs) ----------
const iwerPath = process.env.AEROBEAT_IWER ?? path.join(projects, 'aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js');
function recordXrSessions() {
  const rec = { calls: [], ends: 0 };
  /** @type {any} */ (window).__xrRec = rec;
  const dispatch = EventTarget.prototype.dispatchEvent;
  EventTarget.prototype.dispatchEvent = function (event) { if (event?.type === 'end' && 'session' in event) rec.ends++; return dispatch.call(this, event); };
  const xr = navigator.xr;
  if (xr) { const request = xr.requestSession.bind(xr); xr.requestSession = (mode, options) => { rec.calls.push(mode); return request(mode, options); }; }
}

// IWER's Meta xr-standard mapping: squeeze is gamepad button 1, distinct from grip-space poses.
async function holdNativeCalibrationGripButtons(J) {
  const baseline = await J.ev(() => {
    const x = window.__integration, session = x.menu.app.xr.session, events = [];
    if (!x.menu.xr.active || !session) throw new Error('Grip-button calibration requires the actual active XR session');
    const onEvent = e => events.push({ type: e.type, hand: e.inputSource.handedness,
      sameSource: Array.from(session.inputSources).includes(e.inputSource), timestampMs: performance.now() });
    const types = ['squeezestart', 'squeeze', 'squeezeend'];
    for (const type of types) session.addEventListener(type, onEvent);
    const read = phase => {
      const buttons = ['left', 'right'].map(hand => {
        const s = Array.from(session.inputSources).find(s => s.handedness === hand && s.gripSpace && !s.hand);
        const b = s?.gamepad?.buttons[1];
        return { hand, mapping: s?.gamepad?.mapping ?? null, pressed: b?.pressed ?? null, value: b?.value ?? null };
      });
      const native = x.game.getBodyCalibrationSnapshot();
      const sameSession = x.menu.app.xr.session === session && x.menu.xr.active;
      const edges = type => buttons.every(b => events.some(e => e.sameSource && e.hand === b.hand && e.type === type));
      const held = buttons.every(b => b.mapping === 'xr-standard' && b.pressed === true && b.value === 1);
      const released = buttons.every(b => b.mapping === 'xr-standard' && b.pressed === false && b.value === 0);
      const measured = native.source === 'xr' && native.status === 'measured' && native.fresh === true && native.tracking === true && Boolean(native.calibrationId);
      return { buttons, events: events.slice(), native, sameSession,
        ready: sameSession && (phase === 'held' ? held && edges('squeezestart') && measured : released && edges('squeeze') && edges('squeezeend')) };
    };
    // Auto-return can retire live tracking before the next Playwright poll.
    // Retain the first complete, same-frame observation, never a Home snapshot.
    let witness;
    const observe = () => {
      if (witness || x.round5.route !== 'setup-vr') return;
      const sample = read('held');
      if (sample.ready) witness = sample;
    };
    x.menu.app.on('update', observe);
    window.__round5GripHold = { read, held: () => witness, dispose: () => {
      x.menu.app.off('update', observe);
      for (const type of types) session.removeEventListener(type, onEvent);
    } };
    const before = read('held');
    for (const hand of ['left', 'right']) window.__xrDevice.controllers[hand].updateButtonValue('squeeze', 1);
    return before;
  });
  let held, released;
  try {
    must(`${J.j} actual L/R squeeze buttons held with native start events and fresh measured XR calibration`,
      await until(J.page, () => window.__round5GripHold.held()?.ready, null, 30000));
    held = await J.ev(() => window.__round5GripHold.held());
  } finally {
    await J.ev(() => { for (const hand of ['left', 'right']) window.__xrDevice.controllers[hand].updateButtonValue('squeeze', 0); });
    try {
      must(`${J.j} actual L/R squeeze release completes native events and clears gamepad button 1`,
        await until(J.page, () => window.__round5GripHold.read('released').ready, null, 5000));
      released = await J.ev(() => window.__round5GripHold.read('released'));
    } finally { await J.ev(() => { window.__round5GripHold.dispose(); delete window.__round5GripHold; }); }
  }
  return { type: 'iwer-native-grip-button-calibration', baseline, held, released };
}

// Actual public PlayCanvas meshes/TRS only; no configured track spec or injected rig.
function readWidthWorldGeometry() {
  const x = window.__integration, renderer = x.game.graph.renderer, app = renderer.app;
  const calibration = x.game.getBodyCalibrationSnapshot(), rigScale = renderer.xrRigState?.scale;
  const before = window.__widthPrePlay, presentation = x.game.xrPresentation;
  const gameplay = x.game.graph.gameplay.getSnapshot(), session = gameplay.session;
  const sameNativeOwner = Boolean(before && before.app === app && before.rig === x.menu.rig
    && before.xrSession === app?.xr?.session && before.world === x.registry.current().id);
  const sameProfile = Boolean(before?.snapshot?.measuredProfile && presentation?.bodyMetricsProfile === before.snapshot.measuredProfile);
  const playId = presentation?.playCalibrationId ?? null;
  const playCommitted = Boolean(playId && session?.calibrationId === playId && session?.state === 'playing'
    && gameplay.safety?.ready === true && gameplay.safety?.freshCalibrationRequired === false && presentation.lostSinceMs === null);
  const root = app?.root?.findByName('aero-gameplay-world'), track = root?.findByName('track-0');
  const vector = v => v ? { x: v.x, y: v.y, z: v.z } : null;
  const matrixScale = node => {
    const m = node?.getWorldTransform?.().data;
    return m ? { x: Math.hypot(m[0], m[1], m[2]), y: Math.hypot(m[4], m[5], m[6]), z: Math.hypot(m[8], m[9], m[10]) } : null;
  };
  const meshes = node => (node?.findComponents?.('render') ?? []).filter(c => c.enabled !== false && c.entity.enabled).slice(0, 96)
    .flatMap(c => (c.meshInstances ?? []).slice(0, 4).map(mi => {
      const ancestors = []; let parent = c.entity;
      for (let i = 0; parent && i < 6; i++, parent = parent.parent) ancestors.push(String(parent.name).slice(0, 120));
      const scale = matrixScale(mi.node), half = mi.mesh?.aabb?.halfExtents;
      return { entity: String(c.entity.name).slice(0, 120), ancestors, localScale: vector(c.entity.getLocalScale()),
        worldAxisScale: scale, nativeMeshHalfExtents: vector(half), vertices: mi.mesh?.vertexBuffer?.numVertices ?? null,
        primitiveIndexCounts: (mi.mesh?.primitive ?? []).slice(0, 16).map(p => p.count),
        renderedWidthAlongMeshX: half && scale ? 2 * half.x * scale.x : null };
    }));
  const rootScale = matrixScale(root), measured = before?.snapshot, units = measured?.measuredProfile?.units ?? null;
  const metricBoundary = app === x.menu.app && x.menu.xr.active === true && sameNativeOwner && sameProfile && playCommitted
    && measured?.source === 'xr' && measured.status === 'measured' && measured.calibrationId
    && measured.fresh === true && measured.tracking === true && ['m', 'metres', 'meters'].includes(units)
    && Number.isFinite(rigScale) && rigScale > 0 && rootScale && Math.abs(rootScale.x * rigScale - 1) < 0.0001
    && Number.isFinite(presentation?.calibration?.cellMetres) && Math.abs(presentation.calibration.cellMetres * rigScale - 1) < .0001;
  const trackMeshes = meshes(track), widths = trackMeshes.map(m => m.renderedWidthAlongMeshX).filter(n => Number.isFinite(n) && n > 0);
  return { world: x.registry.current().id, route: x.round5.route, mode: x.state.mode,
    session: x.game.graph.gameplay.getSnapshot().session?.state ?? null,
    calibration: { source: calibration.source, status: calibration.status, fresh: calibration.fresh, tracking: calibration.tracking,
      calibrationId: calibration.calibrationId, units: calibration.measuredProfile?.units ?? null, observedArmSpan: calibration.measuredProfile?.armSpanM ?? null },
    beforePlayCalibration: measured ? { source: measured.source, status: measured.status, fresh: measured.fresh, tracking: measured.tracking,
      calibrationId: measured.calibrationId, units, measuredProfile: measured.measuredProfile, observedArmSpan: measured.measuredProfile?.armSpanM ?? null } : null,
    playCalibration: { calibrationId: playId, sessionCalibrationId: session?.calibrationId ?? null, sameNativeOwner, sameProfile, committed: playCommitted,
      bodyMetricsProfile: presentation?.bodyMetricsProfile ?? null, calibration: presentation?.calibration ?? null, rig: renderer.xrRigState ?? null,
      safety: gameplay.safety ?? null },
    rigScaleWorldUnitsPerMetre: Number.isFinite(rigScale) ? rigScale : null, hostedRootWorldScale: rootScale,
    trackEnabled: track?.enabled === true, trackLocalScale: vector(track?.getLocalScale()), trackMeshes,
    widthMetres: metricBoundary && widths.length ? Math.max(...widths) : null,
    widthStatus: metricBoundary && widths.length ? 'observed: live mesh/TRS in calibrated hosted XR metres' : 'unknown: live track or calibrated hosted metric boundary unavailable',
    liveGeometry: meshes(root), xr: { active: x.menu.xr.active, requests: window.__xrRec.calls.length, ends: window.__xrRec.ends } };
}

// Passive metadata only, installed immediately before the native Enter VR gesture.
// No shader creation/finalization, frame scheduling, renderer priming or callback replacement.
function installDailyMenuShaderObserver() {
  if (window.__dailyMenuShaderEntry) return;
  const x = window.__integration, app = x?.menu?.app, xr = app?.xr;
  const rec = { note: 'Menu-host metadata at native entry/observed offscreen render/actual XRManager updates; NOT exact program-wall attribution. Observer overhead included.',
    snapshots: [], xrUpdates: 0, offscreenObservation: 'unknown: no observed 32x32 camera render target' };
  window.__dailyMenuShaderEntry = rec;
  const name = value => typeof value === 'string' ? value.slice(0, 160) : null;
  const shader = s => ({ id: typeof s?.id === 'number' ? s.id : null, name: name(s?.name), ready: typeof s?.ready === 'boolean' ? s.ready : null });
  const device = d => ({ status: d ? 'observed' : 'unknown', id: d?.id ?? null,
    shaderCount: Array.isArray(d?.shaders) ? d.shaders.length : null,
    shaders: Array.isArray(d?.shaders) ? d.shaders.slice(0, 512).map(shader) : null,
    truncated: Array.isArray(d?.shaders) ? d.shaders.length > 512 : null });
  const capture = (phase, observedRenderTarget = null) => {
    if (rec.snapshots.length >= 4) return; // Original entry + one offscreen checkpoint + two actual XR renders.
    try {
      const menuDevice = app?.graphicsDevice, rendererDevice = x?.game?.graph?.renderer?.app?.graphicsDevice;
      const parts = [...(x?.round5?.kit?.items ?? [])].slice(0, 256), owners = [];
      const components = app?.root?.findComponents?.('render');
      for (const component of (components ?? []).slice(0, 128)) {
        let entity = component.entity, part = null;
        for (let depth = 0; entity && depth < 8; depth++, entity = entity.parent) {
          part = parts.find(p => p.root === entity); if (part) break;
        }
        for (const mi of (component.meshInstances ?? []).slice(0, 4)) {
          const material = mi.material, variants = material?.variants;
          owners.push({ entity: name(component.entity?.name), partKey: name(part?.key), materialId: material?.id ?? null,
            materialName: name(material?.name),
            // Public material.variants contains existing Shader pointers. Reading
            // this map never calls getShaderVariant or touches private shader caches.
            shaderVariants: variants instanceof Map ? [...variants.values()].slice(0, 16).map(shader) : null,
            variantsTruncated: variants instanceof Map ? variants.size > 16 : null });
        }
      }
      rec.snapshots.push({ phase, pageTimeMs: performance.now(), actualXrUpdates: rec.xrUpdates,
        xrActive: x?.menu?.xr?.active ?? null, observedRenderTarget, menu: device(menuDevice), gameplayRenderer: device(rendererDevice),
        sameDevice: menuDevice && rendererDevice ? menuDevice === rendererDevice : null,
        materialOwners: components ? owners : null, ownersTruncated: components ? components.length > 128 : null });
    } catch { rec.snapshots.push({ phase, status: 'unknown: metadata read failed', actualXrUpdates: rec.xrUpdates }); }
  };
  capture('before-native-enter-vr');
  if (typeof xr?.on !== 'function' || typeof xr?.off !== 'function') { rec.frameObservation = 'unknown: XRManager updates unavailable'; return; }
  let watchingOffscreen = false;
  const afterOffscreen = () => {
    if (xr.active || !watchingOffscreen) return;
    try {
      // xr-prewarm.js app.render() fires postrender while this exact camera still
      // owns its non-null 32x32 target. Normal flat draws restore null/other targets.
      const target = x?.menu?.context?.camera?.camera?.renderTarget;
      if (!target || target.width !== 32 || target.height !== 32) return;
      app.off('postrender', afterOffscreen); watchingOffscreen = false;
      rec.offscreenObservation = 'observed: non-null 32x32 camera target at actual pre-XR postrender';
      capture('after-observed-32x32-offscreen-render', { nonNull: true, width: target.width, height: target.height,
        colorBufferWidth: target.colorBuffer?.width ?? null, colorBufferHeight: target.colorBuffer?.height ?? null });
    } catch { rec.offscreenObservation = 'unknown: offscreen metadata read failed'; }
  };
  if (typeof app?.on === 'function' && typeof app?.off === 'function') { watchingOffscreen = true; app.on('postrender', afterOffscreen); }
  const update = () => {
    if (!xr.active) return;
    if (watchingOffscreen) { app.off('postrender', afterOffscreen); watchingOffscreen = false; }
    const frame = ++rec.xrUpdates;
    // postrender follows this genuine XR update; do not fabricate/schedule a frame.
    if (typeof app?.once === 'function') app.once('postrender', () => capture(`after-actual-xr-render-${frame}`));
    else capture(`at-actual-xr-update-${frame}-postrender-unknown`);
    if (frame >= 2) xr.off('update', update);
  };
  xr.on('update', update);
}

// ---------- main ----------
let server = null, url = urlArg;
if (!url) { const started = await startServer(); server = started.server; url = started.url; }
const y4m = vrSmoke || nativeBriefMenu ? null : fakeCamera(); // VR smoke never generates or uses a recording.
console.log(`target ${url}${server ? ' (local static server for dist-integration, public CSP)' : ''}; journeys: ${journeys.join(', ')}; out .tmp/integration-e2e/${runLabel}`);
const gl = flag('gpu') === true ? ['--use-angle=vulkan', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
// A shared Spark Playwright server keeps heavy rendering off the coordinator host.
// browser.close() on a connected Browser disposes this connection/its contexts, not BrowserServer.
const browser = process.env.AEROBEAT_E2E_BROWSER_WS ? await chromium.connect(process.env.AEROBEAT_E2E_BROWSER_WS) : await chromium.launch({
  headless: flag('headed') !== true,
  args: [...gl, '--enable-automation', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', ...(y4m ? [`--use-file-for-fake-video-capture=${y4m}`] : [])]
});
const captures = [];
const pageErrors = [];
const beatSaverNetwork = [];
// Passive CDP ExtraInfo retains HTTP status even when CORS hides Playwright's response event.
async function observeBeatSaverNetwork(context, page, journey, rows) {
  const cdp = await context.newCDPSession(page), requests = new Map();
  cdp.on('Network.requestWillBeSent', e => {
    const u = new URL(e.request.url);
    if (u.origin !== 'https://api.beatsaver.com' || rows.length >= 200) return;
    const row = { journey, at: Date.now(), path: u.pathname, method: e.request.method,
      status: null, acao: null, server: null, retryAfter: null, failure: null };
    requests.set(e.requestId, row); rows.push(row);
  });
  cdp.on('Network.responseReceivedExtraInfo', e => {
    const row = requests.get(e.requestId); if (!row) return;
    const headers = Object.fromEntries(Object.entries(e.headers).map(([k, v]) => [k.toLowerCase(), v]));
    Object.assign(row, { status: e.statusCode, acao: headers['access-control-allow-origin'] ?? null,
      server: headers.server ?? null, retryAfter: headers['retry-after'] ?? null });
  });
  cdp.on('Network.loadingFailed', e => {
    const row = requests.get(e.requestId); if (!row) return;
    row.failure = e.errorText;
    if (e.corsErrorStatus) row.corsError = e.corsErrorStatus;
  });
  await cdp.send('Network.enable'); // Observation only: no interception, header or cache changes.
}
let buildInfo = null;

const I = '(/** @type {any} */ (window)).__integration';
/**
 * Chromium logs every non-OK fetch as a console error. The AeroBeat API answers 404 for "no daily
 * today" and 403/404/410/422 for a song package the athlete cannot download; the page handles
 * those (BeatSaver fallback), so they are not page errors. The device-code poll answers 400
 * authorization_pending (429 slow_down) until the athlete approves: expected too.
 * @param {import('playwright').ConsoleMessage} m
 */
const expectedApiAnswer = (m) => /^Failed to load resource: the server responded with a status of (403|404|410|422)/u.test(m.text()) && /^https:\/\/api\.aerobeat-workouts\.com\/v1\/(playlists\/daily|playlists|playlists\/mine|maps\/[^/]+\/[^/]+\/package)$/u.test(m.location().url)
  || (beatSaverSearch && /^Failed to load resource: the server responded with a status of 404/u.test(m.text()) && /^https:\/\/api\.aerobeat-workouts\.com\/v1\/maps\/beatsaver\/[^/]+\/audio\?as=url$/u.test(m.location().url)) // Actual cold-cache audio404; final200+OGG/SHA remain required.
  || (/^Failed to load resource: the server responded with a status of (400|429)/u.test(m.text()) && m.location().url === 'https://api.aerobeat-workouts.com/v1/auth/device/token');   // device-code poll: authorization_pending / slow_down
/** One fresh browser context per journey. */
async function openJourney(journey, { touch = false, xr = false, camera = false, captureViewport = viewport, motion = false } = {}) {
  // Reduced motion keeps captures stable; journeys that check an animation opt out.
  const context = await browser.newContext({ viewport: captureViewport, reducedMotion: motion ? 'no-preference' : 'reduce', ...(touch ? { hasTouch: true } : {}) });
  const mediaPipeRequests = observeFeatureMediaPipeRequests(context); // Cold page AND worker requests, before newPage/navigation.
  // Slot-2 alias: the browser keeps the API's allowed origin (AEROBEAT_E2E_BROWSER_ORIGIN, e.g. localhost:5173)
  // while this run's own server listens on AEROBEAT_E2E_PORT; same served bytes, forwarded unchanged.
  const listenPort = process.env.AEROBEAT_E2E_PORT, aliasOrigin = process.env.AEROBEAT_E2E_BROWSER_ORIGIN;
  if (server && listenPort && aliasOrigin && new URL(aliasOrigin).port !== listenPort) await context.route(`${aliasOrigin}/**`, async (route) => {
    const u = new URL(route.request().url()); u.host = `127.0.0.1:${listenPort}`;
    await route.fulfill({ response: await route.fetch({ url: u.href }) });
  });
  if (vrSmoke) await context.route('**/*', async route => {
    // Guest smoke is read-only real network, never a mocked response or generation/write call.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(route.request().method())) { await route.abort('blockedbyclient'); return; }
    await route.continue();
  });
  if (journey === 'quest2-legibility' || vrSmoke) await context.addInitScript(installVrLegibilityObserver);
  if (vrSmoke) {
    // Installed before navigation: readiness waits cannot erase an earlier stock-menu frame.
    await context.addInitScript(installRound5BootObserver);
  }
  if (vrSmoke || nativeBriefMenu || todayDaily || widthWorldSmoke || journey === 'round5-shared-exits') await context.addInitScript({ content: `window.__captureVrSmokeFrame = ${captureVrSmokeFrame.toString()};` });
  if (round5CaptureObservation && journey !== 'quest2-legibility') {
    await context.addInitScript(installRound5CanvasObserver);
    await context.addInitScript(() => addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.dataset.round5CaptureFreeze = 'css-only';
      style.textContent = '* { animation: none !important; transition: none !important; }';
      document.head.append(style);
    }, { once: true }));
  }
  if (camera || journey === 'flat-play' || journey === 'flat-test' || journey === 'library') await context.grantPermissions(['camera', 'microphone'], { origin: new URL(url).origin }).catch(() => {});
  if (xr) {
    if (!existsSync(iwerPath)) throw new Error(`IWER emulator not found at ${iwerPath} (set AEROBEAT_IWER)`);
    await context.addInitScript({ content: `${readFileSync(iwerPath, 'utf8')}\n;(() => { const profile = IWER.${journey === 'quest2-legibility' || journey === 'workout-entitlements' || vrSmoke ? 'metaQuest2' : 'metaQuest3'}; if (!profile) throw new Error('Required IWER profile unavailable'); const d = new IWER.XRDevice(profile); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();\n;(${recordXrSessions.toString()})();` });
  }
  // Record screen-reader status text for diagnostics, not visual evidence.
  await context.addInitScript(() => { const w = /** @type {any} */ (window); w.__notes = []; addEventListener('DOMContentLoaded', () => { const n = document.getElementById('menu-status'); if (n) new MutationObserver(() => { if (n.textContent) w.__notes.push(n.textContent); }).observe(n, { childList: true, characterData: true, subtree: true }); }); });
  const page = await context.newPage();
  await observeBeatSaverNetwork(context, page, journey, beatSaverNetwork);
  if (flag('daily-p0') === true) {
    const cdp = await context.newCDPSession(page);
    const chunks = [];
    cdp.on('Tracing.dataCollected', e => chunks.push(...e.value));
    await cdp.send('Tracing.start', { categories: 'devtools.timeline,v8.execute,disabled-by-default-v8.cpu_profiler,disabled-by-default-devtools.timeline', options: 'sampling-frequency=1000' });
    const stopTrace = async () => {
      const ended = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
      await cdp.send('Tracing.end'); await ended;
      writeFileSync(path.join(outDir, 'daily-p0-xr-trace.json'), JSON.stringify({ traceEvents: chunks }));
    };
    context.__dailyStopTrace = stopTrace;
  }
  const errors = [], authoringWorkers = [];
  const dailyNetwork = { daily: [], traffic: [], failures: [] }, dailyPending = new Set();
  if (todayDaily || beatSaverSearch) {
    const relevant = raw => {
      const u = new URL(raw);
      return u.origin === 'https://api.aerobeat-workouts.com' && /^\/v1\/(?:playlists\/daily|picks|maps\/[^/]+\/[^/]+(?:\/(?:package|audio))?|(?:jobs|requests)\/[^/]+)$/u.test(u.pathname) ? u : null;
    };
    const selector = value => value && ({ profile: value.profile, mode: value.mode, lane: value.lane, knees: value.knees });
    const failureSanitizer = featureProof ? installFeatureFailureSanitizer() : null;
    if (todayDaily || beatSaverSearch || featureProof?.scenarios.some(s => ['knee-lock', 'preview-views'].includes(s))) {
      // Observe attempts too: a refused/pending paid request must not disappear
      // merely because the response observer has not yet received an answer.
      dailyNetwork.requests = [];
      page.on('request', request => {
        const u = relevant(request.url()); if (!u || dailyNetwork.requests.length >= 4000) return;
        const row = { method: request.method(), path: u.pathname, musicalVariants: null };
        try {
          const value = u.searchParams.get('musicalVariants');
          row.musicalVariants = selector(value ? JSON.parse(value) : request.method() === 'POST' && u.pathname === '/v1/picks' ? request.postDataJSON()?.recipe?.musicalVariants : null) ?? null;
        } catch { row.invalidSelector = true; }
        dailyNetwork.requests.push(row);
      });
    }
    page.on('response', response => {
      const u = relevant(response.url()); if (!u || dailyNetwork.traffic.length >= 4000) return;
      const request = response.request();
      const row = { at: Date.now(), method: request.method(), path: u.pathname, status: response.status() };
      const selected = u.searchParams.get('musicalVariants');
      try { if (selected) row.recipe = selector(JSON.parse(selected)); } catch { row.invalidSelector = true; }
      if (request.method() === 'POST' && u.pathname === '/v1/picks') {
        try {
          const body = request.postDataJSON();
          if (featureProof) row.request = { musicalVariants: selector(body.recipe?.musicalVariants), build: dailyNetwork.build ?? null,
            map: { provider: failureSanitizer({ message: body.provider }).message, mapId: failureSanitizer({ message: body.mapId }).message } };
          else Object.assign(row, { provider: body.provider, mapId: body.mapId, via: body.via, recipe: selector(body.recipe?.musicalVariants) });
        } catch { row.invalidPick = true; }
      }
      dailyNetwork.traffic.push(row);
      if (response.status() >= 400 || u.pathname === '/v1/picks' || /^\/v1\/(jobs|requests)\//u.test(u.pathname) || ((beatSaverSearch || todayDaily) && u.pathname.endsWith('/package'))) {
        const pending = response.json().then(body => {
          if (featureProof && u.pathname === '/v1/picks' && response.status() >= 400) row.failure = failureSanitizer(body);
          if (['queued', 'leased', 'done', 'failed'].includes(body.state)) row.jobState = body.state;
          if (beatSaverSearch || todayDaily) {
            row.chartKey = body.chartKey ?? null; row.packageSha256 = body.packageSha256 ?? null;
            if (body.jobId) row.jobId = body.jobId;
            if (body.message || body.error) row.failure = preparationFailureDetails({ message: body.message ?? body.error?.message ?? body.error, code: body.code ?? body.error?.code }, 'server');
            const location = response.headers().location;
            if (location) row.location = new URL(location, u).pathname; // Never retain signed queries.
            if (Array.isArray(body.packages)) row.family = body.packages.map(p => ({ difficulty: p.difficulty, packageId: p.packageId, packageHash: p.packageHash }));
            if (body.audioManifest) row.audio = { serverDelivered: body.audioManifest.source?.serverDelivered,
              provider: body.audioManifest.source?.provider, mapId: body.audioManifest.source?.mapId,
              versionHash: body.audioManifest.source?.sourceVersionHash, entry: body.audioManifest.source?.entry,
              archiveSha256: body.audioManifest.source?.archiveSha256,
              // Direct provider URL is public, not a signed API audio URL.
              sourceDownloadUrl: body.audioManifest.source?.sourceDownloadUrl,
              leadSeconds: body.audioManifest.edits?.leadSeconds, gainDb: body.audioManifest.edits?.gainDb,
              verify: body.audioManifest.verify?.kind, sha256: body.audioManifest.verify?.sha256 };
          }
          const code = body.code ?? body.error?.code ?? body.error;
          if (typeof code === 'string' && /^[a-z0-9_-]{1,100}$/iu.test(code)) row.errorCode = code;
        }).catch(() => {});
        dailyPending.add(pending); void pending.finally(() => dailyPending.delete(pending));
      }
      if (u.pathname === '/v1/playlists/daily') {
        const pending = response.json().then(body => dailyNetwork.daily.push({ status: response.status(), id: body.id, date: body.date,
          songs: (body.songs ?? []).map(s => ({ provider: s.provider, mapId: s.mapId, seconds: s.seconds })) }))
          .catch(() => dailyNetwork.daily.push({ status: response.status(), unreadable: true }));
        dailyPending.add(pending); void pending.finally(() => dailyPending.delete(pending));
      }
    });
    page.on('requestfailed', request => { const u = relevant(request.url()); if (u && dailyNetwork.failures.length < 100) dailyNetwork.failures.push({ path: u.pathname, method: request.method(), failed: true }); });
  }
  page.on('worker', worker => { if (/\/conversion-worker[^/]*\.js(?:\?|$)/u.test(worker.url())) authoringWorkers.push(worker.url()); });
  page.on('pageerror', (e) => errors.push(`${e.message}${e.stack ? ` @ ${e.stack.split('\n').slice(1, 3).map((l) => l.trim()).join(' < ')}` : ''}`));
  page.on('console', (m) => { if (flag('daily-p0') === true && m.text().startsWith('DAILY-P0-')) console.log(m.text()); if (m.type() === 'error' && !expectedApiAnswer(m) && !(beatSaverExpectError && m.text().startsWith('aerobeat workout preparation failed:'))) errors.push(`${m.text().slice(0, 300)} @ ${m.location().url.split(/[?#]/u)[0]}`); else if (journey !== 'quest2-legibility' && m.type() === 'warning' && /^VR:|aerobeat/iu.test(m.text())) console.log(`  page console: ${m.text().slice(0, 200)}`); });
  const sleep = (ms) => page.waitForTimeout(ms);
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const legibility = [];
  const shot = async (state) => {
    if (journey === 'quest2-legibility') {
      // Flat onboarding is still driven unchanged, but is not VR legibility evidence.
      if (await ev(() => Boolean(window.__integration?.menu?.xr?.active))) legibility.push({ checkpoint: state, ...await captureVrLegibility(page, quest2Thresholds) });
      return; // Do not persist Canvas contents, poses/profiles or the existing broad driver probes.
    }
    if (vrSmoke && await ev(() => Boolean(window.__integration?.menu?.xr?.active))) {
      const angular = await captureVrLegibility(page, quest2Thresholds);
      // Retain unsupported font/coverage codes as limitations, not a fabricated legibility pass.
      legibility.push({ checkpoint: state, ...angular });
      writeFileSync(path.join(outDir, `${state}.legibility.json`), JSON.stringify({ simulatedVR: true, physicalHeadset: false, candidate: true, ...angular }, null, 2));
      const { canvasPng, leftEyePng, ...frame } = await ev(() => window.__captureVrSmokeFrame());
      writeFileSync(path.join(outDir, `${state}-canvas.png`), Buffer.from(canvasPng.split(',')[1], 'base64'));
      writeFileSync(path.join(outDir, `${state}-left-eye.png`), Buffer.from(leftEyePng.split(',')[1], 'base64'));
      writeFileSync(path.join(outDir, `${state}-frame.json`), JSON.stringify(frame, null, 2));
      must(`${state} actual nonblack XR layer readback with native left-eye viewport`, frame.nonblackPixels > 0 && frame.leftNonblackPixels > 0);
    }
    if ((todayDaily || widthWorldSmoke || nativeBriefMenu || journey === 'round5-shared-exits') && await ev(() => Boolean(window.__integration?.menu?.xr?.active))) {
      const { canvasPng, leftEyePng, ...frame } = await ev(() => window.__captureVrSmokeFrame());
      writeFileSync(path.join(outDir, `${state}-canvas.png`), Buffer.from(canvasPng.split(',')[1], 'base64'));
      writeFileSync(path.join(outDir, `${state}-left-eye.png`), Buffer.from(leftEyePng.split(',')[1], 'base64'));
      writeFileSync(path.join(outDir, `${state}-frame.json`), JSON.stringify(frame, null, 2));
      must(`${state} real XR framebuffer and left-eye readback`, frame.nonblackPixels > 0 && frame.leftNonblackPixels > 0);
    }
    let buf = Buffer.alloc(0), observation = null;
    for (let i = 0; i < 40; i++) {
      if (round5CaptureObservation) {
        const captured = await captureRound5Snapshot(page, () => page.screenshot(), { label: state });
        buf = Buffer.from(captured.png); observation = captured.observation;
      } else buf = await page.screenshot();
      if (buf.length > 30000) break;
      await sleep(100);
    }
    writeFileSync(path.join(outDir, `${state}.png`), buf);
    if (observation) writeFileSync(path.join(outDir, `${state}.observation.json`), JSON.stringify({ ...observation, screenshot: `${state}.png`, build: buildInfo }, null, 2));
    captures.push({ state, buf });
  };
  return { context, page, errors, authoringWorkers, mediaPipeRequests, dailyNetwork, dailyPending, sleep, ev, shot, legibility, j: journey };
}

// Signed-in settings-theme/auth fixtures must have genuinely completed birthday, handle and
// account rights setup. A valid tier alone does not mean the base menu is visible. Complete
// setup through its real UI; these journeys must not guess birthdays or silently accept rights.
// ---------- menu helpers ----------
const until = (page, fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout, polling: 100 }).then(() => true, () => false);
const screenOf = (J) => J.ev(() => { const m = (/** @type {any} */ (window)).__integration.menu; return m ? { ...m.screen, moving: m.moving } : null; });
/** No transition running and every visible target on screen, then a fixed pause (review-e2e.mjs settle). */
async function settle(J, ms = 700) {
  await J.sleep(150);
  await until(J.page, () => { const m = (/** @type {any} */ (window)).__integration.menu; if (!m || m.destroyed) return false; const on = m.hands.targetsOnScreen(); return !m.moving && m.targets.filter((o) => o.visible).every((o) => on[o.name]); }, null, 20000);
  await J.sleep(ms);
}
const rects = (J) => J.ev(() => (/** @type {any} */ (window)).__integration.menu.hands.targetsOnScreen());
/** Rest the mouse (it drives the simulated wrists) on a spot clear of every target. */
async function rest(J) {
  const rs = Object.values(await rects(J));
  const spots = [[1250, 360], [30, 360], [640, 700], [30, 30], [1250, 30], [640, 30]];
  const [x, y] = spots.find(([sx, sy]) => rs.every((r) => sx < r.left - 20 || sx > r.right + 20 || sy < r.top - 20 || sy > r.bottom + 20)) ?? spots[0];
  await J.page.mouse.move(x, y, { steps: 2 });
}
/** Wait for the menu to be idle, then click (mouse) or tap (touchscreen) a target's centre. */
async function press(J, name, how = 'mouse') {
  await settle(J, 250);
  const r = (await rects(J))[name];
  if (!r) {
    // Read only the owning screen flags, never tokens, birthday values, handles or consent data.
    const setup = await J.ev(() => {
      const x = (/** @type {any} */ (window)).__integration, s = x.setup;
      return { kitOpen: x.kitHost?.open === true, ageRequired: x.auth.athlete?.ageRequired === true, birthdayOpen: s?.ageOpen === true, handleOpen: s?.handleOpen === true, rightsOpen: s?.rightsOpen === true };
    });
    throw new StepFailure(`${J.j}: target ${name} not on screen (${JSON.stringify(await screenOf(J))}); account setup ${JSON.stringify(setup)}`);
  }
  const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
  if (how === 'touch') await J.page.touchscreen.tap(x, y); else { await J.page.mouse.click(x, y); await rest(J); }
  return { x: Math.round(x), y: Math.round(y) };
}
const waitScreen = (J, id, index, timeout = 15000) => until(J.page, ([i, n]) => { const m = (/** @type {any} */ (window)).__integration.menu; return Boolean(m && !m.destroyed && m.screen.id === i && (n === null || m.screen.index === n) && !m.moving); }, [id, index ?? null], timeout);

/** Open the page: menu up, live playlists shown, game connected. */
async function openPage(J, label = '1') {
  const response = await J.page.goto(url, { waitUntil: 'load', timeout: 90000 });
  const up = await until(J.page, () => Boolean((/** @type {any} */ (window)).__integration?.menu) || (/** @type {any} */ (document.querySelector('aero-game')))?.lifecycle === 'error', null, 90000);
  const startup = await J.ev(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return { ready: Boolean((/** @type {any} */ (window)).__integration?.menu), lifecycle: g?.lifecycle, error: g?.lastError }; });
  must(`${J.j} ${label} game and integration initialize`, up && startup.ready, JSON.stringify(startup));
  const shown = up ? await J.ev(() => (/** @type {any} */ (window)).__integration.contentShown.then(() => 'ok', (e) => `error: ${e?.message ?? e}`)) : 'menu never started';
  await waitScreen(J, 'home', null, 20000);
  await J.ev(() => new Promise((r) => { const g = /** @type {any} */ (document.querySelector('aero-game')); const t = () => (g.graph && g.lifecycle === 'connected' ? r(undefined) : setTimeout(t, 100)); t(); }));
  const info = await J.ev(() => { const x = (/** @type {any} */ (window)).__integration, c = x.content; return { build: x.build, theme: x.registry.current().id, screen: x.menu.screen.id, playlists: [c.playlistOfTheDay, ...c.recommended].map((p) => ({ name: p.name, source: p.source, maps: p.maps.length, first: p.maps[0]?.id })) }; });
  buildInfo ??= info.build;
  must(`${J.j} ${label} open the built page: menu home with the live BeatSaver playlists`, response?.ok() === true && shown === 'ok' && info.screen === 'home' && info.playlists.every((p) => p.maps > 0 && p.source !== 'loading'), `HTTP ${response?.status()} content ${shown}; ${info.playlists.map((p) => `${p.name} (${p.maps})`).join(', ')}; theme ${info.theme}`);
  await rest(J);
  return info;
}
const gameState = (J, includeNativeCalibration = false) => J.ev((includeNativeCalibration) => {
  const g = /** @type {any} */ (document.querySelector('aero-game')), x = (/** @type {any} */ (window)).__integration, s = g.graph?.gameplay.getSnapshot();
  const cv = g.graph?.cv.getStatus(), video = g.graph?.video.describeStatus(), interaction = g.getSnapshot().interaction;
  const startup = { requested: g.sessionStartRequested, lifecycle: g.lifecycle, menuStarting: interaction.menuStarting, documentHidden: document.hidden,
    video: { state: video?.lifecycleState ?? null, lease: video?.leaseState ?? null, readability: video?.readabilityState ?? null, error: video?.lastError ?? null },
    cv: { state: cv?.lifecycleState ?? null, model: cv?.modelStatus ?? null, running: cv?.running ?? null, poses: cv?.poseFrameCount ?? null, error: cv?.lastError ?? null } };
  if (includeNativeCalibration) {
    // One passive final/failure sample. Never retain pose landmarks or change an owner.
    const owner = g.bodyCalibration, model = g.graph?.input?.getCalibrationModel?.();
    const latestPoseTimestampMs = g.graph?.cv?.getLatestPoseFrame?.()?.timestampMs ?? null;
    startup.calibration = {
      body: g.getBodyCalibrationSnapshot?.() ?? null,
      owner: owner ? { source: owner.source, status: owner.status, running: owner.running,
        graphCurrent: owner.graph === g.graph, cameraIdentity: owner.cameraIdentity ?? null,
        measuredAt: Number.isFinite(owner.measuredAt) ? owner.measuredAt : null, lastPoseTimestamp: owner.lastPoseTimestamp ?? null } : null,
      input: { model: model ? { timestampMs: model.timestampMs, calibrationId: model.calibrationId,
        calibrationState: model.calibrationState, readiness: model.readiness, invalidationReason: model.invalidationReason,
        freshCalibrationRequired: model.freshCalibrationRequired, sourceIdentity: model.sourceIdentity,
        trackingLossPauseMs: model.interpretation?.calibrationDefaults?.trackingLossPauseMs ?? null } : null,
        metrics: g.graph?.input?.captureBodyMetrics?.() ?? null },
      latestPoseTimestampMs, poseAgeMs: Number.isFinite(latestPoseTimestampMs) ? performance.now() - latestPoseTimestampMs : null,
      cameraIdentity: g.lastCameraIdentity ?? null
    };
    const buttons = [
      ...[...document.querySelectorAll('.aerobeat-vr-button')].map(element => ({ element, owner: 'document', host: document.body })),
      ...[...(g.shadowRoot?.querySelectorAll('[data-role=vr-button]') ?? [])].map(element => ({ element, owner: 'aero-game.shadowRoot', host: g }))
    ].map(({ element, owner, host }) => {
      const style = getComputedStyle(element), hostStyle = getComputedStyle(host), rect = element.getBoundingClientRect();
      let ancestorHidden = false;
      for (let node = element.parentElement ?? element.getRootNode?.().host; node; node = node.parentElement ?? node.getRootNode?.().host) {
        const parentStyle = getComputedStyle(node);
        if (node.hidden || parentStyle.display === 'none' || parentStyle.opacity === '0') { ancestorHidden = true; break; }
      }
      return { owner, label: element.textContent?.trim() ?? '', hidden: element.hidden, ancestorHidden,
        display: style.display, visibility: style.visibility, opacity: style.opacity,
        width: rect.width, height: rect.height, hostHidden: host.hidden,
        hostDisplay: hostStyle.display, hostVisibility: hostStyle.visibility,
        cssVisible: !element.hidden && !ancestorHidden && rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility === 'visible' && style.opacity !== '0' };
    });
    startup.domVrButtons = { count: buttons.length, cssVisibleCount: buttons.filter(button => button.cssVisible).length,
      bodyHosted: document.body.classList.contains('hosted'), buttons };
  }
  return { startup, body: document.body.classList.contains('hosted'), back: !document.getElementById('back-to-menu').hidden, nativeHud: Boolean(['playing', 'paused'].includes(x.round5?.route) && [...x.round5.kit.items].some((p) => !p.removing && ['hud-pause', 'pause-quit'].includes(p.key))), mode: x.state.mode, run: x.state.run && { purpose: x.state.run.purpose, map: x.state.run.map.id, song: x.state.run.map.songName, playlist: x.state.run.playlist.name, xr: x.state.run.xr }, purpose: s?.session?.purpose ?? null, state: s?.session?.state ?? null, note: document.getElementById('menu-status').textContent, error: g.lastError?.message ?? null };
}, includeNativeCalibration);
/** After Play / Test / a song bubble: wait for the real import and the session start. */
async function waitForRun(J, purpose, label) {
  const t0 = Date.now();
  await until(J.page, (p) => { const g = /** @type {any} */ (document.querySelector('aero-game')), s = g.graph?.gameplay.getSnapshot().session;
    const nativeXr = window.__integration?.menu.xr.active && window.__integration.round5?.route === 'playing' && s?.state === 'playing';
    return (document.body.classList.contains('hosted') && g.hostedFlat || nativeXr) && Boolean(g.sessionStartRequested) && s?.purpose === p && !['idle', 'stopped', 'completed'].includes(s?.state); }, purpose, 150000);
  if (purpose === 'visual_test') await until(J.page, () => (/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state === 'playing', null, 30000);
  const s = await gameState(J);
  const scene = await J.ev(() => {
    const g = document.querySelector('aero-game'), m = window.__integration.menu;
    const shown = (e) => { if (!e) return false; const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.display !== 'none' && s.visibility !== 'hidden'; };
    // syncBetween presents Up next during initial calibration and countdown, before the Pause HUD exists.
    const host = window.__integration.round5, session = g.graph.gameplay.getSnapshot().session;
    const upNext = Boolean(g.hostedFlat && host?.route === 'between' && ['calibrating', 'countdown'].includes(session?.state)
      && ['between-panel', 'between-song', 'between-exit'].every(key => [...host.kit.items].some(p => p.key === key
        && p.alive && !p.hidden && !p.removing && p.want === 1 && (key !== 'between-exit' || !p.disabled))));
    return { upNext, hostedFlat: Boolean(g.hostedFlat), nativeXr: Boolean(m.xr.active && host?.route === 'playing'), started: g.sessionStartRequested, sameApp: g.graph.renderer.app === m.app, menuCanvas: shown(m.app.graphicsDevice.canvas), gameCanvas: shown(g.shadowRoot.querySelector("canvas[data-role='renderer']")), environment: shown(g.shadowRoot.querySelector('.environment')), menuHidden: m.hidden, nativeGameplayUi: Boolean((upNext || ['playing', 'paused'].includes(host?.route)) && m.targets.every((p) => !p.root.enabled && p.handle.disabled)) };
  });
  must(`${J.j} ${label.split(' ')[0]}a gameplay shares the menu world and canvas, with no DOM gameplay world`, (scene.hostedFlat || scene.nativeXr) && scene.started && scene.sameApp && scene.menuCanvas && !scene.gameCanvas && !scene.environment && (scene.menuHidden || scene.nativeGameplayUi), JSON.stringify({ scene, state: s }));
  must(`${J.j} ${label}`, (s.body || scene.nativeXr) && (s.back || s.nativeHud || scene.upNext) && s.mode === 'game' && s.purpose === purpose && !['idle', 'stopped', 'completed'].includes(s.state ?? 'idle') && (purpose !== 'visual_test' || s.state === 'playing'), `${((Date.now() - t0) / 1000).toFixed(1)} s; ${JSON.stringify(s)}`);
  return s;
}
/** The library holds the BeatSaver map (its reimport source id) and has it selected. */
const libraryHas = (J, mapId) => J.ev(async (id) => {
  const g = /** @type {any} */ (document.querySelector('aero-game')), collections = g.libraryView.collections ?? [];
  const sources = await Promise.all(collections.map(async (c) => { const src = await g.graph.authoring.getCollectionReimportSource(c.collectionId).catch(() => null); return { collectionId: c.collectionId, songName: c.songName, sourceId: src?.sourceId ?? null }; }));
  return { sources, selected: g.libraryView.selectedCollectionId, has: sources.some((x) => String(x.sourceId).toLowerCase() === id.toLowerCase()) };
}, mapId);
/** The flat Menu button: the run stops and the menu comes back on results. */
async function menuButtonToResults(J, label, expectMap, expectPurpose, how = 'mouse', activateNative = null) {
  if (activateNative) await activateNative();
  else if (how === 'touch') await J.page.locator('#back-to-menu').tap();
  else await J.page.locator('#back-to-menu').click();
  const back = activateNative
    ? await until(J.page, () => window.__integration.round5.route === 'results' && !window.__integration.menu.moving, null, 20000)
    : await waitScreen(J, 'results', null, 20000);
  await settle(J);
  const r = await J.ev((shared) => { const x = (/** @type {any} */ (window)).__integration, g = /** @type {any} */ (document.querySelector('aero-game')); return { screen: shared ? x.round5.route : x.menu.screen.id, hidden: x.menu.hidden, body: document.body.classList.contains('hosted'), mode: x.state.mode, lastResult: x.state.lastResult && { purpose: x.state.lastResult.purpose, map: x.state.lastResult.map.id, end: x.state.lastResult.end, hits: x.state.lastResult.hits, misses: x.state.lastResult.misses }, session: g.graph.gameplay.getSnapshot().session?.state }; }, Boolean(activateNative));
  must(`${J.j} ${label}`, back && r.screen === 'results' && !r.hidden && !r.body && r.mode === 'menu' && r.lastResult?.map === expectMap && r.lastResult?.purpose === expectPurpose && r.lastResult?.end === 'stopped', JSON.stringify(r));
  return r;
}
const noErrors = (J, label) => step(`${J.j} ${label} no page errors`, J.errors.length === 0, J.errors.slice(0, 4).join(' | '));
/** Play the first map of rec-1's playlist from its preview (the common prefix of several journeys). */
async function playRec1(J, n) {
  await press(J, 'rec-1');
  must(`${J.j} ${n}a mouse click on rec-1 opens its playlist preview`, await waitScreen(J, 'preview', 1), JSON.stringify(await screenOf(J)));
  const map = await J.ev(() => { const p = (/** @type {any} */ (window)).__integration.content.recommended[0]; return { id: p.maps[0].id, song: p.maps[0].songName, playlist: p.name }; });
  await press(J, 'play');
  await waitForRun(J, 'play', `${n}b Play imports "${map.song}" (${map.id}) from BeatSaver through the game and starts a Play session`);
  return map;
}

// ======== journeys ========
async function home(J) {
  const info = await openPage(J);
  const names = info.playlists.map((p) => p.name);
  // The playlist of the day is the API's daily when one is released (it changes daily), else the
  // BeatSaver catalog's; the three recommendations are always the catalog's.
  const sources = await J.ev(() => (/** @type {any} */ (window)).__integration.content.sources ?? null);
  const dayOk = sources?.playlistOfTheDay === 'api-daily' ? Boolean(names[0]) : EXPECTED_PLAYLISTS[0].test(names[0] ?? '');
  must(`${J.j} 2 home shows the playlist of the day (API daily, else Silver Songs) and the three catalog recommendations (Linkin Park, Mega Man, Game Grumps)`, dayOk && EXPECTED_PLAYLISTS.slice(1).every((re, i) => re.test(names[i + 1] ?? '')), JSON.stringify({ names, sources }));
  const shown = await J.ev(() => { const m = (/** @type {any} */ (window)).__integration.menu, on = m.hands.targetsOnScreen(); return { visible: m.targets.filter((o) => o.visible).map((o) => o.name), onScreen: Object.keys(on), vr: document.querySelector('.aerobeat-vr-button')?.textContent ?? null, camera: document.querySelector('.aerobeat-camera-button')?.textContent ?? null, note: document.getElementById('menu-status').textContent }; });
  must(`${J.j} 3 hero, three recommendations, Library and More on screen; Use camera button; no error in screen-reader status`, ['hero', 'rec-1', 'rec-2', 'rec-3', 'library', 'more'].every((n) => shown.onScreen.includes(n)) && shown.camera === 'Use camera' && !/could not/iu.test(shown.note), JSON.stringify(shown));
  await settle(J, 1200);
  await shot(J, 'home-frutiger-aqua');
  noErrors(J, '4');
}

async function flatPlay(J) {
  await openPage(J);
  await press(J, 'rec-1');
  must(`${J.j} 2 mouse click on rec-1 opens its playlist preview`, await waitScreen(J, 'preview', 1), JSON.stringify(await screenOf(J)));
  await settle(J, 900);
  await shot(J, 'preview-frutiger-aqua');
  const map = await J.ev(() => { const p = (/** @type {any} */ (window)).__integration.content.recommended[0]; return { id: p.maps[0].id, song: p.maps[0].songName, playlist: p.name }; });
  await press(J, 'play');
  const run = await waitForRun(J, 'play', `3 Play imports "${map.song}" (${map.id}) from BeatSaver through the game and starts a Play session`);
  must(`${J.j} 3a the run is the playlist's first map`, run.run?.map === map.id && run.run?.purpose === 'play' && run.run?.xr === false, JSON.stringify(run.run));
  const theme = await J.ev(() => { const x = (/** @type {any} */ (window)).__integration; return { resolved: x.state.theme, running: x.menu.theme.id }; });
  must(`${J.j} 3c playlist start resolved the theme (guest, no playlist theme: default frutiger-aqua)`, theme.resolved?.source === 'default' && theme.resolved?.themeId === 'frutiger-aqua' && theme.running === 'frutiger-aqua', JSON.stringify(theme));
  const lib = await libraryHas(J, map.id);
  must(`${J.j} 3b the map is in the game's library and selected`, lib.has && lib.sources.find((x) => String(x.sourceId).toLowerCase() === map.id.toLowerCase())?.collectionId === lib.selected, JSON.stringify(lib));
  await J.sleep(1500);
  await menuButtonToResults(J, '4 Menu button: the run stops, the menu is back on results with this run', map.id, 'play');
  await shot(J, 'results-flat');
  // 5. A song bubble on a preview plays that song.
  await press(J, 'back');
  must(`${J.j} 5 Back returns home`, await waitScreen(J, 'home'), JSON.stringify(await screenOf(J)));
  await press(J, 'rec-2');
  must(`${J.j} 5a rec-2 opens its preview`, await waitScreen(J, 'preview', 2), JSON.stringify(await screenOf(J)));
  const bubble = await J.ev(() => { const x = (/** @type {any} */ (window)).__integration, p = x.content.recommended[1]; return { playlist: p.name, ids: p.maps.map((m) => m.id) }; });
  await press(J, 'bubble-1');
  const song = await waitForRun(J, 'play', '5b the first song bubble on the preview imports and plays that song');
  must(`${J.j} 5c the song is from rec-2's playlist`, Boolean(song.run && bubble.ids.includes(song.run.map) && song.run.playlist === bubble.playlist), JSON.stringify({ run: song.run, playlist: bubble.playlist }));
  await menuButtonToResults(J, '6 Menu button: results for the bubble song', song.run.map, 'play');
  noErrors(J, '7');
}

async function flatTest(J) {
  await openPage(J);
  const map = await playRec1(J, '2');
  await menuButtonToResults(J, '3 Menu button: results', map.id, 'play');
  await press(J, 'bubble-2');   // results items: Play again, Test
  await waitForRun(J, 'visual_test', '4 the Test bubble on results runs a Visual Test of the same song (playing)');
  const run = await gameState(J);
  must(`${J.j} 4a the Test run is the same map`, run.run?.map === map.id && run.run?.purpose === 'visual_test', JSON.stringify(run.run));
  await J.page.mouse.move(1270, 700);
  await J.sleep(2000);
  await shot(J, 'game-test-flat');
  await menuButtonToResults(J, '5 Menu button: results of the Test run', map.id, 'visual_test');
  noErrors(J, '6');
}

async function touch(J) {
  await openPage(J);
  const has = await J.ev(() => navigator.maxTouchPoints);
  const at = await press(J, 'rec-1', 'touch');
  must(`${J.j} 2 a touchscreen tap on rec-1 opens its playlist preview`, await waitScreen(J, 'preview', 1), `maxTouchPoints ${has}; tap at ${JSON.stringify(at)}; ${JSON.stringify(await screenOf(J))}`);
  await press(J, 'back', 'touch');
  must(`${J.j} 3 a tap on Back returns home`, await waitScreen(J, 'home'), JSON.stringify(await screenOf(J)));
  await press(J, 'more', 'touch');
  must(`${J.j} 4 a tap on More opens More`, await waitScreen(J, 'more'), JSON.stringify(await screenOf(J)));
  noErrors(J, '5');
}

async function settingsTheme(J) {
  await openPage(J);
  await J.ev(() => localStorage.removeItem('aerobeat.athleteThemeId'));
  await press(J, 'more');
  must(`${J.j} 2 More opens the More place`, await waitScreen(J, 'more'), JSON.stringify(await screenOf(J)));
  await press(J, 'bubble-1');   // Settings
  must(`${J.j} 3 the Settings bubble opens Settings`, await waitScreen(J, 'settings'), JSON.stringify(await screenOf(J)));
  await settle(J, 900);
  await shot(J, 'settings-frutiger-aqua');
  const place = () => J.ev(() => { const x = (/** @type {any} */ (window)).__integration; return { tier: x.state.athleteTier, items: x.settingsPlace().items.filter((it) => it.action === 'theme').map((it) => ({ id: it.themeId, sub: it.sub, locked: it.locked })) }; });
  const guest = await place();
  const aero = guest.items.findIndex((it) => it.id === 'frutiger-aero');
  must(`${J.j} 3a guest: Settings lists the catalog themes (frutiger-aqua, frutiger-aero), all locked "Premium"`, aero >= 0 && guest.items.some((it) => it.id === 'frutiger-aqua') && guest.tier === null && guest.items.every((it) => it.locked && it.sub === 'Premium'), JSON.stringify(guest));
  // A guest's pick updates the screen-reader status and switches nothing.
  await J.ev(() => { (/** @type {any} */ (window)).__notes = []; });
  await press(J, `bubble-${aero + 1}`);
  await until(J.page, () => (/** @type {any} */ (window)).__notes.some((n) => /premium/iu.test(n)), null, 10000);
  await J.sleep(1500);
  const g1 = await J.ev(() => { const x = (/** @type {any} */ (window)).__integration; return { theme: x.menu.theme.id, current: x.registry.current().id, stored: localStorage.getItem('aerobeat.athleteThemeId'), screen: x.menu.screen.id, notes: (/** @type {any} */ (window)).__notes, canvases: document.querySelectorAll('#menu canvas').length }; });
  must(`${J.j} 4 guest: picking frutiger-aero sets the Premium screen-reader status and does NOT switch or save`, g1.theme === 'frutiger-aqua' && g1.current === 'frutiger-aqua' && g1.stored === null && g1.canvases === 1 && g1.notes.some((n) => /premium/iu.test(n)), JSON.stringify(g1));
  noErrors(J, '4a');
  // Paid athlete (needs AEROBEAT_API_TOKEN, an athlete with tier paid or admin; never printed).
  const token = process.env.AEROBEAT_API_TOKEN ?? '';
  if (!token) { console.log(`SKIP ${J.j} 5-8 paid picker: AEROBEAT_API_TOKEN not set`); return; }
  const setToken = () => J.ev((t) => (/** @type {any} */ (window)).__integration.setApiToken(t), token);
  const tier = await setToken();
  const paid = await place();
  must(`${J.j} 5 token set: GET /v1/me tier is a picker tier, Settings themes unlocked`, (tier === 'paid' || tier === 'admin') && paid.items.every((it) => !it.locked && it.sub !== 'Premium'), JSON.stringify(paid));
  await press(J, `bubble-${aero + 1}`);
  const switched = await until(J.page, () => { const x = (/** @type {any} */ (window)).__integration, m = x.menu; return Boolean(m && !m.destroyed && m.theme.id === 'frutiger-aero' && m.screen.id === 'settings' && !m.moving); }, null, 60000);
  const s1 = await J.ev(() => { const x = (/** @type {any} */ (window)).__integration; return { theme: x.menu.theme.id, current: x.registry.current().id, stored: localStorage.getItem('aerobeat.athleteThemeId'), screen: x.menu.screen.id, canvases: document.querySelectorAll('#menu canvas').length, vr: document.querySelectorAll('.aerobeat-vr-button').length, cam: document.querySelectorAll('.aerobeat-camera-button').length }; });
  must(`${J.j} 6 paid: picking frutiger-aero reloads the menu in frutiger-aero, back on Settings, saved as aerobeat.athleteThemeId`, switched && s1.theme === 'frutiger-aero' && s1.current === 'frutiger-aero' && s1.stored === 'frutiger-aero' && s1.canvases === 1 && s1.cam === 1 && s1.vr <= 1, JSON.stringify(s1));
  await press(J, 'back');
  must(`${J.j} 6a Back returns home (frutiger-aero, live playlists)`, await waitScreen(J, 'home'), JSON.stringify(await screenOf(J)));
  must(`${J.j} 6a.1 Friends Home target returns on the replacement theme`, await until(J.page, () => Object.keys((/** @type {any} */ (window)).__integration.menu.hands.targetsOnScreen()).some((n) => n.startsWith('home-friends#')), null, 20000));
  await settle(J, 1500);
  await shot(J, 'home-frutiger-aero');
  await J.page.reload({ waitUntil: 'load' });
  const reloaded = await until(J.page, () => Boolean((/** @type {any} */ (window)).__integration?.menu), null, 180000);
  must(`${J.j} 6b the page reloads with the menu`, reloaded, reloaded ? '' : 'no menu 180 s after reload');
  await J.ev(() => (/** @type {any} */ (window)).__integration.contentShown.catch(() => {}));
  await waitScreen(J, 'home', null, 20000);
  const before = await J.ev(() => (/** @type {any} */ (window)).__integration.menu.theme.id);
  await setToken();   // the token lives in memory only: reapplied after the reload
  const restored = await until(J.page, () => { const m = (/** @type {any} */ (window)).__integration.menu; return Boolean(m && !m.destroyed && m.theme.id === 'frutiger-aero' && !m.moving); }, null, 60000);
  const s2 = await J.ev(() => { const x = (/** @type {any} */ (window)).__integration; return { theme: x.menu.theme.id, tier: x.state.athleteTier, stored: localStorage.getItem('aerobeat.athleteThemeId') }; });
  must(`${J.j} 7 after a reload (guest until the token is reapplied) the paid athlete's frutiger-aero comes back`, before === 'frutiger-aqua' && restored && s2.theme === 'frutiger-aero' && s2.stored === 'frutiger-aero', JSON.stringify({ before, ...s2 }));
  await waitScreen(J, 'home', null, 20000);
  await rest(J);
  await press(J, 'more');
  await waitScreen(J, 'more');
  await press(J, 'bubble-1');
  await waitScreen(J, 'settings');
  const aqua = (await place()).items.findIndex((it) => it.id === 'frutiger-aqua');
  await press(J, `bubble-${aqua + 1}`);
  const back = await until(J.page, () => { const m = (/** @type {any} */ (window)).__integration.menu; return Boolean(m && !m.destroyed && m.theme.id === 'frutiger-aqua' && !m.moving); }, null, 60000);
  const s3 = await J.ev(() => ({ theme: (/** @type {any} */ (window)).__integration.menu.theme.id, stored: localStorage.getItem('aerobeat.athleteThemeId') }));
  must(`${J.j} 8 paid: switching back to frutiger-aqua works and is saved`, back && s3.theme === 'frutiger-aqua' && s3.stored === 'frutiger-aqua', JSON.stringify(s3));
  await waitScreen(J, 'settings');
  await press(J, 'back');
  must(`${J.j} 8a Back returns Home after the second theme replacement`, await waitScreen(J, 'home'), JSON.stringify(await screenOf(J)));
  must(`${J.j} 8b Friends Home target returns after the second replacement`, await until(J.page, () => Object.keys((/** @type {any} */ (window)).__integration.menu.hands.targetsOnScreen()).some((n) => n.startsWith('home-friends#')), null, 20000));
  noErrors(J, '9');
}

async function library(J) {
  await openPage(J);
  // Record what the host puts on the Library place (the menu draws it; its items are what selection passes on).
  await J.ev(() => { const w = /** @type {any} */ (window), m = w.__integration.menu, set = m.setPlace.bind(m); w.__places = {}; m.setPlace = (id, spec) => { w.__places[id] = spec; return set(id, spec); }; });
  await press(J, 'library');
  must(`${J.j} 2 Library opens`, await waitScreen(J, 'library'), JSON.stringify(await screenOf(J)));
  const empty = await J.ev(() => (/** @type {any} */ (window)).__integration.game.libraryView.songs?.length ?? 0);
  step(`${J.j} 2a a fresh browser has no downloaded songs`, empty === 0, `${empty} songs`);
  await press(J, 'back');
  await waitScreen(J, 'home');
  const map = await playRec1(J, '3');
  await menuButtonToResults(J, '3c Menu button: results', map.id, 'play');
  await press(J, 'back');
  await waitScreen(J, 'home');
  await J.sleep(600);   // refreshLibraryPlace debounce
  await press(J, 'library');
  must(`${J.j} 4 Library opens again`, await waitScreen(J, 'library'), JSON.stringify(await screenOf(J)));
  const lib = await J.ev(() => { const w = /** @type {any} */ (window), g = w.__integration.game, m = w.__integration.menu, place = w.__places.library; return { songs: (g.libraryView.songs ?? []).map((s) => s.songName), place: place && { lines: place.lines, items: place.items.map((it) => ({ title: it.title, collectionId: Boolean(it.collectionId), premium: it.action === 'premium', locked: it.locked ?? null })) }, bubbles: m.targets.filter((o) => o.visible && o.name.startsWith('bubble-')).map((o) => o.name) }; });
  // Downloaded songs remain first; My Music requires sign-in and Archive/For You require Premium.
  const songItems = lib.place?.items.filter((it) => it.collectionId) ?? [], premiumItems = lib.place?.items.filter((it) => it.premium) ?? [];
  const myMusic = lib.place?.items.find((it) => it.title === 'My Music');
  must(`${J.j} 4a Library lists the downloaded song, sign-in-only My Music and locked Premium entries`, lib.songs.length === 1 && songItems.length === 1 && lib.place?.items[0].title === lib.songs[0] && lib.place.items[0].collectionId && myMusic?.locked === true && premiumItems.length === 2 && premiumItems.every((it) => it.locked) && lib.bubbles.length === lib.place.items.length, JSON.stringify({ ...lib, expected: map.song }));
  await press(J, 'bubble-1');
  const run = await waitForRun(J, 'play', '5 selecting the downloaded song plays it');
  must(`${J.j} 5a the run comes from the library`, run.run?.playlist === 'Library' && run.run?.song === lib.songs[0], JSON.stringify(run.run));
  await J.page.locator('#back-to-menu').click();
  must(`${J.j} 6 Menu button returns to results`, await waitScreen(J, 'results', null, 20000), JSON.stringify(await screenOf(J)));
  await J.page.waitForFunction(() => !(/** @type {any} */ (window)).__integration.menu.moving, null, { timeout: 10000 }).catch(() => {});
  await press(J, 'bubble-2');   // results items: Play again, Test
  const test = await waitForRun(J, 'visual_test', '6a Test on a library song\'s results replays it from the library (Visual Test)');
  must(`${J.j} 6b the Test run is the same library song`, test.run?.playlist === 'Library' && test.run?.song === lib.songs[0], JSON.stringify(test.run));
  await J.page.locator('#back-to-menu').click();
  must(`${J.j} 6c Menu button returns to results`, await waitScreen(J, 'results', null, 20000), JSON.stringify(await screenOf(J)));
  noErrors(J, '7');
}

async function vr(J) {
  const { page, ev, sleep } = J;
  await openPage(J);
  const xrs = () => ev(() => { const r = (/** @type {any} */ (window)).__xrRec; return { requestSession: r.calls.length, ends: r.ends }; });
  const trigger = (v) => ev((val) => (/** @type {any} */ (window)).__xrDevice.controllers.right.updateButtonValue('trigger', val), v);
  const button = async (id) => { await ev((b) => (/** @type {any} */ (window)).__xrDevice.controllers.right.updateButtonValue(b, 1), id); await sleep(250); await ev((b) => (/** @type {any} */ (window)).__xrDevice.controllers.right.updateButtonValue(b, 0), id); await sleep(300); };
  const grips = (l, r) => ev(([a, b]) => { const d = /** @type {any} */ (window).__xrDevice; d.controllers.left.position.set(...a); d.controllers.right.position.set(...b); d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1); }, [l, r]);
  // Aim the right controller from hand height at a target's hit plane (or the Exit VR pill).
  const aim = (name) => ev((n) => {
    const m = (/** @type {any} */ (window)).__integration.menu, dev = /** @type {any} */ (window).__xrDevice, c = dev.controllers.right, R = m.context.camera.parent.getPosition(), h = dev.position;
    c.position.set(h.x + 0.18, h.y - 0.35, h.z - 0.25);
    const o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z }, t = n === 'exit-vr' ? m.exitVr.getPosition() : m.targets.find((x) => x.name === n).hit.getPosition();
    let d = { x: t.x - o.x, y: t.y - o.y, z: t.z - o.z }; const L = Math.hypot(d.x, d.y, d.z); d = { x: d.x / L, y: d.y / L, z: d.z / L };
    let q = [d.y, -d.x, 0, 1 - d.z]; const qn = Math.hypot(...q); q = q.map((v) => v / qn); c.quaternion.set(q[0], q[1], q[2], q[3]);
  }, name);
  // Hold the trigger until the menu acts (as a person holds until the target fires), then release:
  // the release is the XR "select" event the menu runs its host callbacks in.
  const holdUntil = async (done, arg) => { await trigger(1); await until(page, done, arg, 6000); await sleep(150); await trigger(0); await sleep(300); };
  const hovered = (name) => ev((n) => { const m = (/** @type {any} */ (window)).__integration.menu; return n === 'exit-vr' ? m.hands.targets.find((t) => t.name === 'exit-vr')?.hovered === true : m.targets.find((x) => x.name === n)?.hover === true; }, name);
  const playState = () => ev(() => { const g = /** @type {any} */ (document.querySelector('aero-game')), s = g.graph.gameplay.getSnapshot(), xr = g.graph.renderer.describe().xr; return { state: s.session?.state ?? null, purpose: s.session?.purpose ?? null, presenting: xr.presenting, hud: [...(xr.hud?.lines ?? [])], hosted: Boolean(g.hostedVr) }; });

  // 2. Enter VR with the menu's button (a real click: the user gesture).
  await until(page, () => (/** @type {any} */ (window)).__integration.menu.xr.available, null, 10000);
  const enter = page.locator('button.aerobeat-vr-button');
  await enter.click();
  const active = await until(page, () => (/** @type {any} */ (window)).__integration.menu.xr.active, null, 10000);
  await ev(() => { const d = /** @type {any} */ (window).__xrDevice; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1); });
  await sleep(1200);
  must(`${J.j} 2 Enter VR on the menu: the menu presents (requestSession 1)`, active && (await xrs()).requestSession === 1 && (await playState()).presenting === false, JSON.stringify({ ...(await xrs()), label: await enter.textContent() }));
  await shot(J, 'vr-home');
  // 3. Ray + trigger hold on rec-1 -> preview.
  await aim('rec-1'); await sleep(400);
  const hov = await hovered('rec-1');
  await holdUntil(() => (/** @type {any} */ (window)).__integration.menu.screen.id === 'preview');
  must(`${J.j} 3 controller ray on rec-1 + trigger hold opens its preview in VR`, hov && await waitScreen(J, 'preview', 1, 10000), JSON.stringify({ hover: hov, screen: await screenOf(J) }));
  const map = await ev(() => { const p = (/** @type {any} */ (window)).__integration.content.recommended[0]; return { id: p.maps[0].id, song: p.maps[0].songName }; });
  // 4. Play: one scene, one session.
  await aim('play'); await sleep(400);
  const hovPlay = await hovered('play');
  const playsBefore = await ev(() => (/** @type {any} */ (window)).__integration.menu.playCount);
  await holdUntil((n) => (/** @type {any} */ (window)).__integration.menu.playCount > n, playsBefore);
  await grips([-0.2, 1.0, -0.2], [0.2, 1.0, -0.2]);
  let s = await playState(), loading = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 150000) {
    s = await playState();
    if (s.presenting && s.hud[0] === 'Loading song' && !loading) loading = { hud: s.hud, afterMs: Date.now() - t0 };
    if (s.state === 'calibrating' && s.hud.join(' ').includes('T-pose')) break;
    if (Date.now() - t0 > 20000 && !s.presenting && !loading) break;
    await sleep(150);
  }
  const handed = await ev(() => { const x = (/** @type {any} */ (window)).__integration, g = x.game, r = g.graph.renderer; return { plays: x.menu.playCount, notes: (/** @type {any} */ (window)).__notes, gameError: g.lastError?.message ?? null, menuActive: x.menu.xr.active, hidden: x.menu.hidden, screen: x.menu.screen.id, sameApp: r.app === x.menu.app, hosted: Boolean(g.hostedVr), mode: x.state.mode, run: x.state.run && { map: x.state.run.map.id, xr: x.state.run.xr } }; });
  const sess = await xrs();
  must(`${J.j} 4 Play (ray + trigger) in VR: ONE session, the menu hides, the game plays hosted in the menu's scene`, hovPlay && handed.menuActive && handed.hidden && handed.screen === 'hidden' && handed.sameApp && handed.hosted && handed.mode === 'game' && handed.run?.xr === true && handed.run?.map === map.id && sess.requestSession === 1 && sess.ends === 0, JSON.stringify({ hoverPlay: hovPlay, ...handed, ...sess }));
  step(`${J.j} 4a in-world "Loading song" while "${map.song}" imports from BeatSaver`, loading !== null, JSON.stringify(loading));
  must(`${J.j} 4b camera-free Play waits for a T-pose (in-world prompt)`, s.presenting && s.purpose === 'play' && s.state === 'calibrating' && s.hud.join(' ').includes('T-pose'), JSON.stringify(s));
  // 5. T-pose -> countdown -> playing.
  await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
  let countdown = null;
  const t1 = Date.now();
  while (Date.now() - t1 < 8000) { s = await playState(); if (s.state === 'countdown' && !countdown) countdown = s.hud; if (s.state === 'playing') break; await sleep(100); }
  await grips([-0.25, 1.3, -0.4], [0.25, 1.3, -0.4]);
  await until(page, () => (/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state === 'playing', null, 10000);
  s = await playState();
  must(`${J.j} 5 T-pose -> countdown -> playing with the in-world Score HUD`, countdown !== null && s.state === 'playing' && /^Score/u.test(s.hud[0] ?? ''), JSON.stringify({ countdown, state: s.state, hud: s.hud }));
  await sleep(1500);
  // 6. B pauses; the hosted pause panel offers "menu"; B again ends hosted play inside the session.
  await button('b-button');
  s = await playState();
  must(`${J.j} 6 B pauses: the hosted pause panel offers "B / Y: menu"`, s.state === 'paused_manual' && s.hud.includes('B / Y: menu'), JSON.stringify(s));
  await ev(() => { const w = /** @type {any} */ (window); w.__hostedEnd = null; w.__integration.game.addEventListener('aerobeat-hosted-play-end', (e) => { w.__hostedEnd = e.detail; }, { once: true }); });
  await button('b-button');
  await until(page, () => Boolean((/** @type {any} */ (window)).__hostedEnd), null, 10000);
  const onResults = await waitScreen(J, 'results', null, 20000);
  await sleep(800);
  const back = await ev(() => { const w = /** @type {any} */ (window), x = w.__integration; return { end: w.__hostedEnd, menuActive: x.menu.xr.active, screen: x.menu.screen.id, hidden: x.menu.hidden, hosted: Boolean(x.game.hostedVr), mode: x.state.mode, lastResult: x.state.lastResult && { map: x.state.lastResult.map.id, end: x.state.lastResult.end, purpose: x.state.lastResult.purpose }, exitVr: x.menu.exitVr.enabled }; });
  const sess2 = await xrs();
  must(`${J.j} 7 "menu" -> aerobeat-hosted-play-end {reason: menu}: the menu is back IN VR on results (same session)`, onResults && back.end?.reason === 'menu' && back.menuActive && back.screen === 'results' && !back.hidden && !back.hosted && back.mode === 'menu' && back.lastResult?.map === map.id && back.lastResult?.end === 'stopped' && sess2.requestSession === 1 && sess2.ends === 0, JSON.stringify({ ...back, ...sess2 }));
  await settle(J, 900);
  await shot(J, 'vr-results');
  // 8. The in-VR Exit VR pill -> flat.
  await aim('exit-vr'); await sleep(400);
  const hovExit = await hovered('exit-vr');
  await trigger(1);
  const left = await until(page, () => !(/** @type {any} */ (window)).__integration.menu.xr.active, null, 5000);
  await trigger(0);
  await sleep(800);
  const flat = await ev(() => { const x = (/** @type {any} */ (window)).__integration, m = x.menu, c = m.context.camera.getPosition(), P = m.context.cameraPosition; return { active: m.xr.active, off: Math.hypot(c.x - P.x, c.y - P.y, c.z - P.z), label: document.querySelector('button.aerobeat-vr-button')?.textContent ?? null, screen: m.screen.id, mode: x.state.mode }; });
  const sess3 = await xrs();
  must(`${J.j} 8 the in-VR Exit VR pill leaves VR: flat menu, exactly one session ended`, hovExit && left && !flat.active && flat.label === 'Enter VR' && flat.off < 1e-6 && flat.mode === 'menu' && sess3.ends === 1 && sess3.requestSession === 1, JSON.stringify({ hoverExit: hovExit, ...flat, ...sess3 }));
  noErrors(J, '9');
}

async function webcam(J) {
  const { page, ev, sleep } = J;
  if (!y4m) { must(`${J.j} 0 fake camera fixture`, false, `missing ${FIXTURE}`); return; }
  await openPage(J);
  await ev(() => { const w = /** @type {any} */ (window); w.__used = [null, null]; w.__integration.menu.hands.onState((st) => { w.__used = st.wrists.map((x) => (x ? { x: x.x, y: x.y } : null)); }); });
  await ev(() => { const w = /** @type {any} */ (window), m = w.__integration.menu; w.__screens = [m.screen.id + (m.screen.index ?? '')]; m.app.on('update', () => { const id = m.screen.id + (m.screen.index ?? ''); if (w.__screens.at(-1) !== id) w.__screens.push(id); }); });
  await page.click('.aerobeat-camera-button');
  await page.mouse.move(1279, 719);   // off every target: the camera owns the wrists
  const t0 = Date.now();
  const poses = await until(page, () => (/** @type {any} */ (window)).__integration.camera?.session?.cv.getStatus().poseFrameCount > 3, null, 120000);
  must(`${J.j} 2 "Use camera": the production CV runs on the (fake) webcam`, poses, poses ? `after ${((Date.now() - t0) / 1000).toFixed(1)} s; ${await ev(() => JSON.stringify((/** @type {any} */ (window)).__integration.camera.session.cv.getStatus()).slice(0, 200))}` : JSON.stringify(await ev(() => (/** @type {any} */ (window)).__integration.camera?.status)));
  const samples = [];
  // At least 25 s and 30 new poses (a loaded machine runs CV slower; the check is that wrists
  // drive the menu, not the pose rate), at most 90 s.
  const start = Date.now(), end = start + 90000;
  while (Date.now() < end && (Date.now() - start < 25000 || samples.length < 2 || samples.at(-1).poses - samples[0].poses < 30)) {
    const s = await ev(() => { const x = (/** @type {any} */ (window)).__integration, w = /** @type {any} */ (window); const used = w.__used; return { poses: x.camera.session.cv.getStatus().poseFrameCount, w: x.camera.session.wrists, used, marks: [0, 1].map((i) => (used[i] ? x.menu.wristCentre(i) : null)), screen: x.menu.screen.id + (x.menu.screen.index ?? ''), tracking: x.menu.hands.tracking }; });
    samples.push(s);
    await sleep(150);
  }
  const both = samples.filter((s) => s.w[0] && s.w[1]).length;
  const pts = samples.flatMap((s) => s.w.filter(Boolean));
  const travel = pts.length ? Math.max(Math.max(...pts.map((p) => p.x)) - Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.y)) - Math.min(...pts.map((p) => p.y))) : 0;
  let align = 0;
  for (const s of samples) for (const i of [0, 1]) if (s.used[i] && s.marks[i]) align = Math.max(align, Math.hypot(s.used[i].x - s.marks[i].x, s.used[i].y - s.marks[i].y));
  const poseCount = samples.at(-1).poses - samples[0].poses;
  must(`${J.j} 3 both wrists seen and moving; they drive the menu's wrist markers`, poseCount >= 30 && both >= 10 && travel >= 150 && align <= 2 && samples.every((s) => s.tracking), `poses ${poseCount} in ${((Date.now() - start) / 1000).toFixed(0)} s; both wrists in ${both}/${samples.length} samples; travel ${travel.toFixed(0)} px; marker alignment ${align.toFixed(2)} px`);
  const seen = await ev(() => (/** @type {any} */ (window)).__screens);
  step(`${J.j} 3a a two-wrist hold (the athlete's raised wrists, mouse off the canvas) selects a target`, seen[0] === 'home' && seen.length > 1, `screens since Use camera: ${seen.join(' -> ')}`);
  // 4. Play from a preview (mouse clicks still select while the camera owns the wrists): the menu camera stops.
  // The recorded athlete keeps holding targets, so the screen may move on by itself: play from the
  // preview the wrists opened, or click a recommendation from home.
  let sc = await screenOf(J);
  if (sc?.id !== 'preview') {
    if (sc?.id !== 'home') { await press(J, 'back').catch(() => {}); await waitScreen(J, 'home'); }
    await press(J, 'rec-1').catch(() => {});
    await until(page, () => (/** @type {any} */ (window)).__integration.menu.screen.id === 'preview', null, 10000).catch(() => {});
    sc = await screenOf(J);
  }
  must(`${J.j} 4 a preview is open with the camera on (wrist hold or click)`, sc?.id === 'preview', JSON.stringify(sc));
  await until(page, () => !(/** @type {any} */ (window)).__integration.menu.moving, null, 10000).catch(() => {});
  // The recorded athlete's wrists keep moving over targets, so a Play click can land while the
  // screen moves; press again (up to 3 times) until the run starts.
  for (let i = 0; i < 3; i++) {
    await until(page, () => { const m = (/** @type {any} */ (window)).__integration.menu; return m.screen.id === 'preview' && !m.moving; }, null, 10000);
    await press(J, 'play').catch(() => {});
    if (await until(page, () => document.body.classList.contains('hosted') || (/** @type {any} */ (window)).__integration.state.mode === 'game', null, 15000)) break;
  }
  await sleep(500);
  const cam = await ev(() => { const x = (/** @type {any} */ (window)).__integration; return { button: document.querySelector('.aerobeat-camera-button')?.textContent ?? null, session: Boolean(x.camera?.session), mode: x.state.mode, tracking: x.menu.hands.tracking }; });
  must(`${J.j} 5 Play: the menu camera stops (button reads "Use camera", CV session gone, wrists back to the mouse)`, cam.mode === 'game' && cam.button === 'Use camera' && !cam.session && !cam.tracking, JSON.stringify(cam));
  await waitForRun(J, 'play', '6 the game starts the Play session (it takes the camera itself)');
  // The game's own CV runs on the page's MediaPipe (same origin; the review CSP blocks CDN scripts).
  const gameCv = await until(page, () => { const s = (/** @type {any} */ (document.querySelector('aero-game'))).graph?.cv.getStatus(); return (s?.poseFrameCount ?? 0) > 3; }, null, 120000);
  must(`${J.j} 6a the game's camera CV produces poses during Play`, gameCv, JSON.stringify(await ev(() => { const s = (/** @type {any} */ (document.querySelector('aero-game'))).graph?.cv.getStatus(); return { running: s?.running, poses: s?.poseFrameCount, error: s?.lastError ?? s?.error ?? null }; })));
  noErrors(J, '7');
}

/** Seek the running song to near its end (the game's transport seek), so it completes quickly. */
async function seekNearEnd(J) {
  await J.ev(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); const ms = g.visualTestDurationMs?.() ?? 0; if (ms > 3000) g.enqueueVisualTestSeek(ms - 2500); });
  // A transport seek leaves the Visual Test paused at the new position; resume it.
  await until(J.page, () => { const g = /** @type {any} */ (document.querySelector('aero-game')), s = g.graph.gameplay.getSnapshot().session; return s?.state === 'paused_manual' && Number(s.timelinePositionMs) >= g.visualTestDurationMs() - 5000; }, null, 15000);
  // Resume (retried: a play queued behind the seek's transport operation can be dropped).
  for (let i = 0; i < 10; i++) {
    await J.ev(() => (/** @type {any} */ (document.querySelector('aero-game'))).enqueueVisualTestPlay());
    if (await until(J.page, () => { const s = (/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state; return s !== 'paused_manual'; }, null, 2000)) break;
  }
}

async function advance(J) {
  await openPage(J);
  await J.ev(() => { const w = /** @type {any} */ (window); w.__runEvents = []; for (const t of ['aerobeat-integration-song-end', 'aerobeat-integration-run-end']) addEventListener(t, (e) => w.__runEvents.push({ type: t, ...(/** @type {CustomEvent} */ (e)).detail })); });
  // A real click first: the run is started from a hook, and audio needs the page's user activation (in the product, the Play click).
  await rest(J); await J.page.mouse.click(5, 360);
  // Two songs of a playlist, played back to back (Test: no camera, plays on its own).
  const songs = await J.ev(() => { const x = (/** @type {any} */ (window)).__integration, p = x.content.recommended[0]; const maps = p.maps.slice(0, 2); x.startRun('visual_test', { ...p, maps }, maps); return maps.map((m) => m.id); });
  await waitForRun(J, 'visual_test', `2 a two-song run starts with ${songs[0]}`);
  await J.page.mouse.move(1270, 700);
  await seekNearEnd(J);
  const ended1 = await until(J.page, () => (/** @type {any} */ (window)).__runEvents.some((e) => e.type === 'aerobeat-integration-song-end'), null, 60000);
  const ev1 = await J.ev(() => (/** @type {any} */ (window)).__runEvents);
  must(`${J.j} 3 song 1 completes: song-end event names the next song`, ended1 && ev1[0]?.map === songs[0] && ev1[0]?.result?.end === 'completed' && ev1[0]?.next === songs[1], JSON.stringify(ev1));
  const s2 = await until(J.page, (id) => { const x = (/** @type {any} */ (window)).__integration, g = x.game.graph?.gameplay.getSnapshot().session; return x.state.run?.map?.id === id && x.state.run?.position === 1 && g?.state === 'playing'; }, songs[1], 150000);
  must(`${J.j} 4 song 2 imports and plays automatically (no menu in between)`, s2, JSON.stringify(await gameState(J)));
  const audio2 = async () => J.ev(() => (/** @type {any} */ (document.querySelector('aero-game'))).graph.audio.getStatus());
  const a0 = await audio2(); await J.sleep(3000); const a1 = await audio2();
  must(`${J.j} 4a song 2's music is playing (audio clock advances)`, a1.state === 'playing' && a1.positionSeconds > a0.positionSeconds + 1, JSON.stringify({ before: [a0.state, a0.positionSeconds, a0.contextState], after: [a1.state, a1.positionSeconds, a1.contextState, a1.errorCode ?? null] }));
  await seekNearEnd(J);
  const done = await until(J.page, () => (/** @type {any} */ (window)).__runEvents.some((e) => e.type === 'aerobeat-integration-run-end'), null, 60000);
  const ev2 = await J.ev(() => (/** @type {any} */ (window)).__runEvents);
  const runEnd = ev2.find((e) => e.type === 'aerobeat-integration-run-end');
  must(`${J.j} 5 after the last song: run-end event with both songs completed`, done && runEnd?.songs?.length === 2 && runEnd.songs.every((x) => x.end === 'completed') && ev2.filter((e) => e.type === 'aerobeat-integration-song-end').at(-1)?.next === null, JSON.stringify(ev2));
  must(`${J.j} 6 the menu returns on the playlist's results`, await waitScreen(J, 'results', null, 20000), JSON.stringify(await J.ev(() => { const x = (/** @type {any} */ (window)).__integration; return { screen: x.menu.screen, last: { total: x.state.lastResult?.total, songs: x.state.lastResult?.songs?.length } }; })));
  noErrors(J, '7');
}

/** Flat play shows only the gameplay HUD: the game's own drawer, menu button, transport bar and Test panel are hidden. */
async function controls(J) {
  await openPage(J);
  await playRec1(J, '2');
  const hidden = await J.ev(() => { const r = document.querySelector('aero-game').shadowRoot; const vis = (sel) => { const e = r.querySelector(sel); return e ? getComputedStyle(e).display !== 'none' : null; }; return { menuButton: vis('.menu-button'), drawer: vis('.drawer'), transport: vis('aero-visual-test-transport'), testPanel: vis('.debug-camera-controls'), hud: vis('.hud') }; });
  must(`${J.j} 3 the game's own controls are hidden, the gameplay HUD stays`, hidden.menuButton === false && hidden.drawer === false && hidden.transport === false && hidden.testPanel === false && hidden.hud === true, JSON.stringify(hidden));
  const calibration = await until(J.page, () => {
    const g = document.querySelector('aero-game'), host = document.getElementById('game'), menu = document.getElementById('menu');
    return getComputedStyle(host).visibility === 'visible' && Number(getComputedStyle(host).zIndex) > Number(getComputedStyle(menu).zIndex) &&
      [...g.shadowRoot.querySelectorAll('.play-calibration-checklist, .transient-cue')].some((e) => { const s = getComputedStyle(e); return !e.hidden && e.getBoundingClientRect().width > 0 && s.display !== 'none' && s.visibility === 'visible'; });
  }, null, 30000);
  must(`${J.j} 3a the calibration HUD is visible above the menu world`, calibration);
  await J.page.locator('#back-to-menu').click();
  must(`${J.j} 4 the integration Menu button still returns to results`, await waitScreen(J, 'results', null, 20000), JSON.stringify(await screenOf(J)));
  noErrors(J, '5');
}

/** Sign-in gating for guest, free and paid athletes (tokens from the environment, never printed). */
async function auth(J) {
  await openPage(J);
  const view = () => J.ev(() => { const x = (/** @type {any} */ (window)).__integration; return { tier: x.state.athleteTier, signedIn: x.auth.signedIn, devMode: x.game.devMode, apiDevMode: x.auth.athlete?.devMode === true, settings: x.settingsPlace().items.map((it) => ({ title: it.title, sub: it.sub, action: it.action, locked: it.locked ?? null })), lines: x.settingsPlace().lines, library: x.libraryPlace().items.filter((it) => it.action === 'premium').map((it) => ({ title: it.title, sub: it.sub, locked: it.locked })), premium: { archive: x.state.premium.archive.length, forYou: x.state.premium.forYou.length } }; });
  const themes = (v) => v.settings.filter((it) => it.action === 'theme');
  const guest = await view();
  must(`${J.j} 2 guest: themes locked, "Sign in" in Settings, Archive and For You locked (Premium)`, guest.tier === null && !guest.signedIn && guest.devMode === false && themes(guest).length === 2 && themes(guest).every((it) => it.locked) && guest.settings.at(-1)?.action === 'sign-in' && guest.library.length === 2 && guest.library.every((it) => it.locked && it.sub === 'Premium'), JSON.stringify(guest));
  // A locked Library item updates the screen-reader status.
  await press(J, 'library');
  await waitScreen(J, 'library');
  const archiveIndex = await J.ev(() => (/** @type {any} */ (window)).__integration.libraryPlace().items.findIndex((it) => it.place === 'archive'));
  await J.ev(() => { (/** @type {any} */ (window)).__notes = []; });
  await press(J, `bubble-${archiveIndex + 1}`);
  const noted = await until(J.page, () => (/** @type {any} */ (window)).__notes.some((n) => /premium/iu.test(n)), null, 10000);
  must(`${J.j} 3 guest: picking the locked Archive sets the Premium screen-reader status and stays on Library`, noted && (await screenOf(J))?.id === 'library', JSON.stringify({ notes: await J.ev(() => (/** @type {any} */ (window)).__notes), screen: await screenOf(J) }));
  await press(J, 'back'); await waitScreen(J, 'home');
  noErrors(J, '3a');

  const free = process.env.AEROBEAT_API_TOKEN_FREE ?? '', paid = process.env.AEROBEAT_API_TOKEN ?? '';
  if (free) {
    const tier = await J.ev((t) => (/** @type {any} */ (window)).__integration.setApiToken(t), free);
    const v = await view();
    must(`${J.j} 4 free (token): tier free, themes locked, "Account" (Free), Archive and For You locked`, tier === 'free' && v.signedIn && v.devMode === v.apiDevMode && themes(v).every((it) => it.locked) && v.settings.find((it) => it.action === 'account')?.sub === 'Free' && v.settings.at(-1)?.action === 'privacy' && v.library.length === 2 && v.library.every((it) => it.locked), JSON.stringify(v));
  } else console.log(`SKIP ${J.j} 4 free: AEROBEAT_API_TOKEN_FREE not set`);
  if (paid) {
    const tier = await J.ev((t) => (/** @type {any} */ (window)).__integration.setApiToken(t), paid);
    const v = await view();
    const premiumOk = v.library.every((it) => !it.locked) && v.library.length === (v.premium.archive > 0 ? 1 : 0) + (v.premium.forYou > 0 ? 1 : 0);
    must(`${J.j} 5 paid (token): tier paid, themes unlocked, "Account" (Premium), archive / For You unlocked when the API has them`, (tier === 'paid' || tier === 'admin') && v.devMode === v.apiDevMode && themes(v).every((it) => !it.locked) && /Premium|Admin/u.test(v.settings.find((it) => it.action === 'account')?.sub ?? '') && v.settings.at(-1)?.action === 'privacy' && premiumOk, JSON.stringify(v));
    if (v.library.length) {
      await press(J, 'library'); await waitScreen(J, 'library');
      const first = await J.ev(() => (/** @type {any} */ (window)).__integration.libraryPlace().items.findIndex((it) => it.action === 'premium'));
      const place = await J.ev((i) => (/** @type {any} */ (window)).__integration.libraryPlace().items[i].place, first);
      await press(J, `bubble-${first + 1}`);
      must(`${J.j} 5a paid: the ${place} item opens its place with the API playlists`, await waitScreen(J, place), JSON.stringify(await screenOf(J)));
      await press(J, 'back'); await waitScreen(J, 'home');
    }
    noErrors(J, '5b');
  } else console.log(`SKIP ${J.j} 5 paid: AEROBEAT_API_TOKEN not set`);

  // Privacy (signed in, dev3): Capture Data account set; "Share my play data" and "Show my country"
  // toggle against the real API (PUT /v1/me/prefs), then go back to what they were.
  if (paid) {
    await J.ev((t) => (/** @type {any} */ (window)).__integration.setApiToken(t), paid);
    const meOf = () => J.ev(async () => { const x = (/** @type {any} */ (window)).__integration; return (await x.auth.api.request('/v1/me')).body; });
    const prefsCalls = [];
    J.page.on('request', (r) => { if (r.url().endsWith('/v1/me/prefs') && r.method() === 'PUT') prefsCalls.push(r.postData()); });
    const settingsItems = await J.ev(() => (/** @type {any} */ (window)).__integration.settingsPlace().items.map((it) => it.action));
    must(`${J.j} 12 signed in: Settings lists Privacy after Sign out (4 items)`, settingsItems.length === 4 && settingsItems.at(-2) === 'account' && settingsItems.at(-1) === 'privacy', JSON.stringify(settingsItems));
    const before = { share: await J.ev(() => !(/** @type {any} */ (window)).__integration.game.captureSettings.optedOut), me: await meOf() };
    await rest(J);
    await press(J, 'more'); await waitScreen(J, 'more');
    await press(J, 'bubble-1'); await waitScreen(J, 'settings');
    await press(J, 'bubble-4'); 
    must(`${J.j} 13 Settings → Privacy opens the privacy place`, await waitScreen(J, 'privacy'), JSON.stringify(await screenOf(J)));
    const place = await J.ev(() => (/** @type {any} */ (window)).__integration.privacyPlace().items.map((it) => ({ title: it.title, sub: it.sub, on: it.on })));
    must(`${J.j} 13a Privacy shows "Share my play data" (= !captureSettings.optedOut) and "Show my country"`, place[0]?.title === 'Share my play data' && place[0].on === before.share && place[1]?.title === 'Show my country' && place[1].on === (before.me?.prefs?.regionOptOut !== true), JSON.stringify({ place, before: { share: before.share, capture: before.me?.capture, prefs: before.me?.prefs } }));
    // PUT /v1/me/prefs needs the API's CORS to allow PUT (2026-12-01 it allows DELETE,GET,OPTIONS,POST
    // only: bsgen Lead asked). Until then the toggles must fail visibly (a note), not silently.
    // A real CORS preflight (from Node: a page fetch with method OPTIONS is not a preflight).
    const putAllowed = await fetch('https://api.aerobeat-workouts.com/v1/me/prefs', { method: 'OPTIONS', headers: { origin: new URL(url).origin, 'access-control-request-method': 'PUT', 'access-control-request-headers': 'authorization,content-type' } })
      .then((r) => /PUT/u.test(r.headers.get('access-control-allow-methods') ?? '') && Boolean(r.headers.get('access-control-allow-origin')), () => false);
    if (!putAllowed) {
      await J.ev(() => { (/** @type {any} */ (window)).__notes = []; });
      await press(J, 'bubble-1');
      const noted = await until(J.page, () => (/** @type {any} */ (window)).__notes.some((n) => /play data sharing \(/iu.test(n)), null, 15000);
      const local = await J.ev(() => !(/** @type {any} */ (window)).__integration.game.captureSettings.optedOut);
      step(`${J.j} 14 KNOWN BLOCKER: the API's CORS does not allow PUT /v1/me/prefs (bsgen); the toggle updates the screen-reader status`, false, JSON.stringify({ noted, notes: await J.ev(() => (/** @type {any} */ (window)).__notes), shareNow: local }));
      // Put the local opt-out back as it was (the game persists it locally even when the PUT fails).
      await J.ev(async (b) => { try { await (/** @type {any} */ (window)).__integration.game.captureSettings.setOptedOut(!b); } catch { /* same CORS failure */ } }, before.share);
      J.errors.splice(0, J.errors.length, ...J.errors.filter((e) => !/v1\/me\/prefs|ERR_FAILED/u.test(e)));
      await press(J, 'back'); await waitScreen(J, 'home');
    } else {
    // Share my play data: flip and back (real API).
    await press(J, 'bubble-1');
    const flipped = await until(J.page, (b) => !(/** @type {any} */ (window)).__integration.game.captureSettings.optedOut !== b, before.share, 15000);
    // The local opt-out flips before the PUT returns: wait for the account (/v1/me) to follow.
    let mid = await meOf();
    for (let i = 0; i < 20 && mid?.capture !== !before.share; i++) { await J.sleep(500); mid = await meOf(); }
    must(`${J.j} 14 "Share my play data" flips Capture Data (PUT /v1/me/prefs captureOptOut; /v1/me capture follows)`, flipped && mid?.capture === !before.share && prefsCalls.some((c) => c?.includes('captureOptOut')), JSON.stringify({ capture: mid?.capture, prefs: mid?.prefs, puts: prefsCalls }));
    await press(J, 'bubble-1');
    await until(J.page, (b) => !(/** @type {any} */ (window)).__integration.game.captureSettings.optedOut === b, before.share, 15000);
    for (let i = 0; i < 20 && (await meOf())?.capture !== before.me?.capture; i++) await J.sleep(500);
    // Show my country: flip and back.
    await press(J, 'bubble-2');
    const regionSet = await until(J.page, (was) => (/** @type {any} */ (window)).__integration.state.prefs.regionOptOut === !was, before.me?.prefs?.regionOptOut === true, 15000);
    const mid2 = await meOf();
    must(`${J.j} 15 "Show my country" sets regionOptOut on the account (PUT /v1/me/prefs)`, regionSet && (mid2?.prefs?.regionOptOut === true) === !(before.me?.prefs?.regionOptOut === true) && prefsCalls.some((c) => c?.includes('regionOptOut')), JSON.stringify({ prefs: mid2?.prefs, puts: prefsCalls }));
    await press(J, 'bubble-2');
    await until(J.page, (was) => (/** @type {any} */ (window)).__integration.state.prefs.regionOptOut === was, before.me?.prefs?.regionOptOut === true, 15000);
    let after = await meOf();
    for (let i = 0; i < 20 && (after?.prefs?.regionOptOut === true) !== (before.me?.prefs?.regionOptOut === true); i++) { await J.sleep(500); after = await meOf(); }
    step(`${J.j} 15a both settings are back as they were`, after?.capture === before.me?.capture && (after?.prefs?.regionOptOut === true) === (before.me?.prefs?.regionOptOut === true), JSON.stringify({ before: { capture: before.me?.capture, prefs: before.me?.prefs }, after: { capture: after?.capture, prefs: after?.prefs } }));
    await press(J, 'back'); await waitScreen(J, 'home');
    }
    noErrors(J, '15b');
  }

  // "Play in this playlist's theme" (paid): the pill on a preview; home shows the personal theme.
  if (paid) {
    await J.ev(() => { localStorage.setItem('aerobeat.athleteThemeId', 'frutiger-aero'); localStorage.removeItem('aerobeat.playInPlaylistTheme'); });
    await J.ev((t) => (/** @type {any} */ (window)).__integration.setApiToken(t), paid);
    const homed = await until(J.page, () => { const x = (/** @type {any} */ (window)).__integration; return x.menu && !x.menu.destroyed && x.menu.theme.id === 'frutiger-aero' && x.state.homeTheme?.source === 'athlete' && !x.menu.moving; }, null, 60000);
    must(`${J.j} 8 paid with a personal theme: home resolves "home" to it (frutiger-aero)`, homed, JSON.stringify(await J.ev(() => { const x = (/** @type {any} */ (window)).__integration; return { theme: x.menu?.theme.id, home: x.state.homeTheme }; })));
    await waitScreen(J, 'home', null, 20000); await rest(J);
    await press(J, 'rec-1');
    await waitScreen(J, 'preview', 1);
    const pill = await until(J.page, () => Boolean((/** @type {any} */ (window)).__integration.menu.hands.targetsOnScreen()['playlist-theme-toggle']), null, 10000);
    must(`${J.j} 9 paid: the "Play in this playlist's theme" pill is on the preview`, pill, JSON.stringify(Object.keys(await rects(J))));
    await settle(J, 600);
    writeFileSync(path.join(outDir, 'preview-paid-theme-toggle.png'), await J.page.screenshot());   // evidence image, not a golden
    const pid = await J.ev(() => (/** @type {any} */ (window)).__integration.content.recommended[0].id);
    await press(J, 'playlist-theme-toggle');
    const off = await until(J.page, (id) => JSON.parse(localStorage.getItem('aerobeat.playInPlaylistTheme') ?? '{}')[id] === false, pid, 10000);
    must(`${J.j} 10 the pill turns the toggle off for this playlist (remembered per playlist)`, off, await J.ev(() => localStorage.getItem('aerobeat.playInPlaylistTheme') ?? 'null'));
    await press(J, 'playlist-theme-toggle');
    const on = await until(J.page, (id) => JSON.parse(localStorage.getItem('aerobeat.playInPlaylistTheme') ?? '{}')[id] === true, pid, 10000);
    must(`${J.j} 10a and back on`, on, await J.ev(() => localStorage.getItem('aerobeat.playInPlaylistTheme') ?? 'null'));
    await press(J, 'back'); await waitScreen(J, 'home');
    // Signed out (free): no pill on the preview.
    await J.ev((t) => (/** @type {any} */ (window)).__integration.setApiToken(t), free || 'e2e-invalid-token');
    const freeView = await J.ev(() => { const x = (/** @type {any} */ (window)).__integration; return { settings: x.settingsPlace().items.map((it) => it.action) }; });
    step(`${J.j} 11a after switching to the free athlete Settings still shows Sign out and Privacy (signed in)`, free ? freeView.settings.includes('privacy') : !freeView.settings.includes('privacy'), JSON.stringify(freeView));
    await until(J.page, () => { const m = (/** @type {any} */ (window)).__integration.menu; return m && !m.destroyed && m.theme.id === 'frutiger-aqua' && !m.moving; }, null, 60000);
    await waitScreen(J, 'home', null, 20000); await rest(J);
    await press(J, 'rec-1'); await waitScreen(J, 'preview', 1); await settle(J, 300);
    const none = await J.ev(() => !(/** @type {any} */ (window)).__integration.menu.hands.targetsOnScreen()['playlist-theme-toggle']);
    must(`${J.j} 11 free/guest: home is the default theme again and the preview has no pill`, none, JSON.stringify(Object.keys(await rects(J))));
    await J.ev(() => { localStorage.removeItem('aerobeat.athleteThemeId'); localStorage.removeItem('aerobeat.playInPlaylistTheme'); });
  }

  await J.ev(() => (/** @type {any} */ (window)).__integration.setApiToken(null));
  const cleared = await view();
  must(`${J.j} developer mode clears with the signed-in account`, cleared.tier === null && cleared.devMode === false, JSON.stringify({ tier: cleared.tier, devMode: cleared.devMode }));
  // Sign in (as a guest again, fresh page): navigates to the Cognito hosted page; intercepted.
  await J.page.goto(url, { waitUntil: 'load' });
  await until(J.page, () => Boolean((/** @type {any} */ (window)).__integration?.menu), null, 90000);
  await J.ev(() => (/** @type {any} */ (window)).__integration.authReady);
  await waitScreen(J, 'home', null, 20000); await rest(J);
  /** @type {string | null} */
  let hosted = null;
  await J.page.route(/amazoncognito\.com\//u, (route) => { hosted ??= route.request().url(); return route.fulfill({ status: 200, contentType: 'text/html', body: '<title>hosted sign-in (E2E stub)</title>' }); });
  await press(J, 'more'); await waitScreen(J, 'more');
  await press(J, 'bubble-1'); await waitScreen(J, 'settings');
  const signInIndex = await J.ev(() => (/** @type {any} */ (window)).__integration.settingsPlace().items.findIndex((it) => it.action === 'sign-in'));
  await press(J, `bubble-${signInIndex + 1}`).catch(() => {});
  await until(J.page, () => location.hostname.endsWith('amazoncognito.com'), null, 15000);
  const q = hosted ? new URL(hosted) : null;
  // Registered pages (/review/integration/, localhost) return to themselves; any other page (release
  // paths) goes through the shared /auth/callback forwarder with this page's path in `state`.
  const REGISTERED = ['https://www.aerobeat-workouts.com/review/integration/', 'http://localhost:5173/review/integration/'];   // = auth.js REGISTERED_AUTH_PAGES
  const pageUrl = new URL(url); const registered = REGISTERED.includes(pageUrl.origin + pageUrl.pathname);
  const st = q?.searchParams.get('state') ?? ''; const dot = st.indexOf('.');
  let returnPath = null; try { returnPath = dot > 0 ? Buffer.from(st.slice(dot + 1), 'base64url').toString('utf8') : null; } catch { returnPath = null; }
  const redirectOk = registered ? q?.searchParams.get('redirect_uri') === url : q?.searchParams.get('redirect_uri') === 'https://www.aerobeat-workouts.com/auth/callback' && returnPath === pageUrl.pathname + pageUrl.search;
  must(`${J.j} 6 "Sign in" opens the Cognito hosted page (client_id, PKCE S256; redirect_uri this page when registered, else /auth/callback with this page in state)`, Boolean(q) && q.pathname === '/oauth2/authorize' && q.hostname === 'aerobeat-workouts.auth.us-east-1.amazoncognito.com' && q.searchParams.get('client_id') === '5muqonff85cduklpdd0941qftn' && redirectOk && q.searchParams.get('response_type') === 'code' && q.searchParams.get('code_challenge_method') === 'S256', q ? JSON.stringify({ registered, host: q.hostname, path: q.pathname, client_id: q.searchParams.get('client_id'), redirect_uri: q.searchParams.get('redirect_uri'), returnPath, response_type: q.searchParams.get('response_type'), method: q.searchParams.get('code_challenge_method') }) : 'no navigation');
  await J.page.unroute(/amazoncognito\.com\//u);
  // Finishing sign-in POSTs the code to the Cognito token endpoint (fetch): the page's CSP connect-src
  // must allow that origin (the published /review/ header is CloudFront's, owned by the bsgen Lead).
  const csp = (await (await fetch(url)).headers.get('content-security-policy')) ?? '';
  const connect = (csp.split(';').find((d) => d.trim().startsWith('connect-src')) ?? '').trim().split(/\s+/u);
  step(`${J.j} 7 the page CSP lets sign-in reach the Cognito token endpoint (connect-src)`, connect.includes('https://aerobeat-workouts.auth.us-east-1.amazoncognito.com'), connect.join(' '));
}

/** VR device-code sign-in: start it in emulated VR; the code and QR show and the poll stays pending. */
async function vrSignin(J) {
  const { page, ev, sleep } = J;
  await openPage(J);
  const trigger = (v) => ev((val) => (/** @type {any} */ (window)).__xrDevice.controllers.right.updateButtonValue('trigger', val), v);
  const aim = (name) => ev((n) => {
    const m = (/** @type {any} */ (window)).__integration.menu, dev = /** @type {any} */ (window).__xrDevice, c = dev.controllers.right, R = m.context.camera.parent.getPosition(), h = dev.position;
    c.position.set(h.x + 0.18, h.y - 0.35, h.z - 0.25);
    const o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z }, t = m.targets.find((x) => x.name === n).hit.getPosition();
    let d = { x: t.x - o.x, y: t.y - o.y, z: t.z - o.z }; const L = Math.hypot(d.x, d.y, d.z); d = { x: d.x / L, y: d.y / L, z: d.z / L };
    let q = [d.y, -d.x, 0, 1 - d.z]; const qn = Math.hypot(...q); q = q.map((v) => v / qn); c.quaternion.set(q[0], q[1], q[2], q[3]);
  }, name);
  const select = async (name, done, arg) => { await until(page, () => !(/** @type {any} */ (window)).__integration.menu.moving, null, 10000); await aim(name); await sleep(400); await trigger(1); await until(page, done, arg, 6000); await sleep(150); await trigger(0); await sleep(300); };
  await until(page, () => (/** @type {any} */ (window)).__integration.menu.xr.available, null, 10000);
  await page.locator('button.aerobeat-vr-button').click();
  const active = await until(page, () => (/** @type {any} */ (window)).__integration.menu.xr.active, null, 10000);
  await ev(() => { const d = /** @type {any} */ (window).__xrDevice; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1); });
  await sleep(1200);
  must(`${J.j} 2 Enter VR on the menu`, active, '');
  // Record what the host puts on the sign-in place.
  await ev(() => { const w = /** @type {any} */ (window), m = w.__integration.menu, set = m.setPlace.bind(m); w.__places = {}; m.setPlace = (id, spec) => { w.__places[id] = spec; return set(id, spec); }; });
  await select('more', () => (/** @type {any} */ (window)).__integration.menu.screen.id === 'more');
  await select('bubble-1', () => (/** @type {any} */ (window)).__integration.menu.screen.id === 'settings');
  const signIn = await ev(() => (/** @type {any} */ (window)).__integration.settingsPlace().items.findIndex((it) => it.action === 'sign-in'));
  await select(`bubble-${signIn + 1}`, () => (/** @type {any} */ (window)).__integration.menu.screen.id === 'sign-in');
  const shown = await until(page, () => { const w = /** @type {any} */ (window); return Boolean(w.__integration.deviceFlow.start && w.__places['sign-in']?.art); }, null, 20000);
  const view = await ev(() => { const w = /** @type {any} */ (window), f = w.__integration.deviceFlow, p = w.__places['sign-in'], art = p?.art; return { screen: w.__integration.menu.screen.id, xr: w.__integration.menu.xr.active, userCode: f.start?.userCode ?? null, title: p?.title ?? null, lines: p?.lines ?? [], link: f.start?.verificationUriComplete ?? null, qr: art ? { w: art.width, h: art.height, dark: (() => { const d = art.getContext('2d').getImageData(0, 0, art.width, art.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 128) n++; return n / (d.length / 4); })() } : null, items: p?.items.map((it) => it.title) ?? [] }; });
  must(`${J.j} 3 VR Settings -> Sign in shows the device code and a QR of the approval link (made locally), still in VR`, shown && view.screen === 'sign-in' && view.xr && /^[A-Z0-9]{4}-?[A-Z0-9]{4}$/u.test(view.userCode ?? '') && view.title === view.userCode && /^https:\/\/www\.aerobeat-workouts\.com\/link\/\?/u.test(view.link ?? '') && view.qr && view.qr.w === 512 && view.qr.dark > 0.2 && view.qr.dark < 0.6 && view.items.includes('Open in browser'), JSON.stringify(view));
  await settle(J, 600);
  { let buf = Buffer.alloc(0); for (let i = 0; i < 40 && buf.length <= 30000; i++) { buf = await page.screenshot(); if (buf.length <= 30000) await sleep(100); } writeFileSync(path.join(outDir, 'vr-signin-code.png'), buf); }   // evidence image, not a golden (a blank XR frame is retried, as in shot())
  const pending = await until(page, () => (/** @type {any} */ (window)).__integration.deviceFlow.polls.length > 0, null, 20000);
  const polls = await ev(() => (/** @type {any} */ (window)).__integration.deviceFlow.polls);
  must(`${J.j} 4 the poll asks every interval and stays authorization_pending (not approved here)`, pending && polls.every((c) => c === 'authorization_pending'), JSON.stringify(polls));
  const cancelIndex = await ev(() => (/** @type {any} */ (window)).__places['sign-in'].items.findIndex((it) => it.action === 'cancel'));
  await select(`bubble-${cancelIndex + 1}`, () => (/** @type {any} */ (window)).__integration.menu.screen.id === 'settings');
  const after = await ev(() => { const x = (/** @type {any} */ (window)).__integration; return { screen: x.menu.screen.id, running: Boolean(x.deviceFlow.signal), signedIn: x.auth.signedIn }; });
  must(`${J.j} 5 Cancel stops the poll and returns to Settings, still a guest`, after.screen === 'settings' && !after.running && !after.signedIn, JSON.stringify(after));
  noErrors(J, '6');
}

/** VR playlist advance: two short songs in one XR session, the second without a T-pose prompt. */
async function vrAdvance(J) {
  const { page, ev, sleep } = J;
  await openPage(J);
  const grips = (l, r) => ev(([a, b]) => { const d = /** @type {any} */ (window).__xrDevice; d.controllers.left.position.set(...a); d.controllers.right.position.set(...b); d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1); }, [l, r]);
  const xrs = () => ev(() => { const r = (/** @type {any} */ (window)).__xrRec; return { requestSession: r.calls.length, ends: r.ends }; });
  const playState = () => ev(() => { const g = /** @type {any} */ (document.querySelector('aero-game')), s = g.graph.gameplay.getSnapshot(), xr = g.graph.renderer.describe(); return { state: s.session?.state ?? null, presenting: xr.xr.presenting, hud: [...(xr.xr.hud?.lines ?? [])], hosted: Boolean(g.hostedVr), worldBuilds: xr.hosted?.worldBuilds ?? null, worldReuses: xr.hosted?.worldReuses ?? null }; });
  await until(page, () => (/** @type {any} */ (window)).__integration.menu.xr.available, null, 10000);
  await page.locator('button.aerobeat-vr-button').click();
  const active = await until(page, () => (/** @type {any} */ (window)).__integration.menu.xr.active, null, 10000);
  await ev(() => { const d = /** @type {any} */ (window).__xrDevice; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1); });
  must(`${J.j} 2 Enter VR on the menu`, active, '');
  await ev(() => { const w = /** @type {any} */ (window); w.__runEvents = []; for (const t of ['aerobeat-integration-song-end', 'aerobeat-integration-run-end']) addEventListener(t, (e) => w.__runEvents.push({ type: t, ...(/** @type {CustomEvent} */ (e)).detail })); });
  await grips([-0.2, 1.0, -0.2], [0.2, 1.0, -0.2]);
  await ev(() => { const x = (/** @type {any} */ (window)).__integration, p = x.content.recommended[0]; const maps = [{ id: '1d436', name: '1d436', songName: '1d436', artist: '', mapper: '', cover: null }, { id: '268df', name: '268df', songName: '268df', artist: '', mapper: '', cover: null }]; x.startRun('play', { ...p, id: 'e2e-vr-advance', name: 'VR advance', maps }, maps, true); });
  const cal = await until(page, () => { const g = /** @type {any} */ (document.querySelector('aero-game')); return g.graph.gameplay.getSnapshot().session?.state === 'calibrating' && g.graph.renderer.describe().xr.hud.lines.join(' ').includes('T-pose'); }, null, 150000);
  must(`${J.j} 3 song 1 imports inside VR (hosted) and asks for the T-pose`, cal, JSON.stringify(await playState()));
  await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
  await until(page, () => ['countdown', 'playing', 'completed'].includes((/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state), null, 15000);
  await grips([-0.25, 1.2, -0.35], [0.25, 1.2, -0.35]);
  const ended1 = await until(page, () => (/** @type {any} */ (window)).__runEvents.some((e) => e.type === 'aerobeat-integration-song-end'), null, 180000);
  const ev1 = await ev(() => (/** @type {any} */ (window)).__runEvents);
  must(`${J.j} 4 song 1 completes inside VR and names song 2 as next`, ended1 && ev1[0]?.map === '1d436' && ev1[0]?.result?.end === 'completed' && ev1[0]?.next === '268df', JSON.stringify(ev1));
  const s2 = await until(page, () => { const x = (/** @type {any} */ (window)).__integration, g = x.game, st = g.graph.gameplay.getSnapshot().session?.state; return x.state.run?.position === 1 && g.hostedVr && ['countdown', 'playing'].includes(st) && !g.xrLoadingLabel; }, null, 150000);
  const p2 = await playState(), sess = await xrs();
  must(`${J.j} 5 song 2 plays in the same XR session (requestSession 1, ends 0), world reused, no T-pose prompt`, s2 && p2.hosted && p2.presenting && p2.state !== 'calibrating' && !p2.hud.join(' ').includes('T-pose') && sess.requestSession === 1 && sess.ends === 0 && p2.worldReuses >= 1, JSON.stringify({ ...p2, ...sess }));
  await shot(J, 'vr-advance-song2');
  const done = await until(page, () => (/** @type {any} */ (window)).__runEvents.some((e) => e.type === 'aerobeat-integration-run-end'), null, 180000);
  const runEnd = await ev(() => (/** @type {any} */ (window)).__runEvents.find((e) => e.type === 'aerobeat-integration-run-end'));
  const back = await waitScreen(J, 'results', null, 20000);
  const end = await ev(() => { const x = (/** @type {any} */ (window)).__integration; return { active: x.menu.xr.active, screen: x.menu.screen.id, hidden: x.menu.hidden }; });
  must(`${J.j} 6 both songs complete; the run ends on results inside VR (same session)`, done && back && runEnd?.songs?.length === 2 && runEnd.songs.every((x) => x.end === 'completed') && end.active && end.screen === 'results' && !end.hidden && (await xrs()).ends === 0, JSON.stringify({ runEnd, end, ...(await xrs()) }));
  noErrors(J, '7');
}

/**
 * playlist-complete (IWER): native Setup -> Enter VR -> controller T-pose, then a real four-song Play
 * run in VR (short BeatSaver maps 1d436, 268df, 2f61, 2e2c5) ends on Playlist Complete. Captures the
 * two panels while the ring fills and at rest, the list scrolled to its modifiers section, Review,
 * then leaves VR and captures the same results flat (2D), including the grade hover.
 * --pc-inject=fever|perfect|partial edits the real song results just before grading (the IWER bot
 * cannot hold a combo or hit notes); those captures are labelled "injected" (pc-<mode>-*):
 *   fever    every note hit, Fever 80% of each song, one bomb hit on song 1, Faster + Ghost + No walls -> A+ and the award
 *   perfect  every note hit, no misses or hazards, Fever 30% -> S, no award
 *   partial  song 2 has 2 misses, the last song stopped halfway -> "Partial" tag, no S
 */
async function playlistComplete(J) {
  const { page, ev, sleep } = J, raw = flag('pc-inject'), mode = raw === true ? 'fever' : raw ?? null, tag = mode ? `pc-${mode}` : 'pc-real';
  if (mode && !['fever', 'perfect', 'partial'].includes(mode)) throw new Error(`--pc-inject=${mode}: expected fever, perfect or partial`);
  await openPage(J);
  const trigger = (v) => ev((val) => (/** @type {any} */ (window)).__xrDevice.controllers.right.updateButtonValue('trigger', val), v);
  const squeeze = (v) => ev((val) => { for (const h of ['left', 'right']) (/** @type {any} */ (window)).__xrDevice.controllers[h].updateButtonValue('squeeze', val); }, v);
  const grips = (l, r) => ev(([a, b]) => { const d = /** @type {any} */ (window).__xrDevice; d.controllers.left.position.set(...a); d.controllers.right.position.set(...b); d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1); }, [l, r]);
  const route = (id, timeout = 20000) => until(page, (w) => (/** @type {any} */ (window)).__integration?.round5.route === w && !(/** @type {any} */ (window)).__integration.menu.moving, id, timeout);
  const ready = (key, timeout = 20000) => until(page, (k) => { const x = (/** @type {any} */ (window)).__integration, p = [...(x?.round5.kit?.items ?? [])].find((q) => q.key === k && q.alive && !q.removing && !q.hidden);
    return Boolean(p && p.show >= 0.99 && p.want === 1 && !x.menu.moving && !p.disabled && (typeof p.onSelect !== 'function' || p.target?.live === true)); }, key, timeout);
  const part = (key) => ev((k) => { const p = [...(/** @type {any} */ (window)).__integration.round5.kit.items].find((x) => x.key === k && x.alive && !x.removing); return p ? { id: p.id, x: p.x, y: p.y, w: p.w, h: p.h, hidden: Boolean(p.hidden), disabled: Boolean(p.disabled) } : null; }, key);
  // Flat (before XR): a real mouse click at the part's projected point (the user gesture for requestSession).
  const flatClick = async (key) => {
    must(`${J.j} ${key} ready`, await ready(key));
    const p = await ev((k) => { const m = (/** @type {any} */ (window)).__integration.menu, q = [...(/** @type {any} */ (window)).__integration.round5.kit.items].find((x) => x.key === k && x.alive && !x.removing);
      const c = m.app.graphicsDevice.canvas, b = c.getBoundingClientRect(), t = m.context.camera.camera.worldToScreen(q.root.getPosition()); return { x: b.left + t.x * b.width / c.width, y: b.top + t.y * b.height / c.height }; }, key);
    await page.mouse.move(p.x, p.y); await sleep(300); await page.mouse.click(p.x, p.y, { delay: 80 }); await sleep(300);
  };
  // In XR: aim the right controller from hand height at a kit part.
  const aim = (key) => ev((k) => {
    const x = (/** @type {any} */ (window)).__integration, d = /** @type {any} */ (window).__xrDevice, c = d.controllers.right;
    const p = [...x.round5.kit.items].find((q) => q.key === k && q.alive && !q.removing), R = x.menu.context.camera.parent.getPosition(), h = d.position;
    c.position.set(h.x + 0.18, h.y - 0.35, h.z - 0.25);
    const t = p.root.getPosition(), o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z };
    let v = { x: t.x - o.x, y: t.y - o.y, z: t.z - o.z }; const L = Math.hypot(v.x, v.y, v.z); v = { x: v.x / L, y: v.y / L, z: v.z / L };
    let q = [v.y, -v.x, 0, 1 - v.z]; const n = Math.hypot(...q); q = q.map((e) => e / n); c.quaternion.set(q[0], q[1], q[2], q[3]);
  }, key);
  const pressVr = async (key) => { await ev(() => (/** @type {any} */ (window)).__xrDevice.controllers.right.quaternion.set(0, 1, 0, 0)); await sleep(250); await aim(key); await sleep(400); await trigger(1); await sleep(350); await trigger(0); await sleep(500); };
  const tpose = () => grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
  const head = () => ev(() => { const d = /** @type {any} */ (window).__xrDevice; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1); });
  // 2. Native Setup -> Enter VR -> controller T-pose (hold both grips) -> Home in VR.
  if (await ev(() => (/** @type {any} */ (window)).__integration.round5.route === 'setup')) await flatClick('setup-vr');
  must(`${J.j} 2 native Setup VR`, await route('setup-vr'));
  if (!await ev(() => (/** @type {any} */ (window)).__integration.menu.xr.active)) await flatClick('enter-vr');
  must(`${J.j} 2a Enter VR: the IWER session starts`, await until(page, () => (/** @type {any} */ (window)).__integration.menu.xr.active, null, 15000), '');
  await head(); await tpose(); await sleep(500); await squeeze(1);
  const measured = await until(page, () => { const x = (/** @type {any} */ (window)).__integration, c = x.game.getBodyCalibrationSnapshot(); return c.source === 'xr' && c.status === 'measured' && (c.tracking === true || x.round5.route === 'home'); }, null, 30000);
  await sleep(300); await squeeze(0);
  must(`${J.j} 2b controller T-pose measured`, measured, JSON.stringify(await ev(() => ({ route: (/** @type {any} */ (window)).__integration.round5.route, ...(/** @type {any} */ (window)).__integration.game.getBodyCalibrationSnapshot() }))));
  await sleep(1200);
  if (await ev(() => (/** @type {any} */ (window)).__integration.round5.route === 'setup-vr')) await pressVr('enter-vr');
  must(`${J.j} 2c Home in VR`, await route('home', 30000));
  await ev((injected) => { const w = /** @type {any} */ (window); w.__runEvents = [];
    // Software rendering makes each page call slow: watch the results screen from inside the page.
    w.__pcWatch = { results: null, confetti: null };
    const watch = () => { const x = w.__integration, it = [...(x.round5.kit?.items ?? [])], now = performance.now();
      if (!w.__pcWatch.results && x.round5.route === 'results' && it.some((p) => p.key === 'results-ring' && p.alive && p.show >= .99)) w.__pcWatch.results = now;
      if (!w.__pcWatch.confetti && it.some((p) => p.key === 'results-confetti' && p.alive)) w.__pcWatch.confetti = now;
      requestAnimationFrame(watch); };
    requestAnimationFrame(watch);
    for (const t of ['aerobeat-integration-song-end', 'aerobeat-integration-run-end']) addEventListener(t, (e) => w.__runEvents.push({ type: t, ...(/** @type {CustomEvent} */ (e)).detail }));
    if (!injected) return;
    // Runs inside backToMenu before grading: the songs array is the real run's results.
    addEventListener('aerobeat-integration-run-end', () => { const songs = w.__integration.state.lastResult?.songs ?? [];
      songs.forEach((s, i) => {
        const n = Math.max(4, s.hits + s.misses); s.hits = n; s.misses = 0; s.maxCombo = n; s.score = n * 115; s.bombs = 0; s.walls = 0;
        s.feverIntervals = []; delete s.scoreModifiers;
        if (injected === 'fever') { s.feverIntervals = [[0, .8]]; s.scoreModifiers = { speed: 1.25, ghostNotes: true, removedObstacles: true, removedFlowBombs: false }; if (i === 0) s.bombs = 1; }
        if (injected === 'perfect') s.feverIntervals = [[0, .3]];
        if (injected === 'partial') { if (i === 1) { s.hits = n - 2; s.misses = 2; s.score = (n - 2) * 115; s.maxCombo = n - 2; }
          if (i === songs.length - 1) { s.end = 'stopped'; s.timelinePositionMs = Math.round((s.map.seconds ?? 4) * 500); } }
      }); }, { once: true });
  }, mode);
  // 3. A real four-song Play run in VR.
  await grips([-0.2, 1.0, -0.2], [0.2, 1.0, -0.2]);
  await ev(() => { const x = (/** @type {any} */ (window)).__integration, p = x.content.recommended[0], cdn = 'https://cfcdn.beatsaver.com/';
    const maps = [['1d436', 'samsung notification sound', 'samsung', 4, '4c66af61cb7eef57913ad855f49f5e6f02479ec7'], ['268df', 'USB sound', 'Microsoft', 9, 'd61e7c6baecf7d36a10ec8511da2ebbbc6f77d36'],
      ['2f61', 'Hakata no Shio', '', 4, '9b75a05abad66cfff5f67526c4f3121c7451087a'], ['2e2c5', 'Metal Pipe Falling', '', 4, 'db4cd94b11f9917d304eb874549fdc0dd3ea9858']]
      .map(([id, songName, artist, seconds, hash]) => ({ id, name: songName, songName, artist, mapper: '', seconds, cover: `${cdn}${hash}.jpg` }));
    x.startRun('play', { ...p, id: 'e2e-playlist-complete', name: 'Short Sounds Mix', maps }, maps, true); });
  for (let song = 0; song < 4; song++) {
    const on = await until(page, (i) => { const x = (/** @type {any} */ (window)).__integration, s = x.game.graph.gameplay.getSnapshot().session?.state; return x.state.run?.position === i && ['calibrating', 'countdown', 'playing'].includes(s); }, song, 180000);
    must(`${J.j} 3.${song} song ${song + 1} starts in VR`, on, JSON.stringify({ ...(await gameState(J)), preparation: await ev(() => { const r = (/** @type {any} */ (window)).__integration.state.run, p = r?.preparation; return p ? { status: p.status, phase: p.phase, loaded: p.loadedBytes, total: p.totalBytes, error: String(p.error?.message ?? p.error ?? '') } : { none: true, started: r?.hostedStarted ?? null }; }), route: await ev(() => (/** @type {any} */ (window)).__integration.round5.route), errors: J.errors.slice(-5) }));
    if (await ev(() => (/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state === 'calibrating')) {
      await tpose(); await sleep(300); await squeeze(1);
      await until(page, () => (/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state !== 'calibrating', null, 20000);
      await squeeze(0);
    }
    await grips([-0.25, 1.2, -0.35], [0.25, 1.2, -0.35]);
    must(`${J.j} 4.${song} song ${song + 1} completes`, await until(page, (n) => (/** @type {any} */ (window)).__runEvents.filter((e) => e.type === 'aerobeat-integration-song-end').length > n, song, 240000), JSON.stringify(await gameState(J)));
  }
  const back = await until(page, () => Boolean((/** @type {any} */ (window)).__pcWatch.results), null, 30000);
  await J.shot(`${tag}-vr-filling`);
  const award = await until(page, () => Boolean((/** @type {any} */ (window)).__pcWatch.confetti), null, mode === 'fever' ? 9000 : 6000);
  if (award) { await until(page, () => [...(/** @type {any} */ (window)).__integration.round5.kit.items].some((p) => p.key === 'results-confetti' && p.alive && p.show >= .99), null, 3000); await sleep(500); await J.shot(`${tag}-vr-fever-confetti`); }
  const facts = await ev(() => { const x = (/** @type {any} */ (window)).__integration, w = x.state.lastResult?.workout; return w && { grade: w.grade, accuracy: w.accuracy, perfect: w.perfect, complete: w.complete, feverShare: w.feverShare, feverAward: w.feverAward, bombs: w.bombs, walls: w.walls, songs: w.songs.map((s) => [s.title, s.grade, s.score, s.partial, s.bombs, s.walls]), modifiers: w.modifiers, multiplier: w.multiplier, active: x.menu.xr.active }; });
  must(`${J.j} 5 the run ends on Playlist Complete inside VR`, back && facts?.active && facts.songs.length === 4, JSON.stringify(facts));
  must(`${J.j} 5a S only for a perfect run`, facts && (facts.grade === 'S') === facts.perfect, JSON.stringify(facts));
  if (mode === 'fever') must(`${J.j} 5b injected Fever + one bomb: A+ with the Fever award and three modifiers`, facts?.grade === 'A+' && facts.feverAward && facts.bombs === 1 && facts.modifiers?.length === 3, JSON.stringify(facts));
  if (mode === 'perfect') must(`${J.j} 5b injected perfect run: S, no award`, facts?.grade === 'S' && facts.perfect && !facts.feverAward, JSON.stringify(facts));
  if (mode === 'partial') must(`${J.j} 5b injected partial run: last song Partial, not complete, no S`, facts?.songs.at(-1)?.[3] === true && !facts.complete && facts.grade !== 'S', JSON.stringify(facts));
  const keys = ['results-grade-panel', 'results-list-panel', 'results-ring', 'results-facts', 'results-song-0', 'results-song-1', 'results-song-2', 'results-song-3', 'results-review', 'results-home'];
  const present = await Promise.all(keys.map(part));
  must(`${J.j} 6 two panels, four songs, Review and Home`, present.every(Boolean) && present[0].x < present[1].x && !(await part('results-panel')) && !(await part('play-again')), JSON.stringify(present));
  must(`${J.j} 7 confetti plays in VR exactly when the Fever award is earned`, award === Boolean(facts?.feverAward), JSON.stringify(await ev(() => (/** @type {any} */ (window)).__pcWatch)));
  await until(page, () => ![...(/** @type {any} */ (window)).__integration.round5.kit.items].some((p) => p.key === 'results-confetti' && p.alive), null, 8000);
  await J.shot(`${tag}-vr-rest`);
  if (facts?.feverAward) { await aim('results-ring'); await sleep(900); await J.shot(`${tag}-vr-fever-tooltip`); }
  if (await part('results-down')) {
    for (let i = 0; i < 8 && !(await part('results-down'))?.disabled; i++) await pressVr('results-down');
    await sleep(800);
    const mods = await part(facts?.modifiers?.length ? 'results-mods-total' : 'results-song-3');
    must(`${J.j} 8 the list scrolls to its end (modifiers section)`, mods && !mods.hidden, JSON.stringify(mods));
    await J.shot(`${tag}-vr-modifiers`);
    for (let i = 0; i < 8 && !(await part('results-up'))?.disabled; i++) await pressVr('results-up');
  } else if (await part('results-mods-total')) await J.shot(`${tag}-vr-modifiers`);
  await pressVr('results-review'); await sleep(900);
  must(`${J.j} 9 Review shows each song's detail`, Boolean(await part('results-song-0')) && await ev(() => [...(/** @type {any} */ (window)).__integration.round5.kit.items].some((p) => p.key === 'results-review' && p.label === 'Summary')), '');
  await J.shot(`${tag}-vr-review`);
  await pressVr('results-review'); await sleep(600);
  // 10. Leave VR: the same results render with the flat (2D) layout.
  // Results has no utility bar and the stock Exit VR pill is off in this shell: leave VR as the headset's
  // system Exit does, by ending the real XRSession; the app must re-render the same results flat.
  await ev(() => (/** @type {any} */ (window)).__integration.menu.app.xr.session.end());
  const left = await until(page, () => !(/** @type {any} */ (window)).__integration.menu.xr.active, null, 8000);
  const flat = left && await until(page, () => { const x = (/** @type {any} */ (window)).__integration; return x.round5.route === 'results' && !x.menu.moving && [...x.round5.kit.items].some((p) => p.key === 'results-grade-panel' && p.alive && !p.removing); }, null, 15000);
  must(`${J.j} 10 Exit VR: flat (2D) shows the same Playlist Complete`, flat, JSON.stringify(await ev(() => { const x = (/** @type {any} */ (window)).__integration; return { xr: x.menu.xr.active, route: x.round5.route, utility: [...x.round5.kit.items].filter((p) => p.alive && /^v2-utility/.test(p.key ?? '')).map((p) => p.key) }; })));
  // The flat screen is a fresh presentation: the ring fills again (and the confetti replays with the award).
  if (facts?.feverAward) {
    await ev(() => { (/** @type {any} */ (window)).__pcWatch.confetti = null; });
    if (await until(page, () => Boolean((/** @type {any} */ (window)).__pcWatch.confetti), null, 9000)) { await sleep(400); await J.shot(`${tag}-flat-fever-confetti`); }
    await until(page, () => ![...(/** @type {any} */ (window)).__integration.round5.kit.items].some((p) => p.key === 'results-confetti' && p.alive), null, 9000);
  } else await sleep(4500);
  await settle(J, 800); await J.shot(`${tag}-flat`);
  if (facts?.feverAward) {
    const r = Object.entries(await rects(J)).find(([n]) => n.startsWith('results-ring#'))?.[1];
    if (r) { await page.mouse.move((r.left + r.right) / 2, (r.top + r.bottom) / 2, { steps: 4 }); await sleep(900); await J.shot(`${tag}-flat-fever-tooltip`); await page.mouse.move(5, 5); }
  }
  const down = Object.entries(await rects(J)).find(([n]) => n.startsWith('results-down#'))?.[1];
  if (down) { for (let i = 0; i < 8 && !(await part('results-down'))?.disabled; i++) { await page.mouse.click((down.left + down.right) / 2, (down.top + down.bottom) / 2); await sleep(500); } await sleep(600); await J.shot(`${tag}-flat-modifiers`); }
  writeFileSync(path.join(outDir, `${tag}.json`), JSON.stringify({ simulatedVR: true, injected: mode, facts }, null, 2));
  noErrors(J, '11');
}

/**
 * friends-setup (AEROBEAT_API_TOKEN_NEW: a brand-new account that hasn't answered the age step):
 * first sign-in shows the age place; real clicks step the month and year, confirm, then pick a
 * suggested handle; the live API then has the adult band and the handle. The caller's script
 * resets the account (aerobeat-vendor-aws/ops/e2e-friends-ui.sh).
 */
async function friendsSetup(J) {
  const t = process.env.AEROBEAT_API_TOKEN_NEW ?? '';
  if (!t) { console.log(`SKIP ${J.j}: AEROBEAT_API_TOKEN_NEW not set`); return; }
  await openPage(J);
  await J.ev((tok) => (/** @type {any} */ (window)).__integration.setApiToken(tok), t);
  must(`${J.j} 1 first sign-in shows birthday editor`, await until(J.page, () => (/** @type {any} */ (window)).__integration.setup.ageOpen, null, 20000));
  let ageSaves = 0;
  const ageRequest = (req) => { if (req.method() === 'PUT' && req.url().endsWith('/v1/me/age')) ageSaves++; };
  J.page.on('request', ageRequest);
  await pressKit(J, 'setup-cancel');
  must(`${J.j} 1a Cancel returns to guest without saving`, await until(J.page, () => { const x = (/** @type {any} */ (window)).__integration; return !x.auth.signedIn && !x.setup.ageOpen && x.menu.screen.id === 'home'; }, null, 15000) && ageSaves === 0);
  await J.ev((tok) => (/** @type {any} */ (window)).__integration.setApiToken(tok), t);
  await until(J.page, () => (/** @type {any} */ (window)).__integration.setup.ageOpen, null, 20000);
  await settle(J, 2000); await shot(J, 'friends-birthday');
  await pressKit(J, 'age-year-down-10'); await pressKit(J, 'age-year-up-10');
  await pressKit(J, 'age-year-down-10'); await pressKit(J, 'age-year-down');
  await pressKit(J, 'age-year-up'); await pressKit(J, 'age-year-down');
  await pressKit(J, 'age-month-prev'); await pressKit(J, 'age-month-next');
  await pressKit(J, 'age-month-next'); // January → February
  const set = await J.ev(() => ({ ...(/** @type {any} */ (window)).__integration.setup }));
  must(`${J.j} 2 steppers move (Feb, 11 years back)`, set.month === 2 && set.year === new Date().getUTCFullYear() - 36, JSON.stringify(set));
  await pressKit(J, 'age-continue');
  await until(J.page, () => (/** @type {any} */ (window)).__integration.setup.confirming === true, null, 5000);
  await settle(J);
  must(`${J.j} 2a confirmation has no editing controls and no save yet`, ageSaves === 0 && !(await J.ev(() => (/** @type {any} */ (window)).__integration.kitHost.names())).some((n) => /^age-(month|year)-/.test(n)));
  await shot(J, 'friends-birthday-confirm');
  await pressKit(J, 'age-change');
  must(`${J.j} 2b Change returns to editor without saving`, ageSaves === 0 && await J.ev(() => !(/** @type {any} */ (window)).__integration.setup.confirming));
  await pressKit(J, 'age-continue'); await pressKit(J, 'age-confirm');
  must(`${J.j} 3 handle step after explicit birthday confirmation`, await until(J.page, () => (/** @type {any} */ (window)).__integration.setup.handleOpen, null, 20000) && ageSaves === 1);
  await settle(J, 2000); await shot(J, 'friends-handle-cancellable');
  await pressKit(J, 'setup-cancel');
  must(`${J.j} 3a handle Cancel returns to guest`, await until(J.page, () => !(/** @type {any} */ (window)).__integration.auth.signedIn, null, 15000));
  await J.ev((tok) => (/** @type {any} */ (window)).__integration.setApiToken(tok), t);
  await until(J.page, () => (/** @type {any} */ (window)).__integration.setup.handleOpen, null, 20000);
  await pressKit(J, 'handle-0');
  must(`${J.j} 4 rights step follows handle, unchecked`, await until(J.page, () => { const s = (/** @type {any} */ (window)).__integration.setup; return s.rightsOpen && !s.rightsChecked; }, null, 20000));
  await settle(J, 1500); await shot(J, 'friends-rights-unchecked');
  let saves = 0;
  const rightsRequest = (req) => { if (req.method() === 'PUT' && req.url().endsWith('/v1/me/rights')) saves++; };
  J.page.on('request', rightsRequest);
  await pressKit(J, 'rights-continue');
  const before = await J.ev(async () => (await (/** @type {any} */ (window)).__integration.auth.api.request('/v1/music')).body.rightsAcceptedAt);
  must(`${J.j} 4a unchecked Continue cannot accept`, saves === 0 && !before && await J.ev(() => (/** @type {any} */ (window)).__integration.setup.rightsOpen));
  await pressKit(J, 'rights-checkbox');
  must(`${J.j} 4b checkbox is explicitly checked`, await until(J.page, () => (/** @type {any} */ (window)).__integration.setup.rightsChecked, null, 5000));
  await settle(J, 1500); await shot(J, 'friends-rights-checked');
  await pressKit(J, 'rights-continue');
  must(`${J.j} 4c accepted rights returns to visible Home Library target`, await waitScreen(J, 'home', null, 20000) && await until(J.page, () => { const x = (/** @type {any} */ (window)).__integration; return !x.setup.rightsOpen && Boolean(x.menu.hands.targetsOnScreen().library); }, null, 15000));
  const saved = await J.ev(async () => (await (/** @type {any} */ (window)).__integration.auth.api.request('/v1/music')).body.rightsAcceptedAt);
  must(`${J.j} 4d one explicit save persists rightsAcceptedAt`, saves === 1 && Number.isFinite(Date.parse(saved)), String(saved));
  J.page.off('request', rightsRequest);
  await J.page.reload();
  await until(J.page, () => Boolean((/** @type {any} */ (window)).__integration?.menu), null, 30000);
  await J.ev((tok) => (/** @type {any} */ (window)).__integration.setApiToken(tok), t);
  await settle(J, 1500);
  must(`${J.j} 4e next sign-in skips accepted rights`, await J.ev(() => { const s = (/** @type {any} */ (window)).__integration.setup; return !s.rightsOpen && Boolean(s.rightsAcceptedAt); }));
  const me = await J.ev(async () => { const a = (/** @type {any} */ (window)).__integration.auth; return { me: await a.api.friends.me(), athlete: a.api.athlete }; });
  must(`${J.j} 5 live API: adult band, handle set, everything shared`, me.me.ageBand === 'adult' && /^[a-z]+_[a-z]+#\d{4}$/.test(me.me.handle) && Object.values(me.me.share).every(Boolean), JSON.stringify(me.me));
  await press(J, 'more'); await waitScreen(J, 'more');
  await press(J, 'bubble-1'); await waitScreen(J, 'settings');
  const accountIndex = await J.ev(() => (/** @type {any} */ (window)).__integration.settingsPlace().items.findIndex((it) => it.action === 'account'));
  await press(J, `bubble-${accountIndex + 1}`); await waitScreen(J, 'account');
  await shot(J, 'friends-birthday-account');
  await press(J, 'bubble-1');
  must(`${J.j} 6 Account opens Edit birthday`, await until(J.page, () => { const s = (/** @type {any} */ (window)).__integration.setup; return s.ageOpen && s.editing; }, null, 15000));
  await settle(J, 2000); await shot(J, 'friends-birthday-edit');
  await pressKit(J, 'setup-cancel');
  must(`${J.j} 6a Cancel edit keeps account and saves nothing`, await waitScreen(J, 'account', null, 15000) && ageSaves === 1 && await J.ev(() => (/** @type {any} */ (window)).__integration.auth.signedIn));
  await press(J, 'bubble-1'); await pressKit(J, 'age-month-next');
  await pressKit(J, 'age-continue'); await pressKit(J, 'age-confirm');
  must(`${J.j} 6b explicit edit saves again and returns to Account`, await until(J.page, () => { const x = (/** @type {any} */ (window)).__integration; return !x.setup.ageOpen && x.menu.screen.id === 'account'; }, null, 20000) && ageSaves === 2);
  const afterEdit = await J.ev(async () => (/** @type {any} */ (window)).__integration.auth.api.friends.me());
  must(`${J.j} 6c adult birthday edit preserves existing handle`, afterEdit.handle === me.me.handle && afterEdit.ageBand === 'adult', JSON.stringify(afterEdit));
  J.page.off('request', ageRequest);
  noErrors(J, '7');
}

/** Press a glass-kit part by its stable name (kit target names are "<name>#<n>"). */
async function pressKit(J, key, timeout = 15000) {
  const ok = await until(J.page, (k) => Object.keys((/** @type {any} */ (window)).__integration.menu.hands.targetsOnScreen()).some((n) => n.startsWith(k + '#')), key, timeout);
  if (!ok) throw new StepFailure(`${J.j}: kit part ${key} not on screen (${JSON.stringify(Object.keys(await rects(J)))})`);
  await J.sleep(700);   // parts bubble up; the resting-pointer rule needs them settled
  // Newest part with that name (a rebuilt screen's old parts are still sinking).
  const all = await rects(J); const name = Object.keys(all).filter((n) => n.startsWith(key + '#')).sort((x, y) => Number(y.split('#')[1]) - Number(x.split('#')[1]))[0];
  const r = all[name]; await J.page.mouse.click((r.left + r.right) / 2, (r.top + r.bottom) / 2); await rest(J);
}

/**
 * friends (AEROBEAT_API_TOKEN_A / _B: two adult dev accounts with handles; the caller resets their
 * social state): Settings → Privacy → Friends opens the glass-kit tab; B sends A a request by code
 * through the API; A accepts in Requests by a real click; B plays; A reacts 🔥 in Feed; the API shows it.
 */
/** Open a Friends section by click and wait until it is the shown one. */
async function kitSection(J, id) {
  for (let i = 0; i < 3; i++) {
    await pressKit(J, 'friends-' + id);
    if (await until(J.page, (s) => (/** @type {any} */ (window)).__integration.friends.state.section === s, id, 4000)) { await settle(J, 1500); return; }
  }
  throw new StepFailure(`${J.j}: section ${id} did not open`);
}
async function friendsJourney(J) {
  const ta = process.env.AEROBEAT_API_TOKEN_A ?? '', tb = process.env.AEROBEAT_API_TOKEN_B ?? '';
  if (!ta || !tb) { console.log(`SKIP ${J.j}: AEROBEAT_API_TOKEN_A/_B not set`); return; }
  await openPage(J);
  await J.ev((t) => (/** @type {any} */ (window)).__integration.setApiToken(t), ta);
  if (await J.ev(() => (/** @type {any} */ (window)).__integration.setup.rightsOpen)) {
    await pressKit(J, 'rights-checkbox'); await pressKit(J, 'rights-continue');
    await until(J.page, () => !(/** @type {any} */ (window)).__integration.setup.rightsOpen, null, 15000);
  }
  const api = (path, opts = {}) => J.ev(async ([p, o, t]) => { const r = await fetch(`https://api.aerobeat-workouts.com${p}`, { method: o.method ?? 'GET', headers: { authorization: `Bearer ${t}`, 'content-type': 'application/json' }, body: o.body ? JSON.stringify(o.body) : undefined }); return { status: r.status, body: await r.json().catch(() => null) }; }, [path, opts, tb]);
  must(`${J.j} 0 Home shows the Friends card when signed in`, await until(J.page, () => Object.keys((/** @type {any} */ (window)).__integration.menu.hands.targetsOnScreen()).some((n) => n.startsWith('home-friends#')), null, 20000));
  await J.sleep(1500); await shot(J, 'friends-home-card');
  await press(J, 'more'); await waitScreen(J, 'more');
  must(`${J.j} 0a the card sinks away off Home`, await until(J.page, () => !Object.keys((/** @type {any} */ (window)).__integration.menu.hands.targetsOnScreen()).some((n) => n.startsWith('home-friends#')), null, 10000));
  await press(J, 'bubble-1'); await waitScreen(J, 'settings');
  const settingsItems = await J.ev(() => (/** @type {any} */ (window)).__integration.settingsPlace().items.map((it) => it.action));
  await press(J, `bubble-${settingsItems.indexOf('privacy') + 1}`); await waitScreen(J, 'privacy');
  const privacy = await J.ev(() => (/** @type {any} */ (window)).__integration.menu.screen);
  void privacy;
  await press(J, 'bubble-3');
  must(`${J.j} 1 Privacy → Friends opens the glass-kit tab`, await until(J.page, () => (/** @type {any} */ (window)).__integration.kitHost?.open === true, null, 15000));
  await kitSection(J, 'code');
  await shot(J, 'friends-code');
  const code = await J.ev(() => (/** @type {any} */ (window)).__integration.friends.state.me.code);
  const sent = await api('/v1/friends/requests', { method: 'POST', body: { code } });
  must(`${J.j} 2 B requests A by code (API)`, sent.status === 200 && sent.body.sent === true, JSON.stringify(sent));
  await J.ev(() => (/** @type {any} */ (window)).__integration.friends.refresh());
  await kitSection(J, 'requests');
  await shot(J, 'friends-requests');
  await pressKit(J, 'req-accept-0');
  const list = await until(J.page, () => ((/** @type {any} */ (window)).__integration.friends.state.list?.friends ?? []).length === 1, null, 15000);
  must(`${J.j} 3 A accepts by click; both are friends`, list && (await api('/v1/friends')).body.friends.length === 1);
  const play = await api('/v1/activity', { method: 'POST', body: { kind: 'song_play', song: 'beatsaver:562b2', durationSec: 180, completed: true, score: { points: 5000 } } });
  must(`${J.j} 4 B plays`, play.status === 201);
  await J.ev(() => (/** @type {any} */ (window)).__integration.friends.refresh());
  await kitSection(J, 'feed');
  await shot(J, 'friends-feed');
  await pressKit(J, 'react-0-fire');
  const reacted = await until(J.page, () => ((/** @type {any} */ (window)).__integration.friends.state.feed?.items ?? []).some((i) => i.mine === 'fire'), null, 15000);
  const own = (await api('/v1/friends/feed')).body.items.find((i) => i.self);
  must(`${J.j} 5 A reacts 🔥 by click; B sees it on their own workout`, reacted && own?.reactions?.some((r) => r.emoji === 'fire'), JSON.stringify(own));
  // Your progress on Playlist detail: B finishes today's API playlist; A opens its preview.
  const daily = await J.ev(() => { const p = (/** @type {any} */ (window)).__integration.content.playlistOfTheDay; return p?.source === 'aerobeat-api' ? p.id : null; });
  if (daily) {
    await api('/v1/activity', { method: 'POST', body: { kind: 'playlist_play', playlist: daily, completed: true, partial: false, durationSec: 1200, score: { points: 48200 } } });
    await J.ev(() => (/** @type {any} */ (window)).__integration.friends.refresh());
    await pressKit(J, 'friends-back'); await waitScreen(J, 'privacy');
    await J.ev(() => (/** @type {any} */ (window)).__integration.menu.goTo({ id: 'preview', index: 0 }));
    const shown = await until(J.page, () => Object.keys((/** @type {any} */ (window)).__integration.menu.hands.targetsOnScreen()).length > 0 && (/** @type {any} */ (window)).__integration.kitHost.kit && [...(/** @type {any} */ (window)).__integration.kitHost.kit.items].some((it) => it.alive && it.key === 'preview-friends' && !it.removing), null, 20000);
    must(`${J.j} 5a Playlist detail shows friends' bests (Your progress)`, shown);
    await settle(J, 1500); await shot(J, 'friends-preview-progress');
    await J.ev(() => (/** @type {any} */ (window)).__integration.menu.goTo({ id: 'home' })); await waitScreen(J, 'home');
    await J.ev(() => (/** @type {any} */ (window)).__integration.openFriends());
    await until(J.page, () => (/** @type {any} */ (window)).__integration.kitHost?.open === true, null, 15000);
  } else console.log(`SKIP ${J.j} 5a: today's daily is not an API playlist`);
  await kitSection(J, 'add');
  for (const ch of ['K', '7']) { await J.ev((c) => { const f = (/** @type {any} */ (window)).__integration.friends; while (!f.keypad().keys.includes(c)) f.nextKeys(); (/** @type {any} */ (window)).__integration.kitHost.refresh(); }, ch); await pressKit(J, `kp-${ch}`); }
  await settle(J, 1500);
  const typed = await J.ev(() => (/** @type {any} */ (window)).__integration.friends.keypad().entered);
  must(`${J.j} 6 keypad types by click`, typed === 'K7', typed);
  await shot(J, 'friends-add');
  await pressKit(J, 'friends-back');
  must(`${J.j} 7 Back returns to the menu (Privacy)`, await waitScreen(J, 'privacy', null, 15000) && !(await J.ev(() => (/** @type {any} */ (window)).__integration.kitHost.open)));
  noErrors(J, '7');
}

/**
 * SMS double opt-in against the real API, while delivery is deliberately off.
 * The caller supplies an adult account with completed setup, SMS off, and an explicitly owned
 * test phone. No default phone, mocked response, direct state edit or verification bypass.
 */
async function smsConsent(J) {
  const token = process.env.AEROBEAT_API_TOKEN_SMS || process.env.AEROBEAT_API_TOKEN_A || '';
  const suppliedPhone = process.env.AEROBEAT_SMS_TEST_PHONE ?? '';
  if (!token || !suppliedPhone) { console.log(`SKIP ${J.j}: requires AEROBEAT_API_TOKEN_SMS (or _A) and explicit AEROBEAT_SMS_TEST_PHONE`); return; }
  // The UI's keypad accepts digits; +1 and ordinary formatting in the explicit input are optional.
  const phone = suppliedPhone.replace(/[^\d]/gu, '');
  must(`${J.j} 0 supplied test phone is a valid US mobile-number shape`, /^(?:1)?[2-9]\d{2}[2-9]\d{6}$/u.test(phone));
  await openPage(J);
  await J.ev((t) => (/** @type {any} */ (window)).__integration.setApiToken(t), token);
  const before = await J.ev(async () => (/** @type {any} */ (window)).__integration.auth.api.notify.get());
  must(`${J.j} 1 live precondition: SMS off and available for this adult`, before.sms?.on === false && before.sms?.available === true);

  await press(J, 'more'); must(`${J.j} 2a More opens`, await waitScreen(J, 'more'));
  await press(J, 'bubble-1'); must(`${J.j} 2b Settings opens`, await waitScreen(J, 'settings'));
  const accountIndex = await J.ev(() => (/** @type {any} */ (window)).__integration.settingsPlace().items.findIndex((it) => it.action === 'account'));
  must(`${J.j} 2c Settings offers Account`, accountIndex >= 0);
  await press(J, `bubble-${accountIndex + 1}`);
  must(`${J.j} 2d normal Account navigation opens`, await waitScreen(J, 'account'));
  // Keep this existing golden unmasked/unrepinned: the new SMS bubble intentionally changes it.
  await settle(J); await shot(J, 'friends-birthday-account');
  await press(J, 'bubble-1');
  must(`${J.j} 2e birthday remains Account bubble 1`, await until(J.page, () => { const s = (/** @type {any} */ (window)).__integration.setup; return s.ageOpen && s.editing; }, null, 15000));
  await pressKit(J, 'setup-cancel');
  must(`${J.j} 2f birthday Cancel returns to Account`, await waitScreen(J, 'account'));
  await press(J, 'bubble-2');
  must(`${J.j} 3 SMS bubble 2 opens initially unchecked consent`, await until(J.page, () => { const s = (/** @type {any} */ (window)).__integration.sms; return s?.open && s.step === 'consent' && s.checked === false && !s.saving && s.available === true && typeof s.consentText === 'string' && s.consentText.length > 0; }, null, 15000));
  // Read the actual rendered kit part's disabled flag, not a copied gating formula.
  const sendDisabled = () => J.ev(() => [...(/** @type {any} */ (window)).__integration.kitHost.kit.items].filter((it) => it.alive && !it.removing && it.key === 'sms-send').at(-1)?.disabled);
  let starts = 0, confirms = 0;
  const smsRequest = (req) => {
    if (req.method() !== 'POST') return;
    if (new URL(req.url()).pathname === '/v1/notify/sms/start') starts++;
    if (new URL(req.url()).pathname === '/v1/notify/sms/confirm') confirms++;
  };
  J.page.on('request', smsRequest);
  try {
    await settle(J, 2000); await shot(J, 'sms-consent-unchecked');
    for (const [key, target] of [['sms-terms', 'https://www.aerobeat-workouts.com/legal/terms/'], ['sms-privacy', 'https://www.aerobeat-workouts.com/legal/privacy/']]) {
      const opened = J.context.waitForEvent('page', { timeout: 15000 });
      await pressKit(J, key);
      const popup = await opened;
      try {
        await popup.waitForURL(target, { waitUntil: 'domcontentloaded', timeout: 15000 });
        must(`${J.j} 3 legal ${key} opens its actual policy page`, popup.url() === target);
      } finally { await popup.close(); await J.page.bringToFront(); }
    }
    must(`${J.j} 3 legal links do not consent or submit`, await J.ev(() => { const s = (/** @type {any} */ (window)).__integration.sms; return s.open && s.step === 'consent' && s.checked === false && s.phone === ''; }) && starts === 0 && confirms === 0);
    must(`${J.j} 3a Send disabled before phone and consent`, await sendDisabled() === true);
    await pressKit(J, 'sms-send');
    must(`${J.j} 3b unchecked Send does not call start`, starts === 0);
    await pressKit(J, 'sms-consent');
    must(`${J.j} 3c consent alone cannot enable Send without a valid phone`, await J.ev(() => (/** @type {any} */ (window)).__integration.sms.checked === true) && await sendDisabled() === true);
    await pressKit(J, 'sms-consent');
    // Phone entry uses the same keyboard events as a person; the seam is read-only.
    await J.page.keyboard.type(phone);
    must(`${J.j} 4 phone editable but Send still disabled without consent`, await until(J.page, (p) => { const s = (/** @type {any} */ (window)).__integration.sms; return s.phone === p && s.checked === false; }, phone, 5000) && await sendDisabled() === true && starts === 0);
    await pressKit(J, 'sms-consent');
    must(`${J.j} 4a explicit consent plus valid phone and browser time zone enables Send`, await until(J.page, () => { const s = (/** @type {any} */ (window)).__integration.sms; return s.checked === true && s.tz === Intl.DateTimeFormat().resolvedOptions().timeZone && Boolean(s.tz) && !s.saving; }, null, 5000) && await sendDisabled() === false);
    await settle(J, 2000); await shot(J, 'sms-consent-checked');
    const [response] = await Promise.all([
      J.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/v1/notify/sms/start', { timeout: 20000 }),
      pressKit(J, 'sms-send'),
    ]);
    const body = await response.json();
    const submitted = response.request().postDataJSON();
    const browserTz = await J.ev(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
    must(`${J.j} 5 real SMS start sends explicit consent and tz; delivery stays sent:false`, response.ok() && body.sent === false && starts === 1 && submitted.phone === phone && submitted.consent === true && submitted.tz === browserTz);
    must(`${J.j} 5a start opens the code step without enabling SMS`, await until(J.page, () => { const s = (/** @type {any} */ (window)).__integration.sms; return s.open && s.step === 'code' && s.sent === false && !s.saving; }, null, 15000));
    const names = await J.ev(() => (/** @type {any} */ (window)).__integration.kitHost.names());
    must(`${J.j} 5b code screen offers input, Confirm, Change phone and Cancel`, ['sms-code-input', 'sms-confirm', 'sms-change-phone', 'sms-cancel'].every((n) => names.some((name) => name === n || name.startsWith(n + '#'))));
    // The code panel is named for observation; keyboard entry is handled by the open SMS screen.
    await J.page.keyboard.type('12');
    must(`${J.j} 5c code is editable (partial input only; no confirmation)`, await until(J.page, () => (/** @type {any} */ (window)).__integration.sms.code === '12', null, 5000));
    await J.page.keyboard.press('Backspace');
    must(`${J.j} 5d code supports ordinary backspace`, await until(J.page, () => (/** @type {any} */ (window)).__integration.sms.code === '1', null, 5000));
    await settle(J, 2000); await shot(J, 'sms-consent-code');
    await pressKit(J, 'sms-cancel');
    must(`${J.j} 6 Cancel closes SMS and returns to Account`, await waitScreen(J, 'account') && await J.ev(() => !(/** @type {any} */ (window)).__integration.sms.open));
    const after = await J.ev(async () => (/** @type {any} */ (window)).__integration.auth.api.notify.get());
    must(`${J.j} 6a live SMS remains off; no confirmation request or bypass`, after.sms?.on === false && starts === 1 && confirms === 0);
  } finally { J.page.off('request', smsRequest); }
  noErrors(J, '7');
}

/** Normal privacy UI against two disposable actors; B becomes a teen through the real age API. */
async function friendsPrivacy(J) {
  const ta = process.env.AEROBEAT_API_TOKEN_A ?? '', tb = process.env.AEROBEAT_API_TOKEN_B ?? '';
  if (!ta || !tb) { console.log(`SKIP ${J.j}: requires two owned actor tokens`); return; }
  const ids = ['workouts', 'streak', 'week', 'bests', 'score'];
  const api = (token, path = '/v1/friends/me', method = 'GET', body = undefined) => J.ev(async ([t, p, m, b]) => {
    const r = await fetch(`https://api.aerobeat-workouts.com${p}`, { method: m, headers: { authorization: `Bearer ${t}`, 'content-type': 'application/json' }, ...(b === undefined ? {} : { body: JSON.stringify(b) }) });
    return { status: r.status, body: await r.json() };
  }, [token, path, method, body]);
  const openPrivacy = async () => {
    await press(J, 'more'); await waitScreen(J, 'more');
    await press(J, 'bubble-1'); await waitScreen(J, 'settings');
    const actions = await J.ev(() => (/** @type {any} */ (window)).__integration.settingsPlace().items.map((it) => it.action));
    await press(J, `bubble-${actions.indexOf('privacy') + 1}`); await waitScreen(J, 'privacy');
    await press(J, 'bubble-3');
    return until(J.page, () => (/** @type {any} */ (window)).__integration.kitHost.open && (/** @type {any} */ (window)).__integration.friends.state.section === 'privacy', null, 15000);
  };
  const backHome = async () => {
    await pressKit(J, 'friends-back'); await waitScreen(J, 'privacy');
    for (const screen of ['settings', 'more', 'home']) { await press(J, 'back'); await waitScreen(J, screen); }
  };
  const settled = async () => {
    const ready = await until(J.page, () => {
      const x = (/** @type {any} */ (window)).__integration;
      const rows = [...(x.kitHost.kit?.items ?? [])].filter((it) => it.alive && !it.removing && (it.key === 'friends-enabled' || it.key?.startsWith('share-')));
      return !x.friends.state.privacySaving && rows.length === 7 && rows.every((it) => it.show >= 0.9 && it.want >= 1 && !it.disabled && !it.locked);
    }, null, 15000);
    if (!ready) throw new StepFailure(`${J.j}: adult privacy controls did not become interactive`);
  };
  await openPage(J);
  await J.ev((t) => (/** @type {any} */ (window)).__integration.setApiToken(t), ta);
  const initial = await api(ta);
  must(`${J.j} adult defaults are Friends on, all five categories shared and searchable`, initial.status === 200 && initial.body.ageBand === 'adult' && initial.body.enabled && initial.body.searchable && ids.every((id) => initial.body.share[id] === true));
  must(`${J.j} Settings → Privacy → Friends opens real controls`, await openPrivacy());
  await settle(J, 1500); await shot(J, 'friends-privacy-adult');
  const adultRects = await rects(J);
  const rowRect = (key) => adultRects[Object.keys(adultRects).filter((n) => n.startsWith(key + '#')).sort((a, b) => Number(b.split('#')[1]) - Number(a.split('#')[1]))[0]];
  const lockedRowRects = [rowRect('share-score'), rowRect('share-search')];
  must(`${J.j} adult score/search checkboxes are real interactive parts`, lockedRowRects.every(Boolean));
  for (const id of ids) {
    await pressKit(J, 'share-' + id); await settled();
    const saved = await api(ta);
    must(`${J.j} ${id} unchecked click persists without Save`, saved.status === 200 && saved.body.share[id] === false && await J.ev((key) => (/** @type {any} */ (window)).__integration.friends.privacy().switches.find((s) => s.id === key)?.on === false, id));
  }
  await pressKit(J, 'share-search'); await settled();
  must(`${J.j} searchable unchecked click persists`, (await api(ta)).body.searchable === false);
  await settle(J, 1500); await shot(J, 'friends-privacy-custom');
  await backHome();
  must(`${J.j} normal re-entry retains unchecked server choices`, await openPrivacy() && await J.ev(() => { const v = (/** @type {any} */ (window)).__integration.friends.privacy(); return v.switches.every((s) => !s.on) && !v.search.on; }));
  await pressKit(J, 'friends-enabled'); await settled();
  must(`${J.j} Friends off persists and clears stale social data`, (await api(ta)).body.enabled === false && await J.ev(() => { const s = (/** @type {any} */ (window)).__integration.friends.state; return !s.me.enabled && !s.list && !s.feed && !s.news && !s.invite; }));
  await settle(J, 1500); await shot(J, 'friends-privacy-off');
  await backHome(); await pressKit(J, 'home-friends');
  must(`${J.j} Home card opens privacy when Friends is off`, await until(J.page, () => (/** @type {any} */ (window)).__integration.friends.state.section === 'privacy' && !(/** @type {any} */ (window)).__integration.friends.privacy().friendsOn, null, 15000));
  await pressKit(J, 'friends-enabled'); await settled();
  must(`${J.j} Friends can be re-enabled through its normal control`, (await api(ta)).body.enabled === true);
  for (const id of ids) {
    await pressKit(J, 'share-' + id); await settled();
    const saved = (await api(ta)).body;
    const shown = await J.ev(() => (/** @type {any} */ (window)).__integration.friends.state.me.share);
    must(`${J.j} ${id} checked click restores server and display`, saved.share[id] === true && shown[id] === true);
  }
  await pressKit(J, 'share-search'); await settled();
  const restored = (await api(ta)).body;
  must(`${J.j} all adult choices restore through real checkbox clicks`, restored.searchable && ids.every((id) => restored.share[id] === true));
  await backHome(); await pressKit(J, 'home-friends');
  must(`${J.j} enabled Home card preserves normal Your code entry`, await until(J.page, () => (/** @type {any} */ (window)).__integration.friends.state.section === 'code', null, 15000));
  await backHome();
  const age = await api(tb, '/v1/me/age', 'PUT', { year: new Date().getUTCFullYear() - 15, month: 1 });
  must(`${J.j} owned B is a real server-enforced teen fixture`, age.status === 200 && (await api(tb)).body.ageBand === 'teen');
  await J.ev((t) => (/** @type {any} */ (window)).__integration.setApiToken(t), tb);
  must(`${J.j} teen can enter the same normal privacy screen`, await openPrivacy());
  await settle(J, 1500); await shot(J, 'friends-privacy-teen');
  let puts = 0;
  const countPut = (r) => { if (new URL(r.url()).pathname === '/v1/friends/me' && r.method() === 'PUT') puts++; };
  J.page.on('request', countPut);
  try {
    // Fixed-layout checkbox row centers captured from the enabled adult screen above.
    // The teen's same drawn rows are locked; real pointer clicks must not issue a PUT.
    for (const r of lockedRowRects) { await J.page.mouse.click((r.left + r.right) / 2, (r.top + r.bottom) / 2); await rest(J); }
    const teen = (await api(tb)).body;
    must(`${J.j} teen score/search stay visibly locked off and cannot submit`, puts === 0 && teen.share.score === false && teen.searchable === false && await J.ev(() => { const v = (/** @type {any} */ (window)).__integration.friends.privacy(); return v.switches.find((s) => s.id === 'score').locked && !v.switches.find((s) => s.id === 'score').on && v.search.locked && !v.search.on; }));
  } finally { J.page.off('request', countPut); }
  await pressKit(J, 'friends-back');
  must(`${J.j} teen Back returns to Privacy with kit closed`, await waitScreen(J, 'privacy') && !(await J.ev(() => (/** @type {any} */ (window)).__integration.kitHost.open)));
  noErrors(J, 'final');
}

// Pose-only Flow motion reused from installEveryNoteDriver in e2e-vr-visual-test.mjs.
// Reads real chart/calibration/audio; writes ONLY the allowed IWER controller poses.
// Browser-side readback of the actual rendered XR layer, never the asynchronous DOM compositor.
function captureVrSmokeFrame(inPostrender = false) {
  const app = window.__integration.menu.app;
  if (!inPostrender) return new Promise((resolve, reject) => {
    const done = () => {
      app.off('postrender', done); clearTimeout(timer);
      try { resolve(captureVrSmokeFrame(true)); } catch (error) { reject(error); }
    };
    const timer = setTimeout(() => { app.off('postrender', done); reject(new Error('No rendered XR frame for capture')); }, 10000);
    app.on('postrender', done);
  });
  const gl = app.graphicsDevice.gl, layer = app.xr.session?.renderState.baseLayer;
  if (!gl || !app.xr.active || !layer) throw new Error('Public XR WebGL layer unavailable for actual frame capture');
  const width = layer.framebufferWidth, height = layer.framebufferHeight;
  const v = app.xr.views.list.find(v => v.eye === 'left')?.viewport;
  if (!v || ![width, height, v.x, v.y, v.z, v.w].every(Number.isInteger)
    || width <= 0 || height <= 0 || v.z <= 0 || v.w <= 0 || v.x < 0 || v.y < 0
    || v.x + v.z > width || v.y + v.w > height) throw new Error('Actual XR left-eye viewport outside layer framebuffer');
  const pixels = new Uint8Array(width * height * 4), webgl2 = gl.READ_FRAMEBUFFER !== undefined;
  const target = webgl2 ? gl.READ_FRAMEBUFFER : gl.FRAMEBUFFER;
  const previous = gl.getParameter(webgl2 ? gl.READ_FRAMEBUFFER_BINDING : gl.FRAMEBUFFER_BINDING);
  const pack = webgl2 ? gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING) : null;
  try {
    gl.bindFramebuffer(target, layer.framebuffer);
    if (webgl2) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    if (gl.checkFramebufferStatus(target) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Actual XR framebuffer is incomplete');
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  } finally {
    if (webgl2) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pack);
    gl.bindFramebuffer(target, previous);
  }
  let nonblackPixels = 0;
  for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > 3 || pixels[i + 1] > 3 || pixels[i + 2] > 3) nonblackPixels++;
  if (!nonblackPixels) throw new Error('Actual XR readback is all black: capture failure, not visual acceptance');
  let leftNonblackPixels = 0;
  for (let y = v.y; y < v.y + v.w; y++) for (let x = v.x; x < v.x + v.z; x++) {
    const i = (y * width + x) * 4;
    if (pixels[i] > 3 || pixels[i + 1] > 3 || pixels[i + 2] > 3) leftNonblackPixels++;
  }
  if (!leftNonblackPixels) throw new Error('Actual XR left-eye readback is all black: capture failure, not visual acceptance');
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d'), image = ctx.createImageData(width, height), row = width * 4;
  for (let y = 0; y < height; y++) image.data.set(pixels.subarray((height - 1 - y) * row, (height - y) * row), y * row);
  ctx.putImageData(image, 0, 0);
  const eye = document.createElement('canvas'); eye.width = v.z; eye.height = v.w;
  eye.getContext('2d').drawImage(canvas, v.x, height - v.y - v.w, v.z, v.w, 0, 0, v.z, v.w);
  return { canvasPng: canvas.toDataURL('image/png'), leftEyePng: eye.toDataURL('image/png'), width, height,
    leftViewport: { x: v.x, y: v.y, width: v.z, height: v.w }, nonblackPixels, leftNonblackPixels,
    source: 'public XRWebGLLayer framebuffer at app postrender', simulatedVR: true, candidate: true, goldenApproval: false };
}

function installVrSmokeResumeObserver() {
  const x = window.__integration, g = x.game, graph = g.graph;
  const observation = { events: [], truncated: false }, max = 32;
  let signature = '', disposed = false;
  const observe = snapshot => {
    if (disposed) return;
    try {
      const s = snapshot.session, audio = graph.audio.getStatus(), clock = graph.audio.getClockSnapshot();
      const key = JSON.stringify([s.state, s.pauseReason ?? null, audio.state, audio.nativeStartupPending ?? null]);
      if (key === signature) return;
      signature = key;
      const ray = window.__round5RayObservation;
      observation.events.push({ ms: performance.now(), nativeMs: s.timestampMs, state: s.state,
        pauseReason: s.pauseReason ?? null, route: x.round5.route, audio: audio.state,
        nativeStartupPending: audio.nativeStartupPending ?? null, sourceId: audio.sourceId ?? null,
        seconds: clock.positionSeconds, clockPlaying: clock.playing, audioSyncPending: Boolean(g.audioSyncPending),
        rayPressed: ray?.state?.ray?.pressed ?? null, consumed: ray?.attempt?.consumed ?? null,
        pauseButtonLatch: Boolean(g.xrPresentation?.pausePressed), resumeButtonLatch: Boolean(g.xrPresentation?.resumePressed),
        visibility: document.visibilityState, xrVisibility: x.menu.app.xr.session?.visibilityState ?? null,
        callsite: s.state === 'paused_manual' ? (new Error().stack ?? '').split('\n').slice(1, 7).map(line => line.replace(/https?:\/\/[^\s)]+/gu, '<built-source>')) : [] });
      if (observation.events.length > max) { observation.events.shift(); observation.truncated = true; }
    } catch (error) { observation.error = error.name; }
  };
  const off = graph.gameplay.subscribe(observe);
  observation.dispose = () => { disposed = true; off(); };
  window.__vrSmokeResumeBoundary = observation;
  observe(graph.gameplay.getSnapshot());
}

function installVrSmokeSwings({ oneHanded = null } = {}) {
  const x = window.__integration, g = x.game, app = x.menu.app;
  const dirs = [[0, 1], [0, -1], [-1, 0], [1, 0], [-Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, Math.SQRT1_2], [-Math.SQRT1_2, -Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]];
  const names = ['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right'];
  const observation = { hit: null, dispose: null, oneHanded, attempts: [], errors: [], complete: false };
  const initial = oneHanded ? Object.fromEntries(['left', 'right'].map(hand => {
    const c = window.__xrDevice.controllers[hand];
    return [hand, { position: [c.position.x, c.position.y, c.position.z], quaternion: [c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w] }];
  })) : null;
  let attempt = null, expected = 'miss', finishedAt = null, identity = null;
  const score = native => native.scorePartitions.reduce((n, p) => n + Number(p.score ?? 0), 0);
  const place = (hand, right, up, f, c) => {
    const sn = Math.sin(c.facingYawRad), co = Math.cos(c.facingYawRad), controller = window.__xrDevice.controllers[hand];
    controller.position.set(c.bodyCentreM.x + right * co - f * sn, up, c.bodyCentreM.z - right * sn - f * co);
    const y = c.facingYawRad / 2, p = Math.PI / 6;
    controller.quaternion.set(Math.cos(y) * Math.sin(p), Math.sin(y) * Math.cos(p), -Math.sin(y) * Math.sin(p), Math.cos(y) * Math.cos(p));
  };
  const swing = (hand, e, list, now, c) => {
    const i = list.indexOf(e), b = e.authoredBeat, dir = dirs[typeof b.direction === 'number' ? b.direction : names.indexOf(b.direction)] ?? dirs[1];
    const room = Math.min(i > 0 ? e.centerTimestampMs - list[i - 1].centerTimestampMs : 1e9, list[i + 1] ? list[i + 1].centerTimestampMs - e.centerTimestampMs : 1e9);
    const duration = Math.max(140, Math.min(360, room * .8));
    const s = (Math.max(0, Math.min(1, (now - (e.centerTimestampMs - duration / 2)) / duration)) - .5) * 2.4 * duration / 360;
    place(hand, (b.placement % 4 + dir[0] * s - 1.5) * c.cellMetres,
      c.shoulderHeightM + (2 - Math.floor(b.placement / 4) + dir[1] * s - 1) * c.cellMetres, c.hitPlaneDistanceM, c);
  };
  const tick = () => {
    const c = g.xrPresentation?.calibration, native = g.graph.gameplay.getSnapshot();
    if (!c || native.session?.state !== 'playing' || observation.errors.length) return;
    const now = g.graph.audio.getClockSnapshot().positionSeconds * 1000;
    if (oneHanded) {
      const config = g.activeGameplayConfiguration;
      const key = `${g.sessionGeneration}|${config?.packageId}|${config?.selectedVariant?.variantId}`;
      if (!['left', 'right'].includes(oneHanded) || config?.selectedVariant?.mode !== 'flow'
        || !config.selectedVariant.modifierIds?.includes(`one_handed_${oneHanded}`) || (identity !== null && identity !== key)) {
        observation.errors.push('Native one-hand Flow identity changed or is missing'); return;
      }
      identity = key;
      for (const hand of ['left', 'right']) place(hand, hand === 'left' ? -.5 : .5, c.shoulderHeightM - .4, -.1, c);
      if (finishedAt !== null) { observation.complete = now - finishedAt >= 1000; return; }
      const list = config.resolvedEvents.filter(e => e.authoredBeat?.type === 'note' && e.authoredBeat.hand === oneHanded
        && Number.isInteger(e.authoredBeat.placement)).sort((a, b) => a.centerTimestampMs - b.centerTimestampMs);
      if (!attempt) {
        const e = list.find(e => e.centerTimestampMs >= now + 700 && !observation.attempts.some(a => a.eventId === e.eventId));
        if (!e) return;
        attempt = { eventId: e.eventId, canonicalHand: oneHanded, physicalHand: expected === 'hit' ? oneHanded : oneHanded === 'left' ? 'right' : 'left',
          expected, centerTimestampMs: e.centerTimestampMs, scoreBefore: score(native), poses: [], rendered: null };
        observation.attempts.push(attempt);
      }
      const e = list.find(e => e.eventId === attempt.eventId);
      if (!e) { observation.errors.push('Actual canonical attempted note disappeared'); return; }
      swing(attempt.physicalHand, e, list, now, c);
      const model = g.graph.renderer.lastModel;
      const icon = model?.objects?.find(o => o.kind === 'icon' && o.targetId === e.eventId && o.role === oneHanded && o.alpha > 0 && o.assetId);
      if (!attempt.rendered && icon && Number.isFinite(model.nowMs) && Math.abs(model.nowMs - now) < 1000) attempt.rendered = {
        eventId: e.eventId, chartId: e.chartId, variantId: e.variantId, frameMs: model.nowMs, role: icon.role, assetId: icon.assetId, position: { ...icon.position } };
      if (now >= e.centerTimestampMs - 200 && now <= e.centerTimestampMs + 300 && attempt.poses.length < 64
        && (!attempt.poses.length || now - attempt.poses.at(-1).songMs >= 16)) {
        const p = window.__xrDevice.controllers[attempt.physicalHand].position;
        attempt.poses.push({ songMs: now, x: p.x, y: p.y, z: p.z });
      }
      return;
    }
    for (const hand of ['left', 'right']) {
      const list = g.graph.content.getSnapshot().resolvedEvents.filter(e => e.authoredBeat?.type === 'note' && e.authoredBeat.hand === hand && Number.isInteger(e.authoredBeat.placement)).sort((a, b) => a.centerTimestampMs - b.centerTimestampMs);
      const e = list.find(e => e.centerTimestampMs + 200 >= now);
      if (e) swing(hand, e, list, now, c);
    }
  };
  const postrender = () => {
    if (oneHanded) {
      if (!attempt || observation.errors.length) return;
      const native = g.graph.gameplay.getSnapshot(), judgement = native.judgements.find(j => !j.shadow && j.eventId === attempt.eventId);
      if (!judgement) return;
      attempt.result = judgement.result; attempt.judgement = { ...judgement };
      attempt.scoreAfter = score(native); attempt.scoreDelta = attempt.scoreAfter - attempt.scoreBefore;
      const swept = attempt.poses.length >= 2 && attempt.poses.every(p => [p.songMs, p.x, p.y, p.z].every(Number.isFinite))
        && attempt.poses.some(p => Math.hypot(p.x - attempt.poses[0].x, p.y - attempt.poses[0].y, p.z - attempt.poses[0].z) > .05);
      if (!attempt.rendered || !swept || judgement.result !== attempt.expected || (expected === 'miss'
        ? attempt.scoreDelta !== 0 || !attempt.poses.some(p => p.songMs >= attempt.centerTimestampMs)
        : !(attempt.scoreDelta > 0))) {
        observation.errors.push(`Native ${oneHanded} ${attempt.physicalHand} wrist ${expected} proof failed`); return;
      }
      window.__featureProofMedia.still(`one-hand-${oneHanded}-${attempt.physicalHand}-${judgement.result}`);
      if (expected === 'miss') expected = 'hit';
      else { observation.hit = { eventId: attempt.eventId, result: judgement.result, score: attempt.scoreAfter, scoreDelta: attempt.scoreDelta };
        finishedAt = g.graph.audio.getClockSnapshot().positionSeconds * 1000; }
      attempt = null;
      return;
    }
    if (observation.hit || observation.captureError) return;
    const s = g.graph.gameplay.getSnapshot(), hit = s.judgements.find(j => !j.shadow && j.result === 'hit');
    const hud = [...x.round5.kit.items].find(p => p.key === 'hud-feedback' && p.alive && !p.removing && !p.hidden && p.show > 0);
    if (!hit || !['Great', 'Good', 'Almost'].includes(hud?.feedbackLabel)) return;
    const renderer = g.graph.renderer;
    try {
      const { canvasPng, leftEyePng, ...frame } = window.__captureVrSmokeFrame(true);
      observation.hit = { eventId: hit.eventId, result: hit.result, score: s.scorePartitions.reduce((n, p) => n + Number(p.score ?? 0), 0),
        label: hud.feedbackLabel, nativeWordsVisible: renderer.describe().feedbackTextVisible,
        nativeWordRootsVisible: renderer.feedbackPool.filter(row => row.root.enabled).length,
        canvasPng, leftEyePng, frame, feedbackCanvasPng: hud.canvas.toDataURL('image/png') };
    } catch (error) { observation.captureError = String(error); }
  };
  const timer = setInterval(tick, 4);
  app.on('postrender', postrender);
  observation.dispose = () => {
    clearInterval(timer); app.off('postrender', postrender);
    if (initial) for (const hand of ['left', 'right']) {
      const controller = window.__xrDevice.controllers[hand];
      controller.position.set(...initial[hand].position); controller.quaternion.set(...initial[hand].quaternion);
    }
  };
  window.__vrSmokeSwings = observation;
}

// --daily-profile: actual loading-window CPU and long tasks, not worker counts.
// Names/URLs, headers, request bodies and PerformanceEntry attribution are never
// copied from network/trace events into these privacy-bounded profiler artifacts.
function installDailyLoadingObserver() {
  const start = performance.now(), longTasks = [], gaps = [];
  let frames = 0, previous = start, raf, stopped = false, discarded = 0;
  const accept = entries => {
    for (const e of entries) if (e.startTime >= start) {
      if (longTasks.length < 5000) longTasks.push({ startMs: e.startTime - start, durationMs: e.duration }); else discarded++;
    }
  };
  const supported = PerformanceObserver.supportedEntryTypes.includes('longtask');
  const observer = supported ? new PerformanceObserver(list => accept(list.getEntries())) : null;
  observer?.observe({ type: 'longtask', buffered: true });
  const frame = now => {
    if (stopped) return;
    frames++;
    if (now - previous >= 50 && gaps.length < 5000) gaps.push({ startMs: previous - start, durationMs: now - previous });
    previous = now; raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  const app = window.__integration?.menu?.app, appGaps = [];
  let appFrames = 0, previousUpdate = start;
  const update = () => {
    const now = performance.now(); appFrames++;
    if (now - previousUpdate >= 50 && appGaps.length < 5000) appGaps.push({ startMs: previousUpdate - start, durationMs: now - previousUpdate });
    previousUpdate = now;
  };
  app?.on('update', update);
  // XRManager.update is distinct from window RAF and the app update event.
  // Capture only timing scalars, never retain XRFrame/pose/session objects.
  const xr = app?.xr, xrTimes = [], xrGaps = [];
  let xrFrames = 0, previousXr = null, discardedXrTimes = 0;
  const xrUpdate = () => {
    const now = performance.now(); xrFrames++;
    if (xrTimes.length < 20000) xrTimes.push(now - start); else discardedXrTimes++;
    if (previousXr !== null && now - previousXr >= 50 && xrGaps.length < 5000) xrGaps.push({ startMs: previousXr - start, durationMs: now - previousXr });
    previousXr = now;
  };
  xr?.on('update', xrUpdate);
  window.__dailyLoadingProfile = { stop() {
    stopped = true; cancelAnimationFrame(raf); app?.off('update', update); xr?.off('update', xrUpdate);
    if (observer) { accept(observer.takeRecords()); observer.disconnect(); }
    return { durationMs: performance.now() - start, longTaskSupported: supported, longTasks, discarded,
      windowRafFrames: frames, windowRafGaps: gaps, maxWindowRafGapMs: Math.max(0, ...gaps.map(e => e.durationMs)),
      xrUpdateFrames: xrFrames, xrUpdateTimesMs: xrTimes, xrUpdateGaps: xrGaps, discardedXrTimes,
      maxXrUpdateGapMs: Math.max(0, ...xrGaps.map(e => e.durationMs)),
      appUpdateFrames: appFrames, appUpdateGaps: appGaps, maxAppUpdateGapMs: Math.max(0, ...appGaps.map(e => e.durationMs)),
      maxLongTaskMs: Math.max(0, ...longTasks.map(e => e.durationMs)),
      totalLongTaskMs: longTasks.reduce((n, e) => n + e.durationMs, 0) };
  } };
}
async function startDailyLoadingProfile(J, prefix) {
  if (!dailyProfile) return async () => null;
  await J.ev(installDailyLoadingObserver);
  const cdp = await J.context.newCDPSession(J.page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start');
  let stopped = false;
  return async () => {
    if (stopped) return null; stopped = true;
    try {
      const { profile } = await cdp.send('Profiler.stop');
      const nodes = profile.nodes.map(n => ({ id: n.id, hitCount: n.hitCount, children: n.children,
        callFrame: { ...n.callFrame, url: n.callFrame.url.match(/[^/?#]+\.(?:m?js|html)(?=[?#]|$)/u)?.[0] ?? '' } }));
      const sanitized = { startTime: profile.startTime, endTime: profile.endTime, nodes, samples: profile.samples, timeDeltas: profile.timeDeltas };
      writeFileSync(path.join(outDir, `${prefix}-loading.cpuprofile`), JSON.stringify(sanitized));
      const byId = new Map(nodes.map(n => [n.id, n])), costs = new Map();
      for (let i = 0; i < (profile.samples?.length ?? 0); i++) {
        const id = profile.samples[i]; costs.set(id, (costs.get(id) ?? 0) + (profile.timeDeltas?.[i] ?? 0));
      }
      const observer = await J.ev(() => window.__dailyLoadingProfile.stop());
      const summary = { ...observer, sampleCount: profile.samples?.length ?? 0,
        topCpu: [...costs].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([id, us]) => ({ ...byId.get(id)?.callFrame, sampledMs: us / 1000 })),
        simulatedQuest: true, physicalHeadset: false, performanceVerdict: 'measurement only; no Quest GPU or budget claim' };
      writeFileSync(path.join(outDir, `${prefix}-loading.json`), JSON.stringify(summary, null, 2));
      return summary;
    } finally {
      await cdp.detach();
    }
  };
}

// Round5 observes the production kit; unlike pressKit (legacy overlays), IDs are
// resolved by stable semantic key and filtered for the current live part generation.
async function round5FirstVertical(J) {
  const workoutOnly = J.j === 'workout-entitlements';
  const cameraOnly = J.j === 'round5-camera', settingsOnly = J.j === 'round5-settings-version', iconOnly = J.j === 'round5-settings-icon', accountOnly = J.j === 'round5-account-capture', startupOnly = J.j === 'round5-startup';
  const { page, ev, sleep } = J, vrMode = !cameraOnly && round5Mode === 'vr';
  const prefix = workoutOnly ? `workout-entitlements-${workoutAccount.kind}-${round5Mode}` : cameraOnly ? 'round5-camera' : settingsOnly ? `round5-settings-version-${round5Mode}` : iconOnly ? `round5-settings-icon-${round5Mode}` : accountOnly ? `round5-account-${accountCapture.tier}-${round5Mode}` : `${startupOnly ? 'round5-startup' : 'round5'}-${round5Mode}-${round5PlayMode}-${round5Input}`;
  let cameraLaunch = null, bootSaved = false;
  const saveBoot = async () => {
    const observation = await ev(() => {
      const o = window.__round5Boot; if (!o) return null;
      o.stop(); const { stop, ...data } = o; return data;
    });
    const verdict = assessRound5Boot(observation);
    const images = (observation?.images ?? []).map((image, index) => {
      const file = `${prefix}-boot-${index + 1}-${image.reason}.png`;
      if (image.png.startsWith('data:image/png;base64,')) writeFileSync(path.join(outDir, file), Buffer.from(image.png.split(',')[1], 'base64'));
      return { frame: image.frame, ms: image.ms, reason: image.reason, file };
    });
    writeFileSync(path.join(outDir, `${prefix}-boot.json`), JSON.stringify({ ...observation, images, verdict }, null, 2));
    bootSaved = true;
    return verdict;
  };
  const inputs = [], inputAttempts = [], probes = [], popupChecks = [];
  let world = null, installNativeObservation = null, returningEvidence = null;
  const route = (id, timeout = 20000) => until(page, (wanted) => window.__integration?.round5.route === wanted && !window.__integration.menu.moving, id, timeout);
  const premiumMessage = 'Part of AeroBeat Premium';
  const premiumVisible = () => ev(menuToastMatches, premiumMessage);
  const expectPremium = async () => must(`${J.j} Premium replaces the top bar`, await until(page, menuToastMatches, premiumMessage, 2500));
  const probe = async (label) => {
    const state = await ev(() => {
      const x = window.__integration, g = x.game, session = g.graph?.gameplay.getSnapshot().session;
      return { ms: performance.now(), nativeFrame: window.__round5RayObservation?.events.at(-1)?.frame ?? null,
        route: x.round5.route, mode: x.state.mode, guest: !x.auth.athlete,
        xr: Boolean(x.menu.xr.active), session: session?.state ?? null, purpose: session?.purpose ?? null,
        difficulty: x.round5.difficulty, obstaclesEnabled: g.desiredGameSetup?.obstaclesEnabled,
        camera: { session: Boolean(x.camera?.session), readyState: x.camera?.video?.readyState ?? null,
          poses: x.camera?.session?.cv.getStatus().poseFrameCount ?? 0, busy: Boolean(x.camera?.busy),
          status: x.camera?.status ?? null, controllerButtons: document.querySelectorAll('.aerobeat-camera-button').length },
        xrSessions: window.__xrRec ? { requests: window.__xrRec.calls.length, ends: window.__xrRec.ends } : null,
        parts: [...(x.round5.kit?.items ?? [])].filter((p) => p.alive && !p.removing && !p.hidden)
          .map((p) => ({ key: p.key, id: p.id, disabled: Boolean(p.disabled), locked: Boolean(p.locked), toastMuted: Boolean(p.toastMuted), x: p.x, y: p.y, w: p.w, h: p.h ?? p.w })) };
    });
    if (label === 'final-or-failure') {
      const actual = await gameState(J, true);
      Object.assign(state, { startup: actual.startup, error: actual.error, note: actual.note });
    }
    probes.push({ label, ...state }); return state;
  };
  // Derive actual CSS viewport coordinates from the current native part's root.
  // Enabled targets additionally have to contain that point in hands' hit rectangle.
  let betweenWaitCount = 0;
  const target = async (key, allowDisabled = false) => {
    const waitId = !vrMode && key === 'between-pause' ? ++betweenWaitCount : null;
    const ready = await until(page, ([key, allowDisabled, waitId]) => {
      const x = window.__integration, p = [...(x?.round5.kit?.items ?? [])].find((p) => p.key === key && p.alive && !p.removing && !p.hidden);
      // Diagnostic only: first/changed samples plus the last existing poll, for
      // the flat Pause/Resume waits. No extra polling or native-history changes.
      if (waitId !== null && waitId <= 2) {
        const waits = window.__round5BetweenReadiness ??= [];
        let wait = waits.find((w) => w.id === waitId);
        if (!wait) { wait = { id: waitId, samples: [], last: null, truncated: false }; waits.push(wait); }
        const parts = [...(x?.round5.kit?.items ?? [])];
        const part = p ?? parts.find((q) => q.key === key && q.alive && !q.removing) ?? parts.find((q) => q.key === key);
        const g = x?.game?.graph?.gameplay?.getSnapshot?.();
        const state = { route: x?.round5?.route ?? null, session: g?.session?.state ?? null,
          countdown: { state: g?.countdown?.state ?? null, value: g?.countdown?.value ?? null },
          moving: x?.menu?.moving ?? null, part: { id: part?.id ?? null, alive: part?.alive ?? null,
            removing: part?.removing ?? null, hidden: part?.hidden ?? null, disabled: part?.disabled ?? null,
            show: part?.show ?? null, want: part?.want ?? null, live: part?.target?.live ?? null } };
        const signature = JSON.stringify(state), sample = { ms: performance.now(), ...state };
        if (signature !== wait.signature) {
          if (wait.samples.length < 32) wait.samples.push(sample); else wait.truncated = true;
          wait.signature = signature;
        }
        wait.last = sample;
      }
      // Visual reveal can finish before runtime's transition guard releases input.
      // The observed Allow miss had show=1 but live=false/menu.moving=true.
      if (!(p && p.show >= 0.99 && p.want === 1 && !x.menu.moving
        && (typeof p.onSelect !== 'function' || p.target?.live === true)
        && (allowDisabled || !p.disabled))) return false;
      if (allowDisabled || x.menu.xr.active || typeof p.onSelect !== 'function') return true;
      // Hands publishes before kit reveal/enable: visual readiness alone can precede its cached hit.
      const point = x.menu.context.camera.camera.worldToScreen(p.root.getPosition());
      const hit = x.menu.hands.targetsOnScreen()[p.id];
      return Boolean(hit && point.x >= hit.left && point.x <= hit.right && point.y >= hit.top && point.y <= hit.bottom);
    }, [key, allowDisabled, waitId]);
    must(`${J.j} native part ${key} is ready`, ready);
    return ev(([key, allowDisabled]) => {
      const x = window.__integration, m = x.menu, p = [...x.round5.kit.items].find((p) => p.key === key && p.alive && !p.removing && !p.hidden);
      const canvas = m.app.graphicsDevice.canvas, bounds = canvas.getBoundingClientRect();
      const point = m.context.camera.camera.worldToScreen(p.root.getPosition());
      const hit = m.hands.targetsOnScreen()[p.id];
      // Baseline this attempt in the existing readiness read, before mouse movement.
      const attemptStartedAt = performance.now();
      if (window.__round5RayObservation) {
        window.__round5RayObservation.attempt = { id: p.id, startedAt: attemptStartedAt, consumed: false };
        window.__round5RayObservation.record('last-read');
      }
      window.__round5DiagnosticKey = key;
      return { key, id: p.id, attemptStartedAt, disabled: Boolean(p.disabled), locked: Boolean(p.locked),
        x: bounds.left + point.x * bounds.width / canvas.width, y: bounds.top + point.y * bounds.height / canvas.height,
        inNativeHit: Boolean(allowDisabled || m.xr.active || (hit && point.x >= hit.left && point.x <= hit.right && point.y >= hit.top && point.y <= hit.bottom)),
        nativeHitRect: hit ? { left: hit.left, top: hit.top, right: hit.right, bottom: hit.bottom } : null,
        rawProjectedPoint: { x: point.x, y: point.y, z: point.z },
        width: innerWidth, height: innerHeight };
    }, [key, allowDisabled]);
  };
  const trigger = (value) => ev((v) => {
    window.__xrDevice.controllers.right.updateButtonValue('trigger', v);
    window.__round5RayObservation?.record(v ? 'trigger-press' : 'trigger-release');
  }, value);
  const grips = (left, right) => ev(([left, right]) => {
    const d = window.__xrDevice;
    d.controllers.left.position.set(...left); d.controllers.right.position.set(...right);
    d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1);
  }, [left, right]);
  const checkSecondaryButtons = async (expected) => {
    for (const [hand, key] of [['right', 'b-button'], ['left', 'y-button']]) {
      const press = value => ev(([hand, key, value]) => window.__xrDevice.controllers[hand].updateButtonValue(key, value), [hand, key, value]);
      const unchanged = pressed => ev(({ hand, pressed, expected }) => {
        const x = window.__integration, graph = x.game.graph, session = graph.gameplay.getSnapshot().session;
        return graph.renderer.getXrButtons()[hand]?.secondary === pressed && x.menu.xr.active && x.state.run?.xr && !x.state.run.exiting
          && session?.purpose === 'play' && session.state === expected && x.round5.route === (expected === 'playing' ? 'playing' : 'paused');
      }, { hand, pressed, expected });
      must(`${J.j} ${key} starts released during ${expected}`, await unchanged(false));
      try {
        await press(1); await sleep(250);
        must(`${J.j} tracked ${key} cannot pause or quit ${expected}`, await unchanged(true));
      } finally { await press(0); }
      await sleep(300);
      must(`${J.j} ${key} release preserves ${expected}`, await unchanged(false));
      inputs.push({ type: 'iwer-button', hand, key, expected });
    }
  };
  const select = async (key, allowDisabled = false, beforeInput = null, widthExit = false, widthThemeSwap = null, briefHeldMove = false, exitOnRelease = false) => {
    if (widthThemeSwap && (!widthWorldSmoke || key !== 'theme-switch' || allowDisabled || widthExit)) throw new Error('Native theme-swap postcondition is width-smoke-only');
    if (widthExit && (!widthWorldSmoke || key !== 'v2-utility-mode' || allowDisabled)) throw new Error('Native XR-exit postcondition is width-smoke-only');
    const p = await target(key, allowDisabled);
    const inVr = await ev(() => Boolean(window.__integration.menu.xr.active));
    const themeBefore = widthThemeSwap ? await ev(() => ({ world: window.__integration.registry.current().id,
      active: window.__integration.menu.xr.active, requests: window.__xrRec.calls.length, ends: window.__xrRec.ends })) : null;
    if (widthThemeSwap && (inVr || themeBefore.active || themeBefore.world === widthThemeSwap)) throw new Error('Native width theme switch requires different world outside XR');
    if (key === 'enter-vr' && dailyProfile && !inVr) await ev(installDailyMenuShaderObserver)
      .catch(() => console.log('daily menu shader metadata: UNKNOWN observer install; functional flow unchanged'));
    if (inVr) {
      // Same controller origin/quaternion and hold/release protocol as vr().
      await trigger(0);
      // Actually leave a resting ray before re-entering a new part; never clear the guard.
      await ev(() => window.__xrDevice.controllers.right.quaternion.set(0, 1, 0, 0));
      must(`${J.j} native ray release clears before ${key}`, await until(page, () => {
        const observation = window.__round5RayObservation, s = observation?.state;
        const clear = s?.ray?.pressed === false && !s.arming && !s.consumed && s.hover.every((id) => id === null);
        if (clear) observation.record('ray-clear');
        return clear;
      }, undefined, 6000));
      const aimController = ({ id, fromTip }) => {
        const x = window.__integration, d = window.__xrDevice, c = d.controllers.right;
        const part = [...x.round5.kit.items].find((p) => p.id === id);
        const R = x.menu.context.camera.parent.getPosition(), h = d.position;
        c.position.set(h.x + 0.18, h.y - 0.35, h.z - 0.25);
        const t = part.root.getPosition(), o = fromTip ? x.game.graph.renderer.getXrEquipmentRayOrigin('right')
          : { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z };
        if (!o) return;
        const dx = t.x - o.x, dy = t.y - o.y, dz = t.z - o.z, L = Math.hypot(dx, dy, dz);
        let q = [dy / L, -dx / L, 0, 1 - dz / L]; const norm = Math.hypot(...q); q = q.map((v) => v / norm);
        c.quaternion.set(...q);
      };
      await ev(aimController, { id: p.id, fromTip: false });
      // Turning the controller moves the saber tip too. Re-aim from the rendered pose,
      // never by changing the hit target, hover state or native trigger sequence.
      if (key === 'hud-pause' && !allowDisabled) {
        for (let i = 0; i < 8; i++) {
          await sleep(150);
          if (await ev(id => window.__integration.menu.hands.targets.some(t => t.name === id && t.hovered), p.id)) break;
          await ev(aimController, { id: p.id, fromTip: true });
        }
      }
      // Disabled probes intentionally have no eligible hover; keep their native timing.
      if (allowDisabled) await sleep(400);
      else must(`${J.j} ray hovers ${key}`, await until(page, (id) => {
        const hovered = window.__integration.menu.hands.targets.find((t) => t.name === id)?.hovered === true;
        if (hovered) window.__round5RayObservation?.record('ray-hover');
        return hovered;
      }, p.id, 6000));
      if (key === 'opt-difficulty' || key === 'preview-mod-noObstacles') must(`${J.j} ray hover alone cannot open Premium`, !await premiumVisible());
      beforeInput?.(p);
      if (nativeBriefMenu) {
        const result = await ev(async ({ id, key, heldMove }) => {
          const x = window.__integration, c = window.__xrDevice.controllers.right;
          const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
          const row = { key, id, heldMove, before: x.round5.route, pressMs: performance.now() };
          c.updateButtonValue('trigger', 1);
          try {
            await delay(60);
            row.beforeRelease = { ms: performance.now(), route: x.round5.route, flash: [...x.round5.kit.items].find(p => p.id === id)?.flash ?? null };
            if (heldMove) {
              await delay(2940);
              const part = [...x.round5.kit.items].find(p => p.key === 'v2-nav-settings' && !p.disabled && !p.removing);
              if (!part) throw new Error('No enabled real Settings navigation target while held');
              const R = x.menu.context.camera.parent.getPosition(), t = part.root.getPosition();
              const o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z };
              const dx = t.x-o.x, dy=t.y-o.y, dz=t.z-o.z, L=Math.hypot(dx,dy,dz);
              const q=[dy/L,-dx/L,0,1-dz/L], n=Math.hypot(...q);
              c.quaternion.set(...q.map(v=>v/n));
              row.movedWhileHeld = { ms: performance.now(), id: part.id, key: part.key };
              await delay(350);
              row.afterHeldMove = { ms: performance.now(), route: x.round5.route,
                nativeHovered: x.menu.hands.targets.find(t => t.name === part.id)?.hovered === true };
            }
          } finally { row.releaseMs = performance.now(); c.updateButtonValue('trigger', 0); }
          await delay(200);
          row.after = x.round5.route;
          row.events = window.__briefNativeEvents.filter(e => e.ms >= row.pressMs);
          window.__briefPressResults.push(row);
          return row;
        }, { id: p.id, key, heldMove: briefHeldMove });
        inputs.push({ type: 'official-IWER-native-selectstart-end', ...result });
        const start = result.events.find(e=>e.type==='selectstart' && e.handedness==='right' && e.ms<=result.beforeRelease.ms);
        const end = start && result.events.find(e=>e.type==='selectend' && e.handedness==='right' && e.sourceId===start.sourceId && e.ms>=result.releaseMs && e.ms>start.ms);
        must(`${J.j} ${key} native action BEFORE release, no dwell`, result.beforeRelease.route !== result.before && Boolean(start && end), JSON.stringify(result));
        must(`${J.j} ${key} actual brief duration or explicit held-move`, briefHeldMove || result.releaseMs-result.pressMs >= 40 && result.releaseMs-result.pressMs <= 80, JSON.stringify(result));
        if (briefHeldMove) must(`${J.j} held navigation cannot activate second target`, result.beforeRelease.route === 'library' && result.afterHeldMove.route === 'library' && result.afterHeldMove.nativeHovered === true && result.after === 'library', JSON.stringify(result));
        await sleep(300); return p;
      }
      const exitBefore = widthExit || exitOnRelease ? await ev(() => ({ active: window.__integration.menu.xr.active,
        requests: window.__xrRec.calls.length, ends: window.__xrRec.ends })) : null;
      let consumedBeforeRelease = false;
      await trigger(1);
      try {
        if (allowDisabled) await sleep(900);
        else consumedBeforeRelease = await until(page, ({ id, attemptStartedAt, exitBefore }) => {
          // Retirement/flash can also come from the real countdown, not this gesture.
          const attempt = window.__round5RayObservation?.attempt;
          if (attempt?.id !== id || attempt.startedAt !== attemptStartedAt) return false;
          if (attempt.input === 'ray' && attempt.consumed === true) return true;
          if (!exitBefore?.active) return false;
          // Width-only native Exit destroys its target synchronously before the
          // hands observer can retain eligible consumption. Still require THIS
          // fresh hovered/pressed full hold AND the real native session end.
          const press = attempt.timeline.find(e => e.kind === 'trigger-press' && e.ms >= attemptStartedAt);
          const hover = attempt.timeline.find(e => e.kind === 'ray-hover' && e.ms >= attemptStartedAt);
          const x = window.__integration, rec = window.__xrRec;
          return Boolean(press && hover && hover.ms <= press.ms && performance.now() - press.ms >= 520
            && x.menu.xr.active === false && x.round5.route === 'home'
            && rec.calls.length === exitBefore.requests && rec.ends === exitBefore.ends + 1);
        }, widthExit ? { ...p, exitBefore } : p, widthExit ? 6000 : 550);
        if (consumedBeforeRelease || allowDisabled) await sleep(150);
      } finally { await trigger(0); }
      // Scroll-region taps select on release, after drag arbitration. Never re-press or infer a tap from navigation.
      if (!allowDisabled) must(`${J.j} completed trigger hold ${key}`, consumedBeforeRelease || (!widthExit && await until(page, ({ id, attemptStartedAt, exitBefore }) => {
        const attempt = window.__round5RayObservation?.attempt;
        if (attempt?.id === id && attempt.startedAt === attemptStartedAt && attempt.input === 'ray' && attempt.consumed === true) return true;
        // A website handoff runs on the native select (release) and then ends VR so the page
        // is visible (5x2lj). The ended session clears ray state before consumption is sampled;
        // require this fresh hovered press and exactly one real session end instead.
        if (!exitBefore?.active) return false;
        const press = attempt?.id === id && attempt.timeline.find(e => e.kind === 'trigger-press' && e.ms >= attemptStartedAt);
        const rec = window.__xrRec;
        return Boolean(press && window.__integration.menu.xr.active === false
          && rec.calls.length === exitBefore.requests && rec.ends === exitBefore.ends + 1);
      }, exitOnRelease ? { ...p, exitBefore } : p, 6000)));
      inputs.push({ type: 'iwer-ray-trigger', key, id: p.id, disabled: p.disabled });
    } else {
      must(`${J.j} ${key} projects inside the genuine viewport/native target`, p.inNativeHit && p.x > 0 && p.x < p.width && p.y > 0 && p.y < p.height, JSON.stringify(p));
      if (nativeBriefMenu) { await page.mouse.click(p.x, p.y); inputs.push({ type: 'native-mouse-click-setup-only', key, id: p.id }); await sleep(300); return p; }
      if (round5Input === 'touch') { beforeInput?.(p); await page.touchscreen.tap(p.x, p.y); }
      else {
        const mark = (phase) => inputAttempts.push({ key, id: p.id, phase, epochMs: Date.now() });
        mark('mouse-move-start');
        // Observe the whole gesture, including passive hover before the click.
        beforeInput?.(p);
        await page.mouse.move(p.x, p.y);
        mark('mouse-move-resolved');
        // Genuine camera wrists own hover while tracking; click remains a parallel native path (hands.js237–241).
        let tracking = false;
        if (!allowDisabled) {
          mark('tracking-read-start');
          tracking = await ev(() => {
            window.__round5RayObservation?.record('last-read');
            return window.__integration.menu.hands.tracking;
          });
          mark('tracking-read-resolved');
          if (!tracking) {
            // Stay over the live target beyond the former 520 ms dwell threshold.
            const passive = ({ id, attemptStartedAt }) => {
              const a = window.__round5RayObservation?.attempt;
              const hit = window.__integration.menu.hands.targets.find(t => t.name === id);
              return a?.id === id && a.startedAt === attemptStartedAt && !a.consumed && !a.nativeConsumption
                && hit?.hovered && !hit.disabled;
            };
            must(`${J.j} mouse hovers ${key}`, await until(page, passive, p, 6000));
            await sleep(650);
            must(`${J.j} passive mouse hover leaves ${key} unselected`, await ev(passive, p));
            mark('mouse-click-start');
            await page.mouse.click(p.x, p.y, { delay: 80 });
            must(`${J.j} fresh native mouse click selects ${key}`, await until(page, ({ id, attemptStartedAt, widthThemeSwap, themeBefore }) => {
              const observation = window.__round5RayObservation, attempt = observation?.attempt;
              if (!attempt?.clicked) return false;
              if (widthThemeSwap) {
                // Native theme application tears down kit synchronously. Reading its
                // diagnostic record then throws; retain ONLY this full native consume
                // and independently require the actual desired world, without XR entry.
                const consume = attempt?.timeline?.find(e => e.kind === 'consume' && e.input === 'mouse' && e.consumed === true && e.ms >= attemptStartedAt + 520);
                const x = window.__integration, rec = window.__xrRec;
                return Boolean(attempt?.id === id && attempt.startedAt === attemptStartedAt && attempt.input === 'mouse' && attempt.consumed === true
                  && consume && themeBefore.world !== widthThemeSwap && themeBefore.active === false
                  && x.registry.current().id === widthThemeSwap && x.menu.xr.active === false && !x.menu.moving
                  && rec.calls.length === themeBefore.requests && rec.ends === themeBefore.ends);
              }
              observation?.record('last-read');
              return attempt?.id === id && attempt.startedAt === attemptStartedAt && attempt.input === 'mouse' && attempt.consumed === true;
            }, widthThemeSwap ? { ...p, widthThemeSwap, themeBefore } : p, widthThemeSwap ? 60000 : 6000));
            mark('native-click-consumed');
          }
        }
        if (allowDisabled || tracking) await page.mouse.click(p.x, p.y, { delay: 80 });
        await rest(J);
      }
      inputs.push({ type: round5Input, key, id: p.id, x: p.x, y: p.y, disabled: p.disabled });
    }
    await sleep(350);
    return p;
  };
  const snapshot = async (label) => { await probe(label); await J.shot(`${prefix}-${label}`); };
  const sameWorld = async (label, hosted = false) => {
    // A flat theme change (for example, the Daily rolling to a themed world) rebuilds the
    // menu app by design; only XR retheme keeps it (app.js createThemeSwitcher retheme).
    // Re-baseline once per flat theme change, then require the same invariants on the new world.
    const rethemed = await page.evaluate(({ baseline }) => {
      const m = window.__integration.menu;
      // Only a real change to a different, valid theme id; a same-id rebuild still fails the identity check below.
      const from = baseline.theme?.id, to = m.theme?.id, valid = id => typeof id === 'string' && Boolean(window.__integration.registry?.get?.(id));
      return !m.xr?.active && from !== to && valid(from) && valid(to) ? { from, to } : null;
    }, { baseline: world });
    if (rethemed) {
      console.log(`OBS ${J.j} ${label}: flat theme change ${rethemed.from} -> ${rethemed.to}; world re-baselined`);
      // Keep the original game: a theme change must never replace the hosted <aero-game>.
      world = await page.evaluateHandle(({ baseline }) => { const m = window.__integration.menu; return { app: m.app, camera: m.context.camera, rig: m.rig, root: m.app.root, theme: m.theme, game: baseline.game }; }, { baseline: world });
      // The passive input observer subscribed to the old menu's hands; follow the rebuilt menu.
      await installNativeObservation?.();
    }
    // XR retheme (for example, Workout applying the playlist's world in a fresh session) swaps only
    // the theme in place; keep the app/camera/rig/root baseline and adopt the new theme.
    const xrRetheme = await page.evaluate(({ baseline }) => {
      const m = window.__integration.menu, from = baseline.theme?.id, to = m.theme?.id;
      const valid = id => typeof id === 'string' && Boolean(window.__integration.registry?.get?.(id));
      return m.xr?.active && from !== to && valid(from) && valid(to) && m.app === baseline.app ? { from, to } : null;
    }, { baseline: world });
    if (xrRetheme) {
      console.log(`OBS ${J.j} ${label}: XR theme change ${xrRetheme.from} -> ${xrRetheme.to}; theme re-baselined`);
      world = await page.evaluateHandle(({ baseline }) => ({ ...baseline, theme: window.__integration.menu.theme }), { baseline: world });
    }
    const state = await page.evaluate(({ baseline, hosted }) => {
      const x = window.__integration, m = x.menu;
      return { sameApp: m.app === baseline.app, sameCamera: m.context.camera === baseline.camera,
        sameRig: m.rig === baseline.rig, sameRoot: m.app.root === baseline.root,
        sameTheme: m.theme === baseline.theme, sameGame: x.game === baseline.game,
        hostedApp: !hosted || x.game.graph.renderer.app === baseline.app };
    }, { baseline: world, hosted });
    const ids = state.sameTheme ? null : await page.evaluate(({ baseline }) => ({ from: baseline.theme?.id, to: window.__integration.menu.theme?.id, xr: window.__integration.menu.xr.active }), { baseline: world });
    must(`${J.j} ${label}: one app/camera/root/rig/theme`, Object.values(state).every(Boolean), JSON.stringify(ids ? { ...state, ids } : state));
  };
  const checkSettingsThenCalibrate = async () => {
    await select('v2-nav-settings');
    must(`${J.j} native Settings opens`, await route('settings'));
    await target('v2-settings-theme');
    must(`${J.j} Settings omits Input and uses the common footer`, await ev(() => {
      const keys = [...window.__integration.round5.kit.items].filter(p => p.alive && !p.removing && !p.hidden).map(p => p.key);
      return keys.includes('v2-settings-theme') && !keys.includes('v2-settings-input') && keys.includes('v2-nav-home') && !keys.includes('v2-nav-friends');
    }));
    await select('v2-nav-home');
    must(`${J.j} Settings returns to the Home Friends card`, await route('home'));
    await select('v2-friends-empty');
    must(`${J.j} Home opens common Friends`, await route('friends'));
    await select('v2-nav-settings');
    must(`${J.j} Friends returns to Settings`, await route('settings'));
    await select('v2-nav-home');
    must(`${J.j} Settings returns Home`, await route('home'));
    await select('v2-utility-calibrate');
  };
  const runWidthWorldSmoke = async () => {
    const evidence = { note: 'Software IWER, not physical Quest. Brief native Boxing runs deliberately stopped; not natural-completion evidence. Mesh bounds/TRS are built geometry; notes/walls unchanged require the existing source GLB regression.', worlds: [] };
    try {
      for (const theme of ['frutiger-aqua', 'frutiger-aero', 'winter-holidays', 'new-years']) {
        must(`${J.j} width theme change only at inactive Home`, await route('home') && await ev(() => !window.__integration.state.run));
        // Production rejects cross-world theme changes in VR. Exit via the real
        // native control, switch flat, then enter only this world's native session.
        if (await ev(() => window.__integration.menu.xr.active)) {
          await select('v2-utility-mode', false, null, true);
          must(`${J.j} native width XR exit`, await until(page, () => !window.__integration.menu.xr.active));
        }
        await select('v2-nav-settings'); await select('v2-settings-theme');
        must(`${J.j} native width Themes`, await route('themes'));
        // Admin styles expand the three-row catalog; hidden rows are not inputs.
        await target('theme-down', true);
        for (let step = 0; ; step++) {
          const list = await ev(id => {
            const x = window.__integration, parts = [...x.round5.kit.items].filter(p => p.alive && !p.removing);
            const ready = p => p && !p.hidden && p.show >= .99 && p.want === 1 && p.target?.live === true && !x.menu.moving;
            const row = parts.find(p => p.key === `theme-row-${id}`), down = parts.find(p => p.key === 'theme-down');
            return { visible: Boolean(ready(row) && !row.disabled), count: parts.filter(p => p.key?.startsWith('theme-row-')).length,
              canDown: Boolean(ready(down) && !down.disabled) };
          }, theme);
          if (list.visible) break;
          must(`${J.j} native theme paging can reach ${theme}`, step < Math.min(list.count, 100) && list.canDown, JSON.stringify(list));
          await select('theme-down');
        }
        await select(`theme-row-${theme}`); // Preview selection does NOT apply a world.
        if (await ev(id => window.__integration.registry.current().id !== id, theme)) await select('theme-switch', false, null, false, theme);
        must(`${J.j} actual width world ${theme}`,  await until(page, id => window.__integration.registry.current().id === id
          && !window.__integration.menu.moving, theme, 60000));
        await installNativeObservation();
        await select('v2-nav-home');
        await checkSettingsThenCalibrate();
        must(`${J.j} native width calibration`, await route('setup-vr'));
        // Flat native entry uses a mouse click, so these real tracked controller
        // inputs stay in place through XR start and the FIRST calibration samples.
        await grips([-0.85, 1.4, -0.05], [0.85, 1.4, -0.05]);
        if (!await ev(() => window.__integration.menu.xr.active)) await select('enter-vr');
        must(`${J.j} actual width world XR entered`, await until(page, () => window.__integration.menu.xr.active));
        must(`${J.j} width fresh native measured XR`, await until(page, () => {
          const s = window.__integration.game.getBodyCalibrationSnapshot();
          return s.source === 'xr' && s.status === 'measured' && s.fresh && s.tracking;
        }, null, 30000));
        await ev(() => {
          const x = window.__integration;
          window.__widthPrePlay = { snapshot: x.game.getBodyCalibrationSnapshot(), app: x.menu.app,
            rig: x.menu.rig, xrSession: x.menu.app.xr.session, world: x.registry.current().id };
        }); // Passive native identity references, never a product calibration write.
        await select('enter-vr'); must(`${J.j} width calibrated Home`, await route('home'));
        await snapshot(`width-${theme}-home`);
        await select('daily'); await select('preview-mode-boxing'); await select('preview-workout-cta');
        must(`${J.j} width actual Boxing playing`, await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session.state === 'playing', null, 90000));
        await sleep(1500);
        const geometry = await ev(readWidthWorldGeometry); evidence.worlds.push(geometry);
        await snapshot(`width-${theme}-boxing-track`);
        must(`${J.j} actual width world and track enabled`, geometry.world === theme && geometry.trackEnabled && geometry.trackMeshes.length > 0);
        // Unknown metric boundaries remain honest rather than being manufactured.
        if (geometry.widthMetres !== null) must(`${J.j} live calibrated track width at least 2.52m`, geometry.widthMetres >= 2.52 - 0.001, JSON.stringify(geometry));
        await select('hud-pause'); await target('pause-exit'); await select('pause-exit');
        must(`${J.j} width brief run genuinely stopped`, await route('results') && await ev(() => window.__integration.state.lastResult?.end === 'stopped'));
        await select('results-home'); must(`${J.j} width stopped Home`, await route('home'));
      }
    } finally {
      writeFileSync(path.join(outDir, `${prefix}-width-worlds.json`), JSON.stringify(evidence, null, 2));
    }
  };
  const runReturningPrelude = async () => {
    const guest = workoutAccount.kind === 'guest';
    returningEvidence = { actor: workoutAccount.kind, profileSource: guest ? 'actual-local-guest' : 'actual-remote-account',
      channel: 'same-page IWER controller ray and native trigger hold (not hand pinch)', states: [] };
    const observe = () => ev(async guest => {
      const x = window.__integration, g = x.game;
      const response = guest ? null : await x.auth.api.request('/v1/me');
      let local = null;
      try { local = JSON.parse(localStorage.getItem('aerobeat.calibration.guest.v1') ?? 'null')?.profiles?.xr ?? null; } catch { /* absent/invalid is not a saved profile */ }
      const p = response?.body?.prefs?.bodyMetrics?.profiles?.xr, b = g.getBodyCalibrationSnapshot();
      return { identity: response?.body?.athleteId ?? null,
        remoteXr: p ? [p.version, p.units, p.armSpanM, p.shoulderHeightM, p.eyeToShoulderM, p.spanMeasurement] : null,
        localXr: local ? [local.version, local.units, local.armSpanM, local.shoulderHeightM, local.eyeToShoulderM, local.spanMeasurement] : null,
        public: { route: x.round5.route, tier: x.auth.athlete?.tier ?? null, signedIn: x.auth.signedIn,
          remoteStatus: guest ? 'not-applicable-guest' : response.status,
          savedXr: guest ? Boolean(local) : Boolean(p), kneeStrikesEnabled: g.desiredGameSetup.kneeStrikesEnabled,
          inputMode: localStorage.getItem('aerobeat.inputMode.v1'), storedKeys: localStorage.length,
          cachedCollections: g.libraryView?.collections?.length ?? null, cachedSongs: g.libraryView?.songs?.length ?? null,
          calibration: { source: b.source, status: b.status, fresh: b.fresh, tracking: b.tracking },
          xrActive: x.menu.xr.active, xrRequests: window.__xrRec.calls.length, xrEnds: window.__xrRec.ends, run: Boolean(x.state.run) } };
    }, guest);
    await select('daily'); must(`${J.j} returning prelude native Daily Preview`, await route('preview'));
    const previewViews = featureProof?.scenarios.includes('preview-views');
    await select(`preview-mode-${previewViews ? 'flow' : round5PlayMode}`);
    let expectedKnees = null;
    if (!guest) {
      const oldKnees = (await ev(readPreviewFeatureIntent)).knees;
      if (typeof oldKnees !== 'boolean') throw new Error('Actual returning Preview knee intent unavailable');
      expectedKnees = previewViews ? false : !oldKnees;
      if (oldKnees !== expectedKnees) {
        for (let i = 0; i < 3; i++) await select('preview-modifiers-down');
        await select('preview-mod-knees');
      }
      must(`${J.j} returning prelude stages actual Preview knee choice`, (await ev(readPreviewFeatureIntent)).knees === expectedKnees);
    }
    // Guest keeps its genuine native SetupVR input preference and existing knee
    // choice; neither entitlement nor a paid preference is manufactured.
    await select('preview-workout-cta');
    must(`${J.j} returning prelude real prior workout plays`, await until(page, () =>
      window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'playing', null, 180000));
    if (!guest) must(`${J.j} returning prelude applies native knee preference only after Workout`, await ev(expected =>
      window.__integration.game.desiredGameSetup.kneeStrikesEnabled === expected, expectedKnees));
    await snapshot('returning-prelude-playing');
    await select('hud-pause'); must(`${J.j} returning prelude genuine Pause`, await route('paused'));
    await select('pause-exit'); must(`${J.j} returning prelude explicit Exit Results (NOT main completion)`, await route('results'));
    const saved = await observe(); returningEvidence.states.push({ label: 'prior-workout-saved', ...saved.public });
    must(`${J.j} returning actor actually has saved ${guest ? 'local' : 'remote'} XR profile and prior workout`, (guest
      ? !saved.public.signedIn && saved.public.tier === null && Boolean(saved.localXr)
      : saved.public.signedIn && saved.public.remoteStatus === 200 && saved.public.tier === 'admin' && Boolean(saved.identity && saved.remoteXr))
      && await ev(() => window.__integration.state.lastResult?.end === 'stopped'), JSON.stringify(saved.public));
    await snapshot('returning-prelude-exit-results');
    // Same real browser context/storage/cache. Only genuine document navigation;
    // the existing E2E token hook is reapplied because its token is memory-only.
    if (dailyProfile) returningEvidence.menuShaderEntryBeforeReload = await ev(() => window.__dailyMenuShaderEntry ?? null).catch(() => null);
    const response = await page.reload({ waitUntil: 'load', timeout: 90000 });
    must(`${J.j} returning reload initializes the actual existing context`, response?.ok() === true
      && await until(page, () => Boolean(window.__integration?.round5?.kit && window.__integration.game.graph), null, 90000));
    if (!guest) await ev(async token => { await window.__integration.authReady; await window.__integration.setApiToken(token); }, workoutAccount.token);
    else await ev(() => window.__integration.authReady); // Genuine guest: no token hook and no /me request.
    await installNativeObservation();
    await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
    if (await ev(() => window.__integration.round5.route === 'setup')) await select('setup-vr');
    must(`${J.j} returning reload requests XR through native Enter VR`, await route('setup-vr'));
    if (!await ev(() => window.__integration.menu.xr.active)) await select('enter-vr');
    must(`${J.j} returning saved native XR profile restores with real tracking`, await until(page, () => {
      const x = window.__integration, b = x.game.getBodyCalibrationSnapshot();
      return x.menu.xr.active && b.source === 'xr' && b.status === 'restored' && b.fresh && b.tracking;
    }, null, 30000));
    // The returning restore normally advances itself; an actual remaining Continue
    // is selected natively, never bypassed by a route/readiness write.
    if (await ev(() => window.__integration.round5.route === 'setup-vr')) await select('enter-vr');
    must(`${J.j} returning account reaches real Home`, await route('home'));
    const restored = await observe();
    returningEvidence.states.push({ label: 'same-actor-return-restored', ...restored.public });
    returningEvidence.sameRemoteActor = guest ? 'not-applicable-guest' : Boolean(restored.identity && restored.identity === saved.identity);
    returningEvidence.sameRemoteXrMetrics = guest ? 'not-applicable-guest' : JSON.stringify(restored.remoteXr) === JSON.stringify(saved.remoteXr);
    returningEvidence.sameLocalXrMetrics = guest ? Boolean(restored.localXr)
      && JSON.stringify(restored.localXr) === JSON.stringify(saved.localXr) : 'not-applicable-remote-profile';
    returningEvidence.sameNativePreference = restored.public.kneeStrikesEnabled === saved.public.kneeStrikesEnabled
      && restored.public.inputMode !== null && restored.public.inputMode === saved.public.inputMode;
    must(`${J.j} returning preserves actual ${guest ? 'local guest' : 'remote account'} profile and native saved preference`, (guest
      ? !restored.public.signedIn && restored.public.tier === null && returningEvidence.sameLocalXrMetrics === true
      : returningEvidence.sameRemoteActor === true && returningEvidence.sameRemoteXrMetrics === true
        && restored.public.remoteStatus === 200 && restored.public.tier === 'admin' && restored.public.signedIn)
      && returningEvidence.sameNativePreference && restored.public.xrActive && restored.public.xrRequests === 1
      && restored.public.xrEnds === 0, JSON.stringify(returningEvidence));
    await world?.dispose();
    world = await page.evaluateHandle(() => { const m = window.__integration.menu; return { app: m.app, camera: m.context.camera,
      root: m.app.root, rig: m.rig, theme: m.theme, game: window.__integration.game }; });
    await snapshot('returning-native-home');
  };
  // Explicit feature proof only. One existing context, genuine UI and tracked input.
  // Deliberate early Exit is labelled; this is NOT natural completion evidence.
  const runFeatureProof = async () => {
    const mediaDirectory = path.join(outDir, 'feature-proof'); mkdirSync(mediaDirectory, { recursive: true });
    const matrix = { url, build: await ev(() => window.__integration.build), date: todayDaily,
      actor: workoutAccount.kind, simulatedVR: true, physicalQuest: false,
      note: 'Actual installed pixels and native per-event results. No golden approval or natural-completion claim.',
      rows: ['knees', 'knee-lock', 'preview-views', 'mixed', 'lane90', 'lane360', 'obstacles-off', 'no-bombs', 'one-handed-left', 'one-handed-right', 'seated',
        'mirror', 'speed', 'mirror-speed', 'modifier-combo-1', 'modifier-combo-2', 'fixed-easy', 'fixed-normal', 'fixed-hard', 'fixed-expert', 'fixed-expert-plus',
        'auto-up', 'auto-down', 'use-theme-on', 'use-theme-off']
        .map(key => ({ key, status: 'pending', reason: featureProof.scenarios.includes(key) ? 'not yet run' : 'not exercised in this run; pending', media: [] })) };
    J.dailyNetwork.build = matrix.build;
    await page.evaluate(installFeatureFailureSanitizer);
    const save = () => writeFileSync(path.join(mediaDirectory, 'matrix.json'), JSON.stringify(matrix, null, 2));
    save();
    const read = () => ev(() => {
      const x = window.__integration, g = x.game, c = g.graph.content.getSnapshot(), s = g.graph.gameplay.getSnapshot();
      return { route: x.round5.route, run: x.state.run ? { playlist: x.state.run.playlist.id, map: x.state.run.map.id,
        position: x.state.run.position, recipe: x.state.run.recipe, recipeFrozen: Object.isFrozen(x.state.run.recipe),
        axesFrozen: Object.isFrozen(x.state.run.recipe?.musicalVariants), preparation: x.state.run.preparation?.status,
        preparationError: window.__featureFailureSanitizer(x.state.run.preparation?.error ?? x.state.run.preparation?.operation?.signal?.reason) } : null,
        knees: g.desiredGameSetup.kneeStrikesEnabled, modifiers: g.getWorkoutModifiersSnapshot(), obstacles: g.desiredGameSetup.obstaclesEnabled,
        session: s.session, packageId: c.packageId,
        selectedVariant: g.activeGameplayConfiguration?.selectedVariant ?? c.selectedVariant,
        clock: g.graph.audio.getClockSnapshot(), error: window.__featureFailureSanitizer(g.lastError).message,
        transition: g.preparedAuthoredTransitions ? { initial: g.preparedAuthoredTransitions.initial?.selectedVariant,
          flow: g.preparedAuthoredTransitions.flow?.selectedVariant, boxing: g.preparedAuthoredTransitions.boxing?.selectedVariant,
          timeline: g.preparedAuthoredTransitions.timeline } : null };
    });
    const returnHome = async () => {
      if (await route('between', 200)) {
        // A failed preparation is idle gameplay, not a pauseable Play session.
        await select('between-exit');
        if (!await until(page, () => ['home', 'results'].includes(window.__integration.round5.route), null, 15000)) throw new Error('Native feature Between Exit did not reach Home/Results');
      } else if (await ev(() => Boolean(window.__integration.state.run))) {
        await select('hud-pause'); await target('pause-exit'); await select('pause-exit');
        if (!await route('results')) throw new Error('Native feature Exit did not reach Results');
      }
      if (await route('results', 200)) await select('results-home');
      else if (await route('preview', 200)) await select('preview-back');
      if (!await route('home')) throw new Error('Cannot continue feature scenarios without native Home');
    };
    await ev(() => window.__integration.contentReady);
    await Promise.allSettled([...J.dailyPending]);
    const served = J.dailyNetwork.daily.at(-1);
    const daily = await ev(() => { const x = window.__integration, p = x.content.playlistOfTheDay; return { id: p.id, source: x.content.sources?.playlistOfTheDay, maps: p.maps.map(m => [m.provider, m.mapId.toLowerCase()]) }; });
    if (served?.status !== 200 || served.id !== `daily-${todayDaily}` || daily.id !== served.id || daily.source !== 'api-daily'
      || JSON.stringify(daily.maps) !== JSON.stringify(served.songs.map(m => [m.provider, m.mapId.toLowerCase()]))) throw new Error('Feature proof needs actual requested API daily, not fallback/review chart');
    matrix.daily = { ...daily, served }; save();
    // These cases reuse the same paid fixture/context and real daily, but use an
    // ordinary fixed Flow chart so adaptive changes cannot disguise a transform.
    const modifierCases = ['mirror', 'speed', 'mirror-speed', 'one-handed-left', 'one-handed-right', 'seated'];
    const modifierControl = async (key, activate = true) => {
      const paging = key => {
        const x = window.__integration, parts = [...x.round5.kit.items];
        // Match target() readiness: intersecting/clipped artwork is NOT a native hit target.
        const ready = p => Boolean(p && p.alive && !p.removing && !p.hidden && p.show >= .99 && p.want === 1
          && !x.menu.moving && !p.disabled && (typeof p.onSelect !== 'function' || p.target?.live === true));
        const rows = parts.filter(p => p.alive && !p.removing && p.key.startsWith('preview-mod-'));
        const index = rows.findIndex(p => p.key === key), row = rows[index];
        const up = parts.find(p => p.key === 'preview-modifiers-up' && p.alive && !p.removing);
        const down = parts.find(p => p.key === 'preview-modifiers-down' && p.alive && !p.removing);
        const visible = rows.findIndex(p => !p.hidden);
        const state = { ready: ready(row), index, count: rows.length,
          up: row?.scrollViewports?.some(v => row.y - row.h / 2 < v.y - .01) ?? (visible >= 0 && index < visible),
          canUp: ready(up), canDown: ready(down), hidden: row?.hidden, disabled: row?.disabled };
        // Scroll motion temporarily disables BOTH arrows; use existing settle polling, not more holds.
        return state.ready || state.canUp || state.canDown || index < 0 || (!up && !down) ? state : null;
      };
      for (let n = 0; n < 18; n++) {
        if (!await until(page, paging, key)) throw new Error(`Native Preview modifier scrolling did not settle: ${key}`);
        const state = await ev(paging, key);
        if (state.ready) { if (activate) return select(key); return target(key); }
        if (state.index < 0 || state.count !== 9) throw new Error(`Actual nine-row Preview modifier control missing: ${key}`);
        if (!(state.up ? state.canUp : state.canDown)) throw new Error(`Native Preview modifier boundary before ${key}: ${JSON.stringify(state)}`);
        await select(`preview-modifiers-${state.up ? 'up' : 'down'}`);
      }
      throw new Error(`Native Preview modifier paging did not reach ${key}`);
    };
    const setPreviewFeatureControl = async (key, value) => {
      for (let n = 0; n < 4; n++) {
        const intent = await ev(readPreviewFeatureIntent), row = intent.rows.find(p => p.key === `preview-mod-${key}`);
        const current = key === 'speed' ? intent.modifiers.speed : key === 'onehanded' ? intent.modifiers.oneHanded : row?.on;
        if (!row || row.on === null || current === undefined || (key === 'speed' && current === null)) throw new Error(`Actual Preview ${key} intent unavailable: ${JSON.stringify(intent)}`);
        if (current === value) return intent;
        if (n < 3) await modifierControl(`preview-mod-${key}`);
      }
      throw new Error(`Actual Preview ${key} intent did not become ${value}`);
    };
    const configureFeatureIntent = async (mode, knees, mirror = false, speed = 1, oneHanded = null, seated = false) => {
      await select(`preview-mode-${mode}`);
      // Explicitly stage EVERY case from its current rendered intent. A failed
      // previous case can leave Preview ON while native applied settings stay OFF.
      // Mirror and one-hand are mutually exclusive; clear the old mirror choice
      // through its real control before asking for either physical hand.
      if (oneHanded) await setPreviewFeatureControl('mirror', false);
      for (const [key, value] of [['lane90', false], ['lane360', false], ['obstacles', true], ['nobombs', false],
        ['onehanded', oneHanded], ['seated', seated], ['knees', knees], ['mirror', mirror], ['speed', speed]]) await setPreviewFeatureControl(key, value);
      const intent = await ev(readPreviewFeatureIntent), m = intent.modifiers;
      if (intent.mode !== mode || intent.lane !== 'off' || intent.knees !== knees || m.oneHanded !== oneHanded || m.seated !== seated
        || m.noBombs !== false || m.noObstacles !== false || m.mirror !== mirror || m.speed !== speed) throw new Error(`Actual Preview choices refused: ${JSON.stringify(intent)}`);
      return intent;
    };
    const configureModifierRun = async (mirror, speed, oneHanded, seated) => {
      for (let n = 0; n < 6 && await ev(() => window.__integration.round5.difficulty !== 3); n++) await select('preview-difficulty');
      if (!await ev(() => window.__integration.round5.difficulty === 3)) throw new Error('Native fixed level 3 (Hard) unavailable');
      return configureFeatureIntent('flow', false, mirror, speed, oneHanded, seated);
    };
    const reopenModifierPreview = async (label) => {
      await returnHome(label); await select('daily');
      if (!await route('preview')) throw new Error('Native Daily Preview unavailable between modifier runs');
    };
    const modifierRun = async (row, label, mirror, speed, oneHanded = null, seated = false) => {
      const result = { label, mirror, speed, oneHanded, seated, configured: await configureModifierRun(mirror, speed, oneHanded, seated) };
      row.runs ??= []; row.runs.push(result); save();
      await ev(label => window.__featureProofMedia.still(label), `${label}-selected`);
      const held = await select('preview-workout-cta');
      result.activation = await ev(p => { const a = window.__round5RayObservation?.attempt; return { consumed: a?.id === p.id
        && a.startedAt === p.attemptStartedAt && a.input === 'ray' && a.consumed === true, nativeConsumption: a?.nativeConsumption ?? null }; }, held);
      await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
      const admitted = await until(page, () => Boolean(window.__integration.state.run) || window.__integration.round5.route !== 'preview', null, 5000);
      const settled = admitted && await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'playing'
          || window.__integration.state.run?.preparation?.status === 'error', null, 180000);
        const playing = settled && await ev(() => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'playing'
          && window.__integration.state.run?.preparation?.status !== 'error');
      result.audioStartSeconds = await ev(() => window.__integration.game.graph.audio.getClockSnapshot().positionSeconds);
      result.audioAdvanced = playing && await until(page, start => { const c = window.__integration.game.graph.audio.getClockSnapshot();
        return c.playing && c.positionSeconds > start + .25; }, result.audioStartSeconds, 15000);
      result.started = await read();
      const actual = await ev(() => {
        const g = window.__integration.game, c = g.graph.content.getSnapshot(), library = g.libraryView;
        const collection = library.collections.find(entry => entry.collectionId === library.selectedCollectionId);
        const chart = collection?.difficulties.find(entry => entry.difficultyId === 'Hard' && entry.packageId === c.packageId);
        return { fixed: g.athleteDifficulty, selectedPackageId: library.selectedPackageId,
          fixedChart: chart ? { collectionId: collection.collectionId, difficultyId: chart.difficultyId, packageId: chart.packageId } : null,
          siblings: c.siblingCharts, rate: g.graph.audio.getPlaybackRate(), snapshotMode: g.graph.gameplay.getSnapshot().selectedVariant?.mode };
      });
      result.native = actual;
      const recipe = result.started.run?.recipe?.musicalVariants, ids = result.started.selectedVariant?.modifierIds ?? [], m = result.started.modifiers;
      if (!result.started.run?.recipeFrozen || !result.started.run?.axesFrozen || result.started.knees !== false || result.started.obstacles === false
        || m?.oneHanded !== oneHanded || m.seated !== seated || m.noBombs || m.noObstacles || m.mirror !== mirror || m.speed !== speed) throw new Error(`Applied native modifiers differ from staged Preview intent: ${JSON.stringify(result.started)}`);
      if (!playing || !result.audioAdvanced || !result.activation.consumed || result.started.run?.playlist !== served.id || result.started.run?.position !== 0
        || result.started.session?.state !== 'playing' || result.started.clock?.playing !== true || result.started.clock.positionSeconds > 5
        || recipe?.profile !== 'selected-v1' || recipe.mode !== 'flow' || recipe.lane !== 'off' || recipe.knees !== false
        || actual.fixed?.mode !== 'fixed' || actual.fixed.level !== 'Hard' || actual.fixedChart?.difficultyId !== 'Hard'
        || actual.fixedChart.packageId !== result.started.packageId || actual.selectedPackageId !== result.started.packageId || actual.snapshotMode !== 'flow'
        || actual.rate !== speed || ids.includes('mirror') !== mirror || ids.includes('speed_fast') !== (speed === 1.25)
        || ids.includes('one_handed_left') !== (oneHanded === 'left') || ids.includes('one_handed_right') !== (oneHanded === 'right')
        || ids.includes('seated') !== seated || ids.includes('speed_slow') !== (speed === .75)
        || ids.includes('knee_drop_upper_body_v1')) throw new Error(`Actual fixed Flow modifier run refused/mismatched: ${JSON.stringify(result)}`);
      await page.evaluate(installModifierFeatureObservation);
      try {
        const start = await ev(() => performance.now());
        const observed = await until(page, start => {
          const o = window.__modifierFeatureObservation;
          return o.errors.length > 0 || (performance.now() - start >= 8000 && o.rendered.length >= 3);
        }, start, 45000);
        result.observation = await ev(() => window.__modifierFeatureObservation.stop());
        result.clockCheck = assessPlaybackFeature(result.observation, speed);
        result.presentation = await ev(() => window.__integration.game.graph.renderer.lastModel?.presentation ?? null);
        if (!observed || result.observation.errors.length || !result.clockCheck.pass || result.presentation !== 'flow') throw new Error(`Actual rendered notes/audio clock proof incomplete: ${JSON.stringify({ clock: result.clockCheck, presentation: result.presentation })}`);
        await ev(label => window.__featureProofMedia.still(label), `${label}-actual-flow`);
      } finally {
        result.observation ??= await ev(() => window.__modifierFeatureObservation?.stop() ?? null);
        result.after = await read(); save();
      }
      return result;
    };
    const activation = p => ev(p => { const a = window.__round5RayObservation?.attempt; return { id: a?.id, input: a?.input,
      sameAttempt: a?.id === p.id && a?.startedAt === p.attemptStartedAt, consumed: a?.consumed === true,
      nativeConsumption: a?.nativeConsumption ?? null, nativeRelease: a?.nativeRelease ?? null }; }, p);
    const runKneeLock = async row => {
      const observe = async label => {
        const state = await ev(readKneeLockFeature), png = state.row?.canvasPng;
        if (!png) throw new Error('Actual native knee row canvas unavailable');
        const name = `${label}-native-knee-row.png`; writeFileSync(path.join(mediaDirectory, name), Buffer.from(png.split(',')[1], 'base64'));
        row.media.push(name); delete state.row.canvasPng; state.row.canvas = name; return state;
      };
      await select('preview-mode-flow'); await modifierControl('preview-mod-knees', false);
      row.before = await observe('knee-lock-before');
      const i = row.before.identity, p = row.before.row, guest = workoutAccount.kind === 'guest';
      if (!['guest', 'free'].includes(workoutAccount.kind) || i.signedIn !== !guest || i.tier !== (guest ? null : 'free')
        || i.appliedTier !== i.tier || i.roles.length || i.devMode || i.ageRequired || row.before.knees !== false || row.before.run
        || p.index !== 7 || p.count !== 9 || !p.alive || p.hidden || p.disabled || !p.locked || !p.greyed || p.live !== true || p.blocked === true
        || !p.drawnText.includes('Knee strikes') || !p.drawnText.includes('Premium')) throw new Error('Native knee lock requires genuine guest/free identity and visible row7 locked OFF/Premium/crown canvas');
      const boundary = J.dailyNetwork.requests.length;
      await ev(label => window.__featureProofMedia.still(label), 'knee-lock-off-crown');
      const held = await select('preview-mod-knees', true); row.blockedAttempt = { channel: 'native IWER ray hold', ...await activation(held) };
      row.afterAttempt = await observe('knee-lock-after-attempt');
      row.premiumHint = await premiumVisible();
      await ev(label => window.__featureProofMedia.still(label), 'knee-lock-native-attempt');
      // A consumed hold may legitimately show Premium. Never require consumed=false.
      if (!row.blockedAttempt.sameAttempt || row.afterAttempt.knees !== false || row.afterAttempt.run || !row.afterAttempt.row.locked
        || JSON.stringify(row.afterAttempt.modifiers) !== JSON.stringify(row.before.modifiers)) throw new Error('Native locked knee attempt changed genuine settings or started a run');
      if (row.blockedAttempt.consumed) await expectPremium();
      row.lockRequests = J.dailyNetwork.requests.slice(boundary);
      if (row.lockRequests.some(r => r.musicalVariants || r.invalidSelector)) throw new Error('Locked knee attempt requested paid profile');
      const startBoundary = J.dailyNetwork.requests.length, play = await select('preview-workout-cta'); row.activation = await activation(play);
      await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
      const playing = await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'playing'
        || window.__integration.state.run?.preparation?.status === 'error', null, 150000);
      const start = await ev(() => window.__integration.game.graph.audio.getClockSnapshot().positionSeconds);
      row.audioAdvanced = playing && await until(page, start => { const c = window.__integration.game.graph.audio.getClockSnapshot(); return c.playing && c.positionSeconds > start + .25; }, start, 15000);
      row.started = await read();
      row.frozen = await ev(() => { const r = window.__integration.state.run; return { recipe: Object.isFrozen(r?.recipe), axes: Object.isFrozen(r?.recipe?.musicalVariants) }; });
      row.workoutRequests = J.dailyNetwork.requests.slice(startBoundary);
      const axes = row.started.run?.recipe?.musicalVariants;
      if (!row.activation.sameAttempt || !row.activation.consumed || !row.audioAdvanced || row.started.session?.state !== 'playing'
        || row.started.run?.playlist !== served.id || !row.started.packageId || row.started.selectedVariant?.mode !== 'flow'
        || row.started.knees !== false || !row.frozen.recipe || !row.frozen.axes || axes?.profile !== 'selected-v1' || axes.mode !== 'flow' || axes.lane !== 'off' || axes.knees !== false
        || row.workoutRequests.some(r => r.musicalVariants || r.invalidSelector)) throw new Error('Ordinary free Flow did not genuinely start with knees OFF, correct frozen recipe and advancing audio');
      await ev(label => window.__featureProofMedia.still(label), 'knee-lock-free-flow-playing');
      row.coverage = { fullDaily: false, crown: 'actual native locked-row canvas and XR video/stills; visual review pending', note: 'Genuine guest/free locked attempt, then normal Flow natural start/audio. No selected profile override.' };
    };
    const runPreviewViews = async row => {
      row.mediaPipeRequests = J.mediaPipeRequests;
      row.mediaPipeRequestScope = 'cold-context-through-native-XR-setup-returning-Workout-advancing-audio';
      row.returning = returningEvidence;
      if (workoutAccount.kind !== 'admin-on' || !returningEvidence?.sameRemoteActor || !returningEvidence?.sameRemoteXrMetrics) throw new Error('Preview views requires genuinely returning same admin/profile');
      await ev(() => { delete window.__previewViewsIdentity; });
      const observe = async label => {
        const state = await ev(readPreviewViewsFeature);
        for (const part of [state.cta, state.playlist, ...state.modes].filter(Boolean)) {
          if (!part.canvasPng) throw new Error(`Actual Preview canvas unavailable: ${part.key}`);
          const name = `${label}-${part.key}.png`; writeFileSync(path.join(mediaDirectory, name), Buffer.from(part.canvasPng.split(',')[1], 'base64'));
          row.media.push(name); part.canvas = name; delete part.canvasPng;
        }
        row.views ??= []; row.views.push({ label, ...state }); save();
        return state;
      };
      const ready = state => state.route === 'preview' && state.mode === 'menu' && !state.run && state.sameKit && state.sameCta && state.samePlaylist
        && state.identity.signedIn && state.identity.tier === 'admin' && state.identity.appliedTier === 'admin'
        && state.knees === false && state.cta?.alive && !state.cta.hidden && !state.cta.disabled && !state.cta.locked
        && state.cta.show >= .99 && state.cta.want === 1 && state.cta.live === true && state.cta.blocked !== true
        && state.cta.drawnText.includes('Workout') && !state.cta.drawnText.some(t => /loading/iu.test(t));
      const requestsAt = J.dailyNetwork.requests.length;
      row.before = await observe('preview-views-before');
      if (!ready(row.before)) throw new Error('Returning Preview not ready before view choices; no long CTA wait');
      for (const mode of ['flow', 'boxing', 'flow']) {
        const startedAt = Date.now(), held = await select(`preview-mode-${mode}`);
        const input = await activation(held), state = await observe(`preview-views-${row.views.length}-${mode}`);
        row.choices ??= []; row.choices.push({ mode, elapsedMs: Date.now() - startedAt, input });
        await ev(label => window.__featureProofMedia.still(label), `preview-views-${mode}`);
        if (!input.sameAttempt || !input.consumed || input.input !== 'ray' || !ready(state)
          || !state.playlist?.drawnText.some(t => t.startsWith(mode === 'flow' ? 'Flow ·' : 'Boxing ·'))) throw new Error(`Preview ${mode} view choice reloaded/locked Workout or failed its native hold; see views`);
      }
      row.preWorkoutRequests = J.dailyNetwork.requests.slice(requestsAt); // Prefetch is permitted, never a CTA gate.
      row.workoutRequestBoundary = J.dailyNetwork.requests.length;
      const held = await select('preview-workout-cta'); row.activation = await activation(held);
      await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
      const settled = await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'playing'
        || window.__integration.state.run?.preparation?.status === 'error', null, 150000);
      const start = await ev(() => window.__integration.game.graph.audio.getClockSnapshot().positionSeconds);
      row.audioAdvanced = settled && await until(page, start => { const a = window.__integration.game.graph.audio.getClockSnapshot(); return a.playing && a.positionSeconds > start + .25; }, start, 15000);
      row.started = await ev(readPreviewViewsFeature);
      // Gameplay no longer has Preview plates: do not claim post-start component identity.
      const r = row.started.run, axes = r?.recipe?.musicalVariants;
      row.workoutRequests = J.dailyNetwork.requests.slice(row.workoutRequestBoundary);
      if (!row.activation.sameAttempt || !row.activation.consumed || !row.audioAdvanced || row.started.session?.state !== 'playing'
        || !row.started.clock?.playing || !row.started.packageId || r?.playlist !== served.id || r.position !== 0
        || !r.recipeFrozen || !r.axesFrozen || axes?.profile !== 'selected-v1' || axes.mode !== 'flow' || axes.lane !== 'off' || axes.knees !== false
        || row.started.knees !== false || row.started.selectedVariant?.mode !== 'flow'
        || row.workoutRequests.some(r => r.musicalVariants || r.invalidSelector)) throw new Error('First returning view-choice Workout did not genuinely start ordinary Flow/audio with frozen correct recipe');
      await ev(label => window.__featureProofMedia.still(label), 'preview-views-first-flow-playing');
      if (J.mediaPipeRequests.count !== 0) throw new Error(`VR requested MediaPipe before/through first advancing audio: ${JSON.stringify(J.mediaPipeRequests)}`);
      row.coverage = { fullDaily: false, note: 'Flow→Boxing→Flow are view-only native holds on the same Preview. First subsequent Workout start/audio, not full completion. Actual source fix may fail on old private014.' };
    };
    let baseline = null;
    const runModifierFeature = async (scenario, row) => {
      if (!baseline) {
        baseline = await modifierRun(row, 'baseline-flow-fixed-hard', false, 1);
        matrix.baseline = baseline; save();
        await reopenModifierPreview('baseline-flow-fixed-hard');
      }
      row.baseline = 'matrix.baseline';
      const oneHanded = scenario === 'one-handed-left' ? 'left' : scenario === 'one-handed-right' ? 'right' : null;
      const seated = scenario === 'seated';
      const requests = oneHanded || seated ? [[false, 1]] : scenario === 'speed' ? [[false, .75], [false, 1.25]]
        : [[true, scenario === 'mirror-speed' ? 1.25 : 1]];
      row.clockChecks = [baseline.clockCheck];
      for (let n = 0; n < requests.length; n++) {
        const [mirror, speed] = requests[n];
        const result = await modifierRun(row, `${scenario}-${speed}x`, mirror, speed, oneHanded, seated);
        row.clockChecks.push(result.clockCheck);
        if (oneHanded || seated) {
          result.accessibilityCheck = assessAccessibilityFeature(baseline.observation, result.observation, { oneHanded, seated });
          if (!result.accessibilityCheck.pass) throw new Error(`Same-chart actual hand/side/seated proof incomplete: ${JSON.stringify(result.accessibilityCheck)}`);
          result.visualProofPassed = true; row.visualProofPassed = true; save();
          if (oneHanded) {
            row.nativeWristProofPassed = false;
            await page.evaluate(installVrSmokeSwings, { oneHanded });
            try {
              const completed = await until(page, () => window.__vrSmokeSwings.complete || window.__vrSmokeSwings.errors.length > 0, null, 45000);
              result.wristInput = await ev(() => { const { dispose, ...o } = window.__vrSmokeSwings; return o; });
              if (!completed || !result.wristInput.complete || result.wristInput.errors.length || result.wristInput.attempts.length !== 2
                || result.wristInput.attempts[0].result !== 'miss' || result.wristInput.attempts[1].result !== 'hit'
                || !(result.wristInput.hit?.scoreDelta > 0)) throw new Error(`Native ${oneHanded} wrong-wrist MISS then chosen-wrist HIT/score incomplete; visual proof retained`);
              row.nativeWristProofPassed = true;
            } finally {
              await ev(() => window.__vrSmokeSwings?.dispose()); result.after = await read(); save();
            }
          }
        } else if (mirror) {
          result.mirrorCheck = assessMirroredFeature(baseline.observation, result.observation);
          if (!result.mirrorCheck.pass) throw new Error(`Same-chart actual mirror/render proof incomplete: ${JSON.stringify(result.mirrorCheck)}`);
        } else if (result.observation.configuration.packageId !== baseline.observation.configuration.packageId
          || result.observation.configuration.baseChartId !== baseline.observation.configuration.baseChartId
          || JSON.stringify(result.observation.notes.map(({ eventId, ...e }) => e)) !== JSON.stringify(baseline.observation.notes.map(({ eventId, ...e }) => e))) throw new Error('Speed changed the actual fixed chart instead of only the audio progression');
        if (n < requests.length - 1) await reopenModifierPreview(`${scenario}-${speed}x`);
      }
      row.coverage = { fullDaily: false, note: oneHanded
        ? 'First-song fixed Hard video/audio, canonical hand/side and all-frame role/X/finite geometry; contact height requires at least three source-bound native hit/miss notes. Incoming sky/bounce may travel above contact height. Then tracked wrong-wrist native MISS/no score and chosen-wrist native HIT/positive score. No seeks/readiness injection or missing opposite-controller tracking claim.'
        : seated ? 'First-song fixed Hard video/audio, middle/inner canonical cells, all-frame role/X/finite geometry and at least three source-bound native hit/miss middle-row contact heights. Incoming sky/bounce may travel above contact height. No native avoidance hazards; no physical seated-person or upper-body musical-knee removal claim.'
        : 'Natural-start first-song fixed Hard observations, not full daily completion. Native audio rate and wall/clock progression; actual submitted Flow targets, no seeks.' };
    };
    for (const scenario of featureProof.scenarios) {
      const row = matrix.rows.find(r => r.key === scenario); let mediaStarted = false;
      try {
        await select('daily'); if (!await route('preview')) throw new Error('Native Daily Preview unavailable');
        mediaStarted = true; // Also attempt cleanup if initialization partially fails.
        await page.evaluate(installFeatureProofMedia, { fps: 15, maxDurationMs: featureProof.timeoutMs + 120000, maxStills: 32, videoBitsPerSecond: 1000000 });
        if (!await until(page, () => { try { window.__featureProofMedia.still('first-actual-frame'); return true; } catch { return false; } }, null, 10000)) throw new Error('No genuine XR frame available for feature video');
        await ev(label => window.__featureProofMedia.still(label), `${scenario}-preview`);
        if (scenario === 'preview-views') await runPreviewViews(row);
        else if (scenario === 'knee-lock') await runKneeLock(row);
        else if (modifierCases.includes(scenario)) await runModifierFeature(scenario, row);
        else {
        const wantsKnees = scenario === 'knees';
        row.previewIntent = await configureFeatureIntent(scenario === 'mixed' ? 'mixed' : round5PlayMode, wantsKnees);
        if (wantsKnees) await page.evaluate(installKneeFeatureInput);
        row.before = await read();
        await ev(label => window.__featureProofMedia.still(label), `${scenario}-selected`);
        const held = await select('preview-workout-cta');
        row.activation = await ev(p => { const a = window.__round5RayObservation?.attempt; return {
          channel: 'native IWER ray hold', consumed: a?.id === p.id && a.startedAt === p.attemptStartedAt && a.consumed === true,
          nativeConsumption: a?.nativeConsumption ?? null, nativeRelease: a?.nativeRelease ?? null }; }, held);
        const admitted = await until(page, () => Boolean(window.__integration.state.run)
          || window.__integration.round5.route !== 'preview', null, 5000);
        const settled = admitted && await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'playing'
          || window.__integration.state.run?.preparation?.status === 'error', null, 180000);
        const playing = settled && await ev(() => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'playing'
          && window.__integration.state.run?.preparation?.status !== 'error');
        if (playing) {
          const startSeconds = await ev(() => window.__integration.game.graph.audio.getClockSnapshot().positionSeconds);
          row.audioAdvanced = await until(page, start => { const c = window.__integration.game.graph.audio.getClockSnapshot(); return c.playing && c.positionSeconds > start + .25; }, startSeconds, 15000);
        }
        row.started = await read();
        if (!playing || !row.activation.consumed || !row.audioAdvanced || row.started.session?.state !== 'playing') {
          await ev(label => window.__featureProofMedia.still(label), `${scenario}-refused`);
          throw new Error(`Native ${scenario} Workout refused or failed: ${JSON.stringify(row.started)}`);
        }
        if (row.started.run?.playlist !== served.id || !row.started.packageId || row.started.clock.playing !== true) throw new Error('Actual daily package/audio not playing');
        const applied = row.started.modifiers;
        if (!row.started.run.recipeFrozen || !row.started.run.axesFrozen || row.started.knees !== wantsKnees || row.started.obstacles === false
          || applied?.oneHanded !== null || applied.seated || applied.noBombs || applied.noObstacles || applied.mirror || applied.speed !== 1) throw new Error(`Applied native settings differ from staged ${scenario} Preview intent: ${JSON.stringify(row.started)}`);
        if (scenario === 'knees') {
          const recipe = row.started.run?.recipe?.musicalVariants;
          if (recipe?.profile !== 'selected-v1' || recipe.mode !== round5PlayMode || recipe.knees !== true || recipe.lane !== 'off') throw new Error('Native knee proof requires actual requested mode/knees ON/lane Off selected-v1 daily recipe');
          const completed = await until(page, () => window.__kneeFeatureInput.complete || window.__kneeFeatureInput.errors.length > 0
            || (!window.__integration.state.run && window.__integration.round5.route === 'results'), null, featureProof.timeoutMs);
          row.input = await ev(() => window.__kneeFeatureInput.stop());
          row.after = await read();
          row.coverage = { fullDaily: !row.after.run && row.after.route === 'results',
            note: 'Counts cover visited songs and observed time range only. Planned events are separate from submitted-renderer spawn IDs. Successful hit/miss may exit early.' };
          const drawn = row.input.attempts.filter(a => a.result === a.intent).every(a => row.input.rows.find(r => r.key === a.song)?.spawned.includes(a.eventId));
          if (!completed || !row.input.complete || row.input.errors.length || !drawn) throw new Error('No genuine rendered knee hit AND latched-then-miss before timeout/natural end; see actual per-song counts and attempts');
        } else {
          // Mode labels alone can switch before a single Boxing target is drawn.
          // Require source-bound primitives, real Boxing dwell, then natural Flow return.
          const recipe = row.started.run?.recipe?.musicalVariants;
          if (recipe?.profile !== 'selected-v1' || recipe.mode !== 'mixed' || recipe.knees !== false || recipe.lane !== 'off' || row.started.knees !== false
            || !row.started.transition?.timeline) throw new Error('Mixed alone requires native knees OFF/lane Off selected-v1 and its actual authored transition plan');
          await ev(() => { window.__mixedFeatureModes = []; });
          row.observedModes = [];
          const mixed = await until(page, () => {
            const x = window.__integration, g = x.game, native = g.graph.gameplay.getSnapshot(), session = native.session;
            const presentation = g.graph.renderer.lastModel?.presentation, model = g.graph.renderer.lastModel;
            const mode = presentation === 'flow' ? 'flow' : presentation === 'boxing_collider' ? 'boxing' : null;
            const content = g.graph.content.getSnapshot(), clock = g.graph.audio.getClockSnapshot();
            const key = `${g.sessionGeneration}|${content.packageId}|${x.state.run?.map?.id}`;
            const prepared = g.authoredTransitionsForContent?.(), now = session?.timelinePositionMs;
            const segment = prepared?.segments?.find(s => now >= s.startMs && now < s.endMs), stream = segment?.content;
            const rows = window.__mixedFeatureModes ??= [];
            if (!mode || session?.state !== 'playing' || !clock.playing || !Number.isFinite(now) || !Number.isFinite(clock.positionSeconds)
              || !Number.isFinite(model?.nowMs) || Math.abs(model.nowMs - now) > 1000
              || Math.abs(clock.positionSeconds * 1000 - now) > 1000 || prepared?.packageId !== content.packageId
              || native.authoredModePlan?.currentMode !== mode || native.selectedVariant?.mode !== mode
              || stream?.selectedVariant?.mode !== mode || stream.selectedVariant.variantId !== native.selectedVariant.variantId
              || stream.selectedVariant.chartId !== native.selectedVariant.chartId || stream.selectedVariant.rulesetId !== session.rulesetId) return false;
            if (rows.at(-1)?.mode !== mode || rows.at(-1)?.key !== key) rows.push({ key, mode, songMs: now,
              rulesetId: session.rulesetId, rendered: [], firstRenderedSongMs: null, lastRenderedSongMs: null });
            const phase = rows.at(-1);
            for (const o of model.objects ?? []) {
              if (o.kind !== 'icon' || !['left', 'right'].includes(o.role) || typeof o.assetId !== 'string' || !o.assetId
                || !(o.alpha > 0) || !['x', 'y', 'z'].every(axis => Number.isFinite(o.position?.[axis]) && Number.isFinite(o.scale?.[axis]) && o.scale[axis] > 0)) continue;
              const event = stream.resolvedEvents?.find(e => e.eventId === o.targetId && e.variantId === stream.selectedVariant.variantId
                && e.chartId === stream.selectedVariant.chartId && Number.isFinite(e.centerTimestampMs)
                && e.centerTimestampMs >= segment.startMs && e.centerTimestampMs < segment.endMs);
              const type = event?.authoredBeat?.type;
              if (typeof type !== 'string' || (mode === 'flow' ? type !== 'note' : type === 'note' || /^(knee_|squat$|weave_|obstacle$|bomb$)/u.test(type))) continue;
              if (phase.firstRenderedSongMs === null) {
                phase.firstRenderedSongMs = now;
                window.__featureProofMedia.still(`mixed-${mode}-rendered-${rows.length}`);
              }
              phase.lastRenderedSongMs = now;
              if (phase.rendered.length < 24 && !phase.rendered.some(r => r.eventId === event.eventId)) phase.rendered.push({
                eventId: event.eventId, type, chartId: event.chartId, variantId: event.variantId, centerTimestampMs: event.centerTimestampMs,
                songMs: now, frameMs: model.nowMs, kind: o.kind, role: o.role, assetId: o.assetId, position: { ...o.position }, scale: { ...o.scale } });
              if (mode === 'boxing' && !phase.dwellStill && now - phase.firstRenderedSongMs >= 30000) {
                window.__featureProofMedia.still('mixed-boxing-rendered-after-30s'); phase.dwellStill = true;
              }
            }
            return rows.some((a, i) => {
              const b = rows[i + 1], c = rows[i + 2];
              return a.mode === 'flow' && b?.mode === 'boxing' && c?.mode === 'flow' && b.key === a.key && c.key === a.key
                && a.songMs < b.songMs && b.songMs < c.songMs && a.rendered.length > 0 && b.rendered.length > 0 && c.rendered.length > 0
                && b.lastRenderedSongMs - b.firstRenderedSongMs >= 30000;
            });
          }, null, featureProof.timeoutMs);
          row.observedModes = await ev(() => window.__mixedFeatureModes ?? []); row.after = await read();
          row.coverage = { fullDaily: false, nativeHit: false,
            note: 'Same-song source-bound Flow→Boxing→Flow submitted icons and ≥30 song-seconds of observed Boxing rendering. Natural audio/cuts, actual per-phase stills/video; native Boxing hit/score and full daily are not proven.' };
          if (!mixed) throw new Error('Mixed lacks same-song source-bound rendered Flow/Boxing/Flow with 30s Boxing dwell; mode labels alone cannot pass');
        }
        }
        row.status = 'pass'; delete row.reason;
      } catch (error) { row.status = 'fail'; row.reason = String(error); row.failure = await read().catch(() => null); }
      finally {
        if (scenario === 'knees') {
          const input = await ev(() => window.__kneeFeatureInput?.stop()).catch(() => null);
          if (input) row.input = input;
        }
        if (mediaStarted) {
          try {
            await ev(label => window.__featureProofMedia.still(label), `${scenario}-final`).catch(error => { row.finalStillError = String(error); });
            const media = await ev(() => window.__featureProofMedia.stop());
            const { base64, stills, ...metadata } = media; row.video = metadata;
            if (base64) {
              const name = `${scenario}.webm`, rawPath = path.join(mediaDirectory, name);
              writeFileSync(rawPath, Buffer.from(base64, 'base64'));
              const delivery = await remuxProofVideo(rawPath);
              row.media.push(path.basename(delivery.path));
              Object.assign(row.video, { rawFile: name, seekable: true, containerDurationSeconds: delivery.durationSeconds });
            }
            for (const [i, still] of (stills ?? []).entries()) {
              const name = `${scenario}-${i}-${String(still.label).replace(/[^a-z0-9_-]/giu, '-').slice(0, 80)}.png`;
              writeFileSync(path.join(mediaDirectory, name), Buffer.from(still.png.split(',')[1], 'base64')); row.media.push(name);
            }
            if (!base64 || !media.frames || media.errors?.length || !stills?.length) { row.status = 'fail'; row.reason = `${row.reason ?? ''} Actual XR video/stills missing or failed`; }
          } catch (error) { row.status = 'fail'; row.reason = `${row.reason ?? ''} Media failure: ${String(error)}`; }
        }
        save();
      }
      try { await returnHome(); } catch (error) { matrix.navigationFailure = String(error); save(); break; }
    }
    matrix.network = J.dailyNetwork; save();
    noErrors(J, 'feature-proof');
    must(`${J.j} selected feature scenarios have actual video, stills and native assertions`, featureProof.scenarios.every(key => matrix.rows.find(r => r.key === key).status === 'pass'), JSON.stringify(matrix.rows.map(({ key, status, reason }) => ({ key, status, reason }))));
  };
  const runVrThemeSmoke = async () => {
    const baseline = await page.evaluateHandle(() => {
      const x = window.__integration, m = x.menu;
      return { app: m.app, root: m.app.root, game: x.game, session: m.app.xr.session,
        requests: window.__xrRec.calls.length, ends: window.__xrRec.ends };
    });
    const evidence = { build: await ev(() => window.__integration.build), rows: [], passed: false };
    try {
      must(`${J.j} theme smoke starts inside real XR`, await ev(() => Boolean(window.__integration.menu.xr.active && window.__integration.menu.app.xr.session)));
      await select('v2-nav-settings'); must(`${J.j} native theme Settings`, await route('settings'));
      await select('v2-settings-theme'); must(`${J.j} native Themes in XR`, await route('themes'));
      for (const theme of ['winter-holidays', 'new-years', 'frutiger-aero', 'frutiger-aqua']) {
        // Reset through ordinary Up controls, then page down deterministically.
        for (let n = 0; ; n++) {
          const up = await ev(() => [...window.__integration.round5.kit.items].some(p => p.key === 'theme-up'
            && p.alive && !p.removing && !p.hidden && !p.disabled && p.show >= .99 && p.target?.live === true));
          if (!up) break;
          must(`${J.j} bounded normal theme reset`, n < 100); await select('theme-up');
        }
        // Existing normal chevrons, including the fourth-row Aero; no offset/state writes.
        for (let n = 0; ; n++) {
          const list = await ev(id => {
            const parts = [...window.__integration.round5.kit.items];
            const ready = p => p?.alive && !p.removing && !p.hidden && !p.disabled && p.show >= .99 && p.target?.live === true;
            return { row: ready(parts.find(p => p.key === `theme-row-${id}`)),
              down: ready(parts.find(p => p.key === 'theme-down')), up: ready(parts.find(p => p.key === 'theme-up')) };
          }, theme);
          if (list.row) break;
          must(`${J.j} normal theme chevrons can reach ${theme}`, n < 100 && list.down);
          await select('theme-down');
        }
        await select(`theme-row-${theme}`); await snapshot(`vr-theme-${theme}-preview`);
        await select('theme-switch');
        must(`${J.j} actual world switches to ${theme} inside XR`, await until(page, id => {
          const x = window.__integration;
          return x.registry.current().id === id && x.menu.xr.active && !x.menu.moving;
        }, theme, 60000));
        const same = await page.evaluate(before => {
          const x = window.__integration, m = x.menu;
          return m.app === before.app && m.app.root === before.root && x.game === before.game
            && m.app.xr.session === before.session && window.__xrRec.calls.length === before.requests && window.__xrRec.ends === before.ends;
        }, baseline);
        must(`${J.j} ${theme} retains exact app/root/game/XR session without re-entry`, same);
        await snapshot(`vr-theme-${theme}-applied`); evidence.rows.push({ theme, sameSession: same });
        must(`${J.j} same-session Themes remains usable`, await route('themes'));
      }
      noErrors(J, 'same-session VR themes'); evidence.passed = true;
    } finally {
      await baseline.dispose();
      writeFileSync(path.join(outDir, 'vr-theme-smoke.json'), JSON.stringify(evidence, null, 2));
    }
  };
  const runBeatSaverSearch = async () => {
    const evidence = { beganAt: new Date().toISOString(), build: await ev(() => window.__integration.build),
      case: beatSaverExpectReady ? 'cached-ready' : beatSaverExpectError ? 'backend-error' : 'cold-pending-play',
      coverage: { readyPlay: false, coldPending: false, backendError: false }, passed: false,
      query: vrMode ? beatSaverSearch.toLowerCase() : beatSaverSearch, requestedMap: beatSaverMap ?? null, source: null, playing: null,
      account: await ev(() => { const x = window.__integration; return { signedIn: x.auth.signedIn, serverTier: x.auth.athlete?.tier ?? null, appliedTier: x.state.athleteTier }; }) };
    let providerResults = null, providerDetail = null, naturalMediaStarted = false;
    const sourceTransfers = new Map(); // Passive actual provider responses; no refetch or fake source.
    const pending = new Set();
    const observe = response => {
      const u = new URL(response.url());
      if (response.status() === 200 && u.protocol === 'https:' && (u.hostname === 'beatsaver.com' || u.hostname.endsWith('.beatsaver.com'))) sourceTransfers.set(response.url(), response);
      if (u.origin !== 'https://api.beatsaver.com' || response.status() !== 200) return;
      const work = response.json().then(body => {
        if (u.pathname.startsWith('/search/text/') && u.searchParams.get('q') === evidence.query) {
          evidence.submittedQuery = u.searchParams.get('q');
          providerResults = (body.docs ?? []).map(m => ({ mapId: m.id, versionHash: m.versions?.[0]?.hash,
            creator: m.metadata?.levelAuthorName?.trim(), title: m.metadata?.songName?.trim() || m.name?.trim() }));
        }
        if (u.pathname.startsWith('/maps/id/')) providerDetail = { mapId: body.id, versionHash: body.versions?.[0]?.hash };
      }).catch(() => {});
      pending.add(work); void work.finally(() => pending.delete(work));
    };
    // Production already sanitizes this exact failure object (URLs/tokens redacted).
    // Retain it rather than treating the generic Between text as the cause.
    const observeFailure = message => {
      if (message.type() !== 'error' || !message.text().startsWith('aerobeat workout preparation failed:')) return;
      const work = message.args()[1]?.jsonValue().then(details => { evidence.failure = details; }).catch(() => {});
      if (work) { pending.add(work); void work.finally(() => pending.delete(work)); }
    };
    page.on('response', observe); page.on('console', observeFailure);
    try {
      await select('v2-nav-search'); must(`${J.j} normal Search route`, await route('search'));
      await select('search-field');
      // Quest and flat Search both focus the native input. Locator.fill would
      // focus it for us, concealing a failed XR selection.
      const field = page.locator('#search-v2-input');
      must(`${J.j} Search selection focuses native input`, await field.evaluate(el => el === document.activeElement));
      await page.keyboard.press('Control+a');
      await page.keyboard.insertText(evidence.query);
      must(`${J.j} focused Search retains the typed draft`, await field.inputValue() === evidence.query);
      await snapshot('beatsaver-search-draft');
      await page.keyboard.press('Enter');
      must(`${J.j} live BeatSaver search returns actual provider results`, await until(page, () => {
        const x = window.__integration;
        return [...x.round5.kit.items].some(p => p.key === 'search-result-0' && p.alive && !p.removing && !p.hidden);
      }, null, 30000));
      await Promise.all([...pending]);
      must(`${J.j} actual submitted provider query retains the typed space`, evidence.submittedQuery === evidence.query);
      const index = beatSaverMap ? providerResults?.findIndex(m => m.mapId.toLowerCase() === beatSaverMap.toLowerCase()) : 0;
      must(`${J.j} requested map belongs to real first search page`, Number.isInteger(index) && index >= 0 && Boolean(providerResults?.[index]));
      if (beatSaverSearchOnly && vrMode) {
        const creator = providerResults.find(m => m.creator)?.creator;
        const matches = providerResults.filter(m => m.creator === creator);
        must(`${J.j} live page has a creator that narrows the results`, Boolean(creator) && matches.length < providerResults.length);
        const shows = maps => until(page, titles => {
          const rows = [...window.__integration.round5.kit.items].filter(p => p.alive && !p.removing && /^search-result-\d+$/.test(p.key));
          return rows.length === titles.length && rows.every(p => p.readPlaylist().name === titles[Number(p.key.slice('search-result-'.length))])
            && rows.some(p => p.key === 'search-result-0' && p.show >= .99 && p.target?.live === true);
        }, maps.map(m => m.title), 10000);
        await select('search-tab-creator'); await select('search-radio-1');
        must(`${J.j} Creator shows only matching provider songs in page order`, await shows(matches));
        await snapshot('beatsaver-search-creator');
        await select('search-radio-0');
        must(`${J.j} Any creator restores the complete provider page`, await shows(providerResults));
        evidence.creatorFilter = { creator, matching: matches.length, restored: providerResults.length };
      }
      // Native result rows scroll, never bypass selection with a callback/route hook.
      // Partially cropped rows are visible but intentionally disabled. Scroll via
      // the real arrow until THIS row is eligible, not by a visible-row count.
      for (let n = 0; n < providerResults.length; n++) {
        const eligible = await ev(key => [...window.__integration.round5.kit.items].some(p =>
          p.key === key && p.alive && !p.removing && !p.hidden && !p.disabled && p.show >= .99 && p.target?.live === true), `search-result-${index}`);
        if (beatSaverSearchOnly) must(`${J.j} row0 is enabled and fully contained before any scroll`, eligible);
        if (eligible) break;
        await select('search-results-down');
      }
      await select(`search-result-${index}`);
      must(`${J.j} selected result opens Preview`, await route('preview'));
      await Promise.all([...pending]);
      evidence.source = providerDetail;
      must(`${J.j} full selected map detail retains actual latest version`, providerDetail?.mapId.toLowerCase() === providerResults[index].mapId.toLowerCase() && /^[a-f0-9]{40}$/iu.test(providerDetail?.versionHash));
      must(`${J.j} selected result opens one-song Preview, not gameplay`, await ev(({ mapId, versionHash }) => {
        const x = window.__integration;
        return x.state.mode === 'menu' && !x.state.run && x.round5.playlistId.toLowerCase() === `beatsaver:${mapId}@${versionHash}`.toLowerCase();
      }, providerDetail));
      await snapshot('beatsaver-search-selected');
      if (beatSaverSearchOnly) {
        await Promise.all([...J.dailyPending]);
        must(`${J.j} native keyboard and row0 proof never submits model work`, index === 0 && !J.dailyNetwork.requests.some(row => row.method === 'POST' && row.path === '/v1/picks'));
        evidence.case = 'native-search-row0-only'; evidence.coverage.row0Selection = true;
        noErrors(J, 'native Search row0'); evidence.passed = true; return;
      }
      await select('preview-mode-flow');
      evidence.difficultyChoices = [];
      for (let n = 0; ; n++) {
        const current = await ev(() => window.__integration.round5.difficulty);
        evidence.difficultyChoices.push(current);
        if (current === 4) break;
        must(`${J.j} bounded native difficulty cycle can reach Expert`, n < 6, JSON.stringify(evidence.difficultyChoices));
        await select('preview-difficulty');
        must(`${J.j} native difficulty button changes real selection`, await until(page, previous => window.__integration.round5.difficulty !== previous, current, 5000));
      }
      must(`${J.j} Preview actual fixed Expert selected normally from current default`, await ev(() => window.__integration.round5.difficulty === 4));
      await snapshot('beatsaver-preview-expert');
      if (beatSaverNaturalEnd) {
        await ev(() => {
          window.__searchNaturalEvents = []; window.__searchNaturalClocks = [];
          for (const type of ['aerobeat-integration-song-end', 'aerobeat-integration-run-end']) addEventListener(type, event => {
            const d = event.detail;
            window.__searchNaturalEvents.push(type.endsWith('song-end') ? { type, map: d.map, end: d.result?.end }
              : { type, playlist: d.playlist, end: d.end, songs: d.songs.map(s => ({ map: s.map, end: s.end })) });
          });
        });
        naturalMediaStarted = true;
        await page.evaluate(installFeatureProofMedia, { fps: 5, maxDurationMs: 600000, maxStills: 4, videoBitsPerSecond: 300000 });
        must(`${J.j} Search natural video begins on actual XR frame`, await until(page, () => {
          try { window.__featureProofMedia.still('search-expert-preview'); return true; } catch { return false; }
        }, null, 10000));
      }
      evidence.workoutGestureBeganAt = new Date().toISOString();
      const gesture = await select('preview-workout-cta'); // Actual Workout/Play action; no startRun hook.
      evidence.workoutGesture = { partId: gesture.id, nativeAttemptStartedAtMs: gesture.attemptStartedAt };
      const outcome = async () => {
        must(`${J.j} bounded foreground wait reaches detached pending, actual error or native start`, await until(page, () => {
          const x = window.__integration;
          return ['pending', 'error'].includes(x.state.run?.preparation?.status) || x.game.graph.gameplay.getSnapshot().session?.state === 'playing';
        }, null, 150000));
        return ev(() => { const x = window.__integration, r = x.state.run, p = r?.preparation;
          return { status: p?.status ?? 'native', job: p?.job, recipe: r?.recipe, settings: r?.settings, mapId: r?.map.mapId,
            nativeState: x.game.graph.gameplay.getSnapshot().session?.state, ready: r?.hostedStarted }; });
      };
      const detached = await outcome();
      if (beatSaverExpectReady) {
        must(`${J.j} explicit cached-ready case starts native loading without pending/error`,
          !['pending', 'error'].includes(detached.status));
      } else {
      if (beatSaverExpectError) {
        await Promise.all([...J.dailyPending, ...pending]);
        const failed = J.dailyNetwork.traffic.some(row => /^\/v1\/(?:picks$|(?:requests|jobs)\/)/u.test(row.path) && row.jobState === 'failed');
        must(`${J.j} genuine observed backend failure remains Error, not pending/ready`, failed && detached.status === 'error'
          && !detached.ready && detached.nativeState !== 'playing' && Boolean(evidence.failure));
        evidence.backendError = detached; // This case proves failure handling, NEVER conversion success.
        await snapshot('beatsaver-real-backend-error');
        await select('between-exit'); must(`${J.j} actual failed conversion has safe normal return`, await route('home'));
        noErrors(J, 'expected source backend failure handled');
        evidence.coverage.backendError = true; evidence.passed = true; return;
      }
      must(`${J.j} genuine cold conversion detaches at120s, not generic failure or cached readiness`, detached.status === 'pending'
        && ['queued', 'leased'].includes(detached.job?.state) && detached.job.location && !detached.ready && detached.nativeState !== 'playing', JSON.stringify(detached));
      evidence.detached = { ...detached, job: { ...detached.job, location: new URL(detached.job.location, 'https://api.aerobeat-workouts.com').pathname } };
      await snapshot('beatsaver-conversion-detached');
      await Promise.all([...J.dailyPending]);
      const postsAtDetach = J.dailyNetwork.requests.filter(row => row.method === 'POST' && row.path === '/v1/picks').length;
      must(`${J.j} controlled cold source has exactly one normal UI pick`, postsAtDetach === 1);
      const requestsAtDetach = J.dailyNetwork.requests.length;
      const detachedLocation = new URL(detached.job.location, 'https://api.aerobeat-workouts.com').pathname;
      await select('between-exit'); must(`${J.j} Cancel safely returns Home without manufacturing Results`, await route('home'));
      const trafficAfterCancel = J.dailyNetwork.requests.length;
      await sleep(1500); await Promise.all([...J.dailyPending]);
      must(`${J.j} detached conversion stops polling, never deletes server work`, !J.dailyNetwork.requests.slice(trafficAfterCancel).some(row => /\/v1\/(requests|jobs)\//u.test(row.path)));
      await select('v2-nav-search'); await select(`search-result-${index}`);
      must(`${J.j} normal re-entry returns Preview`, await route('preview'));
      for (let n = 0; n < 6 && await ev(() => window.__integration.round5.difficulty !== 4); n++) await select('preview-difficulty');
      await select('preview-workout-cta');
      evidence.checks = [];
      // Each action is an explicit normal Check status gesture, not a longer
      // client deadline/background poll. Bound this real-service regression too.
      for (let checks = 0; ; checks++) {
        const observed = await outcome();
        if (observed.status !== 'pending') { must(`${J.j} actual backend failure is never labelled pending`, observed.status !== 'error', JSON.stringify(evidence.failure)); break; }
        must(`${J.j} re-entry retains exact job/source/config and cannot claim ready`, observed.job.location === detached.job.location
          && observed.mapId === detached.mapId && JSON.stringify(observed.recipe) === JSON.stringify(detached.recipe)
          && JSON.stringify(observed.settings) === JSON.stringify(detached.settings) && !observed.ready);
        evidence.checks.push({ state: observed.job.state, observedAt: observed.job.observedAt });
        must(`${J.j} bounded explicit Check budget not exhausted`, checks < 5);
        await select('between-retry');
      }
      await Promise.all([...J.dailyPending]);
      must(`${J.j} Cancel/re-entry/Check never submit another model pick`, J.dailyNetwork.requests.filter(row => row.method === 'POST' && row.path === '/v1/picks').length === postsAtDetach);
      const continuation = J.dailyNetwork.requests.slice(requestsAtDetach).filter(row => /^\/v1\/(?:requests|jobs)\//u.test(row.path));
      must(`${J.j} post-deadline job continuation is GET-only on the same returned Location`, continuation.length > 0
        && continuation.every(row => row.method === 'GET' && row.path === detachedLocation)
        && J.dailyNetwork.traffic.some(row => row.path === detachedLocation && row.jobState === 'done' && row.chartKey && row.packageSha256));
      evidence.continuation = { picks: postsAtDetach, location: detachedLocation, getCount: continuation.length };
      evidence.coverage.coldPending = true;
      }
      await waitForRun(J, 'play', 'Search Workout starts genuine hosted Flow');
      must(`${J.j} converted search song reaches real playing or exposes preparation failure`, await until(page, () => {
        const x = window.__integration;
        return x.state.run?.preparation?.status === 'error' || x.game.graph.gameplay.getSnapshot().session?.state === 'playing';
      }, null, 150000));
      evidence.playing = await ev(() => {
        const x = window.__integration, g = x.game, r = x.state.run;
        return { state: g.graph.gameplay.getSnapshot().session?.state, map: r?.map, playlist: r?.playlist?.source,
          recipe: r?.recipe, difficulty: g.athleteDifficulty, requestedDifficulty: r?.settings?.difficulty,
          packageId: g.graph.content.getSnapshot().packageId, sourceId: g.activeMemorySongFamily?.source?.sourceId,
          audioSource: g.graph.audio.getSource()?.id, seconds: g.graph.audio.getClockSnapshot().positionSeconds,
          nativeAudio: { expectedHash: g.graph.audio.getSource()?.expectedHash, playbackTransform: g.graph.audio.getSource()?.playbackTransform,
            nativeDecodedFacts: g.graph.audio.getSource()?.decodedFacts },
          preparation: r?.preparation ? { status: r.preparation.status, phase: r.preparation.phase } : null };
      });
      const played = evidence.playing;
      must(`${J.j} same source/version and Expert survive preparation`, played.state === 'playing' && !played.preparation
        && played.map?.mapId.toLowerCase() === providerDetail.mapId.toLowerCase() && played.map.versionHash === providerDetail.versionHash
        && played.playlist === 'beatsaver-search' && played.sourceId?.toLowerCase() === providerDetail.mapId.toLowerCase()
        && played.requestedDifficulty === 4 && played.difficulty?.mode === 'fixed' && played.difficulty.level === 'Expert', JSON.stringify(played));
      await Promise.all([...J.dailyPending]);
      const traffic = J.dailyNetwork.traffic, base = `/v1/maps/beatsaver/${played.map.mapId}`;
      const own = row => row.path.toLowerCase() === `${base}/package`.toLowerCase();
      const pick = traffic.find(row => row.path === '/v1/picks' && row.mapId?.toLowerCase() === played.map.mapId.toLowerCase() && ['queued', 'leased'].includes(row.jobState));
      if (beatSaverExpectReady) {
        // Normal authorized signed-in picks may dispatch; observed cold work is
        // still a failure of this warm case, never a substitute for cold coverage.
        must(`${J.j} cached-ready has no cache misses or queued/leased job observation`,
          !traffic.some(row => (own(row) && row.status === 404) || ['queued', 'leased'].includes(row.jobState)));
      } else {
        must(`${J.j} real cache miss converts through returned job Location to final identity (cached-only is NOT this regression)`, traffic.some(row => own(row) && row.status === 404)
          && pick?.location && traffic.some(row => row.path === pick.location && row.jobState === 'done' && row.chartKey && row.packageSha256));
      }
      const packet = traffic.findLast(row => own(row) && row.status === 200 && row.family);
      must(`${J.j} Option A full-five source packet activates exact Expert package`, packet?.family.length === 5
        && ['Easy', 'Normal', 'Hard', 'Expert', 'ExpertPlus'].every(d => packet.family.some(p => p.difficulty === d && p.packageId && p.packageHash))
        && packet.family.find(p => p.difficulty === 'Expert').packageId === played.packageId
        && packet.audio?.serverDelivered === false && packet.audio.provider === 'beatsaver'
        && packet.audio.mapId?.toLowerCase() === providerDetail.mapId.toLowerCase()
        && packet.audio.versionHash?.toLowerCase() === providerDetail.versionHash.toLowerCase()
        && Number.isFinite(packet.audio.leadSeconds) && Number.isFinite(packet.audio.gainDb)
        && packet.audio.verify === 'sha256' && /^[a-f0-9]{64}$/iu.test(packet.audio.sha256));
      const transfer = sourceTransfers.get(packet.audio.sourceDownloadUrl);
      must(`${J.j} actual exact provider ZIP response is available`, Boolean(transfer));
      const headers = await transfer.request().allHeaders(), bytes = await transfer.body();
      const authorization = Object.keys(headers).some(key => key.toLowerCase() === 'authorization');
      const sha256 = createHash('sha256').update(bytes).digest('hex');
      must(`${J.j} direct provider ZIP matches archive SHA without bearer`, !authorization && sha256 === packet.audio.archiveSha256);
      const archive = await inspectBeatSaverArchive(bytes), versionHash = await computeBeatSaverMapHash(archive);
      const entry = archive.manifest.audioPath, declared = packet.audio.entry;
      const originalSha256 = createHash('sha256').update(archive.readEntry(entry)).digest('hex');
      must(`${J.j} actual Info audio and provider version match immutable source`, versionHash === packet.audio.versionHash
        && typeof declared === 'string' && declared.toLowerCase() === (declared.includes('/') ? entry : entry.slice(entry.lastIndexOf('/') + 1)).toLowerCase()
        && originalSha256 === packet.audio.sha256);
      evidence.audioTransfer = { status: transfer.status(), bytes: bytes.length, sha256, authorization, versionHash, entry, originalSha256 };
      // Read only the normal prepared native family. Source and rendered hashes
      // are deliberately different identities; never compare rendered Ogg to original SHA.
      evidence.renderedAudio = await ev(async () => {
        const g = window.__integration.game, f = g.activeMemorySongFamily;
        if (!f?.song || !f.entries?.length) return null;
        const sha256 = [...new Uint8Array(await crypto.subtle.digest('SHA-256', f.song))].map(b => b.toString(16).padStart(2, '0')).join('');
        return { sha256, bytes: f.song.length, ogg: String.fromCharCode(...f.song.slice(0, 4)),
          entries: f.entries.map(e => ({ packageId: e.packageId, difficulty: e.difficultyId,
            assetHash: e.wrapper.assets[0]?.hash, packageHash: e.wrapper.packageHash })) };
      });
      const rendered = evidence.renderedAudio;
      must(`${J.j} actual rendered Ogg is bound across all five native packages`, rendered?.ogg === 'OggS' && rendered.bytes > 4
        && /^[a-f0-9]{64}$/iu.test(rendered.sha256) && rendered.entries.length === 5
        && packet.family.every(p => rendered.entries.some(e => e.packageId === p.packageId && e.difficulty === p.difficulty
          && e.assetHash === `sha256:${rendered.sha256}` && e.packageHash)));
      must(`${J.j} BeatSaver Option A never uses API audio proxy`, !J.dailyNetwork.requests.some(row => /^\/v1\/maps\/beatsaver\/[^/]+\/audio$/u.test(row.path)));
      must(`${J.j} final audio advances on the selected package`, await until(page, start => {
        const a = window.__integration.game.graph.audio;
        return a.getStatus().state === 'playing' && a.getClockSnapshot().playing && a.getClockSnapshot().positionSeconds > start + .25;
      }, played.seconds, 15000));
      await sameWorld('Search conversion to playing'); await snapshot('beatsaver-expert-playing');
      if (beatSaverNaturalEnd) {
        await ev(() => window.__featureProofMedia.still('search-expert-playing'));
        const settled = await page.waitForFunction(() => {
          const x = window.__integration, g = x.game, a = g.graph.audio, r = x.state.run;
          const clock = a.getClockSnapshot(), rows = window.__searchNaturalClocks;
          if (!rows.length || performance.now() - rows.at(-1).pageTimeMs >= 10000 || !r) rows.push({
            pageTimeMs: performance.now(), map: r?.map.id ?? null, position: r?.position ?? null,
            packageId: g.graph.content.getSnapshot().packageId ?? null, source: a.getSource()?.id ?? null,
            state: g.graph.gameplay.getSnapshot().session?.state, clock: { playing: clock.playing, seconds: clock.positionSeconds } });
          return r?.preparation?.status === 'error' || (!r && x.round5.route === 'results'
            && window.__searchNaturalEvents.some(e => e.type === 'aerobeat-integration-run-end'));
        }, null, { timeout: 540000, polling: 1000 }).then(() => true, () => false);
        evidence.videoStoppedBeforeNaturalEnd = await ev(() => window.__featureProofMedia.stopped);
        evidence.natural = await ev(() => {
          const x = window.__integration, result = x.state.lastResult;
          return { route: x.round5.route, activeRun: Boolean(x.state.run), events: window.__searchNaturalEvents,
            clocks: window.__searchNaturalClocks, result: result ? { end: result.end, songs: result.songs.map(s => ({ map: s.map.id, end: s.end })) } : null };
        });
        const n = evidence.natural, ended = n.events.find(e => e.type === 'aerobeat-integration-run-end');
        must(`${J.j} exact Search song naturally completes end-to-end without Exit`, settled && !n.activeRun && n.route === 'results'
          && n.result?.end === 'completed' && n.result.songs.length === 1 && n.result.songs[0].map === played.map.id && n.result.songs[0].end === 'completed'
          && ended?.end === 'completed' && ended.songs.length === 1 && ended.songs[0].map === played.map.id && ended.songs[0].end === 'completed'
          && n.events.filter(e => e.type === 'aerobeat-integration-song-end' && e.map === played.map.id && e.end === 'completed').length === 1, JSON.stringify(n));
        evidence.coverage.naturalCompletion = true;
        await sameWorld('Search natural completed Results'); await snapshot('beatsaver-expert-natural-results');
      } else {
        await select('hud-pause'); must(`${J.j} native Pause`, await route('paused'));
        await select(vrMode ? 'pause-exit' : 'pause-quit'); must(`${J.j} native Exit returns Results`, await route('results'));
      }
      noErrors(J, 'beatsaver-search');
      evidence.coverage.readyPlay = true; evidence.passed = true;
    } finally {
      if (naturalMediaStarted) {
        try {
          await ev(() => { try { window.__featureProofMedia.still('search-final'); } catch {} });
          const { base64, stills, ...metadata } = await ev(() => window.__featureProofMedia.stop());
          evidence.video = { ...metadata, audioCaptured: false, stills: [] };
          if (base64) {
            const file = path.join(outDir, 'beatsaver-search-natural.webm'); writeFileSync(file, Buffer.from(base64, 'base64'));
            evidence.video.rawFile = file; evidence.video.delivery = await remuxProofVideo(file);
          }
          for (const [i, still] of (stills ?? []).entries()) {
            const file = path.join(outDir, `beatsaver-search-natural-${i}.png`);
            writeFileSync(file, Buffer.from(still.png.split(',')[1], 'base64'));
            evidence.video.stills.push({ file, frame: still.frame, ms: still.ms });
          }
          if (!metadata.ok || !base64 || evidence.videoStoppedBeforeNaturalEnd) { evidence.passed = false; step(`${J.j} actual Search natural video`, false, JSON.stringify(metadata)); }
        } catch (error) { evidence.passed = false; evidence.mediaError = String(error); step(`${J.j} actual Search natural video`, false, String(error)); }
      }
      page.off('response', observe); page.off('console', observeFailure);
      await Promise.all([...pending, ...J.dailyPending]);
      evidence.endedAt = new Date().toISOString();
      const terminal = await ev(() => {
        const x = window.__integration, r = x.state.run, p = r?.preparation, error = p?.operation?.signal.reason;
        return { route: x.round5.route, state: x.game.graph.gameplay.getSnapshot().session?.state,
          map: r?.map ? { provider: r.map.provider, mapId: r.map.mapId, versionHash: r.map.versionHash } : null,
          recipe: r?.recipe, requestedDifficulty: r?.settings?.difficulty,
          preparation: p ? { status: p.status, phase: p.phase } : null,
          error: error ? { name: error.name, message: error.message, code: error.code, stage: error.stage, stack: error.stack } : null };
      }).catch(() => null);
      if (terminal?.error) { evidence.failure ??= preparationFailureDetails(terminal.error, terminal.preparation?.phase); delete terminal.error; }
      evidence.terminal = terminal; evidence.network = J.dailyNetwork;
      for (const row of evidence.network.traffic) if (row.audio?.sourceDownloadUrl) {
        try { const u = new URL(row.audio.sourceDownloadUrl); row.audio.sourceDownloadUrl = `${u.origin}${u.pathname}`; }
        catch { row.audio.sourceDownloadUrl = '<invalid>'; }
      }
      writeFileSync(path.join(outDir, 'beatsaver-search-workout.json'), JSON.stringify(evidence, null, 2));
    }
  };
  const runTodayDaily = async () => {
    const evidence = { expectedDate: todayDaily, actor: workoutAccount.kind, requestedPlayMode: round5PlayMode, returningPrelude: returningEvidence, observations: [], profile: null, media: [] };
    let recording = null;
    const startVideo = async label => {
      if (!dailyVideo) return;
      await page.evaluate(installFeatureProofMedia, { fps: 5, maxDurationMs: dailyFullVideo ? 1200000 : 210000, maxStills: dailyFullVideo ? 12 : 4, videoBitsPerSecond: 300000 });
      recording = { label, started: Date.now() };
      await until(page, () => { try { window.__featureProofMedia.still('segment-start'); return true; } catch { return false; } }, null, 10000);
    };
    const stopVideo = async () => {
      if (!recording) return;
      const segment = recording; recording = null;
      await ev(() => { try { window.__featureProofMedia.still('segment-end'); } catch {} });
      const { base64, stills, ...metadata } = await ev(() => window.__featureProofMedia.stop());
      const stem = `${prefix}-today-${todayDaily}-${segment.label}`;
      const row = { label: segment.label, ...metadata, audioCaptured: false };
      evidence.media.push(row);
      if (base64) {
        const rawPath = path.join(outDir, `${stem}.webm`);
        writeFileSync(rawPath, Buffer.from(base64, 'base64'));
        row.rawFile = rawPath;
        try { row.delivery = await remuxProofVideo(rawPath); } catch (error) { row.remuxError = String(error); }
      }
      row.stills = [];
      for (const [i, still] of (stills ?? []).entries()) {
        const file = path.join(outDir, `${stem}-${i}.png`);
        writeFileSync(file, Buffer.from(still.png.split(',')[1], 'base64'));
        row.stills.push({ file, frame: still.frame, ms: still.ms });
      }
      writeFileSync(path.join(outDir, `${prefix}-today-${todayDaily}-media.json`), JSON.stringify(evidence.media, null, 2));
      console.log(`DAILY actual XR clip ${JSON.stringify(row)}`);
    };
    const readRun = () => ev(() => {
      const x = window.__integration, g = x.game, r = x.state.run, a = g.graph.audio;
      const daily = x.content.playlistOfTheDay;
      const describeError = (error, depth = 0) => error == null ? null : typeof error !== 'object' ? String(error)
        : { name: error.name, code: error.code, message: error.message, stack: error.stack,
          cause: depth < 5 ? describeError(error.cause, depth + 1) : null };
      return { pageTimeMs: performance.now(), lastError: describeError(g.lastError), route: x.round5.route, mode: x.state.mode, daily: { id: daily.id, source: x.content.sources?.playlistOfTheDay,
        maps: daily.maps.map(m => ({ id: m.id, provider: m.provider, mapId: m.mapId, seconds: m.seconds })) },
        run: r ? { playlist: r.playlist.id, sameDaily: r.playlist === daily, position: r.position, map: r.map.id,
          queue: r.queue.map(m => m.id), incomingMap: r.queue[r.position + 1]?.id ?? null, recipe: r.recipe,
          preparation: r.preparation ? { status: r.preparation.status, phase: r.preparation.phase,
            error: describeError(r.preparation.error), abortReason: describeError(r.preparation.operation?.signal?.reason) } : null } : null,
        packageId: g.graph.content.getSnapshot().packageId ?? null, source: a.getSource()?.id ?? null,
        state: g.graph.gameplay.getSnapshot().session?.state, pauseReason: g.graph.gameplay.getSnapshot().session?.pauseReason,
        nativeAudio: { expectedHash: a.getSource()?.expectedHash, playbackTransform: a.getSource()?.playbackTransform,
          nativeDecodedFacts: a.getSource()?.decodedFacts, status: a.getStatus() },
        clock: { playing: a.getClockSnapshot().playing, seconds: a.getClockSnapshot().positionSeconds },
        result: x.state.lastResult ? { playlist: x.state.lastResult.playlist.id, end: x.state.lastResult.end, total: x.state.lastResult.total,
          songs: x.state.lastResult.songs.map(s => ({ map: s.map.id, end: s.end })) } : null,
        xr: { active: x.menu.xr.active, requests: [...window.__xrRec.calls], ends: window.__xrRec.ends } };
    });
    const observeDailyFailure = message => {
      if (message.type() !== 'error' || !message.text().startsWith('aerobeat workout preparation failed:')) return;
      const work = message.args()[1]?.jsonValue().then(details => { evidence.failure = details; }).catch(() => {});
      if (work) { J.dailyPending.add(work); void work.finally(() => J.dailyPending.delete(work)); }
    };
    page.on('console', observeDailyFailure);
    try {
      await ev(() => window.__integration.contentReady); // Await real loader, never manufacture readiness after reload.
      await Promise.allSettled([...J.dailyPending]);
      const before = await readRun(); evidence.observations.push({ label: 'home-before-daily', ...before });
      const served = J.dailyNetwork.daily.at(-1);
      must(`${J.j} ${todayDaily}: actual API daily, not fallback/review/recommendation`, served?.status === 200
        && served.id === `daily-${todayDaily}` && (served.date === undefined || served.date === todayDaily)
        && served.id === before.daily.id && before.daily.source === 'api-daily'
        && JSON.stringify(served.songs.map(s => [s.provider, s.mapId.toLowerCase()])) === JSON.stringify(before.daily.maps.map(m => [m.provider, m.mapId.toLowerCase()])), JSON.stringify({ served, daily: before.daily }));
      // Shared A2 Home uses actual playlist tiles, not the retired `daily` key.
      const dailyTarget = await ev(() => {
        const x = window.__integration, id = x.content.playlistOfTheDay.id;
        const p = [...x.round5.kit.items].find(p => p.alive && !p.removing && !p.hidden && p.playlist?.id === id);
        return p ? { key: p.key, id: p.id, playlist: p.playlist.id, disabled: p.disabled } : null;
      });
      evidence.dailyTarget = dailyTarget;
      must(`${J.j} actual shared Home native tile matches exact API daily`, dailyTarget?.playlist === served.id && Boolean(dailyTarget.key) && !dailyTarget.disabled, JSON.stringify(dailyTarget));
      await select(dailyTarget.key); must(`${J.j} exact today's native Daily opens Preview`, await route('preview'));
      await select(`preview-mode-${round5PlayMode}`);
      must(`${J.j} today's native Preview selects requested ${round5PlayMode}`, await until(page, mode => {
        const x = window.__integration, p = [...x.round5.kit.items].find(p => p.key === `preview-mode-${mode}` && p.alive && !p.removing);
        return Boolean(p && !p.disabled && !p.locked
          && x.game.lastGameplayRulesetId === (mode === 'boxing' ? 'boxing_collider_v1' : 'flow_colliders_v1'));
      }, round5PlayMode));
      await snapshot('today-daily-preview');
      await ev(() => {
        window.__todayDailyEvents = [];
        for (const type of ['aerobeat-integration-song-end', 'aerobeat-integration-run-end']) addEventListener(type, event => {
          const d = event.detail;
          window.__todayDailyEvents.push(type.endsWith('song-end') ? { type, index: d.index, map: d.map, end: d.result?.end, next: d.next }
            : { type, playlist: d.playlist, end: d.end, songs: d.songs.map(s => ({ map: s.map, end: s.end })) });
        });
      });
      await ev(installVrSmokeResumeObserver); // Existing passive native subscription, never replacement callbacks.
      await ev(() => {
        const g = window.__integration.game, facts = window.__todayNativeAudioFacts = [], pending = [];
        const sample = () => {
          const source = g.graph.audio.getSource(), packageId = g.graph.content.getSnapshot().packageId;
          if (!source || !packageId || source.id !== `${packageId}:audio` || facts.some(f => f.packageId === packageId)) return;
          const fact = { packageId, map: window.__integration.state.run?.map.id, source: source.id,
            pageTimeMs: performance.now(), expectedHash: source.expectedHash,
            playbackTransform: source.playbackTransform, nativeDecodedFacts: source.decodedFacts };
          facts.push(fact);
          try {
            const snapshot = g.graph.content.getSnapshot();
            const path = snapshot.song?.audio.filePath;
            fact.manifest = { packageId: snapshot.packageId, packageHash: snapshot.packageHash, audio: snapshot.song?.audio };
            const bytes = g.graph.content.readAsset(path);
            fact.originalBytes = bytes.byteLength;
            pending.push(crypto.subtle.digest('SHA-256', bytes).then(hash => {
              fact.originalSha256 = Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
            }).catch(error => { fact.observationError = String(error); }));
          } catch (error) { fact.observationError = String(error); }
        };
        const off = g.graph.gameplay.subscribe(sample);
        window.__todayNativeAudioObservation = { stop: async () => { off(); await Promise.allSettled(pending); } };
        sample();
      }); // Source facts/hash observation is independent of the boolean natural-completion predicate.
      await startVideo('first-load');
      const stopProfile = await startDailyLoadingProfile(J, `${prefix}-today-${todayDaily}`);
      let playing = false;
      try {
        const held = await select('preview-workout-cta'); // First real native XR hold; no automatic second activation.
        const activated = await until(page, () => Boolean(window.__integration.state.run)
          || window.__integration.round5.route !== 'preview', null, 5000);
        evidence.activation = await ev(p => {
          const x = window.__integration, a = window.__round5RayObservation?.attempt;
          return { channel: 'IWER controller ray + native trigger hold; NOT hand pinch', id: p.id,
            nativeHoldConsumed: a?.id === p.id && a.startedAt === p.attemptStartedAt && a.input === 'ray' && a.consumed === true,
            nativeConsumption: a?.nativeConsumption ?? null, nativeRelease: a?.nativeRelease ?? null, nativeTimeline: a?.timeline ?? [],
            pageTimeMs: performance.now(), route: x.round5.route, mode: x.state.mode, runObserved: Boolean(x.state.run),
            preparation: x.state.run?.preparation ? { status: x.state.run.preparation.status, phase: x.state.run.preparation.phase } : null,
            targetStillPresent: [...x.round5.kit.items].some(q => q.id === p.id && q.alive && !q.removing),
            outcome: x.state.run ? 'run-started' : x.round5.route === 'preview' ? 'no-run-after-consumed-hold' : 'native-route-changed-without-run' };
        }, held);
        must(`${J.j} first native held Workout action activates real run`, activated && evidence.activation.nativeHoldConsumed
          && evidence.activation.runObserved, JSON.stringify(evidence.activation));
        const resolved = await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'playing'
          || window.__integration.state.run?.preparation?.status === 'error', null, 180000);
        playing = resolved && await ev(() => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'playing'
          && window.__integration.state.run?.preparation?.status !== 'error');
      } finally { evidence.profile = await stopProfile(); }
      const loaded = await readRun(); evidence.observations.push({ label: 'first-load-or-failure', ...loaded });
      must(`${J.j} actual today's ${workoutAccount.kind} daily reaches native ${round5PlayMode} playing`, playing, JSON.stringify(loaded));
      must(`${J.j} same exact daily maps/recipe loaded into actual package`, loaded.run?.sameDaily && loaded.run.playlist === served.id
        && JSON.stringify(loaded.run.queue) === JSON.stringify(before.daily.maps.map(m => m.id)) && loaded.run.map === before.daily.maps[0].id
        && loaded.run.recipe?.musicalVariants?.profile === 'selected-v1' && loaded.run.recipe.musicalVariants.mode === round5PlayMode
        && Boolean(loaded.packageId && loaded.source), JSON.stringify(loaded));
      const start = (await readRun()).clock.seconds;
      must(`${J.j} today's real song clock advances`, await until(page, seconds => {
        const a = window.__integration.game.graph.audio.getClockSnapshot(); return a.playing && a.positionSeconds > seconds + .25;
      }, start, 15000));
      await sameWorld('today daily genuine playing', true); await snapshot('today-daily-playing');
      // No endWorkout, Pause/Next, seek, clock acceleration or synthetic completion.
      // Polling only observes actual natural completion across the entire daily queue.
      if (dailyVideo && !dailyFullVideo) { await sleep(20000); await stopVideo(); } // Short mode only; full mode records the unchanged natural wait.
      const settled = await page.waitForFunction(() => {
        const x = window.__integration, r = x.state.run, g = x.game;
        const row = { position: r?.position ?? null, map: r?.map.id ?? null, packageId: g.graph.content.getSnapshot().packageId ?? null,
          state: g.graph.gameplay.getSnapshot().session?.state, route: x.round5.route,
          source: g.graph.audio.getSource()?.id ?? null,
          nativeStartupPending: g.graph.audio.getStatus().nativeStartupPending ?? null,
          clock: { playing: g.graph.audio.getClockSnapshot().playing, seconds: g.graph.audio.getClockSnapshot().positionSeconds },
          preparation: r?.preparation ? { status: r.preparation.status, phase: r.preparation.phase } : null };
        const rows = window.__todayDailyLoadingStates ??= [];
        const bucket = row.clock.seconds < 3 ? 0.25 : 10;
        const signature = JSON.stringify({ ...row, clock: { ...row.clock, seconds: Math.floor(row.clock.seconds / bucket) * bucket } });
        if (rows.at(-1)?.signature !== signature && rows.length < 1000) {
          rows.push({ pageTimeMs: performance.now(), signature, ...row });
          if (row.state === 'playing' && row.clock.playing && !rows.some(p => p !== rows.at(-1) && p.position === row.position && p.still)) {
            try { window.__featureProofMedia?.still(`daily-song-${row.position}-${row.map}`); rows.at(-1).still = true; } catch {}
          }
        }
        // A known native preparation error is terminal for THIS observation, not
        // successful completion. Preserve it below and fail the full-run assertion.
        return r?.preparation?.status === 'error' || g.graph.gameplay.getSnapshot().session?.state === 'paused_manual'
          || (!r && x.round5.route === 'results' && window.__todayDailyEvents.some(e => e.type === 'aerobeat-integration-run-end'));
      }, null, { timeout: dailyCompletionTimeout, polling: 1000 }).then(() => true, error => { evidence.completionWaitError = String(error); return false; });
      if (dailyFullVideo) {
        evidence.videoStoppedBeforeNaturalEnd = await ev(() => window.__featureProofMedia.stopped);
        await stopVideo();
      }
      const result = await readRun(); evidence.observations.push({ label: 'completion-or-native-error', ...result });
      evidence.events = await ev(() => window.__todayDailyEvents);
      const ended = evidence.events.find(e => e.type === 'aerobeat-integration-run-end');
      must(`${J.j} EVERY exact daily song genuinely completes, not explicit Exit`, settled && !result.run && result.result?.end === 'completed'
        && ended?.end === 'completed' && ended.playlist === served.id && ended.songs.length === before.daily.maps.length
        && ended.songs.every((s, i) => s.end === 'completed' && s.map === before.daily.maps[i].id)
        && evidence.events.filter(e => e.type === 'aerobeat-integration-song-end').length === before.daily.maps.length, JSON.stringify({ result, ended }));
      if (dailyFullVideo) {
        evidence.playbackSamples = await ev(() => window.__todayDailyLoadingStates ?? []);
        must(`${J.j} all four natural songs have package/source and advancing actual clocks`, before.daily.maps.every((map, position) => {
          const rows = evidence.playbackSamples.filter(r => r.position === position && r.map === map.id && r.state === 'playing' && r.clock?.playing && r.packageId && r.source);
          return rows.some((r, i) => rows.slice(i + 1).some(s => s.packageId === r.packageId && s.source === r.source && s.clock.seconds > r.clock.seconds + .25));
        }));
        must(`${J.j} full natural Daily actual XR video reaches completion without capture expiry`, !evidence.videoStoppedBeforeNaturalEnd
          && evidence.media[0]?.ok && evidence.media[0]?.delivery?.seekable && evidence.media[0]?.frames > 0);
      }
      await sameWorld('today completed Results'); await snapshot('today-daily-completed-results');
      await select('results-home');
      must(`${J.j} actual completed Results Home never reopens calibration`, await route('home'));
      await sleep(1500);
      const home = await readRun(); evidence.observations.push({ label: 'completed-results-home', ...home });
      must(`${J.j} Home remains native Home with stopped audio and original XR`, home.route === 'home' && home.mode === 'menu' && !home.run
        && !home.clock.playing && home.xr.active && home.xr.ends === before.xr.ends
        && JSON.stringify(home.xr.requests) === JSON.stringify(before.xr.requests), JSON.stringify(home));
      await sameWorld('today completed final Home'); await snapshot('today-daily-home-return');
      // Only AFTER the original natural-completion/Home guard passes: recoverable
      // host navigation through actual native holds. menu.screen is NOT the host route.
      evidence.navigation = [];
      const navigation = [
        ['v2-nav-library', 'library', ['library-v2-panel', 'library-row-0', 'v2-nav-settings']],
        ['v2-nav-settings', 'settings', ['settings-v2-panel', 'v2-settings-theme', 'v2-nav-library']],
        ['v2-nav-library', 'library', ['library-v2-panel', 'library-row-0', 'v2-nav-search']],
        ['v2-nav-search', 'search', ['search-filters', 'search-field', 'v2-nav-library']],
        ['v2-nav-library', 'library', ['library-v2-panel', 'library-row-0', 'back']],
        ['back', 'home', [dailyTarget.key, 'v2-nav-library']],
      ];
      for (const [key, destination, parts] of navigation) {
        await select(key);
        must(`${J.j} completed daily native ${key} opens real ${destination}`, await route(destination));
        const ready = [];
        for (const part of parts) ready.push({ key: part, id: (await target(part)).id });
        const state = await readRun();
        evidence.navigation.push({ key, destination, ready, ...state });
        await sameWorld(`completed daily navigation ${destination}`);
        if (destination === 'library') await snapshot(`today-daily-post-home-library-${evidence.navigation.length}`);
      }
      const navigatedHome = await readRun(); evidence.observations.push({ label: 'completed-results-navigation-home', ...navigatedHome });
      must(`${J.j} all native post-results navigation preserves stopped Home and ONE original XR`, navigatedHome.route === 'home'
        && navigatedHome.mode === 'menu' && !navigatedHome.run && !navigatedHome.clock.playing && navigatedHome.xr.active
        && navigatedHome.xr.requests.length === 1 && navigatedHome.xr.ends === 0
        && JSON.stringify(navigatedHome.xr.requests) === JSON.stringify(before.xr.requests), JSON.stringify(navigatedHome));
      noErrors(J, `today-${todayDaily}-${workoutAccount.kind}`);
    } finally {
      await stopVideo().catch(error => { evidence.mediaError = String(error); });
      evidence.lastState = await readRun().catch(() => null);
      evidence.loadingStates = await ev(() => window.__todayDailyLoadingStates ?? []).catch(() => []);
      page.off('console', observeDailyFailure);
      evidence.nativeAudioFacts = await ev(async () => {
        await window.__todayNativeAudioObservation?.stop();
        return window.__todayNativeAudioFacts ?? [];
      }).catch(() => []);
      evidence.nativeTransitions = await ev(() => {
        const o = window.__vrSmokeResumeBoundary; o?.dispose();
        return o ? { events: o.events, truncated: o.truncated, error: o.error } : null;
      }).catch(() => null);
      await Promise.allSettled([...J.dailyPending]);
      evidence.network = J.dailyNetwork;
      evidence.authoringWorkerCount = J.authoringWorkers.length;
      writeFileSync(path.join(outDir, `${prefix}-today-${todayDaily}.json`), JSON.stringify(evidence, null, 2));
    }
  };
  try {
    if (!vrMode) {
      const cdp = await browser.newBrowserCDPSession();
      try {
        const { arguments: args } = await cdp.send('Browser.getBrowserCommandLine');
        // Pico can serve/control a Spark browser: compare its real fixture path,
        // not the copied client's path. All three actual Chrome guards remain required.
        const browserY4m = process.env.AEROBEAT_E2E_BROWSER_WS ? process.env.AEROBEAT_E2E_BROWSER_CAMERA_Y4M ?? y4m : y4m;
        cameraLaunch = { fakeDevice: args.includes('--use-fake-device-for-media-stream'),
          fakePermission: args.includes('--use-fake-ui-for-media-stream'), recordedFile: args.includes(`--use-file-for-fake-video-capture=${browserY4m}`) };
      } finally { await cdp.detach(); }
      must(`${J.j} actual browser uses recorded fake camera, never a physical fallback`, Object.values(cameraLaunch).every(Boolean), JSON.stringify(cameraLaunch));
    }
    await page.addInitScript(() => {
      window.__round5ClickEvents = [];
      for (const type of ['pointermove', 'pointerdown', 'pointerup']) addEventListener(type, (e) => {
        if (window.__round5ClickEvents.length < 500) window.__round5ClickEvents.push({
          kind: `actual-${type}`, ms: Math.round(performance.now()), epochMs: Date.now(), trusted: e.isTrusted,
          x: e.clientX, y: e.clientY, buttons: e.buttons, pointerType: e.pointerType,
          route: window.__integration?.round5?.route ?? null,
        });
      }, true);
      addEventListener('click', (e) => {
        const x = window.__integration, canvas = x?.menu.app.graphicsDevice.canvas;
        const part = [...(x?.round5.kit?.items ?? [])].find((p) => p.key === window.__round5DiagnosticKey && p.alive && !p.removing);
        const pack = () => part ? { id: part.id, show: part.show, want: part.want, hidden: part.hidden, disabled: part.disabled, removing: part.removing, flash: part.flash, live: part.target?.live, blocked: part.target?.blocked,
          menuMoving: Boolean(x?.menu.moving) } : null;
        const event = { kind: 'actual-click', ms: Math.round(performance.now()), trusted: e.isTrusted, x: e.clientX, y: e.clientY,
          targetTags: e.composedPath().filter((n) => n.tagName).slice(0, 5).map((n) => n.tagName),
          nativeCanvas: e.composedPath().includes(canvas), rects: window.__round5DiagnosticRects ?? [], before: pack() };
        window.__round5ClickEvents.push(event);
        if (event.nativeCanvas) window.__round5RayObservation?.record('click', null, e);
        queueMicrotask(() => { event.afterCaptureMicrotask = pack(); });
        requestAnimationFrame(() => { event.nextFrame = pack(); });
      }, true);
    });
    if (nativeBriefMenu) { J.briefRequests = []; page.on('request', request => { const u = new URL(request.url()); if (/^https?:$/u.test(u.protocol)) J.briefRequests.push({ method: request.method(), origin: u.origin, path: u.pathname }); }); }
    const response = await page.goto(url, { waitUntil: 'load', timeout: 90000 });
    must(`${J.j} actual built page initializes at Setup`, response?.ok() === true && await until(page, () => Boolean(window.__integration?.round5?.kit && window.__integration.game.graph), null, 90000) && await route('setup'));
    if (vrSmoke) {
      // Collection already began before navigation; allow the real kit its first render,
      // without discarding any native frames that preceded it.
      await until(page, () => window.__round5Boot?.frames.some(row => row.kit && row.canvasVisible && row.route === 'setup'), null, 10000);
      const boot = await saveBoot();
      must(`${J.j} first rendered frames contain no legacy canvas or DOM UI`, boot.pass, boot.problems.join('; '));
    }
    const initial = await probe('initial');
    must(`${J.j} fresh actual guest, no pre-Home calibration or fabricated readiness`, initial.guest && initial.mode === 'menu' && !initial.camera.session && initial.session !== 'calibrating');
    buildInfo ??= await ev(() => window.__integration.build);
    world = await page.evaluateHandle(() => { const x = window.__integration, m = x.menu; return { app: m.app, camera: m.context.camera, rig: m.rig, root: m.app.root, theme: m.theme, game: x.game }; });
    // Observe actual hands/runtime state in both modes. Flat auth4 lost its transient dwell/retirement history.
    // Passive observation never drives input or replaces callbacks; the attempt latch records native dwell.
    installNativeObservation = async () => {
    await ev(() => {
      const events = [], x = window.__integration;
      let last = '', lastAt = -Infinity, frames = 0, lastConsumed = null, arm = null, rayReady = null, rayPress = null, clickPress = null, offGameplay = null;
      // Constant-space attempt latch continues after the diagnostic history reaches its cap.
      const observation = { events, attempt: null, dispose: null,
        // Only discrete input/consumption events and explicit driver read checks.
        // Keep one bounded attempt after the frame-history cap, never full snapshots.
        record(kind, current = null, event = null) {
          const attempt = observation.attempt;
          if (!attempt) return;
          const g = x.game?.graph?.gameplay?.getSnapshot();
          const p = [...x.round5.kit.items].find((p) => p.id === attempt.id);
          const native = x.menu.hands.targets.find(t => t.name === attempt.id), state = observation.state;
          const calibration = x.game?.getBodyCalibrationSnapshot?.();
          const entry = { kind, ms: performance.now(), epochMs: Date.now(), route: x.round5.route,
            consumed: attempt.consumed, input: attempt.input ?? null, session: g?.session?.state ?? null,
            countdown: { state: g?.countdown?.state ?? null, value: g?.countdown?.value ?? null },
            label: p?.label ?? null, disabled: p?.disabled ?? null, removing: p?.removing ?? null,
            flash: p?.flash ?? null, hovered: x.menu.hands.targets.some((t) => t.name === attempt.id && t.hovered),
            nativeTarget: { present: Boolean(native), disabled: native?.disabled ?? null, live: p?.target?.live ?? null, blocked: p?.target?.blocked ?? null },
            currentHold: { rayPressed: current ? current.ray?.pressed ?? null : state?.ray?.pressed ?? null,
              consumedTargetId: current ? current.consumed?.name ?? null : state?.consumed ?? null,
              armingTargetId: current ? current.arming?.target.name ?? null : state?.arming?.id ?? null },
            startGuards: { mode: x.state?.mode ?? null, run: Boolean(x.state?.run), menuStarting: x.game?.menuStarting ?? null,
              pendingSessionAction: x.game?.pendingSessionAction === undefined ? null : Boolean(x.game.pendingSessionAction),
              sessionStartRequested: x.game?.sessionStartRequested ?? null,
              workoutModifiersLocked: x.game?.getWorkoutModifiersSnapshot?.()?.locked ?? null },
            calibration: calibration ? { source: calibration.source, status: calibration.status, fresh: calibration.fresh, tracking: calibration.tracking } : null,
            unavailable: ['view.loading', 'vertical.busy', 'calibrationUi.busy', 'calibrationUi.complete'] };
          if (kind === 'click') {
            // Capture only the real trusted DOM dispatch. The native callback's
            // synchronous onState emission, not this capture, proves selection.
            clickPress = null;
            const canvas = x.menu.app.graphicsDevice.canvas;
            const trusted = event?.isTrusted === true, nativeCanvas = Boolean(event?.composedPath().includes(canvas));
            const part = p ? { id: p.id, live: p.target?.live, blocked: p.target?.blocked,
              show: p.show, want: p.want, hidden: Boolean(p.hidden), disabled: Boolean(p.disabled), removing: p.removing } : null;
            events.push({ kind, ms: Math.round(entry.ms), frame: frames, route: entry.route, trusted, nativeCanvas,
              consumed: state?.consumed ?? null, part });
            if (events.length > 500) events.shift();
            if (trusted && nativeCanvas && entry.ms >= attempt.startedAt && !state?.consumed
              && p?.alive && native && !native.disabled && part.live === true && part.blocked === false
              && part.disabled === false && part.hidden === false && !part.removing && part.show >= 0.99 && part.want === 1) {
              clickPress = { attempt, id: attempt.id, startedAt: attempt.startedAt, at: entry.ms, event };
            }
          }
          if (kind === 'last-read') attempt.lastRead = entry;
          else if (kind === 'native-consumption-state') attempt.nativeConsumption = entry;
          else if (kind === 'native-ray-release') attempt.nativeRelease = entry;
          else {
            const timeline = attempt.timeline ??= [];
            timeline.push(entry); if (timeline.length > 8) timeline.shift();
          }
          return entry;
        } };
      const off = x.menu.hands.onState((s) => {
        frames++;
        window.__round5DiagnosticRects = s.rects.map(([t, r]) => ({ name: t.name, ...r }));
        const id = s.consumed?.name ?? s.arming?.target.name ?? s.hover[0]?.name;
        const p = [...x.round5.kit.items].find((p) => p.id === id);
        const consumed = s.consumed?.name ?? null, attempt = observation.attempt;
        const previousRayPressed = observation.state?.ray?.pressed;
        // Preserve native consumption even when logical disabled prevents the
        // existing eligible-attempt latch from accepting it. Observation ONLY.
        if (consumed && consumed !== lastConsumed) observation.record('native-consumption-state', s);
        // Immediate native activation has no dwell arm. Bind one real press edge
        // to this attempt's eligible released hover, before its action retires the part.
        if (s.ray?.pressed !== true) rayPress = null;
        if (s.ray?.pressed === true && previousRayPressed === false) {
          rayPress = rayReady && attempt && rayReady.attempt === attempt && rayReady.startedAt === attempt.startedAt
            && rayReady.id === attempt.id && rayReady.at >= attempt.startedAt ? rayReady : null;
        }
        // Ray keeps priority. Tracked wrists alone are not a mouse gesture;
        // a trusted click is a separate, synchronous native selection path.
        if (clickPress?.event.currentTarget === null) clickPress = null;
        const immediateClick = !s.ray && consumed !== lastConsumed && clickPress && attempt && clickPress.attempt === attempt
          && clickPress.event.currentTarget === x.menu.app.graphicsDevice.canvas
          && clickPress.id === consumed && clickPress.startedAt === attempt.startedAt && clickPress.at >= attempt.startedAt;
        const input = s.ray ? (s.ray.pressed ? 'ray' : null) : immediateClick ? 'mouse' : s.tracked ? null : 'mouse';
        const immediateRay = input === 'ray' && rayPress && attempt && rayPress.attempt === attempt && rayPress.id === consumed
          && rayPress.startedAt === attempt?.startedAt;
        if (consumed && consumed !== lastConsumed && attempt?.id === consumed && input
          && (immediateRay || immediateClick || (arm?.id === consumed && arm.startedAt >= attempt.startedAt && arm.eligible && arm.input === input))) {
          offGameplay?.(); offGameplay = null;
          attempt.consumed = true; attempt.input = input; attempt.clicked = Boolean(immediateClick);
          const entry = observation.record('consume', s);
          if (p?.key === 'between-pause' && entry.route === 'between' && entry.label === 'Resume'
            && entry.session === 'paused_manual' && entry.ms >= attempt.startedAt) {
            const id = attempt.id, startedAt = attempt.startedAt, consumedInput = input;
            let signature = JSON.stringify([entry.session, entry.countdown.state, entry.countdown.value]);
            // Observe asynchronous Resume publications, not another input or full snapshot poll.
            offGameplay = x.game.graph.gameplay.subscribe((snapshot) => {
              if (observation.attempt !== attempt || attempt.id !== id || attempt.startedAt !== startedAt
                || attempt.consumed !== true || attempt.input !== consumedInput) {
                offGameplay?.(); offGameplay = null; return;
              }
              const ms = performance.now();
              if (ms < entry.ms || ms < startedAt) return;
              const session = snapshot?.session?.state ?? null;
              const countdown = { state: snapshot?.countdown?.state ?? null, value: snapshot?.countdown?.value ?? null };
              const next = JSON.stringify([session, countdown.state, countdown.value]);
              if (next === signature) return;
              signature = next;
              const timeline = attempt.timeline;
              timeline.push({ kind: 'gameplay-state', ms, epochMs: Date.now(), route: x.round5.route,
                consumed: true, input: consumedInput, session, countdown, nativeMs: snapshot?.session?.timestampMs ?? null });
              if (timeline.length > 8) timeline.shift();
            });
          }
        }
        // A held press cannot transfer to a later target or another consumption.
        if (consumed) { rayPress = null; clickPress = null; }
        const hoverTarget = s.hover.find(t => t?.name === attempt?.id);
        const hoverPart = [...x.round5.kit.items].find(part => part.id === hoverTarget?.name);
        rayReady = attempt && s.ray?.pressed === false && !consumed && hoverTarget && !hoverTarget.disabled
          && hoverPart?.alive && hoverPart.target?.live && !hoverPart.target.blocked && !hoverPart.disabled
          && !hoverPart.hidden && !hoverPart.removing && hoverPart.show >= 0.99 && hoverPart.want === 1
          ? { attempt, id: attempt.id, startedAt: attempt.startedAt, at: performance.now() } : null;
        lastConsumed = consumed;
        arm = s.arming ? { id: s.arming.target.name, startedAt: s.arming.startedAt, input,
          eligible: Boolean(p?.target?.live && !p.target.blocked && !p.disabled && !p.hidden && !p.removing && p.show >= 0.99 && p.want === 1) } : null;
        // Observe actual controller edges alongside native pause state.
        const xrPlay = x.menu.xr.active && ['playing', 'paused'].includes(x.round5.route);
        const buttons = xrPlay ? x.game.graph.renderer.getXrButtons?.() : null;
        const session = xrPlay ? x.game.graph.gameplay.getSnapshot().session : null;
        const state = { ray: s.ray ? { ...s.ray } : null, hover: s.hover.map((t) => t?.name ?? null),
          ...(xrPlay ? { secondary: buttons ? Boolean(buttons.left?.secondary || buttons.right?.secondary) : null,
            pauseLatched: x.game.xrPresentation?.pausePressed ?? null, pauseReason: session?.pauseReason ?? null,
            gameplay: session?.state ?? null, audio: x.game.graph.audio.getStatus().state } : {}),
          input: immediateClick ? 'click' : null,
          consumed: s.consumed?.name ?? null, arming: s.arming ? { id: s.arming.target.name, startedAt: s.arming.startedAt } : null,
          route: x.round5.route, moving: Boolean(x.menu.moving), visibility: document.visibilityState,
          xrVisibility: x.menu.app.xr?.session?.visibilityState ?? null,
          contextLost: x.menu.app.graphicsDevice.gl?.isContextLost?.() ?? null,
          part: p ? { id: p.id, live: p.target?.live, blocked: p.target?.blocked, hovered: p.target?.hovered,
            show: p.show, want: p.want, hidden: Boolean(p.hidden), disabled: p.disabled, removing: p.removing, flash: p.flash } : null };
        observation.state = state; // Latest native-only state for release readiness, even after the history cap.
        if (previousRayPressed === true && s.ray?.pressed === false) observation.record('native-ray-release', s);
        const key = JSON.stringify(state), now = performance.now();
        if (key !== last || now - lastAt >= 100) {
          events.push({ ms: Math.round(now), epochMs: Date.now(), frame: frames, ...state }); last = key; lastAt = now;
          if (events.length > 500) events.shift();
        }
      });
      observation.dispose = () => { off(); offGameplay?.(); offGameplay = null; clickPress = null; };
      window.__round5RayObservation = observation;
    });
    // Temporary read-only dispatch diagnosis: never replace callbacks or camera state.
    if (!vrMode) await ev(() => {
      const events = [], app = window.__integration.menu.app;
      let last = '', controller = null, identity = 0;
      const sample = (kind = 'state') => {
        const x = window.__integration, c = x.camera;
        if (c !== controller) { controller = c; identity++; }
        const part = [...(x.round5.kit?.items ?? [])].find((p) => p.key === 'allow-camera' && p.alive && !p.removing);
        const state = { kind, controller: identity, buttons: document.querySelectorAll('.aerobeat-camera-button').length,
          status: c?.status ?? null, busy: Boolean(c?.busy), session: Boolean(c?.session),
          video: c?.video?.readyState ?? null, allowFlash: Boolean(part?.flash > 0) };
        const key = JSON.stringify(state);
        if (key !== last && events.length < 200) { last = key; events.push({ ms: Math.round(performance.now()), ...state }); }
      };
      const offHands = window.__integration.menu.hands.onState((s) => { window.__round5DiagnosticRects = s.rects.map(([t, r]) => ({ name: t.name, ...r })); });
      const update = () => sample();
      const click = (event) => { if (event.target?.closest?.('.aerobeat-camera-button')) { sample('delegated-dom-click'); queueMicrotask(() => sample('after-dom-click')); } };
      document.addEventListener('click', click, true); app.on('update', update); sample();
      window.__round5CameraObservation = { events, dispose: () => { document.removeEventListener('click', click, true); app.off('update', update); offHands(); } };
    });
    };
    await installNativeObservation();
    await snapshot('setup');
    // The live ID can disappear during a screenshot even though the saved profile survives.
    const savedWebcamId = oldId => {
      const x = window.__integration;
      if (x.round5.route !== 'home') return false;
      const c = x.game.getBodyCalibrationSnapshot();
      if (!c.calibrationId || c.calibrationId === oldId) return false;
      const saved = JSON.parse(localStorage.getItem('aerobeat.calibration.guest.v1') ?? 'null');
      return c.source === 'webcam' && c.status === 'measured' && c.fresh === true && c.tracking === true
        && saved?.schemaVersion === 1 && c.measuredProfile?.units === 'projected_world'
        && JSON.stringify(saved.profiles?.webcam) === JSON.stringify(c.measuredProfile) && c.calibrationId;
    };
    const waitForWebcamId = oldId => page.waitForFunction(savedWebcamId, oldId, { timeout: 120000, polling: 100 })
      .then(h => h.jsonValue(), () => null);
    let previous = null;
    if (vrMode) {
      await select('setup-vr'); must(`${J.j} native SetupVR`, await route('setup-vr'));
      must(`${J.j} XR available`, await until(page, () => window.__integration.menu.xr.available));
      if (!await ev(() => window.__integration.menu.xr.active)) await select('enter-vr');
      must(`${J.j} actual IWER session entered`, await until(page, () => window.__integration.menu.xr.active));
      await ev(() => { const d = window.__xrDevice; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1); });
      // Actual supplier calibration ring before the T-pose, then measured setup below.
      // Capture native UI only; never synthesize progress or an approved fidelity verdict.
      await snapshot('setup-vr-native-ring');
      if (nativeBriefMenu) {
        await ev(() => {
          window.__briefNativeEvents = []; window.__briefPressResults = [];
          const session = window.__integration.menu.app.xr.session;
          if (!session) throw new Error('Actual PlayCanvas XRSession unavailable');
          const sourceIds = new WeakMap(); let nextSourceId = 0;
          for (const type of ['selectstart','selectend']) session.addEventListener(type, event => {
            if (!sourceIds.has(event.inputSource)) sourceIds.set(event.inputSource, ++nextSourceId);
            window.__briefNativeEvents.push({ type, ms: performance.now(), eventTimeStamp: event.timeStamp,
              sourceId: sourceIds.get(event.inputSource), handedness: event.inputSource?.handedness, route: window.__integration.round5.route });
          });
        });
        await page.evaluate(installFeatureProofMedia, { fps: 5, maxDurationMs: 120000, maxStills: 4, videoBitsPerSecond: 300000 });
      }
      await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
      await snapshot('setup-vr');
      const grip = await holdNativeCalibrationGripButtons(J);
      inputs.push(grip);
      const s = grip.held.native;
      must(`${J.j} native pre-Home controller T-pose is measured and current`,
        s.source === 'xr' && s.status === 'measured' && s.fresh === true && s.tracking === true && Boolean(s.calibrationId));
      // Initial calibration returns to Home automatically. Do not click Enter VR twice.
    } else {
      must(`${J.j} recorded camera fixture exists (no replacement pose/readiness)`, Boolean(y4m));
      await select('setup-webcam'); must(`${J.j} native Webcam presentation`, await route('setup-webcam'));
      await snapshot('webcam-tracking');
      const ready = await until(page, () => {
        const c = window.__integration.game.getBodyTrackingSnapshot();
        return c.state === 'ready' && !c.error && c.feed?.source.readyState >= 2
          && c.feed.width > 0 && c.feed.height > 0 && Number.isFinite(c.feed.frameVersion);
      }, null, 120000);
      must(`${J.j} actual native body tracking and production video frame ready`, ready);
      await snapshot('webcam-tracking-ready');
      if (cameraOnly) {
        must(`${J.j} camera-only capture remains native tracking, not Home`, await route('setup-webcam'));
        await sameWorld('camera tracking'); noErrors(J, 'camera-only'); return;
      }
      // Initial setup saves the measurement and opens Home without another click.
      await select('camera-continue');
      await page.mouse.move(1, 1);
      previous = await waitForWebcamId(null);
      must(`${J.j} native webcam T-pose is genuinely measured and current on Home with a saved Guest profile`, Boolean(previous));
    }
    must(`${J.j} native setup reaches Home with real content`, await route('home') && await until(page, () => { const c = window.__integration.content; return c?.recommended?.length >= 3 && c.recommended.every((p) => p.maps.length > 0 && p.source !== 'loading'); }, null, 90000));
    await sameWorld('Setup to Home'); if (!accountOnly) await snapshot('home');
    if (J.j === 'round5-shared-exits') {
      await checkSharedMenuExits({ page, select, snapshot, xr: vrMode });
      noErrors(J, J.j); return;
    }
    if (J.j === 'round5-first-vertical' && round5Mode === 'flat') {
      await checkSettingsThenCalibrate();
      await page.mouse.move(1, 1);
      must(`${J.j} header opens webcam measurement directly`, await route('setup-webcam'));
      await snapshot('webcam-redo-header');
      const measuredId = previous && await waitForWebcamId(previous);
      const current = await ev(() => window.__integration.game.getBodyCalibrationSnapshot().calibrationId);
      console.log(`${J.j} header webcam calibration IDs`, { previous, measuredId, current });
      must(`${J.j} header recalibration automatically returns Home with a fresh new saved measurement`,
        Boolean(measuredId) && current === measuredId);
      await snapshot('webcam-redo-header-measured');
    }
    if (nativeBriefMenu) {
      must(`${J.j} native brief remains genuine guest with zero POST`, await ev(() => !window.__integration.auth.signedIn && window.__integration.auth.athlete === null && !window.__integration.state.run) && !J.briefRequests.some(r=>r.method==='POST'), JSON.stringify(J.briefRequests));
      await select('v2-nav-library', false, null, false, null, true);
      must(`${J.j} first held press opens actual Library`, await route('library'));
      await snapshot('brief-held-library');
      await select('v2-nav-settings'); must(`${J.j} release and fresh brief press opens Settings`, await route('settings'));
      await snapshot('brief-settings');
      await select('back'); must(`${J.j} brief Back leaves Settings`, await ev(() => ['home','library'].includes(window.__integration.round5.route)));
      await snapshot('brief-back');
      must(`${J.j} no Workout, conversion worker or POST`, await ev(() => !window.__integration.state.run) && J.authoringWorkers.length === 0 && !J.briefRequests.some(r=>r.method==='POST'), JSON.stringify(J.briefRequests));
      noErrors(J, 'native-brief-menu'); return;
    }
    if (workoutOnly) {
      // This branch shares the actual first-run camera/XR setup above. No route,
      // calibration, scene, entitlement or modifier state is injected.
      const expected = workoutAccount;
      if (expected.token) await ev(token => window.__integration.setApiToken(token), expected.token);
      const account = await ev(async () => {
        const x = window.__integration, a = x.auth.athlete;
        const rights = a ? await x.auth.api.request('/v1/music') : null;
        return { signedIn: x.auth.signedIn, tier: a?.tier ?? null, roles: a?.roles ?? [], devMode: a?.devMode === true,
          ageRequired: Boolean(a?.ageRequired), handle: Boolean(a?.friends?.handle), overlay: Boolean(x.kitHost?.open),
          rights: !a || (rights?.status === 200 && Boolean(rights.body?.rightsAcceptedAt)) };
      });
      must(`${J.j} ${expected.kind} genuine server identity and completed owned setup`, account.tier === expected.tier
        && account.signedIn === Boolean(expected.token) && (!expected.role || account.roles.includes(expected.role))
        && account.devMode === Boolean(expected.role) && !account.ageRequired && !account.overlay && account.rights
        && (!expected.token || account.handle), JSON.stringify(account));
      if (vrMode && await ev(() => window.__integration.round5.route === 'setup-vr')) {
        // A fresh signed-in identity must measure its own profile, not inherit the guest's.
        await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
        must(`${J.j} current account genuinely measures native XR profile`, await until(page, () => {
          const s = window.__integration.game.getBodyCalibrationSnapshot();
          return s.source === 'xr' && s.status === 'measured' && s.fresh === true && s.tracking === true && Boolean(s.calibrationId);
        }, null, 30000));
        await select('enter-vr');
      }
      must(`${J.j} current account finishes native Setup and reaches Home`, await route('home'));
      if (beatSaverSearch) { await runBeatSaverSearch(); return; }
      if (vrThemeSmoke) { await runVrThemeSmoke(); return; }
      if (widthWorldSmoke) { await runWidthWorldSmoke(); return; }
      if (featureProof) {
        if (featureProof.scenarios.includes('preview-views')) await runReturningPrelude();
        await runFeatureProof(); return;
      }
      if (todayDaily) {
        if (returningPrelude) await runReturningPrelude();
        await runTodayDaily(); return;
      }
      await select('v2-nav-settings'); must(`${J.j} native Settings`, await route('settings'));
      await select('v2-settings-theme'); must(`${J.j} free theme browsing`, await route('themes'));
      await select('theme-row-winter-holidays');
      const themeSwitch = await target('theme-switch', true);
      must(`${J.j} theme Switch crown matches paid access`, themeSwitch.locked === !expected.paid);
      await snapshot('themes');
      if (!expected.paid) {
        const before = await ev(() => window.__integration.registry.current().id);
        await select('theme-switch', true);
        must(`${J.j} locked theme Switch cannot change real world`, await ev(id => window.__integration.registry.current().id === id, before));
        if (!themeSwitch.disabled) await expectPremium();
      }
      await select('back'); must(`${J.j} Themes Back`, await route('settings'));
      await select('back'); must(`${J.j} Settings Back`, await route('home'));
      await select('daily'); must(`${J.j} real Daily opens Preview`, await route('preview'));
      await select('preview-mode-flow');
      const settings = () => ev(() => {
        const x = window.__integration, g = x.game;
        return { mode: g.lastGameplayRulesetId, modifiers: g.getWorkoutModifiersSnapshot(),
          obstacles: g.desiredGameSetup.obstaclesEnabled, knees: g.desiredGameSetup.kneeStrikesEnabled,
          difficulty: x.round5.difficulty, run: Boolean(x.state.run) };
      });
      const choose = async key => {
        const choice = await select(key);
        if (expected.paid) must(`${J.j} paid ${key} has no Premium toast`, !await premiumVisible());
        else if (choice.locked && !choice.disabled) await expectPremium();
      };
      const baseline = await settings();
      must(`${J.j} native free Flow Workout is selectable`, !(await target('preview-workout-cta')).disabled && !(await target('preview-workout-cta')).locked);
      for (const key of ['preview-difficulty', 'preview-theme']) {
        must(`${J.j} ${key} crown matches actual access`, (await target(key)).locked === !expected.paid);
      }
      await snapshot('preview');
      // Native callbacks must refuse paid choices, not merely paint a crown.
      await choose('preview-mode-boxing');
      must(`${J.j} Boxing action respects entitlement`, (await settings()).mode === (expected.paid ? 'boxing_collider_v1' : 'flow_colliders_v1'));
      await select('preview-mode-flow');
      await choose('preview-mode-mixed');
      if (expected.paid) {
        await select('preview-workout-cta');
        must(`${J.j} unsupported Mixed is selectable but does not start an invented chart`, !(await settings()).run && await route('preview'));
        await snapshot('unsupported-mixed');
      } else must(`${J.j} locked Mixed cannot change actual Flow ruleset`, (await settings()).mode === 'flow_colliders_v1');
      await select('preview-mode-flow');
      // VR lanes are paid selections, but their generated charts are not available.
      for (const key of ['preview-mod-lane90', 'preview-mod-lane360']) {
        const before = await settings(); await choose(key);
        if (vrMode && expected.paid) {
          await select('preview-workout-cta');
          must(`${J.j} ${key} selection keeps Workout responsive without inventing charts`, !(await settings()).run && await route('preview'));
          await snapshot(`unsupported-${key}`);
          await choose(key); // Toggle back Off before testing ordinary free Flow.
        } else {
          must(`${J.j} ${key} cannot grant paid/VR settings`, JSON.stringify(await settings()) === JSON.stringify(before));
        }
      }
      for (const [key, field, active] of [['obstacles', 'noObstacles', true], ['nobombs', 'noBombs', true], ['onehanded', 'oneHanded', 'left'], ['seated', 'seated', true], ['knees', 'knees', false]]) {
        if (key === 'onehanded' || key === 'seated' || key === 'knees') await select('preview-modifiers-down');
        const before = await settings();
        await choose(`preview-mod-${key}`);
        const after = await settings(), value = field === 'knees' ? after.knees : after.modifiers[field];
        const original = field === 'knees' ? before.knees : before.modifiers[field];
        must(`${J.j} ${key} native action ${expected.paid ? 'changes actual setting' : 'cannot grant paid setting'}`, expected.paid ? value === active : value === original);
        if (expected.paid) {
          await choose(`preview-mod-${key}`);
          if (key === 'onehanded') await choose(`preview-mod-${key}`);
        }
      }
      await snapshot('modifiers');
      const restored = await settings();
      must(`${J.j} all modified choices restored before free Flow`, JSON.stringify(restored.modifiers) === JSON.stringify(baseline.modifiers) && restored.knees === baseline.knees && restored.obstacles === baseline.obstacles);
      // Preview's actual paid difficulty setter returns to Automatic after five levels.
      await choose('preview-difficulty');
      if (expected.paid) {
        must(`${J.j} paid native Fixed controls real game`, (await settings()).difficulty === 1);
        for (let n = 0; n < 5; n++) await choose('preview-difficulty');
      } else {
        must(`${J.j} locked Fixed cannot change Automatic`, (await settings()).difficulty === 'auto');
      }
      const themeChoice = () => ev(() => {
        const x = window.__integration;
        return JSON.parse(localStorage.getItem('aerobeat.playInPlaylistTheme') ?? '{}')[x.round5.playlistId] ?? null;
      });
      const beforeTheme = await themeChoice();
      await choose('preview-theme');
      must(`${J.j} Use Theme action respects actual stored choice`, expected.paid ? await themeChoice() === false : await themeChoice() === beforeTheme);
      if (expected.paid) await choose('preview-theme');
      must(`${J.j} paid probes never start workout implicitly`, !(await settings()).run);
      await snapshot('ready-flow');
      await select('preview-workout-cta');
      if (vrMode) await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
      else await waitForRun(J, 'play', 'Workout starts genuine hosted Flow');
      must(`${J.j} actual Flow reaches playing with native calibration`, await until(page, () => {
        const x = window.__integration;
        return x.game.graph.gameplay.getSnapshot().session?.state === 'playing' && x.game.lastGameplayRulesetId === 'flow_colliders_v1';
      }, null, 150000));
      const audioStart = await ev(() => window.__integration.game.graph.audio.getClockSnapshot().positionSeconds);
      must(`${J.j} genuine Flow audio is playing and advancing`, await until(page, start => {
        const audio = window.__integration.game.graph.audio;
        return audio.getStatus().state === 'playing' && audio.getClockSnapshot().playing && audio.getClockSnapshot().positionSeconds > start + .25;
      }, audioStart, 15000));
      await snapshot('playing-flow');
      await select('hud-pause');
      must(`${J.j} native Pause`, await route('paused'));
      await select(vrMode ? 'pause-exit' : 'pause-quit'); must(`${J.j} native Exit returns Results`, await route('results'));
      await snapshot('results'); noErrors(J, expected.kind); return;
    }
    if (accountOnly) {
      // Genuine server /v1/me is loaded by the existing sanctioned hook. Never
      // write athlete/tier/setup state or complete birthday/handle/rights here.
      const accountState = () => ev(() => {
        const x = window.__integration, difficulty = x.game.athleteDifficulty;
        const part = [...x.round5.kit.items].find((p) => p.key === 'opt-difficulty' && p.alive && !p.removing && !p.hidden);
        return { signedIn: x.auth.signedIn, serverTier: x.auth.athlete?.tier ?? null, authTier: x.auth.tier,
          appliedTier: x.state.athleteTier, ageRequired: Boolean(x.auth.athlete?.ageRequired), overlay: Boolean(x.kitHost?.open),
          route: x.round5.route, mode: x.state.mode, run: Boolean(x.state.run),
          session: x.game.graph.gameplay.getSnapshot().session?.state,
          difficulty: x.round5.difficulty, effectiveMode: difficulty?.mode, effectiveLevel: difficulty?.level ?? null,
          locked: part?.locked ?? null };
      });
      const applyAccount = async (tier, wantedRoute) => {
        const applied = await ev(async (token) => {
          const x = window.__integration, tier = await x.setApiToken(token);
          // The product warns (rather than throws) if its rights lookup fails.
          // Confirm the existing server fact instead of treating Home as consent.
          const { body, status } = await x.auth.api.request('/v1/music');
          return { tier, rightsAccepted: status === 200 && Boolean(body?.rightsAcceptedAt) };
        }, accountCapture[tier]);
        const stable = await route(wantedRoute), state = await accountState();
        must(`${J.j} actual server ${tier} identity applied with completed setup; no implicit Play`, stable && applied.tier === tier && applied.rightsAccepted
          && state.signedIn && state.serverTier === tier && state.authTier === tier && state.appliedTier === tier
          && !state.ageRequired && !state.overlay && state.mode === 'menu' && !state.run && state.session === 'idle', JSON.stringify(state));
        await sameWorld(`actual ${tier} identity applied`);
        return state;
      };
      await applyAccount(accountCapture.tier, 'home');
      await target('daily');
      if (accountCapture.tier === 'free') {
        must(`${J.j} signed-free Home uses actual automatic entitlement`, (await accountState()).effectiveMode === 'automatic');
        await snapshot('signed-free-home'); noErrors(J, 'signed-free-home'); return;
      }
      await select('daily'); must(`${J.j} paid native Daily opens preview without Play`, await route('preview'));
      // Registered Premium Preview, before Options or the real free-account switch.
      await snapshot('paid-preview');
      await select('options'); must(`${J.j} paid native Options opens`, await route('options'));
      must(`${J.j} paid Options begins with unlocked real Automatic`, await until(page, () => {
        const x = window.__integration, p = [...x.round5.kit.items].find((p) => p.key === 'opt-difficulty' && !p.removing);
        return x.round5.difficulty === 'auto' && x.game.athleteDifficulty.mode === 'automatic' && p?.locked === false;
      }));
      for (const [index, chart] of ['Easy', 'Normal', 'Hard', 'Expert', 'ExpertPlus'].entries()) {
        await select('opt-difficulty');
        const state = await accountState(), level = index + 1;
        must(`${J.j} genuine paid Fixed ${level} controls the actual game`, state.serverTier === 'paid' && state.appliedTier === 'paid'
          && state.difficulty === level && state.effectiveMode === 'fixed' && state.effectiveLevel === chart && state.locked === false
          && state.mode === 'menu' && !state.run && state.session === 'idle', JSON.stringify(state));
        // Approved original reference recipe is Fixed3; this is not a setter or a mock tier.
        if (level === 3) await snapshot('paid-options-fixed3');
      }
      // Account-switch entitlement downgrade uses the supplied genuine free fixture,
      // not a fabricated tier mutation or subscription/billing change.
      const downgraded = await applyAccount('free', 'options');
      must(`${J.j} real free account switch clears paid Fixed and locks the native control`, downgraded.difficulty === 'auto'
        && downgraded.effectiveMode === 'automatic' && downgraded.locked === true, JSON.stringify(downgraded));
      await select('opt-difficulty'); await expectPremium();
      const locked = await accountState();
      must(`${J.j} completed locked selection cannot restore paid Fixed or start gameplay`, locked.difficulty === 'auto'
        && locked.effectiveMode === 'automatic' && locked.mode === 'menu' && !locked.run && locked.session === 'idle', JSON.stringify(locked));
      noErrors(J, 'paid-options-and-free-switch'); return;
    }
    if (iconOnly) {
      // Settings > Icon on the real common UI: the picker opens, then the Birds and Marine
      // categories are chosen through their native rows (czdn4 approval stills).
      await select('v2-nav-settings'); must(`${J.j} native Settings opens`, await route('settings'));
      const settingVisible = () => ev(() => [...window.__integration.round5.kit.items].some((p) => p.key === 'v2-settings-icon' && p.alive && !p.removing && !p.hidden && p.show >= 0.99));
      // All rows fit on one page on desktop: scroll only while a real down control exists.
      const downExists = () => ev(() => [...window.__integration.round5.kit.items].some((p) => p.key === 'v2-settings-down' && p.alive && !p.removing && !p.hidden));
      for (let i = 0; i < 6 && !(await settingVisible()) && await downExists(); i++) { await select('v2-settings-down'); await sleep(500); }
      await select('v2-settings-icon'); must(`${J.j} native Icon picker opens`, await route('icon'));
      await snapshot('icon-open');
      // Categories scroll one row per press; Birds is category 8 and Marine 9 (index 7 and 8).
      for (let i = 0; i < 7; i++) { await select('icon-down'); await sleep(450); }
      await sleep(800);
      const categoryRow = (index) => ev((index) => {
        const rows = [...window.__integration.round5.kit.items].filter((p) => /^icon-category-\d+$/.test(p.key) && p.alive && !p.removing && !p.hidden && p.show >= 0.99)
          .sort((a, b) => b.root.getPosition().y - a.root.getPosition().y);
        return rows[index]?.key ?? null;
      }, index);
      for (const [label, index] of [['birds', 0], ['marine', 1]]) {
        const key = await categoryRow(index); must(`${J.j} ${label} category row is on screen`, Boolean(key));
        await select(key); await sleep(900);
        await snapshot(`icon-${label}`);
      }
      noErrors(J, 'settings-icon'); return;
    }
    if (settingsOnly) {
      await select('strip-settings'); must(`${J.j} native Settings opens`, await route('settings'));
      await target('settings-version', true);
      const footer = await ev(() => {
        const x = window.__integration, p = [...x.round5.kit.items].find((p) => p.key === 'settings-version' && p.alive && !p.removing && !p.hidden);
        return { readonly: typeof p?.onSelect !== 'function' && !p?.target && !x.menu.hands.targets.some((t) => t.name === p?.id),
          rendered: Boolean(p?.canvas?.width && p?.canvas?.height && p?.tex), build: x.build, x: p?.x, y: p?.y, w: p?.w, h: p?.h };
      });
      must(`${J.j} version footer is genuinely rendered and noninteractive`, footer.readonly && footer.rendered, footer);
      await snapshot('settings-version'); await sameWorld('Settings version footer');
      await select('back'); must(`${J.j} Settings Back returns Home`, await route('home'));
      must(`${J.j} footer retires on Home`, await ev(() => ![...window.__integration.round5.kit.items].some((p) => p.key === 'settings-version' && p.alive && !p.removing && !p.hidden)));
      await select('strip-settings'); must(`${J.j} Settings remounts normally`, await route('settings'));
      await target('settings-version', true); await snapshot('settings-version-remount');
      await sameWorld('Settings remount'); noErrors(J, 'settings-version'); return;
    }
    // Smoke selects an existing public recommendation through its genuine Home card.
    // No queue, package, entitlement or fixture is injected; network/provider errors stay failures.
    const recommendation = vrSmoke && flag('daily-p0') !== true && flag('aqua-track-p0') !== true;
    let homeTarget = 'foryou-recommended';
    if (!recommendation) {
      // Same actual-API identity lookup as the Daily journey; common Home has no legacy daily ring.
      const dailyTarget = await ev(() => {
        const x = window.__integration, id = x.content.playlistOfTheDay.id;
        const p = [...x.round5.kit.items].find(p => p.alive && !p.removing && !p.hidden && p.playlist?.id === id);
        return p ? { key: p.key, id: p.id, playlist: p.playlist.id, disabled: p.disabled } : null;
      });
      must(`${J.j} actual shared Home native tile matches exact API daily`, Boolean(dailyTarget?.key) && !dailyTarget.disabled, JSON.stringify(dailyTarget));
      homeTarget = dailyTarget.key;
    }
    await select(homeTarget); must(`${J.j} native card opens preview, never starts a run`, await route('preview') && (await probe('preview-open')).mode === 'menu');
    const selectedPlaylistId = await ev(() => window.__integration.round5.playlistId);
    // Flow may already be selected. A snapshot alone cannot prove a fresh press.
    const pressPreview = async (key, beforeInput = null) => {
      const part = await select(key, false, beforeInput);
      must(`${J.j} fresh native consumption of ${key}`, await ev(({ id, attemptStartedAt, input }) => {
        const a = window.__round5RayObservation?.attempt;
        return a?.id === id && Number.isFinite(attemptStartedAt) && a.startedAt === attemptStartedAt
          && a.input === input && a.consumed === true;
      }, { ...part, input: vrMode ? 'ray' : 'mouse' }));
      return part;
    };
    const modePart = await pressPreview('preview-mode-' + round5PlayMode);
    must(`${J.j} actual ${round5PlayMode} mode selected`, await until(page, ({ mode, playlist, id }) => {
      const x = window.__integration, view = x.round5.previewSnapshot;
      const part = [...x.round5.kit.items].find(p => p.id === id && p.key === 'preview-mode-' + mode);
      return Boolean(playlist && x.round5.playlistId === playlist && x.state.mode === 'menu' && !x.state.run
        && part?.alive && !part.removing && !part.hidden && !part.disabled && !part.locked
        && view?.modal === null && view.modes.filter(m => m.selected === true).length === 1
        && view.modes.some(m => m.id === mode && m.selected === true));
    }, { mode: round5PlayMode, playlist: selectedPlaylistId, id: modePart.id }));
    await snapshot('preview');
    if (!startupOnly && !vrSmoke) {
    const issueParts = (await probe('issue-affordance')).parts;
    const report = issueParts.find(p => p.key === 'preview-report'), share = issueParts.find(p => p.key === 'preview-share');
    must(`${J.j} Report is the enabled trailing playlist toolbar action`, Boolean(report && share && !report.disabled
      && (report.y > share.y || (report.y === share.y && report.x > share.x))));
    // Build the independent website expectation from only the actually selected catalog identifiers.
    const issueContext = await ev(() => {
      const x = window.__integration, p = [x.content.playlistOfTheDay, ...x.content.recommended].find((p) => p.id === x.round5.playlistId);
      if (!p) return null;
      const source = p.source === 'aerobeat-api' ? 'aerobeat' : p.source === 'beatsaver' ? 'beatsaver' : null;
      const songKeys = [...new Set(p.maps.flatMap((m) => { const provider = m.provider ?? (['beatsaver', 'aerobeat-authored'].includes(p.source) ? 'beatsaver' : null), id = m.mapId ?? m.id; return typeof id === 'string' && id && ['beatsaver', 'upload', 'youtube'].includes(provider) ? [`${provider}:${provider === 'beatsaver' ? id.toLowerCase() : id}`] : []; }))];
      return { ...(source ? { playlistId: p.id, playlistSource: source } : {}), songKeys };
    });
    must(`${J.j} Issue has genuine canonical selected identifiers`, Boolean(issueContext?.songKeys.length || issueContext?.playlistId));
    if (J.j === 'round5-first-vertical' && !vrMode) {
      must(`${J.j} Report available without dismissing Premium`, await until(page, () => {
        const x = window.__integration, parts = [...x.round5.kit.items];
        const p = parts.find((p) => p.key === 'preview-report' && p.alive && !p.removing && !p.hidden);
        const registration = x.menu.hands.targets.find((t) => t.name === p?.id);
        return !x.menu.moving && p?.show >= 0.99 && p.want === 1 && !p.disabled
          && p.target?.live === true && registration?.disabled === false && Boolean(x.menu.hands.targetsOnScreen()[p.id]);
      }));
    }
    const expectModal = async modal => must(`${J.j} same playlist Preview modal: ${modal ?? 'closed'}`,
      await until(page, ({ id, modal }) => {
        const x = window.__integration;
        return x.state.mode === 'menu' && !x.state.run && x.round5.route === 'preview'
          && x.round5.playlistId === id && x.round5.previewSnapshot?.modal === modal;
      }, { id: selectedPlaylistId, modal }));
    const openReport = async () => {
      await pressPreview('preview-report'); await expectModal('playlist-report'); await target('preview-overlay-close');
    };
    const closeReport = async () => {
      await expectModal('playlist-report'); await pressPreview('preview-overlay-close'); await expectModal(null);
      await target('preview-report');
    };
    // Use the actual list chevrons until the whole control is interactive, never a clipped row.
    const reveal = async (key, list) => {
      for (let step = 0; step < 12; step++) {
        const ready = await ev(key => [...window.__integration.round5.kit.items].some(p => p.key === key
          && p.alive && !p.removing && !p.hidden && !p.disabled && p.target?.live && p.show >= .99 && p.want === 1), key);
        if (ready) return;
        await pressPreview(list + '-down');
      }
      throw new Error(`No enabled ${key} in ${list}`);
    };
    await openReport(); await snapshot('issue'); await closeReport();
    // Diagnostics never echo an unsafe URL or unapproved query value, even on failure.
    const popupUrlDiagnostic = (href) => {
      const allowed = ['category', 'playlistId', 'playlistSource', 'songKey'];
      try {
        const u = new URL(href), entries = [...u.searchParams];
        const approvedValue = ([key, value]) => key === 'category' ? ['offensive', 'broken', 'copyright', 'other'].includes(value)
          : key === 'playlistId' ? Boolean(issueContext.playlistId) && value === issueContext.playlistId
          : key === 'playlistSource' ? ['aerobeat', 'beatsaver'].includes(value) && value === issueContext.playlistSource
          : key === 'songKey' && issueContext.songKeys.includes(value);
        const safe = u.origin === 'https://www.aerobeat-workouts.com' && !u.username && !u.password && !u.hash
          && ['/help/report/', '/help/copyright/'].includes(u.pathname) && entries.every(approvedValue);
        return safe ? { href: u.href } : { redacted: true, queryKeys: entries.map(([key]) => allowed.includes(key) ? key : '[unapproved]') };
      } catch { return { redacted: true, queryKeys: [] }; }
    };
    // In VR a report choice opens the website and ends VR so the form is visible (5x2lj).
    // Flat covers every category; VR checks one, then re-enters VR and returns to Preview.
    for (const category of vrMode ? ['offensive'] : ['offensive', 'broken', 'copyright', 'other']) {
      await openReport();
      await reveal('preview-report-option-' + category, 'preview-report-options');
      const beforeUrl = page.url();
      let popupPromise;
      const diagnostic = {};
      const reportPart = await select('preview-report-option-' + category, false, (p) => {
        // First page AFTER this actual input boundary; never scan for a matching later page.
        diagnostic.boundaryObservedAtEpochMs = Date.now();
        diagnostic.nativeAttempt = { id: p.id, startedAt: p.attemptStartedAt };
        popupPromise = J.context.waitForEvent('page', { timeout: 15000 }).then((popup) => {
          // Driver observation times, NOT browser creation/navigation timestamps.
          diagnostic.pageEventObservedAtEpochMs = Date.now();
          diagnostic.initialUrl = { observedAtEpochMs: Date.now(), ...popupUrlDiagnostic(popup.url()) };
          return { popup, error: null };
        }, (error) => ({ popup: null, error }));
     }, false, null, false, vrMode);
      const opened = await popupPromise;
      if (opened.error) throw opened.error;
      const popup = opened.popup;
      try {
        await popup.waitForURL((u) => u.protocol === 'https:' && u.hostname === 'www.aerobeat-workouts.com', { timeout: 20000 });
        await popup.waitForLoadState('domcontentloaded', { timeout: 30000 });
        const expected = new URL(category === 'copyright' ? '/help/copyright/' : '/help/report/', 'https://www.aerobeat-workouts.com');
        expected.searchParams.set('category', category);
        if (issueContext.playlistId) { expected.searchParams.set('playlistId', issueContext.playlistId); expected.searchParams.set('playlistSource', issueContext.playlistSource); }
        for (const key of issueContext.songKeys) expected.searchParams.append('songKey', key);
        const actual = new URL(popup.url());
        diagnostic.expected = popupUrlDiagnostic(expected.href);
        diagnostic.actual = { observedAtEpochMs: Date.now(), ...popupUrlDiagnostic(actual.href) };
        diagnostic.nativeWitness = await ev(() => {
          const o = window.__round5RayObservation;
          const consumed = o?.events.findLast((e) => e.consumed);
          return { observedAtMs: performance.now(), attemptId: o?.attempt?.id ?? null,
            attemptStartedAt: o?.attempt?.startedAt ?? null, attemptConsumed: o?.attempt?.consumed ?? false,
            currentConsumedId: o?.state?.consumed ?? null,
            lastConsumed: consumed ? { id: consumed.consumed, ms: consumed.ms, frame: consumed.frame } : null };
        });
        const noOpener = await popup.evaluate(() => window.opener === null);
        const allowed = ['category', 'playlistId', 'playlistSource', 'songKey'];
        const safe = [...actual.searchParams.keys()].every((key) => allowed.includes(key)) && !actual.hash && !actual.username && !actual.password;
        const witness = diagnostic.nativeWitness, attempt = diagnostic.nativeAttempt;
        const consumed = vrMode ? reportPart.id === attempt.id && await ev(() => !window.__integration.menu.xr.active)
          : witness.attemptConsumed === true && witness.attemptId === attempt.id
          && Number.isFinite(attempt.startedAt) && witness.attemptStartedAt === attempt.startedAt;
        const check = { category, consumed, correctCanonicalUrl: actual.href === expected.href, noOpener, safeAllowlist: safe, gameStayed: page.url() === beforeUrl };
        popupChecks.push({ ...check, diagnostic });
        must(`${J.j} ${category} opens actual canonical website in isolated tab; no token/form submission`, Object.values(check).slice(1).every(Boolean), JSON.stringify({ ...check, diagnostic }));
      } finally { await popup.close(); }
      if (vrMode) {
        // Back in the headset: the header headset control (a trusted flat click) re-enters VR.
        await snapshot('issue-form-vr-exited');
        // Leaving VR may rebuild the flat menu in the playlist's world; re-baseline like any flat theme change.
        await sameWorld('report form VR exit', true);
        await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
        await select('v2-utility-mode');
        must(`${J.j} VR re-entered after the report form`, await until(page, () => window.__integration.menu.xr.active, null, 30000));
        if (await route('setup-vr', 8000)) await select('enter-vr');
        must(`${J.j} re-entered VR returns Home`, await route('home', 30000));
        await select(homeTarget); must(`${J.j} same playlist Preview after re-entry`, await route('preview')
          && await ev(id => window.__integration.round5.playlistId === id, selectedPlaylistId));
        // A new XR session may apply the playlist's world; later steps require that one world.
        console.log(`OBS ${J.j} VR re-entry world ${await ev(() => window.__integration.menu.theme?.id)}; world re-baselined`);
        // The website handoff ended one XR session by design; later checks count from the re-entered session.
        await ev(() => { const r = window.__xrRec; r.calls.splice(0, r.calls.length - 1); r.ends = 0; });
        world = await page.evaluateHandle(({ baseline }) => { const m = window.__integration.menu; return { app: m.app, camera: m.context.camera, rig: m.rig, root: m.app.root, theme: m.theme, game: baseline.game }; }, { baseline: world });
        continue;
      }
      // A website handoff leaves the nested Report chooser on the Preview route.
      await closeReport();
    }
    // Manual difficulty and accessibility are free. Only Workout applies Preview choices.
    const options = () => ev(() => {
      const x = window.__integration;
      return { difficulty: x.round5.difficulty, modifiers: x.round5.previewSnapshot.modifiers,
        obstacles: x.game.desiredGameSetup.obstaclesEnabled, guest: !x.auth.athlete };
    });
    const baseline = await options();
    must(`${J.j} guest starts Automatic with obstacles`, baseline.guest && baseline.difficulty === 'auto'
      && baseline.obstacles === true && baseline.modifiers.find(m => m.id === 'noObstacles')?.selected === false);
    await snapshot('options');
    for (const level of [1, 2, 3, 4, 5, 'auto']) {
      const chooser = await pressPreview('preview-difficulty');
      const choice = await pressPreview(`aerobeat-${level === 'auto' ? 0 : level}`);
      must(`${J.j} free difficulty selects ${level}`, !chooser.locked && !choice.locked
        && (await options()).difficulty === level && !await premiumVisible());
    }
    await pressPreview('preview-difficulty');
    // Scroll only when the BeatSaver levels start below the first page.
    const chartsBelow = await ev(() => { const p = [...window.__integration.round5.kit.items].find(i => i.key === 'beatsaver-2' && i.alive && !i.removing); return !p || p.hidden || p.target?.live === false; });
    if (!vrMode && chartsBelow) await pressPreview('preview-difficulty-options-down');
    await target('beatsaver-2', true);
    const beforeCharts = await probe('before-charts');
    const charts = await select('beatsaver-2', true);
    // A webcam click can share the last pre-click frame. Let one complete render
    // pass before taking the endpoint; keep the input and consumption checks strict.
    if (!vrMode) await ev(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));
    const afterCharts = await probe('after-charts');
    must(`${J.j} disabled provider charts cannot consume or change Auto options`, charts.disabled
      && [beforeCharts, afterCharts].every(s => s.parts.some(p => p.id === charts.id && p.disabled) && s.route === 'preview')
      && await ev(({ id, attemptStartedAt, first, last }) => {
        const { attempt: a, events } = window.__round5RayObservation;
        const start = events.findIndex(e => e.frame === first), end = events.findIndex(e => e.frame === last);
        const input = a.timeline.find(e => ['click', 'touch', 'trigger-press'].includes(e.kind));
        return a.id === id && a.startedAt === attemptStartedAt && a.consumed === false && start >= 0 && end > start
          && input && events[end].ms >= Math.round(input.ms)
          && events.slice(start, end + 1).every(e => e.route === 'preview' && e.consumed !== id
            && (!e.consumed || e.consumed === events[start].consumed))
          && a.timeline.every(e => e.ms >= attemptStartedAt && e.disabled === true && e.route === 'preview' && e.consumed === false);
      }, { ...charts, first: beforeCharts.nativeFrame, last: afterCharts.nativeFrame })
      && !await premiumVisible() && JSON.stringify(await options()) === JSON.stringify(baseline));
    await pressPreview('difficulty-back');
    for (const [id, values] of [['oneHanded', ['left', 'right', 'off']], ['seated', [true, false]]]) {
      for (const value of values) {
        const choice = await pressPreview('preview-mod-' + id);
        const row = (await options()).modifiers.find(m => m.id === id);
        must(`${J.j} free ${id} changes to ${value}`, !choice.locked && !await premiumVisible()
          && (id === 'oneHanded' ? row.hand === value && row.selected === (value !== 'off') : row.selected === value));
        if (value === true) await snapshot('options-seated');
      }
    }
    await reveal('preview-mod-noObstacles', 'preview-workout');
    const locked = await target('preview-mod-noObstacles');
    must(`${J.j} guest No obstacles really is locked`, locked.locked);
    if (!vrMode && round5Input === 'mouse') { await page.mouse.move(locked.x, locked.y); await sleep(250); }
    await probe('before-premium');
    must(`${J.j} top bar visible before actual selection`, await ev(menuToastMatches, null));
    await pressPreview('preview-mod-noObstacles'); await expectPremium(); await snapshot('premium');
    await target('preview-workout-cta'); await expectModal(null);
    must(`${J.j} top bar returns without dismissal`, await until(page, menuToastMatches, null, 6500));
    must(`${J.j} no paid grant, all choices restored, no implicit Play`, !await premiumVisible()
      && JSON.stringify(await options()) === JSON.stringify(baseline));
    }
    await sameWorld(startupOnly ? 'startup preview' : 'preview/options/Issue return');
    let map = await ev(() => { const x = window.__integration, p = [x.content.playlistOfTheDay, ...x.content.recommended].find((p) => p.id === x.round5.playlistId); return p.maps[0].id; });
    if (flag('daily-p0') === true) {
      await ev(() => {
        const x = window.__integration;
        const pack = () => ({ mode: x.state.mode, run: x.state.run && { map: x.state.run.map?.id, position: x.state.run.position, songs: x.state.run.songs, hostedStarted: x.state.run.hostedStarted }, session: x.game.graph.gameplay.getSnapshot().session, audio: x.game.graph.audio.getClockSnapshot(), error: x.game.lastError?.message });
        console.log('DAILY-P0-SELECTED', JSON.stringify({ daily: x.content.playlistOfTheDay, state: pack() }));
        for (const name of ['aerobeat-hosted-play-end', 'aerobeat-integration-song-end', 'aerobeat-integration-run-end']) window.addEventListener(name, e => console.log('DAILY-P0-EVENT', name, JSON.stringify({ detail: e.detail, state: pack() })));
        setInterval(() => console.log('DAILY-P0-STATE', JSON.stringify(pack())), 2000);
      });
    }
    await pressPreview('preview-workout-cta');
    if (vrSmoke) {
      // Existing saved native setup may go straight to countdown; never demand another calibration.
      await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
    } else if (vrMode) {
      await grips([-0.2, 1, -0.2], [0.2, 1, -0.2]);
      // Setup already measured this session. A retained profile must yield a real committed countdown.
      must(`${J.j} hosted VR shows calibration or uses measured setup`, await until(page, () => {
        const g = window.__integration.game, s = g.graph.gameplay.getSnapshot().session, xr = g.graph.renderer.describe().xr;
        return Boolean(g.hostedVr && xr.presenting && ((s?.state === 'calibrating' && xr.hud.lines.join(' ').includes('T-pose'))
          || (s?.state === 'countdown' && g.xrPresentation?.bodyMetricsProfile && s.calibrationId && s.calibrationId === g.xrPresentation.playCalibrationId)));
      }, null, 150000));
      await snapshot('calibration'); await sameWorld('VR hosted calibration', true);
      await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
      must(`${J.j} IWER T-pose reaches real countdown`, await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'countdown', null, 10000));
      await grips([-0.25, 1.3, -0.4], [0.25, 1.3, -0.4]);
    } else {
      await waitForRun(J, 'play', 'explicit Play imports actual map and starts hosted Play');
      must(`${J.j} real Play-time calibration is visible or already committed`, await until(page, () => {
        const g = window.__integration.game, { session, safety } = g.graph.gameplay.getSnapshot();
        if (['countdown', 'playing'].includes(session?.state)) return Boolean(session.calibrationId && safety?.ready === true && safety.freshCalibrationRequired === false);
        return session?.state === 'calibrating' && [...g.shadowRoot.querySelectorAll('.play-calibration-checklist, .transient-cue')].some((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return !e.hidden && r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility === 'visible'; });
      }, null, 30000));
      await snapshot('calibration');
      must(`${J.j} actual game camera CV runs after camera handoff`, await until(page, () => window.__integration.game.graph.cv.getStatus().poseFrameCount > 3, null, 120000));
    }
    if (J.j === 'round5-first-vertical' && round5Mode === 'flat') {
      must(`${J.j} hosted webcam reaches countdown`, await until(page, () => {
        const x = window.__integration, gameplay = x.game.graph.gameplay.getSnapshot();
        return gameplay.session.state === 'countdown' && gameplay.countdown?.reason === 'initial_start'
          && [3, 2, 1].includes(gameplay.countdown.value) && x.round5.route === 'paused'
          && [...x.round5.kit.items].some(i => i.key === 'resume-countdown' && i.alive && !i.removing && !i.hidden && i.root.enabled && i.show >= .99);
      }, null, 30000));
      const cue = await ev(() => {
        const g = window.__integration.game, node = g.shadowRoot.querySelector('[data-role="transient-cue"]');
        return { hidden: node?.hidden, text: node?.textContent, count: g.graph.gameplay.getSnapshot().countdown?.value };
      });
      await snapshot('webcam-countdown');
      must(`${J.j} common countdown without prototype overlay`, cue.count > 0 && cue.hidden && !cue.text, JSON.stringify(cue));
    }
    must(`${J.j} actual calibration reaches playing (never forced ready)`, await until(page, mode => {
      const g = window.__integration.game, { session, safety } = g.graph.gameplay.getSnapshot();
      return Boolean(session?.state === 'playing' && session.calibrationId && safety?.ready === true && safety.freshCalibrationRequired === false
        && g.lastGameplayRulesetId === (mode === 'boxing' ? 'boxing_collider_v1' : 'flow_colliders_v1'));
    }, round5PlayMode, 120000));
    if (vrSmoke) {
      // First raw rendered frame: no sameWorld/probe/angular RPC before this early V6 candidate.
      const { canvasPng, leftEyePng, ...entry } = await ev(async () => {
        const frame = await window.__captureVrSmokeFrame(), g = window.__integration.game, r = g.graph.renderer;
        const prepared = g.presentedAuthoredTransitions?.timeline, rendered = r.transitionCueTimeline;
        const initialFlow = timeline => timeline ? timeline.cues.some(c => c.kind === 'flow' && c.startMs === 0 && c.endMs > 0) : null;
        return { ...frame, nativeCue: { audioSecondsAfterReadback: g.graph.audio.getClockSnapshot().positionSeconds,
          session: g.graph.gameplay.getSnapshot().session?.state, preparedCueCount: prepared?.cues.length ?? null,
          preparedInitialFlow: initialFlow(prepared), rendererCueCount: rendered?.cues.length ?? null,
          rendererInitialFlow: initialFlow(rendered), signEnabled: r.transitionSign?.root.enabled ?? false,
          activeKind: r.transitionSign?.active?.cue.kind ?? null, activePhase: r.transitionSign?.active?.phase ?? null } };
      });
      writeFileSync(path.join(outDir, `${prefix}-playing-entry-canvas.png`), Buffer.from(canvasPng.split(',')[1], 'base64'));
      writeFileSync(path.join(outDir, `${prefix}-playing-entry-left-eye.png`), Buffer.from(leftEyePng.split(',')[1], 'base64'));
      writeFileSync(path.join(outDir, `${prefix}-playing-entry-frame.json`), JSON.stringify(entry, null, 2));
      console.log(`OBS early native V6 candidate (no invented cue/sign): ${JSON.stringify(entry.nativeCue)}`);
    }
    if (flag('aqua-track-p0') === true) {
      const observation = await ev(() => {
        const x = window.__integration, r = x.game.graph.renderer, entities = [];
        const vector = v => v ? { x: v.x, y: v.y, z: v.z } : null;
        const walk = (e, parentMatch = false) => {
          const match = parentMatch || /track|water|ocean|platform/i.test(e.name);
          if (match) entities.push({ name: e.name, enabled: e.enabled, enabledInHierarchy: e.enabledInHierarchy,
            position: vector(e.getPosition?.()), worldMatrix: Array.from(e.getWorldTransform?.().data ?? []),
            layers: e.render?.layers, meshes: e.render?.meshInstances?.map(m => ({ visible: m.visible, cull: m.cull,
              bounds: { center: vector(m.aabb?.center), halfExtents: vector(m.aabb?.halfExtents) },
              material: { name: m.material?.name, opacity: m.material?.opacity, blend: m.material?.blendType,
                depthTest: m.material?.depthTest, depthWrite: m.material?.depthWrite, cull: m.material?.cull } })) });
          for (const child of e.children ?? []) walk(child, match);
        };
        if (r.app?.root) walk(r.app.root);
        return { xr: r.describe().xr, floor: r.xrFloor, rig: r.xrRigState, join: r.currentXrTrackJoin(),
          model: r.lastModel?.objects?.filter(o => /track/i.test(o.id ?? o.assetId ?? '')),
          visuals: r.describe().sceneVisuals, assets: r.describe().gameplayAssets,
          camera: { near: r.cameraEntity?.camera?.nearClip, far: r.cameraEntity?.camera?.farClip,
            position: vector(r.cameraEntity?.getPosition?.()) }, entities };
      });
      writeFileSync(path.join(outDir, 'aqua-track-native-frame.json'), JSON.stringify(observation, null, 2));
      console.log('OBS Aqua track native frame', JSON.stringify({ join: observation.join, model: observation.model,
        visuals: observation.visuals, entityNames: observation.entities.map(e => e.name) }));
      const track = observation.entities.find(e => e.name === 'track-0');
      const water = observation.entities.find(e => e.name === 'near-water');
      const top = entity => Math.max(...(entity?.meshes ?? []).map(m => m.bounds.center.y + m.bounds.halfExtents.y));
      must(`${J.j} actual Aqua highway is above opaque water`, Boolean(track?.enabled && water?.enabled)
        && top(track) > top(water) && observation.visuals.assetInstanceCounts['track/blue-glass-v1'] === 1,
        JSON.stringify({ trackTop: top(track), waterTop: top(water), floor: observation.floor }));
    }
    await sameWorld('hosted gameplay', true); await snapshot('playing');
    if (startupOnly) { noErrors(J, 'startup-only: not full first-vertical/Between/flows'); return; }
    if (vrSmoke) {
      const native = () => ev(() => {
        const x = window.__integration, g = x.game, c = g.graph.audio.getClockSnapshot();
        const content = g.graph.content.getSnapshot(), session = g.graph.gameplay.getSnapshot().session;
        return { generation: g.sessionGeneration, map: x.state.run?.map.id ?? null,
          packageId: content.packageId ?? null, versionHash: content.lineage?.sourceVersionHash ?? null,
          sessionId: session?.sessionId ?? null, audioSource: g.graph.audio.getSource()?.id ?? null, guest: !x.auth.signedIn,
          session: session?.state, pauseReason: session?.pauseReason ?? null, audio: g.graph.audio.getStatus().state,
          seconds: c.positionSeconds, clockPlaying: c.playing, route: x.round5.route,
          active: x.menu.xr.active, requests: window.__xrRec.calls.length, ends: window.__xrRec.ends };
      });
      const playing = await native(); await sleep(1200); const advanced = await native();
      must(`${J.j} real guest native Flow audio advances in one IWER session`, playing.guest && advanced.guest
        && playing.map === map && advanced.map === map && playing.generation === advanced.generation
        && Boolean(playing.sessionId) && advanced.sessionId === playing.sessionId && Boolean(playing.packageId)
        && advanced.packageId === playing.packageId && advanced.audioSource === `${playing.packageId}:audio`
        && advanced.audio === 'playing' && advanced.clockPlaying && advanced.seconds > playing.seconds + .25
        && advanced.active && advanced.requests === 1 && advanced.ends === 0, JSON.stringify({ playing, advanced }));
      await ev(installVrSmokeSwings);
      must(`${J.j} genuine IWER controller hit reaches common-kit feedback`, await until(page, () => Boolean(window.__vrSmokeSwings.hit || window.__vrSmokeSwings.captureError), null, 90000));
      must(`${J.j} native hit XR readback succeeded`, await ev(() => !window.__vrSmokeSwings.captureError), await ev(() => window.__vrSmokeSwings.captureError ?? ''));
      const hitAngular = await captureVrLegibility(page, quest2Thresholds);
      J.legibility.push({ checkpoint: `${prefix}-hit-feedback`, ...hitAngular });
      const hit = await ev(() => { const o = window.__vrSmokeSwings; o.dispose(); return o.hit; });
      for (const key of ['canvasPng', 'leftEyePng', 'feedbackCanvasPng']) {
        writeFileSync(path.join(outDir, `${prefix}-hit-${key}.png`), Buffer.from(hit[key].split(',')[1], 'base64')); delete hit[key];
      }
      must(`${J.j} scored native hit has one common feedback word and no duplicate native words`, hit.result === 'hit' && hit.score > 0
        && ['Great', 'Good', 'Almost'].includes(hit.label) && hit.nativeWordsVisible === false && hit.nativeWordRootsVisible === 0, JSON.stringify(hit));
      await snapshot('after-hit');
      await ev(installVrSmokeResumeObserver);
      await checkSecondaryButtons('playing');
      await select('hud-pause');
      must(`${J.j} HUD opens genuine common-kit held Pause`, await route('paused') && await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'paused_manual'));
      await target('pause-resume'); await target('pause-exit');
      const held = await native(); await snapshot('paused'); await sleep(1200); const still = await native();
      must(`${J.j} Pause holds same native song and stopped audio clock`, still.session === 'paused_manual' && still.generation === playing.generation
        && held.map === map && still.map === map && still.sessionId === playing.sessionId
        && still.audioSource === playing.audioSource && !still.clockPlaying && Math.abs(still.seconds - held.seconds) < .1, JSON.stringify({ held, still }));
      await select('pause-resume');
      must(`${J.j} native Resume reaches playing`, await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'playing', null, 30000));
      const resumed = await native(); await sleep(1200); const resumedLater = await native();
      must(`${J.j} Resume advances same native song/audio`, resumedLater.generation === playing.generation && resumedLater.map === map
        && resumedLater.sessionId === playing.sessionId && resumedLater.audioSource === playing.audioSource
        && resumedLater.audio === 'playing' && resumedLater.seconds > resumed.seconds + .25, JSON.stringify({ resumed, resumedLater }));
      await sameWorld('smoke Resume', true); await snapshot('resumed');
      await select('hud-pause'); must(`${J.j} second Pause is genuine`, await route('paused'));
      await checkSecondaryButtons('paused_manual');
      await select('pause-exit');
      must(`${J.j} Exit reaches common-kit Results with no run`, await route('results') && await until(page, () => {
        const x = window.__integration;
        return !x.state.run && x.state.mode === 'menu' && x.game.graph.audio.getStatus().state === 'stopped'
          && [...x.round5.kit.items].some(p => p.key === 'results-panel' && p.alive && !p.removing && !p.hidden);
      }));
      const result = await ev(() => { const x = window.__integration; return { map: x.state.lastResult?.map.id,
        end: x.state.lastResult?.end, requests: window.__xrRec.calls.length, ends: window.__xrRec.ends, active: x.menu.xr.active }; });
      // Explicit Exit: app.exitActiveWorkout calls songEnded(run, 'stopped'); not natural completion.
      must(`${J.j} Results preserves real map/world and original XR session`, result.map === map && result.end === 'stopped'
        && result.active && result.requests === 1 && result.ends === 0, JSON.stringify(result));
      await sameWorld('smoke Results'); await snapshot('results');
      writeFileSync(path.join(outDir, `${prefix}-smoke.json`), JSON.stringify({ simulatedVR: true, physicalHeadset: false,
        goldenApproval: false, playing, advanced, hit, held, still, resumed, resumedLater, result, legibility: J.legibility }, null, 2));
      await select('results-home'); must(`${J.j} common-kit Back Home`, await route('home'));
      await sameWorld('smoke final Home'); await snapshot('home-return');
      if (flag('daily-p0') === true) {
        await select('daily'); await select('preview-workout-cta');
        must(`${J.j} today's cached daily re-entry reaches actual playing`, await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'playing', null, 120000));
        for (let i = 0; i < 4; i++) {
          must(`${J.j} daily song ${i} has real advancing clock and correct map`, await until(page, index => { const x = window.__integration, r = x.state.run, a = x.game.graph.audio.getClockSnapshot(); return r?.position === index && x.game.graph.gameplay.getSnapshot().session?.state === 'playing' && a.playing === true && a.positionSeconds > 3; }, i, 120000));
          await snapshot(`daily-song-${i}`);
          await select('hud-pause');
          must(`${J.j} daily song ${i} genuine Pause`, await route('paused'));
          await select(i === 3 ? 'pause-exit' : 'pause-next');
        }
        must(`${J.j} daily final explicit Exit reaches Results`, await route('results'));
      }
      if (flag('server-only-p0') === true) must(`${J.j} no on-device chart generation workers across actual daily`, J.authoringWorkers.length === 0, JSON.stringify(J.authoringWorkers));
      noErrors(J, 'VR smoke'); return;
    }
    if (process.argv.includes('--round5-between')) {
      must(`${J.j} natural Between has a genuine queued next song in this mode`, await ev(() => window.__integration.state.run.queue.length > 1));
      const outgoingMap = map;
      must(`${J.j} natural completed song reaches actual incoming Between`, await until(page, () => window.__integration.round5.route === 'between', null, 360000));
      await select('between-pause');
      must(`${J.j} native Between Pause truthfully cancels countdown`, await until(page, () => window.__integration.round5.route === 'between' && window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'paused_manual'));
      must(`${J.j} unsupported Start now is hidden, never a fake disabled button`, await ev(() => { const p = [...window.__integration.round5.kit.items].find((p) => p.key === 'between-next'); return !p || !p.root.enabled; }));
      await sameWorld('native Between paused', true); await snapshot('between-paused');
      const resume = await select('between-pause');
      // Native trigger-release can observe three before select() returns. Use only
      // this exact consumed Resume attempt, never an earlier song's countdown.
      const resumeAttempt = await ev(() => window.__round5RayObservation.attempt);
      must(`${J.j} Between Resume starts genuine fresh three countdown`, witnessedBetweenResume(resume, resumeAttempt)
        || await until(page, () => { const g = window.__integration.game.graph.gameplay.getSnapshot(); return g.session?.state === 'countdown' && g.countdown?.value === 3; }));
      must(`${J.j} actual next song plays after natural completion`, await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'playing'));
      const next = await ev(() => { const r = window.__integration.state.run; return { position: r.position, map: r.map.id, outgoing: r.songs[0]?.map?.id }; });
      must(`${J.j} queued song advances once and preserves outgoing identity`, next.position === 1 && next.map !== outgoingMap && next.outgoing === outgoingMap, JSON.stringify(next));
      map = next.map;
      await sameWorld('natural next song', true);
      if (vrMode) must(`${J.j} native Between returns to the shared XR HUD in the original session`, await until(page, () => { const x = window.__integration; return x.round5.route === 'playing' && x.menu.xr.active && window.__xrRec.calls.length === 1 && window.__xrRec.ends === 0; }));
    }
    if (vrMode) {
      await checkSecondaryButtons('playing');
      // The XR HUD is a hint, not a ray target. Hold the real controller stick.
      const pauseWithStick = async () => {
        const stick = value => ev(v => window.__xrDevice.controllers.right.updateButtonValue('thumbstick', v), value);
        await stick(1);
        try {
          must(`${J.j} thumbstick hold advances during Play`, await until(page, () => {
            const g = window.__integration.game;
            return g.graph.gameplay.getSnapshot().session?.state === 'playing' && g.stickPauseHold?.progress > 0;
          }, null, 4000));
          must(`${J.j} thumbstick genuinely pauses hosted Play`, await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'paused_manual', null, 8000));
        } finally { await stick(0); }
      };
      await pauseWithStick();
      must(`${J.j} shared XR Pause card exposes workout actions and both audio channels`, await until(page, () => {
        const x = window.__integration, parts = [...(x.round5.kit?.items ?? [])], part = (key) => parts.find((p) => p.key === key && !p.removing && !p.hidden && p.root.enabled);
        const run = x.state.run;
        return x.round5.route === 'paused' && ['pause-panel', 'pause-song', 'pause-resume', 'pause-restart', 'pause-recalibrate', 'pause-exit',
          'pause-audio-0-left', 'pause-audio-0-right', 'pause-audio-1-left', 'pause-audio-1-right'].every((key) => part(key) && !part(key).disabled)
          && part('pause-next') && Boolean(part('pause-next').disabled) === !run.queue[run.position + 1];
      }));
      await snapshot('paused');
      await select('pause-resume');
      must(`${J.j} genuine XR Pause Resume starts native countdown/playing`, await until(page, () => ['countdown', 'playing'].includes(window.__integration.game.graph.gameplay.getSnapshot().session?.state)));
      must(`${J.j} genuine XR Pause Resume reaches actual playing`, await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'playing'));
      await sameWorld('native XR Pause UI resumed', true);
      await pauseWithStick();
      must(`${J.j} second HUD Pause holds the same hosted Play with the approved card`, await until(page, () => window.__integration.round5.route === 'paused' && window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'paused_manual'));
      await checkSecondaryButtons('paused_manual');
      await select('pause-exit');
      must(`${J.j} Exit returns genuine results`, await route('results', 20000));
      const result = await ev(() => { const x = window.__integration; return { map: x.state.lastResult?.map.id, end: x.state.lastResult?.end, mode: x.state.mode, active: x.menu.xr.active, requests: window.__xrRec.calls.length, ends: window.__xrRec.ends }; });
      must(`${J.j} results preserve actual run and single XR session`, result.map === map && result.end === 'stopped' && result.mode === 'menu' && result.active && result.requests === 1 && result.ends === 0, JSON.stringify(result));
    } else {
      // Approved native gameplay HUD keeps custom parts active, not the stock menu.
      // Use real canvas input, never game.pause/resume injection or hidden DOM buttons.
      await select('hud-pause');
      must(`${J.j} native flat Pause pauses real session`, await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'paused_manual'));
      await snapshot('paused');
      await select('pause-resume');
      must(`${J.j} native Resume starts actual countdown/playing`, await until(page, () => ['countdown', 'playing'].includes(window.__integration.game.graph.gameplay.getSnapshot().session?.state)));
      must(`${J.j} native Resume reaches actual playing`, await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'playing'));
      await select('hud-pause');
      must(`${J.j} second native Pause pauses the same session`, await until(page, () => window.__integration.game.graph.gameplay.getSnapshot().session?.state === 'paused_manual'));
      await menuButtonToResults(J, 'Menu returns actual stopped results', map, 'play', round5Input, () => select('pause-exit'));
      inputs.push({ type: round5Input, key: 'back-to-menu' });
    }
    await snapshot('results'); await sameWorld('results return');
    await select('results-home');
    must(`${J.j} shared Results returns Home`, await route('home', 6000));
    await sameWorld('final Home'); await snapshot('home-return');
    noErrors(J, 'final');
  } finally {
    if (nativeBriefMenu) {
      const evidence = await ev(() => ({ scope: 'IWER/local-built native brief menu ONLY; not physical/final acceptance', build: window.__integration.build, account: window.__integration.auth.athlete, signedIn: window.__integration.auth.signedIn, route: window.__integration.round5.route, xr: { active: window.__integration.menu.xr.active, requests: window.__xrRec.calls, ends: window.__xrRec.ends }, calibration: window.__integration.game.getBodyCalibrationSnapshot(), presses: window.__briefPressResults ?? [], events: window.__briefNativeEvents ?? [] })).catch(error=>({error:String(error)}));
      evidence.requests = J.briefRequests ?? []; evidence.errors = J.errors; evidence.authoringWorkers = J.authoringWorkers;
      const media = await ev(() => window.__featureProofMedia?.stop()).catch(error=>({error:String(error)}));
      if (media) {
        const { base64, stills, ...metadata } = media; evidence.media = { ...metadata, audioCaptured: false };
        if (base64) { const raw = path.join(outDir,'native-brief-menu.webm'); writeFileSync(raw,Buffer.from(base64,'base64')); evidence.media.delivery = await remuxProofVideo(raw).catch(error=>({error:String(error)})); }
      }
      writeFileSync(path.join(outDir,'native-brief-menu.json'),JSON.stringify(evidence,null,2));
      console.log('NATIVE BRIEF MENU',JSON.stringify(evidence));
    }
    if (vrSmoke && !bootSaved) await saveBoot().catch(error => {
      writeFileSync(path.join(outDir, `${prefix}-boot-error.json`), JSON.stringify({ error: String(error), pass: false }));
    });
    await probe('final-or-failure').catch(() => {});
    if (dailyProfile) {
      const shaderFile = path.join(outDir, `${prefix}-menu-shaders.json`);
      const currentDocument = await ev(() => window.__dailyMenuShaderEntry ?? null).catch(() => null);
      writeFileSync(shaderFile, JSON.stringify({ beforeReload: returningEvidence?.menuShaderEntryBeforeReload ?? null, currentDocument }, null, 2));
      console.log(`daily menu shader metadata: ${shaderFile} (NOT exact program-wall attribution)`);
    }
    if (returningEvidence) writeFileSync(path.join(outDir, `${prefix}-returning-prelude.json`), JSON.stringify(returningEvidence, null, 2));
    if (vrMode) await trigger(0).catch(() => {});
    if (vrSmoke) {
      await ev(() => window.__vrSmokeSwings?.dispose()).catch(() => {});
      const boundary = await ev(() => {
        const o = window.__vrSmokeResumeBoundary; o?.dispose();
        return o ? { events: o.events, truncated: o.truncated, error: o.error ?? null } : null;
      }).catch(() => null);
      if (boundary) writeFileSync(path.join(outDir, `${prefix}-resume-boundary.json`), JSON.stringify(boundary, null, 2));
    }
    await world?.dispose();
    const { events: rayEvents, attempt: lastAttempt, betweenReadiness } = await ev(() => { const o = window.__round5RayObservation; o?.dispose(); return { events: o?.events ?? [], attempt: o?.attempt ?? null,
      betweenReadiness: (window.__round5BetweenReadiness ?? []).map(({ id, samples, last, truncated }) => ({ id, samples, last, truncated })) }; }).catch(() => ({ events: [], attempt: null, betweenReadiness: [] }));
    const cameraEvents = await ev(() => { const o = window.__round5CameraObservation; o?.dispose(); return [...(o?.events ?? []), ...(window.__round5ClickEvents ?? [])]; }).catch(() => []);
    if (J.j !== 'quest2-legibility' && !vrSmoke) writeFileSync(path.join(outDir, `${prefix}-native.json`), JSON.stringify({ scope: cameraOnly ? 'camera-only' : settingsOnly ? 'settings-version-only' : iconOnly ? 'settings-icon-only' : accountOnly ? 'fixture-account-capture' : startupOnly ? 'startup-only' : 'first-vertical', cameraLaunch, cameraEvents, rayEvents, lastAttempt, betweenReadiness, mode: round5Mode, playMode: round5PlayMode, input: round5Input, cameraFixture: y4m, mediaPipeRequests: J.mediaPipeRequests, physicalHeadset: false, graphicsCoverage: 'IWER does not emulate opaque XR multisample framebuffers; physical Quest deleted-framebuffer/MSAA errors remain unproved here', fidelityVerdict: 'not assessed: PNG captures need registered reference comparison/token checks', inputs, inputAttempts, probes, popupChecks }, null, 2));
  }
}

async function quest2LegibilityJourney(J) {
  try {
    await round5FirstVertical(J); // same genuine native setup, calibration, controls and release ordering
  } finally {
    const samples = J.legibility;
    const required = ['setup-vr', 'home', 'preview', 'options', 'premium', 'calibration', 'playing', 'paused', 'results', 'home-return'];
    if (process.argv.includes('--round5-between')) required.push('between-paused');
    const missing = required.filter(label => !samples.some(sample => sample.checkpoint.endsWith(`-${label}`)));
    const coverage = new Set(samples.flatMap(sample => sample.coverage));
    const gaps = [...new Set(samples.flatMap(sample => sample.unsupported))];
    for (const source of ['menu-kit', 'native-hud', 'native-feedback']) if (!coverage.has(source)) gaps.push(`${source.toUpperCase().replaceAll('-', '_')}_NOT_OBSERVED`);
    if (!samples.some(sample => sample.rows.some(row => row.kind === 'text'))) gaps.push('EMPTY_TEXT');
    if (!samples.some(sample => sample.rows.some(row => row.kind === 'target' || row.kind === 'hand'))) gaps.push('EMPTY_TARGETS');
    const pass = samples.length > 0 && missing.length === 0 && gaps.length === 0 && samples.every(sample => sample.pass);
    writeFileSync(path.join(outDir, 'quest2-legibility.json'), JSON.stringify({ scope: 'native-first-vertical-sampled-states', profile: 'IWER Meta Quest 2', physicalHeadset: false, pass, missing, unsupported: gaps, samples }, null, 2));
    step('quest2-legibility angular sampled-state coverage', pass);
  }
}

const shot = (J, state) => J.shot(state);
const RUN = { home, 'flat-play': flatPlay, 'flat-test': flatTest, touch, 'settings-theme': settingsTheme, library, vr, webcam, advance, controls, auth, 'vr-signin': vrSignin, 'vr-advance': vrAdvance, 'playlist-complete': playlistComplete, 'friends-setup': friendsSetup, friends: friendsJourney, 'friends-privacy': friendsPrivacy, 'sms-consent': smsConsent, 'quest2-legibility': quest2LegibilityJourney, 'round5-first-vertical': round5FirstVertical, 'round5-shared-exits': round5FirstVertical, 'round5-camera': round5FirstVertical, 'round5-startup': round5FirstVertical, 'round5-settings-version': round5FirstVertical, 'round5-settings-icon': round5FirstVertical, 'round5-account-capture': round5FirstVertical, 'workout-entitlements': round5FirstVertical };
const OPTIONS = { 'round5-camera': { camera: true, captureViewport: { width: 1600, height: 1000 } }, touch: { touch: true }, vr: { xr: true }, 'vr-signin': { xr: true }, 'vr-advance': { xr: true }, 'playlist-complete': { xr: true, motion: true }, webcam: { camera: true },
  'round5-first-vertical': { xr: round5Mode === 'vr', camera: round5Mode === 'flat', touch: round5Input === 'touch', captureViewport: round5Mode === 'vr' ? { width: 1280, height: 800 } : { width: 1600, height: 1000 } } };
OPTIONS['quest2-legibility'] = { xr: true, camera: false, captureViewport: { width: 1600, height: 1000 } };
OPTIONS['round5-shared-exits'] = OPTIONS['round5-first-vertical'];
OPTIONS['round5-startup'] = OPTIONS['round5-first-vertical'];
OPTIONS['round5-settings-version'] = OPTIONS['round5-first-vertical'];
OPTIONS['round5-settings-icon'] = OPTIONS['round5-first-vertical'];
OPTIONS['round5-account-capture'] = OPTIONS['round5-first-vertical'];
OPTIONS['workout-entitlements'] = OPTIONS['round5-first-vertical'];
const journeyTimes = {};

try {
  for (const journey of journeys) {
    currentJourney = journey;
    console.log(`--- journey: ${journey} ---`);
    if (vrSmoke) console.log('SCOPE simulatedVR/IWER Quest2 guest Flow smoke; functional checkpoints only. Angular samples and PNGs are readability/golden candidates, NOT physicalQuest or approved visual acceptance.');
    if (journey === 'round5-startup') console.log('SCOPE startup-only: genuine Setup/Webcam/Home/Daily/Play/calibration/playing; NOT full first-vertical/Between/flows');
    const started = Date.now();
    let J = null;
    try {
      J = await openJourney(journey, OPTIONS[journey] ?? {});
      const timeoutMinutes = journey === 'workout-entitlements' && beatSaverSearch ? 18 : journey === 'workout-entitlements' && todayDaily ? Math.ceil(dailyCompletionTimeout / 60000) + 10 : journey === 'vr-advance' || journey === 'playlist-complete' ||
        ((journey === 'round5-first-vertical' || journey === 'quest2-legibility') && process.argv.includes('--round5-between')) ? 12 : 8;
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error(`journey timed out after ${timeoutMinutes} min`)), timeoutMinutes * 60000));
      await Promise.race([RUN[journey](J), timeout]);
    } catch (error) {
      if (!(error instanceof StepFailure)) step(`${journey} unexpected error`, false, error instanceof Error ? error.stack?.split('\n').slice(0, 3).join(' | ') : String(error));
      else if (!results.some((r) => r.name === error.message)) step(`${journey} aborted`, false, error.message);
      if (J && journey !== 'quest2-legibility') { const buf = await J.page.screenshot().catch(() => null); if (buf) writeFileSync(path.join(outDir, `failure-${journey}.png`), buf); }
    } finally {
      if (J) { pageErrors.push(...J.errors.map((e) => journey === 'quest2-legibility' ? '[quest2-legibility] NATIVE_PAGE_ERROR' : `[${journey}] ${e}`)); await J.context.__dailyStopTrace?.(); await J.context.close().catch(() => {}); }
      journeyTimes[journey] = Math.round((Date.now() - started) / 1000);
    }
  }
} finally {
  currentJourney = 'goldens';
  console.log('--- goldens ---');
  const manifestPath = path.join(goldensDir, 'manifest.json');
  const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { states: [] };
  manifest.description = 'Menu integration build (integration.html: the shared menu in front of the real <aero-game>) journey goldens. Written by scripts/e2e-integration.mjs. A pixel differs when any channel differs by more than the state threshold; a state fails when more than 5% of compared pixels differ. strict = full resolution; loose = both images box-averaged to 1/8 resolution first; masks (x, y, w, h at 1280x720) are not compared. Candidates become accepted only when Derrick approves them (copy to accepted/ and set status). history lists intentional candidate changes.';
  manifest.maxDiffRatio = MAX_DIFF_RATIO;
  const build = buildInfo?.['@aerobeat/web-assembly'] ?? head;
  const metrics = [];
  let changed = false;
  for (const { state, buf } of captures) {
    const spec = STATES[state];
    if (!spec) continue;
    const accepted = path.join(goldensDir, 'accepted', `${state}.png`), candidate = path.join(goldensDir, 'candidates', `${state}.png`);
    const rewrite = updateCandidates(state);
    const golden = existsSync(accepted) ? accepted : existsSync(candidate) && !rewrite ? candidate : null;
    if (!golden) {
      const previous = manifest.states.find((x) => x.state === state);
      const history = [...(previous?.history ?? [])];
      if (previous) history.push({ date: new Date().toISOString().slice(0, 10), replacedBuild: previous.build, change: updateReason ?? 'candidate rewritten with --update-candidates' });
      writeFileSync(candidate, buf);
      manifest.states = manifest.states.filter((x) => x.state !== state).concat({ state, viewport: `${viewport.width}x${viewport.height}`, build, sources: buildInfo ?? null, date: new Date().toISOString().slice(0, 10), status: existsSync(accepted) ? 'accepted' : 'candidate', compare: spec.compare, threshold: spec.threshold, masks: spec.masks, what: spec.what, source: runLabel, ...(history.length ? { history } : {}) });
      changed = true;
      step(`golden ${state}`, true, `${previous ? 'candidate rewritten' : 'new candidate written'} (${spec.compare}); nothing to compare yet`);
      metrics.push({ state, golden: null, ratio: null, note: 'candidate written' });
      continue;
    }
    const m = await compareImages(browser, buf, readFileSync(golden), spec);
    if (m.diffPng) writeFileSync(path.join(outDir, `${state}-diff.png`), Buffer.from(m.diffPng, 'base64'));
    metrics.push({ state, golden: path.relative(repo, golden), compare: spec.compare, ratio: +m.ratio.toFixed(4), differing: m.differing, compared: m.compared, note: m.note, diff: path.relative(repo, path.join(outDir, `${state}-diff.png`)) });
    step(`golden ${state}`, m.ratio <= MAX_DIFF_RATIO, `${(m.ratio * 100).toFixed(2)}% differ (${m.differing}/${m.compared}, ${m.note}) vs ${path.relative(repo, golden)}; diff .tmp/integration-e2e/${runLabel}/${state}-diff.png`);
  }
  if (changed) { manifest.states.sort((a, b) => Object.keys(STATES).indexOf(a.state) - Object.keys(STATES).indexOf(b.state)); writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n'); }
  writeFileSync(path.join(outDir, 'metrics.json'), JSON.stringify({ url, journeys, journeySeconds: journeyTimes, build: buildInfo, test: head, date: new Date().toISOString(), steps: results, metrics, pageErrors, beatSaverNetwork }, null, 2));
  if (pageErrors.length) console.log(`  page errors (${pageErrors.length}): ${pageErrors.slice(0, 4).join(' | ')}`);
  await browser.close();
  server?.close();
}
const failed = results.filter((r) => !r.pass);
const ok = failed.length === 0 && results.length > 0;
console.log(`ORACLE integration-e2e ${ok ? 'PASS' : 'FAIL'} (${results.length - failed.length}/${results.length} steps; journeys ${journeys.join('+')}; target ${urlArg ? url : 'local dist-integration'}; build ${buildInfo?.['@aerobeat/web-assembly'] ?? '?'}; test @${head}; seconds ${JSON.stringify(journeyTimes)}${journeys.includes('round5-startup') ? '; diagnostic scope startup-only (not full first-vertical/Between/flows)' : ''}${failed.length ? `; failed: ${failed.map((r) => r.name).join(', ')}` : ''})`);
process.exit(ok ? 0 : 1);
