// node scripts/qa-menu-covers.mjs BEFORE_ENTRY REVIEW_ENTRY NEW_OUTPUT_DIR [desktop|iwer|both] [repeats]
// Clean built integration.html URLs. Only the separate fault context intercepts KTX2.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';

const [before, review, output, mode = 'both', repeats = '2'] = process.argv.slice(2);
assert(output && ['desktop', 'iwer', 'both'].includes(mode) && /^[1-9]\d*$/.test(repeats), 'Expected before URL, review URL, new directory, optional mode and repeat count');
const entries = [before, review].map(value => {
  const url = new URL(value);
  assert(/^https?:$/.test(url.protocol) && !url.username && !url.password && !url.search && !url.hash, 'Use clean build entry URLs');
  return url;
});
const viewport = { width: 1600, height: 1000 };
const root = resolve(output);
const iwer = mode === 'desktop' ? null : await readFile(process.env.AEROBEAT_IWER ?? new URL('../../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js', import.meta.url), 'utf8');

// Observe the menu's actual WebGL2 calls. Upload traffic is not resident memory:
// generated mips cost storage but no additional CPU upload; repeated uploads count each time.
function observe() {
  performance.setResourceTimingBufferSize(5000);
  const uploads = [], traces = [], textures = new WeakMap(), painted = new WeakMap();
  const p = WebGL2RenderingContext.prototype;
  const draw = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (source, ...args) {
    const result = draw.call(this, source, ...args);
    if (source.currentSrc || source.src) {
      const images = painted.get(this.canvas) ?? new Set();
      images.add(source.currentSrc || source.src);
      painted.set(this.canvas, images);
    }
    return result;
  };
  let serial = 0;
  for (const method of ['texImage2D', 'texSubImage2D', 'compressedTexImage2D', 'compressedTexSubImage2D', 'generateMipmap']) {
    const original = p[method];
    p[method] = function (...args) {
      const result = original.apply(this, args);
      if (args[0] !== this.TEXTURE_2D) return result;
      const glTexture = this.getParameter(this.TEXTURE_BINDING_2D);
      if (!glTexture) return result;
      let record = textures.get(glTexture);
      if (!record) {
        record = { id: ++serial, calls: [] };
        textures.set(glTexture, record);
      }
      const call = { ms: performance.now(), id: record.id, method };
      if (method !== 'generateMipmap') {
        const compressed = method.startsWith('compressed'), sub = method.includes('Sub');
        const dom = !compressed && args.length === (sub ? 7 : 6);
        const source = dom ? args.at(-1) : args[compressed ? (sub ? 7 : 6) : 8];
        const canvas = source instanceof HTMLCanvasElement || source instanceof OffscreenCanvas;
        const width = dom ? source.width : args[sub ? 4 : 3], height = dom ? source.height : args[sub ? 5 : 4];
        const format = sub ? args[dom ? 4 : 6] : args[2];
        const rgba8 = args.at(-3) === this.RGBA && args.at(-2) === this.UNSIGNED_BYTE;
        // PlayCanvas sends whole typed mip views or a whole RGBA8 source canvas.
        const bytes = ArrayBuffer.isView(source) ? source.byteLength : dom && rgba8 ? width * height * 4 : null;
        Object.assign(call, { level: args[1], width, height, format, compressed, canvas, bytes });
        if (canvas) record.images = new Set(painted.get(source));
        if (!args[1]) record.base = call;
      }
      record.calls.push(call);
      uploads.push(call);
      return result;
    };
  }
  const recordOf = texture => textures.get(texture?.impl?._glTexture);
  const timeline = {}, first = {}, seen = new Set();
  let previous, current;
  function sample() {
    const x = window.__integration, r = x.round5, route = r.route, ms = performance.now();
    if (route && !(route in timeline)) timeline[route] = ms;
    if (!['home', 'preview', 'library'].includes(route) || !r.kit) return;
    const daily = x.content.playlistOfTheDay, items = [...r.kit.items];
    const keys = new Map([['v2-hero', daily], ['preview-cover', daily]]);
    for (const song of daily.maps) {
      const key = `preview-song-${song.id ?? song.mapId ?? song.collectionId}`;
      keys.set(key, song); keys.set(`${key}-copy`, song);
    }
    const parts = [];
    for (const item of items) {
      const key = item.key ?? item.name;
      if (!item.alive || item.removing || item.hidden || !item.root.enabled || item.show < .95) continue;
      if (route === 'home' && key !== 'v2-hero' && !key?.startsWith('v2-card-')) continue;
      if (route === 'preview' && !keys.has(key)) continue;
      if (route === 'library' && !/^search-result-\d+$/.test(key)) continue;
      const card = item.readPlaylist?.(), model = keys.get(key);
      const canvas = recordOf(item.tex);
      const art = item.plateMat?.getParameter('uCover')?.data ?? item.coverTexture;
      const direct = recordOf(art);
      const urls = [model?.cover, model?.maps?.[0]?.cover, model?.coverVariants?.png,
        model?.maps?.[0]?.coverVariants?.png, card?.artwork?.src, card?.heroArtwork?.src];
      const paintedArt = urls.some(url => url && canvas?.images?.has(new URL(url, location.href).href));
      const png = (model?.coverVariants ?? model?.maps?.[0]?.coverVariants)?.png;
      const pngUploaded = !!(png && canvas?.base?.canvas && canvas.images?.has(new URL(png, location.href).href));
      // Library's tile reader exposes hover text, not the artwork URL.
      const tileImage = route === 'library' && [...(canvas?.images ?? [])].some(url => /^https?:/.test(url));
      const ready = !!(canvas?.base && (direct?.base || paintedArt || tileImage));
      if (direct) seen.add(direct.id);
      const width = direct?.base?.width, compressed = !!direct?.base?.compressed;
      parts.push({ key, ready, pngUploaded, width, compressed, canvas: canvas?.id, direct: direct?.id });
      if (ready) {
        first[key] ??= ms;
        if (direct) first[`${key}:${width}`] ??= ms;
      }
    }
    const signature = JSON.stringify([route, parts]);
    if (signature !== previous) {
      previous = signature;
      current = { route, ms, parts };
      traces.push(current);
    }
  }
  const attach = () => {
    const app = window.__integration?.menu?.app;
    if (app) app.on('postrender', sample);
    else requestAnimationFrame(attach);
  };
  requestAnimationFrame(attach);
  window.__coverQA = {
    get current() { return current; },
    snapshot() {
      const x = window.__integration, d = x.menu.app.graphicsDevice;
      const live = [];
      for (const texture of d.textures) {
        const rec = recordOf(texture);
        if (!rec?.base || (!rec.base.canvas && !seen.has(rec.id))) continue;
        live.push({ id: rec.id, kind: rec.base.canvas ? 'canvas' : 'cover', pcFormat: texture.format,
          width: texture.width, height: texture.height, bytesWithMips: texture._gpuSize });
      }
      const sum = kind => live.filter(t => t.kind === kind).reduce((n, t) => n + t.bytesWithMips, 0);
      const daily = x.content.playlistOfTheDay, variants = daily.coverVariants ?? daily.maps[0]?.coverVariants;
      const resources = new Set(performance.getEntriesByType('resource').map(e => e.name));
      const requested = Object.entries(variants ?? {}).filter(([, url]) => url && resources.has(new URL(url, location.href).href)).map(([key]) => key);
      return { ...current, capturedMs: performance.now(), timeline, first, live, requested, canvasBytes: sum('canvas'),
        visibleOrPreviouslySeenCoverBytes: sum('cover'), rendererTextureBytes: d._vram.tex,
        daily: daily.id, songs: daily.maps.map(m => m.id ?? m.mapId), selected: x.round5.playlistId,
        apiDaily: x.content.sources?.playlistOfTheDay === 'api-daily', guest: x.state.athleteTier === null,
        xr: !!(x.menu.xr.active && x.menu.app.xr.session), renderer: d.gl.getParameter(d.gl.RENDERER) };
    },
    finish() {
      const resources = performance.getEntriesByType('resource').flatMap(e => {
        const path = new URL(e.name).pathname;
        if (!/^https?:/.test(e.name) || !/\.(png|jpe?g|webp|ktx2|wasm)$|basis|\/daily(?:\/|$)/i.test(path)) return [];
        return [{ path, startMs: e.startTime, durationMs: e.duration, endMs: e.responseEnd,
          transferBytes: e.transferSize, encodedBytes: e.encodedBodySize, decodedBytes: e.decodedBodySize }];
      });
      return { timeline, first, traces, resources, uploads: uploads.filter(c => c.canvas || c.compressed || seen.has(c.id) || c.method === 'generateMipmap') };
    }
  };
}

// Native kit projection and controller ray from e2e-integration / the Guest navigation probe.
async function select(page, key) {
  const handle = await page.waitForFunction(key => {
    const x = window.__integration, m = x.menu;
    const p = [...x.round5.kit.items].find(p => (p.key ?? p.name) === key && p.alive && !p.removing);
    if (m.moving || !p?.target?.live || p.hidden || p.disabled || p.locked || p.show < .99 || p.want !== 1) return false;
    if (m.xr.active) return { id: p.id };
    const canvas = m.app.graphicsDevice.canvas, b = canvas.getBoundingClientRect();
    const pt = m.context.camera.camera.worldToScreen(p.root.getPosition()), hit = m.hands.targetsOnScreen()[p.id];
    if (!hit || pt.x < hit.left || pt.x > hit.right || pt.y < hit.top || pt.y > hit.bottom) return false;
    return { x: b.left + pt.x * b.width / canvas.width, y: b.top + pt.y * b.height / canvas.height };
  }, key);
  const target = await handle.jsonValue();
  await handle.dispose();
  if ('x' in target) {
    const start = await page.evaluate(() => performance.now());
    await page.mouse.click(target.x, target.y, { delay: 80 });
    await page.mouse.move(1590, 500);
    return start;
  }
  await page.evaluate(id => {
    const x = window.__integration, d = window.__xrDevice, c = d.controllers.right, h = d.position;
    const t = [...x.round5.kit.items].find(p => p.id === id).root.getPosition();
    const r = x.menu.context.camera.parent.getPosition();
    c.position.set(h.x + .18, h.y - .35, h.z - .25);
    const dx = t.x - r.x - c.position.x, dy = t.y - r.y - c.position.y, dz = t.z - r.z - c.position.z;
    const q = [dy, -dx, 0, Math.hypot(dx, dy, dz) - dz];
    c.quaternion.set(...q.map(v => v / Math.hypot(...q)));
  }, target.id);
  await page.waitForTimeout(1100);
  const press = v => page.evaluate(v => { window.__xrDevice.controllers.right.updateButtonValue('trigger', v); return performance.now(); }, v);
  const start = await press(1);
  try { await page.waitForTimeout(950); } finally { await press(0); }
  return start;
}

async function onboard(page, xr) {
  await page.waitForFunction(() => ['setup', 'setup-vr', 'setup-mouse', 'home'].includes(window.__integration?.round5?.route));
  const route = () => page.evaluate(() => window.__integration.round5.route);
  const initial = await route();
  if (initial === 'home') return;
  if (initial === 'setup') await select(page, xr ? 'setup-vr' : 'setup-mouse');
  if (!xr) return select(page, 'mouse-next');
  await page.waitForFunction(() => window.__integration.round5.route === 'setup-vr' && window.__integration.menu.xr.available);
  if (!await page.evaluate(() => window.__integration.menu.xr.active)) await select(page, 'enter-vr');
  await page.waitForFunction(() => window.__integration.menu.app.xr.session != null);
  await page.evaluate(() => {
    const d = window.__xrDevice;
    d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1);
    for (const [hand, x] of [['left', -.8], ['right', .8]]) {
      const c = d.controllers[hand];
      c.position.set(x, 1.4, -.05); c.quaternion.set(0, 0, 0, 1); c.updateButtonValue('squeeze', 1);
    }
  });
  try {
    await page.waitForFunction(() => {
      const x = window.__integration, s = x.game.getBodyCalibrationSnapshot();
      return x.round5.route === 'home' || (s.source === 'xr' && s.fresh && s.tracking && s.calibrationId && ['measured', 'restored'].includes(s.status));
    });
  } finally {
    await page.evaluate(() => { for (const hand of ['left', 'right']) window.__xrDevice.controllers[hand].updateButtonValue('squeeze', 0); });
  }
  await page.waitForTimeout(1200);
  if (await route() === 'setup-vr') return select(page, 'enter-vr');
}

async function capture(page, dir, route, size) {
  await page.waitForFunction(({ route, size }) => {
    const s = window.__coverQA.current;
    if (s?.route !== route || performance.now() - s.ms < 600) return false;
    if (route === 'library') return s.parts.some(p => p.ready && (!size || (p.compressed && p.width === 256)));
    const main = s.parts.find(p => p.key === (route === 'home' ? 'v2-hero' : 'preview-cover'));
    const list = s.parts.filter(p => p !== main);
    return main?.ready && list.length && list.every(p => p.ready) && (!size ||
      (main.compressed && main.width === (route === 'home' ? size : 256) && list.some(p => p.compressed && p.width === 256)));
  }, { route, size });
  const state = await page.evaluate(() => window.__coverQA.snapshot());
  await page.screenshot({ path: join(dir, `${route}.png`) });
  assert(state.guest && state.apiDaily && state.rendererTextureBytes > 0 && state.canvasBytes > 0, 'Missing real Guest Daily or renderer accounting');
  assert.equal(state.route, route);
  if (size) {
    assert(state.requested.includes(`ktx${route === 'home' ? size : 256}`), 'Expected advertised Daily variant was not requested');
    assert(state.visibleOrPreviouslySeenCoverBytes > 0);
  }
  if (route === 'home') assert.equal(await page.evaluate(() => [...window.__integration.round5.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-hero').readPlaylist().id), state.daily);
  else if (route === 'preview') assert.equal(state.selected, state.daily);
  return state;
}

async function journey(context, url, dir, xr, size, fault = false) {
  await mkdir(dir);
  const page = await context.newPage(), video = page.video();
  page.setDefaultTimeout(60000);
  const evidence = { status: 'candidate', date: new Date().toISOString(), viewport, entry: url.href, size, xr, cpuRate: xr ? 4 : 1, pageErrors: 0 };
  page.on('pageerror', () => evidence.pageErrors++);
  try {
    if (xr) {
      const cdp = await context.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: evidence.cpuRate });
      await page.addInitScript({ content: iwer + '\n;window.__xrDevice = new IWER.XRDevice(IWER.metaQuest2); window.__xrDevice.installRuntime({forceInstall:true});' });
    }
    const aborted = new Set(), pngResponses = new Set();
    if (fault) {
      evidence.fault = { aborted: [] };
      await page.route(url => /\.ktx2$/i.test(url.pathname), async route => {
        const target = route.request().url();
        await route.abort('failed');
        aborted.add(target);
        evidence.fault.aborted.push(new URL(target).pathname);
      });
      page.on('response', response => {
        if (response.ok() && /^image\/png\b/i.test(response.headers()['content-type'])) pngResponses.add(response.url());
      });
    }
    await page.addInitScript(observe);
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    assert.equal(page.url(), url.href);
    evidence.bundle = await page.locator('script[src*="integration-"]').first().getAttribute('src');
    evidence.homeInputMs = await onboard(page, xr);
    evidence.home = await capture(page, dir, 'home', size);
    assert.equal(evidence.home.xr, xr);
    evidence.previewInputMs = await select(page, 'v2-hero');
    evidence.preview = await capture(page, dir, 'preview', size);
    assert.equal(evidence.preview.xr, xr);
    assert.equal(evidence.preview.daily, evidence.home.daily);
    if (fault) {
      const variants = await page.evaluate(() => {
        const daily = window.__integration.content.playlistOfTheDay;
        return daily.coverVariants ?? daily.maps[0].coverVariants;
      });
      for (const key of ['ktx512', 'ktx256']) {
        assert(variants?.[key] && aborted.has(new URL(variants[key], url).href), `Daily ${key} was not aborted`);
      }
      assert(variants.png && pngResponses.has(new URL(variants.png, url).href), 'Missing successful Daily PNG response');
      evidence.fault.png = new URL(variants.png, url).pathname;
      for (const [state, key] of [[evidence.home, 'v2-hero'], [evidence.preview, 'preview-cover']]) {
        const part = state.parts.find(p => p.key === key);
        assert(part?.pngUploaded && !part.direct, `Expected uploaded Daily PNG canvas on ${key}`);
      }
    }
    await select(page, 'preview-back');
    await page.waitForFunction(() => window.__integration.round5.route === 'home');
    await select(page, 'v2-nav-library');
    await page.waitForFunction(() => window.__integration.round5.route === 'library');
    // Guest Recent is empty. Daily is the third Library radio and loads /v1/playlists.
    evidence.libraryInputMs = await select(page, 'search-radio-2');
    evidence.library = await capture(page, dir, 'library', size);
    assert.equal(evidence.library.xr, xr);
    assert.equal(evidence.pageErrors, 0);
    evidence.completed = true;
  } finally {
    if (!evidence.completed) await page.screenshot({ path: join(dir, 'failure.png'), timeout: 5000 }).catch(() => {});
    evidence.trace = await page.evaluate(() => window.__coverQA.finish()).catch(() => null);
    await page.close();
    await video.saveAs(join(dir, 'journey.webm'));
    await video.delete();
    await writeFile(join(dir, 'manifest.json'), JSON.stringify(evidence, null, 2));
  }
  return evidence;
}

// Same full-resolution max-channel threshold as e2e-integration. Keep intentional
// art changes in the diff; this is not a masked parity verdict or approved golden.
async function compare(reference, dir) {
  const page = await browser.newPage();
  try {
    const metrics = {};
    for (const route of ['home', 'preview', 'library']) {
      const files = await Promise.all([reference, dir].map(async folder => (await readFile(join(folder, `${route}.png`))).toString('base64')));
      const { png, ...metric } = await page.evaluate(async files => {
        const [a, b] = await Promise.all(files.map(async file => createImageBitmap(await (await fetch(`data:image/png;base64,${file}`)).blob())));
        if (a.width !== b.width || a.height !== b.height) throw Error('Screenshot size changed');
        const canvas = document.createElement('canvas');
        canvas.width = a.width; canvas.height = a.height;
        const g = canvas.getContext('2d');
        const pixels = image => { g.drawImage(image, 0, 0); return g.getImageData(0, 0, a.width, a.height); };
        const before = pixels(a).data, result = pixels(b), after = result.data;
        let differing = 0, min = 255, max = 0;
        for (let i = 0; i < after.length; i += 4) {
          min = Math.min(min, after[i]); max = Math.max(max, after[i]);
          const changed = Math.max(...[0, 1, 2].map(c => Math.abs(before[i + c] - after[i + c]))) > 40;
          if (changed) differing++;
          else after[i] = after[i + 1] = after[i + 2] = 170 + (after[i] + after[i + 1] + after[i + 2]) / 9;
          if (changed) { after[i] = 255; after[i + 1] = after[i + 2] = 0; }
        }
        if (max === min) throw Error('Flat capture');
        g.putImageData(result, 0, 0);
        return { png: canvas.toDataURL().split(',')[1], differing, ratio: differing / (a.width * a.height) };
      }, files);
      metrics[route] = { ...metric, withinFivePercentUnmasked: metric.ratio <= .05 };
      await writeFile(join(dir, `${route}-diff.png`), Buffer.from(png, 'base64'));
    }
    await writeFile(join(dir, 'diff.json'), JSON.stringify({ reference, metrics }, null, 2));
  } finally { await page.close(); }
}

await mkdir(root);
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
try {
  for (const lane of mode === 'both' ? ['desktop', 'iwer'] : [mode]) {
    for (let run = 1; run <= Number(repeats); run++) {
      let catalog;
      for (const size of [0, 512]) {
        const url = entries[size ? 1 : 0];
        const context = await browser.newContext({ viewport, serviceWorkers: 'block', recordVideo: { dir: root, size: viewport } });
        try {
          for (const cache of ['cold', 'warm']) {
            const dir = join(root, `${lane}-${run}-${size || 'before'}-${cache}`);
            const result = await journey(context, url, dir, lane === 'iwer', size);
            catalog ??= [result.home.daily, result.home.songs];
            assert.deepEqual([result.home.daily, result.home.songs], catalog, 'Daily changed during comparison');
            console.log(dir, { homeMs: result.home.first['v2-hero'], heroMs: result.home.first[`v2-hero:${size}`],
              previewMs: result.preview.first['preview-cover'] - result.previewInputMs,
              homeTextureBytes: result.home.rendererTextureBytes, previewTextureBytes: result.preview.rendererTextureBytes });
            if (size) await compare(join(root, `${lane}-${run}-before-${cache}`), dir);
          }
        } finally { await context.close(); }
      }
    }
    // Playwright routing disables HTTP caching. Never reuse this context for timings.
    const context = await browser.newContext({ viewport, serviceWorkers: 'block', recordVideo: { dir: root, size: viewport } });
    try {
      await journey(context, entries[1], join(root, `${lane}-fault`), lane === 'iwer', 0, true);
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
