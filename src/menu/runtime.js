// @ts-check
// Shared AeroBeat menu runtime (PlayCanvas 2.21.x).
//
// Owns everything every menu theme shares: screen flow (home, playlist preview,
// library, more, back, play), target registration with flat hit planes, the
// two-wrist overlap-and-hold rule (hands.js), the resting-wrist safety gate, input
// lockout while things move, wrist-to-screen alignment, fitting any window shape (a wider
// or taller screen shows more of the same 360-degree world), the sky around the viewer,
// WebXR (xr.js: enter VR, head tracking, controller and hand rays on the same target rules),
// interactable verbs in the scenery (verbs.js: pop, draw, launch, spin) and content loading. A theme
// (see @aerobeat/web-contracts/menu-theme-contracts) only draws and animates; the runtime calls
// it through that contract and nothing else.
//
// Extracted from design/style-comps/helvetica-aqua (and frutiger-aero, which copied
// its interaction system). Not wired into the live game yet.

import { assertMenuTheme, menuDesignFrame, menuPlacementProblems } from "@aerobeat/web-contracts/menu-theme-contracts";
import { createHands, WRIST_DIAMETER } from "./hands.js";
import { createXrBeam } from "./xr-beam.js";
import { createXr } from "./xr.js";
import { loadThemeTexture } from "./theme-texture.js";
import { prewarmMenuXrParticipants } from "./xr-prewarm.js";
import { installAsyncMenuPrograms } from "./async-programs.js";
import { createVerbs } from "./verbs.js";
import { createThemeWorld, fadeTheme } from "./theme-world.js";
import { createArEnvironment } from "./ar-environment.js";
import { prepareMenuContent, normalizeMenuPlace } from "./content.js";

/** @typedef {import("@aerobeat/web-contracts/menu-theme-contracts").MenuTheme} MenuTheme */
/** @typedef {import("@aerobeat/web-contracts/menu-theme-contracts").MenuTargetRole} MenuTargetRole */
/** @typedef {import("@aerobeat/web-contracts/menu-theme-contracts").MenuThemeContext} MenuThemeContext */
/** @typedef {import("./content.js").MenuContentData} MenuContentData */
/**
 * What Play started, passed to `createMenu({ onPlay })`.
 * @typedef {Object} MenuPlayItem
 * @property {number} index 0 = playlist of the day, 1-3 = the recommended playlists.
 * @property {import("./content.js").MenuPlaylistData} playlist That playlist exactly as given in `content` (ids, maps).
 * @property {string} name Its display name.
 * @property {boolean} xr Whether Play was selected in VR (then onPlay runs inside the XR select event).
 */
/**
 * A song item (one of the four bubbles) selected, passed to `createMenu({ onItem })`.
 * @typedef {Object} MenuItemSelection
 * @property {string} screen The current screen id: "preview", "library", "more" or a place id from setPlace.
 * @property {number} index Which item, 0-3.
 * @property {string} key The target's content key on this screen.
 * @property {unknown} data On a preview, the playlist's map entry the item shows (null for "+N more");
 *   on a place, the item object as given to setPlace (built-in places: `{ title, sub }`).
 * @property {boolean} xr Whether it was selected in VR (then onItem runs inside the XR select event).
 */
/** @typedef {import("./content.js").MenuPlaceData} MenuPlaceData */

// Timing shared by every theme (seconds).
const BEAT = 0.30;            // hero only: the "keep holding" lap after the hold completes
const KEEP_HOLDING = 0.45;    // hero hold progress from which the cue content shows
const PLAY_RETURN = 1.6;      // Play confirmation: the hero returns to the preview content
const PLAY_END = 1.95;
const GLIDE_BAND_FADE = 0.6;  // the hero's progress band fades while it glides away
const GLIDE_SWAP = 0.5;       // a gliding hero changes content this long after the screen change
const GLIDE_RISE = 0.62;      // arrivals wait until the glide is this far along
const DIP_END = 1.2;          // in-place selection feedback window
const SETTLE = 0.05;
const WRIST_DEPTH = 0.6;      // camera-space depth of the wrist markers (m)
const SKY_FAR_FRACTION = 0.995; // sky sphere radius as a fraction of farClip: behind all scenery, never clipped
// True scale: 1 world unit = 1 metre, and the viewer is never scaled. The menu targets are
// real-size objects standing MENU_DIST metres in front of the athlete (see menuPlace).
const MENU_DIST = 1.75;       // the hero's distance from the eye (m)
const MENU_NEAR = 1.5, MENU_FAR = 2.0;
const MENU_REF = 15;          // ground depth (m) that maps to MENU_DIST

/** @param {string} h */
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
/** @param {number} x */
const clamp01 = (x) => Math.min(1, Math.max(0, x));
/** @param {number} x */
const easeInOut = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
/** @param {number} a @param {number} b @param {number} k */
const lerp = (a, b, k) => a + (b - a) * k;

/** Software rasterisers (SwiftShader) queue frames at 60 fps; there we drop MSAA and pace rendering. */
function detectSoftware() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    const ext = gl && gl.getExtension("WEBGL_debug_renderer_info");
    const name = gl && ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "";
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|llvmpipe|software/i.test(name);
  } catch { return false; }
}

/**
 * Creates the menu on a canvas and resolves once it is ready (warmed up, entrance started).
 *
 * @param {Object} options
 * @param {typeof import("playcanvas")} options.pc PlayCanvas 2.21.x module (shared with the theme as ctx.pc).
 * @param {HTMLCanvasElement} options.canvas Canvas that fills its window.
 * @param {MenuTheme} options.theme A theme satisfying the menu theme contract.
 * @param {MenuContentData} options.content Playlist data.
 * @param {(path: string) => string} options.coverUrl Resolves content cover paths.
 * @param {boolean} [options.nativePixelRatio] Keep the real devicePixelRatio under software rendering (alignment probe).
 * @param {() => boolean} [options.showXrBeam] Hide the beam during play without disabling Pause input.
 * @param {() => boolean} [options.verbsPaused] Host gameplay in a visible menu: true turns the scenery verbs off
 *   (a VR grip squeezed while playing must not start a sparkler or snow stroke).
 * @param {(layer: number) => number | undefined} [options.xrBeamCeiling] First host overlay above the rays.
 * @param {() => number} [options.hudYaw] Hosted gameplay yaw in degrees; zero outside play.
 * @param {(hand: string) => {x:number,y:number,z:number} | null} [options.equipmentRayOrigin]
 * @param {boolean} [options.stockUi] Build the theme's stock menu targets. False when a host owns every screen.
 * @param {() => (() => void)} [options.onXrEntry] Synchronously hold host content work until native startup settles.
 * @param {() => void} [options.onXrRecentre] The headset moved its origin to the athlete's current forward.
 * @param {() => boolean} [options.deferProgramLinks] Whether a draw may wait for its program link on a later frame
 *   (KHR_parallel_shader_compile only; default always). A host returns false while its gameplay draws in this app.
 * @param {(item: MenuPlayItem) => void} [options.onPlay] Called once each time Play is selected on a
 *   playlist preview. In VR it runs inside the WebXR "select" event of the trigger or pinch release
 *   that follows the hold (a user activation), so it may end the menu's session with
 *   `menu.xr.end({ restoreFlat: false })` and start gameplay's own VR session.
 * @param {(item: MenuItemSelection) => void} [options.onItem] Called once each time a song item is
 *   selected on a preview or place (it still dips and flashes). In VR it runs inside the XR select event.
 */
export async function createMenu({ pc, canvas, theme, content, coverUrl, nativePixelRatio = false, stockUi = true, onPlay, onItem, onXrEntry, onXrRecentre, equipmentRayOrigin, hudYaw, showXrBeam, verbsPaused, xrBeamCeiling, deferProgramLinks = () => true }) {
  assertMenuTheme(theme);
  if (!String(pc.version).startsWith("2.21.")) console.warn(`menu runtime expects PlayCanvas 2.21.x, got ${pc.version}`);
  let lists = prepareMenuContent(content, coverUrl);

  const SOFTWARE = detectSoftware();
  const app = new pc.Application(canvas, { graphicsDeviceOptions: { antialias: !SOFTWARE, alpha: true } });
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);
  const device = app.graphicsDevice;
  // New theme/kit materials link in the background instead of blocking their first frame (cj4my).
  installAsyncMenuPrograms(device, deferProgramLinks);
  const normalRatio = (SOFTWARE && !nativePixelRatio) ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  const motoLowPixel = window.location.pathname.startsWith('/review/moto-low-pixel/') ||
    new URLSearchParams(window.location.search).get('motoLowPixel') === '1';
  device.maxPixelRatio = motoLowPixel ? normalRatio * 0.75 : normalRatio;
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // -------------------------------------------------------------------------
  // Camera and design space: a 1600x1000 design frame, kept fully visible.
  // -------------------------------------------------------------------------
  const DEG = Math.PI / 180;
  const DW = menuDesignFrame.width, DH = menuDesignFrame.height, FOV = menuDesignFrame.fovDegrees;
  const TAN = Math.tan(FOV / 2 * DEG), FOCAL = DH / 2 / TAN;
  let { eyeHeight, horizonY, clearColor, farClip } = theme.view;
  let PITCH = -Math.atan((DH / 2 - horizonY) / FOCAL) / DEG;
  const CAM_POS = new pc.Vec3(0, eyeHeight, 0);

  // The rig is the athlete: fixed at the design eye. The camera is its child: pitched to the design
  // view on screens, driven by head tracking in VR.
  /** @type {ReturnType<typeof createXr> | null} */
  let xr = null;           // WebXR, created once targets exist (see below)
  const rig = new pc.Entity("athlete", app);
  rig.setPosition(CAM_POS);
  app.root.addChild(rig);
  const cam = new pc.Entity("camera", app);
  const [cr, cg, cb] = hex(clearColor);
  cam.addComponent("camera", {
    clearColor: new pc.Color(cr, cg, cb), fov: FOV, nearClip: 0.05, farClip,
    gammaCorrection: pc.GAMMA_NONE, toneMapping: pc.TONEMAP_LINEAR
  });
  cam.setLocalEulerAngles(PITCH, 0, 0);
  rig.addChild(cam);
  const camera = /** @type {import("playcanvas").CameraComponent} */ (cam.camera);
  // Keep the whole design frame visible at any aspect ratio, and follow window resizes
  // and phone rotation (PlayCanvas does not resize the canvas on its own).
  function fitView() {
    if (xr?.active) return;
    app.resizeCanvas();
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    const aspect = w / Math.max(1, h);
    camera.fov = aspect >= DW / DH ? FOV : 2 * Math.atan(TAN * (DW / DH) / aspect) / DEG;
  }
  let orientTimer = 0;
  const onOrientation = () => { clearTimeout(orientTimer); orientTimer = setTimeout(fitView, 150); };
  addEventListener("resize", fitView);
  addEventListener("orientationchange", onOrientation);
  visualViewport?.addEventListener("resize", fitView);
  fitView();
  const CAM_ROT = cam.getRotation().clone();
  const baseRotation = CAM_ROT.clone();
  let panelYaw = 0;

  // Keep SDK depth calculations in the forward design frame, even when facing sideways.
  /** @param {number} sx @param {number} sy */
  const localRay = (sx, sy) => new pc.Vec3((sx / DW * 2 - 1) * TAN * (DW / DH), (1 - sy / DH * 2) * TAN, -1);
  /** @param {number} sx @param {number} sy */
  const rayAt = (sx, sy) => baseRotation.transformVector(localRay(sx, sy), new pc.Vec3());
  /** @param {number} sx @param {number} sy @param {number} d */
  const worldAt = (sx, sy, d) => CAM_ROT.transformVector(localRay(sx, sy), new pc.Vec3()).mulScalar(d).add(CAM_POS);
  /** @param {number} sx @param {number} sy */
  const groundDepth = (sx, sy) => -eyeHeight / rayAt(sx, sy).y;
  /** @param {number} d */
  const pxAt = (d) => 2 * d * TAN / DH;
  /**
   * Where a menu target stands. A target is laid out in design pixels and touches the ground or
   * water at design pixel (sx, sy). Standing there for real it would be a giant 5-15 m away, so it
   * is scaled toward the eye (scale = depth / ground depth) to a comfortable 1.5-2 m: the same
   * design pixels, so screens look exactly as designed, but real size in VR. Its own contact plane
   * (sink line, reflection, splash, shadow) moves with it to height `floor`.
   * @param {number} sx @param {number} sy
   */
  const menuPlace = (sx, sy) => {
    const ground = groundDepth(sx, sy);
    const depth = Math.min(MENU_FAR, Math.max(MENU_NEAR, MENU_DIST * Math.pow(ground / MENU_REF, 0.15)));
    const scale = depth / ground;
    return { depth, px: pxAt(depth), scale, floor: eyeHeight * (1 - scale), ground };
  };
  const CAM_ROT_INV = CAM_ROT.clone().invert();
  const FWD = CAM_ROT.transformVector(new pc.Vec3(0, 0, -1), new pc.Vec3());
  const projTmp = new pc.Vec3();
  /**
   * Design-camera projection onto the 1600x1000 design frame (design px; z = camera depth).
   * In VR, hit areas and rays are measured here, so targets keep their design sizes.
   * @param {import("playcanvas").Vec3} p @param {import("playcanvas").Vec3} out
   */
  const designProject = (p, out) => {
    CAM_ROT_INV.transformVector(projTmp.sub2(p, CAM_POS), projTmp);
    const z = -projTmp.z;
    return out.set(DW / 2 + projTmp.x / z * FOCAL, DH / 2 - projTmp.y / z * FOCAL, z);
  };

  const worldLayer = /** @type {import("playcanvas").Layer} */ (app.scene.layers.getLayerByName("World"));
  // The sky sphere is centred on the viewer. It is drawn after World's opaques, depth-tested, so
  // the GPU skips sky pixels that floor, water or scenery already cover, and before anything blended.
  // Opaque scenery that writes no depth marks the stencil instead (theme-world.js), so the sky skips it.
  // AR keeps the sky on the first layer: it must be composed before the host's aperture.
  const skyLayer = new pc.Layer({ name: "Sky" });
  app.scene.layers.insert(skyLayer, 0);
  const lateLayer = new pc.Layer({ name: "Sky late" });
  app.scene.layers.insertOpaque(lateLayer, app.scene.layers.getOpaqueIndex(worldLayer) + 1);
  // The theme's far blended scenery (theme-world.js): after the sky, before World's blended draws and every
  // gameplay layer (the renderer inserts those right before World's), so it never paints over a fading note.
  const backdropLayer = new pc.Layer({ name: "Backdrop", transparentSortMode: pc.SORTMODE_MANUAL });
  app.scene.layers.insertTransparent(backdropLayer, app.scene.layers.getOpaqueIndex(lateLayer) + 1);
  camera.layers = [skyLayer.id, ...camera.layers, lateLayer.id, backdropLayer.id];
  worldLayer.transparentSortMode = pc.SORTMODE_MANUAL;
  // Hit planes live on a layer no camera renders: they exist only for hands.js.
  const hitLayer = new pc.Layer({ name: "Hit" });
  app.scene.layers.push(hitLayer);
  const hitMaterial = new pc.StandardMaterial();

  /** @param {number[]} p @param {number[]} n @param {number[]} uv @param {number[]} idx */
  function mesh(p, n, uv, idx) {
    const m = new pc.Mesh(device);
    m.setPositions(p); m.setNormals(n); m.setUvs(0, uv); m.setIndices(idx);
    m.update();
    return m;
  }
  const QUAD = mesh([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0],
    [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
  /**
   * @param {import("playcanvas").Entity} e @param {import("playcanvas").Mesh} m
   * @param {import("playcanvas").Material} mat @param {number} [order] @param {import("playcanvas").Layer} [layer]
   */
  function addRender(e, m, mat, order = 0, layer = worldLayer) {
    e.addComponent("render", { castShadows: false, receiveShadows: false, layers: [layer.id] });
    const mi = new pc.MeshInstance(m, mat);
    mi.drawOrder = order;
    /** @type {import("playcanvas").RenderComponent} */ (e.render).meshInstances = [mi];
    return mi;
  }
  /** @param {string} name @param {import("playcanvas").Entity} [parent] */
  function entity(name, parent = app.root) { const e = new pc.Entity(name, app); parent.addChild(e); return e; }
  /** @param {HTMLImageElement | HTMLCanvasElement} source @param {{repeat?: boolean, mips?: boolean}} [o] */
  function texture(source, { repeat = false, mips = true } = {}) {
    const t = new pc.Texture(device, {
      format: pc.PIXELFORMAT_RGBA8, mipmaps: mips,
      minFilter: mips ? pc.FILTER_LINEAR_MIPMAP_NEAREST : pc.FILTER_LINEAR, magFilter: pc.FILTER_LINEAR,
      addressU: repeat ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE
    });
    t.setSource(source);
    return t;
  }
  /** @param {string | null} url @returns {Promise<HTMLImageElement | null>} */
  function loadImage(url) {
    return new Promise((ok) => {
      if (!url) { ok(null); return; }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => ok(img);
      img.onerror = () => { console.warn("image failed " + url); ok(null); };
      img.src = url;
    });
  }

  /** Unit sphere seen from inside (normals inward), for the sky. */
  function sphereMesh() {
    /** @type {number[]} */ const p = [], n = [], uv = [], idx = [];
    const R = 24, C = 48;
    for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++) {
      const th = i / R * Math.PI, ph = j / C * Math.PI * 2;
      const x = Math.sin(th) * Math.sin(ph), y = Math.cos(th), z = -Math.sin(th) * Math.cos(ph);
      p.push(x, y, z); n.push(-x, -y, -z); uv.push(j / C, 1 - i / R);
    }
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
      const a = i * (C + 1) + j, b = a + C + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
    return mesh(p, n, uv, idx);
  }
  const SKY_VS = `
attribute vec3 aPosition;
uniform mat4 matrix_model; uniform mat4 matrix_viewProjection;
varying vec3 vWorld;
void main(){ vec4 w = matrix_model * vec4(aPosition, 1.0); vWorld = w.xyz; gl_Position = matrix_viewProjection * w; }`;
  /** The theme's sky as a material: an equirectangular image, a cubemap, or the theme's own shader. */
  async function skyMaterial() {
    const spec = theme.environment.sky;
    /** @type {import("playcanvas").Material} */
    let m;
    if (spec.kind === "shader") {
      m = /** @type {import("playcanvas").Material} */ (spec.material(world.context));
    } else if (spec.kind === "equirect") {
      const img = await loadImage(spec.url);
      m = new pc.ShaderMaterial({ uniqueName: "menu-sky-equirect", vertexGLSL: SKY_VS, attributes: { aPosition: pc.SEMANTIC_POSITION }, fragmentGLSL: `
uniform sampler2D uSky; uniform vec3 view_position; varying vec3 vWorld;
void main(){
  vec3 d = normalize(vWorld - view_position);
  vec2 uv = vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, acos(clamp(d.y, -1.0, 1.0)) / 3.14159265);
  gl_FragColor = vec4(texture2D(uSky, uv).rgb, 1.0);
}` });
      if (img) { const t = world.own(texture(img, { repeat: true, mips: false })); m.setParameter("uSky", t); }
    } else {
      const imgs = await Promise.all(spec.urls.map(loadImage));
      m = new pc.ShaderMaterial({ uniqueName: "menu-sky-cubemap", vertexGLSL: SKY_VS, attributes: { aPosition: pc.SEMANTIC_POSITION }, fragmentGLSL: `
uniform samplerCube uSky; uniform vec3 view_position; varying vec3 vWorld;
void main(){ vec3 d = normalize(vWorld - view_position); gl_FragColor = vec4(textureCube(uSky, vec3(-d.x, d.y, d.z)).rgb, 1.0); }` });
      if (imgs.every(Boolean)) {
        const t = world.own(new pc.Texture(device, { cubemap: true, format: pc.PIXELFORMAT_RGBA8, mipmaps: false, minFilter: pc.FILTER_LINEAR, magFilter: pc.FILTER_LINEAR }));
        t.setSource(/** @type {HTMLImageElement[]} */ (imgs));
        m.setParameter("uSky", t);
      }
    }
    m.blendType = pc.BLEND_NONE; m.depthTest = true; m.depthWrite = false; m.cull = pc.CULLFACE_NONE; // "Sky late" is opaque-only
    m.stencilFront = m.stencilBack = new pc.StencilParameters({ func: pc.FUNC_EQUAL, ref: 0 });
    m.update();
    return m;
  }

  // Interactable verbs (verbs.js): off while the menu is hidden (gameplay plays in the same scene then),
  // or while the host says its gameplay is playing in a visible menu (verbsPaused).
  let destroyed = false, changingTheme = false, loadingTheme = false;
  /** @type {MenuScreen} */
  let screen = { id: "boot" };
  const verbs = createVerbs({ pc, paused: () => destroyed || changingTheme || screen.id === "hidden" || verbsPaused?.() === true });
  /**
   * @type {MenuThemeContext & {time: number, readyAt: number, verbs: {
   *   supported: typeof verbs.supported, pop: typeof verbs.addPoppable,
   *   draw: typeof verbs.addDrawSurface, launch: typeof verbs.addSkyLaunch, spin: typeof verbs.addSpinnable}}}
   */
  const ctx = {
    pc, app, device, camera: cam, cameraPosition: CAM_POS, cameraRotation: CAM_ROT, worldLayer, backdropLayer,
    headPosition: CAM_POS.clone(), xr: false,
    reduced: REDUCED, software: SOFTWARE, time: 0, readyAt: -1,
    rayAt, worldAt, groundDepth, pxAt, menuPlace,
    entity: /** @type {MenuThemeContext["entity"]} */ (entity),
    addRender: /** @type {MenuThemeContext["addRender"]} */ (addRender),
    mesh, quad: QUAD,
    texture: /** @type {MenuThemeContext["texture"]} */ (texture),
    loadImage: /** @type {MenuThemeContext["loadImage"]} */ (loadImage),
    loadTexture: (url, options) => loadThemeTexture(app, pc, url, options),
    addPoppable: (/** @type {import("playcanvas").Entity} */ e, /** @type {{radius: number, onPop: (hit: {point: import("playcanvas").Vec3 | null}) => void}} */ o) => verbs.addPoppable(e, o),
    // ctx.addPoppable above is the same function as ctx.verbs.pop
    verbs: Object.freeze({
      supported: verbs.supported, pop: verbs.addPoppable, launch: verbs.addSkyLaunch,
      /** @type {typeof verbs.addDrawSurface} */
      draw(entity, options) {
        canvas.style.touchAction = "none";      // a touch drag draws instead of scrolling or zooming the page
        return verbs.addDrawSurface(entity, options);
      },
      /** @type {typeof verbs.addSpinnable} */
      spin(entity, options) {
        canvas.style.touchAction = "none";      // a touch drag spins instead of scrolling or zooming the page
        return verbs.addSpinnable(entity, options);
      }
    })
  };

  // -------------------------------------------------------------------------
  // Verbs: toys in the scenery a theme registers with ctx.verbs (pop: ambient bubbles, the same as
  // ctx.addPoppable; draw: a surface to draw on; launch: open sky; spin: a floating object the runtime
  // turns). The input is the runtime's, on every device: mouse and
  // touch here, webcam wrists in the frame loop, VR rays below. Menu targets always win, and the
  // menu band (every shown target plus a wrist radius) never reaches a verb. The theme only draws
  // the result (onPop, onStroke, onLaunch) or supplies the shape (spin).
  // -------------------------------------------------------------------------
  const popO = new pc.Vec3(), popD = new pc.Vec3();
  /** The camera ray through a canvas point (CSS px). @param {number} x @param {number} y */
  function screenRay(x, y) {
    popO.copy(cam.getPosition());
    camera.screenToWorld(x, y, 1, popD);
    popD.sub(popO).normalize();
    return [popO, popD];
  }
  /** @param {{left: number, right: number, top: number, bottom: number}} r @param {number} x @param {number} y @param {number} pad */
  const inRect = (r, x, y, pad) => x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
  /** Whether a canvas point (CSS px) is on a selectable menu target: then it selects, not pops. @param {number} x @param {number} y */
  const onTarget = (x, y) => Object.values(hands.targetsOnScreen()).some((r) => inRect(r, x, y, 0));
  /** Whether a point (hands.js pixels) is inside the menu band: on or within a wrist radius of a shown target. @param {number} x @param {number} y */
  const inBand = (x, y) => Object.values(hands.targetsOnScreen()).some((r) => inRect(r, x, y, WRIST_DIAMETER / 2));
  /**
   * A verb pointer at a canvas point (CSS px): mouse, touch or a webcam wrist.
   * @param {number} x @param {number} y @returns {import("./verbs.js").VerbPointer}
   */
  function screenPointer(x, y) {
    const [o, d] = screenRay(x, y);
    return { x, y, o: o.clone(), d: d.clone(), onTarget: onTarget(x, y), inBand: inBand(x, y) };
  }
  /** @param {PointerEvent | MouseEvent} e */
  const canvasPoint = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const flatInput = () => !destroyed && !xr?.active && screen.id !== "hidden";
  // a click or tap pops what is under it, else launches on open sky (a menu target under it selects instead)
  const onVerbClick = (/** @type {MouseEvent} */ e) => {
    if (!flatInput()) return;
    const { x, y } = canvasPoint(e);
    verbs.click(screenPointer(x, y));
  };
  // mouse press and drag, or touch and drag, draws on a draw surface or grabs and flicks a spinnable
  const onVerbDown = (/** @type {PointerEvent} */ e) => {
    if (!flatInput() || (e.pointerType === "mouse" && e.button !== 0)) return;
    const { x, y } = canvasPoint(e);
    verbs.press("p" + e.pointerId, { ...screenPointer(x, y), inBand: false, t: e.timeStamp });
  };
  const onVerbMove = (/** @type {PointerEvent} */ e) => {
    const id = "p" + e.pointerId;
    if (!verbs.pressed(id)) return;
    if (!flatInput()) { verbs.release(id); return; }
    const { x, y } = canvasPoint(e);
    // event times: Chromium hands pointer moves over once per frame, so the flick speed uses
    // when each move happened, not when it arrived
    verbs.move(id, { ...screenPointer(x, y), inBand: false, t: e.timeStamp });
  };
  const onVerbUp = (/** @type {PointerEvent} */ e) => verbs.release("p" + e.pointerId, e.timeStamp);
  canvas.addEventListener("click", onVerbClick);
  canvas.addEventListener("pointerdown", onVerbDown);
  canvas.addEventListener("pointermove", onVerbMove);
  window.addEventListener("pointerup", onVerbUp);
  window.addEventListener("pointercancel", onVerbUp);

  // -------------------------------------------------------------------------
  // Targets and screen state
  // -------------------------------------------------------------------------
  /**
   * @typedef {Object} Target
   * @property {string} name
   * @property {MenuTargetRole} role
   * @property {number} index
   * @property {import("playcanvas").Entity} root
   * @property {import("playcanvas").Vec3} base
   * @property {number} px
   * @property {boolean} visible
   * @property {number} show
   * @property {boolean} enabled
   * @property {boolean} live
   * @property {boolean} hover
   * @property {number} hoverAmt
   * @property {number} arm
   * @property {number} armSm
   * @property {number} progress
   * @property {number} head
   * @property {number} band
   * @property {number} flash
   * @property {number} dipT
   * @property {boolean} beat
   * @property {{phase: "out" | "in", k: number} | null} swap
   * @property {"home" | "center" | null} at
   * @property {unknown} content
   * @property {Record<string, unknown>} view
   * @property {number} show0 runtime: show value at the last screen change
   * @property {{t0: number, dur: number, from: number, to: number, ease: (k: number) => number}[]} segs runtime: show timeline
   * @property {string | null} key runtime: content key on the current screen
   * @property {{from: import("playcanvas").Vec3, to: import("playcanvas").Vec3, t0: number, dur: number} | null} glide runtime: hero glide
   * @property {boolean} blocked runtime: rose under a resting wrist; must be left once
   * @property {number} flashRaw runtime: decaying selection flash
   * @property {{disabled?: boolean}} handle runtime: hands.js target
   * @property {import("playcanvas").Entity} hit runtime: flat hit plane
   * @property {Record<"home" | "center", import("playcanvas").Vec3>} spots runtime: hero positions
   */
  /** @param {string} name @param {MenuTargetRole} role @param {number} index @returns {Target} */
  const makeTarget = (name, role, index) => /** @type {Target} */ ({
    name, role, index, root: entity(name), base: new pc.Vec3(), px: 1, visible: false, show: 0, enabled: true, live: false,
    hover: false, hoverAmt: 0, arm: 0, armSm: 0, progress: 0, head: 0, band: 1, flash: 0, dipT: -1, beat: false,
    swap: null, at: role === "hero" ? "home" : null, content: null, view: {},
    show0: 0, segs: [], key: null, glide: null, blocked: false, flashRaw: 0
  });

  // Rotate the design frame, never the tracked head or gameplay rig. The kit, cursor,
  // inverse projection and control-plane intersections all share these mutable axes.
  /** @param {number} yaw */
  function setPanelYaw(yaw) {
    panelYaw = yaw;
    CAM_ROT.setFromEulerAngles(PITCH, yaw, 0);
    CAM_ROT_INV.copy(CAM_ROT).invert();
    CAM_ROT.transformVector(new pc.Vec3(0, 0, -1), FWD);
  }
  if (hudYaw) app.on('update', () => {
    const yaw = xr?.active ? hudYaw() : 0;
    if (yaw !== panelYaw) setPanelYaw(yaw);
  });
  const hands = createHands(pc, app, cam, {
    project: (p, out) => (xr?.active ? designProject(p, out) : camera.worldToScreen(p, out))
  });
  /** @type {({x: number, y: number} | null)[]} */
  let wrists = [null, null];
  let selectorsVisible = true;
  const wristLayers = new WeakMap();
  /** @type {string | null} */
  let armingName = null;
  hands.onState((s) => { wrists = s.wrists; armingName = s.arming?.target?.name ?? null; });
  let lastClick = -1e9;
  const onClickCapture = () => { lastClick = performance.now(); };
  window.addEventListener("click", onClickCapture, true);   // runs before hands.js's own click handler

  /** @type {Target} */ let hero;
  /** @type {Target[]} */ let recs = [];
  /** @type {Target[]} */ let bubbles = [];
  /** @type {Target} */ let library;
  /** @type {Target} */ let more;
  /** @type {Target} */ let back;
  /** @type {Target} */ let play;
  /** @type {Target[]} */ let objs = [];
  /** @typedef {{key: string, disc?: unknown, info: unknown, playCue?: unknown, bubbles: unknown[], play?: unknown, more?: boolean, items?: readonly unknown[]}} ScreenContent */
  /** @type {ScreenContent[]} */
  let PL = [];                   // playlist content: [hero, rec-1, rec-2, rec-3]
  /** @type {Record<string, ScreenContent>} */
  const PLACE = {};              // place screens: library, more and the host's (setPlace)
  /** @type {Record<string, unknown>} */
  const TEX = {};

  /** @typedef {{id: string} | {id: "preview", index: number}} MenuScreen  boot, home, hidden, preview or a PLACE id */
  let busyUntil = 0;             // no selection while objects are moving
  let beatT = -1;                // hero only: the "keep holding" lap before it moves
  let playT = -1;                // Play confirmation
  let playCount = 0;
  /** @type {{tex: unknown, t0: number, swapped: boolean} | null} */
  let heroSwap = null;           // the hero's content leaves and comes back with new content
  /** @type {{t: number, fn: () => void}[]} */
  const calls = [];
  /**
   * Extra targets added by the host (for example a theme picker); see addTarget.
   * @typedef {{name: string, hover: boolean, arm: number, live: boolean, blocked: boolean, disabled: boolean}} ExtraTarget
   */
  /** @type {ExtraTarget[]} */
  const extras = [];
  /** @type {(() => void)[]} */
  const onDestroy = [];
  /** @param {number} t @param {() => void} fn */
  const callAt = (t, fn) => calls.push({ t, fn });
  const busy = () => ctx.time < busyUntil || beatT >= 0;
  /** Nothing moves or confirms: a screen change, glide, reward beat, Play confirmation or hero swap. */
  const settled = () => !busy() && playT < 0 && !heroSwap && !objs.some((o) => o.glide);
  /** @type {(() => void)[]} */
  let settleWaiters = [];
  /** Resolves on the first frame the menu is settled (see settled). @returns {Promise<void>} */
  const whenSettled = () => new Promise((ok) => { settleWaiters.push(ok); });
  /** Textures replaced by setPlace/setContent; destroyed once no target shows them. @type {unknown[]} */
  let retired = [];
  /** @param {unknown} t */
  const retire = (t) => { if (t) retired.push(t); };

  /** Show value 0 (hidden) .. 1 (shown) from the target's timeline segments. @param {Target} o */
  function showAt(o) {
    let v = o.show0;
    for (const s of o.segs) { if (ctx.time < s.t0) break; v = lerp(s.from, s.to, s.ease(clamp01((ctx.time - s.t0) / s.dur))); }
    return v;
  }
  /** @param {Target} o @param {unknown} tex */
  function setContent(o, tex) { o.content = tex; theme.targets[o.role].setContent(ctx, o, tex); }

  /**
   * What each target should be on a screen: visible, a content key, its texture and (hero) where.
   * @param {MenuScreen} s
   */
  function want(s) {
    /** @type {Map<Target, {visible: boolean, key?: string, at?: "home" | "center", tex?: unknown}>} */
    const m = new Map();
    if (!stockUi) return m; // Host-owned screens never mount or revive stock menu targets.
    /** @param {Target} o @param {{key: string, at?: "home" | "center", tex: unknown}} n */
    const set = (o, n) => m.set(o, { visible: true, ...n });
    if (s.id === "hidden") return m;     // setHidden(true): every target sinks away, the world stays
    if (s.id === "home") {
      set(hero, { key: PL[0].key, at: "home", tex: TEX.heroHome });   // the same key as preview 0, so the hero glides
      recs.forEach((r, i) => set(r, { key: PL[i + 1].key, tex: PL[i + 1].disc }));
      set(library, { key: "library", tex: TEX.library });
      set(more, { key: "more", tex: TEX.more });
    } else {
      const preview = s.id === "preview" && "index" in s;
      const c = preview ? PL[s.index] : PLACE[s.id];
      set(hero, { key: c.key, at: "center", tex: c.info });
      // a place shows only as many song items as it has; a preview keeps all four
      bubbles.forEach((b, i) => { if (preview || i < c.bubbles.length) set(b, { key: c.key + ":" + i, tex: c.bubbles[i] }); });
      set(back, { key: "back", tex: TEX.back });
      if (preview) set(play, { key: "play:" + c.key, tex: c.play });
      if (c.more) set(more, { key: "more", tex: TEX.more });
    }
    return m;
  }

  /**
   * Changes screen with the theme's one show/hide motion: what leaves hides, what arrives
   * shows. The hero glides instead when it keeps its playlist (home <-> hero preview).
   * @param {MenuScreen} next
   */
  function goTo(next) {
    const M = theme.motion;
    const time = ctx.time;
    const w = want(next);
    let hides = 0;
    /** @type {[Target, {visible: boolean, key?: string, at?: "home" | "center", tex?: unknown}, boolean, boolean][]} */
    const plans = [];
    for (const o of objs) {
      o.show0 = showAt(o); o.segs = [];
      const n = w.get(o) ?? { visible: false };
      const glide = o.role === "hero" && o.visible && n.visible && n.key === o.key && n.at !== o.at;
      const change = o.visible && n.visible && !glide && (n.key !== o.key || Boolean(n.at && n.at !== o.at));
      if (o.visible && (!n.visible || change)) o.segs.push({ t0: time + M.hideStagger * hides++, dur: M.hide.duration, from: 1, to: 0, ease: M.hide.ease });
      plans.push([o, n, glide, change]);
    }
    let showStart = time + (hides ? M.showDelay : SETTLE);
    if (plans.some(([, , glide]) => glide)) showStart = Math.max(showStart, time + M.glide.delay + M.glide.duration * GLIDE_RISE);
    let shows = 0, end = time + (hides ? M.showDelay : 0);
    for (const [o, n, glide, change] of plans) {
      if (glide && n.at) {
        o.glide = { from: o.base.clone(), to: o.spots[n.at].clone(), t0: time + M.glide.delay, dur: M.glide.duration };
        if (n.tex !== o.content) heroSwap = { tex: n.tex, t0: time + GLIDE_SWAP, swapped: false };
        end = Math.max(end, time + M.glide.delay + M.glide.duration + 0.02);
      } else if (n.visible && (!o.visible || change)) {
        const t0 = showStart + M.showStagger * shows++;
        const at = n.at;
        callAt(t0, () => { setContent(o, n.tex); if (at) o.base.copy(o.spots[at]); });
        o.segs.push({ t0, dur: M.show.duration, from: 0, to: 1, ease: M.show.ease });
        end = Math.max(end, t0 + M.show.duration);
      }
      o.visible = n.visible;
      o.key = n.key ?? null;
      if (n.at) o.at = n.at;
    }
    busyUntil = end + SETTLE;
    screen = next;
  }

  /** @param {Target} o @param {'dwell'|'ray'|'click'} [input] */
  function select(o, input = 'dwell') {
    if (!o.live || playT >= 0) return;
    // A target that rose under resting wrists must be left once before the two-wrist hold can fire it.
    if (o.blocked && input !== 'ray' && performance.now() - lastClick > 80) return;
    theme.targets[o.role].select?.(ctx, o);
    if (o === hero) { beatT = 0; return; }
    const ri = recs.indexOf(o);
    if (ri >= 0) { goTo({ id: "preview", index: ri + 1 }); return; }
    if (o === library) { goTo({ id: "library" }); return; }
    if (o === more) { goTo({ id: "more" }); return; }
    if (o === back) { goTo({ id: "home" }); return; }
    if (o === play && screen.id === "preview" && "index" in screen) {
      playT = 0; o.dipT = 0; o.flashRaw = 1; playCount++;
      heroSwap = { tex: PL[screen.index].playCue, t0: ctx.time, swapped: false };
      if (onPlay) {
        const index = screen.index, inXr = Boolean(xr?.active);
        const item = { index, playlist: index === 0 ? content.playlistOfTheDay : content.recommended[index - 1], name: lists[index].name, xr: inXr };
        if (inXr && xr) xr.runAfterSelect(() => onPlay(item)); else onPlay(item);
      }
      return;
    }
    // song items: they dip and flash; the host decides what they do (onItem)
    o.dipT = 0; o.flashRaw = 1;
    const bi = bubbles.indexOf(o);
    if (bi >= 0 && onItem) {
      const inXr = Boolean(xr?.active);
      const data = "index" in screen ? (lists[screen.index]?.songs[bi]?.map ?? null) : (PLACE[screen.id]?.items?.[bi] ?? null);
      const item = { screen: screen.id, index: bi, key: o.key ?? "", data, xr: inXr };
      if (inXr && xr) xr.runAfterSelect(() => onItem(item)); else onItem(item);
    }
  }

  // -------------------------------------------------------------------------
  // Frame loop
  // -------------------------------------------------------------------------
  let world = createThemeWorld(pc, ctx);
  let last = performance.now() / 1000;
  /** @type {import("playcanvas").Entity | null} */
  let sky = null;
  /** @type {{entity: import("playcanvas").Entity, rim: number}[]} */
  let marks = [];

  /** @type {ReturnType<typeof createXrBeam>[]} */
  const beams = [];
  let beamCount = 0;
  app.on("update", () => {
    if (destroyed) return;
    beamCount = 0;
    if (loadingTheme || changingTheme || ctx.readyAt < 0) {
      for (const beam of beams) beam.entity.enabled = false;
    }
    const now = performance.now() / 1000;
    const elapsed = now - last; last = now;
    const dt = Math.min(0.1, elapsed); // Keep physics and smoothing bounded, not animation deadlines.
    ctx.time += elapsed;
    const time = ctx.time;
    ctx.headPosition.copy(cam.getPosition());
    sky?.setPosition(ctx.headPosition);
    if (loadingTheme) return;
    if (changingTheme) { xr?.update(); return; }
    if (sky) theme.environment.update?.(world.context, dt);     // after environment.build
    if (ctx.readyAt < 0) { theme.update(world.context, dt, false); return; }
    if (screen.id === "hidden") hands.setRay(null); else xr?.update(dt);

    for (let i = calls.length - 1; i >= 0; i--) if (time >= calls[i].t) { calls[i].fn(); calls.splice(i, 1); }

    // hero reward beat, then the hero glides to the centre
    if (beatT >= 0) {
      beatT += elapsed;
      if (beatT >= BEAT) { beatT = -1; goTo({ id: "preview", index: 0 }); }
    }
    if (playT >= 0) {
      playT += elapsed;
      if (screen.id === "hidden") playT = -1;
      if (playT > PLAY_RETURN && playT - elapsed <= PLAY_RETURN && screen.id === "preview") heroSwap = { tex: PL[screen.index].info, t0: time, swapped: false };
      if (playT > PLAY_END) playT = -1;
    }
    const moving = busy();
    if (!moving && retired.length) {
      // replaced content textures, once no shown target uses them (every pending show has run by
      // now, and a hidden target gets fresh content before it shows again)
      retired = retired.filter((t) => {
        if (objs.some((o) => o.content === t && (o.visible || o.show > 0.002)) || heroSwap?.tex === t) return true;
        /** @type {{destroy: () => void}} */ (t).destroy();
        return false;
      });
    }

    for (const o of objs) {
      const s = showAt(o);
      o.show = s;
      o.enabled = s > 0.002 || o.visible;
      o.root.enabled = o.enabled;
      // Hit planes exist once a target is mostly shown; it accepts a hold only when shown and still.
      o.handle.disabled = !(o.visible && s > 0.9);
      const live = !o.handle.disabled && !moving;
      if (live && !o.live) o.blocked = o.hover;        // rose under a resting wrist: must be left once
      o.live = live;
      if (!live) o.arm = 0;

      if (o.glide) {
        const k = easeInOut((time - o.glide.t0) / o.glide.dur);
        o.base.lerp(o.glide.from, o.glide.to, k);
        if (k >= 1) o.glide = null;
      }
      const glide = o.glide;
      o.beat = o === hero && (beatT >= 0 || Boolean(glide && screen.id === "preview"));
      o.hoverAmt += ((o.hover && o.live ? 1 : 0) - o.hoverAmt) * Math.min(1, dt * 10);
      o.armSm += ((o.beat ? 1 : o.arm) - o.armSm) * Math.min(1, dt * 9);
      o.flashRaw = Math.max(0, o.flashRaw - dt * 2.5);
      if (o.dipT >= 0) o.dipT += elapsed;

      // progress shown on the target, the lap head, and the band strength
      let prog = o.arm, head = 0, band = 1;
      if (o === hero && beatT >= 0) { prog = 1; head = clamp01(beatT / BEAT); }
      else if (o === hero && o.beat && glide) band = 1 - easeInOut((time - glide.t0) / GLIDE_BAND_FADE);
      else if (o === hero && playT >= 0) { prog = 1; band = 1 - easeInOut((playT - 1.0) / 0.5); head = playT < 0.5 ? playT / 0.5 : 0; }
      if (band <= 0) prog = 0;
      o.progress = prog; o.head = head; o.band = Math.max(band, 0);
      o.flash = o.flashRaw + (o === hero && playT >= 0 ? Math.max(0, 1 - playT * 3) * 0.6 : 0);

    }

    // A host-owned UI has no stock hero to draw, animate or restore.
    if (stockUi) {
      if (screen.id === "home" && !heroSwap && !moving) {
        const cue = hero.arm >= KEEP_HOLDING ? TEX.heroCue : TEX.heroHome;
        if (hero.content !== cue) setContent(hero, cue);
      }
      if (beatT >= 0 && hero.content !== TEX.heroCue && !heroSwap) setContent(hero, TEX.heroCue);
      hero.swap = null;
      if (heroSwap && time >= heroSwap.t0) {
        const t = time - heroSwap.t0, { out, in: back_ } = theme.motion.swap;
        if (t < out) hero.swap = { phase: "out", k: t / out };
        else {
          if (!heroSwap.swapped) { heroSwap.swapped = true; setContent(hero, heroSwap.tex); }
          if (t >= out + back_) heroSwap = null;
          else hero.swap = { phase: "in", k: (t - out) / back_ };
        }
      }
    }

    for (const o of objs) {
      theme.targets[o.role].update(ctx, o, dt);
      if (o.dipT > DIP_END) o.dipT = -1;
    }

    for (const x of extras) {
      if (!moving && !x.live) x.blocked = x.hover;         // became live under a resting wrist: must be left once
      x.live = !moving;
      if (!x.live) x.arm = 0;
    }

    theme.update(world.context, dt, true);
    if (settleWaiters.length && settled()) { const w = settleWaiters; settleWaiters = []; for (const ok of w) ok(); }
    placeWrists(dt);
    // webcam wrists pop bubbles they pass over (the mouse pops with a click instead), and draw and launch
    if (hands.tracking && !xr?.active && screen.id !== "hidden") {
      for (const w of wrists) if (w && !onTarget(w.x, w.y)) { const [o, d] = screenRay(w.x, w.y); verbs.popAlong(o, d); }
      verbs.wrists(wrists.map((w) => (w ? screenPointer(w.x, w.y) : null)));
    } else verbs.wrists(null);
    if (!verbs.active) verbs.stopAll();
    updateVrStrokes();
    verbs.update(dt);          // spinnables turn (inertia keeps running, slowing with friction)
    updateExitVr();
  });

  const rayTmp = new pc.Vec3(), fwd = new pc.Vec3();
  /**
   * Wrist markers. hands.js reports wrists in canvas CSS pixels; the camera's own screenToWorld
   * works in the same CSS pixels (it reads device.clientRect), so each marker's centre lands
   * exactly on its wrist at any aspect ratio and any devicePixelRatio. The marker is scaled so
   * its theme-declared rim is the wrist's real hit disc (WRIST_DIAMETER CSS px).
   * @param {number} dt
   */
  function placeWrists(dt) {
    if (!selectorsVisible || screen.id === "hidden") {
      for (const mk of marks) mk.entity.enabled = false;
      for (const beam of beams) beam.entity.enabled = false;
      return;
    }
    // Public kits own dynamic panel layers, which may follow standard UI.
    // Reuse the actual camera-visible target painter domain, including after a
    // kit replacement. Layer IDs and target draw orders are not fixed constants.
    const targetRenders = hands.targets.flatMap(target => target.entity.findComponents("render"));
    const targetLayers = new Set(targetRenders.flatMap(render => render.layers));
    const panelLayer = app.scene.layers.layerList.filter(layer => camera.layers.includes(layer.id) && targetLayers.has(layer.id)).at(-1);
    const cursorLayer = panelLayer?.id ?? worldLayer.id;
    const cursorOrder = Math.max(1000, ...targetRenders.filter(render => render.layers.includes(cursorLayer))
      .flatMap(render => render.meshInstances.map(mi => mi.drawOrder + 1)));
    const painter = `${cursorLayer}:${cursorOrder}`;
    for (let i = beamCount; i < beams.length; i++) beams[i].entity.enabled = false;
    // The kit assigns consecutive integer orders. Fit both rays in the gap below help.
    const ceiling = beamCount ? xrBeamCeiling?.(cursorLayer) : undefined;
    const beamOrder = ceiling == null ? cursorOrder : Math.min(cursorOrder, ceiling - 0.5);
    for (let i = 0; i < beamCount; i++) {
      const render = beams[i].entity.render;
      if (render.layers[0] !== cursorLayer) render.layers = [cursorLayer];
      render.meshInstances[0].drawOrder = beamOrder;
    }
    for (const mk of marks) if (wristLayers.get(mk) !== painter) {
      for (const render of mk.entity.findComponents("render")) {
        render.layers = [cursorLayer];
        for (const mi of render.meshInstances) { mi.material.depthTest = false; mi.material.depthWrite = false; mi.drawOrder = cursorOrder; }
      }
      wristLayers.set(mk, painter);
    }
    if (xr?.active) { placeRayCursor(dt); return; }
    const ch = device.clientRect.height || DH;
    cam.getWorldTransform().getZ(fwd).mulScalar(-1);                    // camera forward
    const tanNow = Math.tan(camera.fov / 2 * DEG);                       // follows fitView on narrow screens
    wrists.forEach((w, i) => {
      const mk = marks[i];
      if (!w) { mk.entity.enabled = false; return; }
      mk.entity.enabled = true;
      camera.screenToWorld(w.x, w.y, 1, rayTmp);
      const dir = new pc.Vec3().sub2(rayTmp, CAM_POS).normalize();
      const dist = WRIST_DEPTH / dir.dot(fwd);                           // constant camera depth -> constant size
      const size = (WRIST_DIAMETER / mk.rim) * 2 * WRIST_DEPTH * tanNow / ch;
      mk.entity.setPosition(CAM_POS.x + dir.x * dist, CAM_POS.y + dir.y * dist, CAM_POS.z + dir.z * dist);
      mk.entity.setRotation(CAM_ROT);
      mk.entity.setLocalScale(size, size, 1);
      theme.wrist.update(world.foreground, mk, { active: Boolean(armingName), x: w.x, y: w.y, dir, forward: fwd, dt, xr: false });
    });
  }

  /**
   * VR: wrist marker 0 is the cursor where the active controller or hand ray meets the menu, at that
   * target's depth, sized so its rim is the ray's hit disc (WRIST_DIAMETER design px). Marker 1 is hidden.
   * @param {number} dt
   */
  function placeRayCursor(dt) {
    const hit = xr?.hit;
    marks[1].entity.enabled = false;
    const mk = marks[0];
    if (!hit || !wrists[0]) { mk.entity.enabled = false; return; }
    mk.entity.enabled = true;
    const size = (WRIST_DIAMETER / mk.rim) * pxAt(hit.depth);
    mk.entity.setPosition(hit.point);
    mk.entity.setRotation(CAM_ROT);
    mk.entity.setLocalScale(size, size, 1);
    const dir = new pc.Vec3().sub2(hit.point, CAM_POS).normalize();
    theme.wrist.update(world.foreground, mk, { active: Boolean(armingName), x: hit.x, y: hit.y, dir, forward: FWD, dt, xr: true });
  }

  // -------------------------------------------------------------------------
  // WebXR at true scale: the athlete stands on the ground/water plane (y = 0) facing north, the
  // head at its real height ("local-floor"; or the design eye with "local"). Controller and hand
  // rays become one more pointer for hands.js (see xr.js).
  // -------------------------------------------------------------------------
  /** @type {number[]} */
  const targetDepths = [];
  const rayO = new pc.Vec3(), rayP = new pc.Vec3(), rayS = new pc.Vec3(), rayN = new pc.Vec3();
  /**
   * Where a world ray meets the menu: the nearest target whose plane (at its own camera depth,
   * facing the design camera) it crosses inside the target's hit rectangle plus the wrist radius;
   * else the median target plane. Returns the point and its design-frame position.
   * @param {import("playcanvas").Vec3} o @param {import("playcanvas").Vec3} d
   */
  function rayToDesign(o, d) {
    const dn = d.dot(FWD);
    if (dn <= 1e-4) return null;
    const o0 = rayO.sub2(o, CAM_POS).dot(FWD);
    const rects = hands.targetsOnScreen();
    const r = WRIST_DIAMETER / 2;
    /** @type {{t: number, depth: number} | null} */
    let best = null;
    for (const t of hands.targets) {
      const rect = rects[t.name];
      if (t.disabled || !rect) continue;
      const depth = rayP.sub2(t.entity.getPosition(), CAM_POS).dot(FWD);
      // Cross the target's own face plane: a tilted world-space part (the VR keyboard) is not
      // on a camera-facing plane, and that approximation picks a neighbouring key.
      let k = (depth - o0) / dn;
      if (t.entity.getWorldTransform && !t.entity.getRotation?.().equals?.(CAM_ROT)) {
        t.entity.getWorldTransform().getZ(rayN).normalize();
        const nd = d.dot(rayN);
        if (Math.abs(nd) > 1e-4) k = rayS.sub2(t.entity.getPosition(), o).dot(rayN) / nd;
      }
      if (k <= 0) continue;
      rayP.copy(d).mulScalar(k).add(o);
      designProject(rayP, rayS);
      if (rayS.x >= rect.left - r && rayS.x <= rect.right + r && rayS.y >= rect.top - r && rayS.y <= rect.bottom + r && (!best || k < best.t)) best = { t: k, depth };
    }
    const depth = best ? best.depth : (targetDepths[targetDepths.length >> 1] ?? MENU_DIST);
    const k = best ? best.t : (depth - o0) / dn;
    if (k <= 0) return null;
    const point = new pc.Vec3().copy(d).mulScalar(k).add(o);
    designProject(point, rayS);
    return { point, x: rayS.x, y: rayS.y, depth, overControl: Boolean(best) && !changingTheme && !busy() };
  }
  // On the cream New Year's panels, use the selected ink and slate instead of white.
  const goldRay = new pc.Color(137 / 255, 97 / 255, 0);
  const slateRay = new pc.Color(52 / 255, 69 / 255, 101 / 255);
  xr = createXr({
    pc, app, cam, rig, hands, rayToDesign, equipmentRayOrigin, onEntry: onXrEntry, onRecentre: onXrRecentre,
    drawRay(origin, point, color, active, source) {
      if (theme.id === 'new-years' && source.squeezing && verbs.drawing(squeezeIds.get(source))) return;
      if (!selectorsVisible || screen.id === 'hidden' || showXrBeam?.() === false) return;
      const beam = beams[beamCount++] ??= createXrBeam(pc, app);
      const ink = theme.id === 'new-years' ? (active ? goldRay : slateRay) : color;
      ink.a = color.a;
      beam.show(ctx.headPosition, origin, point, ink);
    },
    prepare: () => prewarmMenuXrParticipants({ pc, app, camera, roots: [exitVr, ...marks.map((mk) => mk.entity)],
      beam: beams[0] ??= createXrBeam(pc, app) }),
    onStart: (/** @type {string} */ space) => {
      // local-floor: the reference space origin is the real floor under the head, so the rig stands
      // on y = 0 and the head is at its real height. local: the origin is the head itself, so the
      // rig sits at the design eye (a standing 1.6 m athlete).
      rig.setPosition(space === pc.XRSPACE_LOCALFLOOR ? new pc.Vec3(CAM_POS.x, 0, CAM_POS.z) : CAM_POS);
      ctx.xr = true;
    },
    onEnd: (/** @type {boolean} */ restoreFlat) => {
      ctx.xr = false;
      setPanelYaw(0);                    // before listeners rebuild the page: flat parts keep the place they are built at
      if (!restoreFlat) return;          // the host took over (end({ restoreFlat: false }))
      rig.setPosition(CAM_POS);
      cam.setLocalPosition(0, 0, 0);
      cam.setLocalEulerAngles(PITCH, 0, 0);
      fitView();
    }
  });

  /**
   * A verb pointer for a VR ray: its position on the design frame (where it meets the menu) decides
   * the menu band; a ray on a hovered target, or nowhere near the menu, is judged the same way.
   * @param {import("playcanvas").Vec3} o @param {import("playcanvas").Vec3} d @returns {import("./verbs.js").VerbPointer}
   */
  function rayPointer(o, d) {
    const menu = rayToDesign(o, d);
    const hovered = hands.targets.some((t) => t.hovered && !t.disabled);
    return { x: menu?.x ?? -1e5, y: menu?.y ?? -1e5, o: o.clone(), d: d.clone(), onTarget: Boolean(menu) && hovered, inBand: Boolean(menu) && inBand(menu.x, menu.y) };
  }
  // A press uses the nearest verb along the ray (a bubble pops, a draw surface starts a stroke, open
  // sky launches) unless a hovered menu target is nearer: then it selects. Open sky is infinitely
  // far, so a hovered target always wins over it.
  xr.onPress((o, d, source) => {
    if (destroyed || changingTheme || !xr.active || screen.id === "hidden") return;
    const t = verbs.nearestOnRay(o, d);
    const target = rayToDesign(xr.menuOrigin(source, o), d);
    // An empty fallback design plane is not UI. Test the current ray's actual menu band,
    // not a previous frame's hover, before consuming a finite draw hit or open sky.
    if (target?.overControl && inBand(target.x, target.y) && (t === null || target.point.distance(o) <= t)) {
      // This is the actual native selectstart, not a synthesized pointer click.
      hands.setRay({ x: target.x, y: target.y, pressed: true }, true);
      return;
    }
    if (t === null) return;
    if (verbs.popAlong(o, d)) return;
    verbs.press(source, { ...rayPointer(o, d), onTarget: false }, { launch: true });
    if (verbs.pressed(source)) vrPresses.set(source, { source, squeeze: false });
  });
  // A squeeze uses this controller's actual beam. Scroll grips are captured in xr.js.
  /** @param {unknown} source @param {import('playcanvas').Vec3} o @param {import('playcanvas').Vec3} d */
  function gripPointer(source, o, d) {
    const origin = xr.menuOrigin(source, o);
    const menu = rayToDesign(origin, d);
    // Use the native grip, never the equipment or UI ray tip, for the handheld stick.
    const controller = /** @type {import('playcanvas').XrInputSource} */ (source);
    const grip = theme.id === 'new-years' ? (controller.getPosition() ?? o) : undefined;
    return { x: menu?.x ?? 0, y: menu?.y ?? 0, o, d, onTarget: Boolean(menu?.overControl),
      inBand: Boolean(menu && inBand(menu.x, menu.y)), grip,
      endpoint: grip ? d.clone().mulScalar(.36).add(grip) : xr.beamTip(origin, d).clone() };
  }
  /** @type {Map<unknown, {source: unknown, squeeze: true}>} */
  const squeezeIds = new Map();      // source -> its grab's press id (a source can hold trigger and squeeze at once)
  xr.onSqueeze((o, d, source) => {
    if (!xr.active || !verbs.active) return;
    const id = squeezeIds.get(source) ?? { source, squeeze: /** @type {const} */ (true) };
    squeezeIds.set(source, id);
    if (verbs.grab(id, gripPointer(source, o, d))) vrPresses.set(id, id);
  });
  /** @type {Map<unknown, {source: unknown, squeeze: boolean}>} press id -> its source, and whether squeeze holds it */
  const vrPresses = new Map();
  /** Each frame: a held trigger, pinch or squeeze draws or spins along its ray; letting go (or leaving VR) ends it. */
  function updateVrStrokes() {
    for (const [id, { source, squeeze }] of vrPresses) {
      const ray = xr?.ray(source);
      if (!verbs.pressed(id)) vrPresses.delete(id);
      else if (!ray || !(squeeze ? ray.squeezing : ray.selecting)) { verbs.release(id); vrPresses.delete(id); }
      else verbs.move(id, squeeze ? gripPointer(source, ray.o, ray.d) : rayPointer(ray.o, ray.d));
    }
  }

  // -------------------------------------------------------------------------
  // "Exit VR": a world-space control every theme gets, shown only in VR. It sits just below the
  // design frame (look down a little), centred, clear of every theme's targets, and leaves VR on
  // the same hold rule as the menu (aim and hold the trigger or pinch).
  // -------------------------------------------------------------------------
  const EXIT_VR = { x: DW / 2, y: DH + 110, w: 340, h: 120, depth: 1.5 };
  const exitVr = entity("exit-vr");
  {
    const c = document.createElement("canvas");
    c.width = 520; c.height = 192;
    const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
    const r = 96;
    g.beginPath(); g.roundRect(4, 4, 512, 184, r - 4);
    g.fillStyle = "rgba(255,255,255,0.92)"; g.fill();
    g.lineWidth = 6; g.strokeStyle = "#0B4566"; g.stroke();
    g.fillStyle = "#0B4566"; g.font = "700 68px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("Exit VR", 260, 100);
    const m = new pc.StandardMaterial();
    m.useLighting = false; m.useSkybox = false; m.useFog = false; m.useTonemap = false;
    m.emissive = new pc.Color(1, 1, 1); m.emissiveMap = texture(c, { mips: false });
    m.diffuse = new pc.Color(0, 0, 0); m.opacityMap = m.emissiveMap; m.opacityMapChannel = "a";
    m.blendType = pc.BLEND_NORMAL; m.depthWrite = false; m.cull = pc.CULLFACE_NONE;
    m.update();
    const vis = entity("exit-vr-visual", exitVr);
    addRender(vis, QUAD, m, 190);
    const px = pxAt(EXIT_VR.depth);
    exitVr.setPosition(worldAt(EXIT_VR.x, EXIT_VR.y, EXIT_VR.depth));
    exitVr.setRotation(CAM_ROT);
    exitVr.setLocalScale(EXIT_VR.w * px, EXIT_VR.h * px, 1);
  }
  exitVr.enabled = false;
  const exitVrState = { hover: false, arm: 0 };
  const exitVrTarget = hands.register("exit-vr", exitVr, {
    onHover: (/** @type {boolean} */ on) => { exitVrState.hover = on; },
    onArm: (/** @type {number} */ p) => { exitVrState.arm = p; },
    onSelect: () => { if (xr?.active) xr.exit().catch(() => {}); }
  });
  exitVrTarget.disabled = true;
  function updateExitVr() {
    const on = stockUi && Boolean(xr?.active) && screen.id !== "hidden";
    exitVr.enabled = on;
    exitVrTarget.disabled = !on;
    if (on) { const k = 1 + 0.06 * (exitVrState.hover ? 1 : 0) + 0.08 * exitVrState.arm; exitVr.children[0].setLocalScale(k, -k, 1); }   // -y: the shared quad's v runs top-down for canvas art
  }

  // -------------------------------------------------------------------------
  // Boot
  // -------------------------------------------------------------------------
  app.start();
  if (SOFTWARE) {
    const FRAME_MS = 1000 / 20;
    let lastR = -1e9;
    app.autoRender = false;
    app.on("update", () => {
      const n = performance.now();
      if (n - lastR >= FRAME_MS) { lastR = n; app.renderNextFrame = true; }
    });
  }
  /** @param {number} n @returns {Promise<void>} */
  const frames = (n) => new Promise((ok) => { const step = () => { app.renderNextFrame = true; if (--n <= 0) ok(); else requestAnimationFrame(step); }; requestAnimationFrame(step); });

  /** Loads a playlist list's covers. @param {import("./content.js").MenuPlaylist[]} ls */
  const loadCovers = (ls) => Promise.all([
    Promise.all(ls.map((p) => Promise.all(p.artUrls.map(loadImage)))),
    Promise.all(ls.map((p) => Promise.all(p.songs.map((s) => loadImage(s.coverUrl)))))
  ]);
  const arEnvironment = createArEnvironment({ pc, composition: app.scene.layers, camera, skyLayer, getWorld: () => world,
    phaseChanged: () => { if (sky?.render) sky.render.layers = [skyHome().id]; } });
  function skyHome() { return arEnvironment.phase === null ? lateLayer : skyLayer; }
  async function loadWorld() {
    ({ eyeHeight, horizonY, clearColor, farClip } = theme.view);
    PITCH = -Math.atan((DH / 2 - horizonY) / FOCAL) / DEG;
    CAM_POS.y = eyeHeight;
    baseRotation.setFromEulerAngles(PITCH, 0, 0);
    setPanelYaw(panelYaw);
    camera.farClip = farClip;
    // PlayCanvas 2.21.4 snapshots the clip range on XR entry. Its camera
    // setter doesn't notify the live session when we replace the world.
    if (xr?.active) app.xr.session?.updateRenderState({ depthFar: farClip });
    const [r, g, b] = hex(clearColor); arEnvironment.loadWorld(r, g, b);
    if (!xr?.active) { rig.setPosition(CAM_POS); cam.setLocalEulerAngles(PITCH, 0, 0); }
    await theme.load(world.context);
    if (destroyed) { world.dispose(); return; }
    marks = [0, 1].map((i) => /** @type {{entity: import("playcanvas").Entity, rim: number}} */ (theme.wrist.build(world.foreground, i)));
    for (const mk of marks) mk.entity.enabled = false;
    sky = world.context.entity("sky");
    const skyRadius = farClip * SKY_FAR_FRACTION;
    sky.setLocalScale(skyRadius, skyRadius, skyRadius);
    const material = await skyMaterial();
    if (destroyed) { material.destroy(); world.dispose(); return; }
    const skyMi = addRender(sky, world.own(sphereMesh()), world.own(material), 0, skyHome());
    skyMi.cull = false;
    theme.environment.build?.(world.context);
    theme.environment.update?.(world.context, 0);
    theme.update(world.context, 0, false);
  }
  const [, [artImgs, songImgs]] = await Promise.all([loadWorld(), loadCovers(lists)]);

  // Clip-space black is drawn last for each eye, independent of head pose/FOV.
  // This belongs to the app, not either disposable theme world.
  let fade = null;
  function themeFade() {
    if (fade) return fade;
    const layer = new pc.Layer({ name: "Theme fade" });
    app.scene.layers.push(layer); camera.layers = [...camera.layers, layer.id];
    const material = new pc.ShaderMaterial({ uniqueName: "menu-theme-fade",
      attributes: { aPosition: pc.SEMANTIC_POSITION },
      vertexGLSL: 'attribute vec3 aPosition; void main(){ gl_Position = vec4(aPosition.xy * 2.0, 0.0, 1.0); }',
      fragmentGLSL: 'uniform float uOpacity; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, uOpacity); }' });
    material.blendType = pc.BLEND_NORMAL; material.depthTest = false; material.depthWrite = false;
    material.cull = pc.CULLFACE_NONE; material.setParameter('uOpacity', 0); material.update();
    const root = entity('theme-fade');
    const mi = addRender(root, QUAD, material, 0, layer); mi.cull = false;
    fade = { root, material };
    root.enabled = false;
    return fade;
  }
  /** Production kit only: preserve app, camera, rig and native XR session. */
  async function switchTheme(next, apply) {
    assertMenuTheme(next);
    if (stockUi) throw new Error('In-place theme switching requires the shared menu kit');
    if (destroyed || changingTheme) throw new Error('Theme switch already running or menu destroyed');
    if (next.id === theme.id) return;
    const session = app.xr.session, previous = theme;
    const valid = () => !destroyed && xr.active && app.xr.session === session;
    // In AR the menu already hides scenery; never black out the room.
    const cover = xr.mode === 'ar' ? null : themeFade();
    changingTheme = true;
    try {
      if (cover) {
        cover.root.enabled = true;
        await fadeTheme(app, cover.material, 0, 1, valid);
      }
      if (!valid()) throw Object.assign(new Error('Theme switch cancelled'), { name: 'AbortError' });
      loadingTheme = true;
      verbs.destroy(); world.dispose(); marks = []; sky = null;
      theme = next; world = createThemeWorld(pc, ctx);
      try { await loadWorld(); }
      catch (error) {
        world.dispose(); verbs.destroy();
        if (!destroyed) { theme = previous; world = createThemeWorld(pc, ctx); await loadWorld(); }
        throw error;
      }
      if (destroyed) return;
      apply();
      loadingTheme = false;
      // Exit during loading commits the completed world to the normal desktop view.
      // Never roll the registry back after a world has already been installed.
      if (cover && valid()) {
        await fadeTheme(app, cover.material, 1, 1, () => !destroyed, 0);
        await fadeTheme(app, cover.material, 1, 0, () => !destroyed);
      }
    } finally {
      loadingTheme = false; changingTheme = false;
      if (cover) { cover.material.setParameter('uOpacity', 0); cover.root.enabled = false; }
    }
  }

  // content textures, drawn by the theme
  const { art } = theme;
  /** @param {unknown} c */
  const T = (c) => texture(/** @type {HTMLCanvasElement} */ (c));
  let contentVersion = 0;        // content keys change with setContent, so every target re-shows
  /**
   * The playlist textures (PL entries and the hero's "Keep holding" cue) for a playlist list.
   * @param {import("./content.js").MenuPlaylist[]} lists @param {(HTMLImageElement | null)[][]} artImgs @param {(HTMLImageElement | null)[][]} songImgs
   */
  function playlistTextures(lists, artImgs, songImgs) {
    /** @type {ScreenContent[]} */
    const PL = [];
    const v = contentVersion ? "~" + contentVersion : "";
    lists.forEach((p, i) => {
      const count = `${p.songCount} songs`;
      PL.push({
        key: (i === 0 ? "hero" : "rec-" + i) + v,
        disc: T(art.recommendation({ art: artImgs[i], title: p.name, songCount: p.songCount })),
        info: T(art.info({ art: artImgs[i], title: p.name, lines: i === 0 ? ["Today's playlist", count] : [count, `by ${p.owner}`], cue: -1,
          owner: p.owner, songCount: p.songCount, songs: p.songs.map((s, j) => ({ art: songImgs[i][j], title: s.title })) })),
        playCue: T(art.info({ art: artImgs[i], title: p.name, lines: ["Starting", count], cue: 0, owner: p.owner, songCount: p.songCount, songs: p.songs.map((s, j) => ({ art: songImgs[i][j], title: s.title })) })),
        bubbles: [...p.songs.map((s, j) => T(art.song({ art: songImgs[i][j], title: s.title }))),
          T(art.label({ title: `+${p.songCount - p.songs.length}`, sub: "more songs" }))],
        play: T(art.action({ id: "play", title: "Play", sub: p.name, icon: "play" }))
      });
    });
    const heroCue = T(art.info({ art: artImgs[0], title: lists[0].name, lines: ["Keep holding", `${lists[0].songCount} songs`], cue: 0,
      owner: lists[0].owner, songCount: lists[0].songCount, songs: lists[0].songs.map((s, j) => ({ art: songImgs[0][j], title: s.title })) }));
    return { PL, heroCue };
  }
  ({ PL, heroCue: TEX.heroCue } = playlistTextures(lists, artImgs, songImgs));
  TEX.heroHome = PL[0].info;
  TEX.library = T(art.action({ id: "library", title: "Library", sub: "Search and playlists", icon: null }));
  TEX.more = T(art.action({ id: "more", title: "More", sub: "Settings and help", icon: null }));
  TEX.back = T(art.action({ id: "back", title: "Back", sub: "Home", icon: "back" }));
  /** @param {string[]} titles */
  const labelItems = (titles) => titles.map((title) => ({ title, sub: null }));
  PLACE.library = { key: "library", more: true, items: labelItems(["Search", "Your playlists", "Liked songs", "Recent"]),
    info: T(art.info({ art: null, title: "Library", lines: ["Search and", "playlists"], cue: -1 })),
    bubbles: ["Search", "Your playlists", "Liked songs", "Recent"].map((t) => T(art.label({ title: t, sub: null }))) };
  PLACE.more = { key: "more", items: labelItems(["Settings", "Camera", "Sound", "Help"]),
    info: T(art.info({ art: null, title: "More", lines: ["Settings and", "help"], cue: -1 })),
    bubbles: ["Settings", "Camera", "Sound", "Help"].map((t) => T(art.label({ title: t, sub: null }))) };

  // -------------------------------------------------------------------------
  // Host content after boot: place screens (setPlace) and new playlists (setContent)
  // -------------------------------------------------------------------------
  /** @param {import("./content.js").MenuPlaceArt | undefined} a @returns {Promise<unknown>} */
  const placeImage = (a) => (typeof a === "string" ? loadImage(a) : Promise.resolve(a ?? null));
  /** @type {Record<string, number>} */
  const placeSeq = {};           // the latest setPlace per id wins
  let placeVersion = 0;          // a replaced place gets a new key, so its targets re-show
  /**
   * @param {string} id @param {MenuPlaceData} spec
   * @returns {Promise<void>}
   */
  async function setPlace(id, spec) {
    const p = normalizeMenuPlace(id, spec);
    const seq = placeSeq[id] = (placeSeq[id] ?? 0) + 1;
    const [heroArt, ...itemArt] = await Promise.all([placeImage(p.art), ...p.items.map((it) => placeImage(it.art))]);
    if (destroyed || placeSeq[id] !== seq) return;
    /** @type {ScreenContent} */
    const c = {
      key: `${id}@${++placeVersion}`, more: p.more, items: spec.items,
      info: T(art.info({ art: heroArt ? [heroArt] : null, title: p.title, lines: p.lines, cue: -1 })),
      bubbles: p.items.map((it, i) => T(itemArt[i] ? art.song({ art: itemArt[i], title: it.title }) : art.label({ title: it.title, sub: it.sub })))
    };
    const old = PLACE[id];
    PLACE[id] = c;
    if (old) { retire(old.info); old.bubbles.forEach(retire); }
    if (screen.id !== id) return;
    await whenSettled();         // refresh the open place once nothing moves
    if (!destroyed && screen.id === id && PLACE[id] === c) goTo({ id });
  }

  let contentChain = Promise.resolve();
  /**
   * @param {MenuContentData} next
   * @returns {Promise<void>}
   */
  function replaceContent(next) {
    const nextLists = prepareMenuContent(next, coverUrl);     // throws on bad content, before queueing
    const covers = loadCovers(nextLists);
    const run = contentChain.then(async () => {
      const [a, s] = await covers;
      if (destroyed) return;
      await whenSettled();
      if (destroyed) return;
      contentVersion++;
      const built = playlistTextures(nextLists, a, s);
      for (const c of PL) { retire(c.disc); retire(c.info); retire(c.playCue); retire(c.play); c.bubbles.forEach(retire); }
      retire(TEX.heroCue);
      PL = built.PL; TEX.heroCue = built.heroCue; TEX.heroHome = PL[0].info;
      lists = nextLists; content = next;
      if (screen.id !== "hidden") goTo({ id: "home" });   // hidden: setHidden(false) shows the new home
    });
    contentChain = run.catch(() => {});
    return run;
  }
  /**
   * Public screen change: home, a playlist preview (index 0-3), a place (library, more, setPlace
   * ids) or hidden. Unknown ids are ignored. @param {MenuScreen} next @returns {boolean} whether it went
   */
  function goToScreen(next) {
    if (destroyed || ctx.readyAt < 0 || !next || typeof next.id !== "string") return false;
    const ok = next.id === "home" || next.id === "hidden" || (next.id !== "preview" && Object.hasOwn(PLACE, next.id)) ||
      (next.id === "preview" && "index" in next && Number.isInteger(next.index) && next.index >= 0 && next.index < PL.length);
    if (ok) goTo(next);
    return ok;
  }

  /** @param {Target} t */
  function build(t) {
    const placement = theme.targets[t.role].build(ctx, t);
    const problems = menuPlacementProblems(placement, t.role === "hero");
    if (problems.length) throw new TypeError(`theme ${theme.id} target ${t.name}: ${problems.join("; ")}`);
    const { depth, position, center, hit } = placement;
    t.px = pxAt(depth);
    targetDepths.push(depth); targetDepths.sort((a, b) => a - b);
    const pos = worldAt(position[0], position[1], depth);
    t.root.setPosition(pos);
    t.root.setRotation(CAM_ROT);
    t.base = pos.clone();
    t.spots = { home: pos.clone(), center: center ? worldAt(center[0], center[1], depth) : pos.clone() };
    // the flat, camera-facing hit plane: a child of the root, so it follows the visual
    t.hit = entity("hit", t.root);
    addRender(t.hit, QUAD, hitMaterial, 0, hitLayer);
    t.hit.setLocalScale(hit.width * t.px, hit.height * t.px, 1);
    t.hit.setLocalPosition((hit.x ?? 0) * t.px, (hit.y ?? 0) * t.px, 0);
    return t;
  }
  // The production host supplies the common kit. Do not build legacy entities,
  // even invisibly: createMenu renders frames before its promise resolves.
  if (stockUi) {
    hero = build(makeTarget("hero", "hero", 0));
    recs = [0, 1, 2].map((i) => build(makeTarget("rec-" + (i + 1), "recommendation", i)));
    bubbles = [0, 1, 2, 3].map((i) => build(makeTarget("bubble-" + (i + 1), "songItem", i)));
    library = build(makeTarget("library", "secondary", 0));
    back = build(makeTarget("back", "secondary", 2));
    more = build(makeTarget("more", "secondary", 1));
    play = build(makeTarget("play", "primaryAction", 0));
    objs = [hero, ...recs, ...bubbles, library, more, back, play];
    for (const o of objs) {
      o.handle = hands.register(o.name, o.hit, {
        onHover: (/** @type {boolean} */ on) => { o.hover = on; if (!on) o.blocked = false; },
        onArm: (/** @type {number} */ p) => { o.arm = o.live && !o.blocked ? p : 0; },
        onSelect: (input) => select(o, input)
      });
      o.handle.disabled = true;
    }

    // Stock-menu-only material warm-up; it must never mount in the common-kit host.
    setContent(hero, TEX.heroHome);
    recs.forEach((r, i) => setContent(r, PL[i + 1].disc));
    bubbles.forEach((b, i) => setContent(b, PL[0].bubbles[i]));
    setContent(library, TEX.library); setContent(more, TEX.more); setContent(back, TEX.back); setContent(play, PL[0].play);
    const scene = { targets: objs, wrists: marks };
    theme.warmUp(ctx, scene, true);
    await frames(4);
    theme.warmUp(ctx, scene, false);
  }
  ctx.readyAt = ctx.time;
  goTo({ id: "home" });        // the entrance: everything arrives with the theme's show motion
  await frames(2);

  return {
    app, hands, arEnvironment, get theme() { return theme; }, targets: objs, switchTheme,
    /** Changes screen: `{ id: "home" }`, `{ id: "preview", index }`, `{ id: "library" | "more" | <setPlace id> }`. Unknown ids are ignored (returns false). */
    goTo: goToScreen,
    /**
     * Adds or replaces a place screen. The hero shows `title`, `lines` and `art` (drawn by the theme's
     * art.info); the song items show `items` (1-4; art.song when an item has art, else art.label);
     * unused items stay hidden. `more: true` also shows More. Back returns home. If the place is open,
     * it refreshes once nothing moves. Art is an image, bitmap, canvas or URL.
     * @param {string} id @param {MenuPlaceData} spec @returns {Promise<void>} resolved when applied
     */
    setPlace,
    /**
     * Swaps the playlists (same shape as createMenu's content). Waits until nothing moves, rebuilds
     * the playlist textures, then goes home (or stays hidden). Calls apply in order.
     * @param {MenuContentData} next @returns {Promise<void>} resolved when applied
     */
    setContent: replaceContent,
    /** The athlete: the camera's parent, standing on the water in VR (reference-space metres). A host
     * that shares this scene (gameplay in the same VR session) puts its world under it. */
    rig,
    /**
     * Hides every menu target (they sink into the sea with the theme's hide motion) and the wrist
     * markers, rays, Exit VR control and every verb (popping, drawing, launching; strokes end); the
     * sky, sea and surroundings stay. Used when gameplay plays in the same scene. `setHidden(false)`
     * brings the home screen back.
     * @param {boolean} hidden
     */
    setHidden(hidden) {
      if (destroyed || ctx.readyAt < 0) return;
      if (hidden && screen.id !== "hidden") goTo({ id: "hidden" });
      else if (!hidden && screen.id === "hidden") goTo({ id: "home" });
    },
    /** Hide selection artwork independently of the shared Playing HUD. Mouse actions stay live. @param {boolean} visible */
    setSelectorsVisible(visible) {
      selectorsVisible = Boolean(visible);
      if (!selectorsVisible) for (const mk of marks) mk.entity.enabled = false;
    },
    /** Whether setHidden(true) is in effect. */
    get hidden() { return screen.id === "hidden"; },
    /** WebXR: { supported, available, active, hit, enter(), exit(), onChange(fn) }. See xr.js and mountVrButton. */
    xr,
    /** Runs fn when the menu is destroyed. Returns an unsubscribe function. @param {() => void} fn */
    onDestroy(fn) {
      onDestroy.push(fn);
      return () => { const index = onDestroy.indexOf(fn); if (index >= 0) onDestroy.splice(index, 1); };
    },
    // Drag stays on the starting panel plane even when the ray crosses another target.
    screenToDesign(x, y) { return designProject(camera.screenToWorld(x, y, 1), new pc.Vec3()); },
    rayToDesign(o, d, depth) {
      const forward = d.dot(FWD);
      if (forward <= 1e-4) return null;
      const distance = (depth - rayO.sub2(o, CAM_POS).dot(FWD)) / forward;
      if (distance <= 0) return null;
      return designProject(rayP.copy(d).mulScalar(distance).add(o), new pc.Vec3());
    },
    /** Design-camera projection of a world point onto the 1600x1000 design frame (VR probe hook). */
    designProject: (/** @type {import("playcanvas").Vec3} */ p) => { const v = designProject(p, new pc.Vec3()); return { x: v.x, y: v.y, depth: v.z }; },

    /** The theme context (design-space helpers such as worldAt, pxAt, entity, addRender). */
    context: ctx,
    /**
     * Registers a host-owned hand target outside the theme's roles (for example a theme picker).
     * It follows the same rules as menu targets: two-wrist hold or a click selects it, input is
     * locked while things move, and a target that appears under resting wrists must be left once.
     * The host builds and draws `entity`; every render component under it is the hit area.
     * @param {string} name Stable target name (must not clash with menu target names).
     * @param {import("playcanvas").Entity} entity Root entity of the visual.
     * @param {{onSelect?: (input: 'dwell' | 'ray' | 'click') => void}} [options]
     * @returns {Readonly<Omit<ExtraTarget, "disabled">> & {disabled: boolean}} Live drawing state; disabled controls the actual native hit target.
     */
    addTarget(name, entity, { onSelect } = {}) {
      if (objs.some((o) => o.name === name) || extras.some((x) => x.name === name)) throw new TypeError(`menu target ${name} already exists`);
      /** @type {ExtraTarget} */
      const x = { name, hover: false, arm: 0, live: false, blocked: false,
        get disabled() { return Boolean(native.disabled); },
        set disabled(value) {
          native.disabled = Boolean(value);
          if (native.disabled) { x.hover = false; x.arm = 0; }
        }
      };
      const native = hands.register(name, entity, {
        onHover: (/** @type {boolean} */ on) => { x.hover = on; if (!on) x.blocked = false; },
        onArm: (/** @type {number} */ p) => { x.arm = x.live && !x.blocked ? p : 0; },
        onSelect: (input) => {
          if (destroyed || changingTheme || !x.live || (x.blocked && input !== 'ray' && performance.now() - lastClick > 80)) return;
          onSelect?.(input);
        }
      });
      extras.push(x);
      return x;
    },
    /**
     * Unregisters a host-owned target, without destroying its caller-owned visual.
     * Removes both the native hands registration and runtime drawing state.
     * @param {string} name Unique name supplied to addTarget.
     * @returns {boolean} Whether a host-owned target was removed.
     */
    removeTarget(name) {
      const index = extras.findIndex((x) => x.name === name);
      if (index < 0) return false;
      const [x] = extras.splice(index, 1);
      x.hover = false; x.arm = 0; x.live = false; x.blocked = true;
      const handIndex = hands.targets.findIndex((target) => target.name === name);
      if (handIndex >= 0) {
        hands.targets[handIndex].disabled = true;
        hands.targets.splice(handIndex, 1);
      }
      return true;
    },
    /**
     * Tears the menu down: removes its window, viewport and canvas listeners, destroys the
     * PlayCanvas app (every entity, material and texture) and releases the WebGL context.
     * The canvas cannot be reused afterwards; give the next menu a fresh one. Safe to call twice.
     */
    destroy() {
      if (destroyed) return;
      destroyed = true;
      xr?.destroy();
      for (const beam of beams) beam.destroy();
      for (const fn of onDestroy.splice(0)) fn();
      removeEventListener("resize", fitView);
      removeEventListener("orientationchange", onOrientation);
      visualViewport?.removeEventListener("resize", fitView);
      window.removeEventListener("click", onClickCapture, true);
      canvas.removeEventListener("click", onVerbClick);
      canvas.removeEventListener("pointerdown", onVerbDown);
      canvas.removeEventListener("pointermove", onVerbMove);
      window.removeEventListener("pointerup", onVerbUp);
      window.removeEventListener("pointercancel", onVerbUp);
      verbs.destroy();
      world.dispose();
      fade?.material.destroy();
      clearTimeout(orientTimer);
      hands.destroy();
      calls.length = 0;
      for (const ok of settleWaiters.splice(0)) ok();   // pending setPlace/setContent stop (destroyed)
      extras.length = 0;
      const gl = /** @type {{gl?: WebGLRenderingContext}} */ (/** @type {unknown} */ (device)).gl;
      const release = () => gl?.getExtension("WEBGL_lose_context")?.loseContext();
      app.destroy();
      // Called from inside a frame (a wrist hold fires during update), PlayCanvas defers the
      // destroy to the end of that frame; release the context after it.
      if (app.root) setTimeout(release, 0); else release();
    },
    /** Whether destroy() has run. */
    get destroyed() { return destroyed; },
    /** The current screen: { id: "home" | "preview" | "library" | "more" | <setPlace id> | "hidden", index? }. */
    get screen() { return screen; },
    /** The in-VR "Exit VR" control (entity; shown and selectable only while in VR). */
    exitVr,
    /** Ambient poppables a theme registered with ctx.addPoppable or ctx.verbs.addPoppable (probe hook: entity, radius, enabled). */
    get poppables() { return verbs.poppables; },
    /**
     * Interactable verbs a theme registered with ctx.verbs (probe hooks): `supported` ({pop, draw,
     * launch, spin} versions), `active` (false while hidden), `poppables`, `surfaces` (entity, enabled, drawing), `skies`,
     * `spinnables` (entity, radius, enabled, grabbed, angularVelocity [x, y, z] rad/s).
     */
    get verbs() {
      return { supported: verbs.supported, active: verbs.active, poppables: verbs.poppables, surfaces: verbs.surfaces, skies: verbs.skies, spinnables: verbs.spinnables };
    },
    /** How many times Play has fired. */
    get playCount() { return playCount; },
    /** Whether a screen change, glide or reward beat is running (input is locked). */
    get moving() { return busy() || objs.some((o) => o.glide); },
    /** Screen position (canvas CSS px) of wrist marker i's centre, projected with the scene camera. */
    wristCentre(/** @type {number} */ i) { const p = camera.worldToScreen(marks[i].entity.getPosition()); return { x: p.x, y: p.y }; }
  };
}
