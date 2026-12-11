// VR legibility lint + continuous-framing sweep for the Home v2 review (Derrick/C4 Dec 6 00:30–00:47).
// Used by e2e.mjs (--home-v2-only) and runnable alone for fast layout iteration:
//   flock ~/.dsh/projects/aerobeat/.browser.lock node design/menu-layouts/tools/legibility.mjs [--screens a,b] [--viewports 390x844,1600x1000|sweep] [--lint-only|--frame-only|--overlap-only] [--vr] [--shot DIR]
// Every run also applies the text/icon/plate overlap check (tools/overlap.mjs); --vr repeats it in IWER VR.
// Lint (design px on the 1600×1000 / 40° frame): every drawn text >= TEXT_MIN, every live selectable
// target >= TARGET_MIN in both axes, and >= TARGET_GAP between adjacent targets. Text sizes come from
// the real canvas fillText font × its transform × the part's world scale, recorded by an init hook.
// Framing: every active part's corners lie inside the viewport, the large panels do not overlap and
// a narrow single centre panel spans >= 90% of the viewport width (or of the kit MOBILE frame width where that frame is height-bound). Fixtures only choose states.
// Thresholds come from the live kit profile (kit.metrics: MOBILE / DESKTOP / VR, kit f831c226), so flat desktop
// is held to DESKTOP tokens, phones to MOBILE and only VR to the headset sizes (25 / 75 / 25). Strokes (Derrick
// Quest 3 rule 2) must be at least the profile's STROKE_MIN. The exports below are only the VR fallbacks.
export const TEXT_MIN = 25, TARGET_MIN = 75, TARGET_GAP = 25, STROKE_MIN = 4;

/** Record the effective font size of every fillText, and the effective width of every stroke, per canvas
 * (chains any existing wrapper). */
export async function installLegibilityHooks(page) {
  await page.addInitScript(() => {
    window.__mlStrokeSize = new WeakMap();
    const stroke = CanvasRenderingContext2D.prototype.stroke;
    CanvasRenderingContext2D.prototype.stroke = function (...args) {
      const t = this.getTransform(), rows = window.__mlStrokeSize.get(this.canvas) ?? [];
      if (this.globalAlpha > 0 && this.lineWidth > 0) rows.push({ w: this.lineWidth, k: Math.sqrt(Math.abs(t.a * t.d - t.b * t.c)) });
      window.__mlStrokeSize.set(this.canvas, rows.length > 400 ? rows.slice(-400) : rows);
      return stroke.apply(this, args);
    };
    window.__mlTextSize = new WeakMap();
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      const px = Number(/(\d+(?:\.\d+)?)px/.exec(this.font)?.[1] ?? 0), t = this.getTransform();
      const rows = window.__mlTextSize.get(this.canvas) ?? [];
      rows.push({ text: String(text), px, k: Math.sqrt(Math.abs(t.a * t.d - t.b * t.c)) });
      window.__mlTextSize.set(this.canvas, rows);
      return fillText.call(this, text, ...args);
    };
  });
}

// Parts that never define legibility/framing: the review Demo picker, premium tip overlay.
const IGNORE = '^(demo-|premium-)';

/** Current-screen lint. Returns { screen, texts, targets, gaps } with offending entries only. */
export function lint(page) {
  return page.evaluate(([vrTEXT, vrTARGET, vrGAP, vrSTROKE, IGNORE]) => {
    const ml = window.__ml, menu = ml.menu, ignore = new RegExp(IGNORE), m = ml.kit.metrics ?? {};
    const TEXT_MIN = m.TEXT_MIN ?? vrTEXT, TARGET_MIN = m.TARGET_MIN ?? vrTARGET, TARGET_GAP = m.TARGET_GAP ?? vrGAP, STROKE_MIN = m.STROKE_MIN ?? vrSTROKE;
    const live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.want === 1 && !ignore.test(i.key ?? ''));
    const scaleOf = i => i.root.getLocalScale().x / i.px;
    const texts = []; let seen = 0;
    for (const i of live) {
      if (!i.canvas) continue;
      const S = i.canvas.width / (i.plateSize?.[0] ?? i.w), s = scaleOf(i);
      for (const r of window.__mlTextSize?.get(i.canvas) ?? []) {
        if (!/[\p{L}\p{N}]/u.test(r.text)) continue; // icons/emoji glyphs are not text
        seen++;
        const size = r.px * r.k / S * s;
        if (size < TEXT_MIN - 0.3) texts.push({ part: i.key, text: r.text.slice(0, 40), size: Math.round(size * 10) / 10 });
      }
    }
    // Strokes (rule 2): every visible line drawn on a live part is at least the profile's STROKE_MIN design px.
    const strokes = [];
    for (const i of live) {
      if (!i.canvas) continue;
      const S = i.canvas.width / (i.plateSize?.[0] ?? i.w), s = scaleOf(i);
      for (const r of window.__mlStrokeSize?.get(i.canvas) ?? []) {
        const w = r.w * r.k / S * s;
        if (w < STROKE_MIN - 0.05) { strokes.push({ part: i.key, w: Math.round(w * 100) / 100 }); break; }
      }
    }
    // VR side panels are turned toward the athlete (kit sideYawDegrees) and their controls share the panel's plane
    // (it.panelProjected): measure those in that plane, i.e. in their authored design coordinates, not as an
    // axis-aligned screen projection of a turned plane (which foreshortens spacing that is correct on the panel).
    const rect = i => {
      if (menu.xr.active && i.panelProjected) {
        const w = i.w, h = i.h ?? i.w;
        return { key: i.key, l: i.x - w / 2, r: i.x + w / 2, t: i.y - h / 2, b: i.y + h / 2, w, h };
      }
      const p = menu.designProject(i.base), s = scaleOf(i), w = i.w * s, h = (i.h ?? i.w) * s;
      return { key: i.key, l: p.x - w / 2, r: p.x + w / 2, t: p.y - h / 2, b: p.y + h / 2, w, h };
    };
    const hands = menu.hands.targets;
    const sel = live.filter(i => i.target && !i.disabled && !hands.find(t => t.name === i.id)?.disabled && i.key !== 'v2-tooltip').map(rect);
    const targets = sel.filter(r => r.w < TARGET_MIN - 0.5 || r.h < TARGET_MIN - 0.5).map(r => ({ part: r.key, w: Math.round(r.w), h: Math.round(r.h) }));
    const gaps = [];
    for (let a = 0; a < sel.length; a++) for (let b = a + 1; b < sel.length; b++) {
      const A = sel[a], B = sel[b];
      const gx = Math.max(B.l - A.r, A.l - B.r), gy = Math.max(B.t - A.b, A.t - B.b);
      // Adjacent = their extents overlap on one axis; diagonal neighbours count by distance.
      const gap = gx < 0 && gy < 0 ? Math.max(gx, gy) : gx < 0 ? gy : gy < 0 ? gx : Math.hypot(gx, gy);
      if (gap < TARGET_GAP - 0.5) gaps.push({ a: A.key, b: B.key, gap: Math.round(gap * 10) / 10 });
    }
    return { screen: window.__screen, profile: m.id ?? 'vr', seen, live: live.length, sel: sel.length, texts, targets, gaps, strokes };
  }, [TEXT_MIN, TARGET_MIN, TARGET_GAP, STROKE_MIN, IGNORE]);
}
export const lintClean = r => r.seen > 0 && !r.texts.length && !r.targets.length && !r.gaps.length && !(r.strokes?.length);
export const lintSummary = r => JSON.stringify({ texts: r.texts.slice(0, 6), targets: r.targets.slice(0, 6), gaps: r.gaps.slice(0, 6), strokes: (r.strokes ?? []).slice(0, 6), n: [r.texts.length, r.targets.length, r.gaps.length, (r.strokes ?? []).length], profile: r.profile, seen: r.seen, sel: r.sel });

/** Current-screen framing on the real camera. Flat: CSS px of the viewport; XR: the design frame. */
export function frame(page) {
  return page.evaluate(() => {
    const ml = window.__ml, menu = ml.menu, xr = menu.xr.active;
    if (!xr) ml.framing.snap();
    const rects = ml.framing.rects();
    // XR: the world-fixed VR frame is the kit's live layout (kit f831c226: 1600×1000 × VR_UI_SCALE, 2400×1500 by default).
    const W = xr ? ml.kit.layout.width : innerWidth, H = xr ? ml.kit.layout.height : innerHeight;
    // Flat: the camera is a pure fov zoom about the design centre; read the actual fov back.
    const cam = menu.context.camera.camera, TAN = menu.context.pxAt(1) * 500;
    const half = xr ? 500 : 500 * Math.tan(cam.fov * Math.PI / 360) / TAN, k = xr ? 1 : (H / 2) / half;
    const toScreen = r => ({ ...r, l: W / 2 + (r.left - 800) * k, r: W / 2 + (r.right - 800) * k, t: H / 2 + (r.top - 500) * k, b: H / 2 + (r.bottom - 500) * k });
    const all = rects.map(toScreen);
    const outside = all.filter(r => r.l < -0.5 || r.t < -0.5 || r.r > W + 0.5 || r.b > H + 0.5)
      .map(r => ({ part: r.key, l: Math.round(r.l), t: Math.round(r.t), r: Math.round(r.r), b: Math.round(r.b) }));
    // Large panels (the panel set): drawn extents without glass padding must not overlap.
    const pad = 12 * k;
    const panels = all.filter(r => r.kind === 'panel' && (r.right - r.left) >= 300 && (r.bottom - r.top) >= 300)
      .map(r => ({ key: r.key, l: r.l + pad, r: r.r - pad, t: r.t + pad, b: r.b - pad, gl: r.l, gr: r.r }));
    const overlaps = [];
    for (let a = 0; a < panels.length; a++) for (let b = a + 1; b < panels.length; b++) {
      const A = panels[a], B = panels[b];
      const ix = Math.min(A.r, B.r) - Math.max(A.l, B.l), iy = Math.min(A.b, B.b) - Math.max(A.t, B.t);
      const contains = (P, Q) => P.l <= Q.l + 1 && P.r >= Q.r - 1 && P.t <= Q.t + 1 && P.b >= Q.b - 1;
      if (ix > 0.5 && iy > 0.5 && !contains(A, B) && !contains(B, A)) overlaps.push([A.key, B.key]);
    }
    // Wherever the kit builds its narrow single-panel composition (isNarrow: aspect < 0.6, or DESKTOP min text below
    // 12 CSS px since kit 963bd68, e.g. 768x1024 / 900x900 / 1024x768), that panel must fill >= 90% of the viewport width.
    const narrow = !xr && ml.isNarrow();
    const widest = panels.reduce((m, p) => Math.max(m, (p.gr - p.gl) / W), 0);
    // Kit 963bd68 also picks MOBILE on compact landscape/square screens (legible text). There the kit frame (648 x >=1000
    // design px) is height-bound, so the panel cannot fill the viewport width; it must instead span >= 90% of the kit
    // MOBILE frame width as the camera actually shows it (the frame's 648 design px, in CSS px).
    const frameWide = narrow ? panels.reduce((m, p) => Math.max(m, p.gr - p.gl), 0) / Math.min(W, ml.kit.layout.width * k) : 0;
    return { screen: window.__screen, xr, narrow, W, H, half: Math.round(half), parts: all.length, panels: panels.map(p => p.key), outside, overlaps,
      widest: Math.round(widest * 1000) / 1000, frameWide: Math.round(frameWide * 1000) / 1000 };
  });
}
export const frameClean = f => f.parts > 0 && !f.outside.length && !f.overlaps.length && (!f.narrow || f.widest >= 0.9 || f.frameWide >= 0.9);

// --- Fixtures: state selection only (the e2e journeys prove native input). -------------------------
const v2 = (patch = {}) => `Object.assign(window.__ml.homeV2State, { navOption: 'a', view: 'three-rows', narrow: 'tabs', panel: 'home', tab: 'workouts', community: 'friends', friends: 'mixed', feed: 'ready', friendsOffset: 0, activityOffset: 0, rowOffsets: [0, 0, 0], firstRow: 0 }, ${JSON.stringify(patch)});`;
const go = (screen, params = {}) => `window.__ml.nav.go(${JSON.stringify(screen)}, ${JSON.stringify(params)});`;
/** Native selections right after a build (presenter-local tabs, e.g. Avatar's Icon/Ghost): the shared screens keep
 * these out of host state, so fixtures reach them through the real control. */
const selectAfter = keys => keys.map(k => `window.__ml.select(${JSON.stringify(k)});`).join(' ');
const st = (patch) => `Object.assign(window.__ml.state, { outOfFrame: false }, ${JSON.stringify(patch)}); window.__ml.state.chrome?.rebuild();`;
const endRun = `if (['play','pause','pause-calibration','between','confirm'].includes(window.__ml.nav.current)) window.__ml.nav.go('results', { played: 0, quit: true });`;
const settings = { from: 'home-v2', fromParams: { panel: 'settings' } };
const signedIn = { account: 'free', input: 'webcam', calibrated: true, age: 'adult', birthday: { y: 1994, m: 4, d: 1 }, country: { code: 'US', name: 'United States' } };
const firstRun = { account: 'guest', input: null, calibrated: false, birthday: null, age: null, country: null };
/** Under-13 review state: consent plus the sample parent grants (friends, rooms, movement). */
const u13 = (consent, patch = {}) => `window.__ml.resetU13(); Object.assign(window.__ml.u13State, { consent: ${JSON.stringify(consent)} }, ${JSON.stringify(patch)}); Object.assign(window.__ml.u13State.parent, window.__ml.SAMPLE_GRANTS);`;
const preview = { id: 'search-1', from: 'home-v2', fromParams: { panel: 'search' } };
const FRONT = 'front:camera-a:position-1', SIDE = 'side:camera-b:position-1';
const slot = (id, views) => ({ id, owner: 'review-owner', title: `Workout ${id}`, views, setup: views.length > 1 ? [FRONT, SIDE] : [FRONT], status: 'Ready', partial: false, analysis: true });
const SLOTS = [slot('03', ['Front', 'Side']), slot('02', ['Front']), slot('01', ['Front'])];
export const FIXTURES = {
  home: endRun + st(signedIn) + v2() + go('home-v2', { panel: 'home' }),
  'home-nav-b': endRun + st(signedIn) + v2({ navOption: 'b' }) + go('home-v2', { panel: 'home' }),
  'theme-free': endRun + st({ ...signedIn, account: 'guest' }) + v2({ panel: 'settings' }) + go('home-v2-theme', { selected: 'winter-holidays', ...settings }),
  'home-activity': endRun + st(signedIn) + v2({ community: 'activity' }) + go('home-v2', { panel: 'home' }),
  'home-stats': endRun + st(signedIn) + v2({ tab: 'stats' }) + go('home-v2', { panel: 'home' }),
  'home-community': endRun + st(signedIn) + v2({ tab: 'community' }) + go('home-v2', { panel: 'home' }),
  library: endRun + st(signedIn) + v2({ panel: 'library' }) + go('home-v2', { panel: 'library' }),
  // A clean Search (no carried-over query or filter from an earlier journey).
  search: endRun + st(signedIn) + v2({ panel: 'search' }) + `Object.assign(window.__ml.searchV2State, { source: 'all', tab: 'genre', genre: null, artist: null, creator: null, tag: null, time: null, query: { search: '' }, selected: null, filterOffset: 0, resultsOffset: 0, songsOffset: 0, popup: false, typing: false, narrowTab: 'results' });` + go('home-v2', { panel: 'search' }),
  preview: endRun + st({ ...signedIn, account: 'premium', input: 'vr' }) + v2({ panel: 'search' }) + go('home-v2-preview', preview),
  'preview-free': endRun + st({ ...signedIn, input: 'vr' }) + v2({ panel: 'search' }) + go('home-v2-preview', preview),
  'preview-modifiers': endRun + st({ ...signedIn, account: 'premium', input: 'vr' }) + v2({ panel: 'search' }) + `window.__ml.previewV2State.narrowTab = 'modifiers';` + go('home-v2-preview', preview),
  theme: endRun + st(signedIn) + v2({ panel: 'settings' }) + go('home-v2-theme', { selected: 'winter-holidays', ...settings }),
  settings: endRun + st(signedIn) + v2({ panel: 'settings' }) + go('home-v2', { panel: 'settings' }),
  audio: endRun + st(signedIn) + v2({ panel: 'settings' }) + go('home-v2-audio', settings),
  achievements: endRun + st(signedIn) + v2({ panel: 'settings' }) + go('home-v2-achievements', { achievementId: 'first-steps', from: 'home-v2', fromParams: { panel: 'home' } }),
  recalibrate: endRun + st(signedIn) + v2({ panel: 'settings' }) + go('home-v2-calibration', settings),
  'settings-multiplayer': endRun + st(signedIn) + v2({ panel: 'settings' }) + go('settings-multiplayer', settings),
  'settings-safety': endRun + st(signedIn) + v2({ panel: 'settings' }) + go('settings-safety', settings),
  'settings-data': endRun + st(signedIn) + v2({ panel: 'settings' }) + go('settings-data', settings),
  'safety-confirm': endRun + st(signedIn) + v2({ panel: 'settings' }) + go('safety-confirm', { action: 'block', handle: 'sam#4821', fromParams: { panel: 'settings' } }),
  'data-delete': endRun + st(signedIn) + v2({ panel: 'settings' }) + go('account-data-delete', { confirm: true, fromParams: { panel: 'settings' } }),
  'settings-avatar': endRun + st(signedIn) + v2({ panel: 'settings' }) + `window.__ml.resetAvatarV2(); window.__ml.avatarV2State.hold = 0.6;` + go('home-v2-avatar', settings),
  // Narrow (MOBILE, incl. tablets): the Ghost tab carries the figure, glow and floor ring (wide shows all three panels).
  'settings-avatar-ghost': endRun + st(signedIn) + v2({ panel: 'settings' }) + `window.__ml.resetAvatarV2(); window.__ml.avatarV2State.hold = 0.6;` + go('home-v2-avatar', settings) + selectAfter(['avatar-tab-ghost']),
  'settings-avatar-icons': endRun + st(signedIn) + v2({ panel: 'settings' }) + `window.__ml.resetAvatarV2(); window.__ml.avatarV2State.hold = 0.6;` + go('home-v2-avatar', settings) + selectAfter(['avatar-tab-icon']),
  recordings: endRun + st({ ...signedIn, account: 'premium' }) + `window.__ml.resetRecordingsV2();` + go('home-v2-recordings', {}),
  pause: endRun + st({ ...signedIn, account: 'premium', input: 'vr' }) + `window.__mlStart('daily', true); window.__ml.nav.go('pause', {});`,
  between: endRun + st({ ...signedIn, account: 'premium', input: 'vr' }) + `window.__mlBetweenV2({ phase: 'loading', progress: 0.62, hold: true });`,
  'between-error': endRun + st({ ...signedIn, account: 'premium', input: 'vr' }) + `window.__mlBetweenV2({ phase: 'error' });`,
  confirm: endRun + st({ ...signedIn, account: 'premium', input: 'vr' }) + `window.__mlStart('daily', true); window.__ml.nav.go('confirm', { title: 'Exit this workout?', body: 'You go to Results. Songs you did not play are not counted.', yes: 'Exit', onYes: () => {}, onNo: () => {} });`,
  // First-run ceremony (onboarding shell) and signup.
  'ob-choice': endRun + st(firstRun) + go('setup', {}),
  'ob-camera': endRun + st({ ...firstRun, input: 'webcam' }) + go('setup-webcam', {}),
  'ob-framing': endRun + st({ ...firstRun, input: 'webcam' }) + go('setup-webcam', { step: 'framing' }),
  'ob-vr': endRun + st({ ...firstRun, input: 'vr' }) + go('setup-vr', {}),
  'ob-calibrate': endRun + st({ ...firstRun, input: 'webcam' }) + go('tpose', {}),
  'ob-birthday': endRun + st({ ...firstRun, input: 'webcam', calibrated: true }) + go('age', { m: 4, d: 1, y: 1994, firstRun: true }),
  // No separate confirm step (Derrick Dec 7 12:22): Birthday Next shows Happy Birthday.
  'ob-birthday-hello': endRun + st({ ...firstRun, account: 'free', input: 'webcam', calibrated: true, age: 'adult', birthday: { y: 1994, m: 4, d: 1 } }) + go('birthday-hello', { ageParams: { m: 4, d: 1, y: 1994 } }),
  'ob-calibrate-vr': endRun + st({ ...firstRun, input: 'vr' }) + go('tpose', {}),
  'ob-under13': endRun + st({ ...firstRun, input: 'webcam', calibrated: true }) + go('age', { result: 'under13' }),
  'ob-country': endRun + st({ ...firstRun, input: 'webcam', calibrated: true, age: 'adult', birthday: { y: 1994, m: 4, d: 1 } }) + go('country', { ageParams: { m: 4, d: 1, y: 1994 }, firstRun: true }),
  'ob-multiplayer': endRun + st({ ...firstRun, input: 'webcam', calibrated: true, age: 'adult', birthday: { y: 1994, m: 4, d: 1 } }) + go('multiplayer-options', { ageParams: { m: 4, d: 1, y: 1994 }, firstRun: true }),
  'ob-ready': endRun + st({ ...firstRun, input: 'webcam', calibrated: true, age: 'adult', birthday: { y: 1994, m: 4, d: 1 } }) + go('multiplayer-options', { ready: true, ageParams: { m: 4, d: 1, y: 1994 }, firstRun: true }),
  signin: endRun + st({ account: 'guest', input: 'webcam', calibrated: true }) + go('signin', { from: 'home-v2', fromParams: { panel: 'home' } }),
  'signin-code': endRun + st({ account: 'guest', input: 'webcam', calibrated: true }) + go('signin', { vr: true, from: 'home-v2', fromParams: { panel: 'home' } }),
  handle: endRun + st({ account: 'free', input: 'webcam', calibrated: true, age: 'adult' }) + go('handle', { name: 'tidal_fox', newAccount: true }),
  avatar: endRun + st({ account: 'free', input: 'webcam', calibrated: true, age: 'adult' }) + go('avatar', { avatar: 'leaf', newAccount: true }),
  // Under-13 child accounts (plan 2026-12-04 under13; Bead z16y6): child signup, consent states, parent and child views.
  'u13-parent-email': endRun + u13('pending', { email: '' }) + `window.__ml.becomeChild('none');` + go('u13-parent', { email: 'parent@example.com' }),
  'u13-pending': endRun + u13('pending', { email: 'parent@example.com' }) + `window.__ml.becomeChild('pending');` + go('u13-pending', {}),
  'u13-expired': endRun + u13('expired', { email: 'parent@example.com' }) + `window.__ml.becomeChild('expired');` + go('u13-pending', {}),
  'u13-declined': endRun + u13('declined') + `window.__ml.becomeChild('declined');` + go('u13-pending', {}),
  'u13-approved': endRun + u13('approved', { email: 'parent@example.com' }) + `window.__ml.becomeChild('approved');` + go('u13-approved', {}),
  'u13-parent-dashboard': endRun + u13('approved') + `window.__ml.becomeParent();` + v2({ panel: 'settings' }) + go('u13-parent-dashboard', {}),
  'u13-parent-dashboard-data': endRun + u13('approved') + `window.__ml.becomeParent();` + v2({ panel: 'settings' }) + go('u13-parent-dashboard', {}) + selectAfter(['u13-dash-tab-data']),
  'u13-parent-confirm': endRun + u13('approved') + `window.__ml.becomeParent();` + v2({ panel: 'settings' }) + go('u13-parent-confirm', { action: 'withdraw' }),
  'u13-child-settings': endRun + u13('approved') + `window.__ml.becomeChild('approved');` + v2({ panel: 'settings' }) + go('settings-multiplayer', settings),
  // Derrick 17:01: a parent's own adult account with linked children (Settings > Family → dashboard), and a
  // 14-year-old in Germany (mock Kai consent age 16) on the same parent-consent flow.
  'u13-settings-family': endRun + u13('approved') + `window.__ml.becomeParent(1);` + v2({ panel: 'settings' }) + go('home-v2', { panel: 'settings' }),
  'u13-family': endRun + u13('approved') + `window.__ml.becomeParent(1);` + v2({ panel: 'settings' }) + go('u13-family', settings),
  'u13-family-two': endRun + u13('approved') + `window.__ml.becomeParent(2);` + v2({ panel: 'settings' }) + go('u13-family', settings),
  'u13-dashboard-sibling': endRun + u13('approved') + `window.__ml.becomeParent(2);` + v2({ panel: 'settings' }) + go('u13-parent-dashboard', { child: 'pip-lark' }),
  'u13-teen-parent-email': endRun + st({ ...firstRun, input: 'webcam', calibrated: true, age: 'teen', birthday: { y: new Date().getFullYear() - 15, m: 0, d: 2 }, country: { code: 'DE', name: 'Germany' } }) + `window.__ml.resetU13();` + go('u13-parent', { email: 'parent@example.de' }),
  'u13-not-ready': endRun + st({ ...firstRun, input: 'webcam', calibrated: true, age: 'under13' }) + go('age', { result: 'under13', country: 'Japan', countryParams: { ageParams: { m: 0, d: 15, y: 2016 }, firstRun: true } }),
  // Common-kit style audit (Derrick Dec 6 16:46): every other screen reachable in the Home v2 review.
  results: endRun + st(signedIn) + `window.__mlStart('daily', true); window.__ml.nav.go('results', { played: 1.4, quit: true });`,
  'results-done': endRun + st(signedIn) + `window.__mlStart('daily', true); window.__ml.nav.go('results', { played: 3, quit: false });`,
  'pause-calibration': endRun + st({ ...signedIn, account: 'premium', input: 'vr' }) + `window.__mlStart('daily', true); window.__ml.nav.go('pause-calibration', {});`,
  'weekly-goal': endRun + st(signedIn) + v2({ panel: 'settings' }) + go('weekly-goal', { edit: true, ...settings, next: 'home-v2', nextParams: { panel: 'settings' } }),
  'settings-input': endRun + st(signedIn) + v2({ panel: 'settings' }) + go('settings-input', settings),
  lobby: endRun + st(signedIn) + v2({ panel: 'lobby' }) + go('home-v2', { panel: 'lobby' }),
  account: endRun + st(signedIn) + v2() + go('account', { from: 'home-v2', fromParams: { panel: 'home' } }),
  'account-guest': endRun + st({ ...signedIn, account: 'guest' }) + v2() + go('account', {}),
  notifications: endRun + st(signedIn) + v2() + go('notifications', {}),
  'notifications-sms': endRun + st(signedIn) + v2() + go('notifications', { sms: 'phone' }),
  'notifications-code': endRun + st(signedIn) + v2() + go('notifications', { sms: 'code' }),
  ...Object.fromEntries(['activity', 'you', 'code', 'add', 'requests', 'list', 'referrals'].map(sec => [`friends-${sec}`, endRun + st(signedIn) + v2() + go('friends', { sec })])),
  'friends-guest': endRun + st({ ...signedIn, account: 'guest' }) + v2() + go('friends', {}),
  'birthday-edit': endRun + st(signedIn) + v2() + go('age', { edit: true }),
  upgrade: endRun + st(signedIn) + v2() + go('upgrade', {}),
  'upgrade-guest': endRun + st({ ...signedIn, account: 'guest' }) + v2() + go('upgrade', {}),
  'upgrade-vr': endRun + st(signedIn) + v2() + go('upgrade', { vr: true }),
  'upgrade-link': endRun + st(signedIn) + v2() + go('upgrade', { vr: true, link: true }),
  'upgrade-done': endRun + st(signedIn) + v2() + go('upgrade-done', {}),
  manage: endRun + st({ ...signedIn, account: 'premium' }) + v2() + go('manage', {}),
  'leave-vr': endRun + st(signedIn) + v2() + go('leave-vr', { why: 'sign in', from: 'signin', fromParams: {} }),
  invite: endRun + st(signedIn) + v2() + go('invite', {}),
  'settings-theme': endRun + st(signedIn) + v2() + go('settings-theme', {}),
  'theme-swap': endRun + st(signedIn) + v2() + go('theme-swap', { id: 'frutiger-aqua' }),
  privacy: endRun + st(signedIn) + v2() + go('privacy', {}),
  'privacy-teen': endRun + st({ ...signedIn, age: 'teen' }) + v2() + go('privacy', {}),
  ...Object.fromEntries(['next-options', 'next-themes', 'next-form', 'next-ghosts'].map(id => [id, endRun + st(signedIn) + v2({ panel: 'settings' }) + go(id, settings)])),
  // Next-release Settings pages re-laid out to the legibility tokens: every tab, sub-view and dense state.
  ...nextPages(),
};
function nextPages() {
  // Mirror/Speed live in the per-athlete modifier store (Preview modifiers, Derrick Dec 9 08:55).
  const opt = ({ mirror = false, speed = 1, ...patch }) => `Object.assign(window.__ml.state.prefs.modifiers ??= {}, ${JSON.stringify({ mirror, speed })}); Object.assign(window.__ml.nextOptionsState, { phase: 'ready', seated: false, oneHanded: 'off', noObstacles: false, noBombs: false, knees: true, mode: 'flow', difficulty: 'auto' }, ${JSON.stringify(patch)});`;
  const form = patch => `Object.assign(window.__ml.nextFormState, { account: 'paid', page: 'setup', preview: false, side: false, position: 1, compare: false, notice: '', deleting: false, playing: false, recording: null, pending: null, selected: '03', view: 'Front', consent: {}, permission: { front: 'Not requested', side: 'Not requested' } }, ${JSON.stringify(patch)}); window.__ml.nextFormState.slots = ${JSON.stringify(SLOTS)};`;
  const allowed = { consent: { 'review-owner:front': true, 'review-owner:side': true }, permission: { front: 'Allowed', side: 'Allowed' } };
  const pend = status => `window.__ml.nextFormState.pending = { id: 'fixture-pending', owner: 'review-owner', title: 'Latest workout', views: ['Front', 'Side'], setup: [], status: ${JSON.stringify(status)}, finalized: false, partial: false, analysis: true };`;
  const ghost = patch => `Object.assign(window.__ml.nextSocialState.ghosts, { tier: 'free', account: 'fixture-owner', source: 'off', localBest: true, friend: 'accepted', eligibleCurrentRun: true, busy: false, currentStatus: 'unshared', manage: false, selectedRunId: 'older-run', ownedRuns: [{ id: 'older-run', label: 'Earlier shared run', status: 'shared' }] }, ${JSON.stringify(patch)});`;
  const theme = patch => `Object.assign(window.__ml.nextSocialState.themes, { tier: 'free', account: 'fixture-owner', collection: 'ready', earnedThemeIds: [], completedWorkouts: 0, savedThemeId: 'aqua' }, ${JSON.stringify(patch)});`;
  const at = (account, js, id, params = {}) => endRun + st({ ...signedIn, account }) + v2({ panel: 'settings' }) + js + go(id, { ...settings, ...params });
  return {
    'next-options-free-comfort': at('free', opt({ seated: true, oneHanded: 'left' }), 'next-options', { nkTab: 'comfort' }),
    'next-options-pro-boxing': at('premium', opt({ mode: 'boxing', difficulty: 4, speed: 0.75, noBombs: true }), 'next-options'),
    'next-options-boxing-comfort': at('premium', opt({ mode: 'boxing', noBombs: true }), 'next-options', { nkTab: 'comfort' }),
    'next-options-locked': at('premium', opt({ phase: 'pause', difficulty: 3, speed: 1.25 }), 'next-options'),
    'next-options-locked-comfort': at('premium', opt({ phase: 'pause', mirror: true }), 'next-options', { nkTab: 'comfort' }),
    'next-options-summary': at('free', opt({ phase: 'stopped', mode: 'boxing', difficulty: 4, mirror: true }), 'next-options', { nkTab: 'summary' }),
    'next-themes-earned-pro': at('premium', theme({ tier: 'paid', earnedThemeIds: ['frutiger-aero', 'winter-holidays', 'new-years'], completedWorkouts: 5, savedThemeId: 'frutiger-aero' }), 'next-themes'),
    'next-themes-failed': at('premium', theme({ tier: 'paid', collection: 'failed', savedThemeId: 'frutiger-aero' }), 'next-themes'),
    'next-themes-rules': at('free', theme({}), 'next-themes', { nkTab: 'rules' }),
    'next-ghosts-friend': at('premium', ghost({ tier: 'paid', source: 'friend' }), 'next-ghosts'),
    'next-ghosts-revoked': at('premium', ghost({ tier: 'paid', friend: 'revoked' }), 'next-ghosts'),
    'next-ghosts-sharing': at('free', ghost({}), 'next-ghosts', { nkTab: 'sharing' }),
    'next-ghosts-manage': at('free', ghost({ manage: true, currentStatus: 'shared', ownedRuns: [{ id: 'older-run', label: 'Earlier shared run', status: 'shared' }, { id: 'current-run', label: 'Current completed run', status: 'shared' }] }), 'next-ghosts', { nkTab: 'sharing' }),
    'next-ghosts-guest': at('guest', ghost({ tier: 'guest', account: null, eligibleCurrentRun: false }), 'next-ghosts', { nkTab: 'sharing' }),
    'next-form-free': at('free', form({ account: 'free' }), 'next-form'),
    'next-form-two-cameras': at('premium', form({ ...allowed, side: true, compare: true }), 'next-form'),
    'next-form-preview-one': at('premium', form({ ...allowed, preview: true }), 'next-form'),
    'next-form-preview-two': at('premium', form({ ...allowed, side: true, preview: true }), 'next-form'),
    'next-form-slots': at('premium', form({ page: 'workouts' }), 'next-form'),
    'next-recording': at('premium', form({ ...allowed }) + `window.__ml.nextFormState.recording = { started: Date.now(), offset: 62, paused: false, gap: true, source: 'camera', views: ['Front', 'Side'], setup: [], compare: false, unavailable: false };`, 'next-recording'),
    'next-recording-unavailable': at('premium', form({ ...allowed }) + `window.__ml.nextFormState.recording = { started: Date.now(), offset: 62, paused: true, gap: false, source: 'headset', views: ['Front', 'Side'], setup: [], compare: false, unavailable: true };`, 'next-recording'),
    'next-recording-inactive': at('premium', form({}), 'next-recording'),
    'next-feedback-ready': at('premium', form({}), 'next-feedback'),
    'next-feedback-uploading': at('premium', form({}) + pend('Uploading'), 'next-feedback'),
    'next-feedback-failed': at('premium', form({}) + pend('Upload failed'), 'next-feedback'),
    'next-feedback-delete': at('premium', form({ deleting: true }), 'next-feedback'),
    'next-feedback-downgraded': at('free', form({ account: 'downgraded' }), 'next-feedback'),
    'next-feedback-empty': at('guest', form({ account: 'guest' }), 'next-feedback'),
  };
}
/** Fixtures exempt from the legibility lint (none: the next-review Settings pages were re-laid out to the tokens). */
export const STYLE_ONLY = new Set();
/** The approved legibility scope (the e2e lint fails on any of these). */
export const LINT_SCREENS = Object.keys(FIXTURES).filter(n => !STYLE_ONLY.has(n));
/** Framing sweep screens: Home, Search, Preview, Theme, Settings, Pause, Between, every ceremony screen and the next-release Settings pages. */
export const SWEEP_SCREENS = ['home', 'home-nav-b', 'search', 'preview', 'theme', 'settings', 'settings-avatar', 'settings-avatar-ghost', 'settings-avatar-icons', 'pause', 'between',
  'ob-choice', 'ob-camera', 'ob-framing', 'ob-vr', 'ob-calibrate', 'ob-calibrate-vr', 'ob-birthday', 'ob-birthday-hello', 'ob-under13', 'ob-country', 'ob-multiplayer', 'ob-ready', 'signin', 'handle', 'avatar',
  'u13-parent-email', 'u13-pending', 'u13-expired', 'u13-declined', 'u13-approved', 'u13-parent-dashboard', 'u13-parent-dashboard-data', 'u13-parent-confirm', 'u13-child-settings', 'u13-not-ready', 'u13-family', 'u13-family-two', 'u13-dashboard-sibling', 'u13-teen-parent-email',
  'next-options', 'next-options-free-comfort', 'next-options-summary', 'next-themes', 'next-themes-rules', 'next-ghosts', 'next-ghosts-manage',
  'next-form', 'next-form-two-cameras', 'next-form-preview-two', 'next-form-slots', 'next-recording', 'next-feedback-ready', 'next-feedback-delete'];
export const SWEEP_VIEWPORTS = [
  ...Array.from({ length: 11 }, (_, i) => ({ width: 320 + i * 160, height: 900 })),
  ...[[390, 844], [360, 780], [430, 932], [768, 1024], [1024, 768], [1280, 800], [900, 900], [1366, 768], [1600, 1000], [2560, 1080]].map(([width, height]) => ({ width, height, named: true })),
];

/** Apply a fixture synchronously (geometry, targets and canvases are built inside nav.go). */
export async function showFixture(page, name) {
  const js = FIXTURES[name];
  if (!js) throw new Error(`Unknown legibility fixture: ${name}`);
  await page.evaluate(js => { window.__ml.kit.hideTip?.(); (0, eval)(js); }, js);
}

// ---- Standalone runner -------------------------------------------------------------------------
if (import.meta.url === `file://${process.argv[1]}`) {
  const { serve, pw, GPU_ARGS, iwerPath } = await import('../../components/serve.mjs');
  const { installOverlapHooks, overlap, overlapClean, overlapSummary } = await import('./overlap.mjs');
  const argv = process.argv.slice(2), opt = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
  const screens = opt('--screens')?.split(',') ?? LINT_SCREENS;
  const lintOff = n => STYLE_ONLY.has(n);
  const ovOnly = argv.includes('--overlap-only');
  const viewports = opt('--viewports') === 'sweep' ? SWEEP_VIEWPORTS : opt('--viewports')?.split(',').map(v => { const [width, height] = v.split('x').map(Number); return { width, height }; }) ?? [{ width: 1600, height: 1000 }, { width: 390, height: 844 }];
  const ovLine = o => o.allowed.length ? ` allowed ${o.allowed.length}` : '';
  if (opt('--shot')) (await import('node:fs')).mkdirSync(opt('--shot'), { recursive: true });
  const { server, url } = await serve();
  const browser = process.env.BROWSER_WS ? await pw.chromium.connect(process.env.BROWSER_WS) : await pw.chromium.launch({ args: GPU_ARGS });
  let bad = 0;
  try {
    const context = await browser.newContext({ viewport: viewports[0] });
    const page = await context.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await installLegibilityHooks(page); await installOverlapHooks(page);
    await page.goto(url.replace('/components/', '/menu-layouts/') + '?review=home-v2&screen=home-v2&e2e=1');
    await page.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
    for (const vp of viewports) {
      await page.setViewportSize(vp); await page.waitForTimeout(300);
      for (const s of screens) {
        await showFixture(page, s); await page.waitForTimeout(80);
        const l = await lint(page), f = await frame(page), o = await overlap(page);
        const okL = ovOnly || argv.includes('--frame-only') || lintOff(s) || lintClean(l), okF = ovOnly || argv.includes('--lint-only') || frameClean(f), okO = overlapClean(o);
        if (!okL || !okF || !okO) bad++;
        if (opt('--shot')) { await page.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(900); await page.screenshot({ path: `${opt('--shot')}/${s}-${vp.width}x${vp.height}.png` }); }
        console.log(`${okL && okF && okO ? 'ok  ' : 'FAIL'} ${vp.width}x${vp.height} ${s} (${l.screen})${okL ? '' : ' lint ' + lintSummary(l)}${okF ? '' : ' frame ' + JSON.stringify({ outside: f.outside.slice(0, 4), overlaps: f.overlaps, widest: f.widest, frameWide: f.frameWide, half: f.half })}${okO ? '' : ' overlap ' + overlapSummary(o)}${ovLine(o)}`);
        if (!okO && argv.includes('--verbose')) console.log('     ', JSON.stringify(o.findings));
      }
    }
    await context.close();
    // IWER VR (Quest 3): enter through the native Home mode utility, then the same fixtures in the world frame.
    if (argv.includes('--vr')) {
      const xc = await browser.newContext({ viewport: { width: 1280, height: 800 } }), xp = await xc.newPage();
      xp.on('pageerror', e => errors.push(`vr: ${e.message}`));
      await installLegibilityHooks(xp); await installOverlapHooks(xp);
      await xp.addInitScript({ content: (await import('node:fs')).readFileSync(iwerPath, 'utf8') + `;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
      await xp.goto(url.replace('/components/', '/menu-layouts/') + '?review=home-v2&screen=home-v2&e2e=1');
      await xp.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
      await showFixture(xp, 'home'); await xp.evaluate(() => { window.__ml.state.input = 'vr'; window.__ml.nav.refresh(); });
      await xp.waitForFunction(() => window.__ml.menu.xr.available, null, { timeout: 15000 }).catch(() => {});
      let entered = false;
      for (let attempt = 0; attempt < 3 && !entered; attempt++) {
        await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {}); await xp.waitForTimeout(400);
        const t = await xp.evaluate(() => { const it = [...window.__ml.kit.items].find(i => i.alive && !i.removing && !i.hidden && i.key === 'v2-utility-mode'); const r = it && window.__ml.menu.hands.targetsOnScreen()[it.id]; return r && { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; });
        if (t) { await xp.mouse.click(t.x, t.y); await xp.mouse.move(-10, -10); }
        entered = await xp.waitForFunction(() => window.__ml.menu.xr.active, null, { timeout: 8000 }).then(() => true).catch(() => false);
      }
      // Same head pitch as shots.mjs VR captures (6° down), so the panels sit in the screenshot frame.
      if (entered) await xp.evaluate(() => { const p = -6 * Math.PI / 360; window.__xrDevice.quaternion.set(Math.sin(p), 0, 0, Math.cos(p)); });
      if (!entered) { bad++; console.log('FAIL vr: IWER session did not start'); }
      else for (const s of screens.filter(n => !/^(ob-camera|ob-framing|ob-vr|ob-choice)$/.test(n))) {
        await showFixture(xp, s); await xp.waitForTimeout(80);
        const o = await overlap(xp), okO = overlapClean(o);
        if (!okO) bad++;
        if (opt('--shot')) { await xp.waitForFunction(() => window.__ml.settled(), null, { timeout: 20000 }).catch(() => {}); await xp.waitForTimeout(900); for (let k = 0; k < 30; k++) { if ((await xp.screenshot({ path: `${opt('--shot')}/${s}-vr.png` })).length > 30000) break; await xp.waitForTimeout(80); } }
        console.log(`${okO ? 'ok  ' : 'FAIL'} vr ${s} (${o.screen})${okO ? '' : ' overlap ' + overlapSummary(o)}${ovLine(o)}`);
        if (!okO && argv.includes('--verbose')) console.log('     ', JSON.stringify(o.findings));
      }
      await xc.close();
    }
    if (errors.length) { bad++; console.log('page errors', errors.slice(0, 5)); }
  } finally { await browser.close(); server.close(); }
  process.exit(bad ? 1 : 0);
}
