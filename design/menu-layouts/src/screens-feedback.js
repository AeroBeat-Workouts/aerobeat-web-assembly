import { state, signedIn } from './data.js';

export const feedbackState = { reactions: {} };

/** Simulates website session prefill only. It is not authentication or production storage. */
export function syncReviewSession() {
  try {
    if (signedIn()) localStorage.setItem('aerobeat-review-session', JSON.stringify({ email: state.mockEmail || 'review@example.test', handle: state.handle }));
    else localStorage.removeItem('aerobeat-review-session');
  } catch { /* Form remains editable when browser storage is unavailable. */ }
}
