// One standalone comparison entry using the normal assembly assets and provenance checks.
import { fileURLToPath } from "node:url";
import base from "./vite.config.js";

export default {
  ...base,
  root: fileURLToPath(new URL("./design/boxing-comparison/src/", import.meta.url)),
  base: "/review/boxing-comparison/game/",
  build: { ...base.build,
    outDir: fileURLToPath(new URL("./.tmp/boxing-comparison-build/", import.meta.url)),
    emptyOutDir: true,
    rollupOptions: { input: fileURLToPath(new URL("./design/boxing-comparison/src/index.html", import.meta.url)) }
  }
};
