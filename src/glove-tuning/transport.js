import { GLOVE_EASE_TYPES, GLOVE_RANGES, pairKey } from './settings-file.js';
import { turnEase } from './turn.js';

/** @typedef {{hand:'left'|'right', family:'straight'|'hook'|'uppercut'|'guard', sequence?:string[]}} StaticNote */

/** @param {number} ms */
function clock(ms) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** @param {{values:ReturnType<typeof import('./settings-file.js').defaultGloveValues>,onSeek:(ms:number)=>void, onStatic:(note:StaticNote)=>void, onResume:()=>void}} actions */
export function createTransport({ values, onSeek, onStatic, onResume }) {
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
  family.append(new Option('Guard', 'guard'));
  const button = text => Object.assign(document.createElement('button'), { type: 'button', textContent: text });
  const toggle = button('Static note'), turns = button('Turns'), play = button('Preview'), example = button('Right combo');
  const editor = document.createElement('div');
  editor.style.cssText = `${controls.style.cssText};align-items:center;margin-top:5px;display:none`;
  const select = (label, items) => {
    const field = document.createElement('select');
    field.setAttribute('aria-label', label);
    for (const item of items) field.append(new Option(item, item));
    return field;
  };
  const names = ['Idle', 'Guard', 'Straight', 'Hook', 'Uppercut'];
  const from = select('From', names), to = select('To', names), curve = select('Pair ease', GLOVE_EASE_TYPES);
  to.value = 'Hook';
  const time = Object.assign(document.createElement('input'), { type: 'number', step: 'any', ...GLOVE_RANGES.durationMs });
  time.setAttribute('aria-label', 'Pair time in milliseconds');
  const reset = button('Use default');
  const key = name => ['Idle', 'Hook'].includes(name) ? name.toLowerCase() + (hand.value === 'left' ? 'L' : 'R') : name.toLowerCase();
  const pair = () => pairKey(hand.value, key(from.value), key(to.value));
  function refresh() {
    const ease = turnEase(values, hand.value, key(from.value), key(to.value));
    curve.value = ease.type;
    time.value = String(ease.durationMs);
    reset.disabled = !values.pairs[pair()];
    reset.style.opacity = reset.disabled ? '.55' : '1';
  }
  from.onchange = to.onchange = event => {
    const other = event.target === from ? to : from;
    if (from.value === to.value) other.selectedIndex = (other.selectedIndex + 1) % names.length;
    refresh();
  };
  time.onchange = curve.onchange = () => {
    if (time.value !== '' && time.validity.valid) values.pairs[pair()] = { type: curve.value, durationMs: time.valueAsNumber };
    refresh();
  };
  reset.onclick = () => { delete values.pairs[pair()]; refresh(); };
  turns.onclick = () => {
    editor.style.display = editor.style.display === 'none' ? 'flex' : 'none';
    turns.textContent = editor.style.display === 'none' ? 'Turns' : 'Hide turns';
    refresh();
  };
  for (const control of [hand, family, toggle, turns, from, to, curve, time, reset, play, example]) {
    control.style.cssText = `font:inherit;color:#04283F;background:white;border:2px solid #1C9BE6;
      border-radius:12px;padding:5px 10px;cursor:pointer`;
  }
  toggle.style.minWidth = '124px';
  time.style.width = '66px';
  controls.append(hand, family, toggle, turns);
  editor.append('From', from, 'to', to, curve, time, 'ms', reset, play, example);
  bar.append(controls, editor, timeline);
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'click', 'keydown']) {
    bar.addEventListener(type, event => event.stopPropagation());
  }
  document.body.append(bar);

  let held = false;
  const showNote = () => onStatic(/** @type {StaticNote} */ ({ hand: hand.value, family: family.value }));
  toggle.onclick = () => held ? onResume() : showNote();
  hand.onchange = family.onchange = () => { refresh(); if (held) showNote(); };
  const preview = sequence => onStatic(/** @type {StaticNote} */ ({ hand: hand.value, family: family.value, sequence }));
  play.onclick = () => preview([key(from.value), key(to.value)]);
  example.onclick = () => {
    hand.value = 'right';
    refresh();
    preview(['hookR', 'idleR', 'uppercut', 'idleR', 'straight']);
  };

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
    hand.disabled = family.disabled = play.disabled = example.disabled = paused;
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
  return { update, refresh };
}
