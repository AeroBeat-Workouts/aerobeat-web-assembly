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
    transformIndexHtml: {
      order: "pre",
      handler(html) { return html.replace('src="/src/index.js"', 'src="/src/review/ghosts-ingame-entry.js"').replace('href="/favicon.ico"', 'href="./favicon.ico"'); }
    },
    buildStart() { for (const [fileName, source] of assets) this.emitFile({ type: "asset", fileName, source }); }
  }],
  build: { ...integration.build, outDir: "dist-ghosts-ingame", rollupOptions: { input: fileURLToPath(new URL("index.html", import.meta.url)) } }
};
