// Integration build (branch menu-integration): integration.html = the shared menu in front of the
// real game. Same packages, owned assets and MediaPipe files as the friend game, plus the two menu
// theme packages. Relative base, so the build runs from any folder (for example /review/integration/).
// Every owned asset is hash-checked as in the friend game; unlike the signed friend game it does not
// require clean sibling trees, because it is a review build of a branch.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { extname } from "node:path";
import { environmentAssetFiles } from "./src/environment-asset-catalog.js";
import { collectRendererBuildAssets } from "./scripts/renderer-build-assets.js";
import { execFileSync } from "node:child_process";
import { writeOfflineFiles } from "./scripts/offline-files.js";
import { prepareIntegrationSuppliers } from "./scripts/integration-suppliers.js";

const root = new URL("./", import.meta.url);
const rootPath = realpathSync(fileURLToPath(root));
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
const packages = prepareIntegrationSuppliers(rootPath);
const aliases = packages.flatMap(({ name, path, exports: exported }) => {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  return [
    ...Object.entries(exported).filter(([key, target]) => key.startsWith("./") && typeof target === "string")
      .map(([key, target]) => ({ find: `${name}/${key.slice(2)}`, replacement: `${path}/${target.replace(/^\.\//u, "")}` })),
    { find: new RegExp(`^${escaped}/(.+)$`, "u"), replacement: `${path}/src/$1.js` },
    { find: new RegExp(`^${escaped}$`, "u"), replacement: `${path}/src/index.js` }
  ];
});

const rendererPackage = packages.find(({ name }) => name === "@aerobeat/web-renderer");
if (!rendererPackage) throw new Error("Integration gameplay assets have no pinned renderer supplier");
const gameplayAssets = collectRendererBuildAssets(rendererPackage.path, { includeMetadata: true });
function checked(url, bytes, digest) {
  const content = readFileSync(url);
  if (content.byteLength !== bytes || sha256(content) !== digest) throw new Error(`Integration asset drift: ${url.pathname}`);
  return content;
}
const favicon = readFileSync(new URL("assets/favicon/favicon.ico", root));
if (sha256(favicon) !== "4039dd3d798052f234da1bb1005c6f5a749f5855940d8fc0553df1bc8cf13431") throw new Error("Integration favicon drift");
const mediaRoot = new URL("../aerobeat-web-vendor-mediapipe/node_modules/@mediapipe/tasks-vision/", root);
const mediaFiles = [
  ["assets/mediapipe/pose_landmarker_lite.task", new URL("../aerobeat-vendor-mediapipe-python/models/pose_landmarker_lite.task", root)],
  ["assets/mediapipe/vision_bundle.js", new URL("vision_bundle.js", mediaRoot)],
  ...readdirSync(new URL("wasm/", mediaRoot)).sort().map((name) => [`assets/mediapipe/wasm/${name}`, new URL(`wasm/${name}`, mediaRoot)])
];
const mediaDigest = sha256(Buffer.from(mediaFiles.map(([name, url]) => { const c = readFileSync(url); return `${name}\t${c.byteLength}\t${sha256(c)}\n`; }).join("")));
if (mediaFiles.length !== 8 || mediaDigest !== "73dce3877d951dff100ed46655b82143d6644b1e1308164b8feab48dda0fee9b") throw new Error("Integration MediaPipe inventory drift");
const assets = [
  ...gameplayAssets,
  ...environmentAssetFiles.map((entry) => [entry.path, checked(new URL(entry.path, root), entry.bytes, entry.sha256)]),
  ["favicon.ico", favicon], ...mediaFiles.map(([name, url]) => [name, readFileSync(url)]),
  // Bundled station covers (4cfzk.6.6), at the paths src/integration/radio-covers.js asks for.
  ...readdirSync(new URL("assets/radio-covers/", root), { recursive: true }).filter((file) => /\.(?:png|ktx2)$/u.test(file)).sort()
    .map((file) => [`assets/radio-covers/${file}`, readFileSync(new URL(`assets/radio-covers/${file}`, root))])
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
    // Every supplier owns a metadata-only picker file. Emit each below at its
    // existing catalog-specific URL instead of flattening different previews.
    if (/\.md$/u.test(file) || file.includes("/cards") || /^assets\/preview\.(?:jpg|webp)$/u.test(file)) continue;
    const bytes = readFileSync(`${path}/${file}`);
    // Themes may share an identical font/licence file (Selawik, Aqua Sans); different bytes still clash.
    const shared = themeFiles.get(file);
    if ((shared && !shared.equals(bytes)) || assets.some(([n]) => n === file)) throw new Error(`Integration asset name clash: ${file} (${name})`);
    themeFiles.set(file, bytes);
  }
}
assets.push(...themeFiles);
// Pinned suppliers' picker images use the existing catalog URLs: theme-previews/<id>.jpg.
for (const entry of JSON.parse(readFileSync(new URL("src/integration/theme-catalog.json", root), "utf8")).themes) {
  if (assets.some(([n]) => n === entry.previewUrl)) throw new Error(`Integration asset name clash: ${entry.previewUrl}`);
  const supplier = packages.find(({ name }) => name === `@aerobeat/theme-${entry.id}`);
  if (!supplier) throw new Error(`Integration preview has no theme supplier: ${entry.id}`);
  assets.push([entry.previewUrl, readFileSync(`${supplier.path}/assets/preview${extname(entry.previewUrl)}`)]);
}
const fingerprint = sha256(Buffer.from(JSON.stringify(sources)));
export const integrationSources = sources;
// The gameplay renderer shares the current world's manifest, not its standalone default.
const themeKits = Object.fromEntries(packages.filter(({ name }) => name.startsWith('@aerobeat/theme-')).map(({ path }) => {
  const { id, gameplay, floor } = JSON.parse(readFileSync(`${path}/theme.json`, 'utf8'));
  return [id, { id, gameplay, floor }];
}));

export default {
  base: "./",
  define: {
    __AEROBEAT_BUILD_STAMP__: JSON.stringify(`integration:${fingerprint}`),
    __AEROBEAT_CACHE_BUST__: JSON.stringify(`${pkg.version}-${fingerprint.slice(0, 16)}`),
    __AEROBEAT_PACKAGE_VERSION__: JSON.stringify(pkg.version),
    __AEROBEAT_INTEGRATION_SOURCES__: JSON.stringify(sources),
    __AEROBEAT_THEME_KITS__: JSON.stringify(themeKits),
    __AEROBEAT_PAGE_MEDIAPIPE__: "true"
  },
  resolve: { alias: aliases, preserveSymlinks: false },
  optimizeDeps: { exclude: packages.map(({ name }) => name) },
  plugins: [{
    name: "integration-owned-assets", apply: "build",
    buildStart() { for (const [fileName, source] of assets) this.emitFile({ type: "asset", fileName, source }); }
  }, {
    // After every file has its final bytes.
    name: "integration-offline-files", apply: "build", enforce: "post",
    async writeBundle(options) { await writeOfflineFiles(options.dir, aliases); }
  }, {
    name: "integration-owned-favicon", apply: "serve",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if ((request.url ?? "").split("?")[0] !== "/favicon.ico") return next();
        response.statusCode = 200;
        response.setHeader("content-type", "image/x-icon");
        response.setHeader("cache-control", "no-store");
        response.end(favicon);
      });
    }
  }],
  server: { host: "127.0.0.1", port: 5210, strictPort: true, fs: { strict: true, allow: [rootPath, ...packages.map(({ path }) => path)] } },
  build: { outDir: "dist-integration", emptyOutDir: true, assetsInlineLimit: 0, target: "es2022", rollupOptions: { input: { integration: fileURLToPath(new URL("integration.html", root)) } } }
};
