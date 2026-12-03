// @ts-check
// Unbranded optional kit appearance. Layout, content and native input remain in the core.
// This supplier owns its materials/entities, never the caller's texture or shared quad.
export const NEUTRAL_TOKENS = Object.freeze({
  palette: Object.freeze({ ink: '#1F2937', cloud: '#FFFFFF', sun: '#DBEAFE', sea: '#D1D5DB', sky: '#F3F4F6', lagoon: '#6B7280' }),
  typeface: 'system-ui, sans-serif', soft: '#4B5563', hairline: 'rgba(31,41,55,0.55)',
  lockedOverlay: 'rgba(0,0,0,0.28)',
});

// Inherit PlayCanvas's common stage precision; fragment-only overrides break varying linkage.
const VS = `attribute vec3 aPosition;
attribute vec2 aUv0;
uniform mat4 matrix_model;
uniform mat4 matrix_viewProjection;
varying vec2 vUv0;
void main(void) { vUv0=aUv0; gl_Position=matrix_viewProjection*matrix_model*vec4(aPosition,1.0); }`;
const FS = `varying vec2 vUv0;
uniform sampler2D uTex;
uniform float uAlpha;
void main(void) { vec4 c=texture2D(uTex,vec2(vUv0.x,1.0-vUv0.y)); float a=c.a*uAlpha; gl_FragColor=vec4(c.rgb*a,a); }`;
const BAR_FS = `uniform float uAlpha;
void main(void) { gl_FragColor=vec4(vec3(0.12,0.16,0.22)*uAlpha,uAlpha); }`;

/** A flat, readable fallback for all five kit kinds, without theme dependencies. */
export const neutralParts = Object.freeze({
  tokens: NEUTRAL_TOKENS,
  create(ctx) {
    const { pc } = ctx;
    const views = new Set();
    let disposed = false;
    // Retain only our reference; the runtime still owns the shared quad itself.
    ctx.quad.incRefCount();
    function material(name, fs) {
      const m = new pc.ShaderMaterial({ uniqueName: `menu-kit-neutral-${name}`, vertexGLSL: VS, fragmentGLSL: fs,
        attributes: { aPosition: pc.SEMANTIC_POSITION, aUv0: pc.SEMANTIC_TEXCOORD0 } });
      m.blendType = pc.BLEND_PREMULTIPLIED;
      m.depthTest = true; m.depthWrite = false; m.cull = pc.CULLFACE_NONE;
      m.setParameter('uAlpha', 1); m.update();
      return m;
    }
    return {
      build({ inner, kind, w, h = w, corner = false, order = 160 }) {
        if (disposed) throw new Error('Menu kit supplier is disposed');
        const pw = kind === 'bubble' ? w * 0.86 : kind === 'ring' ? w * 0.7 : w;
        const ph = kind === 'bubble' || kind === 'ring' ? pw : h;
        const plate = new pc.Entity('kit-neutral-content'); inner.addChild(plate);
        const mat = material('content', FS);
        mat.depthTest = !corner;
        ctx.addRender(plate, ctx.quad, mat, corner ? order + 2 : order);
        plate.setLocalScale(pw, ph, 1);
        const bar = new pc.Entity('kit-neutral-progress'); inner.addChild(bar);
        const barMat = material('progress', BAR_FS);
        barMat.depthTest = !corner;
        ctx.addRender(bar, ctx.quad, barMat, order + 3);
        bar.enabled = false;
        let alive = true;
        const view = {
          plateSize: [pw, ph],
          setTexture(texture) { if (alive) mat.setParameter('uTex', texture); },
          update({ alpha = 1, arm = 0 }) {
            if (!alive) return;
            mat.setParameter('uAlpha', alpha); barMat.setParameter('uAlpha', alpha);
            const progress = Math.max(0, Math.min(1, arm));
            bar.enabled = progress > 0;
            const width = Math.max(0.001, (pw - 8) * progress);
            bar.setLocalScale(width, 3, 1);
            bar.setLocalPosition(-(pw - 8 - width) / 2, -ph / 2 + 5, 0.2);
          },
          setOverlay(enabled) {
            if (!alive) return;
            for (const m of [mat, barMat]) { m.depthTest = !enabled && !corner; m.depthWrite = false; m.update(); }
          },
          dispose() {
            if (!alive) return;
            alive = false; views.delete(view);
            if (plate.parent) plate.destroy();
            if (bar.parent) bar.destroy();
            mat.destroy(); barMat.destroy();
          },
        };
        views.add(view);
        return view;
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        for (const view of [...views]) view.dispose();
        ctx.quad.decRefCount();
      },
    };
  },
});
