// Project artifact producer only. Parent owns the browser lock, real Play runs,
// image inspection, QA and the before-promotion human gate. No product state is driven here.
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('Parent-owned browser lock required: node scripts/ghost-fidelity.mjs --flow=<real-runner.json> --boxing=<real-runner.json> --out=<directory>');
  process.exit(0);
}
const flag = name => args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
for (const name of ['flow', 'boxing', 'out']) assert.ok(flag(name), `Missing --${name}=...`);
const out = path.resolve(flag('out'));
const require = createRequire(path.join(path.resolve(process.env.AEROBEAT_QA_REPO ?? repo), 'package.json'));
const { chromium } = require('playwright');
// Reuse the PNG codec already exported by the installed Playwright; no new dependency.
const { PNG } = require('playwright-core/lib/utilsBundle');
const viewport = { width: 1440, height: 1200 };
const revision = 'a0994ad9';
const referenceFile = 'design/ghosts/ghost-board.svg';
// Render the approved bytes, not a modified/current concept or a reconstructed mannequin.
const svg = execFileSync('git', ['show', `${revision}:${referenceFile}`], { cwd: repo, encoding: 'utf8' });
const referenceCommit = execFileSync('git', ['rev-parse', revision], { cwd: repo, encoding: 'utf8' }).trim();

function screenshotPath(value, reportPath) {
  assert.equal(typeof value, 'string', 'Missing capture screenshot path');
  // Existing runner records paths relative to its cwd, normally its owning repo.
  const candidates = path.isAbsolute(value) ? [value] : [
    path.resolve(repo, value), path.resolve(path.dirname(reportPath), value),
    path.resolve(path.dirname(reportPath), path.basename(value)), path.resolve(value),
  ];
  const found = [...new Set(candidates)].filter(existsSync);
  assert.ok(found.length, `Screenshot does not exist: ${value}`);
  // If several worktrees contain this relative path, do not silently use another frame.
  const bytes = readFileSync(found[0]);
  assert.ok(found.every(f => bytes.equals(readFileSync(f))), `Ambiguous screenshot path: ${value}; use absolute report screenshot paths`);
  return found[0];
}
function nonblank(image) {
  let opaque = 0, varied = false;
  for (let i = 0; i < image.data.length; i += 4) {
    if (image.data[i + 3]) opaque++;
    if (image.data[i] !== image.data[0] || image.data[i + 1] !== image.data[1] || image.data[i + 2] !== image.data[2]) varied = true;
  }
  return opaque > 0 && varied;
}
function canonical(image) {
  return image.width === viewport.width && image.height === viewport.height;
}
function input(mode) {
  const file = path.resolve(flag(mode));
  const report = JSON.parse(readFileSync(file, 'utf8'));
  const matches = report.captureObservations?.filter(c => c.name === 'paused') ?? [];
  assert.equal(matches.length, 1, `${mode}: need exactly one same-load paused captureObservation from the real runner`);
  const capture = matches[0], ghost = capture.ghost;
  const screenshot = screenshotPath(capture.screenshot, file);
  const image = PNG.sync.read(readFileSync(screenshot));
  const stableCheck = report.checks?.find(c => c.name === 'pause freezes song-clock and rendered ghost pose');
  const paused = report.snapshots?.find(s => s.name === 'paused-start');
  const still = report.snapshots?.find(s => s.name === 'paused-end');
  const issues = [];
  const check = (ok, message) => { if (!ok) issues.push(message); };
  check(report.gameplayMode === mode && ghost?.mode === mode, 'Wrong actual gameplay/ghost mode');
  check(report.errors?.length === 0, 'Runner errors absent or nonempty');
  check(capture.state === 'paused_manual', 'Actual capture is not manually paused');
  check(capture.viewport?.width === 1440 && capture.viewport?.height === 1200 && capture.viewport?.dpr === 1 && canonical(image), 'Not canonical 1440x1200 / DPR1');
  check(capture.fontsReady === true && capture.cssAnimationsFrozen === true, 'Missing same-load fonts-ready/CSS-freeze observation');
  check(nonblank(image), 'Blank actual PNG');
  check(ghost?.visible === true && ghost?.actorCount > 0 && ghost?.pooledPartCount === 22 && ghost?.visiblePartCount > 0, 'Missing nonzero visible actor / 22-part pool');
  check(stableCheck?.pass === true && paused?.purpose === 'play' && still?.purpose === 'play'
    && paused?.state === 'paused_manual' && still?.state === 'paused_manual'
    && Math.abs(still.songMs - paused.songMs) < 1 && still.clock?.playing === false
    && Array.isArray(paused.ghostPose) && paused.ghostPose.length === 22
    && JSON.stringify(paused.ghostPose) === JSON.stringify(still.ghostPose), 'No stable actual real-Play pause/pose proof');
  check(capture.inputKind === report.source && ['camera', 'xr'].includes(report.source), 'Missing actual input identity');
  check(Number.isFinite(capture.opacity) && capture.opacity > 0 && Number.isFinite(capture.bandSpacing) && capture.bandSpacing > 0, 'Missing nonzero same-load material parameters');
  check(ghost?.presentationOffsetWorldUnits && ['x', 'y', 'z'].every(k => Number.isFinite(ghost.presentationOffsetWorldUnits[k])) && Number.isFinite(ghost?.presentationScale), 'Missing same-load presentation offset/scale');
  return { mode, file, report, capture, screenshot, image, issues };
}
// Read and qualify supplied real captures before opening Chromium. No fake actual renderer.
const inputs = ['flow', 'boxing'].map(input);
mkdirSync(out, { recursive: true });
const referencePath = path.join(out, 'approved-a-reference.png');
let browser;
let referenceCapture;
try {
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
  page.on('requestfailed', r => errors.push(`${r.url()}: ${r.failure()?.errorText}`));
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:1440px;height:1200px;overflow:hidden}svg{display:block}*{animation:none!important;transition:none!important}</style></head><body>${svg}</body></html>`, { waitUntil: 'load' });
  await page.evaluate(async () => { await document.fonts.ready; await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); });
  referenceCapture = await page.evaluate(() => ({ viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio }, fontsReady: document.fonts.status === 'loaded', cssAnimationsFrozen: true, svgPresent: Boolean(document.querySelector('svg #mannequin')), title: document.querySelector('svg title')?.textContent }));
  await page.screenshot({ path: referencePath, animations: 'disabled' });
  assert.deepEqual(referenceCapture.viewport, { ...viewport, dpr: 1 });
  assert.ok(referenceCapture.fontsReady && referenceCapture.svgPresent && errors.length === 0, `Reference render failed: ${JSON.stringify(errors)}`);
} finally {
  await browser?.close();
}
const reference = PNG.sync.read(readFileSync(referencePath));
assert.ok(canonical(reference) && nonblank(reference), 'Blank or noncanonical reference render');

function compare(actual) {
  const diff = new PNG(viewport), composite = new PNG({ width: viewport.width * 3, height: viewport.height });
  let changed = 0, minX = 1440, minY = 1200, maxX = -1, maxY = -1;
  const tile = 240, tiles = new Map();
  for (let y = 0; y < 1200; y++) for (let x = 0; x < 1440; x++) {
    const i = (y * 1440 + x) * 4;
    const delta = [0, 1, 2, 3].some(k => reference.data[i + k] !== actual.data[i + k]);
    if (delta) {
      changed++; minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
      const key = `${Math.floor(x / tile)},${Math.floor(y / tile)}`;
      tiles.set(key, (tiles.get(key) ?? 0) + 1);
    }
    diff.data[i] = delta ? 255 : 0; diff.data[i + 1] = 0; diff.data[i + 2] = delta ? 255 : 0; diff.data[i + 3] = 255;
  }
  PNG.bitblt(reference, composite, 0, 0, 1440, 1200, 0, 0);
  PNG.bitblt(actual, composite, 0, 0, 1440, 1200, 1440, 0);
  PNG.bitblt(diff, composite, 0, 0, 1440, 1200, 2880, 0);
  return { diff, composite, metric: { changed_pixels: changed, total_pixels: 1440 * 1200, percent: changed / (1440 * 1200) * 100,
    method: 'Exact RGBA inequality; zero threshold; full unmasked frame; magenta = changed, black = identical. Advisory only; no freeform pixel assertion.',
    bounding_region: changed ? { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 } : null,
    regions: [...tiles].map(([key, count]) => { const [x, y] = key.split(',').map(Number); return { x: x * tile, y: y * tile, w: tile, h: tile, percent: count / (tile * tile) * 100, structural: false }; }) } };
}
const states = inputs.map(({ mode, file, report, capture, screenshot, image, issues }) => {
  assert.ok(canonical(image), `${mode}: cannot compare a noncanonical screenshot without resizing; actual bytes remain untouched`);
  const real = path.join(out, `${mode}-actual.png`), diff = path.join(out, `${mode}-diff.png`), sideBySide = path.join(out, `${mode}-side-by-side.png`);
  copyFileSync(screenshot, real);
  const comparison = compare(image);
  writeFileSync(diff, PNG.sync.write(comparison.diff));
  writeFileSync(sideBySide, PNG.sync.write(comparison.composite));
  const row = (property, mockup, actual, note) => ({ selector: 'native WebGL ghost (no mapped DOM selector)', property, mockup, real: actual ?? 'N/A: unobserved', tolerance: 'freeform / not asserted', result: 'NOT_ASSERTED', note });
  const tokens = [
    row('mode / equipment', `${mode}: ${mode === 'flow' ? 'two sabers' : 'gloves'} illustrated`, capture.ghost.mode, 'Native mode observed; equipment silhouette needs image review.'),
    row('opacity', 'SVG layered fill/stroke/halo opacities; no single equivalent', capture.opacity, 'Actual shader uniform, not measured screen alpha or exact material parity.'),
    row('bandSpacing', 'Five irregular SVG torso lines at y112/153/198/265/330', capture.bandSpacing, 'Native world-space shader spacing is not SVG pixels.'),
    row('presentationOffsetWorldUnits', 'SVG Flow translate(263,292), Boxing translate(711,292)', capture.ghost.presentationOffsetWorldUnits, 'Different coordinate systems; not a position equality assertion.'),
    row('presentationScale', 'SVG illustration scale .86', capture.ghost.presentationScale, 'World-space and illustration scales are not commensurate.'),
    ...['actorCount', 'pooledActorCount', 'meshCount', 'materialCount', 'pooledPartCount', 'visiblePartCount'].map(k => row(k, 'N/A: SVG illustration, not a native actor pool', capture.ghost[k], 'Same-page-load renderer descriptor; counters do not establish on-screen framing.')),
    row('color', 'SVG cyan rim/bands; layered gradients', 'N/A: no actual color readback', 'No exact color claim, CSS token assertion or fabricated pass.'),
  ];
  const residuals = [
    { class: 'below-tier', description: 'Background/layout: reference is a two-mode annotated concept board; actual is the full live Photosphere/game HUD and pause controls. Whole-frame pixel difference is necessarily high and advisory, not a mannequin similarity score.' },
    { class: 'below-tier', description: 'Geometry: SVG uses smooth authored 2D outlines; runtime uses a pooled 22-part 3D mannequin. Joint seams, volume, perspective and inferred torso/legs are not exact copies.' },
    { class: 'below-tier', description: 'Pose/placement: concept has a fixed neutral stance and illustration transforms; actual preserves the recorded paused pose, lateral world-space offset and camera projection. Full body and both mode tools must be inspected; no cropping or masking hides defects.' },
    { class: 'below-tier', description: 'Material: concept gradients, blurred halo and sparse irregular lines differ from runtime rim/band shader, transparency and scene compositing. Uniforms are not screen color/alpha measurements.' },
    ...issues.map(description => ({ class: 'capture-issue', description })),
  ];
  return { state: `ghost-playing-${mode}`, tier: 'freeform', source_report: file, source_screenshot: screenshot,
    build: report.build, input_kind: report.source, capture_observation: capture,
    capture_qualification: issues.length ? 'INVALID' : 'QUALIFIED', qualification_issues: issues,
    artifacts: { reference: referencePath, real, diff, side_by_side: sideBySide }, tokens,
    pixel_diff: comparison.metric, residual_deltas: residuals,
    verdict: 'NOT_ASSESSED', review: 'Parent must inspect actual artifacts and disposition residuals. Qualification/counters/nonblank check do not prove whole-body visibility or visual fidelity.' };
});
const result = { schema: 'aerobeat-ghost-fidelity-artifacts/v1', generated_at: new Date().toISOString(), host: os.hostname(),
  design_truth: { revision: 2, commit: referenceCommit, files: ['design/ghosts/index.html', referenceFile], rendered: referenceFile, option: 'A' },
  viewport: { ...viewport, dpr: 1 }, reference_capture: referenceCapture,
  capture_protocol: 'Reference rendered in local Chromium with fonts ready and CSS frozen. Actual PNGs copied byte-for-byte from supplied real Play reports; same-load observations preserved. No actual browser renderer/fixture, resize, mask or clip. Parent owns same-host run provenance; old reports lacking host identity do not independently establish it.',
  token_policy: 'FREEFORM: no required token or pixel assertions. No mapped DOM token asserts exist for this WebGL/concept-board pairing. Table reports same-load native observations and explicit noncommensurate/N/A values, never CSS stand-ins.',
  human_gate: 'before release promotion; pending parent image inspection and explicit human accept/fix disposition',
  states, overall_verdict: 'NOT_ASSESSED' };
writeFileSync(path.join(out, 'fidelity-report.json'), `${JSON.stringify(result, null, 2)}\n`);
const fmt = value => JSON.stringify(value).replaceAll('|', '\\|');
const markdown = ['# Approved A ghost fidelity artifacts', '',
  'FREEFORM; no required token/pixel assertions. No mapped DOM token assertions apply to this WebGL/concept-board pair. No automatic fidelity verdict or promotion approval is issued.', '',
  `Approved concept: ${referenceCommit}. Canonical viewport 1440×1200, DPR1. Composite order: reference | actual | diff. Full frames; no masking, clipping or rescaling.`, '',
  result.capture_protocol, '', result.token_policy, '',
  ...states.flatMap(s => [`## ${s.state}`, '', `Capture qualification: ${s.capture_qualification}. Fidelity: NOT ASSESSED; parent image review and human gate pending.`, '',
    ...Object.entries(s.artifacts).map(([k, v]) => `- ${k}: ${v}`), '',
    `Changed pixels: ${s.pixel_diff.changed_pixels}/${s.pixel_diff.total_pixels} (${s.pixel_diff.percent.toFixed(6)}%). ${s.pixel_diff.method}`, '',
    '| Native mapping | Reference value | Same-load actual | Tolerance/result | Explanation |', '|---|---|---|---|---|',
    ...s.tokens.map(t => `| ${t.property} | ${fmt(t.mockup)} | ${fmt(t.real)} | freeform / NOT ASSERTED | ${t.note} |`), '',
    '### Residual differences and limits', ...s.residual_deltas.map(d => `- **${d.class}**: ${d.description}`), '']),
  '## Next review', 'Inspect full-body framing, arms/hands/tools, head/legs, rim/bands and lane clearance in both actual images. Add any image-specific defects to the parent QA residual list; renderer counters alone cannot clear them. Human accept/fix remains required before promotion.', ''];
writeFileSync(path.join(out, 'fidelity-report.md'), markdown.join('\n'));
console.log(`Artifacts written: ${path.join(out, 'fidelity-report.json')}; visual verdict NOT_ASSESSED; human gate pending.`);
if (states.some(s => s.capture_qualification === 'INVALID')) process.exitCode = 1;
