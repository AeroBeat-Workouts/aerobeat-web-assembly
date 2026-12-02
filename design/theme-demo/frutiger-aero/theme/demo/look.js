// Drag-to-look for the flat review page (mouse and touch): dragging on open sky turns the camera
// (yaw free, pitch clamped to +/-60 degrees from the design view); a double-click or the
// "Reset view" button goes back to the design view. A press that starts on a menu target, a bubble
// or a spinnable is left alone, so it selects, pops or spins exactly as before. Off in VR (the head
// turns the camera there) and while the runtime is not showing the flat menu.
//
// It needs nothing from the runtime but its public parts: the camera (menu.context.camera), the
// targets' screen rectangles (menu.hands.targetsOnScreen) and the registered verbs
// (menu.verbs.poppables / spinnables). Clicks keep hitting correctly after looking around because
// the runtime builds every click ray and hit rectangle from the live camera (camera.screenToWorld /
// worldToScreen). The wrist alignment probes run in the design view (nothing has dragged).

const DEG = Math.PI / 180;
const PITCH_LIMIT = 60;     // degrees above / below the design view's pitch
const DRAG_PX = 6;          // a press must move this far before it turns the view (a click stays a click)

/**
 * @param {*} menu the createMenu() result
 * @param {{button?: boolean}} [options] button: add the "Reset view" button (default true)
 * @returns {{reset: () => void, get yaw(): number, get pitch(): number, get looking(): boolean, destroy: () => void}}
 */
export function mountDragLook(menu, { button = true } = {}) {
  const pc = menu.context.pc, cam = menu.context.camera, canvas = menu.app.graphicsDevice.canvas;
  const design = cam.getLocalEulerAngles().clone();        // the design view (pitch, 0, 0)
  let yaw = 0, pitch = 0, drag = null, moved = false;
  const pt = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const inRect = (r, x, y) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  const flat = () => !menu.xr?.active && menu.screen?.id !== 'hidden';

  /** Whether a canvas point is on something the runtime handles: a menu target, a bubble or a spinnable. */
  const tmp = new pc.Vec3(), o = new pc.Vec3(), d = new pc.Vec3(), w = new pc.Vec3();
  function onSomething(x, y) {
    if (Object.values(menu.hands.targetsOnScreen()).some((r) => inRect(r, x, y))) return true;
    o.copy(cam.getPosition());
    cam.camera.screenToWorld(x, y, 1, d); d.sub(o).normalize();
    const v = menu.verbs;
    const near = (list) => list.some((p) => {
      if (p.enabled === false || (p.entity && !p.entity.enabled)) return false;
      w.copy(p.entity.getPosition()).sub(o);
      const t = w.dot(d); if (t <= 0) return false;
      tmp.copy(d).mulScalar(t);
      return w.sub(tmp).length() <= p.radius * 1.15;
    });
    return near(v.poppables ?? []) || near(v.spinnables ?? []);
  }

  function apply() { cam.setLocalEulerAngles(design.x + pitch, design.y + yaw, design.z); resetBt && (resetBt.hidden = !yaw && !pitch); }
  function reset() { yaw = 0; pitch = 0; apply(); }

  const onDown = (e) => {
    if (!flat() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (drag || e.isPrimary === false) return;
    moved = false;                                         // a fresh gesture must not inherit a touch drag's suppressed click
    const p = pt(e);
    if (onSomething(p.x, p.y)) return;                       // the runtime's press: select, pop or spin
    drag = { id: e.pointerId, x: p.x, y: p.y, yaw, pitch };
    moved = false;
  };
  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!flat()) { drag = null; return; }
    const p = pt(e), dx = p.x - drag.x, dy = p.y - drag.y;
    if (!moved && Math.hypot(dx, dy) < DRAG_PX) return;
    if (!moved) { moved = true; canvas.setPointerCapture?.(e.pointerId); }
    // degrees per pixel from the camera's vertical field of view, so the scene follows the finger
    const k = cam.camera.fov / Math.max(1, canvas.clientHeight);
    yaw = drag.yaw + dx * k;
    pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, drag.pitch + dy * k));
    apply();
    // A look drag is not a simulated-wrist hold, even when a panel crosses its path.
    menu.hands.setPointer(null);
    e.stopImmediatePropagation();
    e.preventDefault();
  };
  const onUp = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
  // a drag that turned the view is not a click (no select, pop or launch where it ended)
  const onClickCapture = (e) => { if (moved) { e.stopImmediatePropagation(); e.preventDefault(); moved = false; } };
  const onDbl = (e) => { const p = pt(e); if (flat() && !onSomething(p.x, p.y)) reset(); };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove, { capture: true, passive: false });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  canvas.addEventListener('click', onClickCapture, true);
  canvas.addEventListener('dblclick', onDbl);
  canvas.style.touchAction = 'none';                          // a touch drag turns the view instead of scrolling the page

  let resetBt = null;
  if (button) {
    resetBt = document.createElement('button');
    resetBt.className = 'aerobeat-reset-view';
    resetBt.textContent = 'Reset view';
    Object.assign(resetBt.style, { position: 'fixed', left: '16px', bottom: '16px', zIndex: '10', padding: '10px 18px',
      font: '600 15px system-ui, sans-serif', color: '#0B3470', background: 'rgba(255,255,255,0.85)', border: '0', borderRadius: '20px', cursor: 'pointer' });
    resetBt.hidden = true;
    resetBt.addEventListener('click', reset);
    document.body.appendChild(resetBt);
  }
  // entering VR takes the camera over; leaving it the runtime restores the design view
  const xrPoll = setInterval(() => { if (menu.xr?.active && (yaw || pitch)) { yaw = 0; pitch = 0; if (resetBt) resetBt.hidden = true; } }, 250);

  return {
    reset,
    get yaw() { return yaw; },
    get pitch() { return pitch; },
    get looking() { return Boolean(yaw || pitch); },
    destroy() {
      clearInterval(xrPoll);
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('click', onClickCapture, true); canvas.removeEventListener('dblclick', onDbl);
      resetBt?.remove();
    },
  };
}
