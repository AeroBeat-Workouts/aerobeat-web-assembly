// @ts-check
// Existing real-build smoke only: observe, never change visibility, scene, input or time.
export function installRound5BootObserver() {
  const w = /** @type {any} */ (window);
  if (w.__round5Boot) return;
  const state = w.__round5Boot = { frames: [], images: [], dom: [], errors: [], attachedAtFrame: null, stopped: false, dropped: 0 };
  const stock = /^(hero|rec-[1-3]|bubble-[1-4]|library|more|back|play)$/u;
  const visible = element => {
    if (!element?.isConnected) return false;
    for (let node = element; node; node = node.parentElement ?? node.getRootNode?.().host) {
      const css = getComputedStyle(node);
      if (css.display === 'none' || css.visibility === 'hidden' || css.visibility === 'collapse' || Number(css.opacity) === 0 || node.hidden) return false;
    }
    const r = element.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
  };
  const sampleDom = () => {
    const root = document.querySelector('aero-game')?.shadowRoot;
    const gameNodes = [...(root?.querySelectorAll('.menu-button,.backdrop,.drawer,aero-visual-test-transport,.debug-camera-controls,.status,.fps-counter') ?? [])];
    const nodes = [...gameNodes, document.querySelector('#back-to-menu')];
    const legacy = nodes.filter(visible).map(n => n.tagName.toLowerCase() + (n.className ? '.' + String(n.className).trim().replace(/\s+/gu, '.') : ''));
    state.lastDom = { gamePanelPresent: gameNodes.length > 0, gameHostVisible: visible(document.querySelector('aero-game')), legacy };
    if (legacy.length && state.dom.length < 16) state.dom.push({ ms: performance.now(), legacy });
    return legacy;
  };
  let app = null, capturedLegacy = false, capturedKit = false;
  const enabled = node => { for (let n = node; n; n = n.parent) if (n.enabled === false) return false; return true; };
  const frame = () => {
    if (state.stopped) return;
    try {
      const canvas = app.graphicsDevice.canvas;
      // Native UI ownership is read directly from the real scene, BEFORE __integration exists.
      // Hit-only meshes are not visible UI. Ignore fully transparent / fully sunk material bounds.
      const roots = app.root.children.filter(n => stock.test(n.name));
      const legacy = [];
      const visit = (node, owner) => {
        if (!enabled(node)) return;
        if (node.name !== 'hit' && node.render?.enabled !== false) for (const mi of node.render?.meshInstances ?? []) {
          if (mi.visible === false) continue;
          const mat = mi.material, alpha = mat?.getParameter?.('uAlpha')?.data ?? mat?.opacity ?? 1;
          if (typeof alpha !== 'number' || alpha <= 0) continue;
          const floor = mat?.getParameter?.('uFloor')?.data, sink = mat?.getParameter?.('uSink')?.data;
          if (Number.isFinite(floor) && Number.isFinite(sink) && mi.aabb?.getMax?.().y <= floor - sink) continue;
          legacy.push(owner); break;
        }
        for (const child of node.children ?? []) visit(child, owner);
      };
      if (visible(canvas)) for (const root of roots) visit(root, root.name);
      const x = w.__integration;
      const kit = Boolean(x?.round5?.kit && [...x.round5.kit.items].some(p => p.alive && !p.hidden && p.show > 0 && enabled(p.root)));
      const domLegacy = sampleDom();
      const stockRegistrations = x?.menu?.app === app ? x.menu.hands.targets.filter(target => stock.test(target.name)).length : null;
      const row = { ms: performance.now(), frame: app.frame, canvasVisible: visible(canvas), stockRoots: roots.length,
        stockRegistrations, legacy: [...new Set(legacy)], domLegacy, gamePanelPresent: state.lastDom.gamePanelPresent,
        gameHostVisible: state.lastDom.gameHostVisible, kit, route: x?.round5?.route ?? null };
      if (state.frames.length < 2000) state.frames.push(row); else state.dropped++;
      const firstLegacy = row.legacy.length > 0 && !capturedLegacy;
      const firstKit = kit && !capturedKit;
      if (state.frames.length <= 3 || firstLegacy || firstKit) {
        // Synchronous postrender read, before the default framebuffer is discarded. No extra render.
        state.images.push({ frame: row.frame, ms: row.ms, reason: firstLegacy ? 'legacy' : firstKit ? 'common-kit' : 'first-frame', png: canvas.toDataURL('image/png') });
      }
      capturedLegacy ||= firstLegacy; capturedKit ||= firstKit;
    } catch (error) { if (state.errors.length < 16) state.errors.push(String(error)); }
  };
  const discover = () => {
    if (state.stopped || app) return;
    const native = document.querySelector('aero-game')?.graph?.renderer?.app;
    // Public PlayCanvas lookup, using the already-created game's real Application class.
    const candidate = native?.constructor?.getApplication?.();
    if (!candidate || candidate.graphicsDevice?.canvas?.parentElement?.id !== 'menu') return;
    app = candidate;
    state.attachedAtFrame = app.frame;
    app.on('postrender', frame);
  };
  const original = window.requestAnimationFrame;
  function observedRequest(callback) {
    try { discover(); } catch (error) { if (state.errors.length < 16) state.errors.push(String(error)); }
    return Reflect.apply(original, window, [function (time) {
      if (!state.stopped) {
        try { discover(); sampleDom(); } catch (error) { if (state.errors.length < 16) state.errors.push(String(error)); }
      }
      const result = Reflect.apply(callback, this, [time]);
      if (!state.stopped) { try { sampleDom(); } catch (error) { if (state.errors.length < 16) state.errors.push(String(error)); } }
      return result;
    }]);
  }
  window.requestAnimationFrame = observedRequest;
  state.stop = () => { state.stopped = true; app?.off('postrender', frame); if (window.requestAnimationFrame === observedRequest) window.requestAnimationFrame = original; };
}

// Driver self-checks exercise this predicate; only real page observations can pass product QA.
export function assessRound5Boot(observation) {
  const problems = [];
  if (!observation || observation.attachedAtFrame !== 0 || !observation.frames?.length || observation.frames[0].frame !== 1) problems.push('first native render not observed');
  if (observation?.errors?.length || observation?.dropped) problems.push('boot observation incomplete');
  if (!observation?.frames?.some(row => row.kit && row.canvasVisible && row.route === 'setup')) problems.push('visible common-kit Setup not observed');
  if (observation?.frames?.some(row => row.stockRoots > 0)) problems.push('stock target nodes exist during host-owned boot');
  if (!observation?.frames?.some(row => row.stockRegistrations === 0)) problems.push('zero stock hands registrations not observed');
  if (observation?.frames?.some(row => row.stockRegistrations > 0)) problems.push('stock hands registrations exist during host-owned boot');
  if (observation?.frames?.some(row => row.legacy.length)) problems.push('legacy native canvas UI rendered during boot');
  if (observation?.dom?.length || observation?.frames?.some(row => row.domLegacy.length)) problems.push('legacy DOM UI visible during boot');
  if (!observation?.images?.some(image => image.frame === 1 && image.png?.startsWith('data:image/png;base64,'))) problems.push('first-frame PNG unavailable');
  return { pass: problems.length === 0, problems };
}
