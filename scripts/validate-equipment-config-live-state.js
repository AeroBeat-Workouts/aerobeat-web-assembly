// @ts-check
// 0.0.64 P1: source-contract oracle for the grouped, live equipment controls.
// The high-fidelity behavior (real controls, explicit render, preview records,
// responsive direct/iframe geometry, Reset, Export and privacy) is exercised by
// validate-equipment-config-panel-browser.js and validate-product-shell-matrix.js.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEquipmentConfigYaml, serializeEquipmentConfigYaml, validateEquipmentConfig } from "../src/equipment-config.js";
import { equipmentConfigDefaults } from "../src/equipment-config-defaults.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(resolve(root, "src/index.js"), "utf8");

const expectedStaticPaths = Object.freeze([
  "flow.perHand.left.scale", "flow.perHand.right.scale", "flow.saber.ease.type",
  "flow.saber.ease.durationMs", "flow.saber.blendRadius", "boxing.perHand.left.scale",
  "boxing.perHand.right.scale", "boxing.glove.ease.type", "boxing.glove.ease.durationMs",
  "boxing.glove.upcomingBeatWindowMs"
]);

// Raw-YAML editing and its staged Apply path must be removed, not hidden.
for (const legacy of ["setEquipmentConfigYaml(", "validateEquipmentConfigDraft(", "equipmentConfigTextarea(", "equipment-config-apply", "Equipment YAML", "Apply config"]) {
  assert.equal(source.includes(legacy), false, `legacy equipment authoring path must be absent: ${legacy}`);
}
assert.equal(/<textarea\b[^>]*data-equipment-config-field/iu.test(source), false, "equipment authoring must not contain a textarea");

// The grouped native controls generate independent XYZ controls for every base,
// Flow zone-local, and Boxing state rotation, alongside each zone heading.
for (const path of expectedStaticPaths) assert.equal(source.split(`path:"${path}"`).length - 1, 1, `one static control descriptor required for ${path}`);
for (const token of [
  'xyzControls("flow.perHand.left.rotationEulerDeg"', 'xyzControls("flow.perHand.right.rotationEulerDeg"',
  'path:`flow.saber.zones.${zone}.headingDeg`', 'xyzControls(`flow.saber.zones.${zone}.localRotationEulerDeg`',
  'xyzControls("boxing.perHand.left.rotationEulerDeg"', 'xyzControls("boxing.perHand.right.rotationEulerDeg"',
  'xyzControls(`boxing.glove.states.${state}.rotationEulerDeg`'
]) assert(source.includes(token), `missing generated XYZ/heading controls: ${token}`);
for (const group of ["Flow · hand transforms", "Flow · saber zones", "Boxing · hand transforms", "Boxing · glove states"]) assert(source.includes(`label:"${group}"`), `missing group ${group}`);

// Accepted control edits validate atomically, reset stateful Boxing easing,
// keep Flow on its stateless cadence-independent field, refresh controls, and
// explicitly render even when the display loop is stopped.
const commitStart = source.indexOf("\n  async commitEquipmentConfig(");
const queueStart = source.indexOf("\n  queueEquipmentConfigCommit(");
const applyStart = source.indexOf("\n  applyEquipmentConfigControl(");
const resetStart = source.indexOf("\n  resetEquipmentConfig(");
const exportStart = source.indexOf("\n  exportEquipmentConfig(");
const controlsStart = source.indexOf("\n  renderEquipmentConfigControls(");
assert(commitStart > 0 && queueStart > commitStart && applyStart > queueStart && resetStart > applyStart && exportStart > resetStart && controlsStart > exportStart, "live equipment methods must exist in canonical order");
const commitBody=source.slice(commitStart,queueStart),queueBody=source.slice(queueStart,applyStart),applyBody = source.slice(applyStart, resetStart);
assert(applyBody.includes("equipmentConfigCandidate(this.equipmentConfigDraft, path, value)"), "field edit must merge against the latest validated pending draft");
assert(applyBody.includes('this.queueEquipmentConfigCommit(candidate, "Equipment config updated.")'), "field edit must enter the serialized config commit queue");
assert(commitBody.includes("await this.equipmentIdentityFor(candidate)")&&commitBody.includes("this.equipmentConfig = candidate; this.equipmentConfigIdentity = identity"),"config and strict SHA-256 identity commit atomically after the async boundary");
assert(commitBody.includes("this.gloveRotationTracker.reset()") && !source.includes("saberTargetTracker"), "field edit must reset Boxing easing without reintroducing cadence-dependent Flow state");
assert(commitBody.includes('this.configureGameplayFromContent(false, "visual_test")') && !commitBody.includes("startSession("), "active Test edits must reseed gameplay without restarting transport");
assert(commitBody.includes("this.renderEquipmentConfigControls()") && commitBody.includes("this.renderGameplay()"), "field edit must refresh controls and explicitly render a frame");
assert(queueBody.includes("canonicalEquipmentConfigJson(candidate) === canonicalEquipmentConfigJson(this.equipmentConfigDraft)"), "duplicate input/change candidates must be suppressed");
assert(queueBody.includes("this.equipmentConfigDraft = candidate") && queueBody.includes("this.equipmentConfigCommitTail.then(operation, operation)"), "pending drafts must merge before serialized SHA commits");
assert(queueBody.includes("this.isCurrent(connectionGeneration, graph)"), "queued commits must reject stale lifecycle owners");
const trackerSource = readFileSync(new URL('../src/glove-rotation-states.js', import.meta.url), 'utf8');
assert(trackerSource.includes("if (snapshot.session?.state === 'paused_manual') turn = createTurnTracker()"), "paused Boxing tracker must resolve immediate endpoint poses");
assert(source.includes("squareRadialSaberTarget(position.x, 1-position.y, config.zones, config.blendRadius, { x: center.x, y: 1-center.y }, equipmentEulerDegreesToQuaternion(this.equipmentConfig.flow.perHand[hand].rotationEulerDeg))"), "Flow must resolve directly from the stateless cadence-independent spatial field (pivoted per-hand shoulder)");
const resolveEquipmentPosesBody = source.slice(source.indexOf("\n  resolveEquipmentPoses("), source.indexOf("\n  visualTestProductionFrame(", source.indexOf("\n  resolveEquipmentPoses(")));
assert(resolveEquipmentPosesBody.includes("this.computeFlowQuaternionTargets(graph, poseInput, visualTest)"), "Test and Play Flow orientation must consume the current private pose input");
assert.equal(resolveEquipmentPosesBody.includes("visualTest ? poseInput : null"), false, "Play Flow orientation must never discard its current private pose input");

const resetBody = source.slice(resetStart, exportStart);
assert(resetBody.includes("validateEquipmentConfig(equipmentConfigDefaults)"), "Reset must restore validated build defaults");
assert(resetBody.includes('this.queueEquipmentConfigCommit(validateEquipmentConfig(equipmentConfigDefaults), "Reset to build defaults.")'), "Reset must use the same serialized identity/reseed path");

const exportBody = source.slice(exportStart, controlsStart);
assert(exportBody.includes("serializeEquipmentConfigYaml(this.equipmentConfig)"), "Export must serialize live validated state, not draft text");
assert(exportBody.includes("aerobeat-equipment-config.yaml") && exportBody.includes("text/yaml"), "Export filename and MIME must remain deterministic");
assert(exportBody.includes("event?.isTrusted") && exportBody.includes("URL.revokeObjectURL"), "Export remains trusted-local and revokes its URL");

const controlsBody = source.slice(controlsStart, source.indexOf("\n}\n\nfunction environmentAssetOptions", controlsStart));
assert(controlsBody.includes("[data-equipment-config-field]"), "control renderer must synchronize grouped fields");
assert(controlsBody.includes("[data-equipment-preview-toggle='true']"), "control renderer must synchronize Test preview toggle");
assert(controlsBody.includes("control.disabled = !enabled"), "controls must remain Test-authoring gated");

// Preview evidence is renderer-only and the public shell must not publish it.
assert(source.includes("testEquipmentInput(this.testEquipmentMouseHand, this.testEquipmentPointerPosition)"), "private per-frame deterministic Test preview evidence required");
assert(source.includes("visualTest && !this.testEquipmentVisible"), "Test preview off must still suppress equipment");
assert(source.includes("this.testAutomaticFeedbackEnabled = true") && source.includes("this.testEquipmentMouseHand = \"right\"") && source.includes("this.testEquipmentPointerPosition = null"), "private authoring defaults must be explicit");
assert(source.includes("projectSessionTargets(events, gameplay, nowMs, this.renderEventIndex, timingWindowMs, this.testAutomaticFeedbackEnabled, (presentation===\"flow\"?setup.flowColliderVolume:setup.boxingColliderVolume).colliderDepthBackward)"), "one private feedback flag must gate target projection (B2.2 collider depth)");
assert(source.includes('Symbol.for("aerobeat.web-gameplay.internal-flow-slice")') && source.includes("acceptedFlowSliceT, this.testAutomaticFeedbackEnabled, isBoxingColliderForAftermath ? heightTuning : null)"), "the same private feedback flag must gate aftermath projection through the accepted first-contact lookup");
assert(source.includes('this.canvasElement().addEventListener("pointerdown", this.boundTestEquipmentPointerDown)') && source.includes('this.canvasElement().addEventListener("pointermove", this.boundTestEquipmentPointerMove)'), "direct canvas touch-down and pointermove ownership required");
assert(source.includes('document.addEventListener(type, this.boundTestEquipmentPointerRelease)') && source.includes('document.removeEventListener(type, this.boundTestEquipmentPointerRelease)'), "touch ownership must release outside the canvas and detach cleanly");
assert(source.includes('this.testEquipmentTouchPointerId = event.pointerId') && source.includes('event.pointerId !== this.testEquipmentTouchPointerId') && source.includes('this.projectTestEquipmentPointer(event)') && source.includes('this.testEquipmentTouchPointerId = null'), "first touch must latch and project on down, move exclusively by pointer ID, and release on completion");
assert(source.includes('this.graph?.renderer.projectDebugEquipmentAnchor(event.clientX, event.clientY)') && source.includes('point === null || !Object.isFrozen(point)'), "pointer handling must use the renderer camera projection seam and retain last valid result");
assert(source.includes('<canvas data-role="renderer" class="renderer" style="touch-action:none">'), "touch canvas must preserve pointer events during drags");
assert.equal(source.includes("normalizedTestEquipmentPointer"), false, "obsolete whole-canvas normalization path must be removed");
const pointerBody = source.slice(source.indexOf("\n  handleTestEquipmentPointerMove("), source.indexOf("\n  setTestEquipmentVisible(", source.indexOf("\n  handleTestEquipmentPointerMove(")));
assert.equal(pointerBody.includes("pointerleave"), false, "pointer movement handler must not clear latched position on leave");
assert(source.includes("setDebugCameraAuthoringInputEnabled(hand === \"off\")"), "hand selection must own renderer camera input gate");
assert(source.includes("const cameraControlEnabled = snapshot.enabled;") && source.includes("debugCameraAuthoringControlEnabled() { return this.debugCameraSnapshot().enabled; }"), "explicit camera buttons and pose files must remain available with a selected simulated hand");
const resetAuthoringStart = source.indexOf("\n  resetTestEquipmentAuthoringState(");
const resetAuthoringEnd = source.indexOf("\n  setTestAutomaticFeedbackEnabled(", resetAuthoringStart);
const resetAuthoringBody = source.slice(resetAuthoringStart, resetAuthoringEnd);
assert(resetAuthoringBody.includes("this.testAutomaticFeedbackEnabled = true") && resetAuthoringBody.includes("this.testEquipmentMouseHand = \"right\"") && resetAuthoringBody.includes("this.testEquipmentPointerPosition = null") && resetAuthoringBody.includes("setDebugCameraAuthoringInputEnabled(false)"), "one reset helper must restore default Right Test hand and disable free-camera input");
assert(source.includes("if (action === \"test\") { this.testEquipmentVisible = true; this.resetTestEquipmentAuthoringState({ render:false }); }") && source.includes("if (document.hidden) { this.resetTestEquipmentAuthoringState({ render:false });") && (source.match(/this\.resetTestEquipmentAuthoringState\(\{ render:false \}\);/gu) ?? []).length >= 5, "fresh Test, hidden, terminal, stop/reset, and teardown boundaries must reset private authoring state");
for (const token of ["Automatic GREAT/MISS feedback", "Mouse or touch-controlled hand", "data-equipment-mouse-hand=\"off\"", "data-equipment-mouse-hand=\"left\"", "data-equipment-mouse-hand=\"right\""]) assert(source.includes(token), `missing accessible private authoring control: ${token}`);
for (const key of ["testEquipmentVisible:", "testAutomaticFeedbackEnabled:", "testEquipmentMouseHand:", "testEquipmentPointerPosition:"]) assert.equal(source.includes(key), false, `${key} must not enter public records`);

// Deterministic YAML is still an export/bake artifact and round-trips exactly.
const defaults = validateEquipmentConfig(equipmentConfigDefaults);
const yaml = serializeEquipmentConfigYaml(defaults);
assert.deepEqual(parseEquipmentConfigYaml(yaml), defaults, "live defaults must round-trip through deterministic export YAML");
assert.equal(Object.isFrozen(defaults), true, "validated live config remains deeply frozen");

console.log("Equipment config grouped live-state source oracle PASS.");
