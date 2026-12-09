#!/usr/bin/env node
// Local compile/asset assembly only. No browser, model, publication or main build.
// node scripts/build-ghosts-r5-review.mjs --high <high.glb> --low <low.glb> [--out <isolated-dir>]
// --source-only compiles a deliberately unavailable/error UI; it emits NO fallback model.
// Private prototypes: --equipment [--reference-saber <glb>] [--reference-glove <glb>].
// Or --reference-glove-variants <dir> for game-body-{high|low}-{left|right}.glb (not both glove options).
// --reference-saber-grip-distance <number>=0 is the grip distance along GLB -Z (default .09).
// --equipment-assets still supplies ONLY the byte/SHA-checked original SDK inventory.
import { parseArgs } from 'node:util';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
const root=fileURLToPath(new URL('../',import.meta.url));
const {values}=parseArgs({options:{high:{type:'string'},low:{type:'string'},'before-high':{type:'string'},'before-low':{type:'string'},'equipment-assets':{type:'string'},'reference-saber':{type:'string'},'reference-saber-grip-distance':{type:'string'},'reference-glove':{type:'string'},'reference-glove-variants':{type:'string'},equipment:{type:'boolean',default:false},out:{type:'string'},renderer:{type:'string'},'source-only':{type:'boolean',default:false}}});
if(Boolean(values['before-high'])!==Boolean(values['before-low']))throw new Error('Both --before-high and --before-low required');
if(values['before-high']&&values['source-only'])throw new Error('Before pair requires a supplied model');
// Explicit private prototypes only; never replace the SDK's pinned files in place.
if((values['reference-saber']||values['reference-glove']||values['reference-glove-variants'])&&!values.equipment)throw new Error('Reference props require --equipment');
if(values['reference-glove']&&values['reference-glove-variants'])throw new Error('Choose --reference-glove or --reference-glove-variants, not both');
if(values['reference-glove-variants'])process.env.AEROBEAT_R5_REFERENCE_GLOVE_VARIANTS=resolve(values['reference-glove-variants']);else delete process.env.AEROBEAT_R5_REFERENCE_GLOVE_VARIANTS;
const gripDistance=values['reference-saber-grip-distance'];
if(gripDistance!==undefined&&(!values['reference-saber']||!gripDistance.trim()||!Number.isFinite(Number(gripDistance))||Number(gripDistance)<0))throw new Error('--reference-saber-grip-distance requires --reference-saber and a finite number >=0');
if(gripDistance!==undefined)process.env.AEROBEAT_R5_REFERENCE_SABER_GRIP_DISTANCE=gripDistance;else delete process.env.AEROBEAT_R5_REFERENCE_SABER_GRIP_DISTANCE;
for(const prop of ['saber','glove']){const key=`AEROBEAT_R5_REFERENCE_${prop.toUpperCase()}`;if(values[`reference-${prop}`])process.env[key]=resolve(values[`reference-${prop}`]);else delete process.env[key];}
process.env.AEROBEAT_R5_EQUIPMENT=values.equipment?'1':'0';
if(values['equipment-assets'])process.env.AEROBEAT_R5_EQUIPMENT_ASSETS=resolve(values['equipment-assets']);else delete process.env.AEROBEAT_R5_EQUIPMENT_ASSETS;
for(const lod of ['high','low']){const key=`AEROBEAT_R5_BEFORE_${lod.toUpperCase()}_GLB`;if(values[`before-${lod}`])process.env[key]=resolve(values[`before-${lod}`]);else delete process.env[key];}
if(values['source-only']&&(values.high||values.low))throw new Error('--source-only cannot be combined with model inputs');
if(!values['source-only']&&(!values.high||!values.low))throw new Error('Both --high and --low are required. Use --source-only explicitly for compile-only/no-body output.');
process.env.AEROBEAT_R5_OUT=resolve(values.out??resolve(root,'dist-ghosts-r5'));
if(values.renderer)process.env.AEROBEAT_R5_RENDERER_ROOT=resolve(values.renderer);
if(values['source-only']){delete process.env.AEROBEAT_R5_HIGH_GLB;delete process.env.AEROBEAT_R5_LOW_GLB;}
else{process.env.AEROBEAT_R5_HIGH_GLB=resolve(values.high);process.env.AEROBEAT_R5_LOW_GLB=resolve(values.low);}
await build({configFile:resolve(root,'vite.ghosts-r5.config.mjs')});
console.log(JSON.stringify({result:'BUILT',kind:values['source-only']?'source-only; missing-model error UI; not evaluation evidence':'supplied-model evaluation bundle; actual GPU QA pending',out:process.env.AEROBEAT_R5_OUT,entry:'ghosts-r5.html',api:'window.__ghostR5',browserRun:false}));
