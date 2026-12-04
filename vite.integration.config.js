// Integration build (branch menu-integration): integration.html = the shared menu in front of the
// real game. Same packages, owned assets and MediaPipe files as the friend game, plus the two menu
// theme packages. Relative base, so the build runs from any folder (for example /review/integration/).
// Every owned asset is hash-checked as in the friend game; unlike the signed friend game it does not
// require clean sibling trees, because it is a review build of a branch.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { environmentAssetFiles } from "./src/environment-asset-catalog.js";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, symlinkSync } from "node:fs";
import { releaseDependencyPins } from "./scripts/release-fingerprint.js";

const root = new URL("./", import.meta.url);
const rootPath = realpathSync(fileURLToPath(root));
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
// The four integration-only suppliers outside the friend-game release pins, at their approved 0.1.3 commits.
const integrationOnlyCommits = Object.freeze({
  "@aerobeat/web-cv": "c76057d2fd252e81ba46576cc912624cab8c4791",
  "@aerobeat/web-style": "c6f11dc24257c83153b994c7edfa8162df6f39e3",
  "@aerobeat/web-vendor-mediapipe": "8514747d20803606df862264a23bbb93794e3a53",
  "@aerobeat/web-video": "eb48431914d24daed1a9e856c1896d21c28cc33d"
});
const packages = Object.entries(pkg.dependencies ?? {}).filter(([, spec]) => typeof spec === "string" && spec.startsWith("file:")).map(([name, spec]) => {
  const sibling = realpathSync(fileURLToPath(new URL(`${spec.slice(5)}/`, root)));
  // Every supplier is consumed at its approved commit (a git archive snapshot), never from a live
  // sibling HEAD. A stale or newer sibling can bundle successfully but change behaviour.
  const commit = releaseDependencyPins.find((p) => p.name === name)?.commit ?? integrationOnlyCommits[name];
  if (!commit) throw new Error(`Integration supplier has no approved commit: ${name}`);
  const snapshot = fileURLToPath(new URL(`.tmp/theme-snapshots/${sibling.split("/").pop()}/`, root));
  rmSync(snapshot, { recursive: true, force: true }); mkdirSync(snapshot, { recursive: true });
  execFileSync("sh", ["-c", `git -C "$1" archive "$2" | tar -x -C "$3"`, "sh", sibling, commit, snapshot]);
  // Third-party packages (playcanvas, fflate, @mediapipe/tasks-vision) come from the sibling's install.
  if (existsSync(`${sibling}/node_modules`)) symlinkSync(`${sibling}/node_modules`, `${snapshot}/node_modules`, "dir");
  const path = realpathSync(snapshot);
  const owned = JSON.parse(readFileSync(`${path}/package.json`, "utf8"));
  if (owned.name !== name) throw new Error(`Integration package ownership drift: ${name}`);
  return { name, path, commit, exports: owned.exports ?? {} };
});
const aliases = packages.flatMap(({ name, path, exports: exported }) => {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  return [
    ...Object.entries(exported).filter(([key, target]) => key.startsWith("./") && typeof target === "string")
      .map(([key, target]) => ({ find: `${name}/${key.slice(2)}`, replacement: `${path}/${target.replace(/^\.\//u, "")}` })),
    { find: new RegExp(`^${escaped}/(.+)$`, "u"), replacement: `${path}/src/$1.js` },
    { find: new RegExp(`^${escaped}$`, "u"), replacement: `${path}/src/index.js` }
  ];
});

const gameplayRoot = new URL("../aerobeat-web-renderer/assets/gameplay/0.0.13/", root);
const inventoryBytes = readFileSync(new URL("inventory.v1.json", gameplayRoot));
if (sha256(inventoryBytes) !== "77e90badd35b8e21460045f05ab669d624bd6249b1b248609f32778b48660123") throw new Error("Integration gameplay inventory drift");
const inventory = JSON.parse(inventoryBytes);
function checked(url, bytes, digest) {
  const content = readFileSync(url);
  if (content.byteLength !== bytes || sha256(content) !== digest) throw new Error(`Integration asset drift: ${url.pathname}`);
  return content;
}
const favicon = readFileSync(new URL("assets/favicon/favicon.ico", root));
if (sha256(favicon) !== "5e8ac126cbef7a8a82b00b86c91ea656b61ea34d2afb1bd445c3edfe594ddc65") throw new Error("Integration favicon drift");
const mediaRoot = new URL("../aerobeat-web-vendor-mediapipe/node_modules/@mediapipe/tasks-vision/", root);
const mediaFiles = [
  ["assets/mediapipe/pose_landmarker_lite.task", new URL("../aerobeat-vendor-mediapipe-python/models/pose_landmarker_lite.task", root)],
  ["assets/mediapipe/vision_bundle.js", new URL("vision_bundle.js", mediaRoot)],
  ...readdirSync(new URL("wasm/", mediaRoot)).sort().map((name) => [`assets/mediapipe/wasm/${name}`, new URL(`wasm/${name}`, mediaRoot)])
];
const mediaDigest = sha256(Buffer.from(mediaFiles.map(([name, url]) => { const c = readFileSync(url); return `${name}\t${c.byteLength}\t${sha256(c)}\n`; }).join("")));
if (mediaFiles.length !== 8 || mediaDigest !== "73dce3877d951dff100ed46655b82143d6644b1e1308164b8feab48dda0fee9b") throw new Error("Integration MediaPipe inventory drift");
const assets = [
  ...inventory.payload.map((entry) => [`assets/gameplay/0.0.13/${entry.path}`, checked(new URL(entry.path, gameplayRoot), entry.bytes, entry.sha256)]),
  ...environmentAssetFiles.map((entry) => [entry.path, checked(new URL(entry.path, root), entry.bytes, entry.sha256)]),
  ["favicon.ico", favicon], ...mediaFiles.map(([name, url]) => [name, readFileSync(url)])
];
// Build stamp: the commit of this branch and of every linked package (dirty trees marked "+").
const commitOf = (path) => { const git = (...a) => execFileSync("git", ["-C", path, ...a], { encoding: "utf8" }).trim(); return git("rev-parse", "--short", "HEAD") + (git("status", "--porcelain", "--untracked-files=no") ? "+" : ""); };
const sources = Object.fromEntries([[pkg.name, commitOf(rootPath)], ...packages.map(({ name, commit }) => [name, commit.slice(0, 7)])]);
// Menu theme files: a theme loads them with new URL("../" + path, import.meta.url), which from the
// bundle (assets/*.js) is <base>/assets/... and <base>/fonts/...; emit each theme's committed asset
// and font files at those paths. Names must not collide (themes, game assets).
const themeFiles = new Map();
for (const { name, path } of packages.filter(({ name }) => name.startsWith("@aerobeat/theme-"))) {
  const tracked = execFileSync("sh", ["-c", "cd \"$1\" && find assets fonts -type f | sort", "sh", path], { encoding: "utf8" }).split("\n").filter(Boolean);
  for (const file of tracked) {
    // Docs and unused card sets (integration.html sets aerobeat-cards=off) stay out. PNGs ship: a theme
    // may load one at runtime (frutiger-aero 0.3+ assets/train/train.png).
    // Both suppliers own this metadata-only picker file. Emit each below at its
    // existing catalog-specific URL instead of flattening two different previews.
    if (/\.md$/u.test(file) || file.includes("/cards") || file === "assets/preview.jpg") continue;
    if (themeFiles.has(file) || assets.some(([n]) => n === file)) throw new Error(`Integration asset name clash: ${file} (${name})`);
    themeFiles.set(file, readFileSync(`${path}/${file}`));
  }
}
assets.push(...themeFiles);
// Pinned suppliers' picker images use the existing catalog URLs: theme-previews/<id>.jpg.
for (const entry of JSON.parse(readFileSync(new URL("src/integration/theme-catalog.json", root), "utf8")).themes) {
  if (assets.some(([n]) => n === entry.previewUrl)) throw new Error(`Integration asset name clash: ${entry.previewUrl}`);
  const supplier = packages.find(({ name }) => name === `@aerobeat/theme-${entry.id}`);
  if (!supplier) throw new Error(`Integration preview has no theme supplier: ${entry.id}`);
  assets.push([entry.previewUrl, readFileSync(`${supplier.path}/assets/preview.jpg`)]);
}
const fingerprint = sha256(Buffer.from(JSON.stringify(sources)));
export const integrationSources = sources;

export default {
  base: "./",
  define: {
    __AEROBEAT_BUILD_STAMP__: JSON.stringify(`integration:${fingerprint}`),
    __AEROBEAT_CACHE_BUST__: JSON.stringify(`${pkg.version}-${fingerprint.slice(0, 16)}`),
    __AEROBEAT_PACKAGE_VERSION__: JSON.stringify(pkg.version),
    __AEROBEAT_INTEGRATION_SOURCES__: JSON.stringify(sources),
    __AEROBEAT_PAGE_MEDIAPIPE__: "true"
  },
  resolve: { alias: aliases, preserveSymlinks: false },
  optimizeDeps: { exclude: packages.map(({ name }) => name) },
  plugins: [{
    name: "integration-owned-assets", apply: "build",
    buildStart() { for (const [fileName, source] of assets) this.emitFile({ type: "asset", fileName, source }); }
  }],
  server: { host: "127.0.0.1", port: 5210, strictPort: true, fs: { strict: true, allow: [rootPath, ...packages.map(({ path }) => path)] } },
  build: { outDir: "dist-integration", emptyOutDir: true, assetsInlineLimit: 0, target: "es2022", rollupOptions: { input: { integration: fileURLToPath(new URL("integration.html", root)) } } }
};
