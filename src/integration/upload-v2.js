// The operating system owns the file picker. All form controls stay in the shared menu.
import { attachScrollTicker, button, clipped, disableTarget, movingPart, paintTextField, part, rowBackground, scrollMotion,
  T, palette, wrapLines } from '@aerobeat/web-ui/menu-kit';
import { titleFromFileName } from './my-music.js';

export function createUploadBody(kit, { music, requestQuery }, close) {
  const { menu } = kit, viewport = globalThis.visualViewport;
  const fields = { title: '', artist: '', link: '' };
  let file = null, attest = false, busy = false, done = false, removed = false, status = '', cancelEntry;
  let editing, offset = 0, motion, stop, picker, exit, submit, geometry;
  const parts = [];
  const active = () => !removed && music.current();
  const locked = () => !active() || busy || done || music.library.state.busy;
  function edit(key, label, target) {
    cancelEntry?.();
    editing = target.name;
    const change = value => {
      if (!active()) return;
      fields[key] = value;
      if (key === 'link' && value.trim()) file = null;
      update();
    };
    cancelEntry = requestQuery({ part: target, value: fields[key], label, maxLength: key === 'link' ? 2048 : 200,
      onChange: change, onSubmit(value) { editing = null; change(value); }, onCancel() { editing = null; update(); } });
    update();
  }
  function pickFile() {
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
  }
  async function upload() {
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
  }
  function update() {
    if (removed) return;
    motion?.paint();
    for (const p of parts.slice(1)) {
      // movingPart owns clipped and moving hit targets; never unlock them on a keystroke.
      if (p.onSelect && p !== exit && (!motion || p === submit)) disableTarget(menu, p, Boolean(locked() || (p === picker && menu.xr.active)
        || (p === submit && (!attest || !(file || fields.link.trim())))));
      p.redraw();
    }
  }
  function clear() {
    stop?.(); motion?.cancelDrag(true); stop = motion = null;
    for (const p of parts.splice(0)) kit.remove(p);
  }
  function layout() {
    if (removed) return;
    const { metrics: m, layout: L } = kit, c = L.homeCentre, phone = m.phonePortrait && !menu.xr.active;
    const gap = m.TARGET_GAP, w = c.w - 48, half = (w - gap) / 2, dx = (half + gap) / 2;
    const h = m.TARGET_MIN, pitch = h + gap, top = c.top + 24;
    const hidden = phone && viewport?.height ? Math.max(0, innerHeight - viewport.height - (viewport.offsetTop ?? 0)) * L.height / innerHeight : 0;
    const bottom = phone ? L.bottom - L.inset : c.bottom;
    const last = bottom - hidden - 24 - h / 2;
    const key = [m.id, c.top, bottom, last].join(':');
    if (geometry === key) return;
    const replacing = parts.length > 0;
    geometry = key;
    clear();
    const panel = part(kit, 'upload-panel', c.x, phone ? (c.top + bottom) / 2 : c.y, c.w,
      phone ? bottom - c.top : c.h, undefined, undefined, { v2Centre: true });
    parts.push(panel);
    function add(p) { p.panel = panel; parts.push(p); return p; }
    function line(g, label, W, y, size) {
      T(g, label, W / 2, y + size * .34, { size, align: 'center', color: palette.text, max: W - 24 });
    }
    const headingH = phone ? m.H2 + 4 * m.BODY : last - 4 * pitch - h / 2 - gap - top;
    add(part(kit, 'upload-status', c.x, top + headingH / 2, w, headingH, (g, W, H) => {
      const message = status || (menu.xr.active ? 'Choose files in a browser, or enter a YouTube link here.' : 'Choose an audio file or enter a YouTube link.');
      if (!phone) {
        line(g, 'Upload Songs', W, H * .3, m.H2);
        line(g, message, W, H * .76, m.TEXT_MIN);
        return;
      }
      line(g, 'Upload Songs', W, m.H2 / 2, m.H2);
      const lines = wrapLines(g, message, W - 24, { size: m.TEXT_MIN });
      if (lines.length > 3) lines.splice(2, lines.length, lines.slice(2).join(' '));
      lines.forEach((text, i) => line(g, clipped(g, text, W - 24, m.TEXT_MIN), W, m.H2 + (i + 1) * m.BODY, m.TEXT_MIN));
    }, undefined, { kind: 'plate', noMat: true }));
    let nextY = top + headingH + gap + h / 2;
    function field(id, label, action, row, side = 0) {
      const split = side && !phone;
      const p = add(part(kit, `upload-${id}`, split ? c.x + side * dx : c.x, phone ? nextY : last - row * pitch,
        split ? half : w, h, (g, W, H, item) => {
          if (id === 'link') return paintTextField(g, W, H, item, {
            value: fields.link, placeholder: label(), focused: editing === item.name, metrics: m,
          });
          rowBackground(g, W, H); line(g, label(), W, H / 2, m.TEXT_MIN);
        }, () => { if (!locked()) action(p); }, { kind: 'plate', noMat: true }));
      nextY += pitch;
      return p;
    }
    picker = field('file', () => file?.name || 'Choose audio file', pickFile, 4);
    field('link', () => 'YouTube link', p => edit('link', 'YouTube link', p), 3);
    field('title', () => `Title: ${fields.title}`, p => edit('title', 'Title', p), 2, -1);
    field('artist', () => `Artist: ${fields.artist}`, p => edit('artist', 'Artist', p), 2, 1);
    const rights = field('rights', () => `${attest ? '[✓]' : '[ ]'} I have the rights to upload this`, () => { attest = !attest; update(); }, 1);
    if (phone) {
      const view = { x: c.x - w / 2, y: top, w, h: Math.max(1, last - h / 2 - gap - top) };
      const end = top + view.h, limit = Math.max(0, rights.y + h / 2 - end);
      const focused = parts.find(p => p.name === editing);
      if (focused) offset = Math.max(focused.y + h / 2 - end, Math.min(offset, focused.y - h / 2 - top));
      offset = Math.min(limit, Math.max(0, offset));
      const motions = new Set(), moving = new Set();
      const rows = parts.slice(1).map(p => ({ y: p.y, place: movingPart(kit, p, view, moving) }));
      motion = scrollMotion(menu, offset, limit, value => { offset = value; }, (value, scrolling) => {
        for (const row of rows) row.place(c.x, row.y - value, scrolling || locked());
      }, motions, panel, { axis: 'y', viewports: [view], pixelsPerUnit: 1, owner: panel, depth: 1.69 });
      stop = attachScrollTicker(menu, motions, moving);
    }
    exit = add(button(kit, 'upload-close', c.x - dx, last, half, h, 'Close', () => { if (!removed) close(); }));
    submit = add(button(kit, 'upload-add', c.x + dx, last, half, h, 'Add', upload));
    update();
    if (replacing) kit.reveal(parts, { delay: 0 });
  }
  layout();
  const events = [[globalThis, 'resize'], [viewport, 'resize'], [viewport, 'scroll']];
  for (const [target, event] of events) target?.addEventListener?.(event, layout);
  return { parts, update, reveal: options => kit.reveal(parts, options), remove() {
    removed = true; cancelEntry?.(); file = null;
    for (const [target, event] of events) target?.removeEventListener?.(event, layout);
    clear();
  } };
}
