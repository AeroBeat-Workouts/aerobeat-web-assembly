// @ts-check
// Pure helpers of scripts/release/gates.mjs and perf-release.mjs (Beads aerobeat-web-assembly-otnf.4, .5).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fixtureFor, keyLines, parseArgs, parseGoldens, pinStatus, planGates, playlistGroups, renderReport } from "../scripts/release/gates.mjs";
import { intervals, judge, judgePaired, pairedLoadAllowed, percentiles, requestIdentity, requestTimings, resourceTiming, samePerfTarget, scriptingTiming, shortestMap } from "../scripts/release/perf-release.mjs";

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

test("paired CLI: requires explicit stable target from 0.1.3; leaves frozen 0.1.2 raw mode", () => {
  assert.equal(pairedLoadAllowed("0.1.2"), false);
  for (const version of ["0.1.3", "0.1.10", "0.2.0", "1.0.0"]) assert.equal(pairedLoadAllowed(version), true);
  assert.throws(() => parseArgs(["--version=0.1.3", "--only=perf", "--perf-stable="]), /requires --perf-stable/u);
  assert.throws(() => parseArgs(["--version=0.1.2", "--perf-stable=/stable"]), /only from version 0.1.3/u);
  assert.throws(() => parseArgs(["--version=0.1.3", "--perf-stable=/stable", "--write-baseline"]), /never writes/u);
  assert.equal(parseArgs(["--version=0.1.3", "--only=checks"]).perfStable, null);
  const ctx = { fixtures, buildDir: "/tmp/candidate", designBase: "http://127.0.0.1:1/review/", reportDir: "/tmp/report", token: false,
    opts: parseArgs(["--version=0.1.3", "--only=perf", "--url=https://candidate.test/", "--perf-stable=https://stable.test/"]) };
  const paired = planGates(ctx)[0].args ?? [];
  assert.ok(paired.includes("--paired-stable=https://stable.test/"));
  assert.ok(paired.includes("--version=0.1.3"));
  assert.ok(paired.includes("--build=https://candidate.test/"));
  const legacy = planGates({ ...ctx, opts: parseArgs(["--version=0.1.2", "--only=perf", "--url=https://candidate.test/"]) })[0].args ?? [];
  assert.ok(!legacy.some((arg) => arg.startsWith("--paired-stable=") || arg.startsWith("--version=")));
});

test("paired publisher invocation: explicit environment fallback, CLI precedence and legacy isolation", () => {
  const previous = process.env.AEROBEAT_PERF_STABLE;
  try {
    delete process.env.AEROBEAT_PERF_STABLE;
    assert.throws(() => parseArgs(["--version=0.1.3", "--url=https://candidate.test/"]), /requires --perf-stable/u);
    process.env.AEROBEAT_PERF_STABLE = "https://site.test/releases/0.1.2/";
    const opts = parseArgs(["--version=0.1.3", "--url=https://site.test/"]); // Existing publisher passes only these flags.
    assert.equal(opts.perfStable, process.env.AEROBEAT_PERF_STABLE);
    const perf = planGates({ opts, fixtures, buildDir: "/tmp/candidate", designBase: "http://127.0.0.1:1/review/", reportDir: "/tmp/report", token: false }).find((g) => g.name === "perf");
    assert.ok(perf?.args?.includes("--paired-stable=https://site.test/releases/0.1.2/"));
    assert.equal(parseArgs(["--version=0.1.3", "--url=https://site.test/", "--perf-stable=/explicit-stable"]).perfStable, "/explicit-stable");
    assert.equal(parseArgs(["--version=0.1.2", "--url=https://site.test/"]).perfStable, null);
    assert.equal(parseArgs(["--version=0.1.3", "--only=checks"]).perfStable, null);
    process.env.AEROBEAT_PERF_STABLE = "https://SITE.test:443/?cache=1#menu";
    assert.throws(() => parseArgs(["--version=0.1.3", "--url=https://site.test/"]), /distinct targets/u);
  } finally {
    if (previous === undefined) delete process.env.AEROBEAT_PERF_STABLE;
    else process.env.AEROBEAT_PERF_STABLE = previous;
  }
});

test("paired target comparison: cheap URL/path normalization, no identity fetch", () => {
  assert.equal(samePerfTarget("https://SITE.test:443/review/latest/?cache=1#menu", "https://site.test/review/latest"), true);
  assert.equal(samePerfTarget("/tmp/stable/../candidate/", "/tmp/candidate"), true);
  assert.equal(samePerfTarget("https://site.test/", "https://site.test/releases/0.1.2/"), false);
  assert.equal(samePerfTarget("https://site.test/releases/0.1.3/", "https://site.test/releases/0.1.2/"), false);
});

test("paired CLI setup: rejects legacy release, self-comparison and baseline writes before browser/network", () => {
  const runner = new URL("../scripts/release/perf-release.mjs", import.meta.url).pathname;
  for (const [args, message] of [
    [["--version=0.1.2", "--build=/candidate", "--paired-stable=/stable"], /version >=0.1.3/u],
    [["--version=0.1.3", "--build=/same", "--paired-stable=/same"], /distinct targets/u],
    [["--version=0.1.3", "--build=https://site.test/review/", "--paired-stable=https://SITE.test:443/review?cache=1#menu"], /distinct targets/u],
    [["--version=0.1.3", "--build=/candidate", "--paired-stable=/stable", "--write-baseline"], /never writes/u]
  ]) {
    const result = spawnSync(process.execPath, [runner, .../** @type {string[]} */ (args)], { encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /** @type {RegExp} */ (message));
  }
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
  assert.deepEqual(all, ["check", "test-unit", "tuple-verify", "build", "fixtures-pinned", "integration", "integration-api", "integration-api-song", "vr-visual-test", "athlete-adaptive", "athlete-struggle", "athlete-adaptive-webcam", "playlist-review-short", "playlist-review-api-song", "playlist-review-long", "playlist-review-daily", "theme-review", "perf"]);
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

test("paired report: headline uses aggregate oracle while retaining raw load-only failures", () => {
  const md = renderReport({ version: "0.1.3", mode: "public", repo: "/c", commit: "abc", url: null, groups: ["perf"], started: "s", finished: "f", pass: true, perf: null,
    gates: [{ name: "perf", group: "perf", required: true, status: "pass", durationSec: 3, command: "node x", log: "/l", reason: "", goldens: [],
      keyLines: ["ORACLE perf-release FAIL (historical load)", "ORACLE perf-release-paired PASS (3+3)"] }] });
  assert.match(md, /\| perf \| perf \| yes \| PASS \| 3 \| ORACLE perf-release-paired PASS/u);
  assert.ok(md.includes("ORACLE perf-release FAIL (historical load)"));
});

test("perf helpers: percentiles, intervals, shortest map", () => {
  assert.deepEqual(intervals([0, 10, 25]), [10, 15]);
  const p = percentiles(Array.from({ length: 100 }, (_, i) => i + 1));
  assert.deepEqual([p.n, p.p50, p.p95, p.p99], [100, 51, 96, 100]);
  assert.equal(percentiles([]).p95, null);
  assert.equal(shortestMap(fixtures).mapId, "1dcf4");
});

test("perf diagnostics: identities omit credentials, queries, dynamic paths and payload URLs", () => {
  assert.deepEqual(requestIdentity("https://user:SECRET@site.test/releases/0.1.2/assets/integration-abc.js?token=SECRET#SECRET"),
    { origin: "https://site.test", path: "/assets/integration-abc.js" });
  for (const raw of ["https://api.test/v1/users/SECRET?code=SECRET", "https://site.test/auth/callback/SECRET", "https://site.test/SECRET.json"]) {
    assert.equal(requestIdentity(raw).path, null);
    assert.ok(!JSON.stringify(requestIdentity(raw)).includes("SECRET"));
  }
  for (const raw of ["blob:https://site.test/SECRET", "data:text/plain,SECRET", "not a url SECRET"]) {
    assert.deepEqual(requestIdentity(raw), { origin: null, path: null });
  }
  assert.deepEqual(requestIdentity("https://site.test/?code=SECRET"), { origin: "https://site.test", path: "/" });
});

test("perf diagnostics: finished requests retain safe cache, response and total timing only", () => {
  const n = requestTimings();
  n.started({ requestId: "SECRET", timestamp: 10, request: { url: "https://site.test/assets/app-a.js?token=SECRET" } });
  n.cached({ requestId: "SECRET" });
  n.response({ requestId: "SECRET", timestamp: 10.12, response: { status: 200, fromDiskCache: true, fromServiceWorker: true } });
  n.finished({ requestId: "SECRET", timestamp: 10.25, encodedDataLength: 123 });
  assert.deepEqual(n.requests, [{ origin: "https://site.test", path: "/assets/app-a.js", startMs: 0, responseMs: 120,
    durationMs: 250, status: 200, encodedBytes: 123, servedFromCache: true, fromDiskCache: true, fromServiceWorker: true, cacheHeaders: {}, mimeType: null, networkTiming: null, outcome: "finished" }]);
  assert.ok(!JSON.stringify(n.requests).includes("SECRET"));
  // Late/unmatched events cannot change the completed row.
  n.failed({ requestId: "SECRET", timestamp: 11 });
  n.cached({ requestId: "unknown" });
  assert.equal(n.requests[0].outcome, "finished");
});

test("perf diagnostics: only bounded scalar cache headers survive mixed-case lookup", () => {
  const n = requestTimings();
  n.started({ requestId: "r", timestamp: 1, request: { url: "https://site.test/assets/app.js" } });
  n.response({ requestId: "r", timestamp: 1.1, response: { status: 200, headers: {
    "CaChE-CoNtRoL": "public, max-age=31536000, immutable", AGE: 42,
    "X-Cache": "RefreshHit from cloudfront", "CF-Cache-Status": "REVALIDATED",
    "Set-Cookie": "SECRET", Authorization: "Bearer SECRET", "X-Private": "SECRET", Location: "https://site.test/?token=SECRET"
  } } });
  assert.deepEqual(n.requests[0].cacheHeaders, { "cache-control": "public, max-age=31536000, immutable", age: "42",
    "x-cache": "RefreshHit from cloudfront", "cf-cache-status": "REVALIDATED" });
  assert.ok(!JSON.stringify(n.requests).includes("SECRET"));
  n.response({ requestId: "r", timestamp: 1.2, response: { status: 200, headers: {
    "cache-control": "a".repeat(250), age: "not-seconds", "x-cache": ["SECRET"], "cf-cache-status": "HIT\nSECRET"
  } } });
  assert.deepEqual(n.requests[0].cacheHeaders, { "cache-control": "a".repeat(200) });
});

test("perf diagnostics: Chrome response timing keeps only finite available phase numbers", () => {
  assert.equal(resourceTiming(), null);
  assert.deepEqual(resourceTiming({}), { requestTimeMs: null, dnsStart: null, dnsEnd: null, connectStart: null, connectEnd: null,
    sendStart: null, sendEnd: null, receiveHeadersStart: null, receiveHeadersEnd: null });
  const timing = { requestTime: 12.345, dnsStart: -1, dnsEnd: -1, connectStart: 0, connectEnd: 1.25,
    sendStart: 1.5, sendEnd: 2, receiveHeadersStart: 33.3, receiveHeadersEnd: 34.5, extra: "SECRET" };
  assert.deepEqual(resourceTiming(timing), { requestTimeMs: 12345, dnsStart: null, dnsEnd: null, connectStart: 0, connectEnd: 1.25,
    sendStart: 1.5, sendEnd: 2, receiveHeadersStart: 33.3, receiveHeadersEnd: 34.5 });
  const invalid = resourceTiming({ requestTime: -1, dnsStart: NaN, dnsEnd: Infinity, connectStart: -Infinity, sendStart: -2 });
  assert.ok(invalid && Object.values(invalid).every((value) => value === null));
});

test("perf diagnostics: existing response events supply bounded MIME and network timing without rewriting elapsed times", () => {
  const n = requestTimings();
  n.started({ requestId: "r", timestamp: 10, request: { url: "https://site.test/unidentified" } });
  n.response({ requestId: "r", timestamp: 13.36, response: { status: 200, mimeType: "application/wasm",
    timing: { requestTime: 10, sendStart: 1, sendEnd: 2, receiveHeadersStart: 5, receiveHeadersEnd: 6 } } });
  n.finished({ requestId: "r", timestamp: 13.35, encodedDataLength: 100 });
  assert.equal(n.requests[0].path, null);
  assert.equal(n.requests[0].mimeType, "application/wasm");
  assert.equal(n.requests[0].networkTiming?.requestTimeMs, 10000);
  assert.equal(n.requests[0].networkTiming?.receiveHeadersEnd, 6);
  assert.equal(n.requests[0].responseMs, 3360);
  assert.equal(n.requests[0].durationMs, 3350);
  for (const mimeType of ["text/html; token=SECRET", "text/" + "a".repeat(100), "text/html\nSECRET"]) {
    n.started({ requestId: "m", timestamp: 14, request: { url: "https://site.test/" } });
    n.response({ requestId: "m", timestamp: 15, response: { status: 200, mimeType } });
    assert.equal(n.requests.at(-1)?.mimeType, null);
  }
});

test("perf diagnostics: redirect hops, failures, cancellation and pending requests stay distinct", () => {
  const n = requestTimings();
  n.started({ requestId: "r", timestamp: 2, request: { url: "https://site.test/" } });
  n.started({ requestId: "r", timestamp: 2.1, request: { url: "https://site.test/review/" }, redirectResponse: { status: 302 } });
  n.finished({ requestId: "r", timestamp: 2.3, encodedDataLength: 0 });
  n.started({ requestId: "f", timestamp: 3, request: { url: "https://api.test/v1/me" } });
  n.failed({ requestId: "f", timestamp: 3.5 });
  n.started({ requestId: "c", timestamp: 4, request: { url: "https://api.test/v1/me" } });
  n.failed({ requestId: "c", timestamp: 4.2, canceled: true });
  n.started({ requestId: "p", timestamp: 5, request: { url: "https://api.test/v1/me" } });
  assert.deepEqual(n.requests.map((r) => [r.startMs, r.durationMs, r.outcome]),
    [[0, 100, "redirect"], [100, 200, "finished"], [1000, 500, "failed"], [2000, 200, "canceled"], [3000, null, "pending"]]);
  assert.equal(n.requests[0].status, 302);
  assert.equal(n.requests[2].encodedBytes, null);
});

test("perf diagnostics: scripting/task snapshots use existing cumulative CDP metrics in milliseconds", () => {
  assert.deepEqual(scriptingTiming([{ name: "Timestamp", value: 10 }, { name: "ScriptDuration", value: 0.25 },
    { name: "TaskDuration", value: 0.8 }, { name: "JSHeapUsedSize", value: 123 }]),
  { timestampMs: 10000, scriptDurationMs: 250, taskDurationMs: 800 });
  assert.deepEqual(scriptingTiming([]), { timestampMs: null, scriptDurationMs: null, taskDurationMs: null });
  assert.equal(scriptingTiming([{ name: "TaskDuration", value: NaN }]).taskDurationMs, null);
});

/** Pure verdict fixtures, not installed or browser acceptance. @param {number | null} loadMs */
function perfObservation(loadMs) {
  const metrics = { loadMs, menuFrameP95Ms: 30, playFrameP95Ms: 40, heapMenuMB: 300, heapAfterRunMB: 400 };
  const verdict = judge(metrics, { baseline: { version: "historical", date: "d", metrics: { ...metrics, loadMs: 1000 } } });
  return { code: verdict.pass ? 0 : 1, result: { metrics, verdict, errors: /** @type {string[]} */ ([]) } };
}

test("paired load: exact median-of-three and 20% boundary, not best-run selection", () => {
  const stable = [3000, 1000, 2000].map(perfObservation);
  const candidate = [2400, 100, 2500].map(perfObservation);
  const verdict = judgePaired(stable, candidate);
  assert.equal(verdict.stableMedianMs, 2000);
  assert.equal(verdict.candidateMedianMs, 2400);
  assert.equal(verdict.pass, true); // Historical load-only FAILs do not defeat the approved comparison.
  assert.equal(judgePaired(stable, [2401, 2401, 2401].map(perfObservation)).pass, false);
  assert.equal(judgePaired(stable, [100, 5000, 5001].map(perfObservation)).pass, false);
});

test("paired load: EACH stable/candidate observation must be <=60000ms, not just the median", () => {
  const stable = [50000, 50000, 50000].map(perfObservation);
  assert.equal(judgePaired(stable, [60000, 60000, 60000].map(perfObservation)).pass, true);
  assert.equal(judgePaired(stable, [60001, 60001, 60001].map(perfObservation)).pass, false);
  // A single over-ceiling observation invalidates either group even when both medians pass.
  assert.equal(judgePaired(stable, [1000, 1000, 60001].map(perfObservation)).pass, false);
  assert.equal(judgePaired([1000, 1000, 60001].map(perfObservation), [1000, 1000, 1000].map(perfObservation)).pass, false);
});

test("paired load: missing, nonfinite, failed process and page-error observations never pass", () => {
  const stable = [2000, 2000, 2000].map(perfObservation);
  for (const load of [null, NaN, Infinity, -1, 0]) {
    assert.equal(judgePaired(stable, [perfObservation(2000), perfObservation(load), perfObservation(2000)]).pass, false);
  }
  assert.equal(judgePaired(stable, stable.slice(1)).pass, false);
  assert.equal(judgePaired([...stable, perfObservation(2000)], stable).pass, false);
  for (const code of [null, 2, 137]) {
    assert.equal(judgePaired(stable, [stable[0], { code, result: stable[1].result }, stable[2]]).pass, false);
  }
  assert.equal(judgePaired(stable, [stable[0], { code: 1, result: null }, stable[2]]).pass, false);
  const error = perfObservation(2000); error.result.errors.push("page failed");
  assert.equal(judgePaired(stable, [error, stable[1], stable[2]]).pass, false);
  assert.equal(judgePaired([error, stable[1], stable[2]], stable).pass, false);
});

test("paired load: every individual non-load metric failure stays binding", () => {
  const stable = [2000, 2000, 2000].map(perfObservation);
  for (const key of ["menuFrameP95Ms", "playFrameP95Ms", "heapMenuMB", "heapAfterRunMB"]) {
    const failed = perfObservation(2000);
    const row = failed.result.verdict.rows.find((r) => r.metric === key);
    assert.ok(row); row.pass = false; row.note = "non-load regression";
    failed.result.verdict.pass = false; failed.code = 1;
    const verdict = judgePaired(stable, [stable[0], failed, stable[2]]);
    assert.equal(verdict.pass, false);
    assert.ok(verdict.rows.some((r) => r.metric === `candidate2.${key}` && !r.pass));
    assert.equal(judgePaired([failed, stable[1], stable[2]], stable).pass, false);
  }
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
