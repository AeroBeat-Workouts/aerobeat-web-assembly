// node lists.mjs: read-only list of loaded playlists and songs (video flags) in the Latest tab.
const { chromium } = await import(new URL('../../aerobeat-web-assembly-menu-integration/node_modules/playwright/index.mjs', import.meta.url).href);
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${process.env.VRPERF_PORT ?? '39223'}`);
const base = 'https://www.aerobeat-workouts.com/review/latest-game/integration.html';
const p = browser.contexts().flatMap((c) => c.pages()).find((x) => x.url().split('#')[0].split('?')[0] === base);
console.log(JSON.stringify(await p.evaluate(() => {
  const c = window.__integration.content;
  const all = [c.playlistOfTheDay, ...(c.recommended ?? []), ...Object.values(c).filter(Array.isArray).flat()].filter((l) => l && l.maps);
  const seen = new Set();
  return all.filter((l) => !seen.has(l.id) && seen.add(l.id)).map((l) => ({ id: l.id, title: l.title ?? l.name, themeId: l.themeId ?? null,
    maps: l.maps.map((m) => ({ id: String(m.mapId ?? m.id), song: m.songName, video: Object.keys(m).filter((k) => /video|youtube/i.test(k)).reduce((o, k) => ({ ...o, [k]: m[k] }), {}) })) }));
}), null, 1));
await browser.close();
