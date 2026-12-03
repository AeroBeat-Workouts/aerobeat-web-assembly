// @ts-check
// Release performance gate (Bead aerobeat-web-assembly-otnf.5; plan .plans/2026-12-01-release-tooling.md).
//
// Measures the BUILT menu-integration page (a build directory served like `e2e-integration.mjs --local`,
// or a deployed URL) in an emulated Meta Quest 2 (IWER metaQuest2) with the CPU throttled 4x:
//   load        navigation start -> menu ready (the live playlists shown: window.__integration.contentShown)
//   menu VR     XR frame time p50/p95/p99 over --seconds with the menu presenting in VR
//   play VR     XR frame time p50/p95/p99 over --seconds of a Play run hosted in the menu's XR session,
//               on the shortest fixture map (releases/fixtures.json), controllers swinging
//   heap        JS heap (CDP Performance.getMetrics after HeapProfiler.collectGarbage) at menu ready
//               and after the run
// Chromium renders with SwiftShader (software), which is not a Quest: the numbers are only comparable with
// earlier runs of this script. The gate fails when a gated metric is more than 20% worse than the recorded
// baseline (releases/perf-baseline.json) or exceeds the absolute ceilings there.
//
//   node scripts/release/perf-release.mjs --build=<dir|url> [--seconds=12] [--baseline=releases/perf-baseline.json]
//        [--map=<fixture mapId, default the shortest>] [--write-baseline --version=<v>] [--out=<file.json>]
// From 0.1.3: --paired-stable=<previous stable dir|url> --version=<v> runs S1,C1,S2,C2,S3,C3.
// Individual results remain raw; the paired report compares load medians and retains every other verdict.
// Output: the result JSON, PASS/FAIL per gated metric, a final ORACLE line; exit 1 on failure.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const tooling = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** The public /review/ CSP header (as in e2e-integration.mjs --local). */
export const FIXED_CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://cdn.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://eu.cdn.beatsaver.com https://na.cdn.beatsaver.com; font-src 'self'; connect-src 'self' blob: data: https://api.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://api.aerobeat-workouts.com https://cdn.jsdelivr.net https://storage.googleapis.com https://cdn.beatsaver.com https://eu.cdn.beatsaver.com https://na.cdn.beatsaver.com; media-src 'self' blob: https://cfcdn.beatsaver.com https://r2cdn.beatsaver.com https://cdn.beatsaver.com https://eu.cdn.beatsaver.com https://na.cdn.beatsaver.com; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'";
/** @type {Record<string, string>} */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.ico': 'image/x-icon', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.ply': 'application/octet-stream', '.task': 'application/octet-stream', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.otf': 'font/otf', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.ktx2': 'image/ktx2' };

/** Defaults when the baseline file has none. */
export const DEFAULT_CEILINGS = { loadMs: 60000, frameP95Ms: 50, heapMB: 1500 };
export const DEFAULT_REGRESSION = 0.2;
/** Gated metrics and the ceiling each one is held to. */
export const GATED = /** @type {const} */ ({ loadMs: 'loadMs', menuFrameP95Ms: 'frameP95Ms', playFrameP95Ms: 'frameP95Ms', heapMenuMB: 'heapMB', heapAfterRunMB: 'heapMB' });

/**
 * Serve a directory under a path prefix with the public CSP (one static file per request).
 * @param {string} root directory
 * @param {{ prefix: string, index?: string, port?: number, host?: string }} options prefix like "/review/integration/"
 * @returns {Promise<{ server: http.Server, base: string }>}
 */
export async function serveDir(root, { prefix, index = 'index.html', port = 0, host = '127.0.0.1' }) {
  const server = http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url ?? '/', 'http://local');
    const rel = decodeURIComponent(pathname.slice(prefix.length));
    const file = path.normalize(path.join(root, rel === '' ? index : rel));
    if (!pathname.startsWith(prefix) || !file.startsWith(root + path.sep)) { res.writeHead(404); res.end(); return; }
    try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'content-security-policy': FIXED_CSP, 'cache-control': 'no-cache' }); res.end(body); }
    catch { res.writeHead(404, { 'content-security-policy': FIXED_CSP }); res.end(); }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, host, () => resolve(undefined)); });
  const address = /** @type {import('node:net').AddressInfo} */ (server.address());
  return { server, base: `http://${host}:${address.port}${prefix}` };
}

/**
 * Percentiles of frame times (ms), nearest-rank as in scripts/perf-vr.mjs.
 * @param {number[]} values
 * @returns {{ n: number, p50: number | null, p95: number | null, p99: number | null, mean: number | null }}
 */
export function percentiles(values) {
  const v = [...values].sort((a, b) => a - b);
  const q = (/** @type {number} */ p) => (v.length ? +v[Math.min(v.length - 1, Math.floor(p * v.length))].toFixed(2) : null);
  return { n: v.length, p50: q(0.5), p95: q(0.95), p99: q(0.99), mean: v.length ? +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2) : null };
}

/**
 * Frame-to-frame intervals from XR frame timestamps.
 * @param {number[]} stamps
 */
export function intervals(stamps) { return stamps.slice(1).map((t, i) => t - stamps[i]); }

/**
 * The shortest fixture map (the perf run plays it).
 * @param {{ maps: { mapId: string, title: string, seconds: number }[] }} fixtures
 */
export function shortestMap(fixtures) { return [...fixtures.maps].sort((a, b) => a.seconds - b.seconds)[0]; }

/**
 * The shortest fixture map whose BeatSaver archive host the page CSP allows (the game imports it with
 * fetch; a blocked host fails with "Failed to fetch"). Falls back to the shortest map when BeatSaver is unreachable.
 * @param {{ maps: { mapId: string, title: string, seconds: number }[] }} fixtures
 */
export async function importableShortest(fixtures) {
  const connect = /connect-src ([^;]*)/u.exec(FIXED_CSP)?.[1].split(/\s+/u) ?? [];
  for (const m of [...fixtures.maps].sort((a, b) => a.seconds - b.seconds)) {
    const api = await fetch(`https://api.beatsaver.com/maps/id/${m.mapId}`).then((r) => (r.ok ? r.json() : null), () => null);
    const zip = api?.versions?.[0]?.downloadURL;
    if (!zip) return shortestMap(fixtures);
    if (connect.includes(new URL(zip).origin)) return m;
    console.log(`INFO map ${m.mapId} skipped: its archive host ${new URL(zip).origin} is not in the page CSP connect-src`);
  }
  return null;
}

/**
 * @typedef {Record<string, number | null>} Metrics flat metric map (ms or MB)
 * @typedef {{ version: string, date: string, metrics: Metrics }} BaselineEntry
 * @typedef {{ ceilings?: Partial<typeof DEFAULT_CEILINGS>, regressionLimit?: number, baseline?: BaselineEntry | null }} BaselineFile
 * @typedef {{ metric: string, value: number | null, baseline: number | null, ceiling: number, pass: boolean, note: string }} JudgeRow
 */

/**
 * The gate rule: every gated metric was measured, is under its ceiling, and is at most
 * `regressionLimit` worse than the baseline's value for the same metric (when there is one).
 * @param {Metrics} metrics
 * @param {BaselineFile} file
 * @returns {{ pass: boolean, rows: JudgeRow[], baselineVersion: string | null }}
 */
export function judge(metrics, file) {
  const ceilings = { ...DEFAULT_CEILINGS, ...(file.ceilings ?? {}) };
  const limit = file.regressionLimit ?? DEFAULT_REGRESSION;
  const base = file.baseline?.metrics ?? null;
  /** @type {JudgeRow[]} */
  const rows = [];
  for (const [metric, ceilingKey] of Object.entries(GATED)) {
    const value = metrics[metric] ?? null, ceiling = ceilings[ceilingKey], baseline = base?.[metric] ?? null;
    if (value === null) { rows.push({ metric, value, baseline, ceiling, pass: false, note: 'not measured' }); continue; }
    const notes = [];
    let pass = true;
    if (value > ceiling) { pass = false; notes.push(`over ceiling ${ceiling}`); }
    if (baseline !== null && baseline > 0) {
      const change = (value - baseline) / baseline;
      if (change > limit) { pass = false; notes.push(`${(change * 100).toFixed(0)}% worse than baseline ${baseline} (limit ${(limit * 100).toFixed(0)}%)`); }
      else notes.push(`${change >= 0 ? '+' : ''}${(change * 100).toFixed(0)}% vs baseline ${baseline}`);
    } else notes.push('no baseline');
    rows.push({ metric, value, baseline, ceiling, pass, note: notes.join('; ') });
  }
  return { pass: rows.every((r) => r.pass), rows, baselineVersion: file.baseline?.version ?? null };
}

/** Paired load is approved from 0.1.3 only; legacy invocations remain unchanged. @param {string} version */
export function pairedLoadAllowed(version) {
  if (!/^\d+\.\d+\.\d+$/u.test(version)) return false;
  const [major, minor, patch] = version.split('.').map(Number);
  return major > 0 || minor > 1 || (minor === 1 && patch >= 3);
}

/** Cheap target equivalence only, not build/version provenance. @param {string} a @param {string} b */
export function samePerfTarget(a, b) {
  const normalize = (/** @type {string} */ target) => {
    if (/^https?:/iu.test(target)) {
      const url = new URL(target);
      // Fragments and cache-busting query strings do not make a different release reference.
      url.hash = ''; url.search = ''; url.pathname = url.pathname.replace(/\/+$/u, '') || '/';
      return url.href;
    }
    return path.resolve(target);
  };
  return normalize(a) === normalize(b);
}

/**
 * @typedef {{ metrics: Metrics, verdict: ReturnType<typeof judge>, errors: string[], environment?: { note: string, renderer: string, device: string } }} PerfSample
 * @typedef {{ code: number | null, result: PerfSample | null }} PerfRun
 */

/**
 * All six observations are binding. Only historical load regression is replaced, not measurement
 * failures, errors or any other metric. EACH stable/candidate observation must be <=60000 ms,
 * even when its group's median passes. Individual native verdicts remain in their original files.
 * @param {PerfRun[]} stable @param {PerfRun[]} candidate
 */
export function judgePaired(stable, candidate) {
  /** @type {JudgeRow[]} */
  const rows = [];
  const invalidRuns = [];
  for (const [role, runs] of /** @type {const} */ ([['stable', stable], ['candidate', candidate]])) {
    if (runs.length !== 3) invalidRuns.push(`${role}: expected exactly 3 observations`);
    for (const [i, run] of runs.entries()) {
      const result = run.result, label = `${role}${i + 1}`;
      const other = Object.keys(GATED).filter((key) => key !== 'loadMs');
      const valid = result && Array.isArray(result.errors) && result.errors.length === 0
        && Object.keys(GATED).every((key) => typeof result.metrics?.[key] === 'number' && Number.isFinite(result.metrics[key]) && Number(result.metrics[key]) >= 0)
        && Number(result.metrics.loadMs) > 0 && Number(result.metrics.loadMs) <= DEFAULT_CEILINGS.loadMs
        && Array.isArray(result.verdict?.rows) && other.every((key) => result.verdict.rows.some((row) => row.metric === key && row.pass))
        && (run.code === 0 || (run.code === 1 && result.verdict.pass === false && result.verdict.rows.some((row) => row.metric === 'loadMs' && !row.pass)
          && result.verdict.rows.every((row) => row.pass || row.metric === 'loadMs')));
      if (!valid) invalidRuns.push(`${label}: missing/failed measurement, error, ceiling or non-load gate failure`);
      if (Array.isArray(result?.verdict?.rows)) rows.push(...result.verdict.rows.filter((row) => row.metric !== 'loadMs').map((row) => ({ ...row, metric: `${label}.${row.metric}` })));
    }
  }
  /** @param {PerfRun[]} runs */
  const median = (runs) => runs.length === 3 && runs.every((run) => typeof run.result?.metrics?.loadMs === 'number' && Number.isFinite(run.result.metrics.loadMs))
    ? /** @type {number[]} */ (runs.map((run) => run.result?.metrics.loadMs)).sort((a, b) => a - b)[1] : null;
  const stableMedianMs = median(stable), candidateMedianMs = median(candidate);
  const loadPass = stableMedianMs !== null && stableMedianMs > 0 && candidateMedianMs !== null
    && candidateMedianMs <= stableMedianMs * 1.20 && candidateMedianMs <= 60000;
  rows.unshift({ metric: 'loadMs', value: candidateMedianMs, baseline: stableMedianMs, ceiling: 60000, pass: loadPass,
    note: 'median of 3 fresh runs each; candidate <= stable × 1.20 and <= 60000 ms' });
  return { pass: invalidRuns.length === 0 && loadPass && rows.every((row) => row.pass), rows, baselineVersion: 'paired stable (same window)', stableMedianMs, candidateMedianMs, invalidRuns };
}

/**
 * Diagnostic identity only: never retain queries, credentials, dynamic API paths or blob/data payloads.
 * Static asset basenames are enough to compare bundles across the root and immutable release paths.
 * @param {string} raw
 */
export function requestIdentity(raw) {
  try {
    const url = new URL(raw);
    if (!['http:', 'https:'].includes(url.protocol)) return { origin: null, path: null };
    const asset = /\/assets\/([a-zA-Z0-9_.-]+\.(?:js|mjs|css|wasm|json|png|jpg|webp|glb|ktx2|ogg|mp3|woff2|task))$/u.exec(url.pathname);
    return { origin: url.origin, path: asset ? `/assets/${asset[1]}` : url.pathname === '/' ? '/' : null };
  } catch { return { origin: null, path: null }; }
}

/**
 * CDP monotonic seconds -> diagnostic milliseconds. Missing timing is not zero.
 * @param {number | undefined} seconds
 */
const diagnosticMs = (seconds) => Number.isFinite(seconds) ? +(Number(seconds) * 1000).toFixed(2) : null;

/**
 * Fixed cache-only header whitelist; never retain the raw headers object.
 * Values are bounded printable scalars, with age restricted to decimal seconds.
 * @param {Record<string, unknown> | undefined} headers
 * @returns {Record<string, string>}
 */
function cacheHeaders(headers) {
  /** @type {Record<string, string>} */
  const safe = {};
  for (const [key, raw] of Object.entries(headers ?? {})) {
    const name = key.toLowerCase();
    if (!['cache-control', 'age', 'x-cache', 'cf-cache-status'].includes(name)) continue;
    if (typeof raw !== 'string' && !(typeof raw === 'number' && Number.isFinite(raw))) continue;
    const value = String(raw).trim().slice(0, 200);
    if (name === 'age' ? /^\d{1,20}$/u.test(value) : /^[a-zA-Z0-9 ,=_.;-]+$/u.test(value)) safe[name] = value;
  }
  return safe;
}

/** @typedef {Partial<Record<'requestTime' | 'dnsStart' | 'dnsEnd' | 'connectStart' | 'connectEnd' | 'sendStart' | 'sendEnd' | 'receiveHeadersStart' | 'receiveHeadersEnd', number>>} ChromeTiming */

/**
 * Existing response.timing only: requestTime is monotonic seconds; the other offsets are already ms.
 * Chrome uses -1 for unavailable phases. Do not infer wire time from renderer event timestamps.
 * @param {ChromeTiming} [timing]
 */
export function resourceTiming(timing) {
  if (!timing) return null;
  /** @type {Record<string, number | null>} */
  const safe = {};
  for (const name of /** @type {const} */ (['requestTime', 'dnsStart', 'dnsEnd', 'connectStart', 'connectEnd', 'sendStart', 'sendEnd', 'receiveHeadersStart', 'receiveHeadersEnd'])) {
    const value = timing[name];
    safe[name === 'requestTime' ? 'requestTimeMs' : name] = typeof value === 'number' && Number.isFinite(value) && value >= 0
      ? name === 'requestTime' ? diagnosticMs(value) : value : null;
  }
  return safe;
}

/** @param {string | undefined} value */
const safeMime = (value) => typeof value === 'string' && value.length <= 100 && /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/iu.test(value) ? value : null;

/**
 * Passive request ledger. Redirect hops get separate rows; unfinished requests keep null durations.
 * Only explicit safe fields and whitelisted cache summaries are copied, never raw headers, bodies or failure text.
 */
export function requestTimings() {
  /** @typedef {{ origin: string | null, path: string | null, startMs: number | null, responseMs: number | null, durationMs: number | null, status: number | null, encodedBytes: number | null, servedFromCache: boolean, fromDiskCache: boolean, fromServiceWorker: boolean, cacheHeaders: Record<string, string>, mimeType: string | null, networkTiming: ReturnType<typeof resourceTiming>, outcome: string }} RequestTiming */
  /** @type {RequestTiming[]} */
  const requests = [];
  /** @type {Map<string, { row: RequestTiming, timestamp: number }>} */
  const active = new Map();
  /** @type {number | undefined} */
  let first;
  /** @param {string} id @param {number} timestamp @param {string} outcome @param {number} [bytes] */
  const finish = (id, timestamp, outcome, bytes) => {
    const entry = active.get(id);
    if (!entry) return;
    entry.row.durationMs = diagnosticMs(timestamp - entry.timestamp);
    entry.row.outcome = outcome;
    if (Number.isFinite(bytes)) entry.row.encodedBytes = Number(bytes);
    active.delete(id);
  };
  /** @param {{ requestId: string, response: { status: number, fromDiskCache?: boolean, fromServiceWorker?: boolean, headers?: Record<string, unknown>, timing?: ChromeTiming, mimeType?: string }, timestamp: number }} event */
  const response = (event) => {
    const entry = active.get(event.requestId);
    if (!entry) return;
    Object.assign(entry.row, { responseMs: diagnosticMs(event.timestamp - entry.timestamp), status: event.response.status,
      fromDiskCache: Boolean(event.response.fromDiskCache), fromServiceWorker: Boolean(event.response.fromServiceWorker), cacheHeaders: cacheHeaders(event.response.headers),
      mimeType: safeMime(event.response.mimeType), networkTiming: resourceTiming(event.response.timing) });
  };
  return {
    requests,
    response,
    /** @param {{ requestId: string, timestamp: number, request: { url: string }, redirectResponse?: { status: number, fromDiskCache?: boolean, fromServiceWorker?: boolean, headers?: Record<string, unknown>, timing?: ChromeTiming, mimeType?: string } }} event */
    started(event) {
      if (event.redirectResponse) {
        response({ ...event, response: event.redirectResponse });
        finish(event.requestId, event.timestamp, 'redirect');
      }
      first ??= event.timestamp;
      const row = { ...requestIdentity(event.request.url), startMs: diagnosticMs(event.timestamp - first), responseMs: null,
        durationMs: null, status: null, encodedBytes: null, servedFromCache: false, fromDiskCache: false, fromServiceWorker: false, cacheHeaders: {}, mimeType: null, networkTiming: null, outcome: 'pending' };
      requests.push(row);
      active.set(event.requestId, { row, timestamp: event.timestamp });
    },
    /** @param {{ requestId: string }} event */
    cached(event) { const entry = active.get(event.requestId); if (entry) entry.row.servedFromCache = true; },
    /** @param {{ requestId: string, timestamp: number, encodedDataLength: number }} event */
    finished(event) { finish(event.requestId, event.timestamp, 'finished', event.encodedDataLength); },
    /** @param {{ requestId: string, timestamp: number, canceled?: boolean }} event */
    failed(event) { finish(event.requestId, event.timestamp, event.canceled ? 'canceled' : 'failed'); }
  };
}

/**
 * Reuse existing Performance.getMetrics responses, not a new page probe or measurement window.
 * Cumulative CDP durations since Performance.enable; snapshots occur AFTER the existing heap GC,
 * not at the exact contentShown instant. TaskDuration includes ScriptDuration (do not add them).
 * @param {{ name: string, value: number }[]} metrics
 */
export function scriptingTiming(metrics) {
  const value = (/** @type {string} */ name) => diagnosticMs(metrics.find((m) => m.name === name)?.value);
  return { timestampMs: value('Timestamp'), scriptDurationMs: value('ScriptDuration'), taskDurationMs: value('TaskDuration') };
}

/**
 * Page shapes the probes read (structural, only the members used here).
 * @typedef {{ set: (x: number, y: number, z: number, w?: number) => void }} Settable
 * @typedef {{ position: Settable, quaternion: Settable }} Pose
 * @typedef {{ position: Settable, quaternion: Settable, controllers: { left: Pose, right: Pose } }} XrDevice
 * @typedef {{ screen: { id: string }, moving: boolean, xr: { available: boolean, active: boolean }, setHidden: (hidden: boolean) => void, app: unknown, context: { camera: unknown }, rig: unknown }} MenuHandle
 * @typedef {{ graph?: { gameplay: { getSnapshot: () => { session?: { state: string } } } }, lifecycle: string, lastError?: { message: string } | null, playInHostedVr: (host: Record<string, unknown>, selection: Record<string, unknown>) => Promise<void> }} GameHandle
 * @typedef {{ menu: MenuHandle, game: GameHandle, state: { mode: string }, contentShown: Promise<unknown> }} IntegrationHandle
 * @typedef {{ __integration?: IntegrationHandle, __xrDevice: XrDevice, __xrFrames: number[], __playError: string | null }} PerfWindow
 */

/** XR frame recorder injected after IWER: one timestamp per XR frame of every session the page requests. */
function recordXrFrames() {
  const w = /** @type {Window & { __xrFrames: number[] }} */ (/** @type {unknown} */ (window));
  w.__xrFrames = [];
  const xr = navigator.xr;
  if (!xr) return;
  const request = xr.requestSession.bind(xr);
  xr.requestSession = async (mode, options) => {
    const session = await request(mode, options);
    const raf = session.requestAnimationFrame.bind(session);
    let last = -1;
    session.requestAnimationFrame = (callback) => raf((time, frame) => { if (time !== last) { last = time; w.__xrFrames.push(time); } callback(time, frame); });
    return session;
  };
}

/** @param {string} name @param {string | undefined} fallback */
const flag = (name, fallback = undefined) => { const hit = process.argv.find((a) => a === `--${name}` || a.startsWith(`--${name}=`)); return hit === undefined ? fallback : hit.includes('=') ? hit.slice(hit.indexOf('=') + 1) : 'true'; };

/**
 * Explicit opt-in batch around the unchanged raw runner. A new browser process/context per run;
 * S1,C1,S2,C2,S3,C3, sequentially with identical map/seconds/baseline. No retries or best selection.
 */
async function pairedMain() {
  const stableTarget = flag('paired-stable'), candidateTarget = flag('build'), version = flag('version', '');
  if (!pairedLoadAllowed(version ?? '') || !stableTarget || stableTarget === 'true' || !candidateTarget || candidateTarget === 'true') {
    console.log('FAIL setup :: paired mode requires --version >=0.1.3, --paired-stable=<previous stable dir|url> and --build=<candidate dir|url>'); return 1;
  }
  if (samePerfTarget(stableTarget, candidateTarget)) { console.log('FAIL setup :: stable and candidate must be distinct targets'); return 1; }
  if (flag('write-baseline') !== undefined) { console.log('FAIL setup :: paired mode never writes a historical baseline'); return 1; }
  // Resolve the existing default once, so all six runs use the same fixture even if CDN routing changes.
  const fixtures = JSON.parse(readFileSync(path.join(tooling, 'releases/fixtures.json'), 'utf8'));
  const map = flag('map') ?? (await importableShortest(fixtures))?.mapId;
  if (!map) { console.log('FAIL setup :: no importable fixture map for paired perf'); return 1; }
  const stamp = new Date().toISOString().replace(/[-:]/gu, '').replace('T', '-').slice(0, 15);
  const out = path.resolve(flag('out', path.join(tooling, '.tmp/perf-release', `${stamp}-paired.json`)) ?? '');
  mkdirSync(path.dirname(out), { recursive: true });
  // A fresh directory prevents an early failed child from being mistaken for an old result.
  const runDir = mkdtempSync(`${out}.runs-`), started = new Date().toISOString();
  /** @type {{ stable: PerfRun[], candidate: PerfRun[] }} */
  const runs = { stable: [], candidate: [] };
  const files = [];
  for (let i = 1; i <= 3; i++) for (const role of /** @type {const} */ (['stable', 'candidate'])) {
    const target = role === 'stable' ? stableTarget : candidateTarget, file = path.join(runDir, `${role}-${i}.json`);
    const args = [fileURLToPath(import.meta.url), `--build=${target}`, `--out=${file}`, `--seconds=${flag('seconds', '12')}`, `--map=${map}`,
      ...(flag('baseline') ? [`--baseline=${flag('baseline')}`] : [])];
    console.log(`INFO paired run ${role} ${i}/3; individual report ${file}`);
    /** @type {number | null} */
    const code = await new Promise((resolve) => {
      const child = spawn(process.execPath, args, { stdio: 'inherit', env: process.env });
      child.once('error', () => resolve(null)); child.once('close', (exit) => resolve(exit));
    });
    /** @type {PerfSample | null} */
    let result = null;
    try { result = JSON.parse(readFileSync(file, 'utf8')); } catch { /* Missing/malformed native result fails the paired verdict. */ }
    runs[role].push({ code, result }); files.push({ role, index: i, code, file });
  }
  const verdict = judgePaired(runs.stable, runs.candidate);
  const environment = runs.candidate[0]?.result?.environment ?? { device: 'not measured', renderer: 'not measured', note: 'Missing native measurement.' };
  const result = { schema: 'aerobeat/release_perf_paired_result', version, build: candidateTarget, stable: stableTarget, started, date: new Date().toISOString(),
    metrics: { loadMs: verdict.candidateMedianMs }, environment, verdict, baselineNote: `Paired load: stable median ${verdict.stableMedianMs} ms, candidate median ${verdict.candidateMedianMs} ms (3 each; <=20% and <=60000 ms). All six individual non-load gates, errors and absolute ceilings remain binding.`,
    details: { pairedRuns: files }, errors: verdict.invalidRuns };
  writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);
  for (const row of verdict.rows) console.log(`${row.pass ? 'PASS' : 'FAIL'} perf ${row.metric} ${row.value ?? '-'} (${row.note})`);
  for (const error of verdict.invalidRuns) console.log(`FAIL paired measurement :: ${error}`);
  console.log(`ORACLE perf-release-paired ${verdict.pass ? 'PASS' : 'FAIL'} (stable median ${verdict.stableMedianMs}; candidate median ${verdict.candidateMedianMs}; 3+3 fresh runs; out ${out})`);
  return verdict.pass ? 0 : 1;
}

async function main() {
  const { chromium } = await import('playwright');
  const buildArg = flag('build');
  if (!buildArg) { console.log('FAIL setup :: --build=<dir|url> is required'); return 1; }
  const seconds = Number(flag('seconds', '12'));
  const throttle = 4;
  const baselinePath = path.resolve(tooling, flag('baseline', 'releases/perf-baseline.json') ?? '');
  const writeBaseline = flag('write-baseline') === 'true';
  const version = flag('version');
  if (writeBaseline && !version) { console.log('FAIL setup :: --write-baseline needs --version=<v>'); return 1; }
  const stamp = new Date().toISOString().replace(/[-:]/gu, '').replace('T', '-').slice(0, 15);
  const out = path.resolve(flag('out', path.join(tooling, '.tmp/perf-release', `${stamp}.json`)) ?? '');
  const fixtures = JSON.parse(readFileSync(path.join(tooling, 'releases/fixtures.json'), 'utf8'));
  const mapArg = flag('map');
  const map = mapArg ? fixtures.maps.find((/** @type {{ mapId: string }} */ m) => m.mapId === mapArg) : await importableShortest(fixtures);
  if (!map) { console.log(`FAIL setup :: ${mapArg ? `--map=${mapArg} is not a fixture map` : 'no fixture map has an archive the page CSP allows'}`); return 1; }
  const projects = path.resolve(tooling, '..');
  const iwerPath = process.env.AEROBEAT_IWER ?? path.join(projects, 'aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js');
  if (!existsSync(iwerPath)) { console.log(`FAIL setup :: IWER not found at ${iwerPath} (set AEROBEAT_IWER)`); return 1; }

  /** @type {http.Server | null} */
  let server = null;
  let url = buildArg;
  if (!/^https?:/u.test(buildArg)) {
    const dir = path.resolve(buildArg);
    const index = existsSync(path.join(dir, 'index.html')) ? 'index.html' : 'integration.html';
    if (!existsSync(path.join(dir, index))) { console.log(`FAIL setup :: no index.html or integration.html in ${dir}`); return 1; }
    // localhost:5173: the AeroBeat API's CORS allows only that origin and the public site.
    ({ server, base: url } = await serveDir(dir, { prefix: '/review/integration/', index, port: 5173, host: 'localhost' }));
  }
  const environment = { device: 'IWER metaQuest2 (emulated)', cpuThrottle: throttle, renderer: 'Chromium SwiftShader (software)', note: 'Software rendering is not a Quest: compare only with earlier runs of this script.' };
  console.log(`target ${url}; ${environment.device}; CPU ${throttle}x; ${seconds} s per phase; map ${map.mapId} (${map.title}, ${map.seconds} s)`);
  const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  /** @type {Metrics} */
  const metrics = { loadMs: null, menuFrameP50Ms: null, menuFrameP95Ms: null, menuFrameP99Ms: null, playFrameP50Ms: null, playFrameP95Ms: null, playFrameP99Ms: null, heapMenuMB: null, heapAfterRunMB: null };
  /** @type {Record<string, unknown>} */
  const details = {};
  /** @type {string[]} */
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await context.addInitScript({ content: `${readFileSync(iwerPath, 'utf8')}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest2); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();\n;(${recordXrFrames.toString()})();` });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
    const cdp = await context.newCDPSession(page);
    await cdp.send('Performance.enable');
    // Diagnostic-only CDP listeners: no interception, cache override, tracing or page-side observer.
    const network = requestTimings();
    const diagnostics = { networkEnabled: false, instrumentationErrors: 0, requests: network.requests,
      scripting: /** @type {ReturnType<typeof scriptingTiming>[]} */ ([]),
      note: 'Request startMs is relative to first observed request; pending durations are unknown. networkTiming requestTimeMs is monotonic ms; phase fields are ms offsets from that anchor (-1 becomes null), not renderer event elapsed times. Scripting snapshots are cumulative CDP time at existing menu/after-run heap reads, after GC; TaskDuration includes ScriptDuration.' };
    details.diagnostics = diagnostics;
    /** @template T @param {(event: T) => void} fn */
    const passive = (fn) => (/** @type {T} */ event) => { try { fn(event); } catch { diagnostics.instrumentationErrors++; } };
    try {
      cdp.on('Network.requestWillBeSent', passive(network.started));
      cdp.on('Network.responseReceived', passive(network.response));
      cdp.on('Network.requestServedFromCache', passive(network.cached));
      cdp.on('Network.loadingFinished', passive(network.finished));
      cdp.on('Network.loadingFailed', passive(network.failed));
      await cdp.send('Network.enable');
      diagnostics.networkEnabled = true;
    } catch { diagnostics.instrumentationErrors++; }
    const heapMB = async () => { await cdp.send('HeapProfiler.collectGarbage'); const { metrics: m } = await cdp.send('Performance.getMetrics');
      try { diagnostics.scripting.push(scriptingTiming(m)); } catch { diagnostics.instrumentationErrors++; }
      return +((m.find((x) => x.name === 'JSHeapUsedSize')?.value ?? 0) / 1e6).toFixed(1); };
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
    // Page probes are functions, never strings: the page's CSP has no 'unsafe-eval', and Playwright evals string predicates.
    /** @template T @param {(arg: T) => unknown} fn @param {number} timeout @param {T} [arg] */
    const until = (fn, timeout, arg) => page.waitForFunction(fn, /** @type {T} */ (arg), { timeout, polling: 100 }).then(() => true, () => false);

    // (a) load: navigation start -> the live playlists are on the menu.
    await page.goto(url, { waitUntil: 'commit', timeout: 120000 });
    if (!(await until(() => Boolean(/** @type {PerfWindow} */ (/** @type {unknown} */ (window)).__integration?.menu), 120000))) throw new Error('the menu never started');
    const shown = await page.evaluate(() => /** @type {IntegrationHandle} */ (/** @type {PerfWindow} */ (/** @type {unknown} */ (window)).__integration).contentShown.then(() => performance.now(), (e) => `error: ${e instanceof Error ? e.message : String(e)}`));
    if (typeof shown !== 'number') throw new Error(`content not shown: ${shown}`);
    metrics.loadMs = Math.round(shown);
    console.log(`INFO load: menu ready (live playlists shown) ${metrics.loadMs} ms after navigation start`);
    await until(() => { const g = /** @type {GameHandle | null} */ (document.querySelector('aero-game')); return Boolean(g?.graph && g.lifecycle === 'connected'); }, 120000);
    await until(() => { const m = /** @type {IntegrationHandle} */ (/** @type {PerfWindow} */ (/** @type {unknown} */ (window)).__integration).menu; return m.screen.id === 'home' && !m.moving; }, 30000);
    metrics.heapMenuMB = await heapMB();

    // (b1) menu in VR.
    if (!(await until(() => /** @type {IntegrationHandle} */ (/** @type {PerfWindow} */ (/** @type {unknown} */ (window)).__integration).menu.xr.available, 20000))) throw new Error('XR not available on the menu');
    await page.locator('button.aerobeat-vr-button').click();
    if (!(await until(() => /** @type {IntegrationHandle} */ (/** @type {PerfWindow} */ (/** @type {unknown} */ (window)).__integration).menu.xr.active, 20000))) throw new Error('Enter VR did not start a session');
    await page.evaluate(() => { const d = /** @type {PerfWindow} */ (/** @type {unknown} */ (window)).__xrDevice; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1); });
    await page.waitForTimeout(1500);
    /** @returns {Promise<number[]>} */
    const takeFrames = () => page.evaluate(() => { const w = /** @type {PerfWindow} */ (/** @type {unknown} */ (window)); const f = w.__xrFrames; w.__xrFrames = []; return f; });
    await takeFrames();
    await page.waitForTimeout(seconds * 1000);
    const menu = percentiles(intervals(await takeFrames()));
    details.menuFrame = menu;
    Object.assign(metrics, { menuFrameP50Ms: menu.p50, menuFrameP95Ms: menu.p95, menuFrameP99Ms: menu.p99 });
    console.log(`INFO menu in VR: ${menu.n} frames, p50 ${menu.p50} p95 ${menu.p95} p99 ${menu.p99} ms`);

    // (b2) a Play run hosted in the menu's XR session (as the menu's Play does in VR), shortest fixture map.
    /** @param {number[]} l @param {number[]} r */
    const grips = (l, r) => page.evaluate(([a, b]) => { const d = /** @type {PerfWindow} */ (/** @type {unknown} */ (window)).__xrDevice; d.controllers.left.position.set(a[0], a[1], a[2]); d.controllers.right.position.set(b[0], b[1], b[2]); d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1); }, [l, r]);
    // The song import (network, decode) runs unthrottled as perf-vr.mjs does; only measurement windows are throttled.
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await grips([-0.2, 1.0, -0.2], [0.2, 1.0, -0.2]);
    const t0 = Date.now();
    await page.evaluate((song) => {
      const w = /** @type {PerfWindow} */ (/** @type {unknown} */ (window)), x = /** @type {IntegrationHandle} */ (w.__integration), m = x.menu;
      x.state.mode = 'game'; m.setHidden(true); w.__playError = null;
      x.game.playInHostedVr({ app: m.app, camera: m.context.camera, parent: m.rig }, { maps: [song] }).catch((e) => { w.__playError = e instanceof Error ? e.message : String(e); });
    }, { id: map.mapId, name: map.title });
    const sessionState = () => page.evaluate(() => { const g = /** @type {GameHandle} */ (document.querySelector('aero-game')); return `${g.graph?.gameplay.getSnapshot().session?.state} ${/** @type {PerfWindow} */ (/** @type {unknown} */ (window)).__playError ?? ''} ${g.lastError?.message ?? ''}`; });
    if (!(await until(() => { const g = /** @type {GameHandle} */ (document.querySelector('aero-game')); return g.graph?.gameplay.getSnapshot().session?.state === 'calibrating' || Boolean(/** @type {PerfWindow} */ (/** @type {unknown} */ (window)).__playError) || Boolean(g.lastError); }, 240000))) throw new Error(`hosted Play never reached the T-pose prompt (${await sessionState()})`);
    const playError = await page.evaluate(() => /** @type {PerfWindow} */ (/** @type {unknown} */ (window)).__playError);
    const gameError = await page.evaluate(() => (/** @type {GameHandle} */ (document.querySelector('aero-game'))).lastError?.message ?? null);
    if (playError || gameError) throw new Error(`hosted Play failed: ${playError ?? gameError}`);
    details.importSeconds = +((Date.now() - t0) / 1000).toFixed(1);
    await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
    if (!(await until(() => (/** @type {GameHandle} */ (document.querySelector('aero-game'))).graph?.gameplay.getSnapshot().session?.state === 'playing', 30000))) throw new Error(`T-pose did not start play (${await sessionState()})`);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
    await takeFrames();
    const start = Date.now();
    while (Date.now() - start < seconds * 1000) {
      const t = (Date.now() - start) / 1000;
      await page.evaluate((tt) => { const d = /** @type {PerfWindow} */ (/** @type {unknown} */ (window)).__xrDevice, y = 1.35 + 0.35 * Math.sin(tt * 6), x = 0.3 * Math.cos(tt * 3); d.controllers.left.position.set(-0.2 + x, y, -0.45); d.controllers.right.position.set(0.2 - x, 2.7 - y, -0.45); }, t);
      await page.waitForTimeout(50);
    }
    const play = percentiles(intervals(await takeFrames()));
    details.playFrame = play;
    details.playState = (await sessionState()).trim();
    Object.assign(metrics, { playFrameP50Ms: play.p50, playFrameP95Ms: play.p95, playFrameP99Ms: play.p99 });
    console.log(`INFO play in VR (${map.mapId}): ${play.n} frames, p50 ${play.p50} p95 ${play.p95} p99 ${play.p99} ms; import ${details.importSeconds} s; state ${details.playState}`);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    metrics.heapAfterRunMB = await heapMB();
  } catch (error) {
    errors.unshift(error instanceof Error ? error.message : String(error));
    console.log(`FAIL measure :: ${errors[0]}`);
  } finally { await browser.close(); server?.close(); }

  /** @type {BaselineFile} */
  const file = existsSync(baselinePath) ? JSON.parse(readFileSync(baselinePath, 'utf8')) : {};
  const verdict = judge(metrics, file);
  for (const r of verdict.rows) console.log(`${r.pass ? 'PASS' : 'FAIL'} perf ${r.metric} ${r.value ?? '-'} (ceiling ${r.ceiling}; ${r.note})`);
  let baselineNote = verdict.baselineVersion ? `vs baseline ${verdict.baselineVersion}` : 'no baseline yet';
  const measured = Object.keys(GATED).every((k) => metrics[k] !== null);
  if (writeBaseline && !measured) baselineNote = 'baseline NOT recorded: a gated metric was not measured';
  else if (writeBaseline && file.baseline && !verdict.pass) baselineNote = `baseline NOT replaced: this run fails against ${verdict.baselineVersion}`;
  else if (writeBaseline) {
    file.baseline = { version: String(version), date: new Date().toISOString(), metrics };
    writeFileSync(baselinePath, `${JSON.stringify(file, null, 2)}\n`);
    baselineNote = `baseline recorded for ${version}`;
  }
  const result = { schema: 'aerobeat/release_perf_result', build: buildArg, url, date: new Date().toISOString(), seconds, map: { mapId: map.mapId, title: map.title }, environment, metrics, details, verdict, baselineNote, errors };
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify({ metrics, details }, null, 1));
  console.log(`ORACLE perf-release ${verdict.pass ? 'PASS' : 'FAIL'} (load ${metrics.loadMs} ms; menu VR p95 ${metrics.menuFrameP95Ms} ms; play VR p95 ${metrics.playFrameP95Ms} ms; heap ${metrics.heapMenuMB}/${metrics.heapAfterRunMB} MB; ${baselineNote}; ${environment.renderer}, ${environment.device}, CPU ${throttle}x: not a Quest; out ${path.relative(tooling, out)})`);
  return verdict.pass ? 0 : 1;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) process.exit(await (flag('paired-stable') !== undefined ? pairedMain() : main()));
