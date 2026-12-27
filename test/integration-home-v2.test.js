// @ts-check
// Source-only public presenter/Root intent checks. Not built/visual acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindMenuTheme, menuMetrics, menuLayout } from '@aerobeat/web-ui/menu-kit';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';
import vm from 'node:vm';
import { guestWeek } from '../src/integration/guest-week.js';
import { renderHomeV2, renderWeeklyGoal, homeScreenModel } from '../src/integration/home-v2.js';
import { createRound5Host } from '../src/integration/round5-host.js';
import { attachSharedMenuFraming, bindMenuTypeface } from '../src/integration/home-kit.js';
import { textFont } from '@aerobeat/web-ui/menu-kit';
import { FONT as adapterFont } from '../src/integration/kit/adapter.js';
bindMenuTheme(primitives);

test('shared and adapter labels follow the loaded typeface across theme switches', () => {
  try {
    for (const [theme, expected] of [[{ typeface: 'Selawik' }, 'Selawik'], [{ typeface: 'Aqua Sans' }, 'Aqua Sans'], [{}, primitives.FONT]]) {
      bindMenuTypeface(theme);
      assert.equal(textFont({ size: 32 }), `700 32px ${expected}`);
      assert.equal(adapterFont, expected);
    }
  } finally { bindMenuTheme(primitives); }
});
function vector(x=0,y=0,z=0) { return {x,y,z,clone(){return vector(this.x,this.y,this.z);},sub(){return this;},copy(v){Object.assign(this,v);return this;},set(x,y,z){Object.assign(this,{x,y,z});}}; }
function fixture(t, {narrow=false,xr=false}={}) {
  const old=[globalThis.document,globalThis.innerWidth,globalThis.innerHeight];
  globalThis.document={createElement:()=>({getContext:()=>({measureText:s=>({width:String(s).length*7})})})};
  globalThis.innerWidth=narrow?390:1600;globalThis.innerHeight=narrow?844:1000;
  const items=new Set(),updates=new Set(),calls=[];let serial=0;
  const menu={xr:{active:xr},hands:{targets:[]},context:{worldAt:(x,y)=>vector(x,y)},app:{on(e,f){updates.add(f);},off(e,f){updates.delete(f);}},
    addTarget(name,root,handlers){const target={name,...handlers};this.hands.targets.push(target);return target;}};
  const kit={menu,items,metrics:menuMetrics(menu),layout:menuLayout(menu),add(spec){
    const p={...spec,id:`${spec.name}#${serial++}`,alive:true,show:1,want:1,mats:[],plate:{setLocalScale(){}},base:vector(spec.x,spec.y),root:{setPosition(){},setLocalScale(){}},inner:{setLocalEulerAngles(){}},syncTargetDisabled(){if(this.target)this.target.disabled=Boolean(this.disabled||this.hidden);},redraw(){},set(patch){Object.assign(this,patch);}};
    if(spec.onSelect)p.target=menu.addTarget(p.id,p.root,{onSelect:spec.onSelect});items.add(p);return p;
  },remove(p){p.alive=false;items.delete(p);},reveal(){},onDispose(){return () => {};}};
  const view={signedIn:false,daily:{id:'actual-daily',name:'Actual daily'},cards:Array.from({length:7},(_,i)=>({id:`actual-${i}`,name:`Actual ${i}`})),library:[{id:'actual-archive-playlist',name:'Actual archive playlist'}],friendsCard:{lines:['Friends is off']}};
  const actions=Object.fromEntries(['selectPlaylist','library','friends','search','home','goal','chooseDays','account','settings','calibrate','fullscreen'].map(k=>[k,(...args)=>calls.push([k,...args])]));
  const screen=renderHomeV2(kit,view,actions);
  t.after(()=>{screen.remove();[globalThis.document,globalThis.innerWidth,globalThis.innerHeight]=old;});
  return {kit,menu,screen,view,actions,calls,updates,find:name=>[...items].find(p=>p.name===name)};
}
test('My Goal paints signed-in weekly history, level and points and clears them for guests', t => {
  const f = fixture(t);
  const progress = { goalDays: 5, level: 12, points: 876, days: [true,false,true,false,false,false,true] };
  function paint() {
    const labels = [], checks = [];
    const g = new Proxy({
      fillText: value => labels.push(String(value)),
      measureText: value => ({ width: String(value).length * 7 }),
      arc: (_x, _y, radius) => { if (radius === 16) checks.push(false); },
      moveTo: () => { if (checks.length) checks[checks.length - 1] = true; },
    }, { get: (target, key) => target[key] ?? (() => {}) });
    for (const name of ['v2-stats', 'v2-level', 'v2-points', 'v2-calories', 'v2-time']) {
      const part = f.find(name);
      part.draw(g, part.w, part.h, part);
    }
    return { labels, checks };
  }
  f.screen.update({ ...f.view, signedIn: true, progress });
  const { labels, checks } = paint();
  assert.deepEqual(labels, ['My Goal','3','of','5','DAYS','M','T','W','T','F','S','S','LEVEL','12','POINTS','876','CALORIES','—','TIME','—']);
  f.screen.update({ ...f.view, signedIn: true, progress: { ...progress, lifetimeWorkoutMinutes: 269, lifetimeEstimatedCalories: 5100 } });
  assert.deepEqual(paint().labels.slice(-4), ['CALORIES','5.1k','TIME','4h:29m']);
  assert.deepEqual(checks, progress.days);
  const weekly = { completedDays: 3, days: progress.days, goalDays: null, level: null, points: null };
  f.screen.update({ ...f.view, signedIn: true, progress: weekly });
  const partial = paint();
  assert.deepEqual(partial.checks, weekly.days);
  assert.ok(partial.labels.includes('3'));
  assert.ok(!partial.labels.some(label => ['5', '12', '876', '0'].includes(label)));
  assert.deepEqual(homeScreenModel({ signedIn: true, progress: { days: [true], points: 0 } }).progress,
    { goalDays: null, completedDays: null, level: null, points: 0, lifetimeWorkoutMinutes: null, lifetimeEstimatedCalories: null, days: [true,null,null,null,null,null,null] });
  f.screen.update({ ...f.view, progress });
  const guest = paint();
  assert.equal(guest.labels.filter(label => label === '—').length, 13);
  assert.deepEqual(guest.checks, []);
});
test('Home totals use only the active account and preserve measured fractions', () => {
  const progress = { lifetimeWorkoutMinutes: 125.5, lifetimeEstimatedCalories: 0.42 };
  const signed = homeScreenModel({ signedIn: true, progress }).progress;
  assert.equal(signed.lifetimeWorkoutMinutes, 125.5);
  assert.equal(signed.lifetimeEstimatedCalories, 0.42);
  const guest = homeScreenModel({ signedIn: false, progress }).progress;
  assert.equal(guest.lifetimeWorkoutMinutes, null);
  assert.equal(guest.lifetimeEstimatedCalories, null);
});
test('Home stats are read-only; the separate Weekly Goal editor still saves choices', t => {
  const f = fixture(t), input = { source: 'xr' };
  for (const key of ['stats', 'level', 'points', 'time', 'calories']) assert.equal(f.find(`v2-${key}`).onSelect, undefined);
  f.screen.remove();
  const editor = renderWeeklyGoal(f.kit, f.view, f.actions);
  const choice = f.find('weekly-goal-5');
  choice.onSelect(choice, input);
  assert.equal(f.calls[0][1], 5);
  editor.update({ ...f.view, guestWeek: { goalDays: 5, completedDays: 0 } });
  assert.equal(f.find('weekly-goal-5').accent, true);
  editor.remove();
});
test('My Goal keeps Guest days distinct, resetting Monday but retaining the device goal', () => {
  let value;
  const storage = { getItem: () => value, setItem: (_, v) => { value = v; } };
  const sunday = new Date(2026, 11, 13);
  guestWeek(storage, { goalDays: 5 }, sunday);
  guestWeek(storage, { completed: true }, sunday);
  const week = guestWeek(storage, { completed: true }, sunday);
  assert.equal(week.completedDays, 1);
  assert.equal(week.days[6], true);
  const next = guestWeek(storage, {}, new Date(2026, 11, 14));
  assert.equal(next.completedDays, 0);
  assert.equal(next.goalDays, 5);
});
test('My Goal patches only the account, rolls back failures and rejects late identity changes', async () => {
  const source = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const athlete = { athleteId: 'a', progress: { goalDays: 4, completedDays: 2 } };
  const calls = [], errors = [], vertical = { route: 'weekly-goal' };
  const auth = { athlete, api: { request: async (path, options) => {
    if (!options) return {};
    calls.push([path, options]);
    return options.body.goalDays === 6 ? { status: 500 } : { status: 200, body: { prefs: options.body } };
  } } };
  const api = vm.runInNewContext(source.slice(source.indexOf('async function refreshHomeWeek('), source.indexOf('function primaryView(')) + '\n({chooseGoal, weekView})',
    { auth, vertical, say: text => errors.push(text), refreshRound5() {} });
  await api.chooseGoal(5);
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [['/v1/me/prefs', { method: 'PUT', body: { goalDays: 5 } }]]);
  await api.chooseGoal(6);
  assert.equal(errors.length, 1);
  assert.equal(api.weekView().progress.goalDays, 5);
  const pending = api.chooseGoal(7);
  auth.athlete = { athleteId: 'b' };
  await pending;
  assert.equal(api.weekView().progress.goalDays, 3);
  assert.equal(vertical.homeWeek.progress.goalDays, 5);
});
test('Home actually uses public body and forwards real catalog/native identity to Root',t=>{
  const f=fixture(t),part=f.find('v2-hero')??f.find('v2-card-0-0'),input={source:'xr'};
  assert.ok(part);part.onSelect(part,input);assert.deepEqual(f.calls[0],['selectPlaylist',f.view.daily,part,input]);
  f.screen.update({...f.view,daily:null,cards:[]});
  const archive=f.find('v2-hero')??f.find('v2-card-2-0');
  archive.onSelect(archive,input);assert.deepEqual(f.calls.at(-1),['selectPlaylist',f.view.library[0],archive,input]);
  for(const name of ['v2-nav-library','v2-nav-search','v2-top-bar'])f.find(name).onSelect();
  assert.deepEqual(f.calls.slice(-3).map(c=>c[0]),['library','search','account']);
  assert.equal(f.find('daily'),undefined,'old duplicate body is gone');
});
test('guest Home Friends card opens the shared Friends route without exposing private data', t => {
  const f = fixture(t), input = { source: 'webcam' };
  const card = f.find('v2-friends-empty');
  assert.equal(typeof card?.onSelect, 'function');
  card.onSelect(card, input);
  assert.deepEqual(f.calls, [['friends', undefined, card, input]]);
  f.screen.update({ ...f.view, signedIn: true });
  const signedCard = f.find('v2-friends-empty');
  card.onSelect(card, input);
  assert.equal(f.calls.length, 1, 'stale guest target is inactive');
  signedCard.onSelect(signedCard, input);
  assert.deepEqual(f.calls[1], ['friends', undefined, signedCard, input]);
  f.screen.update({ ...f.view, signedIn: undefined });
  assert.equal(f.find('v2-friends-empty')?.onSelect == null, true);
  signedCard.onSelect(signedCard, input);
  assert.equal(f.calls.length, 2);
});
test('Home model seeds the actual daily or first supplied playlist without inventing data',()=>{
  const daily={id:'daily-api-id',name:'Daily'},card={id:'recommended-api-id',name:'Recommended'},archive={id:'archive-api-id',name:'Archive'};
  for(const [view,expected] of [
    [{daily,cards:[card],library:[archive]},daily.id],
    [{cards:[card],library:[archive]},card.id],
    [{library:[archive]},archive.id],
    [{},null],
  ]){
    const model=homeScreenModel(view);
    assert.equal(model.initialPlaylistId,expected);
    assert.deepEqual(model.rows.flatMap(r=>r.cards).map(p=>p.id),[view.daily,...(view.cards??[]),...(view.library??[])].filter(Boolean).map(p=>p.id));
  }
  const model={initialPlaylistId:archive.id,rows:[]};
  assert.equal(homeScreenModel({model}),model,'explicit public model remains untouched');
});
test('all playlist sources use current records and preserve native arguments; loading/removal do not select',t=>{
  const f=fixture(t),input={source:'webcam',native:{held:true}};
  for(const [field,row] of [['daily',0],['cards',1],['library',2]]){
    const playlist={id:`api-${field}`,name:field},view={...f.view,daily:null,cards:[],library:[],[field]:field==='daily'?playlist:[playlist]};
    f.screen.update(view);
    const part=f.find('v2-hero')??f.find(`v2-card-${row}-0`);
    part.onSelect(part,input);
    assert.deepEqual(f.calls.at(-1),['selectPlaylist',playlist,part,input]);
    const current={...playlist,name:'Latest API snapshot'};
    f.screen.update({...view,[field]:field==='daily'?current:[current]});
    part.onSelect(part,input);
    assert.deepEqual(f.calls.at(-1),['selectPlaylist',current,part,input]);
    f.screen.update({...view,loading:true});
    const count=f.calls.length;
    part.onSelect(part,input);assert.equal(f.calls.length,count,'loading guards every source');
  }
  f.screen.update({...f.view,daily:null,cards:[]});
  const stale=f.find('v2-hero')??f.find('v2-card-2-0'),count=f.calls.length;
  f.screen.update({...f.view,daily:null,cards:[],library:[]});
  stale.onSelect(stale,input);assert.equal(f.calls.length,count,'removed record cannot route');
  f.screen.remove();stale.onSelect(stale,input);assert.equal(f.calls.length,count,'removed screen cannot route');
});
test('public cards open daily and recommendations without a tier lock or hover navigation',t=>{
  let now=1000;
  t.mock.method(performance,'now',()=>now);
  const f=fixture(t,{xr:true}),daily=f.find('v2-card-0-0'),input={source:'xr'};
  const ids=f.screen.parts.map(p=>p.id);
  assert.equal(daily.playlist.id,f.view.daily.id);
  daily.target.onSelect(daily,input);
  assert.deepEqual(f.calls,[['selectPlaylist',f.view.daily,daily,input]]);
  for(const paid of [false,true]){
    f.screen.update({...f.view,paid});
    assert.deepEqual(f.screen.parts.map(p=>p.id),ids);
    const card=f.find(`v2-card-1-${Number(paid)}`),count=f.calls.length;
    const settle=()=>{
      for(let frame=0;frame<60;frame++){
        now+=1000/60;
        for(const update of f.updates) update(1/60);
      }
    };
    const next=f.find('v2-carousel-next');
    next.target.onSelect(next,input);
    settle();
    assert.ok(!card.target.disabled);
    card.target.live=card.target.hover=true;
    settle();
    assert.equal(f.calls.length,count,'hover alone does not open Preview');
    assert.equal(card.playlist.id,f.view.cards[Number(paid)].id);
    card.target.onSelect(card,input);
    card.target.hover=false;
    assert.deepEqual(f.calls.at(-1),['selectPlaylist',f.view.cards[Number(paid)],card,input]);
  }
});
test('public Home retires only its own parts and remounts with fresh targets',t=>{
  const f=fixture(t),parts=[...f.screen.parts],daily=f.find('v2-card-0-0');
  const other=f.kit.add({name:'unrelated'});
  f.screen.reveal({delay:0,stagger:0});
  f.screen.remove();f.screen.remove();
  f.screen.update({...f.view,paid:true});
  daily.target.onSelect(daily,{source:'xr'});
  assert.deepEqual(f.calls,[]);
  assert.ok(other.alive && parts.every(p=>!p.alive && !f.kit.items.has(p)));
  const next=renderHomeV2(f.kit,f.view,f.actions);
  t.after(()=>next.remove());
  assert.deepEqual(next.parts.map(p=>p.name),parts.map(p=>p.name));
  assert.ok(next.parts.every((p,i)=>p.id!==parts[i].id));
});
test('Home preserves completed and unplayed states on both daily and archive covers',()=>{
  for (const completed of [true,false]) {
    const model=homeScreenModel({daily:{id:'today',completed},cards:[{id:'prior',completed:!completed}]});
    assert.equal(model.rows[0].cards[0].completed,completed);
    assert.equal(model.rows[1].cards[0].completed,!completed);
  }
});
test('unknown statistics/completion/presence are not fabricated',()=>{
  const model=homeScreenModel({daily:{id:'a',name:'Actual'},cards:[],library:[],friendsCard:{lines:['Private']}});
  assert.equal(model.rows[0].cards[0].completed,null);assert.equal(model.progress.points,null);
  assert.deepEqual(model.progress.days,Array(7).fill(null));assert.equal(model.friends.status,'unavailable');assert.deepEqual(model.activity.items,[]);
});
test('public Home retains stable targets for copy/artwork changes and owns containment',t=>{
  const f=fixture(t),part=f.find('v2-card-0-0');
  f.screen.update({...f.view,daily:{...f.view.daily,name:'Updated',coverImage:{width:10,height:10}}});
  assert.equal(f.find('v2-card-0-0'),part);
  assert.ok(f.find('v2-card-1-6').disabled,'partial/offscreen cards are native disabled');
  const next=f.find('v2-carousel-next')??f.find('v2-row-next-1');
  assert.ok(next);next.onSelect();
  assert.ok(f.find('v2-card-1-0').target.disabled,'moving cards cannot consume native gestures');
  f.screen.remove();assert.equal([...f.kit.items].filter(p=>!p.keep).length,0,'only kit-owned tooltip singleton may outlive body');
  assert.equal(f.updates.size,1,'kit-owned shared tooltip ticker outlives screens');
});
test('mobile public switcher and XR profile remain producer owned',t=>{
  const f=fixture(t,{narrow:true});assert.ok(f.find('v2-tab-stats'));assert.equal(f.find('v2-stats'),undefined);
  f.find('v2-tab-stats').onSelect();assert.ok(f.find('v2-stats'));
});
test('route host retains one shared kit and rolls back failed body replacement',()=>{
  const events=[],updates=new Set(),destroy=new Set();
  const menu={targets:[],app:{on(e,f){updates.add(f);},off(e,f){updates.delete(f);}},onDestroy(f){destroy.add(f);return()=>destroy.delete(f);}};
  let failShared=false,removed=0;
  const factory=name=>()=>{if(name==='shared'&&failShared)throw new Error('supplier unavailable');events.push(`create:${name}`);const items=new Set();return{items,clear(filter=()=>true){for(const p of items)if(filter(p))items.delete(p);},dispose(){events.push(`dispose:${name}`);}};};
  const host=createRound5Host({menu,pc:{},makeKit:factory('legacy'),makeSharedKit:factory('shared')});
  const build=()=>({remove(){removed++;},reveal(){},update(){}});
  host.show('setup',build);const prior=host.screen;
  failShared=true;assert.throws(()=>host.show('home',build),/supplier unavailable/);assert.equal(host.screen,prior);assert.equal(removed,0);
  failShared=false;host.show('home',build);host.show('preview',build);const preview=host.screen,shared=host.kit,kept={};shared.items.add(kept);
  assert.throws(()=>host.show('settings',kit=>{kit.items.add({partial:true});throw new Error('renderer failed');}),/renderer failed/);
  assert.equal(host.screen,preview);assert.equal(host.kit,shared);assert.deepEqual([...shared.items],[kept]);host.dispose();
  assert.deepEqual(events,['create:legacy','create:shared','dispose:legacy','dispose:shared']);assert.equal(updates.size,0);
});
test('Confirm uses the full projected canvas for either wrist and Pause', () => {
  let wrist, options;
  const createConfirm = () => ({
    update(value) {
      options = value;
      const { left, right, bottom } = value.bounds;
      const x = value.primary === 'right' ? right - 100 : left + 100, y = bottom - 100;
      return { left: x - 5, right: x + 5, top: y - 5, bottom: y + 5 };
    },
    remove() {},
  });
  const attach = new Function('createWristConfirm', 'attachMenuFraming', 'ONBOARDING_V2_ROUTES',
    `return ${attachSharedMenuFraming}`)(createConfirm, () => () => {}, []);
  const canvas = { getBoundingClientRect: () => ({ width: 1000, height: 400 }) };
  const menu = {
    app: { graphicsDevice: { canvas }, on() {}, off() {} }, xr: { active: false },
    hands: { setWristConfirm(fn) { wrist = fn; } },
    context: { camera: { camera: { screenToWorld: (x, y, depth) => ({ x, y, depth }) } } },
    designProject: ({ x, y, depth }) => ({ x: x - 100, y: y + 50, depth }),
  };
  const host = { active: true, route: 'home', kit: { layout: { width: 800, height: 600 } } };
  const off = attach(menu, host, () => true, () => {});
  for (const [primary, x] of [['right', 900], ['left', 100]]) {
    assert.equal(wrist(primary, { x, y: 300 }), true);
    assert.equal(options.primary, primary);
    assert.equal(options.center, undefined);
    assert.deepEqual(options.bounds, { left: -100, top: 50, right: 900, bottom: 450 });
    assert.equal(wrist(primary, { x: 500, y: 300 }), false);
  }
  host.route = 'paused';
  assert.equal(wrist('right', { x: 933, y: 333 }), true);
  assert.deepEqual(options.bounds, { left: -350, top: 0, right: 1150, bottom: 600 });
  off();
});
test('Library and nested Settings routes reframe and rebuild when resized to portrait', t => {
  const f = fixture(t, { narrow: true }), previous = globalThis.window;
  let resize, refreshed;
  globalThis.window = {
    addEventListener(type, fn) { if (type === 'resize') resize = fn; },
    removeEventListener() {},
  };
  const camera = { fov: 45 };
  f.menu.context.camera = { camera };
  const host = { active: true, route: 'library' };
  const off = attachSharedMenuFraming(f.menu, host, () => true, () => { refreshed = host.route; });
  t.after(() => { off(); globalThis.window = previous; });
  for (const route of ['weekly-goal', 'library', 'station', 'lobby', 'recordings', 'archive', 'for-you', 'settings-more', 'info']) {
    host.route = route;
    camera.fov = 45;
    resize();
    assert.equal(refreshed, route);
    assert.notEqual(camera.fov, 45);
  }
});
test('actual shared framing never writes hidden/gameplay/XR camera',t=>{
  const f=fixture(t,{narrow:true}),previous=globalThis.window,listeners=new Set();
  globalThis.window={addEventListener(e,f){listeners.add(f);},removeEventListener(e,f){listeners.delete(f);}};
  f.menu.context.camera={camera:{fov:45}};let visible=true;
  const host={active:true,route:'home'},off=attachSharedMenuFraming(f.menu,host,()=>visible,()=>{}),camera=f.menu.context.camera.camera;
  t.after(()=>{off();globalThis.window=previous;});
  off.tick();assert.notEqual(camera.fov,45);visible=false;camera.fov=123;off.tick();assert.equal(camera.fov,123);
  visible=true;f.menu.xr.active=true;off.tick();assert.equal(camera.fov,123);off();assert.equal(listeners.size,0);
});
test('all three adapters import public screens and contain no duplicate drawing or private producer imports',()=>{
  for(const file of ['home-v2.js','preview-v2.js','search-v2.js']){
    const source=readFileSync(new URL(`../src/integration/${file}`,import.meta.url),'utf8');
    assert.match(source,/@aerobeat\/web-ui\/screens/);
    assert.doesNotMatch(source,/fillText|coverRect|function (?:workouts|modifiers|filters|playlist)|web-ui\/src|new pc\.Application/);
  }
});
