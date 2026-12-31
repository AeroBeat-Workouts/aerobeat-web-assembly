// @ts-check
// Source-only actual public Preview/Root intents. No built or visual acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bindMenuTheme, menuMetrics, menuLayout } from '@aerobeat/web-ui/menu-kit';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';
import { renderPreviewV2 } from '../src/integration/preview-v2.js';
import { previewScreenModel } from '../src/integration/preview-screen-model.js';
bindMenuTheme(primitives);

for (const [id, label] of [['noHop', 'No Hop'], ['earlySpawn', 'Early Spawn']])
for (const xr of [false, true]) test(`${label} toggles independently in the full ${xr ? 'VR' : 'webcam'} modifier list`, t => {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const f = fixture(t, { xr });
  const choices = id === 'earlySpawn' ? ['off', 'half', 'full'] : [false, true];
  for (const [index, selected] of choices.entries()) {
    f.view.model.modifiers = previewScreenModel({ playlist: { maps: [] }, imageFor: () => null, xr, paid: true,
      modifiers: { oneHanded: null, speed: 1, ghostNotes: true, [id]: selected } }).modifiers;
    f.screen.update(f.view);
    const row = f.view.model.modifiers.find(m => m.id === id);
    assert.equal(row.label, label);
    if (id === 'earlySpawn') {
      assert.equal(row.spawn, selected);
      assert.match(row.reason, [/normal distance/, /halfway/, /far end/][index]);
      assert.equal(row.scoreLine, [undefined, '0.95× score', '0.9× score'][index]);
    }
    assert.equal(row.selected, index > 0);
    for (let i = 0; i < 32 && f.find(`preview-mod-${id}`).disabled; i++) {
      f.press('preview-workout-down');
      now += 1000;
      f.tick();
    }
    const part = f.press(`preview-mod-${id}`);
    assert.deepEqual(f.calls.at(-1), ['setModifier', id, choices[(index + 1) % choices.length], part, { source: 'native' }]);
  }
});
function vector(x=0,y=0,z=0){return{x,y,z,clone(){return vector(this.x,this.y,this.z);},sub(){return this;},copy(v){Object.assign(this,v);return this;},set(x,y,z){Object.assign(this,{x,y,z});}};}
function fixture(t,{busy=false,paid=true,xr=false,songs=[],actions:patch={}}={}){
  const old=[globalThis.document,globalThis.innerWidth,globalThis.innerHeight];
  globalThis.document={createElement:()=>({getContext:()=>({save(){},restore(){},measureText:s=>({width:String(s).length*7,actualBoundingBoxAscent:20})})})};globalThis.innerWidth=1600;globalThis.innerHeight=1000;
  const items=new Set(),updates=new Set(),calls=[];let serial=0;
  const menu={xr:{active:xr},hands:{targets:[]},context:{worldAt:(x,y)=>vector(x,y)},app:{on(e,f){updates.add(f);},off(e,f){updates.delete(f);}},addTarget(name,root,handlers){const target={name,...handlers};this.hands.targets.push(target);return target;}};
  const kit={menu,items,metrics:menuMetrics(menu),layout:menuLayout(menu),deferInitialPaint(build){build();},add(spec){const p={...spec,id:`${spec.name}#${serial++}`,alive:true,show:1,want:1,mats:[],base:vector(spec.x,spec.y),root:{setPosition(){},setLocalScale(){}},redraw(){},set(patch){Object.assign(this,patch);}};if(spec.onSelect)p.target=menu.addTarget(p.id,p.root,{onSelect:spec.onSelect});items.add(p);return p;},remove(p){p.alive=false;items.delete(p);},reveal(){},onDispose(){}};
  const model={playlist:{id:'actual',name:'Actual playlist',summary:'',artwork:null,saved:null,unavailableSkippedCount:0,songs},
    modes:[{id:'flow',label:'Flow',selected:true,locked:false,disabled:false},{id:'boxing',label:'Boxing',selected:false,locked:!paid,disabled:false}],mode:'flow',
    modifiers:[{id:'oneHanded',kind:'one-handed',label:'One-handed',hand:'off',selected:false,locked:false,disabled:false},
      {id:'lane',kind:'lane-changes',label:'Lane Changes',lane:'off',selected:false,locked:!paid,disabled:false,options:[{value:'off',disabled:false},{value:'90',disabled:!xr||!paid},{value:'360',disabled:!xr||!paid}]},
      {id:'knees',kind:'knee-strikes',label:'Knees',selected:false,locked:!paid,disabled:false},
      {id:'noObstacles',kind:'obstacles',label:'No obstacles',selected:false,locked:!paid,disabled:false}],
    settings:{difficulty:'auto',charts:'aerobeat',chartsLocked:false,beatsaverAvailable:true,beatsaverDifficulties:[2,3,4,5]},theme:{enabled:true,locked:!paid,name:'Actual theme',artwork:null,disabled:false},
    progress:{kind:'scores',last:null,best:null},start:{label:'Workout',enabled:true,reason:null},busy,message:null};
  const view={signedIn:paid,paid,model};
  const actions={...Object.fromEntries(['play','selectMode','setLane','setModifier','setKnees','setDifficulty','setUseTheme'].map(k=>[k,(...args)=>calls.push([k,...args])])),...patch};
  const screen=renderPreviewV2(kit,view,actions),find=name=>[...items].find(p=>p.name===name);
  t.after(()=>{screen.remove();[globalThis.document,globalThis.innerWidth,globalThis.innerHeight]=old;});
  return{kit,screen,view,calls,find,tick(){for(const update of updates)update(1/60);},press(name){const p=find(name);assert.ok(p,name);p.onSelect(p,{source:'native'});return p;}};
}
test('Guest progress dispatches sign-in; score cells stay passive', t => {
  const calls = [];
  const f = fixture(t, { paid: false, actions: { previewActions: { signIn: (...args) => calls.push(args) } } });
  const prompt = f.press('preview-results-board');
  assert.deepEqual(calls, [[prompt, { source: 'native' }]]);
});
test('signed-in score board stays passive', t => {
  assert.equal(fixture(t).find('preview-results-board').target, undefined);
});
const songRecord=id=>({id,title:id,artist:'Actual artist',length:null,source:{kind:'provider',label:'BeatSaver',mapper:null,logo:null},settings:{difficulty:'auto',charts:'aerobeat',chartsLocked:true},skipped:false,overridden:false,playEnabled:true,unavailableReason:null,artwork:null,audioPreview:{playing:false,enabled:true}});
function audioState(f,audioPreview){f.screen.update({...f.view,model:{...f.view.model,playlist:{...f.view.model.playlist,songs:f.view.model.playlist.songs.map(s=>({...s,audioPreview}))}}});}
test('Preview chrome forwards detached presenter selections and live song focus until removal', t => {
  const { screen, press } = fixture(t, { songs: [songRecord('one')] });
  const first = screen.snapshot();
  assert.deepEqual(first.modes.find(m => m.selected), { id: 'flow', selected: true });
  assert.equal(first.modal, null);
  first.modes.find(m => m.id === 'flow').selected = false;
  first.modifiers.find(m => m.id === 'lane').lane = '360';
  press('preview-song-one');
  const focused = screen.snapshot();
  assert.equal(focused.modes.find(m => m.selected).id, 'flow');
  assert.equal(focused.modifiers.find(m => m.id === 'lane').lane, 'off');
  assert.equal(focused.modal, 'song');
  assert.equal(focused.songId, 'one');
  screen.remove();
  assert.equal(screen.snapshot(), null);
});
test('actual public song-center target forwards native arguments and requests inverse acknowledged state only',t=>{
  const audio=[],queue=[],f=fixture(t,{songs:[songRecord('one')],actions:{previewActions:{setSongPreview:(...args)=>audio.push(args),setSongSkipped:(...args)=>queue.push(args)}}});
  f.press('preview-song-one');const part=f.press('preview-song-preview');
  assert.deepEqual(audio.at(-1),['one',true,part,{source:'native'}]);
  f.press('preview-song-preview');assert.equal(audio.at(-1)[1],true,'unacknowledged intent does not flip artwork/state');
  audioState(f,{playing:false,enabled:false});assert.equal(f.find('preview-song-preview'),part);
   assert.equal(part.disabled,false,'known unavailable retains native hover');assert.equal(part.selectionDisabled,true);
   const blockedCalls=audio.length;f.press('preview-song-preview');assert.equal(audio.length,blockedCalls,'hoverable does not mean selectable');
  audioState(f,{playing:true,enabled:true});assert.equal(f.find('preview-song-preview'),part,'media state updates preserve native owner');
  f.press('preview-song-preview');assert.equal(audio.at(-1)[1],false);
  const before=audio.length;f.press('preview-song-play');f.press('preview-song-skip');assert.equal(audio.length,before,'queue inclusion controls never become audio');assert.equal(queue.length,2);
});
test('canonical public Close sends Stop with real input both when acknowledged and pending',t=>{
  const audio=[];let stops=0,owned=false;const stop=()=>{if(owned){stops++;owned=false;}};
  const f=fixture(t,{songs:[songRecord('one')],actions:{previewActions:{setSongPreview:(...args)=>{audio.push(args);if(args[1])owned=true;else stop();}},stopSongPreview:stop}});
  f.press('preview-song-one');f.press('preview-song-preview');audioState(f,{playing:true,enabled:true});
  const close=f.press('preview-song-close');assert.deepEqual(audio.at(-1),['one',false,close,{source:'native'}]);
  audioState(f,{playing:false,enabled:true});
  f.press('preview-song-one');const pending=f.press('preview-song-preview');audioState(f,{playing:false,enabled:false});
  const pendingClose=f.press('preview-song-close');assert.deepEqual(audio.at(-1),['one',false,pendingClose,{source:'native'}]);
  assert.equal(stops,2,'pending Stop is an immediate public semantic callback, not a part poll');
});
test('actual public song focus change and host removal stop preview without private presentation hooks',t=>{
  const audio=[];let stops=0,owned=false;const stop=()=>{if(owned){stops++;owned=false;}};
  const f=fixture(t,{songs:[songRecord('one'),songRecord('two')],actions:{previewActions:{setSongPreview(...args){audio.push(args);if(args[1])owned=true;else stop();}},stopSongPreview:stop}});
  f.press('preview-song-one');f.press('preview-song-preview');const nextSong=f.press('preview-song-two');
  assert.deepEqual(audio.at(-1),['one',false,nextSong,{source:'native'}]);assert.equal(stops,1);
  f.press('preview-song-preview');f.screen.remove();assert.equal(stops,2);
});
test('normal public layout replacement retires the clicked Play part without implying audio Stop',t=>{
  const audio=[];let stops=0;
  const f=fixture(t,{songs:[songRecord('one')],actions:{previewActions:{setSongPreview:(...args)=>audio.push(args)},stopSongPreview:()=>stops++}});
  f.press('preview-song-one');const clicked=f.press('preview-song-preview');audioState(f,{playing:true,enabled:true});
  f.kit.layout={...f.kit.layout,centre:{...f.kit.layout.centre,w:f.kit.layout.centre.w-80}};
  audioState(f,{playing:true,enabled:true});f.tick();
  assert.notEqual(f.find('preview-song-preview'),clicked);assert.equal(clicked.alive,false,'actual presenter replaces the layout-owned part');
  assert.equal(stops,0);assert.equal(audio.length,1,'replacement is not a semantic outgoing-song callback');
  const current=f.press('preview-song-preview');assert.deepEqual(audio.at(-1),['one',false,current,{source:'native'}]);
});
test('public audio widget disables unknown state and unavailable capability, and omits null capability',t=>{
  const audio=[],f=fixture(t,{songs:[{...songRecord('one'),audioPreview:{enabled:true}}],actions:{previewActions:{setSongPreview:(...args)=>audio.push(args)}}});
  f.press('preview-song-one');assert.equal(f.find('preview-song-preview').disabled,true);f.press('preview-song-preview');assert.equal(audio.length,0);
  audioState(f,{playing:false,enabled:false,reason:'Audio preview is unavailable right now.'});
   const part=f.find('preview-song-preview');assert.equal(part.disabled,false,'disabled audio can expose its native hover reason');
   assert.equal(part.selectionDisabled,true);assert.equal(part.greyed,true);
   f.press('preview-song-preview');assert.equal(audio.length,0,'registered action remains rejected');
  audioState(f,null);assert.equal(f.find('preview-song-preview'),undefined);
});
test('missing audio callback keeps existing public control disabled',t=>{
  const f=fixture(t,{songs:[songRecord('one')]});f.press('preview-song-one');assert.equal(f.find('preview-song-preview').disabled,true);
});
test('public Preview receives authoritative facts; no guessed fallback model',()=>{
  assert.throws(()=>renderPreviewV2({menu:{xr:{active:false}},add(){},remove(){}},{},{}), /authoritative public PreviewModel from Root/);
});
test('public mode/difficulty/theme/Workout forward exact Root intents and native arguments',t=>{
  const f=fixture(t,{actions:{previewActions:{setChoice:(...args)=>f.calls.push(['setChoice',...args])}}});
  const part=f.press('preview-mode-boxing');
  assert.deepEqual(f.calls.at(-1),['selectMode','boxing',part,{source:'native'}]);
  f.press('preview-difficulty');
  assert.equal(f.find('beatsaver-2').target.disabled,false);
  const mapper=f.press('beatsaver-2');
  assert.deepEqual(f.calls.at(-1),['setChoice',2,'beatsaver',mapper,{source:'native'}]);
  f.press('preview-difficulty');
  const level=f.press('aerobeat-1');
  assert.deepEqual(f.calls.at(-1),['setChoice',1,'aerobeat',level,{source:'native'}]);
  scrollToSetting(t,f,'preview-theme');
  const theme=f.press('preview-theme');
  assert.deepEqual(f.calls.at(-1),['setUseTheme',false,theme,{source:'native'}]);
  f.press('preview-workout-cta');assert.equal(f.calls.at(-1)[0],'play');
});
test('song difficulty blocks unavailable BeatSaver charts without blocking generated charts',t=>{
  const song=songRecord('one');
  Object.assign(song.settings,{beatsaverAvailable:false,beatsaverDifficulties:[]});
  const calls=[];
  const f=fixture(t,{songs:[song],actions:{previewActions:{setSongChoice:(...args)=>calls.push(args)}}});
  f.press('preview-song-one');
  f.press('preview-song-difficulty');
  assert.equal(f.find('beatsaver-2').target.disabled,true);
  f.press('beatsaver-2');
  assert.deepEqual(calls,[]);
  const level=f.press('aerobeat-1');
  assert.deepEqual(calls,[['one',1,'aerobeat',level,{source:'native'}]]);
});
test('public hand and lane semantics keep exact typed values and authoritative native guards',t=>{
  const f=fixture(t,{xr:true});f.press('preview-mod-oneHanded');assert.deepEqual(f.calls.at(-1).slice(0,3),['setModifier','oneHanded','left']);
  f.press('preview-mod-lane');assert.deepEqual(f.calls.at(-1).slice(0,2),['setLane','90']);
});
function scrollToSetting(t,f,name) {
  let now=performance.now();
  t.mock.method(performance,'now',()=>now);
  for(let i=0;i<8 && f.find(name).disabled;i++) {
    f.press('preview-workout-down'); now+=1000; f.tick();
  }
  assert.equal(f.find(name).disabled,false,name);
}
test('noObstacles exact Root flag toggles from the supplied model, not display copy',t=>{
  const f=fixture(t);
  scrollToSetting(t,f,'preview-mod-noObstacles');
  f.press('preview-mod-noObstacles');assert.deepEqual(f.calls.at(-1).slice(0,3),['setModifier','noObstacles',true]);
  f.screen.update({...f.view,model:{...f.view.model,modifiers:f.view.model.modifiers.map(c=>c.id==='noObstacles'?{...c,selected:true}:c)}});
  f.press('preview-mod-noObstacles');assert.deepEqual(f.calls.at(-1).slice(0,3),['setModifier','noObstacles',false]);
});
test('generic Ghost Notes row omits kind and toggles the acknowledged snapshot with actual public input',t=>{
  const f=fixture(t),choice={id:'ghostNotes',label:'Ghost Notes',selected:false,locked:false,disabled:false};
  f.view.model.modifiers=[choice];f.screen.update(f.view);const part=f.press('preview-mod-ghostNotes');
  assert.equal(Object.hasOwn(choice,'kind'),false);assert.deepEqual(f.calls.at(-1),['setModifier','ghostNotes',true,part,{source:'native'}]);
  f.view.model.modifiers=[{...choice,selected:true}];f.screen.update(f.view);assert.equal(f.find('preview-mod-ghostNotes'),part);
  f.press('preview-mod-ghostNotes');assert.deepEqual(f.calls.at(-1),['setModifier','ghostNotes',false,part,{source:'native'}]);
});
test('generic Ghost Notes uses native Premium lock and suppresses disabled/busy public actions',t=>{
  const f=fixture(t,{paid:false}),choice={id:'ghostNotes',label:'Ghost Notes',selected:false,locked:true,disabled:false};
  f.view.model.modifiers=[choice];f.screen.update(f.view);const part=f.press('preview-mod-ghostNotes');
  assert.equal(part.locked,true,'normal public locked part, not a protected action');assert.deepEqual(f.calls,[]);
  for(const {busy,...patch} of [{locked:false,disabled:true},{locked:false,disabled:false,busy:true}]){
    f.view.model={...f.view.model,busy:busy===true,modifiers:[{...choice,...patch}]};f.screen.update(f.view);
    f.press('preview-mod-ghostNotes');assert.deepEqual(f.calls,[]);
  }
});
test('webcam lanes and paid locks cannot call Root through public target',t=>{
  const f=fixture(t,{paid:false});f.press('preview-mod-lane');f.press('preview-mod-knees');assert.deepEqual(f.calls,[]);
});
test('busy disables real native CTA; transition to ready preserves target and cannot invoke stale removed body',t=>{
  const f=fixture(t,{busy:true}),cta=f.find('preview-workout-cta');assert.ok(cta.disabled);assert.ok(cta.target.disabled);
  f.press('preview-workout-cta');assert.deepEqual(f.calls,[]);
  f.screen.update({...f.view,model:{...f.view.model,busy:false}});assert.equal(f.find('preview-workout-cta'),cta);assert.equal(cta.target.disabled,false);
  f.press('preview-workout-cta');assert.equal(f.calls.length,1);
  f.screen.remove();cta.onSelect(cta,{});assert.equal(f.calls.length,1);
});
test('an enabled Workout with converting songs keeps its hover and still starts',t=>{
  const f=fixture(t),cta=f.find('preview-workout-cta'),reason='Start workout - some songs are still converting and may take a few minutes';
  f.screen.update({...f.view,model:{...f.view.model,start:{label:'Workout',enabled:true,reason}}});
  assert.equal(f.find('preview-workout-cta'),cta);assert.equal(cta.disabled,false);assert.equal(cta.target.disabled,false);
  assert.notEqual(cta.selectionDisabled,true);assert.notEqual(cta.greyed,true);
  f.press('preview-workout-cta');assert.equal(f.calls.length,1);
});
test('a held Workout stays hoverable with its reason but cannot start',t=>{
  const f=fixture(t),cta=f.find('preview-workout-cta'),reason='This workout uses Premium features.';
  f.screen.update({...f.view,model:{...f.view.model,start:{label:'Workout',enabled:false,reason},message:reason}});
  assert.equal(f.find('preview-workout-cta'),cta);assert.equal(cta.disabled,false);assert.equal(cta.target.disabled,false);
  assert.equal(cta.selectionDisabled,true);assert.equal(cta.greyed,true);
  f.press('preview-workout-cta');assert.deepEqual(f.calls,[]);
  f.screen.update(f.view);assert.equal(cta.selectionDisabled,false);f.press('preview-workout-cta');assert.equal(f.calls.length,1);
});
test('unsupported public actions stay native disabled rather than pretending to succeed',t=>{
  const f=fixture(t,{actions:{setDifficulty:undefined,play:undefined}});
  assert.ok(f.find('preview-difficulty').target.disabled);assert.ok(f.find('preview-workout-cta').target.disabled);
  f.press('preview-difficulty');
  assert.equal(f.find('aerobeat-1'),undefined,'disabled combined chooser cannot open');
  assert.deepEqual(f.calls,[]);
});
