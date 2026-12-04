// Non-playable art surface. No game element, chart, session, input or judgement is created.
// Capture API: await __kneeModelReview.ready; .webcam(), .enterVr(), .exitVr(),
// .show('composition'|'grabber'|'target'|'trail'), .view('front'|'side'|'back'),
// .orbit(degrees), .spin(degreesPerSecond), .describe(), .dispose().
import { createAeroPlayCanvasRenderer, defaultRendererThemeTokens, defaultRendererTuning, gameplayWorldGrid, judgeToPresentationPoint, colorTokenToRgba, timestampToWorldZ } from '@aerobeat/web-renderer';
import { createMenu } from '../../src/menu/index.js';
import { createXrCalibration, xrRendererRig } from '../../src/xr-equipment-source.js';
import { createXrKneeHandSequenceRuntimeConfig } from '../../src/knee-hand-sequence-runtime.js';
import { frutigerAqua } from '@knee-review/theme';

const canvas = document.querySelector('#scene');
const failure = document.querySelector('#failure');
const renderer = createAeroPlayCanvasRenderer({
  gameplayAssetBaseUrl: new URL('./engine-assets/', location.href).href
});
const pc = renderer.playcanvas; // Exactly the engine copy the production renderer uses.
const roots = {};
const assets = [];
const ownedMaterials = [];
// Native scene-model icon scale is noteScaleFactor (1), NOT legacy targetSize
// (.9). See targetSceneObjects -> icon kindScale in gameplay-scene-model.js.
const normalIconScale = defaultRendererTuning.noteScaleFactor;
// Native target at contact: Z=0 WU. The XR rig already supplies the physical
// hit-plane distance; adding .45 WU here incorrectly moved art .18m headward.
const contactPlaneZ = timestampToWorldZ(0, 0);
function applyNativeNoteStyle(entity) {
  // New review GLBs are not registered runtime asset identities. Adapt their
  // named materials using the SAME note-fill/outline semantics as the native
  // facade's applyAssetAppearance, without spoofing a canonical asset ID.
  for (const component of entity.findComponents('render')) {
    component.castShadows = false;
    component.receiveShadows = false;
    for (const instance of component.meshInstances) {
      const material = instance.material.clone();
      ownedMaterials.push(material);
      const hand = material.name.includes('/left/') ? 'left' : material.name.includes('/right/') ? 'right' : null;
      if (hand && material.name.endsWith('/note_fill')) {
        const color = colorTokenToRgba(defaultRendererThemeTokens[`${hand}HandColor`], [1, 1, 1, 1]);
        material.diffuse.set(color[0], color[1], color[2]);
        material.emissive.set(color[0] * .32, color[1] * .32, color[2] * .32);
      }
      // Native note icons are unlit, opaque and depth-tested; outlines retain
      // their authored white/charcoal colours and emission, not a flat tint.
      material.useLighting = false;
      material.depthTest = true;
      material.depthWrite = true;
      material.update();
      instance.material = material;
    }
  }
}
let menu, artRoot, spinSpeed = 0, angle = 0, subject = 'composition', disposed = false;
let captureMode = 'webcam-framing';
// Declared reference only: NOT measured calibration, ROM, tracking, comfort or scoring.
const reference = createXrCalibration({ shoulderHeightM: 1.4, armSpanM: 1.6, cellMetres: .4, hitPlaneDistanceM: .45 });
const frame = { presentation: 'flow', nowMs: 0, targets: [], showGameplayGrid: true,
  guidanceBeatTimestampsMs: [], kneeHandSequences: [], aftermath: [], hazardContacts: [] };

function render() {
  if (!disposed) renderer.renderGameplayFrame(frame);
}
function requireFlat() {
  if (menu.xr.active) throw new Error('Exit actual XR before selecting art turntable views');
}
function orbit(degrees) {
  if (!Number.isFinite(degrees)) throw new TypeError('Orbit angle must be finite');
  angle = degrees;
  // Rotate real GLB entities, never CSS or a replacement camera/world.
  artRoot.setLocalEulerAngles(0, degrees, 0);
}
function show(name = 'composition') {
  if (!['composition', 'grabber', 'target', 'trail'].includes(name)) throw new TypeError('Unknown art subject');
  subject = name;
  for (const [key, entity] of Object.entries(roots)) entity.enabled = name === 'composition' || name === key;
  orbit(0);
}
function webcam() {
  requireFlat();
  renderer.stopHostedFlat();
  // Native production 2D/webcam perspective, responsive FOV and world placement.
  // This does NOT open/claim a webcam or fabricate tracked input or a camera image.
  renderer.setDebugCameraEnabled(false);
  renderer.startHostedFlat({ onFrame: render });
  captureMode = 'webcam-framing';
  orbit(0);
  render();
}
async function enterVr() {
  renderer.stopHostedFlat();
  orbit(0);
  await menu.xr.enter(); // Parent drives IWER or actual XR; same camera/app/world.
  await renderer.startXrPresentation({ rig: xrRendererRig(reference), onFrame: render,
    onEnd: () => { captureMode = 'webcam-framing'; } });
  captureMode = 'actual-xr';
  render();
}
async function exitVr() {
  await menu.xr.exit();
  webcam();
}
function loadContainer(name) {
  return new Promise((resolve, reject) => {
    const asset = new pc.Asset(`review/${name}`, 'container', { url: new URL(`./assets/${name}.glb`, import.meta.url).href });
    assets.push(asset);
    asset.once('load', () => resolve(asset.resource));
    asset.once('error', reject);
    menu.app.assets.add(asset);
    menu.app.assets.load(asset);
  });
}
function handNode(entity, hand) {
  const node = entity.findByName(hand);
  if (!node) throw new Error(`GLB missing separable ${hand} node`);
  return node;
}
function buildArt(containers) {
  artRoot = new pc.Entity('non-playable-knee-art', menu.app);
  renderer.worldRoot.addChild(artRoot);
  // The assets use the standard target's .7 canonical-unit envelope. Native
  // hosted root maps one grid unit to .4m in the declared XR reference; no
  // hidden eye/world scaling is added by this review. GLB scale stays 1.
  for (const key of ['grabber', 'target', 'trail']) {
    roots[key] = containers[key].instantiateRenderEntity({ castShadows: false, receiveShadows: false });
    applyNativeNoteStyle(roots[key]);
    // Exactly the native icon/trail layer, after the theme's opaque water.
    // Keep ordinary depth testing and the entire theme world unchanged.
    renderer.useGameplayLayer(roots[key], 'target');
    if (key !== 'trail') roots[key].setLocalScale(normalIconScale, normalIconScale, normalIconScale);
    artRoot.addChild(roots[key]);
  }
  roots.grabber.setLocalPosition(0, gameplayWorldGrid.rowY[0], contactPlaneZ);
  // Approved revision: two middle top slots, NOT the old overlapping grab cue.
  for (const [i, hand] of ['left', 'right'].entries()) {
    handNode(roots.grabber, hand).setLocalPosition(gameplayWorldGrid.columnX[i + 1], 0, 0);
  }
  const endpoints = {};
  for (const hand of ['left', 'right']) {
    // Use the existing pure runtime geometry at an EXPLICIT fixed art reference.
    // This object never enters a gameplay/controller/calibration state machine.
    const config = createXrKneeHandSequenceRuntimeConfig({
      type: `knee_drop_${hand}`, endpointSide: hand, hands: [hand],
      placement: { kind: 'calibrated_upper_reach', side: hand },
      phases: { prepareStartMs: 0, holdStartMs: 500, descentStartMs: 1000, contactMs: 1500, recoveryEndMs: 2000 }
    }, { calibrationId: 'ART-REFERENCE-NOT-MEASURED', calibration: reference, activeHand: hand });
    if (!config) throw new Error('Native knee reference geometry unavailable');
    const endpoint = judgeToPresentationPoint(config.trails[hand].at(-1));
    endpoints[hand] = { x: endpoint.x, y: endpoint.y, z: contactPlaneZ };
    handNode(roots.target, hand).setLocalPosition(endpoint.x, endpoint.y, contactPlaneZ);
    const startX = gameplayWorldGrid.columnX[hand === 'left' ? 1 : 2];
    const topY = gameplayWorldGrid.rowY[0];
    const group = handNode(roots.trail, hand);
    // Remap the actual authored C1 bead stream, retaining its cubic deviation.
    // Source has 21 named beads; nominal y is [0,-1], x moves ±.5 -> ±.25.
    for (let i = 0; i <= 20; i++) {
      const bead = group.findByName(`${hand}/bead-${String(i).padStart(2, '0')}`);
      if (!bead) throw new Error(`GLB missing ${hand} C1 bead ${i}`);
      const p = bead.getLocalPosition().clone(), t = -p.y;
      const sign = hand === 'left' ? -1 : 1;
      const nominalX = sign * (.5 - .25 * t);
      const curveDeviation = p.x - nominalX;
      bead.setLocalPosition(startX + (endpoint.x - startX) * t + curveDeviation,
        topY + (endpoint.y - topY) * t, contactPlaneZ);
    }
  }
  api.reference = Object.freeze({ ...reference, eyeHeightM: 1.65,
    measured: false, nativeTopRow: gameplayWorldGrid.rowY[0], nativeMiddleColumns: gameplayWorldGrid.columnX.slice(1, 3),
    endpoints, contactPlaneZ, assetLocalScale: normalIconScale, xrMetresPerAssetUnit: reference.cellMetres,
    nativeIconSizing: 'Canonical GLB icon path uses noteScaleFactor; legacy targetSize=.9 is not multiplied into native GLBs.',
    xrTargetOuterDiameterM: .70 * normalIconScale * reference.cellMetres,
    note: 'Authored .7-unit target envelope becomes .28m in native reference XR. Flat hosted scale is native presentation scale, not physical calibration.' });
}
const api = window.__kneeModelReview = {
  renderer, roots, reference: null,
  get app() { return menu?.app; },
  get menu() { return menu; },
  get camera() { return menu?.context.camera; },
  get artRoot() { return artRoot; },
  show, orbit, webcam, enterVr, exitVr,
  view(name) {
    if (!['front', 'side', 'back'].includes(name)) throw new TypeError('Unknown art view');
    requireFlat(); spinSpeed = 0; orbit({ front: 0, side: 90, back: 180 }[name]);
    captureMode = `art-${name}`;
  },
  spin(degreesPerSecond = 30) {
    requireFlat();
    if (!Number.isFinite(degreesPerSecond)) throw new TypeError('Spin speed must be finite');
    spinSpeed = degreesPerSecond; captureMode = 'art-turntable';
  },
  describe() { return { nonPlayable: true, subject, captureMode, angle, spinSpeed,
    reference: api.reference, actualXr: Boolean(menu?.app.xr.active), renderer: renderer.describe() }; },
  dispose() {
    disposed = true;
    renderer.destroy();
    for (const asset of assets) { asset.unload(); menu.app.assets.remove(asset); }
    for (const material of ownedMaterials) material.destroy();
    menu?.destroy();
  }
};
api.ready = (async () => {
  const empty = { name: 'Non-playable art review', owner: '', maps: [] };
  menu = await createMenu({ pc, canvas, theme: frutigerAqua,
    content: { playlistOfTheDay: empty, recommended: [empty, empty, empty] }, coverUrl: p => p });
  menu.setHidden(true); // Only stock targets hide; actual sky/sea/theme world stays.
  renderer.attachHosted({ app: menu.app, camera: menu.context.camera, parent: menu.rig });
  const result = await renderer.gameplayAssetLoadPromise;
  if (renderer.describe().gameplayAssets.state !== 'ready') throw new Error(`Native engine assets not ready: ${JSON.stringify(result)}`);
  const loaded = await Promise.all(['grabber', 'target', 'trail'].map(async name => [name, await loadContainer(name)]));
  buildArt(Object.fromEntries(loaded));
  menu.app.on('update', dt => { if (spinSpeed) orbit(angle + spinSpeed * dt); });
  webcam();
  return api.describe();
})().catch(error => { failure.textContent = `Engine review unavailable: ${error.message}`; throw error; });
