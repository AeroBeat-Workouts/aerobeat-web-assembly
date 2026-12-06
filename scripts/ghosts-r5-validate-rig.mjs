#!/usr/bin/env node
// Offline numeric checks only: no engine, GPU, solver, or installed acceptance.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve, dirname } from 'node:path';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const renderer = resolve(repo, '../.ghosts-renderer');
const names = ['head', 'neck', 'torso', 'hips', 'left-thigh', 'left-shin', 'left-foot',
  'right-thigh', 'right-shin', 'right-foot', 'left-upper-arm', 'left-forearm',
  'left-hand', 'right-upper-arm', 'right-forearm', 'right-hand'];
const epsilon = 2e-6;
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const arms = [10, 11, 12, 13, 14, 15];
// Fingers can descend below 1.25 at |x| ~ .8; keep them outside leg selection.
const lowerRegion = (x, y) => (y < 1.25 && Math.abs(x) < .55) || (y < 1.8 && Math.abs(x) < .30);
const finite = a => a.every(Number.isFinite);
const maxDifference = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);
function multiply(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let value = 0;
    for (let k = 0; k < 4; k++) value += a[k * 4 + r] * b[c * 4 + k];
    out[c * 4 + r] = value;
  }
  return out;
}
function paletteFor(surface, changed = [], kind = 'translate') {
  const out = new Float32Array(256);
  for (let b = 0; b < 16; b++) {
    let posed = surface.bindMatrices.slice(b * 16, b * 16 + 16);
    if (changed.includes(b)) {
      if (kind === 'translate') { posed[12] += .7; posed[13] += .2; posed[14] -= .4; }
      else {
        // Rotate each part's linear frame 90 degrees around Z, retaining its center.
        for (let c = 0; c < 3; c++) {
          const x = posed[c * 4], y = posed[c * 4 + 1];
          posed[c * 4] = -y; posed[c * 4 + 1] = x;
        }
      }
    }
    out.set(multiply(posed, surface.inverseBindMatrices.subarray(b * 16, b * 16 + 16)), b * 16);
  }
  return out;
}
function skin(surface, vertex, palette) {
  const p = surface.positions.subarray(vertex * 3, vertex * 3 + 3);
  const n = surface.normals.subarray(vertex * 3, vertex * 3 + 3);
  const m = new Float64Array(16);
  for (let k = 0; k < 4; k++) {
    const at = vertex * 4 + k, offset = surface.joints[at] * 16, w = surface.weights[at];
    for (let j = 0; j < 16; j++) m[j] += w * palette[offset + j];
  }
  const position = [0, 1, 2].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const c0 = cross([m[4], m[5], m[6]], [m[8], m[9], m[10]]);
  const c1 = cross([m[8], m[9], m[10]], [m[0], m[1], m[2]]);
  const c2 = cross([m[0], m[1], m[2]], [m[4], m[5], m[6]]);
  const normal = [0, 1, 2].map(r => c0[r] * n[0] + c1[r] * n[1] + c2[r] * n[2]);
  const length = Math.hypot(...normal);
  return { position, normal: normal.map(v => v / length) };
}
function checkSurface(s, canonical, label) {
  const checks = [];
  const check = (name, pass, detail) => checks.push({ name, pass: Boolean(pass), ...(detail === undefined ? {} : { detail }) });
  const vertices = s.positions.length / 3, triangles = s.indices.length / 3;
  check('triangle budget', label === 'high' ? triangles >= 140000 && triangles <= 155000 : triangles < 6000 && triangles > 0);
  check('four weight and normal streams', s.normals.length === vertices * 3 && s.joints.length === vertices * 4 && s.weights.length === vertices * 4);
  for (const key of ['positions', 'normals', 'joints', 'weights']) {
    check(`finite ${key}`, finite(s[key]));
    check(`exact point copy ${key}`, s.points[key].byteLength === s[key].byteLength &&
      Buffer.from(s[key].buffer, s[key].byteOffset, s[key].byteLength).equals(Buffer.from(s.points[key].buffer, s.points[key].byteOffset, s.points[key].byteLength)));
  }
  check('indices in range', s.indices.length % 3 === 0 && s.indices.every(i => i < vertices));
  const bindDifference = maxDifference(s.bindMatrices, canonical.bindMatrices);
  const inverseDifference = maxDifference(s.inverseBindMatrices, canonical.inverseBindMatrices);
  check('default binds', bindDifference <= epsilon && inverseDifference <= epsilon, { bindDifference, inverseDifference });
  const baseline = paletteFor(s);
  let maxBindError = 0;
  for (let b = 0; b < 16; b++) maxBindError = Math.max(maxBindError, maxDifference(baseline.subarray(b * 16, b * 16 + 16), identity));
  check('bind inverse identity', maxBindError <= epsilon, maxBindError);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const lower = [], baselineLower = new Map();
  let maxRestError = 0, maxWeightSumError = 0, maxNormalLengthError = 0, lowerArmInfluences = 0;
  const hands = [12, 15].map(joint => ({ joint, name: names[joint], center: Array.from(canonical.bindMatrices.subarray(joint * 16 + 12, joint * 16 + 15)), radius: .09, vertices: 0, rigidOwnVertices: 0 }));
  for (let i = 0; i < vertices; i++) {
    const p = s.positions.subarray(i * 3, i * 3 + 3);
    for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]); }
    let sum = 0;
    for (let k = 0; k < 4; k++) sum += s.weights[i * 4 + k];
    maxWeightSumError = Math.max(maxWeightSumError, Math.abs(sum - 1));
    maxNormalLengthError = Math.max(maxNormalLengthError, Math.abs(Math.hypot(...s.normals.subarray(i * 3, i * 3 + 3)) - 1));
    const rest = skin(s, i, baseline).position;
    maxRestError = Math.max(maxRestError, maxDifference(rest, p));
    if (lowerRegion(p[0], p[1])) {
      lower.push(i); baselineLower.set(i, rest);
      for (let k = 0; k < 4; k++) if (arms.includes(s.joints[i * 4 + k]) && s.weights[i * 4 + k] !== 0) lowerArmInfluences++;
    }
    for (const hand of hands) if (Math.hypot(...p.map((v, k) => v - hand.center[k])) < hand.radius) {
      hand.vertices++;
      let own = 0, foreign = 0;
      for (let k = 0; k < 4; k++) {
        const at = i * 4 + k;
        if (s.joints[at] === hand.joint) own += s.weights[at]; else foreign += s.weights[at];
      }
      if (foreign === 0 && Math.abs(own - 1) <= 1e-5) hand.rigidOwnVertices++;
    }
  }
  check('normalized nonnegative weights and joint range', maxWeightSumError <= 1e-5 && s.weights.every(w => w >= 0) && s.joints.every(j => j < 16), maxWeightSumError);
  check('unit normals', maxNormalLengthError <= 1e-4, maxNormalLengthError);
  check('rest position error', maxRestError <= epsilon, maxRestError);
  const dimensions = max.map((v, k) => v - min[k]);
  // Broad root-local canonical-WU sanity bounds, not silhouette acceptance.
  check('canonical bounds and dimensions', finite([...min, ...max, ...dimensions]) &&
    dimensions[0] >= 1.2 && dimensions[0] <= 2.2 && dimensions[1] >= 2.8 && dimensions[1] <= 3.8 &&
    dimensions[2] >= .2 && dimensions[2] <= 1.2 && min[1] >= -.5 && min[1] <= .25 && max[1] >= 2.8 && max[1] <= 3.6 &&
    Math.abs((min[0] + max[0]) / 2) <= .2 && Math.abs((min[2] + max[2]) / 2) <= .4,
    { min, max, dimensions, units: 'canonical root-local WU' });
  check('nonempty conservative lower body', lower.length > 0, lower.length);
  check('zero lower-body arm influence', lowerArmInfluences === 0, lowerArmInfluences);
  let maxLowerDisplacement = 0, finitePosedStreams = true, cases = 0;
  for (const changed of [...arms.map(b => [b]), arms, Array.from({ length: 16 }, (_, i) => i)]) for (const kind of ['translate', 'rotate']) {
    const palette = paletteFor(s, changed, kind);
    for (let i = 0; i < vertices; i++) {
      const posed = skin(s, i, palette);
      if (!finite(posed.position) || !finite(posed.normal)) finitePosedStreams = false;
      if (changed.length < 16 && baselineLower.has(i)) maxLowerDisplacement = Math.max(maxLowerDisplacement, maxDifference(posed.position, baselineLower.get(i)));
    }
    cases++;
  }
  check('finite posed positions and cofactor normals', finitePosedStreams, { cases });
  check('arm-only lower-body displacement exactly zero', maxLowerDisplacement === 0, maxLowerDisplacement);
  for (const hand of hands) hand.rigidCoverage = hand.vertices ? hand.rigidOwnVertices / hand.vertices : null;
  return { result: checks.every(c => c.pass) ? 'PASS' : 'FAIL', vertices, triangles, indexType: s.indices.constructor.name,
    bounds: { min, max, dimensions }, lowerBodyRegion: '(y < 1.25 AND abs(x) < .55) OR (y < 1.8 AND abs(x) < .30)',
    rigidHandInteriorCoverage: hands, handCoverageNote: 'Reported only within radius .09 of canonical centers; no fingertip-region assertion.', checks };
}

async function main() {
  const args = process.argv.slice(2);
  if (!(args.length === 2 && (args[0] === '--template' || args.every(a => !a.startsWith('--'))))) {
    throw new Error('Usage: node scripts/ghosts-r5-validate-rig.mjs --template OUT.json | HIGH.glb LOW.glb');
  }
  const { ghostBodySurface: canonical } = await import(pathToFileURL(resolve(renderer, 'src/ghost-body.js')).href);
  if (args[0] === '--template') {
    const template = { matrixLayout: 'column-major Float32, flat 16 x 16', units: 'root-local canonical gameplay WU; +Y up, forward -Z',
      partOrder: names, jointNames: names.map((_, i) => `actor-part-${i}`), actorNames: names.map(n => `ghost-${n}`),
      bindMatrices: Array.from(canonical.bindMatrices), inverseBindMatrices: Array.from(canonical.inverseBindMatrices) };
    await writeFile(args[1], `${JSON.stringify(template, null, 2)}\n`);
    console.log(JSON.stringify({ result: 'PASS', mode: 'template', output: resolve(args[1]), joints: names.length }));
    return;
  }
  const { importGhostBodyGlb } = await import(pathToFileURL(resolve(renderer, 'src/ghost-body-import.js')).href);
  const assets = {};
  for (const [i, label] of ['high', 'low'].entries()) {
    try {
      const bytes = await readFile(args[i]);
      const surface = importGhostBodyGlb(bytes);
      assets[label] = { file: resolve(args[i]), bytes: bytes.length,
        importer: 'PASS: one identity mesh, 16 sibling default-bind joints; no textures/animations', ...checkSurface(surface, canonical, label) };
    } catch (error) {
      assets[label] = { file: resolve(args[i]), result: 'FAIL', error: error.message };
    }
  }
  const pass = Object.values(assets).every(a => a.result === 'PASS');
  console.log(JSON.stringify({ result: pass ? 'PASS' : 'FAIL', evidenceLevel: 'offline actual asset buffers; no GPU/browser/installed proof', epsilon, assets }, null, 2));
  if (!pass) process.exitCode = 1;
}
main().catch(error => {
  console.log(JSON.stringify({ result: 'FAIL', error: error.message }, null, 2));
  process.exitCode = 1;
});
