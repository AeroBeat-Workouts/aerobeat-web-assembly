// @ts-check
// Product version helpers. The product version lives in package.json (semver).
//   node scripts/release/version.js bump <major|minor|patch>
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** @typedef {{ name: string, version: string, commit: string }} Component */
/** @typedef {{ components: Component[] }} TupleLike */

/** @param {string} [repoDir] @returns {string} */
export function readVersion(repoDir = process.cwd()) {
  return JSON.parse(readFileSync(resolve(repoDir, "package.json"), "utf8")).version;
}

/**
 * @param {string} version
 * @param {"major"|"minor"|"patch"} part
 * @returns {string}
 */
export function bumpVersion(version, part) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/u.exec(version);
  if (!match) throw new Error(`Not a semver version: ${version}`);
  const [major, minor, patch] = match.slice(1).map(Number);
  if (part === "major") return `${major + 1}.0.0`;
  if (part === "minor") return `${major}.${minor + 1}.0`;
  if (part === "patch") return `${major}.${minor}.${patch + 1}`;
  throw new Error(`Unknown bump: ${part}`);
}

/** Set the version in package.json and package-lock.json. @param {string} repoDir @param {string} version */
export function setVersion(repoDir, version) {
  const packagePath = resolve(repoDir, "package.json");
  const pkg = JSON.parse(readFileSync(packagePath, "utf8"));
  pkg.version = version;
  writeFileSync(packagePath, `${JSON.stringify(pkg, null, 2)}\n`);
  const lockPath = resolve(repoDir, "package-lock.json");
  const lock = JSON.parse(readFileSync(lockPath, "utf8"));
  lock.version = version;
  if (lock.packages?.[""]) lock.packages[""].version = version;
  writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
}

/**
 * Write `<buildDir>/version.json`, the file the live site serves for version checks.
 * @param {string} buildDir
 * @param {{ version: string, commit: string, tuple?: TupleLike | null }} info
 */
export function writeVersionFile(buildDir, { version, commit, tuple = null }) {
  const data = {
    schema: "aerobeat/release_version",
    version: 1,
    product: version,
    commit,
    builtAt: new Date().toISOString(),
    components: (tuple?.components ?? []).map(({ name, version: v, commit: c }) => ({ name, version: v, commit: c }))
  };
  const path = resolve(buildDir, "version.json");
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
  return path;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, part] = process.argv.slice(2);
  if (command !== "bump" || !["major", "minor", "patch"].includes(part ?? "")) {
    console.error("usage: node scripts/release/version.js bump <major|minor|patch>");
    process.exit(2);
  }
  const next = bumpVersion(readVersion(), /** @type {"major"|"minor"|"patch"} */ (part));
  setVersion(process.cwd(), next);
  console.log(next);
}
