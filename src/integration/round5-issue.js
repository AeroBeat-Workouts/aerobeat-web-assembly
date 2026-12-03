// @ts-check
// Approved0.1.3 handoff only: the game chooses a website form, never submits a report.
const SITE = 'https://www.aerobeat-workouts.com';
export const ISSUE_CHOICES = Object.freeze([
  { id: 'offensive', label: 'Profanity / offensive' },
  { id: 'broken', label: 'Broken map / song' },
  { id: 'copyright', label: 'Copyright' },
  { id: 'other', label: 'Other' }
]);

/**
 * Identifiers from the actual selected catalog record, not account/form data.
 * Static authored collections have no server playlist ID; their songs still identify the issue.
 * @param {{id?:string, source?:string, maps?:{id?:string, provider?:string, mapId?:string}[]}} playlist
 */
export function playlistIssueContext(playlist) {
  const playlistSource = playlist.source === 'aerobeat-api' ? 'aerobeat' : playlist.source === 'beatsaver' ? 'beatsaver' : null;
  const songKeys = [...new Set((playlist.maps ?? []).flatMap((map) => {
    const provider = map.provider ?? (['beatsaver', 'aerobeat-authored'].includes(playlist.source ?? '') ? 'beatsaver' : null);
    const id = map.mapId ?? map.id;
    if (typeof provider !== 'string' || typeof id !== 'string' || !id || !['beatsaver', 'upload', 'youtube'].includes(provider)) return [];
    return [`${provider}:${provider === 'beatsaver' ? id.toLowerCase() : id}`];
  }))];
  return { ...(playlistSource && playlist.id ? { playlistId: playlist.id, playlistSource } : {}), songKeys };
}

/**
 * Canonical allowlisted website contract. Unknown properties are never copied to the URL.
 * @param {string} category
 * @param {{playlistId?:string, playlistSource?:string, songKeys?:string[]}} context
 */
export function issueFormUrl(category, context) {
  if (!ISSUE_CHOICES.some((choice) => choice.id === category)) throw new TypeError('Unknown issue category');
  const url = new URL(category === 'copyright' ? '/help/copyright/' : '/help/report/', SITE);
  url.searchParams.set('category', category);
  if (context.playlistId && ['aerobeat', 'beatsaver'].includes(context.playlistSource ?? '')) {
    url.searchParams.set('playlistId', context.playlistId);
    url.searchParams.set('playlistSource', context.playlistSource);
  }
  for (const key of context.songKeys ?? []) url.searchParams.append('songKey', key);
  return url.href;
}

/**
 * Completed native selection delegates the external navigation to the owning host.
 * The caller owns reveal and kit/menu lifetime, as with the other Round5 presenters.
 * @param {ReturnType<typeof import('../menu/kit/index.js').createKit>} kit
 * @param {{choose:(category:string)=>void, back:()=>void}} actions
 */
export function renderIssueChooser(kit, actions) {
  const parts = [];
  parts.push(kit.add({ kind: 'panel', x: 800, y: 150, w: 600, h: 100, depth: 1.9,
    key: 'issue-heading', name: 'issue-heading', label: 'Report an issue', size: 36 }));
  for (const [i, choice] of ISSUE_CHOICES.entries()) {
    parts.push(kit.add({ kind: 'pill', x: 800, y: 320 + i * 110, w: 640, h: 84,
      key: `issue-${choice.id}`, name: `issue-${choice.id}`, label: choice.label, size: 24, onSelect: () => actions.choose(choice.id) }));
  }
  parts.push(kit.add({ kind: 'pill', corner: true, x: 120, y: 880, w: 160, h: 90,
    key: 'issue-back', name: 'issue-back', label: 'Back', onSelect: () => actions.back() }));
  return { parts, update() {}, reveal: (options) => kit.reveal(parts, options), remove: () => { for (const part of parts) kit.remove(part); } };
}
