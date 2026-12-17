// Resolved chart centers share the gameplay timeline. Hazards, movement cues
// and visual links do not extend the first-to-last note window.
const noteTypes = new Set(['note', 'straight_left', 'straight_right', 'hook_left', 'hook_right',
  'uppercut_left', 'uppercut_right', 'knee_drop_left', 'knee_drop_right']);

export function createSongFever(resolvedEvents = []) {
  let first = Infinity, last = -Infinity;
  for (const { type, centerTimestampMs } of resolvedEvents) {
    if (!noteTypes.has(type) || !Number.isFinite(centerTimestampMs)) continue;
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
    return { feverIntervals: intervals };
  }
  return { observe, finish };
}
