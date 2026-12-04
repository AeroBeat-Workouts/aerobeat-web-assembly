// @ts-check
// End-to-end tests of the real VR review-page journeys (Beads aerobeat-web-assembly-m5ix.3, -m5ix).
// Binding rules: .plans/2026-11-30-aerobeat-verification-standard.md.
//
// Three journeys a person does on the BUILT page (design/vr-visual-test), each in a fresh browser
// context (empty library), driven only through the page UI and the emulated headset (IWER, Meta Quest 3):
//   shared  1 open the page; 2a-2f Music: search BeatSaver (real network, no mocks), pick the map,
//           Download, wait for the import and the song selected in the library, choose Easy,
//           Start and Test become enabled (no camera).
//   test    3 Flow, Test, Enter VR; 4 swing a controller through real upcoming notes until one
//           scores a hit (score, haptics); 5 Exit VR restores the flat view.
//   play    3 Flow, "Play in VR" from the menu: camera-free Play (audio-only lease, no camera/CV),
//           waits for a controller T-pose; 4 T-pose -> countdown -> playing with the in-world HUD;
//           4d (m5ix.22) the track ramps onto the theme floor's north edge (1.0 m ahead, floor top, 1.2 m wide);
//           4e theme-kit note colours (frutiger-aero), no song colour; golden vr-play-track-floor (headset pitched down);
//           5 hit a real note (XR score partition, haptics); 6 B pauses / A resumes;
//           7 Exit VR pauses the run.
//   hands   3 Boxing when the imported map has a Boxing variant (else Flow), Test, Enter VR, switch
//           the headset to tracked hands (no controllers); 4 both equipment pieces follow the hands;
//           5 a bare hand punches / swings through a real upcoming note -> hit, score; 6 Exit VR.
//   boxing  3 Boxing via the mode radio (the map yields a Boxing variant), "Play in VR"; 4 controller
//           T-pose (a 1.71 m athlete under the 1.6 m headset) -> countdown -> playing, the page logs
//           "[aerobeat] VR T-pose calibration: ..."; shoulders come from the headset (eyes x 0.818/0.936),
//           cell = span/4, hit plane = 0.875 * (span/2 - 0.18) m; 5 HELD: a glove parked in a real target
//           through its whole window is a miss (VR Play needs a real punch); 6 REAL PUNCHES with realistic
//           kinematics (scripts/vr-boxing-kinematics.js, 4 m/s peak, minimum-jerk): straight from the guard
//           in line to 95% extension, hook arcing across at shoulder height (elbow 90 deg), uppercut rising
//           from the chest: at least one straight and (when the first 60 s have them) one hook/uppercut score; 7 B pauses
//           (golden), B again leaves VR.
//   handoff (design/vr-menu-handoff: frutiger-aqua menu + the built game in one document)
//           1 open the page; 2 Enter VR on the menu; 3 aim the controller ray at the playlist of the
//           day and hold the trigger (its preview opens); 4 aim at Play, hold 700 ms, release: ONE scene
//           and ONE session: the menu's targets sink away (sky, sea, surroundings stay) and gameplay is
//           built inside the menu's PlayCanvas app under the athlete rig, driven by the menu's session
//           (exactly one requestSession, the menu's Enter VR, and no session "end" until the user exits);
//           5 in-world "Loading song" while the playlist's first BeatSaver map imports (real network),
//           then the T-pose prompt; 6 T-pose -> countdown -> playing, notes approach from the front over
//           the water with the lane between them and the water (shadows on); 6d (m5ix.22) frutiger-aqua kit colours
//           and the track ramps onto the aqua floor's north edge (golden handoff-track-floor); 7 an aimed swing scores in
//           the XR partition; 8 Exit VR ends that one session: the run pauses, the game goes back to its
//           own canvas and the menu is back (home screen, flat view).
//   capture (Bead m5ix.17) 3 Boxing when the map has it (else Flow), Play in VR; 4 T-pose -> playing; 5 punches /
//           swings at upcoming targets for ~25 s (hits and misses); 6 B pauses, B leaves VR; 7 menu Download Data
//           saves the VR capture (.abxc.gz); 8 scripts/replay-vr-capture.mjs re-judges it offline through the same
//           gameplay coordinator and XR source: every judgement, the score and the final state are identical.
//   adaptive (athlete score, Bead 3r8t.4) 2 the library and BeatSaver detail show no Difficulty select or difficulty
//           name; 3 Flow, Play in VR as a new guest: the game picks the starting chart itself (Easy warm-up) and
//           holds all five charts; 4 T-pose -> playing; 5 both controllers swing through every note; the chart
//           steps up mid-song (element.athleteScoreDebug), notes keep coming from the new chart, the score keeps
//           rising after the switch and no note is lost or judged twice; 6 B pauses, B leaves VR, Stop: the result
//           (accuracy, average stars, rating before/after, athlete score) is published and the guest rating is in
//           sessionStorage.
//   struggle (athlete score) a guest whose session rating is 5.4 stars starts on Expert; after a few seconds of
//           hits the athlete misses most notes; the chart steps down mid-song and the rating drops.
//   adaptive-webcam (athlete score) the adaptive journey in flat webcam Play (no VR): Flow, Start with the real
//           camera path (Chromium's fake capture device behind getUserMedia, real video element, real MediaPipe CV
//           service running). The fake camera shows a test pattern, so the body comes from the one replaced seam,
//           the CV service's landmark output (graph.cv.getLatestPoseFrame, 30 fps, live sourceId); everything after
//           it is the game's own (input calibration, equipment, judge). 3 a new guest starts on Easy, key flow-webcam;
//           4 T-pose -> calibrated -> playing; 5 the wrists swing through every note: Easy -> Normal mid-song, nothing
//           lost or doubled, score keeps rising; 6 Stop after a minute: rating rises, stored under flow-webcam.
//   dev-overlay (athlete score dev mode, Bead 3r8t.6) A dev mode off (the default; a signed-in host passes /v1/me devMode
//           to setDevMode): Play in VR, T-pose, play: no overlay element and no VR panel. B dev mode on (setDevMode(true)):
//           no overlay in the menu; Play in VR: the world-space panel to the right shows the four ratings (R x 100, sigma),
//           the blend and 0-100 score, the level now playing, the next switch point and, once a 4-bar boundary passes, a
//           logged controller decision (golden vr-dev-overlay); B pauses, B leaves VR: the paused Play shows the DOM panel top
//           right, monospace, semi-transparent, click-through (golden flat-dev-overlay); the overlay never changed the
//           rating; setDevMode(false) removes it at once.
//   goldens screenshots at stable states compared with goldens (5% of pixels may differ).
// Element state is read only for assertions and for aiming the swing.
//
// Usage:
//   node scripts/e2e-vr-visual-test.mjs                       all journeys on the published page (primary target)
//   node scripts/e2e-vr-visual-test.mjs --journey=play        one journey, or a comma list (forced | test | play | hands | boxing |
//                                                             handoff | capture | adaptive | struggle | adaptive-webcam | all)
//                                                             (all includes handoff when <base>/vr-menu-handoff/index.html is reachable)
//   node scripts/e2e-vr-visual-test.mjs <url>                 any other deployment (or AEROBEAT_E2E_URL=<url>)
//   node scripts/e2e-vr-visual-test.mjs --local               local static server for design/, fixed public CSP (BeatSaver allowed)
//   node scripts/e2e-vr-visual-test.mjs --csp=current         local server with the pre-fix public CSP (reproduces "Failed to fetch")
//   node scripts/e2e-vr-visual-test.mjs --dev                 Vite dev server on the working tree (unbuilt source, no CSP; BeatSaver still real)
// Other options: --query="Bad Hatter" --map=1dcf4 --headed
//   --hands-mode=flow                force Flow in the hands journey (exercises the no-Boxing fallback; no goldens captured)
//   --update-candidates[=state,state] rewrite candidate goldens (all captured, or the listed states)
//   --update-reason="..."            recorded in the manifest history of each rewritten candidate
// Output: PASS/FAIL per step, a final ORACLE line, exit 1 on failure. Diffs + metrics: .tmp/vr-e2e/<run>/.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { athlete as boxingAthlete, tposeGrips as boxingTposeGrips } from './vr-boxing-kinematics.js';

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const flag = (name) => { const hit = args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`)); return hit === undefined ? undefined : hit.includes('=') ? hit.slice(hit.indexOf('=') + 1) : true; };
const PUBLIC_URL = 'https://www.aerobeat-workouts.com/review/vr-visual-test/index.html';
const cspMode = flag('csp') === 'current' ? 'current' : 'fixed';
const dev = flag('dev') === true;
const local = dev || flag('local') === true || flag('csp') !== undefined;
const urlArg = local ? '' : args.find((a) => !a.startsWith('--')) ?? process.env.AEROBEAT_E2E_URL ?? PUBLIC_URL;
const query = String(flag('query') ?? 'Bad Hatter');
const mapId = String(flag('map') ?? '1dcf4').toLowerCase();
const updateFlag = flag('update-candidates');
const updateCandidates = (state) => updateFlag === true || (typeof updateFlag === 'string' && updateFlag.split(',').includes(state));
const updateReason = typeof flag('update-reason') === 'string' ? String(flag('update-reason')) : null;
const journeyFlag = String(flag('journey') ?? 'all');
const handsForceFlow = flag('hands-mode') === 'flow';
// Explicit comparison journeys share one page/game when requested together; never part of --journey=all.
// --journey=boxing-comparison-shadow,boxing-comparison-current,boxing-comparison-proposed <built comparison URL>
const COMPARISON_PREFIX = 'boxing-comparison-';
const JOURNEYS = { 'boxing-comparison-shadow': 'one-player Infinite Expert reconstructed ShadowBoxr choice', 'boxing-comparison-current': 'one-player Infinite Expert current bsgen choice', 'boxing-comparison-proposed': 'one-player Infinite Expert proposed bsgen choice', 'pinned-boxing': 'visible pinned Infinite Expert review entry (run with the Boxing review URL)', forced: 'review runner forces a chart (test hook forcedDifficultyPackageId)', test: 'Visual Test in VR', play: 'camera-free Play in VR', hands: 'Visual Test in VR with tracked hands', boxing: 'camera-free Boxing Play in VR with real punches', handoff: 'VR menu playlist -> Play in VR without leaving VR', capture: 'Capture Data: record a VR Play run, download it, replay it offline through the same judge', adaptive: 'Athlete score: hit every note in VR Play, the game steps the chart up mid-song', struggle: 'Athlete score: a struggling athlete in VR Play, the game steps the chart down mid-song' , 'adaptive-webcam': 'Athlete score: hit every note in webcam Play (fake camera), the game steps the chart up mid-song', 'dev-overlay': 'Athlete score dev mode: the read-only overlay shows the hidden numbers during Play only when setDevMode(true)' };
// The pinned review entry is a different URL; exercise it explicitly, not on the generic page.
let journeys = journeyFlag === 'all' ? Object.keys(JOURNEYS).filter((key) => key !== 'pinned-boxing' && !key.startsWith(COMPARISON_PREFIX)) : journeyFlag.split(',');
if (!journeys.every((j) => Object.hasOwn(JOURNEYS, j))) { console.log(`FAIL setup :: unknown --journey=${journeyFlag} (${Object.keys(JOURNEYS).join(' | ')} | all, or a comma list)`); process.exit(1); }
const viewport = { width: 1280, height: 720 };
const goldensDir = path.join(repo, 'design/vr-visual-test-goldens');
const head = (() => { try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: repo }).toString().trim(); } catch { return '?'; } })();
const dirty = (() => { try { return execFileSync('git', ['status', '--porcelain', '--', 'src'], { cwd: repo }).toString().trim() !== ''; } catch { return false; } })();
// Source the pages were built from: design/vr-visual-test and design/vr-menu-handoff/game are friend-game
// builds (base ./) of 832ecf6 (m5ix.22 theme colours + VR track ramp, athlete score dev mode; renderer 445e1d1, content 471902d);
// --dev serves the working tree itself.
const BUILD = typeof flag('build-id') === 'string' ? String(flag('build-id')) : dev ? `${head}${dirty ? '+working-tree' : ''} (vite dev)` : '832ecf6';
const HANDOFF_BUILD = '832ecf6';

// The public /review/ header before the BeatSaver fix (2026-11-30, reproduces "Failed to fetch"), and the
// header deployed after the fix (read from the live site 2026-11-30 15:29): BeatSaver API, CDNs and previews allowed.
const CURRENT_CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' blob: data: https://cdn.jsdelivr.net https://storage.googleapis.com; media-src 'self' blob:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'";
const FIXED_CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://cdn.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://eu.cdn.beatsaver.com https://na.cdn.beatsaver.com; font-src 'self'; connect-src 'self' blob: data: https://api.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://api.aerobeat-workouts.com https://cdn.jsdelivr.net https://storage.googleapis.com; media-src 'self' blob: https://cfcdn.beatsaver.com https://r2cdn.beatsaver.com; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'";

// ---------- reporting ----------
const results = [];
const step = (name, pass, detail = '') => { results.push({ name, pass }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail ? ' :: ' + detail : ''}`); return pass; };
class StepFailure extends Error {}
const must = (name, pass, detail = '') => { if (!step(name, pass, detail)) throw new StepFailure(name); };

// ---------- local static server: design/ under /review/ with a CSP header ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.ico': 'image/x-icon', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.ply': 'application/octet-stream', '.task': 'application/octet-stream', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
// The built game loads MediaPipe from the site root (/assets/mediapipe/...), which the published site serves
// beside /review/. Webcam Play needs it, so the local server serves the same git-ignored files that
// design/theme-demo/mediapipe-assets.mjs places (as design/publish-review.sh does).
async function startServer(csp, mediapipe = null) {
  const root = path.join(repo, 'design');
  const server = http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url ?? '/', 'http://local');
    if (mediapipe && pathname.startsWith('/assets/mediapipe/')) {
      const file = path.normalize(path.join(mediapipe, decodeURIComponent(pathname.slice('/assets/mediapipe/'.length))));
      if (!file.startsWith(mediapipe + path.sep)) { res.writeHead(404); res.end(); return; }
      try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'content-security-policy': csp, 'cache-control': 'no-cache' }); res.end(body); }
      catch { res.writeHead(404, { 'content-security-policy': csp }); res.end(); }
      return;
    }
    const file = path.normalize(path.join(root, decodeURIComponent(pathname.replace(/^\/review\//u, ''))));
    if (!pathname.startsWith('/review/') || !file.startsWith(root + path.sep)) { res.writeHead(404); res.end(); return; }
    try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'content-security-policy': csp, 'cache-control': 'no-cache' }); res.end(body); }
    catch { res.writeHead(404, { 'content-security-policy': csp }); res.end(); }
  });
  await new Promise((resolve) => server.listen(Number(flag('local-port') ?? 0), '127.0.0.1', () => resolve(undefined)));
  const address = /** @type {import('node:net').AddressInfo} */ (server.address());
  return { server, url: `http://localhost:${address.port}/review/vr-visual-test/index.html` };
}

// ---------- --dev: Vite dev server on the working tree (no CSP) ----------
async function startDevServer() {
  const { createServer } = await import('vite');
  // Scan only the app entry (design/ holds unrelated demo pages); 'error' hides the owned-asset plugin's
  // serve-mode emitFile warnings (those assets are emitted for builds; dev serves them from disk).
  const vite = await createServer({ configFile: path.join(repo, 'vite.config.js'), root: repo, server: { host: '127.0.0.1', port: 0, hmr: false }, optimizeDeps: { entries: ['index.html'] }, logLevel: 'error' });
  await vite.listen();
  const address = /** @type {import('node:net').AddressInfo} */ (vite.httpServer?.address());
  return { server: { close: () => vite.close() }, url: `http://127.0.0.1:${address.port}/` };
}

// ---------- golden comparison (decoded in the browser; no extra npm deps) ----------
// strict: full-resolution pixel compare, masked rectangles excluded.
// loose:  both images box-averaged to 1/8 resolution first, so moving notes/sabers and the
//         song position blur out while layout, environment, track and HUD placement still count.
// A pixel differs when any channel differs by > 25 (0..255). Fail when > 5% of compared pixels differ.
const DIFF_THRESHOLD = 25, MAX_DIFF_RATIO = 0.05;
const NEAR_SIDES = [{ x: 0, y: 300, w: 430, h: 420, why: 'outer Beat Saber lanes (0.6 m) pass the headset at song-dependent times' }, { x: 850, y: 300, w: 430, h: 420, why: 'outer Beat Saber lanes (0.6 m) pass the headset at song-dependent times' }];
const LANE = [{ x: 430, y: 520, w: 460, h: 200, why: 'near track lane: notes pass close to the headset at song-dependent times' }];
// One-scene handoff (m5ix.14): gameplay plays in the frutiger-aqua world, whose sea (caustics, ripples) and
// clouds and glass shapes animate; the lane, the HUD panel and the horizon stay compared.
const AQUA_WORLD = [{ x: 0, y: 360, w: 400, h: 360, why: 'animated aqua sea left of the lane' }, { x: 880, y: 360, w: 400, h: 360, why: 'animated aqua sea right of the lane' }, { x: 0, y: 140, w: 400, h: 220, why: 'drifting cloud and glass shapes (left)' }, { x: 880, y: 140, w: 400, h: 220, why: 'drifting cloud and glass shapes (right)' }, ...LANE];
const FLAT_MASKS = [{ x: 270, y: 0, w: 70, h: 45, why: 'fps counter' }, { x: 440, y: 470, w: 520, h: 190, why: 'near track lane: notes pass close to the camera at song-dependent times' }];
const STATES = {
  'menu-search-results': { compare: 'strict', masks: [{ x: 270, y: 0, w: 70, h: 45, why: 'fps counter' }], what: 'Menu open, Music section scrolled to the BeatSaver results for the query (UI only; results come from the live BeatSaver API, so a changed catalogue shows up as a diff)' },
  'test-running-flat': { compare: 'loose', masks: FLAT_MASKS, what: 'Visual Test running, menu closed, flat view: environment, track, HUD and the Enter VR button; notes move, so compared loosely' },
  'vr-entered': { compare: 'loose', masks: [...LANE, ...NEAR_SIDES], what: 'Just after Enter VR: headset view of the environment and track at standing height (emulated Quest 3 left eye)' },
  'vr-sabers': { compare: 'loose', masks: LANE, what: 'Both controllers held in front of the shoulders: both sabers visible in the headset view' },
  'vr-after-hit': { compare: 'loose', masks: [...LANE, ...NEAR_SIDES], what: 'Right after the first scored controller hit, both sabers held in front again (score registered; the sliced note has passed)' },
  'flat-after-exit': { compare: 'loose', masks: FLAT_MASKS, what: 'After Exit VR: flat camera and canvas restored, Enter VR button back' },
  'vr-play-tpose-prompt': { compare: 'loose', masks: LANE, what: 'Play in VR: calibrating, in-world HUD "Get ready / Hold a T-pose", controllers at the sides' },
  'vr-play-track-floor': { compare: 'loose', masks: [{ x: 0, y: 0, w: 1280, h: 300, why: 'upper view: notes approach along the track at song-dependent times' }], what: 'Play in VR, headset pitched down: the track runs past the hit plane and ramps onto the frutiger-aero floor north edge; theme note colours' },
  'vr-play-countdown': { compare: 'loose', masks: LANE, optional: true, what: 'Play in VR: T-pose held, in-world countdown numeral (only captured when the run is still counting down)' },
  'vr-play-playing-hud': { compare: 'loose', masks: [...LANE, ...NEAR_SIDES], what: 'Play in VR: playing, in-world Score / Combo HUD, both sabers held in front' },
  'vr-play-paused': { compare: 'loose', masks: LANE, what: 'Play in VR: B pressed, in-world Paused HUD with score and "A / X: resume"' },
  'vr-hands-equipment': { compare: 'loose', masks: [...LANE, ...NEAR_SIDES], what: 'Visual Test in VR with tracked hands (no controllers): both hands held in front of the shoulders with the Boxing gloves on them (the imported map yields a Boxing variant)' },
  'vr-hands-after-hit': { compare: 'loose', masks: [...LANE, ...NEAR_SIDES], what: 'Tracked hands, Boxing: right after the first scored bare-hand punch, both hands held in front again' },
  'vr-boxing-tpose': { compare: 'loose', masks: LANE, optional: true, what: 'Boxing Play in VR: calibrating, in-world HUD "Get ready / Hold a T-pose", controllers at the sides (Boxing variant selected)' },
  'vr-boxing-playing': { compare: 'loose', masks: [...LANE, ...NEAR_SIDES], what: 'Boxing Play in VR after real punches scored: B pressed, in-world Paused HUD with the score, both gloves held in front (paused so the targets do not move)' },
  'vr-dev-overlay': { compare: 'loose', masks: [...LANE, { x: 0, y: 300, w: 430, h: 420, why: 'outer Beat Saber lanes (0.6 m) pass the headset at song-dependent times' }], what: 'Dev mode on, Play in VR, playing: world-space dev panel to the right of the view (four ratings R x 100 and sigma, blend and score, level now, next switch, controller log); numbers change, so compared loosely' },
  'flat-dev-overlay': { compare: 'loose', masks: FLAT_MASKS, what: 'Dev mode on, after Exit VR: Play paused in the flat view with the dev overlay panel in the top-right corner (monospace, semi-transparent)' },
  'handoff-menu-vr': { compare: 'loose', masks: [{ x: 0, y: 470, w: 1280, h: 250, why: 'animated water/ground ripples' }, { x: 0, y: 170, w: 260, h: 120, why: 'drifting cloud' }, { x: 1080, y: 170, w: 200, h: 120, why: 'drifting cloud' }], build: HANDOFF_BUILD, what: 'VR menu handoff page: frutiger-aqua menu in VR (emulated Quest 3 left eye), playlist of the day preview open, controller ray on Play (before the trigger)' },
  'handoff-loading': { compare: 'loose', masks: AQUA_WORLD, build: HANDOFF_BUILD, what: 'VR menu handoff, one scene and one session: menu targets sunk away, the aqua sea and sky kept, gameplay lane under the athlete, in-world "Loading song" panel with the first map name while it imports from BeatSaver' },
  'handoff-tpose': { compare: 'loose', masks: AQUA_WORLD, build: HANDOFF_BUILD, what: 'VR menu handoff, one scene: first map imported, camera-free Play calibrating in the aqua world, in-world "Hold a T-pose" prompt, controllers at the sides' },
  'handoff-track-floor': { compare: 'loose', masks: [{ x: 0, y: 0, w: 1280, h: 300, why: 'upper view: notes approach along the track at song-dependent times' }, { x: 0, y: 300, w: 380, h: 420, why: 'animated aqua sea left of the track and floor' }, { x: 900, y: 300, w: 380, h: 420, why: 'animated aqua sea right of the track and floor' }], build: HANDOFF_BUILD, what: 'VR menu handoff, playing, headset pitched down: the track ramps onto the frutiger-aqua floor north edge under the athlete; aqua note colours' },
  'handoff-playing': { compare: 'loose', masks: [{ x: 420, y: 220, w: 500, h: 500, why: 'track corridor and HUD panel: notes freeze at song-dependent positions; the score text varies by hit' }, { x: 1180, y: 360, w: 100, h: 200, why: 'right edge: a passing note' }, ...NEAR_SIDES], build: HANDOFF_BUILD, what: 'VR menu handoff: playing the menu playlist\'s first map after a scored controller hit, in-world Score / Combo HUD, both sabers held in front' }
};

async function compareImages(browser, actualPng, goldenPng, spec) {
  const page = await browser.newPage();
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
        const i = (py * w + px) * 4, grey = (pa[i] + pa[i + 1] + pa[i + 2]) / 6;
        if (masked(px, py)) { od.data.set([40, 40, 160, 255], i); continue; }
        compared++;
        const d = Math.max(Math.abs(pa[i] - pg[i]), Math.abs(pa[i + 1] - pg[i + 1]), Math.abs(pa[i + 2] - pg[i + 2]));
        if (d > threshold) { differing++; od.data.set([255, 0, 0, 255], i); } else od.data.set([grey, grey, grey, 255], i);
      }
      ox.putImageData(od, 0, 0);
      const blob = await out.convertToBlob({ type: 'image/png' });
      const bytes = new Uint8Array(await blob.arrayBuffer()); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return { ratio: compared ? differing / compared : 1, differing, compared, note: `${mode} ${w}x${h}`, diffPng: btoa(bin) };
    }, { a: actualPng.toString('base64'), g: goldenPng.toString('base64'), mode: spec.compare, masks: spec.masks, threshold: DIFF_THRESHOLD });
  } finally { await page.close(); }
}

// ---------- main ----------
const runLabel = urlArg ? 'public' : dev ? 'dev' : `local-${cspMode}`;
const outDir = path.join(repo, '.tmp/vr-e2e', runLabel);
mkdirSync(outDir, { recursive: true });
mkdirSync(path.join(goldensDir, 'candidates'), { recursive: true });
const iwerPath = process.env.AEROBEAT_IWER ?? path.resolve(repo, '../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js');
if (!existsSync(iwerPath)) { console.log(`FAIL setup :: IWER emulator not found at ${iwerPath} (set AEROBEAT_IWER)`); process.exit(1); }
const iwer = readFileSync(iwerPath, 'utf8');
// Realistic VR Boxing kinematics (m5ix.16), the same module the node harness and unit tests use, injected as window.__vrBoxing.
const vrBoxingKinematics = `;window.__vrBoxing = (() => { ${readFileSync(path.resolve(repo, 'scripts/vr-boxing-kinematics.js'), 'utf8').replace(/^export /gmu, '')}; return { athlete, tposeGrips, headPose, guardPoint, punchMotion, bodyToGrip }; })();`;

let server = null;
let url = urlArg;
let mediapipeDir = null;
if (!url && !dev && journeys.includes('adaptive-webcam')) {
  const { placeMediaPipeAssets } = await import('../design/theme-demo/mediapipe-assets.mjs');
  mediapipeDir = await placeMediaPipeAssets(path.join(repo, '.tmp/vr-e2e/site-root'));
}
if (!url) { const started = dev ? await startDevServer() : await startServer(cspMode === 'current' ? CURRENT_CSP : FIXED_CSP, mediapipeDir); server = started.server; url = started.url; }
if (server && !dev && journeys.length === 1 && journeys[0] === 'pinned-boxing') url = new URL('../boxing-height-test/index.html', url).href;
if (server && !dev && journeys.every((j) => j.startsWith(COMPARISON_PREFIX))) url = new URL('../boxing-comparison/index.html', url).href;
// The handoff page sits next to the VR review page under the same /review/ base (not served by --dev).
const handoffUrl = dev ? null : new URL('../vr-menu-handoff/index.html', url).href;
if (journeyFlag === 'all') {
  const reachable = handoffUrl ? await fetch(handoffUrl).then((r) => r.ok, () => false) : false;
  if (!reachable) { journeys = journeys.filter((j) => j !== 'handoff'); console.log(`  handoff journey skipped: ${handoffUrl ?? '(--dev)'} not reachable`); }
}
console.log(`target ${url}${dev ? ` (Vite dev server, working tree @${head}${dirty ? ' with uncommitted src/' : ''}, no CSP)` : server ? ` (local static server, CSP: ${cspMode === 'current' ? 'pre-fix public header (no BeatSaver)' : 'fixed public header (BeatSaver allowed)'})` : ''}; journeys: ${journeys.join(', ')}`);

// Webcam Play needs a camera: Chromium's fake capture device behind the real getUserMedia, permission auto-granted.
const webcamArgs = journeys.includes('adaptive-webcam') ? ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] : [];
// Spark-only browser mode reuses this exact journey against an owned remote Playwright server.
const browser = flag('browser-ws') ? await chromium.connect(String(flag('browser-ws'))) : await chromium.launch({ headless: flag('headed') !== true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', ...webcamArgs] });
const captures = [];
const pageErrors = [], cspViolations = [];
let releaseProof = null;

/**
 * Test-only recorder (runs in the page right after IWER): wraps navigator.xr.requestSession and the
 * dispatch of WebXR input "select" and session "end" events, to show whether a new session is
 * requested synchronously inside the select event (Quest needs that user activation), plus every
 * trusted (real) click on the page.
 */
function recordXrActivation() {
  const rec = { selectDepth: 0, selects: 0, log: [], calls: [], clicks: [] };
  /** @type {any} */ (window).__xrActivation = rec;
  const dispatch = EventTarget.prototype.dispatchEvent;
  EventTarget.prototype.dispatchEvent = function (event) {
    const select = event?.type === 'select' && 'inputSource' in event, end = event?.type === 'end' && 'session' in event;
    if (end) rec.log.push({ t: performance.now(), kind: 'session-end' });
    if (!select && (event?.type === 'selectstart' || event?.type === 'selectend') && 'inputSource' in event) rec.log.push({ t: performance.now(), kind: event.type, sessionEnded: rec.log.some((x) => x.kind === 'session-end') });
    if (!select) return dispatch.call(this, event);
    rec.selects++; rec.selectDepth++; rec.log.push({ t: performance.now(), kind: 'select', hand: event.inputSource?.handedness ?? null });
    try { return dispatch.call(this, event); } finally { rec.selectDepth--; }
  };
  const xr = navigator.xr;
  if (xr) {
    const request = xr.requestSession.bind(xr);
    xr.requestSession = (mode, options) => {
      const call = { t: performance.now(), mode, insideSelect: rec.selectDepth > 0, userActivationActive: navigator.userActivation?.isActive ?? null, requiredFeatures: [...(options?.requiredFeatures ?? [])], result: 'pending' };
      rec.calls.push(call); rec.log.push({ t: call.t, kind: 'requestSession', insideSelect: call.insideSelect });
      const promise = request(mode, options);
      promise.then(() => { call.result = 'resolved'; }, (error) => { call.result = `rejected ${error?.name ?? ''}: ${error?.message ?? error}`; });
      return promise;
    };
  }
  window.addEventListener('click', (event) => { if (event.isTrusted) rec.clicks.push({ t: performance.now(), target: /** @type {Element} */ (event.target)?.tagName ?? null }); }, true);
}

/** One fresh browser context per journey (empty library, fresh emulated headset). */
async function openJourney(journey) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.on('pageerror', (e) => pageErrors.push(`[${journey}] ${e.message}${e.stack ? ` @ ${e.stack.split('\n').slice(1, 3).map((l) => l.trim()).join(' < ')}` : ''}`));
  const consoleLines = [];
  page.on('console', (m) => { const t = m.text(); consoleLines.push(t); if (/Content Security Policy/iu.test(t)) cspViolations.push(t.slice(0, 300)); else if (m.type() === 'error') pageErrors.push(`[${journey}] ${t.slice(0, 300)} @ ${m.location().url}`); });
  await page.addInitScript({ content: `${iwer}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();\n${vrBoxingKinematics}\n;(${recordXrActivation.toString()})();` });
  const sleep = (ms) => page.waitForTimeout(ms);
  const game = page.locator('aero-game');
  const shot = async (state) => {
    let buf = Buffer.alloc(0);
    for (let i = 0; i < 20; i++) { buf = await page.screenshot(); if (buf.length > 15000) break; await sleep(150); }
    writeFileSync(path.join(outDir, `${state}.png`), buf);
    captures.push({ state, buf });
  };
  return { context, page, game, sleep, shot, j: journey, consoleLines };
}

/** Steps 1 and 2a-2f: open the page, BeatSaver search -> import -> Easy -> Start/Test enabled. */
async function openAndImport({ page, game, sleep, shot, j }, captureMenu, preferBoxing = false, afterOpen = null) {
  // 1. Open the page.
  const response = await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await game.waitFor({ timeout: 30000 });
  const gameReady = () => page.waitForFunction(() => { const g = document.querySelector('aero-game'); return Boolean(g?.graph && g.shadowRoot?.querySelector('aero-beatsaver-browser')); }, null, { timeout: 60000 });
  await gameReady();
  if (afterOpen) { await afterOpen(); await gameReady(); }
  releaseProof = await page.evaluate(() => fetch(new URL('version.json', location.href)).then((r) => (r.ok ? r.json() : null)).then((v) => v?.product ?? null).catch(() => null)).catch(() => null);
  const bundle = await page.locator('script[type="module"][src]').first().getAttribute('src').catch(() => null);
  must(`${j} 1 open page`, response?.ok() === true, `HTTP ${response?.status()} version ${releaseProof} bundle ${bundle}`);

  // 2. Music: open the menu if needed, search BeatSaver, pick the map, Download, wait for the library.
  const menuButton = game.locator('[data-role="menu-button"]');
  if ((await menuButton.getAttribute('data-menu-state')) !== 'open') await menuButton.click();
  const beatsaver = game.locator('aero-beatsaver-browser');
  await beatsaver.locator("input[data-field='query']").fill(query);
  await beatsaver.getByRole('button', { name: 'Search', exact: true }).click();
  const status = beatsaver.locator('p[role="status"]').first();
  await page.waitForFunction(() => { const b = document.querySelector('aero-game')?.shadowRoot?.querySelector('aero-beatsaver-browser'); const s = b?.shadowRoot?.querySelector('p[role="status"]')?.textContent ?? ''; return !/Loading/u.test(s) && s !== '' && s !== 'Search or browse latest maps.'; }, null, { timeout: 30000 }).catch(() => {});
  const statusText = (await status.textContent())?.trim() ?? '';
  const resultCount = await beatsaver.locator("input[data-intent='beatsaver-select-map']").count();
  must(`${j} 2a BeatSaver search returns results`, resultCount > 0, `"${query}": ${statusText}${cspViolations.length ? ` | CSP: ${cspViolations[0]}` : ''}`);
  const resultCard = beatsaver.locator('label[part="result"]').filter({ hasText: new RegExp(`\\b${mapId}\\b`, 'iu') });
  const result = resultCard.locator("input[data-intent='beatsaver-select-map']");
  must(`${j} 2b map is in the results`, (await result.count()) === 1, `map ${mapId}`);
  await resultCard.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await sleep(500);
  if (captureMenu) await shot('menu-search-results');
  await result.check();
  const detail = beatsaver.locator('[part="detail"]');
  await detail.waitFor({ timeout: 15000 });
  const detailName = (await detail.locator('h3').textContent())?.trim() ?? '';
  // Version: a select when the map has several versions (pick the newest = first), else a fixed field.
  const versionSelect = beatsaver.locator("select[data-intent='beatsaver-version-select']");
  if (await versionSelect.count()) await versionSelect.selectOption({ index: 0 });
  // Difficulty: the full presenter has a select; the compact menu imports every difficulty and the choice is made in the library.
  const difficultySelect = beatsaver.locator("select[data-intent='beatsaver-difficulty-select']");
  if (await difficultySelect.count()) await difficultySelect.selectOption('Easy').catch(() => difficultySelect.selectOption({ index: 0 }));
  must(`${j} 2c map selected with a version`, detailName !== '' && detailName !== 'Selected map', `${detailName}; version ${await detail.locator('output[aria-label="Version"], select[aria-label="Version"]').first().evaluate((e) => /** @type {HTMLOutputElement} */ (e).value || e.textContent).catch(() => '?')}`);
  const importStart = Date.now();
  await beatsaver.locator("button[data-intent='beatsaver-import']").click();
  const progress = game.locator('aero-content-import-progress');
  const library = game.locator('aero-content-library');
  await page.waitForFunction(() => {
    const g = document.querySelector('aero-game')?.shadowRoot; const p = g?.querySelector('aero-content-import-progress')?.shadowRoot?.textContent ?? '';
    return /Complete/u.test(p) && Boolean(g?.querySelector('aero-content-library')?.shadowRoot?.querySelector("input[data-intent='library-select']:checked"));
  }, null, { timeout: 120000 }).catch(() => {});
  const progressText = ((await progress.evaluate((e) => e.shadowRoot?.querySelector('section')?.textContent ?? '')) || '').replace(/\s+/gu, ' ').trim();
  const selectedSong = await library.locator("input[data-intent='library-select']:checked").getAttribute('aria-label').catch(() => null);
  must(`${j} 2d import completes and the song is selected in the library`, /Complete/u.test(progressText) && selectedSong !== null, `${selectedSong} in ${((Date.now() - importStart) / 1000).toFixed(1)} s; progress "${progressText.slice(0, 80)}"`);
  const libDifficulty = library.locator("select[data-intent='library-difficulty-select']");
  if (await libDifficulty.count()) {
    const easy = await libDifficulty.locator('option').evaluateAll((options) => options.find((o) => /easy/iu.test(o.textContent ?? ''))?.getAttribute('value') ?? null);
    if (easy) await libDifficulty.selectOption(easy);
    await sleep(800);
  }
  const difficultyLabel = await library.locator('[part="difficulty-select"]').first().evaluate((e) => (e instanceof HTMLSelectElement ? e.selectedOptions[0]?.textContent : e.textContent) ?? '').catch(() => '');
  // web-ui efa45a6 (3r8t.4) removed the Difficulty select: the game then picks the difficulty itself.
  const hasDifficultyUi = (await libDifficulty.count()) > 0 || (await difficultySelect.count()) > 0;
  step(`${j} 2e Easy difficulty chosen${hasDifficultyUi ? '' : ' (no Difficulty select in this build: not applicable)'}`, !hasDifficultyUi || /easy/iu.test(difficultyLabel), difficultyLabel.replace(/\s+/gu, ' ').trim());

  // 2f. Start and Test enable once the imported song is selected and playable (no camera needed).
  // Both stay disabled while !element.downloadedPlayable(); if they do, capture why, then select the
  // song in the library as a person would and check again.
  let enabled = await actionsEnabled(page);
  if (!enabled) {
    console.log(`  Start/Test still disabled 20 s after import; state: ${JSON.stringify(await playableState(game))}`);
    await shot(`diagnostic-${j}-actions-disabled`);
    const songRadio = library.locator("input[data-intent='library-select']").first();
    if (await songRadio.count()) { await songRadio.check({ force: true }); await sleep(1500); }
    enabled = await actionsEnabled(page);
    console.log(`  after selecting the song in the library (Test ${enabled ? 'enabled' : 'still disabled'}): ${JSON.stringify(await playableState(game))}`);
  }
  // The library selection settles asynchronously after import (m5ix.15): wait for it, not just the buttons.
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return !g.pendingLibrarySelection && g.downloadedPlayable(); }, null, { timeout: 20000 }).catch(() => {});
  const ready = await playableState(game);
  must(`${j} 2f Start and Test enable after import (song playable, no camera)`, enabled && ready.downloadedPlayable === true, JSON.stringify({ downloadedPlayable: ready.downloadedPlayable, pending: ready.pendingLibrarySelection, start: ready.start, test: ready.test, content: ready.content.state, package: ready.content.packageId, variant: ready.content.selectedVariant?.variantId }));
  // Flow for the controller journeys; the hands journey takes Boxing when the map yields a Boxing variant.
  const modeRadio = (rulesetId) => game.locator(`aero-prototype-selector input[data-intent='gameplay-mode-select'][value='${rulesetId}']`);
  let mode = 'flow';
  if (preferBoxing && await modeRadio('boxing_collider_v1').count()) {
    await modeRadio('boxing_collider_v1').check();
    await page.waitForFunction(() => /^boxing_collider/u.test((/** @type {any} */ (document.querySelector('aero-game'))).graph.content.getSnapshot().selectedVariant?.rulesetId ?? ''), null, { timeout: 8000 }).catch(() => {});
    const chosen = await game.evaluate((g) => ({ rulesetId: g.graph.content.getSnapshot().selectedVariant?.rulesetId ?? null, variants: (g.graph.content.getSnapshot().variants ?? []).map((v) => v.rulesetId), error: g.lastError?.code ?? null }));
    if (/^boxing_collider/u.test(chosen.rulesetId ?? '')) mode = 'boxing';
    console.log(`  mode radio Boxing -> ${mode === 'boxing' ? 'Boxing variant selected' : 'no Boxing variant, falling back to Flow'} ${JSON.stringify(chosen)}`);
  }
  if (mode === 'flow') await modeRadio('flow_colliders_v1').check();
  return { library, mode };
}

const actionsEnabled = (page) => page.waitForFunction(() => { const r = document.querySelector('aero-game')?.shadowRoot?.querySelector('aero-session-actions')?.shadowRoot; const t = r?.querySelector("button[data-intent='session-test']"), st = r?.querySelector("button[data-intent='session-start']"); return t instanceof HTMLButtonElement && st instanceof HTMLButtonElement && !t.disabled && !st.disabled; }, null, { timeout: 20000 }).then(() => true, () => false);
const playableState = (game) => game.evaluate((g) => {
  const c = g.graph.content.getSnapshot(), lv = g.libraryView, r = g.shadowRoot.querySelector('aero-session-actions').shadowRoot;
  const btn = (i) => { const b = r.querySelector(`button[data-intent='${i}']`); return b ? { disabled: b.disabled, busy: b.getAttribute('aria-busy') } : null; };
  return {
    downloadedPlayable: g.downloadedPlayable(), selectedDownloadedContentPlayable: g.selectedDownloadedContentPlayable(), pendingLibrarySelection: Boolean(g.pendingLibrarySelection),
    start: btn('session-start'), test: btn('session-test'), prerequisite: r.querySelector('#session-actions-prerequisite')?.textContent ?? null,
    libraryView: { selectedCollectionId: lv.selectedCollectionId, selectedPackageId: lv.selectedPackageId, collections: (lv.collections ?? []).map((x) => ({ collectionId: x.collectionId, activePackageId: x.activePackageId, songName: x.songName, difficulties: (x.difficulties ?? []).map((d) => `${d.difficultyId}:${d.packageId}`) })), state: lv.state, error: lv.errorMessage ?? null },
    content: { state: c.state, packageId: c.packageId, selectedVariant: c.selectedVariant ? { variantId: c.selectedVariant.variantId, mode: c.selectedVariant.mode, rulesetId: c.selectedVariant.rulesetId } : null, events: c.resolvedEvents?.length ?? 0, error: c.error ?? null },
    libraryUi: (g.shadowRoot.querySelector('aero-content-library')?.shadowRoot?.textContent ?? '').replace(/\s+/gu, ' ').trim().slice(0, 240),
    lastError: g.lastError?.message ?? null
  };
});

/**
 * Page-side controller / hand driver. Judge space: column c centre x = c, row r centre y = 2 - r (Flow);
 * Boxing rows sit at 1 + topRowReach, 1, 1 - bottomRowReach. The live calibration
 * (element.xrPresentation.calibration) maps metres: judge x = 1.5 + right / cellMetres,
 * judge y = 1 + (height - shoulderHeightM) / cellMetres, hit plane hitPlaneDistanceM ahead of the body
 * centre. input 'controllers' moves the IWER controllers (grip = controller pose); input 'hands' pins
 * each IWER tracked hand's middle-finger metacarpal joint (the palm centre the renderer reads) at the
 * point, with that wrist rotation (WebXR wrist -Z runs along the fingers, like the grip's -Z).
 * Flow swings hold the blade (grip -Z / fingers) pitched 60 degrees up from forward. Boxing punches are
 * real 3D motions in metres (VR Play only scores a punch whose glove moves >= 3 WU/s at contact, mostly
 * along the punch): a 160 ms eased path start -> through the target -> follow-through ~0.3 m past the hit
 * plane, timed so the glove reaches the target on the beat:
 * straight = from the guard 0.25 m behind the hit plane, at the target, straight forward (-Z);
 * hook = from 0.6 m out to the hand's side and 0.1 m behind, sweeping inward across the target (0.1.1: on the
 * punching hand's own side, inner column) and on across the body; uppercut = from 0.5 m below the target rising up through it.
 * The emulated headset hands the judge each controller pose about one XR frame late (headless SwiftShader
 * renders ~15 frames/s), so punches start early by the measured frame interval. Target heights follow the judge
 * (element.boxingHeightTuning: in VR row targets sit at the T-pose shoulders). A 'held' plan parks the
 * glove still at the target on the hit plane (must not score in VR Play).
 * A 4 ms timer follows the audio clock, so the swing needs no Node round trip.
 */
async function installSwingDriver(game, input = 'controllers', comparisonTiers = false) {
  await game.evaluate((g, [inputKind, tiered]) => {
    const w = /** @type {any} */ (window);
    w.__pulses = []; const r = g.graph.renderer, original = r.pulseXrHaptics.bind(r);
    r.pulseXrHaptics = (hand, intensity, ms) => { w.__pulses.push({ hand, intensity, ms }); return original(hand, intensity, ms); };
    const DIRS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0], 'up-left': [-Math.SQRT1_2, Math.SQRT1_2], 'up-right': [Math.SQRT1_2, Math.SQRT1_2], 'down-left': [-Math.SQRT1_2, -Math.SQRT1_2], 'down-right': [Math.SQRT1_2, -Math.SQRT1_2] };
    const NAMES = ['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right'];
    const yawQ = (yaw) => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
    const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    const pitchQ = (deg) => { const h = deg * Math.PI / 360; return [Math.sin(h), 0, 0, Math.cos(h)]; };
    w.__swing = {
      input: inputKind, plan: null,
      toMetres(c, jx, jy, depthM = 0) { const right = (jx - 1.5) * c.cellMetres, up = c.shoulderHeightM + (jy - 1) * c.cellMetres, f = c.hitPlaneDistanceM + depthM, s = Math.sin(c.facingYawRad), co = Math.cos(c.facingYawRad); return [c.bodyCentreM.x + right * co - f * s, up, c.bodyCentreM.z - right * s - f * co]; },
      pose(hand, jx, jy, pitchDeg, depthM = 0) {
        const c = g.xrPresentation.calibration, p = this.toMetres(c, jx, jy, depthM), q = mul(yawQ(c.facingYawRad), pitchQ(pitchDeg));
        if (this.input === 'hands') { w.__xrDevice.hands[hand].setPin({ anchor: 'middle-finger-metacarpal', target: p, wristRotation: q }); return; }
        const d = w.__xrDevice.controllers[hand]; d.position.set(...p); d.quaternion.set(...q);
      },
      rest() { this.pose('left', -0.6, -0.7, 0); this.pose('right', 3.6, -0.7, 0); },
      hold() { this.pose('left', 1, 1, 0); this.pose('right', 2, 1, 0); },
      direction(beat) { const name = typeof beat.direction === 'number' ? NAMES[beat.direction] : beat.direction; return DIRS[name] ?? DIRS.down; },
      frameMs: 0, lastPoses: null, lastPoseMs: null,
      /** Running estimate of the song ms between XR pose frames the judge receives. */
      watchFrames() {
        const poses = g.currentEquipmentPoses; if (!poses || poses === this.lastPoses) return;
        const now = g.graph.audio.getClockSnapshot().positionSeconds * 1000;
        if (this.lastPoseMs !== null && now > this.lastPoseMs && now - this.lastPoseMs < 400) this.frameMs = this.frameMs ? this.frameMs * 0.9 + (now - this.lastPoseMs) * 0.1 : now - this.lastPoseMs;
        this.lastPoses = poses; this.lastPoseMs = now;
      },
      /** Punch / held plans: eased travel along from -> through -> to (judge x/y, depth d in metres past the hit plane). */
      followPath(p, now) {
        const t = Math.max(0, Math.min(1, (now - p.startMs) / p.durationMs)), e = t * t * (3 - 2 * t);
        const pts = [p.from, p.through, p.to], m = g.xrPresentation.calibration.cellMetres;
        const len = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, (b.d - a.d) / m), l1 = len(pts[0], pts[1]), l2 = len(pts[1], pts[2]), total = l1 + l2 || 1;
        const [a, b, f] = e * total <= l1 ? [pts[0], pts[1], l1 ? e * total / l1 : 1] : [pts[1], pts[2], l2 ? (e * total - l1) / l2 : 1];
        this.pose(p.hand, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 0, a.d + (b.d - a.d) * f);
      },
      tick() {
        this.watchFrames();
        const p = this.plan; if (!p || !g.xrPresentation) return;
        const now = g.graph.audio.getClockSnapshot().positionSeconds * 1000;
        if (p.kind === 'kin') this.kinPose(p, now);
        else if (p.kind === 'punch' || p.kind === 'held') this.followPath(p, now);
        else { const t = Math.max(0, Math.min(1, (now - (p.atMs - p.durationMs / 2)) / p.durationMs)), s = (t - 0.5) * p.lengthCells; this.pose(p.hand, p.jx + p.dir[0] * s, p.jy + p.dir[1] * s, 60); }
        this.pose(p.hand === 'left' ? 'right' : 'left', p.hand === 'left' ? 3.6 : -0.6, -0.7, 0);
      },
      /** Athlete for the realistic Boxing motions: stature from the emulated headset's eye height (eyes = 0.936 H). */
      athlete() { const head = w.__xrDevice.position; return w.__vrBoxing.athlete(head.y / 0.936); },
      /** T-pose grips of that athlete (arms level at the shoulders), under the headset. */
      tposeGrips() { const head = w.__xrDevice.position, t = w.__vrBoxing.tposeGrips(this.athlete()); return [t.left, t.right].map((g) => [head.x + g.position.x, g.position.y, head.z + 0.08 + g.position.z]); },
      /** A body-frame sample (right, up, forward from the calibrated body centre) -> controller pose in the reference space. */
      kinPose(p, now) {
        const c = g.xrPresentation.calibration, sample = p.held ? p.heldSample : p.motion.at(now - p.atMs + p.leadMs), grip = w.__vrBoxing.bodyToGrip(p.athlete, p.hand, sample);
        const s = Math.sin(c.facingYawRad), co = Math.cos(c.facingYawRad), r = grip.position.x, f = -grip.position.z;
        const d = w.__xrDevice.controllers[p.hand]; d.position.set(c.bodyCentreM.x + r * co - f * s, grip.position.y, c.bodyCentreM.z - r * s - f * co);
        const q = mul(yawQ(c.facingYawRad), [grip.orientation.x, grip.orientation.y, grip.orientation.z, grip.orientation.w]); d.quaternion.set(...q);
      },
      /** Flow notes and Boxing punches of the selected variant: [{event, hand, kind}]. */
      targets() {
        return g.graph.content.getSnapshot().resolvedEvents.flatMap((e) => {
          const b = e.authoredBeat;
          if (b?.type === 'note' && (b.hand === 'left' || b.hand === 'right') && Number.isInteger(b.placement)) return [{ event: e, hand: b.hand, kind: 'swing' }];
          if (/^(straight|hook|uppercut)_(left|right)$/u.test(b?.type ?? '') && Number.isInteger(e.spatialTarget?.targetCell ?? b?.spatialTarget?.targetCell)) return [{ event: e, hand: b.type.endsWith('_left') ? 'left' : 'right', kind: 'punch' }];
          return [];
        });
      },
      /** Judge-space target centre of a Boxing punch (x = column; y as the judge places it). */
      punchTarget(target) {
        const e = target.event, b = e.authoredBeat, cell = e.spatialTarget?.targetCell ?? b.spatialTarget.targetCell, row = Math.floor(cell / 4), family = b.type.slice(0, b.type.indexOf('_'));
        const tuning = typeof g.boxingHeightTuning === 'function' ? g.boxingHeightTuning(g.graph) : null, setup = g.activeSessionSetup ?? g.desiredGameSetup ?? {};
        const jy = tuning ? tuning.shoulderWorldY + (tuning.offsets?.[family] ?? 0) + (tiered ? (1 - row) * (tuning.tierSpacingWorldUnits ?? 0) : 0) : row === 0 ? 1 + (setup.topRowReachWU ?? 0.25) : row === 2 ? 1 - (setup.bottomRowReachWU ?? 0.25) : 1;
        return { jx: cell % 4, jy, family };
      },
      aim(target, held = false) {
        const e = target.event, b = e.authoredBeat;
        if (target.kind === 'punch' && this.input === 'controllers' && w.__vrBoxing) {
          // Realistic punch (scripts/vr-boxing-kinematics.js): guard -> minimum-jerk stroke at 4 m/s peak
          // (straight in line to 95% extension, hook arcing across at shoulder height with the elbow at 90 deg,
          // uppercut rising from the chest) -> retract. It reaches the target on the beat, one XR frame early.
          const { jx, jy, family } = this.punchTarget(target), c = g.xrPresentation.calibration, a = this.athlete();
          const tb = { right: (jx - 1.5) * c.cellMetres, up: c.shoulderHeightM + (jy - 1) * c.cellMetres };
          const motion = w.__vrBoxing.punchMotion(a, family, target.hand, tb, c.hitPlaneDistanceM, 4);
          const heldSample = { p: { right: tb.right, up: tb.up, forward: c.hitPlaneDistanceM - 0.06 }, thumb: { right: 0, up: 1, forward: 0 } };
          const leadMs = Math.min(150, this.frameMs);
          this.plan = { kind: 'kin', held, family, eventId: e.eventId, hand: target.hand, athlete: a, motion, heldSample, atMs: e.centerTimestampMs, leadMs: +leadMs.toFixed(1), strokeMs: Math.round(motion.strokeMs), aimMissM: +motion.aimDistanceM.toFixed(3),
            from: motion.at(motion.startMs).p, to: motion.aimPoint };
        } else if (target.kind === 'punch') {
          const { jx, jy, family } = this.punchTarget(target), m = (metres) => metres / g.xrPresentation.calibration.cellMetres, out = target.hand === 'left' ? -1 : 1;
          // Hooks and uppercuts cross the target just in front of the hit plane, so the glove still overlaps the
          // target's depth when it arrives sideways / from below (the target keeps flying toward the athlete).
          const through = { x: jx, y: jy, d: held || family === 'straight' ? 0 : -0.04 };
          const [from, to] = held ? [through, through]
            : family === 'hook' ? [{ x: jx + out * m(0.6), y: jy, d: -0.1 }, { x: jx - out * m(0.35), y: jy, d: 0.3 }]
            : family === 'uppercut' ? [{ x: jx, y: jy - m(0.5), d: -0.08 }, { x: jx, y: jy + m(0.3), d: 0.3 }]
            : [{ x: jx, y: jy, d: -0.25 }, { x: jx, y: jy, d: 0.3 }];
          // Start so the eased path reaches `through` on the beat, one XR frame early (see above).
          const cl = g.xrPresentation.calibration.cellMetres, dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, (b.d - a.d) / cl), share = dist(from, through) / (dist(from, through) + dist(through, to) || 1);
          let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (mid * mid * (3 - 2 * mid) < share) lo = mid; else hi = mid; }
          const durationMs = 160, leadMs = Math.min(150, this.frameMs);
          this.plan = { kind: held ? 'held' : 'punch', family, eventId: e.eventId, hand: target.hand, from, through, to, atMs: e.centerTimestampMs, durationMs, leadMs: +leadMs.toFixed(1), startMs: e.centerTimestampMs - lo * durationMs - leadMs };
        } else {
          const col = b.placement % 4, row = Math.floor(b.placement / 4);
          this.plan = { kind: 'swing', eventId: e.eventId, hand: b.hand, jx: col, jy: 2 - row, dir: this.direction(b), atMs: e.centerTimestampMs, durationMs: 360, lengthCells: 2.4 };
        }
        this.tick(); return this.plan;
      }
    };
    clearInterval(w.__swingTimer);
    w.__swingTimer = setInterval(() => w.__swing.tick(), 4);
  }, [input, comparisonTiers]);
}

/** Swing (Flow) or punch (Boxing) at successive clear upcoming notes of the imported song until one is a hit (12 tries / 90 s). */
async function hitRealNote({ game, sleep }) {
  const deadline = Date.now() + 90000;
  const tried = new Set();
  let hit = null, attempts = 0;
  while (!hit && attempts < 12 && Date.now() < deadline) {
    const next = await game.evaluate((g, triedIds) => {
      const now = g.graph.audio.getClockSnapshot().positionSeconds * 1000;
      const swing = /** @type {any} */ (window).__swing, targets = swing.targets();
      // Next note at least 0.9 s ahead whose same-hand neighbours are >= 0.45 s away (room for one clean swing).
      const pick = targets.find((t, i) => t.event.centerTimestampMs > now + 900 && !triedIds.includes(t.event.eventId) && !targets.some((o, k) => k !== i && o.hand === t.hand && Math.abs(o.event.centerTimestampMs - t.event.centerTimestampMs) < 450));
      if (!pick) return { now, pick: null };
      const plan = swing.aim(pick);
      return { now, pick: { eventId: pick.event.eventId, centerTimestampMs: pick.event.centerTimestampMs, hand: pick.hand, kind: pick.kind, authoredBeat: pick.event.authoredBeat, cell: pick.event.spatialTarget?.targetCell ?? pick.event.authoredBeat?.spatialTarget?.targetCell ?? pick.event.authoredBeat?.placement }, plan };
    }, [...tried]);
    if (!next.pick) { await sleep(1000); attempts++; continue; }
    attempts++; tried.add(next.pick.eventId);
    const b = next.pick.authoredBeat;
    await sleep(Math.max(0, next.pick.centerTimestampMs - next.now + 700));
    const judgement = await game.evaluate((g, id) => g.graph.gameplay.getJudgements().find((x) => x.eventId === id && !x.shadow) ?? null, next.pick.eventId);
    const result = judgement ? `${judgement.result}${judgement.diagnostics?.length ? ' ' + judgement.diagnostics.join(',') : ''}` : 'not judged yet';
    const cell = next.pick.cell;
    console.log(`  attempt ${attempts}: ${next.pick.hand} ${next.pick.kind === 'punch' ? b.type : 'note'} ${next.pick.eventId} at ${(next.pick.centerTimestampMs / 1000).toFixed(2)} s, cell ${cell} (col ${cell % 4}, row ${Math.floor(cell / 4)})${next.pick.kind === 'swing' ? `, direction ${b.direction}` : ''} -> ${result}`);
    if (judgement && judgement.result !== 'miss' && judgement.result !== 'ignored') hit = { ...judgement, hand: next.pick.hand, kind: next.pick.kind };
  }
  await game.evaluate(() => { /** @type {any} */ (window).__swing.plan = null; });
  const after = await game.evaluate((g) => { const s = g.graph.gameplay.getSnapshot(); return { partitions: s.scorePartitions.map((p) => ({ partitionId: String(p.partitionId), score: Number(p.score ?? 0), combo: p.combo })), pulses: /** @type {any} */ (window).__pulses, judged: g.graph.gameplay.getJudgements().filter((x) => !x.shadow).map((x) => x.result) }; });
  return { hit, attempts, after };
}
const partitionLabel = (p) => ({ partition: `${p.partitionId.split('|').slice(0, 4).join('|')}…${p.partitionId.split('|').pop()}`, score: p.score, combo: p.combo });

/**
 * VR track join (m5ix.22): the theme kit's colours and floor as the renderer holds them, the rendered ramp (scene model
 * object kind 'track_ramp', entity 'track-join-ramp') and its bottom edge mapped back to reference metres through the
 * XR rig entity (hosted: the host's athlete rig): presentation -> worldRoot world -> inverse rig world. Distances are
 * measured from the calibrated body centre along the facing direction.
 */
const trackJoinState = (game) => game.evaluate((g) => {
  const r = g.graph.renderer, pc = r.playcanvas, c = g.xrPresentation.calibration, d = r.describe(), join = d.xr.trackJoin, objects = r.lastModel?.objects ?? [];
  const ramp = objects.find((o) => o.kind === 'track_ramp')?.ramp ?? null, track = objects.find((o) => o.kind === 'track') ?? null, entity = r.worldRoot.findByName('track-join-ramp');
  const toRef = r.xr.rig.getWorldTransform().clone().invert(), root = r.worldRoot.getWorldTransform(), worldY = ramp ? +root.transformPoint(new pc.Vec3(0, ramp.bottomY, ramp.edgeZ), new pc.Vec3()).y.toFixed(3) : null;
  const ref = (x, y, z) => toRef.transformPoint(root.transformPoint(new pc.Vec3(x, y, z), new pc.Vec3()), new pc.Vec3());
  const s = Math.sin(c.facingYawRad), co = Math.cos(c.facingYawRad), round = (v) => +v.toFixed(3);
  const body = (p) => { const dx = p.x - c.bodyCentreM.x, dz = p.z - c.bodyCentreM.z; return { aheadM: round(-dx * s - dz * co), rightM: round(dx * co - dz * s), heightM: round(p.y) }; };
  const bottom = ramp ? body(ref(0, ramp.bottomY, ramp.edgeZ)) : null, a = ramp ? ref(-ramp.bottomWidth / 2, ramp.bottomY, ramp.edgeZ) : null, b = ramp ? ref(ramp.bottomWidth / 2, ramp.bottomY, ramp.edgeZ) : null;
  return {
    themeKitId: g.themeKitId, gameplayTheme: d.gameplayTheme, floor: d.xr.floor, join: join && Object.fromEntries(Object.entries(join).map(([k, v]) => [k, round(v)])),
    ramp: ramp && Object.fromEntries(Object.entries(ramp).map(([k, v]) => [k, round(v)])), trackNearZ: track ? round(track.position.z + 36) : null,
    rampEntity: { exists: Boolean(entity), enabled: Boolean(entity?.enabled), owned: entity === r.trackRamp?.entity },
    bottom, bottomWorldY: worldY, joinWidthM: a && b ? round(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)) : null,
    // Song colours never reach gameplay: every hand-coloured (left/right) object carries its theme hand colour (or the miss
    // grey); neutral objects (guidance bands) keep the renderer's fixed receptor colour.
    songColoured: objects.filter((o) => (o.role === 'left' || o.role === 'right') && o.appearanceColor !== null && o.appearanceColor !== undefined && !(o.state === 'miss' && o.appearanceColor === '#2a3038') && o.appearanceColor.toUpperCase() !== String(o.role === 'left' ? d.gameplayTheme?.noteColors.left : o.role === 'right' ? d.gameplayTheme?.noteColors.right : null).toUpperCase()).map((o) => `${o.kind}:${o.role}:${o.appearanceColor}`).slice(0, 6),
    coloured: objects.filter((o) => (o.role === 'left' || o.role === 'right') && o.appearanceColor).length
  };
});
const sameTheme = (t, want) => [t?.noteColors?.left, t?.noteColors?.right, t?.playfieldColor].map((v) => String(v).toUpperCase()).join() === [want.left, want.right, want.playfield].join();

/** Pitch the emulated headset down by `deg` (about its own X axis) so the floor at the feet and the track's north join are in view; returns a restore function. */
async function lookDown(page, deg) {
  const saved = await page.evaluate((a) => {
    const q = /** @type {any} */ (window).__xrDevice.quaternion, was = [q.x, q.y, q.z, q.w], h = -a * Math.PI / 360, p = [Math.sin(h), 0, 0, Math.cos(h)];
    const m = (x, y) => [x[3] * y[0] + x[0] * y[3] + x[1] * y[2] - x[2] * y[1], x[3] * y[1] - x[0] * y[2] + x[1] * y[3] + x[2] * y[0], x[3] * y[2] + x[0] * y[1] - x[1] * y[0] + x[2] * y[3], x[3] * y[3] - x[0] * y[0] - x[1] * y[1] - x[2] * y[2]];
    q.set(...m(was, p)); return was;
  }, deg);
  return () => page.evaluate((was) => /** @type {any} */ (window).__xrDevice.quaternion.set(...was), saved);
}

/** Step 3: Test, then Enter VR; returns the flat view to compare on exit and the VR button. */
async function testThenEnterVr({ page, game, sleep, shot, j }, modeLabel, captureFlat) {
  const testButton = game.locator("aero-session-actions button[data-intent='session-test']");
  must(`${j} 3 ${modeLabel} chosen; Test still enabled`, await actionsEnabled(page), '');
  await testButton.click();
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); const s = g?.graph?.gameplay.getSnapshot().session; return s?.purpose === 'visual_test' && s?.state === 'playing' && g.graph.audio.getClockSnapshot().playing === true; }, null, { timeout: 60000 }).catch(() => {});
  const testState = await game.evaluate((g) => { const s = g.graph.gameplay.getSnapshot(); return { purpose: s.session?.purpose, state: s.session?.state, mode: g.graph.content.getSnapshot().selectedVariant?.mode ?? null, events: g.graph.content.getSnapshot().resolvedEvents?.length ?? 0, clock: +g.graph.audio.getClockSnapshot().positionSeconds.toFixed(2), error: g.lastError?.message ?? null }; });
  must(`${j} 3a Test starts a ${modeLabel} Visual Test with the imported song`, testState.purpose === 'visual_test' && testState.state === 'playing' && testState.events > 0, JSON.stringify(testState));
  const vrButton = game.locator('[data-role="vr-button"]');
  await vrButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  must(`${j} 3b Enter VR button shown in Visual Test`, await vrButton.isVisible(), (await vrButton.textContent()) ?? '');
  await sleep(1500);
  if (captureFlat) await shot('test-running-flat');
  const flat = await game.evaluate((g) => { const c = g.canvasElement(), cam = g.graph.renderer.cameraEntity; return { w: c.width, h: c.height, loop: Boolean(g.frameLoop), parent: cam.parent?.name ?? null }; });
  await vrButton.click();
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return g.graph.renderer.describe().xr.presenting && g.xrPresentation?.recentred === true; }, null, { timeout: 15000 }).catch(() => {});
  const xr = await game.evaluate((g) => ({ ...g.graph.renderer.describe().xr, feedback: g.testAutomaticFeedbackEnabled, calibration: g.xrPresentation?.calibration ?? null, label: g.shadowRoot.querySelector('[data-role="vr-button"]').textContent }));
  must(`${j} 3c Enter VR presents an immersive session (automatic feedback off)`, xr.presenting === true && xr.feedback === false && xr.calibration !== null && xr.label === 'Exit VR', JSON.stringify({ presenting: xr.presenting, space: xr.space, feedback: xr.feedback, label: xr.label, hud: xr.hud?.lines }));
  return { flat, vrButton };
}

/** Exit VR (the button element: while presenting, IWER shows the emulated headset view by moving the
 * canvas into a full-page overlay in <body>, so a pointer click at the button's spot lands on that
 * overlay; on Quest the system button ends the session through the same onEnd path) -> flat view back. */
async function exitVrRestoresFlat({ page, game, sleep, j }, flat, vrButton, label, viaMenuHold = false) {
  // In-VR exit: B pauses and the pause panel offers "B / Y: exit VR"; B again leaves VR.
  if (viaMenuHold) { const tap = async (b) => { await page.evaluate((id) => /** @type {any} */ (window).__xrDevice.controllers.right.updateButtonValue(id, 1), b); await sleep(250); await page.evaluate((id) => /** @type {any} */ (window).__xrDevice.controllers.right.updateButtonValue(id, 0), b); await sleep(300); }; await tap('b-button'); const hud = await game.evaluate((g) => g.graph.renderer.describe().xr.hud.lines); must(`${j} ${label} pause panel offers exit VR`, hud.includes('B / Y: exit VR'), JSON.stringify(hud)); await tap('b-button'); }
  else await vrButton.dispatchEvent('click');
  await page.waitForFunction(() => !(/** @type {any} */ (document.querySelector('aero-game'))).graph.renderer.describe().xr.presenting, null, { timeout: 10000 }).catch(() => {});
  await sleep(600);
  const exited = await game.evaluate((g) => { const c = g.canvasElement(), cam = g.graph.renderer.cameraEntity; return { presenting: g.graph.renderer.describe().xr.presenting, w: c.width, h: c.height, loop: Boolean(g.frameLoop), parent: cam.parent?.name ?? null, label: g.shadowRoot.querySelector('[data-role="vr-button"]').textContent, feedback: g.testAutomaticFeedbackEnabled }; });
  must(`${j} ${label} Exit VR restores the flat view`, !exited.presenting && exited.label === 'Enter VR' && (viaMenuHold ? true : exited.loop === flat.loop) && exited.parent === flat.parent && exited.w === flat.w && exited.h === flat.h, JSON.stringify({ exited, flat }));
}

// ---------- journey: Visual Test in VR ----------
async function journeyTest(J) {
  const { game, sleep, shot, j } = J;
  await openAndImport(J, true);
  // 3. Test, Enter VR.
  const { flat, vrButton } = await testThenEnterVr(J, 'Flow', true);
  await sleep(800);
  await shot('vr-entered');

  // 4. Hit a real note of the imported song with the emulated controllers.
  await installSwingDriver(game);
  await game.evaluate(() => /** @type {any} */ (window).__swing.hold());
  await sleep(600);
  const held = await game.evaluate((g) => ({ poses: g.currentEquipmentPoses.map((p) => ({ role: p.role, mode: p.mode, x: +p.anchor.x.toFixed(2), y: +p.anchor.y.toFixed(2) })), staged: g.graph.renderer.describe().equipment }));
  const L = held.poses.find((p) => p.role === 'left_wrist'), R = held.poses.find((p) => p.role === 'right_wrist');
  step(`${j} 4a both sabers follow the controllers in VR`, Boolean(L && R) && Math.abs(L.x - 1) < 0.1 && Math.abs(R.x - 2) < 0.1 && held.staged.instanceCount === 2, JSON.stringify(held.poses));
  await shot('vr-sabers');
  const { hit, attempts, after } = await hitRealNote(J);
  must(`${j} 4b a controller swing scores a real hit on the imported song`, hit !== null, hit ? `${hit.eventId} ${hit.result} after ${attempts} attempt(s)` : `no hit in ${attempts} attempts; judgements ${JSON.stringify(after.judged.slice(-12))}`);
  await game.evaluate(() => /** @type {any} */ (window).__swing.hold());
  await sleep(500);
  await shot('vr-after-hit');
  step(`${j} 4c score partition score > 0`, after.partitions.some((p) => p.score > 0), JSON.stringify(after.partitions.map(partitionLabel)));
  step(`${j} 4d haptic pulse requested on the hitting hand`, after.pulses.some((p) => p.hand === hit?.hand && p.intensity > 0), JSON.stringify(after.pulses.slice(0, 6)));

  // 5. Exit VR.
  await game.evaluate(() => /** @type {any} */ (window).__swing.rest());
  await exitVrRestoresFlat(J, flat, vrButton, '5 (B on the in-VR pause panel)', true);
  await shot('flat-after-exit');
}

// ---------- journey: Visual Test in VR with tracked hands ----------
async function journeyHands(J, captureMenu) {
  const { page, game, sleep, shot, j } = J;
  const { mode } = await openAndImport(J, captureMenu && !handsForceFlow, !handsForceFlow);
  const capture = handsForceFlow ? async () => {} : shot;
  const modeLabel = mode === 'boxing' ? 'Boxing' : 'Flow';
  // 3. Test, Enter VR (controllers at first, as the emulated headset starts), then put the controllers
  // down: the headset switches to tracked hands.
  const { flat, vrButton } = await testThenEnterVr(J, modeLabel, false);
  await installSwingDriver(game, 'hands');
  await page.evaluate(() => { /** @type {any} */ (window).__xrDevice.primaryInputMode = 'hand'; });
  await game.evaluate(() => /** @type {any} */ (window).__swing.hold());
  await page.waitForFunction(() => { const s = (/** @type {any} */ (document.querySelector('aero-game'))).xrHandSources; return s?.left === 'hand' && s?.right === 'hand'; }, null, { timeout: 5000 }).catch(() => {});
  await sleep(600);
  const sources = await game.evaluate((g) => ({ xrHandSources: g.xrHandSources ?? null, inputSources: [...(g.graph.renderer.app?.xr?.input?.inputSources ?? [])].map((s) => `${s.handedness}:${s.hand ? 'hand' : 'controller'}`), grips: g.graph.renderer.getXrGripPoses() }));
  must(`${j} 3d controllers put down: both hands drive the equipment (xrHandSources)`, sources.xrHandSources?.left === 'hand' && sources.xrHandSources?.right === 'hand', JSON.stringify(sources));

  // 4. The tracked hand poses reach the renderer, and both equipment pieces follow the hands.
  const held = await game.evaluate((g) => {
    const hands = g.graph.renderer.getXrHandPoses(), c = g.xrPresentation.calibration;
    const toJudge = (p) => { const co = Math.cos(c.facingYawRad), s = Math.sin(c.facingYawRad), dx = p.x - c.bodyCentreM.x, dz = p.z - c.bodyCentreM.z; return { x: +(1.5 + (dx * co - dz * s) / c.cellMetres).toFixed(2), y: +(1 + (p.y - c.shoulderHeightM) / c.cellMetres).toFixed(2) }; };
    const round = (v) => v && { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3) };
    return {
      hands: { left: hands.left && { position: round(hands.left.position), judge: toJudge(hands.left.position) }, right: hands.right && { position: round(hands.right.position), judge: toJudge(hands.right.position) } },
      pins: Object.fromEntries(['left', 'right'].map((h) => [h, [.../** @type {any} */ (window).__xrDevice.hands[h].pin.target].map((v) => +v.toFixed(3))])),
      poses: g.currentEquipmentPoses.map((p) => ({ role: p.role, mode: p.mode, x: +p.anchor.x.toFixed(2), y: +p.anchor.y.toFixed(2) })), staged: g.graph.renderer.describe().equipment
    };
  });
  const near = (a, b, tol) => Math.hypot(a.x - b.x, a.y - b.y) < tol;
  const pinOk = ['left', 'right'].every((h) => held.hands[h] && Math.hypot(held.hands[h].position.x - held.pins[h][0], held.hands[h].position.y - held.pins[h][1], held.hands[h].position.z - held.pins[h][2]) < 0.01);
  step(`${j} 4a IWER hand joints reach getXrHandPoses (palm = pinned metacarpal joint, within 1 cm)`, pinOk, JSON.stringify({ hands: held.hands, pins: held.pins }));
  const L = held.poses.find((p) => p.role === 'left_wrist'), R = held.poses.find((p) => p.role === 'right_wrist');
  must(`${j} 4b both ${mode === 'boxing' ? 'gloves' : 'sabers'} follow the hands (judge x/y at the hands, columns 1 and 2, row 1)`, Boolean(L && R && held.hands.left && held.hands.right) && near(L, held.hands.left.judge, 0.1) && near(R, held.hands.right.judge, 0.1) && near(L, { x: 1, y: 1 }, 0.1) && near(R, { x: 2, y: 1 }, 0.1) && held.staged.instanceCount === 2, JSON.stringify({ poses: held.poses, handsInJudge: { left: held.hands.left?.judge, right: held.hands.right?.judge }, instances: held.staged.instanceCount }));
  await capture('vr-hands-equipment');

  // 5. A bare hand through a real upcoming note. (Test auto-plays until Enter VR, so the score is
  // already above zero here; the check is that it rises.)
  const scoreBefore = await game.evaluate((g) => g.graph.gameplay.getSnapshot().scorePartitions.reduce((sum, p) => sum + Number(p.score ?? 0), 0));
  const { hit, attempts, after } = await hitRealNote(J);
  must(`${j} 5a a bare-hand ${mode === 'boxing' ? 'punch' : 'swing'} scores a real hit on the imported song`, hit !== null, hit ? `${hit.eventId} ${hit.result} (${hit.hand} hand) after ${attempts} attempt(s)` : `no hit in ${attempts} attempts; judgements ${JSON.stringify(after.judged.slice(-12))}`);
  await game.evaluate(() => /** @type {any} */ (window).__swing.hold());
  await sleep(500);
  await capture('vr-hands-after-hit');
  const scoreAfter = after.partitions.reduce((sum, p) => sum + p.score, 0);
  step(`${j} 5b score > 0 and rose with the bare-hand hit`, scoreAfter > 0 && scoreAfter > scoreBefore, `${scoreBefore} -> ${scoreAfter} ${JSON.stringify(after.partitions.map(partitionLabel))}`);
  const stillHands = await game.evaluate((g) => g.xrHandSources ?? null);
  step(`${j} 5c hands still the source after the hit (haptics on hands do nothing)`, stillHands?.left === 'hand' && stillHands?.right === 'hand', JSON.stringify({ xrHandSources: stillHands, pulsesRequested: after.pulses.length }));

  // 6. Exit VR.
  await game.evaluate(() => /** @type {any} */ (window).__swing.rest());
  await exitVrRestoresFlat(J, flat, vrButton, '6');
}

// ---------- journey: camera-free Play in VR ----------
async function journeyPlay(J, captureMenu) {
  const { page, game, sleep, shot, j } = J;
  await openAndImport(J, captureMenu);
  const playState = () => game.evaluate((g) => { const s = g.graph.gameplay.getSnapshot(), xr = g.graph.renderer.describe().xr; return { state: s.session?.state ?? null, purpose: s.session?.purpose ?? null, countdown: s.countdown?.value ?? null, presenting: xr.presenting, hud: [...(xr.hud?.lines ?? [])], hudVisible: xr.hud?.visible ?? false }; });
  const grips = (left, right) => page.evaluate(([l, r]) => { const d = /** @type {any} */ (window).__xrDevice; d.controllers.left.position.set(...l); d.controllers.right.position.set(...r); d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1); }, [left, right]);
  const press = async (hand, buttonId) => { await page.evaluate(([h, b]) => /** @type {any} */ (window).__xrDevice.controllers[h].updateButtonValue(b, 1), [hand, buttonId]); await sleep(250); await page.evaluate(([h, b]) => /** @type {any} */ (window).__xrDevice.controllers[h].updateButtonValue(b, 0), [hand, buttonId]); };

  // 3. "Play in VR" from the open menu (right under Start / Test). Hands at the sides, not a T-pose.
  const playButton = game.locator('[data-role="vr-play-button"]');
  const playCount = await playButton.count();
  if (playCount === 0) console.log('  page has no [data-role="vr-play-button"]: this deployment predates VR slice 3 (pending publish)');
  await playButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  must(`${j} 3 Play in VR shown in the menu once the song is ready`, playCount > 0 && await playButton.isVisible(), playCount ? ((await playButton.textContent()) ?? '') : 'button missing');
  await grips([-0.2, 1.0, -0.2], [0.2, 1.0, -0.2]);
  // 3r. Race (Playlist Reviewer bug): re-select the difficulty and tap Play in VR while that selection
  //     is still pending; VR Play must still start (no fall-through to camera Play).
  const raced = await page.evaluate(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); const sel = g.shadowRoot.querySelector('aero-content-library')?.shadowRoot?.querySelector("select[data-intent='library-difficulty-select']"); if (sel) sel.dispatchEvent(new Event('change', { bubbles: true, composed: true })); return { pending: Boolean(g.pendingLibrarySelection), hidden: g.shadowRoot.querySelector('[data-role="vr-play-button"]').hidden }; });
  console.log(`  race: selection pending at tap = ${raced.pending}, Play in VR hidden = ${raced.hidden}`);
  await playButton.click();
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return g.graph.renderer.describe().xr.presenting && g.sessionStartRequested; }, null, { timeout: 15000 }).catch(() => {});
  const media = await game.evaluate((g) => ({ purpose: g.graph.gameplay.getSnapshot().session?.purpose ?? null, input: g.sessionInputKind, lease: [...(g.leaseSnapshotForGameplay()?.resources ?? [])], camera: ((v) => v == null ? String(v) : `${v.constructor?.name ?? typeof v} active=${v.active}`)(g.graph.video.getRetainedCameraStream()), cv: g.graph.cv.running, presenting: g.graph.renderer.describe().xr.presenting }));
  must(`${j} 3a Play in VR presents a Play session from XR input`, media.presenting === true && media.purpose === 'play' && media.input === 'xr', JSON.stringify({ presenting: media.presenting, purpose: media.purpose, input: media.input }));
  must(`${j} 3b camera-free: audio-only lease, no camera stream, CV not running`, JSON.stringify(media.lease) === '["audio"]' && (media.camera === 'null' || media.camera === 'undefined') && media.cv === false, JSON.stringify({ lease: media.lease, retainedCameraStream: media.camera, cv: media.cv }));
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return g.graph.gameplay.getSnapshot().session?.state === 'calibrating' && g.graph.renderer.describe().xr.hud.lines.length > 0; }, null, { timeout: 5000 }).catch(() => {});
  await sleep(500);
  let s = await playState();
  must(`${j} 3c waits in calibrating with the in-world T-pose prompt`, s.state === 'calibrating' && s.hud.join(' ').includes('T-pose'), JSON.stringify({ state: s.state, hud: s.hud, visible: s.hudVisible }));
  await shot('vr-play-tpose-prompt');

  // 4. Controller T-pose (IWER head at 1.6 m): arms out at 1.4 m, 1.6 m apart, held >= 1.3 s.
  await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
  const tposeStart = Date.now();
  let countdown = null;
  while (Date.now() - tposeStart < 6000) {
    s = await playState();
    if (s.state === 'countdown' && !countdown) { countdown = { hud: s.hud, afterMs: Date.now() - tposeStart }; if (Date.now() - tposeStart >= 1300) break; }
    if (s.state === 'playing') break;
    await sleep(100);
  }
  if (countdown && s.state === 'countdown') await shot('vr-play-countdown');
  must(`${j} 4a T-pose held: in-world countdown numeral`, countdown !== null && countdown.hud.length === 1 && /^\d+$/u.test(countdown.hud[0]), JSON.stringify(countdown ?? { state: s.state, hud: s.hud }));
  await installSwingDriver(game);
  await game.evaluate(() => /** @type {any} */ (window).__swing.hold());
  await page.waitForFunction(() => (/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state === 'playing', null, { timeout: 10000 }).catch(() => {});
  s = await playState();
  must(`${j} 4b then playing with the in-world Score HUD`, s.state === 'playing' && /^Score/u.test(s.hud[0] ?? ''), JSON.stringify({ state: s.state, hud: s.hud }));
  const cal = await game.evaluate((g) => g.xrPresentation?.calibration ?? null);
  step(`${j} 4c calibration from the controller T-pose (span 1.6 m, shoulders 1.4 m); Flow geometry = Beat Saber 0.6 m lanes, hit plane 0.9 m`, Boolean(cal) && Math.abs(cal.armSpanM - 1.6) < 0.03 && Math.abs(cal.shoulderHeightM - 1.4) < 0.03 && Math.abs(cal.cellMetres - 0.6) < 1e-9 && Math.abs(cal.hitPlaneDistanceM - 0.9) < 1e-9, JSON.stringify(cal && { armSpanM: +cal.armSpanM.toFixed(3), shoulderHeightM: +cal.shoulderHeightM.toFixed(3), cellMetres: +cal.cellMetres.toFixed(3), hitPlaneDistanceM: cal.hitPlaneDistanceM, facingYawRad: +cal.facingYawRad.toFixed(3) }));
  // 4d. m5ix.22 (Derrick): in VR the track runs toward the athlete and ramps down onto the theme floor's north edge:
  //     radius 1.0 m ahead of the body centre, at the floor top (frutiger-aero: 0 m), 1.2 m wide.
  await page.waitForFunction(() => (/** @type {any} */ (document.querySelector('aero-game'))).graph.renderer.lastModel?.objects.some((o) => o.kind === 'track_ramp'), null, { timeout: 5000 }).catch(() => {});
  const tj = await trackJoinState(game);
  console.log(`  track join: ${JSON.stringify({ join: tj.join, ramp: tj.ramp, trackNearZ: tj.trackNearZ, bottom: tj.bottom, joinWidthM: tj.joinWidthM, entity: tj.rampEntity })}`);
  must(`${j} 4d track runs onto the theme floor: ramp bottom ${tj.bottom?.aheadM} m ahead of the body centre (1.0 ± 0.02), height ${tj.bottom?.heightM} m (0 ± 0.02), width ${tj.joinWidthM} m (1.2 ± 0.01); track near end at the ramp top (nearZ < edgeZ); ramp entity enabled`,
    Boolean(tj.join && tj.ramp && tj.bottom) && Math.abs(tj.bottom.aheadM - 1.0) <= 0.02 && Math.abs(tj.bottom.rightM) <= 0.02 && Math.abs(tj.bottom.heightM - 0) <= 0.02 && Math.abs(tj.joinWidthM - 1.2) <= 0.01 && tj.join.nearZ < tj.join.edgeZ && Math.abs(tj.trackNearZ - tj.join.nearZ) < 1e-3 && tj.rampEntity.exists && tj.rampEntity.enabled && tj.rampEntity.owned,
    JSON.stringify({ floor: tj.floor, join: tj.join, bottom: tj.bottom, joinWidthM: tj.joinWidthM, trackNearZ: tj.trackNearZ, rampEntity: tj.rampEntity }));
  // 4e. Note and track colours come from the theme kit (default frutiger-aero), never from the song.
  must(`${j} 4e theme colours: frutiger-aero note/playfield colours, no song colour on any gameplay object`, tj.themeKitId === 'frutiger-aero' && sameTheme(tj.gameplayTheme, { left: '#1C9BE8', right: '#7CD43A', playfield: '#E8F6FF' }) && tj.songColoured.length === 0, JSON.stringify({ themeKitId: tj.themeKitId, gameplayTheme: tj.gameplayTheme, coloured: tj.coloured, songColoured: tj.songColoured }));
  const restoreHead = await lookDown(page, 58);
  await sleep(700);
  await shot('vr-play-track-floor');
  await restoreHead();
  await sleep(300);

  // 5. Hit a real note with that calibration.
  const { hit, attempts, after } = await hitRealNote(J);
  must(`${j} 5a a controller swing scores a real hit in VR Play`, hit !== null, hit ? `${hit.eventId} ${hit.result} after ${attempts} attempt(s)` : `no hit in ${attempts} attempts; judgements ${JSON.stringify(after.judged.slice(-12))}`);
  step(`${j} 5b score > 0 in the XR partition (…|input:xr)`, after.partitions.some((p) => p.partitionId.endsWith('|input:xr') && p.score > 0), JSON.stringify(after.partitions.map(partitionLabel)));
  step(`${j} 5c haptic pulse on the hitting hand`, after.pulses.some((p) => p.hand === hit?.hand && p.intensity > 0), JSON.stringify(after.pulses.slice(0, 6)));
  await game.evaluate(() => /** @type {any} */ (window).__swing.hold());
  await sleep(500);
  s = await playState();
  await shot('vr-play-playing-hud');
  step(`${j} 5d in-world HUD shows the new score`, s.state === 'playing' && /^Score\s+[1-9]/u.test(s.hud[0] ?? ''), JSON.stringify(s.hud));

  // 6. B pauses, A resumes.
  await press('right', 'b-button'); await sleep(300);
  s = await playState();
  must(`${j} 6a B button pauses: paused_manual, in-world "Paused"`, s.state === 'paused_manual' && /^Paused/u.test(s.hud[0] ?? ''), JSON.stringify({ state: s.state, hud: s.hud }));
  await shot('vr-play-paused');
  await press('right', 'a-button');
  await page.waitForFunction(() => ['countdown', 'playing'].includes((/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state), null, { timeout: 6000 }).catch(() => {});
  s = await playState();
  must(`${j} 6b A button resumes (countdown or playing)`, s.state === 'countdown' || s.state === 'playing', JSON.stringify({ state: s.state, hud: s.hud }));
  await page.waitForFunction(() => (/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state === 'playing', null, { timeout: 6000 }).catch(() => {});

  // 6c. Saber length (Derrick's Quest playtest): blade tip ~1 m from the grip, like Beat Saber.
  const saber = await game.evaluate((element) => { const pose = element.currentEquipmentPoses.find((p) => p.role === 'right_wrist'); const cal = element.xrPresentation.calibration; return { lengthM: 0.75 * pose.scale * cal.cellMetres }; });
  must(`${j} 6c VR saber is Beat Saber length (tip ~1 m from the grip; saber 1.05-1.25 m)`, saber.lengthM > 1.05 && saber.lengthM < 1.25, JSON.stringify(saber));

  // 7. In-VR exit (Derrick's Quest playtest): B pauses, the pause panel offers "B / Y: exit VR", B again leaves VR.
  await press('right', 'b-button'); await sleep(300);
  s = await playState();
  must(`${j} 7a pause panel offers exit VR`, s.state === 'paused_manual' && s.hud.includes('B / Y: exit VR'), JSON.stringify({ state: s.state, hud: s.hud }));
  // 7r. Recalibrate from the pause panel (thumbstick click): Play asks for a fresh T-pose, then resumes.
  await press('right', 'thumbstick'); await sleep(500);
  s = await playState();
  must(`${j} 7r stick click on the pause panel recalibrates: fresh T-pose prompt`, (s.state === 'paused_tracking' || s.state === 'calibrating') && s.hud.join(' ').includes('T-pose'), JSON.stringify({ state: s.state, hud: s.hud }));
  await page.evaluate(() => { const d = /** @type {any} */ (window).__xrDevice; d.controllers.left.position.set(-0.85, 1.42, -0.05); d.controllers.right.position.set(0.85, 1.42, -0.05); });
  await page.waitForFunction(() => ['countdown', 'playing'].includes((/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state), null, { timeout: 8000 }).catch(() => {});
  s = await playState();
  const recal = await game.evaluate((g) => g.xrPresentation?.calibration);
  must(`${j} 7s new T-pose recalibrates (span 1.7 m) and resumes`, (s.state === 'countdown' || s.state === 'playing') && Math.abs((recal?.armSpanM ?? 0) - 1.7) < 0.03, JSON.stringify({ state: s.state, armSpanM: recal?.armSpanM }));
  await page.waitForFunction(() => (/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state === 'playing', null, { timeout: 8000 }).catch(() => {});
  await press('right', 'b-button'); await sleep(300);
  await press('right', 'b-button');
  await page.waitForFunction(() => !(/** @type {any} */ (document.querySelector('aero-game'))).graph.renderer.describe().xr.presenting, null, { timeout: 10000 }).catch(() => {});
  await sleep(500);
  s = await playState();
  must(`${j} 7b B on the pause panel leaves VR; Play stays paused`, !s.presenting && s.state === 'paused_manual', JSON.stringify({ presenting: s.presenting, state: s.state }));
}

// ---------- journey: camera-free Boxing Play in VR with real punches ----------
async function journeyBoxing(J, captureMenu) {
  const { page, game, sleep, shot, j, consoleLines } = J;
  const { mode } = await openAndImport(J, captureMenu, true);
  must(`${j} 3 Boxing chosen with the mode radio (the imported map has a Boxing variant)`, mode === 'boxing', mode);
  const playState = () => game.evaluate((g) => { const s = g.graph.gameplay.getSnapshot(), xr = g.graph.renderer.describe().xr; return { state: s.session?.state ?? null, purpose: s.session?.purpose ?? null, presenting: xr.presenting, hud: [...(xr.hud?.lines ?? [])], variant: g.graph.content.getSnapshot().selectedVariant?.rulesetId ?? null, input: g.sessionInputKind }; });
  const grips = (left, right) => page.evaluate(([l, r]) => { const d = /** @type {any} */ (window).__xrDevice; d.controllers.left.position.set(...l); d.controllers.right.position.set(...r); d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1); }, [left, right]);
  const press = async (hand, buttonId) => { await page.evaluate(([h, b]) => /** @type {any} */ (window).__xrDevice.controllers[h].updateButtonValue(b, 1), [hand, buttonId]); await sleep(250); await page.evaluate(([h, b]) => /** @type {any} */ (window).__xrDevice.controllers[h].updateButtonValue(b, 0), [hand, buttonId]); };
  const judgementOf = (id) => game.evaluate((g, eventId) => { const x = g.graph.gameplay.getJudgements().find((k) => k.eventId === eventId && !k.shadow); return x ? { result: x.result, diagnostics: x.diagnostics ?? [] } : null; }, id);

  // 3a. "Play in VR" with the controllers down at the sides.
  const playButton = game.locator('[data-role="vr-play-button"]');
  await playButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  must(`${j} 3a Play in VR shown in the menu`, await playButton.isVisible(), (await playButton.textContent().catch(() => '')) ?? '');
  await grips([-0.2, 1.0, -0.2], [0.2, 1.0, -0.2]);
  await playButton.click();
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return g.graph.renderer.describe().xr.presenting && g.graph.gameplay.getSnapshot().session?.state === 'calibrating' && g.graph.renderer.describe().xr.hud.lines.length > 0; }, null, { timeout: 15000 }).catch(() => {});
  await sleep(500);
  let s = await playState();
  must(`${j} 3b Boxing Play from XR input waits in calibrating with the in-world T-pose prompt`, s.presenting && s.purpose === 'play' && s.input === 'xr' && /^boxing_collider/u.test(s.variant ?? '') && s.state === 'calibrating' && s.hud.join(' ').includes('T-pose'), JSON.stringify(s));
  await shot('vr-boxing-tpose');

  // 4. Controller T-pose of the realistic athlete under the IWER headset (eyes 1.6 m: stature 1.71 m,
  //    shoulders 1.40 m, grips 1.48 m apart, on the shoulder line 8 cm behind the eyes) -> countdown -> playing.
  const boxer = boxingAthlete(1.6 / 0.936), tposeAt = boxingTposeGrips(boxer), onLine = (gp) => [gp.position.x, gp.position.y, gp.position.z + 0.08];
  await grips(onLine(tposeAt.left), onLine(tposeAt.right));
  await page.waitForFunction(() => ['countdown', 'playing'].includes((/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state), null, { timeout: 8000 }).catch(() => {});
  s = await playState();
  must(`${j} 4a T-pose held: countdown`, s.state === 'countdown' || s.state === 'playing', JSON.stringify({ state: s.state, hud: s.hud }));
  await installSwingDriver(game);
  await game.evaluate(() => /** @type {any} */ (window).__swing.rest());
  await page.waitForFunction(() => (/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state === 'playing', null, { timeout: 10000 }).catch(() => {});
  s = await playState();
  must(`${j} 4b then playing with the in-world Score HUD`, s.state === 'playing' && /^Score/u.test(s.hud[0] ?? ''), JSON.stringify({ state: s.state, hud: s.hud }));
  const cal = await game.evaluate((g) => g.xrPresentation?.calibration ?? null);
  const expectSpan = 2 * (boxer.halfShoulderM + boxer.reachM), expectHitPlane = 0.875 * (expectSpan / 2 - 0.18), expectShoulder = 1.6 * 0.818 / 0.936;
  step(`${j} 4c Boxing geometry from the T-pose + headset: shoulders = eyes x 0.818/0.936 = ${expectShoulder.toFixed(3)} m, span ${expectSpan.toFixed(3)} m, cell = span/4, hit plane = 0.875 * (span/2 - 0.18) = ${expectHitPlane.toFixed(3)} m`, Boolean(cal) && Math.abs(cal.armSpanM - expectSpan) < 0.03 && Math.abs(cal.shoulderHeightM - expectShoulder) < 0.01 && Math.abs(cal.cellMetres - cal.armSpanM / 4) < 1e-9 && Math.abs(cal.hitPlaneDistanceM - 0.875 * (cal.armSpanM / 2 - 0.18)) < 1e-9 && Math.abs(cal.hitPlaneDistanceM - expectHitPlane) < 0.03, JSON.stringify(cal && { armSpanM: +cal.armSpanM.toFixed(3), shoulderHeightM: +cal.shoulderHeightM.toFixed(3), cellMetres: +cal.cellMetres.toFixed(3), hitPlaneDistanceM: +cal.hitPlaneDistanceM.toFixed(3), facingYawRad: +cal.facingYawRad.toFixed(3) }));
  const calLine = consoleLines.find((t) => t.startsWith('[aerobeat] VR T-pose calibration:')) ?? null;
  console.log(`  page console: ${calLine ?? '(no calibration line)'}`);
  const variantNow = await game.evaluate((g) => g.graph.content.getSnapshot().selectedVariant?.rulesetId ?? null);
  must(`${j} 4k VR Play uses the VR Boxing chart (boxing_collider_vr_v1: no knees, 200 ms floor; m5ix.25)`, variantNow === 'boxing_collider_vr_v1', String(variantNow));
  // 0.1.1 (m5ix.25): per-input Boxing charts. The stored package carries the webcam chart (250 ms between events)
  // and the VR chart (200 ms); both keep 400 ms between punches of one hand. Gaps in song ms from the authored beats.
  const chartGaps = await game.evaluate(async (g) => {
    const c = g.libraryView.collections.find((x) => x.collectionId === g.libraryView.selectedCollectionId), playing = g.graph.content.getSnapshot().packageId;
    const gapsOf = (pkg, rulesetId) => {
      const chart = pkg.charts.find((x) => x.prototype?.rulesetId === rulesetId); if (!chart) return null;
      const bpm = pkg.song.timing.tempoSegments[0].bpm, ms = (b) => Number(b.start) * 60000 / bpm, events = chart.beats.filter((b) => /^(straight|hook|uppercut)_|^guard$|^knee_/u.test(b.type)).sort((a, b) => a.start - b.start);
      let minAny = Infinity, minSame = Infinity, under250 = 0; const last = {};
      for (let i = 0; i < events.length; i++) {
        if (i) { const d = ms(events[i]) - ms(events[i - 1]); minAny = Math.min(minAny, d); if (d < 249.999) under250++; }
        const hand = /_left$/u.test(events[i].type) ? 'left' : /_right$/u.test(events[i].type) ? 'right' : null;
        if (hand && /^(straight|hook|uppercut)_/u.test(events[i].type)) { if (last[hand] !== undefined) minSame = Math.min(minSame, ms(events[i]) - last[hand]); last[hand] = ms(events[i]); }
      }
      return { events: events.length, minGapMs: +minAny.toFixed(1), minSameHandMs: +minSame.toFixed(1), under250 };
    };
    const rows = [];
    for (const d of c?.difficulties ?? []) {
      const pkg = (await g.graph.authoring.loadPackage({ key: d.packageKey, packageId: d.packageId })).package;
      rows.push({ difficulty: pkg.source.difficulty, loaded: d.packageId === playing, webcam: gapsOf(pkg, 'boxing_collider_v1'), vr: gapsOf(pkg, 'boxing_collider_vr_v1') });
    }
    return rows;
  });
  console.log(`  Boxing charts per difficulty (webcam vs VR): ${JSON.stringify(chartGaps)}`);
  const floorsHold = chartGaps.length > 0 && chartGaps.every((r) => r.vr && r.webcam && r.vr.minGapMs >= 199.999 && r.vr.minSameHandMs >= 399.999 && r.webcam.minGapMs >= 249.999 && r.webcam.under250 === 0 && r.webcam.minSameHandMs >= 399.999 && r.vr.events >= r.webcam.events);
  must(`${j} 4l every imported difficulty: the VR chart keeps >= 200 ms between events and >= 400 ms same hand, the webcam chart >= 250 ms (loaded: ${chartGaps.find((r) => r.loaded)?.difficulty})`, floorsHold, JSON.stringify(chartGaps));
  // The denser VR floor is really used on this song: some VR gaps are under 250 ms and the VR chart has more events.
  must(`${j} 4m the VR chart uses its 200 ms floor (gaps under 250 ms, more events than webcam) on the song's densest difficulty`, chartGaps.some((r) => r.vr.under250 > 0 && r.vr.minGapMs < 249.999 && r.vr.events > r.webcam.events), JSON.stringify(chartGaps.map((r) => ({ difficulty: r.difficulty, webcam: r.webcam.events, vr: r.vr.events, vrUnder250: r.vr.under250, vrMin: r.vr.minGapMs }))));
  // 4h (m5ix.26): Boxing targets sit at the upper chest (0.769/0.818 of the shoulder height), drawn = judged. Sample
  // rendered frames until a punch icon is 0-60 ms past its beat (the visual approach bounce is exactly 0 from the beat), map its
  // drawn centre back to reference metres (presentation -> worldRoot world -> inverse rig world) and compare with the
  // height the judge uses (boxingHeightTuning: the value the gameplay coordinator gets each frame).
  const heights = await game.evaluate(async (g) => {
    const r = g.graph.renderer, pc = r.playcanvas, c = g.xrPresentation.calibration, deadline = performance.now() + 25000; let early = null;
    const toRef = () => r.xr.rig.getWorldTransform().clone().invert(), root = () => r.worldRoot.getWorldTransform();
    const ref = (y) => toRef().transformPoint(root().transformPoint(new pc.Vec3(0, y, 0), new pc.Vec3()), new pc.Vec3()).y;
    while (performance.now() < deadline) {
      const model = r.lastModel, now = model?.nowMs ?? 0, events = g.graph.content.getSnapshot().resolvedEvents;
      for (const icon of (model?.objects ?? []).filter((o) => o.kind === 'icon' && o.targetId)) {
        const e = events.find((x) => x.eventId === icon.targetId); if (!e) continue;
        // About 150-400 ms before its beat the flat-screen bounce would lift a target 6-13 cm; VR Boxing has none.
        if (!early && e.centerTimestampMs - now >= 150 && e.centerTimestampMs - now <= 400) { const family = e.authoredBeat?.type?.split('_')[0] ?? 'straight', tuning = g.boxingHeightTuning(g.graph), judgedY = tuning.shoulderWorldY + (tuning.offsets?.[family] ?? 0); early = { iconId: icon.targetId, msBeforeBeat: +(e.centerTimestampMs - now).toFixed(1), judgedM: +ref(judgedY).toFixed(3), drawnM: +ref(icon.position.y).toFixed(3), bounceHeightWorldUnits: r.testPresentationConfig.bounceHeightWorldUnits }; }
        if (now < e.centerTimestampMs || now - e.centerTimestampMs > 60) continue;
        const family = e.authoredBeat?.type?.split('_')[0] ?? 'straight', tuning = g.boxingHeightTuning(g.graph), judgedY = tuning.shoulderWorldY + (tuning.offsets?.[family] ?? 0);
        return { early, iconId: icon.targetId, family, cell: e.spatialTarget?.targetCell ?? null, atMsFromBeat: +(now - e.centerTimestampMs).toFixed(1), shoulderM: +c.shoulderHeightM.toFixed(3), judgedWorldY: +judgedY.toFixed(4), judgedM: +ref(judgedY).toFixed(3), drawnM: +ref(icon.position.y).toFixed(3) };
      }
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    return null;
  });
  console.log(`  target heights at the beat: ${JSON.stringify(heights)}`);
  const expectTargetM = expectShoulder * 0.769 / 0.818;
  must(`${j} 4h Boxing targets at the upper chest (${expectTargetM.toFixed(3)} m = shoulders ${expectShoulder.toFixed(3)} m x 0.769/0.818); drawn height at the beat = judged height`, heights !== null && Math.abs(heights.judgedM - expectTargetM) < 0.005 && Math.abs(heights.drawnM - heights.judgedM) < 0.01, JSON.stringify(heights));
  must(`${j} 4i VR Boxing has no approach bounce: a target 150-400 ms before its beat is drawn at its judged height (flat screens bounce up to 0.4 WU)`, heights?.early !== null && heights?.early !== undefined && heights.early.bounceHeightWorldUnits === 0 && Math.abs(heights.early.drawnM - heights.early.judgedM) < 0.01, JSON.stringify(heights?.early ?? null));
  must(`${j} 4d page logs the calibration ("[aerobeat] VR T-pose calibration: ...", boxing)`, calLine !== null && /boxing: cell 0\.3[5-9]\d m, hit plane 0\.4\d m/u.test(calLine), calLine ?? `console had ${consoleLines.length} lines`);

  // Upcoming Boxing punch targets with room for one clean motion (same-hand neighbours >= 0.45 s away).
  const nextTarget = (minAheadMs, triedIds, family = null, maxAheadMs = Infinity) => game.evaluate((g, [ahead, tried, fam, maxAhead]) => {
    const now = g.graph.audio.getClockSnapshot().positionSeconds * 1000, swing = /** @type {any} */ (window).__swing, targets = swing.targets().filter((t) => t.kind === 'punch');
    const ok = (t, i) => t.event.centerTimestampMs > now + ahead && t.event.centerTimestampMs < now + (maxAhead ?? Infinity) && (!fam || t.event.authoredBeat.type.startsWith(`${fam}_`)) && !tried.includes(t.event.eventId) && !targets.some((o, k) => k !== i && o.hand === t.hand && Math.abs(o.event.centerTimestampMs - t.event.centerTimestampMs) < 450);
    const pick = targets.find(ok);
    return { now, pick: pick ? { eventId: pick.event.eventId, centerTimestampMs: pick.event.centerTimestampMs, hand: pick.hand, type: pick.event.authoredBeat.type, cell: pick.event.spatialTarget?.targetCell ?? pick.event.authoredBeat?.spatialTarget?.targetCell } : null, remaining: targets.filter((t) => t.event.centerTimestampMs > now).length };
  }, [minAheadMs, triedIds, family, Number.isFinite(maxAheadMs) ? maxAheadMs : null]);
  const aimAt = (eventId, held) => game.evaluate((g, [id, h]) => { const swing = /** @type {any} */ (window).__swing, t = swing.targets().find((x) => x.event.eventId === id); const plan = swing.aim(t, h); const c = g.xrPresentation.calibration; const b = (p) => [p.right, p.up, p.forward].map((v) => +v.toFixed(3)); if (plan.kind === 'kin') return { plan: { kind: plan.kind, family: plan.family, strokeMs: plan.strokeMs, aimMissM: plan.aimMissM, from: plan.from, to: plan.to }, fromM: b(plan.from), toM: b(plan.held ? plan.heldSample.p : plan.to) }; return { plan: { kind: plan.kind, family: plan.family, from: plan.from, to: plan.to }, fromM: swing.toMetres(c, plan.from.x, plan.from.y, plan.from.d).map((v) => +v.toFixed(3)), toM: swing.toMetres(c, plan.to.x, plan.to.y, plan.to.d).map((v) => +v.toFixed(3)) }; }, [eventId, held]);
  const tried = [];
  // Diagnostics: the glove anchors the judge saw on each XR frame (song ms), to explain any miss.
  await page.evaluate(() => { const w = /** @type {any} */ (window), g = /** @type {any} */ (document.querySelector('aero-game')); w.__frames = []; let last = null; clearInterval(w.__frameTimer); w.__frameTimer = setInterval(() => { const poses = g.currentEquipmentPoses; if (!poses || poses === last) return; last = poses; w.__frames.push({ t: +(g.graph.audio.getClockSnapshot().positionSeconds * 1000).toFixed(1), a: Object.fromEntries(poses.map((p) => [p.role, [+p.anchor.x.toFixed(3), +p.anchor.y.toFixed(3), +(p.anchor.z ?? 0).toFixed(3)]])) }); if (w.__frames.length > 6000) w.__frames.shift(); }, 2); });
  const framesAround = (hand, centreMs) => page.evaluate(([h, c]) => /** @type {any} */ (window).__frames.filter((x) => Math.abs(x.t - c) <= 200).map((x) => `${(x.t - c).toFixed(0)}ms ${JSON.stringify(x.a[`${h}_wrist`])}`).join(' | '), [hand, centreMs]);

  // 5. HELD: park one hand's controller exactly at an upcoming target on the hit plane through its whole
  //    window (Play's late window runs >= 1 s past the beat): it must be a miss, not a hit.
  const heldPick = (await nextTarget(1200, tried)).pick;
  must(`${j} 5 an upcoming Boxing target to hold a glove in`, heldPick !== null, '');
  tried.push(heldPick.eventId);
  const heldAim = await aimAt(heldPick.eventId, true);
  const heldPos = await game.evaluate(async (g) => { await new Promise((r) => setTimeout(r, 300)); const p = g.currentEquipmentPoses.map((x) => ({ role: x.role, x: +x.anchor.x.toFixed(2), y: +x.anchor.y.toFixed(2), z: +(x.anchor.z ?? 0).toFixed(2) })); return p; });
  let heldJudgement = null;
  // Wait on song time, not wall time: Play's late window ends >= 1 s past the beat, and a loaded machine plays slower.
  const songNow = () => game.evaluate((g) => g.graph.audio.getClockSnapshot().positionSeconds * 1000);
  const heldDeadline = Date.now() + 45000;
  while (!heldJudgement && Date.now() < heldDeadline) { await sleep(250); heldJudgement = await judgementOf(heldPick.eventId); if (!heldJudgement && await songNow() > heldPick.centerTimestampMs + 2500) break; }
  console.log(`  held: ${heldPick.hand} ${heldPick.type} ${heldPick.eventId} at ${(heldPick.centerTimestampMs / 1000).toFixed(2)} s, cell ${heldPick.cell}; controller parked at ${JSON.stringify(heldAim.toM)} m (judge ${JSON.stringify(heldAim.plan.to)}); glove anchors ${JSON.stringify(heldPos)} -> ${JSON.stringify(heldJudgement)}`);
  must(`${j} 5a a glove held still in the target through its window is a miss (VR Play needs a real punch)`, heldJudgement?.result === 'miss', `${heldPick.hand} ${heldPick.type} -> ${JSON.stringify(heldJudgement)}`);
  await game.evaluate(() => { const w = /** @type {any} */ (window); w.__swing.plan = null; w.__swing.rest(); });

  // 6. REAL PUNCHES at the following targets over the first ~60 s of the song.
  const tally = { straight: { attempted: 0, hit: 0 }, hook: { attempted: 0, hit: 0 }, uppercut: { attempted: 0, hit: 0 } };
  const pending = [];
  const punchDeadline = Date.now() + 75000;
  let attempts = 0;
  while (Date.now() < punchDeadline && attempts < 45) {
    // Own-side hooks (0.1.1) are this slice's point: take a hook coming up within 2.5 s until one scores.
    const hookFirst = tally.hook.hit === 0 ? await nextTarget(500, tried, 'hook', 2500) : null;
    const { now, pick, remaining } = hookFirst?.pick ? hookFirst : await nextTarget(500, tried);
    if (now > 62000 && ((tally.hook.hit > 0 && tally.uppercut.attempted > 0) || now > 90000)) break;
    if (!pick) { if (remaining === 0) break; await sleep(300); continue; }
    tried.push(pick.eventId); attempts++;
    const aimed = await aimAt(pick.eventId, false);
    const family = aimed.plan.family;
    tally[family].attempted++;
    await sleep(Math.max(0, pick.centerTimestampMs - now + 250));
    const judgement = await judgementOf(pick.eventId);
    if (judgement?.result === 'hit') tally[family].hit++; else pending.push({ pick, family });
    console.log(`  punch ${attempts}: ${pick.hand} ${pick.type} ${pick.eventId} at ${(pick.centerTimestampMs / 1000).toFixed(2)} s, cell ${pick.cell}: ${JSON.stringify(aimed.fromM)} -> ${JSON.stringify(aimed.toM)} m -> ${judgement ? judgement.result : 'not judged yet'}`);
    await game.evaluate(() => { const w = /** @type {any} */ (window); w.__swing.plan = null; w.__swing.rest(); });
  }
  await sleep(1200);
  for (const { pick } of pending) { const late = await judgementOf(pick.eventId); if (late?.result === 'hit') tally[pick.type.slice(0, pick.type.indexOf('_'))].hit++; console.log(`  final: ${pick.type} ${pick.eventId} at ${(pick.centerTimestampMs / 1000).toFixed(2)} s -> ${JSON.stringify(late)}${late?.result === 'hit' ? '' : `; ${pick.hand} glove per XR frame: ${await framesAround(pick.hand, pick.centerTimestampMs)}`}`); }
  const xrFps = await page.evaluate(() => { const f = /** @type {any} */ (window).__frames, recent = f.filter((x) => x.t > f[f.length - 1].t - 5000); return recent.length > 1 ? +((recent.length - 1) / ((recent[recent.length - 1].t - recent[0].t) / 1000)).toFixed(1) : null; });
  await page.evaluate(() => clearInterval(/** @type {any} */ (window).__frameTimer));
  console.log(`  emulated XR pose frames: ${xrFps} per song second (Quest: 72-120)`);
  console.log(`  PUNCHES per family (attempted/hit): ${Object.entries(tally).map(([f, t]) => `${f} ${t.attempted}/${t.hit}`).join(', ')}`);
  must(`${j} 6a a real straight punch (forward from the guard) scores`, tally.straight.hit >= 1, JSON.stringify(tally));
  const curved = tally.hook.attempted + tally.uppercut.attempted;
  must(`${j} 6b a real hook or uppercut scores${curved ? '' : ' (none in the first 60 s: not applicable)'}`, curved === 0 || tally.hook.hit + tally.uppercut.hit >= 1, JSON.stringify(tally));
  // 0.1.1 (m5ix.23, ShadowBoxr): every hook sits on the punching hand's own side, inner column (left -> 1, right -> 2),
  // and a real hook swung inward at that own-side target scores.
  const hookCells = await game.evaluate((g) => g.graph.content.getSnapshot().resolvedEvents.flatMap((e) => /^hook_(left|right)$/u.test(e.authoredBeat?.type ?? '') ? [{ hand: e.authoredBeat.type.slice(5), column: (e.spatialTarget?.targetCell ?? e.authoredBeat.spatialTarget.targetCell) % 4, sourceCell: e.authoredBeat.spatialTarget.sourceCell }] : []));
  must(`${j} 6d every hook target is on its own hand's side, inner column, with no start cell (${hookCells.length} hooks)`, hookCells.length > 0 && hookCells.every((h) => h.column === (h.hand === 'left' ? 1 : 2) && h.sourceCell === -1), JSON.stringify(hookCells.filter((h) => h.column !== (h.hand === 'left' ? 1 : 2) || h.sourceCell !== -1).slice(0, 5)));
  must(`${j} 6e a real own-side hook (swung inward) scores`, tally.hook.hit >= 1, JSON.stringify(tally));
  const after = await game.evaluate((g) => { const s = g.graph.gameplay.getSnapshot(); return { partitions: s.scorePartitions.map((p) => ({ partitionId: String(p.partitionId), score: Number(p.score ?? 0), combo: p.combo })), pulses: /** @type {any} */ (window).__pulses.length }; });
  step(`${j} 6c score > 0 in the XR partition (…|input:xr); haptics requested`, after.partitions.some((p) => p.partitionId.endsWith('|input:xr') && p.score > 0) && after.pulses > 0, JSON.stringify({ partitions: after.partitions.map(partitionLabel), pulses: after.pulses }));

  // 7. B pauses (golden: a paused frame does not depend on where the targets are), B again leaves VR.
  await game.evaluate(() => /** @type {any} */ (window).__swing.hold());
  // Press B in a gap of the chart (no event from 0.4 s before to 1.2 s after), so no target sits near the gloves.
  const gap = await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')), now = g.graph.audio.getClockSnapshot().positionSeconds * 1000; return !g.graph.content.getSnapshot().resolvedEvents.some((e) => e.centerTimestampMs > now - 400 && e.centerTimestampMs < now + 1200) && now; }, null, { timeout: 20000, polling: 20 }).then((h) => h.jsonValue(), () => null);
  await press('right', 'b-button'); await sleep(600);
  s = await playState();
  console.log(`  paused at ${gap === null ? '(no chart gap within 20 s)' : `${(gap / 1000).toFixed(2)} s, in a chart gap`}`);
  must(`${j} 7a B pauses: in-world Paused HUD with the score`, s.state === 'paused_manual' && /^Paused\s+Score\s+[1-9]/u.test(s.hud[0] ?? ''), JSON.stringify({ state: s.state, hud: s.hud }));
  await shot('vr-boxing-playing');
  await game.evaluate(() => /** @type {any} */ (window).__swing.rest());
  await press('right', 'b-button');
  await page.waitForFunction(() => !(/** @type {any} */ (document.querySelector('aero-game'))).graph.renderer.describe().xr.presenting, null, { timeout: 10000 }).catch(() => {});
  s = await playState();
  must(`${j} 7b B on the pause panel leaves VR; Play stays paused`, !s.presenting && s.state === 'paused_manual', JSON.stringify({ presenting: s.presenting, state: s.state }));
}

// ---------- journeys: athlete score / adaptive difficulty (Bead aerobeat-web-assembly-3r8t.4) ----------
/**
 * Page-side two-handed Flow driver: each controller swings through every note of its hand in the chart being
 * served right now (it follows live chart switches), 360 ms swings along the authored direction, shortened when
 * same-hand notes are closer. `missFrom` (song ms) and `missRatio` make the athlete deliberately skip notes:
 * a skipped note's hand stays at rest. Bombs are not aimed at.
 */
async function installEveryNoteDriver(game, options) {
  await game.evaluate((g, opts) => {
    const w = /** @type {any} */ (window);
    const DIRS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0], 'up-left': [-Math.SQRT1_2, Math.SQRT1_2], 'up-right': [Math.SQRT1_2, Math.SQRT1_2], 'down-left': [-Math.SQRT1_2, -Math.SQRT1_2], 'down-right': [Math.SQRT1_2, -Math.SQRT1_2] };
    const NAMES = ['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right'];
    const yawQ = (yaw) => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
    const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    const pitchQ = (deg) => { const h = deg * Math.PI / 360; return [Math.sin(h), 0, 0, Math.cos(h)]; };
    const hash = (id) => { let h = 2166136261; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
    const pose = (hand, jx, jy, pitch) => { const c = g.xrPresentation?.calibration; if (!c) return; const right = (jx - 1.5) * c.cellMetres, up = c.shoulderHeightM + (jy - 1) * c.cellMetres, f = c.hitPlaneDistanceM, sn = Math.sin(c.facingYawRad), co = Math.cos(c.facingYawRad); const d = w.__xrDevice.controllers[hand]; d.position.set(c.bodyCentreM.x + right * co - f * sn, up, c.bodyCentreM.z - right * sn - f * co); d.quaternion.set(...mul(yawQ(c.facingYawRad), pitchQ(pitch))); };
    let cacheSource = null, byHand = { left: [], right: [] };
    const notes = () => {
      const events = g.graph.content.getSnapshot().resolvedEvents;
      if (events !== cacheSource) { cacheSource = events; byHand = { left: [], right: [] }; for (const e of events) { const b = e.authoredBeat; if (b?.type === 'note' && (b.hand === 'left' || b.hand === 'right') && Number.isInteger(b.placement)) byHand[b.hand].push(e); } for (const h of ['left', 'right']) byHand[h].sort((a, b) => a.centerTimestampMs - b.centerTimestampMs); }
      return byHand;
    };
    const skipped = (e) => opts.missFrom !== null && e.centerTimestampMs >= opts.missFrom && hash(e.eventId) < opts.missRatio;
    w.__everyNote = { aimed: 0, skipped: new Set() };
    const tick = () => {
      if (!g.xrPresentation || g.graph.gameplay.getSnapshot().session?.state !== 'playing') return;
      const now = g.graph.audio.getClockSnapshot().positionSeconds * 1000, lists = notes();
      for (const hand of ['left', 'right']) {
        const list = lists[hand];
        // The note this hand works on: the first one whose swing has not finished yet.
        let i = list.findIndex((e) => e.centerTimestampMs + 200 >= now);
        while (i >= 0 && i < list.length && skipped(list[i])) { w.__everyNote.skipped.add(list[i].eventId); i += 1; }
        const e = i >= 0 ? list[i] : null;
        if (!e) { pose(hand, hand === 'left' ? -0.6 : 3.6, -0.7, 0); continue; }
        const b = e.authoredBeat, col = b.placement % 4, row = Math.floor(b.placement / 4), name = typeof b.direction === 'number' ? NAMES[b.direction] : b.direction, dir = DIRS[name] ?? DIRS.down;
        const prev = list[i - 1], next = list[i + 1];
        const room = Math.min(prev ? e.centerTimestampMs - prev.centerTimestampMs : 1e9, next ? next.centerTimestampMs - e.centerTimestampMs : 1e9);
        const duration = Math.max(140, Math.min(360, room * 0.8)), length = 2.4 * duration / 360;
        const t = Math.max(0, Math.min(1, (now - (e.centerTimestampMs - duration / 2)) / duration)), s = (t - 0.5) * length;
        pose(hand, col + dir[0] * s, 2 - row + dir[1] * s, 60);
      }
    };
    clearInterval(w.__swingTimer);
    w.__swingTimer = setInterval(tick, 4);
  }, options);
}

/** Three visible choices, normal real imports/cache and VR Play; no storage writes, fallback or clock override. */
async function journeyBoxingComparison(J) {
  const { page, game, shot, j } = J, choice = j.slice(COMPARISON_PREFIX.length);
  if (!J.comparisonOpened) {
    const response = await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    must(`${j} 1 comparison page opens`, response?.ok() === true, `HTTP ${response?.status()}`);
    await page.locator('#prepare-shadow').waitFor({ state: 'visible', timeout: 30000 });
    await page.waitForFunction(() => !document.querySelector('#prepare-shadow')?.disabled, null, { timeout: 60000 });
    await game.evaluate((g) => {
      window.__comparisonRun = { game: g, graph: g.graph, renderer: g.graph.renderer, world: null, calibration: null,
        setup: JSON.stringify(g.desiredGameSetup), savedSetup: JSON.stringify(Object.entries(localStorage).filter(([key]) => /^aerobeat\.game-setup\./u.test(key)).sort()),
        charts: {}, pulse: g.graph.renderer.pulseXrHaptics };
    });
    J.comparisonOpened = true;
  }
  await page.locator(`#prepare-${choice}`).click();
  await page.waitForFunction(() => !document.querySelector('#play')?.disabled || /^Not ready:/u.test(document.querySelector('#status')?.textContent ?? ''), null, { timeout: 240000 });
  const ready = await page.locator('#status').textContent();
  must(`${j} 2 visible choice prepared without fallback`, await page.locator('#play').isEnabled() && await page.locator(`[data-choice="${choice}"]`).getAttribute('data-selected') === 'true', ready);
  const prepared = await game.evaluate((g) => { const c = g.graph.content.getSnapshot(); return { packageId: c.packageId, lineage: c.lineage, forced: g.forcedDifficultyPackageId }; });
  must(`${j} 3 exact source and forced Expert`, prepared.lineage?.difficulty === 'Expert' && prepared.forced === prepared.packageId && (choice === 'shadow'
    ? prepared.lineage.sourceId?.toLowerCase() === '304ea' && prepared.lineage.sourceVersionHash === 'cdc4954fd328c760e246da7d43e26a6a22157978'
    : prepared.lineage.sourceId === 'bsgen-cache-304ea'), JSON.stringify(prepared));
  const boxer = boxingAthlete(1.6 / 0.936), grips = boxingTposeGrips(boxer);
  // The previous scored punch changes grip rotations. Put the same athlete back in a
  // neutral T-pose BEFORE entering XR; never edit the game's calibration itself.
  await page.evaluate(([left, right]) => { const d = window.__xrDevice; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1); for (const [hand, grip] of [['left', left], ['right', right]]) { d.controllers[hand].position.set(grip.position.x, grip.position.y, grip.position.z + 0.08); d.controllers[hand].quaternion.set(0, 0, 0, 1); } }, [grips.left, grips.right]);
  await page.locator('#play').click();
  await page.waitForFunction(() => / in VR\./u.test(document.querySelector('#status')?.textContent ?? '') || /^Not ready:/u.test(document.querySelector('#status')?.textContent ?? ''), null, { timeout: 30000 });
  await page.waitForFunction(() => document.querySelector('aero-game')?.graph?.gameplay.getSnapshot().session?.state === 'playing', null, { timeout: 15000 });
  const binding = await game.evaluate((g, id) => {
    const p = window.__comparisonRun, r = g.graph.renderer, c = g.graph.content.getSnapshot(), t = g.boxingHeightTuning(g.graph), config = r.testPresentationConfig;
    const cal = g.xrPresentation.calibration;
    const calibration = [cal.shoulderHeightM, cal.armSpanM, cal.cellMetres, cal.hitPlaneDistanceM, cal.facingYawRad, cal.bodyCentreM?.x, cal.bodyCentreM?.z];
    const calibrationValid = calibration.every(Number.isFinite) && calibration.slice(0, 3).every((value) => value > 0) && calibration[3] >= 0;
    // Coordinator approved fresh calibration per choice: compare physical values, not JSON bytes.
    // One micrometre / microradian is consistent with this fixture's 1e-6 geometry checks.
    const calibrationTolerance = 1e-6;
    const calibrationDelta = p.calibration === null ? null : calibration.map((value, index) => value - p.calibration[index]);
    const current = { packageId: c.packageId, chartId: c.selectedVariant?.chartId, sourceHash: c.lineage?.sourceVersionHash };
    const others = Object.entries(p.charts).filter(([key]) => key !== id);
    const distinct = others.every(([, previous]) => previous.chartId !== current.chartId && previous.packageId !== current.packageId);
    const sharedBsgen = id === 'shadow' || others.filter(([key]) => key !== 'shadow').every(([, previous]) => previous.sourceHash === current.sourceHash);
    p.charts[id] = current;
    const state = { ...current, choice: id, ruleset: c.selectedVariant?.rulesetId, xr: r.describe().xr.presenting, input: g.sessionInputKind,
      samePlayer: document.querySelectorAll('aero-game').length === 1 && p.game === g && p.graph === g.graph && p.renderer === r && (!p.world || p.world === r.worldRoot),
      sameCalibration: calibrationValid && (calibrationDelta === null || calibrationDelta.every((value) => Math.abs(value) <= calibrationTolerance)), calibrationValid, calibration, baselineCalibration: p.calibration, calibrationDelta, calibrationTolerance,
      sharedSetup: p.setup === JSON.stringify(g.desiredGameSetup), distinct, sharedBsgen,
      savedSetupUnchanged: p.savedSetup === JSON.stringify(Object.entries(localStorage).filter(([key]) => /^aerobeat\.game-setup\./u.test(key)).sort()),
      forced: g.forcedDifficultyPackageId === c.packageId, walls: g.activeGameplayConfiguration?.obstaclesEnabled, adaptive: Boolean(g.adaptiveRun),
      distance: config.normalSpawnDistanceWorldUnits, speed: r.tuning.worldUnitsPerMs, spacing: t.tierSpacingWorldUnits, offsets: t.offsets, hop: config.bounceHeightWorldUnits, sky: config.skyMode };
    p.world ??= r.worldRoot; p.calibration ??= calibration;
    return state;
  }, choice);
  must(`${j} 4 same one-player Expert VR world, shared settings, distinct charts`, binding.xr && binding.input === 'xr' && binding.ruleset === 'boxing_collider_vr_v1' && binding.packageId === prepared.packageId && binding.forced && binding.samePlayer && binding.sameCalibration && binding.sharedSetup && binding.savedSetupUnchanged && binding.distinct && binding.sharedBsgen && binding.walls === false && !binding.adaptive, JSON.stringify(binding));
  must(`${j} 5 common 34WU/1100ms/.40 tiers, zero offsets/hop/sky`, binding.distance === 34 && Math.abs(binding.speed - 34 / 1100) < 1e-12 && binding.spacing === .4 && Object.values(binding.offsets).every((v) => v === 0) && binding.hop === 0 && binding.sky === 'off', JSON.stringify(binding));
  // Infinite's direction-converted bsgen has no horizontal arrows/hooks, hence no low punches.
  // C4 approved sampling real authored rows, with all three tiers still required across the trio.
  const authoredRows = await game.evaluate((g) => {
    const punches = g.graph.content.getSnapshot().resolvedEvents.filter((e) => /^(straight|hook|uppercut)_(left|right)$/u.test(e.authoredBeat?.type ?? ''));
    const counts = [0, 1, 2].map((row) => punches.filter((e) => Math.floor(e.authoredBeat.spatialTarget?.targetCell / 4) === row).length);
    return { punches: punches.length, counts, present: counts.flatMap((count, row) => count ? [row] : []), absent: counts.flatMap((count, row) => count ? [] : [row]) };
  });
  must(`${j} 6a actual authored punch rows (absent rows are not fabricated)`, authoredRows.punches > 0 && authoredRows.counts.reduce((sum, count) => sum + count, 0) === authoredRows.punches && (choice !== 'proposed' || authoredRows.counts[2] === 0), JSON.stringify(authoredRows));
  J.comparisonTierRows ??= new Set();
  // Observe consecutive real renderer model clocks. A first appearance must bracket its actual
  // 1100ms gate; no seek, synthetic frame, hand-input injection or changed world position.
  for (const row of authoredRows.present) {
    const sample = await game.evaluate(async (g, wantedRow) => {
      const r = g.graph.renderer, tuning = g.boxingHeightTuning(g.graph), now = r.lastModel.nowMs, c = g.xrPresentation.calibration, pc = r.playcanvas;
      const ref = (y) => r.xr.rig.getWorldTransform().clone().invert().transformPoint(r.worldRoot.getWorldTransform().transformPoint(new pc.Vec3(0, y, 0), new pc.Vec3()), new pc.Vec3()).y;
      const events = g.graph.content.getSnapshot().resolvedEvents;
      const event = events.find((e) => { const cell = e.authoredBeat?.spatialTarget?.targetCell; return /^(straight|hook|uppercut)_(left|right)$/u.test(e.authoredBeat?.type ?? '') && Math.floor(cell / 4) === wantedRow && e.centerTimestampMs > now + 1300; });
      if (!event) return { error: `No future punch in row ${wantedRow}` };
      const family = event.authoredBeat.type.replace(/_(left|right)$/u, ''), expectedY = tuning.shoulderWorldY + tuning.offsets[family] + (1 - wantedRow) * tuning.tierSpacingWorldUnits;
      const deadline = performance.now() + 45000; let previousMs = null, modelSeen = null, onset = null;
      while (performance.now() < deadline) {
        const model = r.lastModel;
        if (model !== modelSeen) {
          modelSeen = model;
          if (model.objects?.some((o) => o.kind === 'obstacle')) return { error: 'A wall rendered in walls-off comparison', row: wantedRow };
          const icon = model.objects?.find((o) => o.kind === 'icon' && o.targetId === event.eventId);
          if (icon) {
            const beforeMs = event.centerTimestampMs - model.nowMs, expectedZ = -beforeMs * r.tuning.worldUnitsPerMs;
            const aligned = Math.abs(icon.position.y - expectedY) < 1e-6 && Math.abs(icon.position.z - expectedZ) < 1e-6;
            if (!aligned) return { error: 'Real rendered punch disagrees with shared judge tuning / real render clock', eventId: event.eventId, row: wantedRow, expectedY, expectedZ, position: icon.position };
            onset ??= { previousMs, nowMs: model.nowMs, beforeMs, z: icon.position.z };
            if (beforeMs >= 250 && beforeMs <= 400) return { eventId: event.eventId, row: wantedRow, family, expectedY, y: icon.position.y, z: icon.position.z, drawnM: ref(icon.position.y), judgedM: ref(expectedY), expectedM: c.shoulderHeightM * .769 / .818 + (1 - wantedRow) * .4 * c.cellMetres, beforeMs, onset, gateMs: event.centerTimestampMs - 1100 };
          }
          previousMs = model.nowMs;
        }
        await new Promise((resolve) => setTimeout(resolve, 5));
      }
      return { error: 'No real rendered 250..400ms punch sample within 45s', row: wantedRow, eventId: event.eventId, onset };
    }, row);
    must(`${j} 6 row ${row} actual approach and shared judge-height tuning`, !sample.error && Math.abs(sample.drawnM - sample.judgedM) < .01 && Math.abs(sample.judgedM - sample.expectedM) < .01 && sample.onset.previousMs !== null && sample.onset.previousMs < sample.gateMs + .1 && sample.onset.nowMs >= sample.gateMs - .1 && sample.onset.beforeMs > 0 && sample.onset.beforeMs <= 1100.1, JSON.stringify(sample));
    J.comparisonTierRows.add(row);
    await shot(`diagnostic-${j}-tier-${row}`);
  }
  await installSwingDriver(game, 'controllers', true);
  const contact = await hitRealNote(J);
  must(`${j} 7 real controller punch scores in this VR chart`, Boolean(contact.hit) && contact.after.partitions.some((p) => p.score > 0), JSON.stringify(contact));
  await shot(`diagnostic-${j}-scored`);
  await game.evaluate((g) => g.exitVr());
  const saved = await game.evaluate(() => window.__comparisonRun.savedSetup === JSON.stringify(Object.entries(localStorage).filter(([key]) => /^aerobeat\.game-setup\./u.test(key)).sort()));
  must(`${j} 8 saved Game Setup remains untouched`, saved, 'read-only snapshot; runner never writes Game Setup');
}

/** The athlete-visible pinned review binding, using real import and the existing VR Play path. */
async function journeyPinnedBoxing(J) {
  const { page, game, sleep, j } = J;
  const response = await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  must(`${j} 1 pinned review opens`, response?.ok() === true, `HTTP ${response?.status()}`);
  const prepare = page.getByRole('button', { name: 'Prepare Infinite · Expert', exact: true });
  await prepare.waitFor({ state: 'visible', timeout: 30000 });
  await page.waitForFunction(() => !document.querySelector('#prepare')?.hasAttribute('disabled'), null, { timeout: 60000 });
  // Owned test setup: simulate a saved non-zero webcam setting through the real control handler, then reload.
  await game.evaluate((g) => { const input = g.shadowRoot.querySelector('[data-game-setup-field="boxingHeightOffset:straight"]'); if (!input) throw new Error('Boxing height control missing'); input.value = '1'; g.applyGameSetupControl(input); });
  await page.waitForFunction(() => document.querySelector('aero-game')?.desiredGameSetup.boxingHeightOffsets.straight === 1);
  const savedSetup = await page.evaluate(() => Object.entries(localStorage).find(([, raw]) => { try { return JSON.parse(raw)?.boxingHeightOffsets?.straight === 1; } catch { return false; } }));
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !document.querySelector('#prepare')?.hasAttribute('disabled'), null, { timeout: 60000 });
  await prepare.click();
  await page.waitForFunction(() => !document.querySelector('#play')?.hasAttribute('disabled') || /^Not ready:/u.test(document.querySelector('#status')?.textContent ?? ''), null, { timeout: 180000 });
  const prepared = await game.evaluate((g) => { const c = g.graph.content.getSnapshot(); return { packageId: c.packageId, lineage: c.lineage, forced: g.forcedDifficultyPackageId }; });
  must(`${j} 2 real import is pinned Infinite Standard Expert`, prepared.lineage?.sourceId?.toLowerCase() === '304ea' && prepared.lineage?.sourceVersionHash === 'cdc4954fd328c760e246da7d43e26a6a22157978' && prepared.lineage?.difficulty === 'Expert' && prepared.forced === prepared.packageId, JSON.stringify(prepared));
  await page.getByRole('button', { name: 'Play pinned Boxing in VR', exact: true }).click();
  await page.waitForFunction(() => /^Pinned Infinite Expert in VR\./u.test(document.querySelector('#status')?.textContent ?? '') || /^Not ready:/u.test(document.querySelector('#status')?.textContent ?? ''), null, { timeout: 30000 });
  const started = await game.evaluate((g) => { const c = g.graph.content.getSnapshot(); return { xr: g.graph.renderer.describe().xr.presenting, packageId: c.packageId, ruleset: c.selectedVariant?.rulesetId, adaptive: Boolean(g.adaptiveRun), input: g.sessionInputKind }; });
  must(`${j} 3 visible button starts exact VR chart, no adaptation or webcam`, started.xr && started.packageId === prepared.packageId && started.ruleset === 'boxing_collider_vr_v1' && !started.adaptive && started.input === 'xr', JSON.stringify(started));
  const boxer = boxingAthlete(1.6 / 0.936), grips = boxingTposeGrips(boxer);
  await page.evaluate(([left, right]) => { const d = window.__xrDevice; d.controllers.left.position.set(left.position.x, left.position.y, left.position.z + 0.08); d.controllers.right.position.set(right.position.x, right.position.y, right.position.z + 0.08); }, [grips.left, grips.right]);
  await page.waitForFunction(() => document.querySelector('aero-game')?.graph?.gameplay.getSnapshot().session?.state === 'playing', null, { timeout: 15000 });
  const playing = await game.evaluate((g) => ({ state: g.graph.gameplay.getSnapshot().session?.state, packageId: g.graph.content.getSnapshot().packageId, adaptive: Boolean(g.adaptiveRun), calibration: g.xrPresentation?.calibration }));
  must(`${j} 4 normal calibration reaches fixed-chart Play`, playing.state === 'playing' && playing.packageId === prepared.packageId && !playing.adaptive, JSON.stringify(playing));
  // Sample the real render/song clock in-page; wall sleeps drift on remote software Chromium.
  const approach = await game.evaluate(async (g) => {
    const r = g.graph.renderer, deadline = performance.now() + 15000;
    while (performance.now() < deadline) {
      const model = r.lastModel;
      for (const icon of (model?.objects ?? []).filter((o) => o.kind === 'icon' && o.targetId)) {
        const event = g.graph.content.getSnapshot().resolvedEvents.find((e) => e.eventId === icon.targetId), before = event?.centerTimestampMs - model.nowMs;
        // Check final approach, after the separate authored sky prelude has ended.
        if (!(before >= 250 && before <= 400) || !/^(straight|hook|uppercut)_/u.test(event.authoredBeat?.type ?? '')) continue;
        const tuning = g.boxingHeightTuning(g.graph), family = event.authoredBeat.type.split('_')[0];
        return { eventId: event.eventId, beforeBeatMs: before, drawnY: icon.position.y, judgedY: tuning.shoulderWorldY + tuning.offsets[family], bounce: r.testPresentationConfig.bounceHeightWorldUnits };
      }
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    return null;
  });
  must(`${j} 5 pinned chart has a visible punch to review`, Boolean(approach?.eventId), JSON.stringify(approach));
  console.log(`  actual approach frame before screenshot: ${JSON.stringify(approach)}`);
  must(`${j} 5b visible approach target stays at its judged height before the beat`, Boolean(approach) && approach.beforeBeatMs > 0 && Math.abs(approach.drawnY - approach.judgedY) < 0.01 && approach.bounce === 0, JSON.stringify(approach));
  await page.screenshot({ path: path.join(outDir, 'pinned-boxing-playing.png') });
  const height = await game.evaluate(async (g) => {
    const r = g.graph.renderer, pc = r.playcanvas, c = g.xrPresentation.calibration, deadline = performance.now() + 15000;
    const ref = (y) => r.xr.rig.getWorldTransform().clone().invert().transformPoint(r.worldRoot.getWorldTransform().transformPoint(new pc.Vec3(0, y, 0), new pc.Vec3()), new pc.Vec3()).y;
    while (performance.now() < deadline) {
      const model = r.lastModel, now = model?.nowMs ?? 0;
      for (const icon of (model?.objects ?? []).filter((o) => o.kind === 'icon' && o.targetId)) {
        const e = g.graph.content.getSnapshot().resolvedEvents.find((event) => event.eventId === icon.targetId);
        if (!e || now < e.centerTimestampMs || now - e.centerTimestampMs > 60) continue;
        const family = e.authoredBeat?.type?.split('_')[0], tuning = g.boxingHeightTuning(g.graph);
        return { eventId: e.eventId, shoulderM: c.shoulderHeightM, expectedM: c.shoulderHeightM * 0.769 / 0.818, judgedM: ref(tuning.shoulderWorldY + (tuning.offsets?.[family] ?? 0)), drawnM: ref(icon.position.y) };
      }
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    return null;
  });
  must(`${j} 6 built pinned chart renders and judges at the lowered contact height`, Boolean(height) && Math.abs(height.judgedM - height.expectedM) < 0.005 && Math.abs(height.drawnM - height.judgedM) < 0.01 && height.judgedM < height.shoulderM - 0.07, JSON.stringify(height));
  const offsetPin = await game.evaluate((g, saved) => ({ savedUnchanged: Boolean(saved) && localStorage.getItem(saved[0]) === saved[1], savedStraight: g.desiredGameSetup.boxingHeightOffsets.straight, effective: g.boxingHeightTuning(g.graph).offsets }), savedSetup);
  must(`${j} 7 review ignores saved height offsets without changing stored settings`, offsetPin.savedUnchanged && offsetPin.savedStraight === 1 && Object.values(offsetPin.effective).every((value) => value === 0) && await page.locator('#height-offset-note').isVisible(), JSON.stringify(offsetPin));
  await game.evaluate((g) => g.exitVr());
}

/** Review runners pick a chart without the (removed) Difficulty select: the forcedDifficultyPackageId test hook. */
async function journeyForced(J) {
  const { page, game, sleep, j } = J;
  await openAndImport(J, false);
  const pick = await game.evaluate((g) => { const c = g.libraryView.collections.find((x) => x.collectionId === g.libraryView.selectedCollectionId); const ds = c?.difficulties ?? []; const last = ds[ds.length - 1]; return { all: ds.map((d) => d.packageId), forced: last?.packageId ?? null, current: g.graph.content.getSnapshot().packageId }; });
  must(`${j} 2h the imported song holds several charts (pick the last one, not the current ${pick.current})`, pick.all.length > 1 && pick.forced && pick.forced !== pick.current, JSON.stringify(pick));
  await game.evaluate((g, id) => { g.forcedDifficultyPackageId = id; }, pick.forced);
  const playButton = game.locator('[data-role="vr-play-button"]');
  await playButton.waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
  await playButton.click();
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return g.graph.renderer.describe().xr.presenting && g.graph.gameplay.getSnapshot().session?.state === 'calibrating'; }, null, { timeout: 30000 }).catch(() => {});
  await sleep(500);
  const got = await game.evaluate((g) => ({ packageId: g.graph.content.getSnapshot().packageId, sessionPackage: g.graph.gameplay.getSnapshot().session?.packageId ?? null, state: g.graph.gameplay.getSnapshot().session?.state ?? null, adaptive: Boolean(g.adaptiveRun), note: g.adaptiveNote ?? null }));
  must(`${j} 3 Play uses exactly the forced chart, adaptive off`, got.packageId === pick.forced && got.state === 'calibrating' && !got.adaptive, JSON.stringify({ ...got, forced: pick.forced }));
  await page.evaluate(() => { const d = /** @type {any} */ (window).__xrDevice; d.controllers.left.position.set(-0.8, 1.4, -0.05); d.controllers.right.position.set(0.8, 1.4, -0.05); });
  await page.waitForFunction(() => ['countdown', 'playing'].includes((/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state), null, { timeout: 15000 }).catch(() => {});
  const run = await game.evaluate((g) => ({ state: g.graph.gameplay.getSnapshot().session?.state ?? null, sessionPackage: g.graph.gameplay.getSnapshot().session?.packageId ?? null, contentPackage: g.graph.content.getSnapshot().packageId }));
  must(`${j} 4 the run (countdown/playing) is on the forced chart`, (run.state === 'countdown' || run.state === 'playing') && run.contentPackage === pick.forced && (run.sessionPackage === null || run.sessionPackage === pick.forced), JSON.stringify({ ...run, forced: pick.forced }));
}

/** Athlete-score state for assertions: the controller's view (athleteScoreDebug), gameplay and content. */
const adaptiveDebug = (game) => game.evaluate((g) => { const d = g.athleteScoreDebug, s = g.graph.gameplay.getSnapshot(), c = g.graph.content.getSnapshot(); return { d: JSON.parse(JSON.stringify(d)), state: s.session?.state, t: s.session?.timelinePositionMs, score: s.scorePartitions.reduce((n, p) => n + Number(p.score ?? 0), 0), judged: s.judgements.filter((x) => !x.shadow).length, hits: s.judgements.filter((x) => !x.shadow && x.result === 'hit').length, swaps: s.chartSwaps, siblings: c.siblingCharts ? c.siblingCharts.charts.map((x) => x.difficulty) : null, active: c.siblingCharts?.activeDifficulty ?? null, chartId: c.selectedVariant?.chartId }; });

/** Note stream across live chart switches: every event from the chart served at its time, none doubled, every passed note judged once. */
const chartStream = (game, swaps) => game.evaluate((g, sws) => {
  const events = g.graph.content.getSnapshot().resolvedEvents, judged = g.graph.gameplay.getJudgements().filter((x) => !x.shadow), ids = events.map((e) => String(e.eventId));
  const late = events.filter((e) => e.centerTimestampMs < g.graph.gameplay.getSnapshot().session.timelinePositionMs - 1500 && ['note', 'bomb'].includes(e.authoredBeat?.type));
  const judgedIds = new Set(judged.map((x) => x.eventId)), outcomes = new Set(g.graph.gameplay.getSnapshot().hazardOutcomes.map((x) => x.eventId));
  // Every event belongs to the chart served at its time: the starting chart before the first switch, then each switch's chart.
  const servedAt = (t) => { let d = sws[0].from; for (const w of sws) if (t >= w.switchAtMs) d = w.to; return d.toLowerCase(); };
  const wrong = events.filter((e) => !String(e.chartId).endsWith(`-${servedAt(e.centerTimestampMs)}`)).map((e) => `${e.eventId}@${Math.round(e.centerTimestampMs)}`).slice(0, 5);
  const sw = sws[0];
  return { unique: new Set(ids).size === ids.length, judgedTwice: judged.length - judgedIds.size, unjudged: late.filter((e) => e.authoredBeat.type === 'note' ? !judgedIds.has(String(e.eventId)) : !outcomes.has(String(e.eventId))).map((e) => e.eventId).slice(0, 5), switches: sws.length, wrongChart: wrong, judgedAfter: judged.filter((x) => x.beatCenterTimestampMs >= sw.switchAtMs).length, hitsAfter: judged.filter((x) => x.beatCenterTimestampMs >= sw.switchAtMs && x.result === 'hit').length };
}, swaps);

async function journeyAdaptive(J, struggle) {
  const { page, game, sleep, shot, j } = J;
  if (struggle) {
    // A guest who has already played this session at 5.4 stars (Flow, VR): the controller starts on Expert.
    await page.addInitScript(() => { const now = Date.now(); sessionStorage.setItem('aerobeat.athleteScore.guest.v1', JSON.stringify({ version: 1, ratings: { 'flow-vr': { R: 5.4, sigma: 0.3, sections: 80 } }, playSeconds: { 'flow-vr': 600 }, mostRecentKey: 'flow-vr', sessionStartedAtMs: now - 5 * 60000, lastPlayedAtMs: now - 60000, songsThisSession: 2 })); });
  }
  const { library } = await openAndImport(J, false);
  // 2. No difficulty anywhere: library and BeatSaver detail.
  const ui = await game.evaluate((g) => { const text = (sel) => (g.shadowRoot.querySelector(sel)?.shadowRoot?.textContent ?? '').replace(/\s+/gu, ' '); const roots = ['aero-content-library', 'aero-beatsaver-browser'].map((sel) => g.shadowRoot.querySelector(sel)?.shadowRoot); return { selects: roots.reduce((n, r) => n + (r?.querySelectorAll("select[data-intent$='difficulty-select'], [part='difficulty-select']").length ?? 0), 0), names: ['Easy', 'Normal', 'Hard', 'Expert', 'ExpertPlus', 'Difficulty'].filter((word) => new RegExp(`\\b${word}\\b`, 'u').test(text('aero-content-library') + ' ' + text('aero-beatsaver-browser'))), songs: g.libraryView.collections.map((c) => ({ song: c.songName, charts: c.difficulties.map((d) => d.difficultyId) })) }; });
  must(`${j} 2g no Difficulty select and no difficulty name in the library or BeatSaver detail; the song is one library entry holding its charts`, ui.selects === 0 && ui.names.length === 0 && ui.songs.length === 1 && ui.songs[0].charts.length >= 2, JSON.stringify(ui));
  void library;
  // 3. Play in VR: the game picks the chart.
  const grips = (left, right) => page.evaluate(([l, r]) => { const d = /** @type {any} */ (window).__xrDevice; d.controllers.left.position.set(...l); d.controllers.right.position.set(...r); d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1); }, [left, right]);
  const press = async (hand, buttonId) => { await page.evaluate(([h, b]) => /** @type {any} */ (window).__xrDevice.controllers[h].updateButtonValue(b, 1), [hand, buttonId]); await sleep(250); await page.evaluate(([h, b]) => /** @type {any} */ (window).__xrDevice.controllers[h].updateButtonValue(b, 0), [hand, buttonId]); };
  const debug = () => adaptiveDebug(game);
  await grips([-0.2, 1.0, -0.2], [0.2, 1.0, -0.2]);
  // A signed-in host attaches its web-api client (stand-in recording postPlay) and browserRegion's value.
  await game.evaluate((g) => { /** @type {any} */ (window).__posted = []; g.setAthleteApi({ postPlay: async (event) => { /** @type {any} */ (window).__posted.push(JSON.parse(JSON.stringify(event))); return { ok: true }; } }, { region: () => 'US' }); });
  const playButton = game.locator('[data-role="vr-play-button"]');
  await playButton.waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
  await playButton.click();
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return g.graph.renderer.describe().xr.presenting && g.graph.gameplay.getSnapshot().session?.state === 'calibrating' && g.athleteScoreDebug.active; }, null, { timeout: 30000 }).catch(() => {});
  let d = await debug();
  const startExpect = struggle ? 'Expert' : 'Easy';
  must(`${j} 3a Play in VR: the game holds all ${d.siblings?.length ?? 0} charts and starts on ${startExpect} (${struggle ? 'session rating 5.4' : 'new guest, warm-up'})`, d.state === 'calibrating' && d.d.active && d.siblings?.length === 5 && d.d.song?.servedDifficulty === startExpect && d.d.song?.ratingKey === 'flow-vr', JSON.stringify({ state: d.state, siblings: d.siblings, song: d.d.song && { served: d.d.song.servedDifficulty, key: d.d.song.ratingKey, rating: d.d.song.ratingBefore, siblingLoadMs: d.d.song.siblingLoadMs, log: d.d.song.log }, note: d.d.note }));
  await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
  await page.waitForFunction(() => (/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state === 'playing', null, { timeout: 15000 }).catch(() => {});
  d = await debug();
  must(`${j} 4 T-pose -> playing`, d.state === 'playing', JSON.stringify({ state: d.state }));
  await installEveryNoteDriver(game, struggle ? { missFrom: 12000, missRatio: 0.7 } : { missFrom: null, missRatio: 0 });
  d = await playThroughSwitch(J, { struggle, startExpect });
  await shot(`diagnostic-${j}-after-switch`);
  // 6. Leave: B pauses, B leaves VR, Stop ends the song; the result is published.
  await page.evaluate(() => clearInterval(/** @type {any} */ (window).__swingTimer));
  await checkSongResult(J, { struggle, ratingKey: 'flow-vr', input: 'vr' }, async () => {
    await press('right', 'b-button'); await sleep(400); await press('right', 'b-button');
    await page.waitForFunction(() => !(/** @type {any} */ (document.querySelector('aero-game'))).graph.renderer.describe().xr.presenting, null, { timeout: 10000 }).catch(() => {});
    await game.evaluate((g) => g.stop());
  });
}

/** Steps 5a-5d: play until the chart switches live (and a few seconds past it, past the first minute); returns the last debug read. */
async function playThroughSwitch({ game, sleep, j }, { struggle, startExpect }) {
  let d = await adaptiveDebug(game);
  // 5. Play until the chart switches (and a few seconds past it), at most ~110 s of song.
  const wantedTo = struggle ? 'Hard' : 'Normal';
  const deadline = Date.now() + 150000;
  let atSwitch = null;
  while (Date.now() < deadline) {
    await sleep(1000);
    d = await adaptiveDebug(game);
    if (!atSwitch && d.d.song?.swaps?.length) { atSwitch = d; console.log(`  switch: ${JSON.stringify(d.d.song.swaps[0])} at song ${(d.t / 1000).toFixed(1)} s, score ${d.score}, ${d.hits}/${d.judged} hits`); }
    // Past the switch by a few seconds and past the first minute (a song stopped earlier does not count).
    if (atSwitch && d.t > atSwitch.d.song.swaps[0].switchAtMs + 6000 && d.t > 65000) break;
    if (d.state !== 'playing') break;
  }
  const song = d.d.song;
  console.log(`  controller log: ${(song?.log ?? []).join(' | ')}`);
  console.log(`  controller decisions: ${(song?.controllerDecisions ?? []).slice(-12).join(' | ')}`);
  const first = song?.swaps?.[0];
  must(`${j} 5a the chart steps ${struggle ? 'down' : 'up'} mid-song: ${startExpect} -> ${wantedTo} (live, no pause)`, Boolean(first) && first.from === startExpect && first.to === wantedTo && d.state === 'playing', JSON.stringify({ swaps: song?.swaps, served: song?.servedDifficulty, state: d.state, hits: `${d.hits}/${d.judged}` }));
  must(`${j} 5b gameplay and content switched together at one switch point beyond the visible lead`, d.swaps.length === song.swaps.length && Math.abs(d.swaps[0].switchAtMs - first.switchAtMs) < 1e-6 && first.switchAtMs - first.decidedAtMs >= 1000 && d.active === song.servedDifficulty && /-flow-/u.test(d.chartId ?? '') && d.chartId.endsWith(`-${song.servedDifficulty.toLowerCase()}`), JSON.stringify({ gameplay: d.swaps, adaptive: song.swaps, content: d.active, chartId: d.chartId }));
  const stream = await chartStream(game, song.swaps);
  must(`${j} 5c no note lost or doubled: each note comes from the chart served at its time (every switch), every passed note judged once`, stream.unique && stream.judgedTwice === 0 && stream.unjudged.length === 0 && stream.wrongChart.length === 0 && stream.judgedAfter > 0, JSON.stringify(stream));
  if (!struggle) must(`${j} 5d the score keeps rising on the new chart (hits after the switch)`, d.score > atSwitch.score && stream.hitsAfter > 0, JSON.stringify({ scoreAtSwitch: atSwitch.score, scoreNow: d.score, hitsAfterSwitch: stream.hitsAfter, judgedAfterSwitch: stream.judgedAfter, overall: `${d.hits}/${d.judged}` }));
  return d;
}

/** Steps 6a-6c: leave the song (`leave` ends it the way the input allows), then the published result and the stored rating. */
async function checkSongResult({ page, game, sleep, j }, { struggle, ratingKey, input }, leave) {
  const events = [];
  await page.exposeFunction(`__athleteEvent_${j.replace(/\W/gu, '_')}`, (e) => events.push(e)).catch(() => {});
  await page.evaluate((name) => document.querySelector('aero-game').addEventListener('aero-game-event', (e) => { if (e.detail?.type === 'athlete_score_changed') /** @type {any} */ (window)[name](e.detail.payload); }), `__athleteEvent_${j.replace(/\W/gu, '_')}`);
  await leave();
  await sleep(500);
  const result = await game.evaluate((g) => JSON.parse(JSON.stringify(g.athleteResult)));
  const stored = await page.evaluate(() => JSON.parse(sessionStorage.getItem('aerobeat.athleteScore.guest.v1') ?? 'null'));
  console.log(`  result: ${JSON.stringify(result)}`);
  must(`${j} 6a stopping after a minute publishes the song result: accuracy, average stars, rating before/after, athlete score 0-100`, result?.counted === true && Number.isFinite(result.accuracy) && result.avgStars > 0 && Number.isFinite(result.rating.before) && Number.isFinite(result.rating.after) && result.athleteScore.after >= 0 && result.athleteScore.after <= 100 && events.length >= 1, JSON.stringify({ result, events: events.length }));
  const posted = await page.evaluate(() => /** @type {any} */ (window).__posted);
  const p = posted[0];
  must(`${j} 6c the signed-in host's postPlay receives one song_play: accuracy as a percent, sections s 0-1, region, no punches in Flow`, posted.length === 1 && p.kind === 'song_play' && p.ratingKey === ratingKey && p.input === input && p.mode === 'flow' && Math.abs(p.accuracy - result.accuracy) < 0.06 && p.accuracy > 1 && p.sections.length > 0 && p.sections.every((x) => x.s >= 0 && x.s <= 1) && p.region === 'US' && !('punches' in p) && /^beatsaver:/u.test(p.song ?? '') && Math.abs(p.rating.after - result.rating.after) < 1e-9, JSON.stringify(p && { ...p, sections: `${p.sections.length} sections` }));
  must(`${j} 6b the rating ${struggle ? 'drops' : 'rises'} and the guest rating is kept in sessionStorage (${ratingKey})`, result?.ratingKey === ratingKey && (struggle ? result.rating.after < result.rating.before : result.rating.after > result.rating.before) && Math.abs((stored?.ratings?.[ratingKey]?.R ?? NaN) - result.rating.after) < 1e-9, JSON.stringify({ key: result?.ratingKey, before: result?.rating?.before, after: result?.rating?.after, stored: stored?.ratings }));
}

// ---------- journey: athlete score in webcam Play (flat, fake camera) ----------
/**
 * Replaces only the CV service's landmark output (graph.cv.getLatestPoseFrame) in the production service graph:
 * the real camera (Chromium's fake capture device behind getUserMedia), the real video element and the real
 * MediaPipe CV service still start, run and stop with Play; the game reads its pose frames from this feed
 * instead of from MediaPipe (the fake camera shows a test pattern, not a person). Frames carry the live
 * sourceId, as MediaPipe frames do, are made on read at up to 30 fps, and go through the game's own display loop (input calibration,
 * equipment poses, the judge). Installed by re-connecting <aero-game> with a wrapped serviceGraphFactory
 * (as scripts/fixtures/scored-play-browser-harness.js does), before anything is imported.
 * Feed modes: 'tpose' (arms level), 'rest' (arms down), 'play' (each wrist swings through every note of its
 * hand in the chart being served right now, along the authored direction, as installEveryNoteDriver does in VR).
 */
async function installWebcamPoseFeed(game) {
  await game.evaluate((g) => {
    const w = /** @type {any} */ (window), parent = g.parentNode, original = g.serviceGraphFactory;
    const feed = w.__webcamPose = { mode: 'rest', frame: null, frames: 0, real: null };
    g.remove();
    g.serviceGraphFactory = (options) => {
      const graph = original(options), real = graph.cv, cv = {};
      for (const key of Object.getOwnPropertyNames(real)) {
        const desc = /** @type {PropertyDescriptor} */ (Object.getOwnPropertyDescriptor(real, key));
        if (desc.get) Object.defineProperty(cv, key, { get: () => real[key], enumerable: true });
        else cv[key] = typeof desc.value === 'function' ? (...a) => real[key](...a) : desc.value;
      }
      cv.getLatestPoseFrame = () => (real.running ? feed.read() : undefined);
      feed.real = real;
      return Object.freeze({ ...graph, cv: Object.freeze(cv) });
    };
    parent.append(g);
    const DIRS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0], 'up-left': [-Math.SQRT1_2, Math.SQRT1_2], 'up-right': [Math.SQRT1_2, Math.SQRT1_2], 'down-left': [-Math.SQRT1_2, -Math.SQRT1_2], 'down-right': [Math.SQRT1_2, -Math.SQRT1_2] };
    const NAMES = ['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right'];
    const clamp = (v) => Math.max(0.005, Math.min(0.995, v));
    // Judge space (column x 0..3, row y = 2 - row) -> mirrored camera landmark inside the calibrated body bounds.
    const toLandmark = (b, x, y) => ({ x: clamp(1 - (b.left + (x + 0.5) / 4 * (b.right - b.left))), y: clamp(b.top + (2.5 - y) / 3 * (b.bottom - b.top)) });
    let cacheSource = null, byHand = { left: [], right: [] };
    const notes = () => {
      const events = g.graph.content.getSnapshot().resolvedEvents;
      if (events !== cacheSource) { cacheSource = events; byHand = { left: [], right: [] }; for (const e of events) { const b = e.authoredBeat; if (b?.type === 'note' && (b.hand === 'left' || b.hand === 'right') && Number.isInteger(b.placement)) byHand[b.hand].push(e); } for (const h of ['left', 'right']) byHand[h].sort((a, b) => a.centerTimestampMs - b.centerTimestampMs); }
      return byHand;
    };
    const swingWrist = (hand, b, now) => {
      const list = notes()[hand], rest = hand === 'left' ? toLandmark(b, -0.4, -0.4) : toLandmark(b, 3.4, -0.4);
      const i = list.findIndex((e) => e.centerTimestampMs + 200 >= now), e = i >= 0 ? list[i] : null;
      if (!e) return rest;
      const beat = e.authoredBeat, col = beat.placement % 4, row = Math.floor(beat.placement / 4), dir = DIRS[typeof beat.direction === 'number' ? NAMES[beat.direction] : beat.direction] ?? DIRS.down;
      const prev = list[i - 1], next = list[i + 1], room = Math.min(prev ? e.centerTimestampMs - prev.centerTimestampMs : 1e9, next ? next.centerTimestampMs - e.centerTimestampMs : 1e9);
      // The wrist waits at the swing start (as the VR driver does), so it never sweeps a note from the rest pose.
      const duration = Math.max(140, Math.min(360, room * 0.8)), length = 2.4 * duration / 360;
      const t = Math.max(0, Math.min(1, (now - (e.centerTimestampMs - duration / 2)) / duration)), s = (t - 0.5) * length;
      return toLandmark(b, col + dir[0] * s, 2 - row + dir[1] * s);
    };
    // A camera at up to 30 fps with no capture latency: a frame is made when the game reads one (at most every
    // 33 ms), from the song clock at that moment, so a slow display loop never pairs a pose with a stale time.
    feed.read = () => {
      const graph = g.graph; if (!graph) return undefined;
      if (feed.frame && performance.now() - feed.frame.timestampMs < 1000 / 30) return feed.frame;
      const tPose = feed.mode === 'tpose', y = tPose ? 0.4 : 0.58;
      let left = tPose ? { x: 0.05, y: 0.4 } : { x: 0.05, y: 0.58 }, right = tPose ? { x: 0.95, y: 0.4 } : { x: 0.95, y: 0.58 };
      const bounds = graph.input.getSnapshot().calibration?.bounds;
      if (feed.mode === 'play' && bounds && graph.gameplay.getSnapshot().session?.state === 'playing') {
        const now = graph.audio.getClockSnapshot().positionSeconds * 1000;
        left = swingWrist('left', bounds, now); right = swingWrist('right', bounds, now);
      }
      const points = { nose: { x: 0.5, y: 0.2 }, left_shoulder: { x: 0.35, y: 0.4 }, right_shoulder: { x: 0.65, y: 0.4 }, left_elbow: { x: 0.2, y }, right_elbow: { x: 0.8, y }, left_wrist: left, right_wrist: right, left_hip: { x: 0.43, y: 0.68 }, right_hip: { x: 0.57, y: 0.68 } };
      feed.frame = Object.freeze({ sourceId: 'aero.mediapipe.live', timestampMs: performance.now(), mirrored: true, landmarks: Object.freeze(Object.entries(points).map(([name, p]) => Object.freeze({ name, x: p.x, y: p.y, confidence: 0.99 }))) });
      feed.frames += 1;
      return feed.frame;
    };
  });
}

async function journeyAdaptiveWebcam(J) {
  const { page, game, sleep, shot, j } = J;
  await openAndImport(J, false, false, () => installWebcamPoseFeed(game));
  const setMode = (mode) => page.evaluate((m) => { /** @type {any} */ (window).__webcamPose.mode = m; }, mode);
  // A signed-in host attaches its web-api client (stand-in recording postPlay), as in the VR adaptive journey.
  await game.evaluate((g) => { /** @type {any} */ (window).__posted = []; g.setAthleteApi({ postPlay: async (event) => { /** @type {any} */ (window).__posted.push(JSON.parse(JSON.stringify(event))); return { ok: true }; } }, { region: () => 'US' }); });
  // 3. Flow (openAndImport checked the radio), Start: webcam Play with the real camera; the game picks the chart.
  await setMode('tpose');
  await game.locator('aero-session-actions').getByRole('button', { name: 'Start', exact: true }).click();
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return g.graph.gameplay.getSnapshot().session?.state === 'calibrating' && g.athleteScoreDebug.active && !g.menuOpen; }, null, { timeout: 90000 }).catch(() => {});
  let d = await adaptiveDebug(game);
  must(`${j} 3a webcam Play: the game holds all ${d.siblings?.length ?? 0} charts and starts on Easy (new guest, warm-up), rating key flow-webcam`, d.state === 'calibrating' && d.d.active && d.siblings?.length === 5 && d.d.song?.servedDifficulty === 'Easy' && d.d.song?.ratingKey === 'flow-webcam', JSON.stringify({ state: d.state, siblings: d.siblings, song: d.d.song && { served: d.d.song.servedDifficulty, key: d.d.song.ratingKey, rating: d.d.song.ratingBefore, siblingLoadMs: d.d.song.siblingLoadMs, log: d.d.song.log }, note: d.d.note }));
  const camera = await game.evaluate((g) => { const track = g.graph.video.getRetainedCameraStream()?.getVideoTracks()[0], s = g.graph.gameplay.getSnapshot().session, video = g.shadowRoot.querySelector('video'); return { purpose: s.purpose, input: g.sessionInputKind, xr: g.graph.renderer.describe().xr?.presenting ?? false, track: track ? { label: track.label, state: track.readyState } : null, videoSize: video ? `${video.videoWidth}x${video.videoHeight}` : null, cv: g.graph.cv.getStatus().lifecycleState, lease: g.leaseSnapshotForGameplay().resources }; });
  must(`${j} 3b real camera path: fake capture device live in the video element, CV service running, camera+audio lease, flat (no VR)`, camera.purpose === 'play' && camera.input === 'camera' && !camera.xr && camera.track?.state === 'live' && camera.cv === 'running' && JSON.stringify(camera.lease) === '["camera","audio"]', JSON.stringify(camera));
  // 4. Hold the T-pose until calibrated, then arms down: countdown -> playing.
  await page.waitForFunction(() => Boolean((/** @type {any} */ (document.querySelector('aero-game'))).graph.input.getSnapshot().calibration.calibrationId), null, { timeout: 20000 }).catch(() => {});
  await setMode('rest');
  await page.waitForFunction(() => (/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state === 'playing', null, { timeout: 20000 }).catch(() => {});
  d = await adaptiveDebug(game);
  const calibration = await game.evaluate((g) => { const i = g.graph.input.getSnapshot(); return { state: i.calibration.state, bounds: i.calibration.bounds, evidence: i.latestEvidence?.provenance ?? null }; });
  must(`${j} 4 T-pose calibrates through the camera input, arms down -> countdown -> playing`, d.state === 'playing' && calibration.state === 'calibrated' && calibration.evidence === 'measured', JSON.stringify({ state: d.state, calibration }));
  await setMode('play');
  d = await playThroughSwitch(J, { struggle: false, startExpect: 'Easy' });
  const fed = await page.evaluate(() => { const f = /** @type {any} */ (window).__webcamPose; return { frames: f.frames, real: f.real.getPerformanceSample?.() ?? null }; });
  console.log(`  pose feed: ${fed.frames} frames; real CV ${JSON.stringify(fed.real)}`);
  await shot(`diagnostic-${j}-after-switch`);
  // 6. Stop ends the song after the first minute; the result is published under flow-webcam.
  await setMode('rest');
  await checkSongResult(J, { struggle: false, ratingKey: 'flow-webcam', input: 'webcam' }, () => game.evaluate((g) => g.stop()));
}

// ---------- journey: athlete score dev mode overlay (Bead aerobeat-web-assembly-3r8t.6) ----------
const DEV_RATING_KEYS = ['flow-webcam', 'flow-vr', 'boxing-webcam', 'boxing-vr'];
async function journeyDevOverlay(J) {
  const { page, game, sleep, shot, j } = J;
  const overlay = () => game.evaluate((g) => {
    const el = g.shadowRoot.querySelector('[data-role="athlete-dev-overlay"]'), xr = g.graph.renderer.describe().xr;
    const out = { exists: Boolean(el), text: el?.textContent ?? '', panel: { visible: Boolean(xr.devPanel?.visible), lines: [...(xr.devPanel?.lines ?? [])] }, devMode: g.devMode, state: g.graph.gameplay.getSnapshot().session?.state ?? null };
    if (el) { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); out.box = { left: r.left, top: r.top, right: r.right, width: r.width, height: r.height, viewW: innerWidth, hidden: el.hidden, display: cs.display, pointerEvents: cs.pointerEvents, font: cs.fontFamily, bg: cs.backgroundColor }; }
    return out;
  });
  const grips = (left, right) => page.evaluate(([l, r]) => { const d = /** @type {any} */ (window).__xrDevice; d.controllers.left.position.set(...l); d.controllers.right.position.set(...r); d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1); }, [left, right]);
  const press = async (p, hand, buttonId) => { await p.evaluate(([h, b]) => /** @type {any} */ (window).__xrDevice.controllers[h].updateButtonValue(b, 1), [hand, buttonId]); await sleep(250); await p.evaluate(([h, b]) => /** @type {any} */ (window).__xrDevice.controllers[h].updateButtonValue(b, 0), [hand, buttonId]); };
  const playInVr = async (P) => {
    await P.page.evaluate(() => { const d = /** @type {any} */ (window).__xrDevice; d.controllers.left.position.set(-0.2, 1.0, -0.2); d.controllers.right.position.set(0.2, 1.0, -0.2); });
    const button = P.game.locator('[data-role="vr-play-button"]');
    await button.waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
    await button.click();
    await P.page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return g.graph.renderer.describe().xr.presenting && g.graph.gameplay.getSnapshot().session?.state === 'calibrating'; }, null, { timeout: 30000 }).catch(() => {});
    await P.page.evaluate(() => { const d = /** @type {any} */ (window).__xrDevice; d.controllers.left.position.set(-0.8, 1.4, -0.05); d.controllers.right.position.set(0.8, 1.4, -0.05); });
    await P.page.waitForFunction(() => (/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state === 'playing', null, { timeout: 15000 }).catch(() => {});
  };

  // A. Dev mode off (default): a normal athlete sees no overlay anywhere.
  const off = await openJourney(`${j}-off`);
  try {
    await openAndImport({ ...off, j: `${j} A` }, false);
    const before = await off.game.evaluate((g) => g.devMode);
    await playInVr(off);
    await installEveryNoteDriver(off.game, { missFrom: null, missRatio: 0 });
    await off.page.waitForTimeout(12000);
    const o = await off.game.evaluate((g) => ({ exists: Boolean(g.shadowRoot.querySelector('[data-role="athlete-dev-overlay"], .athlete-dev-overlay')), panel: g.graph.renderer.describe().xr.devPanel ?? null, state: g.graph.gameplay.getSnapshot().session?.state, decisions: (g.athleteScoreDebug.song?.controllerDecisions ?? []).length }));
    must(`${j} A1 dev mode off by default: Play in VR runs with no overlay element and no VR dev panel`, before === false && o.state === 'playing' && !o.exists && o.panel?.visible === false && o.panel.lines.length === 0 && o.decisions >= 1, JSON.stringify({ devModeBefore: before, ...o }));
  } finally { await off.page.evaluate(() => clearInterval(/** @type {any} */ (window).__swingTimer)).catch(() => {}); await off.context.close(); }

  // B. Dev mode on (an admin or dev account: the host passes /v1/me devMode).
  await openAndImport({ ...J, j: `${j} B` }, false);
  await game.evaluate((g) => g.setDevMode(true));
  let o = await overlay();
  must(`${j} B1 setDevMode(true): nothing shown outside Play (menu)`, o.devMode === true && !o.exists && !o.panel.visible, JSON.stringify(o));
  await grips([-0.2, 1.0, -0.2], [0.2, 1.0, -0.2]);
  await playInVr(J);
  await installEveryNoteDriver(game, { missFrom: null, missRatio: 0 });
  // Wait until a 4-bar boundary has been decided (the log shows "bar N: ...").
  await page.waitForFunction(() => (/** @type {any} */ (document.querySelector('aero-game'))).graph.renderer.describe().xr.devPanel.lines.some((l) => /^bar \d+:/u.test(l)), null, { timeout: 60000 }).catch(() => {});
  await sleep(400);
  o = await overlay();
  const debugNow = await game.evaluate((g) => JSON.parse(JSON.stringify(g.athleteScoreDebug)));
  const panelText = o.panel.lines.join('\n');
  console.log(`  VR dev panel:\n    ${o.panel.lines.join('\n    ')}`);
  must(`${j} B2 Play in VR: the world-space dev panel shows the four ratings (R x 100, sigma), blend and score, the level now playing`, o.state === 'playing' && o.panel.visible && DEV_RATING_KEYS.every((k) => o.panel.lines.some((l) => l.startsWith(k))) && /flow-vr\* +R +\d+ +σ \d\.\d\d/u.test(panelText) && /blend R \d\.\d\d \(\d+\) +score \d+\/100/u.test(panelText) && new RegExp(`now ${debugNow.song?.servedDifficulty} \\(level ${debugNow.song?.servedLevel}\\)`, 'u').test(panelText) && /next switch: |no switch planned/u.test(panelText), JSON.stringify(o.panel.lines));
  must(`${j} B3 the panel logs at least one controller decision ("bar N: ...")`, o.panel.lines.some((l) => /^bar \d+:/u.test(l)), JSON.stringify(o.panel.lines.slice(-8)));
  must(`${j} B4 in VR the DOM copy stays hidden (invisible in the headset)`, o.exists && o.box?.hidden === true, JSON.stringify(o.box));
  await shot('vr-dev-overlay');
  // Leave VR: B pauses, B leaves; the paused Play shows the DOM panel in the flat view.
  await page.evaluate(() => clearInterval(/** @type {any} */ (window).__swingTimer));
  const ratingInRun = debugNow.song?.rating?.R;
  // Park both controllers at rest so the paused flat frame (frozen sabers) is the same every run.
  await grips([-0.25, 1.0, -0.3], [0.25, 1.0, -0.3]); await sleep(300);
  await press(page, 'right', 'b-button'); await sleep(400); await press(page, 'right', 'b-button');
  await page.waitForFunction(() => !(/** @type {any} */ (document.querySelector('aero-game'))).graph.renderer.describe().xr.presenting, null, { timeout: 10000 }).catch(() => {});
  await sleep(800);
  o = await overlay();
  const b = o.box ?? {};
  must(`${j} B5 2D: paused Play shows the DOM panel top right, monospace, semi-transparent, click-through, with the four keys, level and a decision`, o.state === 'paused_manual' && o.exists && !b.hidden && b.display !== 'none' && b.right > b.viewW - 40 && b.left > b.viewW / 2 && b.top < 120 && b.pointerEvents === 'none' && /mono/iu.test(b.font) && /rgba\(.*0\.\d+\)/u.test(b.bg) && DEV_RATING_KEYS.every((k) => o.text.includes(k)) && /now \w+ \(level \d\)/u.test(o.text) && /\nbar \d+:/u.test(o.text), JSON.stringify({ state: o.state, box: b, text: o.text }));
  const through = await game.evaluate((g) => { const el = g.shadowRoot.querySelector('[data-role="athlete-dev-overlay"]'), r = el.getBoundingClientRect(); return g.shadowRoot.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) !== el; });
  must(`${j} B6 the panel does not block input (hit testing passes through it)`, through === true, String(through));
  await shot('flat-dev-overlay');
  const after = await game.evaluate((g) => JSON.parse(JSON.stringify(g.athleteScoreDebug)));
  must(`${j} B7 read only: showing the overlay changed neither the rating nor the stored ratings`, after.song?.rating?.R === ratingInRun && JSON.stringify(after.ratings) === JSON.stringify(debugNow.ratings), JSON.stringify({ inRun: ratingInRun, now: after.song?.rating?.R, stored: after.ratings }));
  await game.evaluate((g) => g.setDevMode(false));
  o = await overlay();
  must(`${j} B8 setDevMode(false) removes the overlay at once`, !o.exists && !o.panel.visible && o.devMode === false, JSON.stringify({ exists: o.exists, devMode: o.devMode }));
}

// ---------- journey: Capture Data (m5ix.17): record a VR Play run, download it, replay it offline ----------
async function journeyCapture(J, captureMenu) {
  const { page, game, sleep, j } = J;
  // Signed-in athlete, account API stand-in (the real one is bsgen's; this checks the game's client):
  // GET /v1/me {capture:true}, POST /v1/captures, presigned PUT, POST .../complete, PUT /v1/me/prefs.
  const api = { calls: [], uploaded: null, complete: null, createBytes: null };
  await page.route('https://api.aerobeat-workouts.com/**', async (route) => {
    const req = route.request(), u = new URL(req.url()); api.calls.push(`${req.method()} ${u.pathname}`);
    if (u.pathname === '/v1/me') return route.fulfill({ json: { capture: true } });
    if (u.pathname === '/v1/me/prefs') return route.fulfill({ json: {} });
    if (u.pathname === '/v1/captures') { api.createBytes = req.postDataJSON()?.bytes ?? null; }
    if (u.pathname === '/v1/captures') return route.fulfill({ status: 201, json: { captureId: 'cap-1', uploadUrl: 'https://api.aerobeat-workouts.com/s3/cap-1', expiresIn: 3600, maxBytes: 10485760 } });
    if (u.pathname === '/s3/cap-1') { api.uploaded = req.postDataBuffer(); return route.fulfill({ status: 200, body: '' }); }
    if (u.pathname.endsWith('/complete')) { api.complete = req.postDataJSON(); return route.fulfill({ status: 201, json: {} }); }
    return route.fulfill({ status: 404, body: '' });
  });
  const { mode } = await openAndImport(J, captureMenu, true);
  const signedIn = await game.evaluate((g) => g.setCaptureAccount({ apiBase: 'https://api.aerobeat-workouts.com', getAccessToken: () => 'athlete-token' }));
  const settings = await game.evaluate((g) => ({ optedOut: g.captureSettings.optedOut, setter: typeof g.captureSettings.setOptedOut }));
  must(`${j} 2g signed in: GET /v1/me capture:true makes the athlete eligible; game.captureSettings exposed`, signedIn === true && settings.optedOut === false && settings.setter === 'function' && api.calls.includes('GET /v1/me'), JSON.stringify({ signedIn, settings, calls: api.calls }));
  const state = () => game.evaluate((g) => ({ state: g.graph.gameplay.getSnapshot().session?.state ?? null, presenting: g.graph.renderer.describe().xr.presenting, capturing: Boolean(g.xrCapture), xrFrames: g.xrCapture?.xrFrames ?? 0, advances: g.xrCapture?.advances ?? 0 }));
  const grips = (left, right) => page.evaluate(([l, r]) => { const d = /** @type {any} */ (window).__xrDevice; d.controllers.left.position.set(...l); d.controllers.right.position.set(...r); d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1); }, [left, right]);
  const press = async (hand, buttonId) => { await page.evaluate(([h, b]) => /** @type {any} */ (window).__xrDevice.controllers[h].updateButtonValue(b, 1), [hand, buttonId]); await sleep(250); await page.evaluate(([h, b]) => /** @type {any} */ (window).__xrDevice.controllers[h].updateButtonValue(b, 0), [hand, buttonId]); };
  const playButton = game.locator('[data-role="vr-play-button"]');
  await playButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  await grips([-0.2, 1.0, -0.2], [0.2, 1.0, -0.2]);
  await playButton.click();
  // A configured song already sits in 'calibrating' before Play: also wait for the Play session itself (it loads the song's sibling charts first).
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return g.graph.renderer.describe().xr.presenting && g.sessionStartRequested && g.activeSessionAction === 'start' && g.graph.gameplay.getSnapshot().session?.state === 'calibrating'; }, null, { timeout: 30000 }).catch(() => {});
  let s = await state();
  must(`${j} 3 ${mode} Play in VR: calibrating, and the run is being captured`, s.presenting && s.state === 'calibrating' && s.capturing, JSON.stringify(s));
  await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
  await installSwingDriver(game);
  await page.waitForFunction(() => (/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state === 'playing', null, { timeout: 15000 }).catch(() => {});
  await game.evaluate(() => /** @type {any} */ (window).__swing.rest());
  s = await state();
  must(`${j} 4 T-pose -> playing`, s.state === 'playing', JSON.stringify(s));
  // 5. Swing / punch at successive upcoming targets for ~25 s of song: a real mix of hits and misses.
  const tried = [];
  const deadline = Date.now() + 40000;
  let attempts = 0;
  while (Date.now() < deadline && attempts < 14) {
    const next = await game.evaluate((g, triedIds) => {
      const now = g.graph.audio.getClockSnapshot().positionSeconds * 1000, swing = /** @type {any} */ (window).__swing, targets = swing.targets();
      const pick = targets.find((t, i) => t.event.centerTimestampMs > now + 700 && !triedIds.includes(t.event.eventId) && !targets.some((o, k) => k !== i && o.hand === t.hand && Math.abs(o.event.centerTimestampMs - t.event.centerTimestampMs) < 450));
      if (!pick) return { now, pick: null };
      swing.aim(pick);
      return { now, pick: { eventId: pick.event.eventId, centerTimestampMs: pick.event.centerTimestampMs } };
    }, tried);
    if (!next.pick) { await sleep(500); continue; }
    tried.push(next.pick.eventId); attempts++;
    await sleep(Math.max(0, next.pick.centerTimestampMs - next.now + 350));
    await game.evaluate(() => { const w = /** @type {any} */ (window); w.__swing.plan = null; w.__swing.rest(); });
    if (next.now > 45000) break;
  }
  await sleep(1500);
  const judged = () => game.evaluate((g) => { const s = g.graph.gameplay.getSnapshot(); return { judgements: s.judgements.map((x) => ({ eventId: x.eventId, result: x.result, diagnostics: x.diagnostics })), score: s.scorePartitions[0]?.score ?? 0 }; });
  let live = await judged();
  const results = live.judgements.reduce((a, x) => ({ ...a, [x.result]: (a[x.result] ?? 0) + 1 }), {});
  must(`${j} 5 swings at ${attempts} targets: judgements recorded (hits and misses)`, live.judgements.length > 0 && Boolean(results.hit), JSON.stringify(results));
  // 6. B pauses, B on the pause panel leaves VR.
  await press('right', 'b-button'); await sleep(400);
  await press('right', 'b-button');
  await page.waitForFunction(() => !(/** @type {any} */ (document.querySelector('aero-game'))).graph.renderer.describe().xr.presenting, null, { timeout: 10000 }).catch(() => {});
  s = await state();
  must(`${j} 6 B pauses, B leaves VR; the capture holds every XR frame and judge advance`, !s.presenting && s.state === 'paused_manual' && s.xrFrames > 100 && s.advances > 100, JSON.stringify(s));
  live = await judged();
  const queuedWhilePaused = await game.evaluate(async (g) => (await g.captureSink.pending()).length);
  // 6b. The run was left paused (not finished): nothing is uploaded for an unfinished run.
  step(`${j} 6b an unfinished (paused) run is not uploaded`, queuedWhilePaused === 0 && !api.calls.includes('POST /v1/captures'), JSON.stringify({ queuedWhilePaused, calls: api.calls }));
  // 7. Menu -> Download Data saves the VR capture.
  const menuButton = game.locator('[data-role="menu-button"]');
  if ((await menuButton.getAttribute('data-menu-state')) !== 'open') await menuButton.click();
  const download = game.locator("[data-role='download-data']");
  await page.waitForFunction(() => { const b = document.querySelector('aero-game')?.shadowRoot?.querySelector("[data-role='download-data']"); return b instanceof HTMLButtonElement && !b.disabled && /notes/u.test(b.textContent ?? ''); }, null, { timeout: 10000 }).catch(() => {});
  const label = (await download.textContent()) ?? '';
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), download.click()]);
  const savedPath = path.join(outDir, `capture-${file.suggestedFilename()}`);
  await file.saveAs(savedPath);
  const bytes = readFileSync(savedPath).length;
  must(`${j} 7 menu "Download Data" saves the VR capture`, /\.abxc\.gz$/u.test(file.suggestedFilename()) && bytes > 1000, `${label} -> ${path.relative(repo, savedPath)} (${(bytes / 1024).toFixed(0)} KiB)`);
  // 8. Offline replay through the same judge (node, no browser).
  let out = '', code = 0;
  try { out = execFileSync(process.execPath, [path.join(repo, 'scripts/replay-vr-capture.mjs'), savedPath], { cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch (error) { out = String(/** @type {any} */ (error).stdout ?? ''); code = /** @type {any} */ (error).status ?? 1; }
  console.log(out.split('\n').map((l) => `  | ${l}`).join('\n'));
  const json = JSON.parse(execFileSync(process.execPath, [path.join(repo, 'scripts/replay-vr-capture.mjs'), savedPath, '--json'], { cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).toString() || '{}');
  const sameAsPage = json.events?.length === live.judgements.length && json.events.every((e, i) => e.eventId === live.judgements[i].eventId && e.replayed?.result === live.judgements[i].result);
  must(`${j} 8 offline replay reproduces the run exactly (every judgement, score, state)`, code === 0 && /REPLAY IDENTICAL/u.test(out) && json.identical === true && sameAsPage, `exit ${code}; ${json.events?.length} judgements vs page ${live.judgements.length}; page score ${live.score}; checks ${JSON.stringify(json.checks)}`);
  // 9. End the run (the public stop: the session completes, as at the song's end): the capture is queued and
  //    uploaded in idle time.
  await game.evaluate((g) => g.stop());
  const finished = await game.evaluate((g) => ({ state: g.graph.gameplay.getSnapshot().session.state, summary: g.lastXrCapture?.describe().summary ?? null }));
  const t0 = Date.now(); while (!api.complete && Date.now() - t0 < 20000) await sleep(250);
  must(`${j} 9 idle upload: POST /v1/captures {bytes}, PUT exactly those bytes, POST complete {map, mode, input, durationSec, bytes}`, api.uploaded !== null && api.uploaded.length > 1000 && api.uploaded[0] === 0x1f && api.complete?.map === `beatsaver:${mapId}` && api.complete?.input === 'vr' && api.complete?.bytes === api.uploaded.length && api.createBytes === api.uploaded.length && ['flow', 'boxing'].includes(api.complete?.mode), JSON.stringify({ calls: api.calls, createBytes: api.createBytes, bytes: api.uploaded?.length ?? null, complete: api.complete, finished }));
  // 10. Account-settings toggle: opting out persists locally and PUTs /v1/me/prefs.
  const optOut = await game.evaluate(async (g) => { await g.captureSettings.setOptedOut(true); return { optedOut: g.captureSettings.optedOut, stored: localStorage.getItem('aerobeat.captureOptOut'), eligible: g.captureSink.eligible }; });
  must(`${j} 10 captureSettings.setOptedOut(true): PUT /v1/me/prefs, persisted, no longer eligible`, optOut.optedOut && optOut.stored === 'true' && !optOut.eligible && api.calls.includes('PUT /v1/me/prefs'), JSON.stringify(optOut));
  await game.evaluate((g) => g.captureSettings.setOptedOut(false));
}

// ---------- journey: VR menu -> Play in VR without leaving VR (design/vr-menu-handoff) ----------
async function journeyHandoff(J) {
  const { page, game, sleep, shot, j } = J;
  const playState = () => game.evaluate((g) => { const s = g.graph.gameplay.getSnapshot(), xr = g.graph.renderer.describe().xr; return { state: s.session?.state ?? null, purpose: s.session?.purpose ?? null, presenting: xr.presenting, hud: [...(xr.hud?.lines ?? [])] }; });
  const grips = (left, right) => page.evaluate(([l, r]) => { const d = /** @type {any} */ (window).__xrDevice; d.controllers.left.position.set(...l); d.controllers.right.position.set(...r); d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1); }, [left, right]);
  const trigger = (v) => page.evaluate((val) => /** @type {any} */ (window).__xrDevice.controllers.right.updateButtonValue('trigger', val), v);
  const menuState = (name) => page.evaluate((n) => { const m = /** @type {any} */ (window).__menu, o = m.targets.find((x) => x.name === n); return { hover: o?.hover ?? null, arm: o?.arm ?? null, screen: m.screen, moving: m.moving, plays: m.playCount, active: m.xr.active }; }, name);
  // Aim the right controller from hand height at a menu target's hit-plane centre (as the theme repo's tools/xr.mjs).
  const aim = (name) => page.evaluate((n) => {
    const m = /** @type {any} */ (window).__menu, dev = /** @type {any} */ (window).__xrDevice, c = dev.controllers.right, R = m.context.camera.parent.getPosition(), h = dev.position;
    c.position.set(h.x + 0.18, h.y - 0.35, h.z - 0.25);
    const o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z }, t = m.targets.find((x) => x.name === n).hit.getPosition();
    let d = { x: t.x - o.x, y: t.y - o.y, z: t.z - o.z }; const L = Math.hypot(d.x, d.y, d.z); d = { x: d.x / L, y: d.y / L, z: d.z / L };
    let q = [d.y, -d.x, 0, 1 - d.z]; const qn = Math.hypot(...q); q = q.map((v) => v / qn); c.quaternion.set(q[0], q[1], q[2], q[3]);
  }, name);

  // 1. Open the page: the menu fills the screen; the built game is connected and full size behind it.
  const response = await page.goto(handoffUrl, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => /** @type {any} */ (window).__compReady === true, null, { timeout: 60000 }).catch(() => {});
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return Boolean(g?.graph && g.lifecycle === 'connected'); }, null, { timeout: 60000 }).catch(() => {});
  await page.waitForFunction(() => !(/** @type {any} */ (window).__menu?.moving), null, { timeout: 20000 }).catch(() => {});
  releaseProof = await page.evaluate(() => fetch(new URL('version.json', location.href)).then((r) => (r.ok ? r.json() : null)).then((v) => v?.product ?? null).catch(() => null)).catch(() => null);
  const opened = await page.evaluate(() => { const g = /** @type {any} */ (document.querySelector('aero-game')), r = g?.getBoundingClientRect(), c = document.getElementById('c')?.getBoundingClientRect(); return { menu: Boolean(/** @type {any} */ (window).__menu), screen: /** @type {any} */ (window).__menu?.screen?.id ?? null, game: { connected: Boolean(g?.isConnected), lifecycle: g?.lifecycle ?? null, w: Math.round(r?.width ?? 0), h: Math.round(r?.height ?? 0), pointerEvents: g ? getComputedStyle(g.parentElement).pointerEvents : null }, canvas: { w: Math.round(c?.width ?? 0), h: Math.round(c?.height ?? 0) }, bundle: document.querySelector('script[type="module"][src]')?.getAttribute('src') ?? null }; });
  must(`${j} 1 open the handoff page: menu home screen, game connected and full size behind it`, response?.ok() === true && opened.menu && opened.screen === 'home' && opened.game.connected && opened.game.lifecycle === 'connected' && opened.game.w === viewport.width && opened.game.h === viewport.height && opened.game.pointerEvents === 'none' && opened.canvas.w === viewport.width, `HTTP ${response?.status()} ${JSON.stringify(opened)}`);

  // 2. Enter VR on the menu (the menu's own button: a real click, the user gesture for the menu session).
  const enter = page.locator('button.aerobeat-vr-button');
  await page.waitForFunction(() => /** @type {any} */ (window).__menu.xr.available, null, { timeout: 10000 }).catch(() => {});
  await enter.click();
  await page.waitForFunction(() => /** @type {any} */ (window).__menu.xr.active, null, { timeout: 10000 }).catch(() => {});
  await sleep(600);
  let m = await menuState('hero');
  must(`${j} 2 Enter VR on the menu: the menu presents (the game does not)`, m.active === true && (await playState()).presenting === false, JSON.stringify({ active: m.active, label: await enter.textContent() }));

  // 3. Playlist of the day: aim at the hero target, hold the trigger 700 ms, release -> its preview opens.
  await aim('hero'); await sleep(400);
  m = await menuState('hero');
  step(`${j} 3a controller ray hovers the playlist of the day (hero)`, m.hover === true, JSON.stringify(m));
  // Hold until the 520 ms arm completes in menu time (slow emulator frames under load), then release.
  await trigger(1); await sleep(700); await page.waitForFunction((n) => { const o = /** @type {any} */ (window).__menu.targets.find((x) => x.name === n); return !o || (o.arm ?? 1) >= 1; }, 'hero', { timeout: 6000 }).catch(() => {}); await sleep(300); await trigger(0);
  await page.waitForFunction(() => { const mm = /** @type {any} */ (window).__menu; return mm.screen.id === 'preview' && mm.screen.index === 0 && !mm.moving; }, null, { timeout: 10000 }).catch(() => {});
  m = await menuState('play');
  must(`${j} 3b playlist of the day preview opens`, m.screen.id === 'preview' && m.screen.index === 0, JSON.stringify(m.screen));

  // 4. Aim at Play, hold the trigger 700 ms, release: the menu hides its targets and the song plays in
  //    the same PlayCanvas app and the same XR session (no second requestSession, no session end).
  await aim('play'); await sleep(400);
  m = await menuState('play');
  must(`${j} 4a controller ray hovers Play`, m.hover === true, JSON.stringify(m));
  await shot('handoff-menu-vr');
  const before = await page.evaluate(() => { const r = /** @type {any} */ (window).__xrActivation; return { calls: r.calls.length, clicks: r.clicks.length, selects: r.selects, t: performance.now() }; });
  // Session bookkeeping for the whole journey: every navigator.xr.requestSession and XRSession "end".
  const sessions = () => page.evaluate(() => { const r = /** @type {any} */ (window).__xrActivation; return { requestSession: r.calls.length, ends: r.log.filter((x) => x.kind === 'session-end').length, results: r.calls.map((c) => c.result) }; });
  const menuHiddenNow = () => page.evaluate(() => { const mm = /** @type {any} */ (window).__menu; return { hidden: mm.hidden, screen: mm.screen.id, targetsShown: mm.targets.filter((o) => o.root.enabled).map((o) => o.name), exitVr: mm.exitVr.enabled }; });
  await trigger(1); await sleep(700); await page.waitForFunction((n) => { const o = /** @type {any} */ (window).__menu.targets.find((x) => x.name === n); return !o || (o.arm ?? 1) >= 1; }, 'play', { timeout: 6000 }).catch(() => {}); await sleep(300); await trigger(0);
  // Controllers down at the sides (not a T-pose) as soon as the trigger is released.
  await grips([-0.2, 1.0, -0.2], [0.2, 1.0, -0.2]);
  // Watch the in-world HUD from here: "Loading song" shows while the first map imports.
  let loading = null, s = await playState();
  const loadStart = Date.now();
  while (Date.now() - loadStart < 120000) {
    s = await playState();
    // The golden waits until gameplay's 600 ms fade-in from black is over (fadeInFromMs back to null).
    if (s.presenting && s.hud[0] === 'Loading song') {
      if (!loading) loading = { hud: s.hud, afterMs: Date.now() - loadStart, shot: false };
      // The golden waits until the menu's targets have sunk away (theme hide motion).
      if (!loading.shot && (await menuHiddenNow()).targetsShown.length === 0) { loading.shot = true; loading.shotAfterMs = Date.now() - loadStart; await shot('handoff-loading'); }
    } else if (loading && !loading.endedAfterMs) loading.endedAfterMs = Date.now() - loadStart;
    if (s.state === 'calibrating' && s.hud.join(' ').includes('T-pose')) break;
    if (!loading && Date.now() - loadStart > 20000 && !s.presenting) break;
    await sleep(100);
  }
  const act = await page.evaluate((b) => { const r = /** @type {any} */ (window).__xrActivation; return { calls: r.calls.slice(b.calls), clicksSincePlay: r.clicks.slice(b.clicks), selectsSincePlay: r.selects - b.selects, log: r.log.filter((x) => x.t >= b.t).map((x) => ({ ...x, t: Math.round(x.t - b.t) })), menuCall: r.calls[0] ?? null }; }, before);
  const handed = await page.evaluate(() => { const w = /** @type {any} */ (window), r = w.__game.graph.renderer; return { menuActive: w.__menu.xr.active, plays: w.__plays ?? [], gamePresenting: r.describe().xr.presenting, sameApp: r.app === w.__menu.app, hosted: Boolean(w.__game.hostedVr), worldParent: r.worldRoot?.parent?.name ?? null }; });
  must(`${j} 4b Play fired once in VR with the playlist of the day (first map ${handed.plays[0]?.firstMap})`, handed.plays.length === 1 && handed.plays[0].xr === true && handed.plays[0].index === 0, JSON.stringify(handed.plays));
  let xrs = await sessions();
  console.log(`  SESSIONS after Play: requestSession=${xrs.requestSession} end=${xrs.ends}; event order after the trigger: ${act.log.map((x) => `${x.t}ms ${x.kind}`).join(', ')}`);
  must(`${j} 4c one scene, one session: the menu's session keeps running and gameplay presents inside it (requestSession calls 1, session ends 0, no click)`, handed.menuActive === true && handed.gamePresenting === true && handed.sameApp && handed.hosted && handed.worldParent === 'athlete' && act.calls.length === 0 && xrs.requestSession === 1 && xrs.ends === 0 && act.clicksSincePlay.length === 0, JSON.stringify({ ...handed, plays: undefined, newRequestSessions: act.calls.length, ...xrs, clicksSincePlay: act.clicksSincePlay.length }));
  const hiddenMenu = await menuHiddenNow();
  must(`${j} 4d the menu's content is hidden while the song plays (targets, Exit VR control); its world stays`, hiddenMenu.hidden === true && hiddenMenu.screen === 'hidden' && hiddenMenu.targetsShown.length === 0 && hiddenMenu.exitVr === false, JSON.stringify(hiddenMenu));

  // 5. In-world "Loading song" while the playlist's first map imports, then the T-pose prompt.
  const firstMap = String(handed.plays[0]?.firstMap ?? '');
  must(`${j} 5a in-world HUD shows "Loading song" while the first map imports`, loading !== null && loading.hud.length >= 2, JSON.stringify(loading ?? { state: s.state, hud: s.hud, presenting: s.presenting }));
  if (loading && !loading.shot) console.log('  handoff-loading not captured: the import finished before the fade-in did');
  const lib = await game.evaluate(async (g, id) => {
    const collections = g.libraryView.collections ?? [];
    const sources = await Promise.all(collections.map(async (c) => { const src = await g.graph.authoring.getCollectionReimportSource(c.collectionId).catch(() => null); return { collectionId: c.collectionId, songName: c.songName, sourceId: src?.sourceId ?? null }; }));
    return { sources, selected: g.libraryView.selectedCollectionId, has: sources.some((x) => String(x.sourceId).toLowerCase() === id.toLowerCase()), variant: g.graph.content.getSnapshot().selectedVariant?.rulesetId ?? null };
  }, firstMap);
  must(`${j} 5b the playlist's first BeatSaver map (${firstMap}) is in the library and selected`, lib.has && lib.sources.find((x) => String(x.sourceId).toLowerCase() === firstMap.toLowerCase())?.collectionId === lib.selected, JSON.stringify(lib));
  s = await playState();
  must(`${j} 5c then camera-free Play waits in calibrating with the in-world T-pose prompt`, s.presenting && s.purpose === 'play' && s.state === 'calibrating' && s.hud.join(' ').includes('T-pose'), JSON.stringify(s));
  await sleep(500);
  await shot('handoff-tpose');

  // 6. Controller T-pose -> countdown -> playing (as the play journey).
  await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
  const tposeStart = Date.now();
  let countdown = null;
  while (Date.now() - tposeStart < 6000) {
    s = await playState();
    if (s.state === 'countdown' && !countdown) countdown = { hud: s.hud, afterMs: Date.now() - tposeStart };
    if (s.state === 'playing') break;
    if (countdown && Date.now() - tposeStart >= 1300) break;
    await sleep(100);
  }
  must(`${j} 6a T-pose held: in-world countdown numeral`, countdown !== null && /^\d+$/u.test(countdown.hud[0] ?? ''), JSON.stringify(countdown ?? { state: s.state, hud: s.hud }));
  await installSwingDriver(game);
  await game.evaluate(() => /** @type {any} */ (window).__swing.hold());
  await page.waitForFunction(() => (/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state === 'playing', null, { timeout: 10000 }).catch(() => {});
  s = await playState();
  must(`${j} 6b then playing with the in-world Score HUD`, s.state === 'playing' && /^Score/u.test(s.hud[0] ?? ''), JSON.stringify({ state: s.state, hud: s.hud, variant: lib.variant }));
  // 6c. Geometry in the shared scene (host world metres; the menu's sea is the plane y = 0, the athlete
  //     faces -Z): notes come from the front, above the water; the lane sits between them and the water.
  await page.waitForFunction(() => (/** @type {any} */ (window)).__game.graph.renderer.lastModel?.objects.some((o) => o.kind === 'icon'), null, { timeout: 15000 }).catch(() => {});
  const geo = await page.evaluate(() => {
    const w = /** @type {any} */ (window), r = w.__game.graph.renderer, mm = w.__menu, pc = r.playcanvas, root = r.worldRoot.getWorldTransform();
    const at = (p) => { const v = root.transformPoint(new pc.Vec3(p.x, p.y, p.z), new pc.Vec3()); return { x: +v.x.toFixed(2), y: +v.y.toFixed(2), z: +v.z.toFixed(2) }; };
    const objects = r.lastModel.objects, head = mm.context.camera.getPosition(), track = objects.find((o) => o.kind === 'track');
    const icons = objects.filter((o) => o.kind === 'icon').map((o) => at(o.position));
    const camLayers = mm.context.camera.camera.layers, light = r.shadowLightEntity?.light;
    return { head: { x: +head.x.toFixed(2), y: +head.y.toFixed(2), z: +head.z.toFixed(2) }, track: track ? at(track.position) : null, trackEntity: Boolean(r.worldRoot.findByName('track-0')?.enabled), icons: icons.slice(0, 8), iconCount: icons.length,
      shadows: { cast: light?.castShadows ?? null, floor: Boolean(r.shadowFloorEntity?.enabled), receiverOnCamera: camLayers.includes(r.shadowReceiverLayer?.id), targetsOnCamera: camLayers.includes(r.gameplayTargetLayer?.id) },
      world: { water: Boolean(mm.app.root.findByName('near-water')?.enabled), sky: Boolean(mm.app.root.findByName('sky')?.enabled) } };
  });
  const ahead = geo.icons.filter((p) => p.z < geo.head.z - 0.3); // notes already past the athlete (slow emulator frames) are not "approaching"
  const front = ahead.length > 0 && Math.min(...ahead.map((p) => p.z)) < geo.head.z - 3;
  const above = geo.track && ahead.every((p) => p.y > geo.track.y + 0.1) && geo.track.y > 0 && geo.track.y < geo.head.y - 0.5 && Math.abs(geo.track.x - geo.head.x) < 1;
  must(`${j} 6c notes approach from the front over the water, the lane below them above the sea, shadows on, menu world kept`, front && above && geo.trackEntity && geo.shadows.cast === true && geo.shadows.floor && geo.shadows.receiverOnCamera && geo.shadows.targetsOnCamera && geo.world.water && geo.world.sky, JSON.stringify(geo));
  // 6d. m5ix.22: the page applies the frutiger-aqua kit: its colours, and the track ramps onto the aqua floor's north
  //     edge (radius 1.0 m, top 0.012 m) in the menu world: ramp bottom through worldRoot -> the host (athlete) rig.
  const tj = await trackJoinState(game);
  console.log(`  track join (hosted): ${JSON.stringify({ join: tj.join, ramp: tj.ramp, bottom: tj.bottom, bottomWorldY: tj.bottomWorldY, joinWidthM: tj.joinWidthM, entity: tj.rampEntity })}`);
  must(`${j} 6d aqua theme + track joins the aqua floor: kit ${tj.themeKitId}, ramp bottom ${tj.bottom?.aheadM} m ahead of the athlete (1.0 ± 0.03), height ${tj.bottom?.heightM} m (0.012 ± 0.03), width ${tj.joinWidthM} m; no song colour`,
    tj.themeKitId === 'frutiger-aqua' && sameTheme(tj.gameplayTheme, { left: '#20C4D8', right: '#F2C14E', playfield: '#DFF7FA' }) && tj.songColoured.length === 0 && Boolean(tj.join && tj.ramp && tj.bottom) && Math.abs(tj.join.topHeightM - 0.012) < 1e-6 && Math.abs(tj.bottom.aheadM - 1.0) <= 0.03 && Math.abs(tj.bottom.rightM) <= 0.03 && Math.abs(tj.bottom.heightM - 0.012) <= 0.03 && Math.abs(tj.bottomWorldY - 0.012) <= 0.03 && Math.abs(tj.joinWidthM - 1.2) <= 0.01 && tj.join.nearZ < tj.join.edgeZ && tj.rampEntity.enabled,
    JSON.stringify({ themeKitId: tj.themeKitId, gameplayTheme: tj.gameplayTheme, floor: tj.floor, join: tj.join, bottom: tj.bottom, bottomWorldY: tj.bottomWorldY, joinWidthM: tj.joinWidthM, rampEntity: tj.rampEntity, songColoured: tj.songColoured }));
  const restoreHead = await lookDown(page, 58);
  await sleep(700);
  await shot('handoff-track-floor');
  await restoreHead();
  await sleep(300);

  // 7. An aimed swing (or punch) at a real upcoming note scores in the XR partition.
  const { hit, attempts, after } = await hitRealNote(J);
  must(`${j} 7a a controller swing scores a real hit on the playlist's first map`, hit !== null, hit ? `${hit.eventId} ${hit.result} after ${attempts} attempt(s)` : `no hit in ${attempts} attempts; judgements ${JSON.stringify(after.judged.slice(-12))}`);
  step(`${j} 7b score > 0 in the XR partition (…|input:xr)`, after.partitions.some((p) => p.partitionId.endsWith('|input:xr') && p.score > 0), JSON.stringify(after.partitions.map(partitionLabel)));
  await game.evaluate(() => /** @type {any} */ (window).__swing.hold());
  // Capture paused (B): a playing frame depends on where the song's notes happen to be.
  await page.evaluate(() => /** @type {any} */ (window).__xrDevice.controllers.right.updateButtonValue('b-button', 1)); await sleep(250);
  await page.evaluate(() => /** @type {any} */ (window).__xrDevice.controllers.right.updateButtonValue('b-button', 0)); await sleep(600);
  await shot('handoff-playing');

  // 7d. "B / Y: menu" on the hosted pause panel ends gameplay WITHOUT ending the session (endHostedPlay):
  //     the menu comes back inside VR. Only when the page's game build has endHostedPlay.
  const canEnd = await game.evaluate((g) => typeof g.endHostedPlay === 'function');
  if (canEnd) {
    const hud = await game.evaluate((g) => g.graph.renderer.describe().xr.hud.lines);
    must(`${j} 7d hosted pause panel offers "B / Y: menu"`, hud.includes('B / Y: menu'), JSON.stringify(hud));
    await page.evaluate(() => { const w = /** @type {any} */ (window); w.__hostedEnd = null; w.__game.addEventListener('aerobeat-hosted-play-end', (e) => { w.__hostedEnd = e.detail; }, { once: true }); });
    await page.evaluate(() => /** @type {any} */ (window).__xrDevice.controllers.right.updateButtonValue('b-button', 1)); await sleep(250);
    await page.evaluate(() => /** @type {any} */ (window).__xrDevice.controllers.right.updateButtonValue('b-button', 0));
    await page.waitForFunction(() => Boolean((/** @type {any} */ (window)).__hostedEnd), null, { timeout: 8000 }).catch(() => {});
    await sleep(800);
    const back = await page.evaluate(() => { const w = /** @type {any} */ (window); return { end: w.__hostedEnd, menuActive: w.__menu.xr.active, hosted: Boolean(w.__game.hostedVr), gamePresenting: w.__game.graph.renderer.describe().xr.presenting, worldInHost: Boolean(w.__menu.rig.findByName?.('aero-gameplay-world')), worldShown: Boolean(w.__menu.rig.findByName?.('aero-gameplay-world')?.enabled), parked: Boolean(w.__game.graph.renderer.describe().hosted?.parked), apps: w.__game.graph.renderer.describe().applicationsCreated, sessionState: w.__game.graph.gameplay.getSnapshot().session.state }; });
    xrs = await sessions();
    must(`${j} 7e "menu" ends gameplay inside VR: session still running (ends 0), gameplay world parked (hidden, kept for the next song; no own-canvas app: m5ix.19), hosted-play-end {reason: menu}`, back.end?.reason === 'menu' && back.menuActive && !back.hosted && !back.gamePresenting && back.parked && !back.worldShown && back.apps === 1 && xrs.ends === 0 && xrs.requestSession === 1, JSON.stringify({ ...back, xrs }));
    await page.evaluate(() => /** @type {any} */ (window).__menu.setHidden?.(false)); await sleep(600);
    await page.evaluate(() => /** @type {any} */ (window).__menu.xr.end()); await sleep(1200);
    xrs = await sessions();
    must(`${j} 7f the user then leaves VR from the menu: exactly one session end`, xrs.ends === 1 && xrs.requestSession === 1, JSON.stringify(xrs));
    return;
  }
  // 8. Exit VR (the game's button element; see the Test journey for why): the one session ends, Play
  //    pauses, the game returns to its own canvas and the menu comes back (home screen, flat view).
  xrs = await sessions();
  must(`${j} 7c still one session through the whole song (requestSession calls 1, session ends 0)`, xrs.requestSession === 1 && xrs.ends === 0 && handed.menuActive === true && (await page.evaluate(() => (/** @type {any} */ (window)).__menu.xr.active)), JSON.stringify(xrs));
  await game.evaluate(() => /** @type {any} */ (window).__swing.rest());
  await game.locator('[data-role="vr-button"]').dispatchEvent('click');
  await page.waitForFunction(() => !(/** @type {any} */ (document.querySelector('aero-game'))).graph.renderer.describe().xr.presenting, null, { timeout: 10000 }).catch(() => {});
  await page.waitForFunction(() => !(/** @type {any} */ (document.querySelector('aero-game'))).hostedVr && (/** @type {any} */ (window)).__menu.screen.id === 'home', null, { timeout: 8000 }).catch(() => {});
  await sleep(1200);
  s = await playState();
  const flat = await page.evaluate(() => { const mm = /** @type {any} */ (window).__menu, cam = mm.context.camera, p = cam.getPosition(), P = mm.context.cameraPosition, f = cam.forward; return { active: mm.xr.active, ctxXr: mm.context.xr ?? null, screen: mm.screen.id, canvas: document.getElementById('c').style.visibility || 'visible', dist: Math.hypot(p.x - P.x, p.y - P.y, p.z - P.z), f: [f.x, f.y, f.z].map((v) => +v.toFixed(3)), enter: document.querySelector('button.aerobeat-vr-button')?.textContent ?? null }; });
  must(`${j} 8a Exit VR: gameplay presentation ends and Play is paused`, !s.presenting && s.state === 'paused_manual', JSON.stringify({ presenting: s.presenting, state: s.state }));
  must(`${j} 8b the menu is back in its flat design view, home screen`, !flat.active && !flat.ctxXr && flat.canvas === 'visible' && flat.dist < 1e-6 && Math.abs(flat.f[0]) < 1e-3 && flat.enter === 'Enter VR' && flat.screen === 'home', JSON.stringify(flat));
  xrs = await sessions();
  const own = await game.evaluate((g) => { const r = g.graph.renderer; return { hosted: Boolean(g.hostedVr), ownCanvas: r.canvas === g.canvasElement(), separateApp: r.app !== (/** @type {any} */ (window)).__menu.app, state: r.describe().state, worldIsRoot: r.worldRoot === r.app?.root }; });
  must(`${j} 8c exactly one session ended (the user's exit), still one requestSession; the game is back on its own canvas`, xrs.requestSession === 1 && xrs.ends === 1 && !own.hosted && own.ownCanvas && own.separateApp && own.worldIsRoot && own.state !== 'error', JSON.stringify({ ...xrs, ...own }));
  await shot('diagnostic-handoff-flat-after-exit');
}

let comparisonJourney = null;
try {
  for (const [index, journey] of journeys.entries()) {
    console.log(`--- journey: ${JOURNEYS[journey]} ---`);
    const comparison = journey.startsWith(COMPARISON_PREFIX);
    const J = comparison ? (comparisonJourney ??= await openJourney('boxing-comparison')) : await openJourney(journey);
    if (comparison) J.j = journey;
    try { if (comparison) await journeyBoxingComparison(J); else if (journey === 'pinned-boxing') await journeyPinnedBoxing(J); else if (journey === 'dev-overlay') await journeyDevOverlay(J); else if (journey === 'adaptive-webcam') await journeyAdaptiveWebcam(J); else if (journey === 'forced') await journeyForced(J); else if (journey === 'adaptive') await journeyAdaptive(J, false); else if (journey === 'struggle') await journeyAdaptive(J, true); else if (journey === 'capture') await journeyCapture(J, index === 0); else if (journey === 'test') await journeyTest(J); else if (journey === 'play') await journeyPlay(J, index === 0); else if (journey === 'handoff') await journeyHandoff(J); else if (journey === 'boxing') await journeyBoxing(J, index === 0); else await journeyHands(J, index === 0); }
    catch (error) { if (!(error instanceof StepFailure)) step(`${journey} unexpected error`, false, error instanceof Error ? error.stack?.split('\n').slice(0, 3).join(' | ') : String(error)); }
    finally {
      await J.page.evaluate(async () => {
        clearInterval(/** @type {any} */ (window).__swingTimer);
        const p = window.__comparisonRun;
        if (p) {
          if (window.__swing) window.__swing.plan = null;
          p.renderer.pulseXrHaptics = p.pulse;
          // Preserve the failed assertion, but unhide the next choice's DOM controls.
          if (p.game.xrPresentation) await p.game.exitVr();
        }
      }).catch(() => {});
      if (!comparison) await J.context.close();
    }
  }
  if (['shadow', 'current', 'proposed'].every((choice) => journeys.includes(`${COMPARISON_PREFIX}${choice}`))) {
    const observed = [...(comparisonJourney?.comparisonTierRows ?? [])].sort();
    must('boxing-comparison all three actual tiers covered across the trio', [0, 1, 2].every((row) => observed.includes(row)), JSON.stringify({ observed, required: [0, 1, 2] }));
  }
} finally {
  await comparisonJourney?.context.close();
  // Goldens: compare every capture with the accepted golden if present, else the candidate; write a
  // candidate where none exists (or when --update-candidates names the state).
  console.log('--- goldens ---');
  const manifestPath = path.join(goldensDir, 'manifest.json');
  const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { description: '', threshold: DIFF_THRESHOLD, maxDiffRatio: MAX_DIFF_RATIO, states: [] };
  manifest.description = 'VR review page journey goldens (Visual Test in VR, camera-free Play in VR, Visual Test in VR with tracked hands, camera-free Boxing Play in VR with real punches; handoff-* states: design/vr-menu-handoff, pick a playlist in the VR menu and play it without leaving VR). Written by scripts/e2e-vr-visual-test.mjs. A pixel differs when any channel differs by more than 25; a state fails when more than 5% of compared pixels differ. strict = full resolution with masks; loose = both images box-averaged to 1/8 resolution first (moving notes blur out). Candidates become accepted only when Derrick approves them (copy to accepted/ and set status). history lists intentional candidate changes.';
  const metrics = [];
  let manifestChanged = false;
  for (const { state, buf } of captures) {
    const spec = STATES[state];
    if (!spec) { console.log(`  diagnostic screenshot .tmp/vr-e2e/${runLabel}/${state}.png (not a golden state)`); continue; }
    const accepted = path.join(goldensDir, 'accepted', `${state}.png`), candidate = path.join(goldensDir, 'candidates', `${state}.png`);
    const rewrite = updateCandidates(state);
    const golden = existsSync(accepted) ? accepted : existsSync(candidate) && !rewrite ? candidate : null;
    if (!golden) {
      if (cspMode === 'fixed') {
        const previous = manifest.states.find((x) => x.state === state);
        const history = [...(previous?.history ?? [])];
        if (previous) history.push({ date: new Date().toISOString().slice(0, 10), replacedBuild: previous.build, change: updateReason ?? 'candidate rewritten with --update-candidates' });
        writeFileSync(candidate, buf);
        const entry = { state, viewport: `${viewport.width}x${viewport.height}`, build: spec.build ?? BUILD, releaseProof, date: new Date().toISOString().slice(0, 10), status: existsSync(accepted) ? 'accepted' : 'candidate', compare: spec.compare, masks: spec.masks, what: spec.what, ...(spec.optional ? { optional: true } : {}), source: runLabel, ...(history.length ? { history } : {}) };
        manifest.states = manifest.states.filter((x) => x.state !== state).concat(entry); manifestChanged = true;
        step(`golden ${state}`, true, `${previous ? 'candidate rewritten' : 'new candidate written'} (${spec.compare}); nothing to compare yet`);
        metrics.push({ state, golden: null, ratio: null, note: 'candidate written' });
      } else step(`golden ${state}`, true, 'no golden yet; not writing candidates from a --csp=current run');
      continue;
    }
    const m = await compareImages(browser, buf, readFileSync(golden), spec);
    if (m.diffPng) writeFileSync(path.join(outDir, `${state}-diff.png`), Buffer.from(m.diffPng, 'base64'));
    metrics.push({ state, golden: path.relative(repo, golden), compare: spec.compare, ratio: +m.ratio.toFixed(4), differing: m.differing, compared: m.compared, note: m.note });
    step(`golden ${state}`, m.ratio <= MAX_DIFF_RATIO, `${(m.ratio * 100).toFixed(2)}% differ (${m.differing}/${m.compared}, ${m.note}) vs ${path.relative(repo, golden)}; diff .tmp/vr-e2e/${runLabel}/${state}-diff.png`);
  }
  if (manifestChanged) { manifest.states.sort((a, b) => Object.keys(STATES).indexOf(a.state) - Object.keys(STATES).indexOf(b.state)); writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n'); }
  writeFileSync(path.join(outDir, 'metrics.json'), JSON.stringify({ url, journeys, cspMode: server ? cspMode : 'target', date: new Date().toISOString(), metrics, pageErrors, cspViolations: cspViolations.slice(0, 10) }, null, 2));
  if (cspViolations.length) console.log(`  CSP violations (${cspViolations.length}): ${cspViolations[0]}`);
  if (pageErrors.length) console.log(`  page errors (${pageErrors.length}): ${pageErrors.slice(0, 3).join(' | ')}`);
  await browser.close();
  server?.close();
}
const failedSteps = results.filter((r) => !r.pass);
console.log(`ORACLE vr-visual-test-e2e ${failedSteps.length === 0 && results.length > 0 ? 'PASS' : 'FAIL'} (${results.length - failedSteps.length}/${results.length} steps; journeys ${journeys.join('+')}; target ${runLabel}; test @${head}${dirty ? '+working-tree' : ''}${failedSteps.length ? `; failed: ${failedSteps.map((r) => r.name).join(', ')}` : ''})`);
process.exit(failedSteps.length === 0 && results.length > 0 ? 0 : 1);
