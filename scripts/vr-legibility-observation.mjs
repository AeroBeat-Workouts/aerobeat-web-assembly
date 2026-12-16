// Opt-in E2E instrumentation only. No product exports, UI, input or calibration changes.
import { angularDegrees, canvasTextSegment, angularTargetSize, assessLegibility } from './vr-legibility-math.mjs';

/** Normal public import, resolved through this checkout's installed supplier pin. */
export async function loadPublicVrThresholds(load = () => import('@aerobeat/web-ui/menu-kit')) {
  const metrics = (await load()).SIZE_PROFILES?.VR ?? {};
  // Final Dec6 00:40 approval. Reject an old supplier rather than silently testing old limits.
  const expected = { TEXT_MIN: 25, BODY: 38, H3: 40, H2: 45, H1: 55, TARGET_MIN: 75, TARGET_HAND: 94, TARGET_GAP: 25 };
  if (Object.entries(expected).some(([key, value]) => metrics[key] !== value)) throw new Error('Quest2 legibility NOT PROVEN: final public menu-kit metrics await normal pin intake');
  // Approved angular equivalents are rounded to .05 degrees, not physical pixel sizes.
  // They define the oracle only. Every measured size below comes from world geometry.
  const degrees = value => Math.round(value * (40 / 1000) * 20) / 20;
  return Object.fromEntries(['TEXT_MIN', 'BODY', 'H3', 'H2', 'H1', 'TARGET_MIN', 'HAND'].map(key => [key, degrees(metrics[key === 'HAND' ? 'TARGET_HAND' : key])]));
}

/** Pre-load Canvas observer. Never retains strings, pixels, profiles or accounts. */
export function installVrLegibilityObserver() {
  if (window.__vrLegibilityObservation) return;
  const records = new WeakMap();
  let errors = 0;
  const state = { installed: false, read: canvas => records.get(canvas) ?? null, errors: () => errors };
  window.__vrLegibilityObservation = state;
  const install = proto => {
    if (!proto) return;
    for (const name of ['fillText', 'strokeText', 'clearRect', 'drawImage', 'clip']) {
      const descriptor = Object.getOwnPropertyDescriptor(proto, name);
      if (typeof descriptor?.value !== 'function') continue;
      const original = descriptor.value;
      Object.defineProperty(proto, name, { ...descriptor, value: function (...args) {
        const result = Reflect.apply(original, this, args); // preserve actual draw, receiver and exceptions
        try {
          let record = records.get(this.canvas);
          if (!record || record.width !== this.canvas.width || record.height !== this.canvas.height) record = { width: this.canvas.width, height: this.canvas.height, rows: [], unsupported: [] };
          const m = this.getTransform();
          if (name === 'clearRect') {
            if (m.a === 1 && m.b === 0 && m.c === 0 && m.d === 1 && m.e === 0 && m.f === 0 && args[0] <= 0 && args[1] <= 0 && args[2] >= this.canvas.width && args[3] >= this.canvas.height) { record.rows = []; record.unsupported = []; }
          } else if (name === 'clip') {
            record.unsupported.push('canvas-clipping-uninspectable');
          } else if (name === 'drawImage') {
            // Raster images may contain type. No OCR/text-free claim from texture existence.
            record.unsupported.push('raster-image-text-uninspectable');
          } else if (this.globalAlpha > 0 && String(args[0]).trim().length) {
            const font = /(?:^|\s)(\d+(?:\.\d+)?)px(?:\s|\/)/u.exec(this.font);
            if (!font) record.unsupported.push('font-em-unavailable');
            else if (record.rows.length >= 2048) record.unsupported.push('canvas-text-observation-truncated');
            else {
              const measured = this.measureText(args[0]);
              let x = Number(args[1]), y = Number(args[2]);
              // Nominal em HEIGHT, positioned at actual glyph centre; not the ink's pixel height.
              x += ((measured.actualBoundingBoxRight ?? 0) - (measured.actualBoundingBoxLeft ?? 0)) / 2;
              y += ((measured.actualBoundingBoxDescent ?? 0) - (measured.actualBoundingBoxAscent ?? 0)) / 2;
              record.rows.push({ fontPx: Number(font[1]), x, y, transform: [m.a, m.b, m.c, m.d, m.e, m.f] });
              if (this.globalCompositeOperation !== 'source-over') record.unsupported.push('text-compositing-uninspectable');
              if (this.filter && this.filter !== 'none') record.unsupported.push('text-filter-uninspectable');
            }
          }
          records.set(this.canvas, record);
        } catch { errors++; } // never corrupt a successful author draw
        return result;
      } });
    }
  };
  install(globalThis.CanvasRenderingContext2D?.prototype);
  install(globalThis.OffscreenCanvasRenderingContext2D?.prototype);
  state.installed = true;
}

/** Ephemeral geometry read: caller MUST NOT serialize/log its result. */
export function readVrLegibilityGeometry() {
  const x = window.__integration, menu = x?.menu, renderer = x?.game?.graph?.renderer;
  const observer = window.__vrLegibilityObservation, unsupported = [], texts = [], targets = [], coverage = [];
  const visible = node => { for (let n = node; n; n = n.parent) if (n.enabled === false) return false; return Boolean(node); };
  const vector = v => v && [v.x, v.y, v.z].every(Number.isFinite) ? [v.x, v.y, v.z] : null;
  if (!renderer) unsupported.push('native-renderer-unavailable');
  if (!menu?.xr?.active || !menu.context?.xr) unsupported.push('native-xr-not-active');
  if (!observer?.installed || observer.errors()) unsupported.push('preload-canvas-observer-unavailable');
  // Runtime updates this from the genuine XR-driven camera each native frame; not IWER's requested pose.
  const eye = vector(menu?.context?.headPosition);
  if (!eye) unsupported.push('current-native-head-unavailable');
  const canvases = new Set(), meshCoverage = new Set();
  const bounds = mesh => {
    const a = mesh?.aabb, min = a?.getMin?.(), max = a?.getMax?.();
    return min && max ? { minX: min.x, maxX: max.x, minY: min.y, maxY: max.y } : null;
  };
  function textSurface(id, entity, canvas, plane = 'xy') {
    if (!visible(entity) || entity.render?.enabled === false) return;
    const mesh = entity.render?.meshInstances?.[0]?.mesh;
    const box = bounds(mesh), rawMatrix = entity.getWorldTransform?.().data;
    const record = observer?.read(canvas);
    if (!canvas || !box || !rawMatrix || !record) { unsupported.push(`${id}:visible-text-surface-unobserved`); return; }
    let worldMatrix = Array.from(rawMatrix), quadBounds = box;
    // Native PlayCanvas HUD plane is XZ. Use its actual mesh extents and node matrix.
    if (plane === 'xz') {
      const min = mesh.aabb.getMin(), max = mesh.aabb.getMax();
      quadBounds = { minX: min.x, maxX: max.x, minY: min.z, maxY: max.z };
      worldMatrix = [rawMatrix[0], rawMatrix[1], rawMatrix[2], rawMatrix[3], rawMatrix[8], rawMatrix[9], rawMatrix[10], rawMatrix[11], rawMatrix[4], rawMatrix[5], rawMatrix[6], rawMatrix[7], rawMatrix[12], rawMatrix[13], rawMatrix[14], rawMatrix[15]];
    }
    canvases.add(canvas); meshCoverage.add(entity);
    for (const code of record.unsupported) unsupported.push(`${id}:${code}`);
    if (!(quadBounds.maxX > quadBounds.minX && quadBounds.maxY > quadBounds.minY)) { unsupported.push(`${id}:nonplanar-text-surface`); return; }
    for (const row of record.rows) texts.push({ ...row, id, visible: true, canvasWidth: canvas.width, canvasHeight: canvas.height, worldMatrix, quadBounds });
  }
  const parts = [...(x?.round5?.kit?.items ?? [])];
  for (const part of parts) {
    // Render visibility, not only enabled input: disabled labels still count.
    if (!part.alive || part.hidden || !visible(part.plate) || !(part.show > 0)) continue;
    const id = String(part.id);
    textSurface(id, part.plate, part.canvas);
    if (part.show < .99 || part.want !== 1 || part.removing) unsupported.push(`${id}:part-transition-not-settled`);
  }
  if (parts.some(p => p.alive && !p.hidden && p.show > 0)) coverage.push('menu-kit');
  for (const [key, name] of [['xrHud', 'native-hud'], ['xrDevPanel', 'native-dev-panel']]) {
    const hud = renderer?.[key];
    if (hud && visible(hud.entity)) { textSurface(name, hud.entity, hud.canvas, 'xz'); coverage.push(name); }
  }
  // Current renderer feedback uses a separately rasterized glyph atlas. Do not equate the full quad
  // height with its glyph em or silently skip it. Its producer needs an actual glyph-height contract.
  if ((renderer?.feedbackPool ?? []).some(row => visible(row.root))) { unsupported.push('native-feedback:bitmap-font-em-unavailable'); coverage.push('native-feedback'); }
  const hand = [...(menu?.app?.xr?.session?.inputSources ?? [])].some(source => Boolean(source.hand));
  for (const target of menu?.hands?.targets ?? []) {
    if (target.disabled || !visible(target.entity)) continue;
    const part = parts.find(p => p.id === target.name);
    if (part && (part.disabled || !part.target?.live)) continue;
    if (menu.moving) { unsupported.push('input-targets-transition-not-settled'); continue; }
    if (target.inset) { unsupported.push(`${target.name}:native-hit-inset-uninspectable`); continue; }
    const nodes = [target.entity], boxes = [];
    while (nodes.length) {
      const node = nodes.pop(); if (!visible(node)) continue;
      for (const mi of node.render?.enabled === false ? [] : node.render?.meshInstances ?? []) if (mi.visible !== false) boxes.push(mi.aabb);
      nodes.push(...(node.children ?? []));
    }
    if (!boxes.length) { unsupported.push(`${target.name}:native-hit-geometry-unavailable`); continue; }
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const box of boxes) { const a = vector(box.getMin()), b = vector(box.getMax()); if (!a || !b) continue; for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], a[i]); max[i] = Math.max(max[i], b[i]); } }
    // Same actual world AABB union used by native hands' registered hit area, NOT CSS px as metres.
    const cx = (min[0] + max[0]) / 2, cy = (min[1] + max[1]) / 2, cz = (min[2] + max[2]) / 2;
    targets.push({ id: String(target.name), kind: hand ? 'hand' : 'target', visible: true, enabled: true,
      worldMatrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, cx, cy, cz, 1],
      quadBounds: { minX: (min[0] - max[0]) / 2, maxX: (max[0] - min[0]) / 2, minY: (min[1] - max[1]) / 2, maxY: (max[1] - min[1]) / 2 } });
  }
  // Find visible Canvas text that is NOT covered by the known kit/native surfaces. Scene objects,
  // accounts and geometry never leave the private read except the ephemeral measured spans above.
  const queue = menu?.app?.root ? [menu.app.root] : [];
  while (queue.length) {
    const node = queue.pop(); if (!visible(node)) continue;
    if (node.element?.type === 'text') unsupported.push('visible-native-element-text-uninspectable');
    for (const mi of node.render?.enabled === false ? [] : node.render?.meshInstances ?? []) {
      if (mi.visible === false || meshCoverage.has(node)) continue;
      const mat = mi.material;
      const textures = [mat?.emissiveMap, mat?.diffuseMap, mat?.opacityMap];
      for (const key of ['uTex', 'uFace']) textures.push(mat?.getParameter?.(key)?.data);
      for (const tex of textures.filter(Boolean)) {
        const source = tex.getSource?.();
        if (source && observer?.read(source) && !canvases.has(source)) unsupported.push('visible-canvas-text-surface-unmapped');
      }
    }
    queue.push(...(node.children ?? []));
  }
  return { eye, texts, targets, unsupported: [...new Set(unsupported)], coverage: [...new Set(coverage)] };
}

/** The only returned/persistable form: ids, angular values/minima, booleans and coverage codes. */
export async function captureVrLegibility(page, thresholds) {
  const measured = await page.evaluate(readVrLegibilityGeometry);
  const unsupported = [...measured.unsupported], rows = [];
  for (const text of measured.texts) {
    try { const [a, b] = canvasTextSegment(text); rows.push({ id: text.id, kind: 'text', visible: true, angularDeg: angularDegrees(a, b, measured.eye) }); }
    catch { unsupported.push(`${text.id}:text-world-measurement-unavailable`); }
  }
  for (const target of measured.targets) {
    try { const value = angularTargetSize({ ...target, eye: measured.eye }); rows.push({ id: target.id, kind: target.kind, visible: true, enabled: true, angularDeg: typeof value === 'number' ? value : value.minimumDeg }); }
    catch { unsupported.push(`${target.id}:target-world-measurement-unavailable`); }
  }
  // Closed codes only; never turn an arbitrary source id/content into a diagnostic message.
  const codes = new Set(['native-renderer-unavailable', 'native-xr-not-active', 'preload-canvas-observer-unavailable', 'current-native-head-unavailable', 'visible-text-surface-unobserved', 'raster-image-text-uninspectable', 'font-em-unavailable', 'canvas-clipping-uninspectable', 'canvas-text-observation-truncated', 'text-compositing-uninspectable', 'text-filter-uninspectable', 'nonplanar-text-surface', 'part-transition-not-settled', 'bitmap-font-em-unavailable', 'input-targets-transition-not-settled', 'native-hit-inset-uninspectable', 'native-hit-geometry-unavailable', 'visible-native-element-text-uninspectable', 'visible-canvas-text-surface-unmapped', 'text-world-measurement-unavailable', 'target-world-measurement-unavailable']);
  const safeCodes = unsupported.map(value => String(value).split(':').at(-1)).map(code => codes.has(code) ? code.toUpperCase().replaceAll('-', '_') : 'UNSUPPORTED');
  return { ...assessLegibility({ rows, unsupported: [...new Set(safeCodes)], thresholds, requireCoverage: false }), coverage: measured.coverage,
    convention: 'Canvas requested nominal font-em height after actual backing transform/DPI and real mesh/world scale; current native XR head. No semantic BODY/header claim without actual per-run role metadata. Targets use native registered world-AABB hit extents; active tracked hands use HAND minimum.' };
}
