// @ts-check
// Build the normal game; ship only manual annotations and a private import entry.
// Usage: node scripts/build-authored-transition-review.js /absolute/musical-variants.json
import { execFileSync } from "node:child_process";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateMusicalVariantAnnotations } from "@aerobeat/web-content-authoring";

/** Add the approved sidecar to the private build, never a song package.
 * @param {string} dist @param {string} sidecarPath
 */
export function packageAuthoredTransitionReview(dist, sidecarPath) {
  validateMusicalVariantAnnotations(JSON.parse(readFileSync(sidecarPath, "utf8")));
  const htmlPath = join(dist, "index.html");
  const html = readFileSync(htmlPath, "utf8");
  if (!html.includes("</body>")) throw new Error("The normal built entry has no body close");
  copyFileSync(sidecarPath, join(dist, "musical-variants.json"));
  writeFileSync(htmlPath, html.replace("</body>", '  <script type="module" src="./private-authored-review-bootstrap.js"></script>\n</body>'));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const input = process.argv[2];
  if (!input) throw new Error("Provide the approved manual musical-variants.json, not a song package");
  const sidecarPath = resolve(input);
  // Reject the former binary input before building or copying anything.
  validateMusicalVariantAnnotations(JSON.parse(readFileSync(sidecarPath, "utf8")));
  const root = fileURLToPath(new URL("../", import.meta.url));
  execFileSync("npm", ["run", "build"], {
    cwd: root,
    env: { ...process.env, AEROBEAT_BASE_PATH: process.env.AEROBEAT_BASE_PATH ?? "./" },
    stdio: "inherit"
  });
  const dist = join(root, "dist");
  // Bundle public authoring exports for the private browser entry. The unchanged
  // normal build has no reference to this entry and contains no review sidecar.
  const { build } = await import("vite");
  await build({
    configFile: false, root, publicDir: false, base: "./",
    build: {
      outDir: dist, emptyOutDir: false, target: "es2022",
      lib: { entry: join(root, "src/private-authored-review-bootstrap.js"), formats: ["es"], fileName: () => "private-authored-review-bootstrap.js" }
    }
  });
  packageAuthoredTransitionReview(dist, sidecarPath);
  console.log("Private review built: browser BeatSaver import + manual sidecar only; no hosted song audio, chart or .aeropkg.");
}
