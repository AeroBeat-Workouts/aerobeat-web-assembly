// @ts-check
// Host input only. The kit owns region registration, motion, clamping and lifetime.
/** @typedef {{x:number,y:number}} Point */
/** @typedef {{axis:'x'|'y',viewports:{x:number,y:number,w:number,h:number}[],owner:unknown,depth:number,contains(x:number,y:number):boolean,scrollBy(delta:number):boolean,rayToDesign?:(ray:{origin:import('playcanvas').Vec3,direction:import('playcanvas').Vec3})=>Point|null}} ScrollRegion */
/** @typedef {Awaited<ReturnType<import('./runtime.js').createMenu>>} Menu */
const mounts = new WeakMap();

/** Mount once per menu; query live kit regions rather than retaining screen layouts.
 * Wheel/drag use CSS pixels converted on each region's native world plane. Sticks
 * use design pixels per second, with the browser's xr-standard thumbstick axes.
 * @param {Menu} menu @param {(menu:Menu)=>ScrollRegion[]} getScrollRegions
 */
export function mountScrollInput(menu, getScrollRegions) {
  mounts.get(menu)?.dispose();
  const canvas = menu.app.graphicsDevice.canvas;
  const win = canvas.ownerDocument.defaultView;
  let disposed = false, suppressClick = false;
  /** @type {{id:number,start:Point,last:Point,regions:ScrollRegion[],moved:boolean}|null} */
  let drag = null;
  const active = () => !disposed && !menu.destroyed && !menu.hidden;
  const flat = () => active() && !menu.xr.active;
  /** @param {MouseEvent} e */
  const point = e => { const r = canvas.getBoundingClientRect(); return { x:e.clientX-r.left, y:e.clientY-r.top }; };
  /** Smallest CONTAINING viewport wins, not a different small viewport of the same region.
   * @param {(r:ScrollRegion)=>Point|null} project */
  function candidates(project) {
    return getScrollRegions(menu).map(r => {
      const p = project(r);
      const areas = p && r.contains(p.x,p.y) ? r.viewports.filter(v => p.x>=v.x && p.x<=v.x+v.w && p.y>=v.y && p.y<=v.y+v.h).map(v => v.w*v.h) : [];
      return {r,area:areas.length ? Math.min(...areas) : Infinity};
    }).filter(v => Number.isFinite(v.area)).sort((a,b) => a.area-b.area).map(v => v.r);
  }
  /** Bubble a boundary/inactive result; each axis is consumed at most once.
   * @param {ScrollRegion[]} regions @param {(r:ScrollRegion)=>number} delta */
  function route(regions, delta) {
    const used = new Set();
    for (const r of regions) {
      if (used.has(r.axis)) continue;
      const d = delta(r);
      if (Number.isFinite(d) && d !== 0 && r.scrollBy(d)) used.add(r.axis);
    }
    return used.size > 0;
  }
  /** @param {Point} p @param {ScrollRegion} r */
  const project = (p,r) => menu.screenToDesign(p.x,p.y,r.depth);
  /** Isolated world-plane mapping seam; no screen geometry belongs in this router.
   * @param {import('playcanvas').Vec3} o @param {import('playcanvas').Vec3} d @param {ScrollRegion} r */
  const projectRay = (o,d,r) => typeof r.rayToDesign === 'function'
    ? r.rayToDesign({origin:o,direction:d}) // Null is authoritative, never a fallback hit.
    : menu.rayToDesign(o,d,r.depth); // Earlier ABI only; not exact for yawed VR faces.
  /** @type {Map<unknown,{regions:ScrollRegion[],start:Map<ScrollRegion,Point>,last:Map<ScrollRegion,Point>,moved:boolean,click:Point|null}>} */
  const rayDrags = new Map();
  /** @param {import('playcanvas').Vec3} o @param {import('playcanvas').Vec3} d @param {unknown} source */
  function moveRay(o,d,source) {
    const gesture = rayDrags.get(source);
    if (!gesture) return;
    if (!active() || !menu.xr.active) { rayDrags.delete(source); return; }
    const live = new Set(getScrollRegions(menu));
    gesture.regions = gesture.regions.filter(r => live.has(r));
    if (!gesture.regions.length) { rayDrags.delete(source); return; }
    const points = new Map(gesture.regions.map(r => [r,projectRay(o,d,r)]));
    // Outside viewport bounds remains a valid captured drag; a null plane hit does not.
    gesture.regions = gesture.regions.filter(r => points.get(r));
    if (!gesture.regions.length) { rayDrags.delete(source); return; }
    if (!gesture.moved) {
      if (!gesture.regions.some(r => {
        const a = gesture.start.get(r), b = points.get(r);
        return a && b && Math.abs(b[r.axis]-a[r.axis]) >= 6;
      })) return;
      gesture.moved = true;
    }
    route(gesture.regions,r => {
      const a = gesture.last.get(r), b = points.get(r);
      return a && b ? a[r.axis]-b[r.axis] : 0;
    });
    for (const [r,p] of points) if (p) gesture.last.set(r,{x:p.x,y:p.y});
  }
  const offSelect = menu.xr.interceptSelect({
    press(o,d,source) {
      if (!active() || !menu.xr.active) return false;
      const regions = candidates(r => projectRay(o,d,r));
      if (!regions.length) return false;
      /** @type {Map<ScrollRegion,Point>} */
      const points = new Map();
      for (const r of regions) { const p = projectRay(o,d,r); if (p) points.set(r,{x:p.x,y:p.y}); }
      if (!points.size) return false;
      // Preserve the native target hit rule separately from viewport coordinates.
      const hit = menu.rayToDesign(o,d);
      rayDrags.set(source,{regions:regions.filter(r => points.has(r)),start:points,last:new Map(points),moved:false,click:hit && {x:hit.x,y:hit.y}});
      return true;
    },
    move: moveRay,
    release(o,d,source) {
      moveRay(o,d,source); // Catch motion between the last frame and release.
      const gesture = rayDrags.get(source); rayDrags.delete(source);
      if (gesture && !gesture.moved && gesture.click) menu.hands.selectRay(gesture.click.x,gesture.click.y);
    },
    cancel(source) { rayDrags.delete(source); },
  });
  /** @param {Event} e */
  const consume = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  /** @param {WheelEvent} e */
  function wheel(e) {
    if (!flat() || e.ctrlKey) return; // retain browser pinch-to-zoom
    const p = point(e), regions = candidates(r => project(p,r));
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1;
    const dx = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX)*unit;
    const dy = (e.shiftKey && !e.deltaX ? 0 : e.deltaY)*unit;
    if (route(regions,r => {
      const a = project(p,r), b = project({x:p.x+dx,y:p.y+dy},r);
      return a && b ? b[r.axis]-a[r.axis] : 0;
    })) consume(e);
  }
  function end() {
    const id = drag?.id; drag = null;
    if (id !== undefined && canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
  }
  /** @param {PointerEvent} e */
  function down(e) {
    if (drag || e.isPrimary === false) return;
    suppressClick = false;
    if (!flat() || (e.pointerType !== 'touch' && e.button !== 0)) return;
    const p = point(e), regions = candidates(r => project(p,r));
    if (!regions.length) return;
    drag = {id:e.pointerId,start:p,last:p,regions,moved:false};
    // Reserve this gesture from scenery verbs/look; an ordinary click still selects.
    e.stopImmediatePropagation();
  }
  /** @param {PointerEvent} e */
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    if (!flat()) { end(); return; }
    const live = new Set(getScrollRegions(menu));
    drag.regions = drag.regions.filter(r => live.has(r));
    if (!drag.regions.length) { end(); return; }
    const p = point(e);
    if (!drag.moved) {
      const recognized = drag.regions.some(r => Math.abs(p[r.axis]-drag.start[r.axis]) >= 6);
      if (!recognized) return;
      drag.moved = true; canvas.setPointerCapture?.(e.pointerId);
    }
    const last = drag.last;
    route(drag.regions,r => {
      const a = project(last,r), b = project(p,r);
      return a && b ? a[r.axis]-b[r.axis] : 0;
    });
    drag.last = p; suppressClick = true;
    menu.hands.setPointer(null);
    consume(e);
  }
  /** @param {PointerEvent} e */
  const up = e => { if (drag?.id === e.pointerId) end(); };
  /** @param {MouseEvent} e */
  function click(e) { if (suppressClick) { suppressClick = false; consume(e); } }
  const blur = () => { end(); rayDrags.clear(); suppressClick = false; };
  const offXr = menu.xr.onChange(blur);
  const oldTouchAction = canvas.style.touchAction;
  canvas.style.touchAction = 'none';
  canvas.addEventListener('wheel',wheel,{capture:true,passive:false});
  canvas.addEventListener('pointerdown',down,true);
  canvas.addEventListener('pointermove',move,{capture:true,passive:false});
  canvas.addEventListener('click',click,true);
  canvas.addEventListener('lostpointercapture',up);
  win.addEventListener('pointerup',up);
  win.addEventListener('pointercancel',up);
  win.addEventListener('blur',blur);
  /** Input sampling on the EXISTING update, not a second motion/animation loop.
   * @param {number} dt */
  function tick(dt) {
    if (!active() || !menu.xr.active) return;
    const deadzone = 0.2, speed = 700, step = Math.max(0,Math.min(0.1,dt));
    /** @param {number} value */
    const axis = value => Number.isFinite(value) && Math.abs(value)>deadzone ? Math.sign(value)*(Math.abs(value)-deadzone)/(1-deadzone) : 0;
    for (const source of menu.app.xr.input.inputSources) {
      const pad = source.gamepad;
      // xr-standard reserves 0/1 for touchpad and 2/3 for the thumbstick.
      if (!pad || pad.mapping !== 'xr-standard' || pad.axes.length < 4) continue;
      const dx = axis(pad.axes[2])*speed*step, dy = axis(pad.axes[3])*speed*step;
      if (!dx && !dy) continue;
      const ray = menu.xr.ray(source);
      if (!ray) continue;
      route(candidates(r => projectRay(ray.o,ray.d,r)),r => r.axis==='x' ? dx : dy);
    }
  }
  menu.app.on('update',tick);
  const handle = { dispose() {
    if (disposed) return;
    blur(); disposed = true; offSelect(); offXr(); menu.app.off('update',tick);
    canvas.removeEventListener('wheel',wheel,true);
    canvas.removeEventListener('pointerdown',down,true);
    canvas.removeEventListener('pointermove',move,true);
    canvas.removeEventListener('click',click,true);
    canvas.removeEventListener('lostpointercapture',up);
    win.removeEventListener('pointerup',up);
    win.removeEventListener('pointercancel',up);
    win.removeEventListener('blur',blur);
    canvas.style.touchAction = oldTouchAction;
    if (mounts.get(menu) === handle) mounts.delete(menu);
  }};
  mounts.set(menu,handle);
  menu.onDestroy(handle.dispose);
  return handle;
}
