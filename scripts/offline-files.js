// Build step for opening the game with no internet: writes offline-worker.js and offline-files.json
// (every built file with its hash, and which ones each device needs) into the build root.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build as bundle } from "vite";

// Stored only once a player has used them. Anything new is stored for everyone unless it is added here.
const ON_USE = /^(?:theme-previews\/|assets\/(?:radio-covers|sky|scenery|geometry|train)\/|assets\/rock\/rock_|assets\/(?:rock_face|ghost-|motion-|research-|b2b-|round5-frutiger-aero-|THIRD_PARTY)|assets\/environments\/(?!alpine-river-valley-photosphere\/)|.*LICENSE)/u;
const CAMERA = /^assets\/mediapipe\/(?:pose_landmarker_lite\.task|vision_bundle\.js|wasm\/vision_wasm_internal\.(?:js|wasm))$/u;

export function offlineFiles(outDir) {
  const files = {};
  for (const file of readdirSync(outDir, { recursive: true }).map(name => name.split(sep).join("/")).sort()) {
    if (["integration.html", "offline-worker.js", "offline-files.json"].includes(file) || !statSync(join(outDir, file)).isFile()) continue;
    files[file] = createHash("sha256").update(readFileSync(join(outDir, file))).digest("hex");
  }
  const page = readFileSync(join(outDir, "integration.html"), "utf8");
  const build = /<script type="module"[^>]* src="\.\/(assets\/integration-[\w-]+\.js)"/u.exec(page)?.[1];
  if (!build || !files[build]) throw new Error("Offline files: the page has no integration script");
  const camera = Object.keys(files).filter(file => CAMERA.test(file));
  if (camera.length !== 4) throw new Error(`Offline files: expected 4 camera files, found ${camera.length}`);
  const core = Object.keys(files).filter(file => !file.startsWith("assets/mediapipe/") && !ON_USE.test(file));
  return { build, core, camera, files };
}
/** @param {string} outDir @param {any[]} alias The build's own pinned packages. */
export async function writeOfflineFiles(outDir, alias) {
  writeFileSync(join(outDir, "offline-files.json"), JSON.stringify(offlineFiles(outDir)));
  // One classic script: a service worker cannot load the page's shared chunks.
  const entry = fileURLToPath(new URL("../src/offline-worker.js", import.meta.url));
  const [{ output }] = await bundle({ configFile: false, publicDir: false, logLevel: "warn", resolve: { alias },
    build: { write: false, target: "es2022", lib: { entry, formats: ["iife"], name: "offlineWorker", fileName: () => "offline-worker.js" } } });
  if (output.length !== 1) throw new Error("Offline worker: expected one file");
  writeFileSync(join(outDir, "offline-worker.js"), output[0].code);
}
