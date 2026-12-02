import{i as e,r as t}from"./draw-Cctn-iS0.js";var n={cobalt:`#1E5BD6`,lagoon:`#1BC6C6`,meadow:`#56C43A`,meadowDeep:`#1F8A3A`,cloud:`#F7FBFF`,ink:`#0B3470`,sun:`#FFD23F`,horizon:`#A6E6FF`,sand:`#F2E2B4`,midsky:`#4F9BF0`,deep:`#0E8FB4`},r=`Selawik`,i=e=>{let t=parseInt(e.slice(1),16);return[(t>>16&255)/255,(t>>8&255)/255,(t&255)/255]},a=e=>`vec3(${i(e).map(e=>e.toFixed(4)).join(`,`)})`,o={radius:1,bevel:.05,depth:.12,lift:.006,line:[.86,.025],trackWidth:1.2};function s(){let{radius:e,bevel:t,depth:n,lift:r}=o,i=[[0,r],[e-t,r]];for(let n=1;n<=4;n++){let a=n/4*Math.PI/2;i.push([e-t+Math.sin(a)*t,r-t+Math.cos(a)*t])}return i.push([e,-n]),i}function c(e,t=72){let n=s(),r=[],i=[],a=[],c=[],{radius:l,bevel:u,lift:d}=o,f=n.map(([e,t])=>{if(e<=l-u+1e-6&&t>=d-1e-6)return[0,1];if(t<=d-u+1e-6)return[1,0];let n=e-(l-u),r=t-(d-u),i=Math.hypot(n,r)||1;return[n/i,r/i]});for(let e=0;e<=t;e++){let o=e/t*Math.PI*2,s=Math.sin(o),c=-Math.cos(o);n.forEach(([e,t],n)=>{let[o,l]=f[n];r.push(s*e,t,c*e),i.push(s*o,l,c*o),a.push(e,t)})}let p=n.length;for(let e=0;e<t;e++)for(let t=0;t<p-1;t++){let n=e*p+t,r=n+p;c.push(n,r,n+1,n+1,r,r+1)}return e.mesh(r,i,a,c)}var l=`
  uniform float uLineR; uniform float uLineW;
  varying vec3 vNormal; varying vec2 vUv; varying vec3 vWorld;
  void main(){
    vec3 n = normalize(vNormal);
    float sun = max(dot(n, SUNDIR), 0.0), up = n.y * 0.5 + 0.5;
    vec3 sky = mix(vec3(0.52, 0.74, 0.50), vec3(0.90, 0.95, 1.0), smoothstep(0.0, 0.8, up));   // grass bounce below, sky above
    vec3 base = vec3(0.95, 0.97, 0.98);
    // the thin aqua line just inside the bevel, on the top only
    float line = (1.0 - smoothstep(0.0, 0.004, abs(vUv.x - uLineR) - uLineW * 0.5)) * step(0.0, vUv.y);
    base = mix(base, vec3(0.16, 0.80, 0.86), line);
    vec3 c = base * (sky * 0.78 + vec3(1.0, 0.98, 0.94) * sun * 0.36);
    // a faint sheen on the top seen at a low angle
    vec3 v = normalize(uCamPos - vWorld);
    c += vec3(0.08) * pow(1.0 - max(dot(n, v), 0.0), 4.0);
    gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);
  }`,u=`#0273F5`,d=.3,f=.2,p=.03,m=.08,h=`#001438`,g=.3,_=.4,v=e=>`vec3(${e.x.toFixed(6)},${e.y.toFixed(6)},${e.z.toFixed(6)})`;function y({SUNDIR:e}){let t=`
  uniform float uTime; uniform vec3 view_position;
  #define uCamPos view_position
  uniform sampler2D uPano; uniform sampler2D uMask; uniform vec3 uEye0; uniform float uPanoYaw; uniform float uPanoTilt;
  const vec3 COBALT = ${a(n.cobalt)}; const vec3 MIDSKY = ${a(n.midsky)}; const vec3 HORIZ = ${a(n.horizon)};
  const vec3 LAGOON = ${a(n.lagoon)}; const vec3 DEEP = ${a(n.deep)}; const vec3 MEADOW = ${a(n.meadow)};
  const vec3 MEADOWD = ${a(n.meadowDeep)}; const vec3 SAND = ${a(n.sand)}; const vec3 INK = ${a(n.ink)};
  const vec3 SUNC = ${a(n.sun)}; const vec3 CLOUDW = ${a(n.cloud)};
  const vec3 SUNDIR = ${v(e)};
  float sq(float x){ return x * x; }
  /** Equirect lookup: north (-Z) at the image centre, east to the right, zenith at the top. */
  vec2 panoUv(vec3 d){ return vec2(atan(d.x, -d.z) / 6.2831853 + 0.5 + uPanoYaw, acos(clamp(d.y, -1.0, 1.0)) / 3.14159265); }
  /** The sky as seen along d (sky dome and the panel frost); the probe can lower it by uPanoTilt (0 normally; 1 = 180 deg) to put clouds behind the panels. */
  vec2 skyUv(vec3 d){ vec2 uv = panoUv(d); uv.y = clamp(uv.y - uPanoTilt, 0.001, 0.999); return uv; }
  /** Ground point -> its panorama texel, seen from the design eye, so the ground is pinned in the world. */
  vec2 groundUv(vec3 w){ return panoUv(normalize(vec3(w.x, 0.0, w.z) - uEye0)); }
  /** The pool at the cliff's foot (centre x, z; radii x, z in metres): water the panorama hides behind its rocks. */
  uniform vec4 uPool;
  float poolAt(vec3 w){ return 1.0 - smoothstep(0.75, 1.0, length((w.xz - uPool.xy) / uPool.zw)); }
  /** 1 where the floor is lagoon water at this ground point, 0 on grass. */
  float wetAt(vec3 w){ return max(texture2D(uMask, groundUv(w)).r, poolAt(w)); }
  /** wetAt for a point on a menu target's own contact plane: the ground point the design eye sees through it. */
  float wetSeen(vec3 w){ return wetAt(uEye0 + (w - uEye0) * (uEye0.y / max(uEye0.y - w.y, 1e-3))); }
  vec3 skyCol(vec3 d){
    float h = max(d.y, 0.0);
    vec3 c = mix(HORIZ, MIDSKY, smoothstep(0.0, 0.13, h));
    c = mix(c, COBALT, smoothstep(0.10, 0.38, h));
    float s = max(dot(d, SUNDIR), 0.0);
    c += vec3(1.0, 0.95, 0.80) * (pow(s, 600.0) * 3.0 + pow(s, 14.0) * 0.22);
    return c;
  }
  /** Environment for glass: sky above; meadow near, lagoon toward the horizon below. */
  vec3 env(vec3 d){
    if (d.y >= 0.0) return skyCol(d);
    float g = -d.y;
    vec3 ground = mix(LAGOON * 1.05, MEADOW * 1.05, smoothstep(0.05, 0.22, g));
    return mix(HORIZ * 0.85 + LAGOON * 0.2, ground, smoothstep(0.0, 0.05, g));
  }
  `,r=t+`
  varying vec3 vWorld;
  void main(){
    vec3 d = normalize(vWorld - uCamPos);
    // The head under the floor (VR): the view is underwater (or in the ground): a dim lagoon tint, light above.
    if (uCamPos.y < 0.0) {
      vec3 uw = mix(DEEP * 0.5, LAGOON * 0.85, smoothstep(-0.5, 0.9, d.y));
      gl_FragColor = vec4(uw + vec3(0.7, 1.0, 0.9) * pow(max(d.y, 0.0), 6.0) * 0.4, 1.0); return;
    }
    gl_FragColor = vec4(texture2D(uPano, skyUv(d)).rgb, 1.0);
  }`,i=t+`
  uniform sampler2D uNoise;
  varying vec3 vWorld;
  const vec3 GRASS = vec3(0.42, 0.62, 0.18); const vec3 GRASSD = vec3(0.30, 0.52, 0.13); const vec3 GRASSL = vec3(0.52, 0.66, 0.16);
  const vec3 WATERN = vec3(0.15, 0.70, 0.67); const vec3 WATERF = vec3(0.48, 0.81, 0.86);
  void main(){
    vec3 v = vWorld - uCamPos;
    float t = length(v);
    vec3 d = v / t;
    // The head under the floor (VR): the view is underwater (or in the ground): a dim lagoon tint, light above.
    if (uCamPos.y < 0.0) {
      vec3 uw = mix(DEEP * 0.5, LAGOON * 0.85, smoothstep(-0.5, 0.9, d.y));
      gl_FragColor = vec4(uw + vec3(0.7, 1.0, 0.9) * pow(max(d.y, 0.0), 6.0) * 0.4, 1.0); return;
    }
    vec3 P = vec3(vWorld.x, 0.0, vWorld.z);
    vec2 uv = groundUv(P);
    vec3 pano = texture2D(uPano, uv).rgb;
    vec4 mk = texture2D(uMask, uv);
    // toward the horizon, and beyond the lagoon's far edge (the bridge's pillars, the far shore): the panorama
    float toPano = max(smoothstep(42.0, 78.0, t), smoothstep(0.25, 0.7, mk.g));
    if (toPano > 0.995) { gl_FragColor = vec4(pano, 1.0); return; }
    float wet = max(mk.r, poolAt(P));
    float wm = smoothstep(0.30, 0.60, wet);
    vec2 p = P.xz;
    float near = 1.0 - smoothstep(20.0, 80.0, t);
    vec3 gr = vec3(0.0), w = vec3(0.0);
    if (wm < 0.995) {
      // meadow: procedural grass, darker and lighter patches in world space, blades near the athlete
      vec4 m1 = texture2D(uNoise, p * 0.021), m2 = texture2D(uNoise, p * 0.071 + 0.31), m3 = texture2D(uNoise, p * 0.006 + 0.7);
      vec3 base = mix(GRASSD, GRASS, smoothstep(0.15, 0.85, m3.b * 0.7 + m2.r * 0.3));
      base = mix(base, GRASSL, smoothstep(0.55, 0.95, m3.r) * 0.6 + smoothstep(15.0, 60.0, t) * 0.3);
      float lt = (m1.r - 0.5) * 0.32 + (m2.g - 0.5) * 0.16;
      gr = base * (1.0 + lt * near);
      if (t < 10.0) {
        float bl = texture2D(uNoise, p * 1.9).r * 0.6 + texture2D(uNoise, p * 4.3 + 0.5).g * 0.4;
        gr *= 1.0 + (bl - 0.5) * 0.22 * (1.0 - smoothstep(2.0, 10.0, t));
      }
      if (t < 45.0) {
        vec3 Ng = normalize(vec3((m1.r - 0.5) * 1.1, 1.0, (m1.g - 0.5) * 1.1));
        gr += vec3(0.50, 0.70, 0.18) * pow(max(dot(reflect(d, Ng), SUNDIR), 0.0), 5.0) * 0.35 * near;
      }
    }
    if (wm > 0.005) {
      // lagoon: turquoise water, two scrolling normal-map samples (no per-pixel noise maths), mirroring the
      // panorama, caustics and glints
      vec4 n1 = texture2D(uNoise, p * 0.085 + vec2(0.010, 0.006) * uTime);
      vec4 n2 = texture2D(uNoise, p * 0.19 + vec2(-0.008, 0.012) * uTime);
      float fade = 1.0 / (1.0 + t * 0.07);
      vec2 g = (n1.rg - 0.5) * 0.9 + (n2.rg - 0.5) * 0.7;
      vec3 N = normalize(vec3(g.x * 0.40 * fade, 1.0, g.y * 0.40 * fade));
      float fr = min(0.03 + 0.97 * pow(1.0 - max(dot(N, -d), 0.0), 5.0), 0.7);
      vec3 body = mix(mix(WATERN, WATERF, smoothstep(8.0, 70.0, t)), LAGOON, 0.25 * near);
      float caus = smoothstep(0.42, 0.85, n2.b * 0.55 + n1.b * 0.55);
      body += vec3(0.80, 1.0, 0.92) * caus * 0.22 * (1.0 - smoothstep(6.0, 25.0, t));
      // the reflection: the panorama row mirrored about the horizon (a flat mirror), nudged by the ripples
      vec2 ruv = vec2(uv.x + g.x * 0.012 * fade, clamp(1.0 - uv.y - abs(g.y) * 0.02 * fade, 0.002, 0.498));
      w = mix(body, texture2D(uPano, ruv).rgb, fr);
      float sp = smoothstep(0.45, 0.85, n2.a) * smoothstep(0.15, 0.6, n1.b + n1.a * 0.5);
      float tw = fract(uTime * 0.9 + n2.b * 3.0);                       // glints twinkle (a ramp, not a sin per pixel)
      w += vec3(1.0) * sp * (1.0 - tw) * 1.6 * (0.45 + 0.55 * fade);
      w = mix(w, vec3(1.0), exp(-sq((wet - 0.32) / 0.07)) * 0.45 * near);    // a lapping foam line
    }
    vec3 col = mix(gr, w, wm);
    gl_FragColor = vec4(mix(col, pano, toPano), 1.0);
  }`,o=t+`
  uniform sampler2D uBlur; uniform sampler2D uTex;
  uniform vec2 uSize; uniform float uMargin; uniform float uRadius;
  uniform float uAlpha, uHover, uProg, uHead, uBand, uGlow, uAccent, uCAlpha, uCOff;
  uniform vec4 uBub[24];
  varying vec2 vUv; varying vec3 vWorld; varying vec3 vNormal;
  float sdRR(vec2 p, vec2 h, float r){ vec2 q = abs(p) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  // 0..1 position along the rim, clockwise from the top centre (by arc length: the band runs evenly)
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
    float ty = clamp(0.5 - p.y / uSize.y, 0.0, 1.0);             // 0 top .. 1 bottom
    vec3 g = vec3(0.0);
    // the glass itself (frost, bubbles behind it, rim, content) only where there is glass:
    // the margin around it is only the contact shadow, the hold band and the select glow (cost)
    if (d < 0.8) {
    vec3 V = normalize(vWorld - uCamPos);
    float tFrag = length(vWorld - uCamPos);
    vec3 bg = texture2D(uBlur, skyUv(V)).rgb;
    float bub = 0.0;
    for (int i = 0; i < 24; i++) {
      vec4 B = uBub[i];
      if (B.w <= 0.0) continue;
      vec3 w = B.xyz - uCamPos; float t = dot(w, V);
      if (t < tFrag + 0.03) continue;
      float soft = 0.16 + 0.05 * (t - tFrag);
      vec3 off = w - V * t; float r2 = dot(off, off), lim = (0.93 + 3.0 * soft) * B.w;
      if (r2 > lim * lim) continue;                     // outside this bubble's arc (3 widths out): both terms are ~0
      float rel = sqrt(r2) / B.w;
      bub += exp(-sq((rel - 0.93) / soft)) * 0.5 + (1.0 - smoothstep(0.7, 1.0, rel)) * 0.12;
    }
    bg += vec3(0.75, 0.95, 1.0) * min(bub, 1.0) * 0.16;
    // light Aero frost: the blurred scene, tinted a little blue (more at the top) and lifted toward white
    float tintK = mix(${d.toFixed(3)}, ${f.toFixed(3)}, ty) + uAccent * 0.16;
    vec3 tintC = mix(${a(u)}, vec3(0.08, 0.66, 0.94), uAccent);   // Play: a touch of aqua
    g = mix(bg, tintC, tintK) + vec3(mix(${p.toFixed(3)}, ${m.toFixed(3)}, ty)) + uHover * 0.06;
    // the reference's hairline: a 1 px light rim (white ~25% at the top, ~12% at the bottom; brighter off-axis
    // and on hover). It is the glass's edge, not a stroke for separation (that is the outer shadow).
    float fres = 1.0 - abs(dot(V, normalize(vNormal)));
    float rimA = mix(0.12, 0.25, smoothstep(-h.y, h.y, p.y)) + fres * 0.1 + uHover * 0.15;
    g = mix(g, vec3(1.0), clamp(exp(-sq((d + 1.0) / 0.9)) * rimA, 0.0, 1.0));
    // the edge catches light: a soft white lift just inside the edge (no line: it fades over ~9 px),
    // which with the outer shadow separates the glass from bright cloud
    g = mix(g, vec3(1.0), ${_.toFixed(3)} * exp(min(d, 0.0) / ${8 .toFixed(1)}));
    // content: cover art and text (canvas 2D), which can drift and fade while the hero swaps it
    vec2 cuv = (p + h - vec2(0.0, uCOff)) / uSize;
    vec4 c = texture2D(uTex, vec2(cuv.x, 1.0 - cuv.y));
    c.a *= uCAlpha * step(0.0, cuv.y) * step(cuv.y, 1.0);
    g = mix(g, c.rgb, c.a);
    }

    // compose, premultiplied: the soft outer shadow (evenly all round: it separates the panel from the
    // scene, bright cloud included), glass, then light (hold band, select glow)
    float sd = d;
    // smooth to exactly zero by PANEL_SHADOW_END px, well inside the quad (it used to stop at the quad's
    // edge still at ~6%: a visible hard line, Derrick's review of 0.4.0)
    float fadeOut = 1.0 - smoothstep(0.0, ${50 .toFixed(1)}, max(sd, 0.0));
    float sh = ${g.toFixed(3)} * exp(-max(sd, 0.0) / ${18 .toFixed(1)}) * fadeOut * fadeOut * (1.0 - inside);
    vec4 o = vec4(${a(h)} * sh, sh);
    float ga = inside * 0.985;
    o = vec4(g, 1.0) * ga + o * (1.0 - ga);
    float L; float s = perim(p, h, uRadius, L);
    float on = step(0.001, uProg) * uBand * (1.0 - smoothstep(uProg - 0.0005, uProg + 0.002, s));
    // on the panel's edge, a glow outside and a little way in
    float core = exp(-pow((d + 2.5) / 2.2, 2.0));
    float halo = exp(-max(-(d + 2.5), 0.0) / 1.2 - max(d + 2.5, 0.0) / 4.0);   // kept tight: the dark outer shadow stays beyond it
    float head = exp(-max(uProg - s, 0.0) * L / 60.0) * on * step(uProg, 0.995);
    float lap = step(0.001, uHead) * exp(-pow((s - uHead) * L / 50.0, 2.0)) * uBand;
    float track = step(0.001, uProg) * uBand * core * 0.22;
    float band = on * (core * 1.2 + halo * 0.55) + (head + lap) * (core * 1.2 + halo * 1.3) + track;
    o.rgb += mix(vec3(0.45, 0.95, 1.0), vec3(1.0), core) * band;
    o.a = max(o.a, clamp(band, 0.0, 1.0));
    // select: an aqua-white glow along the panel's inner edge and just outside it; the dark outer
    // shadow stays beyond it, so the outline still separates from bright cloud while it glows
    float glow = uGlow * ((1.0 - inside) * exp(-max(d, 0.0) / 3.0) * 0.85 + inside * exp(d / 6.0) * 0.6);
    o.rgb += vec3(0.6, 0.97, 1.0) * glow;
    o.a = max(o.a, clamp(glow, 0.0, 1.0));
    gl_FragColor = o * uAlpha;
  }`,s=t+`
  uniform sampler2D uCliff; uniform float uEdge;
  varying vec2 vUv; varying vec3 vNormal;
  void main(){
    if (vUv.y > 1.0) discard;
    vec4 t = texture2D(uCliff, vUv);
    float a = t.a * smoothstep(0.0, uEdge, vUv.x) * (1.0 - smoothstep(1.0 - uEdge, 1.0, vUv.x)) * (1.0 - smoothstep(0.96, 1.0, vUv.y));
    if (a < 0.02) discard;
    vec3 N = normalize(vNormal);
    vec3 col = t.rgb * (0.88 + 0.24 * max(dot(N, SUNDIR), 0.0));
    gl_FragColor = vec4(col * a, a);
  }`,c=t+`
  uniform float uActive; uniform float uAlpha; uniform float uRim;
  varying vec2 vUv;
  void main(){
    vec2 q = vUv * 2.0 - 1.0;
    float d = length(q);
    float aa = 0.035;
    float halo = 1.0 - smoothstep(uRim + 0.13, uRim + 0.13 + aa, d);
    if (halo <= 0.0) discard;
    float inner = 1.0 - smoothstep(uRim - 0.11 - aa, uRim - 0.11, d);
    float rim = (1.0 - smoothstep(uRim, uRim + aa, d)) * (1.0 - inner);
    float gy = clamp(0.5 - q.y * 0.6 + q.x * 0.25, 0.0, 1.0);
    vec3 body = mix(vec3(0.92, 1.0, 0.98), mix(LAGOON, vec3(0.80, 0.95, 1.0), 0.30), gy);
    float hl = 1.0 - smoothstep(0.0, 0.20, length(q - vec2(-0.30, 0.32)));
    body = mix(body, vec3(1.0), hl);
    float dotc = 1.0 - smoothstep(0.075, 0.075 + aa, d);          // the exact wrist point
    vec3 rimC = mix(INK, SUNC * 0.95, uActive);
    vec3 col = mix(vec3(1.0), rimC, rim);
    col = mix(col, body, inner);
    col = mix(col, INK, dotc * inner);
    float a = mix(halo * 0.92, 1.0, rim);
    a = mix(a, 0.62, inner); a = max(a, max(hl * inner, dotc * 0.9));
    a *= uAlpha;
    gl_FragColor = vec4(col * a, a);
  }`;return{VS:`
  attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0;
  uniform mat4 matrix_model; uniform mat4 matrix_viewProjection; uniform mat3 matrix_normal;
  uniform float uTime; uniform float uWob;
  varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUv; varying vec3 vLocal;
  void main(){
    vec4 w = matrix_model * vec4(aPosition, 1.0);
    w.x += sin(w.y * 16.0 + uTime * 2.3) * uWob;
    vWorld = w.xyz; vLocal = aPosition; vUv = aUv0;
    vNormal = normalize(matrix_normal * aNormal);
    gl_Position = matrix_viewProjection * w;
  }`,FS_SKY:r,FS_FLOOR:i,FS_PLATFORM:t+l,FS_PANEL:o,FS_BUBBLE:`
  uniform float uTime; uniform float uAlpha, uSeed, uPopT; uniform vec2 uPopDir;
  varying vec2 vUv;
  void main(){
    vec2 q = (vUv - 0.5) * 2.0 * 1.12; float r = length(q);
    if (r > 1.06) discard;
    float disc = 1.0 - smoothstep(0.985, 1.0, r);
    float ang = atan(q.y, q.x);
    float hue = uSeed + ang * 0.16 + r * 1.3 + uTime * 0.05 + q.y * 0.5;
    vec3 iri = 0.5 + 0.5 * cos(6.2831853 * (hue + vec3(0.0, 0.33, 0.67)));
    iri = mix(vec3(0.72, 0.97, 1.0), iri, 0.42);
    iri = mix(iri, vec3(0.55, 1.0, 0.75), smoothstep(0.2, 1.0, (q.x - q.y) * 0.6) * 0.35);
    float film = mix(0.035, 0.5, pow(r, 7.0));
    float rim = exp(-pow((r - 0.955) / 0.035, 2.0)) * 0.55;
    float win = smoothstep(0.55, 0.75, r) * (1.0 - smoothstep(0.82, 0.93, r)) * smoothstep(0.55, 0.95, dot(normalize(q), normalize(vec2(-0.7, 0.7))));
    float spec = exp(-pow(length(q - vec2(0.2, -0.66)) / 0.06, 2.0));
    vec3 col = iri * (film + rim) + vec3(1.0) * (win * 0.32 + spec * 1.1);
    float a = clamp(film * 0.9 + rim + win * 0.3 + spec, 0.0, 1.0);
    if (uPopT >= 0.0) {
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
  }`,FS_DROP:`
  uniform float uAlpha; uniform vec3 uColor;
  varying vec2 vUv;
  void main(){
    float r = length(vUv - 0.5) * 2.0; if (r > 1.0) discard;
    float a = (1.0 - smoothstep(0.35, 1.0, r)) * uAlpha;
    vec3 c = mix(uColor, vec3(1.0), 1.0 - smoothstep(0.0, 0.5, r));
    gl_FragColor = vec4(c * a, a);
  }`,FS_RING:`
  uniform float uAlpha;
  varying vec2 vUv;
  void main(){
    float r = length(vUv - 0.5) * 2.0;
    float a = exp(-pow((r - 0.9) / 0.025, 2.0)) * uAlpha;
    gl_FragColor = vec4(vec3(1.0) * a, a);
  }`,FS_TEX:`
  uniform sampler2D uTex; uniform float uAlpha;
  varying vec2 vUv;
  void main(){
    vec4 t = texture2D(uTex, vec2(vUv.x, 1.0 - vUv.y));
    float a = t.a * uAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(t.rgb * a, a);
  }`,FS_FALL:`
  uniform sampler2D uNoise; uniform float uTime; uniform float uTop; uniform float uBody;
  varying vec2 vUv;
  void main(){
    float x = vUv.x, y = vUv.y;                       // y: 0 bottom, 1 top
    float hw = 0.5 * mix(1.0, uTop, y);
    float dx = abs(x - 0.5) / hw;
    if (dx >= 1.0) discard;
    float edge = 1.0 - smoothstep(0.45, 1.0, dx);
    float u = (x - 0.5) / hw;                         // -1..1 across the water at this height
    float drop = 1.0 - y;                             // how far the water has fallen
    float s1 = texture2D(uNoise, vec2(u * 0.55, y * 0.22 + uTime * 0.38 + drop * drop * 0.25)).b;
    float s2 = texture2D(uNoise, vec2(u * 0.9 + 0.37, y * 0.45 + uTime * 0.72 + drop * drop * 0.4)).r;
    float streak = smoothstep(0.30, 0.85, s1 * 0.65 + s2 * 0.55);
    vec3 col = mix(vec3(0.52, 0.84, 0.94), vec3(1.0), 0.30 + 0.70 * streak);
    float a = edge * mix(0.30, 0.92, streak) * uBody * smoothstep(1.0, 0.97, y);
    float churn = texture2D(uNoise, vec2(u * 0.7 + uTime * 0.05, y * 0.9 - uTime * 0.35)).b;
    float foam = smoothstep(0.20, 0.0, y) * (0.65 + 0.35 * churn) * (1.0 - smoothstep(0.6, 1.0, dx));
    col = mix(col, vec3(1.0), foam);
    a = max(a, foam * 0.95);
    gl_FragColor = vec4(col * a, a);
  }`,FS_CLIFF:s,FS_MIST:`
  uniform sampler2D uNoise; uniform float uTime; uniform float uAlpha; uniform float uSeed;
  varying vec2 vUv;
  void main(){
    vec2 q = vUv * 2.0 - 1.0;
    float d = length(q);
    if (d > 1.0) discard;
    float n = texture2D(uNoise, vUv * 0.6 + vec2(uSeed, uTime * 0.05)).b * 0.6 + texture2D(uNoise, vUv * 1.3 - vec2(uTime * 0.03, uSeed)).r * 0.4;
    float a = (1.0 - smoothstep(0.2, 1.0, d)) * (0.55 + 0.45 * n) * uAlpha;
    gl_FragColor = vec4(vec3(0.97, 1.0, 1.0) * a, a);
  }`,FS_RIPPLE:`
  uniform float uW; uniform float uAlpha;
  varying vec3 vLocal;
  void main(){
    float d = length(vLocal.xz);
    if (d > 1.0) discard;
    float ring = exp(-((d - 0.78) / uW) * ((d - 0.78) / uW));
    float a = uAlpha;
    gl_FragColor = vec4(vec3(1.0) * ring * a * 0.9, ring * 0.7 * a);
  }`,FS_WRIST:c}}function b(e,t){return e([-t,0,t,t,0,t,t,0,-t,-t,0,-t],[0,1,0,0,1,0,0,1,0,0,1,0],[0,0,1,0,1,1,0,1],[0,1,2,0,2,3])}function x(e,t){let n=11,r=()=>(n=n*16807%2147483647,n/2147483647),i=[];for(let e=0;e<22;e++){let t=r()*Math.PI*2,n=2+Math.floor(r()*(4+e));i.push({kx:Math.round(Math.cos(t)*n),ky:Math.round(Math.sin(t)*n),a:1/(1+.45*n),ph:r()*6.283})}let a=[];for(let e=0;e<3;e++){let e=r()*Math.PI*2,t=5+Math.floor(r()*4);a.push({kx:Math.round(Math.cos(e)*t),ky:Math.round(Math.sin(e)*t),ph:r()*6.283})}let o=new Float32Array(65536),s=new Float32Array(65536),c=new Float32Array(65536),l=0;for(let e=0;e<256;e++)for(let t=0;t<256;t++){let n=0,r=0,u=0;for(let a of i){let i=2*Math.PI*(a.kx*t+a.ky*e)/256+a.ph,o=Math.cos(i)*a.a;n+=o*a.kx,r+=o*a.ky}for(let n of a)u+=Math.sin(2*Math.PI*(n.kx*t+n.ky*e)/256+n.ph+Math.sin(2*Math.PI*(t+2*e)/256)*1.3);let d=e*256+t;o[d]=n,s[d]=r,c[d]=Math.exp(-u*u*2.2),l=Math.max(l,Math.abs(n),Math.abs(r))}let u=new e.Texture(t,{width:256,height:256,format:e.PIXELFORMAT_RGBA8,mipmaps:!0,minFilter:e.FILTER_LINEAR_MIPMAP_NEAREST,magFilter:e.FILTER_LINEAR,addressU:e.ADDRESS_REPEAT,addressV:e.ADDRESS_REPEAT}),d=u.lock();for(let e=0;e<65536;e++)d[e*4]=127.5+127*o[e]/l,d[e*4+1]=127.5+127*s[e]/l,d[e*4+2]=255*c[e],d[e*4+3]=0;for(let e=0;e<1179.648;e++){let e=Math.floor(r()*256),t=Math.floor(r()*256),n=160+r()*95;d[(t*256+e)*4+3]=n,d[(t*256+(e+1)%256)*4+3]=Math.max(d[(t*256+(e+1)%256)*4+3],n*.5)}return u.unlock(),u}function S(e,t=80,n=48,r=96){let i=[0,0,0],a=[0,1,0],o=[.5,.5],s=[];for(let e=1;e<=n;e++){let s=t*(e/n)**2;for(let e=0;e<r;e++){let n=e/r*Math.PI*2;i.push(Math.sin(n)*s,0,-Math.cos(n)*s),a.push(0,1,0),o.push(.5+Math.sin(n)*s/t/2,.5-Math.cos(n)*s/t/2)}}let c=(e,t)=>e===0?0:1+(e-1)*r+t%r;for(let e=0;e<n;e++)for(let t=0;t<r;t++){if(e===0){s.push(0,c(1,t+1),c(1,t));continue}s.push(c(e,t),c(e,t+1),c(e+1,t+1),c(e,t),c(e+1,t+1),c(e+1,t))}return e(i,a,o,s)}var C={tileTop:`#5FB8FF`,tileBottom:`#1764D8`,accentTop:`#3FD0FF`,accentBottom:`#0A4FD0`,lens:`rgba(255,255,255,0.22)`,lensRim:`rgba(255,255,255,0.65)`,glyph:`#FFFFFF`,label:`#FFFFFF`,font:`Selawik`};function w(e,t,n,r,i,a){e.beginPath(),e.roundRect(t,n,r,i,a)}function ee(e,t,n,r,i,a=`#FFFFFF`){if(e.save(),e.fillStyle=a,e.strokeStyle=a,e.lineWidth=i*.34,e.lineCap=`round`,e.lineJoin=`round`,t===`library`)for(let t=0;t<3;t++)w(e,n-i+t*i*.72,r-i,i*.5,i*2,i*.12),e.fill();else if(t===`more`)for(let t=-1;t<=1;t++)e.beginPath(),e.arc(n+t*i*.85,r,i*.24,0,Math.PI*2),e.fill();else if(t===`back`)e.beginPath(),e.moveTo(n+i,r),e.lineTo(n-i,r),e.moveTo(n-i*.1,r-i*.9),e.lineTo(n-i,r),e.lineTo(n-i*.1,r+i*.9),e.stroke();else if(t===`play`)e.beginPath(),e.moveTo(n-i*.6,r-i),e.lineTo(n+i*1.05,r),e.lineTo(n-i*.6,r+i),e.closePath(),e.fill();else if(t===`settings`){e.lineWidth=i*.3,e.beginPath(),e.arc(n,r,i*.55,0,Math.PI*2),e.stroke();for(let t=0;t<8;t++){let a=t*Math.PI/4;e.beginPath(),e.moveTo(n+Math.cos(a)*i*.75,r+Math.sin(a)*i*.75),e.lineTo(n+Math.cos(a)*i,r+Math.sin(a)*i),e.stroke()}}else if(t===`search`)e.lineWidth=i*.3,e.beginPath(),e.arc(n-i*.2,r-i*.2,i*.6,0,Math.PI*2),e.stroke(),e.beginPath(),e.moveTo(n+i*.25,r+i*.25),e.lineTo(n+i,r+i),e.stroke();else if(t===`pause`)for(let t of[-.65,.25])w(e,n+t*i,r-i,i*.4,i*2,i*.08),e.fill();else if(t===`calibrate`){e.lineWidth=i*.22;for(let t=-1;t<=1;t++){let a=n+t*i*.75,o=r+(t===0?-.4:.4)*i;e.beginPath(),e.moveTo(a,r-i),e.lineTo(a,o-i*.25),e.moveTo(a,o+i*.25),e.lineTo(a,r+i),e.stroke(),w(e,a-i*.25,o-i*.25,i*.5,i*.5,i*.08),e.fill()}}else if(t===`volume`){e.beginPath(),e.moveTo(n-i,r-i*.4),e.lineTo(n-i*.55,r-i*.4),e.lineTo(n+i*.05,r-i*.9),e.lineTo(n+i*.05,r+i*.9),e.lineTo(n-i*.55,r+i*.4),e.lineTo(n-i,r+i*.4),e.closePath(),e.fill(),e.lineWidth=i*.22;for(let t of[.6,1.05])e.beginPath(),e.arc(n,r,i*t,-Math.PI/3,Math.PI/3),e.stroke()}else if(t===`fullscreen`){e.lineWidth=i*.26;for(let t of[-1,1])for(let a of[-1,1])e.beginPath(),e.moveTo(n+t*i*.35,r+a*i),e.lineTo(n+t*i,r+a*i),e.lineTo(n+t*i,r+a*i*.35),e.stroke()}else if(t===`recenter`){e.lineWidth=i*.22,e.beginPath(),e.arc(n,r,i*.7,0,Math.PI*2),e.stroke();for(let t of[0,Math.PI/2,Math.PI,Math.PI*1.5])e.beginPath(),e.moveTo(n+Math.cos(t)*i*.5,r+Math.sin(t)*i*.5),e.lineTo(n+Math.cos(t)*i*1.1,r+Math.sin(t)*i*1.1),e.stroke();e.beginPath(),e.arc(n,r,i*.16,0,Math.PI*2),e.fill()}else t===`exitVr`?(e.lineWidth=i*.26,e.beginPath(),e.moveTo(n,r-i),e.lineTo(n-i*.9,r-i),e.lineTo(n-i*.9,r+i),e.lineTo(n,r+i),e.stroke(),e.beginPath(),e.moveTo(n-i*.2,r),e.lineTo(n+i,r),e.moveTo(n+i*.5,r-i*.5),e.lineTo(n+i,r),e.lineTo(n+i*.5,r+i*.5),e.stroke()):t===`next`?(e.beginPath(),e.moveTo(n-i*.9,r-i),e.lineTo(n+i*.5,r),e.lineTo(n-i*.9,r+i),e.closePath(),e.fill(),w(e,n+i*.65,r-i,i*.3,i*2,i*.06),e.fill()):t===`replay`&&(e.lineWidth=i*.26,e.beginPath(),e.arc(n,r,i*.85,-Math.PI/2,Math.PI*1.15),e.stroke(),e.beginPath(),e.moveTo(n+i*.45,r-i*1.2),e.lineTo(n,r-i*.85),e.lineTo(n+i*.45,r-i*.5),e.stroke());e.restore()}function te(e,{kind:t,x:n,y:r,size:i,label:a,labelSize:o,accent:s=!1,style:c={}}){let l={...C,...c},u=i*.24,d=n-i/2;e.save(),e.shadowColor=`rgba(0,30,110,0.35)`,e.shadowBlur=i*.14,e.shadowOffsetY=i*.04;let f=e.createLinearGradient(0,r,0,r+i);f.addColorStop(0,s?l.accentTop:l.tileTop),f.addColorStop(1,s?l.accentBottom:l.tileBottom),w(e,d,r,i,i,u),e.fillStyle=f,e.fill(),e.shadowColor=`transparent`,w(e,d,r,i,i,u),e.save(),e.clip();let p=e.createLinearGradient(0,r,0,r+i*.55);p.addColorStop(0,`rgba(255,255,255,0.45)`),p.addColorStop(1,`rgba(255,255,255,0.06)`),e.fillStyle=p,e.beginPath(),e.ellipse(n,r+i*.02,i*.62,i*.5,0,0,Math.PI*2),e.fill(),e.restore();let m=r+i/2,h=i*.33;e.beginPath(),e.arc(n,m,h,0,Math.PI*2),e.fillStyle=l.lens,e.fill(),e.lineWidth=Math.max(1,i*.018),e.strokeStyle=l.lensRim,e.stroke(),ee(e,t,n+(t===`play`?i*.02:0),m,i*.15,l.glyph),e.restore();let g=null;if(a){let t=o??Math.max(20,Math.round(i*.26)),s=r+i+t*1.15;e.save(),e.shadowColor=`transparent`,e.shadowBlur=0,e.shadowOffsetX=0,e.shadowOffsetY=0,e.font=`700 ${t}px ${l.font}`,e.textAlign=`center`,e.textBaseline=`alphabetic`,e.fillStyle=l.label,e.fillText(a,n,s),e.restore(),g={text:a,x:n,y:s,size:t}}return{width:i,height:a?i+(o??Math.max(20,Math.round(i*.26)))*1.4:i,label:g}}var T={info:{w:520,h:460},recommendation:{w:196,h:280},song:{w:360,h:200},action:{w:380,h:184}},ne=`#0A4FB8`,re=null;function ie(){return re===null&&(re=globalThis.location?new URLSearchParams(globalThis.location.search).get(`probe`)===`1`:!1),re}function E(e,t,n,r=2){let i=document.createElement(`canvas`);i.width=Math.ceil(e*r),i.height=Math.ceil(t*r);let a=i.getContext(`2d`);return a.scale(r,r),n(a),i}function D(e,t,n){let r=[],i=E(e,t,e=>n(ce(e,r,!0)));return i.__texts=r,i.__size=[e,t],ie()&&(i.__bg=E(e,t,e=>n(ce(e,[],!1)))),i}function ae(e,t,n){e.font=`${n} ${t}px ${r}`}function oe(e,t,n){if(e.measureText(t).width<=n)return t;for(;t.length>1&&e.measureText(t+`…`).width>n;)t=t.slice(0,-1);return t.trimEnd()+`…`}function se(e,t,n,r){let i=t.trim().split(/\s+/),a=[],o=``;for(let t of i){let r=o?o+` `+t:t;!o||e.measureText(r).width<=n?o=r:(a.push(o),o=t)}o&&a.push(o);let s=a.length>r;return a.length=Math.min(a.length,r),a.map((t,r)=>s&&r===a.length-1?oe(e,t+`…`,n):oe(e,t,n))}function ce(e,t,n){return{g:e,text(r,i,a,{size:o=22,weight:s=700,color:c=`#FFFFFF`,align:l=`left`,max:u=9999,label:d=r}={}){ae(e,o,s);let f=oe(e,r,u),p=e.measureText(f),m=p.width,h=l===`center`?i-m/2:l===`right`?i-m:i,g=a-(p.actualBoundingBoxAscent||o*.72),_=(p.actualBoundingBoxAscent||o*.72)+(p.actualBoundingBoxDescent||o*.2);return t.push({label:d,text:f,x:h,y:g,w:m,h:_,color:c,size:o,weight:s}),n?(e.save(),e.textAlign=`left`,e.textBaseline=`alphabetic`,e.fillStyle=c,e.fillText(f,h,a),e.restore(),m):m},measure(t,n,r){return ae(e,n,r),e.measureText(t).width},wrap(t,n,r,i,a){return ae(e,i,a),se(e,t,n,r)}}}function le(e,t,n,r,i,a){e.beginPath(),e.roundRect(t,n,r,i,a)}function O(e,t,r,i,a,o){e.save(),e.shadowColor=`rgba(0,24,80,0.45)`,e.shadowBlur=14,e.shadowOffsetY=4,le(e,r,i,a,a,o),e.fillStyle=`#1F63CF`,e.fill(),e.shadowColor=`transparent`,le(e,r,i,a,a,o),e.clip();let s=(t,r,i,a,o)=>{if(!t){e.fillStyle=n.lagoon,e.fillRect(r,i,a,o);return}let s=Math.max(a/t.width,o/t.height),c=t.width*s,l=t.height*s;e.drawImage(t,r+(a-c)/2,i+(o-l)/2,c,l)},c=(Array.isArray(t)?t:[t]).filter(e=>e!==void 0);if(c.length<=1)s(c[0]??null,r,i,a,a);else{let e=a/2;c.slice(0,4).forEach((t,n)=>s(t,r+n%2*e,i+Math.floor(n/2)*e,e,e))}let l=e.createLinearGradient(0,i,0,i+a*.5);l.addColorStop(0,`rgba(255,255,255,0.30)`),l.addColorStop(1,`rgba(255,255,255,0)`),e.fillStyle=l,e.fillRect(r,i,a,a*.5),e.restore()}function ue(e,t,r,i,{size:a=18,align:o=`left`,gold:s=!1}={}){let{g:c}=e,l=e.measure(t,a,700)+a*1.2,u=Math.round(a*1.7),d=o===`center`?r-l/2:r;return c.save(),c.shadowColor=`rgba(0,24,84,0.8)`,c.shadowBlur=10,le(c,d,i,l,u,u/2),c.fillStyle=s?n.sun:`#FFFFFF`,c.fill(),c.restore(),e.text(t,d+l/2,i+u/2+a*.36,{size:a,weight:700,color:s?n.ink:ne,align:`center`}),l}function de({art:e,title:t,lines:n,cue:r=-1,owner:i=null,songs:a=null}){let{w:o,h:s}=T.info;return r>=0&&n[r]===`Keep holding`&&(n=[`Today's playlist`,...n.filter((e,t)=>t!==r)],r=-1),D(o,s,s=>{let c=(e,t,n,i,a)=>i===r?ue(s,e,t,n-26,{size:22,align:a,gold:!0}):s.text(e,t,n,{size:22,weight:700,align:a,max:a===`center`?o-64:o-t-30});if(e&&a?.length){O(s.g,e,30,30,196,24);let r=s.wrap(t,o-280,2,40,700);r.forEach((e,t)=>s.text(e,252,72+t*44,{size:40}));let l=72+r.length*44-2;i&&(s.text(`by `+i,252,l,{size:20,weight:700,max:o-280}),l+=34),n.forEach((e,t)=>{i&&e===`by `+i||(c(e,252,l,t,`left`),l+=36)}),s.text(`UP NEXT`,32,268,{size:17,weight:700}),a.slice(0,3).forEach((e,t)=>{let n=282+t*56;O(s.g,e.art??null,32,n,46,10),s.text(e.title,92,n+31,{size:21,weight:700,max:o-124})})}else if(e){O(s.g,e,o/2-104,30,208,26);let r=s.wrap(t,o-64,1,42,700);s.text(r[0],o/2,298,{size:42,align:`center`,max:o-64}),n.forEach((e,t)=>c(e,o/2,346+t*40,t,`center`))}else{let e=s.wrap(t,o-80,2,60,700),r=190-(e.length-1)*32;e.forEach((e,t)=>s.text(e,o/2,r+t*64,{size:60,align:`center`})),n.forEach((t,n)=>c(t,o/2,r+(e.length-1)*64+64+n*38,n,`center`))}})}function fe({art:e,title:t,songCount:n=null}){let{w:r,h:i}=T.recommendation;return D(r,i,i=>{O(i.g,e,24,22,148,20);let a=i.wrap(t,r-28,2,26,700),o=(n?204:218)-(a.length-1)*14;a.forEach((e,t)=>i.text(e,r/2,o+t*28,{size:26,align:`center`})),n&&i.text(`${n} songs`,r/2,252,{size:20,weight:700,align:`center`})})}function pe({art:e,title:t}){let{w:n,h:r}=T.song;return D(n,r,i=>{O(i.g,e??null,24,32,136,20);let a=27,o=i.wrap(t,n-206,3,a,700);o.length>2&&(a=24,o=i.wrap(t,n-206,3,a,700));let s=a+5,c=r/2+a*.36-(o.length-1)*s/2;o.forEach((e,t)=>i.text(e,182,c+t*s,{size:a,max:n-206}))})}function me({title:e,sub:t=null}){let{w:n,h:r}=T.song;return D(n,r,i=>{let a=i.wrap(e,n-60,2,40,700),o=r/2+14-(a.length-1)*22-(t?16:0);a.forEach((e,t)=>i.text(e,n/2,o+t*44,{size:40,align:`center`})),t&&i.text(t,n/2,o+(a.length-1)*44+38,{size:22,weight:700,align:`center`})})}function he({id:e,title:t,sub:n}){let{w:r,h:i}=T.action,a=e===`play`;return D(r,i,o=>{if(te(o.g,{kind:e,x:84,y:i/2-52,size:104,accent:a}),o.text(t,158,i/2+8,{size:a?52:46,max:r-158-22}),n){let e=22;for(;e>19&&o.measure(n,e,700)>r-158-24;)e--;o.text(n,160,i/2+44,{size:e,weight:700,max:r-158-24})}})}var k=7,ge=e=>{k=e},A=()=>(k=k*16807%2147483647,k/2147483647),_e={9:{h:76}},ve=[`9`,`11`],ye={"9b":{h:92}},be=(e,t)=>({..._e[e],...t&&ye[t.variant]});function xe(e,t,n,r,i,a){let o=i*t.width/t.height;a&&(e.save(),e.filter=a),e.drawImage(t.img,n-t.anchor[0]*o,r-t.anchor[1]*i,o,i),a&&e.restore()}function Se(){return E(80,112,e=>{e.save(),e.beginPath(),e.moveTo(26,86),e.bezierCurveTo(-2.5,60,6,38-35.7,40,4),e.bezierCurveTo(74,38-35.7,82.5,60,54,86),e.closePath(),e.clip();let t=[`#1E5BD6`,`#FFFFFF`,`#56C43A`,`#FFFFFF`,`#FFD23F`,`#FFFFFF`,`#1E5BD6`,`#FFFFFF`,`#56C43A`];t.forEach((n,r)=>{e.fillStyle=n,e.beginPath(),e.ellipse(40,48,34*1.4*(1-r/t.length)+1,70,0,0,Math.PI*2),e.fill()});let n=e.createRadialGradient(28,22,2,40,38,40.8);n.addColorStop(0,`rgba(255,255,255,0.75)`),n.addColorStop(.4,`rgba(255,255,255,0.05)`),n.addColorStop(1,`rgba(0,30,90,0.30)`),e.fillStyle=n,e.fillRect(0,0,80,112),e.restore(),e.strokeStyle=`rgba(90,60,30,0.8)`,e.lineWidth=1,e.beginPath(),e.moveTo(27,86),e.lineTo(34,98),e.moveTo(53,86),e.lineTo(46,98),e.stroke(),e.fillStyle=`#9A6A3A`,e.beginPath(),e.roundRect(33,97,14,11,2),e.fill()},1.5)}function Ce(e){return E(1024,256,t=>{t.save(),t.translate(128,0),t.strokeStyle=`#3E9B3A`,t.lineWidth=10,t.beginPath(),t.moveTo(0,256),t.quadraticCurveTo(6,190,0,120),t.stroke();for(let e=0;e<14;e++){let n=e/14*Math.PI*2;t.createLinearGradient(0,0,Math.cos(n)*80,Math.sin(n)*40),t.save(),t.translate(0,100),t.scale(1,.62),t.rotate(n),t.fillStyle=e%2?`#FFFFFF`:`#F3F8FF`,t.beginPath(),t.ellipse(48,0,46,15,0,0,Math.PI*2),t.fill(),t.restore()}let n=t.createRadialGradient(-8,90,4,0,100,30);n.addColorStop(0,`#FFE98A`),n.addColorStop(1,`#F2A51E`),t.fillStyle=n,t.beginPath(),t.ellipse(0,100,28,20,0,0,Math.PI*2),t.fill(),t.restore(),t.save(),t.translate(384,0),t.strokeStyle=`#3E9B3A`,t.lineWidth=8,t.beginPath(),t.moveTo(0,256),t.lineTo(0,140),t.stroke();for(let e=0;e<5;e++){let n=-Math.PI/2+(e-2)*.55;t.fillStyle=`#FFD23F`,t.beginPath(),t.ellipse(Math.cos(n)*30,120+Math.sin(n)*24,30,22,n,0,Math.PI*2),t.fill()}t.fillStyle=`rgba(255,255,255,0.7)`,t.beginPath(),t.ellipse(-14,104,10,6,-.5,0,Math.PI*2),t.fill(),t.restore(),t.save(),t.translate(512,0);let r=t.createLinearGradient(0,80,256,256);if(r.addColorStop(0,`#B9C9D6`),r.addColorStop(1,`#5D7488`),t.fillStyle=r,t.beginPath(),t.moveTo(10,256),t.bezierCurveTo(0,150,70,80,140,84),t.bezierCurveTo(210,88,250,160,246,256),t.closePath(),t.fill(),r=t.createLinearGradient(0,70,0,150),r.addColorStop(0,`#9BE564`),r.addColorStop(1,`#2F8F3B`),t.fillStyle=r,t.beginPath(),t.moveTo(18,170),t.bezierCurveTo(40,92,90,76,140,80),t.bezierCurveTo(200,84,236,130,240,176),t.bezierCurveTo(200,150,170,168,130,150),t.bezierCurveTo(90,136,60,170,18,170),t.fill(),t.fillStyle=`rgba(255,255,255,0.35)`,t.beginPath(),t.ellipse(110,96,40,9,-.2,0,Math.PI*2),t.fill(),t.restore(),t.save(),t.translate(768,0),e){let n=Math.min(248/e.width,252/e.height);xe(t,e,128+(e.anchor[0]-.5)*e.width*n,256,e.height*n),t.restore();return}k=41;for(let e=0;e<26;e++){let e=40+A()*176,n=90+A()*150,i=(A()-.5)*90,a=5+A()*5;r=t.createLinearGradient(0,256-n,0,256),r.addColorStop(0,A()<.5?`#B9EE62`:`#86DA4C`),r.addColorStop(1,`#23843A`),t.fillStyle=r,t.beginPath(),t.moveTo(e-a,256),t.quadraticCurveTo(e+i*.4,256-n*.6,e+i,256-n),t.quadraticCurveTo(e+i*.4+2,256-n*.6,e+a,256),t.fill()}t.restore()},1)}var j=[[936,494.2],[944,490.9],[952,488.3],[960,485.9],[968,483.8],[976,481.9],[984,480.2],[992,479],[1e3,476.9],[1008,475.2],[1016,473.9],[1024,472.3],[1032,471.5],[1040,470.4],[1048,469.9],[1056,469.4],[1064,469.6],[1072,469.7],[1080,470.4],[1088,471],[1096,471.6],[1104,472.2],[1112,473],[1120,473.8],[1128,474.7],[1136,476.5],[1144,476.9],[1152,478.1],[1160,478.6],[1168,478.6],[1176,481.2],[1184,481.3],[1192,482.3],[1200,484.5],[1208,485.3],[1216,486.6],[1224,487.2],[1232,486.6],[1240,487.7],[1248,489.4],[1256,492.6],[1264,493.6],[1272,495],[1280,496.4],[1288,497.8],[1296,499.1],[1304,500.2],[1312,501.2],[1320,502],[1328,504.6],[1332,506.3]],we=[[941,524],[952,525],[964,526],[980,528],[994,530],[1007,532],[1067,540],[1122,538],[1168,535.5],[1206,533],[1238,531],[1264,529.5],[1280,527],[1293,524],[1302,522],[1340,517]],Te=2048,Ee=1024,De=8.4,Oe=48,ke=[1360,110],Ae=2,je=1,Me=4,M=24,Ne=e=>(e/Te-.5)*2*Math.PI,Pe=e=>(.5-e/Ee)*Math.PI;function Fe(e,t){let n=e[0].length,r=Array.from({length:n},()=>Array(n).fill(0)),i=Array(n).fill(0);e.forEach((e,a)=>{for(let o=0;o<n;o++){i[o]+=e[o]*t[a];for(let t=0;t<n;t++)r[o][t]+=e[o]*e[t]}});for(let e=0;e<n;e++){let t=e;for(let i=e+1;i<n;i++)Math.abs(r[i][e])>Math.abs(r[t][e])&&(t=i);[r[e],r[t]]=[r[t],r[e]],[i[e],i[t]]=[i[t],i[e]];for(let t=e+1;t<n;t++){let a=r[t][e]/r[e][e];for(let i=e;i<n;i++)r[t][i]-=a*r[e][i];i[t]-=a*i[e]}}let a=Array(n).fill(0);for(let e=n-1;e>=0;e--){let t=i[e];for(let i=e+1;i<n;i++)t-=r[e][i]*a[i];a[e]=t/r[e][e]}return a}var Ie=j[0][0],Le=j[j.length-1][0],Re=e=>[1,Math.cos(e),Math.sin(e),Math.cos(2*e),Math.sin(2*e)],ze=24,Be=(e,t)=>e.reduce((e,n,r)=>e+n*t[r],0);function Ve(e,t){let n=[],r=[];return j.forEach(([i,a],o)=>{let s=Math.exp(-(((i-e)/ze)**2)/2)*t[o],c=(i-e)/ze,l=Math.sqrt(s);s>1e-4&&(n.push([l,c*l,c*c*l]),r.push(a*l))}),Fe(n,r)[0]}var He=j.map(()=>1);for(let e=0;e<3;e++)j.map(([e,t])=>t-Ve(e,He)).forEach((e,t)=>{He[t]=1/(1+(e/.6)**2)});var Ue=e=>Ve(e,He);function We(e){for(let t=1;t<j.length;t++)if(e<=j[t][0]){let[n,r]=j[t-1],[i,a]=j[t];return r+(a-r)*(e-n)/(i-n)}return j[j.length-1][1]}function Ge(e,t=400,n=Ue){let r=e.y+De,i=Fe(we.map(([e])=>Re(Ne(e))),we.map(([,e])=>Math.tan(-Pe(e))/r)),a=[];for(let r=0;r<=t;r++){let o=Ie+(Le-Ie)*r/t,s=Ne(o),c=1/Be(Re(s),i);a.push([e.x+c*Math.sin(s),e.y+c*Math.tan(Pe(n(o))),e.z-c*Math.cos(s)])}return a}function Ke(e,t=.5){let n=[0];for(let t=1;t<e.length;t++)n.push(n[t-1]+Math.hypot(e[t][0]-e[t-1][0],e[t][1]-e[t-1][1],e[t][2]-e[t-1][2]));let r=n[n.length-1],i=Math.ceil(r/t),a=[],o=[];for(let t=0,s=0;t<=i;t++){let c=r*t/i;for(;s<e.length-2&&n[s+1]<c;)s++;let l=(c-n[s])/Math.max(1e-9,n[s+1]-n[s]);a.push([0,1,2].map(t=>e[s][t]+(e[s+1][t]-e[s][t])*l)),o.push(c)}return{pts:a,cum:o,len:r}}function N(e,t,n){t=Math.min(e.len,Math.max(0,t));let{cum:r,pts:i}=e,a=0,o=r.length-1;for(;o-a>1;){let e=a+o>>1;r[e]<=t?a=e:o=e}let s=(t-r[a])/Math.max(1e-6,r[o]-r[a]);return n[0]=i[a][0]+(i[o][0]-i[a][0])*s,n[1]=i[a][1]+(i[o][1]-i[a][1])*s,n[2]=i[a][2]+(i[o][2]-i[a][2])*s,n}var qe=`
  uniform vec3 view_position; uniform sampler2D uTex; uniform float uAlpha;
  varying vec2 vUv; varying vec3 vWorld;
  void main(){
    vec4 t = texture2D(uTex, vUv, 1.2);
    vec3 c = t.rgb;
    c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, 0.8);
    c = mix(c, vec3(0.80, 0.90, 0.95), 0.22);
    c = mix(c, vec3(0.84, 0.90, 0.95), 1.0 - exp(-length(vWorld - view_position) / 1100.0));
    float a = t.a * uAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(c * a, a);
  }`,Je=`void main(){ gl_FragColor = vec4(0.0); }`;function Ye(e,{material:t,texFrom:n,img:r,order:i}){let a=e.cameraPosition,o=Ge(a),s=Ke(Ge(a,800,We)),c=Ke(o.map(([e,t,n])=>{let r=Math.hypot(e-a.x,n-a.z);return[e+(e-a.x)/r*Ae,t,n+(n-a.z)/r*Ae]})),l=[],u=[],d=[],f=[];s.pts.forEach(([e,t,n],r)=>{if(l.push(e,t-4,n,e,t,n),u.push(0,0,1,0,0,1),d.push(0,0,0,1),r>0){let e=(r-1)*2;f.push(e,e+2,e+1,e+1,e+2,e+3)}});let p=t(e,`train-occluder`,Je,{blend:!1,depthWrite:!0});p.redWrite=p.greenWrite=p.blueWrite=p.alphaWrite=!1,p.update();let m=e.entity(`monorail-deck`),h=e.addRender(m,e.mesh(l,u,d,f),p,i-1);h.cull=!1;let g=new Float32Array(150),_=[],v=[];for(let e=0;e<=M;e++)_.push(e/M,1,e/M,0);for(let e=0;e<M;e++){let t=e*2;v.push(t,t+2,t+1,t+1,t+2,t+3)}let y=e.mesh(Array.from(g),Array(g.length).fill(0),_,v),b=t(e,`train`,qe,{params:{uTex:n(e,r)}}),x=e.entity(`monorail`),S=e.addRender(x,y,b,i);S.cull=!1;let C=c.len-Oe/2-6;return{e:x,occE:m,mesh:y,pos:g,centre:c,deck:s,s0:26,s1:C,s:C,h:Oe*ke[1]/ke[0],tmp:[[0,0,0],[0,0,0],[0,0,0]]}}function Xe(e,t){let n=e=>e*e*(3-2*e),r=(t%58+58)%58;return r<25?e.s0+(e.s1-e.s0)*n(r/25):(r-=25,r<Me?e.s1:(r-=Me,r<25?e.s1-(e.s1-e.s0)*n(r/25):e.s0))}function Ze(e,t,n){e.s=t;let[r,i,a]=e.tmp,o=e.pos,s=Oe;for(let c=0;c<=M;c++){let l=t-s/2+s*c/M;N(e.centre,l,r),N(e.centre,l-2,i),N(e.centre,l+2,a);let u=a[0]-i[0],d=a[1]-i[1],f=a[2]-i[2],p=Math.hypot(u,d,f);u/=p,d/=p,f/=p;let m=n.x-r[0],h=n.y-r[1],g=n.z-r[2],_=m*u+h*d+g*f;m-=u*_,h-=d*_,g-=f*_;let v=h*f-g*d,y=g*u-m*f,b=m*d-h*u,x=Math.hypot(v,y,b)*(y<0?-1:1);v/=x,y/=x,b/=x;let S=c*6,C=e.h-je;o[S]=r[0]+v*-1,o[S+1]=r[1]+y*-1,o[S+2]=r[2]+b*-1,o[S+3]=r[0]+v*C,o[S+4]=r[1]+y*C,o[S+5]=r[2]+b*C}e.mesh.setPositions(o),e.mesh.update(void 0,!1)}function Qe(e){let t=N(e.centre,e.s,[0,0,0]),n=Math.atan2(t[0],-t[2]),r=null,i=1/0;for(let t of e.deck.pts){let e=Math.abs(Math.atan2(t[0],-t[2])-n);e<i&&(i=e,r=t)}return{s:e.s,len:e.centre.len,s0:e.s0,s1:e.s1,centre:t,deck:r,height:e.h,sink:je,bottom:[e.pos[M/2*6],e.pos[73],e.pos[74]],top:[e.pos[75],e.pos[76],e.pos[77]],pixels:{deck:j,size:[Te,Ee]},ribbon:Array.from({length:25},(t,n)=>[[e.pos[n*6],e.pos[n*6+1],e.pos[n*6+2]],[e.pos[n*6+3],e.pos[n*6+4],e.pos[n*6+5]]])}}var P=e=>new URL(`../`+e,import.meta.url).href,$e=`assets/sky/frutiger-aero-360-V4d.jpg`,et={bearing:120,elev:48},tt=`assets/train/train.png`,F=Math.PI/180,I=[-29,8,5,6],nt=1600,L=1e3,rt=L/2/Math.tan(20*F),R=e=>Math.min(1,Math.max(0,e)),z=(e,t,n)=>e+(t-e)*n,it=e=>R(e)**2.4,B=e=>1-(1-R(e))**3,at=e=>(e=R(e),1+2.5*(e-1)**3+1.5*(e-1)**2),V={ground:1,platform:2,balloon:3,train:5,cliff:6,fall:7,mist:8,ripple:12,decor:16,bgBubble:18,panel:30,fgBubble:90,pop:95,wrist:200},ot=.62,H={SH:null,noiseTex:null,cards:{},uTime:null,uBub:null,FLAT:null,camInv:null,mask:null,blank:null,ripples:[],rippleNext:0,panels:[],bubbles:[],drops:[],rings:[],probe:null,ctx:null,train:null,trainImg:null,decor:{balloons:[],mist:[]},tmp:null,tmpV:null,tmpW:null},st=null;function ct(){return(globalThis.location?new URLSearchParams(globalThis.location.search).get(`cards`):null)??globalThis.document?.querySelector(`meta[name="aerobeat-cards"]`)?.content??`approved`}async function lt(){let e=ct();if(e===`off`)return{};let t=e===`recommended`?`assets/cards-recommended/`:`assets/cards/`,n=await fetch(P(t+`manifest.json`));if(!n.ok)return{};let r=await n.json();if(r.provisional&&e!==`provisional`)return{};let i={};return await Promise.all(Object.entries(r.cards).filter(([e])=>ve.includes(e)).map(async([e,n])=>{let r=new Image;r.src=P(t+n.file),await r.decode(),i[e]={img:r,width:n.width,height:n.height,anchor:n.anchor,variant:n.variant}})),i}function U(e,t,n,{blend:r=!0,depthTest:i=!0,depthWrite:a=!1,cull:o=e.pc.CULLFACE_NONE,params:s={}}={}){let{pc:c}=e,l=new c.ShaderMaterial({uniqueName:`fa-`+t,vertexGLSL:H.SH.VS,fragmentGLSL:n,attributes:{aPosition:c.SEMANTIC_POSITION,aNormal:c.SEMANTIC_NORMAL,aUv0:c.SEMANTIC_TEXCOORD0}});r&&(l.blendType=c.BLEND_PREMULTIPLIED),l.depthTest=i,l.depthWrite=a,l.cull=o,l.setParameter(`uWob`,0),l.setParameter(`uAlpha`,1),l.setParameter(`uNoise`,H.noiseTex);for(let[e,t]of Object.entries(s))l.setParameter(e,t);return l.update(),l}function W(e,t){let{pc:n}=e,r=new n.Texture(e.device,{format:n.PIXELFORMAT_RGBA8,mipmaps:!0,minFilter:n.FILTER_LINEAR_MIPMAP_LINEAR,magFilter:n.FILTER_LINEAR,addressU:n.ADDRESS_CLAMP_TO_EDGE,addressV:n.ADDRESS_CLAMP_TO_EDGE});return r.setSource(t),r}function ut(e,t,n,r,i=1.2,a=1,o=.05){let s=H.ripples[H.rippleNext];H.rippleNext=(H.rippleNext+1)%H.ripples.length,Object.assign(s,{age:0,life:i,r0:n,r1:r,s:a,w:o}),s.e.enabled=!0,s.e.setPosition(e,.004,t)}var dt=60,ft=.35,pt=.2;function mt(e,t,n){let r=Math.min(t.w,t.h);return U(e,`panel`,H.SH.FS_PANEL,{params:{uTex:H.blank,uSize:[t.w,t.h],uMargin:dt,uRadius:r*(t.bar?.27:.13),uAlpha:1,uHover:0,uProg:0,uHead:0,uBand:1,uGlow:0,uAccent:+!!n,uCAlpha:1,uCOff:0}})}function G(e,t,n,r,i=!1){let{depth:a,px:o}=e.menuPlace(n.cx,n.ground),s=e.entity(`panel`,t.root),c=mt(e,n,i);return e.addRender(s,e.quad,c,r),s.setLocalScale((n.w+120)*o,(n.h+120)*o,1),Object.assign(t.view,{vis:s,m:c,spec:n,px:o,order:r,phase:(t.index*1.7+n.cx*.013)%6.283,selT:-1,tex:null}),H.panels.push(t),{depth:a,position:[n.cx,n.cy],center:n.center,hit:{width:n.w,height:n.h}}}function ht(e,t,n){let r=t.view,i=t.show,a=e.time,o=e.cameraPosition,s=H.probe?.pins[t.name];r.selT>=0&&(r.selT+=n,r.selT>1.2&&(r.selT=-1));let c=r.selT>=0?r.selT:t.dipT>=0?t.dipT:-1,l=c>=0?Math.sin(Math.min(1,c/.22)*Math.PI)*Math.max(0,1-c*.5):0,u=s?s.glow??0:Math.max(t.flash,r.selT>=0?Math.exp(-r.selT*2.2)*Math.min(1,r.selT/.06):0),d=s?s.hover??0:Math.max(t.hoverAmt,t.armSm),f=e.reduced||H.probe?.frozen;t.root.setPosition(t.base);let p=f?0:Math.sin(a*2*Math.PI*.2+r.phase)*.015,m=t.visible?(1-Math.min(1,i))*.25:0,h=t.visible?-(1-Math.min(1,i))*.06:(1-i)*.12,g=d*.06-l*.035-m,_=H.tmpV.copy(o).sub(t.base),v=_.length();_.mulScalar(1/v);let y=H.tmp.copy(t.base).add(H.tmpW.copy(_).mulScalar(g));y.y+=p+h+d*.01,r.vis.setPosition(y);let b=H.tmpW.set(_.x*ft,_.y*pt,_.z).normalize();r.vis.lookAt(H.tmpV.copy(y).sub(b));let x=(1-l*.03)*z(.92,1,R(i));r.vis.setLocalScale((r.spec.w+120)*r.px*x,(r.spec.h+120)*r.px*x,1);let S=1,C=0;H.probe?.locks[t.name]||(t.swap?.phase===`out`?(S=1-it(t.swap.k),C=it(t.swap.k)*40):t.swap?.phase===`in`&&(S=B(t.swap.k),C=-(1-B(t.swap.k))*30));let w=r.m;w.setParameter(`uAlpha`,R(i/.6)),w.setParameter(`uHover`,d+u*.5),w.setParameter(`uProg`,s?s.progress??0:t.progress),w.setParameter(`uHead`,s?0:t.head),w.setParameter(`uBand`,s?1:t.band),w.setParameter(`uGlow`,u),w.setParameter(`uCAlpha`,S),w.setParameter(`uCOff`,C)}function gt(e,t,n){H.probe?.locks[t.name]&&n!==t.view.tex||(t.view.tex=n,t.view.m.setParameter(`uTex`,H.probe?.bg?H.probe.bgFor(e,n):n))}var _t=(e,t)=>{t.view.selT=0},K=e=>({build:e,update:ht,setContent:gt,select:_t}),vt={cx:430,cy:400,...T.info,ground:700,center:[800,400]},yt=[920,1180,1440].map(e=>({cx:e,cy:330,...T.recommendation,ground:600})),bt=[[290,262],[290,535],[1310,262],[1310,535]].map(([e,t])=>({cx:e,cy:t,...T.song,ground:610})),xt={cx:340,cy:856,...T.action,ground:940,bar:!0},St={...xt,cx:1340},q={tear:.06,sliver:.12,regrow:2.5},Ct=[[1,1,1],[.7,.98,1],[.78,1,.7],[.85,.95,1]];function wt(e,t,n,r){let i=e.worldAt(n,r,t.depth);t.x=i.x,t.y=i.y,t.z=i.z}function Tt(e,t,n=!1){if(t.around){t.bearing=A()*360;let[e,,r]=J(t.bearing);t.x=e*t.dist,t.z=r*t.dist,t.y=n?.3+A()*4:.2}else wt(e,t,t.front?(A()<.5?50:1555)+(A()-.5)*30:A()*nt,n?A()*L:L*1.05);t.fade=+!!n}function Et(e){ge(7);let t=[];for(let n=0;n<34;n++){let r=n<4,i=n>=24,a={front:r,around:i,depth:r?1.15+A()*.25:2.2+A()*2.6,dist:2.5+A()*5,R:r?.028+A()*.022:i?.06+A()*.08:.05+A()*.09,speed:.05+A()*.1,wob:A()*6.28,popT:-1,alive:!0,respawn:0,fade:1,cover:0,x:0,y:0,z:0,dir:[1,0]};a.m=U(e,`bubble`,H.SH.FS_BUBBLE,{params:{uSeed:A(),uPopT:-1,uPopDir:[1,0]}}),a.e=e.entity(`bubble`),a.mi=e.addRender(a.e,e.quad,a.m,r?V.fgBubble:V.bgBubble),Tt(e,a,!0),a.first={x:a.x,y:a.y,z:a.z},typeof e.addPoppable==`function`&&(a.handle=e.addPoppable(a.e,{radius:a.R*1.1,onPop:({point:t})=>Dt(e,a,t)})),t.push(a)}H.bubbles=t,H.drops=Array.from({length:140},()=>{let t=U(e,`drop`,H.SH.FS_DROP,{depthTest:!1,params:{uColor:[1,1,1]}}),n=e.entity(`drop`),r=e.addRender(n,e.quad,t,V.pop);return n.enabled=!1,{e:n,m:t,mi:r,age:1,life:1,p:new e.pc.Vec3,v:new e.pc.Vec3,size:.01}}),H.rings=Array.from({length:6},()=>{let t=U(e,`ring`,H.SH.FS_RING,{depthTest:!1}),n=e.entity(`pop-ring`),r=e.addRender(n,e.quad,t,V.pop);return n.enabled=!1,{e:n,m:t,mi:r,age:1,R:.1,p:new e.pc.Vec3}})}function Dt(e,t,n){if(t.popT>=0||!t.alive)return;let r=t.e.getPosition(),i=-.6,a=.4;if(n){let e=H.tmp.copy(n).sub(r);i=e.dot(t.e.right),a=e.dot(t.e.up)}let o=Math.hypot(i,a)||1;t.dir=[i/o,a/o],t.m.setParameter(`uPopDir`,t.dir),t.popT=0,t.handle&&(t.handle.enabled=!1);let s=H.rings.find(e=>e.age>=1);s&&(s.age=0,s.R=t.R,s.p.copy(r),s.e.enabled=!0,s.mi.drawOrder=t.mi.drawOrder+.5);for(let e of H.bubbles)if(e!==t&&e.alive){let n=H.tmpV.set(e.x-t.x,e.y-t.y,e.z-t.z),r=n.length();r<t.R*6&&r>1e-6&&(n.mulScalar(e.R*.04/r),e.x+=n.x,e.y+=n.y,e.z+=n.z)}}function Ot(e,t){let n=t.e.getPosition(),r=t.e.right,i=t.e.up,a=0;for(let e of H.drops){if(e.age<1)continue;let o=a/30*Math.PI*2+Math.random()*.2,s=t.R*(1+(Math.random()-.5)*.12);if(e.p.copy(n).add(H.tmpV.copy(r).mulScalar(Math.cos(o)*s)).add(H.tmpW.copy(i).mulScalar(Math.sin(o)*s)),e.v.copy(r).mulScalar(Math.cos(o)).add(H.tmpW.copy(i).mulScalar(Math.sin(o))).mulScalar(t.R*(.25+Math.random()*.25)),e.size=t.R*2*(.03+Math.random()*.05+(Math.random()<.15?.04:0)),e.age=0,e.life=.42+Math.random()*.22,e.e.enabled=!0,e.mi.drawOrder=t.mi.drawOrder+.5,e.m.setParameter(`uColor`,Ct[a%Ct.length]),++a>=30)break}}function kt(){let e=[];for(let t of H.panels)if(t.visible&&t.show>.3){let n=t.view.spec,r=Y(H.ctx,t.base);r&&e.push([r[0]-n.w/2,r[1]-n.h/2,r[0]+n.w/2,r[1]+n.h/2])}return e}var At=new Float32Array(96);function jt(e,t,n=0){let r=H.probe?.frozen?n:t,i=e.reduced||H.probe?.frozen?0:1,a=e.time,o=kt();for(let t=0;t<H.bubbles.length;t++){let n=H.bubbles[t];if(n.popT>=0){let t=n.popT;n.popT+=r,t<q.sliver&&n.popT>=q.sliver&&Ot(e,n),n.m.setParameter(`uPopT`,n.popT),n.popT>q.sliver&&(n.alive=!1,n.popT=-1,n.respawn=q.regrow,n.m.setParameter(`uPopT`,-1))}n.alive||(n.respawn-=r,n.respawn<=0&&(n.alive=!0,Tt(e,n))),n.y+=n.speed*r*i,n.x+=Math.sin(a*.5+n.wob)*.012*r*i;let s=n.around?6:e.cameraPosition.y+n.depth*Math.tan(20*F)*1.15;n.y>s+n.R&&Tt(e,n),n.fade=Math.min(1,n.fade+r*.8),n.e.enabled=n.alive,n.e.setPosition(n.x,n.y,n.z),X(e,n.e);let c=n.R*2*1.12*(n.popT>=q.tear?1.03:1);n.e.setLocalScale(c,c,1);let l=!1;if(n.front){let t=Y(e,n.e.getPosition()),r=n.R/e.pxAt(n.depth);l=!!t&&o.some(([e,n,i,a])=>t[0]>e-r&&t[0]<i+r&&t[1]>n-r&&t[1]<a+r)}n.cover=n.front?R(n.cover+(l?1:-1)*r*4):0;let u=n.fade*(1-n.cover);n.m.setParameter(`uAlpha`,u),n.handle&&n.popT<0&&(n.handle.enabled=n.alive&&u>.5),t<24&&At.set(n.alive&&n.popT<0?[n.x,n.y,n.z,n.R*n.fade]:[0,0,0,0],t*4)}H.uBub.setValue(At);for(let t of H.drops){if(t.age>=1)continue;if(t.age+=r/t.life,t.age>=1){t.e.enabled=!1;continue}t.v.y-=.12*r,t.p.add(H.tmpV.copy(t.v).mulScalar(r));let n=1-B(t.age),i=t.size*(.4+.6*n)*2;t.e.setPosition(t.p),X(e,t.e),t.e.setLocalScale(i,i,1),t.m.setParameter(`uAlpha`,n)}for(let t of H.rings){if(t.age>=1)continue;if(t.age+=r/.2,t.age>=1){t.e.enabled=!1;continue}let n=t.R*2*z(1,1.3,B(t.age))/.9;t.e.setPosition(t.p),X(e,t.e),t.e.setLocalScale(n,n,1),t.m.setParameter(`uAlpha`,.3*(1-t.age))}}function Mt(e){let t=new Map;H.probe={pins:{},locks:{},frozen:!1,bg:!1,bgFor(e,n){if(!t.has(n)){let r=n.getSource?.();t.set(n,r?.__bg?e.texture(r.__bg):n)}return t.get(n)}};let n=H.probe,r=e.pc;globalThis.__faProbe={pin(e,t){t?n.pins[e]=t:delete n.pins[e]},freeze(t){if(n.frozen=t,t){for(let e of H.bubbles)Object.assign(e,e.first,{alive:!0,popT:-1,cover:0,fade:1}),e.m.setParameter(`uPopT`,-1);jt(e,0,0)}},lock(e,t){t?n.locks[e]=!0:delete n.locks[e]},bubble(t){let n=H.bubbles[t],r=e.camera.camera,i=r.worldToScreen(n.e.getPosition()),a=r.worldToScreen(n.e.getPosition().clone().add(n.e.right.clone().mulScalar(n.R)));return{x:i.x,y:i.y,r:Math.abs(a.x-i.x),front:n.front,alive:n.alive}},pop(t,n=-.7,r=.35){let i=H.bubbles[t];Dt(e,i,i.e.getPosition().clone().add(i.e.right.clone().mulScalar(n*i.R)).add(i.e.up.clone().mulScalar(r*i.R)))},train:{state(){let e=H.train,t=Qe(e),n=new r.Vec3,i=e=>(a(new r.Vec3(e[0],e[1],e[2]),n),[n.x,n.y,n.z]);return{...t,screen:{centre:i(t.centre),deck:i(t.deck),top:i(t.top),ribbon:t.ribbon.map(([e,t])=>[i(e),i(t)])}}},time(t){n.trainT=t??void 0,t!=null&&Ze(H.train,e.reduced?H.train.s1:Xe(H.train,t),e.headPosition)},hidden(e){H.train.e.enabled=!e},clear(e){n.clear=e}},step(t,n=1){for(let r=0;r<n;r++)jt(e,0,t/n)},skyYaw(t,n=0){e.device.scope.resolve(`uPanoYaw`).setValue(t/360),e.device.scope.resolve(`uPanoTilt`).setValue(n/180)},background(t){n.bg=t;for(let t of H.panels)t.view.tex&&gt(e,t,t.view.tex)},texts(){let e=[],t=new r.Vec3,n=new r.Vec3;for(let r of H.panels){if(!r.visible||r.show<.99||!r.view.tex)continue;let i=r.view.tex.getSource?.(),o=r.view,s=o.spec.w,c=o.spec.h,l=o.vis.getWorldTransform();for(let o of i?.__texts??[]){let i=1/0,u=-1/0,d=1/0,f=-1/0;for(let[e,r]of[[o.x,o.y],[o.x+o.w,o.y],[o.x,o.y+o.h],[o.x+o.w,o.y+o.h]])l.transformPoint(t.set((e-s/2)/(s+120),(c/2-r)/(c+120),0),t),a(t,n),i=Math.min(i,n.x),u=Math.max(u,n.x),d=Math.min(d,n.y),f=Math.max(f,n.y);e.push({target:r.name,label:o.label,text:o.text,color:o.color,size:o.size,weight:o.weight,rect:{left:i,top:d,right:u,bottom:f}})}}return e},edges(e=[-1.5,-3,-7,-9,4,7,10],t=240){let n=[],i=new r.Vec3,o=new r.Vec3;for(let r of H.panels){if(!r.visible||r.show<.99)continue;let s=r.view,c=s.spec.w,l=s.spec.h,u=Math.min(c,l)*(s.spec.bar?.27:.13),d=s.vis.getWorldTransform(),f=c/2-u,p=l/2-u,m=4*(f+p)+2*Math.PI*u,h=[];for(let n=0;n<t;n++){let r=(n+.5)/t*m,s,g,_,v,y=[2*f,.5*Math.PI*u,2*p,.5*Math.PI*u,2*f,.5*Math.PI*u,2*p,.5*Math.PI*u],b=0;for(;r>y[b];)r-=y[b],b++;b===0?(s=-f+r,g=p,_=0,v=1):b===1?(s=f,g=p,[_,v]=[Math.sin(r/u),Math.cos(r/u)]):b===2?(s=f,g=p-r,_=1,v=0):b===3?(s=f,g=-p,[_,v]=[Math.cos(r/u),-Math.sin(r/u)]):b===4?(s=f-r,g=-p,_=0,v=-1):b===5?(s=-f,g=-p,[_,v]=[-Math.sin(r/u),-Math.cos(r/u)]):b===6?(s=-f,g=-p+r,_=-1,v=0):(s=-f,g=p,[_,v]=[-Math.cos(r/u),Math.sin(r/u)]),h.push(e.map(e=>{let t=s+_*(u+e),n=g+v*(u+e);return d.transformPoint(i.set(t/(c+120),n/(l+120),0),i),a(i,o),[o.x,o.y]}))}n.push({target:r.name,w:c,h:l,pts:h})}return n}};let i=new r.Vec4;function a(t,n){let r=e.app.xr,a=r?.active?r.views?.list?.[0]:null;if(!a)return e.camera.camera.worldToScreen(t,n);a.projViewOffMat.transformVec4(i.set(t.x,t.y,t.z,1),i);let o=e.device.canvas,s=a.viewport,c=Math.max(...r.views.list.map(e=>e.viewport.x+e.viewport.z)),l=s.y+s.w,u=i.x/i.w*.5+.5,d=i.y/i.w*.5+.5;return n.set((s.x+u*s.z)/c*o.clientWidth,(1-(s.y+d*s.w)/l)*o.clientHeight,i.w)}}var J=(e,t=0)=>[Math.sin(e*F)*Math.cos(t*F),Math.sin(t*F),-Math.cos(e*F)*Math.cos(t*F)];function Nt(e,t,n,r){let[i,a,o]=J(t,n),s=e.cameraPosition;return new e.pc.Vec3(s.x+i*r,s.y+a*r,s.z+o*r)}function Pt(e){let t=1024,n=E(t,512,n=>n.drawImage(e,0,0,t,512),1),r=n.getContext(`2d`).getImageData(0,0,t,512),i=r.data,a=new Uint8Array(t*512);for(let e=t*512/2;e<t*512;e++){let t=i[e*4],n=i[e*4+1],r=i[e*4+2];a[e]=r>t+20&&n>t+30&&r>50?1:n>t+10&&n>r+10?2:3}let o=a.slice();for(let e=0;e<t;e++){let n=2;for(let r=511;r>=256;r--){let i=r*t+e;a[i]===3?a[i]=n:n=a[i]}}let s=new Uint8Array(t*512);for(let e=0;e<t;e++){let n=!1;for(let r=272;r>=256;r--){let i=r*t+e;o[i]===1?n=!0:n&&(s[i]=255)}}for(let e=0;e<t*512;e++){let t=a[e]===1?255:0;i[e*4]=i[e*4+2]=t,i[e*4+1]=s[e],i[e*4+3]=255}n.getContext(`2d`).putImageData(r,0,0);let c=E(t,512,e=>{e.filter=`blur(1.5px)`,e.drawImage(n,0,0)},1);return{canvas:c,data:c.getContext(`2d`).getImageData(0,0,t,512).data,W:t,H:512}}var Ft=(e,t)=>1-Math.min(1,Math.max(0,(Math.hypot((e-I[0])/I[2],(t-I[1])/I[3])-.75)/.25));function It(e,t,n){let r=H.mask,i=e.cameraPosition,a=t-i.x,o=n-i.z,s=-i.y,c=Math.hypot(a,s,o),l=Math.atan2(a,-o)/(2*Math.PI)+.5,u=Math.acos(s/c)/Math.PI,d=Math.min(r.W-1,Math.floor(l*r.W)),f=Math.min(r.H-1,Math.floor(u*r.H));return Math.max(r.data[(f*r.W+d)*4]/255,Ft(t,n))}function Y(e,t){let n=H.camInv.transformVector(H.tmp.copy(t).sub(e.cameraPosition),H.tmpV);return n.z>=-.001?null:[nt/2+n.x/-n.z*rt,L/2-n.y/-n.z*rt]}function Lt(e,t,n,r,i,a){let o=e.entity(t);return e.addRender(o,e.quad,n,a),o.setLocalScale(r,i,1),o}var X=(e,t)=>t.lookAt(e.headPosition),Z={x0:720,x1:1370,y0:810,y1:1040,edge:.08,R:31,fallTop:[854,904],fallFoot:[858,1052],fallW:3.4},Rt=e=>(e/4096-.5)*360,zt=e=>90-e/2048*180;function Bt(e,t){return Z.R+7*t**1.4-6*Math.sin(Math.PI*e)*(1-.5*t)+1.2*Math.sin(e*23+t*7)*Math.sin(t*17+1.3)+.8*Math.sin(e*41-t*13)}function Q(e,t,n,r,i){let a=e.cameraPosition,o=Rt(t)*F,s=i?-Math.atan(a.y/r):zt(n)*F;return[a.x+Math.sin(o)*r,i?0:a.y+Math.tan(s)*r,a.z-Math.cos(o)*r]}function Vt(e){let t=e.naturalWidth/4096,n=Math.round((Z.x1-Z.x0)*t),r=Math.round((Z.y1-Z.y0)*t),i=E(n,r,i=>i.drawImage(e,Z.x0*t,Z.y0*t,n,r,0,0,n,r),1),a=i.getContext(`2d`),o=a.getImageData(0,0,n,r).data,s=e=>{let t=o[e*4],n=o[e*4+1],r=o[e*4+2],i=Math.max(t,n,r),a=Math.min(t,n,r);return r>t+35&&r>n-5&&r>110||t>165&&n>175&&r>185&&i-a<60},c=new Uint8Array(n*r),l=[],u=(e,t)=>{let r=t*n+e;!c[r]&&s(r)&&(c[r]=1,l.push(r))};for(let e=0;e<n;e++)u(e,0);for(let e=0;e<r*.85;e++)u(0,e),u(n-1,e);for(;l.length;){let e=l.pop(),t=e%n,i=(e-t)/n;t>0&&u(t-1,i),t<n-1&&u(t+1,i),i>0&&u(t,i-1),i<r-1&&u(t,i+1)}let d=E(n,r,()=>{},1),f=d.getContext(`2d`),p=f.createImageData(n,r);for(let e=0;e<n*r;e++)p.data[e*4+3]=c[e]?0:255,c[e]=+!c[e];return f.putImageData(p,0,0),a.globalCompositeOperation=`destination-in`,a.filter=`blur(1px)`,a.drawImage(d,0,0),a.filter=`none`,{canvas:i,rock:c,W:n,H:r}}function Ht(e,t){let n=e.naturalWidth/4096,r=Math.round(Z.x0*n),i=Math.round(Z.y0*n),{W:a,H:o,rock:s}=t,c=a+128,l=o+128,u=E(c,l,t=>t.drawImage(e,r-64,i-64,c,l,0,0,c,l),1),d=u.getContext(`2d`),f=d.getImageData(0,0,c,l);for(let e=0;e<o;e++)for(let t=0;t<a;t++)if(s[e*a+t])for(let n=-4;n<=4;n++)for(let r=-4;r<=4;r++)f.data[((e+64+n)*c+t+64+r)*4+3]=0;d.putImageData(f,0,0);let p=E(c,l,e=>{e.drawImage(u,0,0),e.globalCompositeOperation=`destination-over`;for(let t=2;t<=128;t*=2){let n=E(Math.ceil(c/t),Math.ceil(l/t),e=>{e.imageSmoothingQuality=`high`,e.drawImage(u,0,0,c/t,l/t)},1);e.imageSmoothingQuality=`high`,e.drawImage(n,0,0,n.width,n.height,0,0,n.width*t,n.height*t)}},1),m=E(a,o,e=>{e.drawImage(p,64,64,a,o,0,0,a,o);let t=e.createLinearGradient(0,0,a,0);t.addColorStop(0,`rgba(0,0,0,0)`),t.addColorStop(Z.edge,`rgba(0,0,0,1)`),t.addColorStop(1-Z.edge,`rgba(0,0,0,1)`),t.addColorStop(1,`rgba(0,0,0,0)`),e.globalCompositeOperation=`destination-in`,e.fillStyle=t,e.fillRect(0,0,a,o)},1);return E(e.naturalWidth,e.naturalHeight,t=>{t.drawImage(e,0,0),t.drawImage(m,r,i)},1)}function Ut(e){let t=H.SH,n=[],r=[],i=[],a=Z.x0/4096,o=(Z.x1-Z.x0)/4096,s=Z.y0/2048,c=(Z.y1-Z.y0)/2048,l=e.cameraPosition;for(let t=0;t<=12;t++)for(let i=0;i<=24;i++){let u=i/24,d=t/12,f=Bt(u,d),p=Q(e,z(Z.x0,Z.x1,u),z(Z.y1,Z.y0,d),f,t===0);n.push(...p);let m=p[0]-l.x,h=p[1]-l.y,g=p[2]-l.z,_=Math.hypot(m,h,g);r.push((Math.atan2(m,-g)/(2*Math.PI)+.5-a)/o,(Math.acos(h/_)/Math.PI-s)/c)}for(let e=0;e<12;e++)for(let t=0;t<24;t++){let n=e*25+t,r=n+24+1;i.push(n,n+1,r+1,n,r+1,r)}let u=Array(n.length).fill(0);for(let e=0;e<i.length;e+=3){let[t,r,a]=[i[e]*3,i[e+1]*3,i[e+2]*3],o=[n[r]-n[t],n[r+1]-n[t+1],n[r+2]-n[t+2]],s=[n[a]-n[t],n[a+1]-n[t+1],n[a+2]-n[t+2]],c=[o[1]*s[2]-o[2]*s[1],o[2]*s[0]-o[0]*s[2],o[0]*s[1]-o[1]*s[0]];for(let e of[t,r,a])u[e]+=c[0],u[e+1]+=c[1],u[e+2]+=c[2]}for(let e=0;e<u.length;e+=3){let t=[l.x-n[e],l.y-n[e+1],l.z-n[e+2]],r=Math.sign(u[e]*t[0]+u[e+1]*t[1]+u[e+2]*t[2])||1,i=Math.hypot(u[e],u[e+1],u[e+2])*r||1;u[e]/=i,u[e+1]/=i,u[e+2]/=i}e.addRender(e.entity(`cliff`),e.mesh(n,u,r,i),U(e,`cliff`,t.FS_CLIFF,{depthWrite:!0,params:{uEdge:Z.edge,uCliff:W(e,H.cliffCut.canvas)}}),V.cliff);let d=e=>(e-Z.x0)/(Z.x1-Z.x0),f=Q(e,Z.fallTop[0],Z.fallTop[1],Bt(d(Z.fallTop[0]),(e=>(Z.y1-e)/(Z.y1-Z.y0))(Z.fallTop[1]))-2.6,!1),p=Bt(d(Z.fallFoot[0]),0)-2.6,m=Q(e,Z.fallFoot[0],Z.fallFoot[1],p,!0),h=f[1]-m[1],g=Math.hypot(f[0]-m[0],f[2]-m[2]),_=Lt(e,`fall`,U(e,`fall`,t.FS_FALL,{params:{uTop:.45,uBody:.85}}),Z.fallW,Math.hypot(h,g),V.fall);_.setPosition((f[0]+m[0])/2,h/2,(f[2]+m[2])/2),_.lookAt(l.x,h/2,l.z),_.rotateLocal(Math.atan2(g,h)/F,0,0),ge(53);for(let n=0;n<4;n++){let r=U(e,`mist`,t.FS_MIST,{params:{uSeed:n*.29,uAlpha:.5}}),i=3+A()*2.5,a=Lt(e,`mist`,r,i,i*.7,V.mist+n*.1),[o,,s]=Q(e,Z.fallFoot[0]+(A()-.5)*30,0,p-1.5-A()*2.5,!0);Wt(a,r,o,i*.25+A()*.8,s,n)}}var Wt=(e,t,n,r,i,a)=>H.decor.mist.push({e,m:t,x:n,y:r,z:i,ph:a*1.7});function Gt(e){let t=H.SH,n=H.decor,r=H.cards;e.addRender(e.entity(`ground`),S(e.mesh),U(e,`floor`,t.FS_FLOOR,{blend:!1,depthTest:!1}),V.ground),Ut(e),H.train=Ye(e,{material:U,texFrom:W,img:H.trainImg,order:V.train}),e.addRender(e.entity(`platform`),c(e),U(e,`platform`,t.FS_PLATFORM,{blend:!0,depthWrite:!0,cull:e.pc.CULLFACE_BACK,params:{uLineR:o.line[0],uLineW:o.line[1]}}),V.platform);for(let[i,a,o,s,c]of[[34,13,170,15,0],[118,9,210,13,2],[-58,19,190,11,4]]){let l=r[9],u=l?s*l.width/l.height*be(9,l).h/76:s*54/76,d=U(e,`tex`,t.FS_TEX,{params:{uTex:W(e,l?l.img:Se())}});n.balloons.push({e:Lt(e,`balloon`,d,u,s*(l?be(9,l).h/76:1),V.balloon),bearing:i,elev:a,dist:o,ph:c})}let i=[[150,150,710,650],[130,750,550,1e3],[1130,750,1550,1e3],[800,170,1560,650]],a=(e,t)=>e&&i.some(([n,r,i,a])=>e[0]>n-t&&e[0]<i+t&&e[1]>r-t&&e[1]<a+t),s=[],l=[],u=[],d=[],f=[];ge(77);for(let t=0;t<6e3&&f.length<360;t++){let n=t%7==0,r=A()*360,i=n?1.6+A()*4:2+A()**1.6*26,[o,,s]=J(r),c=o*i,l=s*i;if(It(e,c,l)>.02||It(e,c*1.08,l*1.08)>.02||a(Y(e,new e.pc.Vec3(c,0,l)),30)||a(Y(e,new e.pc.Vec3(c,.5,l)),30))continue;let u=A(),d=n?3:u<.58?0:u<.76?1:3,p=n?.3+A()*.25:d===3?.24+A()*.1:.13+A()*.05;f.push({bearing:r,dist:i,cell:d,w:p,h:p*(d===3?.9:1.15)})}f.sort((e,t)=>t.dist-e.dist);for(let e of f){let[t,,n]=J(e.bearing),r=Math.cos(e.bearing*F),i=Math.sin(e.bearing*F),a=s.length/3,o=e.cell/4,c=(e.cell+1)/4;for(let[a,d,f,p]of[[-.5,0,o,1],[.5,0,c,1],[.5,1,c,0],[-.5,1,o,0]])s.push(t*e.dist+r*a*e.w,d*e.h,n*e.dist+i*a*e.w),l.push(-t,0,-n),u.push(f,1-p);d.push(a,a+1,a+2,a,a+2,a+3)}e.addRender(e.entity(`meadow-decor`),e.mesh(s,l,u,d),U(e,`tex`,t.FS_TEX,{params:{uTex:W(e,Ce(r[11]))}}),V.decor)}function Kt(e,t){let n=e.reduced||H.probe?.frozen?0:1,r=H.probe?.frozen?0:e.time,i=H.decor;if(H.train){let t=H.probe?.trainT;Ze(H.train,e.reduced?H.train.s1:Xe(H.train,t??(H.probe?.frozen?25/2:e.time)),e.headPosition)}for(let t of i.balloons)t.e.setPosition(Nt(e,t.bearing+Math.sin(r*.02+t.ph)*3*n,t.elev+Math.sin(r*.31+t.ph)*.4*n,t.dist)),X(e,t.e);for(let t of i.mist){let i=Math.sin(r*.7+t.ph)*n;t.e.setPosition(t.x,t.y+i*.25,t.z),X(e,t.e),t.m.setParameter(`uAlpha`,.42+.12*i)}}var qt={schema:`aerobeat/menu_theme`,version:2,id:`frutiger-aero`,name:`Frutiger aero`,themeVersion:`0.4.1`,palette:{cobalt:n.cobalt,lagoon:n.lagoon,meadow:n.meadow,cloud:n.cloud,ink:n.ink,accent:n.sun},typeface:`Selawik`,view:{eyeHeight:1.6,horizonY:480,clearColor:`#4F9BF0`,farClip:800},motion:{hide:{duration:.4,ease:it},show:{duration:.6,ease:at},showDelay:.45,hideStagger:.04,showStagger:.06,glide:{delay:.3,duration:.8},swap:{out:.2,in:.35}},async load(e){let{pc:t,device:n}=e;H.decor={balloons:[],mist:[]},H.rippleNext=0,H.panels=[],H.bubbles=[],H.drops=[],H.rings=[],H.probe=null,H.ctx=e;let[r,i,a]=await Promise.all([lt(),e.loadImage(P($e)),e.loadImage(P(tt))]);if(H.cards=r,!i)throw Error(`frutiger-aero: sky panorama failed to load: `+$e);if(!a)throw Error(`frutiger-aero: train picture failed to load: `+tt);H.trainImg=a,H.train=null,H.camInv=e.cameraRotation.clone().invert();let[o,s,c]=J(et.bearing,et.elev);H.SH=y({SUNDIR:{x:o,y:s,z:c}}),H.uTime=n.scope.resolve(`uTime`),H.uBub=n.scope.resolve(`uBub[0]`),H.mask=Pt(i);let l=e.cameraPosition;H.cliffCut=Vt(i);let u=Ht(i,H.cliffCut);n.scope.resolve(`uPano`).setValue(e.texture(u,{repeat:!0,mips:!1}));let d=E(1024,512,e=>{e.filter=`blur(5px) saturate(1.1)`;for(let t of[-1024,0,1024])e.drawImage(u,t,0,1024,512)},1);n.scope.resolve(`uBlur`).setValue(e.texture(d,{repeat:!0,mips:!1})),n.scope.resolve(`uMask`).setValue(e.texture(H.mask.canvas,{repeat:!0,mips:!1})),n.scope.resolve(`uEye0`).setValue([l.x,l.y,l.z]),n.scope.resolve(`uPanoYaw`).setValue(0),n.scope.resolve(`uPanoTilt`).setValue(0),n.scope.resolve(`uPool`).setValue(I),H.tmp=new t.Vec3,H.tmpV=new t.Vec3,H.tmpW=new t.Vec3,H.noiseTex=x(t,n),H.FLAT=b(e.mesh,1),H.blank=e.texture(E(4,4,()=>{},1),{mips:!1}),H.ripples=Array.from({length:24},()=>{let t=e.entity(`ripple`),n=U(e,`ripple`,H.SH.FS_RIPPLE,{params:{uW:.05}});return e.addRender(t,H.FLAT,n,V.ripple),t.enabled=!1,{e:t,m:n,age:1,life:1,r0:0,r1:0,s:1,w:.05}}),Et(e),ie()&&Mt(e),st??=(async()=>{for(let[e,t]of[[`selawk.woff2`,`400`],[`selawksb.woff2`,`600`],[`selawkb.woff2`,`700`]]){let n=await(await fetch(P(`fonts/`+e))).arrayBuffer(),r=new FontFace(`Selawik`,n,{weight:t});await r.load(),document.fonts.add(r)}})().catch(e=>{throw st=null,e}),await st},environment:{sky:{kind:`shader`,material:e=>U(e,`sky`,H.SH.FS_SKY,{blend:!1,depthTest:!1,depthWrite:!1})},build:Gt,update:Kt},art:{info:e=>de(e),recommendation:e=>fe(e),song:e=>pe(e),label:e=>me(e),action:e=>he(e)},targets:{hero:K((e,t)=>G(e,t,vt,V.panel)),recommendation:K((e,t)=>G(e,t,yt[t.index],V.panel)),songItem:K((e,t)=>G(e,t,bt[t.index],V.panel)),secondary:K((e,t)=>G(e,t,t.index===1?St:xt,V.panel)),primaryAction:K((e,t)=>G(e,t,St,V.panel,!0))},wrist:{build(e){let t=e.entity(`wrist`),n=U(e,`wrist`,H.SH.FS_WRIST,{depthTest:!1,params:{uActive:0,uRim:ot}});return e.addRender(t,e.quad,n,V.wrist),{entity:t,rim:ot,m:n,rippleT:0}},update(e,t,{active:n,dir:r,forward:i,dt:a}){if(t.m.setParameter(`uActive`,+!!n),t.rippleT-=a,r.y<-.004&&t.rippleT<=0){let n=e.cameraPosition,a=-n.y/r.y;if(It(e,n.x+r.x*a,n.z+r.z*a)>.5){let t=e.pxAt(a*r.dot(i));ut(n.x+r.x*a,n.z+r.z*a,6*t,60*t,1.1,.9,.06)}t.rippleT=.42}}},update(e,t,n){if(!H.uTime||(H.uTime.setValue(H.probe?.frozen?0:e.time),jt(e,t),!n))return;let r=e.headPosition;if(H.panels.filter(e=>e.enabled).map(e=>[e,e.view.vis.getPosition().distance(r)]).sort((e,t)=>t[1]-e[1]).forEach(([e],t)=>{e.view.vis.render.meshInstances[0].drawOrder=V.panel+t}),H.probe){for(let e of H.panels)e.view.vis.enabled=!H.probe.clear;for(let e of H.bubbles)e.e.enabled=!H.probe.clear&&e.e.enabled}for(let e of H.ripples){if(!e.e.enabled)continue;e.age+=t;let n=e.age/e.life;if(n>=1){e.e.enabled=!1;continue}let r=z(e.r0,e.r1,B(n))/.78;e.e.setLocalScale(r,1,r),e.m.setParameter(`uAlpha`,e.s*Math.sin(Math.min(1,n*6)*Math.PI/2)*(1-n)),e.m.setParameter(`uW`,e.w)}},warmUp(e,{targets:t,wrists:n},r){let i=[...H.ripples.slice(0,2),H.drops[0],H.rings[0],...n.map(e=>({e:e.entity,m:e.m}))];if(r){for(let e of t)e.view.m.setParameter(`uProg`,.5),e.view.m.setParameter(`uAlpha`,.001);for(let t of i)t.e.enabled=!0,t.e.setPosition(e.worldAt(800,700,5)),t.e.setRotation(e.cameraRotation),t.e.setLocalScale(.1,.1,.1),t.m.setParameter(`uAlpha`,0)}else{for(let e of i)e.e.enabled=!1,e.m.setParameter(`uAlpha`,1);for(let e of t)e.view.m.setParameter(`uProg`,0)}}};Object.freeze({noteColors:Object.freeze({left:`#1C9BE8`,right:`#7CD43A`}),playfieldColor:`#E8F6FF`,platform:Object.freeze({radius:o.radius,topHeight:0,trackBearing:0,trackWidth:o.trackWidth})});var Jt=`Selawik`,Yt={ink:`#FFFFFF`,soft:`rgba(255,255,255,0.78)`,accentInk:`#FFE27A`},Xt=`rgba(0,30,90,0.55)`,Zt=Object.freeze({noteColors:{left:`#1C9BE8`,right:`#7CD43A`},playfieldColor:`#E8F6FF`});function Qt(e,n,r,i,a,o){e.save(),e.filter=`blur(6px)`,t(e,n+4,r+4,i-8,a-8,o),e.fillStyle=`rgba(0,70,190,0.20)`,e.fill(),e.restore()}function $t(e,n,r,i,{size:a=14,gold:o=!1,align:s=`left`}={}){e.font=`700 ${a}px ${Jt}`;let c=e.measureText(n).width+a*1.1,l=Math.round(a*1.6),u=s===`right`?r-c:r;return t(e,u,i,c,l,l/2),e.fillStyle=o?`#FFD23F`:`rgba(255,255,255,0.92)`,e.fill(),e.font=`700 ${a}px ${Jt}`,e.textAlign=`center`,e.textBaseline=`alphabetic`,e.fillStyle=o?`#0B3470`:`#0A5BE0`,e.fillText(n,u+c/2,i+l/2+a*.36),c}function en(e,t,n){e.save(),e.strokeStyle=`rgba(255,255,255,0.85)`,e.lineWidth=2,e.beginPath(),e.arc(t,n,10,0,7),e.stroke(),e.lineCap=`round`,e.beginPath(),e.moveTo(t-5,n),e.lineTo(t-1,n+4),e.lineTo(t+6,n-4),e.stroke(),e.restore()}function tn(e,n,r,i,a){e.save(),e.shadowColor=`rgba(0,40,120,0.18)`,e.shadowBlur=12,e.shadowOffsetY=3,t(e,n,r,i,a,14),e.fillStyle=`rgba(255,255,255,0.16)`,e.fill(),e.restore(),t(e,n,r,i,a,14),e.fillStyle=`rgba(0,70,190,0.14)`,e.fill()}function nn(e,n,r,i,a,o,s){t(e,n,r,i,a,a/2),e.fillStyle=`rgba(0,40,120,0.30)`,e.fill();let c=n+i*o,l=e.createLinearGradient(0,r,0,r+a);l.addColorStop(0,`#7FE0FF`),l.addColorStop(1,`#1E8BFF`),t(e,n,r,c-n,a,a/2),e.fillStyle=l,e.fill(),e.save(),s&&(e.shadowColor=`rgba(150,240,255,0.95)`,e.shadowBlur=10),e.beginPath(),e.arc(c,r+a/2,8,0,7),e.fillStyle=`#FFFFFF`,e.fill(),e.restore()}function rn(e,t,n,r,i,a){if(a){let i=e.createRadialGradient(t,n,3,t,n,r*3);i.addColorStop(0,`rgba(170,250,255,0.95)`),i.addColorStop(1,`rgba(170,250,255,0)`),e.fillStyle=i,e.beginPath(),e.arc(t,n,r*3,0,7),e.fill()}if(e.beginPath(),e.arc(t,n,r,0,7),i){let i=e.createRadialGradient(t-2,n-3,1,t,n,r);i.addColorStop(0,`#FFF2B0`),i.addColorStop(1,`#FFC21A`),e.fillStyle=i,e.fill()}else e.fillStyle=`rgba(0,40,120,0.28)`,e.fill(),e.lineWidth=1.5,e.strokeStyle=`rgba(255,255,255,0.6)`,e.stroke()}var an={resume:`play`,restart:`replay`,exitvr:`exitVr`,exitWorkout:`back`};function on(e,n,r,i,a,o){if(e.save(),e.shadowColor=`rgba(0,40,120,0.22)`,e.shadowBlur=10,e.shadowOffsetY=3,t(e,n,r,i,a,a/2),o){let t=e.createLinearGradient(0,r,0,r+a);t.addColorStop(0,C.accentTop),t.addColorStop(1,C.accentBottom),e.fillStyle=t}else e.fillStyle=`rgba(255,255,255,0.20)`;e.fill(),e.restore();let s=e.createLinearGradient(0,r,0,r+a*.55);s.addColorStop(0,`rgba(255,255,255,0.34)`),s.addColorStop(1,`rgba(255,255,255,0)`),t(e,n+2,r+1.5,i-4,a*.5,[a/2,a/2,a*.2,a*.2]),e.fillStyle=s,e.fill(),o||(t(e,n,r,i,a,a/2),e.fillStyle=`rgba(0,70,190,0.12)`,e.fill())}function sn(e,t,n,r,i,a){te(e,{kind:an[t]??t,x:n,y:r-i/2,size:i,accent:a})}function cn(e,t,n,r,i,a,o,s){return te(e,{kind:an[t]??t,x:n,y:r,size:i,label:a,labelSize:o,accent:s})}var $=Math.PI/180,ln=y({SUNDIR:{x:Math.sin(120*$)*Math.cos(48*$),y:Math.sin(48*$),z:-Math.cos(120*$)*Math.cos(48*$)}}),un=60;function dn({pc:t,ctx:n,root:r,L:i,canvas:a}){let o=e(t,`hud-aero-panel`,ln.VS,ln.FS_PANEL,{params:{uWob:0,uTex:n.texture(a),uSize:[i.W,i.H],uMargin:un,uRadius:.13*Math.min(i.W,i.H),uAlpha:1,uHover:0,uProg:0,uHead:0,uBand:1,uGlow:0,uAccent:0,uCAlpha:1,uCOff:0}}),s=n.entity(`hud-panel`,r);return n.addRender(s,n.quad,o,150),s.setLocalScale(i.W+120,i.H+120,1),{setAlpha:e=>o.setParameter(`uAlpha`,e)}}export{Yt as C,Jt as FONT,Xt as TEXT_SHADOW,tn as activeRow,dn as buildPanel,cn as button,$t as chip,qt as default,Zt as gameplay,Qt as patch,on as pill,sn as pillIcon,rn as step,en as tick,nn as timeline};