import{i as e,n as t,r as n,t as r}from"./draw-Cctn-iS0.js";var i={zenith:`#3C78BE`,cloud:`#F6F9FC`,lagoon:`#2EC9CF`,shallow:`#3FDDB0`,ink:`#0B4566`,sun:`#FFD978`,deep:`#1C9DBE`},a=`Aqua Sans`,o=e=>{let t=parseInt(e.slice(1),16);return[(t>>16&255)/255,(t>>8&255)/255,(t&255)/255]},s=e=>`vec3(${o(e).map(e=>e.toFixed(4)).join(`,`)})`,c=`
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
}`,l=`
uniform float uTime; uniform vec3 view_position; uniform sampler2D uSky; uniform sampler2D uSkyLo; uniform float uYaw;
#define uCamPos view_position
const vec3 LAGOON = ${s(i.lagoon)}; const vec3 SHALLOW = ${s(i.shallow)};
const vec3 INK = ${s(i.ink)}; const vec3 SUNC = ${s(i.sun)}; const vec3 DEEP = ${s(i.deep)};
const vec3 SUNDIR = vec3(-0.389, 0.719, 0.576);   // the photo's sun: 46 deg up, behind-left (south-west)
vec3 grade(vec3 c){
  c = pow(c, vec3(1.18));
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, 1.32);
  return c * vec3(1.06, 1.10, 1.14);
}
vec3 skyTexS(sampler2D tex, vec3 d){
  float az = atan(d.x, -d.z);
  float el = asin(clamp(d.y, 0.0, 1.0));
  float u = az / 6.2831853 + uYaw;
  float v = clamp(1.0 - el * (2.0 / 3.14159265), 0.003, 0.997);
  return grade(texture2D(tex, vec2(u, v)).rgb);
}
vec3 skyTex(vec3 d){ return skyTexS(uSky, d); }
vec3 skyLo(vec3 d){ return skyTexS(uSkyLo, d); }
// Environment for glass: the photographed sky above, analytic shallow sea below.
vec3 env(vec3 d){
  vec3 s = skyLo(vec3(d.x, max(d.y, 0.0), d.z));
  float g = clamp(-d.y, 0.0, 1.0);
  vec3 body = mix(LAGOON, SHALLOW, smoothstep(0.12, 0.6, g));
  return mix(s, body * 1.04, smoothstep(0.0, 0.09, g));
}
`,u=l+`
uniform sampler2D uNoise;
varying vec3 vWorld;
void main(){
  vec3 d = normalize(vWorld - uCamPos);
  // The sea is the fixed plane y = 0, ray-cast from the eye that renders it. With the head under
  // it (VR), the view is underwater: the bright surface above, the sea fading to deep below.
  if (uCamPos.y < 0.0) {
    float up = smoothstep(-0.5, 0.9, d.y);
    vec3 uw = mix(DEEP * 0.55, LAGOON * 0.9, up);
    uw += vec3(0.75, 1.0, 0.95) * pow(max(d.y, 0.0), 6.0) * 0.45;     // the light through the surface
    gl_FragColor = vec4(uw, 1.0); return;
  }
  if (d.y >= 0.0) { gl_FragColor = vec4(skyTex(d), 1.0); return; }
  float t = -uCamPos.y / min(d.y, -1e-4);
  vec2 p = uCamPos.xz + d.xz * t;
  vec4 n1 = texture2D(uNoise, p * 0.085 + vec2(0.010, 0.006) * uTime);
  vec4 n2 = texture2D(uNoise, p * 0.19 + vec2(-0.008, 0.012) * uTime);
  float fade = 1.0 / (1.0 + t * 0.07);
  vec2 g = (n1.rg - 0.5) * 0.9 + (n2.rg - 0.5) * 0.7;
  vec3 N = normalize(vec3(g.x * 0.42 * fade, 1.0, g.y * 0.42 * fade));
  vec3 R = reflect(d, N); R.y = max(R.y, 0.0);
  float ndv = max(dot(N, -d), 0.0);
  float fr = min(0.03 + 0.97 * pow(1.0 - ndv, 5.0), 0.82);
  vec3 sk = skyLo(R);
  vec3 body = mix(SHALLOW, LAGOON, smoothstep(3.5, 13.0, t));
  body = mix(body, DEEP, smoothstep(13.0, 70.0, t));
  float caus = smoothstep(0.42, 0.85, n2.b * 0.55 + n1.b * 0.55);
  body += vec3(0.70, 1.0, 0.90) * caus * 0.20 * (1.0 - smoothstep(5.0, 16.0, t));
  vec3 w = mix(body, sk * 1.02, fr);
  float sp = smoothstep(0.45, 0.85, n2.a) * smoothstep(0.15, 0.6, n1.b + n1.a * 0.5);
  float tw = 0.45 + 0.55 * sin(uTime * 5.5 + dot(floor(p * 23.0), vec2(12.9898, 78.233)));
  w += vec3(1.0) * sp * max(tw, 0.0) * 2.2 * (0.45 + 0.55 * fade);
  gl_FragColor = vec4(w, 1.0);
}`,d=l+`
uniform float uProg; uniform float uHead; uniform float uHover; uniform float uFlash; uniform float uBand;
uniform float uAlpha; uniform float uMode; uniform float uRefl; uniform float uBase; uniform float uPx; uniform float uTube; uniform float uSink;
uniform float uFloor;   // the target's own water height (its contact plane, runtime menuPlace)
varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLocal;
void main(){
  float wy = vWorld.y - uFloor;
  if (uRefl > 0.5 && wy > 0.0) discard;
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorld);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float rim = 1.0 - ndv;
  float fr = 0.05 + 0.95 * pow(rim, 3.0);
  vec3 R = reflect(-V, N);
  vec3 T = normalize(-V - (N - ndv * V) * 1.35);   // ball-lens: the world seen upside down
  vec3 col = mix(env(T) * vec3(0.90, 1.0, 1.0), env(R), fr);
  float a = mix(uBase, 1.0, smoothstep(0.18, 0.92, rim));

  // progress: a band of sunlight travelling around the glass
  float ang = atan(vLocal.x, vLocal.y);
  float a01 = uMode > 1.5 ? clamp((ang + 1.5708) / 3.14159, 0.0, 1.0) : fract(ang / 6.2831853 + 1.0);
  float mask = uMode < 0.5 ? smoothstep(0.30, 0.62, vLocal.z / uTube) : smoothstep(0.30, 0.42, rim) * (1.0 - smoothstep(0.62, 0.80, rim));
  if (uMode > 1.5) mask *= step(0.0, vLocal.y);
  float on = step(0.0001, uProg) * uBand;
  float lit = on * (1.0 - smoothstep(uProg - 0.004, uProg + 0.004, a01));
  float head = on * step(uProg, 0.985) * exp(-pow((a01 - uProg) * 28.0, 2.0)) * step(a01, uProg + 0.03);
  float lap = step(0.0001, uHead) * exp(-pow((a01 - uHead) * 14.0, 2.0));
  // lit glass keeps its refraction, tinted and brightened like sunlight caught in the tube
  vec3 sunlit = uMode < 0.5 ? col * vec3(1.0, 0.78, 0.36) + SUNC * 0.66 : SUNC * 1.08 + col * 0.12;
  col = mix(col, sunlit, lit * mask);
  col += SUNC * 0.18 * lit * (1.0 - mask);
  col += vec3(1.0, 0.97, 0.88) * (head * 1.3 + lap) * mask;
  col = mix(col, INK, on * (1.0 - lit) * mask * 0.10);                // the track still to fill
  a = max(a, max(lit * 0.92, on * 0.30) * mask);
  a = max(a, min(head + lap, 1.0) * mask);

  col += vec3(0.30, 0.38, 0.40) * uHover * smoothstep(0.30, 0.9, rim);
  a = max(a, uHover * 0.6 * smoothstep(0.5, 0.95, rim));
  col = mix(col, vec3(1.0, 0.98, 0.9), uFlash * 0.6);
  float sd = max(dot(R, SUNDIR), 0.0);
  float spec = (pow(sd, 260.0) * 2.4 + pow(sd, 24.0) * 0.18) * (uMode > 1.5 ? smoothstep(0.55, 0.75, vLocal.y) : 1.0);

  float under = step(wy, 0.0) * (1.0 - uRefl);
  col = mix(col, mix(LAGOON * 1.06, col, 0.35), under);
  a *= mix(1.0, 0.5 * clamp(1.0 + wy / uSink, 0.0, 1.0), under);   // deeper = gone
  float men = (1.0 - uRefl) * exp(-pow(wy / (uPx * 2.2), 2.0));
  col = mix(col, vec3(1.0), men * 0.9); a = max(a, men * 0.85);
  if (uRefl > 0.5) col = mix(col, LAGOON, 0.22) * 0.94;
  a *= uAlpha;
  gl_FragColor = vec4(col * a + vec3(spec) * uAlpha * (1.0 - under) * (1.0 - uRefl * 0.6), a);
}`,f=l+`
uniform float uProg; uniform float uMode; uniform float uHover; uniform float uFade; uniform float uAlpha; uniform float uFloor;
varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLocal;
void main(){
  float wy = vWorld.y - uFloor;
  if (wy > 0.0 || uAlpha <= 0.0) discard;
  float fade = exp(wy / uFade);
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorld);
  float rim = 1.0 - abs(dot(N, V));
  float ang = atan(vLocal.x, vLocal.y);
  float a01 = uMode > 1.5 ? clamp((ang + 1.5708) / 3.14159, 0.0, 1.0) : fract(ang / 6.2831853 + 1.0);
  float lit = step(0.0001, uProg) * (1.0 - step(uProg, a01));
  float band = uMode < 0.5 ? 1.0 : smoothstep(0.3, 0.5, rim);
  vec3 col = mix(vec3(0.80, 0.97, 1.0), SUNC, lit * band);
  float a = (smoothstep(0.2, 0.95, rim) * (0.55 + 0.35 * uHover) + lit * band * 0.28) * 0.42 * fade * uAlpha;
  gl_FragColor = vec4(col * a, a);
}`,p=`
uniform sampler2D uTex; uniform float uAlpha; uniform float uSink; uniform float uFloor;
varying vec2 vUv; varying vec3 vWorld;
void main(){
  vec4 t = texture2D(uTex, vec2(vUv.x, 1.0 - vUv.y));
  float under = clamp((uFloor - vWorld.y) / uSink, 0.0, 1.0);          // sinking into the sea
  vec3 c = mix(t.rgb, ${s(i.lagoon)}, min(under * 4.0, 1.0) * 0.6);
  float a = t.a * uAlpha * (1.0 - under);
  if (a < 0.01) discard;
  gl_FragColor = vec4(c * a, a);
}`,m=`
uniform float uW; uniform float uAlpha;
varying vec3 vLocal;
void main(){
  float d = length(vLocal.xz);
  if (d > 1.0) discard;
  float ring = exp(-pow((d - 0.78) / uW, 2.0));
  float sh = exp(-pow((d - 0.78 + uW * 2.3) / uW, 2.0));
  float a = uAlpha;
  gl_FragColor = vec4(vec3(1.0) * ring * a * 0.95, (ring * 0.75 + sh * 0.16) * a);
}`,h=l+`
uniform float uAlpha;
varying vec2 vUv;
void main(){
  vec2 q = vUv * 2.0 - 1.0;
  float d = length(q);
  if (d > 1.0) discard;
  float edge = smoothstep(0.45, 1.0, d);
  vec3 col = mix(vec3(0.90, 1.0, 1.0), mix(LAGOON, INK, 0.45), edge * 0.85);
  float hl = smoothstep(0.38, 0.0, length(q - vec2(-0.32, 0.36)));
  col = mix(col, vec3(1.0), hl);
  float a = (0.5 + 0.5 * edge) * (1.0 - smoothstep(0.9, 1.0, d)) * uAlpha;
  gl_FragColor = vec4(col * a, a);
}`,g=l+`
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
  vec3 body = mix(vec3(0.90, 1.0, 0.98), mix(LAGOON, vec3(0.80, 0.95, 1.0), 0.30), gy);
  float hl = smoothstep(0.20, 0.0, length(q - vec2(-0.30, 0.32)));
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
}`,_=d.replace(`void main(){`,`uniform vec3 uTint;
void main(){`).replace(`a *= uAlpha;`,`col *= uTint; a = min(1.0, a * mix(1.0, 1.6, step(dot(uTint, vec3(1.0)), 2.95))); a *= uAlpha;`),v=`
uniform vec3 view_position; uniform vec3 uColor; uniform float uRefl; uniform float uAlpha;
varying vec3 vWorld; varying vec3 vNormal;
void main(){
  float wy = vWorld.y;
  if (uRefl > 0.5 && wy > 0.0) discard;
  vec3 V = normalize(view_position - vWorld);
  float ndv = abs(dot(normalize(vNormal), V));
  vec3 col = mix(uColor, vec3(1.0), 0.35 * pow(ndv, 4.0));   // saturated tube, a hot white core facing you
  float a = uAlpha;
  if (uRefl > 0.5) a *= 0.45 * exp(wy / 3.0);
  else if (wy < 0.0) a *= 0.35 * exp(wy * 1.5);                // under the sea
  gl_FragColor = vec4(col * a, a);
}`,y=l+`
uniform float uAlpha; uniform float uPopT; uniform vec3 uPopDir; uniform float uSeed;
varying vec3 vWorld; varying vec3 vNormal;
void main(){
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorld);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float r = sqrt(1.0 - ndv * ndv);                       // radius across the disc you see, 0..1
  vec3 R = reflect(-V, N);
  float hue = uSeed + r * 1.3 + N.y * 0.35 + uTime * 0.05;
  vec3 iri = 0.5 + 0.5 * cos(6.2831853 * (hue + vec3(0.0, 0.33, 0.67)));
  iri = mix(vec3(0.75, 1.0, 1.0), iri, 0.38);
  vec3 film = mix(env(R), iri, 0.5);
  float f = mix(0.04, 0.55, pow(r, 7.0));
  float rim = exp(-pow((r - 0.96) / 0.04, 2.0)) * 0.5;
  float sd = max(dot(R, SUNDIR), 0.0);
  float spec = pow(sd, 220.0) * 2.2 + pow(sd, 18.0) * 0.10;
  vec3 col = film * (f + rim) + vec3(spec);
  float a = clamp(f * 0.9 + rim + spec, 0.0, 1.0);
  if (uPopT >= 0.0) {
    float k = clamp(uPopT / 0.06, 0.0, 1.0);
    float cut = 0.4 + k * 2.2;
    vec3 Np = N - V * dot(N, V);                          // the normal across the view
    float from = acos(clamp(dot(Np / max(length(Np), 1e-4), uPopDir), -1.0, 1.0));
    float keep = smoothstep(cut - 0.08, cut + 0.08, from);
    float edge = exp(-pow((from - cut) / 0.22, 2.0));
    float thin = 1.0 - clamp((uPopT - 0.06) / 0.06, 0.0, 1.0);
    float band = exp(-pow((r - 0.93) / (0.05 + 0.07 * thin), 2.0));
    float shell = mix(band, 1.0, 0.25 * (1.0 - k));
    col = (iri * (0.5 + rim) * shell + vec3(1.0) * (edge * band * 1.2 + spec)) * keep * thin;
    a = clamp(shell * (0.45 + rim) + edge * band, 0.0, 1.0) * keep * thin;
    if (uPopT > 0.12) discard;
  }
  float wet = vWorld.y < 0.0 ? 0.3 * exp(vWorld.y * 6.0) : 1.0;
  gl_FragColor = vec4(col, a) * uAlpha * wet;
}`,ee=`
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0;
uniform mat4 matrix_viewProjection;
uniform vec3 uCentre; uniform vec3 uRight; uniform vec3 uUp; uniform float uR; uniform float uT;
varying vec2 vUv; varying vec3 vCol; varying float vA; varying float vKind;
void main(){
  vUv = aUv0; vKind = aNormal.z;
  vec2 q = aUv0 * 2.0 - 1.0;
  vec3 w;
  if (aNormal.z > 0.5) {
    float k = clamp(uT / 0.22, 0.0, 1.0);
    float s = uR * mix(1.0, 1.3, 1.0 - pow(1.0 - k, 3.0)) / 0.9;
    w = uCentre + (uRight * q.x + uUp * q.y) * s;
    vA = 0.35 * (1.0 - k); vCol = vec3(1.0);
  } else {
    float ang = aPosition.x, td = uT - 0.12;
    float age = clamp(td / aNormal.y, 0.0, 1.0);
    float k = pow(1.0 - age, 3.0);
    float sp = 0.25 + 0.25 * fract(sin(ang * 91.7) * 43758.5);
    float t = max(td, 0.0);
    vec3 c = uCentre + (uRight * cos(ang) + uUp * sin(ang)) * uR * (aPosition.y + sp * t);
    c.y -= 0.4 * uR * t * t;
    w = c + (uRight * q.x + uUp * q.y) * uR * 2.0 * aPosition.z * (0.4 + 0.6 * k);
    vA = k * step(0.0, td) * step(age, 0.999);
    float ci = aNormal.x;
    vCol = ci < 0.5 ? vec3(1.0) : ci < 1.5 ? vec3(0.70, 0.98, 1.0) : ci < 2.5 ? vec3(0.62, 1.0, 0.88) : vec3(0.85, 0.95, 1.0);
  }
  gl_Position = matrix_viewProjection * vec4(w, 1.0);
}`,te=`
varying vec2 vUv; varying vec3 vCol; varying float vA; varying float vKind;
void main(){
  float r = length(vUv * 2.0 - 1.0);
  if (r > 1.0 || vA <= 0.0) discard;
  float a; vec3 c;
  if (vKind > 0.5) { a = exp(-pow((r - 0.9) / 0.03, 2.0)) * vA; c = vec3(1.0); }
  else { a = (1.0 - smoothstep(0.35, 1.0, r)) * vA; c = mix(vCol, vec3(1.0), 1.0 - smoothstep(0.0, 0.5, r)); }
  gl_FragColor = vec4(c * a, a);
}`,b=`
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0; attribute vec4 aShape; attribute vec4 aExtra;
uniform mat4 matrix_viewProjection;
uniform vec4 uShapePos[32]; uniform vec4 uShapeRot[32]; uniform float uMirror;
varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUv; varying vec3 vLocal; varying vec4 vShape; varying vec4 vExtra;
vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  int i = int(aShape.x + 0.5);
  vec4 P = uShapePos[i], Q = uShapeRot[i];
  vec3 w = P.xyz + qrot(Q, aPosition * P.w), n = qrot(Q, aNormal);
  if (uMirror > 0.5) { w.y = -w.y; n.y = -n.y; }
  vWorld = w; vLocal = aPosition; vUv = aUv0; vNormal = normalize(n); vShape = aShape; vExtra = aExtra;
  gl_Position = matrix_viewProjection * vec4(w, 1.0);
}`,ne=_.replace(`uniform float uAlpha; uniform float uMode; uniform float uRefl; uniform float uBase; uniform float uPx; uniform float uTube; uniform float uSink;`,`uniform float uAlpha; uniform float uMode; uniform float uRefl; uniform float uTube;
varying vec4 vShape; varying vec4 vExtra;
#define uBase vShape.y
#define uPx vShape.z
#define uSink vShape.w`).replace(`uniform vec3 uTint;`,`#define uTint vExtra.rgb`),re=f.replace(`uniform float uFade; `,``).replace(`varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLocal;`,`varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLocal; varying vec4 vShape;
#define uFade vShape.y`),ie=v.replace(`uniform vec3 uColor;`,`varying vec4 vExtra;
#define uColor vExtra.rgb
`).replace(`float a = uAlpha;`,`float a = uAlpha * vExtra.a;`);function ae(e,t){return e([-t,0,t,t,0,t,t,0,-t,-t,0,-t],[0,1,0,0,1,0,0,1,0,0,1,0],[0,0,1,0,1,1,0,1],[0,1,2,0,2,3])}function x(e,t,n,r=128,i=28){let a=[],o=[],s=[],c=[];for(let e=0;e<=r;e++){let c=e/r*Math.PI*2,l=Math.cos(c),u=Math.sin(c);for(let c=0;c<=i;c++){let d=c/i*Math.PI*2,f=Math.cos(d),p=Math.sin(d);a.push((t+n*f)*l,(t+n*f)*u,n*p),o.push(f*l,f*u,p),s.push(e/r,c/i)}}for(let e=0;e<r;e++)for(let t=0;t<i;t++){let n=e*(i+1)+t,r=(e+1)*(i+1)+t;c.push(n,r,n+1,r,r+1,n+1)}return e(a,o,s,c)}function S(e,t=40,n=60){let r=[],i=[],a=[],o=[];for(let e=0;e<=t;e++){let o=e/t*Math.PI,s=Math.sin(o),c=Math.cos(o);for(let o=0;o<=n;o++){let l=o/n*Math.PI*2,u=s*Math.cos(l),d=c,f=s*Math.sin(l);r.push(u,d,f),i.push(u,d,f),a.push(o/n,e/t)}}for(let e=0;e<t;e++)for(let t=0;t<n;t++){let r=e*(n+1)+t,i=r+n+1;o.push(r,r+1,i,i,r+1,i+1)}return e(r,i,a,o)}function oe(e,t){let n=11,r=()=>(n=n*16807%2147483647,n/2147483647),i=[];for(let e=0;e<22;e++){let t=r()*Math.PI*2,n=2+Math.floor(r()*(4+e));i.push({kx:Math.round(Math.cos(t)*n),ky:Math.round(Math.sin(t)*n),a:1/(1+.45*n),ph:r()*6.283})}let a=[];for(let e=0;e<3;e++){let e=r()*Math.PI*2,t=5+Math.floor(r()*4);a.push({kx:Math.round(Math.cos(e)*t),ky:Math.round(Math.sin(e)*t),ph:r()*6.283})}let o=new Float32Array(65536),s=new Float32Array(65536),c=new Float32Array(65536),l=0;for(let e=0;e<256;e++)for(let t=0;t<256;t++){let n=0,r=0,u=0;for(let a of i){let i=2*Math.PI*(a.kx*t+a.ky*e)/256+a.ph,o=Math.cos(i)*a.a;n+=o*a.kx,r+=o*a.ky}for(let n of a)u+=Math.sin(2*Math.PI*(n.kx*t+n.ky*e)/256+n.ph+Math.sin(2*Math.PI*(t+2*e)/256)*1.3);let d=e*256+t;o[d]=n,s[d]=r,c[d]=Math.exp(-u*u*2.2),l=Math.max(l,Math.abs(n),Math.abs(r))}let u=new e.Texture(t,{width:256,height:256,format:e.PIXELFORMAT_RGBA8,mipmaps:!0,minFilter:e.FILTER_LINEAR_MIPMAP_NEAREST,magFilter:e.FILTER_LINEAR,addressU:e.ADDRESS_REPEAT,addressV:e.ADDRESS_REPEAT}),d=u.lock();for(let e=0;e<65536;e++)d[e*4]=127.5+127*o[e]/l,d[e*4+1]=127.5+127*s[e]/l,d[e*4+2]=255*c[e],d[e*4+3]=0;for(let e=0;e<1179.648;e++){let e=Math.floor(r()*256),t=Math.floor(r()*256),n=160+r()*95;d[(t*256+e)*4+3]=n,d[(t*256+(e+1)%256)*4+3]=Math.max(d[(t*256+(e+1)%256)*4+3],n*.5)}return u.unlock(),u}function se(e,t=80,n=48,r=96){let i=[0,0,0],a=[0,1,0],o=[.5,.5],s=[];for(let e=1;e<=n;e++){let s=t*(e/n)**2;for(let e=0;e<r;e++){let n=e/r*Math.PI*2;i.push(Math.sin(n)*s,0,-Math.cos(n)*s),a.push(0,1,0),o.push(.5+Math.sin(n)*s/t/2,.5-Math.cos(n)*s/t/2)}}let c=(e,t)=>e===0?0:1+(e-1)*r+t%r;for(let e=0;e<n;e++)for(let t=0;t<r;t++){if(e===0){s.push(0,c(1,t+1),c(1,t));continue}s.push(c(e,t),c(e,t+1),c(e+1,t+1),c(e,t),c(e+1,t+1),c(e+1,t))}return e(i,a,o,s)}function ce(e,t,n,r,i,a=5){let o=[],s=[],c=[],l=[],u=[t,n,r],d=e=>{let t=[];for(let n=0;n<=a;n++)t.push(-e+i*(1-Math.cos(n/a*Math.PI/2)));let n=Math.max(1,Math.round((e-i)/i));for(let r=1;r<2*n;r++)t.push(-(e-i)+2*(e-i)*r/(2*n));for(let n=a;n>=0;n--)t.push(e-i*(1-Math.cos(n/a*Math.PI/2)));return t};for(let[e,t,n,r]of[[0,1,1,2],[0,-1,2,1],[1,1,2,0],[1,-1,0,2],[2,1,0,1],[2,-1,1,0]]){let a=d(u[n]),f=d(u[r]),p=o.length/3;for(let l=0;l<f.length;l++)for(let d=0;d<a.length;d++){let p=[0,0,0];p[e]=t*u[e],p[n]=a[d],p[r]=f[l];let m=p.map((e,t)=>Math.max(-(u[t]-i),Math.min(u[t]-i,e))),h=p.map((e,t)=>e-m[t]),g=Math.hypot(...h)||1;h=h.map(e=>e/g),o.push(...m.map((e,t)=>e+h[t]*i)),s.push(...h),c.push(d/(a.length-1),l/(f.length-1))}let m=a.length;for(let e=0;e<f.length-1;e++)for(let t=0;t<m-1;t++){let n=p+e*m+t;l.push(n,n+1,n+m+1,n,n+m+1,n+m)}}return{mesh:e(o,s,c,l),edges:null}}function C(e,t,n){let r=[],i=[],a=[],o=[],s=new Map,c=t.reduce((e,t)=>[e[0]+t[0],e[1]+t[1],e[2]+t[2]],[0,0,0]).map(e=>e/t.length);for(let e of n){let[n,l,u]=e.map(e=>t[e]),d=l.map((e,t)=>e-n[t]),f=u.map((e,t)=>e-n[t]),p=[d[1]*f[2]-d[2]*f[1],d[2]*f[0]-d[0]*f[2],d[0]*f[1]-d[1]*f[0]];p[0]*(n[0]-c[0])+p[1]*(n[1]-c[1])+p[2]*(n[2]-c[2])<0&&(e=[...e].reverse(),p=p.map(e=>-e));let m=Math.hypot(...p);p=p.map(e=>e/m);let h=r.length/3;e.forEach(e=>{r.push(...t[e]),i.push(...p),a.push(0,0)});for(let t=1;t<e.length-1;t++)o.push(h,h+t,h+t+1);e.forEach((n,r)=>{let i=e[(r+1)%e.length];s.set(Math.min(n,i)+`:`+Math.max(n,i),[t[n],t[i]])})}return{mesh:e(r,i,a,o),edges:[...s.values()]}}var le={cube:e=>{let t=[];for(let e of[-1,1])for(let n of[-1,1])for(let r of[-1,1])t.push([e,n,r]);return C(e,t,[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])},tetra:e=>C(e,[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(e=>e.map(e=>e*.95)),[[0,1,2],[0,3,1],[0,2,3],[1,3,2]]),octa:e=>C(e,[[1.25,0,0],[-1.25,0,0],[0,1.25,0],[0,-1.25,0],[0,0,1.25],[0,0,-1.25]],[[0,2,4],[4,2,1],[1,2,5],[5,2,0],[0,4,3],[4,1,3],[1,5,3],[5,0,3]]),pyramid:e=>C(e,[[-1,-.8,-1],[1,-.8,-1],[1,-.8,1],[-1,-.8,1],[0,1.2,0]],[[0,1,2,3],[0,4,1],[1,4,2],[2,4,3],[3,4,0]]),rcube:e=>ce(e,1,1,1,.2,3),torus:e=>({mesh:x(e,1,.32,48,16),edges:null})};function ue(e,t,n){let r=[],i=[],a=[],o=[];for(let[e,s]of t){let t=s.map((t,n)=>t-e[n]),c=Math.hypot(...t),l=t.map(e=>e/c),u=Math.abs(l[1])<.9?[0,1,0]:[1,0,0],d=[l[1]*u[2]-l[2]*u[1],l[2]*u[0]-l[0]*u[2],l[0]*u[1]-l[1]*u[0]],f=Math.hypot(...d);d=d.map(e=>e/f);let p=[l[1]*d[2]-l[2]*d[1],l[2]*d[0]-l[0]*d[2],l[0]*d[1]-l[1]*d[0]],m=[[1,1],[-1,1],[-1,-1],[1,-1]];for(let t=0;t<4;t++){let[c,u]=m[t],[f,h]=m[(t+1)%4],g=[0,1,2].map(e=>(d[e]*(c+f)+p[e]*(u+h))/2),_=r.length/3;for(let[t,o,m]of[[e,[c,u],-n],[s,[c,u],n],[s,[f,h],n],[e,[f,h],-n]])r.push(...[0,1,2].map(e=>t[e]+l[e]*m+(d[e]*o[0]+p[e]*o[1])*n)),i.push(...g),a.push(0,0);o.push(_,_+1,_+2,_,_+2,_+3)}}return e(r,i,a,o)}function de(e,t,n=96){let r=[],i=[],a=[],o=[],s=t.length;for(let e=0;e<=n;e++){let o=e/n*Math.PI*2,c=Math.cos(o),l=Math.sin(o);t.forEach(([t,o,u,d],f)=>{r.push(t*c,o,t*l),i.push(u*c,d,u*l),a.push(e/n,f/(s-1))})}for(let e=0;e<n;e++)for(let t=0;t<s-1;t++){let n=e*s+t,r=(e+1)*s+t;o.push(n,n+1,r,r,n+1,r+1)}return e(r,i,a,o)}var w=Math.PI/180,fe=1.6,T=[[1,.72,.88],[.82,.74,1],[.7,1,.86],[1,.95,.66],[1,.8,.66]],E=[[1,.25,.85],[.2,.95,1],[1,.9,.2],[.55,1,.25],[.65,.4,1]],pe=12,me=2,he=4,ge=32,_e=.12,D=.8,ve=110,ye={cube:1.74,rcube:1.66,tetra:1.65,octa:1.25,pyramid:1.63,torus:1.32},be=1.5,xe=.05,Se=.6,O=null;function Ce(e,{material:t,ripple:n}){let{pc:r}=e,i=105,a=()=>(i=i*16807%2147483647,(i-1)/2147483646),o=(e,t)=>e+(t-e)*a(),s=(e,t,n)=>new r.Vec3(Math.sin(e*w)*t,n,-Math.cos(e*w)*t),c=()=>new r.Vec3(o(-1,1),o(-1,1),o(-1,1)).normalize(),l=()=>({axis:c(),period:o(20,60)});O={shapes:[],bubbles:[],bursts:[],mats:[],ripple:n,rnd:a,rr:o,q:new r.Quat,v:new r.Vec3,v2:new r.Vec3,up:new r.Vec3(0,1,0)};let u=(e,t,n,r)=>({p:e,n:t,uv:n,idx:r}),d={};for(let e of Object.keys(le)){let t=le[e](u);d[e]={mesh:t.mesh,neon:t.edges&&ue(u,t.edges,.06),glint:t.edges&&ue(u,t.edges,.012)}}let f=({kind:t,s:n,pos:i,spin:a,bob:s,base:c,tint:l=null,neon:u=null,glint:d=!1,spinnable:f=!0})=>{let p=e.entity(`aqs-shape`),m=e.entity(`aqs-spin`,p),h={root:p,turn:m,mirror:i.y<n*2.2+.5,part:{kind:t,s:n,base:c,tint:l??[1,1,1],lines:u?`neon`:d?`glint`:null,edgeColor:u??[.75,.9,1],edgeAlpha:u?1:.4,dist:Math.hypot(i.x,i.y-fe,i.z)},pos:i,tumble:a,bob:s,phase:o(0,6.283),radius:ye[t]*n,rot:new r.Quat().setFromEulerAngles(o(0,360),o(0,360),o(0,360)),tumbleQ:new r.Quat,p:new r.Vec3,clock:0,rate:1,held:!1,coastUntil:-1,handle:null,peak:0};f&&typeof e.verbs?.spin==`function`&&(h.handle=e.verbs.spin(m,{radius:h.radius,axis:`free`,friction:be,onSpin:({angularVelocity:e})=>{h.held=!0,h.peak=Math.max(h.peak,Math.hypot(e.x,e.y,e.z))},onRelease:({angularVelocity:t})=>{h.held=!1;let n=Math.hypot(t.x,t.y,t.z);h.coastUntil=e.time+(n>xe?Math.log(n/xe)/be:0),O.spins=(O.spins??0)+1}})),O.shapes.push(h)},p=[`cube`,`tetra`,`torus`,`octa`,`pyramid`,`rcube`];for(let e=0;e<21;e++){let t=p[e%p.length],n=60+240*(e+o(.15,.85))/21,r=o(8,28),i=.45+(r-8)/20*1.3+o(-.1,.35),a=e%7==3?i*.4:o(Math.max(1.3,i*1.7),2.5+r*.32),c=e%3;f({kind:t,s:i,pos:s(n,r,a),spin:l(),bob:o(.15,.4),base:t===`torus`?.4:c===2?.16:.28,tint:c===1||c===2&&t===`torus`?T[e%T.length]:null,neon:c===2?E[e%E.length]:null,glint:c!==2})}f({kind:`octa`,s:1.2,pos:s(51,15,2.6),spin:l(),bob:.25,base:.28,tint:T[1],glint:!0}),f({kind:`cube`,s:.95,pos:s(-51,16,3),spin:l(),bob:.3,base:.16,neon:E[1]});for(let[e,t,n,r,i,a]of[[`octa`,-15,8,17,1.3,2],[`torus`,40,10,21,1.8,1],[`tetra`,170,6,15,1,2],[`cube`,260,8,19,1.2,1],[`pyramid`,100,4,23,1.5,2]]){let o=O.shapes.length%5;f({kind:e,s:i,pos:s(t,n,r),spin:l(),bob:.3,base:.3,spinnable:!1,tint:a===1?T[o]:null,neon:a===2?E[o]:null,glint:a!==2})}we(e,t,d);let m=S(e.mesh,14,22);for(let n=0;n<pe;n++){let i=e.entity(`aqs-bubble`),s=t(e,`bubble`,y,{cull:r.CULLFACE_BACK,params:{uPopT:-1,uPopDir:[1,0,0],uSeed:a()}});e.addRender(i,m,s,29);let c=n<me,l={e:i,m:s,handle:null,front:c,p:new r.Vec3,R:c?o(.09,.12):o(.22,.42),speed:.2,top:3,y:0,sway:0,popT:-1,wait:0,wet:!0,popDir:new Float32Array(3)};k(l,o(0,1)),l.handle=typeof e.addPoppable==`function`?e.addPoppable(i,{radius:l.R,onPop:t=>{O.pops=(O.pops??0)+1,Ee(e,l,t?.point??null)}}):null,O.bubbles.push(l)}let h=[],g=[],_=[],v=[],b=(e,t)=>{let n=h.length/3;for(let[n,r]of[[0,0],[1,0],[1,1],[0,1]])h.push(...e),g.push(...t),_.push(n,r);v.push(n,n+1,n+2,n,n+2,n+3)};for(let e=0;e<ge;e++){let t=a()<.15?.04:0;b([e/ge*Math.PI*2+a()*.2,1+(a()-.5)*.12,.03+a()*.05+t],[e%4,.42+a()*.22,0])}b([0,0,0],[0,1,1]);let ne=e.mesh(h,g,_,v);for(let t=0;t<he;t++){let t=e.entity(`aqs-burst`),n=new r.ShaderMaterial({uniqueName:`ha-burst`,vertexGLSL:ee,fragmentGLSL:te,attributes:{aPosition:r.SEMANTIC_POSITION,aNormal:r.SEMANTIC_NORMAL,aUv0:r.SEMANTIC_TEXCOORD0}});n.blendType=r.BLEND_PREMULTIPLIED,n.depthWrite=!1,n.cull=r.CULLFACE_NONE;let i=new Float32Array(3),a=new Float32Array(3),o=new Float32Array(3);n.setParameter(`uCentre`,i),n.setParameter(`uRight`,a),n.setParameter(`uUp`,o),n.setParameter(`uR`,.2),n.setParameter(`uT`,10),n.update();let s=e.addRender(t,ne,n,ve);s.cull=!1,t.enabled=!1,O.bursts.push({e:t,m:n,c:i,r:a,u:o,t:10})}A(e,0)}function we(e,t,n){let{pc:r,device:i}=e;if(O.shapes.length>32)throw Error(`surroundings: ${O.shapes.length} shapes, the batch holds 32`);O.shapePos=new Float32Array(128),O.shapeRot=new Float32Array(128);let a=O.shapes.map((e,t)=>t).sort((e,t)=>O.shapes[t].part.dist-O.shapes[e].part.dist),o=(e,t,n)=>{let o=[],s=[],c=[],l=[],u=[],d=[];for(let r of a){let i=O.shapes[r];if(!e(i))continue;let a=t(i),f=o.length/3,[p,m]=n(i,r);o.push(...a.p),s.push(...a.n),c.push(...a.uv);for(let e of a.idx)l.push(f+e);for(let e=0;e<a.p.length/3;e++)u.push(...p),d.push(...m)}if(!l.length)return null;let f=new r.Mesh(i);return f.setPositions(o),f.setNormals(s),f.setUvs(0,c),f.setVertexStream(r.SEMANTIC_ATTR8,u,4),f.setVertexStream(r.SEMANTIC_ATTR9,d,4),f.setIndices(l),f.update(),f},s={aShape:r.SEMANTIC_ATTR8,aExtra:r.SEMANTIC_ATTR9},c={"uShapePos[0]":O.shapePos,"uShapeRot[0]":O.shapeRot},l=(n,r,i,a,o,l={})=>{if(!r)return;let u=t(e,n,i,{vs:b,attributes:s,params:{...c,...o},...l});O.mats.push([u,1]);let d=e.entity(n),f=e.addRender(d,r,u,a);f.cull=!1},u=(e,t)=>{let n=e.part;return[[t,n.base,.03*Math.max(1,n.s),n.s*2.2],[...n.tint,1]]},d=(e,t)=>[[t,e.part.s*2.5,0,0],[0,0,0,0]],f=e=>(t,n)=>[[n,0,0,0],[...t.part.edgeColor,e??t.part.edgeAlpha]],p=e=>n[e.part.kind].mesh,m=e=>n[e.part.kind][e.part.lines],h=e=>!!(e.part.lines&&n[e.part.kind][e.part.lines]);l(`aqs-glass`,o(()=>!0,p,u),ne,20,{uTube:1,uBand:0,uProg:0,uHead:0,uHover:0,uFlash:0,uMode:1,uRefl:0,uFloor:0,uMirror:0},{depthWrite:!0,cull:r.CULLFACE_BACK}),l(`aqs-edges`,o(h,m,f()),ie,28.9,{uRefl:0,uMirror:0}),l(`aqs-refl`,o(e=>e.mirror,p,d),re,16,{uProg:0,uMode:1,uHover:0,uFloor:0,uMirror:1}),l(`aqs-edges-refl`,o(e=>e.mirror&&h(e),m,f(.8)),ie,16.5,{uRefl:1,uMirror:1})}function Te(){let e=O.shapePos,t=O.shapeRot;O.shapes.forEach((n,r)=>{let i=n.turn.getPosition(),a=n.turn.getRotation(),o=r*4;e[o]=i.x,e[o+1]=i.y,e[o+2]=i.z,e[o+3]=n.part.s,t[o]=a.x,t[o+1]=a.y,t[o+2]=a.z,t[o+3]=a.w})}function k(e,t=0){let{rr:n}=O,r=(e.front?n(1,9):n(55,305))*w,i=e.front?n(5.5,8):n(3,12);e.p.set(Math.sin(r)*i,0,-Math.cos(r)*i),e.speed=e.front?n(.07,.11):n(.14,.26),e.top=e.front?n(.35,.55):n(2.2,4.8),e.sway=n(0,6.283),e.y=-e.R*1.2+t*(e.top+e.R*1.2),e.wet=e.y<0,e.popT=-1,e.wait=0,e.m.setParameter(`uPopT`,-1),e.e.setLocalScale(e.R,e.R,e.R),e.e.enabled=!0,e.handle&&(e.handle.enabled=!0)}function Ee(e,t,n){if(t.popT>=0||!t.e.enabled)return;t.handle&&(t.handle.enabled=!1);let r=t.e.getPosition(),i=O.v,a=O.v2;i.sub2(r,e.headPosition).normalize();let o=O.bursts.find(e=>e.t>=D)??O.bursts[0],s=o.r,c=o.u,l=-i.z,u=i.x,d=Math.hypot(l,u)||1;if(l/=d,u/=d,s[0]=l,s[1]=0,s[2]=u,c[0]=-u*i.y,c[1]=u*i.x-l*i.z,c[2]=l*i.y,n){a.sub2(n,r);let e=a.dot(i);a.set(a.x-i.x*e,a.y-i.y*e,a.z-i.z*e)}else a.set(0,0,0);a.length()<t.R*.1&&a.set(-.6*l+.4*c[0],.4*c[1],-.6*u+.4*c[2]),a.normalize(),t.popDir[0]=a.x,t.popDir[1]=a.y,t.popDir[2]=a.z,t.m.setParameter(`uPopDir`,t.popDir),t.popT=0,o.c[0]=r.x,o.c[1]=r.y,o.c[2]=r.z,o.t=0,o.e.enabled=!0,o.m.setParameter(`uR`,t.R),o.m.setParameter(`uT`,0),o.m.setParameter(`uCentre`,o.c),o.m.setParameter(`uRight`,s),o.m.setParameter(`uUp`,c),r.y<t.R*3&&O.ripple(r.x,r.z,t.R*.4,t.R*3.2,1,.9,.06)}function A(e,t){if(!O)return;let n=e.time,r=e.reduced,{q:i}=O,a=1-Math.exp(-t/Se);for(let e of O.shapes)e.rate+=((e.held||n<e.coastUntil?0:1)-e.rate)*a,e.clock+=t*e.rate,e.p.set(e.pos.x,e.pos.y+(r?0:Math.sin(n*.55+e.phase)*e.bob),e.pos.z),e.tumbleQ.setFromAxisAngle(e.tumble.axis,r?e.phase*57.3:e.clock/e.tumble.period*360+e.phase*57.3),i.mul2(e.tumbleQ,e.rot),e.root.setPosition(e.p),e.root.setRotation(i);Te();for(let i of O.bubbles){if(i.popT>=0){if(i.popT+=t,i.m.setParameter(`uPopT`,i.popT),i.popT>_e){i.popT=-1,i.e.enabled=!1,i.wait=O.rr(2.5,5),i.m.setParameter(`uPopT`,-1);continue}}else if(!i.e.enabled){i.wait-=t,i.wait<=0&&k(i,0);continue}r||(i.y+=i.speed*t);let a=i.front?.3:.9;if(i.y>i.top+a){k(i,0);continue}let o=i.front?.04:.12,s=r?0:Math.sin(n*.45+i.sway)*o,c=r?0:Math.cos(n*.37+i.sway)*o;i.e.setPosition(i.p.x+s,i.y,i.p.z+c),i.m.setParameter(`uAlpha`,1-Math.min(1,Math.max(0,(i.y-i.top)/a)));let l=i.y<0;l!==i.wet&&e.readyAt>=0&&O.ripple(i.p.x+s,i.p.z+c,i.R*.3,i.R*2.6,1.2,.8,.05),i.wet=l,i.handle&&(i.handle.enabled=i.popT<0&&i.y>-i.R*.3&&i.y<i.top+a*.5)}for(let e of O.bursts)e.t>=D||(e.t+=t,e.m.setParameter(`uT`,e.t),e.t>=D&&(e.e.enabled=!1))}function De(e,t){if(!O)return;let n=O.v.copy(e.worldAt(800,700,5));if(t){O.warm=[];let e=O.bubbles[0];O.warm.push([e.e,e.e.getPosition().clone()]),e.e.setPosition(n);for(let[e]of O.mats)e.setParameter(`uAlpha`,0);e.m.setParameter(`uAlpha`,0);let t=O.bursts[0];t.e.enabled=!0,t.c[0]=n.x,t.c[1]=n.y,t.c[2]=n.z,t.m.setParameter(`uT`,5)}else{for(let[e,t]of O.warm??[])e.setPosition(t);for(let[e,t]of O.mats)e.setParameter(`uAlpha`,t);O.warm=null;let t=O.bursts[0];t.e.enabled=!1,t.t=10,A(e,0)}}var j=Object.freeze({radius:1,top:.012,join:Object.freeze({bearing:`north`,width:1.2,z:-1})}),Oe=`disc`,ke=19,M=null;function Ae(e,{material:t},n=Oe){let{pc:r}=e,i=j.radius,a=e.entity(`aqf-floor`),o=[];if(n===`dome`){let n=.14,s=(i*i+n*n)/(2*n),c=.12-s,l=Math.asin(i/s),u=[];for(let e=0;e<=24;e++){let t=e/24*l,n=Math.sin(t),r=Math.cos(t);u.push([s*n,c+s*r,n,r])}let d=t(e,`floor-dome`,y,{cull:r.CULLFACE_BACK,params:{uPopT:-1,uPopDir:[1,0,0],uSeed:.35}});e.addRender(e.entity(`aqf-dome`,a),de(e.mesh,u,128),d,ke),o.push([d,1])}else{let n=j.top,s=n-.1,c=.03,l=[[0,n,0,1],[i-c,n,0,1]];for(let e=1;e<=6;e++){let t=e/6*Math.PI/2;l.push([i-c+c*Math.sin(t),n-c+c*Math.cos(t),Math.sin(t),Math.cos(t)])}l.push([i,s,1,0],[i,s,0,-1],[0,s,0,-1]);let u=t(e,`floor-glass`,d,{depthWrite:!1,cull:r.CULLFACE_BACK,params:{uTube:1,uBand:0,uProg:0,uHead:0,uHover:0,uFlash:0,uMode:1,uRefl:0,uBase:.22,uPx:.004,uSink:.25,uFloor:0}});e.addRender(e.entity(`aqf-disc`,a),de(e.mesh,l,128),u,ke),o.push([u,1])}let s=e.entity(`aqf-rim`,a);s.setLocalEulerAngles(90,0,0);let c=t(e,`floor-rim`,v,{params:{uColor:[.82,1,1],uRefl:0,uAlpha:.95}});return e.addRender(s,x(e.mesh,i,.022,160,10),c,19.5),s.setLocalPosition(0,n===`dome`?.004:j.top-.012,0),o.push([c,.95]),M={root:a,mats:o,style:n},M}function je(e,t){if(M){if(t){M.home=M.root.getPosition().clone(),M.root.setPosition(e.worldAt(800,700,5));for(let[e]of M.mats)e.setParameter(`uAlpha`,0)}else{M.home&&M.root.setPosition(M.home);for(let[e,t]of M.mats)e.setParameter(`uAlpha`,t)}}}var Me={style:()=>M?.style??null,floor:j};function N(e,t,n,r=2){let i=document.createElement(`canvas`);i.width=Math.ceil(e*r),i.height=Math.ceil(t*r);let a=i.getContext(`2d`);return a.scale(r,r),n(a),i}function P(e,t,n,r,a){e.save(),e.beginPath(),e.arc(n,r,a,0,Math.PI*2),e.clip();let o=(t,n,r,a,o)=>{if(!t){e.fillStyle=i.lagoon,e.fillRect(n,r,a,o);return}let s=Math.max(a/t.width,o/t.height),c=t.width*s,l=t.height*s;e.drawImage(t,n+(a-c)/2,r+(o-l)/2,c,l)},s=n-a,c=r-a,l=a*2;if(t.length===1)o(t[0],s,c,l,l);else{let e=(l-3)/2;t.slice(0,4).forEach((t,n)=>o(t,s+n%2*(e+3),c+Math.floor(n/2)*(e+3),e,e))}e.restore(),e.lineWidth=1.2,e.strokeStyle=`rgba(11,69,102,0.30)`,e.beginPath(),e.arc(n,r,a,0,Math.PI*2),e.stroke()}function F(e,t){e.beginPath(),e.arc(t,t,t-1.5,0,Math.PI*2),e.fillStyle=i.cloud,e.fill(),e.lineWidth=1.6,e.strokeStyle=`rgba(11,69,102,0.55)`,e.beginPath(),e.arc(t,t,t-2,0,Math.PI*2),e.stroke()}function I(e,t,n,r){let i=t.trim().split(/\s+/),a=[],o=``;for(let t of i){let r=o?o+` `+t:t;!o||e.measureText(r).width<=n?o=r:(a.push(o),o=t)}o&&a.push(o);let s=a.length>r;return a.length=Math.min(a.length,r),a.map((t,r)=>{if(!(s&&r===a.length-1)&&e.measureText(t).width<=n)return t;for(;t.length>1&&e.measureText(t+`…`).width>n;)t=t.slice(0,-1);return t.trimEnd()+`…`})}function L(e,t,n,r,i){for(;r>20&&(e.font=`${n} ${r}px ${a}`,!(e.measureText(t).width<=i));r-=2);return r}function Ne(e,t,n,r=-1){return N(350,350,o=>{F(o,175),o.textAlign=`center`,o.textBaseline=`alphabetic`;let s=(e,t,n)=>{if(o.font=`${n===r?700:400} 30px ${a}`,n===r){let n=o.measureText(e).width+34;o.fillStyle=i.sun,o.beginPath(),o.roundRect(175-n/2,t-31,n,42,21),o.fill()}o.fillStyle=i.ink,o.fillText(e,175,t)};e?(P(o,e,175,106,80),o.fillStyle=i.ink,L(o,t,700,44,290),o.fillText(t,175,238),n.forEach((e,t)=>s(e,278+t*38,t))):(o.fillStyle=i.ink,L(o,t,700,60,290),o.fillText(t,175,168),n.forEach((e,t)=>s(e,220+t*38,t)))},2)}function Pe(e,t){return N(172,172,n=>{F(n,86),n.textAlign=`center`;let r=27,o;for(;r>=25&&(n.font=`700 ${r}px ${a}`,o=I(n,t,r===27?150:152,3),!(o.length<=2));r--);o.length<=2?(P(n,[e],86,46,30),n.fillStyle=i.ink,n.font=`700 ${Math.max(r,25)}px ${a}`,o.forEach((e,t)=>n.fillText(e,86,(o.length===1?120:108)+t*29))):(P(n,[e],86,34,22),n.fillStyle=i.ink,n.font=`700 25px ${a}`,o=I(n,t,146,3),o.forEach((e,t)=>n.fillText(e,86,88+t*27)))},2)}function Fe(e,t){return N(172,172,n=>{F(n,86),P(n,e,86,50,37),n.textAlign=`center`,n.fillStyle=i.ink,n.font=`700 28px ${a}`;let r=I(n,t,140,2);r.forEach((e,t)=>n.fillText(e,86,(r.length===1?130:116)+t*30))},2)}function Ie(e,t=null){return N(172,172,n=>{F(n,86),n.textAlign=`center`,n.fillStyle=i.ink,n.font=`700 30px ${a}`;let r=I(n,e,128,2),o=96-(r.length-1)*16-(t?16:0);r.forEach((e,t)=>n.fillText(e,86,o+t*32)),t&&(n.font=`400 28px ${a}`,n.fillText(t,86,o+(r.length-1)*32+34))},2)}function Le(e,t,n,r=null){let o=e*1.8,s=e*.9,c=e>=200?46:44;return N(o,s,e=>{e.fillStyle=i.ink,e.strokeStyle=i.ink,e.textBaseline=`alphabetic`;let l=n?s-82:s-50;e.font=`700 ${c}px ${a}`;let u=e.measureText(t).width,d=r?30:0,f=r?14:0,p=(o-u-d-f)/2;r===`play`?(e.beginPath(),e.moveTo(p+2,l-33),e.lineTo(p+28,l-16),e.lineTo(p+2,l+1),e.closePath(),e.fill()):r===`back`&&(e.lineWidth=6,e.lineCap=`round`,e.lineJoin=`round`,e.beginPath(),e.moveTo(p+22,l-32),e.lineTo(p+6,l-16),e.lineTo(p+22,l),e.stroke()),e.textAlign=`left`,e.fillText(t,p+d+f,l),n&&(e.textAlign=`center`,L(e,n,400,30,o*.82),e.fillText(n,o/2,s-36))})}var Re=e=>new URL(`../`+e,import.meta.url).href,R=e=>Math.min(1,Math.max(0,e)),ze=e=>1-(1-R(e))**3,Be=e=>R(e)**3,Ve=e=>(e=R(e),1+2.5*(e-1)**3+1.5*(e-1)**2),He=(e,t,n)=>e+(t-e)*n,z={R:250,tube:34,water:615,discD:350,home:[470,430],center:[800,430]},Ue=[928,1194,1460].map(e=>({cx:e,cy:380,R:100,water:620})),We=[[290,262],[290,535],[1310,262],[1310,535]].map(([e,t])=>({cx:e,cy:t,R:100,water:660})),B={cx:330,water:930,R:200},V={cx:1370,water:930,R:180},Ge=172,Ke=.0046,H={water:1,ripple:10,refl:15,rec:30,ring:40,dome:50,bubble:60,drop:120,wrist:200},qe=[{spec:B,order:H.dome},{spec:V,order:H.dome+2},{spec:B,order:H.dome}],U=null,W={skyTex:null,skyLoTex:null,noiseTex:null,uTime:null,uYaw:null,ripples:[],drops:[],rippleNext:0,dropNext:0,SPHERE:null,SPHERE_REFL:null,RIPPLE_QUAD:null,tmp:null};function G(e,t,n,{blend:r=!0,depthTest:i=!0,depthWrite:a=!1,cull:o=e.pc.CULLFACE_NONE,params:s={},vs:l=c,attributes:u={}}={}){let{pc:d}=e,f=new d.ShaderMaterial({uniqueName:`ha-`+t,vertexGLSL:l,fragmentGLSL:n,attributes:{aPosition:d.SEMANTIC_POSITION,aNormal:d.SEMANTIC_NORMAL,aUv0:d.SEMANTIC_TEXCOORD0,...u}});r&&(f.blendType=d.BLEND_PREMULTIPLIED),f.depthTest=i,f.depthWrite=a,f.cull=o,f.setParameter(`uWob`,0),f.setParameter(`uAlpha`,1),f.setParameter(`uSink`,1e3),f.setParameter(`uFloor`,0),W.skyTex&&(f.setParameter(`uSky`,W.skyTex),f.setParameter(`uSkyLo`,W.skyLoTex));for(let[e,t]of Object.entries(s))f.setParameter(e,t);return f.update(),f}function K(e,t,n,r,i=1.2,a=1,o=.05,s=0){let c=W.ripples[W.rippleNext];W.rippleNext=(W.rippleNext+1)%W.ripples.length,Object.assign(c,{age:0,life:i,r0:n,r1:r,s:a,x:e,z:t,w:o}),c.e.enabled=!0,c.e.setPosition(e,s+.004,t)}function Je(e,t,n,r=!0,i=0,a=7.84){let o=W.drops[W.dropNext];W.dropNext=(W.dropNext+1)%W.drops.length,o.p.copy(e),o.v.copy(t),o.size=n,o.life=1.6,o.ripple=r,o.floor=i,o.g=a,o.e.enabled=!0}function Ye(e,t,n,r){let{pc:i}=e,a=t.view,o=t.root.getPosition(),s=t.px*a.k,c=a.f,l=7.84*a.scale*a.k,u=Math.sqrt(2*l*r*s),d=(a.kind===`ring`?a.R*.75:a.R*.8)*s;for(let e=0;e<n;e++){let t=Math.random()*Math.PI*2,n=new i.Vec3(o.x+Math.cos(t)*d*Math.random(),c+s,o.z+Math.sin(t)*d*.3),r=u*(.5+Math.random()*.7);Je(n,new i.Vec3(Math.cos(t)*r*.6,r*(1.2+Math.random()),Math.sin(t)*r*.4+r*.2),(7+Math.random()*9)*s,e%4==0,c,l)}K(o.x,o.z,d*.4,d*2.2,1.1,1.2,.06,c),K(o.x,o.z,d*.2,d*1.5,.9,1,.05,c)}function q(e,t,n,r,i,a={}){return a.refl?G(e,`refl`,f,{params:{uProg:0,uHover:0,uMode:t,uWob:r*3.5,uFade:r*(a.fade??90),uFloor:i}}):G(e,`glass`,d,{depthWrite:!0,cull:e.pc.CULLFACE_BACK,params:{uTube:a.tube??1,uBand:1,uProg:0,uHead:0,uHover:0,uFlash:0,uMode:t,uRefl:0,uBase:n,uPx:r,uSink:a.sink,uAlpha:1,uFloor:i}})}function J(e,t,n,r,i,a,o,{depthWrite:s=!1,sink:c=1e3,floor:l=0}={}){let u=e.entity(t,o),d=G(e,`tex`,p,{depthWrite:s,params:{uTex:null,uSink:c,uFloor:l}});return e.addRender(u,e.quad,d,a),u.setLocalScale(n*i,r*i,1),{e:u,m:d}}function Y(e,t,n,r){Object.assign(e.view,{kind:t,R:n,rippleT:0,dripT:0,phase:Math.random()*6.28,wet:!0,xr:null,k:1,f:r.floor},r)}function Xe(e,t){let n=t.view;if(n.xr===e.xr)return;n.xr=e.xr,n.k=e.xr?1/n.scale:1,n.f=e.xr?0:n.floor,t.root.setLocalScale(n.k,n.k,n.k);let r=t.px*n.k;n.glass.setParameter(`uFloor`,n.f),n.glass.setParameter(`uPx`,r),n.glass.setParameter(`uSink`,n.sinkW*n.k),n.kind===`ring`&&n.glass.setParameter(`uTube`,z.tube*r),n.reflMat.setParameter(`uFloor`,n.f),n.reflMat.setParameter(`uWob`,r*3.5),n.reflMat.setParameter(`uFade`,r*n.fade),n.disc.m.setParameter(`uFloor`,n.f),n.disc.m.setParameter(`uSink`,n.discSink*n.k)}var X={x:0,y:0,z:0};function Z(e,t,n){let r=e.cameraPosition,i=t.view.k,a=t.base;X.x=r.x+(a.x-r.x)*i,X.y=r.y+(a.y+n-r.y)*i,X.z=r.z+(a.z-r.z)*i,t.root.setPosition(X.x,X.y,X.z)}function Ze(e,t){let{depth:n,px:r,floor:i,scale:a}=e.menuPlace(z.home[0],z.water),o=x(e.mesh,(z.R-z.tube)*r,z.tube*r),s=e.entity(`ring`,t.root);s.setLocalRotation(new e.pc.Quat().setFromEulerAngles(0,14,0));let c=q(e,0,.45,r,i,{tube:z.tube*r,sink:z.R*.8*r});e.addRender(s,o,c,H.ring+2);let l=e.entity(`ring-refl`),u=q(e,0,.62,r,i,{refl:!0,fade:110});e.addRender(l,x(e.mesh,(z.R-z.tube)*r,z.tube*r,48,14),u,H.refl);let d=J(e,`ring-disc`,z.discD,z.discD,r,H.ring,t.root,{depthWrite:!0,sink:z.R*.12*r,floor:i}),f=z.home[1]-z.R,p=z.water-f;return Y(t,`ring`,z.R,{ring:s,glass:c,refl:l,reflMat:u,disc:d,topAbove:p,sinkPx:p+z.R*.8,floor:i,scale:a,sinkW:z.R*.8*r,fade:110,discSink:z.R*.12*r}),{depth:n,position:z.home,center:z.center,hit:{width:z.R*2,height:p,y:z.home[1]-(f+z.water)/2}}}function Qe(e,t,n,r){let{depth:i,px:a,floor:o,scale:s}=e.menuPlace(n.cx,n.water),c=e.entity(`ball`,t.root);c.setLocalScale(n.R*a,n.R*a,n.R*a);let l=n.R*.9*a,u=q(e,1,.07,a,o,{sink:l});e.addRender(c,W.SPHERE,u,r+1);let d=e.entity(t.name+`-refl`),f=q(e,1,.07,a,o,{refl:!0,fade:70});e.addRender(d,W.SPHERE_REFL,f,H.refl);let p=J(e,t.name+`-disc`,Ge,Ge,a,r,t.root,{depthWrite:!0,sink:l,floor:o});p.e.setLocalPosition(0,0,.1*n.R*a);let m=n.water-(n.cy-n.R);return Y(t,`sphere`,n.R,{ball:c,glass:u,refl:d,reflMat:f,disc:p,ballScale:n.R*a,topAbove:m,sinkPx:m+n.R*1,floor:o,scale:s,sinkW:l,fade:70,discSink:l}),{depth:i,position:[n.cx,n.cy],hit:{width:n.R*2,height:n.R*2}}}function $e(e,t,n,r){let{depth:i,px:a,floor:o,scale:s}=e.menuPlace(n.cx,n.water),c=e.entity(`dome`,t.root);c.setLocalScale(n.R*a,n.R*a,n.R*a);let l=n.R*.6*a,u=q(e,2,.2,a,o,{sink:l});e.addRender(c,W.SPHERE,u,r+1);let d=e.entity(t.name+`-refl`),f=q(e,2,.1,a,o,{refl:!0,fade:60});e.addRender(d,W.SPHERE_REFL,f,H.refl);let p=n.R*1.8,m=n.R*.9,h=J(e,t.name+`-label`,p,m,a,r,t.root,{sink:l,floor:o});return h.e.setLocalPosition(0,m/2*a+6*a,.25*n.R*a),Y(t,`dome`,n.R,{ball:c,glass:u,refl:d,reflMat:f,disc:h,ballScale:n.R*a,topAbove:n.R,sinkPx:n.R*1.8,floor:o,scale:s,sinkW:l,fade:60,discSink:l}),{depth:i,position:[n.cx,n.water],hit:{width:n.R*2,height:n.R,y:n.R/2}}}function et(e,t){let n=t.view,r=t.root.getPosition(),i=n.k;if(n.refl.enabled=t.enabled,n.refl.setPosition(r.x,2*n.f-r.y,r.z),n.kind===`ring`)n.refl.setRotation(n.ring.getRotation()),n.refl.setLocalScale(i,-i,i);else{let t=n.ballScale*i;n.refl.setRotation(e.cameraRotation),n.refl.setLocalScale(t,-t,t)}}function tt(e,t,n){let r=t.view,i=t.show,a=e.time,{pc:o}=e;Xe(e,t);let s=t.px*r.k,c=r.kind===`sphere`&&!e.reduced?Math.sin(a*1.3+r.phase)*4:0,l=t.dipT>=0?-Math.sin(R(t.dipT/.7)*Math.PI)*20*Math.exp(-t.dipT*1.5):0,u=r.kind===`ring`?34:r.kind===`dome`?40:26,d=(i-1)*r.sinkPx+c+t.hoverAmt*12+t.armSm*u+l;Z(e,t,d*t.px);let f=d<-r.topAbove;if(f!==r.wet){let n=t.root.getPosition();K(n.x,n.z,r.R*.3*s,r.R*1.9*s,1.2,1,.05,r.f),!f&&a-e.readyAt>.1&&Ye(e,t,r.kind===`ring`?26:10,r.kind===`ring`?120:70)}if(r.wet=f,r.rippleT-=n,(t.hover&&t.live||t.arm>0)&&r.rippleT<=0){let e=t.root.getPosition();r.kind===`dome`?K(e.x,e.z,r.R*1*s,r.R*1.7*s,1.2,1,.035,r.f):r.kind===`ring`?K(e.x,e.z,r.R*.7*s,r.R*1.35*s,1.4,1,.04,r.f):K(e.x,e.z,r.R*.3*s,r.R*1.8*s,1.3,.9,.045,r.f),r.rippleT=t.arm>0?.28:.55}if(r.dripT-=n,(t.arm>0||t.beat)&&r.dripT<=0){let e=t.root.getPosition(),n=s,i=7.84*r.scale*r.k;for(let t=0;t<2;t++){let t=e.x,a=e.y;if(r.kind===`ring`){let e=-Math.PI/2+(Math.random()-.5)*1.6;t+=Math.cos(e)*(r.R-34)*n,a+=Math.sin(e)*(r.R-34)*n}else r.kind===`sphere`?(t+=(Math.random()-.5)*r.R*.6*n,a-=r.R*.95*n):(t+=(Math.random()<.5?-1:1)*r.R*(.82+Math.random()*.15)*n,a+=r.R*.12*n);a>r.f+5*n&&Je(new o.Vec3(t,a,e.z+5*n),new o.Vec3(0,-.1*r.scale*r.k,0),(9+Math.random()*6)*n,!0,r.f,i)}r.dripT=.07}r.glass.setParameter(`uBand`,t.band);for(let e of[r.glass,r.reflMat])e.setParameter(`uProg`,t.progress),e.setParameter(`uHover`,t.hoverAmt);if(r.glass.setParameter(`uHead`,t.head),r.glass.setParameter(`uFlash`,t.flash),r.reflMat.setParameter(`uAlpha`,R(i)),et(e,t),r.kind===`ring`){let e=z.discD+60,n=0;t.swap?.phase===`out`?n=-Be(t.swap.k)*e:t.swap?.phase===`in`&&(n=-(1-Ve(t.swap.k))*e),r.disc.e.setLocalPosition(0,n*t.px,0)}}var nt=(e,t,n)=>t.view.disc.m.setParameter(`uTex`,n),Q=(e,t,n)=>({build:e,update:tt,setContent:nt,select:(e,r)=>Ye(e,r,t,n)}),rt={schema:`aerobeat/menu_theme`,version:2,id:`frutiger-aqua`,name:`Frutiger Aqua`,themeVersion:`0.1.0`,palette:{zenith:i.zenith,cloud:i.cloud,lagoon:i.lagoon,shallow:i.shallow,ink:i.ink,accent:i.sun},typeface:`Aqua Sans`,view:{eyeHeight:1.6,horizonY:470,clearColor:`#8DBDE6`,farClip:600},motion:{hide:{duration:.42,ease:Be},show:{duration:.62,ease:Ve},showDelay:.5,hideStagger:.05,showStagger:.06,glide:{delay:.38,duration:.85},swap:{out:.24,in:.4}},async load(e){let{pc:t,device:n}=e;W.skyTex=null,W.skyLoTex=null,W.rippleNext=0,W.dropNext=0,W.uTime=n.scope.resolve(`uTime`),W.uYaw=n.scope.resolve(`uYaw`),W.uYaw.setValue(Ke),W.tmp=new t.Vec3,U??=(async()=>{for(let[e,t]of[[`aqua-sans-regular.otf`,`400`],[`aqua-sans-bold.otf`,`700`]]){let n=await(await fetch(Re(`fonts/`+e))).arrayBuffer(),r=new FontFace(a,n,{weight:t});await r.load(),document.fonts.add(r)}})().catch(e=>{throw U=null,e});let[r]=await Promise.all([e.loadImage(Re(`assets/sky-kloofendal48-upper.jpg`)),U]);W.skyTex=e.texture(r,{repeat:!0,mips:!1}),W.noiseTex=oe(t,n),W.skyLoTex=e.texture(N(512,128,e=>e.drawImage(r,0,0,512,128),1),{repeat:!0,mips:!1}),W.SPHERE=S(e.mesh,30,46),W.SPHERE_REFL=S(e.mesh,20,30),W.RIPPLE_QUAD=ae(e.mesh,1),W.ripples=Array.from({length:36},()=>{let t=e.entity(`ripple`),n=G(e,`ripple`,m,{params:{uW:.04}});return e.addRender(t,W.RIPPLE_QUAD,n,H.ripple),t.enabled=!1,{e:t,m:n,age:1,life:1,r0:0,r1:0,s:1,x:0,z:0}}),W.drops=Array.from({length:80},()=>{let n=e.entity(`drop`),r=G(e,`drop`,h,{});return e.addRender(n,e.quad,r,H.drop),n.enabled=!1,{e:n,m:r,life:0,p:new t.Vec3,v:new t.Vec3,size:.05,ripple:!0,floor:0,g:7.84}})},environment:{sky:{kind:`shader`,material:e=>G(e,`bg`,u,{blend:!1,depthTest:!1,depthWrite:!1,params:{uNoise:W.noiseTex}})},build(e){let t=e.entity(`near-water`);e.addRender(t,se(e.mesh),G(e,`water`,u,{blend:!1,depthTest:!1,depthWrite:!1,params:{uNoise:W.noiseTex}}),H.water),Ae(e,{material:G}),Ce(e,{material:G,ripple:K})},update:(e,t)=>A(e,t)},art:{info:({art:e,title:t,lines:n,cue:r})=>Ne(e,t,n,r),recommendation:({art:e,title:t})=>Fe(e,t),song:({art:e,title:t})=>Pe(e,t),label:({title:e,sub:t})=>Ie(e,t),action:({id:e,title:t,sub:n,icon:r})=>Le(e===`library`||e===`back`?B.R:V.R,t,e===`more`?null:n,r)},targets:{hero:Q(Ze,30,140),recommendation:Q((e,t)=>Qe(e,t,Ue[t.index],H.rec+t.index*2),14,90),songItem:Q((e,t)=>Qe(e,t,We[t.index],H.bubble+t.index*2),14,90),secondary:Q((e,t)=>$e(e,t,qe[t.index].spec,qe[t.index].order),14,90),primaryAction:Q((e,t)=>$e(e,t,V,H.dome+2),18,110)},wrist:{build(e){let t=e.entity(`wrist`),n=G(e,`wrist`,g,{depthTest:!1,params:{uActive:0,uRim:.62}});return e.addRender(t,e.quad,n,H.wrist),{entity:t,rim:.62,m:n,rippleT:0}},update(e,t,{active:n,dir:r,forward:i,dt:a}){if(t.m.setParameter(`uActive`,+!!n),t.rippleT-=a,r.y<-.004&&t.rippleT<=0){let n=e.cameraPosition,a=-n.y/r.y,o=e.pxAt(a*r.dot(i));K(n.x+r.x*a,n.z+r.z*a,6*o,60*o,1.1,.9,.06),t.rippleT=.42}}},update(e,t,n){if(!W.uTime||(W.uTime.setValue(e.reduced?0:e.time),!n))return;let r=W.tmp;for(let n of W.drops)if(!(n.life<=0)){if(n.life-=t,n.v.y-=n.g*t,n.p.add(r.copy(n.v).mulScalar(t)),n.p.y<=n.floor||n.life<=0){n.ripple&&n.p.y<=n.floor&&K(n.p.x,n.p.z,n.size*.5,n.size*6,.7,.7,.07,n.floor),n.life=0,n.e.enabled=!1;continue}n.e.setPosition(n.p),n.e.setRotation(e.cameraRotation),n.e.setLocalScale(n.size,n.size*1.15,1),n.m.setParameter(`uAlpha`,R(n.life*3))}for(let e of W.ripples){if(!e.e.enabled)continue;e.age+=t;let n=e.age/e.life;if(n>=1){e.e.enabled=!1;continue}let r=He(e.r0,e.r1,ze(n))/.78;e.e.setLocalScale(r,1,r),e.m.setParameter(`uAlpha`,e.s*Math.sin(Math.min(1,n*6)*Math.PI/2)*(1-n)),e.m.setParameter(`uW`,e.w)}},warmUp(e,{targets:t,wrists:n},r){De(e,r),je(e,r);let i=[...W.ripples.slice(0,2),...W.drops.slice(0,2),...n.map(e=>({e:e.entity,m:e.m}))];if(r){for(let n of t)Z(e,n,-n.view.sinkPx*n.px*.3),n.view.glass.setParameter(`uProg`,.5);for(let t of i)t.e.enabled=!0,t.e.setPosition(e.worldAt(800,700,5)),t.e.setRotation(e.cameraRotation),t.e.setLocalScale(.1,.1,.1),t.m.setParameter(`uAlpha`,0)}else{for(let e of i)e.e.enabled=!1,e.m.setParameter(`uAlpha`,1);for(let e of t)e.view.glass.setParameter(`uProg`,0)}}};({...Me});var it=new URL(``+new URL(`sky-kloofendal48-upper-BBtKR_09.jpg`,import.meta.url).href,``+import.meta.url).href,at=a,ot={ink:i.ink,soft:`#4E7A93`,accentInk:`#B07A00`,pillInk:i.ink},st=null,ct=Object.freeze({noteColors:{left:`#20C4D8`,right:`#F2C14E`},playfieldColor:`#DFF7FA`});function lt(e,t){n(e,2,2,t.W-4,t.H-4,28),e.fillStyle=i.cloud,e.fill(),e.lineWidth=1.4,e.strokeStyle=`rgba(11,69,102,0.45)`,n(e,2.5,2.5,t.W-5,t.H-5,28),e.stroke()}function ut(){}function dt(e,t,r,a,{size:o=14,gold:s=!1,align:c=`left`}={}){e.font=`700 ${o}px ${at}`;let l=e.measureText(t).width+o*1.1,u=Math.round(o*1.65),d=c===`right`?r-l:r;return n(e,d,a,l,u,u/2),e.fillStyle=s?i.sun:`rgba(46,201,207,0.18)`,e.fill(),s||(e.lineWidth=1.2,e.strokeStyle=i.lagoon,e.stroke()),e.textAlign=`center`,e.textBaseline=`alphabetic`,e.fillStyle=i.ink,e.fillText(t,d+l/2,a+u/2+o*.36),l}function ft(e,t,n){e.save(),e.strokeStyle=i.lagoon,e.lineWidth=2.2,e.beginPath(),e.arc(t,n,10,0,7),e.stroke(),e.lineCap=`round`,e.strokeStyle=i.ink,e.beginPath(),e.moveTo(t-5,n),e.lineTo(t-1,n+4),e.lineTo(t+6,n-4),e.stroke(),e.restore()}function pt(e,t,r,a,o){n(e,t,r,a,o,16),e.fillStyle=`rgba(46,201,207,0.12)`,e.fill(),e.lineWidth=2,e.strokeStyle=i.lagoon,e.stroke()}function mt(e,t,r,a,o,s,c){n(e,t,r,a,o,o/2),e.fillStyle=`rgba(11,69,102,0.08)`,e.fill(),e.lineWidth=1.2,e.strokeStyle=`rgba(11,69,102,0.45)`,e.stroke();let l=t+a*s,u=e.createLinearGradient(0,r,0,r+o);u.addColorStop(0,`#FFF1C4`),u.addColorStop(.45,i.sun),u.addColorStop(1,`#F2B640`),n(e,t+1.5,r+1.5,l-t-1.5,o-3,(o-3)/2),e.fillStyle=u,e.fill(),e.save(),c&&(e.shadowColor=`rgba(255,217,120,0.95)`,e.shadowBlur=10),e.beginPath(),e.arc(l,r+o/2,8,0,7),e.fillStyle=`#FFFFFF`,e.fill(),e.restore(),e.beginPath(),e.arc(l,r+o/2,8,0,7),e.lineWidth=1.4,e.strokeStyle=i.ink,e.stroke()}function ht(e,t,n,r,a,o){if(o){let i=e.createRadialGradient(t,n,3,t,n,r*3);i.addColorStop(0,`rgba(255,214,110,0.95)`),i.addColorStop(1,`rgba(255,214,110,0)`),e.fillStyle=i,e.beginPath(),e.arc(t,n,r*3,0,7),e.fill()}e.beginPath(),e.arc(t,n,r,0,7),a&&(e.fillStyle=i.sun,e.fill()),e.lineWidth=1.3,e.strokeStyle=`rgba(11,69,102,0.6)`,e.stroke()}function gt(e,t,r,a,o,s){e.save(),e.shadowColor=`rgba(11,69,102,0.22)`,e.shadowBlur=8,e.shadowOffsetY=2,n(e,t,r,a,o,o/2),e.fillStyle=s?i.sun:i.cloud,e.fill(),e.restore(),e.lineWidth=1.6,e.strokeStyle=`rgba(11,69,102,0.55)`,n(e,t+.5,r+.5,a-1,o-1,o/2),e.stroke(),e.lineWidth=2,e.strokeStyle=`rgba(46,201,207,0.55)`,n(e,t+3,r+3,a-6,o-6,(o-6)/2),e.stroke()}function _t(e,t,n,a,o){r(e,bt[t]??t,n,a,o*.34,i.ink)}var $=null;async function vt(e){if($)return $;let n=await e.loadImage(it);return $={hi:e.texture(n,{repeat:!0,mips:!1}),lo:e.texture(t(512,128,e=>e.drawImage(n,0,0,512,128),1),{repeat:!0,mips:!1}),sphere:S(e.mesh)},$.sphere.incRefCount(),$}var yt=e=>vt(e),bt={restart:`replay`,exitWorkout:`back`};function xt({pc:n,ctx:a,root:o,L:s,canvas:l,buttons:u}){let f=$,m=[],h={uWob:0,uAlpha:1,uSink:1e3,uFloor:-100,uSky:f.hi,uSkyLo:f.lo},g=(t,r={})=>{let i=e(n,`hud-ha-glass`,c,d,{depthWrite:!0,cull:n.CULLFACE_BACK,params:{...h,uTube:1,uBand:1,uProg:0,uHead:0,uHover:0,uFlash:0,uMode:1,uRefl:0,uBase:t,uPx:.001,uSink:1,...r}});return m.push(i),i},_=(t,r,i,l,u,d,f,g)=>{let _=a.entity(t,o),v=e(n,`hud-ha-tex`,c,p,{depthWrite:!0,params:{...h,uTex:a.texture(r),uSink:1}});return m.push(v),a.addRender(_,a.quad,v,g),_.setLocalScale(i,l,1),_.setLocalPosition(u-s.W/2,s.H/2-d,f),_};_(`hud-mat`,l,s.W,s.H,s.W/2,s.H/2,0,150);let v=a.entity(`hud-slab`,o);a.addRender(v,ce(a.mesh,s.W/2+12,s.H/2+12,12,14).mesh,g(.05),151);for(let{cx:e,cy:n,tile:c,kind:l,accent:d}of u){let u=c*.52,p=bt[l]??l,m=12+u*.55,h=u*1.72;_(`hud-btn-disc`,t(h,h,e=>{let t=h/2;e.beginPath(),e.arc(t,t,t-1.5,0,7),e.fillStyle=i.cloud,e.fill(),e.lineWidth=1.6,e.strokeStyle=`rgba(11,69,102,0.55)`,e.beginPath(),e.arc(t,t,t-2,0,7),e.stroke(),r(e,p,t,t,h*.2,i.ink)},3),h,h,e,n,m+u*.1,152);let v=a.entity(`hud-btn`,o);a.addRender(v,f.sphere,g(.07,{uProg:+!!d}),153),v.setLocalScale(u,u,u),v.setLocalPosition(e-s.W/2,s.H/2-n,m)}return{setAlpha:e=>{for(let t of m)t.setParameter(`uAlpha`,e)}}}export{ot as C,at as FONT,st as TEXT_SHADOW,pt as activeRow,xt as buildPanel,dt as chip,rt as default,ct as gameplay,lt as mat,ut as patch,gt as pill,_t as pillIcon,yt as ready,ht as step,ft as tick,mt as timeline};