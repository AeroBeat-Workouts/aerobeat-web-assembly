import { readFile, writeFile } from 'node:fs/promises';

// Call before navigating. The caller owns the browser context (including touch on phone).
export async function themeControls(page, profile) {
  const phone = profile === 'phone', xr = profile === 'vr';
  await page.addInitScript(() => {
    const proto = CanvasRenderingContext2D.prototype;
    const draw = proto.fillText, clear = proto.clearRect;
    const labels = window.menuLabels = new WeakMap();
    proto.fillText = function (text, ...args) {
      const result = draw.call(this, text, ...args);
      if (!labels.has(this.canvas)) labels.set(this.canvas, new Set());
      labels.get(this.canvas).add(String(text));
      return result;
    };
    // A kit canvas can be repainted with different progress or notice text.
    proto.clearRect = function (x, y, w, h) {
      const result = clear.call(this, x, y, w, h);
      if (x <= 0 && y <= 0 && x + w >= this.canvas.width && y + h >= this.canvas.height) {
        labels.delete(this.canvas);
      }
      return result;
    };
  });
  if (xr) {
    const iwer = process.env.AEROBEAT_IWER ?? new URL('../node_modules/iwer/build/iwer.min.js', import.meta.url);
    await page.addInitScript({ content: await readFile(iwer, 'utf8') + `
      ;window.__xrDevice = new IWER.XRDevice(IWER.metaQuest3, { stereoEnabled: true });
      window.__xrDevice.installRuntime({ forceInstall: true });` });
  }

  function labels(key) {
    return page.evaluate(key => {
      const item = [...window.__integration.round5.kit.items].find(i =>
        (i.key ?? i.name) === key && i.alive && !i.hidden && !i.removing && i.show > .97);
      return [...(window.menuLabels.get(item?.canvas) ?? [])];
    }, key);
  }

  async function findPart(key, needTarget = true, timeout = 15000) {
    try {
      const handle = await page.waitForFunction(({ key, needTarget }) => {
        const x = window.__integration, m = x.menu;
        const p = [...x.round5.kit.items].find(i => (i.key ?? i.name) === key && i.alive && !i.hidden && !i.removing);
        if (!p || m.moving || p.show < .99) return null;
        if (needTarget && (!p.target?.live || p.disabled || p.target.disabled || p.want !== 1)) return null;
        if (m.xr.active) return { id: p.id };
        const canvas = m.app.graphicsDevice.canvas, b = canvas.getBoundingClientRect();
        const t = m.context.camera.camera.worldToScreen(p.root.getPosition());
        const r = m.hands.targetsOnScreen()[p.id];
        if (needTarget && !(r && t.x >= r.left && t.x <= r.right && t.y >= r.top && t.y <= r.bottom)) return null;
        // worldToScreen uses CSS pixels, even when Latest renders at reduced resolution.
        if (t.x < 0 || t.y < 0 || t.x > b.width || t.y > b.height) return null;
        return { id: p.id, x: b.left + t.x, y: b.top + t.y };
      }, { key, needTarget }, { timeout });
      try { return await handle.jsonValue(); } finally { await handle.dispose(); }
    } catch (error) {
      if (error.name === 'TimeoutError') return null;
      throw error;
    }
  }

  async function press(key, opts = {}) {
    const p = await findPart(key, opts.needTarget, opts.timeout);
    if (!p) throw Error('not pressable: ' + key);
    if ('x' in p) {
      if (phone) await page.touchscreen.tap(p.x, p.y);
      else {
        await page.mouse.click(p.x, p.y, { delay: 90 });
        await page.mouse.move(1, 1);
      }
      await page.waitForTimeout(700);
      return;
    }
    // Rotate the emulated right controller to aim its ray at the part root.
    await page.evaluate(id => {
      const x = window.__integration, d = window.__xrDevice, c = d.controllers.right;
      const head = x.menu.context.camera.parent.getPosition();
      const t = [...x.round5.kit.items].find(i => i.id === id).root.getPosition();
      c.position.set(d.position.x + .18, d.position.y - .35, d.position.z - .25);
      const dx = t.x - head.x - c.position.x, dy = t.y - head.y - c.position.y, dz = t.z - head.z - c.position.z;
      const q = [dy, -dx, 0, Math.hypot(dx, dy, dz) - dz];
      c.quaternion.set(...q.map(v => v / Math.hypot(...q)));
    }, p.id);
    await page.waitForTimeout(950);
    await page.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 1));
    await page.waitForTimeout(230);
    await page.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 0));
    await page.waitForTimeout(850);
  }

  async function enter() {
    await page.waitForFunction(() => ['setup', 'home'].includes(window.__integration?.round5?.route), null, { timeout: 90000 });
    if (await page.evaluate(() => window.__integration.round5.route === 'home')) return;
    if (await findPart('setup-show-all', true, 3000)) await press('setup-show-all');
    if (!xr) await press('setup-mouse');
    else {
      await press('setup-vr');
      await page.waitForFunction(() => window.__integration.menu.app.xr.session != null, null, { timeout: 30000 });
      await page.evaluate(() => {
        const d = window.__xrDevice;
        d.position.set(0, 1.6, 0);
        d.quaternion.set(0, 0, 0, 1);
        for (const [hand, x] of [['left', -.8], ['right', .8]]) {
          const c = d.controllers[hand];
          c.position.set(x, 1.4, -.05);
          c.quaternion.set(0, 0, 0, 1);
          c.updateButtonValue('squeeze', 1);
        }
      });
      try {
        await page.waitForFunction(() => {
          const { round5, game } = window.__integration;
          return round5.route === 'home' || round5.route === 'setup-vr' &&
            ['measured', 'restored'].includes(game.getBodyCalibrationSnapshot().status);
        }, null, { timeout: 30000 });
      } finally {
        await page.evaluate(() => {
          for (const hand of ['left', 'right']) window.__xrDevice.controllers[hand].updateButtonValue('squeeze', 0);
        });
      }
      await page.waitForTimeout(1200);
      if (await page.evaluate(() => window.__integration.round5.route === 'setup-vr')) await press('enter-vr');
    }
    await page.waitForFunction(() => window.__integration.round5.route === 'home' && !window.__integration.menu.moving, null, { timeout: 30000 });
    await page.waitForTimeout(800);
  }

  async function openTheme() {
    if (phone) await press('v2-hamburger');
    const nav = await page.evaluate(() => [...window.__integration.round5.kit.items].find(i =>
      i.alive && !i.hidden && !i.removing && i.target?.live && (i.key ?? '').endsWith('-settings'))?.key);
    if (!nav) throw Error('no Settings navigation');
    await press(nav);
    await press('v2-settings-theme');
    await page.waitForFunction(() => window.__integration.round5.route === 'themes' && !window.__integration.menu.moving, null, { timeout: 20000 });
    await page.waitForTimeout(1200);
  }

  async function reveal(id) {
    for (let i = 0; i < 5; i++) {
      if (await findPart('theme-row-' + id, true, 1500)) return true;
      if (!await findPart('theme-down', true, 1500)) return false;
      await press('theme-down');
    }
    return Boolean(await findPart('theme-row-' + id, true, 1500));
  }

  async function shot(absolutePngPath) {
    if (!xr) {
      await page.screenshot({ path: absolutePngPath });
      return;
    }
    // IWER renders side by side. Read only the left eye before the frame is submitted.
    const png = await page.evaluate(() => new Promise((resolve, reject) => {
      const app = window.__integration.menu.app;
      const timer = setTimeout(() => reject(Error('frame timeout')), 5000);
      app.once('postrender', () => {
        clearTimeout(timer);
        try {
          const gl = app.graphicsDevice.gl, layer = app.xr.session.renderState.baseLayer;
          const w = layer.framebufferWidth / 2, h = layer.framebufferHeight;
          const pixels = new Uint8Array(w * h * 4), old = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
          try {
            gl.bindFramebuffer(gl.READ_FRAMEBUFFER, layer.framebuffer);
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          } finally { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, old); }
          const eye = document.createElement('canvas');
          eye.width = w;
          eye.height = h;
          const ctx = eye.getContext('2d'), image = ctx.createImageData(w, h);
          for (let i = 0; i < h; i++) {
            image.data.set(pixels.subarray((h - i - 1) * w * 4, (h - i) * w * 4), i * w * 4);
          }
          ctx.putImageData(image, 0, 0);
          resolve(eye.toDataURL().split(',')[1]);
        } catch (error) { reject(error); }
      });
    }));
    await writeFile(absolutePngPath, Buffer.from(png, 'base64'));
  }

  return { enter, openTheme, reveal, press, findPart, shot, labels };
}
