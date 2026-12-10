/**
 * Separately loaded REVIEW-ONLY helper. Not imported by any product entry.
 * SCRIPTED controller input on existing PC wrappers; never native tracking truth.
 * Self-contained export may be evaluated via attachReviewNativeXrInput.toString().
 */
export function attachReviewNativeXrInput(integration, options = {}) {
  const location = globalThis.location;
  const reviewLocation = location && (location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1' || location.pathname.startsWith('/review/'));
  if (!reviewLocation || options.reviewBuild !== true || options.inputLabel !== 'SCRIPTED') {
    throw new Error('Explicit reviewBuild:true and inputLabel:SCRIPTED on a review/localhost page required');
  }
  const menu = integration?.menu, xr = menu?.app?.xr, session = xr?.session;
  if (!session || !xr.active || !menu.xr.active) throw new Error('Existing active native XR session required');
  const input = xr.input, camera = menu.context.camera;
  const sources = ['left', 'right'].map(hand => input.inputSources.find(s => s.handedness === hand));
  if (sources.some(s => !s)) throw new Error('Existing left AND right PC input wrappers required');
  if (sources.some(s => Object.hasOwn(s, '__reviewScriptedInput'))) throw new Error('Already attached');
  const saved = [], states = new Map(), pending = [], waiters = [];
  let attached = true, frames = 0;
  const check = () => {
    if (!attached || xr.session !== session || !xr.active) throw new Error('SCRIPTED attachment no longer active');
  };
  const patch = (source, key, descriptor) => {
    saved.push([source, key, Object.getOwnPropertyDescriptor(source, key)]);
    Object.defineProperty(source, key, { configurable: true, ...descriptor });
  };
  const vector = value => {
    if (!value || ![value.x, value.y, value.z].every(Number.isFinite)) throw new Error('Finite input position required');
    return camera.getLocalPosition().clone().set(value.x, value.y, value.z);
  };
  const emit = (source, type, frame) => {
    const event = { type, inputSource: source.inputSource, frame, inputLabel: 'SCRIPTED', isTrusted: false };
    source.fire(type, event); input.fire(type, source, event);
  };
  const edge = (source, kind, pressed, frame) => {
    const state = states.get(source), key = kind === 'select' ? 'selecting' : 'squeezing';
    if (!state || state[key] === pressed) return;
    state[key] = pressed;
    const button = state.gamepad.buttons[kind === 'select' ? 0 : 1];
    button.value = pressed ? 1 : 0; button.pressed = button.touched = pressed;
    if (pressed) emit(source, `${kind}start`, frame);
    else { emit(source, kind, frame); emit(source, `${kind}end`, frame); }
  };
  function detach() {
    if (!attached) return;
    // Release held PC inputs, but never dispatch fake native XRSession events.
    for (const source of sources) for (const kind of ['select', 'squeeze']) edge(source, kind, false, undefined);
    attached = false;
    xr.off('update', onUpdate); xr.off('end', detach); input.off('remove', onRemove);
    pending.length = 0;
    for (const waiter of waiters.splice(0)) waiter.reject(new Error('SCRIPTED input detached'));
    for (const [source, key, descriptor] of saved.reverse()) {
      if (descriptor) Object.defineProperty(source, key, descriptor); else delete source[key];
    }
  }
  function onRemove(source) { if (sources.includes(source)) detach(); }
  function onUpdate(frame) {
    if (xr.session !== session || frame.session !== session) { detach(); return; }
    frames++;
    for (const [source, kind, pressed] of pending.splice(0)) edge(source, kind, pressed, frame);
    for (let i = waiters.length - 1; i >= 0; i--) if (frames >= waiters[i].target) waiters.splice(i, 1)[0].resolve(frames);
  }
  try {
    for (const source of sources) {
      const state = { position: camera.getLocalPosition().clone(), rotation: camera.getLocalRotation().clone(),
        origin: camera.getPosition().clone(), selecting: false, squeezing: false,
        gamepad: { mapping: 'xr-standard', buttons: Array.from({ length: 2 }, () => ({ value: 0, pressed: false, touched: false })), axes: [] } };
      states.set(source, state);
      patch(source, '__reviewScriptedInput', { value: 'SCRIPTED' });
      for (const [key, get] of Object.entries({ grip: () => true, hand: () => null, gamepad: () => state.gamepad,
        selecting: () => state.selecting, squeezing: () => state.squeezing })) patch(source, key, { get });
      for (const [key, fn] of Object.entries({ getLocalPosition: () => state.position, getLocalRotation: () => state.rotation,
        getPosition: () => camera.parent ? camera.parent.getWorldTransform().transformPoint(state.position, state.origin) : state.origin.copy(state.position),
        getRotation: () => camera.parent ? camera.parent.getRotation().clone().mul(state.rotation) : state.rotation })) patch(source, key, { value: fn });
    }
    xr.on('update', onUpdate); xr.on('end', detach); input.on('remove', onRemove);
  } catch (error) { detach(); throw error; }
  const sourceFor = hand => {
    check(); const source = sources.find(s => s.handedness === hand);
    if (!source) throw new Error('Expected left or right'); return source;
  };
  return {
    inputLabel: 'SCRIPTED', session,
    capabilities: { controllerGrips: true, pcInputEvents: true,
      nativeMenuAim: typeof xr._referenceSpace?.getOffsetReferenceSpace === 'function' && typeof globalThis.XRRigidTransform === 'function', physicalTracking: false },
    pose(hand, position, orientation = { x: 0, y: 0, z: 0, w: 1 }) {
      const state = states.get(sourceFor(hand));
      if (![orientation.x, orientation.y, orientation.z, orientation.w].every(Number.isFinite) || Math.hypot(orientation.x, orientation.y, orientation.z, orientation.w) === 0) throw new Error('Finite nonzero input orientation required');
      state.position.copy(vector(position)); state.rotation.set(orientation.x, orientation.y, orientation.z, orientation.w).normalize();
    },
    tPose({ halfSpan = 0.75, shoulderDrop = 0.22 } = {}) {
      check(); if (![halfSpan, shoulderDrop].every(Number.isFinite)) throw new Error('Finite T-pose dimensions required');
      const head = camera.getLocalPosition();
      for (const hand of ['left', 'right']) this.pose(hand, { x: head.x + (hand === 'left' ? -halfSpan : halfSpan), y: head.y - shoulderDrop, z: head.z });
      // Head height is untouched. Native calibration may refuse this pose.
    },
    button(hand, kind, pressed) {
      if (!['select', 'squeeze'].includes(kind) || typeof pressed !== 'boolean') throw new Error('Expected select/squeeze and boolean');
      pending.push([sourceFor(hand), kind, pressed]); // applied on NEXT actual native XR update
    },
    waitFrames(count) {
      check(); if (!Number.isSafeInteger(count) || count < 1) throw new Error('Positive native frame count required');
      return new Promise((resolve, reject) => waiters.push({ target: frames + count, resolve, reject }));
    },
    ray(hand, position, orientation = { x: 0, y: 0, z: 0, w: 1 }) {
      const source = sourceFor(hand), state = states.get(source), base = xr._referenceSpace;
      if (typeof base?.getOffsetReferenceSpace !== 'function' || typeof globalThis.XRRigidTransform !== 'function') {
        throw new Error('Missing seam: native offset reference spaces unavailable');
      }
      const p = vector(position);
      if (![orientation.x, orientation.y, orientation.z, orientation.w].every(Number.isFinite) || Math.hypot(orientation.x, orientation.y, orientation.z, orientation.w) === 0) throw new Error('Finite nonzero ray orientation required');
      const q = camera.getLocalRotation().clone().set(orientation.x, orientation.y, orientation.z, orientation.w).normalize();
      // A real native XRReferenceSpace (an XRSpace), not an invented targetRaySpace
      // or a patched XRFrame.getPose. Keep the actual native input-source identity:
      // PC's native event lookup compares inputSource by strict equality.
      const space = base.getOffsetReferenceSpace(new globalThis.XRRigidTransform(
        { x: p.x, y: p.y, z: p.z }, { x: q.x, y: q.y, z: q.z, w: q.w }));
      if (!state.rayPatched) {
        try { patch(source.inputSource, 'targetRaySpace', { get: () => state.raySpace }); }
        catch (error) { throw new Error(`Native input targetRaySpace cannot be shadowed: ${error.message}`); }
        state.rayPatched = true;
      }
      state.raySpace = space;
      return { inputLabel: 'SCRIPTED', rayData: 'fixture-offset-reference-space', nativeOffsetSpace: true, physicalControllerTruth: false };
    },
    aim(name, hand = 'right') {
      sourceFor(hand);
      let target = name === 'exit-vr' ? menu.exitVr : menu.targets?.find(t => t.name === name)?.hit;
      if (!target) {
        const part = [...(integration.round5?.kit?.items ?? [])].find(p => p.key === name && p.alive && !p.removing && !p.hidden);
        // Match the standing runner's native-part readiness; do not aim a stale,
        // hidden, disabled or not-yet-interactive shared-kit part.
        if (!(part && part.show >= 0.99 && part.want === 1 && !menu.moving &&
          (typeof part.onSelect !== 'function' || part.target?.live === true) && !part.disabled)) {
          throw new Error(`No ready native kit target: ${name}`);
        }
        target = part.root;
      }
      if (!target?.getPosition) throw new Error(`No live native menu target: ${name}`);
      const rig = menu.rig ?? camera.parent;
      if (!rig?.getWorldTransform) throw new Error('Native rig world transform unavailable');
      const localTarget = rig.getWorldTransform().clone().invert().transformPoint(target.getPosition(), camera.getLocalPosition().clone());
      const head = camera.getLocalPosition();
      const origin = vector({ x: head.x + (hand === 'left' ? -0.18 : 0.18), y: head.y - 0.35, z: head.z - 0.25 });
      const direction = localTarget.sub(origin);
      if (direction.length() === 0) throw new Error('Ray origin equals target');
      direction.normalize();
      const q = camera.getLocalRotation().clone();
      if (direction.z > 0.999999) q.set(0, 1, 0, 0);
      else q.set(direction.y, -direction.x, 0, 1 - direction.z).normalize();
      return this.ray(hand, origin, q);
    },
    snapshot() { return { inputLabel: 'SCRIPTED', attached, frames, sameSession: xr.session === session,
      physicalControllerTruth: false,
      sources: sources.map(s => ({ id: s.id, hand: s.handedness, selecting: s.selecting, squeezing: s.squeezing,
        rayData: attached && states.get(s).rayPatched ? 'SCRIPTED fixture-offset-reference-space' : 'native targetRaySpace unmodified' })) }; },
    detach
  };
}
