// @ts-check
// Round5 signin-device-code: approved screens-account.js signin, 810b438.
// Presentation only: the existing device controller owns requests, polling, expiry,
// cancellation and sessions. No tokens/deviceCode, timers, persistence or navigation.
import { qrMatrix } from './device-sign-in.js';

/** @typedef {{userCode?: string, verificationUri?: string, verificationUriComplete?: string,
 * status?: 'starting'|'waiting'|'approved'|'expired'|'error'|'cancelled',
 * pollStatus?: string, remainingSeconds?: number|null, busy?: boolean, error?: string}} DeviceView */
/** @typedef {{cancel: () => void, retry?: () => void, openBrowser?: () => void}} DeviceActions */

/** Actual verification data only. Deliberately do not retain the full host/device response. */
function displayView(view) {
  return { userCode: view.userCode || '', verificationUri: view.verificationUri || '',
    verificationUriComplete: view.verificationUriComplete || '', status: view.status || 'starting',
    pollStatus: view.pollStatus || '', remainingSeconds: Number.isFinite(view.remainingSeconds) ? Math.max(0, Math.ceil(view.remainingSeconds)) : null,
    busy: Boolean(view.busy), error: view.error || '' };
}

/**
 * Same lifecycle as the other Round5 presenters. update receives a COMPLETE view.
 * remainingSeconds is computed/ticked by the host; zero never manufactures expiry.
 * Retry delegates only after the controller reports expired/error; cancel stays usable
 * while acquisition/polling is busy. Open in browser delegates the existing host flow.
 * @param {ReturnType<typeof import('../menu/kit/index.js').createKit>} kit
 * @param {DeviceView} view @param {DeviceActions} actions
 */
export function renderDeviceSignIn(kit, view, actions) {
  let current = displayView(view), removed = false, matrix = null, qrText = '';
  const { T, rr, sunPill } = kit.draw;
  const headingWidth = (() => {
    let width = 0;
    kit.draw.makeCanvas(1, 1, (g) => { g.font = `700 38px ${kit.tokens.typeface}`; width = Math.min(1100, g.measureText('Sign in').width + 72); });
    return width;
  })();
  function drawDevice(g, W) {
    const tw = W - 360, expired = current.status === 'expired';
    T(g, 'On your phone or computer, go to', 40, 64, { size: 22, weight: 400, max: tw });
    // Never substitute a prototype URL for a missing response.
    const link = current.verificationUri.replace(/^https?:\/\//u, '').replace(/^www\./u, '').replace(/\/$/u, '');
    T(g, link, 40, 104, { size: 30, max: tw });
    T(g, 'and enter', 40, 150, { size: 22, weight: 400, max: tw });
    const chars = Array.from(current.userCode), count = Math.max(4, chars.length);
    // The four-character anchor uses exact 84x104 / 96px pitch geometry.
    // Longer real controller codes retain EVERY character in the same code band.
    const pitch = 384 / count, box = pitch - 12;
    for (let k = 0; k < count; k++) {
      rr(g, 40 + k * pitch, 172, box, 104, 16);
      g.fillStyle = expired ? '#EEF2F4' : '#fff'; g.fill();
      g.lineWidth = 2; g.strokeStyle = kit.tokens.palette.lagoon; g.stroke();
      T(g, chars[k] || '', 40 + k * pitch + box / 2, 248, { size: Math.min(64, box - 8), align: 'center', color: expired ? kit.tokens.soft : kit.tokens.palette.ink, max: box - 8 });
    }
    const messages = { starting: 'Getting a code…', waiting: 'Waiting for you to approve…', expired: 'This code expired. Get a new one.', approved: 'Signed in', cancelled: 'Sign-in cancelled.', error: 'Sign-in did not work. Try again.' };
    let message = messages[current.status] || messages.starting;
    if (current.status === 'waiting' && current.pollStatus === 'network') message = 'Connection interrupted. Still waiting…';
    if (current.status === 'waiting' && current.pollStatus === 'slow_down') message = 'Waiting for you to approve…';
    if (current.status === 'waiting') sunPill(g, message, 40, 312, 17);
    else T(g, message, 40, 336, { size: 20, max: tw });
    if (current.remainingSeconds !== null) T(g, `Code expires in ${current.remainingSeconds}s`, 40, 378, { size: 16, weight: 400, color: kit.tokens.soft, max: tw });
    if (matrix) {
      const n = matrix.length, size = 260, cell = Math.floor(size / (n + 8));
      const x = W - 300, y = 60, offset = Math.floor((size - cell * n) / 2);
      g.fillStyle = '#fff'; g.fillRect(x, y, size, size);
      g.fillStyle = '#000';
      for (let row = 0; row < n; row++) for (let col = 0; col < n; col++) if (matrix[row][col]) g.fillRect(x + offset + col * cell, y + offset + row * cell, cell, cell);
      T(g, 'Scan to approve sign in', W - 170, 350, { size: 16, weight: 400, align: 'center', color: kit.tokens.soft, max: 260 });
    }
  }
  const parts = [
    kit.add({ kind: 'panel', key: 'signin-heading', name: 'signin-heading', x: 800, y: 110, w: headingWidth, h: 70, depth: 1.9,
      draw(g, W) { T(g, 'Sign in', W / 2, 48, { size: 38, align: 'center', max: W - 40 }); } }),
    kit.add({ kind: 'panel', key: 'device-code', name: 'device-code', x: 800, y: 400, w: 820, h: 400, depth: 1.75, draw: drawDevice }),
    kit.add({ kind: 'pill', key: 'signin-open-browser', name: 'signin-open-browser', x: 640, y: 680, w: 360, h: 66, icon: 'browser', label: 'Open in browser',
      onSelect() { if (!removed && !current.busy) actions.openBrowser?.(); } }),
    kit.add({ kind: 'pill', key: 'signin-new-code', name: 'signin-new-code', x: 1000, y: 680, w: 280, h: 66, accent: true, label: 'New code',
      onSelect() { if (!removed && !current.busy && ['expired', 'error'].includes(current.status)) actions.retry?.(); } }),
    kit.add({ kind: 'panel', key: 'signin-error', name: 'signin-error', x: 800, y: 760, w: 1000, h: 56, depth: 1.8,
      draw(g, W, H) { T(g, current.error, W / 2, H / 2 + 6.48, { size: 18, weight: 400, align: 'center', max: W - 40 }); } }),
    kit.add({ kind: 'pill', key: 'back', name: 'back', corner: true, x: 300, y: 830, w: 320, h: 120, label: 'Back', sub: 'Cancel sign-in', icon: 'back',
      onSelect() { if (!removed) actions.cancel(); } }),
  ];
  function update(next) {
    if (removed) return;
    current = displayView(next);
    const text = current.verificationUriComplete || current.verificationUri;
    // Recompute only when actual verification data changes; no request is made.
    if (text !== qrText) { qrText = text; matrix = text ? qrMatrix(text) : null; }
    parts[1].set({ draw: drawDevice });
    parts[2].set({ disabled: current.busy || !actions.openBrowser });
    parts[3].set({ hidden: !['expired', 'error'].includes(current.status), disabled: current.busy || !actions.retry });
    parts[4].set({ hidden: !current.error, draw(g, W, H) { T(g, current.error, W / 2, H / 2 + 6.48, { size: 18, weight: 400, align: 'center', max: W - 40 }); } });
  }
  update(view);
  return { parts, update,
    reveal(options) { if (!removed) kit.reveal(parts, options); },
    remove() {
      if (removed) return;
      removed = true; current = displayView({}); matrix = null; qrText = '';
      for (const part of parts) kit.remove(part);
      parts.length = 0;
    },
  };
}
