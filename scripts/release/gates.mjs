// @ts-check
// Release gates (Bead aerobeat-web-assembly-otnf.4; plan .plans/2026-12-01-release-tooling.md).
// Runs the candidate's EXISTING suites in order, one browser at a time, and writes one report:
//   checks  npm run check, npm run test:unit (candidate), tuple.js verify (when releases/<v>/tuple.json exists)
//   build   integration build in the candidate -> releases/<v>/build/ (index.html + version.json)
//   e2e     fixture pins (BeatSaver version hashes), integration journeys, integration API, VR visual test,
//           playlist review (fixture maps + the daily playlist), theme review
//   perf    scripts/release/perf-release.mjs on the built page
// Goldens are diffed by the suites themselves (5%); the report summarises what each suite printed.
// Every suite runs FROM the candidate checkout (cwd = --repo) so suites and build match the candidate.
//
//   node scripts/release/gates.mjs --version=<v> [--repo=<candidate dir>] [--url=<deployed base>]
//        [--only=checks,build,e2e,perf] [--skip=...] [--gates=name,name] [--e2e-journeys=home,vr]
//        [--perf-seconds=12] [--perf-map=<fixture mapId>] [--write-baseline] [--dry-run]
// --url (public mode) skips checks and build; suites that need a page the release build does not carry
// are reported N/A with the reason. Output: .tmp/release-gates/<v>/<local|public>-<stamp>/report.{md,json}
// plus one log per gate. Exit 1 when a required gate fails.
import { spawn, execFileSync } from 'node:child_process';
import { cpSync, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FIXED_CSP, serveDir } from './perf-release.mjs';

const tooling = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const GROUPS = ['checks', 'build', 'e2e', 'perf'];

/**
 * @typedef {{ mapId: string, versionHash: string, title: string, seconds: number, id: string, suites?: Record<string, Record<string, unknown>> }} FixtureMap
 * @typedef {{ maps: FixtureMap[], daily: { url: string, fallbackFixture: string } }} Fixtures
 * @typedef {{ version: string, repo: string, url: string | null, only: string[], gates: string[] | null, journeys: string | null, perfSeconds: number, perfMap: string | null, writeBaseline: boolean, dryRun: boolean }} Options
 * @typedef {{ opts: Options, fixtures: Fixtures, buildDir: string, designBase: string, reportDir: string, token: boolean, buildFailed?: boolean, daily?: { maps: string[], note: string } }} Context
 * @typedef {{ status: 'fail' | 'n/a', reason: string }} Verdict
 * @typedef {{ status: 'pass' | 'fail', lines: string[] }} FnResult
 * @typedef {{ name: string, group: string, required: boolean, cwd: string, script?: string, args?: string[], env?: Record<string, string>, port?: number,
 *   applies?: (ctx: Context) => Promise<Verdict | null>, prepare?: (ctx: Context) => Promise<string[]>, fn?: (ctx: Context) => Promise<FnResult>, dryArgs?: string }} Gate
 */

/**
 * @param {string[]} argv
 * @returns {Options}
 */
export function parseArgs(argv) {
  /** @param {string} name */
  const get = (name) => { const hit = argv.find((a) => a === `--${name}` || a.startsWith(`--${name}=`)); return hit === undefined ? undefined : hit.includes('=') ? hit.slice(hit.indexOf('=') + 1) : 'true'; };
  const version = get('version');
  if (!version || version === 'true') throw new Error('--version=<v> is required');
  const list = (/** @type {string | undefined} */ v) => (v && v !== 'true' ? v.split(',').map((s) => s.trim()).filter(Boolean) : null);
  const url = get('url') ?? null;
  const skip = list(get('skip')) ?? [];
  let only = list(get('only')) ?? GROUPS;
  const unknown = [...only, ...skip].filter((g) => !GROUPS.includes(g));
  if (unknown.length) throw new Error(`unknown group(s) ${unknown.join(', ')} (${GROUPS.join(', ')})`);
  only = only.filter((g) => !skip.includes(g) && !(url && (g === 'checks' || g === 'build')));
  return { version, repo: path.resolve(get('repo') ?? process.cwd()), url: url && !url.endsWith('/') ? `${url}/` : url, only, gates: list(get('gates')), journeys: list(get('e2e-journeys'))?.join(',') ?? null, perfSeconds: Number(get('perf-seconds') ?? 12), perfMap: get('perf-map') ?? '1dcf4' /* the 0.1.0 baseline's map: perf compares like with like */, writeBaseline: get('write-baseline') === 'true', dryRun: get('dry-run') === 'true' };
}

/**
 * Playlist-review invocations: fixture maps grouped by (modes, full); full:false samples 30 s.
 * @param {FixtureMap[]} maps
 * @returns {{ name: string, maps: string[], modes: string[], full: boolean }[]}
 */
export function playlistGroups(maps) {
  /** @type {Map<string, { name: string, maps: string[], modes: string[], full: boolean }>} */
  const groups = new Map();
  for (const m of maps) {
    const spec = /** @type {{ modes?: string[], full?: boolean } | undefined} */ (m.suites?.['playlist-review']);
    if (!spec) continue;
    const modes = spec.modes ?? ['flow', 'boxing'], full = spec.full !== false, key = `${modes.join(',')}|${full}`;
    const g = groups.get(key) ?? { name: '', maps: [], modes, full };
    g.maps.push(m.mapId); g.name = `${g.name ? `${g.name}+` : ''}${m.id}`; groups.set(key, g);
  }
  return [...groups.values()];
}

/**
 * The fixture whose suites name `suite` (and, optionally, a flag inside it).
 * @param {Fixtures} fixtures @param {string} suite @param {string} [key]
 */
export function fixtureFor(fixtures, suite, key) { return fixtures.maps.find((m) => m.suites?.[suite] && (!key || m.suites[suite][key])); }

/**
 * Pinned version check for one fixture against the BeatSaver /maps/id/<id> answer. Also fails when the
 * pinned archive cannot be fetched (ranged GET; these CDNs answer HEAD with 404) or when its host is not
 * in the page CSP's connect-src (the game would get "Failed to fetch" importing it).
 * @param {FixtureMap} fixture @param {{ versions?: { hash: string, downloadURL?: string }[] } | null} api
 * @param {number} [downloadStatus] HTTP status of a ranged GET on downloadURL @param {string} [csp]
 */
export function pinStatus(fixture, api, downloadStatus = 200, csp = FIXED_CSP) {
  const live = api?.versions?.[0]?.hash ?? null, zip = api?.versions?.[0]?.downloadURL ?? '';
  const head = `fixture ${fixture.id} ${fixture.mapId}`;
  if (live !== fixture.versionHash) return { mapId: fixture.mapId, pass: false, line: `FAIL ${head} fixture drifted: pinned ${fixture.versionHash.slice(0, 10)}, BeatSaver now ${live ?? 'unavailable'}` };
  if (downloadStatus !== 200 && downloadStatus !== 206) return { mapId: fixture.mapId, pass: false, line: `FAIL ${head} pinned but not downloadable: ${zip || '?'} answered ${downloadStatus}` };
  const connect = /connect-src ([^;]*)/u.exec(csp)?.[1].split(/\s+/u) ?? [];
  const origin = zip ? new URL(zip).origin : '';
  if (zip && !connect.includes(origin)) return { mapId: fixture.mapId, pass: false, line: `FAIL ${head} archive host ${origin} is not in the page CSP connect-src (the game cannot import it)` };
  return { mapId: fixture.mapId, pass: true, line: `PASS ${head} pinned ${fixture.versionHash.slice(0, 10)}, archive downloadable from ${origin}` };
}

/**
 * Golden results the suites printed ("PASS golden <state> :: 1.23% differ ...", theme review "OK   golden <state>: ...").
 * @param {string} log
 * @returns {{ state: string, pass: boolean, ratio: number | null, status: 'compared' | 'candidate', detail: string }[]}
 */
export function parseGoldens(log) {
  const out = [];
  for (const line of log.split('\n')) {
    const m = /^(PASS|FAIL|OK)\s+golden ([\w.-]+)(?:\s*::\s*|:\s*)?(.*)$/u.exec(line.trim());
    if (!m) continue;
    const ratio = /([\d.]+)% (?:pixels )?differ/u.exec(m[3]);
    out.push({ state: m[2], pass: m[1] !== 'FAIL', ratio: ratio ? +ratio[1] : null, status: /** @type {'compared' | 'candidate'} */ (ratio ? 'compared' : 'candidate'), detail: m[3].slice(0, 200) });
  }
  return out;
}

/**
 * Lines worth putting in the report: oracle/summary lines, failures, INFO notes (capped).
 * @param {string} log
 */
export function keyLines(log) {
  const lines = log.split('\n').map((l) => l.trimEnd()).filter(Boolean);
  const keep = lines.filter((l) => /^(ORACLE|FAIL|PASSED|FAILED|golden diffs:|INFO (load|menu|play|daily))/u.test(l.trim()) || /^PASS perf /u.test(l));
  return (keep.length ? keep : lines.slice(-3)).slice(0, 25).map((l) => l.slice(0, 400));
}

/** @param {string[]} cmd */
const shell = (cmd) => cmd.map((a) => (/^[\w./:=,@+-]+$/u.test(a) ? a : `'${a.replace(/'/gu, `'\\''`)}'`)).join(' ');

/**
 * Every gate in order, for this mode. Pure: commands come from the options, fixtures and context paths.
 * @param {Context} ctx
 * @returns {Gate[]}
 */
export function planGates(ctx) {
  const { opts, fixtures } = ctx, repo = opts.repo, v = opts.version, pub = opts.url;
  /** @type {Gate[]} */
  const gates = [];
  /** @param {Gate} g */
  const add = (g) => gates.push(g);
  const tuple = path.join(tooling, 'releases', v, 'tuple.json');
  const mustBuild = async () => (ctx.buildFailed ? /** @type {Verdict} */ ({ status: 'fail', reason: 'build failed' }) : null);
  // (1) repo checks
  add({ name: 'check', group: 'checks', required: true, cwd: repo, args: ['npm', 'run', 'check'] });
  add({ name: 'test-unit', group: 'checks', required: true, cwd: repo, args: ['npm', 'run', 'test:unit'] });
  add({ name: 'tuple-verify', group: 'checks', required: true, cwd: tooling, script: 'scripts/release/tuple.js', args: ['node', 'scripts/release/tuple.js', 'verify', `--tuple=releases/${v}/tuple.json`, `--repo=${repo}`], applies: async () => (existsSync(tuple) ? null : { status: 'n/a', reason: `no releases/${v}/tuple.json yet` }) });
  // (2) build
  add({ name: 'build', group: 'build', required: true, cwd: repo, args: ['npx', 'vite', 'build', '--config', 'vite.integration.config.js'], dryArgs: `then copy dist-integration -> ${path.relative(tooling, ctx.buildDir)}/ (integration.html -> index.html) + version.json` });
  // (3) E2E
  add({ name: 'fixtures-pinned', group: 'e2e', required: true, cwd: tooling, dryArgs: `fetch https://api.beatsaver.com/maps/id/<mapId> for ${fixtures.maps.map((m) => m.mapId).join(', ')}; versions[0].hash must equal versionHash; its downloadURL must answer a ranged GET and be allowed by the page CSP connect-src`, fn: checkPins });
  const journeys = opts.journeys ? [`--journey=${opts.journeys}`] : [];
  add({ name: 'integration', group: 'e2e', required: true, cwd: repo, script: 'scripts/e2e-integration.mjs', args: ['node', 'scripts/e2e-integration.mjs', ...(pub ? [pub] : ['--local']), ...journeys], port: pub ? undefined : 5173, applies: pub ? undefined : mustBuild });
  // Observed P0: generic integration did not exercise server preparation. These
  // required cases use approved existing identities/fixtures, never choose a new
  // map automatically. Missing live cases fail before any model request/browser.
  const searchBuiltUrl = pub ?? process.env.AEROBEAT_RC_BUILT_URL;
  for (const sample of [
    { name: 'beatsaver-search-pending-play', map: process.env.AEROBEAT_RC_COLD_MAP, query: 'Linkin Park', failed: false },
    { name: 'beatsaver-search-backend-error', map: process.env.AEROBEAT_RC_FAILED_MAP, query: process.env.AEROBEAT_RC_FAILED_QUERY, failed: true },
  ]) {
    add({ name: sample.name, group: 'e2e', required: true, cwd: repo, script: 'scripts/e2e-integration.mjs',
      args: ['node', 'scripts/e2e-integration.mjs', searchBuiltUrl ?? '', '--journey=workout-entitlements',
        '--workout-account=admin-on', '--workout-account-cleared', '--round5-mode=flat',
        `--beatsaver-search=${sample.query ?? ''}`, `--beatsaver-map=${sample.map ?? ''}`, ...(sample.failed ? ['--beatsaver-expect-error'] : [])],
      applies: async () => {
        if (!pub && ctx.buildFailed) return { status: 'fail', reason: 'build failed' };
        if (!sample.map?.trim() || !sample.query?.trim()) return { status: 'fail', reason: `approved ${sample.failed ? 'producer-failed map/query (AEROBEAT_RC_FAILED_MAP/QUERY)' : 'cold Linkin Park map (AEROBEAT_RC_COLD_MAP)'} not supplied; case remains unrun` };
        if (!searchBuiltUrl) return { status: 'fail', reason: 'explicit candidate built URL required via --url or AEROBEAT_RC_BUILT_URL; workout journey has no local-server fallback' };
        if (!process.env.AEROBEAT_WORKOUT_ACCOUNT_TOKEN || !process.env.AEROBEAT_E2E_BROWSER_WS) return { status: 'fail', reason: 'existing cleared workout-account token and owned browser WS required; no automatic account, model fixture or browser setup' };
        return null;
      } });
  }
  const guest = fixtureFor(fixtures, 'integration-api', 'guestSong'), song = fixtureFor(fixtures, 'integration-api', 'song');
  const localOnly = async () => (pub ? /** @type {Verdict} */ ({ status: 'n/a', reason: 'serves the local build on localhost:5173 (API CORS); covered locally' }) : mustBuild());
  add({ name: 'integration-api', group: 'e2e', required: true, cwd: repo, script: 'scripts/e2e-integration-api.mjs', port: 5173, args: ['node', 'scripts/e2e-integration-api.mjs', '--only=fallback,review,guest-403', `--guest-song=${guest?.mapId ?? '5aa2'}`], applies: localOnly });
  add({ name: 'integration-api-song', group: 'e2e', required: true, cwd: repo, script: 'scripts/e2e-integration-api.mjs', port: 5173, args: ['node', 'scripts/e2e-integration-api.mjs', '--only=api-song', `--song=${song?.mapId ?? '2144'}`], applies: async () => (await localOnly()) ?? (ctx.token ? null : { status: 'fail', reason: 'AEROBEAT_API_TOKEN not set (an athlete entitled to the song)' }) });
  // Pages that drive the game's own drawer: the candidate's design/ locally; publicly only if the release carries them.
  const vrPage = pub ? `${pub}vr-visual-test/index.html` : `${ctx.designBase}vr-visual-test/index.html`;
  const carries = async () => (!pub || (await fetch(vrPage, { method: 'HEAD' }).then((r) => r.ok, () => false)) ? null : /** @type {Verdict} */ ({ status: 'n/a', reason: `the release build has no game-drawer page (${vrPage} not found)` }));
  const vr = fixtureFor(fixtures, 'vr-visual-test');
  add({ name: 'vr-visual-test', group: 'e2e', required: true, cwd: repo, script: 'scripts/e2e-vr-visual-test.mjs', args: ['node', 'scripts/e2e-vr-visual-test.mjs', pub ? vrPage : '--local', ...(vr ? [`--map=${vr.mapId}`, `--query=${vr.title}`] : [])], applies: carries });
  // Athlete score (adaptive difficulty): their own journeys on the same VR page, run separately so a failure names them.
  for (const journey of ['adaptive', 'struggle', 'adaptive-webcam'])
    add({ name: `athlete-${journey}`, group: 'e2e', required: true, cwd: repo, script: 'scripts/e2e-vr-visual-test.mjs', args: ['node', 'scripts/e2e-vr-visual-test.mjs', pub ? vrPage : '--local', `--journey=${journey}`], applies: carries });
  for (const g of playlistGroups(fixtures.maps)) {
    add({ name: `playlist-review-${g.name}`, group: 'e2e', required: true, cwd: repo, script: 'scripts/e2e-playlist-review.mjs', args: ['node', 'scripts/e2e-playlist-review.mjs', `--maps=${g.maps.join(',')}`, `--modes=${g.modes.join(',')}`, '--sample-seconds=30', `--url=${vrPage}`, ...(process.env.AEROBEAT_API_RESULTS ? [`--api-results=${process.env.AEROBEAT_API_RESULTS}`] : [])], applies: carries });
  }
  add({ name: 'playlist-review-daily', group: 'e2e', required: true, cwd: repo, script: 'scripts/e2e-playlist-review.mjs', dryArgs: `--maps=<daily from ${fixtures.daily.url}; on 404 the ${fixtures.daily.fallbackFixture} mapIds>`, applies: carries,
    prepare: async (c) => { c.daily = await resolveDaily(c); return ['node', 'scripts/e2e-playlist-review.mjs', `--maps=${c.daily.maps.join(',')}`, '--modes=flow,boxing', '--sample-seconds=30', `--url=${vrPage}`, ...(process.env.AEROBEAT_API_RESULTS ? [`--api-results=${process.env.AEROBEAT_API_RESULTS}`] : [])]; } });
  const themeBase = pub ?? ctx.designBase;
  add({ name: 'theme-review', group: 'e2e', required: true, cwd: repo, script: 'design/theme-demo/review-e2e.mjs',
    // The review pages' MediaPipe runtime + model are git-ignored; put them in place as design/publish-review.sh does.
    prepare: async () => { if (!pub) execFileSync('node', ['design/theme-demo/mediapipe-assets.mjs'], { cwd: repo, stdio: 'ignore' }); return ['node', 'design/theme-demo/review-e2e.mjs', themeBase]; },
    applies: async () => (!pub || (await fetch(`${pub}theme-demo/index.html`, { method: 'HEAD' }).then((r) => r.ok, () => false)) ? null : { status: 'n/a', reason: `the release build has no theme review pages (${pub}theme-demo/ not found)` }) });
  // (5) perf
  const perfTarget = pub ?? (existsSync(ctx.buildDir) || opts.only.includes('build') ? ctx.buildDir : path.join(repo, 'dist-integration'));
  add({ name: 'perf', group: 'perf', required: true, cwd: tooling, port: pub ? undefined : 5173, script: 'scripts/release/perf-release.mjs', args: ['node', 'scripts/release/perf-release.mjs', `--build=${perfTarget}`, `--seconds=${opts.perfSeconds}`, ...(opts.perfMap ? [`--map=${opts.perfMap}`] : []), `--out=${path.join(ctx.reportDir, 'perf.json')}`, ...(process.env.AEROBEAT_PERF_BASELINE ? [`--baseline=${pub ? process.env.AEROBEAT_PERF_BASELINE.replace(/\.json$/u, '-public.json') : process.env.AEROBEAT_PERF_BASELINE}`] : []), ...(opts.writeBaseline ? ['--write-baseline', `--version=${v}`] : [])], applies: pub ? undefined : mustBuild });
  return gates.filter((g) => opts.only.includes(g.group) && (!opts.gates || opts.gates.includes(g.name)));
}

/** @param {Context} ctx @returns {Promise<FnResult>} */
async function checkPins(ctx) {
  const lines = [];
  for (const f of ctx.fixtures.maps) {
    // BeatSaver rate-limits (429): retry with backoff instead of reporting a false drift.
    let api = null;
    for (let attempt = 0; attempt < 5 && !api; attempt++) {
      const r = await fetch(`https://api.beatsaver.com/maps/id/${f.mapId}`).catch(() => null);
      if (r?.ok) api = await r.json(); else await new Promise((res) => setTimeout(res, 2000 * 2 ** attempt));
    }
    const zip = api?.versions?.[0]?.downloadURL;
    const status = zip ? await fetch(zip, { headers: { range: 'bytes=0-0' } }).then(async (r) => { await r.body?.cancel(); return r.status; }, () => 0) : 0;
    lines.push(pinStatus(f, api, status).line);
  }
  return { status: lines.every((l) => l.startsWith('PASS')) ? 'pass' : 'fail', lines };
}

/** The daily playlist's maps from the API, or the recorded fixture when the API has none (404). @param {Context} ctx */
async function resolveDaily(ctx) {
  const { url, fallbackFixture } = ctx.fixtures.daily;
  const res = await fetch(url).catch(() => null);
  /** @param {{ songs: { mapId: string }[] }} p */
  const ids = (p) => p.songs.map((s) => s.mapId);
  if (res?.ok) return { maps: ids(await res.json()), note: `daily: live API (${url})` };
  const file = [path.join(ctx.opts.repo, fallbackFixture), path.join(tooling, fallbackFixture)].find((f) => existsSync(f));
  if (!file) throw new Error(`daily: API answered ${res?.status ?? 'no response'} and ${fallbackFixture} is missing`);
  return { maps: ids(JSON.parse(readFileSync(file, 'utf8'))), note: `daily: recorded fixture (API answered ${res?.status ?? 'no response'}; ${path.relative(tooling, file)})` };
}

/** Copy the candidate build to releases/<v>/build with index.html and version.json. @param {Context} ctx */
async function stageBuild(ctx) {
  const dist = path.join(ctx.opts.repo, 'dist-integration');
  rmSync(ctx.buildDir, { recursive: true, force: true });
  cpSync(dist, ctx.buildDir, { recursive: true });
  renameSync(path.join(ctx.buildDir, 'integration.html'), path.join(ctx.buildDir, 'index.html'));
  const commit = execFileSync('git', ['-C', ctx.opts.repo, 'rev-parse', 'HEAD']).toString().trim();
  const versionJs = path.join(tooling, 'scripts/release/version.js');
  const tuplePath = path.join(tooling, 'releases', ctx.opts.version, 'tuple.json');
  const tuple = existsSync(tuplePath) ? JSON.parse(readFileSync(tuplePath, 'utf8')) : null;
  if (existsSync(versionJs)) (await import(pathToFileURL(versionJs).href)).writeVersionFile(ctx.buildDir, { version: ctx.opts.version, commit, tuple });
  else writeFileSync(path.join(ctx.buildDir, 'version.json'), `${JSON.stringify({ product: ctx.opts.version, commit }, null, 2)}\n`);
  return `staged ${path.relative(tooling, ctx.buildDir)}/ (index.html, version.json) from ${commit.slice(0, 12)}`;
}

/**
 * Wait until localhost:<port> is free (the local suites serve the build there: the API's CORS allows only
 * localhost:5173). Another run may hold it; the gate waits instead of crashing with EADDRINUSE.
 * @param {number} port @param {number} timeoutMs
 */
async function waitPortFree(port, timeoutMs) {
  const free = () => new Promise((resolve) => { const s = net.createServer(); s.once('error', () => resolve(false)); s.listen(port, 'localhost', () => s.close(() => resolve(true))); });
  const t0 = Date.now();
  while (!(await free())) { if (Date.now() - t0 > timeoutMs) return false; await new Promise((r) => setTimeout(r, 5000)); }
  return true;
}

/** Run one command, logging to a file and echoing key lines. @param {string[]} cmd @param {string} cwd @param {string} log */
function run(cmd, cwd, log, timeoutMs = 3 * 3600 * 1000) {
  return new Promise((resolve) => {
    const file = createWriteStream(log);
    // Browser suites take the shared pico browser lock, so they never overlap another Lead's browser run.
    const lock = path.resolve(tooling, '..', '.browser.lock');
    const full = cmd[0] === 'node' && existsSync(lock) ? ['flock', lock, ...cmd] : cmd;
    const child = spawn(full[0], full.slice(1), { cwd, env: process.env });
    let text = '', pending = '';
    /** @param {Buffer} chunk */
    const onData = (chunk) => { file.write(chunk); text += chunk; pending += chunk; const parts = pending.split('\n'); pending = parts.pop() ?? ''; for (const l of parts) if (/^(PASS|FAIL|OK  |ORACLE|INFO)/u.test(l)) console.log(`    ${l.slice(0, 220)}`); };
    child.stdout.on('data', onData); child.stderr.on('data', onData);
    const timer = setTimeout(() => { text += `\nFAIL gate timeout after ${timeoutMs / 60000} min\n`; child.kill('SIGKILL'); }, timeoutMs);
    child.on('close', (code) => { clearTimeout(timer); file.end(); resolve({ code: code ?? 1, text }); });
    child.on('error', (e) => { clearTimeout(timer); text += `\nFAIL spawn ${e.message}\n`; file.end(); resolve({ code: 1, text }); });
  });
}

/**
 * Sign in the dev3 test athlete (Secrets Manager aerobeat-dev-accounts, as aerobeat-vendor-aws/ops/e2e-*.sh do) and put
 * its Cognito id token in AEROBEAT_API_TOKEN for the api-song suite. The token is never printed. No-op when already set.
 * @returns {string} where the token came from
 */
function ensureApiToken() {
  if (process.env.AEROBEAT_API_TOKEN) return 'environment';
  try {
    const aws = (/** @type {string[]} */ ...a) => execFileSync(process.env.AWS ?? `${process.env.HOME}/.local/bin/aws`, [...a, '--profile', 'aerobeat', '--region', 'us-east-1'], { encoding: 'utf8' }).trim();
    const secret = /** @type {{clientId: string, accounts: {email: string, password: string}[]}} */ (JSON.parse(aws('secretsmanager', 'get-secret-value', '--secret-id', 'aerobeat-dev-accounts', '--query', 'SecretString', '--output', 'text')));
    const acc = secret.accounts.find((a) => a.email.includes('+dev3@')) ?? secret.accounts[2];
    process.env.AEROBEAT_API_TOKEN = aws('cognito-idp', 'initiate-auth', '--client-id', secret.clientId, '--auth-flow', 'USER_PASSWORD_AUTH', '--auth-parameters', `USERNAME=${acc.email},PASSWORD=${acc.password}`, '--query', 'AuthenticationResult.IdToken', '--output', 'text');
    return 'dev3 (Secrets Manager aerobeat-dev-accounts)';
  } catch (error) { return `unavailable: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`; }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  // Suites run `npm pack --dry-run`; give npm a writable cache under .tmp (the home cache can be read-only in agent sandboxes).
  process.env.npm_config_cache ??= path.join(tooling, '.tmp', 'npm-cache');
  const tokenSource = opts.dryRun ? 'not fetched (dry run)' : ensureApiToken();
  const mode = opts.url ? 'public' : 'local';
  const stamp = new Date().toISOString().replace(/[-:]/gu, '').replace('T', '-').slice(0, 15);
  const reportDir = path.join(tooling, '.tmp/release-gates', opts.version, `${mode}-${stamp}`);
  const fixtures = /** @type {Fixtures} */ (JSON.parse(readFileSync(path.join(tooling, 'releases/fixtures.json'), 'utf8')));
  /** @type {Context} */
  const ctx = { opts, fixtures, buildDir: path.join(tooling, 'releases', opts.version, 'build'), designBase: 'http://127.0.0.1:<port>/review/', reportDir, token: Boolean(process.env.AEROBEAT_API_TOKEN) };
  const commit = (() => { try { const c = execFileSync('git', ['-C', opts.repo, 'rev-parse', '--short', 'HEAD']).toString().trim(); const dirty = execFileSync('git', ['-C', opts.repo, 'status', '--porcelain']).toString().trim() !== ''; return `${c}${dirty ? '+dirty' : ''}`; } catch { return '?'; } })();
  console.log(`api token: ${tokenSource}`);
  console.log(`release gates ${opts.version} (${mode}); candidate ${opts.repo} @${commit}${opts.url ? `; url ${opts.url}` : ''}; groups ${opts.only.join(',')}`);
  if (opts.dryRun) {
    for (const g of planGates(ctx)) console.log(`  [${g.group}] ${g.name}${g.required ? '' : ' (optional)'}: ${g.args ? `(cd ${path.relative(process.cwd(), g.cwd) || '.'} && ${shell(g.args)})` : ''}${g.dryArgs ? ` ${g.dryArgs}` : ''}${g.applies ? ' [applicability checked at run time]' : ''}`);
    console.log(`  report: ${path.relative(tooling, reportDir)}/report.{md,json}; design pages served from ${path.join(opts.repo, 'design')} under /review/ in local mode`);
    return 0;
  }
  mkdirSync(reportDir, { recursive: true });
  const design = opts.url ? null : await serveDir(path.join(opts.repo, 'design'), { prefix: '/review/', index: 'index.html' });
  if (design) ctx.designBase = design.base;
  const results = [];
  const started = new Date();
  try {
    for (const g of planGates(ctx)) {
      const t0 = Date.now(), log = path.join(reportDir, `${g.name}.log`);
      /** @type {{ name: string, group: string, required: boolean, status: string, durationSec: number, command: string, log: string | null, keyLines: string[], reason: string, goldens: ReturnType<typeof parseGoldens> }} */
      const r = { name: g.name, group: g.group, required: g.required, status: 'pass', durationSec: 0, command: g.args ? shell(g.args) : g.dryArgs ?? '', log: null, keyLines: [], reason: '', goldens: [] };
      console.log(`--- [${g.group}] ${g.name}`);
      const verdict = g.applies ? await g.applies(ctx) : null;
      if (verdict) { r.status = verdict.status; r.reason = verdict.reason; }
      else if (g.script && !existsSync(path.join(g.cwd, g.script))) { r.status = 'fail'; r.reason = `suite missing in the candidate: ${g.script}`; }
      else if (g.port && !(await waitPortFree(g.port, 15 * 60000))) { r.status = 'fail'; r.reason = `localhost:${g.port} stayed in use by another process for 15 min`; }
      else if (g.fn) { const out = await g.fn(ctx); r.status = out.status; r.keyLines = out.lines.filter((l) => !l.startsWith('PASS')).concat(out.status === 'pass' ? [`${out.lines.length} pinned`] : []); writeFileSync(log, `${out.lines.join('\n')}\n`); r.log = log; }
      else {
        let cmd = g.args ?? [];
        try { if (g.prepare) { cmd = await g.prepare(ctx); r.command = shell(cmd); } } catch (e) { r.status = 'fail'; r.reason = e instanceof Error ? e.message : String(e); }
        if (r.status === 'pass') {
          const { code, text } = /** @type {{ code: number, text: string }} */ (await run(cmd, g.cwd, log));
          r.log = log; r.keyLines = keyLines(text); r.goldens = parseGoldens(text); r.status = code === 0 ? 'pass' : 'fail';
          if (g.name === 'playlist-review-daily' && ctx.daily) r.keyLines.unshift(`INFO ${ctx.daily.note}`);
          if (g.name === 'build' && code === 0) { try { r.keyLines.push(await stageBuild(ctx)); } catch (e) { r.status = 'fail'; r.reason = `staging failed: ${e instanceof Error ? e.message : String(e)}`; } }
        }
      }
      if (g.name === 'build' && r.status !== 'pass') ctx.buildFailed = true;
      r.durationSec = Math.round((Date.now() - t0) / 1000);
      console.log(`=== ${r.status.toUpperCase()} ${g.name} (${r.durationSec} s)${r.reason ? ` :: ${r.reason}` : ''}`);
      results.push(r);
    }
  } finally { design?.server.close(); }
  const pass = results.every((r) => !r.required || r.status !== 'fail');
  const perf = existsSync(path.join(reportDir, 'perf.json')) ? JSON.parse(readFileSync(path.join(reportDir, 'perf.json'), 'utf8')) : null;
  const report = { schema: 'aerobeat/release_gates_report', version: opts.version, mode, repo: opts.repo, commit, url: opts.url, groups: opts.only, started: started.toISOString(), finished: new Date().toISOString(), pass, gates: results, perf: perf && { metrics: perf.metrics, verdict: perf.verdict, environment: perf.environment, baselineNote: perf.baselineNote } };
  writeFileSync(path.join(reportDir, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(path.join(reportDir, 'report.md'), renderReport(report));
  console.log(`ORACLE release-gates ${pass ? 'PASS' : 'FAIL'} (${results.filter((r) => r.status === 'pass').length} pass, ${results.filter((r) => r.status === 'fail').length} fail, ${results.filter((r) => r.status === 'n/a').length} n/a; report ${path.relative(tooling, reportDir)}/report.md)`);
  return pass ? 0 : 1;
}

/**
 * @param {{ version: string, mode: string, repo: string, commit: string, url: string | null, groups: string[], started: string, finished: string, pass: boolean,
 *   gates: { name: string, group: string, required: boolean, status: string, durationSec: number, command: string, log: string | null, keyLines: string[], reason: string, goldens: ReturnType<typeof parseGoldens> }[],
 *   perf: { metrics: Record<string, number | null>, environment: { note: string, renderer: string, device: string }, baselineNote: string } | null }} r
 */
export function renderReport(r) {
  const cell = (/** @type {string} */ s) => s.replace(/\|/gu, '\\|').replace(/\n/gu, ' ');
  const lines = [`# Release gates ${r.version} (${r.mode}): ${r.pass ? 'PASS' : 'FAIL'}`, '', `Candidate \`${r.repo}\` @${r.commit}${r.url ? `; URL ${r.url}` : ''}. Groups: ${r.groups.join(', ')}. ${r.started} -> ${r.finished}.`, '',
    '| Gate | Group | Required | Result | Seconds | Notes |', '|---|---|---|---|---|---|'];
  for (const g of r.gates) lines.push(`| ${g.name} | ${g.group} | ${g.required ? 'yes' : 'no'} | ${g.status.toUpperCase()} | ${g.durationSec} | ${cell(g.reason || g.keyLines.find((l) => l.startsWith('ORACLE')) || g.keyLines.at(-1) || '')} |`);
  const goldens = r.gates.filter((g) => g.goldens.length);
  if (goldens.length) {
    lines.push('', '## Goldens (5% of compared pixels may differ; diffed by each suite)', '', '| Suite | State | Status | Differ % | Pass |', '|---|---|---|---|---|');
    for (const g of goldens) for (const s of g.goldens) lines.push(`| ${g.name} | ${s.state} | ${s.status} | ${s.ratio ?? '-'} | ${s.pass ? 'yes' : 'NO'} |`);
  }
  if (r.perf) {
    lines.push('', `## Performance (${r.perf.environment.device}, ${r.perf.environment.renderer})`, '', r.perf.environment.note, '', '| Metric | Value |', '|---|---|');
    for (const [k, v] of Object.entries(r.perf.metrics)) lines.push(`| ${k} | ${v ?? '-'} |`);
    lines.push('', r.perf.baselineNote);
  }
  lines.push('', '## Details', '');
  for (const g of r.gates) lines.push(`### ${g.name}: ${g.status.toUpperCase()}`, '', `- command: \`${g.command}\``, `- log: ${g.log ? `\`${g.log}\`` : '-'}`, ...(g.reason ? [`- reason: ${g.reason}`] : []), ...(g.keyLines.length ? ['', '```', ...g.keyLines, '```'] : []), '');
  return `${lines.join('\n')}\n`;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  try { process.exit(await main()); } catch (e) { console.log(`FAIL setup :: ${e instanceof Error ? e.message : String(e)}`); process.exit(1); }
}
