// Real Search -> Download journey for 4687d. No mocked network or community bytes committed.
// Run ONLY under flock <project>/.browser.lock. --url=<public review entry> tests deployed bytes.
// --baseline records the old misleading Queued state instead of expecting the fix.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer as createHttpServer } from 'node:http';
import { resolve, extname } from 'node:path';
import { chromium } from 'playwright';
const arg = (name) => process.argv.find((s) => s.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const baseline = process.argv.includes('--baseline');
const out = arg('out') ?? '.tmp/4687d-e2e';
await mkdir(out, { recursive: true });
let staticServer;
let url = arg('url');
if (arg('build')) {
  const root = resolve(arg('build'));
  staticServer = createHttpServer(async (req, res) => {
    const path = resolve(root, '.' + new URL(req.url, 'http://local').pathname.replace(/\/$/, '/index.html'));
    if (!path.startsWith(root + '/')) { res.writeHead(404); res.end(); return; }
    try {
      const bytes = await readFile(path);
      res.writeHead(200, { 'content-type': ({ '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm' })[extname(path)] ?? 'application/octet-stream' }); res.end(bytes);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((resolve) => staticServer.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${staticServer.address().port}/`;
}
if (!url) throw new Error('Supply --url=<published game entry> or --build=<actual Vite output directory>');
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const results = [];
try {
  for (const mode of ['flow_colliders_v1', 'boxing_collider_v1']) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
    const page = await context.newPage();
    const responses = []; const errors = [];
    page.on('response', (r) => { if (/beatsaver\.com/.test(r.url())) responses.push({ status: r.status(), url: r.url() }); });
    page.on('pageerror', (e) => errors.push(e.message));
    const response = await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    assert.equal(response.status(), 200);
    await page.waitForFunction(() => Boolean(document.querySelector('aero-game')?.graph), null, { timeout: 15000 }).catch(async (cause) => {
      const diagnostic = await page.locator('aero-game').evaluate((g) => ({ lifecycle: g.lifecycle, error: g.lastError }));
      throw new Error(`Game did not connect: ${JSON.stringify({ diagnostic, errors })}`, { cause });
    });
    const game = page.locator('aero-game');
    const menu = game.locator('[data-role="menu-button"]');
    if (await menu.getAttribute('data-menu-state') !== 'open') await menu.click();
    const radio = game.locator(`aero-prototype-selector input[data-intent='gameplay-mode-select'][value='${mode}']`);
    await radio.check();
    const beatsaver = game.locator('aero-beatsaver-browser');
    await beatsaver.locator("input[data-field='query']").fill('Ash Again');
    await beatsaver.getByRole('button', { name: 'Search', exact: true }).click();
    const card = beatsaver.locator('label[part="result"]').filter({ hasText: /\b4687d\b/i });
    await card.locator("input[data-intent='beatsaver-select-map']").check({ timeout: 30000 });
    await beatsaver.locator("button[data-intent='beatsaver-import']").click();
    await page.waitForFunction(() => document.querySelector('aero-game')?.lastError?.code === 'relative_njs_events_unsupported', null, { timeout: 60000 });
    const state = await game.evaluate(async (g) => ({
      error: g.lastError, authoring: g.graph.authoring.getSnapshot(),
      progress: g.shadowRoot.querySelector('aero-content-import-progress').presenterSnapshot,
      visibleProgress: g.shadowRoot.querySelector('aero-content-import-progress').shadowRoot.querySelector('section').textContent.replace(/\s+/g, ' ').trim(),
      packageCount: (await g.graph.authoring.listPackages()).length,
      vendor: g.graph.vendor.snapshot(), bundle: document.querySelector('script[type="module"][src]')?.getAttribute('src')
    }));
    await game.locator('aero-content-import-progress').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${out}/${mode}.png`, fullPage: true });
    assert.equal(state.error.code, 'relative_njs_events_unsupported');
    assert.equal(state.packageCount, 0);
    assert.equal(state.authoring.state, 'queued', 'unsupported source must not reach authoring');
    assert.equal(state.vendor.transport.downloadedBytes, 7445472);
    assert.ok(responses.some((r) => r.status === 200 && /ff922a14fbed1c32f02512d8518e0ebf9798a444\.zip/.test(r.url)));
    if (baseline) {
      assert.match(state.visibleProgress, /Queued.*0%/);
    } else {
      assert.equal(state.progress.state, 'failed');
      assert.equal(state.progress.errorCode, 'relative_njs_events_unsupported');
      assert.match(state.visibleProgress, /Beat Saber v4\.1 relative NJS events are unsupported/);
      assert.doesNotMatch(state.visibleProgress, /Queued/);
    }
    assert.deepEqual(errors, []);
    results.push({ mode, url, baseline, state, responses, errors });
    console.log(`PASS ${mode}: ${state.visibleProgress}`);
    await context.close();
  }
  await writeFile(`${out}/result.json`, JSON.stringify(results, null, 2));
} finally { await browser.close(); staticServer?.close(); }
