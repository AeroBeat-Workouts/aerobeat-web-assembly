// One state picker for all screens. Screen builders register actions, never extra state controls.
const actions = new Map();
const providers = new Map();

/** Register an action while building the current screen; null is omitted by main's reveal. */
export function demoAction({ name, label, onSelect, group = 'Screen' }) {
  actions.set(name, { name, label, onSelect, group });
  return null;
}

/** Extend a screen (or '*') without modifying the picker. Provider receives the build context
 * and returns [{name, label, onSelect, group?}]. Labels may be functions for current values.
 * Returns an unregister callback. */
export function registerDemoStates(screen, provider) {
  if (!providers.has(screen)) providers.set(screen, new Set());
  providers.get(screen).add(provider);
  return () => providers.get(screen)?.delete(provider);
}

export function createDemoPicker({ kit, menu, nav, state, button, getWebcamHold, setWebcamHold, setAccount = account => { state.account = account; } }) {
  let parts = [], muted = [], page = 0, vrButton = null, current = null;
  const text = value => typeof value === 'function' ? value() : value;
  function close() {
    for (const p of parts) kit.remove(p);
    parts = [];
    for (const target of muted) if (menu.hands.targets.includes(target)) target.disabled = false;
    muted = [];
    button.setAttribute('aria-expanded', 'false');
  }
  function foreground(part) {
    for (const material of part.mats) { material.depthTest = false; material.depthWrite = false; material.update(); }
    return part;
  }
  function open(nextPage = 0) {
    close(); page = nextPage;
    const choices = [
      ...['guest', 'free', 'premium'].map((account, i) => ({ name: `account-${account}`, group: 'Athlete',
        label: `${['Guest', 'Free', 'Pro'][i]}${state.account === account ? ' · selected' : ''}`,
        onSelect: () => { setAccount(account); state.chrome?.rebuild(); nav.refresh(); } })),
      { name: 'account-admin', group: 'Athlete', label: `Admin${state.admin ? ' · on' : ' · off'}`,
        onSelect: () => { state.admin = !state.admin; nav.refresh(); } },
      // Mouse, touch and VR always select on a click. This only lets the mouse stand in for webcam wrists.
      { name: 'interaction', group: 'Interaction', label: menu.xr.active ? 'VR · tracked input' : `Selection · ${getWebcamHold() ? 'Webcam hold (mouse as wrists)' : 'Click'}`,
        onSelect: () => { if (!menu.xr.active) setWebcamHold(!getWebcamHold()); } },
      ...actions.values(),
    ];
    const pageSize = 8, pages = Math.max(1, Math.ceil(choices.length / pageSize));
    page = Math.min(page, pages - 1);
    parts.push(foreground(kit.add({ kind: 'panel', name: 'demo-panel', x: 800, y: 490, w: 1060, h: 760, depth: 1.15, order: 500, label: '' })));
    const add = (name, label, x, y, w, onSelect, extra = {}) => {
      const p = foreground(kit.add({ kind: 'pill', name, label, x, y, w, h: 64, size: 18, depth: 1.05, order: 510, onSelect, ...extra }));
      parts.push(p); return p;
    };
    add('demo-title', `Demo · ${page + 1} of ${pages}`, 800, 180, 520);
    choices.slice(page * pageSize, (page + 1) * pageSize).forEach((action, i) => {
      add(`demo-${action.name}`, text(action.label), 800, 268 + i * 64, 920, () => {
        close(); action.onSelect?.();
        // Actions may redraw a part rather than navigate. Refresh their current labels on next open.
      }, { h: 54, size: 17 });
    });
    if (pages > 1) {
      add('demo-prev', 'Previous', 530, 820, 240, () => open((page + pages - 1) % pages));
      add('demo-next', 'Next', 1070, 820, 240, () => open((page + 1) % pages));
    }
    add('demo-close', 'Close', 800, 820, 220, close);
    muted = menu.hands.targets.filter(t => !t.disabled && !parts.some(p => p.id === t.name));
    for (const target of muted) target.disabled = true;
    kit.reveal(parts, { delay: 0, stagger: 0 });
    button.setAttribute('aria-expanded', 'true');
  }
  function sync() {
    button.hidden = menu.xr.active;
    if (vrButton) kit.remove(vrButton);
    vrButton = null;
    if (menu.xr.active) {
      // In the VR frame's left margin beside the header bar (kit.layout), never over the centre panel or bars.
      const L = kit.layout, w = 200, x = Math.min(L.left + 24 + w / 2, L.centre.left - 24 - w / 2);
      vrButton = kit.add({ kind: 'pill', name: 'demo-open', label: 'Demo', x, y: L.headerY, w, h: 64, keep: true, onSelect: () => open() });
      kit.reveal([vrButton], { delay: 0 });
    }
  }
  const toggle = () => parts.length ? close() : open();
  const escape = e => { if (e.key === 'Escape') close(); };
  button.addEventListener('click', toggle);
  window.addEventListener('keydown', escape);
  const offXr = menu.xr.onChange(() => { close(); sync(); });
  sync();
  return {
    begin(context) { close(); actions.clear(); current = context; },
    ready() {
      for (const key of ['*', current.nav.current]) for (const provider of providers.get(key) ?? []) {
        for (const action of provider(current) ?? []) demoAction(action);
      }
    },
    open, close,
    get actions() { return [...actions.values()]; },
    destroy() { close(); offXr(); if (vrButton) kit.remove(vrButton); button.removeEventListener('click', toggle); window.removeEventListener('keydown', escape); },
  };
}
