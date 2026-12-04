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
    const capacityStopped = snapshot?.state === 'failed' && snapshot?.error === 'capacity_limit';
    const limited = snapshot?.recordingLimitReached === true || capacityStopped;
    const pauseUnsupported = snapshot?.state === 'paused' && snapshot?.pauseSupported === false;
    const budgetMessage = snapshot?.analysis?.status === 'unavailable' && snapshot.analysis.reason === 'monthly_compute_budget'
      ? snapshot.analysis.message : '';
    const active = Boolean(snapshot?.sessionId && (['scheduled','recording','paused','saving'].includes(snapshot.state)
      || (budgetMessage && snapshot.state === 'ready') || capacityStopped || (limited && ['saved','ended'].includes(snapshot.state))));
    const start = snapshot?.scheduledStartMs ?? snapshot?.actualStartMs;
    const seconds = Number.isFinite(start) && Number.isFinite(snapshot?.offsetMs) ? Math.max(0, Math.floor((now() + snapshot.offsetMs - start) / 1000)) : 0;
    const elapsed = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    const remaining = snapshot?.recordingLimitRemainingMs;
    const countdown = !limited && Number.isFinite(remaining) && remaining >= 0 && remaining <= 60000;
    const left = Math.ceil(remaining / 1000);
    const countdownText = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    const label = snapshot?.state === 'saving' ? 'Saving video…' : limited ? 'Recording stopped'
      : snapshot?.state === 'ready' ? 'Camera ready' : countdown ? `REC · ${countdownText} left` : snapshot?.state === 'scheduled' ? 'REC starts soon' : `${pauseUnsupported ? 'REC continues' : snapshot?.state === 'paused' ? 'REC paused' : 'REC'} ${elapsed}`;
    const endLabel = snapshot?.cameraOnly ? 'End camera' : 'End workout';
    const sub = capacityStopped ? 'Storage limit reached' : limited ? 'Workout continues' : snapshot?.state === 'saving' ? 'Feedback is loading'
      : pauseUnsupported && !snapshot?.cameraOnly ? 'Pause unsupported' : countdown && snapshot?.state === 'paused' ? `Paused · ${endLabel}` : endLabel;
    const signature = `${active}/${snapshot?.state}/${label}/${sub}/${budgetMessage}`;
    if (signature !== last) {
      last = signature;
      part.set({ hidden: !active, disabled: !['recording','paused'].includes(snapshot?.state), label, sub,
        // Same native status pill/geometry/target in Home, quiet-camera and gameplay/XR.
        // Keep the local/global End caption AND the exact upfront warning visible together.
        draw: budgetMessage ? (g, width) => {
          const { T } = kit.draw;
          T(g, label, width / 2, 30, { size: 21, align: 'center', max: width - 24 });
          T(g, sub, width / 2, 54, { size: 16, weight: 400, align: 'center', max: width - 24 });
          T(g, budgetMessage, width / 2, 84, { size: 13, weight: 400, align: 'center', max: width - 24 });
        } : undefined });
    }
  }
  menu.app.on('update', update);
  function dispose() { if (disposed) return; disposed = true; menu.app.off('update', update); offDestroy(); kit.dispose(); }
  const offDestroy = menu.onDestroy(dispose);
  return { dispose };
}
