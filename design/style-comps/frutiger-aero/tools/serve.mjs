// Tiny static server for design/ (ES modules need HTTP). Shared by the comp's own probes.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
export const pw = (await import('/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js')).default;
const here = dirname(fileURLToPath(import.meta.url));
export const compDir = resolve(here, '..');
const designRoot = resolve(here, '../../..');
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.otf': 'font/otf', '.woff2': 'font/woff2', '.json': 'application/json' };
export async function serve() {
  const server = createServer(async (req, res) => {
    try {
      const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
      const file = join(designRoot, path.endsWith('/') ? path + 'index.html' : path);
      if (!file.startsWith(designRoot)) { res.writeHead(403); res.end(); return; }
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { server, url: `http://127.0.0.1:${server.address().port}/style-comps/frutiger-aero/index.html` };
}
