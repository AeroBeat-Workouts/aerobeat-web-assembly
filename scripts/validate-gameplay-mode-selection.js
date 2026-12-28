// @ts-check

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const repoRoot = resolve(new URL("../..", import.meta.url).pathname);

import {
  boxingGameplayRulesetIds,
  boxingRecipeIds,
  exactGameplayVariant,
  firstUseBoxingRecipeId,
  gameplayRulesetIds,
  hiddenBoxingGameplayRulesetIds,
  preferredBoxingColliderVariant,
  readBoxingRecipeIntent,
  readGameplayRulesetIntent,
  rendererPresentationForVariant,
  selectedGameplayProfileId,
  visibleGameplayRulesetIds
} from "../src/gameplay-mode-selection.js";

const variants = Object.freeze([
  variant("flow", gameplayRulesetIds.flow, null),
  variant("boxing", gameplayRulesetIds.boxingCollider, null),
  variant("boxing-knee", gameplayRulesetIds.boxingColliderKnee, null),
  variant("boxing-vr", gameplayRulesetIds.boxingColliderVr, null),
  variant("semantic-row", gameplayRulesetIds.boxingLanes, boxingRecipeIds.balancedHeight),
  variant("spatial-row", gameplayRulesetIds.boxingGrid, boxingRecipeIds.balancedHeight),
  variant("semantic-cut", gameplayRulesetIds.boxingLanes, boxingRecipeIds.sourceHeight),
  variant("spatial-cut", gameplayRulesetIds.boxingGrid, boxingRecipeIds.sourceHeight)
]);

// z2tx: exactly two visible product modes (Flow + Boxing collider); the legacy
// Lanes/Grid rulesets are hidden but still resolvable for stored packages.
assert.deepEqual(visibleGameplayRulesetIds, [gameplayRulesetIds.flow, gameplayRulesetIds.boxingCollider], "visible modes are exactly Flow and Boxing");
assert.deepEqual(hiddenBoxingGameplayRulesetIds, [gameplayRulesetIds.boxingLanes, gameplayRulesetIds.boxingGrid], "hidden legacy modes are exactly Lanes + Grid");
assert.deepEqual(boxingGameplayRulesetIds, [gameplayRulesetIds.boxingCollider, gameplayRulesetIds.boxingColliderKnee, gameplayRulesetIds.boxingColliderVr, gameplayRulesetIds.boxingLanes, gameplayRulesetIds.boxingGrid], "all boxing resolvable modes = collider (webcam, knee, VR) + hidden pair");
// 0.1.1 (m5ix.25): VR controllers take the VR chart; webcam keeps no-knee/knee; packages without a VR chart fall back to no-knee.
assert.equal(preferredBoxingColliderVariant(variants, true, true)?.variantId, "boxing-vr", "VR picks the VR chart even with knee strikes on");
assert.equal(preferredBoxingColliderVariant(variants, false, false)?.variantId, "boxing", "webcam without knees keeps the 250 ms chart");
assert.equal(preferredBoxingColliderVariant(variants, true, false)?.variantId, "boxing-knee", "webcam with knees keeps the knee chart");
assert.equal(preferredBoxingColliderVariant(variants.filter((entry) => entry.variantId !== "boxing-vr"), false, true)?.variantId, "boxing", "older packages without a VR chart: VR falls back to the no-knee chart");

assert.equal(firstUseBoxingRecipeId, boxingRecipeIds.balancedHeight, "Balanced Height is only the neutral first-use experimental default");
const matrix = [
  [gameplayRulesetIds.flow, null, "flow", "flow"],
  [gameplayRulesetIds.boxingCollider, null, "boxing", "boxing_collider"],
  [gameplayRulesetIds.boxingColliderKnee, null, "boxing-knee", "boxing_collider"],
  [gameplayRulesetIds.boxingLanes, boxingRecipeIds.balancedHeight, "semantic-row", "boxing_lanes"],
  [gameplayRulesetIds.boxingLanes, boxingRecipeIds.sourceHeight, "semantic-cut", "boxing_lanes"],
  [gameplayRulesetIds.boxingGrid, boxingRecipeIds.balancedHeight, "spatial-row", "boxing_spatial_grid"],
  [gameplayRulesetIds.boxingGrid, boxingRecipeIds.sourceHeight, "spatial-cut", "boxing_spatial_grid"]
];
for (const [rulesetId, recipeId, expectedId, expectedPresentation] of matrix) {
  const selected = exactGameplayVariant(variants, rulesetId, recipeId);
  assert.ok(selected?.variantId, `${rulesetId} resolves an authored variant`);
  assert.equal(selected.variantId, expectedId, `${rulesetId}+${recipeId} → profile ${expectedId}`);
  assert.equal(selectedGameplayProfileId(selected), rulesetId === gameplayRulesetIds.boxingColliderKnee ? "boxing" : expectedId, `${selected.variantId} maps back to its visible profile ID`);
  assert.equal(rendererPresentationForVariant(selected), expectedPresentation, `${selected.variantId} maps to presentation ${expectedPresentation}`);
}
// The new Boxing collider mode resolves on ruleset alone regardless of any supplied
// recipe (single-variant packages carry no conversion recipe).
assert.equal(exactGameplayVariant(variants, gameplayRulesetIds.boxingCollider, boxingRecipeIds.balancedHeight)?.variantId, "boxing", "boxing collider resolution ignores any retained recipe");
assert.equal(preferredBoxingColliderVariant(variants, true)?.variantId, "boxing-knee", "default-on Knee strikes selects the already-authored knee chart");
assert.equal(preferredBoxingColliderVariant(variants, false)?.variantId, "boxing", "off selects the unchanged no-knee chart");
assert.equal(preferredBoxingColliderVariant(variants.filter((entry) => entry.variantId !== "boxing-knee"), true)?.variantId, "boxing", "stored single-collider packages safely select no-knee without a new message");
assert.equal(exactGameplayVariant(variants.filter((entry) => entry.variantId !== "spatial-cut"), gameplayRulesetIds.boxingGrid, boxingRecipeIds.sourceHeight), null, "selection never fabricates a missing variant");
assert.throws(() => readGameplayRulesetIntent({ rulesetId: "flow_grid_v2" }), /invalid/u, "the retired Flow Grid ID is no longer an accepted selection intent");
assert.equal(readGameplayRulesetIntent({ rulesetId: gameplayRulesetIds.flow }), gameplayRulesetIds.flow);
assert.equal(readGameplayRulesetIntent({ rulesetId: gameplayRulesetIds.boxingCollider }), gameplayRulesetIds.boxingCollider, "the Boxing collider ID is an accepted selection intent");
assert.equal(readGameplayRulesetIntent({ rulesetId: gameplayRulesetIds.boxingLanes }), gameplayRulesetIds.boxingLanes, "hidden Lanes ID still resolvable for stored-package playback");
assert.equal(exactGameplayVariant(variants.filter((entry) => entry.variantId !== "flow"), gameplayRulesetIds.flow, null), null, "Flow selection never synthesizes a missing variant");
assert.equal(readBoxingRecipeIntent({ recipeId: boxingRecipeIds.sourceHeight }), boxingRecipeIds.sourceHeight);
for (const hostile of [
  { rulesetId: gameplayRulesetIds.flow, recipeId: boxingRecipeIds.balancedHeight },
  Object.create({ rulesetId: gameplayRulesetIds.flow }),
  Object.assign(Object.create(null), { rulesetId: gameplayRulesetIds.flow }),
  { rulesetId: "semantic-row" }
]) assert.throws(() => readGameplayRulesetIntent(hostile), /invalid/u);
let getterCalls = 0; const accessor = {}; Object.defineProperty(accessor, "recipeId", { enumerable: true, get() { getterCalls += 1; return boxingRecipeIds.balancedHeight; } });
assert.throws(() => readBoxingRecipeIntent(accessor), /invalid/u); assert.equal(getterCalls, 0, "scalar intent validation never executes accessors");
assert.throws(() => readBoxingRecipeIntent({ recipeId: boxingRecipeIds.balancedHeight, bundle: { private: true } }), /invalid/u, "objects cannot cross the scalar UI boundary");

// 0.0.54 W2 supportedRecipeIds audit — assembly side:
//   (a) service-graph.js constructs createAeroContentRuntime with ONLY a
//       persistenceResolver — NO supportedRecipeIds/supportedRulesetIds option
//       is ever passed from the assembly (verified structurally below against
//       every call site in src/);
//   (b) the rebaselined 3C9D successor fixture (aerobeat-web-content/fixtures/
//       flow-colliders-3c9d-successor-v1.json) is the new-shape reference:
//       its raw chart omits any recipe identity on the collider mode and
//       carries no other boxing chart, and exactGameplayVariant resolves the
//       collider variant from that shape.
//   The c66a7de content-runtime `supportedRecipeIds` skip for
//   boxing_collider_v1 variants lives in the content repo (its own oracle set);
//   combining (a)+(b)+that, the no-recipe collider variant is both accepted by
//   the real runtime and resolvable by selectGameplayAxes for BOTH shapes.
{
  const fs = await import("node:fs");
  const path = await import("node:path");
  const callSites = [];
  const walkTree = (dir) => { for (const entry of fs.readdirSync(dir, { withFileTypes: true })) { const full = path.join(dir, entry.name); if (entry.isDirectory()) walkTree(full); else if (/\.js$/u.test(entry.name)) callSites.push({ file: full, source: fs.readFileSync(full, "utf8") }); } };
  walkTree(path.resolve(new URL("..", import.meta.url).pathname, "src"));
  const constructCalls = callSites.filter(({ source }) => source.includes("createAeroContentRuntime(")).map(({ file, source }) => ({ file, source: source.slice(source.indexOf("createAeroContentRuntime("), source.indexOf("createAeroContentRuntime(") + 2000) }));
  assert.ok(constructCalls.length >= 1, "service graph constructs the content runtime");
  for (const { file, source } of constructCalls) {
    assert.doesNotMatch(source, /supportedRecipeIds|supportedRulesetIds/u, `${file}: assembly must not pass restrictive recipe/ruleset restriction options into createAeroContentRuntime`);
  }
  const fixture = JSON.parse(readFileSync(resolve(repoRoot, "aerobeat-web-content", "fixtures", "flow-colliders-3c9d-successor-v1.json"), "utf8"));
  const charts = Array.isArray(fixture.package.charts) ? fixture.package.charts : [];
  const colliderChart = charts.find((chart) => chart.mode === "boxing");
  assert.ok(colliderChart, "new-shape successor fixture carries the boxing (collider) chart");
  assert.equal(colliderChart.recipeId, undefined, "the raw collider chart omits the recipeId key entirely (no recipe identity authored)");
  assert.equal(charts.filter((chart) => chart.mode === "boxing").length, 1, "the new-shape package carries exactly one boxing chart (sole boxing_collider_v1 variant; no Lanes/Grid pair)");
  const projectionVariants = [
    Object.freeze({ variantId: "fixture-flow", rulesetId: "flow_colliders_v1", recipeId: null }),
    Object.freeze({ variantId: "fixture-boxing-collider", rulesetId: "boxing_collider_v1" })
  ];
  const target = exactGameplayVariant(projectionVariants, gameplayRulesetIds.boxingCollider, null);
  assert.equal(target?.variantId, "fixture-boxing-collider", "selectGameplayAxes resolution picks the sole no-recipe collider variant for a new-import package shape");
}

// The assembly's future-only input must exclude content's preserved old-variant
// objects. Gameplay keeps those objects itself (including their immutable truth).
// Normal between-run configuration must instead receive the entire newly selected
// timeline so a stopped Boxing→Flow→Play or Flow→Boxing→Play is not truncated.
{
  const source = readFileSync(resolve(repoRoot, "aerobeat-web-assembly", "src", "index.js"), "utf8");
  const configuration = source.match(/^  configureGameplayFromContent\(futureOnly,[^\n]*\) \{(?<body>[\s\S]*?)\n  \}/mu)?.groups?.body;
  assert.ok(configuration, "locate the gameplay configuration method before checking timeline filtering");
  // 0.0.86: this was a source-text regex asserting the OLD conditional filter
  // shape. Source-shape assertions are exactly how the hard-lock shipped three
  // times, so the behaviour is now asserted for real in
  // scripts/validate-mode-switch-after-complete.js, which drives the actual
  // assembly methods against the real strict gameplay coordinator for completed
  // AND paused Flow->Boxing switches. Keep only the shape that must survive:
  // the selected-variant filter plus the fall-through that preserves gameplay's
  // strict rejection of genuinely inconsistent content.
  assert.match(configuration, /content\.resolvedEvents\.filter\(\(event\) => event\.variantId === content\.selectedVariant\.variantId && event\.chartId === content\.selectedVariant\.chartId\)/u, "configuration must filter foreign-variant events out of the selected timeline");
  assert.match(configuration, /selectedVariantEvents\.length > 0 \? selectedVariantEvents : content\.resolvedEvents/u, "a fully inconsistent snapshot must pass through so gameplay's strict validator still rejects it");
  assert.match(configuration, /if \(futureOnly\) this\.graph\.gameplay\.applyFutureContent\(configuration\);/u, "paused swap must preserve gameplay's own previous event truth");
  assert.match(configuration, /this\.graph\.gameplay\.configureContent\(configuration,/u, "stopped switch configures fresh gameplay before Play");
  const selection = source.match(/async performSelectVariant\(variantId, modifierIds, owner\) \{(?<body>[\s\S]*?)\n  \}/u)?.groups?.body ?? "";
  assert.match(selection, /const futureOnly = configured && \["calibrating", "paused_manual", "paused_tracking"\]\.includes\(gameplay\.session\.state\) && this\.sessionStartRequested;/u, "stopped/completed sessions cannot take future-only branch");
  assert.match(selection, /catch \(error\) \{[\s\S]*?this\.recoverFailedContentConfiguration\(error, graph\);[\s\S]*?return this\.getSnapshot\(\);/u, "failed configuration must make fresh Start possible and report error");
}

console.log("Exact z2tx variant selection matrix and assembly mode-swap/stop recovery assertions passed.");

function variant(variantId, rulesetId, recipeId) { return Object.freeze({ variantId, rulesetId, recipeId }); }
