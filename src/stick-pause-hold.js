// xr-standard button 3 is the thumbstick click, not thumb contact or tilt.
export function createStickPauseHold() {
  let source, since, last, fired = false, progress = 0;
  return {
    get progress() { return progress; },
    advance(sources, enabled, now) {
      let pressed;
      for (const input of sources ?? []) {
        const pad = input.gamepad;
        if (pad?.mapping === 'xr-standard' && pad.buttons[3]?.pressed) {
          pressed = input;
          break;
        }
      }
      if (!pressed) fired = false;
      if (!enabled || !pressed || fired || pressed !== source || now - last > 250) {
        since = now;
        progress = 0;
      } else {
        progress = Math.min(1, (now - since) / 1000);
      }
      source = enabled ? pressed : undefined;
      last = now;
      if (progress < 1) return false;
      fired = true;
      return true;
    },
  };
}
