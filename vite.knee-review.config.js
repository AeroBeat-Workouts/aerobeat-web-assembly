// Isolated art-only entry, not a release/gameplay build. No release gate overrides.
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('./review/knee-strike-models/', import.meta.url));
const rendererEntry = realpathSync(require.resolve('@aerobeat/web-renderer'));
const rendererRoot = fileURLToPath(new URL('../', `file://${rendererEntry}`));
const themeEntry = fileURLToPath(new URL('../aerobeat-theme-frutiger-aqua/src/index.js', import.meta.url));
const nativeAssets = JSON.parse(readFileSync(`${rendererRoot}assets/gameplay/0.0.13/inventory.v1.json`, 'utf8')).payload.filter(entry => entry.path.endsWith('.glb'));
export default defineConfig({
  root, base: './', publicDir: false,
  resolve: { alias: [
    { find: '@knee-review/theme', replacement: themeEntry },
    { find: /^@aerobeat\/web-renderer$/, replacement: rendererEntry }
  ] },
  build: {
    outDir: fileURLToPath(new URL('./.tmp/knee-model-scene-build/', import.meta.url)),
    emptyOutDir: true, assetsInlineLimit: 0,
    rolldownOptions: { input: `${root}scene.html` }
  },
  plugins: [{
    name: 'knee-review-native-engine-assets',
    buildStart() {
      for (const entry of nativeAssets) this.emitFile({ type: 'asset', fileName: `assets/gameplay/0.0.13/${entry.path}`, source: readFileSync(`${rendererRoot}assets/gameplay/0.0.13/${entry.path}`) });
      // The native theme resolves its dynamic asset paths relative to its module.
      // Bundled module lives in assets/, so ../fonts and ../assets stay native.
      for (const path of ['fonts/aqua-sans-regular.otf', 'fonts/aqua-sans-bold.otf', 'assets/sky-kloofendal48-upper.jpg']) {
        this.emitFile({ type: 'asset', fileName: path, source: readFileSync(new URL(`../aerobeat-theme-frutiger-aqua/${path}`, import.meta.url)) });
      }
    }
  }]
});
