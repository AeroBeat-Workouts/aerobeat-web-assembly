// URL-only portrait camera tuning (?camTune=1 or ?camTune=boxing-closer).
// Values are per sport and saved locally; null FOV means the normal automatic fit.
// A default may supply its own fixed FOV.
export const CAM_TUNE_KEY = 'aerobeat.portraitCamTune';
export const CAM_TUNE_PRESETS = Object.freeze({
  // Move the Boxing camera toward the gloves so they sit near the bottom of the screen.
  'boxing-closer': Object.freeze({ boxing: Object.freeze({ y: 1.6, z: 3.2, pitch: -14, fov: null }) }),
});
export const CAM_TUNE_RANGES = Object.freeze({
  y: Object.freeze({ label: 'Height', min: -1, max: 5, step: .05, unit: '' }),
  z: Object.freeze({ label: 'Distance', min: .5, max: 10, step: .05, unit: '' }),
  pitch: Object.freeze({ label: 'Pitch', min: -60, max: 20, step: .5, unit: '°' }),
  fov: Object.freeze({ label: 'FOV', min: 20, max: 130, step: .5, unit: '°' }),
});
// Phone portrait HUD card scale, shared by both sports (see portrait-hud.js).
export const CAM_TUNE_HUD = Object.freeze({ label: 'HUD size', min: .5, max: 2, step: .05 });
const SPORTS = ['flow', 'boxing'];
const KEYS = ['y', 'z', 'pitch', 'fov'];
const round = (value, step) => Math.round(value / step) * step;
const clean = value => {
  if (!value || typeof value !== 'object') return null;
  const out = {};
  for (const key of KEYS) {
    const v = value[key], r = CAM_TUNE_RANGES[key];
    if (key === 'fov' && v === null) out.fov = null;
    else if (typeof v === 'number' && Number.isFinite(v)) out[key] = Math.min(r.max, Math.max(r.min, v));
  }
  return Object.keys(out).length ? out : null;
};

/**
 * @param {{defaults:(sport:string)=>{y:number,z:number,pitch:number,fov?:number|null}, autoFov:(sport:string)=>number,
 *   viewport:()=>{width:number,height:number}, preset?:string|null, storage?:Storage|null}} options
 */
export function createCamTune({ defaults, autoFov, viewport, preset = null, storage: given, hudDefault = 1, onHudScale = () => {} }) {
  let saved = {}, storage = null;
  try { storage = given === undefined ? globalThis.localStorage ?? null : given; } catch { storage = null; }
  try { const raw = JSON.parse(storage?.getItem(CAM_TUNE_KEY) ?? 'null'); for (const s of SPORTS) if (clean(raw?.[s])) saved[s] = clean(raw[s]); saved.collapsed = raw?.collapsed === true; if (Number.isFinite(raw?.hudScale)) saved.hudScale = Math.min(CAM_TUNE_HUD.max, Math.max(CAM_TUNE_HUD.min, raw.hudScale)); } catch { saved = {}; }
  const persist = () => { onHudScale(saved.hudScale ?? null); try { storage?.setItem(CAM_TUNE_KEY, JSON.stringify(saved)); } catch { /* private mode */ } };
  onHudScale(saved.hudScale ?? null);
  const chosen = CAM_TUNE_PRESETS[preset];
  if (chosen) { for (const s of SPORTS) if (chosen[s]) saved[s] = { ...chosen[s] }; persist(); }
  const values = sport => ({ fov: null, ...defaults(sport), ...(saved[sport] ?? {}) });
  const fovOf = sport => values(sport).fov ?? autoFov(sport);
  const entry = sport => {
    const v = values(sport), fov = fovOf(sport);
    return { height: +v.y.toFixed(3), distance: +v.z.toFixed(3), pitchDegrees: +v.pitch.toFixed(2),
      fovDegrees: +fov.toFixed(2), fovAuto: v.fov === null };
  };
  return {
    values, fovOf,
    get hudScale() { return saved.hudScale ?? hudDefault; },
    set hudScale(value) {
      if (Number.isFinite(value)) saved.hudScale = Math.min(CAM_TUNE_HUD.max, Math.max(CAM_TUNE_HUD.min, value));
      else delete saved.hudScale;
      persist();
    },
    get collapsed() { return saved.collapsed === true; },
    set collapsed(value) { saved.collapsed = Boolean(value); persist(); },
    /** @param {string} sport @param {string} key @param {number|null} value */
    set(sport, key, value) {
      if (!SPORTS.includes(sport) || !KEYS.includes(key)) return;
      saved[sport] = clean({ ...values(sport), [key]: value });
      persist();
    },
    reset(sport) { delete saved[sport]; delete saved.hudScale; persist(); },
    json() {
      const { width, height } = viewport();
      return { schema: 'aerobeat/portrait-camera-tune', version: 1, viewport: { width, height },
        flow: entry('flow'), boxing: entry('boxing'), hudScale: +this.hudScale.toFixed(2) };
    },
  };
}

/** Small collapsible DOM panel. Returns {update(sport, visible), dispose()}. */
export function mountCamTunePanel(tune, doc = globalThis.document) {
  const el = (tag, css = '', text = '') => { const n = doc.createElement(tag); if (css) n.style.cssText = css; if (text) n.textContent = text; return n; };
  const panel = el('div', 'position:fixed;left:max(6px,env(safe-area-inset-left));right:max(6px,env(safe-area-inset-right));bottom:max(6px,env(safe-area-inset-bottom));z-index:10000;max-height:34vh;overflow:auto;box-sizing:border-box;max-width:520px;margin:0 auto;background:rgba(3,19,31,.7);color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:10px;padding:4px 8px;font:12px/1.25 system-ui,sans-serif;touch-action:manipulation;pointer-events:auto');
  panel.id = 'cam-tune-panel';
  panel.hidden = true;
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'wheel']) panel.addEventListener(type, e => e.stopPropagation());
  const head = el('div', 'display:flex;align-items:center;gap:8px');
  const title = el('b', 'flex:1');
  const toggle = el('button', 'min-height:28px;min-width:44px;border-radius:8px;border:1px solid #9ff1ff;background:#0d2a3b;color:#fff;font:700 13px system-ui');
  toggle.type = 'button';
  head.append(title, toggle);
  const body = el('div');
  const rows = {};
  for (const key of KEYS) {
    const r = CAM_TUNE_RANGES[key], row = el('label', 'display:grid;grid-template-columns:4.8em 1fr 4em;align-items:center;gap:6px;margin:1px 0');
    const input = el('input', 'width:100%;height:24px;margin:0');
    Object.assign(input, { type: 'range', min: r.min, max: r.max, step: r.step });
    input.dataset.key = key;
    const out = el('output', 'text-align:right;font-variant-numeric:tabular-nums');
    row.append(el('span', '', r.label), input, out);
    body.append(row);
    rows[key] = { input, out };
  }
  {
    const r = CAM_TUNE_HUD, row = el('label', 'display:grid;grid-template-columns:4.8em 1fr 4em;align-items:center;gap:6px;margin:1px 0');
    const input = el('input', 'width:100%;height:24px;margin:0');
    Object.assign(input, { type: 'range', min: r.min, max: r.max, step: r.step });
    input.dataset.key = 'hud';
    const out = el('output', 'text-align:right;font-variant-numeric:tabular-nums');
    row.append(el('span', '', r.label), input, out);
    body.append(row);
    rows.hud = { input, out };
  }
  const buttons = el('div', 'display:flex;flex-wrap:wrap;gap:6px;margin:3px 0 2px');
  const button = (text, id) => { const b = el('button', 'flex:1;min-height:30px;border-radius:8px;border:1px solid #9ff1ff;background:#08728a;color:#fff;font:700 13px system-ui', text); b.type = 'button'; b.dataset.action = id; buttons.append(b); return b; };
  const copy = button('Copy values', 'copy'), download = button('Download JSON', 'download'), reset = button('Reset', 'reset');
  const readout = el('pre', 'margin:0;white-space:pre-wrap;font:10px/1.3 ui-monospace,monospace;color:#d9f8ff');
  const status = el('div', 'font-size:11px;color:#9ff1ff');
  body.append(buttons, status, readout);
  panel.append(head, body);
  doc.body.append(panel);
  let sport = 'flow', shown = false;
  const fmt = (key, v) => key === 'pitch' || key === 'fov' ? `${v.toFixed(1)}°` : v.toFixed(2);
  const line = (name, e) => `${name}: height ${e.height.toFixed(2)} · distance ${e.distance.toFixed(2)} · pitch ${e.pitchDegrees.toFixed(1)}° · FOV ${e.fovDegrees.toFixed(1)}°${e.fovAuto ? ' (auto)' : ''}`;
  function refresh() {
    const v = tune.values(sport), collapsed = tune.collapsed;
    title.textContent = `${sport === 'boxing' ? 'Boxing' : 'Flow'} camera`;
    toggle.textContent = collapsed ? 'Open' : 'Hide';
    toggle.setAttribute('aria-expanded', String(!collapsed));
    body.hidden = collapsed;
    // Collapsed, keep only a small bottom-right bar so the gloves and notes stay
    // visible. The Latest version banner can sit at the bottom left.
    panel.style.left = collapsed ? 'auto' : 'max(6px,env(safe-area-inset-left))';
    panel.style.margin = collapsed ? '0' : '0 auto';
    for (const key of KEYS) {
      const value = key === 'fov' ? tune.fovOf(sport) : v[key];
      if (doc.activeElement !== rows[key].input) rows[key].input.value = String(round(value, CAM_TUNE_RANGES[key].step));
      rows[key].out.textContent = fmt(key, value) + (key === 'fov' && v.fov === null ? '*' : '');
    }
    if (doc.activeElement !== rows.hud.input) rows.hud.input.value = String(round(tune.hudScale, CAM_TUNE_HUD.step));
    rows.hud.out.textContent = `${Math.round(tune.hudScale * 100)}%`;
    const j = tune.json();
    readout.textContent = `${line('Flow', j.flow)}\n${line('Boxing', j.boxing)}\nHUD ${Math.round(j.hudScale * 100)}% · * = automatic fit · ${j.viewport.width}×${j.viewport.height}`;
  }
  body.addEventListener('input', e => {
    const key = e.target?.dataset?.key;
    if (!key) return;
    if (key === 'hud') tune.hudScale = Number(e.target.value);
    else tune.set(sport, key, Number(e.target.value));
    status.textContent = '';
    refresh();
  });
  toggle.addEventListener('click', () => { tune.collapsed = !tune.collapsed; refresh(); });
  const text = () => JSON.stringify(tune.json(), null, 2);
  copy.addEventListener('click', async () => {
    try { await globalThis.navigator.clipboard.writeText(text()); status.textContent = 'Copied.'; }
    catch { readout.textContent = text(); status.textContent = 'Copy blocked: select the text below.'; }
  });
  download.addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([text() + '\n'], { type: 'application/json' }));
    const a = el('a');
    a.href = url; a.download = 'aerobeat-portrait-camera.json';
    doc.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = 'Downloaded aerobeat-portrait-camera.json.';
  });
  reset.addEventListener('click', () => { tune.reset(sport); status.textContent = `${sport === 'boxing' ? 'Boxing' : 'Flow'} camera and HUD size reset to default.`; refresh(); });
  let size = '';
  return {
    update(nextSport, visible, viewportKey) {
      if (visible !== shown) { shown = visible; panel.hidden = !visible; if (visible) refresh(); }
      if (visible && (nextSport !== sport || viewportKey !== size)) { sport = nextSport; size = viewportKey; refresh(); }
    },
    dispose() { panel.remove(); },
  };
}
