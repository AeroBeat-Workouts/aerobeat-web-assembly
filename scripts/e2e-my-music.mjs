// @ts-check
// My Music in the real game (src/integration/my-music.js, plan .plans/2026-12-02-my-music.md M3),
// on the built page (dist-integration, public /review/ CSP, http://localhost:5173) against the live
// AeroBeat API, S3 and the chart workers.
//
//   paid    Library → My Music → Add song: a beat file made here goes through the real file input
//           with the rights box (Add stays disabled until it is ticked), uploads (presigned PUT),
//           waits for its maps, then Songs → ready row → Play starts it in the game. My playlists
//           → New playlist, then Share with the free friend (checklist from GET /v1/friends).
//   free    Library → My Music opens Shared with me; the friend's playlist's Play starts the game.
// Library → My Music remains a menu bubble; tabs, song rows and Play/Share are genuine kit mouse targets.
//
// Accounts are throwaway (like aerobeat-vendor-aws ops/e2e-music.sh: Cognito admin create, admin
// tier change by email, friend request by code) and deleted at the end with their songs, playlists
// and records (KEEP=1 keeps them). Needs AWS_PROFILE=aerobeat credentials. Tokens stay in memory.
// Screenshots: evidence/my-music/.
//
//   npx vite build --config vite.integration.config.js && flock ~/.dsh/projects/aerobeat/.browser.lock node scripts/e2e-my-music.mjs
// AEROBEAT_BROWSER_WS connects to an allocated remote Playwright browser (no local Chromium).
// Forward Pico localhost:5173 to the browser host's localhost:5173 through SSH; keep AWS credentials local.
// Pass the published page URL as argv[2] to test that installed page instead (no local server/forward needed).
// AEROBEAT_MUSIC_DMCA=1 adds a real copyright-removal rehearsal after paid/free play. It uses
// only that run's owned upload, checks the admin plan before action, and restores in finally.
// Cleanup refuses the global restore job if an unrelated counter-notice is due; a cleanup gap
// fails the run and leaves our notice for the operator (never deletes another notice/audit).
// The rehearsal-mmgame-copyright-* ID uses the service's supported rehearsal-only zero-day clock.
import http from "node:http";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const projects = path.resolve(repo, "..");
const evidence = path.join(repo, "evidence/my-music");
const work = path.join(repo, ".tmp/e2e-my-music");
mkdirSync(evidence, { recursive: true }); mkdirSync(work, { recursive: true });
const B = "https://api.aerobeat-workouts.com";
const POOL = "us-east-1_5vfqfRKzQ", CID = "5muqonff85cduklpdd0941qftn";
const KEEP = process.env.KEEP === "1";
const CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://cdn.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://eu.cdn.beatsaver.com https://na.cdn.beatsaver.com; font-src 'self'; connect-src 'self' blob: data: https://api.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://api.aerobeat-workouts.com https://aerobeat-workouts.auth.us-east-1.amazoncognito.com https://aerobeat-charts-843645575621.s3.amazonaws.com https://aerobeat-charts-843645575621.s3.us-east-1.amazonaws.com https://cdn.jsdelivr.net https://storage.googleapis.com; media-src 'self' blob: https://cfcdn.beatsaver.com https://r2cdn.beatsaver.com; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'";
const TYPES = /** @type {Record<string, string>} */ ({ ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".json": "application/json", ".ico": "image/x-icon", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".glb": "model/gltf-binary", ".task": "application/octet-stream", ".woff2": "font/woff2", ".otf": "font/otf", ".ttf": "font/ttf", ".svg": "image/svg+xml", ".ktx2": "image/ktx2", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" });

/** @type {{name: string, pass: boolean}[]} */
const results = [];
const step = (/** @type {string} */ name, /** @type {boolean} */ pass, detail = "") => { results.push({ name, pass }); console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail ? ` :: ${detail}` : ""}`); return pass; };
class StepFailure extends Error {}
const must = (/** @type {string} */ name, /** @type {boolean} */ pass, detail = "") => { if (!step(name, pass, detail)) throw new StepFailure(name); };

// ---------- accounts (ops/e2e-music.sh) ----------
const env = { ...process.env, AWS_PROFILE: process.env.AWS_PROFILE ?? "aerobeat", AWS_REGION: "us-east-1", AWS_PAGER: "" };
const aws = (/** @type {string[]} */ args) => execFileSync("aws", args, { env, encoding: "utf8" }).trim();
/** @param {string} token @param {string} p @param {{method?: string, body?: unknown}} [o] */
async function api(token, p, o = {}) {
  const r = await fetch(B + p, { method: o.method ?? (o.body ? "POST" : "GET"), headers: { authorization: `Bearer ${token}`, ...(o.body ? { "content-type": "application/json" } : {}) }, body: o.body ? JSON.stringify(o.body) : undefined });
  const text = await r.text(); let body = null; try { body = JSON.parse(text); } catch { body = text; }
  return { status: r.status, body: /** @type {any} */ (body) };
}
const flowsBefore = JSON.parse(aws(["cognito-idp", "describe-user-pool-client", "--user-pool-id", POOL, "--client-id", CID, "--query", "UserPoolClient.ExplicitAuthFlows", "--output", "json"]));
/** e2e-music.sh's client settings, with the given explicit auth flows. @param {string[]} flows */
function setFlows(flows) {
  aws(["cognito-idp", "update-user-pool-client", "--user-pool-id", POOL, "--client-id", CID, "--client-name", "aerobeat-game", "--allowed-o-auth-flows", "code", "--allowed-o-auth-flows-user-pool-client", "--allowed-o-auth-scopes", "openid", "email", "profile", "--supported-identity-providers", "COGNITO", "Google",
    "--callback-urls", "https://aerobeat-workouts.com/auth/callback", "https://www.aerobeat-workouts.com/auth/callback", "http://localhost:5173/auth/callback", "--logout-urls", "https://aerobeat-workouts.com/", "https://www.aerobeat-workouts.com/", "http://localhost:5173/",
    "--read-attributes", "email", "email_verified", "custom:tier", "--write-attributes", "email", "--explicit-auth-flows", ...flows, "--prevent-user-existence-errors", "ENABLED", "--enable-token-revocation",
    "--access-token-validity", "60", "--id-token-validity", "60", "--refresh-token-validity", "30", "--token-validity-units", "AccessToken=minutes,IdToken=minutes,RefreshToken=days"]);
}
const adminFlow = !flowsBefore.includes("ALLOW_ADMIN_USER_PASSWORD_AUTH");
if (adminFlow) setFlows([...flowsBefore, "ALLOW_ADMIN_USER_PASSWORD_AUTH"]);
/** @type {{email: string, password: string, token: string, athleteId: string}[]} */
const accounts = [];
/** @param {string} kind */
async function makeAccount(kind) {
  const email = `pico-test+mmgame${kind}${Date.now()}@aerobeat-workouts.com`, password = `T${randomBytes(18).toString("base64url")}!9`;
  aws(["cognito-idp", "admin-create-user", "--user-pool-id", POOL, "--username", email, "--user-attributes", `Name=email,Value=${email}`, "Name=email_verified,Value=true", "--message-action", "SUPPRESS"]);
  const account = { email, password, token: "", athleteId: "" };
  accounts.push(account);
  aws(["cognito-idp", "admin-set-user-password", "--user-pool-id", POOL, "--username", email, "--password", password, "--permanent"]);
  account.token = aws(["cognito-idp", "admin-initiate-auth", "--user-pool-id", POOL, "--client-id", CID, "--auth-flow", "ADMIN_USER_PASSWORD_AUTH", "--auth-parameters", `USERNAME=${email},PASSWORD=${password}`, "--query", "AuthenticationResult.IdToken", "--output", "text"]);
  account.athleteId = (await api(account.token, "/v1/me")).body.athleteId;
  return account;
}
async function cleanup() {
  if (KEEP) { console.log(`KEEP=1: accounts kept: ${accounts.map((a) => a.email).join(", ")}`); return; }
  for (const a of accounts) {
    try {
      if (a.token) {
        const view = (await api(a.token, "/v1/music")).body;
        for (const s of view?.songs ?? []) await api(a.token, `/v1/music/${s.sha ?? s.youtubeId}`, { method: "DELETE" });
        for (const p of view?.playlists ?? []) await api(a.token, `/v1/music/playlists/${p.id}`, { method: "DELETE" });
      }
      if (a.athleteId) {
        const items = JSON.parse(aws(["dynamodb", "query", "--table-name", "aerobeat-social", "--key-condition-expression", "pk = :p", "--expression-attribute-values", JSON.stringify({ ":p": { S: `ath#${a.athleteId}` } }), "--query", "Items[].sk.S", "--output", "json"]));
        for (const sk of items) aws(["dynamodb", "delete-item", "--table-name", "aerobeat-social", "--key", JSON.stringify({ pk: { S: `ath#${a.athleteId}` }, sk: { S: sk } })]);
        const keys = JSON.parse(aws(["dynamodb", "scan", "--table-name", "aerobeat-social", "--filter-expression", "athleteId = :a", "--expression-attribute-values", JSON.stringify({ ":a": { S: a.athleteId } }), "--query", "Items[].pk.S", "--output", "json"]));
        for (const k of keys) aws(["dynamodb", "delete-item", "--table-name", "aerobeat-social", "--key", JSON.stringify({ pk: { S: k }, sk: { S: "key" } })]);
        const meta = JSON.parse(aws(["dynamodb", "scan", "--table-name", "aerobeat-meta", "--query", `Items[?contains(pk.S,'${a.athleteId}')].pk.S`, "--output", "json"]));
        for (const k of meta) aws(["dynamodb", "delete-item", "--table-name", "aerobeat-meta", "--key", JSON.stringify({ pk: { S: k } })]);
      }
      const sub = aws(["cognito-idp", "admin-get-user", "--user-pool-id", POOL, "--username", a.email, "--query", "UserAttributes[?Name=='sub'].Value|[0]", "--output", "text"]);
      aws(["cognito-idp", "admin-delete-user", "--user-pool-id", POOL, "--username", a.email]);
      for (const k of [a.athleteId, `ident#cognito:${sub}`, `email#${a.email.toLowerCase()}`]) if (k) aws(["dynamodb", "delete-item", "--table-name", "aerobeat-athletes", "--key", JSON.stringify({ athleteId: { S: k } })]);
      console.log(`cleanup: ${a.email} deleted`);
    } catch (error) { console.log(`cleanup: ${a.email} incomplete: ${error instanceof Error ? error.message.split("\n")[0] : String(error)}`); }
  }
  // `aws s3 ls` exits 1 for an empty prefix.
  const left = JSON.parse(aws(["s3api", "list-objects-v2", "--bucket", "aerobeat-charts-843645575621", "--prefix", `library-audio/${accounts[0]?.athleteId ?? "none"}/`, "--query", "length(Contents || `[]`)", "--output", "json"]));
  step("cleanup: the paid athlete's library files are deleted", left === 0, `${left} left`);
}

// ---------- page ----------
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
const base = process.argv[2] ?? "http://localhost:5173/review/integration/";
if (!process.argv[2]) await new Promise((resolve) => server.listen(5173, "localhost", () => resolve(undefined)));
// Fake webcam: hold a real recorded T-pose frame through the normal camera/CV pipeline.
// The menu's shifted wrist fixture cuts the nose off and cannot satisfy gameplay calibration.
// A remote browser must use this same generated Y4M on its host; no pose/game state is injected.
const y4m = path.join(work, "held-tpose.y4m");
const fixture = path.join(projects, "aerobeat-input-camera-tracking/.testbed/assets/fixtures/flow/swings/left-and-right-hands/opposite-directions/l3r9->l9r3/flow_swing_l3r9->l9r3_repeat_04_take_01.mp4");
if (!existsSync(y4m) && existsSync(fixture)) {
  const frame = path.join(work, "held-tpose.png");
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-ss", "3", "-i", fixture, "-frames:v", "1", "-vf", "scale=640:360", frame]);
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-loop", "1", "-i", frame, "-t", "5", "-r", "15", "-pix_fmt", "yuv420p", y4m]);
}
// A claimed Spark may host Chromium while account credentials and the HTTP harness stay on Pico.
// The SSH tunnel must forward the harness's localhost:5173 to the Spark's localhost:5173.
const browser = process.env.AEROBEAT_BROWSER_WS
  ? await chromium.connect(process.env.AEROBEAT_BROWSER_WS)
  : await chromium.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", ...(existsSync(y4m) ? [`--use-file-for-fake-video-capture=${y4m}`] : [])] });

/** @param {string} label */
async function open(label) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  await context.grantPermissions(["camera", "microphone"], { origin: "http://localhost:5173" });
  await context.addInitScript(() => { const w = /** @type {any} */ (window); w.__notes = []; addEventListener("DOMContentLoaded", () => { const n = document.getElementById("menu-status"); if (n) new MutationObserver(() => { if (n.textContent) w.__notes.push(n.textContent); }).observe(n, { childList: true, characterData: true, subtree: true }); }); });
  const page = await context.newPage();
  /** @type {string[]} */
  const errors = [];
  /** @type {{method: string, url: string, status: number, auth: boolean, location?: string, failure?: string}[]} */
  const net = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text().slice(0, 240)}`); });
  page.on("response", (r) => { const u = new URL(r.url()); if ((u.host === "api.aerobeat-workouts.com" || u.host.includes("amazonaws.com")) && r.request().method() !== "OPTIONS") net.push({ method: r.request().method(), url: `${u.host}${u.pathname}${u.search && u.host.includes("amazonaws") ? "?…" : u.search}`, status: r.status(), auth: Boolean(r.request().headers().authorization), ...(r.headers().location ? { location: "(presigned)" } : {}) }); });
  page.on("requestfailed", (r) => { const u = new URL(r.url()); if (u.host.includes("aerobeat") || u.host.includes("amazonaws")) net.push({ method: r.method(), url: `${u.host}${u.pathname}`, status: -1, auth: Boolean(r.headers().authorization), failure: r.failure()?.errorText ?? "" }); });
  await page.route("https://api.aerobeat-workouts.com/v1/activity", (route) => route.request().method() === "POST" ? route.fulfill({ status: 201, headers: { "access-control-allow-origin": new URL(base).origin, "content-type": "application/json" }, body: '{"id":"intercepted"}' }) : route.continue());
  const response = await page.goto(base, { waitUntil: "load", timeout: 90000 });
  await page.waitForFunction(() => Boolean((/** @type {any} */ (window)).__integration?.menu), null, { timeout: 90000 });
  await page.evaluate(() => (/** @type {any} */ (window)).__integration.contentShown);
  // Record the actually loaded public bundle; publication can change between account pages.
  console.log(`BUILD ${label}: ${await page.evaluate(() => Array.from(document.scripts, (s) => s.src).filter((src) => src.includes("/integration-")).join(" "))}`);
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector("aero-game")); return Boolean(g.graph && g.lifecycle === "connected"); }, null, { timeout: 90000 });
  const J = { label, context, page, errors, net, ok: response?.ok() === true };
  return J;
}
/** @typedef {Awaited<ReturnType<typeof open>>} Journey */
const until = (/** @type {Journey} */ J, /** @type {any} */ fn, /** @type {any} */ arg, timeout = 15000) => J.page.waitForFunction(fn, arg, { timeout, polling: 200 }).then(() => true, () => false);
const screen = (/** @type {Journey} */ J) => J.page.evaluate(() => { const m = (/** @type {any} */ (window)).__integration.menu; return { id: m.screen.id, moving: m.moving }; });
const waitScreen = (/** @type {Journey} */ J, /** @type {string} */ id, timeout = 15000) => until(J, (/** @type {string} */ i) => { const m = (/** @type {any} */ (window)).__integration.menu; return m && !m.destroyed && m.screen.id === i && !m.moving; }, id, timeout);
async function settle(/** @type {Journey} */ J, ms = 500) {
  await until(J, () => { const m = (/** @type {any} */ (window)).__integration.menu; if (!m || m.destroyed) return false; const on = m.hands.targetsOnScreen(); return !m.moving && m.targets.filter((/** @type {any} */ o) => o.visible).every((/** @type {any} */ o) => on[o.name]); }, null, 20000);
  await J.page.waitForTimeout(ms);
}
/** Click a menu target's centre with the mouse, then rest the mouse clear of targets. */
async function press(/** @type {Journey} */ J, /** @type {string} */ name) {
  await settle(J, 250);
  const r = (await J.page.evaluate(() => (/** @type {any} */ (window)).__integration.menu.hands.targetsOnScreen()))[name];
  if (!r) throw new StepFailure(`${J.label}: target ${name} not on screen (${JSON.stringify(await screen(J))})`);
  await J.page.mouse.click((r.left + r.right) / 2, (r.top + r.bottom) / 2);
  await J.page.mouse.move(1250, 30, { steps: 2 });
}
async function shot(/** @type {Journey} */ J, /** @type {string} */ name) {
  let buf = Buffer.alloc(0);
  for (let i = 0; i < 30; i++) { buf = await J.page.screenshot(); if (buf.length > 30000) break; await J.page.waitForTimeout(100); }
  writeFileSync(path.join(evidence, `${name}.png`), buf);
  console.log(`  screenshot evidence/my-music/${name}.png`);
}
const notes = (/** @type {Journey} */ J) => J.page.evaluate(() => (/** @type {any} */ (window)).__notes.slice(-6));
const gameState = (/** @type {Journey} */ J) => J.page.evaluate(() => {
  const g = /** @type {any} */ (document.querySelector("aero-game")), x = (/** @type {any} */ (window)).__integration, s = g.graph?.gameplay.getSnapshot();
  return { body: document.body.classList.contains("hosted"), mode: x.state.mode, run: x.state.run && { map: x.state.run.map.id, song: x.state.run.map.songName, playlist: x.state.run.playlist.name }, purpose: s?.session?.purpose ?? null, state: s?.session?.state ?? null, score: s?.scorePartitions?.at?.(-1) ?? null, error: g.lastError?.message ?? null };
});
/** Wait for the run's song to import and its Play session to start (calibrating or playing). */
const waitRun = (/** @type {Journey} */ J, timeout = 300000) => until(J, () => { const g = /** @type {any} */ (document.querySelector("aero-game")), s = g.graph?.gameplay.getSnapshot().session; return document.body.classList.contains("hosted") && s?.purpose === "play" && !["idle", "stopped", "completed"].includes(s?.state); }, null, timeout);
/** Prove audible gameplay, not merely a waiting calibration session. Reads actual product clocks. */
async function playingAudio(/** @type {Journey} */ J, /** @type {string} */ name) {
  const ready = await until(J, () => { const g = /** @type {any} */ (document.querySelector("aero-game")); return g.graph?.audio.getStatus().state === "playing" && g.graph.gameplay.getSnapshot().session?.state === "playing"; }, null, 180000);
  const audio = () => J.page.evaluate(() => (/** @type {any} */ (document.querySelector("aero-game"))).graph.audio.getStatus());
  const before = await audio(); await J.page.waitForTimeout(3000); const after = await audio(), game = await gameState(J);
  must(name, ready && game.state === "playing" && after.state === "playing" && after.positionSeconds > before.positionSeconds + 1, JSON.stringify({ before, after, game }));
}
/** Library is still a menu place; everything after its My Music bubble uses the glass kit. */
async function openMusic(/** @type {Journey} */ J) {
  const items = await J.page.evaluate(() => (/** @type {any} */ (window)).__integration.libraryPlace().items);
  const index = items.findIndex((/** @type {any} */ it) => it.title === "My Music");
  if (index < 0) throw new StepFailure(`${J.label}: no My Music item in Library`);
  await press(J, `bubble-${index + 1}`);
}
const waitMusic = (/** @type {Journey} */ J, /** @type {string} */ tab, timeout = 20000) => until(J, (/** @type {string} */ t) => {
  const x = (/** @type {any} */ (window)).__integration;
  return x.myMusic?.renderer?.open === true && x.myMusic.renderer.tab === t && x.menu.hidden === true && Boolean(x.myMusic.state.view);
}, tab, timeout);
const musicView = (/** @type {Journey} */ J) => J.page.evaluate(() => (/** @type {any} */ (window)).__integration.myMusic.state.view);
/** Only observe real kit parts; never invoke their callbacks or inject a view. */
const musicParts = (/** @type {Journey} */ J) => J.page.evaluate(() => {
  const h = (/** @type {any} */ (window)).__integration.kitHost;
  return [...(h?.kit?.items ?? [])].filter((/** @type {any} */ it) => it.alive && !it.removing).map((/** @type {any} */ it) => ({ key: it.key, locked: Boolean(it.locked), disabled: Boolean(it.disabled) }));
});
async function settleKit(/** @type {Journey} */ J) {
  const settled = await until(J, () => {
    const h = (/** @type {any} */ (window)).__integration.kitHost;
    const parts = [...(h?.kit?.items ?? [])].filter((/** @type {any} */ it) => it.alive && !it.removing);
    return h?.open && parts.length > 0 && parts.every((/** @type {any} */ it) => it.want === 1 && it.show >= 0.99);
  }, null, 20000);
  if (!settled) throw new StepFailure(`${J.label}: glass-kit parts did not settle`);
}
/** Press the newest live part at its real mouse hit rectangle, not a sinking prior render. */
async function pressKit(/** @type {Journey} */ J, /** @type {string} */ key) {
  await settleKit(J);
  const shown = await until(J, (/** @type {string} */ k) => {
    const x = (/** @type {any} */ (window)).__integration, rects = x.menu.hands.targetsOnScreen();
    return [...(x.kitHost?.kit?.items ?? [])].some((/** @type {any} */ it) => it.key === k && it.alive && !it.removing && it.show >= 0.99 && Boolean(rects[it.id]));
  }, key);
  if (!shown) throw new StepFailure(`${J.label}: kit part ${key} not on screen (${JSON.stringify(await musicParts(J))})`);
  const r = await J.page.evaluate((k) => {
    const x = (/** @type {any} */ (window)).__integration, rects = x.menu.hands.targetsOnScreen();
    const part = [...x.kitHost.kit.items].filter((/** @type {any} */ it) => it.key === k && it.alive && !it.removing && rects[it.id]).sort((/** @type {any} */ a, /** @type {any} */ b) => Number(b.id.split("#").at(-1)) - Number(a.id.split("#").at(-1)))[0];
    return rects[part.id];
  }, key);
  await J.page.mouse.click((r.left + r.right) / 2, (r.top + r.bottom) / 2);
  await J.page.mouse.move(2, 2, { steps: 2 });
}
/** Fresh accounts may first need the genuine account-level rights screen. */
async function acceptAccountRights(/** @type {Journey} */ J) {
  if (!await J.page.evaluate(() => (/** @type {any} */ (window)).__integration.setup?.rightsOpen === true)) return;
  await pressKit(J, "rights-checkbox");
  await pressKit(J, "rights-continue");
  must(`${J.label}: account rights accepted through the checkbox`, await until(J, () => {
    const s = (/** @type {any} */ (window)).__integration.setup;
    return !s.rightsOpen && Boolean(s.rightsAcceptedAt);
  }, null, 20000));
}
/** Back to the menu from a run (Menu button), the results screen shows. */
async function stopRun(/** @type {Journey} */ J) {
  await J.page.locator("#back-to-menu").click();
  await until(J, () => (/** @type {any} */ (window)).__integration.state.mode === "menu", null, 20000);
  await waitScreen(J, "results", 20000);
}

// ---------- optional live copyright rehearsal ----------
/** @param {Awaited<ReturnType<typeof makeAccount>>} owner @param {string} adm @param {string} title */
async function rehearseCopyright(owner, adm, title) {
  console.log("--- copyright: owned upload → actual removed row → Learn more ---");
  const before = await api(owner.token, "/v1/music");
  const songs = before.body?.songs;
  const song = Array.isArray(songs) && songs.length === 1 ? songs[0] : null;
  must("copyright setup: exactly our ready upload", before.status === 200 && song?.title === title && song?.state === "ready" && !song?.removed && /^[0-9a-f]{64}$/u.test(song?.sha ?? ""));
  const sha = song.sha;
  const id = `rehearsal-mmgame-copyright-${Date.now().toString(36)}-${randomBytes(5).toString("hex")}`;
  const noticePath = `/v1/admin/dmca/notices/${id}`;
  let created = false, actionAttempted = false;
  /** @type {Journey | null} */
  let C = null;
  try {
    const received = await api(adm, "/v1/admin/dmca/notices", { body: { id, claimant: { name: "Synthetic My Music rehearsal" }, work: "Owned disposable test audio", items: [{ kind: "song", key: `upload:${sha}` }] } });
    created = received.status === 200;
    must("copyright notice created", created && received.body?.id === id, `notice=${id}; status=${received.status}`);
    const plan = await api(adm, `${noticePath}/plan`);
    const p = plan.body;
    must("copyright plan: only expected SHA, one uploader, no curated playlists or days", plan.status === 200 && p?.notice?.id === id && Array.isArray(p.songs) && p.songs.length === 1 && p.songs[0].key === `upload:${sha}` && p.songs[0].uploaders === 1 && p.songs[0].alreadyTombstoned === false && p.notify?.uploaders === 1 && p.strikes?.athletes === 1 && Array.isArray(p.playlists) && p.playlists.length === 0 && Array.isArray(p.days) && p.days.length === 0 && !p.dailyFallbackHit, JSON.stringify(p));
    actionAttempted = true;
    const action = await api(adm, `${noticePath}/action`, { body: {} });
    must("copyright notice actioned for only our uploader", action.status === 200 && action.body?.notice?.status === "actioned" && action.body.notice.result?.uploaders?.length === 1 && action.body.notice.result.uploaders[0] === owner.athleteId, `notice=${id}; status=${action.status}`);
    const removed = await api(owner.token, "/v1/music");
    const row = removed.body?.songs?.find((/** @type {any} */ s) => s.sha === sha);
    must("copyright API: retained original title and copyright removal", removed.status === 200 && row?.title === title && row?.removed?.reason === "copyright" && row.removed.noticeId === id, JSON.stringify(row));

    C = await open("copyright paid");
    must("copyright fresh paid page opens", C.ok && await C.page.evaluate((tok) => (/** @type {any} */ (window)).__integration.setApiToken(tok), owner.token) === "paid");
    await acceptAccountRights(C);
    await press(C, "library");
    must("copyright Library opens", await waitScreen(C, "library"));
    await openMusic(C);
    must("copyright My Music Songs opens", await waitMusic(C, "songs"));
    await settleKit(C);
    const view = await musicView(C);
    const index = view.songs.findIndex((/** @type {any} */ s) => s.sha === sha && s.title === title && s.removed?.reason === "copyright");
    const parts = await C.page.evaluate(() => {
      const x = (/** @type {any} */ (window)).__integration;
      return [...x.kitHost.kit.items].filter((/** @type {any} */ it) => it.alive && !it.removing).map((/** @type {any} */ it) => ({ key: it.key, kind: it.kind, removed: it.removed === true, clickable: Boolean(it.target), label: it.label, disabled: Boolean(it.disabled), painted: Boolean(it.canvas && it.tex), shown: it.show >= 0.99 }));
    });
    // The real removed panel paints the original title and fixed copyright message; capture
    // its pixels for review, rather than manufacturing DOM text or injecting a library view.
    must("copyright kit: retained removed panel, Learn more, no Play", index === 0 && view.songs.length === 1 && parts.some((p) => p.key === `music-row-${index}` && p.kind === "panel" && p.removed && !p.clickable && p.painted && p.shown) && parts.some((p) => p.key === `music-learn-${index}` && p.label === "Learn more" && !p.disabled && p.shown) && !parts.some((p) => p.key === "music-song-play" || p.label === "Play"), JSON.stringify({ row: view.songs[index], parts }));
    await shot(C, "11-copyright-removed");
    /** @type {import('playwright').Response[]} */
    const helpResponses = [];
    C.context.on("response", (r) => { if (new URL(r.url()).pathname === "/help/copyright/" && r.request().resourceType() === "document") helpResponses.push(r); });
    const popupPromise = C.page.waitForEvent("popup", { timeout: 15000 });
    await pressKit(C, `music-learn-${index}`);
    const popup = await popupPromise;
    await popup.waitForLoadState("domcontentloaded");
    must("copyright Learn more opens the actual help path", new URL(popup.url()).pathname === "/help/copyright/", popup.url());
    if (["localhost", "127.0.0.1", "[::1]"].includes(new URL(base).hostname)) {
      console.log(`GAP copyright help document: local preview does not serve the public route; popup path only verified (HTTP ${helpResponses.at(-1)?.status() ?? "unknown"})`);
    } else {
      const response = helpResponses.at(-1);
      must("copyright published removal/counter-notice document loads", response?.ok() === true && /text\/html/iu.test(response.headers()["content-type"] ?? "") && await popup.getByRole("heading", { level: 1, name: "Copyright notices and removals", exact: true }).isVisible() && await popup.getByRole("heading", { name: "How to send a counter-notice", exact: true }).isVisible() && await popup.locator("#counter-notice").count() === 1 && /Pending registration\./iu.test(await popup.locator("body").innerText()), `HTTP ${response?.status() ?? "unknown"}`);
    }
    await popup.close();
    step("copyright no game page errors", C.errors.length === 0, C.errors.slice(0, 4).join(" | "));
  } finally {
    // Restore even after failed UI assertions; KEEP does not skip legal-state cleanup.
    if (created) {
      try {
        if (actionAttempted) {
          const current = await api(adm, noticePath);
          must("copyright cleanup: action completed before restoration", current.status === 200 && ["actioned", "counter_received"].includes(current.body?.status), `notice=${id}; status=${current.body?.status ?? current.status}; partial action requires operator recovery`);
          if (current.body.status === "actioned") {
            const counter = await api(adm, `${noticePath}/counter`, { body: { from: owner.athleteId, statement: "Synthetic rehearsal restore", testClockBusinessDays: 0 } });
            must("copyright cleanup: zero-day counter received", counter.status === 200 && counter.body?.status === "counter_received", `notice=${id}; HTTP ${counter.status}`);
          }
          // run() restores ALL due notices. Do not trigger unrelated legal actions.
          const listed = await api(adm, "/v1/admin/dmca/notices");
          must("copyright cleanup: notices can be inspected before global run", listed.status === 200 && Array.isArray(listed.body?.notices));
          const now = Date.now();
          const unrelated = listed.body.notices.filter((/** @type {any} */ n) => n.id !== id && n.status === "counter_received" && !n.lawsuit && (!Number.isFinite(Date.parse(n.counter?.restoreAfter)) || Date.parse(n.counter.restoreAfter) <= now));
          must("copyright cleanup: no unrelated due counter-notices", unrelated.length === 0, `refuse global run; unrelated=${JSON.stringify(unrelated.map((/** @type {any} */ n) => ({ id: n.id, restoreAfter: n.counter?.restoreAfter })))}`);
          const run = await api(adm, "/v1/admin/dmca/run", { body: {} });
          must("copyright cleanup: restored only our expected notice", run.status === 200 && Array.isArray(run.body?.restored) && run.body.restored.length === 1 && run.body.restored[0] === id, JSON.stringify(run.body));
          const restored = await api(owner.token, "/v1/music");
          const restoredRow = restored.body?.songs?.find((/** @type {any} */ s) => s.sha === sha);
          must("copyright cleanup: retained row restored (audio must be re-uploaded)", restored.status === 200 && restoredRow?.title === title && !restoredRow?.removed && restoredRow?.state === "missing", JSON.stringify(restoredRow));
        }
        const deleted = await api(adm, noticePath, { method: "DELETE" });
        must("copyright cleanup: only our synthetic notice deleted", deleted.status === 200 && deleted.body?.purged === true, `notice=${id}; HTTP ${deleted.status}`);
      } catch (error) {
        step("copyright cleanup gap", false, `notice=${id}; retained for operator recovery; no foreign notice/audit deleted; ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    if (C) await C.context.close();
  }
}

// ---------- the journey ----------
let paid = /** @type {Awaited<ReturnType<typeof makeAccount>> | null} */ (null), free = /** @type {Awaited<ReturnType<typeof makeAccount>> | null} */ (null);
try {
  console.log("--- accounts ---");
  paid = await makeAccount("paid"); free = await makeAccount("free");
  const adm = aws(["secretsmanager", "get-secret-value", "--secret-id", "aerobeat-admin-token", "--query", "SecretString", "--output", "text"]);
  const tier = await api(adm, `/v1/admin/athletes/${encodeURIComponent(paid.email)}/tier`, { body: { tier: "paid", reason: "my music game e2e" } });
  for (const a of [paid, free]) await api(a.token, "/v1/me/age", { method: "PUT", body: { month: 4, year: 1990 } });
  await api(paid.token, "/v1/friends/me", { method: "PUT", body: { handle: "e2e_mmgame" } });
  await api(free.token, "/v1/friends/me", { method: "PUT", body: { handle: "e2e_mmfree" } });
  const code = (await api(free.token, "/v1/friends/me")).body.code;
  await api(paid.token, "/v1/friends/requests", { body: { code } });
  const accepted = await api(free.token, `/v1/friends/requests/${paid.athleteId}/accept`, { method: "POST" });
  const limits = (await api(paid.token, "/v1/music")).body;
  must("setup: a paid athlete and a free friend (throwaway accounts)", tier.status === 200 && accepted.status === 200 && limits.tier === "paid", JSON.stringify({ tier: tier.status, accepted: accepted.status, music: { tier: limits.tier, limits: limits.limits } }));
  must("setup: the paid library takes songs (limits.maxSongs > 0)", Number(limits.limits?.maxSongs) > 0, JSON.stringify(limits.limits));

  // A beat file made here (we own it); a random tone makes its hash new, so its maps are generated.
  const beat = path.join(work, "beat.mp3"), tone = 300 + Math.floor(Math.random() * 400);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `aevalsrc='0.7*sin(2*PI*55*t)*exp(-25*mod(t,0.5))+0.25*sin(2*PI*${tone}*t)*exp(-8*mod(t+0.25,0.5))+0.15*sin(2*PI*660*t)*exp(-6*mod(t,1))':d=90:s=44100`, "-c:a", "libmp3lame", "-q:a", "4", beat]);
  const title = `E2E Game Beat ${tone}`;

  console.log("--- paid: Library → My Music → Add song → play ---");
  const P = await open("paid");
  must("paid 1 open the built page", P.ok);
  const t = await P.page.evaluate((tok) => (/** @type {any} */ (window)).__integration.setApiToken(tok), paid.token);
  must("paid 2 signed in as paid", t === "paid", String(t));
  await acceptAccountRights(P);
  await press(P, "library");
  must("paid 3 Library opens with My Music", await waitScreen(P, "library"), JSON.stringify(await P.page.evaluate(() => (/** @type {any} */ (window)).__integration.libraryPlace().items.map((/** @type {any} */ i) => i.title))));
  await openMusic(P);
  const paidOpen = await waitMusic(P, "songs");
  await settleKit(P);
  const paidParts = await musicParts(P);
  must("paid 4 My Music glass kit opens with four unlocked tabs", paidOpen && ["songs", "add", "playlists", "shared"].every((tab) => paidParts.some((p) => p.key === `music-tab-${tab}` && !p.locked)), JSON.stringify(paidParts));
  await shot(P, "01-my-music-paid");
  await pressKit(P, "music-tab-add");
  must("paid 4a Add song tab opens", await waitMusic(P, "add"));
  await pressKit(P, "music-add-open");
  must("paid 5 Add song opens the overlay", await P.page.locator(".mm-overlay:not([hidden]) [data-mm=file]").isVisible());
  await P.page.locator("[data-mm=file]").setInputFiles(beat);
  await P.page.locator("[data-mm=title]").fill(title);
  await P.page.locator("[data-mm=artist]").fill("AeroBeat E2E");
  const disabledBefore = await P.page.locator("[data-mm=submit]").isDisabled();
  await P.page.locator("[data-mm=rights]").check();
  const enabledAfter = await P.page.locator("[data-mm=submit]").isEnabled();
  must("paid 6 Add stays disabled until \"I have the rights to upload this\" is ticked", disabledBefore && enabledAfter);
  await shot(P, "02-add-song-overlay");
  const t0 = Date.now();
  await P.page.locator("[data-mm=submit]").click();
  const uploaded = await until(P, () => /Making your maps|^Ready|Could not/u.test(document.querySelector("[data-mm=progress]")?.textContent ?? ""), null, 120000);
  await P.page.waitForResponse((r) => r.url().endsWith("/complete"), { timeout: 60000 }).catch(() => null);
  const put = P.net.find((r) => r.method === "PUT" && r.url.includes("amazonaws.com"));
  must("paid 7 the file uploads: POST /v1/music/uploads, PUT to S3 (no token), complete", uploaded && put?.status === 200 && !put.auth && P.net.some((r) => r.url.endsWith("/complete") && r.status === 200), JSON.stringify({ progress: await P.page.locator("[data-mm=progress]").textContent(), net: P.net.filter((r) => r.url.includes("music") || r.url.includes("amazonaws")) }));
  await shot(P, "03-add-song-making-maps");
  const ready = await until(P, () => /^Ready|Could not/u.test(document.querySelector("[data-mm=progress]")?.textContent ?? ""), null, 25 * 60000);
  const progressText = await P.page.locator("[data-mm=progress]").textContent();
  must(`paid 8 the maps are made and the overlay says ready (${((Date.now() - t0) / 1000).toFixed(0)} s)`, ready && /^Ready/u.test(progressText ?? ""), String(progressText));
  await shot(P, "04-add-song-ready");
  await P.page.locator("[data-mm=cancel]").click();
  must("paid 8a the live library contains the ready upload", await until(P, (/** @type {string} */ name) => (/** @type {any} */ (window)).__integration.myMusic.state.view?.songs.some((/** @type {any} */ s) => s.title === name && s.state === "ready"), title, 20000));
  await pressKit(P, "music-tab-songs");
  must("paid 8b Songs tab opens", await waitMusic(P, "songs"));
  await settleKit(P);
  const songIndex = (await musicView(P)).songs.findIndex((/** @type {any} */ s) => s.title === title && s.state === "ready");
  must("paid 8c the disposable library has exactly the uploaded song", songIndex === 0 && (await musicView(P)).songs.length === 1);
  await shot(P, "05-my-music-with-song");
  await pressKit(P, `music-row-${songIndex}`);
  await pressKit(P, "music-song-play");
  const started = await waitRun(P);
  const g1 = await gameState(P);
  const audio = P.net.filter((r) => r.url.includes("/v1/maps/upload/") || (r.url.includes("amazonaws.com") && r.method === "GET"));
  must("paid 9 Songs plays the uploaded song in the game (package + audio from the API, imported, session started)", started && g1.run?.song === title && Boolean(g1.run?.map.startsWith("upload:")), JSON.stringify({ g1, audio, notes: await notes(P), errors: P.errors }));
  await playingAudio(P, "paid 9a music actually plays: audio clock advances after natural camera calibration");
  await shot(P, "06-gameplay-uploaded-song");
  await stopRun(P);

  console.log("--- paid: New playlist → Share with the free friend ---");
  await press(P, "back"); await waitScreen(P, "home");
  await press(P, "library"); await waitScreen(P, "library");
  await openMusic(P);
  must("paid 10 My Music reopens", await waitMusic(P, "songs"));
  await pressKit(P, "music-tab-playlists");
  must("paid 10a My playlists tab opens", await waitMusic(P, "playlists"));
  await pressKit(P, "music-pl-new");
  await P.page.locator("[data-mm=playlist-title]").fill("E2E Game Mix");
  must("paid 11 New playlist lists my ready song, checked", (await P.page.locator("[data-mm=song]").count()) === 1 && await P.page.locator("[data-mm=song]").isChecked());
  await P.page.locator("[data-mm=submit]").click();
  const playlistCreated = await until(P, () => (/** @type {any} */ (window)).__integration.myMusic.state.view?.playlists.some((/** @type {any} */ p) => p.title === "E2E Game Mix"), null, 20000);
  await P.page.locator(".mm-overlay").waitFor({ state: "hidden", timeout: 20000 });
  must("paid 12 the playlist is created on the live My playlists tab", playlistCreated && await waitMusic(P, "playlists"), JSON.stringify((await musicView(P)).playlists));
  const playlistIndex = (await musicView(P)).playlists.findIndex((/** @type {any} */ p) => p.title === "E2E Game Mix");
  must("paid 12a the disposable library has exactly the new playlist", playlistIndex === 0 && (await musicView(P)).playlists.length === 1);
  await pressKit(P, `music-pl-${playlistIndex}`);
  await pressKit(P, "music-pl-share");
  await P.page.locator("[data-mm=friend]").first().waitFor({ timeout: 15000 });
  const friendRows = await P.page.locator(".mm-list .mm-check").allTextContents();
  must("paid 13 Share lists the friend from GET /v1/friends", friendRows.some((x) => x.startsWith("e2e_mmfree")), JSON.stringify(friendRows));
  await P.page.locator("[data-mm=friend]").first().check();
  await P.page.locator("[data-mm=submit]").click();
  const shared = await until(P, () => /Shared with 1 friend/u.test(document.querySelector("[data-mm=progress]")?.textContent ?? ""), null, 20000);
  await shot(P, "07-share-playlist");
  must("paid 14 shared with the free friend (PUT …/shares 200)", shared && P.net.some((r) => r.method === "PUT" && r.url.endsWith("/shares") && r.status === 200), JSON.stringify(P.net.filter((r) => r.url.includes("playlists"))));
  await P.page.locator("[data-mm=cancel]").click();
  step("paid 15 no page errors", P.errors.length === 0, P.errors.slice(0, 4).join(" | "));
  await P.context.close();

  console.log("--- free: Library → My Music → Shared with me → play ---");
  const F = await open("free");
  const ft = await F.page.evaluate((tok) => (/** @type {any} */ (window)).__integration.setApiToken(tok), free.token);
  must("free 1 signed in as free", ft === "free", String(ft));
  await acceptAccountRights(F);
  await press(F, "library"); await waitScreen(F, "library");
  await openMusic(F);
  const freeOpen = await waitMusic(F, "shared");
  await settleKit(F);
  const freeParts = await musicParts(F);
  must("free 2 My Music: Shared with me open, Songs / My playlists / Add song locked (Premium)", freeOpen && ["songs", "playlists", "add"].every((tab) => freeParts.some((p) => p.key === `music-tab-${tab}` && p.locked)) && freeParts.some((p) => p.key === "music-tab-shared" && !p.locked), JSON.stringify(freeParts));
  await shot(F, "08-my-music-free");
  await pressKit(F, "music-tab-shared");
  await settleKit(F);
  const sItems = (await musicView(F)).sharedWithMe;
  const sharedIndex = sItems.findIndex((/** @type {any} */ p) => p.title === "E2E Game Mix" && p.owner === paid?.athleteId && /e2e_mmgame/u.test(p.ownerHandle ?? ""));
  must("free 3 Shared with me shows the friend's playlist and a playable kit control", await waitMusic(F, "shared") && sharedIndex === 0 && sItems.length === 1 && (await musicParts(F)).some((p) => p.key === `music-shared-play-${sharedIndex}` && !p.disabled), JSON.stringify(sItems));
  await settleKit(F); await shot(F, "09-shared-with-me-free");
  await pressKit(F, `music-shared-play-${sharedIndex}`);
  const fStarted = await waitRun(F);
  const f1 = await gameState(F);
  must("free 4 the shared playlist plays the friend's uploaded song (owner's copy)", fStarted && Boolean(f1.run?.map.startsWith("upload:")) && f1.run?.playlist === "E2E Game Mix", JSON.stringify({ f1, net: F.net.filter((r) => r.url.includes("/v1/maps/upload/") || r.url.includes("amazonaws")), notes: await notes(F) }));
  await playingAudio(F, "free 4b shared music actually plays: audio clock advances after natural camera calibration");
  await shot(F, "10-gameplay-shared-free");
  step("free 4a no pick spent (no POST /v1/picks for an upload song)", !F.net.some((r) => r.method === "POST" && r.url.endsWith("/v1/picks")), JSON.stringify(F.net.filter((r) => r.url.endsWith("/v1/picks"))));
  await stopRun(F);
  step("free 5 no page errors", F.errors.length === 0, F.errors.slice(0, 4).join(" | "));
  await F.context.close();

  if (process.env.AEROBEAT_MUSIC_DMCA === "1") await rehearseCopyright(paid, adm, title);
} catch (error) {
  // Helpers can throw before must() records a row. Never report a truncated journey as green.
  step("journey failed", false, error instanceof Error ? error.stack?.split("\n").slice(0, 4).join(" | ") : String(error));
  const page = browser.contexts().at(-1)?.pages().at(-1);
  if (page) {
    await page.screenshot({ path: path.join(evidence, "failure.png") }).catch(() => {});
    console.log("failure view", await page.evaluate(() => { const x = (/** @type {any} */ (window)).__integration; return { mode: x?.state.mode, screen: x?.menu.screen.id, hidden: x?.menu.hidden, kitOpen: x?.kitHost?.open }; }).catch(() => null));
  }
}
finally {
  await browser.close(); if (server.listening) server.close();
  await cleanup();
  if (adminFlow) setFlows(flowsBefore);
  rmSync(work, { recursive: true, force: true });
}
const failed = results.filter((r) => !r.pass);
console.log(`ORACLE my-music ${failed.length ? "FAIL" : "PASS"} (${results.length - failed.length}/${results.length}${failed.length ? `; failed: ${failed.map((r) => r.name).join(", ")}` : ""})`);
process.exit(failed.length ? 1 : 0);
