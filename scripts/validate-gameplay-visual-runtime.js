// @ts-check

import assert from "node:assert/strict";
import { createAeroPlayCanvasRenderer, createTestPresentationConfig, defaultTestPresentationConfig } from "@aerobeat/web-renderer";
import { boxingComparisonPresentation, infiniteExpertComparisonPresentation, syncBoxingComparisonRendererSpeed } from "../src/gameplay-visual-runtime.js";
import { defaultAeroGameSetupSnapshot } from "../src/game-setup-coordinator.js";
import { INTERNAL_CONTENT_SPAWN_TIMING, INTERNAL_INPUT_MEASURED_NOSE_PARALLAX, canonicalWorldUnitsPerMs, gameplayBoxingColliderSettings, gameplayFlowColliderSettings, gameplayKneeColliderSettings, inactiveDeflection, measuredNoseParallaxMaximumAgeMs, rendererGameplayVisualConfig, sanitizedNoseCameraDeflection, selectedNormalSpawnDistanceWorldUnits } from "../src/gameplay-visual-runtime.js";

// The same opt-in is used by all three Expert comparison conversions; never a shipping difficulty policy.
const comparison=boxingComparisonPresentation("infinite-expert",true,false,{mode:"boxing",difficulty:"Expert"});
assert.equal(comparison,infiniteExpertComparisonPresentation);
for(const difficulty of ["Easy","Normal","Hard","ExpertPlus"])assert.equal(boxingComparisonPresentation("infinite-expert",true,false,{mode:"boxing",difficulty}),null);
for(const [profile,xr,replay,mode] of [[null,true,false,"boxing"],["infinite-expert",false,false,"boxing"],["infinite-expert",true,true,"boxing"],["infinite-expert",true,false,"flow"]])assert.equal(boxingComparisonPresentation(profile,xr,replay,{mode,difficulty:"Expert"}),null);
assert.equal(selectedNormalSpawnDistanceWorldUnits({},null,defaultAeroGameSetupSnapshot,comparison),34);
assert.equal(selectedNormalSpawnDistanceWorldUnits({},null,{...defaultAeroGameSetupSnapshot,spawnDistanceOverride:{enabled:true,normalSpawnDistanceWorldUnits:20}},comparison),20,"explicit distance wins");
assert.equal(comparison.normalSpawnDistanceWorldUnits/comparison.worldUnitsPerMs,1100);
const comparisonRenderer=createAeroPlayCanvasRenderer();
const authored=defaultTestPresentationConfig;
comparisonRenderer.setTestPresentationConfig(createTestPresentationConfig(authored.bounceLeadBeats,0,authored.bounceApexFraction,authored.bounceRiseEasing,authored.bounceFallEasing,34,"off",authored.skyPreludeHeightWorldUnits,authored.skyPreludeDurationMs,authored.skyPreludeEasing,authored.boxingLaneSeparationWorldUnits));
syncBoxingComparisonRendererSpeed(comparisonRenderer,comparison);
const comparisonTarget={id:"comparison",kind:"punch",hand:"left",family:"straight",cell:5,cells:[],lane:"left",beatCenterMs:5000,normalSpawnMs:3900,heightWorldY:.8,judgement:"pending"};
const comparisonIcon=(nowMs)=>comparisonRenderer.renderGameplayFrame({presentation:"boxing_collider",nowMs,targets:[comparisonTarget]}).model.objects.find(o=>o.kind==="icon");
assert.equal(comparisonIcon(3899),undefined);
assert.equal(comparisonIcon(3900).position.z,-34);
assert.equal(comparisonIcon(4450).position.z,-17);
assert.equal(comparisonIcon(5000).position.z,0);
for(const now of [3900,4450,5000])assert.equal(comparisonIcon(now).position.y,.8,"no-hop at shared height");
comparisonRenderer.setVisualScales({noteScalePercent:120});
syncBoxingComparisonRendererSpeed(comparisonRenderer,comparison);
assert.equal(comparisonRenderer.tuning.worldUnitsPerMs,34/1100,"live visual scales cannot reset comparison approach");
syncBoxingComparisonRendererSpeed(comparisonRenderer,null);
assert.equal(comparisonRenderer.tuning.worldUnitsPerMs,canonicalWorldUnitsPerMs);
assert.equal(comparisonRenderer.tuning.noteScaleFactor,1.2,"restoring speed preserves other live settings");
comparisonRenderer.destroy();

const difficulties=[...["Easy","Normal","Hard","Expert"].map(difficulty=>[difficulty,2000,12]),["ExpertPlus",1200,7.2]];
for(const [difficulty,reactionTimeMs,distance] of difficulties){let requestedGeneration=null;const content=Object.create(null);Object.defineProperty(content,INTERNAL_CONTENT_SPAWN_TIMING,{enumerable:false,value(expectedGeneration){requestedGeneration=expectedGeneration;return timing(reactionTimeMs);}});const snapshot=contentSnapshot(9);assert.equal(selectedNormalSpawnDistanceWorldUnits(content,snapshot,defaultAeroGameSetupSnapshot),distance,`${difficulty} direct mapping`);assert.equal(requestedGeneration,9);assert.equal(distance/reactionTimeMs,canonicalWorldUnitsPerMs);assert(!JSON.stringify(snapshot).includes("noteJumpMovementSpeed"));}
const overrideSetup={...defaultAeroGameSetupSnapshot,spawnDistanceOverride:{enabled:true,normalSpawnDistanceWorldUnits:50}};let overrideRead=false;const overrideContent=Object.create(null);Object.defineProperty(overrideContent,INTERNAL_CONTENT_SPAWN_TIMING,{value(){overrideRead=true;return null;}});assert.equal(selectedNormalSpawnDistanceWorldUnits(overrideContent,contentSnapshot(2),overrideSetup),50);assert.equal(overrideRead,false,"valid override must not read private source timing");
for(const snapshot of[{...contentSnapshot(1),state:"loading"},{...contentSnapshot(1),generation:1.5}])assert.equal(selectedNormalSpawnDistanceWorldUnits(spawnService(1,timing(2000)),snapshot,defaultAeroGameSetupSnapshot),null);
assert.equal(selectedNormalSpawnDistanceWorldUnits(spawnService(2,timing(2000)),contentSnapshot(1),defaultAeroGameSetupSnapshot),null,"generation mismatch fails closed");assert.equal(selectedNormalSpawnDistanceWorldUnits(spawnService(1,{...timing(2000),extra:true}),contentSnapshot(1),defaultAeroGameSetupSnapshot),null,"non-exact timing fails closed");assert.equal(selectedNormalSpawnDistanceWorldUnits({},contentSnapshot(1),defaultAeroGameSetupSnapshot),null,"missing private timing fails closed");
const rendererConfig=rendererGameplayVisualConfig(defaultAeroGameSetupSnapshot);assert.deepEqual({...rendererConfig},{schema:"aerobeat/gameplay_visual_experiment",version:2,guidanceBandMode:"off",noseCameraParallax:true,horizontalRangeWorldUnits:1.1,verticalRangeWorldUnits:1.1,deadzoneNormalized:.04,smoothingTimeConstantMs:120,maximumHorizontalVelocityWorldUnitsPerSecond:3,maximumVerticalVelocityWorldUnitsPerSecond:3,recenterTimeConstantMs:180});
assert.equal(rendererGameplayVisualConfig(defaultAeroGameSetupSnapshot).horizontalRangeWorldUnits,1.1,"fixed horizontal travel reaches trusted renderer config");
for(const guidanceBandMode of["off","song_beat_grid","target_arrivals"]){const config=rendererGameplayVisualConfig({...defaultAeroGameSetupSnapshot,guidanceBandMode,noseCameraParallaxEnabled:true});assert.equal(config.guidanceBandMode,guidanceBandMode);assert.equal(config.noseCameraParallax,true);for(const removed of["arrivalGroupNumbers","attentionHalo","nextUpRibbon"])assert.equal(Object.hasOwn(config,removed),false);}
const colliderSettings=gameplayFlowColliderSettings({...defaultAeroGameSetupSnapshot,colliderRadius:.25,enforceAuthoredDirection:true,directionToleranceDegrees:30,timingWindowMs:225});assert.deepEqual({...colliderSettings},{schema:"aerobeat/flow_collider_settings",version:1,algorithm:"swept_athlete_plane_v1",colliderRadius:.25,enforceAuthoredDirection:true,directionToleranceDegrees:30,timingWindowMs:225,colliderVisible:false,colliderScale:1,colliderDepthForward:1,colliderDepthBackward:0,colliderDepthBackwardAthleteFacing:false,wristBombColliderScale:1,bombScale:1});assert(Object.isFrozen(colliderSettings));
for(const wristBombColliderScale of [0,.375,2])assert.equal(gameplayFlowColliderSettings({...defaultAeroGameSetupSnapshot,wristBombColliderScale}).wristBombColliderScale,wristBombColliderScale,"Flow forwards wrist bomb collider scale");
// z2tx: the run-gated Boxing Collider settings record threads the Game Setup v3
// reach + guard-count fields into createBoxingColliderSettings.
const boxingSettings=gameplayBoxingColliderSettings({...defaultAeroGameSetupSnapshot,colliderRadius:.25,enforceAuthoredDirection:true,directionToleranceDegrees:30,timingWindowMs:225,topRowReachWU:.4,bottomRowReachWU:.3,guardCountMode:"gesture"});assert.deepEqual({...boxingSettings},{schema:"aerobeat/flow_collider_settings",version:1,algorithm:"swept_athlete_plane_v1",colliderRadius:.25,enforceAuthoredDirection:true,directionToleranceDegrees:30,timingWindowMs:225,topRowReachWU:.4,bottomRowReachWU:.3,guardCountMode:"gesture",colliderVisible:false,colliderScale:1,colliderDepthForward:1,colliderDepthBackward:0,colliderDepthBackwardAthleteFacing:true,wristBombColliderScale:1,bombScale:1});assert(Object.isFrozen(boxingSettings));
for(const wristBombColliderScale of [0,.375,2])assert.equal(gameplayBoxingColliderSettings({...defaultAeroGameSetupSnapshot,wristBombColliderScale}).wristBombColliderScale,wristBombColliderScale,"Boxing forwards wrist bomb collider scale");
for (const bombScalePercent of [10,100,200]) for (const project of [gameplayFlowColliderSettings,gameplayBoxingColliderSettings]) {
  const projected = project({...defaultAeroGameSetupSnapshot,bombScalePercent});
  assert.equal(projected.bombScale,bombScalePercent/100,"physical bomb core follows exact visible asset scaling");
  assert.equal(projected.wristBombColliderScale,1,"bomb size never changes wrist sphere size");
}
const boxingDefaults=gameplayBoxingColliderSettings(defaultAeroGameSetupSnapshot);assert.equal(boxingDefaults.topRowReachWU,.25,"reached default top row is 0.25 WU");assert.equal(boxingDefaults.bottomRowReachWU,.25,"reached default bottom row is 0.25 WU");assert.equal(boxingDefaults.guardCountMode,"collision","default guard mode is collision");
const kneeSettings=gameplayKneeColliderSettings({...defaultAeroGameSetupSnapshot,kneeColliderVolume:{colliderVisible:true,colliderScale:.85,colliderDepthForward:1.25,colliderDepthBackward:.4}});assert.deepEqual({...kneeSettings},{schema:"aerobeat/knee_collider_settings",version:1,colliderVisible:true,colliderScale:.85,colliderDepthForward:1.25,colliderDepthBackward:.4},"knee scoring volume is independently passed without altering glove settings");assert.equal(gameplayBoxingColliderSettings(defaultAeroGameSetupSnapshot).colliderDepthBackward,0,"historical no-knee glove depth stays unchanged");
const sample={calibrationId:"cal-1",sourceIdentity:"source-1",measurementTimestampMs:1000,measuredSourceFrameId:"frame-1",xDeflection:.75,yDeflection:-.5},input=sampleService(sample);assert.deepEqual(sanitizedNoseCameraDeflection(input,1149.999,true),{active:true,xDeflection:.75,yDeflection:-.5},"athlete axes pass unchanged for renderer-owned +X and inverted screen-down mapping");assert.deepEqual(sanitizedNoseCameraDeflection(input,1150,true),inactiveDeflection,"150 ms boundary is stale");assert.deepEqual(sanitizedNoseCameraDeflection(input,999,true),inactiveDeflection,"future sample rejected");assert.deepEqual(sanitizedNoseCameraDeflection(input,1001,false),inactiveDeflection,"inactive lifecycle recenters");
for(const bad of[{...sample,xDeflection:1.01},{...sample,measurementTimestampMs:NaN},{...sample,extra:true},{...sample,calibrationId:""}])assert.deepEqual(sanitizedNoseCameraDeflection(sampleService(bad),1001,true),inactiveDeflection);assert.deepEqual(sanitizedNoseCameraDeflection({},1001,true),inactiveDeflection);assert.equal(measuredNoseParallaxMaximumAgeMs,150);
const publicState={snapshot:contentSnapshot(1),setup:undefined,deflection:undefined};const publicJson=JSON.stringify(publicState);for(const forbidden of["noteJumpMovementSpeed","noteJumpStartBeatOffset","calibrationId","sourceIdentity","measuredSourceFrameId","xDeflection","yDeflection"])assert.equal(publicJson.includes(forbidden),false);
console.log("Private gameplay spawn timing visual controls and measured nose runtime validation passed.");

function contentSnapshot(generation){return{schema:"aerobeat/content_runtime_snapshot",version:1,serviceId:"aero.content.library",state:"ready",generation,source:null,lineage:null,packageId:"package",packageHash:"sha256:"+"0".repeat(64),song:{},variants:[],selectedVariant:null,resolvedEvents:[],playback:{},assets:[],theme:null,background:null,capabilities:{},error:null};}
function timing(reactionTimeMs){return{schema:"aerobeat/beatsaber_spawn_timing",version:1,algorithm:"beatsaber_core_hjd_v1",bpm:150,noteJumpMovementSpeed:10,noteJumpStartBeatOffset:1,maxHalfJumpDistance:17.999,startHalfJumpDurationBeats:4,minimumHalfJumpDurationBeats:.25,halfJumpDurationBeats:5,reactionTimeMs,jumpDistanceMeters:40};}
function spawnService(currentGeneration,value){const service=Object.create(null);Object.defineProperty(service,INTERNAL_CONTENT_SPAWN_TIMING,{value(expectedGeneration){return expectedGeneration===currentGeneration?value:null;}});return service;}
function sampleService(value){const service=Object.create(null);Object.defineProperty(service,INTERNAL_INPUT_MEASURED_NOSE_PARALLAX,{get(){return()=>value;}});return service;}
