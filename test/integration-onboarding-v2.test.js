// @ts-check
// Source-only public presenter/adaptor checks. No browser/native calibration acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setupInputModel} from '@aerobeat/web-ui/screens';
import {bindMenuTheme,menuMetrics,menuLayout} from '@aerobeat/web-ui/menu-kit';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';
import {ONBOARDING_V2_ROUTES,renderOnboardingV2} from '../src/integration/onboarding-v2.js';
bindMenuTheme(primitives);
import * as pc from 'playcanvas';
// World-keyboard pose inputs (gtj6w.1): real head, heading and design projection.
const worldCtx=()=>({headPosition:new pc.Vec3(0,1.6,0),camera:{forward:new pc.Vec3(0,0,-1)},pxAt:d=>2*d*Math.tan(Math.PI/9)/1000});
const defaults={setup:{signedIn:false},'setup-webcam':{step:'permission',busy:false,continueEnabled:false},
  'setup-vr':{xrActive:false,busy:false},birthday:{month:12,day:5,year:2000,invalidDate:false},
  handle:{names:['HostOne#0123','HostTwo#2345','HostThree#4567']},rights:{checked:false}};
function vector(x=0,y=0,z=0){return {x,y,z,clone(){return vector(this.x,this.y,this.z);},sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this;},set(x,y,z){Object.assign(this,{x,y,z});}};}
function fixture(route,patch={},viewport={width:1600,height:1000}){
  const previous=[globalThis.document,globalThis.innerWidth,globalThis.innerHeight];
  globalThis.document={createElement:()=>({getContext:()=>({save(){},restore(){},measureText:s=>({width:String(s).length*6,actualBoundingBoxAscent:20})})})};
  globalThis.innerWidth=viewport.width;globalThis.innerHeight=viewport.height;
  const items=new Set(),ticks=new Set(),calls=[],removed=[];let serial=0;
  const handListeners=new Set();
  const menu={xr:{active:viewport.xr===true},hands:{targets:[],onState(fn){handListeners.add(fn);return()=>handListeners.delete(fn);}},context:{worldAt:(x,y)=>vector(x,y)},app:{on(_e,fn){ticks.add(fn);},off(_e,fn){ticks.delete(fn);}},
    addTarget(name,_root,handlers){const target={name,...handlers};this.hands.targets.push(target);return target;}};
  const kit={menu,items,pc,ctx:worldCtx(),get metrics(){return menuMetrics(menu);},get layout(){return menuLayout(menu);},add(spec){
    const p={...spec,id:`${spec.name}#${serial++}`,alive:true,show:1,want:1,mats:[],glassMats:[],base:vector(spec.x,spec.y),root:{enabled:true,setPosition(){},setRotation(){}},inner:{setLocalEulerAngles(){}},
      syncTargetDisabled(){if(this.target){this.target.disabled=Boolean(this.disabled||this.hidden||this.removing||!this.alive);if(this.target.disabled){this.target.hover=false;this.target.arm=0;}}},
      redraw(){},set(next){Object.assign(this,next);if(Object.hasOwn(next,'disabled'))this.syncTargetDisabled();this.redraw();}};
    if(spec.onSelect)p.target=menu.addTarget(p.id,p.root,{onSelect:spec.onSelect});items.add(p);return p;
  },remove(p){p.alive=false;items.delete(p);removed.push(p);},reveal(){},onDispose(){}};
  const view=Object.freeze({...defaults[route],...patch});
  const actions=Object.fromEntries(['selectInput','selectHand','signIn','switchAccount','allowCamera','retry','back','continue','enterVr','recalibrate','action','cancel','change','pick','more','toggle','save'].map(id=>[id,(...args)=>calls.push([id,...args])]));
  const screen=renderOnboardingV2(kit,route,view,actions);screen.reveal({delay:0});
  const find=name=>[...items].find(p=>p.name===name);
  return {screen,view,actions,kit,menu,items,calls,ticks,removed,find,consume(id){for(const fn of [...handListeners])fn({consumed:id?{name:id}:null});},press(name){const p=find(name);assert.ok(p,`${name} exists`);p.onSelect?.(p,'click');},scroll(prefix,target){const prior=globalThis.performance;let now=prior.now();globalThis.performance={now:()=>now};try{for(let i=0;i<12;i++){if(!find(target)?.disabled)break;const p=find(`${prefix}-down`);if(!p||p.disabled)break;p.onSelect(p,'click');for(let j=1;j<=20;j++){now+=50;for(const fn of ticks)fn();}}}finally{globalThis.performance=prior;}},
    cleanup(){screen.remove();[globalThis.document,globalThis.innerWidth,globalThis.innerHeight]=previous;}};
}
test('signup actions fill the phone footer without changing desktop or VR',()=>{
  for(const viewport of [{width:412,height:810},{width:568,height:320},{width:1600,height:1000},{width:1600,height:1000,xr:true}]){
    for(const [route,patch,names] of [['birthday',{},['age-save']],['birthday',{under13Notice:true},['age-guest-continue']],
      ['birthday',{confirming:true},['age-change','age-yes']],['handle',{},['back','handle-confirm']],['rights',{},['back','rights-continue']]]){
      const f=fixture(route,patch,viewport);
      try{
        const bar=f.find('ob-nav'),buttons=names.map(f.find);
        // Landscape phones use the desktop footer (g3w1d).
        if(viewport.width>viewport.height){
          assert.equal(bar.w,viewport.xr?1140:760);
          for(const b of buttons)assert.equal(b.w,viewport.xr?340:220);
          continue;
        }
        assert.equal(buttons[0].x-buttons[0].w/2,bar.x-bar.w/2+24);
        assert.equal(buttons.at(-1).x+buttons.at(-1).w/2,bar.x+bar.w/2-24);
        if(buttons.length===2){const [a,b]=buttons;assert.equal(a.w,b.w);assert.equal(b.x-a.x-a.w,16);}
      }finally{f.cleanup();}
    }
  }
});
for(const [width,height,visible] of [[320,568,352],[412,810,502]])test(`Handle fits above keyboard and restores at ${width}`,t=>{
  const prior=globalThis.visualViewport,vv=Object.assign(new EventTarget(),{width,height,offsetTop:0});
  globalThis.visualViewport=vv;
  t.after(()=>{if(prior===undefined)delete globalThis.visualViewport;else globalThis.visualViewport=prior;});
  const f=fixture('handle',{accountCreation:true},vv);t.after(()=>f.cleanup());
  const rows=()=>['handle-field','suggest-0','suggest-1','suggest-2'].map(f.find);
  const geometry=()=>[f.find('ob-panel'),...rows(),f.find('ob-nav')].map(p=>[p.y,p.h]);
  const before=geometry();vv.height=visible;vv.dispatchEvent(new Event('resize'));
  const panel=f.find('ob-panel'),bar=f.find('ob-nav');
  let bottom=panel.y-panel.h/2;
  for(const p of rows()){
    assert.ok(!p.hidden&&p.h>=56&&p.y-p.h/2>=bottom,p.name);
    bottom=p.y+p.h/2;
    assert.ok(bottom<=bar.y-bar.h/2,`${p.name} crosses footer at ${width}`);
  }
  assert.ok(bottom<=panel.y+panel.h/2&&panel.y+panel.h/2<=bar.y-bar.h/2);
  vv.height=height;vv.dispatchEvent(new Event('resize'));assert.deepEqual(geometry(),before);
});
test('signup footer follows keyboard and rotation without a model update',t=>{
  const vv=Object.assign(new EventTarget(),{width:412,height:810,offsetTop:0});
  const prior=globalThis.visualViewport;globalThis.visualViewport=vv;
  t.after(()=>{if(prior===undefined)delete globalThis.visualViewport;else globalThis.visualViewport=prior;});
  const f=fixture('rights',{},vv);t.after(()=>f.cleanup());
  const original=f.find('ob-nav');vv.height=440;vv.dispatchEvent(new Event('resize'));
  const bar=f.find('ob-nav');assert.ok(bar.y+bar.h/2<=500+(440-405)*648/412);
  assert.equal(f.find('rights-continue').y,bar.y);disabled(f,'rights-continue',true);
  globalThis.innerWidth=vv.width=568;globalThis.innerHeight=vv.height=320;vv.dispatchEvent(new Event('resize'));
  assert.equal(f.find('ob-nav').y,f.kit.layout.footerY);assert.equal(original.alive,false);
});
function text(f,name){const result=[],noop=()=>{},g=new Proxy({measureText:s=>({width:String(s).length*6,actualBoundingBoxAscent:20}),fillText:s=>result.push(String(s)),createLinearGradient:()=>({addColorStop(){}})},
  {get:(o,k)=>k in o?o[k]:noop});const old=globalThis.Path2D;globalThis.Path2D??=class{};
  try{for(const p of name?[f.find(name)]:f.items)p?.draw?.(g,p.w,p.h??p.w,p);}finally{globalThis.Path2D=old;}return result.join('\n');}
for(const viewport of [{width:390,height:844},{width:1440,height:720},{width:1440,height:720,xr:true}])test(`calibration headings paint centered at ${viewport.width}x${viewport.height}${viewport.xr?' XR':''}`,()=>{
  for(const [route,patch,title] of [
    ['setup-webcam',{step:'framing',autoReturn:true},'Calibrate'],
    ['setup-webcam',{step:'tracking',autoReturn:true},'Webcam setup'],
    ['setup-vr',{xrActive:true,autoReturn:true},'Calibrate']
  ]){
    const f=fixture(route,patch,viewport);
    try{
      const header=f.find('calibration-header'),painted=[],noop=()=>{};
      assert.ok(header,'shared calibration header exists');
      const g=new Proxy({measureText:s=>({width:String(s).length*6,actualBoundingBoxAscent:20}),createLinearGradient:()=>({addColorStop(){}}),
        fillText(s,x){painted.push({text:String(s),x,align:this.textAlign});}},
        {get:(o,k)=>k in o?o[k]:noop});
      header.draw(g,header.w,header.h,header);
      const ink=painted.find(p=>p.text===title);
      assert.ok(ink,`${title} is actually painted`);
      assert.equal(ink.align,'center',`${title} uses centered text alignment`);
      assert.equal(ink.x,header.w/2,`${title} is at the header midpoint`);
    }finally{f.cleanup();}
  }
});
function disabled(f,name,value){const p=f.find(name);assert.ok(p,name);assert.equal(Boolean(p.disabled),value,name);if(p.target)assert.equal(Boolean(p.target.disabled),value,`${name} target`);}

for(const route of ['setup-vr','setup-webcam'])test(`${route} automatic ceremony omits navigation only during measurement`,t=>{
  const f=fixture(route,{autoReturn:true});t.after(()=>f.cleanup());
  assert.ok(f.find('back'));
  const measuring={...f.view,xrActive:true,step:'framing'};
  f.screen.update(measuring);
  for(const name of ['back','camera-continue','enter-vr','calibration-redo'])assert.equal(f.find(name),undefined,name);
  assert.ok(f.screen.parts.length);
  f.screen.update({...measuring,autoReturn:false});
  assert.ok(f.find('back'));assert.ok(f.find(route==='setup-vr'?'enter-vr':'camera-continue'));
});
for(const viewport of [{width:1600,height:1000},{width:412,height:810},{width:850,height:390}])test(`stalled automatic webcam calibration offers Back without unlocking Continue at ${viewport.width}x${viewport.height}`,t=>{
  let now=0;t.mock.method(performance,'now',()=>now);
  // The host stays busy for the whole native measurement it is waiting on.
  const f=fixture('setup-webcam',{step:'framing',autoReturn:true,busy:true,status:'Hold a T-pose to calibrate.'},viewport);t.after(()=>f.cleanup());
  const none=()=>{assert.equal(f.find('back'),undefined);assert.equal(f.find('camera-continue'),undefined);};
  now=19999;f.screen.update(f.view);none();
  now=20000;f.screen.update(f.view);
  // Back sits on the common bottom-nav panel, as wide as the camera centre panel.
  const nav=f.find('ob-nav'),panel=f.find('calibration-panel'),back=f.find('back');
  assert.ok(nav&&panel&&back);assert.equal(nav.w,panel.w);assert.equal(nav.x,panel.x);assert.equal(nav.y,back.y);
  assert.ok(back.x-back.w/2>=nav.x-nav.w/2);
  const choices=handChoices(f,null);
  if(viewport.width===412){
    assert.ok(choices[0].w>=160,'Two Handed needs its full label alongside Back');
    assert.ok(choices.slice(1).every(p=>p.w>=82),'single arm labels fit beside Back');
  }
  for(const choice of choices){disabled(f,choice.name,false);assert.ok(choice.x-choice.w/2>=nav.x-nav.w/2&&choice.x+choice.w/2<=nav.x+nav.w/2,'hand choice stays inside footer');
    assert.ok(Math.abs(choice.x-back.x)>=(choice.w+back.w)/2||Math.abs(choice.y-back.y)>=(choice.h+back.h)/2,'Back and hand choice must not overlap');}
  f.press('ob-hand-left');assert.deepEqual(f.calls,[['selectHand','left']]);
  f.screen.update({...f.view,activeHand:'left'});handChoices(f,'left');
  f.press('back');assert.deepEqual(f.calls,[['selectHand','left'],['back']]);
  assert.equal(f.find('camera-continue'),undefined);assert.match(text(f,'calibration-status').replace(/\s+/g,' '),/left arm sideways\. We can't see you yet/);
  f.screen.update({...f.view,progress:.4});none();
  now+=1000;f.screen.update(f.view);none();
  now+=20000;f.screen.update(f.view);assert.ok(f.find('back'));assert.ok(f.find('ob-nav'));
  f.screen.update({...f.view,saving:true});none();
  f.screen.update({...f.view,saving:false,busy:false,continueEnabled:true,status:'Calibration complete.'});
  none();assert.match(text(f,'calibration-status'),/Calibration complete/);
});
function handChoices(f,hand){
  const choices=['two','left','right'].map(key=>f.find(`ob-hand-${key}`));
  assert.ok(choices.every(Boolean),'all three hand options exist');
  assert.deepEqual(choices.map(p=>p.obLabel),['Two Handed','Left','Right']);
  assert.deepEqual(choices.map(p=>p.hoverText),['Calibrate with both arms out','Calibrate with only your left arm','Calibrate with only your right arm']);
  assert.deepEqual(choices.filter(p=>p.obSelected).map(p=>p.name),[`ob-hand-${hand??'two'}`],'exactly acknowledged option selected');
  for(let i=1;i<choices.length;i++){const a=choices[i-1],b=choices[i];assert.ok(a.x+a.w/2<=b.x-b.w/2,'hand segments do not overlap');}
  return choices;
}
for(const route of ['setup-webcam','setup-vr'])for(const viewport of [{width:1600,height:1000},{width:412,height:810},{width:850,height:390},{width:1600,height:1000,xr:true}])test(`${route} direct calibration options acknowledge selection at ${viewport.width}x${viewport.height}${viewport.xr?' XR':''}`,t=>{
  const f=fixture(route,{autoReturn:true,xrActive:true,step:'framing',activeHand:null},viewport);t.after(()=>f.cleanup());
  const choices=handChoices(f,null),nav=f.find('ob-nav');
  for(const choice of choices){assert.ok(choice.x-choice.w/2>=nav.x-nav.w/2&&choice.x+choice.w/2<=nav.x+nav.w/2);}
  for(const key of ['back','camera-continue','enter-vr','calibration-redo'])assert.equal(f.find(key),undefined);
  f.press('ob-hand-right');assert.deepEqual(f.calls,[['selectHand','right']]);handChoices(f,null);
  f.screen.update({...f.view,activeHand:'right'});handChoices(f,'right');
  f.press('ob-hand-left');assert.deepEqual(f.calls.at(-1),['selectHand','left']);handChoices(f,'right');
  f.screen.update({...f.view,activeHand:'left'});handChoices(f,'left');assert.equal(text(f,'calibration-header').trim(),'Calibrate');
  assert.match(text(f,'calibration-status').replace(/\s+/g,' '),/left arm/);
  f.press('ob-hand-two');assert.deepEqual(f.calls.at(-1),['selectHand',null]);handChoices(f,'left');
  f.screen.update({...f.view,activeHand:null,busy:true});handChoices(f,null);
  for(const key of ['two','left','right'])disabled(f,`ob-hand-${key}`,false);
  f.press('ob-hand-right');assert.equal(f.calls.length,4,'native measurement waiting allows direct selection');
  f.screen.update({...f.view,saving:true});
  for(const key of ['two','left','right']){disabled(f,`ob-hand-${key}`,true);f.press(`ob-hand-${key}`);}
  assert.equal(f.calls.length,4,'saving locks every option');
  f.screen.update({...f.view,continueEnabled:true});
  for(const key of ['two','left','right'])assert.equal(f.find(`ob-hand-${key}`),undefined,'completion removes hand options');
  assert.equal(f.calls.length,4,'completion cannot dispatch a hand change');
});
test('shared chooser omits AR unless the Game host supplies AR access',()=>{
  const available=['webcam','vr','mouse'];
  assert.deepEqual(setupInputModel({available,busy:false}).choices.map(c=>c.id),available);
});
test('Game offers AR to guests and free athletes with the VR page lock',t=>{
  const f=fixture('setup');t.after(()=>f.cleanup());f.press('setup-show-all');
  disabled(f,'setup-ar',false);assert.doesNotMatch(text(f,'setup-ar'),/Pro only/);
  f.press('setup-ar');assert.deepEqual(f.calls.splice(0),[['selectInput','ar']]);
  f.screen.update({...f.view,signedIn:true,paid:false});disabled(f,'setup-ar',false);
  f.screen.update({...f.view,paid:false,lockedInput:'webcam'});disabled(f,'setup-ar',true);
  f.screen.update({...f.view,paid:false,lockedInput:'vr'});disabled(f,'setup-ar',false);
  f.press('setup-ar');assert.deepEqual(f.calls,[['selectInput','ar']]);
});
test('a computer starts with Webcam and Mouse, gains VR when XR reports it, and can show every mode',t=>{
  const f=fixture('setup');t.after(()=>f.cleanup());
  const shown=()=>['webcam','vr','ar','mouse'].filter(id=>f.find(`setup-${id}`));
  assert.deepEqual(shown(),['webcam','mouse']);
  f.menu.xr.available=true;f.screen.update();assert.deepEqual(shown(),['webcam','vr','mouse']);
  f.menu.xr.available=false;f.screen.update({...f.view,lockedInput:'vr'});assert.ok(shown().includes('vr'),'the mode in use stays');
  f.screen.update(f.view);assert.match(text(f,'setup-show-all'),/Show all options/);
  f.press('setup-show-all');assert.deepEqual(shown(),['webcam','vr','ar','mouse']);
  assert.equal(f.find('setup-show-all'),undefined);f.screen.update(f.view);assert.equal(shown().length,4,'stays open');
  f.press('setup-vr');assert.deepEqual(f.calls,[['selectInput','vr']]);
});
test('a phone that reports Cardboard VR still starts without VR or AR; Show all options reveals both',async t=>{
  const {arDevice}=await import('../src/integration/ar-device.js'),kind=arDevice.kind;t.after(()=>{arDevice.kind=kind;});
  arDevice.kind=()=>'handheld';
  const f=fixture('setup',{},{width:412,height:915});t.after(()=>f.cleanup());f.menu.xr.available=true;f.screen.update();
  for(const id of ['vr','ar'])assert.equal(f.find(`setup-${id}`),undefined,id);
  assert.match(text(f,'setup-mouse'),/Touch/);
  f.press('setup-show-all');for(const id of ['vr','ar'])assert.ok(f.find(`setup-${id}`),id);
});
for(const [name,width,height] of [['computer',1600,1000],['phone',412,915],['small phone',360,640],['tablet',820,1180]])
  test(`every default choice and Show all options fit without scrolling: ${name}`,t=>{
    const f=fixture('setup',{},{width,height});t.after(()=>f.cleanup());
    assert.equal(f.find('setup-down'),undefined);disabled(f,'setup-show-all',false);disabled(f,'setup-mouse',false);
  });
test('Mouse selects input directly without a separate warning route',()=>{
  const setup=fixture('setup');
  try {
    setup.press('setup-mouse');assert.deepEqual(setup.calls,[['selectInput','mouse']]);
    assert.equal(ONBOARDING_V2_ROUTES.includes('setup-mouse'),false);
  } finally {setup.cleanup();}
});
test('six actual routes use public bodies, no duplicate drawing or service ownership',()=>{
  assert.deepEqual(ONBOARDING_V2_ROUTES,Object.keys(defaults));assert.ok(Object.isFrozen(ONBOARDING_V2_ROUTES));
  const source=readFileSync(new URL('../src/integration/onboarding-v2.js',import.meta.url),'utf8');
  assert.doesNotMatch(source,/\bdraw\s*\(|\bfetch\s*\(|getUserMedia|localStorage|setInterval|calibrationPanel/);
  for(const route of ONBOARDING_V2_ROUTES){const f=fixture(route);try{assert.ok(f.screen.parts.length);assert.deepEqual(f.calls,[]);}finally{f.cleanup();}}
});
test('Setup always omits preshell account and ceremony; actual synchronous input intents retain busy guard',t=>{
  const f=fixture('setup',{firstRun:true,signedIn:true,handle:'Actual#1234'});t.after(()=>f.cleanup());f.menu.xr.available=true;f.screen.update();
  assert.equal(f.find('setup-account'),undefined);assert.equal(f.find('setup-signin'),undefined);assert.equal(f.find('ob-tracker'),undefined);
  f.press('setup-webcam');f.press('setup-vr');assert.deepEqual(f.calls,[['selectInput','webcam'],['selectInput','vr']]);
  f.screen.update({...f.view,busy:true});disabled(f,'setup-webcam',true);f.press('setup-webcam');assert.equal(f.calls.length,2);
});
test('entered-page mode lock uses the existing per-choice disabled/detail contract; refreshed remembered choice stays changeable',t=>{
  const f=fixture('setup',{input:'webcam',lockedInput:'webcam'});t.after(()=>f.cleanup());f.press('setup-show-all');
  disabled(f,'setup-webcam',false);disabled(f,'setup-vr',true);
  assert.match(text(f).replace(/\s+/g,' '),/Refresh this page to change input mode/);
  f.press('setup-vr');assert.deepEqual(f.calls,[]);f.press('setup-webcam');assert.deepEqual(f.calls,[['selectInput','webcam']]);
  f.screen.update({...f.view,lockedInput:null});disabled(f,'setup-vr',false);f.press('setup-vr');assert.deepEqual(f.calls.at(-1),['selectInput','vr']);
});
test('ceremony requires explicit real accountCreation, never guest input/calibration firstRun',()=>{
  for(const route of ONBOARDING_V2_ROUTES){const f=fixture(route,{firstRun:true});try{assert.equal(f.find('ob-tracker'),undefined);}finally{f.cleanup();}}
  const f=fixture('handle',{accountCreation:true});try{assert.ok(f.find('ob-tracker'));assert.equal(f.find('ob-step-input'),undefined);assert.equal(f.find('ob-step-calibrate'),undefined);}finally{f.cleanup();}
});
test('public camera permission, failure retry and native Continue gates stay independent',t=>{
  const f=fixture('setup-webcam');t.after(()=>f.cleanup());f.press('setup-camera-action');assert.deepEqual(f.calls,[['allowCamera']]);
  assert.match(text(f).replace(/\s+/g,' '),/Video stays on this device\. Nothing is recorded\./);
  f.screen.update({...f.view,step:'blocked',error:'Native camera failure'});
  assert.doesNotMatch(text(f).replace(/\s+/g,' '),/Video stays|Nothing is recorded/);
  assert.doesNotMatch(text(f),/Native camera failure/);assert.match(text(f),/Camera is blocked/);
  f.press('ob-next');assert.deepEqual(f.calls.at(-1),['retry']);
  f.screen.update({...f.view,step:'framing',progress:.37,continueEnabled:false});assert.equal(f.find('tpose-ring').progress,.37);disabled(f,'camera-continue',true);f.press('camera-continue');assert.equal(f.calls.length,2);
  f.screen.update({...f.view,step:'framing',returning:true,status:'Waiting for saved calibration',busy:true});assert.equal(f.find('tpose-ring'),undefined);assert.match(text(f),/Waiting for saved calibration/);f.press('back');assert.deepEqual(f.calls.at(-1),['back']);
});
for(const [route,patch,title,reason] of [
  ['setup-webcam',{step:'blocked'},'Webcam setup','Camera is blocked'],
  ['setup-webcam',{step:'framing',returning:true,error:'Camera unavailable'},'Webcam setup','Camera unavailable'],
  ['setup-webcam',{step:'tracking',error:"Tracking couldn't load"},'Webcam setup',"Tracking couldn't load"],
  ['setup-vr',{error:"Couldn't start VR"},'VR setup',"Couldn't start VR"],
  ['setup-vr',{xrMode:'ar',xrActive:true,error:"Couldn't start AR"},'AR setup',"Couldn't start AR"]
])test(`persistent calibration error: ${reason}`,t=>{
  const webcam=route==='setup-webcam';
  const f=fixture(route,{...patch,autoReturn:true,status:'Native error',toast:'Native error'},
    webcam?{width:412,height:810}:{width:1600,height:1000,xr:!!patch.xrActive});t.after(()=>f.cleanup());
  const panel=f.find('ob-panel');assert.ok(panel);
  f.screen.update({...f.view,busy:true});assert.equal(f.find('ob-panel'),panel);
  assert.deepEqual([...f.items].map(p=>p.name).sort(),['age-notice-detail','age-notice-headline','ob-back','ob-nav','ob-next','ob-panel']);
  assert.equal(text(f,'age-notice-headline'),title);assert.equal(text(f,'age-notice-detail'),reason);
  assert.match(text(f,'ob-next'),/Retry/);assert.match(text(f,'ob-back'),/Back/);
  disabled(f,'ob-next',true);f.press('ob-next');f.press('ob-back');assert.deepEqual(f.calls,[['back']]);
  f.screen.update(f.view);f.press('ob-next');assert.deepEqual(f.calls.at(-1),[webcam?'retry':'enterVr']);
  f.screen.update(defaults[route]);assert.equal(f.find('age-notice-detail'),undefined);
  assert.ok(f.find(webcam?'setup-camera-action':'enter-vr'));
});
test('unknown calibration progress remains unfilled and readiness is never synthesized',t=>{
  const f=fixture('setup-webcam',{step:'framing'});t.after(()=>f.cleanup());
  assert.equal(f.find('tpose-ring').progress,0);disabled(f,'camera-continue',true);assert.deepEqual(f.calls,[]);
  f.screen.update({...f.view,continueEnabled:true});disabled(f,'camera-continue',false);f.press('camera-continue');assert.deepEqual(f.calls,[['continue']]);
});
test('VR requests original callback, keeps cancellation available while busy',t=>{
  const f=fixture('setup-vr');t.after(()=>f.cleanup());f.press('enter-vr');assert.deepEqual(f.calls,[['enterVr']]);
  f.screen.update({...f.view,xrActive:true,busy:true,status:'Native XR failure'});assert.match(text(f),/Native XR failure/);disabled(f,'enter-vr',true);f.press('enter-vr');f.press('back');assert.deepEqual(f.calls,[['enterVr'],['back']]);
});
for(const returning of [false,true])test(`active ${returning?'returning':'initial'} VR omits redo and gates explicit Continue on current native readiness`,t=>{
  const f=fixture('setup-vr',{xrActive:true,returning,continueEnabled:false,status:'Waiting for native calibration'});t.after(()=>f.cleanup());
  assert.equal(f.find('calibration-redo'),undefined);assert.match(text(f),/Waiting for native calibration/);
  const pending=f.find('enter-vr'),callback=pending.onSelect;
  for(const continueEnabled of [undefined,false,1,'true']){
    f.screen.update({...f.view,continueEnabled});disabled(f,'enter-vr',true);callback(pending,'click');assert.deepEqual(f.calls,[]);
  }
  f.screen.update({...f.view,continueEnabled:true});disabled(f,'enter-vr',false);assert.deepEqual(f.calls,[],'completion alone never advances');
  f.press('enter-vr');assert.deepEqual(f.calls,[['enterVr']],'one explicit press acts immediately');
  for(const state of [{continueEnabled:false},{continueEnabled:true,busy:true},{continueEnabled:true,saving:true}]){
    f.screen.update({...f.view,...state});disabled(f,'enter-vr',true);callback(pending,'click');f.press('enter-vr');assert.equal(f.calls.length,1,'current and saved callbacks obey readiness/lifetime');
  }
  f.screen.update({...f.view,continueEnabled:true});disabled(f,'enter-vr',false);assert.equal(f.calls.length,1);
  assert.equal(f.find('calibration-redo'),undefined);callback(pending,'click');assert.equal(f.calls.length,1,'replaced chrome callback remains inert');
  f.press('enter-vr');assert.deepEqual(f.calls,[['enterVr'],['enterVr']]);
});
test('pending headset restore never substitutes a pose prompt for silence',t=>{
  const f=fixture('setup-vr',{xrActive:true,returning:true,restoring:true,busy:true,status:''});t.after(()=>f.cleanup());
  assert.equal(text(f,'calibration-status').trim(),'');
  f.screen.update({...f.view,status:'Waiting for headset and controller tracking…'});
  assert.equal(text(f,'calibration-status').replace(/\s+/g,' '),'Waiting for headset and controller tracking…');
});
// Diagnosis: returning VR used notice (no ring/instructions); fresh VR mapped saved
// readiness straight to locked, falsely celebrating before a real progress1 capture.
for(const returning of [false,true])test(`active ${returning?'returning':'initial'} VR public body shows real capture progress without gating saved Continue`,t=>{
  const f=fixture('setup-vr',{xrActive:true,returning,continueEnabled:true,progress:0});t.after(()=>f.cleanup());
  const prompt='T-pose and hold the grips on each controller';
  for(const [activeHand,expected] of [['left','Lift your left arm and hold the grip on the controller'],['right','Lift your right arm and hold the grip on your controller'],[null,prompt]]){
    f.screen.update({...f.view,activeHand,status:''});
    assert.equal(text(f,'calibration-status').replace(/\s+/g,' '),expected);
  }
  f.screen.update({...f.view,status:'Calibration complete.'});
  assert.equal(text(f,'calibration-status'),'Calibration complete.');
  const ring=f.find('tpose-ring');assert.ok(ring,'both VR paths use actual public calibration body');
  assert.equal(ring.progress,0);assert.notEqual(ring.done,true,'saved readiness never fakes lock');assert.notEqual(ring.flash,1);
  disabled(f,'enter-vr',false);assert.deepEqual(f.calls,[]);f.press('enter-vr');assert.deepEqual(f.calls,[['enterVr']],'saved Continue does not require ring completion');
  for(const progress of [.25,.75,1,0,.4,1]){
    f.screen.update({...f.view,progress});assert.equal(f.find('tpose-ring'),ring);assert.equal(ring.progress,progress);
    assert.equal(Boolean(ring.done),progress===1,'only genuine completed progress celebrates');
    disabled(f,'enter-vr',false);assert.equal(f.calls.length,1,'progress/lock changes never auto-advance');
  }
  f.screen.update({...f.view,progress:1,continueEnabled:false});assert.equal(ring.done,false);disabled(f,'enter-vr',true);f.press('enter-vr');assert.equal(f.calls.length,1);
  f.screen.update({...f.view,progress:.5,busy:true});assert.equal(ring.progress,.5);assert.equal(ring.done,false);disabled(f,'enter-vr',true);
  assert.equal(text(f,'calibration-status').replace(/\s+/g,' '),prompt);assert.equal(f.calls.length,1);
});
test('setup-webcam restored entry retains explicit Continue and real Recalibrate chrome, no implicit callback',t=>{
  const f=fixture('setup-webcam',{step:'framing',returning:true,continueEnabled:true,status:'Saved calibration ready'});t.after(()=>f.cleanup());
  assert.deepEqual(f.calls,[]);assert.ok(f.find('calibration-redo'));f.press('calibration-redo');assert.deepEqual(f.calls,[['recalibrate']]);
  f.screen.update({...f.view,busy:true});disabled(f,'calibration-redo',true);f.press('calibration-redo');assert.equal(f.calls.length,1);
  f.screen.update({...f.view,returning:false});assert.equal(f.find('calibration-redo'),undefined);
});
test('restored confirmation/redo chrome updates from tracking and remains non-overlapping on narrow viewports',()=>{
  for(const viewport of [{width:1600,height:1000},{width:375,height:812}]){
    const f=fixture('setup-webcam',{step:'tracking',returning:false},viewport);
    try{
      assert.equal(f.find('calibration-redo'),undefined);f.screen.update({...f.view,step:'framing',returning:true,continueEnabled:true});
      const parts=['back','calibration-redo','camera-continue'].map(name=>{const p=f.find(name);assert.ok(p,name);return p;}).sort((a,b)=>a.x-b.x);
      for(let i=1;i<parts.length;i++)assert.ok(parts[i].x-parts[i].w/2>=parts[i-1].x+parts[i-1].w/2+8,'actual shared chrome target rectangles must not overlap');
    }finally{f.cleanup();}
  }
});
test('Edit birthday keeps Save in the picker without a Cancel footer',t=>{
  const f=fixture('birthday',{editing:true});t.after(()=>f.cleanup());
  assert.equal(f.find('ob-nav'),undefined);assert.equal(f.find('age-cancel'),undefined);
  f.press('age-save');assert.deepEqual(f.calls,[['action','save']]);
});
test('signup has one Confirm; account edits retain confirmation and date guards',t=>{
  const f=fixture('birthday');t.after(()=>f.cleanup());
  for(const [name,id] of [['month-prev','month-down'],['month-next','month'],['year-prev','year-down'],['year-next','year-up'],['day-prev','day-down'],['day-next','day-up'],['year-dec','year-down-10'],['year-inc','year-up-10'],['age-save','save']]){
    f.press(name);assert.deepEqual(f.calls.at(-1),['action',id]);}
  assert.equal(f.find('age-cancel'),undefined);assert.equal(f.find('age-yes'),undefined);assert.match(text(f,'age-save'),/Confirm/);
  f.screen.update({...f.view,editing:true,confirming:true});assert.match(text(f),/December 5, 2000/);f.press('age-change');f.press('age-yes');f.press('age-cancel');assert.deepEqual(f.calls.slice(-3),[['action','edit'],['action','confirm'],['cancel']]);
  for(const confirming of [false,true]){f.screen.update({...f.view,confirming,invalidDate:true,saving:true});const name=confirming?'age-yes':'age-save';disabled(f,name,true);const n=f.calls.length;f.press(name);assert.equal(f.calls.length,n);}
  f.screen.update({...f.view,day:null});assert.match(text(f,'day'),/Day/);disabled(f,'day-next',false);f.press('day-next');assert.deepEqual(f.calls.at(-1),['action','day-up']);
});
test('under-13 actual notice only continues through existing guest/cancel intent',t=>{
  const f=fixture('birthday',{under13Notice:true});t.after(()=>f.cleanup());assert.match(text(f),/13 or older/);assert.equal(f.find('month'),undefined);f.press('age-guest-continue');assert.deepEqual(f.calls,[['cancel']]);
});
test('VR signup and edit use the Quest-style keyboard; flat uses the native name input (gtj6w)',()=>{
  for(const [xr,editing] of [[true,false],[false,false],[true,true]]){
    const h=fixture('handle',{draft:'Sky',editing},{width:1600,height:1000,xr});
    try{
      const input=Object.assign(new EventTarget(),{style:{},setAttribute(){},focus(){this.focused=true;},remove(){this.removed=true;}});
      const create=document.createElement;
      document.createElement=tag=>tag==='input'?input:create(tag);
      document.body={appendChild(){}};
      h.press('handle-field');
      if(!xr){
        assert.equal(input.focused,true);assert.equal(input.maxLength,16);assert.equal(input.type,'text');
        assert.equal(h.find('key-q'),undefined);assert.deepEqual(h.calls,[['change','Sky',false]]);continue;
      }
      assert.ok(!input.focused,'XR never focuses a DOM input');assert.equal(h.find('keyboard-slab').text,'Sky');
      const field=h.find('handle-field'),slab=h.find('keyboard-slab');
      assert.ok(slab.y-slab.h/2>=field.y+field.h/2,'The keyboard sits below the handle field');
      h.press('key-symbols');h.press('key-shift');h.press('key-q');
      assert.deepEqual(h.calls.at(-1),['change','Sky_1',true],'Handle keeps a literal underscore');
      h.press('key-enter');
      assert.deepEqual(h.calls.at(-1),['change','Sky_1',false]);assert.equal(h.find('keyboard-slab'),undefined);
    }finally{h.cleanup();}
  }
});

test('VR Handle: a picked suggestion or Confirm wins over the keyboard hiding on that same press (gtj6w F1/F3)',()=>{
  const h=fixture('handle',{draft:'Sky'},{width:1600,height:1000,xr:true});
  // Like the host: change/pick repaint the body with the new draft/typing state.
  const apply=(name,typing)=>h.screen.update({...h.view,draft:name,typing});
  const open=()=>{h.press('handle-field');const id=h.find('handle-field').id;h.consume(id);h.consume(null);assert.ok(h.find('keyboard-slab'));};
  try{
    open();h.press('key-q');apply('Skyq',true);
    // F1: the hands call onSelect first, then report the pressed suggestion as the consumed target.
    const pick=h.find('suggest-0');h.press('suggest-0');apply(h.view.names[0],false);h.consume(pick.id);
    assert.equal(h.find('keyboard-slab'),undefined,'Picking a suggestion hides the keyboard');
    assert.deepEqual(h.calls.slice(-2),[['change','Skyq',true],['pick',h.view.names[0]]],'The pick is the last word; no hide restores the typed draft');
    // F3: one Confirm press with the keyboard open ends typing and saves the current value.
    open();h.press('key-z');apply('Skyz',true);
    const confirm=h.find('handle-confirm');disabled(h,'handle-confirm',false);
    const before=h.calls.length;h.press('handle-confirm');h.consume(confirm.id);
    assert.equal(h.find('keyboard-slab'),undefined,'Confirm hides the keyboard');
    assert.deepEqual(h.calls.slice(before),[['change','Skyz',false],['save']]);
  }finally{h.cleanup();}
});

test('leaving VR while typing a handle keeps the draft and ends typing (2cdmt)',()=>{
  for(const draft of ['','Sky']){
    const h=fixture('handle',{draft},{width:1600,height:1000,xr:true});
    // Like the host: change repaints the body with the new draft/typing state.
    const change=h.actions.change;h.actions.change=(name,typing)=>{change(name,typing);h.screen.update({...h.view,draft:name,typing});};
    try{
      h.press('handle-field');assert.deepEqual(h.calls,[['change',draft,true]]);disabled(h,'back',true);
      h.menu.xr.active=false;h.screen.update();
      assert.deepEqual(h.calls,[['change',draft,true],['change',draft,false]]);
      assert.equal(h.find('keyboard-slab'),undefined);disabled(h,'back',false);disabled(h,'handle-confirm',!draft);
      h.screen.update();assert.equal(h.calls.length,2,'typing ends once');
    }finally{h.cleanup();}
  }
});

test('suggestions fill the handle draft; only Confirm saves; rights remain request-only',()=>{
  const h=fixture('handle');try{
    assert.equal(h.find('handle-more'),undefined);disabled(h,'handle-field',false);disabled(h,'handle-confirm',true);
    h.press('suggest-0');assert.deepEqual(h.calls,[['pick',h.view.names[0]]]);
    h.screen.update({...h.view,names:['Updated#9876']});h.press('suggest-0');assert.deepEqual(h.calls.at(-1),['pick','Updated#9876']);
    h.screen.update({...h.view,draft:'Sky_7'});assert.match(text(h,'handle-field'),/Sky_7/);
    h.press('back');h.press('handle-confirm');assert.deepEqual(h.calls.slice(-2),[['back'],['save']]);
    h.screen.update({...h.view,draft:'Sky_7',saving:true});disabled(h,'handle-confirm',true);disabled(h,'back',true);
    h.press('handle-confirm');h.press('back');h.press('suggest-0');assert.equal(h.calls.length,4);
    // Typing leaves Confirm live (one press ends typing and saves) but still blocks Back.
    h.screen.update({...h.view,draft:'Sky_7',typing:true});disabled(h,'handle-confirm',false);disabled(h,'back',true);
    h.press('back');assert.equal(h.calls.length,4);
  }finally{h.cleanup();}
  const f=fixture('rights');try{disabled(f,'rights-continue',true);const check=f.find('rights-checkbox');assert.ok(check);f.scroll('rights',check.name);f.press(check.name);assert.deepEqual(f.calls,[['toggle']]);assert.equal(f.view.checked,false);f.screen.update({...f.view,checked:true});f.press('rights-continue');assert.deepEqual(f.calls.at(-1),['save']);f.screen.update({...f.view,saving:true,checked:true});disabled(f,'rights-continue',true);}finally{f.cleanup();}
});
test('MediaPipe download has no framing or Next; capture follows automatically',t=>{
  const tracking={state:'loading',guidance:null,label:'Downloading MediaPipe…',error:null,feed:null,retry:null};
  const f=fixture('setup-webcam',{step:'tracking',tracking,progress:.5,autoReturn:true,continueEnabled:false});t.after(()=>f.cleanup());
  assert.match(text(f),/MediaPipe/);assert.equal(f.find('calibration-tracking-feed'),undefined);
  assert.equal(f.find('tpose-ring'),undefined);assert.equal(f.find('camera-continue'),undefined);
  f.screen.update({...f.view,step:'framing',progress:.25});
  assert.equal(f.find('tpose-ring').progress,.25);assert.equal(f.find('camera-continue'),undefined);
  assert.deepEqual(f.calls,[]);
});
test('all owned public parts dispose once, stale callbacks inert and foreign parts survive',()=>{
  for(const route of ONBOARDING_V2_ROUTES){const f=fixture(route);try{const callbacks=[...f.items].filter(p=>p.onSelect).map(p=>()=>p.onSelect(p,'click'));const foreign=f.kit.add({name:'foreign',x:0,y:0,w:1,h:1});f.screen.remove();callbacks.forEach(fn=>fn());f.screen.update(f.view);f.screen.remove();assert.deepEqual(f.calls,[]);assert.deepEqual([...f.items],[foreign]);assert.equal(new Set(f.removed).size,f.removed.length);}finally{f.cleanup();}}
});
test('Account username change reuses the handle screen: no signup steps, Save, edit subtitle (ftdy)',()=>{
  const h=fixture('handle',{draft:'Sky_7',editing:true,accountCreation:true});
  try{
    assert.equal(h.find('ob-tracker'),undefined,'no account-creation step tracker');
    assert.match(text(h,'handle-confirm'),/Save/);assert.doesNotMatch(text(h,'handle-confirm'),/Confirm/);
    assert.match(text(h),/type a new one/);assert.match(text(h,'handle-field'),/Sky_7/);
    h.press('suggest-0');h.press('back');h.press('handle-confirm');assert.deepEqual(h.calls,[['pick',h.view.names[0]],['back'],['save']]);
  }finally{h.cleanup();}
  const s=fixture('handle',{accountCreation:true});
  try{assert.ok(s.find('ob-tracker'));assert.match(text(s,'handle-confirm'),/Confirm/);assert.match(text(s),/set your own/);}finally{s.cleanup();}
});
