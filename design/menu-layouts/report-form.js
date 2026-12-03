// Standalone design-only forms. No network, auth, submission, or contact-data persistence.
const categories = ['offensive/profanity', 'broken map/song', 'copyright', 'other'];
const copyright = document.body.dataset.form === 'copyright';
const form = document.querySelector('#issue-form');
const params = new URLSearchParams(window.location.search);
const allowed = new Set(['playlist', 'song', 'category']);
const suppliedCategory = params.get('category');
const invalid = [...params.keys()].some((key) => !allowed.has(key))
  || params.getAll('playlist').length > 1 || params.getAll('category').length > 1
  || [...params.values()].some((value) => !value.trim())
  || (suppliedCategory !== null && !categories.includes(suppliedCategory))
  || (suppliedCategory !== null && (suppliedCategory === 'copyright') !== copyright);

if (invalid) {
  const error = document.querySelector('#link-error');
  error.textContent = 'This mock link is not supported. Only playlist, repeated song IDs and a matching category are accepted. Return to the playlist and reopen the appropriate form.';
  error.hidden = false;
  form.hidden = true;
} else {
  setup();
}

function setup() {
  const playlist = params.get('playlist') ?? 'demo-playlist';
  const suppliedSongs = [...new Set(params.getAll('song'))];
  // No remote catalog lookup: direct visits use these explicitly fictional local fixtures.
  const fixtures = [
    { id: 'demo-song-1', title: 'Sunrise Run · Studio A' },
    { id: 'demo-song-2', title: 'Blue Horizon · Lumen Choir' },
    { id: 'demo-song-3', title: 'Glass Garden · The Glass Kites' },
  ];
  // Same-origin display-only MOCK context written by openIssue, never an auth/session source.
  let context = null;
  try {
    const stored = JSON.parse(window.localStorage.getItem('aerobeat-review-issue-context') ?? 'null');
    if (stored?.playlist?.id === playlist && Array.isArray(stored.songs)) context = stored;
  } catch {
    // Direct visits, unavailable storage and malformed mock context fall back to IDs.
  }
  const display = (value) => typeof value === 'string' ? value.trim() : '';
  // Resolve only supplied IDs; never add songs from the stored display context.
  // A supplied playlist with no songs is not silently replaced by unrelated demo songs.
  const songs = suppliedSongs.length ? suppliedSongs.map((id) => {
    const mock = context?.songs.find((song) => song?.id === id);
    const title = display(mock?.title), artist = display(mock?.artist);
    return { id, title: title ? `${title}${artist ? ` · ${artist}` : ''}` : `Song ID: ${id}` };
  }) : params.has('playlist') ? [] : fixtures;
  const playlistName = display(context?.playlist?.name);
  document.querySelector('#playlist-context').textContent = playlistName
    ? `${playlistName} · Playlist ID: ${playlist}` : `Playlist ID: ${playlist}`;
  document.querySelector('#song-context').textContent = suppliedSongs.length
    ? `${songs.length} song ID${songs.length === 1 ? '' : 's'} supplied. Display names use local mock context when available, not a production service.`
    : params.has('playlist') ? 'No song IDs were supplied for this playlist.' : 'Direct-visit example: three fictional local songs.';

  const other = new URL(copyright ? 'report.html' : 'copyright.html', window.location.href);
  other.searchParams.set('playlist', playlist);
  songs.forEach((song) => other.searchParams.append('song', song.id));
  other.searchParams.set('category', copyright ? 'other' : 'copyright');
  document.querySelector('#other-form').href = other.href;

  let checks = [];
  if (copyright) {
    const list = document.querySelector('#songs');
    for (const song of songs) {
      const label = document.createElement('label');
      label.className = 'check';
      const check = document.createElement('input');
      check.type = 'checkbox'; check.name = 'song'; check.value = song.id;
      const text = document.createElement('span');
      text.textContent = song.title;
      label.append(check, text); list.append(label); checks.push(check);
    }
    if (!checks.length) {
      document.querySelector('#song-help').textContent = 'No songs available. Return to the playlist and open this form with its song IDs to simulate a copyright report.';
      form.querySelector('button').disabled = true;
    }
    // Native constraint validation for a group: first checkbox carries the group constraint.
    const validateSongs = () => checks[0]?.setCustomValidity(checks.some((check) => check.checked)
      ? '' : 'Select at least one song for this copyright concern.');
    checks.forEach((check) => check.addEventListener('change', validateSongs));
    validateSongs();
  } else {
    document.querySelector('#category').value = suppliedCategory ?? 'other';
  }

  try {
    const session = JSON.parse(window.localStorage.getItem('aerobeat-review-session') ?? 'null');
    if (session && typeof session === 'object') {
      for (const key of ['email', 'handle']) {
        if (typeof session[key] === 'string') document.getElementById(key).value = session[key];
      }
      if (typeof session.email === 'string' || typeof session.handle === 'string') {
        document.querySelector('#session-note').textContent = 'Prefilled from this origin’s mock review session, not a verified sign-in. You can edit these details.';
      }
    }
  } catch {
    // Storage may be disabled or malformed; guests can still type both fields.
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const confirmation = document.querySelector('#confirmation');
    confirmation.textContent = copyright
      ? `Simulation complete for ${checks.filter((check) => check.checked).length} selected song(s). No copyright report or legal notice was sent. No form contents were saved.`
      : 'Simulation complete. No report was sent, no moderation action was taken, and no form contents were saved.';
    confirmation.hidden = false;
    confirmation.focus();
  });
}
