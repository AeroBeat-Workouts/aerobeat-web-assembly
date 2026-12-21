// @ts-check
// The host owns device requests, expiry, browser tabs and cancellation.
import { button, disableTarget, part, palette, T } from '@aerobeat/web-ui/menu-kit';
import { qrMatrix } from './device-sign-in.js';

const messages = {
  starting: 'Getting a code…', waiting: 'Waiting for you to approve…', approved: 'Signed in',
  expired: 'This code expired. Get a new one.', cancelled: 'Sign-in cancelled.', error: 'Sign-in did not work. Try again.',
};

export function renderDeviceSignIn(kit, view, actions) {
  const c = kit.layout.homeCentre, m = kit.metrics;
  const gap = m.TARGET_GAP, width = c.w - 48, h = m.TARGET_MIN, y = c.bottom - 24 - h / 2;
  let removed = false, matrix = null, qrText = '', current = {};
  function drawDevice(g, W, H) {
    const waiting = current.status === 'waiting';
    const line = (text, x, y, size, max = W, weight = 400) => T(g, text, x, y,
      { size, weight, max, align: 'center', color: palette.text });
    line('Sign in', W / 2, m.H2, m.H2, W, 700);
    const top = m.H2 + gap, bottom = H - m.BODY * 2.5;
    if (waiting) {
      const size = Math.floor(Math.min(W * .45, bottom - top));
      const x = matrix ? (W - size - gap) / 2 : W / 2, mid = (top + bottom) / 2;
      const link = current.verificationUri.replace(/^https?:\/\/(www\.)?/u, '').replace(/\/$/u, '');
      line('On your phone or computer, go to', x, mid - m.BODY * 2, m.TEXT_MIN, x * 2);
      line(link, x, mid - m.BODY * .6, m.BODY, x * 2, 700);
      line('and enter', x, mid + m.BODY * .8, m.TEXT_MIN, x * 2);
      line(current.userCode, x, mid + m.BODY * 2.8, m.H2 * 1.4, x * 2, 700);
      if (matrix) {
        const n = matrix.length, cell = Math.floor(size / (n + 8));
        const left = Math.floor(W - size), y = Math.floor(mid - size / 2), offset = Math.floor((size - n * cell) / 2);
        g.fillStyle = '#fff'; g.fillRect(left, y, size, size);
        g.fillStyle = '#000';
        matrix.forEach((row, r) => row.forEach((dark, col) => {
          if (dark) g.fillRect(left + offset + col * cell, y + offset + r * cell, cell, cell);
        }));
      }
    }
    const message = waiting && current.pollStatus === 'network' ? 'Connection interrupted. Still waiting…'
      : current.error || messages[current.status] || messages.starting;
    line(message, W / 2, waiting ? H - m.BODY * 1.3 : H / 2, m.BODY);
    if (waiting && Number.isFinite(current.remainingSeconds)) {
      line(`Code expires in ${Math.max(0, Math.ceil(current.remainingSeconds))}s`, W / 2, H - 4, m.TEXT_MIN);
    }
  }
  const panel = part(kit, 'signin-panel', c.x, c.y, c.w, c.h, undefined, undefined, { v2Centre: true });
  const top = c.top + 24, height = y - h / 2 - gap - top;
  const code = part(kit, 'device-code', c.x, top + height / 2, width, height, drawDevice, undefined, { kind: 'plate', noMat: true });
  const bw = (width - gap) / 2, dx = (bw + gap) / 2;
  const cancel = button(kit, 'signin-cancel', c.x - dx, y, bw, h, 'Cancel', () => { if (!removed) actions.cancel(); });
  const open = button(kit, 'signin-open-browser', c.x + dx, y, bw, h, 'Open in browser', () => {
    if (!removed && !open.disabled) actions.openBrowser();
  });
  const retry = button(kit, 'signin-new-code', c.x + dx, y, bw, h, 'New code', () => {
    if (!removed && !retry.disabled) actions.retry();
  });
  const parts = [panel, code, cancel, open, retry];
  for (const p of parts.slice(1)) p.panel = panel;
  function update(next) {
    if (removed) return;
    const { status, userCode = '', verificationUri = '', verificationUriComplete, pollStatus, remainingSeconds, busy, error } = next;
    current = { status, userCode, verificationUri, pollStatus, remainingSeconds, error };
    const text = status === 'waiting' ? verificationUriComplete || verificationUri : '';
    if (text !== qrText) { qrText = text; matrix = text ? qrMatrix(text) : null; }
    const failed = status === 'error' || status === 'expired';
    open.set({ hidden: failed }); retry.set({ hidden: !failed });
    disableTarget(kit.menu, open, Boolean(busy || !text || !actions.openBrowser));
    disableTarget(kit.menu, retry, Boolean(busy || !failed || !actions.retry));
    code.redraw();
  }
  update(view);
  return { parts, update,
    reveal(options) { if (!removed) kit.reveal(parts, options); },
    remove() {
      if (removed) return;
      removed = true; current = {}; matrix = null; qrText = '';
      for (const p of parts) kit.remove(p);
      parts.length = 0;
    },
  };
}
