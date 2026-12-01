// Moving monorail prototype for the frutiger-aero 360 v4 panorama.
//   (a) sprite: a side-view train picture bent along the measured deck line (a ribbon that turns
//       about the track axis to face the viewer), on the panorama that still has the painted bridge.
//   (b) 3D: a low-poly deck, pylons, station and a 3-car train on the panorama with the bridge painted out.
// World: metres, y up, -Z = north (centre of the panorama), +X = east. The viewer's floor is y = 0 and the
// eye is 1.6 m up. The lagoon is the plane y = WATER_Y (the painting puts the viewer on a hill ~10 m above
// it; see make-track.py and README.md for why). Panorama: u = 0.5 + lon/2pi, v = 0.5 - lat/pi.
import * as pc from 'playcanvas';

const Q = new URLSearchParams(location.search);
const track0 = await (await fetch('track.measured.json')).json();
const EYE = track0.eye, WATER_Y = track0.waterY;
const TRAVEL = +(Q.get('travel') ?? 25);        // seconds for one crossing
const DWELL = 3;                                 // seconds stopped at each end
const SPRITE = Q.get('sprite') ?? '3';
const SPRITE_SIZE = { 1: [1256, 120], 2: [1317, 131], 3: [1360, 110] }[SPRITE];
const TRAIN_LEN = 48;                            // metres, both options
const BACK = 3.0;                                // track centre sits this far behind the measured near deck edge
const SUN = new pc.Vec3(0.55, 0.72, 0.42).normalize();   // high, south-east: lit pillar sides and the fascia facing us
const HAZE = [0.84, 0.9, 0.95], HAZE_DIST = 1100;

const canvas = document.getElementById('view');
const app = new pc.Application(canvas, { graphicsDeviceOptions: { antialias: true, alpha: false, xrCompatible: true } });
const device = app.graphicsDevice;
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);
addEventListener('resize', () => app.resizeCanvas());
app.start();

// ---------------------------------------------------------------- track
// Measured deck points -> centreline (pushed BACK metres away from the viewer), Catmull-Rom resampled
// to ~1 m steps so positions along it can be looked up by arc length.
const raw = track0.points.map(([x, y, z]) => {
  const h = Math.hypot(x, z); return new pc.Vec3(x + x / h * BACK, y, z + z / h * BACK);
});
const dense = [];
for (let i = 0; i < raw.length - 1; i++) {
  const p0 = raw[Math.max(0, i - 1)], p1 = raw[i], p2 = raw[i + 1], p3 = raw[Math.min(raw.length - 1, i + 2)];
  const n = Math.max(2, Math.ceil(p1.distance(p2)));
  for (let k = 0; k < n; k++) {
    const t = k / n, t2 = t * t, t3 = t2 * t;
    const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
    dense.push(new pc.Vec3(f(p0.x, p1.x, p2.x, p3.x), f(p0.y, p1.y, p2.y, p3.y), f(p0.z, p1.z, p2.z, p3.z)));
  }
}
dense.push(raw[raw.length - 1].clone());
const cum = [0];
for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + dense[i].distance(dense[i - 1]));
const LEN = cum[cum.length - 1];
function posAt(s, out = new pc.Vec3()) {
  s = Math.min(LEN, Math.max(0, s));
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
  const k = (s - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo]);
  return out.lerp(dense[lo], dense[hi], k);
}
function tanAt(s, out = new pc.Vec3()) {
  const a = posAt(s - 2), b = posAt(s + 2); return out.sub2(b, a).normalize();
}

function sForPixelX(px) {   // arc length where the measured deck reaches panorama pixel x
  const lonT = (px / 2048 - 0.5) * 2 * Math.PI; let best = 0, bd = 1e9;
  for (let s = 0; s <= LEN; s += 0.5) { const p = posAt(s); const d = Math.abs(Math.atan2(p.x, -p.z) - lonT); if (d < bd) { bd = d; best = s; } }
  return best;
}

// ---------------------------------------------------------------- shaders
const ATTR = { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0 };
const glv = (c) => `vec3(${c.map((x) => x.toFixed(3)).join(',')})`;
const VS = `
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0;
uniform mat4 matrix_model; uniform mat4 matrix_viewProjection; uniform mat3 matrix_normal;
varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUv; varying vec3 vLocal; varying vec3 vLN;
void main(){
  vLN = aNormal;
  vec4 w = matrix_model * vec4(aPosition, 1.0);
  vWorld = w.xyz; vLocal = aPosition; vUv = aUv0; vNormal = normalize(matrix_normal * aNormal);
  gl_Position = matrix_viewProjection * w;
}`;
const COMMON = `
uniform vec3 view_position;
const vec3 HAZE = ${glv(HAZE)};
vec3 haze(vec3 c, vec3 w){ float d = length(w - view_position); return mix(c, HAZE, 1.0 - exp(-d / ${HAZE_DIST.toFixed(1)})); }
`;
// Sky: inside-out sphere, sampled by the direction from the eye (per eye in VR).
const FS_SKY = COMMON + `
uniform sampler2D uPano; varying vec3 vWorld;
void main(){
  vec3 d = normalize(vWorld - view_position);
  float lon = atan(d.x, -d.z), lat = asin(clamp(d.y, -1.0, 1.0));
  gl_FragColor = vec4(texture2D(uPano, vec2(0.5 + lon / 6.2831853, 0.5 - lat / 3.1415927)).rgb, 1.0);
}`;
// Sprite: the train picture, premultiplied alpha, softened to the painting's contrast and haze.
const FS_SPRITE = COMMON + `
uniform sampler2D uTex; uniform float uFade; uniform float uBias; varying vec3 vWorld; varying vec2 vUv;
void main(){
  vec4 t = texture2D(uTex, vUv, uBias);   // blur toward the panorama's own resolution
  vec3 c = t.rgb;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, 0.8);                  // the painting is a little less saturated in the distance
  c = mix(c, vec3(0.80, 0.90, 0.95), 0.22);  // and lifted toward the sky haze (its darks are mid-blue, not navy)
  c = haze(c, vWorld);
  float a = t.a * uFade;
  gl_FragColor = vec4(c * a, a);
}`;
// Mesh: white body, simple sun + sky + lagoon bounce, haze. uKind 0 = deck/pylon, 1 = train, 2 = station glass.
const FS_MESH = COMMON + `
uniform vec3 uBase; uniform float uKind; uniform vec3 uSun; uniform float uRefl;
varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUv; varying vec3 vLocal; varying vec3 vLN;
void main(){
  vec3 n = normalize(vNormal);
  vec3 v = normalize(view_position - vWorld);
  if (dot(n, v) < 0.0) n = -n;
  vec3 base = uBase; float gloss = 0.0;
  if (uKind > 0.5 && uKind < 1.5) {
    float y = vLocal.y; float side = abs(normalize(vLN).x);
    bool nose = vUv.x > 0.18;
    if (y > 1.95 && y < 2.85 && (side > 0.45 || nose)) { base = vec3(0.05, 0.11, 0.36); gloss = 1.0; }
    else if (nose && y > 1.6 && vUv.x > 0.45) { base = vec3(0.05, 0.11, 0.36); gloss = 1.0; }
    else if (y > 1.45 && y < 1.62) base = vec3(0.16, 0.82, 0.86);
    else if (y < 0.45) base = vec3(0.80, 0.84, 0.87);
  }
  if (uKind > 1.5) {
    base = vec3(0.16, 0.46, 0.46); gloss = 1.2;
    vec2 g = fract(vUv * vec2(14.0, 4.0));
    if (min(g.x, g.y) < 0.06) { base = vec3(0.92, 0.95, 0.95); gloss = 0.0; }   // white mullions
  }
  float sun = max(dot(n, uSun), 0.0);
  float up = n.y * 0.5 + 0.5;
  // lagoon green bounce from below, bright sky from above (matches the painted deck's green underside)
  vec3 sky = mix(vec3(0.46, 0.76, 0.56), vec3(0.88, 0.94, 1.0), smoothstep(-0.1, 0.62, up));
  vec3 c = base * (sky * 0.74 + vec3(1.0, 0.98, 0.94) * sun * 0.52);
  vec3 r = reflect(-v, n);
  c += gloss * (mix(vec3(0.25, 0.45, 0.5), vec3(0.65, 0.82, 0.98), smoothstep(-0.1, 0.4, r.y)) * 0.35 + pow(max(dot(r, uSun), 0.0), 40.0) * 0.8);
  c = haze(c, vWorld);
  if (uRefl > 0.0) {   // mirrored copy under the water: lagoon-tinted, fading with depth below the surface
    float a = uRefl * exp(-max(0.0, ${WATER_Y.toFixed(2)} - vWorld.y) / 7.0);
    c = mix(vec3(0.30, 0.82, 0.72), c, 0.55);
    gl_FragColor = vec4(c * a, a); return;
  }
  gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);
}`;

function shaderMat(name, fs, params = {}) {
  const m = new pc.ShaderMaterial({ uniqueName: name, vertexGLSL: VS, fragmentGLSL: fs, attributes: ATTR });
  for (const [k, v] of Object.entries(params)) m.setParameter(k, v);
  m.update();
  return m;
}
function loadTexture(url, mips) {
  return new Promise((ok, fail) => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => {
      const t = new pc.Texture(device, { name: url, mipmaps: mips, anisotropy: mips ? 8 : 1,
        minFilter: mips ? pc.FILTER_LINEAR_MIPMAP_LINEAR : pc.FILTER_LINEAR, magFilter: pc.FILTER_LINEAR,
        addressU: mips ? pc.ADDRESS_CLAMP_TO_EDGE : pc.ADDRESS_REPEAT, addressV: pc.ADDRESS_CLAMP_TO_EDGE });
      t.setSource(img); ok(t);
    };
    img.onerror = () => fail(new Error('load ' + url)); img.src = url;
  });
}
function meshFrom(pos, idx, uv, normals) {
  const m = new pc.Mesh(device);
  m.setPositions(pos); m.setNormals(normals ?? pc.calculateNormals(pos, idx));
  m.setUvs(0, uv ?? new Array(pos.length / 3 * 2).fill(0));
  m.setIndices(idx); m.update(pc.PRIMITIVE_TRIANGLES);
  return m;
}
function renderEntity(name, mesh, mat, parent = app.root, layer = null) {
  const e = new pc.Entity(name);
  const mi = new pc.MeshInstance(mesh, mat);
  e.addComponent('render', { meshInstances: [mi], castShadows: false, receiveShadows: false, ...(layer ? { layers: [layer] } : {}) });
  parent.addChild(e);
  return { e, mi };
}

// ---------------------------------------------------------------- camera and sky
const rig = new pc.Entity('rig'); app.root.addChild(rig);
const cam = new pc.Entity('camera');
cam.addComponent('camera', { fov: 50, nearClip: 0.1, farClip: 4000, clearColor: new pc.Color(0.6, 0.8, 0.95) });
cam.setLocalPosition(0, EYE, 0);
rig.addChild(cam);

const [panoWith, panoNo, spriteTex] = await Promise.all([
  loadTexture('../pano/V4.jpg', false),
  loadTexture('../pano/V4-nobridge.jpg', false).catch(() => null),
  loadTexture(`work/train_s${SPRITE}_bleed.png`, true).catch(() => loadTexture(`train_s${SPRITE}_rgba.png`, true)),
]);
const skyMat = shaderMat('sky', FS_SKY, { uPano: panoWith });
skyMat.depthWrite = false; skyMat.cull = pc.CULLFACE_FRONT; skyMat.update();
const sky = new pc.Entity('sky');
sky.addComponent('render', { type: 'sphere', material: skyMat, layers: [pc.LAYERID_SKYBOX], castShadows: false });
sky.setLocalScale(6000, 6000, 6000);     // radius 3000 m: farther than anything, inside the far clip
app.root.addChild(sky);

// ---------------------------------------------------------------- (a) sprite ribbon
const SEG = 28;
const spriteH = TRAIN_LEN * SPRITE_SIZE[1] / SPRITE_SIZE[0];
const ribbonPos = new Float32Array((SEG + 1) * 2 * 3);
const ribbonUv = [], ribbonIdx = [];
for (let i = 0; i <= SEG; i++) { ribbonUv.push(i / SEG, 1, i / SEG, 0); }
for (let i = 0; i < SEG; i++) { const a = i * 2; ribbonIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
const ribbonMesh = new pc.Mesh(device);
ribbonMesh.setPositions(ribbonPos); ribbonMesh.setNormals(new Float32Array(ribbonPos.length).fill(0));
ribbonMesh.setUvs(0, ribbonUv); ribbonMesh.setIndices(ribbonIdx); ribbonMesh.update(pc.PRIMITIVE_TRIANGLES);
const spriteMat = shaderMat('sprite', FS_SPRITE, { uTex: spriteTex, uFade: 1, uBias: +(Q.get('bias') ?? 1.2) });
spriteMat.blendType = pc.BLEND_PREMULTIPLIED; spriteMat.depthWrite = false; spriteMat.cull = pc.CULLFACE_NONE; spriteMat.update();
const ribbon = renderEntity('sprite-train', ribbonMesh, spriteMat);
ribbon.mi.cull = false;
const SPRITE_SINK = 0.15;   // sprite's lower edge relative to the deck surface (negative = above it)
const tv = new pc.Vec3(), tt = new pc.Vec3(), tn = new pc.Vec3(), tu = new pc.Vec3(), tp = new pc.Vec3();
function updateRibbon(sc, eyePos) {
  for (let i = 0; i <= SEG; i++) {
    const s = sc - TRAIN_LEN / 2 + TRAIN_LEN * i / SEG;
    posAt(s, tp); tanAt(s, tt);
    tv.sub2(eyePos, tp);
    tn.copy(tt).mulScalar(tv.dot(tt)); tn.sub2(tv, tn).normalize();   // toward the eye, perpendicular to the track
    tu.cross(tn, tt).normalize(); if (tu.y < 0) tu.mulScalar(-1);      // "up" of the cylindrical billboard
    const o = i * 6;
    ribbonPos[o] = tp.x - tu.x * SPRITE_SINK; ribbonPos[o + 1] = tp.y - tu.y * SPRITE_SINK; ribbonPos[o + 2] = tp.z - tu.z * SPRITE_SINK;
    const h = spriteH - SPRITE_SINK;
    ribbonPos[o + 3] = tp.x + tu.x * h; ribbonPos[o + 4] = tp.y + tu.y * h; ribbonPos[o + 5] = tp.z + tu.z * h;
  }
  ribbonMesh.setPositions(ribbonPos); ribbonMesh.update(pc.PRIMITIVE_TRIANGLES, false);
}

// ---------------------------------------------------------------- (b) 3D bridge and train
const groupB = new pc.Entity('option-b'); app.root.addChild(groupB);
const deckMat = shaderMat('deck', FS_MESH, { uBase: [0.95, 0.97, 0.97], uKind: 0, uSun: [SUN.x, SUN.y, SUN.z], uRefl: 0 });
const reflMat = shaderMat('deckRefl', FS_MESH, { uBase: [0.95, 0.97, 0.97], uKind: 0, uSun: [SUN.x, SUN.y, SUN.z], uRefl: 0.42 });
reflMat.blendType = pc.BLEND_PREMULTIPLIED; reflMat.depthWrite = false; reflMat.cull = pc.CULLFACE_NONE; reflMat.update();
deckMat.cull = pc.CULLFACE_NONE; deckMat.update();
const trainMat = shaderMat('trainBody', FS_MESH, { uBase: [0.96, 0.97, 0.98], uKind: 1, uSun: [SUN.x, SUN.y, SUN.z], uRefl: 0 });
trainMat.cull = pc.CULLFACE_NONE; trainMat.update();
const glassMat = shaderMat('glass', FS_MESH, { uBase: [0.6, 0.8, 0.85], uKind: 2, uSun: [SUN.x, SUN.y, SUN.z], uRefl: 0 });

// Loft a closed polygon profile (x = across, y = up, in metres) along `frames` [{p, side, up}].
// Each profile edge gets its own vertices, so faces shade flat across corners.
function loft(profile, frames, uvFn = () => [0, 0]) {
  const pos = [], idx = [], uv = [];
  for (let e = 0; e < profile.length; e++) {
    const a = profile[e], b = profile[(e + 1) % profile.length];
    const base = pos.length / 3;
    frames.forEach((f, i) => {
      for (const q of [a, b]) {
        const sx = f.sx ?? 1, sy = f.sy ?? 1, dy = f.dy ?? 0;
        pos.push(f.p.x + f.side.x * q[0] * sx + f.up.x * (q[1] * sy + dy),
                 f.p.y + f.side.y * q[0] * sx + f.up.y * (q[1] * sy + dy),
                 f.p.z + f.side.z * q[0] * sx + f.up.z * (q[1] * sy + dy));
        uv.push(...uvFn(f, i));
      }
      if (i > 0) { const c = base + (i - 1) * 2, d = base + i * 2; idx.push(c, d, c + 1, c + 1, d, d + 1); }
    });
  }
  return { pos, idx, uv };
}
function capAt(profile, f, uvv) {   // triangle fan closing a loft end
  const pos = [], idx = [], uv = [];
  const sx = f.sx ?? 1, sy = f.sy ?? 1, dy = f.dy ?? 0;
  let cx = 0, cy = 0; profile.forEach((q) => { cx += q[0] / profile.length; cy += q[1] / profile.length; });
  const pt = (x, y) => [f.p.x + f.side.x * x * sx + f.up.x * (y * sy + dy), f.p.y + f.side.y * x * sx + f.up.y * (y * sy + dy), f.p.z + f.side.z * x * sx + f.up.z * (y * sy + dy)];
  pos.push(...pt(cx, cy)); uv.push(...uvv);
  profile.forEach((q) => { pos.push(...pt(q[0], q[1])); uv.push(...uvv); });
  for (let i = 0; i < profile.length; i++) idx.push(0, 1 + i, 1 + (i + 1) % profile.length);
  return { pos, idx, uv };
}
function merge(parts) {
  const pos = [], idx = [], uv = [];
  for (const p of parts) { const o = pos.length / 3; pos.push(...p.pos); uv.push(...p.uv); idx.push(...p.idx.map((i) => i + o)); }
  return meshFrom(pos, idx, uv);
}
function frameAt(s) {
  const p = posAt(s), t = tanAt(s);
  const side = new pc.Vec3().cross(t, pc.Vec3.UP).normalize();
  const up = new pc.Vec3().cross(side, t).normalize();
  return { p, side, up, t };
}

let deckMesh = null;
// Deck: 8 m wide, 2.6 m deep box girder with a thin parapet, top at the measured line.
const DECK_W = 8.4, DECK_D = 3.4;
const PYLON_PX = [946, 955, 967, 981, 994, 1007, 1020, 1067, 1122, 1168, 1206, 1238, 1264, 1281, 1293, 1302, 1311, 1319, 1326];
{
  const frames = [];
  for (let s = 0; s <= LEN; s += Math.min(6, Math.max(2, s / 40))) frames.push(frameAt(s));
  frames.push(frameAt(LEN));
  const prof = [[-DECK_W / 2, 0.8], [-DECK_W / 2 + 0.3, 0.8], [-DECK_W / 2 + 0.3, 0], [DECK_W / 2 - 0.3, 0], [DECK_W / 2 - 0.3, 0.8], [DECK_W / 2, 0.8],
    [DECK_W / 2, -1.6], [DECK_W / 2 - 1.2, -DECK_D], [-DECK_W / 2 + 1.2, -DECK_D], [-DECK_W / 2, -1.6]];
  const parts = [loft(prof, frames), capAt(prof, frames[0], [0, 0]), capAt(prof, frames[frames.length - 1], [0, 0])];
  deckMesh = merge(parts);
  renderEntity('deck', deckMesh, deckMat, groupB);
  // Pylons where the painting has them (pillar-foot pixel x), so (b) lines up with the old bridge.
  const pylon = [];
  for (const px of PYLON_PX) {
    const f = frameAt(sForPixelX(px)); const top = f.p.y - DECK_D;
    const along = new pc.Vec3(f.t.x, 0, f.t.z).normalize();
    const col = [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]];
    pylon.push(loft(col, [{ p: new pc.Vec3(f.p.x, WATER_Y - 0.5, f.p.z), side: f.side, up: along }, { p: new pc.Vec3(f.p.x, top - 1.4, f.p.z), side: f.side, up: along }]));
    const capProf = [[-3.4, -2.2], [3.4, -2.2], [3.4, 2.2], [-3.4, 2.2]];
    const capFr = [{ p: new pc.Vec3(f.p.x, top - 1.4, f.p.z), side: f.side, up: along }, { p: new pc.Vec3(f.p.x, top, f.p.z), side: f.side, up: along }];
    pylon.push(loft(capProf, capFr), capAt(capProf, capFr[0], [0, 0]));
  }
  const pylonMesh = merge(pylon);
  renderEntity('pylons', pylonMesh, deckMat, groupB);
  // reflection: the pylons mirrored about the water plane (the deck is too high to show in the near water)
  const mirror = new pc.Entity('reflection'); groupB.addChild(mirror);
  mirror.setLocalPosition(0, 2 * WATER_Y, 0); mirror.setLocalScale(1, -1, 1);
  renderEntity('pylons-refl', pylonMesh, reflMat, mirror);
  // Station on the east shore where the painted one was (V4.jpg x 1328-1365, base at the water y~517):
  // a glass concourse under the track, a white platform canopy over it, and a white plinth in the water.
  // It is about 600 m away, so it only needs the silhouette and the colours.
  const stS = LEN - 30, sf = frameAt(stS);
  const stLon = (1346 / 2048 - 0.5) * 2 * Math.PI;
  const stD = Math.hypot(sf.p.x, sf.p.z);
  const stPos = new pc.Vec3(Math.sin(stLon) * stD, WATER_Y, -Math.cos(stLon) * stD);
  const deckTop = sf.p.y - WATER_Y, deckBot = deckTop - DECK_D;
  const PARTS = [   // [across, height, along, centre height above water, material]
    [52, 3, 96, 1.5, deckMat],                       // plinth
    [44, deckBot - 3, 84, 3 + (deckBot - 3) / 2, glassMat],   // concourse glass hall
    [48, 1.2, 88, deckBot + 0.2, deckMat],           // concourse roof / platform slab
    [26, 1.4, 92, deckTop + 6.5, deckMat],           // platform canopy
    [1.2, 6, 80, deckTop + 3, glassMat],             // wind screen on the far side (offset below)
    [14, 9, 30, 3 + 4.5, glassMat],                  // entrance pavilion at the shore end
  ];
  const station = (refl) => {
    const st = new pc.Entity('station'); groupB.addChild(st);
    st.setPosition(stPos.x, stPos.y, stPos.z);   // on the water plane, so its mirror image shares the origin
    st.lookAt(stPos.x + sf.t.x, stPos.y, stPos.z + sf.t.z);
    if (refl) st.setLocalScale(1, -1, 1);
    PARTS.forEach(([ax, h, al, cy, mat], k) => {
      const b = new pc.Entity(); b.addComponent('render', { type: 'box', material: refl ? reflMat : mat, castShadows: false });
      b.setLocalScale(ax, h, al);
      b.setLocalPosition(k === 4 ? 12 : k === 5 ? 0 : 0, cy, k === 5 ? 56 : 0);
      st.addChild(b);
    });
    // canopy columns
    for (let z = -40; z <= 40; z += 20) for (const x of [-12, 12]) {
      const c = new pc.Entity(); c.addComponent('render', { type: 'box', material: refl ? reflMat : deckMat, castShadows: false });
      c.setLocalScale(0.8, 6.5, 0.8); c.setLocalPosition(x, deckTop + 3, z); st.addChild(c);
    }
  };
  station(false);
  station(true);
}
// Train: 3 cars on the deck, each a lofted rounded section; end cars have a sloped glazed nose.
const CAR_H = 3.7, CAR_W = 3.1, GAP = 0.5, CAR_L = (TRAIN_LEN - 2 * GAP) / 3;
const carProf = (() => {
  const p = []; const w = CAR_W / 2, rT = 1.0, rB = 0.35;
  for (let i = 0; i <= 4; i++) { const a = -Math.PI / 2 + i / 4 * Math.PI / 2; p.push([w - rB + Math.cos(a) * rB, rB + Math.sin(a) * rB]); }
  for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; p.push([w - rT + Math.cos(a) * rT, CAR_H - rT + Math.sin(a) * rT]); }
  for (let i = 0; i <= 5; i++) { const a = Math.PI / 2 + i / 5 * Math.PI / 2; p.push([-w + rT + Math.cos(a) * rT, CAR_H - rT + Math.sin(a) * rT]); }
  for (let i = 0; i <= 4; i++) { const a = Math.PI + i / 4 * Math.PI / 2; p.push([-w + rB + Math.cos(a) * rB, rB + Math.sin(a) * rB]); }
  return p;
})();
function carMesh(nose) {
  // local frame: x across, y up (0 = floor of the skirt), -z = forward
  const frames = []; const NOSE = 5.5, H = CAR_L / 2;
  const sorted = nose ? [H, H - 0.3, 0, ...Array.from({ length: 11 }, (_, k) => -H + NOSE - NOSE * k / 10)] : [H, H - 0.6, 0, -H + 0.6, -H];
  for (const z of sorted) {
    const t = nose ? Math.max(0, (-CAR_L / 2 + NOSE - z) / NOSE) : 0;
    frames.push({ p: new pc.Vec3(0, 0, z), side: pc.Vec3.RIGHT, up: pc.Vec3.UP,
      sx: Math.sqrt(Math.max(0.0, 1 - Math.pow(t, 2.2) * 0.82)) * ((Math.abs(z) > H - 0.01 && !(nose && z < 0)) ? 0.86 : 1),
      sy: (1 - Math.pow(t, 1.5) * 0.72) * ((Math.abs(z) > H - 0.01 && !(nose && z < 0)) ? 0.9 : 1), dy: (Math.abs(z) > H - 0.01 && !(nose && z < 0)) ? 0.2 : 0, t });
  }
  const parts = [loft(carProf, frames, (f) => [f.t, 0]), capAt(carProf, frames[0], [0, 0]), capAt(carProf, frames[frames.length - 1], [frames[frames.length - 1].t, 0])];
  return merge(parts);
}
const noseMesh = carMesh(true), midMesh = carMesh(false);
const cars = [noseMesh, midMesh, noseMesh].map((m, i) => renderEntity('car' + i, m, trainMat, groupB).e);
function updateCars(sc, dir) {
  const offs = [CAR_L + GAP, 0, -(CAR_L + GAP)];
  cars.forEach((e, i) => {
    const s = sc + offs[i] * dir;          // car 0 leads in the direction of travel
    const a = posAt(s + CAR_L * 0.35 * dir), b = posAt(s - CAR_L * 0.35 * dir), c = posAt(s);
    e.setPosition(c.x, c.y + 0.3, c.z);
    if (i === 2) e.lookAt(b.x, b.y, b.z); else e.lookAt(a.x, a.y, a.z);   // the rear car's nose points backwards
  });
}

// ---------------------------------------------------------------- motion
// Ping-pong between the city end and the station, with a short stop at each end.
const S0 = TRAIN_LEN / 2 + 2, S1 = LEN - TRAIN_LEN / 2 - 6;
let time = +(Q.get('t') ?? 2), paused = Q.has('pause');
function trainState(t) {
  const cyc = 2 * (TRAVEL + DWELL); let u = ((t % cyc) + cyc) % cyc;
  const ease = (x) => x * x * (3 - 2 * x);
  if (u < TRAVEL) return { s: S0 + (S1 - S0) * ease(u / TRAVEL), dir: 1 };
  u -= TRAVEL; if (u < DWELL) return { s: S1, dir: 1 };
  u -= DWELL; if (u < TRAVEL) return { s: S1 - (S1 - S0) * ease(u / TRAVEL), dir: -1 };
  return { s: S0, dir: -1 };
}
// time at which the train centre is at arc length s on the outbound trip
function timeForS(s) {
  let lo = 0, hi = TRAVEL;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (trainState(m).s < s) lo = m; else hi = m; }
  return lo;
}

let mode = Q.get('mode') === 'b' ? 'b' : 'a';
function setMode(m) {
  mode = m;
  ribbon.e.enabled = m === 'a'; occ.e.enabled = m === 'a' && !Q.has('noocc');
  groupB.enabled = m === 'b';
  skyMat.setParameter('uPano', m === 'b' && panoNo ? panoNo : panoWith);
  document.getElementById('modeA').classList.toggle('on', m === 'a');
  document.getElementById('modeB').classList.toggle('on', m === 'b');
}
// (a) occluder: the same deck loft, depth only, drawn before the sprite and after the sky, so the near
// parapet hides the bottom of the sprite as it would hide a real train seen from below.
const occMat = new pc.StandardMaterial();
occMat.redWrite = occMat.greenWrite = occMat.blueWrite = occMat.alphaWrite = false;
occMat.blendType = pc.BLEND_NORMAL; occMat.depthWrite = true; occMat.update();
const occ = renderEntity('deck-occluder', deckMesh, occMat);
const worldLayer = app.scene.layers.getLayerById(pc.LAYERID_WORLD);
worldLayer.transparentSortMode = pc.SORTMODE_MANUAL;
occ.mi.drawOrder = 1; ribbon.mi.drawOrder = 2;
setMode(mode);

// ---------------------------------------------------------------- flat controls
let yaw = +(Q.get('yaw') ?? 20), pitch = +(Q.get('pitch') ?? 1);   // bearing (deg east of north), pitch up
function applyView() { if (!app.xr.active) cam.setLocalEulerAngles(pitch, -yaw, 0); }
applyView();
let drag = null;
canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return; const k = cam.camera.fov / canvas.clientHeight;
  yaw -= (e.clientX - drag.x) * k; pitch = Math.max(-89, Math.min(89, pitch + (e.clientY - drag.y) * k));
  drag = { x: e.clientX, y: e.clientY }; applyView();
});
canvas.addEventListener('pointerup', () => { drag = null; });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); cam.camera.fov = Math.max(8, Math.min(100, cam.camera.fov + e.deltaY * 0.03)); }, { passive: false });
document.getElementById('modeA').onclick = () => setMode('a');
document.getElementById('modeB').onclick = () => setMode('b');
document.getElementById('front').onclick = () => { yaw = 0; pitch = 0; cam.camera.fov = 50; applyView(); };
document.getElementById('bridge').onclick = () => { yaw = 20; pitch = 1; cam.camera.fov = 50; applyView(); };
const pauseBt = document.getElementById('pause');
pauseBt.onclick = () => { paused = !paused; pauseBt.textContent = paused ? 'Play' : 'Pause'; };

// ---------------------------------------------------------------- VR
const vrBt = document.getElementById('vr');
const xrAvail = () => { vrBt.hidden = !(app.xr.supported && app.xr.isAvailable(pc.XRTYPE_VR)); };
app.xr.on('available', xrAvail); xrAvail();
vrBt.onclick = () => {
  if (app.xr.active) { cam.camera.endXr(); return; }
  cam.setLocalEulerAngles(0, 0, 0);
  cam.camera.startXr(pc.XRTYPE_VR, pc.XRSPACE_LOCALFLOOR, { callback: (err) => {
    if (err) cam.camera.startXr(pc.XRTYPE_VR, pc.XRSPACE_LOCAL, { callback: (e2) => e2 && console.warn('xr', e2.message) });
  } });
};
app.xr.on('end', () => { cam.setLocalPosition(0, EYE, 0); applyView(); });

// ---------------------------------------------------------------- frame
const hud = document.getElementById('hud');
const eyeW = new pc.Vec3();
app.on('update', (dt) => {
  if (!paused) time += Math.min(dt, 0.1);
  const st = trainState(time);
  eyeW.copy(cam.getPosition());
  if (mode === 'a') updateRibbon(st.s, eyeW); else updateCars(st.s, st.dir);
  hud.textContent = `${mode === 'a' ? '(a) sprite on V4.jpg' : `(b) 3D on ${panoNo ? 'V4-nobridge.jpg' : 'V4.jpg (no bridge-free panorama found)'}`} · t ${time.toFixed(1)} s · s ${st.s.toFixed(0)} / ${LEN.toFixed(0)} m · bearing ${yaw.toFixed(0)}° · fov ${cam.camera.fov.toFixed(0)}°`;
});
// test hooks for shots.mjs
window.__train = {
  setMode, LEN, timeForS, sForPixelX, hasNoBridge: Boolean(panoNo),
  set(t) { time = t; paused = true; },
  view(y, p, fov) { yaw = y; pitch = p; if (fov) cam.camera.fov = fov; applyView(); },
  shot(on) { document.body.classList.toggle('shot', on); },
  project(s) { const p = posAt(s); p.y += 2; const out = new pc.Vec3(); cam.camera.worldToScreen(p, out); return [out.x, out.y]; },
};
window.__trainReady = true;
