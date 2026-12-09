// CLI source/subprocess doubles only. No actual AWS, credentials or browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const fakeToken = 'source-test-only-owned-token';
function setup() {
  const root = mkdtempSync(path.join(tmpdir(), 'aerobeat-feature-cli-'));
  mkdirSync(path.join(root, 'scripts'));
  copyFileSync(new URL('../scripts/run-feature-proof.mjs', import.meta.url), path.join(root, 'scripts/run-feature-proof.mjs'));
  copyFileSync(new URL('../scripts/feature-proof-scenarios.mjs', import.meta.url), path.join(root, 'scripts/feature-proof-scenarios.mjs'));
  writeFileSync(path.join(root, 'scripts/workout-account-fixture.mjs'), `
import {appendFileSync} from 'node:fs';
const record = x => appendFileSync(process.env.TEST_TRACE, JSON.stringify(x)+'\\n');
export async function createOwnedWorkoutFixtures(options) {
  record({type:'create',options});
  if(process.env.TEST_SETUP_DELAY) { console.log('SOURCE_DOUBLE_READY'); await new Promise(resolve=>setTimeout(resolve,100)); }
  if(process.env.TEST_SETUP_FAIL) { record({type:'fixture-internal-cleanup'}); throw Object.assign(new Error('RAW '+process.env.AEROBEAT_WORKOUT_ACCOUNT_TOKEN), {cleanup:[{kind:'admin-on',athleteId:'owned-recovery-id',sub:'owned-test-sub',deleted:false,token:process.env.AEROBEAT_WORKOUT_ACCOUNT_TOKEN}]}); }
  return {actors:[{kind:'admin-on',token:${JSON.stringify(fakeToken)}}],cleanup:async()=>{
    record({type:'cleanup'});
    if(process.env.TEST_CLEANUP_FAIL) throw new Error('RAW '+process.env.AEROBEAT_WORKOUT_ACCOUNT_TOKEN);
    return [{kind:'admin-on',deleted:true}];
  }};
}`);
  writeFileSync(path.join(root, 'scripts/e2e-integration.mjs'), `
import {appendFileSync} from 'node:fs';
const record = x => appendFileSync(process.env.TEST_TRACE, JSON.stringify(x)+'\\n');
record({type:'driver',args:process.argv.slice(2),cwd:process.cwd(),hasToken:process.env.AEROBEAT_WORKOUT_ACCOUNT_TOKEN===${JSON.stringify(fakeToken)},ws:process.env.AEROBEAT_E2E_BROWSER_WS});
if(process.env.TEST_SIGNAL) {
  process.on('SIGTERM',()=>{record({type:'driver-stopped'});process.exit(0);});
  setInterval(()=>{},1000); console.log('SOURCE_DOUBLE_READY');
} else process.exitCode=Number(process.env.TEST_DRIVER_CODE??0);
`);
  return { root, clean: () => rmSync(root,{recursive:true,force:true}) };
}
async function run(fixture, args, extraEnv = {}, signal) {
  const trace = path.join(fixture.root, 'trace.jsonl');
  const env = { ...process.env, AEROBEAT_E2E_BROWSER_WS:'ws://127.0.0.1:9999/owned-test', AEROBEAT_WORKOUT_ACCOUNT_TOKEN:fakeToken,
    TEST_TRACE:trace, ...extraEnv };
  const child = spawn(process.execPath,[path.join(fixture.root,'scripts/run-feature-proof.mjs'),...args],{cwd:tmpdir(),env,stdio:['ignore','pipe','pipe']});
  let stdout='', stderr='';
  child.stdout.on('data',chunk=>{ stdout+=chunk; if(signal && stdout.includes('SOURCE_DOUBLE_READY')) { child.kill(signal); signal=null; } });
  child.stderr.on('data',chunk=>{stderr+=chunk;});
  const timer=setTimeout(()=>child.kill('SIGKILL'),10000);
  const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});
  clearTimeout(timer);
  const events=existsSync(trace)?readFileSync(trace,'utf8').trim().split('\n').filter(Boolean).map(line=>JSON.parse(line)):[];
  assert.ok(!stdout.includes(fakeToken)&&!stderr.includes(fakeToken),'secret env never logged');
  return {code,stdout,stderr,events};
}
const base = ['https://example.invalid/review/integration/','--today-daily=2026-12-09'];

test('default and help are inert, even with missing provider/browser prerequisites', async()=>{
  for(const args of [[],['--help']]) {
    const f=setup(); try {
      const r=await run(f,args,{AEROBEAT_E2E_BROWSER_WS:'',AEROBEAT_WORKOUT_ACCOUNT_TOKEN:''});
      assert.equal(r.code,0);assert.match(r.stdout,/Usage:/);assert.match(r.stdout,/six signed-in actors/);assert.match(r.stdout,/Fixed local profile is aerobeat/);assert.match(r.stdout,/browser runtime package is not that backend/);assert.deepEqual(r.events,[]);
    } finally {f.clean();}
  }
});

test('missing WS/clearance/token and unsupported cases fail before fixture or browser action', async()=>{
  for(const [args,env] of [
    [[...base,'--parent-go'],{AEROBEAT_E2E_BROWSER_WS:''}],
    [base,{}],
    [[...base,'--owned-token-cleared'],{AEROBEAT_WORKOUT_ACCOUNT_TOKEN:''}],
    [[...base,'--parent-go','--feature-proof=not-implemented'],{}],
    [[...base,'--parent-go','--local'],{}],
    [[...base,'--parent-go','--owned-token-cleared'],{}]
  ]) {
    const f=setup();try {const r=await run(f,args,env);assert.equal(r.code,1);assert.deepEqual(r.events,[]);}finally{f.clean();}
  }
});

test('create-owned forwards URL/scenario/time flags to one existing driver and finally cleans up',async()=>{
  const f=setup();try{
    const r=await run(f,[...base,'--parent-go','--feature-proof=mixed','--feature-proof-timeout-ms=500000','--daily-completion-timeout-ms=4000000'],{AEROBEAT_WORKOUT_VENDOR_ROOT:'/existing/vendor'});
    assert.equal(r.code,0);assert.deepEqual(r.events.map(e=>e.type),['create','driver','cleanup']);
    assert.equal(r.events[0].options.parentGo,true);assert.equal(r.events[0].options.vendorRoot,'/existing/vendor');
    const driver=r.events[1];assert.equal(driver.hasToken,true);assert.equal(driver.cwd,f.root);
    for(const arg of [...base,'--feature-proof=mixed','--feature-proof-timeout-ms=500000','--daily-completion-timeout-ms=4000000','--journey=workout-entitlements','--workout-account=admin-on','--workout-account-cleared','--round5-mode=vr']) assert.ok(driver.args.includes(arg),arg);
    assert.equal(driver.args.some(a=>a==='--parent-go'),false);
  }finally{f.clean();}
});

test('browser runtime cannot replace the backend default; explicit vendor root remains supported',async()=>{
  for(const [extra,expected] of [
    [{AEROBEAT_WORKOUT_VENDOR_ROOT:'',AEROBEAT_RUNTIME_PACKAGE:'/existing/runtime/package.json'},undefined],
    [{AEROBEAT_WORKOUT_VENDOR_ROOT:'/existing/vendor',AEROBEAT_RUNTIME_PACKAGE:'/existing/runtime/package.json'},'/existing/vendor']
  ]) {
    const f=setup();try {
      const r=await run(f,[...base,'--parent-go'],extra);assert.equal(r.code,0);
      assert.equal(r.events[0].options.vendorRoot,expected);
      assert.deepEqual(r.events.map(e=>e.type),['create','driver','cleanup']);
    } finally {f.clean();}
  }
});

test('one-hand LEFT/RIGHT and seated retain exact existing CLI keys and one owned driver',async()=>{
  for(const scenarios of ['one-handed-left','one-handed-right','seated','one-handed-left,one-handed-right,seated']) {
    const f=setup();try {
      const flag=`--feature-proof=${scenarios}`;
      const r=await run(f,[...base,'--owned-token-cleared',flag]);
      assert.equal(r.code,0,r.stderr);assert.deepEqual(r.events.map(e=>e.type),['driver']);
      assert.equal(r.events[0].args.filter(a=>a.startsWith('--feature-proof=')).length,1);
      assert.ok(r.events[0].args.includes(flag));assert.ok(r.events[0].args.includes('--round5-mode=vr'));
    }finally{f.clean();}
  }
});

test('cleared external token runs only requested admin without provisioning or deleting externally owned account',async()=>{
  const f=setup();try{
    const r=await run(f,[...base,'--owned-token-cleared']);assert.equal(r.code,0);
    assert.deepEqual(r.events.map(e=>e.type),['driver']);assert.equal(r.events[0].hasToken,true);
    assert.ok(r.events[0].args.includes('--feature-proof=knees,mixed'));
  }finally{f.clean();}
});

test('driver failure and cleanup failure retain failure status without raw secret errors',async()=>{
  for(const env of [{TEST_DRIVER_CODE:'7'},{TEST_CLEANUP_FAIL:'1'}]) {
    const f=setup();try{
      const r=await run(f,[...base,'--parent-go'],env);assert.equal(r.code,1);
      assert.deepEqual(r.events.map(e=>e.type),['create','driver','cleanup']);
      if(env.TEST_CLEANUP_FAIL)assert.match(r.stderr,/REQUIRES_RECONCILIATION/);
    }finally{f.clean();}
  }
});

test('setup failure stays secret-safe; signal during setup waits for fixture then cleans without launching driver',async()=>{
  for(const env of [{TEST_SETUP_FAIL:'1'},{TEST_SETUP_DELAY:'1'}]) {
    const f=setup();try{
      const r=await run(f,[...base,'--parent-go'],env,env.TEST_SETUP_DELAY?'SIGTERM':undefined);
      assert.equal(r.code,env.TEST_SETUP_DELAY?143:1);
      assert.deepEqual(r.events.map(e=>e.type),env.TEST_SETUP_DELAY?['create','cleanup']:['create','fixture-internal-cleanup']);
      if(env.TEST_SETUP_FAIL) { assert.match(r.stdout,/owned-recovery-id/); assert.match(r.stderr,/REQUIRES_RECONCILIATION/); }
    }finally{f.clean();}
  }
});

test('SIGINT and SIGTERM stop driver before owned cleanup and return conventional interrupted status',async()=>{
  for(const [signal,code] of [['SIGINT',130],['SIGTERM',143]]) {
    const f=setup();try{
      const r=await run(f,[...base,'--parent-go'],{TEST_SIGNAL:'1'},signal);assert.equal(r.code,code);
      assert.deepEqual(r.events.map(e=>e.type),['create','driver','driver-stopped','cleanup']);
    }finally{f.clean();}
  }
});
