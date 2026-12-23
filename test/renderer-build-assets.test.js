// @ts-check

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { collectRendererBuildAssets } from "../scripts/renderer-build-assets.js";

const root = new URL("../", import.meta.url);
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
const rendererPath = process.env.AEROBEAT_ASSET_TEST_RENDERER ?? fileURLToPath(new URL(`${pkg.dependencies["@aerobeat/web-renderer"].slice(5)}/`, root));
const { gameplayAssets, resolveGameplayAssetUrl } = await import(pathToFileURL(resolve(rendererPath, "src/gameplay-assets.js")).href);
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const inventory = JSON.parse(readFileSync(resolve(rendererPath, "assets/gameplay/0.0.13/inventory.v1.json"), "utf8"));
const kneePaths = ["grabber", "target", "trail"].map((name) => `assets/knee-strike/dcad70e4/${name}.glb`);
const laneChangePaths = ["double-chevron-v1", "outlined-orb-v1"].map((name) => `assets/lane-change/v1/${name}.glb`);

test("both staging modes preserve immutable eleven and emit every renderer URL with exact source bytes", () => {
  assert.equal(inventory.expected_asset_count, 11);
  assert.equal(inventory.immutable, true);
  assert.equal(inventory.payload.filter((entry) => entry.path.endsWith(".glb")).length, 11);
  assert.equal(gameplayAssets.length, 16, "test source must include approved canonical knee and lane-change metadata");
  assert.deepEqual(gameplayAssets.filter((asset) => "packagePath" in asset).map((asset) => asset.packagePath), [...kneePaths, ...laneChangePaths]);
  for (const includeMetadata of [false, true]) {
    const staged = collectRendererBuildAssets(rendererPath, { includeMetadata });
    const byUrl = new Map(staged);
    assert.equal(byUrl.size, staged.length);
    assert.equal(staged.length, (includeMetadata ? inventory.payload.length : 11) + 5);
    const expected = new Set([
      ...inventory.payload.filter((entry) => includeMetadata || entry.path.endsWith(".glb")).map((entry) => `assets/gameplay/0.0.13/${entry.path}`),
      ...kneePaths, ...laneChangePaths
    ]);
    assert.deepEqual(new Set(byUrl.keys()), expected);
    for (const [url, bytes] of staged) assert.deepEqual(bytes, readFileSync(resolve(rendererPath, url)), url);
    for (const asset of gameplayAssets) {
      const url = resolveGameplayAssetUrl(asset.id, "https://asset-test.invalid/review/assets/renderer.js");
      const emittedPath = new URL(url).pathname.slice("/review/".length);
      const bytes = byUrl.get(emittedPath);
      assert.ok(bytes, `missing emitted URL ${url}`);
      assert.equal(bytes.byteLength, asset.bytes, url);
      assert.equal(hash(bytes), asset.sha256, url);
    }
  }
});

// Fixture links only: no copied renderer payload or mutation of the selected source.
function fixture(t) {
  const directory = mkdtempSync(resolve(tmpdir(), "aerobeat-build-assets-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const paths = [
    ...inventory.payload.map((entry) => `assets/gameplay/0.0.13/${entry.path}`),
    "assets/gameplay/0.0.13/inventory.v1.json", "assets/gameplay/0.0.13/proof.v1.json", ...kneePaths, ...laneChangePaths
  ];
  for (const path of paths) {
    const target = resolve(directory, path);
    mkdirSync(dirname(target), { recursive: true });
    symlinkSync(resolve(rendererPath, path), target);
  }
  return directory;
}

for (const path of kneePaths) {
  for (const corruption of ["missing", "byte-count", "sha256"]) {
    test(`rejects ${corruption} drift at selected source ${path}`, (t) => {
      const directory = fixture(t);
      const target = resolve(directory, path);
      const bytes = readFileSync(target);
      unlinkSync(target);
      if (corruption === "byte-count") writeFileSync(target, bytes.subarray(1));
      if (corruption === "sha256") { bytes[0] ^= 1; writeFileSync(target, bytes); }
      assert.throws(() => collectRendererBuildAssets(directory), corruption === "missing" ? /ENOENT/u : /asset drifted/u);
    });
  }
}
for (const file of ["inventory.v1.json", "proof.v1.json", inventory.payload.find((entry) => entry.path.endsWith(".glb")).path]) {
  test(`retains strict legacy validation: ${file}`, (t) => {
    const directory = fixture(t);
    const target = resolve(directory, "assets/gameplay/0.0.13", file);
    const bytes = readFileSync(target);
    unlinkSync(target);
    bytes[0] ^= 1;
    writeFileSync(target, bytes);
    assert.throws(() => collectRendererBuildAssets(directory), /drifted/u);
  });
}

test("normal build hooks use shared staging and their selected renderer source", () => {
  const integration = readFileSync(new URL("vite.integration.config.js", root), "utf8");
  assert.match(integration, /packages\.find\(\(\{ name \}\) => name === "@aerobeat\/web-renderer"\)/u);
  assert.match(integration, /collectRendererBuildAssets\(rendererPackage\.path, \{ includeMetadata: true \}\)/u);
  assert.match(integration, /const assets = \[\s*\.\.\.gameplayAssets,/u);
  assert.match(integration, /for \(const \[fileName, source\] of assets\) this\.emitFile\(\{ type: "asset", fileName, source \}\)/u);
  const normal = readFileSync(new URL("vite.config.js", root), "utf8");
  assert.match(normal, /packageJson\.dependencies\?\.\["@aerobeat\/web-renderer"\]/u);
  assert.match(normal, /collectRendererBuildAssets\(rendererRoot\)/u);
  assert.match(normal, /for \(const \[fileName, source\] of rendererGameplayAssets\) \{\s*this\.emitFile\(\{ type: "asset", fileName, source \}\)/u);
  assert.match(normal, /computeReleaseFingerprint\(new URL\("\.", import\.meta\.url\)\.pathname\)/u);
});
