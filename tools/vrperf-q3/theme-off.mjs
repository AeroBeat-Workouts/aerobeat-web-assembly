// node theme-off.mjs <playlistId>: turns "Play in this playlist's theme" off for one playlist in the
// Latest tab (the same local setting the Preview toggle writes). Run through device.sh.
const id = process.argv[2]; if (!id) throw Error('playlist id needed');
const { chromium } = await import(new URL('../../aerobeat-web-assembly-menu-integration/node_modules/playwright/index.mjs', import.meta.url).href);
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${process.env.VRPERF_PORT ?? '39223'}`);
const base = 'https://www.aerobeat-workouts.com/review/latest-game/integration.html';
const pages = browser.contexts().flatMap((c) => c.pages()).filter((x) => x.url().split('#')[0].split('?')[0] === base);
if (pages.length !== 1) throw Error(`expected one Latest tab, found ${pages.length}`);
console.log(await pages[0].evaluate((id) => {
  const k = 'aerobeat.playInPlaylistTheme', before = localStorage.getItem(k);
  let v = {}; try { v = JSON.parse(before ?? '{}') ?? {}; } catch {}
  v[id] = false; localStorage.setItem(k, JSON.stringify(v));
  return { before, after: localStorage.getItem(k) };
}, id));
await browser.close();
