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
// Small measuring/drawing boundary double: apply the actual Canvas2D affine
// transform to distinct source pixels, so dropping Root's mirror is observable.
// This is source-only; it does not establish browser image/texture fidelity.
function canvasFixture() {
  const canvases = [], operations = [];
  const document = { createElement(tag) {
    assert.equal(tag, 'canvas');
    const canvas = { width: 300, height: 150, pixels: [] };
    let transform = [1, 0, 0, 1, 0, 0];
    const context = {
      setTransform(...matrix) { transform = matrix; operations.push(['transform', canvas, ...matrix]); },
      drawImage(source, x, y, width, height) {
        operations.push(['draw', canvas, source, x, y, width, height]);
        canvas.pixels = Array(canvas.width * canvas.height).fill(null);
        const [a, b, c, d, e, f] = transform;
        for (let sy = 0; sy < height; sy++) for (let sx = 0; sx < width; sx++) {
          const dx = Math.floor(a * (x + sx + .5) + c * (y + sy + .5) + e);
          const dy = Math.floor(b * (x + sx + .5) + d * (y + sy + .5) + f);
          if (dx >= 0 && dx < canvas.width && dy >= 0 && dy < canvas.height)
            canvas.pixels[dy * canvas.width + dx] = source.pixels?.[sy * width + sx] ?? null;
        }
      },
      resetTransform() { transform = [1, 0, 0, 1, 0, 0]; operations.push(['reset', canvas]); },
    };
    canvas.getContext = type => { assert.equal(type, '2d'); return context; };
    canvases.push(canvas); return canvas;
  } };
  return { document, canvases, operations };
}
function host() {
  const rows = new Map(), calls = [], routes = [], canvas = canvasFixture();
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
    document: canvas.document, sessionStorage, SIGN_IN_CALIBRATION_KEY: "aerobeat.calibration.explicit-sign-in.v1", ACCOUNT_DELETION_NOTICE_KEY: "aerobeat.account.deletion-notice.v1", calibrationMetrics, isBodyMetricsProfile, isXrBodyMetrics,
    menu: { xr: { active: false, enter: () => Promise.resolve(), async end() { calls.push('xr-end'); this.active = false; } }, app: { xr: { session: null } }, context: { camera: {} }, rig: {} }, state: { mode: "menu" }, starting: false,
    round5Host: { active: true, update() {} }, saveAccountJson: (data) => downloads.push(data),
    stopMenuCamera() {}, refreshRound5() {}, gameplayMode: () => "flow", applyAthlete() {},
    showRound5(route) { routes.push(route); vertical.route = route; }, say(text) { notices.push(text); }, message: (e) => e.message, Date, JSON, Error });
  const names = ["nativeCalibrationIsCurrent", "hasSavedSetupCalibration", "clearSignInCalibrationDraft", "takeSignInCalibrationDraft", "stageSignInCalibrationDraft", "adoptSignInCalibrationDraft", "calibrationDisplayFrame", "onboardingView", "webcamView", "calibrationSource", "calibrationConfigurationKey", "beginCameraTracking", "continueCameraSetup", "beginCalibrationSetup", "persistCurrentBodyCalibration", "pollCalibrationSetup", "chooseCalibrationInput", "enterCalibrationVr", "releaseCalibrationVrEntry", "finishCalibrationSetup", "requestRecalibration", "cancelCalibrationSetup", "applyCalibrationAccount", "closeCalibrationForPlay", "dataAccountId", "updateAccountDataView", "downloadAccountData", "confirmAccountDeletion", "showAccountDeletionNotice", "deleteAccountData"];
  vm.runInContext(names.map(hook).join("\n"), context);
  return { ui, profile, calls, routes, game, auth, vertical, transient, notices, downloads, canvas, run: (code) => vm.runInContext(code, context),
    mountResults() {
      const routeActions = {};
      Object.assign(context, { ONBOARDING_V2_ROUTES: ['setup', 'setup-webcam', 'setup-vr'], overlays: null, kitHost: null,
        // These cases mount Results/Home/calibration only; no Preview preparation exists.
        clearPreviewPreparation() { assert.notEqual(vertical.route, 'preview'); },
        primaryView: () => ({}), resultsView: () => ({}),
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
test('preshell VR choice requests explicit native VR on the same gesture stack, then calibrates', async () => {
  const h = host();
  h.run('globalThis.entries = []; menu.xr.enter = mode => { entries.push(mode); return new Promise(resolve => { globalThis.finishEntry = () => { menu.xr.active = true; resolve(); }; }); }; chooseCalibrationInput("vr")');
  assert.equal(h.run('entries.length'), 1, 'native entry is invoked before the input-choice callback returns');
  assert.equal(h.run('entries[0]'), 'vr', 'normal setup never requests AR');
  assert.equal(h.calls.some(call => call?.source === 'xr'), false, 'permission alone is not native calibration');
  h.run('finishEntry()'); await flush();
  assert.equal(h.calls.filter(call => call?.source === 'xr').length, 1);
  assert.equal(h.ui.complete, false, 'actual tracking/measurement still required');
});
test('Back while native permission is pending prevents late calibration activation', async () => {
  const h = host();
  h.run('menu.xr.enter = () => new Promise(resolve => { globalThis.finishEntry = () => { menu.xr.active = true; resolve(); }; }); chooseCalibrationInput("vr")');
  await h.run('cancelCalibrationSetup()'); h.run('finishEntry()'); await flush();
  assert.equal(h.vertical.route, 'setup');
  assert.equal(h.calls.filter(call => call === 'xr-end').length, 1, 'Back ends pending setup-owned native entry');
  assert.equal(h.calls.some(call => call?.source === 'xr'), false);
});
test('Back ends setup-created XR but preserves a borrowed existing native session', async () => {
  const h = host();
  h.run('menu.xr.enter = async () => { menu.xr.active = true; menu.app.xr.session = {}; }; chooseCalibrationInput("vr")'); await flush();
  await h.run('cancelCalibrationSetup()');
  assert.equal(h.calls.filter(call => call === 'xr-end').length, 1);
  const borrowed = host(); borrowed.run('menu.xr.active = true; menu.app.xr.session = {}; chooseCalibrationInput("vr")'); await flush();
  await borrowed.run('cancelCalibrationSetup()');
  assert.equal(borrowed.calls.includes('xr-end'), false, 'recalibration must not end a session setup did not start');
});
test('integration suppresses native game VR controls and never mounts the standalone menu button', () => {
  const styles = [], root = { appendChild: style => styles.push(style) };
  vm.runInNewContext(`${hook('hideGameControls')}; hideGameControls()`, { game: { shadowRoot: root }, document: { createElement: () => ({ dataset: {} }) } });
  assert.match(styles[0].textContent, /\.vr-button\{display:none!important\}/);
  assert.doesNotMatch(source, /mountVrButton\(m\)/);
});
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
test("actual return keeps restored profile on entry until athlete confirms; framing recovery alone never skips", async () => {
  const h = host(); h.profile.setInputMode("webcam"); await h.profile.saveMeasured(envelope(), { calibrationMethod: "measured_t_pose" });
  h.vertical.route = "setup-webcam"; await h.run("beginCalibrationSetup()");
  assert.deepEqual(h.calls[0].profile, webcam);
  h.game.snapshot = { source: "webcam", status: "restored", fresh: true, tracking: true, calibrationId: "restored-1", measuredProfile: null };
  h.game.framing.fullBodyVisible = false; h.run("pollCalibrationSetup()");
  assert.equal(h.ui.status, "step back into frame"); assert.equal(h.run("webcamView().continueEnabled"), false);
  assert.equal(h.routes.includes("home"), false);
  h.game.framing.fullBodyVisible = true; h.ui.lastPoll = 0; h.run("pollCalibrationSetup()");
  for (let i = 0; i < 3; i++) { h.ui.lastPoll = 0; h.run('pollCalibrationSetup()'); }
  assert.equal(h.vertical.route, 'setup-webcam', 'saved/current/framed is not an athlete confirmation');
  assert.equal(h.run('webcamView().continueEnabled'), true); assert.equal(h.calls.length, 1);
  assert.deepEqual(h.profile.metrics(), envelope());
  h.run('continueCameraSetup()'); assert.equal(h.vertical.route, 'home', 'only the actual Continue action accepts saved calibration');
});
test('entry Recalibrate requests genuinely fresh native measurement without deleting saved geometry', async () => {
  const h = host(); h.profile.setInputMode('webcam'); await h.profile.saveMeasured(envelope(), { calibrationMethod: 'measured_t_pose' });
  h.vertical.route = 'setup-webcam'; await h.run('beginCalibrationSetup()');
  assert.deepEqual(h.calls[0].profile, webcam);
  h.game.snapshot = { source: 'webcam', status: 'restored', fresh: true, tracking: true, calibrationId: 'previous-native', measuredProfile: null };
  h.run('pollCalibrationSetup()'); h.run('requestRecalibration()'); await flush();
  assert.equal(h.calls.length, 2); assert.equal(h.calls[1].source, 'webcam');
  assert.equal(Object.hasOwn(h.calls[1], 'profile'), false, 'actual public request receives no saved profile for explicit redo');
  assert.equal(h.ui.complete, false); assert.equal(h.ui.returning, false); assert.equal(h.ui.recalibrating, true);
  assert.equal(h.vertical.route, 'setup-webcam'); assert.deepEqual(h.profile.metrics(), envelope(), 'old saved metrics remain until genuine measurement replacement');
  assert.notEqual(h.game.snapshot.fresh, true, 'Root did not manufacture fresh readiness');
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

test('actual frame publication mirrors native pixels and preserves exact version/dimensions with cache and replacement', () => {
  const h = host(), source = Object.freeze({ pixels: Object.freeze(['L1', 'M1', 'R1', 'L2', 'M2', 'R2']) });
  const feed = Object.freeze({ source, width: 3, height: 2, frameVersion: 47 });
  h.game.tracking.feed = feed;
  const frame = h.run('calibrationDisplayFrame(game.getBodyTrackingSnapshot().feed)');
  assert.ok(Object.isFrozen(frame)); assert.equal(frame.frameVersion, 47); assert.equal(frame.width, 3); assert.equal(frame.height, 2);
  assert.equal(frame.source.width, 3); assert.equal(frame.source.height, 2);
  assert.deepEqual(frame.source.pixels, ['R1', 'M1', 'L1', 'R2', 'M2', 'L2']);
  assert.deepEqual(h.canvas.operations, [
    ['transform', frame.source, -1, 0, 0, 1, 3, 0], ['draw', frame.source, source, 0, 0, 3, 2], ['reset', frame.source],
  ]);
  assert.deepEqual(source.pixels, ['L1', 'M1', 'R1', 'L2', 'M2', 'R2'], 'borrowed native source is untouched');
  h.game.tracking.feed = { ...feed };
  assert.equal(h.run('calibrationDisplayFrame(game.getBodyTrackingSnapshot().feed)'), frame);
  assert.equal(h.canvas.operations.length, 3, 'same source/version/size means no redraw or synthetic stamp');
  for (const next of [{ ...feed, frameVersion: 48 }, { ...feed, width: 2, height: 3, frameVersion: 48 },
    { ...feed, source: { pixels: ['newL', 'newM', 'newR', 'newL2', 'newM2', 'newR2'] }, frameVersion: 48 }]) {
    h.game.tracking.feed = next;
    const published = h.run('calibrationDisplayFrame(game.getBodyTrackingSnapshot().feed)');
    assert.notEqual(published, frame); assert.equal(published.source, frame.source, 'reuse only owned display canvas');
    assert.equal(published.frameVersion, next.frameVersion); assert.equal(published.width, next.width); assert.equal(published.height, next.height);
    assert.equal(published.source.width, next.width); assert.equal(published.source.height, next.height);
    assert.deepEqual(h.canvas.operations.at(-3), ['transform', published.source, -1, 0, 0, 1, next.width, 0]);
    assert.deepEqual(h.canvas.operations.at(-2), ['draw', published.source, next.source, 0, 0, next.width, next.height]);
    assert.deepEqual(h.canvas.operations.at(-1), ['reset', published.source]);
  }
  assert.deepEqual(frame.source.pixels, ['newR', 'newM', 'newL', 'newR2', 'newM2', 'newL2']);
  assert.equal(h.canvas.canvases.length, 1);
  const count = h.canvas.operations.length, cached = h.ui.displayFeed;
  h.game.tracking.feed = null;
  assert.equal(h.run('calibrationDisplayFrame(game.getBodyTrackingSnapshot().feed)'), null);
  assert.equal(h.canvas.operations.length, count); assert.equal(h.ui.displayFeed, cached, 'null publication does not mutate or destroy borrowed data');
  assert.equal(h.calls.length, 0); assert.equal(h.routes.length, 0);
});

test('actual webcam view forwards only published frames; feed/progress alone cannot grant native readiness or calibration', () => {
  const h = host(); h.ui.tracking = true;
  const feed = Object.freeze({ source: Object.freeze({ pixels: ['left', 'right'] }), width: 2, height: 1, frameVersion: 103 });
  h.game.tracking = { state: 'loading', error: null, feed, progress: { verified: true, receivedBytes: 7, totalBytes: 10 } };
  const before = structuredClone({ ui: h.ui, native: h.game.snapshot, metrics: h.profile.metrics() });
  const view = h.run('webcamView()');
  assert.equal(view.progress, .7); assert.equal(view.continueEnabled, false); assert.equal(view.tracking.state, 'loading');
  assert.equal(view.tracking.feed, h.ui.displayFeed.frame); assert.equal(view.tracking.feed.frameVersion, 103);
  const { displayFeed, ...unchangedUi } = h.ui;
  assert.deepEqual(unchangedUi, before.ui); assert.deepEqual(h.game.snapshot, before.native); assert.equal(h.profile.metrics(), before.metrics);
  h.game.tracking.progress = { verified: true, receivedBytes: 10, totalBytes: 10 };
  assert.equal(h.run('webcamView().progress'), 1); assert.equal(h.run('webcamView().continueEnabled'), false, 'completed bytes are not model readiness');
  h.game.tracking.progress.verified = false; assert.equal(h.run('webcamView().progress'), null);
  h.game.tracking.state = 'ready';
  assert.equal(h.run('webcamView().continueEnabled'), true, 'only the explicit native state supplies tracking readiness');
  h.game.tracking.error = 'Native tracking failure';
  assert.equal(h.run('webcamView().continueEnabled'), false); assert.equal(h.run('webcamView().tracking.state'), 'error');
  h.ui.tracking = false; h.ui.complete = false; h.ui.native = null;
  const calibration = h.run('webcamView()');
  assert.equal(calibration.frame, displayFeed.frame); assert.equal(calibration.continueEnabled, false); assert.equal(calibration.videoImage, null);
  h.game.tracking.feed = null;
  assert.equal(h.run('webcamView().frame'), null);
  h.ui.tracking = true; assert.equal(h.run('webcamView().tracking.feed'), null);
  assert.equal(h.ui.complete, false); assert.equal(h.profile.metrics(), null); assert.equal(h.calls.length, 0); assert.equal(h.routes.length, 0);
});

test('actual frame publication handles absent native feed and unavailable Canvas2D without manufacturing a frame', () => {
  const h = host();
  assert.equal(h.run('calibrationDisplayFrame(null)'), null); assert.equal(h.canvas.canvases.length, 0);
  h.run('document.createElement = () => ({width: 0, height: 0, getContext: () => null})');
  h.game.tracking.feed = { source: {}, width: 13, height: 7, frameVersion: 0 };
  assert.equal(h.run('calibrationDisplayFrame(game.getBodyTrackingSnapshot().feed)'), null);
  assert.equal(h.ui.displayFeed, undefined); assert.equal(h.ui.complete, false); assert.equal(h.calls.length, 0);
});

test('actual onboarding model restricts account ceremony to explicit post-Home account intent, never preshell or birthday editing', () => {
  const h = host();
  for (const explicitSignIn of [false, true]) for (const complete of [false, true]) {
    Object.assign(h.ui, { explicitSignIn, complete });
    for (const route of ['setup', 'setup-webcam', 'setup-vr']) {
      const model = h.run(`onboardingView(${JSON.stringify(route)}, {firstRun:true,accountCreation:true})`);
      assert.equal(model.accountCreation, false, `${route} explicit=${explicitSignIn} complete=${complete}`);
    }
  }
  h.ui.complete = true;
  for (const route of ['birthday', 'handle', 'rights']) {
    h.ui.explicitSignIn = false; assert.equal(h.run(`onboardingView('${route}').accountCreation`), false);
    h.ui.explicitSignIn = true; assert.equal(h.run(`onboardingView('${route}').accountCreation`), true);
  }
  assert.equal(h.run('onboardingView("birthday", {editing:true,accountCreation:true,month:4,day:null,year:2000}).accountCreation'), false);
  assert.equal(h.run('onboardingView("birthday", {editing:true}).firstRun'), false);
  assert.equal(h.run('onboardingView("home", {accountCreation:true}).accountCreation'), false);
  Object.assign(h.ui, { returning: true, recalibrating: true });
  const restored = h.run('onboardingView("setup-webcam", {firstRun:true})');
  assert.equal(restored.accountCreation, false); assert.equal(restored.firstRun, false); assert.equal(restored.returning, true); assert.equal(restored.recalibrating, true);
});

const adultAccount = id => ({ athleteId: id, ageRequired: false, friends: { ageBand: 'adult' } });
const rights = h => h.vertical.account.dataRights;
test('actual delete warning is explanation, not failure; pending/failure/finally preserve guarded retry', async () => {
  const h = host(), athlete = adultAccount('adult'); h.auth.athlete = athlete; h.vertical.route = 'account';
  await h.profile.saveMeasured(envelope(), { calibrationMethod: 'measured_t_pose' });
  h.run('confirmAccountDeletion()');
  assert.match(rights(h).explanation[0].text, /cannot be undone/); assert.equal(rights(h).status, null);
  assert.equal(rights(h).confirm.available, true); assert.equal(rights(h).confirm.disabled, false);
  assert.equal(rights(h).done.id, 'delete-cancel'); assert.equal(rights(h).done.label, 'Keep my account');
  let fail, requests = 0;
  h.auth.api.request = () => { requests++; return new Promise((_resolve, reject) => { fail = reject; }); };
  const pending = h.run('deleteAccountData()');
  assert.equal(h.vertical.accountBusy, true); assert.equal(rights(h).confirm.disabled, true); assert.equal(rights(h).done.disabled, true);
  await h.run('deleteAccountData()'); h.run('confirmAccountDeletion()'); await h.run('downloadAccountData()'); assert.equal(requests, 1, 'busy blocks all duplicate account requests');
  fail(new Error('genuine service failure fixture')); await pending;
  assert.equal(h.vertical.accountBusy, false); assert.equal(h.vertical.account.saving, false);
  assert.equal(h.auth.athlete, athlete); assert.deepEqual(h.profile.metrics(), envelope()); assert.equal(h.calls.includes('sign-out'), false);
  assert.match(rights(h).explanation[0].text, /cannot be undone/); assert.match(rights(h).status.text, /genuine service failure fixture/);
  assert.equal(rights(h).status.tone, 'error'); assert.equal(rights(h).confirm.available, true); assert.equal(rights(h).confirm.disabled, false); assert.equal(rights(h).done.disabled, false);
  h.auth.api.request = async () => { requests++; return { status: 200, body: { deleted: true } }; };
  await h.run('deleteAccountData()'); assert.equal(requests, 2); assert.equal(h.auth.athlete, null); assert.equal(h.vertical.account, null); assert.equal(h.vertical.accountBusy, false);
});

test('actual download error offers retry only after finally, then successful JSON clears failure and uses honest completion copy', async () => {
  const h = host(); h.auth.athlete = adultAccount('adult'); h.vertical.route = 'account';
  let fail, requests = 0;
  h.auth.api.request = () => { requests++; return new Promise((_resolve, reject) => { fail = reject; }); };
  const pending = h.run('downloadAccountData()');
  assert.equal(rights(h).status, null); assert.equal(rights(h).confirm, null); assert.equal(rights(h).done.disabled, true);
  assert.match(rights(h).explanation[0].text, /Download your account information/);
  await h.run('downloadAccountData()'); assert.equal(requests, 1);
  fail(new Error('export unavailable')); await pending;
  assert.equal(h.vertical.accountBusy, false); assert.equal(h.vertical.account.saving, false); assert.match(rights(h).status.text, /export unavailable/);
  assert.equal(rights(h).done.id, 'download-data'); assert.equal(rights(h).done.label, 'Try again'); assert.equal(rights(h).done.disabled, false);
  const exported = { schemaVersion: 1, account: { athleteId: 'adult' }, files: [] };
  h.auth.api.request = async () => { requests++; return { status: 200, body: exported }; };
  await h.run('downloadAccountData()');
  assert.equal(requests, 2); assert.deepEqual(h.downloads, [exported]); assert.equal(rights(h).status, null);
  assert.equal(rights(h).done.id, 'data-done'); assert.equal(rights(h).done.label, 'Done'); assert.equal(rights(h).done.disabled, false);
  assert.match(rights(h).explanation[0].text, /export was requested.*expire in one hour/);
});

test('actual account data actions reject wrong identity, unconfirmed deletion and off-route delete; stale responses do not overwrite next identity', async () => {
  const h = host(); h.auth.athlete = adultAccount('first'); h.vertical.route = 'account';
  let requests = 0; h.auth.api.request = async () => { requests++; throw new Error('must not be called'); };
  await h.run('deleteAccountData()'); assert.equal(requests, 0);
  h.run('confirmAccountDeletion()'); h.vertical.route = 'home'; await h.run('deleteAccountData()'); assert.equal(requests, 0);
  h.vertical.route = 'account'; h.auth.athlete = adultAccount('second'); h.run('updateAccountDataView({})');
  assert.equal(rights(h).confirm.available, false); await h.run('deleteAccountData()'); assert.equal(requests, 0);
  for (const operation of ['deleteAccountData', 'downloadAccountData']) for (const outcome of ['success', 'error']) {
    const pendingHost = host(); pendingHost.auth.athlete = adultAccount('first'); pendingHost.vertical.route = 'account';
    pendingHost.run('confirmAccountDeletion()');
    let finish, reject;
    pendingHost.auth.api.request = () => new Promise((resolve, fail) => { finish = resolve; reject = fail; });
    const pending = pendingHost.run(`${operation}()`);
    pendingHost.auth.athlete = adultAccount('second');
    const nextView = { signedIn: true, handle: 'Second#1234' }; pendingHost.vertical.account = nextView;
    if (outcome === 'error') reject(new Error('late prior-identity failure'));
    else finish(operation === 'deleteAccountData' ? { status: 200, body: { deleted: true } } : { status: 200, body: { schemaVersion: 1, account: { athleteId: 'first' } } });
    await pending;
    assert.equal(pendingHost.vertical.account, nextView); assert.equal(pendingHost.auth.athlete.athleteId, 'second'); assert.equal(pendingHost.vertical.accountBusy, false);
    assert.equal(pendingHost.downloads.length, 0); assert.equal(pendingHost.calls.includes('sign-out'), false); assert.equal(pendingHost.notices.length, 0);
  }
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
