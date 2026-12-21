// @ts-check
// DMCA states on the BUILT integration page (dist-integration, public /review/ CSP), Bead
// aerobeat-web-assembly-1vnn, plan .plans/2026-12-02-dmca-tombstone.md:
//
//   1 daily     GET /v1/playlists/daily with `swapped: true`: the small line under the daily (home).
//   2 removed   a paid athlete's archive (GET /v1/playlists) holds a removed playlist: Library ->
//               Archive -> it opens the grey card ("This playlist was removed after a copyright
//               notice.", title struck through) and does not play; "Play a similar playlist" asks
//               GET /v1/playlists/<replacement id> and plays the replacement through the game.
//   3 inbox     GET /v1/inbox: Library shows "Inbox · 1 new"; it opens the message list; opening a
//               message shows its body and POSTs /v1/inbox/<id>/read; the unread count drops.
//
// Two API modes:
//   fixtures (default)  every api.aerobeat-workouts.com call is answered from test/fixtures/dmca-*.json
//                       (paid athlete, swapped daily, archive with a removed playlist, one unread
//                       message); BeatSaver stays real (covers, the replacement's song import).
//   --api <url> --token <id token>   no interception: the live API (the page's built-in API,
//                       https://api.aerobeat-workouts.com; its CORS allows localhost:5173). The token (a
//                       paid athlete; also AEROBEAT_API_TOKEN) goes to the page through
//                       __integration.setApiToken and is never printed. Steps whose state the API does
//                       not have (no swapped daily, no removed playlist, no inbox) SKIP. --api=real is
//                       the same with the default URL.
//
// Screenshots: design/integration-goldens (the integration goldens manifest; candidates until Derrick
// accepts them). A missing candidate is written; otherwise compared (strict, channel > 40, fail above 5%).
// One browser, journeys in order (Pico runs one browser at a time).
//
//   npx vite build --config vite.integration.config.js
//   node scripts/e2e-integration-dmca.mjs [--update-candidates] [--update-reason="..."] [--no-play]
//   node scripts/e2e-integration-dmca.mjs --api https://api.aerobeat-workouts.com --token <id token> [--no-play]
//   node scripts/e2e-integration-dmca.mjs --vr       fixture API, IWER Quest 3 only: Enter VR -> home with the
//                                                    swapped-daily line (shot dmca-daily-swapped-vr), then ray +
//                                                    trigger Library -> Archive -> removed card (dmca-removed-card-vr)
// AEROBEAT_E2E_PORT=<port> serves on another port (fixture mode only: the live API's CORS allows 5173).
// --url <page>  the published page (e.g. https://www.aerobeat-workouts.com/review/integration/) instead of the
//               local server; no build needed. Works with every mode above (fixtures answer CORS for its origin).
// AEROBEAT_E2E_BROWSER_WS connects an allocated remote Playwright browser; credentials stay in this runner.
// Live playback requires a full visible T-pose through normal camera/CV calibration, not injected pose state.
// Configure the allocated browser with --use-fake-device-for-media-stream, --use-fake-ui-for-media-stream,
// --use-file-for-fake-video-capture=<held-tpose.y4m> and --autoplay-policy=no-user-gesture-required.
// Use the recorded fixture and frame-at-3s recipe in scripts/e2e-my-music.mjs; the nose-cropped menu fixture
// cannot calibrate. Playback requires both actual gameplay/audio playing and an advancing 3-second audio clock.
// Live runs also check the published copyright-help heading/anchor and capture it (never a golden).
import http from "node:http";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
/** `--name=value`, `--name value` (value not starting with --), or `--name` alone (true). @param {string} name @returns {string | true | undefined} */
const flag = (name) => {
  const i = args.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (i < 0) return undefined;
  if (args[i].includes("=")) return args[i].slice(args[i].indexOf("=") + 1);
  const next = args[i + 1];
  return next !== undefined && !next.startsWith("--") ? next : true;
};
const PAGE_API = "https://api.aerobeat-workouts.com";
const apiFlag = flag("api");
const REAL = typeof apiFlag === "string";
const API = REAL && apiFlag !== "real" ? apiFlag.replace(/\/+$/u, "") : PAGE_API;
const PLAY = flag("no-play") !== true;
const VR = flag("vr") === true;
// vbch / 0.1.3: focused full-notice traversal; all existing default journeys stay unchanged.
const READER = flag("notice-reader") === true;
const updateCandidates = flag("update-candidates") === true;
const updateReason = typeof flag("update-reason") === "string" ? String(flag("update-reason")) : null;
const token = typeof flag("token") === "string" ? String(flag("token")) : process.env.AEROBEAT_API_TOKEN ?? "";
const viewport = { width: 1280, height: 720 };
const CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://cdn.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://eu.cdn.beatsaver.com https://na.cdn.beatsaver.com; font-src 'self'; connect-src 'self' blob: data: https://api.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://api.aerobeat-workouts.com https://aerobeat-workouts.auth.us-east-1.amazoncognito.com https://aerobeat-charts-843645575621.s3.amazonaws.com https://aerobeat-charts-843645575621.s3.us-east-1.amazonaws.com https://cdn.jsdelivr.net https://storage.googleapis.com; media-src 'self' blob: https://cfcdn.beatsaver.com https://r2cdn.beatsaver.com; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'";
const TYPES = /** @type {Record<string, string>} */ ({ ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".json": "application/json", ".ico": "image/x-icon", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".glb": "model/gltf-binary", ".task": "application/octet-stream", ".ogg": "audio/ogg", ".woff2": "font/woff2", ".otf": "font/otf", ".ttf": "font/ttf", ".svg": "image/svg+xml", ".ktx2": "image/ktx2" });
const fixture = (/** @type {string} */ name) => JSON.parse(readFileSync(path.join(repo, "test/fixtures", name), "utf8"));

/** @type {{name: string, pass: boolean | null}[]} */
const results = [];
const step = (/** @type {string} */ name, /** @type {boolean} */ pass, detail = "") => { results.push({ name, pass }); console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail ? ` :: ${detail}` : ""}`); return pass; };
const skip = (/** @type {string} */ name, /** @type {string} */ why) => { results.push({ name, pass: null }); console.log(`SKIP ${name} :: ${why}`); };

// ---------- goldens (design/integration-goldens; the e2e-integration.mjs convention) ----------
const goldensDir = path.join(repo, "design/integration-goldens");
for (const d of ["candidates", "accepted"]) mkdirSync(path.join(goldensDir, d), { recursive: true });
const MAX_DIFF_RATIO = 0.05, THRESHOLD = 40;
const NOTE = { x: 340, y: 0, w: 600, h: 70, why: "legacy status banner in reference captures" };
const STATES = /** @type {Record<string, {what: string, masks: {x: number, y: number, w: number, h: number, why: string}[]}>} */ ({
  "dmca-daily-swapped": { what: "Flat home, frutiger-aqua, fixture API: the daily was swapped after a copyright notice; the small line under the daily's title (DMCA, Bead 1vnn)", masks: [NOTE] },
  "dmca-removed-card": { what: "Flat, frutiger-aqua, fixture API: Library -> Archive -> a removed playlist: grey card, title struck through, \"This playlist was removed after a copyright notice.\", bubble \"Play a similar playlist\" (DMCA, Bead 1vnn)", masks: [NOTE] },
  "dmca-daily-swapped-vr": { what: "VR (IWER Quest 3, left eye), frutiger-aqua, fixture API: home just after Enter VR with a swapped daily: the copyright line under the daily (DMCA, Bead 1vnn)", masks: [NOTE, { x: 0, y: 470, w: 1280, h: 250, why: "animated water / ground ripples" }] },
  "dmca-removed-card-vr": { what: "VR (IWER Quest 3, left eye), frutiger-aqua, fixture API: controller ray + trigger Library -> Archive -> the removed playlist: the grey card in the headset with \"Play a similar playlist\" (DMCA, Bead 1vnn)", masks: [NOTE, { x: 0, y: 470, w: 1280, h: 250, why: "animated water / ground ripples" }] },
  "dmca-inbox-open": { what: "Flat, frutiger-aqua, fixture API: Library -> Inbox -> the unread message opened: its title, body and date on the card (DMCA, Bead 1vnn)", masks: [NOTE] }
});
const stamp = new Date().toISOString().replace(/[-:]/gu, "").replace("T", "-").slice(0, 15);
const runLabel = `dmca-${REAL ? "real" : "fixtures"}-${stamp}`;
const outDir = path.join(repo, ".tmp/integration-e2e", runLabel);
mkdirSync(outDir, { recursive: true });
/** @type {{state: string, buf: Buffer}[]} */
const captures = [];

/** @param {import("playwright").Browser} browser @param {Buffer} actual @param {Buffer} golden @param {{x: number, y: number, w: number, h: number}[]} masks */
async function compareImages(browser, actual, golden, masks) {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    return await page.evaluate(async ({ a, g, masks: m, threshold }) => {
      const load = async (/** @type {string} */ b64) => createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
      const [ia, ig] = await Promise.all([load(a), load(g)]);
      if (ia.width !== ig.width || ia.height !== ig.height) return { ratio: 1, differing: -1, compared: 0 };
      const px = (/** @type {ImageBitmap} */ img) => { const c = new OffscreenCanvas(img.width, img.height), x = /** @type {OffscreenCanvasRenderingContext2D} */ (c.getContext("2d")); x.drawImage(img, 0, 0); return x.getImageData(0, 0, img.width, img.height).data; };
      const pa = px(ia), pg = px(ig);
      let differing = 0, compared = 0;
      for (let y = 0; y < ia.height; y++) for (let x = 0; x < ia.width; x++) {
        if (m.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)) continue;
        const i = (y * ia.width + x) * 4; compared++;
        if (Math.max(Math.abs(pa[i] - pg[i]), Math.abs(pa[i + 1] - pg[i + 1]), Math.abs(pa[i + 2] - pg[i + 2])) > threshold) differing++;
      }
      return { ratio: compared ? differing / compared : 1, differing, compared };
    }, { a: actual.toString("base64"), g: golden.toString("base64"), masks, threshold: THRESHOLD });
  } finally { await context.close(); }
}

// ---------- the page: a published URL (--url), else a local static server for dist-integration ----------
// Local: dist-integration under /review/integration/ on localhost:5173 (the live API's CORS origin) with the public CSP.
const urlFlag = flag("url");
if (urlFlag === true) { console.log("FAIL setup :: --url needs a page URL, e.g. https://www.aerobeat-workouts.com/review/integration/"); process.exit(1); }
/** @type {http.Server | null} */
let server = null;
/** @type {string} */
let base;
if (typeof urlFlag === "string") base = new URL(urlFlag).href;
else {
  const root = path.join(repo, "dist-integration");
  if (!existsSync(path.join(root, "integration.html"))) { console.log("FAIL setup :: build first: npx vite build --config vite.integration.config.js (or --url <published page>)"); process.exit(1); }
  const local = http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url ?? "/", "http://local");
    const rel = decodeURIComponent(pathname.replace(/^\/review\/integration\//u, ""));
    const file = path.normalize(path.join(root, rel === "" ? "integration.html" : rel));
    if (!pathname.startsWith("/review/integration/") || !file.startsWith(root + path.sep)) { res.writeHead(404); res.end(); return; }
    try { const body = await readFile(file); res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream", "content-security-policy": CSP, "cache-control": "no-cache" }); res.end(body); }
    catch { res.writeHead(404); res.end(); }
  });
  const port = Number(process.env.AEROBEAT_E2E_PORT ?? 5173);
  for (let attempt = 0; ; attempt++) {
    try { await new Promise((resolve, reject) => { local.once("error", reject); local.listen(port, "localhost", () => { local.off("error", reject); resolve(undefined); }); }); break; }
    catch (error) { if (/** @type {{code?: string}} */ (error).code !== "EADDRINUSE" || attempt >= 24) throw error; console.log(`port ${port} busy; waiting 5 s`); await new Promise((r) => setTimeout(r, 5000)); }
  }
  server = local;
  base = `http://localhost:${port}/review/integration/`;
}
/** The page's origin: fixture answers allow it (CORS); a live API must allow it itself. */
const pageOrigin = new URL(base).origin;
const browser = process.env.AEROBEAT_E2E_BROWSER_WS
  ? await chromium.connect(process.env.AEROBEAT_E2E_BROWSER_WS)
  : await chromium.launch({ headless: flag("headed") !== true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });

// ---------- fixture API (every api.aerobeat-workouts.com call; unknown paths 404) ----------
const removed = fixture("dmca-removed-playlist.json"), replacement = fixture("dmca-replacement-playlist.json");
/** @type {Record<string, unknown>} */
const FIXTURES = {
  "GET /v1/me": { athleteId: "e2e-dmca", tier: "paid", roles: [], devMode: false, capture: false, prefs: {}, ageRequired: false, friends: { handle: "dmca_fixture#0001", ageBand: "adult" } },
  "GET /v1/friends/me": { handle: "dmca_fixture#0001", ageBand: "adult" },
  "GET /v1/music": { songs: [], rightsAcceptedAt: "2026-12-02T15:00:00.000Z" },
  "GET /v1/playlists/daily": fixture("dmca-daily-swapped.json"),
  "GET /v1/playlists": fixture("dmca-archive.json"),
  "GET /v1/playlists/mine": { playlists: [] },
  [`GET /v1/playlists/${removed.id}`]: removed,
  [`GET /v1/playlists/${replacement.id}`]: replacement,
  "GET /v1/inbox": fixture("dmca-inbox.json"),
  "POST /v1/inbox/m2/read": { ok: true },
  "POST /v1/picks": { ok: true },
  "POST /v1/activity": { id: "intercepted" },
  "GET /v1/rating": { ratings: {} }
};
const READER_NOTICE = {
  id: "m2", at: "2026-12-02T15:00:00.000Z", read: false,
  title: "A song was removed after a copyright notice",
  body: "We removed 'Fixture Song' from your library after a copyright notice from Fixture Rights Holder. Notice ID: n-reader-0123456789abcdef0123456789abcdef0123456789abcdef. If you believe this was a mistake, you can send a counter-notice: https://www.aerobeat-workouts.com/help/copyright/#counter-notice. This is notice 1 of 3; after 3, uploads are turned off.",
  link: "/help/copyright/"
};
if (READER) FIXTURES["GET /v1/inbox"] = { unread: 1, items: [READER_NOTICE, { id: "m-short", title: "Your song was restored", body: "Your song is back.", at: READER_NOTICE.at, read: true, link: READER_NOTICE.link }] };
const cors = { "access-control-allow-origin": pageOrigin, "access-control-allow-headers": "authorization,content-type", "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS", "content-type": "application/json" };

/** A fresh context and page: API calls recorded; in fixture mode answered from FIXTURES. */
const iwerPath = process.env.AEROBEAT_IWER ?? path.join(repo, "../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js");
async function open() {
  const context = await browser.newContext({ viewport, reducedMotion: "reduce" });
  if (REAL) await context.grantPermissions(["camera", "microphone"], { origin: pageOrigin });
  if (VR) await context.addInitScript({ content: `${readFileSync(iwerPath, "utf8")}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
  const page = await context.newPage();
  /** @type {{method: string, path: string, status: number}[]} */
  const api = [];
  /** @type {string[]} */
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => { const u = new URL(r.url()); if (u.origin === API && r.request().method() !== "OPTIONS") api.push({ method: r.request().method(), path: u.pathname, status: r.status() }); });
  if (!REAL) {
    await page.route(`${API}/**`, async (route) => {
      const req = route.request(), key = `${req.method()} ${new URL(req.url()).pathname}`;
      if (req.method() === "OPTIONS") { await route.fulfill({ status: 204, headers: cors, body: "" }); return; }
      const body = FIXTURES[key];
      await route.fulfill({ status: body === undefined ? 404 : req.method() === "POST" ? 201 : 200, headers: cors, body: JSON.stringify(body ?? { code: "not_found", message: "not in the DMCA fixtures" }) });
    });
  }
  await page.addInitScript(() => { const w = /** @type {any} */ (window); w.__notes = []; addEventListener("DOMContentLoaded", () => { const n = document.getElementById("menu-status"); if (n) new MutationObserver(() => { if (n.textContent) w.__notes.push(n.textContent); }).observe(n, { childList: true, characterData: true, subtree: true }); }); });
  const response = await page.goto(base, { waitUntil: "load", timeout: 90000 });
  await page.waitForFunction(() => Boolean((/** @type {any} */ (window)).__integration?.menu), null, { timeout: 90000 });
  const shown = await page.evaluate(() => (/** @type {any} */ (window)).__integration.contentShown.then(() => "ok", (/** @type {any} */ e) => `error: ${e?.message ?? e}`));
  return { context, page, api, errors, ok: response?.ok() === true && shown === "ok", shown };
}

const until = (/** @type {import("playwright").Page} */ page, /** @type {any} */ fn, /** @type {unknown} */ arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout, polling: 100 }).then(() => true, () => false);
const waitScreen = (/** @type {import("playwright").Page} */ page, /** @type {string} */ id, timeout = 15000) => until(page, (/** @type {string} */ i) => { const m = (/** @type {any} */ (window)).__integration.menu; return Boolean(m && !m.destroyed && m.screen.id === i && !m.moving); }, id, timeout);
/** Idle menu with every visible target on screen, then a pause. @param {import("playwright").Page} page */
async function settle(page, ms = 700) {
  await page.waitForTimeout(150);
  await until(page, () => { const m = (/** @type {any} */ (window)).__integration.menu; if (!m || m.destroyed) return false; const on = m.hands.targetsOnScreen(); return !m.moving && m.targets.filter((/** @type {any} */ o) => o.visible).every((/** @type {any} */ o) => on[o.name]); }, null, 20000);
  await page.waitForTimeout(ms);
}
/** Mouse click on a target's centre, then rest the mouse clear of the menu. @param {import("playwright").Page} page @param {string} name */
async function press(page, name) {
  await settle(page, 250);
  const r = (await page.evaluate(() => (/** @type {any} */ (window)).__integration.menu.hands.targetsOnScreen()))[name];
  if (!r) throw new Error(`target ${name} not on screen`);
  await page.mouse.click((r.left + r.right) / 2, (r.top + r.bottom) / 2);
  await page.mouse.move(1250, 30, { steps: 2 });
}
/** The bubble (1-based) of the first Library item whose `key` is `value`. @param {import("playwright").Page} page */
const libraryBubble = (page, /** @type {string} */ key, /** @type {string} */ value) => page.evaluate(([k, v]) => (/** @type {any} */ (window)).__integration.libraryPlace().items.findIndex((/** @type {any} */ it) => it[k] === v) + 1, [key, value]);
/** @param {import("playwright").Page} page @param {string} state */
async function shot(page, state) {
  await settle(page, 900);
  let buf = Buffer.alloc(0);
  for (let i = 0; i < 40; i++) { buf = await page.screenshot(); if (buf.length > 30000) break; await page.waitForTimeout(100); }
  writeFileSync(path.join(outDir, `${state}.png`), buf);
  captures.push({ state, buf });
}
const dmca = (/** @type {import("playwright").Page} */ page) => page.evaluate(() => { const x = (/** @type {any} */ (window)).__integration; return { cards: x.dmca.cards, inbox: x.dmca.inbox, dailyLine: x.dmca.dailyLine, screen: x.menu.screen.id, mode: x.state.mode, archive: x.state.premium.archive.map((/** @type {any} */ p) => ({ id: p.id, name: p.name, maps: p.maps.length, removed: Boolean(p.removed) })), swapped: Boolean(x.content.playlistOfTheDay.swapped) }; });

/** Genuine IWER controller input; never calls product page/action handlers. @param {import("playwright").Page} page */
function vrSelect(page) {
  const ev = (/** @type {any} */ fn, /** @type {unknown} */ arg) => page.evaluate(fn, arg);
  return async (/** @type {string} */ name, /** @type {string} */ screen) => {
    await until(page, () => !(/** @type {any} */ (window)).__integration.menu.moving, null);
    await ev(() => (/** @type {any} */ (window)).__xrDevice.controllers.right.quaternion.set(0.7071, 0, 0, 0.7071));
    await page.waitForTimeout(400);
    await ev((/** @type {string} */ n) => {
      const m = (/** @type {any} */ (window)).__integration.menu, d = (/** @type {any} */ (window)).__xrDevice, c = d.controllers.right, r = m.context.camera.parent.getPosition();
      c.position.set(d.position.x + 0.18, d.position.y - 0.35, d.position.z - 0.25);
      const t = m.targets.find((/** @type {any} */ x) => x.name === n).hit.getPosition();
      let v = { x: t.x - r.x - c.position.x, y: t.y - r.y - c.position.y, z: t.z - r.z - c.position.z };
      const l = Math.hypot(v.x, v.y, v.z); v = { x: v.x / l, y: v.y / l, z: v.z / l };
      const q = [v.y, -v.x, 0, 1 - v.z], qn = Math.hypot(...q); c.quaternion.set(...q.map((x) => x / qn));
    }, name);
    await page.waitForTimeout(400);
    await ev(() => (/** @type {any} */ (window)).__xrDevice.controllers.right.updateButtonValue("trigger", 1));
    // hands.js requires a520ms hold; runtime.js dispatches the queued item only on release.
    await page.waitForTimeout(800);
    await ev(() => (/** @type {any} */ (window)).__xrDevice.controllers.right.updateButtonValue("trigger", 0));
    await page.waitForTimeout(300);
    if (!await waitScreen(page, screen)) {
      await page.screenshot({ path: path.join(outDir, `dmca-reader-vr-missed-${name}.png`) });
      throw new Error(`VR target ${name} did not reach ${screen}; actual ${(await dmca(page)).screen}`);
    }
    return true;
  };
}

/** Focused vbch journey on the actual built app with synthetic notices. @param {Awaited<ReturnType<typeof open>>} j */
async function noticeReader(j) {
  if (REAL) throw new Error("--notice-reader uses the documented synthetic fixture API only");
  const page = j.page, mode = VR ? "vr" : "flat";
  const navigate = VR ? vrSelect(page) : async (/** @type {string} */ name, /** @type {string} */ screen) => { await press(page, name); return waitScreen(page, screen); };
  await page.evaluate(() => (/** @type {any} */ (window)).__integration.setApiToken("e2e-dmca-fixture-token"));
  if (!await until(page, () => (/** @type {any} */ (window)).__integration.dmca.inbox?.items.length === 2, null)) throw new Error("notice fixtures did not load");
  if (VR) {
    await until(page, () => (/** @type {any} */ (window)).__integration.menu.xr.available, null);
    await page.locator("button.aerobeat-vr-button").click();
    if (!await until(page, () => (/** @type {any} */ (window)).__integration.menu.xr.active, null)) throw new Error("VR did not present");
    await page.evaluate(() => { const d = (/** @type {any} */ (window)).__xrDevice; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1); });
    await page.waitForTimeout(1200);
  }
  await navigate("library", "library");
  await navigate(`bubble-${await libraryBubble(page, "action", "inbox")}`, "inbox");
  await navigate("bubble-1", "message");
  const first = (await dmca(page)).cards.message;
  if (!step(`reader ${mode} opens a measured multipage notice`, first?.page === 0 && first.pageCount > 1 && first.pageCount <= 20)) throw new Error("reader page state missing");
  const pages = [];
  for (let p = 0; p < first.pageCount; p++) {
    if (!await until(page, (/** @type {number} */ n) => (/** @type {any} */ (window)).__integration.dmca.cards.message?.page === n, p)) throw new Error(`page ${p + 1} was not reached by input`);
    await page.waitForTimeout(450);
    const s = await dmca(page), card = s.cards.message;
    const paint = await page.evaluate(() => { const m = (/** @type {any} */ (window)).__integration.menu, c = document.createElement("canvas").getContext("2d"); c.font = "400 26px system-ui, sans-serif"; return { shown: Boolean(m.app.root.findByName("dmca-card")?.enabled), targets: m.targets.filter((/** @type {any} */ t) => t.visible && t.name.startsWith("bubble-")).length, widths: (/** @type {any} */ (window)).__integration.dmca.cards.message.bodyLines.map((/** @type {string} */ l) => c.measureText(l).width) }; });
    step(`reader ${mode} page ${p + 1}/${first.pageCount} is visible, fits and has correct neighbours`, paint.shown && card.bodyLines.length > 0 && card.bodyLines.length <= 4 && paint.widths.every((/** @type {number} */ w) => w <= 410.01) && !card.bodyLines.some((/** @type {string} */ l) => l.includes("…")) && card.foot.includes(`Page ${p + 1} of ${first.pageCount}`) && paint.targets === 2 + Number(p > 0) + Number(p + 1 < first.pageCount));
    pages.push({ page: p, lines: card.bodyLines, foot: card.foot });
    await page.screenshot({ path: path.join(outDir, `dmca-reader-${mode}-page-${p + 1}.png`) });
    if (p + 1 < first.pageCount) await navigate(p === 0 ? "bubble-3" : "bubble-4", "message");
  }
  const normal = (/** @type {string} */ s) => s.replace(/\s/gu, "");
  step(`reader ${mode} every source character is reachable, including claimant, legal ID and final counter instructions`, normal(pages.flatMap((p) => p.lines).join("")) === normal(READER_NOTICE.body));
  await navigate("bubble-3", "message");
  step(`reader ${mode} Previous returns to the exact prior page`, await until(page, (/** @type {number} */ n) => (/** @type {any} */ (window)).__integration.dmca.cards.message.page === n, first.pageCount - 2));
  // In VR the link opens an explanatory note, not a browser in the headset.
  if (VR) {
    await navigate("bubble-2", "message");
    step("reader vr Open link includes headset guidance in the screen-reader status", (await page.locator("#menu-status").textContent())?.includes("help/copyright/") === true);
  } else {
    const popup = page.waitForEvent("popup");
    await navigate("bubble-2", "message");
    const help = await popup;
    await help.getByRole("heading", { level: 1, name: "Copyright notices and removals", exact: true }).waitFor();
    step("reader flat Open link opens the actual copyright-help document", help.url().startsWith("https://www.aerobeat-workouts.com/help/copyright/") && await help.locator("#counter-notice").count() === 1);
    await help.close(); await page.bringToFront();
  }
  await navigate("bubble-1", "inbox");
  await navigate("bubble-2", "message");
  const short = (await dmca(page)).cards.message;
  step(`reader ${mode} short message stays one page without paging controls`, short.page === 0 && short.pageCount === 1 && short.bodyLines.join(" ") === "Your song is back." && !short.foot.includes("Page"));
  await page.screenshot({ path: path.join(outDir, `dmca-reader-${mode}-short.png`) });
  await navigate("bubble-1", "inbox");
  await navigate("bubble-1", "message");
  const reopened = await dmca(page);
  step(`reader ${mode} reopening resets page, read stays local and POST happens once`, reopened.cards.message.page === 0 && reopened.inbox.unread === 0 && j.api.filter((r) => r.method === "POST" && r.path === "/v1/inbox/m2/read").length === 1);
  writeFileSync(path.join(outDir, `dmca-reader-${mode}.json`), JSON.stringify({ source: READER_NOTICE.body, pages, short, build: buildInfo, api: j.api, errors: j.errors }, null, 2) + "\n");
  step(`reader ${mode} no page errors`, j.errors.length === 0, j.errors.join(" | "));
}

let buildInfo = null;
try {
  // The built page calls its own API origin; --api names that origin (a different one cannot be reached without a rebuild).
  if (REAL && new URL(API).origin !== PAGE_API) { step(`setup --api ${API}: the built page talks to ${PAGE_API} only`, false); throw new Error("no token"); }
  if (REAL && VR) { step("setup --vr runs with the fixture API only", false); throw new Error("no token"); }
  if (REAL && !token) { step("setup --api needs --token <id token> (or AEROBEAT_API_TOKEN; a paid athlete)", false); throw new Error("no token"); }
  console.log(`--- DMCA (${REAL ? "real API" : "fixture API"}) on ${base} ---`);
  const J = await open();
  buildInfo = await J.page.evaluate(() => (/** @type {any} */ (window)).__integration.build);
  step("0 the built page opens; playlists shown", J.ok, J.shown);

  if (READER) {
    await noticeReader(J);
    await J.context.close();
    throw new Error("reader-done");
  }

  if (VR) {
    // VR: one journey to the removed card, driven by the right controller's ray and trigger.
    const ev = (/** @type {any} */ fn, /** @type {unknown} */ arg) => J.page.evaluate(fn, arg);
    const trigger = (/** @type {number} */ v) => ev((/** @type {number} */ val) => (/** @type {any} */ (window)).__xrDevice.controllers.right.updateButtonValue("trigger", val), v);
    const aim = (/** @type {string} */ name) => ev((/** @type {string} */ n) => {
      const m = (/** @type {any} */ (window)).__integration.menu, dev = (/** @type {any} */ (window)).__xrDevice, c = dev.controllers.right, R = m.context.camera.parent.getPosition(), h = dev.position;
      c.position.set(h.x + 0.18, h.y - 0.35, h.z - 0.25);
      const o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z }, t = m.targets.find((/** @type {any} */ x) => x.name === n).hit.getPosition();
      let d = { x: t.x - o.x, y: t.y - o.y, z: t.z - o.z }; const L = Math.hypot(d.x, d.y, d.z); d = { x: d.x / L, y: d.y / L, z: d.z / L };
      let q = [d.y, -d.x, 0, 1 - d.z]; const qn = Math.hypot(...q); q = q.map((v) => v / qn); c.quaternion.set(q[0], q[1], q[2], q[3]);
    }, name);
    const select = async (/** @type {string} */ name, /** @type {string} */ screen) => {
      await until(J.page, () => !(/** @type {any} */ (window)).__integration.menu.moving, null, 15000);
      // Look away first: a target that rises under a resting ray must be left once (menu safety rule).
      await ev(() => { const c = (/** @type {any} */ (window)).__xrDevice.controllers.right; c.quaternion.set(0.7071, 0, 0, 0.7071); });
      await J.page.waitForTimeout(400);
      await aim(name); await J.page.waitForTimeout(400);
      await trigger(1); await until(J.page, (/** @type {string} */ id) => (/** @type {any} */ (window)).__integration.menu.screen.id === id, screen, 6000);
      await J.page.waitForTimeout(150); await trigger(0); await J.page.waitForTimeout(300);
      return waitScreen(J.page, screen);
    };
    await J.page.evaluate((t) => (/** @type {any} */ (window)).__integration.setApiToken(t), "e2e-dmca-fixture-token");
    await until(J.page, () => (/** @type {any} */ (window)).__integration.menu.xr.available, null, 10000);
    await J.page.locator("button.aerobeat-vr-button").click();
    const active = await until(J.page, () => (/** @type {any} */ (window)).__integration.menu.xr.active, null, 10000);
    await ev(() => { const d = (/** @type {any} */ (window)).__xrDevice; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1); });
    await J.page.waitForTimeout(1200);
    step("vr 1 Enter VR (IWER Quest 3): the menu presents", active);
    // The swapped daily's line under the hero on home, in the headset (design-frame position below the hero).
    await until(J.page, () => { const m = (/** @type {any} */ (window)).__integration.menu; return m.screen.id === "home" && !m.moving; }, null, 15000);
    const line = await until(J.page, () => (/** @type {any} */ (window)).__integration.dmca.dailyLine, null, 10000);
    const where = await J.page.evaluate(() => {
      const m = (/** @type {any} */ (window)).__integration.menu, cap = m.app.root.findByName("dmca-daily-swapped"), hero = m.targets.find((/** @type {any} */ t) => t.name === "hero");
      if (!cap || !hero) return null;
      const c = m.designProject(cap.getPosition()), h = m.designProject(hero.root.getPosition());
      return { xr: m.xr.active, screen: m.screen.id, swapped: Boolean((/** @type {any} */ (window)).__integration.content.playlistOfTheDay.swapped), caption: { x: Math.round(c.x), y: Math.round(c.y) }, hero: { x: Math.round(h.x), y: Math.round(h.y) } };
    });
    step("vr 1a home in VR: the swapped-daily line shows under the daily", line && Boolean(where?.xr && where.swapped && where.screen === "home" && where.caption.y > where.hero.y && Math.abs(where.caption.x - where.hero.x) < 5), JSON.stringify({ line, where }));
    await J.page.waitForTimeout(600);
    {
      let buf = Buffer.alloc(0);
      for (let i = 0; i < 40; i++) { buf = await J.page.screenshot(); if (buf.length > 30000) break; await J.page.waitForTimeout(100); }
      writeFileSync(path.join(outDir, "dmca-daily-swapped-vr.png"), buf);
      captures.push({ state: "dmca-daily-swapped-vr", buf });
    }
    const lib = await select("library", "library");
    const ai = await libraryBubble(J.page, "place", "archive");
    const arc = lib && await select(`bubble-${ai}`, "archive");
    const ri = await J.page.evaluate(() => (/** @type {any} */ (window)).__integration.state.premium.archive.slice(0, 4).findIndex((/** @type {any} */ p) => p.removed) + 1);
    const card = arc && ri > 0 && await select(`bubble-${ri}`, "removed");
    await J.page.waitForTimeout(800);
    const s1 = await dmca(J.page);
    const vis = await J.page.evaluate(() => { const m = (/** @type {any} */ (window)).__integration.menu; return { xr: m.xr.active, card: m.app.root.findByName("dmca-card")?.enabled ?? false, bubbles: m.targets.filter((/** @type {any} */ o) => o.visible && o.name.startsWith("bubble-")).map((/** @type {any} */ o) => o.name) }; });
    step("vr 2 ray + trigger: Library -> Archive -> the removed playlist opens its card in VR (shown, one bubble), no run", Boolean(card) && vis.xr && vis.card && vis.bubbles.length === 1 && s1.cards.removed?.body === "This playlist was removed after a copyright notice." && s1.mode === "menu", JSON.stringify({ lib, arc, ri, screen: s1.screen, vis, card: s1.cards.removed, mode: s1.mode }));
    await J.page.waitForTimeout(600);
    let buf = Buffer.alloc(0);
    for (let i = 0; i < 40; i++) { buf = await J.page.screenshot(); if (buf.length > 30000) break; await J.page.waitForTimeout(100); }
    writeFileSync(path.join(outDir, "dmca-removed-card-vr.png"), buf);
    captures.push({ state: "dmca-removed-card-vr", buf });
    step("vr 3 no page errors", J.errors.length === 0, J.errors.slice(0, 3).join(" | "));
    await J.context.close();
    throw new Error("vr-done");
  }

  // 1 swapped daily
  await settle(J.page);
  let s = await dmca(J.page);
  if (s.swapped || !REAL) {
    const line = await until(J.page, () => (/** @type {any} */ (window)).__integration.dmca.dailyLine, null, 10000);
    step("1 swapped daily: the line shows under the daily on home", s.swapped && line && s.screen === "home", JSON.stringify({ swapped: s.swapped, line, screen: s.screen }));
    await shot(J.page, "dmca-daily-swapped");
  } else skip("1 swapped daily", "the live daily is not swapped today");

  // Sign in (paid): archive + inbox load
  const tier = await J.page.evaluate((t) => (/** @type {any} */ (window)).__integration.setApiToken(t), REAL ? token : "e2e-dmca-fixture-token");
  // Fresh owned rehearsal accounts complete the same visible onboarding as an athlete.
  if (REAL) {
    const kit = async (/** @type {string} */ key) => {
      await J.page.waitForFunction((k) => Object.keys((/** @type {any} */ (window)).__integration.menu.hands.targetsOnScreen()).some((n) => n.startsWith(k + "#")), key);
      await J.page.waitForTimeout(800);
      const r = await J.page.evaluate((k) => { const all = (/** @type {any} */ (window)).__integration.menu.hands.targetsOnScreen(); const n = Object.keys(all).filter((x) => x.startsWith(k + "#")).sort((a, b) => Number(b.split("#")[1]) - Number(a.split("#")[1]))[0]; return all[n]; }, key);
      await J.page.mouse.click((r.left + r.right) / 2, (r.top + r.bottom) / 2);
      await J.page.mouse.move(1250, 30); await J.page.waitForTimeout(800);
    };
    const setup = () => J.page.evaluate(() => (/** @type {any} */ (window)).__integration.setup);
    if ((await setup())?.ageOpen) { await kit("age-continue"); await kit("age-confirm"); }
    if ((await setup())?.handleOpen) await kit("handle-0");
    if ((await setup())?.rightsOpen) { await kit("rights-checkbox"); await kit("rights-continue"); }
    step("2 onboarding: actual age confirmation, handle and rights steps complete", await waitScreen(J.page, "home"));
  }
  s = await dmca(J.page);
  step("2 signed in (paid): archive loaded (removed playlists kept), inbox loaded", (tier === "paid" || tier === "admin") && (REAL || (s.archive.some((p) => p.removed && p.maps === 0) && s.inbox?.unread === 1)), JSON.stringify({ tier, archive: s.archive, unread: s.inbox?.unread ?? null }));

  // 2 removed playlist card
  const gone = s.archive.find((p) => p.removed);
  if (gone) {
    await J.page.waitForTimeout(400);
    await press(J.page, "library"); await waitScreen(J.page, "library");
    const ai = await libraryBubble(J.page, "place", "archive");
    await press(J.page, `bubble-${ai}`);
    step("2a Library -> Archive", await waitScreen(J.page, "archive"));
    const ri = await J.page.evaluate((id) => { const x = (/** @type {any} */ (window)).__integration; return x.state.premium.archive.slice(0, 4).findIndex((/** @type {any} */ p) => p.id === id) + 1; }, gone.id);
    await press(J.page, `bubble-${ri}`);
    const onCard = await waitScreen(J.page, "removed");
    await settle(J.page);
    s = await dmca(J.page);
    const card = s.cards.removed;
    step("2b the removed playlist opens its card: title struck through, grey, the copyright text; it does not play", onCard && card?.title === gone.name && card.strike && card.grey && card.body === "This playlist was removed after a copyright notice." && s.mode === "menu", JSON.stringify({ screen: s.screen, card, mode: s.mode }));
    const item = await J.page.evaluate(() => (/** @type {any} */ (window)).__integration.menu.screen.id === "removed" && (/** @type {any} */ (window)).__integration.dmca.cards.removed);
    const similar = await J.page.evaluate(() => { const m = (/** @type {any} */ (window)).__integration.menu; return m.targets.filter((/** @type {any} */ o) => o.visible && o.name.startsWith("bubble-")).map((/** @type {any} */ o) => o.name); });
    step("2c one bubble: \"Play a similar playlist\"", Boolean(item) && similar.length === 1, JSON.stringify(similar));
    await shot(J.page, "dmca-removed-card");
    if (PLAY) {
      const t0 = Date.now();
      await press(J.page, "bubble-1");
      const asked = await until(J.page, () => (/** @type {any} */ (window)).__integration.state.run !== null, null, 30000);
      const run = await J.page.evaluate(() => { const r = (/** @type {any} */ (window)).__integration.state.run; return r && { playlist: r.playlist.id, name: r.playlist.name, songs: r.queue.length }; });
      const get = J.api.find((r) => r.method === "GET" && r.path.startsWith("/v1/playlists/") && r.path !== `/v1/playlists/${gone.id}` && !["/v1/playlists/daily", "/v1/playlists/mine"].includes(r.path));
      step("2d \"Play a similar playlist\" asks GET /v1/playlists/<replacement> and starts a run of it", asked && Boolean(get) && get?.status === 200 && Boolean(run) && run?.playlist === get?.path.split("/").pop(), JSON.stringify({ get, run }));
      const playing = await until(J.page, () => { const g = /** @type {any} */ (document.querySelector("aero-game")), ss = g.graph?.gameplay.getSnapshot().session; return document.body.classList.contains("hosted") && Boolean(g.hostedFlat && g.sessionStartRequested) && ss?.purpose === "play" && ss?.state === "playing" && g.graph.audio.getStatus().state === "playing"; }, null, 120000);
      const audioBefore = await J.page.evaluate(() => (/** @type {any} */ (document.querySelector("aero-game"))).graph?.audio.getStatus());
      if (playing) await J.page.waitForTimeout(3000);
      const audioAfter = await J.page.evaluate(() => (/** @type {any} */ (document.querySelector("aero-game"))).graph?.audio.getStatus());
      step("2e audio clock advances during actual gameplay", playing && audioAfter?.state === "playing" && audioAfter.positionSeconds > audioBefore.positionSeconds + 1, JSON.stringify({ before: audioBefore, after: audioAfter }));
      step(`2e the replacement's first song plays in the game (${((Date.now() - t0) / 1000).toFixed(1)} s)`, playing, JSON.stringify(await J.page.evaluate(() => { const g = /** @type {any} */ (document.querySelector("aero-game")); return { body: document.body.className, state: g.graph?.gameplay.getSnapshot().session?.state, hosted: Boolean(g.hostedFlat), requested: g.sessionStartRequested, notes: (/** @type {any} */ (window)).__notes.slice(-4), error: g.lastError?.message }; })));
      if (REAL) await shot(J.page, "dmca-replacement-playing");
      // Back to the menu: results after a run that played, home after a failed start.
      if (await J.page.locator("#back-to-menu").isVisible()) await J.page.locator("#back-to-menu").click();
      await until(J.page, () => { const x = (/** @type {any} */ (window)).__integration; return x.state.mode === "menu" && ["results", "home"].includes(x.menu.screen.id) && !x.menu.moving; }, null, 30000);
      if ((await dmca(J.page)).screen !== "home") { await press(J.page, "back"); await waitScreen(J.page, "home"); }
    } else { skip("2d Play a similar playlist", "--no-play"); await press(J.page, "back"); await waitScreen(J.page, "home"); }
  } else skip("2 removed playlist card", "the archive has no removed playlist today");

  // 3 inbox
  s = await dmca(J.page);
  if (s.inbox) {
    await settle(J.page);
    await press(J.page, "library"); await waitScreen(J.page, "library");
    const row = await J.page.evaluate(() => (/** @type {any} */ (window)).__integration.libraryPlace().items.find((/** @type {any} */ it) => it.action === "inbox"));
    step("3 Library shows the Inbox row with the unread count", row?.title === "Inbox" && row.sub === (s.inbox.unread > 0 ? `${s.inbox.unread} new` : "No new messages"), JSON.stringify(row));
    const ii = await libraryBubble(J.page, "action", "inbox");
    await press(J.page, `bubble-${ii}`);
    step("3a the Inbox row opens the message list", await waitScreen(J.page, "inbox"));
    const unread = s.inbox.items.find((/** @type {any} */ m) => !m.read) ?? s.inbox.items[0];
    if (unread) {
      const mi = s.inbox.items.slice(0, 4).findIndex((/** @type {any} */ m) => m.id === unread.id) + 1;
      await press(J.page, `bubble-${mi}`);
      const opened = await waitScreen(J.page, "message");
      await J.page.waitForTimeout(800);
      s = await dmca(J.page);
      const post = J.api.find((r) => r.method === "POST" && r.path === `/v1/inbox/${unread.id}/read`);
      step("3b opening a message shows its title and body; POST /v1/inbox/<id>/read; unread drops", opened && s.cards.message?.title === unread.title && s.cards.message?.body === unread.body && (unread.read || (Boolean(post) && s.inbox.items.find((/** @type {any} */ m) => m.id === unread.id)?.read === true)), JSON.stringify({ card: s.cards.message, post, unread: s.inbox.unread }));
      await shot(J.page, "dmca-inbox-open");
    } else skip("3b open a message", "the inbox is empty");
  } else skip("3 inbox", "no inbox for this athlete (GET /v1/inbox 404 or failed)");

  step("4 no page errors", J.errors.length === 0, J.errors.slice(0, 3).join(" | "));
  if (REAL) {
    const help = await J.context.newPage();
    const response = await help.goto("https://www.aerobeat-workouts.com/help/copyright/");
    const heading = help.getByRole("heading", { level: 1, name: "Copyright notices and removals", exact: true });
    await heading.waitFor();
    step("5 public copyright help is a real document, not a site fallback", response?.status() === 200 && await heading.count() === 1 && await help.locator("#counter-notice").count() === 1 && await help.getByText("Pending registration.", { exact: true }).count() === 1);
    await help.screenshot({ path: path.join(outDir, "copyright-help.png"), fullPage: true });
    await help.close();
  }
  await J.context.close();
} catch (error) {
  if (!(error instanceof Error && ["no token", "vr-done", "reader-done"].includes(error.message))) step("unexpected error", false, error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") ?? error.message : String(error));
} finally {
  // Goldens: fixture runs only (the real API's content changes).
  if (!REAL) {
    const manifestPath = path.join(goldensDir, "manifest.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    const head = (() => { try { return execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: repo }).toString().trim(); } catch { return "?"; } })();
    const build = buildInfo?.["@aerobeat/web-assembly"] ?? head;
    let changed = false;
    for (const { state, buf } of captures) {
      const spec = STATES[state];
      const accepted = path.join(goldensDir, "accepted", `${state}.png`), candidate = path.join(goldensDir, "candidates", `${state}.png`);
      const golden = existsSync(accepted) ? accepted : existsSync(candidate) && !updateCandidates ? candidate : null;
      if (!golden) {
        const previous = manifest.states.find((/** @type {any} */ x) => x.state === state);
        const history = [...(previous?.history ?? [])];
        if (previous) history.push({ date: new Date().toISOString().slice(0, 10), replacedBuild: previous.build, change: updateReason ?? "candidate rewritten with --update-candidates" });
        writeFileSync(candidate, buf);
        manifest.states = manifest.states.filter((/** @type {any} */ x) => x.state !== state).concat({ state, viewport: `${viewport.width}x${viewport.height}`, build, sources: buildInfo ?? null, date: new Date().toISOString().slice(0, 10), status: existsSync(accepted) ? "accepted" : "candidate", compare: "strict", threshold: THRESHOLD, masks: spec.masks, what: spec.what, source: runLabel, writer: "scripts/e2e-integration-dmca.mjs", ...(history.length ? { history } : {}) });
        changed = true;
        step(`golden ${state}`, true, `${previous ? "candidate rewritten" : "new candidate written"}: design/integration-goldens/candidates/${state}.png`);
        continue;
      }
      const m = await compareImages(browser, buf, readFileSync(golden), spec.masks);
      step(`golden ${state}`, m.ratio <= MAX_DIFF_RATIO, `${(m.ratio * 100).toFixed(2)}% differ (${m.differing}/${m.compared}) vs ${path.relative(repo, golden)}; actual .tmp/integration-e2e/${runLabel}/${state}.png`);
    }
    if (changed) writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  }
  await browser.close();
  server?.close();
}
const failed = results.filter((r) => r.pass === false);
const ok = failed.length === 0 && results.some((r) => r.pass);
console.log(`ORACLE integration-dmca ${ok ? "PASS" : "FAIL"} (${results.filter((r) => r.pass).length} pass, ${failed.length} fail, ${results.filter((r) => r.pass === null).length} skip; api ${REAL ? "real" : "fixtures"}; page ${base}; build ${buildInfo?.["@aerobeat/web-assembly"] ?? "?"}; shots .tmp/integration-e2e/${runLabel}${failed.length ? `; failed: ${failed.map((r) => r.name).join(", ")}` : ""})`);
process.exit(ok ? 0 : 1);
