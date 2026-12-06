// Pure source-check helpers. Angles use the nominal font em, never ink bounds.
// Callers own actual visibility, metadata, geometry acquisition and thresholds.
const vector = (value, length) => (Array.isArray(value) || ArrayBuffer.isView(value))
  && value.length === length && Array.from(value).every(Number.isFinite);

function requireVector(value, length, name) {
  if (!vector(value, length)) throw new TypeError(`Invalid ${name}`);
}

function bounds(value) {
  if (!value || !['minX', 'maxX', 'minY', 'maxY'].every(key => Number.isFinite(value[key]))
    || value.maxX <= value.minX || value.maxY <= value.minY) {
    throw new TypeError('Invalid quad bounds');
  }
  return value;
}

/** Exact unsigned angle in degrees between two world-space point rays. */
export function angularDegrees(a, b, eye) {
  requireVector(a, 3, 'point');
  requireVector(b, 3, 'point');
  requireVector(eye, 3, 'eye');
  const ray = point => {
    const v = point.map((n, i) => n - eye[i]);
    const length = Math.hypot(...v);
    if (!Number.isFinite(length) || length === 0) throw new RangeError('Invalid ray');
    return v.map(n => n / length);
  };
  const u = ray(Array.from(a));
  const v = ray(Array.from(b));
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  return Math.atan2(Math.hypot(...cross), u.reduce((sum, n, i) => sum + n * v[i], 0)) * 180 / Math.PI;
}

/** PlayCanvas Mat4 data: column-major affine transformation, without perspective. */
export function transformPoint(matrix16, pointXYZ) {
  requireVector(matrix16, 16, 'world matrix');
  requireVector(pointXYZ, 3, 'point');
  if (matrix16[3] !== 0 || matrix16[7] !== 0 || matrix16[11] !== 0 || matrix16[15] !== 1) {
    throw new TypeError('World matrix must be affine');
  }
  const [x, y, z] = pointXYZ;
  const result = [0, 1, 2].map(i => matrix16[i] * x + matrix16[4 + i] * y + matrix16[8 + i] * z + matrix16[12 + i]);
  requireVector(result, 3, 'transformed point');
  return result;
}

/**
 * Nominal em vertical, centred at (x,y), in Canvas user coordinates.
 * The actual Canvas CTM includes backing-DPI scaling; do not apply DPI twice.
 * Backing pixels map over the supplied actual local quad, with Canvas Y inverted.
 * The observer may supply the actual glyph centre using ink offsets for location.
 * Height remains the requested nominal font em; this helper infers no text roles.
 */
export function canvasTextSegment({ fontPx, x, y, transform, canvasWidth, canvasHeight, worldMatrix, quadBounds }) {
  requireVector(transform, 6, 'Canvas transform');
  if (![fontPx, x, y, canvasWidth, canvasHeight].every(Number.isFinite)
    || fontPx <= 0 || canvasWidth <= 0 || canvasHeight <= 0) throw new TypeError('Invalid Canvas geometry');
  const q = bounds(quadBounds);
  const [a, b, c, d, e, f] = transform;
  return [y - fontPx / 2, y + fontPx / 2].map(emY => {
    const pixelX = a * x + c * emY + e;
    const pixelY = b * x + d * emY + f;
    return transformPoint(worldMatrix, [
      q.minX + pixelX / canvasWidth * (q.maxX - q.minX),
      q.maxY - pixelY / canvasHeight * (q.maxY - q.minY),
      0,
    ]);
  });
}

/** Conservative width/height minimum, measured between opposite edge midpoints. */
export function angularTargetSize({ worldMatrix, quadBounds, eye }) {
  const q = bounds(quadBounds);
  const midX = q.minX / 2 + q.maxX / 2;
  const midY = q.minY / 2 + q.maxY / 2;
  const world = (x, y) => transformPoint(worldMatrix, [x, y, 0]);
  return Math.min(
    angularDegrees(world(q.minX, midY), world(q.maxX, midY), eye),
    angularDegrees(world(midX, q.minY), world(midX, q.maxY), eye),
  );
}

const thresholdKeys = ['TEXT_MIN', 'BODY', 'H3', 'H2', 'H1', 'TARGET_MIN', 'HAND'];
const roles = new Set(['BODY', 'H1', 'H2', 'H3']);
const identifier = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:#-]{0,127}$/.test(value) ? value : null;
const code = value => typeof value === 'string' && /^[A-Z][A-Z0-9_]{0,63}$/.test(value) ? value : 'UNSUPPORTED';

/**
 * Privacy boundary: returns only identifier, kind, angles, decision and codes.
 * Unknown/missing measurements remain not-proven, never silently omitted.
 * Both visible text and enabled visible targets are required by default.
 * A per-frame caller may disable coverage; the journey must still check it strictly.
 * No product threshold defaults or inferred semantic roles are provided.
 */
export function assessLegibility({ rows, unsupported = [], thresholds, requireCoverage = true } = {}) {
  const issues = new Set(Array.isArray(unsupported) ? unsupported.map(code) : ['INVALID_UNSUPPORTED']);
  const validThresholds = thresholds && thresholdKeys.every(key => Number.isFinite(thresholds[key]) && thresholds[key] > 0);
  if (!validThresholds) issues.add('INVALID_THRESHOLDS');
  if (!Array.isArray(rows)) issues.add('INVALID_ROWS');
  if (typeof requireCoverage !== 'boolean') issues.add('INVALID_COVERAGE_OPTION');
  const output = [];
  let texts = 0;
  let targets = 0;
  for (const input of Array.isArray(rows) ? rows : []) {
    const row = input && typeof input === 'object' ? input : {};
    if (row.visible === false) continue;
    if ((row.kind === 'target' || row.kind === 'hand') && row.enabled === false) continue;
    const kind = ['text', 'target', 'hand'].includes(row.kind) ? row.kind : null;
    const id = identifier(row.id);
    let proven = true;
    if (!id) { issues.add('INVALID_ID'); proven = false; }
    if (!kind) { issues.add('INVALID_KIND'); proven = false; }
    if (row.visible !== true) { issues.add('VISIBILITY_NOT_PROVEN'); proven = false; }
    if ((kind === 'target' || kind === 'hand') && row.enabled !== true) { issues.add('ENABLED_NOT_PROVEN'); proven = false; }
    const angularDeg = Number.isFinite(row.angularDeg) && row.angularDeg >= 0 && row.angularDeg <= 180 ? row.angularDeg : null;
    if (angularDeg === null) { issues.add('GEOMETRY_NOT_PROVEN'); proven = false; }
    let minimumDeg = null;
    if (kind === 'text') {
      texts++;
      if (row.role != null && !roles.has(row.role)) { issues.add('ROLE_NOT_PROVEN'); proven = false; }
      if (validThresholds) minimumDeg = roles.has(row.role) ? Math.max(thresholds.TEXT_MIN, thresholds[row.role]) : thresholds.TEXT_MIN;
    } else if (kind === 'target') {
      targets++;
      if (validThresholds) minimumDeg = thresholds.TARGET_MIN;
    } else if (kind === 'hand') {
      targets++; // A hand target is target coverage, with the stricter hand minimum.
      if (validThresholds) minimumDeg = thresholds.HAND;
    }
    output.push({ id, kind, angularDeg, minimumDeg, pass: proven && minimumDeg !== null && angularDeg !== null && angularDeg >= minimumDeg });
  }
  if (requireCoverage !== false && !texts) issues.add('EMPTY_TEXT');
  if (requireCoverage !== false && !targets) issues.add('EMPTY_TARGETS');
  return { pass: issues.size === 0 && output.every(row => row.pass), rows: output, unsupported: [...issues] };
}
