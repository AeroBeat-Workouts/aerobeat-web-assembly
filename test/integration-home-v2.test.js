// @ts-check
// SOURCE ONLY: actual Home composition + installed public helpers, no browser/GPU acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bindMenuTheme, setPalette } from '@aerobeat/web-ui/menu-kit';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';
import { renderHomeV2 } from '../src/integration/home-v2.js';
import { createRound5Host } from '../src/integration/round5-host.js';
import { attachSharedMenuFraming } from '../src/integration/home-kit.js';

bindMenuTheme(primitives);
function vector(x=0,y=0,z=0) { return { x,y,z, clone() { return vector(this.x,this.y,this.z); },
  sub(v) { this.x-=v.x; this.y-=v.y; this.z-=v.z; return this; }, set(x,y,z) { Object.assign(this,{x,y,z}); } }; }
function fixture({ narrow=false, xr=false, paid=true }={}) {
  globalThis.innerWidth = narrow ? 390 : 1600; globalThis.innerHeight = narrow ? 844 : 1000;
  const items = new Set(), updates = new Set(), callbacks = [], calls = []; let serial=0;
  const menu = { xr:{active:xr}, hands:{targets:[]}, context:{worldAt:(x,y)=>vector(x,y)},
    app:{on(_e,fn){updates.add(fn);},off(_e,fn){updates.delete(fn);}},
    addTarget(name, _root, handlers) { const t={name,...handlers}; this.hands.targets.push(t); return t; } };
  const kit = { menu, items, add(spec) {
    const p={...spec,key:spec.name,id:`${spec.name}#${serial++}`,alive:true,show:1,want:1,mats:[],
      base:vector(spec.x,spec.y),root:{enabled:true,setPosition(){}},redraw(){},
      set(patch){Object.assign(this,patch);} };
    if(spec.onSelect)p.target=menu.addTarget(p.id,p.root,{onSelect:spec.onSelect});
    items.add(p); return p;
  }, remove(p) {p.alive=false; items.delete(p);},reveal(){},onDispose(fn){callbacks.push(fn);}};
  const view={paid,signedIn:paid,handle:'ActualHandle#1234',tierLabel:'Premium', daily:{id:'api-daily',name:'Actual daily',owner:'Real curator'},
    cards:Array.from({length:5},(_,i)=>({id:`api-${i}`,name:`API playlist ${i}`,owner:'AeroBeat'})),library:[],
    friendsCard:{title:'Friends',lines:['Friends is off','Turn it on in Privacy']},activity:[]};
  const actions=Object.fromEntries(['selectPlaylist','account','library','search','settings','friends','fullscreen','calibrate'].map(key=>[key,(...args)=>calls.push([key,...args])]));
  const screen=renderHomeV2(kit,view,actions);
  return {screen,kit,menu,view,calls,updates,find:key=>[...items].find(p=>p.key===key || p.name===key),cleanup(){screen.remove();for(const fn of callbacks)fn();}};
}

test('real Home uses common geometry, genuine catalog identities and explicit native navigation',()=>{
  const f=fixture();
  for(const [id,x,w] of [['v2-stats',220,360],['v2-workouts',800,760],['v2-community',1380,360]]) {
    const p=f.find(id);assert.deepEqual([p.x,p.y,p.w,p.h],[x,523,w,650]);
  }
  assert.deepEqual([f.find('v2-header-bg').y,f.find('v2-nav-bg').y],[114,915]);
  assert.equal(f.find('v2-nav-library').key,'v2-nav-library');
  assert.equal(f.find('v2-top-bar').key,'v2-top-bar'); // Native shared identities, no legacy-name aliases.
  f.find('daily').onSelect();assert.equal(f.calls[0][1],f.view.daily);
  f.find('foryou-recommended').onSelect();assert.equal(f.calls[1][1],f.view.cards[0]);
  f.find('v2-nav-library').onSelect();f.find('v2-nav-search').onSelect();f.find('v2-top-bar').onSelect();
  assert.deepEqual(f.calls.slice(2).map(c=>c[0]),['library','search','account']);
  assert.equal(f.find('home-v2-tabs-bg'),undefined);
  f.cleanup();assert.equal(f.updates.size,0);
});

test('phone uses shared switcher, one central panel and XR never takes phone layout',()=>{
  const f=fixture({narrow:true});
  assert.equal(f.find('v2-workouts').w,600);assert.equal(f.find('v2-stats'),undefined);assert.equal(f.find('v2-community'),undefined);
  assert.deepEqual([f.find('v2-header-bg').y,f.find('home-v2-tabs-bg').y,f.find('v2-nav-bg').y],[-53,98,958]);
  f.find('home-v2-tab-stats').onSelect();assert.equal(f.find('v2-workouts'),undefined);
  assert.deepEqual([f.find('v2-stats').x,f.find('v2-stats').y],[800,523]);
  f.find('home-v2-tab-community').onSelect();assert.equal(f.find('v2-stats'),undefined);assert.equal(f.find('v2-community').x,800);
  f.cleanup();
  const xr=fixture({narrow:true,xr:true});assert.equal(xr.find('home-v2-tabs-bg'),undefined);assert.equal(xr.find('v2-workouts').w,760);xr.cleanup();
});

test('real paid/privacy state stays host-owned; redraw preserves stable native ids when shape is unchanged',()=>{
  const f=fixture({paid:false}), daily=f.find('daily'), profile=f.find('v2-top-bar');
  assert.equal(f.find('foryou-recommended').locked,false);assert.equal(Boolean(f.find('v2-nav-search').locked),false);assert.equal(Boolean(f.find('v2-nav-library').locked),false);
  f.find('v2-nav-search').onSelect();f.find('v2-nav-library').onSelect();f.find('foryou-recommended').onSelect();
  assert.deepEqual(f.calls.map(c=>c[0]),['search','library','selectPlaylist']);
  f.screen.update({...f.view,handle:'Changed#1234'});assert.equal(f.find('daily'),daily);assert.equal(f.find('v2-top-bar'),profile);
  f.screen.update({...f.view,paid:true,signedIn:true});assert.equal(f.find('foryou-recommended').locked,false);assert.equal(Boolean(f.find('v2-nav-library').locked),false);
  f.find('home-friends-open').onSelect();assert.equal(f.calls.at(-1)[0],'friends');
  f.cleanup();
});

test('Light/Dark share geometry, cover treatment and rows clip with real bounded scroll',()=>{
  const snapshots=[];
  for(const name of ['light','dark']) {
    setPalette(name);const f=fixture();
    snapshots.push(['v2-stats','v2-workouts','v2-community','daily'].map(key=>{const p=f.find(key);return[p.x,p.y,p.w,p.h];}));
    assert.equal(f.find('v2-row-prev-1').disabled,true);assert.equal(f.find('v2-row-next-1').disabled,false);
    assert.equal(f.find('foryou-3').disabled,true,'clipped cards have no selectable partial hit area');
    f.find('v2-row-next-1').onSelect();assert.equal(f.find('foryou-recommended').disabled,true,'disable moving targets during the300ms tween');
    f.cleanup();
  }
  assert.deepEqual(snapshots[0],snapshots[1]);setPalette('dark');
});

test('migration retains one shared kit and stages replacements before retiring the usable page',()=>{
  const events=[],updates=new Set(),destroy=new Set();
  const menu={targets:[],app:{on(_e,f){updates.add(f);},off(_e,f){updates.delete(f);}},onDestroy(f){destroy.add(f);return()=>destroy.delete(f);}};
  let failShared=false,removed=0;
  const factory=name=>(m)=>{assert.equal(m,menu);if(name==='shared'&&failShared)throw new Error('supplier unavailable');
    events.push(`create:${name}`);const items=new Set();return{items,clear(filter=()=>true){for(const p of items)if(filter(p))items.delete(p);},dispose(){events.push(`dispose:${name}`);}};};
  const host=createRound5Host({menu,pc:{},makeKit:factory('legacy'),makeSharedKit:factory('shared')});
  const build=()=>({remove(){removed++;},reveal(){},update(){}});
  host.show('setup',build);const prior=host.screen,legacy=host.kit;
  failShared=true;assert.throws(()=>host.show('home',build),/supplier unavailable/);
  assert.equal(host.screen,prior);assert.equal(host.kit,legacy);assert.equal(host.route,'setup');assert.equal(removed,0);
  assert.deepEqual(events,['create:legacy'],'failed factory must not retire the previous supplier');
  failShared=false;host.show('home',build);host.show('preview',build);
  assert.deepEqual(events,['create:legacy','create:shared','dispose:legacy']);
  const preview=host.screen,shared=host.kit,removeCount=removed,kept={};shared.items.add(kept);
  assert.throws(()=>host.show('more',kit=>{kit.items.add({partial:true});throw new Error('renderer failed');}),/renderer failed/);
  assert.equal(host.screen,preview);assert.equal(host.kit,shared);assert.equal(host.route,'preview');assert.equal(removed,removeCount);
  assert.deepEqual([...shared.items],[kept],'only partial candidate parts are retired on throw');
  for(const route of ['options','more','privacy']) {
    host.show(route,build);
    assert.deepEqual(events,['create:legacy','create:shared','dispose:legacy'],'activated routes retain the same supplier');
  }
  host.show('themes',build);host.dispose();
  assert.deepEqual(events,['create:legacy','create:shared','dispose:legacy','dispose:shared']);
  assert.equal(updates.size,0);assert.equal(destroy.size,0);
});

test('actual shared framing frames Themes, resets on a visible unported menu, never writes gameplay or XR camera',()=>{
  const f=fixture({narrow:true}), listeners=new Set(), previous=globalThis.window;
  globalThis.window={addEventListener(_e,fn){listeners.add(fn);},removeEventListener(_e,fn){listeners.delete(fn);}};
  f.menu.context.camera={camera:{fov:45}};
  const host={active:true,route:'home'};let visible=true;
  const off=attachSharedMenuFraming(f.menu,host,()=>visible,()=>{}),camera=f.menu.context.camera.camera;
  off.tick();assert.notEqual(camera.fov,45);
  host.route='preview';off.tick();assert.notEqual(camera.fov,45);
  const framedFov=camera.fov;
  for(const route of ['options','more','privacy','themes']) { host.route=route;off.tick();assert.equal(camera.fov,framedFov,'actual shared routes retain common phone framing'); }
  host.route='library';off.tick();assert.ok(Math.abs(camera.fov-45)<1e-8,'an unported route still restores native framing');
  host.route='home';off.tick();visible=false;camera.fov=123;off.tick();assert.equal(camera.fov,123);
  visible=true;f.menu.xr.active=true;off.tick();assert.equal(camera.fov,123);
  off();assert.equal(listeners.size,0);f.cleanup();globalThis.window=previous;
});

test('consumer binds public services without producer paths, Demo boot, component copies or game-camera creation',()=>{
  const root=new URL('../src/integration/',import.meta.url);
  const adapter=readFileSync(new URL('home-kit.js',root),'utf8'),home=readFileSync(new URL('home-v2.js',root),'utf8');
  assert.match(adapter,/@aerobeat\/theme-frutiger-aqua\/primitives/);assert.match(adapter,/bindMenuTheme\(primitives\)/);
  for(const source of [adapter,home])assert.doesNotMatch(source,/menu-layouts\/src|web-ui\/src|data\.js|new pc\.Application|new pc\.Entity|function (?:panelSwitcher|fillPanel|scrollMotion|createKit)/);
});

// Paint-counting kit double mirroring the public kit lifecycle: add() paints once, set() and redraw() paint.
function paintFixture() {
  globalThis.innerWidth = 1600; globalThis.innerHeight = 1000;
  const items = new Set(), updates = new Set(), paints = new Map(), disposers = []; let serial = 0;
  const menu = { xr:{active:false}, hands:{targets:[]}, context:{worldAt:(x,y)=>vector(x,y)},
    app:{on(_e,fn){updates.add(fn);},off(_e,fn){updates.delete(fn);}},
    addTarget(name,_root,handlers){const t={name,...handlers};this.hands.targets.push(t);return t;} };
  const paint = p => paints.set(p.name, (paints.get(p.name) ?? 0) + 1);
  const kit = { menu, items, add(spec) {
    const p = { ...spec, key: spec.name, id: `${spec.name}#${serial++}`, alive: true, show: 1, want: 1, mats: [],
      base: vector(spec.x, spec.y), root: { enabled: true, setPosition() {} },
      redraw() { if (this.alive) paint(this); }, set(patch) { Object.assign(this, patch); if (this.alive) paint(this); } };
    if (spec.onSelect) p.target = menu.addTarget(p.id, p.root, { onSelect: spec.onSelect });
    paint(p); items.add(p); return p;
  }, remove(p) { p.alive = false; items.delete(p); }, reveal() {}, onDispose(fn) { disposers.push(fn); } };
  const view = { paid: true, signedIn: true, handle: 'ActualHandle#1234', tierLabel: 'Premium',
    daily: { id: 'api-daily', name: 'Actual daily', owner: 'Real curator', coverImage: null, songs: [{ title: 'Song', coverImage: null }] },
    cards: Array.from({ length: 5 }, (_, i) => ({ id: `api-${i}`, name: `API playlist ${i}`, owner: 'AeroBeat', coverImage: null, songs: [] })),
    library: [], friendsCard: { title: 'Friends', lines: ['Friends is off'] }, activity: [] };
  const calls = [], actions = Object.fromEntries(['selectPlaylist','account','library','search','settings','friends','fullscreen','calibrate'].map(key => [key, (...a) => calls.push([key, ...a])]));
  const screen = renderHomeV2(kit, view, actions);
  const total = () => [...paints.values()].reduce((a, b) => a + b, 0);
  return { screen, view, items, updates, calls, paints, find: key => [...items].find(p => p.name === key),
    since(fn) { paints.clear(); fn(); return Object.fromEntries(paints); }, total,
    dispose() { this.screen.remove(); for (const fn of disposers) fn(); } };
}

test('Home repaints only changed visible data: unchanged and unused song covers paint nothing', () => {
  const f = paintFixture(), cover = { complete: true, naturalWidth: 640, width: 640 };
  // Each part paints once at creation (no second eager bar pass). The only extra initial paint is the public
  // movingPart clip placement of each card that starts inside its row viewport.
  const extra = Object.fromEntries([...f.paints].filter(([, n]) => n !== 1));
  assert.deepEqual(extra, { daily: 2, 'foryou-recommended': 2, 'foryou-popular': 2, 'foryou-newToYou': 2 });
  for (const name of ['v2-top-bar', 'v2-nav-search', 'v2-nav-library', 'v2-header-bg', 'v2-nav-bg']) assert.equal(f.paints.get(name), 1, name);
  assert.deepEqual(f.since(() => f.screen.update({ ...f.view })), {}, 'unchanged update paints nothing');
  assert.deepEqual(f.since(() => f.screen.update({ ...f.view, daily: { ...f.view.daily, songs: [{ title: 'Song', coverImage: cover }] } })), {},
    'a decoded cover of a song inside a playlist is not drawn on Home');
  const daily = f.find('daily');
  assert.deepEqual(f.since(() => f.screen.update({ ...f.view, daily: { ...f.view.daily, coverImage: cover } })), { daily: 1 },
    'a visible card cover finishing decode repaints only that card');
  assert.equal(f.find('daily'), daily, 'identity kept');
  assert.deepEqual(f.since(() => f.screen.update({ ...f.view, daily: { ...f.view.daily, coverImage: cover } })), {}, 'same cover again paints nothing');
  f.dispose(); assert.equal(f.updates.size, 0);
  assert.deepEqual(f.since(() => f.screen.update({ ...f.view, daily: { ...f.view.daily, coverImage: null } })), {}, 'removed screen is inert');
});

test('Home repaints the account plate and nav locks only when they change; catalog changes still rebuild', () => {
  const f = paintFixture();
  assert.deepEqual(f.since(() => f.screen.update({ ...f.view, handle: 'Renamed#1234' })), { 'v2-top-bar': 1 });
  assert.deepEqual(f.since(() => f.screen.update({ ...f.view, handle: 'Renamed#1234', paid: false })).hasOwnProperty('v2-nav-search'), false);
  assert.equal(Boolean(f.find('v2-nav-search').locked), false); assert.equal(Boolean(f.find('v2-nav-library').locked), false);
  assert.equal(f.find('foryou-recommended').locked, false, 'downgrade never locks music cards');
  const before = f.find('daily');
  f.screen.update({ ...f.view, handle: 'Renamed#1234', paid: false, daily: { ...f.view.daily, name: 'Changed daily' } });
  assert.notEqual(f.find('daily'), before, 'real metadata change rebuilds');
  f.find('daily').onSelect(); assert.equal(f.calls.at(-1)[0], 'selectPlaylist');
  f.dispose();
});

test('a pending card cover that completes later still appears; Library cards keep their own null cover', () => {
  const f = paintFixture(), decoded = { complete: true, naturalWidth: 640, width: 640 };
  // Host imageFor returns null while decoding, then the decoded image on the next update.
  const pending = { ...f.view, cards: f.view.cards.map((card, i) => i === 1 ? { ...card, coverImage: null } : card),
    library: [{ id: 'lib-1', name: 'Downloaded song', coverImage: null }] };
  f.screen.update(pending);
  const card = f.find('foryou-popular'), library = f.find('home-library-lib-1');
  assert.ok(card && library);
  const done = { ...pending, cards: pending.cards.map((c, i) => i === 1 ? { ...c, coverImage: decoded } : c) };
  assert.deepEqual(f.since(() => f.screen.update(done)), { 'foryou-popular': 1 });
  assert.equal(f.find('foryou-popular'), card); assert.equal(card.cover, decoded);
  // The painted card draws the current host data (the decoded cover), not a stale copy.
  const drawn = [];
  card.draw(new Proxy({ measureText: s => ({ width: String(s).length * 7 }), drawImage: img => drawn.push(img) },
    { get: (o, k) => k in o ? o[k] : () => {} }), card.w, card.h, card);
  assert.ok(drawn.includes(decoded));
  f.dispose();
});
