// @ts-check
// Integration build, API-backed playlists (src/integration/api-content.js): the pure parts, with
// a fake fetch. The daily is a recorded playlist in the contract shape
// (test/fixtures/api-daily-playlist.json), since the live daily returns 404 until it is released.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { serverFinalFixture as selectedFixture } from './server-final-fixture.js';
import { persistPackages } from "../src/integration/library-import.js";
import { prepareConvertedSongInMemory } from "../src/integration/package-import-worker.js";
import { activityBody, apiSongPreparationKey, buildSongPackages, createApiClient, createApiContent, fetchPremiumPlaylists, loadMenuContentFromApi, prepareApiSong, recordActivity, toMenuPlaylist } from "../src/integration/api-content.js";

const daily = JSON.parse(readFileSync(new URL("./fixtures/api-daily-playlist.json", import.meta.url), "utf8"));

// FINAL v1 fixture remains source-only synthetic Ogg, not live audio proof.
const signedAudioUrl = 'https://aerobeat-charts.example/unit-final.ogg?signature=test';
const selectedRecipe = (lane = "90", mode = "flow", knees = true) => ({ musicalVariants: { profile: "selected-v1", mode, lane, knees } });
const catalog = Object.freeze([
  { kind: /** @type {const} */ ("authored"), id: "a0", name: "Fallback daily", owner: "AeroBeat", maps: ["aa"] },
  { kind: /** @type {const} */ ("authored"), id: "a1", name: "Rec 1", owner: "AeroBeat", maps: ["b1"] },
  { kind: /** @type {const} */ ("authored"), id: "a2", name: "Rec 2", owner: "AeroBeat", maps: ["b2"] },
  { kind: /** @type {const} */ ("authored"), id: "a3", name: "Rec 3", owner: "AeroBeat", maps: ["b3"] }
]);

/** A BeatSaver map record, as /maps/ids returns it. @param {string} id */
const bsMap = (id) => ({ id, name: `Map ${id}`, metadata: { songName: `Song ${id}`, songAuthorName: "Artist", levelAuthorName: "Mapper" }, versions: [{ state: "Published", coverURL: `https://cdn.beatsaver.com/${id}.jpg` }] });

/**
 * Fake fetch: routes by URL; records every request (url, method, auth header, body).
 * @param {Record<string, {status: number, body?: unknown} | (() => never)>} routes
 */
function fakeFetch(routes) {
  /** @type {{url: string, method: string, auth: string | null, body: unknown}[]} */
  const calls = [];
  /** @type {typeof fetch} */
  const impl = async (input, init = {}) => {
    const url = String(input);
    const headers = /** @type {Record<string, string>} */ (init.headers ?? {});
    calls.push({ url, method: init.method ?? "GET", auth: headers.authorization ?? null, body: init.body ? JSON.parse(String(init.body)) : null });
    const key = Object.keys(routes).find((k) => url.includes(k));
    if (url.startsWith("https://api.beatsaver.com/maps/ids/")) {
      const ids = url.slice("https://api.beatsaver.com/maps/ids/".length).split(",");
      return new Response(JSON.stringify(Object.fromEntries(ids.map((id) => [id, bsMap(id)]))), { status: 200 });
    }
    if (!key) return new Response(JSON.stringify({ code: "provider_not_found" }), { status: 404 });
    const route = routes[key];
    if (typeof route === "function") route();
    const r = /** @type {{status: number, body?: unknown}} */ (route);
    return new Response(JSON.stringify(r.body ?? {}), { status: r.status });
  };
  return { impl, calls };
}

test('API Preview forwards exact native package response text to the normal encoded SDK path', async () => {
  const { bundle, audio } = await selectedFixture();
  const jsonText = ` \n${JSON.stringify(bundle)}\n `, calls = [], controller = new AbortController();
  const selection = { collectionId: 'encoded-family', packageId: bundle.packages[0].packageId };
  const content = createApiContent({ say() {}, signedIn: () => false,
    fetch: async input => {
      if (String(input) === signedAudioUrl) return new Response(audio);
      if (new URL(input).pathname.endsWith('/audio')) return Response.json({ url: signedAudioUrl });
      return new Response(jsonText, { headers: { 'content-type': 'application/json' } });
    },
    game: { async prepareConvertedSong(received, bytes, source, options) {
      calls.push({ received, bytes, source, options }); return selection;
    } }
  });
  assert.equal(await content.prepare(toMenuPlaylist(daily).maps[1], 'daily', { signal: controller.signal, prewarmAudio: true }), selection);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].received, bundle);
  assert.equal(calls[0].options.encodedFamilyJson, jsonText, 'native whitespace and original text survive without reserialization');
  assert.equal(calls[0].options.signal, controller.signal);
  assert.equal(calls[0].options.prewarmAudio, true);
  assert.deepEqual(calls[0].bytes, audio);
});

test('retained native JSON text waits remain cancellable without falling back to JSON parsing', async () => {
  const controller = new AbortController(), reason = new Error('text deadline');
  let entered; const ready = new Promise(resolve => { entered = resolve; });
  const api = createApiClient({ fetch: async () => ({ status: 200,
    text() { entered(); return new Promise(() => {}); },
    json() { assert.fail('retained text must be read once, not via a second parser'); }
  }) });
  const work = api.getJson('/package', { signal: controller.signal, retainJsonText: true });
  await ready; controller.abort(reason);
  await assert.rejects(work, error => error === reason);
});

test('API headers/body/pick waits honor the supplied whole-operation cancellation without swallowing it', { timeout: 1000 }, async () => {
  for (const method of ['getJson', 'getBytes', 'submitPick']) {
    const controller = new AbortController(), reason = new Error(`${method} deadline`);
    let entered; const ready = new Promise(resolve => { entered = resolve; }); let actualSignal;
    const api = createApiClient({ fetch: async (_input, init) => {
      actualSignal = init.signal; entered();
      return { ok: true, status: 200, headers: new Headers(), json: () => new Promise(() => {}), arrayBuffer: () => new Promise(() => {}) };
    } });
    const result = method === 'submitPick' ? api.submitPick({}, controller.signal) : api[method]('/unit', { signal: controller.signal });
    await ready; controller.abort(reason);
    await assert.rejects(result, error => error === reason);
    assert.equal(actualSignal, controller.signal);
  }
});

test('actual API package/audio/render/import boundaries report no invented percentage or bytes', async () => {
  const { bundle, audio } = await selectedFixture(), controller = new AbortController(), events = [];
  const api = createApiClient({ fetch: async input => {
    if (String(input) === signedAudioUrl) return new Response(audio, { headers: { 'content-length': String(audio.length) } });
    if (new URL(input).pathname.endsWith('/audio')) { assert.equal(new URL(input).searchParams.get('as'), 'url'); return Response.json({ url: signedAudioUrl }); }
    return Response.json(bundle);
  } });
  const selection = { collectionId: 'unit-collection', packageId: 'unit-package' };
  const result = await prepareApiSong(api, toMenuPlaylist(daily).maps[1], {
    signal: controller.signal, onProgress: value => events.push(value), importPackages: null,
    acquireBeatSaverAudio: async () => assert.fail('no vendor/ZIP audio'),
    decode: async () => assert.fail('no client decoder'),
    encodeVorbis: async () => assert.fail('no client encoder'),
    importConverted: async () => selection,
  });
  assert.equal(result, selection);
  assert.deepEqual(events, [{ phase: 'package' }, { phase: 'download' }, { phase: 'download', loadedBytes: 128 }, { phase: 'convert' }, { phase: 'import' }]);
  assert.ok(events.every(value => Object.isFrozen(value) && !('percent' in value)));
});

test('cancelled server audio/import work rejects promptly and never takes the ordinary fallback', { timeout: 1000 }, async () => {
  for (const phase of ['audio', 'import']) {
    const { bundle, audio } = await selectedFixture(), controller = new AbortController(), reason = new Error(`${phase} deadline`);
    let entered, release; const ready = new Promise(resolve => { entered = resolve; }), late = new Promise(resolve => { release = resolve; });
    const notes = []; let imports = 0;
    const pending = prepareApiSong(createApiClient({ fetch: async input => {
      if (new URL(input).pathname.endsWith('/audio')) { assert.equal(new URL(input).searchParams.get('as'), 'url'); return Response.json({ url: signedAudioUrl }); }
      if (String(input) !== signedAudioUrl) return Response.json(bundle);
      if (phase === 'audio') { entered(); await late; }
      return new Response(audio);
    } }), toMenuPlaylist(daily).maps[1], {
      signal: controller.signal, importPackages: null,
      acquireBeatSaverAudio: async () => assert.fail('no vendor audio'),
      importConverted: async () => { imports++; entered(); return late; },
    }, note => notes.push(note));
    await ready; controller.abort(reason);
    await assert.rejects(pending, error => error === reason);
    release({ collectionId: 'late', packageId: 'late' });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(imports, phase === 'audio' ? 0 : 1);
    assert.ok(!notes.some(note => note.includes('BeatSaver import')));
  }
});

test('browser API adapter forwards server audio signal and exposes transport failures without vendor work', async () => {
  const { bundle } = await selectedFixture(), controller = new AbortController(), events = [];
  const game = { graph: { vendor: {
    getMapById: () => assert.fail('no vendor metadata'),
    acquireVersion: () => assert.fail('no ZIP'),
  } }, prepareConvertedSong: () => assert.fail('failed audio cannot import') };
  const content = createApiContent({ game, say() {}, fetch: async (input, options) => {
    assert.equal(options.signal, controller.signal);
    if (new URL(input).pathname.endsWith('/audio')) { assert.equal(new URL(input).searchParams.get('as'), 'url'); return Response.json({ url: signedAudioUrl }); }
    if (String(input) === signedAudioUrl) { assert.equal(options.headers.authorization, undefined); throw new Error('unit server audio transport failure'); }
    return Response.json(bundle);
  } });
  await assert.rejects(content.prepare(toMenuPlaylist(daily).maps[1], 'daily', { signal: controller.signal, background: false, onProgress: value => events.push(value) }), /unit server audio transport failure/);
  assert.deepEqual(events, [{ phase: 'package' }, { phase: 'download' }]);
});

test("the API daily becomes the playlist of the day, with BeatSaver covers; recommendations stay BeatSaver", async () => {
  const { impl, calls } = fakeFetch({ "/v1/playlists/daily": { status: 200, body: daily } });
  const api = createApiClient({ fetch: impl });
  const content = await loadMenuContentFromApi({ api, fetch: impl, catalog });
  assert.equal(content.sources.playlistOfTheDay, "api-daily");
  assert.equal(content.sources.recommended, "beatsaver");
  const p = content.playlistOfTheDay;
  assert.equal(p.name, "December Kickoff");
  assert.equal(p.source, "aerobeat-api");
  assert.deepEqual(p.maps.map((m) => m.id), ["13760", "2144", "8553", "fb"]);
  assert.equal(p.maps[0].cover, "https://cdn.beatsaver.com/13760.jpg");
  assert.equal(/** @type {Record<string, unknown>} */ (p.maps[1]).provider, "beatsaver");
  assert.equal(/** @type {Record<string, unknown>} */ (p.maps[1]).bpm, 128);
  assert.deepEqual(content.recommended.map((r) => r.name), ["Rec 1", "Rec 2", "Rec 3"]);
  assert.ok(!calls.some((c) => c.url.includes("/maps/ids/aa")), "the fallback daily is not fetched when the API has one");
  assert.ok(calls.filter((c) => c.url.includes("aerobeat-workouts")).every((c) => c.auth === null), "guests send no token");
});

test("no daily (404) or no API (network error) falls back to the BeatSaver catalog", async () => {
  for (const daily404 of [{ status: 404, body: { code: "provider_not_found" } }, () => { throw new TypeError("Failed to fetch"); }]) {
    const { impl } = fakeFetch({ "/v1/playlists/daily": daily404 });
    const content = await loadMenuContentFromApi({ api: createApiClient({ fetch: impl }), fetch: impl, catalog });
    assert.equal(content.sources.playlistOfTheDay, "beatsaver");
    assert.equal(content.playlistOfTheDay.name, "Fallback daily");
    assert.equal(content.playlistOfTheDay.source, "aerobeat-authored");
  }
});

test("review by id: GET /v1/playlists/:id with the token; drafts through the admin list; failures fall back with a note", async () => {
  const { impl, calls } = fakeFetch({ "/v1/playlists/rev-1": { status: 200, body: { ...daily, id: "rev-1", title: "Review me" } } });
  const api = createApiClient({ fetch: impl, getToken: () => "tok" });
  const content = await loadMenuContentFromApi({ api, fetch: impl, catalog, reviewId: "rev-1" });
  assert.equal(content.sources.playlistOfTheDay, "api-review");
  assert.equal(content.playlistOfTheDay.name, "Review me");
  assert.equal(calls.find((c) => c.url.endsWith("/v1/playlists/rev-1"))?.auth, "Bearer tok");

  const draft = fakeFetch({ "/v1/admin/playlists": { status: 200, body: { playlists: [{ ...daily, id: "draft-9", title: "Draft", status: "draft" }] } } });
  const fromDraft = await loadMenuContentFromApi({ api: createApiClient({ fetch: draft.impl, getToken: () => "tok" }), fetch: draft.impl, catalog, reviewId: "draft-9" });
  assert.equal(fromDraft.playlistOfTheDay.name, "Draft");

  /** @type {string[]} */
  const notes = [];
  const denied = fakeFetch({ "/v1/playlists/old": { status: 403, body: { code: "forbidden_tier", message: "The playlist archive is part of AeroBeat Premium." } } });
  const guest = await loadMenuContentFromApi({ api: createApiClient({ fetch: denied.impl }), fetch: denied.impl, catalog, reviewId: "old", onNote: (n) => notes.push(n) });
  assert.equal(guest.sources.playlistOfTheDay, "beatsaver");
  assert.match(notes[0], /Premium/u);
  assert.ok(!denied.calls.some((c) => c.url.includes("/admin/")), "guests never call admin routes");
});

test("toMenuPlaylist keeps non-BeatSaver songs as provider:mapId and skips malformed songs", () => {
  const p = toMenuPlaylist({ id: "x", title: "Mixed", songs: [{ provider: "youtube", mapId: "dQw4w9WgXcQ", title: "YT", bpm: 113, seconds: 212 }, { provider: "beatsaver" }] });
  assert.deepEqual(p.maps.map((m) => [m.id, m.provider, m.songName]), [["youtube:dQw4w9WgXcQ", "youtube", "YT"]]);
});

test("song preparation: denied/unavailable charts and missing import capability fail without device conversion", async () => {
  const song = toMenuPlaylist(daily).maps[1];
  const noAudio = async () => assert.fail("audio must not be fetched");
  for (const status of [403, 410, 422, 500]) {
    const { impl, calls } = fakeFetch({ "/package": { status, body: { code: `code_${status}` } } });
    await assert.rejects(prepareApiSong(createApiClient({ fetch: impl }), song, { acquireBeatSaverAudio: noAudio, importPackages: async () => assert.fail("no import") }, () => assert.fail("no local fallback")), new RegExp(`code_${status}`));
    assert.equal(calls.length, 2, 'package and signed URL overlap, but a denial is not a generation request');
    assert.ok(calls.every(call => call.method === 'GET'));
  }
  const { impl, calls } = fakeFetch({});
  await assert.rejects(prepareApiSong(createApiClient({ fetch: impl }), song, { acquireBeatSaverAudio: noAudio, importPackages: null }, () => assert.fail()), /cannot import API charts/);
  assert.equal(calls.length, 0);
  const yt = toMenuPlaylist({ id: "x", songs: [{ provider: "youtube", mapId: "abc" }] }).maps[0];
  await assert.rejects(prepareApiSong(createApiClient({ fetch: fakeFetch({}).impl }), yt, { acquireBeatSaverAudio: noAudio, importPackages: async () => assert.fail() }, () => assert.fail()), /provider_not_found/u);
});

test("ordinary guest cache miss requests the server, polls its actual Location, then imports the generated package", async () => {
  const { bundle, audio } = await selectedFixture(), song = toMenuPlaylist(daily).maps[0];
  const calls = [], progress = [], notes = [];
  let packageCalls = 0;
  const api = createApiClient({ fetch: async (input, options = {}) => {
    const path = new URL(input).pathname;
    calls.push(path);
    assert.equal(options.headers.authorization, undefined, "guest stays anonymous");
    if (String(input) === signedAudioUrl) return new Response(audio);
    if (path.endsWith('/audio')) { assert.equal(new URL(input).searchParams.get('as'), 'url'); return Response.json({ url: signedAudioUrl }); }
    if (path.endsWith("/package")) return ++packageCalls === 1 ? Response.json({ code: "provider_not_found" }, { status: 404 }) : Response.json(bundle);
    if (options.method === "POST") {
      assert.deepEqual(JSON.parse(options.body), { provider: song.provider, mapId: song.mapId, via: "daily" });
      return Response.json({ state: "queued", jobId: "unit-job" }, { status: 202, headers: { location: "/v1/requests/unit-job" } });
    }
    assert.equal(path, "/v1/requests/unit-job");
    return Response.json({ state: "done", chartKey: "final-server-key", packageSha256: "final-server-digest" });
  } });
  const selection = { collectionId: "persisted-server-song", packageId: "persisted-server-package" };
  const result = await prepareApiSong(api, song, { acquireBeatSaverAudio: async () => assert.fail('no vendor audio'), importPackages: null,
    onProgress: value => progress.push(value), importConverted: async (received, bytes) => {
      assert.deepEqual(received, bundle); assert.deepEqual(bytes, audio); return selection;
    } }, text => notes.push(text), "daily");
  assert.deepEqual(result, { ...selection, chartKey: "final-server-key" });
  assert.equal(calls.filter(path => path === '/v1/picks').length, 1);
  assert.equal(calls.filter(path => path === '/v1/requests/unit-job').length, 1);
  assert.equal(calls.filter(path => path.endsWith('/package')).length, 2);
  assert.equal(calls.filter(path => path.endsWith('/audio')).length, 2);
  assert.equal(calls.filter(path => path === '/unit-final.ogg').length, 2);
  assert.deepEqual(notes, ["Preparing song on server…"]);
  assert.ok(progress.some(value => value.phase === "job" && value.state === "queued"));
});

test("ordinary server errors, malformed completion and a still-missing package never invoke local fallback", async () => {
  const song = toMenuPlaylist(daily).maps[0];
  for (const failure of ["denied", "failed", "missing-location", "missing-identity", "still-missing"]) {
    let imports = 0;
    const api = createApiClient({ fetch: async (_input, options = {}) => {
      if (options.method !== "POST") return Response.json({ code: "provider_not_found" }, { status: 404 });
      if (failure === "denied") return Response.json({ code: "unauthenticated" }, { status: 401 });
      if (failure === "failed") return Response.json({ state: "failed", error: { code: "unit_generation_failed", message: "unit generation failed" } });
      if (failure === "missing-location") return Response.json({ state: "queued" }, { status: 202 });
      return Response.json({ state: "done", chartKey: "key", ...(failure === "missing-identity" ? {} : { packageSha256: "digest" }) });
    } });
    await assert.rejects(prepareApiSong(api, song, { acquireBeatSaverAudio: async () => assert.fail("no audio"),
      importPackages: async () => { imports++; return { collectionId: "c", packageId: "p" }; } }, text => assert.equal(text, "Preparing song on server…")), failure === "denied" ? /unauthenticated/ : failure === "failed" ? /unit generation failed/ : failure === "missing-location" ? /Location unavailable/ : failure === "missing-identity" ? /identity unavailable/ : /provider_not_found/);
    assert.equal(imports, 0);
  }
});

test("ordinary pending server job cancellation never downloads audio or retries a package", async () => {
  const song = toMenuPlaylist(daily).maps[0], controller = new AbortController(), calls = [];
  const reason = new DOMException("unit stop", "AbortError");
  const api = createApiClient({ fetch: async (input, options = {}) => {
    calls.push(new URL(input).pathname);
    if (options.method === "POST") return Response.json({ state: "queued" }, { status: 202, headers: { location: "/v1/requests/unit-job" } });
    return Response.json({ code: "provider_not_found" }, { status: 404 });
  } });
  await assert.rejects(prepareApiSong(api, song, { signal: controller.signal, acquireBeatSaverAudio: async () => assert.fail(), importPackages: async () => assert.fail(),
    onProgress: value => { if (value.phase === "job") controller.abort(reason); }
  }, () => {}), error => error === reason);
  assert.equal(calls.length, 3, 'one package, one speculative signing GET, one required generation pick');
});

test("ordinary server polling times out without audio, import or device fallback", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const song = toMenuPlaylist(daily).maps[0];
  let polls = 0, packageReads = 0;
  const api = createApiClient({ fetch: async (input, options = {}) => {
    if (options.method === "POST") return Response.json({ state: "queued" }, { status: 202, headers: { location: "/v1/requests/unit-job" } });
    if (new URL(input).pathname.startsWith("/v1/requests/")) { polls++; return Response.json({ state: "leased" }); }
    if (new URL(input).pathname.endsWith('/package')) packageReads++;
    return Response.json({ code: "provider_not_found" }, { status: 404 });
  } });
  const checked = assert.rejects(prepareApiSong(api, song, { acquireBeatSaverAudio: async () => assert.fail("no audio"), importPackages: async () => assert.fail("no import") }, () => {}), /Preparing song on server timed out/);
  try {
    for (let i = 0; i <= 300; i++) { await new Promise(resolve => setImmediate(resolve)); t.mock.timers.tick(1000); }
    await checked;
    assert.equal(polls, 300);
    assert.equal(packageReads, 1);
  } finally { t.mock.timers.reset(); }
});

test("a cached package with unavailable audio is fatal, not a generation miss", async () => {
  const { bundle } = await selectedFixture(), song = toMenuPlaylist(daily).maps[0], calls = [];
  bundle.audioManifest.source.serverDelivered = true;
  const api = createApiClient({ fetch: async (input, options = {}) => {
    assert.notEqual(options.method, "POST");
    calls.push(new URL(input).pathname);
    return String(input).endsWith("/package") ? Response.json(bundle) : new Response(null, { status: 404 });
  } });
  await assert.rejects(prepareApiSong(api, song, { acquireBeatSaverAudio: async () => assert.fail(), importPackages: async () => assert.fail() }, () => assert.fail()), /audio_unavailable/);
  assert.equal(calls.length, 2);
});

for (const selected of [false, true]) test(`BeatSaver ${selected ? 'selected' : 'ordinary'} audio authorizes a URL then fetches exact S3 bytes without bearer or direct API bytes`, async () => {
  const { bundle, audio } = await selectedFixture(), map = toMenuPlaylist(daily).maps[1];
  const recipe = selected ? selectedRecipe('360', 'mixed', false) : null;
  const selector = recipe ? JSON.stringify(recipe.musicalVariants) : null;
  const final = { state: 'done', chartKey: 'signed-final', packageSha256: 'signed-digest', selectedMusicalProfile: recipe?.musicalVariants };
  const calls = [], controller = new AbortController(), progress = [];
  const api = createApiClient({ signedIn: () => true, getToken: () => 'private-api-token', fetch: async (input, options) => {
    const url = new URL(input); calls.push({ url, auth: options.headers.authorization });
    assert.equal(options.signal, controller.signal);
    if (String(input) === signedAudioUrl) {
      assert.equal(options.headers.authorization, undefined, 'S3 request never carries API bearer');
      return new Response(audio);
    }
    assert.equal(options.headers.authorization, 'Bearer private-api-token');
    if (options.method === 'POST') { assert.deepEqual(JSON.parse(options.body).recipe, recipe); return Response.json(final); }
    assert.equal(url.searchParams.get('musicalVariants'), selector);
    if (url.pathname.endsWith('/package')) return Response.json(bundle);
    if (url.pathname.endsWith('/audio')) {
      assert.equal(url.searchParams.get('as'), 'url', 'no direct API audio byte request or redirect');
      return Response.json({ url: signedAudioUrl });
    }
    return Response.json(final);
  } });
  let imports = 0;
  const result = await prepareApiSong(api, map, { recipe, signal: controller.signal, onProgress: value => progress.push(value), importPackages: null,
    importConverted: async (received, bytes) => {
      imports++; assert.deepEqual(received, bundle); assert.deepEqual(bytes, audio);
      return { collectionId: 'signed-collection', packageId: bundle.packages[0].packageId };
    }
  }, () => assert.fail('no fallback'));
  assert.equal(result.packageId, bundle.packages[0].packageId); assert.equal(imports, 1);
  const audioCalls = calls.filter(call => call.url.pathname.endsWith('/audio') || String(call.url) === signedAudioUrl);
  assert.deepEqual(audioCalls.map(call => [call.url.origin, call.url.searchParams.get('as'), call.auth]), [
    ['https://api.aerobeat-workouts.com', 'url', 'Bearer private-api-token'],
    ['https://aerobeat-charts.example', null, undefined]
  ]);
  assert.equal(audioCalls[0].url.searchParams.get('musicalVariants'), selector);
  assert.ok(progress.some(value => value.phase === 'download' && value.loadedBytes === audio.length));
});

for (const selected of [false, true]) for (const failure of ['lookup', 'bytes', 'cancel-lookup']) test(`BeatSaver ${selected ? 'selected' : 'ordinary'} signed audio ${failure} stops without fallback`, async () => {
  const { bundle, audio } = await selectedFixture(), map = toMenuPlaylist(daily).maps[1];
  const recipe = selected ? selectedRecipe() : null, controller = new AbortController();
  const final = { state: 'done', chartKey: 'signed-final', packageSha256: 'signed-digest', selectedMusicalProfile: recipe?.musicalVariants };
  let byteCalls = 0, imports = 0, picks = 0;
  const api = createApiClient({ getToken: () => 'private-api-token', fetch: async (input, options) => {
    const url = new URL(input);
    if (String(input) === signedAudioUrl) { byteCalls++; assert.equal(options.headers.authorization, undefined); return new Response(null, { status: 503 }); }
    assert.equal(options.headers.authorization, 'Bearer private-api-token');
    if (options.method === 'POST') { picks++; return Response.json(final); }
    if (url.pathname.endsWith('/package')) return Response.json(bundle);
    if (url.pathname.endsWith('/audio')) {
      assert.equal(url.searchParams.get('as'), 'url');
      assert.equal(url.searchParams.get('musicalVariants'), recipe ? JSON.stringify(recipe.musicalVariants) : null);
      if (failure === 'cancel-lookup') controller.abort();
      return failure === 'lookup' ? Response.json({ code: 'denied' }, { status: 403 }) : Response.json({ url: signedAudioUrl });
    }
    return Response.json(final);
  } });
  await assert.rejects(prepareApiSong(api, map, { recipe, signal: controller.signal, importPackages: null,
    importConverted: async () => { imports++; assert.fail('failed audio cannot import'); },
  }, () => assert.fail('no ordinary/vendor fallback')), failure === 'cancel-lookup' ? { name: 'AbortError' } : /audio_unavailable/);
  assert.equal(byteCalls, failure === 'bytes' ? 1 : 0); assert.equal(imports, 0); assert.equal(picks, selected ? 1 : 0);
});

test("upload audio authorizes a URL then fetches S3 directly without the API bearer (no cross-origin redirect)", async () => {
  const { bundle } = await selectedFixture();
  const url = "https://aerobeat-charts.example/library-audio/owner/song.ogg?signature=test";
  const { impl, calls } = fakeFetch({
    "/package": { status: 200, body: bundle },
    "/audio?as=url": { status: 200, body: { url } },
    "aerobeat-charts.example": { status: 404 }
  });
  const api = createApiClient({ fetch: impl, getToken: () => "private-api-token" });
  const result = await buildSongPackages(api, { provider: "upload", mapId: "sha" }, { acquireBeatSaverAudio: async () => { throw new Error("not BeatSaver"); }, importPackages: null });
  assert.deepEqual(result, { ok: false, status: 404, reason: "audio_unavailable" });
  assert.deepEqual(calls.map((c) => [c.url, c.auth]), [
    ["https://api.aerobeat-workouts.com/v1/maps/upload/sha/package", "Bearer private-api-token"],
    ["https://api.aerobeat-workouts.com/v1/maps/upload/sha/audio?as=url", "Bearer private-api-token"],
    [url, null]
  ]);
});

test("activity: playlist_play and song_play bodies; guests send nothing; failures ignored", async () => {
  const playlist = toMenuPlaylist(daily);
  assert.deepEqual(activityBody({ kind: "playlist_play", playlist }), { kind: "playlist_play", playlist: daily.id });
  const catalogPlaylist = { id: "1262082", name: "BS", owner: "", source: "beatsaver", cover: null, maps: [] };
  assert.equal(activityBody({ kind: "playlist_play", playlist: catalogPlaylist }), null, "only API playlists have an id the API knows");
  assert.deepEqual(activityBody({ kind: "playlist_play", playlist, finished: { partial: false, points: 48200, durationSec: 1201.4 } }),
    { kind: "playlist_play", playlist: daily.id, completed: true, partial: false, score: { points: 48200 }, durationSec: 1201 }, "activity v3: finished playlist sets bests");
  assert.equal(activityBody({ kind: "playlist_play", playlist, finished: { partial: true, points: 9, durationSec: null } })?.partial, true);
  assert.deepEqual(activityBody({ kind: "song_play", playlist, map: playlist.maps[3], end: "completed", score: 4200, maxCombo: 31, durationSec: 270.6, xr: true }),
    { kind: "song_play", song: "beatsaver:fb", playlist: daily.id, completed: true, input: "vr", durationSec: 271, score: { points: 4200, combo: 31 } });
  const fromCatalog = activityBody({ kind: "song_play", playlist: catalogPlaylist, map: { id: "3E175", name: "", songName: "", artist: "", mapper: "", cover: null }, end: "stopped", score: 0, maxCombo: 0, durationSec: null, xr: false });
  assert.deepEqual(fromCatalog, { kind: "song_play", song: "beatsaver:3e175", completed: false, input: "webcam", score: { points: 0, combo: 0 } });

  const guest = fakeFetch({ "/v1/activity": { status: 201 } });
  recordActivity(createApiClient({ fetch: guest.impl }), { kind: "playlist_play", playlist });
  assert.equal(guest.calls.length, 0);
  const signed = fakeFetch({ "/v1/activity": () => { throw new TypeError("offline"); } });
  recordActivity(createApiClient({ fetch: signed.impl, getToken: () => "tok" }), { kind: "playlist_play", playlist });
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(signed.calls[0].method, "POST");
  assert.equal(signed.calls[0].auth, "Bearer tok");
  assert.deepEqual(signed.calls[0].body, { kind: "playlist_play", playlist: daily.id });
});

test("picks: a signed-in athlete picks a playlist song (via) before its package; guests do not", async () => {
  const song = toMenuPlaylist(daily).maps[1];
  /** @type {unknown[][]} */
  const picks = [];
  const pick = async (/** @type {{provider: string, mapId: string}} */ s, /** @type {string} */ via) => { picks.push([s, via]); };
  const say = () => {};
  const noAudio = async () => { throw new Error("audio must not be fetched"); };
  const { impl } = fakeFetch({ "/package": { status: 403, body: { code: "forbidden_tier" } } });
  await assert.rejects(prepareApiSong(createApiClient({ fetch: impl, getToken: async () => "tok", signedIn: () => true }), song, { acquireBeatSaverAudio: noAudio, importPackages: null, pick }, say, "daily"), /cannot import API charts/);
  assert.deepEqual(picks, [[{ provider: song.provider, mapId: song.mapId }, "daily"]]);
  await assert.rejects(prepareApiSong(createApiClient({ fetch: impl }), song, { acquireBeatSaverAudio: noAudio, importPackages: null, pick }, say), /cannot import API charts/);
  assert.equal(picks.length, 1, "guests send no legacy callback pick");
  // The legacy callback remains nonfatal, but cannot authorize local conversion.
  const failing = async () => { throw new Error("quota"); };
  await assert.rejects(prepareApiSong(createApiClient({ fetch: impl, getToken: async () => "tok", signedIn: () => true }), song, { acquireBeatSaverAudio: noAudio, importPackages: null, pick: failing }, say), /cannot import API charts/);
});

test("selected normal pick polls to final identity and propagates one selector through metadata/package/audio", async () => {
  const { bundle, audio } = await selectedFixture();
  bundle.audioManifest.source.serverDelivered = true;
  const map = toMenuPlaylist(daily).maps[1], recipe = selectedRecipe("360", "mixed", false);
  const selector = JSON.stringify(recipe.musicalVariants), calls = [];
  const final = { state: "done", chartKey: "service-final-360", packageSha256: "service-package-digest", selectedMusicalProfile: recipe.musicalVariants };
  const location = `/v1/requests/selected-result-job?musicalVariants=${encodeURIComponent(selector)}`;
  const api = createApiClient({ getToken: () => "unit-token", fetch: async (input, options = {}) => {
    const url = new URL(input); calls.push([url.pathname, url.searchParams.get("musicalVariants")]);
    if (String(input) === signedAudioUrl) { assert.equal(options.headers.authorization, undefined); return new Response(audio); }
    assert.equal(options.headers.authorization, "Bearer unit-token");
    if (options.method === "POST") {
      assert.deepEqual(JSON.parse(options.body), { provider: map.provider, mapId: map.mapId, via: "daily", recipe });
      return Response.json({ state: "queued", jobId: "base-job", chartKey: "not-the-final-profile", selectedMusicalProfile: recipe.musicalVariants }, { status: 202, headers: { location } });
    }
    assert.equal(url.searchParams.get("musicalVariants"), selector);
    if (url.pathname.includes("/requests/")) { assert.equal(url.pathname + url.search, location, "follow the exact returned Location, not jobId"); return Response.json(final); }
    if (url.pathname.endsWith("/package")) return Response.json(bundle);
    if (url.pathname.endsWith('/audio')) { assert.equal(url.searchParams.get('as'), 'url'); return Response.json({ url: signedAudioUrl }); }
    return Response.json(final);
  } });
  const batches = [];
  const result = await prepareApiSong(api, map, {
    recipe, acquireBeatSaverAudio: async () => assert.fail("use service-delivered audio"),
    pick: async () => assert.fail("legacy callback loses the job response"),
    importPackages: packages => persistPackages({ putCollection: async batch => { batches.push(batch); } }, packages, { sourceProvider: map.provider, sourceId: map.mapId, songName: map.songName })
  }, () => assert.fail("no fallback"), "daily");
  assert.equal(result.packageId, bundle.packages[0].packageId);
  assert.equal(result.chartKey, final.chartKey);
  assert.equal(batches.length, 1);
  assert.deepEqual(calls.map(([path]) => path), ["/v1/picks", "/v1/requests/selected-result-job", `/v1/maps/${map.provider}/${map.mapId}`, `/v1/maps/${map.provider}/${map.mapId}/package`, `/v1/maps/${map.provider}/${map.mapId}/audio`, '/unit-final.ogg']);
});

for (const denied of [false, true]) test(`ordinary legacy pick ${denied ? 'failure' : 'success'} overlaps package/signing/bytes without duplicate pick or early publication`, async () => {
  const { bundle, audio } = await selectedFixture(), map = toMenuPlaylist(daily).maps[1];
  let resolvePackage, settlePick, bytesStarted;
  const pkg = new Promise(resolve => { resolvePackage = resolve; });
  const pick = new Promise((resolve, reject) => { settlePick = () => denied ? reject(new Error('nonfatal pick denied')) : resolve(undefined); });
  const bytesReady = new Promise(resolve => { bytesStarted = resolve; });
  let picks = 0, imports = 0;
  const controller = new AbortController();
  const api = createApiClient({ signedIn: () => true, getToken: () => 'unit', fetch: async (input, options) => {
    assert.equal(options.signal, controller.signal);
    assert.notEqual(options.method, 'POST', 'legacy pick callback is not submitted a second time');
    const url = new URL(input);
    if (String(input) === signedAudioUrl) { assert.equal(options.headers.authorization, undefined); bytesStarted(); return new Response(audio); }
    assert.equal(options.headers.authorization, 'Bearer unit');
    if (url.pathname.endsWith('/package')) return pkg;
    assert.equal(url.searchParams.get('as'), 'url');
    return Response.json({ url: signedAudioUrl });
  } });
  const pending = prepareApiSong(api, map, { signal: controller.signal,
    pick: async (_song, _via, signal) => { picks++; assert.equal(signal, controller.signal); return pick; },
    importPackages: null, importConverted: async (received, bytes) => { imports++; assert.deepEqual(received, bundle); assert.deepEqual(bytes, audio); return { collectionId: 'ordinary-overlap', packageId: bundle.packages[0].packageId }; }
  }, () => assert.fail('no fallback'));
  await bytesReady;
  assert.equal(picks, 1); assert.equal(imports, 0, 'S3 bytes proceed while package and pick remain unresolved');
  resolvePackage(Response.json(bundle));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(imports, 0, 'legacy pick semantics still settle before publication');
  settlePick();
  assert.equal((await pending).packageId, bundle.packages[0].packageId);
  assert.equal(picks, 1); assert.equal(imports, 1);
});

test("selected metadata/package transports overlap only after actual poll DONE and reuse the exact package", { timeout: 5000 }, async () => {
  for (const packageFirst of [true, false]) {
    const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };
    const pick = deferred(), poll = deferred(), pollEntered = deferred(), metadata = deferred(), pkg = deferred(), bothIssued = deferred(), bytesIssued = deferred();
    const { bundle, audio } = await selectedFixture(`overlap-${packageFirst}`), map = toMenuPlaylist(daily).maps[1];
    const recipe = selectedRecipe("360", "mixed", false), selector = JSON.stringify(recipe.musicalVariants);
    const final = { state: "done", chartKey: "exact-selected-chart", packageSha256: "exact-selected-digest", selectedMusicalProfile: recipe.musicalVariants };
    const location = `/v1/requests/exact-selected-job?musicalVariants=${encodeURIComponent(selector)}`;
    const calls = []; let audioCalls = 0, imports = 0;
    const controller = new AbortController();
    const api = createApiClient({ getToken: () => "unit", fetch: async (input, options = {}) => {
      const url = new URL(input); calls.push(url.pathname);
      assert.equal(options.signal, controller.signal);
      if (String(input) === signedAudioUrl) { audioCalls++; bytesIssued.resolve(); assert.equal(options.headers.authorization, undefined); return new Response(audio); }
      assert.equal(options.headers.authorization, "Bearer unit");
      if (options.method === "POST") { assert.deepEqual(JSON.parse(options.body), { provider: map.provider, mapId: map.mapId, via: "daily", recipe }); return pick.promise; }
      assert.equal(url.searchParams.get("musicalVariants"), selector);
      if (url.pathname.includes("/requests/")) { assert.equal(url.pathname + url.search, location); pollEntered.resolve(); return poll.promise; }
      if (url.pathname.endsWith('/audio')) { assert.equal(url.searchParams.get('as'), 'url'); return Response.json({ url: signedAudioUrl }); }
      if (calls.length === 4) bothIssued.resolve();
      return url.pathname.endsWith("/package") ? pkg.promise : metadata.promise;
    } });
    const selection = { collectionId: "exact-collection", packageId: bundle.packages[0].packageId };
    const ports = { recipe, signal: controller.signal, acquireBeatSaverAudio: async () => assert.fail('no vendor audio'), importPackages: null };
    // Exercise both the materialized-package and converted-song import paths.
    if (packageFirst) ports.importConverted = async (received, bytes) => { imports++; assert.deepEqual(received, bundle); assert.deepEqual(bytes, audio); return selection; };
    else ports.importPackages = async (packages, source) => {
      imports++;
      const stored = await persistPackages({ putCollection: async () => {} }, packages, source);
      assert.equal(stored.packageId, selection.packageId);
      return selection;
    };
    const pending = prepareApiSong(api, map, ports, () => assert.fail("no fallback"), "daily");
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, ["/v1/picks"], "unresolved picks must not acquire selected assets");
    pick.resolve(Response.json({ state: "queued", selectedMusicalProfile: recipe.musicalVariants }, { status: 202, headers: { location } }));
    await pollEntered.promise;
    assert.deepEqual(calls, ["/v1/picks", "/v1/requests/exact-selected-job"], "unresolved poll must not acquire assets");
    poll.resolve(Response.json(final));
    await bothIssued.promise;
    await bytesIssued.promise;
    assert.equal(audioCalls, 1, 'signed URL and S3 bytes proceed with metadata and package both pending'); assert.equal(imports, 0);
    if (packageFirst) pkg.resolve(Response.json(bundle)); else metadata.resolve(Response.json(final));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(audioCalls, 1, 'transport overlaps, but incomplete metadata or package still prevents rendering/import');
    assert.equal(imports, 0);
    if (packageFirst) metadata.resolve(Response.json(final)); else pkg.resolve(Response.json(bundle));
    assert.deepEqual(await pending, { ...selection, chartKey: final.chartKey });
    assert.equal(audioCalls, 1); assert.equal(imports, 1);
    assert.deepEqual(calls, ["/v1/picks", "/v1/requests/exact-selected-job", `/v1/maps/${map.provider}/${map.mapId}`, `/v1/maps/${map.provider}/${map.mapId}/package`, `/v1/maps/${map.provider}/${map.mapId}/audio`, '/unit-final.ogg'], "no duplicate package read");
  }
});

test("overlapped selected metadata mismatch, denials and cancellation cannot materialize or import", { timeout: 3000 }, async () => {
  for (const failure of ["chart", "digest", "profile", "metadata-denied", "package-denied", "cancel"]) {
    let resolveMetadata, resolvePackage, issued, resolveBytes, bytesIssued;
    const lateBytes = new Promise(resolve => { resolveBytes = resolve; });
    const audioStarted = new Promise(resolve => { bytesIssued = resolve; });
    const metadata = new Promise(resolve => { resolveMetadata = resolve; }), pkg = new Promise(resolve => { resolvePackage = resolve; });
    const ready = new Promise(resolve => { issued = resolve; });
    const controller = new AbortController(), recipe = selectedRecipe(), map = toMenuPlaylist(daily).maps[1];
    const { bundle, audio } = await selectedFixture();
    const final = { state: "done", chartKey: "exact-chart", packageSha256: "exact-digest", selectedMusicalProfile: recipe.musicalVariants };
    let reads = 0;
    const api = createApiClient({ getToken: () => "unit", fetch: async (input, options = {}) => {
      if (options.method === "POST") return Response.json(final);
      assert.equal(options.signal, controller.signal);
      if (String(input) === signedAudioUrl) { assert.equal(options.headers.authorization, undefined); bytesIssued(); return lateBytes; }
      if (new URL(input).pathname.endsWith('/audio')) { assert.equal(new URL(input).searchParams.get('as'), 'url'); return Response.json({ url: signedAudioUrl }); }
      if (++reads === 2) issued();
      return new URL(input).pathname.endsWith("/package") ? pkg : metadata;
    } });
    const pending = prepareApiSong(api, map, { recipe, signal: controller.signal,
      acquireBeatSaverAudio: async () => assert.fail("invalid metadata must prevent audio/render"),
      decode: async () => assert.fail("invalid metadata must prevent decode"),
      importPackages: async () => assert.fail("no materialized import"),
      importConverted: async () => assert.fail("no converted import")
    }, () => assert.fail("no fallback"));
    const reason = new DOMException("overlap cancelled", "AbortError");
    const rejected = assert.rejects(pending, failure === "cancel" ? error => error === reason : failure === "profile" ? /profile mismatch/ : failure.endsWith("denied") ? /unit denied/ : /identity mismatch/);
    await ready; await audioStarted;
    resolvePackage(failure === "package-denied" ? Response.json({ message: "unit denied" }, { status: 403 }) : Response.json(bundle));
    await new Promise(resolve => setImmediate(resolve));
    if (failure === "cancel") controller.abort(reason);
    else resolveMetadata(failure === "metadata-denied" ? Response.json({ message: "unit denied" }, { status: 403 }) : Response.json({ ...final,
      ...(failure === "chart" ? { chartKey: "other-chart" } : failure === "digest" ? { packageSha256: "other-digest" } : failure === "profile" ? { selectedMusicalProfile: { ...recipe.musicalVariants, knees: false } } : {}) }));
    await rejected;
    // A late successful response after cancellation still cannot reach rendering/import.
    if (failure === "cancel") resolveMetadata(Response.json(final));
    resolveBytes(new Response(audio));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(reads, 2);
  }
});

test("selected profiles isolate request and genuine imported final package identities while retaining original audio", async () => {
  const map = toMenuPlaylist(daily).maps[1], results = [], keys = [], batches = [];
  for (const recipe of [selectedRecipe("90", "flow", true), selectedRecipe("360", "boxing", false)]) {
    const { bundle, audio } = await selectedFixture(`unit-service-${recipe.musicalVariants.lane}`);
    const final = { state: "done", chartKey: `unit-chart-${recipe.musicalVariants.lane}`, packageSha256: `unit-digest-${recipe.musicalVariants.lane}`, selectedMusicalProfile: recipe.musicalVariants };
    const api = createApiClient({ getToken: () => "unit", fetch: async (input, options = {}) => {
      const url = new URL(input);
      if (String(input) === signedAudioUrl) { assert.equal(options.headers.authorization, undefined); return new Response(audio); }
      if (options.method === "POST") return Response.json(final);
      assert.equal(url.searchParams.get("musicalVariants"), JSON.stringify(recipe.musicalVariants));
      if (url.pathname.endsWith('/audio')) { assert.equal(url.searchParams.get('as'), 'url'); return Response.json({ url: signedAudioUrl }); }
      return Response.json(url.pathname.endsWith("/package") ? bundle : final);
    } });
    keys.push(apiSongPreparationKey(map, recipe));
    results.push(await prepareApiSong(api, map, { recipe,
      acquireBeatSaverAudio: async () => assert.fail('no vendor audio'),
      importPackages: (packages, source) => persistPackages({ putCollection: async batch => { batches.push(batch); } }, packages, source)
    }, () => assert.fail("no fallback")));
  }
  assert.notEqual(keys[0], keys[1]);
  assert.notEqual(results[0].collectionId, results[1].collectionId);
  assert.notEqual(results[0].packageId, results[1].packageId);
  assert.notEqual(results[0].chartKey, results[1].chartKey);
  assert.equal(batches[0].assets[0].contentHash, batches[1].assets[0].contentHash, "immutable original audio can be shared");
  for (const recipe of [selectedRecipe("90", "boxing", true), selectedRecipe("90", "flow", false), selectedRecipe("off", "flow", true)]) assert.notEqual(apiSongPreparationKey(map, recipe), keys[0]);
  assert.equal(apiSongPreparationKey(map, { musicalVariants: { profile: "selected-v1", mode: "flow", lane: "90" } }), keys[0], "knees default On");
  assert.throws(() => apiSongPreparationKey(map, selectedRecipe("ninety")), /invalid selected-v1/);
});

test("selected failures never fall back: denied pick, job error, mismatched identity, empty family, package/export/audio errors", async () => {
  const map = toMenuPlaylist(daily).maps[1], recipe = selectedRecipe();
  const final = { state: "done", chartKey: "final", packageSha256: "digest", selectedMusicalProfile: recipe.musicalVariants };
  for (const failure of ["pick", "job", "identity", "empty", "package", "export", "audio"]) {
    const { bundle, audio } = await selectedFixture();
    let imported = 0;
    const api = createApiClient({ getToken: () => "unit", fetch: async (input, options = {}) => {
      const path = new URL(input).pathname;
      if (String(input) === signedAudioUrl) { assert.equal(options.headers.authorization, undefined); return new Response(failure === 'audio' ? new Uint8Array(128) : audio); }
      if (options.method === "POST") return failure === "pick" ? Response.json({ code: "forbidden_tier", message: "selection denied" }, { status: 403 }) : failure === "job" ? Response.json({ state: "queued", jobId: "j" }, { status: 202, headers: { location: `/v1/requests/j?musicalVariants=${encodeURIComponent(JSON.stringify(recipe.musicalVariants))}` } }) : Response.json(final);
      if (path.includes("/requests/")) return Response.json({ state: "failed", error: "unit generation fault" });
      if (path.endsWith("/package")) {
        if (failure === "package") return Response.json({ code: "generation_failed", message: "unit generation fault" }, { status: 422 });
        if (failure === "empty") bundle.packages = [];
        return Response.json(bundle);
      }
      if (path.endsWith('/audio')) { assert.equal(new URL(input).searchParams.get('as'), 'url'); return Response.json({ url: signedAudioUrl }); }
      return Response.json(failure === "identity" ? { ...final, chartKey: "ordinary-or-other-profile" } : final);
    } });
    await assert.rejects(prepareApiSong(api, map, { recipe, importPackages: null,
      acquireBeatSaverAudio: async () => assert.fail('no vendor audio'),
      importConverted: async () => { imported++; throw Object.assign(new Error("unit export refused"), { stage: "export" }); }
    }, () => assert.fail("selected request must not suggest ordinary import")), failure === "job" || failure === "package" ? /unit generation fault/ : failure === "pick" ? /selection denied/ : failure === "identity" ? /identity mismatch/ : failure === "empty" ? /family unavailable/ : failure === "audio" ? /does not match/ : /unit export refused/);
    assert.equal(imported, failure === "export" ? 1 : 0);
  }
  const api = createApiClient({ fetch: async () => assert.fail("guest must not submit") });
  await assert.rejects(prepareApiSong(api, map, { recipe, importPackages: null, acquireBeatSaverAudio: async () => assert.fail() }, () => assert.fail()), /Sign in/);
});

test("ready200 negative lane availability rejects positive choices before package processing/import with no fallback", async () => {
  const map = toMenuPlaylist(daily).maps[1];
  for (const lane of ["90", "360"]) {
    const recipe = selectedRecipe(lane, "mixed", true), calls = [];
    const ready = { state: "done", selectedMusicalProfile: recipe.musicalVariants, chartKey: `unit-negative-${lane}`, packageSha256: "unit-valid-carrier", laneChangesAvailable: false, message: "no lane changes available for this song" };
    const api = createApiClient({ getToken: () => "unit", fetch: async (input, options = {}) => {
      const url = new URL(input); calls.push(url.pathname);
      if (options.method === "POST") assert.deepEqual(JSON.parse(options.body).recipe, recipe);
      else { assert.ok([`/v1/maps/${map.provider}/${map.mapId}`, `/v1/maps/${map.provider}/${map.mapId}/package`, `/v1/maps/${map.provider}/${map.mapId}/audio`].includes(url.pathname)); assert.equal(url.searchParams.get("musicalVariants"), JSON.stringify(recipe.musicalVariants)); }
      return Response.json(ready, { status: 200 });
    } });
    await assert.rejects(prepareApiSong(api, map, { recipe,
      acquireBeatSaverAudio: async () => assert.fail("negative availability must not acquire audio"),
      importPackages: async () => assert.fail("negative availability must not import or offer Play"),
      importConverted: async () => assert.fail("negative availability must not import carrier")
    }, () => assert.fail("negative availability must not suggest ordinary fallback")), { message: "no lane changes available for this song" });
    assert.deepEqual(calls, ['/v1/picks', `/v1/maps/${map.provider}/${map.mapId}`, `/v1/maps/${map.provider}/${map.mapId}/package`, `/v1/maps/${map.provider}/${map.mapId}/audio`]);
  }
});

test("ready selected profile echoes must match exactly on POST, metadata and poll; missing Location cannot become bare polling", async () => {
  const map = toMenuPlaylist(daily).maps[1], recipe = selectedRecipe();
  const final = { state: "done", chartKey: "unit-final", packageSha256: "unit-digest", selectedMusicalProfile: recipe.musicalVariants };
  for (const failure of ["missing-post-profile", "wrong-post-profile", "extra-profile-key", "wrong-metadata-profile", "missing-poll-profile", "missing-location", "bare-location"]) {
    let calls = 0;
    const api = createApiClient({ getToken: () => "unit", fetch: async (input, options = {}) => {
      calls++;
      const url = new URL(input);
      if (options.method === "POST") {
        if (failure === "bare-location") return Response.json({ state: "queued", jobId: "shared-base" }, { status: 202, headers: { location: "/v1/requests/shared-base" } });
        if (failure === "missing-location") return Response.json({ state: "queued", jobId: "shared-base" }, { status: 202 });
        if (failure === "missing-poll-profile") return Response.json({ state: "queued", jobId: "shared-base" }, { status: 202, headers: { location: `/v1/requests/shared-base?musicalVariants=${encodeURIComponent(JSON.stringify(recipe.musicalVariants))}` } });
        if (failure === "missing-post-profile") return Response.json({ ...final, selectedMusicalProfile: undefined });
        if (failure === "wrong-post-profile") return Response.json({ ...final, selectedMusicalProfile: { ...recipe.musicalVariants, lane: "off" } });
        if (failure === "extra-profile-key") return Response.json({ ...final, selectedMusicalProfile: { ...recipe.musicalVariants, annotation: "not-a-wire-field" } });
        return Response.json(final);
      }
      assert.ok(!url.pathname.endsWith("/package") || failure === "wrong-metadata-profile", "only validated DONE permits overlapping acquisition");
      return Response.json(failure === "missing-poll-profile" ? { ...final, selectedMusicalProfile: undefined } : { ...final, selectedMusicalProfile: { ...recipe.musicalVariants, knees: false } });
    } });
    await assert.rejects(prepareApiSong(api, map, { recipe, acquireBeatSaverAudio: async () => assert.fail("no audio"), importPackages: async () => assert.fail("no import") }, () => assert.fail("no fallback")), failure === "missing-location" ? /Location unavailable/ : failure === "bare-location" ? /Location profile mismatch/ : /profile mismatch or unavailable/);
    assert.equal(calls, failure === "wrong-metadata-profile" ? 4 : failure === "missing-poll-profile" ? 2 : 1);
  }
});

test("normal foreground prepare keeps lanes Off with knees On playable despite negative lane availability", async () => {
  const { bundle, audio } = await selectedFixture(), map = toMenuPlaylist(daily).maps[1], recipe = selectedRecipe("off", "mixed", true);
  bundle.audioManifest.source.serverDelivered = true;
  const final = { state: "done", chartKey: "unit-wrapper-final", packageSha256: "unit-wrapper-digest", selectedMusicalProfile: recipe.musicalVariants, laneChangesAvailable: false, message: "no lane changes available for this song" };
  const selection = { collectionId: "unit-imported", packageId: bundle.packages[0].packageId };
  let imports = 0;
  const content = createApiContent({ search: "", signedIn: () => true, getToken: async () => "unit",
    game: { prepareConvertedSong: async (received, bytes, source, options) => {
        imports++;
        const family = await prepareConvertedSongInMemory(received, bytes, source, options);
        assert.deepEqual(family.song, audio);
        assert.equal(family.packageId, bundle.packages[0].packageId);
        return selection;
      },
      importAuthoredPackages: () => assert.fail('normal memory path does not export') },
    say: () => assert.fail("no fallback"), fetch: async (input, options = {}) => {
      const url = new URL(input);
      if (String(input) === signedAudioUrl) { assert.equal(options.headers.authorization, undefined); return new Response(audio); }
      if (options.method === "POST") { assert.deepEqual(JSON.parse(options.body).recipe, recipe); return Response.json(final); }
      assert.equal(url.searchParams.get("musicalVariants"), JSON.stringify(recipe.musicalVariants));
      if (url.pathname.endsWith('/audio')) { assert.equal(url.searchParams.get('as'), 'url'); return Response.json({ url: signedAudioUrl }); }
      return Response.json(url.pathname.endsWith("/package") ? bundle : final);
    }
  });
  assert.equal(content.preparationKey(map, recipe), apiSongPreparationKey(map, recipe));
  assert.deepEqual(await content.prepare(map, "playlist", { recipe }), { ...selection, chartKey: final.chartKey });
  assert.equal(imports, 1);
});

test("selected polling cancellation does not acquire an ordinary package", async () => {
  const controller = new AbortController(), map = toMenuPlaylist(daily).maps[1];
  let calls = 0;
  const api = createApiClient({ getToken: () => "unit", fetch: async (_input, options) => {
    calls++;
    assert.equal(options.signal, controller.signal);
    controller.abort();
    return Response.json({ state: "queued", jobId: "abandoned" }, { status: 202, headers: { location: `/v1/requests/abandoned?musicalVariants=${encodeURIComponent(JSON.stringify(selectedRecipe().musicalVariants))}` } });
  } });
  await assert.rejects(prepareApiSong(api, map, { recipe: selectedRecipe(), signal: controller.signal,
    importPackages: async () => assert.fail("cancelled"), acquireBeatSaverAudio: async () => assert.fail("cancelled")
  }, () => assert.fail("cancellation cannot fall back")), { name: "AbortError" });
  assert.equal(calls, 1);
});

for (const background of [false, true]) test(`browser API uses native memory preparation with exact selected final identity (${background ? "prefetch" : "foreground"})`, async () => {
  const { bundle, audio } = await selectedFixture();
  bundle.audioManifest.source.serverDelivered = true;
  const before = structuredClone(bundle), map = toMenuPlaylist(daily).maps[1];
  const recipe = selectedRecipe("360", "mixed", false), controller = new AbortController(), seen = [];
  const final = { state: "done", chartKey: "native-memory-final", packageSha256: "native-memory-digest", selectedMusicalProfile: recipe.musicalVariants };
  const game = {
    async prepareConvertedSong(received, song, source, options) {
      const family = await prepareConvertedSongInMemory(received, song, source, options);
      seen.push({ family, options });
      return { collectionId: family.collectionId, packageId: family.packageId };
    },
    importAuthoredPackages: () => assert.fail("memory path must not export or persist"),
    refreshLibrary: () => assert.fail("memory native boundary owns publication")
  };
  const content = createApiContent({ game, say: () => assert.fail("no fallback"), search: "", getToken: async () => "unit", signedIn: () => true,
    fetch: async (input, options = {}) => {
      const url = new URL(input);
      if (String(input) === signedAudioUrl) { assert.equal(options.headers.authorization, undefined); return new Response(audio); }
      if (options.method === "POST") { assert.deepEqual(JSON.parse(options.body).recipe, recipe); return Response.json(final); }
      assert.equal(url.searchParams.get("musicalVariants"), JSON.stringify(recipe.musicalVariants));
      if (url.pathname.endsWith("/package")) return Response.json(bundle);
      if (url.pathname.endsWith('/audio')) { assert.equal(url.searchParams.get('as'), 'url'); return Response.json({ url: signedAudioUrl }); }
      return Response.json(final);
    }
  });
  const result = await content.prepare(map, "daily", { signal: controller.signal, background, recipe });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].options.signal, controller.signal);
  assert.equal(seen[0].options.deferRefresh, background);
  assert.deepEqual(seen[0].family.song, audio, "retain one verified server-final audio asset");
  assert.deepEqual(bundle, before);
  assert.equal(result.packageId, bundle.packages[0].packageId);
  assert.equal(result.chartKey, final.chartKey);
  assert.equal(result.collectionId, seen[0].family.collectionId);
});

test("premium playlists: archive newest first and For You slots; failures give empty lists", async () => {
  const p = (/** @type {string} */ id, /** @type {string} */ date) => ({ ...daily, id, title: id, date });
  /** @type {Record<string, {status: number, body: unknown}>} */
  const routes = { "/v1/playlists": { status: 200, body: { playlists: [p("old", "2026-11-01"), p("new", "2026-11-30"), { ...p("empty", "2026-12-01"), songs: [] }] } }, "/v1/playlists/mine": { status: 200, body: { name: "For You", playlists: [{ slot: "recommended", title: "Recommended", playlist: p("rec", "2026-11-15") }, { slot: "popular", title: "Popular", playlist: null }] } } };
  const got = await fetchPremiumPlaylists(async (path) => routes[path] ?? { status: 404, body: null });
  assert.deepEqual(got.archive.map((x) => x.id), ["new", "old"]);
  assert.deepEqual(got.forYou.map((x) => [x.slot, x.title, x.playlist.id]), [["recommended", "Recommended", "rec"]]);
  const denied = await fetchPremiumPlaylists(async () => { throw Object.assign(new Error("forbidden"), { status: 403 }); });
  assert.deepEqual(denied, { archive: [], forYou: [] });
  const paths = [];
  const guest = await fetchPremiumPlaylists(async path => { paths.push(path); return routes[path]; }, { signedIn: false });
  assert.deepEqual(paths, ['/v1/playlists'], 'public music is fetched without requesting a private account list');
  assert.deepEqual(guest.archive.map(p => p.id), ['new', 'old']);
  assert.deepEqual(guest.forYou, []);
});
