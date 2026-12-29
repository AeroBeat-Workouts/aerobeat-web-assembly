// @ts-check
// MEASURING BUILD ONLY (aerobeat-web-assembly-cg4q6), never installed on Latest. VR songs, Aqua theme.
// ?hudcut=solid   score, song and pause cards are fully solid: no blending, and nothing behind them is drawn
// ?hudcut=hollow  the glass rim keeps its shader but loses its flat middle, which only tints the card by 5%
const NAMES = ["solid", "hollow"], CARDS = ["hud-panel", "hud-song-panel", "hud-pause"];
const cuts = new Set((new URLSearchParams(globalThis.location?.search ?? "").get("hudcut") ?? "").split(",").filter(name => NAMES.includes(name)));
const counts = { songFrames: 0, cards: 0, solid: 0, hollow: 0, trianglesBefore: 0, trianglesAfter: 0 };
/** @type {any} */ (globalThis).__hudCut = { cuts: [...cuts], counts };
/** Solid cards are painted without the usual see-through dimming. */
export const hudCutGlance = (/** @type {boolean} */ xr) => xr && cuts.has("solid") ? { panelOpacity: 1, pauseOpacity: 1 } : null;
const done = new WeakSet();

/** @param {any} card @param {any} ctx @param {number} rimAlpha today's strength of the rim */
function makeSolid(card, ctx, rimAlpha) {
  const face = card.plateMat;
  for (const material of card.mats) if (material !== face) {
    // The card's fade also dimmed its rim. Keep the rim exactly as strong as today.
    const set = material.setParameter;
    material.setParameter = function (/** @type {string} */ name, /** @type {any} */ value, /** @type {any[]} */ ...rest) { return set.call(this, name, name === "uAlpha" ? value * rimAlpha : value, ...rest); };
  }
  face.blendType = ctx.pc.BLEND_NONE; face.depthWrite = true; face.update();
  // The kit turns depth writing off on every part each frame.
  Object.defineProperty(face, "depthWrite", { configurable: true, get: () => false, set() {} });
  // Drawn with the world's solid objects, so the sky and scenery behind it are skipped.
  card.plate.render.layers = [ctx.worldLayer.id];
  counts.solid++;
}

/** @param {any} card @param {any} ctx */
function makeHollow(card, ctx) {
  const slab = card.inner.findByName("slab"), instance = slab?.render?.meshInstances?.[0];
  if (!instance) return;
  /** @type {number[]} */ const p = [], n = [], uv = [], idx = [];
  instance.mesh.getPositions(p); instance.mesh.getNormals(n); instance.mesh.getUvs(0, uv); instance.mesh.getIndices(idx);
  // Only the front's flat middle has normals pointing straight out; every bevel vertex keeps its triangle.
  const flat = (/** @type {number} */ i) => n[i * 3 + 2] > 0.99999, kept = [];
  for (let i = 0; i < idx.length; i += 3) if (!(flat(idx[i]) && flat(idx[i + 1]) && flat(idx[i + 2]))) kept.push(idx[i], idx[i + 1], idx[i + 2]);
  if (!kept.length || kept.length === idx.length) return;
  instance.mesh = ctx.mesh(p, n, uv, kept);
  counts.trianglesBefore += idx.length / 3; counts.trianglesAfter += kept.length / 3; counts.hollow++;
}

/** Called for every playing frame of a VR song. @param {any} kit */
export function applyHudCuts(kit) {
  counts.songFrames++;
  for (const card of kit?.items ?? []) {
    if (!CARDS.includes(card.key) || !card.alive || card.removing || done.has(card)) continue;
    done.add(card); counts.cards++;
    if (cuts.has("solid")) makeSolid(card, kit.ctx, card.key === "hud-pause" ? 0.6 : 0.55);
    if (cuts.has("hollow")) makeHollow(card, kit.ctx);
  }
}
