// Opt-in QA only; importing this module installs nothing and changes no driver.
// Parent: context.addInitScript(installRound5CanvasObserver) BEFORE page load.
// Then wrap EACH existing screenshot attempt with captureRound5Snapshot(page,
// () => page.screenshot(existingOptions), {label}). Retain the returned PNG and
// observation together; keep existing blank-frame/assertion/failure handling.
import { createHash } from 'node:crypto';

/** Self-contained browser init function. Reuses original-author Canvas operations. */
export function installRound5CanvasObserver() {
  if (window.__round5CaptureObservation) return;
  const records = new WeakMap(), identities = new WeakMap();
  let nextId = 0, errors = 0;
  const copyArg = value => typeof value === 'number' || typeof value === 'string' ? value
    : Array.isArray(value) && value.every(v => typeof v === 'number') ? [...value] : null;
  const state = {
    installed: false,
    identity(object) {
      if (!object || typeof object !== 'object') return null;
      if (!identities.has(object)) identities.set(object, ++nextId);
      return identities.get(object);
    },
    read(canvas) {
      const record = records.get(canvas);
      return { observed: Boolean(record), history: 'Calls on this backing canvas since observer installation, not an isolated screenshot-frame paint trace.', operations: (record?.rows ?? []).map(row => ({ ...row,
        args: row.args.map(copyArg), transform: row.transform ? [...row.transform] : null })),
      dropped: record?.dropped ?? 0, observerErrors: errors };
    },
  };
  window.__round5CaptureObservation = state;
  if (typeof CanvasRenderingContext2D === 'undefined') return;
  for (const name of ['fillText', 'strokeText', 'roundRect', 'fill', 'stroke', 'fillRect', 'strokeRect']) {
    const proto = CanvasRenderingContext2D.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(proto, name);
    if (typeof descriptor?.value !== 'function' || (!descriptor.configurable && !descriptor.writable)) continue;
    const original = descriptor.value;
    Object.defineProperty(proto, name, { ...descriptor, value: function (...args) {
      // Original receiver, arguments, return and exceptions are delegated unchanged.
      const result = Reflect.apply(original, this, args);
      try {
        const record = records.get(this.canvas) ?? { rows: [], dropped: 0 };
        if (record.rows.length < 4096) record.rows.push({ operation: name, args: args.map(copyArg),
          font: this.font, fill: typeof this.fillStyle === 'string' ? this.fillStyle : null,
          stroke: typeof this.strokeStyle === 'string' ? this.strokeStyle : null,
          lineWidth: this.lineWidth, transform: [...this.getTransform().toFloat64Array()] });
        else record.dropped++;
        records.set(this.canvas, record);
      } catch { errors++; } // Observation must never turn a successful native draw into a failure.
      return result;
    } });
  }
  state.installed = true;
}

/** Self-contained page.evaluate function. Reads the real production contracts only. */
export async function observeRound5Capture({ label = null, phase = 'before' } = {}) {
  if (phase === 'before' && document.fonts?.ready) await document.fonts.ready;
  const finite = value => Number.isFinite(value) ? value : null;
  const primitive = value => ['string', 'number', 'boolean'].includes(typeof value) ? value : null;
  // UI token data only. No general app/auth serialization or supplier callbacks.
  const data = (value, depth = 0) => {
    if (value === null || typeof value !== 'object') return primitive(value);
    if (depth > 4) return null;
    if (Array.isArray(value) || ArrayBuffer.isView(value)) return Array.from(value).slice(0, 128).map(v => data(v, depth + 1));
    if (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null) return null;
    return Object.fromEntries(Object.entries(Object.getOwnPropertyDescriptors(value)).slice(0, 128)
      .filter(([, descriptor]) => 'value' in descriptor).map(([key, descriptor]) => [key, data(descriptor.value, depth + 1)]));
  };
  const x = window.__integration, kit = x?.round5?.kit, observer = window.__round5CaptureObservation;
  const materials = part => {
    const rows = [], queue = part.inner ? [part.inner] : [], seen = new Set();
    let visited = 0;
    while (queue.length && visited < 128) {
      const node = queue.shift();
      if (seen.has(node)) continue;
      seen.add(node); visited++;
      for (const mi of node.render?.meshInstances ?? []) {
        if (rows.length >= 128) break;
        const material = mi.material;
        const parameters = {};
        // Public ShaderMaterial getter used by the actual theme.parts supplier.
        for (const key of ['uTint', 'uTube', 'uBand', 'uProg', 'uHead', 'uHover', 'uFlash', 'uMode', 'uRefl', 'uBase', 'uPx', 'uWob', 'uAlpha', 'uSink', 'uFloor']) {
          try { parameters[key] = data(material?.getParameter?.(key)?.data); }
          catch { parameters[key] = null; }
        }
        rows.push({ entity: primitive(node.name), name: primitive(material?.name),
          depthTest: primitive(material?.depthTest), depthWrite: primitive(material?.depthWrite),
          blendType: primitive(material?.blendType), cull: primitive(material?.cull), parameters });
      }
      queue.push(...(node.children ?? []));
    }
    return { rows, nodesVisited: visited, truncated: queue.length > 0 || rows.length >= 128,
      meshRadius: null, supplierClosure: null };
  };
  const parts = [...(kit?.items ?? [])].filter(p => p.alive && !p.removing && !p.hidden && p.want === 1);
  return {
    // Query/fragment are unnecessary for load binding and may contain OAuth return codes.
    label, phase, url: location.href.split(/[?#]/u)[0], timeOrigin: performance.timeOrigin, sampledAt: performance.now(),
    viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
    route: x?.round5?.route ?? null, difficulty: x?.round5?.difficulty ?? null,
    signedIn: x?.auth?.signedIn ?? null, tier: x?.state?.athleteTier ?? null,
    kitInstance: observer?.identity(kit) ?? null, menuInstance: observer?.identity(x?.menu) ?? null,
    xrActive: x?.menu?.xr?.active ?? null, menuMoving: x?.menu?.moving ?? null,
    fontSetStatus: document.fonts?.status ?? null, fontReadyAwaited: phase === 'before' && Boolean(document.fonts?.ready),
    fontFaces: document.fonts ? [...document.fonts].map(f => ({ family: f.family, style: f.style, weight: f.weight, status: f.status })) : null,
    runtimeTokens: data(kit?.tokens), themeId: x?.menu?.theme?.id ?? null,
    observerInstalled: observer?.installed ?? false,
    cssFreeze: typeof document.querySelector === 'function' ? Boolean(document.querySelector('style[data-round5-capture-freeze]')?.sheet) : null,
    nativeAnimationFreeze: null,
    parts: parts.map(p => {
      const drawing = p.canvas && observer ? observer.read(p.canvas) : null;
      const fonts = [...new Set((drawing?.operations ?? []).filter(o => /Text$/u.test(o.operation)).map(o => o.font))];
      return { key: p.key ?? null, id: p.id ?? null, kind: p.kind ?? null,
        x: finite(p.x), y: finite(p.y), w: finite(p.w), h: finite(p.h ?? p.canvasSize?.[1]), depth: finite(p.depth),
        heightSource: Number.isFinite(p.h) ? 'part.h' : Number.isFinite(p.canvasSize?.[1]) ? 'part.canvasSize[1]' : null,
        shown: finite(p.show), want: finite(p.want), canvasSize: data(p.canvasSize), plateSize: data(p.plateSize),
        textBounds: data(p.textBounds), canvas: p.canvas ? { width: p.canvas.width, height: p.canvas.height } : null,
        drawing, fontAvailability: fonts.map(font => ({ font, check: document.fonts?.check(font) ?? null })),
        materials: materials(p) };
    }),
    gaps: ['This observer applies no native/world/video/gameplay freeze; supported cosmetic CSS freeze is recorded separately in cssFreeze.',
      'Canvas requested font/check/loaded faces do not identify actual selected fallback; fallback UNKNOWN.',
      'Gradient/pattern stops, unsupported draw arguments, native mesh radius and supplier closure values UNKNOWN.',
      'Runtime tokens are suppliers, not proof each token was painted; Canvas calls are per backing canvas, capped4096 with dropped count.',
      'Uniforms are actual observed scalar/array values only; missing/texture/object parameters are null, not inferred.',
      'Sampling brackets a screenshot, not an atomic GPU/video frame. Missing pre-load observer cannot recover earlier paint.'],
  };
}

/** Parent-only screenshot seam; never called by normal checks unless explicitly wired.
 * takeScreenshot must return the actual final Buffer/Uint8Array from ONE existing
 * screenshot attempt. Do not pass a callback that navigates, redraws or drives UI.
 */
export async function captureRound5Snapshot(page, takeScreenshot, { label } = {}) {
  const before = await page.evaluate(observeRound5Capture, { label, phase: 'before' });
  const png = await takeScreenshot();
  const after = await page.evaluate(observeRound5Capture, { label, phase: 'after' });
  if (!(png instanceof Uint8Array)) throw new TypeError('Existing screenshot attempt must return its actual PNG bytes');
  const ids = observation => observation.parts.map(p => p.id).sort().join('\n');
  return { png, observation: { label, pngSha256: createHash('sha256').update(png).digest('hex'), pngBytes: png.byteLength,
    binding: { sameLoad: before.timeOrigin === after.timeOrigin && before.url === after.url,
      sameKit: before.kitInstance !== null && before.kitInstance === after.kitInstance,
      sameMenu: before.menuInstance !== null && before.menuInstance === after.menuInstance,
      sameRoute: before.route === after.route, samePartIds: ids(before) === ids(after),
      note: 'Bracketing observations and exact returned PNG bytes; stability flags are observations, NOT a fidelity verdict or atomic-frame guarantee.' },
    before, after } };
}
