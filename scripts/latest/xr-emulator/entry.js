// Desktop "faux VR" for the latest review pages (?vr=emulate or ?view=vr-desktop): IWER emulates a Quest 3,
// so the app runs its real WebXR path and layout. DevUI renders it; we add mouse drag-look and controller aim.
import { XRDevice, metaQuest3 } from 'iwer';
import { DevUI } from '@iwer/devui';
const device = new XRDevice(metaQuest3);
device.installRuntime({ forceInstall: true });
// On software GL (SwiftShader/llvmpipe) the AeroBeat pages render on demand (~20 fps), and IWER's default
// per-frame clear then shows black on every frame the app skips. The apps clear before each draw, so
// IWER's documented on-demand setting is safe: skipped frames keep showing the last drawn image.
device.frameClearEnabled = false;
device.installDevUI(DevUI);
window.__xrDevice = device;

// Mouse controls while an emulated session is active (DevUI otherwise needs pointer-lock "play mode"):
//   drag (left or right button) = look around; the scene follows the cursor ("grab the world").
//   hover = the right controller aims at the cursor; left click without dragging = right trigger.
// DevUI writes xrDevice.quaternion from its own camera rig every frame, so we turn the rig, not the device.
// Presses near a controller gizmo and on DevUI panels / page buttons are left to DevUI and the page.
const devui = device.devui;
const layer = devui.inputLayer;
const V = layer.vec3.constructor;
const FWD = new V(0, 0, -1), aim = new V(), tmp = new V();
const AIM_DEPTH = 2.5; // metres: the right controller aims at the point this far along the cursor ray
let drag = null;

const active = () => device.activeSession && !layer.isPointerLocked && !layer.isInProgrammaticMode;
const onScene = (e) => e.target === devui.devUICanvas || (e.target && e.target.tagName === 'CANVAS');
const rect = () => devui.devUICanvas.getBoundingClientRect();
const nearGizmo = (e) => {
  const r = rect();
  for (const h of layer.transformHandles.values()) {
    if (!h.visible) continue;
    h.getWorldPosition(tmp).project(layer.camera);
    if (tmp.z > 1) continue;
    const x = r.left + (tmp.x + 1) / 2 * r.width, y = r.top + (1 - tmp.y) / 2 * r.height;
    if (Math.hypot(x - e.clientX, y - e.clientY) < 48) return true;
  }
  return false;
};
const aimRight = (e) => {
  const h = layer.transformHandles.get('right');
  if (!h || !device.controllers.right) return;
  const r = rect(), ty = Math.tan(device.fovy / 2), tx = ty * r.width / r.height;
  aim.set(((e.clientX - r.left) / r.width * 2 - 1) * tx, (1 - (e.clientY - r.top) / r.height * 2) * ty, -1)
    .multiplyScalar(AIM_DEPTH).sub(h.position).normalize();
  h.quaternion.setFromUnitVectors(FWD, aim);
};
const swallow = (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); };

addEventListener('pointerdown', (e) => {
  if (!active() || !onScene(e) || (e.button !== 0 && e.button !== 2) || nearGizmo(e)) return;
  swallow(e);
  drag = { id: e.pointerId, button: e.button, x: e.clientX, y: e.clientY, moved: 0 };
}, true);

addEventListener('pointermove', (e) => {
  if (!active()) { drag = null; return; }
  if (!drag) { if (onScene(e) && !nearGizmo(e)) aimRight(e); return; }
  if (e.pointerId !== drag.id) return;
  swallow(e);
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
  if (drag.moved < 5) return;
  const k = device.fovy / rect().height; // radians per pixel: the scene tracks the cursor
  layer.playerRig.rotation.y += dx * k;
  layer.cameraRig.rotation.x = Math.max(-1.4, Math.min(1.4, layer.cameraRig.rotation.x + dy * k));
}, true);

const endDrag = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  swallow(e);
  const click = drag.button === 0 && drag.moved < 5 && e.type === 'pointerup';
  drag = null;
  const right = device.controllers.right;
  if (!click || !right || !active()) return;
  aimRight(e);
  right.updateButtonValue('trigger', 1);
  setTimeout(() => right.updateButtonValue('trigger', 0), 120); // span several frames so the app sees both edges
};
addEventListener('pointerup', endDrag, true);
addEventListener('pointercancel', endDrag, true);
addEventListener('contextmenu', (e) => { if (active() && onScene(e)) e.preventDefault(); }, true);

// Quest 3 view: eye height is IWER's standing default (1.6 m). The field of view matches one Quest 3 eye
// (about 104° wide, 96° tall) at the headset's angular scale, cropped to the window's aspect.
const Q3_H = 104 * Math.PI / 180, Q3_V = 96 * Math.PI / 180;
const fitFov = () => { device.fovy = Math.min(Q3_V, 2 * Math.atan(Math.tan(Q3_H / 2) * innerHeight / innerWidth)); };
fitFov();
addEventListener('resize', fitFov);

// Keep DevUI out of the way: the controller panels and the 3D move/rotate gizmos stay hidden
// until "Emulator controls" (top right) is toggled. The toolbar (incl. exit VR) stays visible.
let showControls = /[?&]devui=1\b/.test(location.search);  // handles hidden unless ?devui=1 or the toggle
devui.devUIContainer.shadowRoot.appendChild(Object.assign(document.createElement('style'), {
  textContent: ':host(.abx-min) [style*="bottom: 8px"] { display: none !important; }',
}));
for (const h of layer.transformHandles.values()) {
  const update = h.update.bind(h);
  h.update = (...a) => { if (!showControls) h.visible = false; return update(...a); };
}
const toggle = Object.assign(document.createElement('button'), { type: 'button' });
toggle.style.cssText = 'position:fixed;top:8px;right:8px;z-index:2147483646;display:none;padding:4px 10px;border-radius:10px;'
  + 'border:0;background:rgba(11,53,80,.82);color:#fff;font:600 12px system-ui,sans-serif;cursor:pointer';
const applyControls = () => {
  devui.devUIContainer.classList.toggle('abx-min', !showControls);
  toggle.textContent = showControls ? 'Hide emulator controls' : 'Emulator controls';
  const label = document.getElementById('aerobeat-latest-banner'); if (label) label.style.bottom = showControls && device.activeSession ? `${Math.max(8, innerHeight - (Math.min(...[...devui.devUIContainer.shadowRoot.querySelectorAll('[style*="bottom: 8px"]')].map((e) => e.getBoundingClientRect().top).filter((t) => t > 0), innerHeight - 340)) + 8)}px` : '8px';
};
toggle.onclick = () => { showControls = !showControls; applyControls(); };
applyControls();
addEventListener('DOMContentLoaded', applyControls);  // label exists only after parse
setInterval(() => { if (showControls && device.activeSession) applyControls(); }, 1000);  // panels mount on XR entry
const addToggle = () => document.body.appendChild(toggle);
document.body ? addToggle() : addEventListener('DOMContentLoaded', addToggle);
setInterval(() => { toggle.style.display = device.activeSession ? 'block' : 'none'; }, 250);

// No auto-start: the page enters VR through its own first-run path (pick VR, then Enter VR), exactly as on
// a headset. The emulator only supplies the WebXR device.
