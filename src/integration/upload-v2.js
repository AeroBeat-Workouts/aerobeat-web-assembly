// The operating system owns the file picker. All form controls stay in the shared menu.
import { button, disableTarget, part, rowBackground, T, palette } from '@aerobeat/web-ui/menu-kit';
import { titleFromFileName } from './my-music.js';

export function createUploadBody(kit, { music, requestQuery }, close) {
  const { menu, metrics: m, layout: { homeCentre: c } } = kit;
  const gap = m.TARGET_GAP, w = c.w - 48, half = (w - gap) / 2, dx = (half + gap) / 2;
  const h = m.TARGET_MIN, pitch = h + gap, last = c.bottom - 24 - h / 2;
  const fields = { title: '', artist: '', link: '' };
  let file = null, attest = false, busy = false, done = false, removed = false, status = '', cancelEntry;
  const panel = part(kit, 'upload-panel', c.x, c.y, c.w, c.h, undefined, undefined, { v2Centre: true });
  const parts = [panel];
  const active = () => !removed && music.current();
  const locked = () => !active() || busy || done || music.library.state.busy;
  function add(p) { p.panel = panel; parts.push(p); return p; }
  function line(g, label, W, y, size = m.BODY) {
    T(g, label, W / 2, y + size * .34, { size, align: 'center', color: palette.text, max: W - 24 });
  }
  const top = c.top + 24, headingH = last - 4 * pitch - h / 2 - gap - top;
  add(part(kit, 'upload-status', c.x, top + headingH / 2, w, headingH, (g, W, H) => {
    line(g, 'Upload Songs', W, H * .3, m.H2);
    line(g, status || (menu.xr.active ? 'Choose files in a browser, or enter a YouTube link here.' : 'Choose an audio file or enter a YouTube link.'), W, H * .76, m.TEXT_MIN);
  }, undefined, { kind: 'plate', noMat: true }));
  function field(id, label, action, row, x = c.x, width = w) {
    const p = add(part(kit, `upload-${id}`, x, last - row * pitch, width, h, (g, W, H) => {
      rowBackground(g, W, H); line(g, label(), W, H / 2, m.TEXT_MIN);
    }, () => { if (!locked()) action(p); }, { kind: 'plate', noMat: true }));
    return p;
  }
  function edit(key, label, target) {
    cancelEntry?.();
    const change = value => {
      if (!active()) return;
      fields[key] = value;
      if (key === 'link' && value.trim()) file = null;
      update();
    };
    cancelEntry = requestQuery({ part: target, value: fields[key], label, maxLength: key === 'link' ? 2048 : 200,
      onChange: change, onSubmit: change });
  }
  const picker = field('file', () => file?.name || 'Choose audio file', () => {
    if (menu.xr.active) return;
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'audio/*'; input.hidden = true;
    input.onchange = () => {
      if (locked() || !input.files?.length) return;
      file = input.files[0]; fields.link = '';
      if (!fields.title) fields.title = titleFromFileName(file.name).slice(0, 200);
      update();
    };
    input.click();
  }, 4);
  field('link', () => fields.link || 'YouTube link', p => edit('link', 'YouTube link', p), 3);
  field('title', () => `Title: ${fields.title}`, p => edit('title', 'Title', p), 2, c.x - dx, half);
  field('artist', () => `Artist: ${fields.artist}`, p => edit('artist', 'Artist', p), 2, c.x + dx, half);
  field('rights', () => `${attest ? '[✓]' : '[ ]'} I have the rights to upload this`, () => { attest = !attest; update(); }, 1);
  const exit = add(button(kit, 'upload-close', c.x - dx, last, half, h, 'Close', () => { if (!removed) close(); }));
  const submit = add(button(kit, 'upload-add', c.x + dx, last, half, h, 'Add', async () => {
    if (locked() || !attest || !(file || fields.link.trim())) return;
    busy = true; update();
    try {
      const song = await music.library.upload({ ...fields, file, attest, onProgress(text) {
        if (active()) { status = text; update(); }
      } });
      done = true;
      status = song.state === 'ready' ? `Ready: ${song.title}` : `Could not make maps for ${song.title}. Close to retry in Uploads.`;
    } catch (error) { status = error.message || 'Could not add the song.'; }
    finally { busy = false; update(); }
  }));
  function update() {
    if (removed) return;
    for (const p of parts.slice(1)) {
      if (p.onSelect && p !== exit) disableTarget(menu, p, Boolean(locked() || (p === picker && menu.xr.active)
        || (p === submit && (!attest || !(file || fields.link.trim())))));
      p.redraw();
    }
  }
  update();
  return { parts, update, reveal: options => kit.reveal(parts, options), remove() {
    removed = true; cancelEntry?.(); file = null;
    for (const p of parts) kit.remove(p);
  } };
}
