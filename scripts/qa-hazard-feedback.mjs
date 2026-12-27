// Real standalone game QA. Only device poses/buttons are emulated; never inject outcomes.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

function assertStopped(s) {
  assert.equal(s.session.state, 'completed', 'native explicit Stop completes the session');
  assert.equal(s.session.pauseReason, null);
  assert.equal(s.audio.playing, false, 'Stop silences transport');
  assert.equal(s.audio.positionSeconds, 0, 'Stop rewinds audio, unlike natural song completion');
  assert.equal(s.transport.sessionStartRequested, false);
  assert.equal(s.transport.activeSessionAction, '');
  assert.equal(s.transport.cvRunning, false);
}

const root = path.resolve(process.env.BUILD_DIR ?? 'dist-hazard-feedback');
const out = path.resolve(process.env.OUT ?? 'hazard-proof');
const entry = process.env.LIVE_URL ?? 'https://aerobeat-workouts.com/review/hazard-local/hazard-feedback.html';
const origin = new URL('./', entry).href;
const modes = process.env.QA_MODE ?? 'both';
assert.ok(['desktop', 'iwer', 'both'].includes(modes), 'QA_MODE=desktop|iwer|both');
if (modes !== 'desktop') assert.ok(process.env.IWER_JS, 'IWER_JS must name the IWER browser bundle');
await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (const xr of modes === 'both' ? [false, true] : [modes === 'iwer']) {
    const mode = xr ? 'iwer' : 'desktop', errors = [], results = [], blocked = [];
    const started = Date.now();
    const page = await browser.newPage({ viewport: xr ? { width: 1440, height: 720 } : { width: 1600, height: 1000 }, serviceWorkers: 'block' });
    page.setDefaultTimeout(45000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', response => {
      if ([429, 503].includes(response.status())) {
        errors.push(`STOP ${response.status()} ${response.url()}`);
        void browser.close();
      }
    });
    await page.route('**/*', async route => {
      const request = route.request(), u = new URL(request.url());
      if (u.href.startsWith(origin) && ['GET', 'HEAD'].includes(request.method())) {
        if (process.env.LIVE_URL) return route.continue();
        const file = path.resolve(root, decodeURIComponent(u.pathname.slice(new URL(origin).pathname.length)) || 'hazard-feedback.html');
        if (!file.startsWith(root + path.sep)) return route.abort();
        try { return await route.fulfill({ path: file }); }
        catch (e) { errors.push(`local asset ${u.pathname}: ${e.message}`); return route.abort(); }
      }
      // Local generated WAV/chart are in-memory/blob assets; all external requests stay blocked.
      if (['blob:', 'data:'].includes(u.protocol)) return route.continue();
      blocked.push(request.url());
      return route.abort();
    });
    if (xr) await page.addInitScript({ content: await fs.readFile(process.env.IWER_JS, 'utf8') + ';window.__xrDevice=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:true});__xrDevice.installRuntime({forceInstall:true});' });

    // Read existing product boundaries only. No test hooks, store writes, clock seeks or scoring calls.
    const snapshot = () => page.evaluate(() => {
      const game = document.querySelector('aero-game'), graph = game.graph, s = graph.gameplay.getSnapshot();
      return {
        app: game.getSnapshot().app, nativeError: game.getSnapshot().error,
        entry: { downloadedPlayable: game.downloadedPlayable(), pendingSelection: Boolean(game.pendingLibrarySelection), xrAvailable: graph.renderer.isXrAvailable?.('vr'), libraryPackageId: game.libraryView.selectedPackageId, libraryCollectionId: game.libraryView.selectedCollectionId, contentState: graph.content.getSnapshot().state, contentPackageId: graph.content.getSnapshot().packageId, contentVariantId: graph.content.getSnapshot().selectedVariant?.variantId },
        recentBombEvidence: window.__hazardEvidence ?? [], nativeEvents: window.__hazardEvents ?? [],
        session: s.session, selectedVariant: s.selectedVariant,
        judgements: s.judgements, obstacleOutcomes: s.obstacleOutcomes, hazardOutcomes: s.hazardOutcomes,
        hazardContact: s.hazardContact, authoredHeadingPlan: s.authoredHeadingPlan,
        audio: graph.audio.getClockSnapshot(), renderer: graph.renderer.describe(),
        transport: { sessionStartRequested: game.sessionStartRequested, activeSessionAction: game.activeSessionAction, cvRunning: graph.cv.running },
        xr: Boolean(game.xrPresentation), input: game.sessionInputKind,
        calibrationId: game.xrPresentation?.playCalibrationId ?? null,
        status: document.querySelector('#status').textContent,
        controls: { mode: document.querySelector('#mode').value, hand: document.querySelector('#hand').value },
      };
    });
    async function ready() {
      await page.waitForFunction(() => !document.querySelector('#start').disabled && !document.querySelector('#status').classList.contains('warn'));
    }
    async function playing() {
      await page.waitForFunction(() => document.querySelector('aero-game')?.graph?.gameplay.getSnapshot().session.state === 'playing', null, { timeout: 60000 });
    }
    async function at(ms) {
      await page.waitForFunction(ms => document.querySelector('aero-game').graph.gameplay.getSnapshot().session.timelinePositionMs >= ms, ms, { timeout: 60000 });
    }
    async function shot(name) {
      const file = path.join(out, `${mode}-${name}.png`);
      if (!xr || !await page.evaluate(() => Boolean(document.querySelector('aero-game')?.graph?.renderer?.app?.xr?.session))) {
        await page.screenshot({ path: file });
      } else {
        const image = await page.evaluate(() => new Promise((resolve, reject) => {
          const app = document.querySelector('aero-game').graph.renderer.app;
          const timer = setTimeout(() => reject(Error('XR frame capture timeout')), 10000);
          app.once('postrender', () => {
            clearTimeout(timer);
            try {
              const gl = app.graphicsDevice.gl, layer = app.xr.session.renderState.baseLayer;
              const w = layer.framebufferWidth, h = layer.framebufferHeight;
              if (app.xr.views.list.length !== 2 || w < 2 || h < 1) throw Error('Stereo XR framebuffer required');
              const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
              const ctx = canvas.getContext('2d'), image = ctx.createImageData(w, h), pixels = new Uint8Array(w * h * 4);
              const old = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
              try { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, layer.framebuffer); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels); }
              finally { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, old); }
              for (let y = 0; y < h; y++) image.data.set(pixels.subarray((h-y-1)*w*4, (h-y)*w*4), y*w*4);
              ctx.putImageData(image, 0, 0); resolve(canvas.toDataURL());
            } catch (e) { reject(e); }
          });
        }));
        await fs.writeFile(file, Buffer.from(image.split(',')[1], 'base64'));
      }
      return file;
    }
    async function record(name, check) {
      const s = await snapshot(), screenshot = await shot(name);
      const row = { name, elapsedMs: Date.now() - started, screenshot, snapshot: s };
      results.push(row);
      try { check(s); row.status = 'pass'; }
      catch (e) { row.status = 'fail'; row.error = e.message; throw e; }
      console.log(`${mode} PASS ${name} (${row.elapsedMs}ms)`);
      return s;
    }
    async function select(id, value) { await ready(); await page.locator(`#${id}`).selectOption(value); await ready(); }
    async function start() { await ready(); await page.locator('#start').click(); await ready(); await playing(); }
    async function button(hand, name) {
      await ready();
      await page.evaluate(([hand, name]) => __xrDevice.controllers[hand].updateButtonValue(name, 1), [hand, name]);
      await page.waitForTimeout(300);
      await page.evaluate(([hand, name]) => __xrDevice.controllers[hand].updateButtonValue(name, 0), [hand, name]);
      await ready();
    }
    try {
      await page.goto(entry, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => document.querySelector('#status').textContent.startsWith('Ready.'));
      // Preserve native entry errors (playInVr handles them internally) and a
      // bounded read-only evidence trace around bomb windows for coverage failures.
      await page.evaluate(xr => {
        const game = document.querySelector('aero-game');
        window.__hazardEvents = []; window.__hazardEvidence = [];
        const event = value => { window.__hazardEvents.push(value); if (window.__hazardEvents.length > 30) window.__hazardEvents.shift(); };
        game.addEventListener('aero-game-event', e => { if (e.detail.type === 'error') event(e.detail); });
        game.addEventListener('aerobeat-xr-change', e => event({ type: 'xr-change', timestampMs: performance.now(), ...e.detail }));
        if (!xr) {
          const sample = () => {
            const session = game.graph.gameplay.getSnapshot().session, t = session.timelinePositionMs;
            if (session.state === 'playing' && [7000, 12000, 17000].some(center => Math.abs(t - center) < 400)) {
              const evidence = game.graph.input.getSnapshot().latestEvidence;
              window.__hazardEvidence.push({ timelineMs: t, frameMs: performance.now(), measurementMs: evidence?.measurementTimestampMs, frameId: evidence?.measuredSourceFrameId, provenance: evidence?.provenance, anchors: evidence?.anchors?.filter(a => a.anchor.endsWith('_wrist')).map(a => ({ anchor: a.anchor, valid: a.valid })) });
              if (window.__hazardEvidence.length > 500) window.__hazardEvidence.shift();
            }
            requestAnimationFrame(sample);
          };
          requestAnimationFrame(sample);
        }
      }, xr);
      // Save actual schema before case assertions, so schema/setup failures cannot masquerade as outcomes.
      await fs.writeFile(path.join(out, `${mode}-initial-snapshot.json`), JSON.stringify(await snapshot(), null, 2));
      if (!xr) {
        for (const kind of ['flow', 'boxing']) for (const contact of ['contact', 'avoid']) {
          await select('mode', kind); await select('hand', ''); await select('contact', contact); await start();
          await at(5300);
          await record(`${kind}-${contact}-wall-active`, s => {
            assert.equal(s.session.state, 'playing'); assert.equal(s.input, 'camera');
            assert.equal(s.hazardContact.active, contact === 'contact', 'actual occupied-wall contact');
          });
          if (kind === 'flow') {
            await at(7100);
            await record(`${kind}-${contact}-bomb`, s => assert.equal(s.session.state, 'playing'));
          }
          await at(kind === 'flow' ? 18000 : 17000);
          await record(`${kind}-${contact}-outcomes`, s => {
            const expected = contact === 'contact' ? 'contact' : 'avoided';
            assert.ok(s.judgements.some(j => j.result === 'hit'), 'native hits must register from simulated landmarks');
            if (kind === 'flow') {
              const walls = s.hazardOutcomes.filter(o => o.kind === 'wall'), bombs = s.hazardOutcomes.filter(o => o.kind === 'bomb');
              assert.equal(walls.length, 2); assert.equal(bombs.length, 3);
              for (const o of [...walls, ...bombs]) assert.equal(o.result, expected, `${o.kind} ${o.eventId}`);
            } else {
              assert.equal(s.obstacleOutcomes.length, 3, 'squat plus both weave directions');
              for (const o of s.obstacleOutcomes) assert.equal(o.result, expected, o.eventId);
              assert.equal(s.authoredHeadingPlan, null, 'desktop must not simulate lane turns');
            }
          });
        }
        for (const hand of ['left', 'right']) {
          await select('hand', hand); await playing(); await at(1000);
          await record(`hand-${hand}`, s => {
            assert.ok(s.selectedVariant.modifierIds.includes(`one_handed_${hand}`), 'native chosen-hand modifier');
            assert.equal(s.controls.hand, hand);
          });
        }
        await at(2500); await start();
        await record('restart', s => { assert.ok(s.session.timelinePositionMs < 2000, 'restart returns clock to zero'); });
        await page.locator('#stop').click(); await ready();
        await record('stop', s => { assertStopped(s); assert.equal(s.status, 'Stopped. Start / restart to replay from zero.'); });
      } else {
        await select('mode', 'boxing');
        await fs.writeFile(path.join(out, 'iwer-entry-snapshot.json'), JSON.stringify(await snapshot(), null, 2));
        await page.locator('#vr').click();
        await page.waitForFunction(() => Boolean(document.querySelector('aero-game').xrPresentation));
        // Genuine IWER T-pose supplies tracked head/controller data to native calibration.
        await page.evaluate(() => {
          const d = __xrDevice; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1);
          for (const [hand, x] of [['left', -.8], ['right', .8]]) {
            d.controllers[hand].position.set(x, 1.4, -.05); d.controllers[hand].quaternion.set(0, 0, 0, 1);
          }
        });
        await playing(); await ready();
        await record('calibrated', s => { assert.equal(s.input, 'xr'); assert.ok(s.calibrationId); assert.equal(s.xr, true); });
        await at(23000);
        await record('boxing-left-lane', s => { assert.equal(s.authoredHeadingPlan.cursor, 1); assert.equal(s.authoredHeadingPlan.currentState.clockPosition, 11); });
        await at(33000);
        await record('boxing-right-lane', s => { assert.equal(s.authoredHeadingPlan.cursor, 2); assert.equal(s.authoredHeadingPlan.currentState.clockPosition, 12); });
        await button('right', 'a-button'); await playing();
        await record('a-restart', s => assert.ok(s.session.timelinePositionMs < 2000));
        await button('right', 'b-button'); await playing();
        await record('b-flow', s => assert.equal(s.controls.mode, 'flow'));
        for (const hand of ['left', 'right']) {
          await button('left', 'x-button'); await playing();
          await record(`x-${hand}`, s => {
            assert.equal(s.controls.hand, hand);
            assert.ok(s.selectedVariant.modifierIds.includes(`one_handed_${hand}`));
          });
        }
        await button('left', 'y-button');
        await page.waitForFunction(() => !document.querySelector('aero-game').xrPresentation);
        await ready();
        await record('y-stop-exit', s => { assertStopped(s); assert.equal(s.xr, false); assert.equal(s.status, 'Exited VR. Start desktop or Play in VR.'); });
      }
      assert.deepEqual(errors, [], 'browser/page errors');
    } catch (e) {
      process.exitCode = 1;
      results.push({ name: 'run-error', status: 'fail', error: e.stack, elapsedMs: Date.now() - started, snapshot: await snapshot().catch(() => null), screenshot: await shot('error').catch(() => null) });
      console.error(mode, e.stack);
    } finally {
      await fs.writeFile(path.join(out, `${mode}-results.json`), JSON.stringify({ mode, buildDir: process.env.LIVE_URL ? null : root, liveUrl: process.env.LIVE_URL ?? null, elapsedMs: Date.now() - started, results, errors, blocked, limits: ['Silent chart cannot prove audible muffling', 'IWER is emulation, not physical Quest', 'Screenshots require visual review; no pixel-golden assertion'] }, null, 2));
      await page.close();
    }
  }
} finally { await browser.close(); }
