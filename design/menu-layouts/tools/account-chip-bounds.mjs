// Check actual avatar, glyph, text and stamp pixels, not a second copy of their positions.
// The chip's kit mat is rr(g, 2, 2, W-4, H-4, H/2), clamped to a capsule.
export async function checkAccountChipBounds(page, label) {
  const result = await page.evaluate(async () => {
    const ml = window.__ml;
    const it = [...ml.kit.items].find((i) => i.key === 'account-chip' && i.alive && !i.removing && i.want === 1);
    if (!it) {
      // The live chrome owns whether a chip is expected; do not mirror screen-name rules.
      if (ml.state.chrome.parts.length) throw new Error('Missing expected live account chip');
      return null; // setup/gameplay screens can deliberately hide the entire chrome
    }
    if (!it.draw || !it.plateSize) throw new Error('Missing live account chip drawing/plate size');
    await document.fonts.ready;
    const [W, H] = it.plateSize, scale = 3, gutter = 16;
    const canvas = document.createElement('canvas');
    // A transparent gutter also catches content outside the plate, rather than clipping it away.
    canvas.width = Math.ceil((W + gutter * 2) * scale);
    canvas.height = Math.ceil((H + gutter * 2) * scale);
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.scale(scale, scale); g.translate(gutter, gutter);
    it.draw(g, W, H, it); // content only: do not paint the kit's opaque white background
    g.resetTransform();
    const inset = 4, matRadius = Math.min(W - 4, H - 4) / 2;
    const safe = new Path2D();
    safe.roundRect(2 + inset, 2 + inset, W - 4 - inset * 2, H - 4 - inset * 2, matRadius - inset);
    const pixels = g.getImageData(0, 0, canvas.width, canvas.height).data;
    let inkPixels = 0, outsidePixels = 0, left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    const outsideSamples = [];
    for (let py = 0; py < canvas.height; py++) {
      for (let px = 0; px < canvas.width; px++) {
        if (pixels[(py * canvas.width + px) * 4 + 3] <= 8) continue;
        const x = (px + 0.5) / scale - gutter, y = (py + 0.5) / scale - gutter;
        inkPixels++;
        left = Math.min(left, x); right = Math.max(right, x);
        top = Math.min(top, y); bottom = Math.max(bottom, y);
        if (!g.isPointInPath(safe, x, y)) {
          outsidePixels++;
          if (outsideSamples.length < 8) outsideSamples.push([x, y]);
        }
      }
    }
    if (!inkPixels) throw new Error('Account chip content replay drew no visible pixels');
    return { account: ml.state.account, plateSize: [W, H], scale, inset,
      contentBounds: { left, right, top, bottom }, inkPixels, outsidePixels, outsideSamples };
  });
  if (!result) return;
  if (result.outsidePixels) throw new Error(`Account chip content outside rounded mat/4px padding (${label}): ${JSON.stringify(result)}`);
  console.log('account chip bounds', label, JSON.stringify(result));
  return result;
}
