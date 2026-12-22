// @ts-check
// Integration build, API-backed playlists (src/integration/api-content.js), against the real
// AeroBeat API and BeatSaver on the built page (dist-integration) with the public /review/ CSP.
// Served on http://localhost:5173 because the API's CORS allows only that origin and the site.
//
//   fallback   no daily yet (404): the playlist of the day is the BeatSaver catalog; sources flag
//   review     ?playlist=<id>&review=1 waits for __integration.setApiToken, asks the API with the
//              token, and falls back with a note when the id is unknown
//   api-song   (needs AEROBEAT_API_TOKEN, a signed-in athlete entitled to the song) a song of an API
//              playlist: package from the API, audio from the BeatSaver archive, ffmpeg.wasm edits,
//              AEROPKG1, imported into the game's library and played; activity bodies checked
//   guest-403  a guest asking for a cached but not-entitled song: 403, note, BeatSaver import plays
//
// Activity POSTs are intercepted (body checked, answered 201) so test runs do not count as plays.
// The token is read from the environment, handed to the page, and never printed.
//
//   AEROBEAT_API_TOKEN=<id token> node scripts/e2e-integration-api.mjs [--song=2144] [--guest-song=5aa2] [--only=fallback,review]
import http from "node:http";
import path from "node:path";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const flag = (/** @type {string} */ name) => { const a = process.argv.find((x) => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : null; };
const SONG = flag("song") ?? "2144", GUEST_SONG = flag("guest-song") ?? "5aa2";
const only = flag("only")?.split(",") ?? ["fallback", "review", "api-song", "guest-403"];
const token = process.env.AEROBEAT_API_TOKEN ?? "";
const CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://cdn.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://eu.cdn.beatsaver.com https://na.cdn.beatsaver.com; font-src 'self'; connect-src 'self' blob: data: https://api.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://api.aerobeat-workouts.com https://cdn.jsdelivr.net https://storage.googleapis.com; media-src 'self' blob: https://cfcdn.beatsaver.com https://r2cdn.beatsaver.com; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'";
const TYPES = /** @type {Record<string, string>} */ ({ ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".json": "application/json", ".ico": "image/x-icon", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".glb": "model/gltf-binary", ".task": "application/octet-stream", ".woff2": "font/woff2", ".otf": "font/otf", ".ttf": "font/ttf", ".svg": "image/svg+xml", ".ktx2": "image/ktx2" });

/** @type {{name: string, pass: boolean}[]} */
const results = [];
const step = (/** @type {string} */ name, /** @type {boolean} */ pass, detail = "") => { results.push({ name, pass }); console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail ? ` :: ${detail}` : ""}`); return pass; };

const root = path.join(repo, "dist-integration");
if (!existsSync(path.join(root, "integration.html"))) { console.log("FAIL setup :: build first: npx vite build --config vite.integration.config.js"); process.exit(1); }
const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url ?? "/", "http://local");
  const rel = decodeURIComponent(pathname.replace(/^\/review\/integration\//u, ""));
  const file = path.normalize(path.join(root, rel === "" ? "integration.html" : rel));
  if (!pathname.startsWith("/review/integration/") || !file.startsWith(root + path.sep)) { res.writeHead(404); res.end(); return; }
  try { const body = await readFile(file); res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream", "content-security-policy": CSP, "cache-control": "no-cache" }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((resolve) => server.listen(5173, "localhost", () => resolve(undefined)));
const base = "http://localhost:5173/review/integration/";
const browser = await chromium.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });

/** A fresh context and page with API traffic recorded (status and whether a token was sent). */
async function open(/** @type {string} */ query) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await context.grantPermissions(["camera", "microphone"], { origin: "http://localhost:5173" });
  const page = await context.newPage();
  /** @type {{method: string, path: string, auth: boolean, status: number}[]} */
  const api = [];
  /** @type {Record<string, unknown>[]} */
  const activity = [];
  /** @type {string[]} */
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => { const u = new URL(r.url()); if (u.host === "api.aerobeat-workouts.com" && r.request().method() !== "OPTIONS") api.push({ method: r.request().method(), path: u.pathname, auth: Boolean(r.request().headers().authorization), status: r.status() }); });
  await page.route("https://api.aerobeat-workouts.com/v1/activity", async (route) => {
    if (route.request().method() === "POST") { activity.push({ auth: Boolean(route.request().headers().authorization), body: route.request().postDataJSON() }); await route.fulfill({ status: 201, headers: { "access-control-allow-origin": "http://localhost:5173", "content-type": "application/json" }, body: '{"id":"intercepted"}' }); }
    else await route.continue();
  });
  await page.addInitScript(() => { const w = /** @type {any} */ (window); w.__notes = []; addEventListener("DOMContentLoaded", () => { const n = document.getElementById("menu-status"); if (n) new MutationObserver(() => { if (n.textContent) w.__notes.push(n.textContent); }).observe(n, { childList: true, characterData: true, subtree: true }); }); });
  const response = await page.goto(base + query, { waitUntil: "load", timeout: 90000 });
  await page.waitForFunction(() => Boolean((/** @type {any} */ (window)).__integration?.menu), null, { timeout: 90000 });
  return { context, page, api, activity, errors, ok: response?.ok() === true };
}
const ready = (/** @type {import("playwright").Page} */ page) => page.evaluate(() => (/** @type {any} */ (window)).__integration.contentShown.then(() => "ok", (/** @type {any} */ e) => `error: ${e?.message ?? e}`));
const connected = (/** @type {import("playwright").Page} */ page) => page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector("aero-game")); return Boolean(g.graph && g.lifecycle === "connected"); }, null, { timeout: 90000 });
const sources = (/** @type {import("playwright").Page} */ page) => page.evaluate(() => { const c = (/** @type {any} */ (window)).__integration.content; return { sources: c.sources, potd: { name: c.playlistOfTheDay.name, source: c.playlistOfTheDay.source, maps: c.playlistOfTheDay.maps.length }, recommended: c.recommended.map((/** @type {any} */ p) => p.source) }; });
/** Starts a one-song run on an API playlist containing `mapId` (the integration's test hook). */
const runApiSong = (/** @type {import("playwright").Page} */ page, /** @type {string} */ mapId, /** @type {string} */ title) => page.evaluate(([id, name]) => {
  const map = { id, name, songName: name, artist: "", mapper: "", cover: null, provider: "beatsaver", mapId: id, bpm: null, seconds: null };
  const playlist = { id: "e2e-api-check", name: "API check", owner: "AeroBeat", source: "aerobeat-api", cover: null, maps: [map] };
  void (/** @type {any} */ (window)).__integration.startRun("play", playlist, [map]);
}, [mapId, title]);
// Flat Play shares the menu's hosted world; require the real committed session, not the old DOM-game class.
const playing = (/** @type {import("playwright").Page} */ page, timeout = 240000) => page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector("aero-game")), s = g.graph?.gameplay.getSnapshot().session; return document.body.classList.contains("hosted") && Boolean(g.hostedFlat && g.sessionStartRequested) && s?.purpose === "play" && !["idle", "stopped", "completed"].includes(s?.state); }, null, { timeout, polling: 250 }).then(() => true, () => false);
const selectedCollection = (/** @type {import("playwright").Page} */ page) => page.evaluate(async () => {
  const g = /** @type {any} */ (document.querySelector("aero-game")), id = g.libraryView.selectedCollectionId;
  const c = id ? { ...(await g.graph.authoring.getCollection(id)), ...(await g.graph.authoring.getCollectionReimportSource(id)) } : null;
  const content = g.graph.content.getSnapshot();
  return { collectionId: id, songName: c?.songName ?? null, sourceProvider: c?.sourceProvider ?? null, sourceId: c?.sourceId ?? null, difficulties: c?.packages?.length ?? 0, contentPackage: content.packageId, audio: content.song?.audio?.filePath ?? null };
});
const notes = (/** @type {import("playwright").Page} */ page) => page.evaluate(() => (/** @type {any} */ (window)).__notes.slice(-6));

try {
  if (only.includes("fallback")) {
    console.log("--- fallback (guest, live API daily) ---");
    const J = await open("");
    const shown = await ready(J.page);
    const s = await sources(J.page);
    const daily = J.api.find((r) => r.path === "/v1/playlists/daily");
    if (daily?.status === 200) step("fallback 1 the live API has a daily: it is the playlist of the day", shown === "ok" && s.sources.playlistOfTheDay === "api-daily" && s.potd.source === "aerobeat-api" && s.potd.maps > 0, JSON.stringify({ daily, ...s }));
    else step("fallback 1 no daily (live 404): the playlist of the day is the BeatSaver catalog, flagged beatsaver", shown === "ok" && daily?.status === 404 && !daily.auth && s.sources.playlistOfTheDay === "beatsaver" && s.potd.source === "beatsaver" && s.potd.maps > 0, JSON.stringify({ daily, ...s }));
    step("fallback 2 recommendations stay the BeatSaver catalog", s.recommended.length === 3 && s.recommended.every((x) => x === "beatsaver" || x === "aerobeat-authored"), JSON.stringify(s.recommended));
    step("fallback 3 guest sends no token and no activity", J.api.every((r) => !r.auth) && J.activity.length === 0, JSON.stringify(J.api));
    step("fallback 4 no page errors", J.errors.length === 0, J.errors.slice(0, 3).join(" | "));
    await J.context.close();
  }

  if (only.includes("review")) {
    console.log("--- review by id (?playlist=&review=1, token through setApiToken) ---");
    const J = await open("?playlist=e2e-no-such-playlist&review=1");
    await J.page.waitForTimeout(1500);
    const waited = !J.api.some((r) => r.path.startsWith("/v1/playlists/"));
    await J.page.evaluate((t) => (/** @type {any} */ (window)).__integration.setApiToken(t || "e2e-invalid-token"), token);
    const shown = await ready(J.page);
    const s = await sources(J.page);
    const asked = J.api.find((r) => r.path === "/v1/playlists/e2e-no-such-playlist");
    step("review 1 the page waits for the token before asking for the playlist", waited, JSON.stringify(J.api));
    step("review 2 GET /v1/playlists/:id is sent with the token", Boolean(asked?.auth), JSON.stringify(asked));
    step("review 3 an unknown id falls back to the BeatSaver catalog with a screen-reader status", shown === "ok" && s.sources.playlistOfTheDay === "beatsaver" && (await notes(J.page)).some((n) => n.includes("e2e-no-such-playlist")), JSON.stringify({ asked, sources: s.sources, notes: await notes(J.page), admin: J.api.find((r) => r.path === "/v1/admin/playlists") }));
    const leaked = await J.page.evaluate((t) => Boolean(t) && (location.href.includes(t) || JSON.stringify(localStorage).includes(t) || JSON.stringify(sessionStorage).includes(t)), token);
    step("review 4 the token is not in the URL or web storage", !leaked);
    await J.context.close();
  }

  if (only.includes("api-song")) {
    console.log(`--- api-song (signed in, beatsaver:${SONG} from the API package) ---`);
    if (!token) step("api-song needs AEROBEAT_API_TOKEN (an athlete entitled to the song)", false);
    else {
      const J = await open("");
      await ready(J.page); await connected(J.page);
      await J.page.evaluate((t) => (/** @type {any} */ (window)).__integration.setApiToken(t), token);
      const t0 = Date.now();
      await runApiSong(J.page, SONG, `API song ${SONG}`);
      const started = await playing(J.page);
      const seconds = ((Date.now() - t0) / 1000).toFixed(1);
      const pkg = J.api.find((r) => r.path === `/v1/maps/beatsaver/${SONG}/package`);
      const lib = await selectedCollection(J.page);
      step(`api-song 1 the package downloads from the API with the token (200)`, pkg?.status === 200 && pkg.auth, JSON.stringify(pkg));
      step(`api-song 2 the AEROPKG1 packages are in the game's library as one API collection, selected, and Play runs (${seconds} s)`, started && lib.sourceProvider === "aerobeat-api-beatsaver" && lib.sourceId === SONG && lib.songName !== SONG && lib.difficulties > 0 && Boolean(lib.audio), JSON.stringify({ started, lib, notes: await notes(J.page) }));
      await J.page.waitForTimeout(3000);
      await J.page.locator("#back-to-menu").click();
      await J.page.waitForFunction(() => (/** @type {any} */ (window)).__integration.state.mode === "menu", null, { timeout: 20000 });
      await J.page.waitForTimeout(500);
      const kinds = J.activity.map((a) => /** @type {any} */ (a).body);
      // Activity v3 records the host's start and partial finish. A calibration-only stop is not
      // a counted song, so require exactly those two authenticated playlist events and no song_play.
      step("api-song 3 activity: authenticated playlist start and partial finish; no song_play or extra posts", J.activity.length === 2 && J.activity.every((a) => a.auth) && kinds.every((a) => a.kind === "playlist_play" && a.playlist === "e2e-api-check") && kinds[0]?.completed === undefined && kinds[0]?.partial === undefined && kinds[1]?.completed === true && kinds[1]?.partial === true, JSON.stringify(kinds));
      step("api-song 4 no page errors", J.errors.length === 0, J.errors.slice(0, 3).join(" | "));
      await J.context.close();
    }
  }

  if (only.includes("guest-403")) {
    console.log(`--- guest-403 (guest, beatsaver:${GUEST_SONG} cached but not entitled) ---`);
    const J = await open("");
    await ready(J.page); await connected(J.page);
    await runApiSong(J.page, GUEST_SONG, `Guest song ${GUEST_SONG}`);
    const started = await playing(J.page);
    const pkg = J.api.find((r) => r.path === `/v1/maps/beatsaver/${GUEST_SONG}/package`);
    const lib = await selectedCollection(J.page);
    const n = await notes(J.page);
    step("guest-403 1 the guest package request is refused (403, no token)", pkg?.status === 403 && !pkg.auth, JSON.stringify(pkg));
    step("guest-403 2 the screen-reader status mentions BeatSaver import and the fallback plays the song", started && n.some((x) => /BeatSaver import/u.test(x)) && lib.sourceProvider === "beatsaver" && lib.sourceId?.toLowerCase() === GUEST_SONG.toLowerCase(), JSON.stringify({ started, lib, notes: n }));
    await J.page.locator("#back-to-menu").click();
    await J.page.waitForTimeout(500);
    step("guest-403 3 guests send no activity", J.activity.length === 0, JSON.stringify(J.activity));
    step("guest-403 4 no page errors", J.errors.length === 0, J.errors.slice(0, 3).join(" | "));
    await J.context.close();
  }
} catch (error) { step("unexpected error", false, error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : String(error)); }
finally { await browser.close(); server.close(); }

const failed = results.filter((r) => !r.pass);
console.log(`ORACLE integration-api ${failed.length ? "FAIL" : "PASS"} (${results.length - failed.length}/${results.length}${failed.length ? `; failed: ${failed.map((r) => r.name).join(", ")}` : ""})`);
process.exit(failed.length ? 1 : 0);
