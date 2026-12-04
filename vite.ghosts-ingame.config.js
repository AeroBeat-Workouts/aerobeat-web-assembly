// Explicit private review build; normal entries/configs remain unchanged.
// Reuse the established review build's pinned renderer and owned asset checks.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import integration from "./vite.integration.config.js";

// Temporary private recording entry; never publish this two-seed build.
const recordingOnly = process.env.AEROBEAT_GHOST_RECORDING_ONLY === "1";
const flow = process.env.AEROBEAT_GHOST_FLOW_CAPTURE ?? "design/ghosts/evidence/runtime-4abecada-xr-live/xr-completed-numeric.abxc.gz";
const boxing = process.env.AEROBEAT_GHOST_BOXING_CAPTURE;
if (!boxing) throw new Error("Set AEROBEAT_GHOST_BOXING_CAPTURE to the genuinely scored Boxing XR .abxc.gz capture");
const cameraFlow = process.env.AEROBEAT_GHOST_CAMERA_FLOW_CAPTURE;
const cameraFlowScore = Number(process.env.AEROBEAT_GHOST_CAMERA_FLOW_SCORE?.trim() || NaN);
if (!recordingOnly && (!cameraFlow || !Number.isFinite(cameraFlowScore) || cameraFlowScore < 0)) throw new Error("Set AEROBEAT_GHOST_CAMERA_FLOW_CAPTURE and AEROBEAT_GHOST_CAMERA_FLOW_SCORE to the genuine completed camera Flow export and actual Results score");
const cameraBoxing = process.env.AEROBEAT_GHOST_CAMERA_BOXING_CAPTURE ?? "design/ghosts/evidence/runtime-4abecada-camera-boxing-live-r3/camera-completed-numeric.jsonl.gz";
// The default capture's actual Results score is58750. An override needs its own score.
const cameraBoxingScore = process.env.AEROBEAT_GHOST_CAMERA_BOXING_CAPTURE ? Number(process.env.AEROBEAT_GHOST_CAMERA_BOXING_SCORE?.trim() || NaN) : 58750;
if (!recordingOnly && (!Number.isFinite(cameraBoxingScore) || cameraBoxingScore < 0)) throw new Error("Set AEROBEAT_GHOST_CAMERA_BOXING_SCORE to the overridden capture's actual Results score");
// Fixed original bytes, never env overrides: only these two old review fixtures
// are eligible for migration in a profile that already visited the private page.
const oldFlow = "design/ghosts/evidence/runtime-4abecada-xr-live/xr-completed-numeric.abxc.gz";
const oldBoxing = "design/ghosts/evidence/ingame-boxing-xr-recording/xr-completed-numeric.abxc.gz";
const captures = recordingOnly ? { recordingOnly: true, flow: "ghost-review/flow.abxc.gz", boxing: "ghost-review/boxing.abxc.gz" } : {
  oldFlow: "ghost-review/old-flow.abxc.gz", oldBoxing: "ghost-review/old-boxing.abxc.gz",
  flow: "ghost-review/flow.abxc.gz", boxing: "ghost-review/boxing.abxc.gz",
  cameraFlow: { url: "ghost-review/camera-flow.jsonl.gz", score: cameraFlowScore },
  cameraBoxing: { url: "ghost-review/camera-boxing.jsonl.gz", score: cameraBoxingScore }
};
const assets = [[captures.flow, readFileSync(flow)], [captures.boxing, readFileSync(boxing)]];
if (!recordingOnly) assets.push([captures.cameraFlow.url, readFileSync(cameraFlow)], [captures.cameraBoxing.url, readFileSync(cameraBoxing)], [captures.oldFlow, readFileSync(oldFlow)], [captures.oldBoxing, readFileSync(oldBoxing)]);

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
  build: { ...integration.build, outDir: recordingOnly ? "dist-ghosts-recording" : "dist-ghosts-ingame", rollupOptions: { input: fileURLToPath(new URL("index.html", import.meta.url)) } }
};
