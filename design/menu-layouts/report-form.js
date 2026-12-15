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
  error.textContent = 'This link is not supported. Return to the playlist and reopen the appropriate form.';
  error.hidden = false;
  form.hidden = true;
} else {
  setup();
}
mountDemo();

function setup() {
  const playlist = params.get('playlist') ?? 'demo-playlist';
  const suppliedSongs = [...new Set(params.getAll('song'))];
  // Direct visits use local illustrative catalog rows; no remote catalog lookup.
  const fixtures = [
    { id: 'demo-song-1', title: 'Sunrise Run · Studio A' },
    { id: 'demo-song-2', title: 'Blue Horizon · Lumen Choir' },
    { id: 'demo-song-3', title: 'Glass Garden · The Glass Kites' },
  ];
  // Same-origin display-only context written by openIssue, never an auth/session source.
  let context = null;
  try {
    const stored = JSON.parse(window.localStorage.getItem('aerobeat-review-issue-context') ?? 'null');
    if (stored?.playlist?.id === playlist && Array.isArray(stored.songs)) context = stored;
  } catch {
    // Direct visits, unavailable storage and malformed context fall back to IDs.
  }
  const display = (value) => typeof value === 'string' ? value.trim() : '';
  // Resolve only supplied IDs; never add songs from the stored display context.
  // A supplied playlist with no songs is not silently replaced by unrelated demo songs.
  const songs = suppliedSongs.length ? suppliedSongs.map((id) => {
    const item = context?.songs.find((song) => song?.id === id);
    const title = display(item?.title), artist = display(item?.artist);
    return { id, title: title ? `${title}${artist ? ` · ${artist}` : ''}` : `Song: ${id}` };
  }) : params.has('playlist') ? [] : fixtures;
  const playlistName = display(context?.playlist?.name);
  document.querySelector('#playlist-context').textContent = playlistName || (params.has('playlist') ? `Playlist: ${playlist}` : 'Morning Mix');
  document.querySelector('#song-context').textContent = `${songs.length} song${songs.length === 1 ? '' : 's'}`;

  const other = new URL(copyright ? 'report.html' : './help/copyright/index.html', window.location.href);
  other.searchParams.set(copyright ? 'playlist' : 'playlistId', playlist);
  songs.forEach((song) => other.searchParams.append(copyright ? 'song' : 'songKey', song.id));
  if (copyright) other.searchParams.set('category', 'other');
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
      document.querySelector('#song-help').textContent = 'No songs available. Return to the playlist and select the songs for this concern.';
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
        document.querySelector('#session-note').textContent = 'Check your contact details before continuing.';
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
      ? `Thank you for sharing your concern about ${checks.filter((check) => check.checked).length} selected song(s).`
      : 'Thank you for sharing your concern.';
    confirmation.hidden = false;
    confirmation.focus();
  });
}

// Both external pages share this native DOM picker; no scene runtime or second UI framework.
function mountDemo() {
  document.querySelector('main').style.paddingTop = '88px';
  const button = document.createElement('button');
  button.id = 'demo'; button.type = 'button'; button.textContent = 'Demo';
  button.style.cssText = 'position:fixed;left:16px;top:16px;margin:0;z-index:10';
  button.setAttribute('aria-expanded', 'false');
  const dialog = document.createElement('dialog');
  dialog.id = 'demo-picker'; dialog.className = 'confirmation';
  dialog.style.cssText = 'margin:auto;max-width:calc(100% - 32px);width:420px';
  const heading = document.createElement('h2'); heading.textContent = 'Demo';
  dialog.append(heading);
  const close = () => { dialog.close(); button.setAttribute('aria-expanded', 'false'); };
  const choice = (name, label, action) => {
    const item = document.createElement('button');
    item.id = `demo-${name}`; item.type = 'button'; item.textContent = label;
    item.style.cssText = 'display:block;width:100%;margin-top:12px';
    item.addEventListener('click', () => { action(); close(); }); dialog.append(item);
  };
  for (const tier of ['Guest', 'Free', 'Pro']) choice(tier.toLowerCase(), `${tier} Athlete`, () => {
    document.querySelector('#session-note').textContent = tier === 'Guest'
      ? 'Guests are welcome. Enter your contact details below.' : `${tier} Athlete · Check your contact details before continuing.`;
  });
  choice('ready', 'Report form', () => { document.querySelector('#confirmation').hidden = true; });
  choice('confirmation', 'Thank-you message', () => {
    const message = document.querySelector('#confirmation');
    message.textContent = 'Thank you for sharing your concern.'; message.hidden = false; message.focus();
  });
  choice('close', 'Close', () => {});
  button.addEventListener('click', () => { dialog.showModal(); button.setAttribute('aria-expanded', 'true'); });
  dialog.addEventListener('close', () => button.setAttribute('aria-expanded', 'false'));
  document.body.append(button, dialog);
}
