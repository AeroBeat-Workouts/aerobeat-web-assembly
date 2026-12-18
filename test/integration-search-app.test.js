// @ts-check
// Actual normalized controller-to-app selection; source proof, not installed acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createSearchController} from '../src/integration/search-controller.js';
import {normalizeMap} from '@aerobeat/web-vendor-beatsaver';

const source=readFileSync(new URL('../src/integration/app.js',import.meta.url),'utf8');
const hooks=source.slice(source.indexOf('function getSearchController()'),source.indexOf('function selectPlaylist('));
const map=normalizeMap({id:'abc123',name:'Provider map name',
  versions:['a'.repeat(40),'b'.repeat(40)].map(hash=>({hash,
    downloadURL:`https://example.test/${hash}.zip`,coverURL:'https://example.test/actual-selected-cover.jpg'})),
  metadata:{songName:'Provider song',songAuthorName:'Artist',levelAuthorName:'Mapper',bpm:128,duration:123}});
const version=map.versions[0];
function fixture(){
  const selected=[],calls=[];
  const context={vertical:{route:'search',error:''},round5Host:{active:true},
    game:{graph:{vendor:{async getMapById(id){assert.equal(id,map.mapId);return map;}}}},createSearchController,
    selectPlaylist(value){selected.push(value);},refreshRound5(){calls.push('refresh');}};
  vm.createContext(context);vm.runInContext(hooks,context);
  return {context,selected,calls};
}

test('actual normalized controller selection becomes one playable Preview with complete metadata',async()=>{
  const {context,selected}=fixture();
  assert.equal(Object.hasOwn(map,'metadata'),false,'the real normalized contract has no raw metadata object');
  const controller=context.getSearchController();
  await controller.highlight(map.mapId);
  controller.selectVersion(version.hash);
  const selection=controller.select();
  assert.equal(selection.map,map,'actual controller passes the normalized record unchanged');
  assert.equal(selected.length,1);
  const playlist=selected[0],song=playlist.maps[0];
  assert.equal(playlist.id,`beatsaver:ABC123@${version.hash}`);
  assert.equal(playlist.source,'beatsaver-search');
  assert.equal(playlist.name,'Provider song');assert.equal(playlist.owner,'Mapper');
  assert.equal(playlist.cover,'https://example.test/actual-selected-cover.jpg');
  assert.equal(playlist.maps.length,1);
  assert.equal(song.id,'ABC123');assert.equal(song.provider,'beatsaver');assert.equal(song.mapId,'ABC123');
  assert.equal(song.versionHash,'a'.repeat(40));
  assert.equal(song.cover,'https://example.test/actual-selected-cover.jpg');
  assert.equal(song.name,'Provider map name');assert.equal(song.songName,'Provider song');
  assert.equal(song.artist,'Artist');assert.equal(song.mapper,'Mapper');
  assert.equal(song.bpm,128);assert.equal(song.seconds,123);
});

test('standalone Preview keeps selected cover variants on both the playlist hero and song row',()=>{
  const {context,selected}=fixture();
  const coverVariants={ktx256:'https://example.test/art.256.ktx2',ktx512:'https://example.test/art.512.ktx2'};
  context.selectSearchResult({provider:'beatsaver',mapId:map.mapId,versionHash:version.hash,
    map:{...map,coverVariants},version});
  const [playlist]=selected;
  assert.deepEqual(playlist.coverVariants,coverVariants);
  assert.deepEqual(playlist.maps[0].coverVariants,coverVariants);
  assert.equal(playlist.cover,version.coverUrl);
});

test('an older version is rejected visibly, never silently generated as the latest version',async()=>{
  const {context,selected}=fixture();
  const controller=context.getSearchController();
  await controller.highlight(map.mapId);
  controller.selectVersion(map.versions[1].hash);
  controller.select();
  assert.equal(selected.length,0);
  assert.match(context.vertical.error,/Only the latest map version/);
});

test('actual app keeps one real SDK Search controller until menu destruction',()=>{
  const {context}=fixture();
  const first=context.getSearchController();
  assert.equal(context.getSearchController(),first);
  assert.equal(first.snapshot.query,'');assert.equal(first.snapshot.loading,false);
  assert.ok(source.includes('vertical.searchController?.dispose(); vertical.searchController = null;'));
  first.dispose();
});
