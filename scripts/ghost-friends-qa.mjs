// @ts-check
// Local built frontend + deployed API/private S3 QA. Bearers stay in private Node closures.
// Caller owns the built app, genuine completed run, browser lock and replay oracle.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { createAeroWebApi } from "../../aerobeat-web-api/src/index.js";

const LIVE_API = "https://api.aerobeat-workouts.com";
const BROWSER_ORIGIN = "http://localhost:5173";
const TOKEN_HELPER = "/home/derrick/.dsh/projects/aerobeat/aerobeat-vendor-aws/ops/fixture-id-token.mjs";
const run = promisify(execFile);
const fingerprint = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const hashBytes = bytes => createHash("sha256").update(bytes).digest("hex");
const kindOf = (path, method) => path === "/v1/friends/ghosts/find" ? "find" : path.endsWith("/complete") ? "complete" : path === "/v1/ghosts" ? method === "POST" ? "allocate" : "owned" : method === "DELETE" ? "withdraw" : "metadata";

/** Real createAeroWebApi request bridge; no browser token, fake HTTP or tier override.
 * Called after the actual first completed run/IDB admission, before second Start.
 * Prepare leaves Free/local PB selected for the parent's existing replay oracle.
 * Call play AFTER local PB pause/resume checks, BEFORE Off; finish follows Off.
 * qaRepo is the caller's existing build context, not an alternate API authority. */
export async function prepareGhostFriendQa({ page, game, check, shot, report, fixturePath, baseUrl, qaRepo }) {
  if (baseUrl !== LIVE_API) throw new Error("Friend QA is restricted to the approved deployed API");
  const origin = new URL(page.url());
  if (origin.origin !== BROWSER_ORIGIN) throw new Error("Friend QA requires the approved local built app origin on localhost:5173");
  void qaRepo;
  const audit = report.ghostFriendQa = {
    baseUrl, bridge: "QA-only page.exposeFunction forwards real createAeroWebApi.request from private Node token closures; athlete snapshots come from actual verified GET /v1/me; persona changes call actual core.setGhostAccount; browser object fetch is unchanged",
    deployedBackend: true, deployedClient: false, requests: [], uploads: [], downloads: [],
    limitations: ["Local built frontend with deployed API and actual private S3 PUT/GET through unchanged browser fetch; not deployed client acceptance", "SourceOps owns the normally accepted live fixture Friends pair; this helper never mutates Friends/profiles/tiers and uses only two authorized synthetic identities", "Cached signed URLs can remain valid for one hour; withdrawal checks a NEW metadata GET", "Additional Free-consumer/nonfriend denial needs separately authorized fixture setup; not invented here"]
  };
  const apis = {}, snapshots = {}, handles = { free: "FixtureFree#0259", paid: "FixtureDev2#3277" };
  for (const role of ["free", "paid"]) {
    let token;
    try {
      const result = await run(process.execPath, [TOKEN_HELPER, "--token", role], { timeout: 60000, maxBuffer: 65536 });
      token = result.stdout.trim();
      if (!token) throw new Error("empty private result");
    } catch { throw new Error("Fixture token retrieval failed; private child output suppressed"); }
    const api = createAeroWebApi({ baseUrl: LIVE_API, signIn: { getToken: async () => token } });
    let profile;
    try { await api.refresh(); profile = (await api.request("/v1/friends/me", { method: "GET" })).body; }
    catch { throw new Error("Authoritative fixture identity refresh failed; private response suppressed"); }
    check(`real ${role} fixture identity and tier verified`, api.athlete?.tier === role && Boolean(api.athlete?.athleteId) && profile?.handle === handles[role], { fixture: handles[role], tier: api.athlete?.tier });
    apis[role] = api;
    snapshots[role] = { athleteId: api.athlete.athleteId, tier: api.athlete.tier, roles: api.athlete.roles };
  }
  check("actual fixture identities are distinct", snapshots.free.athleteId !== snapshots.paid.athleteId);
  audit.identities = ["FixtureFree#0259:free", "FixtureDev2#3277:paid"];
  const uploadUrls = new Map(), downloadUrls = new Set(), pending = new Set(); let wireFailure = false;
  // Diagnostics only: never rewrite fetch URLs or weaken private-object authorization.
  const canonical = raw => { const url = new URL(raw); url.searchParams.sort(); return url.href; };
  const putRequests = new WeakMap();
  const observation = audit.uploadObservation = { putRequestsSeen: 0, exactMatches: 0, canonicalOnlyMatches: 0, urlObservationErrors: 0, bodyUnavailable: 0, bodyObservationErrors: 0, requests: [] };
  const onRequest = request => {
    if (request.method() !== "PUT") return;
    observation.putRequestsSeen++;
    if (!uploadUrls.has(request.url())) {
      try { if ([...uploadUrls.keys()].some(url => canonical(url) === canonical(request.url()))) observation.canonicalOnlyMatches++; }
      catch { observation.urlObservationErrors++; }
      return;
    }
    observation.exactMatches++;
    const entry = { method: "PUT", ghostId: uploadUrls.get(request.url()), exactAllocationMatch: true, responseStatus: null, failure: null };
    putRequests.set(request, entry); observation.requests.push(entry);
    // Chromium may omit CDP postDataEntries for a real fetch(Blob). Missing
    // observer bytes are NOT a failed upload; mandatory private readback is below.
    try { const bytes = request.postDataBuffer(); if (!bytes) { observation.bodyUnavailable++; return; } audit.uploads.push({ bytes: bytes.length, sha256: hashBytes(bytes) }); }
    catch { observation.bodyObservationErrors++; }
  };
  const onResponse = response => {
    const put = putRequests.get(response.request());
    if (put) { put.responseStatus = response.status(); return; }
    if (!downloadUrls.has(response.url())) return;
    const work = (async () => { const bytes = await response.body(); audit.downloads.push({ status: response.status(), bytes: bytes.length, sha256: hashBytes(bytes) }); })().catch(() => { wireFailure = true; });
    pending.add(work); void work.finally(() => pending.delete(work));
  };
  const onRequestFailed = request => {
    const put = putRequests.get(request); if (!put) return;
    const text = request.failure()?.errorText ?? "";
    put.failure = /^net::ERR_[A-Z_]+$/u.test(text) ? text : "other";
    // No suppression here. Parent owns policy and needs same-request 200,
    // publication AND matching readback before considering response cleanup.
  };
  page.on("request", onRequest); page.on("response", onResponse); page.on("requestfailed", onRequestFailed);
  await page.exposeFunction("__ghostFriendQaRequest", async (role, path, options = {}) => {
    const method = options.method ?? (options.body ? "POST" : "GET");
    if (!["free", "paid"].includes(role) || !(path === "/v1/friends/ghosts/find" || /^\/v1\/ghosts(?:\/[A-Za-z0-9_-]+(?:\/complete)?)?$/u.test(path)) || !["GET", "POST", "DELETE"].includes(method)) return { error: { code: "qa_route_refused", status: 400 } };
    const kind = kindOf(path, method);
    try {
      const result = await apis[role].request(path, options);
      audit.requests.push({ role, kind, status: result.status });
      if (result.body?.uploadUrl) uploadUrls.set(result.body.uploadUrl, result.body.ghostId);
      if (result.body?.downloadUrl) downloadUrls.add(result.body.downloadUrl);
      if (kind === "allocate") audit.submittedRun = { requestId: options.body.requestId, score: options.body.score, format: options.body.format, schemaVersion: options.body.schemaVersion, bytes: options.body.byteSize, completed: options.body.completed === true, explicitConsent: options.body.shareWithFriends === true, identityHash: fingerprint(options.body.compatibleIdentity) };
      if (kind === "complete") audit.published = result.body?.published === true;
      return { result, kind };
    } catch (error) {
      const status = Number.isInteger(error?.status) ? error.status : 0;
      audit.requests.push({ role, kind, status });
      return { kind, error: { status, code: /^[a-z_]{1,64}$/u.test(error?.code ?? "") ? error.code : "qa_api_failed" } };
    }
  });
  await page.evaluate(snapshots => {
    window.__ghostFriendQaState = { calls: [], pending: 0 };
    window.__ghostFriendQaApis = {};
    for (const role of ["free", "paid"]) window.__ghostFriendQaApis[role] = {
      athlete: snapshots[role], onChange() { return () => {}; },
      async request(path, options) {
        const state = window.__ghostFriendQaState; state.pending++;
        try {
          const reply = await window.__ghostFriendQaRequest(role, path, options);
          state.calls.push({ role, kind: reply.kind, status: reply.result?.status ?? reply.error?.status });
          if (reply.error) throw Object.assign(new Error("Real fixture ghost API request failed"), reply.error);
          return reply.result;
        } finally { state.pending--; }
      }
    };
  }, snapshots);
  const bind = role => game.evaluate((g, role) => g.setGhostAccount(role ? window.__ghostFriendQaApis[role] : null), role);
  const openMenu = async () => {
    if (await game.evaluate(g => Boolean(g.graph.renderer.describe().xr?.presenting))) {
      await game.evaluate(g => g.exitVr());
      await page.waitForFunction(() => !document.querySelector("aero-game").graph.renderer.describe().xr.presenting);
    }
    const button = game.locator('[data-role="menu-button"]');
    if (await button.getAttribute("data-menu-state") !== "open") await button.click();
  };
  const ownedRefresh = async () => {
    const before = await page.evaluate(() => window.__ghostFriendQaState.calls.filter(c => c.role === "free" && c.kind === "owned").length);
    await game.locator('[data-role="ghost-manage"]').click();
    await page.waitForFunction(before => window.__ghostFriendQaState.pending === 0 && window.__ghostFriendQaState.calls.filter(c => c.role === "free" && c.kind === "owned").length > before, before, { timeout: 60000 });
  };
  await openMenu(); await bind(null);
  const guest = await game.evaluate(g => ({ friendDisabled: g.shadowRoot.querySelector('[data-role="ghost-mode"] option[value="friend"]').disabled, shareDisabled: g.shadowRoot.querySelector('[data-role="ghost-share"]').disabled, localEnabled: !g.shadowRoot.querySelector('[data-role="ghost-mode"] option[value="personal_best"]').disabled }));
  check("guest cloud controls disabled while local PB remains available", guest.friendDisabled && guest.shareDisabled && guest.localEnabled, guest);
  await bind("free"); await ownedRefresh();
  const initial = await game.evaluate(g => ({ owned: g.ghostOwned.map(row => row.ghostId), friendDisabled: g.shadowRoot.querySelector('[data-role="ghost-mode"] option[value="friend"]').disabled, shareEnabled: !g.shadowRoot.querySelector('[data-role="ghost-share"]').disabled, run: g.ghostCompletedRun ? { requestId: g.ghostCompletedRun.requestId, score: g.ghostCompletedRun.score, inputKind: g.ghostCompletedRun.inputKind, sessionGeneration: g.ghostCompletedRun.sessionGeneration, compatibleIdentity: g.ghostCompletedRun.compatibleIdentity } : null, state: g.graph.gameplay.getSnapshot().session.state, currentGeneration: g.sessionGeneration }));
  audit.baselineOwnedIds = initial.owned;
  check("Free owner baseline recorded without automatic allocation; Friend disabled", initial.friendDisabled && !audit.requests.some(r => r.kind === "allocate"), { baselineCount: initial.owned.length, friendDisabled: initial.friendDisabled });
  check("explicit share targets actual current completed run", initial.shareEnabled && initial.state === "completed" && initial.run?.sessionGeneration === initial.currentGeneration && initial.run.score > 0);
  const current = await game.evaluate(async g => { const bytes = await (await g.ghostCompletedRun.exportBlob()).arrayBuffer(); const digest = await crypto.subtle.digest("SHA-256", bytes); return { bytes: bytes.byteLength, sha256: [...new Uint8Array(digest)].map(v => v.toString(16).padStart(2, "0")).join("") }; });
  await game.locator('[data-role="ghost-share"]').click();
  await page.waitForFunction(() => { const g = document.querySelector("aero-game"); return !g.ghostShareBusy && Boolean(g.ghostCompletedRun?.sharedGhostId); }, null, { timeout: 120000 });
  const shared = await game.evaluate(g => ({ ghostId: g.ghostCompletedRun.sharedGhostId, visible: /shared/iu.test(g.shadowRoot.querySelector('[data-role="ghost-share"]').textContent), disabled: g.shadowRoot.querySelector('[data-role="ghost-share"]').disabled, owned: g.ghostOwned.map(row => row.ghostId) }));
  const submitted = audit.submittedRun;
  check("real explicit share allocation/PUT/complete publishes current run", audit.published === true && submitted?.requestId === initial.run.requestId && submitted.score === initial.run.score && submitted.completed && submitted.explicitConsent && submitted.identityHash === fingerprint(initial.run.compatibleIdentity) && shared.visible && shared.disabled && shared.owned.includes(shared.ghostId));
  check("current explicit share is not an existing live owner baseline record", !audit.baselineOwnedIds.includes(shared.ghostId));
  let storedBytes, metadataStatus, readbackStatus;
  try {
    const metadata = await apis.free.request(`/v1/ghosts/${encodeURIComponent(shared.ghostId)}`, { method: "GET" });
    metadataStatus = metadata.status;
    if (metadataStatus !== 200 || metadata.body?.ghostId !== shared.ghostId || metadata.body?.byteSize !== current.bytes) throw new Error("metadata mismatch");
    const response = await fetch(metadata.body.downloadUrl, { credentials: "omit", signal: AbortSignal.timeout(30000) });
    readbackStatus = response.status; storedBytes = Buffer.from(await response.arrayBuffer());
  } catch { throw new Error("Authorized private current-run readback failed; sensitive details suppressed"); }
  const storedHash = hashBytes(storedBytes);
  audit.uploadReadback = { source: "real Node owner API metadata + private S3 GET", metadataStatus, status: readbackStatus, bytes: storedBytes.length, sha256: storedHash, exactCurrentExportMatch: readbackStatus === 200 && storedBytes.length === current.bytes && storedHash === current.sha256 };
  check("published private object bytes equal actual current recorder export", audit.published === true && audit.uploadReadback.exactCurrentExportMatch, audit.uploadReadback);
  check("any available CDP PUT body also matches current export", audit.uploads.every(row => row.bytes === current.bytes && row.sha256 === current.sha256), { observedBodies: audit.uploads.length, unavailable: observation.bodyUnavailable });
  // Actual private numeric object, verified byte-identical to the real current
  // export. Never persist a bearer, signed URL, response DTO or invented capture.
  try { writeFileSync(fixturePath, storedBytes); }
  catch { throw new Error("Verified numeric fixture could not be written"); }
  audit.numericFixture = fixturePath; audit.numericFixtureSource = "verified actual private object readback";
  audit.currentRun = { inputKind: initial.run.inputKind, compatibleIdentity: initial.run.compatibleIdentity, score: initial.run.score, bytes: current.bytes, sha256: current.sha256, ghostId: shared.ghostId };
  await shot("friend-owner-shared");
  await game.locator('[data-role="ghost-mode"]').selectOption("personal_best");
  check("prepare preserves Free local PB for genuine second Start and pause/resume", await game.evaluate(g => g.ghost.mode === "personal_best" && g.ghostAccountApi.athlete.tier === "free"));
  return {
    // Parent may query the exact Request retained in private Node memory. This
    // supplies correlation only; it does not remove or suppress a runner error.
    isVerifiedPutCleanup(request) {
      const put = putRequests.get(request);
      return Boolean(put?.exactAllocationMatch && put.ghostId === shared.ghostId && request.method() === "PUT" && put.responseStatus === 200 && put.failure === "net::ERR_ABORTED" && audit.published === true && audit.uploadReadback?.exactCurrentExportMatch);
    },
    async play({ start, menu, snapshot, waitState }) {
      await openMenu(); await bind("paid");
      check("actual verified Paid account enables Friend option", await game.evaluate(g => !g.shadowRoot.querySelector('[data-role="ghost-mode"] option[value="friend"]').disabled));
      check("friend playback retains the actual run input kind", await game.evaluate((g, inputKind) => g.sessionInputKind === inputKind, initial.run.inputKind));
      await game.locator('[data-role="ghost-mode"]').selectOption("friend");
      await page.waitForFunction(({ id, inputKind }) => { const g = document.querySelector("aero-game"); return g.ghostFriends.some(row => row.ghostId === id && row.expectedIdentity.inputKind === inputKind); }, { id: shared.ghostId, inputKind: initial.run.inputKind }, { timeout: 90000 });
      await game.locator('[data-role="ghost-friend"]').selectOption(shared.ghostId);
      await page.waitForFunction(() => document.querySelector("aero-game").ghost.status === "Friend ghost ready", null, { timeout: 90000 });
      check("real friend find/UI selection binds current chart and input", await game.evaluate((g, expected) => g.ghost.mode === "friend" && g.ghostSelectedFriend?.ghostId === expected.id && g.ghostSelectedFriend.expectedKey === g.ghostRunKey && g.ghostSelectedFriend.expectedIdentity.inputKind === expected.inputKind, { id: shared.ghostId, inputKind: initial.run.inputKind }));
      if (initial.run.inputKind === "xr") {
        // Real parent Start re-enters native XR and performs the existing T-pose.
        await start();
      } else {
        await menu(false);
        await game.evaluate(async g => { await g.lifecycleIntentTail; await g.resume(); });
      }
      await waitState("playing");
      await page.waitForFunction(() => { const g = document.querySelector("aero-game"); return g.ghost.status === "Friend ghost ready" && g.graph.audio.getClockSnapshot().playing && g.graph.renderer.describe().ghost.visible; }, null, { timeout: 90000 });
      const before = await snapshot("friend-started");
      await page.waitForFunction(ms => { const g = document.querySelector("aero-game"); return g.graph.gameplay.getSnapshot().session.timelinePositionMs > ms + 500 && g.graph.audio.getClockSnapshot().playing && g.graph.renderer.describe().ghost.visible; }, before.songMs, { timeout: 15000 });
      let playing; const deadline = Date.now() + 15000;
      do {
        playing = await snapshot("friend-playing-candidate");
        if (playing.ghostMode === "friend" && playing.ghost.visible && playing.ghost.mode === playing.variant.mode && playing.clock.playing && playing.songMs > before.songMs + 500 && playing.inputKind === initial.run.inputKind && (initial.run.inputKind !== "xr" || playing.camera === null)) break;
        await page.waitForTimeout(50);
      } while (Date.now() < deadline);
      check("real Paid friend ghost visible with correct mode and advancing music", playing.ghostMode === "friend" && playing.ghost.visible && playing.ghost.mode === playing.variant.mode && playing.clock.playing && playing.songMs > before.songMs + 500 && playing.inputKind === initial.run.inputKind && (initial.run.inputKind !== "xr" || playing.camera === null), playing);
      audit.playback = { inputKind: playing.inputKind, mode: playing.ghost.mode, visible: playing.ghost.visible, clockPlaying: playing.clock.playing, songMsBefore: before.songMs, songMsAfter: playing.songMs };
      await Promise.all([...pending]);
      check("private friend download matches real uploaded numeric bytes", !wireFailure && audit.downloads.some(row => row.status === 200 && row.bytes === current.bytes && row.sha256 === current.sha256), { downloads: audit.downloads.length, bytes: current.bytes, sha256: current.sha256 });
      check("persona/mode/friend selection never creates another automatic share", audit.requests.filter(row => row.kind === "allocate").length === 1 && audit.requests.filter(row => row.kind === "allocate").every(row => row.role === "free"));
      await shot("friend-playing");
    },
    async finish() {
      try {
        await openMenu(); await bind("free"); await ownedRefresh();
        check("Free owner can manage shared run after real replay", await game.evaluate((g, id) => !g.shadowRoot.querySelector('[data-role="ghost-manage"]').disabled && g.ghostOwned.some(row => row.ghostId === id), shared.ghostId));
        await game.locator('[data-role="ghost-owned"]').selectOption(shared.ghostId);
        await game.locator('[data-role="ghost-withdraw"]').click();
        await page.waitForFunction(id => { const g = document.querySelector("aero-game"); return /Sharing withdrawn/iu.test(g.ghostShareMessage) && !g.ghostOwned.some(row => row.ghostId === id); }, shared.ghostId, { timeout: 90000 });
        check("explicit owner withdrawal visible through actual controls", true);
        await shot("friend-owner-withdrawn");
        // Node-only expected negative: no browser console/resource exception filter.
        let status = 0;
        try { status = (await apis.paid.request(`/v1/ghosts/${encodeURIComponent(shared.ghostId)}`, { method: "GET" })).status; }
        catch (error) { status = Number.isInteger(error?.status) ? error.status : 0; }
        audit.withdrawalNewMetadataStatus = status;
        check("paid friend's NEW metadata GET returns 404 after owner withdrawal", status === 404, { status, expected: "withdrawn metadata hidden; cached signed links are not asserted revoked" });
        await Promise.all([...pending]);
        check("real private transfer observation had no suppressed failures", !wireFailure);
        audit.finished = true;
      } finally { page.off("request", onRequest); page.off("response", onResponse); page.off("requestfailed", onRequestFailed); }
    }
  };
}
