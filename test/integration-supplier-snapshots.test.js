// Integration build consumes every linked supplier at its approved 0.1.3 commit (git archive snapshot),
// never a live sibling HEAD, and its build stamp/source map report exactly those commits.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const approved = {
  "@aerobeat/theme-frutiger-aero": "6d13c3a", "@aerobeat/theme-frutiger-aqua": "ad53b0e",
  "@aerobeat/web-api": "3789129", "@aerobeat/web-audio": "0038445", "@aerobeat/web-content": "8401eca",
  "@aerobeat/web-content-authoring": "8f34567", "@aerobeat/web-contracts": "5b6e536", "@aerobeat/web-cv": "c76057d",
  "@aerobeat/web-gameplay": "10b294c", "@aerobeat/web-hash": "60de87b", "@aerobeat/web-input": "77f52d3",
  "@aerobeat/web-renderer": "445e1d1", "@aerobeat/web-style": "c6f11dc", "@aerobeat/web-ui": "3622204",
  "@aerobeat/web-vendor-beatsaver": "86f9883", "@aerobeat/web-vendor-cognito": "5730d85",
  "@aerobeat/web-vendor-mediapipe": "8514747", "@aerobeat/web-video": "eb48431"
};

test("all 18 integration suppliers resolve to approved snapshots with matching stamp", async () => {
  const { default: config, integrationSources } = await import("../vite.integration.config.js");
  const { "@aerobeat/web-assembly": assembly, ...suppliers } = integrationSources;
  assert.match(assembly, /^[0-9a-f]{7,}\+?$/u);
  assert.deepEqual(suppliers, approved);
  const fingerprint = createHash("sha256").update(JSON.stringify(integrationSources)).digest("hex");
  assert.equal(config.define.__AEROBEAT_BUILD_STAMP__, JSON.stringify(`integration:${fingerprint}`));
  assert.equal(config.define.__AEROBEAT_INTEGRATION_SOURCES__, JSON.stringify(integrationSources));

  const snapshots = realpathSync(`${root}.tmp/theme-snapshots`);
  for (const [name, short] of Object.entries(approved)) {
    const entry = config.resolve.alias.find((alias) => alias.find instanceof RegExp && alias.find.test(name) && !alias.find.test(`${name}/x`));
    assert.ok(entry, `${name} has a root alias`);
    const path = entry.replacement.replace(/\/src\/index\.js$/u, "");
    assert.ok(path.startsWith(`${snapshots}/`), `${name} aliases a snapshot, not a live sibling: ${path}`);
    const sibling = realpathSync(`${root}../aerobeat-${name.slice("@aerobeat/".length)}`);
    // Snapshot content equals the approved commit: every tracked file of that commit, byte for byte.
    for (const line of execFileSync("git", ["-C", sibling, "ls-tree", "-r", short], { encoding: "utf8" }).split("\n").filter(Boolean)) {
      const [meta, file] = line.split("\t"); const blob = meta.split(" ")[2];
      if (meta.split(" ")[1] !== "blob" || !/^(src\/|package\.json$)/u.test(file)) continue;
      const bytes = execFileSync("git", ["-C", sibling, "cat-file", "blob", blob]);
      assert.ok(readFileSync(`${path}/${file}`).equals(bytes), `${name} ${file} differs from ${short}`);
    }
  }
});
