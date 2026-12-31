import { pointerEvidence } from './test-equipment-authoring.js';

// A finger owns its starting side until release, even when crossing the center.
// Keep the last position between strokes so lifting never creates a return swing.
export function bindPointerWorkout(canvas, renderer, mode, activeHand, generation) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const previousAction = canvas.style.touchAction;
  canvas.style.touchAction = 'none';
  const owners = new Map();
  const points = { left: { x: 0, y: .5 }, right: { x: 1, y: .5 } };
  const sourceIdentity = `${mode}:${generation}`;
  let frameSequence = 0;
  function move(event) {
    const hand = mode === 'mouse' ? (event.pointerType === 'mouse' && (activeHand || 'right')) : owners.get(event.pointerId);
    if (!hand) return;
    const point = renderer.projectDebugEquipmentAnchor(event.clientX, event.clientY);
    if (point) points[hand] = point;
  }
  canvas.addEventListener('pointerdown', event => {
    if (mode === 'touch') {
      if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
      const rect = canvas.getBoundingClientRect();
      const hand = activeHand || (event.clientX < rect.left + rect.width / 2 ? 'left' : 'right');
      if ([...owners.values()].includes(hand)) return;
      owners.set(event.pointerId, hand);
      canvas.setPointerCapture(event.pointerId);
    }
    move(event);
  }, options);
  canvas.addEventListener('pointermove', move, options);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, event => owners.delete(event.pointerId), options);
  }
  return {
    sample(timestampMs) {
      const anchors = ['left', 'right'].map(side => ({ anchor: `${side}_wrist`, ...points[side] }));
      const input = pointerEvidence({ anchors }, { frameSequence: ++frameSequence, timestampMs, sourceIdentity, calibrationId: `${sourceIdentity}:grid` });
      return Object.freeze({ ...input, anchors: input.latestEvidence.anchors, tracking: Object.freeze({ ...input.tracking, allRequiredAnchorsVisible: true, anchorsFrozen: false, degradedAnchors: Object.freeze([]) }), retainedGeometryDimmed: false });
    },
    dispose() {
      controller.abort();
      canvas.style.touchAction = previousAction;
    }
  };
}
