// End-to-end click-through of the menu layouts mockup with real mouse clicks on the canvas.
//   flock ~/.dsh/projects/aerobeat/.browser.lock node design/menu-layouts/tools/e2e.mjs [url] [--xr-preshell-only | --home-v2-only | --preview37-only | --preview35-only | --preview35-readiness-only | --preview35-content-only | --preview35-home-only | --exit-camera-only | --text-audit34-only | --next-release-only | --between-only | --discovery-only | --test-mode-only | --guest-reaction-only]
// Default retains all baseline + discovery gates. Next-only uses ?review=next and the
// existing real mouse helper; page-local fixtures are setup, never service/input proof.
// Website form PNGs go to shots/ (or SHOTS_OUT), using only simulated native submissions.
// Default url: a local server over design/. Pass https://www.aerobeat-workouts.com/review/menu-layouts/
// to run on the published page. Each step clicks a named part where it is drawn (its projected
// screen rectangle from the runtime's hit test) and checks the screen that follows. Exit 1 on failure.
import { serve, pw, GPU_ARGS, iwerPath } from '../../components/serve.mjs';
import { checkAccountChipBounds } from './account-chip-bounds.mjs';
import { checkWebcamBounds } from './webcam-bounds.mjs';
import { installLegibilityHooks, lint, lintClean, lintSummary, frame, frameClean, showFixture, LINT_SCREENS, SWEEP_SCREENS, SWEEP_VIEWPORTS } from './legibility.mjs';
import { crawl as styleCrawl, auditClean, auditSummary, meshWalk, meshClean, meshSummary, WALK } from './style-audit.mjs';
import { installOverlapHooks, overlap, overlapClean, overlapSummary } from './overlap.mjs';
import { layoutFacts, panelViolations, resizeReflow, scrollLists, chevronsBeneath } from './layout-rules.mjs';
import { checkListArrows } from './list-arrows.mjs';
import { CALIBRATION_CASES, installRingTextHook, runCalibrationCase } from './calibration-text.mjs';
import { runSignChecks, START_RUN } from './sign-checks.mjs';
import { checkExitCamera } from './exit-camera-checks.mjs';
import { runTrackingChecks, FAKE_CAMERA } from './tracking-checks.mjs';
import { webcamHoldProbe, webcamHoldOk, bumpNote, repeatHoldProbe, repeatHoldOk, xrPressProbe, xrPressOk, xrNote, aimController } from './input-timing.mjs';
import { readFileSync } from 'node:fs';

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const desktopScrollOnly = process.argv.includes('--desktop-scroll-only');
const xrLayoutOnly = process.argv.includes('--xr-layout-only');
const xrPreshellOnly = process.argv.includes('--xr-preshell-only') || xrLayoutOnly;
const textAudit34Only = process.argv.includes('--text-audit34-only');
const exitCameraOnly = process.argv.includes('--exit-camera-only');
const preview35HomeOnly = process.argv.includes('--preview35-home-only');
const preview35ContentOnly = process.argv.includes('--preview35-content-only');
const preview35ReadinessOnly = process.argv.includes('--preview35-readiness-only');
const preview37Only = process.argv.includes('--preview37-only');
const preview37XrInfoOnly = process.argv.includes('--preview37-xr-info-only');
const preview37ChecksOnly = process.argv.includes('--preview37-checks-only');
const preview37MotionOnly = process.argv.includes('--preview37-motion-only');
if ((preview37XrInfoOnly || preview37ChecksOnly || preview37MotionOnly) && !preview37Only) throw new Error('Preview37 subflags require --preview37-only');
if ([preview37XrInfoOnly, preview37ChecksOnly, preview37MotionOnly].filter(Boolean).length > 1) throw new Error('Choose one Preview37 replay subflag');
const preview35Only = process.argv.includes('--preview35-only');
const homeV2Only = desktopScrollOnly || process.argv.includes('--home-v2-only') || xrPreshellOnly || preview37Only || preview35Only || preview35ReadinessOnly || preview35ContentOnly || preview35HomeOnly || exitCameraOnly || textAudit34Only;
const nextReleaseOnly = process.argv.includes('--next-release-only');
const betweenOnly = process.argv.includes('--between-only');
const retiredOnly = process.argv.includes('--retired-routes-only');
if (['--desktop-scroll-only', '--xr-layout-only', '--xr-preshell-only', '--home-v2-only', '--preview37-only', '--preview35-only', '--preview35-readiness-only', '--preview35-content-only', '--preview35-home-only', '--exit-camera-only', '--text-audit34-only', '--next-release-only', '--between-only', '--retired-routes-only', '--discovery-only', '--test-mode-only', '--guest-reaction-only'].filter(f => process.argv.includes(f)).length > 1)
  throw new Error('Choose one focused suite flag');
if (textAudit34Only) {
  console.log('SCOPE --text-audit34-only: actual native Create Playlists/New/Upload/DMCA and Recordings Library/Playback via existing mouse/nav/checkpoint helpers at1600x1000 and390x844; unchanged text overflow/cut/circular, legibility and root-retention guards, actual captures.');
  console.log('OMITTED: healthy Home/Preview/Content, nav-option, gameplay, IWER/full crawls, unrelated Create/Recordings actions and producer suites; omitted gates are NOT passes or waivers. Existing default suites unchanged.');
}
if (exitCameraOnly) {
  console.log('SCOPE --exit-camera-only: existing native gameplay Start/Pause/Exit and authored Between-error Exit flows; FOV/camera/rig/world/Cancel/Results assertions and actual captures at1600x1000 and390x844.');
  console.log('OMITTED: unrelated gameplay/HUD/sign/calibration, Home/Preview content, other profiles, IWER and full crawls; omissions are NOT passes or waivers.');
}
if (preview35HomeOnly) {
  console.log('SCOPE --preview35-home-only: ONLY current native Home title/completion paint during actual wheel + row-chevron movement/busy, partial/public-busy target guards and unchanged settled partial-mask gates; existing cleanup/count/exit.');
  console.log('OMITTED: already-proven input/anchor/drag/profiles, Preview/content/Charts/History/share/Search, IWER and full crawls. Existing anchors remain separate evidence; omissions are NOT new passes or waivers.');
}
if (preview35ContentOnly) {
  console.log('SCOPE --preview35-content-only: ONLY existing checkPreviewContent35 (native header Bookmark/art and Personal Scoreboard completion, content/editor/description/report/share/art/provider render, native Search square tile captions and completion rings and phone Close/identity flow), then existing cleanup/count/exit.');
  console.log('OMITTED: all other Home/Preview/Charts/Shuffle/readiness/Free/History/startup/profile/IWER journeys, Create/Recordings/privacy/calibration/library/gallery crawls. Omitted phases are NOT passes or waivers; all Content35 gates retained.');
}
if (preview35ReadinessOnly) {
  console.log('SCOPE --preview35-readiness-only: existing preview fixture + real route playlist ID; ONLY checkPreviewShuffleReady (Shuffle/settings/Skip readiness and its existing gameplay/reopen dependencies), then existing cleanup/aggregation/exit.');
  console.log('OMITTED: all other Home/Preview/Charts/content/History/share/startup/profile/IWER journeys, Create/Recordings/privacy/calibration/library/gallery crawls. Omitted phases are NOT passes or waivers; readiness gates unchanged.');
}
if (preview35Only) {
  console.log('SCOPE --preview35-only: existing Preview/Charts/Shuffle/Free/History/content/root-retention + non-daily shared-URL real-startup journeys; affected Home/Preview render checks at current profiles; native IWER XR Share/Report phase and owner-removal regression.');
  console.log('OMITTED: unaffected Create/Recordings full journeys, privacy/onboarding/calibration/gameplay, full library and 139-state crawls. Free-content selection retains affected Home/Preview checks and native Search dependency, omitting its unrelated Library/Create entitlement checks too. Omitted gates are NOT passes or waivers; 24 old34 warnings and old VR failures remain separate/raw.');
}
const discoveryOnly = process.argv.includes('--discovery-only');
const testModeOnly = process.argv.includes('--test-mode-only');
const guestReactionOnly = process.argv.includes('--guest-reaction-only');
const arg = process.argv.slice(2).find((a) => !a.startsWith('--'));
const shotsOut = process.env.SHOTS_OUT || join(dirname(fileURLToPath(import.meta.url)), '../shots');
let server = null, url = arg;
if (!url) { const s = await serve(); server = s.server; url = s.url.replace('/components/', '/menu-layouts/'); }
// Local next-release review uses the existing runtime route mapping; public home-round5
// also accepts this explicit query rather than relying on a folder-name inference.
if (homeV2Only && !xrPreshellOnly && !desktopScrollOnly) {
  const home = new URL(url); home.searchParams.set('review', 'home-v2'); home.searchParams.set('screen', 'home-v2'); url = home.href;
}
// Preshell regression preserves the supplied URL. Default deployment and explicit review URLs
// must both reach canonical Home-v2, never a manufactured review query or route fixture.
if (nextReleaseOnly) {
  const next = new URL(url); next.searchParams.set('review', 'next');
  // Review defaults straight to next-home. Explicit startup fixture keeps the
  // first-run journey genuine from Welcome, then calibration and onboarding reach Home.
  next.searchParams.set('screen', 'setup'); url = next.href;
}
// A launchServer endpoint keeps Chromium on the assigned Spark. Closing a connected
// Browser disconnects this client, not the shared launchServer process.
const browser = process.env.BROWSER_WS
  ? await pw.chromium.connect(process.env.BROWSER_WS)
  // Chromium's fake camera (a moving test pattern) lets the framing step bind a real MediaStream.
  : await pw.chromium.launch({ args: [...GPU_ARGS, '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
// Opt-in actual browser video for the approved desktop/faux-VR input review.
// The existing wrapper collects OUT; no stitched screenshots or simulated motion.
const recordedVideoDir = process.env.RECORD_VIDEO === '1' ? join(process.env.OUT ?? process.env.SHOTS_OUT ?? '/tmp', 'video') : null;
const context = await browser.newContext({ viewport: { width: 1600, height: 1000 },
  ...(recordedVideoDir ? { recordVideo: { dir: recordedVideoDir, size: { width: 1600, height: 1000 } } } : {}) });
const recordedVideos = [];
if (recordedVideoDir) context.on('page', p => {
  const video = p.video();
  if (video) recordedVideos.push(video);
});
const errors = [];
let pass = 0, fail = 0;
try {
const page = await context.newPage();
// Observe the same public response as Home, without a second request or a date assumption.
let dailyResponse;
page.on('response', response => {
  if (response.url() === 'https://api.aerobeat-workouts.com/v1/playlists/daily' && response.ok())
    dailyResponse = response.json().catch(() => null);
});
page.on('pageerror', (e) => errors.push(e.message));
if (homeV2Only) { await installLegibilityHooks(page); await installOverlapHooks(page); }
page.on('console', (m) => { if (m.type() === 'error') errors.push(`${m.text()} @ ${m.location().url || '(unknown resource URL)'}`); });
// Observe text and fill colours sent to the real canvas renderer, without injecting state.
if (!xrPreshellOnly) await page.addInitScript({ content: FAKE_CAMERA });
const observePaint = () => {
  window.__mlDrawnText = new WeakMap();
  window.__mlDrawnFills = new WeakMap();
  window.__mlDrawnInk = new WeakMap();
  window.__mlDrawnStrokes = new WeakMap();
  window.__mlDrawnArcs = new WeakMap();
  window.__mlDrawnImages = new WeakMap();
  const drawImage = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
    const rows = window.__mlDrawnImages.get(this.canvas) ?? [];
    rows.push({ image, args }); window.__mlDrawnImages.set(this.canvas, rows);
    return drawImage.call(this, image, ...args);
  };
  for (const [method, registry] of [['stroke', '__mlDrawnStrokes'], ['arc', '__mlDrawnArcs']]) {
    const original = CanvasRenderingContext2D.prototype[method];
    CanvasRenderingContext2D.prototype[method] = function (...args) {
      const rows = window[registry].get(this.canvas) ?? [];
      rows.push(method === 'stroke' ? String(this.strokeStyle).replace(/\s/g, '').toLowerCase() : args);
      window[registry].set(this.canvas, rows);
      return original.apply(this, args);
    };
  }
  window.__mlInputClicks = [];
  window.__mlOpenedIssues = [];
  window.__mlMediaRequests = [];
  if (navigator.mediaDevices?.getUserMedia) {
    const getUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = constraints => { window.__mlMediaRequests.push(constraints); return getUserMedia(constraints); };
  }
  const open = window.open;
  window.open = function (url, target, features) {
    window.__mlOpenedIssues.push({ url: String(url), target, features });
    return open.call(this, url, target, features);
  };
  // Observe navigation at the end of the real click dispatch, not after an RPC wait,
  // so immediate-click checks measure the click itself (hold-to-activate is webcam-only).
  window.addEventListener('click', (e) => {
    const at = performance.now();
    setTimeout(() => window.__mlInputClicks.push({
      trusted: e.isTrusted, button: e.button, pointerType: e.pointerType,
      screen: window.__screen, logLength: window.__screenLog?.length, elapsed: performance.now() - at,
    }), 0);
  }, true);
  const fill = CanvasRenderingContext2D.prototype.fill;
  CanvasRenderingContext2D.prototype.fill = function (...args) {
    const colours = window.__mlDrawnFills.get(this.canvas) ?? [];
    colours.push(String(this.fillStyle).replace(/\s/g, '').toLowerCase()); window.__mlDrawnFills.set(this.canvas, colours);
    return fill.apply(this, args);
  };
  const fillText = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
    const texts = window.__mlDrawnText.get(this.canvas) ?? [];
    texts.push(String(text)); window.__mlDrawnText.set(this.canvas, texts);
    const ink = window.__mlDrawnInk.get(this.canvas) ?? [];
    const m = this.measureText(String(text)), transform = this.getTransform();
    const p = (x, y) => ({ x: transform.a * x + transform.c * y + transform.e, y: transform.b * x + transform.d * y + transform.f });
    const a = p(args[0] - m.actualBoundingBoxLeft, args[1] - m.actualBoundingBoxAscent);
    const b = p(args[0] + m.actualBoundingBoxRight, args[1] + m.actualBoundingBoxDescent);
    ink.push({ text: String(text), x: args[0], y: args[1], align: this.textAlign, font: this.font,
      baseline: p(args[0], args[1]).y, left: a.x, top: a.y, right: b.x, bottom: b.y, color: this.fillStyle });
    window.__mlDrawnInk.set(this.canvas, ink);
    return fillText.call(this, text, ...args);
  };
};
await page.addInitScript(observePaint);
// Read-only painter observation; never supplies callbacks, clocks or animation state.
if (preview37Only) await page.addInitScript(() => {
  window.__preview37Paths = new WeakMap();
  const NativePath2D = window.Path2D, shapes = new WeakMap();
  window.Path2D = class extends NativePath2D {
    constructor(...args) { super(...args); const source = args[0]; shapes.set(this, typeof source === 'string' ? source : shapes.get(source) ?? null); }
  };
  const clear = CanvasRenderingContext2D.prototype.clearRect;
  CanvasRenderingContext2D.prototype.clearRect = function (...args) {
    window.__preview37Paths.set(this.canvas, []); return clear.apply(this, args);
  };
  const fill = CanvasRenderingContext2D.prototype.fill;
  CanvasRenderingContext2D.prototype.fill = function (...args) {
    if (args[0] instanceof Path2D) {
      const rows = window.__preview37Paths.get(this.canvas) ?? [], t = this.getTransform();
      rows.push([this.fillStyle, t.a, t.b, t.c, t.d, t.e, t.f, shapes.get(args[0]) ?? null]); window.__preview37Paths.set(this.canvas, rows);
    }
    return fill.apply(this, args);
  };
});
if (xrPreshellOnly) {
  console.log('SCOPE --xr-preshell-only: true initial preshell → native Enter VR → actual IWER session → zero/one/both real grips → lock celebration → controller-trigger Next → Home in the same XR session.');
  console.log('OMITTED: all other Home/Preview/Info/content/gallery/legacy calibration journeys. Omitted gates are NOT passes or waivers; no fixture navigation/model/callback/clock/hover forcing.');
  await page.addInitScript({ content: readFileSync(iwerPath, 'utf8') + `;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
}
await page.goto(url + (url.includes('?') ? '&' : '?') + 'e2e=1', { waitUntil: 'load' });
await page.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
// The shared runtime keeps every host target non-live while its own startup show runs (runtime busy(),
// not observable through kit settled()); a first click inside that window is dropped. Let it finish.
await page.waitForTimeout(2500);

const ok = (c, msg) => { if (c) { pass++; console.log('  ok  ', msg); } else { fail++; console.log('  FAIL', msg); } };
const screen = () => page.evaluate(() => window.__screen);
// Settled also means no list/row scroll tween is running: its moving targets are disabled until they land.
const settle = async (target = page) => { await target.waitForTimeout(250); await target.waitForFunction(() => window.__ml.settled() && !window.__ml.scrollBusy?.(), null, { timeout: 20000 }).catch(() => {}); await target.waitForTimeout(150); };
/** Use the approved reusable Demo instead of the superseded visible state buttons.
 * The registry is read only to locate names; every action uses real input. While Demo →
 * Selection simulates webcam wrists with the mouse, clicks are suppressed and Demo rows need the hold. */
async function openDemo() {
  if (await page.locator('#aerobeat-latest-banner').count()) await page.locator('[data-demo-options="build"]').click();
  else await page.evaluate(() => window.__ml.demo.open()); // standalone runs have no Latest loader
  await settle();
}
async function demoAction(name) {
  await openDemo();
  const hold = await page.evaluate(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'demo-interaction' && i.label.includes('Webcam hold')));
  const pages = await page.evaluate(() => Number([...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'demo-title')?.label.match(/of (\d+)$/)?.[1]));
  if (!Number.isInteger(pages) || pages < 1) throw new Error('Demo pagination title is missing');
  for (let n = 0; n < pages; n++) {
    const found = await page.evaluate(name => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === `demo-${name}`), name);
    if (found) { await demoTarget(`demo-${name}`, hold); return; }
    const next = await page.evaluate(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'demo-next'));
    if (!next) break;
    await demoTarget('demo-next', hold);
  }
  throw new Error(`Demo action unavailable: ${name}`);
}
async function demoTarget(name, hold) {
  await settle();
  const r = await page.evaluate(name => {
    const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === name);
    const r = i && window.__ml.menu.hands.targetsOnScreen()[i.id];
    return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
  }, name);
  if (!r) throw new Error(`Demo target not projected: ${name}`);
  if (hold) { await page.mouse.move(r.x, r.y); await page.waitForTimeout(850); }
  else await page.mouse.click(r.x, r.y);
  await page.mouse.move(-10, -10); await settle();
}
async function demoSelection() {
  await openDemo();
  const label = await page.evaluate(() => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'demo-interaction')?.label);
  await page.keyboard.press('Escape'); await settle();
  return label;
}
/** Clicks a part by name at the centre of its on-screen hit rectangle (as the runtime's hands.js sees it). */
/** Optional suite hook that brings a control into view first (next-release tabbed/paged pages). */
let revealHook = null;
// A Preview modifier row (preview-mod-*) may sit below or above the visible Modifiers rows (Derrick 13:34 put the
// accessibility rows first): page the list with its own native chevrons until the row is live, then click.
async function revealModifier(name) {
  if (!/^preview-mod-/.test(name)) return;
  // Reached = wholly inside the list's live clipping viewport. A greyed (host-disabled, e.g. webcam lane) row is a
  // disabled target even when fully shown, so its on-screen hit rect is not the test (kit d5d22f44).
  const live = () => page.evaluate(n => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === n);
    const v = i?.scrollViewports?.[0];
    if (!i || !v) return i ? { live: Boolean(!i.hidden && i.root.enabled && i.target && window.__ml.menu.hands.targetsOnScreen()[i.id]), above: false } : null;
    const top = i.y - i.h / 2, full = !i.hidden && i.root.enabled && top >= v.y - .01 && top + i.h <= v.y + v.h + .01
      && i.x - i.w / 2 >= v.x - .01 && i.x + i.w / 2 <= v.x + v.w + .01;
    return { live: full, above: top < v.y }; }, name);
  for (let n = 0; n < 30; n++) {
    await settle(); const st = await live(); if (!st || st.live) return;
    const arrow = `preview-modifiers-${st.above ? 'up' : 'down'}`;
    // Real native mouse input, not __ml.select/callbacks. Arrow keys don't match the row regex above: no recursion.
    if (!(await part(arrow))?.interactive || !await click(arrow)) return;
  }
  await settle();
}
// Producer35's taller real header/editor uses the existing native list chevrons. Never invoke callbacks to reveal.
async function revealPreview(name) {
  const difficultyOption = /^(?:(?:aerobeat|beatsaver)-\d|provider-(?:aerobeat|beatsaver))$/.test(name);
  if ((!/^preview-/.test(name) && !difficultyOption) || /-(up|down)$/.test(name) || /^preview-(tab|mod)-/.test(name)) return;
  const owner = difficultyOption ? 'preview-difficulty-options' : /^preview-report-option-/.test(name) ? 'preview-report-options'
    : /^preview-song-(?!\d+$)/.test(name) ? 'preview-editor'
      : name === 'preview-theme' ? 'preview-modifiers'
        : /^(preview-difficulty|preview-charts|preview-progress)$/.test(name) ? 'preview-workout' : 'preview-songs';
  for (let n = 0; n < 30; n++) {
    await settle();
    const state = await page.evaluate(name => {
      const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === name && (i.target || name === 'preview-unavailable-count' || /^provider-(aerobeat|beatsaver)$/.test(name))), v = i?.scrollViewports?.[0];
      if (!i || !v) return null;
      // The native list crops each spec item independently, including header toolbar subtargets.
      const full = i.x - i.w / 2 >= v.x - .01 && i.x + i.w / 2 <= v.x + v.w + .01
        && i.y - i.h / 2 >= v.y - .01 && i.y + i.h / 2 <= v.y + v.h + .01;
      return { full: full && !i.hidden && i.root.enabled && i.show >= .99, above: i.y - i.h / 2 < v.y };
    }, name);
    // Full but model-disabled controls (e.g. assetless Preview) stay disabled; click() checks the real hands target.
    if (!state || state.full) return;
    const arrow = `${owner}-${state.above ? 'up' : 'down'}`;
    if (!(await part(arrow))?.interactive || !await click(arrow)) return;
    // click() returns before the native tween ends. BOTH arrows are disabled while busy;
    // do not mistake that temporary state for an unreachable next stop (161 multi-stop failures).
    const idle = await page.waitForFunction(owner => {
      const ml = window.__ml, arrows = [...ml.kit.items].filter(i => i.alive && !i.removing && [owner + '-up', owner + '-down'].includes(i.key));
      return !ml.scrollBusy?.() && arrows.some(i => !i.hidden && i.root.enabled && i.show >= .99 && !i.disabled
        && ml.menu.hands.targets.some(t => t.name === i.id && !t.disabled));
    }, owner, { timeout: 10000 }).catch(() => false);
    if (!idle) { ok(false, `native Preview chevron did not settle: ${arrow}; ${name} reveal NOT accepted`); return; }
  }
}
async function click(name) {
  if (revealHook) { const hook = revealHook; revealHook = null; try { await hook(name); } finally { revealHook = hook; } }
  else await revealModifier(name);
  await revealPreview(name);
  await settle();
  if (await page.evaluate(n => window.__ml.demo?.actions.some(a => a.name === n), name)) {
    await demoAction(name); return true;
  }
  const r = await page.evaluate((n) => {
    const it = [...window.__ml.kit.items].find((i) => i.key === n && i.alive && !i.removing);
    if (!it) return null;
    const rect = window.__ml.menu.hands.targetsOnScreen()[it.id];
    return rect ? { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 } : null;
  }, name);
  // A non-finite projected rect (NaN part position) is a real defect: report it instead of crashing the run.
  if (r && !(Number.isFinite(r.x) && Number.isFinite(r.y))) {
    const it = await page.evaluate(n => { const i = [...window.__ml.kit.items].find(i => i.key === n && i.alive && !i.removing); return i && { x: i.x, y: i.y, w: i.w, h: i.h, show: i.show, hidden: Boolean(i.hidden) }; }, name);
    ok(false, `click ${name}: non-finite on-screen target ${JSON.stringify(it)}`); return false;
  }
  if (!r) {
    const why = await page.evaluate((n) => { const it = [...window.__ml.kit.items].find((i) => i.key === n && i.alive && !i.removing); const h = it && window.__ml.menu.hands.targets.find((t) => t.name === it.id);
      return it ? { show: it.show, want: it.want, disabled: h?.disabled ?? null, partDisabled: it.disabled, enabled: it.root.enabled,
        x: it.x, y: it.y, w: it.w, h: it.h, viewports: it.scrollViewports, live: it.target?.live,
        scrollBusy: Boolean(window.__ml.scrollBusy?.()) } : { missing: true, have: [...window.__ml.kit.items].map((i) => i.key).filter(Boolean) }; }, name);
    ok(false, `click ${name}: not on screen ${JSON.stringify(why)}`); return false;
  }
  // A mouse click selects at once (hold-to-activate is webcam-only). The pointer then leaves the
  // canvas so its hover (and any tooltip) does not rest on whatever rises there next.
  await page.mouse.click(r.x, r.y);
  await page.mouse.move(2, 2); await page.mouse.move(-10, -10);
  return true;
}
/** Text-overflow check: every label drawn on the current screen fits its part (kit.js records any
 *  that was cut or spills past its panel or out of its bubble's disc in window.__mlOverflow). */
const seenScreens = new Set();
async function checkText(target = page) {
  const page = target, s = await target.evaluate(() => window.__screen);
  const stateKey = await page.evaluate(() => {
    const p = window.__ml.nav.params, today = new Date();
    const birthdayGreeting = window.__screen === 'age' && p.confirm ? p.m === today.getMonth() && p.d === today.getDate() : undefined;
    const discovery = /^(official|community|discovery-|playlist-issue|playlist-reactions)/.test(window.__screen) ? { discoveryParams: p } : {};
    return `${window.__screen}:${JSON.stringify({ confirm: p.confirm, edit: p.edit, birthdayGreeting, newAccount: p.newAccount, vr: p.vr, from: p.from, fromTab: p.fromParams?.tab, ...discovery })}`;
  });
  // New candidate modifiers/fixtures share routes: validate every checkpoint, not
  // merely the first rendering of next-options/themes/ghosts/form.
  if (!homeV2Only && !nextReleaseOnly && !betweenOnly && seenScreens.has(stateKey)) return;
  seenScreens.add(stateKey);
  const dx = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden)
    .flatMap(i => window.__mlDrawnText.get(i.canvas) || []).filter(t => /\b(mock|sample|fixture|placeholder|prototype|developer)\b/i.test(t)));
  ok(dx.length === 0, `finished-product copy on ${s}: ${JSON.stringify(dx)}`);
  const xr = await page.evaluate(() => window.__ml.menu.xr.active);
  if (xr) ok(!await page.locator('#demo').isVisible() && await page.evaluate(() => [...window.__ml.kit.items]
    .filter(i => i.alive && !i.removing && !i.hidden && i.root.enabled && i.key === 'demo-open').length === 1), `one reusable native XR Demo entry on ${s}`);
  else ok(await page.evaluate(() => !!window.__ml.demo?.open && !document.getElementById('demo')), `flat Demo picker without top-left button on ${s}`);
  ok(await page.locator('#test-mode').count() === 0, 'superseded visible Test mode toggle is absent');
  await checkWebcamBounds(page, s);
  if (nextReleaseOnly || homeV2Only) await checkAccountChipBounds(page, s);
  const bad = await page.evaluate(() => {
    const live = new Set([...window.__ml.kit.items].filter((i) => i.alive && !i.removing).map((i) => i.key ?? i.id));
    return (window.__mlOverflow ?? []).filter((r) => live.has(r.part));
  });
  ok(bad.length === 0, `text fits on ${s}${bad.length ? ': ' + JSON.stringify(bad.slice(0, 4)) : ''}`);
  const badCorners = await page.evaluate(() => [...window.__ml.kit.items]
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
  // Glass corner pills only; common-kit plates (noMat) have no glass to draw over their text.
  ok(badCorners.length === 0, `corner targets are 120px pills with slab geometry, not bubbles, on ${s}: ${JSON.stringify(badCorners)}`);
  const back = await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter((i) => i.alive && !i.removing && !i.hidden && i.kind !== 'plate' && (i.label === 'Back' || i.key === 'v2-back'));
    const bounds = typeof window.__mlTextBounds === 'function' ? window.__mlTextBounds() : [];
    return live.map((i) => ({ name: i.key, subtitle: Boolean(i.sub), subtitleText: i.sub, bounds: bounds.filter((b) => b.id === i.id) }));
  });
  for (const b of back) {
    const roles = b.subtitle ? ['label', 'subtitle'] : ['label'];
    ok(roles.every((role) => b.bounds.some((r) => r.role === role && r.text === (role === 'label' ? 'Back' : b.subtitleText))), `expected Back label${b.subtitle ? ' and subtitle' : ''} texts have measured bounds on ${s}`);
    ok(b.bounds.length > 0 && b.bounds.every((r) => Number.isFinite(r.local.deltaX) && Number.isFinite(r.projected.deltaX)
      && Math.abs(r.local.deltaX) <= 1 && Math.abs(r.projected.deltaX) <= 1), `Back ink is centered locally and on screen on ${s}: ${JSON.stringify(b.bounds.map((r) => ({ role: r.role, local: r.local.deltaX, projected: r.projected.deltaX })))}`);
  }
}
async function step(name, expect) {
  await click(name);
  await settle();
  const s = await screen();
  ok(s === expect, `${name} → ${expect}${s === expect ? '' : ` (got ${s})`}`);
  if (s === expect) await checkText();
}

const part = (name, target = page) => target.evaluate((n) => {
  const it = [...window.__ml.kit.items].find((i) => i.key === n && i.alive && !i.removing);
  return it ? { kind: it.kind, h: it.h, label: it.label, sub: it.sub, icon: it.icon, hidden: Boolean(it.hidden), x: it.x, y: it.y, accent: Boolean(it.accent), locked: Boolean(it.locked), disabled: Boolean(it.disabled), interactive: Boolean(it.target && !it.target.disabled && !it.disabled),
    text: window.__mlDrawnText.get(it.canvas) ?? [], fills: window.__mlDrawnFills.get(it.canvas) ?? [] } : null;
}, name);
// Text probes keep paint history, so pair the latest draw with actual header visibility.
const premiumNotice = 'Part of AeroBeat Premium';
const headerMatches = message => {
  const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
  const bg = live.find(i => i.key === 'v2-header-bg'), profile = live.find(i => i.key === 'v2-top-bar');
  if (!bg?.root.enabled || !profile || live.some(i => /^(premium-(tip|dim|close|upgrade)|mouse-notice)/.test(i.key))) return false;
  return message ? !profile.root.enabled && window.__mlDrawnText.get(bg.canvas)?.at(-1) === message
    : profile.root.enabled && profile.show >= .9;
};
const hasToast = (message = premiumNotice) => page.evaluate(headerMatches, message);
const normalHeader = () => page.evaluate(headerMatches, '');
async function waitForHeader() {
  await page.waitForFunction(headerMatches, '', { timeout: 6500 });
}
// Onboarding shell (src/onboarding-shell.js): tracker, one centre panel and Back/Next bars
// on the Home v2 frames, with no Home shared bars or side panels. Reads live parts only.
// Derrick Quest 3 review (Dec 7 12:22): the preshell is camera + calibration ONLY; Birthday, Country and
// Multiplayer belong to the Create Account ceremony after sign-in and handle.
const PRESHELL_ORDER = ['camera', 'calibrate'];
const ACCOUNT_ORDER = ['handle', 'avatar', 'birthday', 'country', 'multiplayer'];
const trackerOrder = current => PRESHELL_ORDER.includes(current) ? PRESHELL_ORDER : ACCOUNT_ORDER;
// WCAG contrast for drawn canvas colours ('#rrggbb' or 'rgb(a)(...)').
const rgbOf = c => { const s = String(c).trim(); if (s.startsWith('#')) { const h = s.length === 4 ? s.slice(1).split('').map(x => x + x).join('') : s.slice(1, 7); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); } return (s.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number); };
const lumOf = c => { const [r, g, b] = rgbOf(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrastRatio = (a, b) => { const [x, y] = [lumOf(a), lumOf(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mixColour = (a, b, alpha) => { const [p, q] = [rgbOf(a), rgbOf(b)]; return `rgb(${p.map((v, i) => Math.round(v * alpha + q[i] * (1 - alpha))).join(',')})`; };
const sameColour = (a, b) => Boolean(a && b) && rgbOf(a).every((v, i) => Math.abs(v - rgbOf(b)[i]) <= 1);
async function checkOnboardingShell(current, nextEnabled, where) {
  const r = await page.evaluate((order) => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
    const find = k => live.find(i => i.key === k);
    const box = i => i && { x: i.x, y: i.y, w: i.w, h: i.h };
    const hit = i => i && window.__ml.menu.hands.targets.find(t => t.name === i.id);
    const next = find('ob-next'), back = find('ob-back');
    // Drawn colours of the real canvases: Next's first fill and label ink, Back's stroke and label ink.
    const inkOf = (i, label) => (window.__mlDrawnInk.get(i?.canvas) || []).filter(r => r.text === label).at(-1)?.color ?? null;
    const colours = {
      nextFill: (window.__mlDrawnFills.get(next?.canvas) || []).at(-1) ?? null, nextInk: next && inkOf(next, next.obLabel),
      backStroke: (window.__mlDrawnStrokes.get(back?.canvas) || []).at(-1) ?? null, backInk: back && inkOf(back, back.obLabel),
      text: window.__ml.palette.text, panel: window.__ml.palette.panelFill,
    };
    return { steps: order.map(id => find(`ob-step-${id}`)?.stepState ?? null), colours,
      allSteps: live.filter(i => /^ob-step-/.test(i.key ?? '')).sort((a, b) => a.x - b.x).map(i => i.key.slice(8)),
      tracker: box(find('ob-tracker')), nav: box(find('ob-nav')), panel: box(find('ob-panel') ?? find('calibration-panel') ?? find('setup-panel')), centre: window.__ml.kit.layout.centre, // shared Calibration / Setup bodies name their panels 'calibration-panel' / 'setup-panel'
      back: back ? { live: Boolean(hit(back)) && !hit(back).disabled && !back.disabled } : null,
      next: next && { disabled: Boolean(next.disabled), hit: hit(next)?.disabled ?? null },
      sharedBars: live.filter(i => /^v2-(header-bg|nav-bg|top-bar|utility-|nav-)/.test(i.key ?? '')).map(i => i.key),
      sidePanels: live.filter(i => ['v2-stats', 'v2-community'].includes(i.key)).map(i => i.key) };
  }, trackerOrder(current));
  const order = trackerOrder(current), idx = order.indexOf(current);
  ok(r.steps.every((s, i) => s === (i < idx ? 'done' : i === idx ? 'current' : 'todo')), `${where}: tracker shows ${current} current, earlier steps completed: ${JSON.stringify(r.steps)}`);
  ok(JSON.stringify(r.allSteps) === JSON.stringify(order), `${where}: ${order === PRESHELL_ORDER ? 'preshell tracker has only Camera and Calibrate' : 'Create Account tracker is Handle · Avatar · Birthday · Country · Multiplayer'}: ${JSON.stringify(r.allSteps)}`);
  // Frames come from the kit's live layout (kit.layout.centre since f831c226), not fixed 760×650 numbers.
  ok(Boolean(r.tracker && r.nav && r.panel) && r.tracker.x === 800 && r.tracker.h === 102 && r.tracker.w === r.centre.w
    && r.nav.w === r.tracker.w && r.nav.h === 124 && r.panel.w === r.centre.w && r.panel.h === r.centre.h && r.panel.y === r.centre.y,
    `${where}: tracker, single centre panel and Back/Next bar use the Home v2 frames: ${JSON.stringify({ tracker: r.tracker, nav: r.nav, panel: r.panel })}`);
  ok(Boolean(r.next) && r.next.disabled === !nextEnabled && (r.next.hit === null || r.next.hit === !nextEnabled) && (!r.back || r.back.live),
    `${where}: Next ${nextEnabled ? 'enabled' : 'disabled until the step is complete'}; Back is live or hidden (no disabled placeholder): ${JSON.stringify({ next: r.next, back: r.back })}`);
  // Review 09:13: Next always uses the CTA fill (dimmed 50% when disabled), Back is a solid light-ink outline.
  const c = r.colours, fillRatio = c.nextFill && c.nextInk ? contrastRatio(c.nextInk, nextEnabled ? c.nextFill : mixColour(c.nextFill, c.panel, 0.5)) : 0;
  ok(fillRatio >= (nextEnabled ? 4.5 : 3), `${where}: Next label contrast on its ${nextEnabled ? 'CTA' : 'dimmed CTA'} fill is >= ${nextEnabled ? '4.5' : '3'}:1 (${fillRatio.toFixed(2)}): ${JSON.stringify(c)}`);
  if (r.back) ok(sameColour(c.backStroke, c.text) && sameColour(c.backInk, c.text), `${where}: Back is a solid outline with full text-colour label: ${JSON.stringify(c)}`);
  ok(r.sharedBars.length === 0 && r.sidePanels.length === 0, `${where}: onboarding shows no Home shared bars or side panels: ${JSON.stringify(r)}`);
}
// ---- Derrick Quest 3 review (Dec 7 12:22) items 10/11/13/16: one regression check per rule -------------
/** Rule 13: a ceremony's next/confirm (the shell's ob-next, or the kit readyPanel's ob-ready-continue) has
 * `label` and sits in the bottom nav's bottom-right slot (right edge at the bar's 24px inner edge, rightmost
 * nav control), live, and no other primary (CTA-filled) action sits in the centre panel. */
async function checkCeremonyForward(label, where, { live = true } = {}) {
  await settle();
  const r = await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
    const box = i => i && { key: i.key, x: i.x, y: i.y, w: i.w, h: i.h };
    const bar = live.find(i => i.key === 'ob-nav'), panel = live.find(i => i.key === 'ob-panel') ?? live.find(i => i.key === 'setup-panel'); // shared Setup body: 'setup-panel'
    const next = live.find(i => i.key === 'ob-next') ?? live.find(i => i.key === 'ob-ready-continue');
    const hit = next && window.__ml.menu.hands.targets.find(t => t.name === next.id);
    const inBar = bar ? live.filter(i => i.target && i !== bar && Math.abs(i.y - bar.y) < bar.h / 2) : [];
    // A control whose background (first fill) is the CTA colour (kit primary) inside the centre panel would be a
    // second, centre-panel confirm. Selection marks (radio dots, highlights) are later fills and do not count.
    const cta = String(window.__ml.palette.cta).replace(/\s/g, '').toLowerCase();
    const centrePrimary = panel ? live.filter(i => i.target && !i.disabled && i !== next && Math.abs(i.y - panel.y) < panel.h / 2 && Math.abs(i.x - panel.x) < panel.w / 2
      && (window.__mlDrawnFills.get(i.canvas) || [])[0] === cta).map(i => i.key) : [];
    return { bar: box(bar), next: next && { ...box(next), label: next.obLabel, live: Boolean(hit) && !hit.disabled && !next.disabled }, inBar: inBar.map(box), centrePrimary };
  });
  const n = r.next, b = r.bar;
  const rightSlot = Boolean(n && b) && Math.abs((n.x + n.w / 2) - (b.x + b.w / 2 - 24)) <= 1 && Math.abs(n.y - b.y) <= 1 && r.inBar.every(i => i.x <= n.x);
  ok(Boolean(n) && n.label === label && n.live === live && rightSlot && r.centrePrimary.length === 0,
    `${where}: "${label}" is the ${live ? 'live' : 'not-yet-enabled'} Next in the bottom-right slot of the bottom nav, nothing primary in the centre panel: ${JSON.stringify(r)}`);
}
/** Rule 13 audit: every ceremony/onboarding screen (except Birthday/age, owned separately, and the account
 * Handle/Avatar steps in screens-account.js) keeps its confirm/next in the bottom-right nav slot. Fixtures select
 * the state; the label is what that screen's Next must say. */
const CEREMONY_FORWARD = [['ob-choice', 'Next', false], ['ob-camera', 'Allow'], ['ob-framing', 'Next', false], ['ob-vr', 'Next', false], ['ob-calibrate', 'Next', false],
  ['ob-country', 'Next'], ['ob-multiplayer', 'Next'], ['ob-ready', 'Continue'], ['u13-parent-email', 'Send'], ['u13-pending', 'Check'], ['u13-expired', 'Send'],
  ['u13-declined', 'Continue'], ['u13-approved', "Let's go"]];
async function checkCeremonyScreens() {
  console.log('Home v2 · ceremony rule: next/confirm in the bottom-right nav slot (Quest 3 item 13)');
  for (const [fixture, label, live = true] of CEREMONY_FORWARD) {
    await showFixture(page, fixture); await page.waitForTimeout(700);
    await checkCeremonyForward(label, `ceremony ${fixture}`, { live });
  }
}
/** Rule 11: exact Multiplayer titles and subtexts; "Choose what you share…", "Saving never opens…" and the
 * Privacy policy button are gone. `owner` is the page panel whose drawn text must not carry the old subtitle. */
const MULTIPLAYER_COPY = { presence: ['Presence', 'Friends see you online and activity.'], movement: ['Avatar', 'Show your avatar in multiplayer'],
  friendsCanJoin: ['Join Workouts', 'Friends and anyone in their lobby can join'], voice: ['Voice', 'Your voice is shared in lobbies'] };
async function checkMultiplayerCopy(where, owner) {
  const rows = Object.fromEntries(await Promise.all(Object.keys(MULTIPLAYER_COPY).map(async k => [k, (await part(`multiplayer-${k}`))?.text ?? null])));
  const all = await liveTextAll();
  const exact = Object.entries(MULTIPLAYER_COPY).every(([k, [title, sub]]) => rows[k]?.[0] === title && rows[k]?.slice(1).join(' ') === sub);
  const removed = !/Choose what you share|Saving never opens|Live presence|Live movement|Friends Can Join Workouts/.test(all)
    && await part('multiplayer-privacy') === null && await part('multiplayer-permission-note') === null && !((await part(owner))?.text ?? []).some(t => /Privacy policy/i.test(t));
  ok(exact && removed, `${where}: exact titles/subtexts (Presence, Avatar, Join Workouts, Voice); no "Choose what you share", "Saving never opens", old labels or Privacy policy button: ${JSON.stringify(rows)}`);
}
const liveTextAll = () => page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden)
  .flatMap(i => window.__mlDrawnText.get(i.canvas) || []).join(' '));
/** Rule 10: typing an acronym or alias into the country search (real keyboard into the kit text entry) lists the
 * country first. Leaves the search empty again. */
const COUNTRY_ALIASES = [['usa', 'United States'], ['us', 'United States'], ['america', 'United States'], ['uk', 'United Kingdom'], ['britain', 'United Kingdom'],
  ['england', 'United Kingdom'], ['uae', 'United Arab Emirates'], ['nz', 'New Zealand'], ['drc', 'Congo (DRC)'], ['korea', 'South Korea']];
async function checkCountryAliases(where) {
  const bad = [];
  for (const [query, name] of COUNTRY_ALIASES) {
    await click('country-field'); await page.keyboard.press('Control+A'); await page.keyboard.insertText(query); await page.keyboard.press('Enter'); await settle();
    const r = await page.evaluate(() => ({ query: window.__ml.nav.params.query, row0: (window.__mlDrawnText.get([...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'country-row-0')?.canvas) || []).join(' ') }));
    if (r.query !== query || r.row0.replace(/…$/, '') !== name) bad.push({ query, expected: name, ...r });
  }
  await click('country-field'); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.keyboard.press('Enter'); await settle();
  ok(bad.length === 0, `${where}: country search finds acronyms and aliases (${COUNTRY_ALIASES.map(([q]) => q).join(', ')}) as the first row${bad.length ? ' ' + JSON.stringify(bad) : ''}`);
}
/** Rule 10: the country search field, rows/chevrons (flat) or the kit keyboard keys (VR) all sit inside the
 * centre panel's 24px inner edge. Works on any page (flat `page` or the IWER page). */
async function countryContained(p) {
  return p.evaluate(() => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
    const panel = live.find(i => i.key === 'ob-panel');
    const parts = live.filter(i => /^(country-(field|row-|up|down)|key-|search-keyboard-done)/.test(i.key ?? ''));
    if (!panel || !parts.length) return { ok: false, panel: Boolean(panel), parts: parts.length };
    const L = panel.x - panel.w / 2 + 24 - 0.5, R = panel.x + panel.w / 2 - 24 + 0.5, T = panel.y - panel.h / 2 + 24 - 0.5, B = panel.y + panel.h / 2 - 24 + 0.5;
    const out = parts.filter(i => i.x - i.w / 2 < L || i.x + i.w / 2 > R || i.y - i.h / 2 < T || i.y + i.h / 2 > B).map(i => [i.key, Math.round(i.x - i.w / 2), Math.round(i.x + i.w / 2), Math.round(i.y - i.h / 2), Math.round(i.y + i.h / 2)]);
    return { ok: out.length === 0, keys: parts.filter(i => /^key-/.test(i.key)).length, parts: parts.length, panel: [panel.x, panel.y, panel.w, panel.h], out: out.slice(0, 6) };
  });
}
/** Rule 16: the bottom nav lists all seven sections with no More menu where they fit (wide flat and VR), in
 * Derrick's binding 08:17 order (kit NAV_ITEMS): Home, Search, Library, Lobby, Create, Recordings, Settings. */
const NAV_SEVEN = ['home', 'search', 'library', 'lobby', 'create', 'recordings', 'settings'];
async function navItemKeys(p = page) {
  return p.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && /^v2-nav-(?!bg$)/.test(i.key)).sort((a, b) => a.x - b.x).map(i => i.key.slice(7)));
}
/** Opens a bottom-nav section (Quest 3 item 16): its own nav item when drawn (desktop/VR, all seven), else
 * through the More overflow where the kit still draws it (phones). Native clicks either way. */
async function openNavSection(key) {
  await settle();
  const direct = await page.evaluate(k => [...window.__ml.kit.items].some(i => i.alive && !i.removing && !i.hidden && i.key === `v2-nav-${k}`), key);
  if (direct) return click(`v2-nav-${key}`);
  await click('v2-nav-more'); await settle();
  return click(`v2-more-${key}`);
}
/** As step(): Settings via the bottom nav, then expect `expect`. */
async function stepSettings(expect) { await openNavSection('settings'); await settle(); const s = await screen(); ok(s === expect, `nav settings → ${expect}${s === expect ? '' : ` (got ${s})`}`); if (s === expect) await checkText(); }
async function stepNav(key, expect) { await openNavSection(key); await settle(); const s = await screen(); ok(s === expect, `nav ${key} → ${expect}${s === expect ? '' : ` (got ${s})`}`); if (s === expect) await checkText(); }
/** First run (Derrick Dec 9 11:13): Allow opens the body-tracking view (or the T-pose when the load is already
 * ready); once ready, Next opens the T-pose. The load starts when Webcam is chosen (tools/tracking-checks.mjs). */
async function allowToTpose(where) {
  await click('ob-next'); await settle();
  const s = await screen();
  ok(s === 'setup-tracking' || (s === 'tpose' && await page.evaluate(() => window.__mlTracking.tracking.state === 'ready')),
    `${where}: Allow opens the body-tracking view (or the T-pose when tracking is already ready): ${s}`);
  if (s === 'setup-tracking') {
    await page.waitForFunction(() => window.__mlTracking.tracking.state === 'ready', null, { timeout: 15000 }).catch(() => {});
    await settle(); await click('ob-next');
  }
  await page.waitForFunction(() => window.__screen === 'tpose', null, { timeout: 10000 }).catch(() => {});
  ok(await screen() === 'tpose', `${where}: body tracking ready → Next opens the T-pose`);
}
/** Records whether Next is live while the framing step reports the upper body in view
 * (the existing 1.6s auto-advance can leave before a settled check would run). */
const watchFramingNext = () => page.evaluate(() => {
  window.__mlFramingNext = null;
  const t = setInterval(() => {
    const ml = window.__ml;
    if (ml.nav.current !== 'setup-webcam' || ml.nav.params.step !== 'framing-ok') return;
    const n = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'ob-next' && i.show >= 0.99);
    if (n) { window.__mlFramingNext = !n.disabled; clearInterval(t); }
  }, 20);
  setTimeout(() => clearInterval(t), 15000);
});
/** Start recording the lock-celebration burst on every rendered frame. Call before the action that opens
 * calibration: the mock lock fires ~3s after the screen builds and the burst lasts ~0.8s, so a
 * single later sample can land after it has finished. Recording stops once the burst hides again
 * on the still-locked calibration screen (the kit then calls onCelebrated) or after 20s. */
async function watchCalibrationLock() {
  await page.evaluate(() => {
    const probe = window.__mlCalibrationProbe = { frames: [], finished: false };
    const end = performance.now() + 20000;
    const tick = () => {
      const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing), find = k => live.find(i => i.key === k);
      const b = find('ob-celebrate'), n = find('ob-next'), ring = find('tpose-ring');
      const ready = Boolean(n && !n.hidden && !n.disabled && n.target?.live && !n.target.disabled && !n.target.blocked);
      if (ring?.done) probe.readyAtLock ??= ready;
      if (b && !b.hidden && b.burst > 0) {
        probe.frames.push({ text: [...(window.__mlDrawnText.get(b.canvas) || [])], ready, done: Boolean(ring?.done) });
      } else if (probe.frames.length) {
        probe.finished = true; probe.endedHidden = Boolean(b?.hidden && ring?.done);
        probe.duration = performance.now() - b?.celebratedAt;
        probe.readyAfter = ready;
        return;
      }
      if (performance.now() < end) requestAnimationFrame(tick); else probe.finished = true;
    };
    requestAnimationFrame(tick);
  });
}
/** Next is live on the first locked frame. The independent text-free burst lasts about 0.8 s. */
async function checkCalibrationLock(where, withNext = true) {
  await page.waitForFunction(() => window.__mlCalibrationProbe?.finished === true, null, { timeout: 25000 }).catch(() => {});
  const during = await page.evaluate(() => {
    // Consume the probe so a check without its own watchCalibrationLock() fails instead of reusing it.
    const { frames = [], finished, endedHidden, duration, readyAtLock, readyAfter } = window.__mlCalibrationProbe ?? {};
    window.__mlCalibrationProbe = null;
    return { frames: frames.length, finished, endedHidden, duration, text: [...new Set(frames.flatMap(f => f.text))],
      done: frames.every(f => f.done), readyAtLock, readyDuring: frames.every(f => f.ready), readyAfter };
  });
  ok(during.frames > 0 && during.finished && during.endedHidden && during.done && during.text.length === 0
    && during.duration >= 700 && during.duration <= 2000,
    `${where}: locked ring plays a text-free 700–2000 ms celebration and hides it: ${JSON.stringify(during)}`);
  if (withNext) ok(during.readyAtLock && during.readyDuring && during.readyAfter,
    `${where}: Next is live from the first locked frame through the end of the burst: ${JSON.stringify(during)}`);
}
// Derrick Dec 7 18:46: Webcam setup has no subtitle and no "Tracking stays local" line.
async function checkWebcamCopy(where) {
  const text = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden)
    .flatMap(i => window.__mlDrawnText.get(i.canvas) || []).join(' '));
  ok(!/Camera, framing, then a T-pose|Tracking stays local|recording is a separate opt-in/.test(text), `${where}: no Webcam setup subtitle or tracking/recording line`);
}
/** Framing shows the live camera: with a stream, the host pump's mirrored canvas copies a <video> bound to it; without
 *  one, a neutral placeholder (never the stick figure). tools/webcam-bounds.mjs measures the drawing itself. */
async function checkLiveCamera(where) {
  await page.waitForFunction(() => window.__mlSetupFrame?.resolved === true, null, { timeout: 8000 }).catch(() => {});
  const r = await page.evaluate(() => {
    const stream = window.__mlCameraStream?.() ?? null, video = window.__mlSetupFrame?.video ?? null;
    return { requested: window.__mlMediaRequests.some(c => c?.video), stream: Boolean(stream), bound: Boolean(stream && video?.srcObject === stream), playing: Boolean(video && !video.paused && video.videoWidth > 0) };
  });
  ok(r.requested && (r.stream ? r.bound && r.playing : true), `${where}: framing requests the camera and binds a live <video> when a stream exists: ${JSON.stringify(r)}`);
  await checkWebcamBounds(page, where);
}
/** Webcam calibration: no subtitle, no caption inside the ring, a large H1 "Hold your arms out" under it
 *  ("Calibrated!" once the ring has locked, if a slow preceding check let the 3 s mock fill finish). */
async function checkCalibrationCopy(where, panelKey) {
  const c = await page.evaluate((panelKey) => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing), find = k => live.find(i => i.key === k);
    const ring = find('tpose-ring'), status = find('calibration-status'), panel = find(panelKey), header = find('calibration-header');
    const ink = (window.__mlDrawnInk.get(status?.canvas) || []).at(-1);
    return { panel: [...(window.__mlDrawnText.get(panel?.canvas) || []), ...(window.__mlDrawnText.get(header?.canvas) || [])], ring: window.__mlDrawnText.get(ring?.canvas) || [], status: ink?.text ?? null,
      done: Boolean(ring?.done), font: ink?.font ?? '', H1: window.__ml.kit.metrics.H1, below: Boolean(ring && status && status.y - status.h / 2 >= ring.y + ring.w / 2 - 1) };
  }, panelKey);
  ok(!c.panel.some(t => /Upper body only|Keep your head, shoulders|playing arms in view/.test(t)), `${where}: no upper-body subtitle: ${JSON.stringify(c.panel)}`);
  ok(c.ring.length === 0, `${where}: no text inside the calibration ring: ${JSON.stringify(c.ring)}`);
  ok(c.status === (c.done ? 'Calibrated!' : 'Hold your arms out') && c.font.includes(`${c.H1}px`) && c.below, `${where}: large H1 "Hold your arms out" under the ring: ${JSON.stringify(c)}`);
}
async function checkHome(signedIn) {
  await settle();
  ok(await part('strip-account') === null, 'no duplicate Account strip button');
  const homeText = await page.evaluate(() => [...window.__ml.kit.items].filter((i) => i.alive && !i.removing)
    .flatMap((i) => window.__mlDrawnText.get(i.canvas) ?? []));
  ok(await part('progress') === null && await part('home-progress') === null && !homeText.includes('Your progress'), 'Home has no detailed progress panel');
  ok(!homeText.includes('Daily Free'), 'Home has no Daily Free badge');
  ok(await part('home-week') === null, 'Home has no separate week panel');
  ok(!homeText.includes('For You'), 'Home omits only the For You heading');
  const paid = await page.evaluate(() => window.__ml.state.account === 'premium');
  for (const id of ['recommended', 'popular', 'newToYou']) {
    const card = await part('foryou-' + id);
    ok(Boolean(card?.interactive) && card.locked === !paid, `${id} Home card is present and ${paid ? 'unlocked for Premium' : 'crowned/locked for guest or free athlete'}`);
  }
  const homeRects = await page.evaluate(() => {
    const rects = window.__ml.menu.hands.targetsOnScreen();
    return ['daily', 'foryou-recommended', 'foryou-popular', 'foryou-newToYou'].map((key) => {
      const it = [...window.__ml.kit.items].find((i) => i.key === key && i.alive && !i.removing);
      return it ? rects[it.id] ?? null : null;
    });
  });
  console.log('Home projected target rectangles', JSON.stringify(homeRects));
  ok(homeRects.every((r) => r && [r.left, r.right, r.top, r.bottom].every(Number.isFinite))
    && homeRects.every((a, i) => homeRects.slice(i + 1).every((b) => a && b
      && (a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top))),
    'Daily hero and all three paid Home cards have nonoverlapping actual projected targets');
  const chip = await part('account-chip');
  // The shared helper measures the live drawing against the actual Aqua capsule,
  // including transparent padding and rounded ends; metadata height alone is not proof.
  await checkAccountChipBounds(page, `Home ${signedIn ? (paid ? 'Premium' : 'free') : 'guest'}`);
  ok(true, `actual ${signedIn ? (paid ? 'Premium' : 'free') : 'guest'} account-chip drawing stays inside the Aqua capsule with 4px inset`);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  ok(signedIn ? Boolean(chip && chip.h >= 120 && chip.text.includes(String(await page.evaluate(() => window.__ml.state.score))) && days.every((d) => chip.text.includes(d))) : !days.some((d) => chip?.text.includes(d)),
    signedIn ? 'signed-in account chip includes Mon–Sun week stamps' : 'guest account chip has no personal week stamps');
  for (const [name, icon] of [['library', 'library'], ['search', 'search']]) {
    const p = await part(name);
    ok(p?.kind === 'bubble' && p.icon === icon && !p.sub, `${name} is an icon bubble without a subtitle`);
  }
}
async function checkLockedHomeCard(id, tier) {
  const start = await page.evaluate(() => window.__screenLog.length);
  await click('foryou-' + id); await settle();
  ok(await hasToast() && await screen() === 'home'
    && await page.evaluate((n) => window.__screenLog.length === n, start), `${tier} ${id} card opens Premium feedback without navigating to a paid preview or gameplay`);
  await waitForHeader();
  ok(await normalHeader(), `${tier} card Premium feedback closes`);
}
async function checkPaidHomePreviews() {
  for (const [id, title] of [['recommended', 'Lagoon Drive'], ['popular', 'Cloud Steps'], ['newToYou', 'Night Lights']]) {
    const start = await page.evaluate(() => window.__screenLog.length);
    await step('foryou-' + id, 'playlist');
    ok(await page.evaluate(([id, start, title]) => window.__ml.nav.params.id === id
      && JSON.stringify(window.__screenLog.slice(start)) === JSON.stringify(['playlist'])
      && [...window.__ml.kit.items].some((i) => i.alive && !i.removing && (window.__mlDrawnText.get(i.canvas) ?? []).includes(title)), [id, start, title])
      && Boolean(await part('play')), `Premium ${id} card opens its real ${title} preview with explicit Play, not gameplay`);
    await step('back', 'home');
  }
}
async function songEndsBetween() {
  await page.evaluate(() => { window.__mlFast = 400; });
  await page.waitForFunction(() => {
    if (window.__ml.nav.current === 'between') window.__mlFast = 1;
    return window.__screen === 'between';
  }, null, { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => { window.__mlFast = 1; });
  ok(await screen() === 'between', 'a song ending shows the between-songs screen');
  await settle(); await checkText();
}
async function checkHudLevel(level, precedingRows) {
  // gameplay.songRows draws five radius9 dots at x92+26k, y84+48*precedingRows+107.
  // Read the actual HUD canvas, not prefs or private gameplay state; C.sun is #FFD978.
  const dots = await page.evaluate((precedingRows) => {
    const it = [...window.__ml.kit.items].find((i) => i.key === 'hud-panel' && i.alive && !i.removing);
    if (!it) return null;
    const g = it.canvas.getContext('2d'), sx = it.canvas.width / it.plateSize[0], sy = it.canvas.height / it.plateSize[1];
    return Array.from({ length: 5 }, (_, k) => [...g.getImageData(Math.round((92 + k * 26) * sx), Math.round((191 + precedingRows * 48) * sy), 1, 1).data]);
  }, precedingRows);
  ok(Boolean(dots) && dots.every(([r, g, b, a], k) => (a === 255 && Math.abs(r - 255) <= 3 && Math.abs(g - 217) <= 3 && Math.abs(b - 120) <= 3) === (k < level)),
    `actual HUD renders exactly ${level} filled level dots on song${precedingRows + 1}: ${JSON.stringify(dots)}`);
}
async function checkThemeColour() {
  const on = await page.evaluate(() => window.__ml.state.prefs.useTheme);
  const fills = (await part('theme-toggle'))?.fills ?? [];
  ok(on ? fills.includes('#2ec9cf') && !fills.includes('rgba(11,69,102,0.18)')
    : fills.includes('rgba(11,69,102,0.18)') && !fills.includes('#2ec9cf'), `actual canvas draws Use Theme ${on ? 'On in lagoon' : 'Off in grey'}: ${JSON.stringify([...new Set(fills)])}`);
}
async function guestSignin() {
  await step('strip-settings', 'settings');
  await step('settings-account', 'account');
  await step('account-signin', 'signin');
}
async function handleAndAvatar() {
  await step('suggest-1', 'handle');
  // Flat Handle uses the kit's hidden text input (same path as Search/Country), not world keys.
  await click('handle-field'); await page.keyboard.insertText('x'); await page.keyboard.press('Enter'); await settle();
  ok(await screen() === 'handle', 'typing on Handle stays on handle');
  // Rule 13: "Save handle" is the bottom-nav Next, not a centre-panel button.
  await checkCeremonyForward('Save handle', 'Create Account Handle');
  await step('ob-next', 'avatar');
  ok(await page.evaluate(() => window.__ml.nav.params.avatar === 'cat'), 'avatar picker defaults to the premade cat');
  for (const name of ['cat', 'dog', 'bolt', 'star', 'orb', 'diamond', 'leaf', 'flower']) ok(Boolean(await part('avatar-' + name)), `premade placeholder ${name} is present`);
  for (const category of ['pets', 'icons', 'shapes', 'nature']) ok(Boolean(await part('avatar-category-' + category)), `avatar includes ${category} category`);
  ok(await part('signin-account-path') === null && await page.locator('input[type="file"]').count() === 0, 'premade avatar choices have no photo upload or superseded screen state button');
  for (const name of ['cat', 'bolt', 'orb', 'leaf']) await step('avatar-' + name, 'avatar');
  await checkCeremonyForward('Continue', 'Create Account Avatar');
  await step('ob-next', 'age');
  ok(await page.evaluate(() => window.__ml.state.avatar === 'leaf'), 'selected premade avatar persists into birthday');
}
async function codeApproved(toBirthday = true) {
  ok(await page.evaluate(() => window.__ml.nav.params.newAccount !== true) && await part('signin-account-path') === null, 'returning athlete is default; account-path selector lives only in Demo');
  await step('signin-account-path', 'signin');
  ok(await page.evaluate(() => window.__ml.nav.params.newAccount === true), 'native Demo account-path choice selects new account before switching to code');
  await step('signin-code', 'signin');
  ok(await page.evaluate(() => window.__ml.nav.params.newAccount === true), 'new-account selection survives switching to device code');
  await step('mock-approved-on-phone', 'handle');
  if (toBirthday) await handleAndAvatar();
}
async function returningSignin(method, expect) {
  ok(await page.evaluate(() => window.__ml.nav.params.newAccount !== true), 'returning login is the default');
  const logStart = await page.evaluate(() => window.__screenLog.length);
  if (method === 'code') await step('signin-code', 'signin');
  await step(method === 'code' ? 'mock-approved-on-phone' : 'signin-flat', expect);
  ok(await page.evaluate((start) => window.__ml.state.account !== 'guest'
    && !window.__screenLog.slice(start).some((s) => s === 'age' || s === 'handle' || s === 'avatar'), logStart), `returning ${method} login skips Handle, Avatar and Birthday`);
}
async function signout() {
  await step('account-chip', 'account');
  await step('account-signout', 'home');
}
async function playlistPreview(selector, id, tab) {
  const start = await page.evaluate(() => window.__screenLog.length);
  await step(selector, 'playlist');
  ok(await page.evaluate(([start, id, tab]) => window.__ml.nav.params.id === id
    && window.__ml.nav.params.from === 'library' && window.__ml.nav.params.fromParams?.tab === tab
    && !window.__screenLog.slice(start).includes('play'), [start, id, tab]), `${selector} opens the correct ${tab} playlist preview without starting playback`);
  ok(Boolean(await part('play')), 'preview exposes the explicit Play control');
  const title = { 'mine-2': 'Lunch Sprint', 'shared-1': 'Sweat Set', 'shared-2': 'Friday Rounds' }[id];
  ok(Boolean(title) && await page.evaluate((title) => [...window.__ml.kit.items].filter((i) => i.alive && !i.removing)
    .some((i) => (window.__mlDrawnText.get(i.canvas) ?? []).includes(title)), title), `preview renders ${title}, not a fallback playlist`);
  ok((await part('back'))?.sub === 'My Music', 'preview Back names My Music');
}
/** Title drawn on the onboarding centre panel (signup steps). */
// Kit parent-consent bodies draw their heading on header parts inside ob-panel (kit parent-email/-consent-status/-approved).
const OB_HEADINGS = ['ob-panel', 'parent-email-header', 'u13-pending-title', 'u13-pending-subtitle', 'parent-approved-header'];
const obTitle = async () => [...new Set((await Promise.all(OB_HEADINGS.map(part))).flatMap(p => p?.text ?? []).filter(Boolean))].join(' '); // a redraw repeats the same texts
/** Derrick Quest 3 review (Dec 7 12:22): Birthday has no separate confirm step (no age-confirm-card, Change or
 * Yes). Next shows "Happy Birthday!" with large text, a circle and a cake; its own Next continues to Country. */
async function checkHappyBirthday() {
  const r = await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden), find = k => live.find(i => i.key === k);
    const ink = (window.__mlDrawnInk.get(find('birthday-hello-text')?.canvas) || []).map(r => ({ text: r.text, size: parseFloat(String(r.font).match(/(\d+(?:\.\d+)?)px/)?.[1]) }));
    const cake = find('birthday-cake'), arcs = (window.__mlDrawnArcs.get(cake?.canvas) || []).length;
    const p = window.__ml.nav.params.ageParams || {}, b = window.__ml.state.birthday;
    // The badge scales with the kit profile (H1 × 5.8), so "large" is measured against the live H1.
    const h1 = window.__ml.kit.metrics.H1;
    return { screen: window.__screen, ink, cake: Boolean(cake && cake.w >= h1 * 5 && cake.h === cake.w), arcs,
      confirm: ['age-confirm-card', 'age-change', 'age-yes'].filter(k => live.some(i => i.key === k)),
      saved: Boolean(b) && b.m === p.m && b.d === p.d && b.y === p.y };
  });
  const big = r.ink.find(t => t.text === 'Happy Birthday!'), h1 = await page.evaluate(() => window.__ml.kit.metrics.H1);
  ok(r.screen === 'birthday-hello' && big?.size >= h1 && r.cake && r.arcs >= 1 && r.confirm.length === 0 && r.saved,
    `Birthday Next shows Happy Birthday! in large text with a circle and cake, no confirm card/Change/Yes, birthday saved: ${JSON.stringify({ ...r, big })}`);
  await checkOnboardingShell('birthday', true, 'Happy Birthday');
}
/** Signup Birthday step: onboarding shell with Birthday current and Next enabled (a date is always set). */
async function checkSignupBirthday(where) {
  ok((await obTitle()) === "When's your birthday?" && await part('age-save') === null && await part('back') === null, `${where}: Birthday asks only When's your birthday? inside the onboarding panel; Next replaces Save`);
  ok(await part('age-confirm-card') === null && await part('age-change') === null && await part('age-yes') === null, `${where}: Birthday has no separate confirm step (Back/Next only)`);
  await checkOnboardingShell('birthday', true, where);
}
/** Signup Multiplayer step → Back to Country → Next → save → "You're ready" → Continue to `expect`. */
async function finishSignupMultiplayer(expect, where) {
  await checkOnboardingShell('multiplayer', true, `${where} Multiplayer`);
  ok((await obTitle()).startsWith('Multiplayer Options') && Boolean(await part('multiplayer-presence')) && await part('multiplayer-privacy') === null && await part('multiplayer-save') === null && await part('multiplayer-cancel') === null,
    `${where}: signup Multiplayer toggles sit in the onboarding panel (no Privacy policy button); Next replaces Save and continue`);
  await checkMultiplayerCopy(`${where} signup Multiplayer`, 'ob-panel');
  await step('ob-back', 'country');
  await checkOnboardingShell('country', true, `${where} Country (Multiplayer Back)`);
  await step('ob-next', 'multiplayer-options');
  const draft = await page.evaluate(() => ({ ...window.__ml.nav.params.draft }));
  await step('ob-next', 'multiplayer-options');
  await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'ob-ready-badge'), null, { timeout: 5000 }).catch(() => {});
  await page.waitForFunction(() => Number.isFinite([...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'ob-ready-celebrate')?.celebratedAt), null, { timeout: 5000 }).catch(() => {});
  await settle();
  const ready = await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden), all = [...window.__ml.kit.items].filter(i => i.alive && !i.removing);
    return { title: (window.__mlDrawnText.get(live.find(i => i.key === 'ob-panel')?.canvas) || []).join(' '),
      burst: Number.isFinite(all.find(i => i.key === 'ob-ready-celebrate')?.celebratedAt), badge: live.some(i => i.key === 'ob-ready-badge'),
      step: live.find(i => i.key === 'ob-step-multiplayer')?.stepState, next: live.some(i => i.key === 'ob-next'),
      sharedBars: live.filter(i => /^v2-(header-bg|nav-bg|top-bar|utility-|nav-)/.test(i.key ?? '')).map(i => i.key),
      saved: { ...window.__ml.multiplayerState.preferences } };
  });
  ok(ready.title.startsWith("You're ready") && ready.burst && ready.badge && ready.step === 'current' && !ready.next && ready.sharedBars.length === 0
    && Object.entries(draft).every(([k, v]) => ready.saved[k] === (v === true)), `${where}: Next saves, then the You're ready panel plays its burst with no Home shared bars: ${JSON.stringify(ready)}`);
  // Rule 13 (Derrick Dec 7 12:22): You're ready's Continue is the bottom-right Next of the bottom nav, not a centre button.
  await checkCeremonyForward('Continue', `${where} You're ready`);
  await step('ob-ready-continue', expect);
}
/** First run after calibration lock. The preshell is camera choice + calibration ONLY (Derrick Quest 3
 *  review Dec 7 12:22): calibration Next goes straight to `home` as a guest, never through Birthday, Country or
 *  Multiplayer (those belong to Create Account), and the guest's calibration is remembered on the device. */
async function finishFirstRunOnboarding(home, where) {
  const start = await page.evaluate(() => window.__screenLog.length);
  await step('ob-next', home);
  const end = await page.evaluate(n => { const s = window.__ml.state; return { account: s.account, input: s.input, calibrated: s.calibrated, birthday: s.birthday, country: s.country,
    log: window.__screenLog.slice(n), saved: window.__ml.savedCalibration() }; }, start);
  ok(end.account === 'guest' && end.input === 'webcam' && end.calibrated && !end.birthday && !end.country
    && !end.log.some(id => ['age', 'birthday-hello', 'country', 'multiplayer-options'].includes(id)) && end.saved?.input === 'webcam',
    `${where}: preshell is camera + calibration only: calibration Next opens ${home} as a guest with no Birthday/Country/Multiplayer, and the guest's calibration is saved on the device: ${JSON.stringify(end)}`);
}
async function birthdayYear(target) {
  const diff = target - Number((await part('year'))?.text[0]);
  ok(Number.isFinite(diff), 'year control renders a numeric year');
  if (!Number.isFinite(diff)) return;
  for (let i = 0; i < Math.floor(Math.abs(diff) / 10); i++) await step(diff > 0 ? 'year-inc' : 'year-dec', 'age');
  for (let i = 0; i < Math.abs(diff) % 10; i++) await step(diff > 0 ? 'year-next' : 'year-prev', 'age');
}
async function birthdayToday() {
  const today = await page.evaluate(() => { const d = new Date(); return { m: d.getMonth(), d: d.getDate() }; });
  if (today.m === 1 && today.d === 29) {
    for (let i = 0; i < 8 && !await page.evaluate(() => new Date(window.__ml.nav.params.y, 2, 0).getDate() === 29); i++) await step('year-next', 'age');
  }
  let current = await page.evaluate(() => ({ ...window.__ml.nav.params }));
  for (let i = 0, steps = (today.m - current.m + 12) % 12; i < steps; i++) await step('month-next', 'age');
  current = await page.evaluate(() => ({ ...window.__ml.nav.params }));
  const days = await page.evaluate(() => { const p = window.__ml.nav.params; return new Date(p.y, p.m + 1, 0).getDate(); });
  for (let i = 0, steps = (today.d - current.d + days) % days; i < steps; i++) await step('day-next', 'age');
  ok(Number((await part('day'))?.text[0]) === today.d, 'day selector displays today for birthday greeting test');
}

async function checkGuestReactions() {
  const origin = await page.evaluate(() => ({ ...window.__ml.nav.params }));
  const reactions = () => page.evaluate(() => JSON.stringify(window.__ml.feedbackState.reactions));
  const before = await reactions();
  ok(await page.evaluate(() => window.__ml.state.account === 'guest' && window.__ml.nav.current === 'discovery-preview'), 'guest reaction regression starts on the actual signed-out Official preview');
  await step('discovery-heart', 'signin');
  ok(await reactions() === before, 'guest heart opens Sign In without mutating any reaction');
  await step('back', 'home');
  ok(await page.evaluate(() => window.__ml.state.account === 'guest') && await reactions() === before,
    'native Sign In Back after guest heart follows retained Home contract without signing in or changing reactions');
  // Explicit fixture setup between independent A/B cases, not a claim about Sign In Back.
  const restorePreviewFixture = async () => {
    await page.evaluate((p) => window.__ml.nav.go('discovery-preview', p), origin);
    await settle();
    ok(await screen() === 'discovery-preview' && await page.evaluate((p) => JSON.stringify(window.__ml.nav.params) === JSON.stringify(p), origin),
      'explicit navigation fixture restores original Official preview for the next independent case/journey');
  };
  await restorePreviewFixture();
  await step('discovery-emojis', 'playlist-reactions');
  await step('discovery-reaction-1', 'signin');
  ok(await reactions() === before, 'guest popup fire opens Sign In without mutating any reaction');
  await step('back', 'home');
  ok(await page.evaluate(() => window.__ml.state.account === 'guest') && await reactions() === before,
    'native Sign In Back after guest emoji follows retained Home contract with reaction store unchanged');
  await restorePreviewFixture();
}
// The same migrated statistics case runs in Default or its focused selection.
async function betweenStatsChoices() {
  // Each native choice changes the prior variant; finish at B like the old A→B cycle.
  for (const [option, title] of [['C', 'Effort'], ['A', 'Workout'], ['B', 'Streak & score']]) {
    await step(`stats-${option}`, 'between');
    ok((await part('between-panel'))?.text.includes(title), `native Demo statistics ${option} actually draws ${title}`);
  }
}
if (retiredOnly) {
  // Real cold links in a fresh context. Do not set calibration, force a route, or click a fixture.
  const retired = [
    'settings-theme', 'theme-swap', 'settings-comfort', 'settings-audio', 'settings-dev',
    'library', 'music-copyright', 'music-share', 'music-new', 'official', 'community',
    'community-warning', 'community-creator', 'community-create', 'discovery-search',
    'discovery-name', 'playlist-issue', 'discovery-alternatives',
    'home', 'search', 'playlist', 'options', 'settings', 'next-home', 'aqua', 'aqua-friends',
    'home-v2-search', 'home-v2-library', 'lobby', 'create', 'recordings', 'settings-workout',
    'settings-form', 'settings-form-recording', 'settings-form-feedback',
  ];
  const registered = await page.evaluate(() => window.__ml.screens);
  const stale = registered.filter(id => retired.includes(id) || /^(next-|aqua)/.test(id));
  ok(stale.length === 0, `no retired routes registered: ${JSON.stringify(stale)}`);
  ok(['home-v2', 'home-v2-preview', 'friends'].every(id => registered.includes(id)), 'shared Home, Preview and Friends remain registered');
  mkdirSync(shotsOut, { recursive: true });
  const sessionOnly = ['play', 'pause', 'pause-calibration', 'between', 'results', 'confirm'];
  ok(sessionOnly.every(id => registered.includes(id)), 'in-session workout and confirmation routes remain registered');
  for (const id of [...retired, 'home-v2-preview', ...sessionOnly]) {
    const link = new URL(url);
    link.searchParams.set('screen', id);
    link.searchParams.set('params', JSON.stringify(id === 'home-v2-preview' ? { id: 'discovery-old' } : { panel: 'library' }));
    await page.goto(link.href, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__mlReady === true && window.__ml.settled(), null, { timeout: 90000 });
    const result = await page.evaluate(() => ({ screen: window.__screen, visits: window.__screenLog,
      params: window.__ml.nav.params, setup: [...window.__ml.kit.items].some(i => i.key === 'setup-vr' && i.alive && !i.removing && !i.hidden && i.root.enabled && i.show > .9) }));
    const clean = result.screen === 'setup' && result.setup && result.visits.length > 0 && result.visits.every(route => route === 'setup') && !result.params.panel && !result.params.id;
    ok(clean, `cold ${id} → first-run setup without stale parameters ${JSON.stringify(result)}`);
    if (!clean || id === 'aqua-friends') await page.screenshot({ path: join(shotsOut, `retired-${id}.png`) });
  }
  // URL rejection must not break the same screens reached through a real workout.
  const homeLink = new URL(url);
  homeLink.searchParams.set('screen', 'home-v2');
  await page.goto(homeLink.href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__mlReady === true && window.__ml.settled());
  await step('v2-hero', 'home-v2-preview');
  await step('preview-workout-cta', 'play');
  await step('hud-pause', 'pause');
  await step('pause-exit', 'confirm');
  const question = await part('confirm-title');
  const explanation = await part('confirm-body');
  ok(question && !question.hidden && question.text.join(' ').includes('Exit this workout?'), 'Exit confirmation draws the workout question');
  ok(explanation && !explanation.hidden && explanation.text.join(' ').includes('Songs you did not play are not counted.'), 'Exit explains what counts toward Results');
  await page.screenshot({ path: join(shotsOut, 'workout-exit-confirm.png') });
  await step('confirm-no', 'pause');
  await step('pause-exit', 'confirm');
  await step('confirm-yes', 'results');
  await page.screenshot({ path: join(shotsOut, 'workout-exit-results.png') });
}
if (betweenOnly) {
  // Existing screenshot/E2E setup hook establishes a held interstitial, never selects a choice.
  await page.evaluate(() => window.__mlBetween({ paused: true, option: 'A' }));
  await settle();
  ok(await screen() === 'between', 'existing held between-song fixture is ready');
  await checkText();
  await betweenStatsChoices();
}
if (guestReactionOnly) {
  await page.evaluate(() => {
    window.__ml.state.account = 'guest'; window.__ml.state.calibrated = true; window.__ml.state.input = 'webcam';
    window.__ml.nav.go('discovery-preview', { id: 'discovery-official-2026-12', from: 'official', fromParams: { year: 2026, month: 11 } });
  });
  await settle(); await checkGuestReactions();
}
// Approved presentation change: Demo replaces the visible Test mode toggle. Mouse, touch and VR
// always select on a click (Quest 3 rule 6); Demo → Selection only lets the mouse simulate webcam
// wrists, the one input that holds to select. aria-pressed 'true' = Click (the default).
const testMode = {
  click: () => demoAction('interaction'),
  getAttribute: async () => String((await demoSelection()) === 'Selection · Click'),
};
if (!retiredOnly && !homeV2Only && !nextReleaseOnly && !betweenOnly && !discoveryOnly && !guestReactionOnly) {
console.log('Setup');
ok(await screen() === 'setup', 'opens on setup');
// Exercise the actual flat input path before the retained journeys. All gestures below are
// browser mouse/touch input; the scene hooks only locate targets and read camera/navigation.
async function targetPoint(name) {
  return page.evaluate((name) => {
    const it = [...window.__ml.kit.items].find((i) => i.key === name && i.alive && !i.removing);
    const r = it && window.__ml.menu.hands.targetsOnScreen()[it.id];
    return r ? { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 } : null;
  }, name);
}
async function emptyPoint(near = null) {
  // Match the shared helper's two real hit boundaries (targets and finite verb rays).
  return page.evaluate((near) => {
    const { menu } = window.__ml, { camera, pc } = menu.context;
    const canvas = menu.app.graphicsDevice.canvas, rect = canvas.getBoundingClientRect();
    const targets = Object.values(menu.hands.targetsOnScreen());
    const origin = camera.getPosition().clone(), direction = new pc.Vec3();
    const candidates = [];
    for (let y = 130; y < rect.height - 80; y += 30) for (let x = 80; x < rect.width - 80; x += 30) candidates.push({ x, y });
    if (near) candidates.sort((a, b) => Math.hypot(a.x - near.x, a.y - near.y) - Math.hypot(b.x - near.x, b.y - near.y));
    for (const p of candidates) {
      if (targets.some((r) => p.x >= r.left - 12 && p.x <= r.right + 12 && p.y >= r.top - 12 && p.y <= r.bottom + 12)) continue;
      camera.camera.screenToWorld(p.x, p.y, 1, direction); direction.sub(origin).normalize();
      if (!Number.isFinite(menu.verbs.nearestOnRay(origin, direction))) return { x: rect.left + p.x, y: rect.top + p.y };
    }
    return null;
  }, near);
}
const cameraAngles = () => page.evaluate(() => {
  const a = window.__ml.menu.context.camera.getLocalEulerAngles(); return [a.x, a.y, a.z];
});
const angleDistance = (a, b) => Math.max(...a.map((v, i) => Math.abs(((v - b[i] + 540) % 360) - 180)));
async function resetView() {
  const p = await emptyPoint();
  if (!p) { ok(false, 'empty scenery is available for physical double-click reset'); return; }
  await page.mouse.dblclick(p.x, p.y);
  await page.mouse.move(-10, -10); await settle();
}
console.log('Test mode and scenery look (physical input)');
await settle();
ok(!await page.locator('#demo').count(), 'no top-left Demo button');
ok(await testMode.getAttribute('aria-pressed') === 'true', 'Selection defaults to Click (mouse never holds)');
await checkOnboardingShell('camera', false, 'first-run choice before choosing');
await click('setup-webcam'); await settle();
ok(await screen() === 'setup' && await page.evaluate(() => window.__ml.state.input === 'webcam'), 'choosing Webcam selects it in place; Next proceeds');
await checkOnboardingShell('camera', true, 'first-run choice after choosing Webcam');
let inputTarget = await targetPoint('ob-next');
ok(Boolean(inputTarget), 'immediate-click regression uses the actual onboarding Next target');
if (inputTarget) {
  const before = await page.evaluate(() => window.__screenLog.length);
  await page.mouse.click(inputTarget.x, inputTarget.y);
  await page.mouse.move(2, 2); await page.mouse.move(-10, -10);
  // A click navigates within its own dispatch, not merely eventually.
  await page.waitForFunction((n) => window.__mlInputClicks.some((e) => e.trusted && e.button === 0 && e.logLength === n + 1), before, { timeout: 2000 }).catch(() => {});
  ok(await screen() === 'setup-webcam' && await page.evaluate((n) => window.__mlInputClicks.some((e) => e.trusted && e.button === 0
    && e.pointerType === 'mouse' && e.screen === 'setup-webcam' && e.logLength === n + 1 && e.elapsed < 200), before), 'short left click navigates immediately (< 200 ms, no hold)');
  await settle();
  ok(await page.evaluate((n) => JSON.stringify(window.__screenLog.slice(n)) === JSON.stringify(['setup-webcam']), before), 'one short click causes exactly one activation');
  await step('ob-back', 'setup');
}
const lookLog = await page.evaluate(() => window.__screenLog.length);
const initialAngles = await cameraAngles();
inputTarget = await targetPoint('ob-next');
const rightStart = await emptyPoint(inputTarget);
ok(Boolean(rightStart && inputTarget), 'right-drag starts in genuinely empty scenery beside a live UI target');
if (rightStart && inputTarget) {
  await page.mouse.move(rightStart.x, rightStart.y); await page.mouse.down({ button: 'right' });
  await page.mouse.move(rightStart.x + 12, rightStart.y, { steps: 3 });
  // Cross the currently projected UI, not a stale design-coordinate approximation.
  const crossing = await targetPoint('ob-next');
  ok(Boolean(crossing), 'right-drag crosses a currently projected Next target');
  if (crossing) await page.mouse.move(crossing.x, crossing.y, { steps: 6 });
  await page.mouse.up({ button: 'right' }); await page.mouse.move(-10, -10);
  ok(angleDistance(await cameraAngles(), initialAngles) > 0.2, 'actual right-mouse drag rotates the scene camera');
  await settle();
  ok(await screen() === 'setup' && await page.evaluate((n) => window.__screenLog.length === n, lookLog), 'right-drag across UI never selects it');
  await resetView();
  ok(angleDistance(await cameraAngles(), initialAngles) < 0.05, 'physical scenery double-click restores the initial camera');
}
const touch = await context.newCDPSession(page);
try {
  await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const sendTouch = (type, p) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] });
  const touchStart = await emptyPoint();
  ok(Boolean(touchStart), 'touch-drag starts in genuinely empty scenery');
  if (touchStart) {
    const before = await cameraAngles();
    await sendTouch('touchStart', touchStart);
    await sendTouch('touchMove', { x: touchStart.x + 70, y: touchStart.y + 25 });
    await sendTouch('touchEnd'); await page.waitForTimeout(100);
    ok(angleDistance(await cameraAngles(), before) > 0.2, 'empty-space touch drag rotates the actual camera');
    await settle();
    ok(await screen() === 'setup' && await page.evaluate((n) => window.__screenLog.length === n, lookLog), 'completed touch scenery drag causes no accidental activation');
    await resetView();
  }
  const cancelStart = await emptyPoint();
  ok(Boolean(cancelStart), 'canceled touch-drag has an empty-scene starting point');
  if (cancelStart) {
    await sendTouch('touchStart', cancelStart);
    await sendTouch('touchMove', { x: cancelStart.x + 45, y: cancelStart.y + 15 });
    await sendTouch('touchCancel'); await settle();
    ok(await screen() === 'setup' && await page.evaluate((n) => window.__screenLog.length === n, lookLog), 'canceled scenery drag never activates UI');
    const canceledAngles = await cameraAngles();
    await page.mouse.move(cancelStart.x + 90, cancelStart.y + 30);
    ok(angleDistance(await cameraAngles(), canceledAngles) < 0.05, 'ordinary mouse motion after touch cancel does not rotate the camera');
    await page.mouse.move(-10, -10); await resetView();
  }
  const tapTarget = await targetPoint('ob-next');
  ok(Boolean(tapTarget), 'touch tap uses the actual projected UI target after cancel');
  if (tapTarget) {
    const before = await cameraAngles(), log = await page.evaluate(() => window.__screenLog.length);
    await sendTouch('touchStart', tapTarget); await sendTouch('touchEnd');
    await page.waitForFunction((n) => window.__mlInputClicks.some((e) => e.trusted && e.pointerType === 'touch' && e.logLength === n + 1), log, { timeout: 2000 }).catch(() => {});
    ok(await screen() === 'setup-webcam' && await page.evaluate((n) => window.__mlInputClicks.some((e) => e.trusted && e.pointerType === 'touch'
      && e.screen === 'setup-webcam' && e.logLength === n + 1 && e.elapsed < 200), log), 'short touch tap immediately selects UI (< 200 ms, no hold) instead of starting scenery look');
    ok(angleDistance(await cameraAngles(), before) < 0.05, 'touch tap on UI leaves the camera unchanged');
    await settle();
    ok(await page.evaluate((n) => JSON.stringify(window.__screenLog.slice(n)) === JSON.stringify(['setup-webcam']), log), 'tap after canceled drag activates exactly once without inherited suppression');
    await step('ob-back', 'setup');
  }
} finally {
  await touch.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await touch.detach();
}
// Restore the default flat camera and input policy through product gestures before
// the retained 643 + 48 checks, rather than assigning camera or hands state.
await resetView();
ok(angleDistance(await cameraAngles(), initialAngles) < 0.05, 'default camera is restored before the retained journeys');
await testMode.click(); await page.mouse.move(-10, -10);
await testMode.click(); await page.mouse.move(-10, -10);
ok(await testMode.getAttribute('aria-pressed') === 'true', 'real Demo toggles restore Click selection before the retained journeys');

} // retained physical input checks (skipped only by --discovery-only)

// Focus flags never alter the default full old + new gate.
if (!retiredOnly && !homeV2Only && !nextReleaseOnly && !betweenOnly && !testModeOnly && !discoveryOnly && !guestReactionOnly) {
await settle(); await checkText();
console.log('Onboarding shell (first run)');
ok(await part('setup-signin') === null && await part('setup-switch') === null
  && !(await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden).flatMap(i => window.__mlDrawnText.get(i.canvas) || []))).some(t => /sign in|switch account/i.test(t)),
  'Sign In / Switch Account are absent from the Webcam/VR choice screen');
await step('ob-next', 'setup-webcam');
await checkOnboardingShell('camera', false, 'camera permission');
await step('mock-camera-blocked', 'setup-webcam');
ok((await part('camera-preview'))?.text.includes('The camera is blocked'), 'permission blocked shows recovery guidance');
await checkCeremonyForward('Try again', 'webcam permission blocked'); await step('ob-next', 'setup-webcam');
await checkCeremonyForward('Allow', 'webcam permission');
await watchCalibrationLock();
await allowToTpose('first run');
await checkText();
await checkOnboardingShell('calibrate', false, 'calibration before lock');
await checkCalibrationLock('first-run calibration');
await checkOnboardingShell('calibrate', true, 'calibration after lock');
await finishFirstRunOnboarding('home', 'first run');
ok(await page.evaluate(() => window.__ml.state.account === 'guest' && window.__ml.state.calibrated && window.__ml.state.input === 'webcam'), 'first run with no account finishes as a guest at Home');

console.log('Home (guest)');
const guestChip = await part('account-chip');
ok(guestChip?.text.includes('Guest Athlete') && !guestChip.interactive, 'guest chip says Guest Athlete and is noninteractive');
await checkHome(false);
await checkLockedHomeCard('recommended', 'guest');
await guestSignin();
await step('back', 'home');
ok(await page.evaluate(() => window.__ml.state.input === 'webcam' && window.__ml.state.calibrated), 'sign-in Back returns to Home only after real webcam setup and calibration');
await guestSignin();
await returningSignin('hosted', 'account');
await step('back', 'home');
await signout();
// Sign-in no longer appears on the choice screen: after calibration it starts from the main menu.
await guestSignin();
await returningSignin('code', 'account');
await step('back', 'home'); await signout();
await guestSignin();
await step('signin-account-path', 'signin');
ok((await part('signin-flat'))?.label === 'Continue to sign up', 'new hosted path offers sign up');
await step('signin-flat', 'handle');
await handleAndAvatar();
await checkSignupBirthday('hosted signup Birthday');
await step('ob-next', 'birthday-hello'); await checkHappyBirthday();
await step('ob-next', 'country');
// Signup country: onboarding panel title only, locale default, native field filter and radio selection.
ok((await obTitle()) === 'Where do you live?' && await part('heading') === null && await part('country-continue') === null, 'country step asks only "Where do you live?" inside the onboarding panel');
await checkOnboardingShell('country', true, 'hosted signup Country');
const localeRegion = await page.evaluate(() => { try { return new Intl.Locale(navigator.language).maximize().region; } catch { return null; } });
const countryRows = () => page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && /^country-row-\d+$/.test(i.key))
  .sort((a, b) => a.y - b.y).map(i => (window.__mlDrawnText.get(i.canvas) || []).join(' ')));
const preselected = await page.evaluate(() => window.__ml.nav.params.code);
const expectedName = await page.evaluate(code => ({ US: 'United States', CA: 'Canada', GB: 'United Kingdom' })[code] ?? null, preselected);
ok(preselected === (localeRegion || 'US') && (await countryRows()).some(t => !expectedName || t.includes(expectedName)), `country is preselected from the device locale and scrolled into view: ${preselected} (${localeRegion})`);
const unfiltered = await countryRows();
await click('country-field'); await page.keyboard.insertText('Can'); await page.keyboard.press('Enter'); await settle();
const filtered = await countryRows();
ok(await page.evaluate(() => window.__ml.nav.params.query) === 'Can' && filtered[0]?.includes('Canada') && filtered.every(t => /can/i.test(t))
  && unfiltered.some(t => !/can/i.test(t)), `native country field narrows rows to matches with Canada first: ${JSON.stringify({ unfiltered, filtered })}`);
await click('country-row-0'); await settle();
ok(await page.evaluate(() => window.__ml.nav.params.code) === 'CA', 'selecting a country row selects only that country');
await step('ob-next', 'multiplayer-options');
ok(await page.evaluate(() => window.__ml.state.country?.code === 'CA' && window.__ml.state.country?.name === 'Canada'), 'Next saves the selected country before Multiplayer Options');
await finishSignupMultiplayer('weekly-goal', 'hosted signup');
await step('weekly-goal-3', 'weekly-goal'); await step('weekly-goal-save', 'account');
ok(await page.evaluate(() => window.__ml.state.account === 'free' && window.__ml.state.calibrated), 'new hosted signup after calibration completes Handle→Avatar→Birthday and returns to its Account origin');
await step('back', 'home'); await signout();
await guestSignin();
await step('signin-account-path', 'signin');
await step('signin-flat', 'handle');
await step('ob-back', 'home');
ok(await page.evaluate(() => window.__ml.state.account === 'guest'), 'canceling hosted signup restores guest Home');
// A real under-13 registration attempt must stop before weekly-goal onboarding.
await guestSignin(); await step('signin-account-path', 'signin');
await step('signin-flat', 'handle'); await handleAndAvatar();
await birthdayYear(await page.evaluate(() => new Date().getFullYear() - 10));
await step('ob-next', 'birthday-hello'); await checkHappyBirthday();
const under13Before = await page.evaluate(() => ({ log: window.__screenLog.length, birthday: JSON.stringify(window.__ml.state.birthday), goal: window.__ml.weeklyGoalState.days }));
// Dec 5 child accounts: under 13 continues to the same Country step, then Ask a parent (US/CA/GB/EU).
await step('ob-next', 'country');
await click('country-field'); await page.keyboard.insertText('United States'); await page.keyboard.press('Enter'); await settle();
await click('country-row-0'); await settle();
await step('ob-next', 'u13-parent');
ok((await obTitle()).startsWith('Ask a parent') && await part('multiplayer-presence') === null && await part('weekly-goal-save') === null
  && await page.evaluate(() => window.__ml.state.account === 'guest'), 'under-13 Confirm continues to Country then Ask a parent as a guest, not Multiplayer or weekly goal');
ok(await page.evaluate(before => !window.__screenLog.slice(before.log).includes('weekly-goal') && window.__ml.weeklyGoalState.days === before.goal, under13Before),
  'under-13 signup does not enter or change the weekly goal');
await step('u13-guest', 'home');
ok(await page.evaluate(() => window.__ml.state.account === 'guest' && window.__ml.state.calibrated), 'native under-13 Play as guest returns to guest Home');
const lockedSearch = await page.evaluate(() => {
  const it = [...window.__ml.kit.items].find((i) => i.key === 'search' && i.alive && !i.removing);
  const r = it && window.__ml.menu.hands.targetsOnScreen()[it.id];
  return r ? { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 } : null;
});
ok(Boolean(lockedSearch), 'locked Search has a real projected target');
if (lockedSearch) {
  await page.mouse.move(lockedSearch.x, lockedSearch.y);
  await page.waitForTimeout(150);
  ok(await normalHeader(), 'mouse hover without a click does not open Premium');
  await page.mouse.move(-10, -10);
}
await click('search'); await settle();
ok(await hasToast() && await screen() === 'home', 'clicking crowned Search replaces the header with "Part of AeroBeat Premium" without navigating');
await waitForHeader();
await testMode.click(); await page.mouse.move(-10, -10);
ok(await testMode.getAttribute('aria-pressed') === 'false', 'Demo → Selection switches the mouse to simulated webcam wrists (hold path)');
if (lockedSearch) {
  await page.mouse.click(lockedSearch.x, lockedSearch.y);
  await page.mouse.move(2, 2); await page.mouse.move(-10, -10);
  ok(await normalHeader(), 'simulated webcam suppresses an actual short native click');
  await page.mouse.move(lockedSearch.x, lockedSearch.y);
  await page.waitForTimeout(150);
  ok(await normalHeader(), 'simulated webcam hover alone does not select before the hold completes');
  await page.mouse.move(-10, -10); await page.waitForTimeout(100);
  await page.mouse.move(lockedSearch.x, lockedSearch.y);
  await page.waitForTimeout(1000);
  await page.mouse.move(-10, -10); await settle();
  ok(await normalHeader() && await screen() === 'home', 'a completed webcam hold neither shows a pointer-only Premium notice nor enters Search');
}
await testMode.click(); await page.mouse.move(-10, -10);
ok(await testMode.getAttribute('aria-pressed') === 'true', 'Selection toggles back to Click after the webcam hold regression');
await click('search'); await settle();
ok(await hasToast(), 'a second click shows the Premium toast again');
await waitForHeader();
// The toast has no Upgrade button. Set up the separate guest upgrade journey directly.
await page.evaluate(() => window.__ml.nav.go('upgrade')); await settle();
ok(await screen() === 'upgrade', 'guest upgrade screen is available independently of the toast');
await step('upgrade-signin', 'signin');
await returningSignin('code', 'upgrade');
await step('back', 'home');
await signout();
await step('daily', 'playlist');
await checkThemeColour();
const plBuilds = await page.evaluate(() => window.__screenLog.length);
await step('mode-boxing', 'playlist');
ok(await page.evaluate(() => window.__ml.state.prefs.mode === 'boxing'), 'Boxing remembered per athlete');
ok(await page.evaluate((n) => window.__screenLog.length === n, plBuilds), 'Flow/Boxing redraws only its panel');
await step('options', 'options');
ok((await part('opt-difficulty'))?.locked === true && (await part('opt-difficulty'))?.text.includes('Automatic'), 'guest difficulty defaults to Automatic; fixed levels are Premium-locked');
await click('opt-difficulty'); await settle();
ok(await hasToast() && await page.evaluate(() => window.__ml.state.prefs.options.difficulty === 'auto'), 'locked fixed difficulty opens Premium without changing Automatic');
await waitForHeader();
await step('opt-seated', 'options');
await step('opt-done', 'playlist');
await step('back', 'home');
await step('daily', 'playlist');
ok(await page.evaluate(() => [...window.__ml.kit.items].find((i) => i.key === 'mode-boxing' && i.alive && !i.removing)?.accent === true), 'next playlist opens with Boxing preselected');
await step('songs-down', 'playlist');

console.log('Play, pause, results');
await step('play', 'play');
await page.waitForTimeout(800);
await step('hud-pause', 'pause');
const pauseRows = () => page.evaluate(() => [...window.__ml.kit.items].filter((i) => i.alive && !i.removing && /^jump-\d+$/.test(i.key ?? '')).map((i) => i.key).sort());
ok(JSON.stringify(await pauseRows()) === JSON.stringify(['jump-0', 'jump-1', 'jump-2', 'jump-3', 'jump-4']), 'pause initially shows five taller song rows including jump-3');
ok((await part('pause-up'))?.disabled === true && (await part('pause-down'))?.disabled === false, 'long-playlist Up starts disabled and Down enabled');
await step('pause-down', 'pause');
ok(Boolean(await part('jump-5')) && await part('jump-0') === null && (await pauseRows()).length === 5, 'Down pages to the next five songs');
await step('pause-up', 'pause');
ok(Boolean(await part('jump-0') && await part('jump-3')) && (await part('pause-up'))?.disabled === true, 'Up restores the first page and stops at its boundary');
await step('rewind', 'pause');
await step('jump-3', 'confirm');
await step('confirm-yes', 'pause');
await step('pause-resume', 'play');
await songEndsBetween();
await betweenStatsChoices();
await step('between-pause', 'between');
await step('between-next', 'play');
await step('hud-pause', 'pause');
await step('pause-quit', 'confirm');
await step('confirm-yes', 'results');
ok(await page.evaluate(() => window.__ml.kit.items.size > 0 && window.__screenLog.includes('results')), 'results shown');
await step('results-home', 'home');

console.log('Sign in (device code), birthday, cancellation, handle');
await guestSignin(); await codeApproved();
await checkSignupBirthday('device-code signup Birthday');
ok(await page.evaluate(() => { const w = ['month', 'year', 'day'].map(k => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === k)?.w); const x = ['month-prev', 'year-prev', 'day-prev', 'month-next', 'year-next', 'day-next'].map(k => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === k)?.x); return w.every(v => v === w[0]) && x.slice(0, 3).every(v => v === x[0]) && x.slice(3).every(v => v === x[3]); }), 'Year, Month and Day pickers are equal width with aligned chevrons (Derrick 20:56)');
const initialYear = Number((await part('year'))?.text[0]);
ok(Number.isInteger(initialYear) && initialYear > 1900, 'birthday editor renders an initial year');
for (const [name, delta] of [['year-dec', -10], ['year-prev', -11], ['year-next', -10], ['year-inc', 0]]) {
  await step(name, 'age');
  ok(Number((await part('year'))?.text[0]) === initialYear + delta, `${name} changes the displayed year by the expected amount`);
}
const years = await Promise.all(['year-dec', 'year-prev', 'year', 'year-next', 'year-inc'].map((name) => page.evaluate((n) =>
  [...window.__ml.kit.items].find((i) => i.key === n && i.alive && !i.removing)?.x, name)));
ok(years.every((x, i) => Number.isFinite(x) && (!i || x > years[i - 1])), 'birthday year controls run prev10 / prev / year / next / next10');
await birthdayYear(2000);
const birthMonth = await page.evaluate(() => window.__ml.nav.params.m);
for (let i = 0; i < birthMonth; i++) await step('month-prev', 'age');
const birthDay = Number((await part('day'))?.text[0]);
for (let i = 0; i < birthDay; i++) await step('day-prev', 'age');
ok(Number((await part('day'))?.text[0]) === 31, 'January day selector wraps back to31');
await step('month-next', 'age');
ok(Number((await part('day'))?.text[0]) === 29, 'January31 clamps to February29 in leap year2000');
await birthdayYear(1900);
ok(Number((await part('day'))?.text[0]) === 28, 'year change clamps February29 to28 in non-leap century1900');
await birthdayYear(2000);
await step('day-next', 'age');
ok(Number((await part('day'))?.text[0]) === 29, 'leap century2000 allows February29');
await step('year-prev', 'age');
ok(Number((await part('day'))?.text[0]) === 28, 'year change clamps February29 to28 in1999');
await birthdayYear(await page.evaluate(() => new Date().getFullYear() - 10));
await step('ob-next', 'birthday-hello'); await checkHappyBirthday();
await step('ob-back', 'age');
ok(Boolean(await part('year')) && (await part('year-next'))?.interactive, 'Happy Birthday Back returns to the editable birthday picker');
await checkOnboardingShell('birthday', true, 'Birthday after Happy Birthday Back (Next enabled)');
await step('ob-back', 'home');
ok(await page.evaluate(() => window.__ml.state.account === 'guest'), 'birthday Back resets account creation to guest');
await guestSignin(); await codeApproved();
await birthdayYear(await page.evaluate(() => new Date().getFullYear() - 10));
await step('ob-next', 'birthday-hello'); await checkHappyBirthday();
await step('ob-back', 'age'); await step('ob-back', 'home');
ok(await page.evaluate(() => window.__ml.state.account === 'guest'), 'Happy Birthday Back then Birthday Back cancels account creation and resets guest');
await guestSignin(); await codeApproved(false);
await step('ob-back', 'home');
ok(await page.evaluate(() => window.__ml.state.account === 'guest'), 'handle Back resets account creation to guest');
await guestSignin(); await codeApproved(false);
await step('suggest-0', 'handle');
await step('ob-next', 'avatar');
await step('ob-back', 'home');
ok(await page.evaluate(() => window.__ml.state.account === 'guest'), 'avatar Back resets account creation to guest');
await guestSignin(); await codeApproved();
await birthdayToday();
const selectedBirthday = await page.evaluate(() => { const p = window.__ml.nav.params; return { m: p.m, d: p.d, y: p.y }; });
await step('ob-next', 'birthday-hello'); await checkHappyBirthday();
await step('ob-next', 'country');
await step('ob-back', 'age');
ok(await page.evaluate(b => ['m', 'd', 'y'].every(k => window.__ml.nav.params[k] === b[k]), selectedBirthday), 'Country Back returns to Birthday with the chosen date');
await step('ob-next', 'birthday-hello'); await step('ob-next', 'country');
await step('ob-next', 'multiplayer-options');
await finishSignupMultiplayer('weekly-goal', 'device-code signup');
await step('weekly-goal-3', 'weekly-goal'); await step('weekly-goal-save', 'account');
ok(await page.evaluate((birthday) => ['m', 'd', 'y'].every((k) => window.__ml.state.birthday?.[k] === birthday[k]), selectedBirthday), 'Confirm saves the full selected month/day/year');
ok(await page.evaluate(() => window.__ml.state.account === 'free' && window.__ml.state.handle.startsWith('glass_kitex#') && window.__ml.state.avatar === 'leaf'), 'new Handle→Avatar→Birthday signup returns signed-in to its Account origin');
await step('back', 'home');
await checkHome(true);
await checkLockedHomeCard('popular', 'free athlete');
ok((await part('account-chip'))?.interactive === true, 'signed-in account chip is the Account entry');
await step('account-chip', 'account');
ok(Boolean(await part('account-progress')), 'detailed progress lives in Account');
await step('account-birthday', 'age');
await step('day-next', 'age');
await step('back', 'account');
ok(await page.evaluate(() => window.__ml.state.account === 'free'), 'canceling an existing athlete birthday edit keeps the signed-in account');
// Saving an eligible birthday edit skips new-account weekly-goal onboarding.
await step('account-birthday', 'age');
await birthdayYear(await page.evaluate(() => new Date().getFullYear() - 25));
await step('day-next', 'age');
const editedBirthday = await page.evaluate(() => { const p = window.__ml.nav.params; return { m: p.m, d: p.d, y: p.y }; });
const ageEditBefore = await page.evaluate(() => ({ log: window.__screenLog.length, goal: window.__ml.weeklyGoalState.days }));
await step('age-save', 'account');
ok(await part('age-confirm-card') === null, 'birthday edit Save commits with no separate confirm step');
ok(await page.evaluate(birthday => ['m', 'd', 'y'].every(k => window.__ml.state.birthday?.[k] === birthday[k])
  && window.__ml.state.account === 'free', editedBirthday), 'eligible birthday-edit Confirm persists the edited full DOB and signed-in account');
ok(await page.evaluate(before => !window.__screenLog.slice(before.log).includes('weekly-goal')
  && window.__ml.weeklyGoalState.days === before.goal, ageEditBefore), 'eligible birthday-edit Confirm returns directly to Account without entering or changing weekly goal');
await step('back', 'home');

console.log('My Music (free): Library opens on Shared with me, the rest crowned');
await step('library', 'library');
ok(await page.evaluate(() => { const live = (n) => [...window.__ml.kit.items].find((i) => i.key === n && i.alive && !i.removing);
  return live('music-tab-shared')?.accent === true && ['songs', 'add', 'playlists'].every((t) => live('music-tab-' + t)?.locked === true) && !live('music-tab-shared').locked; }),
  'free: Shared with me is open; Songs, Add song and My playlists are crowned');
await click('music-tab-songs'); await settle();
ok(await screen() === 'library' && await hasToast(), 'free: a crowned tab shows the Premium toast without leaving Library');
await waitForHeader();
await playlistPreview('music-shared-0', 'shared-1', 'shared');
await step('back', 'library');
ok(await page.evaluate(() => window.__ml.nav.params.tab === 'shared'), 'shared preview Back returns to Shared with me');
await playlistPreview('music-shared-play-0', 'shared-1', 'shared');
await step('play', 'play');
ok(await page.evaluate(() => window.__ml.state.account === 'free'), 'free athlete explicitly starts a friend playlist from preview');
await step('hud-pause', 'pause');
await step('pause-quit', 'confirm');
await step('confirm-yes', 'results');
await step('results-home', 'home');

console.log('Settings, theme picker, upgrade in VR, friends');
await step('strip-settings', 'settings');
await step('settings-theme', 'settings-theme');
await step('back', 'settings');
await step('settings-comfort', 'settings-comfort');
const comfortBuilds = await page.evaluate(() => window.__screenLog.length);
await step('comfort-reduced', 'settings-comfort');
ok(await page.evaluate((n) => window.__screenLog.length === n, comfortBuilds), 'a toggle redraws only its row');
await step('back', 'settings');
await step('back', 'home');
await step('account-chip', 'account');
await step('account-subscription', 'upgrade');
await step('upgrade-vr', 'upgrade');
await step('pay-send-link', 'upgrade');
await step('mock-paid-on-phone', 'upgrade-done');
ok(await page.evaluate(() => window.__ml.state.account === 'premium'), 'tier is Premium after payment');
await step('upgrade-home', 'home');
await checkHome(true);
await checkPaidHomePreviews();
await step('strip-settings', 'settings');
await step('settings-theme', 'settings-theme');
const themeLogStart = await page.evaluate(() => window.__screenLog.length);
await click('theme-winter-holidays');
await page.waitForFunction((start) => window.__screen === 'settings-theme' && window.__screenLog.slice(start).includes('theme-swap'), themeLogStart, { timeout: 15000 }).catch(() => {});
await settle();
ok(await page.evaluate((start) => window.__screenLog.slice(start).includes('theme-swap'), themeLogStart), 'theme selection navigates through theme-swap');
ok(await screen() === 'settings-theme', 'theme swap returns to the picker');
await checkText();
await step('back', 'settings');
await step('back', 'home');
await step('account-chip', 'account');
await step('account-friends', 'friends');
await step('friends-add', 'friends');
await step('kp-2', 'friends');
await step('friends-you', 'friends');
await step('friends-activity', 'friends');
await step('friends-code', 'friends');
await step('friends-invite', 'invite');

console.log('My Music (Premium)');
await step('back', 'friends');
await step('back', 'account');
await step('back', 'home');
await step('library', 'library');
ok(await page.evaluate(() => [...window.__ml.kit.items].find((i) => i.key === 'music-tab-songs' && i.alive && !i.removing)?.accent === true), 'Premium: Library opens on Songs');
ok(await page.evaluate(() => (window.__mlOverflow ?? []).length >= 0 && [...window.__ml.kit.items].some((i) => i.key === 'music-counter' && i.alive && !i.removing)), 'song counter shown ("212 of 500 songs")');
await step('music-songs-more', 'library');
ok(await page.evaluate(() => window.__ml.nav.params.page === 1), 'More pages the song list');
await step('music-songs-up', 'library');
await step('music-learn-3', 'music-copyright');
await step('back', 'library');
await step('music-row-1', 'library');
await step('music-song-play', 'play');
await step('hud-pause', 'pause');
ok(await part('pause-up') === null && await part('pause-down') === null && (await pauseRows()).length === 1, 'single-song pause has no paging controls');
await step('pause-quit', 'confirm');
await step('confirm-yes', 'results');
await step('results-home', 'home');
await step('library', 'library');
await step('music-tab-add', 'library');
await click('music-add-open');
await page.waitForSelector('#music-add', { timeout: 5000 }).catch(() => {});
const addDisabled = () => page.evaluate(() => document.getElementById('music-add-submit')?.disabled);
ok(await page.evaluate(() => document.querySelector('#music-file')?.accept === 'audio/*'), 'add form: audio file input');
ok(await addDisabled() === true, 'add form: Add is disabled before anything is chosen');
await page.fill('#music-link', 'https://www.youtube.com/watch?v=example');
await page.fill('#music-title', 'Harbour Run');
ok(await addDisabled() === true, 'add form: Add stays disabled until the rights box is ticked');
await page.check('#music-rights');
ok(await addDisabled() === false, 'add form: ticking "I have the rights to upload this" enables Add');
const formOpen = await page.evaluate(() => document.querySelectorAll('#music-add').length === 1);
await page.click('#music-add-submit');
await settle();
ok(await page.evaluate(() => !document.getElementById('music-add') && window.__screen === 'library' && window.__ml.nav.params.tab === 'songs'), 'Add closes the form and shows Songs');
ok(formOpen, 'Choose file / Paste link opened the form');
await step('music-tab-playlists', 'library');
await playlistPreview('music-pl-1', 'mine-2', 'playlists');
const themeBefore = await page.evaluate(() => window.__ml.state.prefs.useTheme);
await checkThemeColour();
await step('theme-toggle', 'playlist');
ok(await page.evaluate(() => window.__ml.state.prefs.useTheme) === !themeBefore, 'Premium Use Theme changes the actual On/Off preference');
await checkThemeColour();
await step('theme-toggle', 'playlist');
ok(await page.evaluate(() => window.__ml.state.prefs.useTheme) === themeBefore, 'Use Theme returns to its prior preference');
await checkThemeColour();
await step('options', 'options');
ok((await part('opt-difficulty'))?.locked === false && (await part('opt-difficulty'))?.text.includes('Automatic'), 'Premium difficulty also starts Automatic');
await step('opt-difficulty', 'options');
ok((await part('opt-difficulty'))?.text.includes('Level 1'), 'Premium can select a fixed difficulty level');
for (let i = 0; i < 5; i++) await step('opt-difficulty', 'options');
ok((await part('opt-difficulty'))?.text.includes('Automatic'), 'fixed difficulty levels cycle back to Automatic');
await step('opt-difficulty', 'options');
ok((await part('opt-difficulty'))?.text.includes('Level 1'), 'select Fixed1 through Options before the workout');
await step('opt-done', 'playlist');
ok(await page.evaluate(() => window.__ml.nav.params.id === 'mine-2' && window.__ml.nav.params.from === 'library'
  && window.__ml.nav.params.fromParams?.pl === 'mine-2'), 'Options round trip preserves own playlist and My Music return destination');
await step('back', 'library');
ok(await page.evaluate(() => window.__ml.nav.params.tab === 'playlists' && window.__ml.nav.params.pl === 'mine-2'), 'own preview Back restores My playlists and its selection');
await playlistPreview('music-pl-play', 'mine-2', 'playlists');
await step('play', 'play');
await checkHudLevel(1, 0);
await songEndsBetween();
await step('between-next', 'play');
await checkHudLevel(1, 1);
await step('hud-pause', 'pause');
await step('pause-quit', 'confirm');
await step('confirm-yes', 'results');
await step('results-home', 'home');
await step('library', 'library');
await step('music-tab-playlists', 'library');
await step('music-pl-share', 'music-share');
await step('share-friend-0', 'music-share');
await step('share-done', 'library');
await step('music-pl-new', 'music-new');
await step('key-r', 'music-new');
await step('key-u', 'music-new');
await step('key-n', 'music-new');
await step('music-new-create', 'library');
ok(await page.evaluate(() => window.__ml.nav.params.tab === 'playlists' && String(window.__ml.nav.params.pl).startsWith('mine-')), 'new playlist created and selected');
await step('music-tab-shared', 'library');
await playlistPreview('music-shared-play-1', 'shared-2', 'shared');
await step('play', 'play');
} // full retained journeys

if (!retiredOnly && !homeV2Only && !nextReleaseOnly && !betweenOnly && !testModeOnly && !guestReactionOnly) {
console.log('Official / Community discovery (physical native targets)');
if (discoveryOnly) {
  await step('setup-webcam', 'setup'); await step('ob-next', 'setup-webcam');
  await watchCalibrationLock();
  await allowToTpose('focused discovery');
  await checkCalibrationLock('focused discovery calibration');
  await finishFirstRunOnboarding('home', 'focused discovery');
  ok(await screen() === 'home', 'focused discovery reaches Home through genuine setup/calibration/onboarding');
} else {
  // The retained suite ends in a real workout. Retire it normally, never patch navigation/state.
  await step('hud-pause', 'pause');
  await step('pause-quit', 'confirm');
  await step('confirm-yes', 'results');
  await step('results-home', 'home');
  await signout();
}
// Regression for the observed generic-route Community bypass. These direct-route fixtures
// call the real canonical navigation boundary, never a screen builder or assigned handler.
const gateSourceState = await page.evaluate(() => ({ account: window.__ml.state.account,
  acceptedWarning: window.__ml.discoveryState.acceptedWarning, route: window.__ml.nav.current, params: { ...window.__ml.nav.params } }));
try {
  for (const account of ['guest', 'free']) for (const route of ['playlist', 'options', 'play', 'discovery-preview', 'playlist-reactions', 'playlist-issue']) {
    for (const spoof of [false, true]) {
      const immediate = await page.evaluate(([account, route, spoof]) => {
        const { state, discoveryState, nav, kit } = window.__ml;
        state.account = account; discoveryState.acceptedWarning = false;
        const start = window.__screenLog.length;
        nav.go(route, { id: 'discovery-community-1', ...(spoof ? { previewRoute: 'playlist', from: 'official', fromParams: { year: 2026, month: 11 } } : {}) });
        return { current: nav.current, log: window.__screenLog.slice(start), exposed: [...kit.items]
          .filter((it) => it.alive && !it.removing && (['songs', 'play', 'hud-panel', 'hud-pause', 'discovery-heart', 'discovery-issue-0', 'discovery-reaction-0'].includes(it.key) || String(it.key).startsWith('opt-')))
          .map((it) => it.key) };
      }, [account, route, spoof]);
      ok(immediate.current === 'community' && immediate.log.length > 0 && immediate.log.every((s) => s === 'community') && immediate.exposed.length === 0,
        `${account} direct ${route}${spoof ? ' with previewRoute/origin spoof' : ''} is gated before any Community song/options/reaction/gameplay build: ${JSON.stringify(immediate)}`);
      await settle();
      ok(await screen() === 'community' && await part('songs') === null && await part('hud-panel') === null && await part('play') === null
        && await page.evaluate(() => !window.__ml.discoveryState.acceptedWarning), `${account} direct ${route}${spoof ? ' spoof' : ''} remains gated after settling; no Community songs, Play or warning acceptance`);
    }
  }
  const premiumGate = await page.evaluate(() => {
    const { state, discoveryState, nav, kit } = window.__ml;
    state.account = 'premium'; discoveryState.acceptedWarning = false;
    const start = window.__screenLog.length;
    nav.go('playlist', { id: 'discovery-community-1', previewRoute: 'playlist', from: 'official', fromParams: { year: 2026, month: 11 } });
    return { route: nav.current, next: nav.params.next, id: nav.params.nextParams?.id,
      log: window.__screenLog.slice(start), exposed: [...kit.items].some((it) => it.alive && !it.removing && ['songs', 'play', 'hud-panel'].includes(it.key)) };
  });
  ok(premiumGate.route === 'community-warning' && premiumGate.next === 'discovery-preview' && premiumGate.id === 'discovery-community-1'
    && premiumGate.log.every((s) => s === 'community-warning') && !premiumGate.exposed,
    'Premium unaccepted generic playlist is warned before rendering and its continuation is canonical discovery-preview');
  await settle();
  await step('discovery-warning-continue', 'discovery-preview');
  ok(await page.evaluate(() => window.__ml.discoveryState.acceptedWarning && window.__ml.nav.params.id === 'discovery-community-1')
    && Boolean(await part('songs') && await part('play')), 'genuine warning Continue accepts once and opens the requested Community discovery preview');
} finally {
  await page.evaluate((saved) => {
    window.__ml.state.account = saved.account;
    window.__ml.discoveryState.acceptedWarning = saved.acceptedWarning;
    window.__ml.nav.go(saved.route, saved.params);
    window.__ml.state.chrome.rebuild();
  }, gateSourceState);
  await settle();
}
ok(await page.evaluate((saved) => window.__ml.state.account === saved.account && window.__ml.discoveryState.acceptedWarning === saved.acceptedWarning
  && window.__ml.nav.current === saved.route && JSON.stringify(window.__ml.nav.params) === JSON.stringify(saved.params), gateSourceState),
  'direct-route regression restores source account, warning state and navigation before the existing discovery journeys');
const params = () => page.evaluate(() => ({ ...window.__ml.nav.params }));
const savedIds = () => page.evaluate(() => [...window.__ml.discoveryState.saved].sort());
const reaction = () => page.evaluate(() => {
  const key = `${window.__ml.state.handle}:${window.__ml.nav.params.id}`;
  return { key, value: window.__ml.feedbackState.reactions[key] ?? null,
    highlighted: [...window.__ml.kit.items].filter((i) => i.alive && !i.removing && /^discovery-reaction-\d+$/.test(i.key ?? '') && i.accent).length };
});
async function lockedCommunity(tier) {
  await click('discovery-community'); await settle();
  ok(await hasToast() && !['community-warning', 'community-create', 'discovery-preview'].includes(await screen()), `${tier} Community entry uses native Premium feedback, not browse/create/preview`);
  ok(await page.evaluate(() => !window.__ml.discoveryState.acceptedWarning), `${tier} cannot accept the Community warning`);
  await waitForHeader();
}
await lockedCommunity('guest');
await step('discovery-official', 'official');
ok((await part('discovery-year'))?.text.join(' ').includes('2026'), 'Official opens its rendered 2026 year header');
for (let m = 1; m <= 12; m++) ok(Boolean(await part('discovery-month-' + m)), `Official calendar has month ${m}`);
await step('discovery-year-prev', 'official');
ok((await params()).year === 2025, 'Previous changes the selected calendar year');
await step('discovery-year-next', 'official');
await step('discovery-month-1', 'official');
await step('discovery-row-0', 'discovery-preview');
ok((await params()).id === 'discovery-official-2026-01', 'calendar month opens the matching real playlist, not a fallback');
ok(Boolean(await part('play') && await part('theme-toggle')), 'discovery preview reuses explicit Play and Use Theme');
await step('back', 'official');
ok((await params()).month === 0 && (await params()).year === 2026, 'preview Back preserves calendar month/year');
await step('discovery-month-12', 'official');
const officialSaved = await savedIds();
await step('discovery-favourite-0', 'official');
ok(JSON.stringify(await savedIds()) !== JSON.stringify(officialSaved), 'Official Favourite updates the shared saved Set');
await step('discovery-favourite-0', 'official');
ok(JSON.stringify(await savedIds()) === JSON.stringify(officialSaved), 'Official Favourite toggles back without a duplicate bookmark');
await step('discovery-official-favourites', 'official');
ok(Boolean(await part('discovery-row-0')), 'Official favourites contains the seeded saved playlist');
await step('discovery-official-replay', 'official');
await step('discovery-row-0', 'discovery-preview');
ok(await page.evaluate(() => window.__ml.discoveryState.replay.has(window.__ml.nav.params.id)), 'Replay opens a playlist in the actual replay Set');
await step('back', 'official');
await step('discovery-official-month', 'official');
await step('discovery-search', 'discovery-search');
// Search actual catalogue artist and song text using the existing world keyboard.
const searchTerms = await page.evaluate(() => {
  const p = window.__ml.discoveryPlaylists.find((p) => p.id === 'discovery-official-2026-12');
  return [p.songs[0].artist, p.songs[0].title].map((s) => s.toLowerCase().match(/[a-z]+/)[0]);
});
for (const [i, term] of searchTerms.entries()) {
  if (i) await step('discovery-search', 'discovery-search');
  await step('discovery-search-clear', 'discovery-search');
  for (const key of term) await click('key-' + key);
  await step('discovery-search-submit', 'official');
  ok((await params()).q === term && Boolean(await part('discovery-row-0')), `${i ? 'song' : 'artist'} keyboard search returns actual matching catalogue rows`);
  ok((await part('discovery-row-0'))?.text.join(' ').toLowerCase().includes(term), 'search result renders matching song/artist text');
}
await step('discovery-reset', 'official');
await step('discovery-back', 'home');
await guestSignin(); await returningSignin('hosted', 'account'); await step('back', 'home');
await lockedCommunity('free athlete');
await step('account-chip', 'account');
await step('account-subscription', 'upgrade');
await step('upgrade-vr', 'upgrade'); await step('pay-send-link', 'upgrade');
await step('mock-paid-on-phone', 'upgrade-done'); await step('upgrade-home', 'home');
await step('discovery-community', 'community-warning');
ok((await part('discovery-warning'))?.text.join(' ').includes('unmoderated'), 'first Premium entry clearly warns about unmoderated content');
await step('discovery-warning-continue', 'community');
ok(await page.evaluate(() => window.__ml.discoveryState.acceptedWarning), 'Continue records first-use warning acceptance');
await step('discovery-back', 'home'); await step('discovery-community', 'community');
ok(await screen() === 'community', 'subsequent Community entry does not repeat the accepted warning');
for (const tab of ['new', 'saved', 'trending']) {
  await step('discovery-community-' + tab, 'community');
  ok((await params()).tab === tab, `Community selects ${tab}`);
}
await step('discovery-page-more', 'community');
ok((await params()).page === 1, 'Community More pages the real list');
await step('discovery-page-up', 'community');
await step('discovery-genre', 'community');
ok((await params()).genre === 'Pop', 'Community genre filter selects Pop');
await step('discovery-intensity', 'community');
ok((await params()).intensity === 'Steady', 'Community intensity filter selects Steady');
await step('discovery-reset', 'community');
await step('discovery-creator-0', 'community-creator');
const creator = (await params()).creator;
await step('discovery-row-0', 'discovery-preview');
ok(await page.evaluate((who) => window.__ml.discoveryPlaylists.find((p) => p.id === window.__ml.nav.params.id)?.creator === who, creator), 'creator page opens that creator’s real playlist');
await step('back', 'community');
ok((await params()).creator === creator, 'preview Back preserves the creator origin');
await step('discovery-back', 'community');
await step('discovery-row-0', 'discovery-preview');
const previewId = (await params()).id;
const beforeSave = await savedIds();
await step('discovery-save-bookmark', 'discovery-preview');
ok(JSON.stringify(await savedIds()) !== JSON.stringify(beforeSave), 'bookmark changes the shared saved Set');
const afterBookmarkSave = JSON.stringify(await savedIds());
await step('mock-star-save-button', 'discovery-preview');
ok(Boolean(await part('discovery-save-star')) && await part('discovery-save-bookmark') === null
  && JSON.stringify(await savedIds()) === afterBookmarkSave, 'native Demo changes only the save-button comparison, not the shared saved Set');
await step('discovery-save-star', 'discovery-preview');
ok(JSON.stringify(await savedIds()) === JSON.stringify(beforeSave), 'star comparison toggles the same saved Set back, not a second favourite');
const beforeTheme = await page.evaluate(() => window.__ml.state.prefs.useTheme);
await step('theme-toggle', 'discovery-preview'); await checkThemeColour();
ok(await page.evaluate(() => window.__ml.state.prefs.useTheme) === !beforeTheme, 'discovery Use Theme changes its real preference');
await step('theme-toggle', 'discovery-preview');
await step('discovery-heart', 'discovery-preview');
ok((await reaction()).value === '❤️', 'heart stores one positive reaction for this handle + playlist');
await step('discovery-heart', 'discovery-preview');
ok((await reaction()).value === null, 'second heart click removes that reaction');
await step('discovery-emojis', 'playlist-reactions');
ok(Boolean(await part('discovery-reaction-popup') && await part('theme-toggle') && await part('discovery-heart'))
  && (await part('play'))?.disabled === true, 'six emojis are a real popup over the preserved preview with underlying Play disabled');
for (const [i, emoji] of ['❤️', '🔥', '👏', '🙌', '✨', '💪'].entries()) {
  ok(Boolean(await part('discovery-reaction-' + i)), `positive popup exposes real choice ${i}`);
  await step('discovery-reaction-' + i, 'playlist-reactions');
  const r = await reaction();
  ok(r.value === emoji && r.highlighted === 1, `emoji ${i} replaces the same account/playlist reaction and highlights exactly one real choice`);
}
await step('discovery-reaction-5', 'playlist-reactions');
ok((await reaction()).value === null, 'reselecting the active popup emoji removes it');
// Only handle switching is a fixture; edits/redraws use physical native controls.
const firstHandle = await page.evaluate(() => window.__ml.state.handle);
const secondHandle = 'qa_second#2468';
const switchMockHandle = (handle) => page.evaluate((handle) => { window.__ml.state.handle = handle; }, handle);
const accountReaction = (handle) => page.evaluate(([handle, id]) => window.__ml.feedbackState.reactions[`${handle}:${id}`] ?? null, [handle, previewId]);
async function drawnReactionCount(index) {
  const texts = (await part('discovery-reaction-' + index))?.text ?? [];
  const number = texts.filter((s) => /^\d+$/.test(s)).at(-1);
  return number === undefined ? NaN : Number(number);
}
const baseHeartCount = await drawnReactionCount(0), baseFireCount = await drawnReactionCount(1);
ok(Number.isFinite(baseHeartCount) && Number.isFinite(baseFireCount), 'two-handle regression reads numeric counts drawn on the real popup');
await step('discovery-reaction-0', 'playlist-reactions');
ok(await drawnReactionCount(0) === baseHeartCount + 1 && await accountReaction(firstHandle) === '❤️', 'first mock handle adds one rendered heart');
await switchMockHandle(secondHandle);
await step('discovery-reactions-close', 'discovery-preview');
ok((await reaction()).value === null && (await part('discovery-heart'))?.label === `♥ ${baseHeartCount + 1}`, 'second handle sees the first contribution but has no inherited selection');
await step('discovery-heart', 'discovery-preview');
ok((await part('discovery-heart'))?.label === `♥ ${baseHeartCount + 2}` && await accountReaction(firstHandle) === '❤️'
  && await accountReaction(secondHandle) === '❤️', 'two genuine heart clicks from different mock handles accumulate in the rendered count');
await step('discovery-emojis', 'playlist-reactions');
ok(await drawnReactionCount(0) === baseHeartCount + 2, 'popup also renders both handles’ accumulated hearts');
await step('discovery-reaction-1', 'playlist-reactions');
ok(await drawnReactionCount(0) === baseHeartCount + 1 && await drawnReactionCount(1) === baseFireCount + 1
  && await accountReaction(firstHandle) === '❤️' && await accountReaction(secondHandle) === '🔥', 'editing second handle replaces only its heart: first heart remains and fire count increases');
await switchMockHandle(firstHandle);
await step('discovery-reactions-close', 'discovery-preview');
ok((await reaction()).value === '❤️', 'returning first handle retains its own chosen heart');
await step('discovery-heart', 'discovery-preview');
ok((await part('discovery-heart'))?.label === `♥ ${baseHeartCount}` && await accountReaction(firstHandle) === null
  && await accountReaction(secondHandle) === '🔥', 'removing first handle’s heart leaves the second handle’s fire untouched');
await step('discovery-emojis', 'playlist-reactions');
ok(await drawnReactionCount(0) === baseHeartCount && await drawnReactionCount(1) === baseFireCount + 1,
  'popup aggregate counts retain the other handle’s reaction after first-handle removal');
// Remove the second synthetic contribution natively and restore the original identity.
await switchMockHandle(secondHandle);
await step('discovery-reactions-close', 'discovery-preview');
await step('discovery-emojis', 'playlist-reactions');
await step('discovery-reaction-1', 'playlist-reactions');
ok(await drawnReactionCount(0) === baseHeartCount && await drawnReactionCount(1) === baseFireCount
  && await accountReaction(firstHandle) === null && await accountReaction(secondHandle) === null, 'native cleanup restores both aggregate counts and independent empty selections');
await switchMockHandle(firstHandle);
await step('discovery-reactions-close', 'discovery-preview');
ok((await params()).id === previewId, 'closing reactions preserves the current preview');
const rankingPreviewParams = await params();
await step('mock-ranking-options', 'discovery-alternatives');
for (const [i, label] of ['Recent activity', 'Most hearts this week', 'Completed workouts'].entries()) {
  await step('discovery-ranking-' + i, 'discovery-alternatives');
  ok(await page.evaluate(([index, label]) => {
    const choices = [...window.__ml.kit.items].filter((it) => it.alive && !it.removing && /^discovery-ranking-\d+$/.test(it.key ?? ''));
    return window.__ml.feedbackState.ranking === label && choices.length === 3
      && choices.filter((it) => it.accent).length === 1
      && choices.find((it) => it.key === 'discovery-ranking-' + index)?.accent === true;
  }, [i, label]) && (await part('discovery-ranking-' + i))?.text.includes(label), `ranking choice ${i} stores ${label} and visibly highlights only its real control`);
}
await step('back', 'discovery-preview');
ok(JSON.stringify(await params()) === JSON.stringify(rankingPreviewParams), 'ranking alternatives explicit Back preserves the full current playlist preview origin');

async function formShot(formPage, name) {
  mkdirSync(shotsOut, { recursive: true });
  ok(await formPage.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), `${name} has no horizontal document overflow`);
  await formPage.screenshot({ path: join(shotsOut, `discovery-form-${name}.png`), fullPage: true });
}
async function issueForm(index, guest = false) {
  const originParams = await params(), opens = await page.evaluate(() => window.__mlOpenedIssues.length);
  const newPage = context.waitForEvent('page', { timeout: 10000 }).catch(() => null);
  await click('discovery-issue-' + index);
  const formPage = await newPage;
  ok(Boolean(formPage), `Issue ${index} opens a genuine new browser tab`);
  if (!formPage) return;
  const submissions = [];
  let formLoaded = false;
  formPage.on('pageerror', (e) => errors.push(`form: ${e.message}`));
  formPage.on('console', (m) => { if (m.type() === 'error') errors.push(`form: ${m.text()}`); });
  // A regression must never deliver a real report while running this mock suite.
  await formPage.route('**/*', (route) => {
    const request = route.request();
    if (!['GET', 'HEAD'].includes(request.method()) || new URL(request.url()).origin !== new URL(url).origin
      || ['fetch', 'xhr'].includes(request.resourceType()) || (formLoaded && request.isNavigationRequest())) {
      submissions.push(request.url()); return route.abort();
    }
    return route.continue();
  });
  try {
    await formPage.waitForLoadState('load');
    await formPage.locator('#email').waitFor();
    formLoaded = true;
    const target = new URL(formPage.url()), category = ['offensive/profanity', 'broken map/song', 'copyright', 'other'][index];
    ok(target.pathname.endsWith(index === 2 ? '/copyright.html' : '/report.html') && target.searchParams.get('category') === category, `Issue ${index} opens its matching separate website route/category`);
    ok([...target.searchParams.keys()].every((k) => ['playlist', 'song', 'category'].includes(k)) && target.searchParams.get('playlist') === originParams.id,
      'report URL contains only current playlist/song/category, no contact data');
    const expectedSongs = await page.evaluate((id) => window.__ml.discoveryPlaylists.find((p) => p.id === id).songs.map((s) => String(s.id)), originParams.id);
    ok(JSON.stringify(target.searchParams.getAll('song')) === JSON.stringify(expectedSongs), 'report URL retains exactly the current playlist song IDs');
    const opened = await page.evaluate((n) => window.__mlOpenedIssues[n], opens);
    ok(opened?.target === '_blank' && opened?.features?.split(',').includes('noopener') && await formPage.evaluate(() => window.opener === null), 'real window.open uses _blank + noopener and tab has no opener');
    ok(await screen() === 'playlist-issue' && JSON.stringify(await params()) === JSON.stringify(originParams), 'opening website form preserves the issue popup and current preview parameters');
    ok(await formPage.locator('#email').inputValue() === (guest ? '' : 'review@example.test')
      && await formPage.locator('#handle').inputValue() === (guest ? '' : await page.evaluate(() => window.__ml.state.handle)), guest ? 'guest form has editable empty contact fields' : 'signed-in form prefills contact from same-origin mock session, not URL');
    if (index !== 2) ok(await formPage.locator('#category').inputValue() === category, 'ordinary native select shows requested category');
    if (index === 0 || index === 2) await formShot(formPage, `${guest ? 'guest' : 'prefilled'}-${index === 2 ? 'copyright' : 'report'}`);
    // Approved finished-product presentation replaces Simulate/DX copy; submission
    // remains local-only, checked by the unchanged request guard above.
    if (!guest && (index === 0 || index === 2)) {
      const demo = formPage.locator('#demo'), picker = formPage.locator('#demo-picker');
      const contactBeforeDemo = [await formPage.locator('#email').inputValue(), await formPage.locator('#handle').inputValue()];
      async function demoChoice(name) {
        await demo.click();
        ok(await picker.isVisible() && await demo.getAttribute('aria-expanded') === 'true', 'external form opens its native shared Demo picker');
        await formPage.locator(`#demo-${name}`).click();
        ok(await picker.isHidden() && await demo.getAttribute('aria-expanded') === 'false', `external Demo ${name} action closes the picker`);
      }
      for (const tier of ['guest', 'free', 'pro']) {
        await demoChoice(tier);
        const expected = tier === 'guest' ? 'Guests are welcome. Enter your contact details below.'
          : `${tier === 'free' ? 'Free' : 'Pro'} Athlete · Check your contact details before continuing.`;
        ok(await formPage.locator('#session-note').innerText() === expected, `external Demo ${tier} displays the selected account presentation`);
      }
      ok(JSON.stringify([await formPage.locator('#email').inputValue(), await formPage.locator('#handle').inputValue()]) === JSON.stringify(contactBeforeDemo), 'Demo account presentation leaves prefilled contact fields unchanged; it is not authentication');
      await demoChoice('confirmation');
      ok(await formPage.locator('#confirmation').isVisible() && await formPage.locator('#confirmation').innerText() === 'Thank you for sharing your concern.', 'Demo thank-you preview displays finished-product copy, not a submission result');
      await demoChoice('ready');
      ok(await formPage.locator('#confirmation').isHidden() && await formPage.locator('#issue-form').isVisible(), 'Demo ready action restores the native form before genuine validation/submission');
      await demo.click(); await formPage.keyboard.press('Escape'); await picker.waitFor({ state: 'hidden' });
      ok(await picker.isHidden() && await demo.getAttribute('aria-expanded') === 'false', 'Escape closes the native Demo dialog and restores collapsed state');
    }
    const submit = formPage.getByRole('button', { name: index === 2 ? 'Send copyright report' : 'Send report', exact: true });
    await submit.click();
    ok(await formPage.locator('#confirmation').isHidden(), 'native required fields reject empty submission without confirmation');
    await formPage.locator('#email').fill('not-an-email');
    await formPage.locator('#handle').fill(guest ? 'guest_qa#1234' : 'edited_qa#1234');
    await formPage.locator('#details').fill('Synthetic design QA only. No report should leave this browser.');
    await submit.click();
    ok(await formPage.locator('#confirmation').isHidden() && await formPage.locator('#email').evaluate((e) => e.validity.typeMismatch), 'native email validity blocks invalid contact');
    await formPage.locator('#email').fill('guest-qa@example.test');
    if (index === 2) {
      const songs = formPage.locator('#songs input[type="checkbox"]');
      ok(await songs.count() === expectedSongs.length, 'copyright lists every playlist song as a genuine native checkbox');
      await formPage.locator('#rights-holder').check();
      await submit.click();
      ok(await formPage.locator('#confirmation').isHidden() && await songs.first().evaluate((e) => !e.checkValidity()), 'copyright rejects zero songs even when rights declaration is checked');
      await songs.first().check();
      await formPage.locator('#rights-holder').uncheck(); await submit.click();
      ok(await formPage.locator('#confirmation').isHidden(), 'copyright also requires the rights-holder declaration');
      await formPage.locator('#rights-holder').check();
    }
    await submit.click();
    const expectedConfirmation = index === 2 ? 'Thank you for sharing your concern about 1 selected song(s).' : 'Thank you for sharing your concern.';
    ok(await formPage.locator('#confirmation').isVisible() && await formPage.locator('#confirmation').innerText() === expectedConfirmation,
      'genuine valid native submit shows approved thank-you copy and the selected copyright-song count');
    ok(submissions.length === 0, 'local-only form journey makes no blocked submission, fetch/XHR, external-origin request or post-load navigation; no backend delivery is claimed');
    if (index === 0 || index === 2) {
      await formPage.setViewportSize({ width: 390, height: 844 });
      await formShot(formPage, `${guest ? 'guest' : 'prefilled'}-${index === 2 ? 'copyright' : 'report'}-mobile-confirmation`);
    }
  } finally { await formPage.close(); }
}
await step('discovery-issue', 'playlist-issue');
for (let i = 0; i < 4; i++) await issueForm(i);
await step('back', 'discovery-preview');
ok((await params()).id === previewId, 'Issue Back returns to the same preview');
await step('back', 'community');
await step('discovery-community-saved', 'community');
const savedBeforeRemove = await savedIds();
await step('discovery-save-0', 'community');
ok((await savedIds()).length === savedBeforeRemove.length - 1, 'Saved tab removes a playlist immediately from the common saved Set');
await step('discovery-create', 'community-create');
ok((await part('discovery-publish'))?.disabled === true, 'mock publish starts disabled with no name/songs');
await step('discovery-draft-name', 'discovery-name');
for (const key of 'qarun') await click('key-' + key);
await step('discovery-name-done', 'community-create');
await step('discovery-draft-song-0', 'community-create');
ok((await part('discovery-publish'))?.disabled === true, 'one song is insufficient for mock creation');
await step('discovery-draft-song-1', 'community-create');
ok((await part('discovery-publish'))?.disabled === false, 'named draft with two ready songs enables immediate mock publishing');
await step('discovery-publish', 'discovery-preview');
const publishedId = (await params()).id;
ok(await page.evaluate((id) => {
  const p = window.__ml.discoveryPlaylists.find((p) => p.id === id);
  return p?.mockPublished === true && p.name === 'qarun' && p.songs.length >= 2 && window.__ml.discoveryState.published.includes(id);
}, publishedId), 'Publish now immediately creates the named mock playlist with selected songs, no review queue');
await step('play', 'play');
ok(await page.evaluate((id) => window.__ml.discoveryState.replay.has(id), publishedId), 'explicit discovery Play records this playlist in the common Replay Set');
await step('hud-pause', 'pause'); await step('pause-quit', 'confirm');
await step('confirm-yes', 'results'); await step('results-home', 'home');
await step('discovery-community', 'community'); await step('discovery-community-new', 'community');
await step('discovery-row-0', 'discovery-preview');
ok((await params()).id === publishedId, 'newly published playlist is immediately first in New');
await step('back', 'community'); await step('discovery-back', 'home'); await signout();
await step('discovery-official', 'official'); await step('discovery-row-0', 'discovery-preview');
await checkGuestReactions();
await step('discovery-issue', 'playlist-issue');
await issueForm(0, true); await issueForm(2, true);
await step('back', 'discovery-preview');
// Invalid links are a website boundary too: no canvas/state mutation or service submission.
const badLinkPage = await context.newPage();
try {
  const bad = new URL('report.html', url); bad.search = '?playlist=qa&category=copyright';
  await badLinkPage.goto(bad.href);
  ok(await badLinkPage.locator('#link-error').isVisible() && await badLinkPage.locator('#issue-form').isHidden(), 'wrong category/form route shows a clear error instead of accepting a report');
  await formShot(badLinkPage, 'invalid-route');
  bad.search = '?playlist=qa&category=other&email=forbidden@example.test';
  await badLinkPage.goto(bad.href);
  ok(await badLinkPage.locator('#link-error').isVisible() && await badLinkPage.locator('#issue-form').isHidden(), 'contact-in-URL link is rejected, not silently prefilled');
  bad.search = '?playlist=qa&category=other&provider=unknown';
  await badLinkPage.goto(bad.href);
  ok(await badLinkPage.locator('#link-error').isVisible() && await badLinkPage.locator('#issue-form').isHidden(), 'unsupported provider query is rejected rather than accepted as a report route');
} finally { await badLinkPage.close(); }
} // additive discovery journeys

// Shared native boot for every IWER page; no removed host #vr button or Home fixture bootstrap.
async function nativePreshellPress(target, key) {
  await settle(target);
  const p = await target.evaluate(key => {
    const ml = window.__ml, it = [...ml.kit.items].find(i => i.key === key && i.alive && !i.removing && !i.hidden && !i.disabled && i.root.enabled && i.show >= .99);
    const r = it?.target && ml.menu.hands.targetsOnScreen()[it.id];
    return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
  }, key);
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) throw new Error(`Native preshell target not live/projected: ${key}`);
  await target.mouse.click(p.x, p.y);
}
async function nativePreshellBoot(target) {
  const u = new URL(url); u.searchParams.delete('screen'); u.searchParams.delete('returning'); u.searchParams.set('e2e', '1');
  await target.goto(u.href, { waitUntil: 'load' });
  await target.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
  await target.waitForTimeout(2500); // native runtime startup show must finish before its first real click
  if (await target.evaluate(() => window.__screen !== 'setup')) throw new Error('IWER boot did not start at the genuine initial preshell');
  await nativePreshellPress(target, 'setup-vr'); await nativePreshellPress(target, 'ob-next');
  await target.waitForFunction(() => window.__screen === 'setup-vr' && window.__ml.menu.xr.available, null, { timeout: 15000 });
  await nativePreshellPress(target, 'enter-vr');
  return target.waitForFunction(() => window.__ml.menu.xr.active && window.__ml.menu.app.xr.active && Boolean(window.__ml.menu.app.xr.session) && window.__screen === 'tpose', null, { timeout: 15000 }).then(() => true);
}

if (xrPreshellOnly) {
  mkdirSync(shotsOut, { recursive: true });
  const phases = [];
  const actualUrl = new URL(url), expectedHome = 'home-v2'; // Canonical Home, including the unmodified deployed default URL.
  console.log('XR_PRESHELL actual URL / expected Home', actualUrl.href, expectedHome);
  let stage = 'initial preshell';
  const facts = () => page.evaluate(() => {
    const ml = window.__ml, live = [...ml.kit.items].filter(i => i.alive && !i.removing);
    const ring = live.find(i => i.key === 'tpose-ring'), next = live.find(i => i.key === 'ob-next');
    const physical = next && ml.menu.hands.targets.find(t => t.name === next.id);
    return { screen: window.__screen, log: [...window.__screenLog], xr: ml.menu.xr.active, engineXr: ml.menu.app.xr.active,
      session: Boolean(ml.menu.app.xr.session), sameSession: ml.menu.app.xr.session === window.__preshellXrSession,
      defaultVrCount: document.querySelectorAll('#vr').length, input: ml.state.input, calibrated: ml.state.calibrated,
      timeOrigin: performance.timeOrigin, modePreference: localStorage.getItem('aerobeat.input-mode'),
      savedModesRaw: localStorage.getItem('aerobeat.calibration'), profile: ml.kit.profile, metrics: { ...ml.kit.metrics },
      typography: live.filter(i => /header|title|subtitle/.test(i.key ?? '')).map(i => ({ key: i.key, depth: i.depth,
        position: i.root.getPosition(), localScale: i.root.getLocalScale(),
        painted: (window.__mlDrawnInk.get(i.canvas) ?? []).map(({ text, font, baseline }) => ({ text, font, baseline })) })),
      nativeKeys: live.filter(i => i.target && !i.hidden).map(i => i.key),
      homeBarsVisible: live.some(i => (i.key === 'v2-top-bar' || /^v2-(nav|utility)-/.test(i.key ?? '')) && !i.hidden && i.root.enabled && i.show > .01),
      account: ml.state.account, panel: ml.homeV2State.panel, saved: ml.savedCalibration(),
      progress: ring?.progress ?? null, done: Boolean(ring?.done), next: next && { id: next.id, disabled: next.disabled,
        enabled: next.root.enabled, show: next.show, hover: next.target?.hover, live: next.target?.live, logicalDisabled: next.target?.disabled,
        physicalHover: physical?.hovered, physicalDisabled: physical?.disabled ?? null,
        rect: ml.menu.hands.targetsOnScreen()[next.id], text: window.__mlDrawnText.get(next.canvas) ?? [] },
      sources: ml.menu.app.xr.input.inputSources.map(s => ({ hand: s.handedness, squeezing: s.squeezing, selecting: s.selecting,
        grip: Boolean(s.gamepad?.buttons?.[1]?.pressed), gripValue: s.gamepad?.buttons?.[1]?.value ?? null,
        trigger: Boolean(s.gamepad?.buttons?.[0]?.pressed), triggerValue: s.gamepad?.buttons?.[0]?.value ?? null })),
      mediaRequests: window.__mlMediaRequests ?? [],
      homeTarget: live.some(i => i.key === 'v2-nav-home' && !i.hidden && !i.disabled && i.root.enabled && i.target?.live),
      legacyRoutes: window.__screenLog.filter(route => ['home', 'playlist', 'settings'].includes(route)),
      legacyRegisteredRoutes: ml.screens.filter(route => ['home', 'search', 'playlist', 'options', 'settings'].includes(route) || route.startsWith('next-')),
      legacyHomeTargets: live.filter(i => i.key === 'daily' && !i.hidden && i.root.enabled && i.show > .01).map(i => i.key),
      probe: window.__preshellXrProbe };
  });
  const snapshot = async label => {
    const f = await facts(); phases.push({ label, ...f });
    writeFileSync(join(shotsOut, 'xr-preshell.json'), JSON.stringify(phases, null, 2));
    console.log(`XR_PRESHELL ${label}`, JSON.stringify(f)); return f;
  };
  const shot = label => page.screenshot({ path: join(shotsOut, `xr-preshell-${label}.png`) });
  // Observational pass-through: original callback runs ONLY when native hands input invokes it.
  // Preserve this, arguments, return and exceptions. Never invoke a target to manufacture readiness/navigation.
  const traceCallback = key => page.evaluate(key => {
    const ml = window.__ml, probe = window.__preshellXrProbe ??= { events: [], frames: [], phase: 'post-reload', sawBurst: false };
    const it = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
    const target = it && ml.menu.hands.targets.find(t => t.name === it.id), original = target?.onSelect;
    if (!original) { probe.events.push({ type: 'callback-target-missing', key, screen: window.__screen, at: performance.now() }); return; }
    const record = (type, input) => probe.events.push({ type, input, key, id: it.id, screen: window.__screen, at: performance.now(),
      userActive: navigator.userActivation?.isActive, disabled: it.disabled, selectionDisabled: it.selectionDisabled,
      want: it.want, show: it.show, hidden: it.hidden, live: it.target?.live, blocked: it.target?.blocked, logicalDisabled: it.target?.disabled,
      physicalDisabled: target.disabled, logicalHover: it.target?.hover, physicalHover: target.hovered, flash: it.flash });
    target.onSelect = function (...args) {
      record('native-callback-enter', args[0]);
      try { return Reflect.apply(original, this, args); }
      finally { record('native-callback-return', args[0]); }
    };
  }, key);
  const flatPress = async key => { await traceCallback(key); await nativePreshellPress(page, key); };
  const control = (hand, button, value, phase) => page.evaluate(({ hand, button, value, phase }) => {
    const probe = window.__preshellXrProbe;
    if (probe) { if (phase) probe.phase = phase; probe.events.push({ type: 'driver-input', hand, button, value, phase: probe.phase, at: performance.now() }); }
    window.__xrDevice.controllers[hand].updateButtonValue(button, value);
  }, { hand, button, value, phase });
  const grip = (hand, value, phase) => control(hand, 'squeeze', value, phase);
  try {
    await page.bringToFront();
    const initial = await snapshot('initial');
    ok(initial.screen === 'setup' && initial.log[0] === 'setup' && !initial.input && !initial.calibrated && !initial.session,
      'fresh startup reaches the genuine uncalibrated preshell, without route/model fixture setup');
    ok(initial.defaultVrCount === 0, 'default host DOM #vr control is absent, not merely hidden');
    if (initial.screen !== 'setup') throw new Error(`Expected true initial setup, got ${initial.screen}`);
    await page.evaluate(() => {
      const ml = window.__ml, probe = window.__preshellXrProbe = { events: [], frames: [], phase: 'initial', sawBurst: false };
      window.addEventListener('click', e => probe.events.push({ type: 'native-click', trusted: e.isTrusted, x: e.clientX, y: e.clientY,
        screen: window.__screen, at: performance.now(), userActive: navigator.userActivation?.isActive }), true);
      let route = window.__screen;
      for (const type of ['squeezestart', 'squeezeend', 'selectstart', 'selectend']) {
        ml.menu.app.xr.input.on(type, source => probe.events.push({ type, hand: source.handedness, at: performance.now(), screen: window.__screen }));
      }
      ml.menu.app.on('update', () => {
        if (route !== window.__screen) { probe.events.push({ type: 'native-route', from: route, screen: window.__screen, at: performance.now() }); route = window.__screen; }
        const items = [...ml.kit.items].filter(i => i.alive && !i.removing);
        const b = items.find(i => i.key === 'ob-celebrate'), ring = items.find(i => i.key === 'tpose-ring'), next = items.find(i => i.key === 'ob-next');
        if (b && !b.hidden && b.burst > 0 && b.burst < 1) probe.sawBurst = true;
        if (ring && probe.frames.length < 1200) probe.frames.push({ at: performance.now(), phase: probe.phase,
          p: ring.progress, done: ring.done, calibrated: ml.state.calibrated, nextDisabled: next?.disabled,
          controls: ml.menu.app.xr.input.inputSources.map(s => ({ hand: s.handedness,
            grip: Boolean(s.gamepad?.buttons?.[1]?.pressed), trigger: Boolean(s.gamepad?.buttons?.[0]?.pressed) })) });
      });
    });
    await shot('initial');
    stage = 'native VR choice'; await flatPress('setup-vr'); await flatPress('ob-next');
    await page.waitForFunction(() => window.__screen === 'setup-vr', null, { timeout: 10000 });
    await page.waitForFunction(() => window.__ml.menu.xr.available, null, { timeout: 15000 });
    const entry = await snapshot('native-entry');
    ok(entry.input === 'vr' && !entry.calibrated && !entry.session && entry.defaultVrCount === 0,
      'native preshell VR choice reaches Enter VR without using the removed host DOM button');
    await shot('entry');
    stage = 'native Enter VR'; await flatPress('enter-vr');
    await page.waitForFunction(() => window.__ml.menu.xr.active && window.__ml.menu.app.xr.active && window.__ml.menu.app.xr.session, null, { timeout: 15000 });
    await page.evaluate(() => { window.__preshellXrSession = window.__ml.menu.app.xr.session; });
    await page.waitForFunction(() => window.__screen === 'tpose', null, { timeout: 15000 });
    await page.waitForFunction(() => ['left', 'right'].every(hand => window.__ml.menu.app.xr.input.inputSources.some(s => s.handedness === hand && s.gamepad)), null, { timeout: 10000 });
    stage = 'zero grips'; await page.waitForTimeout(3800);
    const zero = await snapshot('zero-grips');
    ok(zero.xr && zero.engineXr && zero.session && zero.sameSession && zero.defaultVrCount === 0 && zero.progress === 0 && !zero.done && !zero.calibrated
      && zero.next?.disabled === true && zero.sources.length === 2 && zero.sources.every(s => !s.grip),
      'actual IWER session: zero real grips cannot progress, lock or enable Next after 3.8s');
    await shot('zero-grips');
    stage = 'already-XR preshell skip';
    const skipLogStart = zero.log.length;
    for (const [key, route] of [['ob-back', 'setup'], ['ob-next', 'tpose']]) {
      await settle();
      if (!await page.evaluate(aimController, key)) throw new Error(`Already-XR ${key} has no real controller target`);
      await page.waitForFunction(key => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === key && i.target?.hover), key, { timeout: 6000 });
      await traceCallback(key);
      const eventsStart = await page.evaluate(() => window.__preshellXrProbe.events.length);
      await page.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 1));
      try { await page.waitForFunction(route => window.__screen === route, route, { timeout: 10000 }); }
      finally { await page.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 0)); }
      const skipped = await snapshot(`already-xr-${route}`), events = skipped.probe.events.slice(eventsStart);
      ok(skipped.screen === route && skipped.xr && skipped.engineXr && skipped.sameSession && !skipped.calibrated
        && !skipped.log.slice(skipLogStart).includes('setup-vr')
        && events.some(e => e.type === 'selectstart' && e.hand === 'right')
        && events.some(e => e.type === 'native-callback-return' && e.key === key && e.input === 'xr'),
        `genuine controller ${key} reaches ${route} uncalibrated in the SAME XR session, skipping redundant Enter VR`);
      if (route === 'setup') {
        await page.waitForFunction(() => window.__screen === 'setup' && window.__ml.menu.xr.active
          && window.__ml.menu.app.xr.active && window.__ml.menu.app.xr.session === window.__preshellXrSession
          && window.__ml.settled() && !window.__ml.scrollBusy?.(), null, { timeout: 20000 });
        await snapshot('already-xr-setup-settled');
        await shot('already-xr-setup');
      }
    }
    stage = 'one grip'; await grip('right', 1);
    await page.waitForFunction(() => window.__ml.menu.app.xr.input.inputSources.some(s => s.handedness === 'right' && s.gamepad?.buttons?.[1]?.pressed), null, { timeout: 5000 });
    await page.waitForTimeout(1200);
    const one = await snapshot('one-grip');
    ok(one.progress === 0 && !one.done && !one.calibrated && one.next?.disabled === true
      && one.sources.some(s => s.hand === 'right' && s.grip) && one.sources.some(s => s.hand === 'left' && !s.grip),
      'one actual squeeze alone cannot lock calibration or enable Next');
    stage = 'either control per hand';
    // Schedule genuine IWER inputs on ordinary timers; never alter the runtime clock/model.
    await page.evaluate(async () => {
      const p = window.__preshellXrProbe, dev = window.__xrDevice;
      const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
      const release = () => { for (const hand of ['left', 'right']) for (const button of ['trigger', 'squeeze']) dev.controllers[hand].updateButtonValue(button, 0); };
      release(); await pause(600);
      for (const [phase, left, right] of [['left-trigger-right-grip', 'trigger', 'squeeze'], ['left-grip-right-trigger', 'squeeze', 'trigger']]) {
        p.phase = phase; p.events.push({ type: 'driver-pulse-start', phase, at: performance.now() });
        dev.controllers.left.updateButtonValue(left, 1); dev.controllers.right.updateButtonValue(right, 1);
        await pause(400); release();
        p.events.push({ type: 'driver-pulse-release', phase, at: performance.now() });
        await pause(600);
      }
    });
    const combinations = await snapshot('either-control-per-hand');
    for (const phase of ['left-trigger-right-grip', 'left-grip-right-trigger']) {
      const rows = combinations.probe.frames.filter(f => f.phase === phase);
      ok(rows.some(f => f.p > 0 && f.p < 1 && f.controls.length === 2 && f.controls.every(s => s.grip || s.trigger)),
        `${phase}: actual mixed native inputs produce intermediate fill; scheduled/actual delivery times retained`);
    }
    ok(!combinations.calibrated && combinations.progress === 0 && combinations.next?.disabled === true,
      'short real input pulses drain without completing calibration (if driver ran late, inspect recorded delivery, not a forged clock)');
    stage = 'both grips'; await grip('right', 1, 'both-grips'); await grip('left', 1);
    await page.waitForFunction(() => {
      const ml = window.__ml, ring = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'tpose-ring');
      return ring?.progress > 0 && ring.progress < 1 && !ring.done
        && ['left', 'right'].every(hand => ml.menu.app.xr.input.inputSources.some(s => s.handedness === hand && s.gamepad?.buttons?.[1]?.pressed));
    }, null, { timeout: 2500 });
    const partial = await snapshot('both-grips-filling');
    ok(partial.probe.frames.some(f => f.phase === 'both-grips' && f.p > 0 && f.p < 1 && !f.done && f.nextDisabled === true),
      'both actual squeeze inputs drive observed intermediate fill while Next stays disabled (live frames, not RPC arrival time)');
    await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'tpose-ring' && i.done && i.progress === 1), null, { timeout: 8000 });
    stage = 'lock celebration';
    await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'ob-next' && !i.disabled && !i.hidden && i.root.enabled && i.show >= .99), null, { timeout: 6000 });
    await page.waitForFunction(() => window.__preshellXrProbe.sawBurst, null, { timeout: 3000 });
    const ready = await snapshot('locked-ready');
    ok(ready.done && ready.progress === 1 && ready.calibrated && ready.saved?.input === 'vr' && ready.probe.sawBurst
      && ready.sources.every(s => s.grip) && ['left', 'right'].every(hand => ready.probe.events.some(e => e.type === 'squeezestart' && e.hand === hand)),
      'real both-grip lock and native celebration enable Next and save VR calibration; no forged model');
    await shot('locked-ready');
    stage = 'lower both controls after lock';
    await grip('left', 0, 'lowered-after-lock'); await grip('right', 0);
    await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'tpose-ring' && i.progress === 0), null, { timeout: 3000 });
    const lowered = await snapshot('lowered-lock-survives');
    ok(lowered.done && lowered.calibrated && lowered.saved?.input === 'vr' && lowered.next?.disabled === false
      && lowered.sources.every(s => !s.grip && !s.trigger),
      'lowering both controls drains only visual progress; completed lock, saved VR result and enabled Next survive');
    const fillRows = lowered.probe.frames.filter(f => f.phase === 'both-grips' && f.p > .05 && f.p < .95);
    const first = fillRows[0], last = fillRows.at(-1);
    const fillMs = first && last && last.p > first.p ? (last.at - first.at) / (last.p - first.p) : null;
    const releaseAt = lowered.probe.events.find(e => e.type === 'driver-input' && e.phase === 'lowered-after-lock')?.at;
    const drainedAt = lowered.probe.frames.find(f => f.phase === 'lowered-after-lock' && f.p === 0)?.at;
    const drainRows = lowered.probe.frames.filter(f => f.phase === 'lowered-after-lock' && f.p > 0 && f.p < 1);
    // Repeated app frames can observe the same host timer tick. Use the first observation
    // of each CHANGED partial progress value, not the trailing unchanged plateau.
    const drainTransitions = drainRows.filter((f, i) => i === 0 || f.p !== drainRows[i - 1].p);
    const drainFirst = drainTransitions[0], drainLast = drainTransitions.at(-1);
    const drainMs = drainFirst && drainLast && drainFirst.p > drainLast.p ? (drainLast.at - drainFirst.at) / (drainFirst.p - drainLast.p) : null;
    console.log('XR_PRESHELL observed native timing', JSON.stringify({ expectedFillMs: 1000, expectedDrainMs: 250, fillMs, drainMs,
      releaseToObservedZeroMs: drainedAt - releaseAt, fillFrames: fillRows.length, drainFrames: drainRows.length, drainTransitions: drainTransitions.length,
      note: 'native app-frame samples and actual input-command timestamps; null slope means driver/frame resolution gap, never a fabricated timing pass' }));
    ok(fillMs !== null && fillMs >= 650 && fillMs <= 1450,
      `native fill follows the 1s contract: observed slope ${fillMs}ms; raw frame/input timing distinguishes driver lateness`);
    if (drainMs === null) console.log('GAP: .25s drain has insufficient partial native frames to estimate its slope; release-to-zero and all frames retained, not a timing pass');
    else ok(drainMs >= 100 && drainMs <= 450, `native visual drain follows .25s contract: observed slope ${drainMs}ms`);
    stage = 'native XR Next';
    if (!await page.evaluate(aimController, 'ob-next')) throw new Error('Calibration Next has no real controller target');
    const logicalHover = await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'ob-next' && !i.disabled && i.target?.hover), null, { timeout: 6000 }).then(() => true).catch(() => false);
    ok(logicalHover, 'native controller aim establishes logical Next hover (no forced hover)');
    await traceCallback('ob-next'); await snapshot('before-native-trigger');
    // Still send the genuine trigger on a hover failure: baseline must distinguish input delivery,
    // native callback guards and route failure instead of dying before the observed user action.
    const selects = await page.evaluate(() => window.__preshellXrProbe.events.filter(e => e.type === 'selectstart').length);
    await page.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 1));
    try {
      await page.waitForFunction(n => window.__preshellXrProbe.events.filter(e => e.type === 'selectstart').length > n, selects, { timeout: 5000 });
      await page.waitForFunction(expected => window.__screen === expected, expectedHome, { timeout: 10000 });
    } finally { await page.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 0)); }
    await settle();
    const home = await snapshot('home');
    ok(home.screen === expectedHome && home.panel === 'home' && home.homeTarget && home.legacyRoutes.length === 0 && home.legacyRegisteredRoutes.length === 0 && home.legacyHomeTargets.length === 0 && home.xr && home.engineXr && home.session && home.sameSession
      && home.input === 'vr' && home.calibrated && home.defaultVrCount === 0 && home.probe.events.some(e => e.type === 'selectstart' && e.hand === 'right' && e.screen === 'tpose')
      && !home.log.some(s => ['age', 'country', 'multiplayer-options'].includes(s)),
      'native controller Continue/Next reaches Home in the SAME active XR session without signup detours or DOM VR control');
    await shot('home');
    stage = 'real reload restores current VR mode';
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
    await page.waitForTimeout(2500);
    const restored = await snapshot('reload-restores-vr-home');
    ok(restored.timeOrigin !== home.timeOrigin && restored.screen === expectedHome && restored.input === 'vr' && restored.modePreference === 'vr'
      && restored.calibrated && restored.saved?.input === 'vr' && !restored.xr && !restored.session
      && !restored.log.some(s => ['setup', 'setup-vr', 'tpose'].includes(s)),
      'real reload restores saved current VR mode directly to Home; the old XR session ends, no same-session claim after reload');
    const projectedKey = keys => page.evaluate(keys => {
      const ml = window.__ml, rects = ml.menu.hands.targetsOnScreen();
      return keys.find(key => [...ml.kit.items].some(i => i.key === key && i.alive && !i.removing && !i.hidden && !i.disabled && i.root.enabled && rects[i.id])) ?? null;
    }, keys);
    const openInput = async () => {
      await settle();
      const settings = await projectedKey(['v2-nav-settings']);
      if (!settings) return false;
      await nativePreshellPress(page, settings); await settle();
      const input = await projectedKey(['v2-settings-input', 'settings-input']);
      if (!input) return false;
      await nativePreshellPress(page, input);
      await page.waitForFunction(() => window.__screen === 'settings-input', null, { timeout: 10000 });
      await settle(); return true;
    };
    stage = 'native Settings Input mode isolation';
    if (await openInput() && await projectedKey(['input-setup'])) {
      await nativePreshellPress(page, 'input-setup');
      await page.waitForFunction(() => window.__screen === 'setup', null, { timeout: 10000 });
      await nativePreshellPress(page, 'setup-webcam');
      await nativePreshellPress(page, 'ob-back');
      await page.waitForFunction(expected => window.__screen === expected, expectedHome, { timeout: 10000 });
      const cancelled = await snapshot('cancel-mode-choice-restores-vr'); await shot('cancel-mode-choice-restores-vr');
      const cancelledModes = JSON.parse(cancelled.savedModesRaw ?? '{}');
      ok(cancelled.input === 'vr' && cancelled.calibrated && cancelled.modePreference === 'vr' && cancelled.saved?.input === 'vr'
        && cancelledModes.vr?.input === 'vr' && !cancelledModes.webcam && cancelled.timeOrigin === restored.timeOrigin && cancelled.mediaRequests.length === 0,
        'native Webcam choice Back cancels without refresh: active calibrated VR mode and only saved VR result survive, no camera request');
      if (!await openInput()) throw new Error('Native Settings Input is unavailable after mode-choice cancellation');
      await nativePreshellPress(page, 'input-setup'); await nativePreshellPress(page, 'setup-webcam');
      const beforeWebcam = await snapshot('before-native-webcam-refresh');
      await nativePreshellPress(page, 'ob-next');
      await page.waitForFunction(origin => performance.timeOrigin !== origin && window.__mlReady === true, beforeWebcam.timeOrigin, { timeout: 90000 });
      await page.waitForTimeout(2500);
      const webcam = await snapshot('webcam-mode-reloaded-uncalibrated');
      const webcamModes = JSON.parse(webcam.savedModesRaw ?? '{}');
      ok(webcam.input === 'webcam' && webcam.modePreference === 'webcam' && !webcam.calibrated && webcam.saved === null
        && webcamModes.vr?.input === 'vr' && !webcamModes.webcam && webcam.screen === 'setup' && webcam.mediaRequests.length === 0,
        'native Webcam Next performs real refresh: webcam remains uncalibrated, VR record retained, no camera/demo fixture');
      await nativePreshellPress(page, 'setup-vr');
      const beforeVr = await snapshot('before-native-vr-refresh');
      await nativePreshellPress(page, 'ob-next');
      await page.waitForFunction(origin => performance.timeOrigin !== origin && window.__mlReady === true, beforeVr.timeOrigin, { timeout: 90000 });
      await page.waitForTimeout(2500);
      const vrAgain = await snapshot('vr-mode-reloaded-saved-home');
      ok(vrAgain.screen === expectedHome && vrAgain.input === 'vr' && vrAgain.modePreference === 'vr' && vrAgain.calibrated
        && vrAgain.saved?.input === 'vr' && !vrAgain.log.some(s => ['setup', 'setup-vr', 'tpose'].includes(s)) && !vrAgain.session,
        'switching back via native VR Next refresh restores only the saved VR result and skips setup to Home');
      stage = 'current-mode Recalibrate Back';
      if (await openInput() && await projectedKey(['input-recalibrate'])) {
        await nativePreshellPress(page, 'input-recalibrate');
        const recalibrateRoute = 'home-v2-calibration';
        await page.waitForFunction(route => window.__screen === route, recalibrateRoute, { timeout: 10000 });
        await settle();
        const recalibrate = await snapshot('current-mode-recalibrate'); await shot('current-mode-recalibrate');
        ok(recalibrate.input === 'vr', 'native Recalibrate keeps the current VR mode');
        const back = await projectedKey(['ob-back', 'back']);
        if (back) {
          await nativePreshellPress(page, back);
          await page.waitForFunction(() => window.__screen === 'settings-input', null, { timeout: 10000 });
          await snapshot('recalibrate-back-owner');
          ok(true, 'native Recalibrate Back returns to its actual Settings Input owner');
          { // Canonical utility-owner journey applies to default URLs as well.
            stage = 'Home utility Recalibrate owner Back';
            await nativePreshellPress(page, 'v2-nav-home');
            await page.waitForFunction(() => window.__screen === 'home-v2' && window.__ml.homeV2State.panel === 'home', null, { timeout: 10000 });
            await nativePreshellPress(page, 'v2-utility-calibrate'); await settle();
            const utility = await snapshot('utility-current-mode-recalibrate'); await shot('utility-current-mode-recalibrate');
            ok(utility.screen === 'home-v2-calibration' && utility.input === 'vr' && !utility.homeBarsVisible,
              'Home utility Recalibrate keeps current VR mode and hides Home bars behind the existing preshell Back shell');
            await nativePreshellPress(page, 'ob-back');
            await page.waitForFunction(() => window.__screen === 'home-v2' && window.__ml.homeV2State.panel === 'home', null, { timeout: 10000 });
            ok(true, 'utility Recalibrate native Back returns to its actual Home owner, not Settings');
            stage = 'Home utility Recalibrate actual XR completion';
            await nativePreshellPress(page, 'v2-utility-calibrate'); await settle();
            const enter = await page.evaluate(() => [...window.__ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && !i.disabled && i.root.enabled && i.target
              && (window.__mlDrawnText.get(i.canvas) ?? []).some(text => text.trim() === 'Enter VR'))?.key);
            if (!enter) throw new Error('Recalibrate notice has no visible native Enter VR target');
            await nativePreshellPress(page, enter);
            await page.waitForFunction(() => window.__ml.menu.app.xr.active && window.__ml.menu.app.xr.session && ['left', 'right'].every(hand => window.__ml.menu.app.xr.input.inputSources.some(s => s.handedness === hand && s.gamepad)), null, { timeout: 15000 });
            await page.evaluate(() => { window.__utilityRecalibrationSession = window.__ml.menu.app.xr.session; });
            await grip('left', 1); await grip('right', 1);
            await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'tpose-ring' && i.done && i.progress === 1), null, { timeout: 8000 });
            await page.waitForFunction(() => window.__screen === 'home-v2' && window.__ml.homeV2State.panel === 'home', null, { timeout: 12000 });
            await settle(); const completed = await snapshot('utility-recalibrate-completed-home'); await shot('utility-recalibrate-completed-home');
            ok(completed.input === 'vr' && completed.calibrated && completed.saved?.input === 'vr' && completed.xr && completed.engineXr && completed.session
              && await page.evaluate(() => window.__ml.menu.app.xr.session === window.__utilityRecalibrationSession),
              'real IWER grip completion automatically returns to actual Home owner in the same newly entered XR session');
          }
        } else console.log('GAP: current-mode Recalibrate exposes no projected native Back; owner return NOT proved, no callback/navigation substitute');
      } else console.log('GAP: native Settings Input Recalibrate path unavailable; current-mode Back NOT proved');
    } else console.log('GAP: bounded native Settings > Input > Camera or VR setup path unavailable; per-mode isolation and Recalibrate Back NOT proved, no fixture substitute');
    ok(phases.every(f => f.legacyRoutes.length === 0 && f.legacyRegisteredRoutes.length === 0 && f.legacyHomeTargets.length === 0),
      'all collected states have no registered legacy home/search/playlist/options/settings or next-* routes, no legacy route visits or bubble Home target');
    if (xrLayoutOnly) {
      stage = 'Quest3 native layout continuation';
      const layoutRows = [], traced = new Set();
      const readLayout = () => page.evaluate(() => {
        const ml=window.__ml,V=ml.kit.pc.Vec3,ctx=ml.menu.context;
        const frameX=ctx.worldAt(801,500,1.8).sub(ctx.worldAt(800,500,1.8)).normalize();
        return {screen:window.__screen,panel:ml.homeV2State.panel,xr:ml.menu.xr.active,engineXr:ml.menu.app.xr.active,
          session:Boolean(ml.menu.app.xr.session),sameSession:ml.menu.app.xr.session===window.__utilityRecalibrationSession,
          sampledAt:performance.now(),settled:Boolean(ml.settled()),busy:Boolean(ml.scrollBusy?.()),metrics:{...ml.kit.metrics},items:[...ml.kit.items].filter(i=>i.alive&&!i.removing).map(i=>{
            const physical=ml.menu.hands.targets.find(t=>t.name===i.id),M=i.plate?.getWorldTransform(),p=i.root.getPosition();
            const right=M&&new V(M.data[0],M.data[1],M.data[2]).normalize(),raw=i.inputViewports??i.scrollViewports??[];
            return {key:i.key,id:i.id,x:i.x,y:i.y,w:i.w,h:i.h,kind:i.kind,hidden:Boolean(i.hidden),want:i.want,enabled:i.root.enabled,
              disabled:i.disabled,live:i.target?.live,blocked:i.target?.blocked,logicalDisabled:i.target?.disabled,physicalDisabled:physical?.disabled,
              hover:i.target?.hover,physicalHover:physical?.hovered,target:Boolean(i.target),viewports:Array.isArray(raw)?raw:[raw],
              text:window.__mlDrawnText.get(i.canvas)??[],world:[p.x,p.y,p.z],width:M&&Math.hypot(M.data[0],M.data[1],M.data[2]),
              corners:M&&[[-.5,.5],[.5,.5],[-.5,-.5],[.5,-.5]].map(([x,y])=>{const v=M.transformPoint(new V(x,y,0));return [v.x,v.y,v.z];}),
              yaw:right&&Math.atan2(frameX.z*right.x-frameX.x*right.z,frameX.dot(right))*180/Math.PI};
          })};
      });
      // Pure measurement of captured world corners, shared with the source-only R3 counterexample.
      // Perspective-projecting a yawed center then adding an unprojected height mixes coordinates.
      const nativePlaneAlignment = (f, geometry, tol = .5) => {
        const keys = f.screen === 'home-v2-preview' ? ['preview-modifiers','preview-workout','preview-playlist']
          : f.screen === 'home-v2' && f.panel === 'home' ? ['v2-stats','v2-workouts','v2-community'] : [];
        if (!keys.length) return { keys, faces: [], violations: [] };
        const center = f.items.find(i => i.key === keys[1]), violations = [], faces = [];
        if (!center?.corners || center.corners.length !== 4 || !(center.h > 0) || center.hidden || !center.enabled)
          return { keys, faces, violations: [{ panel: keys[1], measurement: 'actual center-plane corners/face height absent' }] };
        const c = center.corners, up = c[0].map((v,n) => v-c[2][n]), height = Math.hypot(...up);
        if (!(height > 0)) return { keys, faces, violations: [{ panel: keys[1], measurement: 'degenerate actual center plane' }] };
        const origin = c[0].map((_,n) => c.reduce((sum,p) => sum+p[n],0)/4), unit = up.map(v=>v/height), px = height/center.h;
        for (const key of keys) {
          const face = f.items.find(i=>i.key===key);
          if (!face?.corners || face.corners.length !== 4) { violations.push({ panel:key,measurement:'actual primary-plane corners absent' });continue; }
          const ys = face.corners.map(p=>center.y-p.reduce((sum,v,n)=>sum+(v-origin[n])*unit[n],0)/px);
          const bounds = [Math.min(...ys),Math.max(...ys)]; faces.push({ key,bounds,worldPerDesignPixel:px });
          if (bounds[0] < geometry.centre.top-tol || bounds[1] > geometry.centre.bottom+tol)
            violations.push({ panel:key,bounds,centre:[geometry.centre.top,geometry.centre.bottom],basis:keys[1] });
        }
        return { keys,faces,violations };
      };
      const captureLayout=async label=>{
        const f=await readLayout(),geometry=await layoutFacts(page),alignment=nativePlaneAlignment(f,geometry);
        // Replace ONLY the invalid coplanar primary-face containment measurement. More is a
        // popover, not a full-height body. Keep every actual mesh rimGap/kitGap/bar finding.
        const violations=panelViolations(geometry).filter(v=>!v.bounds||(!alignment.keys.includes(v.panel)&&v.panel!=='v2-more'));
        violations.push(...alignment.violations);geometry.nativePlaneAlignment=alignment;
        layoutRows.push({label,...f,geometry,violations});writeFileSync(join(shotsOut,'xr-layout.json'),JSON.stringify(layoutRows,null,2));
        console.log('XR_LAYOUT',label,JSON.stringify({...f,items:f.items.filter(i=>i.target||i.kind==='panel'),violations}));
        ok(f.xr&&f.engineXr&&f.session&&f.sameSession,`${label}: same genuine MetaQuest3-installed XR session remains active`);
        ok(violations.length===0,`${label}: actual drawn panel/bar clearance: ${JSON.stringify(violations)}`);
        await page.screenshot({path:join(shotsOut,`xr-layout-${label}.png`)});return f;
      };
      const available=(f,key)=>f.items.find(i=>i.key===key&&!i.hidden&&i.enabled&&!i.disabled&&i.live&&!i.blocked);
      const press=async key=>{
        stage=`Quest3 controller ${key}`;const f=await readLayout();
        if(!available(f,key))throw new Error(`Native XR target unavailable ${key}; actual targets=${JSON.stringify(f.items.filter(i=>i.target))}`);
        if(!traced.has(key)){await traceCallback(key);traced.add(key);}
        await page.evaluate(()=>{window.__xrLayoutAimStop=window.__ml.menu.hands.onState(s=>{
          window.__xrLayoutAimNative={input:s.input,wrists:s.wrists,ray:s.ray,
            hover:s.hover?.map(t=>t?.name??null),rects:s.rects?.map(([t,r])=>({name:t.name,disabled:t.disabled,hovered:t.hovered,rect:r}))};
        });});
        try {
          if(!await page.evaluate(aimController,key))throw new Error(`Native XR aim unavailable ${key}`);
          await page.waitForFunction(key=>[...window.__ml.kit.items].some(i=>i.alive&&!i.removing&&i.key===key&&i.target?.hover),key,{timeout:6000});
        } catch(error) {
          const native=await page.evaluate(()=>({state:window.__xrLayoutAimNative,
            targets:window.__ml.menu.hands.targets.map(t=>({name:t.name,hovered:t.hovered,disabled:t.disabled,enabled:t.entity?.enabled})),
            controller:(()=>{const c=window.__xrDevice.controllers.right;return {position:[c.position.x,c.position.y,c.position.z],quaternion:[c.quaternion.x,c.quaternion.y,c.quaternion.z,c.quaternion.w]};})()}));
          const failure={key,error:String(error),native,layout:await readLayout()};
          writeFileSync(join(shotsOut,'xr-layout-aim-failure.json'),JSON.stringify(failure,null,2));
          console.log('XR_LAYOUT_AIM_FAILURE',JSON.stringify(failure));throw error;
        } finally {await page.evaluate(()=>{window.__xrLayoutAimStop?.();delete window.__xrLayoutAimStop;});}
        await control('right','trigger',1);try{await page.waitForTimeout(120);}finally{await control('right','trigger',0);}await settle();
      };
      // Observe real app updates. Never alter input guards, callbacks, route, clock or scroll state.
      await page.evaluate(()=>{
        const ml=window.__ml,p=window.__xrLayoutGuards={frames:0,aggregateBusyFrames:0,seen:{partial:0,masked:0,hidden:0,modal:0},bad:[],active:true};
        p.sample=()=>{if(!p.active)return;p.frames++;
          // Aggregate busy is a settle diagnostic, not evidence that THIS target's region moves.
          const busy=ml.scrollBusy?.();
          if(busy)p.aggregateBusyFrames++;
          const items=[...ml.kit.items].filter(i=>i.alive&&!i.removing),modal=items.some(i=>i.key==='v2-more'&&!i.hidden&&i.root.enabled);
          const sample=p.snap && {frame:p.frames,now:performance.now(),busy,card:null,arrows:{}};
          if(sample){
            const card=items.find(i=>i.key===p.snap.key);
            if(card)sample.card={id:card.id,x:card.x,y:card.y};
            p.snap.updates.push(sample);
          }
          for(const i of items.filter(i=>i.target)){
            const physical=ml.menu.hands.targets.find(t=>t.name===i.id),raw=i.inputViewports??i.scrollViewports??[],vs=Array.isArray(raw)?raw:[raw];
            if(sample&&(i.key==='v2-carousel-prev'||i.key==='v2-carousel-next')){
              sample.arrows[i.key]={id:i.id,live:i.target.live,blocked:i.target.blocked,logicalDisabled:i.target.disabled,
                physicalPresent:Boolean(physical),physicalDisabled:physical?.disabled,rootEnabled:i.root.enabled,hidden:i.hidden};
            }
            const full=v=>i.x-i.w/2>=v.x-.01&&i.x+i.w/2<=v.x+v.w+.01&&i.y-i.h/2>=v.y-.01&&i.y+i.h/2<=v.y+v.h+.01;
            const overlap=v=>i.x+i.w/2>v.x&&i.x-i.w/2<v.x+v.w&&i.y+i.h/2>v.y&&i.y-i.h/2<v.y+v.h,categories=[];
            if(vs.length&&!vs.every(full))categories.push(vs.some(overlap)?'partial':'masked');
            // No public per-region motion.busy readback: do not classify unrelated targets.
            if(i.hidden||!i.root.enabled||i.want!==1)categories.push('hidden');
            if(modal&&/^(v2-(hero|card-)|preview-(song-|mod-))/.test(i.key??''))categories.push('modal');
            for(const type of categories){p.seen[type]++;if(i.target.live&&!i.target.disabled&&!i.target.blocked&&!physical?.disabled&&p.bad.length<40)
              p.bad.push({type,key:i.key,screen:window.__screen,frame:p.frames,live:i.target.live,disabled:i.disabled,logicalDisabled:i.target.disabled,hidden:i.hidden,want:i.want,show:i.show,rootEnabled:i.root.enabled,physicalPresent:Boolean(physical),physicalDisabled:physical?.disabled,viewports:vs});}
          }
        };ml.menu.app.on('update',p.sample);
      });
      const aimPoint=point=>page.evaluate(point=>{
        const ml=window.__ml,c=window.__xrDevice.controllers.right,R=ml.menu.context.camera.parent.getPosition();
        const o=[R.x+c.position.x,R.y+c.position.y,R.z+c.position.z],d=point.map((v,n)=>v-o[n]),L=Math.hypot(...d),q=[d[1]/L,-d[0]/L,0,1-d[2]/L],N=Math.hypot(...q);
        c.quaternion.set(...q.map(v=>v/N));
      },point);
      const drag=async(key,axis,direction)=>{
        stage=`Quest3 real controller ${axis} drag ${key}`;await page.evaluate(aimController,key);
        await page.waitForFunction(key=>[...window.__ml.kit.items].some(i=>i.alive&&!i.removing&&i.key===key&&i.target?.hover),key,{timeout:6000});
        const path=await page.evaluate(({key,axis,direction})=>{
          const i=[...window.__ml.kit.items].find(i=>i.alive&&!i.removing&&i.key===key),M=i.plate.getWorldTransform(),p=i.root.getPosition(),raw=i.scrollViewports??i.inputViewports,v=Array.isArray(raw)?raw[0]:raw;
          if(!v)throw new Error(`Native drag viewport absent: ${key}`);
          if(axis==='x')window.__xrLayoutGuards.snap={key,updates:[]};
          const offset=axis==='x'?0:4,span=(axis==='x'?v.w/i.w:v.h/i.h)*.55*direction;
          return {start:[p.x,p.y,p.z],delta:[M.data[offset]*span,M.data[offset+1]*span,M.data[offset+2]*span]};
        },{key,axis,direction});
        const before=await readLayout();await control('right','trigger',1);
        try{for(let n=1;n<=12;n++){await aimPoint(path.start.map((v,k)=>v+path.delta[k]*n/12));await page.waitForTimeout(35);}}
        finally{await control('right','trigger',0);}
        let settleError=null;
        try { await page.waitForFunction(()=>window.__ml.settled()&&!window.__ml.scrollBusy?.(),null,{timeout:20000}); }
        catch(error) { settleError=String(error); }
        ok(!settleError,`real ${axis} drag reaches genuine settled/non-busy state within existing20s: ${settleError??'settled'}`);
        const after=await captureLayout(`drag-${axis}-${direction}`);after.settleError=settleError;
        ok(after.screen===before.screen,`real ${axis} drag scrolls without activating content`);return {before,after};
      };
      const signature=f=>JSON.stringify(f.items.filter(i=>/^(v2-(hero|card-)|preview-song-)/.test(i.key??'')).map(i=>[i.key,i.x,i.y,i.text]));
      try{
        await grip('left',0);await grip('right',0);let home=await captureLayout('home-start');
        if(home.screen!=='home-v2'||home.panel!=='home')throw new Error('Layout continuation requires genuine final Home');
        if(!available(home,'v2-carousel-next'))await press('v2-carousel-prev');
        home=await readLayout();await press('v2-carousel-next');const next=await captureLayout('home-next');
        ok(signature(home)!==signature(next),'native carousel Next changes actual settled Home paint/positions');
        await press('v2-carousel-prev');const prev=await captureLayout('home-prev');
        ok(signature(prev)!==signature(next),'native carousel Prev changes actual settled Home paint/positions');
        const thumb=prev.items.find(i=>/^v2-card-/.test(i.key??'')&&available(prev,i.key));
        if(!thumb)throw new Error(`No live thumbnail drag target: ${JSON.stringify(prev.items.filter(i=>i.target))}`);
        const hd=await drag(thumb.key,'x',-1);ok(signature(hd.before)!==signature(hd.after),'real horizontal drag changes settled carousel/snap');
        const snap=signature(hd.after);await page.waitForTimeout(400);const after400=await captureLayout('carousel-after400');
        const motion=await page.evaluate(()=>{
          const guards=window.__xrLayoutGuards,trace=guards.snap;
          delete guards.snap;
          return trace;
        });
        const snapEvidence={settled:hd.after,after400,motion,settleError:hd.after.settleError,beforeSignature:snap,afterSignature:signature(after400)};
        writeFileSync(join(shotsOut,'xr-layout-snap.json'),JSON.stringify(snapEvidence,null,2));
        ok(signature(after400)===snap,'carousel remains naturally snapped without clock forcing');
        const whole=after400.items.filter(i=>/^v2-card-0-[0-8]$/.test(i.key)&&available(after400,i.key));
        if(whole.length!==1)throw new Error(`Expected one actionable snapped Home card, got ${whole.map(i=>i.key)}`);
        const expectedId=await page.evaluate(key=>[...window.__ml.kit.items].find(i=>i.alive&&!i.removing&&!i.hidden&&i.key===key).readPlaylist().id,whole[0].key);
        // Use live XR input frames to reach the brief reveal window. Never change the target or its clock.
        await page.evaluate(() => {
          const ml = window.__ml, controller = window.__xrDevice.controllers.right;
          const trace = window.__seatedEntry = { rows: [], done: false };
          let phase = 0;
          const trigger = value => { controller.updateButtonValue('trigger', value); phase++; };
          trace.stop = ml.menu.hands.onState(s => {
            if (s.input !== 'xr' || !s.ray) return;
            const i = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-mod-seated');
            if (!i) return;
            const physical = ml.menu.hands.targets.find(t => t.name === i.id);
            const hover = s.hover?.[0]?.name;
            trace.rows.push({ phase, id: i.id, time: performance.now(), show: i.show, enabled: i.root.enabled,
              logical: i.target ? { live: i.target.live, disabled: i.target.disabled, blocked: i.target.blocked } : null,
              physical: physical ? { disabled: physical.disabled } : null, ray: { ...s.ray }, hover,
              rect: s.rects.find(([t]) => t.name === i.id)?.[1] ?? null, pref: ml.state.prefs.modifiers.seated });
            if (phase === 0) {
              const p = i.root.getPosition(), origin = ml.menu.context.camera.parent.getPosition();
              const d = ['x','y','z'].map(k => p[k] - origin[k] - controller.position[k]);
              const length = Math.hypot(...d), q = [d[1]/length, -d[0]/length, 0, 1-d[2]/length];
              controller.quaternion.set(...q.map(v => v / Math.hypot(...q)));
              trigger(0);
            } else if (phase === 1 && !s.ray.pressed && !i.root.enabled && i.show === 0) trigger(1);
            else if (phase === 2 && s.ray.pressed) trigger(0);
            // Request at the first released hover. The actual pressed edge must still arrive before .9 below.
            else if (phase === 3 && !s.ray.pressed && i.show > 0 && i.show < .9 && hover === i.id) trigger(1);
            else if (phase === 4 && s.ray.pressed) trigger(0);
            if (i.show === 1 || trace.rows.length >= 80) { trace.stop(); trace.done = true; }
          });
        });
        let entryRows;
        try {
          await press(whole[0].key);await page.waitForFunction(()=>window.__screen==='home-v2-preview',null,{timeout:10000});
          await page.waitForFunction(() => window.__seatedEntry.done, null, { timeout: 6000 });
        } finally {
          entryRows = await page.evaluate(() => {
            const trace = window.__seatedEntry;
            if (!trace.done) trace.stop();
            window.__xrDevice.controllers.right.updateButtonValue('trigger', 0);
            return trace.rows;
          });
          writeFileSync(join(shotsOut, 'xr-layout-seated-entry.json'), JSON.stringify(entryRows, null, 2));
        }
        ok(Boolean(expectedId)&&await page.evaluate(()=>window.__ml.previewV2Model().playlist.id)===expectedId,
          `snapped ${whole[0].key} opens its own playlist ${expectedId}`);
        const preview=await captureLayout('preview-open'),planes=['preview-modifiers','preview-workout','preview-playlist'].map(key=>preview.items.find(i=>i.key===key));
        ok(planes.every(p=>p?.corners?.length===4&&Number.isFinite(p.width)),'actual left/center/right Preview world corners and physical widths collected');
        ok(Boolean(planes[1])&&Math.abs(planes[1].yaw)<.5,`actual center-plane zero yaw relative to native frame: ${JSON.stringify(planes.map(p=>p&&({key:p.key,width:p.width,yaw:p.yaw,corners:p.corners})))}`);
        console.log('GAP: no published hinge identity; raw plate world corners/orientations retained, inner-edge hinge not claimed.');
        await press('preview-songs-down');const down=await captureLayout('preview-down');ok(signature(preview)!==signature(down),'native Preview Down changes actual song positions');
        await press('preview-songs-up');const up=await captureLayout('preview-up');ok(signature(up)!==signature(down),'native Preview Up changes actual song positions');
        let dragStart=up,song=dragStart.items.find(i=>/^preview-song-\d+$/.test(i.key??'')&&available(dragStart,i.key));
        // At the true top, metadata leaves the first song partially masked and correctly disabled.
        // Reveal a whole row with the real registered control; never activate a partial target.
        if(!song){await press('preview-songs-down');dragStart=await captureLayout('preview-drag-start');song=dragStart.items.find(i=>/^preview-song-\d+$/.test(i.key??'')&&available(dragStart,i.key));}
        if(song){const vd=await drag(song.key,'y',1);ok(signature(vd.before)!==signature(vd.after),'real vertical drag changes actual Preview song positions');}
        else ok(false,'No live actual Preview song drag target after native Down; vertical drag remains unproved');
        const beforeHover=await readLayout();if(!await page.evaluate(aimController,'preview-mod-seated'))throw new Error(`Seated native target absent; keys=${JSON.stringify(beforeHover.items.map(i=>i.key))}`);
        await page.waitForFunction(()=>[...window.__ml.kit.items].some(i=>i.alive&&!i.removing&&i.key==='preview-mod-seated'&&i.target?.hover),null,{timeout:6000});
        await page.waitForTimeout(650);const seated=await captureLayout('seated-hover'),fresh=seated.items.filter(i=>i.enabled&&!i.hidden&&i.text.join(' ')!==beforeHover.items.find(b=>b.id===i.id)?.text.join(' '));
        ok(seated.items.some(i=>i.key==='preview-mod-seated'&&i.hover)&&fresh.some(i=>/seat/i.test(i.text.join(' '))&&i.text.join(' ').length>24),`native Seated hover paints useful description, not only label: ${JSON.stringify(fresh.map(i=>({key:i.key,text:i.text})))}`);
        const readSeat = () => page.evaluate(() => {
          const ml = window.__ml, seat = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-mod-seated');
          return { id: seat?.id, show: seat?.show, pref: ml.state.prefs.modifiers.seated };
        });
        const original = await readSeat();
        const visibleSeat = entryRows.find(r => r.show === 1 && r.enabled && r.rect && r.hover === r.id);
        const edge = phase => entryRows.find((r,n) => r.phase === phase && r.ray.pressed && entryRows[n-1]?.ray.pressed === false);
        const hiddenPress = edge(2), partialPress = edge(4);
        const unchanged = typeof original.pref === 'boolean' && entryRows.every(r => r.id === original.id && r.pref === original.pref);
        ok(unchanged && visibleSeat && hiddenPress && !hiddenPress.enabled && hiddenPress.show === 0 && !hiddenPress.rect && !hiddenPress.hover &&
          hiddenPress.ray.x >= visibleSeat.rect.left && hiddenPress.ray.x <= visibleSeat.rect.right &&
          hiddenPress.ray.y >= visibleSeat.rect.top && hiddenPress.ray.y <= visibleSeat.rect.bottom && entryRows.some(r => r.phase === 3 && !r.ray.pressed),
          'Fresh trigger inside eventual Seated bounds while hidden produces no hit or preference change');
        ok(unchanged && partialPress && partialPress.show > 0 && partialPress.show < .9 && partialPress.enabled && partialPress.rect &&
          partialPress.hover === original.id && entryRows.some(r => r.phase === 5 && !r.ray.pressed),
          'Fresh trigger on partially revealed Seated hovers without activation and releases');
        await press('preview-mod-seated'); const changed = await readSeat();
        await press('preview-mod-seated'); const restored = await readSeat();
        ok([original, changed, restored].every(s => s.id === entryRows[0]?.id && s.show === 1) && changed.pref === !original.pref && restored.pref === original.pref,
          `Visible Seated accepts both triggers on the same target: ${JSON.stringify([original, changed, restored])}`);
        await press('v2-nav-home');
        const footer=await readLayout(),catalog=['home','search','library','lobby','create','recordings','settings'];
        const visible=footer.items.filter(i=>/^v2-nav-(home|search|library|lobby|create|recordings|settings|more)$/.test(i.key??'')&&i.enabled&&!i.hidden&&i.want===1&&i.target).sort((a,b)=>a.x-b.x).map(i=>i.key.slice(7));
        // Derrick19:58 (confirmed C4): one overflow is direct; only2+ overflow use More.
        // These are explicit policy variants, not a fallback to a stale/disabled target.
        if(available(footer,'v2-nav-more')){
          await press('v2-nav-more');const more=await captureLayout('more-open');
          const destinations=more.items.filter(i=>/^v2-more-(home|search|library|lobby|create|recordings|settings)$/.test(i.key??'')&&available(more,i.key)).sort((a,b)=>a.y-b.y||a.x-b.x).map(i=>i.key);
          ok(visible.at(-1)==='more'&&destinations.length>=2,'trailing native More is used only for2+ overflowing destinations');
          ok(JSON.stringify([...visible.filter(id=>id!=='more'),...destinations.map(key=>key.slice(8))])===JSON.stringify(catalog),'visible footer plus overflow retain complete desktop order without duplicates');
          if(!destinations.length)throw new Error(`More has no native destinations: ${JSON.stringify(more.items.filter(i=>i.target))}`);
          for(const key of destinations){
            if(!(await readLayout()).items.some(i=>i.key==='v2-more'&&!i.hidden&&i.enabled))await press('v2-nav-more');
            await press(key);const f=await captureLayout(key),id=key.slice(8),route=['create','recordings'].includes(id)?`home-v2-${id}`:'home-v2';
            ok(f.screen===route&&(route!=='home-v2'||f.panel===id),`native ${key} opens current ${route}/${id}`);await press('v2-nav-home');
          }
        }else{
          ok(available(footer,'v2-nav-settings'),'single Settings overflow is shown directly, not alone behind More');
          ok(JSON.stringify(visible)===JSON.stringify(catalog),'direct native footer retains complete desktop order');
          await press('v2-nav-settings');const settings=await captureLayout('direct-settings');
          ok(settings.screen==='home-v2'&&settings.panel==='settings','native direct Settings reaches current shared Settings');await press('v2-nav-home');
          console.log('GAP: no genuine2+ overflow More state in this native profile; popup clearance/selection not proved here.');
        }
        // Run last: stick motion must not change the drag/snap or Preview samples above.
        stage='Quest3 native right thumbstick on Home';
        await settle();
        const strip=await readLayout();
        const card=strip.items.find(i=>/^v2-card-/.test(i.key??'')&&available(strip,i.key));
        const direction=available(strip,'v2-carousel-next')?1:available(strip,'v2-carousel-prev')?-1:0;
        if(!card||!direction||strip.panel!=='home'||strip.busy||!strip.settled)throw new Error('No idle Home strip with a live card and room to scroll');
        await page.evaluate(aimController,card.key);
        await page.waitForFunction(id=>[...window.__ml.kit.items].some(i=>i.id===id&&i.target?.hover),card.id,{timeout:6000});
        const stick=value=>page.evaluate(value=>window.__xrDevice.controllers.right.updateAxis('thumbstick','x-axis',value),value);
        const sampleStick=()=>page.evaluate(id=>{
          const ml=window.__ml,pad=ml.menu.app.xr.input.inputSources.find(s=>s.handedness==='right')?.gamepad;
          const i=[...ml.kit.items].find(i=>i.alive&&!i.removing&&i.id===id);
          return {frame:window.__xrLayoutGuards.frames,mapping:pad?.mapping,axis:pad?.axes[2],x:i?.x,y:i?.y,screen:window.__screen,panel:ml.homeV2State.panel};
        },card.id);
        const before=await sampleStick();
        let dead,held;
        try {
          await stick(.1*direction);await page.waitForTimeout(400);dead=await sampleStick();
          await stick(.7*direction);await page.waitForTimeout(650);held=await sampleStick();
        }finally{await stick(0);}
        await settle();
        const released=await sampleStick(),end=await captureLayout('home-stick-release');
        const samples={before,dead,held,released};
        writeFileSync(join(shotsOut,'xr-layout-stick.json'),JSON.stringify({id:card.id,direction,...samples},null,2));
        const native=(s,value)=>s.mapping==='xr-standard'&&Math.abs(s.axis-direction*value)<.01&&s.screen==='home-v2'&&s.panel==='home'&&Math.abs(s.y-before.y)<=.5;
        ok(native(before,0)&&native(dead,.1)&&dead.frame>before.frame&&Math.abs(dead.x-before.x)<=.5,'native right thumbstick stays within deadzone without moving Home');
        ok(native(held,.7)&&held.frame>dead.frame&&(dead.x-held.x)*direction>.5,'native right thumbstick moves the hovered strip in the requested direction');
        ok(native(released,0)&&released.frame>held.frame&&end.settled&&!end.busy,'native right thumbstick returns to neutral and Home reports idle');
      }finally{
        const g=await page.evaluate(()=>{const p=window.__xrLayoutGuards;p.active=false;window.__ml.menu.app.off('update',p.sample);return {frames:p.frames,aggregateBusyFrames:p.aggregateBusyFrames,seen:p.seen,bad:p.bad};});
        writeFileSync(join(shotsOut,'xr-layout-guards.json'),JSON.stringify(g,null,2));
        for(const[type,count]of Object.entries(g.seen)){if(count)ok(!g.bad.some(b=>b.type===type),`${type}: naturally observed logical/physical guards: ${JSON.stringify(g.bad.filter(b=>b.type===type))}`);else console.log(`GAP: no genuine ${type} precondition observed; not a pass.`);}
        console.log(`GAP: busy guards require target-to-region/motion correlation; published readback exposes only aggregate busy (${g.aggregateBusyFrames} frames). Carousel-card local-busy requirement remains unresolved, not a pass.`);
        console.log('GAP: mask paint/fade pixels and separate guarded negative-trigger trials are not proved by flag readback; no invented viewport or forced precondition.');
      }
    }
  } catch (error) {
    ok(false, `preshell XR regression stopped at ${stage}: ${error.message}`);
    await snapshot(`failure: ${stage}`); await shot('failure');
  } finally { await grip('left', 0); await grip('right', 0); }
}

homeV2Suite: if (homeV2Only && !xrPreshellOnly) {
if (desktopScrollOnly) {
  console.log('SCOPE: fresh webcam setup → guest Home → hovered vertical wheel, ArrowLeft and mouse drag. Other suites omitted, not passed.');
  mkdirSync(shotsOut, { recursive: true });
  const shot = name => page.screenshot({ path: join(shotsOut, `desktop-scroll-${name}.png`) });
  try {
    if (await screen() !== 'setup') throw new Error('Expected first-run setup, not a restored or fixture route');
    await step('setup-webcam', 'setup'); await step('ob-next', 'setup-webcam');
    await watchCalibrationLock(); await allowToTpose('desktop scroll');
    await checkCalibrationLock('desktop scroll'); await finishFirstRunOnboarding('home-v2', 'desktop scroll');
    if (await screen() !== 'home-v2') throw new Error('Calibration did not reach Home');
    await shot('start');
    for (const input of ['wheel', 'arrow', 'drag']) {
      const before = await centeredHomeCard();
      await page.mouse.move(before.cx, before.cy);
      if (input === 'wheel') await page.mouse.wheel(0, 240);
      else if (input === 'arrow') await page.keyboard.press('ArrowLeft');
      else {
        await page.mouse.down();
        try { await page.mouse.move(before.cx - 240, before.cy, { steps: 12 }); }
        finally { await page.mouse.up(); }
      }
      await settle();
      const after = await page.evaluate(id => {
        const ml = window.__ml, i = [...ml.kit.items].find(i => i.id === id && i.alive && !i.removing);
        return { screen: window.__screen, x: i?.x, y: i?.y, idle: ml.settled() && !ml.scrollBusy?.() };
      }, before.id);
      ok(after.screen === 'home-v2' && after.idle && Math.abs(after.y - before.y) <= .5 && (after.x - before.x) * (input === 'arrow' ? 1 : -1) > .5,
        `${input}: hovered strip moves horizontally without moving its parent or opening a card: ${JSON.stringify({before,after})}`);
      await shot(input);
    }
    const center = await centeredHomeCard();
    // Disabled peeks have no hit rect. Interpolate between the two coplanar card roots instead.
    const peeks = await page.evaluate(id => {
      const { kit, menu } = window.__ml, items = [...kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.root.enabled && /^v2-card-0-[0-8]$/.test(i.key));
      const card = items.find(i => i.id === id), rect = menu.app.graphicsDevice.canvas.getBoundingClientRect();
      return items.filter(i => i !== card).flatMap(i => {
        const v = i.inputViewports[0], left = Math.max(i.x - i.w / 2, v.x), right = Math.min(i.x + i.w / 2, v.x + v.w);
        if (right <= left || right - left >= i.w) return [];
        const fraction = ((left + right) / 2 - card.x) / (i.x - card.x);
        const world = card.root.getPosition().clone().lerp(card.root.getPosition(), i.root.getPosition(), fraction);
        const p = menu.context.camera.camera.worldToScreen(world);
        if (p.x < 0 || p.x >= rect.width || p.y < 0 || p.y >= rect.height) return [];
        return [{ id: i.id, key: i.key, x: rect.left + p.x, y: rect.top + p.y }];
      });
    }, center.id);
    ok(peeks.length === 2, `Two adjacent clipped cards: ${JSON.stringify(peeks)}`);
    for (const peek of peeks) {
      await page.mouse.move(peek.x, peek.y); await page.waitForTimeout(250);
      const inert = await page.evaluate(id => {
        const { kit, menu } = window.__ml, i = [...kit.items].find(i => i.id === id), t = menu.hands.targets.find(t => t.name === id);
        return Boolean(i?.disabled && t?.disabled && !t.hovered && !i.target?.hover && !menu.hands.targetsOnScreen()[id]);
      }, peek.id);
      await shot(`hover-${peek.key}`);
      await page.mouse.click(peek.x, peek.y); await settle();
      ok(inert && await screen() === 'home-v2' && (await centeredHomeCard()).id === center.id, `${peek.key}: clipped hover and click inert`);
    }
    // Walk both category boundaries, then return to the drag selection for the short click.
    const start = Number(center.key.split('-').at(-1));
    if (start < 0 || start > 8) throw new Error(`Unknown carousel selection ${center.key}`);
    let current = center, index = start;
    for (const stop of [0, 8, start]) {
      while (index !== stop) {
        const step = Math.sign(stop - index);
        if (!await click(step > 0 ? 'v2-carousel-next' : 'v2-carousel-prev')) throw new Error(`Missing arrow at ${index}`);
        await settle();
        current = await centeredHomeCard();
        index += step;
        ok(current.key === `v2-card-0-${index}`, `Native carousel step to ${index}: ${current.key}`);
      }
      if (stop === 0 || stop === 8) {
        const blocked = await page.evaluate(key => {
          const { kit, menu } = window.__ml;
          const arrow = [...kit.items].find(i => i.alive && !i.removing && i.key === key);
          return Boolean(arrow?.disabled && menu.hands.targets.find(t => t.name === arrow.id)?.disabled && !menu.hands.targetsOnScreen()[arrow.id]);
        }, stop === 0 ? 'v2-carousel-prev' : 'v2-carousel-next');
        ok(blocked, `Outward arrow disabled at ${stop}`);
        await shot(`limit-${stop}`);
      }
    }
    await page.mouse.click(current.cx, current.cy);
    await settle();
    const opened = await page.evaluate(() => window.__screen === 'home-v2-preview' && window.__ml.previewV2Model().playlist.id);
    ok(center.playlistId && opened === center.playlistId, `Short click on ${center.key} opens ${center.playlistId}, got ${opened}`);
    await shot('opened');
  } catch (error) {
    ok(false, `Desktop scroll journey stopped: ${error.message}`); await shot('failure');
  }
  break homeV2Suite;
}
async function centeredHomeCard() {
  return page.evaluate(() => {
    const ml = window.__ml, targets = ml.menu.hands.targetsOnScreen();
    const cards = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.root.enabled && !i.disabled && i.target?.live && !i.target.disabled && !i.target.blocked && /^v2-card-0-[0-8]$/.test(i.key) && targets[i.id])
      .map(i => {
        const r = targets[i.id], playlistId = i.readPlaylist().id;
        if (!playlistId || playlistId === 'daily') throw new Error(`Invalid history identity: ${i.key} ${playlistId}`);
        // Fully visible neighbors are tappable too. Measure in strip coordinates, not projected screen pixels.
        const v = i.inputViewports?.find(v => i.x - i.w / 2 >= v.x - .01 && i.x + i.w / 2 <= v.x + v.w + .01
          && i.y - i.h / 2 >= v.y - .01 && i.y + i.h / 2 <= v.y + v.h + .01);
        if (!v) throw new Error(`Live Home card outside its input viewport: ${i.key}`);
        const distance = Math.hypot(i.x - (v.x + v.w / 2), i.y - (v.y + v.h / 2));
        return { id: i.id, key: i.key, playlistId, distance, x: i.x, y: i.y, cx: (r.left+r.right)/2, cy: (r.top+r.bottom)/2 };
      }).filter(p => p.cx > 0 && p.cx < innerWidth && p.cy > 0 && p.cy < innerHeight);
    cards.sort((a, b) => a.distance - b.distance);
    if (!cards.length || ml.scrollBusy?.() || cards[0].distance === cards[1]?.distance)
      throw new Error(`Expected a settled Home card nearest the strip center: ${JSON.stringify(cards)}`);
    return cards[0];
  });
}
console.log('Home v2 · fixtures initialise independent cases; journeys use native mouse targets');
// The single mode action retains its root as input/XR changes.
const sharedBarKeys = ['v2-top-bar', 'v2-utility-mode', 'v2-utility-calibrate', 'v2-utility-sound', ...['home', 'search', 'library', 'settings', 'create', 'recordings', 'lobby', 'more'].map(n => `v2-nav-${n}`)];
await page.evaluate(keys => {
  window.__mlV2Seed = structuredClone(window.__ml.homeV2State); window.__mlV2World = window.__ml.menu;
  // More is an overflow fallback (Quest 3 item 16): the nav keys present depend on what fits.
  window.__mlV2BarRoots = keys.filter(key => !key.startsWith('v2-nav-') || [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === key)).map(key => {
    const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
    if (!i) throw new Error(`Missing persistent bar item: ${key}`);
    return { key, id: i.id, root: i.root };
  });
}, sharedBarKeys);
// Main rebuilds bar geometry only on flat/narrow/XR geometry changes, not menu
// navigation. Rebase identity only at those explicit test-owned resize boundaries.
async function rebaseSharedBars(target = page) {
  const page = target;
  await settle(page);
  await page.evaluate(keys => {
    // A resize can switch between all nav items and the phone's More overflow, so re-derive which nav keys exist.
    window.__mlV2BarRoots = keys.filter(key => !key.startsWith('v2-nav-') || [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === key)).map(key => {
      const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
      if (!i) throw new Error(`Missing resized shared bar item: ${key}`);
      return { key, id: i.id, root: i.root };
    });
  }, sharedBarKeys);
}
const v2 = () => page.evaluate(() => structuredClone(window.__ml.homeV2State));
const liveText = () => page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden)
  .flatMap(i => window.__mlDrawnText.get(i.canvas) || []).join(' '));
const cards = row => page.evaluate(row => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && !i.disabled && i.root.enabled && i.key?.startsWith(`v2-card-${row}-`)).map(i => i.key).sort(), row);
// VR legibility lint (Derrick/C4 Dec 6 00:30–00:47) on every visited screen of the approved scope:
// drawn text >= TEXT_MIN, live targets >= TARGET_MIN, >= TARGET_GAP between adjacent targets and strokes >= STROKE_MIN,
// all from the live kit profile (kit.metrics: desktop 14/44/12, phone 22/75/16, VR 25/75/25; tools/legibility.mjs).
const LINT_ROUTES = new Set(['home-v2', 'home-v2-info', 'home-v2-preview', 'home-v2-theme', 'home-v2-audio', 'home-v2-camera-controls', 'home-v2-achievements', 'home-v2-calibration',
  'home-v2-create', 'home-v2-recordings', 'home-v2-avatar', 'home-v2-icon', 'settings-multiplayer', 'settings-friends', 'settings-data', 'safety-confirm', 'safety-report',
  'account-data-download', 'account-data-delete', 'privacy-policy', 'pause', 'pause-calibration', 'between', 'confirm',
  'setup', 'setup-webcam', 'setup-vr', 'tpose', 'age', 'country', 'multiplayer-options', 'signin', 'handle', 'avatar',
  'u13-parent', 'u13-pending', 'u13-approved', 'u13-parent-dashboard', 'u13-parent-confirm']);
const lintSeen = new Map();
async function checkLegibility(target = page) {
  const page = target, s = await target.evaluate(() => window.__screen);
  if (!LINT_ROUTES.has(s)) return;
  const r = await lint(page), key = `${s}:${r.profile}:${JSON.stringify([r.texts, r.targets, r.gaps, r.strokes, r.seen])}`;
  if (lintSeen.has(key)) return; // one assertion per distinct screen result keeps the log readable
  lintSeen.set(key, true);
  ok(lintClean(r), `legibility on ${s} (${r.profile}): text, targets, gaps and strokes at the profile's minimums${lintClean(r) ? '' : ' ' + lintSummary(r)}`);
}
async function checkpoint(target = page) {
  const page = target;
  await settle(page); await checkText(page); await checkLegibility(page);
  if (!['play', 'pause', 'pause-calibration', 'between', 'confirm'].includes(await page.evaluate(() => window.__screen))) {
    ok(!await page.locator('#vr').isVisible(), 'Home review menus hide the redundant floating VR control');
    ok(await page.evaluate(() => {
      const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
      return window.__mlV2BarRoots.every(b => live.filter(i => i.key === b.key).length === 1
        && live.some(i => i.key === b.key && i.id === b.id && i.root === b.root));
    }), 'all nine shared bar items retain root identity across actual menu transitions');
    ok(await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden)
      .every(i => i.key?.startsWith('v2-nav-')
        || (window.__screen === 'home-v2-preview' && i.key === 'difficulty-back'
          && [...window.__ml.kit.items].some(p => p.alive && !p.removing && !p.hidden && p.key === 'difficulty' && p.kind === 'panel' && p.root.enabled))
        || (!['Back', 'Home'].includes(i.label) && !/-(back|home)$/.test(i.key)))), 'shared menus omit redundant per-screen Back/Home targets (Preview picker local Back is dismissal)');
    ok(await part('account-chip', page) === null, 'Home review has no duplicate legacy account chip');
  }
}
async function change(name) { await click(name); await checkpoint(); }
async function pickDifficulty(provider, level, song = false, capture = null) {
  const row = song ? 'preview-song-difficulty' : 'preview-difficulty';
  await change(row);
  ok(!await part('beatsaver-0') && !await part('beatsaver-1')
    && !!await part('provider-aerobeat') && !!await part('provider-beatsaver'), 'picker has provider headers and no BeatSaver Auto/Easy');
  ok(!(await part('provider-beatsaver'))?.text.join(' ').includes('Coming'), 'BeatSaver provider has no retired Coming label');
  const supplied = await page.evaluate(song => {
    const model = window.__ml.previewV2Model();
    return song ? model.playlist.songs.map(s => s.settings) : [model.settings];
  }, song);
  // Demo has no real stored-map binding. Read host capability/mask; never fabricate playable BeatSaver data.
  // The editor selection is SDK-local, so only infer song blocking shared by every actual song.
  ok(supplied.length > 0 && supplied.every(Boolean), 'picker has authoritative host settings');
  const blockedLevels = [2, 3, 4, 5].filter(n => supplied.length > 0 && supplied.every(s => s && (s.beatsaverAvailable !== true
    || (s.beatsaverDifficulties !== undefined && !s.beatsaverDifficulties.includes(n)))));
  for (const n of blockedLevels) {
    const cell = await part(`beatsaver-${n}`);
    ok(cell && !cell.interactive, `BeatSaver ${n} is disabled by host capability/package mask`);
  }
  // The native list remembers its page. Capture the AeroBeat start, then physically page to BeatSaver.
  await revealPreview('provider-aerobeat'); await checkpoint();
  if (capture) {
    mkdirSync(shotsOut, { recursive: true });
    await page.screenshot({ path: join(shotsOut, `${capture}.png`) });
    console.log('PREVIEW35_PICKER_CAPTURE', JSON.stringify({ capture, row,
      aerobeat: await part('provider-aerobeat'), beatsaver: await part('provider-beatsaver') }));
  }
  if (blockedLevels.length) {
    const blockedKey = `beatsaver-${blockedLevels[0]}`;
    const before = await page.evaluate(() => JSON.stringify({ prefs: window.__ml.state.prefs, overrides: window.__ml.state.songOverrides }));
    await revealPreview(blockedKey); await checkpoint();
    const blockedPoint = await page.evaluate(key => {
      const ml = window.__ml, i = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
      const v = i?.scrollViewports?.[0];
      // Disabled cells have no hands hit rectangle. Require the whole native cell, not a clipped projection.
      if (!i || !v || i.hidden || !i.root.enabled || i.show < .99 || ml.scrollBusy?.()
        || i.x - i.w / 2 < v.x - .01 || i.x + i.w / 2 > v.x + v.w + .01
        || i.y - i.h / 2 < v.y - .01 || i.y + i.h / 2 > v.y + v.h + .01) return null;
      const p = ml.menu.context.camera.camera.worldToScreen(i.root.getPosition()), c = ml.menu.app.graphicsDevice.canvas, r = c.getBoundingClientRect();
      const x = r.left + p.x * r.width / c.width, y = r.top + p.y * r.height / c.height;
      return Number.isFinite(x) && Number.isFinite(y) && p.z > 0
        && x >= Math.max(0, r.left) && x <= Math.min(innerWidth, r.right)
        && y >= Math.max(0, r.top) && y <= Math.min(innerHeight, r.bottom) ? { x, y } : null;
    }, blockedKey);
    ok(!!blockedPoint, 'host-disabled cell is whole and projected for physical press');
    if (capture && blockedPoint) {
      await page.screenshot({ path: join(shotsOut, `${capture}-beatsaver.png`) });
      console.log('PREVIEW35_PICKER_BEATSAVER_CAPTURE', JSON.stringify({ capture: `${capture}-beatsaver`, row,
        point: blockedPoint, beatsaver: await part('provider-beatsaver'), cell: await part(blockedKey), supplied }));
    }
    if (blockedPoint) {
      await page.mouse.click(blockedPoint.x, blockedPoint.y); await page.mouse.move(-10, -10); await checkpoint();
      ok(await page.evaluate(() => JSON.stringify({ prefs: window.__ml.state.prefs, overrides: window.__ml.state.songOverrides })) === before
        && !!await part('provider-aerobeat') && !await part('premium-tip'), 'physical host-disabled BeatSaver press is inert and keeps picker open');
    }
  }
  await change(`${provider}-${level}`);
  const label = ['Auto', 'Easy', 'Medium', 'Hard', 'Expert', 'Expert+'][level];
  ok((await part(row))?.text.includes(`${label} ● ${provider === 'beatsaver' ? 'BeatSaver' : 'AeroBeat'}`), 'atomic difficulty/provider choice is displayed');
}
async function checkpointNoBars() { await settle(); await checkText(); await checkLegibility(); }
/** Settings from the bottom nav: its own nav item (desktop/VR), else More where a phone's kit overflow holds it.
 * Declared beside checkpoint(): both live in the Home v2 block scope. */
async function navSettings() { await openNavSection('settings'); await checkpoint(); }
async function returnToSettings() {
  ok(await part('v2-utility-back') === null, 'Settings descendants omit header Back');
  await stepSettings('home-v2');
  ok((await v2()).panel === 'settings', 'Settings navigation restores the grid');
}
async function hoverTooltip(key, expected, panelKey) {
  await revealModifier(key); await settle(); // a Modifiers row may be paged off the visible rows
  const before = (await part(panelKey))?.text;
  const point = await page.evaluate(key => {
    const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
    const r = i && window.__ml.menu.hands.targetsOnScreen()[i.id];
    return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
  }, key);
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    const why = await page.evaluate(key => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
      return i ? { x: i.x, y: i.y, w: i.w, h: i.h, hidden: i.hidden, enabled: i.root.enabled, disabled: i.disabled, locked: i.locked,
        target: Boolean(i.target), targetDisabled: i.target?.disabled, viewport: i.scrollViewports?.[0] } : { missing: true }; }, key);
    ok(false, `Tooltip source is not projected after native chevron reveal: ${key} ${JSON.stringify(why)}; hover assertions NOT EXERCISED, not accepted`);
    return; // preserve failure/exit1 but do not abort subsequent required Home/History/IWER phases
  }
  await page.mouse.move(point.x, point.y); await page.waitForTimeout(250);
  // The shared tooltip fades in over several frames; wait for it to finish rather than a fixed delay (busy hosts).
  await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'v2-tooltip' && !i.hidden
    && i.mats.length && i.mats.every(m => (m.getParameter('uAlpha')?.data ?? 0) > 0.9)), null, { timeout: 3000 }).catch(() => {});
  const result = await page.evaluate(() => {
    const tips = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && i.key === 'v2-tooltip');
    return tips.map(i => ({ hidden: i.hidden, enabled: i.root.enabled, text: window.__mlDrawnText.get(i.canvas) || [],
      alpha: i.mats.map(m => m.getParameter('uAlpha')?.data) }));
  });
  ok(result.length === 1 && !result[0].hidden && result[0].enabled && result[0].text.join(' ') === expected
    && result[0].alpha.length > 0 && result[0].alpha.every(n => Number.isFinite(n) && n > 0.9), `${key} real hover draws correct text on the one visible shared v2-tooltip: ${JSON.stringify(result)}`);
  ok(JSON.stringify((await part(panelKey))?.text) === JSON.stringify(before), `${key} tooltip does not paint extra text onto its owning panel`);
  await page.mouse.move(-10, -10); await checkpoint();
  ok((await part('v2-tooltip'))?.hidden === true, `${key} tooltip hides after native pointer leave`);
}
// Preview modifiers draw no subtext. One-handed and Lane Changes are single cycling pills;
// check both the host-supplied current value and the value actually drawn by the kit.
/** The PreviewModifier the host last supplied to the shared screen for row id (selected/locked/disabled/hand/rate). */
const modModel = id => page.evaluate(id => window.__ml.previewV2Model()?.modifiers.find(m => m.id === id) ?? null, id);
/** Kit-drawn switch of a Preview modifier row: its 54×30 knob (r12) sits right when ON, left when OFF; null = no switch drawn (locked). */
const modToggle = key => page.evaluate(key => {
  const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
  if (!i) return null;
  const [W, H] = i.plateSize ?? [i.w, i.h];
  const knobs = (window.__mlDrawnArcs.get(i.canvas) || []).filter(a => Math.abs(a[2] - 12) < 0.01 && Math.abs(a[1] - H / 2) < 0.5);
  const on = knobs.some(a => Math.abs(a[0] - (W - 35)) < 0.5), off = knobs.some(a => Math.abs(a[0] - (W - 59)) < 0.5);
  return on === off ? null : on;
}, key);
/** Read the actual cycling pill, including a split copy when the native hit target is separate. */
const modifierCopy = id => page.evaluate(id => {
  const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing);
  const i = live.find(i => i.key === `preview-mod-${id}-copy`) ?? live.find(i => i.key === `preview-mod-${id}`);
  return i ? window.__mlDrawnText.get(i.canvas) || [] : null;
}, id);
const LANE_TIPS = {
  off: 'Only the center lane appears in front of you',
  90: 'VR Only: An enhanced workout where notes appear to your sides',
  360: 'VR Only: An immersive workout where notes appear around you',
};
const surface = key => page.evaluate(key => {
  const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === key);
  if (!i) return null;
  const pixels = i.canvas.getContext('2d').getImageData(0, 0, i.canvas.width, i.canvas.height).data;
  let drawn = 0;
  for (let n = 3; n < pixels.length; n += 4) if (pixels[n] > 0) drawn++;
  return { x: i.x, y: i.y, w: i.w, h: i.h, kind: i.kind, glass: i.glassMats.length,
    coverage: drawn / (i.canvas.width * i.canvas.height),
    edgeAlpha: pixels[((Math.floor(i.canvas.height / 2) * i.canvas.width) + 4) * 4 + 3], cornerAlpha: pixels[3],
    fills: window.__mlDrawnFills.get(i.canvas) || [], strokes: window.__mlDrawnStrokes.get(i.canvas) || [],
    arcs: window.__mlDrawnArcs.get(i.canvas) || [], ink: window.__mlDrawnInk.get(i.canvas) || [] };
}, key);
// Read the coloured canvas itself, never the outer glass mesh or a declared padding token.
async function checkInnerPadding(panelKey, contentKeys) {
  const measured = await page.evaluate(({ panelKey, contentKeys }) => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
    const panel = live.find(i => i.key === panelKey);
    if (!panel) return null;
    const c = panel.canvas, data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let left = c.width, top = c.height, right = -1, bottom = -1;
    // Dominant rendered interior colour supports both tinted Home and legacy kit panels.
    // The glass is a separate mesh, never included in these canvas pixels.
    const colours = new Map();
    for (let n = 0; n < data.length; n += 4) if (data[n + 3] > 8) {
      const rgb = `${data[n]},${data[n + 1]},${data[n + 2]}`; colours.set(rgb, (colours.get(rgb) || 0) + 1);
    }
    const dominant = [...colours].sort((a, b) => b[1] - a[1])[0]?.[0]?.split(',').map(Number);
    if (!dominant) return { invalid: 'No rendered inner background' };
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const n = (y * c.width + x) * 4;
      if (dominant.every((v, channel) => Math.abs(data[n + channel] - v) <= 2) && data[n + 3] > 8) {
        left = Math.min(left, x); right = Math.max(right, x + 1); top = Math.min(top, y); bottom = Math.max(bottom, y + 1);
      }
    }
    if (right < left) return { invalid: 'No actual coloured inner background pixels' };
    const design = (i, r) => {
      const ctx = window.__ml.menu.context, pc = window.__ml.kit.pc, depth = i.depth ?? 1.75;
      const origin = ctx.worldAt(800, 500, depth);
      const dx = ctx.worldAt(801, 500, depth).sub(origin), dy = ctx.worldAt(800, 501, depth).sub(origin);
      const xx = dx.dot(dx), xy = dx.dot(dy), yy = dy.dot(dy), determinant = xx * yy - xy * xy;
      // Use the runtime's pc.Vec3, not authored w/h.
      // The real plate transform includes ring0.7 scale, framing and current root lift.
      const transform = i.plate.getWorldTransform();
      const corners = [[r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom]].map(([x, y]) => {
        const world = transform.transformPoint(new pc.Vec3(x / i.canvas.width - 0.5, 0.5 - y / i.canvas.height, 0)).sub(origin);
        const alongX = world.dot(dx), alongY = world.dot(dy);
        return { x: 800 + (alongX * yy - alongY * xy) / determinant,
          y: 500 + (alongY * xx - alongX * xy) / determinant };
      });
      return { left: Math.min(...corners.map(p => p.x)), right: Math.max(...corners.map(p => p.x)),
        top: Math.min(...corners.map(p => p.y)), bottom: Math.max(...corners.map(p => p.y)) };
    };
    const inner = design(panel, { left, right, top, bottom });
    const rows = [];
    for (const i of [panel, ...contentKeys.map(key => live.find(i => i.key === key))]) {
      if (!i) { rows.push({ invalid: 'Missing native content' }); continue; }
      const ink = window.__mlDrawnInk.get(i.canvas) || [];
      if (i === panel) {
        for (const r of ink) rows.push({ key: i.key, text: r.text, ...design(i, r) });
      } else {
        const c = i.canvas, pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let left = c.width, right = -1, top = c.height, bottom = -1;
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (pixels[(y * c.width + x) * 4 + 3] > 8) {
          left = Math.min(left, x); right = Math.max(right, x + 1); top = Math.min(top, y); bottom = Math.max(bottom, y + 1);
        }
        if (right >= left) rows.push({ key: i.key, ...design(i, { left, right, top, bottom }) });
      }
    }
    return { inner, rows: rows.map(r => r.invalid ? r : { key: r.key, text: r.text,
      gaps: [r.left - inner.left, inner.right - r.right, r.top - inner.top, inner.bottom - r.bottom] }) };
  }, { panelKey, contentKeys });
  ok(!!measured && !measured.invalid && measured.rows.length > 0 && measured.rows.every(r => !r.invalid && r.gaps.every(n => Number.isFinite(n) && n >= 24 - 0.5)),
    `${panelKey} actual coloured-inner background to rendered content has24px minimum padding: ${JSON.stringify(measured)}`);
}
async function checkFrozenRowArrows(narrow = false, two = false) {
  // R2: arrows 48 inside the live Workouts panel edges (the kit column slot sets its width; 468/1132 on a 760 panel).
  for (let row = 0; row < (two ? 2 : 3); row++) for (const direction of ['prev', 'next']) {
    const panel = await surface('v2-workouts'), shift = panel ? panel.y - panel.h / 2 - 198 : 0;
    const x = panel ? panel.x + (direction === 'prev' ? -1 : 1) * (panel.w / 2 - 48) : NaN;
    const a = await surface(`v2-row-${direction}-${row}`), y = shift + (two ? 355 + row * 290 : 330 + row * 210);
    ok(!!a && Math.abs(a.x - x) < 0.01 && a.y === y, `R2 ${narrow ? 'narrow' : 'wide'} ${direction} row${row} position stays 48 inside the panel edge (${x}/${y}); enlarge the panel, not the buttons`);
  }
}
async function checkModeAction(input) {
  const result = await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
    const modes = live.filter(i => ['v2-utility-mode', 'v2-utility-fullscreen', 'v2-utility-vr'].includes(i.key));
    const rects = window.__ml.menu.hands.targetsOnScreen();
    return { modes: modes.map(i => i.key), native: modes.every(i => i.target && !i.disabled && rects[i.id]),
      calibrate: live.some(i => i.key === 'v2-utility-calibrate' && i.target && rects[i.id]), input: window.__ml.state.input, xr: window.__ml.menu.xr.active };
  });
  ok(result.modes.length === 1 && result.native && result.calibrate && result.input === input
    && result.modes[0] === 'v2-utility-mode', `one current mode action plus the Calibrate icon: ${JSON.stringify(result)}`);
}
async function checkFooter() {
  const result = await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
    const nav = live.filter(i => /^v2-nav-(?!bg$)/.test(i.key)), rects = window.__ml.menu.hands.targetsOnScreen();
    const panels = live.filter(i => i.kind === 'panel' && i.glassMats.length && i.y > 850);
    return { panels: panels.map(i => i.key), controls: nav.map(i => ({ key: i.key, glass: i.glassMats.length, native: !!i.target && !i.disabled && !!rects[i.id] })) };
  });
  ok(result.panels.length === 1 && JSON.stringify(result.controls.map(i => i.key.slice(7))) === JSON.stringify(NAV_SEVEN) && result.controls.every(i => i.glass === 0 && i.native),
    `one combined footer panel holds seven genuine native targets with no More (Quest 3 item 16: ${NAV_SEVEN.join(' · ')}): ${JSON.stringify(result)}`);
  if (result.panels.length === 1) await checkInnerPadding(result.panels[0], result.controls.map(i => i.key));
}
async function checkStatsBaseline() {
  const result = await page.evaluate(() => {
    const live = key => [...window.__ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === key);
    const stats = live('v2-stats'), points = live('v2-points');
    if (!stats || !points) return null;
    const rows = window.__mlDrawnInk.get(stats.canvas) || [], level = rows.find(r => r.text === String(window.__ml.state.account === 'guest' ? 0 : window.__ml.homeV2State.level) && r.y > 300);
    const number = (window.__mlDrawnInk.get(points.canvas) || [])[0];
    const baseline = (i, r) => i.y - i.h / 2 + r.baseline * i.h / i.canvas.height;
    return level && number ? { level: baseline(stats, level), points: baseline(points, number) } : null;
  });
  ok(!!result && Math.abs(result.level - result.points) <= 0.5, `actual POINTS/LEVEL number baselines align: ${JSON.stringify(result)}`);
}
async function checkArrowClearance(row) {
  const clearance = await page.evaluate(row => {
    const items = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
    const rects = window.__ml.menu.hands.targetsOnScreen();
    const rowCards = items.filter(i => !i.disabled && i.key?.startsWith(`v2-card-${row}-`)).sort((a, b) => a.x - b.x);
    return ['prev', 'next'].map((direction, n) => {
      const arrow = items.find(i => i.key === `v2-row-${direction}-${row}`), card = n ? rowCards.at(-1) : rowCards[0];
      const a = arrow && rects[arrow.id], c = card && rects[card.id];
      if (!a || !c) return null;
      const gap = n ? a.left - c.right : c.left - a.right;
      return { gap, designGap: gap * arrow.w / (a.right - a.left), min: window.__ml.kit.metrics.TARGET_GAP };
    });
  }, row);
  // Clearance is the live profile's TARGET_GAP (VR 25 · phone 16 · desktop 12; the 24 was the VR-era band padding).
  ok(clearance.every(r => r && Number.isFinite(r.designGap) && r.gap > 0 && r.designGap >= Math.min(24, r.min) - 0.1), `row ${row} actual arrow/card hit regions do not overlap and keep the profile TARGET_GAP design-px clearance normalized to live arrow scale: ${JSON.stringify(clearance)}`);
}
async function checkCommunityRows(feed) {
  const keys = await page.evaluate(feed => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && !i.peeking && (feed === 'friends' ? i.key?.startsWith('v2-friend-') : /^v2-activity-\d+$/.test(i.key))).map(i => i.key), feed);
  ok(keys.length > 0, `${feed} has actual visible rows`);
  for (const key of keys) {
    const row = await surface(key);
    ok(!!row && row.edgeAlpha > 0 && row.edgeAlpha < 255 && row.cornerAlpha < row.edgeAlpha, `${key} actual pixels have a translucent rounded row background`);
    const children = await page.evaluate(({ key, feed }) => {
      const suffix = key.slice((feed === 'friends' ? 'v2-friend-' : 'v2-activity-').length);
      return [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && (feed === 'friends'
        ? i.key === `v2-join-${suffix}`
        : i.key?.startsWith(`v2-react-${suffix}-`) || [`v2-activity-cover-${suffix}`, `v2-activity-achievement-${suffix}`].includes(i.key))).map(i => i.key);
    }, { key, feed });
    await checkInnerPadding(key, children);
  }
  const content = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && (/^v2-(friend-|join-|activity-\d|react-|community-(friends|activity)$|friends-(up|down)$|activity-(up|down)$)/.test(i.key))).map(i => i.key));
  await checkInnerPadding('v2-community', content);
}
async function clearControl(key) {
  const s = await surface(key);
  // Filled glyph ink (for example headset lenses) is legitimate; a mat fills
  // most of the canvas. Check actual transparency, not a noMat metadata flag.
  ok(!!s && s.glass === 0 && s.coverage < 0.4, `${key} has no separate glass or filled button mat (ink coverage ${s?.coverage})`);
}
async function circularArrow(key) {
  await clearControl(key);
  const s = await surface(key);
  ok(!!s && s.fills.length === 0 && s.arcs.some(a => Math.abs(a[4] - a[3]) >= Math.PI * 2 - 0.01) && s.strokes.length > 0,
    `${key} draws an unfilled stroked circle`);
}
async function edgeClick(key, readState) {
  const before = JSON.stringify(await readState()), s = await surface(key), p = await part(key);
  ok(p?.disabled === true && !p.interactive, `${key} is disabled at its limit`);
  ok(!!s && s.strokes.includes('#708392'), `${key} draws the shared disabled grey outline`);
  // Disabled targets may be omitted from the hands registry. Project the actual
  // part centre and click it anyway; never invoke the handler or inject an offset.
  const point = await page.evaluate(key => {
    const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
    if (!i) return null;
    const p = window.__ml.menu.context.camera.camera.worldToScreen(i.root.getPosition());
    const canvas = window.__ml.menu.app.graphicsDevice.canvas, rect = canvas.getBoundingClientRect();
    return { x: rect.left + p.x * rect.width / canvas.width, y: rect.top + p.y * rect.height / canvas.height };
  }, key);
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) throw new Error(`Disabled arrow not projected: ${key}`);
  await page.mouse.click(point.x, point.y); await page.mouse.move(-10, -10); await checkpoint();
  ok(JSON.stringify(await readState()) === before, `${key} disabled native click leaves state unchanged`);
}
// Pixel-only probe shared by existing scroll checks and Search's painted lists.
// A hard clip/rounded corner alone cannot satisfy four increasing edge samples.
await page.evaluate(() => {
  window.__mlRenderedFadeRamp = (item, viewports) => {
    const c = item.canvas, data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const left = item.x - item.w / 2, top = item.y - (item.h ?? item.w) / 2, proofs = [];
    for (const v of viewports) for (const [axis, edge, sign] of [['x', v.x, 1], ['x', v.x + v.w, -1], ['y', v.y, 1], ['y', v.y + v.h, -1]]) {
      for (let line = 1; line < (axis === 'x' ? v.h : v.w) - 1; line++) {
        const alpha = [1, 3, 5, 7, 9].map(distance => {
          const x = axis === 'x' ? edge + sign * distance : v.x + line, y = axis === 'y' ? edge + sign * distance : v.y + line;
          const cx = Math.floor((x - left) * c.width / item.w), cy = Math.floor((y - top) * c.height / (item.h ?? item.w));
          return cx >= 0 && cx < c.width && cy >= 0 && cy < c.height ? data[(cy * c.width + cx) * 4 + 3] : null;
        });
        if (alpha.every(Number.isFinite) && alpha[4] > 40 && alpha.slice(1, 4).every((a, n) => a > alpha[n] + 2) && alpha[4] >= alpha[3] - 2) {
          proofs.push({ key: item.key, axis, edge, alpha }); if (proofs.length >= 4) return proofs;
        }
      }
    }
    if (proofs.length) return proofs;
    // Text-only rows (no filled background) rarely give a solid9px line. Prove the
    // same fade from glyph pixels instead: ink touching the edge is strongly
    // attenuated while ink 12–17px inside stays near-opaque. A hard clip fails this.
    const band = (v, axis, edge, sign, from, to) => {
      let max = 0;
      for (let line = 1; line < (axis === 'x' ? v.h : v.w) - 1; line++) for (let distance = from; distance <= to; distance++) {
        const x = axis === 'x' ? edge + sign * distance : v.x + line, y = axis === 'y' ? edge + sign * distance : v.y + line;
        const cx = Math.floor((x - left) * c.width / item.w), cy = Math.floor((y - top) * c.height / (item.h ?? item.w));
        if (cx >= 0 && cx < c.width && cy >= 0 && cy < c.height) max = Math.max(max, data[(cy * c.width + cx) * 4 + 3]);
      }
      return max;
    };
    for (const v of viewports) for (const [axis, edge, sign] of [['y', v.y, 1], ['y', v.y + v.h, -1], ['x', v.x, 1], ['x', v.x + v.w, -1]]) {
      // Max glyph alpha per 4px band from the edge must rise (ignoring empty bands)
      // from attenuated to near-opaque; a hard clip shows full-alpha ink at once.
      const bands = [[0, 4], [4, 8], [8, 12], [12, 17]].map(([a, b]) => band(v, axis, edge, sign, a, b)).filter(a => a > 0);
      if (bands.length >= 3 && bands[0] <= 200 && bands.at(-1) >= 180 && bands.every((a, n) => n === 0 || a > bands[n - 1] + 2))
        proofs.push({ key: item.key, axis, edge, glyphBands: bands });
    }
    return proofs;
  };
});
// Observe the actual meshes and canvases across a trusted native click. Callers
// supply the product's viewport contract; no callbacks/state are substituted.
async function smoothChange(name, movingPrefixes, movingKey, axis, direction, viewports, { fade = true } = {}) {
  await settle();
  await page.evaluate(({ movingPrefixes, movingKey, viewports: authored }) => {
    const moving = i => movingPrefixes.some(prefix => i.key?.startsWith(prefix));
    const live = () => [...window.__ml.kit.items].filter(i => i.alive && !i.removing);
    const content = live().find(i => i.key === movingKey);
    if (!content) throw new Error(`Missing moving content: ${movingKey}`);
    // The product's actual clip windows (kit movingPart, recorded on the part); the authored constants only
    // describe the old fixed 1600×1000 band, which moved to the live kit.layout.centre with the profiles.
    const viewports = (content.scrollViewports ?? authored).map(v => ({ x: v.x, y: v.y, w: v.w, h: v.h }));
    const statics = live().filter(i => !i.hidden && !moving(i)).map(i => ({ i, root: i.root, base: i.base.clone(), p: i.root.getPosition().clone() }));
    const t0 = performance.now(), frames = [], probe = { frames, clipped: 0, fades: [], leaks: [], partialTargets: [], staticChanged: [], content };
    window.__mlScrollProbe = probe;
    const sample = () => {
      const p = content.root.getPosition();
      frames.push({ x: p.x, y: p.y, t: performance.now() - t0 });
      for (const s of statics) {
        const p = s.i.root.getPosition();
        // Native button hover lift may move its root slightly. Its base and
        // identity must stay fixed; noninteractive panels/titles stay physical too.
        if (!s.i.alive || s.i.removing || s.i.root !== s.root || s.i.base.distance(s.base) > 0.00001
          || (!s.i.target && p.distance(s.p) > 0.00001)) probe.staticChanged.push(s.i.key);
      }
      for (const i of live().filter(i => moving(i) && !i.hidden)) {
        const left = i.x - i.w / 2, top = i.y - i.h / 2;
        // Match native movingPart's full-target predicate, including its .01 design-pixel tolerance.
        if (viewports.some(v => left >= v.x - .01 && left + i.w <= v.x + v.w + .01 && top >= v.y - .01 && top + i.h <= v.y + v.h + .01)) continue;
        probe.clipped++;
        if (probe.fades.length < 4) probe.fades.push(...window.__mlRenderedFadeRamp(i, viewports));
        if (i.target && !i.disabled && !probe.partialTargets.some(p => p.key === i.key)) {
          const target = window.__ml.menu.hands.targets.find(t => t.name === i.id);
          probe.partialTargets.push({ key: i.key, bounds: { left, top, w: i.w, h: i.h }, viewports,
            ownViewports: (i.scrollViewports ?? []).map(v => ({ ...v })), disabled: i.disabled,
            targetDisabled: target?.disabled, live: i.target.live, busy: Boolean(window.__ml.scrollBusy?.()),
            edgeDeltas: viewports.map(v => ({ left: left - v.x, top: top - v.y, right: v.x + v.w - left - i.w, bottom: v.y + v.h - top - i.h })) });
        }
        const c = i.canvas, data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let leak = false;
        for (let y = 0; y < c.height && !leak; y++) for (let x = 0; x < c.width; x++) {
          const dx = left + (x + 0.5) * i.w / c.width, dy = top + (y + 0.5) * i.h / c.height;
          if (!viewports.some(v => dx >= v.x - 1 && dx <= v.x + v.w + 1 && dy >= v.y - 1 && dy <= v.y + v.h + 1) && data[(y * c.width + x) * 4 + 3] > 0) { leak = true; break; }
        }
        if (leak) probe.leaks.push(i.key);
      }
    };
    // Edge fades exist only while content is partially clipped, i.e. during the ~300ms tween
    // (resting rows sit fully inside their viewport). Until the first proof, also read the ramp
    // on every rendered frame, not only at the 50ms position samples, so slow frames cannot skip
    // every frame where painted pixels cross an edge (aerobeat-web-assembly-993li). Same proof
    // and thresholds; reading stops at the first proof to keep frames (and the tween) unthrottled.
    const sampleFades = () => {
      if (probe.fades.length) return;
      for (const i of live().filter(i => moving(i) && !i.hidden)) {
        const left = i.x - i.w / 2, top = i.y - i.h / 2;
        // Match native movingPart's full-target predicate, including its .01 design-pixel tolerance.
        if (viewports.some(v => left >= v.x - .01 && left + i.w <= v.x + v.w + .01 && top >= v.y - .01 && top + i.h <= v.y + v.h + .01)) continue;
        if (probe.fades.length < 4) probe.fades.push(...window.__mlRenderedFadeRamp(i, viewports));
      }
    };
    sample(); sampleFades();
    window.addEventListener('click', () => {
      const start = performance.now(); let previous = -Infinity;
      const tick = now => {
        sampleFades();
        if (now - previous >= 50) { sample(); previous = now; }
        if (now - start < 750) requestAnimationFrame(tick); else probe.done = true;
      };
      requestAnimationFrame(tick);
    }, { once: true, capture: true });
  }, { movingPrefixes, movingKey, viewports });
  await click(name);
  await page.waitForFunction(() => window.__mlScrollProbe?.done === true, null, { timeout: 5000 });
  const probe = await page.evaluate(() => {
    const p = window.__mlScrollProbe;
    return { frames: p.frames, clipped: p.clipped, fades: p.fades, leaks: [...new Set(p.leaks)], partialTargets: [...new Set(p.partialTargets)], staticChanged: [...new Set(p.staticChanged)] };
  });
  const values = probe.frames.map(p => p[axis]), first = values[0], last = values.at(-1), delta = last - first;
  ok(delta * direction > 0 && values.some(v => (v - first) / delta > 0.02 && (v - first) / delta < 0.98), `${name} moves actual content smoothly in the pressed direction through an intermediate position${values.some(v => (v - first) / delta > 0.02 && (v - first) / delta < 0.98) ? '' : `: ${JSON.stringify(probe.frames.map(f => [Math.round(f.t), +(f[axis] - first).toFixed(4)]))}`}`);
  ok(probe.staticChanged.length === 0, `${name} retains static panel/title/button roots and positions (no screen rebuild): ${JSON.stringify(probe.staticChanged)}`);
  ok(probe.clipped > 0 && probe.leaks.length === 0, `${name} actual partial content texture is clipped to its viewport: ${JSON.stringify(probe.leaks)}`);
  ok(probe.partialTargets.length === 0, `${name} partial clipped targets cannot select: ${JSON.stringify(probe.partialTargets)}`);
  // Filled rows yield up to4 line proofs; text-only rows yield one banded glyph proof per crossed edge.
  // fade: false for lists that end on whole items with no decorative peek (Friends, kit f52f191): the clip is the rule there.
  if (fade) ok(probe.fades.length >= (probe.fades.some(f => f.glyphBands) ? 1 : 4), `${name} actual scrolled canvas pixels have a gradual edge alpha ramp, not only a hard clip: ${JSON.stringify(probe.fades.slice(0, 4))}`);
  await checkpoint();
}
async function setupV2(patch = {}, account = 'free') {
  await page.evaluate(([patch, account]) => {
    window.__ml.state.account = account;
    window.__ml.state.input = 'webcam';
    window.__ml.state.calibrated = true;
    Object.assign(window.__ml.homeV2State, structuredClone(window.__mlV2Seed), { navOption: 'a', view: 'three-rows', narrow: 'tabs', bodyX: 0, panel: 'home', tab: 'workouts', community: 'friends', feed: 'ready' }, patch);
    window.__ml.nav.go('home-v2', {});
  }, [patch, account]);
  await checkpoint();
  ok(await screen() === 'home-v2', 'Home v2 setup reaches the actual registered screen');
}
// Quest 3 review rule 6: hold-to-activate is for the webcam only. A mouse click selects at once and a
// resting mouse never arms; webcam wrists (setWrists, the webcam pipeline's own input) need the
// HOLD_MS dwell with its fill stroke and the bump before the click. IWER XR select: see the VR block.
const projected = key => page.evaluate(key => {
  const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === key);
  const r = i && window.__ml.menu.hands.targetsOnScreen()[i.id];
  return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
}, key);
async function checkSelectionInputs() {
  console.log('Home v2 · selection inputs (rule 6: webcam holds, mouse and VR click)');
  await setupV2();
  let t = await projected('v2-utility-sound');
  ok(Boolean(t), 'mouse-click regression uses the projected Sound utility');
  if (t) {
    const n = await page.evaluate(() => window.__screenLog.length);
    await page.mouse.click(t.x, t.y); await page.mouse.move(-10, -10);
    await page.waitForFunction(n => window.__mlInputClicks.some(e => e.trusted && e.logLength === n + 1), n, { timeout: 2000 }).catch(() => {});
    const click = await page.evaluate(n => window.__mlInputClicks.find(e => e.trusted && e.button === 0 && e.pointerType === 'mouse' && e.logLength === n + 1), n);
    ok(Boolean(click) && click.screen === 'home-v2-audio' && click.elapsed < 200, `mouse click selects immediately (< 200 ms, no hold): ${JSON.stringify(click)}`);
    await checkpoint();
  }
  await setupV2();
  t = await projected('v2-utility-sound');
  if (t) {
    await page.mouse.move(t.x, t.y);
    const rest = await page.evaluate(async () => {
      const ml = window.__ml, it = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-utility-sound');
      let arm = 0, fill = 0; const end = performance.now() + 900;
      await new Promise(done => { const f = () => { arm = Math.max(arm, it.target?.arm ?? 0); fill = Math.max(fill, it.holdProgress ?? 0); performance.now() < end ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });
      return { screen: window.__screen, hover: it.target?.hover, arm, fill, input: ml.menu.hands.input };
    });
    await page.mouse.move(-10, -10);
    ok(rest.screen === 'home-v2' && rest.hover && rest.arm === 0 && rest.fill === 0 && rest.input === 'pointer',
      `a resting mouse hovers but never arms or selects (no hold for mouse): ${JSON.stringify(rest)}`);
  }
  await setupV2();
  // Input decision, not render latency (tools/input-timing.mjs): onSelect timing plus the rAF-sampled bump.
  const hold = await page.evaluate(webcamHoldProbe, 'v2-utility-sound');
  ok(webcamHoldOk(hold), `simulated webcam wrists need the hold: not selected at 200 ms, fill > 0.8, drawn bump started before the click (> 1.0; >= 1.03 when frames < 30 ms), then onSelect after ~HOLD_MS: ${JSON.stringify(hold)}`);
  console.log(`  info webcam hold: ${bumpNote(hold)}`);
  // A second hold on the same persistent top-bar button (same page, back on Home) arms and selects again
  // (src/menu/hands.js: wrists dropping out release the consumed hold).
  await setupV2();
  const repeat = await repeatHoldProbe(page, 'v2-utility-sound');
  ok(repeatHoldOk(repeat.first) && repeatHoldOk(repeat.second), `same-page repeat webcam hold on the persistent Sound button arms and selects both times: ${JSON.stringify(repeat)}`);
  await checkpoint();
}
if (!preview37Only && !preview35Only && !preview35ReadinessOnly && !preview35ContentOnly && !preview35HomeOnly && !exitCameraOnly && !textAudit34Only) await checkSelectionInputs();
// Kit d36f8341: the selected card's flash is a brightness pulse painted into its flat card canvas (~0.4 s decay, no glass).
// Sample each visible card canvas's actual pixels every frame (a background strip right of the text, away from
// badge and copy) for 3500 ms, recording mean luminance.
async function observeAchievementFlash() {
  await page.evaluate(() => {
    window.__mlAchievementSamples = [];
    const end = performance.now() + 3500, probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const lum = i => {
      const c = i.canvas; if (!c?.width) return null;
      const sw = Math.max(1, Math.round(c.width * 0.04)), sh = Math.max(1, Math.round(c.height * 0.5));
      const sx = Math.round(c.width * 0.94) - sw, sy = Math.round((c.height - sh) / 2);
      probe.canvas.width = sw; probe.canvas.height = sh; probe.clearRect(0, 0, sw, sh); probe.drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
      const d = probe.getImageData(0, 0, sw, sh).data; let t = 0;
      for (let k = 0; k < d.length; k += 4) t += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2];
      return t / (d.length / 4);
    };
    const sample = () => {
      const cards = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && ['settings-achievements-first-steps', 'settings-achievements-aero'].includes(i.key));
      if (cards.length) window.__mlAchievementSamples.push({ t: performance.now(), rows: cards.map(i => ({ key: i.key, show: i.show, lum: lum(i) })) });
      if (performance.now() < end) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
}
async function checkAchievementFlash(label) {
  const samples = await page.evaluate(() => window.__mlAchievementSamples || []);
  const SELECTED = 'settings-achievements-first-steps', THRESHOLD = 4; // mean luminance units (0–255)
  const series = key => samples.map(s => s.rows.find(r => r.key === key)).filter(r => r && r.lum !== null && r.show > 0);
  const settled = rows => rows.length ? rows[rows.length - 1].lum : null; // after the 0.4 s decay the card is at rest
  const sel = series(SELECTED), selRest = settled(sel), selPeak = sel.length ? Math.max(...sel.map(r => r.lum)) : null;
  const others = [...new Set(samples.flatMap(s => s.rows.map(r => r.key)))].filter(k => k !== SELECTED).map(key => {
    const rows = series(key), rest = settled(rows);
    return { key, rest, drift: rows.length ? Math.max(...rows.map(r => Math.abs(r.lum - rest))) : null };
  });
  const brightened = selRest !== null && selPeak - selRest > THRESHOLD;
  const othersSteady = others.length > 0 && others.every(o => o.drift !== null && o.drift <= 1);
  ok(brightened && othersSteady, `${label}: the selected achievement card's canvas visibly brightens during its pulse vs its settled state while other cards stay unchanged: ${JSON.stringify({ samples: samples.length, selected: { rest: selRest && +selRest.toFixed(1), peak: selPeak && +selPeak.toFixed(1) }, others: others.map(o => ({ ...o, rest: o.rest && +o.rest.toFixed(1), drift: o.drift && +o.drift.toFixed(2) })) })}`);
}
// Observe the existing kit's actual update frames around a native navigation.
// Known Audio/Home contents identify panels without depending on kit grouping metadata.
async function checkPanelAnimation() {
  await setupV2(); await step('v2-utility-sound', 'home-v2-audio'); await checkpoint();
  await page.evaluate(() => {
    const ml = window.__ml, before = new Set([...ml.kit.items].map(i => i.id));
    const samples = [], app = ml.menu.app;
    const bars = ['v2-header-bg', 'v2-nav-bg'].map(key => {
      const i = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
      return { key, item: i, root: i?.root, matrix: i ? Array.from(i.root.getWorldTransform().data) : [], alpha: i?.mats.map(m => m.getParameter('uAlpha')?.data) || [] };
    });
    let elapsed = 0, barDrift = 0, barSamples = 0;
    const capture = dt => {
      elapsed += Math.min(0.1, dt);
      const items = [...ml.kit.items].filter(i => i.alive && !i.hidden && (i.fade ?? 1) > 0);
      const panelFor = key => key?.startsWith('v2-audio-') ? 'v2-audio-panel'
        : /^v2-(stats|points(?:-full)?)$/.test(key) ? 'v2-stats'
        : /^v2-(workouts|row-|rows-|card-)/.test(key) ? 'v2-workouts'
        : /^v2-(community|friend|join-|activity|react-)/.test(key) ? 'v2-community' : null;
      const rows = items.filter(i => panelFor(i.key) && (!before.has(i.id) || i.removing)).flatMap(i => {
        const owner = items.find(p => p.key === panelFor(i.key));
        if (!owner) return [];
        const position = i.plate.getWorldTransform().getTranslation();
        const ownerPosition = owner.plate.getWorldTransform().getTranslation();
        const alphaScale = (i.disabled ? 0.45 : 1) * (i.fade ?? 1);
        const ownerScale = (owner.disabled ? 0.45 : 1) * (owner.fade ?? 1);
        return { id: i.id, key: i.key, owner: owner.id, ownerKey: owner.key, incoming: !before.has(i.id), removing: i.removing,
          show: i.show, ownerShow: owner.show, want: i.want, enabled: i.root.enabled,
          calm: i.hoverAmt < 0.001 && i.armSm < 0.001 && owner.hoverAmt < 0.001 && owner.armSm < 0.001,
          lift: (position.y - i.base.y) / i.px,
          relativeX: (position.x - i.base.x) / i.px - (ownerPosition.x - owner.base.x) / owner.px,
          relativeY: (position.y - i.base.y) / i.px - (ownerPosition.y - owner.base.y) / owner.px,
          alpha: i.mats.map(m => m.getParameter('uAlpha')?.data / alphaScale),
          ownerAlpha: owner.mats.map(m => m.getParameter('uAlpha')?.data / ownerScale) };
      });
      for (const bar of bars) {
        const i = items.find(i => i.key === bar.key);
        if (!i || i !== bar.item || i.root !== bar.root) { barDrift = Infinity; continue; }
        barSamples++;
        const matrix = i.root.getWorldTransform().data;
        barDrift = Math.max(barDrift, ...bar.matrix.map((n, j) => Math.abs(n - matrix[j])), ...bar.alpha.map((n, j) => Math.abs(n - i.mats[j].getParameter('uAlpha')?.data)));
      }
      samples.push({ time: elapsed, wall: performance.now(), rows, barDrift, barSamples });
      if (samples.length >= 240) app.off('update', capture);
    };
    app.on('update', capture);
    window.__mlPanelAnimation = { samples, stop: () => app.off('update', capture) };
  });
  try { await step('v2-nav-home', 'home-v2'); await checkpoint(); }
  finally { await page.evaluate(() => window.__mlPanelAnimation.stop()); }
  const result = await page.evaluate(() => {
    const { samples } = window.__mlPanelAnimation;
    const progress = new Map(), residuals = new Map(), violations = [];
    let coupled = 0, hiding = 0;
    for (const frame of samples) for (const r of frame.rows) {
      if (r.id === r.owner && r.incoming) {
        const rows = progress.get(r.key) || []; rows.push({ time: frame.time, wall: frame.wall, show: r.show, want: r.want, lift: r.lift, alpha: r.alpha[0] }); progress.set(r.key, rows);
      }
      if (r.id === r.owner || r.show <= 0 || !r.enabled) continue;
      coupled++; if (r.removing) hiding++;
      if (Math.abs(r.show - r.ownerShow) > 1e-6 || !Number.isFinite(r.relativeX) || !Number.isFinite(r.relativeY)
        || r.alpha.some(a => !Number.isFinite(a) || r.ownerAlpha.some(b => !Number.isFinite(b) || Math.abs(a - b) > 1e-5))) violations.push(r.key);
      if (r.calm) for (const axis of ['relativeX', 'relativeY']) {
        const key = `${r.id}-${axis}`, rows = residuals.get(key) || []; rows.push(r[axis]); residuals.set(key, rows);
      }
    }
    const drift = [...residuals.values()].reduce((max, rows) => Math.max(max, Math.max(...rows) - Math.min(...rows)), 0);
    const owners = [...progress].map(([key, rows]) => {
      const moving = rows.filter(r => r.show > 0 && r.show < 1), a = moving[0], b = moving.at(-1);
      const fading = rows.filter(r => r.alpha > 0 && r.alpha < 1), c = fading[0], d = fading.at(-1);
      const lifts = moving.map(r => r.lift);
      // Software rendering can put two40ms-apart starts in one frame, so extrapolate the
      // actual linear show progress back to zero for a sub-frame start time.
      const rate = a && b && b.show > a.show ? (b.show - a.show) / (b.time - a.time) : null;
      return { key, start: rate ? a.time - a.show / rate : null, complete: rows.some(r => r.show === 1), samples: moving.length,
        travel: lifts.length ? Math.max(...lifts) - Math.min(...lifts) : 0,
        materialDuration: c && d && d.alpha > c.alpha ? 1.4 * (d.time - c.time) / (d.alpha - c.alpha) : null,
        duration: a && b && b.show > a.show ? (b.time - a.time) / (b.show - a.show) : null };
    });
    return { coupled, hiding, drift, violations: [...new Set(violations)], owners,
      barDrift: samples.at(-1)?.barDrift, barSamples: samples.at(-1)?.barSamples };
  });
  ok(result.coupled > 0 && result.hiding > 0 && result.violations.length === 0 && Number.isFinite(result.drift) && result.drift <= 0.5,
    `actual panel/interior roots and alpha move together during reveal/dismissal, with no independent content tween: ${JSON.stringify({ coupled: result.coupled, hiding: result.hiding, drift: result.drift, violations: result.violations })}`);
  ok(result.barSamples > 0 && Number.isFinite(result.barDrift) && result.barDrift < 1e-6, 'persistent background bar roots/world transforms/alpha remain stable throughout native navigation');
  const owners = ['v2-stats', 'v2-workouts', 'v2-community'].map(key => result.owners.find(r => r.key === key));
  ok(owners.every(r => r?.complete && r.samples >= 2 && Number.isFinite(r.travel) && r.travel > 1 && Number.isFinite(r.duration) && Math.abs(r.duration - 0.375) <= 0.015
    && Number.isFinite(r.materialDuration) && Math.abs(r.materialDuration - 0.375) <= 0.015),
    `actual panel progress is0.375s (25% shorter than0.5s), not a declared timing token: ${JSON.stringify(owners)}`);
  // Times are seconds; 40ms stagger allows a few ms of frame-quantised progress error.
  ok(owners.every(r => Number.isFinite(r?.start)) && owners.slice(1).every((r, i) => r.start - owners[i].start >= 0.025 && r.start - owners[i].start <= 0.15),
    `three actual Home panels reveal in order with a small sequential stagger: ${JSON.stringify(owners.map(r => r && [r.key, r.start]))}`);
}
async function checkSettingsUtility(route, heading) {
  ok(await screen() === route && (await v2()).panel === 'settings', `${heading} opens Settings, not a Home overlay`);
  ok(await part('v2-stats') === null && await part('v2-community') === null, `${heading} hides Home-only sidebars`);
  ok((await liveText()).includes(heading), `${heading} is actually drawn in the centre`);
  const nav = await surface('v2-nav-settings'), home = await surface('v2-nav-home');
  ok(!!nav && nav.ink.some(r => r.text === 'Settings' && r.color !== home?.ink.find(t => t.text === 'Home')?.color), `${heading} keeps Settings highlighted in the shared footer`);
}
async function checkUtilities() {
  await setupV2();
  const input = await page.evaluate(() => window.__ml.state.input);
  await checkModeAction(input);
  await click('v2-utility-mode');
  await page.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 5000 });
  ok(await page.evaluate(() => !!document.fullscreenElement), 'webcam single mode action enters actual browser Fullscreen');
  await click('v2-utility-mode');
  await page.waitForFunction(() => !document.fullscreenElement, null, { timeout: 5000 });
  await hoverTooltip('v2-utility-calibrate', 'Calibrate', 'v2-header-bg'); // Derrick 08:17 tooltip names (kit header)
  await watchCalibrationLock();
  await step('v2-utility-calibrate', 'home-v2-calibration'); await checkpoint();
  await checkSettingsUtility('home-v2-calibration', 'Recalibrate');
  ok(await page.evaluate(input => window.__ml.state.input === input, input), 'Recalibrate preserves the selected input without reselection');
  await checkInnerPadding('calibration-panel', ['tpose-ring', 'calibration-status']);
  ok(await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing);
    const panel = live.find(i => i.key === 'calibration-panel');
    const c = window.__ml.kit.layout.centre;
    return Boolean(panel?.calibrationPanel && panel.v2Centre && panel.w === c.w && panel.h === c.h && panel.y === c.y)
      && live.some(i => i.key === 'tpose-ring') && live.some(i => i.key === 'ob-celebrate')
      && !live.some(i => i.key === 'ob-tracker' || i.key === 'ob-next' || i.key === 'ob-back');
  }), 'Settings>Recalibrate reuses the onboarding calibration centre panel, keeping shared bars instead of the onboarding tracker/Back/Next');
  ok(await part('v2-calibrate-again') === null, 'one-time calibration: no separate Calibrate again action');
  if (input === 'webcam') await checkCalibrationCopy('Settings>Recalibrate', 'calibration-panel');
  await checkCalibrationLock('Settings>Recalibrate', false);
  // Under load the 1 s "Calibrated!" hold can end before this sample; the lock probe above already saw the done ring.
  const ringDone = await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'tpose-ring' && i.done), null, { timeout: 5000 }).then(() => true).catch(() => false);
  ok(ringDone ? (await part('calibration-status'))?.text.includes('Calibrated!') : await page.evaluate(() => window.__screen === 'home-v2' && window.__ml.state.calibrated),
    'Settings>Recalibrate progress completes and shows Calibrated!');
  await page.waitForFunction(() => window.__screen === 'home-v2' && window.__ml.homeV2State.panel === 'settings', null, { timeout: 8000 }).catch(() => {});
  await checkpoint();
  ok(await screen() === 'home-v2' && (await v2()).panel === 'settings' && await page.evaluate(() => window.__ml.state.calibrated), 'Settings>Recalibrate returns to Settings after the lock celebration');
  // The Settings grid entry is labelled Recalibrate and opens the same panel.
  ok((await part('v2-settings-calibrate'))?.text.includes('Recalibrate'), 'Settings grid entry reads Recalibrate');
  await step('v2-settings-calibrate', 'home-v2-calibration');
  ok(!!await part('calibration-panel') && (await liveText()).includes('Recalibrate'), 'Settings > Recalibrate opens the calibration panel');
  await page.waitForFunction(() => window.__screen === 'home-v2' && window.__ml.homeV2State.panel === 'settings', null, { timeout: 10000 }).catch(() => {});
  await checkpoint();
  ok(await screen() === 'home-v2' && (await v2()).panel === 'settings', 'Settings > Recalibrate lock returns to Settings');
  await backToHome();
  await step('v2-utility-sound', 'home-v2-audio'); await checkpoint();
  await checkSettingsUtility('home-v2-audio', 'Audio');
  await checkInnerPadding('v2-audio-panel', ['music', 'sfx'].flatMap(key => [`v2-audio-${key}-value`, `v2-audio-${key}-prev`, `v2-audio-${key}-next`]));
  for (const channel of ['music', 'sfx']) {
    const audio = () => page.evaluate(() => ({ ...window.__ml.state.audio }));
    const other = channel === 'music' ? 'sfx' : 'music', untouched = (await audio())[other];
    for (const direction of ['prev', 'next']) await circularArrow(`v2-audio-${channel}-${direction}`);
    for (const [direction, delta, limit] of [['prev', -2, 0], ['next', 2, 10]]) {
      for (let n = 0; n < 6 && (await audio())[channel] !== limit; n++) {
        const before = (await audio())[channel];
        await change(`v2-audio-${channel}-${direction}`);
        const after = await audio(), expected = Math.max(0, Math.min(10, before + delta));
        ok(after[channel] === expected && after[other] === untouched && (await part(`v2-audio-${channel}-value`))?.text.includes(String(expected)), `${channel} native ${direction} changes only its drawn value by2 with0..10 limits`);
      }
      ok((await audio())[channel] === limit, `${channel} reaches actual ${limit} limit`);
      await edgeClick(`v2-audio-${channel}-${direction}`, audio);
    }
  }
  await backToHome();
  await step('v2-utility-sound', 'home-v2-audio');
  ok(await page.evaluate(() => window.__ml.state.audio.music === 10 && window.__ml.state.audio.sfx === 10), 'audio values persist across native navigation');
  await backToHome();
}
async function checkAccountPanelPadding() {
  const keys = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.key !== 'multiplayer-panel' && !i.keep && !i.key?.startsWith('v2-') && !i.key?.startsWith('demo-')).map(i => i.key));
  await checkInnerPadding('multiplayer-panel', keys);
}
async function checkMultiplayer() {
  const keys = ['presence', 'movement', 'friendsCanJoin', 'voice'];
  const draft = () => page.evaluate(() => ({ ...window.__ml.nav.params.draft }));
  for (const [band, years, expected] of [['adult', 30, true], ['teen', 15, false]]) {
    await setupV2();
    await page.evaluate(years => {
      const now = new Date(); window.__ml.state.birthday = { y: now.getFullYear() - years, m: now.getMonth(), d: now.getDate() };
      window.__ml.multiplayerState.preferences = {}; window.__ml.multiplayerState.initializedBand = null;
    }, years);
    await navSettings(); await step('v2-settings-multiplayer', 'settings-multiplayer'); await checkpoint();
    await checkAccountPanelPadding();
    const saved = () => page.evaluate(() => ({ ...window.__ml.multiplayerState.preferences }));
    const initial = await draft();
    ok(await part('multiplayer-save') === null && await part('multiplayer-cancel') === null, `${band} Settings has no batch actions`);
    ok(keys.every(key => initial[key] === expected), `${band} starts with four independent ${expected ? 'ON' : 'OFF'} preferences`);
    const media = await page.evaluate(() => window.__mlMediaRequests.length);
    for (const key of keys) {
      const before = await draft(); await change(`multiplayer-${key}`); const after = await draft();
      const committed = await saved();
      ok(keys.every(k => after[k] === (k === key ? !before[k] : before[k]) && committed[k] === after[k]), `${band} ${key} immediately commits only its own choice`);
    }
    if (band === 'teen') await change('multiplayer-voice');
    const selected = await draft();
    await checkMultiplayerCopy(`${band} Settings Multiplayer`, 'multiplayer-panel');
    await returnToSettings(); await checkpoint();
    ok(await page.evaluate(n => window.__mlMediaRequests.length === n, media), 'saving multiplayer preferences opens neither microphone nor camera');
    await step('v2-settings-multiplayer', 'settings-multiplayer');
    ok(JSON.stringify(await draft()) === JSON.stringify(selected), `${band} saved choices including explicit false survive reopening`);
    await demoAction('multiplayer-save-failure'); await change('multiplayer-presence'); await checkpoint();
    ok(await screen() === 'settings-multiplayer' && !!await part('multiplayer-save-error') && JSON.stringify(await draft()) === JSON.stringify(selected) && JSON.stringify(await saved()) === JSON.stringify(selected), 'failed click keeps the previous preference and reports the error');
    await change('multiplayer-presence');
    ok(await part('multiplayer-save-error') === null && (await saved()).presence === !selected.presence, 'retry saves the preference and clears the error');
    await change('multiplayer-presence');
    await returnToSettings();
    if (band === 'teen') {
      // Explicit fixture age correction tests the no-automatic18-opt-in rule, not a clock claim.
      await page.evaluate(() => { window.__ml.state.birthday.y -= 3; });
      await step('v2-settings-multiplayer', 'settings-multiplayer');
      ok(JSON.stringify(await draft()) === JSON.stringify(selected), 'turning18 never changes saved teen preferences');
      await returnToSettings();
    }
    await backToHome();
  }
  for (const years of [null, 10]) {
    await setupV2();
    await page.evaluate(years => { const t = new Date(); window.__ml.state.birthday = years === null ? null : { y: t.getFullYear() - years, m: t.getMonth(), d: t.getDate() }; }, years);
    await navSettings(); await step('v2-settings-multiplayer', 'settings-multiplayer');
    ok(await part('multiplayer-presence') === null && await part('multiplayer-save') === null && !!await part('multiplayer-age'), `${years === null ? 'unknown age' : 'under13'} cannot access multiplayer toggles or save`);
    await backToHome();
  }
}
async function checkSafetyAndData() {
  await setupV2(); await navSettings();
  ok(!await part('v2-settings-safety'), 'Friends replaces Safety');
  await step('v2-settings-friends', 'settings-friends'); await checkpoint();
  const choose = async key => {
    if (await part('social-tab-options') && !await part(`social-${key}`)) await change('social-tab-options');
    await change(`social-${key}`);
  };
  const openFirst = async () => { if (!await part('social-card-0')) await choose('friends'); await change('social-card-0'); };
  await choose('show'); ok(!!await part('social-qr') && !await part('social-entry'), 'Show friend code displays the QR only');
  await choose('scan'); ok(!!await part('social-entry') && !await part('social-qr'), 'Scan has separate manual entry');
  await choose('friends'); await openFirst(); await change('social-mute-0');
  await change('social-card-1'); ok(!!await part('social-mute-1'), 'Mute leaves other athletes unchanged'); await change('social-close');
  await openFirst(); await change('social-unmute-0'); await openFirst();
  ok(!!await part('social-mute-0'), 'Unmute restores the selected athlete');
  await step('social-block-0', 'safety-confirm'); await step('safety-confirm-cancel', 'settings-friends');
  await openFirst(); ok(!!await part('social-block-0'), 'cancelled Block leaves athlete unblocked');
  await step('social-block-0', 'safety-confirm'); await step('safety-confirm-yes', 'settings-friends');
  await choose('blocked'); await change('social-card-0');
  ok(!!await part('social-unblock-0'), 'confirmed Block updates the review-local athlete');
  await step('social-unblock-0', 'safety-confirm'); await step('safety-confirm-yes', 'settings-friends');
  await openFirst(); await step('social-flag-0', 'safety-report'); await step('safety-reason-1', 'safety-confirm');
  ok((await part('safety-confirm-body'))?.text.includes('Harassment'), 'Report confirmation retains the selected reason');
  await change('safety-confirm-yes');
  ok(await page.evaluate(() => window.__ml.multiplayerState.reports.some(r => r.reason === 'Harassment')) && (await part('safety-confirm-body'))?.text.some(t => t.includes('could not be sent')), 'review-local report retains the reason and honestly reports it was not sent');
  await step('safety-confirm-cancel', 'settings-friends');
  await navSettings(); await step('v2-settings-data', 'settings-data');
  await step('data-download', 'account-data-download');
  ok((await part('account-rights-explanation'))?.text.some(t => t.includes('Account download is unavailable')), 'Download my data honestly reports the unavailable account archive');
  await step('account-rights-done', 'settings-data'); await step('data-delete', 'account-data-delete');
  ok(await part('data-delete-confirm') === null, 'Delete requires a separate native review before confirmation');
  await step('data-delete-review', 'account-data-delete');
  await step('account-rights-done', 'settings-data');
  ok(await page.evaluate(() => window.__ml.state.account === 'free'), 'Keep my account returns to More without deleting');
  await step('data-delete', 'account-data-delete');
  ok(await part('data-delete-confirm') === null, 'Cancellation clears confirmation on reopen');
  await step('data-delete-review', 'account-data-delete'); await change('data-delete-confirm');
  ok(!!await part('data-delete-unavailable') && await page.evaluate(() => window.__ml.state.account === 'free'), 'confirmed review deletion reports unavailable and never deletes the real account');
  await step('account-rights-done', 'settings-data'); await backToHome();
}
async function checkMoreLegal() {
  const links = [
    ['data-terms', new URL('./legal/terms/index.html', page.url()).href, /Terms/i],
    ['data-policy', new URL('./legal/privacy/index.html', page.url()).href, /Privacy/i],
    ['data-copyright', new URL('./help/copyright/index.html', page.url()).href, /Copyright/i],
  ];
  for (const [label, account, years] of [['guest', 'guest', null], ['teen', 'free', 15], ['subscriber', 'premium', 30]]) {
    await setupV2({}, account);
    await page.evaluate(years => {
      const now = new Date(); window.__ml.state.birthday = years === null ? null
        : { y: now.getFullYear() - years, m: now.getMonth(), d: now.getDate() };
    }, years);
    await navSettings();
    ok((await part('v2-settings-data'))?.text.includes('More'), `${label} has the shared Settings More entry`);
    await step('v2-settings-data', 'settings-data'); await checkpoint();
    await checkAccountPanelPadding();
    const before = await page.evaluate(() => ({ account: window.__ml.state.account,
      preferences: JSON.stringify(window.__ml.multiplayerState.preferences), media: window.__mlMediaRequests.length }));
    for (const [key, href, title] of links) {
      ok(!!await part(key) && !(await part(key))?.disabled, `${label} can reach enabled ${key} without an account or age gate`);
      if (key === 'data-policy') await step(key, 'privacy-policy');
      const popupPromise = context.waitForEvent('page', { timeout: 15000 });
      await click(key === 'data-policy' ? 'privacy-policy-open' : key);
      const popup = await popupPromise;
      try {
        await popup.waitForURL(href, { timeout: 15000 });
        await popup.waitForLoadState('domcontentloaded');
        ok(popup.url() === href && title.test(await popup.title()), `${label} native ${key} opens the actual canonical legal page`);
      } finally { await popup.close(); }
      await page.bringToFront();
      if (key === 'data-policy') await step('privacy-policy-done', 'settings-data');
      ok(await screen() === 'settings-data', `${label} legal navigation preserves More as its return context`);
    }
    for (const id of ['data-download', 'data-delete', 'data-sharing']) {
      const entry = await part(id);
      ok(!!entry && Boolean(entry.disabled) === (account === 'guest'), `${label} ${id} requires an account without blocking legal links`);
    }
    ok(await page.evaluate(before => window.__ml.state.account === before.account
      && JSON.stringify(window.__ml.multiplayerState.preferences) === before.preferences
      && window.__mlMediaRequests.length === before.media, before), `${label} legal navigation does not sign in, change sharing choices or open microphone/camera`);
    await backToHome();
  }
}
async function checkSearchV2() {
  // Initialise only this independent fixture; every interaction below is native input.
  await setupV2();
  await page.evaluate(() => Object.assign(window.__ml.searchV2State, { source: 'all', tab: 'genre', genre: null, artist: null, creator: null, tag: null, time: null,
    query: { search: '' }, selected: null, saved: new Set(), typing: false, narrowTab: 'results' }));
  await change('v2-nav-search');
  // Sets do not survive page.evaluate serialisation; hand back `saved` as an array-backed Set.
  const searchState = async () => {
    const s = await page.evaluate(() => ({ ...structuredClone(window.__ml.searchV2State), saved: [...window.__ml.searchV2State.saved] }));
    return { ...s, saved: new Set(s.saved) };
  };
  const rows = prefix => page.evaluate(prefix => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.root.enabled && i.key?.startsWith(prefix))
    .map(i => ({ key: i.key, text: window.__mlDrawnText.get(i.canvas) || [], strokes: window.__mlDrawnStrokes.get(i.canvas) || [] })), prefix);
  ok((await v2()).panel === 'search' && await part('v2-stats') === null && await part('v2-community') === null, 'Search footer opens its own three-panel body without Home sidebars');
  const searchNav = await surface('v2-nav-search'), homeNav = await surface('v2-nav-home');
  ok(searchNav?.ink.some(r => r.text === 'Search' && r.color !== homeNav?.ink.find(t => t.text === 'Home')?.color), 'Search footer is actually highlighted');
  ok((await searchState()).source === 'all' && (await searchState()).tab === 'genre', 'Search defaults to the Genre filter (no provider selection)');
  ok(!/\b(?:Mode|Difficulty|Sort)\b/i.test(await liveText()), 'Search exposes no Mode, Difficulty or sort controls');
  // Derrick Dec 8 10:53 (1–3): no All/AeroBeat/BeatSaver source row; the Search input at the top of the panel; under it
  // five ICON-ONLY filter buttons (Genre, Artist, Creator, Tag, Time; no Provider), each named by its hover tooltip.
  const filterUi = await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
    const at = k => live.find(i => i.key === k), panel = at('search-filters'), field = at('search-field');
    const tabs = live.filter(i => i.filterTab).sort((a, b) => a.y - b.y || a.x - b.x);
    const panelTop = panel.y - panel.h / 2, others = live.filter(i => i.key?.startsWith('search-') && i !== panel && Math.abs(i.x - panel.x) < panel.w / 2 && i.key !== 'search-field');
    return { sources: live.filter(i => /^search-source-/.test(i.key)).map(i => i.key), provider: live.some(i => /provider/i.test(i.key ?? '')),
      fieldTop: field && field.y - field.h / 2 - panelTop, fieldFirst: field && others.every(i => i.y > field.y),
      tabs: tabs.map(i => i.filterTab), tabText: tabs.map(i => (window.__mlDrawnText.get(i.canvas) || []).filter(t => /\w/.test(t))),
      tabsBelow: field && tabs.every(t => t.y > field.y), pressed: tabs.filter(t => window.__ml.searchV2State.tab === t.filterTab).map(t => t.filterTab),
      radio0: (window.__mlDrawnText.get(at('search-radio-0')?.canvas) || []).join(' ') };
  });
  ok(filterUi.sources.length === 0, `Search has no source (All/AeroBeat/BeatSaver) row at the top: ${JSON.stringify(filterUi.sources)}`);
  ok(filterUi.fieldFirst && filterUi.fieldTop <= 24 + 1, `the Search input is the first control at the top of the Filters panel: ${JSON.stringify({ top: filterUi.fieldTop, first: filterUi.fieldFirst })}`);
  ok(JSON.stringify(filterUi.tabs) === JSON.stringify(['genre', 'artist', 'creator', 'tag', 'time', 'source']) && filterUi.tabsBelow && filterUi.tabText.every(t => t.length === 0),
    `under it, six icon-only filter buttons Genre · Artist · Creator · Tag · Time · Provider (no labels drawn): ${JSON.stringify(filterUi)}`);
  ok(JSON.stringify(filterUi.pressed) === '["genre"]' && filterUi.radio0.includes('All genres') && (await searchState()).genre === null, 'Genre is pressed by default with All genres selected');
  for (const [tab, label] of [['genre', 'Genre'], ['artist', 'Artist'], ['creator', 'Creator'], ['tag', 'Tag'], ['time', 'Time'], ['source', 'Provider']])
    await hoverTooltip(`search-tab-${tab}`, label, 'search-filters');
  // C4 20:39: Provider (cloud icon): All providers (default) / AeroBeat / BeatSaver, combined with the other filters.
  const providerIcon = await page.evaluate(() => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'search-tab-source');
    return Boolean(i && (window.__mlDrawnStrokes.get(i.canvas) || []).length); });
  await change('search-tab-source');
  const providerRows = (await rows('search-radio-')).filter(r => r.text.length).map(r => r.text.join(' '));
  ok(providerIcon && JSON.stringify(providerRows) === JSON.stringify(['All providers', 'AeroBeat', 'BeatSaver']) && (await searchState()).source === 'all',
    `Provider filter offers All providers (default) / AeroBeat / BeatSaver: ${JSON.stringify(providerRows)}`);
  const providerSet = source => page.evaluate(source => window.__ml.SEARCH_CATALOG.filter(p => source === 'all' || p.source === source).map(p => p.id).sort().join(), source);
  const shownIds = () => page.evaluate(() => window.__ml.searchV2Results().map(p => p.id).sort().join());
  await change('search-radio-2');
  ok((await searchState()).source === 'beatsaver' && await shownIds() === await providerSet('beatsaver')
    && (await rows('search-result-')).filter(r => r.text.length).every(r => r.text.some(t => /BeatSaver/.test(t))), 'Provider BeatSaver shows only BeatSaver workouts');
  await change('search-tab-genre'); await change('search-radio-1'); // Pop
  const popBeat = await page.evaluate(() => window.__ml.SEARCH_CATALOG.filter(p => p.source === 'beatsaver' && p.genre === 'Pop').map(p => p.id).sort().join());
  ok(popBeat.length > 0 && await shownIds() === popBeat, `Provider combines with the other filters (BeatSaver AND Pop): ${popBeat}`);
  await change('search-radio-0');
  await change('search-tab-source'); await change('search-radio-0');
  ok((await searchState()).source === 'all' && await shownIds() === await providerSet('all'), 'All providers restores every workout');
  await change('search-tab-genre');
  const groups = await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.root.enabled);
    return [
      ['search-filters', live.filter(i => /^search-(tab-|field$|radio-|filter-(up|down)$)/.test(i.key)).map(i => i.key)],
      ['search-results', live.filter(i => /^search-(results-header$|results-empty$|result-\d+$|results-(up|down)$)/.test(i.key)).map(i => i.key)],
      ['search-detail', live.filter(i => /^search-(bookmark$|workout$|desc-more$|song-\d+$|songs-(up|down)$)/.test(i.key)).map(i => i.key)],
    ];
  });
  for (const [panel, content] of groups) await checkInnerPadding(panel, content);
  const initialDetail = (await part('search-detail'))?.text.join(' ');
  await change('search-result-1');
  ok((await searchState()).selected === 'search-2' && (await part('search-detail'))?.text.join(' ') !== initialDetail, 'native result selection updates the right detail panel');
  ok((await part('search-workout'))?.text.includes('Select') && !(await part('search-workout'))?.text.includes('Workout') && (await part('search-detail'))?.text.some(t => /^\d+ min · \d+ songs?$/.test(t)), 'selected detail draws the Select CTA (not Workout) and total playlist length/song count');
  const bookmarkOff = await surface('search-bookmark');
  await change('search-bookmark');
  const bookmarkOn = await surface('search-bookmark');
  ok((await searchState()).saved.has('search-2') && JSON.stringify(bookmarkOn.strokes) !== JSON.stringify(bookmarkOff.strokes), 'bookmark toggles saved membership and actual stroke colour');
  await change('search-bookmark');
  ok(!(await searchState()).saved.has('search-2') && JSON.stringify((await surface('search-bookmark')).strokes) === JSON.stringify(bookmarkOff.strokes), 'second bookmark press restores unsaved artwork/state');
  ok((await part('search-desc-more'))?.text.some(t => t.includes('…')), 'description is visibly truncated with an ellipsis');
  await change('search-desc-more');
  ok(!!await part('search-popup') && !(await part('search-popup')).hidden && (await part('search-popup'))?.text.length > 3, 'description ellipsis opens the full in-world description popup');
  await change('search-popup-close');
  ok(await part('search-popup') === null, 'native Close dismisses the description popup');
  const songBefore = JSON.stringify(await rows('search-song-'));
  await smoothChange('search-songs-down', ['search-song-'], 'search-song-1', 'y', 1, [{ x: 1134, y: 632, w: 322, h: 175 }]);
  ok(JSON.stringify(await rows('search-song-')) !== songBefore, 'song chevron reveals different actual song entries');
  await change('search-songs-up');
  await smoothChange('search-results-down', ['search-result-'], 'search-result-1', 'y', 1, [{ x: 534, y: 322, w: 532, h: 475 }]);
  ok((await rows('search-result-')).some(r => r.key === 'search-result-4'), 'results chevron changes the actual result window');
  await change('search-results-up');
  const initialRadios = await rows('search-radio-'), selectedInk = initialRadios.find(r => r.key === 'search-radio-0')?.strokes[0];
  ok(!!selectedInk && selectedInk !== '#708392', 'selected radio has a distinct actual stroke colour');
  for (const [key, genre] of [['search-radio-1', 'Pop'], ['search-radio-2', 'Electronic']]) {
    await change(key);
    const radioRows = await rows('search-radio-');
    ok((await searchState()).genre === genre && radioRows.filter(r => r.strokes.includes(selectedInk)).length === 1
      && radioRows.find(r => r.key === key)?.strokes.every(c => c === selectedInk)
      && radioRows.filter(r => r.key !== key).every(r => r.strokes.every(c => c === '#708392')), `${genre} radio selection is one-at-a-time in state and actual white/disabled strokes`);
  }
  await change('search-radio-0');
  await smoothChange('search-filter-down', ['search-radio-'], 'search-radio-1', 'y', 1, [{ x: 44, y: 522, w: 322, h: 275 }]);
  // Three visible rows (VR legibility, Derrick 00:40): one step reveals Hip-Hop (row 3).
  ok((await rows('search-radio-')).some(r => r.text.includes('Hip-Hop')), 'filter chevron scrolls to new Genre entries');
  await change('search-filter-up');
  await change('search-tab-time');
  const timeLabels = (await rows('search-radio-')).flatMap(r => r.text);
  // Rows fill the panel (rule 5), so the page count depends on the band: page until Down is spent (or hidden).
  for (let i = 0; i < 6 && (await part('search-filter-down'))?.interactive; i++) { await change('search-filter-down'); timeLabels.push(...(await rows('search-radio-')).flatMap(r => r.text)); }
  const buckets = [...new Set(timeLabels.filter(t => t !== 'Any length'))];
  ok(JSON.stringify(buckets) === JSON.stringify(['Under 5 min', '5–15 min', '15–30 min', '30–45 min', '45+ min']), `Time draws exactly the five specified buckets: ${JSON.stringify(buckets)}`);
  for (let i = 0; i < 6 && (await part('search-filter-up'))?.interactive; i++) await change('search-filter-up');
  // (5) Tag rows: no provider subtext on the row; the provider is in the row's hover text.
  await change('search-tab-tag');
  const tagRows = (await rows('search-radio-')).filter(r => r.text.length);
  ok(tagRows.length > 1 && tagRows.every(r => !r.text.some(t => /^(AeroBeat|BeatSaver)$/.test(t)) && r.text.length === 1), `Tag rows draw only the tag name (no provider subtext): ${JSON.stringify(tagRows.slice(0, 3).map(r => r.text))}`);
  const tagKey = await page.evaluate(() => { const items = window.__ml.searchV2FilterItems({ ...window.__ml.searchV2State, tab: 'tag' }); return `search-radio-${items.findIndex(t => t.key === 'High energy')}`; });
  await hoverTooltip(tagKey, 'High energy · AeroBeat tag', 'search-filters');
  await change('search-tab-genre');
  // (2) Results = search text AND every active filter: Creator kitebeat alone, then with the text 'Little'.
  await change('search-tab-creator');
  const kiteRow = await page.evaluate(() => `search-radio-${window.__ml.searchV2FilterItems({ ...window.__ml.searchV2State, tab: 'creator' }).findIndex(t => t.key === 'kitebeat')}`);
  for (let i = 0; i < 6 && !(await part(kiteRow))?.interactive && (await part('search-filter-down'))?.interactive; i++) await change('search-filter-down');
  await change(kiteRow);
  const creatorResults = (await rows('search-result-')).flatMap(r => r.text).join(' ');
  ok((await searchState()).creator === 'kitebeat' && creatorResults.includes('Neon Fern Rush') && creatorResults.includes('Little Thunder'), 'Creator radio selection renders matching workout results');
  await click('search-field');
  await page.keyboard.insertText('Little'); await page.keyboard.press('Enter'); await checkpoint();
  // Expected sets from the catalogue itself (text matches playlist or song names), independent of the UI code path.
  const expect = (q, creator) => page.evaluate(([q, creator]) => window.__ml.SEARCH_CATALOG.filter(p => (!creator || p.creator === creator)
    && (p.name.toLowerCase().includes(q) || p.songs.some(s => s.title.toLowerCase().includes(q)))).map(p => p.id).sort().join(), [q.toLowerCase(), creator]);
  const shown = () => page.evaluate(() => window.__ml.searchV2Results().map(p => p.id).sort().join());
  const both = await shown(), textOnly = await expect('Little', null), andSet = await expect('Little', 'kitebeat');
  ok((await searchState()).query.search === 'Little' && (await searchState()).creator === 'kitebeat' && both === andSet && both.length > 0 && textOnly.split(',').length > both.split(',').length
    && (await rows('search-result-')).filter(r => r.text.length).length === both.split(',').length, `results combine the search text AND the active Creator filter: ${JSON.stringify({ both, textOnly })}`);
  // The Creator list is still scrolled to kitebeat: page back up to its "Any creator" row first.
  for (let i = 0; i < 6 && !(await part('search-radio-0'))?.interactive && (await part('search-filter-up'))?.interactive; i++) await change('search-filter-up');
  await change('search-radio-0');
  ok(await shown() === textOnly, `clearing the Creator filter leaves every text match: ${textOnly}`);
  // Typed text alone (no filter): exactly the catalogue's text matches, fewer than the whole catalogue, the first drawn.
  const firstDrawn = (await rows('search-result-0')).flatMap(r => r.text).join(' '), firstName = await page.evaluate(() => window.__ml.searchV2Results()[0]?.name);
  ok((await searchState()).query.search === 'Little' && await shown() === textOnly && firstDrawn.includes(firstName)
    && textOnly.split(',').length < (await page.evaluate(() => window.__ml.SEARCH_CATALOG.length)), `native playlist/song search narrows actual results: ${textOnly}`);
  const chosen = await page.evaluate(() => window.__ml.searchV2State.selected ?? window.__ml.searchV2Results()[0]?.id);
  await step('search-workout', 'home-v2-preview');
  ok(await screen() === 'home-v2-preview' && await page.evaluate(id => String(window.__ml.nav.params.id) === String(id), chosen), 'Search Select CTA opens the selected Playlist preview, never gameplay directly');
  await backToHome();
}
const L_isDark = h => { const n = parseInt(h.slice(1), 16), [r, g, b] = [n >> 16 & 255, n >> 8 & 255, n & 255]; return 0.2126 * r + 0.7152 * g + 0.0722 * b < 90; };
async function checkPalette() {
  await setupV2();
  ok((await page.evaluate(() => window.__ml.palette.name)) === 'dark', 'Colours default to Dark (current look)');
  const sample = () => page.evaluate(() => {
    const key = ['v2-header-bg', 'v2-nav-bg', 'v2-top-bar'];
    const roots = key.map(k => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === k)?.root);
    const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-header-bg');
    const c = it.canvas, d = c.getContext('2d').getImageData(Math.floor(c.width / 2), Math.floor(c.height / 2), 1, 1).data;
    return { roots, centre: [d[0], d[1], d[2]] };
  });
  const dark = await sample();
  await demoAction('palette-light'); await checkpoint();
  const light = await sample();
  const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  ok((await page.evaluate(() => window.__ml.palette.name)) === 'light' && lum(light.centre) > lum(dark.centre) + 80, `native Demo Colours: Light actually redraws the shared header panel lighter: ${JSON.stringify([dark.centre, light.centre])}`);
  ok(await page.evaluate(() => {
    const keys = ['v2-header-bg', 'v2-nav-bg', 'v2-top-bar'];
    return keys.every(k => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === k && i.keep));
  }), 'Light keeps the same persistent shared bars (redrawn in place, not rebuilt)');
  // WCAG AA for the active token set's body and muted text on its own panel fill.
  const ratio = await page.evaluate(() => {
    const p = window.__ml.palette, rgb = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    const L = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const cr = (a, b) => { const [x, y] = [L(rgb(a)), L(rgb(b))].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
    return { text: cr(p.text, p.panelFill), muted: cr(p.mutedText, p.panelFill), cta: cr(p.ctaText, p.cta) };
  });
  ok(ratio.text >= 4.5 && ratio.muted >= 4.5 && ratio.cta >= 4.5, `Light text, muted text and CTA labels meet WCAG AA contrast: ${JSON.stringify(ratio)}`);
  // Light screens still pass every per-screen check (text fit, no dev copy, one Demo).
  // Derrick 19:03: cover-card title backing stays a translucent DARK scrim in every set.
  const coverContrast = () => page.evaluate(() => {
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const L = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const cr = (a, b) => { const [x, y] = [L(a), L(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
    const sc = window.__ml.palette.cover, ink = hex(sc.text), fill = hex(sc.fill);
    // Analytic worst cases: pure white and pure black cover under the scrim.
    const over = base => base.map((v, i) => v * (1 - sc.alpha) + fill[i] * sc.alpha);
    const worst = { white: cr(ink, over([255, 255, 255])), black: cr(ink, over([0, 0, 0])) };
    // Actual rendered backing pixels behind each visible card's title: the bottom name strip (Derrick Dec 8 item 3:
    // bright artwork above, a dark strip only behind the playlist name), left margin with no glyphs.
    // Listed tiles only: a decorative scroll peek is faded toward its outer edge by design (kit scrollViewport).
    const cards = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && !i.peeking && /^v2-card-\d+-\d+$/.test(i.key) && i.canvas);
    let min = Infinity, lumMin = 1, lumMax = 0, at = null;
    for (const i of cards) {
      const c = i.canvas, s = c.width / i.w, H = i.h, strip = Math.max(44, window.__ml.kit.metrics.TEXT_MIN * 2 + 8), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      for (let y = Math.floor((H - strip + 4) * s); y < Math.floor((H - 4) * s); y++) for (let x = Math.floor(3 * s); x < Math.floor(9 * s); x++) {
        const k = (y * c.width + x) * 4; if (d[k + 3] < 250) continue;
        const px = [d[k], d[k + 1], d[k + 2]], l = L(px); lumMin = Math.min(lumMin, l); lumMax = Math.max(lumMax, l);
        const ratio = cr(ink, px); if (ratio < min) { min = ratio; at = { key: i.key, x: Math.round(x / s), y: Math.round(y / s), px, peeking: Boolean(i.peeking), w: i.w, h: i.h }; }
      }
    }
    return { name: window.__ml.palette.name, cover: sc, cards: cards.length, min, lumMin, lumMax, worst, at };
  });
  const lightCover = await coverContrast();
  ok(lightCover.cards >= 6 && lightCover.min >= 4.5 && lightCover.worst.white >= 4.5 && lightCover.worst.black >= 4.5 && L_isDark(lightCover.cover.fill),
    `Light keeps the dark translucent cover-title scrim; actual title backing contrast >= 4.5 on bright and dark covers: ${JSON.stringify({ min: lightCover.min, worst: lightCover.worst, lum: [lightCover.lumMin, lightCover.lumMax], cards: lightCover.cards, at: lightCover.at })}`);
  await change('v2-nav-search'); await checkpoint(); await navSettings();
  await step('v2-nav-home', 'home-v2');
  await demoAction('palette-dark'); await checkpoint();
  const back = await sample();
  ok((await page.evaluate(() => window.__ml.palette.name)) === 'dark' && JSON.stringify(back.centre) === JSON.stringify(dark.centre), 'native Demo Colours: Dark restores the exact current look');
  const darkCover = await coverContrast();
  ok(darkCover.min >= 4.5 && JSON.stringify(darkCover.cover) === JSON.stringify(lightCover.cover),
    `Dark uses the identical cover-title scrim with actual contrast >= 4.5: ${JSON.stringify({ min: darkCover.min, cards: darkCover.cards })}`);
}
// Binding rule (Derrick 08:06): guests and free accounts get full Search, Library and song play; Flow
// is free. Only Boxing (and Mixed, which includes Boxing) and the gameplay modifiers are Pro.
async function checkFreeContent() {
  const lockedLive = () => page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.locked).map(i => i.key));
  for (const account of ['guest', 'free']) {
    await setupV2({}, account);
    ok((await lockedLive()).length === 0, `${account} Home has no crown/lock on cards, rows or nav: ${JSON.stringify(await lockedLive())}`);
    if (!preview35Only) {
      await change('v2-nav-library');
      ok((await v2()).panel === 'library' && (await lockedLive()).length === 0 && (await cards(0)).length > 0, `${account} Library is open with no crown/lock`);
      // Derrick 08:46: Create, Upload and Share are free; no lock anywhere in Create.
      await stepNav('create', 'home-v2-create'); await checkpoint();
      for (const tab of ['playlists', 'new', 'upload']) {
        if (await part(`create-tab-${tab}`)) await change(`create-tab-${tab}`);
        ok((await lockedLive()).length === 0, `${account} Create · ${tab} has no crown/lock: ${JSON.stringify(await lockedLive())}`);
      }
    }
    await change('v2-nav-search');
    ok((await v2()).panel === 'search' && (await lockedLive()).length === 0, `${account} Search is open with no crown/lock: ${JSON.stringify(await lockedLive())}`);
    await step('search-workout', 'home-v2-preview');
    const video = () => page.evaluate(() => window.__ml.previewV2Model()?.modifiers.find(m => m.id === 'video'));
    const initial = await video();
    ok(initial?.kind === 'video' && initial.label === 'Video' && initial.selected === true && initial.locked === false && initial.disabled === false, `${account} Video defaults on and is free`);
    await change('preview-mod-video');
    ok((await video())?.selected === false, `${account} Video switches off`);
    await change('preview-mod-video');
    ok((await video())?.selected === true, `${account} Video switches back on`);
    const locks = await lockedLive();
    // Mirror/Speed are Pro modifiers like the others (Derrick Dec 9 08:55); they may sit below the visible rows.
    // The ORDER pass checks every row, including those outside the live scroll viewport.
    // Lane Changes uses option-level authorization rather than a native Pro lock.
    const expected = ['preview-mode-boxing', 'preview-mode-mixed', 'preview-theme'];
    const proRows = await page.evaluate(() => ['mirror', 'speed'].map(k => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === `preview-mod-${k}`)).map(i => i && Boolean(i.locked)));
    ok(proRows.every(l => l === true), `${account} Preview Mirror and Playback Speed are Pro-locked like the other modifiers: ${JSON.stringify(proRows)}`);
    // Derrick 13:34: the accessibility modifiers come FIRST and are FREE; every other modifier is Pro-locked, in order.
    {
      const ORDER = ['onehanded', 'seated', 'lane', 'obstacles', 'nobombs', 'knees', 'mirror', 'speed'];
      const rows = await page.evaluate(ids => ids.map(id => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === `preview-mod-${id}`); return i && { id, y: i.y, locked: Boolean(i.locked) }; }), ORDER);
      ok(rows.every(Boolean) && rows.every((r, i) => i === 0 || r.y > rows[i - 1].y)
        && rows.every(r => r.locked === !['onehanded', 'seated', 'lane'].includes(r.id)),
        `${account} Modifiers order One-handed, Seated, Lane Changes, Obstacles, No Bombs, Knee Strikes, Mirror, Speed; lane uses option authorization, not a native Pro lock: ${JSON.stringify(rows.map(r => r && [r.id, r.locked]))}`);
      // Integration (Dec 9): a locked Pro row shows its BASELINE. Obstacles is positive and baseline ON (locked ON with
      // the crown); every other locked Pro row is OFF (knees off, speed 1×) even with a saved Pro value.
      await page.evaluate(() => { Object.assign(window.__ml.state.prefs.modifiers, { knees: true, mirror: true, speed: 1.25, noBombs: true }); window.__ml.nav.refresh(); });
      await checkpoint();
      // Kit d5d22f44: locked rows draw the crown (no switch); the baseline is the host's supplied fact, Speed draws its rate.
      const baseline = await page.evaluate(() => ['obstacles', 'nobombs', 'knees', 'mirror', 'speed'].map(id => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === `preview-mod-${id}`);
        const m = window.__ml.previewV2Model()?.modifiers.find(m => m.id === id);
        return i && { id, locked: Boolean(i.locked), modelLocked: m?.locked, selected: m?.selected, rate: m?.rate, text: (window.__mlDrawnText.get(i.canvas) || []) }; }));
      const b = id => baseline.find(r => r?.id === id) ?? {};
      ok(baseline.every(r => r?.locked && r.modelLocked) && b('obstacles').selected === true && b('nobombs').selected === false && b('knees').selected === false
        && b('mirror').selected === false && b('speed').rate === 1 && b('speed').text.includes('1×'),
        `${account} locked rows show the baseline: Obstacles ON, No Bombs/Knee strikes/Mirror off, Speed 1× (saved Pro values not shown): ${JSON.stringify(baseline)}`);
      const crowns = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && i.locked && /^preview-/.test(i.key)).map(i => {
        const [W, H] = i.plateSize ?? [i.w, i.h];
        // Native lockBadgeLayout/crownBadge geometry identifies the right-edge disc. End angle 7
        // alone also matches artwork decoration (e.g. Theme's r12 circle). Do NOT filter by y:
        // the actual crown must still fail if shifted vertically.
        const cx = W - Math.min(22, H * .32) - 4, radius = Math.min(18, H * .28);
        const extent = radius + Math.max(1.6, window.__ml.kit.metrics.STROKE_MIN ?? 1.6) / 2;
        const arcs = (window.__mlDrawnArcs.get(i.canvas) || []).filter(a => a[3] === 0 && a[4] === 7);
        const badges = arcs.filter(a => Math.abs(a[0] - cx) < .01 && Math.abs(a[2] - radius) < .01)
          .map(a => ({ x: a[0], y: a[1], r: a[2], contained: a[0] - extent >= 0 && a[0] + extent <= W && a[1] - extent >= 0 && a[1] + extent <= H }));
        const fills = window.__mlDrawnFills.get(i.canvas) || [], strokes = window.__mlDrawnStrokes.get(i.canvas) || [];
        return { key: i.key, W, H, badges, arcs, discStyle: fills.some(c => c === '#fff' || c === '#ffffff') && strokes.includes('rgba(11,69,102,0.55)') };
      }));
      ok(crowns.length > 0 && crowns.every(c => c.discStyle && c.badges.length === 1 && c.badges.every(b => b.contained && Math.abs(b.y - c.H / 2) < .5)),
        `${account} actual Pro crown discs have native geometry/style, stay in bounds and are vertically centered: ${JSON.stringify(crowns)}`);
      await hoverTooltip('preview-mod-mirror', 'Swap the chart left and right', 'preview-modifiers');
      for (let n = 0; n < 4 && (await part('preview-modifiers-up'))?.interactive; n++) await change('preview-modifiers-up');
      // ...and a saved Pro Mirror never blocks the free One-handed (non-Pro plays Mirror off).
      await change('preview-mod-onehanded');
      ok(await page.evaluate(() => window.__ml.previewModifiers().oneHanded) === 'left', `${account} a saved Pro Mirror does not block the free One-handed`);
      await change('preview-mod-onehanded'); await change('preview-mod-onehanded');
      await page.evaluate(() => { Object.assign(window.__ml.state.prefs.modifiers, { knees: false, mirror: false, speed: 1, noBombs: false }); window.__ml.nav.refresh(); });
      await checkpoint();
      // The free accessibility rows work for guest/free: One-handed cycles Off → Left → Right → Off; Seated toggles.
      const oh = [];
      for (let n = 0; n < 3; n++) { await change('preview-mod-onehanded'); oh.push(await page.evaluate(() => window.__ml.previewModifiers().oneHanded)); }
      await change('preview-mod-seated'); const seatOn = await page.evaluate(() => window.__ml.previewModifiers().seated);
      await change('preview-mod-seated'); const seatOff = await page.evaluate(() => window.__ml.previewModifiers().seated);
      ok(JSON.stringify(oh) === JSON.stringify(['left', 'right', null]) && seatOn === true && seatOff === false && await normalHeader(),
        `${account} One-handed (Off → Left → Right → Off) and Seated work without Pro: ${JSON.stringify({ oh, seatOn, seatOff })}`);
      // Seated / One-handed never flip the paid Obstacles row (it stays locked ON, prefs untouched).
      await change('preview-mod-seated'); await change('preview-mod-onehanded');
      const obs = await part('preview-mod-obstacles'), stored = await page.evaluate(() => ({ m: window.__ml.previewModifiers().obstacles, o: window.__ml.state.prefs.options.obstaclesOff }));
      const obsModel = await modModel('obstacles');
      ok(obs?.locked && obsModel?.locked && obsModel.selected === true && stored.m === true && stored.o === false,
        `${account} Seated + One-handed ON leave the locked Obstacles row ON: ${JSON.stringify({ text: obs?.text, obsModel, stored })}`);
      await change('preview-mod-seated'); await change('preview-mod-onehanded'); await change('preview-mod-onehanded');
    }
    // Derrick Dec 9 09:31: Knee strikes is OFF by default and Pro-only to toggle: guest/free see it locked OFF with the crown,
    // and a native press changes nothing.
    {
      for (let n = 0; n < 4 && (await part('preview-mod-knees'))?.hidden && (await part('preview-modifiers-down'))?.interactive; n++) await change('preview-modifiers-down');
      const k = await part('preview-mod-knees'), toggles = await page.evaluate(() => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-mod-knees'); return (window.__mlDrawnFills?.get(i?.canvas) || []).length; });
      const km = await modModel('knees');
      ok(k && !k.hidden && k.locked && JSON.stringify(k.text) === JSON.stringify(['Knee Strikes']) && km?.locked && km.selected === false && await modToggle('preview-mod-knees') === null
        && await page.evaluate(() => window.__ml.state.prefs.modifiers.knees === false),
        `${account} Knee strikes is locked OFF with the crown: ${JSON.stringify({ locked: k?.locked, text: k?.text, toggles })}`);
      await click('preview-mod-knees'); await settle();
      ok(await page.evaluate(() => window.__ml.state.prefs.modifiers.knees === false), `${account} a press on locked Knee strikes leaves it OFF`);
      await waitForHeader();
      for (let n = 0; n < 4 && (await part('preview-modifiers-up'))?.interactive; n++) await change('preview-modifiers-up');
    }
    ok(expected.every(k => locks.includes(k)) && locks.every(k => /^preview-(mode-(boxing|mixed)|mod-|theme$)/.test(k))
      && !locks.includes('preview-workout-cta') && !locks.includes('preview-mode-flow') && !locks.includes('preview-difficulty'),
      `${account} Preview locks only Boxing, Mixed, Use Theme (kept ON) and the modifier rows: ${JSON.stringify(locks)}`);
    await checkWebcamLanes(account);
    // Derrick 09:04: the playlist theme applies for everyone; guest/free cannot turn Use Theme off.
    await page.evaluate(() => { window.__ml.state.prefs.useTheme = true; });
    await click('preview-theme'); await settle();
    const themeRow = await part('preview-theme');
    ok(await hasToast() && await page.evaluate(() => window.__ml.state.prefs.useTheme === true) && themeRow?.text.includes('Use Theme'),
      `${account} cannot turn Use Theme off: the press shows the Premium toast and the playlist theme stays ON`);
    await waitForHeader();
    await hoverTooltip('preview-theme', 'Premium can turn off playlist themes', 'preview-workout');
    // Charts package item 1: difficulty is FREE for every account (no lock, the press changes it). Rebuild after the
    // direct pref reset so the screen draws (and steps from) Auto, not a value left by an earlier check.
    await page.evaluate(() => { window.__ml.state.prefs.options.difficulty = 'auto'; window.__ml.nav.refresh(); }); await checkpoint();
    await pickDifficulty('aerobeat', 1);
    ok(await page.evaluate(() => window.__ml.state.prefs.options.difficulty === 1) && (await part('preview-difficulty'))?.text.includes('Easy ● AeroBeat') && !(await part('preview-difficulty'))?.locked,
      `${account} chooses a fixed difficulty for free (Auto → Easy, no lock)`);
    await page.evaluate(() => { window.__ml.state.prefs.options.difficulty = 'auto'; window.__ml.nav.refresh(); }); await checkpoint();
    await change('preview-mode-boxing');
    ok(await hasToast() && await page.evaluate(() => window.__ml.state.prefs.mode) !== 'boxing',
      `${account} Boxing shows the full "Part of AeroBeat Premium" toast and does not change the mode`);
    await waitForHeader();
    if (account === 'guest') {
      await page.evaluate(() => { Object.assign(window.__ml.state, { input: 'mouse', calibrated: false }); window.__ml.nav.refresh(); });
      await checkpoint();
      const before = await page.evaluate(() => window.__screenLog.length);
      await click('preview-workout-cta'); await settle();
      ok(await hasToast('Workouts require webcam or VR') && await screen() === 'home-v2-preview'
        && await page.evaluate(n => window.__screenLog.length === n && !window.__ml.nav.gameplayOverlay, before),
        'mouse Workout shows a header notice without opening a modal or starting gameplay');
      await waitForHeader();
      await page.evaluate(() => { Object.assign(window.__ml.state, { input: 'webcam', calibrated: true }); window.__ml.nav.refresh(); });
      await checkpoint();
    }
    await step('preview-workout-cta', 'play');
    ok(await page.evaluate(() => window.__mlRun.mode === 'flow'), `${account} Workout CTA plays the song in Flow (free)`);
    await step('hud-pause', 'pause'); await step('pause-exit', 'confirm'); await step('confirm-yes', 'results');
    await backToHome();
  }
}
// The shared Preview lists do not publish their clip window on the part (producer gap, reported to the kit owner):
// at rest, the window is exactly the bounds of the list's fully visible rows.
const restWindow = prefix => page.evaluate(prefix => {
  const rows = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && !i.disabled && i.key?.startsWith(prefix) && /-\w+$/.test(i.key));
  if (!rows.length) return [];
  const l = Math.min(...rows.map(i => i.x - i.w / 2)), r = Math.max(...rows.map(i => i.x + i.w / 2));
  const t = Math.min(...rows.map(i => i.y - i.h / 2)), b = Math.max(...rows.map(i => i.y + i.h / 2));
  return [{ x: l, y: t, w: r - l, h: b - t }];
}, prefix);
// Charts / provider package on the shared Preview: AeroBeat / BeatSaver, Auto-difficulty lock,
// per-song fallback (including Boxing/Mixed), source badges, the per-song editor (Play/Skip, difficulty, Charts,
// Use playlist settings), the unavailable/skipped count, greyed skipped rows, override markers, and per-athlete
// per-playlist persistence in the mock store. Every change is a native press.
// Derrick Dec 9 10:17: Preview Shuffle + the readiness rule. Shuffle randomizes this Preview's order only (reopening
// restores the default); order and per-song overrides carry into gameplay. Changing mode, difficulty, modifiers, theme,
// overrides or shuffling NEVER puts Preview into a loading state: the Workout CTA stays enabled and drawn "Workout" on
// every rendered frame, no busy/loading copy appears, and no control is disabled by a pending state.
async function checkPreviewShuffleReady() {
  const order = () => page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && /^preview-song-\d+$/.test(i.key))
    .sort((a, b) => a.y - b.y).map(i => i.key.replace('preview-song-', '')));
  const readyWhile = async (label, act, target = 'preview-workout-cta') => {
    // Observe the mutation, not the native paging needed to reach its target (C4 Dec10 approval).
    await revealPreview(target); await settle();
    await page.evaluate(() => {
      const probe = window.__mlReadyProbe = { frames: 0, bad: [], done: false };
      const tick = () => {
        if (probe.done) return;
        const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing);
        const cta = live.find(i => i.key === 'preview-workout-cta'), text = cta && (window.__mlDrawnText.get(cta.canvas) || []);
        const loading = live.filter(i => !i.hidden && /^preview-/.test(i.key ?? '')).flatMap(i => window.__mlDrawnText.get(i.canvas) || []).filter(t => /loading|preparing|getting ready/i.test(t));
        probe.frames++;
        // Producer35 CENTER editor preserves the wide Playlist/CTA. Native viewport clipping is not busy:
        // require enabled input when fully visible, and authoritative readiness on EVERY frame regardless of scroll.
        const full = i => { const v = i?.scrollViewports?.[0]; return i && !i.hidden && i.root.enabled && (!v || (i.y - i.h / 2 >= v.y - .01 && i.y + i.h / 2 <= v.y + v.h + .01)); };
        const editor = live.some(i => i.key === 'preview-song-editor' && !i.hidden), model = window.__ml.previewV2Model();
        const editorBusy = editor && live.filter(i => /^preview-song-(skip|difficulty|reset)$/.test(i.key) && full(i))
          .some(i => i.disabled);
        const scrolling = Boolean(window.__ml.scrollBusy?.());
        if (!cta || !text?.includes('Workout') || (!scrolling && full(cta) && cta.disabled) || model.busy || !model.start.enabled || (!scrolling && editorBusy) || loading.length) {
          // OBSERVATION ONLY: retain the original full()/failure gate above, including every bad frame.
          const rawViewports = cta?.scrollViewports, viewports = (Array.isArray(rawViewports) ? rawViewports : rawViewports ? [rawViewports] : []).map(v => ({ ...v }));
          const fullXYByViewport = viewports.map(v => Boolean(cta && cta.x - cta.w / 2 >= v.x - .01 && cta.x + cta.w / 2 <= v.x + v.w + .01
            && cta.y - cta.h / 2 >= v.y - .01 && cta.y + cta.h / 2 <= v.y + v.h + .01));
          probe.bad.push({ editor, cta: Boolean(cta), disabled: cta?.disabled, ctaFullyVisible: Boolean(full(cta)), text, loading, busy: model.busy, start: model.start,
            hostScrollBusy: scrolling, ctaState: cta && { id: cta.id, show: cta.show, want: cta.want, hidden: Boolean(cta.hidden), rootEnabled: cta.root.enabled,
              x: cta.x, y: cta.y, w: cta.w, h: cta.h, targetDisabled: window.__ml.menu.hands.targets.find(t => t.name === cta.id)?.disabled },
            ctaViewports: viewports, ctaFullXYByViewport: fullXYByViewport,
            ctaFullXY: Boolean(cta && !cta.hidden && cta.root.enabled && (!viewports.length || fullXYByViewport.some(Boolean))),
            nativeChevrons: live.filter(i => /^preview-(songs|editor)-(up|down)$/.test(i.key ?? '')).map(i => ({ id: i.id, key: i.key, disabled: i.disabled,
              hidden: Boolean(i.hidden), rootEnabled: i.root.enabled, targetDisabled: window.__ml.menu.hands.targets.find(t => t.name === i.id)?.disabled })) });
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await act(); await settle();
    const r = await page.evaluate(() => { const p = window.__mlReadyProbe; p.done = true; return { frames: p.frames, bad: p.bad.slice(0, 3) }; });
    await revealPreview('preview-workout-cta'); await settle();
    ok(r.frames > 3 && r.bad.length === 0 && (await part('preview-workout-cta'))?.interactive,
      `Preview stays ready (Workout enabled, no loading) on every frame while ${label}: ${JSON.stringify(r)}`);
  };
  await page.evaluate(() => { const ml = window.__ml; Object.assign(ml.state.prefs, { mode: 'flow', charts: 'auto' }); ml.state.prefs.options.difficulty = 'auto'; ml.state.songOverrides = {};
    ml.state.prefs.modifiers = { lane: 'off', obstacles: true, noBombs: false, oneHanded: false, seated: false, knees: false, mirror: false, speed: 1 };
    ml.nav.go('home-v2-preview', { ...ml.nav.params }); }); // a new opening: default order
  await checkpoint();
  const base = await order();
  const shuffledFact = () => page.evaluate(() => window.__ml.previewShuffled?.());
  ok(base.length > 1 && base.join() === base.map((_, i) => String(i)).join() && await shuffledFact() === false, `Preview opens in the playlist's default order, shuffled:false: ${JSON.stringify(base)}`);
  ok((await part('preview-shuffle'))?.interactive, 'Shuffle control is live (kit glyph, host callback)');
  await readyWhile('shuffling', () => change('preview-shuffle'));
  const shuffled = await order();
  ok(shuffled.join() !== base.join() && [...shuffled].sort().join() === [...base].sort().join() && await shuffledFact() === true, `Shuffle reorders the same songs and sets shuffled:true: ${JSON.stringify(shuffled)}`);
  await readyWhile('changing mode', () => change('preview-mode-mixed'));
  await readyWhile('changing difficulty', () => pickDifficulty('aerobeat', 1));
  await readyWhile('changing a modifier', () => change('preview-mod-obstacles'));
  await readyWhile('changing the theme', () => change('preview-theme'));
  ok(JSON.stringify(await order()) === JSON.stringify(shuffled), 'settings changes keep the shuffled order (no reload)');
  await change('preview-mode-flow'); await change('preview-mod-obstacles'); await change('preview-theme');
  await page.evaluate(() => { window.__ml.state.prefs.options.difficulty = 'auto'; }); // undo the difficulty press (shared prefs)
  // A per-song override (skip the song now first) through the song editor, while shuffled.
  const first = `preview-song-${shuffled[0]}`;
  await readyWhile('skipping a song', async () => { await change(first); await change('preview-song-skip'); await change('preview-song-close'); }, first);
  ok(JSON.stringify(await order()) === JSON.stringify(shuffled), 'a per-song override keeps the shuffled order');
  // Gameplay plays the shuffled order, skipping the skipped song.
  const expect = shuffled.filter(i => i !== shuffled[0]); // the shuffled order minus the skipped first song
  await step('preview-workout-cta', 'play');
  const played = await page.evaluate(() => window.__mlRun.playlist.songs.map(s => s.title));
  const titles = await page.evaluate(([id, idx]) => { const p = window.__ml.SEARCH_CATALOG.find(p => p.id === id); return idx.map(i => p?.songs[Number(i)]?.title); }, [playlistId(), expect]);
  ok(played.length === titles.length && played.every((t, i) => t === titles[i]), `Workout plays the shuffled order without the skipped song: ${JSON.stringify({ played, expected: titles })}`);
  await step('hud-pause', 'pause'); await step('pause-exit', 'confirm'); await step('confirm-yes', 'results');
  await backToHome();
  // Reopening Preview restores the default order (overrides persist; the skip stays).
  await page.evaluate(id => window.__ml.nav.go('home-v2-preview', { id, from: 'home-v2', fromParams: { panel: 'search' } }), playlistId()); await checkpoint();
  ok((await order()).join() === base.join() && await shuffledFact() === false, `reopening Preview restores the default order and shuffled:false: ${JSON.stringify(await order())}`);
  await page.evaluate(() => { window.__ml.state.songOverrides = {}; window.__ml.nav.refresh(); }); await checkpoint();
}
let previewPlaylistId = null;
const playlistId = () => previewPlaylistId;
async function checkPreviewCharts() {
  const overrides = () => page.evaluate(() => structuredClone(window.__ml.state.songOverrides ?? {}));
  const playlistId = await page.evaluate(() => window.__ml.nav.params.id), athlete = await page.evaluate(() => window.__ml.state.handle);
  // Every song row part (rows scrolled out of view included: they keep their drawn text and grey state).
  const songRows = () => page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && /^preview-song-\d+$/.test(i.key))
    .map(i => ({ key: i.key, hidden: Boolean(i.hidden), text: window.__mlDrawnText.get(i.canvas) || [], greyed: Boolean(i.greyed), baseFade: i.baseFade ?? 1 })));
  // Restored producer count has its own real scrollable plate; keep the existing exact visible-count gate.
  const header = async () => {
    await revealPreview('preview-unavailable-count');
    return page.evaluate(() => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-unavailable-count'), v = i?.scrollViewports?.[0];
      const full = i && v && !i.hidden && i.root.enabled && i.x - i.w / 2 >= v.x - .01 && i.x + i.w / 2 <= v.x + v.w + .01
        && i.y - i.h / 2 >= v.y - .01 && i.y + i.h / 2 <= v.y + v.h + .01;
      return full ? (window.__mlDrawnText.get(i.canvas) ?? []).join(' ') : null; });
  };
  await page.evaluate(() => { const ml = window.__ml; ml.state.prefs.mode = 'flow'; ml.state.prefs.charts = 'auto'; ml.state.prefs.options.difficulty = 'auto'; ml.state.songOverrides = {}; ml.nav.refresh(); });
  await checkpoint();
  ok(!await part('preview-charts') && await page.evaluate(() => {
    const v = window.__ml.previewV2Model();
    return v.settings.chartsLocked === true && v.settings.charts === 'aerobeat' && v.settings.beatsaverAvailable === false
      && v.playlist.songs.every(s => s.settings.beatsaverAvailable === false);
  }), 'Auto uses AeroBeat, no separate Charts row, and playlist/every song explicitly disable BeatSaver');
  ok(await normalHeader(), 'Auto difficulty does not trigger a Pro upsell');
  const rows0 = await songRows();
  const rowSources = await page.evaluate(() => window.__ml.previewV2Model().playlist.songs.map(s => ({ id: s.id, source: s.source.kind === 'aerobeat' ? 'AeroBeat' : s.source.label, mapper: s.source.mapper })));
  ok(rows0.length > 0 && rows0.every(r => { const source = rowSources.find(s => `preview-song-${s.id}` === r.key), copy = r.text.join(' ');
    return source && copy.includes(source.source) && (!source.mapper || copy.includes(source.mapper)); }),
    `every real row's metadata shows its resolved source and mapper: ${JSON.stringify(rows0.map(r => r.text))}`);
  ok(await header() === '0 songs unavailable / skipped', `count reads 0 with Auto: ${await header()}`);
  await revealPreview(rows0.find(r => !r.hidden).key);
  await hoverTooltip(rows0.find(r => !r.hidden).key, 'Click to change', 'preview-playlist');
  // First slice exposes only AeroBeat; provider fixture metadata cannot enable BeatSaver.
  const records = () => page.evaluate(() => window.__ml.previewV2Model().playlist.songs.map(s => ({
    id: s.id, title: s.title, settings: { ...s.settings }, source: { kind: s.source.kind, label: s.source.label, mapper: s.source.mapper },
    playEnabled: s.playEnabled, skipped: s.skipped, unavailableReason: s.unavailableReason,
  })));
  await pickDifficulty('aerobeat', 1);
  const easy = await records();
  ok(easy.every(s => s.settings.chartsLocked && s.settings.charts === 'aerobeat'), 'Easy is AeroBeat-only');
  await pickDifficulty('aerobeat', 5);
  for (const mode of ['boxing', 'mixed']) {
    await change(`preview-mode-${mode}`);
    ok((await records()).filter(s => s.playEnabled).every(s => s.source.kind === 'aerobeat' && !s.skipped), `${mode} keeps playable AeroBeat charts`);
  }
  await change('preview-mode-flow');
  await pickDifficulty('aerobeat', 0);
  ok((await records()).filter(s => s.playEnabled).every(s => s.source.kind === 'aerobeat'), 'returning to Auto keeps AeroBeat');
  // Per-song editor: open the first row.
  const first = await page.evaluate(() => `preview-song-${window.__ml.previewV2Model().playlist.songs[0].id}`), id = first.replace('preview-song-', '');
  await change(first);
  ok(!!await part('preview-song-editor') && !!await part('preview-playlist') && !!await part('preview-modifiers')
    && await page.evaluate(() => {
      const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing), editor = live.find(i => i.key === 'preview-song-editor' && i.kind === 'panel');
      const settings = live.find(i => i.key === 'preview-workout' && i.kind === 'panel');
      return editor && settings && Math.abs(editor.x - settings.x) < .01 && settings.hidden
        && ['preview-song-play', 'preview-song-skip', 'preview-song-difficulty', 'preview-song-reset'].every(k => live.some(i => i.key === k));
    }), 'a song row opens its CENTER editor (Play/Skip, combined difficulty/provider, reset), retaining wide Modifiers/Playlist and suspended Settings');
  const descriptionFixture = await page.evaluate(() => { const p = window.__ml.previewV2Model().playlist;
    return { playlist: p.id, song: p.songs[0].id, description: p.songs[0].description }; });
  ok(descriptionFixture.playlist === 'search-1' && descriptionFixture.song === id && typeof descriptionFixture.description === 'string' && descriptionFixture.description.trim().length > 0,
    'known search-1 first song MUST supply real description; missing optional data is NOT a description pass');
  await revealPreview('preview-song-description'); const descriptionControl = await part('preview-song-description');
  ok(descriptionControl?.interactive && descriptionControl.text.length === 2 && descriptionControl.text[1].endsWith('...')
    && descriptionFixture.description?.startsWith(descriptionControl.text[0]),
    `required search-1 first-song description paints two-line Read More: ${JSON.stringify(descriptionControl?.text)}`);
  if (descriptionControl?.interactive) {
    await change('preview-song-description');
    ok((await part('preview-description-copy-text'))?.text.join(' ') === descriptionFixture.description,
      'required search-1 native song Read More draws full supplied copy');
    await change('preview-overlay-close');
    ok((await part('preview-song-editor'))?.hidden === false && (await part('preview-workout'))?.hidden === true, 'song description Close returns to CENTER editor while Settings stays suspended');
  } else console.log('  NOT EXERCISED: search-1 native song Read More/Close; mandatory fixture/control assertions FAILED above (no waiver)');
  await change('preview-song-skip');
  ok((await overrides())[athlete]?.[playlistId]?.[id]?.skipped === true, `Skip persists for this athlete and playlist: ${JSON.stringify(await overrides())}`);
  ok(!await part('preview-song-charts'), 'song editor has no separate Charts control');
  await pickDifficulty('aerobeat', 1, true);
  const saved = (await overrides())[athlete][playlistId][id];
  ok(saved.difficulty === 1 && saved.charts === 'aerobeat' && saved.skipped, 'song choice stores difficulty/provider together without losing skip');
  ok(await page.evaluate(() => window.__ml.state.prefs.options.difficulty === 'auto' && window.__ml.state.prefs.charts === 'aerobeat'), 'song choice does not mutate playlist choice');
  await pickDifficulty('aerobeat', 5, true);
  const song = (await records()).find(s => s.id === id);
  ok(song?.id === id && song.settings.charts === 'aerobeat' && song.playEnabled && !song.unavailableReason
    && song.title === easy.find(s => s.id === id)?.title, 'per-song choice preserves song identity and availability');
  await change('preview-song-close');
  const marked = (await songRows()).find(r => r.key === first);
  ok(marked?.greyed && marked.baseFade === .5 && marked.text.some(t => t.startsWith('• ')) && await header() === '1 songs unavailable / skipped',
    `the skipped song is greyed with an override marker and counted: ${JSON.stringify(marked)} ${await header()}`);
  await change('preview-mode-boxing');
  const boxedSong = (await records()).find(s => s.id === id);
  ok(boxedSong?.settings.charts === 'aerobeat' && !boxedSong.settings.chartsLocked && boxedSong.source.kind === 'aerobeat'
    && boxedSong.playEnabled && boxedSong.skipped && boxedSong.title === song.title,
    'per-song choice survives Boxing without losing identity, skip override or availability');
  await change('preview-mode-flow');
  ok(JSON.stringify((await records()).map(s => [s.id, s.title])) === JSON.stringify(easy.map(s => [s.id, s.title])), 'provider, mode and per-song changes preserve the playlist song identities and order');
  // Persistence: per athlete (another athlete sees playlist settings) and per playlist (rebuild keeps it).
  await page.evaluate(() => { window.__ml.state.handle = 'other_athlete#0001'; window.__ml.nav.refresh(); }); await checkpoint();
  ok(!(await songRows()).find(r => r.key === first)?.greyed, 'another athlete does not inherit the override');
  await page.evaluate(h => { window.__ml.state.handle = h; window.__ml.nav.refresh(); }, athlete); await checkpoint();
  ok((await songRows()).find(r => r.key === first)?.greyed, 'the override is restored for its own athlete after a rebuild');
  await change(first);
  await change('preview-song-reset');
  ok(!(await overrides())[athlete][playlistId][id], 'Use playlist settings clears the song override');
  await change('preview-song-close');
  const reset = (await songRows()).find(r => r.key === first);
  ok(!reset?.greyed && !reset?.text.some(t => t.startsWith('• ')) && await header() === '0 songs unavailable / skipped', 'the song returns to the playlist settings (no marker, not greyed)');
}
// The single Lane Changes pill remains a hover target when its next value is disallowed.
// Native activation must not flash, mutate saved values or open Premium. Free VR is blocked too.
async function checkWebcamLanes(label) {
  const savedLane = await page.evaluate(() => { const m = window.__ml.previewModifiers(), saved = m.lane; m.lane = '360'; return saved; });
  if (await page.evaluate(() => window.__ml.state.input !== 'webcam')) { await page.evaluate(() => { window.__ml.state.input = 'webcam'; window.__ml.nav.refresh(); }); await checkpoint(); }
  const lanePrefs = () => page.evaluate(() => ({ m: structuredClone(window.__ml.previewModifiers()), o: structuredClone(window.__ml.state.prefs.options) }));
  const locked = await page.evaluate(() => window.__ml.state.account !== 'premium');
  for (const input of locked ? ['webcam', 'vr'] : ['webcam']) {
    await page.evaluate(input => { window.__ml.state.input = input; window.__ml.nav.refresh(); }, input); await checkpoint();
    const key = 'preview-mod-lane';
    await revealModifier(key); await settle();
    const grey = await page.evaluate(k => { const i = [...window.__ml.kit.items].find(i => i.key === k && i.alive && !i.removing);
      return i && { greyed: Boolean(i.greyed), baseFade: i.baseFade, alpha: (i.disabled ? 0.45 : 1) * (i.fade ?? 1), disabled: Boolean(i.disabled), hidden: Boolean(i.hidden) }; }, key);
    const model = await modModel(key.slice('preview-mod-'.length));
    // A real click at the row's projected centre: nothing changes. The native target may be hover-enabled (kit 566acc18),
    // so its disabled flag is NOT asserted; the outcome is: no lane, no prefs/options change, no flash, no Premium.
    const point = await page.evaluate(k => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === k); if (!i) return null;
      const p = window.__ml.menu.context.camera.camera.worldToScreen(i.root.getPosition()), c = window.__ml.menu.app.graphicsDevice.canvas, r = c.getBoundingClientRect();
      return { x: r.left + p.x * r.width / c.width, y: r.top + p.y * r.height / c.height }; }, key);
    const before = JSON.stringify(await lanePrefs());
    // Sample the row's select flash every rendered frame across the press (the kit sets flash=1 on activation, then decays).
    await page.evaluate(k => {
      const row = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === k);
      const probe = window.__mlLaneFlash = { max: row?.flash ?? null, premium: false, frames: 0, stop: false };
      const tick = () => { if (probe.stop) return; probe.frames++; probe.max = Math.max(probe.max ?? 0, row?.flash ?? 0);
        probe.premium ||= [...window.__ml.kit.items].some(i => i.alive && !i.removing && !i.hidden && (i.key === 'premium-tip' || i.key === 'premium-dim' || (i.key === 'v2-top-bar' && i.toastMuted)));
        requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }, key);
    if (point) { await page.mouse.click(point.x, point.y); await page.mouse.move(-10, -10); await checkpoint(); }
    const flash = await page.evaluate(() => { const p = window.__mlLaneFlash; p.stop = true; return { max: p.max, premium: p.premium, frames: p.frames }; });
    const after = JSON.stringify(await lanePrefs());
    ok(grey?.greyed && !grey.hidden && grey.baseFade === 0.5 && grey.alpha <= 0.5 + 1e-6
      && model?.id === 'lane' && model.kind === 'lane-changes' && model.lane === 'off' && model.selected === false
      && JSON.stringify(model.options) === JSON.stringify(['off', '90', '360'].map(value => ({ value, disabled: value !== 'off', locked: value !== 'off' && locked })))
      && JSON.stringify(await modifierCopy('lane')) === JSON.stringify(['Lane Changes', 'Off'])
      && point && after === before && await modToggle(key) === null && await normalHeader()
      && flash.frames > 0 && flash.max === 0 && !flash.premium && await screen() === 'home-v2-preview',
      `${label} ${input}: ${key} is greyed (baseFade 0.5, drawn alpha ≤ 0.5) and a real native press does nothing (no lane/prefs change, no flash, no Premium, same screen): ${JSON.stringify({ grey, model, flash })}`);
    // C4 decision (Dec 9 23:55): the disabled lane row stays non-selectable but MUST still show the kit's hover copy.
    // A real pointer rests on the row's projected centre; the native target's disabled flag is not asserted.
    if (point) {
      await page.mouse.move(point.x, point.y); await page.waitForTimeout(250);
      await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'v2-tooltip' && !i.hidden
        && i.mats.length && i.mats.every(m => (m.getParameter('uAlpha')?.data ?? 0) > 0.9)), null, { timeout: 3000 }).catch(() => {});
      const tip = await page.evaluate(k => {
        const tips = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && i.key === 'v2-tooltip');
        const row = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === k);
        return { tips: tips.map(i => ({ hidden: i.hidden, enabled: i.root.enabled, text: window.__mlDrawnText.get(i.canvas) || [], alpha: i.mats.map(m => m.getParameter('uAlpha')?.data) })),
          row: row && { disabled: Boolean(row.disabled), targetDisabled: Boolean(row.target?.disabled), hover: Boolean(row.target?.hover), live: Boolean(row.target?.live),
            registered: Boolean(window.__ml.menu.hands.targetsOnScreen()[row.id]) } };
      }, key);
      const expected = LANE_TIPS.off;
      ok(tip.tips.length === 1 && !tip.tips[0].hidden && tip.tips[0].enabled && tip.tips[0].text.join(' ') === expected && tip.tips[0].alpha.every(n => n > 0.9)
        && (await lanePrefs()).m.lane === '360' && (await modModel('lane'))?.lane === 'off',
        `${label} ${input}: blocked ${key} stays non-selectable and shows current-value hover "${expected}" on real pointer rest: ${JSON.stringify(tip)}`);
      await page.mouse.move(-10, -10); await checkpoint();
    }
  }
  await page.evaluate(saved => { window.__ml.previewModifiers().lane = saved; window.__ml.state.input = 'webcam'; window.__ml.nav.refresh(); }, savedLane); await checkpoint();
}
async function checkPreviewV2() {
  // Playlist preview (Derrick 13:38): Modifiers, Workout and the playlist, reached from Search.
  await setupV2({}, 'premium');
  await page.evaluate(() => {
    const ml = window.__ml;
    ml.state.input = 'vr';
    Object.assign(ml.state.prefs, { mode: 'flow', useTheme: true });
    Object.assign(ml.state.prefs.options, { obstaclesOff: false, oneHanded: false, seated: false, difficulty: 'auto' });
    ml.state.prefs.modifiers = { lane: 'off', obstacles: true, noBombs: false, oneHanded: false, seated: false };
    Object.assign(ml.searchV2State, { source: 'all', tab: 'genre', genre: null, artist: null, creator: null, tag: null, time: null,
      query: { search: '' }, selected: null, saved: new Set(), typing: false, narrowTab: 'results' });
  });
  await change('v2-nav-search');
  const chosen = await page.evaluate(() => window.__ml.searchV2State.selected);
  await step('search-workout', 'home-v2-preview');
  await checkpoint();
  const prefs = () => page.evaluate(() => ({ ...structuredClone(window.__ml.state.prefs), modifiers: structuredClone(window.__ml.previewModifiers()) }));
  const navParams = await page.evaluate(() => structuredClone(window.__ml.nav.params));
  ok(navParams.id === chosen && navParams.from === 'home-v2' && navParams.fromParams?.panel === 'search', `Search Select opens home-v2-preview for the selected playlist with Search as its origin: ${JSON.stringify(navParams)}`);
  ok(!!await part('preview-modifiers') && !!await part('preview-workout') && !!await part('preview-playlist'), 'Playlist preview draws Modifiers, Workout and playlist panels');
  ok((await prefs()).modifiers.knees === false && await page.evaluate(() => window.__ml.state.prefs.modifiers.knees === false), 'Knee strikes defaults OFF for everyone (Derrick Dec 9 09:31; state.prefs.modifiers.knees)');
  ok(!!await part('v2-header-bg') && !!await part('v2-nav-bg') && await part('v2-stats') === null && await part('v2-community') === null, 'Playlist preview keeps the shared bars without Home side panels');
  const searchNav = await surface('v2-nav-search'), homeNav = await surface('v2-nav-home');
  ok((await v2()).panel === 'search' && searchNav?.ink.some(r => r.text === 'Search' && r.color !== homeNav?.ink.find(t => t.text === 'Home')?.color), 'footer keeps the Search highlight it came from');
  ok((await part('preview-playlist-header'))?.text.some(t => t.includes('Harbour Sprint')), 'right panel shows the Search catalogue playlist');
  for (const [mode, label] of [['boxing', 'Boxing'], ['mixed', 'Mixed'], ['flow', 'Flow']]) {
    await change(`preview-mode-${mode}`);
    const metadata = await page.evaluate(() => { const p = window.__ml.previewV2Model().playlist; return { creator: p.creator, length: p.length, summary: p.summary }; });
    const copy = (await part('preview-playlist-header'))?.text ?? [];
    ok((await prefs()).mode === mode && metadata.summary.startsWith(`${label} · `)
      && copy.includes(metadata.creator) && copy.includes(metadata.length),
      `native ${label} selects prefs.mode; shared header retains exact creator/length rather than the obsolete mode summary: ${JSON.stringify(copy)}`);
  }
  // Kit d5d22f44 (Derrick 18:49): the panel is titled Settings with NO visible mode-description line; the mode detail is hover-only.
  {
    const settingsPanel = await part('preview-workout'), modeCopy = ['smooth arcs', 'Jab, hook and uppercut', 'Switches between Flow and Boxing'];
    const drawn = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden).flatMap(i => window.__mlDrawnText.get(i.canvas) || []));
    ok(settingsPanel?.text.includes('Settings') && !settingsPanel.text.includes('Workout') && await part('preview-mode-detail') === null
      && !drawn.some(t => modeCopy.some(c => t.includes(c))) && (await part('preview-workout-cta'))?.text.includes('Workout'),
      `Settings panel title and Workout CTA are drawn, with no visible mode description: ${JSON.stringify(settingsPanel?.text)}`);
    await hoverTooltip('preview-mode-flow', 'Sweep through the notes in smooth arcs.', 'preview-workout');
  }
  // Charts package item 2: no 'Automatic - follows your score' subtext on the difficulty row.
  ok(!((await part('preview-difficulty'))?.text ?? []).some(t => /Automatic|follows your score/.test(t)) && (await part('preview-difficulty'))?.text.includes('Auto ● AeroBeat'),
    `Difficulty row reads Auto with no Automatic subtext: ${JSON.stringify((await part('preview-difficulty'))?.text)}`);
  const centeredSettings = await page.evaluate(() => ['preview-difficulty', 'preview-charts'].map(key => {
    const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
    if (!i) return { key, missing: true };
    const H = i.plateSize?.[1] ?? i.h;
    const ink = window.__mlDrawnInk.get(i.canvas) || [];
    return { key, H, text: ink.map(t => t.text), centered: ink.length === 2 && ink.every(t => Math.abs(t.y - (H / 2 + parseFloat(t.font.match(/([\d.]+)px/)?.[1]) * .36)) < .5)
      && Math.abs(ink[0].y - ink[1].y) < .5 };
  }));
  ok(centeredSettings[0]?.centered && centeredSettings[1]?.missing,
    `combined difficulty/provider row is centered with no separate Charts row: ${JSON.stringify(centeredSettings)}`);
  await pickDifficulty('aerobeat', 1);
  for (let k = 2; k <= 5; k++) await pickDifficulty('aerobeat', k);
  ok(!((await part('preview-difficulty'))?.text ?? []).some(t => /Level \d/.test(t)), 'difficulty picker uses named levels');
  await pickDifficulty('aerobeat', 0);
  ok((await prefs()).options.difficulty === 'auto', 'Preview picker returns to Auto');
  await pickDifficulty('aerobeat', 1);
  // Derrick 09:04: Premium can turn the playlist theme off and back on.
  ok((await part('preview-theme'))?.locked === false && (await prefs()).useTheme === true, 'Premium Use Theme starts ON and unlocked');
  await change('preview-theme');
  ok((await prefs()).useTheme === false && await normalHeader(), 'Premium turns Use Theme off natively');
  await change('preview-theme');
  ok((await prefs()).useTheme === true, 'Premium turns Use Theme back on');
  await page.evaluate(() => { window.__ml.state.prefs.options.difficulty = 'auto'; });
  await change('preview-mode-mixed');
  ok((await prefs()).mode === 'mixed', 'native Mixed press selects Mixed');
  await hoverTooltip('preview-mode-mixed', 'Switches between Flow and Boxing within each song.', 'preview-workout');
  // Paid VR: one native cycling pill, current-value hover and exact host option authorization.
  for (const value of ['off', '90', '360', 'off']) {
    if (value !== 'off' || (await prefs()).modifiers.lane !== 'off') await change('preview-mod-lane');
    await revealModifier('preview-mod-lane');
    const model = await modModel('lane'), copy = await modifierCopy('lane');
    const laneRows = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && /^preview-mod-lane(?:90|360)?$/.test(i.key)).map(i => i.key));
    ok((await prefs()).modifiers.lane === value && model?.id === 'lane' && model.kind === 'lane-changes' && model.lane === value
      && JSON.stringify(model.options) === JSON.stringify(['off', '90', '360'].map(value => ({ value, disabled: false, locked: false })))
      && JSON.stringify(laneRows) === JSON.stringify(['preview-mod-lane'])
      && JSON.stringify(copy) === JSON.stringify(['Lane Changes', value === 'off' ? 'Off' : `${value}°`]),
      `paid VR Lane Changes cycles Off → 90° → 360° → Off with one pill, no subtext: ${JSON.stringify({ model, copy })}`);
    await hoverTooltip('preview-mod-lane', LANE_TIPS[value], 'preview-modifiers');
  }
  // Other modifier copy is hover-only.
  for (const [key, title, tip] of [['nobombs', 'No Bombs', 'No bombs to avoid in your workout'],
    ['obstacles', 'Obstacles', 'Adds walls to dodge for an extra bit of workout']]) {
    await revealModifier(`preview-mod-${key}`);
    const row = await part(`preview-mod-${key}`);
    ok(JSON.stringify(row?.text) === JSON.stringify([title]), `${key} row draws only its kit title ${title} (no subtext): ${JSON.stringify(row?.text)}`);
    await hoverTooltip(`preview-mod-${key}`, tip, 'preview-modifiers');
  }
  ok((await modModel('obstacles'))?.selected === true && await modToggle('preview-mod-obstacles') === true, 'Pro Obstacles starts ON (model and drawn switch)');
  await change('preview-mod-obstacles');
  ok(!(await prefs()).modifiers.obstacles && (await prefs()).options.obstaclesOff && (await modModel('obstacles'))?.selected === false && await modToggle('preview-mod-obstacles') === false,
    'Obstacles toggles off (model selected false, drawn switch OFF), synced to prefs.options');
  await change('preview-mod-obstacles');
  ok((await prefs()).modifiers.obstacles && !(await prefs()).options.obstaclesOff && (await modModel('obstacles'))?.selected === true && await modToggle('preview-mod-obstacles') === true,
    'Obstacles toggles back on (drawn switch ON)');
  // Accessibility rows first (Derrick 13:34): One-handed and Seated lead the list; the others page in behind them.
  for (const [key, field] of [['nobombs', 'noBombs'], ['onehanded', 'oneHanded'], ['seated', 'seated']]) {
    // Page down whenever the row is below the visible rows (how many fit depends on the live band).
    if (!(await part(`preview-mod-${key}`))?.interactive && (await part('preview-modifiers-down'))?.interactive) {
      await change('preview-modifiers-down');
      // The page tween must land before the next native press (its rows enable only when fully inside).
      await page.waitForFunction(k => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === k);
        return i && !i.hidden && !i.disabled && window.__ml.menu.hands.targetsOnScreen()[i.id]; }, `preview-mod-${key}`, { timeout: 5000 }).catch(() => {});
    }
    if (field === 'oneHanded') {
      const seen = [], tips = { off: 'Two Handed (default)', left: 'Left Handed Mode', right: 'Right Handed Mode' };
      const read = async () => ({ v: (await prefs()).modifiers.oneHanded, o: (await prefs()).options.oneHanded, hand: (await modModel('onehanded'))?.hand,
        copy: await modifierCopy('onehanded') });
      seen.push(await read()); await hoverTooltip('preview-mod-onehanded', tips[seen.at(-1).hand], 'preview-modifiers');
      for (let n = 0; n < 3; n++) { await change('preview-mod-onehanded'); seen.push(await read()); await hoverTooltip('preview-mod-onehanded', tips[seen.at(-1).hand], 'preview-modifiers'); }
      ok(JSON.stringify(seen.map(s => [s.v, s.hand, s.copy])) === JSON.stringify([[null, 'off', ['One-handed', 'Off']], ['left', 'left', ['One-handed', 'Left']],
        ['right', 'right', ['One-handed', 'Right']], [null, 'off', ['One-handed', 'Off']]])
        && seen.every(s => (s.o ?? null) === s.v),
        `One-handed single pill cycles Off → Left → Right → Off with no subtext: ${JSON.stringify(seen)}`);
      continue;
    }
    await change(`preview-mod-${key}`);
    const on = await prefs();
    await change(`preview-mod-${key}`);
    const off = await prefs();
    ok(on.modifiers[field] === true && off.modifiers[field] === false && (field === 'noBombs' || (on.options[field] === true && off.options[field] === false)), `${field} toggles on and off natively`);
  }
  for (let n = 0; n < 4 && (await part('preview-modifiers-up'))?.interactive; n++) await change('preview-modifiers-up');
  await page.waitForFunction(() => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-mod-onehanded'); return i && !i.hidden && !i.disabled; }, null, { timeout: 5000 }).catch(() => {});
  const groups = await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.root.enabled);
    return [
      ['preview-modifiers', live.filter(i => /^preview-(mod-|modifiers-(up|down)$)/.test(i.key)).map(i => i.key)],
      ['preview-workout', live.filter(i => /^preview-(mode-|difficulty$|charts$|theme$|progress$)/.test(i.key)).map(i => i.key)],
      ['preview-playlist', live.filter(i => /^preview-(bookmark$|workout-cta$|song-\d+$|songs-(up|down)$)/.test(i.key)).map(i => i.key)],
    ];
  });
  for (const [panel, content] of groups) await checkInnerPadding(panel, content);
  // The merged Lane Changes row reduces the list by one. Exercise real clipped-list scrolling
  // against a currently hidden row, rather than assuming Knee Strikes must be below the fold.
  const modViewport = await restWindow('preview-mod-');
  const modScroll = Boolean(await part('preview-modifiers-down'));
  if (modScroll) {
    const target = await page.evaluate(() => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.hidden && /^preview-mod-(knees|mirror|speed)$/.test(i.key))?.key);
    ok(Boolean(target), 'Modifiers overflow has an offscreen native row to reach');
    if (target) await smoothChange('preview-modifiers-down', ['preview-mod-'], target, 'y', 1, modViewport);
  } else ok((await part('preview-mod-knees'))?.interactive && !await part('preview-modifiers-up'), 'all eight Modifiers rows fit the band (Knee strikes live, no chevrons)');
  await revealModifier('preview-mod-knees'); await settle(); // let the page tween land before reading the live row
  const knees = await part('preview-mod-knees');
  const kneesModel = await modModel('knees'), kneesSwitch = await modToggle('preview-mod-knees');
  ok(knees && !knees.hidden && knees.interactive && !knees.locked && JSON.stringify(knees.text) === JSON.stringify(['Knee Strikes']) && kneesModel?.kind === 'knee-strikes'
    && kneesModel.selected === false && !kneesModel.locked && kneesSwitch === false,
    `Modifiers scrolls to a native Knee Strikes row, drawn OFF by default and unlocked for Pro: ${JSON.stringify({ hidden: knees?.hidden, interactive: knees?.interactive, locked: knees?.locked, text: knees?.text, model: kneesModel, kneesSwitch })}`);
  await hoverTooltip('preview-mod-knees', 'Reach up to grab the rings, then SMASH your knee on the incoming strike target', 'preview-modifiers');
  await checkInnerPadding('preview-modifiers', await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.root.enabled && /^preview-(mod-|modifiers-(up|down)$)/.test(i.key)).map(i => i.key)));
  ok((await prefs()).mode === 'mixed' && (await prefs()).modifiers.knees === false, 'Knee strikes stays OFF with Mixed selected (no auto change)');
  await change('preview-mod-knees');
  ok((await prefs()).modifiers.knees === true && (await modModel('knees'))?.selected === true && await modToggle('preview-mod-knees') === true, 'Pro: native press turns Knee strikes ON (model and drawn switch)');
  for (const mode of ['boxing', 'mixed']) await change(`preview-mode-${mode}`);
  ok((await prefs()).modifiers.knees === true, 'selecting Boxing then Mixed leaves Knee strikes ON (no auto change)');
  await change('preview-mod-knees');
  ok((await prefs()).modifiers.knees === false && (await modModel('knees'))?.selected === false && await modToggle('preview-mod-knees') === false, 'Pro: second native press turns Knee strikes back OFF (model and drawn switch)');
  await change('preview-mod-knees'); // ON again for the Mixed / lane-change availability checks below
  await change('preview-mode-flow'); await change('preview-mode-mixed');
  const kneesMixed = await page.evaluate(() => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-mod-knees'); return i && { greyed: Boolean(i.greyed), fade: i.fade, disabled: Boolean(i.disabled) }; });
  ok((await prefs()).modifiers.knees === true && kneesMixed && !kneesMixed.greyed && !kneesMixed.disabled && kneesMixed.fade === 1, `Mixed never greys or disables Knee strikes: ${JSON.stringify(kneesMixed)}`);
  if (modScroll) for (let n = 0; n < 4 && (await part('preview-modifiers-up'))?.interactive; n++) await change('preview-modifiers-up');
  ok(await page.evaluate(() => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-mod-onehanded'); return i && !i.hidden && !i.disabled; }), 'Modifiers Up restores the first rows (One-handed)');
  await change('preview-mod-lane');
  ok((await prefs()).modifiers.lane === '90' && (await prefs()).modifiers.knees === true, 'Knee strikes stays ON alongside lane changes');
  await revealModifier('preview-mod-knees');
  ok((await part('preview-mod-knees'))?.interactive, 'Knee strikes stays available alongside lane changes');
  await change('preview-mod-lane'); await change('preview-mod-lane');
  ok((await prefs()).modifiers.lane === 'off', 'lane change restored to off after the Knee strikes checks');
  // Derrick Dec 9 08:55: Mirror and Playback Speed are Preview MODIFIERS, the same native row component (preview-mod-*),
  // stored in the per-athlete prefs.modifiers. Mirror toggles; Speed cycles 0.75x / 1x / 1.25x (default 1x).
  {
    const reach = async key => {
      for (let n = 0; n < 4 && !(await part(key))?.interactive && (await part('preview-modifiers-down'))?.interactive; n++) await change('preview-modifiers-down');
      return part(key);
    };
    const mirror0 = await reach('preview-mod-mirror'), speed0 = await reach('preview-mod-speed');
    ok(mirror0?.interactive && mirror0.text.includes('Mirror') && speed0?.interactive && speed0.text.includes('Playback Speed') && speed0.text.some(t => t.startsWith('1×'))
      && (await prefs()).modifiers.mirror === false && (await prefs()).modifiers.speed === 1,
      `Preview Modifiers lists Mirror (off) and Playback Speed (1× default) as native modifier rows: ${JSON.stringify([mirror0?.text, speed0?.text])}`);
    await change('preview-mod-mirror');
    ok((await prefs()).modifiers.mirror === true && await page.evaluate(() => window.__ml.state.prefs.modifiers.mirror === true), 'native press turns Mirror ON (per-athlete prefs.modifiers)');
    // Mirror and One-handed cannot combine (no automatic switching).
    await reach('preview-mod-onehanded'); await change('preview-mod-onehanded');
    ok((await prefs()).modifiers.oneHanded === null && (await modModel('onehanded'))?.hand === 'off'
      && JSON.stringify(await modifierCopy('onehanded')) === JSON.stringify(['One-handed', 'Off']), 'with Mirror on, One-handed stays Off with no subtext');
    await reach('preview-mod-mirror'); await change('preview-mod-mirror');
    ok((await prefs()).modifiers.mirror === false, 'second press turns Mirror OFF');
    // ...and the other way round: with One-handed on, Mirror is rejected (the game's rule; no auto-clear of One-handed).
    await reach('preview-mod-onehanded'); await change('preview-mod-onehanded');
    await reach('preview-mod-mirror'); await change('preview-mod-mirror');
    // Mirror has no kit kind: its subtext is removed and its host reason is the hover.
    ok((await prefs()).modifiers.oneHanded === 'left' && (await modModel('onehanded'))?.hand === 'left' && (await prefs()).modifiers.mirror === false
      && (await modModel('mirror'))?.selected === false && await modToggle('preview-mod-mirror') === false,
      'with One-handed on (Left), Mirror stays off (model and drawn switch; One-handed is not cleared)');
    await hoverTooltip('preview-mod-mirror', 'Turn One-handed off first', 'preview-modifiers');
    // Back to Off: Left → Right → Off.
    await reach('preview-mod-onehanded'); await change('preview-mod-onehanded'); await change('preview-mod-onehanded');
    ok((await prefs()).modifiers.oneHanded === null, 'One-handed returns to Off after Right');
    const speeds = [];
    for (let n = 0; n < 3; n++) { await reach('preview-mod-speed'); await change('preview-mod-speed'); speeds.push([(await prefs()).modifiers.speed, ((await part('preview-mod-speed'))?.text ?? []).find(t => /×/.test(t)), (await modModel('speed'))?.rate]); }
    ok(JSON.stringify(speeds.map(s => s[0])) === JSON.stringify([1.25, 0.75, 1]) && speeds.every(([v, t, r]) => t === `${v}×` && r === v),
      `Playback Speed cycles 1× → 1.25× → 0.75× → 1× (host rate fact) and draws its value: ${JSON.stringify(speeds)}`);
    await hoverTooltip('preview-mod-speed', 'Speeds up the song for an extra fast workout', 'preview-modifiers');
    for (let n = 0; n < 4 && (await part('preview-modifiers-up'))?.interactive; n++) await change('preview-modifiers-up');
  }
  const songsBefore = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && !i.disabled && i.key?.startsWith('preview-song-')).map(i => i.key).sort());
  if (await part('preview-songs-down')) {
  // Producer35 may scroll the whole native playlist composite, not just song rows.
  // Derive moving membership from its REAL shared viewport; all other roots remain under the static gate.
  const songScrollKeys = await page.evaluate(() => { const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing);
    const v = live.find(i => i.key === 'preview-song-1')?.scrollViewports?.[0];
    return v ? live.filter(i => i.scrollViewports?.includes(v)).map(i => i.key) : ['preview-song-']; });
  await smoothChange('preview-songs-down', songScrollKeys, 'preview-song-1', 'y', 1, await restWindow('preview-song-'));
  const songsAfter = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && !i.disabled && i.key?.startsWith('preview-song-')).map(i => i.key).sort());
  ok(JSON.stringify(songsAfter) !== JSON.stringify(songsBefore) && songsAfter.some(k => !songsBefore.includes(k)), 'song chevron scrolls the playlist rows');
  await change('preview-songs-up');
  }
  await checkPreviewCharts();
  previewPlaylistId = await page.evaluate(() => window.__ml.nav.params.id);
  await checkPreviewShuffleReady();
  await page.evaluate(id => window.__ml.nav.go('home-v2-preview', { id, from: 'home-v2', fromParams: { panel: 'search' } }), previewPlaylistId); await checkpoint();
  // Webcam: lane rows stay hoverable but greyed, and presses do nothing.
  await page.evaluate(() => { window.__ml.state.input = 'webcam'; window.__ml.nav.refresh(); });
  await checkpoint();
  await checkWebcamLanes('Pro');
  await revealModifier('preview-mod-obstacles'); await settle();
  ok((await part('preview-mod-obstacles'))?.interactive, 'webcam: other modifiers stay available');
  const workoutLog = await page.evaluate(() => window.__screenLog.length);
  await step('preview-workout-cta', 'play');
  ok(await page.evaluate(id => String(window.__ml.nav.params.id) === String(id), chosen), 'Workout CTA starts gameplay on the previewed playlist');
  ok(await page.evaluate(n => JSON.stringify(window.__screenLog.slice(n)) === JSON.stringify(['play']), workoutLog),
    'calibrated player: Workout goes straight to play with no setup or calibration route');
  await step('hud-pause', 'pause');
  await step('pause-exit', 'confirm');
  await step('confirm-yes', 'results');
  await backToHome();
  await page.evaluate(() => { window.__ml.state.prefs.mode = 'flow'; window.__ml.state.input = 'webcam'; });
}
// Producer35 native local presentation. Preserve actual entity/root identity, not just reused part names.
async function checkPreviewContent35() {
  await setupV2({}, 'premium');
  const liveDaily = /^\/review\/latest-ui(?:\/|$)/.test(new URL(page.url()).pathname);
  const todayId = await page.evaluate(() => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-hero')?.playlist?.id);
  await change('v2-hero'); // Latest opens the public Daily; history samples are separate.
  const panel = name => page.evaluate(name => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === name && i.kind === 'panel');
    return i && { id: i.id, x: i.x, y: i.y, w: i.w, h: i.h, hidden: i.hidden, enabled: i.root.enabled }; }, name);
  const save = async () => page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing);
    window.__mlPreview35Refs = { settings: live.filter(i => /^preview-(workout|mode-|difficulty$|charts$|theme$|progress$)/.test(i.key ?? '')),
      sides: live.filter(i => /^preview-(modifiers$|mod-|playlist$|playlist-header$|song-\d+(?:-copy)?$)/.test(i.key ?? '')),
      prefs: JSON.stringify(window.__ml.state.prefs), params: JSON.stringify(window.__ml.nav.params) };
    for (const key of ['settings', 'sides']) window.__mlPreview35Refs[key] = window.__mlPreview35Refs[key].map(item => ({ item, root: item.root, target: item.target }));
  });
  const retained = async (label, sides = true, prefs = true) => {
    const r = await page.evaluate(([sides, prefs]) => {
      const refs = window.__mlPreview35Refs, live = [...window.__ml.kit.items];
      const same = refs => refs.length > 0 && refs.every(({ item, root, target }) => item.alive && !item.removing && live.includes(item) && item.root === root && item.target === target);
      return { settings: same(refs.settings), sides: !sides || same(refs.sides), prefs: !prefs || refs.prefs === JSON.stringify(window.__ml.state.prefs),
        route: refs.params === JSON.stringify(window.__ml.nav.params), ids: refs.settings.map(r => r.item.id) };
    }, [sides, prefs]);
    ok(r.settings && r.sides && r.prefs && r.route, `${label}: original Settings/entities, wide sides, prefs and origin retained: ${JSON.stringify(r)}`);
  };
  const center = async name => { const p = await panel(name), s = await panel('preview-workout');
    ok(p && s && !p.hidden && s.hidden && Math.abs(p.x - s.x) < .01 && Math.abs(p.w - s.w) < .01,
      `${name} is the real CENTER panel (kind:panel), not its same-named toolbar: ${JSON.stringify({ p, s })}`); };
  const model = () => page.evaluate(() => { const v = window.__ml.previewV2Model(); return { id: v.playlist.id, name: v.playlist.name, creator: v.playlist.creator,
    length: v.playlist.length, description: v.playlist.description, songs: v.playlist.songs.map(s => ({ id: s.id, title: s.title, artist: s.artist, length: s.length,
      description: s.description, audioPreview: s.audioPreview, source: { kind: s.source.kind, label: s.source.label, mapper: s.source.mapper } })) }; });
  const subject = await model(), first = subject.songs[0], songKey = `preview-song-${first.id}`;
  await save();
  mkdirSync(shotsOut, { recursive: true });
  console.log('PREVIEW35_CAPTURE_CONTEXT', JSON.stringify(await page.evaluate(() => ({
    url: location.href, viewport: [innerWidth, innerHeight], dpr: devicePixelRatio, metrics: window.__ml.kit.metrics }))));
  await page.screenshot({ path: join(shotsOut, 'preview35-desktop-settings-top.png') });
  console.log('PREVIEW35_SETTINGS_CAPTURE', JSON.stringify(await part('preview-difficulty')));
  const captureModifiersEnd = async width => {
    // Settings owns modifiers in v3. Page only through its physical native chevrons.
    for (let n = 0; n < 30 && (await part('preview-workout-down'))?.interactive; n++) await change('preview-workout-down');
    ok(!(await part('preview-workout-down'))?.interactive, `${width} Settings reaches the native final modifier page`);
    await page.screenshot({ path: join(shotsOut, `preview35-${width}-modifiers-bottom.png`) });
    console.log('PREVIEW35_MODIFIERS_END_CAPTURE', JSON.stringify({ width, theme: await part('preview-theme'), knees: await part('preview-mod-knees') }));
    for (let n = 0; n < 30 && (await part('preview-workout-up'))?.interactive; n++) await change('preview-workout-up');
    ok(!(await part('preview-workout-up'))?.interactive, `${width} Settings returns to native first page`);
  };
  await captureModifiersEnd('desktop');
  const completionScoreboard = async (id, completed, capture = id) => {
    await revealPreview('preview-bookmark'); await settle(); // Its native header stop also reveals the cover.
    const paint = await page.evaluate(() => {
      const ml = window.__ml, p = ml.previewV2Model().playlist, i = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-cover');
      const norm = c => String(c).replace(/\s/g, '').toLowerCase(), strokes = window.__mlDrawnStrokes.get(i?.canvas) ?? [], arcs = window.__mlDrawnArcs.get(i?.canvas) ?? [];
      const panel = [...ml.kit.items].find(j => j.alive && !j.removing && j.kind === 'panel' && j.key === 'preview-playlist' && !j.hidden && j.root.enabled && j.show >= .99);
      const bounds = i?.scrollViewports?.length ? i.scrollViewports : panel ? [{ x: panel.x - panel.w / 2, y: panel.y - panel.h / 2, w: panel.w, h: panel.h }] : [];
      return { id: p.id, completed: p.completed, visible: Boolean(i && !i.hidden && i.root.enabled && i.show >= .99 && bounds.length
        && bounds.some(v => i.x - i.w / 2 >= v.x - .01 && i.x + i.w / 2 <= v.x + v.w + .01 && i.y - i.h / 2 >= v.y - .01 && i.y + i.h / 2 <= v.y + v.h + .01)),
        fixed: !i?.scrollViewports?.length, bounds,
        art: (window.__mlDrawnImages.get(i?.canvas) ?? []).some(r => r.image === p.artwork), strokes,
        highlight: strokes.filter(c => c === norm(ml.palette.highlight)).length, muted: strokes.filter(c => c === norm(ml.palette.mutedText)).length,
        circles: [16, 11].every(radius => arcs.some(a => Math.abs(a[2] - radius) < .01 && Math.abs(a[4] - a[3] - Math.PI * 2) < .01)) };
    });
    ok(paint.id === id && paint.completed === completed && paint.visible && paint.art && !paint.circles,
      `native Preview header ${id} retains visible CURRENT cover artwork without retired completion badge: ${JSON.stringify(paint)}`);
    mkdirSync(shotsOut, { recursive: true });
    await page.screenshot({ path: join(shotsOut, `preview35-header-${capture}.png`) });
    if (await part('preview-tab-results')) await change('preview-tab-results');
    await change('preview-results-personal');
    const board = await page.evaluate(() => {
      const ml = window.__ml, v = ml.previewV2Model(), i = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-results-board');
      const norm = c => String(c).replace(/\s/g, '').toLowerCase(), strokes = window.__mlDrawnStrokes.get(i?.canvas) ?? [], arcs = window.__mlDrawnArcs.get(i?.canvas) ?? [];
      return { id: v.playlist.id, completed: v.playlist.completed, progress: v.progress,
        visible: Boolean(i && !i.hidden && i.root.enabled && i.show >= .99), ink: (window.__mlDrawnInk.get(i?.canvas) ?? []).map(t => t.text),
        highlight: strokes.filter(c => c === norm(ml.palette.highlight)).length,
        check: strokes.filter(c => c === norm(ml.palette.panelFill)).length,
        circles: [16, 11].every(radius => arcs.some(a => Math.abs(a[2] - radius) < .01 && Math.abs(a[4] - a[3] - Math.PI * 2) < .01)) };
    });
    ok(board.id === id && board.completed === completed && board.visible
      && (completed ? board.circles && board.highlight === 1 && board.check >= 1 && board.ink.includes(board.progress.best?.value ?? 'Completed')
        : board.highlight === 0 && (board.progress.kind === 'scores' || board.progress.empty ? board.circles : board.ink.includes(board.progress.label))),
      `Personal Scoreboard ${id} preserves completed:${completed} truth on CURRENT canvas: ${JSON.stringify(board)}`);
    mkdirSync(shotsOut, { recursive: true });
    await page.screenshot({ path: join(shotsOut, `preview35-scoreboard-${capture}.png`) });
    if (await part('preview-tab-workout')) await change('preview-tab-workout');
  };
  await revealPreview('preview-bookmark'); await settle();
  await page.evaluate(() => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-bookmark');
    window.__mlPreview35Refs.bookmark = { item: i, root: i?.root, target: i?.target }; });
  const bookmarkPaint = () => page.evaluate(id => {
    const ml = window.__ml, p = ml.previewV2Model().playlist, i = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-bookmark'), ref = window.__mlPreview35Refs.bookmark;
    const norm = c => String(c).replace(/\s/g, '').toLowerCase();
    return { id: p.id, member: ml.searchV2State.saved.has(id), saved: p.saved, strokes: window.__mlDrawnStrokes.get(i?.canvas) ?? [],
      selectedStroke: norm(ml.palette.highlight), unselectedStroke: norm(ml.palette.text), sameRoot: Boolean(i && i === ref.item && i.root === ref.root && i.target === ref.target) };
  }, subject.id);
  let bookmarkBefore = await bookmarkPaint();
  for (const saved of [!bookmarkBefore.member, bookmarkBefore.member]) {
    await change('preview-bookmark');
    const painted = await bookmarkPaint();
    ok(painted.id === subject.id && painted.member === saved && painted.saved === saved && painted.sameRoot
      && painted.strokes.includes(saved ? painted.selectedStroke : painted.unselectedStroke) && JSON.stringify(painted.strokes) !== JSON.stringify(bookmarkBefore.strokes),
      `native Preview Bookmark ${saved ? 'saves' : 'removes'} actual membership and changes CURRENT icon stroke without replacing its root: ${JSON.stringify(painted)}`);
    await retained(`Preview Bookmark ${saved ? 'save' : 'remove'} retains Settings/header`);
    bookmarkBefore = painted;
  }
  ok(liveDaily ? /^daily-\d{4}-\d{2}-\d{2}$/.test(todayId) : todayId === 'sample-morning-mix', `Home exposes the expected Daily: ${todayId}`);
  await completionScoreboard(todayId, !liveDaily);
  const header = (await part('preview-playlist-header'))?.text ?? [], desc = (await part('preview-playlist-description'))?.text ?? [];
  ok(header.includes(subject.name) && header.includes(`${subject.creator} • ${subject.length}`), `real playlist header has title/creator/duration: ${JSON.stringify(header)}`);
  const teaser = (lines, copy) => lines.length === 3 && lines[0] && lines[1].endsWith('...') && lines[2] === 'Read More'
    && copy?.startsWith(`${lines[0]} ${lines[1].slice(0, -3)}`);
  async function checkPlaylistCopy(lines, copy) {
    ok(teaser(lines, copy), `long playlist copy is exactly two lines with ellipsis and separate Read More: ${JSON.stringify(lines)}`);
    await revealPreview('preview-playlist-description'); await hoverTooltip('preview-playlist-description', 'Read More', 'preview-playlist');
    await change('preview-playlist-description'); await center('preview-description'); await retained('playlist Read More');
    ok((await part('preview-description-copy-text'))?.text.join(' ') === copy, 'native description CENTER renders the full real playlist copy');
    await change('preview-overlay-close'); await retained('playlist description Close');
    ok(!(await panel('preview-description')) && !(await panel('preview-workout'))?.hidden, 'description Close restores original Settings');
  }
  const daily = liveDaily ? await dailyResponse : null;
  if (liveDaily) ok(daily?.id === todayId && subject.description === (daily?.description?.trim() || null), 'Preview matches the public Daily and its optional copy');
  if (desc.length > 2) await checkPlaylistCopy(desc, subject.description);
  else ok(desc.join(' ') === (subject.description ?? ''), 'short or absent Daily copy is complete without a teaser');
  const issueCount = () => page.evaluate(() => window.__mlOpenedIssues.length);
  const beforeReport = await issueCount(); await change('preview-report'); await center('preview-report'); await retained('playlist Report');
  ok(await issueCount() === beforeReport, 'Report opens only local CENTER choices, not an external form before category selection');
  await change('preview-report-option-copyright');
  const playlistIssue = await page.evaluate(() => window.__mlOpenedIssues.at(-1)?.url);
  const copyright = new URL('./help/copyright/index.html', page.url());
  copyright.searchParams.set('playlistSource', 'aerobeat'); copyright.searchParams.set('playlistId', subject.id);
  const keys = liveDaily ? (daily?.songs ?? []).filter(s => s.provider && s.mapId)
    .map(s => `${s.provider}:${s.provider === 'beatsaver' ? s.mapId.toLowerCase() : s.mapId}`) : subject.songs.map(s => s.id);
  for (const key of keys) copyright.searchParams.append('songKey', key);
  ok(keys.length === subject.songs.length && await issueCount() === beforeReport + 1 && playlistIssue === copyright.href,
    `native playlist category forwards exact playlist/all song IDs to real host issue boundary: ${playlistIssue}`);
  await change('preview-overlay-close'); await retained('playlist Report Close');
  // Reject at the browser boundary: inspect real host intent, never fabricate successful native sharing/copying.
  await page.evaluate(() => {
    const share = Object.getOwnPropertyDescriptor(navigator, 'share'), clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    window.__mlPreview35Boundary = { share, clipboard, requests: [] };
    Object.defineProperty(navigator, 'share', { configurable: true, value: data => { window.__mlPreview35Boundary.requests.push({ kind: 'share', ...data, outcome: 'rejected:AbortError' });
      return Promise.reject(new DOMException('Diagnostic user cancellation', 'AbortError')); } });
  });
  function previewBrand(id) {
    return page.evaluate(id => {
      const ml = window.__ml, song = ml.previewV2Model().playlist.songs.find(s => s.id === id);
      const header = [...ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === 'preview-song-editor-header');
      const image = song.source.logo, profile = ml.kit.metrics.id;
      // Both mobile layouts can be 150 high. Only the compact title starts at the canvas origin, beside a separate cover.
      const titleX = window.__mlDrawnInk.get(header?.canvas)?.[0]?.x;
      const size = profile === 'mobile' && titleX === 0 ? 30 : { desktop: 18, mobile: 22, vr: 38 }[profile];
      const calls = window.__mlDrawnImages.get(header?.canvas) ?? [];
      const drawnSizes = calls.filter(r => r.image === image).map(r => r.args.slice(2));
      return { id, profile, titleX, size, drawnSizes, kind: song.source.kind, mapper: song.source.mapper, text: window.__mlDrawnText.get(header?.canvas) ?? [],
        decoded: Boolean(image?.complete && image.naturalWidth && image.naturalHeight),
        logo: Boolean(header?.root.enabled && calls.some(({ image: drawn, args: [x, y, w, h] }) => drawn === image &&
          Math.abs(Math.min(w, h) - size) < .01 && x >= -.01 && y >= -.01 && x + w <= header.w + .01 && y + h <= header.h + .01)) };
    }, id);
  }
  try {
    await change('preview-share');
    await change(songKey); await center('preview-song-editor'); await retained('native song opens CENTER without recreating wide sides');
    const details = (await part('preview-song-editor-header'))?.text ?? [];
    ok([first.title, `${first.artist} • ${first.length} min`, 'AeroBeat'].every(t => details.includes(t)), `song metadata is real title/artist/source/duration: ${JSON.stringify(details)}`);
    const aero = await previewBrand(first.id);
    ok(aero.kind === 'aerobeat' && aero.decoded && aero.logo && aero.text.includes('AeroBeat'),
      `AeroBeat label and decoded profile-sized logo are visible in Preview: ${JSON.stringify(aero)}`);
    const painted = await page.evaluate(id => { const v = window.__ml.previewV2Model(), s = v.playlist.songs.find(s => s.id === id), live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing);
      const seen = (key, image) => live.filter(i => i.key === key).some(i => (window.__mlDrawnImages.get(i.canvas) ?? []).some(r => r.image === image));
      return { rowArt: seen(`preview-song-${id}`, s.artwork) || seen(`preview-song-${id}-copy`, s.artwork), cover: seen('preview-song-cover', s.artwork),
        logo: seen('preview-song-editor-header', s.source.logo), decoded: Boolean(s.source.logo && s.source.logo.width > 0) };
    }, first.id);
    ok(painted.rowArt && painted.cover && painted.logo && painted.decoded, `native row/cover artwork and decoded AeroBeat logo really reach drawImage: ${JSON.stringify(painted)}`);
    await revealPreview('preview-song-preview');
    const audioFacts = () => page.evaluate(id => {
      const ml=window.__ml,i=[...ml.kit.items].find(i=>i.alive&&!i.removing&&i.key==='preview-song-preview');
      const physical=i&&ml.menu.hands.targets.find(t=>t.name===i.id);
      return {audio:ml.previewV2Model()?.playlist?.songs?.find(s=>s.id===id)?.audioPreview,
        model:ml.previewV2Model(),part:i&&{id:i.id,hidden:i.hidden,want:i.want,show:i.show,enabled:i.root.enabled,
          disabled:i.disabled,selectionDisabled:i.selectionDisabled,flash:i.flash,hover:i.target?.hover,
          logicalDisabled:i.target?.disabled,live:i.target?.live,blocked:i.target?.blocked,
          physicalPresent:Boolean(physical),physicalDisabled:physical?.disabled,physicalHover:physical?.hovered},
        ink:[...ml.kit.items].filter(i=>i.alive&&!i.removing&&!i.hidden&&i.root.enabled&&i.key==='v2-tooltip'
          &&i.mats.length&&i.mats.every(m=>(m.getParameter('uAlpha')?.data??0)>.9))
          .flatMap(i=>window.__mlDrawnText.get(i.canvas)??[])};
    },first.id);
    const audioBefore = await audioFacts();
    // The reason is optional in the published contract. Its absence must not be
    // turned into a capability or a new host requirement by this regression check.
    const expectedAudioHover = typeof audioBefore.audio?.reason === 'string' && audioBefore.audio.reason.trim()
      ? audioBefore.audio.reason : audioBefore.audio?.playing === true ? 'Stop Preview' : 'Preview';
    const previewPoint = await page.evaluate(() => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-song-preview');
      if (!i) return null; const p = window.__ml.menu.context.camera.camera.worldToScreen(i.root.getPosition()), c = window.__ml.menu.app.graphicsDevice.canvas, r = c.getBoundingClientRect();
      return { x: r.left + p.x * r.width / c.width, y: r.top + p.y * r.height / c.height }; });
    if(previewPoint) await page.mouse.move(previewPoint.x,previewPoint.y);
    await page.waitForTimeout(700);const audioHover=await audioFacts();
    await page.evaluate(()=>{
      const ml=window.__ml,p={frames:0,maxFlash:0,trustedClicks:0};
      p.sample=()=>{const i=[...ml.kit.items].find(i=>i.alive&&!i.removing&&i.key==='preview-song-preview');p.frames++;p.maxFlash=Math.max(p.maxFlash,i?.flash??0);};
      p.click=e=>{if(e.isTrusted)p.trustedClicks++;};
      window.__mlAudioInertProbe=p;ml.menu.app.on('update',p.sample);window.addEventListener('click',p.click,true);
    });
    if(previewPoint) await page.mouse.click(previewPoint.x,previewPoint.y);
    const audioImmediate=await audioFacts();await page.mouse.move(-10,-10);await settle();
    const audioAfter=await audioFacts(),audioFeedback=await page.evaluate(()=>{
      const p=window.__mlAudioInertProbe;window.__ml.menu.app.off('update',p.sample);window.removeEventListener('click',p.click,true);
      return {frames:p.frames,maxFlash:p.maxFlash,trustedClicks:p.trustedClicks};
    });
    const audioClauses={point:Boolean(previewPoint),disabled:audioBefore.audio?.enabled===false,
      noPlayback:[audioBefore,audioHover,audioImmediate,audioAfter].every(f=>f.audio?.playing===false),
      selectionBlocked:audioHover.part?.selectionDisabled===true,
      modelUnchanged:JSON.stringify(audioBefore.model)===JSON.stringify(audioAfter.model),
      audioUnchanged:JSON.stringify(audioBefore.audio)===JSON.stringify(audioAfter.audio),
      noFlash:audioFeedback.frames>0&&audioFeedback.maxFlash===0&&audioImmediate.part?.flash===0,
      trustedClick:audioFeedback.trustedClicks===1,
      paintedHover:audioHover.part?.hover===true&&audioHover.ink.join(' ').replace(/\s+/g,' ').includes(expectedAudioHover.replace(/\s+/g,' '))};
    const audioEvidence={before:audioBefore,hover:audioHover,immediate:audioImmediate,after:audioAfter,feedback:audioFeedback,expectedHover:expectedAudioHover,clauses:audioClauses};
    mkdirSync(shotsOut,{recursive:true});writeFileSync(join(shotsOut,'preview-audio-inert.json'),JSON.stringify(audioEvidence,null,2));
    console.log('PREVIEW_AUDIO_INERT',JSON.stringify(audioEvidence));
    for(const [clause,passed] of Object.entries(audioClauses))ok(passed,`no audio assets: ${clause}: ${JSON.stringify({before:audioBefore.audio,after:audioAfter.audio,part:audioHover.part,feedback:audioFeedback})}`);
    if(!audioHover.part?.physicalPresent||typeof audioHover.part?.physicalDisabled!=='boolean'||typeof audioHover.part?.logicalDisabled!=='boolean')
      console.log('GAP: complete logical/physical eligibility readback unavailable; missing flags are not evidence of enabled or disabled selection.');
    console.log('GAP: audio action invocation has no published counter; unchanged actual model and sampled selection flash are observed, not proof of an unexposed callback count. Hover reason is not audio playback capability.');
    if (liveDaily) ok(first.description === null && !(await part('preview-song-description')) && !(await panel('preview-description'))
      && !(await part('preview-overlay-close')), 'public Daily song without copy exposes neither Read More nor a phantom overlay/Close');
    else await checkSongCopy(first);
    await change('preview-song-share');
    const beforeSongReport = await issueCount(); await change('preview-song-report'); await center('preview-report');
    ok(await issueCount() === beforeSongReport, 'song Report also stays local until a category is selected');
    await change('preview-report-option-broken map/song');
    const songIssue = await page.evaluate(() => window.__mlOpenedIssues.at(-1)?.url), u = songIssue ? new URL(songIssue) : null;
    ok(await issueCount() === beforeSongReport + 1 && u?.pathname.endsWith('/report.html') && u.searchParams.get('category') === 'broken map/song'
      && u.searchParams.get('playlist') === subject.id && JSON.stringify(u.searchParams.getAll('song')) === JSON.stringify([first.id]),
      `native song category forwards only selected song to the real host boundary: ${songIssue}`);
    await change('preview-overlay-close'); await change('preview-song-close'); await retained('song Close returns Settings');
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: text => { window.__mlPreview35Boundary.requests.push({ kind: 'clipboard', text, outcome: 'rejected:NotAllowedError' });
        return Promise.reject(new DOMException('Diagnostic clipboard denial', 'NotAllowedError')); } } });
    });
    await change('preview-share');
    const requests = await page.evaluate(() => window.__mlPreview35Boundary.requests);
    const previewUrl = songId => {
      const url = new URL(page.url()); url.hash = ''; url.search = '?review=home-v2&screen=home-v2-preview';
      url.searchParams.set('params', JSON.stringify({ id: subject.id, songId, from: 'home-v2', fromParams: { panel: 'home' } }));
      return url.href;
    };
    ok(requests.length === 3 && requests[0].kind === 'share' && requests[0].title === subject.name && requests[0].text === subject.name
      && requests[0].url === previewUrl() && requests[1].kind === 'share' && requests[1].title === first.title
      && requests[1].text === `${first.title} — ${first.artist}` && requests[1].url === previewUrl(first.id)
      && requests[2].kind === 'clipboard' && requests[2].text === requests[0].url
      && requests.every(r => r.outcome.startsWith('rejected:')), `real host share and clipboard fallback INTENTS observed (both rejected, no successful share/copy claimed): ${JSON.stringify(requests)}`);
  } finally {
    await page.evaluate(() => { const b = window.__mlPreview35Boundary; for (const key of ['share', 'clipboard']) {
      if (b[key]) Object.defineProperty(navigator, key, b[key]); else delete navigator[key]; } delete window.__mlPreview35Boundary; });
  }
  async function checkSongCopy(song) {
    const lines = (await part('preview-song-description'))?.text ?? [];
    ok(teaser(lines, song.description), `real song description has two-line summary and Read More: ${JSON.stringify(lines)}`);
    await change('preview-song-description'); await center('preview-description'); await retained('song Read More');
    ok((await part('preview-description-copy-text'))?.text.join(' ') === song.description, 'song description full copy is the selected real song');
    await change('preview-overlay-close'); await center('preview-song-editor');
  }
  // The rotating Daily cannot guarantee scores, long descriptions or a provider chart.
  await backToHome(); await demoAction('preview-progress-played'); await checkpoint(); await save();
  await checkHistoryProgress('played'); await completionScoreboard('sample-morning-mix', true);
  const played = await model(), sample = played.songs[0], sampleKey = `preview-song-${sample.id}`;
  await checkPlaylistCopy((await part('preview-playlist-description'))?.text ?? [], played.description);
  await change(sampleKey); await center('preview-song-editor'); await checkSongCopy(sample);
  await page.screenshot({ path: join(shotsOut, 'preview35-desktop-song-editor.png') });
  await pickDifficulty('aerobeat', 3, true, 'preview35-desktop-song-picker');
  ok(!await part('preview-song-reset') && !(await liveText()).includes('Reset to playlist settings'), 'song editor has no retired Reset action');
  await change('preview-song-close'); await retained('completed sample Close returns Settings');
  await pickDifficulty('aerobeat', 2, false, 'preview35-desktop-settings-picker');
  const selection = await page.evaluate(() => { const v = window.__ml.previewV2Model();
    return { settings: { ...v.settings }, songs: v.playlist.songs }; });
  ok(selection.settings.difficulty === 2 && selection.settings.charts === 'aerobeat' && selection.settings.beatsaverAvailable === false
    && selection.songs.every(s => s.settings.beatsaverAvailable === false) && selection.songs.filter(s => s.playEnabled).every(s => s.source.kind === 'aerobeat'),
    'native combined picker publishes AeroBeat Medium with BeatSaver unavailable on playlist and songs');
  const viewport = page.viewportSize();
  try {
    await page.setViewportSize({ width: 390, height: 844 }); await rebaseSharedBars(); await checkpoint(); await save();
    console.log('PREVIEW35_PHONE_CAPTURE_CONTEXT', JSON.stringify(await page.evaluate(() => ({
      url: location.href, viewport: [innerWidth, innerHeight], dpr: devicePixelRatio, metrics: window.__ml.kit.metrics }))));
    await page.screenshot({ path: join(shotsOut, 'preview35-phone-settings.png') });
    console.log('PREVIEW35_PHONE_SETTINGS_CAPTURE', JSON.stringify(await part('preview-difficulty')));
    await captureModifiersEnd('phone');
    await change('preview-tab-playlist'); await retained('mobile local Playlist tab', false);
    await change(sampleKey); await center('preview-song-editor'); await retained('mobile song editor', false);
    const mobile = await previewBrand(sample.id);
    ok(mobile.profile === 'mobile' && mobile.decoded && mobile.logo && mobile.text.join(' ').includes(mobile.kind === 'provider' ? 'BeatSaver' : 'AeroBeat'),
      `mobile Preview shows the selected provider label and decoded profile-sized logo: ${JSON.stringify(mobile)}`);
    const tab = await part('preview-tab-workout'), body = await part(sampleKey), difficulty = await part('preview-difficulty');
    ok(tab?.interactive && !tab.hidden && body?.hidden && !body.interactive && difficulty?.hidden && !difficulty.interactive,
      'mobile switcher stays live while Settings and Playlist controls are hidden and disabled behind the editor');
    await change('preview-tab-workout'); await retained('mobile Settings tab dismisses the editor', false);
    const workout = await panel('preview-workout'), editor = await panel('preview-song-editor');
    ok(workout?.enabled && !workout.hidden && !editor,
      `mobile switcher restores Settings from the editor: ${JSON.stringify({ workout, editor })}`);
    await change('preview-tab-playlist'); await change(sampleKey); await center('preview-song-editor');
    await change('preview-song-close'); await retained('mobile Close restores SAME Settings', false);
    ok((await part('preview-tab-workout'))?.interactive && !(await panel('preview-workout'))?.hidden && !(await panel('preview-song-editor')), 'mobile Close returns Settings, not a discarded Playlist editor');
    await change('preview-tab-results'); await change('preview-results-personal'); await retained('mobile Scoreboard tab', false);
    ok(!(await panel('preview-results'))?.hidden && (await panel('preview-workout'))?.hidden,
      'mobile Scoreboard is the current panel while retained Settings is hidden');
    await page.screenshot({ path: join(shotsOut, 'preview35-phone-scoreboard.png') });
    console.log('PREVIEW35_PHONE_SCOREBOARD_CAPTURE', JSON.stringify(await part('preview-results-board')));
    await change('preview-tab-workout'); await retained('mobile Settings tab', false);
    await pickDifficulty('aerobeat', 1, false, 'preview35-phone-settings-picker');
    await change('preview-tab-playlist'); await change(sampleKey);
    await page.screenshot({ path: join(shotsOut, 'preview35-phone-song-editor.png') });
    await pickDifficulty('aerobeat', 3, true, 'preview35-phone-song-picker');
    ok(await page.evaluate(() => window.__ml.previewV2Model().settings.difficulty === 1), 'phone song choice preserves playlist Easy');
    await page.screenshot({ path: join(shotsOut, 'preview35-phone-song-override.png') });
    console.log('PREVIEW35_PHONE_OVERRIDE_CAPTURE', JSON.stringify(await part('preview-song-difficulty')));
    ok(!await part('preview-song-reset') && !(await liveText()).includes('Reset to playlist settings'), 'phone song editor has no retired Reset action');
    await change('preview-song-close');
    await backToHome(); await demoAction('preview-progress-unplayed'); await checkpoint();
    await change('preview-tab-playlist');
    await completionScoreboard('recommended', false, 'phone-empty-personal');
  } finally { await page.setViewportSize(viewport); await rebaseSharedBars(); await checkpoint(); }
  await backToHome();
  await demoAction('preview-progress-unplayed'); await checkpoint();
  await completionScoreboard('recommended', false);
  await backToHome();
  await change('v2-nav-search'); // Existing native Search footer/body, no model or route seam.
  const searchBrandRows = () => page.evaluate(() => {
    const ml = window.__ml, results = ml.searchV2Results();
    return [...ml.kit.items].filter(i => i.alive && !i.removing && /^search-result-\d+$/.test(i.key ?? '')).map(i => {
      const p = results[Number(i.key.replace('search-result-', ''))];
      // Dec 15 square tiles carry the playlist caption and completion ring. Source branding lives in Preview.
      const ink = window.__mlDrawnInk.get(i.canvas) ?? [], arcs = window.__mlDrawnArcs.get(i.canvas) ?? [];
      const caption = ink.filter(t => t.y > i.h / 2 && t.y <= i.h).map(t => t.text).join(' ');
      return { provider: p?.source, id: p?.id, name: p?.name, total: p?.total, key: i.key, caption,
        visible: !i.hidden && i.root.enabled && i.show >= .99 && Boolean(i.scrollViewports?.some(v => i.x - i.w / 2 >= v.x - .01 && i.x + i.w / 2 <= v.x + v.w + .01
          && i.y - i.h / 2 >= v.y - .01 && i.y + i.h / 2 <= v.y + v.h + .01)),
        square: i.w === i.h, ring: arcs.some(([x, y, radius]) => x === i.w - 20 && y === 20 && radius === 11) };
    }).filter(r => r.visible);
  });
  let searchBrands = await searchBrandRows();
  for (let n = 0; n < 14 && !['aerobeat', 'beatsaver'].every(provider => searchBrands.some(r => r.provider === provider)); n++) {
    if (!(await part('search-results-down'))?.interactive) break;
    await change('search-results-down');
    const idle = await page.waitForFunction(() => !window.__ml.scrollBusy?.() && [...window.__ml.kit.items].some(i => i.alive && !i.removing && !i.hidden && i.root.enabled
      && /^search-results-(up|down)$/.test(i.key ?? '') && !i.disabled && window.__ml.menu.hands.targets.some(t => t.name === i.id && !t.disabled)), null, { timeout: 10000 }).then(() => true).catch(() => false);
    ok(idle, 'native Search brand-row reveal finishes actual result-arrow motion before reading current canvases');
    searchBrands = await searchBrandRows();
  }
  for (const provider of ['aerobeat', 'beatsaver']) {
    const row = searchBrands.find(r => r.provider === provider);
    ok(Boolean(row?.square && row.ring && row.name && row.total && row.caption === `${row.name} • ${row.total}`),
      `native Search ${provider} visible square tile shows bottom name and duration with top-right completion ring: ${JSON.stringify(row ?? { missing: true, visible: searchBrands })}`);
  }
  mkdirSync(shotsOut, { recursive: true });
  await page.screenshot({ path: join(shotsOut, 'preview35-search-provider-logos.png') });
  await backToHome();
}
// Observe a genuine non-daily Share intent, then navigate its UNMODIFIED URL on a fresh page through real startup.
async function checkPreviewShareStartup35() {
  await setupV2({}, 'guest'); await demoAction('preview-progress-unplayed'); await checkpoint();
  const expected = await page.evaluate(() => { const p = window.__ml.previewV2Model().playlist; return { id: p.id, name: p.name }; });
  ok(expected.id !== 'daily', `share startup fixture is actually non-daily: ${JSON.stringify(expected)}`);
  const originalUrl = page.url(); let linked = null;
  await page.evaluate(() => {
    const polluted = new URL(location.href); polluted.searchParams.set('account', 'qa-private-account'); polluted.searchParams.set('qa-private-query', 'must-not-share');
    history.replaceState(history.state, '', polluted.href);
    window.__mlShareStartup35 = { descriptor: Object.getOwnPropertyDescriptor(navigator, 'share'), calls: [] };
    Object.defineProperty(navigator, 'share', { configurable: true, value: payload => {
      window.__mlShareStartup35.calls.push({ ...payload }); return Promise.reject(new DOMException('Observed share cancelled', 'AbortError')); } });
  });
  try {
    await change('preview-share');
    const calls = await page.evaluate(() => window.__mlShareStartup35.calls), payload = calls[0];
    const shared = payload?.url ? new URL(payload.url) : null, params = JSON.parse(shared?.searchParams.get('params') ?? 'null'), original = new URL(originalUrl);
    ok(calls.length === 1 && payload.title === expected.name && payload.text === expected.name
      && shared?.origin === original.origin && shared.pathname === original.pathname && shared.hash === ''
      && [...shared.searchParams.keys()].sort().join(',') === 'params,review,screen'
      && shared.searchParams.get('review') === 'home-v2' && shared.searchParams.get('screen') === 'home-v2-preview'
      && params?.id === expected.id && params.from === 'home-v2' && params.fromParams?.panel === 'home'
      && Object.keys(params).sort().join(',') === 'from,fromParams,id' && Object.keys(params.fromParams).join(',') === 'panel',
      `non-daily native Share emits exact JSON route params and fresh origin/path; private account/custom query excluded (API rejected): ${JSON.stringify({ expected, keys: shared && [...shared.searchParams.keys()], params })}`);
    if (!shared) return; // the failed assertion above remains raw; never construct a replacement/synthetic deep link
    linked = await context.newPage(); linked.on('pageerror', e => errors.push(`share-startup: ${e.message}`));
    // No showFixture, nav.go, e2e query, query rewriting, mock startup or API success on this page.
    await linked.goto(payload.url, { waitUntil: 'load' }); await linked.bringToFront();
    await linked.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
    await linked.waitForFunction(() => window.__ml.settled() && !window.__ml.scrollBusy?.(), null, { timeout: 20000 });
    const actual = await linked.evaluate(() => {
      const ml = window.__ml, p = ml.previewV2Model()?.playlist, header = [...ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === 'preview-playlist-header');
      return { screen: window.__screen, params: ml.nav.params, id: p?.id, name: p?.name, header: Boolean(header?.root.enabled && header.canvas) };
    });
    ok(actual.screen === 'home-v2-preview' && actual.id === expected.id && actual.name === expected.name && actual.header
      && actual.params.id === expected.id && actual.params.from === 'home-v2' && actual.params.fromParams?.panel === 'home'
      && Object.keys(actual.params).sort().join(',') === 'from,fromParams,id' && Object.keys(actual.params.fromParams).join(',') === 'panel',
      `actual unmodified shared URL + real fresh-page startup opens non-daily playlist, not daily fallback: ${JSON.stringify(actual)}`);
  } finally {
    if (linked) await linked.close(); await page.bringToFront();
    await page.evaluate(originalUrl => { const b = window.__mlShareStartup35;
      if (b.descriptor) Object.defineProperty(navigator, 'share', b.descriptor); else delete navigator.share;
      delete window.__mlShareStartup35; history.replaceState(history.state, '', originalUrl);
    }, originalUrl);
    await backToHome();
  }
}
// Global Demo history entries use the existing playlist fixtures, selected through real native input.
async function checkPreviewHistoryDemo() {
  await setupV2({}, 'guest');
  // Exercise the returning-player guard without navigating through first-run setup.
  await page.evaluate(() => { window.__ml.state.input = null; window.__ml.state.calibrated = false; });
  const prefsBefore = await page.evaluate(() => JSON.stringify(window.__ml.state.prefs));
  for (const [entry, id] of [['played', 'sample-morning-mix'], ['unplayed', 'recommended']]) {
    const returningBefore = await page.evaluate(() => ({ input: window.__ml.state.input, calibrated: window.__ml.state.calibrated }));
    await demoAction(`preview-progress-${entry}`); await checkpoint();
    const route = await page.evaluate(() => ({ screen: window.__screen, params: window.__ml.nav.params, panel: window.__ml.homeV2State.panel,
      account: window.__ml.state.account, input: window.__ml.state.input, calibrated: window.__ml.state.calibrated, prefs: JSON.stringify(window.__ml.state.prefs) }));
    ok(route.screen === 'home-v2-preview' && route.params.id === id && route.params.from === 'home-v2'
      && route.params.fromParams?.panel === 'home' && route.panel === 'home' && route.account === 'free'
      && route.input === (entry === 'played' ? 'webcam' : returningBefore.input) && route.calibrated === true
      && route.prefs === prefsBefore,
      `native Demo Workout history ${entry} opens ${id}, preserves prefs/Home return route and handles guest/returning player: ${JSON.stringify(route)}`);
    await checkHistoryProgress(entry);
    mkdirSync(shotsOut, { recursive: true });
    await page.screenshot({ path: join(shotsOut, `preview35-history-${entry}.png`) });
    await backToHome();
    ok(await page.evaluate(() => JSON.stringify(window.__ml.state.prefs)) === prefsBefore, `${entry} history returns through native Home without changing preferences`);
  }
}
async function checkHistoryProgress(entry) {
    // Preview opens on song one. Workout history belongs to the preceding Playlist board.
    if (await part('preview-tab-results')) await change('preview-tab-results');
    await change('preview-results-personal');
    await change('preview-results-left');
    ok(await page.evaluate(() => window.__ml.previewV2Model()?.progress.boardTitle === 'Playlist'), 'History selects the Playlist board');
    const visible = await page.evaluate(() => {
      const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-results-board');
      return Boolean(i && !i.hidden && i.root.enabled && i.show >= .99);
    });
    const progress = await page.evaluate(() => window.__ml.previewV2Model()?.progress), ink = (await part('preview-results-board'))?.text ?? [];
    if (entry === 'played') {
      ok(visible && progress?.kind === 'scores' && progress.last?.label === 'LAST' && progress.last.value === '46,800'
        && progress.last.detail === 'Dec 18, 2026' && progress.best?.label === 'BEST' && progress.best.value === '48,900'
        && progress.best.detail === 'Dec 15, 2026'
        && ink.some(t => t.includes('Personal Best')) && ink.includes('48,900') && ink.includes('Latest') && ink.includes('46,800')
        && !ink.join(' ').includes('Dec ') && !ink.includes('Not played yet'),
        `Demo Played previously retains actual LAST/BEST history and displays Personal Best in Scoreboard: ${JSON.stringify({ visible, progress, ink })}`);
    } else {
      ok(visible && progress?.kind === 'scores' && progress.last === null && progress.best === null
        && ink.join(' ').includes('No results yet')
        && !ink.some(t => ['LAST', 'BEST', '46,800', '48,900'].includes(t)),
        `Demo Not played yet displays shared empty Scoreboard, not stale scores: ${JSON.stringify({ visible, progress, ink })}`);
    }
}
// Settings > Theme (Derrick 16:07, 0.1.4 mockup): list of themes, preview + Switch theme,
// switching only through the theme seam (window.__ml.applyTheme / state.theme).
const kitLabel = id => page.evaluate(id => window.__ml.themeRows().find(r => r.id === id)?.label, id);
// The preview title is fitted to its panel: accept the full kit label or its ellipsised start.
const previewShows = async label => ((await part('theme-preview'))?.text ?? []).some(t => t === label || (t.endsWith('…') && label.startsWith(t.slice(0, -1))));
const themeRows = () => page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && i.key?.startsWith('theme-row-'))
  .map(i => ({ key: i.key, shown: !i.hidden && i.root.enabled, interactive: Boolean(i.target && !i.target.disabled && !i.disabled), strokes: window.__mlDrawnStrokes.get(i.canvas) || [] })));
// The list offset and mobile tab are the shared Theme presenter's presentation state: read them from the live parts.
const themeOffset = () => page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && i.key?.startsWith('theme-row-'))
  .findIndex(i => !i.hidden && !i.disabled && i.target && !i.target.disabled));
const themeTab = () => page.evaluate(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && !i.hidden && i.key === 'theme-preview')
  && ![...window.__ml.kit.items].some(i => i.alive && !i.removing && !i.hidden && i.key === 'theme-list') ? 'preview' : 'list');
async function themeSetup() {
  await setupV2({}, 'premium');
  await page.evaluate(() => { const ml = window.__ml; ml.state.admin = false; if (ml.palette.name !== 'dark') ml.applyPalette('dark'); ml.state.theme = 'frutiger-aqua'; Object.assign(ml.themeV2State, { selected: 'frutiger-aqua' }); });
  await navSettings();
  ok(!!await part('v2-settings-theme') && (await part('v2-settings-theme'))?.text.includes('Theme'), 'Settings grid has a native Theme entry');
  await step('v2-settings-theme', 'home-v2-theme'); await checkpoint();
}
async function checkThemeFree() {
  // Derrick 08:46: guests/free view and preview ALL themes; only Switch theme is Premium (crown + Premium toast).
  for (const account of ['guest', 'free']) {
    await setupV2({}, account);
    await page.evaluate(() => { const ml = window.__ml; ml.state.admin = false; ml.state.theme = 'frutiger-aqua'; Object.assign(ml.themeV2State, { selected: 'frutiger-aqua' }); });
    await navSettings(); await step('v2-settings-theme', 'home-v2-theme'); await checkpoint();
    const locked = () => page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.locked).map(i => i.key));
    ok((await themeRows()).every(r => r.interactive || !r.shown) && !(await locked()).length, `${account} Theme: every row is viewable with no lock while the current theme is selected`);
    await change('theme-row-winter-holidays');
    ok(await previewShows(await kitLabel('winter-holidays')) && JSON.stringify(await locked()) === JSON.stringify(['theme-switch']), `${account} previews Winter; only Switch theme is locked: ${JSON.stringify(await locked())}`);
    await click('theme-switch'); await settle();
    ok(await hasToast() && await page.evaluate(() => window.__ml.state.theme) === 'frutiger-aqua', `${account} Switch theme shows the Premium toast and keeps the current theme`);
    await waitForHeader();
  }
}
// Derrick Dec 9 14:21/14:28: Settings > Camera Menu Controls (kit createCameraMenuControlsScreen). The host default is
// Two-Hand Hold; a choice is stored in state.prefs.cameraControls first and then drawn selected; it survives reopening.
async function openCameraMenuControls() {
  await navSettings();
  for (let n = 0; n < 8; n++) {
    const p = await part('v2-settings-camera-menu-controls');
    if (p && !p.hidden && p.interactive) break;
    const down = await part('v2-settings-down');
    if (!down || down.hidden || down.disabled) break;
    await page.evaluate(() => window.__ml.select('v2-settings-down')); await page.waitForTimeout(350); await settle();
  }
  await step('v2-settings-camera-menu-controls', 'home-v2-camera-controls'); await checkpoint();
}
async function checkCameraMenuControls() {
  await setupV2();
  await page.evaluate(() => { delete window.__ml.state.prefs.cameraControls; });
  await navSettings();
  const entry = await part('v2-settings-camera-menu-controls');
  ok(Boolean(entry) && entry.text.includes('Camera Menu Controls') && !entry.locked, `Settings lists a native Camera Menu Controls entry: ${JSON.stringify(entry && { text: entry.text, locked: entry.locked })}`);
  await openCameraMenuControls();
  await checkSettingsUtility('home-v2-camera-controls', 'Camera Menu Controls');
  ok(!!await part('v2-header-bg') && !!await part('v2-nav-bg'), 'Camera Menu Controls keeps the shared top and bottom bars');
  const rowIds = ['two-hand-hold', 'point-swipe', 'one-hand-hold'];
  // Selected = the row's latest draw ends with the highlight-coloured radio dot (fill records accumulate per canvas,
  // so only the last fill of the most recent draw counts; an unselected row's last fill is its row background).
  const drawn = () => page.evaluate(ids => ids.map(id => {
    const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === `camera-menu-controls-${id}`);
    const fills = it ? window.__mlDrawnFills.get(it.canvas) ?? [] : [], norm = c => String(c).replace(/\s/g, '').toLowerCase();
    return { id, live: Boolean(it && !it.hidden && it.target && !it.disabled), selected: fills.at(-1) === norm(window.__ml.palette.highlight),
      text: it ? window.__mlDrawnText.get(it.canvas) ?? [] : [] };
  }), rowIds);
  let rows = await drawn();
  ok(rows.every(r => r.live) && JSON.stringify(rows.map(r => r.text.join(' '))).includes('Point & Swipe'), `Camera Menu Controls draws three live choices: ${JSON.stringify(rows.map(r => [r.id, r.live, r.text]))}`);
  ok(rows.map(r => r.selected).join() === 'true,false,false' && await page.evaluate(() => window.__ml.state.prefs.cameraControls === undefined),
    `default Two-Hand Hold is drawn selected with nothing stored: ${JSON.stringify(rows.map(r => [r.id, r.selected]))}`);
  await change('camera-menu-controls-point-swipe');
  rows = await drawn();
  ok(await page.evaluate(() => window.__ml.state.prefs.cameraControls) === 'point-swipe' && rows.map(r => r.selected).join() === 'false,true,false'
    && await screen() === 'home-v2-camera-controls', `choosing Point & Swipe stores it and draws it selected on the same screen: ${JSON.stringify(rows.map(r => [r.id, r.selected]))}`);
  await stepSettings('home-v2');
  ok((await v2()).panel === 'settings', 'shared Settings returns from Camera Menu Controls to Settings');
  await openCameraMenuControls();
  rows = await drawn();
  ok(rows.map(r => r.selected).join() === 'false,true,false', `Point & Swipe persists after reopening: ${JSON.stringify(rows.map(r => [r.id, r.selected]))}`);
  await page.evaluate(() => { delete window.__ml.state.prefs.cameraControls; });
}
async function checkThemeSelector() {
  await themeSetup();
  await checkSettingsUtility('home-v2-theme', 'Theme');
  ok(!!await part('v2-header-bg') && !!await part('v2-nav-bg'), 'Theme keeps the shared top and bottom bars');
  const rows = await themeRows();
  ok(JSON.stringify(rows.map(r => r.key)) === JSON.stringify(['theme-row-frutiger-aqua', 'theme-row-winter-holidays', 'theme-row-new-years', 'theme-row-frutiger-aero']), `non-admin Theme lists exactly the four public themes in canonical-id order: ${JSON.stringify(rows.map(r => r.key))}`);
  // As many whole rows as fit above the centred chevron pair beneath the list (Derrick Dec 8 10:53); the rest scroll.
  const themeShown = rows.filter(r => r.shown && r.interactive).length;
  ok(themeShown >= 2 && themeShown < 4 && rows.slice(0, themeShown).every(r => r.shown && r.interactive), `${themeShown} theme rows are fully visible and selectable above the chevrons; the rest scroll`);
  const highlight = await page.evaluate(() => String(window.__ml.palette.highlight).replace(/\s/g, '').toLowerCase());
  ok(rows.find(r => r.key === 'theme-row-frutiger-aqua')?.strokes.includes(highlight) && rows.filter(r => r.key !== 'theme-row-frutiger-aqua').every(r => !r.strokes.includes(highlight)), 'current theme row opens selected with the highlighted stroke');
  ok((await part('theme-row-frutiger-aqua'))?.text.includes('Frutiger Aqua') && (await part('theme-row-frutiger-aqua'))?.text.includes('Current theme'), 'Frutiger Aqua row is labelled as the current theme');
  ok((await part('theme-preview'))?.text.includes('Frutiger Aqua') && (await part('theme-switch'))?.text.includes('Current theme') && !(await part('theme-switch'))?.interactive,
    'preview shows Frutiger Aqua with an inactive Current theme CTA');
  const groups = await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.root.enabled);
    return [['theme-list', live.filter(i => /^theme-(row-|up$|down$)/.test(i.key)).map(i => i.key)], ['theme-preview', ['theme-switch']]];
  });
  for (const [panel, content] of groups) await checkInnerPadding(panel, content);
  ok((await liveText()).match(/\b(?:border|bevel|aurora|droplets)\b/i) === null, 'non-admin Theme shows no border picker or admin variants');
  // Reactive theme (kit 8da439f7): a host preference, default ON, stored in state.prefs.reactiveTheme. The native
  // toggle publishes only the stored value (no optimistic flip) and the choice persists across leaving the page.
  {
    // The kit switch strokes a palette.mutedText track outline only when OFF (kit.js toggle); ON draws none. Stroke
    // logs accumulate per canvas, so read only the strokes of the latest redraw (after the label text was drawn last).
    const reactive = () => page.evaluate(() => {
      const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === 'theme-reactive');
      const muted = String(window.__ml.palette.mutedText).replace(/\s/g, '').toLowerCase();
      const strokes = window.__mlDrawnStrokes.get(i?.canvas) || [], text = window.__mlDrawnText.get(i?.canvas) || [];
      // Each redraw strokes: OFF → [muted outline, knob ink]; ON → [knob ink]. Inspect the final two strokes only.
      const last = strokes.slice(-2);
      return { pref: window.__ml.state.prefs.reactiveTheme, shown: Boolean(i), live: Boolean(i?.target && !i.disabled), text,
        offOutline: last.length === 2 && last[0] === muted };
    });
    const drawnOn = r => r.shown && !r.offOutline;
    const r0 = await reactive();
    ok(r0.shown && r0.live && r0.text.includes('Reactive theme') && r0.pref === true && drawnOn(r0), `Reactive theme toggle shows and defaults ON (stored and drawn): ${JSON.stringify({ ...r0, on: drawnOn(r0) })}`);
    await change('theme-reactive');
    const r1 = await reactive();
    ok(r1.pref === false && !drawnOn(r1) && await screen() === 'home-v2-theme', `native Reactive theme toggle turns it OFF (stored false, drawn off, same screen): ${JSON.stringify({ pref: r1.pref, on: drawnOn(r1) })}`);
    await navSettings(); await step('v2-settings-theme', 'home-v2-theme'); await checkpoint();
    const r2 = await reactive();
    ok(r2.pref === false && !drawnOn(r2), `Reactive theme OFF persists after leaving and reopening Theme: ${JSON.stringify({ pref: r2.pref, on: drawnOn(r2) })}`);
    await change('theme-reactive');
    const r3 = await reactive();
    ok(r3.pref === true && drawnOn(r3), `native Reactive theme toggle turns it back ON: ${JSON.stringify({ pref: r3.pref, on: drawnOn(r3) })}`);
  }
  await change('theme-row-winter-holidays');
  const winterRows = await themeRows();
  ok((await page.evaluate(() => window.__ml.themeV2State.selected)) === 'winter-holidays' && await previewShows(await kitLabel('winter-holidays'))
    && (await part('theme-preview'))?.text.some(t => /snow/i.test(t)), 'native Winter row selection updates the preview name and description');
  ok(winterRows.find(r => r.key === 'theme-row-winter-holidays')?.strokes.includes(highlight) && !winterRows.find(r => r.key === 'theme-row-frutiger-aqua')?.strokes.includes(highlight), 'only the selected Winter row carries the highlighted stroke');
  ok((await part('theme-switch'))?.text.includes('Switch theme') && (await part('theme-switch'))?.interactive && (await page.evaluate(() => window.__ml.state.theme)) === 'frutiger-aqua',
    'selecting a row only previews it: Switch theme is offered and the theme is unchanged');
  await change('theme-switch');
  ok(await screen() === 'home-v2-theme' && (await page.evaluate(() => window.__ml.state.theme)) === 'winter-holidays', 'native Switch theme sets state.theme to winter-holidays through the seam');
  ok((await part('theme-switch'))?.text.includes('Current theme') && !(await part('theme-switch'))?.interactive && (await part('theme-row-winter-holidays'))?.text.includes('Current theme'), 'after switching, Winter shows Current theme (inactive CTA)');
  ok(await page.evaluate(() => window.__ml.palette.panelFill.toLowerCase() !== '#0b4566'), 'switching to Winter visibly changes the panel colours (kit setTheme tokens)');
  ok(!!await part('v2-header-bg') && !!await part('v2-nav-bg') && (await v2()).panel === 'settings', 'shared bars persist through the theme switch with Settings still active');
  await smoothChange('theme-down', ['theme-row-'], 'theme-row-winter-holidays', 'y', 1, [{ x: 154, y: 322, w: 712, h: 476 }]);
  for (let n = 1; n < 4 - themeShown; n++) await change('theme-down');
  ok((await themeOffset()) === 4 - themeShown && (await part('theme-row-frutiger-aero'))?.interactive && !(await part('theme-row-frutiger-aqua'))?.interactive, 'theme Down chevron scrolls Aero into view');
  for (let n = 1; n < 4 - themeShown; n++) await change('theme-up');
  await change('theme-up');
  ok((await themeOffset()) === 0 && (await part('theme-row-frutiger-aqua'))?.interactive, 'theme Up chevron restores Frutiger Aqua');
  await change('theme-row-frutiger-aqua');
  ok((await part('theme-switch'))?.text.includes('Switch theme'), 'Frutiger Aqua offers Switch theme while Winter is current');
  await change('theme-switch');
  ok((await page.evaluate(() => window.__ml.state.theme)) === 'frutiger-aqua' && (await page.evaluate(() => window.__ml.palette.name === 'dark' && window.__ml.palette.panelFill.toLowerCase() === '#0b4566')) && (await part('theme-switch'))?.text.includes('Current theme'),
    'switching back to Frutiger Aqua restores the current Dark look and Current theme');
  for (const [panel, content] of groups) await checkInnerPadding(panel, content);
  // Admin sees the same four worlds as every other athlete, never border studies.
  await demoAction('account-admin'); await checkpoint();
  const adminRows = await themeRows();
  const worldIds = ['frutiger-aqua', 'winter-holidays', 'new-years', 'frutiger-aero'];
  ok(await page.evaluate(() => window.__ml.state.admin === true) && JSON.stringify(adminRows.map(r => r.key)) === JSON.stringify(worldIds.map(id => `theme-row-${id}`)),
    `native Demo Admin lists only four worlds: ${JSON.stringify(adminRows.map(r => r.key))}`);
  const shownRows = adminRows.filter(r => r.interactive).length;
  for (let n = shownRows; n < worldIds.length; n++) await change('theme-down');
  const aero = await part('theme-row-frutiger-aero');
  ok((await themeOffset()) === worldIds.length - shownRows && aero?.interactive && aero.text.includes('Frutiger Aero'), 'Admin can scroll to Frutiger Aero');
  await change('theme-row-frutiger-aero');
  ok(await previewShows('Frutiger Aero'), 'Admin world selection updates the preview');
  await change('theme-switch');
  ok((await page.evaluate(() => window.__ml.state.theme)) === 'frutiger-aero' && (await part('theme-switch'))?.text.includes('Current theme'), 'Admin applies the base world');
  ok(await page.evaluate(() => window.__ml.applyTheme('not-a-theme') === false && window.__ml.state.theme === 'frutiger-aero'), 'seam rejects an unknown id without changing the theme');
  await change('theme-up');
  await page.evaluate(() => window.__ml.applyTheme('frutiger-aqua')); await checkpoint();
  await demoAction('account-admin'); await checkpoint();
  ok(await page.evaluate(() => window.__ml.state.admin === false && window.__ml.state.theme === 'frutiger-aqua') && (await themeRows()).length === 4, 'Demo Admin off returns to the four public rows');
  await backToHome();
}
async function checkThemeSelectorNarrow() {
  await page.evaluate(() => { window.__ml.state.theme = 'frutiger-aqua'; });
  await navSettings();
  await step('v2-settings-theme', 'home-v2-theme'); await checkpoint();
  const panels = ['theme-list', 'theme-preview'];
  const live = () => page.evaluate(keys => keys.filter(key => [...window.__ml.kit.items].some(i => i.alive && !i.removing && !i.hidden && i.key === key)), panels);
  const content = re => page.evaluate(source => { const r = new RegExp(source);
    return [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.root.enabled && !i.switcherTab && r.test(i.key ?? '')).map(i => i.key); }, re.source);
  const sw = await switcherState('theme');
  ok(sw.section && JSON.stringify(sw.tabs.sort()) === JSON.stringify(['theme-tab-list', 'theme-tab-preview']), `narrow Theme shows the common switcher with Themes / Preview tabs: ${JSON.stringify(sw)}`);
  ok(JSON.stringify(await live()) === JSON.stringify(['theme-list']), 'narrow Theme opens on the theme list only');
  for (const [tab, key, re] of [['preview', 'theme-preview', /^theme-switch$/], ['list', 'theme-list', /^theme-(row-|up$|down$)/]]) {
    await change(`theme-tab-${tab}`);
    ok((await themeTab()) === tab && JSON.stringify(await live()) === JSON.stringify([key]), `native narrow Theme ${tab} tab shows only ${key}`);
    ok((await part(key))?.x === 800 && (await page.evaluate(k => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === k)?.w, key)) === 600, `narrow Theme ${tab} panel sits at the centre position, 600 wide`);
    await checkNarrowSections(`Theme ${tab}`, ['v2-header-bg', 'theme-tabs-bg', key, 'v2-nav-bg'], 'Theme');
    await checkInnerPadding('theme-tabs-bg', sw.tabs);
    await checkInnerPadding(key, await content(re));
  }
  await change('theme-row-new-years');
  ok((await themeTab()) === 'preview' && await previewShows(await kitLabel('new-years'))
    && (await part('theme-switch'))?.text.includes('Switch theme'), 'narrow theme row selection opens the Preview tab for that theme');
}
async function backToHome() {
  await step('v2-nav-home', 'home-v2');
  ok((await v2()).panel === 'home', 'shared native Home restores Home panel, not merely the shared route');
  await checkpoint();
}
// 0.1.4 gameplay (Derrick 21:37/21:43): world-space HUD plates behind the track, one-panel Pause
// with working actions, and Between/loading with progress and an error state (common panel kit).
const runState = () => page.evaluate(() => { const r = window.__mlRun; return { song: r.song, t: r.t, score: r.score, start: r.songStartScore, songs: r.playlist?.songs.length, between: r.between && { phase: r.between.phase, progress: r.between.progress } }; });
const liveInk = () => page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.root.enabled)
  .map(i => ({ key: i.key, text: window.__mlDrawnText.get(i.canvas) || [] })));
async function checkGameplayV2(exitOnly = false, profile = '') {
  await setupV2({}, 'premium');
  await page.evaluate(() => { const ml = window.__ml; ml.state.input = 'vr'; ml.state.prefs.mode = 'flow'; ml.previewModifiers(); ml.state.prefs.modifiers.lane = '90'; });
  if (exitOnly) {
    const center = await centeredHomeCard();
    ok(center.key === 'v2-card-0-0' && center.distance < 1, `Default history center: ${center.key}, offset ${center.distance}px`);
    await step(center.key, 'home-v2-preview');
    const opened = await page.evaluate(() => window.__ml.previewV2Model().playlist.id);
    ok(opened === center.playlistId, `Home opens ${center.playlistId}, got ${opened}`);
  }
  else { await change('v2-nav-search'); await step('search-workout', 'home-v2-preview'); }
  if (exitOnly) {
    if ((await part('preview-tab-playlist'))?.interactive) await change('preview-tab-playlist');
    await revealPreview('preview-workout-cta');
  }
  await step('preview-workout-cta', 'play');
  if (exitOnly) {
    // Actual108: score wrapping can replace the live HUD during generic click()'s extra settle.
    // Sample the CURRENT native projection and physically click immediately; no clock/callback/visibility writes.
    const readyPause = await page.waitForFunction(() => {
      const ml = window.__ml, i = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'hud-pause');
      const target = i && ml.menu.hands.targets.find(t => t.name === i.id);
      const r = i && ml.menu.hands.targetsOnScreen()[i.id];
      if (!i || i.hidden || !i.root.enabled || i.show <= .99 || i.disabled || !target || target.disabled || !r) return false;
      const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
      return Number.isFinite(x) && Number.isFinite(y) && { id: i.id, x, y };
    }, null, { timeout: 8000 });
    const pausePoint = await readyPause.jsonValue(); await readyPause.dispose();
    await page.mouse.click(pausePoint.x, pausePoint.y);
    await page.mouse.move(2, 2); await page.mouse.move(-10, -10); await settle();
    const pausedScreen = await screen();
    ok(pausedScreen === 'pause', `native live HUD ${pausePoint.id} physical click → pause (${profile})`);
    if (pausedScreen === 'pause') await checkText(); // Preserve step()'s existing native text gates.
    await checkExitCamera({ page, ok, change: click, settle, shotsOut, from: 'pause', exit: 'pause-exit', label: `pause-${profile}` });
    await demoAction('between-error'); await checkpoint();
    await checkExitCamera({ page, ok, change: click, settle, shotsOut, from: 'between', exit: 'between-exit', label: `between-${profile}` });
    await backToHome();
    return;
  }
  // HUD: the score plate and the V6 sign stand in the world beyond the highway's far end, on one plane. The sign is
  // a gameplay-world quad (Derrick Dec 8 19:56: behind the notes), not a kit plate; tools/sign-checks.mjs.
  const hud = await page.evaluate(() => {
    const live = key => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
    const rect = it => it && window.__ml.menu.hands.targetsOnScreen()[it.id];
    const score = live('hud-score'), w = window.__mlRun.world, s = w.sign, far = w.root.getPosition().z + w.farZ;
    const pos = it => it && it.root.getPosition();
    return score && s && { far, score: { z: pos(score).z, y: pos(score).y, screenY: score.y, h: score.h, w: score.w, enabled: score.root.enabled },
      sign: { z: s.e.getPosition().z, y: s.e.getPosition().y, screenY: s.rect.y, h: s.rect.h, w: s.rect.w, enabled: s.e.enabled, kind: s.kind, theme: s.theme,
        kitPlate: Boolean(live('hud-sign')), fills: (window.__mlDrawnFills.get(s.canvas) || []).length },
      targets: Boolean(rect(score)), text: [...(window.__mlDrawnText.get(score.canvas) || [])], signText: window.__mlDrawnText.get(s.canvas) || [] };
  });
  ok(Boolean(hud?.score.enabled && hud?.sign.enabled), 'gameplay shows the hud-score plate and the world sign');
  ok(Boolean(hud) && hud.score.z < hud.far - 1 && hud.sign.z < hud.far - 1, `HUD plate and sign sit behind the track (world z further than the highway end): ${JSON.stringify(hud && { far: hud.far, score: hud.score.z, sign: hud.sign.z })}`);
  ok(Boolean(hud) && Math.abs(hud.score.z - hud.sign.z) < 0.1, 'score plate and sign share one world depth (within 0.1 m at 20 m)');
  ok(Boolean(hud) && hud.score.y > hud.sign.y && hud.score.screenY + hud.score.h / 2 <= hud.sign.screenY - hud.sign.h / 2, 'score plate sits above the sign (world and design frame)');
  ok(Boolean(hud) && hud.score.w >= 880 && hud.score.h >= 240 && hud.sign.h >= 180 && hud.sign.w >= 180 && !hud.targets, `HUD score plate is LARGE (≥880 design units wide), the sign ≥180 square, neither intercepts selection: ${JSON.stringify(hud && [hud.score.w, hud.score.h, hud.sign.w, hud.sign.h])}`);
  ok(Boolean(hud) && hud.text.includes('SCORE'), `score plate draws its label: ${JSON.stringify(hud?.text)}`);
  const hudPanelText = (await part('hud-song'))?.text ?? []; // shared Playing presenter: the song/difficulty copy plate
  ok(hudPanelText.some(t => /^(Easy|Medium|Hard|Expert\+?)$/.test(t)) && !hudPanelText.includes('Level'), `gameplay HUD names the difficulty (Easy … Expert+), not "Level": ${JSON.stringify(hudPanelText)}`);
  // Approved V6 transition sign (C4/Derrick 18:11): drawn by the kit's drawTransitionSign, no box behind it.
  const cue = () => page.evaluate(() => { const r = window.__mlRun, s = r.world.sign;
    const lane = ['premium'].includes(window.__ml.state.account) ? window.__ml.state.prefs?.modifiers?.lane : 'off';
    return { kind: s.kind, theme: s.theme, want: window.__mlSignCueAt(r.t, { mode: r.mode, lane }).kind, fills: (window.__mlDrawnFills.get(s.canvas) || []).length,
      text: window.__mlDrawnText.get(s.canvas) || [] }; });
  ok(Boolean(hud) && !hud.sign.kitPlate && hud.sign.fills > 0 && ['flow', 'boxing', 'left', 'right', 'stance'].includes(hud.sign.kind) && hud.sign.theme === 'aqua',
    `the sign is a box-free world quad drawn by drawTransitionSign (aqua theme), no kit hud-sign plate: ${JSON.stringify(hud?.sign)}`);
  const modeCue = await cue();
  ok(modeCue.kind === modeCue.want && !modeCue.text.some(t => /Turn (left|right) \d+°|Lane change/i.test(t)), `sign kind matches the mock schedule (${modeCue.kind}) with no invented lane-change copy`);
  // Derrick Dec 8 19:56: smooth V6 motion every frame, and the sign behind the notes (draw order + a note's pixels over it).
  for (const r of await runSignChecks(page)) ok(r.ok, `flat: ${r.name}: ${JSON.stringify(r.detail)}`);
  // Hit feedback: after a judged hit, words pop up in the world near the note lane's far end
  // (z -12..-20), centred above the highway and below the sign plate, LARGE, then fade out.
  // Freeze the song clock (__mlFast 0) right after one hit is judged, so the pop/fade runs alone.
  const fast0 = await page.evaluate(() => { const r = window.__mlRun, f = window.__mlFast; r.feedbackHold = null; r.fb = null; r.hitN = 0; r.t = 10; window.__mlFast = 0; return f ?? null; });
  await page.waitForFunction(() => { const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'hud-feedback'); return it && !it.hidden && it.root.enabled && it.feedbackLabel; }, null, { timeout: 3000 }).catch(() => {});
  const fb = await page.evaluate(() => {
    const items = [...window.__ml.kit.items], live = key => items.find(i => i.alive && !i.removing && i.key === key);
    const f = live('hud-feedback'), w = window.__mlRun.world, s = w.sign;
    if (!f || !s) return null;
    const p = f.root.getPosition(), sp = s.e.getPosition(), labels = ['Perfect!', 'Great!', 'Good', 'Miss'];
    return { visible: !f.hidden && f.root.enabled, label: f.feedbackLabel, known: labels.includes(f.feedbackLabel), z: p.z, x: p.x, y: p.y, signY: sp.y,
      screenTop: f.y - f.h / 2, signBottom: s.rect.y + s.rect.h / 2, w: f.w, h: f.h, highwayY: w.root.getPosition().y, noMat: Boolean(f.noMat),
      targets: Boolean(window.__ml.menu.hands.targetsOnScreen()[f.id]), text: window.__mlDrawnText.get(f.canvas) || [] };
  });
  ok(Boolean(fb?.visible && fb.known && fb.text.includes(fb.label)), `hud-feedback appears after a judged hit: ${JSON.stringify(fb && { label: fb.label, text: fb.text })}`);
  ok(Boolean(fb) && fb.z <= -12 && fb.z >= -20, `hud-feedback stands in the world at note-lane depth (z −12..−20): z ${fb?.z.toFixed(2)}`);
  ok(Boolean(fb) && fb.y < fb.signY && fb.screenTop >= fb.signBottom && fb.y > fb.highwayY && Math.abs(fb.x) < 0.05, `hud-feedback is centred above the highway, below hud-sign: ${JSON.stringify(fb && { x: fb.x.toFixed(2), y: fb.y.toFixed(2), signY: fb.signY.toFixed(2), top: fb.screenTop, signBottom: fb.signBottom })}`);
  ok(Boolean(fb) && fb.w >= 300 && fb.noMat && !fb.targets, `hud-feedback is large (≥300 design units), plate-free and never a target: ${fb?.w}×${fb?.h}`);
  await page.waitForFunction(() => { const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'hud-feedback'); return it && (it.hidden || (it.fade ?? 1) < 0.05); }, null, { timeout: 2500 }).catch(() => {});
  const faded = await page.evaluate(fast0 => { const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'hud-feedback'); const out = it && { hidden: it.hidden, fade: it.fade, label: it.feedbackLabel }; if (fast0 === null) delete window.__mlFast; else window.__mlFast = fast0; return out; }, fast0);
  ok(Boolean(faded) && (faded.hidden || faded.fade < 0.05), `hud-feedback fades out after its pop: ${JSON.stringify(faded)}`);
  // The lane-change sign appears on the mock schedule while VR 90° lane changes are on: a left/right V6 sign.
  await page.evaluate(() => { window.__mlRun.t = 6.5; });
  await page.waitForFunction(() => ['left', 'right'].includes(window.__mlRun.world.sign.kind), null, { timeout: 3000 }).catch(() => {});
  const laneCue = await cue();
  ok(['left', 'right'].includes(laneCue.kind) && laneCue.kind === laneCue.want && laneCue.fills > 0, `lane-change slot shows the ${laneCue.kind} V6 sign from the schedule: ${JSON.stringify(laneCue)}`);
  const frames = await page.evaluate(async () => { const s = window.__mlRun.world.sign, a = s.draws; await new Promise(r => setTimeout(r, 400)); return s.draws - a; });
  ok(frames >= 5, `the sign animates with elapsed seconds (repainted every frame while the song plays): ${frames} paints in 400 ms`);
  // Pause via the existing HUD control; restart resets the song timer and score.
  await page.evaluate(() => { window.__mlRun.t = 40; window.__mlRun.score = 36000; });
  await page.waitForTimeout(600);
  await step('hud-pause', 'pause');
  const paused = await liveInk();
  ok(['pause-resume', 'pause-restart', 'pause-next', 'pause-recalibrate', 'pause-exit', 'pause-audio-0-right', 'pause-audio-1-right'].every(k => paused.some(i => i.key === k)), 'Pause has Resume, Restart song, Next song, Recalibrate, audio and Exit workout');
  // Audio (shared Pause presenter, host-owned steps): Music and Sound Effects step state.audio by 2 within 0..10.
  {
    const audio = () => page.evaluate(() => ({ ...window.__ml.state.audio }));
    await page.evaluate(() => { window.__ml.state.audio.music = 8; window.__ml.state.audio.sfx = 2; window.__ml.nav.go('pause', {}, {}); }); await settle();
    await click('pause-audio-0-left'); await settle();
    await click('pause-audio-1-left'); await settle();
    const down = await audio(), sfxFloor = await part('pause-audio-1-left');
    ok(down.music === 6 && down.sfx === 0 && (await part('pause-audio-0-value'))?.text.includes('6') && sfxFloor?.disabled === true, `Pause audio steps down by 2 and disables decrease at 0: ${JSON.stringify(down)}`);
    await click('pause-audio-0-right'); await settle(); await click('pause-audio-0-right'); await settle();
    const up = await audio();
    ok(up.music === 10 && (await part('pause-audio-0-right'))?.disabled === true && (await part('pause-audio-0-value'))?.text.includes('10'), `Pause audio steps up to 10 and disables increase there: ${JSON.stringify(up)}`);
    await page.evaluate(() => { window.__ml.state.audio.music = 8; window.__ml.state.audio.sfx = 6; window.__ml.nav.go('pause', {}, {}); }); await settle();
  }
  ok(paused.filter(i => i.text.includes('Exit workout')).length === 1, 'Pause has exactly one Exit workout');
  ok(!paused.some(i => i.text.some(t => /Exit VR|Fullscreen/.test(t))) && !paused.some(i => /^pause-(exitvr|fullscreen|recenter|quit|calibrate)$/.test(i.key ?? '')), 'Pause has no duplicate Exit VR / Fullscreen action');
  ok(paused.filter(i => i.key === 'v2-utility-mode').length === 1 && !paused.some(i => /^v2-(utility-(calibrate|sound)|nav-)/.test(i.key ?? '')), 'the shared bar mode utility is the only Fullscreen / Exit VR action during Pause');
  ok(paused.filter(i => i.key && (i.key === 'pause-panel')).length === 1 && await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.kind === 'panel' && i.key?.startsWith('pause')).length === 1), 'Pause is one centre panel');
  const beforeRestart = await runState();
  await step('pause-restart', 'play');
  const restarted = await runState();
  ok(beforeRestart.t >= 40 && restarted.t < 5 && restarted.song === beforeRestart.song, `Restart song resets the song timer: ${beforeRestart.t.toFixed(1)} → ${restarted.t.toFixed(1)}`);
  ok(restarted.score < beforeRestart.score && restarted.score - restarted.start < 6000, `Restart song resets the score to the song start: ${beforeRestart.score} → ${restarted.score} (start ${restarted.start})`);
  // Next song advances the song index.
  await step('hud-pause', 'pause');
  const beforeNext = await runState();
  await step('pause-next', 'play');
  const advanced = await runState();
  ok(advanced.song === beforeNext.song + 1 && advanced.t < 5, `Next song advances the song index: ${beforeNext.song} → ${advanced.song}`);
  // Recalibrate opens the shared calibration panel and returns to Pause after the lock.
  await step('hud-pause', 'pause');
  await step('pause-recalibrate', 'pause-calibration');
  ok(Boolean(await part('calibration-panel')) && Boolean(await part('tpose-ring')), 'Recalibrate reuses the one-time calibration panel and ring');
  await checkCalibrationCopy('Pause>Recalibrate', 'calibration-panel');
  await page.waitForFunction(() => window.__screen === 'pause', null, { timeout: 10000 }).catch(() => {});
  ok(await screen() === 'pause', 'Recalibrate returns to Pause after the lock');
  await checkpoint();
  // Resume, then Exit workout (confirm → Cancel returns to Pause; Exit → Results).
  await step('pause-resume', 'play');
  await step('hud-pause', 'pause');
  await checkExitCamera({ page, ok, change: click, settle, shotsOut, from: 'pause', exit: 'pause-exit', label: 'pause' });
  // Next song on the last song finishes the playlist (Results).
  await page.evaluate(() => { window.__mlStart('daily', true); window.__mlRun.song = window.__mlRun.playlist.songs.length - 1; window.__ml.nav.go('pause', {}); });
  await checkpoint();
  await step('pause-next', 'results');
  // Results (shared presenter): stats, then Play again restarts the same playlist from song 1.
  {
    const stats = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && i.statId).map(i => i.statId));
    ok(['score', 'minutes', 'accuracy', 'calories', 'songs', 'streak'].every(id => stats.includes(id)) && await part('results-panel') && await part('results-home') === null,
      `Results shows its six stats; the shared bars own Home: ${JSON.stringify(stats)}`);
    await step('play-again', 'play');
    const again = await runState();
    ok(again.song === 0 && again.t < 5, `Play again restarts the playlist: ${JSON.stringify(again)}`);
    await step('hud-pause', 'pause'); await step('pause-exit', 'confirm'); await step('confirm-yes', 'results');
  }
  // Between: loading fills over a few seconds, reaches ready, then Start now plays.
  await demoAction('between-loading'); await checkpoint();
  ok(await screen() === 'between' && (await runState()).between?.phase === 'loading', 'Demo → Between: loading shows the loading state');
  // Start from a known early point so a slow capture can't let the load finish before sampling.
  await page.evaluate(() => { Object.assign(window.__mlRun.between, { progress: 0.1, hold: false }); });
  const p0 = (await runState()).between.progress;
  await page.waitForTimeout(400);
  const p1 = (await runState()).between?.progress ?? 0;
  ok(p1 > p0 && p1 < 1, `Between progress increases over time: ${p0.toFixed(2)} → ${p1.toFixed(2)}`);
  // Freeze mid-load so the drawn percentage is read from a settled frame, not a moving bar.
  await page.evaluate(() => { window.__mlRun.between.hold = true; }); await settle();
  ok((await part('between-progress'))?.text.some(t => /^\d+%$/.test(t)) && (await part('between-next'))?.disabled, 'progress bar shows a percentage and Start now waits for the song');
  await page.evaluate(() => { window.__mlRun.between.hold = false; });
  await page.waitForFunction(() => window.__mlRun.between?.phase === 'ready', null, { timeout: 8000 }).catch(() => {});
  ok((await runState()).between?.phase === 'ready' && (await part('between-progress'))?.text.includes('100%') && (await part('between-next'))?.interactive, 'loading reaches ready (100%) and enables Start now');
  const readySong = (await runState()).song;
  await step('between-next', 'play');
  ok((await runState()).song === readySong, 'Start now plays the loaded next song');
  // Between: load error shows a clear message with Retry / Skip song / Exit workout.
  await demoAction('between-error'); await checkpoint();
  const err = await part('between-progress');
  ok(await screen() === 'between' && (await runState()).between?.phase === 'error' && err?.text.includes('Couldn\u2019t load the next song.'), 'Demo → Between: load error shows "Couldn’t load the next song."');
  ok(['between-retry', 'between-skip', 'between-exit'].every(Boolean) && (await part('between-retry'))?.interactive && (await part('between-skip'))?.interactive && (await part('between-exit'))?.interactive && await part('between-next') === null, 'error state offers Retry, Skip song and Exit workout');
  ok((await liveInk()).filter(i => i.text.includes('Exit workout')).length === 1, 'Between error has exactly one Exit workout');
  await step('between-retry', 'between');
  const retried = await runState();
  await page.waitForTimeout(500);
  ok(retried.between?.phase === 'loading' && (await runState()).between?.progress > retried.between.progress, 'Retry returns to loading and progress fills again');
  await demoAction('between-error'); await checkpoint();
  const beforeSkip = await runState();
  await step('between-skip', 'between');
  ok((await runState()).song === beforeSkip.song + 1 && (await runState()).between?.phase === 'loading', 'Skip song loads the song after the failed one');
  await demoAction('between-error'); await checkpoint();
  await checkExitCamera({ page, ok, change: click, settle, shotsOut, from: 'between', exit: 'between-exit', label: 'between-error' });
  await backToHome();
  await page.evaluate(() => { const ml = window.__ml; ml.state.input = 'webcam'; ml.state.prefs.modifiers.lane = 'off'; });
}
if (textAudit34Only) {
  // Existing native route/checkpoint path only. No per-label exclusions or changed audit thresholds.
  const uploadOnly = process.argv.includes('--upload-only');
  if (uploadOnly) console.log('SUBSCOPE --upload-only: only the repaired idle Upload body at desktop+phone; no other Create/Recordings state is rerun or accepted.');
  const pages = [
    ['create', 'home-v2-create', 'createV2State', [['playlists', 'create-editor'], ['new', 'create-songs-panel'], ['upload', 'create-upload-status'], ['dmca', 'create-replace']]],
    ['recordings', 'home-v2-recordings', 'recordingsV2State', [['library', 'rec-summary'], ['playback', 'rec-watch']]],
  ];
  for (const [width, height, profile] of [[1600, 1000, 'desktop'], [390, 844, 'phone']]) {
    await page.setViewportSize({ width, height }); await rebaseSharedBars();
    await setupV2({}, 'premium');
    await page.evaluate(uploadOnly => {
      window.__ml.resetCreateV2();
      if (uploadOnly) window.__ml.createV2State.tab = 'upload'; // independent fixture setup, not input proof
      else window.__ml.resetRecordingsV2();
    }, uploadOnly);
    for (const [section, route, family, tabs] of pages) {
      const selected = uploadOnly ? tabs.filter(([tab]) => section === 'create' && tab === 'upload') : tabs;
      if (!selected.length) continue;
      await stepNav(section, route); await checkpoint();
      for (const [tab, bodyKey] of selected) {
        await change(`${section === 'create' ? 'create' : 'rec'}-tab-${tab}`);
        ok(await page.evaluate(([family, tab, bodyKey]) => {
          const ml = window.__ml, i = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === bodyKey);
          return ml[family].tab === tab && !!i && !i.hidden && i.root.enabled && i.show > .99;
        }, [family, tab, bodyKey]), `text-audit34 ${profile}: actual native ${section}/${tab} body is visible and ready`);
        if (shotsOut) await page.screenshot({ path: join(shotsOut, `text-audit34-${profile}-${section}-${tab}.png`) });
      }
    }
  }
  break homeV2Suite;
}
if (exitCameraOnly) {
  for (const [width, height, profile] of [[1600, 1000, 'desktop'], [390, 844, 'phone']]) {
    await page.setViewportSize({ width, height }); await rebaseSharedBars(); await settle();
    await checkGameplayV2(true, profile);
  }
  break homeV2Suite;
}
if (preview35HomeOnly) {
  await checkHomeMaskMotion35();
  await checkScrollPeek('Home35 native motion aftermath', 'v2-card-', 'x');
  if (shotsOut) await page.screenshot({ path: join(shotsOut, 'preview35-home-post-chevron-mask.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await rebaseSharedBars();
  const before = await centeredHomeCard();
  const down = before.key !== 'v2-card-0-8';
  await click(down ? 'v2-carousel-next' : 'v2-carousel-prev');
  await settle();
  const after = await centeredHomeCard();
  const moved = await page.evaluate(id => {
    const card = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.id === id);
    return card && { x: card.x, y: card.y };
  }, before.id);
  ok(moved && Math.abs(moved.x - before.x) <= .5 && (moved.y - before.y) * (down ? -1 : 1) > .5 && after.key !== before.key,
    `Portrait Home: vertical carousel step ${JSON.stringify({ before, moved, after })}`);
  if (shotsOut) await page.screenshot({ path: join(shotsOut, 'preview35-home-portrait.png') });
  await page.mouse.click(after.cx, after.cy); await settle();
  const opened = await page.evaluate(() => window.__screen === 'home-v2-preview' && window.__ml.previewV2Model().playlist.id);
  ok(after.playlistId && opened === after.playlistId, `Portrait Home: ${after.key} opens ${after.playlistId}, got ${opened}`);
  if (shotsOut) await page.screenshot({ path: join(shotsOut, 'preview35-home-portrait-opened.png') });
  break homeV2Suite;
}
if (preview37Only) {
  const { checkInfo } = await import('./info-checks.mjs');
  console.log('SCOPE Preview37: native toggle/mode motion, Theme/value layout; retained Content35 and native Info paging; wide/390x844/IWER captures. Other suites NOT exercised.');
  mkdirSync(shotsOut, { recursive: true });
  const capture = async label => { await checkpoint(); await page.screenshot({ path: join(shotsOut, `preview37-${label}.png`) }); };
  const readableModes37 = async (target, label) => {
    const modeLayout = await target.evaluate(() => ['flow', 'mixed', 'boxing'].map(id => {
      const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === `preview-mode-${id}`);
      const paths = window.__preview37Paths.get(i?.canvas) ?? [], ink = window.__mlDrawnInk.get(i?.canvas) ?? [];
      const word = { flow: 'Flow', mixed: 'Mix', boxing: 'Boxing' }[id], caption = ink.find(t => t.text === word);
      return i && { id, x: i.x, w: i.w, h: i.h, text: ink.map(t => t.text),
        wholeWord: ink.length === 1 && ink[0].text === word,
        white: (id === 'mixed' || paths.length > 0) && paths.every(r => r[0].toLowerCase() === '#ffffff'),
        artLeft: Boolean(caption && (id === 'mixed' && paths.length === 0 || paths.length > 0 && paths.every(r => r[5] < caption.left))) };
    }));
    ok(modeLayout.every(Boolean) && modeLayout.every(i => i.wholeWord && i.white && i.artLeft)
      && modeLayout[0].x < modeLayout[1].x && modeLayout[1].x < modeLayout[2].x
      && modeLayout[1].w < modeLayout[0].w && modeLayout[1].h < modeLayout[0].h,
      `${label} whole painted Flow / smaller Mix / Boxing, white art-left: ${JSON.stringify(modeLayout)}`);
  };
  const render37 = async (target, label) => {
    const f = await frame(target), l = await lint(target), o = await overlap(target), m = await meshWalk(target);
    ok(frameClean(f), `${label} frame: ${JSON.stringify(f)}`);
    ok(lintClean(l), `${label} legibility: ${lintSummary(l)}`);
    ok(overlapClean(o), `${label} overlap: ${overlapSummary(o)}`);
    ok(meshClean(m), `${label} render policy: ${meshSummary(m)}`);
    await readableModes37(target, label);
  };
  if (preview37XrInfoOnly) console.log('FOCUSED REPLAY: native XR Info only; healthy Content35/wide/phone/motion omitted, NOT new passes or waivers.');
  if (preview37ChecksOnly) console.log('FOCUSED REPLAY: existing flat motion/toggle/Theme/value and wide/390x844 Info checks; Content35 and known XR failure omitted, NOT new passes or waivers.');
  if (preview37MotionOnly) console.log('FOCUSED REPLAY: existing flat motion/toggle/Theme/value/render/whole-word checks; healthy Content35 and wide/phone Info plus blocked XR omitted, NOT new passes or waivers.');
  if (!preview37XrInfoOnly) {
  // Default Preview37 retains the complete header/editor/Close/completion journey.
  if (!preview37ChecksOnly && !preview37MotionOnly) await checkPreviewContent35();
  if (!preview37MotionOnly) await checkInfo({ page, ok, change, checkpoint, navSettings, shotsOut, label: 'wide' });
  await setupV2({}, 'premium');
  await showFixture(page, 'preview'); await checkpoint();
  const theme37 = async label => {
    await revealPreview('preview-theme'); await settle();
    const facts = await page.evaluate(() => {
      const ml = window.__ml, v = ml.previewV2Model(), live = [...ml.kit.items].filter(i => i.alive && !i.removing);
      const t = live.find(i => i.key === 'preview-theme'), mods = live.filter(i => /^preview-mod-/.test(i.key));
      return { theme: v.theme && { name: v.theme.name, available: v.theme.available, locked: v.theme.locked, enabled: v.theme.enabled },
        present: Boolean(t), first: Boolean(t && mods.length && mods.every(i =>
          ['preview-mod-onehanded', 'preview-mod-seated'].includes(i.key) ? t.y > i.y : t.y < i.y)),
        copy: window.__mlDrawnText.get(t?.canvas) ?? [], knob: t?.toggleSlots?.[0]?.value,
        art: Boolean(t && v.theme?.artwork && (window.__mlDrawnImages.get(t.canvas) ?? []).some(r => r.image === v.theme.artwork)) };
    });
    ok(facts.present && facts.first && facts.art && JSON.stringify(facts.copy) === '["Use Theme"]'
      && (!facts.theme.locked || facts.knob === 0), `${label} Theme first modifier, artwork/no name subtext, locked Off: ${JSON.stringify(facts)}`);
    await hoverTooltip('preview-theme', `Use the theme for this playlist : ${facts.theme?.name}`, 'preview-modifiers');
  };
  await page.bringToFront();
  await theme37('Pro'); await capture('wide'); await render37(page, 'Preview37 wide');
  // Observe actual app frames after trusted native pointer clicks. Canvas PNGs are
  // real native component captures, not a re-render with supplied phase values.
  const arm = async key => page.evaluate(key => {
    const ml = window.__ml, it = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
    if (!it) throw new Error(`Missing motion part ${key}`);
    const peers = key.startsWith('preview-mode-') ? [...ml.kit.items].filter(i => i.alive && !i.removing && /^preview-mode-/.test(i.key)) : [it];
    // Only white filled native Path2D art: not text, border strokes or mesh hover.
    const poses = () => Object.fromEntries(peers.map(p => [p.key, (window.__preview37Paths.get(p.canvas) ?? []).filter(r => r[0].toLowerCase() === '#ffffff')]));
    const images = phase => Object.fromEntries(peers.map(p => [`${phase}-${p.key}`, p.canvas.toDataURL()]));
    const fact = () => ({ at: performance.now(), id: it.id, value: it.toggleSlots?.[0]?.value, target: it.toggleSlots?.[0]?.target, from: it.toggleSlots?.[0]?.from,
      pose: JSON.stringify(poses()), mode: ml.previewV2Model().mode,
      visibility: document.visibilityState, focused: document.hasFocus(), reducedMotion: ml.kit.reducedMotion, motionPaused: ml.kit.motionPaused,
      selected: ml.previewV2Model().modes.find(m => `preview-mode-${m.id}` === key)?.selected,
      hostToggle: ml.previewV2Model().modifiers.find(m => `preview-mod-${m.id}` === key)?.selected,
      hostPref: key === 'preview-mod-seated' ? ml.state.prefs.modifiers.seated : undefined,
      selectedInk: Object.fromEntries(peers.map(p => [p.key, (window.__mlDrawnStrokes.get(p.canvas) ?? [])
        .includes(String(ml.palette.highlight).replace(/\s/g, '').toLowerCase())])),
      same: it.alive && !it.removing && [...ml.kit.items].includes(it) });
    const initial = fact(), record = { initial, rows: [], clicks: [], images: images('initial'), done: false };
    window.__preview37Motion = record;
    const onTrustedClick = e => {
      if (!e.isTrusted) return;
      const press = fact(), rect = ml.menu.hands.targetsOnScreen()[it.id];
      press.x = e.clientX; press.y = e.clientY; press.trusted = e.isTrusted;
      press.liveHit = Boolean(press.same && !it.hidden && !it.disabled && it.root.enabled && it.show >= .99
        && e.target === ml.menu.app.graphicsDevice.canvas && rect
        && e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom);
      record.clicks.push(press);
      if (record.clickAt != null) return;
      record.clickAt = press.at;
      const sample = dt => {
        const row = fact(); row.ms = row.at - record.clickAt; row.appDt = dt;
        row.observedGap = row.at - (record.rows.at(-1)?.at ?? record.clickAt); record.rows.push(row);
        record.onSample?.(row, it);
        const moving = row.value == null ? row.pose !== initial.pose : row.value > 0 && row.value < 1;
        // PNG encoding must not delay the intentional native toggle interruption.
        // Its mid image is the fractional returning leg; mode captures are unchanged.
        if (moving && !record.midCaptured && (row.value == null || row.target === initial.target)) {
          Object.assign(record.images, images('mid')); record.midCaptured = true;
        }
        if (row.ms >= (key.startsWith('preview-mode-') ? 2400 + 950 : 950)) { ml.menu.app.off('update', sample); window.removeEventListener('click', onTrustedClick, true);
          Object.assign(record.images, images('rest')); record.done = true; }
      };
      // Registered after the existing native presenter tick; read delivered draws,
      // not a separate browser rAF that can run before/after an entire art episode.
      ml.menu.app.on('update', sample);
    };
    window.addEventListener('click', onTrustedClick, { capture: true });
  }, key);
  const collect = async label => {
    await page.waitForFunction(() => window.__preview37Motion?.done, null, { timeout: 10000 });
    const record = await page.evaluate(() => { const r = window.__preview37Motion; delete window.__preview37Motion; return r; });
    for (const [phase, png] of Object.entries(record.images)) writeFileSync(join(shotsOut, `preview37-${label}-${phase}.png`), Buffer.from(png.split(',')[1], 'base64'));
    writeFileSync(join(shotsOut, `preview37-${label}.json`), JSON.stringify({ ...record, images: Object.keys(record.images) }, null, 2));
    return record;
  };
  // Seated is a genuine boolean accessibility slider; One-handed is a cycle.
  await revealModifier('preview-mod-seated'); await settle();
  let point = await projected('preview-mod-seated');
  const booleanToggle = await page.evaluate(() => {
    const ml = window.__ml, row = ml.previewV2Model().modifiers.find(m => m.id === 'seated');
    const it = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-mod-seated');
    return typeof row?.selected === 'boolean' && typeof ml.state.prefs.modifiers.seated === 'boolean'
      && row.selected === ml.state.prefs.modifiers.seated && it?.toggleSlots?.length === 1;
  });
  ok(booleanToggle, 'Seated is a real boolean host preference with one native slider slot');
  ok(Boolean(point), 'toggle native pointer target is projected');
  if (!point) {
    const facts = await page.evaluate(() => {
      const ml = window.__ml, it = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-mod-seated');
      const physical = it && ml.menu.hands.targets.find(t => t.name === it.id);
      const flags = t => t && Object.fromEntries(['disabled', 'hover', 'hovered', 'live', 'blocked', 'input'].map(k => [k, t[k] ?? null]));
      return { screen: window.__screen, visibility: document.visibilityState, focused: document.hasFocus(), settled: ml.settled(), scrollBusy: ml.scrollBusy(),
        model: ml.previewV2Model().modifiers.find(m => m.id === 'seated'),
        item: it && { id: it.id, hidden: it.hidden, disabled: it.disabled, enabled: it.root.enabled, show: it.show, want: it.want,
          x: it.x, y: it.y, w: it.w, h: it.h, viewports: it.scrollViewports,
          renders: it.root.findComponents('render').map(r => ({ enabled: r.enabled, entityEnabled: r.entity.enabled })) },
        logical: flags(it?.target), physical: flags(physical) };
    });
    console.error('PREVIEW37_TOGGLE_NOT_PROJECTED', JSON.stringify(facts));
    writeFileSync(join(shotsOut, 'preview37-toggle-not-projected.json'), JSON.stringify(facts, null, 2));
  }
  if (point && booleanToggle) {
    await arm('preview-mod-seated');
    // Await installation, not the frame: concurrent evaluate/click can miss
    // the first presenter update. Keep the promise even if input wins the race.
    await page.evaluate(({ x, y }) => {
      const r = window.__preview37Motion;
      const { promise, resolve } = Promise.withResolvers();
      r.fractionalFrame = promise;
      const finish = hit => { clearTimeout(timeout); delete r.onSample; resolve(hit); };
      const timeout = setTimeout(() => finish(false), 3000);
      r.onSample = (s, it) => {
        if (!(s.same && s.value > 0 && s.value < 1 && s.target !== r.initial.target
          && it.alive && !it.removing && !it.hidden && !it.disabled && it.root.enabled && it.show >= .99)) return;
        const rect = window.__ml.menu.hands.targetsOnScreen()[it.id];
        if (rect && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
          r.reversalRequestedAt = performance.now();
          finish(true);
        }
      };
    }, point);
    const fractionalFrame = page.evaluate(() => {
      const r = window.__preview37Motion, frame = r.fractionalFrame;
      delete r.fractionalFrame;
      return frame;
    });
    const firstPress = page.mouse.click(point.x, point.y);
    const mid = await fractionalFrame;
    ok(mid, 'toggle has a genuine current intermediate frame on the SAME projected live target before reversal');
    // One ordinary click RPC batches its native press/release. Serial down/up
    // RPCs took 303ms in r4, so they never interrupted the 200ms leg.
    if (mid) await page.mouse.click(point.x, point.y);
    await firstPress;
    await page.mouse.move(-10, -10);
    const r = await collect('toggle-reversal'), end = r.rows.at(-1), targets = new Set(r.rows.map(s => s.target));
    const presses = r.clicks.length === 2 && r.clicks.every(p => p.trusted && p.liveHit && p.same && p.id === r.initial.id);
    const reversal = r.clicks[1];
    ok(presses && reversal.value > 0 && reversal.value < 1 && targets.size === 2
      && r.rows.some(s => s.target === r.initial.target && s.from > 0 && s.from < 1 && Math.abs(s.from - reversal.value) < 1e-6)
      && end.value === r.initial.value && r.rows.every(s => s.same && s.hostToggle === s.hostPref && s.target === Number(s.hostPref)),
      `native 200ms Seated toggle reversal returns to rest on SAME item: ${JSON.stringify({ initial: r.initial, clicks: r.clicks, end, targets: [...targets] })}`);
    const lastMoving = r.rows.findLast(s => s.value > 0 && s.value < 1), returned = r.rows.find(s => s.target === r.initial.target && s.ms > 0);
    ok(Boolean(lastMoving && returned && lastMoving.ms - returned.ms <= 200 + Math.max(...r.rows.slice(1).map((s, i) => s.ms - r.rows[i].ms))), 'toggle reversal completes within 200ms plus one observed frame');
  }
  for (const mode of ['boxing', 'mixed', 'flow', 'flow']) {
    await settle(); const key = `preview-mode-${mode}`, p = await projected(key);
    ok(Boolean(p), `${mode} native mode target is projected`); if (!p) continue;
    const reselect = await page.evaluate(mode => window.__ml.previewV2Model().mode === mode, mode);
    await arm(key); await page.mouse.click(p.x, p.y); await page.mouse.move(-10, -10);
    const label = `mode-${mode}${reselect ? '-reselect' : ''}`, r = await collect(label), end = r.rows.at(-1);
    const moving = r.rows.filter(s => s.pose !== r.initial.pose), gap = Math.max(...r.rows.slice(1).map((s, i) => s.ms - r.rows[i].ms));
    // One 2400ms sign: Flow crosses by phase .70; Boxing returns to guard between jabs.
    const finiteSign = flank => {
      const sibling = `preview-mode-${flank}`, pose = s => JSON.stringify(JSON.parse(s.pose)[sibling]);
      const rest = pose(r.initial), bursts = [];
      let active = false;
      for (const s of r.rows) {
        const current = pose(s);
        if (current === rest) { active = false; continue; }
        if (!active) bursts.push({ first: s.ms, poses: new Set() });
        active = true;
        bursts.at(-1).poses.add(current); bursts.at(-1).last = s.ms;
      }
      if (mode !== 'mixed' && mode !== flank) return bursts.length === 0;
      const windows = flank === 'boxing' ? [[192, 768], [1320, 1896]] : [[0, 1680]];
      return JSON.parse(rest).length === 2 && bursts.length === windows.length && windows.every(([start, stop], i) => {
        const { first, last, poses } = bursts[i];
        return poses.size > 1 && first >= start - gap && first <= start + gap && last >= stop - 2 * gap && last <= stop + gap;
      });
    };
    const signs = { flow: finiteSign('flow'), boxing: finiteSign('boxing') };
    const finite = signs.flow && signs.boxing;
    ok(Object.values(JSON.parse(r.initial.pose)).some(paths => paths.length > 0) && end.pose === r.initial.pose && end.mode === mode && end.selected
      && r.rows.every(s => s.same && (s.pose === r.initial.pose || s.selected && s.mode === mode))
      && finite && (!reselect || r.rows.every(s => s.mode === r.initial.mode && s.selected)),
      `${label}: real host acknowledgement, ${reselect ? 'current reselect records one finite replay' : 'one 2400ms sign sequence then rest'}, no loop/SAME item: ${JSON.stringify({ initial: r.initial, firstMoving: moving[0], lastMoving: moving.at(-1), end, gap, signs })}`);
    if (mode === 'mixed') for (const flank of ['flow', 'boxing']) {
      const sibling = `preview-mode-${flank}`, initial = JSON.stringify(JSON.parse(r.initial.pose)[sibling]);
      const moves = s => JSON.stringify(JSON.parse(s.pose)[sibling]) !== initial;
      const frames = r.rows.filter(moves), bursts = r.rows.filter((s, i) => moves(s) && (!i || !moves(r.rows[i - 1]))).length;
      ok(signs[flank] && end.mode === 'mixed'
        && JSON.stringify(JSON.parse(end.pose)[sibling]) === initial
        && r.rows.filter(s => s.mode === 'mixed').every(s => s.selectedInk[sibling]),
        `native Mix keeps host mixed and selects + animates sibling ${flank} once then rests: ${JSON.stringify({ bursts, first: frames[0]?.ms, last: frames.at(-1)?.ms, endSelectedInk: end.selectedInk[sibling] })}`);
    }
  }
  await readableModes37(page, 'Preview37 wide post-motion');
  const columns = [];
  for (const id of ['nobombs', 'onehanded', 'lane', 'speed']) {
    await revealModifier(`preview-mod-${id}`); await checkpoint();
    columns.push(await page.evaluate(id => {
      const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === `preview-mod-${id}`);
      const ink = window.__mlDrawnInk.get(i?.canvas) ?? [], knob = (window.__mlDrawnArcs.get(i?.canvas) ?? []).find(a => a[2] === 12);
      const value = ink.find(t => /^(Off|Left|Right|90°|360°|1×|1\.25×|0\.75×)$/.test(t.text));
      return { id, x: value?.x ?? (knob && knob[0] + (i.toggleSlots[0].value ? -12 : 12)), y: value && (value.top + value.bottom) / 2 / (i.canvas.height / (i.plateSize?.[1] ?? i.h)),
        h: i?.plateSize?.[1] ?? i?.h, center: !value || value.align === 'center' };
    }, id));
  }
  ok(columns.every(c => Number.isFinite(c.x) && c.center && Math.abs(c.x - columns[0].x) < 1
    && (c.y == null || Math.abs(c.y - c.h / 2) < 4)), `Speed/OneHand/Lanes centered on common toggle column: ${JSON.stringify(columns)}`);
  await page.setViewportSize({ width: 390, height: 844 }); await rebaseSharedBars();
  await showFixture(page, 'preview'); await checkpoint(); await capture('phone-settings'); await render37(page, 'Preview37 phone Settings');
  await change('preview-tab-modifiers'); await theme37('phone'); await capture('phone-modifiers'); await render37(page, 'Preview37 phone Modifiers');
  if (!preview37MotionOnly) await checkInfo({ page, ok, change, checkpoint, navSettings, shotsOut, label: 'phone-390x844' });
  await page.setViewportSize({ width: 1600, height: 1000 }); await rebaseSharedBars();
  await showFixture(page, 'preview-free'); await checkpoint(); await theme37('Free'); await capture('locked-off');
  await readableModes37(page, 'Preview37 locked Off');
  const lockedBefore = await page.evaluate(() => ({ locked: window.__ml.previewV2Model().theme.locked, prefs: JSON.stringify(window.__ml.state.prefs) }));
  await change('preview-theme');
  ok(lockedBefore.locked === true && await page.evaluate(before => JSON.stringify(window.__ml.state.prefs) === before, lockedBefore.prefs),
    'Free native Use Theme click cannot change host preferences while locked Off');
  // Explicit no-theme fixture: change catalogue input, never the presenter/model/ready state.
  const fixture = await page.evaluate(() => {
    const ml = window.__ml, p = ml.SEARCH_CATALOG[0], saved = { theme: p.theme, themeName: p.themeName };
    delete p.theme; delete p.themeName;
    ml.nav.go('home-v2-preview', { id: p.id, from: 'home-v2', fromParams: { panel: 'search' } });
    return { id: p.id, saved };
  });
  try { await checkpoint(); ok(await part('preview-theme') === null, 'fixture without playlist theme omits Use Theme entirely'); await capture('no-theme-fixture'); }
  finally { await page.evaluate(({ id, saved }) => Object.assign(window.__ml.SEARCH_CATALOG.find(p => p.id === id), saved), fixture); }
  }
  if (preview37ChecksOnly || preview37MotionOnly) break homeV2Suite;
  const xrContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  try {
    const xp = await xrContext.newPage(); xp.on('pageerror', e => errors.push(`preview37-vr: ${e.message}`));
    await installLegibilityHooks(xp); await installOverlapHooks(xp); await xp.addInitScript(observePaint);
    await xp.addInitScript({ content: readFileSync(iwerPath, 'utf8') + `;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
    const entered = await nativePreshellBoot(xp);
    ok(entered, 'Preview37 IWER entered via genuine native preshell (not physical Quest proof)');
    await showFixture(xp, 'home');
    if (entered) {
      if (!preview37XrInfoOnly) await showFixture(xp, 'preview');
      await rebaseSharedBars(xp);
      if (!preview37XrInfoOnly) {
        await render37(xp, 'Preview37 IWER'); await xp.screenshot({ path: join(shotsOut, 'preview37-iwer-vr.png') });
      }
      // Same existing aimController/real IWER trigger path as Preview35; no target
      // callbacks are replaced. Every guard below runs against xp, never flat page.
      const xrFrames = () => xp.evaluate(() => new Promise((resolve, reject) => {
        const app = window.__ml.menu.app; let count = 0;
        const timer = setTimeout(() => { app.off('update', tick); reject(new Error('No delivered Info XR frames')); }, 10000);
        const tick = () => { if (++count >= 2) { clearTimeout(timer); app.off('update', tick); resolve(); } };
        app.on('update', tick);
      }));
      const xrCheckpoint = () => checkpoint(xp);
      const xrAttempts = [];
      const xrFacts = key => xp.evaluate(key => {
        const ml = window.__ml, it = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
        const physical = it && ml.menu.hands.targets.find(t => t.name === it.id), p = it?.root.getPosition();
        const flags = t => t && Object.fromEntries(['name', 'hover', 'hovered', 'disabled', 'live', 'blocked', 'input'].map(k => [k, t[k] ?? null]));
        const dev = window.__xrDevice.controllers.right;
        return { key, screen: window.__screen, settled: ml.settled(), scrollBusy: ml.scrollBusy(), xr: ml.menu.xr.active,
          item: it && { id: it.id, hidden: it.hidden, disabled: it.disabled, show: it.show, want: it.want, enabled: it.root.enabled,
            x: it.x, y: it.y, w: it.w, h: it.h, world: [p.x, p.y, p.z] }, logical: flags(it?.target), physical: flags(physical),
          projected: it && ml.menu.hands.targetsOnScreen()[it.id],
          hovered: ml.menu.hands.targets.filter(t => t.hovered).slice(0, 8).map(flags),
          controller: { position: [dev.position.x, dev.position.y, dev.position.z], quaternion: [dev.quaternion.x, dev.quaternion.y, dev.quaternion.z, dev.quaternion.w] },
          sources: ml.menu.app.xr.input.inputSources.map(s => ({ hand: s.handedness, selecting: s.selecting,
            buttons: s.gamepad?.buttons?.map(b => ({ pressed: b.pressed, value: b.value })) })) };
      }, key);
      const xrChange = async key => {
        await settle(xp);
        xrAttempts.push(await xrFacts(key)); if (xrAttempts.length > 3) xrAttempts.shift();
        if (!await xp.evaluate(aimController, key)) throw new Error(`Info IWER native target missing: ${key}`);
        try { await xp.waitForFunction(key => [...window.__ml.kit.items].some(i => i.alive && !i.removing && !i.hidden
          && i.key === key && !i.disabled && i.target?.hover), key, { timeout: 6000 }); }
        catch (error) {
          const facts = { before: xrAttempts, timeout: await xrFacts(key) };
          console.error('INFO_XR_NATIVE_HOVER_TIMEOUT', JSON.stringify(facts));
          writeFileSync(join(shotsOut, 'info-iwer-vr-timeout.json'), JSON.stringify(facts, null, 2));
          await xp.screenshot({ path: join(shotsOut, 'info-iwer-vr-timeout.png') });
          throw error; // Preserve failure; never reset hover/readiness or divert the ray.
        }
        try { await xp.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 1)); await xrFrames(); }
        finally { await xp.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 0)); }
        await xrFrames(); await xrCheckpoint();
      };
      const xrSettings = async () => {
        const direct = await xp.evaluate(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && !i.hidden && i.key === 'v2-nav-settings'));
        if (direct) await xrChange('v2-nav-settings');
        else { await xrChange('v2-nav-more'); await xrChange('v2-more-settings'); }
      };
      await checkInfo({ page: xp, ok, change: xrChange, checkpoint: xrCheckpoint, navSettings: xrSettings, shotsOut, label: 'iwer-vr' });
    }
  } finally { await xrContext.close(); }
  break homeV2Suite;
}
if (preview35ContentOnly) {
  await checkPreviewContent35();
  break homeV2Suite;
}
if (preview35ReadinessOnly) {
  await showFixture(page, 'preview'); await checkpoint();
  previewPlaylistId = await page.evaluate(() => window.__ml.nav.params.id);
  console.log(`Preview35 isolated readiness: real route playlist ${previewPlaylistId}`);
  await checkPreviewShuffleReady();
  break homeV2Suite;
}
if (preview35Only) {
  // Early selection in the SAME lexical suite: existing functions/assertions below stay untouched and hoisted.
  // Do not wrap the default crawl in another block (that would change its helper/const scope).
  console.log('Preview35 functional baseline 1600x1000 (+ existing native 390x844 content/Close journey)');
  await checkPreviewV2(); await checkPreviewContent35(); await checkPreviewHistoryDemo(); await checkPreviewShareStartup35(); await checkFreeContent();
  await checkHomeMaskMotion35(); await checkScrollPeek('Preview35 1600x1000 For You row', 'v2-card-', 'x');
  const affected = ['home', 'preview', 'preview-free', 'preview-modifiers'];
  console.log('Preview35 render/native Close profiles: 1600x1000, 360x780, 390x844, 768x1024, 900x900, 1024x768, 2560x1080 + native IWER XR; existing fixtures:', affected.join(', '));
  const render = async (target, label) => {
    const f = await frame(target), l = await lint(target), o = await overlap(target), m = await meshWalk(target);
    ok(frameClean(f), `${label} existing frame gate: ${JSON.stringify(f)}`);
    ok(lintClean(l), `${label} existing raw legibility gate: ${lintSummary(l)}`);
    ok(overlapClean(o), `${label} existing raw overlap gate: ${overlapSummary(o)}`);
    ok(meshClean(m), `${label} existing render-policy gate: ${meshSummary(m)}`);
  };
  for (const [width, height] of [[1600, 1000], [360, 780], [390, 844], [768, 1024], [900, 900], [1024, 768], [2560, 1080]]) {
    await page.setViewportSize({ width, height }); await rebaseSharedBars();
    for (const name of affected) { await showFixture(page, name); await checkpoint(); await render(page, `Preview35 ${width}x${height} ${name}`); }
    await showFixture(page, 'preview'); await checkpoint();
    await page.evaluate(() => { const s = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-workout' && i.kind === 'panel');
      window.__mlPreview35ProfileSettings = { item: s, root: s.root, target: s.target, params: JSON.stringify(window.__ml.nav.params), prefs: JSON.stringify(window.__ml.state.prefs) }; });
    if ((await part('preview-tab-playlist'))?.interactive) await change('preview-tab-playlist');
    const song = await page.evaluate(() => `preview-song-${window.__ml.previewV2Model().playlist.songs[0].id}`);
    await change(song); await render(page, `Preview35 ${width}x${height} native CENTER song editor`); await change('preview-song-close');
    if ((await part('preview-tab-playlist'))?.interactive) await change('preview-tab-playlist');
    await change('preview-report');
    ok(await page.evaluate(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && !i.hidden && i.key === 'preview-report' && i.kind === 'panel')),
      `Preview35 ${width}x${height} actual local Report panel (not same-key toolbar)`);
    await render(page, `Preview35 ${width}x${height} native CENTER Report`); await change('preview-overlay-close');
    ok(await page.evaluate(() => { const before = window.__mlPreview35ProfileSettings, ml = window.__ml;
      const s = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'preview-workout' && i.kind === 'panel');
      delete window.__mlPreview35ProfileSettings;
      return s === before.item && s.root === before.root && s.target === before.target && !s.hidden
        && JSON.stringify(ml.nav.params) === before.params && JSON.stringify(ml.state.prefs) === before.prefs;
    }), `Preview35 ${width}x${height} native local tabs/editor/Report Close retain SAME Settings item/root/target, route and preferences`);
  }
  const xrContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  try {
    const xp = await xrContext.newPage(); xp.on('pageerror', e => errors.push(`preview35-vr: ${e.message}`));
    await installLegibilityHooks(xp); await installOverlapHooks(xp);
    await xp.addInitScript({ content: readFileSync(iwerPath, 'utf8') + `;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
    const entered = await nativePreshellBoot(xp);
    ok(entered, 'Preview35 IWER entered through genuine native preshell');
    if (entered) {
      for (const name of affected) { await showFixture(xp, name); await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }); await render(xp, `Preview35 native XR ${name}`); }
      await checkPreviewXrIntents35(xp);
    }
  } finally { await xrContext.close(); }
  console.log('Preview35 selected scope complete; skipped gates remain unexecuted, NOT accepted.');
  break homeV2Suite;
}
for (const [account, label] of [['guest', 'Guest'], ['free', 'Free Athlete'], ['premium', 'Pro Athlete']]) {
  await setupV2({}, account);
  ok((await liveText()).includes(label), `${label} is actually drawn on Home v2`);
  await demoAction(`account-${account === 'premium' ? 'free' : 'premium'}`); await checkpoint();
  ok(await page.evaluate(account => window.__ml.state.account !== account, account), 'native Demo tier action changes the displayed account');
}
await checkCreateRecordings();
await checkAvatar();
await checkUnder13Accounts();
await checkPanelAnimation();
await checkUtilities();
await setupV2();
await navSettings();
await step('v2-settings-privacy', 'privacy');
await returnToSettings();
ok(await page.evaluate(() => window.__ml.nav.params.panel === 'settings'), 'Privacy returns to Settings');
await step('v2-top-bar', 'account');
await step('account-privacy', 'privacy');
await step('v2-top-bar', 'account');
await checkMultiplayer();
await checkSafetyAndData();
await checkMoreLegal();
await checkPalette();
await checkPreviewV2();
await checkPreviewContent35();
await checkPreviewHistoryDemo();
await checkPreviewShareStartup35();
await checkFreeContent();
await checkThemeSelector();
await checkThemeFree();
await checkCameraMenuControls();
await checkSearchV2();
await checkGameplayV2();
await setupV2();
await checkFrozenRowArrows();
await checkStatsBaseline();
const workoutContent = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && (/^v2-row-(prev|next)-\d+$/.test(i.key) || /^v2-card-\d+-\d+$/.test(i.key) || /^v2-row-\d+$/.test(i.key))).map(i => i.key));
await checkInnerPadding('v2-workouts', workoutContent);
const centrePanel = await surface('v2-workouts'), communityPanel = await surface('v2-community');
ok(!!centrePanel && !!communityPanel && centrePanel.y === communityPanel.y && centrePanel.h === communityPanel.h, 'For You/Newest centre panel height and vertical edges match Community');
await checkInnerPadding('v2-stats', ['v2-points']);
ok(await part('v2-goal-edit') === null, 'statistics panel has no goal-edit shortcut');
const centrePanels = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && (i.key === 'v2-workouts' || /^v2-row-[0-2]$/.test(i.key)) && i.glassMats.length).map(i => i.key));
ok(JSON.stringify(centrePanels) === JSON.stringify(['v2-workouts']), 'one shared workouts panel replaces the three row backgrounds');
const tint = await surface('v2-workouts');
// Approved Aqua palette C.ink, not the previous bespoke #102C3C.
const blueTint = '#0b4566';
ok(!!tint && tint.fills.includes(blueTint), 'workouts background uses the existing Aqua ink tint rather than a bespoke grey/black');
for (const key of ['v2-stats', 'v2-community']) ok(!!blueTint && (await surface(key))?.fills.includes(blueTint), `${key} shares the workouts theme tint`);
for (const key of ['v2-community-friends', 'v2-community-activity', 'v2-utility-mode', 'v2-utility-calibrate', 'v2-utility-sound', 'v2-points']) await clearControl(key);
await checkModeAction('webcam');
await checkInnerPadding('v2-header-bg', ['v2-top-bar', 'v2-utility-mode', 'v2-utility-calibrate', 'v2-utility-sound']);
await checkFooter();
for (let row = 0; row < 3; row++) {
  const before = await cards(row);
  const title = await surface(`v2-row-${row}`), first = await surface(before[0]);
  await clearControl(`v2-row-${row}`);
  ok(!!title && !!first && title.ink.some(t => t.align === 'left' && Math.abs(title.x - title.w / 2 + t.x - (first.x - first.w / 2)) <= 1), `row ${row} title aligns with its first card left edge`);
  for (const direction of ['prev', 'next']) await circularArrow(`v2-row-${direction}-${row}`);
  await edgeClick(`v2-row-prev-${row}`, v2);
  // Derrick Dec 8 item 2: the live column count (from the panel width) of legible cards per wide row.
  const columns = await page.evaluate(() => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-workouts')?.columns);
  ok(before.length === columns && columns >= 2, `row ${row} draws its ${columns} live-column legible cards`);
  const viewport = [{ x: 531.5, y: 270 + row * 210, w: 537, h: 120 }];
  await smoothChange(`v2-row-next-${row}`, [`v2-card-${row}-`], before[1], 'x', -1, viewport);
  ok(JSON.stringify(await cards(row)) !== JSON.stringify(before), `row ${row} Next changes visible absolute card indices`);
  await checkArrowClearance(row);
  await smoothChange(`v2-row-prev-${row}`, [`v2-card-${row}-`], before[1], 'x', 1, viewport);
  ok(JSON.stringify(await cards(row)) === JSON.stringify(before), `row ${row} Previous restores its original cards`);
  // Arrows disable while a row tween runs, so read the committed offset (max(8, 2·columns) cards: limit total - columns).
  // The shared screen keeps row offsets local: the limit is its own arrow disabling at rest.
  const atLimit = async dir => { await settle(); return (await part(`v2-row-${dir}-${row}`))?.disabled === true; };
  // The host supplies 12 cards per row (the shared screen pages by one card): up to 12 presses reach either end.
  for (let n = 0; n < 12 && !(await atLimit('next')); n++) await change(`v2-row-next-${row}`);
  await edgeClick(`v2-row-next-${row}`, v2);
  for (let n = 0; n < 12 && !(await atLimit('prev')); n++) await change(`v2-row-prev-${row}`);
  ok(JSON.stringify(await cards(row)) === JSON.stringify(before), `row ${row} native reverse scroll restores cards after the far limit`);
}
const previewCard = (await cards(0))[0];
if (previewCard) {
  await click(previewCard); await checkpoint();
  ok(await screen() !== 'home-v2' && await screen() !== 'play', 'card opens a preview rather than starting a workout');
  await backToHome();
  ok(await page.evaluate(() => window.__ml.menu === window.__mlV2World), 'Home and its preview retain the same theme world/runtime');
}
async function scrollFeed(feed) {
  const offset = `${feed}Offset`, prefix = feed === 'friends' ? 'v2-friend-' : 'v2-activity-';
  // Fully landed entries only: a scroll-cropped (partly visible) entry is disabled by the kit mover,
  // and one-entry Activity pages are briefly two partial entries mid-tween.
  const landed = () => page.evaluate(prefix => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && !i.disabled && i.key?.startsWith(prefix)
    && (prefix !== 'v2-activity-' || /^v2-activity-\d+$/.test(i.key))).sort((a, b) => a.y - b.y).map(i => i.key), prefix);
  const visible = async () => {
    await page.waitForFunction(prefix => { const k = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && !i.peeking && i.key?.startsWith(prefix)
      && (prefix !== 'v2-activity-' || /^v2-activity-\d+$/.test(i.key))); return k.length > 0 && k.every(i => !i.disabled); }, prefix, { timeout: 3000 }).catch(() => {});
    return landed();
  };
  const initial = await visible(), seen = new Set(initial);
  // The shared Home keeps its list offset local: read it as the index of the first listed entry in recency order.
  const order = feed === 'friends' ? ['sam', 'rio', 'juno', 'pax', 'lee'].map(id => `v2-friend-${id}`) : [0, 1, 2, 3, 4].map(id => `v2-activity-${id}`);
  const listedOffset = async () => { const v = await visible(); return order.indexOf(v[0]); };
  const panel = await surface('v2-community');
  // The live clip window: the authored Community windows shifted onto the live centre band (panel top − 198).
  const shift = panel.y - panel.h / 2 - 198;
  const viewports = [{ x: panel.x - 156, y: (feed === 'friends' ? 316 : 312) + shift, w: 312, h: feed === 'friends' ? 358 : 420 }];
  const movingPrefixes = feed === 'friends' ? ['v2-friend-', 'v2-join-'] : ['v2-react-', 'v2-activity-cover-', 'v2-activity-achievement-', ...[0, 1, 2, 3, 4].map(i => `v2-activity-${i}`)];
  for (const direction of ['up', 'down']) await circularArrow(`v2-${feed}-${direction}`);
  await edgeClick(`v2-${feed}-up`, v2);
  for (let n = 0; n < 10 && !(await part(`v2-${feed}-down`))?.disabled; n++) {
    const before = await visible(), start = await listedOffset();
    if (n === 0) await smoothChange(`v2-${feed}-down`, movingPrefixes, before[1] ?? before[0], 'y', 1, viewports, { fade: feed !== 'friends' });
    else await change(`v2-${feed}-down`);
    const after = await visible(); after.forEach(key => seen.add(key));
    const current = await listedOffset();
    ok(current > start && JSON.stringify(after) !== JSON.stringify(before), `${feed} Down advances offset and actual visible identities`);
    ok(JSON.stringify(after) === JSON.stringify(order.slice(current, current + initial.length)), `${feed} scroll preserves absolute identity and recency order`);
  }
  ok(seen.size > initial.length, `${feed} native scrolling reveals previously hidden entries`);
  await edgeClick(`v2-${feed}-down`, v2);
  if (feed === 'friends') ok((await part('v2-friend-lee'))?.text.includes('1 day ago'), 'last Friends page retains Lee last-online time');
  // Arrows are disabled while a tween runs; let each page land (visible() waits) before re-reading the limit.
  for (let n = 0; n < 10 && !(await part(`v2-${feed}-up`))?.disabled; n++) {
    if (n === 0) { const v = await visible(); await smoothChange(`v2-${feed}-up`, movingPrefixes, v[1] ?? v[0], 'y', -1, viewports, { fade: feed !== 'friends' }); }
    else await change(`v2-${feed}-up`);
    await visible();
  }
  ok(await listedOffset() === 0 && JSON.stringify(await visible()) === JSON.stringify(initial), `${feed} Up restores the original entries and offset`);
  return seen;
}
await change('v2-community-activity');
ok((await v2()).community === 'activity', 'native Activity tab changes selected community state');
await checkCommunityRows('activity');
// Derrick 09:11 item 5: the activity text sits below the playlist tile (which carries the playlist name).
for (const [id, expected] of [[0, 'Level up 18 → 24'], [1, 'Achievement earned'], [2, 'New High Score']]) {
  // The activity text may wrap to two centred lines; read it joined (and without a compact "Name · " prefix).
  const joined = ((await part(`v2-activity-${id}`))?.text || []).join(' ');
  const events = joined.match(/Achievement earned|New High Score|Finished playlist|Level up \d+ → \d+/g) || [];
  ok(events.length === 1 && events[0] === expected, `activity${id} draws exactly one priority event: ${expected} (${joined})`);
}
const icons = [];
for (const [type, glyph] of [['heart', '♥'], ['applause', '👏'], ['fire', '🔥']]) {
  const s = await surface(`v2-react-0-${type}`), ink = s?.ink.find(r => r.text === glyph);
  ok(!!ink && (type !== 'heart' || String(ink.color).toLowerCase() === '#ff78b0'), `${type} uses the actual approved icon/heart colour`);
  if (ink) icons.push({ width: (ink.right - ink.left) / 2, height: (ink.bottom - ink.top) / 2 });
}
ok(icons.length === 3 && icons.every(r => Math.abs(r.width - 24) <= 0.5 && Math.abs(r.height - 24) <= 0.5), `three reaction icons have equal24px actual rendered ink: ${JSON.stringify(icons)}`);
// Derrick 09:11 item 5: each entry stacks the Home playlist tile (centred), then its activity text, then the kudos row.
{
  const layout = await page.evaluate(() => {
    const ml = window.__ml, live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && !i.peeking);
    const get = key => live.find(i => i.key === key);
    const entry = get('v2-activity-0'), tile = get('v2-activity-cover-0'), card = live.find(i => /^v2-card-\d+-\d+$/.test(i.key));
    if (!entry || !tile) return null;
    const ink = window.__mlDrawnInk.get(entry.canvas) || [], s = entry.canvas.width / entry.w, top = entry.y - entry.h / 2;
    const lines = ink.filter(r => /Level up|18 → 24/.test(r.text)), event = lines.length && { top: Math.min(...lines.map(r => r.top)), bottom: Math.max(...lines.map(r => r.bottom)) }, reacts = ['heart', 'applause', 'fire'].map(t => get(`v2-react-0-${t}`));
    const tileInk = window.__mlDrawnInk.get(tile.canvas) || [], ts = tile.canvas.width / tile.w;
    return { centred: Math.abs(tile.x - entry.x) < 0.5, tileBottom: tile.y + tile.h / 2, eventTop: event && top + event.top / s, eventBottom: event && top + event.bottom / s,
      reactTop: Math.min(...reacts.map(r => r.y - r.h / 2)), reactRow: reacts.every(r => Math.abs(r.y - reacts[0].y) < 0.5),
      name: tile.playlist?.name, tileText: tileInk.map(r => r.text), nameBottomLeft: tileInk.some(r => r.text === tile.playlist?.name && r.left / ts < tile.w / 3 && r.top / ts > tile.h / 2),
      check: (window.__mlDrawnArcs.get(tile.canvas) || []).some(a => a[2] === 11), sameTile: !!card && card.h === tile.h && (window.__mlDrawnFills.get(tile.canvas) || []).includes(ml.palette.cover.fill.toLowerCase()) };
  });
  ok(!!layout && layout.centred && layout.tileBottom <= layout.eventTop && layout.eventBottom <= layout.reactTop && layout.reactRow,
    `Activity entry: centred playlist tile, then the activity text below it, then the kudos row below that: ${JSON.stringify(layout)}`);
  ok(!!layout && layout.nameBottomLeft && layout.tileText.length === 1 && layout.check && layout.sameTile,
    `Activity tile is the Home playlist tile component (name bottom-left on the dark strip, completion circle/check): ${JSON.stringify(layout && { name: layout.name, text: layout.tileText, check: layout.check, same: layout.sameTile })}`);
}
await step('v2-activity-cover-0', 'home-v2-preview'); await checkpoint();
ok(await page.evaluate(() => !!window.__ml.nav.params.id), 'Activity playlist tile opens its actual playlist preview');
await backToHome(); await change('v2-community-activity');
// Wide Activity shows one legible entry per page (VR legibility): page to Rio's achievement.
await change('v2-activity-down');
await observeAchievementFlash();
await step('v2-activity-achievement-1', 'home-v2-achievements'); await checkpoint();
ok(await page.evaluate(() => window.__ml.nav.params.achievementId === 'first-steps'), 'native achievement icon opens Achievements with the specific earned item');
await checkAchievementFlash('native Activity entry');
await checkInnerPadding('settings-achievements', ['settings-achievements-first-steps', 'settings-achievements-aero']);
await backToHome(); await change('v2-community-activity');
if (!(await part('v2-activity-up'))?.disabled) await change('v2-activity-up');
await scrollFeed('activity');
await change('v2-activity-down'); await change('v2-activity-down');
ok(((await part('v2-activity-3'))?.text || []).join(' ').includes('Finished playlist'), 'no qualifying level/achievement/highscore falls back to Finished playlist');
await change('v2-activity-up'); await change('v2-activity-up');
await change('v2-activity-down');
/** Derrick 09:11 item 3: a kudos click updates only that item in place. Native click, then the panels' live items keep
 * their ids and roots (no rebuild), nothing replays its reveal, no screen navigation, and only this reaction redraws. */
async function reactInPlace(name) {
  await settle();
  await page.evaluate(() => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing);
    window.__mlReactProbe = { items: live.map(i => ({ i, id: i.id, root: i.root, tex: i.tex })), log: window.__screenLog.length, reveals: 0 };
    const sample = () => { const p = window.__mlReactProbe; if (!p || p.done) return;
      if (p.items.some(({ i }) => i.show < 0.99 && !i.hidden && i.want === 1)) p.reveals++; requestAnimationFrame(sample); };
    requestAnimationFrame(sample);
  });
  await click(name); await settle();
  const r = await page.evaluate(name => {
    const p = window.__mlReactProbe; p.done = true;
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing);
    const same = p.items.every(({ i, id, root }) => i.alive && !i.removing && i.id === id && i.root === root) && live.length === p.items.length;
    // Decorative scroll peeks (shared screen peekMover) repaint identical art on every list paint; they are not content changes.
    const redrawn = p.items.filter(({ i, tex }) => i.tex !== tex && !i.peeking).map(({ i }) => i.key).filter(k => k !== 'v2-tooltip');
    return { same, redrawn, reveals: p.reveals, navigated: window.__screenLog.length !== p.log };
  }, name);
  ok(r.same && !r.navigated && r.reveals === 0 && r.redrawn.length === 1 && r.redrawn[0] === name,
    `${name} updates in place: Home panel items keep ids/roots, no reveal or navigation, only that reaction redraws: ${JSON.stringify(r)}`);
  await checkText(); await checkLegibility();
}
const scrolledActivity = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && !i.peeking && /^v2-activity-\d+$/.test(i.key)).sort((a, b) => a.y - b.y).at(-1)?.key);
if (!scrolledActivity) throw new Error('Scrolled Activity must expose an absolute entry identity');
const activityId = Number(scrolledActivity.split('-').at(-1)), countsBefore = structuredClone((await v2()).reactions);
await reactInPlace(`v2-react-${activityId}-heart`);
const countsAfter = (await v2()).reactions;
ok(countsAfter.every((counts, i) => Object.keys(counts).every(type => counts[type] === countsBefore[i][type] + (i === activityId && type === 'heart' ? 1 : 0)))
  && (await part(`v2-react-${activityId}-heart`))?.text.includes(String(countsBefore[activityId].heart + 1)), 'reaction after scroll updates only the visible absolute activity identity and count');
await change('v2-activity-up');
ok(await page.evaluate(key => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key); return !!i && (i.hidden || (i.peeking && i.disabled)); }, `v2-react-${activityId}-heart`),
  'reacted absolute activity leaves the visible page when scrolling up (hidden, or only a disabled scroll peek)');
await change('v2-activity-down');
ok((await part(`v2-react-${activityId}-heart`))?.text.includes(String(countsBefore[activityId].heart + 1))
  && await page.evaluate(id => window.__ml.homeV2State.reacted.has(`${id}-heart`), activityId), 'selected reaction identity/count survives native scroll away and return');
await clearControl(`v2-react-${activityId}-heart`);
await reactInPlace(`v2-react-${activityId}-heart`);
ok(JSON.stringify((await v2()).reactions) === JSON.stringify(countsBefore), 'second scrolled reaction click restores every original count');
await change('v2-activity-up');
// Scrolled entries are disabled while their tween runs (kit movingPart); wait for the landed row before clicking.
const reactionsLanded = () => page.waitForFunction(() => ['heart', 'applause', 'fire'].every(r => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === `v2-react-0-${r}`);
  return i && !i.disabled && !i.hidden && i.target && !window.__ml.menu.hands.targets.find(t => t.name === i.id)?.disabled; }), null, { timeout: 5000 }).catch(() => {});
await reactionsLanded();
for (const reaction of ['heart', 'applause', 'fire']) {
  await reactionsLanded();
  const name = `v2-react-0-${reaction}`, before = await part(name), count = (await v2()).reactions[0][reaction];
  await reactInPlace(name);
  const after = await part(name);
  ok((await v2()).reactions[0][reaction] === count + 1 && after?.text.includes(String(count + 1)) && await page.evaluate(key => window.__ml.homeV2State.reacted.has(key), `0-${reaction}`), `${reaction} increments its actual drawn count and selection`);
  await reactInPlace(name);
  ok((await v2()).reactions[0][reaction] === count && JSON.stringify((await part(name))?.text) === JSON.stringify(before?.text), `${reaction} second click restores count and drawing`);
}
// Derrick 09:11 item 4: kit hover labels on the kudos buttons.
for (const [reaction, tip] of [['heart', 'Love this!'], ['applause', 'Bravo!'], ['fire', "That's Fire!"]]) { await reactionsLanded(); await hoverTooltip(`v2-react-0-${reaction}`, tip, 'v2-activity-0'); }
await change('v2-community-friends');
ok((await v2()).community === 'friends', 'native Friends tab restores friends list');
await checkCommunityRows('friends');
for (const friend of ['sam', 'rio']) {
  ok((await part(`v2-join-${friend}`))?.interactive, `online ${friend} has actionable JOIN`);
  const row = await surface(`v2-friend-${friend}`), join = await surface(`v2-join-${friend}`);
  ok(!!row && !!join && Math.abs(row.y - join.y) <= 0.5, `${friend} JOIN is vertically centred on its actual athlete row`);
}
ok(await part('v2-join-juno') === null, 'offline Juno has no JOIN');
const friendRows = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && !i.peeking && i.key?.startsWith('v2-friend-')).sort((a, b) => a.y - b.y).map(i => i.key));
ok(friendRows[0] === 'v2-friend-sam' && friendRows[1] === 'v2-friend-rio', 'friends initially render online entries first');
const seenFriends = await scrollFeed('friends');
ok(['sam', 'rio', 'juno', 'pax', 'lee'].every(id => seenFriends.has(`v2-friend-${id}`)), 'native Friends scrolling exposes every expected identity');
await change('v2-friends-down');
const offlineText = await liveText();
ok(offlineText.includes('1h ago'), 'scrolled offline friends retain actual last-online times');
await change('v2-friends-up');
const online = await part('v2-join-sam');
if (!online?.interactive) throw new Error('Ready fixture must expose online Sam JOIN');
await click('v2-join-sam'); await checkpoint();
ok((await liveText()).includes('COMING SOON'), 'online friend JOIN opens construction-hat Lobby');
await backToHome();
await demoAction('v2-friends-offline'); await checkpoint();
ok((await v2()).friends === 'offline' && await part('v2-join-sam') === null && await part('v2-join-rio') === null, 'native Demo all-offline state removes every online JOIN');
await demoAction('v2-friends-empty'); await checkpoint();
ok((await part('v2-friends-empty'))?.text.join(' ').includes('Find your workout crew'), 'empty friends state draws its own invitation');
ok(await page.evaluate(() => {
  const live = key => [...window.__ml.kit.items].find(i => i.key === key && i.alive && !i.removing);
  const invitation = live('v2-friends-empty'), panel = live('v2-community');
  return !!invitation && !!panel && Number.isFinite(invitation.depth) && invitation.depth < panel.depth;
}), 'empty Friends invitation is in front of its depth-tested parent, never coplanar in stereo');
await demoAction('v2-friends-mixed'); await checkpoint();
for (const panel of ['search', 'library', 'lobby', 'settings']) {
  // All seven sections sit in the bottom nav (Quest 3 review item 16); More is only the phone overflow.
  await openNavSection(panel); await checkpoint();
  ok(await screen() !== 'home-v2' || (await v2()).panel === panel, `${panel} native navigation changes screen or selected panel`);
  if (panel === 'lobby') ok((await liveText()).includes('COMING SOON'), 'Lobby displays its reusable Coming Soon state');
  if (panel === 'library') ok(await part('v2-stats') === null && await part('v2-community') === null, 'Library omits Home-only statistics and community sidebars');
  if (panel === 'settings') {
    await step('v2-settings-weekly', 'weekly-goal'); await change('weekly-goal-4');
    ok(await part('weekly-goal-save') === null && await page.evaluate(() => window.__ml.weeklyGoalState.days === 4), 'Settings goal commits immediately without Save');
    await returnToSettings();
    await step('v2-settings-weekly', 'weekly-goal'); await change('weekly-goal-7'); await stepSettings('home-v2');
    ok((await v2()).panel === 'settings' && await page.evaluate(() => window.__ml.weeklyGoalState.days === 7), 'shared Settings retains the changed goal and restores Settings origin');
    await step('v2-settings-camera', 'setup-webcam');
    ok((await part('setup-camera-action'))?.interactive && (await part('setup-camera-action'))?.label === 'Allow camera', 'Settings camera retains permission before framing');
    ok(await part('ob-tracker') === null && await part('ob-next') === null && Boolean(await part('v2-nav-settings')), 'Settings camera re-entry keeps the Home shared bars, not the first-run tracker');
    await step('setup-camera-action', 'setup-webcam');
    ok(!(await part('camera-framing-help')) && !/Upper body only|nose\/head/.test(await liveText()), 'Home v2 Settings camera: no framing help text or Upper body subtext (Derrick 17:13)');
    await stepSettings('home-v2');
    ok((await v2()).panel === 'settings', 'shared Settings returns from camera framing without bypassing its permission guard');
  }
  await backToHome();
}
await change('v2-nav-home');
ok((await v2()).panel === 'home', 'native Home navigation selects Home');
await navSettings();
await step('v2-settings-weekly', 'weekly-goal');
await change('weekly-goal-5');
ok(await page.evaluate(() => window.__ml.nav.params.days === 5 && window.__ml.weeklyGoalState.days === 5 &&
  [...window.__ml.kit.items].some(i => i.alive && !i.hidden && !i.removing && i.key === 'weekly-goal-5' && i.accent)) &&
  await part('weekly-goal-save') === null, 'five days highlights and commits on choice without a Save button');
await returnToSettings();
ok((await v2()).panel === 'settings', 'weekly goal returns to Settings rather than statistics');
await step('v2-settings-weekly', 'weekly-goal');
ok(await page.evaluate(() => window.__ml.nav.params.days === 5), 'reopening Settings retains five days');
await change('weekly-goal-2'); await stepSettings('home-v2');
ok((await v2()).panel === 'settings' && await page.evaluate(() => window.__ml.weeklyGoalState.days === 2), 'shared Settings retains the last weekly choice');
await change('v2-nav-home');
// Hover is genuine input; the same shared tooltip serves Points and Search.
ok((await part('v2-points'))?.text.includes('12K'), 'compact points retain12K before hover');
await hoverTooltip('v2-points', '12,345 points', 'v2-stats');
// Derrick Dec 8 item 3: each tile's strip shows the playlist NAME only (no creator icon/name) over bright artwork.
{
  const tiles = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && !i.disabled && /^v2-card-\d+-\d+$/.test(i.key)).map(i => {
    const c = i.canvas, d = c.getContext('2d').getImageData(0, 0, c.width, Math.floor(c.height * 0.45)).data, s = c.width / i.w;
    const lum = []; // relative luminance of the artwork band above the strip, left of the progress badge
    for (let y = 4 * s; y < c.height * 0.45; y += 3) for (let x = 6 * s; x < c.width - 50 * s; x += 3) { const k = (Math.floor(y) * c.width + Math.floor(x)) * 4; lum.push((0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]) / 255); }
    const ink = window.__mlDrawnInk.get(c) || [];
    return { key: i.key, name: i.playlist?.name, owner: i.playlist?.owner, aspect: i.w / i.h, text: ink.map(r => r.text),
      strip: ink.every(r => r.top / s >= i.h - Math.max(44, window.__ml.kit.metrics.TEXT_MIN * 2 + 8) - 0.5), bright: lum.reduce((a, b) => a + b, 0) / lum.length };
  }));
  ok(tiles.length >= 6 && tiles.every(t => t.text.length === 1 && t.text[0].replace(/…$/, '') && t.name.startsWith(t.text[0].replace(/…$/, '')) && !t.text.includes(t.owner) && t.strip),
    `every Home tile's bottom strip shows only its playlist name (no creator icon or name): ${JSON.stringify(tiles.slice(0, 4).map(t => [t.key, t.text, t.owner]))}`);
  ok(tiles.every(t => t.aspect <= 1.75 && t.bright > 0.2), `Home tiles are squarer (w/h <= 1.75) with undimmed artwork above the strip: ${JSON.stringify(tiles.map(t => [t.key, +t.aspect.toFixed(2), +t.bright.toFixed(2)]).slice(0, 6))}`);
}
// Derrick Dec 8 item 8: genuine pointer hover over a tile shows the playlist card (name, count and total length, song rows
// with lengths, '# more songs' when long) in the kit tooltip colours, wholly inside the visible frame; leave hides it.
async function checkPlaylistHover(label, key) {
  const point = await projected(key);
  ok(!!point, `${label}: hover tile ${key} is projected`);
  if (!point) return;
  await page.mouse.move(point.x, point.y);
  await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'v2-playlist-card' && !i.hidden
    && i.mats.length && i.mats.every(m => (m.getParameter('uAlpha')?.data ?? 0) > 0.9)), null, { timeout: 3000 }).catch(() => {});
  const r = await page.evaluate(key => {
    const ml = window.__ml, it = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-playlist-card');
    const src = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === key), p = src?.playlist;
    if (!it || !p) return null;
    const cam = ml.menu.context.camera.camera, half = Math.tan(cam.fov * Math.PI / 360) / ml.menu.context.pxAt(1), k = innerHeight / 2 / half;
    const sx = v => innerWidth / 2 + (v - 800) * k, sy = v => innerHeight / 2 + (v - 500) * k;
    const rect = { l: sx(it.x - it.w / 2), r: sx(it.x + it.w / 2), t: sy(it.y - it.h / 2), b: sy(it.y + it.h / 2) };
    const tile = { l: sx(src.x - src.w / 2), r: sx(src.x + src.w / 2), t: sy(src.y - src.h / 2), b: sy(src.y + src.h / 2) };
    const pn = src.hoverPanel, panel = pn && { l: sx(pn.x - pn.w / 2), r: sx(pn.x + pn.w / 2), t: sy(pn.y - pn.h / 2), b: sy(pn.y + pn.h / 2), key: pn.key };
    // The shared Home tile carries its HomePlaylist record; the host formats hover.summary from the fixture songs.
    const songs = p.hover?.songs ?? [];
    return { hidden: it.hidden, target: Boolean(it.target), text: window.__mlDrawnText.get(it.canvas) || [], fills: window.__mlDrawnFills.get(it.canvas) || [],
      tipFill: ml.palette.tooltipFill.replace(/\s/g, '').toLowerCase(), name: p.name, songs: songs.map(s => [s.title, s.length]),
      length: p.hover?.summary, rect, tile, panel, W: innerWidth, H: innerHeight };
  }, key);
  const shown = r && r.text.filter(t => r.songs.some(([title]) => title.startsWith(t.replace(/…$/, '')) && t.length > 1));
  const more = r?.text.find(t => / more songs$/.test(t));
  ok(!!r && !r.hidden && !r.target && r.text[0] === r.name && r.text[1] === r.length && r.fills.includes(r.tipFill)
    && shown.length >= 2 && r.songs.slice(0, shown.length).every(([, len]) => r.text.includes(len))
    && (r.songs.length > shown.length ? more === `${r.songs.length - shown.length} more songs` : !more),
  `${label}: hover card shows name, songs + total length, song rows with lengths${r?.songs.length > (shown?.length ?? 0) ? ' and the # more songs row' : ''}: ${JSON.stringify(r && { text: r.text, length: r.length })}`);
  // Producer rule (kit f52f191, critic r2 'hover card over Friends'): the card stays inside the visible frame and inside
  // the hovered tile's own panel (Workouts), never over a neighbouring panel, AND it must not cover the hovered tile itself
  // (Lead 92 08:29: self-cover is a finding, not approved).
  const cover = r && Math.max(0, Math.min(r.rect.r, r.tile.r) - Math.max(r.rect.l, r.tile.l)) * Math.max(0, Math.min(r.rect.b, r.tile.b) - Math.max(r.rect.t, r.tile.t));
  ok(!!r && !!r.panel && r.rect.l >= -0.5 && r.rect.t >= -0.5 && r.rect.r <= r.W + 0.5 && r.rect.b <= r.H + 0.5
    && r.rect.l >= r.panel.l - 0.5 && r.rect.r <= r.panel.r + 0.5 && r.rect.t >= r.panel.t - 0.5 && r.rect.b <= r.panel.b + 0.5 && cover < 1,
  `${label}: hover card stays inside the visible frame and its tile's own panel, without covering the hovered tile: ${JSON.stringify(r && { card: r.rect, panel: r.panel, tile: r.tile, W: r.W, H: r.H })}`);
  await page.mouse.move(-10, -10); await settle();
  ok((await part('v2-playlist-card'))?.hidden === true, `${label}: hover card hides after native pointer leave`);
}
await checkPlaylistHover('1600x1000', 'v2-card-1-1');
// Kit pin 8c93bfb scrollViewport: a hidden neighbour peeks past the row/list INPUT window (actual painted pixels beyond
// it, faded toward the outer edge), only at edges with more content, while every part not wholly inside the input
// window keeps its native target disabled (movingPart partial/busy rule). Rows, Friends and Activity.
async function checkHomeMaskMotion35() {
  await setupV2(); await settle();
  for (const input of ['wheel', 'chevron']) {
    await page.evaluate(() => {
      const ml = window.__ml, row = () => [...ml.kit.items].filter(i => i.alive && !i.removing && /^v2-card-0-[0-8]$/.test(i.key ?? ''));
      const previous = new Map(row().map(i => [i.id, i.x]));
      const p = window.__mlHomeMotionProbe = { active: true, movingFrames: 0, movingPartialFrames: 0, busyFrames: 0, checks: 0, partialChecks: 0, bad: [], lastMovedAt: 0, movingNow: false };
      const tick = () => {
        if (!p.active) return;
        const items = row(), moved = items.some(i => Math.abs(i.x - previous.get(i.id)) > .001);
        items.forEach(i => previous.set(i.id, i.x));
        // Public native arrow registrations identify the actual busy interval, not a private tween API.
        const arrows = ['v2-carousel-prev', 'v2-carousel-next'].map(key => [...ml.kit.items].find(i => i.alive && !i.removing && i.key === key))
          .map(i => i && ml.menu.hands.targets.find(t => t.name === i.id));
        const busy = arrows.every(t => t && t.disabled === true);
        p.movingNow = moved;
        if (moved) { p.movingFrames++; p.lastMovedAt = performance.now(); }
        if (busy) p.busyFrames++;
        let movingPartial = false;
        if (moved || busy) for (const i of items.filter(i => !i.hidden && i.root.enabled && i.show > 0 && i.scrollViewports?.some(v =>
          i.x + i.w / 2 > v.x && i.x - i.w / 2 < v.x + v.w && i.y + i.h / 2 > v.y && i.y - i.h / 2 < v.y + v.h))) {
          p.checks++;
          const partial = !i.inputViewports?.some(v => i.x - i.w / 2 >= v.x - .01 && i.x + i.w / 2 <= v.x + v.w + .01 && i.y - i.h / 2 >= v.y - .01 && i.y + i.h / 2 <= v.y + v.h + .01);
          if (partial) { p.partialChecks++; if (moved) movingPartial = true; }
          // Read only this frame's CURRENT native canvas; natural mask clipping is allowed.
          const texts = window.__mlDrawnText.get(i.canvas) ?? [], arcs = window.__mlDrawnArcs.get(i.canvas) ?? [], name = i.playlist?.name;
          const cover = typeof name === 'string' && name.length > 0 && !texts.length && !!i.playlist.artwork &&
            (window.__mlDrawnImages.get(i.canvas) ?? []).some(r => r.image === i.playlist.artwork);
          const badge = [15, 11].every(radius => arcs.some(a => Math.abs(a[2] - radius) < .01 && Math.abs(a[4] - a[3] - Math.PI * 2) < .01));
          const target = ml.menu.hands.targets.find(t => t.name === i.id), partDisabled = Boolean(i.disabled), nativeDisabled = Boolean(target?.disabled);
          // C4 Dec10 20:04: final-position delta is still paint-checked, but ready/inside targets may activate.
          const needsDisabled = partial || busy;
          if ((!cover || !badge || (needsDisabled && (!partDisabled || !nativeDisabled))) && p.bad.length < 20)
            p.bad.push({ key: i.key, name, texts, cover, badge, partial, moved, busy, partDisabled, nativeDisabled });
        }
        if (movingPartial) p.movingPartialFrames++;
        requestAnimationFrame(tick);
      };
      tick();
    });
    try {
      if (input === 'wheel') {
        const point = await centeredHomeCard();
        await page.mouse.move(point.cx, point.cy); await page.mouse.wheel(240, 0);
      } else await click('v2-carousel-next');
      await page.waitForFunction(() => window.__mlHomeMotionProbe.movingFrames > 0, null, { polling: 'raf', timeout: 5000 }).catch(() => false);
      // Optional single representative moving image; settled/partial/input anchors are already proven separately.
      if (input === 'wheel' && await page.evaluate(() => window.__mlHomeMotionProbe.movingNow)) {
        mkdirSync(shotsOut, { recursive: true });
        await page.screenshot({ path: join(shotsOut, 'preview35-home-moving.png') });
      }
      await page.mouse.move(-10, -10);
      const idle = await page.waitForFunction(() => {
        const ml = window.__ml, p = window.__mlHomeMotionProbe;
        return p.lastMovedAt > 0 && performance.now() - p.lastMovedAt > 120 && !ml.scrollBusy?.() && [...ml.kit.items].some(i => i.alive && !i.removing && /^v2-carousel-(prev|next)$/.test(i.key ?? '')
          && !i.disabled && ml.menu.hands.targets.some(t => t.name === i.id && !t.disabled));
      }, null, { timeout: 10000 }).then(() => true).catch(() => false);
      const result = await page.evaluate(() => { const p = window.__mlHomeMotionProbe; p.active = false;
        return { movingFrames: p.movingFrames, movingPartialFrames: p.movingPartialFrames, busyFrames: p.busyFrames, checks: p.checks, partialChecks: p.partialChecks, bad: p.bad }; });
      ok(idle && result.movingFrames >= 2 && result.movingPartialFrames >= 2 && result.busyFrames > 0 && result.checks > 0 && result.partialChecks > 0 && result.bad.length === 0,
        `Home ${input}: EVERY position-changing/busy CURRENT canvas retains unlabeled playlist artwork and completion arcs; partial/public-busy targets disabled, including paint on the final ready frame: ${JSON.stringify(result)}`);
    } finally { await page.evaluate(() => { window.__mlHomeMotionProbe.active = false; }); }
  }
}
async function checkScrollPeek(label, prefix, axis) {
  const r = await page.evaluate(({ prefix, axis }) => {
    const ml = window.__ml, rects = ml.menu.hands.targetsOnScreen();
    const parts = [...ml.kit.items].filter(i => i.alive && !i.removing && i.key?.startsWith(prefix) && i.inputViewports);
    if (!parts.length) return null;
    const carousel = prefix === 'v2-card-';
    const out = { peeking: [], partialLive: [], inside: 0, peek: parts[0].peek, carousel };
    if (carousel) {
      const hero = [...ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === 'v2-hero');
      const center = parts.find(i => !i.hidden && Math.abs(i.x - i.inputViewports[0].x - i.inputViewports[0].w / 2) < .01)?.playlist;
      out.caption = !!center?.name && hero?.playlist?.id === center.id &&
        (window.__mlDrawnText.get(hero?.canvas) ?? []).join(' ') === `${center.name} ● ${center.minutes} min`;
    }
    for (const i of parts.filter(i => !i.hidden && i.root.enabled)) {
      const v = i.inputViewports.find(v => axis === 'x' ? Math.abs(i.y - (v.y + v.h / 2)) < v.h / 2 : Math.abs(i.x - (v.x + v.w / 2)) < v.w / 2);
      if (!v) continue;
      const l = i.x - i.w / 2, t = i.y - i.h / 2, inside = l >= v.x - 0.01 && l + i.w <= v.x + v.w + 0.01 && t >= v.y - 0.01 && t + i.h <= v.y + v.h + 0.01;
      if (inside) { out.inside++; continue; }
      const native = ml.menu.hands.targets.find(t => t.name === i.id);
      if (carousel ? !i.disabled || !native?.disabled : i.target && !i.disabled && rects[i.id] && !native?.disabled) out.partialLive.push(i.key);
      // Both Home and Activity fade beyond the input window.
      const c = i.canvas, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = c.width / i.w;
      // C4 Dec10 20:26: choose boundary AND outward direction from the same clipped side.
      const towardEnd = axis === 'x' ? i.x > v.x + v.w / 2 : i.y > v.y + v.h / 2;
      const edge = axis === 'x' ? (towardEnd ? v.x + v.w : v.x) : (towardEnd ? v.y + v.h : v.y), sign = towardEnd ? 1 : -1;
      const geometry = { x: i.x, y: i.y, w: i.w, h: i.h, plateSize: i.plateSize, canvas: [c.width, c.height], viewport: { ...v }, side: towardEnd ? 'end' : 'start', edge, sign, scale: s, outerDesign: edge + sign * Math.ceil(i.peek), outerCanvasPixel: Math.floor((edge + sign * Math.ceil(i.peek) - (axis === 'x' ? l : t)) * s), firstPart: parts[0] && { key: parts[0].key, x: parts[0].x, y: parts[0].y, w: parts[0].w, h: parts[0].h } };
      // Every design px across the peek band (the first CARD_GAP/row gap is empty spacing before the neighbour's ink).
      const alpha = Array.from({ length: Math.ceil(out.peek) }, (_, n) => carousel ? Math.min(n + .5, out.peek - .01) : n + 1).map(dist => {
        let max = 0;
        for (let k = 0.1; k < 0.9; k += 0.05) {
          const px = axis === 'x' ? edge + sign * dist - l : i.w * k, py = axis === 'y' ? edge + sign * dist - t : i.h * k;
          if (px < 0 || py < 0 || px >= i.w || py >= i.h) continue;
          max = Math.max(max, d[(Math.floor(py * s) * c.width + Math.floor(px * s)) * 4 + 3]);
        }
        return max;
      });
      // Native kit.redraw -> makeCanvas allocates a NEW canvas per paint (kit.js:29–35,517–560).
      // These WeakMap lookups use i.canvas, not the part: old full-card paint records have a different key.
      // Artwork and badge draws can be naturally clipped; alpha separately proves mask/fade.
      const homeCover = carousel && !!i.playlist?.artwork && !(window.__mlDrawnText.get(c) ?? []).length &&
        (window.__mlDrawnImages.get(c) ?? []).some(r => r.image === i.playlist.artwork);
      const arcs = window.__mlDrawnArcs.get(c) ?? [];
      const homeBadge = [15, 11].every(radius => arcs.some(a => Math.abs(a[2] - radius) < .01 && Math.abs(a[4] - a[3] - Math.PI * 2) < .01));
      out.peeking.push({ key: i.key, alpha, homeCover, homeBadge, geometry });
    }
    return out;
  }, { prefix, axis });
  // Visible: some painted ink inside the peek band. Faded: the outermost pixel is weaker than the band's strongest.
  const shown = r?.peeking.filter(p => Math.max(...p.alpha) > 8) ?? [];
  ok(!!r && r.peek > 0 && (r.carousel ? r.inside === 3 && shown.length === 2 && new Set(shown.map(p => p.geometry.side)).size === 2 : r.inside > 0 && shown.length > 0) && shown.every(p => p.alpha.at(-1) < Math.max(...p.alpha)),
    `${label}: hidden content visibly peeks (${r?.peek}px band) past the input window with a fade toward the outer edge: ${JSON.stringify(r && { peek: r.peek, inside: r.inside, peeking: r.peeking.slice(0, 3).map(p => ({ key: p.key, max: Math.max(...p.alpha), outer: p.alpha.at(-1), geometry: p.geometry, allSamples: p.alpha })) })}`);
  ok(!!r && r.partialLive.length === 0, `${label}: every peeking/partial item keeps its native target disabled: ${JSON.stringify(r?.partialLive)}`);
  if (/^v2-card-/.test(prefix)) ok(r?.caption && shown.length === 2 && shown.every(p => p.homeCover && p.homeBadge),
    `${label}: fresh current native paint emits selected Hero caption (${r?.caption}), unlabeled covers and completion badges: ${JSON.stringify(shown.map(({ key, homeCover, homeBadge }) => ({ key, homeCover, homeBadge })))}`);
}
await checkHomeMaskMotion35();
await checkScrollPeek('1600x1000 For You row', 'v2-card-', 'x');
// Kit f52f191: Friends ends on a complete card with no decorative peek (critic r2 'Friends partial card').
await change('v2-community-friends');
ok(await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && i.key?.startsWith('v2-friend-') && i.inputViewports).every(i => !i.peek && !i.peeking)),
  '1600x1000 Friends: the list ends on whole cards (no partial peek)');
await change('v2-community-activity'); await checkScrollPeek('1600x1000 Activity', 'v2-activity-', 'y');
await change('v2-community-friends');
// Kit pin 8c93bfb header tooltips: each top-bar hover label opens BELOW the top bar, fully inside the visible frame.
async function checkTopTips(label) {
  const tips = { 'v2-top-bar': 'Personal Settings', 'v2-utility-mode': 'Fullscreen', 'v2-utility-calibrate': 'Calibrate', 'v2-utility-sound': 'Volume' };
  const seen = [];
  for (const [key, expected] of Object.entries(tips)) {
    const point = await projected(key);
    if (!point) { seen.push({ key, missing: true }); continue; }
    await page.mouse.move(point.x, point.y);
    await page.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'v2-tooltip' && !i.hidden
      && i.mats.length && i.mats.every(m => (m.getParameter('uAlpha')?.data ?? 0) > 0.9)), null, { timeout: 3000 }).catch(() => {});
    seen.push(await page.evaluate(({ key, expected }) => {
      const ml = window.__ml, tip = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-tooltip');
      const bar = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-header-bg');
      const box = it => { const p = ml.menu.designProject(it.root.getPosition()), s = it.root.getLocalScale().x / it.px;
        return { l: p.x - it.w * s / 2, r: p.x + it.w * s / 2, t: p.y - (it.h ?? it.w) * s / 2, b: p.y + (it.h ?? it.w) * s / 2 }; };
      const cam = ml.menu.context.camera.camera, half = Math.tan(cam.fov * Math.PI / 360) / ml.menu.context.pxAt(1), hx = half * innerWidth / innerHeight;
      const t = box(tip), b = box(bar);
      const src = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === key), sb = box(src);
      // The kit fit (8c93bfb) prefers above its source, then below: in the top bar there is no room above, so each label
      // opens below its own source (and below the bar's centre line); barOverlap reports how far it overlaps the bar's lower rim.
      return { key, text: (window.__mlDrawnText.get(tip.canvas) || []).join(' '), expected, hidden: tip.hidden, below: (t.t + t.b) / 2 > sb.b && t.t > (b.t + b.b) / 2,
        barOverlap: Math.max(0, Math.round(b.b - t.t)),
        inside: t.l >= 800 - hx - 0.5 && t.r <= 800 + hx + 0.5 && t.t >= 500 - half - 0.5 && t.b <= 500 + half + 0.5, tip: t, bar: b.b };
    }, { key, expected }));
    await page.mouse.move(-10, -10); await settle();
  }
  ok(seen.every(r => !r.missing && !r.hidden && r.text === r.expected && r.below && r.inside),
    `${label}: header tooltips (Personal Settings, Fullscreen, Calibrate, Volume) open below their top-bar source, fully inside the visible frame: ${JSON.stringify(seen.map(r => [r.key, r.text, r.below, r.inside, `barOverlap ${r.barOverlap}`]))}`);
}
await checkTopTips('1600x1000');
// Kit pin 8c93bfb nav order (desktop: all seven, no More).
// Derrick nav rule in Home: all seven sections, no More, Settings last.
const homeNavOk = keys => keys.length === 7 && !keys.includes('more') && keys.at(-1) === 'settings' && new Set(keys).size === 7;
ok(homeNavOk(await navItemKeys()), `1600x1000 Home nav shows all seven sections with Settings last: ${JSON.stringify(await navItemKeys())}`);
// Derrick Dec 8 item 2: a wider window shows MORE playlists per row (live resize, no navigation), not bigger margins.
{
  const columnsAt = async ([width, height]) => {
    await page.setViewportSize({ width, height }); await page.waitForTimeout(700); await settle();
    // Kit pin 8c93bfb: DRAWN outline-to-outline gaps (native rims included, from the rendered meshes) between the three
    // Home panels equal the drawn gap from the centre panels to the header and footer bars.
    const f = await layoutFacts(page), rim = key => f.panels.find(p => p.key === key);
    const [S, W, C] = ['v2-stats', 'v2-workouts', 'v2-community'].map(rim);
    const outline = S && W && C && f.header && f.footer ? { between: [W.left - S.right, C.left - W.right].map(v => +v.toFixed(2)),
      bars: [W.rimTop - f.header.rimBottom, f.footer.rimTop - W.rimBottom].map(v => +v.toFixed(2)) } : null;
    return page.evaluate(outline => {
      const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
      const w = live.find(i => i.key === 'v2-workouts'), s = live.find(i => i.key === 'v2-stats'), c = live.find(i => i.key === 'v2-community');
      const l = window.__ml.kit.layout;
      // The live row window and tile size (shared Home: the column count is what fits the row's input window at the
      // minimum tile width, max(1.3 x tile height, 9 x TEXT_MIN), TARGET_GAP apart).
      const card = live.find(i => /^v2-card-0-\d+$/.test(i.key) && i.inputViewports), m = window.__ml.kit.metrics;
      const fit = card && (() => { const viewW = card.inputViewports[0].w, gap = m.TARGET_GAP, minW = Math.max(card.h * 1.3, m.TEXT_MIN * 9);
        // Full whole-tile capacity with the kit's 0.5 design-px rounding (kit d36f8341): 1920 fits 4 x 162 + 3 x 16 = 696
        // in its 695.8 row window, so it shows FOUR.
        return { viewW: +viewW.toFixed(1), minW, expected: Math.max(1, Math.floor((viewW + gap + 0.5) / (minW + gap))) }; })();
      // Face-to-face gaps between the three panels (kit columns: layout.columnGutter = the bars' visible gap plus both rims).
      return { columns: w?.columns, fit, visible: live.filter(i => /^v2-card-0-/.test(i.key) && !i.disabled).length, workoutsW: w?.w,
        gaps: s && w && c ? [w.x - w.w / 2 - (s.x + s.w / 2), c.x - c.w / 2 - (w.x + w.w / 2)].map(v => +v.toFixed(2)) : null, gutter: l.columnGutter,
        margin: s && c ? +((l.width - (c.x + c.w / 2 - (s.x - s.w / 2))) / 2).toFixed(2) : null, inset: l.inset, outline };
    }, outline);
  };
  const sizes = [[1280, 800], [1600, 1000], [1920, 1080], [2560, 1080]], seen = [];
  for (const vp of sizes) { seen.push({ vp: vp.join('x'), ...await columnsAt(vp) }); await rebaseSharedBars();
    if (vp[0] !== 1600) { await checkPlaylistHover(vp.join('x'), vp[0] >= 1920 ? 'v2-card-1-2' : 'v2-card-1-1'); await checkTopTips(vp.join('x'));
      ok(homeNavOk(await navItemKeys()), `${vp.join('x')} Home nav shows all seven sections with Settings last: ${JSON.stringify(await navItemKeys())}`); } }
  const n = seen.map(r => r.columns);
  // Each size shows exactly the tiles its live row window fits (no fixed per-size count; kit f52f191 widened the peek
  // reserve), the count never shrinks as the window widens, and the widest frame shows more than the 1600 design frame.
  ok(seen.every(r => r.visible === r.columns && r.fit && r.columns === r.fit.expected && r.margin !== null && Math.abs(r.margin - r.inset) < 0.5)
    && n[0] <= n[1] && n[1] < n[2] && n[2] < n[3] && n[2] === 4,
    `Home columns fill each row to its whole-tile capacity 1280→1600→1920 (4)→2560 (more on each wider frame); the panel set spans the frame to its inset, not big side margins: ${JSON.stringify(seen)}`);
  ok(seen.every(r => r.gaps && r.gaps.every(g => Math.abs(g - r.gutter) < 0.5)),
    `Home panel gaps equal the kit layout.columnGutter (the bars' visible gap) at every width: ${JSON.stringify(seen.map(r => [r.vp, r.gaps, r.gutter]))}`);
  ok(seen.every(r => r.outline && r.outline.between.every(g => r.outline.bars.every(b => Math.abs(g - b) <= 1))),
    `flat Home: drawn panel outline-to-outline gaps equal the drawn panel-to-bar gaps (header and footer) at every width: ${JSON.stringify(seen.map(r => [r.vp, r.outline]))}`);
  await page.setViewportSize({ width: 1600, height: 1000 }); await page.waitForTimeout(500); await rebaseSharedBars(); await setupV2();
}
ok(await part('v2-points-full') === null, 'superseded points-only full-value plate is absent');
const messages = [];
for (const feed of ['loading', 'empty', 'error']) {
  await demoAction(`v2-feed-${feed}`); await checkpoint();
  ok((await v2()).feed === feed && (await cards(0)).length === 0, `${feed} does not fabricate ready workout cards`);
  messages.push((await part('v2-feed-state'))?.text.join(' '));
}
ok(messages.every(Boolean) && new Set(messages).size === 3, 'loading, empty and error draw distinct visible states');
await change('v2-retry');
ok((await v2()).feed === 'ready' && (await cards(0)).length >= 2, 'native Retry restores ready cards');
await demoAction('v2-two-rows'); await checkpoint();
await checkFrozenRowArrows(false, true);
ok((await v2()).view === 'two-rows', 'native Demo selects the two-row comparison');
const firstRows = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.key?.startsWith('v2-card-')).map(i => i.key).sort());
const verticalViewports = [{ x: 531.5, y: 270, w: 537, h: 170 }, { x: 531.5, y: 560, w: 537, h: 170 }];
await smoothChange('v2-rows-down', ['v2-card-'], 'v2-card-1-1', 'y', 1, verticalViewports);
const lowerRows = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.key?.startsWith('v2-card-')).map(i => i.key).sort());
ok(JSON.stringify(firstRows) !== JSON.stringify(lowerRows), 'two-row Down scrolls to different visible category rows');
await smoothChange('v2-rows-up', ['v2-card-'], 'v2-card-1-1', 'y', -1, verticalViewports);
ok(JSON.stringify(firstRows) === await page.evaluate(() => JSON.stringify([...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.key?.startsWith('v2-card-')).map(i => i.key).sort())), 'two-row Up restores the initial rows');
// Common mobile panel switcher (src/v2-common.js panelSwitcher): header, switcher section,
// the single selected centre panel and footer have three equal measured gaps on a phone.
async function narrowSections(keys) {
  return page.evaluate(keys => {
    const { kit, menu } = window.__ml, ctx = menu.context;
    const rects = keys.map(key => {
      const i = [...kit.items].find(i => i.key === key && i.alive && !i.removing && !i.hidden && i.root.enabled);
      if (!i) return null;
      // Measure the actual rendered plate transform, not authored section y/h.
      const depth = i.depth ?? 1.75, origin = ctx.worldAt(800, 500, depth);
      const dx = ctx.worldAt(801, 500, depth).sub(origin), dy = ctx.worldAt(800, 501, depth).sub(origin);
      const xx = dx.dot(dx), xy = dx.dot(dy), yy = dy.dot(dy), det = xx * yy - xy * xy;
      const matrix = i.plate.getWorldTransform();
      const corners = [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]].map(([x, y]) => {
        const world = matrix.transformPoint(new kit.pc.Vec3(x, y, 0));
        const screen = ctx.camera.camera.worldToScreen(world);
        const offset = world.clone().sub(origin), alongX = offset.dot(dx), alongY = offset.dot(dy);
        return { x: 800 + (alongX * yy - alongY * xy) / det,
          y: 500 + (alongY * xx - alongX * xy) / det, screenX: screen.x, screenY: screen.y };
      });
      return { key, left: Math.min(...corners.map(p => p.x)), right: Math.max(...corners.map(p => p.x)),
        top: Math.min(...corners.map(p => p.y)), bottom: Math.max(...corners.map(p => p.y)),
        // worldToScreen returns CSS pixels of the canvas element.
        onscreen: corners.every(p => { const c = document.getElementById('c'); return p.screenX >= -1 && p.screenX <= c.clientWidth + 1 && p.screenY >= -1 && p.screenY <= c.clientHeight + 1; }) };
    });
    return { rects, gaps: rects.every(Boolean) ? rects.slice(1).map((r, n) => r.top - rects[n].bottom) : [] };
  }, keys);
}
async function checkNarrowSections(label, keys, screenName) {
  const sections = await narrowSections(keys), gap = await page.evaluate(() => window.__ml.kit.layout.gap);
  // The kit MOBILE layout spaces header, switcher, panel and footer by its own gap (kit.layout.gap: 16 on phones).
  ok(sections.rects.every(Boolean) && sections.gaps.length === 3
    && sections.gaps.every(g => Number.isFinite(g) && g >= gap - 1 && Math.abs(g - sections.gaps[0]) <= 1),
  `390x844 ${label} actual rendered ${screenName} sections have three equal gaps within1px, each >= the kit layout gap (${gap}) with no overlap: ${JSON.stringify(sections)}`);
  ok(sections.rects.every(r => r?.onscreen), `390x844 ${label} all four separated ${screenName} sections remain inside the actual phone viewport`);
}
/** Live switcher tabs and centre panels: exactly one tab per panel, one panel built. */
const switcherState = id => page.evaluate(id => {
  const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
  return { section: live.some(i => i.key === `${id}-tabs-bg`), tabs: live.filter(i => i.switcherTab).map(i => i.key),
    anySection: live.filter(i => /-tabs-bg$/.test(i.key ?? '')).map(i => i.key) };
}, id);
// Derrick Dec 8 10:53 in Home: every vertical list's Up/Down chevrons are a centred pair BENEATH the list (never beside
// or above it): Friends, Activity, Settings and the two-row workout scroll; horizontal card rows keep their side arrows.
{
  const HOME_LISTS = '^v2-(friends|activity|settings|rows)-(up|down)$';
  const cases = [['friends', { community: 'friends' }], ['activity', { community: 'activity' }], ['settings', { panel: 'settings' }], ['two-row scroll', { view: 'two-rows' }],
    ['narrow friends', { tab: 'community', community: 'friends' }], ['narrow activity', { tab: 'community', community: 'activity' }]];
  const seen = [];
  for (const [w, h] of [[1600, 1000], [768, 1024], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h }); await rebaseSharedBars();
    for (const [label, patch] of cases) {
      await setupV2(patch);
      const lists = (await chevronsBeneath(page, HOME_LISTS)).filter(l => new RegExp(HOME_LISTS).test(`${l.list}-up`));
      // Every Home vertical list chevron that is visible belongs to a list checked above (none sit outside a list).
      // The shared Home's Friends/Activity rows carry no scrollList id (they are checked by key below), so only an
      // unknown list's visible chevron counts as stray.
      const stray = await page.evaluate(src => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && new RegExp(src).test(i.key ?? '') && !i.scrollList && !/^v2-(rows|friends|activity|settings)-/.test(i.key)).map(i => i.key), HOME_LISTS);
      // The workout card grid's vertical pair (cards are horizontal per-row lists, so chevronsBeneath skips them):
      // beneath the last visible row window, centred on the rows.
      if (patch.view === 'two-rows') lists.push(...await page.evaluate(() => {
        const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
        const [up, down] = ['up', 'down'].map(d => live.find(i => i.key === `v2-rows-${d}`)), card = live.find(i => /^v2-card-\d+-\d+$/.test(i.key) && i.inputViewports);
        if (!up || !down || !card) return [];
        const vs = card.inputViewports, bottom = Math.max(...vs.map(v => v.y + v.h)), cx = vs[0].x + vs[0].w / 2;
        return [{ list: 'v2-rows', ok: Math.abs(up.y - down.y) < 0.5 && up.y - up.h / 2 >= bottom - 0.5 && Math.abs((up.x + down.x) / 2 - cx) <= 1 && up.x < down.x,
          up: [Math.round(up.x), Math.round(up.y)], down: [Math.round(down.x), Math.round(down.y)], window: { cx: Math.round(cx), bottom: Math.round(bottom) } }];
      }));
      // Each pair also ends below the list's last visible item (its drawn bottom, not just the clip window).
      const below = await page.evaluate(src => {
        const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
        return live.filter(i => new RegExp(src).test(i.key ?? '') && i.key.endsWith('-up')).map(up => {
          const name = up.key.replace(/-up$/, '');
          const items = name === 'v2-rows' ? live.filter(i => /^v2-card-\d+-\d+$/.test(i.key) && !i.peeking)
            : name === 'v2-friends' ? live.filter(i => /^v2-(friend|join)-/.test(i.key) && i.scrollViewports && !i.peeking)
            : name === 'v2-activity' ? live.filter(i => /^v2-(activity-\d+|activity-cover-|activity-achievement-|react-)/.test(i.key) && i.scrollViewports && !i.peeking)
            : name === 'v2-settings' ? live.filter(i => /^v2-settings-(?!up$|down$)/.test(i.key) && i.scrollViewports && !i.peeking)
            : live.filter(i => i.scrollList === up.scrollList && i.scrollViewports && !i.peeking);
          const bottom = items.length ? Math.max(...items.map(i => i.y + i.h / 2)) : null;
          return { list: name, ok: bottom !== null && up.y - up.h / 2 >= bottom - 0.5, top: Math.round(up.y - up.h / 2), itemsBottom: bottom && Math.round(bottom) };
        });
      }, HOME_LISTS);
      for (const b of below) { const l = lists.find(l => l.list === b.list); if (l) { l.ok = l.ok && b.ok; l.itemsBottom = b.itemsBottom; } else lists.push(b); }
      seen.push({ vp: `${w}x${h}`, label, lists: lists.map(l => ({ list: l.list, ok: l.ok, up: l.up, down: l.down, window: l.window, itemsBottom: l.itemsBottom })), stray });
    }
  }
  const checked = seen.flatMap(r => r.lists);
  ok(checked.length >= 6 && checked.every(l => l.ok) && seen.every(r => r.stray.length === 0),
    `Home vertical lists (Friends, Activity, Settings, two-row scroll; wide, tablet, phone) put Up/Down as a centred pair beneath the list, ending below its last visible item: ${JSON.stringify(seen.filter(r => r.stray.length || r.lists.some(l => !l.ok)).concat(seen).slice(0, 4))} (${checked.length} lists checked)`);
  await page.setViewportSize({ width: 1600, height: 1000 }); await rebaseSharedBars(); await setupV2();
}
// Derrick Dec 8 item 7: on phones every Progress day marker (label and check) sits inside the panel's inner padding.
for (const [width, height] of [[360, 780], [430, 932], [390, 844]]) {
  await page.setViewportSize({ width, height }); await rebaseSharedBars(); await setupV2({ tab: 'stats' });
  const days = await page.evaluate(() => {
    const ml = window.__ml, i = [...ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === 'v2-stats');
    if (!i) return null;
    const s = i.canvas.width / i.w, pad = ml.innerPad, stroke = ml.kit.metrics.STROKE_MIN;
    const labels = (window.__mlDrawnInk.get(i.canvas) || []).filter(r => /^(MON|TUE|WED|THU|FRI|SAT|SUN|[MTWFS])$/.test(r.text))
      .map(r => ({ text: r.text, l: r.left / s, r: r.right / s }));
    const checks = (window.__mlDrawnArcs.get(i.canvas) || []).filter(a => a[2] === 16).map(a => ({ l: a[0] - 16 - stroke, r: a[0] + 16 + stroke }));
    return { W: i.w, pad, labels, checks };
  });
  ok(!!days && days.labels.length === 7 && days.checks.length === 7 && [...days.labels, ...days.checks].every(m => m.l >= days.pad - 0.5 && m.r <= days.W - days.pad + 0.5),
    `${width}x${height} Progress: all seven day labels and checks sit inside the panel's ${days?.pad}px inner edge: ${JSON.stringify(days && { W: days.W, labels: days.labels.map(m => [m.text, +m.l.toFixed(1), +m.r.toFixed(1)]), checks: days.checks.map(m => [+m.l.toFixed(1), +m.r.toFixed(1)]) })}`);
}
await page.setViewportSize({ width: 390, height: 844 });
await rebaseSharedBars();
await setupV2();
const cameraPose = () => page.evaluate(() => {
  const c = window.__ml.menu.context.camera, p = c.getPosition(), q = c.getRotation();
  return { position: [p.x, p.y, p.z], rotation: [q.x, q.y, q.z, q.w] };
});
// Derrick 21:34: the panel-tab strip is the locked-in mobile design; pan/rotate comparisons are retired.
ok(await page.evaluate(() => !document.body.innerText.includes('Narrow:')), 'Demo no longer offers narrow pan/rotate comparisons');
for (const narrow of ['tabs']) {
  ok((await v2()).narrow === narrow, 'mobile uses the locked-in panel-tab strip by default');
  if (narrow === 'tabs') for (const [tab, expected] of [['stats', 'v2-stats'], ['community', 'v2-community'], ['workouts', 'v2-row-0']]) {
    await change(`v2-tab-${tab}`);
    ok((await v2()).tab === tab && Boolean(await part(expected)), `native narrow ${tab} tab updates selected panel and draws its content`);
    const other = tab === 'stats' ? 'v2-community' : 'v2-stats';
    ok(await part(other) === null, `narrow ${tab} omits unselected panel ${other}`);
    await checkNarrowSections(`${tab}`, ['v2-header-bg', 'v2-tabs-bg', `v2-${tab === 'workouts' ? 'workouts' : tab === 'stats' ? 'stats' : 'community'}`, 'v2-nav-bg'], 'Home');
    await checkInnerPadding('v2-tabs-bg', ['v2-tab-stats', 'v2-tab-workouts', 'v2-tab-community']);
    if (tab === 'workouts') {
      await checkFrozenRowArrows(true);
      const content = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && (/^v2-row-(prev|next)-\d+$/.test(i.key) || /^v2-card-\d+-\d+$/.test(i.key) || /^v2-row-\d+$/.test(i.key))).map(i => i.key));
      await checkInnerPadding('v2-workouts', content);
      const before = await cards(0), viewport = [{ x: 611.5, y: 270, w: 377, h: 120 }];
      ok(before.length === 1, 'narrow workout row exposes exactly one fully unclipped legible card');
      await smoothChange('v2-row-next-0', ['v2-card-0-'], before[0], 'x', -1, viewport);
      await checkArrowClearance(0);
      await smoothChange('v2-row-prev-0', ['v2-card-0-'], before[0], 'x', 1, viewport);
      ok(JSON.stringify(await cards(0)) === JSON.stringify(before), 'narrow smooth row scroll restores visible identities');
    }
  }
  else {
    const centre = await cameraPose();
    for (const [key, value] of [['ArrowLeft', -1], ['ArrowRight', 1]]) {
      await page.keyboard.press(key); await settle();
      const moved = await cameraPose();
      ok((await v2()).bodyX === value, `${narrow} genuine ${key} changes simulated body position`);
      ok(narrow === 'pan' ? moved.position[0] !== centre.position[0] && JSON.stringify(moved.rotation) === JSON.stringify(centre.rotation)
        : JSON.stringify(moved.rotation) !== JSON.stringify(centre.rotation) && JSON.stringify(moved.position) === JSON.stringify(centre.position), `${narrow} changes only the intended camera transform`);
    }
    await page.keyboard.press('ArrowDown'); await settle();
    ok((await v2()).bodyX === 0 && JSON.stringify(await cameraPose()) === JSON.stringify(centre), `${narrow} centre input restores the camera`);
  }
}
// Common switcher on the other multi-panel screens (Derrick 15:08): one tab per panel,
// only the selected panel built at the centre, the same equal measured gaps and24px padding.
{
  const panelLive = keys => page.evaluate(keys => keys.filter(key => [...window.__ml.kit.items]
    .some(i => i.alive && !i.removing && !i.hidden && i.key === key)), keys);
  const contentOf = pattern => page.evaluate(source => {
    const re = new RegExp(source);
    return [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.root.enabled && !i.switcherTab && re.test(i.key ?? '')).map(i => i.key);
  }, pattern.source);
  await setupV2({}, 'premium');
  await page.evaluate(() => {
    const ml = window.__ml;
    ml.state.input = 'vr';
    Object.assign(ml.searchV2State, { source: 'all', tab: 'genre', genre: null, artist: null, creator: null, tag: null, time: null,
      query: { search: '' }, selected: null, saved: new Set(), typing: false, narrowTab: 'results' });
    ml.previewV2State.narrowTab = 'workout';
  });
  await change('v2-nav-search');
  const searchPanels = { filters: 'search-filters', results: 'search-results', detail: 'search-detail' };
  const searchContent = {
    filters: /^search-(source-|tab-(genre|artist|creator|tag|time|search)$|filter-title$|field$|hint$|radio-|filter-(up|down)$)/,
    results: /^search-(results-header$|results-empty$|result-\d+$|results-(up|down)$)/,
    detail: /^search-(bookmark$|workout$|desc-more$|song-\d+$|songs-(up|down)$)/,
  };
  const searchSwitch = await switcherState('search');
  ok(searchSwitch.section && JSON.stringify(searchSwitch.tabs.sort()) === JSON.stringify(['search-tab-detail', 'search-tab-filters', 'search-tab-results']),
    `narrow Search shows the common switcher with one tab per panel: ${JSON.stringify(searchSwitch)}`);
  for (const tab of ['filters', 'detail', 'results']) {
    await change(`search-tab-${tab}`);
    const shown = await panelLive(Object.values(searchPanels));
    ok(JSON.stringify(shown) === JSON.stringify([searchPanels[tab]]),
      `native narrow Search ${tab} tab shows only ${searchPanels[tab]}: ${JSON.stringify(shown)}`);
    ok((await part(searchPanels[tab]))?.x === 800 && (await page.evaluate(k => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === k)?.w, searchPanels[tab])) === 600,
      `narrow Search ${tab} panel sits at the centre position, 600 wide`);
    await checkNarrowSections(`Search ${tab}`, ['v2-header-bg', 'search-tabs-bg', searchPanels[tab], 'v2-nav-bg'], 'Search');
    await checkInnerPadding('search-tabs-bg', searchSwitch.tabs);
    await checkInnerPadding(searchPanels[tab], await contentOf(searchContent[tab]));
  }
  // Selecting a result on narrow opens the Playlist tab; Select then opens the preview.
  await change('search-result-1');
  ok(!!await part('search-detail') && !await part('search-results'), 'narrow result selection switches to the Playlist tab');
  await step('search-workout', 'home-v2-preview'); await checkpoint();
  const previewPanels = { modifiers: 'preview-modifiers', workout: 'preview-workout', playlist: 'preview-playlist' };
  const previewContent = {
    modifiers: /^preview-(mod-|modifiers-(up|down)$)/,
    workout: /^preview-(mode-|difficulty$|theme$|progress$)/,
    playlist: /^preview-(bookmark$|workout-cta$|song-\d+$|songs-(up|down)$)/,
  };
  const previewSwitch = await switcherState('preview');
  ok(previewSwitch.section && JSON.stringify(previewSwitch.tabs.sort()) === JSON.stringify(['preview-tab-modifiers', 'preview-tab-playlist', 'preview-tab-workout']),
    `narrow Playlist Preview shows the common switcher with one tab per panel: ${JSON.stringify(previewSwitch)}`);
  ok(JSON.stringify(await panelLive(Object.values(previewPanels))) === JSON.stringify(['preview-workout']), 'narrow Playlist Preview opens on the Workout panel only');
  for (const tab of ['modifiers', 'playlist', 'workout']) {
    await change(`preview-tab-${tab}`);
    const shown = await panelLive(Object.values(previewPanels));
    ok(JSON.stringify(shown) === JSON.stringify([previewPanels[tab]]),
      `native narrow Preview ${tab} tab shows only ${previewPanels[tab]}: ${JSON.stringify(shown)}`);
    ok((await part(previewPanels[tab]))?.x === 800 && (await page.evaluate(k => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === k)?.w, previewPanels[tab])) === 600,
      `narrow Preview ${tab} panel sits at the centre position, 600 wide`);
    await checkNarrowSections(`Preview ${tab}`, ['v2-header-bg', 'preview-tabs-bg', previewPanels[tab], 'v2-nav-bg'], 'Playlist Preview');
    await checkInnerPadding('preview-tabs-bg', previewSwitch.tabs);
    await checkInnerPadding(previewPanels[tab], await contentOf(previewContent[tab]));
    if (tab === 'modifiers') {
      // Seventh row (Knee strikes) in the 552-wide clipped list with the same padding: the tall phone band fits all
      // seven rows, so it is already live and the chevrons are hidden (rule 5); otherwise Down scrolls to it.
      if (!(await part('preview-modifiers-down')) || (await part('preview-modifiers-down')).hidden) ok((await part('preview-mod-knees'))?.interactive && !(await part('preview-modifiers-up'))?.interactive, 'narrow Modifiers fits every row (Knee strikes live) with no chevrons');
      else { await change('preview-modifiers-down'); ok((await part('preview-mod-knees'))?.interactive, 'narrow Modifiers scrolls to the native Knee strikes row'); }
      await checkInnerPadding('preview-modifiers', await contentOf(previewContent.modifiers));
    }
  }
  await change('preview-mode-boxing');
  ok((await page.evaluate(() => window.__ml.state.prefs.mode)) === 'boxing', 'narrow Workout panel controls still work natively');
  await change('preview-mode-flow');
  await checkThemeSelectorNarrow();
  // A single-panel screen shows no switcher.
  await navSettings();
  const settingsSwitch = await switcherState('v2');
  ok(!!await part('v2-settings') && settingsSwitch.anySection.length === 0 && settingsSwitch.tabs.length === 0,
    `narrow single-panel Settings shows no panel switcher: ${JSON.stringify(settingsSwitch)}`);
  await backToHome();
  await page.evaluate(() => { window.__ml.state.input = 'webcam'; window.__ml.previewV2State.narrowTab = 'workout'; });
}
await page.setViewportSize({ width: 1600, height: 1000 });
await rebaseSharedBars();
// Derrick 16:53: calibration is one-time. A returning player goes straight to Home.
console.log('Home v2 · Demo → Onboarding → Return as calibrated player');
await setupV2({}, 'free');
await demoAction('onboarding-start'); await settle();
ok(await screen() === 'setup', 'first-run Demo resets to the Webcam/VR choice');
const returnLog = await page.evaluate(() => window.__screenLog.length);
await demoAction('onboarding-return'); await checkpoint();
ok(await screen() === 'home-v2' && (await v2()).panel === 'home', 'Return as calibrated player lands on the Home panel');
ok(await page.evaluate(n => { const s = window.__ml.state, log = window.__screenLog.slice(n);
  return s.input === 'webcam' && s.calibrated === true && Boolean(s.birthday) && Boolean(s.country?.code)
    && !log.some(id => ['setup', 'setup-webcam', 'setup-vr', 'tpose', 'home-v2-calibration'].includes(id)); }, returnLog),
  'returning player is webcam, calibrated, with birthday and country, and never routes through setup or calibration');
// Independent case: a Pro webcam player with a clean Search state reaches a playable preview.
await setupV2({}, 'premium');
await page.evaluate(() => Object.assign(window.__ml.searchV2State, { source: 'all', tab: 'genre', genre: null, artist: null, creator: null, tag: null, time: null,
  query: { search: '' }, selected: null, saved: new Set(), typing: false, narrowTab: 'results' }));
// Webcam only: a light, non-blocking out-of-frame prompt instead of a calibration screen.
console.log('Home v2 · Demo → Webcam: out of frame');
const framePrompt = async () => page.evaluate(() => {
  const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'frame-prompt');
  return i ? { hidden: Boolean(i.hidden), target: Boolean(i.target), text: window.__mlDrawnText.get(i.canvas) || [] } : null;
});
const promptShown = p => !!p && !p.hidden && !p.target && JSON.stringify(p.text) === JSON.stringify(['Step back into frame']);
const promptHidden = p => !p || p.hidden;
await demoAction('webcam-out-of-frame'); await checkpoint();
ok(promptShown(await framePrompt()) && await screen() === 'home-v2', 'webcam out of frame: Home shows only the non-interactive "Step back into frame" pill');
ok(await page.evaluate(() => window.__screenLog.at(-1) === 'home-v2' && window.__screen === 'home-v2'), 'out-of-frame prompt does not navigate to a calibration screen');
await change('v2-nav-search');
await step('search-workout', 'home-v2-preview');
ok(promptShown(await framePrompt()), 'webcam out of frame: Playlist preview shows the prompt');
await step('preview-workout-cta', 'play');
ok(promptShown(await framePrompt()), 'webcam out of frame: gameplay shows the prompt');
await step('hud-pause', 'pause'); await step('pause-exit', 'confirm'); await step('confirm-yes', 'results');
await backToHome();
ok(promptShown(await framePrompt()), 'prompt returns with the player on Home');
await page.evaluate(() => { window.__ml.state.input = 'vr'; window.__ml.nav.refresh(); }); await checkpoint();
ok(promptHidden(await framePrompt()), 'VR input never shows the webcam out-of-frame prompt');
await page.evaluate(() => { window.__ml.state.input = 'webcam'; window.__ml.nav.refresh(); }); await checkpoint();
ok(promptShown(await framePrompt()), 'switching back to webcam restores the prompt while the flag is on');
await demoAction('webcam-out-of-frame'); await checkpoint();
ok(promptHidden(await framePrompt()) && await page.evaluate(() => !window.__ml.state.outOfFrame), 'clearing out of frame hides the prompt');
// Launch routing: a new player opens on the first-run choice; a returning player opens on Home.
// Earlier first runs saved this device's guest calibration; a new player starts without it.
await page.evaluate(() => window.__ml.clearSavedCalibration());
for (const [returning, expected] of [[false, 'setup'], [true, 'home-v2']]) {
  const launch = await context.newPage();
  try {
    const u = new URL(url); u.searchParams.delete('screen'); u.searchParams.set('review', 'home-v2');
    if (returning) u.searchParams.set('returning', '1'); else u.searchParams.delete('returning');
    await launch.goto(u.href, { waitUntil: 'load' });
    await launch.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
    const r = await launch.evaluate(() => ({ screen: window.__screen, log: [...window.__screenLog], panel: window.__ml.homeV2State.panel }));
    ok(r.screen === expected && (!returning || (r.panel === 'home' && !r.log.some(id => ['setup', 'tpose'].includes(id)))),
      `${returning ? 'returning (input + calibrated)' : 'new'} player launch opens ${expected}: ${JSON.stringify(r)}`);
  } finally { await launch.close(); }
}
// Returning athletes with saved calibration skip the preshell (Derrick Quest 3 review Dec 7 12:22, item 7):
// guests by this device's localStorage flag, signed-in athletes by their (mock) profile.
for (const [who, key, account] of [['guest', 'aerobeat.calibration', null], ['signed-in account', 'aerobeat.profile.calibration', 'free']]) {
  await page.evaluate(([key]) => { window.__ml.clearSavedCalibration(); localStorage.setItem(key, JSON.stringify({ input: 'vr' })); }, [key]);
  const launch = await context.newPage();
  try {
    const u = new URL(url); u.searchParams.delete('screen'); u.searchParams.delete('returning'); u.searchParams.set('review', 'home-v2');
    if (account) u.searchParams.set('account', account); else u.searchParams.delete('account');
    await launch.goto(u.href, { waitUntil: 'load' });
    await launch.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
    const r = await launch.evaluate(() => ({ screen: window.__screen, log: [...window.__screenLog], input: window.__ml.state.input, calibrated: window.__ml.state.calibrated, account: window.__ml.state.account }));
    ok(r.screen === 'home-v2' && r.input === 'vr' && r.calibrated && !r.log.some(id => ['setup', 'setup-webcam', 'setup-vr', 'tpose'].includes(id)),
      `returning ${who} with saved calibration skips the preshell and opens Home: ${JSON.stringify(r)}`);
  } finally { await launch.close(); }
}
await page.evaluate(() => window.__ml.clearSavedCalibration());
// Derrick 15:56: the whole first run is reachable by clicking inside Home v2, from the one Demo picker.
console.log('Home v2 · Demo → Onboarding → Start first-run setup (native clicks end to end)');
await setupV2({}, 'free');
await step('onboarding-start', 'setup');
ok(await page.evaluate(() => { const s = window.__ml.state; return s.account === 'guest' && !s.input && !s.calibrated && !s.birthday && !s.country
  && Object.keys(window.__ml.multiplayerState.preferences).length === 0; }), 'Start first-run setup resets input, calibration, birthday, country and multiplayer as a guest');
await checkOnboardingShell('camera', false, 'Home v2 first-run choice');
await step('setup-webcam', 'setup');
await checkOnboardingShell('camera', true, 'Home v2 first-run choice after Webcam');
await step('ob-next', 'setup-webcam');
await checkWebcamCopy('Home v2 first-run camera permission');
await checkCeremonyForward('Allow', 'Home v2 first-run camera permission');
await watchCalibrationLock();
await allowToTpose('Home v2 first run');
await checkCalibrationCopy('Home v2 first-run calibration', 'calibration-panel');
ok(await page.waitForFunction(() => !window.__mlCameraStream?.(), null, { timeout: 3000 }).then(() => true).catch(() => false), 'leaving Webcam setup stops the framing camera stream');
await checkOnboardingShell('calibrate', false, 'Home v2 calibration before lock');
await checkCalibrationLock('Home v2 first-run calibration');
await checkOnboardingShell('calibrate', true, 'Home v2 calibration after lock');
await finishFirstRunOnboarding('home-v2', 'Home v2 first run');
await checkpoint();
ok(await page.evaluate(() => window.__ml.homeV2State.panel === 'home') && Boolean(await part('v2-nav-home')), 'Home v2 first run ends on the Home panel with the shared bars');
// Preshell body tracking (Derrick Dec 9 11:13 + 11:34): load on choosing Webcam, live feed, progress, ready with soft
// framing that never gates Next, already-ready skip, error + Retry (tools/tracking-checks.mjs; phone in its standalone run).
console.log('Home v2 · preshell body-tracking view');
await runTrackingChecks(page, { click, ok, settle, demoAction, where: 'Home v2 flat' });
await page.evaluate(() => { window.__mlFakeCamera = false; });
// Account creation starts through real Sign In and traverses the existing registration controls.
await setupV2({}, 'guest');
await step('v2-top-bar', 'signin');
await click('signin-account-path'); await settle();
ok(await page.evaluate(() => window.__ml.nav.params.newAccount === true), 'native Demo selects new-account return');
await step('signin-flat', 'handle'); await handleAndAvatar();
await checkSignupBirthday('Home v2 signup Birthday');
await checkInnerPadding('ob-panel', ['month', 'year', 'day', 'month-prev', 'month-next', 'year-dec', 'year-prev', 'year-next', 'year-inc', 'day-prev', 'day-next']);
await step('ob-next', 'birthday-hello'); await checkHappyBirthday();
await checkInnerPadding('ob-panel', ['birthday-cake', 'birthday-hello-text']);
await step('ob-next', 'country');
await checkOnboardingShell('country', true, 'Home v2 signup Country');
await checkInnerPadding('ob-panel', await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.key?.startsWith('country-')).map(i => i.key)));
// Quest 3 item 10: acronyms/aliases find the country through the kit text entry; field and list stay in the centre panel.
await checkCountryAliases('Home v2 signup Country');
{ const c = await countryContained(page); ok(c.ok, `Home v2 signup Country: search field, rows and chevrons sit inside the centre panel's 24px inner edge: ${JSON.stringify(c)}`); }
await step('ob-next', 'multiplayer-options');
await checkInnerPadding('ob-panel', await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.key?.startsWith('multiplayer-')).map(i => i.key)));
await finishSignupMultiplayer('weekly-goal', 'Home v2 signup');
await change('weekly-goal-6'); await step('weekly-goal-save', 'home-v2');
ok(await page.evaluate(() => window.__ml.weeklyGoalState.days === 6 && window.__ml.state.account === 'free'), 'new account chooses a shared six-day weekly goal before returning Home');
// CREATE / RECORDINGS discussion mockups (Derrick Dec 6 00:30): both are reached through the
// bottom-nav More menu with native clicks; every sub-tab renders its panels; no drawn text in
// these screens is under 25 design px (Derrick 00:40); delete asks for confirmation before it removes a slot.
// Bottom-nav comparison (Derrick 08:46): Demo → Navigation → Nav A / Nav B. Quest 3 review item 16 (Dec 7 12:22):
// wide flat shows all seven sections in each option's order with no More menu, at the profile's tokens
// (label >= TEXT_MIN, targets >= TARGET_MIN, gaps >= TARGET_GAP); a phone keeps More as the kit's overflow fallback.
async function checkNavOptions(panelsShown) {
  const expected = { a: NAV_SEVEN, b: NAV_SEVEN }; // Derrick 08:17: one order for both options (kit NAV_OPTIONS)
  const metrics = () => page.evaluate(() => { const m = window.__ml.kit.metrics; return { id: m.id, TEXT_MIN: m.TEXT_MIN, TARGET_MIN: m.TARGET_MIN, TARGET_GAP: m.TARGET_GAP }; });
  const navRows = () => page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && /^v2-nav-/.test(i.key) && i.key !== 'v2-nav-bg').sort((a, b) => a.x - b.x)
    .map(i => ({ key: i.key.slice(7), x: i.x, w: i.w, h: i.h, sizes: (window.__mlDrawnInk.get(i.canvas) || []).map(r => parseFloat(String(r.font).match(/(\d+(?:\.\d+)?)px/)?.[1])) })));
  const widths = [];
  for (const option of ['b', 'a']) {
    await demoAction(`nav-${option}`); await checkpointNoBars();
    const nav = await navRows(), m = await metrics();
    const bg = await part('v2-nav-bg'); widths.push(await page.evaluate(() => [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-nav-bg')?.w));
    const gaps = nav.slice(1).map((n, i) => (n.x - n.w / 2) - (nav[i].x + nav[i].w / 2));
    ok(JSON.stringify(nav.map(n => n.key)) === JSON.stringify(expected[option]) && await part('v2-nav-more') === null
      && nav.every(n => n.w >= m.TARGET_MIN && n.h >= m.TARGET_MIN && n.sizes.length && n.sizes.every(z => z >= m.TEXT_MIN)) && gaps.every(g => g >= m.TARGET_GAP - 0.01) && !!bg,
      `Nav ${option.toUpperCase()}: all seven ${expected[option].join(' · ')}, no More; ${m.id} labels >= ${m.TEXT_MIN}, targets >= ${m.TARGET_MIN}, gaps >= ${m.TARGET_GAP}: ${JSON.stringify({ nav: nav.map(n => [n.key, Math.round(n.w), n.sizes]), gaps: gaps.map(Math.round) })}`);
    const r = await lint(page);
    ok(lintClean(r), `Nav ${option.toUpperCase()} Home passes the legibility lint${lintClean(r) ? '' : ' ' + lintSummary(r)}`);
    const pick = option === 'b' ? 'library' : 'recordings';
    await stepNav(pick, pick === 'library' ? 'home-v2' : 'home-v2-recordings'); await checkpointNoBars();
    ok((await v2()).panel === pick, `Nav ${option.toUpperCase()} → ${pick} opens it from its own nav item`);
    await step('v2-nav-home', 'home-v2'); await checkpointNoBars();
  }
  ok(widths.length === 2 && widths[0] === widths[1] && widths[0] > 760, `both nav options share one widened bar width (${widths.join(' / ')})`);
  // Phones: seven do not fit the 600 column, so the kit keeps More as the overflow (kit fallback, item 16).
  await page.setViewportSize({ width: 390, height: 844 }); await settle();
  const phone = (await navRows()).map(n => n.key);
  let more = [];
  if (phone.includes('more')) {
    await click('v2-nav-more'); await settle();
    more = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && /^v2-more-/.test(i.key)).sort((a, b) => a.y - b.y).map(i => i.key.slice(8)));
    if (await page.evaluate(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'v2-more'))) { await click('v2-nav-more'); await settle(); }
  }
  ok(JSON.stringify([...phone.filter(k => k !== 'more'), ...more].sort()) === JSON.stringify([...NAV_SEVEN].sort()) && (phone.length === 7 || phone.at(-1) === 'more'),
    `phone nav reaches every section: bar ${phone.join(' · ')}${more.length ? `, More ${more.join(' · ')}` : ''}`);
  await page.setViewportSize({ width: 1600, height: 1000 }); await settle();
  // Nav switches and resizes rebuild the persistent bars (new geometry); rebase identities on the default option A.
  await rebaseSharedBars();
}
// On a fresh reopen there is no prior gear frame to mistake for the edited actor.
async function checkAvatarDrag() {
  const frame = () => {
    const figure = [...window.__ml.kit.items].find(i => i.key === 'avatar-figure' && i.alive && !i.removing && !i.hidden);
    if (!figure) return null;
    const c = figure.canvas, pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let count = 0, hash = 0;
    for (let j = 3; j < pixels.length; j += 4) if (pixels[j] > 16) {
      count++; hash = (hash * 31 + j + pixels[j - 1]) >>> 0;
    }
    return count > 500 ? { hash } : null;
  };
  await page.emulateMedia({ reducedMotion: 'reduce' });
  try {
    const first = await (await page.waitForFunction(frame, null, { polling: 200, timeout: 15000 })).jsonValue();
    await page.waitForTimeout(400);
    ok((await page.evaluate(frame))?.hash === first.hash, 'Reduced motion holds the reopened actor still');
    const { x, y } = await projected('avatar-figure');
    await page.mouse.move(x, y); await page.mouse.down();
    try { await page.mouse.move(x + 90, y, { steps: 12 }); } finally { await page.mouse.up(); }
    await page.waitForTimeout(400);
    const turned = await page.evaluate(frame);
    ok(turned && turned.hash !== first.hash, 'Dragging turns the rendered actor');
    await page.mouse.move(x - 75, y, { steps: 6 }); await page.waitForTimeout(400);
    ok((await page.evaluate(frame))?.hash === turned.hash, 'Moving after release no longer turns the actor');
  } finally { await page.emulateMedia({ reducedMotion: null }); }
}
// #412–413: the approved editor replaces the title-only hold. Icons remain separate.
async function checkAvatar() {
  const readAvatar = () => page.evaluate(() => structuredClone(window.__ml.avatarV2State));
  for (const tier of ['free', 'premium']) {
    await setupV2({}, tier); await navSettings();
    await step('v2-settings-avatar', 'home-v2-avatar'); await checkpoint();
    const before = await readAvatar(), style = before.value.style === 'A' ? 'B' : 'A';
    await change(`avatar-style-${style}`); await change('avatar-tab-1'); await change('avatar-helmet');
    const edited = await readAvatar();
    ok(edited.value.style === style && edited.value.helmet === !before.value.helmet && edited.icon === before.icon,
      `${tier}: style and helmet commit independently of Icon`);
    if (await part('avatar-tab-preview')) await change('avatar-tab-preview');
    ok(!!(await part('avatar-figure'))?.interactive, `${tier}: preview exposes a drag target`);
    const mode = before.mode === 'flow' ? 'boxing' : 'flow';
    await change(`avatar-${mode}`); await returnToSettings();
    await step('v2-settings-avatar', 'home-v2-avatar'); await checkpoint();
    const reopened = await readAvatar();
    ok(reopened.mode === mode && reopened.value.style === style && reopened.value.helmet === edited.value.helmet,
      `${tier}: editor retains style, gear and preview mode on reopen`);
    if (await part('avatar-tab-preview')) await change('avatar-tab-preview');
    await checkAvatarDrag();
    await returnToSettings(); await step('v2-settings-icon', 'home-v2-icon'); await checkpoint();
    const paid = await part('icon-premium-0');
    ok(paid && !paid.hidden && paid.disabled === (tier === 'free') && paid.interactive === (tier === 'premium'),
      `${tier}: paid icon availability matches entitlement`);
    const previous = (await readAvatar()).icon;
    await change(tier === 'premium' ? 'icon-premium-0' : 'icon-free-1');
    const selected = await readAvatar();
    ok(selected.icon !== previous && selected.value.style === style, `${tier}: selecting an icon preserves the editor`);
    await returnToSettings(); await checkpoint();
  }
}
// Under-13 child accounts with parental consent (plan 2026-12-04 under13 §2–7, Bead z16y6; mockup):
// Birthday (under 13) → Country → Ask a parent (email, Send) → Waiting (Check again / Resend / Change email /
// Play as guest) → You're all set → Home; Country outside US/CA/GB/EU stays guest; parent dashboard toggles
// drive the child's "Managed by your parent" locks; Withdraw consent ends sharing. Native clicks throughout.
async function checkUnder13Accounts() {
  console.log('Home v2 · Under-13 child accounts (parent consent)');
  const saved = await page.evaluate(() => { const s = window.__ml.state; return structuredClone({ account: s.account, input: s.input, calibrated: s.calibrated,
    birthday: s.birthday, age: s.age, country: s.country, handle: s.handle, avatar: s.avatar, prefs: window.__ml.multiplayerState.preferences, band: window.__ml.multiplayerState.initializedBand }); });
  const u13 = () => page.evaluate(() => structuredClone(window.__ml.u13State));
  const media = await page.evaluate(() => window.__mlMediaRequests.length);
  // 1. Child signup from Demo: Birthday (10 years old) → Yes → Country (the same step every age sees).
  await demoAction('u13-demo-start'); await checkpointNoBars();
  ok(await screen() === 'age' && (await obTitle()).startsWith("When's your birthday?"), 'Demo → Under-13 → Start child signup opens the neutral Birthday step');
  await step('ob-next', 'birthday-hello'); await step('ob-next', 'country'); await checkpointNoBars();
  ok(await page.evaluate(() => window.__ml.state.age === 'under13' && window.__ml.state.account === 'guest') && (await part('ob-step-multiplayer')) !== null,
    'an under-13 birthday continues to the same Country step (tracker unchanged), still a guest');
  await click('country-field'); await page.keyboard.insertText('United States'); await page.keyboard.press('Enter'); await settle();
  await click('country-row-0'); await settle();
  ok(await page.evaluate(() => window.__ml.nav.params.code) === 'US', 'native country search selects United States');
  await step('ob-next', 'u13-parent'); await checkpointNoBars();
  ok((await obTitle()).startsWith('Ask a parent') && (await part('ob-step-parent'))?.text.includes('Parent') && (await part('ob-next'))?.text.includes('Send')
    && (await part('ob-next'))?.interactive === false && await part('multiplayer-presence') === null,
    'US under-13: Ask a parent replaces Multiplayer Options (Parent step, Send disabled until an email)');
  ok((await part('u13-parent-info'))?.text.join(' ').includes('Nothing is shared until') && !!(await part('u13-guest'))?.interactive && !!(await part('u13-privacy'))?.interactive,
    'kid-friendly explanation, Play as guest and Privacy policy on the parent step');
  await click('u13-email-field'); await page.keyboard.insertText('parent@'); await page.keyboard.press('Enter'); await settle();
  ok((await part('u13-email-status'))?.text.includes('Check the email address.') && (await part('ob-next'))?.interactive === false, 'an incomplete email shows "Check the email address." and keeps Send disabled');
  await click('u13-email-field'); await page.keyboard.insertText('example.com'); await page.keyboard.press('Enter'); await settle();
  ok(await page.evaluate(() => window.__ml.nav.params.email) === 'parent@example.com' && (await part('ob-next'))?.interactive === true, 'native typing enters the parent email and enables Send');
  await step('ob-next', 'u13-pending'); await checkpointNoBars();
  ok((await obTitle()).includes('Waiting for your parent') && (await obTitle()).includes('p•••@example.com') && !(await obTitle()).includes('parent@example.com')
    && (await u13()).consent === 'pending' && await page.evaluate(() => window.__ml.state.account === 'guest'),
    'Send shows Waiting for your parent with a masked address; the child is still a guest (no account before consent)');
  await checkCeremonyForward('Check', 'Waiting for your parent');
  await click('ob-next'); await checkpointNoBars();
  ok((await part('u13-pending-status'))?.text.join(' ').includes('Not yet') && await screen() === 'u13-pending', 'Check again before consent says Not yet');
  await click('u13-resend'); await checkpointNoBars();
  ok((await part('u13-resend'))?.interactive === false && (await part('u13-pending-status'))?.text.join(' ').includes('again'), 'Resend email works once, then disables');
  await step('u13-change', 'u13-parent');
  ok(await page.evaluate(() => window.__ml.nav.params.email) === 'parent@example.com', 'Change email reopens the parent step with the address');
  await step('ob-next', 'u13-pending');
  // 2. The parent approves (Demo stands in for the parent's email + Kai test flow): Check again → You're all set.
  await demoAction('u13-demo-parent-approves'); await settle();
  await step('ob-next', 'u13-approved'); await checkpointNoBars();
  await page.waitForFunction(() => Number.isFinite([...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'ob-ready-celebrate')?.celebratedAt), null, { timeout: 5000 }).catch(() => {});
  const features = (await part('u13-approved-features'))?.text.join(' ') ?? '';
  ok((await obTitle()).startsWith("You're all set!") && /Friends/.test(features) && /Live movement/.test(features) && !/Voice/.test(features) && features.includes('Everything else is off'),
    `You're all set names what the parent turned on: ${features}`);
  ok(await page.evaluate(() => window.__ml.childAccount() && window.__ml.state.account === 'free'), 'consent approved: a private child account now exists');
  await checkCeremonyForward("Let's go", "You're all set");
  await step('ob-next', 'home-v2'); await checkpoint();
  // 3. Child Settings > Multiplayer Options: parent-denied rows are locked "Managed by your parent" (no crowns).
  await navSettings(); await step('v2-settings-multiplayer', 'settings-multiplayer'); await checkpoint();
  const child = async key => { const p = await part(`u13-child-${key}`); return p && { interactive: p.interactive, locked: p.locked, managed: p.text.includes('Managed by your parent') }; };
  ok((await child('voice'))?.managed && !(await child('voice')).interactive && !(await child('voice')).locked && (await child('ghosts'))?.managed,
    'child Settings: Voice and Saved ghosts are locked "Managed by your parent" (not Premium crowns)');
  ok((await child('friends'))?.interactive && !(await child('friends')).managed && (await u13()).child.friends === false, 'parent-allowed Friends is the child\'s own choice and starts OFF');
  await change('u13-child-friends');
  ok((await u13()).child.friends === true, 'the child turns Friends on themselves');
  // 4. Parent signed in (their own adult account, Derrick 17:01): Settings > Family → the child's dashboard.
  // Consent permissions are read-only here and change in Kai Family Connect (external link, mocked).
  await demoAction('u13-demo-parent-signed-in'); await checkpoint();
  ok(await screen() === 'home-v2' && (await v2()).panel === 'settings' && !!(await part('v2-settings-family'))?.interactive, 'Parent signed in: Settings shows Family (linked child)');
  await step('v2-settings-family', 'u13-family'); await checkpoint();
  ok(!!(await part('u13-family-child-tidal-fox'))?.interactive && await part('u13-family-child-pip-lark') === null && (await part('u13-family-child-tidal-fox'))?.text.some(t => t.includes('tidal_fox')),
    'Family lists the one linked child');
  await step('u13-family-child-tidal-fox', 'u13-parent-dashboard'); await checkpoint();
  ok((await part('child-consent'))?.text.includes('Given Dec 5, 2026')
    && (await part('data-week'))?.text.some(t => t.includes('3 workouts')) && !!(await part('u13-withdraw'))?.interactive && !!(await part('u13-download'))?.interactive,
    'selecting the child opens the dashboard: consent status, activity summary, Download, Delete and Withdraw stay in-app');
  const perm = key => page.evaluate(k => window.__ml.u13State.parent[k], key);
  const permRows = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && /^u13-perm-/.test(i.key ?? '')).map(i => ({ key: i.key, target: Boolean(i.target) })));
  ok(permRows.length > 0 && permRows.every(r => !r.target) && await perm('voice') === false, `permission rows are read-only (no in-app toggles): ${JSON.stringify(permRows)}`);
  const opened = await page.evaluate(() => window.__mlOpenedIssues.length);
  const kaiTab = page.context().waitForEvent('page', { timeout: 5000 }).catch(() => null);
  await click('u13-kai-link'); await settle();
  // The real window.open focuses the new tab; close it and refocus so later fullscreen requests are allowed.
  const kaiPage = await kaiTab; if (kaiPage) await kaiPage.close().catch(() => {});
  await page.bringToFront();
  ok(await page.evaluate(n => window.__mlOpenedIssues.slice(n).some(o => o.url.includes('family.k-id.com') && o.target === '_blank'), opened) && await screen() === 'u13-parent-dashboard',
    'Change in Kai Family Connect opens the external portal (mock URL, new tab); AeroBeat stays on the dashboard');
  // Kai Family Connect itself is external; Demo stands in for the parent's change there.
  await demoAction('u13-kai-voice'); await checkpoint();
  ok(await perm('voice') === true && (await part('u13-perm-voice'))?.text.includes('On'), 'Kai change (mock): Voice on is reflected read-only on the dashboard');
  await demoAction('u13-demo-child-settings'); await checkpoint();
  ok(await screen() === 'settings-multiplayer' && (await child('voice'))?.interactive && !(await child('voice')).managed, 'the child\'s Voice row unlocks after the parent allows it');
  await demoAction('u13-demo-dashboard'); await checkpoint();
  await demoAction('u13-kai-friends'); await checkpoint();
  ok(await perm('friends') === false && (await u13()).child.friends === false && (await part('u13-perm-rooms'))?.text.includes('Needs Friends.'),
    'parent turns Friends off in Kai: rooms need Friends, and the child\'s own Friends choice is switched off too');
  await demoAction('u13-demo-child-settings'); await checkpoint();
  const managed = await Promise.all(['friends', 'presence', 'friendsCanJoin', 'movement', 'voice', 'ghosts'].map(child));
  ok(managed.every(r => r?.managed && !r.interactive), `with Friends off every child row is Managed by your parent: ${JSON.stringify(managed)}`);
  // 5. Two linked children: Family lists both; each opens its own dashboard. Then withdraw consent.
  await demoAction('u13-demo-parent-two'); await checkpoint();
  ok(await screen() === 'u13-family' && !!(await part('u13-family-child-tidal-fox'))?.interactive && !!(await part('u13-family-child-pip-lark'))?.interactive,
    'Parent signed in · 2 children: Family lists both linked children');
  await step('u13-family-child-pip-lark', 'u13-parent-dashboard'); await checkpoint();
  ok((await part('child-profile'))?.text.includes('pip_lark') && (await part('data-week'))?.text.some(t => t.includes('1 workout')), 'the second child opens their own dashboard');
  await stepSettings('home-v2'); await step('v2-settings-family', 'u13-family');
  await step('u13-family-child-tidal-fox', 'u13-parent-dashboard'); await checkpoint();
  await step('u13-withdraw', 'u13-parent-confirm'); await checkpoint();
  ok((await part('u13-confirm-body'))?.text.join(' ').includes('Sharing stops now'), 'Withdraw asks for confirmation and explains what stops');
  await step('u13-confirm-cancel', 'u13-parent-dashboard');
  ok((await u13()).consent === 'approved', 'Cancel keeps consent');
  await step('u13-withdraw', 'u13-parent-confirm'); await step('u13-confirm-yes', 'u13-parent-dashboard'); await checkpoint();
  ok((await u13()).consent === 'withdrawn' && (await part('child-consent'))?.text.includes('Withdrawn') && (await part('u13-withdraw'))?.interactive === false
    && (await part('u13-perms-status'))?.text.join(' ').includes('Nothing is shared') && await part('u13-perm-friends') === null, 'Withdraw consent ends the account: status Withdrawn, permissions gone, actions disabled');
  // 6. Demo states render: Consent pending / approved; link ran out; parent said not now.
  await demoAction('u13-demo-pending'); await checkpointNoBars();
  ok(await screen() === 'u13-pending' && (await obTitle()).includes('Waiting for your parent'), 'Demo → Consent pending renders the waiting state');
  await demoAction('u13-demo-expired'); await checkpointNoBars();
  ok((await obTitle()).includes('The email ran out') && !!(await part('u13-change'))?.interactive && !!(await part('u13-guest'))?.interactive, 'expired link offers Send (Next), Change email and Play as guest');
  await checkCeremonyForward('Send', 'The email ran out');
  await click('ob-next'); await checkpointNoBars();
  ok((await u13()).consent === 'pending', 'Send again returns to waiting');
  await demoAction('u13-demo-declined'); await checkpointNoBars();
  ok((await obTitle()).includes('Your parent said not now') && (await u13()).email === '' && !!(await part('u13-ask-again'))?.interactive, 'parent declined: no account, email removed, Ask again offered');
  await checkCeremonyForward('Continue', 'Parent said not now');
  await step('ob-next', 'home-v2');
  ok(await page.evaluate(() => window.__ml.state.account === 'guest'), 'Play as guest returns to guest Home');
  await demoAction('u13-demo-approved'); await checkpointNoBars();
  ok(await screen() === 'u13-approved' && (await obTitle()).startsWith("You're all set!"), 'Demo → Consent approved renders You\'re all set');
  // 6b. VR parent email (Derrick 17:01): the kit world keyboard in email mode (@ and . keys), no Quest system keyboard.
  await demoAction('u13-demo-start'); await step('ob-next', 'birthday-hello'); await step('ob-next', 'country');
  await step('ob-next', 'u13-parent'); await checkpointNoBars();
  ok(await part('u13-email-keyboard') === null, 'no Quest system-keyboard fallback on the parent step');
  // 6c. Mock Kai consent age: a 14-year-old in Germany (16) uses the parent flow; in the US (13) they choose Multiplayer.
  for (const [code, name, expected] of [['DE', 'Germany', 'u13-parent'], ['US', 'United States', 'multiplayer-options']]) {
    await demoAction('u13-demo-start'); await checkpointNoBars();
    for (let n = 0; n < 4; n++) { await click('year-prev'); await settle(); } // the Demo child is 10 (born Jan 15): 4 years earlier is 14
    await step('ob-next', 'birthday-hello'); await step('ob-next', 'country');
    await click('country-field'); await page.keyboard.insertText(name); await page.keyboard.press('Enter'); await settle();
    await click('country-row-0'); await settle();
    await step('ob-next', expected); await checkpointNoBars();
    const years = await page.evaluate(() => { const b = window.__ml.state.birthday, t = new Date(); return t.getFullYear() - b.y - (b.m > t.getMonth() || (b.m === t.getMonth() && b.d > t.getDate()) ? 1 : 0); });
    ok(years === 14 && await screen() === expected && await page.evaluate(() => window.__ml.state.account === 'guest'),
      `age 14 in ${name} (mock Kai consent age ${code === 'DE' ? 16 : 13}) → ${expected}`);
  }
  // 7. A country without child accounts yet keeps the under-13 a guest (no guessed threshold).
  await demoAction('u13-demo-start'); await step('ob-next', 'birthday-hello'); await step('ob-next', 'country');
  await click('country-field'); await page.keyboard.insertText('Japan'); await page.keyboard.press('Enter'); await settle();
  await click('country-row-0'); await settle();
  await step('ob-next', 'age'); await checkpointNoBars();
  // Shared kit Age Notice: the headline is its own plate inside the onboarding panel (ob-panel).
  ok(Boolean(await part('ob-panel')) && (await part('age-notice-headline'))?.text.join(' ').includes("aren't ready in Japan yet") && (await u13()).consent === 'none',
    'outside US/CA/GB/EU an under-13 stays a guest: no parent email is collected');
  await checkCeremonyForward('Continue as guest', 'under-consent guest notice');
  await step('ob-back', 'country');
  ok(await screen() === 'country', 'Back returns to Country to correct the choice');
  ok(await page.evaluate(n => window.__mlMediaRequests.length === n, media), 'the under-13 flows never request camera or microphone');
  await page.evaluate(saved => {
    const ml = window.__ml; ml.resetU13();
    const { prefs, band, ...rest } = saved; Object.assign(ml.state, rest);
    ml.multiplayerState.preferences = prefs; ml.multiplayerState.initializedBand = band; ml.state.chrome?.rebuild();
  }, saved);
  await setupV2();
}
async function checkCreateRecordings() {
  console.log('Home v2 · CREATE and RECORDINGS from their own bottom-nav items (Quest 3 item 16)');
  // Profile minimums (kit.metrics), not the VR-only 25/75.
  const smallText = (prefix = '') => page.evaluate(prefix => { const min = window.__ml.kit.metrics.TEXT_MIN;
    return [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.root.enabled && i.key !== 'v2-tooltip' && (i.key ?? '').startsWith(prefix))
      .flatMap(i => (window.__mlDrawnInk.get(i.canvas) || []).map(r => ({ key: i.key, text: r.text, size: parseFloat(String(r.font).match(/(\d+(?:\.\d+)?)px/)?.[1]) })))
      .filter(r => !(r.size >= min - 0.3)).slice(0, 8); }, prefix);
  const targets = () => page.evaluate(() => {
    const rects = window.__ml.menu.hands.targetsOnScreen(), min = window.__ml.kit.metrics.TARGET_MIN;
    return [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.target && !i.disabled && rects[i.id] && !/^(v2-utility|v2-top-bar)/.test(i.key))
      .filter(i => i.w < min - 0.5 || (i.h ?? i.w) < min - 0.5).map(i => [i.key, i.w, i.h]);
  });
  const panelsShown = keys => page.evaluate(keys => keys.every(k => [...window.__ml.kit.items].some(i => i.alive && !i.removing && !i.hidden && i.key === k)), keys);
  await setupV2({}, 'premium');
  await page.evaluate(() => { window.__ml.resetCreateV2(); window.__ml.createV2State.tab = 'playlists'; window.__ml.resetRecordingsV2(); window.__ml.recordingsV2State.tab = 'library'; });
  ok(JSON.stringify(await navItemKeys()) === JSON.stringify(NAV_SEVEN) && await part('v2-nav-more') === null,
    `bottom nav (Nav A, Quest 3 item 16): ${NAV_SEVEN.join(' · ')} with no More menu: ${JSON.stringify(await navItemKeys())}`);
  await checkNavOptions(panelsShown);
  await stepNav('create', 'home-v2-create'); await checkpoint();
  const createNav = await surface('v2-nav-create'), homeNavInk = (await surface('v2-nav-home'))?.ink.find(t => t.text === 'Home')?.color;
  ok((await v2()).panel === 'create' && !!createNav?.ink.some(r => r.text === 'Create' && r.color !== homeNavInk), 'Create highlights its own item in the shared footer');
  const createPanels = { playlists: ['create-playlists-list', 'create-editor', 'create-preview'], new: ['create-catalog-panel', 'create-songs-panel', 'create-playlist-panel'],
    upload: ['create-upload', 'create-upload-file', 'create-upload-rights', 'create-upload-action'], dmca: ['create-strikes', 'create-replace', 'create-strike-info'] };
  for (const [tab, keys] of Object.entries(createPanels)) {
    await change(`create-tab-${tab}`);
    ok(await page.evaluate(() => window.__ml.createV2State.tab) === tab && await panelsShown(keys), `Create · ${tab} renders ${keys.join(', ')}`);
    const small = await smallText(), tiny = await targets();
    ok(small.length === 0, `Create · ${tab}: no drawn text under the profile TEXT_MIN: ${JSON.stringify(small)}`);
    ok(tiny.length === 0, `Create · ${tab}: every live target is at least the profile TARGET_MIN: ${JSON.stringify(tiny)}`);
  }
  // One light behaviour per page: upload gate, add-to-draft, reorder and one-tap replace.
  await change('create-tab-upload');
  ok((await part('create-upload-action'))?.interactive === false, 'Upload stays disabled until a file is chosen and rights are confirmed');
  await change('create-upload-file'); await change('create-upload-rights');
  ok((await part('create-upload-action'))?.interactive === true, 'file + rights confirmation enables Upload');
  await change('create-upload-action');
  await page.waitForFunction(() => window.__ml.createV2State.upload.phase !== 'idle', null, { timeout: 3000 }).catch(() => {});
  ok(['uploading', 'processing', 'ready'].includes(await page.evaluate(() => window.__ml.createV2State.upload.phase)), 'Upload starts the simulated upload/processing states');
  await change('create-upload-action');
  await change('create-tab-dmca');
  await change('create-replace-0');
  ok(await page.evaluate(() => window.__ml.createV2State.strikes[0].resolved === 'Open Water') && (await part('create-strike-0'))?.text.join(' ').includes('Resolved'), 'one tap on Replace resolves the strike with that song');
  // BeatSaver mix (Derrick 01:17), behind ALLOW_BEATSAVER_MIX in screens-create-v2.js. New playlist is the kit's shared
  // Create body: its song rows are keyed by [providerId, songId, index] (create-result-/create-add-/create-song-…).
  const firstKey = prefix => page.evaluate(prefix => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && (i.key ?? '').startsWith(prefix))
    .sort((a, b) => a.y - b.y || a.x - b.x)[0]?.key ?? null, prefix);
  if (await page.evaluate(() => window.__ml.createV2State.allowBeatSaverMix === true)) {
    await change('create-tab-new');
    ok(await panelsShown(['create-provider-all', 'create-provider-aerobeat', 'create-provider-beatsaver']), 'New playlist: source filter offers All sources / AeroBeat / BeatSaver');
    await change('create-provider-beatsaver');
    const row = await part(await firstKey('create-result-')), t = await page.evaluate(() => window.__ml.createV2State);
    ok(t.source === 'beatsaver' && row?.text.includes('BeatSaver') && row.text.some(x => /^Mapped by \S+/.test(x)), `BeatSaver filter: results show the BeatSaver badge and mapper credit: ${JSON.stringify(row?.text)}`);
    await change(await firstKey('create-add-'));
    const draft = await page.evaluate(() => window.__ml.createV2State.draft.songs.map(s => ({ source: s.source, mapper: s.mapper, title: s.title })));
    const block = await part(await firstKey('create-song-["'));
    ok(draft.length === 1 && draft[0].source === 'beatsaver' && block?.text.includes('BeatSaver') && block.text.some(x => x.startsWith(`Mapped by ${draft[0].mapper} · `)),
      `a BeatSaver track can be added; the new playlist shows its badge and "Mapped by" credit: ${JSON.stringify({ draft, text: block?.text })}`);
    await change('create-provider-aerobeat');
    ok(!(await part(await firstKey('create-result-')))?.text.includes('BeatSaver'), 'AeroBeat filter hides BeatSaver tracks');
    await change(await firstKey('create-add-'));
    ok(await page.evaluate(() => { const d = window.__ml.createV2State.draft.songs; return d.length === 2 && d.some(s => s.source === 'beatsaver') && d.some(s => s.source === 'aerobeat'); }), 'one playlist mixes AeroBeat and BeatSaver songs');
    await change('create-playlist-save');
    const saved = await page.evaluate(() => window.__ml.createV2State.playlists[0]);
    ok(await page.evaluate(() => window.__ml.createV2State.tab) === 'playlists' && saved.songs.some(s => s.source === 'beatsaver'), 'Save keeps the BeatSaver map in the new playlist');
    const editorRow = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && /^create-song-\d$/.test(i.key))
      .map(i => window.__mlDrawnText.get(i.canvas) || []).find(t => t.includes('BeatSaver')));
    ok(!!editorRow && editorRow.some(x => /^Mapped by \S+/.test(x)), `My playlists editor shows the BeatSaver badge and mapper on that track: ${JSON.stringify(editorRow)}`);
    await page.evaluate(() => window.__ml.resetCreateV2()); await page.evaluate(() => window.__ml.nav.refresh()); await checkpoint();
  }
  await change('create-tab-playlists');
  const before = await page.evaluate(() => window.__ml.createV2State.playlists[0].songs.slice(0, 2).map(s => s.title));
  await change('create-song-down-0');
  ok(JSON.stringify(await page.evaluate(() => window.__ml.createV2State.playlists[0].songs.slice(0, 2).map(s => s.title))) === JSON.stringify(before.reverse()), 'My playlists: move down reorders the first two songs');
  // RECORDINGS
  await stepNav('recordings', 'home-v2-recordings'); await checkpoint();
  ok((await v2()).panel === 'recordings', 'Recordings is reached from its own bottom-nav item');
  const recPanels = { library: ['rec-slots', 'rec-summary', 'rec-manage', 'rec-slot-0', 'rec-slot-1', 'rec-slot-2'], playback: ['rec-info', 'rec-watch', 'rec-moments'] };
  // Kit Recordings Watch pane: the transport may sit below its scroll viewport (flat/phone); its own down chevron reaches it.
  const revealRec = async (name, pane) => {
    for (let n = 0; n < 6; n++) {
      const full = await page.evaluate(n => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === n), v = i?.scrollViewports?.[0];
        return Boolean(i && !i.hidden && v && i.y - i.h / 2 >= v.y - .01 && i.y + i.h / 2 <= v.y + v.h + .01); }, name);
      if (full || !(await part(`${pane}-down`))) return full;
      await change(`${pane}-down`);
    }
    return false;
  };
  for (const [tab, keys] of Object.entries(recPanels)) {
    await change(`rec-tab-${tab}`);
    ok(await panelsShown(keys), `Recordings · ${tab} renders ${keys.join(', ')}`);
    if (tab === 'playback') {
      // Shared Recordings builds these native transport parts inside the Watch scroll viewport.
      // They may start clipped; require their rendered identities/content now and native reachability below.
      const transport = await page.evaluate(() => ['rec-transport-0', 'rec-transport-1', 'rec-transport-2'].map(key => {
        const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
        return i && { key, pane: i.panel?.key, text: window.__mlDrawnText.get(i.canvas) || [], target: Boolean(i.target) };
      }));
      ok(transport.every((i, n) => i?.pane === 'rec-watch' && i.target && JSON.stringify(i.text) === JSON.stringify([['−10 s', 'Play', '+10 s'][n]])),
        `Recordings · playback builds the genuine Watch transport parts with −10 s / Play / +10 s content: ${JSON.stringify(transport)}`);
    }
    const small = await smallText(), tiny = await targets();
    ok(small.length === 0, `Recordings · ${tab}: no drawn text under the profile TEXT_MIN: ${JSON.stringify(small)}`);
    ok(tiny.length === 0, `Recordings · ${tab}: every live target is at least the profile TARGET_MIN: ${JSON.stringify(tiny)}`);
  }
  // Kit Recordings transport: rec-transport-0/1/2 = −10 s, Play/Pause, +10 s.
  ok(await revealRec('rec-transport-1', 'rec-watch') && await panelsShown(['rec-transport-0', 'rec-transport-1', 'rec-transport-2']), 'Recordings · playback: −10 s / Play / +10 s transport is reachable in the Watch panel');
  await change('rec-transport-1');
  await page.waitForTimeout(600);
  const t = await page.evaluate(() => window.__ml.recordingsV2State.t);
  ok(t > 0 && (await part('rec-transport-1'))?.text.includes('Pause'), `Play advances the scrubber and becomes Pause: t=${t}`);
  await change('rec-transport-1');
  await change('rec-moment-1');
  ok(await page.evaluate(() => window.__ml.recordingsV2State.t === 318), 'a form moment jumps playback to that time');
  await change('rec-tab-library');
  ok((await part('rec-slot-2'))?.text.join(' ').includes('Empty'), 'library shows two filled slots and one empty slot');
  await change('rec-delete-0');
  ok(await panelsShown(['rec-delete-confirm-0', 'rec-keep-0']) && (await liveText()).includes('Delete it?'), `Delete asks for confirmation first: ${JSON.stringify(await liveText())}`);
  await change('rec-keep-0');
  ok(await page.evaluate(() => window.__ml.recordingsV2State.slots[0]?.title === 'Harbour Sprint'), 'Keep it cancels without deleting');
  await change('rec-delete-0'); await change('rec-delete-confirm-0');
  ok(await page.evaluate(() => window.__ml.recordingsV2State.slots[0] === null) && (await part('rec-slot-0'))?.text.join(' ').includes('Empty'), 'confirmed delete empties the slot');
  await page.evaluate(() => window.__ml.resetRecordingsV2());
  await backToHome();
}
// The separately published review also delivers its browsable image gallery.
// Stay in this existing real-browser suite; scroll naturally so lazy images load.
if (new URL(url).pathname.startsWith('/review/home-v2/')) {
  const response = await page.goto(new URL('gallery.html', url).href, { waitUntil: 'load' });
  ok(response?.status() === 200 && await page.locator('h1').textContent() === 'AeroBeat · Home', 'actual public Home gallery opens with the finished AeroBeat heading');
  ok(await page.locator('#screens > section').count() === 145 && await page.locator('#screens img').count() === 253, 'public gallery contains the intended129 states and230 actual images');
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 700) { await page.mouse.wheel(0, 700); await page.waitForTimeout(150); }
  await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 15000 });
  const broken = await page.locator('#screens img').evaluateAll(images => images.filter(i => !i.naturalWidth || !i.naturalHeight).map(i => i.src));
  ok(broken.length === 0, `all230 public gallery images actually load in the browser: ${JSON.stringify(broken)}`);
  await page.keyboard.press('Control+Home'); await page.waitForTimeout(200);
  mkdirSync(shotsOut, { recursive: true });
  await page.screenshot({ path: join(shotsOut, 'home-v2-gallery.png') });
  // Return to the app for the following checks.
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'e2e=1', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__mlReady === true && window.__ml?.kit, null, { timeout: 90000 });
}
await checkCeremonyScreens();
// ---- VR legibility lint over every approved fixture + continuous framing viewport sweep ----------
console.log('Home v2 · legibility lint (all approved screens) and continuous framing sweep');
await page.setViewportSize({ width: 1600, height: 1000 }); await settle();
for (const name of LINT_SCREENS) {
  await showFixture(page, name); await page.waitForTimeout(60);
  const r = await lint(page);
  ok(lintClean(r), `legibility fixture ${name} (${r.screen})${lintClean(r) ? '' : ' ' + lintSummary(r)}`);
  // Derrick Dec 7 18:55: no drawn text crosses an icon/image/other ink, and no sibling parts overlap (tools/overlap.mjs ALLOW).
  const o = await overlap(page);
  ok(overlapClean(o), `no text/icon overlap on ${name} (${o.screen})${overlapClean(o) ? '' : ' ' + overlapSummary(o)}`);
}
// Home goal ring vs its labels across goal progress (Dec 8: a partial arc's bounding box flagged DAYS in-journey only).
{
  const was = await page.evaluate(() => ({ done: window.__ml.homeV2State.completedDays, goal: window.__ml.weeklyGoalState.days }));
  const bad = [];
  for (const goal of [3, 5, 7]) for (let done = 0; done <= goal; done++) {
    await showFixture(page, 'home');
    await page.evaluate(([d, g]) => { window.__ml.weeklyGoalState.days = g; window.__ml.homeV2State.completedDays = d; window.__ml.nav.refresh(); }, [done, goal]);
    const o = await overlap(page); if (!overlapClean(o)) bad.push({ done, goal, o: overlapSummary(o) });
  }
  await page.evaluate(w => { window.__ml.weeklyGoalState.days = w.goal; window.__ml.homeV2State.completedDays = w.done; }, was);
  ok(bad.length === 0, `no text/icon overlap on home at every weekly-goal progress (goal ring vs My Goal/of/DAYS)${bad.length ? ' ' + JSON.stringify(bad.slice(0, 3)) : ''}`);
}
// Kit 963bd68 profile pin (C4 option a): MOBILE when aspect < 0.6 or DESKTOP min text would render below 12 CSS px.
// Tablets/square (768x1024, 900x900, 1024x768) are MOBILE with the common panel switcher and a >= 648x1000 frame fit on
// both camera axes (min text ~22.5 CSS px at 768x1024); 1280x800 stays DESKTOP with the three-panel Home.
{
  const PROFILES = [[768, 1024, 'mobile'], [900, 900, 'mobile'], [1024, 768, 'mobile'], [1280, 800, 'desktop'], [390, 844, 'mobile']];
  const rows = [];
  for (const [width, height, want] of PROFILES) {
    await page.setViewportSize({ width, height }); await page.waitForTimeout(150);
    await showFixture(page, 'home');
    rows.push(await page.evaluate(([want, width, height]) => {
      const ml = window.__ml; ml.framing.snap();
      const m = ml.kit.metrics, l = ml.kit.layout, live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
      const cam = ml.menu.context.camera.camera, TAN = ml.menu.context.pxAt(1) * 500;
      const half = 500 * Math.tan(cam.fov * Math.PI / 360) / TAN, cssPerDesign = (innerHeight / 2) / half;
      const switcher = live.some(i => i.key === 'v2-tabs-bg'), three = ['v2-stats', 'v2-workouts', 'v2-community'].every(k => live.some(i => i.key === k));
      const minText = m.TEXT_MIN * cssPerDesign;
      return { size: `${width}x${height}`, profile: m.id, want, narrow: ml.isNarrow(), switcher, three, frame: [Math.round(l.width), Math.round(l.height)],
        minText: Math.round(minText * 10) / 10,
        ok: m.id === want && ml.isNarrow() === (want === 'mobile') && (want === 'mobile' ? switcher && !three && l.width >= 648 - 0.5 && l.height >= 1000 - 0.5 : three && !switcher) && minText >= 12 };
    }, [want, width, height]));
  }
  const tablet = rows.find(r => r.size === '768x1024');
  ok(rows.every(r => r.ok) && Math.abs(tablet.minText - 22.5) <= 1.5,
    `kit profile pin: 768x1024/900x900/1024x768 MOBILE + switcher (>= 648x1000 frame), 1280x800 DESKTOP three-panel, min text >= 12 CSS px (768x1024 ~22.5): ${JSON.stringify(rows)}`);
  await page.setViewportSize({ width: 1600, height: 1000 }); await page.waitForTimeout(150);
}
// Every viewport × the sweep screens. Geometry is built synchronously by nav.go; framing snaps on read.
for (const vp of SWEEP_VIEWPORTS) {
  await page.setViewportSize({ width: vp.width, height: vp.height }); await page.waitForTimeout(120);
  const bad = [];
  for (const name of SWEEP_SCREENS) {
    await showFixture(page, name);
    const f = await frame(page);
    if (!frameClean(f)) bad.push({ name, screen: f.screen, outside: f.outside.slice(0, 3), overlaps: f.overlaps, narrow: f.narrow, widest: f.widest, frameWide: f.frameWide });
    if (vp.named && f.narrow) { const r = await lint(page); if (!lintClean(r)) bad.push({ name, lint: lintSummary(r) }); }
    const o = await overlap(page); if (!overlapClean(o)) bad.push({ name, overlap: overlapSummary(o) });
  }
  ok(bad.length === 0, `framing ${vp.width}x${vp.height}: ${SWEEP_SCREENS.length} screens inside the viewport (24px fit), no panel overlap, no text/icon overlap, narrow (kit isNarrow) single panel >= 90% of the viewport width (or of the height-bound kit MOBILE frame width)${bad.length ? ' ' + JSON.stringify(bad.slice(0, 4)) : ''}`);
}
await page.setViewportSize({ width: 1600, height: 1000 }); await page.waitForTimeout(150);
await checkLayoutRules(page, 'flat');
// Derrick Dec 8 10:53 (fix-a lists): Account/Friends, multiplayer/U13 scroll lists, Country, next-release pages and Create
// song lists put their Up/Down as a centred pair beneath the list, only when it overflows (tools/list-arrows.mjs).
for (const vp of [{ width: 1600, height: 1000 }, { width: 390, height: 844 }]) {
  await page.setViewportSize(vp); await settle();
  const pairs = await checkListArrows(page);
  ok(pairs.every(r => r.ok), `list arrows ${vp.width}x${vp.height}: ${pairs.length} lists put Up/Down as a centred pair beneath the list only when it overflows: ${JSON.stringify(pairs.filter(r => !r.ok).concat(pairs.filter(r => r.ok)).slice(0, 4).map(r => ({ name: r.name, ok: r.ok, ...r.g })))}`);
}
await page.setViewportSize({ width: 1600, height: 1000 }); await settle();
// Kit 041f466: calibrationPanel({ caption: false }) draws no text in the ring, at idle or during the lock burst (no
// "Locked!" pill); "Calibrated!" shows below the ring; Next / the return still works. Webcam entry points here; VR
// (both-grip lock) in the IWER block (tools/calibration-text.mjs).
await page.evaluate(installRingTextHook);
for (const c of CALIBRATION_CASES.filter(c => !c.vr)) {
  const r = await runCalibrationCase(page, c);
  ok(r.ok, `calibration ${c.name}: no text in the ring at idle or during the lock burst (0.15/0.5/0.9), "Calibrated!" below the ring, ${c.after === 'next' ? 'Next' : 'return'} works: ${JSON.stringify({ follow: r.follow, idle: r.ring?.idle, samples: r.ring?.samples?.map(s => ({ at: s.at, p: s.p, ring: s.ring, burst: s.burst })), status: r.ring?.statusAtLock })}`);
}
await page.evaluate(() => window.__ml.nav.go('results', { played: 0, quit: true })); await settle();
// Observe real IWER controller input -> host queue -> PlayCanvas `select` dispatch. This is NOT physical permission proof.
async function checkPreviewXrIntents35(xp) {
  await xp.evaluate(() => {
    const ml = window.__ml, input = ml.menu.app.xr.input, xr = ml.menu.xr;
    const p = window.__mlXrIntent35 = { phase: null, events: 0, starts: 0, queued: 0, calls: [], selected: 0, how: null, selectedPhase: null, cancelOnQueue: false, cancelledPart: null,
      input, fire: input.fire, xr, runAfterSelect: xr.runAfterSelect, share: Object.getOwnPropertyDescriptor(navigator, 'share'), open: window.open };
    input.fire = function (type, ...args) { const prior = p.phase; p.phase = type; if (type === 'select') p.events++; if (type === 'selectstart') p.starts++;
      try { return p.fire.call(this, type, ...args); } finally { p.phase = prior; } };
    xr.runAfterSelect = function (...args) { p.queued++; const result = p.runAfterSelect.apply(this, args);
      // Synthetic route-removal fixture at the REAL enqueue boundary; never fake/drain the queue ourselves.
      if (p.cancelOnQueue) { p.cancelOnQueue = false; p.cancelledPart = p.item; ml.nav.go('home-v2', { panel: 'home' }); }
      return result; };
    Object.defineProperty(navigator, 'share', { configurable: true, value: payload => {
      p.calls.push({ kind: 'share', phase: p.phase, ...payload, outcome: 'rejected:AbortError' });
      return Promise.reject(new DOMException('IWER observation cancelled', 'AbortError')); } });
    window.open = function (url, ...args) { p.calls.push({ kind: 'report', phase: p.phase, url: String(url), args, outcome: 'blocked:null' }); return null; };
  });
  const preview = async () => {
    await xp.evaluate(() => { const ml = window.__ml; Object.assign(ml.state, { account: 'premium', input: 'vr', songOverrides: {} });
      Object.assign(ml.state.prefs, { mode: 'flow', charts: 'aerobeat' }); ml.state.prefs.options.difficulty = 'auto';
      ml.nav.go('home-v2-preview', { id: 'daily', from: 'home-v2', fromParams: { panel: 'home' } }); });
    await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 });
  };
  const frames = () => xp.evaluate(() => new Promise((resolve, reject) => {
    const app = window.__ml.menu.app; let count = 0;
    const timer = setTimeout(() => { app.off('update', tick); reject(new Error('No delivered XR update frames')); }, 10000);
    const tick = () => { if (++count >= 2) { clearTimeout(timer); app.off('update', tick); resolve(); } }; app.on('update', tick);
  }));
  const press = async (key, external = false, cancel = false) => {
    await xp.waitForFunction(() => window.__ml.settled() && !window.__ml.scrollBusy(), null, { timeout: 20000 });
    if (!await xp.evaluate(aimController, key)) return { key, missing: true };
    const hovered = await xp.waitForFunction(key => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === key && !i.disabled && i.target?.hover), key, { timeout: 6000 }).then(() => true).catch(() => false);
    if (!hovered) return { key, hovered: false };
    const before = await xp.evaluate(({ key, cancel }) => {
      const p = window.__mlXrIntent35, it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key);
      const target = window.__ml.menu.hands.targets.find(t => t.name === it.id);
      p.item = it; p.target = target; p.onSelect = target.onSelect; p.selected = 0; p.how = null; p.selectedPhase = null;
      p.cancelOnQueue = cancel; p.cancelledPart = null;
      target.onSelect = function (how) { p.selected++; p.how = how; p.selectedPhase = p.phase; return p.onSelect.call(this, how); };
      const r = { calls: p.calls.length, queued: p.queued, events: p.events, starts: p.starts };
      window.__xrDevice.controllers.right.updateButtonValue('trigger', 1); return r;
    }, { key, cancel });
    let pending;
    try {
      await xp.waitForFunction(starts => window.__mlXrIntent35.starts > starts, before.starts, { timeout: 6000 }).catch(() => {});
      await frames();
      // Scroll gestures deliberately select only on release; do not mislabel that native path as a missed press.
      pending = await xp.evaluate(() => { const p = window.__mlXrIntent35; return { queued: p.queued, calls: p.calls.length, selected: p.selected, how: p.how }; });
      await xp.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 0));
      await xp.waitForFunction(events => window.__mlXrIntent35.events > events, before.events, { timeout: 6000 }).catch(() => {});
      await frames(); // delivered released hands frames reset the rising-edge latch before another chevron press
      const after = await xp.evaluate(before => { const p = window.__mlXrIntent35, i = p.cancelledPart;
        return { starts: p.starts - before.starts, events: p.events - before.events, queued: p.queued - before.queued, selected: p.selected, how: p.how,
          selectedPhase: p.selectedPhase, calls: p.calls.slice(before.calls), removed: i && { alive: i.alive, removing: i.removing } }; }, before);
      return { key, selected: after.selected > 0, pending, before, after, external, cancel };
    } finally {
      await xp.evaluate(() => { const p = window.__mlXrIntent35; if (p.target) p.target.onSelect = p.onSelect;
        window.__xrDevice.controllers.right.updateButtonValue('trigger', 0); });
    }
  };
  // Scroll only through real IWER chevron presses, keeping the original native input path.
  const reveal = async (key, owner) => {
    for (let n = 0; n < 30; n++) {
      const s = await xp.evaluate(key => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === key && i.target), v = i?.scrollViewports?.[0];
        return !i ? null : { full: !i.hidden && (!v || (i.y - i.h / 2 >= v.y - .01 && i.y + i.h / 2 <= v.y + v.h + .01)), above: v && i.y - i.h / 2 < v.y }; }, key);
      if (!s || s.full) return;
      const r = await press(`${owner}-${s.above ? 'up' : 'down'}`); if (!r.selected) return;
    }
  };
  const externalOk = r => r.selected && r.after.selected === 1 && r.after.how === 'xr' && r.after.queued === 1
    && r.pending.calls === r.before.calls && r.after.starts === 1 && r.after.events === 1 && (r.cancel ? r.after.removed && (!r.after.removed.alive || r.after.removed.removing) && r.after.calls.length === 0
      : r.after.calls.length === 1 && r.after.calls[0].phase === 'select');
  const localOk = r => r.selected && r.after.how === 'xr' && r.after.selected === 1 && r.after.queued === 0 && r.after.starts === 1 && r.after.events === 1 && r.after.calls.length === 0;
  try {
    await preview(); await reveal('preview-share', 'preview-songs');
    const share = await press('preview-share', true);
    const xrShareUrl = share.after?.calls[0]?.url ? new URL(share.after.calls[0].url) : null, xrShareParams = JSON.parse(xrShareUrl?.searchParams.get('params') ?? 'null');
    ok(externalOk(share) && share.after.calls[0]?.kind === 'share' && xrShareParams?.id === 'daily' && xrShareParams.from === 'home-v2' && xrShareParams.fromParams?.panel === 'home'
      && Object.keys(xrShareParams).sort().join(',') === 'from,fromParams,id' && Object.keys(xrShareParams.fromParams).join(',') === 'panel'
      && [...xrShareUrl.searchParams.keys()].sort().join(',') === 'params,review,screen',
      `IWER native playlist Share uses exact JSON params + real host queue, browser boundary ONLY in actual select event (cancelled API, no permission claim): ${JSON.stringify(share)}`);
    await reveal('preview-report', 'preview-songs'); const menu = await press('preview-report');
    const panel = await xp.evaluate(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && !i.hidden && i.key === 'preview-report' && i.kind === 'panel'));
    ok(localOk(menu) && panel, `IWER Report toolbar opens real local kind:panel menu, not an external intent: ${JSON.stringify(menu)}`);
    await reveal('preview-report-option-copyright', 'preview-report-options'); const report = await press('preview-report-option-copyright', true);
    ok(externalOk(report) && report.after.calls[0]?.kind === 'report' && new URL(report.after.calls[0].url).searchParams.get('category') === 'copyright',
      `IWER native report category invokes host ONLY in actual select event (blocked popup, no permission claim): ${JSON.stringify(report)}`);
    await press('preview-overlay-close'); await reveal('preview-song-0', 'preview-songs'); const song = await press('preview-song-0');
    ok(localOk(song), `IWER song click is native/local before external intents: ${JSON.stringify(song)}`);
    await reveal('preview-song-share', 'preview-editor'); const songShare = await press('preview-song-share', true);
    ok(externalOk(songShare) && songShare.after.calls[0]?.kind === 'share' && !('url' in songShare.after.calls[0]), `IWER selected-song Share remains text-only and obeys select-event phase (no unsupported song deep link): ${JSON.stringify(songShare)}`);
    await reveal('preview-song-report', 'preview-editor'); await press('preview-song-report');
    await reveal('preview-report-option-other', 'preview-report-options'); const songReport = await press('preview-report-option-other', true);
    ok(externalOk(songReport) && songReport.after.calls[0]?.kind === 'report' && JSON.stringify(new URL(songReport.after.calls[0].url).searchParams.getAll('song')) === JSON.stringify(['0']),
      `IWER selected-song category obeys select-event phase and selected-song routing: ${JSON.stringify(songReport)}`);
    await press('preview-overlay-close'); await press('preview-song-close'); await reveal('preview-share', 'preview-songs');
    const cancelledShare = await press('preview-share', true, true);
    ok(externalOk(cancelledShare), `IWER queued Share is cancelled by synthetic route removal at its real native enqueue boundary: ${JSON.stringify(cancelledShare)}`);
    await preview(); await reveal('preview-report', 'preview-songs'); await press('preview-report');
    await reveal('preview-report-option-other', 'preview-report-options'); const cancelledReport = await press('preview-report-option-other', true, true);
    ok(externalOk(cancelledReport), `IWER queued report is cancelled by synthetic route removal at its real native enqueue boundary: ${JSON.stringify(cancelledReport)}`);
  } finally {
    // Remove any still-queued Preview owner BEFORE restoring real browser APIs, including assertion/timeout exits.
    await xp.evaluate(() => { window.__ml.nav.go('home-v2', { panel: 'home' }); window.__xrDevice.controllers.right.updateButtonValue('trigger', 0); });
    await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {});
    await xp.evaluate(() => { const p = window.__mlXrIntent35; p.input.fire = p.fire; p.xr.runAfterSelect = p.runAfterSelect; window.open = p.open;
      if (p.share) Object.defineProperty(navigator, 'share', p.share); else delete navigator.share;
      window.__xrDevice.controllers.right.updateButtonValue('trigger', 0); window.__xrDevice.controllers.right.quaternion.set(0, 1, 0, 0);
      delete window.__mlXrIntent35; });
  }
}
// IWER VR: world-fixed (no flat zoom); every sweep screen sits inside the 1600x1000 design frame.
{
  const xrContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  try {
    const xp = await xrContext.newPage();
    xp.on('pageerror', e => errors.push(`vr: ${e.message}`));
    await installLegibilityHooks(xp); await installOverlapHooks(xp);
    await xp.addInitScript({ content: readFileSync(iwerPath, 'utf8') + `;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
    const entered = await nativePreshellBoot(xp);
    ok(entered, 'IWER VR entered through the genuine native preshell');
    if (entered) {
      // Rule 6: an XR trigger press selects at once (no hold), once per press.
      await showFixture(xp, 'home');
      await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {}); await xp.waitForTimeout(400);
      const aimed = await xp.evaluate(aimController, 'v2-utility-sound');
      await xp.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'v2-utility-sound' && i.target?.hover), null, { timeout: 5000 }).catch(() => {});
      // Input decision, not render latency (tools/input-timing.mjs): selectstart → the target's onSelect.
      const press = aimed && await xp.evaluate(xrPressProbe, 'v2-utility-sound');
      ok(xrPressOk(press), `IWER XR trigger press selects immediately (selectstart → target onSelect < 200 ms, or <= 3 frames when frames >= 30 ms; no hold, once per press): ${JSON.stringify(press)}`);
      console.log(`  info IWER XR trigger: ${xrNote(press)}`);
      await checkPreviewXrIntents35(xp);
      await xp.evaluate(() => window.__xrDevice.controllers.right.quaternion.set(0, 1, 0, 0));
      // Derrick Dec 8 item 8 in VR: the controller ray hovering a tile shows the playlist card inside the VR frame.
      await showFixture(xp, 'home');
      await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {}); await xp.waitForTimeout(400);
      await xp.evaluate(() => {
        const ml = window.__ml, dev = window.__xrDevice, it = [...ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && !i.disabled && i.key === 'v2-card-1-1');
        const c = dev.controllers.right, R = ml.menu.context.camera.parent.getPosition(), head = dev.position;
        c.position.set(head.x + 0.15, head.y - 0.3, head.z - 0.2);
        const t = it.root.getPosition(), o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z };
        const L = Math.hypot(t.x - o.x, t.y - o.y, t.z - o.z), d = [(t.x - o.x) / L, (t.y - o.y) / L, (t.z - o.z) / L];
        const q = [d[1], -d[0], 0, 1 - d[2]], n = Math.hypot(...q); c.quaternion.set(...q.map(v => v / n));
      });
      await xp.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'v2-playlist-card' && !i.hidden
        && i.mats.every(m => (m.getParameter('uAlpha')?.data ?? 0) > 0.9)), null, { timeout: 5000 }).catch(() => {});
      const vrCard = await xp.evaluate(() => {
        const ml = window.__ml, l = ml.kit.layout, it = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-playlist-card');
        const src = [...ml.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-card-1-1');
        const rows = window.__mlTextSize.get(it.canvas) || [];
        return it && { ray: Boolean(src?.target?.hover), hidden: it.hidden, name: src?.playlist?.name, text: rows.map(r => r.text),
          legible: rows.length > 0 && rows.every(r => r.px >= ml.kit.metrics.TEXT_MIN - 0.01),
          inside: it.x - it.w / 2 >= l.left && it.x + it.w / 2 <= l.right && it.y - it.h / 2 >= l.top && it.y + it.h / 2 <= l.bottom };
      });
      ok(!!vrCard && vrCard.ray && !vrCard.hidden && vrCard.text[0] === vrCard.name && vrCard.text.some(t => / songs · \d+ min$/.test(t)) /* critic r3 275 wording: "20 songs · 63 min" */ && vrCard.inside && vrCard.legible,
        `IWER VR: controller-ray hover over a tile shows its playlist card (text >= VR TEXT_MIN) inside the VR frame: ${JSON.stringify(vrCard)}`);
      await xp.evaluate(() => window.__xrDevice.controllers.right.quaternion.set(0, 1, 0, 0));
      await xp.waitForTimeout(400);
      const fov0 = await xp.evaluate(() => window.__ml.menu.context.camera.camera.fov);
      const bad = [], vrMesh = { n: 0, bad: [] };
      for (const name of [...new Set([...SWEEP_SCREENS, ...LINT_SCREENS])].filter(n => !/^(ob-camera|ob-framing|ob-vr|ob-choice)$/.test(n))) {
        await showFixture(xp, name);
        // Read the landed frame: a revealing VR side-panel's scroll rows carry their pre-projection base until shown.
        await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 5000 }).catch(() => {});
        const f = await frame(xp), r = await lint(xp);
        if (!frameClean(f) || !lintClean(r)) bad.push({ name, screen: f.screen, outside: f.outside.slice(0, 3), overlaps: f.overlaps, lint: lintClean(r) ? null : lintSummary(r) });
        const o = await overlap(xp);
        ok(overlapClean(o), `no text/icon overlap on ${name} (IWER VR, ${o.screen})${overlapClean(o) ? '' : ' ' + overlapSummary(o)}`);
        const w = await meshWalk(xp); vrMesh.n++; if (!meshClean(w)) vrMesh.bad.push(`${name}: ${meshSummary(w)}`);
      }
      const fov1 = await xp.evaluate(() => window.__ml.menu.context.camera.camera.fov);
      ok(bad.length === 0, `IWER VR: every screen inside the world-fixed 1600x1000 frame, no overlap, legibility lint clean${bad.length ? ' ' + JSON.stringify(bad.slice(0, 4)) : ''}`);
      ok(Math.abs(fov1 - fov0) < 1e-6, `VR stays world-fixed: flat fit framing never touches the XR camera (${fov0} → ${fov1})`);
      await checkLayoutRules(xp, 'vr');
      // Parent email in VR (Derrick 17:01): the field opens the kit world keyboard in email mode (@ and . keys);
      // there is no Quest system-keyboard fallback. Fixture selects the state; the kit keys type the address.
      await showFixture(xp, 'u13-parent-email'); await xp.evaluate(() => { window.__ml.nav.params.email = ''; window.__ml.nav.refresh(); });
      await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {});
      await xp.evaluate(() => window.__ml.select('u13-email-field'));
      await xp.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'key-@'), null, { timeout: 5000 }).catch(() => {});
      await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {});
      const typed = await xp.evaluate(() => { for (const k of ['key-p', 'key-@', 'key-a', 'key-.', 'key-c', 'key-o']) window.__ml.select(k); return window.__ml.nav.params.email; });
      const vrEmail = await xp.evaluate(() => ({ keys: ['key-@', 'key-.', 'email-keyboard-done'].every(k => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === k)),
        system: [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'u13-email-keyboard') }));
      { const w = await meshWalk(xp); vrMesh.n++; if (!meshClean(w)) vrMesh.bad.push(`u13 email keyboard: ${meshSummary(w)}`); }
      ok(vrEmail.keys && !vrEmail.system && typed === 'p@a.co', `VR parent email uses the kit email keyboard (@ and . keys, Done), no system keyboard: typed ${typed}`);
      await xp.evaluate(() => window.__ml.select('email-keyboard-done'));
      // Quest 3 item 10: the Country search in VR opens the common kit keyboard, bounded inside the centre panel.
      await showFixture(xp, 'ob-country'); await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {});
      await xp.evaluate(() => window.__ml.select('country-field'));
      await xp.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'search-keyboard-done'), null, { timeout: 5000 }).catch(() => {});
      await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {});
      const vrCountry = await countryContained(xp);
      { const w = await meshWalk(xp); vrMesh.n++; if (!meshClean(w)) vrMesh.bad.push(`country keyboard: ${meshSummary(w)}`); }
      const vrTyped = await xp.evaluate(() => { for (const k of ['key-u', 'key-a', 'key-e']) window.__ml.select(k); return { query: window.__ml.nav.params.query }; });
      ok(vrCountry.ok && vrCountry.keys >= 26 && vrTyped.query === 'uae', `VR Country: the kit keyboard (and Done) sits inside the centre panel's 24px inner edge and types "uae": ${JSON.stringify({ ...vrCountry, ...vrTyped })}`);
      await xp.evaluate(() => window.__ml.select('search-keyboard-done')); await xp.waitForTimeout(400);
      // Done returns to the list; selecting its first row picks the alias's country.
      await xp.evaluate(() => window.__ml.select('country-row-0')); await xp.waitForTimeout(200);
      const vrPick = await xp.evaluate(() => ({ typing: window.__ml.nav.params.typing, code: window.__ml.nav.params.code, row: Boolean([...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'country-row-0')) }));
      ok(vrPick.row && !vrPick.typing && vrPick.code === 'AE', `VR Country: Done returns to the list and its first row for "uae" is United Arab Emirates: ${JSON.stringify(vrPick)}`);
      // Render policy with the Search world keyboard replacing the results (Search tab field), then the VR summary.
      await showFixture(xp, 'search');
      await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {});
      await xp.evaluate(() => window.__ml.select('search-field'));
      await xp.waitForFunction(() => [...window.__ml.kit.items].some(i => i.alive && !i.removing && i.key === 'search-keyboard-done'), null, { timeout: 5000 }).catch(() => {});
      { const w = await meshWalk(xp); vrMesh.n++; if (!meshClean(w)) vrMesh.bad.push(`search keyboard: ${meshSummary(w)}`); }
      await xp.evaluate(() => window.__ml.select('search-keyboard-done'));
      ok(vrMesh.bad.length === 0, `IWER VR kit render policy on every mesh: ${vrMesh.n} states incl. email/Country/Search world keyboards${vrMesh.bad.length ? ' ' + JSON.stringify(vrMesh.bad.slice(0, 4)) : ''}`);
      // Quest 3 item 16: VR's wider bar shows all seven sections too.
      await showFixture(xp, 'home'); await xp.waitForTimeout(500);
      const vrNav = await navItemKeys(xp);
      ok(JSON.stringify(vrNav) === JSON.stringify(NAV_SEVEN), `VR bottom nav: ${NAV_SEVEN.join(' · ')} with no More: ${JSON.stringify(vrNav)}`);
      // Derrick Dec 8 19:56 in VR: the gameplay sign animates smoothly on XR frames and sits behind the notes.
      await xp.evaluate(js => (0, eval)(js), START_RUN('off'));
      await xp.waitForFunction(() => window.__ml.nav.current === 'play' && window.__mlRun.world?.sign?.e.enabled, null, { timeout: 10000 }).catch(() => {});
      await xp.waitForTimeout(1200);
      for (const r of await runSignChecks(xp)) ok(r.ok, `IWER VR: ${r.name}: ${JSON.stringify(r.detail)}`);
      await xp.evaluate(() => window.__ml.nav.go('results', { played: 0, quit: true })); await xp.waitForTimeout(400);
      // VR calibration (Derrick Quest 3 review Dec 7 12:22, items 3 and 5): no auto T-pose lock in VR. The ring
      // fills only while BOTH grips (squeeze, gamepad button 1) are held; releasing either resets it; after a lock,
      // releasing and re-holding both grips recalibrates on the same screen. IWER drives the real controller buttons.
      const grip = (hand, v) => xp.evaluate(([hand, v]) => window.__xrDevice.controllers[hand].updateButtonValue('squeeze', v), [hand, v]);
      const ring = () => xp.evaluate(() => { const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing), r = live.find(i => i.key === 'tpose-ring'), n = live.find(i => i.key === 'ob-next');
        return { screen: window.__screen, progress: r?.progress ?? null, done: Boolean(r?.done), next: n ? !n.disabled : null, calibrated: window.__ml.state.calibrated,
          subtitle: (window.__mlTextSize?.get(live.find(i => i.key === 'calibration-header')?.canvas) || []).map(r => r.text).join(' ') }; });
      await xp.evaluate(() => { const ml = window.__ml; Object.assign(ml.state, { input: 'vr', calibrated: false, account: 'guest' }); ml.nav.go('tpose', {}); });
      await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {});
      await xp.waitForTimeout(3800);
      const idle = await ring();
      ok(idle.screen === 'tpose' && idle.progress === 0 && !idle.done && idle.next === false && !idle.calibrated,
        `VR calibration: no auto-start or lock without grips (3.8 s idle): ${JSON.stringify(idle)}`);
      const copy = await xp.evaluate(() => window.__ml.CALIBRATION_VR_COPY);
      ok(copy === 'Arms out to the sides and hold the grips on your controllers.' && idle.subtitle.includes('hold the grips'),
        `VR calibration copy comes from CALIBRATION_VR_COPY: ${JSON.stringify({ copy, drawn: idle.subtitle })}`);
      await grip('right', 1); await xp.waitForTimeout(1200);
      const one = await ring();
      ok(one.progress === 0 && !one.done, `VR calibration: one grip alone does not start the lock: ${JSON.stringify(one)}`);
      await grip('left', 1); await xp.waitForTimeout(1500);
      const half = await ring();
      await grip('left', 0); await xp.waitForTimeout(300);
      const released = await ring();
      ok(half.progress > 0.2 && half.progress < 1 && !half.done && released.progress === 0 && !released.done,
        `VR calibration: both grips start the fill; releasing either resets it: ${JSON.stringify({ half, released })}`);
      await grip('left', 1); await xp.waitForTimeout(3600);
      const locked = await ring();
      ok(locked.done && locked.calibrated && locked.progress === 1, `VR calibration: holding both grips for 3 s locks the T-pose: ${JSON.stringify(locked)}`);
      await xp.waitForTimeout(1200);
      const afterLock = await ring();
      ok(afterLock.next === true && afterLock.done, `VR calibration: after the lock celebration Next is enabled while the grips stay held (no immediate re-run): ${JSON.stringify(afterLock)}`);
      await grip('right', 0); await grip('left', 0);
      // Wait on state, not fixed sleeps: the 50 ms grip poll must see the release before a re-hold counts (loaded hosts).
      await xp.waitForTimeout(500);
      const kept = await ring();
      await grip('right', 1); await grip('left', 1);
      await xp.waitForFunction(() => { const r = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'tpose-ring'); return r && !r.done && r.progress > 0; }, null, { timeout: 2500 }).catch(() => {});
      const again = await ring();
      ok(kept.done && again.screen === 'tpose' && !again.done && again.progress > 0 && again.progress < 1 && again.next === false,
        `VR calibration: releasing and re-holding both grips recalibrates on the same screen: ${JSON.stringify({ kept, again })}`);
      await xp.waitForTimeout(3600);
      const relocked = await ring();
      ok(relocked.done && relocked.screen === 'tpose', `VR calibration: the recalibration locks again on the same screen: ${JSON.stringify(relocked)}`);
      await grip('right', 0); await grip('left', 0);
      // Kit 041f466 in VR: after a both-grip lock no text is drawn in the ring (idle or burst) at any entry point.
      await xp.evaluate(installRingTextHook); await xp.waitForTimeout(400);
      for (const c of CALIBRATION_CASES.filter(c => c.vr)) {
        const r = await runCalibrationCase(xp, c);
        ok(r.ok, `VR calibration ${c.name}: no text in the ring at idle or during the both-grip lock burst, "Calibrated!" below the ring, ${c.after === 'next' ? 'Next' : 'return'} works: ${JSON.stringify({ follow: r.follow, idle: r.ring?.idle, samples: r.ring?.samples?.map(s => ({ at: s.at, p: s.p, ring: s.ring, burst: s.burst })), status: r.ring?.statusAtLock })}`);
      }
    }
  } finally { await xrContext.close(); }
}
// Common UI kit only (Derrick Dec 6 16:46): visit every reachable Home v2 state — each approved fixture in
// tools/legibility.mjs (all Demo actions, Settings pages, ceremony, Pause/Between/Results, account pages)
// plus one step through every live target and Demo action — and fail on any legacy renderer: glass
// pill/bubble/ring parts, cloud-mat plates, panels not painted with the kit fillPanel, or stray DOM.
// Layout rules (Derrick Dec 7 18:46; probes in tools/layout-rules.mjs). Flat: across the named sweep viewports,
// (a) a resize WITHOUT navigating reflows the shared bars and centre panels onto kit.layout within 500 ms;
// (b) every centre panel lies between the top bar bottom + gap and the bottom bar top - gap;
// (c) every scroll list hides its chevrons when all items fit (shows them otherwise) and fills its panel.
// VR (IWER, world-fixed): (b) and (c) on the same screens at the VR layout.
async function checkLayoutRules(p, mode) {
  // Vertical lists in Search, Playlist preview and Theme. Avatar is title-only pending review.
  const MINE_LISTS = '^(search-(filter|results|songs)|preview-(modifiers|songs)|theme)-(up|down)$';
  const SCREENS = ['home', 'home-activity', 'home-community', 'search', 'preview', 'preview-modifiers', 'settings', 'theme', 'library', 'settings-avatar'];
  const VIEWPORTS = [[390, 844], [768, 1024], [1280, 800], [1600, 1000], [2560, 1080]].map(([width, height]) => ({ width, height }));
  const settled = () => p.waitForFunction(() => window.__ml.settled() && !window.__ml.scrollBusy?.(), null, { timeout: 20000 }).catch(() => {});
  const rules = async label => {
    await settled();
    const all = panelViolations(await layoutFacts(p)), lists = await scrollLists(p);
    const bad = all.filter(v => !v.kitGap), kit = all.filter(v => v.kitGap);
    ok(bad.length === 0, `layout ${label}: bars on kit.layout; centre panels inside kit.layout.centre with drawn rims >= the kit gap from both bars: ${bad.length ? JSON.stringify(bad.slice(0, 4)) : 'ok'}`);
    // Kit gap (reported, not worked around): the kit yaws VR side panels about their centre, so the outer edge draws
    // past the item bounds toward the bars. The host bounds above still pass.
    if (kit.length) ok(false, `layout ${label}: KIT GAP: VR side-panel yaw draws the frame rim within the kit gap of a bar: ${JSON.stringify(kit.slice(0, 4))}`);
    ok(lists.every(l => l.ok), `layout ${label}: ${lists.length} scroll list(s) hide chevrons when they fit and fill their panel: ${JSON.stringify(lists.filter(l => !l.ok).concat(lists.filter(l => l.ok)).slice(0, 4))}`);
    // Derrick Dec 8 10:53 (4): chevrons are a centred pair beneath their list (fix-b lists; other owners reported).
    const beneath = await chevronsBeneath(p, MINE_LISTS);
    ok(beneath.every(l => l.ok), `layout ${label}: ${beneath.length} list(s) put their Up/Down chevrons as a centred pair beneath the list: ${JSON.stringify(beneath.filter(l => !l.ok).concat(beneath.filter(l => l.ok)).slice(0, 4))}`);
  };
  if (mode === 'vr') {
    for (const name of SCREENS) { await showFixture(p, name); await rules(`VR ${name}`); }
    // Single-panel pages (Settings, Audio, Account, Multiplayer, Weekly goal, next-release pages, Lobby…) span the
    // live VR centre width (kit.layout.centre.w, capped at the profile reading width tokens VR_PAGE_W), not 760.
    const pages = [];
    for (const name of ['settings', 'audio', 'account', 'settings-multiplayer', 'weekly-goal', 'next-options', 'lobby', 'u13-family']) {
      await showFixture(p, name);
      pages.push(await p.evaluate(name => {
        const ml = window.__ml, c = ml.kit.layout.centre, m = ml.kit.metrics;
        const want = Math.min(c.w, 40 * m.BODY + 48);
        const panels = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.kind === 'panel' && !i.keep && i.w >= 300 && i.h >= 300);
        return { name, centre: c.w, want, widths: panels.map(i => [i.key, i.w]), ok: panels.length === 1 && Math.abs(panels[0].w - want) < 0.5 };
      }, name));
    }
    ok(pages.every(r => r.ok), `VR page panels span the live centre width (kit.layout.centre.w, reading-width cap): ${JSON.stringify(pages.filter(r => !r.ok).concat(pages.filter(r => r.ok)).slice(0, 4))}`);
    // Row text follows the live VR profile, not DESKTOP scalars: each live row/button draws its first (title) text at
    // >= LABEL_SM (between BODY and TEXT_MIN) and the page heading at H2; nothing on a target falls below TEXT_MIN.
    const rowFonts = [];
    for (const name of ['settings', 'settings-multiplayer', 'account', 'notifications', 'privacy', 'settings-input', 'weekly-goal', 'u13-family']) {
      await showFixture(p, name); await p.waitForTimeout(150);
      rowFonts.push(await p.evaluate(name => {
        const ml = window.__ml, m = ml.kit.metrics, label = Math.round((m.BODY + m.TEXT_MIN) / 2), bad = [];
        for (const i of [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && !i.keep && i.target && i.h >= m.TARGET_MIN - 0.5)) {
          const k0 = i.canvas.width / i.w, rows = (window.__mlTextSize?.get(i.canvas) || []).map(t => ({ text: t.text, px: t.px * t.k / k0 })).filter(t => /\w/.test(t.text));
          const title = rows.reduce((a, t) => (t.px > (a?.px ?? 0) ? t : a), null);
          if (title && title.px < label - 0.5) bad.push([i.key, title.text.slice(0, 24), Math.round(title.px)]);
          if (rows.some(t => t.px < m.TEXT_MIN - 0.5)) bad.push([i.key, 'below TEXT_MIN']);
        }
        return { name, BODY: m.BODY, LABEL_SM: label, bad };
      }, name));
    }
    ok(rowFonts.every(r => !r.bad.length), `VR page rows draw titles from the live profile (>= LABEL_SM, not DESKTOP scalars): ${JSON.stringify(rowFonts.filter(r => r.bad.length).slice(0, 3))}`);
    // Critic r1 140/141: every weekly-goal day choice draws its number at >= H3 and its 'day(s)' label at >= LABEL_SM
    // in VR (live profile), both inside the cell, and the row stays clear of the Save button.
    await showFixture(p, 'weekly-goal'); await p.waitForTimeout(150);
    const weekly = await p.evaluate(() => {
      const ml = window.__ml, m = ml.kit.metrics, label = Math.round((m.BODY + m.TEXT_MIN) / 2), live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden);
      const cells = live.filter(i => /^weekly-goal-\d$/.test(i.key)), save = live.find(i => i.key === 'weekly-goal-save');
      return { profile: m.id, LABEL_SM: label, H3: m.H3, cells: cells.map(i => {
        const k0 = i.canvas.width / i.w, rows = (window.__mlTextSize?.get(i.canvas) || []).map(t => ({ text: t.text, px: Math.round(t.px * t.k / k0) }));
        return { key: i.key, num: rows.find(t => /^\d$/.test(t.text))?.px ?? 0, label: rows.find(t => /^days?$/.test(t.text))?.px ?? null, bottom: i.y + i.h / 2 };
      }), saveTop: save ? save.y - save.h / 2 : null };
    });
    ok(weekly.profile === 'vr' && weekly.cells.length === 7 && weekly.cells.every(c => c.num >= weekly.H3 - 0.5 && (c.label === null || c.label >= weekly.LABEL_SM - 0.5))
      && weekly.cells.filter(c => c.label !== null).length === 6 && weekly.cells.every(c => weekly.saveTop === null || c.bottom <= weekly.saveTop - 16),
      `VR weekly goal: day numbers >= H3 and 'day(s)' labels >= LABEL_SM (live tokens), clear of Save: ${JSON.stringify(weekly)}`);
    return;
  }
  for (const start of ['home', 'search']) {
    await p.setViewportSize(VIEWPORTS[3]); await p.waitForTimeout(300);
    await showFixture(p, start); await settled();
    for (const vp of [...VIEWPORTS, VIEWPORTS[3]]) {
      const r = await resizeReflow(p, vp);
      ok(r.ms < 500, `live resize ${start} → ${vp.width}x${vp.height} (no navigation): bars and centre panels reflow onto kit.layout in ${Math.round(r.ms)} ms (< 500): ${JSON.stringify(r)}`);
    }
  }
  for (const vp of VIEWPORTS) {
    await p.setViewportSize(vp); await p.waitForTimeout(300);
    for (const name of SCREENS) { await showFixture(p, name); await rules(`${vp.width}x${vp.height} ${name}`); }
  }
  await p.setViewportSize({ width: 1600, height: 1000 }); await p.waitForTimeout(300);
}
async function checkNoLegacyRenderer() {
  await page.setViewportSize({ width: 1600, height: 1000 }); await settle();
  const offenders = new Map(), screens = new Set(), meshBad = new Map();
  // Kit render policy on every mesh of every crawled state (Derrick Dec 7 18:53; tools/style-audit.mjs meshWalk).
  // The crawl replays each edge synchronously, so every state is read mid screen transition (old parts fading out).
  const meshNote = (label, w) => { if (!meshClean(w) && !meshBad.has(label)) meshBad.set(label, meshSummary(w)); };
  const r = await styleCrawl(page, { depth: Number(process.env.STYLE_DEPTH ?? 1), perScreen: 2, max: 2000, onState: (st, a, w) => {
    screens.add(st.screen);
    if (!auditClean(a) && !offenders.has(st.screen)) offenders.set(st.screen, `${st.fixture} > ${st.path.join(' > ')} ${auditSummary(a)}`);
    meshNote(`${st.screen} (${st.fixture} > ${st.path.join(' > ')})`, w);
  } });
  ok(r.states > 100 && screens.size > 40, `style audit crawled ${r.states} Home v2 states over ${screens.size} screens`);
  ok(offenders.size === 0, `no legacy renderer on any reachable Home v2 state${offenders.size ? ': ' + JSON.stringify(Object.fromEntries(offenders)) : ''}`);
  // Named states the crawl cannot reach by replay: real hover tooltip, locked Premium toast, phone More modal, a list
  // mid scroll tween, a screen transition mid fade, and a theme reskin in place (and back). XR keyboards: VR block.
  const extra = [];
  const walk = async label => { const w = await meshWalk(page); extra.push(label); meshNote(label, w); return w; };
  const at = async (fixture, vp = { width: 1600, height: 1000 }) => { await page.setViewportSize(vp); await showFixture(page, fixture); await settle(); };
  await at('search'); await click('search-results-down'); await walk('search · results mid scroll tween'); await settle(); await walk('search · results scrolled');
  const tab = await page.evaluate(() => { const i = [...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'search-tab-artist'); const r = i && window.__ml.menu.hands.targetsOnScreen()[i.id]; return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; });
  if (tab) { await page.mouse.move(tab.x, tab.y); await page.waitForTimeout(600); await walk('search · hover tooltip'); await page.mouse.move(-10, -10); }
  // Free account (fixture 'theme'): Switch theme is Premium-locked (Derrick 08:46). Reset the current theme first, or
  // the selected Winter row is already current and its CTA is inactive (disabled), not locked. Real click → Premium toast.
  await page.evaluate(() => window.__ml.applyTheme('frutiger-aqua')); await at('theme');
  await click('theme-switch'); await page.waitForTimeout(300);
  const lock = await page.evaluate(() => ({ account: window.__ml.state.account, theme: window.__ml.state.theme,
    locked: Boolean([...window.__ml.kit.items].find(i => i.alive && !i.removing && i.key === 'theme-switch')?.locked) }));
  ok(lock.account !== 'premium' && lock.locked && await hasToast() && lock.theme === 'frutiger-aqua', `free account: Switch theme is Premium-locked (Premium toast, theme unchanged): ${JSON.stringify(lock)}`);
  await walk('theme · locked Premium toast'); await waitForHeader();
  await page.evaluate(() => window.__ml.applyTheme('winter-holidays')); await walk('theme · reskin to Winter Holidays (in place)'); await settle(); await walk('theme · Winter Holidays settled');
  await page.evaluate(() => window.__ml.applyTheme('frutiger-aqua')); await walk('theme · reskin back to Frutiger Aqua'); await settle();
  await at('home'); await page.evaluate(() => window.__ml.nav.go('home-v2', { panel: 'search' })); await walk('home → search mid transition');
  await page.waitForTimeout(120); await walk('home → search transition frames'); await settle();
  await at('home', { width: 390, height: 844 });
  if (await part('v2-nav-more')) { await click('v2-nav-more'); await settle(); await walk('390x844 home · More modal open'); await click('v2-nav-more'); await settle(); }
  await at('search', { width: 390, height: 844 }); await walk('390x844 search');
  await page.setViewportSize({ width: 1600, height: 1000 }); await settle();
  // Negative control: the walk must see a depthWrite plate and a duplicated drawOrder (then both are restored).
  await at('home');
  // Fault, walk and restore in one task: the kit re-applies its policy and re-sorts on its next update.
  const { control, flagged } = await page.evaluate(`(() => {
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.root.enabled), a = live[0], b = live[1];
    const m = a.plateMat, mi = b.plate.render.meshInstances[0], order = mi.drawOrder;
    m.depthWrite = true; mi.drawOrder = a.plate.render.meshInstances[0].drawOrder;
    const flagged = (${WALK.toString()})();
    m.depthWrite = false; mi.drawOrder = order;
    return { control: { a: a.key, b: b.key, order }, flagged };
  })()`);
  const restored = await meshWalk(page);
  ok(flagged.policy.some(v => v.key === control.a && /depthWrite/.test(v.why)) && flagged.duplicates.some(d => d.keys.includes(control.b)) && meshClean(restored),
    `mesh walk negative control: flags a depthWrite plate and a duplicate drawOrder, clean once restored ${JSON.stringify({ control, n: [flagged.policy.length, flagged.duplicates.length], restored: meshClean(restored) })}`);
  ok(meshBad.size === 0, `kit render policy on every mesh: ${r.states} crawled states + ${extra.length} named states (uiLayer, depthWrite off, no depth bias, depthTest unless overlay/corner, unique drawOrder, parent before child)${meshBad.size ? ': ' + JSON.stringify(Object.fromEntries([...meshBad].slice(0, 6))) + (meshBad.size > 6 ? ` +${meshBad.size - 6}` : '') : ''}`);
}
console.log('Home v2 · common UI kit only (no legacy renderer on any reachable state)');
await checkNoLegacyRenderer();
} // Home v2 focused journeys

if (nextReleaseOnly) {
console.log('Next-release candidate · fixtures establish setup only; all actions below use actual mouse targets');
// Read observed canvas text and exported page-local state, never invoke handlers/select().
// Match actual drawn prose within ONE part across its wrapped canvas rows, not across unrelated panels.
// The re-laid-out Settings pages (legibility tokens) split into tabs and pages of whole rows. reveal()
// reaches a control through the page's own tab buttons and page chevrons (actual mouse), never state.
const NK_SCREENS = new Set(['next-options', 'next-themes', 'next-ghosts', 'next-form', 'next-recording', 'next-feedback']);
const liveKeys = () => page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden).map(i => i.key));
const usable = async name => { const p = await part(name); return Boolean(p && p.interactive); };
async function reveal(name) {
  const prefix = await screen();
  if (!NK_SCREENS.has(prefix) || (await liveKeys()).includes(name)) return;
  if (await page.evaluate(n => window.__ml.demo?.actions.some(a => a.name === n), name)) return; // Demo actions are not page parts
  const pages = async () => {
    while (await usable(prefix + '-page-up')) { await click(prefix + '-page-up'); await settle(); }
    if ((await liveKeys()).includes(name)) return true;
    while (await usable(prefix + '-page-down')) { await click(prefix + '-page-down'); await settle(); if ((await liveKeys()).includes(name)) return true; }
    return false;
  };
  if (await pages()) return;
  for (const tab of (await liveKeys()).filter(k => k?.startsWith(prefix + '-tab-'))) {
    if ((await part(tab))?.accent) continue;
    await click(tab); await settle();
    if ((await liveKeys()).includes(name) || await pages()) return;
  }
}
const shown = async name => { await reveal(name); return part(name); };
revealHook = reveal;
const textHas = async (name, fragment) => (await shown(name))?.text.join(' ').replace(/\s+/g, ' ').includes(fragment) === true;
const nextOptions = () => page.evaluate(() => { const s = window.__ml.nextOptionsState; return { ...s, effective: { ...s.effective } }; });
const nextForm = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__ml.nextFormState)));
const ghost = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__ml.nextSocialState.ghosts)));
async function checkpoint() { await settle(); await checkText(); }
async function change(name) { await reveal(name); await click(name); await checkpoint(); }
async function disabledReason(name, reason) {
  const p = await shown(name);
  ok(p?.disabled === true && !p.interactive && p.sub === reason, `${name} disabled with explicit reason: ${reason}`);
  const before = JSON.stringify(await nextOptions());
  await click(name); await settle();
  ok(await screen() === 'next-options' && JSON.stringify(await nextOptions()) === before, `${name} ignores actual mouse activation while disabled`);
}
async function setupFixture(route, params = {}, patch = {}) {
  console.log('  fixture setup:', route, JSON.stringify(params));
  await page.evaluate(([route, params, patch]) => { Object.assign(window.__ml.state, patch); window.__ml.nav.go(route, params); }, [route, params, patch]);
  await checkpoint();
}
// First-run permission, blocked recovery, framing Back and automatic calibration.
ok(await screen() === 'setup', 'next review starts at native first-run Welcome');
await step('setup-webcam', 'setup'); await step('ob-next', 'setup-webcam');
await step('mock-camera-blocked', 'setup-webcam');
ok(await textHas('camera-preview', 'The camera is blocked'), 'blocked permission does not claim camera access');
await step('ob-next', 'setup-webcam');
await watchCalibrationLock();
await allowToTpose('next-release first run'); await checkpoint();
await checkCalibrationLock('next-release first-run calibration');
await finishFirstRunOnboarding('next-home', 'next-release first run');
await checkpoint();
ok(await page.evaluate(() => window.__ml.state.calibrated && window.__ml.state.input === 'webcam'), 'native calibration completes before Home');
for (const [i, label] of ['Popular', 'For You', 'Newest', 'Top Rated'].entries()) ok(await textHas('next-row-' + i, label), `Home has ${label} automatic row`);
ok(await part('daily') === null && await part('next-card-daily') === null, 'no replacement Daily hero');
ok(await textHas('next-ratings-unavailable', 'No ratings yet'), 'unavailable Top Rated has a finished-product empty state, not invented ratings');
const forYouCards = await page.evaluate(() => [...window.__ml.kit.items].filter(i => i.alive && !i.removing && i.key === 'next-card-next-for-you').length);
ok(forYouCards === 1, 'For You renders exactly ONE automatic workout, not a recommendation list');
const snapshot = await page.evaluate(() => window.__ml.nextHomeState.sample);
ok(snapshot.state === 'ready' && snapshot.basis === 'popular-fallback' && snapshot.workout.algorithmVersion === 'for-you-v1'
  && snapshot.workout.songs.length === 4 && snapshot.workout.songs.every(s => s.provider === 'beatsaver' && s.mapId && s.seconds > 0), 'ready For You fixture retains actual public snapshot basis and provider metadata');
await step('next-card-next-for-you', 'next-preview');
ok(await textHas('next-preview-source', 'Automatic workout') && !await textHas('next-preview-source', 'for-you-v1'), 'For You preview shows product-facing owner; approved no-DX change removes algorithm metadata from rendering');
for (let i = 0; i < snapshot.workout.songs.length; i++) ok(await textHas('next-preview-song-' + i, snapshot.workout.songs[i].title), `snapshot song ${i + 1} is actually drawn`);
ok((await part('next-save'))?.label === 'Sign in to save', 'guest can preview public workout but must sign in to save');
await step('next-save', 'signin'); await step('back', 'next-home');
for (const [row, id] of [['Popular', 'next-public-1'], ['Newest', 'next-public-4']]) {
  const before = await page.evaluate(() => window.__screenLog.length);
  await step('next-card-' + id, 'next-preview');
  ok(await page.evaluate(([id, before]) => window.__ml.nav.params.id === id && JSON.stringify(window.__screenLog.slice(before)) === JSON.stringify(['next-preview']), [id, before])
    && Boolean(await part('next-preview-play')), `${row} native card opens its public preview, never automatic Play`);
  await step('next-back', 'next-home');
}
// Explicit feed setup is not request proof; real Retry must change the visible state.
for (const [feed, message] of [['loading', 'Finding your workout'], ['insufficient_catalog', 'No suitable workout'], ['error', 'For You is unavailable'], ['forbidden_tier', 'Account access restricted']]) {
  await page.evaluate(feed => { window.__ml.nextHomeState.feed = feed; window.__ml.nav.go('next-home'); }, feed); await checkpoint();
  ok(await textHas('next-feed-message', message) && await part('next-card-next-for-you') === null && await part('daily') === null, `${feed} has distinct message, no invented workout or Daily fallback`);
  if (['insufficient_catalog', 'error'].includes(feed)) { await change('next-feed-retry'); ok(Boolean(await part('next-card-next-for-you')), `${feed} Retry restores visible snapshot workout`); }
  else ok(await part('next-feed-retry') === null, `${feed} does not expose an inappropriate Retry`);
}
await page.evaluate(() => { window.__ml.nextHomeState.feed = 'ready'; window.__ml.nav.go('next-home'); }); await checkpoint();
await step('next-library', 'next-library');
ok(Boolean(await part('next-card-next-public-1')) && (await part('next-card-next-public-1'))?.locked === false, 'guest public Community catalog is not subscription-locked');
await step('next-library-tab-1', 'next-library'); ok(await textHas('next-beatsaver-state', 'connection unavailable'), 'unavailable public provider is not a fabricated private mirror');
await change('next-beatsaver-retry');
await step('next-library-tab-3', 'next-library'); ok(await textHas('next-private-signin', 'Sign in'), 'guest private Shared is not public content');
await step('next-library-tab-0', 'next-library'); await step('next-card-next-public-1', 'next-preview');
await step('next-preview-options', 'next-options'); await step('next-options-back', 'next-preview'); await step('next-back', 'next-library');
ok(await page.evaluate(() => window.__ml.nav.params.tab === 'Community'), 'Options Back → preview Back preserves Library tab');
await step('next-back', 'next-home');
await demoAction('account-free'); await checkpoint(); // explicit native Demo choice replaces old cycling tier button
ok(await page.evaluate(() => window.__ml.state.account === 'free'), 'labelled mock tier selects Free setup');
for (let i = 1; i <= 5; i++) {
  await setupFixture('next-preview', { id: `next-public-${i}`, from: 'next-home' });
  await change('next-save');
  ok(await page.evaluate(i => window.__ml.nextHomeState.saved.size === i, i), `Free native Save stores playlist ${i} of 5`);
}
await setupFixture('next-preview', { id: 'next-public-6', from: 'next-home' });
ok((await part('next-save'))?.disabled && (await part('next-save'))?.label === 'Free limit: 5 saved', 'sixth Free save disabled at five, not public playback');
await step('next-preview-options', 'next-options');
for (const name of ['mode-boxing']) await disabledReason('next-options-' + name, 'Pro required');
// Mirror and Playback Speed are Playlist preview modifiers now (Derrick Dec 9 08:55): no rows or choices here.
ok(await page.evaluate(() => ![...window.__ml.kit.items].some(i => i.alive && !i.removing && /^next-options-(speed|mirror)/.test(i.key ?? ''))),
  'Workout options has no Mirror or Speed rows/choices (they are Playlist preview modifiers)');
ok(await textHas('next-options-difficulty-info', 'Pro required'), 'Free fixed difficulty explains Pro requirement');
ok((await shown('next-options-difficulty-3'))?.disabled, 'Free fixed difficulty disabled');
await change('next-options-no-obstacles'); await change('next-options-no-bombs'); await change('next-options-one-handed-left');
let o = await nextOptions(); ok(o.noObstacles && o.noBombs && o.oneHanded === 'left', 'Free obstacles, Flow bombs and selected wrist change through native controls');
await change('next-options-mock-account'); // Free -> Pro fixture
await change('next-options-one-handed-off');
// A saved Mirror (now set from the Playlist preview modifiers) still blocks a one-handed wrist here, without auto switching.
await page.evaluate(() => { window.__ml.state.prefs.modifiers.mirror = true; window.__ml.nav.refresh(); }); await checkpoint();
await disabledReason('next-options-one-handed-left', 'Saved Mirror is on');
await disabledReason('next-options-one-handed-right', 'Saved Mirror is on');
await page.evaluate(() => { window.__ml.state.prefs.modifiers.mirror = false; window.__ml.nav.refresh(); }); await checkpoint();
await change('next-options-mode-boxing');
await disabledReason('next-options-no-bombs', 'Flow only · not a Pro lock');
o = await nextOptions(); ok(o.noBombs && !('noBombs' in o.effective), 'Boxing retains desired No Bombs but does not apply a Flow-only modifier');
const kneesBeforeSeated = (await nextOptions()).knees;
await change('next-options-seated'); o = await nextOptions(); ok(o.seated && o.knees === kneesBeforeSeated && o.effective.knees === kneesBeforeSeated, 'approved Seated correction preserves knee/overhead-grab choice');
await change('next-options-knees'); o = await nextOptions(); ok(o.seated && o.knees !== kneesBeforeSeated && o.effective.knees === o.knees, 'Seated permits changing knee/overhead-grab choice');
await change('next-options-seated'); o = await nextOptions(); ok(!o.seated && o.knees !== kneesBeforeSeated, 'standing preserves the selected choice');
await change('next-options-knees'); await change('next-options-difficulty-3');
const desired = await nextOptions();
for (const phase of ['calibration', 'play', 'pause']) {
  // Phase is a labelled source fixture, never an actual workout/recording claim.
  await page.evaluate(phase => { window.__ml.nextOptionsState.phase = phase; window.__ml.nav.refresh(); }, phase); await checkpoint();
  await disabledReason('next-options-seated', 'Stop to change'); await disabledReason('next-options-mode-boxing', 'Stop to change');
  ok((await shown('next-options-difficulty-3'))?.disabled, `${phase} locks fixed difficulty`);
}
await change('next-options-mock-stop'); o = await nextOptions();
ok(!o.locked && o.phase === 'stopped' && o.difficulty === desired.difficulty && o.knees === desired.knees && o.noBombs === desired.noBombs && o.noObstacles === desired.noObstacles, 'Mock Stop unlocks without resetting saved preferences');
await change('next-options-mock-account'); o = await nextOptions();
ok(o.mode === 'boxing' && o.difficulty === 3 && o.effective.mode === 'flow' && o.effective.difficulty === 'auto', 'Free downgrade uses safe effective values without deleting desired Pro preferences');
// Carry a real Free One-handed choice across the feature boundary into Camera.
// Stop and Mirror Off were selected natively above; never patch legacy prefs.
ok(!o.locked && !await page.evaluate(() => window.__ml.state.prefs.modifiers?.mirror), 'Free camera journey starts unlocked with saved Mirror Off');
await change('next-options-one-handed-left');
o = await nextOptions();
ok(await page.evaluate(() => window.__ml.state.account === 'free') && o.oneHanded === 'left' && o.effective.oneHanded === 'left', 'Free Left wrist selected through actual Options target before leaving');
await step('next-options-back', 'next-preview'); await step('next-back', 'next-home');
// Settings entry is native: the source framing fixture is NOT used for this journey.
await step('next-more', 'next-more'); await step('next-more-0', 'next-settings'); await step('next-settings-0', 'setup-webcam');
ok(await part('camera-framing-help') === null && await page.evaluate(() => window.__ml.demo.actions.some(a => a.name === 'mock-upper-body-in-view')), 'Settings camera framing: same screen, no help text block (Derrick 17:13)');
ok((await nextOptions()).oneHanded === 'left', 'camera guidance does not silently change selected playing wrist');
await step('ob-back', 'next-settings'); await step('next-settings-0', 'setup-webcam'); await click('mock-upper-body-in-view');
await checkWebcamBounds(page, 'Settings green success');
await page.waitForFunction(() => window.__screen === 'tpose', null, { timeout: 10000 }); await checkpoint();
await page.waitForFunction(() => window.__screen === 'next-settings', null, { timeout: 15000 }); await checkpoint();
ok(await screen() === 'next-settings', 'Settings recalibration returns to Settings, not unrelated Home');
await step('next-settings-4', 'weekly-goal'); await change('weekly-goal-4');
ok(await part('weekly-goal-save') === null && await page.evaluate(() => window.__ml.weeklyGoalState.days === 4), 'retained next Settings commits immediately without Save');
await step('weekly-goal-back', 'next-settings');
await step('next-settings-4', 'weekly-goal'); await change('weekly-goal-1'); await step('weekly-goal-back', 'next-settings');
ok(await page.evaluate(() => window.__ml.weeklyGoalState.days === 1), 'retained next Settings weekly Back preserves the last choice');
await step('next-settings-1', 'next-themes');
ok(await textHas('next-themes-status', 'Current: Aqua') && (await shown('next-themes-aqua'))?.label === 'Current theme', 'Aqua is default without an achievement');
ok(await textHas('next-themes-rules', 'Annual Return') && await textHas('next-themes-rules', 'same UTC window next year'), 'holiday Annual Return window is explicit');
for (const fixture of ['unearned-pro', 'first-steps', 'earned-free', 'earned-pro', 'earned-admin', 'downgraded', 'loading', 'failed', 'signed-out', 'account-changed', 'unearned-free']) {
  await change('next-themes-fixture-' + fixture);
  ok(await page.evaluate(f => window.__ml.nextSocialState.themes.fixture === f, fixture), `labelled theme fixture ${fixture} selected`);
  if (fixture === 'earned-pro' || fixture === 'earned-admin') {
    await change('next-themes-frutiger-aero'); ok(await textHas('next-themes-status', 'Current: Aero'), `${fixture} can equip earned Aero`);
  } else {
    ok((await shown('next-themes-frutiger-aero'))?.disabled, `${fixture} cannot equip ineligible Aero`);
    ok(await textHas('next-themes-status', 'Current: Aqua'), `${fixture} safely keeps Aqua effective`);
  }
  if (fixture === 'earned-free') ok((await shown('next-themes-frutiger-aero'))?.label === 'Earned / Pro required', 'Free can earn without permission to equip');
  if (['loading', 'failed'].includes(fixture)) ok(await textHas('next-themes-status', fixture === 'loading' ? 'Loading rewards' : 'Unable to load rewards'), `${fixture} collection status stays distinct`);
}
await step('next-themes-back', 'next-settings'); await step('next-settings-2', 'next-ghosts');
ok((await ghost()).source === 'off', 'ghost starts Off');
await change('next-ghosts-personal-best'); ok((await ghost()).source === 'personal-best' && Boolean(await shown('next-ghosts-path-points')), 'guest personal best is Free and uses Look A points');
ok((await shown('next-ghosts-friend'))?.disabled, 'guest Friend ghost locked');
await change('next-ghosts-fixture-free-completed');
await change('next-ghosts-personal-best'); ok((await ghost()).source === 'personal-best', 'signed-in Free personal best remains available');
await change('next-ghosts-fixture-pro-friend');
await change('next-ghosts-friend'); ok((await ghost()).source === 'friend', 'Pro current eligible Friend ghost selectable');
await change('next-ghosts-fixture-downgraded-owner');
ok((await shown('next-ghosts-friend'))?.disabled && (await ghost()).source === 'off', 'downgraded owner cannot keep Friend ghost effective');
await change('next-ghosts-share-current');
let g = await ghost(); ok(g.tier === 'free' && g.currentStatus === 'shared' && g.ownedRuns.some(r => r.id === g.currentRunId && r.status === 'shared'), 'downgraded Free owner can explicitly share CURRENT run');
await change('next-ghosts-manage'); await change('next-ghosts-owned-run-picker'); await change('next-ghosts-withdraw-selected');
g = await ghost(); ok(g.currentStatus === 'withdrawn' && g.ownedRuns.find(r => r.id === 'older-run')?.status === 'shared' && g.localBest, 'withdraw selected owned current run only; older shared run and local PB retained');
ok(await textHas('next-ghosts-withdrawal-note', '1 hour') && await textHas('next-ghosts-withdrawal-note', 'cannot be recalled'), 'withdrawal explains issued-link and downloaded-data limits');
await change('next-ghosts-manage-close'); await step('next-ghosts-back', 'next-settings');
// Form tests continue below: explicit camera consent, retention and owner controls.
await step('next-settings-3', 'next-form');
// Prior shared Free state is intentional; choose the native Pro/cameras-off baseline, not implicit consent.
await change('next-form-fixture-0');
let f = await nextForm();
ok(f.account === 'paid' && Object.keys(f.consent).length === 0 && !f.compare, 'Form Pro fixture begins with per-camera consent and same-setup comparison OFF');
const frontPermissionBefore = (await nextForm()).permission.front;
await change('next-form-permission-front');
ok((await nextForm()).permission.front === frontPermissionBefore, 'native Demo permission action cannot enable Front before explicit consent');
await change('next-form-preview'); ok((await shown('next-form-play-camera'))?.disabled && (await shown('next-form-play-headset'))?.disabled, 'camera and headset capture disabled without consent');
await change('next-form-edit-setup'); await change('next-form-enable-front'); await change('next-form-permission-front');
f = await nextForm(); ok(f.consent[`${f.owner}:front`] && f.permission.front === 'Allowed' && !f.side && !f.compare, 'one-camera path explicitly enables this owner’s Front; comparison stays OFF');
await change('next-form-preview');
ok(Boolean(await shown('next-form-preview-front')) && await part('next-form-preview-side') === null && !(await shown('next-form-play-camera'))?.disabled, 'one camera shows Front only and enables explicit Play');
const oldSlots = (await nextForm()).slots.map(w => w.id);
await step('next-form-play-camera', 'next-recording');
f = await nextForm(); ok(f.recording?.source === 'camera' && JSON.stringify(f.recording.views) === JSON.stringify(['Front']) && !f.recording.compare, 'native Play starts one-camera whole-playlist design recording without comparison');
await change('next-recording-pause-resume'); ok((await nextForm()).recording?.paused, 'recording Pause follows playlist state');
await change('next-recording-pause-resume'); await change('next-recording-mock-gap');
ok((await nextForm()).recording?.gap && await textHas('next-recording-rec', 'Between songs'), 'labelled gap fixture retains recording across songs');
await step('next-recording-end', 'next-feedback');
f = await nextForm(); ok(f.recording === null && f.pending?.status === 'Uploading' && JSON.stringify(f.slots.map(w => w.id)) === JSON.stringify(oldSlots), 'End immediately opens Uploading Feedback without evicting any old slot');
ok((await shown('next-feedback-play-pause'))?.disabled && await textHas('next-feedback-status', 'Form tips unavailable.'), 'pending Feedback cannot play or invent analysis');
await change('next-feedback-refresh'); f = await nextForm();
ok(f.pending?.status === 'Processing' && JSON.stringify(f.slots.map(w => w.id)) === JSON.stringify(oldSlots), 'mock Refresh Processing keeps all three old workouts');
await change('next-feedback-refresh'); f = await nextForm();
ok(f.pending?.status === 'Ready' && f.pending.finalized && f.slots.length === 3 && f.slots[0].id === f.pending.id
  && !f.slots.some(w => w.id === oldSlots[2]) && f.slots[1].id === oldSlots[0], 'only finalized Ready replaces oldest; exactly three slots stay newest-first');
ok((await shown('next-feedback-view-side'))?.disabled && !(await shown('next-feedback-view-front'))?.disabled, 'one-camera Feedback exposes only saved Front');
await step('next-feedback-library', 'next-form');
for (let i = 1; i <= 3; i++) ok(Boolean(await shown('next-form-slot-' + i)), `owned slot ${i} visible`);
ok(await part('next-form-slot-4') === null, 'pending capture never creates fourth slot');
await change('next-form-tab-setup'); await change('next-form-edit-setup'); await change('next-form-toggle-side');
const sidePermissionBefore = (await nextForm()).permission.side;
await change('next-form-permission-side');
ok((await nextForm()).permission.side === sidePermissionBefore && !(await nextForm()).consent[`${(await nextForm()).owner}:side`], 'adding optional Side does not inherit Front consent; Demo permission action cannot bypass it');
await change('next-form-preview'); ok((await shown('next-form-play-headset'))?.disabled, 'two-camera capture waits for explicit Side consent');
await change('next-form-edit-setup'); await change('next-form-enable-side'); await change('next-form-permission-side');
f = await nextForm(); ok(f.side && f.consent[`${f.owner}:side`] && !f.compare && (await shown('next-form-same-setup'))?.disabled, 'two cameras enabled independently; changed setup cannot compare to latest one-camera workout');
await change('next-form-preview');
ok(Boolean(await shown('next-form-preview-front')) && Boolean(await shown('next-form-preview-side')), 'two-camera preview draws both distinct roles, never a third camera');
await step('next-form-play-headset', 'next-recording');
f = await nextForm(); ok(f.recording.source === 'headset' && f.recording.views.length === 2 && !f.recording.compare, 'headset Play starts only explicit enabled two-camera setup');
await step('next-recording-back', 'next-feedback');
ok((await nextForm()).recording === null, 'Recording Back ends capture rather than silently resuming');
await step('next-feedback-back', 'next-home');
ok((await nextForm()).recording === null && !(await nextForm()).playing, 'Feedback Back returns Home with neither recording nor player running');
// Labelled fixture navigation is explicit setup for independent failure/ownership cases.
async function formFixture(index, expectedRoute) {
  await setupFixture('next-form');
  // The approved Demo replaces the old screen fixture tab and its extra pagination.
  await step('next-form-fixture-' + index, expectedRoute);
}
await formFixture(7, 'next-form');
ok((await shown('next-form-same-setup'))?.label.includes('OFF') && !(await shown('next-form-same-setup'))?.disabled, 'matching setup fixture offers comparison OFF, not automatic opt-in');
await change('next-form-same-setup'); ok((await nextForm()).compare, 'same-camera comparison requires explicit opt-in');
await change('next-form-toggle-side'); ok(!(await nextForm()).compare && (await shown('next-form-same-setup'))?.disabled, 'changing camera roles clears comparison and disables mismatched setup');
await formFixture(12, 'next-feedback');
f = await nextForm();
ok(f.pending?.status === 'Upload failed' && f.slots.length === 3 && JSON.stringify(f.slots.map(w => w.id)) === JSON.stringify(['03', '02', '01'])
  && (await shown('next-feedback-play-pause'))?.disabled, 'explicit FAILED-UPLOAD fixture keeps all three old workouts and cannot masquerade as saved/playable');
ok(await textHas('next-feedback-status', 'Form tips unavailable.'), 'failed upload does not invent form feedback');
await formFixture(15, 'next-feedback');
f = await nextForm(); const deletingId = f.selected, keptIds = f.slots.filter(w => w.id !== deletingId).map(w => w.id);
ok(f.account === 'downgraded' && !(await shown('next-feedback-play-pause'))?.disabled, 'downgraded owner retains existing private playback');
await change('next-feedback-play-pause'); ok((await nextForm()).playing, 'owned saved clip Play is explicit');
await change('next-feedback-delete'); ok((await nextForm()).deleting && !(await nextForm()).playing, 'Delete asks confirmation and pauses playback');
await change('next-feedback-cancel-delete'); ok((await nextForm()).slots.some(w => w.id === deletingId), 'cancel deletion retains selected owned workout');
await change('next-feedback-delete'); await change('next-feedback-delete'); f = await nextForm();
ok(!f.slots.some(w => w.id === deletingId) && JSON.stringify(f.slots.map(w => w.id)) === JSON.stringify(keptIds), 'confirmed delete removes selected owned workout only after downgrade');
await step('next-feedback-back', 'next-home');
await setupFixture('next-form'); await change('next-form-tab-setup');
ok((await shown('next-form-enable-front'))?.disabled && (await shown('next-form-enable-front'))?.label.includes('Pro required'), 'downgrade preserves review/delete but locks new capture');
await step('next-form-back', 'next-home');
// Explicit foreign-selection setup: inaccessible ownership must not create a player.
await page.evaluate(() => { const s = window.__ml.nextFormState; s.slots.push({ id: 'foreign-test', owner: 'someone-else', title: 'Not owned', views: ['Front'], status: 'Ready' }); s.selected = 'foreign-test'; s.pending = null; window.__ml.nav.go('next-feedback'); });
await checkpoint(); ok(Boolean(await shown('next-feedback-empty')) && await part('next-feedback-delete') === null && await part('next-feedback-play-pause') === null, 'foreign saved selection exposes no private player or delete control');
await step('next-feedback-back', 'next-home');
// Independent final journey: global account tier uses its labelled native control,
// not the separate social/Form eligibility fixtures or injected feature state.
await demoAction('account-free'); await checkpoint();
ok(await page.evaluate(() => window.__ml.state.account === 'free'), 'final History journey explicitly uses Free global mock account');
await step('next-more', 'next-more'); await step('next-more-1', 'next-history');
const stamps = await part('next-week-stamps');
ok(stamps?.kind === 'panel' && ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].every(day => stamps.text.some(t => t.includes(day)))
  && stamps.text.includes('Your workout days this week'), 'Free history retains backed seven-day completion stamps; approved no-DX change removes sample disclosure');
const freeHistory = await part('next-history-graph');
ok(freeHistory?.kind === 'panel' && freeHistory.text.includes('Workout history and graphs · Pro')
  && freeHistory.text.includes('Free includes the seven-day stamps above, not detailed history.')
  && !freeHistory.text.some(t => t.startsWith('Sample:') || t.includes('12 → 16 → 18')), 'Free detailed history is Pro-locked copy, with no detailed history sample exposed');
await demoAction('account-premium'); await checkpoint();
ok(await screen() === 'next-history', 'native Demo tier change retains History route');
ok(await page.evaluate(() => window.__ml.state.account === 'premium'), 'native labelled mock tier switches global account from Free to Pro');
const proHistory = await part('next-history-graph');
ok(proHistory?.kind === 'panel' && proHistory.text.includes('Pro · workout history')
  && proHistory.text.includes('12 → 16 → 18 workout minutes')
  && proHistory.text.includes('Three workouts. Keep your momentum.'), 'Pro history retains backed textual workout values; approved no-DX change moves design/service caveats out of the UI');
await step('next-back', 'next-more'); await step('next-more-2', 'next-plan');
const freeBenefits = await part('next-free-benefits'), proBenefits = await part('next-pro-benefits');
ok(freeBenefits?.kind === 'panel' && freeBenefits.text.includes('Flow · public catalog · 5 saved playlists')
  && freeBenefits.text.includes('Seated · One-handed · No Obstacles')
  && freeBenefits.text.includes('No Bombs in Flow · seven-day stamps')
  && freeBenefits.text.includes('Personal best ghost · earn theme rewards'), 'Free plan lists public Flow, five saves, free modifiers, seven-day stamps and personal-best ghost on backing');
ok(proBenefits?.kind === 'panel' && proBenefits.text.includes('Boxing · fixed difficulty · Speed · Mirror')
  && proBenefits.text.includes('History and graphs · friend ghosts')
  && proBenefits.text.includes('Equip earned theme rewards')
  && proBenefits.text.includes('Form Tips + Record · 3 workout slots')
  && proBenefits.text.includes('Unlimited saved playlists, not unlimited uploads'), 'Pro plan lists exact paid features and distinguishes unlimited saves from uploads');
ok(await textHas('heading', 'Free and Pro') && await textHas('heading', 'Find your fit'), 'plan retains product-facing plan comparison; approved no-DX change removes design disclosure');
await step('next-back', 'next-more'); await step('next-back', 'next-home');
await step('next-card-next-public-1', 'next-preview');
const explicitPlayOrigin = await page.evaluate(() => ({ ...window.__ml.nav.params }));
ok(explicitPlayOrigin.id === 'next-public-1' && Boolean(await part('next-preview-play')), 'public card opens its preview with actual explicit Play target');
await step('next-preview-play', 'next-play');
ok(await page.evaluate(p => JSON.stringify(window.__ml.nav.params) === JSON.stringify(p), explicitPlayOrigin)
  && await textHas('next-play-boundary', 'Ready to find your rhythm?')
  && await textHas('next-play-boundary', 'Choose your workout options below.')
  && (await nextForm()).recording === null, 'native explicit Play retains same-workout navigation and no recording; approved no-DX change removes stand-in disclosure');
await step('next-back', 'next-preview');
ok(await page.evaluate(p => JSON.stringify(window.__ml.nav.params) === JSON.stringify(p), explicitPlayOrigin), 'stand-in Back restores the exact same preview and Home origin');
await step('next-back', 'next-home');
ok(await page.evaluate(() => window.__mlInputClicks.some(e => e.trusted && e.button === 0 && e.screen === 'next-history')
  && window.__mlInputClicks.some(e => e.trusted && e.button === 0 && e.screen === 'next-plan')
  && window.__mlInputClicks.some(e => e.trusted && e.button === 0 && e.screen === 'next-play')), 'History, Plan and explicit Play journeys include trusted actual mouse dispatch');
ok(await page.evaluate(() => window.__mlInputClicks.some(e => e.trusted && e.button === 0 && e.screen === 'next-preview')
  && window.__mlInputClicks.some(e => e.trusted && e.button === 0 && e.screen === 'next-options')
  && window.__mlInputClicks.some(e => e.trusted && e.button === 0 && e.screen === 'next-recording')), 'new journeys include trusted actual mouse dispatch into preview, Options and recording');
} // focused next-release journeys

} finally {
  try {
    await context.close();
    // A connected remote Browser does not automatically copy server artifacts to OUT.
    // Save each completed actual recording before disconnecting from its server.
    if (recordedVideoDir) {
      mkdirSync(recordedVideoDir, { recursive: true });
      for (const [n, video] of recordedVideos.entries()) {
        const path = join(recordedVideoDir, `page-${n + 1}.webm`);
        await video.saveAs(path); console.log('ACTUAL_BROWSER_VIDEO', path);
      }
    }
  }
  finally { await browser.close(); server?.close(); }
}
const uniq = [...new Set(errors)];
if (uniq.length) { console.log('PAGE ERRORS\n' + uniq.join('\n')); fail += uniq.length; }
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
