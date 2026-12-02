// @ts-check
// Opt-in camera look for theme preview hosts, adapted from Aero's tested demo/look.js.
// Never mounted by createMenu: gameplay and WebXR keep their own camera authority.

/**
 * Mount right-button and touch scenery drag, without adding visible controls.
 * Double-click empty scenery to restore the initial flat view (Aero compatibility).
 * Hosts may opt into Aero's left scenery drag and bind their existing reset UI to reset().
 * Targets and finite verb hits (including draw surfaces) keep their gestures; open-sky
 * launch clicks remain clicks until a drag moves six CSS pixels. Pitch stays within
 * +/-60 degrees of the initial view; yaw is unrestricted. Dispose before menu.destroy().
 * Example: const look = mountPreviewLook(menu, { leftButton: true });
 * Existing host controls can call look.reset() and read look.looking/yaw/pitch.
 * @param {Awaited<ReturnType<import('./runtime.js').createMenu>>} menu
 * @param {{leftButton?: boolean}} [options]
 */
export function mountPreviewLook(menu, { leftButton = false } = {}) {
  const camera = menu.context.camera;
  const canvas = menu.app.graphicsDevice.canvas;
  const win = canvas.ownerDocument.defaultView;
  const design = camera.getLocalEulerAngles().clone();
  const origin = new menu.context.pc.Vec3(), direction = new menu.context.pc.Vec3();
  const oldTouchAction = canvas.style.touchAction;
  let yaw = 0, pitch = 0, suppressClick = false, rightGesture = false, disposed = false;
  /** @type {{id: number, x: number, y: number, yaw: number, pitch: number, moved: boolean} | null} */
  let drag = null;
  const flat = () => !disposed && !menu.xr?.active && menu.screen?.id !== 'hidden';
  /** @param {MouseEvent} event */
  const point = (event) => {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  /** @param {number} x @param {number} y */
  function onSomething(x, y) {
    if (Object.values(menu.hands.targetsOnScreen()).some((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom)) return true;
    origin.copy(camera.getPosition());
    camera.camera.screenToWorld(x, y, 1, direction);
    direction.sub(origin).normalize();
    // Reuse the runtime's ray intersection, not a second controller's toy hit rules.
    return Number.isFinite(menu.verbs.nearestOnRay(origin, direction));
  }
  function endDrag() {
    const id = drag?.id;
    drag = null;
    if (id !== undefined && canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
  }
  function apply() { camera.setLocalEulerAngles(design.x + pitch, design.y + yaw, design.z); }
  function reset() {
    endDrag(); suppressClick = false; rightGesture = false;
    yaw = 0; pitch = 0;
    if (flat()) apply();
  }
  /** @param {PointerEvent} event */
  function onDown(event) {
    if (drag || event.isPrimary === false) return;
    // Touch drags need not emit a click. A new gesture must never inherit suppression.
    suppressClick = false; rightGesture = false;
    if (!flat()) return;
    const mouse = event.pointerType === 'mouse';
    if (mouse && event.button !== 2 && !(leftButton && event.button === 0)) return;
    if (!mouse && event.pointerType !== 'touch') return;
    const p = point(event);
    if (onSomething(p.x, p.y)) return;
    drag = { id: event.pointerId, x: p.x, y: p.y, yaw, pitch, moved: false };
    rightGesture = mouse && event.button === 2;
  }
  /** @param {PointerEvent} event */
  function onMove(event) {
    if (!drag || drag.id !== event.pointerId) return;
    if (!flat()) { endDrag(); rightGesture = false; return; }
    const p = point(event), dx = p.x - drag.x, dy = p.y - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    if (!drag.moved) { drag.moved = true; canvas.setPointerCapture?.(event.pointerId); }
    const scale = camera.camera.fov / Math.max(1, canvas.clientHeight);
    yaw = drag.yaw + dx * scale;
    pitch = Math.max(-60, Math.min(60, drag.pitch + dy * scale));
    apply();
    suppressClick = true;
    // Capture phase runs before hands/runtime listeners: crossing a target cannot arm wrists.
    menu.hands.setPointer(null);
    event.stopImmediatePropagation(); event.preventDefault();
  }
  /** @param {PointerEvent} event */
  function onUp(event) { if (event.pointerId === drag?.id) endDrag(); }
  /** @param {PointerEvent} event */
  function onCancel(event) {
    if (event.pointerId !== drag?.id) return;
    endDrag(); rightGesture = false;
  }
  /** @param {MouseEvent} event */
  function onClick(event) {
    if (!flat() || !suppressClick) return;
    suppressClick = false;
    event.stopImmediatePropagation(); event.preventDefault();
  }
  /** @param {MouseEvent} event */
  function onContext(event) {
    if (!flat() || !rightGesture) return;
    event.preventDefault(); event.stopImmediatePropagation();
  }
  /** @param {MouseEvent} event */
  function onDoubleClick(event) {
    if (!flat()) return;
    const p = point(event);
    if (!onSomething(p.x, p.y)) reset();
  }
  const onBlur = () => { endDrag(); suppressClick = false; rightGesture = false; };
  const offXr = menu.xr?.onChange(() => {
    if (!menu.xr.active) return;
    // Do not apply a flat rotation to the tracked head, even during reset/disposal.
    onBlur(); yaw = 0; pitch = 0;
  });
  canvas.addEventListener('pointerdown', onDown, true);
  canvas.addEventListener('pointermove', onMove, { capture: true, passive: false });
  canvas.addEventListener('lostpointercapture', onUp);
  canvas.addEventListener('click', onClick, true);
  canvas.addEventListener('contextmenu', onContext, true);
  canvas.addEventListener('dblclick', onDoubleClick);
  win.addEventListener('pointerup', onUp);
  win.addEventListener('pointercancel', onCancel);
  win.addEventListener('blur', onBlur);
  canvas.style.touchAction = 'none';

  return {
    reset,
    get yaw() { return yaw; },
    get pitch() { return pitch; },
    get looking() { return Boolean(yaw || pitch); },
    dispose() {
      if (disposed) return;
      reset(); disposed = true;
      offXr?.();
      canvas.removeEventListener('pointerdown', onDown, true);
      canvas.removeEventListener('pointermove', onMove, true);
      canvas.removeEventListener('lostpointercapture', onUp);
      canvas.removeEventListener('click', onClick, true);
      canvas.removeEventListener('contextmenu', onContext, true);
      canvas.removeEventListener('dblclick', onDoubleClick);
      win.removeEventListener('pointerup', onUp);
      win.removeEventListener('pointercancel', onCancel);
      win.removeEventListener('blur', onBlur);
      canvas.style.touchAction = oldTouchAction;
    },
  };
}
