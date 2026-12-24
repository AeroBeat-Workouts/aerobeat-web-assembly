// Score bot planner (test-only). Pure: no DOM, no game imports, no closures, so the
// same function source also runs inside the page (installScoreBot injects it).
//
// planOutcome(notes, target) chooses which judged targets to hit so the song lands
// the requested Results grade and Fever result.
//   notes:  [{ id, ms }] — every judged target (Flow notes, Boxing punches and guards)
//   target: { grade: 'S'|'A+'|'A'|'B'|'C'|'D'|'E' } or { accuracy: 0..100 },
//           fever: 'kept' | 'lost' | undefined (don't care)
// Game rules mirrored here (Latest 2776dabd):
//   accuracy = 100 * hits / (hits + misses); bands E <60 ≤ D <70 ≤ C <80 ≤ B <90 ≤ A <95 ≤ A+;
//   S = 100% with no misses and no bomb/wall hits (web-ui workout-grade.js).
//   Fever is on while combo >= 8; kept = on for >= 50% of the first-to-last note span
//   (song-fever.js, workout-result.js). Any miss resets combo.
export function planOutcome(notes, target = {}) {
  const BANDS = { S: [100, 100], 'A+': [95, 100], A: [90, 95], B: [80, 90], C: [70, 80], D: [60, 70], E: [0, 60] };
  const sorted = [...notes].sort((a, b) => a.ms - b.ms || (a.id < b.id ? -1 : 1));
  const n = sorted.length;
  if (!n) return { hit: [], miss: [], hits: 0, misses: 0, accuracy: null, feverShare: null, grade: null, feasible: false, reason: 'no judged targets' };
  let wanted;
  if (target.grade !== undefined) {
    const band = BANDS[target.grade === 'F' ? 'E' : target.grade];
    if (!band) throw new Error(`Unknown grade ${target.grade}`);
    // Aim at the middle of the band so a stray real miss or extra hit stays inside it.
    wanted = target.grade === 'S' ? 100 : target.grade === 'A+' ? 97.5 : target.grade === 'E' || target.grade === 'F' ? 30 : (band[0] + band[1]) / 2;
  } else wanted = Number(target.accuracy);
  if (!(wanted >= 0 && wanted <= 100)) throw new Error('Target accuracy must be 0..100');
  const hits = wanted >= 100 ? n : Math.min(n - 1, Math.max(0, Math.round(n * wanted / 100)));
  const first = sorted[0].ms, span = sorted[n - 1].ms - first;
  // A hit run [a, b) of note indexes; fever covers from its 8th note to the next miss.
  const simulate = hitSet => {
    let combo = 0, on = null, time = 0;
    for (let i = 0; i < n; i++) {
      if (hitSet[i]) { combo++; if (combo >= 8 && on === null) on = sorted[i].ms; }
      else { if (on !== null) time += sorted[i].ms - on; on = null; combo = 0; }
    }
    if (on !== null) time += sorted[n - 1].ms - on;
    return span > 0 ? time / span : 0;
  };
  // Spread `count` misses evenly across index range [a, b).
  const spread = (set, a, b, count) => {
    const len = b - a; if (count <= 0 || len <= 0) return;
    for (let k = 0; k < count; k++) set[a + Math.min(len - 1, Math.floor((k + 0.5) * len / count))] = false;
  };
  const build = windowEnd => {
    // Notes [0, windowEnd) are one unbroken hit run; the rest share the misses evenly.
    const set = new Array(n).fill(true);
    const misses = n - hits, outside = n - windowEnd;
    if (misses > outside) return null;
    if (windowEnd < n && misses > 0) { set[windowEnd] = false; spread(set, windowEnd + 1, n, misses - 1); }
    return set;
  };
  let best = null;
  const fever = target.fever;
  if (hits === n) best = new Array(n).fill(true);
  else {
    // Try every window length; keep the first that meets the Fever goal with a margin.
    const candidates = [];
    for (let w = 0; w <= n; w++) { const set = build(w); if (set) candidates.push({ w, set, share: simulate(set) }); }
    const ok = c => fever === 'kept' ? c.share >= 0.6 : fever === 'lost' ? c.share <= 0.44 : true;
    // Kept: the shortest window that clears 60%. Lost / any: the shortest window (most spread).
    best = (candidates.find(ok) ?? null)?.set ?? null;
    if (!best) {
      const fallback = fever === 'kept' ? candidates.reduce((m, c) => (c.share > m.share ? c : m)) : candidates.reduce((m, c) => (c.share < m.share ? c : m));
      return finish(fallback.set, false, `Fever ${fever} is not reachable at ${wanted}% on this chart`);
    }
  }
  return finish(best, true, null);
  function finish(set, feasible, reason) {
    const hit = [], miss = [];
    for (let i = 0; i < n; i++) (set[i] ? hit : miss).push(sorted[i].id);
    const accuracy = 100 * hit.length / n;
    const letter = accuracy >= 100 ? 'S' : ['E', 'D', 'C', 'B', 'A', 'A+'][[0, 60, 70, 80, 90, 95].findLastIndex(min => accuracy >= min)];
    return { hit, miss, hits: hit.length, misses: miss.length, accuracy, feverShare: simulate(set), grade: letter, feasible, reason };
  }
}
