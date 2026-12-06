#!/usr/bin/env node
// Local compile/asset assembly only. No browser, model, publication or main build.
// node scripts/build-ghosts-r5-review.mjs --high <high.glb> --low <low.glb> [--out <isolated-dir>]
// --source-only compiles a deliberately unavailable/error UI; it emits NO fallback model.
import { parseArgs } from 'node:util';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
const root=fileURLToPath(new URL('../',import.meta.url));
const {values}=parseArgs({options:{high:{type:'string'},low:{type:'string'},out:{type:'string'},renderer:{type:'string'},'source-only':{type:'boolean',default:false}}});
if(values['source-only']&&(values.high||values.low))throw new Error('--source-only cannot be combined with model inputs');
if(!values['source-only']&&(!values.high||!values.low))throw new Error('Both --high and --low are required. Use --source-only explicitly for compile-only/no-body output.');
process.env.AEROBEAT_R5_OUT=resolve(values.out??resolve(root,'dist-ghosts-r5'));
if(values.renderer)process.env.AEROBEAT_R5_RENDERER_ROOT=resolve(values.renderer);
if(values['source-only']){delete process.env.AEROBEAT_R5_HIGH_GLB;delete process.env.AEROBEAT_R5_LOW_GLB;}
else{process.env.AEROBEAT_R5_HIGH_GLB=resolve(values.high);process.env.AEROBEAT_R5_LOW_GLB=resolve(values.low);}
await build({configFile:resolve(root,'vite.ghosts-r5.config.mjs')});
console.log(JSON.stringify({result:'BUILT',kind:values['source-only']?'source-only; missing-model error UI; not evaluation evidence':'supplied-model evaluation bundle; actual GPU QA pending',out:process.env.AEROBEAT_R5_OUT,entry:'ghosts-r5.html',api:'window.__ghostR5',browserRun:false}));
