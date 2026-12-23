// @ts-check
// Invented station data used until the station routes (4cfzk.6.2) are deployed. Not real songs.
import { STATION_IDS } from '@aerobeat/web-ui/screens';

const NAMES = ['Warm-Up Wave', 'Chill Flow', 'Pulse Pop', 'Neon Drive', 'Hip-Hop Heat', 'K-Pop Power',
  'Otaku Arena', 'Level Up', 'Riff Riot', 'Bass Drop', 'Peak Hour', "Eras: '80s Rewind", "Eras: '90s Remix",
  'Eras: 2000s Replay', 'Eras: 2010s Refresh', 'Eras: 2020s Now'];
const DESCRIPTIONS = ['Easy songs from every genre; a gentle first station', 'Lo-fi, downtempo, indie and acoustic',
  'Mainstream pop hits', 'Synthwave and retro electronic', 'Hip-hop and rap', 'K-pop',
  'Anime openings, J-pop and J-rock', 'Video game and game-soundtrack music', 'Rock, punk and metal',
  'EDM, dubstep and drum & bass', 'The hardest songs from every genre', 'Top hits of 1980–1989, any genre',
  'Top hits of 1990–1999, any genre', 'Top hits of 2000–2009, any genre', 'Top hits of 2010–2019, any genre',
  'Top hits of 2020 to today, any genre'];
const SONGS = /** @type {const} */ ([['Glass Harbour', 'The Sample Tides', 184], ['Second Wind', 'Mira Demo', 201],
  ['Lantern Run', 'Fixture Club', 167], ['Open Sky', 'Placeholder Parade', 222]]);

export const fixtureStations = Object.freeze(STATION_IDS.map((id, i) =>
  Object.freeze({ id, name: NAMES[i], description: DESCRIPTIONS[i], cover: null, offAir: false })));

/** One station day: the invented songs in a per-station rotation, 10 s apart (plan §4.1).
 * @param {string} stationId @param {number} dayStartMs */
export function fixtureSchedule(stationId, dayStartMs) {
  const slots = [];
  let at = 0;
  for (let i = 0; ; i++) {
    const n = (i + Math.max(0, STATION_IDS.indexOf(stationId))) % SONGS.length;
    const [title, artist, seconds] = SONGS[n];
    if (at + seconds > 86_400) break;
    slots.push({ i, startSec: at, endSec: at + seconds, provider: 'beatsaver', mapId: `fixture-${n}`, versionHash: '',
      title, artist, cover: '', source: 'pool' });
    at += seconds + 10;
  }
  return { stationId, date: new Date(dayStartMs).toISOString().slice(0, 10), dayStartMs, slots, tomorrow: null };
}
