// @ts-check
// Build the unchanged normal game and add only the import-only browser entry.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Inject into a parent-owned normal build; never copy song/package/sidecar files.
 * @param {string} dist
 */
export function packageLaneChangeReview(dist) {
  const path = join(dist, 'index.html');
  const html = readFileSync(path, 'utf8');
  if (!html.includes('</body>')) throw new Error('The normal built entry has no body close');
  writeFileSync(path, html.replace('</body>', '  <script type="module" src="./private-lane-change-review-bootstrap.js"></script>\n</body>'));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  // Inherit the parent's existing build environment; do not bypass provenance
  // or substitute dependencies. Parent owns frozen candidate build selection.
  execFileSync('npm', ['run', 'build'], {
    cwd: root, env: { ...process.env, AEROBEAT_BASE_PATH: process.env.AEROBEAT_BASE_PATH ?? './' }, stdio: 'inherit'
  });
  const { build } = await import('vite');
  const dist = join(root, 'dist');
  await build({
    configFile: false, root, publicDir: false, base: './',
    build: {
      outDir: dist, emptyOutDir: false, target: 'es2022',
      lib: { entry: join(root, 'src/private-lane-change-review-bootstrap.js'), formats: ['es'], fileName: () => 'private-lane-change-review-bootstrap.js' }
    }
  });
  packageLaneChangeReview(dist);
  console.log('Lane-change review built: local package chooser only; no hosted song, chart, package or sidecar.');
}
