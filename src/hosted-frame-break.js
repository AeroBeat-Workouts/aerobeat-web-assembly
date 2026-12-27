// @ts-check
/**
 * Let the host draw one frame between two pieces of song-change work, then continue in a new task so
 * the drawn frame is not held up. Without this the work runs back to back and VR freezes (tn7go).
 * A hidden or ended session draws nothing, so the wait is bounded.
 * @param {{once: (name: string, fn: () => void) => unknown, off: (name: string, fn: () => void) => unknown}} app
 * @param {number} [limitMs] @returns {Promise<void>}
 */
export function hostedFrameBreak(app, limitMs = 100) {
  return new Promise((resolve) => {
    let timer = /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined);
    const drawn = () => {
      clearTimeout(timer); app.off("frameend", drawn);
      const channel = new MessageChannel();
      channel.port1.onmessage = () => { channel.port1.close(); channel.port2.close(); resolve(); };
      channel.port2.postMessage(null);
    };
    timer = setTimeout(drawn, limitMs);
    app.once("frameend", drawn);
  });
}
