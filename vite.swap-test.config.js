// Standalone equipment swap transition tester: the integration build's packages and assets, its own entry and folder.
import { fileURLToPath } from "node:url";
import integration from "./vite.integration.config.js";
export default { ...integration, build: { ...integration.build, outDir: "dist-swap-test", rollupOptions: { input: { "swap-test": fileURLToPath(new URL("swap-test.html", import.meta.url)) } } } };
