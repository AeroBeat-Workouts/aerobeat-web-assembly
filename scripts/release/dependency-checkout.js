// @ts-check
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { validateReleaseDependencyStatus } from "../release-fingerprint.js";

/**
 * Validate the exact frozen checkout, allowing public main to advance only by opt-in.
 * @param {string} repository
 * @param {{ name: string, directory: string, commit: string, tree: string }} pin
 * @param {boolean} [frozenRelease]
 */
export function validateDependencyCheckout(repository, pin, frozenRelease = process.env.AEROBEAT_FROZEN_RELEASE === "1") {
  assert.equal(git(repository, "rev-parse", "HEAD"), pin.commit, `${pin.name} commit drifted`);
  assert.equal(git(repository, "rev-parse", "HEAD^{tree}"), pin.tree, `${pin.name} tree drifted`);
  assert.equal(git(repository, "rev-parse", "origin/main"), pin.commit, `${pin.name} is not synchronized with public main`);
  const publicTip = git(repository, "ls-remote", "origin", "refs/heads/main").split("\t")[0];
  if (!frozenRelease) {
    assert.equal(publicTip, pin.commit, `${pin.name} current public main drifted`);
  } else {
    assert.match(publicTip, /^[0-9a-f]{40}$/u, `${pin.name} current public main is missing or malformed`);
    // Batch-check reports missing objects without hiding a failed Git command.
    const objectType = execFileSync("git", ["-C", repository, "cat-file", "--batch-check=%(objecttype)"], { input: `${publicTip}\n`, encoding: "utf8" }).trim();
    if (objectType === `${publicTip} missing`) {
      // Fetch only the observed tip; never update origin/main or FETCH_HEAD.
      git(repository, "fetch", "--no-tags", "--no-write-fetch-head", "--refmap=", "origin", publicTip);
    } else {
      assert.equal(objectType, "commit", `${pin.name} public main must be a commit`);
    }
    git(repository, "merge-base", "--is-ancestor", pin.commit, publicTip);
  }
  validateReleaseDependencyStatus(gitRaw(repository, "status", "--porcelain=v1", "-z", "--untracked-files=all"), pin.name);
  assert.equal(git(repository, "remote", "get-url", "origin"), `git@github.com:AeroBeat-Workouts/${pin.directory}.git`, `${pin.name} public origin drifted`);
}

/** @param {string} repository @param {...string} args */
function git(repository, ...args) { return gitRaw(repository, ...args).trim(); }

/** @param {string} repository @param {...string} args */
function gitRaw(repository, ...args) { return execFileSync("git", ["-C", repository, ...args], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }); }
