// My Music, under Library: Songs, Add song, My playlists, Shared with me (tabs down the left, as in
// Friends). Fake data only (data.js MUSIC); nothing calls an API. Limits come from the My Music plan:
// 500 songs, 50 playlists, 25 friends per playlist.
//
// Tiers: Premium gets every tab. A signed-in free athlete gets the Library too, but it opens on
// "Shared with me" (playlists friends shared, playable on a free account) and the other three tabs
// carry the Premium crown. A guest sees the Library dome crowned on home and a sign-in prompt here.
//
// Adding a song is a flat-screen action: "Choose file / Paste link" opens a small DOM form (file
// picker, YouTube link, title, artist and the required rights box). In VR the tab says "Add songs
// from a browser" and goes through the same "Leaving VR" step as sign-in.
import { C, SOFT, T, coverDisc, hairline, sunPill, toggle, crown, wrapLines } from './kit.js';
import { MUSIC, FRIENDS, state, isPaid, signedIn, cover } from './data.js';
import { heading } from './screens.js';
import { keyboard } from './screens-account.js';
import { gameplay } from './gameplay.js';

const backDome = (kit, nav, sub = null) => kit.add({ kind: 'dome', x: 300, y: 830, w: 320, h: 160, label: 'Back', sub, icon: 'back', name: 'back', onSelect: () => nav.back() });
const TABS = [['songs', 'Songs'], ['add', 'Add song'], ['playlists', 'My playlists'], ['shared', 'Shared with me']];
const X = 960, W = 900;                 // the content column, right of the tabs
const PER = 5;                          // songs per page
const STATUS = {
  making: ['Making your maps…', C.sun], ready: ['Ready', '#BFF3E3'], failed: ['Failed', '#F8C9C4'],
};
const play = (nav, p) => { gameplay.start(p, state.prefs.mode); nav.go('play', { id: p.id }); };
/** A one-song run (a Ready song played from the Songs tab). */
const songRun = (s) => ({ id: s.id, name: s.title, songs: [s], community: 'From My Music', theme: 'frutiger-aqua' });
const songCounter = () => `${MUSIC.songs.length} of ${MUSIC.maxSongs} songs`;

function library({ kit, nav, params, menu }) {
  closeAddForm();
  if (!signedIn()) return [heading(kit, 800, 260, 'My Music', 'Sign in to play playlists friends share with you.'),
    kit.add({ kind: 'pill', x: 800, y: 420, w: 320, h: 70, accent: true, label: 'Sign in', name: 'music-signin', onSelect: () => nav.go('signin', { from: 'library' }) }),
    backDome(kit, nav, 'Home')];
  const paid = isPaid();
  // free athletes open on Shared with me; the other tabs are Premium
  const tab = paid ? (params.tab ?? 'songs') : 'shared';
  const parts = [heading(kit, 800, 80, 'My Music')];
  TABS.forEach(([id, label], i) => parts.push(kit.add({ kind: 'pill', x: 260, y: 170 + i * 74, w: 260, h: 58, label, size: 20, accent: id === tab, name: 'music-tab-' + id,
    locked: !paid && id !== 'shared', onSelect: () => nav.go('library', { tab: id }) })));
  const top = (left, right, name) => kit.add({ kind: 'panel', x: X, y: 178, w: W, h: 56, depth: 1.8, name, draw: (g, Wd, H) => {
    const rw = right ? T(g, right, Wd - 30, H / 2 + 6, { size: 16, weight: 400, align: 'right', color: SOFT, max: Wd * 0.55 }) : 0;
    T(g, left, 30, H / 2 + 7, { size: 20, max: Wd - 90 - rw });
  } });
  if (tab === 'songs') parts.push(...songsTab({ kit, nav, params, top }));
  else if (tab === 'add') parts.push(...addTab({ kit, nav, params, menu, top }));
  else if (tab === 'playlists') parts.push(...playlistsTab({ kit, nav, params, top }));
  else parts.push(...sharedTab({ kit, nav, top, paid }));
  parts.push(backDome(kit, nav, 'Home'));
  return parts;
}

// ---- Songs: the paged list with each song's state ------------------------------------------------
function songsTab({ kit, nav, params, top }) {
  const page = params.page ?? 0, pages = Math.ceil(MUSIC.songs.length / PER);
  const parts = [top(songCounter(), 'Uploads and YouTube links · maps are made for you', 'music-counter')];
  MUSIC.songs.slice(page * PER, page * PER + PER).forEach((s, k) => {
    const i = page * PER + k, y = 260 + k * 88, sel = params.sel === i && s.state === 'ready';
    const row = kit.add({ kind: 'pill', x: X - 130, y, w: 640, h: 74, depth: 1.8, name: 'music-row-' + i, accent: sel,
      onSelect: () => { if (s.state === 'ready') nav.go('library', { tab: 'songs', page, sel: i }); },
      draw: (g, Wd, H) => {
        coverDisc(g, cover(s.cover), 44, H / 2, 22);
        if (s.state === 'removed') {
          T(g, s.title, 80, 32, { size: 19, color: SOFT, max: Wd - 110 });
          T(g, 'Removed after a copyright notice.', 80, 55, { size: 15, weight: 400, max: Wd - 110 });
          return;
        }
        const [label, fill] = STATUS[s.state];
        const pw = sunPill(g, label, Wd - 26, H / 2 - 13, 14, { align: 'right', fill });
        const lw = T(g, s.length, Wd - 40 - pw, H / 2 + 6, { size: 15, weight: 400, align: 'right', color: SOFT });
        const max = Wd - 80 - pw - lw - 50;
        T(g, s.title, 80, 32, { size: 19, max });
        T(g, `${s.artist} · ${s.source === 'youtube' ? 'YouTube link' : 'Uploaded file'}`, 80, 55, { size: 14, weight: 400, color: SOFT, max });
      } });
    parts.push(row);
    // the action beside the row: Play (a selected Ready song), Try again (Failed), Learn more (removed)
    if (sel) parts.push(kit.add({ kind: 'pill', x: X + 330, y, w: 220, h: 62, accent: true, icon: 'play', label: 'Play', size: 20, name: 'music-song-play', onSelect: () => play(nav, songRun(s)) }));
    else if (s.state === 'failed') {
      const retry = kit.add({ kind: 'pill', x: X + 330, y, w: 220, h: 62, label: 'Try again', size: 20, name: 'music-retry-' + i,
        onSelect: () => { s.state = 'making'; row.redraw(); kit.remove(retry); } });
      parts.push(retry);
    } else if (s.state === 'removed') parts.push(kit.add({ kind: 'pill', x: X + 330, y, w: 220, h: 62, label: 'Learn more', size: 20, name: 'music-learn-' + i,
      onSelect: () => nav.go('music-copyright', { page }) }));
  });
  if (pages > 1) {
    parts.push(kit.add({ kind: 'pill', x: X - 250, y: 712, w: 200, h: 54, label: page > 0 ? 'Up' : 'Top', size: 18, name: 'music-songs-up', disabled: page === 0,
      onSelect: () => nav.go('library', { tab: 'songs', page: page - 1 }) }));
    parts.push(kit.add({ kind: 'pill', x: X - 20, y: 712, w: 220, h: 54, label: `More (${page + 1}/${pages})`, size: 18, name: 'music-songs-more', disabled: page >= pages - 1,
      onSelect: () => nav.go('library', { tab: 'songs', page: page + 1 }) }));
  }
  return parts;
}
function copyright({ kit, nav }) {
  return [heading(kit, 800, 150, 'Removed after a copyright notice.'),
    kit.add({ kind: 'panel', x: 800, y: 380, w: 820, h: 260, depth: 1.8, name: 'copyright-note', draw: (g, Wd) => {
      const lines = wrapLines(g, 'A rights holder sent us a copyright notice for this song, so we removed it from your library and from any playlist it was in. Your other songs are not affected.', Wd - 80, { size: 20 });
      lines.slice(0, 4).forEach((l, i) => T(g, l, 40, 56 + i * 30, { size: 20, weight: 400, max: Wd - 80 }));
      hairline(g, 36, 186, Wd - 72);
      T(g, 'Think it was a mistake? aerobeat-workouts.com/help/copyright', 40, 226, { size: 18, max: Wd - 80 });
    } }),
    backDome(kit, nav, 'My Music')];
}

// ---- Add song: a DOM form on flat screens, "Add songs from a browser" in VR ------------------------
function addTab({ kit, nav, params, menu, top }) {
  const vr = menu.xr.active || params.vr;
  const parts = [top(songCounter(), 'Up to 12 new songs a day', 'music-counter')];
  if (vr) {
    parts.push(kit.add({ kind: 'panel', x: X, y: 330, w: W, h: 170, depth: 1.8, name: 'music-add-vr-note', draw: (g, Wd) => {
      T(g, 'Add songs from a browser', 36, 56, { size: 28, max: Wd - 72 });
      T(g, 'Choosing a file or pasting a link happens on a flat screen.', 36, 96, { size: 19, weight: 400, max: Wd - 72 });
      T(g, 'Your songs and playlists play here in VR as soon as their maps are ready.', 36, 128, { size: 19, weight: 400, max: Wd - 72 });
    } }));
    parts.push(kit.add({ kind: 'pill', x: X, y: 480, w: 360, h: 70, accent: true, icon: 'browser', label: 'Open in browser', name: 'music-add-browser',
      onSelect: () => nav.go('leave-vr', { why: 'add songs', from: 'library', fromParams: { tab: 'add', vr: true } }) }));
    return parts;
  }
  parts.push(kit.add({ kind: 'panel', x: X, y: 330, w: W, h: 170, depth: 1.8, name: 'music-add-note', draw: (g, Wd) => {
    T(g, 'Add a song from a file or a YouTube link', 36, 56, { size: 26, max: Wd - 72 });
    T(g, 'MP3, M4A, OGG, FLAC, WAV or WebM, up to 64 MB.', 36, 96, { size: 19, weight: 400, max: Wd - 72 });
    T(g, 'We make the maps for you; a new song counts toward 12 new songs a day.', 36, 128, { size: 19, weight: 400, max: Wd - 72 });
  } }));
  parts.push(kit.add({ kind: 'pill', x: X, y: 480, w: 420, h: 76, accent: true, label: 'Choose file / Paste link', size: 22, name: 'music-add-open', onSelect: () => openAddForm(nav) }));
  parts.push(kit.add({ kind: 'pill', x: X, y: 580, w: 320, h: 56, label: 'Show the VR version', size: 18, name: 'music-add-vr', onSelect: () => nav.go('library', { tab: 'add', vr: true }) }));
  return parts;
}
/** The flat-screen add form (DOM over the canvas). It closes on any screen change. */
let form = null, formWatch = null;
function closeAddForm() { formWatch?.disconnect(); formWatch = null; form?.remove(); form = null; }
function openAddForm(nav) {
  closeAddForm();
  form = document.createElement('div');
  form.id = 'music-add';
  form.innerHTML = `<style>
    #music-add { position: fixed; inset: 0; z-index: 12; display: flex; align-items: center; justify-content: center; background: rgba(11,69,102,0.32); font-family: 'Aqua Sans', system-ui, sans-serif; color: #0B4566; }
    #music-add form { width: 520px; background: #fff; border: 2px solid rgba(11,69,102,0.55); border-radius: 26px; padding: 26px 32px; box-shadow: 0 18px 50px rgba(11,69,102,0.3); display: grid; gap: 12px; }
    #music-add h2 { margin: 0 0 4px; font-size: 26px; }
    #music-add label { display: grid; gap: 4px; font-size: 15px; font-weight: 700; }
    #music-add input[type=text], #music-add input[type=url], #music-add input[type=file] { font: 400 17px 'Aqua Sans', system-ui, sans-serif; color: #0B4566; padding: 9px 12px; border: 1.4px solid #4E7A93; border-radius: 12px; background: #fff; }
    #music-add .or { text-align: center; color: #4E7A93; font-size: 14px; }
    #music-add .row { display: flex; gap: 12px; } #music-add .row label { flex: 1; }
    #music-add label.rights { display: flex; gap: 10px; align-items: center; font-size: 17px; margin-top: 4px; }
    #music-add label.rights input { width: 22px; height: 22px; accent-color: #2EC9CF; }
    #music-add .buttons { display: flex; justify-content: flex-end; gap: 12px; margin-top: 8px; }
    #music-add button { font: 700 18px 'Aqua Sans', system-ui, sans-serif; color: #0B4566; padding: 11px 26px; border-radius: 26px; border: 1.6px solid rgba(11,69,102,0.55); background: #F4FAFC; cursor: pointer; }
    #music-add button.add { background: #FFD978; }
    #music-add button:disabled { opacity: 0.45; cursor: default; }
  </style>
  <form>
    <h2>Add a song</h2>
    <label>Audio file<input id="music-file" type="file" accept="audio/*"></label>
    <div class="or">or</div>
    <label>YouTube link<input id="music-link" type="url" placeholder="https://www.youtube.com/watch?v=…"></label>
    <div class="row"><label>Title<input id="music-title" type="text" placeholder="Song title"></label><label>Artist<input id="music-artist" type="text" placeholder="Artist"></label></div>
    <label class="rights"><input id="music-rights" type="checkbox">I have the rights to upload this</label>
    <div class="buttons"><button type="button" id="music-add-cancel">Cancel</button><button type="submit" class="add" id="music-add-submit" disabled>Add</button></div>
  </form>`;
  document.body.appendChild(form);
  const $ = (id) => form.querySelector('#' + id);
  // Add needs the rights box and a file or a link
  const sync = () => { $('music-add-submit').disabled = !($('music-rights').checked && ($('music-file').files.length || $('music-link').value.trim())); };
  for (const id of ['music-rights', 'music-file', 'music-link']) { $(id).addEventListener('input', sync); $(id).addEventListener('change', sync); }
  $('music-add-cancel').addEventListener('click', closeAddForm);
  form.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    if ($('music-add-submit').disabled) return;
    const file = $('music-file').files[0], youtube = !file;
    const title = $('music-title').value.trim() || (file ? file.name.replace(/\.[^.]+$/, '') : 'New song');
    MUSIC.songs.unshift({ id: 'song-new-' + MUSIC.songs.length, title, artist: $('music-artist').value.trim() || 'Unknown artist', sec: 200, length: '3:20',
      cover: 13, source: youtube ? 'youtube' : 'file', state: 'making', attestedAt: new Date().toISOString() });
    closeAddForm();
    nav.go('library', { tab: 'songs' });
  });
  // any navigation (main.js sets body[data-screen] on every screen change) closes the form
  formWatch = new MutationObserver(closeAddForm);
  formWatch.observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
}

// ---- My playlists: list, detail (Play, Share) and New playlist ---------------------------------------
const sharedLine = (p) => `${p.sharedWith.length} of ${MUSIC.maxShareFriends} friends`;
function playlistsTab({ kit, nav, params, top }) {
  const list = MUSIC.playlists;
  let cur = list.find((p) => p.id === params.pl) ?? list[0];
  const parts = [top(`${list.length} of ${MUSIC.maxPlaylists} playlists`, `Share each with up to ${MUSIC.maxShareFriends} friends`, 'music-pl-counter')];
  const pills = list.slice(0, 5).map((p, i) => kit.add({ kind: 'pill', x: X - 250, y: 258 + i * 84, w: 400, h: 70, depth: 1.8, name: 'music-pl-' + i, accent: p === cur,
    onSelect: () => {
      // choosing a playlist redraws only the list highlight, the detail and its buttons
      cur = p; params.pl = p.id;
      for (const it of pills) it.set({ accent: it.pl === p });
      detail.redraw(); playBtn.set({ disabled: !cur.songs.length });
    },
    draw: (g, Wd, H) => {
      coverDisc(g, cover(p.cover), 40, H / 2, 20);
      T(g, p.name, 74, 31, { size: 19, max: Wd - 104 });
      T(g, `${p.songs.length} songs · shared with ${sharedLine(p)}`, 74, 53, { size: 14, weight: 400, color: SOFT, max: Wd - 104 });
    } }));
  pills.forEach((it, i) => { it.pl = list[i]; });
  parts.push(...pills);
  parts.push(kit.add({ kind: 'pill', x: X - 250, y: 258 + Math.min(5, list.length) * 84, w: 300, h: 58, label: '+ New playlist', size: 19, name: 'music-pl-new',
    disabled: list.length >= MUSIC.maxPlaylists, onSelect: () => nav.go('music-new', {}) }));
  const detail = kit.add({ kind: 'panel', x: X + 250, y: 430, w: 400, h: 416, depth: 1.8, name: 'music-pl-detail', draw: (g, Wd, H) => {
    T(g, cur.name, 28, 44, { size: 26, max: Wd - 56 });
    T(g, `${cur.songs.length} songs · ${cur.total}`, 28, 72, { size: 16, weight: 400, color: SOFT, max: Wd - 56 });
    hairline(g, 24, 88, Wd - 48);
    if (!cur.songs.length) T(g, 'No songs yet.', 28, 126, { size: 18, weight: 400, max: Wd - 56 });
    cur.songs.slice(0, 5).forEach((s, i) => {
      const y = 120 + i * 40;
      coverDisc(g, cover(s.cover), 42, y, 14);
      const lw = T(g, s.length, Wd - 28, y + 6, { size: 15, weight: 400, align: 'right', color: SOFT });
      T(g, s.title, 66, y + 6, { size: 17, max: Wd - 66 - lw - 40 });
    });
    if (cur.songs.length > 5) T(g, `+${cur.songs.length - 5} more`, 28, 326, { size: 15, weight: 400, color: SOFT });
    hairline(g, 24, H - 60, Wd - 48);
    T(g, `Shared with ${sharedLine(cur)}`, 28, H - 26, { size: 17, max: Wd - 56 });
  } });
  const playBtn = kit.add({ kind: 'pill', x: X + 150, y: 700, w: 190, h: 62, accent: true, icon: 'play', label: 'Play', size: 20, name: 'music-pl-play', disabled: !cur.songs.length,
    onSelect: () => cur.songs.length && play(nav, cur) });
  const shareBtn = kit.add({ kind: 'pill', x: X + 350, y: 700, w: 190, h: 62, icon: 'friends', label: 'Share', size: 20, name: 'music-pl-share', onSelect: () => nav.go('music-share', { id: cur.id }) });
  parts.push(detail, playBtn, shareBtn);
  return parts;
}
/** Share a playlist: a friend picker over the mock friends, up to 25 per playlist. */
function share({ kit, nav, params }) {
  const p = MUSIC.playlists.find((x) => x.id === params.id) ?? MUSIC.playlists[0];
  const parts = [heading(kit, 800, 110, `Share ${p.name}`, 'Friends can play it, even on a free account.')];
  const counter = kit.add({ kind: 'panel', x: 800, y: 222, w: 620, h: 56, depth: 1.8, name: 'share-counter', draw: (g, Wd, H) =>
    T(g, `Shared with ${sharedLine(p)}`, Wd / 2, H / 2 + 7, { size: 20, align: 'center', max: Wd - 40 }) });
  parts.push(counter);
  FRIENDS.forEach((f, i) => parts.push(kit.add({ kind: 'pill', x: 800, y: 306 + i * 80, w: 620, h: 66, depth: 1.75, name: 'share-friend-' + i,
    onSelect: (it) => {
      const k = p.sharedWith.indexOf(f.handle);
      if (k >= 0) p.sharedWith.splice(k, 1); else if (p.sharedWith.length < MUSIC.maxShareFriends) p.sharedWith.push(f.handle);
      it.redraw(); counter.redraw();
    },
    draw: (g, Wd, H) => {
      toggle(g, Wd - 82, H / 2 - 15, p.sharedWith.includes(f.handle));
      T(g, f.handle, 28, H / 2 - 2, { size: 20, max: Wd - 130 });
      T(g, `Friend · played ${f.last}`, 28, H / 2 + 20, { size: 14, weight: 400, color: SOFT, max: Wd - 130 });
    } })));
  parts.push(kit.add({ kind: 'pill', x: 800, y: 730, w: 260, h: 62, accent: true, label: 'Done', name: 'share-done', onSelect: () => nav.back() }));
  parts.push(backDome(kit, nav, 'My playlists'));
  return parts;
}
/** New playlist: the title from the world-space keyboard (flat) or the Quest keyboard (VR). */
function newPlaylist({ kit, nav, params, menu }) {
  const vr = menu.xr.active || params.vr;
  params.name ??= '';
  const valid = () => params.name.trim().length > 0;
  const parts = [heading(kit, 800, 100, 'New playlist', `${MUSIC.playlists.length} of ${MUSIC.maxPlaylists} playlists`)];
  const field = kit.add({ kind: 'panel', x: 800, y: 214, w: 560, h: 80, depth: 1.75, name: 'music-new-field', draw: (g, Wd, H) =>
    T(g, params.name || 'Name your playlist', 28, H / 2 + 10, { size: 30, weight: params.name ? 700 : 400, color: params.name ? C.ink : SOFT, max: Wd - 56 }) });
  const create = kit.add({ kind: 'pill', x: 800, y: 710, w: 300, h: 66, accent: valid(), disabled: !valid(), label: 'Create', name: 'music-new-create', onSelect: () => {
    const p = { id: 'mine-' + (MUSIC.playlists.length + 1) + '-' + Date.now(), name: params.name.trim(), songs: [], cover: 5, total: '0 min', sharedWith: [],
      theme: 'frutiger-aqua', themeName: 'Frutiger Aqua', themeNote: 'Your own mix.', community: 'Your playlist', last: null, best: null };
    MUSIC.playlists.push(p);
    nav.go('library', { tab: 'playlists', pl: p.id });
  } });
  const setName = (n) => { params.name = n.slice(0, 32); field.redraw(); create.set({ accent: valid(), disabled: !valid() }); };
  parts.push(field);
  if (vr) parts.push(kit.add({ kind: 'pill', x: 800, y: 420, w: 420, h: 66, label: 'Type with Quest keyboard', size: 20, name: 'music-new-system-keyboard', onSelect: () => setName('Weekend Warm-up') }));
  else parts.push(...keyboard(kit, { x: 800, y: 420, onKey: (k) => setName(k === 'back' ? params.name.slice(0, -1) : params.name + (k === '_' ? ' ' : k)) }));
  parts.push(create, backDome(kit, nav, 'My playlists'));
  return parts;
}

// ---- Shared with me: playlists friends shared (free athletes can play them) --------------------------
function sharedTab({ kit, nav, top, paid }) {
  const parts = [top('Playlists your friends shared with you', paid ? null : 'Free accounts can play them', 'music-shared-counter')];
  MUSIC.shared.forEach((p, i) => {
    const y = 270 + i * 96;
    parts.push(kit.add({ kind: 'panel', x: X - 130, y, w: 640, h: 80, depth: 1.8, name: 'music-shared-' + i, draw: (g, Wd, H) => {
      coverDisc(g, cover(p.cover), 46, H / 2, 24);
      T(g, p.name, 84, 34, { size: 21, max: Wd - 110 });
      T(g, `from ${p.from} · ${p.songs.length} songs · ${p.total}`, 84, 60, { size: 15, weight: 400, color: SOFT, max: Wd - 110 });
    } }));
    parts.push(kit.add({ kind: 'pill', x: X + 330, y, w: 200, h: 62, icon: 'play', label: 'Play', size: 20, accent: i === 0, name: 'music-shared-play-' + i, onSelect: () => play(nav, p) }));
  });
  if (!paid) parts.push(kit.add({ kind: 'panel', x: X, y: 600, w: W, h: 64, depth: 1.8, name: 'music-free-note', draw: (g, Wd, H) => {
    crown(g, 40, H / 2, 13);
    T(g, 'Your own songs, uploads and playlists are part of AeroBeat Premium.', 66, H / 2 + 7, { size: 18, weight: 400, max: Wd - 96 });
  } }));
  return parts;
}

const to = (id, params = {}) => () => [id, params];
export const musicScreens = {
  library: { build: library, back: to('home') },
  'music-copyright': { build: copyright, back: (p) => ['library', { tab: 'songs', page: p.page ?? 0 }] },
  'music-share': { build: share, back: (p) => ['library', { tab: 'playlists', pl: p.id }] },
  'music-new': { build: newPlaylist, back: to('library', { tab: 'playlists' }), onXr: ({ nav }) => nav.refresh() },
};
