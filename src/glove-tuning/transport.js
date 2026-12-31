/** @typedef {{hand:'left'|'right', family:'straight'|'hook'|'uppercut'}} StaticNote */

/** @param {number} ms */
function clock(ms) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** @param {{onSeek:(ms:number)=>void, onStatic:(note:StaticNote)=>void, onResume:()=>void}} actions */
export function createTransport({ onSeek, onStatic, onResume }) {
  const bar = document.createElement('section');
  bar.hidden = true;
  bar.setAttribute('aria-label', 'Glove tuning playback');
  bar.style.cssText = `position:fixed;z-index:3;bottom:12px;left:50%;transform:translateX(-50%);
    width:min(720px,calc(100% - 24px));box-sizing:border-box;padding:8px 12px;border-radius:18px;
    background:rgba(4,40,64,.92);color:white;font:600 14px system-ui,sans-serif;font-variant-numeric:tabular-nums`;

  const timeline = document.createElement('div');
  timeline.style.cssText = 'display:flex;align-items:center;gap:8px';
  const elapsed = document.createElement('span');
  const duration = document.createElement('span');
  const seek = Object.assign(document.createElement('input'), { type: 'range', min: '0', step: '100' });
  seek.setAttribute('aria-label', 'Song position');
  seek.style.cssText = 'flex:1;min-width:0;height:30px;cursor:pointer;accent-color:#1C9BE6;touch-action:none';
  timeline.append(elapsed, seek, duration);

  const controls = document.createElement('div');
  controls.style.cssText = 'display:flex;justify-content:center;gap:6px;flex-wrap:wrap';
  const hand = document.createElement('select');
  hand.setAttribute('aria-label', 'Hand');
  hand.append(new Option('Left', 'left'), new Option('Right', 'right'));
  hand.value = 'right';
  const family = document.createElement('select');
  family.setAttribute('aria-label', 'Punch type');
  family.append(new Option('Straight', 'straight'), new Option('Hook', 'hook'), new Option('Uppercut', 'uppercut'));
  const toggle = document.createElement('button');
  toggle.type = 'button';
  for (const control of [hand, family, toggle]) {
    control.style.cssText = `font:inherit;color:#04283F;background:white;border:2px solid #1C9BE6;
      border-radius:12px;padding:5px 10px;cursor:pointer`;
  }
  toggle.style.minWidth = '124px';
  controls.append(hand, family, toggle);
  bar.append(controls, timeline);
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'click', 'keydown']) {
    bar.addEventListener(type, event => event.stopPropagation());
  }
  document.body.append(bar);

  let held = false;
  const showNote = () => onStatic(/** @type {StaticNote} */ ({ hand: hand.value, family: family.value }));
  toggle.onclick = () => held ? onResume() : showNote();
  hand.onchange = family.onchange = () => { if (held) showNote(); };

  // Preview locally while dragging; seek the player only when the user commits.
  let scrubbing = false;
  function showTime() {
    const time = clock(seek.valueAsNumber);
    if (elapsed.textContent !== time) {
      elapsed.textContent = time;
      seek.setAttribute('aria-valuetext', time);
    }
  }
  seek.oninput = () => { scrubbing = true; showTime(); };
  seek.onchange = () => { scrubbing = false; onSeek(seek.valueAsNumber); };
  seek.onpointerup = seek.onpointercancel = seek.onblur = () => { scrubbing = false; };

  /** @param {{visible:boolean,paused:boolean,positionMs:number,durationMs:number,staticNote:StaticNote|null}} state */
  function update({ visible, paused, positionMs, durationMs, staticNote }) {
    if (bar.hidden === visible) bar.hidden = !visible;
    if (!visible) { scrubbing = false; return; }
    held = paused || !!staticNote;
    hand.disabled = family.disabled = paused;
    if (paused) scrubbing = false;
    if (staticNote) {
      if (hand.value !== staticNote.hand) hand.value = staticNote.hand;
      if (family.value !== staticNote.family) family.value = staticNote.family;
    }
    const label = held ? 'Resume song' : 'Static note';
    if (toggle.textContent !== label) toggle.textContent = label;
    const end = Math.max(0, Math.round(durationMs) || 0);
    seek.disabled = paused || !end;
    if (seek.max !== String(end)) {
      seek.max = String(end);
      duration.textContent = clock(end);
    }
    if (!scrubbing) {
      seek.value = String(positionMs);
      showTime();
    }
  }
  return { update };
}
