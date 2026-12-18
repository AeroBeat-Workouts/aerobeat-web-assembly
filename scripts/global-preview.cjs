// Guest Home → Playlist Preview → Global. Fixture rows are local layout checks only.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { BASE_URL: base, SHOTS_OUT: out, CHROMIUM_PATH, DEMO, LOCAL_ROWS } = process.env;
const demo = DEMO === '1';
if (LOCAL_ROWS) assert.equal(new URL(base).hostname, 'localhost');
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: CHROMIUM_PATH,
    args: ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const phone of [false, true]) {
      const lane = phone ? 'phone' : 'desktop';
      const page = await browser.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, hasTouch: phone });
      const errors = [], responses = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', r => { if (r.url().includes('/v1/leaderboards/') && r.request().method() === 'GET') responses.push(r); });
      if (LOCAL_ROWS) await page.route('**/v1/leaderboards/**', route => route.fulfill({
        headers: { 'access-control-allow-origin': new URL(base).origin },
        json: { rows: Array.from({ length: 10 }, (_, i) => ({ handle: ['Nova','Orion','Lyra','Echo','Jules','Sky','Aria','Cobalt','River','Avery'][i], rank: i === 2 ? 2 : i + 1, points: 1234567 - (i === 2 ? 1 : i) * 12345 })) }
      }));
      async function targets() {
        return page.evaluate(() => {
          const x = window.__ml || window.__integration, kit = x?.round5?.kit || x?.kit, t = x?.menu?.hands.targetsOnScreen();
          return Object.fromEntries([...(kit?.items || [])].filter(i => i.alive && !i.hidden && !i.removing && i.root.enabled && i.show > .95)
            .map(i => [i.key, t?.[i.id] && !i.disabled ? [(t[i.id].left + t[i.id].right) / 2, (t[i.id].top + t[i.id].bottom) / 2] : null]));
        });
      }
      async function click(key) {
        const point = (await targets())[key]; assert.ok(point, `${lane}: missing ${key}`);
        if (phone) await page.touchscreen.tap(...point); else { await page.mouse.click(...point); await page.mouse.move(1439, 500); }
        await page.waitForTimeout(1800);
      }
      try {
        await page.goto(base + (demo ? '?review=home-v2&screen=home-v2' : 'integration.html'), { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => window.__ml?.kit || window.__integration?.round5?.kit, null, { timeout: 90000 });
        await page.waitForTimeout(5000);
        if (!demo) {
          if (phone) for (let i = 0; i < 4 && !(await targets())['setup-mouse']; i++) await click('setup-down');
          await click('setup-mouse'); await click('mouse-next');
          await page.evaluate(() => window.__integration.contentShown.then(() => true));
          assert.equal(await page.evaluate(() => !!window.__integration.auth.athlete), false);
        }
        await page.waitForFunction(() => {
          const x = window.__ml || window.__integration, kit = x?.round5?.kit || x?.kit;
          return [...(kit?.items || [])].some(i => i.key === 'v2-hero' && i.alive && !i.hidden && i.root.enabled && i.show > .95);
        }, null, { timeout: 60000 });
        await click('v2-hero');
        if (phone && (await targets())['preview-tab-results']) await click('preview-tab-results');
        await click('preview-results-global');
        const global = await targets();
        assert.equal(global['preview-results-board'], null, 'Global does not prompt for sign-in');
        await page.screenshot({ path: `${out}/${lane}-global.png` });
        if (!demo) {
          const response = responses.at(-1);
          assert.ok(response, 'Guest GET'); assert.equal(response.status(), 200);
          const url = new URL(response.url());
          for (const field of ['mode', 'difficulty', 'provider']) assert.ok(url.searchParams.get(field));
          const { rows } = await response.json(); assert.ok(Array.isArray(rows) && rows.length <= 10);
          if (LOCAL_ROWS) assert.equal(rows.length, 10);
          console.log(lane, url.pathname, url.search, rows.length, 'rows');
        }
        await click('preview-results-friends');
        assert.ok((await targets())['preview-results-board'], 'Friends restores sign-in');
        await click('preview-results-global');
        assert.equal((await targets())['preview-results-board'], null, 'Global remains read-only');
        await click('preview-results-personal');
        assert.deepEqual(errors, []); console.log('PASS Guest', lane);
      } catch (error) {
        console.error(lane, error.stack, errors, Object.keys(await targets())); process.exitCode = 1;
        await page.screenshot({ path: `${out}/${lane}-failure.png` });
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
