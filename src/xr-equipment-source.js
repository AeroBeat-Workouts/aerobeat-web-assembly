// @ts-check

import { createResolvedEquipmentPose, equipmentEulerDegreesToQuaternion, gloveObbGeometry, markBuiltGameplayInput, multiplyEquipmentQuaternions, normalizeEquipmentQuaternion, saberCapsuleGeometry } from "@aerobeat/web-contracts";

/**
 * XR controller equipment source (VR slice 0, headless).
 *
 * Converts WebXR grip poses (metres, `local-floor` reference space: +X right,
 * +Y up, -Z forward) into the same `{input, equipmentPoses}` pair that the
 * Visual Test pointer path builds (`test-equipment-authoring.js`), so the
 * unchanged gameplay coordinator judges real 6DoF controller poses.
 *
 * Judge space is body-relative: 1 WU = a quarter of the T-pose wrist span,
 * column centres X = 0..3 with the body centre at X = 1.5, shoulder height at
 * Y = 1, and +Z pointing back toward the athlete (notes arrive from -Z).
 *
 * Orientation is the real controller rotation. Unlike the webcam path, no
 * wrist-vs-shoulder saber angle field and no chart-predicted glove state are
 * applied. Gameplay must therefore be created with an identity
 * `reprojectEquipmentPose` (or none) so interpolation slerps the stored
 * controller orientation instead of re-deriving it from position.
 */

/** @typedef {Readonly<{x:number,y:number,z:number}>} XrVector3 */
/** @typedef {Readonly<{x:number,y:number,z:number,w:number}>} XrQuaternion */
/** @typedef {Readonly<{position: XrVector3, orientation: XrQuaternion}>} XrGripPose */
/**
 * @typedef {Object} XrCalibration
 * @property {number} shoulderHeightM Shoulder height above the floor; judge Y = 1.
 * @property {number} armSpanM T-pose wrist-to-wrist span; the grid width.
 * @property {number} facingYawRad Player facing, rotation about +Y from the reference -Z forward (positive turns left).
 * @property {number} hitPlaneDistanceM Hit plane distance in front of the body centre; judge Z = 0.
 * @property {Readonly<{x:number,z:number}>} bodyCentreM Floor position of the body centre.
 * @property {number} cellMetres Metres per judge world unit (one grid cell); default armSpanM / 4.
 */

/** Sensible adult defaults until a controller T-pose calibration is captured. */
export const defaultXrCalibration = Object.freeze({
  shoulderHeightM: 1.4,
  armSpanM: 1.6,
  facingYawRad: 0,
  hitPlaneDistanceM: 0.45,
  bodyCentreM: Object.freeze({ x: 0, z: 0 })
});

/** Glove anchor sits this far along the grip's forward (-Z) axis, at the knuckles. */
export const xrGloveForwardOffsetM = 0.06;

/** Blade along the grip's forward (-Z) axis: maps the saber's local +X onto -Z (tracked hands: along the fingers). */
const SABER_GRIP_OFFSET = equipmentEulerDegreesToQuaternion({ x: 0, y: 90, z: 0 });
/**
 * A held controller's saber pose in grip space (aerobeat-web-renderer-fpq). Derrick tuned it on his Quest 3
 * (Dec 25) on the in-VR saber tuning page: blade straight up the Touch handle (grip -Z, no pitch or yaw),
 * rolled 180 deg about the handle and slid 6 cm toward the tip (tip ~1.06 m from the grip). The Dec 24
 * 45 deg tilt toward the pointing ray was rejected. Pitch turns about grip X (positive leans the blade from
 * grip -Z toward grip -Y), then yaw about grip Y, then roll about grip Z (the handle); the right hand
 * mirrors yaw and roll. offsetCm slides the whole saber along its blade (+ toward the tip). Collider and
 * visual both come from judgeGrip, so they share this pose. Tracked hands keep the blade along the fingers.
 * @typedef {Readonly<{pitchDeg:number,yawDeg:number,rollDeg:number,offsetCm:number}>} XrSaberGripPose
 */
/** @type {XrSaberGripPose} */
export const xrSaberGripPose = Object.freeze({ pitchDeg: 0, yawDeg: 0, rollDeg: -180, offsetCm: 6 });
/** The held pose's grip-space turn (pitch, yaw, roll; the right hand mirrors yaw and roll). @param {XrSaberGripPose} pose @param {"left"|"right"} hand */
function saberGripTurn(pose, hand) {
  const mirror = hand === "right" ? -1 : 1;
  // `|| 0` keeps a pitch-only turn free of -0 components, exactly the pre-tuning tilt quaternion.
  return equipmentEulerDegreesToQuaternion({ x: -pose.pitchDeg, y: pose.yawDeg * mirror || 0, z: pose.rollDeg * mirror || 0 });
}
/**
 * The held-controller saber turn in saber-local axes: SABER_GRIP_OFFSET^-1 * saberGripTurn * SABER_GRIP_OFFSET.
 * A saber orientation W whose implied grip is W * SABER_GRIP_OFFSET^-1 (the webcam Flow field, uo78l: the
 * athlete's fist holds an imagined Touch controller) becomes the held VR saber pose by W * this turn, so a
 * VR re-tune of xrSaberGripPose moves both. VR itself never calls this.
 * @param {"left"|"right"} hand @param {XrSaberGripPose} [pose]
 */
export function xrHeldSaberLocalTurn(hand, pose = xrSaberGripPose) {
  const inverseOffset = { x: -SABER_GRIP_OFFSET.x, y: -SABER_GRIP_OFFSET.y, z: -SABER_GRIP_OFFSET.z, w: SABER_GRIP_OFFSET.w };
  return normalizeEquipmentQuaternion(multiplyEquipmentQuaternions(multiplyEquipmentQuaternions(inverseOffset, saberGripTurn(pose, hand)), SABER_GRIP_OFFSET));
}
const DEFAULT_SCALE = Object.freeze({ flow: 2, boxing: 0.75 });
/** Beat Saber-like saber in VR: the blade tip ~1 m from the grip, the hilt centred in the hand. */
export const xrSaberTipFromGripM = 1.0;
/** The saber model and collider share one canonical 0.75-unit shape; its hilt is the first 0.18/0.75. */
const SABER_HILT_FRACTION = 0.18 / 0.75;
/** Saber length (m, hilt + blade) and how far its root sits behind the grip, for the tip distance above. */
const SABER_TOTAL_M = xrSaberTipFromGripM / (1 - SABER_HILT_FRACTION / 2);
const SABER_ROOT_BEHIND_GRIP_M = SABER_TOTAL_M * SABER_HILT_FRACTION / 2;
/**
 * Where a held controller's saber root (its hilt end, the pose anchor's local origin) sits along the blade
 * from the grip, as a fraction of the saber's length: -(root behind grip - offsetCm) / saber length. The
 * webcam Flow saber (bwbkg) uses it to take the full VR grip (hilt centred in the fist, slid offsetCm toward
 * the tip). Webcam has no metric cell size, so the slide is proportional to saber length, exactly the
 * ratio VR has at every calibration. VR itself never calls this. @param {XrSaberGripPose} [pose]
 */
export function xrHeldSaberRootAlongBlade(pose = xrSaberGripPose) { return -(SABER_ROOT_BEHIND_GRIP_M - pose.offsetCm / 100) / SABER_TOTAL_M; }
/** Uniform pose scale that makes the saber SABER_TOTAL_M long at this calibration (model = collider). @param {Readonly<XrCalibration>} calibration */
export function xrSaberScale(calibration) { return SABER_TOTAL_M / calibration.cellMetres / 0.75; }
/** Visible VR glove fist radius (m), measured at 0.495 m per glove-model unit: half its 0.185 m width there. The fist scales
 *  linearly with the glove, so the approved 1.5x glove (0.45 m per unit, 223) has a 0.0925 x 0.45 / 0.495 ~= 0.0841 m fist. */
export const xrGloveFistRadiusM = 0.0925;
/**
 * Boxing pose scale whose glove collider radius (0.34 x scale cells) matches the visible glove's fist,
 * so what the athlete sees is what hits (Derrick, Dec 24). `metresPerModelUnit` is the renderer's
 * xrGloveMetresPerModelUnit() (fixed at the approved 1.5x glove, 0.45).
 * @param {Readonly<XrCalibration>} calibration @param {number} metresPerModelUnit
 */
export function xrGloveScale(calibration, metresPerModelUnit) { return xrGloveFistRadiusM * metresPerModelUnit / 0.495 / calibration.cellMetres / 0.34; }

/** Identity projector for gameplay: keep the stored controller orientation between samples. */
export const xrIdentityEquipmentProjector = (/** @type {import("@aerobeat/web-contracts").AeroResolvedEquipmentPose} */ pose) => pose;

/** @param {unknown} value @returns {value is number} */
const finite = (value) => typeof value === "number" && Number.isFinite(value);

/**
 * Validate a calibration record, filling omitted fields from the defaults.
 * @param {Partial<XrCalibration>} [partial]
 * @returns {Readonly<XrCalibration>}
 */
export function createXrCalibration(partial = {}) {
  const merged = { ...defaultXrCalibration, ...partial };
  const centre = merged.bodyCentreM;
  const cellMetres = partial.cellMetres ?? merged.armSpanM / 4;
  if (!finite(cellMetres) || cellMetres <= 0 || !finite(merged.shoulderHeightM) || merged.shoulderHeightM <= 0 || !finite(merged.armSpanM) || merged.armSpanM <= 0 || !finite(merged.facingYawRad) || !finite(merged.hitPlaneDistanceM) || merged.hitPlaneDistanceM < 0 || !centre || !finite(centre.x) || !finite(centre.z)) throw new TypeError("xr_calibration_invalid");
  return Object.freeze({ shoulderHeightM: merged.shoulderHeightM, armSpanM: merged.armSpanM, facingYawRad: merged.facingYawRad, hitPlaneDistanceM: merged.hitPlaneDistanceM, bodyCentreM: Object.freeze({ x: centre.x, z: centre.z }), cellMetres });
}

/**
 * Map one reference-space point (metres) into judge WU. Z is measured depth
 * relative to the hit plane (+Z toward the athlete); the source currently
 * pins equipment anchors to Z = 0 because the unchanged judge requires it.
 * @param {Readonly<XrCalibration>} calibration @param {XrVector3} point
 * @returns {XrVector3}
 */
export function xrPointToJudge(calibration, point) {
  const cos = Math.cos(calibration.facingYawRad); const sin = Math.sin(calibration.facingYawRad);
  const dx = point.x - calibration.bodyCentreM.x; const dz = point.z - calibration.bodyCentreM.z;
  const right = dx * cos - dz * sin; // right = (cos, 0, -sin)
  const forward = -dx * sin - dz * cos; // forward = (-sin, 0, -cos)
  return Object.freeze({ x: 1.5 + right / calibration.cellMetres, y: 1 + (point.y - calibration.shoulderHeightM) / calibration.cellMetres, z: (calibration.hitPlaneDistanceM - forward) / calibration.cellMetres });
}

/**
 * Express a reference-space orientation in judge axes (judge = reference
 * rotated by the facing yaw), so the rotation stays real 6DoF.
 * @param {Readonly<XrCalibration>} calibration @param {XrQuaternion} orientation
 * @returns {XrQuaternion}
 */
export function xrOrientationToJudge(calibration, orientation) {
  const half = calibration.facingYawRad / 2;
  const inverseYaw = Object.freeze({ x: 0, y: -Math.sin(half), z: 0, w: Math.cos(half) });
  return multiplyEquipmentQuaternions(inverseYaw, normalizeEquipmentQuaternion(orientation));
}

/** @param {XrQuaternion} q @param {XrVector3} v @returns {XrVector3} */
function rotate(q, v) {
  const tx = 2 * (q.y * v.z - q.z * v.y); const ty = 2 * (q.z * v.x - q.x * v.z); const tz = 2 * (q.x * v.y - q.y * v.x);
  return Object.freeze({ x: v.x + q.w * tx + (q.y * tz - q.z * ty), y: v.y + q.w * ty + (q.z * tx - q.x * tz), z: v.z + q.w * tz + (q.x * ty - q.y * tx) });
}

/** @param {unknown} grip @returns {grip is XrGripPose} */
function isGripPose(grip) {
  if (!grip || typeof grip !== "object") return false;
  const { position, orientation } = /** @type {Record<string, Record<string, unknown>>} */ (grip);
  return Boolean(position && orientation) && [position.x, position.y, position.z, orientation.x, orientation.y, orientation.z, orientation.w].every(finite);
}

/**
 * Judge-space equipment point and orientation for one grip.
 * @param {"flow"|"boxing"} mode @param {XrGripPose} grip @param {Readonly<XrCalibration>} calibration @param {boolean} [controller] The grip is a held controller (not a tracked hand).
 * @param {XrSaberGripPose} [saberGrip] A held controller's saber pose in grip space. @param {"left"|"right"} [hand]
 */
function judgeGrip(mode, grip, calibration, controller = false, saberGrip = xrSaberGripPose, hand = "left") {
  const orientation = normalizeEquipmentQuaternion(grip.orientation);
  // Glove: a held controller's fist is centred on the grip (the visible glove wraps it, 5ovqk);
  // a tracked hand keeps the knuckles ahead of the palm. Saber: its root behind the grip along the blade,
  // so the hilt is centred in the hand; a held controller's saber follows xrSaberGripPose (fpq).
  const held = mode === "flow" && controller;
  const turned = held && (saberGrip.pitchDeg !== 0 || saberGrip.yawDeg !== 0 || saberGrip.rollDeg !== 0);
  const turn = turned ? saberGripTurn(saberGrip, hand) : null;
  const gripRotation = turn ? multiplyEquipmentQuaternions(turn, SABER_GRIP_OFFSET) : SABER_GRIP_OFFSET;
  // How far the saber root sits behind the grip along the blade. A pitch-only pose (tracked hands, old
  // captures) keeps the exact pre-tuning sin/cos arithmetic; otherwise the blade is the turned grip -Z.
  const back = SABER_ROOT_BEHIND_GRIP_M - (held ? saberGrip.offsetCm / 100 : 0);
  const pitch = held ? saberGrip.pitchDeg * Math.PI / 180 : 0;
  const blade = turn && (saberGrip.yawDeg !== 0 || saberGrip.rollDeg !== 0) ? rotate(turn, { x: 0, y: 0, z: -1 }) : null;
  const root = blade ? { x: -blade.x * back, y: -blade.y * back, z: -blade.z * back } : { x: 0, y: back * Math.sin(pitch), z: back * Math.cos(pitch) };
  const forward = mode === "boxing" ? rotate(orientation, { x: 0, y: 0, z: controller ? 0 : -xrGloveForwardOffsetM }) : rotate(orientation, root);
  const point = xrPointToJudge(calibration, { x: grip.position.x + forward.x, y: grip.position.y + forward.y, z: grip.position.z + forward.z });
  const judgeOrientation = xrOrientationToJudge(calibration, orientation);
  return Object.freeze({ point, orientation: mode === "flow" ? multiplyEquipmentQuaternions(judgeOrientation, gripRotation) : judgeOrientation });
}

/**
 * Build one strict `{input, equipmentPoses}` frame from both controller grips.
 * Returns null when either grip is missing or invalid (controller loss
 * handling is a later slice). Stamp `timestampMs` with the XR frame callback
 * time, never `predictedDisplayTime`.
 *
 * @param {Readonly<{
 *   mode: "flow"|"boxing",
 *   grips: Readonly<{left: unknown, right: unknown}>,
 *   calibration?: Readonly<XrCalibration>,
 *   identity: Readonly<{frameSequence:number,timestampMs:number,sourceIdentity:string,calibrationId:string}>,
 *   configIdentity: import("@aerobeat/web-contracts").AeroEquipmentConfigIdentity,
 *   scale?: number,
 *   head?: unknown,
 *   depth?: boolean,
 *   readiness?: "countdown"|"ready",
 *   activeHand?: "left"|"right"|null,
 *   controllers?: Readonly<{left?: boolean, right?: boolean}>,
 *   saberGrip?: XrSaberGripPose
 * }>} options `saberGrip` (default xrSaberGripPose) replays a capture's recorded held-saber pose.
 */
export function xrEquipmentFrame(options) {
  const { mode, grips, identity, configIdentity } = options;
  if (mode !== "flow" && mode !== "boxing") throw new TypeError("xr_mode_invalid");
  if (!identity || !Number.isSafeInteger(identity.frameSequence) || identity.frameSequence < 1 || !finite(identity.timestampMs) || identity.timestampMs < 0 || typeof identity.sourceIdentity !== "string" || typeof identity.calibrationId !== "string") throw new TypeError("xr_evidence_identity_invalid");
  const calibration = options.calibration ?? createXrCalibration();
  const scale = options.scale ?? (mode === "flow" ? xrSaberScale(calibration) : DEFAULT_SCALE[mode]);
  if (options.activeHand !== undefined && options.activeHand !== null && options.activeHand !== "left" && options.activeHand !== "right") throw new TypeError("xr_active_hand_invalid");
  const saberGrip = options.saberGrip ?? xrSaberGripPose;
  if (![saberGrip?.pitchDeg, saberGrip?.yawDeg, saberGrip?.rollDeg, saberGrip?.offsetCm].every(finite)) throw new TypeError("xr_saber_grip_invalid");
  const selectedHands = options.activeHand ? [options.activeHand] : /** @type {const} */ (["left", "right"]);
  if (selectedHands.some((hand) => !isGripPose(grips?.[hand]))) return null;
  const hands = selectedHands.map((hand) => Object.freeze({ role: /** @type {"left_wrist"|"right_wrist"} */ (`${hand}_wrist`), ...judgeGrip(mode, /** @type {XrGripPose} */ (grips[hand]), calibration, options.controllers?.[hand] === true, saberGrip, hand) }));
  const anchors = Object.freeze(hands.map(({ role, point }) => {
    const x = (point.x + 0.5) / 4; const y = (2.5 - point.y) / 3;
    const onGrid = x >= 0 && x <= 1 && y >= 0 && y <= 1;
    const column = Math.min(3, Math.floor(x * 4)); const row = Math.min(2, Math.floor(y * 3));
    const subColumn = Math.min(7, Math.floor(x * 8)); const subRow = Math.min(5, Math.floor(y * 6));
    return Object.freeze({ schema: "aerobeat/body_grid_anchor_snapshot", version: 1, anchor: role, calibrationId: identity.calibrationId, measurementTimestampMs: identity.timestampMs, valid: true, confidence: 1, rawX: x, rawY: y, x, y, cell: onGrid ? row * 4 + column : null, subcell: onGrid ? subRow * 8 + subColumn : null });
  }));
  // The headset stands in for the webcam nose (obstacles, squat and weave), when given.
  const headPose = /** @type {{position?: XrVector3}|undefined} */ (options.head);
  const nose = headPose?.position && [headPose.position.x, headPose.position.y, headPose.position.z].every(finite) ? xrPointToJudge(calibration, headPose.position) : null;
  const noseX = nose ? Math.min(1, Math.max(0, (nose.x + 0.5) / 4)) : 0; const noseY = nose ? Math.min(1, Math.max(0, (2.5 - nose.y) / 3)) : 0;
  const allAnchors = nose ? Object.freeze([...anchors, Object.freeze({ schema: "aerobeat/body_grid_anchor_snapshot", version: 1, anchor: "nose", calibrationId: identity.calibrationId, measurementTimestampMs: identity.timestampMs, valid: true, confidence: 1, rawX: noseX, rawY: noseY, x: noseX, y: noseY, cell: Math.min(2, Math.floor(noseY * 3)) * 4 + Math.min(3, Math.floor(noseX * 4)), subcell: Math.min(5, Math.floor(noseY * 6)) * 8 + Math.min(7, Math.floor(noseX * 8)) })]) : anchors;
  const evidence = Object.freeze({ schema: "aerobeat/gameplay_evidence_snapshot", version: 1, calibrationId: identity.calibrationId, measuredSourceFrameId: `${identity.sourceIdentity}:frame:${identity.frameSequence}`, measurementTimestampMs: identity.timestampMs, provenance: "measured", activeBoxingActions: Object.freeze([]), anchors: allAnchors, entries: Object.freeze([]) });
  const input = markBuiltGameplayInput({ sourceIdentity: identity.sourceIdentity, calibration: Object.freeze({ calibrationId: identity.calibrationId, readiness: options.readiness ?? "countdown" }), tracking: Object.freeze({ gameplayPaused: false, freshCalibrationRequired: false }), countdownFrozen: false, latestEvidence: evidence, straightQualifications: Object.freeze([]) });
  const equipmentPoses = Object.freeze(hands.map(({ role, point, orientation }, index) => createResolvedEquipmentPose({
    role,
    mode,
    // The unchanged judge requires Z = 0 and an anchor equal to the measured
    // wrist; real reach depth (xrPointToJudge z) is a later rules slice.
    // VR rules (Play with input "xr") score the measured depth: punch reach and
    // the 3D saber count. Webcam-style rules keep the anchor on the hit plane.
    anchor: { x: anchors[index].x * 4 - 0.5, y: 2.5 - anchors[index].y * 3, z: options.depth === true ? Math.max(-4, Math.min(4, hands[index].point.z)) : 0 },
    scale,
    orientation,
    geometryIdentity: mode === "flow" ? saberCapsuleGeometry.identity : gloveObbGeometry.identity,
    configIdentity
  })));
  return Object.freeze({ input, equipmentPoses, judgeDepth: Object.freeze({ left: hands.find((hand) => hand.role === "left_wrist")?.point.z ?? 0, right: hands.find((hand) => hand.role === "right_wrist")?.point.z ?? 0 }) });
}

/**
 * Renderer VR rig for a calibration (VR slice 1). The gameplay renderer's
 * presentation space is judge space shifted by X - 1.5 (WU). The rig maps
 * reference-space metres into it: world = position + R_y(yawDegrees) * (p * scale),
 * so that judge (1.5, 1, 0) lands at the body centre + facing * hitPlaneDistance,
 * at shoulder height, and every reference-space point lands exactly where
 * `xrPointToJudge` puts it (minus the 1.5 X shift).
 * @param {Readonly<XrCalibration>} calibration
 * `hitPlaneDistanceM` (reference metres from the body centre to the hit plane) lets the renderer
 * join the track to the theme floor at north.
 * @returns {Readonly<{position: XrVector3, yawDegrees: number, scale: number, hitPlaneDistanceM: number}>}
 */
export function xrRendererRig(calibration) {
  const scale = 1 / calibration.cellMetres;
  const yaw = -calibration.facingYawRad; // undo the facing so it points down presentation -Z
  const cos = Math.cos(yaw); const sin = Math.sin(yaw);
  const bx = calibration.bodyCentreM.x * scale; const bz = calibration.bodyCentreM.z * scale;
  // R_y(yaw) * (bx, 0, bz) = (bx cos + bz sin, 0, -bx sin + bz cos)
  return Object.freeze({
    position: Object.freeze({ x: -(bx * cos + bz * sin), y: 1 - calibration.shoulderHeightM * scale, z: calibration.hitPlaneDistanceM * scale - (-bx * sin + bz * cos) }),
    yawDegrees: yaw * 180 / Math.PI,
    scale,
    hitPlaneDistanceM: calibration.hitPlaneDistanceM
  });
}

/** Shoulders sit this far below the eyes when calibrating from the headset alone. */
export const xrEyeToShoulderM = 0.25;

/**
 * A quick calibration from the headset pose alone (until the controller T-pose of
 * slice 3): shoulders 25 cm below the eyes, body centre under the head, facing
 * the head's yaw. Arm span keeps the given (default) value.
 * @param {Readonly<{position: XrVector3, orientation: XrQuaternion}>} head Viewer pose in reference metres.
 * @param {Partial<Omit<XrCalibration,"cellMetres">>} [base]
 */
export function xrCalibrationFromHead(head, base = {}) {
  const q = normalizeEquipmentQuaternion(head.orientation);
  const forward = rotate(q, { x: 0, y: 0, z: -1 });
  const facingYawRad = Math.hypot(forward.x, forward.z) > 1e-6 ? Math.atan2(-forward.x, -forward.z) : 0;
  return createXrCalibration({ ...base, shoulderHeightM: Math.max(0.6, head.position.y - xrEyeToShoulderM), facingYawRad, bodyCentreM: { x: head.position.x, z: head.position.z } });
}

/**
 * Render poses for the VR view: the scored poses, but each anchor at its real
 * measured depth so the equipment stays in the athlete's hand. Scoring still
 * uses the Z = 0 poses until the VR rules slice.
 * @param {ReturnType<typeof xrEquipmentFrame>} frame
 */
export function xrRenderEquipmentPoses(frame) {
  if (!frame) return Object.freeze([]);
  const depth = /** @type {Record<string, number>} */ ({ left_wrist: frame.judgeDepth.left, right_wrist: frame.judgeDepth.right });
  return Object.freeze(frame.equipmentPoses.map((pose) => createResolvedEquipmentPose({ role: pose.role, mode: pose.mode, anchor: { x: pose.anchor.x, y: pose.anchor.y, z: depth[pose.role] }, scale: pose.scale, orientation: pose.orientation, geometryIdentity: pose.geometryIdentity, configIdentity: pose.configIdentity })));
}

/**
 * Controller T-pose calibration (VR slice 3). Both controllers held out to the
 * sides at shoulder height: roughly level, at least 1 m apart and below the eyes.
 * Returns the calibration it implies, or null when the pose is not a T-pose.
 * Facing is perpendicular to the left-to-right controller line; the body centre
 * is their midpoint.
 * @param {Readonly<{left: unknown, right: unknown}>} grips
 * @param {Readonly<{position: XrVector3}>|null} head
 * @param {{activeHand?: "left"|"right"|null,seated?:boolean}} [options]
 */
export function xrTposeCalibration(grips, head, options = {}) {
  if (options.activeHand === "left" || options.activeHand === "right") {
    const grip = grips?.[options.activeHand];
    if (!isGripPose(grip) || !head?.position || ![head.position.x, head.position.y, head.position.z].every(finite)) return null;
    const point = /** @type {XrGripPose} */ (grip).position;
    const side = options.activeHand === "left" ? -1 : 1;
    const dx = (point.x - head.position.x) * side, dz = (point.z - head.position.z) * side;
    const halfSpan = Math.hypot(dx, dz);
    // Infer grid extent from the one measured extended arm, never a second pose.
    if (halfSpan < 0.4 || halfSpan > 1.2 || point.y > head.position.y + 0.05 || point.y < head.position.y - 0.6) return null;
    const facingYawRad = Math.atan2(-dz, dx);
    const forward = { x: -Math.sin(facingYawRad), z: -Math.cos(facingYawRad) };
    return createXrCalibration({ shoulderHeightM: point.y, armSpanM: halfSpan * 2, facingYawRad, bodyCentreM: { x: head.position.x - forward.x * xrEyesAheadOfShouldersM, z: head.position.z - forward.z * xrEyesAheadOfShouldersM } });
  }
  if (!isGripPose(grips?.left) || !isGripPose(grips?.right)) return null;
  const l = /** @type {XrGripPose} */ (grips.left).position; const r = /** @type {XrGripPose} */ (grips.right).position;
  const dx = r.x - l.x; const dz = r.z - l.z; const span = Math.hypot(dx, dz);
  const shoulder = (l.y + r.y) / 2;
  if (span < 1 || Math.abs(l.y - r.y) > 0.15) return null;
  if (head && (shoulder > head.position.y + 0.05 || shoulder < head.position.y - 0.6)) return null;
  // right axis = (dx, dz)/span = (cos yaw, -sin yaw)
  const facingYawRad = Math.atan2(-dz, dx);
  const headPosition = head?.position;
  if (!headPosition || ![headPosition.x, headPosition.y, headPosition.z].every(finite)) return createXrCalibration({ shoulderHeightM: shoulder, armSpanM: span, facingYawRad, bodyCentreM: { x: (l.x + r.x) / 2, z: (l.z + r.z) / 2 } });
  // With a headset (Quest playtest: a T-pose held a little high or forward put the targets above the
  // shoulders and beyond reach), the body comes from the head: shoulders at the standing eye height
  // times the Drillis & Contini ratio 0.818 / 0.936, the body centre under the head and just behind
  // the eyes, and the arm reach as each grip's distance from its own shoulder joint. The controllers
  // still give the facing; their height and midpoint no longer move the targets.
  const shoulderHeightM = options.seated === true ? shoulder : headPosition.y * xrShoulderToEyeRatio;
  const forward = { x: -Math.sin(facingYawRad), z: -Math.cos(facingYawRad) }, right = { x: Math.cos(facingYawRad), z: -Math.sin(facingYawRad) };
  const bodyCentreM = { x: headPosition.x - forward.x * xrEyesAheadOfShouldersM, z: headPosition.z - forward.z * xrEyesAheadOfShouldersM };
  const reach = (/** @type {XrVector3} */ grip, /** @type {number} */ side) => Math.hypot(grip.x - (bodyCentreM.x + right.x * side * xrHalfShoulderWidthM), grip.y - shoulderHeightM, grip.z - (bodyCentreM.z + right.z * side * xrHalfShoulderWidthM));
  const armReachM = (reach(l, -1) + reach(r, 1)) / 2;
  return createXrCalibration({ shoulderHeightM, armSpanM: 2 * (xrHalfShoulderWidthM + armReachM), facingYawRad, bodyCentreM });
}

/** Shoulder height over standing eye height, Drillis & Contini (1966) body proportions (0.818 H / 0.936 H). */
export const xrShoulderToEyeRatio = 0.818 / 0.936;
/** The eyes (headset) sit this far ahead of the shoulder line of an upright athlete. */
export const xrEyesAheadOfShouldersM = 0.08;

/**
 * Per-hand input for VR slice 5: a controller grip when one is held, else the
 * tracked hand (palm centre, wrist orientation: the same -Z-forward frame), so
 * the saber runs along the fingers and the glove sits at the knuckles.
 * @param {Readonly<{left: unknown, right: unknown}>} grips
 * @param {Readonly<{left: unknown, right: unknown}>|null|undefined} hands
 * @returns {{left: unknown, right: unknown, sources: {left: "controller"|"hand"|null, right: "controller"|"hand"|null}}}
 */
export function xrMergeHandInput(grips, hands) {
  const pick = (/** @type {"left"|"right"} */ side) => isGripPose(grips?.[side]) ? [grips[side], "controller"] : isGripPose(hands?.[side]) ? [hands?.[side], "hand"] : [null, null];
  const [left, leftSource] = pick("left"); const [right, rightSource] = pick("right");
  return { left, right, sources: { left: /** @type {"controller"|"hand"|null} */ (leftSource), right: /** @type {"controller"|"hand"|null} */ (rightSource) } };
}

/**
 * VR play-space geometry per mode (Derrick's Quest playtest: notes felt close). Rows stay tied to
 * the athlete's own T-pose (row 1 = shoulder height); spacing and hit distance follow the genre.
 *
 * Flow follows Beat Saber: lanes 0.6 m apart (BSMG glossary / Beat Saber documentation; the
 * game's noteLinesDistance) on a uniform grid, so rows are 0.6 m apart too (Beat Saber's are
 * ~0.5-0.55 m, nalulululuna's height measurements). Notes cross the hit plane 0.9 m ahead of the
 * body: with the 1 m saber held ~0.35 m in front, that is mid-blade at a relaxed reach (derived;
 * Beat Saber's notes reach z = 0 at the player and are cut early, which is not published as a
 * single distance).
 *
 * Boxing follows calibrated VR boxing (Supernatural: height and arm span; FitXR/BoxVR: standing
 * headset height): cells stay a quarter of the T-pose span, and targets sit where a punch lands,
 * 87.5% of the measured arm reach (span / 2 minus half the shoulder width) ahead of the shoulders.
 */
export const xrFlowLaneMetres = 0.6;
export const xrFlowHitDistanceM = 0.9;
export const xrBoxingReachFraction = 0.875;
/** Half the shoulder width (m): arm reach from the shoulder = span / 2 minus this. */
export const xrHalfShoulderWidthM = 0.18;
/**
 * VR Boxing target height (m5ix.26, Derrick's Quest 2 playtest: targets too high). Punch targets sit at the
 * upper chest, midway between the shoulder joint (0.818 H) and the chest line (0.720 H) in Drillis & Contini
 * proportions: 0.769 H, i.e. 0.940 of the calibrated shoulder height (about 8.6 cm lower at a 1.43 m
 * shoulder). It was the shoulder joint (judge Y = 1). Rows and per-family Game Setup offsets stay relative to it.
 */
export const xrBoxingTargetHeightOfShoulder = 0.769 / 0.818;
/**
 * Judge Y of the VR Boxing target anchor for a Boxing calibration. The judge and the renderer both read it
 * (`<aero-game>.boxingHeightTuning()` → gameplay `setBoxingHeightTuning` and the render `heightWorldY`), so
 * the drawn and judged heights are one number.
 * @param {Readonly<XrCalibration>} calibration
 */
export function xrBoxingTargetWorldY(calibration) {
  return 1 + (xrBoxingTargetHeightOfShoulder - 1) * calibration.shoulderHeightM / calibration.cellMetres;
}

/**
 * @param {Readonly<XrCalibration>} calibration Body measurements (T-pose or head defaults).
 * @param {"flow"|"boxing"|null} mode
 * @returns {Readonly<XrCalibration>}
 */
export function xrModeCalibration(calibration, mode) {
  const { cellMetres: _cell, ...body } = calibration;
  if (mode === "flow") return createXrCalibration({ ...body, cellMetres: xrFlowLaneMetres, hitPlaneDistanceM: xrFlowHitDistanceM });
  if (mode === "boxing") return createXrCalibration({ ...body, cellMetres: body.armSpanM / 4, hitPlaneDistanceM: Math.max(0.3, xrBoxingReachFraction * (body.armSpanM / 2 - xrHalfShoulderWidthM)) });
  return createXrCalibration(body);
}
