// @ts-check
// Release tuple: the exact commit of the assembly and every linked sibling repo.
//   node scripts/release/tuple.js write --repo=<candidate> [--out=releases/<v>/tuple.json] [--allow-dirty]
//   node scripts/release/tuple.js verify --tuple=<file> [--repo=<candidate>]
//   node scripts/release/tuple.js freeze --tuple=<file> [--repo=<candidate>] [--apply]
//   node scripts/release/tuple.js candidate --version=<v> --from=<ref> [--repo=<assembly>] [--apply]
//   node scripts/release/tuple.js pin --tuple=<file> [--repo=<candidate>] [--apply]   (re-pin release-fingerprint.js to the tuple)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ASSEMBLY_NAME = "@aerobeat/web-assembly";
const LEDGER_LINE = " M .beads/interactions.jsonl";

/** @typedef {{ name: string, directory: string, version: string, commit: string, branch: string, dirty: boolean }} Component */
/** @typedef {{ name: string, commit: string, branch: string, dirty: boolean }} Assembly */
/** @typedef {{ schema: string, version: number, product: string, createdAt: string, assembly: Assembly, components: Component[] }} Tuple */
/** @typedef {{ name: string, path: string, commit: string, assembly: boolean, snapshot?: boolean }} RepoPin */

/** @param {string} cwd @param {string[]} args @returns {string} */
function git(cwd, ...args) {
  return execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

/** @param {string} cwd @param {string[]} args @returns {boolean} */
function gitOk(cwd, ...args) {
  try { execFileSync("git", ["-C", cwd, ...args], { stdio: "ignore" }); return true; } catch { return false; }
}

/** @param {string} path @returns {{ name: string, version: string, dependencies?: Record<string, string> }} */
function readPackage(path) {
  return JSON.parse(readFileSync(resolve(path, "package.json"), "utf8"));
}

/**
 * Dirty unless the worktree is clean or only the Beads ledger export changed.
 * @param {string} repo @param {string[]} [exclude] pathspecs to ignore
 */
export function isDirty(repo, exclude = []) {
  const pathspec = exclude.length ? ["--", ".", ...exclude.map((p) => `:(exclude)${p}`)] : [];
  const out = execFileSync("git", ["-C", repo, "status", "--porcelain=v1", "--untracked-files=all", ...pathspec], { encoding: "utf8" });
  const lines = out.split("\n").filter(Boolean);
  return !(lines.length === 0 || (lines.length === 1 && lines[0] === LEDGER_LINE));
}

/** @param {string} repo */
function branchOf(repo) { return git(repo, "rev-parse", "--abbrev-ref", "HEAD"); }

/**
 * Sibling package roots reached through `file:` dependencies, recursively.
 * @param {string} repo @returns {string[]}
 */
export function listLinkedPackages(repo) {
  /** @type {Set<string>} */
  const seen = new Set();
  /** @param {string} dir */
  const visit = (dir) => {
    for (const spec of Object.values(readPackage(dir).dependencies ?? {})) {
      if (typeof spec !== "string" || !spec.startsWith("file:")) continue;
      const target = resolve(dir, spec.slice(5));
      if (seen.has(target)) continue;
      seen.add(target);
      visit(target);
    }
  };
  visit(resolve(repo));
  return [...seen].sort();
}

/**
 * Build the tuple for a candidate checkout.
 * @param {string} repo
 * @returns {Tuple}
 */
export function buildTuple(repo) {
  const root = resolve(repo);
  const parent = dirname(root);
  const snapshotPins = supplierPins(root);
  const components = listLinkedPackages(root).map((dir) => {
    const pkg = readPackage(dir);
    // An archive has no .git: asking Git in it would record Assembly's HEAD.
    const staged = dirname(dir) === resolve(root, ".tmp/theme-snapshots");
    const pin = snapshotPins.get(pkg.name);
    if (staged && !pin) throw new Error(`Missing snapshot pin: ${pkg.name}`);
    if (pin && (staged || pkg.name.startsWith("@aerobeat/theme-"))) {
      const { directory, commit } = pin;
      const manifest = JSON.parse(git(resolve(parent, directory), "show", `${commit}:package.json`));
      if (manifest.name !== pkg.name) throw new Error(`Snapshot package mismatch: ${pkg.name}`);
      return { name: pkg.name, directory, version: manifest.version, commit, branch: "release-pin", dirty: false };
    }
    const top = git(dir, "rev-parse", "--show-toplevel");
    return { name: pkg.name, directory: relative(parent, dir), version: pkg.version, commit: git(top, "rev-parse", "HEAD"), branch: branchOf(top), dirty: isDirty(top) };
  });
  return {
    schema: "aerobeat/release_tuple",
    version: 1,
    product: readPackage(root).version,
    createdAt: new Date().toISOString(),
    assembly: { name: ASSEMBLY_NAME, commit: git(root, "rev-parse", "HEAD"), branch: branchOf(root), dirty: isDirty(root, ["releases"]) },
    components
  };
}

/** Read the candidate's pins, not those of the tooling checkout. @param {string} root */
function supplierPins(root) {
  /** @type {Map<string, {directory: string, commit: string}>} */
  const pins = new Map();
  const integration = resolve(root, "scripts/integration-suppliers.js");
  const fingerprint = resolve(root, "scripts/release-fingerprint.js");
  if (existsSync(integration)) {
    for (const [, name, commit] of readFileSync(integration, "utf8").matchAll(/"@aerobeat\/([^"]+)": "([0-9a-f]{40})"/gu)) {
      pins.set(`@aerobeat/${name}`, { directory: `aerobeat-${name}`, commit });
    }
  }
  if (existsSync(fingerprint)) {
    for (const [, name, directory, commit] of readFileSync(fingerprint, "utf8").matchAll(/name: "(@aerobeat\/[^"]+)", directory: "([^"]+)", commit: "([0-9a-f]{40})"/gu)) {
      pins.set(name, { directory, commit });
    }
  }
  return pins;
}

/** @param {string} file @returns {Tuple} */
export function readTuple(file) { return JSON.parse(readFileSync(file, "utf8")); }

/** @param {Tuple} tuple @param {string} repo @returns {RepoPin[]} */
function repoPins(tuple, repo) {
  const parent = dirname(resolve(repo));
  return [
    { name: tuple.assembly.name, path: resolve(repo), commit: tuple.assembly.commit, assembly: true },
    ...tuple.components.map((c) => ({ name: c.name, path: resolve(parent, c.directory), commit: c.commit, assembly: false, snapshot: c.branch === "release-pin" }))
  ];
}

/**
 * Compare checkouts with the tuple. Components must sit exactly on their commit;
 * the assembly may be ahead (the tuple itself is committed after it is written).
 * @param {Tuple} tuple @param {string} repo
 */
export function verifyTuple(tuple, repo) {
  const snapshots = supplierPins(repo);
  return repoPins(tuple, repo).map((pin) => {
    if (pin.snapshot && snapshots.get(pin.name)?.commit !== pin.commit) {
      return { name: pin.name, pinned: pin.commit, head: snapshots.get(pin.name)?.commit ?? "missing", ok: false, note: "snapshot pin drift" };
    }
    if (!existsSync(pin.path)) return { name: pin.name, pinned: pin.commit, head: "missing", ok: false, note: "missing checkout" };
    const head = git(pin.path, "rev-parse", "HEAD");
    if (pin.snapshot) { const has = gitOk(pin.path, "cat-file", "-e", `${pin.commit}^{commit}`); return { name: pin.name, pinned: pin.commit, head, ok: has, note: has ? "ok (built from its release-pin snapshot)" : "pinned commit missing" }; }
    const dirty = isDirty(pin.path, pin.assembly ? ["releases"] : []);
    const onCommit = pin.assembly ? gitOk(pin.path, "merge-base", "--is-ancestor", pin.commit, head) : head === pin.commit;
    const note = !onCommit ? "commit drift" : dirty ? "dirty" : "ok";
    return { name: pin.name, pinned: pin.commit, head, ok: onCommit && !dirty, note };
  });
}

/**
 * Show (and with apply, perform) the fast-forward of each repo's origin/main to its pinned commit.
 * Never forces. With apply, refuses everything if any repo cannot fast-forward.
 * @param {Tuple} tuple @param {string} repo @param {{ apply?: boolean, log?: (line: string) => void }} [options]
 */
export function freezeTuple(tuple, repo, { apply = false, log = console.log } = {}) {
  const rows = repoPins(tuple, repo).map((pin) => {
    git(pin.path, "fetch", "--quiet", "origin");
    const main = gitOk(pin.path, "rev-parse", "--verify", "--quiet", "origin/main") ? git(pin.path, "rev-parse", "origin/main") : "";
    const state = main === pin.commit ? "up-to-date"
      : !main || gitOk(pin.path, "merge-base", "--is-ancestor", main, pin.commit) ? "fast-forward" : "diverged";
    return { ...pin, state };
  });
  for (const row of rows) log(`${row.state.padEnd(12)} ${row.name.padEnd(36)} ${row.commit.slice(0, 12)}`);
  const tag = `aerobeat-v${tuple.product}`;
  const pushes = rows.filter((row) => row.state === "fast-forward");
  if (!apply) {
    for (const row of pushes) log(`would run: git -C ${row.path} push origin ${row.commit}:refs/heads/main`);
    log(`would run: git -C ${resolve(repo)} tag ${tag} ${tuple.assembly.commit} && git push origin ${tag}`);
    return { ok: rows.every((row) => row.state !== "diverged"), rows };
  }
  if (rows.some((row) => row.state === "diverged")) throw new Error("Refusing to freeze: some origin/main cannot fast-forward to its pinned commit");
  for (const row of pushes) git(row.path, "push", "--quiet", "origin", `${row.commit}:refs/heads/main`);
  if (!gitOk(repo, "rev-parse", "--verify", "--quiet", `refs/tags/${tag}`)) git(repo, "tag", tag, tuple.assembly.commit);
  git(repo, "push", "--quiet", "origin", `refs/tags/${tag}`);
  log(`froze ${pushes.length} repo(s); tagged ${tag}`);
  return { ok: true, rows };
}

/**
 * Create the local candidate branch release/<version> at ref (no checkout); push with apply.
 * @param {string} repo @param {string} version @param {string} from @param {{ apply?: boolean, log?: (line: string) => void }} [options]
 */
export function createCandidate(repo, version, from, { apply = false, log = console.log } = {}) {
  if (!/^\d+\.\d+\.\d+$/u.test(version)) throw new Error(`Not a semver version: ${version}`);
  const branch = `release/${version}`;
  const commit = git(repo, "rev-parse", `${from}^{commit}`);
  if (gitOk(repo, "rev-parse", "--verify", "--quiet", `refs/heads/${branch}`)) log(`${branch} already exists at ${git(repo, "rev-parse", branch)}`);
  else { git(repo, "branch", branch, commit); log(`created ${branch} at ${commit}`); }
  if (apply) { git(repo, "push", "--quiet", "-u", "origin", branch); log(`pushed ${branch}`); }
  else log(`would run: git -C ${resolve(repo)} push -u origin ${branch}`);
  return { branch, commit };
}

/**
 * Re-pin `releaseDependencyPins` in the candidate's scripts/release-fingerprint.js to the tuple's
 * commits (and their trees), so the existing provenance checks pass on exactly the frozen tuple.
 * @param {{components: {name: string, directory: string, commit: string}[]}} tuple
 * @param {string} repo candidate checkout
 * @param {{apply?: boolean, log?: (line: string) => void}} [options]
 * @returns {boolean} false when a pinned package is missing from the tuple
 */
export function pinFingerprint(tuple, repo, { apply = false, log = console.log } = {}) {
  const file = resolve(repo, "scripts", "release-fingerprint.js");
  let source = readFileSync(file, "utf8"); let ok = true;
  source = source.replace(/Object\.freeze\(\{ name: "([^"]+)", directory: "([^"]+)", commit: "([0-9a-f]{40})", tree: "([0-9a-f]{40})" \}\)/gu, (line, name, directory, commit) => {
    const pin = tuple.components.find((c) => c.name === name);
    if (!pin) { log(`FAIL ${name}: not in the tuple`); ok = false; return line; }
    const tree = git(resolve(repo, "..", directory), "rev-parse", `${pin.commit}^{tree}`);
    if (pin.commit !== commit) log(`${name}: ${commit.slice(0, 12)} -> ${pin.commit.slice(0, 12)}`);
    return `Object.freeze({ name: "${name}", directory: "${directory}", commit: "${pin.commit}", tree: "${tree}" })`;
  });
  if (apply && ok) { writeFileSync(file, source); log(`rewrote ${file}`); } else if (ok) log("dry run (add --apply to rewrite)");
  return ok;
}

/** @param {string[]} argv */
function parseArgs(argv) {
  /** @type {Record<string, string | boolean>} */
  const options = {};
  for (const arg of argv) {
    const match = /^--([^=]+)(?:=(.*))?$/u.exec(arg);
    if (match) options[match[1]] = match[2] ?? true;
  }
  return options;
}

/** @param {Record<string, string | boolean>} options @param {string} key */
function need(options, key) {
  const value = options[key];
  if (typeof value !== "string" || !value) throw new Error(`--${key}=<value> is required`);
  return value;
}

/** @param {string[]} argv @returns {number} exit code */
export function main(argv) {
  const [command, ...rest] = argv;
  const options = parseArgs(rest);
  const repo = resolve(typeof options.repo === "string" ? options.repo : process.cwd());
  if (command === "write") {
    const tuple = buildTuple(repo);
    const dirty = [tuple.assembly, ...tuple.components].filter((c) => c.dirty);
    for (const c of dirty) console.error(`dirty: ${c.name}`);
    if (dirty.length && !options["allow-dirty"]) { console.error("Refusing to write a tuple with dirty repos (use --allow-dirty for a draft)"); return 1; }
    const out = resolve(typeof options.out === "string" ? options.out : resolve(repo, "releases", tuple.product, "tuple.json"));
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, `${JSON.stringify(tuple, null, 2)}\n`);
    console.log(`wrote ${out} (${tuple.components.length} components)`);
    return 0;
  }
  if (command === "verify") {
    const rows = verifyTuple(readTuple(need(options, "tuple")), repo);
    for (const row of rows) console.log(`${row.ok ? "ok   " : "FAIL "} ${row.name.padEnd(36)} pinned ${row.pinned.slice(0, 12)} head ${row.head.slice(0, 12)} ${row.note}`);
    return rows.every((row) => row.ok) ? 0 : 1;
  }
  if (command === "freeze") return freezeTuple(readTuple(need(options, "tuple")), repo, { apply: options.apply === true }).ok ? 0 : 1;
  if (command === "pin") return pinFingerprint(readTuple(need(options, "tuple")), repo, { apply: options.apply === true }) ? 0 : 1;
  if (command === "candidate") {
    createCandidate(repo, need(options, "version"), need(options, "from"), { apply: options.apply === true });
    return 0;
  }
  console.error("usage: tuple.js <write|verify|freeze|candidate> [options] (see header of scripts/release/tuple.js)");
  return 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (error) { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }
}
