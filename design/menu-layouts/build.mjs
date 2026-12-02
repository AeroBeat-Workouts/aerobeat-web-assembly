// Builds the menu layouts mockup into design/menu-layouts/ as one bundled page (no sibling-repo
// imports at runtime, so it works when hosted under /review/menu-layouts/).
//   node design/menu-layouts/build.mjs
import { build } from 'vite';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { rmSync } from 'node:fs';

const here = fileURLToPath(new URL('.', import.meta.url));
const demo = resolve(here, '../theme-demo/frutiger-aqua');   // the review copy (runtime + theme)
rmSync(resolve(here, 'assets'), { recursive: true, force: true });
await build({
  root: resolve(here, 'src'), base: './', logLevel: 'warn', configFile: false,
  publicDir: resolve(here, 'src/public'),
  resolve: { alias: [
    { find: /^playcanvas$/, replacement: resolve(demo, 'lib/playcanvas.min.mjs') },
    { find: '@aerobeat/web-contracts/menu-theme-contracts', replacement: resolve(demo, 'lib/contracts/menu-theme-contracts.js') },
    { find: /^@aerobeat\/menu$/, replacement: resolve(demo, 'lib/menu/index.js') },
    { find: /^@aerobeat\/menu\/preview-look$/, replacement: resolve(here, '../../src/menu/preview-look.js') },
    { find: /^@aerobeat\/theme-aqua$/, replacement: resolve(demo, 'theme/src/index.js') },
    { find: /^@aerobeat\/theme-aqua\//, replacement: resolve(demo, 'theme/src') + '/' },
  ] },
  build: { outDir: here, emptyOutDir: false, assetsInlineLimit: 0, target: 'es2022', chunkSizeWarningLimit: 4000 },
});
console.log('built', here);
