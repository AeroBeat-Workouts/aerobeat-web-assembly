// @ts-check
// Exact owner propagation, not installed generation or workout acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createNextSongPreparation} from '../src/integration/next-song.js';
import {readFileSync} from 'node:fs';
import { workoutPlaylist } from '../src/integration/playlist-scores.js';
import { previewQueue } from '../src/integration/preview-order.js';
import vm from 'node:vm';
import {createRunRecipe, selectedApiRecipe} from '../src/integration/run-recipe.js';
import {createApiClient, prepareApiSong} from '../src/integration/api-content.js';
import {createSongPreparation, preparationFailureDetails} from '../src/integration/song-preparation.js';
import {defaultAeroGameSetupSnapshot} from '../src/game-setup-coordinator.js';
import {boardChoices, createSongBoards, songBoard} from '../src/integration/song-boards.js';
import {previewScreenModel, songChartChoice} from '../src/integration/preview-screen-model.js';
test('native setup owner defaults knee strikes Off',()=>assert.equal(defaultAeroGameSetupSnapshot.kneeStrikesEnabled,false));

const appSource = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
function appHook(name) {
  const start = appSource.search(new RegExp(`^(?:async )?function ${name}\\(`, 'm'));
  assert.ok(start >= 0, name);
  const rest = appSource.slice(start), end = rest.indexOf('\n') + 1;
  const next = rest.slice(end).search(/^(?:async )?function \w+\(/m);
  return next < 0 ? rest : rest.slice(0, end + next);
}

// Execute Preview → admission → immutable run → actual foreground coordinator →
// real API adapter. The HTTP denial is deliberate: never fake a playable package
// or native readiness. The real binary→content→Mixed SDK success is covered by
// authored-transition-runtime.test.js, not replaced by a permissive game stub.
function previewHost({tier = 'admin', lane = 'off', mode = 'mixed', xr = true, locked = false, knees = false} = {}) {
  const requests = [], notices = [], routes = [], diagnostics = [], prepared = [];
  const map = {id:'unit-selected', provider:'beatsaver', mapId:'unit-selected'};
  const playlist = {id:'unit-playlist', maps:[map]};
  const state = {mode:'menu', run:null, athleteTier:tier};
  const vertical = {route:'preview', playlist, previewMode:mode, previewLane:lane, busy:false, error:''};
  const setup = {kneeStrikesEnabled:knees, obstaclesEnabled:true};
  let actions, view;
  const api = createApiClient({getToken:()=>'unit-token', fetch:async(input, options)=> {
    requests.push({url:String(input), body:JSON.parse(options.body), signal:options.signal});
    return Response.json({message:'selected service unavailable'}, {status:403});
  }});
  const game = {setWebcamCalibrationCaptureEnabled(enabled){assert.equal(enabled,false,'Preview/workout admission never enables body measurement');},setAthleteDifficulty(){},setWorkoutModifiers(){},getWorkoutModifiersSnapshot:()=>({locked, speed:1,noObstacles:false,noBombs:false,mirror:false,ghostNotes:false}), refreshLibrary:async()=>assert.fail('denied content cannot publish'),
    selectGameplayAxes:async ruleset=>{
      assert.notEqual(mode,'mixed','Mixed must not be renamed to a single-mode ruleset');
      assert.ok(['flow_colliders_v1','boxing_collider_v1'].includes(ruleset));
    }};
  const context = vm.createContext({premiumTip:null, offlineOpening:{store(){},pause(){}}, background:{hurry(){}}, menuArtwork:()=>null, largeMenuArtwork:()=>null, state, vertical, game, flatUi:{}, auth:{athlete:{}}, content:{playlistOfTheDay:playlist,recommended:[]}, contentError:'', friendsCtl:null, homePlaylistView:p=>p, weekView:()=>({}),
    menu:{xr:{active:xr}, app:{}, context:{camera:{}}, rig:{}, hidden:false},
    createNextSongPreparation, createSongPreparation, preparationFailureDetails, createRunRecipe, selectedApiRecipe,
    workoutPlaylist, bookmarkKey:()=>null, AbortController, pendingMusic:null, refreshHomeWeek(){}, chooseGoal(){},
    historyRoutes:['preview','home'], completion:{ensure(){}}, musicIdentity:()=>null, completionState:()=>null,
    songChartChoice, boardChoices, songBoard, songBoards:createSongBoards(async()=>[],()=>{}), songPosts:new Map(),
    checkBoardAccess(){}, accountHandle:()=>'', playlistSaved:()=>false, songSaved:()=>undefined, previewModeScoreLines:()=>[],
    syncPreviewReadiness(){}, previewReadinessView:()=>({limited:new Set()}),
    previewQueue, leaderboardBoard:()=>null, publicBoard:{select:()=>null,reset(){}}, readPlaylistThemeToggle:()=>true, pickerStorage:()=>null, sessionBoards:new Map(), videoEnabled:()=>false, boardKey:p=>p?.id ?? null, dataAccountId:()=>null, crypto:globalThis.crypto, setTimeout, clearTimeout,
    console:{error:(...args)=>diagnostics.push(args)},
    priorDailies:()=>[], networkLost:false, checkOffline(){}, dailyFailed:()=>false, offlineHome:()=>null,
    apiContent:{isApiSong:()=>true, playlistStarted(){}, prepare(song,via,options) {
      prepared.push([song.id, options.difficulty]);
      return prepareApiSong(api,song,{
        ...options, importPackages:async()=>assert.fail('denied content cannot import')},()=>assert.fail('selected cannot fall back'),via);
    }},
    getGameSetupSnapshot:()=>setup, setGameSetupSnapshot:next=>Object.assign(setup,next), gameplayMode:()=>'flow',
    calibrationUi:{complete:true}, ONBOARDING_V2_ROUTES:[], overlays:null, kitHost:null,
    paidWorkoutAccess:undefined, starting:false, Boolean, DOMException, Date,
    say:text=>notices.push(text), message:error=>error.message,
    round5Host:{active:true, route:'preview', show(route,render){routes.push(route);render({});},update(){}},
    renderPreviewV2:(_kit,data,callbacks)=>{view=data;actions=callbacks;return {};}, renderHomeV2:()=>({}), selectPlaylist(){}, applyHomeTheme:async()=>{},
    playlistView:p=>p, tierLabel:()=>'', isThemePickerTier:()=>false, getSearchController(){},
    previewScreenModel, themeCatalog:{themes:[]}, round5ThemePreviews:{}, imageFor:()=>null,
    BRAND_PROVIDER_LOGO_URL:'provider.svg', pendingReview:false, currentProfileIcon:()=>undefined, previewShareActions:()=>({}),
    refreshRound5(){}, closeCalibrationForPlay:async()=>true, syncDifficulty(){}, applyPlaylistTheme:async()=>{},
    stopMenuCamera(){}, refreshSongPreparation(){}, showHosted(){}, mountFlatGameplay:()=>assert.fail('denied content cannot play'),
    requestRecalibration(){assert.fail('unexpected calibration')},
    selectPreviewLane(){}, selectPreviewKnees(){}, selectPreviewModifier(){}, selectMode(){},
  });
  const binding = appSource.slice(appSource.indexOf('const nextSong = createNextSongPreparation('), appSource.indexOf('/** GET /v1/inbox'));
  vm.runInContext(['setSongAudioPreview','previewChoices','resetIncompatibleSongCharts','paidWorkoutAccess','requirePaidWorkout','previewModifiers','admitWorkout','selectPreviewKnees','primaryView','clearPreviewPreparation','cachePreviewVariants','workoutPreparationSnapshot','matchingPreviewPreparation','speculativeFirstSong','previewPreparationKey','preparePreviewSong','syncPreviewPreparation','showRound5','startRun','playSong'].map(appHook).join('\n')+'\n'+binding,context);
  vm.runInContext('showRound5("preview")',context);
  assert.ok(actions, `Preview did not render: ${notices.join('; ')}`);
  return {state,vertical,setup,requests,notices,routes,diagnostics,game,prepared,actions:actions.previewActions,
    model:()=>context.primaryView().model,prepare:()=>context.preparePreviewSong(),choices:()=>context.previewChoices(),chooseKnees:value=>context.selectPreviewKnees(value),get view(){return view;},play:()=>actions.play(),back:()=>actions.back()};
}

test('Preview song choices control preparation and Workout without changing the source playlist', async () => {
  const h = previewHost({mode:'flow',tier:'free'}), {actions,vertical} = h;
  vertical.difficulty = 'auto';
  const [first] = vertical.playlist.maps, second = {...first,id:'two',mapId:'two'};
  vertical.playlist.maps.push(second, {...first,id:'removed',removed:true});
  actions.setSongSkipped(first.id,true);
  actions.setSongSkipped(second.id,true);
  h.prepare();
  assert.equal(vertical.previewPreparation,null);
  assert.equal(h.model().start.enabled,false);
  h.play(); assert.equal(h.state.run,null);
  actions.setSongSkipped(second.id,false);
  actions.setSongChoice(second.id,3,'aerobeat');
  h.prepare();
  assert.equal(vertical.previewPreparation.map,second);
  assert.equal(h.model().playlist.songs[1].settings.difficulty,3);
  assert.equal(h.model().playlist.songs[0].settings.difficulty,'auto');
  actions.usePlaylistSettings(second.id);
  assert.equal(h.model().playlist.songs[1].overridden,false);
  assert.equal(h.model().playlist.songs[1].settings.difficulty,'auto');
  actions.setSongChoice(second.id,2,'aerobeat');
  h.prepare();
  const applied = [];
  h.game.setAthleteDifficulty = value => applied.push(value);
  h.play();
  for (let i=0; i<20 && !h.prepared.length; i++) await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.state.run.queue.length,1);
  assert.equal(h.state.run.map,second);
  assert.equal(h.state.run.settings.difficulty,'auto');
  assert.deepEqual(applied,[2]);
  assert.equal(vertical.playlist.maps.length,3);
  assert.deepEqual(h.prepared[0],['two',2],h.diagnostics[0]?.[1]?.stack);
});

test('actual admitted Workout start stops host preview before preparation; denied paid choice does not start it', async () => {
  const admitted=previewHost({mode:'flow'});let stops=0;admitted.vertical.songAudioPreview={stop(){stops++;}};
  admitted.play();assert.equal(stops,1,'startRun stops preview synchronously before its first await');
  const denied=previewHost({tier:'admin',lane:'90',mode:'flow',xr:false});let deniedStops=0;denied.vertical.songAudioPreview={stop(){deniedStops++;}};
  denied.play();assert.equal(deniedStops,0,'a rejected Workout intent is not a Workout start');
  await new Promise(resolve=>setImmediate(resolve));await new Promise(resolve=>setImmediate(resolve));
});

test('actual Preview and immediate Back cancel before acquisition without freezing/locking Workout', () => {
  const h = previewHost({mode:'flow'});
  assert.equal(h.requests.length, 0, 'background slot yields before acquisition');
  assert.ok(h.vertical.previewPreparation, 'Preview captures a stable background owner');
  assert.equal(h.state.run, null, 'only Workout creates a frozen run');
  assert.equal(h.view.playDisabled, false); assert.equal(h.view.playLocked, false);
  h.back();
  assert.equal(h.vertical.route, 'home', JSON.stringify(h.notices)); assert.equal(h.state.run, null);
  assert.equal(h.requests.length, 0);
  assert.deepEqual(h.notices, []);
});

 test('actual Mixed Preview Play reaches the selected-v1 API request and preserves explicit service failure', async()=> {
  const h=previewHost({knees:true});
  assert.equal(h.view.playDisabled,false);
  assert.equal(h.view.mode,'mixed'); assert.equal(h.view.error,'');
  h.play();
  for(let i=0;i<20;i++) await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.requests.length,2, 'failed background preparation receives exactly one foreground retry');
  assert.equal(new URL(h.requests[0].url).pathname,'/v1/picks');
  assert.deepEqual(h.requests[0].body,{provider:'beatsaver',mapId:'unit-selected',via:'playlist',recipe:{musicalVariants:{profile:'selected-v1',mode:'mixed',lane:'off',knees:true}}});
  assert.ok(h.requests[0].signal instanceof AbortSignal);
  assert.ok(Object.isFrozen(h.state.run.recipe)); assert.ok(Object.isFrozen(h.state.run.recipe.musicalVariants));
  assert.equal(h.state.run.recipe.musicalVariants.mode,'mixed');
  assert.equal(h.state.run.hostedStarted,false);
  assert.equal(h.state.run.preparation.status,'error');
  assert.match(h.state.run.preparation.operation.signal.reason.message,/selected service unavailable/);
  assert.equal(h.diagnostics.length,1,'caught UI-path failure is visible to the console logger');
  assert.equal(h.diagnostics[0][0],'aerobeat workout preparation failed:');
  assert.match(h.diagnostics[0][1].message,/selected service unavailable/);
  assert.equal(h.diagnostics[0][1].phase,h.state.run.preparation.phase);
 });

 test('Mixed and lanes retain paid/active and VR-only admission before content work', async()=> {
  for(const options of [{tier:null},{tier:'free'},{locked:true},
    ...['90','360'].flatMap(lane=>[{lane,xr:false},{lane,locked:true}])]) {
    const h=previewHost(options); h.play();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(h.requests.length,0); assert.equal(h.state.run,null);
    if(options.xr===false) { assert.equal(h.view.playDisabled,true); assert.match(h.view.error,/require VR/); }
    if(options.tier==='free' && options.lane) assert.equal(h.view.playLocked,true);
    assert.ok(h.notices.length>0);
  }
 });

 for(const lane of ['off','90','360']) for(const mode of ['flow','boxing','mixed']) test(`actual ${mode}/${lane}/knees-On Preview reaches exact selected-v1 content request`, async()=> {
  const h=previewHost({lane,mode,knees:true});
  assert.equal(h.view.playDisabled,false); assert.equal(h.view.playLocked,false);
  h.play();
  for(let i=0;i<20;i++) await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.requests.length,2, 'failed background preparation receives exactly one foreground retry');
  assert.deepEqual(h.requests[0].body.recipe,{musicalVariants:{profile:'selected-v1',mode,lane,knees:true}});
  assert.ok(Object.isFrozen(h.state.run.recipe.musicalVariants));
  assert.equal(h.state.run.recipe.musicalVariants.lane,lane);
  assert.equal(h.state.run.hostedStarted,false);
  assert.match(h.state.run.preparation.operation.signal.reason.message,/selected service unavailable/);
 });

test('guest/free Preview clears actual stale native On and freezes Off without selected content request',async()=>{
  // The existing Preview owner clears stale paid lanes before admission. A free
  // baseline Workout remains allowed; no positive lane may reach its recipe.
  for(const tier of [null,'free'])for(const knees of [undefined,false,true])for(const lane of ['off','90','360']){
    const h=previewHost({tier,mode:'flow',knees,lane});
    assert.equal(h.view.lane,'off');
    assert.equal(h.view.knees,false);assert.equal(h.setup.kneeStrikesEnabled===true,false);
    const recipe=createRunRecipe(h.choices());
    assert.equal(recipe.musicalVariants.knees,false);assert.equal(selectedApiRecipe(recipe),undefined);
    for(const value of [true,false]){h.chooseKnees(value);assert.equal(h.setup.kneeStrikesEnabled===true,false);}
    assert.equal(h.notices.length,2,'both values require paid access');
    assert.equal(h.view.playLocked,false);
    h.play();await new Promise(resolve=>setImmediate(resolve));
    assert.equal(h.state.run.recipe.musicalVariants.knees,false,'actual startRun freezes truthful Off');
    assert.ok(Object.isFrozen(h.state.run.recipe.musicalVariants));
    assert.equal(h.requests.some(request=>request.body?.recipe?.musicalVariants?.knees===true),false);
  }
});

test('paid/admin explicit knees survives repeated Previews and defaults native Off for everyone',()=>{
  for(const tier of ['paid','admin']){
    const h=previewHost({tier,mode:'flow'});assert.equal(h.choices().knees,false);
    h.chooseKnees(true);assert.equal(h.setup.kneeStrikesEnabled,false,'Preview intent does not reconfigure loaded content');
    const recipe=createRunRecipe(h.choices());assert.equal(selectedApiRecipe(recipe),recipe);
    assert.equal(h.choices().knees,true);assert.equal(h.choices().knees,true);
    h.state.athleteTier='free';assert.equal(h.choices().knees,false);assert.equal(h.setup.kneeStrikesEnabled,false);
    assert.equal(recipe.musicalVariants.knees,true,'existing frozen run is not rewritten on auth downgrade');
    h.state.athleteTier=tier;h.chooseKnees(true);h.chooseKnees(false);assert.equal(h.choices().knees,false);
  }
});

test('requested knees cannot silently turn into an ordinary guest workout when selected generation requires sign-in',async()=>{
  const recipe=createRunRecipe({mode:'flow',lane:'off',knees:true});
  const api=createApiClient({signedIn:()=>false,getToken:()=>null,fetch:async()=>assert.fail('sign-in required before service request')});
  await assert.rejects(prepareApiSong(api,{provider:'beatsaver',mapId:'unit-song'},{recipe:selectedApiRecipe(recipe),
    importPackages:async()=>assert.fail('no ordinary import')},()=>assert.fail('no silent fallback')),/Sign in to generate/);
  assert.equal(recipe.musicalVariants.knees,true,'never silently rewrite the requested recipe');
});

// Execute the actual app-owned preparation composition with SDK/API boundaries
// stubbed. This proves the call chain, not a real download or installed workout.
function appPreparation(apiResult) {
  const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const binding = source.slice(source.indexOf('const nextSong = createNextSongPreparation('), source.indexOf('/** GET /v1/inbox'));
  const requests = [], warm = [], consumed = [], selection = {collectionId:'unit-imported',packageId:'unit-package'};
  let ready; const entered = new Promise(resolve => {ready=resolve;});
  const next = vm.runInNewContext(`${binding}\nnextSong`, {
    createNextSongPreparation, selectedApiRecipe, songChartChoice, menu: null,
    vertical: {previewAuthGeneration:1}, state: {athleteTier:'admin'}, calibrationUi: {accountId:'unit-actor',generation:1},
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
    assert.equal(f.requests[0].options.recipe,mode !== 'flow' || knees ? run.recipe : undefined);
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
    assert.equal(f.requests[0].options.recipe,knees ? run.recipe : undefined);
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
