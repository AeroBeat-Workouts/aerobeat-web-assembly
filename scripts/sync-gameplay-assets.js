// @ts-check

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, lstatSync, readFileSync, readdirSync, realpathSync, renameSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { releaseDependencyPins, validateReleaseDependencyStatus } from "./release-fingerprint.js";
import { collectRendererBuildAssets } from "./renderer-build-assets.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const parent = resolve(root, "..");
const canonicalRenderer = resolve(parent, "aerobeat-web-renderer");
// The renderer pin is the release pin (scripts/release-fingerprint.js, rewritten by scripts/release/tuple.js pin).
const rendererPin = releaseDependencyPins.find((pin) => pin.name === "@aerobeat/web-renderer");
if (!rendererPin) throw new Error("no @aerobeat/web-renderer release pin");
const rendererCommit = rendererPin.commit;
const rendererTree = rendererPin.tree;
const earlierRelease = "0.0.11";
const earlierTree = "06fb120939b17326c558b8a698025d6ab8bd093d";
const historicalRelease = "0.0.12";
const historicalTree = "2ba5fc46f8aea74a1bc6e55a40a4d0b8bebfa36f";
const release = "0.0.13";
const releaseTree = "71a96a79a6f4f325e6c1919814e54689b06ee189";
const inventoryHash = "77e90badd35b8e21460045f05ab669d624bd6249b1b248609f32778b48660123";
const proofHash = "0bbf78d723babd15150b8dfbf544f5b289673bdf98f9ddc738c46fa682d1ebdb";
const packageJson = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const rendererDependency = packageJson.dependencies?.["@aerobeat/web-renderer"];
const snapshotRelativePath = `.tmp/theme-snapshots/${rendererPin.directory}`;
assert.ok(["file:../aerobeat-web-renderer", `file:${snapshotRelativePath}`].includes(rendererDependency), "assembly renderer dependency must be the exact admitted file link");
const selectedRenderer = resolve(root, rendererDependency.slice("file:".length));
const ownedSnapshot = resolve(root, snapshotRelativePath);
const arguments_ = process.argv.slice(2);
const sourceIndex = arguments_.indexOf("--source");
const source = resolve(sourceIndex >= 0 ? arguments_[sourceIndex + 1] ?? "" : selectedRenderer);
const modeArguments = sourceIndex >= 0 ? arguments_.toSpliced(sourceIndex, 2) : arguments_;
if (![[], ["verify"], ["sync"]].some((expected) => expected.length === modeArguments.length && expected.every((value, index) => value === modeArguments[index])) || (sourceIndex >= 0 && !arguments_[sourceIndex + 1])) throw new Error("Usage: node scripts/sync-gameplay-assets.js [sync|verify] [--source PATH]");
const mode = modeArguments[0] ?? "verify";
if (mode === "sync" && source !== selectedRenderer) throw new Error("sync accepts only the selected linked renderer source");

const packageLock = JSON.parse(readFileSync(resolve(root, "package-lock.json"), "utf8"));
assert.equal(packageLock.packages?.[""]?.dependencies?.["@aerobeat/web-renderer"], rendererDependency, "assembly renderer lock dependency drifted");
assert.equal(packageLock.packages?.["node_modules/@aerobeat/web-renderer"]?.resolved, rendererDependency.slice("file:".length), "installed renderer lock resolution drifted");
assert.equal(packageLock.packages?.["node_modules/@aerobeat/web-renderer"]?.link, true, "installed renderer lock entry must remain a link");
const installedRenderer = resolve(root, "node_modules/@aerobeat/web-renderer");
assert.equal(lstatSync(installedRenderer).isSymbolicLink(), true, "installed renderer dependency must be a symlink");
assert.equal(realpathSync(selectedRenderer), selectedRenderer, "selected renderer dependency must not redirect outside its admitted path");
assert.equal(realpathSync(installedRenderer), selectedRenderer, "installed renderer dependency must resolve to the selected source");

// Only the exact owned archive directory may omit Git metadata. Its entire tracked
// content must equal the pinned Git tree; canonical HEAD is only an object store.
const archivedSource = source === ownedSnapshot && selectedRenderer === ownedSnapshot;
if (archivedSource) {
  assert.equal(realpathSync(source), ownedSnapshot, "renderer snapshot path drifted");
  assert.equal(git(canonicalRenderer, "rev-parse", `${rendererCommit}^{tree}`), rendererTree, "renderer source tree drifted");
  verifySnapshot();
} else {
  assert.equal(git(source, "rev-parse", "HEAD"), rendererCommit, "renderer source commit drifted");
  assert.equal(git(source, "rev-parse", "HEAD^{tree}"), rendererTree, "renderer source tree drifted");
  validateReleaseDependencyStatus(gitRaw(source, "status", "--porcelain=v1", "-z", "--untracked-files=all"), "renderer gameplay source");
}
const objectStore = archivedSource ? canonicalRenderer : source;
assert.equal(git(objectStore, "rev-parse", `${rendererCommit}:assets/gameplay/${release}`), releaseTree, "renderer gameplay release tree drifted");
assert.equal(git(objectStore, "rev-parse", `${rendererCommit}:assets/gameplay/${historicalRelease}`), historicalTree, "renderer historical gameplay release drifted");
assert.equal(git(objectStore, "rev-parse", `${rendererCommit}:assets/gameplay/${earlierRelease}`), earlierTree, "renderer earlier gameplay release drifted");
// Byte/hash checks also cover all three additive canonical knee GLBs.
collectRendererBuildAssets(source);
const sourceRoot = resolve(source, "assets/gameplay", release);
const payloadRoot = resolve(root, "assets/gameplay");
const targetRoot = resolve(payloadRoot, release);
const inventoryBytes = readFileSync(resolve(sourceRoot, "inventory.v1.json"));
const proofBytes = readFileSync(resolve(sourceRoot, "proof.v1.json"));
assert.equal(hash(inventoryBytes), inventoryHash, "renderer gameplay inventory hash drifted");
assert.equal(hash(proofBytes), proofHash, "renderer gameplay proof hash drifted");
const inventory = JSON.parse(inventoryBytes.toString("utf8"));
const proof = JSON.parse(proofBytes.toString("utf8"));
assert.equal(inventory.expected_asset_count, 11, "renderer gameplay asset count drifted");
assert.equal(inventory.immutable, true, "renderer gameplay immutable claim drifted");
assert.equal(inventory.payload.length, 21, "renderer gameplay payload inventory drifted");
assert.equal(proof.release, release, "renderer gameplay proof release drifted");
assert.equal(proof.inventory_sha256, inventoryHash, "renderer gameplay proof inventory binding drifted");
const markerEntry = inventory.payload.find((entry) => entry.path === "athlete-marker/sphere-v1.glb");
assert.equal(markerEntry?.sha256, "f376934f218a25c11f2f31928c67684611aaf9c73aa1724548682ae280b5cbcc", "tint-dominant marker identity drifted");
// Additive 0.0.13 keeps all predecessor GLB/manifest bytes and adds two distinct
// knee target/pad GLBs and their manifests (11 GLBs + 9 manifests + 1 set).
const expectedFiles = [...inventory.payload.map((entry) => entry.path), "inventory.v1.json", "proof.v1.json"].sort();
assert.equal(expectedFiles.length, 23, "renderer gameplay exact file count drifted");
assert.equal(new Set(expectedFiles).size, 23, "renderer gameplay inventory contains duplicates");
verifyTree(sourceRoot, "renderer source");

verifyHistoricalTree();
if (mode === "sync") {
  const existingReleases = directories(payloadRoot);
  assert.deepEqual(existingReleases, existingReleases.includes(release) ? [earlierRelease, historicalRelease, release] : [earlierRelease, historicalRelease], "assembly gameplay releases must retain the immutable predecessor");
  if (!existingReleases.includes(release)) {
    // Add only the new release. Never remove or rewrite the signed predecessor.
    const staging = resolve(payloadRoot, `.gameplay-${release}-${process.pid}-${Date.now()}`);
    assert.equal(existsSync(staging), false, "fresh gameplay staging directory required");
    cpSync(sourceRoot, staging, { recursive:true, errorOnExist:true, force:false });
    verifyTree(staging, "staged new assembly payload");
    renameSync(staging, targetRoot);
  }
}
verifyHistoricalTree();
verifyTree(targetRoot, "assembly payload");
assert.deepEqual(directories(payloadRoot), [earlierRelease, historicalRelease, release], "assembly gameplay payload must preserve both predecessors beside the active release");
console.log(`Gameplay package ${mode} passed: renderer ${rendererCommit}/${rendererTree}, release tree ${releaseTree}, exact ${expectedFiles.length} files.`);

function verifySnapshot() {
  const entries = gitRaw(canonicalRenderer, "ls-tree", "-r", "-z", rendererCommit).split("\0").filter(Boolean).map((entry) => {
    const match = /^(100644|100755) blob ([0-9a-f]{40})\t([\s\S]+)$/u.exec(entry);
    assert.ok(match, `Unsupported renderer snapshot tree member: ${entry}`);
    return { mode: match[1], blob: match[2], path: match[3] };
  });
  // npm may install dependencies here; they are not part of the renderer Git tree.
  const actual = readdirSync(source, { withFileTypes: true }).filter((entry) => entry.name !== "node_modules").flatMap((entry) => {
    if (entry.isDirectory()) return filesUnder(source, entry.name);
    assert.ok(entry.isFile(), `Unsupported renderer snapshot member: ${entry.name}`);
    return [entry.name];
  }).sort();
  assert.deepEqual(actual, entries.map((entry) => entry.path).sort(), "renderer snapshot exact inventory drifted");
  for (const entry of entries) {
    const path = resolve(source, entry.path);
    const bytes = readFileSync(path);
    // Compare the actual bytes with their pinned Git blob identity, without a
    // receipt or an archive-side commit marker that could describe other bytes.
    const blob = createHash("sha1").update(`blob ${bytes.byteLength}\0`).update(bytes).digest("hex");
    assert.equal(blob, entry.blob, `renderer snapshot source content drifted: ${entry.path}`);
    assert.equal(Boolean(statSync(path).mode & 0o111), entry.mode === "100755", `renderer snapshot file mode drifted: ${entry.path}`);
  }
}
function verifyTree(directory, label) {
  assert.equal(statSync(directory).isDirectory(), true, `${label} is missing`);
  const actual = filesUnder(directory);
  assert.deepEqual(actual, expectedFiles, `${label} exact inventory drifted`);
  for (const entry of inventory.payload) {
    const bytes = readFileSync(resolve(directory, entry.path));
    assert.equal(bytes.byteLength, entry.bytes, `${label} bytes drifted: ${entry.path}`);
    assert.equal(hash(bytes), entry.sha256, `${label} hash drifted: ${entry.path}`);
  }

  assert.equal(hash(readFileSync(resolve(directory, "inventory.v1.json"))), inventoryHash, `${label} inventory bytes drifted`);
  assert.equal(hash(readFileSync(resolve(directory, "proof.v1.json"))), proofHash, `${label} proof bytes drifted`);
}
function filesUnder(directory, current = "") {
  return readdirSync(resolve(directory, current), { withFileTypes:true }).flatMap((entry) => {
    const item = current ? `${current}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return filesUnder(directory, item);
    if (entry.isFile()) return [item];
    throw new Error(`Unsupported gameplay payload member: ${item}`);
  }).sort();
}
function directories(directory) { return readdirSync(directory, { withFileTypes:true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort(); }
function verifyHistoricalTree() {
  for(const predecessor of [earlierRelease,historicalRelease]){
    const sourceFiles=filesUnder(resolve(source,"assets/gameplay",predecessor));
    assert.deepEqual(filesUnder(resolve(payloadRoot,predecessor)),sourceFiles,`immutable ${predecessor} assembly inventory drifted`);
    for(const file of sourceFiles)assert.equal(hash(readFileSync(resolve(payloadRoot,predecessor,file))),hash(readFileSync(resolve(source,"assets/gameplay",predecessor,file))),`immutable ${predecessor} assembly bytes drifted: ${file}`);
  }
}
function hash(bytes) { return createHash("sha256").update(bytes).digest("hex"); }
function git(repository, ...arguments_) { return gitRaw(repository, ...arguments_).trim(); }
function gitRaw(repository, ...arguments_) { return execFileSync("git", ["-C", repository, ...arguments_], { encoding:"utf8", maxBuffer:16*1024*1024 }); }
