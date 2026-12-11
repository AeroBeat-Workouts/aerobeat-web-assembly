// A tiny static server rooted at aerobeat-web-assembly/design/ (the review copies live there too).
//   node design/components/serve.mjs [port]      then open http://127.0.0.1:<port>/components/
// shots.mjs and e2e.mjs import serve() and run it for their own lifetime.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const here = dirname(fileURLToPath(import.meta.url));
export const root = resolve(here, '..');
const TYPES = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.otf': 'font/otf', '.wasm': 'application/wasm' };

export async function serve(port = 0) {
  const server = createServer(async (req, res) => {
    try {
      const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
      const f = join(root, p.endsWith('/') ? p + 'index.html' : p);
      if (!f.startsWith(root)) { res.writeHead(403); res.end(); return; }
      const body = await readFile(f);
      res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(body);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((ok) => server.listen(port, '127.0.0.1', ok));
  return { server, url: `http://127.0.0.1:${server.address().port}/components/` };
}

/** Playwright (the AOM global install) and the IWER emulator (whichever theme repo has it). */
export const pw = (await import('/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js')).default;
const IWER = ['aerobeat-theme-frutiger-aqua', 'aerobeat-theme-helvetica-aqua', 'aerobeat-theme-frutiger-aero']
  .map((r) => resolve(root, '../..', r, 'node_modules/iwer/build/iwer.min.js')).find(existsSync);
export const iwerPath = IWER;
export const GPU_ARGS = ['--use-angle=vulkan', '--enable-gpu', '--ignore-gpu-blocklist'];

if (import.meta.url === `file://${process.argv[1]}`) {
  const { url } = await serve(+(process.argv[2] ?? 4231));
  console.log(url);
}
