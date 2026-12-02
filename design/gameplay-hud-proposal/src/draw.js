// Shared 2D drawing helpers for the gameplay HUD proposal mock (not game code).

/** Rounded-rectangle path. */
export const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

/** The aqua mock's icon set: pause, resume, next, calibrate, volume, fullscreen, recenter, replay, exitvr, back. u = half-size. */
export function glyph(g, kind, cx, cy, u, ink) {
  g.save();
  g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = u * 0.24; g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'pause') {
    rr(g, cx - u * 0.78, cy - u, u * 0.55, u * 2, u * 0.16); g.fill();
    rr(g, cx + u * 0.23, cy - u, u * 0.55, u * 2, u * 0.16); g.fill();
  } else if (kind === 'resume' || kind === 'next') {
    const dx = kind === 'next' ? -u * 0.25 : 0;
    g.beginPath(); g.moveTo(cx - u * 0.6 + dx, cy - u); g.lineTo(cx + u * 1.05 + dx, cy); g.lineTo(cx - u * 0.6 + dx, cy + u); g.closePath(); g.fill();
    if (kind === 'next') { rr(g, cx + u * 0.82, cy - u, u * 0.3, u * 2, u * 0.1); g.fill(); }
  } else if (kind === 'calibrate') {          // T-pose: the body calibration pose
    g.beginPath(); g.arc(cx, cy - u * 0.74, u * 0.27, 0, Math.PI * 2); g.fill();
    g.beginPath();
    g.moveTo(cx - u * 1.05, cy - u * 0.22); g.lineTo(cx + u * 1.05, cy - u * 0.22);
    g.moveTo(cx, cy - u * 0.36); g.lineTo(cx, cy + u * 0.32);
    g.moveTo(cx, cy + u * 0.32); g.lineTo(cx - u * 0.48, cy + u * 1.05);
    g.moveTo(cx, cy + u * 0.32); g.lineTo(cx + u * 0.48, cy + u * 1.05);
    g.stroke();
  } else if (kind === 'volume') {
    g.beginPath();
    g.moveTo(cx - u * 1.05, cy - u * 0.36); g.lineTo(cx - u * 0.6, cy - u * 0.36); g.lineTo(cx - u * 0.1, cy - u * 0.86);
    g.lineTo(cx - u * 0.1, cy + u * 0.86); g.lineTo(cx - u * 0.6, cy + u * 0.36); g.lineTo(cx - u * 1.05, cy + u * 0.36); g.closePath(); g.fill();
    g.beginPath(); g.arc(cx + u * 0.05, cy, u * 0.5, -0.85, 0.85); g.stroke();
    g.beginPath(); g.arc(cx + u * 0.05, cy, u * 0.95, -0.85, 0.85); g.stroke();
  } else if (kind === 'fullscreen') {
    const a = u * 0.95, b = u * 0.5;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      g.beginPath(); g.moveTo(cx + sx * a, cy + sy * (a - b)); g.lineTo(cx + sx * a, cy + sy * a); g.lineTo(cx + sx * (a - b), cy + sy * a); g.stroke();
    }
  } else if (kind === 'recenter' || kind === 'replay') {
    const r = u * 0.88, t0 = -0.3 * Math.PI, t1 = 1.42 * Math.PI;
    g.beginPath(); g.arc(cx, cy, r, t0, t1); g.stroke();
    const ex = cx + r * Math.cos(t1), ey = cy + r * Math.sin(t1), dx = -Math.sin(t1), dy = Math.cos(t1), nx = Math.cos(t1), ny = Math.sin(t1), h = u * 0.46;
    g.beginPath(); g.moveTo(ex + dx * h, ey + dy * h); g.lineTo(ex + nx * h * 0.75, ey + ny * h * 0.75); g.lineTo(ex - nx * h * 0.75, ey - ny * h * 0.75); g.closePath(); g.fill();
    if (kind === 'recenter') { g.beginPath(); g.arc(cx, cy, u * 0.24, 0, Math.PI * 2); g.fill(); }
  } else if (kind === 'back') {              // an arrow pointing back (the aqua theme's Back dome)
    g.lineWidth = u * 0.26;
    g.beginPath(); g.moveTo(cx + u, cy); g.lineTo(cx - u, cy); g.moveTo(cx - u * 0.1, cy - u * 0.9); g.lineTo(cx - u, cy); g.lineTo(cx - u * 0.1, cy + u * 0.9); g.stroke();
  } else if (kind === 'exitvr') {            // the headset, and an arrow out of it
    g.lineWidth = u * 0.2;
    rr(g, cx - u * 1.05, cy - u * 0.38, u * 2.1, u * 1.0, u * 0.3); g.stroke();
    g.beginPath(); g.arc(cx, cy + u * 0.62, u * 0.26, Math.PI, 0); g.stroke();
    g.beginPath(); g.moveTo(cx, cy - u * 0.15); g.lineTo(cx, cy - u * 1.1); g.stroke();
    g.beginPath(); g.moveTo(cx - u * 0.36, cy - u * 0.76); g.lineTo(cx, cy - u * 1.12); g.lineTo(cx + u * 0.36, cy - u * 0.76); g.stroke();
  }
  g.restore();
}

export function makeCanvas(w, h, draw, S = 2) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
  const g = c.getContext('2d'); g.scale(S, S); draw(g);
  return c;
}

/** Shader material helper shared by both theme modules. */
export function shaderMat(pc, name, vs, fs, { depthWrite = false, cull = pc.CULLFACE_NONE, params = {} } = {}) {
  const m = new pc.ShaderMaterial({ uniqueName: name, vertexGLSL: vs, fragmentGLSL: fs,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0 } });
  m.blendType = pc.BLEND_PREMULTIPLIED; m.depthTest = true; m.depthWrite = depthWrite; m.cull = cull;
  for (const [k, v] of Object.entries(params)) m.setParameter(k, v);
  m.update();
  return m;
}
