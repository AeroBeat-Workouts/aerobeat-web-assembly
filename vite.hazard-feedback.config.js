// Real-game review entry, sharing the integration suppliers and renderer assets.
import { fileURLToPath } from "node:url";
import integration from "./vite.integration.config.js";
export default { ...integration, build: { ...integration.build, outDir: "dist-hazard-feedback", rollupOptions: { input: { "hazard-feedback": fileURLToPath(new URL("hazard-feedback.html", import.meta.url)) } } } };
