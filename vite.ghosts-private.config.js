// One import-only Aqua review. No bundled song, chart, recording or seeded PB.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import integration from './vite.integration.config.js';
const local = p => fileURLToPath(new URL(p, import.meta.url));
const catalog = JSON.parse(readFileSync(local('src/integration/theme-catalog.json'), 'utf8'));
const aquaCatalog = { ...catalog, themes: catalog.themes.filter(t => t.id === 'frutiger-aqua') };
export default {
 ...integration, base: './',
 plugins: [...integration.plugins, {
  name: 'ghosts-private-import-only', enforce: 'pre',
  resolveId(source, importer) {
   if (!importer?.endsWith('/src/integration/app.js')) return;
   if (source === './api-content.js') return local('src/review/ghosts-private-content.js');
   if (source === './theme-catalog.json') return '\0ghosts-private-aqua-catalog';
  },
  load(id) { if (id === '\0ghosts-private-aqua-catalog') return `export default ${JSON.stringify(aquaCatalog)};`; },
  transform(code, id) {
   if (id.endsWith('/src/integration/app.js')) return code
    .replace('registry.register(frutigerAero);', '// Private review offers Aqua only.')
    .replace('if (new URLSearchParams(location.search).get("research") === "1") (await import("./research.js")).installResearch(m, game, say);   // ?research=1 only (research.js); remove with it', '// No bundled research chart in the import-only review.');
  },
  transformIndexHtml: { order: 'pre', handler() {
   return readFileSync(local('integration.html'), 'utf8')
    .replace('<title>AeroBeat</title>', '<title>AeroBeat · Private Ghost surface review</title>')
    .replace('<script type="module" src="./src/index.js"></script>', '<script type="module" src="./src/review/ghosts-private-entry.js"></script>')
    .replace('<script type="module" src="./src/integration/app.js"></script>', '');
  } }
 }],
 build: { ...integration.build, outDir: 'dist-ghosts-private', rollupOptions: { input: local('index.html') } }
};
