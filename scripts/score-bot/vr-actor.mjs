// Score bot VR actor (test-only). page.evaluate entry points for a native IWER page
// (window.__xrDevice + window.__integration). It writes ONLY emulator controller and
// headset position/orientation; no product method, clock, score or judgement changes.
// The game's own judge decides every hit; readScoreBot() reports its real judgements.
//
// Install after VR calibration, before or during the countdown:
//   await page.evaluate(installScoreBot, { target: { grade: 'C', fever: 'lost' }, planSource: planOutcome.toString() });
// Geometry sources (Latest 2776dabd): xr-equipment-source.js (judge mapping, glove 0.06 m
// knuckle offset, saber root), web-gameplay equipment-pose-collision.js (swept contacts,
// rectangle z = (t - centre) * 0.006), session-coordinator.js xrPunchQualifies (>= 3 WU/s,
// straight -z, uppercut +y, hook inward), flow iwer-flow-actor.mjs (Flow sweep).
export function installScoreBot({ target, planSource, log = false }) {
  const planOutcome = new Function(`return (${planSource})`)();
  const x = window.__integration, device = window.__xrDevice;
  if (!x?.game?.graph || !device?.controllers) throw new Error('Native IWER page required');
  window.__scoreBot?.stop();
  const g = x.game;
  const PUNCH = ['straight_left', 'straight_right', 'hook_left', 'hook_right', 'uppercut_left', 'uppercut_right'];
  const CHECK = ['squat', 'weave_left', 'weave_right'];
  const DIRS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0], 'up-left': [-Math.SQRT1_2, Math.SQRT1_2], 'up-right': [Math.SQRT1_2, Math.SQRT1_2], 'down-left': [-Math.SQRT1_2, -Math.SQRT1_2], 'down-right': [Math.SQRT1_2, -Math.SQRT1_2] };
  const DIR_NAMES = ['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right'];
  const state = { target, plan: null, mode: null, stopped: false, ticks: 0, writes: 0, waiting: 'events', error: null, unsupported: {}, judgements: [], seen: new Set() };
  let events = null, hitIds = null, head0 = null;

  // Every judged target of the run, with its mode. Mix: the authored segments (each segment
  // keeps only its own mode's events). Otherwise: the configured stream.
  const collect = () => {
    const prepared = g.authoredTransitionsForContent?.();
    const list = [];
    const take = (content, from = -Infinity, to = Infinity) => {
      const mode = content?.selectedVariant?.mode;
      for (const raw of content?.resolvedEvents ?? []) {
        const e = { ...raw.authoredBeat, ...raw };
        if (!(e.centerTimestampMs >= from && e.centerTimestampMs < to)) continue;
        const judged = mode === 'flow' ? e.type === 'note' : PUNCH.includes(e.type) || e.type === 'guard' || CHECK.includes(e.type);
        if (judged) list.push({ ...e, mode });
      }
    };
    if (prepared?.segments?.length) for (const s of prepared.segments) take(s.content, s.startMs, s.endMs);
    else take(g.activeGameplayConfiguration);
    return list.sort((a, b) => a.centerTimestampMs - b.centerTimestampMs);
  };

  // Judge space (WU) -> reference space (m) for the current mode calibration.
  const toWorld = (c, jx, jy, jz) => {
    const r = (jx - 1.5) * c.cellMetres, f = c.hitPlaneDistanceM - jz * c.cellMetres, co = Math.cos(c.facingYawRad), sn = Math.sin(c.facingYawRad);
    return { x: c.bodyCentreM.x + r * co - f * sn, y: c.shoulderHeightM + (jy - 1) * c.cellMetres, z: c.bodyCentreM.z - r * sn - f * co };
  };
  const facing = c => [0, Math.sin(c.facingYawRad / 2), 0, Math.cos(c.facingYawRad / 2)];
  const forward = c => [-Math.sin(c.facingYawRad), 0, -Math.cos(c.facingYawRad)];
  const SABER_ROOT = (1 / (1 - (0.18 / 0.75) / 2)) * (0.18 / 0.75) / 2;
  const put = (hand, p, q) => { const ctl = device.controllers[hand]; ctl.position.set(p.x, p.y, p.z); ctl.quaternion.set(...q); state.writes++; };
  // Boxing: place the glove KNUCKLES (grip + 0.06 m forward) at judge (jx, jy, jz).
  const putGlove = (c, hand, jx, jy, jz) => { const p = toWorld(c, jx, jy, jz), f = forward(c); put(hand, { x: p.x - 0.06 * f[0], y: p.y, z: p.z - 0.06 * f[2] }, facing(c)); };
  // Flow: saber root on the hit plane (judge z 0), blade pointing forward (iwer-flow-actor).
  const putSaber = (c, hand, jx, jy) => { const p = toWorld(c, jx, jy, 0), f = forward(c); put(hand, { x: p.x - SABER_ROOT * f[0], y: p.y, z: p.z - SABER_ROOT * f[2] }, facing(c)); };
  // Rest low and wide of the grid (never a level T-pose, which pauses VR play).
  const rest = (c, hand, mode) => mode === 'flow' ? putSaber(c, hand, hand === 'left' ? -1.5 : 4.5, -0.6) : putGlove(c, hand, hand === 'left' ? -1.5 : 4.5, -0.6, 1.5);
  const note = msg => { state.unsupported[msg] = (state.unsupported[msg] ?? 0) + 1; };

  // Next event for this hand still in play (until 120 ms after its centre).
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

  const driveFlow = (c, hand, now) => {
    const e = nextFor(hand, now, 'flow');
    if (!e || !hitIds.has(e.eventId)) return rest(c, hand, 'flow');
    const list = events.filter(o => o.mode === 'flow' && o.type === 'note' && o.hand === hand);
    const i = list.indexOf(e), prev = list[i - 1], next = list[i + 1];
    const room = Math.min(prev ? e.centerTimestampMs - prev.centerTimestampMs : Infinity, next ? next.centerTimestampMs - e.centerTimestampMs : Infinity);
    const duration = Math.min(300, room * 0.8);
    if (duration < 80) { note('flow same-hand gap < 100 ms'); return rest(c, hand, 'flow'); }
    const d = DIRS[typeof e.direction === 'number' ? DIR_NAMES[e.direction] : e.direction] ?? DIRS.down; // dot: downward cut
    const t = Math.max(0, Math.min(1, (now - (e.centerTimestampMs - duration / 2)) / duration));
    const s = (t - 0.5) * 2.4;
    putSaber(c, hand, e.placement % 4 + d[0] * s, 2 - Math.floor(e.placement / 4) + d[1] * s);
  };

  const driveBoxing = (c, hand, now) => {
    const e = nextFor(hand, now, 'boxing');
    if (!e || !hitIds.has(e.eventId)) return rest(c, hand, 'boxing');
    const dt = now - e.centerTimestampMs; // ms relative to the target centre
    // Approach only in the last 350 ms; waiting in front of the grid could brush a planned miss.
    if (dt < -350) return rest(c, hand, 'boxing');
    // Target Y is the reach row (1.25 / 1 / 0.75) or the flattened shoulder height 1 when the
    // game applies height tuning; aim between so either judge geometry contains the glove.
    const rowY = cell => { const r = Math.floor(cell / 4); return r === 0 ? 1.125 : r === 2 ? 0.875 : 1; };
    if (e.type === 'guard') {
      const cell = hand === 'left' ? e.guardTarget.leftCell : e.guardTarget.rightCell;
      return putGlove(c, hand, cell % 4, rowY(cell), 0);
    }
    const cell = e.spatialTarget.targetCell, tx = cell % 4, ty = rowY(cell);
    // A 260 ms punch that crosses the target at its centre time at ~8 WU/s.
    const k = Math.max(-1, Math.min(1, dt / 130)), family = e.type.slice(0, e.type.indexOf('_')), side = e.type.endsWith('_left') ? 1 : -1;
    if (family === 'straight') return putGlove(c, hand, tx, ty, -1.0 * k);
    if (family === 'uppercut') return putGlove(c, hand, tx, ty + 1.0 * k, 0);
    return putGlove(c, hand, tx + side * 1.0 * k, ty, 0); // hook: inward (+x left hand, -x right hand)
  };

  // Headset (the VR "nose"): stand centred; dodge Flow walls; for Boxing squat/weave
  // checkpoints put the nose in a safe cell (planned hit) or a blocked one (planned miss).
  // nose cell: column floor(jx + 0.5), row floor(2.5 - jy) (xr-equipment-source.js).
  const inWall = (o, jx, jy) => { const gg = o.gameplayGeometry; return gg && jx >= gg.x - 0.5 && jx <= gg.x + gg.width - 0.5 && jy >= 2.5 - gg.y - gg.height && jy <= 2.5 - gg.y; };
  const driveHead = (c, now, mode) => {
    let jx = 1.5, jy = 1.2;
    const cp = mode === 'boxing' && events.find(o => o.mode === 'boxing' && CHECK.includes(o.type) && now >= o.centerTimestampMs - 400 && now <= o.centerTimestampMs + 250);
    if (cp?.checkpoint?.noseSafeCells) {
      const safe = cp.checkpoint.noseSafeCells, pool = hitIds.has(cp.eventId) ? safe : [...Array(12).keys()].filter(n => !safe.includes(n));
      const score = n => Math.abs(n % 4 - 1.5) + Math.abs(Math.floor(n / 4) - 1);
      const cell = pool.reduce((b, n) => score(n) < score(b) ? n : b, pool[0]);
      jx = cell % 4; jy = 2 - Math.floor(cell / 4) + 0.1;
    } else if (wallsByMode[mode]) {
      const walls = wallsByMode[mode].filter(o => now >= o.intervalStartTimestampMs - 300 && now <= o.intervalEndTimestampMs + 200);
      if (walls.length) {
        let best = null;
        for (let gx = -0.4; gx <= 3.4; gx += 0.2) for (let gy = 0.2; gy <= 2.3; gy += 0.15) {
          if (walls.some(o => inWall(o, gx, gy))) continue;
          const d = Math.hypot(gx - 1.5, gy - 1.2); if (!best || d < best.d) best = { gx, gy, d };
        }
        if (best) { jx = best.gx; jy = best.gy; } else note('no wall-free head position');
      }
    }
    const p = toWorld(c, jx, jy, 0), f = forward(c);
    device.position.set(p.x - c.hitPlaneDistanceM * f[0], p.y, p.z - c.hitPlaneDistanceM * f[2]);
    device.quaternion.set(...facing(c));
  };
  let wallsByMode = null;

  const tick = () => {
    if (state.stopped) return;
    state.ticks++;
    try {
      const snap = g.graph.gameplay.getSnapshot(), session = snap.session;
      if (!['countdown', 'playing'].includes(session?.state) || session.purpose !== 'play' || g.sessionInputKind !== 'xr') { state.waiting = `session ${session?.state}`; return; }
      const c = g.xrPresentation?.calibration;
      if (!c || !g.xrPresentation.playCalibrationId) { state.waiting = 'calibration'; return; }
      if (!events) {
        events = collect();
        if (!events.length) { events = null; state.waiting = 'events'; return; }
        const notes = events.map(e => ({ id: e.eventId, ms: e.centerTimestampMs }));
        state.plan = planOutcome(notes, target);
        hitIds = new Set(state.plan.hit);
        state.plan = { ...state.plan, hit: undefined, miss: undefined, total: notes.length, modes: events.reduce((m, e) => (m[`${e.mode}:${e.type}`] = (m[`${e.mode}:${e.type}`] ?? 0) + 1, m), {}) };
        head0 = { x: device.position.x, y: device.position.y, z: device.position.z };
        wallsByMode = { flow: [], boxing: [] };
        const prep = g.authoredTransitionsForContent?.();
        const streams = prep?.segments?.length ? prep.segments.map(sg => sg.content) : [g.activeGameplayConfiguration];
        for (const st of streams) for (const raw of st?.resolvedEvents ?? []) { const e = { ...raw.authoredBeat, ...raw }; if (e.type === 'obstacle' && e.gameplayGeometry) wallsByMode[st.selectedVariant.mode].push(e); }
      }
      for (const j of snap.judgements ?? []) if (!j.shadow && !state.seen.has(j.eventId)) {
        state.seen.add(j.eventId);
        state.judgements.push([j.eventId, j.result, hitIds.has(j.eventId) ? 'hit' : 'miss', Math.round(j.committedTimelinePositionMs)]);
      }
      const clock = g.graph.audio.getClockSnapshot();
      const now = clock.playing && Number.isFinite(clock.positionSeconds) ? clock.positionSeconds * 1000 : Number(session.timelinePositionMs ?? 0);
      const mode = snap.selectedVariant?.mode ?? events[0].mode;
      state.mode = mode;
      for (const hand of ['left', 'right']) (mode === 'flow' ? driveFlow : driveBoxing)(c, hand, now);
      driveHead(c, now, mode);
      state.waiting = null;
    } catch (err) { state.error = String(err?.stack ?? err).slice(0, 400); }
  };
  const timer = setInterval(tick, 8);
  const read = () => {
    const planned = state.judgements.reduce((m, [, result, want]) => { const k = `${want}->${result}`; m[k] = (m[k] ?? 0) + 1; return m; }, {});
    return JSON.parse(JSON.stringify({ target: state.target, plan: state.plan, mode: state.mode, waiting: state.waiting, error: state.error, ticks: state.ticks, writes: state.writes, unsupported: state.unsupported, judged: state.judgements.length, planned, head0, ...(log ? { judgements: state.judgements } : {}) }));
  };
  const stop = () => { state.stopped = true; clearInterval(timer); return read(); };
  window.__scoreBot = { stop, read };
  return read();
}

export function readScoreBot() { return window.__scoreBot?.read() ?? null; }
export function stopScoreBot() { return window.__scoreBot?.stop() ?? null; }
