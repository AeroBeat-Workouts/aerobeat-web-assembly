// @ts-check
// Public bodies only. Root retains real theme switching and device privacy saves.
import * as screens from '@aerobeat/web-ui/screens';
import { publicUtility } from './settings-v2.js';

export function renderThemesV2(kit, initial, actions) {
  let selected = initial?.selectedId ?? initial?.currentId, shell, lastView;
  const model = v => {
    const rows = (v.rows ?? []).filter(r => r?.id && (!r.adminOnly || v.me?.tier === 'admin'));
    if (v !== lastView && Object.hasOwn(v, 'selectedId')) selected = v.selectedId;
    lastView = v;
    if (!rows.some(r => r.id === selected)) selected = undefined;
    const chosen = rows.find(r => r.id === selected), busy = Boolean(v.saving || v.loading);
    return { themes: rows.map(r => ({ id: r.id, label: r.label, description: r.description ?? undefined,
      decodedCover: r.previewImage ? actions.imageFor?.(r.previewImage, () => shell?.update()) ?? null : null,
      selected: r.id === selected, current: r.id === v.currentId, disabled: Boolean(r.disabled) })),
      disabled: busy, switchLocked: v.switchLocked === true,
      switchDisabled: busy || typeof v.switchLocked !== 'boolean' || !chosen || chosen.locked !== false || Boolean(chosen.disabled),
      // Outcome copy never doubles as policy or permanently disables retries.
      message: v.message ?? (v.loading ? 'Loading…' : v.saving ? 'Saving…' : null), error: v.error ?? null,
      switchRestriction: v.switchRestriction ?? undefined, showBack: false };
  };
  shell = publicUtility(kit, initial, actions, 'settings', screens.createThemeScreen, model,
    request => ({
      selectTheme: id => { selected = id; shell.update(); },
      switchTheme: actions.select && ((id, p, input) => request(actions.select, id, p, input)),
    }));
  return shell;
}

export const renderPrivacyV2 = (kit, view, actions) => publicUtility(kit, view, actions, 'settings', screens.createDevicePrivacyScreen,
  v => ({ title: 'Privacy', message: v.error || (v.loading ? 'Loading…' : v.saving ? 'Saving…' : null),
    preferences: (v.rows ?? []).filter(r => ['capture', 'region'].includes(r.id)).map(r => ({
      id: r.id, label: r.label ?? null, sub: r.sub ?? null, value: r.value ?? null,
      on: typeof r.on === 'boolean' ? r.on : null, restricted: Boolean(r.locked), restriction: r.restriction ?? null,
      available: typeof actions.select === 'function', disabled: Boolean(r.disabled),
    })), showBack: false, back: null, busy: Boolean(v.saving || v.loading), disabled: false }),
  request => ({ selectPreference: actions.select && ((id, p, input) => request(actions.select, id, p, input)) }),
  parts => { for (const p of parts) if (p.preferenceId) p.name = 'privacy-' + p.preferenceId; });

export const renderMoreV2 = (kit, view, actions) => publicUtility(kit, view, actions, 'settings', screens.createSettingsScreen,
  v => ({ title: 'More', message: v.error || (v.loading ? 'Loading…' : v.saving ? 'Saving…' : undefined),
    entries: ['settings', 'library'].map(id => ({ id, label: id === 'settings' ? 'Settings' : 'Library',
      disabled: Boolean(v.loading || v.saving) || typeof actions[id] !== 'function', locked: false })) }),
  request => ({ selectSetting: (id, p, input) => { if (id === 'settings' || id === 'library') return request(actions[id], p, input); } }),
  parts => { for (const p of parts) if (p.settingId) p.name = 'more-' + p.settingId; });
