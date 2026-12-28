// @ts-check
// Built into the main script by audio-hash.js.
self.onmessage = async ({ data: { id, bytes } }) => {
  try {
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    self.postMessage({ id, hash: [...digest].map(b => b.toString(16).padStart(2, "0")).join("") });
  } catch { self.postMessage({ id }); }
};
