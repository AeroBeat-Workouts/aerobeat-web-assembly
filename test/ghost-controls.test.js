// @ts-check
// Actual extracted assembly methods + Chromium DOM, with small account/graph fixtures.
// Component/source regression only, NOT production-build/playback/API acceptance.
// flock -n ../.browser.lock env AEROBEAT_GHOST_DOM_TEST=1 node --test test/ghost-controls.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { ghostBestKey } from "../src/ghost-playback.js";
import { ghostCompatibleIdentity } from "../src/ghost-sharing.js";

const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
function between(start, end) {
  const from = source.indexOf(start), to = source.indexOf(end, from);
  assert.notEqual(from, -1, start); assert.ok(to > from, end);
  return source.slice(from, to);
}
const methods = between("  savePersonalBestGhost(", "  /** True while a run is in motion") + between("  endPlayMovementRecording(", "  playMovementFrameContext(");
test("source harness extracts and compiles actual controls/cleanup methods", () => {
  const Native = new Function(`return class { ${methods} }`)();
  for (const name of ["savePersonalBestGhost", "setGhostAccount", "loadFriendGhost", "refreshGhostFriends", "refreshGhostOwned", "shareCompletedGhost", "withdrawGhost", "renderGhostControls", "endPlayMovementRecording"]) assert.equal(typeof Native.prototype[name], "function", name);
});

test("actual ghost controls in Chromium DOM (component/source proof)", { skip: process.env.AEROBEAT_GHOST_DOM_TEST !== "1" }, async t => {
  const require = createRequire(process.env.AEROBEAT_QA_REPO ? resolve(process.env.AEROBEAT_QA_REPO, "package.json") : new URL("../package.json", import.meta.url));
  const { chromium } = require("playwright"), browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage(), errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.setContent("<!doctype html><title>Ghost controls source-DOM regression</title>");
    const c = { packageId: "p", selectedVariant: { mapHash: { value: "m" }, scoreIdentityHash: { value: "s" } } };
    await page.evaluate(({ methods, keySource, identitySource, identityFields }) => {
      const fields = identityFields, ghostBestKey = eval(`(${keySource})`), ghostCompatibleIdentity = eval(`(${identitySource})`), setup = { timingWindowMs: 180 };
      const Native = new Function("ghostBestKey", "ghostCompatibleIdentity", "createGhostSharing", "buildAbJudgementCapture", "appMetadata", "getGameSetupSnapshot", `return class { ${methods} }`)(ghostBestKey, ghostCompatibleIdentity, ({ api }) => api.sharing, value => ({ sourceUnitCapture: value }), { packageVersion: "unit", buildStamp: "unit" }, () => setup);
      window.turn = () => new Promise(resolve => setTimeout(resolve, 0));
      window.deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };
      window.account = (tier = "paid", athleteId = "owner") => {
        const listeners = new Set(), calls = { find: [], owned: [], share: [], withdraw: [], download: [] };
        const api = { athlete: tier === null ? null : { athleteId, tier },
          onChange(listener) { listeners.add(listener); return () => listeners.delete(listener); },
          change(athlete) { api.athlete = athlete; for (const listener of listeners) listener(); },
          sharing: {
            async find(identity) { calls.find.push(identity); return [{ ghostId: `friend-${identity.inputKind}`, name: "Friend", score: 321 }]; },
            async listOwned() { calls.owned.push(true); return []; },
            async shareRun(run) { calls.share.push(run); return { ghostId: "published-current", published: true }; },
            async withdraw(id) { calls.withdraw.push(id); return { ghostId: id, withdrawn: true }; },
            async download(id, identity) { calls.download.push({ id, identity }); return { ghostId: id, blob: new Blob(["numeric transport fixture"]) }; }
          } };
        return { api, calls, listeners };
      };
      window.fixture = () => {
        document.body.replaceChildren(); const drawer = document.createElement("div"); drawer.innerHTML = "<div class='drawer-content'></div>"; document.body.append(drawer);
        const calls = { frames: [], prepare: [], clear: [], retain: [] }, game = new Native();
        const current = { packageId: "current-song", selectedVariant: { variantId: "v", chartId: "c", mode: "flow", rulesetId: "flow_colliders_v1", recipeId: "r", mapHash: { value: "map" }, scoreIdentityHash: { value: "score" }, modifierIds: [] } };
        const snapshot = { session: { sessionId: "current-completed-run", state: "completed", purpose: "play" }, scorePartitions: [{ score: 123 }] };
        const untouched = () => { throw Error("Ghost controls must not touch scoring, input or media"); };
        const graph = { content: { getSnapshot: () => current }, gameplay: { getSnapshot: () => snapshot, advance: untouched, requestStart: untouched, configureContent: untouched }, audio: { play: untouched, stop: untouched }, cv: { start: untouched, stop: untouched }, input: { subscribe: untouched }, renderer: { setGhostFrame(value) { calls.frames.push(value); } } };
        // Service contracts only. Actual extracted assembly methods own the DOM/callbacks.
        const ghost = { mode: "off", status: "Ghost off", saveTail: Promise.resolve(), setMode(mode) { this.mode = mode; game.renderGhostControls(); }, async prepare(...args) { calls.prepare.push(args); }, async clear() { calls.clear.push(true); }, retain(run) { calls.retain.push(run); } };
        Object.assign(game, { graph, ghost, sessionGeneration: 1, sessionInputKind: "camera", activeSessionSetup: setup, desiredGameSetup: setup, ghostRunKey: ghostBestKey(current, "camera", setup), ghostRunEligible: true, ghostAccountApi: null, ghostAccountUnsubscribe: null, ghostAccountEpoch: 0, ghostSharing: null, ghostFriends: [], ghostSelectedFriend: null, ghostOwned: [], ghostCompletedRun: null, ghostShareMessage: "", ghostShareBusy: false, ghostShareCopyTail: Promise.resolve(), captureSink: { settings: { optedOut: false } }, adaptiveContentDirty: false, playMovementRecorder: null, playMovementUnsubscribe: null, playMovementRecordingSessionGeneration: -1, drawerElement: () => drawer });
        const query = role => drawer.querySelector(`[data-role='ghost-${role}']`);
        const change = (role, value) => { const node = query(role); node.value = value; node.dispatchEvent(new Event("change")); };
        // Capture the actual callback's Promise: Blob.arrayBuffer need not settle
        // within one timer turn. No copied implementation or timing guess.
        const click = (role, method) => {
          const actual = game[method]; let work;
          game[method] = (...args) => { work = actual.apply(game, args); return work; };
          try { query(role).click(); } finally { game[method] = actual; }
          return work ?? Promise.resolve();
        };
        const recorder = (text = "CURRENT_RUN") => ({ finish() {}, async dispose() {}, async exportFile() { return { file: new Blob([text]) }; } });
        const complete = r => { game.playMovementRecorder = r; game.savePersonalBestGhost(graph, "camera", r); };
        game.renderGhostControls();
        return { game, graph, current, snapshot, calls, query, change, click, recorder, complete, key: input => ghostBestKey(current, input, setup), identity: input => ghostCompatibleIdentity(current, input, setup) };
      };
    }, { methods, keySource: ghostBestKey.toString(), identitySource: ghostCompatibleIdentity.toString(), identityFields: Object.keys(ghostCompatibleIdentity(c, "camera", {})) });

    await t.test("guest cloud disabled; actual local PB option/callback available", async () => {
      const r = await page.evaluate(async () => {
        const f = window.fixture(); f.game.setGhostAccount(null);
        const state = ["share", "manage", "withdraw", "refresh-friends"].map(role => f.query(role).disabled);
        state.push(f.query("mode").querySelector("option[value='friend']").disabled, f.query("mode").querySelector("option[value='personal_best']").disabled);
        f.change("mode", "personal_best"); await window.turn(); return [...state, f.game.ghost.mode, f.calls.prepare.length];
      });
      assert.deepEqual(r, [true, true, true, true, true, false, "personal_best", 1]);
    });
    await t.test("paid/admin account tier enables friend option; explicit change searches both sources only", async () => {
      const r = await page.evaluate(async () => {
        const f = window.fixture(), rows = [];
        for (const tier of ["paid", "admin"]) { const a = window.account(tier); f.game.setGhostAccount(a.api); const disabled = f.query("mode").querySelector("option[value='friend']").disabled, automatic = a.calls.find.length; f.change("mode", "friend"); await window.turn(); rows.push([disabled, automatic, a.calls.find.map(v => v.inputKind), a.calls.share.length]); }
        return rows;
      });
      assert.deepEqual(r, [[false, 0, ["camera", "xr"], 0], [false, 0, ["camera", "xr"], 0]]);
    });
    await t.test("account change clears remote only and unsubscribes, leaving PB intact", async () => {
      const r = await page.evaluate(async () => {
        const f = window.fixture(), a = window.account(), b = window.account("free", "new"); f.game.setGhostAccount(a.api); f.change("mode", "friend"); await window.turn(); f.change("friend", "friend-camera");
        const selected = f.game.ghostSelectedFriend.ghostId; a.api.change(null); const remote = [f.game.ghost.mode, f.game.ghostSelectedFriend, f.game.ghostFriends.length, f.calls.frames.at(-1)];
        f.change("mode", "personal_best"); f.game.setGhostAccount(b.api); return [selected, remote, f.game.ghost.mode, f.calls.clear.length, a.listeners.size, b.listeners.size];
      });
      assert.deepEqual(r, ["friend-camera", ["off", null, 0, null], "personal_best", 0, 0, 1]);
    });
    await t.test("explicit share button exports current completed run, not older PB, once only", async () => {
      const r = await page.evaluate(async () => {
        const f = window.fixture(), a = window.account("free"); f.game.setGhostAccount(a.api); f.game.ghost.previousBest = { score: 999, blob: new Blob(["OLD_PB"]) }; f.complete(f.recorder());
        f.game.renderGhostControls(); f.change("mode", "personal_best"); await window.turn(); const automatic = a.calls.share.length;
        await f.click("share", "shareCompletedGhost"); const run = a.calls.share[0]; f.query("share").click(); await f.game.shareCompletedGhost();
        return [automatic, a.calls.share.length, await run.blob.text(), run.score, run.requestId, run.shareWithFriends, run.completed, run.format, run.schemaVersion, f.query("share").disabled, await f.game.ghost.previousBest.blob.text()];
      });
      assert.deepEqual(r, [0, 1, "CURRENT_RUN", 123, "current-completed-run", true, true, "aerobeat/play_movement_recording", 2, true, "OLD_PB"]);
    });
    await t.test("actual cleanup waits for Blob copy but not network upload", async () => {
      const r = await page.evaluate(async () => {
        const f = window.fixture(), a = window.account(), bytes = window.deferred(), upload = window.deferred(); let disposed = false;
        a.api.sharing.shareRun = async run => { a.calls.share.push(run); return upload.promise; };
        f.game.setGhostAccount(a.api); f.complete({ finish() {}, async dispose() { disposed = true; }, async exportFile() { return { file: { arrayBuffer: () => bytes.promise } }; } });
        const sharing = f.game.shareCompletedGhost(); f.game.endPlayMovementRecording("stopped", true); await window.turn(); const before = disposed;
        bytes.resolve(new TextEncoder().encode("COPIED_CURRENT_RUN").buffer); await f.game.ghostShareCopyTail; await window.turn(); const result = [before, disposed, f.game.ghostShareBusy, await a.calls.share[0].blob.text()];
        upload.resolve({ ghostId: "published-current", published: true }); await sharing; return result;
      });
      assert.deepEqual(r, [false, true, true, "COPIED_CURRENT_RUN"]);
    });
    await t.test("account change during copy prevents sharing under either identity", async () => {
      const r = await page.evaluate(async () => {
        const f = window.fixture(), a = window.account(), b = window.account("paid", "new"), bytes = window.deferred(); f.game.setGhostAccount(a.api);
        f.complete({ async exportFile() { return { file: { arrayBuffer: () => bytes.promise } }; } }); const sharing = f.game.shareCompletedGhost(); await window.turn();
        f.game.setGhostAccount(b.api); bytes.resolve(new Uint8Array([1, 2, 3]).buffer); await sharing; return [a.calls.share.length, b.calls.share.length, Boolean(f.game.ghostCompletedRun.sharedGhostId), f.game.ghostShareMessage];
      });
      assert.deepEqual(r, [0, 0, false, ""]);
    });
    await t.test("old-account friend/owned/publication responses never repopulate new controls", async () => {
      const r = await page.evaluate(async () => {
        const f = window.fixture(), a = window.account(), b = window.account("paid", "new"), friends = window.deferred(), owned = window.deferred(), published = window.deferred();
        a.api.sharing.find = async () => friends.promise; a.api.sharing.listOwned = async () => owned.promise; a.api.sharing.shareRun = async run => { a.calls.share.push(run); return published.promise; };
        f.game.setGhostAccount(a.api); f.complete(f.recorder()); const finding = f.game.refreshGhostFriends(), listing = f.game.refreshGhostOwned(), sharing = f.game.shareCompletedGhost(); await f.game.ghostShareCopyTail;
        const sent = a.calls.share.length; f.game.setGhostAccount(b.api); friends.resolve([{ ghostId: "old", name: "Old", score: 999 }]); owned.resolve([{ ghostId: "old-owned" }]); published.resolve({ ghostId: "old-publication", published: true });
        await Promise.all([finding, listing, sharing]); return [sent, f.game.ghostFriends.length, f.game.ghostOwned.length, f.game.ghostSelectedFriend, Boolean(f.game.ghostCompletedRun.sharedGhostId), f.game.ghostShareMessage, b.calls.owned.length];
      });
      assert.deepEqual(r, [1, 0, 0, null, false, "", 0]);
    });
    await t.test("Free downgraded owner manages/withdraws; current run label disables reshare", async () => {
      const r = await page.evaluate(async () => {
        const f = window.fixture(), a = window.account(); f.game.setGhostAccount(a.api); f.complete(f.recorder()); await f.game.shareCompletedGhost(); a.api.change({ athleteId: "owner", tier: "free" });
        let rows = [{ ghostId: "published-current", score: 123, compatibleIdentity: f.identity("camera"), published: true }];
        a.api.sharing.listOwned = async () => { a.calls.owned.push(true); return rows; }; a.api.sharing.withdraw = async id => { a.calls.withdraw.push(id); rows = []; return { ghostId: id, withdrawn: true }; };
        const manage = !f.query("manage").disabled; await f.click("manage", "refreshGhostOwned"); f.query("owned").value = "published-current"; await f.click("withdraw", "withdrawGhost");
        f.query("share").click(); await f.game.shareCompletedGhost(); return { manage, ids: a.calls.withdraw, shares: a.calls.share.length, owned: f.game.ghostOwned.length, disabled: f.query("share").disabled, label: f.query("share").textContent, message: f.query("sharing-status").textContent };
      });
      assert.equal(r.manage, true); assert.deepEqual(r.ids, ["published-current"]); assert.equal(r.shares, 1); assert.equal(r.owned, 0); assert.equal(r.disabled, true); assert.match(r.label, /withdrawn/iu); assert.match(r.message, /withdrawn/iu);
    });
    await t.test("actual friend selector guards chart key/input without scoring or media changes", async () => {
      const r = await page.evaluate(async () => {
        const f = window.fixture(), a = window.account(); f.game.setGhostAccount(a.api); f.change("mode", "friend"); await window.turn(); f.change("friend", "friend-camera"); const selected = f.game.ghostSelectedFriend;
        const badKey = f.game.loadFriendGhost("other", "camera"), badInput = f.game.loadFriendGhost(selected.expectedKey, "xr"), downloaded = await f.game.loadFriendGhost(selected.expectedKey, "camera");
        const before = JSON.stringify(f.snapshot); f.current.selectedVariant.chartId = "new-chart"; return [selected.expectedKey === f.game.ghostRunKey, badKey, badInput, downloaded.ghostId, a.calls.download.length, f.game.loadFriendGhost(f.key("camera"), "camera"), before === JSON.stringify(f.snapshot)];
      });
      assert.deepEqual(r, [true, null, null, "friend-camera", 1, null, true]);
    });
    await t.test("noncompleted input exposes no share; stale generation cannot upload", async () => {
      const r = await page.evaluate(async () => {
        const f = window.fixture(), a = window.account(); f.game.setGhostAccount(a.api); f.snapshot.session.state = "playing"; f.complete(f.recorder()); const before = [f.game.ghostCompletedRun, f.query("share").disabled];
        f.snapshot.session.state = "completed"; f.complete(f.recorder()); f.game.sessionGeneration++; await f.game.shareCompletedGhost(); return [before, a.calls.share.length, f.calls.retain.length];
      });
      assert.deepEqual(r, [[null, true], 0, 1]);
    });
    assert.deepEqual(errors, [], "no uncaught real DOM callback errors");
  } finally { await browser.close(); }
});
