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

export function createDemoPicker({ kit, menu, nav, state, backToPreShell, getWebcamHold, setWebcamHold, setAccount = account => { state.account = account; } }) {
  let parts = [], muted = [], page = 0, vrButton = null, current = null;
  const text = value => typeof value === 'function' ? value() : value;
  function close() {
    for (const p of parts) kit.remove(p);
    parts = [];
    for (const target of muted) if (menu.hands.targets.includes(target)) target.disabled = false;
    muted = [];
    for (const link of document.querySelectorAll('[data-demo-options]')) link.setAttribute('aria-expanded', 'false');
  }
  function open(nextPage = 0) {
    close(); page = nextPage;
    const emulator = !menu.xr.active && document.querySelector('[data-demo-options="emulator"]');
    const choices = [
      { name: 'pre-shell', label: 'Back to pre-shell', onSelect: backToPreShell },
      ...(emulator ? [{ name: 'emulator', label: emulator.textContent.trim(), onSelect: () => {
        window.open(emulator.href, emulator.target || '_self', 'noopener');
      } }] : []),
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
    // Declarative kit overlay (kit 59573b8): skips world depth and survives the kit's per-frame material policy.
    parts.push(kit.add({ kind: 'panel', name: 'demo-panel', x: 800, y: 490, w: 1060, h: 760, depth: 1.15, order: 500, label: '', overlay: true }));
    const add = (name, label, x, y, w, onSelect, extra = {}) => {
      const p = kit.add({ kind: 'pill', name, label, x, y, w, h: 64, size: 18, depth: 1.05, order: 510, onSelect, overlay: true, ...extra });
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
    for (const link of document.querySelectorAll('[data-demo-options]')) link.setAttribute('aria-expanded', 'true');
  }
  function sync() {
    if (vrButton) kit.remove(vrButton);
    vrButton = null;
    if (menu.xr.active) {
      // In the VR frame's left margin beside the header bar (kit.layout), never over the centre panel or bars.
      const L = kit.layout, w = 200, x = Math.min(L.left + 24 + w / 2, L.centre.left - 24 - w / 2);
      vrButton = kit.add({ kind: 'pill', name: 'demo-open', label: 'Demo', x, y: L.headerY, w, h: 64, keep: true, onSelect: () => open() });
      kit.reveal([vrButton], { delay: 0 });
    }
  }
  // Latest's loader keeps only its anchor and sets the exit URL at DOMContentLoaded.
  async function wireBanner() {
    const banner = document.getElementById('aerobeat-latest-banner');
    const link = banner?.querySelector('a');
    if (!link || link.dataset.demoOptions) return;
    link.dataset.demoOptions = 'emulator';
    link.setAttribute('aria-expanded', String(parts.length > 0));
    const metadata = await fetch('./latest.json', { cache: 'no-store' })
      .then(response => response.ok ? response.json() : null).catch(() => null);
    if (!/^[a-f0-9]{8,40}$/i.test(metadata?.source)) return;
    const build = document.createElement('a');
    build.href = '#demo-options';
    build.dataset.demoOptions = 'build';
    build.style.cssText = 'pointer-events:auto;color:inherit';
    build.textContent = metadata.source.slice(0, 8);
    build.setAttribute('aria-expanded', String(parts.length > 0));
    banner.prepend(build);
  }
  if (document.readyState !== 'complete' && !performance.getEntriesByType('navigation')[0]?.domContentLoadedEventEnd) {
    window.addEventListener('DOMContentLoaded', wireBanner, { once: true });
  } else wireBanner();
  const toggle = e => {
    if (menu.xr.active || !e.target.closest?.('[data-demo-options]')) return;
    e.preventDefault();
    if (parts.length) close(); else open();
  };
  const escape = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('click', toggle);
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
    get isOpen() { return parts.length > 0; },
    destroy() { close(); offXr(); if (vrButton) kit.remove(vrButton); document.removeEventListener('click', toggle); window.removeEventListener('keydown', escape); },
  };
}
