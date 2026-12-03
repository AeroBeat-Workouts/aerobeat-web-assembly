// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { createWorkoutRecordingApi, WorkoutRecordingApiError } from "../src/workout-recording-api.js";

const json = (data, status = 200) => new Response(JSON.stringify(data), { status });
function harness(options = {}) {
  const calls = [];
  let token = "fresh-0";
  const api = createWorkoutRecordingApi({
    apiBase: "https://api.example.test/", getAccessToken: () => token,
    fetchImpl: async (url, init) => { calls.push({ url, ...init }); return json({ untouched: [null, { future: true }] }); },
    ...options
  });
  return { api, calls, setToken: (value) => { token = value; } };
}

 test("exact route table, methods, unchanged JSON bodies/responses, fresh auth", async () => {
  const { api, calls, setToken } = harness();
  const payload = { requestId: "caller", future: [1, null], nested: { timing: 17 } };
  const cases = [
    [() => api.list(), "/", "GET"],
    [() => api.createSession(payload), "/sessions", "POST"],
    [() => api.registerDevice("s", payload), "/sessions/s/devices", "POST"],
    [() => api.heartbeat("s", "d", payload), "/sessions/s/devices/d/heartbeat", "POST"],
    [() => api.removeDevice("s", "d"), "/sessions/s/devices/d", "DELETE"],
    [() => api.start("s", payload), "/sessions/s/start", "POST"],
    [() => api.end("s", payload), "/sessions/s/end", "POST"],
    [() => api.declareChunk("s", "d", payload), "/sessions/s/devices/d/chunks", "POST"],
    [() => api.finalize("s", "d", payload), "/sessions/s/devices/d/finalize", "POST"],
    [() => api.feedback("r"), "/r", "GET"],
    [() => api.playback("r", "front"), "/r/playback?view=front", "GET"],
    [() => api.playback("r", "side"), "/r/playback?view=side", "GET"],
    [() => api.delete("r"), "/r", "DELETE"]
  ];
  for (let i = 0; i < cases.length; i++) {
    const [invoke, path, method] = cases[i];
    setToken(`fresh-${i}`);
    assert.deepEqual(await invoke(), { untouched: [null, { future: true }] });
    const call = calls.at(-1);
    assert.equal(call.url, `https://api.example.test/v1/workout-recordings${path}`);
    assert.equal(call.method, method);
    assert.equal(call.headers.authorization, `Bearer fresh-${i}`);
    assert.equal(call.headers["content-type"], method === "POST" ? "application/json" : undefined);
    assert.equal(call.body, method === "POST" ? JSON.stringify(payload) : undefined);
    assert.equal(call.credentials, "omit");
    assert.equal(call.redirect, "error");
    assert.ok(!call.url.includes("fresh-"));
  }
});

test("encodes IDs as single nonempty segments and validates views", async () => {
  const { api, calls } = harness();
  await api.heartbeat("s/a?x#y", "d/% &", {});
  assert.equal(calls[0].url, "https://api.example.test/v1/workout-recordings/sessions/s%2Fa%3Fx%23y/devices/d%2F%25%20%26/heartbeat");
  for (const id of ["", "  ", null, undefined, ".", "..", "\ud800"]) {
    assert.throws(() => api.feedback(id), { code: "invalid_id" });
  }
  assert.throws(() => api.playback("r", "front&token=bad"), { code: "invalid_view" });
});

test("base URL accepts HTTPS and same-origin, rejects credentials/query/hash/insecure foreign host", async () => {
  for (const apiBase of ["http://foreign.test", "https://u:p@api.test", "https://api.test/?token=x", "https://api.test/#x", "javascript:bad"]) {
    assert.throws(() => harness({ apiBase, origin: "http://localhost:8123" }), { code: "invalid_url" });
  }
  const { api, calls } = harness({ apiBase: "/api/", origin: "http://localhost:8123" });
  await api.list();
  assert.equal(calls[0].url, "http://localhost:8123/api/v1/workout-recordings/");
  const relative = harness({ apiBase: "" });
  await relative.api.list();
  assert.equal(relative.calls[0].url, "/v1/workout-recordings/");
});

test("ownership and entitlement errors expose only status/code and never retry", async () => {
  for (const status of [401, 403, 404, 409, 500]) {
    let count = 0;
    const { api } = harness({ fetchImpl: async () => { count++; return json({ code: "not_owner", message: "secret-token video-url personal-data", extra: "private" }, status); } });
    await assert.rejects(api.delete("other"), (error) => {
      assert.ok(error instanceof WorkoutRecordingApiError);
      assert.equal(error.status, status);
      assert.equal(error.code, "not_owner");
      assert.ok(!JSON.stringify(error).includes("secret"));
      assert.ok(!error.message.includes("personal"));
      return true;
    });
    assert.equal(count, 1);
  }
});

test("empty DELETE 204 succeeds; invalid JSON and native failures are sanitized", async () => {
  const empty = harness({ fetchImpl: async () => new Response(null, { status: 204 }) });
  assert.equal(await empty.api.delete("r"), undefined);
  assert.equal(await empty.api.removeDevice("s", "d"), undefined);
  const invalid = harness({ fetchImpl: async () => new Response("private content", { status: 200 }) });
  await assert.rejects(invalid.api.list(), { code: "invalid_response", status: 200 });
  const network = harness({ fetchImpl: async () => { throw new Error("https://private?token=secret"); } });
  await assert.rejects(network.api.list(), { code: "network_error", message: "Workout recording request failed (network_error)." });
  const nonJson = harness({ fetchImpl: async () => new Response("private error", { status: 502 }) });
  await assert.rejects(nonJson.api.list(), { code: "http_error", status: 502 });
  const unsafe = harness({ fetchImpl: async () => json({ code: "https://private?token=secret" }, 400) });
  await assert.rejects(unsafe.api.list(), { code: "http_error", status: 400 });
});

test("raw presigned PUT has no account auth, cookies, JSON encoding or response parsing", async () => {
  const { api, calls } = harness({ origin: "http://localhost:8123" });
  const bytes = new Uint8Array([0, 255, 3]);
  assert.equal(await api.uploadChunk("https://objects.test/chunk?signature=bearer", bytes, { contentType: "video/webm" }), undefined);
  const call = calls[0];
  assert.equal(call.url, "https://objects.test/chunk?signature=bearer");
  assert.equal(call.method, "PUT");
  assert.equal(call.body, bytes);
  assert.deepEqual(call.headers, { "content-type": "video/webm" });
  assert.equal(call.credentials, "omit");
  assert.equal(call.redirect, "error");
  await api.uploadChunk("http://localhost:8123/chunk", new Blob([bytes]));
  for (const url of ["http://objects.test/chunk", "https://u:p@objects.test/chunk", "data:video/webm;base64,AAA", "http://localhost:8124/chunk"]) {
    assert.throws(() => api.uploadChunk(url, bytes), { code: "invalid_url" });
  }
  assert.throws(() => api.uploadChunk("https://objects.test", "base64"), { code: "invalid_bytes" });
  assert.throws(() => api.uploadChunk("https://objects.test", bytes, { contentType: "video/webm\r\nAuthorization: bad" }), { code: "invalid_content_type" });
  const uploadError = harness({ fetchImpl: async () => json({ code: "secret", message: "private" }, 403) });
  await assert.rejects(uploadError.api.uploadChunk("https://objects.test", bytes), { code: "upload_failed", status: 403 });
});

test("signed-out and token provider failure send no requests, including raw upload", async () => {
  for (const getAccessToken of [() => null, () => "", () => { throw new Error("secret"); }]) {
    let calls = 0;
    const { api } = harness({ getAccessToken, fetchImpl: async () => { calls++; return json({}); } });
    await assert.rejects(api.list(), { code: "signed_out", status: 401 });
    await assert.rejects(api.uploadChunk("https://objects.test", new Uint8Array(1)), { code: "signed_out", status: 401 });
    assert.equal(calls, 0);
  }
});

test("caller abort is forwarded and pre-aborted calls do not fetch", async () => {
  let started;
  const ready = new Promise((resolve) => { started = resolve; });
  const { api } = harness({ fetchImpl: async (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(new Error("private")), { once: true });
    started(signal);
  }) });
  const controller = new AbortController();
  const result = api.list({ signal: controller.signal });
  const forwarded = await ready;
  controller.abort();
  await assert.rejects(result, { code: "aborted", status: 0 });
  assert.equal(forwarded.aborted, true);
  await assert.rejects(api.list({ signal: controller.signal }), { code: "aborted" });
});

test("signOut aborts active fetch and prevents late token resolution from sending", async () => {
  let resolveToken;
  let calls = 0;
  const { api } = harness({ getAccessToken: () => new Promise((resolve) => { resolveToken = resolve; }), fetchImpl: async () => { calls++; return json({}); } });
  const pending = api.list();
  await Promise.resolve();
  api.signOut();
  resolveToken("stale");
  await assert.rejects(pending, { code: "signed_out" });
  await assert.rejects(api.list(), { code: "signed_out" });
  assert.equal(calls, 0);

  let start;
  const ready = new Promise((resolve) => { start = resolve; });
  const active = harness({ fetchImpl: async (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(new Error("private")), { once: true }); start();
  }) });
  const flight = active.api.list();
  await ready;
  active.api.signOut();
  await assert.rejects(flight, { code: "signed_out" });
});

test("abort does not wait for a stalled token provider", async () => {
  const { api, calls } = harness({ getAccessToken: () => new Promise(() => {}) });
  const controller = new AbortController();
  const pending = api.list({ signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, { code: "aborted" });
  assert.equal(calls.length, 0);
});

test("sign-out suppresses a late response body", async () => {
  let resolveBody, bodyStarted;
  const ready = new Promise((resolve) => { bodyStarted = resolve; });
  const { api } = harness({ fetchImpl: async () => ({ ok: true, status: 200, json: () => {
    bodyStarted(); return new Promise((resolve) => { resolveBody = resolve; });
  } }) });
  const pending = api.list();
  await ready;
  api.signOut();
  resolveBody({ private: true });
  await assert.rejects(pending, { code: "signed_out" });
});

test("deadline bounds a stalled token provider and never starts a late fetch", async () => {
  let resolveToken;
  const { api, calls } = harness({ timeoutMs: 10, getAccessToken: () => new Promise((resolve) => { resolveToken = resolve; }) });
  await assert.rejects(api.start("s", {}), { code: "timeout", status: 0, message: "Workout recording request failed (timeout)." });
  resolveToken("late");
  await Promise.resolve();
  assert.equal(calls.length, 0);
});

test("deadline bounds abort-ignoring control and upload fetches", async () => {
  for (const upload of [false, true]) {
    let nativeSignal;
    let calls = 0;
    const { api } = harness({ timeoutMs: 10, fetchImpl: async (_url, { signal }) => {
      calls++; nativeSignal = signal; return new Promise(() => {});
    } });
    await assert.rejects(upload ? api.uploadChunk("https://objects.test/chunk", new Uint8Array(1)) : api.end("s", {}), { code: "timeout", status: 0 });
    assert.equal(nativeSignal.aborted, true);
    assert.equal(calls, 1);
  }
});

test("deadline bounds successful and error response JSON parsing", async () => {
  for (const status of [200, 403]) {
    let nativeSignal;
    const { api } = harness({ timeoutMs: 10, fetchImpl: async (_url, { signal }) => {
      nativeSignal = signal;
      return { ok: status === 200, status, json: () => new Promise(() => {}) };
    } });
    await assert.rejects(api.feedback("r"), { code: "timeout", status: 0 });
    assert.equal(nativeSignal.aborted, true);
  }
});

test("caller abort and signout retain precedence with an abort-ignoring fetch", async () => {
  for (const signOut of [false, true]) {
    let ready;
    const started = new Promise((resolve) => { ready = resolve; });
    const { api } = harness({ timeoutMs: 100, fetchImpl: async () => { ready(); return new Promise(() => {}); } });
    const controller = new AbortController();
    const pending = api.list({ signal: controller.signal });
    await started;
    controller.abort();
    if (signOut) api.signOut();
    await assert.rejects(pending, { code: signOut ? "signed_out" : "aborted" });
  }
});

test("caller abort and signout take precedence when deadline fires in the same turn", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  for (const signOut of [false, true]) {
    const { api } = harness({ timeoutMs: 10, getAccessToken: () => new Promise(() => {}) });
    const controller = new AbortController();
    const pending = api.list({ signal: controller.signal });
    const checked = assert.rejects(pending, { code: signOut ? "signed_out" : "aborted" });
    t.mock.timers.tick(10);
    controller.abort();
    if (signOut) api.signOut();
    await checked;
  }
});

test("deadline defaults to 30 seconds and timer is cleared on success", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const clear = t.mock.method(globalThis, "clearTimeout");
  let nativeSignal;
  const success = harness({ fetchImpl: async (_url, { signal }) => { nativeSignal = signal; return json({}); } });
  await success.api.list();
  assert.equal(clear.mock.callCount(), 1);
  t.mock.timers.tick(30000);
  assert.equal(nativeSignal.aborted, false);

  const stalled = harness({ getAccessToken: () => new Promise(() => {}) });
  let settled = false;
  const pending = stalled.api.list();
  const checked = assert.rejects(pending, { code: "timeout" }).then(() => { settled = true; });
  t.mock.timers.tick(29999);
  await Promise.resolve();
  assert.equal(settled, false);
  t.mock.timers.tick(1);
  await checked;
  assert.equal(clear.mock.callCount(), 2);
});

test("timeout configuration must be positive, finite and within native timer range", () => {
  for (const timeoutMs of [0, -1, NaN, Infinity, "10", 2147483648]) {
    assert.throws(() => harness({ timeoutMs }), { code: "invalid_configuration" });
  }
});

test("nonserializable request fails without leaking payload", async () => {
  const { api, calls } = harness();
  const body = {}; body.self = body;
  await assert.rejects(api.createSession(body), { code: "invalid_body" });
  assert.equal(calls.length, 0);
});
