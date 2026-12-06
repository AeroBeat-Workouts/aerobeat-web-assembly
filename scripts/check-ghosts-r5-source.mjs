#!/usr/bin/env node
// Source-only checks: missing-input behavior and isolated compile output, not DOM/GPU QA.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
const root=fileURLToPath(new URL('../',import.meta.url));
const source=await readFile(resolve(root,'src/review/ghosts-r5.js'),'utf8');
for(const assets of [null,{high:{url:'./assets/high.glb',bytes:10}}]){
  const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,disabled:false,textContent:'',addEventListener(){}});return nodes.get(id);};
  let allocations=0,requests=0;
  const context={window:{addEventListener(){}},document:{getElementById:node,querySelectorAll:()=>[]},__GHOST_R5_ASSETS__:assets,__GHOST_R5_RENDERER_REVISION__:'source-check',
    pc:{Application:function(){allocations++;throw new Error('Unexpected engine allocation');}},
    fetch(){requests++;throw new Error('Unexpected fetch');},Map,Error,TypeError,Math,Array,Object,Number,Uint8Array};
  // Strip only module imports. The actual boot/error code runs unchanged.
  runInNewContext(source.replace(/^import .+;\n/gm,''),context);
  const state=await context.window.__ghostR5.whenReady;
  assert.equal(state.ready,false);assert.match(state.error,/High and low R5 GLBs were not supplied/);
  assert.equal(allocations,0);assert.equal(requests,0);assert.equal(nodes.get('controls').disabled,true);
  assert.equal(nodes.get('error').hidden,false);assert.match(nodes.get('status').textContent,/no fallback body/);
}
const out=resolve(root,process.argv[2]??'dist-ghosts-r5');
async function files(path,prefix=''){const result=[];for(const entry of await readdir(path,{withFileTypes:true})){const name=prefix+entry.name;if(entry.isDirectory())result.push(...await files(resolve(path,entry.name),name+'/'));else result.push(name);}return result;}
const built=await files(out);
assert.ok(built.includes('ghosts-r5.html'));assert.equal(built.filter(f=>f.endsWith('.js')).length,1);assert.equal(built.filter(f=>f.endsWith('.css')).length,1);
assert.equal(built.some(f=>/\.(glb|mp3|ogg|wav|mp4|webm|gz|zip)$/i.test(f)),false,'Source-only output must not contain fallback mesh or athlete/media payloads');
for(const mode of ['flow','boxing'])assert.deepEqual(await readFile(resolve(out,`references/b-contour-${mode}.png`)),await readFile(resolve(root,`design/ghosts/concepts/round3/b-contour-${mode}.png`)));
const html=await readFile(resolve(out,'ghosts-r5.html'),'utf8');
assert.match(html,/disabled/);assert.match(html,/evaluation/i);assert.match(html,/not the protected playable/i);assert.match(html,/width="1024" height="1024"/);
assert.match(source,/new GhostBodyRender\(app.graphicsDevice,root,app,surface\)/);assert.equal(/generateGhostBodySurface|exportGhostBodyGlb/.test(source),false);
console.log(JSON.stringify({result:'PASS',evidenceLevel:'source-only; no browser or GPU',checks:'missing high/low inputs disable controls before engine/fetch allocation; isolated source-only bundle has no fallback mesh or media payloads; original concept PNG bytes unchanged',files:built.sort()}));
