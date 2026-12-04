// Legacy single-camera HTTP fixture only; paired journeys use the real backend.
// Match the producer's state/views/analysis DTO, never the obsolete top-level status alias.
export function workoutRecordingFeedbackFixture(finalized) {
  return { id: 'qa-workout', sessionId: 'qa-workout', state: finalized ? 'partial' : 'uploading',
    views: [{ view: 'front', state: finalized ? 'complete' : 'uploading', offsetMs: 0, alignment: 'independent_only' }],
    analysis: { status: finalized ? 'processing' : 'unavailable', observations: [], pointer: null }, comparisons: [] };
}
