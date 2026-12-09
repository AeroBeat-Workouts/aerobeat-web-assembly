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
const assetRoot=resolve(process.env.AEROBEAT_R5_EQUIPMENT_ASSETS??resolve(renderer,`assets/gameplay/${base.gameplayAssetReleaseVersion}`));
const saber=resolve(assetRoot,'flow-saber/flow-saber-v1.glb'),glove=resolve(assetRoot,'boxing-glove/boxing-glove-v1.glb');
let sequence=0;
async function config(overrides={}){
  const env={AEROBEAT_R5_EQUIPMENT:'1',AEROBEAT_R5_EQUIPMENT_ASSETS:assetRoot,AEROBEAT_R5_REFERENCE_SABER:undefined,AEROBEAT_R5_REFERENCE_GLOVE:undefined,AEROBEAT_R5_REFERENCE_GLOVE_VARIANTS:undefined,AEROBEAT_R5_REFERENCE_SABER_GRIP_DISTANCE:undefined,...overrides};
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

test('explicit saber grip distance validates, defaults and clears inherited CLI state',async()=>{
  for(const [input,expected] of [[undefined,.09],['0',0],['.123',.123]]){
    const result=await config({AEROBEAT_R5_REFERENCE_SABER:saber,AEROBEAT_R5_REFERENCE_SABER_GRIP_DISTANCE:input});
    assert.equal(JSON.parse(result.define.__GHOST_R5_REFERENCE_EQUIPMENT__).selected[0].gripDistanceGLB,expected);
  }
  for(const input of ['NaN','Infinity','-.1',''])await assert.rejects(config({AEROBEAT_R5_REFERENCE_SABER:saber,AEROBEAT_R5_REFERENCE_SABER_GRIP_DISTANCE:input}),/finite number >=0/);
  await assert.rejects(config({AEROBEAT_R5_REFERENCE_SABER_GRIP_DISTANCE:'.1'}),/requires --reference-saber/);
  const cli=readFileSync(resolve(root,'scripts/build-ghosts-r5-review.mjs'),'utf8');
  const apply=new Function('values','process',cli.slice(cli.indexOf('const gripDistance=values'),cli.indexOf("for(const prop of ['saber','glove'])")));
  const processState={env:{AEROBEAT_R5_REFERENCE_SABER_GRIP_DISTANCE:'.8'}};
  apply({},processState);assert.equal(processState.env.AEROBEAT_R5_REFERENCE_SABER_GRIP_DISTANCE,undefined);
  apply({'reference-saber':saber,'reference-saber-grip-distance':'.123'},processState);assert.equal(processState.env.AEROBEAT_R5_REFERENCE_SABER_GRIP_DISTANCE,'.123');
  assert.throws(()=>apply({'reference-saber-grip-distance':'.123'},processState),/requires --reference-saber/);
});

test('actual socket source seats reference grip and SDK glove origin/basis independent of body variant',async()=>{
  const require=createRequire(resolve(renderer,'package.json')),pc=await import(pathToFileURL(require.resolve('playcanvas/build/playcanvas/src/index.js')));
  const {AeroPlayCanvasRenderer}=await import(pathToFileURL(resolve(renderer,'src/renderer-facade.js')));
  const {equipmentConfigDefaults}=await import('../src/equipment-config-defaults.js');
  const {createResolvedEquipmentPose,saberCapsuleGeometry,gloveObbGeometry}=await import('@aerobeat/web-contracts');
  const source=readFileSync(resolve(root,'src/review/ghosts-r5.js'),'utf8');
  const stage=source.slice(source.indexOf('function stageGameEquipment(){'),source.indexOf('async function setVariant('));
  const joints=Object.fromEntries(['LeftHand','RightHand'].map((name,i)=>[name,new pc.Mat4().setTRS(new pc.Vec3(i?-.4:.4,1.3,.2),new pc.Quat().setFromEulerAngles(13,i?27:-19,8),pc.Vec3.ONE)]));
  const run=new Function('pc','referenceEquipment','equipmentConfigDefaults','posedJoint','mode','variant','createResolvedEquipmentPose','saberCapsuleGeometry','gloveObbGeometry',`let equipmentPoses=[],equipmentEnabled=true,gameEquipment={stageGameplayEquipment(){},equipmentDiagnostics:{assetMode:'glb'}},equipmentConfigIdentity={schema:'aerobeat/equipment_config_identity',version:1,algorithm:'sha256',value:'0'.repeat(64)};${stage};stageGameEquipment();return equipmentPoses;`);
  const poses=(mode,variant,selected)=>run(pc,selected?{selected}:null,equipmentConfigDefaults,name=>joints[name],mode,variant,createResolvedEquipmentPose,saberCapsuleGeometry,gloveObbGeometry);
  const world=(pose,local)=>new pc.Mat4().setTRS(new pc.Vec3(pose.anchor.x,pose.anchor.y,pose.anchor.z),new pc.Quat(pose.orientation.x,pose.orientation.y,pose.orientation.z,pose.orientation.w),new pc.Vec3(pose.scale,pose.scale,pose.scale)).transformPoint(local);
  const close=(a,b)=>assert.ok(a.distance(b)<1e-6,`${a.toString()} != ${b.toString()}`);
  for(const variant of ['before','after']){
    for(const distance of [0,.123])for(const pose of poses('flow',variant,[{role:'flow-saber',gripDistanceGLB:distance}])){
      const left=pose.role==='left_wrist',joint=joints[left?'LeftHand':'RightHand'];
      const childGrip=new pc.Quat().setFromEulerAngles(0,-90,0).transformVector(new pc.Vec3(0,0,-distance));
      close(world(pose,childGrip),joint.transformPoint(new pc.Vec3(left?.042:-.040,left?.073:.0735,0)).add(new pc.Vec3(1.5,0,0)));
      assert.equal(pose.scale,2);
    }
    for(const [index,pose] of poses('boxing',variant,[{role:'boxing-glove'}]).entries()){
      const joint=joints[index?'RightHand':'LeftHand'];
      close(world(pose,new pc.Vec3(0,0,.05)),joint.getTranslation().add(new pc.Vec3(1.5,0,0)));
      const facade=new AeroPlayCanvasRenderer(),rootEntity=new pc.Entity(),model=new pc.Entity(),key=`equipment/boxing-glove-v1:${pose.role}`;
      rootEntity.addChild(model);facade.gameplayAssetLoader.describe=()=>({state:'ready'});
      facade.equipmentPools.set(key,[rootEntity,model]);facade.acquireEquipmentGlbEntity=()=>model;facade.applyEquipmentGlbAppearance=()=>{};
      facade.stageGlove(pose.role,pose,'#ffffff',1);
      const relative=new pc.Mat4().mul2(joint.clone().invert(),model.getWorldTransform());
      close(relative.transformPoint(pc.Vec3.ZERO),pc.Vec3.ZERO);
      close(relative.transformVector(pc.Vec3.UP),new pc.Vec3(0,.75,0)); // Authored +Y stays Hand +Y, no legacy Z45.
      close(relative.transformVector(pc.Vec3.RIGHT),new pc.Vec3(0,0,-.75)); // Both thumb sides, child X mirror ONCE.
      close(relative.transformVector(new pc.Vec3(0,0,1)),new pc.Vec3(index?-.75:.75,0,0));
      close(rootEntity.getLocalScale(),new pc.Vec3(.75,.75,.75));
      assert.equal(model.getLocalScale().x,index?-1:1);assert.equal(pose.scale,.75);
      rootEntity.destroy();
    }
    for(const [index,pose] of poses('boxing','before',null).entries()){
      const base=equipmentConfigDefaults.boxing.perHand[index?'right':'left'],joint=joints[index?'RightHand':'LeftHand'];
      const oldFrame=new pc.Quat().mul2(new pc.Quat().setFromEulerAngles(0,index?-90:90,0),new pc.Quat().setFromEulerAngles(base.rotationEulerDeg.x,base.rotationEulerDeg.y,base.rotationEulerDeg.z));
      const q=new pc.Quat().mul2(new pc.Quat().setFromMat4(joint),oldFrame).normalize();
      for(const key of ['x','y','z','w'])assert.ok(Math.abs(pose.orientation[key]-q[key])<1e-12); // Contract normalizes once more.
      close(new pc.Vec3(pose.anchor.x,pose.anchor.y,pose.anchor.z),joint.getTranslation().add(new pc.Vec3(1.5,0,0)));
    }
  }
  for(const pose of poses('flow','before',null)){
    const left=pose.role==='left_wrist';
    close(world(pose,new pc.Vec3(.09,0,0)),joints[left?'LeftHand':'RightHand'].transformPoint(new pc.Vec3(left?.045:-.045,-.025,0)).add(new pc.Vec3(1.5,0,0)));
  }
});

test('private adapter reuses real SDK physical appearance; only saber glow tints and old equipment delegates',async()=>{
  const require=createRequire(resolve(renderer,'package.json')),pc=await import(pathToFileURL(require.resolve('playcanvas/build/playcanvas/src/index.js')));
  const {AeroPlayCanvasRenderer}=await import(pathToFileURL(resolve(renderer,'src/renderer-facade.js')));
  const app=readFileSync(resolve(root,'src/review/ghosts-r5.js'),'utf8');
  const start=app.indexOf('gameEquipment.applyEquipmentGlbAppearance=function(')+'gameEquipment.applyEquipmentGlbAppearance='.length;
  const body=app.slice(start,app.indexOf('\n      };',start)+8);
  const rendererInstance=new AeroPlayCanvasRenderer();let delegated=0;
  rendererInstance.applyEquipmentGlbAppearance=new Function('pc','selectedIds','originalAppearance',`return (${body});`)(pc,new Set(['flow-saber/flow-saber-v1','boxing-glove/boxing-glove-v1']),()=>delegated++);
  const materials=['shell','grip','glass','glow'].map(name=>{const m=new pc.StandardMaterial();m.name='mat/reference-'+name;m.diffuse.set(.9,.95,1);m.emissive.set(0,.3,.5);m.opacity=name==='glass'?.35:1;m.blendType=name==='glass'?pc.BLEND_NORMAL:pc.BLEND_NONE;m.depthWrite=name!=='glass';m.metalness=.7;m.gloss=.42;m.useLighting=true;m.useDynamicRefraction=name==='glass';m.refraction=name==='glass'?.88:0;m.refractionIndex=1/1.46;return m;});
  const entity={findComponents:()=>[{meshInstances:materials.map(material=>({material}))}]};
  rendererInstance.cloneAssetMaterials(entity);
  const records=rendererInstance.assetMaterials.get(entity);
  rendererInstance.applyEquipmentGlbAppearance(entity,'boxing-glove/boxing-glove-v1','#00ff00',1);
  for(const record of records){const m=record.meshInstance.material;assert.equal(m.useLighting,true);assert.equal(m.opacity,record.opacity);assert.equal(m.blendType,record.blendType);assert.equal(m.depthWrite,record.depthWrite);assert.equal(m.metalness,.7);assert.equal(m.gloss,.42);assert.deepEqual(m.diffuse,record.diffuse);assert.deepEqual(m.emissive,record.emissive);}
  rendererInstance.applyEquipmentGlbAppearance(entity,'flow-saber/flow-saber-v1','#00ff00',1);
  for(const record of records){if(record.name==='mat/reference-glow'){assert.equal(record.material.emissive.g,.5);assert.equal(record.material.emissive.b,0);}else assert.deepEqual(record.material.diffuse,record.diffuse);}
  const glass=records.find(record=>record.name==='mat/reference-glass').meshInstance.material;
  assert.equal(glass.useDynamicRefraction,true);assert.equal(glass.refraction,.88);assert.equal(glass.refractionIndex,1/1.46);assert.equal(glass.refractionMap,null);
  rendererInstance.applyEquipmentGlbAppearance(entity,'knee-pad/segmented-lightwrap-v1','#00ff00',1);assert.equal(delegated,1);
});

test('private camera enables real scene-color grab for authored transmission; original review does not',async()=>{
  const require=createRequire(resolve(renderer,'package.json')),pc=await import(pathToFileURL(require.resolve('playcanvas/build/playcanvas/src/index.js')));
  const app=readFileSync(resolve(root,'src/review/ghosts-r5.js'),'utf8');
  const line=app.split('\n').find(line=>line.includes('if(referenceEquipment)camera.camera.renderSceneColorMap='));
  assert.ok(line,'Private transmission camera request required');
  const configure=new Function('referenceEquipment','camera',line);
  const device=new pc.NullGraphicsDevice({width:1024,height:1024});
  const depth=new pc.Layer({id:pc.LAYERID_DEPTH,enabled:false}),layers=new pc.LayerComposition();layers.pushOpaque(depth);
  const camera=new pc.CameraComponent({app:{graphicsDevice:device,scene:{layers}}},new pc.Entity());
  try{
    configure(null,{camera});assert.equal(camera.renderSceneColorMap,false);assert.equal(depth.enabled,false);assert.equal(camera.camera.renderPassColorGrab,null);
    configure({selected:[{role:'flow-saber'}]},{camera});
    assert.equal(camera.renderSceneColorMap,true);assert.equal(depth.enabled,true);
    const pass=camera.camera.renderPassColorGrab;assert.ok(pass);assert.equal(pass.constructor.name,'FramePassColorGrab');
    pass.frameUpdate();assert.equal(device.scope.resolve('uSceneColorMap').value,pass.colorRenderTarget.colorBuffer);
    configure({selected:[{role:'flow-saber'}]},{camera});assert.equal(camera._renderSceneColorMap,1,'Supported setter must not leak repeated requests');
    camera.renderSceneColorMap=false;assert.equal(depth.enabled,false);
  }finally{camera.camera.destroy();device.destroy();}
});

test('actual SDK staging skips duplicate canonical halo only for selected reference saber',async()=>{
  const require=createRequire(resolve(renderer,'package.json')),pc=await import(pathToFileURL(require.resolve('playcanvas/build/playcanvas/src/index.js')));
  const {AeroPlayCanvasRenderer}=await import(pathToFileURL(resolve(renderer,'src/renderer-facade.js')));
  const app=readFileSync(resolve(root,'src/review/ghosts-r5.js'),'utf8');
  const line=app.split('\n').find(line=>line.includes("if(selectedIds.has('flow-saber/flow-saber-v1'))gameEquipment.acquireSaberGlow="));
  assert.ok(line,'Selected reference saber must suppress its duplicate canonical halo');
  const configure=new Function('selectedIds','gameEquipment',line),instance=new AeroPlayCanvasRenderer(),canonical=instance.acquireSaberGlow;
  configure(new Set(),instance);assert.equal(instance.acquireSaberGlow,canonical);
  configure(new Set(['boxing-glove/boxing-glove-v1']),instance);assert.equal(instance.acquireSaberGlow,canonical);
  configure(new Set(['flow-saber/flow-saber-v1']),instance);assert.notEqual(instance.acquireSaberGlow,canonical);
  instance.gameplayAssetLoader.describe=()=>({state:'ready'});
  instance.makeDetachedEntity=()=>{throw new Error('Legacy halo allocation is forbidden for selected new saber');};
  let appearanceCalls=0;instance.applyEquipmentGlbAppearance=()=>appearanceCalls++;
  for(const role of ['left_wrist','right_wrist']){
    const key=`equipment/flow-saber-v1:${role}`,root=new pc.Entity(),model=new pc.Entity();model.enabled=false;root.addChild(model);
    instance.equipmentPools.set(key,[root,model]);instance.acquireEquipmentGlbEntity=()=>model;
    instance.stageSaber(role,{anchor:{x:0,y:0,z:0},scale:2,orientation:{x:0,y:0,z:0,w:1}},'#00ff00',1);
    assert.equal(model._enabled,true,'Local enable flag; detached entities are not a live scene');assert.equal(root.getLocalScale().x,2);assert.equal(instance.equipmentPools.get(key).length,2);
    assert.equal(instance.equipmentDiagnostics.assetMode,'glb');root.destroy();
  }
  assert.equal(appearanceCalls,2,'Authored GLB appearance path still runs for both hands');
});

test('four cuff files use the existing byte-checked catalog with explicit hand/body-detail identities',async()=>{
  const temp=mkdtempSync(resolve(tmpdir(),'ghosts-cuffs-'));
  try{
    // Original SDK bytes are unit fixtures ONLY, never candidate-art/runtime evidence.
    for(const lod of ['high','low'])for(const hand of ['left','right'])writeFileSync(resolve(temp,`game-body-${lod}-${hand}.glb`),readFileSync(glove));
    const result=await config({AEROBEAT_R5_REFERENCE_GLOVE_VARIANTS:temp});
    const selected=JSON.parse(result.define.__GHOST_R5_REFERENCE_EQUIPMENT__).selected;
    assert.equal(selected.length,4);assert.equal(new Set(selected.map(a=>a.id)).size,4);
    const plugin=result.plugins[0],id=plugin.resolveId(resolve(renderer,'src/gameplay-assets.js'));
    const source=plugin.load(id).replaceAll(JSON.stringify(resolve(renderer,'src/gameplay-assets.js')+'?r5-original-catalog'),JSON.stringify(pathToFileURL(resolve(renderer,'src/gameplay-assets.js')).href));
    const catalog=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64')),files=emitted(result);
    assert.equal(catalog.gameplayAssets.length,base.gameplayAssets.length+3);
    for(const lod of ['high','low'])for(const hand of ['left','right']){
      const asset=selected.find(a=>a.skinLod===lod&&a.hand===hand);assert.ok(asset);
      assert.equal(asset.privatePrototype,true);assert.deepEqual(catalog.gameplayAssets.find(a=>a.id===asset.id),asset);
      const url=catalog.resolveGameplayAssetUrl(asset.id,'https://example.test/private/sdk/entry.js');
      assert.deepEqual(files.get(new URL(url).pathname.replace('/private/','')),readFileSync(glove));
    }
    await assert.rejects(config({AEROBEAT_R5_REFERENCE_GLOVE_VARIANTS:temp,AEROBEAT_R5_REFERENCE_GLOVE:glove}),/not both/);
    rmSync(resolve(temp,'game-body-low-right.glb'));
    await assert.rejects(config({AEROBEAT_R5_REFERENCE_GLOVE_VARIANTS:temp}),/ENOENT/);
    await assert.rejects(config({AEROBEAT_R5_REFERENCE_GLOVE_VARIANTS:temp,AEROBEAT_R5_EQUIPMENT:'0'}),/requires --equipment/);
  }finally{rmSync(temp,{recursive:true,force:true});}
});

test('actual SDK glove factory selects matching cuff, mirrors once and reuses bounded pools through detail switches',async()=>{
  const require=createRequire(resolve(renderer,'package.json')),pc=await import(pathToFileURL(require.resolve('playcanvas/build/playcanvas/src/index.js')));
  const {AeroPlayCanvasRenderer}=await import(pathToFileURL(resolve(renderer,'src/renderer-facade.js')));
  const source=readFileSync(resolve(root,'src/review/ghosts-r5.js'),'utf8');
  const install=new Function(source.slice(source.indexOf('function installReferenceGloveVariants('),source.indexOf('let equipmentPoses=[];'))+';return installReferenceGloveVariants;')();
  let lod='low',created=0;
  const variants=['high','low'].flatMap(skinLod=>['left','right'].map(hand=>({id:`unit-cuff-${skinLod}-${hand}`,sha256:`${skinLod}-${hand}`,skinLod,hand})));
  const instance=new AeroPlayCanvasRenderer();instance.hostedWorldRoot=new pc.Entity();
  instance.gameplayAssetLoader.describe=()=>({state:'ready'});
  instance.gameplayAssetLoader.resourceFor=id=>({instantiateRenderEntity(){created++;const entity=new pc.Entity(id);entity.loadedResourceId=id;return entity;}});
  const original=instance.acquireEquipmentGlbEntity;
  install(instance,[],()=>lod);assert.equal(instance.acquireEquipmentGlbEntity,original,'Old single-glove path is untouched');
  install(instance,variants,()=>lod);
  for(const next of ['low','high','low','high','low']){
    lod=next;
    for(const hand of ['left','right']){
      const role=`${hand}_wrist`,key=`equipment/boxing-glove-v1:${role}`;
      instance.stageGlove(role,{anchor:{x:0,y:0,z:0},scale:.75,orientation:{x:0,y:0,z:0,w:1}},'#ffffff',1);
      const model=instance.equipmentGlbEntities.get(key),expected=variants.find(a=>a.skinLod===lod&&a.hand===hand);
      assert.equal(model.loadedResourceId,expected.id);assert.deepEqual(model.referenceGloveVariant,expected);
      assert.equal(model.getLocalScale().x,hand==='right'?-1:1);assert.equal(model.getLocalPosition().z,.05);
      assert.equal(instance.equipmentPools.get(key)[0].getLocalScale().x,.75);
      assert.ok(instance.equipmentPools.get(key).length<=3,'Only two detail models per role');
    }
  }
  assert.equal(created,4,'No model growth across repeated detail changes');
  instance.destroyEquipmentPools();
  instance.stageGlove('left_wrist',{anchor:{x:0,y:0,z:0},scale:.75,orientation:{x:0,y:0,z:0,w:1}},'#ffffff',1);
  assert.equal(created,5,'Disposed pools do not reuse stale cached entities');
  lod='missing';assert.throws(()=>instance.acquireEquipmentGlbEntity('equipment/boxing-glove-v1:left_wrist','boxing-glove/boxing-glove-v1'),/Missing matching/);
  instance.destroyEquipmentPools();instance.worldRoot.destroy();
});
