import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const load = (search, tag) => { globalThis.location = { search }; return import(`../src/look-preview.js?${tag}`); };
const part = key => ({ key, alive: true, removing: false, hidden: false, root: { enabled: true }, frameEntity: { enabled: true } });
test("without a look nothing changes", async () => {
  const { applyScoreLook } = await load("", "none"), p = part("hud-panel");
  assert.equal(applyScoreLook([p]), false); assert.equal(p.frameEntity.enabled, true); assert.equal(p.root.enabled, true);
});
test("rim hides only the score cards' glass", async () => {
  const { applyScoreLook } = await load("?look=rim", "rim"), a = part("hud-panel"), b = part("lane-sign");
  assert.equal(applyScoreLook([a, b]), false);
  assert.equal(a.frameEntity.enabled, false); assert.equal(a.root.enabled, true); assert.equal(b.frameEntity.enabled, true);
});
test("nohud turns the score display off", async () => {
  const { applyScoreLook } = await load("?look=nohud", "nohud"), p = part("hud-panel");
  assert.equal(applyScoreLook([p]), true); assert.equal(p.root.enabled, false);
});
test("simpler water changes only the Aqua sea shader", async () => {
  const { simplerWater } = await load("", "water");
  assert.equal(simplerWater("void main(){}"), "void main(){}");
  if (process.env.AQUA_SHADERS) {
    const { FS_BG } = await import(process.env.AQUA_SHADERS), out = simplerWater(FS_BG);
    assert.notEqual(out, FS_BG); assert.ok(!out.includes("vec4 n2")); assert.ok(out.includes("gl_FragColor = vec4(w, 1.0);"));
  }
});
