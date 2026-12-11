// Source-only predicates over the driver's existing passive native observations.
// These witnesses do not drive input, change readiness or establish game acceptance.
export function witnessedCameraContinue(checkpoint, route, events) {
  if (checkpoint?.route !== 'setup-webcam' || !checkpoint.id
    || !Number.isFinite(checkpoint.startedAt) || route !== 'home' || !Array.isArray(events)) return false;
  let armed = null, clicked = null;
  for (const event of events) {
    const p = event.part;
    if (event.kind === 'click') {
      clicked = event.trusted === true && event.nativeCanvas === true && event.route === 'setup-webcam'
        && event.consumed === null && event.ms >= checkpoint.startedAt && p?.id === checkpoint.id
        && p.live === true && p.blocked === false && p.hidden === false && p.disabled === false
        && !p.removing && p.show >= 0.99 && p.want === 1 ? event : null;
    }
    // input:click is published only when the existing onState sees the actual
    // SAME-target consumption during that trusted DOM dispatch, after callback.
    if (clicked && event.input === 'click' && event.route === 'home' && event.consumed === checkpoint.id
      && event.ms >= clicked.ms && event.frame > clicked.frame && p?.id === checkpoint.id
      && p.live === true && p.blocked === false && p.hidden === false && p.disabled === false) return true;
    if (event.route === 'setup-webcam' && event.consumed === null
      && event.arming?.id === checkpoint.id && event.arming.startedAt >= checkpoint.startedAt
      && event.ms >= checkpoint.startedAt && p?.id === checkpoint.id
      && p.live === true && !p.blocked && p.hidden === false && p.disabled === false
      && !p.removing && p.show >= 0.99 && p.want === 1) armed = event;
    if (armed && event.route === 'home' && event.consumed === checkpoint.id
      && event.ms >= armed.ms && event.frame > armed.frame && p?.id === checkpoint.id
      && p.live === true && !p.blocked && p.hidden === false && p.disabled === false) return true;
    // Consumed parts legitimately retire with want=0/removing=true; eligibility
    // comes from the preceding native arming sample, not their post-select want.
  }
  return false;
}

export function witnessedBetweenResume(expected, attempt) {
  if (expected?.key !== 'between-pause' || !expected.id || !Number.isFinite(expected.attemptStartedAt)
    || attempt?.id !== expected.id || attempt.startedAt !== expected.attemptStartedAt
    || attempt.consumed !== true || !['ray', 'mouse'].includes(attempt.input)
    || !Array.isArray(attempt.timeline)) return false;
  const consumed = attempt.timeline.find((event) => event.kind === 'consume'
    && event.ms >= expected.attemptStartedAt && event.consumed === true && event.input === attempt.input
    && event.route === 'between' && event.label === 'Resume' && event.session === 'paused_manual');
  return Boolean(consumed && attempt.timeline.some((event) => event.ms >= consumed.ms
    && event.consumed === true && event.input === attempt.input && event.route === 'between'
    && event.session === 'countdown' && event.countdown?.state === 'three' && event.countdown.value === 3));
}

// A43: a disabled Seated click overlapped one enabled native Obstacles toggle.
export function witnessedDisabledOptions(before, after, expected, attempt, events) {
  if (!['opt-oneHanded', 'opt-seated'].includes(expected?.key) || !expected.id || expected.disabled !== true
    || !Number.isFinite(before?.ms) || !Number.isFinite(after?.ms) || !Number.isFinite(expected.attemptStartedAt)
    || before.ms > expected.attemptStartedAt || expected.attemptStartedAt > after.ms
    || before.route !== 'options' || after.route !== 'options' || !before.guest || !after.guest
    || before.difficulty !== 'auto' || after.difficulty !== 'auto'
    || typeof before.obstaclesEnabled !== 'boolean' || typeof after.obstaclesEnabled !== 'boolean'
    || !Array.isArray(before.parts) || !Array.isArray(after.parts)) return false;
  const disabledBefore = before.parts.find((p) => p.key === expected.key);
  const disabledAfter = after.parts.find((p) => p.key === expected.key);
  const obstacles = before.parts.find((p) => p.key === 'opt-obstaclesOff');
  const obstaclesAfter = after.parts.find((p) => p.key === 'opt-obstaclesOff');
  if (disabledBefore?.id !== expected.id || disabledAfter?.id !== expected.id
    || disabledBefore.disabled !== true || disabledAfter.disabled !== true || !obstacles?.id
    || obstaclesAfter?.id !== obstacles.id || obstacles.disabled !== false || obstaclesAfter.disabled !== false
    || after.parts.some((p) => p.key === 'premium-tip')
    || attempt?.id !== expected.id || attempt.startedAt !== expected.attemptStartedAt || attempt.consumed !== false
    || attempt.input != null || attempt.lastRead?.disabled !== true || attempt.lastRead.consumed !== false
    || attempt.lastRead.route !== 'options' || !Number.isFinite(attempt.lastRead.ms)
    || attempt.lastRead.ms < expected.attemptStartedAt || attempt.lastRead.ms > after.ms
    || !Array.isArray(attempt.timeline) || !attempt.timeline.some((e) => ['click', 'touch'].includes(e.kind))
    || attempt.timeline.some((e) => e.consumed !== false || e.disabled !== true || e.route !== 'options'
      || !Number.isFinite(e.ms) || e.ms < expected.attemptStartedAt || e.ms > after.ms)) return false;
  // The rolling observer retains at most500 rows. Both boundary frames must
  // survive eviction; never infer absent actions from a frozen or missing window.
  if (!Array.isArray(events) || events.length > 500 || !Number.isInteger(before.nativeFrame) || !Number.isInteger(after.nativeFrame)) return false;
  const start = events.findIndex((e) => e.frame === before.nativeFrame);
  const end = events.findIndex((e) => e.frame === after.nativeFrame);
  // Frame-history ms is Math.round(now); compare its bounds in that same format.
  const beforeMs = Math.round(before.ms), afterMs = Math.round(after.ms);
  const lastInputMs = Math.round(Math.max(...attempt.timeline.map((e) => e.ms)));
  if (start < 0 || end <= start || events[start].ms > beforeMs || events[end].ms > afterMs
    || events[end].ms < lastInputMs) return false;
  const eligible = (e) => e.route === 'options' && e.moving === false && e.part?.id === obstacles.id
    && e.part.live === true && e.part.blocked === false && e.part.disabled === false
    && !e.part.hidden && !e.part.removing && e.part.show >= 0.99 && e.part.want === 1;
  let previous = events[start], armed = null, activations = 0;
  if (!Number.isFinite(previous.ms) || !(previous.consumed === null || typeof previous.consumed === 'string')
    || previous.consumed === expected.id) return false;
  for (const event of events.slice(start + 1, end + 1)) {
    if (!Number.isFinite(event.ms) || event.ms < beforeMs || event.ms < previous.ms || event.ms > afterMs
      || !Number.isInteger(event.frame) || event.frame <= previous.frame
      || !(event.consumed === null || typeof event.consumed === 'string') || event.consumed === expected.id
      || (event.arming != null && event.consumed !== null)) return false;
    if (event.consumed !== null && event.consumed !== previous.consumed) {
      if (++activations > 1 || event.consumed !== obstacles.id || !armed || !eligible(event)
        || event.ms < Math.round(expected.attemptStartedAt) || event.frame <= armed.frame) return false;
      armed = null;
    } else if (event.consumed === null) {
      armed = eligible(event) && event.arming?.id === obstacles.id && Number.isFinite(event.arming.startedAt)
        && event.arming.startedAt >= expected.attemptStartedAt && Math.round(event.arming.startedAt) <= event.ms ? event : null;
    }
    previous = event; // Repeated latched consumed rows are not new activations.
  }
  return before.obstaclesEnabled === after.obstaclesEnabled ? activations === 0 : activations === 1;
}
