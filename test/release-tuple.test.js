// @ts-check
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { buildTuple, createCandidate, freezeTuple, listLinkedPackages, pinFingerprint, verifyTuple } from "../scripts/release/tuple.js";
import { bumpVersion, writeVersionFile } from "../scripts/release/version.js";
import { buildNotes, section } from "../scripts/release/notes.js";

Object.assign(process.env, { GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t", GIT_CONFIG_NOSYSTEM: "1" });
const root = mkdtempSync(join(tmpdir(), "aerobeat-release-"));
after(() => rmSync(root, { recursive: true, force: true }));

/** @param {string} cwd @param {string[]} args */
const git = (cwd, ...args) => execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

/** @param {string} name @param {string} pkgName @param {Record<string, string>} deps */
function repo(name, pkgName, deps) {
  const dir = join(root, name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: pkgName, version: "1.2.3", dependencies: deps }));
  git(dir, "init", "-q", "-b", "main");
  git(dir, "add", ".");
  git(dir, "commit", "-q", "-m", "init");
  const bare = join(root, "remotes", `${name}.git`);
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", bare]);
  git(dir, "remote", "add", "origin", bare);
  git(dir, "push", "-q", "origin", "main");
  return dir;
}

const leaf = repo("leaf", "@t/leaf", {});
const mid = repo("mid", "@t/mid", { "@t/leaf": "file:../leaf", other: "^1.0.0" });
const assembly = repo("assembly", "@aerobeat/web-assembly", { "@t/mid": "file:../mid", "@t/leaf": "file:../leaf" });

test("version bump and version.json", () => {
  assert.equal(bumpVersion("0.1.0", "minor"), "0.2.0");
  assert.equal(bumpVersion("0.1.9", "patch"), "0.1.10");
  assert.equal(bumpVersion("0.4.2", "major"), "1.0.0");
  assert.throws(() => bumpVersion("0.0", "patch"));
  const dir = mkdtempSync(join(root, "build-"));
  writeVersionFile(dir, { version: "0.1.0", commit: "abc", tuple: { components: [{ name: "@t/leaf", version: "1.2.3", commit: "def" }] } });
  const data = JSON.parse(readFileSync(join(dir, "version.json"), "utf8"));
  assert.equal(data.schema, "aerobeat/release_version");
  assert.equal(data.product, "0.1.0");
  assert.deepEqual(data.components, [{ name: "@t/leaf", version: "1.2.3", commit: "def" }]);
});

test("write walks file: dependencies recursively and pins commits", () => {
  assert.deepEqual(listLinkedPackages(assembly), [leaf, mid]);
  const tuple = buildTuple(assembly);
  assert.equal(tuple.schema, "aerobeat/release_tuple");
  assert.equal(tuple.product, "1.2.3");
  assert.equal(tuple.assembly.commit, git(assembly, "rev-parse", "HEAD"));
  assert.deepEqual(tuple.components.map((c) => [c.name, c.directory, c.commit, c.branch, c.dirty]), [
    ["@t/leaf", "leaf", git(leaf, "rev-parse", "HEAD"), "main", false],
    ["@t/mid", "mid", git(mid, "rev-parse", "HEAD"), "main", false]
  ]);
});

test("nested supplier snapshots use candidate pins, not Assembly or sibling HEAD", () => {
  const name = "@aerobeat/web-renderer";
  const directory = "aerobeat-web-renderer";
  const renderer = repo(directory, name, { "@aerobeat/web-style": "file:../aerobeat-web-style" });
  const style = repo("aerobeat-web-style", "@aerobeat/web-style", {});
  const candidate = repo("nested", "@aerobeat/web-assembly", { [name]: `file:.tmp/theme-snapshots/${directory}` });
  for (const supplier of [directory, "aerobeat-web-style"]) {
    const staged = join(candidate, ".tmp/theme-snapshots", supplier);
    mkdirSync(staged, { recursive: true });
    writeFileSync(join(staged, "package.json"), readFileSync(join(root, supplier, "package.json")));
  }
  mkdirSync(join(candidate, "scripts"));
  const fingerprint = join(candidate, "scripts/release-fingerprint.js");
  const currentPin = () => `Object.freeze({ name: "${name}", directory: "${directory}", commit: "${git(renderer, "rev-parse", "HEAD")}", tree: "${git(renderer, "rev-parse", "HEAD^{tree}")}" })`;
  const original = currentPin();
  const commit = git(renderer, "rev-parse", "HEAD");
  writeFileSync(fingerprint, original);
  writeFileSync(join(candidate, "scripts/integration-suppliers.js"), `({ "@aerobeat/web-style": "${git(style, "rev-parse", "HEAD")}" })`);
  git(candidate, "add", "scripts", ".tmp");
  git(candidate, "commit", "-qm", "stage snapshots");
  writeFileSync(join(renderer, "package.json"), JSON.stringify({ name, version: "2.0.0" }));
  git(renderer, "commit", "-qam", "advance renderer");
  const tuple = buildTuple(candidate);
  assert.deepEqual(tuple.components[0], { name, directory, commit, version: "1.2.3", branch: "release-pin", dirty: false });
  assert.equal(tuple.components[1].directory, "aerobeat-web-style");
  assert.ok(verifyTuple(tuple, candidate).every((row) => row.ok));
  assert.ok(pinFingerprint(tuple, candidate, { apply: true, log: () => {} }));
  assert.equal(readFileSync(fingerprint, "utf8"), original);
  writeFileSync(fingerprint, currentPin());
  assert.equal(verifyTuple(tuple, candidate).find((row) => row.name === name)?.ok, false);
  assert.equal(buildTuple(candidate).components[0].commit, git(renderer, "rev-parse", "HEAD"));
});

test("dirty ignores only the sole Beads ledger change", () => {
  mkdirSync(join(leaf, ".beads"), { recursive: true });
  writeFileSync(join(leaf, ".beads", "interactions.jsonl"), "a\n");
  git(leaf, "add", ".");
  git(leaf, "commit", "-q", "-m", "ledger");
  writeFileSync(join(leaf, ".beads", "interactions.jsonl"), "a\nb\n");
  assert.equal(buildTuple(assembly).components[0].dirty, false);
  writeFileSync(join(leaf, "stray.txt"), "x");
  assert.equal(buildTuple(assembly).components[0].dirty, true);
  rmSync(join(leaf, "stray.txt"));
  git(leaf, "checkout", "-q", "--", ".beads/interactions.jsonl");
});

test("verify reports drift and passes on the pinned tuple", () => {
  const tuple = buildTuple(assembly);
  assert.ok(verifyTuple(tuple, assembly).every((row) => row.ok));
  writeFileSync(join(mid, "change.txt"), "x");
  git(mid, "add", ".");
  git(mid, "commit", "-q", "-m", "drift");
  const rows = verifyTuple(tuple, assembly);
  assert.equal(rows.find((row) => row.name === "@t/mid")?.note, "commit drift");
  git(mid, "reset", "-q", "--hard", "HEAD~1");
  writeFileSync(join(assembly, "later.txt"), "x");
  git(assembly, "add", ".");
  git(assembly, "commit", "-q", "-m", "commit the tuple");
  assert.ok(verifyTuple(tuple, assembly).every((row) => row.ok), "assembly may be ahead of its pinned commit");
});

test("freeze fast-forwards origin/main and tags; dry run changes nothing", () => {
  git(leaf, "checkout", "-q", "-b", "topic");
  writeFileSync(join(leaf, "feature.txt"), "x");
  git(leaf, "add", ".");
  git(leaf, "commit", "-q", "-m", "feature");
  const tuple = buildTuple(assembly);
  const bare = join(root, "remotes", "leaf.git");
  const before = git(bare, "rev-parse", "main");
  /** @type {string[]} */
  const lines = [];
  const dry = freezeTuple(tuple, assembly, { log: (line) => lines.push(line) });
  assert.equal(dry.rows.find((row) => row.name === "@t/leaf")?.state, "fast-forward");
  assert.equal(git(bare, "rev-parse", "main"), before);
  assert.ok(lines.some((line) => line.includes("would run") && line.includes(":refs/heads/main")));
  freezeTuple(tuple, assembly, { apply: true, log: () => {} });
  assert.equal(git(bare, "rev-parse", "main"), tuple.components[0].commit);
  assert.equal(git(join(root, "remotes", "assembly.git"), "rev-parse", "aerobeat-v1.2.3^{commit}"), tuple.assembly.commit);
});

test("freeze refuses a diverged main", () => {
  const other = join(root, "mid-other");
  execFileSync("git", ["clone", "-q", join(root, "remotes", "mid.git"), other]);
  writeFileSync(join(other, "x.txt"), "x");
  git(other, "add", ".");
  git(other, "commit", "-q", "-m", "elsewhere");
  git(other, "push", "-q", "origin", "main");
  writeFileSync(join(mid, "y.txt"), "y");
  git(mid, "add", ".");
  git(mid, "commit", "-q", "-m", "here");
  const tuple = buildTuple(assembly);
  const dry = freezeTuple(tuple, assembly, { log: () => {} });
  assert.equal(dry.ok, false);
  assert.throws(() => freezeTuple(tuple, assembly, { apply: true, log: () => {} }), /cannot fast-forward/u);
});

test("candidate creates release/<v> without checkout", () => {
  const head = git(assembly, "rev-parse", "HEAD~1");
  const result = createCandidate(assembly, "0.1.0", "HEAD~1", { log: () => {} });
  assert.deepEqual(result, { branch: "release/0.1.0", commit: head });
  assert.equal(git(assembly, "rev-parse", "release/0.1.0"), head);
  assert.equal(git(assembly, "rev-parse", "--abbrev-ref", "HEAD"), "main");
  assert.throws(() => createCandidate(assembly, "v1", "HEAD", { log: () => {} }));
});

test("notes combine human sections with the component table", () => {
  const human = "# 0.1.0\n\n## What's new\n\n- New menu\n\n## Known issues\n\n- Quest audio lag\n";
  assert.equal(section(human, "What's new"), "- New menu");
  const notes = buildNotes({ product: "0.1.0", assembly: { name: "@aerobeat/web-assembly", commit: "a".repeat(40) }, components: [{ name: "@t/leaf", version: "1.2.3", commit: "b".repeat(40) }] }, human);
  assert.match(notes, /^# AeroBeat 0\.1\.0/u);
  assert.match(notes, /## What's new\n\n- New menu/u);
  assert.match(notes, /\| @aerobeat\/web-assembly \| 0\.1\.0 \| `aaaaaaaaaaaa` \|/u);
  assert.match(notes, /\| @t\/leaf \| 1\.2\.3 \| `bbbbbbbbbbbb` \|/u);
  assert.match(notes, /## Known issues\n\n- Quest audio lag/u);
  assert.match(buildNotes({ product: "0.1.1", assembly: { name: "x", commit: "c".repeat(40) }, components: [] }, ""), /None known\./u);
});
