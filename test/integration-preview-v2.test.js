// @ts-check
// Source-only actual public Preview/Root intents. No built or visual acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bindMenuTheme, menuMetrics, menuLayout } from '@aerobeat/web-ui/menu-kit';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';
import { renderPreviewV2 } from '../src/integration/preview-v2.js';
bindMenuTheme(primitives);
function vector(x=0,y=0,z=0){return{x,y,z,clone(){return vector(this.x,this.y,this.z);},sub(){return this;},copy(v){Object.assign(this,v);return this;},set(x,y,z){Object.assign(this,{x,y,z});}};}
function fixture(t,{busy=false,paid=true,xr=false,actions:patch={}}={}){
  const old=[globalThis.document,globalThis.innerWidth,globalThis.innerHeight];
  globalThis.document={createElement:()=>({getContext:()=>({save(){},restore(){},measureText:s=>({width:String(s).length*7,actualBoundingBoxAscent:20})})})};globalThis.innerWidth=1600;globalThis.innerHeight=1000;
  const items=new Set(),updates=new Set(),calls=[];let serial=0;
  const menu={xr:{active:xr},hands:{targets:[]},context:{worldAt:(x,y)=>vector(x,y)},app:{on(e,f){updates.add(f);},off(e,f){updates.delete(f);}},addTarget(name,root,handlers){const target={name,...handlers};this.hands.targets.push(target);return target;}};
  const kit={menu,items,metrics:menuMetrics(menu),layout:menuLayout(menu),add(spec){const p={...spec,id:`${spec.name}#${serial++}`,alive:true,show:1,want:1,mats:[],base:vector(spec.x,spec.y),root:{setPosition(){},setLocalScale(){}},redraw(){},set(patch){Object.assign(this,patch);}};if(spec.onSelect)p.target=menu.addTarget(p.id,p.root,{onSelect:spec.onSelect});items.add(p);return p;},remove(p){p.alive=false;items.delete(p);},reveal(){},onDispose(){}};
  const model={playlist:{id:'actual',name:'Actual playlist',summary:'',artwork:null,saved:null,unavailableSkippedCount:0,songs:[]},
    modes:[{id:'flow',label:'Flow',selected:true,locked:false,disabled:false},{id:'boxing',label:'Boxing',selected:false,locked:!paid,disabled:false}],mode:'flow',
    modifiers:[{id:'oneHanded',kind:'one-handed',label:'One-handed',hand:'off',selected:false,locked:false,disabled:false},
      {id:'lane',kind:'lane-changes',label:'Lane Changes',lane:'off',selected:false,locked:!paid,disabled:false,options:[{value:'off',disabled:false},{value:'90',disabled:!xr||!paid},{value:'360',disabled:!xr||!paid}]},
      {id:'knees',kind:'knee-strikes',label:'Knees',selected:false,locked:!paid,disabled:false},
      {id:'noObstacles',kind:'obstacles',label:'No obstacles',selected:false,locked:!paid,disabled:false}],
    settings:{difficulty:'auto',charts:'aerobeat',chartsLocked:true},theme:{enabled:true,locked:!paid,name:'Actual theme',artwork:null,disabled:false},
    progress:{kind:'scores',last:null,best:null},start:{label:'Workout',enabled:true,reason:null},busy,message:null};
  const view={signedIn:paid,paid,model};
  const actions={...Object.fromEntries(['play','selectMode','setLane','setModifier','setKnees','setDifficulty','setUseTheme'].map(k=>[k,(...args)=>calls.push([k,...args])])),...patch};
  const screen=renderPreviewV2(kit,view,actions),find=name=>[...items].find(p=>p.name===name);
  t.after(()=>{screen.remove();[globalThis.document,globalThis.innerWidth,globalThis.innerHeight]=old;});
  return{kit,screen,view,calls,find,press(name){const p=find(name);assert.ok(p,name);p.onSelect(p,{source:'native'});return p;}};
}
test('public Preview receives authoritative facts; no guessed fallback model',()=>{
  assert.throws(()=>renderPreviewV2({menu:{xr:{active:false}},add(){},remove(){}},{},{}), /authoritative public PreviewModel from Root/);
});
test('public mode/difficulty/theme/Workout forward exact Root intents and native arguments',t=>{
  const f=fixture(t),part=f.press('preview-mode-boxing');
  assert.deepEqual(f.calls.at(-1),['selectMode','boxing',part,{source:'native'}]);
  f.press('preview-difficulty');assert.equal(f.calls.at(-1)[1],1);
  f.press('preview-theme');assert.equal(f.calls.at(-1)[1],false);
  f.press('preview-workout-cta');assert.equal(f.calls.at(-1)[0],'play');
});
test('public hand and lane semantics keep exact typed values and authoritative native guards',t=>{
  const f=fixture(t,{xr:true});f.press('preview-mod-oneHanded');assert.deepEqual(f.calls.at(-1).slice(0,3),['setModifier','oneHanded','left']);
  f.press('preview-mod-lane');assert.deepEqual(f.calls.at(-1).slice(0,2),['setLane','90']);
});
test('noObstacles exact Root flag toggles from the supplied model, not display copy',t=>{
  const f=fixture(t);f.press('preview-mod-noObstacles');assert.deepEqual(f.calls.at(-1).slice(0,3),['setModifier','noObstacles',true]);
  f.screen.update({...f.view,model:{...f.view.model,modifiers:f.view.model.modifiers.map(c=>c.id==='noObstacles'?{...c,selected:true}:c)}});
  f.press('preview-mod-noObstacles');assert.deepEqual(f.calls.at(-1).slice(0,3),['setModifier','noObstacles',false]);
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
test('unsupported public actions stay native disabled rather than pretending to succeed',t=>{
  const f=fixture(t,{actions:{setDifficulty:undefined,play:undefined}});
  assert.ok(f.find('preview-difficulty').target.disabled);assert.ok(f.find('preview-workout-cta').target.disabled);
  assert.ok(f.find('preview-charts').target.disabled);
});
