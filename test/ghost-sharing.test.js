// @ts-check
// Adapter unit proof with request/object-fetch stubs only, NOT deployed API acceptance.
// Byte fixtures exercise transport, not recording parsing (owned by existing reader suites).
import test from "node:test";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { ghostBestKey } from "../src/ghost-playback.js";
import { createGhostSharing, ghostCompatibleIdentity, GHOST_SHARE_MAX_BYTES } from "../src/ghost-sharing.js";

const content = () => ({ packageId: "package", selectedVariant: { variantId: "variant", chartId: "chart", mode: "flow", rulesetId: "flow_colliders_v1", recipeId: "recipe", mapHash: { value: "map-hash" }, scoreIdentityHash: { value: "score-hash" }, modifierIds: ["z", "a"] } });
const setup = () => ({ timingWindowMs: 180, equipment: { scale: 1, reach: 2 } });
const identity = (input = "camera") => ghostCompatibleIdentity(content(), input, setup());
const blob = () => new Blob([gzipSync(JSON.stringify({ numericTransportFixture: true }))], { type: "application/gzip" });
function fixture(tier = "paid") {
  const calls = [], objects = [], bytes = blob();
  const row = { ghostId: "ghost-1", athleteId: "friend", name: "Friend", score: 123, format: "aerobeat/play_movement_recording", schemaVersion: 2, compatibleIdentity: identity() };
  const state = { row, bytes, putStatus: 200, getStatus: 200, override: null, allocation: {}, publication: { ghostId: "ghost-1", published: true } };
  const api = {
    athlete: tier === null ? null : { athleteId: "owner", tier, capture: false },
    async request(path, options) {
      calls.push({ path, ...options });
      if (state.override) return state.override(path, options);
      if (path === "/v1/ghosts") return { status: 201, body: { ghostId: "ghost-1", uploadUrl: "https://private.invalid/upload", expiresIn: 3600, maxBytes: GHOST_SHARE_MAX_BYTES, byteSize: options.body.byteSize, ...state.allocation } };
      if (path === "/v1/ghosts/ghost-1/complete") return { status: 200, body: state.publication };
      if (path === "/v1/friends/ghosts/find") return { status: 200, body: { ghosts: [state.row] } };
      if (options.method === "DELETE") return { status: 200, body: { ghostId: "ghost-1", withdrawn: true } };
      return { status: 200, body: { ...state.row, byteSize: state.bytes.size, downloadUrl: "https://private.invalid/download", expiresIn: 3600 } };
    }
  };
  const fetch = async (url, options) => {
    objects.push({ url, ...options });
    const status = options.method === "PUT" ? state.putStatus : state.getStatus;
    return { ok: status >= 200 && status < 300, status, blob: async () => state.bytes };
  };
  const client = createGhostSharing({ api, fetch });
  const run = extra => ({ requestId: "stable-run-id", shareWithFriends: true, completed: true, format: "aerobeat/play_movement_recording", schemaVersion: 2, compatibleIdentity: identity(), score: 123, blob: bytes, ...extra });
  return { api, state, calls, objects, client, run };
}
const rejects = (promise, code) => assert.rejects(promise, { code });

test("compatibility mapper preserves exact local-key values and never mutates source fields", () => {
  const c = content(), s = setup(), before = structuredClone({ c, s });
  const mapped = ghostCompatibleIdentity(c, "camera", s);
  assert.deepEqual(mapped, { package: "package", variant: "variant", chart: "chart", mode: "flow", ruleset: "flow_colliders_v1", recipe: "recipe", mapHash: "map-hash", scoreIdentityHash: "score-hash", modifiers: ["a", "z"], inputKind: "camera", gameSetup: s });
  assert.equal(JSON.stringify(Object.values(mapped)), ghostBestKey(c, "camera", s));
  assert.deepEqual({ c, s }, before);
  mapped.gameSetup.equipment.scale = 9; mapped.modifiers.push("other");
  assert.deepEqual({ c, s }, before, "mapped nested setup and modifiers are detached copies");
  assert.equal(ghostCompatibleIdentity({}, "camera", {}), null);
  assert.equal(ghostCompatibleIdentity(c, "friend", s), null);
});

// Regression: actual completed Boxing camera key (runtime-43d7828a-camera-boxing-friends)
// has recipe:null; the shared text-only validator rejected it before allocation.
// Reuse its chart/hash metadata through the real key mapper for both capture inputs.
const authoredContent = () => ({
  packageId: "ab-songpkg-bad-hatter-ebcf0c878055-easy",
  selectedVariant: {
    variantId: "ab-chart-bad-hatter-boxing-collider-knee-easy",
    chartId: "ab-chart-bad-hatter-boxing-collider-knee-easy",
    mode: "boxing", rulesetId: "boxing_collider_knee_v1", recipeId: null,
    mapHash: { value: "b159c0b0b25c66673bb85d96f1dafce448efc958c2bfd00ece8c7b9a7f5ffe95" },
    scoreIdentityHash: { value: "5e519b4f22f42e9c427d8061166533743ebf4e2335b8ece3a9410c41f59ed23a" },
    modifierIds: []
  }
});
for (const input of ["camera", "xr"]) test(`${input} authored null-recipe identity reaches share/find/download unchanged`, async () => {
  const f = fixture(), c = authoredContent(), s = setup();
  const compatibleIdentity = ghostCompatibleIdentity(c, input, s), before = structuredClone(compatibleIdentity);
  assert.equal(compatibleIdentity.recipe, null);
  assert.equal(JSON.stringify(Object.values(compatibleIdentity)), ghostBestKey(c, input, s));
  const format = input === "camera" ? "aerobeat/play_movement_recording" : "aerobeat-xr-capture";
  const schemaVersion = input === "camera" ? 2 : 1;
  Object.assign(f.state.row, { compatibleIdentity: structuredClone(compatibleIdentity), format, schemaVersion });
  await f.client.shareRun(f.run({ compatibleIdentity, format, schemaVersion, score: 40500 }));
  assert.deepEqual(f.calls[0].body.compatibleIdentity, before);
  assert.deepEqual(await f.client.find(compatibleIdentity), [f.state.row]);
  assert.deepEqual(f.calls.at(-1).body.compatibleIdentity, before);
  const downloaded = await f.client.download("ghost-1", compatibleIdentity);
  assert.deepEqual(downloaded.compatibleIdentity, before);
  assert.equal(downloaded.blob, f.state.bytes);
  assert.deepEqual(compatibleIdentity, before);
  assert.deepEqual(f.objects.map(o => o.method), ["PUT", "GET"]);
});

test("recipe accepts only null or nonempty text across share/find/download", async () => {
  for (const recipe of [undefined, "", false, 0, 1, {}, []]) {
    const f = fixture(), bad = { ...identity(), recipe };
    await rejects(f.client.shareRun(f.run({ compatibleIdentity: bad })), "invalid_identity");
    await rejects(f.client.find(bad), "invalid_identity");
    await rejects(f.client.download("ghost-1", bad), "invalid_identity");
    assert.equal(f.calls.length, 0); assert.equal(f.objects.length, 0);
    f.state.row.compatibleIdentity = bad;
    await rejects(f.client.download("ghost-1", identity()), "invalid_identity");
    assert.equal(f.objects.length, 0);
  }
});

test("nullable recipe does not relax required identity text fields", async () => {
  for (const field of ["package", "variant", "chart", "mode", "ruleset", "mapHash", "scoreIdentityHash"]) {
    for (const value of [null, undefined, "", 0, false, {}, []]) {
      const f = fixture(), bad = { ...identity(), recipe: null, [field]: value };
      await rejects(f.client.shareRun(f.run({ compatibleIdentity: bad })), "invalid_identity");
      await rejects(f.client.find(bad), "invalid_identity");
      await rejects(f.client.download("ghost-1", bad), "invalid_identity");
      assert.equal(f.calls.length, 0); assert.equal(f.objects.length, 0);
    }
  }
});

test("construction and non-opt-in calls make no request; diagnostic consent cannot opt in", async () => {
  const f = fixture(); f.api.athlete.capture = true;
  assert.deepEqual(f.calls, []); assert.deepEqual(f.objects, []);
  for (const shareWithFriends of [undefined, false, "true", 1]) await rejects(f.client.shareRun(f.run({ shareWithFriends })), "consent_required");
  assert.deepEqual(f.calls, []); assert.deepEqual(f.objects, []);
});

test("explicit completed Free owner share uses frozen DTO, exact private PUT then completion", async () => {
  const f = fixture("free"), run = f.run(), before = structuredClone(run.compatibleIdentity);
  assert.deepEqual(await f.client.shareRun(run), { ghostId: "ghost-1", published: true });
  assert.deepEqual(f.calls, [
    { path: "/v1/ghosts", method: "POST", body: { requestId: "stable-run-id", shareWithFriends: true, completed: true, format: run.format, schemaVersion: 2, byteSize: run.blob.size, compatibleIdentity: before, score: 123 } },
    { path: "/v1/ghosts/ghost-1/complete", method: "POST", body: {} }
  ]);
  assert.equal(f.objects.length, 1);
  assert.deepEqual(f.objects[0], { url: "https://private.invalid/upload", method: "PUT", credentials: "omit", headers: { "content-type": "application/octet-stream" }, body: run.blob });
  assert.equal(f.objects[0].body, run.blob, "no byte rewriting or local best cache");
  assert.deepEqual(run.compatibleIdentity, before);
  assert.ok(f.calls.every(call => !call.path.includes("captures")));
});

test("XR v1 format and input are transported without parsing", async () => {
  const f = fixture();
  await f.client.shareRun(f.run({ format: "aerobeat-xr-capture", schemaVersion: 1, compatibleIdentity: identity("xr") }));
  assert.equal(f.calls[0].body.format, "aerobeat-xr-capture");
  assert.equal(f.calls[0].body.compatibleIdentity.inputKind, "xr");
});

for (const [name, changes, code] of [
  ["incomplete", { completed: false }, "incomplete_capture"],
  ["unconfirmed completion", { completed: undefined }, "incomplete_capture"],
  ["unsupported format", { format: "video/mp4" }, "unsupported_capture"],
  ["unsupported webcam version", { schemaVersion: 1 }, "unsupported_capture"],
  ["unsupported XR version", { format: "aerobeat-xr-capture", schemaVersion: 2, compatibleIdentity: identity("xr") }, "unsupported_capture"],
  ["wrong input", { compatibleIdentity: identity("xr") }, "unsupported_capture"],
  ["video Blob", { blob: new Blob(["video"], { type: "video/mp4" }) }, "unsupported_capture"],
  ["audio Blob", { blob: new Blob(["audio"], { type: "audio/ogg" }) }, "unsupported_capture"],
  ["empty Blob", { blob: new Blob([]) }, "invalid_size"],
  ["non Blob", { blob: new Uint8Array([1]) }, "invalid_size"],
  ["oversized Blob", { blob: new Blob([new Uint8Array(GHOST_SHARE_MAX_BYTES + 1)]) }, "invalid_size"],
  ["negative score", { score: -1 }, "invalid_request"],
  ["nonfinite score", { score: Infinity }, "invalid_request"],
  ["missing stable request id", { requestId: "" }, "invalid_request"],
  ["missing identity", { compatibleIdentity: null }, "invalid_identity"]
]) test(`share rejects ${name} before requests`, async () => {
  const f = fixture(); await rejects(f.client.shareRun(f.run(changes)), code);
  assert.equal(f.calls.length, 0); assert.equal(f.objects.length, 0);
});

test("10 MiB exact upload is allowed and caller requestId is preserved across explicit retries", async () => {
  const f = fixture(), run = f.run({ blob: new Blob([new Uint8Array(GHOST_SHARE_MAX_BYTES)]), score: 0 });
  await f.client.shareRun(run); await f.client.shareRun(run);
  assert.deepEqual(f.calls.filter(call => call.path === "/v1/ghosts").map(call => [call.body.requestId, call.body.byteSize]), [["stable-run-id", GHOST_SHARE_MAX_BYTES], ["stable-run-id", GHOST_SHARE_MAX_BYTES]]);
});

test("signed-out share/listOwned/find/download/withdraw cannot send requests", async () => {
  const f = fixture(null);
  for (const work of [() => f.client.shareRun(f.run()), () => f.client.listOwned(), () => f.client.find(identity()), () => f.client.download("ghost-1", identity()), () => f.client.withdraw("ghost-1")]) await rejects(work(), "unauthenticated");
  assert.equal(f.calls.length, 0); assert.equal(f.objects.length, 0);
});

for (const tier of ["free", "paid", "admin"]) test(`${tier} can list owned metadata after reload without requesting movement URLs`, async () => {
  const f = fixture(tier);
  const rows = [{ ghostId: "ghost-1", score: 123, format: f.state.row.format, schemaVersion: 2, compatibleIdentity: identity(), published: true, createdAt: "2026-12-03T23:00:00.000Z" }];
  f.state.override = () => ({ status: 200, body: { ghosts: rows } });
  assert.deepEqual(await f.client.listOwned(), rows);
  assert.deepEqual(f.calls, [{ path: "/v1/ghosts", method: "GET" }]);
  assert.equal(f.objects.length, 0);
  assert.equal("downloadUrl" in rows[0], false);
});

test("owner list reads current sign-in after downgrade, supports empty list and propagates API errors", async () => {
  const f = fixture(); f.api.athlete.tier = "free";
  f.state.override = () => ({ status: 200, body: { ghosts: [] } });
  assert.deepEqual(await f.client.listOwned(), []);
  f.state.override = () => ({ status: 200, body: {} });
  await rejects(f.client.listOwned(), "invalid_response");
  f.state.override = () => ({ status: 403, body: { code: "forbidden", message: "not permitted" } });
  await rejects(f.client.listOwned(), "forbidden");
  assert.equal(f.objects.length, 0);
});

for (const tier of ["paid", "admin"]) test(`${tier} finds friend numeric DTOs using the real compatible-identity request shape`, async () => {
  const f = fixture(tier);
  assert.deepEqual(await f.client.find(identity()), [f.state.row]);
  assert.deepEqual(f.calls, [{ path: "/v1/friends/ghosts/find", method: "POST", body: { compatibleIdentity: identity() } }]);
  assert.equal(f.objects.length, 0);
});

test("Free cannot discover or fetch a friend's object, including after downgrade", async () => {
  const f = fixture(); await f.client.find(identity()); f.api.athlete.tier = "free";
  const count = f.calls.length;
  await rejects(f.client.find(identity()), "forbidden_tier"); assert.equal(f.calls.length, count);
  await rejects(f.client.download("ghost-1", identity()), "forbidden_tier");
  assert.equal(f.calls.at(-1).method, "GET", "authorized metadata lookup distinguishes owner from friend; backend also enforces tier");
  assert.equal(f.objects.length, 0);
});

test("Free owner can read and withdraw after downgrade without any paid override", async () => {
  const f = fixture(); f.api.athlete.tier = "free"; f.state.row.athleteId = "owner";
  const downloaded = await f.client.download("ghost-1", identity());
  assert.equal(downloaded.blob, f.state.bytes);
  assert.equal(downloaded.athleteId, "owner");
  assert.deepEqual(await f.client.withdraw("ghost-1"), { ghostId: "ghost-1", withdrawn: true });
  assert.deepEqual(f.objects[0], { url: "https://private.invalid/download", method: "GET", credentials: "omit" });
  assert.deepEqual(f.calls.map(({ path, method }) => [path, method]), [["/v1/ghosts/ghost-1", "GET"], ["/v1/ghosts/ghost-1", "DELETE"]]);
});

test("paid friend download preserves numeric format metadata and private Blob", async () => {
  const f = fixture();
  const result = await f.client.download("ghost-1", identity());
  assert.equal(result.blob, f.state.bytes); assert.equal(result.format, "aerobeat/play_movement_recording"); assert.equal(result.schemaVersion, 2);
  assert.deepEqual(result.compatibleIdentity, identity());
  assert.equal(f.objects[0].headers, undefined, "no Bearer token is forwarded to object storage");
});

test("identity comparison tolerates JSON property order and copied modifier order, not value changes", async () => {
  const f = fixture(), expected = identity(), before = structuredClone(expected);
  f.state.row.compatibleIdentity = { ...identity(), modifiers: ["z", "a"], gameSetup: { equipment: { reach: 2, scale: 1 }, timingWindowMs: 180 } };
  await f.client.download("ghost-1", expected);
  assert.deepEqual(expected, before);
});

for (const field of ["package", "variant", "chart", "mode", "ruleset", "recipe", "mapHash", "scoreIdentityHash", "modifiers", "inputKind", "gameSetup"]) test(`download rejects wrong ${field} before fetching bytes`, async () => {
  const f = fixture();
  f.state.row.compatibleIdentity[field] = field === "modifiers" ? ["different"] : field === "gameSetup" ? { timingWindowMs: 181 } : field === "mode" ? "boxing" : field === "inputKind" ? "xr" : "different";
  await rejects(f.client.download("ghost-1", identity()), "incompatible_ghost");
  assert.equal(f.objects.length, 0);
});

test("object upload failure never publishes and object download failure never returns a capture", async () => {
  const f = fixture(); f.state.putStatus = 503;
  await rejects(f.client.shareRun(f.run()), "upload_failed");
  assert.equal(f.calls.length, 1);
  f.state.getStatus = 403;
  await rejects(f.client.download("ghost-1", identity()), "download_failed");
});

test("API thrown errors and returned 404s propagate without retry or publication", async () => {
  const f = fixture(), original = Object.assign(Error("refused"), { status: 403, code: "forbidden_tier" });
  f.state.override = () => { throw original; };
  await assert.rejects(f.client.shareRun(f.run()), error => error === original);
  assert.equal(f.calls.length, 1); assert.equal(f.objects.length, 0);
  f.state.override = () => ({ status: 404, body: { code: "not_found", message: "withdrawn" } });
  await rejects(f.client.download("ghost-1", identity()), "not_found");
  await rejects(f.client.withdraw("ghost-1"), "not_found");
  assert.equal(f.objects.length, 0);
});

test("malformed allocation cannot upload; unconfirmed complete cannot report publication", async () => {
  const f = fixture(); f.state.allocation = { byteSize: f.state.bytes.size + 1 };
  await rejects(f.client.shareRun(f.run()), "invalid_response"); assert.equal(f.objects.length, 0);
  f.state.allocation = {}; f.state.publication = { ghostId: "ghost-1", published: false };
  await rejects(f.client.shareRun(f.run()), "invalid_response");
});

test("oversized declared download and unsupported source format reject before object fetch", async () => {
  const f = fixture(); f.state.row.byteSize = GHOST_SHARE_MAX_BYTES + 1;
  // Fixture normally supplies actual byteSize; override the authorized metadata response.
  f.state.override = () => ({ status: 200, body: { ...f.state.row, downloadUrl: "https://private.invalid/download" } });
  await rejects(f.client.download("ghost-1", identity()), "invalid_response");
  f.state.row.byteSize = f.state.bytes.size; f.state.row.schemaVersion = 999;
  await rejects(f.client.download("ghost-1", identity()), "unsupported_capture");
  assert.equal(f.objects.length, 0);
});

test("download rejects actual byte-size mismatch and unexpected ghost id", async () => {
  const f = fixture(), bytes = f.state.bytes;
  f.state.override = () => ({ status: 200, body: { ...f.state.row, byteSize: bytes.size + 1, downloadUrl: "https://private.invalid/download" } });
  await rejects(f.client.download("ghost-1", identity()), "invalid_size");
  f.state.override = () => ({ status: 200, body: { ...f.state.row, ghostId: "different", byteSize: bytes.size, downloadUrl: "https://private.invalid/download" } });
  const count = f.objects.length;
  await rejects(f.client.download("ghost-1", identity()), "incompatible_ghost"); assert.equal(f.objects.length, count);
});
