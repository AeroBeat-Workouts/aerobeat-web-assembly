// Review-only chart provider swap page (Playlist Preview song row): the integration build's packages and assets,
// its own entry and folder. @aerobeat/web-ui comes from the UI review worktree for this build only.
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import integration from "./vite.integration.config.js";

const snapshotUi = realpathSync(fileURLToPath(new URL(".tmp/theme-snapshots/aerobeat-web-ui", import.meta.url)));
const reviewUi = realpathSync(fileURLToPath(new URL("../ui", import.meta.url)));
const alias = integration.resolve.alias.map((entry) => entry.replacement.startsWith(snapshotUi)
  ? { ...entry, replacement: reviewUi + entry.replacement.slice(snapshotUi.length) } : entry);
const indexPage = fileURLToPath(new URL("src/provider-swap/index.html", import.meta.url));
export default { ...integration,
  resolve: { ...integration.resolve, alias },
  // The review page is not an offline app: no offline file list or service worker.
  plugins: [...integration.plugins.filter((plugin) => plugin.name !== "integration-offline-files"), { name: "provider-swap-index", apply: "build",
    generateBundle() { this.emitFile({ type: "asset", fileName: "index.html", source: readFileSync(indexPage, "utf8") }); } }],
  build: { ...integration.build, outDir: "dist-provider-swap", rollupOptions: { input: { "provider-swap": fileURLToPath(new URL("provider-swap.html", import.meta.url)) } } } };
