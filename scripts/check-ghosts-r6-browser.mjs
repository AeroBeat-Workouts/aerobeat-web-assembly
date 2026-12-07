#!/usr/bin/env node
// Existing exclusively lent browser only. No launch, scoring, retargeting or asset edits.
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';

const out = resolve(process.env.AEROBEAT_R6_QA_OUT ?? 'design/ghosts/evidence/round6-engine001-001');
const url = process.env.AEROBEAT_R6_QA_URL ?? 'http://127.0.0.1:37242/review/ghosts-r5.html';
const ws = (await readFile(resolve(process.env.AEROBEAT_R6_ENDPOINT_FILE ?? '.tmp/round5-browser-endpoint.txt'), 'utf8')).trim();
const require = createRequire('/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/package.json');
const {chromium} = require('playwright');
const result = {
  pass: false, captureComplete: false,
  evidenceLevel: 'local-built actual WebGL; not hardware GPU, Quest, IoU or recorded-motion retargeting',
  standardDiagnosticsContract: 'standard-v1; supplied boneCount<=32; palette32-capacity; active rest identity; entity placement outside palette',
  acceptanceScope: 'Functional checks only; green numeric checks do not establish body soundness',
  visualInspection: 'PENDING inspection of ALL24 actual Mesh PNGs before scoring',
  scoringPerformed: false,
  url, errors: [], meshViews: [], styles: [], contextsClosed: false,
};
let browser, context = null;
const clean = e => String(e?.message ?? e).replaceAll(ws, '[assigned endpoint]');
await mkdir(out, {recursive: true});
function listen(page) {
  page.on('pageerror', e => result.errors.push({type: 'pageerror', message: clean(e)}));
  page.on('console', m => {if (m.type() === 'error') result.errors.push({type: 'console', message: clean(m.text())});});
  page.on('response', r => {if (r.status() >= 400) result.errors.push({type: 'response', status: r.status(), url: r.url()});});
  page.on('requestfailed', r => result.errors.push({type: 'requestfailed', url: r.url(), message: r.failure()?.errorText}));
}
async function settle(page) {
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}
async function ready(page) {
  assert.equal((await page.goto(url, {waitUntil: 'load', timeout: 60000})).status(), 200);
  await page.waitForFunction(() => window.__ghostR5 && (window.__ghostR5.ready || window.__ghostR5.error), undefined, {timeout: 60000});
  await page.evaluate(() => window.__ghostR5.whenReady);
  const d = await page.evaluate(() => window.__ghostR5.describe());
  assert.equal(d.ready, true); assert.equal(d.error, null);
  return d;
}
async function screenshot(page, name, fullPage = false) {
  const path = resolve(out, `${name}.png`);
  if (fullPage) await page.screenshot({path, fullPage: true});
  else await page.locator('#model').screenshot({path});
  return path;
}
async function pixels(page) {
  await settle(page);
  return page.evaluate(async () => {
    const c = document.querySelector('#model'), gl = c.getContext('webgl2');
    const p = new Uint8Array(c.width * c.height * 4);
    gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, p);
    let nonBlackPixels = 0, bottom8NonBlackPixels = 0;
    for (let i = 0; i < p.length; i += 4) if (p[i] || p[i + 1] || p[i + 2]) {
      nonBlackPixels++; if (i < c.width * 8 * 4) bottom8NonBlackPixels++;
    }
    const digest = await crypto.subtle.digest('SHA-256', p);
    return {sha256: Array.from(new Uint8Array(digest), v => v.toString(16).padStart(2, '0')).join(''),
      nonBlackPixels, bottom8NonBlackPixels, state: window.__ghostR5.describe()};
  });
}
function front(d) {
  assert.deepEqual(d.camera.position, [0, Math.fround(1.65), -7]);
  assert.deepEqual(d.camera.target, [0, 1.65, 0]); assert.equal(d.camera.fov, 30);
  assert.equal(d.orbiting, false);
}
async function diagnostics(page) {
  // Reduce actual uploads IN the browser. No reference pose solver or raw stream transfer.
  return page.evaluate(async () => {
    const d = window.__ghostR5.describe(), s = window.__ghostR5.getUploadedStreams(), n = s.boneCount;
    const finite = a => a.every(Number.isFinite);
    async function hash(values) {
      const digest = await crypto.subtle.digest('SHA-256', new Float32Array(values).buffer);
      return Array.from(new Uint8Array(digest), v => v.toString(16).padStart(2, '0')).join('');
    }
    function stream(a) {
      let maxJoint = -1, maxIndex = -1, maxWeightSumError = 0, weightsInRange = true, jointsValid = true, indicesValid = true;
      for (const j of a.joints) {maxJoint = Math.max(maxJoint, j); if (!Number.isInteger(j) || j < 0 || j >= n) jointsValid = false;}
      for (let i = 0; i < a.weights.length; i += 4) {
        let sum = 0; for (let k = 0; k < 4; k++) {const w = a.weights[i + k]; sum += w; if (!(w >= 0 && w <= 1)) weightsInRange = false;}
        maxWeightSumError = Math.max(maxWeightSumError, Math.abs(sum - 1));
      }
      for (const i of a.indices) {maxIndex = Math.max(maxIndex, i); if (!Number.isInteger(i) || i < 0 || i >= a.positions.length / 3) indicesValid = false;}
      return {positions: a.positions.length, normals: a.normals.length, joints: a.joints.length, weights: a.weights.length,
        indices: a.indices.length, finite: [a.positions, a.normals, a.joints, a.weights, a.indices].every(finite),
        maxJoint, jointsValid, weightsInRange, maxWeightSumError, maxIndex, indicesValid};
    }
    let activeIdentityError = 0;
    for (let i = 0; i < n * 16; i++) activeIdentityError = Math.max(activeIdentityError, Math.abs(s.palette[i] - (i % 16 % 5 === 0 ? 1 : 0)));
    return {describe: d, baseStreamParity:s.baseStreamParity, ...(s.handMorph?{handMorph:s.handMorph}:{}), boneCount: n, jointNames: s.jointNames, streamParity: s.streamParity, indexParity: s.indexParity,
      triangleIndexFormat: s.triangleIndexFormat, vertexCount: s.vertexCount, pointCount: s.pointCount, indexCount: s.indexCount,
      triangles: stream(s.triangles), points: stream(s.points),
      palette: {length: s.palette.length, finite: finite(s.palette), float32: s.palette.every(v => v === Math.fround(v)),
        activeIdentityError, activeSha256: await hash(s.palette.slice(0, n * 16))},
      binds: {length: s.bindMatrices.length, finite: finite(s.bindMatrices), sha256: await hash(s.bindMatrices)},
      inverseBinds: {length: s.inverseBindMatrices.length, finite: finite(s.inverseBindMatrices), sha256: await hash(s.inverseBindMatrices)},
      modelMatrix: s.modelMatrix};
  });
}
const restDiagnostics = new Map(), flowPalettes = new Map();
function assertStandardRig(q, mode, lod) {
  const d = q.describe, n = d.uploadedStreamInfo.boneCount;
  assert.equal(d.rig, 'standard-v1'); assert.equal(d.solidMask, false);
  assert.equal(d.bodyPoseSource, mode === 'rest' ? 'gltf-rest' : 'authored-rotation-clip');
  assert.equal(d.mode, mode); assert.equal(d.lod, lod); assert.equal(d.style, 'mesh');
  assert.ok(Number.isInteger(n) && n > 0 && n <= 32); assert.equal(q.boneCount, n);
  for (const asset of ['high', 'low']) {assert.equal(d.assets[asset].rig, 'standard-v1'); assert.equal(d.assets[asset].boneCount, n);}
  assert.equal(q.jointNames.length, n); assert.equal(new Set(q.jointNames).size, n);
  assert.ok(q.jointNames.every(name => typeof name === 'string' && name.length > 0));
  assert.equal(q.palette.length, 512); assert.equal(q.palette.finite, true); assert.equal(q.palette.float32, true);
  for (const m of [q.binds, q.inverseBinds]) {assert.equal(m.length, n * 16); assert.equal(m.finite, true);}
  assert.equal(d.bodyPlacement.length, 3); assert.ok(d.bodyPlacement.every(Number.isFinite));
  assert.ok(Math.abs(d.bodyPlacement[0]) < 1e-6 && Math.abs(d.bodyPlacement[2]) < 1e-6);
  assert.equal(q.modelMatrix.length, 16); assert.ok(q.modelMatrix.every(Number.isFinite));
  for (let i = 0; i < 16; i++) {
    const expected = i >= 12 && i <= 14 ? d.bodyPlacement[i - 12] : i % 5 === 0 ? 1 : 0;
    assert.ok(Math.abs(q.modelMatrix[i] - expected) < 1e-5, 'World model matrix must contain entity rigid placement once, outside skin palette');
  }
  for (const key of ['positions', 'normals', 'joints', 'weights']) assert.equal(q.streamParity[key], true);
  for(const key of ['positions','normals','indices','joints','weights'])assert.equal(q.baseStreamParity[key],true);
  if(q.handMorph){
    assert.deepEqual(q.handMorph.targetNames.slice().sort(),['fist','grip']);
    assert.equal(q.handMorph.weightsMatchMode,true);
    assert.deepEqual(q.handMorph.weights,q.handMorph.targetNames.map(name=>name===(mode==='flow'?'grip':mode==='boxing'?'fist':null)?1:0));
  }
  assert.equal(q.indexParity, true);
  assert.equal(q.vertexCount, d.metrics.vertices); assert.equal(q.indexCount, d.metrics.triangleCount * 3);
  assert.equal(q.triangleIndexFormat, d.uploadedStreamInfo.triangleIndexFormat);
  assert.ok([1, 2].includes(q.triangleIndexFormat));
  if (q.triangles.maxIndex > 65535) assert.equal(q.triangleIndexFormat, 2);
  assert.equal(q.triangles.indices, q.indexCount); assert.equal(q.pointCount, q.vertexCount);
  for (const a of [q.triangles, q.points]) {
    assert.equal(a.positions, q.vertexCount * 3); assert.equal(a.normals, a.positions);
    assert.equal(a.joints, q.vertexCount * 4); assert.equal(a.weights, a.joints);
    assert.equal(a.finite, true); assert.equal(a.jointsValid, true); assert.ok(a.maxJoint < n);
    assert.equal(a.weightsInRange, true); assert.ok(a.maxWeightSumError < 1e-5, 'Actual per-vertex weights must sum to one');
    assert.equal(a.indicesValid, true);
  }
  if (mode === 'rest') {
    assert.ok(d.bodyPlacement.every(v => Math.abs(v) < 1e-6));
    assert.ok(q.palette.activeIdentityError < 1e-4, 'Active rest palette must approximate identity');
    const other = restDiagnostics.values().next().value;
    if (other) {assert.deepEqual(q.jointNames, other.jointNames); assert.equal(q.binds.sha256, other.binds.sha256); assert.equal(q.inverseBinds.sha256, other.inverseBinds.sha256);}
    restDiagnostics.set(lod, q);
  } else {
    const rest = restDiagnostics.get(lod); assert.ok(rest);
    assert.deepEqual(q.jointNames, rest.jointNames); assert.equal(q.binds.sha256, rest.binds.sha256); assert.equal(q.inverseBinds.sha256, rest.inverseBinds.sha256);
    assert.notEqual(q.palette.activeSha256, rest.palette.activeSha256, 'Actual authored pose palette must differ from rest');
    if (mode === 'flow') flowPalettes.set(lod, q.palette.activeSha256);
    else assert.notEqual(q.palette.activeSha256, flowPalettes.get(lod), 'Flow and Boxing actual palettes must differ');
  }
}
async function drawCheck(page, lod, style) {
  const row = await page.evaluate(() => ({state: window.__ghostR5.describe(), calls: window.__r6LastFrame}));
  const m = row.state.metrics;
  assert.equal(row.state.rig, 'standard-v1'); assert.equal(row.state.solidMask, false);
  assert.equal(row.state.lod, lod); assert.equal(row.state.style, style);
  assert.ok(Number.isInteger(m.triangleCount) && m.triangleCount > 0);
  if (lod === 'low') assert.ok(m.triangleCount < 6000);
  assert.ok(Number.isInteger(m.vertices) && m.vertices > 0);
  assert.equal(m.maps, 0); assert.equal(m.bodyDraws, 1); assert.equal(m.equipmentDraws, 0);
  assert.equal(row.calls.length, 1, 'R6 body-only inspection must have exactly one native GL submission');
  assert.equal(row.calls[0].count, style === 'particles' ? m.vertices : m.triangleCount * 3);
  return row;
}
try {
  browser = await chromium.connect(ws);
  context = await browser.newContext({viewport: {width: 1440, height: 1100}, deviceScaleFactor: 1});
  let page = await context.newPage(); listen(page); result.initial = await ready(page);
  await page.evaluate(() => {
    const gl = document.querySelector('#model').getContext('webgl2'), e = gl.getExtension('WEBGL_debug_renderer_info');
    window.__r6Renderer = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    window.__r6Calls = []; window.__r6LastFrame = [];
    for (const method of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const original = gl[method]; gl[method] = function (...args) {
        const value = Reflect.apply(original, this, args);
        window.__r6Calls.push({method, mode: args[0], count: method.startsWith('drawElements') ? args[1] : args[2]});
        return value;
      };
    }
    function sample() {window.__r6LastFrame = window.__r6Calls; window.__r6Calls = []; requestAnimationFrame(sample);}
    requestAnimationFrame(sample);
  });
  result.renderer = await page.evaluate(() => window.__r6Renderer);
  for (const mode of ['rest', 'flow', 'boxing']) for (const lod of ['high', 'low']) {
    await page.evaluate(async ({mode, lod}) => {
      const a = window.__ghostR5; await a.setComparison(false); await a.setMode(mode); await a.setLod(lod); await a.setStyle('mesh');
    }, {mode, lod});
    for (const view of ['front', 'side', 'back', 'threeQuarter']) {
      await page.evaluate(view => window.__ghostR5.setView(view), view);
      const p = await pixels(page); assert.ok(p.nonBlackPixels > 100); assert.equal(p.state.orbiting, false);
      const angle = {front: 0, side: Math.PI / 2, back: Math.PI, threeQuarter: Math.PI / 4}[view];
      const radius = 7 + Math.sin(angle) ** 2;
      assert.equal(p.state.orbitRadians, angle);
      assert.deepEqual(p.state.camera.target, [0, 1.65, 0]); assert.equal(p.state.camera.fov, 30);
      const cameraPosition = [radius * Math.sin(angle), 1.65, -radius * Math.cos(angle)];
      assert.ok(p.state.camera.position.every((v, i) => Math.abs(v - cameraPosition[i]) < 1e-5));
      if (view === 'front') front(p.state);
      if (view === 'side') assert.equal(p.bottom8NonBlackPixels, 0, 'Real side requires eight native black bottom rows');
      const draw = await drawCheck(page, lod, 'mesh');
      assert.equal(p.state.mode, mode);
      const rig = view === 'front' ? await diagnostics(page) : undefined;
      if (rig) assertStandardRig(rig, mode, lod);
      result.meshViews.push({mode, lod, view, ...p, draw,
        diagnostics: rig,
        screenshot: await screenshot(page, `mesh-${mode}-${lod}-${view}`)});
      console.log(`CAPTURE Mesh ${mode}/${lod}/${view}`);
    }
    for (const style of ['particles', 'shader']) {
      await page.evaluate(async style => {await window.__ghostR5.setView('front'); await window.__ghostR5.setStyle(style);}, style);
      const p = await pixels(page); front(p.state); assert.ok(p.nonBlackPixels > 100);
      result.styles.push({mode, lod, style, ...p, draw: await drawCheck(page, lod, style),
        screenshot: await screenshot(page, `${style}-${mode}-${lod}-front`)});
    }
  }
  assert.equal(result.meshViews.length, 24);
  await page.evaluate(async () => {const a = window.__ghostR5; await a.setMode('flow'); await a.setLod('low'); await a.setStyle('mesh'); await a.front();});
  const a = await pixels(page); front(a.state);
  await page.evaluate(() => window.__ghostR5.pause(false)); await page.waitForTimeout(1000); const b = await pixels(page);
  assert.notEqual(a.sha256, b.sha256); assert.notDeepEqual(a.state.camera.position, b.state.camera.position);
  await page.evaluate(() => window.__ghostR5.pause(true)); const c = await pixels(page);
  await page.waitForTimeout(500); const d = await pixels(page); assert.equal(c.sha256, d.sha256); assert.deepEqual(c.state.camera, d.state.camera);
  await page.evaluate(() => window.__ghostR5.front()); const f = await pixels(page); front(f.state); assert.equal(a.sha256, f.sha256);
  await page.evaluate(() => window.__ghostR5.setComparison(true)); await page.locator('#concept').evaluate(e => e.decode());
  const comparison = await pixels(page); front(comparison.state); assert.equal(f.sha256, comparison.sha256);
  result.camera = {front: f, comparison, screenshot: await screenshot(page, 'desktop-comparison', true)};
  result.references = [];
  for (const mode of ['flow', 'boxing']) {
    await page.evaluate(mode => window.__ghostR5.setMode(mode), mode);
    const image = page.locator('#concept'); await image.evaluate(e => e.decode());
    const ref = await context.request.get(await image.evaluate(e => e.currentSrc));
    assert.equal(ref.status(), 200);
    assert.deepEqual(await ref.body(), await readFile(resolve(`design/ghosts/concepts/round3/b-contour-${mode}.png`)));
    const bodyBox = await page.locator('#model').boundingBox(), refBox = await image.boundingBox();
    assert.ok(bodyBox && refBox && (bodyBox.x + bodyBox.width <= refBox.x || refBox.x + refBox.width <= bodyBox.x || bodyBox.y + bodyBox.height <= refBox.y || refBox.y + refBox.height <= bodyBox.y));
    result.references.push({mode, originalBytesIdentical: true, panelsSeparate: true});
  }
  await context.close(); context = null;

  context = await browser.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 1, isMobile: true, hasTouch: true});
  page = await context.newPage(); listen(page); await ready(page);
  await page.locator('#front').click();
  for (const [key, values] of [['style', ['particles', 'shader', 'mesh']], ['lod', ['high', 'low']], ['mode', ['boxing', 'flow']]]) {
    for (const value of values) {await page.locator(`[data-${key}="${value}"]`).click(); await settle(page);
      assert.equal(await page.locator(`[data-${key}="${value}"]`).getAttribute('aria-pressed'), 'true');}
  }
  await page.locator('#reference').click(); await page.locator('#concept').evaluate(e => e.decode());
  result.mobile = await page.evaluate(() => ({state: window.__ghostR5.describe(), width: innerWidth,
    scrollWidth: document.documentElement.scrollWidth, buttons: [...document.querySelectorAll('button')].map(e => {
      const r = e.getBoundingClientRect(); return {text: e.textContent, width: r.width, height: r.height, disabled: e.disabled};
    })}));
  front(result.mobile.state); assert.ok(result.mobile.scrollWidth <= 390);
  assert.ok(result.mobile.buttons.every(b => b.width >= 44 && b.height >= 44 && !b.disabled));
  result.mobile.screenshot = await screenshot(page, 'mobile-comparison', true);
  await context.close(); context = null;
  assert.deepEqual(result.errors, []); result.captureComplete = true; result.pass = true;
  // This is functional evidence only. ALL24 images still require actual inspection before any scoring.
} catch (error) {result.failure = clean(error); process.exitCode = 1;}
finally {
  if (context) try {await context.close(); context = null;} catch (error) {result.errors.push({type: 'context-close', message: clean(error)}); process.exitCode = 1;}
  if (browser) try {await browser.close();} catch (error) {result.errors.push({type: 'disconnect', message: clean(error)}); process.exitCode = 1;}
  result.contextsClosed = context === null;
  if (!result.contextsClosed || result.errors.length) {result.pass = false; process.exitCode = 1;}
  await writeFile(resolve(out, 'result.json'), JSON.stringify(result, null, 2) + '\n');
}
console.log(JSON.stringify({pass: result.pass, captureComplete: result.captureComplete, meshViews: result.meshViews.length,
  styles: result.styles.length, errors: result.errors, failure: result.failure ?? null, contextsClosed: result.contextsClosed, out}));
