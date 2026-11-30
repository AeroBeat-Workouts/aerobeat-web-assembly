// @ts-check
// WebXR for the shared menu (PlayCanvas 2.21.x XR): entering and leaving VR, head tracking,
// and VR controllers or tracked hands as one more pointer on the same target rules.
//
// The athlete stays where the design camera is: the session uses the "local" reference space,
// and the camera's parent (the rig) sits at the design camera position, so the head starts
// exactly at the design eye, facing north (-Z). The rig is scaled so the menu band sits about
// 1.75 m away (runtime option xrMenuDistance) with every angle as on a screen. Head tracking
// moves the camera; targets, hit planes and the world stay put.
//
// Each frame the active controller or hand ray is turned into a point on the design frame
// (runtime.js `rayToDesign`; hit areas are measured from the design eye in VR, so target
// sizes stay the design sizes) and handed to hands.js as `setRay({x, y, pressed})`: the ray hovers
// like a wrist, and holding the trigger or pinch arms the target and selects it after HOLD_MS,
// once per press. The active ray is the one that last pressed (else the right hand, else any).
// No menu logic lives here or in themes.

/**
 * @typedef {Object} XrPointerHit
 * @property {import("playcanvas").Vec3} point World point where the ray meets the menu band.
 * @property {number} x Position on the 1600x1000 design frame (design px, as seen from the design eye).
 * @property {number} y
 * @property {number} depth Camera depth of the menu plane it met (metres).
 */

/**
 * @param {Object} o
 * @param {typeof import("playcanvas")} o.pc
 * @param {import("playcanvas").AppBase} o.app
 * @param {import("playcanvas").Entity} o.cam Camera entity (child of the rig).
 * @param {ReturnType<typeof import("./hands.js").createHands>} o.hands
 * @param {(origin: import("playcanvas").Vec3, dir: import("playcanvas").Vec3) => XrPointerHit | null} o.rayToDesign
 * @param {(o: import("playcanvas").Vec3, out: import("playcanvas").Vec3) => import("playcanvas").Vec3} o.rayOrigin Corrects a ray origin for the rig scale.
 * @param {() => void} o.onStart Called when a session starts.
 * @param {() => void} o.onEnd Called when it ends.
 */
export function createXr({ pc, app, cam, hands, rayToDesign, rayOrigin, onStart, onEnd }) {
  const xr = app.xr;
  const supported = Boolean(xr?.supported);
  let available = supported && xr.isAvailable(pc.XRTYPE_VR);
  /** @type {import("playcanvas").XrInputSource | null} */
  let primary = null;
  /** @type {XrPointerHit | null} */
  let hit = null;
  let selects = 0;
  const listeners = new Set();
  const emit = () => { for (const fn of listeners) fn(); };

  /** @param {string} type @param {boolean} ok */
  const onAvailable = (type, ok) => { if (type === pc.XRTYPE_VR) { available = ok; emit(); } };
  const onXrStart = () => { primary = null; onStart(); emit(); };
  const onXrEnd = () => { primary = null; hit = null; hands.setRay(null); onEnd(); emit(); };
  /** @param {import("playcanvas").XrInputSource} src */
  const onSelectStart = (src) => { primary = src; selects++; };
  /** @param {import("playcanvas").XrInputSource} src */
  const onRemove = (src) => { if (primary === src) primary = null; };
  if (supported) {
    xr.on("available", onAvailable);
    xr.on("start", onXrStart);
    xr.on("end", onXrEnd);
    xr.input.on("selectstart", onSelectStart);
    xr.input.on("remove", onRemove);
  }

  const far = new pc.Vec3(), org = new pc.Vec3();
  const ON = new pc.Color(1, 1, 1), OFF = new pc.Color(0.75, 0.82, 0.88);

  /** Per frame while presenting: pick the active ray, map it onto the design frame, draw the rays. */
  function update() {
    hit = null;
    if (!xr?.active) return;
    const sources = xr.input.inputSources.filter((s) => s.targetRayMode === "tracked-pointer");
    const src = primary && sources.includes(primary) ? primary
      : (sources.find((s) => s.handedness === "right") ?? sources[0] ?? null);
    for (const s of sources) {
      const o = rayOrigin(s.getOrigin(), org), d = s.getDirection();
      if (s === src) {
        hit = rayToDesign(o, d);
        hands.setRay(hit ? { x: hit.x, y: hit.y, pressed: s.selecting } : { x: -1e5, y: -1e5, pressed: false });
      }
      far.copy(d).mulScalar(s === src && hit ? hit.point.distance(o) : o.distance(cam.getPosition()) * 4).add(o);
      app.drawLine(o, far, s === src ? ON : OFF, false);
    }
    if (!src) hands.setRay(null);
  }

  return {
    /** Whether WebXR is present at all (secure context and a WebXR browser). */
    get supported() { return supported; },
    /** Whether an immersive VR session can start (a headset is available). */
    get available() { return available; },
    /** Whether a VR session is presenting. */
    get active() { return Boolean(xr?.active); },
    /** Where the active ray meets the menu band this frame, or null. */
    get hit() { return hit; },
    /** How many trigger or pinch presses started (probe hook). */
    get selects() { return selects; },
    update,
    /**
     * Enters VR. Call from a user gesture (a button click).
     * @returns {Promise<void>}
     */
    enter() {
      return new Promise((ok, fail) => {
        if (!available) { fail(new Error("immersive VR is not available here")); return; }
        /** @type {import("playcanvas").CameraComponent} */ (cam.camera).startXr(pc.XRTYPE_VR, pc.XRSPACE_LOCAL, {
          callback: (/** @type {Error | null} */ err) => (err ? fail(err) : ok())
        });
      });
    },
    /** Leaves VR. @returns {Promise<void>} */
    exit() {
      return new Promise((ok) => { if (!xr?.active) { ok(); return; } xr.end(() => ok()); });
    },
    /** @param {() => void} fn Called when availability or presenting changes. */
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    destroy() {
      if (xr?.active) xr.end();
      if (supported) {
        xr.off("available", onAvailable);
        xr.off("start", onXrStart);
        xr.off("end", onXrEnd);
        xr.input.off("selectstart", onSelectStart);
        xr.input.off("remove", onRemove);
      }
      listeners.clear();
    }
  };
}

/**
 * An "Enter VR" DOM button for a menu. Shown only where immersive VR is available; it toggles
 * to "Exit VR" while presenting. Removed by `menu.destroy()`.
 * @param {{xr: ReturnType<typeof createXr>, onDestroy: (fn: () => void) => void}} menu
 * @param {HTMLElement} [parent]
 * @returns {HTMLButtonElement}
 */
export function mountVrButton(menu, parent = document.body) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "aerobeat-vr-button";
  Object.assign(button.style, {
    position: "fixed", right: "16px", bottom: "16px", zIndex: "10", padding: "12px 20px",
    font: "600 16px system-ui, sans-serif", color: "#0B4566", background: "rgba(255,255,255,0.9)",
    border: "2px solid #0B4566", borderRadius: "24px", cursor: "pointer"
  });
  const sync = () => {
    button.hidden = !menu.xr.available && !menu.xr.active;
    button.textContent = menu.xr.active ? "Exit VR" : "Enter VR";
  };
  button.addEventListener("click", (e) => {
    e.stopPropagation();
    (menu.xr.active ? menu.xr.exit() : menu.xr.enter()).catch((err) => console.warn("VR:", err.message));
  });
  const off = menu.xr.onChange(sync);
  sync();
  parent.appendChild(button);
  menu.onDestroy(() => { off(); button.remove(); });
  return button;
}
