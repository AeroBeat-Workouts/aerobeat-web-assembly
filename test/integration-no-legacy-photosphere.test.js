// @ts-check
// kn88t: the integration page's menu draws the world, so its <aero-game> never loads the legacy
// alpine photosphere — not at boot, not when its own surface comes back after hosted play.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import { defaultEnvironmentAssetId } from "../src/environment-asset-catalog.js";

const source = await readFile(new URL("../src/index.js", import.meta.url), "utf8");
function method(name) {
  const start = Math.max(source.indexOf(`  ${name}(`), source.indexOf(`  async ${name}(`));
  assert.ok(start >= 0, `native method ${name} exists`);
  const lineEnd = source.indexOf("\n", start);
  const end = source.slice(start, lineEnd).trimEnd().endsWith("}") ? lineEnd : source.indexOf("\n  }\n", start) + 5;
  return source.slice(start, end);
}
const abortableStart = source.indexOf("function abortablePreparation("), abortableEnd = source.indexOf("\n}", abortableStart) + 2;
const names = ["environmentAssetsEnabled", "attachStableSurfaces", "ensureOwnSurface", "trackEnvironmentLoad", "selectEnvironment",
  "retryEnvironmentAsset", "playInHosted", "playInHostedVr", "releaseHostedVr", "environmentEntry", "environmentConfig"];
const Native = vm.runInNewContext(`${source.slice(abortableStart, abortableEnd)}\nclass Native {\n${names.map(method).join("\n")}\n}; Native`,
  { AbortSignal, DOMException, environmentAssetCatalog: (await import("../src/environment-asset-catalog.js")).environmentAssetCatalog });

function fixture(environmentAttribute) {
  const calls = [];
  let hosted = null;
  const canvas = { canvas: true }, video = {};
  const renderer = {
    environmentLoadPromise: null,
    setEnvironmentTransform() { calls.push(["transform"]); },
    setEnvironmentAsset(descriptor) { calls.push(["asset", descriptor?.id ?? null]); },
    attach(value) { calls.push(["attach", value === canvas ? "own-canvas" : value]); },
    clear() { calls.push(["clear"]); },
    attachHosted() { calls.push(["attachHosted"]); hosted = { active: true, parked: false }; },
    startHostedFlat() { calls.push(["startHostedFlat"]); },
    setFeedbackTextVisible() {},
    describe: () => ({ hosted, environment: { id: null, state: "idle" } })
  };
  const game = new Native();
  Object.assign(game, {
    graph: { renderer, gameplay: { getSnapshot: () => ({ session: { state: "idle" } }) } },
    lifecycle: "connected", connectedGeneration: 1, sessionGeneration: 1, sessionActionGeneration: 1,
    selectedEnvironmentId: defaultEnvironmentAssetId, environmentConfigs: new Map(), environmentLoadState: "idle",
    environmentLoadGeneration: 0, environmentObservedLoadPromise: null, environmentObservedLoadId: null, environmentLoadNeedsReconcile: false,
    hostedVr: null, hostedFlat: null, hostedPlayEnding: false, xrPresentation: null, sessionStartRequested: false,
    activeAbort: new AbortController(),
    getAttribute: (name) => name === "environment" ? environmentAttribute : null,
    removeAttribute() {}, syncVrButton() {}, stopFrameLoop() {}, setMenuOpen() {},
    canvasElement: () => canvas, videoElement: () => video, environmentConfigInput: () => ({ value: "" }),
    renderEnvironmentStatus() {}, renderEnvironmentControls() {}, syncDebugCameraControlState() {}, settleEnvironmentLoad() {},
    isCurrent: () => true, handleError() {}, async endHostedPlay() {},
    async playInVr() { this.sessionStartRequested = true; },
    async startWhenPlayable() { this.sessionStartRequested = true; }
  });
  return { game, renderer, calls, park() { hosted = { active: false, parked: true }; } };
}
const photosphereCalls = (calls) => calls.filter(([kind, id]) => kind === "asset" && id === defaultEnvironmentAssetId);

for (const xr of [false, true]) test(`integration ${xr ? "VR" : "flat"}: boot, hosted play and own-surface return never request the photosphere`, async () => {
  const f = fixture("none");
  f.game.attachStableSurfaces();
  assert.deepEqual(f.calls.map(([kind]) => kind), ["transform", "attach", "clear"], "own canvas still attaches, without an environment asset");
  assert.equal(f.game.environmentLoadState, "idle", "no environment load is tracked, so nothing waits for one");
  const host = xr ? { app: { xr: { active: true } }, camera: {} } : { app: {}, camera: { camera: {} } };
  if (xr) await f.game.playInHostedVr(host); else await f.game.playInHosted(host);
  assert.ok(f.calls.some(([kind]) => kind === "attachHosted"), "hosted play still attaches to the menu world");
  assert.equal(f.game.sessionStartRequested, true, "hosted start path is unchanged");
  f.game.releaseHostedVr(); f.park();
  f.calls.length = 0;
  f.game.ensureOwnSurface();
  assert.deepEqual(f.calls.map(([kind]) => kind), ["transform", "attach", "clear"], "after play, the own surface returns without the photosphere");
  f.game.selectEnvironment("igloo-toon-photosphere"); f.game.environmentLoadState = "error"; f.game.retryEnvironmentAsset();
  assert.equal(f.calls.filter(([kind]) => kind === "asset").length, 0, "authoring select/retry cannot load one either");
  assert.equal(f.game.trackEnvironmentLoad(defaultEnvironmentAssetId), false);
});

test("standalone <aero-game> (no environment attribute) still loads its photosphere", () => {
  const f = fixture(null);
  f.game.attachStableSurfaces();
  assert.deepEqual(f.calls.map(([kind, id]) => id ? `${kind}:${id}` : kind),
    ["transform", `asset:${defaultEnvironmentAssetId}`, "attach:own-canvas", "clear"]);
  assert.equal(photosphereCalls(f.calls).length, 1);
  assert.equal(f.game.environmentLoadState, "loading");
});

test("the integration page opts out; the standalone page does not", async () => {
  const integration = await readFile(new URL("../integration.html", import.meta.url), "utf8");
  const standalone = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(integration, /<aero-game environment="none"><\/aero-game>/u);
  assert.match(standalone, /<aero-game><\/aero-game>/u);
});
