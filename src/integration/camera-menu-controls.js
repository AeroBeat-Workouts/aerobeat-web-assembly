// @ts-check
// Device-local menu preference only. Native body calibration and gameplay never read this key.
export const CAMERA_MENU_CONTROLS_KEY = 'aerobeat.cameraMenuControls.v1';
// Keep the stored ID: this disables camera gestures, not native touch or mouse input.
export const DEFAULT_CAMERA_MENU_CONTROL = 'mouse-only';
export const CAMERA_MENU_CONTROLS_SETTING = Object.freeze({ id: 'camera-menu-controls', label: 'Experiments', disabled: false, locked: false });
export const CAMERA_MENU_CONTROL_OPTIONS = Object.freeze([
  Object.freeze({ id: 'mouse-only', label: 'Off', description: 'Use the mouse on desktop or touch on mobile. Camera tracking stays on for workouts.', enabled: true }),
  Object.freeze({ id: 'two-hand-hold', label: 'Two-Hand Hold', description: 'Hold both hands on a target to select.', enabled: true }),
  Object.freeze({ id: 'point-swipe', label: 'Point & Swipe', description: 'Point with either hand, then swipe down to select.', enabled: true }),
  Object.freeze({ id: 'one-hand-hold', label: 'One-Hand Hold', description: 'Hold one hand a little longer to select.', enabled: true }),
  Object.freeze({ id: 'wrist-confirm-left', label: 'Wrist + Confirm (Left)', description: 'Hold your left wrist on a target, then move your right wrist to Confirm.', enabled: true }),
  Object.freeze({ id: 'wrist-confirm-right', label: 'Wrist + Confirm (Right)', description: 'Hold your right wrist on a target, then move your left wrist to Confirm.', enabled: true })
]);

/** @param {unknown} value */
export function isCameraMenuControl(value) {
  return CAMERA_MENU_CONTROL_OPTIONS.some(option => option.id === value);
}

/** @param {{storage: {getItem:(key:string)=>string|null, setItem:(key:string,value:string)=>void}|null}} options */
export function createCameraMenuControls({ storage }) {
  let selected = DEFAULT_CAMERA_MENU_CONTROL;
  try {
    const stored = JSON.parse(storage?.getItem(CAMERA_MENU_CONTROLS_KEY) ?? 'null');
    if (isCameraMenuControl(stored)) selected = stored;
  } catch { /* Unavailable/invalid local storage retains the product default. */ }
  return {
    get value() { return selected; },
    /** @param {unknown} id */
    set(id) {
      if (!isCameraMenuControl(id)) return false;
      selected = /** @type {string} */ (id);
      try { storage?.setItem(CAMERA_MENU_CONTROLS_KEY, JSON.stringify(selected)); } catch { /* Still usable for this page. */ }
      return true;
    },
    model() {
      return { title: 'Experiments', experiment: 'Webcam Menu Controls', subtitle: null, value: selected, enabled: true,
        options: CAMERA_MENU_CONTROL_OPTIONS, error: null };
    }
  };
}
