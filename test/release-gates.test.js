// @ts-check
// Pure helpers of scripts/release/gates.mjs and perf-release.mjs (Beads aerobeat-web-assembly-otnf.4, .5).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fixtureFor, keyLines, parseArgs, parseGoldens, pinStatus, planGates, playlistGroups, renderReport } from "../scripts/release/gates.mjs";
import { intervals, judge, percentiles, shortestMap } from "../scripts/release/perf-release.mjs";

const fixtures = JSON.parse(readFileSync(new URL("../releases/fixtures.json", import.meta.url), "utf8"));

test("parseArgs: groups, public mode drops checks/build, unknown group rejected", () => {
  const local = parseArgs(["--version=0.1.0", "--skip=perf"]);
  assert.deepEqual(local.only, ["checks", "build", "e2e"]);
  const pub = parseArgs(["--version=0.1.0", "--url=https://x.test/review/integration"]);
  assert.equal(pub.url, "https://x.test/review/integration/");
  assert.deepEqual(pub.only, ["e2e", "perf"]);
  assert.throws(() => parseArgs(["--version=0.1.0", "--only=nope"]), /unknown group/u);
  assert.throws(() => parseArgs([]), /--version/u);
  assert.equal(parseArgs(["--version=1", "--e2e-journeys=home,vr", "--dry-run"]).journeys, "home,vr");
});

test("playlistGroups: fixture maps grouped by modes/full", () => {
  const groups = playlistGroups(fixtures.maps);
  assert.deepEqual(groups.map((g) => [g.name, g.maps, g.modes, g.full]), [
    ["short", ["238a"], ["flow", "boxing"], true],
    ["api-song", ["2144"], ["flow", "boxing"], false],
    ["long", ["16894"], ["flow"], true]
  ]);
});

test("fixtureFor finds the suite's fixture", () => {
  assert.equal(fixtureFor(fixtures, "vr-visual-test")?.mapId, "1dcf4");
  assert.equal(fixtureFor(fixtures, "integration-api", "guestSong")?.mapId, "5aa2");
  assert.equal(fixtureFor(fixtures, "integration-api", "song")?.mapId, "2144");
});

test("pinStatus: drift fails", () => {
  const f = fixtures.maps[0];
  assert.equal(pinStatus(f, { versions: [{ hash: f.versionHash }] }).pass, true);
  const drift = pinStatus(f, { versions: [{ hash: "abc" }] });
  assert.equal(drift.pass, false);
  assert.match(drift.line, /fixture drifted/u);
  assert.equal(pinStatus(f, null).pass, false);
  const ok = pinStatus(f, { versions: [{ hash: f.versionHash, downloadURL: "https://r2cdn.beatsaver.com/x.zip" }] }, 206);
  assert.equal(ok.pass, true);
  const csp = pinStatus(f, { versions: [{ hash: f.versionHash, downloadURL: "https://evil.example/x.zip" }] }, 200);
  assert.equal(csp.pass, false);
  assert.match(csp.line, /not in the page CSP connect-src/u);
  const gone = pinStatus(f, { versions: [{ hash: f.versionHash, downloadURL: "https://cdn/x.zip" }] }, 404);
  assert.equal(gone.pass, false);
  assert.match(gone.line, /not downloadable.*404/u);
});

test("parseGoldens reads suite and theme-review golden lines", () => {
  const log = [
    "PASS golden home-frutiger-aqua :: 1.25% differ (10/800, strict) vs design/x.png",
    "FAIL golden vr-home :: 7.50% differ (1/2, loose)",
    "PASS golden results-flat :: new candidate written (strict); nothing to compare yet",
    "OK   golden aqua-home: 0.40% pixels differ (<= 5%), diff goldens/diff/aqua-home.png",
    "PASS other step"
  ].join("\n");
  assert.deepEqual(parseGoldens(log).map((g) => [g.state, g.pass, g.ratio, g.status]), [
    ["home-frutiger-aqua", true, 1.25, "compared"],
    ["vr-home", false, 7.5, "compared"],
    ["results-flat", true, null, "candidate"],
    ["aqua-home", true, 0.4, "compared"]
  ]);
});

test("keyLines keeps oracle and failures", () => {
  const lines = keyLines("PASS a\nFAIL b :: why\nnoise\nORACLE x PASS (1/1)\n");
  assert.deepEqual(lines, ["FAIL b :: why", "ORACLE x PASS (1/1)"]);
});

test("planGates: local order, journeys passthrough, --gates filter", () => {
  const opts = parseArgs(["--version=0.1.0", "--repo=/tmp/cand", "--e2e-journeys=home", "--gates=build,integration,perf"]);
  const ctx = { opts, fixtures, buildDir: "/tmp/b", designBase: "http://127.0.0.1:1/review/", reportDir: "/tmp/r", token: false };
  const gates = planGates(ctx);
  assert.deepEqual(gates.map((g) => g.name), ["build", "integration", "perf"]);
  assert.deepEqual(gates[1].args, ["node", "scripts/e2e-integration.mjs", "--local", "--journey=home"]);
  assert.equal(gates[1].cwd, "/tmp/cand");
  const all = planGates({ ...ctx, opts: parseArgs(["--version=0.1.0", "--repo=/tmp/cand"]) }).map((g) => g.name);
  assert.deepEqual(all, ["check", "test-unit", "tuple-verify", "build", "fixtures-pinned", "integration", "beatsaver-search-pending-play", "beatsaver-search-backend-error", "integration-api", "integration-api-song", "vr-visual-test", "athlete-adaptive", "athlete-struggle", "athlete-adaptive-webcam", "playlist-review-short", "playlist-review-api-song", "playlist-review-long", "playlist-review-daily", "theme-review", "perf"]);
});

test("RC Search cases are required, missing live fixtures fail without spawning, exact runner commands retain real pending/error modes", async () => {
  const names = ['AEROBEAT_RC_COLD_MAP', 'AEROBEAT_RC_FAILED_MAP', 'AEROBEAT_RC_FAILED_QUERY', 'AEROBEAT_RC_BUILT_URL', 'AEROBEAT_WORKOUT_ACCOUNT_TOKEN', 'AEROBEAT_E2E_BROWSER_WS'];
  const saved = new Map(names.map(name => [name, process.env[name]]));
  const ctx = { opts: parseArgs(['--version=0.1.0', '--repo=/tmp/cand']), fixtures, buildDir: '/tmp/b', designBase: 'http://127.0.0.1:1/', reportDir: '/tmp/r', token: false };
  const cases = () => planGates(ctx).filter(gate => gate.name.startsWith('beatsaver-search-'));
  try {
    for (const name of names) delete process.env[name];
    assert.equal(cases().length, 2);
    for (const gate of cases()) {
      assert.equal(gate.required, true); assert.equal(gate.group, 'e2e');
      assert.equal((await gate.applies(ctx)).status, 'fail');
      assert.equal(gate.script, 'scripts/e2e-integration.mjs');
    }
    Object.assign(process.env, { AEROBEAT_RC_COLD_MAP: 'C01D', AEROBEAT_RC_FAILED_MAP: 'FA11', AEROBEAT_RC_FAILED_QUERY: 'actual failed fixture' });
    for (const gate of cases()) assert.match((await gate.applies(ctx)).reason, /explicit candidate built URL/);
    process.env.AEROBEAT_RC_BUILT_URL = 'https://synthetic.invalid/integration.html';
    for (const gate of cases()) assert.match((await gate.applies(ctx)).reason, /owned browser WS/);
    Object.assign(process.env, { AEROBEAT_WORKOUT_ACCOUNT_TOKEN: 'synthetic-not-a-credential', AEROBEAT_E2E_BROWSER_WS: 'ws://synthetic.invalid' });
    const [cold, failed] = cases();
    assert.equal(await cold.applies(ctx), null); assert.equal(await failed.applies(ctx), null);
    for (const gate of [cold, failed]) {
      assert.equal(gate.args[2], 'https://synthetic.invalid/integration.html');
      assert.ok(!gate.args.includes('--local')); assert.equal(gate.port, undefined);
      assert.ok(gate.args.includes('--journey=workout-entitlements'));
      assert.ok(gate.args.includes('--workout-account-cleared'));
      assert.ok(gate.args.includes('--round5-mode=flat'));
    }
    assert.ok(cold.args.includes('--beatsaver-search=Linkin Park')); assert.ok(cold.args.includes('--beatsaver-map=C01D'));
    assert.ok(!cold.args.includes('--beatsaver-expect-error'));
    assert.ok(failed.args.includes('--beatsaver-search=actual failed fixture')); assert.ok(failed.args.includes('--beatsaver-map=FA11'));
    assert.ok(failed.args.includes('--beatsaver-expect-error'));
    ctx.buildFailed = true; assert.equal((await cold.applies(ctx)).reason, 'build failed');
  } finally {
    for (const [name, value] of saved) { if (value === undefined) delete process.env[name]; else process.env[name] = value; }
  }
});

test("renderReport lists every gate with its status", () => {
  const md = renderReport({ version: "0.1.0", mode: "local", repo: "/c", commit: "abc", url: null, groups: ["e2e"], started: "s", finished: "f", pass: false, perf: null,
    gates: [{ name: "integration", group: "e2e", required: true, status: "fail", durationSec: 3, command: "node x", log: "/l", keyLines: ["ORACLE integration-e2e FAIL"], reason: "", goldens: [{ state: "home", pass: true, ratio: 1, status: "compared", detail: "" }] },
      { name: "vr-visual-test", group: "e2e", required: true, status: "n/a", durationSec: 0, command: "", log: null, keyLines: [], reason: "no page", goldens: [] }] });
  assert.match(md, /# Release gates 0\.1\.0 \(local\): FAIL/u);
  assert.match(md, /\| integration \| e2e \| yes \| FAIL \| 3 \| ORACLE integration-e2e FAIL \|/u);
  assert.match(md, /\| vr-visual-test \| e2e \| yes \| N\/A \| 0 \| no page \|/u);
  assert.match(md, /\| integration \| home \| compared \| 1 \| yes \|/u);
});

test("perf helpers: percentiles, intervals, shortest map", () => {
  assert.deepEqual(intervals([0, 10, 25]), [10, 15]);
  const p = percentiles(Array.from({ length: 100 }, (_, i) => i + 1));
  assert.deepEqual([p.n, p.p50, p.p95, p.p99], [100, 51, 96, 100]);
  assert.equal(percentiles([]).p95, null);
  assert.equal(shortestMap(fixtures).mapId, "1dcf4");
});

test("perf judge: ceilings, 20% regression, no baseline, unmeasured", () => {
  const metrics = { loadMs: 20000, menuFrameP95Ms: 30, playFrameP95Ms: 40, heapMenuMB: 300, heapAfterRunMB: 400 };
  assert.equal(judge(metrics, {}).pass, true);
  assert.match(judge(metrics, {}).rows[0].note, /no baseline/u);
  const base = { baseline: { version: "0.1.0", date: "d", metrics: { ...metrics, playFrameP95Ms: 30 } } };
  const r = judge(metrics, base);
  assert.equal(r.pass, false);
  assert.match(r.rows.find((x) => x.metric === "playFrameP95Ms")?.note ?? "", /33% worse/u);
  assert.equal(judge({ ...metrics, playFrameP95Ms: 35 }, base).pass, true);
  assert.equal(judge({ ...metrics, heapAfterRunMB: 1600 }, {}).pass, false);
  assert.equal(judge({ ...metrics, playFrameP95Ms: null }, {}).pass, false);
});
