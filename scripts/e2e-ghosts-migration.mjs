// Private browser IndexedDB regression only. Parent owns WS/hardware/serving.
// Fresh test-only contexts; no Play, capture edits, invented score, guard writes,
// database clear, public publish, or new product API. Never run on a user profile.
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { parseXrCapture } from '../src/xr-capture-replay.js';
import { reviewCandidate, reviewCameraCandidate } from '../src/review/ghosts-ingame.js';
import { parsePlayMovementFile } from '../src/play-movement-replay.js';
const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
if (process.argv.includes('--help')) {
  console.log('AEROBEAT_E2E_BROWSER_WS=<existing-WS> node scripts/e2e-ghosts-migration.mjs --old-url=http://HOST:PORT/ --url=http://HOST:PORT/candidate-r2/ --out=<evidence-dir> [--player-xr=<genuine-original.abxc.gz>] [--camera-flow-capture=<original.jsonl.gz> --camera-flow-report=<actual-native-result.json>] [--camera-boxing-capture=<original.jsonl.gz> --camera-boxing-report=<actual-native-result.json>]');
  console.log('Root must be the preserved two-XR recording build; candidate must be the actual four-seed build. Same origin required. Default player fixture is the genuine141400-point Boxing lifecycle recheck, not edited media or score. Parent runs under its existing browser/hardware containment.');
  process.exit(0);
}
const oldUrl = new URL(arg('old-url')), url = new URL(arg('url'));
assert.equal(oldUrl.origin, url.origin, 'Migration requires the same actual IndexedDB origin');
assert.notEqual(oldUrl.pathname, url.pathname);
assert.ok(['http:', 'https:'].includes(url.protocol));
const ws = process.env.AEROBEAT_E2E_BROWSER_WS;
assert.ok(ws, 'Supply parent-owned Playwright WS; this script never launches a browser');
const out = path.resolve(arg('out') ?? 'design/ghosts/evidence/migration-private');
const playerPath = path.resolve(arg('player-xr') ?? 'design/ghosts/evidence/ingame-boxing-xr-recording/lifecycle-recheck/xr-completed-numeric.abxc.gz');
const playerBytes = readFileSync(playerPath), playerCapture = await parseXrCapture(playerBytes);
const player = reviewCandidate(playerCapture, new Blob([playerBytes]), playerCapture.header.map.mode);
const playerIdentity = { key: player.key, score: player.score, metadata: player.metadata };
const cameraFixtures = [];
for (const mode of ['flow', 'boxing']) {
  const dir = `design/ghosts/evidence/round2-genuine-recordings-r1/camera-${mode}`;
  const file = path.resolve(arg(`camera-${mode}-capture`) ?? `${dir}/camera-completed-numeric.jsonl.gz`);
  const nativePath = path.resolve(arg(`camera-${mode}-report`) ?? `${dir}/camera-result.json`);
  const native = JSON.parse(readFileSync(nativePath, 'utf8')), score = native.exportedCapture?.score;
  assert.ok(native.pass && native.exportedCapture?.inputKind === 'camera' && Number.isFinite(score) && native.snapshots.some(s => s.state === 'completed' && s.score === score), `Read actual completed Results/export score: ${nativePath}`);
  const bytes = readFileSync(file);
  // Node storage adapter only: production parser validates every original row.
  // Retain just configurations and equipment headers, which that reader accesses.
  const parsed = await parsePlayMovementFile(new Blob([bytes]), { createStore: () => {
    const counts = {}, rows = { configurations: [], equipmentHeaders: [] };
    return { ready: Promise.resolve(), append(table, row) { rows[table]?.push(row); const index = counts[table] ?? 0; counts[table] = index + 1; return index; }, async flush() {}, async readRows(table, start, count) { return rows[table].slice(start, start + count); }, async dispose() { for (const table of Object.values(rows)) table.length = 0; } };
  } });
  try {
    const candidate = await reviewCameraCandidate(parsed, new Blob([bytes]), mode, score);
    cameraFixtures.push({ file, nativePath, bytes, key: candidate.key, score, metadata: candidate.metadata, url: `/__ghost-migration-camera-${mode}.jsonl.gz` });
  } finally { await parsed.dispose(); }
}
const storeSource = readFileSync(new URL('../src/ghost-best-store.js', import.meta.url), 'utf8');
const modulePath = '/__ghost-migration-store.js', playerAsset = '/__ghost-migration-player.abxc.gz';
const qa = process.env.AEROBEAT_QA_REPO ?? '/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly';
const { chromium } = createRequire(path.join(qa, 'package.json'))('playwright');
const report = { pass: false, testOnly: true, oldUrl: oldUrl.href, url: url.href, playerFixture: { path: playerPath, ...playerIdentity }, checks: [], limitation: 'Normal built bootstrap migration/preservation plus real IndexedDB API transactions. Race is an ordered stale-revision test through the existing source-module test entry, not an interposed race inside the bundled bootstrap; no new UI/global/product API. No Play or installed/public acceptance.' };
const check = (name, condition, detail) => { report.checks.push({ name, pass: Boolean(condition), detail }); assert.ok(condition, name); console.log(`PASS ${name}`); };
const assetUrl = (base, row) => new URL(`ghost-review/${row.metadata.inputKind === 'xr' ? row.metadata.mode + '.abxc.gz' : 'camera-' + row.metadata.mode + '.jsonl.gz'}`, base).href;
const browser = await chromium.connect(ws);
async function context() {
  const c = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  // Test-only module entry exposes exactly the existing actual store module, not
  // an alternative store or product global. Normal host bundles are untouched.
  await c.route(`**${modulePath}`, r => r.fulfill({ contentType: 'text/javascript', body: storeSource }));
  await c.route(`**${playerAsset}`, r => r.fulfill({ contentType: 'application/gzip', body: playerBytes }));
  for (const camera of cameraFixtures) await c.route(`**${camera.url}`, r => r.fulfill({ contentType: 'application/gzip', body: camera.bytes }));
  return c;
}
async function ready(page, target) {
  const response = await page.goto(target, { waitUntil: 'load', timeout: 90000 });
  assert.ok(response?.ok(), 'Actual private host returns HTTP success');
  await page.waitForFunction(() => {
    const g = document.querySelector('aero-game');
    return window.__integration && g?.graph && g.ghost?.mode === 'personal_best' && g.graph.content.getSnapshot().packageId === 'ab-songpkg-bad-hatter-ebcf0c878055-easy' && !g.pendingLibrarySelection;
  }, null, { timeout: 180000 });
  const state = await page.locator('aero-game').evaluate(g => ({ state: g.graph.gameplay.getSnapshot().session.state, error: g.lastError?.message ?? null }));
  // Initial calibration is normal host initialization, not a harness Start action.
  assert.ok(!['playing', 'countdown'].includes(state.state) && !state.error, JSON.stringify(state));
}
async function rows(page, base) {
  return page.evaluate(async base => {
    const db = await new Promise((resolve, reject) => { const r = indexedDB.open('aerobeat-ghost-best-v1', 1); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
    try {
      const records = await new Promise((resolve, reject) => { const tx = db.transaction('bests', 'readonly'), r = tx.objectStore('bests').getAll(); let result; r.onsuccess = () => { result = r.result; }; tx.oncomplete = () => resolve(result); tx.onabort = () => reject(tx.error); });
      const result = [];
      for (const r of records) {
        const name = r.metadata.inputKind === 'xr' ? `${r.metadata.mode}.abxc.gz` : `camera-${r.metadata.mode}.jsonl.gz`;
        const response = await fetch(new URL(`ghost-review/${name}`, base));
        if (!response.ok) throw Error(`Missing genuine asset: ${response.status}`);
        const actual = new Uint8Array(await r.blob.arrayBuffer()), original = new Uint8Array(await response.arrayBuffer());
        result.push({ key: r.key, score: r.score, metadata: r.metadata, savedAt: r.savedAt, bytes: r.bytes, assetMatches: actual.length === original.length && actual.every((b, i) => b === original[i]) });
      }
      return result;
    } finally { db.close(); }
  }, base);
}
let c;
try {
  c = await context();
  let page = await c.newPage();
  await ready(page, oldUrl.href);
  const old = await rows(page, oldUrl.href);
  check('fresh old host stores exactly two genuine original XR clips', old.length === 2 && old.every(r => r.metadata.inputKind === 'xr' && r.assetMatches), old);
  await ready(page, url.href);
  const migrated = await rows(page, url.href);
  check('normal candidate bootstrap stores four genuine matching original assets', migrated.length === 4 && migrated.every(r => r.assetMatches), migrated);
  for (const before of old) {
    const after = migrated.find(r => r.key === before.key);
    check(`exact old ${before.metadata.mode} XR row replaced on its original strict key`, after && after.savedAt !== before.savedAt, { before, after });
  }
  // Original bytes must differ, not merely the stored revision/score.
  const changed = await page.evaluate(async ([oldBase, newBase]) => {
    const result = [];
    for (const mode of ['flow', 'boxing']) {
      const read = async base => { const r = await fetch(new URL(`ghost-review/${mode}.abxc.gz`, base)); if (!r.ok) throw Error('XR download failed'); return new Uint8Array(await r.arrayBuffer()); };
      const a = await read(oldBase), b = await read(newBase);
      result.push(a.length !== b.length || !a.every((v, i) => v === b[i]));
    }
    return result;
  }, [oldUrl.href, url.href]);
  check('both new XR recordings are nonidentical to the old bundled bytes', changed.every(Boolean), changed);
  const newXr = migrated.find(r => r.key === player.key);
  check('genuine alternate XR has the same original strict key and a lower actual score', newXr && player.score < newXr.score, { player: playerIdentity, seed: newXr });
  await c.close(); c = await context(); page = await c.newPage();
  await ready(page, oldUrl.href);
  report.cameraFixtures = [];
  const cameras = migrated.filter(r => r.metadata.inputKind === 'camera').map(seed => {
    const original = cameraFixtures.find(r => r.metadata.mode === seed.metadata.mode), compatible = original.key === seed.key;
    report.cameraFixtures.push({ mode: seed.metadata.mode, file: original.file, report: original.nativePath, originalKey: original.key, candidateKey: seed.key, compatible, originalScore: original.score, candidateScore: seed.score, lowerScoreCoverage: compatible && original.score < seed.score, limitation: !compatible ? 'Exact original key mismatch; using genuine candidate camera fixture without relabelling. Does not cover old lower-score camera PB.' : original.score >= seed.score ? 'Original camera score is not lower than candidate; covers nonidentical original PB preservation only.' : null });
    return compatible ? { key: original.key, score: original.score, metadata: original.metadata, url: original.url, originalR1: true } : { ...seed, url: assetUrl(url, seed), originalR1: false };
  });
  const fixture = await page.evaluate(async ({ modulePath, playerAsset, player, cameras }) => {
    const { createGhostBestStore } = await import(modulePath), store = createGhostBestStore();
    try {
      const previous = await store.get(player.key);
      if (!previous || !await store.removeIfSavedAt(player.key, previous.savedAt)) throw Error('Could not replace owned test fixture revision');
      const response = await fetch(playerAsset); if (!response.ok) throw Error('Player fixture fetch failed');
      const blob = await response.blob(), oldResponse = await fetch(`ghost-review/${player.metadata.mode}.abxc.gz`);
      const old = new Uint8Array(await oldResponse.arrayBuffer()), bytes = new Uint8Array(await blob.arrayBuffer());
      if (old.length === bytes.length && old.every((v, i) => v === bytes[i])) throw Error('Player fixture must not be an old bundled fixture');
      const seeded = await store.consider({ ...player, blob }); if (!seeded.stored) throw Error(`Player fixture: ${seeded.reason}`);
      for (const camera of cameras) {
        const r = await fetch(camera.url); if (!r.ok) throw Error('Camera original fetch failed');
        const result = await store.consider({ key: camera.key, score: camera.score, metadata: camera.metadata, blob: await r.blob() });
        if (!result.stored) throw Error(`Camera fixture: ${result.reason}`);
      }
      const describe = r => ({ key: r.key, score: r.score, savedAt: r.savedAt });
      return { player: describe(await store.get(player.key)), cameras: await Promise.all(cameras.map(async r => describe(await store.get(r.key)))) };
    } finally { store.close(); }
  }, { modulePath, playerAsset, player: playerIdentity, cameras });
  await ready(page, url.href);
  const preserved = await rows(page, url.href), retained = preserved.find(r => r.key === player.key);
  const playerBytesPreserved = await page.evaluate(async ({ modulePath, playerAsset, key }) => {
    const { createGhostBestStore } = await import(modulePath), store = createGhostBestStore();
    try {
      const row = await store.get(key), response = await fetch(playerAsset);
      if (!response.ok || !row) return false;
      const a = new Uint8Array(await row.blob.arrayBuffer()), b = new Uint8Array(await response.arrayBuffer());
      return a.length === b.length && a.every((v, i) => v === b[i]);
    } finally { store.close(); }
  }, { modulePath, playerAsset, key: player.key });
  check('normal candidate preserves genuine lower-scoring nonidentical XR PB', retained?.score === fixture.player.score && retained?.savedAt === fixture.player.savedAt && !retained.assetMatches && playerBytesPreserved, { before: fixture.player, after: retained, exactOriginalPlayerBytes: playerBytesPreserved });
  for (const camera of fixture.cameras) {
    const after = preserved.find(r => r.key === camera.key);
    const source = cameras.find(r => r.key === camera.key);
    const exactOriginalBytes = await page.evaluate(async ({ modulePath, key, url }) => {
      const { createGhostBestStore } = await import(modulePath), store = createGhostBestStore();
      try {
        const row = await store.get(key), response = await fetch(url);
        if (!row || !response.ok) return false;
        const a = new Uint8Array(await row.blob.arrayBuffer()), b = new Uint8Array(await response.arrayBuffer());
        return a.length === b.length && a.every((v, i) => v === b[i]);
      } finally { store.close(); }
    }, { modulePath, key: camera.key, url: source.url });
    check(`existing genuine camera ${after?.metadata.mode} PB preserved`, after?.savedAt === camera.savedAt && after?.score === camera.score && exactOriginalBytes && (source.originalR1 ? !after.assetMatches : after.assetMatches), { before: camera, after, originalR1: source.originalR1, exactOriginalBytes });
  }
  const race = await page.evaluate(async ({ modulePath, original, url }) => {
    const { createGhostBestStore } = await import(modulePath), reader = createGhostBestStore(), writer = createGhostBestStore();
    try {
      const stale = await reader.get(original.key), response = await fetch(url);
      if (!response.ok) throw Error('New genuine XR fetch failed');
      const result = await writer.consider({ key: original.key, score: original.score, metadata: original.metadata, blob: await response.blob() });
      if (!result.stored) throw Error(`Real higher-score writer failed: ${result.reason}`);
      const newer = await writer.get(original.key), removed = await reader.removeIfSavedAt(original.key, stale.savedAt), after = await reader.get(original.key);
      const expected = new Uint8Array(await newer.blob.arrayBuffer()), actual = new Uint8Array(await after.blob.arrayBuffer());
      return { stale: { savedAt: stale.savedAt, score: stale.score }, newer: { savedAt: newer.savedAt, score: newer.score }, removed, retained: after.savedAt === newer.savedAt && after.score === newer.score && expected.length === actual.length && expected.every((v, i) => v === actual[i]) };
    } finally { reader.close(); writer.close(); }
  }, { modulePath, original: newXr, url: assetUrl(url, newXr) });
  check('real IndexedDB stale savedAt removal preserves the newer genuine PB revision', !race.removed && race.retained && race.stale.savedAt !== race.newer.savedAt, race);
  report.pass = true;
} catch (error) {
  report.failure = { message: error.message, stack: error.stack }; process.exitCode = 1;
} finally {
  await c?.close(); await browser.close();
  mkdirSync(out, { recursive: true }); writeFileSync(path.join(out, 'migration-result.json'), JSON.stringify(report, null, 2) + '\n');
}
