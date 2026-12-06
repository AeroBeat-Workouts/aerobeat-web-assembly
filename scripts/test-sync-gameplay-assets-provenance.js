// @ts-check

import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { releaseDependencyPins } from "./release-fingerprint.js";

const root = process.cwd();
const canonicalRenderer = resolve(root, "../aerobeat-web-renderer");
const temporaryRoot = mkdtempSync(resolve(tmpdir(), "aerobeat-assembly-gameplay-provenance-"));
const fixture = resolve(temporaryRoot, "renderer");
const rendererPin = releaseDependencyPins.find((pin) => pin.name === "@aerobeat/web-renderer");
if (!rendererPin) throw new Error("no renderer release pin");
const run = (source = fixture, assembly = root) => spawnSync(process.execPath, [resolve(assembly, "scripts/sync-gameplay-assets.js"), "verify", ...(source ? ["--source", source] : [])], { cwd:assembly, encoding:"utf8" });
const expectPass = (label, source = fixture, assembly = root) => { const result = run(source, assembly); if (result.status !== 0) throw new Error(`${label} unexpectedly failed\n${result.stdout}${result.stderr}`); };
const expectFailure = (label, fragment, source = fixture, assembly = root) => { const result = run(source, assembly); const output = `${result.stdout}${result.stderr}`; if (result.status === 0 || !output.includes(fragment)) throw new Error(`${label} did not fail closed with ${JSON.stringify(fragment)}\n${output}`); };
try {
  // Check the real normal install first. Do not synthesize a lock or mask an
  // installation still pointing at the old canonical dependency.
  expectPass("normal selected renderer authority", "");
  execFileSync("git", ["clone", "--shared", "--quiet", canonicalRenderer, fixture]);
  execFileSync("git", ["checkout", "--quiet", "--detach", rendererPin.commit], { cwd:fixture });
  expectPass("exact clean renderer authority");
  const initialHead = execFileSync("git", ["rev-parse", "HEAD"], { cwd:fixture, encoding:"utf8" }).trim();
  const ledgerPath = resolve(fixture, ".beads/interactions.jsonl");
  const ledgerBytes = readFileSync(ledgerPath);
  writeFileSync(ledgerPath, Buffer.concat([ledgerBytes, Buffer.from("{\"fixture\":true}\n")]));
  expectPass("exact protected unstaged renderer ledger authority");
  writeFileSync(ledgerPath, ledgerBytes);
  execFileSync("git", ["checkout", "--quiet", "--detach", "HEAD^"], { cwd:fixture });
  expectFailure("wrong renderer authority", "renderer source commit drifted");
  execFileSync("git", ["checkout", "--quiet", "--detach", initialHead], { cwd:fixture });
  writeFileSync(resolve(fixture, "untracked-provenance-probe"), "dirty\n");
  expectFailure("dirty renderer authority", "Release dependency worktree is dirty for renderer gameplay source");
  // Isolated copies of the actual installed Root declarations/lock and asset
  // ledger exercise the admitted archive path without touching the live snapshot.
  const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
  const snapshotRelative = `.tmp/theme-snapshots/${rendererPin.directory}`;
  if (pkg.dependencies?.["@aerobeat/web-renderer"] === `file:${snapshotRelative}`) {
    const assembly = resolve(temporaryRoot, "assembly");
    mkdirSync(resolve(assembly, "scripts"), { recursive:true });
    for (const file of ["sync-gameplay-assets.js", "release-fingerprint.js", "renderer-build-assets.js"]) cpSync(resolve(root, "scripts", file), resolve(assembly, "scripts", file));
    for (const file of ["package.json", "package-lock.json"]) cpSync(resolve(root, file), resolve(assembly, file));
    cpSync(resolve(root, "assets/gameplay"), resolve(assembly, "assets/gameplay"), { recursive:true });
    symlinkSync(canonicalRenderer, resolve(temporaryRoot, "aerobeat-web-renderer"), "dir");
    const snapshot = resolve(assembly, snapshotRelative);
    const archive = (commit) => {
      rmSync(snapshot, { recursive:true, force:true });
      mkdirSync(snapshot, { recursive:true });
      execFileSync("bash", ["-o", "pipefail", "-c", 'git -C "$1" archive "$2" | tar -x -C "$3"', "bash", canonicalRenderer, commit, snapshot]);
    };
    archive(rendererPin.commit);
    mkdirSync(resolve(assembly, "node_modules/@aerobeat"), { recursive:true });
    const installedLink = resolve(root, "node_modules/@aerobeat/web-renderer");
    if (realpathSync(installedLink) !== resolve(root, snapshotRelative)) throw new Error("normal renderer install does not select the owned snapshot");
    symlinkSync(readlinkSync(installedLink), resolve(assembly, "node_modules/@aerobeat/web-renderer"), "dir");
    expectPass("exact owned snapshot default source", "", assembly);
    expectPass("exact owned snapshot explicit source", snapshot, assembly);
    archive(`${rendererPin.commit}^`);
    expectFailure("wrong tuple at owned snapshot path", "renderer snapshot", "", assembly);
    archive(rendererPin.commit);
    for (const name of ["grabber", "target", "trail"]) {
      const path = resolve(snapshot, `assets/knee-strike/dcad70e4/${name}.glb`);
      const original = readFileSync(path);
      const corrupt = Buffer.from(original); corrupt[0] ^= 1;
      writeFileSync(path, corrupt);
      expectFailure(`wrong knee asset ${name} at owned snapshot path`, "renderer snapshot source content drifted", "", assembly);
      writeFileSync(path, original);
    }
    const lockPath = resolve(assembly, "package-lock.json");
    const originalLock = readFileSync(lockPath);
    const wrongLock = JSON.parse(originalLock.toString("utf8"));
    wrongLock.packages["node_modules/@aerobeat/web-renderer"].resolved = "../aerobeat-web-renderer";
    writeFileSync(lockPath, JSON.stringify(wrongLock));
    expectFailure("wrong installed snapshot lock path", "installed renderer lock resolution drifted", "", assembly);
    writeFileSync(lockPath, originalLock);
    const arbitrary = resolve(temporaryRoot, "arbitrary-archive");
    cpSync(snapshot, arbitrary, { recursive:true });
    expectFailure("arbitrary external archive is not an admitted source", "not a git repository", arbitrary, assembly);
    expectPass("restored exact owned snapshot authority", "", assembly);
    console.log("Owned snapshot provenance cases passed: exact default/explicit source accepted; wrong tuple, each wrong knee asset, wrong lock path and arbitrary external archives rejected; restored source accepted.");
  }
  console.log("Assembly gameplay provenance adversaries passed: clean and sole exact protected ledger dirt accepted at the approved pin; wrong commit and untracked dirt rejected before package mutation.");
} finally {
  rmSync(temporaryRoot, { recursive:true, force:true });
}
