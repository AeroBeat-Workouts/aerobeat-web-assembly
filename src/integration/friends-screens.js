// @ts-check
// Friends screens drawn with the glass kit (through ./kit/adapter.js), placed as in the menu
// layouts mockup (design/menu-layouts/src/screens-account.js): section pills down the left
// (x≈260), content panel on the right (x 510–1410), Back dome bottom left. Data and words come
// from the controller (friends.js); these functions only lay it out.
import { T, rr, crown, SOFT, C, qr, wrapLines } from "./kit/adapter.js";
import { SECTIONS, REPORT_REASONS } from "./friends.js";

const X = 960, W = 900;

/** Birthday editor with an optional day and a separate read-only confirmation.
 * A null day is unknown; date stepping and validation belong to the controller.
 * @param {{kit: any}} a
 * @param {{month: number, day: number | null, year: number, invalidDate: boolean, confirming: boolean, saving: boolean, error: string, editing: boolean}} state
 * @param {{action: (id: string) => void, cancel: () => void}} actions
 */
export function birthdayScreen({ kit }, state, actions) {
  const month = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][state.month - 1];
  const parts = state.confirming ? [] : [heading(kit, 800, 160, state.editing ? "Edit birthday" : "What is your birthday?")];
  if (state.confirming) {
    parts.push(kit.add({ kind: "panel", x: 800, y: 380, w: 1040, h: 150,
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => {
        T(g, `${month}${state.day == null ? "" : ` ${state.day}`} ${state.year}: is your birthday?`, w / 2, 88, { size: 34, align: "center" });
      } }));
    parts.push(kit.add({ kind: "pill", x: 620, y: 580, w: 300, h: 72, name: "age-change", disabled: state.saving, onSelect: () => actions.action("edit"),
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, "Change", w / 2, 47, { size: 30, align: "center" }) }));
    parts.push(kit.add({ kind: "pill", x: 980, y: 580, w: 300, h: 72, name: "age-confirm", accent: true, disabled: state.saving || state.invalidDate, onSelect: () => actions.action("confirm"),
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, state.saving ? "Saving…" : "Confirm", w / 2, 47, { size: 30, align: "center" }) }));
  } else {
    if (state.editing) parts.push(kit.add({ kind: "plate", x: 800, y: 255, w: 1000, h: 70,
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => {
        T(g, "Enter your birth year; check the month and optional day.", w / 2, 26, { size: 24, weight: 400, align: "center" });
        T(g, "We keep your age band and supplied month/day, never your birth year.", w / 2, 58, { size: 24, weight: 400, align: "center" });
      } }));
    parts.push(kit.add({ kind: "pill", x: 540, y: 340, w: 100, h: 76, name: "age-month-prev", disabled: state.saving, onSelect: () => actions.action("month-down"),
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, "<", w / 2, 52, { size: 38, align: "center" }) }));
    parts.push(kit.add({ kind: "plate", x: 800, y: 340, w: 360, h: 76,
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, month, w / 2, 52, { size: 38, align: "center" }) }));
    parts.push(kit.add({ kind: "pill", x: 1060, y: 340, w: 100, h: 76, name: "age-month-next", disabled: state.saving, onSelect: () => actions.action("month"),
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, ">", w / 2, 52, { size: 38, align: "center" }) }));
    parts.push(kit.add({ kind: "pill", x: 540, y: 440, w: 100, h: 76, name: "age-day-prev", disabled: state.saving, onSelect: () => actions.action("day-down"),
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, "<", w / 2, 52, { size: 38, align: "center" }) }));
    parts.push(kit.add({ kind: "plate", x: 800, y: 440, w: 360, h: 76,
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, state.day == null ? "Day (optional)" : `Day ${state.day}`, w / 2, 52, { size: 32, align: "center" }) }));
    parts.push(kit.add({ kind: "pill", x: 1060, y: 440, w: 100, h: 76, name: "age-day-next", disabled: state.saving, onSelect: () => actions.action("day-up"),
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, ">", w / 2, 52, { size: 38, align: "center" }) }));
    parts.push(kit.add({ kind: "plate", x: 800, y: 540, w: 220, h: 76,
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, String(state.year), w / 2, 52, { size: 38, align: "center" }) }));
    [
      { x: 420, w: 160, label: "-10 y", name: "age-year-down-10", id: "year-down-10" },
      { x: 610, w: 100, label: "<", name: "age-year-down", id: "year-down" },
      { x: 990, w: 100, label: ">", name: "age-year-up", id: "year-up" },
      { x: 1180, w: 160, label: "+10 y", name: "age-year-up-10", id: "year-up-10" },
    ].forEach((b) => parts.push(kit.add({ kind: "pill", x: b.x, y: 540, w: b.w, h: 76, name: b.name, disabled: state.saving, onSelect: () => actions.action(b.id),
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, b.label, w / 2, 49, { size: 32, align: "center" }) })));
    parts.push(kit.add({ kind: "pill", x: 800, y: 640, w: 320, h: 72, name: "age-continue", accent: true, disabled: state.saving || state.invalidDate, onSelect: () => actions.action("continue"),
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, "Continue", w / 2, 47, { size: 30, align: "center" }) }));
  }
  if (state.error) parts.push(kit.add({ kind: "plate", x: 800, y: 730, w: 1120, h: 60,
    draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, state.error, w / 2, 38, { size: 22, weight: 400, align: "center", max: w - 40 }) }));
  parts.push(kit.add({ kind: "pill", x: 800, y: 800, w: 240, h: 64, name: "setup-cancel", disabled: state.saving, onSelect: actions.cancel,
    draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, "Cancel", w / 2, 42, { size: 28, align: "center" }) }));
  return parts;
}

/** Three handle suggestions with separate More and Cancel controls.
 * @param {{kit: any}} a
 * @param {string[]} names
 * @param {{pick: (handle: string) => void, more: () => void, cancel: () => void}} actions
 */
export function setupHandleScreen({ kit }, names, actions) {
  return [heading(kit, 800, 160, "Choose your handle", "Pick a suggestion, or ask for more"),
    ...names.slice(0, 3).map((name, i) => kit.add({ kind: "pill", x: 800, y: 320 + i * 100, w: 600, h: 72, name: "handle-" + i, onSelect: () => actions.pick(name),
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, name, w / 2, 47, { size: 30, align: "center", max: w - 60 }) })),
    kit.add({ kind: "pill", x: 800, y: 650, w: 320, h: 72, name: "handle-more", onSelect: actions.more,
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, "More", w / 2, 47, { size: 30, align: "center" }) }),
    kit.add({ kind: "pill", x: 800, y: 800, w: 240, h: 64, name: "setup-cancel", onSelect: actions.cancel,
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, "Cancel", w / 2, 42, { size: 28, align: "center" }) }),
  ];
}

/** Account attestation, separate from the per-upload attestation.
 * @param {{kit: any}} a
 * @param {{checked: boolean, saving: boolean, error: string}} state
 * @param {{toggle: () => void, save: () => void, cancel: () => void}} actions
 */
export function rightsScreen({ kit }, state, actions) {
  return [
    heading(kit, 800, 160, "Music rights", "One last account step"),
    kit.add({ kind: "panel", x: 800, y: 430, w: 1120, h: 190, name: "rights-checkbox", onSelect: state.saving ? undefined : actions.toggle,
      draw: (/** @type {CanvasRenderingContext2D} */ g) => {
        g.strokeStyle = C.ink; g.lineWidth = 3; g.strokeRect(30, 59, 40, 40);
        if (state.checked) { g.beginPath(); g.moveTo(38, 79); g.lineTo(47, 89); g.lineTo(63, 68); g.stroke(); }
        T(g, "I have the rights to upload the music I add", 94, 87, { size: 28 });
        T(g, state.error || "Required. Confirm only if this is true for music you add.", 30, 150, { size: 20, weight: 400, color: SOFT });
      } }),
    kit.add({ kind: "pill", x: 800, y: 640, w: 320, h: 70, name: "rights-continue", label: state.saving ? "Saving…" : "Continue", disabled: !state.checked || state.saving, accent: state.checked, onSelect: actions.save }),
    kit.add({ kind: "pill", x: 800, y: 800, w: 240, h: 64, name: "setup-cancel", disabled: state.saving, onSelect: actions.cancel,
      draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => T(g, "Cancel", w / 2, 42, { size: 28, align: "center" }) }),
  ];
}

/** US mobile-number shape accepted by the notification API. @param {string} phone */
export function validSmsPhone(phone) {
  return /^(?:\+?1)?[2-9]\d{2}[2-9]\d{6}$/.test(phone.replace(/[^\d+]/g, ""));
}

/** @param {Record<string, any>} state */
export function canStartSms(state) {
  return state.available === true && state.checked === true && validSmsPhone(state.phone) && Boolean(state.tz && state.consentText) && !state.saving;
}

/** Consent and code entry use the same in-world targets in flat, hand and VR input.
 * @param {{kit: any}} a @param {Record<string, any>} state
 * @param {{key: (key: string) => void, toggle: () => void, submit: () => void, change: () => void, cancel: () => void, stop: () => void, terms: () => void, privacy: () => void}} actions
 */
export function smsScreen({ kit }, state, actions) {
  const code = state.step === "code", enabled = state.step === "enabled";
  const parts = [heading(kit, 800, 100, code ? "Confirm your number" : "SMS text alerts")];
  const button = (/** @type {string} */ name, /** @type {string} */ label, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {() => void} */ onSelect, disabled = false) => kit.add({ kind: "pill", name, label, x, y, w, h: 60, size: 24, disabled: disabled || state.saving, onSelect });
  if (enabled) {
    parts.push(kit.add({ kind: "panel", x: 800, y: 310, w: 1000, h: 180, draw: (/** @type {CanvasRenderingContext2D} */ g) => {
      T(g, `Text alerts enabled: ${state.maskedPhone || "your verified number"}`, 30, 64, { size: 28 });
      T(g, "You can turn them off at any time.", 30, 120, { size: 24, weight: 400 });
    } }));
    parts.push(button("sms-stop", "Turn off texts", 800, 480, 340, actions.stop));
  } else if (state.available || code) {
    parts.push(kit.add({ kind: "panel", name: code ? "sms-code-input" : "sms-phone-input", x: 800, y: 220, w: 1080, h: 110,
      draw: (/** @type {CanvasRenderingContext2D} */ g) => {
        T(g, code ? "6-digit code" : "US mobile number (digits, with optional +1)", 30, 34, { size: 21, weight: 400 });
        T(g, (code ? state.code : state.phone) || (code ? "_ _ _ _ _ _" : "Enter number"), 30, 84, { size: 34 });
      } }));
    // Keep legal controls outside the checkbox's hit area, below the unchanged consent copy.
    if (!code) {
      parts.push(kit.add({ kind: "panel", name: "sms-consent", x: 800, y: 355, w: 1080, h: 130, disabled: state.saving, onSelect: actions.toggle,
      draw: (/** @type {CanvasRenderingContext2D} */ g) => {
        g.strokeStyle = C.ink; g.lineWidth = 3; g.strokeRect(24, 30, 34, 34);
        if (state.checked) { g.beginPath(); g.moveTo(30, 46); g.lineTo(39, 56); g.lineTo(53, 36); g.stroke(); }
        wrapLines(g, state.consentText, 950, { size: 24 }).forEach((line, i) => T(g, line, 80, 38 + i * 31, { size: 24, weight: 400 }));
      } }));
      parts.push(kit.add({ kind: "pill", name: "sms-terms", label: "Terms ↗", x: 650, y: 455, w: 220, h: 44, size: 22, onSelect: actions.terms }));
      parts.push(kit.add({ kind: "pill", name: "sms-privacy", label: "Privacy Policy ↗", x: 940, y: 455, w: 300, h: 44, size: 22, onSelect: actions.privacy }));
    } else parts.push(kit.add({ kind: "plate", x: 800, y: 350, w: 1100, h: 100, draw: (/** @type {CanvasRenderingContext2D} */ g) => {
      const text = state.sent === true ? "A code was sent. Enter the 6-digit code." : "Texts aren't being sent yet. No text was sent.";
      T(g, text, 24, 35, { size: 26 });
      T(g, state.sent === true ? "Use Change phone to start again." : "Your request is pending; delivery awaits registration.", 24, 78, { size: 22, weight: 400 });
    } }));
    "1234567890".split("").forEach((key, i) => parts.push(button("sms-key-" + key, key, 380 + (i % 5) * 140, 550 + Math.floor(i / 5) * 78, 110, () => actions.key(key))));
    parts.push(button("sms-key-backspace", "⌫", 1120, 550, 180, () => actions.key("Backspace")));
    parts.push(button("sms-key-clear", "Clear", 1120, 628, 180, () => actions.key("Clear")));
    parts.push(button(code ? "sms-confirm" : "sms-send", state.saving ? "Saving…" : code ? "Confirm" : "Send code", 800, 745, 300, actions.submit, code ? !/^\d{6}$/.test(state.code) : !canStartSms(state)));
    if (code) parts.push(button("sms-change-phone", "Change phone / Back", 430, 745, 350, actions.change));
  }
  parts.push(kit.add({ kind: "plate", x: 800, y: 860, w: 1220, h: 60, draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => {
    const note = state.error || (state.saving && !state.consentText ? "Loading text alert settings…" : !state.available && !enabled && !code ? "Text alerts are available only to adults (18+)." : !state.tz && !enabled ? "Browser time zone unavailable. Enable it before requesting a code." : !code && !enabled ? `Time zone: ${state.tz}. Use the keypad or your keyboard.` : "");
    T(g, note, w / 2, 35, { size: 21, weight: 400, align: "center", max: w - 40 });
  } }));
  parts.push(button("sms-cancel", "Cancel", 800, 950, 240, actions.cancel));
  return parts;
}

/** @param {Record<string, any>} kit @param {number} x @param {number} y @param {string} text @param {string} [sub] */
function heading(kit, x, y, text, sub) {
  return kit.add({ kind: "plate", x, y, w: 760, h: sub ? 110 : 70, depth: 1.9, noMat: true, draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => {
    T(g, text, w / 2, 44, { size: 40, align: "center" }); if (sub) T(g, sub, w / 2, 88, { size: 20, weight: 400, align: "center", color: SOFT });
  } });
}
/** @param {Record<string, any>} kit @param {() => void} onBack */
const backDome = (kit, onBack) => kit.add({ kind: "dome", x: 230, y: 820, w: 300, h: 200, icon: "back", label: "Back", sub: "Privacy", name: "friends-back", onSelect: onBack });

/**
 * The Friends tab.
 * @param {{kit: any, host: any}} a @param {ReturnType<typeof import("./friends.js").createFriendsController>} f
 * @param {{onBack: () => void, onInvite: () => void, onReport: (id: string, handle: string) => void}} nav
 */
export function friendsTab({ kit, host }, f, nav) {
  const sec = f.state.section;
  const parts = [heading(kit, 800, 80, "Friends", f.state.note || undefined)];
  SECTIONS.forEach(([id, label], i) => parts.push(kit.add({ kind: "pill", x: 260, y: id === "privacy" ? 690 : 170 + i * 76, w: 260, h: id === "privacy" ? 50 : 60, label, size: 20, accent: id === sec, name: "friends-" + id,
    onSelect: () => { f.section(id); host.refresh(); } })));
  const panel = (/** @type {number} */ h, /** @type {(g: CanvasRenderingContext2D) => void} */ draw, name = "friends-panel") => kit.add({ kind: "panel", x: X, y: 150 + h / 2, w: W, h, depth: 1.8, name, draw });
  const me = f.state.me;
  if (sec === "privacy") {
    if (!me) {
      parts.push(panel(130, (g) => T(g, "Could not load your Friends choices. Retry to continue.", 30, 70, { size: 23, weight: 400, max: W - 60 })));
      parts.push(kit.add({ kind: "pill", x: X, y: 370, w: 260, h: 64, label: "Retry", name: "friends-privacy-retry", onSelect: async () => { await f.refresh(); host.refresh(); } }));
    } else {
      const v = f.privacy();
      /** Rebuild once immediately to disable controls, then display only the saved result.
       * @param {() => Promise<unknown>} action
       */
      const change = async (action) => { const pending = action(); host.refresh(); await pending; host.refresh(); };
      const rows = [
        { id: "enabled", label: "Friends", on: v.friendsOn, locked: false, lockLabel: null },
        ...v.switches,
        { id: "search", ...v.search },
      ];
      rows.forEach((row, i) => parts.push(kit.add({ kind: "pill", x: X, y: 210 + i * 72, w: W, h: 62,
        name: row.id === "enabled" ? "friends-enabled" : `share-${row.id}`, disabled: row.locked || f.state.privacySaving,
        onSelect: () => { if (!row.locked && !f.state.privacySaving) void change(() => row.id === "enabled" ? f.setFriendsOn(!row.on) : f.setShare(row.id, !row.on)); },
        draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => {
          g.strokeStyle = C.ink; g.lineWidth = 3; g.strokeRect(24, 16, 28, 28);
          if (row.on) { g.beginPath(); g.moveTo(29, 28); g.lineTo(36, 37); g.lineTo(47, 21); g.stroke(); }
          T(g, row.label, 74, 40, { size: 24 });
          T(g, row.locked ? "18+ · Locked off" : row.on ? "On" : "Off", w - 26, 40, { size: 22, align: "right", color: SOFT });
        } })));
      parts.push(kit.add({ kind: "plate", x: X, y: 745, w: W, h: 60, name: "friends-privacy-status", draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => {
        T(g, f.state.privacySaving ? "Saving…" : f.state.note || "Changes save immediately.", w / 2, 37, { size: 20, weight: 400, align: "center", max: w - 30 });
      } }));
    }
  } else if (!me?.enabled) {
    parts.push(panel(130, (g) => T(g, me ? "Friends is off. Your sharing choices are kept in Privacy." : "Could not load Friends. Open Privacy to retry.", 30, 65, { size: 23, weight: 400, max: W - 60 })));
    parts.push(kit.add({ kind: "pill", x: X, y: 370, w: 300, h: 64, label: "Privacy", name: "friends-open-privacy", onSelect: () => { f.section("privacy"); host.refresh(); } }));
  } else if (sec === "code") {
    const code = me?.code ?? "";
    parts.push(panel(240, (g) => { T(g, "Your friend code", 36, 56, { size: 22, weight: 400 }); T(g, code, 36, 130, { size: 70 }); T(g, "Share it, or let a friend scan the QR.", 36, 190, { size: 18, weight: 400, color: SOFT });
      if (code) qr(g, `https://www.aerobeat-workouts.com/f/${code.replace("-", "")}`, W - 220, 20, 200); }));
    parts.push(kit.add({ kind: "pill", x: X - 150, y: 470, w: 260, h: 64, accent: true, icon: "link", label: "Invite", name: "friends-invite", onSelect: () => nav.onInvite() }));
    parts.push(kit.add({ kind: "pill", x: X + 150, y: 470, w: 260, h: 64, label: "New code", name: "friends-new-code", onSelect: async () => { await f.newCode(); host.refresh(); } }));
  } else if (sec === "add") {
    const kp = f.keypad();
    parts.push(panel(140, (g) => { T(g, "Enter a friend code", 36, 50, { size: 20, weight: 400 });
      const raw = kp.entered.replace("-", "");
      for (let k = 0; k < 6; k++) { rr(g, 36 + k * 70 + (k > 3 ? 20 : 0), 66, 60, 60, 10); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 1.4; g.strokeStyle = SOFT; g.stroke(); if (raw[k]) T(g, raw[k], 66 + k * 70 + (k > 3 ? 20 : 0), 110, { size: 32, align: "center" }); }
      T(g, "-", 36 + 4 * 70 + 4, 106, { size: 30 }); }));
    kp.keys.forEach((ch, i) => parts.push(kit.add({ kind: "bubble", x: X - 300 + i * 120, y: 400, w: 100, label: ch, name: "kp-" + ch, onSelect: () => { f.key(ch); host.refresh(); } })));
    parts.push(kit.add({ kind: "pill", x: X - 220, y: 500, w: 200, h: 56, label: `Keys ${kp.page + 1}/${kp.pages} ›`, size: 18, name: "kp-page", onSelect: () => { f.nextKeys(); host.refresh(); } }));
    parts.push(kit.add({ kind: "pill", x: X, y: 500, w: 140, h: 56, label: "⌫", size: 22, name: "kp-back", onSelect: () => { f.backspace(); host.refresh(); } }));
    parts.push(kit.add({ kind: "pill", x: X + 220, y: 500, w: 220, h: 56, accent: kp.full, disabled: !kp.full, label: "Send request", size: 18, name: "kp-send", onSelect: async () => { await f.sendCode(); host.refresh(); } }));
  } else if (sec === "requests") {
    const reqs = f.requests();
    if (!reqs.length) parts.push(panel(100, (g) => T(g, "No requests right now.", 36, 60, { size: 20, weight: 400, color: SOFT })));
    reqs.slice(0, 5).forEach((r, i) => {
      parts.push(kit.add({ kind: "panel", x: X - 140, y: 210 + i * 100, w: 600, h: 80, depth: 1.8, draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ _w, /** @type {number} */ H) => T(g, r.text, 30, H / 2 + 8, { size: 21 }) }));
      parts.push(kit.add({ kind: "pill", x: X + 260, y: 210 + i * 100, w: 150, h: 56, accent: true, label: "Accept", size: 18, name: "req-accept-" + i, onSelect: async () => { await f.accept(r.id); host.refresh(); } }));
      parts.push(kit.add({ kind: "pill", x: X + 400, y: 210 + i * 100, w: 120, h: 56, label: "Decline", size: 16, name: "req-decline-" + i, onSelect: async () => { await f.decline(r.id); host.refresh(); } }));
    });
  } else if (sec === "feed") {
    const items = f.feed();
    if (!items.length) parts.push(panel(100, (g) => T(g, "Workouts from you and your friends show here.", 36, 60, { size: 20, weight: 400, color: SOFT })));
    items.slice(0, 5).forEach((it, i) => {
      parts.push(kit.add({ kind: "panel", x: X - 130, y: 200 + i * 112, w: 640, h: 92, depth: 1.8, name: "feed-" + i, draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ Wd) => {
        T(g, it.who, 26, 36, { size: 20 }); T(g, it.when, Wd - 26, 36, { size: 15, weight: 400, align: "right", color: SOFT });
        T(g, it.what, 26, 66, { size: 18, weight: 400, max: Wd - 220 });
        const counts = (it.reactions ?? []).filter((r) => r.count).map((r) => `${r.emoji} ${r.count}`).join("  ");
        const by = it.reactedBy?.length ? it.reactedBy.join(", ") : "";
        T(g, by || counts, Wd - 26, 66, { size: 16, weight: 400, align: "right", max: 240 });
      } }));
      (it.reactions ?? []).forEach((r, k) => parts.push(kit.add({ kind: "bubble", x: X + 230 + k * 52, y: 200 + i * 112, w: 48, depth: 1.75, name: `react-${i}-${r.id}`, label: r.emoji, accent: r.mine,
        onSelect: async () => { await f.react(it.owner, it.workoutId, r.id); host.refresh(); } })));
    });
  } else if (sec === "week") {
    const w = f.week();
    parts.push(panel(520, (g) => {
      T(g, w?.total ?? "This week", 36, 50, { size: 24 });
      const rows = w?.rows ?? [], max = Math.max(30, ...rows.map((r) => parseFloat(r.minutes.replace(/,/g, "")) || 0));
      rows.slice(0, 6).forEach((r, i) => { const y = 100 + i * 66, m = parseFloat(r.minutes.replace(/,/g, "")) || 0;
        T(g, r.who, 36, y + 6, { size: 20, max: 220 }); rr(g, 280, y - 12, Math.max(12, (m / max) * 420), 24, 12); g.fillStyle = i ? C.lagoon : C.sun; g.fill();
        T(g, r.minutes, W - 36, y + 6, { size: 18, weight: 400, align: "right" }); });
    }));
  } else if (sec === "list") {
    const list = f.friends();
    if (!list.length) parts.push(panel(100, (g) => T(g, "No friends yet. Share your code to start.", 36, 60, { size: 20, weight: 400, color: SOFT })));
    list.slice(0, 6).forEach((fr, i) => {
      parts.push(kit.add({ kind: "panel", x: X - 200, y: 200 + i * 92, w: 480, h: 74, depth: 1.8, draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ _w, /** @type {number} */ H) => T(g, fr.who, 26, H / 2 + 7, { size: 21 }) }));
      parts.push(kit.add({ kind: "pill", x: X + 180, y: 200 + i * 92, w: 110, h: 50, label: "Remove", size: 16, name: `friend-remove-${i}`, onSelect: async () => { await f.remove(fr.id); host.refresh(); } }));
      parts.push(kit.add({ kind: "pill", x: X + 300, y: 200 + i * 92, w: 110, h: 50, label: "Block", size: 16, name: `friend-block-${i}`, onSelect: async () => { await f.block(fr.id); host.refresh(); } }));
      parts.push(kit.add({ kind: "pill", x: X + 420, y: 200 + i * 92, w: 110, h: 50, label: "Report", size: 16, name: `friend-report-${i}`, onSelect: () => nav.onReport(fr.id, fr.who) }));
    });
  } else if (sec === "referrals") {
    const r = f.referral();
    parts.push(panel(240, (g) => { crown(g, 60, 70, 26); T(g, r.title, 100, 82, { size: 30 }); T(g, r.sub, 36, 150, { size: 18, weight: 400, max: W - 72 }); }));
  }
  parts.push(backDome(kit, nav.onBack));
  return parts;
}

/** @param {{kit: any}} a @param {Record<string, any>} invite @param {string} code @param {() => void} onBack */
export function inviteScreen({ kit }, invite, code, onBack) {
  const url = invite?.url ?? `https://www.aerobeat-workouts.com/f/${code.replace("-", "")}`;
  return [heading(kit, 800, 110, "Invite a friend"),
    kit.add({ kind: "panel", x: 800, y: 400, w: 820, h: 380, depth: 1.7, name: "invite-card", draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => {
      T(g, "Your code", 40, 70, { size: 22, weight: 400 }); T(g, code, 40, 160, { size: 84 });
      T(g, url.replace(/^https:\/\/(www\.)?/, ""), 40, 220, { size: 18, max: w - 400 });
      T(g, "Their first month is free;", 40, 280, { size: 18, weight: 400 }); T(g, "you get one once they've paid a month.", 40, 306, { size: 18, weight: 400 });
      qr(g, url, w - 320, 50, 280); } }),
    backDome(kit, onBack)];
}

/** @param {{kit: any}} a @param {string} who @param {(reason: string) => void} onPick @param {() => void} onBack */
export function reportScreen({ kit }, who, onPick, onBack) {
  return [heading(kit, 800, 150, `Report ${who}`, "Why are you reporting them?"),
    ...REPORT_REASONS.map((r, i) => kit.add({ kind: "pill", x: 800, y: 300 + i * 90, w: 420, h: 66, label: r.label, name: "report-" + r.id, onSelect: () => onPick(r.id) })),
    backDome(kit, onBack)];
}

/**
 * Overlays on the runtime's own screens (not kit screens): the Home Friends half-card and the
 * Playlist detail "Friends" block in Your progress. Placed in free space measured on the live
 * frutiger-aqua layout (design px), between the recommendations and More, and right of the song
 * bubbles on a preview. Shown only on those screens, never during play.
 * @param {{kit: Record<string, any>, ctl: ReturnType<typeof import("./friends.js").createFriendsController>, menu: Record<string, any>, content: () => Record<string, any> | null, isMenu: () => boolean, onOpen: () => void, birthdayGreeting?: () => string}} o
 */
export function createFriendsOverlays({ kit, ctl, menu, content, isMenu, onOpen, birthdayGreeting = () => "" }) {
  /** @type {Record<string, any>[]} */ let parts = []; let key = "";
  let destroyed = false, revision = 0;
  const clear = () => { for (const p of parts) kit.remove(p); parts = []; };
  async function sync() {
    if (destroyed || menu.destroyed) return;
    const s = menu.screen ?? {}, id = s.id ?? "";
    const c = content();
    const pl = id === "preview" ? (s.index === 0 ? c?.playlistOfTheDay : c?.recommended?.[s.index - 1]) : null;
    const want = !isMenu() || menu.hidden ? "" : id === "home" ? "home" : id === "preview" && pl?.source === "aerobeat-api" ? `preview:${pl.id}` : "";
    const greeting = want === "home" ? birthdayGreeting() : "";
    const nextKey = want ? `${want}:${greeting}` : "";
    if (nextKey === key) return;
    const run = ++revision;
    key = nextKey; clear();
    if (!want) return;
    if (want === "home") {
      const v = ctl.homeCard();
      parts = [kit.add({ kind: "panel", x: 1190, y: 585, w: 520, h: 150, depth: 1.85, name: "home-friends", onSelect: onOpen, draw: (/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ w) => {
        T(g, v.title, 24, 36, { size: 22 }); if (v.seeAll) T(g, `${v.seeAll} ›`, w - 24, 36, { size: 16, weight: 400, align: "right", color: SOFT });
        (greeting ? [greeting, ...v.lines] : v.lines).slice(0, 3).forEach((l, i) => T(g, l, 24, 70 + i * 28, { size: i ? 16 : 17, weight: i ? 400 : 700, max: w - 48 }));
      } })];
    } else {
      const v = await ctl.playlist(pl.id);
      // A theme swap destroys this menu/app; reset may also start a newer read for the
      // same playlist. Neither completion owns a drawing slot on the retired screen.
      if (destroyed || menu.destroyed || revision !== run || key !== nextKey || !isMenu() || menu.hidden || menu.screen?.id !== id || menu.screen?.index !== s.index || !v || (!v.rows.length && !v.mine)) return;
      parts = [kit.add({ kind: "panel", x: 860, y: 800, w: 380, h: 40 + 30 * (v.rows.length + (v.mine ? 1 : 0) + (v.more ? 1 : 0)) + 20, depth: 1.85, name: "preview-friends", draw: (/** @type {CanvasRenderingContext2D} */ g) => {
        let y = 34; T(g, "Your progress", 22, y, { size: 19 }); y += 30;
        if (v.mine) { T(g, v.mine, 22, y, { size: 16, weight: 400 }); y += 30; }
        for (const r of v.rows) { T(g, r, 22, y, { size: 16, weight: 400, max: 340 }); y += 30; }
        if (v.more) T(g, v.more, 22, y, { size: 15, weight: 400, color: SOFT });
      } })];
    }
    kit.reveal(parts, { delay: 0.4 });
  }
  return { sync, reset() { key = "__"; revision++; }, destroy() { destroyed = true; revision++; clear(); }, get parts() { return parts; } };
}
