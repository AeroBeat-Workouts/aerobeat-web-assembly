// @ts-check
// Execute the actual checker profile/provenance boundary. No Vite import, archive
// staging, browser, build, supplier writes or runtime calls occur in these tests.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { releaseDependencyPins, validateReleaseDependencyStatus } from '../scripts/release-fingerprint.js';

const root = process.cwd();
const environment = readFileSync(new URL('../scripts/validate-environment-assembly.js', import.meta.url), 'utf8');
const consoleSource = readFileSync(new URL('../scripts/validate-playwright-console-noise.js', import.meta.url), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const rendererPin = releaseDependencyPins.find(pin => pin.name === '@aerobeat/web-renderer');
const rendererRepository = resolve(root, '../aerobeat-web-renderer');
const gitRaw = (repository, args) => execFileSync('git', ['-C', repository, ...args], { encoding: 'utf8' });

function provenance({ profile = 'integration', pins = releaseDependencyPins, packageJson = pkg, read = readFileSync, raw = gitRaw } = {}) {
  const inventory = environment.slice(environment.indexOf('const expectedGameplayPaths ='), environment.indexOf('const ids ='));
  const boundary = environment.slice(environment.indexOf('const integrationProfile ='), environment.indexOf('const rendererGameplaySource ='));
  return vm.runInNewContext(`${inventory}\n${boundary}\n({configFile,rendererRoot,rendererRef});`, {
    assert, root, resolve, process: { env: { AEROBEAT_TEST_PROFILE: profile } }, packageJson,
    readFileSync: read, releaseDependencyPins: pins, validateReleaseDependencyStatus, execFileSync,
    git: (repository, args) => raw(repository, args).trim(), gitRaw: raw,
  });
}

test('private environment checker validates the existing exact approved snapshot, not live HEAD', () => {
  const result = provenance();
  assert.equal(result.configFile, 'vite.integration.config.js');
  assert.equal(result.rendererRef, rendererPin.commit);
  assert.equal(result.rendererRoot, resolve(root, '.tmp/theme-snapshots', rendererPin.directory));
  assert.match(environment, /await build\(\{ configFile,/u, 'actual validator build uses the selected profile too');
});

test('private checker rejects wrong pinned tree and live-sibling source selection', () => {
  assert.throws(() => provenance({ pins: releaseDependencyPins.map(pin => pin === rendererPin ? { ...pin, tree: '0'.repeat(40) } : pin) }), /linked renderer tree drifted/);
  const changed = structuredClone(pkg);
  changed.dependencies[rendererPin.name] = 'file:../aerobeat-web-renderer';
  assert.throws(() => provenance({ packageJson: changed }), /integration renderer source drifted/);
});

test('private checker rejects changed snapshot source despite matching asset inventory', () => {
  const target = resolve(root, '.tmp/theme-snapshots', rendererPin.directory, 'src/gameplay-assets.js');
  assert.throws(() => provenance({ read: (path, ...options) => String(path) === target ? Buffer.from('changed source') : readFileSync(path, ...options) }), /integration renderer snapshot drifted: src\/gameplay-assets.js/);
});

test('default release checker still requires live HEAD and clean release worktree', () => {
  assert.throws(() => provenance({ profile: 'release', raw(repository, args) {
    if (args[0] === 'rev-parse' && args[1] === 'HEAD') return '0'.repeat(40);
    return gitRaw(repository, args);
  } }), /linked renderer commit drifted/);
  assert.throws(() => provenance({ profile: '', raw(repository, args) {
    assert.equal(repository, rendererRepository);
    if (args[0] === 'rev-parse' && args[1] === 'HEAD') return rendererPin.commit;
    if (args[0] === 'rev-parse' && args[1] === 'HEAD^{tree}') return rendererPin.tree;
    if (args[0] === 'status') return ' M src/gameplay-assets.js\0';
    return gitRaw(repository, args);
  } }), /Release dependency worktree is dirty/);
});

// Execute the actual CLI entry through its first server boundary with mocks only.
// Never mutate the real environment or import/run the browser validator here.
function consoleEntry(env) {
  const calls = [], messages = [], skipped = new Error('mock process exit');
  const start = consoleSource.indexOf('validateReadPixelsConsolePolicy();');
  const end = consoleSource.indexOf('await vite.listen();');
  assert.ok(start >= 0 && end > start);
  const run = new Function('process', 'console', 'validateReadPixelsConsolePolicy', 'validateAssemblyConsoleCollectorSources', 'createViteServer', `return (async()=>{${consoleSource.slice(start, end)} return vite;})()`);
  const execution = run({ env, exit(code) { calls.push(['exit', code]); throw skipped; } },
    { log(message) { messages.push(message); } },
    () => { calls.push(['readpixels']); },
    async () => { calls.push(['collector-sources']); },
    async options => { calls.push(['vite', options]); return options; });
  return { execution, calls, messages, skipped };
}

for (const [label, env] of [
  ['default/unset', {}],
  ['undefined', { AEROBEAT_BROWSER_CHECKS: undefined }],
  ['empty', { AEROBEAT_BROWSER_CHECKS: '' }],
  ['zero', { AEROBEAT_BROWSER_CHECKS: '0' }],
  ['true is not explicit one', { AEROBEAT_BROWSER_CHECKS: 'true' }],
]) test(`console browser validator skips ${label} before server/browser creation`, async () => {
  const run = consoleEntry(env);
  await assert.rejects(run.execution, error => error === run.skipped);
  assert.deepEqual(run.calls, [['readpixels'], ['collector-sources'], ['exit', 0]], 'retain source policy checks but never create a server');
  assert.equal(run.messages.length, 1);
  assert.match(run.messages[0], /^SKIP browser console validation:/u);
  assert.match(run.messages[0], /no browser validation ran/u);
  assert.doesNotMatch(run.messages[0], /Chromium .*validation passed/u);
  assert.ok(consoleSource.indexOf('process.env.AEROBEAT_BROWSER_CHECKS') < consoleSource.indexOf('await createViteServer('));
  assert.ok(consoleSource.indexOf('await createViteServer(') < consoleSource.indexOf('await chromium.launch('));
});

test('mock explicit one permits browser-check continuation without any real server or browser', async () => {
  const run = consoleEntry({ AEROBEAT_BROWSER_CHECKS: '1', AEROBEAT_TEST_PROFILE: 'integration' });
  const options = await run.execution;
  assert.deepEqual(run.calls.map(call => call[0]), ['readpixels', 'collector-sources', 'vite']);
  assert.equal(options.configFile, 'vite.integration.config.js');
  assert.equal(run.messages.length, 0, 'enabled checks must not print SKIP');
});

test('console checker keeps standalone root while selecting integration config explicitly', async () => {
  const start = consoleSource.indexOf('const configFile =');
  const end = consoleSource.indexOf('await vite.listen();');
  const run = new Function('process', 'createViteServer', `return (async()=>{${consoleSource.slice(start, end)} return vite;})()`);
  for (const [profile, expected] of [['integration', 'vite.integration.config.js'], [undefined, 'vite.config.js'], ['release', 'vite.config.js']]) {
    const options = await run({ env: { AEROBEAT_TEST_PROFILE: profile } }, async options => options);
    assert.equal(options.configFile, expected);
    assert.equal(options.appType, 'spa');
    assert.equal(options.server.port, 0);
  }
  assert.match(consoleSource, /const childUrl = vite\.resolvedUrls\?\.local\?\.\[0\]/u);
  assert.match(consoleSource, /page\.goto\(childUrl,/u);
  assert.doesNotMatch(consoleSource, /childUrl\s*\+\s*["']integration/u);
  assert.match(pkg.scripts['check:console'], /^AEROBEAT_TEST_PROFILE=integration node scripts\/validate-playwright-console-noise\.js$/u);
  assert.match(pkg.scripts['test:unit'], /AEROBEAT_TEST_PROFILE=integration node scripts\/validate-environment-assembly\.js/u);
});

test('actual npm dry-run excludes local DB and QA runner without relaxing exact runtime roots', () => {
  // Names only: never open the unrelated local session database or emit its metadata.
  const packed = JSON.parse(execFileSync('npm', ['--cache', resolve(root, '.tmp/014-profile-pack-cache'), 'pack', '--dry-run', '--json', '--ignore-scripts'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }));
  const packedPaths = packed[0].files.map(file => file.path);
  assert.ok(packedPaths.includes('THIRD_PARTY_LICENSES.txt'), 'codec notices must ship');
  for (const name of [':memory:.ses', 'tools/menu-kit-e2e.mjs', 'integration.html', 'vite.integration.config.js']) assert.equal(packedPaths.includes(name), false, `${name} must remain repository-only`);
  const start = environment.indexOf('assert.equal(packedPaths.every(');
  assert.notEqual(start, -1, 'actual environment pack policy is present');
  const policy = environment.slice(start, environment.indexOf('\n', start));
  vm.runInNewContext(policy, { assert, packedPaths });
  for (const name of [':memory:.ses', 'tools/menu-kit-e2e.mjs', 'integration.html', 'vite.integration.config.js', 'unexpected-root.txt']) {
    assert.throws(() => vm.runInNewContext(policy, { assert, packedPaths: [...packedPaths, name] }), /npm package escaped exact runtime\/tooling roots/);
  }
});
