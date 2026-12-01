// Browser probe for the menu runtime's host hooks (src/menu/runtime.js): onItem, setPlace, goTo
// on place ids and setContent. It serves a page that runs THIS checkout's src/menu with the
// helvetica-aqua theme (sibling repo) and the prototype playlists, then drives it by mouse clicks:
//   1. setPlace a "results" place (hero art + lines, three items) and goTo it; unknown ids are ignored.
//   2. click a result item: onItem fires once with the item as given; the fourth bubble stays hidden.
//   3. on a playlist preview, a song item passes its map entry and "+N more" passes null.
//   4. Back returns home; replacing a place does not leak textures.
//   5. setContent with renamed playlists (called while the menu moves, so it queues): home shows
//      the new names, and Play reports the new playlist.
// Usage: node scripts/probe-menu-hooks.mjs   (writes .tmp/probe-menu-hooks-*.png; exit 1 on failure)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { mkdirSync } from "node:fs";
import { extname, join, normalize, resolve, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = resolve(repo, "..");
const self = basename(repo);
const theme = "aerobeat-theme-helvetica-aqua";
const out = join(repo, ".tmp");
mkdirSync(out, { recursive: true });

const page = `<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;height:100%;overflow:hidden}canvas{width:100%;height:100%;display:block}</style>
<script type="importmap">{ "imports": {
  "playcanvas": "/${theme}/node_modules/playcanvas/build/playcanvas.min.mjs",
  "@aerobeat/web-contracts/menu-theme-contracts": "/aerobeat-web-contracts/src/menu-theme-contracts.js",
  "@aerobeat/menu": "/${self}/src/menu/index.js",
  "@aerobeat/theme": "/${theme}/src/index.js"
} }</script></head><body><canvas id="c"></canvas>
<script src="/${self}/design/hand-ui/assets/data.js"></script>
<script type="module">
import * as pc from "playcanvas";
import { createMenu } from "@aerobeat/menu";
import base from "@aerobeat/theme";
const covers = new URL("/${self}/design/hand-ui/assets/", location.href);
// record what the theme is asked to draw (titles and whether the hero got art)
window.__drawn = [];
const art = Object.fromEntries(Object.entries(base.art).map(([k, fn]) => [k, (spec) => {
  window.__drawn.push({ kind: k, title: spec.title, art: Array.isArray(spec.art) ? spec.art.filter(Boolean).length : spec.art ? 1 : 0 });
  return fn(spec);
}]));
window.__items = []; window.__plays = [];
const menu = await createMenu({
  pc, canvas: document.getElementById("c"), theme: { ...base, art }, content: window.AEROBEAT_PROTOTYPE,
  coverUrl: (p) => new URL(p, covers).href,
  onItem: (item) => window.__items.push(item),
  onPlay: (item) => window.__plays.push({ index: item.index, name: item.name, playlist: item.playlist.name }),
});
window.__menu = menu; window.__pc = pc; window.__covers = covers.href;
window.__ready = true;
</script></body></html>`;

const types = { ".html": "text/html", ".mjs": "text/javascript", ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".otf": "font/otf", ".json": "application/json" };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname));
  if (path === "/probe.html") { res.writeHead(200, { "content-type": "text/html" }); res.end(page); return; }
  const file = join(root, path);
  if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
  try { const body = await readFile(file); res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", () => ok(undefined)));
const url = `http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}/probe.html`;

const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
/** @type {string[]} */
const errors = [];
tab.on("pageerror", (e) => errors.push(e.message));
tab.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
let failed = false;
/** @param {boolean} ok @param {string} what @param {unknown} [detail] */
const expect = (ok, what, detail) => { if (!ok) failed = true; console.log(`${ok ? "OK  " : "FAIL"} ${what}${detail === undefined ? "" : ": " + JSON.stringify(detail)}`); };
const idle = () => tab.waitForFunction(() => window.__menu.targets.every((o) => !o.visible || o.live) && !window.__menu.moving, null, { timeout: 15000 });
const screenId = () => tab.evaluate(() => window.__menu.screen.id);
const visible = () => tab.evaluate(() => window.__menu.targets.filter((o) => o.visible).map((o) => o.name));
/** Clicks a target's centre, then moves the pointer off the menu. @param {string} name */
async function click(name) {
  const r = await tab.evaluate((n) => window.__menu.hands.targetsOnScreen()[n], name);
  if (!r) throw new Error(`target ${name} is not on screen`);
  await tab.mouse.click((r.left + r.right) / 2, (r.top + r.bottom) / 2);
  await tab.mouse.move(800, 990);
}
const textures = () => tab.evaluate(() => { const t = window.__menu.app.graphicsDevice.textures; return t.size ?? t.length; });

try {
  await tab.goto(url, { waitUntil: "load" });
  await tab.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  await tab.mouse.move(800, 990);
  await idle();
  expect(await screenId() === "home", "menu starts home");

  // 1. a results place
  const resultsSpec = () => ({
    title: "Results", lines: ["Score 9001", "Great run"], art: window.__covers + "covers/playlist-sonic.jpg",
    items: [{ title: "Again" }, { title: "Home", sub: "Back to the start" }, { title: "His World", art: window.__covers + "covers/playlist-sonic.jpg" }]
  });
  await tab.evaluate(async (spec) => { window.__drawn.length = 0; await window.__menu.setPlace("results", eval(`(${spec})`)()); }, resultsSpec.toString());
  const drawn = await tab.evaluate(() => window.__drawn);
  expect(drawn.some((d) => d.kind === "info" && d.title === "Results" && d.art === 1), "art.info drew the results hero with its art", drawn.find((d) => d.kind === "info"));
  expect(drawn.some((d) => d.kind === "song" && d.title === "His World" && d.art === 1), "an item with art is drawn with art.song");
  expect(drawn.filter((d) => d.kind === "label").map((d) => d.title).join() === "Again,Home", "items without art are drawn with art.label");
  expect(await tab.evaluate(() => window.__menu.goTo({ id: "nowhere" })) === false && await screenId() === "home", "goTo ignores an unknown id");
  expect(await tab.evaluate(() => window.__menu.goTo({ id: "results" })) === true, "goTo({ id: 'results' }) goes");
  await idle();
  const onResults = await visible();
  expect(await screenId() === "results", "the results place is open");
  expect(onResults.join() === "hero,bubble-1,bubble-2,bubble-3,back", "three items, the fourth bubble hidden, no More, Back shown", onResults);
  await tab.screenshot({ path: join(out, "probe-menu-hooks-results.png") });

  // 2. select an item by click
  await click("bubble-2");
  await tab.waitForTimeout(400);
  const items = await tab.evaluate(() => window.__items);
  expect(items.length === 1, "onItem fired once", items.length);
  expect(items[0]?.screen === "results" && items[0]?.index === 1 && items[0]?.xr === false && items[0]?.data?.title === "Home" && items[0]?.data?.sub === "Back to the start" && String(items[0]?.key).startsWith("results"),
    "onItem got the results item as given", items[0]);
  expect(await screenId() === "results", "selecting an item stays on the place (the host decides)");

  // replacing the open place refreshes it and frees the old textures
  const before = await textures();
  await tab.evaluate(async (spec) => { const s = eval(`(${spec})`)(); s.items = s.items.slice(0, 2); s.more = true; await window.__menu.setPlace("results", s); }, resultsSpec.toString());
  await idle(); await tab.waitForTimeout(300);
  expect((await visible()).join() === "hero,bubble-1,bubble-2,more,back", "replacing the open place refreshes it (2 items, More shown)", await visible());
  const after = await textures();
  expect(after <= before - 1, "the replaced place's textures were destroyed", { before, after });

  // 4. Back returns home
  await click("back");
  await idle();
  expect(await screenId() === "home", "Back from the place returns home");

  // 3. song items on a preview
  await tab.evaluate(() => window.__menu.goTo({ id: "preview", index: 1 }));
  await idle();
  await click("bubble-1"); await tab.waitForTimeout(300);
  await click("bubble-4"); await tab.waitForTimeout(300);
  const songItems = await tab.evaluate(() => window.__items.slice(1));
  expect(songItems.length === 2 && songItems[0].screen === "preview" && songItems[0].index === 0 && songItems[0].data?.name?.includes("In The End"), "a preview song item passes its playlist map entry", songItems[0]?.data?.name);
  expect(songItems[1]?.index === 3 && songItems[1]?.data === null, "the +N more item passes null");

  // 5. setContent while the menu moves: it queues, then shows the new names at home
  const names = ["Probe Day", "Probe One", "Probe Two", "Probe Three"];
  const res = await tab.evaluate(async (names) => {
    const c = structuredClone(window.AEROBEAT_PROTOTYPE);
    [c.playlistOfTheDay, ...c.recommended].forEach((p, i) => { p.name = names[i]; });
    window.__drawn.length = 0;
    window.__menu.goTo({ id: "home" });            // moving now
    const moving = window.__menu.moving;
    await window.__menu.setContent(c);
    return { moving, screen: window.__menu.screen.id, recs: window.__drawn.filter((d) => d.kind === "recommendation").map((d) => d.title) };
  }, names);
  expect(res.moving, "setContent was called while the menu moved");
  expect(res.screen === "home", "setContent went home", res.screen);
  expect(res.recs.join() === names.join(), "new playlist names drawn", res.recs);
  await idle(); await tab.waitForTimeout(300);
  const homeTex = await tab.evaluate(() => { const m = window.__menu; const hero = m.targets.find((o) => o.name === "hero"); return { visible: m.targets.filter((o) => o.visible).map((o) => o.name), heroHasTexture: Boolean(hero?.content) }; });
  expect(homeTex.visible.join() === "hero,rec-1,rec-2,rec-3,library,more" && homeTex.heroHasTexture, "home shows every target with content", homeTex);
  await tab.screenshot({ path: join(out, "probe-menu-hooks-home-new-content.png") });
  await tab.evaluate(() => window.__menu.goTo({ id: "preview", index: 2 }));
  await idle();
  await click("play"); await tab.waitForTimeout(300);
  const plays = await tab.evaluate(() => window.__plays);
  expect(plays.length === 1 && plays[0].name === "Probe Two" && plays[0].playlist === "Probe Two", "Play reports the new playlist", plays);
  expect(errors.length === 0, "no page errors", errors);
} catch (e) {
  failed = true;
  console.log("FAIL " + (e instanceof Error ? e.stack : String(e)));
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? "probe-menu-hooks: FAILED" : "probe-menu-hooks: all OK");
process.exit(failed ? 1 : 0);
