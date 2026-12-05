// @ts-check
// Account/setup presentation only. Approved Round5 810b438 / index-CCDNW_zl.
// The host supplies real entitlements, controller state and completed-selection actions.
// No auth, persistence, input listeners, navigation or kit/world ownership lives here.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const GEOMETRY = ['kind', 'x', 'y', 'w', 'h', 'depth', 'corner'];

/** Reconcile content in place; replace geometry through the kit's remove/add contract.
 * update takes a complete next view, not a state patch. Removed screens cannot resurrect.
 */
function presenter(kit, initialView, actions, build) {
  const parts = [], byKey = new Map();
  let removed = false;
  function update(view) {
    if (removed) return;
    const definitions = build(kit, view, actions), retained = new Set();
    for (const definition of definitions) {
      const spec = { hidden: false, disabled: false, locked: false, accent: false, onSelect: undefined, ...definition };
      spec.key = spec.name;
      retained.add(spec.key);
      let part = byKey.get(spec.key);
      if (part && GEOMETRY.some((key) => part[key] !== spec[key])) {
        kit.remove(part); byKey.delete(spec.key); part = null;
      }
      if (part) part.set(spec);
      else { part = kit.add(spec); byKey.set(spec.key, part); }
    }
    for (const [key, part] of byKey) if (!retained.has(key)) { kit.remove(part); byKey.delete(key); }
    parts.splice(0, parts.length, ...definitions.map((spec) => byKey.get(spec.name)));
  }
  update(initialView);
  return { parts, update,
    reveal(options) { if (!removed) kit.reveal(parts, options); },
    remove() { if (removed) return; removed = true; for (const part of parts) kit.remove(part); byKey.clear(); parts.length = 0; },
  };
}

function note(kit, name, x, y, w, h, text, size = 18) {
  return { kind: 'panel', name, x, y, w, h, depth: 1.8,
    draw(g, W, H) { kit.draw.T(g, text, W / 2, H / 2 + size * 0.36, { size, weight: 400, align: 'center', max: W - 40 }); } };
}
function heading(kit, title, sub = '', y = 110) {
  let width = 0;
  kit.draw.makeCanvas(1, 1, (g) => {
    g.font = `700 38px ${kit.tokens.typeface}`;
    const titleWidth = g.measureText(title).width;
    g.font = `400 21px ${kit.tokens.typeface}`;
    width = Math.min(1100, Math.max(titleWidth, sub ? g.measureText(sub).width : 0) + 72);
  });
  return { kind: 'panel', name: 'account-heading', x: 800, y, w: width, h: sub ? 104 : 70, depth: 1.9,
    draw(g, W) {
      kit.draw.T(g, title, W / 2, sub ? 50 : 48, { size: 38, align: 'center', max: W - 40 });
      if (sub) kit.draw.T(g, sub, W / 2, 84, { size: 21, weight: 400, align: 'center', max: W - 40 });
    } };
}
const back = (action, sub, disabled = false) => ({ kind: 'pill', name: 'back', corner: true, x: 300, y: 830, w: 320, h: 120, label: 'Back', sub, icon: 'back', disabled, onSelect: action });
function errorNote(kit, error, y = 740) {
  return { ...note(kit, 'account-error', 800, y, 1000, 56, error || ''), hidden: !error };
}
function row(kit, entry, x, y, w, action, saving) {
  return { kind: 'pill', name: 'account-' + entry.id, x, y, w, h: 66, depth: 1.75,
    locked: Boolean(entry.locked), disabled: Boolean(saving || entry.disabled), onSelect: action,
    draw(g, W, H) {
      const right = entry.value ? Math.min(160, W * 0.4) : entry.locked ? 54 : 30;
      kit.draw.T(g, entry.label, 28, entry.sub ? H / 2 - 2 : H / 2 + 7, { size: 20, max: W - 40 - right });
      if (entry.sub) kit.draw.T(g, entry.sub, 28, H / 2 + 20, { size: 14, weight: 400, color: kit.tokens.soft, max: W - 40 - right });
      if (entry.value) kit.draw.T(g, entry.value, W - 30, H / 2 + 7, { size: 18, weight: 400, align: 'right', color: kit.tokens.soft, max: right - 16 });
    } };
}

/** view.groups contains only real host destinations; no prototype settings are invented.
 * view.versionText is formatted from the host's existing release/compiled identity; unknown stays hidden.
 * Approved 0.1.3 delta: one read-only bottom line, shared by flat and VR.
 * actions: select(id), back(). Locked choices use the kit's completed-selection Premium prompt.
 */
export function renderSettings(kit, view, actions) {
  return presenter(kit, view, actions, (k, v, a) => [heading(k, 'Settings', '', 120),
    ...(v.groups || []).map((group, i) => ({ kind: 'bubble', name: 'settings-' + group.id,
      x: 520 + i % 3 * 280, y: 330 + Math.floor(i / 3) * 270, w: 220,
      label: group.label, sub: group.sub, icon: group.icon, locked: Boolean(group.locked),
      disabled: Boolean(v.saving || group.disabled), onSelect: () => a.select(group.id) })),
    errorNote(k, v.error),
    { ...note(k, 'settings-version', 800, 850, 640, 48, v.versionText || ''), hidden: !v.versionText },
    back(a.back, 'Home', v.saving)]);
}

/** view: signedIn, actual handle/tierLabel/ageLabel/scoreLabel/friendCode, rows, saving/error.
 * actions: select(id), signIn() (existing Cognito/device entry), back(). No fake progress/card data.
 */
export function renderAccount(kit, view, actions) {
  return presenter(kit, view, actions, (k, v, a) => {
    if (!v.signedIn) return [heading(k, 'Account', 'You are playing as a guest.', 140),
      { kind: 'pill', name: 'account-signin', x: 800, y: 330, w: 420, h: 80, accent: true, icon: 'account', label: 'Sign in', disabled: Boolean(v.saving), onSelect: a.signIn },
      { kind: 'panel', name: 'account-guest-note', x: 800, y: 470, w: 640, h: 110, depth: 1.8,
        draw(g, W) {
          k.draw.T(g, 'Signing in keeps your athlete score, streak and', W / 2, 46, { size: 19, weight: 400, align: 'center', max: W - 40 });
          k.draw.T(g, 'progress, and lets you add friends.', W / 2, 74, { size: 19, weight: 400, align: 'center', max: W - 40 });
        } }, errorNote(k, v.error), back(a.back, 'Home', v.saving)];
    return [heading(k, 'Account'),
      { kind: 'panel', name: 'account-card', x: 800, y: 250, w: 760, h: 120, depth: 1.8,
        draw(g, W) {
          const scoreWidth = v.scoreLabel ? k.draw.T(g, v.scoreLabel, W - 30, 52, { size: 20, align: 'right', max: 220 }) : 0;
          k.draw.T(g, v.handle || 'Your account', 30, 52, { size: 28, max: W - 90 - scoreWidth });
          k.draw.T(g, [v.tierLabel, v.friendCode && `friend code ${v.friendCode}`, v.ageLabel].filter(Boolean).join(' · '), 30, 84, { size: 18, weight: 400, max: W - 60 });
        } },
      ...(v.rows || []).map((entry, i) => row(k, entry, 600 + i % 2 * 400, 400 + Math.floor(i / 2) * 90, 360, () => a.select(entry.id), v.saving)),
      errorNote(k, v.error), back(a.back, 'Home', v.saving)];
  });
}

/** Approved birthday revision on the native kit; controller owns dates and saving.
 * Month is 1-based, day null is unknown; Save asks, only Yes confirms persistence.
 */
export function renderSetupBirthday(kit, view, actions) {
  return presenter(kit, view, actions, (k, v, a) => {
    const month = MONTHS[v.month - 1] || '';
    if (v.under13Notice === true) return [
      { kind: 'panel', name: 'age-guest-notice', x: 800, y: 380, w: 1120, h: 200,
        draw(g, W) {
          k.draw.T(g, 'You need to be 13 or older to have an AeroBeat account.', W / 2, 80, { size: 28, align: 'center' });
          k.draw.T(g, 'You can keep playing as a guest.', W / 2, 132, { size: 28, weight: 400, align: 'center' });
        } },
      { kind: 'pill', name: 'age-guest-continue', x: 800, y: 640, w: 380, h: 70,
        accent: true, label: 'Continue as guest', onSelect: a.cancel },
    ];
    const parts = [{ kind: 'panel', name: 'heading', x: 800, y: 120, w: 760, h: 70, depth: 1.9,
      draw(g, W) { k.draw.T(g, "When's your birthday?", W / 2, 48, { size: 38, align: 'center', max: W - 40 }); } }];
    const frozen = Boolean(v.saving || v.confirming);
    const button = (name, x, y, w, h, label, id, extra = {}) => ({ kind: 'pill', name, x, y, w, h, label, disabled: Boolean(v.saving), onSelect: () => a.action(id), ...extra });
    for (const row of [
      { key: 'month', y: 300, label: month, prev: 'prev', next: 'next', down: 'month-down', up: 'month' },
      { key: 'year', y: 420, label: String(v.year), prev: 'down', next: 'up', down: 'year-down', up: 'year-up' },
      { key: 'day', y: 540, label: v.day == null ? 'Day' : String(v.day), prev: 'prev', next: 'next', down: 'day-down', up: 'day-up' },
    ]) {
      parts.push({ kind: 'panel', name: `age-${row.key}-value`, x: 800, y: row.y, w: 260, h: 90, depth: 1.8,
        draw(g, W) { k.draw.T(g, row.label, W / 2, 57, { size: 34, align: 'center', max: W - 24 }); } });
      for (const b of [{ x: 600, label: '<', suffix: row.prev, id: row.down }, { x: 1000, label: '>', suffix: row.next, id: row.up }]) {
        parts.push(button(`age-${row.key}-${b.suffix}`, b.x, row.y, 80, 80, '', b.id, { disabled: frozen,
          draw(g, W) { k.draw.T(g, b.label, W / 2, 54, { size: 38, align: 'center', max: W - 24 }); } }));
      }
    }
    parts.push(button('age-year-down-10', 440, 420, 120, 60, '-10 y', 'year-down-10', { size: 18, disabled: frozen }),
      button('age-year-up-10', 1160, 420, 120, 60, '+10 y', 'year-up-10', { size: 18, disabled: frozen }));
    if (v.confirming) {
      const date = `${month}${v.day == null ? '' : ` ${v.day},`} ${v.year}`;
      parts.push({ kind: 'panel', name: 'age-confirm-card', x: 800, y: 640, w: 620, h: 76, depth: 1.7,
        draw(g, W) { k.draw.T(g, `${v.happyBirthday === true ? 'Happy birthday!' : 'Is this date correct?'} ${date}`, W / 2, 47, { size: 24, align: 'center', max: W - 48 }); } },
      button('age-change', 680, 720, 220, 62, 'Change', 'edit'),
      button('age-yes', 920, 720, 220, 62, v.saving ? 'Saving…' : 'Yes', 'confirm', { accent: true, disabled: Boolean(v.saving || v.invalidDate) }));
    } else parts.push(button('age-save', 800, 640, 300, 70, v.saving ? 'Saving…' : 'Save', 'save', { accent: true, disabled: Boolean(v.saving || v.invalidDate) }));
    if (v.error) parts.push({ kind: 'plate', name: 'age-error', x: 800, y: 220, w: 1120, h: 48,
      draw(g, W) { k.draw.T(g, v.error, W / 2, 31, { size: 22, weight: 400, align: 'center', max: W - 40 }); } });
    parts.push({ kind: 'pill', name: 'age-cancel', x: 800, y: 840, w: 240, h: 64, disabled: Boolean(v.saving), onSelect: a.cancel,
      draw(g, W) { k.draw.T(g, 'Cancel', W / 2, 42, { size: 28, align: 'center' }); } });
    return parts;
  });
}

/** Actual suggestion-only handle flow. Host owns suggestions/availability/errors/saving.
 * view {names,saving,error}; actions {pick(name),more(),cancel()}.
 * No prototype keyboard, dictation, discriminator, avatar step or extra registration fields.
 */
export function renderSetupHandle(kit, view, actions) {
  return presenter(kit, view, actions, (k, v, a) => [heading(k, 'Pick a handle', 'Pick a suggestion, or ask for more', 100),
    ...(v.names || []).slice(0, 3).map((name, i) => ({ kind: 'pill', name: 'handle-' + i, x: 800, y: 320 + i * 100, w: 600, h: 72,
      disabled: Boolean(v.saving), onSelect: () => a.pick(name),
      draw(g, W, H) { k.draw.T(g, name, W / 2, H / 2 + 10, { size: 30, align: 'center', max: W - 60 }); } })),
    { kind: 'pill', name: 'handle-more', x: 800, y: 650, w: 320, h: 66, label: v.saving ? 'Saving…' : 'More', disabled: Boolean(v.saving), onSelect: a.more },
    errorNote(k, v.error), back(a.cancel, 'Keep playing as a guest', v.saving)]);
}

/** Required account rights attestation; initial checked value belongs to the real host.
 * view {checked,saving,error}; actions {toggle(),save(),cancel()}.
 */
export function renderSetupRights(kit, view, actions) {
  return presenter(kit, view, actions, (k, v, a) => [heading(k, 'Music rights', 'One last account step', 160),
    { kind: 'panel', name: 'rights-checkbox', x: 800, y: 430, w: 1120, h: 190, disabled: Boolean(v.saving), onSelect: a.toggle,
      draw(g, W) {
        g.strokeStyle = k.tokens.palette.ink; g.lineWidth = 3; g.strokeRect(30, 59, 40, 40);
        if (v.checked) { g.beginPath(); g.moveTo(38, 79); g.lineTo(47, 89); g.lineTo(63, 68); g.stroke(); }
        k.draw.T(g, 'I have the rights to upload the music I add', 94, 87, { size: 28, max: W - 124 });
        k.draw.T(g, v.error || 'Required. Confirm only if this is true for music you add.', 30, 150, { size: 20, weight: 400, color: k.tokens.soft, max: W - 60 });
      } },
    { kind: 'pill', name: 'rights-continue', x: 800, y: 640, w: 320, h: 70, label: v.saving ? 'Saving…' : 'Continue', disabled: !v.checked || Boolean(v.saving), accent: Boolean(v.checked), onSelect: a.save },
    back(a.cancel, 'Keep playing as a guest', v.saving)]);
}
