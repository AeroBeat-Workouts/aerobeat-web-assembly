// @ts-check
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { validateDependencyCheckout } from "../scripts/release/dependency-checkout.js";

/** @param {string} cwd @param {...string} args */
function git(cwd, ...args) {
  return execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

/** @param {(fixture: ReturnType<typeof createFixture>) => void} run */
function withFixture(run) {
  const root = mkdtempSync(join(tmpdir(), "aerobeat-frozen-gate-"));
  const previous = { ...process.env };
  try {
    Object.assign(process.env, {
      GIT_AUTHOR_NAME: "AeroBeat Fixture", GIT_AUTHOR_EMAIL: "fixture@invalid",
      GIT_COMMITTER_NAME: "AeroBeat Fixture", GIT_COMMITTER_EMAIL: "fixture@invalid",
      GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null", GIT_SSH_VARIANT: "simple"
    });
    delete process.env.AEROBEAT_FROZEN_RELEASE;
    run(createFixture(root));
  } finally {
    for (const key of Object.keys(process.env)) if (!(key in previous)) delete process.env[key];
    Object.assign(process.env, previous);
    rmSync(root, { recursive: true, force: true });
  }
}

/** @param {string} root */
function createFixture(root) {
  const producer = join(root, "producer");
  const repository = join(root, "checkout");
  const remote = join(root, "public.git");
  mkdirSync(producer);
  git(producer, "init", "-q", "-b", "main");
  /** @param {string} text */
  function commit(text) {
    writeFileSync(join(producer, "source.txt"), text);
    git(producer, "add", "source.txt");
    git(producer, "commit", "-qm", text);
    return git(producer, "rev-parse", "HEAD");
  }
  const base = commit("base");
  const pinned = commit("frozen");
  git(root, "clone", "-q", "--bare", producer, remote);
  git(root, "clone", "-q", "--no-local", remote, repository);
  const pin = { name: "@aerobeat/web-contracts", directory: "aerobeat-web-contracts", commit: pinned, tree: git(repository, "rev-parse", "HEAD^{tree}") };
  git(repository, "remote", "set-url", "origin", `git@github.com:AeroBeat-Workouts/${pin.directory}.git`);
  // Only transport is redirected: ls-remote/fetch use a real bare Git server,
  // while the gate still checks the actual canonical SSH origin string.
  const ssh = join(root, "ssh-fixture");
  writeFileSync(ssh, '#!/bin/sh\nexec git-upload-pack "$AEROBEAT_FIXTURE_REMOTE"\n', { mode: 0o700 });
  process.env.GIT_SSH_COMMAND = ssh;
  process.env.AEROBEAT_FIXTURE_REMOTE = remote;
  /** @param {string} tip */
  function publish(tip) { git(producer, "push", "-q", "--force", remote, `${tip}:refs/heads/main`); }
  function snapshot() {
    const fetchHead = join(repository, ".git", "FETCH_HEAD");
    return {
      head: git(repository, "rev-parse", "HEAD"), tree: git(repository, "rev-parse", "HEAD^{tree}"),
      refs: git(repository, "show-ref"), status: git(repository, "status", "--porcelain=v1", "--untracked-files=all"),
      fetchHead: existsSync(fetchHead) ? readFileSync(fetchHead, "utf8") : null
    };
  }
  return { root, producer, repository, pin, base, commit, publish, snapshot, ssh };
}

test("strict default and frozen mode both accept the exact public pin", () => withFixture(({ repository, pin }) => {
  validateDependencyCheckout(repository, pin);
  process.env.AEROBEAT_FROZEN_RELEASE = "1";
  validateDependencyCheckout(repository, pin);
}));

test("only explicit frozen mode accepts advanced public main; exact-tip fetch preserves checkout and refs", () => withFixture((f) => {
  const tip = f.commit("next release");
  f.publish(tip);
  const before = f.snapshot();
  for (const value of [undefined, "0", "true"]) {
    if (value === undefined) delete process.env.AEROBEAT_FROZEN_RELEASE;
    else process.env.AEROBEAT_FROZEN_RELEASE = value;
    assert.throws(() => validateDependencyCheckout(f.repository, f.pin), /current public main drifted/u);
  }
  const objectType = () => execFileSync("git", ["-C", f.repository, "cat-file", "--batch-check=%(objecttype)"], { input: `${tip}\n`, encoding: "utf8" }).trim();
  assert.equal(objectType(), `${tip} missing`);
  process.env.AEROBEAT_FROZEN_RELEASE = "1";
  validateDependencyCheckout(f.repository, f.pin);
  assert.equal(objectType(), "commit");
  assert.deepEqual(f.snapshot(), before);
  validateDependencyCheckout(f.repository, f.pin); // already-available tip
  assert.deepEqual(f.snapshot(), before);
}));

for (const kind of ["divergent", "unrelated", "rewound"]) {
  test(`frozen mode rejects ${kind} public main`, () => withFixture((f) => {
    if (kind === "unrelated") git(f.producer, "checkout", "-q", "--orphan", "unrelated");
    else git(f.producer, "checkout", "-q", "--detach", f.base);
    const tip = kind === "rewound" ? f.base : f.commit(kind);
    f.publish(tip);
    const before = f.snapshot();
    assert.throws(() => validateDependencyCheckout(f.repository, f.pin, true), /merge-base --is-ancestor/u);
    assert.deepEqual(f.snapshot(), before);
  }));
}

for (const frozen of [false, true]) {
  test(`exact HEAD/tree/cached main/status/origin checks remain mandatory (frozen=${frozen})`, () => withFixture((f) => {
    assert.throws(() => validateDependencyCheckout(f.repository, { ...f.pin, commit: f.base }, frozen), /commit drifted/u);
    assert.throws(() => validateDependencyCheckout(f.repository, { ...f.pin, tree: "0".repeat(40) }, frozen), /tree drifted/u);
    git(f.repository, "update-ref", "refs/remotes/origin/main", f.base);
    assert.throws(() => validateDependencyCheckout(f.repository, f.pin, frozen), /not synchronized with public main/u);
    git(f.repository, "update-ref", "refs/remotes/origin/main", f.pin.commit);
    writeFileSync(join(f.repository, "source.txt"), "dirty");
    assert.throws(() => validateDependencyCheckout(f.repository, f.pin, frozen), /worktree is dirty/u);
    git(f.repository, "checkout", "--", "source.txt");
    git(f.repository, "remote", "set-url", "origin", "git@github.com:Wrong/other.git");
    assert.throws(() => validateDependencyCheckout(f.repository, f.pin, frozen), /public origin drifted/u);
  }));
}

test("frozen mode fails closed on missing public main and Git transport errors", () => withFixture((f) => {
  git(join(f.root, "public.git"), "update-ref", "-d", "refs/heads/main");
  assert.throws(() => validateDependencyCheckout(f.repository, f.pin, true), /public main is missing or malformed/u);
  writeFileSync(f.ssh, "#!/bin/sh\nexit 42\n");
  assert.throws(() => validateDependencyCheckout(f.repository, f.pin, true), /ls-remote/u);
}));

test("frozen mode propagates exact-tip fetch failure", () => withFixture((f) => {
  f.publish(f.commit("new public tip"));
  // Allow ls-remote once, then make the actual fetch fail.
  process.env.AEROBEAT_FIXTURE_MARKER = join(f.root, "queried");
  writeFileSync(f.ssh, '#!/bin/sh\n[ ! -e "$AEROBEAT_FIXTURE_MARKER" ] || exit 42\ntouch "$AEROBEAT_FIXTURE_MARKER"\nexec git-upload-pack "$AEROBEAT_FIXTURE_REMOTE"\n');
  assert.throws(() => validateDependencyCheckout(f.repository, f.pin, true), /fetch --no-tags --no-write-fetch-head --refmap= origin/u);
}));
