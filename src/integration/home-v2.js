// @ts-check
// Real Home screen composition only. Services, catalog identity and intents stay in app.js.
import {
  part, button, text, avatar, clipped, coverRect, rr, palette,
  buildHomeV2Bars, isNarrow, panelSwitcher, homeV2Chevron, movingPart, scrollMotion,
} from '@aerobeat/web-ui/menu-kit';

/** Same 1600x1000 Home-v2 authoring geometry in both palettes and XR.
 * Missing progress/presence/score suppliers stay unknown; never use mockup statistics.
 */
export function renderHomeV2(kit, initial, actions) {
  const menu = kit.menu, ctx = { kit, menu }, narrow = isNarrow(menu);
  let view = initial, tab = 'workouts', community = 'friends', removed = false;
  let body = [], signature = '', motions = new Set(), moving = new Set(), cardParts = [];
  const cardData = (r, i) => r === 0 ? view.daily : (r === 1 ? view.cards : view.library)?.[i];
  const offsets = [0, 0, 0], parts = [];
  const add = item => { body.push(item); return item; };
  const navItems = [
    { key: 'home', label: 'Home', icon: 'home' }, { key: 'search', label: 'Search', icon: 'search' },
    { key: 'library', label: 'Library', icon: 'library' }, { key: 'friends', label: 'Friends', icon: 'friends' },
    { key: 'settings', label: 'Settings', icon: 'settings' },
  ];
  const account = () => ({ label: view.signedIn ? view.handle?.split('#')[0] ?? '' : 'Guest',
    subLabel: view.signedIn ? view.tierLabel : 'Login To Save Progress', onSelect: actions.account });
  const profileAccount = account();
  const bars = buildHomeV2Bars(ctx, { account: profileAccount, selected: 'home', items: navItems,
    utilities: [
      { id: 'mode', icon: menu.xr.active ? 'exitvr' : 'fullscreen', onSelect: actions.fullscreen },
      { id: 'calibrate', icon: 'calibrate', tip: 'Calibrate', onSelect: actions.calibrate },
      { id: 'settings', icon: 'settings', tip: 'Settings', onSelect: actions.settings },
    ], onSelect: key => { if (key !== 'home') actions[key]?.(); } });
  // Bars paint account copy from their supplied object; retain that object for live updates.
  // Repaint the account plate only when its copy changes. Music navigation is free.
  // The public kit already painted every bar once at creation.
  function updateBars() {
    const next = account();
    if (next.label !== profileAccount.label || next.subLabel !== profileAccount.subLabel) {
      Object.assign(profileAccount, next);
      bars.find(it => it.name === 'v2-top-bar')?.redraw();
    }
  }
  updateBars();
  const switcher = () => panelSwitcher(ctx, { id: 'home-v2', tabs: [
    { key: 'stats', label: 'My Stats' }, { key: 'workouts', label: 'Workouts' }, { key: 'community', label: 'Community' },
  ], selected: tab, onSelect: key => { tab = key; rebuild(); } });

  function stats(x) {
    add(part(kit, 'v2-stats', x, 523, 360, 650, g => {
      g.save(); g.translate(20, 0);
      text(g, 'My Goal', 160, 48, { size: 25, align: 'center' });
      g.beginPath(); g.arc(160, 182, 105, 0, Math.PI * 2); g.strokeStyle = palette.progressTrack; g.lineWidth = 12; g.stroke();
      // No product goal/level/points supplier is currently bound. Blank != zero.
      text(g, '—', 111, 193, { size: 76, color: palette.highlight, align: 'center' });
      text(g, 'of', 163, 178, { size: 16, color: palette.mutedText, weight: 400, align: 'center' });
      text(g, '—', 211, 193, { size: 76, align: 'center' });
      text(g, 'DAYS', 160, 232, { size: 18, color: palette.mutedText, align: 'center' });
      text(g, 'LEVEL', 80, 330, { size: 16, color: palette.mutedText, align: 'center' });
      text(g, '—', 80, 383, { size: 43, align: 'center' });
      text(g, 'POINTS', 234, 330, { size: 16, color: palette.mutedText, align: 'center' });
      text(g, '—', 234, 383, { size: 43, align: 'center' });
      ['MON','TUE','WED','THU','FRI','SAT','SUN'].forEach((day, i) => text(g, day, 36 + i * 41, 456,
        { size: 12, color: palette.mutedText, align: 'center' }));
      g.restore();
    }));
  }

  function workouts() {
    const width = narrow ? 600 : 760, count = narrow ? 2 : 3, cardW = narrow ? 194 : 176, step = cardW + 20;
    const firstLeft = 800 - (count - 1) * step / 2 - cardW / 2, arrowsX = narrow ? [548, 1052] : [468, 1132];
    add(part(kit, 'v2-workouts', 800, 523, width, 650));
    const rows = [
      { title: "Today's playlist", cards: view.daily ? [view.daily] : [], kind: 'daily' },
      { title: 'Recommended', cards: view.cards ?? [], kind: 'recommended' },
      { title: 'Library', cards: view.library ?? [], kind: 'library' },
    ];
    if (view.daily?.themeNote) add(part(kit, 'daily-swapped', 800, 420, width - 100, 36, (g, W) => {
      text(g, view.daily.themeNote, W / 2, 24, { size: 16, align: 'center', max: W - 24, color: palette.mutedText });
    }, undefined, { kind: 'plate', noMat: true, depth: 1.7 }));
    rows.forEach((row, r) => {
      const cards = row.cards, limit = Math.max(0, cards.length - count), y = 330 + r * 210;
      const viewport = [{ x: firstLeft, y: y - 60, w: count * cardW + (count - 1) * 20, h: 120 }], placements = [];
      add(part(kit, `v2-row-${r}`, 800, 313 + r * 210, width, 190, g => {
        text(g, row.title, firstLeft - (800 - width / 2), 32, { size: 23 });
      }, undefined, { kind: 'plate', noMat: true, depth: 1.75 }));
      const motion = scrollMotion(menu, Math.min(offsets[r], limit), limit, n => { offsets[r] = n; }, (value, busy) => {
        placements.forEach(({ place, i }) => place(firstLeft + cardW / 2 + (i - value) * step, y, busy || (row.kind !== 'library' && Boolean(view.loading))));
      }, motions);
      cards.forEach((p, i) => {
        const name = row.kind === 'daily' ? 'daily' : row.kind === 'recommended' ? `foryou-${['recommended','popular','newToYou'][i] ?? i}` : `home-library-${p.id}`;
        // cover: the image identity this card last painted, so only a changed cover repaints it.
        const item = add(kit.add({ kind: 'plate', noMat: true, name, x: 800, y, w: cardW, h: 120, depth: 1.7, cover: p.coverImage,
          locked: false,
          draw(g, W, H) {
            const p = cardData(r, i);
            if (!p) return;
            g.save(); rr(g, 0, 0, W, H, 15); g.clip(); coverRect(g, p.coverImage, 0, 0, W, H);
            const sc = palette.cover; g.fillStyle = sc.fill; g.globalAlpha = sc.alpha; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
            g.fillStyle = sc.strip; g.fillRect(0, H - 28, W, 28);
            text(g, clipped(g, p.name, W - 24, 20), 12, H - 43, { size: 20, max: W - 24, color: sc.text });
            if (p.owner) avatar(g, p.owner, 18, H - 14, 10);
            text(g, p.owner ?? '', 35, H - 9, { size: 13, max: W - 48, color: sc.text });
            g.restore();
          }, onSelect: () => row.kind === 'library' ? actions.library() : actions.selectPlaylist(p) }));
        cardParts.push({ part: item, row: r, index: i });
        placements.push({ i, place: movingPart(ctx, item, viewport, moving) });
      });
      if (!cards.length) add(part(kit, `v2-empty-${r}`, 800, y, width - 140, 120, (g, W) => {
        const value = row.kind === 'library' ? 'No downloaded songs yet' : view.error || (view.loading ? 'Loading…' : 'No workouts available');
        text(g, value, W / 2, 66, { size: 20, align: 'center', max: W - 24, color: palette.mutedText });
      }, undefined, { kind: 'plate', noMat: true, depth: 1.7 }));
      motion.arrows = [
        add(homeV2Chevron(ctx, `v2-row-prev-${r}`, arrowsX[0], y, 'left', true, () => motion.move(-1))),
        add(homeV2Chevron(ctx, `v2-row-next-${r}`, arrowsX[1], y, 'right', !limit, () => motion.move(1))),
      ];
      motion.paint();
    });
  }

  function social(x) {
    add(part(kit, 'v2-community', x, 523, 360, 650));
    for (const [i, key] of ['friends','activity'].entries()) add(button(kit, `v2-community-${key}`, x - 77 + i * 154, 250, 144, 44,
      key === 'friends' ? 'Friends' : 'Activity', () => { community = key; rebuild(); }, community === key, true));
    const card = view.friendsCard;
    const lines = community === 'activity' ? (view.activity ?? []).flatMap(a => [a.who, a.what, a.when]) : card?.lines ?? ['Sign in to add friends'];
    add(part(kit, 'home-friends', x, 490, 292, 390, (g, W) => {
      lines.slice(0, 9).forEach((line, i) => text(g, line, 12, 38 + i * 34,
        { size: i % 3 ? 16 : 19, weight: i % 3 ? 400 : 700, max: W - 24, color: palette.text }));
      if (!lines.length) text(g, 'No shared activity yet', W / 2, 100, { size: 18, align: 'center', color: palette.mutedText });
    }, undefined, { kind: 'plate', noMat: true, depth: 1.75 }));
    add(button(kit, 'home-friends-open', x, 794, 240, 44, card?.seeAll ?? 'Friends',
      () => actions.friends(community === 'activity' ? 'feed' : undefined)));
  }

  function rebuild() {
    for (const p of body) kit.remove(p);
    body = []; cardParts = []; motions.clear(); moving.clear();
    body.push(...switcher());
    if (!narrow || tab === 'stats') stats(narrow ? 800 : 220);
    if (!narrow || tab === 'workouts') workouts();
    if (!narrow || tab === 'community') social(narrow ? 800 : 1380);
    parts.splice(0, parts.length, ...bars, ...body);
    signature = JSON.stringify([view.daily, view.cards, view.library, view.paid, view.signedIn, view.friendsCard, view.activity, view.error, view.loading], (key, value) => key === 'coverImage' ? undefined : value);
  }
  const tick = () => {
    if (removed) return;
    for (const motion of motions) motion.tick(performance.now());
    for (const p of moving) if (p.alive && p.show >= 0.99) p.root.setPosition(p.base);
  };
  menu.app.on('update', tick);
  rebuild();
  return { parts,
    update(next) {
      if (removed) return;
      view = next;
      updateBars();
      const nextSignature = JSON.stringify([view.daily, view.cards, view.library, view.paid, view.signedIn, view.friendsCard, view.activity, view.error, view.loading], (key, value) => key === 'coverImage' ? undefined : value);
      if (signature !== nextSignature) { rebuild(); kit.reveal(body, { delay: 0 }); }
      // Same catalog shape and copy: only a card whose own cover image changed (e.g. finished
      // decoding) repaints. Nested song covers are not drawn on Home and never repaint it.
      else for (const card of cardParts) {
        const cover = cardData(card.row, card.index)?.coverImage;
        if (card.part.alive && cover !== card.part.cover) { card.part.cover = cover; card.part.redraw(); }
      }
    },
    reveal(options) { kit.reveal(parts, options); },
    remove() { if (removed) return; removed = true; menu.app.off('update', tick); motions.clear(); moving.clear(); for (const p of parts) kit.remove(p); },
  };
}
