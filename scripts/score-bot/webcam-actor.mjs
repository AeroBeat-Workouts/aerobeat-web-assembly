// Score bot webcam actor (test-only). Flat/webcam play reads poses from MediaPipe in a
// worker (web-vendor-mediapipe mediapipe-worker.js importScripts vision_bundle.js). The test
// serves FAKE_VISION_BUNDLE for `**/assets/mediapipe/vision_bundle.js`. The fake
// PoseLandmarker returns the pose the page posts on BroadcastChannel('aerobeat-score-bot').
// Everything after it is the real product: CV service, T-pose calibration, grid mapping, judge.
//
//   await context.route('**/assets/mediapipe/vision_bundle.js', r => r.fulfill({ contentType: 'text/javascript', body: FAKE_VISION_BUNDLE }));
//   await page.addInitScript(installWebcamPoseSource);           // T-pose until the bot takes over
//   ... after webcam calibration, before Start: page.evaluate(installWebcamScoreBot, { target, planSource })
//
// Mapping (Latest 2776dabd, web-input body-grid-service.js calibratedGeometry):
// athlete x = 1 - raw x; grid width W = |wrist x span| of the T-pose; height H = W*aspect*3/4;
// bounds centred on the wrist midpoint and shoulder line. Anchor (u, v) in 0..1 grid space ->
// judge (4u - 0.5, 2.5 - 3v), so placement p sits at u = (p%4 + .5)/4, v = (floor(p/4) + .5)/3.
export const FAKE_VISION_BUNDLE = `
(() => {
  let pose = null;
  const ch = new BroadcastChannel('aerobeat-score-bot');
  ch.onmessage = e => { pose = e.data; };
  const toList = p => { const out = []; for (let i = 0; i < 33; i++) { const q = p && p[i]; out.push(q ? { x: q[0], y: q[1], z: 0, visibility: q[2] ?? 0.99, presence: 0.99 } : { x: 0.5, y: 0.5, z: 0, visibility: 0, presence: 0 }); } return out; };
  self.Vision = {
    FilesetResolver: { forVisionTasks: async root => ({ wasmLoaderPath: root.replace(/\\/$/, '') + '/vision_wasm_internal.js', wasmBinaryPath: root.replace(/\\/$/, '') + '/vision_wasm_internal.wasm' }) },
    PoseLandmarker: { createFromOptions: async () => ({ detectForVideo: () => ({ landmarks: pose ? [toList(pose)] : [], worldLandmarks: [] }), close() {} }) }
  };
})();`;

// Page side: a T-pose until the bot publishes poses. Landmark indexes are MediaPipe's:
// 0 nose, 11/12 shoulders, 13/14 elbows, 15/16 wrists, 23/24 hips, 25/26 knees, 27/28 ankles.
// Raw image coordinates: the athlete's LEFT side is at HIGH raw x (mirrored preview).
export function installWebcamPoseSource() {
  const ch = new BroadcastChannel('aerobeat-score-bot');
  const T = { 0: [0.5, 0.3], 11: [0.58, 0.4], 12: [0.42, 0.4], 13: [0.68, 0.4], 14: [0.32, 0.4], 15: [0.78, 0.4], 16: [0.22, 0.4], 23: [0.55, 0.65], 24: [0.45, 0.65], 25: [0.55, 0.8], 26: [0.45, 0.8], 27: [0.55, 0.95], 28: [0.45, 0.95] };
  window.__scoreBotPose = { tpose: T, current: T };
  setInterval(() => ch.postMessage(window.__scoreBotPose.current), 16);
}

export function installWebcamScoreBot({ target, planSource, log = false }) {
  const planOutcome = new Function(`return (${planSource})`)();
  const x = window.__integration, g = x?.game, src = window.__scoreBotPose;
  if (!g?.graph || !src) throw new Error('Webcam page with installWebcamPoseSource required');
  window.__scoreBot?.stop();
  const PUNCH = ['straight_left', 'straight_right', 'hook_left', 'hook_right', 'uppercut_left', 'uppercut_right'];
  const CHECK = ['squat', 'weave_left', 'weave_right'];
  const DIRS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0], 'up-left': [-Math.SQRT1_2, Math.SQRT1_2], 'up-right': [Math.SQRT1_2, Math.SQRT1_2], 'down-left': [-Math.SQRT1_2, -Math.SQRT1_2], 'down-right': [Math.SQRT1_2, -Math.SQRT1_2] };
  const DIR_NAMES = ['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right'];
  const state = { target, plan: null, mode: null, stopped: false, ticks: 0, waiting: 'events', error: null, unsupported: {}, judgements: [], seen: new Set() };
  let events = null, hitIds = null, bounds = null, walls = null;
  const collect = () => {
    const prepared = g.authoredTransitionsForContent?.(), list = [], wl = [];
    const take = (content, from = -Infinity, to = Infinity) => {
      const mode = content?.selectedVariant?.mode;
      for (const raw of content?.resolvedEvents ?? []) {
        const e = { ...raw.authoredBeat, ...raw };
        if (!(e.centerTimestampMs >= from && e.centerTimestampMs < to)) continue;
        if (e.type === 'obstacle' && e.gameplayGeometry) wl.push(e);
        if (mode === 'flow' ? e.type === 'note' : PUNCH.includes(e.type) || e.type === 'guard' || CHECK.includes(e.type)) list.push({ ...e, mode });
      }
    };
    if (prepared?.segments?.length) for (const s of prepared.segments) take(s.content, s.startMs, s.endMs);
    else take(g.activeGameplayConfiguration);
    walls = wl;
    return list.sort((a, b) => a.centerTimestampMs - b.centerTimestampMs);
  };
  // judge (jx, jy) -> raw image point via the calibration bounds (inverse of the product mapping).
  const raw = (jx, jy) => { const u = (jx + 0.5) / 4, v = (2.5 - jy) / 3; const ax = bounds.left + u * (bounds.right - bounds.left), ay = bounds.top + v * (bounds.bottom - bounds.top); return [1 - ax, ay]; };
  const note = m => { state.unsupported[m] = (state.unsupported[m] ?? 0) + 1; };
  const mine = (e, hand) => e.type === 'note' ? e.hand === hand : e.type === 'guard' ? true : PUNCH.includes(e.type) ? e.type.endsWith(`_${hand}`) : false;
  // The event this hand works on: the first still in play. A planned hit is released 30 ms
  // after its centre (instead of 120) when a planned MISS for the same hand is close behind,
  // so the follow-through never lands in that miss's timing window.
  const nextFor = (hand, now, mode) => {
    const list = events.filter(e => e.mode === mode && mine(e, hand));
    for (let i = 0; i < list.length; i++) {
      const e = list[i], after = list.slice(i + 1).find(o => o.centerTimestampMs > e.centerTimestampMs);
      const close = after && !hitIds.has(after.eventId) && after.centerTimestampMs - e.centerTimestampMs < 450;
      if (e.centerTimestampMs + (close ? 30 : 120) >= now) {
        // Rest (do not approach) while a planned miss of this hand is inside its window.
        const missNow = list.find(o => !hitIds.has(o.eventId) && Math.abs(o.centerTimestampMs - now) <= 200 && o !== e);
        return missNow && hitIds.has(e.eventId) && e.centerTimestampMs - now > 60 ? null : e;
      }
    }
    return null;
  };
  // Arms bent (elbow below the shoulder line) so play never reads as a pause T-pose.
  const REST = { left: [-0.9, 0.2], right: [3.9, 0.2] };
  const wristFor = (hand, now, mode) => {
    const e = nextFor(hand, now, mode);
    if (!e || !hitIds.has(e.eventId)) return REST[hand];
    if (mode === 'flow') {
      const list = events.filter(o => o.mode === 'flow' && o.type === 'note' && o.hand === hand), i = list.indexOf(e), prev = list[i - 1], next = list[i + 1];
      const room = Math.min(prev ? e.centerTimestampMs - prev.centerTimestampMs : Infinity, next ? next.centerTimestampMs - e.centerTimestampMs : Infinity);
      // Webcam samples at ~15 fps: a slower 450 ms cut gives the judge ~6 frames per note.
      const duration = Math.min(450, room * 0.8);
      if (duration < 80) { note('flow same-hand gap < 100 ms'); return REST[hand]; }
      const d = DIRS[typeof e.direction === 'number' ? DIR_NAMES[e.direction] : e.direction] ?? DIRS.down;
      const t = Math.max(0, Math.min(1, (now - (e.centerTimestampMs - duration / 2)) / duration)), s = (t - 0.5) * 2.4;
      // Same-column chords: keep each wrist on its own side of the cell so the two landmarks never
      // coincide (a coincident pair is not a realistic pose and the tracker drops it).
      const twin = events.some(o => o !== e && o.mode === 'flow' && o.type === 'note' && o.centerTimestampMs === e.centerTimestampMs && o.placement % 4 === e.placement % 4);
      return [e.placement % 4 + d[0] * s + (twin ? (hand === 'left' ? -0.2 : 0.2) : 0), 2 - Math.floor(e.placement / 4) + d[1] * s];
    }
    const rowY = cell => { const r = Math.floor(cell / 4); return r === 0 ? 1.125 : r === 2 ? 0.875 : 1; };
    if (e.type === 'guard') { const cell = hand === 'left' ? e.guardTarget.leftCell : e.guardTarget.rightCell; return [cell % 4, rowY(cell)]; }
    if (now - e.centerTimestampMs < -350) return REST[hand];
    const cell = e.spatialTarget.targetCell, tx = cell % 4, ty = rowY(cell), k = Math.max(-1, Math.min(1, (now - e.centerTimestampMs) / 130));
    const family = e.type.slice(0, e.type.indexOf('_')), side = e.type.endsWith('_left') ? 1 : -1;
    if (family === 'uppercut') return [tx, ty + 0.9 * k];
    if (family === 'hook') return [tx + side * 0.9 * k, ty];
    return [tx, ty]; // straight: overlap only on webcam
  };
  const headFor = (now, mode) => {
    let jx = 1.5, jy = 1.6;
    const cp = mode === 'boxing' && events.find(o => o.mode === 'boxing' && CHECK.includes(o.type) && now >= o.centerTimestampMs - 400 && now <= o.centerTimestampMs + 250);
    if (cp?.checkpoint?.noseSafeCells) {
      const safe = cp.checkpoint.noseSafeCells, pool = hitIds.has(cp.eventId) ? safe : [...Array(12).keys()].filter(n => !safe.includes(n));
      const score = n => Math.abs(n % 4 - 1.5) + Math.abs(Math.floor(n / 4) - 1), cell = pool.reduce((b, n) => score(n) < score(b) ? n : b, pool[0]);
      return [cell % 4, 2 - Math.floor(cell / 4) + 0.1];
    }
    const active = walls.filter(o => now >= o.intervalStartTimestampMs - 300 && now <= o.intervalEndTimestampMs + 200);
    if (active.length) {
      const inWall = (o, a, b) => { const q = o.gameplayGeometry; return a >= q.x - 0.5 && a <= q.x + q.width - 0.5 && b >= 2.5 - q.y - q.height && b <= 2.5 - q.y; };
      let best = null;
      for (let a = -0.4; a <= 3.4; a += 0.2) for (let b = 0.2; b <= 2.3; b += 0.15) { if (active.some(o => inWall(o, a, b))) continue; const d = Math.hypot(a - 1.5, b - 1.6); if (!best || d < best.d) best = { a, b, d }; }
      if (best) { jx = best.a; jy = best.b; }
    }
    return [jx, jy];
  };
  const tick = () => {
    if (state.stopped) return;
    state.ticks++;
    try {
      const snap = g.graph.gameplay.getSnapshot(), session = snap.session;
      if (!['countdown', 'playing'].includes(session?.state) || session.purpose !== 'play') { state.waiting = `session ${session?.state}`; return; }
      if (!events) {
        const model = g.graph.input.getCalibrationModel(); bounds = model.bounds;
        if (!bounds) { state.waiting = 'calibration bounds'; return; }
        events = collect();
        if (!events.length) { events = null; state.waiting = 'events'; return; }
        const p = planOutcome(events.map(e => ({ id: e.eventId, ms: e.centerTimestampMs })), target);
        hitIds = new Set(p.hit);
        state.plan = { ...p, hit: undefined, miss: undefined, total: events.length };
      }
      for (const j of snap.judgements ?? []) if (!j.shadow && !state.seen.has(j.eventId)) { state.seen.add(j.eventId); state.judgements.push([j.eventId, j.result, hitIds.has(j.eventId) ? 'hit' : 'miss', Math.round(j.committedTimelinePositionMs)]); }
      const clock = g.graph.audio.getClockSnapshot(), now = clock.playing ? clock.positionSeconds * 1000 : Number(session.timelinePositionMs ?? 0);
      const mode = snap.selectedVariant?.mode ?? events[0].mode; state.mode = mode;
      const [lw, rw, hd] = [wristFor('left', now, mode), wristFor('right', now, mode), headFor(now, mode)];
      const L = raw(...lw), R = raw(...rw), N = raw(...hd), shY = raw(0, 1)[1];
      // Shoulders follow the head; elbows halfway; hips/knees/ankles stay visible below.
      const sx = N[0], half = Math.abs(src.tpose[11][0] - src.tpose[12][0]) / 2;
      const LS = [sx + half, N[1] + 0.1], RS = [sx - half, N[1] + 0.1];
      src.current = { 0: N, 11: LS, 12: RS, 13: [(LS[0] + L[0]) / 2, Math.max(LS[1], L[1]) + 0.06], 14: [(RS[0] + R[0]) / 2, Math.max(RS[1], R[1]) + 0.06], 15: L, 16: R,
        23: [sx + 0.05, 0.65], 24: [sx - 0.05, 0.65], 25: [sx + 0.05, 0.8], 26: [sx - 0.05, 0.8], 27: [sx + 0.05, 0.95], 28: [sx - 0.05, 0.95] };
      void shY;
      state.waiting = null;
    } catch (err) { state.error = String(err?.stack ?? err).slice(0, 400); }
  };
  const timer = setInterval(tick, 8);
  const read = () => {
    const planned = state.judgements.reduce((m, [, result, want]) => { const k = `${want}->${result}`; m[k] = (m[k] ?? 0) + 1; return m; }, {});
    return JSON.parse(JSON.stringify({ target: state.target, plan: state.plan, mode: state.mode, waiting: state.waiting, error: state.error, ticks: state.ticks, unsupported: state.unsupported, judged: state.judgements.length, planned, bounds, ...(log ? { judgements: state.judgements } : {}) }));
  };
  const stop = () => { state.stopped = true; clearInterval(timer); src.current = src.tpose; return read(); };
  window.__scoreBot = { stop, read };
  return read();
}
