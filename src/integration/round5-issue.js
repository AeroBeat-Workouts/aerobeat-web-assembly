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
