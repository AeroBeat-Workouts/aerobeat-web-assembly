// Standalone page.evaluate entry points for the EXISTING native IWER page.
// Install after real calibration; stop before another pose-driving helper runs.
// Only emulator controller position/quaternion are written. No product methods,
// clock, readiness, rating, content, evidence, buttons, headset or source IDs change.
// Source: xr-equipment-source.js:88-131; gameplay flow-collider-collision.js:178;
// native Flow contact scores great, but readStats reports ACTUAL judgements only.
export function installIwerFlowActor({ intent = 'good' } = {}) {
  if (!['good', 'poor'].includes(intent)) throw new Error('Expected good or poor intent');
  const x = window.__integration, device = window.__xrDevice;
  if (!x?.game?.graph || !device?.controllers) throw new Error('Existing native IWER page required');
  window.__iwerFlowActor?.stop();
  const g = x.game;
  const dirs = [[0, 1], [0, -1], [-1, 0], [1, 0], [-Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, Math.SQRT1_2], [-Math.SQRT1_2, -Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]];
  const names = ['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right'];
  const rows = new Map(), observed = new Map();
  let stopped = false, writes = 0, ticks = 0, waiting = 'playing', error = null;
  const readStats = () => JSON.parse(JSON.stringify({ intent, stopped, ticks, writes, waiting, error, rows: [...rows.values()] }));
  const tick = () => {
    if (stopped) return;
    ticks++;
    try {
      const snap = g.graph.gameplay.getSnapshot(), session = snap.session;
      const c = g.xrPresentation?.calibration;
      if (session?.state !== 'playing' || session.purpose !== 'play' || g.sessionInputKind !== 'xr') { waiting = 'native XR Play'; return; }
      if (!x.state?.run || !x.menu.app.xr.active || !g.xrPresentation?.playCalibrationId || !c) { waiting = 'live run/calibration'; return; }
      if (![c.cellMetres, c.shoulderHeightM, c.facingYawRad, c.hitPlaneDistanceM, c.bodyCentreM?.x, c.bodyCentreM?.z].every(Number.isFinite) || c.cellMetres <= 0) { waiting = 'finite native calibration'; return; }
      const config = g.activeGameplayConfiguration;
      if (!config?.resolvedEvents || config.selectedVariant?.rulesetId !== 'flow_colliders_v1') { waiting = 'ordinary Flow collider ruleset'; return; }
      const clock = g.graph.audio.getClockSnapshot();
      if (!clock.playing || !Number.isFinite(clock.positionSeconds)) { waiting = 'native audio clock'; return; }
      const now = clock.positionSeconds * 1000;
      const key = `${g.sessionGeneration}|${x.state.run.position}|${x.state.run.map?.id}`;
      let row = rows.get(key);
      if (!row) {
        row = { key, map: x.state.run.map?.id ?? null, calibrationId: g.xrPresentation.playCalibrationId, firstSongMs: now, lastSongMs: now, variants: [], attempted: [], unsupported: {}, judgements: [] };
        rows.set(key, row);
        observed.set(key, { judgements: new Set(), attempted: new Set() });
      }
      const seen = observed.get(key);
      row.lastSongMs = now;
      if (!row.variants.includes(config.selectedVariant.variantId)) row.variants.push(config.selectedVariant.variantId);
      // Plain v3 content wraps note geometry in authoredBeat. Preserve runtime
      // overrides (including mirror/accessibility), identity and resolved time.
      const all = config.resolvedEvents.map(e => e.schema === 'aerobeat/resolved_content_event' && e.version === 3 && !e.type
        ? { ...e.authoredBeat, ...e } : e);
      const unsupported = {};
      for (const e of all) {
        const reason = e.type !== 'note' ? e.type : !['left', 'right'].includes(e.hand) || !Number.isInteger(e.placement) || e.placement < 0 || e.placement > 11 ? 'malformed-note' : null;
        if (reason) unsupported[reason] = (unsupported[reason] ?? 0) + 1;
      }
      row.unsupported = unsupported;
      for (const j of snap.judgements ?? []) if (!j.shadow && !seen.judgements.has(j.eventId)) {
        seen.judgements.add(j.eventId);
        row.judgements.push({ eventId: j.eventId, result: j.result, tier: j.tier ?? null, songMs: j.committedTimelinePositionMs });
      }
      const modifiers = config.selectedVariant.modifierIds ?? [];
      const active = modifiers.includes('one_handed_left') ? ['left'] : modifiers.includes('one_handed_right') ? ['right'] : ['left', 'right'];
      const co = Math.cos(c.facingYawRad), sn = Math.sin(c.facingYawRad);
      const put = (hand, judgeX, judgeY) => {
        const controller = device.controllers[hand];
        if (!controller?.position?.set || !controller.quaternion?.set) throw new Error(`Missing native ${hand} controller`);
        const r = (judgeX - 1.5) * c.cellMetres;
        // Yaw-only saber points along reference -forward; native saber root is
        // 0.13636m BEHIND grip. Cancel that offset so its judge root is Z=0.
        // Exact native constant: (1/(1-(.18/.75)/2)) * (.18/.75)/2.
        const rootBehindGripM = (1 / (1 - (0.18 / 0.75) / 2)) * (0.18 / 0.75) / 2;
        const f = c.hitPlaneDistanceM + rootBehindGripM;
        controller.position.set(c.bodyCentreM.x + r * co - f * sn,
          c.shoulderHeightM + (judgeY - 1) * c.cellMetres,
          c.bodyCentreM.z - r * sn - f * co);
        controller.quaternion.set(0, Math.sin(c.facingYawRad / 2), 0, Math.cos(c.facingYawRad / 2));
        writes++;
      };
      for (const hand of active) {
        // Poor remains real tracked input, outside every ordinary 4x3 target.
        // No artificial tracking loss or pause, no head/body repositioning.
        if (intent === 'poor') { put(hand, hand === 'left' ? -2 : 5, 1); continue; }
        const list = all.filter(e => e.type === 'note' && e.hand === hand && Number.isInteger(e.placement) && e.placement >= 0 && e.placement < 12).sort((a, b) => a.centerTimestampMs - b.centerTimestampMs);
        const i = list.findIndex(e => e.centerTimestampMs + 100 >= now);
        const e = list[i];
        if (!e) { put(hand, hand === 'left' ? -2 : 5, 1); continue; }
        const chord = list.filter(other => other.centerTimestampMs === e.centerTimestampMs);
        const direction = dirs[typeof e.direction === 'number' ? e.direction : names.indexOf(e.direction)];
        if (chord.some(other => other.placement !== e.placement || other.direction !== e.direction) || e.direction !== undefined && e.direction !== 8 && !direction) {
          row.unsupported['same-hand-chord-or-direction'] = (row.unsupported['same-hand-chord-or-direction'] ?? 0) + 1;
          put(hand, hand === 'left' ? -2 : 5, 1); continue;
        }
        const d = direction ?? dirs[1]; // directionless native dot: downward swing
        const previous = list.slice(0, i).reverse().find(other => other.centerTimestampMs < e.centerTimestampMs);
        const next = list.slice(i + 1).find(other => other.centerTimestampMs > e.centerTimestampMs);
        const room = Math.min(previous ? e.centerTimestampMs - previous.centerTimestampMs : Infinity, next ? next.centerTimestampMs - e.centerTimestampMs : Infinity);
        const duration = Math.min(300, room * 0.8);
        if (duration < 80) {
          row.unsupported['same-hand-gap-under-100ms'] = (row.unsupported['same-hand-gap-under-100ms'] ?? 0) + 1;
          put(hand, hand === 'left' ? -2 : 5, 1); continue;
        }
        // Approach with authored-direction movement; native samples, not a hit
        // call. A missed CPU/frame deadline remains a real miss in readStats.
        const progress = Math.max(0, Math.min(1, (now - (e.centerTimestampMs - duration / 2)) / duration));
        const sweep = (progress - 0.5) * 2.4;
        put(hand, e.placement % 4 + d[0] * sweep, 2 - Math.floor(e.placement / 4) + d[1] * sweep);
        if (now >= e.centerTimestampMs - duration / 2 && !seen.attempted.has(e.eventId)) { seen.attempted.add(e.eventId); row.attempted.push(e.eventId); }
      }
      waiting = null;
    } catch (e) { error = String(e); }
  };
  const timer = setInterval(tick, 10);
  const stop = () => { stopped = true; clearInterval(timer); return readStats(); };
  window.__iwerFlowActor = { stop, readStats };
  return readStats();
}

export function stopIwerFlowActor() { return window.__iwerFlowActor?.stop() ?? null; }
export function readIwerFlowActorStats() { return window.__iwerFlowActor?.readStats() ?? null; }
