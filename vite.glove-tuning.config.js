// Standalone Boxing glove rotation tuning page: the integration build's packages and assets, its own entry and folder.
import { fileURLToPath } from "node:url";
import integration from "./vite.integration.config.js";
export default { ...integration, build: { ...integration.build, outDir: "dist-glove-tuning", rollupOptions: { input: { "glove-tuning": fileURLToPath(new URL("glove-tuning.html", import.meta.url)) } } } };
