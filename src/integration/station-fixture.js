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

// Invented athlete stats, in the shape of GET /v1/stations/:id/stats (web-ui fixture shapes).
const rows = list => list.map(([rank, name, points, isSelf = false]) => ({ rank, name, points, isSelf }));
const board = (weekly, allTime) => ({ weekly: rows(weekly), allTime: rows(allTime) });
const STATS = {
  // Fever kept on every full song.
  'warm-up-wave': { points: 48250, weeklyPoints: 11310, accuracy: 91.4, grade: 'A', feverKept: true, leaderboards: {
    friends: board([[1, 'RiverDemo', 12840], [2, 'You', 11310, true], [3, 'MiraSample', 8420]],
      [[1, 'You', 48250, true], [2, 'RiverDemo', 45910], [3, 'MiraSample', 30275], [4, 'FixtureFox', 9180]]),
    global: board([[1, 'NovaDemo', 33120], [2, 'BeatSample', 29870], [3, 'TideRunner', 27440], [4, 'EchoFixture', 22010],
      [5, 'LumaDemo', 19780], [6, 'PaceMaker', 17350], [7, 'RiverDemo', 12840], [8, 'You', 11310, true],
      [9, 'JetSample', 10960], [10, 'MiraSample', 8420]],
    [[1, 'NovaDemo', 214600], [2, 'TideRunner', 189320], [3, 'BeatSample', 176905], [4, 'LumaDemo', 141230],
      [5, 'EchoFixture', 122480], [6, 'PaceMaker', 98760], [7, 'JetSample', 75310], [8, 'OrbitDemo', 61040],
      [9, 'You', 48250, true], [10, 'RiverDemo', 45910]]) } },
  // Partial songs only: points count, no accuracy or grade yet.
  'chill-flow': { points: 1320, weeklyPoints: 1320, accuracy: null, grade: null, feverKept: null, leaderboards: {
    friends: board([[1, 'You', 1320, true]], [[1, 'You', 1320, true]]), global: board([], []) } },
  // Friends sharing off: no friend rows. The athlete is outside this week's global top ten.
  'neon-drive': { points: 7640, weeklyPoints: 2210, accuracy: 78.2, grade: 'C', feverKept: false, leaderboards: {
    friends: board([], []),
    global: board([[1, 'NovaDemo', 21400], [2, 'TideRunner', 19860], [3, 'BeatSample', 18230], [4, 'LumaDemo', 15540],
      [5, 'EchoFixture', 13980], [6, 'PaceMaker', 11720], [7, 'JetSample', 9310], [8, 'OrbitDemo', 8044],
      [9, 'RiverDemo', 6120], [10, 'MiraSample', 5480], [27, 'You', 2210, true]],
    [[1, 'NovaDemo', 98200], [2, 'BeatSample', 87340], [3, 'You', 7640, true]]) } },
};

/** @param {string} id */
export function fixtureStats(id) { return STATS[id] ?? null; }
