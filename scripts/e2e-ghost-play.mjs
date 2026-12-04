// @ts-check
// Real built Play only. Parent owns candidate/source gates, serving and the browser lock.
// Webcam evidence is controlled numeric landmarks through real camera/CV/calibration/judge,
// NOT physical-human vision accuracy. XR uses IWER Quest 2 and the real XR source/judge.
// No song seeks, accelerated clocks, fabricated completion or injected content/score.
// Drivers below reuse the established e2e-vr-visual-test.mjs adaptive-webcam / every-note algorithms.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { isExpectedReadPixelsWarning, isExpectedPlaycanvasMeshWarning, isExpectedColliderOverlayVertexWarning } from "./readpixels-console-policy.js";

const args = process.argv.slice(2);
const flag = name => args.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
if (args.includes("--help")) {
  console.log("Under the parent-owned browser lock: AEROBEAT_QA_REPO=<existing-assembly> node scripts/e2e-ghost-play.mjs --url=<built-standalone-entry> --source=camera|xr --out=<evidence-dir> [--query=Bad Hatter --map=1dcf4 --timeout=600000 --headed]");
  process.exit(0);
}
const url = flag("url"), source = flag("source"), out = flag("out");
assert.ok(url && /^https?:\/\//u.test(url), "Supply --url=<actual built standalone aero-game entry>; this runner never starts a server");
assert.ok(["camera", "xr"].includes(source), "Supply --source=camera|xr");
assert.ok(out, "Supply --out=<evidence directory>");
const gameplayMode = flag("mode") ?? "flow";
assert.ok(["flow", "boxing"].includes(gameplayMode), "Supply --mode=flow|boxing");
const query = flag("query") ?? "Bad Hatter", mapId = (flag("map") ?? "1dcf4").toLowerCase();
assert.match(mapId, /^[0-9a-f]+$/u);
const timeout = Number(flag("timeout") ?? 600000);
assert.ok(Number.isFinite(timeout) && timeout >= 30000, "--timeout is the real wall-time completion limit in milliseconds");
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const qaRepo = path.resolve(process.env.AEROBEAT_QA_REPO ?? repo);
const require = createRequire(path.join(qaRepo, "package.json"));
const { chromium } = require("playwright");
mkdirSync(out, { recursive: true });
const report = { pass: false, url, source, gameplayMode, mapId, query, startedAt: new Date().toISOString(), controlledInput: source === "camera" ? "Chromium fake getUserMedia device + real MediaPipe CV lifecycle; controlled numeric landmark output; real input/calibration/equipment/judge" : "IWER Meta Quest 2 poses through real XR input/calibration/equipment/judge", checks: [], snapshots: [], errors: [], expectedConsole: [], screenshots: [], limitation: "Renderer visibility is a functional counter, not on-screen framing or golden/performance acceptance. Actual IndexedDB bytes/score after page reload and real Clear controls are asserted; library selection persistence is not." };
let browser, page, collecting = true;
const requestFailures = []; // Actual Request handles stay private; never serialize capability URLs.
const check = (name, condition, detail = null) => {
  report.checks.push({ name, pass: Boolean(condition), detail });
  console.log(`${condition ? "PASS" : "FAIL"} ${name}`);
  assert.ok(condition, `${name}: ${JSON.stringify(detail)}`);
};

// Same source-graph seam as adaptive-webcam. Real camera/video/CV are NOT bypassed;
// only CV landmark output is controlled because Chromium's camera is a test pattern.
async function installWebcamPoseFeed(game) {
  await game.evaluate(g => {
    const w = window, parent = g.parentNode, original = g.serviceGraphFactory;
    const feed = w.__webcamPose = { mode: "rest", frame: null, frames: 0, real: null };
    g.remove();
    g.serviceGraphFactory = options => {
      const graph = original(options), real = graph.cv, cv = {};
      for (const key of Object.getOwnPropertyNames(real)) {
        const desc = Object.getOwnPropertyDescriptor(real, key);
        if (desc.get) Object.defineProperty(cv, key, { get: () => real[key], enumerable: true });
        else cv[key] = typeof desc.value === "function" ? (...a) => real[key](...a) : desc.value;
      }
      cv.getLatestPoseFrame = () => real.running ? feed.read() : undefined;
      feed.real = real;
      return Object.freeze({ ...graph, cv: Object.freeze(cv) });
    };
    parent.append(g);
    const DIRS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0], "up-left": [-Math.SQRT1_2, Math.SQRT1_2], "up-right": [Math.SQRT1_2, Math.SQRT1_2], "down-left": [-Math.SQRT1_2, -Math.SQRT1_2], "down-right": [Math.SQRT1_2, -Math.SQRT1_2] };
    const NAMES = ["up", "down", "left", "right", "up-left", "up-right", "down-left", "down-right"];
    const clamp = v => Math.max(.005, Math.min(.995, v));
    const toLandmark = (b, x, y) => ({ x: clamp(1 - (b.left + (x + .5) / 4 * (b.right - b.left))), y: clamp(b.top + (2.5 - y) / 3 * (b.bottom - b.top)) });
    let cacheSource = null, byHand = { left: [], right: [] };
    const notes = () => {
      const events = g.graph.content.getSnapshot().resolvedEvents;
      if (events !== cacheSource) {
        cacheSource = events; byHand = { left: [], right: [] };
        for (const e of events) {
          const b = e.authoredBeat, boxing = /^(straight|hook|uppercut)_(left|right)$/u.test(b?.type ?? "");
          const hand = boxing ? b.type.endsWith("_left") ? "left" : "right" : b?.hand;
          const cell = boxing ? e.spatialTarget?.targetCell ?? b.spatialTarget?.targetCell : b?.placement;
          if ((boxing || b?.type === "note") && ["left", "right"].includes(hand) && Number.isInteger(cell)) byHand[hand].push({ ...e, ghostTargetCell: cell });
        }
        for (const h of ["left", "right"]) byHand[h].sort((a, b) => a.centerTimestampMs - b.centerTimestampMs);
      }
      return byHand;
    };
    const swingWrist = (hand, b, now) => {
      const list = notes()[hand], rest = hand === "left" ? toLandmark(b, -.4, -.4) : toLandmark(b, 3.4, -.4);
      const i = list.findIndex(e => e.centerTimestampMs + 200 >= now), e = i >= 0 ? list[i] : null;
      if (!e) return rest;
      const beat = e.authoredBeat, col = e.ghostTargetCell % 4, row = Math.floor(e.ghostTargetCell / 4), boxing = beat.type !== "note";
      const family = boxing ? beat.type.slice(0, beat.type.indexOf("_")) : null;
      const dir = boxing ? family === "hook" ? [hand === "left" ? 1 : -1, 0] : [0, 1] : DIRS[typeof beat.direction === "number" ? NAMES[beat.direction] : beat.direction] ?? DIRS.down;
      const tuning = boxing ? g.boxingHeightTuning(g.graph) : null, setup = g.activeSessionSetup ?? g.desiredGameSetup ?? {};
      const targetY = boxing ? tuning ? tuning.shoulderWorldY + (tuning.offsets?.[family] ?? 0) : row === 0 ? 1 + (setup.topRowReachWU ?? .25) : row === 2 ? 1 - (setup.bottomRowReachWU ?? .25) : 1 : 2 - row;
      const prev = list[i - 1], next = list[i + 1], room = Math.min(prev ? e.centerTimestampMs - prev.centerTimestampMs : 1e9, next ? next.centerTimestampMs - e.centerTimestampMs : 1e9);
      const duration = Math.max(140, Math.min(360, room * .8)), length = 2.4 * duration / 360;
      const t = Math.max(0, Math.min(1, (now - (e.centerTimestampMs - duration / 2)) / duration)), s = (t - .5) * length;
      return toLandmark(b, col + dir[0] * s, targetY + dir[1] * s);
    };
    feed.read = () => {
      const graph = g.graph; if (!graph) return undefined;
      if (feed.frame && performance.now() - feed.frame.timestampMs < 1000 / 30) return feed.frame;
      const tPose = feed.mode === "tpose", y = tPose ? .4 : .58;
      let left = { x: .05, y }, right = { x: .95, y };
      const bounds = graph.input.getSnapshot().calibration?.bounds;
      if (feed.mode === "play" && bounds && graph.gameplay.getSnapshot().session?.state === "playing") { const now = graph.audio.getClockSnapshot().positionSeconds * 1000; left = swingWrist("left", bounds, now); right = swingWrist("right", bounds, now); }
      const points = { nose: { x: .5, y: .2 }, left_shoulder: { x: .35, y: .4 }, right_shoulder: { x: .65, y: .4 }, left_elbow: { x: .2, y }, right_elbow: { x: .8, y }, left_wrist: left, right_wrist: right, left_hip: { x: .43, y: .68 }, right_hip: { x: .57, y: .68 }, left_knee: { x: .43, y: .86 }, right_knee: { x: .57, y: .86 }, left_ankle: { x: .43, y: .98 }, right_ankle: { x: .57, y: .98 } };
      feed.frame = Object.freeze({ sourceId: "aero.mediapipe.live", timestampMs: performance.now(), mirrored: true, landmarks: Object.freeze(Object.entries(points).map(([name, p]) => Object.freeze({ name, x: p.x, y: p.y, confidence: .99 }))) });
      feed.frames++; return feed.frame;
    };
  });
}

// Same Flow swing timing, mapping and controller pitch as installEveryNoteDriver.
async function installXrDriver(game) {
  // Reuse the established physical punch trajectories, not score/judge injection.
  await game.evaluate(g => {
    const DIRS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0], "up-left": [-Math.SQRT1_2, Math.SQRT1_2], "up-right": [Math.SQRT1_2, Math.SQRT1_2], "down-left": [-Math.SQRT1_2, -Math.SQRT1_2], "down-right": [Math.SQRT1_2, -Math.SQRT1_2] };
    const NAMES = ["up", "down", "left", "right", "up-left", "up-right", "down-left", "down-right"];
    const yawQ = yaw => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
    const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    const pitchQ = deg => { const h = deg * Math.PI / 360; return [Math.sin(h), 0, 0, Math.cos(h)]; };
    const pose = (hand, jx, jy) => { const c = g.xrPresentation?.calibration; if (!c) return; const right = (jx - 1.5) * c.cellMetres, up = c.shoulderHeightM + (jy - 1) * c.cellMetres, f = c.hitPlaneDistanceM, sn = Math.sin(c.facingYawRad), co = Math.cos(c.facingYawRad), d = window.__xrDevice.controllers[hand]; d.position.set(c.bodyCentreM.x + right * co - f * sn, up, c.bodyCentreM.z - right * sn - f * co); d.quaternion.set(...mul(yawQ(c.facingYawRad), pitchQ(60))); };
    let cacheSource = null, byHand = { left: [], right: [] };
    const motions = new Map();
    let frameMs = 0, lastPoses = null, lastPoseMs = null;
    const tick = () => {
      if (!g.xrPresentation || g.graph.gameplay.getSnapshot().session?.state !== "playing") return;
      const events = g.graph.content.getSnapshot().resolvedEvents;
      if (events !== cacheSource) {
        cacheSource = events; byHand = { left: [], right: [] }; motions.clear();
        for (const e of events) {
          const b = e.authoredBeat;
          if (b?.type === "note" && ["left", "right"].includes(b.hand) && Number.isInteger(b.placement)) byHand[b.hand].push(e);
          else if (/^(straight|hook|uppercut)_(left|right)$/u.test(b?.type ?? "") && Number.isInteger(e.spatialTarget?.targetCell ?? b.spatialTarget?.targetCell)) byHand[b.type.endsWith("_left") ? "left" : "right"].push(e);
        }
        for (const h of ["left", "right"]) byHand[h].sort((a, b) => a.centerTimestampMs - b.centerTimestampMs);
      }
      const now = g.graph.audio.getClockSnapshot().positionSeconds * 1000;
      const poses = g.currentEquipmentPoses;
      if (poses && poses !== lastPoses) {
        if (lastPoseMs !== null && now > lastPoseMs && now - lastPoseMs < 400) frameMs = frameMs ? frameMs * .9 + (now - lastPoseMs) * .1 : now - lastPoseMs;
        lastPoses = poses; lastPoseMs = now;
      }
      for (const hand of ["left", "right"]) {
        const list = byHand[hand], i = list.findIndex(e => e.centerTimestampMs + 200 >= now), e = i >= 0 ? list[i] : null;
        if (!e) { pose(hand, hand === "left" ? -.6 : 3.6, -.7); continue; }
        const b = e.authoredBeat;
        if (b.type !== "note") {
          const c = g.xrPresentation.calibration, kin = window.__vrBoxing;
          let plan = motions.get(e);
          if (!plan) {
            const cell = e.spatialTarget?.targetCell ?? b.spatialTarget.targetCell, family = b.type.split("_")[0], row = Math.floor(cell / 4);
            const tuning = g.boxingHeightTuning(g.graph), setup = g.activeSessionSetup ?? g.desiredGameSetup ?? {};
            const jy = tuning ? tuning.shoulderWorldY + (tuning.offsets?.[family] ?? 0) : row === 0 ? 1 + (setup.topRowReachWU ?? .25) : row === 2 ? 1 - (setup.bottomRowReachWU ?? .25) : 1;
            const athlete = kin.athlete(window.__xrDevice.position.y / .936);
            const target = { right: (cell % 4 - 1.5) * c.cellMetres, up: c.shoulderHeightM + (jy - 1) * c.cellMetres };
            plan = { athlete, motion: kin.punchMotion(athlete, family, hand, target, c.hitPlaneDistanceM, 4) };
            motions.set(e, plan);
          }
          const grip = kin.bodyToGrip(plan.athlete, hand, plan.motion.at(now - e.centerTimestampMs + Math.min(150, frameMs)));
          const sn = Math.sin(c.facingYawRad), co = Math.cos(c.facingYawRad), r = grip.position.x, f = -grip.position.z;
          const d = window.__xrDevice.controllers[hand];
          d.position.set(c.bodyCentreM.x + r * co - f * sn, grip.position.y, c.bodyCentreM.z - r * sn - f * co);
          d.quaternion.set(...mul(yawQ(c.facingYawRad), [grip.orientation.x, grip.orientation.y, grip.orientation.z, grip.orientation.w]));
          continue;
        }
        const col = b.placement % 4, row = Math.floor(b.placement / 4), dir = DIRS[typeof b.direction === "number" ? NAMES[b.direction] : b.direction] ?? DIRS.down;
        const prev = list[i - 1], next = list[i + 1], room = Math.min(prev ? e.centerTimestampMs - prev.centerTimestampMs : 1e9, next ? next.centerTimestampMs - e.centerTimestampMs : 1e9);
        const duration = Math.max(140, Math.min(360, room * .8)), length = 2.4 * duration / 360, t = Math.max(0, Math.min(1, (now - (e.centerTimestampMs - duration / 2)) / duration)), s = (t - .5) * length;
        pose(hand, col + dir[0] * s, 2 - row + dir[1] * s);
      }
    };
    clearInterval(window.__ghostSwingTimer); window.__ghostSwingTimer = setInterval(tick, 4);
  });
}

// Never persist private object URL bearer capabilities, including on failure.
const redactPrivateUrl = text => String(text).replace(/https?:\/\/[^\s"')<>]+/gu, value => /[?&](?:X-Amz-|signature=|sig=|token=|expires=)/iu.test(value) || value.startsWith("http://127.0.0.1:19455/") ? `${new URL(value).origin}/[private-resource-redacted]` : value);
try {
  const iwer = source === "xr" ? readFileSync(process.env.AEROBEAT_IWER ?? path.resolve(qaRepo, "../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js"), "utf8") : null;
  browser = await chromium.launch({ headless: !args.includes("--headed"), args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required", ...(source === "camera" ? ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] : [])] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1200 }, ...(source === "camera" ? { permissions: ["camera"] } : {}) });
  page = await context.newPage(); page.setDefaultTimeout(30000);
  page.on("pageerror", error => { if (collecting) report.errors.push({ type: "pageerror", message: redactPrivateUrl(error.stack ?? error.message) }); });
  page.on("console", message => {
    if (!collecting) return;
    const type = message.type(), text = message.text(), location = message.location();
    // Observed Chromium advice from the existing XR HUD's Canvas2D readback is
    // not a rendering error. Keep this exact hint separate; all other warnings fail.
    const canvasReadbackHint = type === "warning" && text === "Canvas2D: Multiple readback operations using getImageData are faster with the willReadFrequently attribute set to true. See: https://html.spec.whatwg.org/multipage/canvas.html#concept-canvas-will-read-frequently" && location.url.startsWith(`${new URL(url).origin}/assets/`);
    if (canvasReadbackHint || isExpectedReadPixelsWarning(type, text, location.url, location.lineNumber, location.columnNumber, url) || isExpectedPlaycanvasMeshWarning(type, text) || isExpectedColliderOverlayVertexWarning(type, text, location.url)) report.expectedConsole.push({ type, text, location });
    else if (["error", "warning"].includes(type)) report.errors.push({ type: "console", level: type, text: redactPrivateUrl(text), location: { ...location, url: redactPrivateUrl(location.url) } });
  });
  page.on("requestfailed", request => { if (collecting) { const row = { type: "requestfailed", method: request.method(), url: redactPrivateUrl(request.url()), failure: { errorText: redactPrivateUrl(request.failure()?.errorText ?? "unknown") } }; report.errors.push(row); requestFailures.push({ request, row }); } });
  page.on("response", response => { if (collecting && response.status() >= 400) report.errors.push({ type: "resource", url: redactPrivateUrl(response.url()), status: response.status() }); });
  if (iwer) await page.addInitScript({ content: `${iwer}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest2); d.installRuntime({forceInstall:true}); window.__xrDevice=d; })();` });
  if (iwer) await page.addInitScript({ content: `window.__vrBoxing = (() => { ${readFileSync(path.join(repo, 'scripts/vr-boxing-kinematics.js'), 'utf8').replace(/^export /gmu, '')}; return { athlete, tposeGrips, punchMotion, bodyToGrip }; })();` });
  const game = page.locator("aero-game");
  const ready = () => page.waitForFunction(() => Boolean(document.querySelector("aero-game")?.graph && document.querySelector("aero-game")?.shadowRoot?.querySelector("aero-beatsaver-browser")), null, { timeout: 90000 });
  const shot = async name => {
    const file = path.join(out, `${source}-${name}.png`);
    await page.evaluate(async () => {
      if (!document.body?.children.length) throw Error("Blank capture page");
      await document.fonts.ready;
    });
    const observed = await game.evaluate(g => ({ viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio }, state: g.graph.gameplay.getSnapshot().session.state, inputKind: g.sessionInputKind, ghost: g.graph.renderer.describe().ghost, opacity: g.graph.renderer.ghostActor?.material?.getParameter("u_opacity")?.data ?? null, bandSpacing: g.graph.renderer.ghostActor?.material?.getParameter("u_bandSpacing")?.data ?? null }));
    (report.captureObservations ??= []).push({ screenshot: file, name, ...observed, fontsReady: true, cssAnimationsFrozen: true });
    await page.screenshot({ path: file, animations: "disabled" }); report.screenshots.push(file);
  };
  const snapshot = async name => {
    const value = await game.evaluate(g => {
      const s = g.graph.gameplay.getSnapshot(), r = g.graph.renderer.describe(), c = g.graph.content.getSnapshot(), actor = g.graph.renderer.ghostActor;
      const poses = actor?.parts?.map(part => { const p = part.getLocalPosition(), q = part.getLocalRotation(); return { enabled: part.enabled, p: [p.x, p.y, p.z], q: [q.x, q.y, q.z, q.w] }; }) ?? null;
      const track = g.graph.video.getRetainedCameraStream()?.getVideoTracks()[0];
      const movement = g.playMovementRecorder?.snapshot?.();
      const recording = g.sessionInputKind === "xr" ? (g.xrCapture ?? g.lastXrCapture)?.describe?.() ?? null : movement ? { schema: movement.schema, version: movement.version, status: movement.status, complete: movement.complete, finalSessionState: movement.finalSessionState, tickCount: movement.tickCount, measuredFrames: movement.measuredFrames, song: movement.metadata?.capture?.song ?? null } : null;
      return { state: s.session.state, purpose: s.session.purpose, songMs: s.session.timelinePositionMs, clock: g.graph.audio.getClockSnapshot(), score: s.scorePartitions?.[0]?.score ?? 0, judgements: s.judgements.length, hits: s.judgements.filter(j => j.outcome === "hit" || j.result === "hit").length, packageId: c.packageId, variant: c.selectedVariant, ghostKey: g.ghostRunKey, eligible: g.ghostRunEligible, adaptiveContentDirty: g.adaptiveContentDirty, ghostStatus: g.ghost.status, ghostMode: g.ghost.mode, recording, ghost: r.ghost, ghostOpacity: actor?.material?.parameters?.u_opacity?.data ?? null, ghostRootEnabled: actor?.root?.enabled ?? null, cameraPresentation: { position: g.graph.renderer.cameraEntity?.getPosition(), fov: g.graph.renderer.cameraEntity?.camera?.fov, layers: g.graph.renderer.cameraEntity?.camera?.layers }, ghostFrameTrace: window.__ghostFrameTrace?.slice(-120) ?? [], ghostPose: poses, renderer: { state: r.state, frameCount: r.frameCount, drawCount: r.drawCount, pooledEntityCount: r.pooledEntityCount, activeEntityCount: r.activeEntityCount, xr: r.xr?.presenting }, inputKind: g.sessionInputKind, camera: track ? { state: track.readyState, label: track.label } : null, cv: g.graph.cv.getStatus(), fedFrames: window.__webcamPose?.frames ?? null, realCvPerformance: window.__webcamPose?.real?.getPerformanceSample?.() ?? null, lastError: g.lastError?.message ?? null };
    });
    report.snapshots.push({ name, at: new Date().toISOString(), ...value }); return value;
  };
  const menu = async open => { const button = game.locator('[data-role="menu-button"]'); if ((await button.getAttribute("data-menu-state") === "open") !== open) await button.click(); };
  const waitState = state => page.waitForFunction(wanted => document.querySelector("aero-game")?.graph.gameplay.getSnapshot().session.state === wanted, state, { timeout: 90000 });
  const grips = (left, right) => page.evaluate(([l, r]) => { for (const [hand, values] of [["left", l], ["right", r]]) { window.__xrDevice.controllers[hand].position.set(...values); window.__xrDevice.controllers[hand].quaternion.set(0, 0, 0, 1); } }, [left, right]);
  const response = await page.goto(url, { waitUntil: "load", timeout: 90000 });
  check("built entry loads", response?.ok(), { status: response?.status() }); await ready();
  // Do not manufacture a version.json request at an entry whose build may not
  // expose it. Parent supplies the approved tuple; record the actual served entry.
  report.build = { entry: response.url(), moduleScripts: await page.locator('script[type="module"][src]').evaluateAll(nodes => nodes.map(node => node.src)) };
  if (source === "camera") { await installWebcamPoseFeed(game); await ready(); }
  await game.evaluate(g => {
    const renderer = g.graph.renderer, original = renderer.setGhostFrame, trace = window.__ghostFrameTrace = [];
    renderer.setGhostFrame = function(frame) {
      if (frame || trace.at(-1)?.hasFrame) { trace.push({ at: performance.now(), songMs: g.graph.gameplay.getSnapshot().session.timelinePositionMs, hasFrame: Boolean(frame), opacity: frame?.opacity ?? 0 }); if (trace.length > 1200) trace.shift(); }
      return original.call(this, frame);
    };
  });
  await menu(true);
  const beatsaver = game.locator("aero-beatsaver-browser");
  await beatsaver.locator("input[data-field='query']").fill(query);
  await beatsaver.getByRole("button", { name: "Search", exact: true }).click();
  const card = beatsaver.locator('label[part="result"]').filter({ hasText: new RegExp(`\\b${mapId}\\b`, "iu") });
  await card.waitFor({ timeout: 60000 }); await card.locator("input[data-intent='beatsaver-select-map']").check();
  await beatsaver.locator('[part="detail"]').waitFor();
  const versions = beatsaver.locator("select[data-intent='beatsaver-version-select']"); if (await versions.count()) await versions.selectOption({ index: 0 });
  const difficulties = beatsaver.locator("select[data-intent='beatsaver-difficulty-select']"); if (await difficulties.count()) await difficulties.selectOption("Easy").catch(() => difficulties.selectOption({ index: 0 }));
  await beatsaver.locator("button[data-intent='beatsaver-import']").click();
  await page.waitForFunction(() => { const g = document.querySelector("aero-game"); return !g.pendingLibrarySelection && g.downloadedPlayable() && /Complete/u.test(g.shadowRoot.querySelector("aero-content-import-progress")?.shadowRoot?.textContent ?? ""); }, null, { timeout: 180000 });
  check("real BeatSaver UI import completes", true, { mapId });
  await game.locator(`aero-prototype-selector input[data-intent='gameplay-mode-select'][value='${gameplayMode === "boxing" ? "boxing_collider_v1" : "flow_colliders_v1"}']`).check();
  const forced = await game.evaluate(g => { const c = g.libraryView.collections.find(c => c.collectionId === g.libraryView.selectedCollectionId); const d = c?.difficulties?.find(d => /easy/iu.test(d.difficultyId)) ?? c?.difficulties?.[0]; if (!d?.packageId) throw Error("No downloaded difficulty package for forced chart hook"); g.forcedDifficultyPackageId = d.packageId; return d; });
  report.forcedDifficulty = forced;
  await game.locator('[data-role="ghost-mode"]').selectOption("personal_best");
  check("personal-best selected through real UI", await game.evaluate(g => g.ghost.mode === "personal_best")); await shot("selected");

  const start = async () => {
    // A prior XR run can still own the immersive input canvas (for example
    // after the Off check). Leave XR through the real lifecycle before HTML UI.
    if (source === "xr" && await game.evaluate(g => Boolean(g.graph.renderer.describe().xr?.presenting))) {
      await game.evaluate(g => g.exitVr());
      await page.waitForFunction(() => !document.querySelector("aero-game").graph.renderer.describe().xr.presenting);
    }
    await menu(true);
    if (source === "camera") {
      await page.evaluate(() => { window.__webcamPose.mode = "tpose"; });
      await game.locator("aero-session-actions").getByRole("button", { name: "Start", exact: true }).click();
      // Calibration can persist into the second run; do not require observing
      // a one-frame calibrating state before the normal countdown.
      await page.waitForFunction(() => { const g = document.querySelector("aero-game"); return g.sessionInputKind === "camera" && ["calibrating", "countdown", "playing"].includes(g.graph.gameplay.getSnapshot().session.state); }, null, { timeout: 90000 });
      await page.waitForFunction(() => Boolean(document.querySelector("aero-game").graph.input.getSnapshot().calibration.calibrationId), null, { timeout: 30000 });
      await page.evaluate(() => { window.__webcamPose.mode = "rest"; });
      await waitState("playing"); await page.evaluate(() => { window.__webcamPose.mode = "play"; });
    } else {
      await grips([-.2, 1, -.2], [.2, 1, -.2]);
      await game.locator('[data-role="vr-play-button"]').click();
      await page.waitForFunction(() => { const g = document.querySelector("aero-game"); return g.sessionInputKind === "xr" && g.graph.renderer.describe().xr.presenting; }, null, { timeout: 30000 });
      if (gameplayMode === "boxing") await page.evaluate(() => {
        const d = window.__xrDevice, kin = window.__vrBoxing, t = kin.tposeGrips(kin.athlete(d.position.y / .936));
        for (const hand of ["left", "right"]) { const p = t[hand].position; d.controllers[hand].position.set(d.position.x + p.x, p.y, d.position.z + .08 + p.z); d.controllers[hand].quaternion.set(0, 0, 0, 1); }
      });
      else await grips([-.8, 1.4, -.05], [.8, 1.4, -.05]);
      await page.waitForFunction(() => ["countdown", "playing"].includes(document.querySelector("aero-game").graph.gameplay.getSnapshot().session.state), null, { timeout: 20000 });
      await installXrDriver(game); await waitState("playing");
    }
    const state = await snapshot("started");
    check(`real Play, fixed ${gameplayMode} chart and expected source`, state.purpose === "play" && state.state === "playing" && state.inputKind === source && state.variant?.mode === gameplayMode && state.packageId === forced.packageId && state.eligible && !state.adaptiveContentDirty, state);
    if (source === "camera") check("fake camera live with real CV running", state.camera?.state === "live" && state.cv.lifecycleState === "running" && state.fedFrames > 0, state);
    else check("IWER Quest2 XR, no camera", state.renderer.xr === true && state.camera === null, state);
    return state;
  };
  const first = await start(); await shot("first-playing");
  const began = Date.now();
  let completed;
  while (Date.now() - began < timeout) {
    const state = await snapshot("first-progress");
    if (state.state === "completed") { completed = state; break; }
    check("first run remains real unseeked fixed-chart Play", state.state === "playing" && state.eligible && !state.adaptiveContentDirty && state.packageId === first.packageId, { state: state.state, songMs: state.songMs, score: state.score, eligible: state.eligible });
    await page.waitForTimeout(1000);
  }
  check("whole real song completes naturally with scored judgements", completed?.state === "completed" && completed.score > 0 && completed.judgements > 0 && completed.ghostKey === first.ghostKey, completed ?? { timeout });
  report.firstRunWallMs = Date.now() - began; await shot("completed");
  await page.waitForFunction(() => /Personal best ghost saved on this device/u.test(document.querySelector("aero-game").ghost.status), null, { timeout: 90000 });
  const readBest = () => page.evaluate(async key => {
    const records = await new Promise((resolve, reject) => {
      const request = indexedDB.open("aerobeat-ghost-best-v1", 1);
      request.onupgradeneeded = () => { request.transaction.abort(); reject(Error("No existing ghost database")); };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => { const db = request.result, tx = db.transaction("bests", "readonly"), get = tx.objectStore("bests").get(key); let record; get.onsuccess = () => { record = get.result; }; tx.oncomplete = () => { db.close(); resolve(record); }; tx.onabort = () => { db.close(); reject(tx.error); }; };
    });
    if (!records) return null;
    const bytes = await records.blob.arrayBuffer(), digest = await crypto.subtle.digest("SHA-256", bytes);
    return { key: records.key, score: records.score, bytes: bytes.byteLength, type: records.blob.type, metadata: records.metadata, savedAt: records.savedAt, sha256: [...new Uint8Array(digest)].map(v => v.toString(16).padStart(2, "0")).join("") };
  }, first.ghostKey);
  report.savedBest = await readBest();
  check("actual completed numeric capture retained in IndexedDB", report.savedBest?.key === first.ghostKey && report.savedBest.score === completed.score && report.savedBest.bytes > 0 && report.savedBest.metadata.completed === true && report.savedBest.metadata.inputKind === source, report.savedBest);
  // Export the actual completed run through the same boundary used by sharing.
  // Keep this before replay/seek/Clear, so later QA failure cannot lose the capture.
  const exported = await game.evaluate(async g => {
    const run = g.ghostCompletedRun;
    if (!run || !(run.score > 0) || run.sessionGeneration !== g.sessionGeneration) throw Error("No actual scored current completed run to export");
    const blob = await run.exportBlob();
    return { bytes: [...new Uint8Array(await blob.arrayBuffer())], score: run.score, inputKind: run.inputKind, compatibleIdentity: run.compatibleIdentity };
  });
  const fixturePath = path.join(out, `${source}-completed-numeric.${source === "xr" ? "abxc.gz" : "jsonl.gz"}`);
  writeFileSync(fixturePath, Buffer.from(exported.bytes));
  report.exportedCapture = { path: fixturePath, bytes: exported.bytes.length, score: exported.score, inputKind: exported.inputKind, compatibleIdentity: exported.compatibleIdentity };
  check("actual current scored completed run exported", exported.bytes.length > 0 && exported.inputKind === source && exported.score === completed.score, report.exportedCapture);
  const friendQa = flag("friend-api") ? await (await import("./ghost-friends-qa.mjs")).prepareGhostFriendQa({ page, game, check, shot, report, fixturePath: path.join(out, `${source}-completed-numeric.${source === "xr" ? "abxc.gz" : "jsonl.gz"}`), baseUrl: flag("friend-api"), qaRepo }) : null;
  // Same context/session storage: second Start performs the real temporary-recorder
  // replacement/cleanup. No content or storage records are injected for this run.
  if (source === "xr") { await game.evaluate(g => g.exitVr()); await page.waitForFunction(() => !document.querySelector("aero-game").graph.renderer.describe().xr.presenting); }
  const second = await start();
  check("restart exact chart and source identity", second.ghostKey === first.ghostKey && second.packageId === first.packageId && JSON.stringify(second.variant) === JSON.stringify(first.variant), { first: first.variant, second: second.variant, key: second.ghostKey });
  let visible; const bestDeadline = Date.now() + 30000;
  do {
    visible = await snapshot("best-playing-candidate");
    if (visible.ghostStatus === "Personal best ready" && visible.ghost.visible && visible.ghost.mode === gameplayMode && visible.ghost.actorCount === 1 && visible.ghost.materialCount === 1 && visible.clock.playing) break;
    await page.waitForTimeout(50);
  } while (Date.now() < bestDeadline);
  await shot("best-playing");
  check("previous best renders mode-correct equipment during music", visible.ghost.visible && visible.ghost.mode === gameplayMode && visible.ghost.actorCount === 1 && visible.ghost.materialCount === 1 && visible.clock.playing, visible);
  report.bestAfterTemporaryCleanup = await readBest();
  check("best bytes survive actual previous-recorder cleanup", report.bestAfterTemporaryCleanup?.sha256 === report.savedBest.sha256, report.bestAfterTemporaryCleanup);
  // Freeze a valid recorded pose, not an intentional missing-sample gap.
  // Installed Playwright resolves async()=>false immediately; poll the awaited value in Node.
  let pausedValidPose = false; const pauseDeadline = Date.now() + 15000;
  do { pausedValidPose = await game.evaluate(async g => { if (!g.graph.renderer.describe().ghost.visible || !(g.graph.renderer.ghostActor?.material?.parameters?.u_opacity?.data >= .5)) return false; await g.pause("ghost_e2e"); return true; }); if (!pausedValidPose) await page.waitForTimeout(50); } while (!pausedValidPose && Date.now() < pauseDeadline);
  check("pause requested on an actual visible recorded pose", pausedValidPose);
  await waitState("paused_manual");
  await page.waitForTimeout(300); const paused = await snapshot("paused-start");
  await page.waitForTimeout(1200); const still = await snapshot("paused-end"); await shot("paused");
  check("pause freezes song-clock and rendered ghost pose", Math.abs(still.songMs - paused.songMs) < 1 && !still.clock.playing && still.ghost.visible && paused.ghostPose && JSON.stringify(still.ghostPose) === JSON.stringify(paused.ghostPose), { paused, still });
  await game.evaluate(g => g.resume()); await waitState("playing");
  await page.waitForFunction(ms => document.querySelector("aero-game").graph.gameplay.getSnapshot().session.timelinePositionMs > ms + 500, paused.songMs, { timeout: 15000 });
  // Recordings may truthfully hide across missing/stale measured samples; wait
  // for a valid advancing-clock pose instead of requiring one arbitrary frame.
  let resumed; const resumeDeadline = Date.now() + 15000;
  do {
    resumed = await snapshot("resume-candidate");
    if (resumed.clock.playing && resumed.songMs > paused.songMs + 500 && resumed.ghost.visible && resumed.ghost.mode === gameplayMode && resumed.inputKind === source && (source !== "xr" || resumed.camera === null)) break;
    await page.waitForTimeout(50);
  } while (Date.now() < resumeDeadline);
  await shot("resumed");
  check("resume follows real advancing music", resumed.clock.playing && resumed.songMs > paused.songMs + 500 && resumed.ghost.visible && resumed.ghost.mode === gameplayMode && resumed.inputKind === source && (source !== "xr" || resumed.camera === null), resumed);
  if (friendQa) await friendQa.play({ start, menu, snapshot, waitState });
  if (source === "xr") {
    // IWER's immersive canvas intercepts HTML controls, just as the headset view
    // does. Exit through the real public XR lifecycle before changing setup.
    await game.evaluate(g => g.exitVr());
    await page.waitForFunction(() => !document.querySelector("aero-game").graph.renderer.describe().xr.presenting);
    await menu(true); await game.locator('[data-role="ghost-mode"]').selectOption("off");
    await start();
  } else {
    await menu(true); await game.locator('[data-role="ghost-mode"]').selectOption("off"); await menu(false);
    // Closing configuration recovers media; public transport resumes manual pause.
    await game.evaluate(async g => { await g.lifecycleIntentTail; await g.resume(); });
  }
  await waitState("playing"); await page.waitForTimeout(300);
  const off = await snapshot("off"); await shot("off");
  check("UI Ghost Off hides actor while music plays", off.ghostMode === "off" && !off.ghost.visible && off.clock.playing && off.inputKind === source && (source !== "xr" || off.camera === null), off);
  if (friendQa) await friendQa.finish();
  if (args.includes("--perf")) {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Performance.enable");
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const phases = [];
    try {
      for (const mode of ["off", "personal_best", "personal_best", "off"]) {
        // Controlled cost comparison uses the same real PB mode/session API;
        // it does not interrupt transport, re-calibrate, or inject a recording.
        await game.evaluate(async (g, next) => { g.ghost.setMode(next); await g.ghost.prepare(g.ghostRunKey, g.sessionInputKind); }, mode);
        await waitState("playing");
        if (mode === "personal_best") await page.waitForFunction(() => document.querySelector("aero-game").graph.renderer.describe().ghost.visible);
        await page.waitForTimeout(1000);
        const before = await cdp.send("Performance.getMetrics");
        const sample = await game.evaluate(async (g, activeMode) => {
          const original = g.runDisplayFrame, values = [], identities = [...g.graph.renderer.ghostActor.parts];
          let visibleFrames = 0, hiddenFrames = 0;
          // Earlier On ended hidden after a truthful stale-pose gap. Measure
          // visible On frames, and report excluded gaps rather than calling them draw cost.
          g.runDisplayFrame = function (...args) { const begin = performance.now(); try { return original.apply(this, args); } finally { const ms = performance.now() - begin, visible = g.graph.renderer.describe().ghost.visible; if (visible) visibleFrames++; else hiddenFrames++; if (activeMode !== "personal_best" || visible) values.push(ms); } };
          const begin = performance.now();
          try { while (values.length < 45 && performance.now() - begin < 30000) await new Promise(resolve => setTimeout(resolve, 100)); }
          finally { g.runDisplayFrame = original; }
          const sorted = values.slice().sort((a, b) => a - b);
          return { samples: values.length, visibleFrames, hiddenFrames, samplePolicy: activeMode === "personal_best" ? "visible On frames only; stale gaps excluded" : "all Off frames", elapsedMs: performance.now() - begin, medianMs: sorted[Math.floor(sorted.length * .5)] ?? null, p95Ms: sorted[Math.floor(sorted.length * .95)] ?? null, samePartIdentities: identities.length === g.graph.renderer.ghostActor.parts.length && identities.every((part, i) => part === g.graph.renderer.ghostActor.parts[i]), ghost: g.graph.renderer.describe().ghost, state: g.graph.gameplay.getSnapshot().session.state };
        }, mode);
        const after = await cdp.send("Performance.getMetrics");
        check("paired actual display-loop performance sample completes", sample.samples >= 45 && sample.state === "playing" && sample.samePartIdentities, sample);
        phases.push({ mode, ...sample, before: before.metrics, after: after.metrics });
      }
    } finally { await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 }); }
    report.performance = { cpuThrottle: 4, order: "off/on/on/off", phases, limitation: "Actual built display-loop CPU time and Chrome heap metrics on IWER/SwiftShader, not physical Quest2 GPU throughput or a 72Hz hardware guarantee." };
  }
  // Owner management leaves configuration paused; use the real Start path before a Play seek.
  await start();
  // Exercise the existing Play transport after the completed best is safely retained.
  await game.evaluate(async g => { const r = g.graph.renderer; window.__ghostSeekRefs = [g.graph, g.graph.audio, g.graph.gameplay, r.cameraEntity, r.app.scene]; if (window.__ghostSeekRefs.some(value => !value)) throw Error("Missing actual seek ownership reference"); g.ghost.setMode("personal_best"); await g.ghost.prepare(g.ghostRunKey, g.sessionInputKind); g.enqueueVisualTestSeek(50000); });
  let seeked; const seekDeadline = Date.now() + 15000;
  do { seeked = await snapshot("seek-candidate"); if (seeked.songMs >= 50000 && seeked.songMs < 65000 && seeked.state === "playing" && seeked.clock.playing && seeked.ghost.visible) break; await page.waitForTimeout(50); } while (Date.now() < seekDeadline);
  check("ghost follows real Play seek without retaining practice score", seeked.songMs >= 50000 && seeked.songMs < 65000 && seeked.state === "playing" && seeked.clock.playing && seeked.ghost.visible && !seeked.eligible, seeked);
  check("seek preserves actual graph, score, audio, camera and scene ownership", await game.evaluate(g => { const r = g.graph.renderer, now = [g.graph, g.graph.audio, g.graph.gameplay, r.cameraEntity, r.app.scene]; const same = window.__ghostSeekRefs.every((value, i) => value === now[i]); delete window.__ghostSeekRefs; return same; }));
  check("seek leaves completed best bytes unchanged", (await readBest())?.sha256 === report.savedBest.sha256);
  await page.reload({ waitUntil: "domcontentloaded" }); await ready();
  report.bestAfterReload = await readBest();
  check("real completed best bytes and score survive page reload", report.bestAfterReload?.sha256 === report.savedBest.sha256 && report.bestAfterReload?.score === report.savedBest.score, report.bestAfterReload);
  await menu(true);
  await game.getByRole("button", { name: "Clear saved personal bests", exact: true }).click();
  await page.waitForFunction(() => document.querySelector("aero-game").ghost.status === "Personal best ghosts cleared");
  check("actual Clear saved personal bests removes retained numeric capture", await readBest() === null);
  if (friendQa) for (const { request, row } of requestFailures) { if (!friendQa.isVerifiedPutCleanup(request)) continue; const index = report.errors.indexOf(row); if (index >= 0) report.errors.splice(index, 1); (report.expectedTransfers ??= []).push({ ...row, disposition: "Exact current-object PUT200, published and byte-identical private readback; response cleanup abort, not transfer failure" }); }
  check("no unapproved page/console/resource errors", report.errors.length === 0, report.errors);
  report.pass = true;
} catch (error) {
  report.failure = { message: error.message, stack: error.stack };
  if (page && !page.isClosed()) {
    try { const file = path.join(out, `${source}-failure.png`); await page.screenshot({ path: file }); report.screenshots.push(file); } catch { /* preserve original failure */ }
    try { report.failureState = await page.locator("aero-game").evaluate(g => ({ status: g.ghost?.status, state: g.graph?.gameplay.getSnapshot().session, lastError: g.lastError?.message, content: g.graph?.content.getSnapshot().state, import: g.shadowRoot.querySelector("aero-content-import-progress")?.shadowRoot?.textContent })); } catch { /* missing app remains a failure */ }
  }
} finally {
  collecting = false;
  try { await browser?.close(); } catch (error) { report.pass = false; report.errors.push({ type: "browser-close", message: error.message }); }
  report.finishedAt = new Date().toISOString();
  writeFileSync(path.join(out, `${source}-result.json`), JSON.stringify(report, (_key, value) => typeof value === "string" ? redactPrivateUrl(value) : value, 2));
}
console.log(`ORACLE ghost-play-${source} ${report.pass ? "PASS" : "FAIL"}`);
if (!report.pass) { console.error(redactPrivateUrl(report.failure?.message ?? JSON.stringify(report.errors))); process.exitCode = 1; }
