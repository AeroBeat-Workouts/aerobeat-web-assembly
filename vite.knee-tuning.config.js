// Standalone knee-strike tuning page: the integration build's packages and assets, its own entry and folder.
import { fileURLToPath } from "node:url";
import integration from "./vite.integration.config.js";
export default { ...integration, build: { ...integration.build, outDir: "dist-knee-tuning", rollupOptions: { input: { "knee-tuning": fileURLToPath(new URL("knee-tuning.html", import.meta.url)) } } } };
