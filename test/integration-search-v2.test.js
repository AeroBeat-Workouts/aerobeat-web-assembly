// @ts-check
// Source-only actual public Search/body and native text-entry lifecycle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bindMenuTheme, createTextEntry, getScrollRegions, menuMetrics, menuLayout } from '@aerobeat/web-ui/menu-kit';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';
import { renderSearchV2, searchScreenModel } from '../src/integration/search-v2.js';
bindMenuTheme(primitives);
import * as pc from 'playcanvas';
// World-keyboard pose inputs (gtj6w.1): real head, heading and design projection.
const worldCtx=()=>({headPosition:new pc.Vec3(0,1.6,0),camera:{forward:new pc.Vec3(0,0,-1)},pxAt:d=>2*d*Math.tan(Math.PI/9)/1000});
function vector(x=0,y=0,z=0){return{x,y,z,clone(){return vector(this.x,this.y,this.z);},sub(){return this;},copy(v){Object.assign(this,v);return this;},set(x,y,z){Object.assign(this,{x,y,z});}};}
function fixture(t,{xr=false,narrow=false,input=true,sdk=false,synchronous=null,loadMore=null}={}){
  const old=[globalThis.document,globalThis.innerWidth,globalThis.innerHeight];
  globalThis.document={createElement:()=>({getContext:()=>({measureText:s=>({width:String(s).length*7,actualBoundingBoxAscent:20})})})};globalThis.innerWidth=narrow?390:1600;globalThis.innerHeight=narrow?844:1000;
  const items=new Set(),updates=new Set(),calls=[],sessions=[];let serial=0;
  const handListeners=new Set();const menu={xr:{active:xr},hands:{targets:[],onState(fn){handListeners.add(fn);return()=>handListeners.delete(fn);}},context:{worldAt:(x,y)=>vector(x,y)},app:{on(e,f){updates.add(f);},off(e,f){updates.delete(f);}},addTarget(name,root,handlers){const target={name,...handlers};this.hands.targets.push(target);return target;}};
  const kit={menu,items,pc,ctx:worldCtx(),metrics:menuMetrics(menu),layout:menuLayout(menu),batch:build=>build(),add(spec){const p={...spec,id:`${spec.name}#${serial++}`,alive:true,show:1,want:1,mats:[],base:vector(spec.x,spec.y),root:{setPosition(){},setLocalScale(){},setRotation(){}},redraw(){},set(patch){Object.assign(this,patch);}};if(spec.onSelect)p.target=menu.addTarget(p.id,p.root,{onSelect:spec.onSelect});items.add(p);return p;},remove(p){p.alive=false;items.delete(p);},reveal(){},onDispose(){return()=>{};}};
  const results=Array.from({length:9},(_,i)=>({mapId:`actual-${i}`,providerId:'beatsaver',songName:`Actual song ${i}`,songAuthorName:'Actual artist',levelAuthorName:'Actual mapper',durationSeconds:181,tags:['dance'],versions:[{hash:`hash-${i}`,coverUrl:'actual-cover',state:'Published',createdAt:'actual date'}]}));
  const view={query:'Actual query',page:1,pages:4,order:'Relevance',results,selected:results[0],versionHash:'hash-0',canPrevious:true,canNext:true,tags:[],signedIn:false};
  const actions={...Object.fromEntries(['search','setPage','setTags','highlight','selectVersion','select'].map(k=>[k,(...args)=>calls.push([k,...args])])),imageFor:url=>({url})};
  actions.searchActions={openResult:(...args)=>calls.push(['openResult',...args]),
    rememberPosition(filter,row,facets){view.searchPosition={filter,row,facets};}};
  if(sdk) actions.requestQuery=createTextEntry(kit,menu).requestQuery;
  else if(input)actions.requestQuery=request=>{const session={request,cleanups:0};sessions.push(session);synchronous?.(request);return()=>session.cleanups++;};
  if(loadMore){actions.loadMore=loadMore;view.infinite=true;view.results=[];view.pages=30;}
  const screen=renderSearchV2(kit,view,actions),find=name=>[...items].find(p=>p.name===name);
  t.after(()=>{screen.remove();[globalThis.document,globalThis.innerWidth,globalThis.innerHeight]=old;});
  return{kit,menu,screen,view,actions,calls,sessions,find,consume(id){for(const fn of [...handListeners])fn({consumed:id?{name:id}:null});},tick(){for(const update of updates)update(0.016);},press(name){const p=find(name);assert.ok(p,name);p.onSelect(p,{source:'native'});return p;}};
}
test('public Search formats genuine provider facts, unknown bookmark and unsupported facets honestly',t=>{
  const f=fixture(t),model=searchScreenModel(f.view,url=>url);
  assert.equal(model.results[0].id,'actual-0');assert.equal(model.results[0].summary,'3:01 · BeatSaver');assert.equal(model.results[0].duration,'3:01');assert.equal(model.results[0].chartLabel,undefined);
  assert.equal(model.detail.bookmarked,null);assert.equal(model.detail.bookmarkDisabled,true);
  for(const [key,label] of Object.entries({genre:'dance',artist:'Actual artist',creator:'Actual mapper',time:'Under 5 min'})) {
    assert.equal(model.filters[key].options[1].label,label);
    assert.equal(f.find(`search-tab-${key}`).target.disabled,false);
  }
  assert.equal(model.detail.items.find(item=>item.selected).id,'hash-0');
  const part=f.press('search-result-0');assert.deepEqual(f.calls,[['openResult','actual-0',part,{source:'native'}]]);
  assert.equal(f.find('search-song-0'),undefined);assert.equal(f.find('search-workout'),undefined);
  assert.equal(f.find('search-version-0'),undefined,'no legacy row aliases');
});
test('6ddo6: the magnifier closes input and submits the retained draft once', t => {
  const f = fixture(t);
  f.press('search-field');
  const session = f.sessions[0];
  session.request.onChange('boxing');
  f.press('search-submit');
  assert.equal(session.cleanups, 1);
  session.request.onSubmit('boxing', { entered: false });
  assert.deepEqual(f.calls, [['search', 'boxing']]);
});
test('Search checks original songs and unwrapped playlists against shared history only', t => {
  const { view } = fixture(t);
  const results = [{ ...view.results[0], mapId: 'AB12' }, { ...view.results[1], completed: true },
    { ...view.results[2], mapId: 'AB12', providerId: 'other' },
    { ...view.results[0], mapId: 'AB12' }];
  const playlist = { id: 'daily', maps: [] };
  const playlists = [{ providerId: 'aerobeat', mapId: 'playlist:daily', playlist }];
  const model = searchScreenModel({ ...view, results, playlists, completedSongs: new Set(['beatsaver:ab12']),
    completionState: (kind, record) => {
      if (kind === 'playlist' && record === playlist) return 'completed';
      if (kind === 'song' && record === results[2]) return 'completed';
      return 'loading';
    } });
  assert.deepEqual(model.results.map(m => m.completed), [true, false, false, true]);
});

test('Search never sends provider artwork to the cache or borrows another version’s cover', t => {
  const {view} = fixture(t);
  const calls = [];
  const load = (url, variants) => { calls.push([url, variants]); return url; };
  const missing = searchScreenModel(view, load);
  assert.equal(missing.results[0].artwork, null);
  assert.equal(missing.detail.artwork, null);
  assert.deepEqual(calls, []);
  const coverVariants = {png:'https://api.aerobeat-workouts.com/a.png',ktx256:'https://api.aerobeat-workouts.com/a.ktx2'};
  const selected = {...view.selected, coverVariants, versions:[...view.selected.versions, {hash:'old',coverUrl:'old-provider'}]};
  const ready = {...view, selected, results:[selected]};
  const current = searchScreenModel(ready, load);
  assert.equal(current.results[0].artwork, coverVariants.png);
  assert.equal(current.detail.artwork, coverVariants.png);
  assert.equal(searchScreenModel({...ready, versionHash:'old'}, load).detail.artwork, null);
  assert.deepEqual(calls, Array(3).fill([coverVariants.png, coverVariants]));
});

test('AeroBeat includes first-hash charts without changing BeatSaver origin or hiding playlists', t => {
  const f = fixture(t, { xr: true });
  const results = [true, false, undefined, 'true', true].map((aerobeatReady, i) => ({
    ...f.view.results[i], aerobeatReady, versions: i === 4 ? [] : f.view.results[i].versions,
  }));
  const view = { ...f.view, results };
  const filter = source => searchScreenModel(view, null, '', false, { source });
  const charts = filter('aerobeat');
  assert.equal(charts.filters.source.options[1].disabled, false);
  assert.equal(charts.paging.canNext, true);
  assert.deepEqual(charts.results.map(r => r.id), ['actual-0']);
  assert.equal(charts.results[0].name, 'Actual song 0');
  // ve5kl: the tile carries only name and length; provider facts move to the hover summary.
  assert.ok(filter('all').results.every(row => !row.chartLabel));
  assert.equal(charts.results[0].summary, '3:01 · BeatSaver · AeroBeat chart');
  assert.deepEqual(filter('beatsaver').results.map(r => r.id), results.map(m => m.mapId));
  for (const row of filter('all').results.slice(1)) assert.doesNotMatch(row.name + row.summary, /AeroBeat/);
  // t8lvo: an empty query browses songs; playlists appear for a typed query or the AeroBeat source.
  const daily = { mapId: 'playlist:daily', providerId: 'aerobeat', mapName: 'Daily', playlist: { maps: [{ songName: 'One', seconds: 61 }] } };
  assert.deepEqual(searchScreenModel({ ...view, query: '', playlists: [daily] }, null).results.map(r => r.id), results.map(m => m.mapId));
  assert.equal(searchScreenModel({ ...view, query: 'da', playlists: [daily] }, null).results[0].id, 'playlist:daily');
  assert.deepEqual(searchScreenModel({ ...view, query: '', playlists: [daily] }, null).results.length, results.length);
  assert.deepEqual(searchScreenModel({ ...view, query: 'da', playlists: [daily] }, null).results[0].songs, [{ title: 'One', length: '1:01' }]);
  // Each provider map appears once even if a page repeats it.
  assert.equal(searchScreenModel({ ...view, results: [...results, results[0]] }, null).results.length, results.length);
  f.screen.update(view);
  f.press('search-tab-source'); f.press('search-radio-1'); f.press('search-result-0');
  assert.equal(f.calls.at(-1)[1], 'actual-0');
  const playlists = [{ mapId: 'daily', providerId: 'aerobeat', mapName: 'Daily', playlist: { maps: [] } }];
  const mixed = searchScreenModel({ ...view, playlists }, null, '', false, { source: 'aerobeat' });
  assert.deepEqual(mixed.results.map(r => r.name), ['Daily', 'Actual song 0']);
});
test('Provider matches only explicit map origins and All preserves the artist', t => {
  const f = fixture(t, { xr: true });
  const results = f.view.results.slice(0, 3).map((m, i) => ({ ...m,
    providerId: i === 0 ? undefined : m.providerId, songAuthorName: i === 1 ? 'Other' : m.songAuthorName }));
  f.screen.update({ ...f.view, results });
  f.press('search-tab-artist'); f.press('search-radio-1');
  f.press('search-tab-source');
  assert.equal(f.find('search-radio-1').target.disabled, true);
  assert.equal(f.find('search-radio-2').target.disabled, false);
  f.press('search-radio-2');
  assert.equal(f.find('search-result-1'), undefined);
  f.press('search-result-0');
  assert.equal(f.calls.at(-1)[1], 'actual-2');
  assert.deepEqual(f.view.searchPosition.facets, { artist: 'Actual artist', source: 'beatsaver' });
  f.press('search-radio-0');
  assert.ok(f.find('search-result-1'));
  assert.equal(f.find('search-result-2'), undefined);
});
test('XR page filters intersect, preserve provider IDs and reset for a new page',t=>{
  const f=fixture(t,{xr:true});
  const results=f.view.results.slice(0,3).map((m,i)=>({...m,songAuthorName:i===1?'Other':'Actual artist',durationSeconds:i===0?300:299}));
  f.screen.update({...f.view,results});
  f.press('search-tab-artist');f.press('search-radio-1');
  assert.equal(f.find('search-result-2'),undefined);
  f.press('search-tab-time');f.press('search-radio-1');
  assert.equal(f.find('search-result-1'),undefined);
  f.screen.update({...f.view,results,completionState:()=> 'completed'});
  assert.equal(f.find('search-result-1'),undefined,'completion preserves both filters');
  f.press('search-result-0');assert.deepEqual(f.calls.map(c=>c.slice(0,2)),[['search','Actual query'],['openResult','actual-2']]);
  f.press('search-radio-0');assert.ok(f.find('search-result-1'));
  f.screen.update({...f.view,page:2,results:[...results]});assert.ok(f.find('search-result-2'));
});
test('jm4r9: blank Time search starts over and includes fresh songs and playlists',t=>{
  const f=fixture(t,{xr:true});
  const blank={...f.view,query:'',order:'Rating',selected:null};
  f.screen.update(blank);
  assert.deepEqual(searchScreenModel(blank).filters.time.options.map(o=>o.label),
    ['Any length','Under 5 min','5–15 min','15–30 min','30–45 min','45+ min']);
  f.press('search-tab-time');f.press('search-radio-2');
  assert.deepEqual(f.calls,[['search','']]);
  f.screen.update({...blank,page:0,loading:true,results:[]});
  const song={...blank.results[0],mapId:'fresh',durationSeconds:300};
  f.screen.update({...blank,page:0,results:[...blank.results,song],playlists:[
    {...song,mapId:'playlist:long',providerId:'aerobeat',playlist:{},durationSeconds:899}]});
  assert.equal(f.find('search-result-2'),undefined);
  f.press('search-result-0');f.press('search-result-1');
  assert.deepEqual(f.calls.slice(1).map(c=>c[1]),['playlist:long','fresh']);
  f.press('search-radio-0');assert.deepEqual(f.calls.at(-1),['search','']);
});
test('XR Search remount restores genre, creator and exact Preview map',t=>{
  const f=fixture(t,{xr:true});
  const results=f.view.results.slice(0,3).map((m,i)=>({...m,tags:[i===0?'rock':'dance'],levelAuthorName:i===1?'Other':'Actual mapper'}));
  f.screen.update({...f.view,results});
  f.press('search-tab-genre');f.press('search-radio-2');
  f.press('search-tab-creator');f.press('search-radio-1');
  f.press('search-result-0');
  assert.equal(f.calls.at(-1)[1],'actual-2');
  assert.deepEqual(f.view.searchPosition,{filter:'creator',row:0,facets:{genre:'dance',creator:'Actual mapper'}});
  f.screen.remove();
  const back=renderSearchV2(f.kit,{...f.view,results,selected:results[2],versionHash:'hash-2'},f.actions);
  try {
    assert.equal(f.find('search-result-1'),undefined);
    f.press('search-result-0');assert.equal(f.calls.at(-1)[1],'actual-2');
    f.press('search-radio-0');assert.ok(f.find('search-result-1'));
  } finally { back.remove(); }
});
test('missing metadata disables only unsupported filters; empty intersections report zero',t=>{
  const f=fixture(t,{xr:true});
  const results=[{mapId:'sparse',tags:['challenge'],durationSeconds:0}];
  f.screen.update({...f.view,results,selected:null});
  assert.equal(f.find('search-tab-time').target.disabled,false);
  for(const key of ['genre','artist','creator'])assert.equal(f.find(`search-tab-${key}`).target.disabled,true,key);
  assert.equal(f.find('search-tab-tag').target.disabled,false);
  const empty=searchScreenModel(f.view,null,'',false,{creator:'Other'});
  assert.equal(empty.feed.status,'empty');assert.match(empty.feed.summary,/^0 on this page/);
});
test('infinite Search bounds automatic scans when successive pages add no visible results',async t=>{
  let requests=0;
  const f=fixture(t,{loadMore(){
    requests++;
    f.screen.update({...f.view,page:f.view.page+requests,canNext:requests<29});
  }});
  f.tick();
  await new Promise(resolve=>setImmediate(resolve));
  f.tick();
  assert.equal(requests,3);
});
test('public paging and tag intents preserve current host page/filter facts',t=>{
  const f=fixture(t);f.press('search-page-next');assert.equal(f.calls.at(-1)[1],2);
  f.press('search-radio-1');assert.deepEqual(f.calls.at(-1).slice(0,2),['setTags',['dance']]);
});
for(const xr of [false,true])test(`native typing lifetime survives topology changes (${xr?'XR':'flat'})`,t=>{
  const f=fixture(t,{xr});f.press('search-field');const session=f.sessions[0];
  session.request.onChange('linkin park');
  f.screen.update({...f.view,results:f.view.results.slice(0,8)});assert.equal(session.cleanups,0);
  const row=f.find('search-result-0');assert.equal(Boolean(row.target.disabled),false,'typing never disables result selection (gtj6w.1 world keyboard)');
  session.request.onSubmit('linkin park', { entered: true });assert.equal(session.cleanups,1);assert.deepEqual(f.calls.at(-1),['search','linkin park']);
  session.request.onSubmit('duplicate', { entered: true });assert.equal(f.calls.length,1);
  f.screen.remove();assert.equal(session.cleanups,1);
});
test('XR Search uses the Quest-style keyboard: Enter searches once; hide or leaving the field keeps the value (gtj6w)', t => {
  const f = fixture(t, { xr: true, sdk: true });
  const create = document.createElement;
  let inputs = 0;
  document.createElement = tag => { if (tag === 'input') inputs++; return create(tag); };
  const painted = [];
  const canvas = new Proxy({
    measureText: s => ({ width: s.length * 7, actualBoundingBoxAscent: 20 }),
    fillText: s => painted.push(s),
  }, { get: (obj, key) => obj[key] ?? (() => {}) });
  const paint = () => { const field = f.find('search-face'); field.draw(canvas, field.w, field.h, field); return painted.at(-1); };
  const open = () => { const field = f.press('search-field'); f.consume(field.id); f.consume(null); return field; };
  open();
  assert.equal(inputs, 0, 'XR Search never creates or focuses a DOM input');
  assert.equal(f.find('keyboard-slab').text, 'Actual query', 'The keyboard starts from the existing (2D) query');
  // gtj6w.1: the keyboard floats in world space, off every menu panel.
  for (const key of [...f.kit.items].filter(p => p.name === 'keyboard-slab' || p.name?.startsWith('key-') || p.name === 'keyboard-hide')) {
    assert.equal(key.panel, false, `${key.name} floats off the panels`);
  }
  for (const _ of 'Actual query') f.press('key-back');
  assert.equal(f.find('keyboard-slab').text, '');
  for (const ch of 'linkin park') f.press(ch === ' ' ? 'key-space' : 'key-' + ch);
  // gtj6w.2: the keyboard readout shows the typing; the panel (field and results) is not rebuilt until Enter.
  assert.equal(f.find('keyboard-slab').text, 'linkin park');
  assert.equal(paint(), 'Actual query', 'VR typing does not repaint the panel');
  assert.deepEqual(f.calls, [], 'Typing does not search');
  f.press('key-enter');
  assert.deepEqual(f.calls, [['search', 'linkin park']]);
  assert.equal(f.find('keyboard-slab'), undefined, 'Enter hides the keyboard');
  assert.ok(f.find('search-result-0'));
  // Re-select: starts from the current value; the hide key keeps it and does not search.
  f.screen.update({ ...f.view, query: 'linkin park' });
  open();
  assert.equal(f.find('keyboard-slab').text, 'linkin park');
  f.press('key-back'); f.press('keyboard-hide');
  assert.equal(f.find('keyboard-slab'), undefined, 'The hide key hides the keyboard');
  assert.equal(paint(), 'linkin par', 'Hiding keeps the typed value');
  assert.equal(f.calls.length, 1, 'Hiding does not search');
  // Re-select: a trigger press on another target hides it and keeps the value.
  open();
  assert.equal(f.find('keyboard-slab').text, 'linkin par');
  f.press('key-k'); f.consume(f.find('key-k').id);
  assert.ok(f.find('keyboard-slab'), 'Own keys keep focus');
  f.consume('v2-nav-home#0');
  assert.equal(f.find('keyboard-slab'), undefined, 'Leaving the field hides the keyboard');
  assert.equal(paint(), 'linkin park'); assert.equal(f.calls.length, 1);
  // Route change: removing the screen closes the keyboard silently.
  open(); f.screen.remove();
  assert.equal(f.find('keyboard-slab'), undefined); assert.equal(f.calls.length, 1);
  document.createElement = create;
});
for (const xr of [false, true]) test(`6ddo6: ${xr ? 'XR' : 'flat'} typing waits for explicit Enter`, async t => {
  const f = fixture(t, { xr });
  f.press('search-field');
  const { request } = f.sessions[0];
  request.onChange('que'); request.onChange('queen');
  await new Promise(resolve => setTimeout(resolve, 1600));
  assert.deepEqual(f.calls, [], 'no search after the old idle threshold');
  request.onSubmit('queen', { entered: true });
  request.onSubmit('queen', { entered: true });
  assert.deepEqual(f.calls, [['search', 'queen']]);
});
test('gtj6w.2: VR typing never rebuilds the results; Enter searches once', async t => {
  const f = fixture(t, { xr: true });
  const row = f.find('search-result-0');
  f.press('search-field');
  const { request } = f.sessions[0], before = [...f.kit.items];
  for (const [i, ch] of [...'linkin'].entries()) request.onChange('linkin'.slice(0, i + 1));
  assert.deepEqual([...f.kit.items], before, 'no part is added or removed while typing');
  assert.equal(f.find('search-result-0'), row); assert.ok(!row.hidden && !row.target.disabled, 'results stay visible and selectable');
  await new Promise(resolve => setTimeout(resolve, 1600));
  assert.deepEqual(f.calls, [], '6 letters: 0 searches');
  request.onSubmit('linkin', { entered: true });
  assert.deepEqual(f.calls, [['search', 'linkin']], 'Enter: exactly 1 search');
});
test('6ddo6: changed blur keeps the final draft without searching', t => {
  const f = fixture(t);
  f.press('search-field');
  const { request } = f.sessions[0];
  request.onChange('box');
  request.onSubmit('boxing', { entered: false });
  assert.deepEqual(f.calls, []);
  f.press('search-field');
  const next = f.sessions[1].request;
  assert.equal(next.value, 'boxing');
  next.onSubmit('boxing');
  assert.deepEqual(f.calls, [], 'missing Enter metadata is not a submit');
});
test('6ddo6: leaving the field unchanged keeps the results; Enter still searches', t => {
  const f = fixture(t);
  f.press('search-field'); const first = f.sessions[0].request;
  first.onSubmit(first.value, { entered: false });
  assert.deepEqual(f.calls, [], 'blur without typing never clears the results');
  f.press('search-field'); const second = f.sessions[1].request;
  second.onSubmit(second.value, { entered: true });
  assert.equal(f.calls.length, 1, 'Enter searches again');
});
test('remove closes native input once and late callbacks are inert',t=>{
  const f=fixture(t);f.press('search-field');const s=f.sessions[0];f.screen.remove();f.screen.remove();
  assert.equal(s.cleanups,1);s.request.onChange('late');s.request.onSubmit('late', { entered: true });assert.deepEqual(f.calls,[]);
});
test('synchronous native submit still cleans the returned input handle exactly once',t=>{
  const f=fixture(t,{synchronous:r=>r.onSubmit('synchronous', { entered: true })});f.press('search-field');
  assert.equal(f.sessions[0].cleanups,1);assert.deepEqual(f.calls,[['search','synchronous']]);
});
test('public native row0 stays wholly contained and loading prevents selection',t=>{
  const f=fixture(t,{xr:true}),row=f.find('search-result-0'),viewport=row.scrollViewports[0];
  assert.ok(row.y-row.h/2>=viewport.y-.01);assert.ok(row.y+row.h/2<=viewport.y+viewport.h+.01);assert.equal(Boolean(row.target.disabled),false);
  assert.ok(f.find('search-result-8').target.disabled,'offscreen row is not selectable');
  f.screen.update({...f.view,loading:true});assert.equal(row.target.disabled,true);f.press('search-result-0');assert.deepEqual(f.calls,[]);
});
test('missing native text service disables field without manufacturing a keyboard',t=>{
  const f=fixture(t,{input:false});assert.equal(f.find('search-field').target.disabled,true);assert.equal(f.sessions.length,0);
});

test('81zk4: Search results have no bookmark button or target, for songs or playlists',t=>{
  const f=fixture(t),playlists=[{providerId:'aerobeat',mapId:'playlist:one',playlist:{id:'one'},songName:'Mix',mapName:'Mix',tags:[],versions:[{coverUrl:null}]}];
  f.screen.update({...f.view,query:'mix',playlists,bookmarked:()=>true});
  assert.ok(f.screen.parts.some(p=>p.name==='search-result-0'));
  assert.deepEqual(f.screen.parts.filter(p=>/bookmark/i.test(`${p.name} ${p.label??''}`)).map(p=>p.name),[]);
});
test('Search keeps the old tiles from Enter through loading, then reveals new rows at once', t => {
  for (const xr of [false, true]) {
    const f = fixture(t, { xr }), reveals = [];
    const tiles = () => [...f.kit.items].filter(p => /^search-result-\d+$/.test(p.name));
    const ids = () => tiles().map(p => p.id);
    f.kit.reveal = (parts, options) => reveals.push({ ids: parts.map(p => p.id), options });
    f.screen.reveal({ delay: 0.15 });
    f.press('search-field');
    const { request } = f.sessions[0], old = ids();
    assert.ok(old.length);
    reveals.length = 0;
    request.onChange('queen');
    request.onSubmit('queen', { entered: true });
    assert.deepEqual(f.calls, [['search', 'queen']]);
    assert.deepEqual(ids(), old, 'Enter keeps the tiles');
    assert.deepEqual(reveals, [], 'Enter replays no reveal');
    const next = { ...f.view, query: 'queen' };
    f.screen.update({ ...next, loading: true, results: [] });
    assert.deepEqual(ids(), old, 'loading keeps the tiles');
    assert.deepEqual(reveals, []);
    assert.ok(tiles().every(p => p.target.disabled), 'old rows are disabled while loading');
    f.press('search-result-0');
    assert.equal(f.calls.length, 1);
    f.screen.update({ ...next, results: f.view.results.map(m => ({ ...m, mapId: `new-${m.mapId}` })) });
    const fresh = ids(), revealed = reveals.filter(r => r.ids.some(id => fresh.includes(id)));
    assert.ok(fresh.length && fresh.every(id => !old.includes(id)));
    assert.deepEqual(revealed.map(r => r.options), [{ delay: 0, stagger: 0 }]);
  }
});
test('Search returns to the first row when a reset keeps the same result ids', async t => {
  let now = 1000;
  t.mock.method(performance, 'now', () => now);
  const cases = {
    'new query': f => {
      f.screen.update({ ...f.shown, query: 'queen', loading: true, results: [] });
      f.screen.update({ ...f.shown, query: 'queen' });
    },
    'tag change': f => f.screen.update({ ...f.shown, tags: ['dance'] }),
    'local filter keeping every row': f => { f.press('search-tab-genre'); f.press('search-radio-1'); },
    'typing without searching': f => {
      f.press('search-field');
      const { request } = f.sessions[0];
      request.onChange('queen');
      request.onSubmit('queen', { entered: false });
    },
  };
  for (const xr of [false, true]) for (const [name, change] of Object.entries(cases)) await t.test(`${name}, xr=${xr}`, t => {
    let loads = 0;
    const f = fixture(t, { xr, loadMore: async () => { loads++; } });
    const settle = () => { for (let i = 0; i < 4; i++) { now += 500; f.tick(); } };
    const down = () => { f.press('search-results-down'); settle(); };
    // Scrolls at least two rows, on until more results are asked for.
    const scrollToLoad = () => {
      const before = loads;
      let presses = 0;
      while (presses < 8 && (presses < 2 || loads === before)) { down(); presses++; }
      assert.equal(loads, before + 1, 'load-more asks once');
      return presses;
    };
    f.shown = { ...f.view, results: Array.from({ length: 24 }, (_, i) => ({ ...f.view.selected, mapId: `row-${i}` })) };
    f.screen.update(f.shown);
    const top = f.find('search-result-0').y;
    const presses = scrollToLoad();
    assert.ok(f.find('search-result-0').hidden, 'scrolled away from the first row');
    change(f);
    settle();
    const first = f.find('search-result-0');
    assert.ok(!first.hidden, 'first tile is in view');
    assert.equal(first.y, top, 'first tile is at the top');
    assert.equal(loads, 1, 'the reset itself asks for no more results');
    f.press('search-result-0');
    assert.equal(f.view.searchPosition.row, 0);
    assert.equal(scrollToLoad(), presses, 'load-more triggers at the same row again');
  });
});
test('phone Search loads like a fresh search: controls and first result land where they did before', async t => {
  let now = 1000;
  t.mock.method(performance, 'now', () => now);
  const submit = (f, finish) => {
    f.press('search-field');
    const { request } = f.sessions[0];
    request.onChange('queen');
    finish(request);
    return { query: 'queen' };
  };
  const tag = f => { f.press('search-radio-1'); return { tags: ['dance'] }; };
  // Expected design-pixel centres were measured on the UI before old rows were held.
  const cases = [
    ['Enter from the top', null, 0, f => submit(f, request => request.onSubmit('queen', { entered: true })), 305],
    ['magnifier from the top', null, 0, f => submit(f, () => f.press('search-submit')), 305],
    ['Length pick with the time tab open', 'time', 0, f => { f.press('search-radio-1'); return {}; }, 851],
    ['tag pick scrolled 60px', 'tag', 60, tag, 487],
    ['tag pick scrolled 200px', 'tag', 200, tag, 487],
  ];
  for (const [name, tab, scrolled, act, first] of cases) await t.test(name, t => {
    let loads = 0;
    const f = fixture(t, { narrow: true, loadMore: async () => { loads++; } });
    const settle = () => { for (let i = 0; i < 6; i++) { now += 500; f.tick(); } };
    const update = view => { f.screen.update(view); settle(); };
    const shown = { ...f.view, results: Array.from({ length: 24 }, (_, i) => ({ ...f.view.selected, mapId: `row-${i}` })) };
    update(shown);
    if (tab) { f.press(`search-tab-${tab}`); settle(); }
    if (scrolled) { getScrollRegions(f.menu)[0].scrollBy(scrolled); settle(); }
    const next = { ...shown, ...act(f) };
    settle();
    update({ ...next, loading: true, results: [] });
    update(next);
    assert.equal(Math.round(f.find('search-field').y), 26, 'search field');
    assert.equal(Math.round(f.find('search-result-0').y), first, 'first result');
    assert.equal(loads, 0);
  });
});
