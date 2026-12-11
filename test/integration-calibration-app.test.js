// @ts-check
// Focused tests execute the actual app hook functions, not a second onboarding
// implementation. Native boundary stubs observe requests; they do NOT prove CV/XR.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { isBodyMetricsProfile } from "@aerobeat/web-input";
import { isXrBodyMetrics } from "../src/xr-body-metrics.js";
import { createCalibrationProfile, calibrationMetrics } from "../src/integration/calibration-profile.js";

const source = await readFile(new URL("../src/integration/app.js", import.meta.url), "utf8");
function hook(name) {
  const start = source.search(new RegExp(`^(?:async )?function ${name}\\(`, "m"));
  assert.ok(start >= 0, name);
  const rest = source.slice(start), next = rest.slice(rest.indexOf("\n") + 1).search(/^(?:async )?function \w+\(/m);
  return next < 0 ? rest : rest.slice(0, rest.indexOf("\n") + 1 + next);
}
const webcam = { version: 1, units: "projected_world", shoulderWidthWorldUnits: 1.2,
  shoulderToWristWorldUnits: { left: 1.8, right: 1.9 }, padding: { left: 0.1, right: 0.1, top: 0.1, bottom: 0.1 } };
const envelope = () => ({ schemaVersion: 1, profiles: { webcam: structuredClone(webcam) } });
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
function host() {
  const rows = new Map(), calls = [], routes = [];
  const profile = createCalibrationProfile({ storage: { getItem: (key) => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, value), removeItem: (key) => rows.delete(key) }, native: { webcam: isBodyMetricsProfile, xr: isXrBodyMetrics } });
  const transient = new Map(), sessionStorage = { getItem: (key) => transient.get(key) ?? null, setItem: (key, value) => transient.set(key, value), removeItem: (key) => transient.delete(key) };
  const ui = { redirectDraft: null, complete: false, busy: false, recalibrating: false, error: "", status: "", generation: 0, accountId: null, accountBand: null, accountTask: null, explicitSignIn: false, savedCommit: null, native: null, requestKey: null, returning: false, framingOk: false, inGame: false, lastPoll: 0 };
  const game = { snapshot: { source: "webcam", status: "pending", calibrationId: null, measuredProfile: null }, framing: { fresh: true, fullBodyVisible: true }, measured: null,
    modifiers: { oneHanded: null, seated: false, mirror: false },
    tracking: { state: "ready", error: null, progress: null, feed: null },
    getBodyTrackingSnapshot() { return this.tracking; }, async prepareBodyTracking() { return this.tracking; }, async cancelBodyTracking() {},
    getWorkoutModifiersSnapshot() { return this.modifiers; },
    getBodyCalibrationSnapshot() { return this.snapshot; }, getBodyFramingSnapshot() { return this.framing; },
    captureBodyMetrics() { return this.measured; },
    async requestBodyCalibration(request) { calls.push(request); this.snapshot = { source: request.source, status: "pending", calibrationId: null, measuredProfile: null }; return this.snapshot; },
    async cancelBodyCalibration() { calls.push("cancel"); return this.snapshot; },
  };
  const notices = [], downloads = [];
  const auth = { athlete: null, completedRedirect: false, async signOut() { calls.push("sign-out"); auth.athlete = null; }, api: { async request() { throw new Error("unexpected account request"); } } };
  const vertical = { route: "setup", input: null, account: null, accountBusy: false, deletionAthleteId: null }, context = vm.createContext({ calibrationUi: ui, calibrationProfile: profile, game, auth, authReady: Promise.resolve(), vertical,
    sessionStorage, SIGN_IN_CALIBRATION_KEY: "aerobeat.calibration.explicit-sign-in.v1", ACCOUNT_DELETION_NOTICE_KEY: "aerobeat.account.deletion-notice.v1", calibrationMetrics, isBodyMetricsProfile, isXrBodyMetrics,
    menu: { xr: { active: false }, app: {}, context: { camera: {} }, rig: {} }, state: { mode: "menu" }, starting: false,
    round5Host: { active: true, update() {} }, saveAccountJson: (data) => downloads.push(data),
    stopMenuCamera() {}, refreshRound5() {}, gameplayMode: () => "flow", applyAthlete() {},
    showRound5(route) { routes.push(route); vertical.route = route; }, say(text) { notices.push(text); }, message: (e) => e.message, Date, JSON, Error });
  const names = ["nativeCalibrationIsCurrent", "hasSavedSetupCalibration", "clearSignInCalibrationDraft", "takeSignInCalibrationDraft", "stageSignInCalibrationDraft", "adoptSignInCalibrationDraft", "webcamView", "calibrationSource", "calibrationConfigurationKey", "beginCameraTracking", "continueCameraSetup", "beginCalibrationSetup", "persistCurrentBodyCalibration", "pollCalibrationSetup", "chooseCalibrationInput", "finishCalibrationSetup", "requestRecalibration", "cancelCalibrationSetup", "applyCalibrationAccount", "closeCalibrationForPlay", "dataAccountId", "updateAccountDataView", "downloadAccountData", "confirmAccountDeletion", "showAccountDeletionNotice", "deleteAccountData"];
  vm.runInContext(names.map(hook).join("\n"), context);
  return { ui, profile, calls, routes, game, auth, vertical, transient, notices, downloads, run: (code) => vm.runInContext(code, context),
    mountResults() {
      const routeActions = {};
      Object.assign(context, { ONBOARDING_V2_ROUTES: ['setup', 'setup-webcam', 'setup-vr'], overlays: null, kitHost: null,
        // These cases mount Results/Home/calibration only; no Preview preparation exists.
        clearPreviewPreparation() { assert.notEqual(vertical.route, 'preview'); },
        primaryView: () => ({}), resultsView: () => ({}), onboardingView: (_route, view) => view,
        vrSetupView: () => ({}), selectPlaylist() {},
        renderResultsV2: (_kit, _view, actions) => { routeActions.results = actions; return {}; },
        renderHomeV2: () => ({}), renderOnboardingV2: () => ({}),
        round5Host: { active: true, route: null, update() {}, show(route, render) { this.route = route; routes.push(route); render({}); } },
      });
      // Run the actual preview guard; these non-Preview cases must never start preparation.
      vm.runInContext(`${hook('preparePreviewSong')}\n${hook('showRound5')}`, context);
      context.state.lastResult = { purpose: 'play', end: 'completed' };
      vm.runInContext('showRound5("results")', context);
      return routeActions.results;
    },
  };
}
test("actual input choice persists locally and requests genuine native setup before Home", async () => {
  const h = host(); h.run('chooseCalibrationInput("webcam")');
  assert.equal(h.profile.inputMode(), "webcam"); assert.equal(h.vertical.route, "setup-webcam");
  await h.run("beginCalibrationSetup()"); await flush(); // explicit choice already started the ready-entry path
  assert.equal(h.calls[0].source, "webcam"); assert.equal(Object.hasOwn(h.calls[0], "profile"), false);
  assert.equal(h.calls[0].host.app, h.run("menu.app"));
  assert.equal(h.calls[0].host.camera, h.run("menu.context.camera"));
  assert.equal(h.calls[0].host.parent, h.run("menu.rig"));
  h.run("finishCalibrationSetup()"); assert.equal(h.routes.includes("home"), false);
});
test("actual return restores saved profile; framing fail is prompt-only, recovery never requests T-pose", async () => {
  const h = host(); h.profile.setInputMode("webcam"); await h.profile.saveMeasured(envelope(), { calibrationMethod: "measured_t_pose" });
  h.vertical.route = "setup-webcam"; await h.run("beginCalibrationSetup()");
  assert.deepEqual(h.calls[0].profile, webcam);
  h.game.snapshot = { source: "webcam", status: "restored", fresh: true, tracking: true, calibrationId: "restored-1", measuredProfile: null };
  h.game.framing.fullBodyVisible = false; h.run("pollCalibrationSetup()");
  assert.equal(h.ui.status, "step back into frame"); assert.equal(h.run("webcamView().continueEnabled"), false);
  assert.equal(h.routes.includes("home"), false);
  h.game.framing.fullBodyVisible = true; h.ui.lastPoll = 0; h.run("pollCalibrationSetup()");
  assert.equal(h.vertical.route, "home"); assert.equal(h.calls.length, 1);
  assert.deepEqual(h.profile.metrics(), envelope());
});
test("actual measured path saves only the native current capture, independent of full-body prompt", async () => {
  const h = host(); h.run('chooseCalibrationInput("webcam")'); await h.run("beginCalibrationSetup()"); await flush();
  h.game.snapshot = { source: "webcam", status: "measured", fresh: true, tracking: true, calibrationId: "measured-1", measuredProfile: webcam };
  h.game.measured = webcam; h.game.framing.fullBodyVisible = false;
  h.run("pollCalibrationSetup()"); await flush();
  assert.equal(h.ui.complete, true); assert.deepEqual(h.profile.metrics(), envelope());
  h.run("finishCalibrationSetup()"); assert.equal(h.vertical.route, "home");
});
test("actual under13 account binding makes zero metric profile requests and stores local capture", async () => {
  const h = host(); h.auth.athlete = { athleteId: "child", ageRequired: false, friends: { ageBand: "under13" } };
  await h.run("applyCalibrationAccount()");
  h.game.snapshot = { source: "webcam", status: "measured", fresh: true, tracking: true, calibrationId: "local-only", measuredProfile: webcam }; h.game.measured = webcam;
  assert.equal(await h.run("persistCurrentBodyCalibration()"), true); assert.deepEqual(h.profile.exportLocal().bodyMetrics, envelope());
});
test("actual explicit sign-in uses fresh capture only, respects existing remote profile and response path", async () => {
  for (const existing of [false, true]) {
    const h = host(); h.auth.athlete = { athleteId: "adult", ageRequired: false, friends: { ageBand: "adult" } }; h.ui.explicitSignIn = true;
    h.game.snapshot = { source: "webcam", status: "measured", fresh: true, tracking: true, calibrationId: "current-native", measuredProfile: webcam }; h.game.measured = webcam;
    const paths = []; h.auth.api.request = async (path, options) => { paths.push([path, options]); return { status: 200, body: path === "/v1/me" ? { athleteId: "adult", prefs: { bodyMetrics: existing ? envelope() : null } } : { prefs: { bodyMetrics: envelope() } } }; };
    await h.run("applyCalibrationAccount()");
    assert.equal(paths.length, existing ? 1 : 2); assert.deepEqual(h.profile.metrics(), envelope());
    if (!existing) assert.deepEqual(paths[1][1].body.bodyMetrics, envelope());
  }
});
test("actual sign-in never uploads guest cache when native capture is no longer current", async () => {
  const h = host(); await h.profile.saveMeasured(envelope(), { calibrationMethod: "measured_t_pose" });
  h.auth.athlete = { athleteId: "adult", ageRequired: false, friends: { ageBand: "adult" } }; h.ui.explicitSignIn = true;
  const paths = []; h.auth.api.request = async (path) => { paths.push(path); return { status: 200, body: { athleteId: "adult", prefs: {} } }; };
  await h.run("applyCalibrationAccount()"); assert.deepEqual(paths, ["/v1/me"]); assert.equal(h.profile.metrics(), null);
});
test("actual Recalibrate cancels without replacing saved metrics and requests native restore again", async () => {
  const h = host(); h.profile.setInputMode("webcam"); await h.profile.saveMeasured(envelope(), { calibrationMethod: "measured_t_pose" }); h.ui.complete = true;
  h.run("requestRecalibration()"); await flush();
  assert.equal(Object.hasOwn(h.calls[0], "profile"), false); await h.run("cancelCalibrationSetup()"); await flush();
  assert.ok(h.calls.includes("cancel")); assert.deepEqual(h.calls.at(-1).profile, webcam); assert.deepEqual(h.profile.metrics(), envelope());
});
test("actual missing compatible profile leaves Home for visible genuine calibration", async () => {
  const h = host(); h.profile.setInputMode("webcam"); h.vertical.route = "home"; h.ui.complete = true;
  await h.run("beginCalibrationSetup()");
  assert.equal(h.vertical.route, "setup-webcam"); assert.equal(Object.hasOwn(h.calls[0], "profile"), false); assert.equal(h.ui.complete, false);
});
test("redirect bridge stages only the fresh measured capture and immediately consumes storage", async () => {
  const h = host(); await h.profile.saveMeasured(envelope(), { calibrationMethod: "measured_t_pose" });
  h.run("stageSignInCalibrationDraft()"); assert.equal(h.transient.size, 0, "never stage older guest cache");
  h.game.snapshot = { source: "webcam", status: "measured", fresh: true, tracking: true, calibrationId: "explicit-sign-in", measuredProfile: webcam }; h.game.measured = webcam;
  h.run("stageSignInCalibrationDraft()"); assert.equal(h.transient.size, 1);
  assert.deepEqual(JSON.parse([...h.transient.values()][0]), envelope(), "only profile geometry, no auth data or URL state");
  h.ui.redirectDraft = h.run("takeSignInCalibrationDraft()");
  assert.equal(h.transient.size, 0); assert.deepEqual(h.ui.redirectDraft, envelope());
});
test("redirect bridge waits for actual callback plus age gate, then adopts once only if cloud mode absent", async () => {
  for (const existing of [false, true]) {
    const h = host(); h.ui.redirectDraft = envelope(); h.auth.completedRedirect = true;
    h.auth.athlete = { athleteId: "callback-adult", ageRequired: true, friends: { ageBand: "adult" } };
    await h.run("applyCalibrationAccount()"); assert.deepEqual(h.ui.redirectDraft, envelope(), "age gate retains in-memory candidate only");
    h.auth.athlete = { athleteId: "callback-adult", ageRequired: false, friends: { ageBand: "adult" } };
    const paths = []; h.auth.api.request = async (path) => { paths.push(path); return { status: 200, body: path === "/v1/me" ? { athleteId: "callback-adult", prefs: { bodyMetrics: existing ? envelope() : null } } : { prefs: { bodyMetrics: envelope() } } }; };
    await h.run("applyCalibrationAccount()");
    assert.equal(paths.length, existing ? 1 : 2); assert.equal(h.ui.redirectDraft, null); assert.deepEqual(h.profile.metrics(), envelope());
  }
});
test("redirect bridge rejects a stored login without actual callback and never uploads under13", async () => {
  for (const band of ["adult", "under13"]) {
    const h = host(); h.ui.redirectDraft = envelope(); h.auth.completedRedirect = false;
    h.auth.athlete = { athleteId: "no-callback", ageRequired: false, friends: { ageBand: band } };
    const paths = []; h.auth.api.request = async (path) => { paths.push(path); return { status: 200, body: { athleteId: "no-callback", prefs: {} } }; };
    await h.run("applyCalibrationAccount()");
    assert.deepEqual(paths, band === "adult" ? ["/v1/me"] : []); assert.equal(h.ui.redirectDraft, null);
  }
});
test("actual account export downloads real JSON including prefs and private file links, not an audio archive", async () => {
  const h = host(); h.auth.athlete = { athleteId: "adult", ageRequired: false, friends: { ageBand: "adult" } }; h.vertical.route = "account";
  const exported = { schemaVersion: 1, exportedAt: "2026-12-05T23:00:00Z", account: { athleteId: "adult", prefs: { bodyMetrics: envelope() } }, files: [{ kind: "audio", key: "owned", downloadUrl: "https://private.example/owned", expiresIn: 3600 }] };
  const paths = []; h.auth.api.request = async (path) => { paths.push(path); return { status: 200, body: exported }; };
  await h.run("downloadAccountData()");
  assert.deepEqual(paths, ["/v1/me/data"]); assert.deepEqual(h.downloads, [exported]); assert.ok(h.notices.some((text) => text.includes("one hour")));
});
test("actual DELETE200 and DELETE202 both clear local account state/sign out; pending identity closure stays honest", async () => {
  for (const status of [200, 202]) {
    const h = host(); h.profile.setInputMode("webcam"); await h.profile.saveMeasured(envelope(), { calibrationMethod: "measured_t_pose" }); h.ui.complete = true;
    h.auth.athlete = { athleteId: "adult", ageRequired: false, friends: { ageBand: "adult" } }; h.vertical.route = "account";
    const requests = []; h.auth.api.request = async (path, options) => { requests.push([path, options]); return { status, body: status === 200 ? { deleted: true, retention: {} } : { deleted: false, deletionPending: true } }; };
    await h.run("deleteAccountData()"); assert.equal(requests.length, 0, "explicit confirmation is required");
    h.run("confirmAccountDeletion()"); await h.run("deleteAccountData()");
    assert.equal(requests.length, 1); assert.equal(requests[0][0], "/v1/me"); assert.equal(requests[0][1].method, "DELETE");
    assert.equal(h.auth.athlete, null); assert.equal(h.profile.metrics(), null); assert.equal(h.profile.inputMode(), null); assert.equal(h.ui.complete, false); assert.ok(h.calls.includes("sign-out"));
    h.run("showAccountDeletionNotice()"); assert.equal(h.transient.size, 0);
    assert.ok(h.notices.at(-1).includes(status === 202 ? "still pending" : "was deleted"));
  }
});
test("actual failed DELETE preserves credentials, saved metrics and a retryable confirmation", async () => {
  const h = host(); await h.profile.saveMeasured(envelope(), { calibrationMethod: "measured_t_pose" }); h.ui.complete = true;
  const athlete = { athleteId: "adult", ageRequired: false, friends: { ageBand: "adult" } }; h.auth.athlete = athlete; h.vertical.route = "account";
  h.auth.api.request = async () => { throw new Error("retryable service failure"); };
  h.run("confirmAccountDeletion()"); await h.run("deleteAccountData()");
  assert.equal(h.auth.athlete, athlete); assert.equal(h.ui.complete, true); assert.deepEqual(h.profile.metrics(), envelope()); assert.equal(h.vertical.accountBusy, false);
  assert.match(h.vertical.account.error, /can retry/); assert.equal(h.calls.includes("sign-out"), false);
});
test("actual under13 and special admin-token account actions make no data calls", async () => {
  for (const athlete of [{ athleteId: "child", ageRequired: false, friends: { ageBand: "under13" } }, { athleteId: "admin-token", ageRequired: false, friends: { ageBand: "adult" } }]) {
    const h = host(); h.auth.athlete = athlete; h.vertical.route = "account";
    await h.run("downloadAccountData()"); h.run("confirmAccountDeletion()"); await h.run("deleteAccountData()");
    assert.equal(h.downloads.length, 0); assert.equal(h.calls.length, 0);
  }
});
test("actual setup admission requires current fresh tracking even with a genuine measured candidate", async () => {
  for (const flags of [{ fresh: false, tracking: true }, { fresh: true, tracking: false }, { fresh: false, tracking: false }]) {
    const h = host(); h.ui.complete = true;
    h.game.snapshot = { source: "webcam", status: "measured", calibrationId: "prior-native", measuredProfile: webcam, ...flags }; h.game.measured = webcam;
    h.run("stageSignInCalibrationDraft()"); assert.equal(h.transient.size, 0, "sign-in requires current tracking, not merely the retained candidate");
    h.run("finishCalibrationSetup()"); assert.equal(h.routes.includes("home"), false); assert.equal(h.ui.complete, false);
    assert.equal(h.game.snapshot.measuredProfile, webcam, "flow rejection does not destroy measured geometry");
  }
});
test("actual XR setup retains the native owner/candidate through temporary loss and resumes without another request", async () => {
  const h = host(), xr = { version: 1, units: "metres", armSpanM: 1.6, shoulderHeightM: 1.4, eyeToShoulderM: .25, spanMeasurement: "both" };
  h.profile.setInputMode("vr"); h.vertical.route = "setup-vr"; h.run("menu.xr.active = true");
  await h.run("beginCalibrationSetup()");
  const requestKey = h.ui.requestKey;
  h.game.snapshot = { source: "xr", status: "measured", fresh: true, tracking: true, calibrationId: "real-xr-commit", measuredProfile: xr }; h.game.measured = xr;
  h.ui.lastPoll = 0; h.run("pollCalibrationSetup()"); await flush();
  assert.equal(h.ui.complete, true); assert.deepEqual(h.profile.metrics(), { schemaVersion: 1, profiles: { xr } });
  h.game.snapshot = { source: "xr", status: "pending", fresh: false, tracking: false, calibrationId: null, measuredProfile: xr };
  h.ui.lastPoll = 0; h.run("pollCalibrationSetup()"); h.run("finishCalibrationSetup()");
  assert.equal(h.ui.complete, true, "a successful genuine save remains complete during tracking loss");
  assert.ok(h.ui.continueIntent); assert.equal(h.ui.requestKey, requestKey); assert.equal(h.calls.length, 1); assert.equal(h.routes.includes("home"), false);
  h.game.snapshot = { source: "xr", status: "measured", fresh: true, tracking: true, calibrationId: "real-xr-commit", measuredProfile: xr };
  h.ui.lastPoll = 0; h.run("pollCalibrationSetup()");
  assert.equal(h.ui.continueIntent, null); assert.equal(h.routes.filter(route => route === "home").length, 1);
  assert.equal(h.ui.complete, true); assert.equal(h.routes.at(-1), "home"); assert.equal(h.calls.length, 1, "no replacement owner or repeated T-pose request");
});
test("actual Play closes native pre-song ownership without a per-playlist T-pose request", async () => {
  const h = host(); h.profile.setInputMode("webcam"); h.ui.complete = true;
  assert.equal(await h.run("closeCalibrationForPlay(false)"), true); assert.deepEqual(h.calls, ["cancel"]);
});
for (const xr of [false, true]) for (const signedIn of [false, true]) for (const gameTick of [false, true]) {
  test(`completed ${xr ? 'XR' : 'webcam'} ${signedIn ? 'account' : 'guest'} Results Home preserves setup after released native owner (game tick ${gameTick})`, async () => {
    const h = host(), source = xr ? 'xr' : 'webcam';
    if (signedIn) {
      h.auth.athlete = { athleteId: 'owned-completion-fixture', ageRequired: false, friends: { ageBand: 'adult' } };
      let remote = null;
      h.auth.api.request = async (path, options) => {
        if (path === '/v1/me/prefs') remote = options.body.bodyMetrics;
        return { status: 200, body: { athleteId: h.auth.athlete.athleteId, prefs: { bodyMetrics: remote } } };
      };
      await h.run('applyCalibrationAccount()');
    }
    h.profile.setInputMode(xr ? 'vr' : 'webcam'); h.run(`menu.xr.active = ${xr}`);
    h.vertical.route = xr ? 'setup-vr' : 'setup-webcam'; await h.run('beginCalibrationSetup()');
    const measured = xr ? { version: 1, units: 'metres', armSpanM: 1.6, shoulderHeightM: 1.4, eyeToShoulderM: .25, spanMeasurement: 'both' } : webcam;
    h.game.snapshot = { source, status: 'measured', fresh: true, tracking: true, calibrationId: 'completed-native-setup', measuredProfile: measured };
    h.game.measured = measured; h.ui.lastPoll = 0; h.run('pollCalibrationSetup()'); await flush(); h.run('finishCalibrationSetup()');
    assert.equal(h.ui.complete, true); assert.equal(h.vertical.route, 'home');
    const saved = structuredClone(h.profile.metrics()), setupRequests = h.calls.filter(call => typeof call === 'object').length;
    h.game.cancelBodyCalibration = async () => { h.calls.push('cancel'); h.game.snapshot = { source, status: 'cancelled', fresh: false, tracking: false, calibrationId: null, measuredProfile: null }; };
    assert.equal(await h.run(`closeCalibrationForPlay(${xr})`), true);
    h.run('state.mode = "game"'); if (gameTick) h.run('pollCalibrationSetup()');
    h.run('state.mode = "menu"'); const actions = h.mountResults();
    for (let i = 0; i < 3; i++) { h.ui.lastPoll = 0; h.run('pollCalibrationSetup()'); await flush(); }
    actions.home();
    assert.equal(h.vertical.route, 'home', 'actual Results action returns Home, not first-setup calibration');
    assert.equal(h.ui.complete, true, 'retain only the genuinely completed setup; never manufacture completion at Results');
    assert.equal(h.calls.filter(call => typeof call === 'object').length, setupRequests, 'no new presong restore/measurement owner on Results/Home');
    assert.deepEqual(h.profile.metrics(), saved, 'persistent genuine calibration is unchanged');
    assert.equal(h.game.snapshot.status, 'cancelled'); assert.equal(h.game.snapshot.fresh, false); assert.equal(h.game.snapshot.tracking, false, 'Home navigation must not fabricate native readiness');
    h.ui.lastPoll = 0; h.run('pollCalibrationSetup()'); await flush(); assert.equal(h.vertical.route, 'home'); assert.equal(h.ui.complete, true);
    h.run('state.lastResult = null'); const route = h.vertical.route; actions.home(); assert.equal(h.vertical.route, route, 'retired Results action is inert');
  });
}
test('Results Home does not bypass unfinished first setup', () => {
  const h = host(); h.profile.setInputMode('webcam'); const actions = h.mountResults(); actions.home();
  assert.equal(h.vertical.route, 'setup-webcam', h.notices.join('; ')); assert.equal(h.ui.complete, false);
});
test('changed account cannot reuse completed guest setup at Results Home', async () => {
  const h = host(); h.profile.setInputMode('webcam'); await h.profile.saveMeasured(envelope(), { calibrationMethod: 'measured_t_pose' });
  h.ui.complete = true; h.ui.requestKey = 'previous-guest-owner'; h.ui.savedCommit = 'guest-native';
  const actions = h.mountResults(); h.auth.athlete = { athleteId: 'different-owned-account', ageRequired: false, friends: { ageBand: 'adult' } };
  h.auth.api.request = async () => ({ status: 200, body: { athleteId: h.auth.athlete.athleteId, prefs: {} } });
  await h.run('applyCalibrationAccount()'); actions.home();
  assert.equal(h.vertical.route, 'setup-webcam', h.notices.join('; ')); assert.equal(h.ui.complete, false); assert.equal(h.profile.metrics(), null, 'guest metrics are not promoted to the new account');
  h.ui.lastPoll = 0; h.run('pollCalibrationSetup()'); await flush();
  assert.equal(h.calls.at(-1).source, 'webcam'); assert.equal(Object.hasOwn(h.calls.at(-1), 'profile'), false, 'new account must genuinely calibrate its absent profile');
});

test('actual Camera choice enters Tracking immediately; only genuine model ready + host Next begins native calibration',async()=>{
  const h=host();let finish,prepares=0;
  h.game.tracking={state:'idle',error:null,progress:null,feed:null};
  h.game.prepareBodyTracking=()=>{prepares++;h.game.tracking.state='loading';return new Promise(resolve=>{finish=resolve;});};
  h.run('chooseCalibrationInput("webcam")');
  assert.equal(h.vertical.route,'setup-webcam');assert.equal(h.ui.busy,false);assert.equal(h.ui.tracking,true);assert.equal(prepares,1);
  assert.equal(h.run('webcamView().step'),'tracking');assert.equal(h.run('webcamView().progress'),null);
  assert.equal(h.run('webcamView().tracking.framing'),null);assert.equal(h.run('webcamView().continueEnabled'),false);
  h.run('continueCameraSetup()');h.ui.lastPoll=0;h.run('pollCalibrationSetup()');assert.equal(h.calls.length,0);assert.equal(prepares,1);
  h.game.tracking.progress={receivedBytes:3,totalBytes:12,verified:true};assert.equal(h.run('webcamView().progress'),.25);
  h.game.tracking.progress.verified=false;assert.equal(h.run('webcamView().progress'),null);
  h.game.tracking.state='ready';finish();await flush();h.ui.lastPoll=0;h.run('pollCalibrationSetup()');
  assert.equal(h.ui.tracking,true,'late ready never auto-starts T-pose');assert.equal(h.calls.length,0);
  assert.equal(h.run('webcamView().tracking.state'),'ready');assert.equal(h.run('webcamView().continueEnabled'),true);
  assert.equal(h.run('webcamView().tracking.framing.inFrame'),null,'soft advice is not fabricated pose evidence');
  assert.match(h.run('webcamView().tracking.framing.label'),/Checking/);
  for(const [inFrame,label]of[[true,'Head, shoulders and wrists are in frame.'],[null,'Checking head, shoulders and wrists…'],[false,'Keep your head, shoulders and wrists in frame.']]){
    h.game.tracking.framing={inFrame,measuredAt:inFrame===null?null:42};h.ui.lastPoll=0;h.run('pollCalibrationSetup()');
    assert.equal(h.run('webcamView().tracking.framing.inFrame'),inFrame);assert.equal(h.run('webcamView().tracking.framing.label'),label);
    assert.equal(h.run('webcamView().continueEnabled'),true,'actual positive/unknown/negative framing stays informational');
    assert.equal(h.calls.length,0,'real ready frames never auto-start native calibration');
  }
  h.game.framing={fresh:false,fullBodyVisible:false};h.run('continueCameraSetup()');
  assert.equal(h.ui.tracking,false);assert.equal(h.run('webcamView().step'),'framing','view changes before asynchronous native request');
  await flush();assert.equal(h.calls.length,1);assert.equal(h.calls[0].source,'webcam');assert.equal(h.ui.complete,false);
});

test('actual model already ready on entry skips Tracking and uses existing native calibration/profile flow',async()=>{
  const h=host();let prepared=0;h.game.prepareBodyTracking=async()=>{prepared++;return h.game.tracking;};
  h.run('chooseCalibrationInput("webcam")');await flush();
  assert.equal(prepared,0);assert.equal(h.ui.tracking,false);assert.equal(h.ui.trackingPassed,true);
  assert.equal(h.calls.length,1);assert.equal(h.calls[0].source,'webcam');assert.equal(h.ui.complete,false);
});

test('actual tracking Retry is synchronous fire-and-observe; stale error after source change cannot calibrate or replace current state',async()=>{
  const h=host();let reject,retries=[];
  h.game.tracking={state:'failed',error:'real native failure',progress:null,feed:null};
  h.game.prepareBodyTracking=options=>{retries.push(options.retry);return new Promise((_resolve,fail)=>{reject=fail;});};
  h.run('chooseCalibrationInput("webcam")');
  assert.equal(h.run('webcamView().tracking.state'),'error');assert.equal(h.run('webcamView().tracking.error'),'real native failure');
  assert.equal(h.run('webcamView().tracking.retry.disabled'),false);assert.equal(h.run('webcamView().continueEnabled'),false);
  assert.equal(h.run('beginCameraTracking({retry:true})'),undefined);assert.deepEqual(retries,[false,true]);
  h.run('chooseCalibrationInput("vr")');reject(new Error('obsolete model failure'));await flush();
  assert.equal(h.vertical.route,'setup-vr');assert.equal(h.ui.tracking,false);assert.equal(h.ui.error,'');
  assert.equal(h.calls.filter(call=>typeof call==='object').length,0);
});

test('actual Back while model/permission pending clears Tracking and never navigates/calibrates after a late result',async()=>{
  const h=host();let finish,cancelled=0;
  h.game.tracking={state:'loading',error:null,progress:null,feed:null};
  h.game.prepareBodyTracking=()=>new Promise(resolve=>{finish=resolve;});h.game.cancelBodyTracking=async()=>{cancelled++;};
  h.run('chooseCalibrationInput("webcam")');await h.run('cancelCalibrationSetup()');
  const generation=h.ui.generation;h.game.tracking.state='ready';finish();await flush();
  assert.equal(h.ui.generation,generation);assert.equal(h.ui.tracking,false);assert.equal(h.vertical.route,'setup');
  assert.ok(cancelled>=1);assert.equal(h.calls.filter(call=>typeof call==='object').length,0);
});
