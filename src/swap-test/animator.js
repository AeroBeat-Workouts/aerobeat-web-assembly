// @ts-check
// Equipment swap transitions, drawn on top of the game's own equipment (presentation only).
//
// The game stages the equipment for the mode it is playing on every frame (app "update", or the XR
// frame before it). This animator runs later in the same frame, on app "prerender": it moves, scales
// and tints the game's real saber and glove entities for this one draw, and app "postrender" puts every
// transform and enabled flag back exactly as the game left it. Note timing, judging, scoring and the
// mode switch itself never see it, and the switch is never held back: the page asks the game to switch
// at once and this only decides how the two sets of equipment look while that happens.
//
// Cost: no textures, no post-processing, no material rebuilds. Transforms are written into preallocated
// vectors and quaternions; colours and opacity go through per-mesh-instance uniform overrides
// (meshInstance.setParameter reuses its slot, so no material.update() and no shader change).
// Nothing in the per-frame path allocates.

/** The approved flow-saber GLB is one node with one mesh: the hilt runs z 0..-0.18 and the blade (its own primitive, material
 * BLADE_MATERIAL) z -0.17..-0.75. Retract draws the blade primitive through a pivot at the hilt end, scaled along z only. */
const HILT_END = 0.18, BLADE_MATERIAL = "mat/saber_blade";
/** The leaving set is drawn on after the game stops drawing it only if the game drew it this recently before the press. */
const RECENT_FRAMES = 2;
/** The outgoing set takes the first 60% of the duration; the incoming set the last 60% (they overlap in the middle). */
const OUT = .6, IN_AT = .4, IN = .6;
/** The Spin animation's turn, in degrees. */
const SPIN_DEG = 60;
/** If the game has not drawn the new equipment this long after the press, the transition ends anyway. */
const GIVE_UP_MS = 3000;
const ROLES = /** @type {const} */ (["left_wrist", "right_wrist"]), MODES = /** @type {const} */ (["flow", "boxing"]);
const KEYS = { flow: { left_wrist: "equipment/flow-saber-v1:left_wrist", right_wrist: "equipment/flow-saber-v1:right_wrist" },
  boxing: { left_wrist: "equipment/boxing-glove-v1:left_wrist", right_wrist: "equipment/boxing-glove-v1:right_wrist" } };
const GLOW_NAMES = { left_wrist: "equipment-left_wrist-glow", right_wrist: "equipment-right_wrist-glow" };
const OVERRIDES = ["material_opacity", "material_emissive", "material_diffuse", "uAeroGloveDye"];

const clamp01 = (/** @type {number} */ x) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
const smooth = (/** @type {number} */ x) => { const c = clamp01(x); return c * c * (3 - 2 * c); };
const easeIn = (/** @type {number} */ x) => { const c = clamp01(x); return c * c; };
const easeOutCubic = (/** @type {number} */ x) => { const c = 1 - clamp01(x); return 1 - c * c * c; };
/** Ends a touch past 1 and settles back: the "pop" as the new equipment arrives. */
const easeOutBack = (/** @type {number} */ x) => { const c = clamp01(x) - 1, k = 1.2; return 1 + (k + 1) * c * c * c + k * c * c; };
/** Never a zero scale: a singular matrix would give the lit shader NaN normals. */
const atLeast = (/** @type {number} */ x) => (x < .001 ? .001 : x);

/**
 * @param {{pc:any, app:any, renderer:()=>any}} options `renderer` returns the game's PlayCanvas renderer (game.graph.renderer) or null.
 */
export function createSwapAnimator({ pc, app, renderer }) {
  // ---- preallocated scratch -------------------------------------------------------------------
  const IDENT = new pc.Quat(), AXIS_Z = new pc.Vec3(0, 0, 1);
  const correction = new pc.Quat(), spin = new pc.Quat(), turn = new pc.Quat(), rot = new pc.Quat(), pos = new pc.Vec3(), offset = new pc.Vec3();
  /** Uniform scale from the root as it is now to the leaving set's own root (1 while the game draws that set). */
  let ratio = 1;
  /** The wrist root's world pose the last time each mode was drawn, so a set that is leaving keeps its own pose. Both modes
   * share one root, and the game stages it (and the scale above it) per mode, so the whole world transform is kept:
   * rotation, position and uniform scale. The leaving set then moves with the hand: see `moved`. */
  const lastRootRot = { flow: { left_wrist: new pc.Quat(), right_wrist: new pc.Quat() }, boxing: { left_wrist: new pc.Quat(), right_wrist: new pc.Quat() } };
  const lastRootPos = { flow: { left_wrist: new pc.Vec3(), right_wrist: new pc.Vec3() }, boxing: { left_wrist: new pc.Vec3(), right_wrist: new pc.Vec3() } };
  const lastRootScale = { flow: { left_wrist: 1, right_wrist: 1 }, boxing: { left_wrist: 1, right_wrist: 1 } };
  /** The frame each set was last drawn by the game, and whether the leaving set was drawn just before this press. */
  const lastDrawnFrame = { flow: { left_wrist: -1e9, right_wrist: -1e9 }, boxing: { left_wrist: -1e9, right_wrist: -1e9 } };
  const leavingRecent = { left_wrist: false, right_wrist: false };
  let frameCount = 0;
  /** How far each wrist has moved since the arriving set was first drawn there (so the leaving set follows the hand). */
  const moveFrom = { left_wrist: new pc.Vec3(), right_wrist: new pc.Vec3() }, moved = { left_wrist: new pc.Vec3(), right_wrist: new pc.Vec3() };
  const haveMoveFrom = { left_wrist: false, right_wrist: false };
  /** Whether the game drew each set this frame (read before anything is changed). */
  const live = { flow: { left_wrist: false, right_wrist: false }, boxing: { left_wrist: false, right_wrist: false } };

  /** @typedef {{entity:any,pos:any,rot:any,scale:any,enabled:boolean,saved:boolean}} Slot */
  /** @returns {Slot} */
  const slot = (/** @type {any} */ entity) => ({ entity, pos: new pc.Vec3(), rot: new pc.Quat(), scale: new pc.Vec3(), enabled: false, saved: false });
  /** Everything changed this frame, put back in reverse order on postrender (so a shared root restores correctly). */
  const touched = /** @type {(Slot|null)[]} */ (new Array(48).fill(null)); let touchedCount = 0;
  /** Remember an entity's transform and enabled flag before this frame changes them. @param {Slot} s */
  function save(s) {
    if (s.saved || touchedCount >= touched.length) return;
    const e = s.entity; s.saved = true; s.enabled = e.enabled;
    s.pos.copy(e.getLocalPosition()); s.rot.copy(e.getLocalRotation()); s.scale.copy(e.getLocalScale());
    touched[touchedCount++] = s;
  }
  function restoreAll() {
    for (let i = touchedCount - 1; i >= 0; i -= 1) {
      const s = /** @type {Slot} */ (touched[i]), e = s.entity;
      e.setLocalPosition(s.pos); e.setLocalRotation(s.rot); e.setLocalScale(s.scale);
      if (e.enabled !== s.enabled) e.enabled = s.enabled;
      s.saved = false; touched[i] = null;
    }
    touchedCount = 0;
    for (let i = 0; i < bladeCount; i += 1) { const b = /** @type {Blade} */ (bladeTouched[i]); b.mi.node = b.node; b.mi._aabbVer = -1; bladeTouched[i] = null; }
    bladeCount = 0;
  }
  /** @typedef {{mi:any,node:any,pivot:any}} Blade The saber's blade mesh instance, its own node, and the pivot it is drawn through. */
  const bladeTouched = /** @type {(Blade|null)[]} */ (new Array(4).fill(null)); let bladeCount = 0;
  /** Draw the blade at length k (1 as the game draws it, ~0 inside the hilt), anchored at the hilt end. The mesh instance is
   * pointed at the pivot for this frame only (restoreAll points it back); _aabbVer = -1 makes PlayCanvas recompute its bounds.
   * @param {Blade} b @param {number} k */
  function bladeLength(b, k) {
    if (b.mi.node !== b.pivot && bladeCount < bladeTouched.length) { b.mi.node = b.pivot; b.mi._aabbVer = -1; bladeTouched[bladeCount++] = b; }
    b.pivot.setLocalPosition(0, 0, -HILT_END * (1 - k)); b.pivot.setLocalScale(1, 1, k);
  }

  // ---- the game's equipment entities, found once per renderer pool -----------------------------
  /** @typedef {{mode:"flow"|"boxing",role:"left_wrist"|"right_wrist",glb:any,root:any,rootSlot:Slot,glbSlot:Slot,glow:any,glowSlot:Slot|null,glowMi:any,blade:Blade|null}} Gear */
  /** @type {Record<string, Record<string, Gear|null>>} */
  const gears = { flow: { left_wrist: null, right_wrist: null }, boxing: { left_wrist: null, right_wrist: null } };
  /** @type {Record<string, Slot|null>} One slot per wrist root: both modes share it. */
  const rootSlots = { left_wrist: null, right_wrist: null };
  /** @param {any} r @param {"flow"|"boxing"} mode @param {"left_wrist"|"right_wrist"} role @returns {Gear|null} */
  function gear(r, mode, role) {
    const key = KEYS[mode][role], glb = r.equipmentGlbEntities?.get(key) ?? null;
    if (!glb) return null; // GLBs not loaded (primitive fallback): no animation, the game's swap shows as before
    let g = gears[mode][role];
    if (!g || g.glb !== glb) {
      const root = r.equipmentPools?.get(key)?.[0];
      if (!root) return null;
      let rs = rootSlots[role]; if (!rs || rs.entity !== root) rs = rootSlots[role] = slot(root);
      g = gears[mode][role] = { mode, role, glb, root, rootSlot: rs, glbSlot: slot(glb), glow: null, glowSlot: null, glowMi: null, blade: null };
    }
    if (mode === "flow" && !g.blade) {
      // The blade primitive, found by its material; a pivot is added under its node once (an empty GraphNode, never drawn).
      const records = r.assetMaterials?.get(glb) ?? [];
      for (let i = 0; i < records.length; i += 1) {
        const mi = records[i].meshInstance;
        if (mi?.node && (records[i].name === BLADE_MATERIAL || mi.material?.name === BLADE_MATERIAL)) {
          const pivot = new pc.GraphNode("swap-blade-pivot"); mi.node.addChild(pivot); g.blade = { mi, node: mi.node, pivot }; break;
        }
      }
    }
    if (mode === "flow" && !g.glow) {
      // The halo is made the first time the saber is drawn.
      const entries = r.equipmentPools.get(key) ?? [];
      for (let i = 0; i < entries.length; i += 1) if (entries[i].name === GLOW_NAMES[role]) {
        g.glow = entries[i]; g.glowSlot = slot(entries[i]); g.glowMi = entries[i].render?.meshInstances?.[0] ?? null; break;
      }
    }
    return g;
  }

  // ---- per-mesh-instance colour and opacity (no material rebuild) -------------------------------
  /** @type {WeakMap<object,{a:Float32Array,b:Float32Array}>} One pair of uniform buffers per mesh, made once. */
  const buffers = new WeakMap();
  const bufferFor = (/** @type {object} */ record) => { let b = buffers.get(record); if (!b) { b = { a: new Float32Array(3), b: new Float32Array(3) }; buffers.set(record, b); } return b; };
  /** Flash toward white and fade. flash 0..1, opacity 0..1 (1,1 = as the game draws it, except the flash). @param {any} r @param {Gear} g @param {number} flash @param {number} opacity */
  function tint(r, g, flash, opacity) {
    const records = r.assetMaterials?.get(g.glb) ?? [];
    for (let i = 0; i < records.length; i += 1) {
      const record = records[i], mi = record.meshInstance, mat = mi?.material;
      if (!mat) continue;
      const buf = bufferFor(record);
      mi.setParameter("material_opacity", (mat.opacity ?? 1) * opacity);
      if (g.mode === "boxing") {
        // The glove's custom shader lights only its trim, so the flash brightens its lit colour and its dye.
        const d = mat.diffuse, gain = 1 + 2.5 * flash;
        buf.a[0] = Math.pow(d.r, 2.2) * gain; buf.a[1] = Math.pow(d.g, 2.2) * gain; buf.a[2] = Math.pow(d.b, 2.2) * gain;
        mi.setParameter("material_diffuse", buf.a);
        const dye = mat.getParameter?.("uAeroGloveDye")?.data;
        if (dye) { for (let c = 0; c < 3; c += 1) buf.b[c] = dye[c] + (1 - dye[c]) * flash; mi.setParameter("uAeroGloveDye", buf.b); }
      } else {
        const e = mat.emissive, gain = 1 + flash;
        buf.a[0] = (Math.pow(e.r, 2.2) * (1 - flash) + flash) * gain; buf.a[1] = (Math.pow(e.g, 2.2) * (1 - flash) + flash) * gain; buf.a[2] = (Math.pow(e.b, 2.2) * (1 - flash) + flash) * gain;
        mi.setParameter("material_emissive", buf.a);
      }
    }
    halo(g, opacity * (1 + 1.4 * flash));
  }
  /** The saber's additive halo strength, as a multiple of the game's own (0.42 at full). @param {Gear} g @param {number} gain */
  function halo(g, gain) {
    if (!g.glowMi) return;
    const base = g.glowMi.material?.getParameter?.("u_haloGain")?.data ?? .42;
    g.glowMi.setParameter("u_haloGain", Math.min(1, Math.max(0, base * gain)));
  }
  /** Back to the game's own material values for every set (once, when a transition ends). @param {any} r */
  function clearOverrides(r) {
    for (const mode of MODES) for (const role of ROLES) {
      const g = gears[mode][role]; if (!g) continue;
      for (const record of r?.assetMaterials?.get(g.glb) ?? []) for (const name of OVERRIDES) record.meshInstance?.deleteParameter(name);
      g.glowMi?.deleteParameter("u_haloGain");
    }
  }

  // ---- transforms ---------------------------------------------------------------------------------
  /** A direct child of the wrist root: rot = correction × spin × base; position scaled about the wrist (or kept), scale × k. @param {Slot} s @param {any} spinQ @param {number} k @param {boolean} scalePosition */
  function placeChild(s, spinQ, k, scalePosition) {
    save(s);
    turn.mul2(correction, spinQ);
    rot.mul2(turn, s.rot); s.entity.setLocalRotation(rot);
    pos.copy(s.pos); if (scalePosition) pos.mulScalar(k);
    turn.transformVector(pos, pos); pos.mulScalar(ratio).add(offset); s.entity.setLocalPosition(pos);
    const m = atLeast(k) * ratio; s.entity.setLocalScale(s.scale.x * m, s.scale.y * m, s.scale.z * m);
  }
  /** Retract: the blade slides into the hilt (blade length s, the hilt unchanged), then the hilt shrinks into the hand (h).
   * The halo follows the blade. @param {Gear} g @param {number} s @param {number} h */
  function retractSaber(g, s, h) {
    const hs = atLeast(h), bs = atLeast(s);
    if (g.blade) { placeChild(g.glbSlot, IDENT, hs, true); bladeLength(g.blade, bs); }
    else placeChild(g.glbSlot, IDENT, Math.min(s, h), true); // blade not found: shrink the whole saber toward the hand
    if (g.glowSlot) {
      const gs = g.glowSlot; save(gs);
      // The halo cylinder lies along pose-local +X (game: middle 0.48, length 0.60, from the hilt end).
      const start = (gs.pos.x - gs.scale.y / 2) * hs, length = atLeast(gs.scale.y * bs * hs);
      pos.set(start + length / 2, gs.pos.y * hs, gs.pos.z * hs); correction.transformVector(pos, pos); pos.mulScalar(ratio).add(offset); gs.entity.setLocalPosition(pos);
      rot.mul2(correction, gs.rot); gs.entity.setLocalRotation(rot);
      gs.entity.setLocalScale(atLeast(gs.scale.x * hs) * ratio, length * ratio, atLeast(gs.scale.z * hs) * ratio);
    }
    halo(g, Math.min(s, h));
  }

  // ---- the transition -----------------------------------------------------------------------------
  const tr = { active: false, from: /** @type {"flow"|"boxing"} */ ("flow"), to: /** @type {"flow"|"boxing"} */ ("boxing"), animation: "retract", durationMs: 300,
    startMs: 0, inStartMs: 0, inSeenMs: 0, endedMs: 0 };
  const debug = { frames: 0, maxApplyMs: 0, lastApplyMs: 0, forcedFrames: 0, newShownAfterMs: -1, bladeFound: false, transitions: 0, endedBy: "" };

  /** Draw the leaving set at progress u (0 shown, 1 gone). It is drawn even after the game stopped drawing it. @param {any} r @param {Gear} g @param {number} u */
  function out(r, g, u) {
    const role = g.role, drawn = live[g.mode][role];
    if (!drawn) {
      if (u >= 1 || !leavingRecent[role]) return;
      // The game now draws the other set on this wrist (or nothing, during its pause): draw this one too, with its last own pose.
      save(g.rootSlot); g.root.enabled = true; save(g.glbSlot); g.glb.enabled = true;
      if (g.glowSlot) { save(g.glowSlot); g.glow.enabled = true; }
      // child' = inverse(root now) x (root as this set last had it) x child, in world space, for uniformly scaled roots.
      const nowScale = Math.abs(g.root.getScale().x) || 1;
      correction.copy(g.root.getRotation()).invert();
      // Its last own position, moved as far as the hand has moved since the new set appeared.
      pos.add2(lastRootPos[g.mode][role], moved[role]); offset.sub2(pos, g.root.getPosition()); correction.transformVector(offset, offset); offset.mulScalar(1 / nowScale);
      correction.mul(lastRootRot[g.mode][role]); ratio = lastRootScale[g.mode][role] / nowScale;
      debug.forcedFrames += 1;
    } else { correction.copy(IDENT); offset.set(0, 0, 0); ratio = 1; }
    const sign = role === "left_wrist" ? 1 : -1;
    if (tr.animation === "retract") {
      if (g.mode === "flow") retractSaber(g, 1 - smooth(u / .7), 1 - smooth((u - .6) / .4));
      else placeChild(g.glbSlot, IDENT, 1 - easeIn(u), true); // the glove shrinks into the fist (its offset scales too, so the fist stays on the wrist)
    } else if (tr.animation === "glow") {
      if (!drawn) { placeChild(g.glbSlot, IDENT, 1, false); if (g.glowSlot) placeChild(g.glowSlot, IDENT, 1, false); }
      tint(r, g, smooth(u / .5), 1 - smooth((u - .35) / .65));
    } else {
      const k = 1 - easeIn(u); spin.setFromAxisAngle(AXIS_Z, sign * SPIN_DEG * smooth(u));
      placeChild(g.glbSlot, spin, k, true); if (g.glowSlot) placeChild(g.glowSlot, spin, k, true);
    }
  }
  /** Draw the arriving set at progress v (0 not yet there, 1 as the game draws it). Only while the game draws it. @param {any} r @param {Gear} g @param {number} v */
  function arrive(r, g, v) {
    correction.copy(IDENT); offset.set(0, 0, 0); ratio = 1;
    const sign = g.role === "left_wrist" ? 1 : -1;
    if (tr.animation === "retract") {
      if (g.mode === "flow") retractSaber(g, easeOutCubic((v - .2) / .8), smooth(v / .35)); // hilt first, then the blade slides out
      else placeChild(g.glbSlot, IDENT, easeOutBack(v), true); // the glove grows from the fist
    } else if (tr.animation === "glow") tint(r, g, 1 - smooth((v - .25) / .75), smooth(v / .6));
    else {
      const k = easeOutBack(v); spin.setFromAxisAngle(AXIS_Z, -sign * SPIN_DEG * (1 - smooth(v)));
      placeChild(g.glbSlot, spin, k, true); if (g.glowSlot) placeChild(g.glowSlot, spin, k, true);
    }
  }
  function finish(/** @type {any} */ r, /** @type {string} */ why) { if (!tr.active) return; tr.active = false; tr.endedMs = performance.now(); debug.endedBy = why; clearOverrides(r); }

  app.on("prerender", () => {
    const r = renderer();
    if (!r?.equipmentPools) return;
    const t0 = performance.now(); frameCount += 1;
    // What did the game draw this frame? Keep each set's own wrist rotation while it is drawn.
    for (let mi = 0; mi < 2; mi += 1) for (let ri = 0; ri < 2; ri += 1) {
      const mode = MODES[mi], role = ROLES[ri], g = gear(r, mode, role), drawn = Boolean(g && g.root.enabled && g.glb.enabled);
      live[mode][role] = drawn;
      if (drawn && g) { lastRootRot[mode][role].copy(g.root.getRotation()); lastRootPos[mode][role].copy(g.root.getPosition()); lastRootScale[mode][role] = Math.abs(g.root.getScale().x) || 1; lastDrawnFrame[mode][role] = frameCount; }
    }
    if (!tr.active) return;
    for (let ri = 0; ri < 2; ri += 1) {
      const role = ROLES[ri], g = live[tr.to][role] ? gears[tr.to][role] : null;
      if (!g) continue; // nothing new drawn on this wrist yet (or during the pause): keep the last movement
      if (!haveMoveFrom[role]) { moveFrom[role].copy(g.root.getPosition()); haveMoveFrom[role] = true; }
      moved[role].sub2(g.root.getPosition(), moveFrom[role]);
    }
    const D = tr.durationMs, u = clamp01((t0 - tr.startMs) / (OUT * D));
    if (!tr.inSeenMs && (live[tr.to].left_wrist || live[tr.to].right_wrist)) {
      // The game draws the new set from this frame: it arrives on its own schedule, or from now if the switch took longer.
      tr.inSeenMs = t0; debug.newShownAfterMs = Math.round(t0 - tr.startMs);
      if (tr.inStartMs < t0 - IN * D * .5) tr.inStartMs = t0;
    }
    const v = tr.inSeenMs ? clamp01((t0 - tr.inStartMs) / (IN * D)) : 0;
    for (let ri = 0; ri < 2; ri += 1) {
      const role = ROLES[ri], leaving = gear(r, tr.from, role); if (leaving) out(r, leaving, u);
      // At v = 1 every animation draws the set exactly as the game does, so the last frames settle cleanly.
      const coming = gear(r, tr.to, role); if (coming && live[tr.to][role]) arrive(r, coming, v);
    }
    debug.frames += 1; debug.bladeFound = Boolean(gears.flow.left_wrist?.blade && gears.flow.right_wrist?.blade);
    debug.lastApplyMs = performance.now() - t0; if (debug.lastApplyMs > debug.maxApplyMs) debug.maxApplyMs = debug.lastApplyMs;
    if (u >= 1 && v >= 1) finish(r, "done");
    else if (!tr.inSeenMs && t0 - tr.startMs > GIVE_UP_MS) finish(r, "new equipment never drawn");
  });
  app.on("postrender", restoreAll);

  return {
    /** Start a transition now. The page asks the game to switch mode at the same moment; this never waits for it. */
    start(/** @type {"flow"|"boxing"} */ from, /** @type {"flow"|"boxing"} */ to, /** @type {string} */ animation, /** @type {number} */ durationMs) {
      const r = renderer(); finish(r, "replaced");
      const now = performance.now();
      Object.assign(tr, { active: true, from, to, animation, durationMs, startMs: now, inStartMs: now + IN_AT * durationMs, inSeenMs: 0 });
      for (const role of ROLES) {
        leavingRecent[role] = frameCount - lastDrawnFrame[from][role] <= RECENT_FRAMES;
        haveMoveFrom[role] = false; moved[role].set(0, 0, 0);
      }
      debug.maxApplyMs = 0; debug.forcedFrames = 0; debug.frames = 0; debug.newShownAfterMs = -1; debug.endedBy = ""; debug.transitions += 1;
    },
    get active() { return tr.active; },
    get transition() { return { ...tr }; },
    debug
  };
}
