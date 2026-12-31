// Opt-in real-product scenario inputs. No browser/fixture creation on import.
// --feature-proof defaults to knees,mixed; modifier cases explicitly exercise
// native Preview controls on the same fixed Hard Flow daily chart.
// Includes mirror/speed and one-handed-left/right/seated; unimplemented rows stay pending.
export function featureProofConfig(readFlag, { account, mode, daily, width, returning }) {
  const value = readFlag('feature-proof');
  if (value === undefined) return null;
  const scenarios = value === true ? ['knees', 'mixed'] : String(value).split(',');
  if (!scenarios.length || new Set(scenarios).size !== scenarios.length || scenarios.some(s => !['knees', 'mixed', 'mirror', 'speed', 'mirror-speed', 'one-handed-left', 'one-handed-right', 'seated', 'knee-lock', 'preview-views'].includes(s))) throw new Error('--feature-proof supports knees,mixed,mirror,speed,mirror-speed,one-handed-left,one-handed-right,seated,knee-lock,preview-views; other rows remain pending inventory');
  const kneeLock = scenarios.length === 1 && scenarios[0] === 'knee-lock';
  const previewViews = scenarios.length === 1 && scenarios[0] === 'preview-views';
  if ((kneeLock ? !['guest', 'free'].includes(account?.kind) : account?.kind !== 'admin-on' || scenarios.includes('knee-lock')) || mode !== 'vr' || !daily || width || (returning && !previewViews) || (scenarios.includes('preview-views') && !previewViews)) throw new Error('--feature-proof requires cleared admin-on VR today-daily, or knee-lock alone with genuine guest/free; preview-views runs returning admin alone');
  const timeoutMs = Number(readFlag('feature-proof-timeout-ms') ?? 600000);
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 10000 || timeoutMs > 900000) throw new Error('Invalid feature-proof timeout (10000..900000ms)');
  return { scenarios, timeoutMs };
}

// Preview owns uncommitted choices. Read its actual row draw closures, not Root's
// previous applied workout. toggle() draws its radius12 knob at w-35 ON/w-59 OFF;
// unknown/missing geometry remains null. Scratch replay never redraws product ink.
export function readPreviewFeatureIntent() {
  const x = window.__integration, items = [...(x.round5.kit?.items ?? [])].filter(p => p.alive && !p.removing);
  const draw = key => {
    const p = items.find(p => p.key === key), drawnText = [], knobs = [];
    if (p?.draw && p.canvas) {
      const scratch = document.createElement('canvas'); scratch.width = p.canvas.width; scratch.height = p.canvas.height;
      const context = scratch.getContext('2d'), h = p.h ?? p.w;
      const observer = new Proxy(context, { get(target, key) {
        if (key === 'fillText') return (...args) => { drawnText.push(String(args[0])); return target.fillText(...args); };
        if (key === 'arc') return (...args) => { if (args[2] === 12 && Math.abs(args[1] - h / 2) < .01) knobs.push(args[0]); return target.arc(...args); };
        const value = Reflect.get(target, key, target); return typeof value === 'function' ? value.bind(target) : value;
      }, set(target, key, value) { return Reflect.set(target, key, value, target); } });
      p.draw(observer, p.w, h, p);
    }
    const knob = knobs.length === 1 ? knobs[0] : null;
    return { key, on: knob === null ? null : Math.abs(knob - (p.w - 35)) < .01 ? true : Math.abs(knob - (p.w - 59)) < .01 ? false : null, drawnText };
  };
  const rows = ['lane90', 'lane360', 'obstacles', 'nobombs', 'onehanded', 'seated', 'knees', 'mirror', 'speed'].map(key => draw(`preview-mod-${key}`));
  const row = key => rows.find(p => p.key === `preview-mod-${key}`), hand = row('onehanded'), speed = row('speed');
  const modeLabel = draw('preview-playlist').drawnText.at(-1)?.match(/^(Flow|Boxing|Mixed)(?: ·|$)/u)?.[1];
  const speedLabel = speed.drawnText.find(t => /^(?:0\.75|1|1\.25)×$/u.test(t));
  return { mode: modeLabel?.toLowerCase() ?? null, lane: row('lane90').on === null || row('lane360').on === null ? null
      : row('lane90').on ? '90' : row('lane360').on ? '360' : 'off', knees: row('knees').on,
    modifiers: { noObstacles: row('obstacles').on === null ? null : !row('obstacles').on, noBombs: row('nobombs').on,
      oneHanded: hand.on === false ? null : hand.on && hand.drawnText.includes('Left hand') ? 'left' : hand.on && hand.drawnText.includes('Right hand') ? 'right' : undefined,
      seated: row('seated').on, mirror: row('mirror').on, speed: speedLabel ? Number(speedLabel.slice(0, -1)) : null },
    fixed: x.round5.difficulty, rows };
}

// Context-level (not page-only): includes requests from workers and survives
// returning navigation. Observe before the first page exists; never call frame().
export function observeFeatureMediaPipeRequests(context) {
  const observation = { count: 0, requests: [], truncated: false };
  context.on('request', request => {
    let url;
    try {
      const parsed = new URL(request.url());
      if (!['https:', 'http:'].includes(parsed.protocol)) return;
      url = parsed.origin + parsed.pathname;
    } catch { return; }
    if (!/mediapipe|tasks-vision|vision[-_]bundle|vision_wasm|pose[-_]landmarker|odml\.pa\.googleapis\.com/iu.test(url)) return;
    observation.count++;
    if (observation.requests.length >= 100) { observation.truncated = true; return; }
    url = url.replace(/\b[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}\b/gu, '[redacted-token]').slice(0, 512);
    observation.requests.push({ url, resourceType: request.resourceType() });
  });
  return observation;
}

// Read-only native surface observation, serialized into the existing page.
// Labels come from the real row draw closure, not nonexistent part.label fields.
// The ACTUAL row canvas (including the kit's locked crown) is captured separately;
// scratch-canvas label replay is not a visual acceptance result.
export function readKneeLockFeature() {
  const x = window.__integration, g = x.game, a = x.auth.athlete;
  const rows = [...(x.round5.kit?.items ?? [])].filter(p => !p.removing && p.key.startsWith('preview-mod-'));
  const p = rows.find(p => p.key === 'preview-mod-knees');
  const drawnText = [];
  if (p?.draw && p.canvas) {
    const scratch = document.createElement('canvas');
    scratch.width = p.canvas.width; scratch.height = p.canvas.height;
    const context = scratch.getContext('2d');
    const observer = new Proxy(context, { get(target, key) {
      if (key === 'fillText') return (...args) => { drawnText.push(String(args[0])); return target.fillText(...args); };
      const value = Reflect.get(target, key, target); return typeof value === 'function' ? value.bind(target) : value;
    }, set(target, key, value) { return Reflect.set(target, key, value, target); } });
    p.draw(observer, p.w, p.h ?? p.w, p);
  }
  return { identity: { signedIn: x.auth.signedIn, tier: a?.tier ?? null, appliedTier: x.state.athleteTier,
      roles: a?.roles ?? [], devMode: a?.devMode === true, ageRequired: Boolean(a?.ageRequired) },
    route: x.round5.route, knees: g.desiredGameSetup.kneeStrikesEnabled,
    modifiers: g.getWorkoutModifiersSnapshot(), ruleset: g.lastGameplayRulesetId,
    run: x.state.run ? { recipe: x.state.run.recipe, recipeFrozen: Object.isFrozen(x.state.run.recipe),
      axesFrozen: Object.isFrozen(x.state.run.recipe?.musicalVariants) } : null,
    row: p ? { key: p.key, id: p.id, index: rows.indexOf(p) + 1, count: rows.length,
      alive: p.alive, hidden: Boolean(p.hidden), removing: Boolean(p.removing), show: p.show, want: p.want,
      disabled: Boolean(p.disabled), locked: Boolean(p.locked), greyed: Boolean(p.greyed),
      live: p.target?.live ?? null, blocked: p.target?.blocked ?? null,
      drawnText, canvasWidth: p.canvas?.width ?? null, canvasHeight: p.canvas?.height ?? null,
      canvasPng: p.canvas?.toDataURL('image/png') ?? null } : null };
}

// Actual custom plates have draw/canvas, not public label/loading properties.
// Keep references only in the test observer; never write product state.
export function readPreviewViewsFeature() {
  const x = window.__integration, kit = x.round5.kit, items = [...(kit?.items ?? [])];
  const p = items.find(p => p.key === 'preview-workout-cta' && p.alive && !p.removing);
  const playlist = x.content.playlistOfTheDay;
  const baseline = window.__previewViewsIdentity ??= { kit, cta: p, playlist, playlistId: x.round5.playlistId };
  const surface = part => {
    if (!part) return null;
    const drawnText = [];
    if (part.draw && part.canvas) {
      const scratch = document.createElement('canvas'); scratch.width = part.canvas.width; scratch.height = part.canvas.height;
      const context = scratch.getContext('2d');
      const observer = new Proxy(context, { get(target, key) {
        if (key === 'fillText') return (...args) => { drawnText.push(String(args[0])); return target.fillText(...args); };
        const value = Reflect.get(target, key, target); return typeof value === 'function' ? value.bind(target) : value;
      }, set(target, key, value) { return Reflect.set(target, key, value, target); } });
      part.draw(observer, part.w, part.h ?? part.w, part);
    }
    return { id: part.id, key: part.key, alive: part.alive, hidden: Boolean(part.hidden), disabled: Boolean(part.disabled),
      locked: Boolean(part.locked), show: part.show, want: part.want, live: part.target?.live ?? null,
      blocked: part.target?.blocked ?? null, drawnText, canvasPng: part.canvas?.toDataURL('image/png') ?? null };
  };
  const g = x.game, c = g.graph.content.getSnapshot(), s = g.graph.gameplay.getSnapshot(), run = x.state.run;
  return { route: x.round5.route, mode: x.state.mode, playlistId: x.round5.playlistId,
    sameKit: kit === baseline.kit, sameCta: p === baseline.cta, samePlaylist: playlist === baseline.playlist && x.round5.playlistId === baseline.playlistId,
    identity: { signedIn: x.auth.signedIn, tier: x.auth.athlete?.tier ?? null, appliedTier: x.state.athleteTier },
    cta: surface(p), playlist: surface(items.find(p => p.key === 'preview-playlist')), modes: ['flow', 'boxing'].map(mode => surface(items.find(p => p.key === `preview-mode-${mode}`))),
    knees: g.desiredGameSetup.kneeStrikesEnabled, calibration: g.getBodyCalibrationSnapshot(),
    run: run ? { playlist: run.playlist.id, position: run.position, recipe: run.recipe,
      recipeFrozen: Object.isFrozen(run.recipe), axesFrozen: Object.isFrozen(run.recipe?.musicalVariants) } : null,
    packageId: c.packageId, selectedVariant: g.activeGameplayConfiguration?.selectedVariant ?? c.selectedVariant,
    session: s.session, clock: g.graph.audio.getClockSnapshot() };
}

// One bounded diagnostic whitelist, shared by Node network observation and the
// page's native preparation error reader. Never inspect transport headers/URLs.
export function installFeatureFailureSanitizer() {
  const text = value => typeof value !== 'string' ? null : value
    .replace(/\b(?:https?|wss?):\/\/[^\s"'<>]+/giu, '[redacted-url]')
    .replace(/\bBearer\s+[^\s,"'}]+/giu, 'Bearer [redacted]')
    .replace(/\b[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}\b/gu, '[redacted-token]')
    .replace(/((?:authorization|access[_-]?token|id[_-]?token|refresh[_-]?token|token|password|secret|signature)["']?\s*[:=]\s*["']?)[^\s,"'}]+/giu, '$1[redacted]')
    .replace(/\b[A-Za-z0-9_+\/-]{80,}={0,2}\b/gu, '[redacted-opaque]')
    .slice(0, 512);
  const details = (value, depth = 0) => {
    if (typeof value === 'string') return text(value);
    if (value === null || typeof value === 'boolean' || typeof value === 'number') return value;
    if (depth >= 3 || typeof value !== 'object') return null;
    if (Array.isArray(value)) return value.slice(0, 8).map(v => details(v, depth + 1));
    return Object.fromEntries(['code', 'message', 'path', 'field', 'expected', 'received', 'issues', 'reason']
      .filter(key => Object.hasOwn(value, key)).map(key => [key, details(value[key], depth + 1)]));
  };
  const sanitize = value => {
    const v = typeof value === 'string' ? { message: value } : value ?? {};
    const nested = v.error && typeof v.error === 'object' ? v.error : {};
    let safe = details(v.details_safe ?? v.details ?? nested.details ?? null);
    if (JSON.stringify(safe).length > 2048) safe = JSON.stringify(safe).slice(0, 2048);
    return { code: text(v.code ?? nested.code), error: text(typeof v.error === 'string' ? v.error : nested.message),
      message: text(v.message ?? nested.message), details_safe: safe };
  };
  if (typeof window !== 'undefined') { window.__featureFailureSanitizer = sanitize; return null; }
  return sanitize;
}

// Serialized into the existing IWER page. ONLY controller grip poses are written.
// Product calibration, content, clocks, evidence, reducers and scores stay read-only.
export function installKneeFeatureInput() {
  const x = window.__integration, g = x.game, app = x.menu.app;
  const rows = new Map(), attempts = new Map(), transitions = [], errors = [];
  let stopped = false;
  // Passive public-port history only: do not reconstruct the private reducer or change input timing.
  const diagnostic = { frames: [], png: [], firstFailure: null, errors: [],
    reasonUnavailable: 'Native knee snapshot publishes sequence view, not private reducer state.reason.' };
  const state = { rows: [], attempts: [], transitions, errors, diagnostic, complete: false, stop: null };
  const perfNow = () => globalThis.performance?.now?.() ?? null;
  let lastObservedFrame = null;
  const observe = () => {
    if (stopped || diagnostic.firstFailure) return;
    try {
      const snap = g.graph.gameplay.getSnapshot(), session = snap.session;
      if (session?.state !== 'playing') return;
      const e = g.activeGameplayConfiguration?.resolvedEvents.find(e => e.kneeHandSequence
        && session.timelinePositionMs >= e.phases.holdStartMs - 200
        && session.timelinePositionMs <= e.phases.contactMs + 200);
      if (!e) return;
      const sequence = snap.kneeHandSequences?.find(s => s.eventId === e.eventId);
      const input = g.xrEquipment?.frame?.input, evidence = input?.latestEvidence;
      const key = `${g.sessionGeneration}|${e.eventId}|${session.timestampMs}|${evidence?.measuredSourceFrameId}|${sequence?.view?.sequencePhase}`;
      if (key === lastObservedFrame) return;
      lastObservedFrame = key;
      const copy = value => value == null ? null : JSON.parse(JSON.stringify(value));
      const frame = { observedPerformanceMs: perfNow(), eventId: e.eventId, generation: g.sessionGeneration,
        session: copy(session), audioClock: copy(g.graph.audio?.getClockSnapshot?.()),
        measurement: evidence ? { sourceIdentity: input.sourceIdentity, frameId: evidence.measuredSourceFrameId,
          timestampMs: evidence.measurementTimestampMs, calibrationId: evidence.calibrationId, provenance: evidence.provenance,
          wrists: copy(evidence.anchors?.filter(a => ['left_wrist', 'right_wrist'].includes(a.anchor))) } : null,
        sequenceView: copy(sequence?.view),
        reason: sequence?.view?.reason ?? sequence?.reason ?? null };
      diagnostic.frames.push(frame);
      if (diagnostic.frames.length > 240) diagnostic.frames.shift();
      if (frame.sequenceView?.sequencePhase === 'failed') diagnostic.firstFailure = frame;
    } catch (error) { if (diagnostic.errors.length < 10) diagnostic.errors.push(String(error)); }
  };
  // Same existing still call/cap/throw; measure synchronous PNG time without touching947 media.
  const still = label => {
    const startMs = perfNow(), frameId = g.xrEquipment?.frame?.input?.latestEvidence?.measuredSourceFrameId ?? null;
    try { return window.__featureProofMedia?.still(label); }
    finally {
      if (diagnostic.png.length < 64) diagnostic.png.push({ label, startMs, endMs: perfNow(), frameId });
    }
  };
  app.on?.('postrender', observe);
  const tick = () => {
    if (stopped) return;
    try {
      const snap = g.graph.gameplay.getSnapshot(), session = snap.session;
      if (session?.state !== 'playing') return;
      const config = g.activeGameplayConfiguration, c = g.xrPresentation?.calibration;
      if (!config || !c || !g.xrPresentation?.playCalibrationId) return;
      const content = g.graph.content.getSnapshot(), map = x.state.run?.map?.id ?? null;
      const key = `${g.sessionGeneration}|${content.packageId}|${map}`;
      let row = rows.get(key);
      if (!row) {
        row = { key, map, packageId: content.packageId, sourceHash: content.lineage?.sourceVersionHash ?? null,
          variants: [], planned: [], spawned: [], judgements: [], startMs: session.timelinePositionMs, endMs: null };
        rows.set(key, row); state.rows.push(row);
      }
      row.endMs = session.timelinePositionMs;
      const variant = config.selectedVariant;
      if (!row.variants.some(v => v.variantId === variant.variantId)) row.variants.push({ variantId: variant.variantId, rulesetId: variant.rulesetId, mode: variant.mode, modifierIds: variant.modifierIds });
      const events = config.resolvedEvents.filter(e => e.kneeHandSequence && ['knee_drop_left', 'knee_drop_right'].includes(e.type));
      if (events.length && !variant.modifierIds?.includes('knee_drop_upper_body_v1')) throw new Error('Bound native knee events require knee_drop_upper_body_v1 variant identity');
      for (const e of events) if (!row.planned.some(p => p.eventId === e.eventId)) row.planned.push({ eventId: e.eventId, hands: e.hands, phases: e.phases });
      // This is the actual renderer's last submitted native scene model, not a reconstructed frame.
      for (const object of g.graph.renderer.lastModel?.objects ?? []) {
        if (object.kneeHand && object.targetId && !row.spawned.includes(object.targetId)) row.spawned.push(object.targetId);
      }
      for (const e of events) {
        const judgement = (snap.judgements ?? []).find(j => j.eventId === e.eventId && !j.shadow);
        if (judgement && !row.judgements.some(j => j.eventId === e.eventId)) {
          row.judgements.push({ eventId: e.eventId, result: judgement.result, judgement });
          const attempt = attempts.get(`${key}|${e.eventId}`);
          if (attempt) { attempt.result = judgement.result; still(`knee-${attempt.intent}-${judgement.result}`); }
        }
      }
      const now = session.timelinePositionMs;
      const e = events.find(e => now >= e.phases.prepareStartMs && now <= e.phases.contactMs + 150);
      if (e) {
        const id = `${key}|${e.eventId}`;
        let attempt = attempts.get(id);
        if (!attempt) {
          const intent = [...attempts.values()].some(a => a.intent === 'hit' && a.result === 'hit') ? 'miss' : 'hit';
          attempt = { eventId: e.eventId, song: key, intent, result: null, phases: e.phases, observedPhases: [] };
          attempts.set(id, attempt); state.attempts.push(attempt);
        }
        const seq = (snap.kneeHandSequences ?? []).find(s => s.eventId === e.eventId);
        const phase = seq?.view?.sequencePhase ?? seq?.view?.cuePhase;
        if (phase && !attempt.observedPhases.includes(phase)) {
          attempt.observedPhases.push(phase); transitions.push({ eventId: e.eventId, song: key, songMs: now, phase });
          still(`knee-${attempt.intent}-${phase}`);
        }
        const p = attempt.intent === 'miss' ? 0 : Math.max(0, Math.min(1, (now - e.phases.descentStartMs) / (e.phases.contactMs - e.phases.descentStartMs)));
        for (const hand of e.hands) {
          const trail = e.kneeHandSequence.trails[hand], a = trail[0], b = trail[trail.length - 1];
          const judgeX = a.x + (b.x - a.x) * p, judgeY = a.y + (b.y - a.y) * p;
          const r = (judgeX - 1.5) * c.cellMetres, f = c.hitPlaneDistanceM;
          const sn = Math.sin(c.facingYawRad), co = Math.cos(c.facingYawRad);
          // Identity controller rotation: native equipment offset is entirely along Z.
          const offsetZ = variant.mode === 'boxing' ? -.06 : .13636363636363635;
          const controller = window.__xrDevice.controllers[hand];
          controller.quaternion.set(0, 0, 0, 1);
          controller.position.set(c.bodyCentreM.x + r * co - f * sn,
            c.shoulderHeightM + (judgeY - 1) * c.cellMetres,
            c.bodyCentreM.z - r * sn - f * co - offsetZ);
        }
      }
      state.complete = state.attempts.some(a => a.intent === 'hit' && a.result === 'hit')
        && state.attempts.some(a => a.intent === 'miss' && a.result === 'miss' && a.observedPhases.includes('wait'));
    } catch (error) { if (errors.length < 10) errors.push(String(error)); }
  };
  const timer = setInterval(tick, 20);
  state.stop = () => { stopped = true; clearInterval(timer); app.off?.('postrender', observe); return { rows: state.rows, attempts: state.attempts, transitions, errors, diagnostic, complete: state.complete }; };
  window.__kneeFeatureInput = state;
}

// Serialized passive native observation; caller waits for playing + advancing audio.
export function installModifierFeatureObservation() {
  const g = window.__integration.game;
  const summary = { notes: [], rendered: [], samples: [], eventTypes: [], grid: null, configuration: null, modifiers: null, calibration: null, errors: [] };
  const copy = v => v == null ? null : JSON.parse(JSON.stringify(v));
  const error = m => { if (!summary.errors.includes(m) && summary.errors.length < 20) summary.errors.push(m); };
  const seen = new Set();
  let stopped = false, lastSampleMs = -Infinity, fixed = null;
  const tick = () => {
    if (stopped) return;
    try {
      const c = g.activeGameplayConfiguration;
      if (!c?.selectedVariant || !Array.isArray(c.resolvedEvents)) { error('Native gameplay configuration missing'); return; }
      const v = c.selectedVariant, content = g.graph.content.getSnapshot();
      const native = g.graph.gameplay.getSnapshot(), session = native.session, p = g.xrPresentation;
      const clock = g.graph.audio.getClockSnapshot(), rate = g.graph.audio.getPlaybackRate();
      summary.modifiers = copy(g.getWorkoutModifiersSnapshot());
      summary.calibration = copy({ playCalibrationId: p?.playCalibrationId ?? null, sessionCalibrationId: session?.calibrationId ?? null,
        safety: native.safety ?? null, calibration: p?.calibration ?? null, lostSinceMs: p?.lostSinceMs ?? null });
      if (session?.state === 'playing' && (!p?.calibration || !p.playCalibrationId || p.playCalibrationId !== session.calibrationId
        || native.safety?.ready !== true || native.safety?.freshCalibrationRequired !== false || p.lostSinceMs !== null)) error('Invalid native play calibration while playing');
      if (v.mode !== 'flow') { error('Observation requires ordinary Flow notes'); return; }
      // The native runtime publishes its held difficulty identity in this snapshot.
      const siblings = content.siblingCharts;
      const activeDifficulty = siblings?.activeDifficulty ?? null;
      const chartId = v.chartId;
      const composite = v.provenance?.kind === 'runtime_composite';
      const baseChartId = composite
        ? content.variants?.find(base => base.variantId === v.provenance.baseVariantId)?.chartId ?? null : chartId;
      if (!baseChartId) error('Native runtime composite base chart identity missing');
      const configuration = { packageId: content.packageId, chartId, baseChartId, nativeChartId: v.chartId, activeDifficulty,
        packageHash: copy(content.packageHash), sourceHash: content.lineage?.sourceVersionHash ?? content.packageHash?.value ?? null,
        variantId: v.variantId, modifierIds: v.modifierIds, mode: v.mode, rulesetId: v.rulesetId, recipeId: v.recipeId };
      if (!configuration.packageId || !configuration.chartId || !configuration.sourceHash) error('Native package/chart/source identity missing');
      const notes = c.resolvedEvents.filter(e => e.authoredBeat?.type === 'note').map(e => {
        const b = e.authoredBeat;
        return { eventId: e.eventId, centerTimestampMs: e.centerTimestampMs, hand: b.hand, placement: b.placement,
          direction: b.direction, ...(b.requiresDirection === undefined ? {} : { requiresDirection: b.requiresDirection }),
          ...(b.angleOffset === undefined ? {} : { angleOffset: b.angleOffset }) };
      });
      const eventTypes = c.resolvedEvents.map(e => e.authoredBeat?.type).filter(t => typeof t === 'string');
      const laneTurns = (g.authoredTransitionsForContent?.()?.timeline?.cues ?? [])
        .filter(cue => cue.kind === 'left' || cue.kind === 'right')
        .map(cue => ({ kind: cue.kind, startMs: cue.startMs, endMs: cue.endMs }));
      const identity = JSON.stringify({ configuration, notes, eventTypes, laneTurns });
      if (fixed === null) { fixed = identity; summary.configuration = copy(configuration); summary.notes = copy(notes); summary.eventTypes = copy(eventTypes); summary.laneTurns = copy(laneTurns); }
      else if (fixed !== identity) error('Fixed chart/configuration changed during observation');
      const model = g.graph.renderer.lastModel;
      if (!model?.grid) error('Native submitted Flow grid missing');
      else if (summary.grid === null) summary.grid = copy(model.grid);
      else if (JSON.stringify(summary.grid) !== JSON.stringify(model.grid)) error('Native submitted Flow grid changed');
      if (!Array.isArray(model?.objects)) error('Native submitted renderer boundary missing');
      else if (model.presentation !== 'flow') error('Native submitted renderer presentation is not Flow');
      else for (const o of model.objects) {
        if (o.kind !== 'icon') continue;
        if (!summary.notes.some(n => n.eventId === o.targetId)) {
          if (['left', 'right'].includes(o.role)) error('Submitted hand icon has no canonical native note');
          continue;
        }
        if (!Number.isFinite(model.nowMs) || model.nowMs < 0 || !Number.isFinite(o.position?.z)
          || !Number.isFinite(o.position?.x) || !Number.isFinite(o.position?.y) || !Number.isFinite(o.rotationZRad)
          || !['x', 'y', 'z'].every(axis => Number.isFinite(o.scale?.[axis]) && o.scale[axis] > 0)
          || !['pending', 'active', 'spent', 'hit', 'miss'].includes(o.state)
          || typeof o.assetId !== 'string' || !o.assetId || !['left', 'right'].includes(o.role)) {
          error('Native submitted note icon fields invalid'); continue;
        }
        // An equal-Y approach sample must not hide the actual settled state.
        const renderKey = JSON.stringify([o.targetId, o.role, o.position.x, o.position.y, o.state]);
        if (seen.has(renderKey)) continue;
        if (summary.rendered.length >= 512) { error('Native submitted icon observation capacity exceeded'); break; }
        seen.add(renderKey);
        summary.rendered.push(copy({ eventId: o.targetId, role: o.role, x: o.position.x, y: o.position.y, z: o.position.z,
          frameMs: model.nowMs, state: o.state, scale: o.scale,
          rotationZRad: o.rotationZRad, assetId: o.assetId, songMs: clock.positionSeconds * 1000 }));
      }
      const wallMs = performance.now();
      if (wallMs - lastSampleMs >= 250 && summary.samples.length < 200) {
        lastSampleMs = wallMs;
        summary.samples.push({ wallMs, songSeconds: clock.positionSeconds, playing: session?.state === 'playing' && clock.playing === true,
          rate, packageId: content.packageId, chartId });
      }
    } catch (e) { error(String(e)); }
  };
  const timer = setInterval(tick, 50);
  window.__modifierFeatureObservation = { rendered: summary.rendered, samples: summary.samples, errors: summary.errors, stop() {
    if (!stopped) { stopped = true; clearInterval(timer); }
    return summary;
  } };
}

export function assessMirroredFeature(baseline, mirrored) {
  const errors = [], changes = { hands: 0, placements: 0, directions: 0, angles: 0, x: 0, roles: 0 };
  let comparedNotes = 0, comparedRendered = 0, directional = 0;
  const fail = m => errors.push(m), finite = Number.isFinite;
  const reflect = d => typeof d === 'number' ? [0, 1, 3, 2, 5, 4, 7, 6, 8][d]
    : typeof d === 'string' ? d.replace(/left|right/gu, s => s === 'left' ? 'right' : 'left') : d;
  const opposite = h => h === 'left' ? 'right' : h === 'right' ? 'left' : null;
  const a = baseline?.configuration, b = mirrored?.configuration;
  for (const k of ['packageId', 'sourceHash', 'baseChartId']) if (!a?.[k] || a[k] !== b?.[k]) fail(`Actual ${k} differs or is missing`);
  if ((a?.packageHash || b?.packageHash) && JSON.stringify(a?.packageHash) !== JSON.stringify(b?.packageHash)) fail('Actual packageHash differs');
  for (const [label, s] of [['baseline', baseline], ['mirrored', mirrored]]) {
    if (!Array.isArray(s?.errors) || s.errors.length) fail(`${label} observation errors or missing observation`);
    if (!Array.isArray(s?.notes) || !s.notes.length || !Array.isArray(s?.rendered)) fail(`${label} note/render boundary insufficient`);
  }
  const left = baseline?.notes ?? [], right = mirrored?.notes ?? [];
  if (left.length !== right.length) fail('Note count differs');
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    const n = left[i], m = right[i]; comparedNotes++;
    if (!finite(n.centerTimestampMs) || n.centerTimestampMs !== m.centerTimestampMs
      || (i && n.centerTimestampMs < left[i - 1].centerTimestampMs)) fail(`Note ${i} center time/order differs`);
    if (!opposite(n.hand) || m.hand !== opposite(n.hand)) fail(`Note ${i} hand not swapped`); else changes.hands++;
    if (!Number.isInteger(n.placement) || !Number.isInteger(m.placement)
      || m.placement !== Math.floor(n.placement / 4) * 4 + 3 - n.placement % 4) fail(`Note ${i} placement not reflected`);
    else if (n.placement !== m.placement) changes.placements++;
    if (reflect(n.direction) !== m.direction) fail(`Note ${i} direction not reflected`);
    if (reflect(n.direction) !== n.direction) { directional++; if (m.direction !== n.direction) changes.directions++; }
    if (n.angleOffset !== undefined || m.angleOffset !== undefined) {
      if (!finite(n.angleOffset) || !finite(m.angleOffset) || Math.abs(n.angleOffset + m.angleOffset) > 1e-9) fail(`Note ${i} angle not reflected`);
      else if (n.angleOffset !== m.angleOffset) changes.angles++;
    }
    const r = baseline?.rendered?.find(r => r.eventId === n.eventId), t = mirrored?.rendered?.find(r => r.eventId === m.eventId);
    if (!r || !t) continue;
    comparedRendered++;
    if (!opposite(r.role) || t.role !== opposite(r.role) || r.role !== n.hand || t.role !== m.hand) fail(`Rendered ${i} role not swapped`); else changes.roles++;
    if (!finite(r.x) || !finite(t.x) || Math.abs(r.x + t.x) > .01) fail(`Rendered ${i} X not reflected`);
    else if (Math.abs(r.x - t.x) > .01) changes.x++;
    if (!finite(r.rotationZRad) || !finite(t.rotationZRad)
      || Math.abs(Math.atan2(Math.sin(r.rotationZRad + t.rotationZRad), Math.cos(r.rotationZRad + t.rotationZRad))) > .01) fail(`Rendered ${i} rotation not reflected`);
    if (!r.assetId || !t.assetId || !finite(r.y) || !finite(t.y)) fail(`Rendered ${i} native icon fields missing`);
  }
  if (comparedNotes < 3 || comparedRendered < 3) fail('Insufficient note/render boundary: require at least three matched pairs');
  if (!changes.hands || !changes.x || !changes.roles) fail('No actual X/hand/role changes');
  if (!directional || !changes.directions) fail('No genuine horizontal/diagonal directional chart difference');
  return { pass: errors.length === 0, errors, comparedNotes, comparedRendered, changes };
}

// One-handed reassigns the hand, retaining authored cells and cuts after safety
// culling. Legacy Seated still remaps to middle-row inner cells. Compare native
// source records and submitted icons, not chart IDs alone.
export function assessAccessibilityFeature(baseline, observed, options = {}) {
  const { oneHanded = null, seated = false } = options ?? {};
  const errors = [], fail = message => { if (errors.length < 20) errors.push(message); };
  if (!options || typeof options !== 'object' || Array.isArray(options)) fail('Accessibility options missing or invalid');
  const finite = Number.isFinite, validHand = h => h === 'left' || h === 'right';
  if ((!validHand(oneHanded) && oneHanded !== null) || typeof seated !== 'boolean'
    || (!oneHanded && !seated) || (oneHanded && seated)) fail('Require exactly one supported accessibility scenario');
  const a = baseline?.configuration, b = observed?.configuration;
  for (const key of ['packageId', 'sourceHash', 'baseChartId']) if (!a?.[key] || a[key] !== b?.[key]) fail(`Actual ${key} differs or is missing`);
  if (!a?.packageHash || !b?.packageHash || JSON.stringify(a.packageHash) !== JSON.stringify(b.packageHash)) fail('Actual packageHash differs or is missing');
  for (const [label, summary] of [['baseline', baseline], ['accessibility', observed]]) {
    if (!Array.isArray(summary?.errors) || summary.errors.length) fail(`${label} observation errors or missing observation`);
    if (summary?.configuration?.mode !== 'flow' || !Array.isArray(summary?.notes) || summary.notes.length < 3
      || !Array.isArray(summary?.rendered)) fail(`${label} actual Flow note/render boundary insufficient`);
  }
  const ids = b?.modifierIds, m = observed?.modifiers;
  if (!Array.isArray(ids) || ids.includes('one_handed_left') !== (oneHanded === 'left')
    || ids.includes('one_handed_right') !== (oneHanded === 'right') || ids.includes('seated') !== seated
    || m?.oneHanded !== oneHanded || m?.seated !== seated || m?.mirror !== false || m?.speed !== 1
    || m?.noBombs !== false || m?.noObstacles !== false) fail('Applied accessibility modifier/ID differs from genuine Preview intent');
  const base = Array.isArray(baseline?.notes) ? baseline.notes.filter(n => n && typeof n === 'object') : [];
  const notes = Array.isArray(observed?.notes) ? observed.notes : [];
  if (base.length !== baseline?.notes?.length) fail('Malformed canonical baseline note records');
  if (!base.some(n => n.hand === 'left') || !base.some(n => n.hand === 'right')) fail('Baseline must contain both actual canonical hands');
  if (seated && !base.some(n => Number.isInteger(n.placement) && Math.floor(n.placement / 4) !== 1)) fail('Baseline has no nonmiddle notes to prove seated remapping');
  if (seated ? notes.length !== base.length : notes.length > base.length) fail('Unexpected native accessibility note count');
  const types = observed?.eventTypes;
  if (!Array.isArray(types) || types.length !== notes.length || types.some(t => t !== 'note')) fail('Missing native event types or retained non-note Flow accessibility demands');
  const grid = observed?.grid, originalGrid = baseline?.grid;
  if (grid?.columns !== 4 || grid?.rows !== 3 || !Array.isArray(grid?.columnX) || grid.columnX.length !== 4
    || !grid.columnX.every(finite) || !Array.isArray(grid?.rowY) || grid.rowY.length !== 3 || !grid.rowY.every(finite)
    || !(grid.columnX[0] < grid.columnX[1] && grid.columnX[1] < 0 && grid.columnX[2] > 0 && grid.columnX[2] < grid.columnX[3])
    || !(grid.rowY[0] > grid.rowY[1] && grid.rowY[1] > grid.rowY[2])
    || JSON.stringify(grid) !== JSON.stringify(originalGrid)) fail('Missing, changed or invalid actual Flow grid');
  // Only the last retained note before an actual turn cut may become Any, and
  // only if its authored cut points away from that turn. Use the same 6s/prior
  // cut bounds as lane-change-final-notes, keeping this copied CLI self-contained.
  // This observer is Flow-only; the Boxing hook-to-jab design is unchanged.
  const turns = Array.isArray(observed?.laneTurns) ? observed.laneTurns : [];
  const validTurns = turns.every(cue => cue && ['left', 'right'].includes(cue.kind)
    && finite(cue.startMs) && finite(cue.endMs) && cue.endMs >= cue.startMs);
  const finals = new Map();
  let previousCutMs = -Infinity;
  if (!validTurns) fail('Invalid actual lane-turn boundary');
  else for (const cue of turns) {
    const fromMs = Math.max(previousCutMs, cue.startMs - 6000);
    previousCutMs = cue.endMs;
    let last = -Infinity;
    for (const n of notes) if (finite(n?.centerTimestampMs) && n.centerTimestampMs >= fromMs && n.centerTimestampMs < cue.endMs)
      last = Math.max(last, n.centerTimestampMs);
    for (const n of notes) if (n && n.centerTimestampMs === last) finals.set(n.eventId, cue.kind);
  }
  const byId = new Map();
  for (const [i, note] of notes.entries()) {
    if (!note || typeof note !== 'object') { fail(`Malformed canonical note ${i}`); continue; }
    if (typeof note.eventId !== 'string' || !note.eventId || byId.has(note.eventId)) fail(`Canonical note ${i} identity invalid/duplicated`);
    byId.set(note.eventId, note);
    if (!finite(note.centerTimestampMs) || !validHand(note.hand) || !Number.isInteger(note.placement)
      || note.placement < 0 || note.placement >= 12) { fail(`Canonical note ${i} fields invalid`); continue; }
    const column = note.placement % 4, row = Math.floor(note.placement / 4);
    if (oneHanded && note.hand !== oneHanded) fail(`Canonical note ${i} is wrong hand`);
    if (seated && (row !== 1 || ![1, 2].includes(column))) fail(`Canonical note ${i} is outside seated middle/inner cells`);
    const source = base.some(n => {
      if (n.centerTimestampMs !== note.centerTimestampMs || !Number.isInteger(n.placement)) return false;
      if (seated) return n.hand === note.hand && (n.placement % 4 < 2 ? 1 : 2) === column && n.direction === note.direction;
      const side = ({ 2: 'left', 3: 'right', 4: 'left', 5: 'right', 6: 'left', 7: 'right' })[n.direction];
      const anyFinal = n.requiresDirection === true && note.requiresDirection === false && note.direction === undefined
        && side && finals.has(note.eventId) && finals.get(note.eventId) !== side
        && JSON.stringify(baseline?.laneTurns) === JSON.stringify(turns);
      return n.placement === note.placement && n.angleOffset === note.angleOffset
        && ((n.direction === note.direction && n.requiresDirection === note.requiresDirection) || anyFinal);
    });
    if (!source) fail(`Canonical note ${i} has no matching actual source time/cell/direction`);
  }
  const renderedIds = new Set(), contactIds = new Set();
  for (const icon of Array.isArray(observed?.rendered) ? observed.rendered : []) {
    if (!icon || typeof icon !== 'object') { fail('Malformed submitted icon record'); continue; }
    const note = byId.get(icon.eventId);
    if (!note) { fail('Submitted icon has no canonical native note'); continue; }
    const column = note.placement % 4, row = Math.floor(note.placement / 4);
    if (icon.role !== note.hand || (oneHanded && icon.role !== oneHanded)
      || !finite(icon.x) || !finite(icon.y) || !finite(icon.z) || !finite(icon.frameMs) || icon.frameMs < 0
      || !['pending', 'active', 'spent', 'hit', 'miss'].includes(icon.state)
      || !['x', 'y', 'z'].every(axis => finite(icon.scale?.[axis]) && icon.scale[axis] > 0)
      || !finite(grid?.columnX?.[column]) || Math.abs(icon.x - grid.columnX[column]) > .01
      || !finite(icon.rotationZRad) || typeof icon.assetId !== 'string' || !icon.assetId) fail(`Submitted icon ${icon.eventId} has wrong native role/side/geometry`);
    // Incoming sky/bounce legitimately travels above contact height. Only native
    // hit/miss states have settled Y; keep every frame's role/X/geometry checks.
    if (icon.state === 'hit' || icon.state === 'miss') {
      const contact = finite(icon.frameMs) && icon.frameMs >= 0 && finite(icon.z)
        && (icon.state === 'hit' ? Math.abs(icon.z) <= .01 : icon.frameMs >= note.centerTimestampMs && icon.z >= 0);
      if (!contact) fail(`Submitted settled icon ${icon.eventId} has inconsistent native contact time/Z`);
      else {
        if (!finite(grid?.rowY?.[row]) || Math.abs(icon.y - grid.rowY[row]) > .01) fail(`Submitted settled icon ${icon.eventId} has wrong native contact height`);
        contactIds.add(icon.eventId);
      }
    }
    renderedIds.add(icon.eventId);
  }
  if (renderedIds.size < 3) fail('Require at least three distinct actual submitted note icons');
  if (contactIds.size < 3) fail('Require at least three distinct source-bound native hit/miss contact-height notes');
  return { pass: errors.length === 0, errors, oneHanded, seated, comparedNotes: notes.length, comparedRendered: renderedIds.size, comparedContact: contactIds.size };
}

export function assessPlaybackFeature(summary, expectedRate) {
  const errors = [], samples = summary?.samples ?? [], config = summary?.configuration;
  if (!Number.isFinite(expectedRate) || expectedRate <= 0) errors.push('Invalid expected rate');
  if (!Array.isArray(summary?.errors) || summary.errors.length) errors.push('Observation errors or missing observation');
  if (!config?.packageId || !config?.chartId || samples.length < 2) errors.push('Insufficient package/chart/clock boundary');
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i], previous = samples[i - 1];
    if (s.rate !== expectedRate) errors.push(`Sample ${i} actual audio rate differs`);
    if (s.playing !== true) errors.push(`Sample ${i} not playing`);
    if (s.packageId !== config?.packageId || s.chartId !== config?.chartId) errors.push(`Sample ${i} package/chart changed`);
    if (!Number.isFinite(s.wallMs) || !Number.isFinite(s.songSeconds)
      || (previous && (s.wallMs <= previous.wallMs || s.songSeconds < previous.songSeconds))) errors.push(`Sample ${i} nonmonotonic/invalid clock`);
  }
  const wallSeconds = samples.length > 1 ? (samples.at(-1).wallMs - samples[0].wallMs) / 1000 : 0;
  const songSeconds = samples.length > 1 ? samples.at(-1).songSeconds - samples[0].songSeconds : 0;
  const ratio = wallSeconds > 0 ? songSeconds / wallSeconds : null, tolerance = Math.max(.05, expectedRate * .08);
  if (wallSeconds < 4) errors.push('Require at least four seconds wall observation');
  if (!Number.isFinite(ratio) || Math.abs(ratio - expectedRate) > tolerance) errors.push('Actual song/wall progression differs from expected rate');
  return { pass: errors.length === 0, errors, ratio, wallSeconds, songSeconds, expectedRate, tolerance, sampleCount: samples.length };
}
