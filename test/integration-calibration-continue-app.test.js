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
function host({xr=false,cancelError=null}={}){
  const measured={source:xr?'xr':'webcam',status:'measured',fresh:true,tracking:true,calibrationId:'synthetic-measured-one',measuredProfile:{syntheticNativeCandidate:true}};
  let snapshot={...measured},now=1000,key='same';const calls=[];
  const ui={complete:true,busy:false,recalibrating:false,error:'',status:'Calibration complete.',generation:1,
    savedCommit:measured.calibrationId,native:snapshot,requestKey:'same',returning:false,framingOk:true,
    inGame:false,lastPoll:0,continueIntent:null};
  const vertical={route:xr?'setup-vr':'setup-webcam'},routes=[];
  const context=vm.createContext({calibrationUi:ui,vertical,state:{mode:'menu'},starting:false,auth:{athlete:null},
    menu:{xr:{active:xr}},Date:{now:()=>now},calibrationProfile:{inputMode:()=> xr?'vr':'webcam'},
    calibrationSource:()=> xr?'xr':'webcam',calibrationConfigurationKey:()=> key,
    // No camera/image is supplied in these native calibration-owner cases.
    game:{getBodyTrackingSnapshot:()=>({feed:null}),cancelBodyTracking:async()=>{},getBodyCalibrationSnapshot:()=>snapshot,getBodyFramingSnapshot:()=>({fresh:true,fullBodyVisible:true}),cancelBodyCalibration:async()=>{calls.push(['cancel']);if(cancelError)throw cancelError;}},
    refreshRound5:()=>{},showRound5:route=>{routes.push(route);vertical.route=route;},
    beginCalibrationSetup:()=>{throw new Error('unexpected new calibration');},
    persistCurrentBodyCalibration:async()=>false,applyAthlete:()=>{},say:text=>calls.push(['say',text]),message:String});
  vm.runInContext(['nativeCalibrationIsCurrent','hasSavedSetupCalibration','calibrationDisplayFrame','webcamView','pollCalibrationSetup','finishCalibrationSetup','releaseCalibrationVrEntry','cancelCalibrationSetup'].map(actual).join('\n'),context);
  const call=name=>vm.runInContext(`${name}()`,context);
  return {ui,vertical,routes,calls,call,changeConfiguration(){key='new-current';},set:patch=>{snapshot={...snapshot,...patch};},poll:()=>{now+=100;call('pollCalibrationSetup');},
    // Actual native pending DTO hides its public ID, but retains measuredProfile.
    lose:()=>{snapshot={...snapshot,status:'pending',fresh:false,tracking:false,calibrationId:null};},
    recover:()=>{snapshot={...snapshot,status:'measured',fresh:true,tracking:true,calibrationId:measured.calibrationId};}};
}

test('successful actual XR Continue clears poll ownership and cancels setup only after genuine currentness',()=>{
  const h=host({xr:true}),saved=h.ui.savedCommit;h.call('finishCalibrationSetup');
  assert.deepEqual(h.calls,[['cancel']]);assert.deepEqual(h.routes,['home']);assert.equal(h.ui.requestKey,null);assert.equal(h.ui.native,null);
  assert.equal(h.ui.savedCommit,saved);assert.equal(h.ui.complete,true);
  h.changeConfiguration();h.poll();assert.deepEqual(h.calls,[['cancel']]);assert.deepEqual(h.routes,['home'],'Home poll cannot restart a calibration owner');
});
test('actual XR Continue never cancels before its complete/busy/genuine-current guards succeed',()=>{
  for(const change of [h=>h.ui.complete=false,h=>h.ui.busy=true,h=>h.lose(),h=>h.set({tracking:false})]){
    const h=host({xr:true});change(h);h.call('finishCalibrationSetup');assert.deepEqual(h.calls,[]);assert.deepEqual(h.routes,[]);assert.equal(h.ui.requestKey,'same');
  }
});
test('successful webcam Continue preserves its existing framing owner and native view',()=>{
  const h=host(),native=h.ui.native;h.call('finishCalibrationSetup');
  assert.deepEqual(h.calls,[]);assert.deepEqual(h.routes,['home']);assert.equal(h.ui.requestKey,'same');assert.equal(h.ui.native,native);
});
test('XR finish uses normal cancellation error reporting without rearming the Home poll',async()=>{
  const h=host({xr:true,cancelError:new Error('setup owner stop failed')});h.call('finishCalibrationSetup');await Promise.resolve();
  assert.ok(h.calls.some(([kind,text])=>kind==='say'&&/setup owner stop failed/.test(text)));assert.equal(h.ui.requestKey,null);assert.equal(h.ui.native,null);
  h.changeConfiguration();h.poll();assert.deepEqual(h.routes,['home']);
});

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
