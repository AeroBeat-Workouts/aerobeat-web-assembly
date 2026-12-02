// Builds the hosted gameplay panel proposal: design/gameplay-hud-proposal/index.html + app/ (self-contained
// static files; no requests leave this folder). Same tool as the vr-visual-test build (Vite, relative
// base). Source: dev.html + src/ (imports the menu runtime, both themes and aerobeat-web-renderer from
// the sibling repos). Run from the repo root:  node design/gameplay-hud-proposal/build.mjs
import { build } from 'vite';
import { cpSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repos = resolve(here, '../../..');
const out = join(here, 'app');
const contracts = join(repos, 'aerobeat-web-contracts/src');
const stage = join(here, '.build');
rmSync(stage, { recursive: true, force: true });
mkdirSync(stage, { recursive: true });

// The hosted page: dev.html without the import map (Vite resolves aliases) and with local content.
const html = readFileSync(join(here, 'dev.html'), 'utf8')
  .replace(/<script type="importmap">[\s\S]*?<\/script>\n/, '')
  .replace(/<!-- Dev entry:[\s\S]*?-->\n/, '<!-- Built by build.mjs from dev.html + src/. Layout proposal only (Bead aerobeat-web-assembly-3r8t.4). Not game code. -->\n')
  .replace(' (dev)</title>', '</title>')
  .replace('content="../hand-ui/assets/covers/"', 'content="./app/content/covers/"')
  .replace('content="../../../aerobeat-web-renderer/assets/gameplay/"', 'content="./app/gameplay/"')
  .replace('<script src="../hand-ui/assets/data.js"></script>', '<script src="./app/content/data.js"></script>')
  .replace('href="./src/page.css"', 'href="../src/page.css"')
  .replace('src="./src/hud.js"', 'src="../src/hud.js"');
writeFileSync(join(stage, 'index.html'), html);

for (const d of [out, join(here, 'assets'), join(here, 'fonts')]) rmSync(d, { recursive: true, force: true });
await build({
  configFile: false, root: stage, base: './', logLevel: 'warn',
  resolve: {
    alias: [
      { find: 'playcanvas', replacement: join(repos, 'aerobeat-web-renderer/node_modules/playcanvas/build/playcanvas.mjs') },
      { find: '@aerobeat/theme-frutiger-aero/parts', replacement: join(repos, 'aerobeat-theme-frutiger-aero/src/parts.js') },
      { find: /^@aerobeat\/web-contracts\/(.+)$/, replacement: `${contracts}/$1.js` },
    ],
  },
  server: { fs: { allow: [repos] } },
  build: {
    outDir: join(stage, 'dist'), emptyOutDir: true, assetsDir: 'app', assetsInlineLimit: 0,
    target: 'es2022', chunkSizeWarningLimit: 4000,
  },
});
// index.html stays at the folder root; built files go to app/
renameSync(join(stage, 'dist/app'), out);
writeFileSync(join(here, 'index.html'), readFileSync(join(stage, 'dist/index.html'), 'utf8'));

// Static content the page fetches by URL: playlists + covers, and the renderer's pinned gameplay GLBs.
const used = ['directional-arrow/rounded-outline-v1.glb', 'any-note/outlined-circle-v1.glb', 'bomb/urchin-v1.glb', 'flow-saber/flow-saber-v1.glb', 'track/blue-glass-v1.glb'];
const { gameplayAssetReleaseVersion: rel } = await import(join(repos, 'aerobeat-web-renderer/src/gameplay-assets.js'));
for (const f of used) {
  const to = join(out, 'gameplay', rel, f);
  mkdirSync(dirname(to), { recursive: true });
  cpSync(join(repos, 'aerobeat-web-renderer/assets/gameplay', rel, f), to);
}
cpSync(join(here, '../hand-ui/assets/covers'), join(out, 'content/covers'), { recursive: true });
cpSync(join(here, '../hand-ui/assets/data.js'), join(out, 'content/data.js'));
// The themes load their sky, cards and fonts with new URL('../' + path, import.meta.url): from a
// chunk in app/ that is this folder's assets/ and fonts/ (the two themes' files do not collide).
for (const t of ['aerobeat-theme-frutiger-aero', 'aerobeat-theme-frutiger-aqua']) {
  for (const d of ['assets', 'fonts']) cpSync(join(repos, t, d), join(here, d), { recursive: true, filter: (p) => !/README\.md$|\.mp4$|contact-sheet\.png$|preview\.(jpg|json)$/.test(p) });
}
for (const lic of ['aerobeat-web-renderer/LICENSE-ASSETS.md']) if (existsSync(join(repos, lic))) cpSync(join(repos, lic), join(out, 'gameplay', 'LICENSE-ASSETS.md'));
rmSync(stage, { recursive: true, force: true });
console.log(`built ${join(here, 'index.html')} + ${out}`);
