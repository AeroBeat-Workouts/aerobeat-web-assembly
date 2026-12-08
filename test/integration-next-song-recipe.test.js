// @ts-check
// Exact owner propagation, not installed generation or workout acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createNextSongPreparation} from '../src/integration/next-song.js';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createRunRecipe, selectedApiRecipe} from '../src/integration/run-recipe.js';

// Execute the actual app-owned preparation composition with SDK/API boundaries
// stubbed. This proves the call chain, not a real download or installed workout.
function appPreparation(apiResult) {
  const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const binding = source.slice(source.indexOf('const nextSong = createNextSongPreparation('), source.indexOf('/** GET /v1/inbox'));
  const requests = [], warm = [], consumed = [], selection = {collectionId:'unit-imported',packageId:'unit-package'};
  let ready; const entered = new Promise(resolve => {ready=resolve;});
  const next = vm.runInNewContext(`${binding}\nnextSong`, {
    createNextSongPreparation, selectedApiRecipe,
    apiContent: {isApiSong:map=>typeof map.provider === 'string', prepare:async(map,via,options)=>{requests.push({map,via,options}); ready(); return apiResult;}},
    game: {prepareBeatSaverById:async(id,options)=>{warm.push({id,options});ready();return selection;},
      refreshLibrary:async(...args)=>consumed.push(args)},
  });
  return {next, requests, warm, consumed, selection, entered};
}

test('actual app API miss never converts locally, in foreground or prefetch for either baseline mode', async()=>{
  for(const mode of ['flow','boxing']) for(const knees of [true,false]) {
    const recipe=createRunRecipe({mode,lane:'off',knees}),run={recipe},map={id:'unit-song'};
    const f=appPreparation(null);
    f.next.start(run,map,'daily'); await f.entered;
    await assert.rejects(f.next.take(run,map,'daily'),/server could not prepare/);
    assert.equal(f.requests[0].map.provider,'beatsaver');
    assert.equal(f.requests[0].map.mapId,map.id);
    assert.equal(f.requests[0].options.recipe,undefined);
    assert.equal(f.warm.length,0,'server miss cannot start native generation');
    assert.equal(f.consumed.length,0,'failed preparation cannot publish a pretend selection');
    assert.equal(run.recipe,recipe);assert.equal(recipe.musicalVariants.knees,knees);
  }
});

test('actual app server prefetch publishes only its exact prepared pair without local generation', async()=>{
  for(const knees of [true,false]) {
    const run={recipe:createRunRecipe({mode:'flow',lane:'off',knees})},map={id:'unit-song',provider:'beatsaver',mapId:'unit-song'};
    const selection={collectionId:'server-collection',packageId:'server-package'};
    const f=appPreparation(selection);
    f.next.start(run,map,'daily'); await f.entered;
    assert.equal(await f.next.take(run,map,'playlist'),selection);
    assert.equal(f.requests[0].options.recipe,undefined);
    assert.equal(f.warm.length,0);
    assert.equal(f.consumed.length,1);
    assert.equal(f.consumed[0][1].autoSelect,false);
    assert.equal(f.consumed[0][1].preparedSelection,selection);
  }
});

test('actual app selected boundary carries exact frozen recipe and never falls back on null selected answer', async()=>{
  for(const [mode,lane] of [['mixed','off'],['flow','90'],['boxing','360']]) {
    const recipe=createRunRecipe({mode,lane,knees:false}),run={recipe},map={id:'unit-selected'};
    const f=appPreparation(null);
    await assert.rejects(f.next.take(run,map,'playlist'),/server could not prepare/);
    assert.equal(f.requests[0].options.recipe,recipe);assert.equal(f.warm.length,0);
    const selected={collectionId:'actual-api-selection-fixture',packageId:'actual-api-package-fixture'};
    const ready=appPreparation(selected);
    assert.equal(await ready.next.take(run,map,'playlist'),selected);
    assert.equal(ready.requests[0].options.recipe,recipe);assert.equal(ready.warm.length,0);
    assert.equal(ready.requests[0].options.background,false);
  }
});

test('foreground and background prepare receive the exact owning run and immutable recipe',async()=>{
  const recipe=Object.freeze({musicalVariants:Object.freeze({profile:'selected-v1',mode:'mixed',lane:'90',knees:true})});
  const run={recipe},map={},calls=[];
  const next=createNextSongPreparation(async(m,via,options,owner)=>{
    calls.push({map:m,via,options,owner});return 'prepared';
  });
  assert.equal(await next.take(run,map,'playlist'),'prepared');
  assert.equal(calls[0].owner,run);assert.equal(calls[0].owner.recipe,recipe);
  assert.equal(calls[0].options.background,false); assert.ok(calls[0].options.signal instanceof AbortSignal);
  next.start(run,map,'daily');
  assert.equal(await next.take(run,map,'daily'),'prepared');
  assert.equal(calls.length,2);assert.equal(calls[1].owner,run);
  assert.equal(calls[1].owner.recipe,recipe);assert.ok(calls[1].options.signal instanceof AbortSignal);
});

test('failed background preparation retries with the same run rather than newer Preview state',async()=>{
  const run={recipe:Object.freeze({mode:'boxing',knees:false})},map={},owners=[];
  const next=createNextSongPreparation(async(_map,_via,options,owner)=>{
    owners.push(owner);if(options.background)throw new Error('background unavailable');return owner.recipe;
  });
  next.start(run,map,'playlist');
  assert.equal(await next.take(run,map,'playlist'),run.recipe);
  assert.deepEqual(owners,[run,run]);
});
