// Copies this checkout's shared menu runtime (src/menu, without the webcam module) into
// design/components/kit/lib/menu, so the preview page loads only files inside design/ (the review
// server's rule). Never edit the copy; change src/menu and run this again:
//   node design/components/kit/copy-runtime.mjs
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, '../../../src/menu'), out = join(here, 'lib/menu');
mkdirSync(out, { recursive: true });
for (const f of ['index.js', 'runtime.js', 'hands.js', 'xr.js', 'verbs.js', 'content.js', 'themes.js']) copyFileSync(join(src, f), join(out, f));
writeFileSync(join(out, 'GENERATED.md'), '# Generated copy\n\nCopied from `src/menu` by `design/components/kit/copy-runtime.mjs`. Do not edit; regenerate.\n');
console.log('copied src/menu ->', out);
