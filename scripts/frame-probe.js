// AeroBeat long-frame probe (aerobeat-web-assembly-dh12e). One file, no imports, no fixtures: paste it into
// a console, pass it to page.evaluate, or add it as an init script. It observes only.
//
//   Console / DevTools:   paste the whole file, then
//                           __frameProbe.start()
//                           __frameProbe.mark('tuned in')            // optional notes
//                           copy(JSON.stringify(__frameProbe.report()))
//   Playwright over CDP (real Quest, installed site; page.evaluate is not blocked by the page's CSP):
//                           const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
//                           const page = browser.contexts()[0].pages().find(p => p.url().includes('aerobeat'));
//                           await page.evaluate(readFileSync('scripts/frame-probe.js', 'utf8'));
//                           await page.evaluate(() => window.__frameProbe.start());
//                           // play a station in VR through at least one whole between-song countdown
//                           const report = await page.evaluate(() => window.__frameProbe.report());
//                           writeFileSync('frames.json', JSON.stringify(report));
//   Before the page loads: context.addInitScript({ path }) then addInitScript(() => __frameProbe.start()).
//
// Inject before or after Enter VR; a reload removes it. start() clears earlier data. report() does not stop
// recording; stop() does. report({ raw: true }) adds every frame and every phase sample.
//
// Recorded: XR frame and window rAF intervals (workMs: the app's frame callback time inside the interval), per-frame WebGL and 2D canvas
// calls, long tasks and long animation frames, slow calls (renderer methods, chart configure, JSON.parse,
// audio decode, media load) and the app phase. Phases come from window.__integration when present:
// playing, song-end, between-card, next-song-load, waiting, countdown-3/2/1, go, first-second.
// Without it every frame is 'unknown' and only the overall list is useful.
// A gap runs from 2 s before a song stops playing to 1 s after the next one starts.
(() => {
  const w = /** @type {any} */ (window);
  if (w.__frameProbe) return 'frame probe already installed';
  const now = () => performance.now();
  const round = v => Math.round(v * 10) / 10;
  const LONG_MS = 20, SLOW_CALL_MS = 4, SAMPLE_MS = 50, MAX_FRAMES = 200000, MAX_EVENTS = 20000;
  const fresh = () => ({ xr: [], win: [], samples: [], tasks: [], loaf: [], calls: [], marks: [], sampleCost: 0 });
  let data = fresh(), on = false, timer = 0, run = 0, startedAt = 0;
  /** Cumulative counters; each frame stream records what changed since its own previous frame. */
  const totals = Object.create(null);
  const bump = (key, by = 1) => { totals[key] = (totals[key] ?? 0) + by; };
  const push = (list, item, max = MAX_EVENTS) => { if (list.length < max) list.push(item); };
  const errors = new Set();
  const safe = fn => { try { return fn(); } catch (e) { errors.add(String(e?.message ?? e)); } };

  function slowCall(name, start, min = SLOW_CALL_MS) {
    const end = now();
    if (!on || end - start < min) return;
    push(data.calls, { name, start: round(start), ms: round(end - start) });
    safe(() => performance.measure(`probe:${name}`, { start, end }));
  }
  /** Replace target[key] with a wrapper made from the original; once per target. */
  function wrap(target, key, make) {
    const original = target?.[key];
    if (typeof original !== 'function' || original.__probe) return;
    const wrapped = make(original);
    wrapped.__probe = true;
    safe(() => { target[key] = wrapped; });
  }

  // ---------- WebGL and 2D canvas calls ----------
  const TIMED = ['linkProgram', 'compileShader', 'getProgramParameter', 'getShaderParameter', 'texImage2D', 'texSubImage2D', 'texImage3D', 'texStorage2D',
    'compressedTexImage2D', 'compressedTexSubImage2D', 'generateMipmap', 'bufferData', 'readPixels', 'getError', 'clientWaitSync', 'finish'];
  const COUNTED = ['createTexture', 'createProgram', 'createBuffer', 'createFramebuffer'];
  function hookGl() {
    for (const type of [w.WebGL2RenderingContext, w.WebGLRenderingContext]) {
      const proto = type?.prototype;
      if (!proto) continue;
      for (const key of COUNTED) wrap(proto, key, f => function (...a) { bump(key); return f.apply(this, a); });
      for (const key of TIMED) wrap(proto, key, f => function (...a) {
        const t = now();
        try { return f.apply(this, a); } finally { const ms = now() - t; bump(key); bump(`${key}Ms`, ms); if (ms >= SLOW_CALL_MS) slowCall(`gl.${key}`, t); }
      });
    }
    for (const type of [w.CanvasRenderingContext2D, w.OffscreenCanvasRenderingContext2D]) {
      for (const key of ['fillText', 'drawImage', 'getImageData']) wrap(type?.prototype, key, f => function (...a) { bump(key); return f.apply(this, a); });
    }
  }

  // ---------- suspect functions ----------
  function hookPlatform() {
    wrap(JSON, 'parse', f => function (...a) { const t = now(); try { return f.apply(this, a); } finally { slowCall(`JSON.parse ${String(a[0]).length} chars`, t); } });
    wrap(w.BaseAudioContext?.prototype, 'decodeAudioData', f => function (...a) {
      const t = now(), result = f.apply(this, a), done = () => slowCall('audio.decodeAudioData (async)', t, 0);
      result?.then?.(done, done);
      return result;
    });
    for (const key of ['load', 'play']) wrap(w.HTMLMediaElement?.prototype, key, f => function (...a) { const t = now(); try { return f.apply(this, a); } finally { slowCall(`media.${key}`, t, 0); } });
  }
  const RENDERER = ['attach', 'attachHosted', 'startHostedFlat', 'startXrPresentation', 'prepareGameplayPrograms', 'setTheme', 'setEnvironmentAsset', 'setXrHud', 'setXrFade',
    'clear', 'renderGameplayScene', 'renderGameplayFrameWithCursorsAndEquipment'];
  const GAME = ['configureGameplayFromContent', 'bindKneeRuntimeContent', 'joinLateStationSong', 'publish'];
  function timed(target, prefix, keys) {
    for (const key of keys) wrap(target, key, f => function (...a) {
      const t = now(), result = f.apply(this, a);
      slowCall(`${prefix}.${key}`, t);
      if (typeof result?.then === 'function') { const done = () => slowCall(`${prefix}.${key} (async)`, t, 50); result.then(done, done); }
      return result;
    });
  }

  // ---------- phases ----------
  let was = { state: null, playingSince: 0, counted: false };
  function sample() {
    const t = now();
    safe(() => {
      const x = w.__integration;
      if (!x?.game?.graph) return;
      timed(x.game.graph.renderer, 'renderer', RENDERER);
      timed(x.game, 'game', GAME);
      const g = x.game.graph.gameplay.getSnapshot(), state = g.session.state, playlistRun = x.state.run, route = x.round5?.route ?? null;
      const count = g.countdown?.value;
      let phase;
      if (state === 'playing') {
        if (was.state !== 'playing') { was.playingSince = t; was.counted = was.state === 'countdown'; }
        const age = t - was.playingSince;
        phase = was.counted && age < 250 ? 'go' : age < 1000 ? 'first-second' : 'playing';
      } else if (state === 'countdown') phase = typeof count !== 'number' ? 'countdown' : count > 0 ? `countdown-${Math.ceil(count)}` : 'go';
      else if (x.state.mode !== 'game') phase = `menu:${route}`;
      else if (playlistRun?.preparation) phase = 'next-song-load';
      else if (state === 'completed') phase = 'song-end';
      else if (String(state).startsWith('paused')) phase = 'paused';
      else phase = route === 'between' ? 'between-card' : 'waiting';
      was.state = state;
      push(data.samples, { t: round(t), phase, state, route, slot: playlistRun?.playlist?.station?.slot ?? null, count: count ?? null }, MAX_FRAMES);
    });
    data.sampleCost = Math.max(data.sampleCost, now() - t);
  }

  // ---------- frames ----------
  function stream(list) {
    let last = null, seen = Object.assign(Object.create(null), totals), current = null, run_ = 0;
    return (time, key) => {
      if (run_ !== run) { run_ = run; last = current = null; seen = Object.assign(Object.create(null), totals); }
      if (current && current.time === time && current.key === key) return current; // another callback of the same frame
      const t = now(), calls = {};
      for (const name in totals) { const d = totals[name] - (seen[name] ?? 0); if (d) calls[name] = round(d); seen[name] = totals[name]; }
      // The first frame of a new XR session has no interval.
      const ms = last && last.key === key ? t - last.t : 0;
      // The interval and its calls cover the previous callback, so that callback's time goes with it.
      const work = ms ? last.current.spent : 0;
      current = { time, key, spent: 0, record: { end: round(t), ms: round(ms), work: round(work), ...(Object.keys(calls).length && { calls }) } };
      last = { t, key, current };
      if (ms > 0) push(list(), current.record, MAX_FRAMES);
      return current;
    };
  }
  const xrFrame = stream(() => data.xr), winFrame = stream(() => data.win);
  const xrProtos = new WeakSet();
  function hookXr(proto) {
    if (!proto || xrProtos.has(proto) || typeof proto.requestAnimationFrame !== 'function') return;
    xrProtos.add(proto);
    wrap(proto, 'requestAnimationFrame', f => function (callback) {
      const session = this;
      return f.call(session, function (time, frame) {
        if (!on) return callback.call(this, time, frame);
        const seen = xrFrame(time, session), t = now();
        try { return callback.call(this, time, frame); } finally { seen.spent += now() - t; }
      });
    });
  }
  function hook() {
    hookGl();
    hookPlatform();
    hookXr(w.XRSession?.prototype);
    // A runtime that does not expose XRSession globally: take the prototype from the session itself.
    wrap(navigator.xr, 'requestSession', f => function (...a) { return f.apply(this, a).then(session => { safe(() => hookXr(Object.getPrototypeOf(session))); return session; }); });
  }
  function tick(mine) {
    requestAnimationFrame(time => {
      if (!on || mine !== run) return;
      winFrame(time, 'window');
      tick(mine);
    });
  }

  const observers = [];
  function observe(type, keep) {
    safe(() => {
      if (!w.PerformanceObserver?.supportedEntryTypes?.includes(type)) return;
      const observer = new PerformanceObserver(list => { for (const entry of list.getEntries()) keep(entry); });
      observer.observe({ type, buffered: false });
      observers.push(observer);
    });
  }
  const onSongEnd = () => api.mark('song-end event');

  // ---------- report ----------
  function phaseAt(t) {
    const s = data.samples;
    let lo = 0, hi = s.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (s[mid].t <= t) lo = mid + 1; else hi = mid; }
    return s[lo - 1] ?? null;
  }
  const overlaps = (list, a, b) => list.filter(e => e.start < b && e.start + e.ms > a);
  function describe(f, origin) {
    const start = f.end - f.ms, before = phaseAt(start), after = phaseAt(f.end + SAMPLE_MS);
    const from = before?.phase ?? 'unknown', to = after?.phase ?? 'unknown';
    return { atMs: round(start - origin), ms: f.ms, workMs: f.work, phase: from === to ? from : `${from}>${to}`, slot: after?.slot ?? null, calls: f.calls ?? {},
      longTasks: overlaps(data.tasks, start, f.end), longAnimationFrames: overlaps(data.loaf, start, f.end), slowCalls: overlaps(data.calls, start, f.end) };
  }
  const longest = (frames, a, b, n) => frames.filter(f => f.end > a && f.end - f.ms < b).sort((x, y) => y.ms - x.ms).slice(0, n).map(f => describe(f, a));
  const isPlaying = s => ['playing', 'go', 'first-second'].includes(s.phase) && s.state === 'playing';
  function gaps() {
    const found = [], s = data.samples;
    let lastPlaying = null, between = [];
    const add = (next, end) => {
      const changed = next?.slot !== lastPlaying.slot || between.some(e => ['next-song-load', 'song-end', 'between-card'].includes(e.phase));
      if (!between.length || !changed || between.some(e => e.phase.startsWith('menu:'))) return; // a quit is not a gap
      const a = Math.max(startedAt, lastPlaying.t - 2000), inXr = data.xr.some(f => f.end > a && f.end - f.ms < end);
      const frames = inXr ? data.xr : data.win, mine = frames.filter(f => f.end > a && f.end - f.ms < end);
      found.push({ fromSlot: lastPlaying.slot, toSlot: (next ?? between.at(-1)).slot, complete: Boolean(next), stream: inXr ? 'xr' : 'window',
        startMs: round(a - startedAt), ms: round(end - a), frames: mine.length, longFrames: mine.filter(f => f.ms > LONG_MS).length,
        phases: [...new Set(between.map(e => e.phase))], top: longest(frames, a, end, 5) });
    };
    for (let i = 0; i < s.length; i++) {
      if (!isPlaying(s[i])) { if (lastPlaying) between.push(s[i]); continue; }
      if (lastPlaying && between.length) add(s[i], s[i].t + 1000);
      lastPlaying = s[i]; between = [];
    }
    if (lastPlaying && between.length) add(null, between.at(-1).t);
    return found;
  }
  function summary(list) {
    const ms = list.map(f => f.ms).sort((a, b) => a - b);
    return { frames: ms.length, medianMs: ms[ms.length >> 1] ?? null, p99Ms: ms[Math.floor(ms.length * .99)] ?? null, maxMs: ms.at(-1) ?? null, longFrames: ms.filter(v => v > LONG_MS).length };
  }

  const api = {
    start() {
      api.stop();
      data = fresh(); was = { state: null, playingSince: 0, counted: false }; on = true; run += 1; startedAt = now();
      hook();
      tick(run);
      timer = setInterval(sample, SAMPLE_MS);
      observe('longtask', e => push(data.tasks, { start: round(e.startTime), ms: round(e.duration),
        attribution: (e.attribution ?? []).map(a => ({ name: a.name, type: a.containerType, src: a.containerSrc })) }));
      // Chromium 123+: names the script and function behind a long frame.
      observe('long-animation-frame', e => push(data.loaf, { start: round(e.startTime), ms: round(e.duration), blockingMs: round(e.blockingDuration ?? 0),
        scripts: (e.scripts ?? []).map(s => ({ invoker: s.invoker, fn: s.sourceFunctionName, url: s.sourceURL, char: s.sourceCharPosition, ms: round(s.duration) })) }));
      addEventListener('aerobeat-integration-song-end', onSongEnd);
      return 'frame probe started';
    },
    stop() {
      on = false; clearInterval(timer);
      for (const o of observers.splice(0)) o.disconnect();
      removeEventListener('aerobeat-integration-song-end', onSongEnd);
    },
    mark(label) {
      const t = now();
      push(data.marks, { atMs: round(t - startedAt), t: round(t), label: String(label), phase: phaseAt(t)?.phase ?? 'unknown' });
      safe(() => performance.mark(`probe:${label}`));
    },
    report(options = {}) {
      return { url: location.href, userAgent: navigator.userAgent, startedAt, seconds: round((now() - startedAt) / 1000),
        longFrameOverMs: LONG_MS, maxSampleCostMs: round(data.sampleCost), xr: summary(data.xr), window: summary(data.win), gaps: gaps(),
        longest: longest(data.xr.length ? data.xr : data.win, startedAt, now(), 20), longTasks: data.tasks, slowCalls: data.calls, marks: data.marks,
        probeErrors: [...errors], ...(options.raw && { raw: { xr: data.xr, window: data.win, samples: data.samples, longAnimationFrames: data.loaf } }) };
    },
  };
  w.__frameProbe = api;
  return 'frame probe installed; call __frameProbe.start()';
})();
