// @ts-check
// Use the normal production configuration, including its exact dependency and
// asset provenance gates. This entry adds no package, chart, or input fixture.
import { fileURLToPath } from "node:url";
import production from "./vite.config.js";

/** @type {import("vite").UserConfig} */
export default {
  ...production,
  root: fileURLToPath(new URL("./review/knee-strike-playable/", import.meta.url)),
  base: "/review/knee-strike-playable/",
  build: {
    ...production.build,
    outDir: fileURLToPath(new URL("./dist-knee-strike-playable/", import.meta.url)),
    emptyOutDir: true
  }
};
