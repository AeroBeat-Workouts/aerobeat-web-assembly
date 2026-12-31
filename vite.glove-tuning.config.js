// Standalone Boxing glove rotation tuning page: the integration build's packages and assets, its own entry and folder.
import { fileURLToPath } from "node:url";
import integration from "./vite.integration.config.js";
// The standalone entry has no integration.html for the game's offline service worker.
export default { ...integration, plugins: integration.plugins.filter((plugin) => plugin.name !== "integration-offline-files"),
  build: { ...integration.build, outDir: "dist-glove-tuning", rollupOptions: { input: { "glove-tuning": fileURLToPath(new URL("glove-tuning.html", import.meta.url)) } } } };
