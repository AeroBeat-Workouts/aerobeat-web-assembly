// Browser probe for the menu runtime's interactable verbs (src/menu/verbs.js through runtime.js).
// It serves a page that runs THIS checkout's src/menu with the helvetica-aqua theme (sibling repo),
// registers a draw surface on the ground and a sky launch through ctx.verbs (as a theme would), and
// drives it with the real mouse:
//   1. press and drag on the ground draws one stroke (start, moves, end); its click launches nothing.
//   2. a click on open sky launches once; a click on a menu target selects it and launches nothing.
//   3. a drag that runs into the menu band ends its stroke there.
//   4. setHidden(true) (gameplay in the same scene) turns drawing, launching and popping off;
//      setHidden(false) turns them back on.
//   5. the theme's own poppable bubbles still register (ctx.addPoppable unchanged).
//   6. spin: a mouse flick on a test spinnable (ctx.verbs.spin) sets its angular velocity, the
//      runtime turns the entity, friction slows it, onRelease fires once, and the flick launches nothing.
// Usage: node scripts/probe-menu-verbs.mjs   (writes .tmp/probe-menu-verbs.png; exit 1 on failure)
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
window.__items = []; window.__plays = [];
const menu = await createMenu({
  pc, canvas: document.getElementById("c"), theme: base, content: window.AEROBEAT_PROTOTYPE,
  coverUrl: (p) => new URL(p, covers).href,
  onItem: (item) => window.__items.push(item),
  onPlay: (item) => window.__plays.push({ index: item.index, name: item.name, playlist: item.playlist.name }),
});
window.__menu = menu; window.__pc = pc;
// what a Winter Holidays or New Year's theme would register: snow on the ground ahead, fireworks in the sky
window.__strokes = []; window.__launches = [];
const ground = menu.context.entity("probe-snow");
ground.setPosition(0, 0, -10);
menu.context.verbs.draw(ground, { extent: [60, 20], onStroke: (e) => window.__strokes.push(e.phase) });
menu.context.verbs.launch({ minElevationDeg: 8, onLaunch: (e) => window.__launches.push([e.direction.x, e.direction.y, e.direction.z]) });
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
const BAND = 28;   // WRIST_DIAMETER / 2
/** A horizontal run of free (out of the menu band) pixels at row y, at least `len` long, or null. @param {number} y @param {number} len */
const freeRun = (y, len) => tab.evaluate(([y, len, pad]) => {
  const rects = Object.values(window.__menu.hands.targetsOnScreen());
  const free = (x) => !rects.some((r) => x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad);
  let start = -1;
  for (let x = 20; x <= 1580; x += 4) {
    if (free(x)) { if (start < 0) start = x; if (x - start >= len) return { x0: start, x1: x, y }; } else start = -1;
  }
  return null;
}, [y, len, BAND]);
const counts = () => tab.evaluate(() => ({ strokes: window.__strokes.slice(), launches: window.__launches.length, screen: window.__menu.screen.id }));
const reset = () => tab.evaluate(() => { window.__strokes.length = 0; window.__launches.length = 0; });
/** @param {number} x0 @param {number} x1 @param {number} y */
async function drag(x0, x1, y) {
  await tab.mouse.move(x0, y);
  await tab.mouse.down();
  for (let k = 1; k <= 8; k++) await tab.mouse.move(x0 + (x1 - x0) * k / 8, y);
  await tab.mouse.up();
  await tab.waitForTimeout(100);
}

try {
  await tab.goto(url, { waitUntil: "load" });
  await tab.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  await tab.mouse.move(800, 5);
  await idle();
  const v = await tab.evaluate(() => window.__menu.verbs);
  expect(JSON.stringify(v.supported) === JSON.stringify({ pop: 1, draw: 1, launch: 1, spin: 1 }) && v.active, "verbs: supported {pop, draw, launch, spin} v1, active", v.supported);
  expect(v.poppables.length > 0, "the theme's poppable bubbles registered through ctx.addPoppable", v.poppables.length);

  // 1. draw on the ground, clear of the menu band
  let ground = null;
  for (let y = 990; y >= 760 && !ground; y -= 10) ground = await freeRun(y, 160);
  expect(Boolean(ground), "a free patch of ground below the menu", ground);
  if (!ground) throw new Error("no free ground");
  await drag(ground.x0 + 4, ground.x1 - 4, ground.y);
  let c = await counts();
  expect(c.strokes[0] === "start" && c.strokes.at(-1) === "end" && c.strokes.filter((p) => p === "move").length >= 3 && c.strokes.filter((p) => p === "start").length === 1,
    "press and drag on the ground draws one stroke", c.strokes);
  expect(c.launches === 0, "the click that ends the drag launches nothing", c.launches);

  // 2. open sky launches; a menu target selects instead
  await reset();
  let sky = null;
  for (let y = 15; y <= 120 && !sky; y += 10) sky = await freeRun(y, 40);
  expect(Boolean(sky), "a free patch of sky above the menu", sky);
  if (!sky) throw new Error("no free sky");
  await tab.mouse.click(sky.x0 + 20, sky.y);
  c = await counts();
  expect(c.launches === 1 && c.strokes.length === 0, "a click on open sky launches once", c);
  await tab.screenshot({ path: join(out, "probe-menu-verbs.png") });
  await tab.waitForTimeout(500);
  const hero = await tab.evaluate(() => window.__menu.hands.targetsOnScreen().hero);
  await tab.mouse.click((hero.left + hero.right) / 2, hero.top + 10);
  await tab.mouse.move(800, 5);
  await tab.waitForTimeout(800);
  c = await counts();
  expect(c.launches === 1 && c.screen === "preview", "a click on the hero (sky behind it) selects it and launches nothing", c);
  await tab.evaluate(() => window.__menu.goTo({ id: "home" }));
  await idle();

  // 3. a stroke that runs into the menu band ends there
  await reset();
  const lib = await tab.evaluate(() => window.__menu.hands.targetsOnScreen().library);
  const y = Math.min(990, lib.bottom + BAND + 30);
  const into = await tab.evaluate(([y, pad]) => {
    const rects = Object.values(window.__menu.hands.targetsOnScreen());
    const free = (x, yy) => !rects.some((r) => x >= r.left - pad && x <= r.right + pad && yy >= r.top - pad && yy <= r.bottom + pad);
    for (let x = 40; x < 1560; x += 8) if (free(x, y)) return x;
    return null;
  }, [y, BAND]);
  await tab.mouse.move(into, y);
  await tab.mouse.down();
  for (let k = 1; k <= 10; k++) await tab.mouse.move(into + ((lib.left + lib.right) / 2 - into) * k / 10, y + ((lib.top + lib.bottom) / 2 - y) * k / 10);
  const mid = await counts();
  await tab.mouse.move((lib.left + lib.right) / 2 + 5, (lib.top + lib.bottom) / 2);
  await tab.mouse.up();
  await tab.mouse.move(800, 5);
  await tab.waitForTimeout(300);
  c = await counts();
  expect(mid.strokes[0] === "start" && mid.strokes.at(-1) === "end", "dragging into the menu band ends the stroke before the button is let go", mid.strokes);
  expect(c.strokes.length === mid.strokes.length, "nothing more is drawn inside the band", c.strokes);
  await tab.waitForTimeout(1500);       // letting go on Library selects it (menu targets win); let that settle
  await idle();
  await tab.evaluate(() => window.__menu.goTo({ id: "home" }));
  await idle();

  // 4. gameplay (setHidden(true)) turns verbs off and back on
  await reset();
  // a probe bubble right under a free sky pixel: a click there must not pop it while hidden
  // (on the right half of the sky, away from the launch click on the left)
  let skyR = null;
  for (let y = 15; y <= 120 && !skyR; y += 10) skyR = await tab.evaluate(([y, pad]) => {
    const rects = Object.values(window.__menu.hands.targetsOnScreen());
    const free = (x) => !rects.some((r) => x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad);
    for (let x = 1560; x > 900; x -= 4) if (free(x) && free(x - 40)) return { x: x - 20, y };
    return null;
  }, [y, BAND]);
  if (!skyR) throw new Error("no free sky on the right");
  const bx = skyR.x, by = skyR.y;
  await tab.evaluate(([x, y]) => {
    const m = window.__menu, cam = m.app.root.findByName("camera"), pc = window.__pc;
    const p = cam.camera.screenToWorld(x, y, 20, new pc.Vec3());
    const e = m.context.entity("probe-bubble"); e.setPosition(p);
    window.__probePops = 0;
    window.__probeBubble = m.context.verbs.pop(e, { radius: 0.5, onPop: () => { window.__probePops++; } });
  }, [bx, by]);
  await tab.evaluate(() => window.__menu.setHidden(true));
  await tab.waitForTimeout(1500);
  await drag(ground.x0 + 4, ground.x1 - 4, ground.y);
  await tab.waitForTimeout(450);
  await tab.mouse.click(sky.x0 + 20, sky.y);
  c = await counts();
  await tab.mouse.click(bx, by);
  const pops1 = await tab.evaluate(() => window.__probePops);
  expect(c.strokes.length === 0 && c.launches === 0 && (await tab.evaluate(() => window.__menu.verbs.active)) === false, "setHidden(true): no stroke, no launch", c);
  expect(pops1 === 0, "setHidden(true): a click on a bubble does not pop it", pops1);
  await tab.evaluate(() => window.__menu.setHidden(false));
  await idle();
  await tab.waitForTimeout(450);
  await tab.mouse.click(sky.x0 + 20, sky.y);
  c = await counts();
  expect(c.launches === 1, "setHidden(false): launching works again", c);
  await tab.mouse.click(bx, by);
  expect(await tab.evaluate(() => window.__probePops) === 1, "setHidden(false): popping works again (via ctx.verbs.pop)");

  // 6. spin: a floating test globe in open sky, 6 m ahead, 40 px in radius on screen
  await reset();
  let spinRow = null;
  for (let y = 40; y <= 140 && !spinRow; y += 10) spinRow = await freeRun(y, 140);
  if (!spinRow) throw new Error("no free sky for the spinnable");
  const gx = (spinRow.x0 + spinRow.x1) / 2, gy = spinRow.y;
  await tab.evaluate(([x, y]) => {
    const m = window.__menu, cam = m.app.root.findByName("camera"), pc = window.__pc;
    const c = cam.camera.screenToWorld(x, y, 6, new pc.Vec3()), e = cam.camera.screenToWorld(x + 40, y, 6, new pc.Vec3());
    const globe = m.context.entity("probe-globe"); globe.setPosition(c);
    window.__globe = globe; window.__spinReleases = []; window.__spinEvents = 0;
    window.__spin = m.context.verbs.spin(globe, { radius: c.distance(e), onSpin: () => { window.__spinEvents++; },
      onRelease: (ev) => window.__spinReleases.push([ev.angularVelocity.x, ev.angularVelocity.y, ev.angularVelocity.z]) });
  }, [gx, gy]);
  // The flick goes through Chromium's real input pipeline (CDP Input.dispatchMouseEvent) with each
  // event's own timestamp 16 ms apart, as a 60 fps mouse would deliver them; a loaded headless
  // browser hands Playwright's mouse.move over hundreds of ms apart, which is (correctly) no flick.
  await tab.mouse.move(gx - 20, gy);
  const cdp = await tab.context().newCDPSession(tab);
  const t0 = Date.now() / 1000;
  /** @param {string} type @param {number} x @param {number} k */
  const mouse = (type, x, k) => cdp.send("Input.dispatchMouseEvent", { type, x, y: gy, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, timestamp: t0 + k * 0.016 });
  await mouse("mousePressed", gx - 20, 0);
  const grabbed = await tab.evaluate(() => window.__menu.verbs.spinnables[0].grabbed);
  for (let k = 1; k <= 6; k++) await mouse("mouseMoved", gx - 20 + k * 7, k);
  await mouse("mouseReleased", gx + 22, 6.5);
  await cdp.detach();
  const rot0 = await tab.evaluate(() => { const q = window.__globe.getRotation(); return [q.x, q.y, q.z, q.w]; });
  const after = await tab.evaluate(() => ({ releases: window.__spinReleases.slice(), w: window.__menu.verbs.spinnables[0].angularVelocity, events: window.__spinEvents }));
  await tab.waitForTimeout(400);
  const later = await tab.evaluate(() => ({ w: window.__menu.verbs.spinnables[0].angularVelocity, q: (() => { const q = window.__globe.getRotation(); return [q.x, q.y, q.z, q.w]; })() }));
  await tab.screenshot({ path: join(out, "probe-menu-verbs-spin.png") });
  c = await counts();
  const w0 = after.releases[0]?.[1] ?? 0;
  expect(grabbed, "a mouse press on the spinnable grabs it");
  expect(after.releases.length === 1 && w0 > 0.5 && after.releases[0][0] === 0 && after.releases[0][2] === 0 && after.events > 0,
    "a rightward flick spins it about +y (axis y); onRelease fires once with that spin", after);
  expect(Math.abs(later.w[1]) < Math.abs(w0) && later.w[1] > 0, "friction slows it after release", { w0, later: later.w });
  expect(Math.abs(later.q[1] - rot0[1]) > 1e-3 || Math.abs(later.q[3] - rot0[3]) > 1e-3, "the runtime turns the entity itself", { rot0, later: later.q });
  expect(c.launches === 0, "the flick (in the sky) launches nothing", c.launches);
  expect(errors.length === 0, "no page errors", errors);
} catch (e) {
  failed = true;
  console.log("FAIL " + (e instanceof Error ? e.stack : String(e)));
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? "probe-menu-verbs: FAILED" : "probe-menu-verbs: all OK");
process.exit(failed ? 1 : 0);
