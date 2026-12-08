// Source/config regression only. Real authored-GLB stage/capture remains parent QA.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, realpathSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const root=new URL('../',import.meta.url).pathname;
const renderer=resolve(root,'../.ghosts-renderer');
const base=await import(pathToFileURL(resolve(renderer,'src/gameplay-assets.js')));
const assetRoot=resolve(root,'../aerobeat-web-assembly-menu-integration/.tmp/theme-snapshots/aerobeat-web-renderer/assets/gameplay/0.0.13');
const saber=resolve(assetRoot,'flow-saber/flow-saber-v1.glb'),glove=resolve(assetRoot,'boxing-glove/boxing-glove-v1.glb');
let sequence=0;
async function config(overrides={}){
  const env={AEROBEAT_R5_EQUIPMENT:'1',AEROBEAT_R5_EQUIPMENT_ASSETS:assetRoot,AEROBEAT_R5_REFERENCE_SABER:undefined,AEROBEAT_R5_REFERENCE_GLOVE:undefined,...overrides};
  const prior=Object.fromEntries(Object.keys(env).map(key=>[key,process.env[key]]));
  try{for(const [key,value] of Object.entries(env)){if(value===undefined)delete process.env[key];else process.env[key]=value;}
    return (await import(pathToFileURL(resolve(root,'vite.ghosts-r5.config.mjs')).href+'?test='+sequence++)).default;
  }finally{for(const [key,value] of Object.entries(prior)){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
}
function emitted(config){const result=new Map();for(const plugin of config.plugins)plugin.buildStart?.call({emitFile:asset=>result.set(asset.fileName,asset.source)});return result;}

test('absent overrides retain original catalog, metadata and byte-for-byte pinned assets',async()=>{
  const result=await config();assert.equal(result.plugins.length,1);
  assert.equal(JSON.parse(result.define.__GHOST_R5_REFERENCE_EQUIPMENT__),null);
  const files=emitted(result);
  for(const asset of base.gameplayAssets)assert.deepEqual(files.get(`assets/gameplay/${base.gameplayAssetReleaseVersion}/${asset.path}`),readFileSync(resolve(assetRoot,asset.path)));
});

test('one or both overrides share exactly one catalog across SDK relative imports and app alias',async()=>{
  for(const inputs of [{AEROBEAT_R5_REFERENCE_SABER:saber},{AEROBEAT_R5_REFERENCE_GLOVE:glove},{AEROBEAT_R5_REFERENCE_SABER:saber,AEROBEAT_R5_REFERENCE_GLOVE:glove}]){
    const result=await config(inputs),plugin=result.plugins[0],metadata=JSON.parse(result.define.__GHOST_R5_REFERENCE_EQUIPMENT__);
    const id=plugin.resolveId('./gameplay-assets.js',resolve(renderer,'src/gameplay-asset-loader.js'));
    assert.equal(id,plugin.resolveId(resolve(renderer,'src/gameplay-assets.js')));
    assert.equal(id,plugin.resolveId('./gameplay-assets.js',realpathSync(resolve(renderer,'src/gameplay-asset-loader.js'))),'Vite canonicalizes symlinked SDK importers');
    assert.equal(id,plugin.resolveId(realpathSync(resolve(renderer,'src/gameplay-assets.js'))));
    assert.equal(plugin.resolveId('./gameplay-assets.js',resolve(root,'src/unrelated.js')),undefined);
    const source=plugin.load(id).replaceAll(JSON.stringify(resolve(renderer,'src/gameplay-assets.js')+'?r5-original-catalog'),JSON.stringify(pathToFileURL(resolve(renderer,'src/gameplay-assets.js')).href));
    const catalog=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
    assert.equal(catalog.gameplayAssetInventorySha256,null);assert.equal(catalog.gameplayAssetProofSha256,null);
    assert.equal(metadata.baseSdk.inventorySha256,base.gameplayAssetInventorySha256);
    const files=emitted(result);
    for(const asset of catalog.gameplayAssets){
      assert.equal(catalog.gameplayAssetForRole(asset.role),asset);
      const url=catalog.resolveGameplayAssetUrl(asset.id,'https://example.test/private/sdk/entry.js');
      const path=new URL(url).pathname.replace('/private/','');
      assert.equal(createHash('sha256').update(files.get(path)).digest('hex'),asset.sha256);
      assert.equal(files.get(path).length,asset.bytes);
      if(!asset.privatePrototype)assert.deepEqual(asset,base.gameplayAssetForRole(asset.role));
    }
    assert.equal(metadata.selected.length,Object.keys(inputs).length);
  }
});

test('private references require equipment, valid GLBs and unchanged original pins',async()=>{
  await assert.rejects(config({AEROBEAT_R5_EQUIPMENT:'0',AEROBEAT_R5_REFERENCE_SABER:saber}),/requires --equipment/);
  await assert.rejects(config({AEROBEAT_R5_REFERENCE_SABER:resolve(root,'missing-reference.glb')}),/ENOENT/);
  const temp=mkdtempSync(resolve(tmpdir(),'ghosts-ref-'));
  try{
    const corrupt=resolve(temp,'corrupt.glb');writeFileSync(corrupt,Buffer.from('not a GLB'));
    await assert.rejects(config({AEROBEAT_R5_REFERENCE_GLOVE:corrupt}),/Invalid reference GLB/);
    for(const asset of base.gameplayAssets){const path=resolve(temp,asset.path);mkdirSync(dirname(path),{recursive:true});writeFileSync(path,readFileSync(resolve(assetRoot,asset.path)));}
    writeFileSync(resolve(temp,'flow-saber/flow-saber-v1.glb'),Buffer.alloc(6492));
    await assert.rejects(config({AEROBEAT_R5_EQUIPMENT_ASSETS:temp,AEROBEAT_R5_REFERENCE_SABER:saber}),/Pinned actual game asset mismatch: flow-saber/);
  }finally{rmSync(temp,{recursive:true,force:true});}
});

test('private adapter reuses real SDK physical appearance; only saber glow tints and old equipment delegates',async()=>{
  const require=createRequire(resolve(renderer,'package.json')),pc=await import(pathToFileURL(require.resolve('playcanvas/build/playcanvas/src/index.js')));
  const {AeroPlayCanvasRenderer}=await import(pathToFileURL(resolve(renderer,'src/renderer-facade.js')));
  const app=readFileSync(resolve(root,'src/review/ghosts-r5.js'),'utf8');
  const start=app.indexOf('gameEquipment.applyEquipmentGlbAppearance=function(')+'gameEquipment.applyEquipmentGlbAppearance='.length;
  const body=app.slice(start,app.indexOf('\n      };',start)+8);
  const rendererInstance=new AeroPlayCanvasRenderer();let delegated=0;
  rendererInstance.applyEquipmentGlbAppearance=new Function('pc','selectedIds','originalAppearance',`return (${body});`)(pc,new Set(['flow-saber/flow-saber-v1','boxing-glove/boxing-glove-v1']),()=>delegated++);
  const materials=['shell','grip','glass','glow'].map(name=>{const m=new pc.StandardMaterial();m.name='mat/reference-'+name;m.diffuse.set(.9,.95,1);m.emissive.set(0,.3,.5);m.opacity=name==='glass'?.35:1;m.blendType=name==='glass'?pc.BLEND_NORMAL:pc.BLEND_NONE;m.depthWrite=name!=='glass';m.metalness=.7;m.gloss=.42;m.useLighting=true;return m;});
  const entity={findComponents:()=>[{meshInstances:materials.map(material=>({material}))}]};
  rendererInstance.cloneAssetMaterials(entity);
  const records=rendererInstance.assetMaterials.get(entity);
  rendererInstance.applyEquipmentGlbAppearance(entity,'boxing-glove/boxing-glove-v1','#00ff00',1);
  for(const record of records){const m=record.meshInstance.material;assert.equal(m.useLighting,true);assert.equal(m.opacity,record.opacity);assert.equal(m.blendType,record.blendType);assert.equal(m.depthWrite,record.depthWrite);assert.equal(m.metalness,.7);assert.equal(m.gloss,.42);assert.deepEqual(m.diffuse,record.diffuse);assert.deepEqual(m.emissive,record.emissive);}
  rendererInstance.applyEquipmentGlbAppearance(entity,'flow-saber/flow-saber-v1','#00ff00',1);
  for(const record of records){if(record.name==='mat/reference-glow'){assert.equal(record.material.emissive.g,.5);assert.equal(record.material.emissive.b,0);}else assert.deepEqual(record.material.diffuse,record.diffuse);}
  rendererInstance.applyEquipmentGlbAppearance(entity,'knee-pad/segmented-lightwrap-v1','#00ff00',1);assert.equal(delegated,1);
});
