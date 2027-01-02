/**
 * @param {string} search
 * @returns {{enabled:boolean, edge:number, dispatch?:'current'|'newest'}}
 */
export function parseCvEdge(search) {
  const params = new URLSearchParams(search);
  const dispatch = params.get('cvDispatch');
  if (dispatch === 'current' || dispatch === 'newest') return {enabled:true, edge:480, dispatch};
  const value = params.get('cvEdge');
  const edge = value === 'native' ? Infinity :
    /^(64|128|192|256|320|384|480|512|640)$/.test(value ?? '') ? Number(value) : 480;
  return { enabled: value !== null, edge };
}

export const cvExperiment = parseCvEdge(globalThis.location?.search ?? '');

/** @param {'cv-edge-readout'|'cv-render-probe'} id */
export function mountCvPanel(id) {
  const panel = document.createElement('div');
  panel.id = id;
  panel.style.cssText = `position:fixed;left:8px;
    z-index:2147483647;pointer-events:none;background:#000c;color:white;border-radius:5px;
    padding:4px 7px;font:12px/1.35 monospace;white-space:pre`;
  if (id === 'cv-render-probe') {
    panel.hidden = true;
    Object.assign(panel.style, {
      top: 'calc(88px + env(safe-area-inset-top))', background: '#000e', padding: '6px', lineHeight: '1.45'
    });
  }
  document.body.append(panel);
  return panel;
}

/**
 * @param {() => any} getCv
 * @param {ReturnType<typeof parseCvEdge>} [experiment]
 * @param {() => WebGL2RenderingContext | undefined} [getGl]
 */
export function mountCvReadout(getCv, experiment = cvExperiment, getGl) {
  const {enabled, edge, dispatch} = experiment;
  if (!enabled) return;
  function bufferLine() {
    const gl = getGl?.();
    if (!gl || !('clientWidth' in gl.canvas)) return '';
    const {clientWidth: w, clientHeight: h} = gl.canvas;
    const {drawingBufferWidth: width, drawingBufferHeight: height} = gl;
    if (!w || !h || !width || !height) return '';
    return `\nGL ${width}×${height} · CSS ${w}×${h} · ${(width / w).toFixed(2)}×`;
  }
  const panel = mountCvPanel('cv-edge-readout');
  if (dispatch) {
    panel.style.maxWidth = 'calc(100vw - 30px)';
    panel.style.whiteSpace = 'pre-wrap';
  }
  // Portrait setup has Back and Next along the bottom edge.
  const portrait = matchMedia('(orientation: portrait)');
  function position() {
    panel.style.top = portrait.matches ? 'calc(8px + env(safe-area-inset-top))' : 'auto';
    panel.style.bottom = portrait.matches ? 'auto' : 'calc(8px + env(safe-area-inset-bottom))';
  }
  portrait.addEventListener('change', position);
  position();
  const label = dispatch ? `CV ${dispatch} · ${edge} px` : `CV ${edge === Infinity ? 'native' : edge + ' px'}`;
  let nextPaint = 0;
  /** @type {{time:number,count:number,origin:string,age:number|null}[]} */
  const samples = [];
  let frame = 0;
  function sample() {
    frame = requestAnimationFrame(sample);
    const cv = getCv();
    const stats = cv?.getPerformanceSample?.();
    const time = performance.now();
    if (!stats?.running || !stats.transferWidth) {
      samples.length = 0;
      if (time >= nextPaint) { panel.textContent = label + bufferLine(); nextPaint = time + 500; }
      return;
    }
    const count = stats.poseFrameCount;
    let origin = '';
    let stamp;
    if (dispatch) {
      if (Number.isFinite(stats.poseCaptureTimeMs)) {
        origin = 'capture';
        stamp = stats.poseCaptureTimeMs;
      } else if (Number.isFinite(stats.posePresentationTimeMs)) {
        origin = 'presentation';
        stamp = stats.posePresentationTimeMs;
      }
    } else stamp = cv.getLatestPoseFrame()?.timestampMs;
    if (samples.length && count < samples[samples.length - 1].count) samples.length = 0;
    samples.push({time, count, origin, age:stamp == null ? null : time - stamp});
    while (samples[0].time < time - 3000) samples.shift();
    if (time < nextPaint) return;
    nextPaint = time + 500;
    const first = samples[0];
    const rate = time > first.time ? (count - first.count) * 1000 / (time - first.time) : 0;
    const ages = samples.flatMap(s => s.origin === origin && s.age !== null ? [s.age] : []).sort((a,b) => a-b);
    const mid = Math.floor(ages.length / 2);
    const median = ages.length ? Math.round((ages[mid] + ages[(ages.length-1) >> 1]) / 2) : '—';
    if (dispatch) {
      const inference = stats.runtimeInferenceDurationMs;
      panel.textContent = `${label} · ${rate.toFixed(1)} fps\n` +
        `Median pose age: ${median} ms${origin ? ` (${origin})` : ''}\n` +
        `Inference: ${Number.isFinite(inference) ? inference.toFixed(1) : '—'} ms` + bufferLine();
    } else {
      panel.textContent = `${label} · ${stats.sourceWidth}×${stats.sourceHeight}→${stats.transferWidth}×${stats.transferHeight}\n${rate.toFixed(1)} fresh poses/s · median ${median} ms` + bufferLine();
    }
  }
  sample();
  return (/** @type {boolean} */ presenting) => {
    if (panel.hidden === presenting) return;
    panel.hidden = presenting;
    if (presenting) {
      cancelAnimationFrame(frame);
      samples.length = 0;
      nextPaint = 0;
    } else sample();
  };
}
