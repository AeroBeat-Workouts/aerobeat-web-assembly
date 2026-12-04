// Installed privacy/birthday owner proof. Fresh genuine Cognito actors in RAM only.
// Requires C4 actor window + explicit assigned Center browser; never launches a browser.
// AWS_PROFILE=aerobeat AEROBEAT_FRIENDS_PUBLIC_APPROVED=1 AEROBEAT_E2E_BROWSER_WS=ws://... node scripts/e2e-friends-owned-public.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const require = createRequire(new URL('../../aerobeat-vendor-aws/package.json', import.meta.url));
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, GetCommand, QueryCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
process.env.AWS_PROFILE ||= 'aerobeat'; process.env.AWS_REGION ||= 'us-east-1';
const doc = DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'us-east-1' }));
const API = 'https://api.aerobeat-workouts.com', pool = 'us-east-1_5vfqfRKzQ';
const target = 'https://www.aerobeat-workouts.com/review/integration/integration.html?v=0.1.3-86ce644e6757cbea';
const binding = { assembly: '972a9803', fingerprint: '86ce644e6757cbeaaab6370b9f0eea2c35c4ff0418fd6fc95409136d68cbde21', asset: 'integration-DzzWdjnM.js', sha256: 'f4bff697d0e160c2e40fa198227e8b9f336fc6b6c7d31fcf092356922e81e7d9', source: 'Integration/C4 served35 internal QA handoff; compiled web-api SDK is not the installed API service receipt', installedApiTuple: { service: '87ddd2b65948d28fefdfba4e8ec72ffc24388c6f', vendor: '88a7813e96dd25e8d67595ea383aebb1413e064a', lambdaCodeSha256: 'aJIrpcGdel84Uc8iweDiUvcKwJuu8p0sg0LisgNfC38=', workerEc2LaunchTemplate: 63, evidence: 'Backend owner actual read Dec4 13:57–13:58 ET; ghosts-installed-proof-87ddd2b.json. Owner receipt, not independently read by this runner; 63 is not a CFN template version.' } };
const run = `friends-${Date.now()}-${randomBytes(4).toString('hex')}`;
const out = resolve(process.env.AEROBEAT_FRIENDS_OUT || `.tmp/${run}`);
const actors = [], rows = new Map();
let before, failure, birthday, privacy, cleanup;
const counts = { http: 0, successfulHttp: 0 };
const aws = (...args) => { try { return JSON.parse(execFileSync('aws', [...args, '--output', 'json'], { encoding: 'utf8', stdio: ['ignore','pipe','pipe'], env: { ...process.env, AWS_PAGER: '' } }) || '{}'); } catch (e) { const code = String(e.stderr || '').match(/\((\w+)\)/)?.[1] || 'operation_failed'; throw Object.assign(new Error(`AWS ${args[0]} ${args[1]}: ${code}; private details withheld`), { code }); } };
const key = (table, k) => { rows.set(JSON.stringify([table,k]), [table,k]); return k; };
const get = async (table,k) => (await doc.send(new GetCommand({ TableName:table, Key:k, ConsistentRead:true }))).Item;
async function query(table,name,value) { let start, all=[]; do { const r=await doc.send(new QueryCommand({ TableName:table, ConsistentRead:true, KeyConditionExpression:'#p=:p', ExpressionAttributeNames:{'#p':name}, ExpressionAttributeValues:{':p':value}, ExclusiveStartKey:start })); all.push(...(r.Items||[])); start=r.LastEvaluatedKey; } while(start); return all; }
function profile(p) { if (p?.code) key('aerobeat-social',{pk:`code#${p.code.replace('-','')}`,sk:'key'}); if(p?.handle) key('aerobeat-social',{pk:`handle#${(p.number ? `${p.handle}#${p.number}` : p.handle).toLowerCase()}`,sk:'key'}); }
async function call(method,path,a,body) {
  counts.http++;
  const r=await fetch(API+path,{method,headers:{'content-type':'application/json',authorization:`Bearer ${a.token}`},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(20000)});
  assert.equal(r.status,200,`${a.kind} ${method} ${path}: HTTP${r.status}; body withheld`);
  const b=await r.json(); counts.successfulHttp++;
  if(path==='/v1/friends/me'||path==='/v1/me/age') profile(b.profile||b);
  console.log(`PASS owned ${a.kind} ${method} ${path} HTTP200`); return b;
}
async function flags() { const v=(await get('aerobeat-meta',{pk:'settings'}))?.values||{}; return { email:v['notify.email.enabled']??false,sms:v['notify.sms.enabled']??false }; }
async function preflight() {
  const r=await fetch(target,{signal:AbortSignal.timeout(20000)}); assert.equal(r.status,200);
  const html=await r.text(); assert.ok(html.includes(binding.asset),'exact served35 entry asset');
  const asset=new URL(`assets/${binding.asset}`,target);
  const js=await fetch(asset,{signal:AbortSignal.timeout(20000)}); assert.equal(js.status,200);
  const bytes=Buffer.from(await js.arrayBuffer()); assert.equal(createHash('sha256').update(bytes).digest('hex'),binding.sha256,'exact served35 JS bytes');
  assert.equal(bytes.length,3953238,'exact supplied asset length');
  console.log('PASS actual served35 explicit HTML, JS length and SHA256 binding');
  return {target,...binding,bytes:bytes.length,observed:new Date().toISOString()};
}
async function make(kind,clientId,date) {
  const a={kind,email:`e2e-${run}-${kind}@aerobeat-workouts.com`};
  const made=aws('cognito-idp','admin-create-user','--user-pool-id',pool,'--username',a.email,'--message-action','SUPPRESS','--user-attributes',JSON.stringify([{Name:'email',Value:a.email},{Name:'email_verified',Value:'true'}]));
  actors.push(a); a.sub=made.User.Attributes.find(x=>x.Name==='sub').Value;
  const password=`Qa-${randomBytes(18).toString('hex')}9a!`;
  aws('cognito-idp','admin-set-user-password','--user-pool-id',pool,'--username',a.email,'--password',password,'--permanent');
  a.token=aws('cognito-idp','initiate-auth','--client-id',clientId,'--auth-flow','USER_PASSWORD_AUTH','--auth-parameters',`USERNAME=${a.email},PASSWORD=${password}`).AuthenticationResult.IdToken;
  a.id=(await call('GET','/v1/me',a)).athleteId; assert.ok(typeof a.id==='string'&&a.id.length>10,'canonical own athlete identity');
  for(const athleteId of [a.id,`ident#cognito:${a.sub}`,`email#${a.email}`]) key('aerobeat-athletes',{athleteId});
  if(date) { await call('PUT','/v1/me/age',a,date); await call('PUT','/v1/friends/me',a,{handle:`Qa${kind}${run.slice(-6)}`}); await call('PUT','/v1/me/rights',a,{accepted:true}); }
  return a;
}
async function clean() {
  const errors=[]; let removed=0, identitiesAbsent=0;
  for(const a of actors) try {
    // GET/me is a bootstrap route; retain old AND current owned identity targets after the under13 check.
    const currentId=a.sub?(await get('aerobeat-athletes',{athleteId:`ident#cognito:${a.sub}`}))?.target:null;
    a.ids=[...new Set([a.id,currentId].filter(id=>typeof id==='string'&&id.length>10))];
    for(const id of a.ids) {
      for(const athleteId of [id,`ident#cognito:${a.sub}`,`email#${a.email}`]) key('aerobeat-athletes',{athleteId});
      for(const pk of [`ath#${id}`,`moderation#${id}`,`ref#${id}`]) for(const row of await query('aerobeat-social','pk',pk)) { key('aerobeat-social',{pk,sk:row.sk}); if(row.p) profile(row.p); }
      for(const row of await query('aerobeat-activity','athleteId',id)) key('aerobeat-activity',{athleteId:id,sk:row.sk});
      key('aerobeat-meta',{pk:`rating#${id}`});
    }
  } catch(e) { errors.push(`${a.kind} owned inventory: ${e.message}`); }
  for(const [table,k] of rows.values()) try {
    if(table==='aerobeat-social'&&k.sk==='key') { const v=await get(table,k); assert.ok(!v||actors.some(a=>a.id===v.athleteId||a.ids?.includes(v.athleteId)),'foreign index owner; refusing deletion'); }
    await doc.send(new DeleteCommand({TableName:table,Key:k})); assert.ok(!await get(table,k),'owned row still present'); removed++;
  } catch(e) { errors.push(`owned row cleanup: ${e.message}`); }
  for(const a of actors) try {
    for(const id of a.ids||[]) for(const [table,name,value] of [['aerobeat-social','pk',`ath#${id}`],['aerobeat-social','pk',`moderation#${id}`],['aerobeat-social','pk',`ref#${id}`],['aerobeat-activity','athleteId',id]]) assert.equal((await query(table,name,value)).length,0,'owned partition remains');
    try { aws('cognito-idp','admin-delete-user','--user-pool-id',pool,'--username',a.email); } catch(e) { if(e.code!=='UserNotFoundException') throw e; }
    try { aws('cognito-idp','admin-get-user','--user-pool-id',pool,'--username',a.email); throw new Error('owned Cognito user remains'); } catch(e) { if(e.code!=='UserNotFoundException') throw e; }
    identitiesAbsent++;
  } catch(e) { errors.push(`${a.kind} identity cleanup: ${e.message}`); }
  const after=await flags(); if(JSON.stringify(after)!==JSON.stringify(before)||after.email||after.sms) errors.push('delivery flags not unchanged OFF');
  cleanup={actors:actors.length,identitiesAbsent,rowsDeletedAndReadAbsent:removed,partitionsAbsent:errors.length===0,flagsBefore:before,flagsAfter:after,errors};
  console.log(`CLEANUP ${errors.length?'FAIL':'PASS'} ${identitiesAbsent}/${actors.length} own identities absent, ${removed} exact rows absent, flags unchanged OFF`);
  assert.equal(errors.length,0,'owned cleanup errors; see safe result');
}
await mkdir(out,{recursive:true});
const served=await preflight();
await writeFile(`${out}/served.json`,JSON.stringify(served,null,2));
if(process.argv.includes('--preflight')) process.exit(0);
assert.equal(process.env.AEROBEAT_FRIENDS_PUBLIC_APPROVED,'1','require explicit approved actor window');
assert.ok(process.env.AEROBEAT_E2E_BROWSER_WS,'require explicitly assigned browser, no fallback');
try {
  before=await flags(); assert.ok(!before.email&&!before.sms,'both delivery flags must remain OFF');
  const {runBirthdayPublic}=await import('./e2e-birthday-day-public.mjs');
  const {chromium}=await import('playwright');
  const clientId=JSON.parse(aws('secretsmanager','get-secret-value','--secret-id','aerobeat-dev-accounts').SecretString).clientId;
  const todayParts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'numeric',day:'numeric'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
  const adult={month:1,year:1988};
  const a=await make('privacyA',clientId,adult), b=await make('privacyB',clientId,adult);
  const tokens={};
  for(const [kind,date] of [['new',null],['legacy',adult],['known',{year:1988,month:2,day:29}],['today',{year:1988,month:Number(todayParts.month),day:Number(todayParts.day)}],['under13',{...adult,day:1}]]) tokens[kind]=(await make(kind,clientId,date)).token;
  console.log('RUN existing friends-privacy public journey; genuine own A/B tokens remain private RAM');
  privacy=await new Promise((done,reject)=>{
    const p=spawn(process.execPath,['scripts/e2e-integration.mjs',target,'--journey=friends-privacy'],{env:{...process.env,AEROBEAT_API_TOKEN_A:a.token,AEROBEAT_API_TOKEN_B:b.token},stdio:['ignore','pipe','pipe']});
    let log=''; p.stdout.on('data',d=>{log+=d; process.stdout.write(d);}); p.stderr.on('data',d=>{log+=d; process.stderr.write(d);});
    p.on('error',reject); p.on('close',code=>{ writeFile(`${out}/privacy.log`,log).then(()=>code===0?done({exitCode:code,oracle:log.split('\n').find(x=>x.startsWith('ORACLE '))}):reject(new Error(`privacy process exit${code}`))).catch(reject); });
  });
  birthday=await runBirthdayPublic({chromium,ws:process.env.AEROBEAT_E2E_BROWSER_WS,url:target,out:`${out}/birthday`,tokens});
  console.log('PASS two bounded installed public journeys');
} catch(e) { failure={message:e.message}; console.error(`FAIL owner proof: ${e.message}`); }
finally {
  try { await clean(); } catch(e) { failure||={message:e.message}; }
  await writeFile(`${out}/result.json`,JSON.stringify({level:'installed',served,counts,privacy,birthday,failure,cleanup,date:new Date().toISOString()},null,2));
}
process.exitCode=failure?1:0;
