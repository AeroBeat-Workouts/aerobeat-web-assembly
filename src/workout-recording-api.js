// @ts-check
/** Private workout API transport. Payloads and successful JSON responses pass through unchanged.
 * No retries, recording buffers, UI state, or assumptions about backend payload fields.
 */
export class WorkoutRecordingApiError extends Error {
  constructor(code, status = 0) {
    super(`Workout recording request failed (${code}).`);
    this.name = "WorkoutRecordingApiError";
    this.code = code;
    this.status = status;
  }
}

const failure = (code, status = 0) => new WorkoutRecordingApiError(code, status);
const aborted = () => failure("aborted");

function idSegment(id) {
  if (typeof id !== "string" || !id.trim() || id === "." || id === "..") throw failure("invalid_id");
  try { return encodeURIComponent(id); } catch { throw failure("invalid_id"); }
}

function safeUrl(value, origin, upload = false) {
  let url;
  try { url = new URL(value, origin || undefined); } catch { throw failure("invalid_url"); }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const sameOrigin = origin && url.origin === origin;
  if (url.username || url.password || url.hash ||
      (url.protocol !== "https:" && !(url.protocol === "http:" && sameOrigin && (!upload || local)))) {
    throw failure("invalid_url");
  }
  return url;
}

/**
 * Each method takes a final {signal} option; POST bodies are supplied by the caller.
 * apiBase is the API root, not the workout-recordings prefix. origin defaults to
 * the page origin; an explicit origin enables same-origin local tests in Node.
 * signOut() permanently closes this instance and aborts all active requests.
 * uploadChunk(uploadUrl, bytes, {contentType, signal}) sends ONE declared chunk,
 * not a manifest or base64. The caller supplies the declaration's URL and MIME.
 */
export function createWorkoutRecordingApi({ apiBase = "", getAccessToken, fetchImpl = globalThis.fetch?.bind(globalThis), origin = globalThis.location?.origin } = {}) {
  if (typeof getAccessToken !== "function" || typeof fetchImpl !== "function") throw failure("invalid_configuration");
  let base = "";
  if (apiBase) {
    const url = safeUrl(apiBase, origin);
    if (url.search) throw failure("invalid_url");
    base = url.href.replace(/\/+$/u, "");
  } else if (origin) {
    base = safeUrl(origin, origin).origin;
  }
  const root = `${base}/v1/workout-recordings`;
  const active = new Set();
  let signedOut = false;

  async function send(url, { method, body, signal, contentType, upload = false }) {
    if (signedOut) throw failure("signed_out", 401);
    if (signal?.aborted) throw aborted();
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal?.addEventListener("abort", cancel, { once: true });
    active.add(controller);
    try {
      let token;
      try {
        token = await new Promise((resolve, reject) => {
          const onAbort = () => reject(aborted());
          controller.signal.addEventListener("abort", onAbort, { once: true });
          Promise.resolve().then(getAccessToken).then(resolve, () => reject(failure("signed_out", 401)))
            .finally(() => controller.signal.removeEventListener("abort", onAbort));
        });
      } catch (error) {
        if (controller.signal.aborted) throw aborted();
        throw error;
      }
      if (signedOut) throw failure("signed_out", 401);
      if (controller.signal.aborted) throw aborted();
      if (typeof token !== "string" || !token.trim()) throw failure("signed_out", 401);
      const headers = upload ? {} : { accept: "application/json", authorization: `Bearer ${token}` };
      if (contentType) headers["content-type"] = contentType;
      const response = await fetchImpl(url, {
        method, headers, body, signal: controller.signal,
        credentials: "omit", redirect: "error", cache: "no-store"
      });
      if (signedOut) throw failure("signed_out", 401);
      if (controller.signal.aborted) throw aborted();
      if (!response.ok) {
        // Never expose server messages, URLs, bodies, or native fetch error text.
        let code = upload ? "upload_failed" : "http_error";
        if (!upload) {
          try {
            const data = await response.json();
            if (typeof data?.code === "string" && /^[a-z][a-z0-9_]{0,63}$/u.test(data.code)) code = data.code;
          } catch { /* Non-JSON errors retain the stable fallback. */ }
        }
        throw failure(code, response.status);
      }
      if (upload || response.status === 204) return undefined;
      let data;
      try { data = await response.json(); } catch { throw failure("invalid_response", response.status); }
      if (signedOut) throw failure("signed_out", 401);
      if (controller.signal.aborted) throw aborted();
      return data;
    } catch (error) {
      if (signedOut) throw failure("signed_out", 401);
      if (controller.signal.aborted) throw aborted();
      if (error instanceof WorkoutRecordingApiError) throw error;
      throw failure("network_error");
    } finally {
      signal?.removeEventListener("abort", cancel);
      active.delete(controller);
    }
  }

  function request(path, method, data, { signal } = {}) {
    let body;
    if (data !== undefined) {
      try { body = JSON.stringify(data); } catch { return Promise.reject(failure("invalid_body")); }
    }
    return send(`${root}${path}`, { method, body, signal, contentType: body === undefined ? undefined : "application/json" });
  }
  const session = (id) => `/sessions/${idSegment(id)}`;
  const device = (id, deviceId) => `${session(id)}/devices/${idSegment(deviceId)}`;
  return Object.freeze({
    list: (options) => request("/", "GET", undefined, options),
    createSession: (data, options) => request("/sessions", "POST", data, options),
    registerDevice: (id, data, options) => request(`${session(id)}/devices`, "POST", data, options),
    heartbeat: (id, deviceId, data, options) => request(`${device(id, deviceId)}/heartbeat`, "POST", data, options),
    removeDevice: (id, deviceId, options) => request(device(id, deviceId), "DELETE", undefined, options),
    start: (id, data, options) => request(`${session(id)}/start`, "POST", data, options),
    end: (id, data, options) => request(`${session(id)}/end`, "POST", data, options),
    declareChunk: (id, deviceId, data, options) => request(`${device(id, deviceId)}/chunks`, "POST", data, options),
    finalize: (id, deviceId, data, options) => request(`${device(id, deviceId)}/finalize`, "POST", data, options),
    feedback: (id, options) => request(`/${idSegment(id)}`, "GET", undefined, options),
    playback: (id, view, options) => {
      if (view !== "front" && view !== "side") throw failure("invalid_view");
      return request(`/${idSegment(id)}/playback?view=${view}`, "GET", undefined, options);
    },
    delete: (id, options) => request(`/${idSegment(id)}`, "DELETE", undefined, options),
    uploadChunk: (uploadUrl, bytes, { contentType, signal } = {}) => {
      const url = safeUrl(uploadUrl, origin, true);
      if (!(bytes instanceof ArrayBuffer) && !ArrayBuffer.isView(bytes) && !(typeof Blob !== "undefined" && bytes instanceof Blob)) throw failure("invalid_bytes");
      if (contentType !== undefined && (typeof contentType !== "string" || /[\r\n]/u.test(contentType))) throw failure("invalid_content_type");
      return send(url.href, { method: "PUT", body: bytes, signal, contentType, upload: true });
    },
    signOut: () => { signedOut = true; for (const controller of active) controller.abort(); }
  });
}
