// Saber grip tuning page (review/saber-tune, aerobeat-web-renderer-fpq): the integration build's packages and assets, its own entry and folder.
import { fileURLToPath } from "node:url";
import integration from "./vite.integration.config.js";
export default { ...integration, build: { ...integration.build, outDir: "dist-saber-tune", rollupOptions: { input: { "saber-tune": fileURLToPath(new URL("saber-tune.html", import.meta.url)) } } } };
