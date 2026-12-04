// @ts-check
// Explicit per-run numeric sharing only. No diagnostic capture consent, local cache,
// parsing/rendering, background upload, credential handling or entitlement overrides.
import { ghostBestKey } from "./ghost-playback.js";
import { playMovementRecordingSchema, playMovementRecordingVersion } from "./play-movement-recording.js";
import { XR_CAPTURE_FORMAT, XR_CAPTURE_VERSION } from "./xr-capture.js";

export const GHOST_SHARE_MAX_BYTES = 10 * 1024 * 1024;
const fields = ["package", "variant", "chart", "mode", "ruleset", "recipe", "mapHash", "scoreIdentityHash", "modifiers", "inputKind", "gameSetup"];
const failure = (code, message, status = 0) => Object.assign(new Error(message), { code, status });
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const text = value => typeof value === "string" && value.length > 0;
const byteSize = value => Number.isSafeInteger(value) && value > 0 && value <= GHOST_SHARE_MAX_BYTES;

/** Same identity as the local best key, with the frozen API DTO field names.
 * Returns null when the existing key cannot be made. No source object is mutated. */
export function ghostCompatibleIdentity(content, inputKind, gameSetup) {
  const key = ghostBestKey(content, inputKind, gameSetup);
  if (key === null) return null;
  const tuple = JSON.parse(key);
  return Object.fromEntries(fields.map((name, i) => [name, tuple[i]]));
}

function copyIdentity(value) {
  // Authored charts have no recipe; the local key and canonical API DTO retain null.
  if (!object(value) || !fields.slice(0, 8).every(name => name === "recipe" ? value[name] === null || text(value[name]) : text(value[name])) ||
      !["flow", "boxing"].includes(value.mode) || !["camera", "xr"].includes(value.inputKind) ||
      !Array.isArray(value.modifiers) || !value.modifiers.every(text) || !object(value.gameSetup)) {
    throw failure("invalid_identity", "A complete matching chart/source/setup identity is required");
  }
  const copy = JSON.parse(JSON.stringify(Object.fromEntries(fields.map(name => [name, value[name]]))));
  copy.modifiers.sort();
  return copy;
}
// Object field order is not meaningful after a server JSON round trip; array
// order stays meaningful except modifiers, which copyIdentity sorts on a copy.
const identityKey = value => JSON.stringify(copyIdentity(value), (_key, v) => object(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
function recording(format, schemaVersion, identity) {
  if (!(format === playMovementRecordingSchema && schemaVersion === playMovementRecordingVersion && identity.inputKind === "camera") &&
      !(format === XR_CAPTURE_FORMAT && schemaVersion === XR_CAPTURE_VERSION && identity.inputKind === "xr")) {
    throw failure("unsupported_capture", "Only numeric webcam v2 or XR v1 recordings with their matching input kind can be shared");
  }
}

/** Adapter over createAeroWebApi's existing request/athlete interface.
 * shareRun requires an explicit true opt-in for EACH complete run. The caller owns
 * the durable Blob lifetime and stable requestId for retrying the same run.
 * find returns DTOs; download returns { ...DTO, blob } for existing readers.
 * Owner download/withdraw remain usable after downgrade. Server authorization is
 * authoritative; only friend discovery/download additionally require paid/admin. */
export function createGhostSharing({ api, fetch: fetchObject = globalThis.fetch }) {
  const signedIn = () => {
    if (!text(api.athlete?.athleteId)) throw failure("unauthenticated", "Sign in to use shared ghosts", 401);
    return api.athlete;
  };
  const paid = () => {
    const athlete = signedIn();
    if (!["paid", "admin"].includes(athlete.tier)) throw failure("forbidden_tier", "Friend ghosts require Pro", 403);
    return athlete;
  };
  const idPath = id => { if (!text(id)) throw failure("invalid_request", "A ghostId is required"); return `/v1/ghosts/${encodeURIComponent(id)}`; };
  const request = async (path, options) => {
    const result = await api.request(path, options);
    // createAeroWebApi deliberately returns 404, rather than throwing it.
    if (!result || result.status < 200 || result.status >= 300 || !object(result.body)) {
      throw failure(result?.body?.code ?? "invalid_response", result?.body?.message ?? "Ghost API request failed", result?.status ?? 0);
    }
    return result.body;
  };
  return Object.freeze({
    async shareRun({ requestId, shareWithFriends, completed, format, schemaVersion, compatibleIdentity, score, blob }) {
      if (shareWithFriends !== true) throw failure("consent_required", "Choose sharing explicitly for this run");
      if (completed !== true) throw failure("incomplete_capture", "Only completed runs can be shared");
      signedIn();
      const identity = copyIdentity(compatibleIdentity);
      recording(format, schemaVersion, identity);
      if (!text(requestId) || !Number.isFinite(score) || score < 0) throw failure("invalid_request", "A stable requestId and nonnegative finite score are required");
      if (!(blob instanceof Blob) || !byteSize(blob.size)) throw failure("invalid_size", "The numeric gzip Blob must be nonempty and at most 10 MiB");
      if (!["", "application/gzip", "application/x-gzip", "application/octet-stream"].includes(blob.type)) throw failure("unsupported_capture", "Video, audio and other media are not ghost captures");
      const upload = await request("/v1/ghosts", { method: "POST", body: { requestId, shareWithFriends: true, completed: true, format, schemaVersion, byteSize: blob.size, compatibleIdentity: identity, score } });
      if (!text(upload.ghostId) || !text(upload.uploadUrl) || upload.byteSize !== blob.size || !byteSize(upload.maxBytes) || upload.maxBytes < blob.size) throw failure("invalid_response", "Ghost upload allocation does not match this recording");
      const put = await fetchObject(upload.uploadUrl, { method: "PUT", credentials: "omit", headers: { "content-type": "application/octet-stream" }, body: blob });
      if (!put.ok) throw failure("upload_failed", `Ghost object upload failed (${put.status})`, put.status);
      const result = await request(`${idPath(upload.ghostId)}/complete`, { method: "POST", body: {} });
      if (result.ghostId !== upload.ghostId || result.published !== true) throw failure("invalid_response", "Ghost publication was not confirmed");
      return result;
    },
    async listOwned() {
      signedIn();
      const result = await request("/v1/ghosts", { method: "GET" });
      if (!Array.isArray(result.ghosts)) throw failure("invalid_response", "Owned ghosts did not return a list");
      return result.ghosts;
    },
    async find(compatibleIdentity) {
      paid();
      const identity = copyIdentity(compatibleIdentity);
      const result = await request("/v1/friends/ghosts/find", { method: "POST", body: { compatibleIdentity: identity } });
      if (!Array.isArray(result.ghosts)) throw failure("invalid_response", "Ghost search did not return a list");
      return result.ghosts;
    },
    async download(ghostId, expectedIdentity) {
      signedIn();
      const expected = identityKey(expectedIdentity);
      const result = await request(idPath(ghostId), { method: "GET" });
      if (!text(result.athleteId)) throw failure("invalid_response", "Ghost owner identity is missing");
      if (result.athleteId !== signedIn().athleteId) paid();
      if (result.ghostId !== ghostId || identityKey(result.compatibleIdentity) !== expected) throw failure("incompatible_ghost", "Ghost does not match the expected chart/source/setup identity");
      recording(result.format, result.schemaVersion, result.compatibleIdentity);
      if (!byteSize(result.byteSize) || !text(result.downloadUrl)) throw failure("invalid_response", "Ghost download metadata is incomplete or exceeds 10 MiB");
      const response = await fetchObject(result.downloadUrl, { method: "GET", credentials: "omit" });
      if (!response.ok) throw failure("download_failed", `Ghost object download failed (${response.status})`, response.status);
      const blob = await response.blob();
      if (!byteSize(blob.size) || blob.size !== result.byteSize) throw failure("invalid_size", "Downloaded ghost bytes do not match the declared recording size");
      return { ...result, blob };
    },
    async withdraw(ghostId) {
      signedIn();
      return request(idPath(ghostId), { method: "DELETE" });
    }
  });
}
