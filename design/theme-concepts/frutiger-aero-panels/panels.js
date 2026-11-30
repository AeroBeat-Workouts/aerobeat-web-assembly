// AeroBeat design concept: the frutiger-aero menu as floating frosted-glass panels.
// Bead aerobeat-web-assembly-hdov. A standalone prototype for Derrick's approval, NOT the menu runtime
// and NOT a theme. It reuses the menu's target set and 1600x1000 design frame so it can be compared
// with the current bubble theme, and a tiny local state machine to show hover / hold / select.
//
// URL: ?screen=home|preview  &state=idle|hover|hold|select  &target=<panel id>  &view=front|side
//      &ui=0 (hide the control bar)  &paused=1 (freeze the clock; screenshots step it by hand)
import * as pc from 'playcanvas';

const DEG = Math.PI / 180;
const DW = 1600, DH = 1000, FOV = 40, TAN = Math.tan(FOV / 2 * DEG), FOCAL = DH / 2 / TAN;
const EYE = new pc.Vec3(0, 1.6, 0);
const PITCH = -Math.atan(20 / FOCAL) / DEG;           // the theme's horizon row 480
const SKY = '../../theme-demo/aero-360/theme/assets/sky/frutiger-aero-360-A.jpg';
const COVERS = '../../hand-ui/assets/';
const FONT = 'Selawik';
const HOLD_TIME = 1.0;
const ARC_YAW = 0.35, ARC_PITCH = 0.2;              // how far panels turn toward the eye (1 = fully)                                 // seconds of hold to select
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const easeOutBack = (x) => { x = clamp01(x); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const Q = new URLSearchParams(location.search);
const DATA = window.AEROBEAT_PROTOTYPE;

// ---------------------------------------------------------------------------------------------
// Layout: design px on the 1600x1000 frame (same target spots as the current theme), plus the
// distance of each tier from the eye. Panels sit on a gentle arc around the athlete: every panel is
// placed along its design ray at its tier depth and turned to face the eye.
// ---------------------------------------------------------------------------------------------
const TIER = { hero: 1.75, rec: 2.0, song: 1.85, bar: 1.6, play: 1.55 };
const SCREENS = {
  home: [
    { id: 'hero', kind: 'hero', cx: 430, cy: 400, w: 540, h: 440, depth: TIER.hero },
    { id: 'rec0', kind: 'rec', i: 0, cx: 920, cy: 330, w: 200, h: 280, depth: TIER.rec },
    { id: 'rec1', kind: 'rec', i: 1, cx: 1180, cy: 330, w: 200, h: 280, depth: TIER.rec },
    { id: 'rec2', kind: 'rec', i: 2, cx: 1440, cy: 330, w: 200, h: 280, depth: TIER.rec },
    { id: 'library', kind: 'bar', cx: 340, cy: 860, w: 370, h: 160, depth: TIER.bar },
    { id: 'more', kind: 'bar', cx: 1340, cy: 860, w: 370, h: 160, depth: TIER.bar },
  ],
  preview: [
    { id: 'info', kind: 'info', cx: 800, cy: 400, w: 520, h: 500, depth: TIER.hero },
    { id: 'song0', kind: 'song', i: 0, cx: 290, cy: 262, w: 360, h: 200, depth: TIER.song },
    { id: 'song1', kind: 'song', i: 1, cx: 290, cy: 535, w: 360, h: 200, depth: TIER.song },
    { id: 'song2', kind: 'song', i: 2, cx: 1310, cy: 262, w: 360, h: 200, depth: TIER.song },
    { id: 'song3', kind: 'song', i: 3, cx: 1310, cy: 535, w: 360, h: 200, depth: TIER.song },
    { id: 'back', kind: 'bar', cx: 340, cy: 860, w: 370, h: 160, depth: TIER.bar },
    { id: 'play', kind: 'play', cx: 1340, cy: 860, w: 370, h: 160, depth: TIER.play },
  ],
};
// which panel a state button / URL state applies to by default
const DEFAULT_TARGET = {
  home: { hover: 'hero', hold: 'rec1', select: 'hero' },
  preview: { hover: 'song0', hold: 'play', select: 'play' },
};

// ---------------------------------------------------------------------------------------------
// Shaders
// ---------------------------------------------------------------------------------------------
const VS = `
attribute vec3 aPosition; attribute vec2 aUv0;
uniform mat4 matrix_model; uniform mat4 matrix_viewProjection;
varying vec2 vUv; varying vec3 vWorld; varying vec3 vNormal;
void main(){
  vec4 w = matrix_model * vec4(aPosition, 1.0);
  vUv = aUv0; vWorld = w.xyz; vNormal = normalize(mat3(matrix_model) * vec3(0.0, 0.0, 1.0));
  gl_Position = matrix_viewProjection * w;
}`;
const COMMON = `
precision highp float;
varying vec2 vUv; varying vec3 vWorld; varying vec3 vNormal;
uniform vec3 view_position;
vec2 panoUv(vec3 d){ return vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, acos(clamp(d.y, -1.0, 1.0)) / 3.14159265); }
`;
const FS_SKY = COMMON + `
uniform sampler2D uSky;
void main(){ vec3 d = normalize(vWorld - view_position); gl_FragColor = vec4(texture2D(uSky, panoUv(d)).rgb, 1.0); }`;

// The glass panel. One quad covers the panel plus a margin (for its contact shadow and glow).
// p = position in design px from the panel centre, y up.
const NB = 24;
const FS_GLASS = COMMON + `
uniform sampler2D uBlur; uniform sampler2D uTex;
uniform vec2 uSize; uniform float uMargin; uniform float uRadius;
uniform float uAlpha, uHover, uProg, uGlow, uAccent, uTint, uHasTex;
uniform vec4 uBub[${NB}];
float sdRR(vec2 p, vec2 h, float r){ vec2 q = abs(p) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
// 0..1 position along the rim, clockwise from the top centre (arc length, so the band runs at an even speed)
float perim(vec2 p, vec2 h, float r, out float L){
  float a = h.x - r, b = h.y - r, Qq = a + 1.5707963 * r + b; L = 4.0 * Qq;
  vec2 q = abs(p); float sq;
  if (q.x <= a) sq = q.x;
  else if (q.y <= b) sq = a + 1.5707963 * r + (b - q.y);
  else sq = a + r * (1.5707963 - atan(q.y - b, q.x - a));
  float s;
  if (p.x >= 0.0) s = p.y >= 0.0 ? sq : 2.0 * Qq - sq;
  else s = p.y < 0.0 ? 2.0 * Qq + sq : 4.0 * Qq - sq;
  return s / L;
}
void main(){
  vec2 full = uSize + 2.0 * uMargin;
  vec2 p = (vUv - 0.5) * full;
  vec2 h = uSize * 0.5;
  float d = sdRR(p, h, uRadius);
  float inside = 1.0 - smoothstep(-0.7, 0.7, d);
  float ty = clamp(0.5 - p.y / uSize.y, 0.0, 1.0);           // 0 top .. 1 bottom
  vec3 V = normalize(vWorld - view_position);
  float tFrag = length(vWorld - view_position);

  // frosted glass: the pre-blurred sky seen through the panel, tinted toward Aero blue.
  vec3 bg = texture2D(uBlur, panoUv(V)).rgb;
  // bubbles behind the glass show only as soft pale arcs (blurred, as in the reference)
  float bub = 0.0;
  for (int i = 0; i < ${NB}; i++) {
    vec4 B = uBub[i];
    if (B.w <= 0.0) continue;
    vec3 w = B.xyz - view_position; float t = dot(w, V);
    if (t < tFrag + 0.03) continue;
    float rel = length(w - V * t) / B.w;
    float soft = 0.16 + 0.05 * (t - tFrag);
    bub += exp(-pow((rel - 0.93) / soft, 2.0)) * 0.5 + (1.0 - smoothstep(0.7, 1.0, rel)) * 0.12;
  }
  bg += vec3(0.75, 0.95, 1.0) * min(bub, 1.0) * 0.32;
  float lum = dot(bg, vec3(0.3, 0.59, 0.11));
  vec3 tint = mix(vec3(0.0, 0.40, 0.96), vec3(0.08, 0.60, 0.92), ty);
  // grass behind the glass must not turn it mint: push green-dominant backdrops toward the blue tint
  float green = clamp((bg.g - max(bg.r, bg.b)) * 3.0, 0.0, 1.0);
  vec3 g = mix(bg, tint, clamp(uTint + smoothstep(0.45, 0.95, lum) * 0.32 + green * 0.6, 0.0, 1.0));
  g += vec3(0.05) + ty * vec3(0.06);                         // lower part a touch whiter
  // Aero sheen: a soft gloss over the upper part, gently curved
  float sheenLine = h.y * 0.08 - (p.x * p.x) / (h.x * h.x) * h.y * 0.10;
  float sheen = smoothstep(-2.0, 2.0, p.y - sheenLine) * mix(0.05, 0.24, smoothstep(sheenLine, h.y, p.y));
  sheen += exp(-(h.y - p.y) / 7.0) * 0.12 * (1.0 - uAccent);   // lighter band along the top edge, as on the Dock
  g += sheen * vec3(0.9, 0.97, 1.0);
  // Play: the one accent. A cobalt/aqua gel, mostly opaque, glossy top lens and a cyan glow at its foot.
  vec3 top = vec3(0.46, 0.90, 1.0), mid = vec3(0.05, 0.56, 1.0), bot = vec3(0.0, 0.30, 0.86);
  vec3 gel = ty < 0.5 ? mix(top, mid, ty * 2.0) : mix(mid, bot, (ty - 0.5) * 2.0);
  gel = mix(gel, bg, 0.10);
  gel += vec3(0.30, 0.98, 1.0) * smoothstep(0.55, 1.0, ty) * 0.45 * (1.0 - pow(abs(p.x) / h.x, 2.0));
  float lens = sdRR(p - vec2(0.0, h.y * 0.47), vec2(h.x - 12.0, h.y * 0.43), uRadius * 0.85);
  gel += (1.0 - smoothstep(-1.0, 1.0, lens)) * mix(0.10, 0.50, smoothstep(-h.y * 0.05, h.y * 0.9, p.y));
  g = mix(g, gel, uAccent);
  // inner edge light (brighter on hover), then a 1 px rim: brighter on top, brighter off-axis
  float fres = 1.0 - abs(dot(V, normalize(vNormal)));
  g += exp(d / 11.0) * (0.10 + 0.14 * uHover + 0.1 * uAccent) * vec3(0.85, 0.96, 1.0);
  float rimA = mix(0.30, 0.62, smoothstep(-h.y, h.y, p.y)) + 0.38 * uHover + fres * 0.25;
  g = mix(g, vec3(1.0), clamp(exp(-pow((d + 0.9) / 0.9, 2.0)) * rimA, 0.0, 1.0));
  // content: cover art and text, drawn with canvas 2D
  vec2 cuv = (p + h) / uSize;
  vec4 c = texture2D(uTex, vec2(cuv.x, 1.0 - cuv.y));
  g = mix(g, c.rgb, c.a * uHasTex);

  // compose, premultiplied: contact shadow, glass, then additive light (hold band, select glow)
  float sd = sdRR(p + vec2(0.0, 18.0), h - 6.0, uRadius);
  float sh = (1.0 - smoothstep(-uRadius * 0.6, uRadius * 1.5, sd)) * 0.13 * (1.0 - inside);
  vec4 o = vec4(vec3(0.0, 0.10, 0.30) * sh, sh);
  float ga = inside * (0.97 + 0.03 * uAccent);
  o = vec4(g, 1.0) * ga + o * (1.0 - ga);
  // hold progress: a light band running clockwise around the rim from the top centre
  float L; float s = perim(p, h, uRadius, L);
  float on = step(0.001, uProg) * (1.0 - smoothstep(uProg - 0.0005, uProg + 0.002, s));
  float core = exp(-pow((d + 2.0) / 3.2, 2.0));
  float halo = exp(-max(-(d + 2.0), 0.0) / 3.0 - max(d + 2.0, 0.0) / 12.0);   // sharp inside, soft glow outside
  float head = exp(-max(uProg - s, 0.0) * L / 60.0) * on;
  float track = step(0.001, uProg) * core * 0.22;
  float band = on * (core * 1.2 + halo * 0.55) + head * (core * 1.2 + halo * 1.3) + track;
  o.rgb += mix(vec3(0.45, 0.95, 1.0), vec3(1.0), core) * band;
  o.a = max(o.a, clamp(band, 0.0, 1.0));
  // select: a soft aqua-white glow around and a brief brightening inside
  float glow = uGlow * (exp(-max(d, 0.0) / 24.0) * (1.0 - inside) * 0.85 + inside * 0.22);
  o.rgb += vec3(0.6, 0.97, 1.0) * glow;
  o.a = max(o.a, clamp(glow, 0.0, 1.0));
  gl_FragColor = o * uAlpha;
}`;

// A soap bubble on a camera-facing quad: clear centre, iridescent rim, one specular dot near the
// bottom (as in the reference), a soft window highlight top-left. uPopT >= 0 runs the pop tear.
const FS_BUBBLE = COMMON + `
uniform float uAlpha, uSeed, uTime, uPopT; uniform vec2 uPopDir;
void main(){
  vec2 q = (vUv - 0.5) * 2.0 * 1.12; float r = length(q);
  if (r > 1.06) discard;
  float disc = 1.0 - smoothstep(0.985, 1.0, r);
  float ang = atan(q.y, q.x);
  float hue = uSeed + ang * 0.16 + r * 1.3 + uTime * 0.05 + q.y * 0.5;
  vec3 iri = 0.5 + 0.5 * cos(6.2831853 * (hue + vec3(0.0, 0.33, 0.67)));
  iri = mix(vec3(0.72, 0.97, 1.0), iri, 0.42);
  // greener/cyan on the lower right, as in the reference
  iri = mix(iri, vec3(0.55, 1.0, 0.75), smoothstep(0.2, 1.0, (q.x - q.y) * 0.6) * 0.35);
  float film = mix(0.035, 0.5, pow(r, 7.0));
  float rim = exp(-pow((r - 0.955) / 0.035, 2.0)) * 0.55;
  float win = smoothstep(0.55, 0.75, r) * (1.0 - smoothstep(0.82, 0.93, r)) * smoothstep(0.55, 0.95, dot(normalize(q), normalize(vec2(-0.7, 0.7))));
  float spec = exp(-pow(length(q - vec2(0.2, -0.66)) / 0.06, 2.0));
  vec3 col = iri * (film + rim) + vec3(1.0) * (win * 0.32 + spec * 1.1);
  float a = clamp(film * 0.9 + rim + win * 0.3 + spec, 0.0, 1.0);
  if (uPopT >= 0.0) {
    // tear: the film vanishes from the hit point outward; the far side stays as a bright crescent
    // with a whitened cut edge, then thins to a sliver (REFERENCE.md "Bubble pop")
    float k = clamp(uPopT / 0.06, 0.0, 1.0);
    float cut = 0.4 + k * 2.2;
    float from = acos(clamp(dot(q / max(r, 1e-4), uPopDir), -1.0, 1.0));
    float keep = smoothstep(cut - 0.08, cut + 0.08, from);
    float edge = exp(-pow((from - cut) / 0.22, 2.0));
    float thin = 1.0 - clamp((uPopT - 0.06) / 0.06, 0.0, 1.0);
    float band = exp(-pow((r - 0.93) / (0.05 + 0.07 * thin), 2.0));
    float shell = mix(band, 1.0, 0.25 * (1.0 - k));
    col = (iri * (0.5 + rim) * shell + vec3(1.0) * (edge * band * 1.2 + spec)) * keep * thin;
    a = clamp(shell * (0.45 + rim) + edge * band, 0.0, 1.0) * keep * thin;
    if (uPopT > 0.12) discard;
  }
  gl_FragColor = vec4(col, a) * disc * uAlpha;
}`;
const FS_DROP = COMMON + `
uniform float uAlpha; uniform vec3 uColor;
void main(){
  float r = length(vUv - 0.5) * 2.0; if (r > 1.0) discard;
  float a = (1.0 - smoothstep(0.35, 1.0, r)) * uAlpha;
  vec3 c = mix(uColor, vec3(1.0), 1.0 - smoothstep(0.0, 0.5, r));
  gl_FragColor = vec4(c * a, a);
}`;
const FS_RING = COMMON + `
uniform float uAlpha;
void main(){
  float r = length(vUv - 0.5) * 2.0;
  float a = exp(-pow((r - 0.9) / 0.025, 2.0)) * uAlpha;
  gl_FragColor = vec4(vec3(1.0) * a, a);
}`;

// ---------------------------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------------------------
const canvas = document.getElementById('c');
const app = new pc.Application(canvas, { graphicsDeviceOptions: { antialias: true, alpha: false } });
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);
const device = app.graphicsDevice;
const world = app.scene.layers.getLayerByName('World');
world.transparentSortMode = pc.SORTMODE_MANUAL;

const rig = new pc.Entity('rig'); app.root.addChild(rig);
const cam = new pc.Entity('camera');
cam.addComponent('camera', { clearColor: new pc.Color(0.31, 0.61, 0.94), fov: FOV, nearClip: 0.03, farClip: 200,
  gammaCorrection: pc.GAMMA_NONE, toneMapping: pc.TONEMAP_LINEAR });
rig.addChild(cam);
const DESIGN_ROT = new pc.Quat().setFromEulerAngles(PITCH, 0, 0);
const rayAt = (sx, sy) => DESIGN_ROT.transformVector(new pc.Vec3((sx / DW * 2 - 1) * TAN * (DW / DH), (1 - sy / DH * 2) * TAN, -1), new pc.Vec3()).normalize();
const pxAt = (d) => 2 * d * TAN / DH;     // metres per design px at distance d (along the axis)

let view = Q.get('view') === 'side' ? 'side' : 'front';
function fitView() {
  if (app.xr?.active) return;
  app.resizeCanvas();
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, aspect = w / Math.max(1, h);
  if (view === 'side') {
    cam.camera.fov = 46;
    cam.setPosition(1.55, 1.95, 0.25);
    cam.lookAt(new pc.Vec3(-0.15, 1.45, -1.7));
  } else {
    cam.camera.fov = aspect >= DW / DH ? FOV : 2 * Math.atan(TAN * (DW / DH) / aspect) / DEG;
    cam.setPosition(EYE);
    cam.setRotation(DESIGN_ROT);
  }
}
addEventListener('resize', fitView);

// ---------------------------------------------------------------------------------------------
// Enter VR (minimal, for a look at true scale on a headset): immersive-vr with local-floor, so the
// head is at its real height above y = 0 and the panels stand 1.5-2 m in front. The mouse states and
// "Pop a bubble" still work from the page; there is no controller input in this concept.
// ---------------------------------------------------------------------------------------------
const vrButton = document.getElementById('vr');
function updateVrButton(on) { vrButton.textContent = on ? 'Exit VR' : 'Enter VR'; }
if (navigator.xr && app.xr) {
  navigator.xr.isSessionSupported('immersive-vr').then((ok) => { vrButton.hidden = !ok; }).catch(() => {});
  vrButton.addEventListener('click', () => {
    if (app.xr.active) { app.xr.end(); return; }
    rig.setPosition(0, 0, 0);
    cam.setLocalPosition(0, 0, 0); cam.setLocalEulerAngles(0, 0, 0);
    cam.camera.startXr(pc.XRTYPE_VR, pc.XRSPACE_LOCALFLOOR, {
      callback: (err) => { if (err) { toast('VR: ' + err.message); rig.setPosition(0, 0, 0); fitView(); } },
    });
  });
  app.xr.on('start', () => updateVrButton(true));
  // 'end' fires before app.xr.active clears: restore the design view on the next frame
  app.xr.on('end', () => { updateVrButton(false); requestAnimationFrame(() => { rig.setPosition(0, 0, 0); fitView(); }); });
}

function mesh(p, uv, idx) {
  const m = new pc.Mesh(device);
  const n = []; for (let i = 0; i < p.length; i += 3) n.push(0, 0, 1);
  m.setPositions(p); m.setNormals(n); m.setUvs(0, uv); m.setIndices(idx); m.update();
  return m;
}
const QUAD = mesh([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
function sphere() {
  const p = [], uv = [], idx = [], R = 24, C = 48;
  for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++) {
    const th = i / R * Math.PI, ph = j / C * Math.PI * 2;
    p.push(Math.sin(th) * Math.sin(ph), Math.cos(th), -Math.sin(th) * Math.cos(ph)); uv.push(j / C, 1 - i / R);
  }
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const a = i * (C + 1) + j, b = a + C + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  return mesh(p, uv, idx);
}
function material(name, fs, params = {}, blend = true) {
  const m = new pc.ShaderMaterial({ uniqueName: 'fap-' + name, vertexGLSL: VS, fragmentGLSL: fs,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aUv0: pc.SEMANTIC_TEXCOORD0 } });
  if (blend) m.blendType = pc.BLEND_PREMULTIPLIED;
  m.depthTest = false; m.depthWrite = false; m.cull = pc.CULLFACE_NONE;
  for (const [k, v] of Object.entries(params)) m.setParameter(k, v);
  m.update();
  return m;
}
function addRender(name, m, mat) {
  const e = new pc.Entity(name); app.root.addChild(e);
  e.addComponent('render', { castShadows: false, receiveShadows: false, layers: [world.id] });
  const mi = new pc.MeshInstance(m, mat); e.render.meshInstances = [mi];
  return { e, mi };
}
function texture(src, repeat = false, mips = true) {
  const t = new pc.Texture(device, { format: pc.PIXELFORMAT_RGBA8, mipmaps: mips,
    minFilter: mips ? pc.FILTER_LINEAR_MIPMAP_LINEAR : pc.FILTER_LINEAR, magFilter: pc.FILTER_LINEAR,
    addressU: repeat ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE });
  t.setSource(src);
  return t;
}
const loadImage = (url) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { console.warn('image failed', url); ok(null); }; i.src = url; });

// ---------------------------------------------------------------------------------------------
// Content art (canvas 2D, 2 canvas px per design px). Transparent background: the glass is the shader.
// ---------------------------------------------------------------------------------------------
const K = 2;
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w * K; c.height = h * K; const g = c.getContext('2d'); g.scale(K, K); return [c, g]; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function font(g, size, weight = 700) { g.font = `${weight} ${size}px ${FONT}, system-ui, sans-serif`; }
function text(g, s, x, y, { size = 20, weight = 700, alpha = 1, align = 'left', max = 9999 } = {}) {
  font(g, size, weight); g.textAlign = align; g.textBaseline = 'alphabetic';
  g.fillStyle = `rgba(255,255,255,${alpha})`;
  // a whisper of blue shadow keeps white text legible over bright clouds (the reference has none)
  g.shadowColor = 'rgba(0,40,120,0.38)'; g.shadowBlur = 7; g.shadowOffsetY = 1;
  let t = s; while (g.measureText(t).width > max && t.length > 2) t = t.slice(0, -2) + '…';
  g.fillText(t, x, y); g.shadowColor = 'transparent';
}
function wrap(g, s, maxW, lines, size, weight) {
  font(g, size, weight); const words = s.trim().split(/\s+/), out = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width <= maxW || !cur) cur = t; else { out.push(cur); cur = w; } }
  if (cur) out.push(cur);
  if (out.length > lines) { out.length = lines; out[lines - 1] += '…'; }
  return out;
}
function cover(g, img, x, y, s, r) {
  g.save();
  g.shadowColor = 'rgba(0,30,90,0.35)'; g.shadowBlur = 14; g.shadowOffsetY = 4;
  rr(g, x, y, s, s, r); g.fillStyle = '#2a7be0'; g.fill();
  g.shadowColor = 'transparent';
  rr(g, x, y, s, s, r); g.clip();
  if (img) g.drawImage(img, x, y, s, s);
  // glossy highlight over the art: Aero icons have a lens on top
  const lg = g.createLinearGradient(0, y, 0, y + s * 0.5);
  lg.addColorStop(0, 'rgba(255,255,255,0.32)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = lg; g.fillRect(x, y, s, s * 0.5);
  g.restore();
  rr(g, x + 0.75, y + 0.75, s - 1.5, s - 1.5, r); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5; g.stroke();
}
function chip(g, s, x, y, { selected = false, size = 15 } = {}) {
  font(g, size, 700); const w = g.measureText(s).width + size * 1.3, h = size * 1.75;
  rr(g, x, y, w, h, h / 2);
  if (selected) { g.fillStyle = '#ffffff'; g.fill(); g.fillStyle = '#0071f3'; }
  else { g.fillStyle = 'rgba(255,255,255,0.16)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.2; g.stroke(); g.fillStyle = '#fff'; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + w / 2, y + h / 2 + 1);
  return w;
}
function collage(imgs) {
  const [c, g] = cnv(128, 128);
  imgs.slice(0, 4).forEach((im, i) => im && g.drawImage(im, (i % 2) * 64, Math.floor(i / 2) * 64, 64, 64));
  return c;
}
function icon(g, kind, cx, cy, R, accent) {
  g.save();
  if (accent) {
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fillStyle = '#fff';
    g.shadowColor = 'rgba(0,40,140,0.4)'; g.shadowBlur = 10; g.fill(); g.shadowColor = 'transparent';
  } else {
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2);
    const rg = g.createLinearGradient(0, cy - R, 0, cy + R);
    rg.addColorStop(0, 'rgba(255,255,255,0.42)'); rg.addColorStop(1, 'rgba(255,255,255,0.10)');
    g.fillStyle = rg; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.5; g.stroke();
  }
  const ink = accent ? '#0a66e8' : '#ffffff';
  g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = R * 0.13; g.lineCap = 'round'; g.lineJoin = 'round';
  const u = R * 0.42;
  if (kind === 'library') {
    for (let i = 0; i < 3; i++) { rr(g, cx - u + i * u * 0.72, cy - u, u * 0.5, u * 2, u * 0.12); g.fill(); }
  } else if (kind === 'more') {
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.arc(cx + i * u * 0.85, cy, u * 0.22, 0, Math.PI * 2); g.fill(); }
  } else if (kind === 'back') {
    g.beginPath(); g.moveTo(cx + u, cy); g.lineTo(cx - u, cy); g.moveTo(cx - u * 0.1, cy - u * 0.9); g.lineTo(cx - u, cy); g.lineTo(cx - u * 0.1, cy + u * 0.9); g.stroke();
  } else if (kind === 'play') {
    g.beginPath(); g.moveTo(cx - u * 0.6, cy - u); g.lineTo(cx + u * 1.05, cy); g.lineTo(cx - u * 0.6, cy + u); g.closePath(); g.fill();
  }
  g.restore();
}
// panel cards
function heroArt(pl, img, mapImgs) {
  const [c, g] = cnv(540, 440);
  cover(g, img, 40, 40, 220, 26);
  text(g, 'PLAYLIST OF THE DAY', 290, 66, { size: 15, weight: 700, alpha: 0.72 });
  const lines = wrap(g, pl.name, 215, 2, 42, 700);
  lines.forEach((l, i) => text(g, l, 288, 112 + i * 44, { size: 42 }));
  const y = 112 + lines.length * 44 - 6;
  text(g, 'by ' + pl.owner, 290, y + 20, { size: 19, weight: 400, alpha: 0.8 });
  chip(g, `${pl.maps.length} songs`, 290, y + 38, { selected: true, size: 15 });
  text(g, 'UP NEXT', 42, 302, { size: 14, weight: 700, alpha: 0.65 });
  mapImgs.slice(0, 6).forEach((im, i) => cover(g, im, 40 + i * 78, 318, 64, 14));
  return c;
}
function infoArt(pl, img, diffs) {
  const [c, g] = cnv(520, 500);
  cover(g, img, 160, 36, 200, 26);
  text(g, 'PLAYLIST', 260, 270, { size: 15, alpha: 0.72, align: 'center' });
  text(g, pl.name, 260, 314, { size: 44, align: 'center', max: 440 });
  text(g, `by ${pl.owner}  ·  ${pl.maps.length} songs`, 260, 346, { size: 19, weight: 400, alpha: 0.8, align: 'center' });
  text(g, pl.description, 260, 376, { size: 17, weight: 400, alpha: 0.8, align: 'center', max: 440 });
  font(g, 15, 700);
  const ws = diffs.map((d) => g.measureText(d).width + 15 * 1.3), gap = 8, total = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1);
  let x = 260 - total / 2;
  diffs.forEach((d, i) => { chip(g, d, x, 410, { selected: d === 'Hard', size: 15 }); x += ws[i] + gap; });
  return c;
}
function recArt(pl, img) {
  const [c, g] = cnv(200, 280);
  cover(g, img, 26, 24, 148, 20);
  const lines = wrap(g, pl.name, 172, 2, 25, 700);
  lines.forEach((l, i) => text(g, l, 100, 210 + i * 26 - (lines.length - 1) * 13, { size: 25, align: 'center' }));
  text(g, `${pl.maps.length} songs`, 100, 254, { size: 17, weight: 600, alpha: 0.88, align: 'center' });
  return c;
}
function songArt(m, img) {
  const [c, g] = cnv(360, 200);
  cover(g, img, 26, 30, 140, 20);
  const lines = wrap(g, m.songName, 160, 2, 23, 700);
  lines.forEach((l, i) => text(g, l, 186, 66 + i * 26, { size: 23 }));
  text(g, m.artist || m.mapper, 186, 66 + lines.length * 26 + 2, { size: 17, weight: 600, alpha: 0.86, max: 160 });
  chip(g, m.diffs[0].replace('ExpertPlus', 'Expert+'), 186, 140, { size: 14 });
  return c;
}
function barArt(id, w, h) {
  const [c, g] = cnv(w, h);
  const T = { library: ['Library', 'Search and playlists'], more: ['More', 'Settings and help'], back: ['Back', 'Home'], play: ['Play', DATA.playlistOfTheDay.name] }[id];
  icon(g, id, 40 + 46, h / 2, 46, id === 'play');
  text(g, T[0], 160, h / 2 + 4, { size: id === 'play' ? 50 : 44 });
  text(g, T[1], 162, h / 2 + 36, { size: 19, weight: 600, alpha: 0.86 });
  return c;
}

// ---------------------------------------------------------------------------------------------
// Scene state
// ---------------------------------------------------------------------------------------------
const S = { time: 0, paused: Q.get('paused') === '1', screen: Q.get('screen') === 'preview' ? 'preview' : 'home', panels: [],
  bubbles: [], drops: [], rings: [], forced: null, pointer: null, hovered: null, holding: null, tmp: new pc.Vec3() };

async function build() {
  // fonts
  await Promise.all([['selawk.woff2', '400'], ['selawksb.woff2', '600'], ['selawkb.woff2', '700']].map(async ([f, w]) => {
    const ff = new FontFace(FONT, `url(fonts/${f})`, { weight: w }); await ff.load(); document.fonts.add(ff);
  }));
  const pano = await loadImage(SKY);
  // sky sphere, sharp
  const skyTex = texture(pano, true, false);
  const sky = addRender('sky', sphere(), material('sky', FS_SKY, { uSky: skyTex }, false));
  sky.e.setLocalScale(100, 100, 100); sky.mi.drawOrder = 0;
  sky.e.setPosition(EYE);
  // the frosted backdrop: the panorama downsampled and blurred once, sampled along the view ray.
  // ~1.6 deg blur: about 18% of a small card's width at the design frame, as REFERENCE.md suggests.
  // (drawn three times side by side so the blur wraps across the seam)
  const bw = 1024, bh = 512;
  const bc2 = document.createElement('canvas'); bc2.width = bw; bc2.height = bh;
  const bg2 = bc2.getContext('2d'); bg2.filter = 'blur(5px) saturate(1.15)';
  bg2.drawImage(pano, 0, 0, bw, bh); bg2.drawImage(pano, -bw, 0, bw, bh); bg2.drawImage(pano, bw, 0, bw, bh);
  device.scope.resolve('uBlur').setValue(texture(bc2, true, false));

  // covers
  const potd = DATA.playlistOfTheDay;
  const img = (p) => p ? loadImage(COVERS + p) : Promise.resolve(null);
  const potdImg = await img(potd.cover);
  const mapImgs = await Promise.all(potd.maps.slice(0, 6).map((m) => img(m.cover)));
  const recImgs = await Promise.all(DATA.recommended.map(async (r) => r.cover ? img(r.cover) : collage(await Promise.all(r.maps.slice(0, 4).map((m) => img(m.cover))))));
  const art = {
    hero: () => heroArt(potd, potdImg, mapImgs),
    info: () => infoArt(potd, potdImg, DATA.difficulties.map((d) => d.replace('ExpertPlus', 'Expert+'))),
    rec: (o) => recArt(DATA.recommended[o.i], recImgs[o.i]),
    song: (o) => songArt(potd.maps[o.i], mapImgs[o.i]),
    bar: (o) => barArt(o.id, o.w, o.h),
    play: (o) => barArt(o.id, o.w, o.h),
  };
  const M = 60;   // quad margin in design px (shadow, glow)
  for (const [screen, list] of Object.entries(SCREENS)) for (const spec of list) {
    const short = Math.min(spec.w, spec.h);
    const radius = spec.kind === 'bar' || spec.kind === 'play' ? short * 0.27 : short * 0.13;
    const tint = spec.kind === 'hero' || spec.kind === 'info' ? 0.42 : spec.kind === 'bar' ? 0.36 : 0.38;
    const m = material('glass', FS_GLASS, {
      uTex: texture(art[spec.kind](spec)), uHasTex: 1, uSize: [spec.w, spec.h], uMargin: M, uRadius: radius,
      uAlpha: 0, uHover: 0, uProg: 0, uGlow: 0, uAccent: spec.kind === 'play' ? 1 : 0, uTint: tint,
    });
    const r = addRender(spec.id, QUAD, m);
    const ray = rayAt(spec.cx, spec.cy);
    S.panels.push({ ...spec, screen, m, ...r, ray, M, phase: Math.random() * 6.28, hoverK: 0, hold: 0, selT: -1, show: 0, showT: -1, hideT: -1, visible: false });
  }

  // ambient bubbles
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < NB; i++) {
    const front = i < 3;
    const depth = front ? 1.15 + rnd() * 0.3 : 2.2 + rnd() * 2.6;
    const R = front ? 0.025 + rnd() * 0.025 : 0.05 + rnd() * 0.09;
    const m = material('bubble', FS_BUBBLE, { uAlpha: 1, uSeed: rnd(), uTime: 0, uPopT: -1, uPopDir: [1, 0] });
    const r = addRender('bubble' + i, QUAD, m);
    const b = { ...r, m, R, depth, front, x: 0, y: 0, z: 0, sx: front ? GUTTERS[i % GUTTERS.length] : rnd() * DW, sy: rnd() * DH, speed: 0.05 + rnd() * 0.1, wob: rnd() * 6.28, popT: -1, alive: true, respawn: 0, fade: 1 };
    placeBubble(b, b.sx, b.sy, depth);
    S.bubbles.push(b);
  }
  // droplet and ring pools
  for (let i = 0; i < 160; i++) { const m = material('drop', FS_DROP, { uAlpha: 0, uColor: [1, 1, 1] }); const r = addRender('drop', QUAD, m); r.e.enabled = false; S.drops.push({ ...r, m, life: 0, age: 1, p: new pc.Vec3(), v: new pc.Vec3(), size: 0.01 }); }
  for (let i = 0; i < 6; i++) { const m = material('ring', FS_RING, { uAlpha: 0 }); const r = addRender('ring', QUAD, m); r.e.enabled = false; S.rings.push({ ...r, m, age: 1, R: 0.1, p: new pc.Vec3() }); }

  showScreen(S.screen, true);
  applyUrlState();
  fitView();
}

const GUTTERS = [770, 40, 1570, 760];
const spawnX = (b) => b.front ? GUTTERS[Math.floor(Math.random() * GUTTERS.length)] + (Math.random() - 0.5) * 30 : Math.random() * DW;
function placeBubble(b, sx, sy, depth) {
  const p = EYE.clone().add(rayAt(sx, sy).mulScalar(depth));
  b.x = p.x; b.y = p.y; b.z = p.z; b.depth = depth;
}

// ---------------------------------------------------------------------------------------------
// Screens and states
// ---------------------------------------------------------------------------------------------
function showScreen(name, instant = false) {
  S.screen = name;
  let k = 0;
  for (const o of S.panels) {
    o.hoverK = 0; o.hold = 0; o.selT = -1;
    if (o.screen === name) { o.visible = true; o.hideT = -1; o.showT = instant ? 10 : -0.28 - k++ * 0.06; }
    else if (o.visible) { o.hideT = instant ? 10 : 0; o.visible = false; }
  }
  document.querySelectorAll('[data-screen]').forEach((b) => b.classList.toggle('on', b.dataset.screen === name));
}
function setForced(kind, target) {
  S.forced = kind === 'idle' || !kind ? null : { kind, target: target ?? DEFAULT_TARGET[S.screen][kind] };
  for (const o of S.panels) { o.hold = 0; o.selT = -1; }
  if (S.forced?.kind === 'select') { const o = S.panels.find((p) => p.id === S.forced.target && p.screen === S.screen); if (o) o.selT = 0.16; }
  document.querySelectorAll('[data-state]').forEach((b) => b.classList.toggle('on', b.dataset.state === (kind || 'idle')));
}
function applyUrlState() { setForced(Q.get('state') || 'idle', Q.get('target') || undefined); }
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => (t.style.opacity = 0), 1400); }
function activate(o) {
  if (o.id === 'hero' || o.kind === 'rec') setTimeout(() => showScreen('preview'), 450);
  else if (o.id === 'back') setTimeout(() => showScreen('home'), 450);
  else if (o.id === 'play') toast('▶ Play ' + DATA.playlistOfTheDay.name);
  else if (o.kind === 'song') toast('Song selected');
  else toast(o.id[0].toUpperCase() + o.id.slice(1) + ' (not part of this concept)');
}

// ---------------------------------------------------------------------------------------------
// Pointer: hover, hold to select, click a bubble to pop it
// ---------------------------------------------------------------------------------------------
function pointerRay(e) {
  const r = canvas.getBoundingClientRect();
  const far = cam.camera.screenToWorld(e.clientX - r.left, e.clientY - r.top, 10, new pc.Vec3());
  const o = cam.getPosition().clone();
  return { o, d: far.sub(o).normalize() };
}
function pick(ray) {
  let best = null, bestT = Infinity;
  for (const b of S.bubbles) {
    if (!b.alive || b.popT >= 0) continue;
    const w = new pc.Vec3(b.x, b.y, b.z).sub(ray.o), t = w.dot(ray.d);
    if (t <= 0) continue;
    const dist2 = w.lengthSq() - t * t;
    if (dist2 < b.R * b.R && t < bestT) { bestT = t; best = { bubble: b, t }; }
  }
  for (const o of S.panels) {
    if (!o.visible || o.show < 0.9) continue;
    const c = o.e.getPosition(), n = o.e.forward.clone().mulScalar(-1);    // quad faces local +Z
    const den = ray.d.dot(n); if (Math.abs(den) < 1e-5) continue;
    const t = c.clone().sub(ray.o).dot(n) / den; if (t <= 0 || t >= bestT) continue;
    const hit = ray.o.clone().add(ray.d.clone().mulScalar(t)).sub(c);
    const s = o.e.getLocalScale();
    const lx = hit.dot(o.e.right) / s.x, ly = hit.dot(o.e.up) / s.y;
    const full = [o.w + 2 * o.M, o.h + 2 * o.M];
    if (Math.abs(lx) * full[0] <= o.w / 2 && Math.abs(ly) * full[1] <= o.h / 2) { bestT = t; best = { panel: o, t }; }
  }
  return best;
}
canvas.addEventListener('pointermove', (e) => { S.pointer = pointerRay(e); });
canvas.addEventListener('pointerleave', () => { S.pointer = null; S.holding = null; });
canvas.addEventListener('pointerdown', (e) => {
  S.pointer = pointerRay(e);
  const h = pick(S.pointer);
  if (h?.bubble) popBubble(h.bubble, S.pointer);
  else if (h?.panel) { S.holding = h.panel; if (S.forced) setForced('idle'); }
});
addEventListener('pointerup', () => { S.holding = null; });

function popBubble(b, ray) {
  // hit direction in the bubble's camera-facing plane, so the tear opens from where it was struck
  const c = new pc.Vec3(b.x, b.y, b.z);
  let dx = -0.6, dy = 0.4;
  if (ray) {
    const t = c.clone().sub(ray.o).dot(ray.d), hit = ray.o.clone().add(ray.d.clone().mulScalar(t)).sub(c);
    dx = hit.dot(cam.right); dy = hit.dot(cam.up);
  }
  const l = Math.hypot(dx, dy) || 1;
  b.popT = 0; b.popDir = [dx / l, dy / l];
  b.m.setParameter('uPopDir', b.popDir);
  // faint expanding ring (polish: sells the pop at distance)
  const ring = S.rings.find((r) => r.age >= 1); if (ring) { ring.age = 0; ring.R = b.R; ring.p.copy(c); ring.e.enabled = true; }
  // nearby bubbles get a tiny push
  for (const o of S.bubbles) if (o !== b && o.alive) {
    const d = new pc.Vec3(o.x - b.x, o.y - b.y, o.z - b.z), L = d.length();
    if (L < b.R * 6) { d.normalize().mulScalar(o.R * 0.04); o.x += d.x; o.y += d.y; o.z += d.z; }
  }
}
function spawnDroplets(b) {
  const c = new pc.Vec3(b.x, b.y, b.z), right = cam.right, up = cam.up;
  const n = 30, cols = [[1, 1, 1], [0.7, 0.98, 1], [0.78, 1, 0.7], [0.85, 0.95, 1]];
  let k = 0;
  for (const d of S.drops) {
    if (d.age < 1) continue;
    const a = (k / n) * Math.PI * 2 + Math.random() * 0.2, rr = b.R * (1.0 + (Math.random() - 0.5) * 0.12);
    d.p.copy(c).add(right.clone().mulScalar(Math.cos(a) * rr)).add(up.clone().mulScalar(Math.sin(a) * rr));
    d.v.copy(right).mulScalar(Math.cos(a)).add(up.clone().mulScalar(Math.sin(a))).mulScalar(b.R * (0.25 + Math.random() * 0.25));
    d.size = b.R * 2 * (0.03 + Math.random() * 0.05 + (Math.random() < 0.15 ? 0.04 : 0));
    d.age = 0; d.life = 0.42 + Math.random() * 0.22; d.e.enabled = true;
    d.m.setParameter('uColor', cols[k % cols.length]);
    if (++k >= n) break;
  }
}

// ---------------------------------------------------------------------------------------------
// Frame update
// ---------------------------------------------------------------------------------------------
const bubArr = new Float32Array(NB * 4);
const bubScope = device.scope.resolve('uBub[0]');
function update(dt) {
  S.time += dt;
  const t = S.time;
  const camPos = cam.getPosition();
  // hover target from the pointer
  const hit = S.pointer ? pick(S.pointer) : null;
  S.hovered = hit?.panel ?? null;
  if (S.holding && S.hovered !== S.holding) S.holding = null;
  const sortList = [];
  for (const o of S.panels) {
    // show / hide animation
    if (o.visible) { o.showT += dt; o.show = o.showT < 0 ? 0 : easeOutBack(o.showT / 0.55); }
    else if (o.hideT >= 0 && o.hideT < 10) { o.hideT += dt; o.show = 1 - easeOut(o.hideT / 0.32); if (o.hideT > 0.32) o.hideT = 10; }
    else o.show = 0;
    const alive = o.visible || (o.hideT >= 0 && o.hideT < 10);
    o.e.enabled = alive;
    if (!alive) continue;
    // state machine
    const forced = S.forced && S.forced.target === o.id && o.screen === S.screen ? S.forced.kind : null;
    const hov = forced ? 1 : (S.hovered === o ? 1 : 0);
    o.hoverK += (hov - o.hoverK) * Math.min(1, dt * 12);
    if (forced === 'hold') o.hold = 0.5;
    else if (forced === 'select') o.hold = 0;
    else if (S.holding === o && o.selT < 0) {
      o.hold += dt / HOLD_TIME;
      if (o.hold >= 1) { o.hold = 0; o.selT = 0; activate(o); }
    } else o.hold = Math.max(0, o.hold - dt * 3);
    if (o.selT >= 0 && forced !== 'select') { o.selT += dt; if (o.selT > 1.0) o.selT = -1; }
    const sel = o.selT >= 0 ? o.selT : -1;
    const press = sel >= 0 ? Math.sin(Math.min(1, sel / 0.22) * Math.PI) * (1 - sel * 0.5) : 0;   // small press and back
    const glow = sel >= 0 ? Math.exp(-sel * 2.2) * Math.min(1, sel / 0.06) : 0;
    // placement: along the design ray at the tier depth; idle bob; hover lifts toward the eye
    const bob = Math.sin(t * 2 * Math.PI * 0.2 + o.phase) * 0.015;
    const lift = o.hoverK * 0.09 - press * 0.035 + (o.visible ? (1 - o.show) * 0.25 : -(1 - o.show) * 0.0);
    const d = o.depth - lift;
    const p = EYE.clone().add(o.ray.clone().mulScalar(d));
    p.y += bob + o.hoverK * 0.012 + (o.visible ? 0 : (1 - o.show) * 0.12);
    o.e.setPosition(p);
    // face the athlete's eye (the quad's front is local +Z)
    // a gentle arc: each panel turns most of the way toward the eye sideways and a little up/down;
    // lookAt with world up keeps it upright (no roll). The quad's front is local +Z.
    const to = EYE.clone().sub(p).normalize();
    const n = new pc.Vec3(to.x * ARC_YAW, to.y * ARC_PITCH, to.z).normalize();
    o.e.lookAt(p.clone().sub(n));
    const scaleK = (1 - press * 0.03) * lerp(0.92, 1, Math.min(1, o.show));
    const mpp = pxAt(o.depth) * scaleK;                  // keep its design size at its resting depth
    o.e.setLocalScale((o.w + 2 * o.M) * mpp, (o.h + 2 * o.M) * mpp, 1);
    o.m.setParameter('uAlpha', clamp01(o.show));
    o.m.setParameter('uHover', o.hoverK + glow * 0.5);
    o.m.setParameter('uProg', o.hold);
    o.m.setParameter('uGlow', glow);
    sortList.push({ mi: o.mi, dist: p.distance(camPos) });
  }
  // ambient bubbles: drift up and sideways, wrap round, re-grow after a pop
  for (let i = 0; i < S.bubbles.length; i++) {
    const b = S.bubbles[i];
    if (b.popT >= 0) {
      const prev = b.popT; b.popT += dt;
      if (prev < 0.12 && b.popT >= 0.12) spawnDroplets(b);
      b.m.setParameter('uPopT', b.popT);
      if (b.popT > 0.12) { b.alive = false; b.popT = -1; b.respawn = 2.5; b.m.setParameter('uPopT', -1); }
    }
    if (!b.alive) { b.respawn -= dt; if (b.respawn <= 0) { b.alive = true; b.fade = 0; placeBubble(b, spawnX(b), DH * 0.95, b.depth); } }
    if (!b.frozen) {
      b.y += b.speed * dt; b.x += Math.sin(t * 0.5 + b.wob) * 0.012 * dt;
      const top = EYE.y + b.depth * TAN * 1.15;
      if (b.y > top + b.R) { placeBubble(b, spawnX(b), DH * 1.02, b.depth); b.y -= b.R * 2; b.fade = 0; }
    }
    b.fade = Math.min(1, b.fade + dt * 0.8);
    b.e.enabled = b.alive;
    const pop = b.popT >= 0.06 ? 1.03 : 1;
    const s = b.R * 2 * 1.12 * pop;
    b.e.setPosition(b.x, b.y, b.z); b.e.setRotation(cam.getRotation()); b.e.setLocalScale(s, s, 1);
    b.m.setParameter('uAlpha', b.fade);
    b.m.setParameter('uTime', t);
    bubArr.set(b.alive && b.popT < 0 ? [b.x, b.y, b.z, b.R * b.fade] : [0, 0, 0, 0], i * 4);
    if (b.alive) sortList.push({ mi: b.mi, dist: camPos.distance(b.e.getPosition()) });
  }
  bubScope.setValue(bubArr);
  for (const d of S.drops) {
    if (d.age >= 1) continue;
    d.age += dt / d.life;
    if (d.age >= 1) { d.e.enabled = false; continue; }
    d.v.y -= 0.12 * dt;     // slight gravity
    d.p.add(d.v.clone().mulScalar(dt));
    const k = 1 - easeOut(d.age);
    d.e.setPosition(d.p); d.e.setRotation(cam.getRotation()); d.e.setLocalScale(d.size * (0.4 + 0.6 * k) * 2, d.size * (0.4 + 0.6 * k) * 2, 1);
    d.m.setParameter('uAlpha', k);
    sortList.push({ mi: d.mi, dist: camPos.distance(d.p) - 0.01 });
  }
  for (const r of S.rings) {
    if (r.age >= 1) continue;
    r.age += dt / 0.2;
    if (r.age >= 1) { r.e.enabled = false; continue; }
    const s = r.R * 2 * lerp(1.0, 1.3, easeOut(r.age)) / 0.9;
    r.e.setPosition(r.p); r.e.setRotation(cam.getRotation()); r.e.setLocalScale(s, s, 1);
    r.m.setParameter('uAlpha', 0.3 * (1 - r.age));
    sortList.push({ mi: r.mi, dist: camPos.distance(r.p) });
  }
  // back to front
  sortList.sort((a, b) => b.dist - a.dist);
  sortList.forEach((s, i) => { s.mi.drawOrder = 10 + i; });
}

// ---------------------------------------------------------------------------------------------
// Controls and screenshot hooks
// ---------------------------------------------------------------------------------------------
if (Q.get('ui') === '0') document.body.classList.add('noui');
document.getElementById('bar').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.screen) { setForced('idle'); showScreen(b.dataset.screen); }
  if (b.dataset.state) setForced(b.dataset.state);
  if (b.dataset.view) { view = view === 'side' ? 'front' : 'side'; b.classList.toggle('on', view === 'side'); fitView(); }
  if (b.dataset.action === 'pop') { const live = S.bubbles.filter((x) => x.alive && x.popT < 0 && x.depth < 2); const x = live[Math.floor(Math.random() * live.length)]; if (x) popBubble(x); }
});

window.__S = S;
window.__app = app;
window.__concept = {
  ready: false,
  setScreen: (s) => { setForced('idle'); showScreen(s, true); },
  setState: (k, target) => setForced(k, target),
  setView: (v) => { view = v; fitView(); },
  pause: (p) => { S.paused = p; },
  step: (dt, n = 1) => { for (let i = 0; i < n; i++) update(dt / n); },
  /** Park bubble i at design px (sx, sy), depth d metres, radius R metres, and stop it drifting. */
  park: (i, sx, sy, d, R) => { const b = S.bubbles[i]; b.R = R; b.frozen = true; b.alive = true; b.fade = 1; b.popT = -1; placeBubble(b, sx, sy, d); },
  pop: (i, dirX = -0.7, dirY = 0.35) => {
    const b = S.bubbles[i];
    const c = new pc.Vec3(b.x, b.y, b.z), o = cam.getPosition().clone();
    const target = c.clone().add(cam.right.clone().mulScalar(dirX * b.R * 0.8)).add(cam.up.clone().mulScalar(dirY * b.R * 0.8));
    popBubble(b, { o, d: target.sub(o).normalize() });
  },
  /** Screen-space position (CSS px) and radius of bubble i, for cropping. */
  bubbleScreen: (i) => {
    const b = S.bubbles[i], c = new pc.Vec3(b.x, b.y, b.z);
    const s = cam.camera.worldToScreen(c, new pc.Vec3()), e = cam.camera.worldToScreen(c.clone().add(cam.right.clone().mulScalar(b.R)), new pc.Vec3());
    return { x: s.x, y: s.y, r: Math.abs(e.x - s.x) };
  },
  /** Screen-space rect (CSS px) of a panel by id. */
  panelRect: (id) => {
    const o = S.panels.find((p) => p.id === id && p.screen === S.screen); const s = o.e.getLocalScale();
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => cam.camera.worldToScreen(o.e.getPosition().clone()
      .add(o.e.right.clone().mulScalar(x * s.x * o.w / (o.w + 2 * o.M) / 2)).add(o.e.up.clone().mulScalar(y * s.y * o.h / (o.h + 2 * o.M) / 2)), new pc.Vec3()));
    return { left: Math.min(...pts.map((p) => p.x)), right: Math.max(...pts.map((p) => p.x)), top: Math.min(...pts.map((p) => p.y)), bottom: Math.max(...pts.map((p) => p.y)) };
  },
};

app.on('update', (dt) => { if (!S.paused) update(Math.min(dt, 0.05)); });
build().then(() => {
  fitView();
  update(0);
  if (S.paused) update(2.0);        // settle the entrance animation once for frozen screenshots
  window.__concept.ready = true;
}).catch((e) => { console.error(e); document.getElementById('toast').textContent = 'Error: ' + e.message; document.getElementById('toast').style.opacity = 1; });
app.start();
