// @ts-check
// Optional checks for the EXISTING workout-entitlements runner, not an entry point.
// Uses its cleared account, native input, waits, captures and ordinary workout.
// Import is inert. No provisioning, credentials, forceTier, routing or state writes.
import assert from 'node:assert/strict';
import { menuToastMatches } from './round5-checkpoint-witness.mjs';

const UTILITY = 'v2-utility-surroundings';
export function surroundingsJourneyConfig(flag, { journeys, account, mode }) {
  if (flag('surroundings') !== true) return false;
  assert(journeys.length === 1 && journeys[0] === 'workout-entitlements' && account && mode === 'vr',
    '--surroundings uses the existing cleared workout-entitlements VR account configuration');
  for (const name of ['feature-proof', 'today-daily', 'width-world-smoke', 'vr-theme-smoke', 'beatsaver-search']) {
    assert(flag(name) === undefined, `--surroundings runs separately from --${name}`);
  }
  return true;
}

// Browser-side READ ONLY public source observation. Never return athlete/token data.
export function readSurroundingsState() {
  const x = window.__integration, m = x.menu, g = x.game;
  if (!Array.isArray(window.__xrRec?.calls) || !Number.isInteger(window.__xrRec.ends)) throw new Error('Existing recordXrSessions init hook is required');
  const parts = [...(x.round5.kit?.items ?? [])].filter(p => p.alive && !p.removing && !p.hidden && p.root?.enabled);
  const part = parts.find(p => (p.key ?? p.name) === 'v2-utility-surroundings');
  const layers = m.app.scene.layers.layerList;
  const layer = name => layers.find(l => l.name === name);
  const native = g.graph?.gameplay.getSnapshot().session;
  const lane = typeof g.getHostedArThemeWindow === 'function' ? g.getHostedArThemeWindow() : null;
  return {
    route: x.round5.route, signedIn: x.auth.signedIn, tier: x.auth.athlete?.tier ?? null,
    authTier: x.auth.tier, appliedTier: x.state.athleteTier,
    available: m.xr.isAvailable?.('ar') === true, active: m.xr.active, mode: m.xr.mode ?? null,
    starting: m.xr.starting === true, type: m.app.xr.type, blend: m.app.xr.session?.environmentBlendMode ?? null,
    phase: m.arEnvironment?.phase ?? null, clearAlpha: m.context.camera.camera.clearColor.a,
    sky: layer('Sky')?.enabled ?? null, environment: layer('Menu AR Environment')?.enabled ?? null,
    utility: part ? { locked: Boolean(part.locked), disabled: Boolean(part.disabled) } : null,
    toastMuted: [...x.round5.kit.items].some(p => p.key === 'v2-top-bar' && p.alive && !p.removing && p.toastMuted),
    nativeState: native?.state ?? null, lane,
    calls: [...(window.__xrRec?.calls ?? [])], ends: window.__xrRec?.ends ?? null,
  };
}

export function assertSurroundingsIdentity(s, expected) {
  assert.equal(s.signedIn, expected.kind !== 'guest', 'existing cleared identity must actually be signed in/out');
  assert.equal(s.tier, expected.tier, 'server /v1/me tier, not fixture intent or role, controls Pro');
  assert.equal(s.authTier, s.tier, 'auth/server tier agree');
  assert.equal(s.appliedTier, s.tier, 'host applied tier agrees with server tier');
  const paid = s.tier === 'paid' || s.tier === 'admin';
  assert.equal(paid, expected.paid, 'actual paid/admin predicate agrees with cleared account contract');
  return paid;
}

export function assertArPhase(s, phase) {
  assert(s.active && s.mode === 'ar' && s.type === 'immersive-ar' && s.blend === 'alpha-blend',
    'requires an actual validated immersive-ar alpha-blend session, never VR relabelled AR');
  assert.equal(s.starting, false, 'native startup must have settled');
  assert.equal(s.phase, phase, 'host environment follows actual playing/menu state');
  assert.equal(s.clearAlpha, 0, 'AR camera clear is transparent');
  assert.equal(s.environment, phase === 'gameplay', 'theme draw layer is hidden in menus');
  if (phase === 'menu') assert.equal(s.sky, false, 'sky is hidden in AR menus');
  else {
    assert.equal(s.nativeState, 'playing', 'only real native playing can show the lane window');
    const w = s.lane;
    assert(w && Number.isFinite(w.radiusM) && w.radiusM > 0 && Number.isFinite(w.featherM) && w.featherM > 0,
      'actual native lane window with nonzero feather is required');
    for (const key of ['centerM', 'right', 'up']) assert(w[key] && ['x', 'y', 'z'].every(k => Number.isFinite(w[key][k])), `native lane ${key} is finite`);
    const length = v => Math.hypot(v.x, v.y, v.z);
    assert(Math.abs(length(w.right) - 1) < 1e-4 && Math.abs(length(w.up) - 1) < 1e-4
      && Math.abs(w.right.x * w.up.x + w.right.y * w.up.y + w.right.z * w.up.z) < 1e-4,
    'lane-facing plane has orthogonal unit axes in host-world metres');
  }
}

// Reuses the runner's actual postrender XRWebGLLayer capture; decode its PNG only
// to count real alpha samples. UI edges can also feather: counts do NOT prove
// aperture shape, stereo comfort or passthrough. Keep actual captures for review.
async function readCapturedAlpha() {
  if (typeof window.__captureVrSmokeFrame !== 'function') throw new Error('Existing captureVrSmokeFrame init hook is required');
  const frame = await window.__captureVrSmokeFrame();
  const image = new Image(); image.src = frame.leftEyePng; await image.decode();
  const canvas = document.createElement('canvas'); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
  const bytes = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let transparent = 0, opaque = 0, partial = 0;
  for (let i = 3; i < bytes.length; i += 4) {
    if (bytes[i] === 0) transparent++; else if (bytes[i] === 255) opaque++; else partial++;
  }
  return { transparent, opaque, partial, pixels: canvas.width * canvas.height,
    source: frame.source, simulatedXR: true, physicalHeadset: false };
}

/** Hooks come from round5FirstVertical; no new browser/server/account lifecycle.
 * selectXrEnd must use its native ray+trigger observer, allowing genuine session
 * end as this specific hold's outcome. flatClick below MUST NOT use the runner's
 * captured vrMode=true selector after XR ends. It uses trusted Playwright click.
 * record appends to existing probes; capture is the existing snapshot hook with
 * actual XR capture enabled whenever menu.xr.active (not just vrSmoke).
 */
export function createSurroundingsJourney({ J, expected, target, select, selectXrEnd, until, route, capture, record, sameWorld }) {
  const { page, ev } = J;
  let paid = false, arSession = null, arCalls = null, vrClear = null, vrSky = null;
  const read = () => ev(readSurroundingsState);
  const wait = async (label, predicate) => assert(await until(page, predicate, null, 20000), label);
  const observe = async label => { const s = await read(); record({ label: `surroundings-${label}`, ...s }); return s; };
  const flatClick = async () => {
    assert.equal((await read()).active, false, 'flat AR activation must follow completed XR end');
    // Move away before projecting a NEW target; no hover/dwell await at its centre.
    await page.mouse.move(1, 1);
    const p = await target(UTILITY);
    assert(!p.disabled && !p.locked && p.inNativeHit && p.x > 0 && p.y > 0 && p.x < p.width && p.y < p.height,
      'actual unlocked top-nav target projects inside the flat viewport');
    await page.mouse.click(p.x, p.y); // trusted click, not .evaluate(onSelect) or dwell
  };
  const ar = async (label, phase) => {
    const s = await observe(label); assertSurroundingsIdentity(s, expected); assertArPhase(s, phase);
    assert.deepEqual(s.calls, arCalls, 'menu/gameplay never restarts the AR session');
    assert(await page.evaluate(session => window.__integration.menu.app.xr.session === session, arSession), 'same native AR session');
    await sameWorld(`surroundings ${label}`, phase === 'gameplay');
    const pixels = await ev(readCapturedAlpha);
    assert(pixels.transparent > 0, 'actual XR frame has transparent pixels outside foreground/theme');
    record({ label: `surroundings-${label}-alpha`, ...pixels });
    await capture(`surroundings-${label}`);
    const after = await read(); assertArPhase(after, phase);
    assert.equal(after.route, s.route, 'capture must still show the actual observed route, especially transient Between');
    return s;
  };
  return {
    // Call at the existing workoutOnly Home checkpoint, AFTER server tier check.
    async home() {
      const before = await observe('home-before'); paid = assertSurroundingsIdentity(before, expected);
      vrClear = before.clearAlpha; vrSky = before.sky;
      assert(before.available && before.mode === 'vr' && before.active, 'supported native VR Home is the real starting point');
      assert(before.utility && !before.utility.disabled && before.utility.locked === !paid, 'supported shared top-nav utility has actual entitlement lock');
      if (!paid) {
        assert(!before.toastMuted, 'top bar is available before selecting Surroundings');
        await select(UTILITY);
        assert(await until(page, menuToastMatches, 'Part of AeroBeat Premium', 2500), 'locked utility shows Premium in the header');
        const locked = await observe('locked-toast');
        assert.deepEqual(locked.calls, before.calls, 'guest/free activation must never request AR');
        assert.equal(locked.ends, before.ends); assert.equal(locked.mode, 'vr');
        await capture('surroundings-locked-toast');
        assert(await until(page, menuToastMatches, null, 6500), 'top bar returns without dismissal');
        const restored = await observe('locked-restored');
        assert(restored.utility?.locked && !restored.utility.disabled && restored.active && restored.mode === 'vr');
        assert.deepEqual(restored.calls, before.calls); assert.equal(restored.ends, before.ends);
        return;
      }
      await selectXrEnd(UTILITY);
      await wait('VR ends without an automatic AR request', () => !window.__integration.menu.xr.active && !window.__integration.menu.xr.starting);
      const flat = await observe('separate-flat-activation');
      assert.equal(flat.mode, null); assert.equal(flat.phase, null);
      assert.deepEqual(flat.calls, before.calls); assert.equal(flat.ends, before.ends + 1);
      await flatClick();
      await wait('separate genuine click enters settled native AR', () => window.__integration.menu.xr.mode === 'ar' && !window.__integration.menu.xr.starting);
      const entered = await read();
      arCalls = [...before.calls, 'immersive-ar']; assert.deepEqual(entered.calls, arCalls);
      assert.equal(entered.ends, flat.ends);
      arSession = await page.evaluateHandle(() => window.__integration.menu.app.xr.session);
      await ar('home', 'menu');
      await select('v2-nav-settings'); assert(await route('settings'), 'native Settings remains usable in AR');
      await ar('settings', 'menu');
      await select('back'); assert(await route('home'), 'native Back returns Home in AR');
    },
    // Call only at real checkpoints already driven by ordinary native input.
    async playing() { if (paid) return ar('playing', 'gameplay'); },
    async paused() {
      if (!paid) return;
      const s = await ar('paused', 'menu');
      assert.equal(s.route, 'paused'); assert.equal(s.nativeState, 'paused_manual');
      // No Pause utility activation: the public utility-only seam is missing.
    },
    async between() {
      if (!paid) return;
      const s = await ar('between', 'menu');
      assert.equal(s.route, 'between'); assert.notEqual(s.nativeState, 'playing');
      // Observe genuine next-song transition only; never set route/clock/readiness.
    },
    // Call after ordinary Pause Exit -> Results -> Home, not from a fake route.
    async restoreVr() {
      if (!paid) return;
      const before = await ar('home-return', 'menu'); assert.equal(before.route, 'home');
      await selectXrEnd(UTILITY);
      await wait('AR ends before fresh VR action', () => !window.__integration.menu.xr.active && !window.__integration.menu.xr.starting);
      const flat = await observe('ar-ended');
      assert.equal(flat.phase, null); assert.equal(flat.mode, null);
      assert.deepEqual(flat.calls, before.calls); assert.equal(flat.ends, before.ends + 1);
      // Actual existing DOM Enter VR button; hosted-surroundings handles the
      // pending VR choice on this fresh trusted click, never a callback setter.
      await page.locator('button.aerobeat-vr-button').click();
      await wait('fresh Enter VR action restores ordinary native VR', () => window.__integration.menu.xr.mode === 'vr' && !window.__integration.menu.xr.starting);
      const restored = await observe('vr-restored');
      assert.equal(restored.type, 'immersive-vr'); assert.equal(restored.phase, null);
      assert.equal(restored.sky, vrSky, 'ordinary sky setting restored after AR');
      assert.equal(restored.clearAlpha, vrClear, 'exact ordinary camera alpha restored after AR');
      assert.equal(restored.environment, false, 'AR-only environment layer disabled in VR');
      assert.deepEqual(restored.calls, [...before.calls, 'immersive-vr']);
      await sameWorld('surroundings restored VR');
      await select('v2-nav-settings'); assert(await route('settings'), 'ordinary VR Settings usable after restoration');
      await select('back'); assert(await route('home'), 'ordinary VR Back usable after restoration');
      await capture('surroundings-vr-restored');
    },
    async dispose() { await arSession?.dispose(); arSession = null; },
  };
}
