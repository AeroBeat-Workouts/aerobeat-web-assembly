// @ts-check
// Device-selection proof only (no GPU): which shaders the menu lets the engine defer (cj4my).
import test from "node:test";
import assert from "node:assert/strict";
import { installAsyncMenuPrograms } from "../src/menu/async-programs.js";

/** The PlayCanvas 2.21 WebGL device's shader selection, as far as these rules read it. */
function device(parallel) {
  const calls = [];
  const d = {
    extParallelShaderCompile: parallel ? { COMPLETION_STATUS_KHR: 0x91B1 } : null,
    shader: null, shaderAsyncCompile: false, shaderValid: undefined,
    setShader(shader, asyncCompile = false) {
      calls.push([shader?.name ?? null, asyncCompile]);
      if (shader !== this.shader) { this.shader = shader; this.shaderAsyncCompile = asyncCompile; this.shaderValid = undefined; }
    },
  };
  return { d, calls };
}
const linking = { name: "linking", ready: false, failed: false };
const ready = { name: "ready", ready: true, failed: false };

test("menu draws ask the engine for its non-blocking link path while the host allows it", () => {
  const { d, calls } = device(true);
  let menu = true;
  assert.equal(installAsyncMenuPrograms(/** @type {any} */ (d), () => menu), true);
  d.setShader(linking);
  assert.deepEqual(calls.at(-1), ["linking", true]);
  assert.equal(d.shaderAsyncCompile, true);
  menu = false;                 // hosted gameplay draws in the same app: unchanged synchronous selection
  d.setShader(ready);
  assert.deepEqual(calls.at(-1), ["ready", false]);
  d.setShader(linking, true);   // an explicit engine async request is kept
  assert.deepEqual(calls.at(-1), ["linking", true]);
});

test("a still-linking program is polled again when the next frame repeats it", () => {
  const { d } = device(true);
  installAsyncMenuPrograms(/** @type {any} */ (d), () => true);
  d.setShader(linking);
  d.shaderValid = false;        // the engine's "not linked yet: skip this draw"
  d.setShader(linking);
  assert.equal(d.shader, linking);
  assert.equal(d.shaderValid, undefined, "activateShader must ask COMPLETION_STATUS_KHR again");
  d.shaderValid = true;
  d.setShader(ready); d.setShader(ready);
  assert.equal(d.shaderValid, undefined, "first selection of a new shader only");
  d.shaderValid = true;
  d.setShader(ready);
  assert.equal(d.shaderValid, true, "a linked program is not re-validated");
});

test("without KHR_parallel_shader_compile the menu keeps the engine's synchronous links", () => {
  const { d, calls } = device(false);
  const original = d.setShader;
  assert.equal(installAsyncMenuPrograms(/** @type {any} */ (d), () => true), false);
  assert.equal(d.setShader, original);
  d.setShader(linking);
  assert.deepEqual(calls.at(-1), ["linking", false]);
});

test("the pinned engine skips, then finalizes, a menu program without a blocking link query", async () => {
  const pc = await import("playcanvas");
  const { setShader, activateShader } = pc.WebglGraphicsDevice.prototype;
  const queries = [];
  let linked = false;
  const impl = {
    glProgram: {},
    isLinked: () => { queries.push("completion"); return linked; },
    finalize: (_device, shader) => { queries.push("linkStatus"); shader.ready = true; return true; },
  };
  const shader = { name: "wh-sky", ready: false, failed: false, impl };
  const d = /** @type {any} */ ({ extParallelShaderCompile: { COMPLETION_STATUS_KHR: 0x91B1 },
    shader: null, shaderValid: undefined, shaderAsyncCompile: false, gl: { useProgram() {} }, setShader, activateShader });
  installAsyncMenuPrograms(d, () => true);
  d.setShader(shader, false); d.activateShader();       // forward rendering always passes false
  assert.equal(d.shaderValid, false, "draw skipped while linking");
  d.setShader(shader, false); d.activateShader();       // next frame: polled again
  linked = true;
  d.setShader(shader, false); d.activateShader();
  assert.equal(d.shaderValid, true);
  assert.deepEqual(queries, ["completion", "completion", "completion", "linkStatus"], "LINK_STATUS read only once linking completed");
});

test("a program still linking when the menu hands over to gameplay is re-selected synchronously", async () => {
  const pc = await import("playcanvas");
  const { setShader, activateShader } = pc.WebglGraphicsDevice.prototype;
  const queries = [];
  const impl = { glProgram: {}, isLinked: () => { queries.push("completion"); return false; },
    finalize: (_device, shader) => { queries.push("linkStatus"); shader.ready = true; return true; } };
  const shader = { name: "shared", ready: false, failed: false, impl };
  const d = /** @type {any} */ ({ extParallelShaderCompile: { COMPLETION_STATUS_KHR: 0x91B1 },
    shader: null, shaderValid: undefined, shaderAsyncCompile: false, gl: { useProgram() {} }, setShader, activateShader });
  let menu = true;
  installAsyncMenuPrograms(d, () => menu);
  d.setShader(shader, false); d.activateShader();
  assert.equal(d.shaderValid, false, "menu frame skipped while linking");
  menu = false;                 // Start: the same pending shader is drawn by hosted gameplay
  d.setShader(shader, false); d.activateShader();
  assert.equal(d.shaderAsyncCompile, false, "gameplay never inherits the menu's async mode");
  assert.equal(d.shaderValid, true, "gameplay finalizes it now instead of skipping its draw");
  assert.deepEqual(queries, ["completion", "linkStatus"]);
});
