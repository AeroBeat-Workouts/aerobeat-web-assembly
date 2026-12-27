import { REPORT_REASONS } from './friends.js';

const button = (id, label, active = false) => ({ id, label, active });
const options = [button('friends', 'My friends'), button('requests', 'Requests')];

// One instance per route and athlete. The SDK renders confirmations as popups.
export function createSettingsFriends({ api, isCurrent, refresh, onForbidden }) {
  let selected = 'friends', list, busy = false, message = '', focused, step, reason;
  const reset = () => { focused = step = reason = undefined; message = ''; };

  function rows() {
    const friends = selected === 'friends';
    const entries = friends ? list?.friends : selected === 'requests' ? list?.incoming : null;
    if (!Array.isArray(entries)) return [];
    return entries.filter(p => typeof p?.athleteId === 'string' && p.athleteId).map(p => ({
      profileIconId: p.profileIconId,
      art: 'Pip', id: p.athleteId, label: p.handle || 'Athlete', friend: friends, tier: '—', level: '—',
      buttons: [ ...(friends ? [button('remove', 'Remove')] : [button('accept', 'Accept', true), button('decline', 'Decline')]),
        button('block', 'Block'), button('flag', 'Report') ]
    }));
  }

  function popup(row) {
    if (!row) return;
    if (busy) return { ...row, label: 'Saving…', buttons: [] };
    if (message) return { ...row, label: message, buttons: [] };
    if (step === 'flag') return { ...row, label: `Report ${row.label}`, buttons: REPORT_REASONS };
    if (!step) return row;
    const label = { remove: 'Remove', block: 'Block', report: 'Send report' }[step];
    const title = step === 'report' ? `${row.label}: ${reason.label}?` : `Block ${row.label}?`;
    return { ...row, label: step === 'remove' ? row.label : title,
      buttons: [button('cancel', 'Cancel'), button('confirm', label, true)] };
  }

  function model() {
    const current = isCurrent();
    const people = current ? rows() : [];
    const heading = options.find(o => o.id === selected).label;
    const empty = !current ? 'Unavailable' : busy ? 'Loading…' : message || 'No athletes';
    return { title: 'Friends', options, selected, heading: current && !focused && message && people.length ? message : heading,
      rows: people, empty, popup: popup(people.find(p => p.id === focused)),
      removing: current && step === 'remove' && !busy && !message };
  }

  async function load(notice = '') {
    if (!isCurrent() || busy) return;
    reset(); busy = true; list = undefined;
    refresh();
    try {
      if (!isCurrent()) return;
      const result = await api.friends.list();
      if (!isCurrent()) return;
      if (!Array.isArray(result?.friends)) throw new Error('Missing friend list');
      list = result; message = notice;
    } catch (error) {
      if (!isCurrent()) return;
      message = 'Could not load friends. Select the list to retry.';
      if (error?.status === 403) onForbidden?.();
    } finally {
      busy = false;
      if (isCurrent()) refresh();
    }
  }

  function choose(id) {
    if (!isCurrent() || busy || !options.some(o => o.id === id)) return;
    selected = id; reset();
    if (!list && (id === 'friends' || id === 'requests')) return load();
    refresh();
  }

  async function act(action, id) {
    if (!isCurrent() || busy) return;
    if (action === 'close' || action === 'cancel') { reset(); refresh(); return; }
    const row = rows().find(p => p.id === id);
    if (!row) return;
    if (action === 'open') { reset(); focused = id; refresh(); return; }
    if (focused !== id || !popup(row).buttons.some(b => b.id === action)) return;
    if (step === 'flag') {
      reason = REPORT_REASONS.find(r => r.id === action); step = 'report'; refresh(); return;
    }
    if (['remove', 'block', 'flag'].includes(action)) { step = action; refresh(); return; }
    const operation = action === 'confirm' ? step : action;
    busy = true; refresh();
    try {
      if (!isCurrent()) return;
      const service = api.friends;
      if (operation === 'report') await service.report(id, reason.id);
      else if (operation === 'block') await service.block(id, true);
      else await service[operation](id); // remove, accept or decline from the visible buttons
    } catch (error) {
      if (!isCurrent()) return;
      message = operation === 'report' ? 'Could not send report' : `Could not ${operation} athlete`;
      busy = false;
      if (operation === 'accept' && error?.status === 403) onForbidden?.();
      if (isCurrent()) refresh();
      return;
    }
    if (!isCurrent()) return;
    busy = false; reset();
    if (operation === 'report') { message = 'Report sent'; refresh(); return; }
    return load(operation === 'block' ? 'Athlete blocked' : '');
  }

  return { model, actions: { choose, act }, load };
}
