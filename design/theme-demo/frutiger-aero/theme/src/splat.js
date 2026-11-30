// The hero terrarium's interior as a live Gaussian splat (assets/splat/terrarium_125k.compressed.ply,
// from aerobeat-web-assembly design/splat-pilot), standing inside the orb's glass.
//
// Draw order. PlayCanvas's unified splat renderer draws every splat of a layer as one mesh
// instance, so it cannot be ordered against the orb inside the runtime's World layer. This
// splat uses the per-instance renderer instead (gsplat `unified: false`): its mesh instance
// joins World with a manual drawOrder between the orb's interior plate (behind) and its
// content disc and front glass (in front). That is the pilot's back glass / splat / front
// glass order, without extra layers.
//
// Mode, from the page query ?splat=... or <meta name="aerobeat-splat" content="...">:
//   auto (default)  splat on a hardware GPU; the card or procedural interior under a software
//                   rasteriser (SwiftShader is far too slow for 125k splats)
//   on              splat even under a software rasteriser
//   off             no splat: the card or procedural interior
// The interior plate stays until the splat has loaded, and stays for good if loading fails.

const URL_SPLAT = new URL('../assets/splat/terrarium_125k.compressed.ply', import.meta.url).href;
/** Live state, for probes and screenshots: off | loading | ready | failed. */
export const splatStatus = { state: 'off', splats: 0, error: null };

function splatMode() {
  const q = globalThis.location ? new URLSearchParams(globalThis.location.search).get('splat') : null;
  return q ?? globalThis.document?.querySelector('meta[name="aerobeat-splat"]')?.content ?? 'auto';
}

// GLSL for the per-instance splat shader (gsplatModifyVS). The centre is in the splat's model
// space. Splats fade out as their centre nears the clip sphere (just inside the glass) and are
// dropped beyond it, so nothing pokes through the orb.
// The runtime renders without gamma correction and with linear tone mapping, so the shader's
// gamma decode would darken the baked sRGB colours: pre-encode to cancel it.
const MODIFY_GLSL = `
uniform vec4 uSplatClip;
uniform float uSplatAlpha;
void modifySplatCenter(inout vec3 center) {}
void modifySplatRotationScale(vec3 originalCenter, vec3 modifiedCenter, inout vec4 rotation, inout vec3 scale) {}
void modifySplatColor(vec3 center, inout vec4 color) {
  float r = length(center - uSplatClip.xyz) / uSplatClip.w;
  color.rgb = pow(max(color.rgb, 0.0), vec3(1.0 / 2.2));
  color.a *= uSplatAlpha * (1.0 - smoothstep(0.9, 1.0, r));   // fades out just inside the glass
}
`;

/** Starts loading the splat (once per load()); resolves to the asset, or null for none. */
export function loadSplat(ctx) {
  const mode = splatMode();
  if (mode === 'off' || (mode !== 'on' && ctx.software)) { splatStatus.state = 'off'; return Promise.resolve(null); }
  splatStatus.state = 'loading'; splatStatus.error = null;
  const { pc, app } = ctx;
  return new Promise((ok) => {
    const asset = new pc.Asset('fa-terrarium-splat', 'gsplat', { url: URL_SPLAT });
    app.assets.add(asset);
    asset.once('load', () => ok(asset));
    asset.once('error', (err) => {
      splatStatus.state = 'failed'; splatStatus.error = String(err);
      console.warn('frutiger-aero: terrarium splat failed to load, keeping the painted interior', err);
      ok(null);
    });
    app.assets.load(asset);
  });
}

/**
 * Builds the splat inside an orb once the asset arrives.
 * vis: the orb's visual entity (camera-facing, unit = 1 m, orb centre at its origin).
 * Rw: the orb's radius in metres. order: drawOrder in World. onReady(splat) swaps the interiors.
 * The returned handle's update(alpha, dt, reduced) runs every frame.
 */
export function buildSplat(ctx, pending, vis, Rw, order, onReady) {
  const { pc } = ctx;
  const h = { mat: null, spin: null, angle: 35, update: () => {} };
  pending.then((asset) => {
    if (!asset || !vis.parent) return;
    try {
      // upright: world-up axes, origin at the orb centre (vis is pitched with the camera)
      const upright = new pc.Entity('orb-splat-upright');
      vis.addChild(upright);
      upright.setLocalRotation(ctx.cameraRotation.clone().invert());
      const spin = new pc.Entity('orb-splat-spin');
      upright.addChild(spin);
      const holder = new pc.Entity('orb-splat');
      spin.addChild(holder);
      const res = asset.resource;
      const aabb = res.aabb ?? res.gsplatData?.calcAabb?.();
      const he = aabb.halfExtents, c = aabb.center;
      // fit: the footprint spans FOOT of the orb's diameter; the base sits BASE below the centre
      const FOOT = 1.36, BASE = 0.74;
      const k = (FOOT * Rw) / (2 * Math.max(he.x, he.z));
      holder.setLocalScale(k, k, k);
      holder.setLocalPosition(-c.x * k, -BASE * Rw - (c.y - he.y) * k, -c.z * k);
      // clip sphere (inside the glass) in the splat's model space; the orb centre is on the spin axis
      const clip = new pc.Mat4().copy(holder.getLocalTransform()).invert().transformPoint(new pc.Vec3());
      holder.addComponent('gsplat', { unified: false, asset });
      const inst = holder.gsplat.instance;
      const mat = inst.material;
      mat.getShaderChunks(pc.SHADERLANGUAGE_GLSL).set('gsplatModifyVS', MODIFY_GLSL);
      mat.setParameter('uSplatClip', [clip.x, clip.y, clip.z, (0.95 * Rw) / k]);
      mat.setParameter('uSplatAlpha', 1);
      mat.update();
      inst.meshInstance.drawOrder = order;
      h.mat = mat; h.spin = spin;
      h.update = (alpha, dt, reduced) => {
        mat.setParameter('uSplatAlpha', alpha);
        if (!reduced) h.angle = (h.angle + dt * 6) % 360;   // a slow turntable
        spin.setLocalEulerAngles(0, h.angle, 0);
      };
      spin.setLocalEulerAngles(0, h.angle, 0);
      splatStatus.state = 'ready';
      splatStatus.splats = res.numSplats ?? res.gsplatData?.numSplats ?? 0;
      onReady(h);
    } catch (err) {
      splatStatus.state = 'failed'; splatStatus.error = String(err);
      console.warn('frutiger-aero: terrarium splat could not be built, keeping the painted interior', err);
    }
  });
  return h;
}
