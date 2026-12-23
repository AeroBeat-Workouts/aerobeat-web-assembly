// Resolved chart centers share the gameplay timeline. Hazards, movement cues
// and visual links do not extend the first-to-last note window.
const noteTypes = new Set(['note', 'straight_left', 'straight_right', 'hook_left', 'hook_right',
  'uppercut_left', 'uppercut_right', 'knee_drop_left', 'knee_drop_right']);

export function createSongFever(resolvedEvents = []) {
  let first = Infinity, last = -Infinity;
  for (const { authoredBeat, type, centerTimestampMs } of resolvedEvents) {
    if (!noteTypes.has(authoredBeat?.type ?? type) || !Number.isFinite(centerTimestampMs)) continue;
    first = Math.min(first, centerTimestampMs);
    last = Math.max(last, centerTimestampMs);
  }
  const intervals = [];
  let start = null;

  function close(time) {
    if (start === null) return;
    const a = Math.max(first, start), b = Math.min(last, time);
    if (b > a) intervals.push([(a - first) / (last - first), (b - first) / (last - first)]);
    start = null;
  }

  // The HUD's combo and song clock freeze together during pause.
  function observe({ session, scorePartitions }) {
    const score = scorePartitions?.[0];
    const time = session.timelinePositionMs;
    if (!score || !Number.isFinite(time) || !['playing', 'completed'].includes(session.state)) return;
    if (score.combo >= 8) start ??= time;
    else close(time);
  }

  function finish(snapshot) {
    observe(snapshot);
    close(snapshot.session.timelinePositionMs);
    // An empty list means measured zero. No usable note window is unknown.
    return { feverIntervals: last > first ? intervals : null };
  }
  // Share (0–1) of the note window spent in Fever so far, without closing the open run.
  function shareSoFar(time) {
    if (!(last > first)) return null;
    let sum = intervals.reduce((t, [a, b]) => t + (b - a), 0);
    if (start !== null && Number.isFinite(time)) sum += Math.max(0, (Math.min(last, time) - Math.max(first, start)) / (last - first));
    return Math.min(1, sum);
  }
  return { observe, finish, shareSoFar };
}
