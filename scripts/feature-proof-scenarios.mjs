// Opt-in real-product scenario inputs. No browser/fixture creation on import.
export function featureProofConfig(readFlag, { account, mode, daily, width, returning }) {
  const value = readFlag('feature-proof');
  if (value === undefined) return null;
  const scenarios = value === true ? ['knees', 'mixed'] : String(value).split(',');
  if (!scenarios.length || new Set(scenarios).size !== scenarios.length || scenarios.some(s => !['knees', 'mixed'].includes(s))) throw new Error('--feature-proof[=knees,mixed] supports knees and mixed; other rows remain pending inventory');
  if (account?.kind !== 'admin-on' || mode !== 'vr' || !daily || width || returning) throw new Error('--feature-proof requires cleared admin-on VR today-daily, separate from width/returning');
  const timeoutMs = Number(readFlag('feature-proof-timeout-ms') ?? 600000);
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 10000 || timeoutMs > 900000) throw new Error('Invalid feature-proof timeout (10000..900000ms)');
  return { scenarios, timeoutMs };
}

// Serialized into the existing IWER page. ONLY controller grip poses are written.
// Product calibration, content, clocks, evidence, reducers and scores stay read-only.
export function installKneeFeatureInput() {
  const x = window.__integration, g = x.game, app = x.menu.app;
  const rows = new Map(), attempts = new Map(), transitions = [], errors = [];
  let stopped = false;
  const state = { rows: [], attempts: [], transitions, errors, complete: false, stop: null };
  const still = label => window.__featureProofMedia?.still(label);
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
  state.stop = () => { stopped = true; clearInterval(timer); return { rows: state.rows, attempts: state.attempts, transitions, errors, complete: state.complete }; };
  window.__kneeFeatureInput = state;
}
