// Standalone knee-strike tuning page: the integration build's packages and assets, its own entry and folder.
// The integration page's offline files (its service worker list) are left out: this page is not opened offline.
import { fileURLToPath } from "node:url";
import integration from "./vite.integration.config.js";
export default { ...integration, plugins: integration.plugins.filter((plugin) => plugin.name !== "integration-offline-files"),
  build: { ...integration.build, outDir: "dist-knee-tuning", rollupOptions: { input: { "knee-tuning": fileURLToPath(new URL("knee-tuning.html", import.meta.url)) } } } };
