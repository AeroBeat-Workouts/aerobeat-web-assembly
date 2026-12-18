import { createSocialSettingsScreen } from '@aerobeat/web-ui/screens';
import { mountScreen } from './shared-screen.js';
import { FRIENDS } from './data.js';
import { friendQr } from './screens-account.js';

const people = [...FRIENDS.map(f => f.handle), 'nova#2390', 'sky#8840', 'alex#6120', 'sage#5561'];
const friends = new Set(people.slice(0, 3)), requests = new Set(people.slice(3, 5));
const outgoing = new Set([people[6]]);
let autoMute = false, ownMic = false;
const button = (id, label, active = false) => ({ id, label, active });
export function socialScreen(title, state) {
  const lobby = title === 'Lobby';
  const options = lobby ? [button('recent', 'Recent athletes'), button('muted', 'Muted'), button('blocked', 'Blocked'), button('report', 'Report'), button('defaults', 'Defaults')]
    : [button('friends', 'My friends'), button('add', 'Add friend'), button('show', 'Show friend code'), button('scan', 'Scan friend code'), button('requests', 'Requests'), button('sent', 'Sent requests')];
  return ctx => {
    const choices = !lobby && state.blocked.size ? [...options, button('blocked', 'Blocked')] : options;
    let selected = choices.find(o => o.id === ctx.params?.selected)?.id ?? choices[0].id, removing, query = ctx.params?.query ?? '';
    let camera = false, probe = 0, focused;
    const origin = lobby ? 'settings-lobby' : 'settings-friends';
    async function detectCamera() {
      const current = ++probe;
      let devices;
      try { devices = await navigator.mediaDevices.enumerateDevices(); }
      catch { return; } // Manual entry remains available when discovery is unavailable.
      if (current === probe && selected === 'scan' && devices.some(d => d.kind === 'videoinput')) {
        camera = true;
        if (!query) refresh();
      }
    }
    const { muted, blocked } = state;
    function model() {
      const rows = [];
      const add = (handle, ...buttons) => {
        const id = people.indexOf(handle);
        const art = ['Tempo', 'Breakwater', 'Husky', 'Clover', 'Turbo Pad', 'Skye', 'Aurora', 'Jab', 'Pearlwing'][id];
        rows.push({ id, label: handle, art, premiumIcon: ['Tempo', 'Husky', 'Turbo Pad', 'Aurora', 'Pearlwing'].includes(art), tier: id % 2 ? 'Free' : 'Pro', level: [24, 15, 42, 8, 11, 27, 31, 3, 16][id],
          friend: friends.has(handle), muted: muted.has(handle), buttons: buttons.filter(Boolean) });
      };
      if (selected === 'defaults') rows.push({ id: 'mute', label: 'Auto-mute other athletes', buttons: [button('auto', autoMute ? 'On' : 'Off', autoMute)] });
      if (selected === 'defaults') rows.push({ id: 'mic', label: 'Auto-mute my mic', buttons: [button('auto', ownMic ? 'On' : 'Off', ownMic)] });
      const recent = [0, 5, 3, 6, 1, 2, 4, 7, 8].map(i => people[i]);
      for (const handle of selected === 'recent' ? recent : people) {
        if (!lobby && blocked.has(handle)) {
          if (selected === 'blocked') add(handle, button('unblock', 'Unblock'), button('flag', 'Report'));
          continue;
        }
        const mute = muted.has(handle) ? button('unmute', 'Unmute', true) : button('mute', 'Mute');
        const block = blocked.has(handle) ? button('unblock', 'Unblock') : button('block', 'Block');
        const match = query.toLowerCase() === handle.toLowerCase() || (query.toUpperCase().replace('-', '') === 'Z8QT4N' && handle === people[5]);
        const relation = blocked.has(handle) || friends.has(handle) ? null : requests.has(handle) ? button('accept', 'Accept', true)
          : outgoing.has(handle) ? button('requested', 'Requested') : button('invite', 'Add friend', true);
        const visible = { friends: friends.has(handle), add: relation?.id === 'invite', scan: match && relation?.id === 'invite',
          requests: requests.has(handle), sent: outgoing.has(handle), recent: !blocked.has(handle), blocked: blocked.has(handle),
          muted: muted.has(handle), report: true };
        if (!visible[selected]) continue;
        const extra = { friends: button('remove', 'Remove'), requests: button('decline', 'Decline'), sent: button('withdraw', 'Cancel request') };
        if (removing === handle) add(handle, button('cancel', 'Cancel'), button('confirm', 'Remove', true));
        else add(handle, relation, extra[selected], mute, block, button('flag', 'Report'));
      }
      const heading = { show: 'Your friend code', add: 'Recent athletes' }[selected] ?? choices.find(o => o.id === selected).label;
      return { title, options: choices, selected, heading, rows, empty: 'No athletes', query, camera,
        popup: rows.find(row => row.id === focused), removing: !!removing,
        code: selected === 'show' ? { value: 'K7QM-2P', qr: friendQr() } : null };
    }
    const refresh = () => screen.update(model());
    const screen = mountScreen(ctx, createSocialSettingsScreen, { model: model(), actions: {
      choose(id) {
        selected = id; removing = null; query = ''; camera = false; refresh();
        if (selected === 'scan') detectCamera();
      },
      enter() {
        ctx.textEntry.requestQuery({ value: query, label: 'Enter friend code or handle', maxLength: 24,
          onChange(value) { query = value.trim(); refresh(); }, onSubmit(value) { query = value.trim(); refresh(); } });
      },
      scan() { query = 'Z8QT-4N'; refresh(); }, // Synthetic scan; never request camera access.
      act(action, id) {
        const handle = people[id];
        removing = null;
        focused = action === 'open' || action === 'remove' || (selected === 'recent' && ['invite','accept','mute','unmute'].includes(action)) ? id : undefined;
        switch (action) {
          case 'remove': removing = handle; break;
          case 'confirm': friends.delete(handle); break;
          case 'invite': outgoing.add(handle); if (selected === 'scan') selected = 'sent'; if (selected === 'recent') ctx.toast('Friend request sent'); break;
          case 'withdraw': outgoing.delete(handle); break;
          case 'accept': requests.delete(handle); friends.add(handle); break;
          case 'decline': requests.delete(handle); break;
          case 'auto': if (id === 'mic') ownMic = !ownMic; else autoMute = !autoMute; break;
          case 'mute': muted.add(handle); break;
          case 'unmute': muted.delete(handle); break;
          case 'unblock':
          case 'block': return ctx.nav.go('safety-confirm', { handle, action, selected, origin, query });
          case 'flag': return ctx.nav.go('safety-report', { handle, selected, origin, query });
        }
        refresh();
      },
    } });
    if (selected === 'scan') detectCamera();
    return screen.parts;
  };
}
