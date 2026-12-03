// Thin owner for the EXISTING hosted runner. Launch on Spark with nohup + setsid + taskset.
// No test logic, fixture changes, package installs, tunnels or off-Spark controller.
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const usage = 'node scripts/run-hosted-on-spark.cjs [--check-setup] START_ISO STOP_ISO -- <existing e2e-hosted-scene arguments>';
if (process.argv.includes('--help')) { console.log(usage); process.exit(0); }
const args = process.argv.slice(2), check = args[0] === '--check-setup';
if (check) args.shift();
const [startISO, stopISO, separator, ...runnerArgs] = args;
const start = Date.parse(startISO), stop = Date.parse(stopISO);
if (separator !== '--' || !/[Zz]|[+-]\d\d:\d\d$/u.test(startISO ?? '') || !/[Zz]|[+-]\d\d:\d\d$/u.test(stopISO ?? '') || !Number.isFinite(start) || !Number.isFinite(stop) || stop <= start) {
  console.error(usage); process.exit(2);
}
const root = path.resolve(__dirname, '..'), runtime = '/home/derrick/aerobeat-menu-int';
const playwright = process.env.AEROBEAT_PLAYWRIGHT ?? pathToFileURL(path.join(runtime, 'aerobeat-web-assembly-release-candidate/node_modules/playwright/index.mjs')).href;
const executable = process.env.AEROBEAT_CHROMIUM ?? path.join(runtime, '.cache/ms-playwright/chromium-1234/chrome-linux/chrome');
const iwer = process.env.AEROBEAT_IWER ?? path.join(root, 'qa-deps/iwer.min.js');
const runner = path.join(root, 'scripts/e2e-hosted-scene.mjs');
const flag = name => runnerArgs.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const build = path.resolve(root, flag('integration-build') ?? 'design');
const out = path.resolve(root, flag('out-dir') ?? '.tmp/hosted-e2e');
let browser, launching, driver, deadline, closing = false, driverDone = Promise.resolve();
const handles = () => ({ ownerPID: process.pid, browserPID: browser?.process()?.pid, driverPID: driver?.pid,
  origin: `http://localhost:${flag('local-port') ?? 5173}`, ws: browser?.wsEndpoint(), startISO, stopISO, root, out, runnerArgs });
const record = event => { const row = { event, at: new Date().toISOString(), ...handles() }; fs.writeFileSync(path.join(out, 'spark-owner.json'), JSON.stringify(row, null, 2)); console.log(JSON.stringify(row)); };
// Chromium can own a separate group even during launch. Kill only this still-live owner's descendants.
function forceOwnedTree(code) {
  try {
    const rows = execFileSync('ps', ['-eo', 'pid=,ppid='], { encoding: 'utf8', timeout: 1000 }).trim().split('\n').map(line => line.trim().split(/\s+/u).map(Number));
    const owned = new Set([process.pid]);
    let changed = true;
    while (changed) { changed = false; for (const [pid, parent] of rows) if (owned.has(parent) && !owned.has(pid)) { owned.add(pid); changed = true; } }
    for (const pid of [...owned].reverse()) if (pid !== process.pid) { try { process.kill(pid, 'SIGKILL'); } catch {} }
  } catch (error) { console.error(error); driver?.kill('SIGKILL'); browser?.process()?.kill('SIGKILL'); }
  process.exit(code);
}
async function close(code, reason) {
  if (closing) return;
  closing = true; clearTimeout(deadline);
  // This stays referenced until launch AND driver/browser cleanup settle, including startup signals.
  const force = setTimeout(() => forceOwnedTree(code), 5000);
  try { record(reason); } catch (error) { console.error(error); }
  if (driver && driver.exitCode === null && driver.signalCode === null) driver.kill('SIGTERM');
  await launching?.catch(() => undefined);
  await Promise.all([driverDone, browser?.close().catch(error => console.error(error))]);
  clearTimeout(force);
  process.exit(code);
}
(async () => {
  for (const file of [runner, executable, iwer, path.join(build, 'integration.html')]) if (!fs.existsSync(file)) throw new Error(`Missing existing input: ${file}`);
  const { chromium } = await import(playwright);
  if (check) { console.log(JSON.stringify({ setup: 'ready; NO browser launched', root, build, out, playwright, executable, iwer, startISO, stopISO })); return; }
  if (Date.now() < start || Date.now() >= stop) throw new Error('Outside explicit Center window; NO browser launched');
  fs.mkdirSync(out, { recursive: true }); record('owner started; browser launch pending');
  process.on('SIGTERM', () => void close(143, 'owner SIGTERM'));
  process.on('SIGINT', () => void close(130, 'owner SIGINT'));
  deadline = setTimeout(() => void close(124, 'absolute auto-stop'), Math.max(0, stop - Date.now()));
  launching = chromium.launchServer({ host: '127.0.0.1', port: 0, headless: true, executablePath: executable,
    timeout: Math.min(30000, Math.max(1, stop - Date.now())),
    args: ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--js-flags=--max-old-space-size=1024'] })
    .then(server => { browser = server; return server; });
  await launching;
  if (closing) return;
  const log = fs.openSync(path.join(out, 'runner.log'), 'a');
  driver = spawn(process.execPath, ['--max-old-space-size=2048', runner,
    `--browser-ws=${browser.wsEndpoint()}`,
    ...(!flag('local-port') ? ['--local-port=5173'] : []),
    ...(!flag('url') ? [`--url=http://localhost:${flag('local-port') ?? 5173}/review/integration.html`] : []), ...runnerArgs],
    { cwd: root, env: { ...process.env, AEROBEAT_PLAYWRIGHT: playwright, AEROBEAT_IWER: iwer }, stdio: ['ignore', log, log] });
  fs.closeSync(log);
  driverDone = new Promise(resolve => {
    driver.once('error', error => console.error(error));
    driver.once('close', (code, signal) => { console.log(JSON.stringify({ driverActualExit: code, driverSignal: signal })); resolve(); if (!closing) void close(code === null || code < 0 ? 1 : code, 'driver settled; artifacts retained'); });
  });
  record('browser + Spark-local controller/static server started');
})().catch(error => { console.error(error); if (fs.existsSync(out)) void close(1, 'bootstrap failed'); else process.exitCode = 1; });
