// Budget meter (theme kit checklist line 10): checks a theme against the Quest 2 budget.
//
//   node design/theme-pipeline/budget.mjs <theme.json> <url | theme-repo-dir | review-copy-dir> [options]
//     --assets DIR      folder the manifest's asset URLs are relative to (default: the manifest's folder)
//     --map id=a+b,...  scene entity names for a manifest element (default: an entity named like the element id)
//     --frame FILE      a quest2-frame.mjs JSON result to fold in as frameMsQuest2
//     --out FILE        also write the JSON result to FILE
//   Exit 0 when everything is within budget, 1 when anything is over, 2 on a harness error.
//
// Two halves:
//   1. Download size: every manifest asset, its bytes read from disk when the file is found
//      (otherwise the declared bytes, flagged), summed by tier: core <= 8 MiB, total <= 25 MiB.
//   2. In the browser (real GPU, 1600x1000, the menu's home screen), from the PlayCanvas app the
//      page exposes as window.__menu.app:
//        - triangles (index count / 3) and draw calls (one per mesh instance per view) of everything
//          visible at once, menu included (the contract counts the whole visible scene, not only theme
//          scenery) vs <= 100k triangles and <= 80 draw calls, at the peak of about 80 samples over 8 s
//          (ambient things such as bubbles and ripples come and go). The JSON keeps a per-group
//          breakdown: scenery (the theme), menu (the menu targets, window.__menu.targets[].root) and
//          other (the VR exit button, the webcam wrist markers and the athlete rig);
//        - whole frame, for reference: app.stats draw calls as rendered;
//        - GPU texture memory: peak PlayCanvas device allocation (device._vram.tex), <= 96 MiB
//          for the WHOLE page, including menu canvases, covers, scenery and runtime textures.
//          Shared maps (including the panorama) are allocated once, not summed per material.
//          Scenery-only texture bytes remain diagnostic, never the gated value. Missing device
//          allocation is a harness error, not a pass. Coordinator ruling 2026-12-02 (Bead qoql):
//          Winter's 111.8 MiB page exceeded the cap despite its ~36 MiB scenery-only result;
//        - hero assets: for each manifest element placed as geometry or impostor, the triangles and the
//          largest texture on its entities' materials vs <= 20k triangles and <= 2048 px, <= 8 MiB.
//          The theme's environment panorama is not a hero texture: many materials sample it for
//          reflection and refraction, so it is counted once, under theme textures, and skipped here.
//          It is the texture whose image URL matches a manifest environment.panorama[].url; when none
//          matches (say the theme built it from a canvas), the texture bound as the sky's uSky (or the
//          sky material's largest texture).
//   node design/theme-pipeline/budget.mjs --selftest   checks the panorama URL matching.
// Limits come from the theme kit contract (themeKitQuest2Budget) when it can be imported.
import { launchGpu, target, round, arg, positional } from './lib.mjs';
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';

const MiB = 1024 * 1024;

/** True when a texture's image URL is the manifest panorama URL (relative to the theme, or absolute). */
export function isPanoramaUrl(textureUrl, panoramaUrl) {
  if (!textureUrl || !panoramaUrl || /^(data|blob):/.test(textureUrl)) return false;
  const path = (u) => { try { return decodeURIComponent(new URL(u, 'http://x/').pathname); } catch { return null; } };
  const tex = path(textureUrl), want = path(panoramaUrl.replace(/^\.\//, ''))?.replace(/^\/+/, '');
  return Boolean(tex && want && (tex === '/' + want || tex.endsWith('/' + want)));
}

/** Use actual whole-device allocation, never scenery-only bytes or per-material sums. */
export function wholePageTextureBytes(scene) {
  const bytes = scene.allTextureBytes;
  if (!Number.isFinite(bytes) || bytes < 0) throw new Error('PlayCanvas whole-page GPU texture allocation unavailable');
  return bytes;
}

if (process.argv.includes('--selftest')) {
  const cases = [
    ['http://127.0.0.1:4000/aerobeat-theme-frutiger-aqua/assets/sky-kloofendal48-upper.jpg', 'assets/sky-kloofendal48-upper.jpg', true],
    ['http://127.0.0.1:4000/t/assets/sky/winter%20holidays-360-4k.webp', './assets/sky/winter holidays-360-4k.webp', true],
    ['http://h/t/assets/sky-kloofendal48-upper.jpg?v=2', 'assets/sky-kloofendal48-upper.jpg', true],
    ['https://cdn.example/t/assets/pano.webp', 'https://cdn.example/t/assets/pano.webp', true],
    ['http://h/t/assets/my-sky-kloofendal48-upper.jpg', 'assets/sky-kloofendal48-upper.jpg', false],
    ['http://h/t/assets/bubble.png', 'assets/sky-kloofendal48-upper.jpg', false],
    ['data:image/png;base64,AAAA', 'assets/sky.jpg', false], [null, 'assets/sky.jpg', false],
  ];
  let failed = 0;
  for (const [u, p, want] of cases) { const got = isPanoramaUrl(u, p), ok = got === want; if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${u} vs ${p} -> ${got}`); }
  const textureCases = [
    ['Winter over cap despite small scenery', { allTextureBytes: 111.8 * MiB, textureBytes: 36 * MiB }, 111.8 * MiB, true],
    ['shared panorama is not added again', { allTextureBytes: 80 * MiB, textureBytes: 36 * MiB }, 80 * MiB, false],
    ['exact cap is allowed', { allTextureBytes: 96 * MiB }, 96 * MiB, false],
  ];
  for (const [name, scene, want, over] of textureCases) {
    const got = wholePageTextureBytes(scene), ok = got === want && (got > 96 * MiB) === over;
    if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`);
  }
  const invalid = [undefined, null, NaN, Infinity, -1];
  for (const allTextureBytes of invalid) {
    let rejected = false;
    try { wholePageTextureBytes({ allTextureBytes, textureBytes: 36 * MiB }); } catch { rejected = true; }
    if (!rejected) failed++; console.log(`${rejected ? 'ok  ' : 'FAIL'} unavailable/invalid allocation rejected: ${allTextureBytes}`);
  }
  console.log(failed ? `${failed} failed` : `all ${cases.length + textureCases.length + invalid.length} passed`);
  process.exit(failed ? 1 : 0);
}
let limits = {
  coreBytes: 8 * MiB, totalBytes: 25 * MiB, gpuTextureBytes: 96 * MiB, triangles: 100_000, drawCalls: 80,
  heroAsset: { triangles: 20_000, textureSize: 2048, gpuBytes: 8 * MiB }, frameMs: 13.9,
};
let limitsFrom = 'plan section 1 (contract not found)';
for (const p of ['../../../aerobeat-web-contracts-theme-kit/src/theme-kit-contracts.js', '../../../aerobeat-web-contracts/src/theme-kit-contracts.js']) {
  try { const m = await import(p); if (m.themeKitQuest2Budget) { limits = m.themeKitQuest2Budget; limitsFrom = p.split('/')[3] + '/src/theme-kit-contracts.js themeKitQuest2Budget'; break; } } catch { /* next */ }
}

const [manifestPath, where] = positional();
if (!manifestPath || !where) { console.error('usage: node budget.mjs <theme.json> <url | theme dir> [--assets DIR] [--map id=a+b] [--frame FILE] [--out FILE]'); process.exit(2); }
const out = arg('--out');
let server = null, browser = null;
try {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const assetDir = resolve(arg('--assets', dirname(resolve(manifestPath))));
  const map = Object.fromEntries((arg('--map', '') || '').split(',').filter(Boolean).map((kv) => { const [k, v] = kv.split('='); return [k, v.split('+')]; }));

  // 1. download size
  const assets = (manifest.assets ?? []).map((a) => {
    let bytes = a.bytes, source = 'declared';
    try { bytes = statSync(join(assetDir, a.url)).size; source = 'file'; } catch { /* not on disk */ }
    return { url: a.url, tier: a.tier, bytes, declared: a.bytes, source };
  });
  const coreBytes = assets.filter((a) => a.tier === 'core').reduce((s, a) => s + a.bytes, 0);
  const totalBytes = assets.reduce((s, a) => s + a.bytes, 0);

  // 2. in the browser
  const t = await target(where); server = t.server;
  browser = await launchGpu();
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(t.url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__compReady === true, null, { timeout: 120000 });
  await page.waitForFunction(() => !window.__menu.moving, null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const heroes = (manifest.elements ?? []).filter((e) => e.placement !== 'skybox').map((e) => ({ id: e.id, names: map[e.id] ?? [e.id] }));
  const scene = await page.evaluate(async (heroes) => {
    const m = window.__menu, app = m.app, device = app.graphicsDevice;
    // Groups: menu = the menu targets; other = runtime meshes that are neither theme nor menu target
    // (VR exit button, webcam wrist markers from theme.wrist.build, athlete rig); scenery = the rest.
    const menuRoots = new Set(m.targets.map((o) => o.root).filter(Boolean));
    const otherRoots = new Set([app.root.findByName('exit-vr'), app.root.findByName('athlete')].filter(Boolean));
    app.root.forEach((e) => { if (e.name === 'wrist' && e.parent === app.root) otherRoots.add(e); });
    const groupOf = (e) => { for (let p = e; p; p = p.parent) { if (menuRoots.has(p)) return 'menu'; if (otherRoots.has(p)) return 'other'; } return 'scenery'; };
    const tris = (mi) => { const pr = mi.mesh.primitive[0]; const n = pr.count ?? 0; return pr.type === 4 ? n / 3 : Math.max(0, n - 2); };
    const texturesOf = (mi) => {
      const out = new Set(), mat = mi.material;
      for (const p of Object.values(mat.parameters ?? {})) { const d = p?.data ?? p; if (d && typeof d === 'object' && 'width' in d && 'gpuSize' in d) out.add(d); }
      for (const k of Object.keys(mat)) { const d = mat[k]; if (d && typeof d === 'object' && 'width' in d && 'gpuSize' in d) out.add(d); }
      for (const p of Object.values(mi.parameters ?? {})) { const d = p?.data; if (d && typeof d === 'object' && 'width' in d && 'gpuSize' in d) out.add(d); }
      return out;
    };
    // Ambient things come and go (bubbles regrow, ripples fade): sample the enabled set over ~8 s
    // and keep the peak frame (the most mesh instances, all groups) for the counts.
    const scan = () => { const list = []; app.root.forEach((e) => { if (e.render && e.enabled && e.render.enabled && e.enabledInHierarchy !== false) for (const mi of e.render.meshInstances) if (mi.visible !== false) list.push({ e, mi, group: groupOf(e) }); }); return list; };
    let allTextureBytes = 0;
    const sampleTextureBytes = () => {
      const bytes = device._vram?.tex;
      if (!Number.isFinite(bytes) || bytes < 0) throw new Error('PlayCanvas whole-page GPU texture allocation unavailable');
      allTextureBytes = Math.max(allTextureBytes, bytes);
    };
    sampleTextureBytes();
    let instances = scan(), samples = 1;
    for (const until = performance.now() + 8000; performance.now() < until; samples++) {
      await new Promise((ok) => setTimeout(ok, 100));
      const now = scan();
      sampleTextureBytes();
      if (now.length > instances.length) instances = now;
    }
    const scenery = instances.filter((x) => x.group === 'scenery');
    const groups = {};
    for (const g of ['scenery', 'menu', 'other']) groups[g] = { triangles: 0, drawCalls: 0, byEntity: {} };
    for (const x of instances) {
      const g = groups[x.group], t = tris(x.mi), k = x.e.name;
      g.triangles += t; g.drawCalls++;
      g.byEntity[k] ??= { n: 0, tris: 0 }; g.byEntity[k].n++; g.byEntity[k].tris += t;
    }
    let totalTris = 0; for (const g of Object.values(groups)) { g.triangles = Math.round(g.triangles); totalTris += g.triangles; }
    // Theme scenery textures: every texture a scenery mesh instance samples (its material and instance
    // parameters) plus the global shader uniforms (device.scope), where themes bind shared maps such as
    // the panorama. Diagnostic only: the cap uses peak whole-device allocation, menu included.
    const isTex = (d) => d && typeof d === 'object' && 'width' in d && 'gpuSize' in d;
    const sceneryTex = new Set(); for (const x of scenery) for (const tx of texturesOf(x.mi)) sceneryTex.add(tx);
    for (const v of (device.scope.variables?.values?.() ?? Object.values(device.scope.variables ?? {}))) if (isTex(v?.value)) sceneryTex.add(v.value);
    let sceneryTexBytes = 0; for (const tx of sceneryTex) sceneryTexBytes += tx.gpuSize;
    // whole rendered frame (both menu and scenery), averaged over a few frames
    let calls = 0, k = 0;
    await new Promise((ok) => { const on = () => { calls = Math.max(calls, app.stats.drawCalls.total); if (++k >= 30) { app.off('frameend', on); ok(); } }; app.on('frameend', on); });
    sampleTextureBytes();
    // Texture table for the hero check and the panorama match (Node decides which one is the panorama).
    const texIds = new Map(), texInfo = [];
    const idOf = (tx) => {
      if (!texIds.has(tx)) {
        const src = tx._levels?.[0] ?? tx.getSource?.();
        const url = src && typeof src === 'object' && !Array.isArray(src) ? (src.currentSrc || src.src || null) : null;
        texIds.set(tx, texInfo.length);
        texInfo.push({ id: texInfo.length, name: tx.name ?? null, width: tx.width, height: tx.height, gpuSize: tx.gpuSize, url });
      }
      return texIds.get(tx);
    };
    for (const tx of sceneryTex) idOf(tx);
    // The sky's texture (fallback panorama): the sky material's uSky, else its largest texture.
    const skyIds = [];
    const skyMi = app.root.findByName('sky')?.render?.meshInstances?.[0];
    if (skyMi) {
      const bound = skyMi.material.getParameter?.('uSky')?.data;
      const cands = isTex(bound) ? [bound] : [...texturesOf(skyMi)].sort((a, b) => b.width * b.height - a.width * a.height).slice(0, 1);
      for (const tx of cands) skyIds.push(idOf(tx));
    }
    const hero = heroes.map((h) => {
      const list = instances.filter((x) => h.names.includes(x.e.name) || (x.e.parent && h.names.includes(x.e.parent.name)));
      let t = 0; const ids = new Set();
      for (const x of list) { t += tris(x.mi); for (const tex of texturesOf(x.mi)) ids.add(idOf(tex)); }
      return { id: h.id, entities: h.names, meshInstances: list.length, triangles: Math.round(t), textureIds: [...ids] };
    });
    return {
      triangles: totalTris, drawCalls: instances.length, groups,
      frameDrawCalls: calls, allTextureBytes, sceneryTextures: sceneryTex.size, sceneryTextureBytes: sceneryTexBytes,
      textures: device.textures?.length ?? null, hero, samples, texInfo, skyIds,
    };
  }, heroes);
  scene.textureBytes = wholePageTextureBytes(scene);

  // The environment panorama is counted once, under theme textures, never against a hero prop.
  const panoUrls = (manifest.environment?.panorama ?? []).map((p) => p.url).filter(Boolean);
  let panoIds = scene.texInfo.filter((x) => panoUrls.some((u) => isPanoramaUrl(x.url, u))).map((x) => x.id), panoBy = 'manifest url';
  if (!panoIds.length) { panoIds = scene.skyIds; panoBy = panoIds.length ? 'sky texture' : 'not found'; }
  const panoSet = new Set(panoIds);
  for (const h of scene.hero) {
    const own = h.textureIds.filter((i) => !panoSet.has(i)).map((i) => scene.texInfo[i]);
    h.textureSize = own.reduce((m, x) => Math.max(m, x.width, x.height), 0);
    h.textureGpuBytes = own.reduce((s, x) => s + x.gpuSize, 0);
    h.panoramaSkipped = h.textureIds.some((i) => panoSet.has(i));
    h.textures = own.map((x) => ({ url: x.url, name: x.name, width: x.width, height: x.height, gpuBytes: x.gpuSize }));
    delete h.textureIds;
  }
  const environmentPanorama = { by: panoBy, manifestUrls: panoUrls, textures: panoIds.map((i) => scene.texInfo[i]).map((x) => ({ url: x.url, name: x.name, width: x.width, height: x.height, gpuBytes: x.gpuSize })) };

  let frameMsQuest2 = null;
  const frameFile = arg('--frame');
  if (frameFile) frameMsQuest2 = JSON.parse(readFileSync(frameFile, 'utf8')).frameMs;

  const over = [];
  const check = (name, value, limit) => { if (value !== null && value > limit) over.push(`${name} ${value} > ${limit}`); };
  check('coreBytes', coreBytes, limits.coreBytes);
  check('totalBytes', totalBytes, limits.totalBytes);
  check('gpuTextureBytes', scene.textureBytes, limits.gpuTextureBytes);
  check('triangles', scene.triangles, limits.triangles);
  check('drawCalls', scene.drawCalls, limits.drawCalls);
  if (frameMsQuest2 !== null) check('frameMsQuest2', frameMsQuest2, limits.frameMs);
  for (const h of scene.hero) {
    check(`hero ${h.id} triangles`, h.triangles, limits.heroAsset.triangles);
    check(`hero ${h.id} textureSize`, h.textureSize, limits.heroAsset.textureSize);
    check(`hero ${h.id} textureGpuBytes`, h.textureGpuBytes, limits.heroAsset.gpuBytes);
  }
  const missingHeroes = scene.hero.filter((h) => h.meshInstances === 0).map((h) => h.id);
  const pass = over.length === 0 && errors.length === 0;
  const result = {
    tool: 'budget', manifest: resolve(manifestPath), theme: manifest.id, url: t.url, limitsFrom,
    measured: {
      coreBytes, totalBytes, gpuTextureBytes: scene.textureBytes, triangles: scene.triangles, drawCalls: scene.drawCalls,
      frameMsQuest2, heroAssets: scene.hero.map((h) => ({ id: h.id, triangles: h.triangles, textureSize: h.textureSize })),
    },
    limits: { coreBytes: limits.coreBytes, totalBytes: limits.totalBytes, gpuTextureBytes: limits.gpuTextureBytes, triangles: limits.triangles, drawCalls: limits.drawCalls, heroAsset: limits.heroAsset, frameMs: limits.frameMs },
    detail: {
      assets, coreMiB: round(coreBytes / MiB), totalMiB: round(totalBytes / MiB), gpuTextureMiB: scene.textureBytes === null ? null : round(scene.textureBytes / MiB),
      texturesOnGpu: scene.textures, allTextureMiB: scene.allTextureBytes === null ? null : round(scene.allTextureBytes / MiB),
      sceneryTextures: scene.sceneryTextures, sceneryTextureMiB: round(scene.sceneryTextureBytes / MiB),
      textureBudgetScope: 'whole-page peak device allocation (menu included)', wholeFrameDrawCalls: scene.frameDrawCalls,
      groups: Object.fromEntries(Object.entries(scene.groups).map(([g, v]) => [g, { triangles: v.triangles, drawCalls: v.drawCalls }])),
      sceneryByEntity: scene.groups.scenery.byEntity, menuByEntity: scene.groups.menu.byEntity, otherByEntity: scene.groups.other.byEntity,
      heroAssets: scene.hero, environmentPanorama,
      heroesNotFound: missingHeroes, declaredOnly: assets.filter((a) => a.source === 'declared').map((a) => a.url),
    },
    over, pass, errors,
  };
  const json = JSON.stringify(result, null, 1);
  console.log(json);
  if (out) writeFileSync(out, json + '\n');
  console.error(`${pass ? 'PASS' : 'FAIL'} budget: core ${result.detail.coreMiB} MiB, total ${result.detail.totalMiB} MiB, textures ${result.detail.gpuTextureMiB} MiB whole page (${result.detail.sceneryTextureMiB} MiB scenery diagnostic), visible ${scene.triangles} tris / ${scene.drawCalls} draws (${Object.entries(scene.groups).map(([g, v]) => `${g} ${v.triangles}/${v.drawCalls}`).join(', ')}); panorama ${environmentPanorama.textures.map((x) => `${x.width}x${x.height}`).join('+') || 'none'} (${panoBy}, counted in theme textures, not heroes)${over.length ? '; over: ' + over.join('; ') : ''}${missingHeroes.length ? `; hero entities not found: ${missingHeroes.join(', ')} (use --map)` : ''}`);
  await browser.close(); server?.close();
  process.exit(pass ? 0 : 1);
} catch (e) {
  console.error('ERROR', e.stack ?? e.message);
  await browser?.close(); server?.close();
  process.exit(2);
}
