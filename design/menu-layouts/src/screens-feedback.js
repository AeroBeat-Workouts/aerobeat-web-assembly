// Community/Official review only. Shared Round5 playlist parts and explicit Back routing.
import { C, SOFT, T, wrapLines } from './kit.js';
import { state, signedIn, isPaid } from './data.js';
import { playlist, playlistById, heading, mockPill } from './screens.js';
import { discoveryState } from './screens-discovery.js';
import { ISSUE_CATEGORIES, openIssue } from './issue-links.js';

export const feedbackState = { reactions: {}, ranking: 'Recent activity' };
export const POSITIVE_REACTIONS = ['❤️', '🔥', '👏', '🙌', '✨', '💪'];
const BASE_COUNTS = [128, 32, 21, 17, 14, 9];
const back = (kit, nav, sub) => kit.add({ kind: 'pill', corner: true, x: 300, y: 830, w: 320, h: 120, label: 'Back', sub, icon: 'back', name: 'back', onSelect: () => nav.back() });
const key = (p) => `${state.handle}:${p.id}`;
const selected = (p) => feedbackState.reactions[key(p)] ?? null;
const count = (p, emoji) => BASE_COUNTS[POSITIVE_REACTIONS.indexOf(emoji)] + Object.entries(feedbackState.reactions).filter(([accountPlaylist, value]) => accountPlaylist.endsWith(':' + p.id) && value === emoji).length;
const community = (p, params) => p.source === 'community' || p.kind === 'community' || p.id.startsWith('community-') || String(params.from).startsWith('community');
function guard(p, params, nav) {
  if (!community(p, params)) return false;
  if (!isPaid()) { queueMicrotask(() => nav.go('community')); return true; }
  if (!discoveryState.acceptedWarning) { queueMicrotask(() => nav.go('community-warning', { next: 'discovery-preview', nextParams: params })); return true; }
  return false;
}
/** Simulates website session prefill only. It is not authentication or production storage. */
export function syncReviewSession() {
  try {
    if (signedIn()) localStorage.setItem('aerobeat-review-session', JSON.stringify({ email: state.mockEmail || 'review@example.test', handle: state.handle }));
    else localStorage.removeItem('aerobeat-review-session');
  } catch { /* Form remains editable when browser storage is unavailable. */ }
}
function react(p, emoji, nav, params) {
  if (!signedIn()) { nav.go('signin', { from: 'discovery-preview', fromParams: params }); return; }
  const k = key(p);
  if (feedbackState.reactions[k] === emoji) delete feedbackState.reactions[k];
  else feedbackState.reactions[k] = emoji; // Replace, never add a second reaction.
  nav.refresh();
}
function note(kit, x, y, w, h, text, name) {
  return kit.add({ kind: 'panel', x, y, w, h, name, depth: 1.8, draw: (g, W, H) => {
    const lines = wrapLines(g, text, W - 44, { size: 17, weight: 400 });
    lines.forEach((line, i) => T(g, line, W / 2, H / 2 - (lines.length - 1) * 11 + i * 22 + 6, { size: 17, weight: 400, align: 'center', max: W - 44 }));
  } });
}
function preview(env) {
  const { kit, nav, params } = env, p = playlistById(params.id);
  if (guard(p, params, nav)) return [];
  const parts = playlist({ ...env, params: { ...params, previewRoute: 'discovery-preview' } });
  // The same song/art/mode/Use Theme/Options/Play parts, not a second preview implementation.
  const progress = parts.find(it => it.key === 'your-progress');
  if (progress) { kit.remove(progress); parts.splice(parts.indexOf(progress), 1); }
  const saved = discoveryState.saved.has(p.id);
  ['bookmark', 'star'].forEach((style, i) => parts.push(kit.add({ kind: 'pill', x: 1200 + i * 220, y: 248, w: 190, h: 60, name: 'discovery-save-' + style, accent: saved,
    onSelect: () => {
      if (!signedIn()) { nav.go('signin', { from: 'discovery-preview', fromParams: params }); return; }
      saved ? discoveryState.saved.delete(p.id) : discoveryState.saved.add(p.id); nav.refresh();
    }, draw: (g, W) => {
      if (style === 'bookmark') {
        g.beginPath(); g.moveTo(26, 16); g.lineTo(42, 16); g.lineTo(42, 42); g.lineTo(34, 36); g.lineTo(26, 42); g.closePath();
        g.fillStyle = saved ? C.sun : C.cloud; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke();
      } else T(g, saved ? '★' : '☆', 34, 40, { size: 28, align: 'center' });
      T(g, saved ? 'Saved' : 'Save', 60, 37, { size: 20, max: W - 80 });
    } })));
  parts.push(note(kit, 1310, 315, 420, 58, 'Bookmark · default     Star · comparison', 'discovery-save-caption'));
  parts.push(note(kit, 1310, 389, 420, 68, 'A · One heart (recommended)     B · Six emojis', 'discovery-reaction-caption'));
  parts.push(kit.add({ kind: 'pill', x: params.reactionPopup ? 1150 : 1200, y: 470, w: params.reactionPopup ? 170 : 190, h: 62, name: 'discovery-heart', accent: selected(p) === '❤️', label: `♥ ${count(p, '❤️')}`, size: 25,
    onSelect: () => react(p, '❤️', nav, params) }));
  parts.push(kit.add({ kind: 'pill', x: 1420, y: 470, w: 190, h: 62, name: 'discovery-emojis', label: '6 emojis ›', size: 22,
    onSelect: () => nav.go('playlist-reactions', { ...params }) }));
  parts.push(note(kit, 1310, 550, 420, 68, selected(p) ? `Your reaction: ${selected(p)} · replace or tap to remove.` : 'One editable reaction per account. No negative reactions.', 'discovery-reaction-status'));
  parts.push(kit.add({ kind: 'pill', x: 1310, y: 645, w: 360, h: 66, label: '⚠ Issue', name: 'discovery-issue', onSelect: () => nav.go('playlist-issue', { ...params }) }));
  parts.push(mockPill(kit, 800, 750, 'ranking alternatives', () => nav.go('discovery-alternatives', { ...params }), 320));
  return parts;
}
function reactions(env) {
  const { kit, nav, params } = env, p = playlistById(params.id);
  if (guard(p, params, nav)) return [];
  const parts = preview({ ...env, params: { ...params, reactionPopup: true } });
  // A real in-world popup over the same preview, not a separate full-screen picker.
  // Disable covered/underlying actions while it is open; Close restores the preview.
  for (const it of parts) if (it.target && it.key !== 'discovery-heart') it.set({ disabled: true });
  // Keep A visible beside B, so Derrick can judge the extra six-row clutter directly.
  parts.push(kit.add({ kind: 'panel', x: 1410, y: 465, w: 310, h: 550, depth: 1.35, name: 'discovery-reaction-popup', draw: (g, W) => {
    T(g, 'B · Positive emojis', W / 2, 45, { size: 20, align: 'center', max: W - 44 });
    T(g, 'One at a time · tap to remove', W / 2, 75, { size: 14, weight: 400, align: 'center', max: W - 44 });
  } }));
  POSITIVE_REACTIONS.forEach((emoji, i) => parts.push(kit.add({ kind: 'pill', x: 1410, y: 310 + i * 60, w: 260, h: 48, depth: 1.2, name: 'discovery-reaction-' + i, accent: selected(p) === emoji,
    onSelect: () => react(p, emoji, nav, params), draw: (g, W, H) => {
      T(g, emoji + (selected(p) === emoji ? '  Yours' : ''), 22, H / 2 + 8, { size: 22, max: W - 100 });
      T(g, String(count(p, emoji)), W - 22, H / 2 + 8, { size: 23, align: 'right', max: 60 });
    } })));
  parts.push(kit.add({ kind: 'pill', x: 1410, y: 692, w: 200, h: 48, depth: 1.2, label: 'Close', name: 'discovery-reactions-close', onSelect: () => nav.go('discovery-preview', { ...params }) }));
  return parts;
}
function issue({ kit, nav, params }) {
  const p = playlistById(params.id);
  if (guard(p, params, nav)) return [];
  const parts = [heading(kit, 800, 160, 'Report an issue'), note(kit, 800, 265, 860, 80, 'Choose a category. Its website form opens in a new tab; this preview stays here.', 'discovery-issue-help')];
  ISSUE_CATEGORIES.forEach((category, i) => parts.push(kit.add({ kind: 'pill', x: 800, y: 390 + i * 88, w: 620, h: 64, label: category === 'copyright' ? 'Copyright · separate form' : category, size: 23, name: 'discovery-issue-' + i,
    onSelect: () => { syncReviewSession(); openIssue(p, category); } })));
  parts.push(back(kit, nav, 'Playlist preview')); return parts;
}
function alternatives({ kit, nav, params }) {
  const parts = [heading(kit, 800, 165, 'Ranking alternatives', 'Design choices, not a production ranking promise')];
  ['Recent activity', 'Most hearts this week', 'Completed workouts'].forEach((label, i) => parts.push(kit.add({ kind: 'pill', x: 800, y: 350 + i * 100, w: 660, h: 72, label, name: 'discovery-ranking-' + i, accent: feedbackState.ranking === label,
    onSelect: () => { feedbackState.ranking = label; nav.refresh(); } })));
  parts.push(note(kit, 800, 680, 900, 82, 'Trending is the default Community view. These alternatives are review choices; no ranking decision blocks the mockup.', 'discovery-ranking-note'));
  parts.push(back(kit, nav, 'Playlist preview')); return parts;
}
const previewBack = p => ['discovery-preview', { ...p }];
export const feedbackScreens = {
  'discovery-preview': { build: preview, back: p => [p.from ?? 'official', p.fromParams ?? {}] },
  'playlist-reactions': { build: reactions, back: previewBack },
  'playlist-issue': { build: issue, back: previewBack },
  'discovery-alternatives': { build: alternatives, back: previewBack },
};
