// Private studio only. Keep its default pin; an explicit renderer root is local QA only.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const root = new URL("./", import.meta.url);
const renderer = new URL(process.env.AEROBEAT_MODEL_RENDERER_ROOT
  ? `${process.env.AEROBEAT_MODEL_RENDERER_ROOT.replace(/\/+$/, "")}/`
  : ".tmp/theme-snapshots/aerobeat-web-renderer/", root);
const requireRenderer = createRequire(new URL("package.json", renderer));
// Resolve the same PlayCanvas package used by the pinned production actor.
const pcEntry = requireRenderer.resolve("playcanvas/build/playcanvas/src/index.js");
const sources = [];
const assets = [];
for (const inputKind of ["xr", "camera"]) for (const mode of ["flow", "boxing"]) {
  const id = `${inputKind}-${mode}`;
  const suffix = inputKind === "xr" ? ".abxc.gz" : ".jsonl.gz";
  // Approved comparison: genuine R3 XR originals; unchanged R2 camera originals.
  const path = process.env[`AEROBEAT_MODEL_${inputKind.toUpperCase()}_${mode.toUpperCase()}_CAPTURE`]
    ?? fileURLToPath(new URL(`design/ghosts/evidence/${inputKind === "xr" ? "round3-seeds" : "round2-seeds"}/${id}${suffix}`, root));
  if (!path.endsWith(suffix)) throw new Error(`${id}: expected original numeric ${suffix}, never webcam footage`);
  const url = `recordings/${id}${suffix}`;
  assets.push([url, readFileSync(path)]);
  sources.push({ id, inputKind, mode, url });
}
const media = process.env.AEROBEAT_MODEL_MEDIA_MANIFEST
  ? JSON.parse(readFileSync(process.env.AEROBEAT_MODEL_MEDIA_MANIFEST, "utf8")) : null;
export default {
  base: "./", publicDir: false,
  resolve: { alias: [
    { find: "@ghost-model/production-actor", replacement: fileURLToPath(new URL("src/ghost-actor.js", renderer)) },
    { find: "@ghost-model/body-surface", replacement: fileURLToPath(new URL("src/ghost-body.js", renderer)) },
    { find: /^playcanvas$/, replacement: pcEntry }
  ] },
  define: { __GHOST_MODEL_SOURCES__: JSON.stringify(sources), __GHOST_MODEL_MEDIA__: JSON.stringify(media) },
  plugins: [{ name: "ghost-model-numeric-recordings", buildStart() {
    for (const [fileName, source] of assets) this.emitFile({ type: "asset", fileName, source });
  } }],
  build: { outDir: "dist-ghosts-model", emptyOutDir: true, target: "es2022", assetsInlineLimit: 0,
    rollupOptions: { input: fileURLToPath(new URL("ghosts-model.html", root)) } }
};
