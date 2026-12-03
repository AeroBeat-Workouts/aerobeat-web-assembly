// Static design-review journey only; not ghost gameplay or shader acceptance.
// Run under the project's shared browser lock. AEROBEAT_QA_REPO can reuse an installed assembly's dependencies.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.resolve(process.env.AEROBEAT_QA_REPO ?? repo, 'package.json'));
const { chromium } = require('playwright');
const url = process.env.AEROBEAT_GHOST_REVIEW_URL ?? 'https://www.aerobeat-workouts.com/review/ghosts/';
const out = path.resolve(process.env.AEROBEAT_GHOST_REVIEW_OUT ?? path.join(repo, '.tmp/ghost-design-review'));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
const errors = [], checks = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1200 } });
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  assert.equal((await page.goto(url, { waitUntil: 'networkidle' })).status(), 200);
  await page.locator('img').evaluate(img => img.decode());
  assert.equal(await page.locator('img').evaluate(img => img.naturalWidth), 1440);
  assert.equal(await page.locator('img').evaluate(img => img.naturalHeight), 1200);
  for (const text of ['Candidate design', 'A / Recommended', 'B / Frosted', 'C / Sparse', 'XR head pose is tracked', 'Webcam head pose is estimated']) {
    assert.ok((await page.locator('body').innerText()).includes(text), text);
  }
  checks.push('Published page loads real SVG and all three material captions');
  await page.screenshot({ path: path.join(out, 'desktop-candidate.png'), fullPage: true });
  await page.getByRole('link', { name: 'Open the full-size vector board' }).click();
  await page.waitForURL('**/ghost-board.svg');
  assert.equal(await page.locator('svg').count(), 1);
  // Chromium does not render the bands when clipping references a group through use.
  assert.equal(await page.locator('#bodyClip > path').count(), 1, 'Band clip uses direct silhouette geometry');
  const svgText = await page.locator('svg').textContent();
  for (const text of ['FLOW', 'BOXING', 'FROSTED GLASS', 'DOTTED OUTLINE']) assert.ok(svgText.includes(text), text);
  checks.push('Full-size board link opens actual SVG with mode equipment and alternatives');
  await page.goBack({ waitUntil: 'networkidle' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('img').evaluate(img => img.decode());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No mobile horizontal overflow');
  assert.ok(await page.getByRole('heading', { name: 'C / Sparse dotted outline' }).isVisible());
  await page.screenshot({ path: path.join(out, 'mobile-candidate.png'), fullPage: true });
  checks.push('Mobile page fits viewport and retains readable HTML comparison captions');
  assert.deepEqual(errors, []);
  checks.push('No page errors or failed HTTP resources');
  await writeFile(path.join(out, 'result.json'), JSON.stringify({ url, status: 'pass', checks, errors, evidence: 'static candidate browser journey; no approved golden, shader, gameplay or performance proof' }, null, 2));
  console.log(JSON.stringify({ status: 'pass', checks, out }, null, 2));
} finally { await browser.close(); }
