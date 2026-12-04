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
