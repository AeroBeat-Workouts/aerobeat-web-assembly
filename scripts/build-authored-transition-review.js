// @ts-check
// Build the real normal game, then add only private review content/bootstrap.
// Usage: node scripts/build-authored-transition-review.js /absolute/review.aeropkg
import { execFileSync } from "node:child_process";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const input = process.argv[2];
if (!input) throw new Error("Provide the genuine authored review .aeropkg path");
const packagePath = resolve(input);
const root = fileURLToPath(new URL("../", import.meta.url));
execFileSync("npm", ["run", "build"], {
  cwd: root,
  env: { ...process.env, AEROBEAT_BASE_PATH: process.env.AEROBEAT_BASE_PATH ?? "./" },
  stdio: "inherit"
});
const dist = join(root, "dist");
copyFileSync(packagePath, join(dist, "transition-review.aeropkg"));
copyFileSync(join(root, "src/private-authored-review-bootstrap.js"), join(dist, "private-authored-review-bootstrap.js"));
const htmlPath = join(dist, "index.html");
const html = readFileSync(htmlPath, "utf8");
if (!html.includes("</body>")) throw new Error("The normal built entry has no body close");
writeFileSync(htmlPath, html.replace("</body>", '  <script type="module" src="./private-authored-review-bootstrap.js"></script>\n</body>'));
console.log("Private authored review built in dist; normal menu and Start are unchanged.");
