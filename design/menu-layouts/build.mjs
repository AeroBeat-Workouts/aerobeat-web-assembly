// Builds the menu layouts mockup into design/menu-layouts/ as one bundled page (no sibling-repo
// imports at runtime, so it works when hosted under /review/menu-layouts/).
//   node design/menu-layouts/build.mjs
import { build } from 'vite';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { rmSync } from 'node:fs';

const here = fileURLToPath(new URL('.', import.meta.url));
const demo = resolve(here, '../theme-demo/frutiger-aqua');   // the review copy (runtime + theme)
// Shared menu kit producer. An explicit root permits building a host-only fix against a frozen checkout.
const webUi = process.env.AEROBEAT_WEB_UI_ROOT ? resolve(process.env.AEROBEAT_WEB_UI_ROOT) : resolve(here, '../../../aerobeat-web-ui');
// Game owns score policy; isolated Demo builds may select its frozen assembly checkout.
const menuIntegration = process.env.AEROBEAT_MENU_INTEGRATION_ROOT ? resolve(process.env.AEROBEAT_MENU_INTEGRATION_ROOT) : resolve(here, '../../../aerobeat-menu-integration');
rmSync(resolve(here, 'assets'), { recursive: true, force: true });
await build({
  root: resolve(here, 'src'), base: './', logLevel: 'warn', configFile: false,
  publicDir: resolve(here, 'src/public'),
  resolve: { alias: [
    { find: /^@aerobeat\/game\/song-score$/, replacement: resolve(menuIntegration, 'src/integration/song-score.js') },
    { find: '@aerobeat/web-renderer/avatar-preview', replacement: resolve(process.env.AEROBEAT_WEB_RENDERER_ROOT || resolve(here, '../../../aerobeat-web-renderer'), 'src/avatar/preview.js') },
    ...['equipment-contracts', 'equipment-pose-contracts'].map(name => ({ find: `@aerobeat/web-contracts/${name}`, replacement: resolve(here, `../../../aerobeat-web-contracts/src/${name}.js`) })),
    { find: /^@aerobeat\/web-ui\/menu-kit$/, replacement: resolve(webUi, 'src/menu-kit/index.js') },
    // Shared native screen bodies (package export './screens'); they import the same menu-kit module instance.
    { find: /^@aerobeat\/web-ui\/screens$/, replacement: resolve(webUi, 'src/screens/menu/index.js') },
    { find: /^@aerobeat\/web-ui\/brand$/, replacement: resolve(webUi, 'src/brand/index.js') },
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
