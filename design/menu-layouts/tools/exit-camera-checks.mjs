// Regression helper for the EXISTING native Pause/Between → Exit journey in e2e.mjs.
// No browser, fixture/model mutation, navigation injection or callback activation here.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export async function checkExitCamera({ page, ok, change, settle, shotsOut, from = 'pause', exit = 'pause-exit', label = from }) {
  mkdirSync(shotsOut, { recursive: true });
  // Observe delivered native frames, preserving object identity without writing product state.
  const probe = await page.evaluateHandle(() => {
    const ml = window.__ml, run = window.__mlRun, camera = ml.menu.context.camera;
    const ids = new WeakMap(); let next = 0;
    const id = o => { if (!o) return null; if (!ids.has(o)) ids.set(o, ++next); return ids.get(o); };
    const matrix = m => Array.from(m.data);
    const pose = e => ({ id: id(e), local: matrix(e.getLocalTransform()), world: matrix(e.getWorldTransform()) });
    const background = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && /^(pause-|between-|v2-)/.test(i.key ?? ''));
    const read = () => {
      const chain = []; for (let e = camera; e; e = e.parent) chain.push(pose(e));
      const root = run.world?.root;
      return { route: ml.nav.current, fov: camera.camera.fov, chain,
        world: root ? { ...pose(root), enabled: root.enabled } : null,
        background: background.map(i => ({ id: id(i), alive: i.alive, removing: Boolean(i.removing), hidden: Boolean(i.hidden), disabled: Boolean(i.disabled), show: i.show })),
        run: { playlist: id(run.playlist), song: run.song, t: run.t, score: run.score, playing: run.playing, paused: run.paused, between: run.between && { ...run.between } },
        quit: ml.nav.params.quit === true,
        modal: [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.key?.startsWith('confirm-')).map(i => ({ key: i.key, w: i.w, h: i.h, overlay: Boolean(i.overlay), disabled: Boolean(i.disabled) })) };
    };
    const frames = [], collect = () => frames.push(read());
    ml.menu.app.on('postrender', collect);
    return { read, frames, stop() { ml.menu.app.off('postrender', collect); } };
  });
  const read = () => probe.evaluate(p => p.read());
  const close = (a, b, eps = 1e-5) => {
    if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= eps;
    if (a == null || b == null || typeof a !== 'object' || typeof b !== 'object') return a === b;
    const keys = Object.keys(a); return keys.length === Object.keys(b).length && keys.every(k => close(a[k], b[k], eps));
  };
  const capture = async state => { await page.screenshot({ path: join(shotsOut, `exit-camera-${label}-${state}.png`) }); };
  let before, during, canceled, confirmed, frames;
  try {
    await settle(); before = await read();
    ok(before.route === from && before.world?.enabled && before.run.playing, `${label}: native paused workout exists before Exit`);
    await capture('before');
    await change(exit); await settle(); during = await read(); await capture('modal');
    ok(during.route === 'confirm' && during.modal.some(i => i.key === 'confirm-yes') && during.modal.some(i => i.key === 'confirm-no'), `${label}: native Exit opens its confirmation controls`);
    ok(close(during.chain, before.chain) && close(during.fov, before.fov), `${label}: modal preserves FOV and camera local/world plus every ancestor rig transform`);
    ok(before.background.length > 0 && close(during.world, before.world) && during.background.every(i => i.alive && !i.removing && !i.hidden && i.disabled), `${label}: same world and retained visible background; background input is inert`);
    ok(during.modal.find(i => i.key === 'confirm-card')?.w <= 800, `${label}: bounded confirmation card, not a fullscreen replacement`);
    await change('confirm-no'); await settle(); canceled = await read(); await capture('cancel');
    ok(canceled.route === from && close(canceled.run, before.run), `${label}: Cancel returns to the unchanged paused run`);
    ok(close(canceled.chain, before.chain) && close(canceled.fov, before.fov) && close(canceled.world, before.world) && close(canceled.background, before.background), `${label}: Cancel retains camera/projection/world and exact background identities/state`);
    await change(exit); await settle(); await change('confirm-yes'); await settle(); confirmed = await read(); await capture('results');
    ok(confirmed.route === 'results' && confirmed.quit && !confirmed.run.playing && !confirmed.run.paused && confirmed.world?.id === before.world?.id && !confirmed.world.enabled, `${label}: Confirm keeps normal partial Results semantics and hides (does not replace) the world`);
    frames = await probe.evaluate(p => p.frames);
    const modalFrames = frames.filter(f => f.route === 'confirm');
    ok(modalFrames.length >= 2 && modalFrames.every(f => close(f.fov, before.fov) && close(f.chain, before.chain) && close(f.world, before.world)), `${label}: every delivered modal frame keeps projection/camera/rig/world unchanged (${modalFrames.length} frames)`);
    ok(frames.length > 0 && frames.every(f => close(f.chain, before.chain)), `${label}: no local/world camera or ancestor-rig mutation through Cancel or Confirm (${frames.length} frames)`);
    const resultFrames = frames.filter(f => f.route === 'results');
    const endFov = resultFrames.at(-1)?.fov ?? confirmed.fov;
    const lo = Math.min(before.fov, endFov) - 1e-5, hi = Math.max(before.fov, endFov) + 1e-5;
    ok(resultFrames.length > 0 && resultFrames.every(f => f.fov >= lo && f.fov <= hi), `${label}: Results uses normal framing from the original view, without an inherited modal zoom excursion`);
    return { before, during, canceled, confirmed, frames };
  } finally {
    await probe.evaluate(p => p.stop());
    if (!frames) frames = await probe.evaluate(p => p.frames);
    writeFileSync(join(shotsOut, `exit-camera-${label}.json`), JSON.stringify({ before, during, canceled, confirmed, frames }, null, 2));
    await probe.dispose();
  }
}
