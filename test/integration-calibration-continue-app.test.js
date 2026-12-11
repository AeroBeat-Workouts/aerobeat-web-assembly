// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../src/integration/app.js',import.meta.url),'utf8');
function actual(name){
  let start=source.indexOf(`function ${name}(`);
  assert.ok(start>=0,`actual host function ${name}`);
  if(source.slice(start-6,start)==='async ')start-=6;
  const rest=source.slice(start);
  const next=/\n(?:async )?function /.exec(rest);
  return next?rest.slice(0,next.index):rest;
}
function host(){
  const measured={source:'webcam',status:'measured',fresh:true,tracking:true,calibrationId:'synthetic-measured-one',measuredProfile:{syntheticNativeCandidate:true}};
  let snapshot={...measured},now=1000;
  const ui={complete:true,busy:false,recalibrating:false,error:'',status:'Calibration complete.',generation:1,
    savedCommit:measured.calibrationId,native:snapshot,requestKey:'same',returning:false,framingOk:true,
    inGame:false,lastPoll:0,continueIntent:null};
  const vertical={route:'setup-webcam'},routes=[];
  const context=vm.createContext({calibrationUi:ui,vertical,state:{mode:'menu'},starting:false,auth:{athlete:null},
    menu:{xr:{active:false}},Date:{now:()=>now},calibrationProfile:{inputMode:()=> 'webcam'},
    calibrationSource:()=> 'webcam',calibrationConfigurationKey:()=> 'same',
    // No camera/image is supplied in these native calibration-owner cases.
    game:{getBodyTrackingSnapshot:()=>({feed:null}),cancelBodyTracking:async()=>{},getBodyCalibrationSnapshot:()=>snapshot,getBodyFramingSnapshot:()=>({fresh:true,fullBodyVisible:true}),cancelBodyCalibration:async()=>{}},
    refreshRound5:()=>{},showRound5:route=>{routes.push(route);vertical.route=route;},
    beginCalibrationSetup:()=>{throw new Error('unexpected new calibration');},
    persistCurrentBodyCalibration:async()=>false,applyAthlete:()=>{},say:()=>{},message:String});
  vm.runInContext(['nativeCalibrationIsCurrent','hasSavedSetupCalibration','calibrationDisplayFrame','webcamView','pollCalibrationSetup','finishCalibrationSetup','releaseCalibrationVrEntry','cancelCalibrationSetup'].map(actual).join('\n'),context);
  const call=name=>vm.runInContext(`${name}()`,context);
  return {ui,vertical,routes,call,set:patch=>{snapshot={...snapshot,...patch};},poll:()=>{now+=100;call('pollCalibrationSetup');},
    // Actual native pending DTO hides its public ID, but retains measuredProfile.
    lose:()=>{snapshot={...snapshot,status:'pending',fresh:false,tracking:false,calibrationId:null};},
    recover:()=>{snapshot={...snapshot,status:'measured',fresh:true,tracking:true,calibrationId:measured.calibrationId};}};
}

test('actual host preserves completed calibration and enabled Continue across temporary loss',()=>{
  const h=host();h.lose();h.poll();
  assert.equal(h.ui.complete,true);
  assert.equal(h.call('webcamView').continueEnabled,true);
  assert.deepEqual(h.routes,[]);
});
test('actual pending native candidate cannot substitute for a successful saved commit',()=>{
  const h=host();h.ui.savedCommit=null;h.lose();h.poll();
  assert.equal(h.ui.complete,false);assert.equal(h.call('webcamView').continueEnabled,false);
  h.call('finishCalibrationSetup');assert.deepEqual(h.routes,[]);
});
test('actual loss of the native candidate discards an already requested Continue',()=>{
  const h=host();h.lose();h.poll();h.call('finishCalibrationSetup');h.set({measuredProfile:null});h.poll();
  assert.equal(h.ui.continueIntent,null);assert.equal(h.ui.complete,false);
});
test('actual Continue retains intent, never readiness, and finishes exactly once on same-owner recovery',()=>{
  const h=host();h.lose();h.poll();h.call('finishCalibrationSetup');
  assert.ok(h.ui.continueIntent);assert.deepEqual(h.routes,[]);
  h.poll();assert.deepEqual(h.routes,[]);
  h.recover();h.poll();h.poll();
  assert.deepEqual(h.routes,['home']);assert.equal(h.ui.continueIntent,null);
});
test('actual host does not invent a Continue intent merely because tracking recovers',()=>{
  const h=host();h.lose();h.poll();h.recover();h.poll();assert.deepEqual(h.routes,[]);
});
test('actual host refuses unfinished, missing or changed saved calibration',()=>{
  for(const patch of [{measuredProfile:null},{calibrationId:'synthetic-other'},{source:'xr'},{status:'cancelled'}]){
    const h=host();h.lose();h.set(patch);h.poll();
    assert.equal(h.ui.complete,false);assert.equal(h.call('webcamView').continueEnabled,false);
    h.call('finishCalibrationSetup');assert.deepEqual(h.routes,[]);assert.equal(h.ui.continueIntent,null);
  }
});
test('actual queued Continue cannot replay after a calibration identity change',()=>{
  const h=host();h.lose();h.poll();h.call('finishCalibrationSetup');
  h.set({calibrationId:'synthetic-replacement'});h.poll();h.recover();h.poll();
  assert.equal(h.ui.continueIntent,null);assert.deepEqual(h.routes,[]);
});
test('actual queued Continue cannot replay after generation or route replacement',()=>{
  for(const change of [h=>{h.ui.generation++;},h=>{h.vertical.route='settings';}]){
    const h=host();h.lose();h.poll();h.call('finishCalibrationSetup');change(h);h.recover();h.poll();
    assert.equal(h.ui.continueIntent,null);assert.deepEqual(h.routes,[]);
  }
});
test('actual native-current requirement remains mandatory at the action boundary',()=>{
  const h=host();h.lose();h.call('finishCalibrationSetup');assert.deepEqual(h.routes,[]);
  h.recover();h.call('finishCalibrationSetup');assert.deepEqual(h.routes,['home']);
});
test('actual cancel invalidates pending intent and cannot navigate Home on later tracking',async()=>{
  const h=host();h.lose();h.poll();h.call('finishCalibrationSetup');
  await h.call('cancelCalibrationSetup');h.recover();h.poll();
  assert.equal(h.routes.includes('home'),false);assert.equal(h.ui.continueIntent,null);
});
