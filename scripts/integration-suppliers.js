// @ts-check
// Shared normal integration supplier staging: the build and Node dependencies
// consume the same Git-archive snapshots, never another owner's working tree.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { releaseDependencyPins } from "./release-fingerprint.js";

// The integration suppliers outside the friend-game release pin list (four SDKs
// plus the two seasonal menu themes, at their published commits).
export const integrationOnlyCommits = Object.freeze({
  "@aerobeat/theme-new-years": "faa643b33fb39c7ddefa965867cdb20cbdbf4a8c",
  "@aerobeat/theme-winter-holidays": "38ea10631a933ad74cfdc9d3ccc0ef348b4f2e22",
  "@aerobeat/web-cv": "c76057d2fd252e81ba46576cc912624cab8c4791",
  "@aerobeat/web-style": "c6f11dc24257c83153b994c7edfa8162df6f39e3",
  "@aerobeat/web-vendor-mediapipe": "8514747d20803606df862264a23bbb93794e3a53",
  "@aerobeat/web-video": "eb48431914d24daed1a9e856c1896d21c28cc33d"
});

/** Stage the existing integration snapshot set from its approved commits. @param {string} [root] */
export function prepareIntegrationSuppliers(root = process.cwd()) {
  const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
  return Object.entries(pkg.dependencies ?? {}).filter(([, spec]) => typeof spec === "string" && spec.startsWith("file:")).map(([name, spec]) => {
    const pin = releaseDependencyPins.find((entry) => entry.name === name);
    const commit = pin?.commit ?? integrationOnlyCommits[name];
    if (!commit) throw new Error(`Integration supplier has no approved commit: ${name}`);
    // The pin names the canonical Git object store, even when npm consumes the
    // owned snapshot rather than linking its source worktree.
    const directory = pin?.directory ?? `aerobeat-${name.slice("@aerobeat/".length)}`;
    const sibling = realpathSync(resolve(root, "..", directory));
    const snapshot = resolve(root, ".tmp/theme-snapshots", directory);
    rmSync(snapshot, { recursive: true, force: true });
    mkdirSync(snapshot, { recursive: true });
    execFileSync("bash", ["-o", "pipefail", "-c", 'git -C "$1" archive "$2" | tar -x -C "$3"', "bash", sibling, commit, snapshot]);
    // Keep the existing live-install third-party lookup for canonical file links.
    // Snapshot file dependencies instead use npm's normal owned dependency tree.
    if (!String(spec).startsWith("file:.tmp/theme-snapshots/") && existsSync(`${sibling}/node_modules`)) symlinkSync(`${sibling}/node_modules`, `${snapshot}/node_modules`, "dir");
    const path = realpathSync(snapshot);
    const owned = JSON.parse(readFileSync(`${path}/package.json`, "utf8"));
    if (owned.name !== name) throw new Error(`Integration package ownership drift: ${name}`);
    return { name, path, commit, exports: owned.exports ?? {} };
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) prepareIntegrationSuppliers();
