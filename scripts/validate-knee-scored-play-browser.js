// @ts-check
// Remote-only ACTUAL built <aero-game> fresh-Start regression. Never builds,
// launches a browser/server, invents calibration, or calls configureContent/advance.
// Flat cases use the existing accessibility runner's explicit CV-OUTPUT seam:
// real fakecam/CV/video/audio still run. This is NOT camera-model/device proof.
// VR uses IWER controller input. Supply a normal playable v2 AEROPKG fixture URL;
// synthetic analyzed candidates are fixture proof, not real musical-analysis proof.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isExpectedReadPixelsWarning, isExpectedPlaycanvasMeshWarning } from './readpixels-console-policy.js';

const env = process.env;
const url = env.AEROBEAT_TEST_URL, packageUrl = env.AEROBEAT_KNEE_PACKAGE_URL;
const ws = env.AEROBEAT_E2E_BROWSER_WS ?? env.AEROBEAT_BROWSER_WS, cdp = env.AEROBEAT_BROWSER_CDP;
assert.ok(url && packageUrl && (ws || cdp), 'Provide the assigned built URL, playable v2 package URL and existing remote browser endpoint');
const inputs = (env.AEROBEAT_INPUTS ?? 'flat').split(',');
const hands = (env.AEROBEAT_HANDS ?? 'both,left,right').split(',');
const seatedCases = (env.AEROBEAT_SEATED_CASES ?? 'normal').split(',');
const mode = env.AEROBEAT_KNEE_MODE ?? 'boxing';
assert.ok(['boxing', 'flow'].includes(mode), 'Unsupported actual knee mode');
assert.ok(inputs.every(x => ['flat', 'vr'].includes(x)) && hands.every(x => ['both', 'left', 'right'].includes(x)) && seatedCases.every(x => ['normal', 'seated'].includes(x)), 'Unsupported case selection');
assert.ok(!inputs.includes('vr') || env.AEROBEAT_IWER, 'VR requires the existing project IWER bundle');
const output = path.resolve(env.AEROBEAT_OUT ?? '.tmp/knee-scored-play'); mkdirSync(output, { recursive: true });
const playwrightModule = await import(env.AEROBEAT_PLAYWRIGHT_MODULE ? pathToFileURL(path.resolve(env.AEROBEAT_PLAYWRIGHT_MODULE)).href : 'playwright');
const chromium = playwrightModule.chromium ?? playwrightModule.default?.chromium;
const browser = cdp ? await chromium.connectOverCDP(cdp) : await chromium.connect(ws);
const report = { builtUrl: url, packageUrl, mode, evidence: 'actual built fresh Start; controlled CV output / IWER input, not physical or untouched-camera proof', cases: [] };

async function installUpperBodyFeed(game, hand) {
  await game.evaluate((g, hand) => {
    const parent = g.parentNode, original = g.serviceGraphFactory;
    g.remove();
    g.serviceGraphFactory = options => {
      const graph = original(options), real = graph.cv, cv = {};
      for (const key of Object.getOwnPropertyNames(real)) {
        const descriptor = Object.getOwnPropertyDescriptor(real, key);
        if (descriptor.get) Object.defineProperty(cv, key, { get: () => real[key], enumerable: true });
        else cv[key] = typeof descriptor.value === 'function' ? (...args) => real[key](...args) : descriptor.value;
      }
      cv.getLatestPoseFrame = () => {
        if (!real.running) return undefined;
        const points = { nose: [.5, .2], left_shoulder: [.35, .4], right_shoulder: [.65, .4], left_elbow: [.2, .4], right_elbow: [.8, .4], left_wrist: [.05, .4], right_wrist: [.95, .4] };
        const session = graph.gameplay.getSnapshot().session;
        const event = g.activeGameplayConfiguration?.resolvedEvents.find(e => e.kneeHandSequence);
        const bounds = graph.input.getCalibrationModel().bounds;
        if (event && bounds && session.state === 'playing') {
          // Ordinary resting arms before the visible cue; no repeated T-pose hold.
          points.left_wrist[1] = points.right_wrist[1] = .58;
          if (session.timelinePositionMs >= event.phases.prepareStartMs) {
            const progress = Math.max(0, Math.min(1, (session.timelinePositionMs - event.phases.descentStartMs) / (event.phases.contactMs - event.phases.descentStartMs)));
            for (const side of event.hands) {
              const trail = event.kneeHandSequence.trails[side];
              if (trail.length !== 2) throw new Error('Update prescribed test motion for a non-linear production trail');
              const x = trail[0].x + (trail[1].x - trail[0].x) * progress;
              const y = trail[0].y + (trail[1].y - trail[0].y) * progress;
              // Input flips camera X into athlete space BEFORE normalizing against these bounds.
              points[`${side}_wrist`] = [1 - (bounds.left + ((x + .5) / 4) * (bounds.right - bounds.left)), bounds.top + ((2.5 - y) / 3) * (bounds.bottom - bounds.top)];
            }
          }
        }
        const names = Object.keys(points).filter(name => hand === 'both' || !name.startsWith(`${hand === 'left' ? 'right' : 'left'}_`) || name.endsWith('_shoulder'));
        window.__kneePoseNames = names;
        const pose = Object.freeze({ sourceId: 'aero.mediapipe.live', timestampMs: performance.now(), mirrored: true,
          landmarks: Object.freeze(names.map(name => Object.freeze({ name, x: points[name][0], y: points[name][1], confidence: .99 }))) });
        window.__kneeMotionClocks.set(pose.timestampMs, { timestampMs: pose.timestampMs, timelinePositionMs: session.timelinePositionMs });
        if (window.__kneeMotionClocks.size > 2048) window.__kneeMotionClocks.delete(window.__kneeMotionClocks.keys().next().value);
        return pose;
      };
      // Read-only public publications, not necessarily distinct reducer advances.
      window.__kneeMotionClocks = new Map(); window.__kneeFrameTrace = []; window.__kneeTraceTruncated = false;
      graph.gameplay.subscribe(snapshot => {
        const event = g.activeGameplayConfiguration?.resolvedEvents.find(e => e.kneeHandSequence), session = snapshot.session;
        if (!event || session.timelinePositionMs < event.phases.prepareStartMs || session.timelinePositionMs > event.phases.recoveryEndMs + 100) return;
        if (window.__kneeFrameTrace.length >= 2048) { window.__kneeTraceTruncated = true; return; }
        const input = graph.input.getSnapshot();
        window.__kneeFrameTrace.push({ session, safety: snapshot.safety,
          input: { sourceIdentity: input.sourceIdentity, latestEvidence: input.latestEvidence,
            calibration: input.calibration, tracking: input.tracking, countdownFrozen: input.countdownFrozen },
          sequence: snapshot.kneeHandSequences.find(s => s.eventId === event.eventId),
          prescribedMotion: window.__kneeMotionClocks.get(input.latestEvidence?.measurementTimestampMs) ?? null });
      });
      return Object.freeze({ ...graph, cv: Object.freeze(cv) });
    };
    parent.append(g);
  }, hand);
}

try {
  for (const input of inputs) for (const hand of hands) for (const seating of seatedCases) {
    const id = `${input}-${hand}-${seating}`, row = { id, checks: [], screenshots: [], failure: null };
    report.cases.push(row);
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, permissions: ['camera'] });
    const page = await context.newPage(), noise = [];
    page.on('pageerror', error => noise.push(error.stack ?? error.message));
    page.on('console', message => {
      const type = message.type(), location = message.location();
      if (['warning', 'error'].includes(type) && !isExpectedReadPixelsWarning(type, message.text(), location.url, location.lineNumber, location.columnNumber, url) && !isExpectedPlaycanvasMeshWarning(type, message.text())) noise.push(`${type}:${message.text()}`);
    });
    try {
      if (input === 'vr') await page.addInitScript({ content: `${readFileSync(env.AEROBEAT_IWER, 'utf8')}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest2); d.installRuntime({forceInstall:true}); d.position.set(0,1.7,0); d.controllers.left.position.set(-.75,1.45,-.05); d.controllers.right.position.set(.75,1.45,-.05); window.__kneeXrDevice=d; })();` });
      const response = await page.goto(url, { waitUntil: 'load', timeout: 60000 }); assert.ok(response?.ok());
      await page.waitForFunction(() => Boolean(document.querySelector('aero-game')?.graph), null, { timeout: 60000 });
      const game = page.locator('aero-game');
      if (input === 'flat') { await installUpperBodyFeed(game, hand); await page.waitForFunction(() => Boolean(document.querySelector('aero-game')?.graph)); }
      await game.evaluate(async (g, options) => {
        // Requires 71's approved importPackage pin: real bytes, real persistence,
        // then the existing collection selection. Never use JSON or a fake handle.
        const response = await fetch(options.packageUrl);
        if (!response.ok) throw new Error(`Playable package HTTP ${response.status}`);
        const imported = await g.graph.authoring.importPackage(new Uint8Array(await response.arrayBuffer()));
        await g.refreshLibrary(undefined, { preferredCollectionId: imported.collection.collectionId });
        const annotations = await g.graph.content.getMusicalVariants();
        if (annotations?.schemaVersion !== 2 || !Array.isArray(annotations.kneePlans)) throw new Error('Normal binary loader did not expose closed v2 knee plans');
        const ruleset = options.mode === 'flow' ? 'flow_colliders_v1' : options.input === 'vr' ? 'boxing_collider_vr_v1' : 'boxing_collider_v1';
        const variant = g.graph.content.getSnapshot().variants.find(v => v.mode === options.mode && v.rulesetId === ruleset && !v.modifierIds.length);
        if (!variant) throw new Error(`No genuine ${ruleset} chart (no relabel/fallback)`);
        await g.selectVariant(variant.variantId);
        await g.setWorkoutModifiers({ seated: options.seating === 'seated', oneHanded: options.hand === 'both' ? null : options.hand, speed: 1, mirror: false });
        const toggle = g.shadowRoot.querySelector('[data-game-setup-field="kneeStrikesEnabled"]');
        if (!toggle) throw new Error('Existing knee choice control missing');
        if (!toggle.checked) { toggle.checked = true; toggle.dispatchEvent(new Event('change', { bubbles: true })); await g.lifecycleIntentTail; }
      }, { packageUrl, input, hand, seating, mode });
      assert.equal(await game.evaluate(g => g.downloadedPlayable()), true, 'real imported library selection must satisfy normal downloaded Start');
      if (input === 'vr') {
        await page.evaluate(hand => { if (hand !== 'both') window.__kneeXrDevice.controllers[hand === 'left' ? 'right' : 'left'].connected = false; }, hand);
        await game.locator('[data-role="vr-play-button"]').click();
      } else await game.evaluate(g => g.startFromMenu('play'));
      await page.waitForFunction(() => document.querySelector('aero-game')?.activeGameplayConfiguration?.resolvedEvents.some(e => e.kneeHandSequence), null, { timeout: 90000 });
      row.bound = await game.evaluate(g => {
        const event = g.activeGameplayConfiguration.resolvedEvents.find(e => e.kneeHandSequence);
        return { event, variant: g.activeGameplayConfiguration.selectedVariant, input: g.graph.input.getSnapshot(), model: g.preparedKneeForContent()?.inputKind === 'xr' ? { calibrationId: g.xrPresentation.playCalibrationId, calibration: g.xrPresentation.calibration } : g.graph.input.getCalibrationModel() };
      });
      assert.equal(row.bound.variant.mode, mode, 'bound knee must retain the genuine selected mode');
      assert.equal(row.bound.variant.rulesetId, mode === 'flow' ? 'flow_colliders_v1' : input === 'vr' ? 'boxing_collider_vr_v1' : 'boxing_collider_v1', 'bound knee must retain its actual mode ruleset');
      assert.deepEqual(row.bound.event.hands, hand === 'both' ? ['left', 'right'] : [hand]);
      assert.ok(row.bound.variant.modifierIds.includes('knee_drop_upper_body_v1') && row.bound.variant.localOnly && row.bound.variant.ranked === false);
      assert.ok(!Object.hasOwn(row.bound.event, 'authoredBeat'));
      row.checks.push('normal Start bound real calibration and distinct local-only identity');
      // IWER prescribes controller motion through the SAME actual calibrated trail.
      if (input === 'vr') await game.evaluate(g => {
        window.__kneeXrMotion = setInterval(() => {
          const event = g.activeGameplayConfiguration?.resolvedEvents.find(e => e.kneeHandSequence), presentation = g.xrPresentation;
          const session = g.graph.gameplay.getSnapshot().session;
          if (!event || !presentation?.playCalibrationId || session.state !== 'playing' || session.timelinePositionMs < event.phases.prepareStartMs) return;
          const c = presentation.calibration, progress = Math.max(0, Math.min(1, (session.timelinePositionMs - event.phases.descentStartMs) / (event.phases.contactMs - event.phases.descentStartMs)));
          for (const hand of event.hands) {
            const [a,b] = event.kneeHandSequence.trails[hand], x = a.x + (b.x-a.x)*progress, y = a.y + (b.y-a.y)*progress;
            const right = (x-1.5)*c.cellMetres, forward = c.hitPlaneDistanceM-.45*c.cellMetres, cos=Math.cos(c.facingYawRad), sin=Math.sin(c.facingYawRad);
            window.__kneeXrDevice.controllers[hand].position.set(c.bodyCentreM.x+right*cos-forward*sin,c.shoulderHeightM+(y-1)*c.cellMetres,c.bodyCentreM.z-right*sin-forward*cos);
          }
        }, 16);
      });
      await page.waitForFunction(at => { const g=document.querySelector('aero-game'); return g.graph.gameplay.getSnapshot().session.timelinePositionMs >= at; }, row.bound.event.phases.prepareStartMs + 200, { timeout: 180000 });
      const prepared = await game.evaluate(g => ({ score:g.graph.gameplay.getSnapshot().scorePartitions.reduce((sum,p)=>sum+Number(p.score??0),0), frame:g.rendererFrame(), views:g.graph.gameplay.getSnapshot().kneeHandSequences, objects:g.graph.renderer.lastModel.objects, poseNames:window.__kneePoseNames }));
      const rendered = prepared.frame.kneeHandSequences.find(s => s.eventId === row.bound.event.eventId), shared = prepared.views.find(s => s.eventId === row.bound.event.eventId);
      assert.ok(rendered && shared); assert.deepEqual(rendered, shared);
      assert.ok(!prepared.frame.targets.some(t => t.id === row.bound.event.eventId), 'typed hand action leaked into ordinary Flow projection');
      assert.ok(!prepared.objects.some(o => ['knee_pad','knee_marker','knee_collider'].includes(o.kind)));
      assert.ok(prepared.objects.some(o => JSON.stringify(o).includes(row.bound.event.eventId)), 'no native cue/trail objects');
      if (input === 'flat') assert.ok(prepared.poseNames.every(name => !/hip|knee|ankle/u.test(name)));
      const prepareShot=path.join(output,`${id}-prepare.png`); await page.screenshot({path:prepareShot}); row.screenshots.push(prepareShot);
      if (input === 'flat') {
        await page.waitForFunction(at => document.querySelector('aero-game').graph.gameplay.getSnapshot().session.timelinePositionMs >= at, row.bound.event.phases.holdStartMs + 150, { timeout: 30000 });
        row.hold = await game.evaluate(g => {
          const snapshot = g.graph.gameplay.getSnapshot(), input = g.graph.input.getSnapshot();
          return { session: snapshot.session, sourceIdentity: input.sourceIdentity, evidence: input.latestEvidence, sequences: snapshot.kneeHandSequences };
        });
        for (const side of row.bound.event.hands) {
          const anchor = row.hold.evidence.anchors.find(a => a.anchor === `${side}_wrist`), top = row.bound.event.kneeHandSequence.trails[side][0];
          assert.ok(anchor?.valid && Math.hypot(4 * anchor.x - .5 - top.x, 2.5 - 3 * anchor.y - top.y) <= row.bound.event.kneeHandSequence.acquisitionRadius, `prescribed ${side} camera wrist did not round-trip to the genuine hold target`);
        }
      }
      await page.waitForFunction(at => document.querySelector('aero-game').graph.gameplay.getSnapshot().session.timelinePositionMs >= at, row.bound.event.phases.recoveryEndMs + 100, { timeout: 30000 });
      const after = await game.evaluate(g => g.graph.gameplay.getSnapshot());
      row.judgements = after.judgements.filter(j => j.eventId === row.bound.event.eventId);
      row.scoreDelta = after.scorePartitions.reduce((sum,p)=>sum+Number(p.score??0),0)-prepared.score;
      assert.equal(row.judgements.length,1,'exactly one normal judgement'); assert.equal(row.judgements[0].result,'hit','normal knee judgement must itself hit');
      assert.equal(row.judgements[0].rulesetId, row.bound.variant.rulesetId, 'native contact must score under the genuine selected ruleset');
      const expectedTier = mode === 'flow' || row.judgements[0].timingOffsetMs <= 0 ? 'great' : 'good';
      assert.equal(row.judgements[0].tier,expectedTier,'native knee tier must follow the selected ruleset: Flow hits Great, Boxing front/back Great/Good');
      assert.equal(row.scoreDelta,expectedTier === 'great' ? 100 : 50,'first native knee hit must award the unchanged tier score');
      row.checks.push('shared native render stream, no legs/Flow ghost, real native-clock hold/path scored exactly once');
      const scoredShot=path.join(output,`${id}-scored.png`); await page.screenshot({path:scoredShot}); row.screenshots.push(scoredShot);
      row.noise = noise; assert.deepEqual(noise,[],'unexpected built browser noise');
      console.log(`ORACLE knee-scored-play-browser ${id} PASS ${JSON.stringify({scoreDelta:row.scoreDelta,eventId:row.bound.event.eventId,screenshots:row.screenshots})}`);
    } catch (error) {
      row.failure=error.stack??String(error); row.noise=noise;
      // A handled app admission error is not console noise. Preserve the actual
      // stuck Start/binding state rather than reporting only a later timeout.
      row.failureState = await page.evaluate(() => {
        const g = document.querySelector('aero-game'), content = g?.graph?.content.getSnapshot(), prepared = g?.preparedKneeContent;
        const count = value => value?.resolvedEvents?.filter(event => event.type === 'knee_drop_left' || event.type === 'knee_drop_right').length ?? 0;
        return { lastError: g?.lastError, session: g?.graph?.gameplay.getSnapshot().session, visibility: document.visibilityState,
          kneeStrikesEnabled: g?.desiredGameSetup?.kneeStrikesEnabled, selectedVariant: content?.selectedVariant,
          sessionStartRequested: g?.sessionStartRequested, activeSessionAction: g?.activeSessionAction, menuOpen: g?.menuOpen,
          prepared: prepared ? { canonicalKnees: count(prepared.canonical), boundKnees: count(prepared.bound), inputKind: prepared.inputKind } : null,
          activeKnees: count(g?.activeGameplayConfiguration), xrCalibrationId: g?.xrPresentation?.playCalibrationId,
          xrCalibration: g?.xrPresentation?.calibration, audio: g?.graph?.audio.getStatus() };
      }).catch(error => ({ captureError: String(error) }));
      await page.screenshot({path:path.join(output,`${id}-failed.png`)}).catch(()=>{});
      console.error(`ORACLE knee-scored-play-browser ${id} FAIL ${row.failure}`);
    }
    finally {
      row.frameTrace = await page.evaluate(() => ({ frames: window.__kneeFrameTrace ?? [], truncated: window.__kneeTraceTruncated ?? false })).catch(error => ({ captureError: String(error) }));
      writeFileSync(path.join(output,'result.json'),JSON.stringify(report,null,2)); await context.close();
    }
  }
} finally { await browser.close(); }
assert.ok(report.cases.length>0 && report.cases.every(row=>row.failure===null),'actual composed knee browser cases failed; see result.json');
