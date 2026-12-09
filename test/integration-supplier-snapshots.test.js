// @ts-check
// Integration build consumes every linked supplier at its approved commit (git archive snapshot),
// never a live sibling HEAD, and its build stamp/source map report exactly those commits.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const approved = {
  "@aerobeat/theme-frutiger-aero": "8e61577", "@aerobeat/theme-frutiger-aqua": "276a1ef",
  "@aerobeat/theme-new-years": "faa643b", "@aerobeat/theme-winter-holidays": "38ea106",
  "@aerobeat/web-api": "3789129", "@aerobeat/web-audio": "3a90cbc", "@aerobeat/web-content": "e4f42d7",
  "@aerobeat/web-content-authoring": "91bedbc", "@aerobeat/web-contracts": "5b6e536", "@aerobeat/web-cv": "c76057d",
  "@aerobeat/web-gameplay": "d8b8600", "@aerobeat/web-hash": "60de87b", "@aerobeat/web-input": "d030218",
  "@aerobeat/web-renderer": "730dde4", "@aerobeat/web-style": "c6f11dc", "@aerobeat/web-ui": "e4f9bcb",
  "@aerobeat/web-vendor-beatsaver": "86f9883", "@aerobeat/web-vendor-cognito": "5730d85",
  "@aerobeat/web-vendor-mediapipe": "8514747", "@aerobeat/web-video": "eb48431"
};

// The two seasonal themes are taken from their published commits/trees, never the owners' worktrees.
const publishedThemes = {
  "@aerobeat/theme-new-years": { id: "new-years", tree: "365aab194228077525293106cb5689fa15f0bb67", sky: ["assets/sky/new-years-360-4k.webp", 327672], fonts: ["fonts/aqua-sans-regular.otf", "fonts/aqua-sans-bold.otf"] },
  "@aerobeat/theme-winter-holidays": { id: "winter-holidays", tree: "2bc017d69c6db0a08749a90c74390ef1f006b836", sky: ["assets/sky/winter-holidays-360-4k.webp", 258424], fonts: ["fonts/selawk.woff2", "fonts/selawksb.woff2", "fonts/selawkb.woff2"] }
};

test("seasonal themes: normal default import is a MenuTheme v2 whose real sky and fonts exist in the snapshot", async () => {
  for (const [name, expected] of Object.entries(publishedThemes)) {
    const theme = (await import(name)).default;
    assert.equal(theme.id, expected.id);
    const { menuThemeProblems } = await import("@aerobeat/web-contracts/menu-theme-contracts");
    assert.deepEqual(menuThemeProblems(theme), [], `${name} passes the MenuTheme contract`);
    const path = fileURLToPath(new URL("..", import.meta.resolve(name)));
    assert.equal(readFileSync(`${path}/${expected.sky[0]}`).byteLength, expected.sky[1], `${name} sky`);
    for (const font of expected.fonts) assert.ok(readFileSync(`${path}/${font}`).byteLength > 10000, `${name} ${font}`);
    assert.equal(JSON.parse(readFileSync(`${path}/theme.json`, "utf8")).id, expected.id, `${name} theme.json`);
  }
});

test("all 20 integration suppliers resolve to approved snapshots with matching stamp", async () => {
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
    assert.equal(realpathSync(fileURLToPath(import.meta.resolve(name))), realpathSync(entry.replacement), `${name} normal Node imports and the build must consume the same approved snapshot`);
    const sibling = realpathSync(`${root}../aerobeat-${name.slice("@aerobeat/".length)}`);
    if (publishedThemes[name]) assert.equal(execFileSync("git", ["-C", sibling, "rev-parse", `${short}^{tree}`], { encoding: "utf8" }).trim(), publishedThemes[name].tree, `${name} published tree`);
    // Snapshot content equals the approved commit: every tracked file of that commit, byte for byte.
    for (const line of execFileSync("git", ["-C", sibling, "ls-tree", "-r", short], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).split("\n").filter(Boolean)) {
      const [meta, file] = line.split("\t"); const blob = meta.split(" ")[2];
      if (meta.split(" ")[1] !== "blob" || !/^(src\/|assets\/|fonts\/|theme\.json$|package\.json$)/u.test(file)) continue;
      const bytes = execFileSync("git", ["-C", sibling, "cat-file", "blob", blob], { maxBuffer: 256 * 1024 * 1024 });
      assert.ok(readFileSync(`${path}/${file}`).equals(bytes), `${name} ${file} differs from ${short}`);
    }
  }
});
