// @ts-check
import { createKit } from '../menu/kit/index.js';

/** Persistent native-kit recording notice; uses the existing world and XR input. */
export function createWorkoutRecordingIndicator({ menu, getSnapshot, onEnd, now = () => performance.now() }) {
  const kit = createKit(menu, menu.context.pc);
  const part = kit.add({ kind: 'pill', key: 'workout-recording-status', name: 'workout-recording-status',
    x: 1450, y: 720, w: 280, h: 104, depth: 1.6, label: 'REC', sub: 'End workout', hidden: true,
    onSelect: () => { const snapshot = getSnapshot(); if (['recording','paused'].includes(snapshot?.state)) onEnd(); } });
  let last = '', disposed = false;
  function update() {
    if (disposed) return;
    const snapshot = getSnapshot();
    const active = Boolean(snapshot?.sessionId && ['scheduled','recording','paused','saving'].includes(snapshot.state));
    const start = snapshot?.actualStartMs ?? snapshot?.scheduledStartMs;
    const seconds = Number.isFinite(start) && Number.isFinite(snapshot?.offsetMs) ? Math.max(0, Math.floor((now() + snapshot.offsetMs - start) / 1000)) : 0;
    const elapsed = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    const label = snapshot?.state === 'saving' ? 'Saving video…' : snapshot?.state === 'scheduled' ? 'REC starts soon' : `${snapshot?.state === 'paused' ? 'REC paused' : 'REC'} ${elapsed}`;
    const signature = `${active}/${label}`;
    if (signature !== last) {
      last = signature;
      part.set({ hidden: !active, disabled: !['recording','paused'].includes(snapshot?.state), label,
        sub: snapshot?.state === 'saving' ? 'Feedback is loading' : 'End workout' });
    }
  }
  menu.app.on('update', update);
  function dispose() { if (disposed) return; disposed = true; menu.app.off('update', update); offDestroy(); kit.dispose(); }
  const offDestroy = menu.onDestroy(dispose);
  return { dispose };
}
