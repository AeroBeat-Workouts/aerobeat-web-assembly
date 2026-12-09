#!/usr/bin/env node
// FUTURE COMMAND — run from this worktree ONLY after parent's runtime GO:
// AEROBEAT_R6_ENDPOINT_FILE='<assigned Playwright endpoint file>' \
// AEROBEAT_R6_QA_URL='<existing real app URL>' \
// AEROBEAT_R7_EQUIPMENT_OUT='<fresh nonexistent output directory>' \
// AEROBEAT_R7_EQUIPMENT_REFERENCES='<untouched concept B directory>' \
// node scripts/capture-ghosts-r7-equipment.mjs
// Optional AEROBEAT_R7_EQUIPMENT_BASELINE_ONLY=1: BEFORE-only raws; no AFTER/diffs.
// Required refs: b-contour-flow.png, b-contour-boxing.png, original 1024x1024 PNGs.
// Required same-side untouched front crops: flow-left.png, flow-right.png, boxing-left.png, boxing-right.png.
// Diagnostic only. Never launch a browser, score, resample or substitute missing assets.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,copyFile,constants} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';

if(process.argv.includes('--help')){
  console.log('Capture the existing assigned R7 app; never starts a browser/server. Required env: AEROBEAT_R6_ENDPOINT_FILE, AEROBEAT_R6_QA_URL, AEROBEAT_R7_EQUIPMENT_OUT (fresh), AEROBEAT_R7_EQUIPMENT_REFERENCES (untouched B body-front refs/crops). Optional AEROBEAT_R7_EQUIPMENT_BASELINE_ONLY=1 retains the original BEFORE-only path. AEROBEAT_R7_REFERENCE_PROTOTYPES_ONLY=1 captures CURRENT remodeled body + selected new reference props using API variant before, no after/diff claim; optional AEROBEAT_R7_EQUIPMENT_MODES=flow|boxing|both|flow,boxing (default both; only with reference flag). 40 raws per mode. B is BODY FRONT context ONLY, NOT new-prop fidelity reference; author product views remain separate art evidence. All existing error/return gates remain.');
  process.exit(0);
}
const referencePrototypesOnly=process.env.AEROBEAT_R7_REFERENCE_PROTOTYPES_ONLY==='1';
const modesInput=process.env.AEROBEAT_R7_EQUIPMENT_MODES;
assert.ok(modesInput===undefined||referencePrototypesOnly,'AEROBEAT_R7_EQUIPMENT_MODES requires AEROBEAT_R7_REFERENCE_PROTOTYPES_ONLY=1');
const modes=modesInput===undefined||modesInput==='both'?['flow','boxing']:modesInput.split(',').map(mode=>mode.trim());
assert.ok(modes.length>0&&new Set(modes).size===modes.length&&modes.every(mode=>['flow','boxing'].includes(mode)),'Equipment modes must be a nonempty unique subset of flow,boxing (or both)');
const required=name=>{assert.ok(process.env[name],`Required environment: ${name}`);return process.env[name];};
const endpointFile=required('AEROBEAT_R6_ENDPOINT_FILE');
const url=required('AEROBEAT_R6_QA_URL');
const out=resolve(required('AEROBEAT_R7_EQUIPMENT_OUT'));
const references=resolve(required('AEROBEAT_R7_EQUIPMENT_REFERENCES'));
const baselineOnly=referencePrototypesOnly||process.env.AEROBEAT_R7_EQUIPMENT_BASELINE_ONLY==='1';
const views=['front','side','top','threeQuarter'];
const regions=[{hand:null,region:'context'},...['hand','forearm'].flatMap(region=>['left','right'].map(hand=>({hand,region})))];
const capturesPerVariant=2*modes.length*views.length*regions.length;
await mkdir(out); // Deliberately refuse an existing directory, including previous failed runs.
const result={diagnosticOnly:true,scoring:false,artAcceptance:false,baselineOnly,views,
  ...(referencePrototypesOnly?{referencePrototypesOnly:true,modes}:{}),
  variantLabels:referencePrototypesOnly?{before:'CURRENT remodeled body + selected new reference props'}:{before:'Actual002 BEFORE / old002 attachments',after:'Remodeled AFTER / corrected attachments'},
  scope:referencePrototypesOnly?'CURRENT remodeled body + selected new reference props; API variant before is a single current input, NOT old002 or a before/after comparison. Untouched Concept B is BODY FRONT context ONLY, NOT new-prop fidelity reference. Product four-view references remain separate author art-critic evidence. Side/top/threeQuarter are diagnostics, not contact certification. rigLeft=imageLeft.':'Concept B is FRONT ONLY; side/top/threeQuarter establish 3D plausibility, not ground truth or hidden-contact certification. rigLeft=imageLeft.',
  expectedCaptures:capturesPerVariant*(baselineOnly?1:2),captureComplete:false,matchedCameraPairs:0,
  references:[],captures:[],restorations:[],errors:[],contextsClosed:false,browserClosed:false};
let browser,context,page,fullbodyCamera,endpoint='';
const clean=e=>{const text=String(e?.stack??e);return endpoint?text.replaceAll(endpoint,'[assigned endpoint]'):text;};
const fail=e=>{result.errors.push(clean(e));process.exitCode=1;};
const pngSize=bytes=>{
  assert.deepEqual(bytes.subarray(0,8),Buffer.from([137,80,78,71,13,10,26,10]),'Original PNG required');
  assert.equal(bytes.toString('ascii',12,16),'IHDR');
  return [bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
};
const fullbody=d=>{
  assert.equal(d.diagnosticHandCamera,null);assert.equal(d.orbiting,false);assert.equal(d.orbitRadians,0);
  assert.equal(d.camera.position[0],0);assert.equal(d.camera.position[2],-7);
  assert.ok(Math.abs(d.camera.position[1]-1.65)<1e-6);
  assert.deepEqual(d.camera.target,[0,1.65,0]);assert.equal(d.camera.fov,30);assert.equal(d.camera.lockedFront,true);
  if(fullbodyCamera)assert.deepEqual(d.camera,fullbodyCamera);
  else fullbodyCamera=structuredClone(d.camera);
};
function validateReferenceSelection(d){
  if(!referencePrototypesOnly)return;
  assert.deepEqual(d.variants.available,['before'],'Reference capture requires one CURRENT body input, not a comparison');
  assert.equal(d.variants.current,'before');
  const gear=d.gameEquipment;
  for(const mode of modes){
    const [role,id,originalSha]=mode==='flow'?['flow-saber','flow-saber/flow-saber-v1','ed4fce456f4b665f5d3589861a2233b6c67becd86a0fcf5765bb5f48289f40d3']:['boxing-glove','boxing-glove/boxing-glove-v1','1012d4677617ec41180e22771b3f8427e995e16d7a6f80b9e52b30cd0b8bcd20'];
    const selected=gear?.referenceEquipment?.selected.find(asset=>asset.role===role);
    assert.ok(selected?.privatePrototype===true,`Selected PRIVATE ${role} required`);
    assert.equal(selected.id,id);assert.match(selected.sha256,/^[a-f0-9]{64}$/);
    assert.notEqual(selected.sha256,originalSha,`Original pinned ${role} cannot stand in for a new reference prop`);
    assert.equal(gear.shas[id],selected.sha256,'Description must match the actual selected catalog hash');
    assert.ok(gear.loadedIds.includes(id),'Selected reference prop must actually be loaded');
  }
  const cuffs=gear.referenceEquipment.selected.filter(asset=>asset.role==='boxing-glove'&&asset.skinLod);
  if(cuffs.length){
    assert.equal(cuffs.length,4,'All four approved static cuff variants are required');
    for(const asset of cuffs){assert.equal(gear.shas[asset.id],asset.sha256);assert.ok(gear.loadedIds.includes(asset.id));}
    if(gear.enabled&&d.mode==='boxing'){
      assert.equal(gear.activeGloveModels.length,2);
      for(const hand of ['left','right']){
        const expected=cuffs.find(asset=>asset.skinLod===d.lod&&asset.hand===hand);
        assert.ok(expected,'Matching body-detail/hand cuff required');
        assert.deepEqual(gear.activeGloveModels.find(asset=>asset.hand===hand),{id:expected.id,sha256:expected.sha256,skinLod:d.lod,hand});
      }
    }else assert.deepEqual(gear.activeGloveModels,[],'No stale cuff model may remain enabled');
  }
}
const restore=async label=>{
  const row={label,pass:false};result.restorations.push(row);
  row.description=await page.evaluate(()=>window.__ghostR5.setHandCloseup(null));
  validateReferenceSelection(row.description);fullbody(row.description);row.pass=true;
};
// Retain build/factory/state descriptions, but reduce GPU streams in-page (no geometry dumps).
const inspect=()=>{
  const api=window.__ghostR5,s=api.getUploadedStreams();
  return {description:api.describe(),upload:{streamParity:s.streamParity,baseStreamParity:s.baseStreamParity,
    indexParity:s.indexParity,jointCount:s.jointNames?.length,paletteLength:s.palette.length,handMorph:s.handMorph}};
};
const validate=(state,lod,mode,variant)=>{
  const {description:d,upload:u}=state;
  validateReferenceSelection(d);
  assert.equal(d.error,null);assert.equal(d.rig,'standard-v1');
  assert.equal(d.rendererRevision,'1a45a04246db69e57af34d0e3fe9082f29d8eb17');
  assert.equal(d.assets[lod].boneCount,31);assert.equal(d.bodyPoseSource,'authored-rotation-clip');
  assert.equal(d.style,'mesh');assert.equal(d.lod,lod);assert.equal(d.mode,mode);
  assert.equal(d.orbiting,false);assert.equal(d.comparison,false);assert.equal(d.solidMask,false);
  assert.equal(d.renderSettings.width,1024);assert.equal(d.renderSettings.height,1024);
  assert.equal(d.renderSettings.pixelRatio,1);assert.equal(d.renderSettings.antialias,false);
  assert.ok(d.variants.available.includes('before'),referencePrototypesOnly?'CURRENT body input required':'Actual002 before variant required');
  if(!baselineOnly)assert.ok(d.variants.available.includes('after'),'Actual remodeled after variant missing; no relabelling allowed');
  assert.equal(d.variants.current,variant);
  const gear=d.gameEquipment;
  assert.equal(gear.assetMode,'glb');assert.equal(gear.instanceCount,2);
  assert.ok(gear.loadedIds?.length>0,'Loaded actual equipment IDs required');
  assert.ok(gear.shas&&Object.keys(gear.shas).length>0,'Pinned equipment SHA facts required');
  assert.ok(gear.state!=null,'Actual SDK equipment state required');
  for(const key of ['positions','normals','joints','weights'])assert.equal(u.streamParity[key],true,`Upload ${key}`);
  for(const key of ['positions','normals','indices','joints','weights'])assert.equal(u.baseStreamParity[key],true,`Original base ${key}`);
  assert.equal(u.indexParity,true);assert.equal(u.jointCount,31);assert.equal(u.paletteLength,512);
  assert.equal(u.handMorph.weightsMatchMode,true);
  assert.deepEqual([...u.handMorph.targetNames].sort(),['fist','grip']);
  assert.deepEqual(u.handMorph.weights,u.handMorph.targetNames.map(n=>n===(mode==='flow'?'grip':'fist')?1:0));
};
try{
  await mkdir(join(out,'references'));
  for(const mode of modes)for(const name of [`b-contour-${mode}.png`,...(referencePrototypesOnly?[]:[`${mode}-left.png`,`${mode}-right.png`])]){
    const requiredRef=name.startsWith('b-contour-');let bytes;
    bytes=await readFile(join(references,name));
    const size=pngSize(bytes);if(requiredRef)assert.deepEqual(size,[1024,1024],`${name} must be original full 1024 PNG`);
    const file=`references/${name}`;
    await copyFile(join(references,name),join(out,file),constants.COPYFILE_EXCL);
    assert.deepEqual(await readFile(join(out,file)),bytes,'Reference copy must retain exact source bytes');
    result.references.push({file,size,frontOnly:true,untouchedBytes:true,...(referencePrototypesOnly?{purpose:'BODY FRONT context only; NOT new-prop fidelity reference'}:{})});
  }
  endpoint=(await readFile(endpointFile,'utf8')).trim();assert.ok(endpoint,'Empty assigned endpoint');
  const {chromium}=createRequire('/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/package.json')('playwright');
  browser=await chromium.connect(endpoint);
  context=await browser.newContext({viewport:{width:1024,height:1024},deviceScaleFactor:1});
  page=await context.newPage();
  page.on('pageerror',fail);page.on('console',m=>{if(m.type()==='error')fail(m.text());});
  page.on('response',r=>{if(r.status()>=400)fail(`${r.status()} ${r.url()}`);});
  page.on('requestfailed',r=>fail(`${r.url()} ${r.failure()?.errorText}`));
  assert.equal((await page.goto(url,{waitUntil:'load',timeout:60000})).status(),200);
  await page.waitForFunction(()=>window.__ghostR5?.ready||window.__ghostR5?.error);
  assert.equal(await page.evaluate(()=>window.__ghostR5.error),null);
  result.initialDescription=await page.evaluate(()=>window.__ghostR5.describe());
  validateReferenceSelection(result.initialDescription);
  for(const lod of ['low','high'])for(const mode of modes){
    const cameras=new Map();
    // Complete BEFORE first for this mode/LOD: the runtime primes variant-independent cameras.
    for(const variant of baselineOnly?['before']:['before','after']){
      await page.evaluate(async({lod,mode,variant})=>{
        const a=window.__ghostR5;
        await a.setHandCloseup(null);await a.pause(true);await a.setComparison(false);
        await a.setStyle('mesh');await a.setVariant(variant);await a.setLod(lod);await a.setMode(mode);
        await a.setSolidMask(false);await a.setEquipment(true);
      },{lod,mode,variant});
      const initial=await page.evaluate(inspect);validate(initial,lod,mode,variant);fullbody(initial.description);
      for(const view of views)for(const {hand,region} of regions){
        const key=`${mode}-${lod}-${hand??'both'}-${view}-${region}`;
        const file=`${referencePrototypesOnly?'current':variant}-${key}.png`;
        const crop=`references/${mode}-${hand}.png`;
        const reference=!referencePrototypesOnly&&region==='hand'&&result.references.some(r=>r.file===crop)?crop:`references/b-contour-${mode}.png`;
        const row={variant,mode,lod,hand,view,region,key,file,reference,captured:false};result.captures.push(row);
        try{
          await page.evaluate(({hand,view,region})=>window.__ghostR5.setEquipmentView(hand,view,region),{hand,view,region});
          const state=await page.evaluate(inspect);validate(state,lod,mode,variant);
          row.description=state.description;row.upload=state.upload;
          const diagnostic=state.description.diagnosticHandCamera;
          assert.equal(diagnostic.hand,hand);assert.equal(diagnostic.view,view);assert.equal(diagnostic.region,region);
          assert.equal(state.description.camera.lockedFront,false);
          assert.deepEqual(diagnostic.up,view==='top'?[0,0,1]:[0,1,0]);
           assert.deepEqual(state.description.camera.target,diagnostic.target);
          if(variant==='before')cameras.set(key,structuredClone(state.description.camera));
          else{
            assert.ok(cameras.has(key),'Missing baseline-first camera');
            assert.deepEqual(state.description.camera,cameras.get(key),`Before/after camera changed: ${key}`);
            row.cameraIdenticalToBefore=true;result.matchedCameraPairs++;
          }
          const canvas=await page.locator('#model').evaluate(c=>({width:c.width,height:c.height,dpr:devicePixelRatio,png:c.toDataURL('image/png')}));
          assert.deepEqual([canvas.width,canvas.height,canvas.dpr],[1024,1024,1]);
          assert.ok(canvas.png.startsWith('data:image/png;base64,'));
          const bytes=Buffer.from(canvas.png.split(',')[1],'base64');assert.deepEqual(pngSize(bytes),[1024,1024]);
          await writeFile(join(out,file),bytes,{flag:'wx'});row.captured=true;
        }finally{await restore(file);}
      }
    }
  }
  result.captureComplete=result.captures.length===result.expectedCaptures&&result.captures.every(r=>r.captured);
  assert.equal(result.matchedCameraPairs,baselineOnly?0:capturesPerVariant);
}catch(e){fail(e);}
finally{
  if(page){
    try{await restore('final');}catch(e){fail(e);}
    try{result.finalDescription=await page.evaluate(()=>window.__ghostR5.setEquipment(false));
      validateReferenceSelection(result.finalDescription);
      assert.equal(result.finalDescription.gameEquipment.instanceCount,0);result.equipmentDisabled=true;
    }catch(e){fail(e);}
  }
  if(context){try{await context.close();result.contextsClosed=true;}catch(e){fail(e);}}
  if(browser){try{await browser.close();result.browserClosed=true;}catch(e){fail(e);}}
  result.restorationComplete=result.restorations.length>0&&result.restorations.every(r=>r.pass);
  // PIL is an existing optional system tool, never installed by this script. Missing PIL fails panels clearly.
  if(result.captureComplete&&result.errors.length===0){
    const helper=join(dirname(fileURLToPath(import.meta.url)),'ghosts-r7-equipment-panels.py');
    const panels=spawnSync('python3',[helper,out],{input:JSON.stringify(result),encoding:'utf8',maxBuffer:4*1024*1024});
    result.panelProcess={status:panels.status,stderr:panels.stderr??''};
    try{if(panels.error)throw panels.error;assert.equal(panels.status,0,panels.stderr);result.panels=JSON.parse(panels.stdout);}
    catch(e){fail(e);}
  }
  result.captureChecksPassed=result.captureComplete&&result.restorationComplete&&result.equipmentDisabled===true&&
    result.contextsClosed&&result.browserClosed&&result.errors.length===0&&!!result.panels;
  await writeFile(join(out,'result.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  if(!result.captureChecksPassed)process.exitCode=1;
}
