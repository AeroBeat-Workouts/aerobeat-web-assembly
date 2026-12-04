// Source-only predicates over the driver's existing passive native observations.
// These witnesses do not drive input, change readiness or establish game acceptance.
export function witnessedCameraContinue(checkpoint, route, events) {
  if (checkpoint?.route !== 'setup-webcam' || !checkpoint.id
    || !Number.isFinite(checkpoint.startedAt) || route !== 'home' || !Array.isArray(events)) return false;
  let armed = null;
  for (const event of events) {
    const p = event.part;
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
