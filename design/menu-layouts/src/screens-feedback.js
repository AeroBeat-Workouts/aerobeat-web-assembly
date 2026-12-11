// Standalone issue and sort routes for the canonical Home v2 preview.
import { T, wrapLines } from '@aerobeat/web-ui/menu-kit';
import { state, signedIn, isPaid } from './data.js';
import { playlistById, heading } from './screens.js';
import { discoveryState } from './screens-discovery.js';
import { ISSUE_CATEGORIES, openIssue } from './issue-links.js';

export const feedbackState = { reactions: {}, ranking: 'Recent activity' };
const back = (kit, nav, sub) => kit.add({ kind: 'pill', corner: true, x: 300, y: 830, w: 320, h: 120, label: 'Back', sub, icon: 'back', name: 'back', onSelect: () => nav.back() });
const community = (p, params) => p.source === 'community' || p.kind === 'community' || p.id.startsWith('community-') || String(params.from).startsWith('community');
function guard(p, params, nav) {
  if (!community(p, params)) return false;
  if (!isPaid()) { queueMicrotask(() => nav.go('community')); return true; }
  if (!discoveryState.acceptedWarning) { queueMicrotask(() => nav.go('community-warning', { next: 'home-v2-preview', nextParams: params })); return true; }
  return false;
}
/** Simulates website session prefill only. It is not authentication or production storage. */
export function syncReviewSession() {
  try {
    if (signedIn()) localStorage.setItem('aerobeat-review-session', JSON.stringify({ email: state.mockEmail || 'review@example.test', handle: state.handle }));
    else localStorage.removeItem('aerobeat-review-session');
  } catch { /* Form remains editable when browser storage is unavailable. */ }
}
function note(kit, x, y, w, h, text, name) {
  return kit.add({ kind: 'panel', x, y, w, h, name, depth: 1.8, draw: (g, W, H) => {
    const lines = wrapLines(g, text, W - 44, { size: 17, weight: 400 });
    lines.forEach((line, i) => T(g, line, W / 2, H / 2 - (lines.length - 1) * 11 + i * 22 + 6, { size: 17, weight: 400, align: 'center', max: W - 44 }));
  } });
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
  const parts = [heading(kit, 800, 165, 'Sort playlists')];
  ['Recent activity', 'Most hearts this week', 'Completed workouts'].forEach((label, i) => parts.push(kit.add({ kind: 'pill', x: 800, y: 350 + i * 100, w: 660, h: 72, label, name: 'discovery-ranking-' + i, accent: feedbackState.ranking === label,
    onSelect: () => { feedbackState.ranking = label; nav.refresh(); } })));

  parts.push(back(kit, nav, 'Playlist preview')); return parts;
}
const previewBack = p => ['home-v2-preview', { ...p }];
export const feedbackScreens = {
  'playlist-issue': { build: issue, back: previewBack },
  'discovery-alternatives': { build: alternatives, back: previewBack },
};
