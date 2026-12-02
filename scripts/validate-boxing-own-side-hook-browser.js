// @ts-check
// 0.1.1 own-side Boxing hooks (m5ix.23) through the REAL connected <aero-game>
// scored Play: fake camera/CV + audio transport only (scored-play fixture);
// measured wrists go through calibrated input, the production equipment spline
// and the shipped webcam judge (direction-only hooks: inward share >= 0.4 of
// the glove's 2D travel around first contact, no start cell). Vite dev server,
// direct embedding at 844x390.
//
// Usage (one browser at a time on this machine; /tmp may be a private per-shell
// tmpfs, so also hold the shared lock on the work volume):
//   flock /tmp/aerobeat-browser.lock flock /home/derrick/.dsh/projects/aerobeat/.wt-m5ix23/logs/browser.lock node scripts/validate-boxing-own-side-hook-browser.js
// Needs clean, pinned sibling checkouts (vite.config.js enforces release provenance).
// Optional: AEROBEAT_HOOK_SCREENSHOT=/abs/path.png (default ../logs/webcam-own-side-hook.png)
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { createServer as createViteServer } from 'vite';
import { isExpectedReadPixelsWarning, isExpectedPlaycanvasMeshWarning } from './readpixels-console-policy.js';

const screenshotPath = path.resolve(process.env.AEROBEAT_HOOK_SCREENSHOT ?? path.join(process.cwd(), '..', 'logs', 'webcam-own-side-hook.png'));
const serverOptions = { host: '127.0.0.1', port: 0, hmr: false, watch: null };
const vite = await createViteServer({ appType: 'spa', configFile: 'vite.config.js', logLevel: 'error', server: serverOptions });
let browser;
try {
  await vite.listen();
  const url = vite.resolvedUrls?.local?.[0];
  assert(url, 'vite dev URL unavailable');
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage(), noise = [];
    page.on('pageerror', error => noise.push(`pageerror:${error.message}`));
    page.on('console', message => {
      const type = message.type(), location = message.location();
      if (['warning', 'error'].includes(type) && !isExpectedReadPixelsWarning(type, message.text(), location.url, location.lineNumber, location.columnNumber, url) && !isExpectedPlaycanvasMeshWarning(type, message.text())) noise.push(`${type}:${message.text()}`);
    });
    await page.goto(url, { waitUntil: 'networkidle' });
    const game = page.locator('aero-game');
    await game.waitFor();

    // Cases: each its own authored event, several seconds apart. Velocities
    // are judge-space WU per song ms; the sweep passes through the target
    // center at (beat + passMs), from beat-130 to beat+134 ms. Contact is z-gated to ~[-48,+65] ms around the
    // beat, and the judge reads the glove's spline motion +/-75 ms around the
    // first contact.
    const cases = [
      { id: 'hook-left-inward', type: 'hook_left', cell: 5, at: 6000, hand: 'left', vx: 0.0025, vy: 0, hit: true },
      { id: 'hook-right-inward-diagonal', type: 'hook_right', cell: 6, at: 10000, hand: 'right', vx: -0.0025, vy: 0.003, hit: true },
      { id: 'hook-left-outward', type: 'hook_left', cell: 5, at: 14000, hand: 'left', vx: -0.0025, vy: 0, hit: false },
      { id: 'hook-left-still', type: 'hook_left', cell: 5, at: 18000, hand: 'left', vx: 0, vy: 0, hit: false },
      { id: 'hook-left-vertical', type: 'hook_left', cell: 5, at: 22000, hand: 'left', vx: 0.0005, vy: 0.003, hit: false }
    ];

    // Phase 1: install the scored Play fixture, select, start, calibrate.
    const setup = await game.evaluate(async (element, cases) => {
      const { installScoredPlayHarness } = await import('/scripts/fixtures/scored-play-browser-harness.js');
      const check = (condition, message) => { if (!condition) throw Error(`Own-side hook: ${message}`); };
      const events = cases.map(row => ({ schema: 'aerobeat/resolved_content_event', version: 3, eventId: row.id, centerTimestampMs: row.at, sourceEventIds: [`source-${row.id}`], appearanceColor: row.hand === 'left' ? '#2693FF' : '#FF4D4D', authoredBeat: { type: row.type, spatialTarget: { targetCell: row.cell, acceptedSubcells: [row.cell * 4, row.cell * 4 + 1, row.cell * 4 + 2, row.cell * 4 + 3], sourceCell: -1, entryDirection: row.type === 'hook_left' ? 'right' : 'left' }, timingWindowMs: 180, evidenceFreshnessMs: 150 } }));
      const harness = await installScoredPlayHarness(element, { events, songDurationMs: 26000 });
      window.__ownSideHookHarness = harness;
      await harness.waitForAssets();
      await harness.selectChart();
      await harness.setSetup({ spawnDistanceOverrideEnabled: true, spawnDistanceOverrideWorldUnits: 20 });
      await harness.startPlay();
      await harness.calibrate();
      check(element.activeSessionSetup?.enforceAuthoredDirection === true, 'scored Play must run with authored direction enforced');
      // Calibration's 15fps measurement clock can run ahead of wall time; let
      // wall time catch up so later measured frames are current, not future.
      while (performance.now() <= element.latestPoseTimestampMs + 20) await new Promise(resolve => setTimeout(resolve, 50));
      return { calibration: harness.graph.input.getSnapshot().calibration.state, bounds: harness.graph.input.getSnapshot().calibration.bounds, setup: { enforceAuthoredDirection: element.activeSessionSetup.enforceAuthoredDirection, timingWindowMs: element.activeSessionSetup.timingWindowMs, boxingColliderVolume: element.activeSessionSetup.boxingColliderVolume } };
    }, cases);

    // Phase 2: own-side hook target approaching for the evidence screenshot.
    const approach = await game.evaluate(async (element, first) => {
      const harness = window.__ownSideHookHarness, graph = harness.graph;
      const bounds = graph.input.getSnapshot().calibration.bounds;
      // Inverse of the input/equipment mapping: evidence anchor (calibrated,
      // unmirrored) a -> judge X = 4a - 0.5, judge Y = 2.5 - 3a; the fixture
      // feeds MIRRORED camera landmarks, hence 1 - ... (same as corpse-fade).
      const wrist = (x, y) => ({ x: 1 - (bounds.left + (x + .5) / 4 * (bounds.right - bounds.left)), y: bounds.top + (2.5 - y) / 3 * (bounds.bottom - bounds.top) });
      const neutral = { leftWrist: wrist(-.4, -.4), rightWrist: wrist(3.4, -.4), nose: { x: .5, y: .2 } };
      await harness.seekSong(first.at - 1500, neutral);
      await harness.seekSong(first.at - 900, neutral);
      const target = element.rendererFrame().targets.find(entry => entry.id === first.id);
      const icons = graph.renderer.lastModel.objects.filter(object => object.targetId === first.id);
      graph.renderer.manualTick();
      return { target: target ? { id: target.id, kind: target.kind, family: target.family, cell: target.cell, heightWorldY: target.heightWorldY } : null, nativeObjects: icons.map(object => object.kind) };
    }, cases[0]);
    assert(approach.target && approach.nativeObjects.length > 0, `own-side hook target not rendered while approaching: ${JSON.stringify(approach)}`);
    mkdirSync(path.dirname(screenshotPath), { recursive: true });
    await page.screenshot({ path: screenshotPath });

    // Phase 3: drive each measured swing through the real scored Play judge.
    const rows = await game.evaluate(async (element, cases) => {
      const harness = window.__ownSideHookHarness, graph = harness.graph;
      const check = (condition, message) => { if (!condition) throw Error(`Own-side hook: ${message}`); };
      try {
        const bounds = graph.input.getSnapshot().calibration.bounds;
        const wrist = (x, y) => ({ x: 1 - (bounds.left + (x + .5) / 4 * (bounds.right - bounds.left)), y: bounds.top + (2.5 - y) / 3 * (bounds.bottom - bounds.top) });
        const safe = { left: { x: -.4, y: -.4 }, right: { x: 3.4, y: -.4 } };
        const pose = (hand, point) => ({ leftWrist: wrist(...(hand === 'left' ? [point.x, point.y] : [safe.left.x, safe.left.y])), rightWrist: wrist(...(hand === 'right' ? [point.x, point.y] : [safe.right.x, safe.right.y])), nose: { x: .5, y: .2 } });
        const neutral = { leftWrist: wrist(safe.left.x, safe.left.y), rightWrist: wrist(safe.right.x, safe.right.y), nose: { x: .5, y: .2 } };
        const score = snapshot => snapshot.scorePartitions.reduce((sum, partition) => sum + Number(partition.score ?? 0), 0);
        const judgeAnchor = hand => {
          const anchor = graph.input.getSnapshot().latestEvidence?.anchors?.find(entry => entry.anchor === `${hand}_wrist`);
          return anchor ? { x: +(anchor.x * 4 - .5).toFixed(4), y: +(2.5 - anchor.y * 3).toFixed(4) } : null;
        };
        const passMs = -30, out = [];
        for (const row of cases) {
          if (graph.gameplay.getSnapshot().session.timelinePositionMs < row.at - 1500) await harness.seekSong(row.at - 1500, neutral);
          await harness.seekSong(row.at - 600, neutral);
          const target = element.rendererFrame().targets.find(entry => entry.id === row.id);
          check(target?.kind === 'punch' && target.cell === row.cell && Number.isFinite(target.heightWorldY), `${row.id}: authored own-side hook target absent: ${JSON.stringify(target)}`);
          // Judge-space target center: column = cell % 4, height from the live
          // Boxer row tuning used by both the renderer and the judge.
          const center = { x: row.cell % 4, y: target.heightWorldY };
          const at = t => ({ x: center.x + row.vx * (t - passMs), y: center.y + row.vy * (t - passMs) });
          const beforeScore = score(graph.gameplay.getSnapshot());
          const samples = [];
          await harness.seekSong(row.at - 400, neutral);
          await harness.seekSong(row.at - 260, neutral);
          // Sweep starts INSIDE the target cell (|offset| <= 0.25 WU of the
          // center along the motion) and stays inside the 4x3 lane.
          for (let t = -130; t <= 134; t += 33) {
            const point = at(t);
            await harness.seekSong(row.at + t, pose(row.hand, point));
            const measured = judgeAnchor(row.hand);
            check(measured && Math.abs(measured.x - point.x) < 1e-3 && Math.abs(measured.y - point.y) < 1e-3, `${row.id}: measured judge-space wrist ${JSON.stringify(measured)} differs from intended ${JSON.stringify(point)}`);
            samples.push({ t, x: +point.x.toFixed(3), y: +point.y.toFixed(3) });
          }
          // Past the Play note deadline (center + 1000 ms) so a non-hit
          // finalizes as a recorded miss.
          await harness.seekSong(row.at + 400, neutral);
          await harness.seekSong(row.at + 1100, neutral);
          await harness.seekSong(row.at + 1200, neutral);
          const snapshot = graph.gameplay.getSnapshot();
          const judgements = graph.gameplay.getJudgements().filter(entry => entry.eventId === row.id && entry.shadow !== true);
          const judgement = judgements[0] ?? null;
          const record = { id: row.id, type: row.type, cell: row.cell, expected: row.hit ? 'hit' : 'miss', result: judgement?.result ?? 'pending', tier: judgement?.tier ?? null, diagnostics: judgement?.diagnostics ?? null, judgements: judgements.length, scoreDelta: score(snapshot) - beforeScore, target: center, sweep: { from: samples[0], to: samples[samples.length - 1], inwardShare: row.vx === 0 && row.vy === 0 ? 0 : +((row.hand === 'left' ? row.vx : -row.vx) / Math.hypot(row.vx, row.vy)).toFixed(3) } };
          out.push(record);
          const detail = JSON.stringify({ record, samples, session: snapshot.session.state });
          check(judgements.length === 1, `${row.id}: expected exactly one non-shadow judgement: ${detail}`);
          if (row.hit) check(judgement.result === 'hit' && record.scoreDelta > 0, `${row.id}: inward own-side hook did not score: ${detail}`);
          else check(judgement.result === 'miss' && record.scoreDelta === 0, `${row.id}: non-inward hook must miss: ${detail}`);
        }
        return out;
      } finally { harness.dispose(); delete window.__ownSideHookHarness; }
    }, cases);
    assert.deepEqual(noise, [], 'source Chromium warnings/errors');
    console.log(`ORACLE boxing-own-side-hook-browser direct PASS ${JSON.stringify({ setup, approach, screenshot: screenshotPath, rows })}`);
  } finally { await context.close(); }
} finally { if (browser) await browser.close(); await vite.close(); }
