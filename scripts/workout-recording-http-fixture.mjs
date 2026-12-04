// E2E support: only the feedback builder is a legacy fixture; paired journeys use the real backend.
// Match the producer's state/views/analysis DTO, never the obsolete top-level status alias.
export function workoutRecordingFeedbackFixture(finalized) {
  return { id: 'qa-workout', sessionId: 'qa-workout', state: finalized ? 'partial' : 'uploading',
    views: [{ view: 'front', state: finalized ? 'complete' : 'uploading', offsetMs: 0, alignment: 'independent_only' }],
    analysis: { status: finalized ? 'processing' : 'unavailable', observations: [], pointer: null }, comparisons: [] };
}

/**
 * Actual paired events also contain media PUTs/admission results without HTTP paths.
 * @template {{type: string, status?: unknown, path?: unknown}} T
 * @param {T[]} events
 * @returns {T[]}
 */
export function successfulWorkoutDeviceEvents(events) {
  return events.filter((event) => event.type === 'api' && event.status === 200
    && typeof event.path === 'string' && event.path.endsWith('/devices'));
}

// A route callback is outside the journey's awaited actor flow. Let the actual
// client receive a network failure instead of crashing Node on an unhandled promise.
export async function forwardWorkoutRecordingRequest(route, { browserOrigin, localOrigin, http, participant, events }) {
  const request = route.request(), method = request.method();
  if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: {
    'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS' } });
  const source = new URL(request.url());
  try {
    const headers = { ...await request.allHeaders(), 'x-e2e-participant': participant };
    // Whole-video downloads stay on the native connection: same-connection
    // APIResponse fulfillment avoids sending a large body over the control WebSocket.
    if (method === 'GET' && source.pathname.startsWith('/local-workout-media/')) {
      const response = await route.fetch({ url: browserOrigin + source.pathname + source.search,
        headers, maxRedirects: 0 });
      await route.fulfill({ response, headers: { ...response.headers(), 'access-control-allow-origin': '*' } });
    } else {
      // Control and uploads already have a server on this driver. No native HTTP
      // roundtrip through the SSH reverse tunnel, and never a failure fallback.
      const response = await http.fetch(localOrigin + source.pathname + source.search,
        { method, headers, data: request.postDataBuffer() ?? undefined, maxRedirects: 0 });
      try {
        await route.fulfill({ response, headers: { ...response.headers(), 'access-control-allow-origin': '*' } });
      } finally { await response.dispose(); }
    }
  } catch (error) {
    const failure = { epochMs: Date.now(), type: 'forward-error', participant, method,
      path: source.pathname.startsWith('/local-workout-media/') ? '/local-workout-media/[capability]' : source.pathname,
      // Playwright appends request URLs/headers to later lines. Never copy that call log.
      message: error instanceof Error ? error.message.split(/[\r\n]/u)[0] : 'request failed', abortFailed: false };
    events.push(failure);
    try { await route.abort('failed'); } catch { failure.abortFailed = true; }
    // No bridge retry and no successful response. Existing client recovery and
    // functional assertions determine the outcome; the event remains diagnostic.
  }
}
