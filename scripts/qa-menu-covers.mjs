// node scripts/qa-menu-covers.mjs BEFORE_ENTRY REVIEW_ENTRY NEW_OUTPUT_DIR [desktop|iwer|both] [repeats]
// Clean built integration.html URLs. Only the separate fault context intercepts KTX2.
// CHECK_CAROUSEL_ONLY=1 runs the rapid Home selection check without timing the other routes.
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
  const frameGaps = [];
  let previous, current, lastFrame, selectedImages = new Set();
  function sample() {
    const x = window.__integration, r = x.round5, route = r.route, ms = performance.now();
    if (ms - lastFrame > 500) frameGaps.push({ route, startMs: lastFrame, durationMs: ms - lastFrame });
    lastFrame = ms;
    if (route && !(route in timeline)) timeline[route] = ms;
    const grid = route === 'library' || route === 'search';
    if ((!grid && route !== 'home' && route !== 'preview') || !r.kit) return;
    const daily = x.content.playlistOfTheDay, items = [...r.kit.items];
    const standalone = /^beatsaver:([a-f0-9]+)@/i.exec(r.playlistId);
    const songs = standalone ? [{ id: standalone[1] }] : daily.maps;
    const keys = new Map([['v2-hero', daily], ['preview-cover', standalone ? null : daily], ['preview-song-cover', songs[0]]]);
    for (const song of songs) {
      const key = `preview-song-${song.id ?? song.mapId ?? song.collectionId}`;
      keys.set(key, song); keys.set(`${key}-copy`, song);
    }
    const parts = [];
    for (const item of items) {
      const key = item.key ?? item.name;
      if (!item.alive || item.removing || item.hidden || !item.root.enabled || item.show < .95) continue;
      if (route === 'home' && key !== 'v2-hero' && !key?.startsWith('v2-card-')) continue;
      if (route === 'preview' && !keys.has(key)) continue;
      if (grid && !/^search-result-\d+$/.test(key)) continue;
      // A split row has a separate invisible hit target with no cover of its own.
      if (route === 'preview' && items.some(i => i.alive && !i.removing && i.key === `${key}-copy`)) continue;
      const card = item.readPlaylist?.(), model = keys.get(key);
      const canvas = recordOf(item.tex);
      const art = item.plateMat?.getParameter('uCover')?.data ?? item.coverTexture;
      const direct = recordOf(art);
      const urls = [model?.cover, model?.maps?.[0]?.cover, model?.coverVariants?.png,
        model?.maps?.[0]?.coverVariants?.png, card?.artwork?.src, card?.heroArtwork?.src];
      const paintedArt = urls.some(url => url && canvas?.images?.has(new URL(url, location.href).href));
      // Roulette cards expose their current artwork directly, not the Daily model.
      const png = (model?.coverVariants ?? model?.maps?.[0]?.coverVariants)?.png ??
        (key?.startsWith('v2-card-') && /\.png(?:[?#]|$)/i.test(card?.artwork?.src) ? card.artwork.src : null);
      const pngUploaded = !!(png && canvas?.base?.canvas && canvas.images?.has(new URL(png, location.href).href));
      // Grid readers expose hover text, not URLs. Standalone rows also paint a
      // provider logo, so require the selected BeatSaver version's actual cover.
      if (route === 'search' && card?.name === 'Crawling' && canvas?.images?.size) selectedImages = canvas.images;
      const tileImage = [...(canvas?.images ?? [])].some(url => grid ? /^https?:/.test(url) :
        route === 'preview' && standalone && selectedImages.has(url));
      const ready = !!(canvas?.base && (direct?.base || paintedArt || tileImage));
      if (direct) seen.add(direct.id);
      const width = direct?.base?.width, compressed = !!direct?.base?.compressed;
      parts.push({ key, ready, pngUploaded, width, height: direct?.base?.height, compressed,
        canvas: canvas?.id, canvasWidth: item.canvas?.width, canvasHeight: item.canvas?.height,
        direct: direct?.id, name: card?.name, provider: route === 'search' ? card?.hover?.summary?.split(' · ').find(token => token === 'beatsaver' || token === 'aerobeat') : undefined });
      if (ready) {
        first[key] ??= ms;
        if (direct) first[`${key}:${width}`] ??= ms;
      }
    }
    const globalBoard = route === 'preview' && items.some(p => p.key === 'preview-results-board' && p.alive && !p.removing && p.disabled && p.fade > 1);
    const signature = JSON.stringify([route, globalBoard, parts]);
    if (signature !== previous) {
      previous = signature;
      current = { route, ms, globalBoard, parts };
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
        if (!/^https?:/.test(e.name) || !/\.(png|jpe?g|webp|ktx2|wasm)$|basis|\/(daily|playlists|workouts|search|charts\/readiness|maps\/id)(?:\/|$)/i.test(path)) return [];
        return [{ path, startMs: e.startTime, durationMs: e.duration, endMs: e.responseEnd,
          transferBytes: e.transferSize, encodedBytes: e.encodedBodySize, decodedBytes: e.decodedBodySize }];
      });
      return { timeline, first, traces, frameGaps, resources, uploads: uploads.filter(c => c.canvas || c.compressed || seen.has(c.id) || c.method === 'generateMipmap') };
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
  // A returning Guest can go straight from setup to immersive Home.
  const resolved = await page.waitForFunction(() => {
    const { round5, menu } = window.__integration;
    if (round5.route === 'home' && menu.xr.active && menu.app.xr.session) return 'home';
    return round5.route === 'setup-vr' && menu.xr.available && 'setup-vr';
  });
  const destination = await resolved.jsonValue();
  await resolved.dispose();
  if (destination === 'home') return;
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

async function capture(page, dir, route, size, screen, input) {
  // A provider refresh can remove all tiles between two browser calls.
  const matched = await page.waitForFunction(({ route, size, screen, input }) => {
    const s = window.__coverQA.current;
    const snapshot = () => window.__coverQA.snapshot();
    if (s?.route !== route || performance.now() - s.ms < 600) return false;
    if (route === 'library' && s.ms < input) return false;
    if (screen === 'global' && !s.globalBoard) return false;
    const square = (p, edge) => p.compressed && p.width === edge && p.height === edge;
    if (route === 'library' || route === 'search') {
      // A provider song must not satisfy the local playlist KTX check.
      if (screen === 'search') return s.parts.length === 12 &&
        s.parts.every(p => p.provider === 'aerobeat' && p.ready && (!size || square(p, 256))) && snapshot();
      if (screen === 'songs') return s.parts.every(p => p.provider === 'beatsaver' && p.ready) &&
        s.parts.some(p => p.name === 'Crawling' && (!size || square(p, 256))) && snapshot();
      if (screen === 'library' || screen === 'popular') return s.parts.length === 12 &&
        s.parts.every(p => p.ready && (!size || square(p, 256))) && snapshot();
      return s.parts.some(p => p.ready && (!size || square(p, 256))) && snapshot();
    }
    if (screen === 'editor') return s.parts.some(p => p.key === 'preview-song-cover' && p.ready && (!size || square(p, size))) && snapshot();
    const main = s.parts.find(p => p.key === (route === 'home' ? 'v2-hero' : 'preview-cover'));
    const list = s.parts.filter(p => p !== main);
    return main?.ready && list.length && list.every(p => p.ready) && (!size ||
      (square(main, size) && list.some(p => square(p, 256)))) && snapshot();
  }, { route, size, screen, input });
  const state = await matched.jsonValue();
  await matched.dispose();
  await page.screenshot({ path: join(dir, `${screen}.png`) });
  assert(state.guest && state.apiDaily && state.rendererTextureBytes > 0 && state.canvasBytes > 0, 'Missing real Guest Daily or renderer accounting');
  assert.equal(state.route, route);
  if (size) {
    if (['home', 'preview', 'global'].includes(screen)) assert(state.requested.includes(`ktx${size}`), 'Expected advertised Daily variant was not requested');
    assert(state.visibleOrPreviouslySeenCoverBytes > 0);
  }
  if (route === 'home') assert.equal(await page.evaluate(() => [...window.__integration.round5.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-hero').readPlaylist().id), state.daily);
  else if (screen === 'standalone') assert.match(state.selected, /^beatsaver:[a-f0-9]+@[a-f0-9]{40}$/i);
  else if (route === 'preview') assert.equal(state.selected, state.daily);
  return state;
}

// Count activity in each input-to-snapshot window, not lifetime uploads. A cache
// hit can have no new upload. Resource Timing may mask cross-origin byte counts.
function summarize(evidence) {
  const { traces, resources, uploads } = evidence.trace;
  return evidence.screens.map(screen => {
    const state = evidence[screen], start = evidence[`${screen}InputMs`] ?? 0;
    const elapsed = ms => Math.round(ms - start);
    const network = resources.filter(r => r.startMs >= start && r.startMs <= state.capturedMs);
    const frames = traces.filter(t => t.route === state.route && t.ms >= start && t.ms <= state.capturedMs);
    const parts = screen === 'editor' ? state.parts.filter(p => p.key === 'preview-song-cover') : state.parts;
    const ids = new Set(parts.flatMap(p => [p.canvas, p.direct]).filter(Boolean));
    const calls = uploads.filter(u => ids.has(u.id) && u.ms >= start && u.ms <= state.capturedMs);
    const ready = parts.filter(p => p.ready).map(p => {
      const frame = frames.find(t => t.parts.some(a => a.key === p.key && a.canvas === p.canvas && a.name === p.name && a.ready));
      return frame ? elapsed(frame.ms) : null;
    }).filter(ms => ms !== null);
    state.network = network;
    return { screen, ready: `${parts.filter(p => p.ready).length}/${parts.length}`,
      firstReadyMs: ready.length ? Math.min(...ready) : null, lastReadyMs: ready.length ? Math.max(...ready) : null,
      requests: network.length, ktxRequests: network.filter(r => /\.ktx2$/i.test(r.path)).length,
      reportedTransferBytes: network.reduce((n, r) => n + r.transferBytes, 0),
      lastResponseMs: network.length ? elapsed(Math.max(...network.map(r => r.endMs))) : null,
      firstUploadMs: calls.length ? elapsed(calls[0].ms) : null, lastUploadMs: calls.length ? elapsed(calls.at(-1).ms) : null,
      compressedUploads: calls.filter(c => c.compressed).length, uploadBytes: calls.reduce((n, c) => n + (c.bytes ?? 0), 0),
      small: parts.filter(p => p.compressed && p.width === 256).length, large: parts.filter(p => p.compressed && p.width === 512).length,
      liveCoverBytes: state.visibleOrPreviouslySeenCoverBytes, canvasBytes: state.canvasBytes, rendererTextureBytes: state.rendererTextureBytes };
  });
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
    if (fault === 'delay') {
      // Keep only the large cover pending through the real Home → Preview click.
      evidence.pendingLarge = [];
      await page.route(url => url.pathname.endsWith('.512.ktx2'), route => {
        evidence.pendingLarge.push(new URL(route.request().url()).pathname);
        // Leave the request intercepted until this isolated page closes.
      });
    } else if (fault) {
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
    evidence.screens = [];
    evidence.gaps = [];
    async function record(screen, input, route = screen, expected = size) {
      evidence[`${screen}InputMs`] = input ?? 0;
      evidence[screen] = await capture(page, dir, route, expected, screen, input);
      assert.equal(evidence[screen].xr, xr);
      assert.equal(evidence[screen].daily, evidence.home.daily);
      evidence.screens.push(screen);
    }
    await record('home', await onboard(page, xr));
    if (process.env.CHECK_CAROUSEL_ONLY === '1') {
      evidence.inputs = [await select(page, 'v2-carousel-next'), await select(page, 'v2-carousel-next')];
      const selected = await page.waitForFunction(daily => {
        const hero = [...window.__integration.round5.kit.items].find(i => i.alive && !i.removing && i.key === 'v2-hero');
        const card = hero?.readPlaylist(), texture = card?.heroArtwork?.coverTexture;
        const part = window.__coverQA.current?.parts.find(p => p.key === 'v2-hero');
        if (card?.id !== daily && texture && texture === (hero.plateMat?.getParameter('uCover')?.data ?? hero.coverTexture) &&
            part?.compressed && part.width === 512 && part.name === card.name && performance.now() - window.__coverQA.current.ms > 600) return card.id;
        return false;
      }, evidence.home.daily);
      evidence.carouselId = await selected.jsonValue();
      evidence.carousel = await page.evaluate(() => window.__coverQA.snapshot());
      await page.screenshot({ path: join(dir, 'carousel.png') });
      await select(page, 'v2-hero');
      await page.waitForFunction(id => window.__integration.round5.route === 'preview' && window.__integration.round5.playlistId === id, evidence.carouselId);
      assert.equal(evidence.pageErrors, 0);
      evidence.completed = true;
      return evidence;
    }
    if (fault === 'delay') {
      const dailyLarge = await page.evaluate(() => {
        const daily = window.__integration.content.playlistOfTheDay;
        return new URL((daily.coverVariants ?? daily.maps[0].coverVariants).ktx512).pathname;
      });
      assert(evidence.pendingLarge.includes(dailyLarge), 'Daily hero was not intercepted');
    }
    await record('preview', await select(page, 'v2-hero'));
    if (fault === 'delay') {
      assert.equal(evidence.pageErrors, 0);
      evidence.completed = true;
      return evidence;
    }
    await record('global', await select(page, 'preview-results-global'), 'preview');
    const songId = evidence.home.songs[0];
    const songKey = `preview-song-${songId}`;
    // A peek at the row in the short XR viewport is not a selectable target.
    let previousY = null;
    for (let step = 0; step < 6; step++) {
      const settled = await page.waitForFunction(({ key, previousY }) => {
        const items = [...window.__integration.round5.kit.items];
        const item = name => items.find(p => (p.key ?? p.name) === name && p.alive && !p.removing);
        const song = item(key), down = item('preview-songs-down'), up = item('preview-songs-up');
        if (!song || (previousY !== null && (song.y === previousY || (down?.disabled && up?.disabled)))) return false;
        const clipped = song.scrollViewports?.some(v => song.y + song.h / 2 > v.y + v.h + .01);
        return { y: song.y, scroll: !!(clipped && song.disabled && down?.target?.live && !down.disabled) };
      }, { key: songKey, previousY });
      const { y, scroll } = await settled.jsonValue();
      await settled.dispose();
      console.log('First song position', songKey, y, { scroll });
      if (!scroll) break;
      previousY = y;
      await select(page, 'preview-songs-down');
    }
    await record('editor', await select(page, songKey), 'preview');
    assert.equal(await page.evaluate(() => window.__integration.round5.previewSnapshot.songId), songId);
    await select(page, 'preview-song-close');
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
    await select(page, 'v2-nav-library');
    await page.waitForFunction(() => window.__integration.round5.route === 'library');
    // Guest Recent is empty. Daily is the third Library radio and loads /v1/playlists.
    await record('library', await select(page, 'search-radio-2'));
    for (const [screen, index, path] of [['popular', 3, '/v1/playlists/popular'], ['forYou', 4, '/v1/workouts/for-you']]) {
      const key = `search-radio-${index}`;
      for (let n = 0; n < index; n++) {
        const visible = await page.evaluate(key => [...window.__integration.round5.kit.items].some(p =>
          p.key === key && p.alive && !p.removing && !p.hidden && !p.disabled), key);
        if (visible) break;
        await select(page, 'search-filter-down');
      }
      const [response, start] = await Promise.all([
        page.waitForResponse(r => r.request().method() === 'GET' && new URL(r.url()).pathname.endsWith(path)), select(page, key)]);
      const body = response.ok() ? await response.json() : null;
      if (screen === 'popular' ? !body?.playlists?.length : body?.state !== 'ready' || !body.workout?.songs?.length) {
        evidence.gaps.push({ screen, status: response.status(), reason: 'No Guest playlist returned' });
        continue;
      }
      if (screen === 'forYou' && ![body.workout, body.workout.songs[0]].some(item => item.cover || item.coverVariants)) {
        evidence.gaps.push({ screen, status: response.status(), reason: 'Guest workout and opener have no cover fields' });
        await page.waitForFunction(title => window.__coverQA.current?.parts.some(p => p.name === title), body.workout.title);
        await page.screenshot({ path: join(dir, 'forYou-placeholder.png') });
        continue;
      }
      await record(screen, start, 'library');
    }
    // An empty Search query prepends the loaded AeroBeat catalog to provider results.
    await record('search', await select(page, 'v2-nav-search'));
    await select(page, 'search-field');
    const field = page.locator('#search-v2-input');
    assert(await field.evaluate(el => el === document.activeElement));
    evidence.query = 'linkin park';
    const queryStart = await page.evaluate(() => performance.now());
    const [response] = await Promise.all([page.waitForResponse(r => {
      const u = new URL(r.url());
      return r.request().method() === 'GET' && u.pathname.startsWith('/search/text/') && u.searchParams.get('q') === evidence.query;
    }), (async () => {
      await page.keyboard.insertText(evidence.query);
      assert.equal(await field.inputValue(), evidence.query);
      await page.keyboard.press('Enter');
    })()]);
    const docs = (await response.json()).docs;
    assert(docs?.length, 'No BeatSaver search results');
    await select(page, 'search-tab-source');
    await select(page, 'search-radio-2'); // BeatSaver only, even if a Daily also matched.
    // Crawling has a converted version; the first result only had provider art.
    await record('songs', queryStart, 'search');
    const row = evidence.songs.parts.find(p => p.name === 'Crawling');
    const doc = docs[Number(row.key.slice('search-result-'.length))];
    assert.equal(row.name, doc.metadata?.songName?.trim() || doc.name.trim());
    await record('standalone', await select(page, row.key), 'preview');
    assert.equal(evidence.standalone.selected.toLowerCase(), `beatsaver:${doc.id}@${doc.versions[0].hash}`.toLowerCase());
    assert.equal(evidence.pageErrors, 0);
    evidence.completed = true;
  } finally {
    if (!evidence.completed) await page.screenshot({ path: join(dir, 'failure.png'), timeout: 5000 }).catch(() => {});
    evidence.trace = await page.evaluate(() => window.__coverQA.finish()).catch(() => null);
    if (evidence.trace && evidence.screens) {
      evidence.summary = summarize(evidence);
      console.table(evidence.summary);
      if (evidence.gaps.length) console.warn(dir, evidence.gaps);
    }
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
    const [baseline, candidate] = await Promise.all([reference, dir].map(async folder => JSON.parse(await readFile(join(folder, 'manifest.json'), 'utf8'))));
    for (const route of new Set([...baseline.screens, ...candidate.screens])) {
      if (!baseline[route] || !candidate[route]) {
        metrics[route] = { gap: 'Missing matched Guest feed' };
        continue;
      }
      if (route === 'standalone') assert.equal(candidate[route].selected, baseline[route].selected, 'Search version changed');
      const files = await Promise.all([reference, dir].map(async folder => (await readFile(join(folder, `${route}.png`))).toString('base64')));
      const { png, ...metric } = await page.evaluate(async files => {
        const [a, b] = await Promise.all(files.map(async file => createImageBitmap(await (await fetch(`data:image/png;base64,${file}`)).blob())));
        if (a.width !== b.width || a.height !== b.height) throw Error('Screenshot size changed');
        const canvas = document.createElement('canvas');
        canvas.width = a.width; canvas.height = a.height;
        const g = canvas.getContext('2d');
        const pixels = image => { g.drawImage(image, 0, 0); return g.getImageData(0, 0, a.width, a.height); };
        const before = pixels(a).data, result = pixels(b), after = result.data;
        // A build badge can survive even when the XR scene is entirely black.
        const flat = data => {
          const start = Math.floor(a.height / 4) * a.width * 4;
          for (let i = start; i < data.length - start; i += 4) {
            if (data[i] !== data[start]) return false;
          }
          return true;
        };
        const invalid = [before, after].map(flat);
        if (invalid.some(Boolean)) return { invalid: 'Flat capture', reference: invalid[0], candidate: invalid[1] };
        let differing = 0;
        for (let i = 0; i < after.length; i += 4) {
          const changed = Math.max(...[0, 1, 2].map(c => Math.abs(before[i + c] - after[i + c]))) > 40;
          if (changed) differing++;
          else after[i] = after[i + 1] = after[i + 2] = 170 + (after[i] + after[i + 1] + after[i + 2]) / 9;
          if (changed) { after[i] = 255; after[i + 1] = after[i + 2] = 0; }
        }
        g.putImageData(result, 0, 0);
        return { png: canvas.toDataURL().split(',')[1], differing, ratio: differing / (a.width * a.height) };
      }, files);
      if (metric.invalid) {
        metrics[route] = metric;
        console.error(dir, route, metric);
        process.exitCode = 1; // Finish independent probes without passing this run.
        continue;
      }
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
    if (process.env.CHECK_CAROUSEL_ONLY === '1') {
      const context = await browser.newContext({ viewport, serviceWorkers: 'block', recordVideo: { dir: root, size: viewport } });
      try { await journey(context, entries[1], join(root, `${lane}-carousel`), lane === 'iwer', 512); }
      finally { await context.close(); }
      continue;
    }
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
      await journey(context, entries[1], join(root, `${lane}-delay`), lane === 'iwer', 256, 'delay');
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
