#!/usr/bin/env node
// Static media pack only. No browser, renderer, network, publication or gameplay changes.
import assert from 'node:assert/strict';
import { readFile, stat, mkdir, copyFile, writeFile } from 'node:fs/promises';
import { resolve, dirname, basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const STYLES = ['particles', 'shader'];
const SOURCES = ['xr-flow', 'xr-boxing', 'camera-flow', 'camera-boxing'];
const EXPECTED = { particles: { triangles: 0, points: 2688, bytes: 123428 }, shader: { triangles: 5372, points: 0, bytes: 155808 } };
const evidence = name => resolve(ROOT, 'design/ghosts/evidence', name);
const defaults = {
  out: resolve(ROOT, '.tmp/ghosts-b-public'), benchmark: evidence('round3-b-contrast-benchmark/benchmark-result.json'),
  'studio-particles': evidence('round3-b-contrast-studio-particles'), 'studio-shader': evidence('round3-b-contrast-studio-shader'),
  'native-particles': evidence('round3-b-contrast-native-particles'), 'native-shader': evidence('round3-b-contrast-native-shader'),
  'glb-dir': resolve(ROOT, '.tmp/ghosts-b-glbs'),
};
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const finite = value => typeof value === 'number' && Number.isFinite(value);
const noErrors = (value, label) => assert.ok(Array.isArray(value) && value.length === 0, `${label}: missing or nonempty error collection`);
function distribution(value, label, samples) {
  assert.ok(value && ['min', 'median', 'p95', 'max', 'mean'].every(k => finite(value[k])), `${label}: incomplete measured distribution`);
  assert.ok(Number.isInteger(value.samples) && value.samples > 0, `${label}: no measured samples`);
  if (samples !== undefined) assert.equal(value.samples, samples, `${label}: incomplete measured frames`);
}
function model(value, style) {
  const expected = EXPECTED[style];
  assert.equal(value.triangles, expected.triangles); assert.equal(value.points, expected.points);
  assert.equal(value.vertices, 2688); assert.equal(value.textures, 0); assert.equal(value.drawCalls, 1);
  if (value.glbDownloadBytes !== undefined) assert.equal(value.glbDownloadBytes, expected.bytes);
}

export function validateBenchmark(report) {
  assert.equal(report.pass, true, 'Benchmark must PASS');
  const s = report.settings;
  assert.equal(s.width, 1832); assert.equal(s.height, 1920); assert.equal(s.cpuThrottleRate, 4); assert.equal(s.stereo, false);
  assert.equal(s.frameCount, 240); assert.equal(s.startSongMs, 24000);
  assert.equal(report.cases.length, 4, 'Four actual source cases required');
  const seen = new Set(), rows = [];
  for (const c of report.cases) {
    assert.ok(SOURCES.includes(c.source) && !seen.has(c.source), 'Unexpected or duplicate benchmark source'); seen.add(c.source);
    noErrors(c.errors, `Benchmark ${c.source}`);
    assert.equal(c.results.length, 2);
    const styles = new Set();
    const network = c.network;
    assert.ok(network?.sharedStudioJavaScript?.resources?.length, 'Actual shared JS Resource Timing required');
    assert.ok(Array.isArray(network.runtimeGlbResources), 'Actual runtime GLB resource collection required');
    for (const key of ['transferBytesIncludingHeaders', 'encodedBodyBytes', 'decodedBodyBytes']) assert.ok(finite(network.sharedStudioJavaScript[key]));
    assert.equal(network.runtimeGlbResources.length, 0, 'Current JS-generated body must not be described as a runtime GLB fetch');
    for (const r of c.results) {
      assert.ok(STYLES.includes(r.style) && !styles.has(r.style), 'Unexpected or duplicate treatment'); styles.add(r.style);
      assert.equal(r.source, c.source); assert.equal(r.frameCount, 240); model(r.bodyMetrics, r.style);
      assert.equal(r.renderSettings.width, s.width); assert.equal(r.renderSettings.height, s.height);
      assert.match(r.renderSettings.graphics.unmaskedRenderer, /SwiftShader/i, 'This packet documents the actual software-rendered profile');
      distribution(r.cpuRenderSubmissionWallMs, 'CPU submission', 240); distribution(r.rafIntervalMs, 'RAF');
      for (const key of ['bodyDrawCalls', 'equipmentDrawCalls', 'otherStudioDrawCalls', 'totalStudioDrawCalls']) distribution(r[key], key, 240);
      assert.equal(r.bodyDrawCalls.min, 1); assert.equal(r.bodyDrawCalls.max, 1);
      if (r.gpuFrameTimerMs === null) assert.ok(r.gpuTimerUnavailableReason, 'Unavailable GPU timer needs actual reason');
      else distribution(r.gpuFrameTimerMs, 'GPU driver timer');
      rows.push(r);
    }
    assert.deepEqual(c.results[0].renderSettings, c.results[1].renderSettings, 'Treatments must use identical camera/render settings');
    for (const key of ['startSongMs', 'endSongMs', 'frameCount', 'stepMs', 'orbitDegrees']) assert.equal(c.results[0][key], c.results[1][key]);
  }
  return STYLES.flatMap(style => SOURCES.map(source => rows.find(r => r.style === style && r.source === source)));
}

export function validateNative(report, style, source) {
  const [input, mode] = source.split('-');
  assert.equal(report.pass, true, `${style}/${source}: native result must PASS`);
  noErrors(report.errors, `${style}/${source}`); assert.ok(!report.failure, `${style}/${source}: native failure present`);
  assert.ok(report.checks?.length && report.checks.every(c => c.pass === true), `${style}/${source}: incomplete/failing native checks`);
  assert.equal(report.source, input); assert.equal(report.gameplayMode, mode); assert.equal(report.recordOnly, false);
  const g = report.ghostStyle; assert.equal(g.style, style); assert.equal(g.visible, true);
  model({ triangles: g.bodyTriangleCount, points: g.bodyPointCount, vertices: g.bodyVertexCount, textures: g.bodyTextureCount, drawCalls: g.bodyDrawCalls }, style);
  const m = report.nativeMotion;
  assert.equal(m.style, style); assert.equal(m.file, `${input}-motion.webm`);
  assert.equal(m.canvasOnly, true); assert.equal(m.naturalNormalPlay, true);
  assert.ok(finite(m.startSongMs) && finite(m.endSongMs) && m.endSongMs > m.startSongMs && m.wallSeconds > 0, 'Native movie must actually advance');
  const motion = { ...m };
  // Decoder-only ephemeral test URL is not a published media asset or useful measurement.
  delete motion.validationBlobUrl;
  return { source, style, pass: true, checksPassed: report.checks.length, unexpectedErrors: 0,
    admittedConsoleMessages: report.expectedConsole?.length ?? 0, actorDescription: g, motion };
}

export function validateStudio(report, manifest, style) {
  assert.equal(report.style, style); assert.equal(report.source, 'xr-flow'); noErrors(report.pageErrors, `${style} studio`);
  assert.equal(report.identicalRecordedPoseSteps, true); assert.equal(report.captureReadbacksNotPerformanceMeasurement, true);
  assert.equal(report.motionFps, 24); assert.equal(report.songMs, 24000);
  const orbit = report.orbit;
  assert.equal(orbit.startSongMs, 24000); assert.equal(orbit.lastSongMs, 32000); assert.equal(orbit.requestedSeconds, 8);
  assert.equal(orbit.freezePose, false); assert.equal(orbit.fixedView, false); assert.equal(orbit.canvasOnly, true);
  assert.equal(manifest.turntable, orbit.file); assert.ok(orbit.bytes > 0 && orbit.wallSeconds > 0);
  assert.equal(report.stills.length, 3);
  for (const view of ['front', 'side', 'back']) {
    const still = report.stills.find(s => s.view === view); assert.ok(still, `Missing ${style} ${view} evidence`);
    assert.equal(still.file, manifest[view]); assert.equal(still.songMs, 24000); assert.equal(still.description.style, style);
    assert.equal(still.description.visible, true);
  }
  return { style, source: report.source, motionFps: report.motionFps, orbit,
    stills: report.stills.map(s => ({ view: s.view, songMs: s.songMs })), unexpectedErrors: 0 };
}

function movie(src, poster, label) {
  return `<video controls muted playsinline preload="none" poster="${poster}" aria-label="${esc(label)}"><source src="${src}" type="video/webm">Your browser cannot play this clip. <a href="${src}">Download the actual video</a>.</video>`;
}
const num = n => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
const pair = d => d === null ? 'Unavailable' : `${num(d.median)} / ${num(d.p95)}`;
const draws = d => `${num(d.median)} (${num(d.min)}–${num(d.max)})`;
const sourceLabel = source => `${source.startsWith('xr') ? 'VR (software XR)' : 'Webcam (MediaPipe)'} · ${source.endsWith('flow') ? 'Flow' : 'Boxing'}`;
function styleSection(style, studio, natives) {
  const dir = `assets/${style}`, title = style === 'particles' ? 'Particles · first comparison' : 'Cyan shader · same B body';
  const orbit = studio.orbit;
  return `<section class="style-section" id="${style}"><h2>${title}</h2>
    <p>${style === 'particles' ? '2,688 surface-attached GPU points; no body triangles.' : '5,372 triangles; 2,688 vertices.'} Zero texture maps. One observed body draw per benchmark view; tools and scene draws are separate below.</p>
    <div class="studio"><h3>Actual studio motion and orbit</h3>${movie(`${dir}/studio-orbit.webm`, `${dir}/studio-front.png`, `${style} actual studio orbit`)}
    <p class="note">Original song 24–32 s, 24 poses/s; camera orbits the actual production actor. Recorded movie wall time ${num(orbit.wallSeconds)} s, not guaranteed realtime playback. Studio is not an in-game view.</p></div>
    <div class="stills">${['front', 'side', 'back'].map(view => `<figure><a href="${dir}/studio-${view}.png"><img loading="lazy" src="${dir}/studio-${view}.png" alt="${style} actual ${view} studio view at song24s" width="1440" height="1200"></a><figcaption>${view[0].toUpperCase() + view.slice(1)} · original song24s</figcaption></figure>`).join('')}</div>
    <h3>Actual normal-game views and motion</h3><div class="scenes">${natives.map(n => `<figure>${movie(`${dir}/${n.source}.webm`, `${dir}/${n.source}.png`, `${style} ${sourceLabel(n.source)} actual game clip`)}<figcaption>${esc(sourceLabel(n.source))} · original song ${num(n.motion.startSongMs / 1000)}–${num(n.motion.endSongMs / 1000)} s; movie ${num(n.motion.wallSeconds)} s. <a href="${dir}/${n.source}.png">Full actual scene screenshot</a>.</figcaption></figure>`).join('')}</div>
    <p class="downloads"><a download href="${dir}/body.glb">Download ${style} geometry + skin GLB · ${num(EXPECTED[style].bytes)} bytes</a></p></section>`;
}
function measurementsTable(rows) {
  return `<p>Milliseconds: median /95th percentile. Draws: observed median (minimum–maximum). All timings cover the studio, including tools/floor/ruler, not an isolated body. GPU driver timing here measures software SwiftShader work, not Quest hardware.</p><div class="table-wrap" tabindex="0" role="region" aria-label="Actual measurements, scroll horizontally"><table class="metrics"><thead><tr><th scope="col">Treatment / original source</th><th scope="col">CPU submission ms</th><th scope="col">RAF interval ms</th><th scope="col">GPU driver timer ms</th><th scope="col">Body draws</th><th scope="col">Equipment draws</th><th scope="col">Other studio draws</th><th scope="col">Total scene draws</th></tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${esc(r.style)} / ${esc(r.source)}</th><td>${pair(r.cpuRenderSubmissionWallMs)}</td><td>${pair(r.rafIntervalMs)}</td><td>${pair(r.gpuFrameTimerMs)}${r.gpuFrameTimerMs === null ? `<small> ${esc(r.gpuTimerUnavailableReason)}</small>` : ''}</td><td>${draws(r.bodyDrawCalls)}</td><td>${draws(r.equipmentDrawCalls)}</td><td>${draws(r.otherStudioDrawCalls)}</td><td>${draws(r.totalStudioDrawCalls)}</td></tr>`).join('')}</tbody></table></div><p><a href="measurements.json" download>Download readable measurements and limitations (JSON)</a></p>`;
}

export async function assemble(options = {}) {
  const o = { ...defaults, ...options }, benchmark = await json(o.benchmark), rows = validateBenchmark(benchmark);
  const copies = [], studios = {}, native = [];
  // Check everything before creating output. Failed/incomplete future runs never become a comparison pack.
  async function asset(from, to, bytes) {
    const s = await stat(from); assert.ok(s.isFile() && s.size > 0, `Missing/non-file/empty asset: ${from}`);
    if (bytes !== undefined) assert.equal(s.size, bytes, `Actual asset bytes disagree: ${from}`);
    copies.push({ from, to }); return s.size;
  }
  for (const style of STYLES) {
    const studioDir = o[`studio-${style}`], manifest = await json(join(studioDir, 'media-manifest.json')), report = await json(join(studioDir, 'capture-result.json'));
    studios[style] = validateStudio(report, manifest, style);
    for (const [key, filename] of [['turntable', 'studio-orbit.webm'], ...['front', 'side', 'back'].map(view => [view, `studio-${view}.png`])]) {
      const recorded = report.files.find(f => f.file === manifest[key]); assert.ok(recorded, `Missing studio file evidence ${style}/${key}`);
      assert.equal(basename(manifest[key]), manifest[key], 'Studio manifest must name a local file');
      await asset(join(studioDir, manifest[key]), `assets/${style}/${filename}`, recorded.bytes);
    }
    for (const source of SOURCES) {
      const input = source.split('-')[0], dir = join(o[`native-${style}`], source), result = await json(join(dir, `${input}-result.json`));
      const n = validateNative(result, style, source); native.push(n);
      await asset(join(dir, 'advancing.png'), `assets/${style}/${source}.png`);
      await asset(join(dir, n.motion.file), `assets/${style}/${source}.webm`, n.motion.bytes);
    }
    const glb = join(o['glb-dir'], `${style}.glb`), bytes = await asset(glb, `assets/${style}/body.glb`, EXPECTED[style].bytes);
    const binary = await readFile(glb); assert.equal(binary.toString('ascii', 0, 4), 'glTF'); assert.equal(binary.readUInt32LE(4), 2); assert.equal(binary.readUInt32LE(8), bytes);
  }
  for (const key of ['startSongMs', 'lastSongMs', 'requestedSeconds', 'renderedFrames']) assert.equal(studios.particles.orbit[key], studios.shader.orbit[key], 'Studio comparisons must cover the same original motion');
  const references = [];
  for (const mode of ['flow', 'boxing']) {
    const from = resolve(ROOT, `design/ghosts/concepts/round3/b-contour-${mode}.png`);
    try { await stat(from); } catch (error) { if (error.code === 'ENOENT') continue; throw error; }
    const to = `assets/b-contour-${mode}.png`; await asset(from, to); references.push({ mode, file: to });
  }
  const network = benchmark.cases.map(c => ({ source: c.source, sharedStudioJavaScript: { ...c.network.sharedStudioJavaScript,
    resources: c.network.sharedStudioJavaScript.resources.map(r => ({ ...r, url: basename(new URL(r.url).pathname) })) }, runtimeGlbResources: [] }));
  const measurements = { status: 'Comparison evidence complete; human treatment choice and final body approval pending', finalBodyApproval: false,
    profile: benchmark.settings, limitations: benchmark.limitations,
    network, exportedGlb: Object.fromEntries(STYLES.map(s => [s, { bytes: EXPECTED[s].bytes, file: `assets/${s}/body.glb`, purpose: 'Geometry/skin export, not runtime fetch or portable GLSL appearance' }])),
    rows, studio: studios, native: native.map(n => ({ ...n, motion: { ...n.motion, file: `assets/${n.style}/${n.source}.webm` } })),
    residuals: ['Raised-arm poses retain angular shoulder/torso blends.', 'Point contrast and fast-limb readability require human review in the actual scene.', 'Body and feet remain inferred. XR equipment follows recorded poses; webcam directions follow calibrated measured motion.', 'No physical Quest/stereo/calibrated mobile CPU result or golden/model approval is claimed.'] };
  const firstJs = network[0].sharedStudioJavaScript;
  const profile = `<p><strong>Actual software profile:</strong> ${benchmark.settings.width}×${benchmark.settings.height}, mono; CDP CPU slowdown ${benchmark.settings.cpuThrottleRate}×; SwiftShader. 240 measured frames per source/treatment. Original-time step ${num(benchmark.settings.stepMs)} ms is not a measured72FPS claim.</p><p>Actual shared studio JavaScript: ${num(firstJs.encodedBodyBytes)} payload bytes; ${num(firstJs.transferBytesIncludingHeaders)} transferred bytes including headers on the first source load. Renderer + both treatments + studio, <strong>not body-only</strong>. Per-source network values are in the measurements file. No runtime GLB fetches were observed.</p>`;
  const referenceHtml = references.length ? `<h2>B silhouette references</h2><p>Approved freeform design direction, not literal tracked poses or a golden-match pass.</p><div class="stills">${references.map(r => `<figure><img loading="lazy" src="${r.file}" alt="B Contour ${r.mode} concept reference"><figcaption>${r.mode} · source concept</figcaption></figure>`).join('')}</div>` : '';
  let html = await readFile(resolve(ROOT, 'design/ghosts/round3-comparison.html'), 'utf8');
  for (const [key, value] of Object.entries({ PROFILE: profile, STYLE_SECTIONS: '<div class="styles">' + STYLES.map(s => styleSection(s, studios[s], native.filter(n => n.style === s))).join('\n') + '</div>', MEASUREMENTS: measurementsTable(rows), REFERENCES: referenceHtml })) {
    assert.equal(html.split(`{{${key}}}`).length, 2, `Template needs one ${key} slot`); html = html.replace(`{{${key}}}`, () => value);
  }
  assert.ok(!html.includes('{{'), 'Unresolved template slot');
  await mkdir(o.out, { recursive: true });
  for (const c of copies) { const destination = join(o.out, c.to); await mkdir(dirname(destination), { recursive: true }); await copyFile(c.from, destination); }
  await writeFile(join(o.out, 'measurements.json'), JSON.stringify(measurements, null, 2) + '\n');
  await writeFile(join(o.out, 'index.html'), html);
  return { out: resolve(o.out), styles: STYLES, benchmarkRows: rows.length, nativePassCases: native.length, copiedAssets: copies.length };
}

async function main() {
  const { values } = parseArgs({ options: { help: { type: 'boolean', short: 'h' }, ...Object.fromEntries(Object.keys(defaults).map(k => [k, { type: 'string' }])) } });
  if (values.help) {
    console.log('Usage: node scripts/assemble-ghosts-comparison.mjs [--out=DIR] [--benchmark=FILE] [--studio-particles=DIR] [--studio-shader=DIR] [--native-particles=DIR] [--native-shader=DIR] [--glb-dir=DIR]\n\nBuild one static particle-first comparison pack from complete real PASS evidence. No browser/network/publication. All evidence and required assets are validated before copying; incomplete/failing native runs abort. Defaults: approved round3-b evidence directories; output .tmp/ghosts-b-public. Produces index.html, readable measurements.json and actual media/GLBs. Human model approval and physical Quest proof are NOT implied.'); return;
  }
  delete values.help; console.log(JSON.stringify(await assemble(values), null, 2));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(error => { console.error(`Comparison pack not assembled: ${error.message}`); process.exitCode = 1; });
