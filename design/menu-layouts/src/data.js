// Fake data for the menu layouts mockup. Generic names and procedural covers only (no real bands,
// games or songs), so screenshots can be shared. Nothing here calls an API.
import { inputReady } from './input-policy.js';
import { makeCanvas, profileIcon } from '@aerobeat/web-ui/menu-kit';

// Browser-local selected input survives the required refresh when switching modes.
export const INPUT_MODE_KEY = 'aerobeat.input-mode';

const SONGS = ['Sunrise Run', 'Blue Horizon', 'Glass Garden', 'Cloud Steps', 'Tidal Drift', 'Paper Comet', 'Lantern Bay', 'Soft Static',
  'Orbit Lane', 'Morning Signal', 'Silver Tide', 'Open Water', 'Bright Meadow', 'Long Echo', 'Northern Glow', 'High Tide',
  'Little Thunder', 'Neon Fern', 'Quiet Engine', 'Last Light', 'Coral Steps', 'Kite Season', 'Salt Air', 'Harbour Lights'];
const ARTISTS = ['Studio A', 'Lumen Choir', 'The Glass Kites', 'Harbor Nine', 'Mira Vale', 'Night Ferry'];

const HUES = [[205, 190], [165, 140], [40, 18], [280, 220], [120, 180], [330, 20], [190, 250], [60, 30]];
const coverCache = new Map();
/** Procedural cover art: a soft two-colour gradient, a sun disc and a few waves. */
export function cover(seed) {
  // Latest's public daily already supplies decoded cover images, or null if unavailable.
  if (seed === null || typeof seed === 'object') return seed;
  if (coverCache.has(seed)) return coverCache.get(seed);
  let s = seed * 9301 + 49297; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const [h1, h2] = HUES[seed % HUES.length];
  const c = makeCanvas(256, 256, (g) => {
    const lg = g.createLinearGradient(0, 0, 256, 256);
    lg.addColorStop(0, `hsl(${h1} 85% 62%)`); lg.addColorStop(1, `hsl(${h2} 80% 38%)`);
    g.fillStyle = lg; g.fillRect(0, 0, 256, 256);
    const cx = 70 + rnd() * 115, cy = 60 + rnd() * 75, r = 30 + rnd() * 25;
    const rg = g.createRadialGradient(cx, cy, 2, cx, cy, r);
    rg.addColorStop(0, 'rgba(255,255,240,0.95)'); rg.addColorStop(1, 'rgba(255,255,240,0.15)');
    g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    for (let k = 0; k < 3; k++) {
      const y0 = 150 + k * 30 + rnd() * 10, a = 7 + rnd() * 8, f = 0.024 + rnd() * 0.02;
      g.beginPath(); g.moveTo(0, 256);
      for (let x = 0; x <= 256; x += 4) g.lineTo(x, y0 + Math.sin(x * f + k) * a);
      g.lineTo(256, 256); g.closePath();
      g.fillStyle = `hsla(${h2 + k * 12} 70% ${30 + k * 6}% / 0.55)`; g.fill();
    }
  }, 1);
  coverCache.set(seed, c);
  return c;
}

const fmt = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
function playlist(id, name, owner, n, k, extra = {}) {
  const songs = Array.from({ length: n }, (_, i) => {
    const sec = 150 + ((i * 37 + k * 11) % 110);
    return { title: SONGS[(i + k) % SONGS.length], artist: ARTISTS[(i + k) % ARTISTS.length], sec, length: fmt(sec), cover: (i + k) % 8 + 10,
      // Review fixture copy makes the approved two-line / Read More song view inspectable.
      description: i === 0 ? 'Find a steady rhythm through the opening phrases, then follow the melody into longer sequences. Leave room for each movement and keep a comfortable pace as the final chorus brings the workout back to its opening pulse.' : null };
  });
  const total = songs.reduce((a, s) => a + s.sec, 0);
  return { id, name, owner, songs, cover: k % 8 + 1, total: `${Math.round(total / 60)} min`, completed: false, ...extra };
}

export const PLAYLISTS = {
  daily: playlist('sample-morning-mix', 'Morning Mix', 'AeroBeat', 20, 0, { daily: true, free: true, completed: true, theme: 'frutiger-aqua', themeName: 'Frutiger Aqua',
    description: 'Start with a bright, steady warm-up, then build into longer phrases and a livelier finish. Morning Mix brings short songs together for a complete session, with room to settle into the rhythm before the final sprint. Choose a comfortable difficulty and make this workout your own.',
    themeNote: 'Bright and steady: a warm-up that builds to a sprint.', community: '1,240 athletes · 52k punches this week',
    last: { score: 46800, accuracy: 91, when: 'today' }, best: { score: 48900, accuracy: 94, when: 'this week' } }),
  recommended: playlist('recommended', 'Lagoon Drive', 'Studio A', 14, 5, { kind: 'Recommended', theme: 'winter-holidays', themeName: 'Winter Holidays',
    themeNote: 'Long, rolling arcs; good for Flow.', community: '860 athletes · 31k hits this week', last: null, best: null }),
  popular: playlist('popular', 'Cloud Steps', 'Studio B', 12, 9, { kind: 'Popular', completed: true, theme: 'new-years', themeName: "New Year's",
    themeNote: 'Fast jabs and hooks in short bursts.', community: '4,310 athletes · 210k punches this week', last: { score: 39100, accuracy: 84, when: 'earlier' }, best: { score: 41200, accuracy: 87, when: 'earlier' } }),
  newToYou: playlist('newToYou', 'Night Lights', 'Studio C', 16, 13, { kind: 'New To You', theme: 'frutiger-aero', themeName: 'Frutiger Aero',
    themeNote: 'Mellow tempo, wide reaches.', community: '512 athletes · 18k hits this week', last: null, best: null }),
};
export const LIBRARY = [
  playlist('lib1', 'Harbour Lights', 'You', 9, 3), playlist('lib2', 'Salt Air', 'You', 22, 7), playlist('lib3', 'Kite Season', 'Studio D', 11, 11),
  playlist('lib4', 'Coral Steps', 'Studio E', 18, 15), playlist('lib5', 'Long Echo', 'Studio F', 7, 19), playlist('lib6', 'High Tide', 'You', 13, 2),
];
for (const p of LIBRARY) Object.assign(p, { theme: 'frutiger-aqua', themeName: 'Frutiger Aqua', themeNote: 'Your own mix.', community: '120 athletes this week', last: null, best: null });

export const THEMES = [
  { id: 'frutiger-aqua', name: 'Frutiger Aqua', preview: './previews/frutiger-aqua.jpg', free: true },
  { id: 'frutiger-aero', name: 'Frutiger Aero', preview: './previews/frutiger-aero.jpg' },
  { id: 'winter-holidays', name: 'Winter Holidays', preview: './previews/winter-holidays.webp' },
  { id: 'new-years', name: "New Year's", preview: './previews/new-years.webp' },
];

export const FRIENDS = [
  { handle: 'sam#4821', best: 48200, when: 'this week', minutes: 96, last: 'today' },
  { handle: 'rio_k#1093', best: 45150, when: 'this week', minutes: 64, last: 'today' },
  { handle: 'juno#7720', best: 44010, when: 'earlier', minutes: 40, last: 'this week' },
  { handle: 'pax#3307', best: 39800, when: 'earlier', minutes: 22, last: 'this week' },
  { handle: 'lee_m#5512', best: 37100, when: 'earlier', minutes: 0, last: 'earlier' },
];
export const FEED = [
  { who: 'sam#4821', what: 'finished Morning Mix · 24 min', when: 'today', reactions: { '👍': 2, '🔥': 1 } },
  { who: 'rio_k#1093', what: 'kept a 9-day streak', when: 'today', reactions: { '🙌': 3 } },
  { who: 'juno#7720', what: 'beat their best on Cloud Steps', when: 'this week', reactions: {} },
  { who: 'you', what: 'finished Lagoon Drive · 31 min', when: 'this week', reactions: { '💯': 1, '❤️': 2 }, reactedBy: ['sam#4821', 'pax#3307'] },
  { who: 'pax#3307', what: 'finished Night Lights · 18 min', when: 'earlier', reactions: { '👍': 1 } },
];
export const REACTIONS = ['👍', '💯', '🙌', '❤️', '🔥'];

// My Music (paid): the athlete's own songs (uploads and YouTube links), personal playlists shared with
// friends, and playlists friends shared (free athletes can play those). Limits from the My Music plan.
const MUSIC_STATES = ['making', 'ready', 'failed', 'removed'];
const mySongs = Array.from({ length: 212 }, (_, i) => {
  const sec = 160 + ((i * 41) % 100);
  return { id: 'song' + i, title: SONGS[(i * 7) % SONGS.length], artist: ARTISTS[(i * 5 + Math.floor(i / SONGS.length)) % ARTISTS.length], sec, length: fmt(sec),
    cover: (i * 3) % 8 + 10, source: i % 3 ? 'file' : 'youtube', state: i < 4 ? MUSIC_STATES[i] : i % 37 === 9 ? 'making' : 'ready' };
});
function mix(id, name, idx, extra = {}) {
  const songs = idx.map((i) => mySongs[i]);
  const total = songs.reduce((a, s) => a + s.sec, 0);
  return { id, name, songs, cover: (idx[0] % 8) + 1, total: `${Math.round(total / 60)} min`, theme: 'frutiger-aqua', themeName: 'Frutiger Aqua',
    themeNote: 'Your own mix.', community: 'Your playlist', last: null, best: null, sharedWith: [], ...extra };
}
export const MUSIC = {
  maxSongs: 500, maxPlaylists: 50, maxPlaylistSongs: 100, maxShareFriends: 25,
  songs: mySongs,
  playlists: [
    mix('mine-1', 'Harbour Mornings', [1, 3, 4, 5, 6, 7, 8, 10, 11], { sharedWith: ['sam#4821', 'rio_k#1093', 'juno#7720'] }),
    mix('mine-2', 'Lunch Sprint', [12, 13, 14, 15, 16, 17], { sharedWith: ['pax#3307'] }),
    mix('mine-3', 'Cool Down', [20, 21, 22, 23, 24]),
  ],
  // shared with me: from friends (their songs play for me even on a free account)
  shared: [
    playlist('shared-1', 'Sweat Set', 'sam#4821', 12, 4, { from: 'sam#4821' }),
    playlist('shared-2', 'Friday Rounds', 'rio_k#1093', 8, 9, { from: 'rio_k#1093' }),
    playlist('shared-3', 'Night Ride', 'juno#7720', 10, 14, { from: 'juno#7720' }),
  ],
};
for (const p of MUSIC.shared) Object.assign(p, { theme: 'frutiger-aqua', themeName: 'Frutiger Aqua', themeNote: 'Shared by a friend.', community: `Shared by ${p.from}`, last: null, best: null });
export const REQUESTS = [{ handle: 'mika#2204' }, { handle: 'tess_o#8150' }];

/** Mockup state: who is playing, how, and what they have chosen. Persisted per page load only. */
export const state = {
  input: null,           // 'webcam' | 'vr' | 'mouse' (set on setup)
  get inputReady() { return inputReady(this); },
  calibrated: false,     // one-time: set on first-run calibration (or Settings > Recalibrate); with input, launch opens Home
  account: 'guest',      // 'guest' | 'free' | 'premium'
  handle: 'sam_e#4821', score: 54, streak: 6, weekMinutes: 112,
  age: 'adult',          // 'adult' | 'teen'
  dev: false,
  admin: false,          // admin athlete (Demo → Athlete: Admin); sees admin-only Settings > Theme rows
  friends: 'some',       // 'some' | 'none'
  personalTheme: 'frutiger-aqua',
  // per athlete: playlist detail recalls the last choices as preferences for the next playlist
  // modifiers: Playlist preview (lane 'off' | '90' | '360'); obstacles/oneHanded/seated mirror options.
  // knees: Knee strikes On/Off, OFF by default for everyone (Derrick Dec 9 09:31); Pro-only to change; independent of
  // mode and lane changes (C4 15:23). mirror/speed: Mirror and Playback Speed modifiers (Derrick Dec 9 08:55).
  prefs: { mode: 'flow', useTheme: true, options: { obstaclesOff: false, oneHanded: false, seated: false },
    modifiers: { lane: 'off', obstacles: true, noBombs: false, oneHanded: null, seated: false, knees: false, mirror: false, speed: 1 } },
  comfort: { seated: false, reducedMotion: false },
  audio: { music: 8, sfx: 6 },
  privacy: { capture: true, friends: true, shareWorkouts: true, shareStreak: true, shareMinutes: true, shareBests: true, shareScore: true, handleSearch: true, country: true },
  notify: { email: { requests: true, reactions: false, beaten: true, weekly: true }, sms: false, tz: 'America/New_York' },
};
export const isPaid = () => state.account === 'premium';
export const signedIn = () => state.account !== 'guest';

// Demo identities are local fixtures, separate from Game athlete IDs.
const iconKey = () => `aerobeat.demo.profileIcon.${state.handle}`;
const icons = new Map();
export function currentProfileIcon() {
  if (!signedIn()) return undefined;
  const key = iconKey();
  if (!icons.has(key)) {
    let id;
    try { id = localStorage.getItem(key); } catch { /* Storage unavailable. */ }
    icons.set(key, id);
  }
  return profileIcon(icons.get(key), isPaid());
}
export function chooseProfileIcon(id) {
  const key = iconKey();
  icons.set(key, id);
  try { localStorage.setItem(key, id); } catch { /* Keep the session choice. */ }
}
