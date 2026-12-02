// Shared helpers for the theme pipeline scripts in this folder.
// - pw: Playwright (the fleet's global install, or $PLAYWRIGHT).
// - launchGpu(): headless Chromium on the real GPU (ANGLE/Vulkan), as the theme repos' tools do.
// - target(arg): a URL as given, or a theme repo / review-copy folder served from a local static server.
// - openXr(): a page with IWER (Immersive Web Emulation Runtime) installed as an emulated Quest 2.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join, normalize, resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const pw = (await import(process.env.PLAYWRIGHT ?? '/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js')).default;
export const here = dirname(fileURLToPath(import.meta.url));
/** The folder that holds the side-by-side AeroBeat repos (served as the web root). */
export const projectsDir = resolve(process.env.AEROBEAT_PROJECTS ?? resolve(here, '../../..'));

/** The shared browser lock: one browser run at a time on a shared machine. */
export const browserLock = join(projectsDir, '.browser.lock');
/**
 * Whether this process already runs under the browser lock: BROWSER_LOCK_HELD is set (a pipeline tool
 * took it and passes it down), or an ancestor process is `flock … .browser.lock` (someone wrapped the
 * command by hand). Taking the lock again from inside would wait on ourselves forever (flock locks are
 * per open file, so a child's flock conflicts with its parent's), so callers skip it then.
 */
export function browserLockHeld() {
  if (process.env.BROWSER_LOCK_HELD) return true;
  try {
    let pid = process.ppid;
    for (let i = 0; i < 32 && pid > 1; i++) {
      const cmd = readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0');
      if (/(^|\/)flock$/.test(cmd[0]) && cmd.some((a) => a.endsWith('.browser.lock'))) return true;
      const st = readFileSync(`/proc/${pid}/stat`, 'utf8');
      pid = Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[1]);
    }
  } catch { /* no /proc: rely on BROWSER_LOCK_HELD */ }
  return false;
}

export const launchGpu = (extra = []) => pw.chromium.launch({
  args: ['--use-angle=vulkan', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl-draft-extensions', ...extra],
});

/**
 * IWER build: $IWER, else node_modules/iwer in one of `dirs` (the theme under test), else in a starting
 * theme repo next to this one (GUIDE step 0 clones one and runs npm ci in it; iwer is a devDependency).
 */
export function iwerSource(dirs = []) {
  const repos = ['aerobeat-theme-winter-holidays', 'aerobeat-theme-new-years', 'aerobeat-theme-frutiger-aqua', 'aerobeat-theme-frutiger-aero'].map((r) => join(projectsDir, r));
  const tries = [process.env.IWER, ...[...dirs, ...dirs.map((d) => resolve(d, '..')), ...repos]
    .map((r) => join(r, 'node_modules/iwer/build/iwer.min.js'))].filter(Boolean);
  const f = tries.find((p) => existsSync(p));
  if (!f) throw new Error('IWER not found; run npm ci in your starting theme repo (GUIDE step 0) or set IWER=/path/iwer.min.js');
  return readFileSync(f, 'utf8');
}

const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.otf': 'font/otf', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json', '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };

/** Static server rooted at projectsDir (ES modules need HTTP). */
export async function serveRoot() {
  const server = createServer(async (req, res) => {
    try {
      const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
      const file = join(projectsDir, path.endsWith('/') ? path + 'index.html' : path);
      if (!file.startsWith(projectsDir)) { res.writeHead(403); res.end(); return; }
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { server, base: `http://127.0.0.1:${server.address().port}/` };
}

/**
 * Resolves a page to test: an http(s) URL is used as is; a folder is served locally:
 * a theme repo (has demo/index.html) or a review copy (has index.html).
 */
export async function target(arg) {
  if (/^https?:\/\//.test(arg)) return { url: arg, server: null };
  const dir = resolve(arg);
  let page = null;
  for (const f of ['demo/index.html', 'index.html']) if (await stat(join(dir, f)).then(() => true, () => false)) { page = join(dir, f); break; }
  if (!page) throw new Error(`${arg}: no demo/index.html or index.html`);
  const rel = relative(projectsDir, page);
  if (rel.startsWith('..')) throw new Error(`${arg} is outside ${projectsDir} (set AEROBEAT_PROJECTS)`);
  const { server, base } = await serveRoot();
  return { url: base + rel.split('/').map(encodeURIComponent).join('/'), server };
}

/** Quest 2 per-eye render size (Meta's recommended eye buffer) and display rate. */
export const QUEST2 = { eyeWidth: 1832, eyeHeight: 1920, hz: 72 };

/**
 * Opens url on the emulated Quest 2 (IWER metaQuest2, stereo) at the Quest 2 per-eye size.
 * IWER sizes the XR framebuffer to the window, so the window is two eyes wide.
 */
export async function openXr(browser, url, { errors = [], width = QUEST2.eyeWidth * 2, height = QUEST2.eyeHeight } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript({ content: iwerSource() + `
    ;(() => { const d = new IWER.XRDevice(IWER.metaQuest2, { stereoEnabled: true }); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__compReady === true, null, { timeout: 120000 });
  await page.waitForFunction(() => !window.__menu.moving, null, { timeout: 20000 }).catch(() => {});
  return page;
}

export async function enterVr(page) {
  await page.waitForFunction(() => window.__menu.xr.available, null, { timeout: 10000 }).catch(() => {});
  await page.locator('button.aerobeat-vr-button').click();
  await page.waitForFunction(() => window.__menu.xr.active, null, { timeout: 15000 });
  await page.waitForTimeout(800);
}

/** Points the emulated head: yaw degrees counter-clockwise seen from above (east is -90), pitch degrees up. */
export async function look(page, yaw = 0, pitch = 0) {
  await page.evaluate(([y, p]) => {
    const r = Math.PI / 180, cy = Math.cos(y * r / 2), sy = Math.sin(y * r / 2), cp = Math.cos(p * r / 2), sp = Math.sin(p * r / 2);
    window.__xrDevice.quaternion.set(sp * cy, cp * sy, -sp * sy, cp * cy);
  }, [yaw, pitch]);
}

export const pct = (arr, p) => { if (!arr.length) return null; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
export const round = (v, d = 2) => (v === null || v === undefined ? null : Number(v.toFixed(d)));
export const arg = (name, dflt = null) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : dflt; };
export const positional = () => { const out = []; for (let i = 2; i < process.argv.length; i++) { if (process.argv[i].startsWith('--')) { if (!['--json', '--allow-software'].includes(process.argv[i])) i++; continue; } out.push(process.argv[i]); } return out; };
