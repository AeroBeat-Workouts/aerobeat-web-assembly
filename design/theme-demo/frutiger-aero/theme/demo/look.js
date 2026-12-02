// Aero's existing review reset button around the shared preview camera controller.
// Other demos use mountPreviewLook directly; no camera/input controller is copied here.
import { mountPreviewLook } from '@aerobeat/menu';

/** Mount the existing Aero reset UI, retaining left-button scenery drag compatibility. */
export function mountDragLook(menu, { button = true } = {}) {
  const look = mountPreviewLook(menu, { leftButton: true });
  let resetBt = null;
  if (button) {
    resetBt = document.createElement('button');
    resetBt.className = 'aerobeat-reset-view';
    resetBt.textContent = 'Reset view';
    Object.assign(resetBt.style, { position: 'fixed', left: '16px', bottom: '16px', zIndex: '10', padding: '10px 18px',
      font: '600 15px system-ui, sans-serif', color: '#0B3470', background: 'rgba(255,255,255,0.85)', border: '0', borderRadius: '20px', cursor: 'pointer' });
    resetBt.hidden = true;
    resetBt.addEventListener('click', look.reset);
    document.body.appendChild(resetBt);
  }
  const sync = () => { if (resetBt) resetBt.hidden = !look.looking; };
  menu.app.on('update', sync);
  return {
    reset: look.reset,
    get yaw() { return look.yaw; },
    get pitch() { return look.pitch; },
    get looking() { return look.looking; },
    destroy() { menu.app.off('update', sync); resetBt?.remove(); look.dispose(); },
  };
}
