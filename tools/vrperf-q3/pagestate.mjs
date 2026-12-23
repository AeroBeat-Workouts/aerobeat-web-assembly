const { chromium } = await import(new URL('../../aerobeat-web-assembly-menu-integration/node_modules/playwright/index.mjs', import.meta.url).href);
const b = await chromium.connectOverCDP('http://127.0.0.1:39223');
const p = b.contexts().flatMap((c) => c.pages()).filter((x) => x.url().includes('aerobeat'));
console.log(p.map((x) => x.url()), await p[0].evaluate(() => ({ route: window.__integration.round5.route, theme: window.__integration.menu.theme?.id, prefs: localStorage.getItem('aerobeat.previewChoices.v1') })));
await b.close();
