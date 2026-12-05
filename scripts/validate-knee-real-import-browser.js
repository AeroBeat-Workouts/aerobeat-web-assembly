// @ts-check
// Connection-only: parent owns the existing built URL/browser, 16 GiB admission
// and cleanup. Exactly Flow + Boxing, VR Both Normal. No fixture, interception,
// package upload, fake analysis/CV, clock seek, calibration or score mutation.
// IWER controller input is emulated functional evidence, NOT human acceptance.
// Native UI currently has no difficulty picker: require its actual selection to
// be Hard, and recheck after native adaptive Start. Never force a package/rating.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isExpectedReadPixelsWarning, isExpectedPlaycanvasMeshWarning } from './readpixels-console-policy.js';

const env = process.env;
const url = env.AEROBEAT_TEST_URL;
const ws = env.AEROBEAT_E2E_BROWSER_WS ?? env.AEROBEAT_BROWSER_WS;
assert.ok(url && ws && env.AEROBEAT_IWER, 'Provide built AEROBEAT_TEST_URL, existing AEROBEAT_E2E_BROWSER_WS and AEROBEAT_IWER bundle');
assert.ok(!env.AEROBEAT_KNEE_PACKAGE_URL, 'Real import only: do not provide a fixture package URL');
const output = path.resolve(env.AEROBEAT_OUT ?? '.tmp/knee-real-import');
mkdirSync(output, { recursive: true });
const module = await import(env.AEROBEAT_PLAYWRIGHT_MODULE ? pathToFileURL(path.resolve(env.AEROBEAT_PLAYWRIGHT_MODULE)).href : 'playwright');
const chromium = module.chromium ?? module.default?.chromium;
const browser = await chromium.connect(ws);
const phases = { prepareStartMs: 64800, holdStartMs: 66800, descentStartMs: 67400, contactMs: 68000, recoveryEndMs: 68800 };
const report = { builtUrl: url, evidence: 'native BeatSaver6b55 import/Start, naturally elapsed real song, IWER controllers; NOT physical/human or visual-fidelity acceptance', cases: [] };
const save = () => writeFileSync(path.join(output, 'result.json'), JSON.stringify(report, null, 2));

// Read-only product observations. Do not return song bytes or the full chart.
async function observe(game) {
  return game.evaluate(g => {
    const content = g.graph.content.getSnapshot(), snapshot = g.graph.gameplay.getSnapshot();
    const configuration = g.activeGameplayConfiguration;
    const event = configuration?.resolvedEvents.find(e => e.kneeHandSequence);
    const input = g.xrEquipment?.frame?.input ?? g.graph.input.getSnapshot();
    const prepared = g.preparedKneeContent;
    return {
      session: snapshot.session, safety: snapshot.safety,
      scorePartitions: snapshot.scorePartitions,
      kneeJudgements: snapshot.judgements.filter(j => j.eventId === event?.eventId),
      sequences: snapshot.kneeHandSequences,
      rendererSequences: g.rendererFrame().kneeHandSequences,
      inputOwner: g.xrEquipment?.frame?.input ? 'native-xr-frame' : 'camera-input-service',
      sessionInputKind: g.sessionInputKind, xrPresenting: g.graph.renderer.describe().xr?.presenting,
      sourceIdentity: input.sourceIdentity, tracking: input.tracking,
      latestEvidence: input.latestEvidence,
      content: { packageId: content.packageId, packageHash: content.packageHash, variant: content.selectedVariant, eventCount: content.resolvedEvents.length },
      musicalVariants: g.graph.content.getMusicalVariants(),
      active: configuration ? { variant: configuration.selectedVariant, eventCount: configuration.resolvedEvents.length, event } : null,
      calibration: { id: g.xrPresentation?.playCalibrationId, value: g.xrPresentation?.calibration },
      setup: g.desiredGameSetup?.kneeStrikesEnabled, modifiers: g.getWorkoutModifiersSnapshot(),
      prepared: prepared ? { inputKind: prepared.inputKind, canonicalCount: prepared.canonical.resolvedEvents.length, boundCount: prepared.bound?.resolvedEvents.length } : null,
      audio: g.graph.audio.getStatus(), lastError: g.lastError,
      adaptiveNote: g.adaptiveNote, visibility: document.visibilityState
    };
  });
}

try {
  for (const mode of ['flow', 'boxing']) {
    const row = { id: `${mode}-vr-both-normal`, screenshots: [], states: {}, failure: null, noise: [], requests: [] };
    report.cases.push(row);
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    const game = page.locator('aero-game');
    page.on('pageerror', error => { if (row.noise.length < 100) row.noise.push(error.stack ?? error.message); });
    page.on('console', message => {
      const type = message.type(), location = message.location();
      if (['warning', 'error'].includes(type) && !isExpectedReadPixelsWarning(type, message.text(), location.url, location.lineNumber, location.columnNumber, url) && !isExpectedPlaycanvasMeshWarning(type, message.text()) && row.noise.length < 100) row.noise.push(`${type}:${message.text()}`);
    });
    page.on('response', response => {
      // Network metadata only; no response bodies, signed queries or song copies.
      const requestUrl = new URL(response.url());
      if (/beatsaver\.(com|net)$/u.test(requestUrl.hostname) && row.requests.length < 64) row.requests.push({ url: `${requestUrl.origin}${requestUrl.pathname}`, status: response.status() });
    });
    const shot = async (label, minimumMs = null, maximumMs = null) => {
      const before = await observe(game);
      if (minimumMs !== null) assert.ok(before.session.timelinePositionMs >= minimumMs && before.session.timelinePositionMs < maximumMs, `${label}: missed natural capture window`);
      const filename = path.join(output, `${row.id}-${label}.png`);
      await page.screenshot({ path: filename });
      const after = await observe(game);
      row.states[label] = before;
      row.screenshots.push({ label, path: filename, beforeMs: before.session.timelinePositionMs, afterMs: after.session.timelinePositionMs });
      save();
      return before;
    };
    const waitAt = async at => page.waitForFunction(at => {
      const g = document.querySelector('aero-game');
      return g?.graph?.gameplay.getSnapshot().session.timelinePositionMs >= at;
    }, at, { timeout: 120000, polling: 'raf' });
    try {
      await page.addInitScript({ content: `${readFileSync(env.AEROBEAT_IWER, 'utf8')}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest2); d.installRuntime({forceInstall:true}); d.position.set(0,1.7,0); d.controllers.left.position.set(-.75,1.45,-.05); d.controllers.right.position.set(.75,1.45,-.05); window.__realKneeDevice=d; })();` });
      const response = await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      assert.ok(response?.ok(), 'assigned built page loaded');
      await page.waitForFunction(() => Boolean(document.querySelector('aero-game')?.graph), null, { timeout: 60000 });
      if (!await game.evaluate(g => g.menuOpen)) await game.locator('[data-role="menu-button"]').click();
      await shot('menu');
      const music = game.locator('aero-beatsaver-browser');
      // Native search is text search, not getMapById. Match the known map ID
      // within genuine results for its retained song title; no provider seam.
      await music.getByRole('textbox', { name: 'Search maps' }).fill('The Wall Buunshin');
      await music.getByRole('button', { name: 'Search', exact: true }).click();
      await music.locator("[part='result'] input[value='6b55' i]").check();
      row.providerSelection = await game.evaluate(g => ({ selectedMapId: g.beatSaverView.selectedMap?.mapId, selectedVersionHash: g.beatSaverView.selectedVersionHash, results: g.beatSaverView.results.map(r => ({ mapId: r.mapId, name: r.name })) }));
      assert.equal(row.providerSelection.selectedMapId?.toLowerCase(), '6b55');
      await music.getByRole('button', { name: 'Download', exact: true }).click();
      await page.waitForFunction(() => {
        const g = document.querySelector('aero-game'), content = g?.graph?.content.getSnapshot();
        return g?.libraryView?.collections.length > 0 && content?.state === 'ready' && g.libraryView.selectedPackageId === content.packageId;
      }, null, { timeout: 180000 });
      row.imported = await game.evaluate(async g => {
        const content = g.graph.content.getSnapshot();
        const collection = g.libraryView.collections.find(c => c.collectionId === g.libraryView.selectedCollectionId);
        const difficulty = collection.difficulties.find(d => d.packageId === content.packageId);
        const loaded = await g.graph.authoring.loadPackage({ key: difficulty.packageKey, packageId: difficulty.packageId });
        return { collectionId: collection.collectionId, difficulties: collection.difficulties.map(d => ({ difficultyId: d.difficultyId, packageId: d.packageId })), difficultyId: difficulty.difficultyId, packageId: content.packageId, packageHash: loaded.handle.packageHash, source: loaded.package.source, audio: loaded.package.song.audio, musicalVariants: loaded.musicalVariants, chartIds: loaded.package.charts.map(c => c.chartId) };
      });
      await shot('import');
      assert.equal(row.imported.source.provider, 'beatsaver');
      assert.equal(row.imported.source.sourceId.toLowerCase(), '6b55');
      assert.equal(row.imported.source.sourceVersionHash, 'e855d1a7b17904322aa3ebaf3bb002421bce568a', 'actual acquired version, not old archive prefix');
      assert.equal(row.imported.difficultyId, 'Hard', 'Native menu has no difficulty picker: non-Hard is a real flow blocker; do not force it');
      assert.equal(row.imported.source.sourceInfoHash, 'sha256:3a0bf0a007729fa0c593a553d552dd6e82ab9e146ed0db657ab2f5c7f473d8da');
      assert.equal(row.imported.source.sourceDifficultyHash, 'sha256:4d39c97f36da2064895870c19b88d51394ef15ebf3fb7298f5d6be6fc7a0ea90');
      assert.equal(row.imported.audio.contentHash, 'sha256:beb038528522b98dd48b8d8db456c5258093ac7047dec69590ed2010cf8835af');
      assert.equal(row.imported.musicalVariants?.schemaVersion, 2);
      const plan = row.imported.musicalVariants.kneePlans.find(p => p.hands.join(',') === 'left,right');
      assert.equal(plan?.cues.length, 1); assert.deepEqual(plan.cues[0].phases, phases);
      await game.locator('aero-prototype-selector[scope="gameplay"]').getByRole('radio', { name: mode === 'flow' ? 'Flow' : 'Boxing', exact: true }).check();
      await page.waitForFunction(mode => document.querySelector('aero-game').graph.content.getSnapshot().selectedVariant?.mode === mode, mode);
      await game.locator('[data-game-setup-field="kneeStrikesEnabled"]').check();
      await page.waitForFunction(() => document.querySelector('aero-game').desiredGameSetup.kneeStrikesEnabled === true);
      row.beforeStart = await observe(game);
      assert.equal(row.beforeStart.musicalVariants?.schema, 'aerobeat.musical-variants', 'normal UI selection must retain runtime musical annotations');
      assert.equal(row.beforeStart.musicalVariants?.schemaVersion, 2, 'normal UI selection must retain runtime schema2 knee plans');
      const runtimePlan = row.beforeStart.musicalVariants.kneePlans.find(p => p.hands.join(',') === 'left,right');
      assert.equal(runtimePlan?.cues.length, 1, 'runtime must retain the genuine single Both knee cue');
      assert.deepEqual(runtimePlan.cues[0].phases, phases, 'runtime Both cue must retain its genuine song phases');
      const { locked, ...modifiers } = row.beforeStart.modifiers;
      assert.deepEqual(modifiers, { seated: false, oneHanded: null, speed: 1, mirror: false, noObstacles: false, noBombs: false }, 'fresh native Both Normal choices');
      await shot('configured');
      // Play in VR is the existing gesture that enters XR and starts native Play.
      // Begin with resting hands so the real calibration checklist can be captured.
      await page.evaluate(() => { const d = window.__realKneeDevice; d.controllers.left.position.set(-.3,1.1,-.1); d.controllers.right.position.set(.3,1.1,-.1); });
      await game.locator('[data-role="vr-play-button"]').click();
      await page.waitForFunction(() => document.querySelector('aero-game').graph.gameplay.getSnapshot().session.state === 'calibrating', null, { timeout: 90000 });
      await shot('calibration');
      await page.evaluate(() => { const d = window.__realKneeDevice; d.controllers.left.position.set(-.75,1.45,-.05); d.controllers.right.position.set(.75,1.45,-.05); });
      await page.waitForFunction(() => {
        const g = document.querySelector('aero-game');
        return g.xrPresentation?.playCalibrationId && g.graph.gameplay.getSnapshot().session.state === 'playing';
      }, null, { timeout: 90000 });
      row.bound = await observe(game);
      assert.ok(row.bound.active?.event?.kneeHandSequence, 'native calibration and Start succeeded, but active gameplay has no bound knee hand sequence');
      assert.equal(row.bound.sessionInputKind, 'xr');
      assert.equal(row.bound.xrPresenting, true);
      assert.equal(row.bound.inputOwner, 'native-xr-frame');
      assert.match(row.bound.sourceIdentity, /^xr-play-source:/u);
      assert.equal(row.bound.prepared?.inputKind, 'xr');
      assert.equal(row.bound.content.packageId, row.imported.packageId, 'adaptive Start must still select actual Hard');
      assert.equal(row.bound.active.variant.rulesetId, mode === 'flow' ? 'flow_colliders_v1' : 'boxing_collider_vr_v1');
      assert.ok(row.bound.active.variant.modifierIds.includes('knee_drop_upper_body_v1'));
      assert.equal(row.bound.active.variant.ranked, false); assert.equal(row.bound.active.variant.localOnly, true);
      assert.deepEqual(row.bound.active.event.hands, ['left', 'right']);
      assert.deepEqual(row.bound.active.event.phases, phases);
      row.preservation = await game.evaluate(g => {
        const base = g.preparedKneeContent.base, bound = g.activeGameplayConfiguration;
        const knees = bound.resolvedEvents.filter(e => e.kneeHandSequence);
        const ordinary = bound.resolvedEvents.filter(e => !e.kneeHandSequence);
        // Composition intentionally assigns a new local-only score identity.
        // Compare by event ID with only that variantId normalized back to base.
        const originals = new Map(base.resolvedEvents.map(e => [e.eventId, e]));
        const unchanged = ordinary.length === originals.size && ordinary.every(e => {
          const original = originals.get(e.eventId);
          return original && JSON.stringify({ ...e, variantId: original.variantId }) === JSON.stringify(original);
        });
        return { ordinaryCount: base.resolvedEvents.length, composedCount: bound.resolvedEvents.length, kneeCount: knees.length, unchanged, baseVariant: base.selectedVariant, composedVariant: bound.selectedVariant };
      });
      assert.equal(row.preservation.kneeCount, 1);
      assert.equal(row.preservation.composedCount, row.preservation.ordinaryCount + 1);
      assert.equal(row.preservation.unchanged, true, 'no ordinary source events culled/retimed');
      // Only IWER hardware inputs are written. Geometry, clock, reducers and score
      // remain read-only. This is the existing scored-play XR transform unchanged.
      await game.evaluate(g => {
        const trace = []; window.__realKneeTrace = trace;
        window.__realKneeMotion = setInterval(() => {
          const snapshot = g.graph.gameplay.getSnapshot(), t = snapshot.session.timelinePositionMs;
          const event = g.activeGameplayConfiguration?.resolvedEvents.find(e => e.kneeHandSequence);
          const c = g.xrPresentation?.calibration, d = window.__realKneeDevice;
          if (!event || !c || snapshot.session.state !== 'playing') return;
          if (t < event.phases.prepareStartMs) {
            d.controllers.left.position.set(-.3,1.1,-.1); d.controllers.right.position.set(.3,1.1,-.1); return;
          }
          if (t > event.phases.recoveryEndMs + 300) return;
          const progress = Math.max(0, Math.min(1, (t - event.phases.descentStartMs) / (event.phases.contactMs - event.phases.descentStartMs)));
          for (const hand of event.hands) {
            const [a,b] = event.kneeHandSequence.trails[hand], x = a.x + (b.x-a.x)*progress, y = a.y + (b.y-a.y)*progress;
            const right = (x-1.5)*c.cellMetres, forward = c.hitPlaneDistanceM, cos = Math.cos(c.facingYawRad), sin = Math.sin(c.facingYawRad);
            d.controllers[hand].position.set(c.bodyCentreM.x+right*cos-forward*sin,c.shoulderHeightM+(y-1)*c.cellMetres,c.bodyCentreM.z-right*sin-forward*cos);
          }
          if (trace.length < 512) trace.push({ t, progress, sequence: snapshot.kneeHandSequences.find(s => s.eventId === event.eventId), judgements: snapshot.judgements.filter(j => j.eventId === event.eventId), input: g.xrEquipment?.frame?.input });
        }, 16);
      });
      await shot('started');
      await waitAt(phases.prepareStartMs + 200);
      const prepared = await shot('prepare', phases.prepareStartMs, phases.holdStartMs);
      const shared = prepared.sequences.find(s => s.eventId === row.bound.active.event.eventId);
      assert.ok(shared); assert.deepEqual(prepared.rendererSequences.find(s => s.eventId === shared.eventId), shared, 'native renderer and judge share cue state');
      await waitAt(phases.holdStartMs + 40); await shot('hold', phases.holdStartMs, phases.descentStartMs);
      await waitAt(phases.descentStartMs + 160); await shot('descent', phases.descentStartMs, phases.contactMs);
      await waitAt(phases.contactMs); await shot('contact', phases.contactMs, phases.recoveryEndMs);
      await waitAt(phases.recoveryEndMs + 100);
      row.after = await shot('scored');
      const judgements = row.after.kneeJudgements;
      assert.equal(judgements.length, 1, 'exactly one native knee judgement');
      assert.equal(judgements[0].result, 'hit');
      assert.equal(judgements[0].rulesetId, row.bound.active.variant.rulesetId);
      assert.equal(judgements[0].shadow === true, false);
      assert.ok(['great', 'good'].includes(judgements[0].tier));
      const score = state => state.scorePartitions.reduce((sum,p) => sum + Number(p.score ?? 0), 0);
      row.scoreDelta = score(row.after) - score(prepared);
      assert.equal(row.scoreDelta, judgements[0].tier === 'great' ? 100 : 50, 'real native knee awarded the unchanged score');
      assert.deepEqual(row.noise, [], 'unexpected built-browser warnings/errors');
      console.log(`ORACLE knee-real-import ${row.id} PASS ${JSON.stringify({ eventId: row.bound.active.event.eventId, scoreDelta: row.scoreDelta })}`);
    } catch (error) {
      row.failure = error.stack ?? String(error);
      row.failureState = await observe(game).catch(e => ({ captureError: String(e) }));
      const filename = path.join(output, `${row.id}-failed.png`);
      await page.screenshot({ path: filename }).then(() => row.screenshots.push({ label: 'failed', path: filename })).catch(() => {});
      console.error(`ORACLE knee-real-import ${row.id} FAIL ${row.failure}`);
    } finally {
      row.trace = await page.evaluate(() => { clearInterval(window.__realKneeMotion); return window.__realKneeTrace ?? []; }).catch(e => ({ captureError: String(e) }));
      save();
      await context.close(); // closes only this driver's isolated context
    }
  }
} finally {
  await browser.close(); // disconnect Playwright client; parent owns launchServer
}
assert.equal(report.cases.length, 2);
assert.ok(report.cases.every(row => row.failure === null), 'real-import cases failed; inspect result.json');
