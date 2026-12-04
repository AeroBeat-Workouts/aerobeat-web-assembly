// Explicit private review build; normal entries/configs remain unchanged.
// Reuse the established review build's pinned renderer and owned asset checks.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import integration from "./vite.integration.config.js";

const flow = process.env.AEROBEAT_GHOST_FLOW_CAPTURE ?? "design/ghosts/evidence/runtime-4abecada-xr-live/xr-completed-numeric.abxc.gz";
const boxing = process.env.AEROBEAT_GHOST_BOXING_CAPTURE;
if (!boxing) throw new Error("Set AEROBEAT_GHOST_BOXING_CAPTURE to the genuinely scored Boxing XR .abxc.gz capture");
const captures = { flow: "ghost-review/flow.abxc.gz", boxing: "ghost-review/boxing.abxc.gz" };
const assets = [[captures.flow, readFileSync(flow)], [captures.boxing, readFileSync(boxing)]];

export default {
  ...integration,
  base: "./",
  define: { ...integration.define, __AEROBEAT_GHOST_REVIEW_CAPTURES__: JSON.stringify(captures) },
  plugins: [...integration.plugins, {
    name: "ghosts-ingame-private-entry",
    enforce: "pre",
    generateBundle() {
      const app = [...this.getModuleIds()].find(id => id.endsWith("/src/integration/app.js"));
      const binding = fileURLToPath(new URL("src/review/ghosts-ingame-content.js", import.meta.url));
      if (!app || !this.getModuleInfo(app)?.importedIds.includes(binding)) throw new Error("Private integration catalog binding was not bundled");
    },
    resolveId(source, importer) {
      if (source === "./api-content.js" && importer?.endsWith("/src/integration/app.js")) return fileURLToPath(new URL("src/review/ghosts-ingame-content.js", import.meta.url));
    },
    transformIndexHtml: {
      order: "pre",
      handler() {
        // Use the existing product HTML verbatim except its two entry scripts;
        // the review entry loads core, seeds, then starts that same integration app.
        return readFileSync(new URL("integration.html", import.meta.url), "utf8")
          .replace('<script type="module" src="./src/index.js"></script>', '<script type="module" src="./src/review/ghosts-ingame-entry.js"></script>')
          .replace('<script type="module" src="./src/integration/app.js"></script>', "");
      }
    },
    buildStart() { for (const [fileName, source] of assets) this.emitFile({ type: "asset", fileName, source }); }
  }],
  build: { ...integration.build, outDir: "dist-ghosts-ingame", rollupOptions: { input: fileURLToPath(new URL("index.html", import.meta.url)) } }
};
