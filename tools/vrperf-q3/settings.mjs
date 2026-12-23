const { chromium } = await import(new URL('../../aerobeat-web-assembly-menu-integration/node_modules/playwright/index.mjs', import.meta.url).href);
const b = await chromium.connectOverCDP('http://127.0.0.1:39223');
const p = b.contexts().flatMap((c) => c.pages()).find((x) => x.url().includes('/review/latest-game/integration.html'));
console.log(JSON.stringify(await p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/video|preview|lane|mode|playInPlaylist/i.test(k)) o[k] = localStorage.getItem(k).slice(0, 400); }
  const x = window.__integration; return { ls: o, route: x.round5.route, media: [...document.querySelectorAll('*')].flatMap((e) => e.shadowRoot ? [...e.shadowRoot.querySelectorAll('video')] : []).map((v) => ({ src: v.currentSrc.slice(-60), paused: v.paused })) }; }), null, 1));
await b.close();
