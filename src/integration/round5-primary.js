// @ts-check
// Round 5 primary screens. Geometry/text: approved design 810b438 (CCDNW_zl).
// Presentational only: all data, entitlement and effective options come from the host.
// Images are decoded CanvasImageSource values supplied by the host, never URLs fetched here.
// Shared view: {paid, signedIn, loading?, error?} (paid is an explicit boolean).
// Playlist: {id,name,coverImage,songs:[{title,artist,length,coverImage}],total,
//            kind?,themeNote?,themeName?,themeImage?}.
// Home: {daily,cards:[up to three playlists]}; actions: {selectPlaylist,library,search}.
// Preview: {playlist,page,mode,useTheme,playLocked?,playDisabled?,backLabel?,
//           progress?:{loading?,last?,best?,friends?:[{handle,score,when}],community?}};
// actions: {back,play,options,selectMode,setUseTheme,setPage}.
// Options: {difficulty:'auto'|1..5,obstaclesOff,oneHanded,seated};
// actions: {back,done,setDifficulty,setOption}. Host normalizes/authorizes requests.
// Every renderer returns {parts,update(nextView),reveal(options),remove()}.
// update replaces the view (not a patch), preserving native identities; it does not
// optimistically change product state. remove retires only this screen's parts.
// Host owns kit.onUpgrade, route lifetimes and kit.dispose before menu/theme rebind.

function screen(kit, initial) {
  let view = initial, removed = false;
  const parts = [], bindings = [];
  const add = (spec, patch = () => ({})) => {
    const part = kit.add({ ...spec, key: spec.name, ...patch(view) });
    parts.push(part); bindings.push([part, patch]);
    return part;
  };
  return {
    get view() { return view; }, add, parts,
    update(next) {
      if (removed) return;
      view = next;
      for (const [part, patch] of bindings) part.set(patch(view));
    },
    reveal(options) { if (!removed) kit.reveal(parts, options); },
    remove() { if (removed) return; removed = true; for (const part of parts) kit.remove(part); },
  };
}
const status = (v) => v.error || (v.loading ? 'Loading…' : 'Unavailable');
const count = (p) => `${p.songs.length} songs · ${p.total ?? ''}`;
const pageOf = (v) => Math.max(0, Math.min(Math.max(0, Math.ceil((v.playlist?.songs.length ?? 0) / 9) - 1), Math.trunc(v.page || 0)));
const score = (n) => Number.isFinite(n) ? n.toLocaleString('en-US') : '—';
const back = (s, action, subtitle) => s.add({ kind: 'pill', corner: true, x: 300, y: 830, w: 320, h: 120,
  label: 'Back', icon: 'back', name: 'back', onSelect: () => action() }, (v) => ({ sub: subtitle?.(v) ?? null }));

/** Shared chrome spec from approved 810b438 main.js; host owns lifetime/data.
 * readView returns actual {signedIn, handle?, tierLabel?}; never mock stats.
 * Rebuild through the existing host on guest/sign-in changes (supplier geometry
 * is fixed at add). For same-role profile changes redraw the native chrome part.
 * Score and workout-day data have no bound product supplier: their slots stay
 * blank, not zero/unworked. Existing account glyph is a non-personal placeholder.
 */
export function accountSummarySpec(kit, readView, onSelect) {
  const signedIn = readView().signedIn === true, { T, glyph } = kit.draw;
  return { kind: 'pill', name: 'account-chip', x: 1390, y: signedIn ? 96 : 66,
    w: 320, h: signedIn ? 130 : 70, depth: 1.75, onSelect,
    draw(g, W, H) {
      const view = readView();
      if (view.signedIn !== true) {
        glyph(g, 'account', 44, H / 2, 15);
        T(g, 'Guest Athlete', 74, H / 2 + 8, { size: 22, max: W - 110 });
        return;
      }
      glyph(g, 'account', 48, 43, 15);
      T(g, typeof view.handle === 'string' ? view.handle.split('#')[0] : '', 80, 34, { size: 20, max: W - 170 });
      T(g, view.tierLabel ?? '', 80, 56, { size: 14, weight: 400, color: kit.tokens.soft });
      g.beginPath(); g.arc(W - 50, 43, 24, 0, 7); g.fillStyle = '#fff'; g.fill();
      g.lineWidth = 3; g.strokeStyle = kit.tokens.palette.lagoon; g.stroke();
      T(g, '', W - 50, 51, { size: 22, align: 'center' });
      // Empty score circle and stamp area mean UNKNOWN, not mock54/zero/false.
      ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((day, i) => {
        T(g, day, 56 + i * (W - 112) / 6, 86, { size: 11, weight: 400, align: 'center', max: 32 });
      });
    } };
}

/** Three recommendation slots, no heading or prototype discovery/Mock controls. */
export function renderHome(kit, view, actions) {
  const s = screen(kit, view), { T, coverDisc, wrapLines } = kit.draw, SOFT = kit.tokens.soft;
  s.add({ kind: 'ring', x: 430, y: 420, w: 500, name: 'daily',
    onSelect: () => actions.selectPlaylist(s.view.daily), draw: (g, W) => {
      const d = s.view.daily, r = W / 2;
      coverDisc(g, d?.coverImage, r, 108, 74);
      T(g, d?.name ?? status(s.view), r, 228, { size: 40, align: 'center', max: W - 60 });
      T(g, "Today's playlist", r, 266, { size: 24, weight: 400, align: 'center', max: W - 80 });
      T(g, d ? count(d) : '', r, 300, { size: 22, weight: 400, align: 'center', color: SOFT, max: W - 80 });
    } }, (v) => ({ disabled: Boolean(v.loading || !v.daily) }));
  ['recommended', 'popular', 'newToYou'].forEach((name, i) => {
    s.add({ kind: 'bubble', x: 950 + i * 240, y: 340, w: 210, inset: 32, name: 'foryou-' + name,
      onSelect: () => actions.selectPlaylist(s.view.cards?.[i]), draw: (g, W) => {
        const p = s.view.cards?.[i], r = W / 2;
        coverDisc(g, p?.coverImage, r, 46, 28);
        const lines = wrapLines(g, p?.name ?? status(s.view), W * 0.66, { size: 20, weight: 700 }).slice(0, 2);
        lines.forEach((line, j) => T(g, line, r, 102 + j * 22, { size: 20, align: 'center', max: W * 0.68 }));
        T(g, p?.kind ?? '', r, 104 + lines.length * 22, { size: 14, weight: 400, align: 'center', color: SOFT, max: W * 0.56 });
      } }, (v) => ({ locked: v.paid !== true, disabled: Boolean(v.loading || !v.cards?.[i]) }));
  });
  s.add({ kind: 'bubble', x: 300, y: 820, w: 210, label: 'Library', icon: 'library', name: 'library',
    onSelect: () => actions.library() }, (v) => ({ locked: v.signedIn !== true }));
  s.add({ kind: 'bubble', x: 1300, y: 820, w: 210, label: 'Search', icon: 'search', name: 'search',
    onSelect: () => actions.search() }, (v) => ({ locked: v.paid !== true }));
  return s;
}

/** Card selection never invokes play. Only the explicit native Play part does. */
export function renderPlaylistPreview(kit, view, actions) {
  const s = screen(kit, view), { T, coverDisc, coverRect, hairline, wrapLines, toggle, sunPill } = kit.draw;
  const SOFT = kit.tokens.soft;
  s.add({ kind: 'panel', x: 290, y: 390, w: 440, h: 560, depth: 1.8, name: 'songs', draw: (g, W, H) => {
    const v = s.view, p = v.playlist, page = pageOf(v);
    T(g, 'Songs', 28, 44, { size: 26 });
    T(g, p ? count(p) : status(v), W - 28, 44, { size: 18, weight: 400, align: 'right', color: SOFT });
    hairline(g, 24, 60, W - 48);
    (p?.songs ?? []).slice(page * 9, page * 9 + 9).forEach((song, i) => {
      const y = 92 + i * 46;
      T(g, String(page * 9 + i + 1), 40, y + 6, { size: 15, weight: 400, align: 'center', color: SOFT });
      coverDisc(g, song.coverImage, 76, y, 16);
      T(g, song.title, 102, y + 1, { size: 18, max: 250 });
      T(g, song.artist ?? '', 102, y + 18, { size: 13, weight: 400, color: SOFT, max: 250 });
      T(g, song.length ?? '', W - 28, y + 7, { size: 16, weight: 400, align: 'right', color: SOFT });
    });
    hairline(g, 24, H - 76, W - 48);
    wrapLines(g, v.error || p?.themeNote || '', W - 56, { size: 17 }).slice(0, 2)
      .forEach((line, i) => T(g, line, 28, H - 46 + i * 22, { size: 17, weight: 400 }));
  } });
  // Keep the paging parts for asynchronous content updates, but hide and disable
  // them when not needed. Hidden parts have no native input or visible geometry.
  const paging = (v) => Math.ceil((v.playlist?.songs.length ?? 0) / 9);
  s.add({ kind: 'pill', x: 190, y: 715, w: 180, h: 50, size: 18, name: 'songs-up',
    onSelect: () => actions.setPage(pageOf(s.view) - 1) }, (v) => ({ hidden: paging(v) <= 1,
    disabled: Boolean(v.loading || pageOf(v) === 0), label: pageOf(v) > 0 ? 'Up' : 'Top' }));
  s.add({ kind: 'pill', x: 390, y: 715, w: 180, h: 50, size: 18, name: 'songs-down',
    onSelect: () => actions.setPage(pageOf(s.view) + 1) }, (v) => ({ hidden: paging(v) <= 1,
    disabled: Boolean(v.loading || pageOf(v) >= paging(v) - 1), label: `More (${pageOf(v) + 1}/${paging(v)})` }));
  s.add({ kind: 'plate', x: 800, y: 250, w: 380, h: 300, depth: 2.1, name: 'playlist-cover', draw: (g, W, H) => {
    const p = s.view.playlist;
    coverRect(g, p?.coverImage, 10, 10, W - 20, H - 76, 20);
    T(g, p?.name ?? status(s.view), W / 2, H - 24, { size: 32, align: 'center', max: W - 30 });
  } });
  for (const [mode, x, label] of [['flow', 700, 'Flow'], ['boxing', 900, 'Boxing']]) {
    s.add({ kind: 'pill', x, y: 470, w: 180, h: 62, label, icon: mode, name: 'mode-' + mode,
      onSelect: () => actions.selectMode(mode) }, (v) => ({ accent: v.mode === mode, disabled: Boolean(v.loading) }));
  }
  s.add({ kind: 'pill', x: 800, y: 580, w: 400, h: 86, name: 'theme-toggle',
    onSelect: () => actions.setUseTheme(!s.view.useTheme), draw: (g, W, H) => {
      const v = s.view;
      coverRect(g, v.playlist?.themeImage, 18, 14, 104, 58, 10);
      T(g, 'Use Theme', 136, 38, { size: 20, max: W - 230 });
      T(g, v.playlist?.themeName ?? '', 136, 62, { size: 15, weight: 400, color: SOFT, max: W - 230 });
      toggle(g, W - 76, H / 2 - 15, v.useTheme === true);
    } }, (v) => ({ locked: v.paid !== true, disabled: Boolean(v.loading || !v.playlist) }));
  s.add({ kind: 'pill', x: 800, y: 680, w: 180, h: 52, label: 'Options', icon: 'options', size: 18,
    name: 'options', onSelect: () => actions.options() });
  s.add({ kind: 'panel', x: 1310, y: 450, w: 420, h: 460, depth: 1.8, name: 'your-progress', draw: (g, W, H) => {
    const v = s.view, p = v.progress;
    T(g, 'Your progress', 28, 44, { size: 26 }); hairline(g, 24, 60, W - 48);
    if (v.signedIn !== true) {
      T(g, 'Guests: this run is not kept.', 28, 100, { size: 19, weight: 400 });
      sunPill(g, 'Sign in to keep your athlete score', 28, 120, 15);
    } else if (p?.loading) T(g, 'Loading…', 28, 100, { size: 20, weight: 400 });
    else if (p?.last === null) T(g, 'Not played yet.', 28, 100, { size: 20, weight: 400 });
    else {
      for (const [key, x, label] of [['last', 28, 'Last'], ['best', 220, 'Best']]) {
        const run = p?.[key]; if (!run) continue;
        T(g, label, x, 100, { size: 16, weight: 400, color: SOFT });
        T(g, score(run.score), x, 132, { size: 30 });
        T(g, `${run.accuracy}% · ${run.when}`, x, 156, { size: 16, weight: 400 });
      }
    }
    if (v.signedIn === true && p?.friends?.length) {
      hairline(g, 24, 190, W - 48); T(g, 'Friends', 28, 224, { size: 20 });
      p.friends.slice(0, 3).forEach((f, i) => T(g, `${f.handle.split('#')[0]}  ${score(f.score)} · ${f.when}`,
        28, 254 + i * 26, { size: 17, weight: 400, max: W - 56 }));
      if (p.friends.length > 3) T(g, `+${p.friends.length - 3} more`, 28, 332, { size: 16, weight: 400, color: SOFT });
    }
    hairline(g, 24, H - 100, W - 48);
    T(g, 'This week', 28, H - 70, { size: 16, weight: 400, color: SOFT });
    wrapLines(g, p?.community ?? '', W - 56, { size: 19 }).slice(0, 2)
      .forEach((line, i) => T(g, line, 28, H - 42 + i * 24, { size: 19, max: W - 56 }));
  } });
  back(s, actions.back, (v) => v.backLabel ?? 'Home');
  s.add({ kind: 'pill', corner: true, x: 1300, y: 830, w: 340, h: 120, label: 'Play', icon: 'play',
    accent: true, name: 'play', onSelect: () => actions.play() }, (v) => ({ sub: v.mode === 'boxing' ? 'Boxing' : 'Flow',
    locked: v.playLocked === true, disabled: Boolean(v.loading || v.playDisabled || !v.playlist?.songs.length) }));
  return s;
}

/** Effective options only; the host applies the existing game hook and tier rules. */
export function renderOptions(kit, view, actions) {
  const s = screen(kit, view), { T, toggle } = kit.draw, SOFT = kit.tokens.soft;
  const title = 'Options', subtitle = 'Automatic difficulty follows your athlete score.';
  let width;
  kit.draw.makeCanvas(1, 1, (g) => {
    g.font = `700 38px ${kit.tokens.typeface}`; const tw = g.measureText(title).width;
    g.font = `400 21px ${kit.tokens.typeface}`; width = Math.min(1100, Math.max(tw, g.measureText(subtitle).width) + 72);
  });
  s.add({ kind: 'panel', x: 800, y: 150, w: width, h: 104, depth: 1.9, name: 'heading', draw: (g, W) => {
    T(g, title, W / 2, 50, { size: 38, align: 'center', max: W - 40 });
    T(g, subtitle, W / 2, 84, { size: 21, weight: 400, align: 'center', max: W - 40 });
  } });
  s.add({ kind: 'pill', x: 800, y: 290, w: 520, h: 84, name: 'opt-difficulty',
    onSelect: () => actions.setDifficulty(s.view.difficulty === 'auto' ? 1 : s.view.difficulty >= 5 ? 'auto' : s.view.difficulty + 1),
    draw: (g, W, H) => {
      const v = s.view, lv = v.paid === true && Number.isInteger(v.difficulty) && v.difficulty >= 1 && v.difficulty <= 5 ? v.difficulty : null;
      T(g, 'Difficulty', 34, H / 2 - 4, { size: 24, max: 180 });
      T(g, lv ? 'Fixed level' : 'Automatic', 34, H / 2 + 20, { size: 15, weight: 400, color: SOFT, max: 180 });
      for (let k = 0; k < 5; k++) {
        g.beginPath(); g.arc(W - 240 + k * 24, H / 2, 9, 0, 7);
        if (lv && k < lv) { g.fillStyle = kit.tokens.palette.sun; g.fill(); }
        g.lineWidth = 1.3; g.strokeStyle = lv ? 'rgba(11,69,102,0.6)' : 'rgba(11,69,102,0.25)'; g.stroke();
      }
      if (v.paid === true) T(g, lv ? `Level ${lv}` : 'Auto', W - 24, H / 2 + 6, { size: 17, align: 'right', max: 85 });
    } }, (v) => ({ locked: v.paid !== true, disabled: Boolean(v.loading) }));
  [['obstaclesOff', 'Obstacles off'], ['oneHanded', 'One-handed'], ['seated', 'Seated']].forEach(([key, label], i) => {
    // Only Obstacles has a real gameplay controller in 0.1.3. Coordinator-approved
    // residual: keep the other two visible, disabled and explicitly Coming soon.
    const available = key === 'obstaclesOff';
    s.add({ kind: 'pill', x: 800, y: 400 + i * 100, w: 460, h: 80, name: 'opt-' + key,
      onSelect: () => { if (available) actions.setOption(key, !s.view[key]); }, draw: (g, W, H) => {
        T(g, label, 34, available ? H / 2 + 8 : H / 2 - 4, { size: 24, max: W - 160 });
        if (!available) T(g, 'Coming soon', 34, H / 2 + 20, { size: 15, weight: 400, color: SOFT, max: W - 160 });
        toggle(g, W - 90, H / 2 - 15, available && s.view[key] === true);
      } }, (v) => ({ disabled: !available || Boolean(v.loading) }));
  });
  s.add({ kind: 'pill', x: 800, y: 720, w: 260, h: 64, label: 'Done', accent: true, name: 'opt-done', onSelect: () => actions.done() });
  back(s, actions.back);
  return s;
}

// Same measured heading rule as the approved prototype, using this kit's font.
function setupHeading(s, kit, y, title, subtitle) {
  let width;
  kit.draw.makeCanvas(1, 1, (g) => {
    g.font = `700 38px ${kit.tokens.typeface}`; const tw = g.measureText(title).width;
    g.font = `400 21px ${kit.tokens.typeface}`;
    width = Math.min(1100, Math.max(tw, g.measureText(subtitle).width) + 72);
  });
  return s.add({ kind: 'panel', x: 800, y, w: width, h: 104, depth: 1.9, name: 'heading', draw: (g, W) => {
    kit.draw.T(g, title, W / 2, 50, { size: 38, align: 'center', max: W - 40 });
    kit.draw.T(g, subtitle, W / 2, 84, { size: 21, weight: 400, align: 'center', max: W - 40 });
  } });
}

/**
 * Real camera presentation. view: {step:'permission'|'blocked'|'framing',
 * videoImage:CanvasImageSource|null,status?,error?,busy?,continueEnabled?}.
 * actions: {allowCamera(),retry(),back(),continue()}. No media, CV or timers here.
 * Host calls update with new frames/status; Continue only requests a host return.
 */
export function renderSetupWebcam(kit, view, actions) {
  const s = screen(kit, view), { T, glyph, rr, sunPill } = kit.draw;
  setupHeading(s, kit, 140, 'Webcam setup', 'Camera, then framing, then a T-pose');
  s.add({ kind: 'panel', x: 800, y: 440, w: 560, h: 340, depth: 1.8, name: 'camera-preview', draw: (g, W, H) => {
    const v = s.view;
    if (v.step !== 'framing') {
      glyph(g, 'webcam', W / 2, 100, 44);
      T(g, v.step === 'blocked' ? 'The camera is blocked' : 'AeroBeat needs your camera', W / 2, 200,
        { size: 24, align: 'center', max: W - 40 });
      T(g, v.error || v.status || (v.step === 'blocked' ? 'Allow it in the address bar, then try again.' : 'Video stays on this device. Nothing is recorded.'),
        W / 2, 236, { size: 18, weight: 400, align: 'center', color: kit.tokens.soft, max: W - 40 });
      return;
    }
    const image = v.videoImage, x = 20, y = 20, w = W - 40, h = H - 96;
    rr(g, x, y, w, h, 18); g.fillStyle = '#3C5A6B'; g.fill();
    // Cover-fit the real decoded frame, mirror the athlete view, and clip to the
    // exact reference image rectangle. No silhouette or inferred body readiness.
    const iw = image?.videoWidth || image?.naturalWidth || image?.width;
    const ih = image?.videoHeight || image?.naturalHeight || image?.height;
    if (iw > 0 && ih > 0) {
      const scale = Math.max(w / iw, h / ih);
      g.save(); rr(g, x, y, w, h, 18); g.clip();
      g.translate(x + w, y); g.scale(-1, 1);
      g.drawImage(image, (w - iw * scale) / 2, (h - ih * scale) / 2, iw * scale, ih * scale);
      g.restore();
    }
    g.setLineDash([10, 8]); g.lineWidth = 3; g.strokeStyle = kit.tokens.palette.sun;
    rr(g, W / 2 - 130, 34, 260, H - 124, 14); g.stroke(); g.setLineDash([]);
    const message = v.error || v.status;
    if (message) sunPill(g, message, W / 2, H - 62, 17, { align: 'center' });
  } });
  // Distinct shapes keep the permission/retry geometry from the reference.
  // State changes toggle native hidden/disabled registrations, never a DOM layer.
  s.add({ kind: 'pill', x: 800, y: 690, w: 320, h: 66, accent: true, label: 'Allow camera', icon: 'webcam',
    name: 'allow-camera', onSelect: () => actions.allowCamera() }, (v) => ({ hidden: v.step !== 'permission', disabled: Boolean(v.busy) }));
  s.add({ kind: 'pill', x: 800, y: 690, w: 260, h: 60, label: 'Try again', name: 'camera-retry',
    onSelect: () => actions.retry() }, (v) => ({ hidden: v.step !== 'blocked', disabled: Boolean(v.busy) }));
  s.add({ kind: 'pill', x: 800, y: 690, w: 320, h: 66, accent: true, label: 'Continue', name: 'camera-continue',
    onSelect: () => actions.continue() }, (v) => ({ hidden: v.step !== 'framing', disabled: Boolean(v.busy || v.continueEnabled !== true) }));
  back(s, actions.back);
  return s;
}

/**
 * Explicit input choice only. view: {signedIn,handle?,busy?}; actions:
 * {selectInput('webcam'|'vr'),signIn(),switchAccount()}. Remount on account/handle
 * changes because those change heading/pill geometry; update handles busy state.
 */
export function renderSetup(kit, view, actions) {
  const s = screen(kit, view), known = view.signedIn === true;
  setupHeading(s, kit, 190, known ? `Welcome Back, ${(view.handle ?? '').split('#')[0]}` : 'Welcome To AeroBeat', 'How are you working out today?');
  for (const [input, x, icon, label] of [['webcam', 610, 'webcam', 'Webcam'], ['vr', 990, 'headset', 'VR']]) {
    s.add({ kind: 'bubble', x, y: 480, w: 260, icon, label, name: 'setup-' + input,
      onSelect: () => actions.selectInput(input) }, (v) => ({ disabled: Boolean(v.busy) }));
  }
  s.add({ kind: 'pill', x: 800, y: 730, w: known ? 320 : 260, h: 60, icon: 'account',
    label: known ? 'Switch Account' : 'Sign In', size: 20, name: known ? 'setup-switch' : 'setup-signin',
    onSelect: () => known ? actions.switchAccount() : actions.signIn() }, (v) => ({ disabled: Boolean(v.busy) }));
  return s;
}
