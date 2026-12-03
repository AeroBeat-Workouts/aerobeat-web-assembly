// One-off sndk QA, adapted from aerobeat-website/ops/e2e-release-signin.mjs @d6d17de.
// PREPARED ONLY. Launch only after parent grants browser lane + exact target URL.
// No AWS, user creation, token injection, profile writes, tracing or credential output.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const target = new URL(process.argv[2]);
if (target.protocol !== 'https:' || target.hostname !== 'www.aerobeat-workouts.com' || target.hash || target.username || target.password) throw new Error('Expected exact owned HTTPS target without fragment/userinfo');
const email=process.env.AEROBEAT_SIGNIN_EMAIL, password=process.env.AEROBEAT_SIGNIN_PASSWORD;
if(!email || !password) throw new Error('Parent must provide owned dev3 email/password in runtime environment');
const expectedBuild=process.env.AEROBEAT_SIGNIN_EXPECTED_BUILD;
if(!expectedBuild) throw new Error('Parent must provide expected embedded build ID');
const label=process.env.AEROBEAT_SIGNIN_LABEL??'target';
if(!/^[a-zA-Z0-9_-]+$/.test(label)) throw new Error('Invalid evidence label');
const out=path.resolve('.tmp/real-menu-signin',label+'-'+new Date().toISOString().replace(/[:.]/g,'-'));
mkdirSync(out,{recursive:true});
let browser,context,page; const checks=[],errors=[],exchanges=[]; let stage='launch';
const check=(name,pass)=>{ checks.push({name,pass:Boolean(pass)}); console.log(`${pass?'PASS':'FAIL'} ${name}`); if(!pass) throw new Error('Required check failed'); };
const until=(fn,arg,timeout=30000)=>page.waitForFunction(fn,arg,{timeout,polling:100});
const on=(id)=>window.__integration?.menu?.screen.id===id && !window.__integration.menu.moving;
const idle=()=>until(()=>{const m=window.__integration?.menu;if(!m||m.destroyed)return false;const r=m.hands.targetsOnScreen();return !m.moving&&m.targets.filter(o=>o.visible).every(o=>r[o.name]);});
const press=async name=>{await idle(); await page.waitForTimeout(250);const r=await page.evaluate(n=>window.__integration.menu.hands.targetsOnScreen()[n]??null,name);if(!r)throw new Error('Required menu target absent');await page.mouse.click((r.left+r.right)/2,(r.top+r.bottom)/2);await page.mouse.move(1250,360);};
const screenshot=name=>page.screenshot({path:path.join(out,name+'.png')});
try {
 // Pico runs this Node client; parent supplies the assigned Spark connection after GO.
 // No local Chromium fallback, credentials/AWS files or secret-bearing Spark environment.
 if(process.env.PW_CDP_ENDPOINT) browser=await chromium.connectOverCDP(process.env.PW_CDP_ENDPOINT);
 else if(process.env.PW_WS_ENDPOINT) browser=await chromium.connect(process.env.PW_WS_ENDPOINT);
 else throw new Error('Parent must supply assigned remote browser endpoint; local Chromium disabled');
 context=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});page=await context.newPage();
 page.on('pageerror',()=>errors.push({type:'pageerror',stage}));
 // Strict zero console errors; don't print raw error bodies/URLs which may contain OAuth state.
 page.on('console',m=>{if(m.type()==='error')errors.push({type:'console-error',stage});});
 // Read the genuine response clone before callback navigation can evict CDP's body.
 // The original fetch arguments, network request, Response and SDK flow are unchanged.
 await context.exposeBinding('__aerobeatQaExchangeSummary',(_source,summary)=>{exchanges.push(summary);});
 await context.addInitScript(()=>{
  const originalFetch=globalThis.fetch.bind(globalThis);
  globalThis.fetch=async(...args)=>{
   const response=await originalFetch(...args);
   if(response.url){const u=new URL(response.url);
    if(u.hostname==='aerobeat-workouts.auth.us-east-1.amazoncognito.com'&&u.pathname==='/oauth2/token'){
     let summary;
     try{const b=await response.clone().json();summary={status:response.status,idToken:Boolean(b.id_token),accessToken:Boolean(b.access_token),bearer:b.token_type?.toLowerCase()==='bearer'};}
     catch{summary={status:response.status,parseFailed:true};}
     await globalThis.__aerobeatQaExchangeSummary(summary);
    }
   }
   return response;
  };
 });
 stage='guest-menu';await page.goto(target.href,{waitUntil:'load',timeout:90000});await until(()=>Boolean(window.__integration?.menu),null,90000);await page.evaluate(()=>window.__integration.authReady);await until(on,'home');
 await press('more');await until(on,'more');await press('bubble-1');await until(on,'settings');
 const guest=await page.evaluate(()=>{const x=window.__integration;return {signedIn:x.auth.signedIn,index:x.settingsPlace().items.findIndex(i=>i.action==='sign-in'),build:x.build['@aerobeat/web-assembly']};});
 await screenshot('01-guest-settings');
 if(guest.signedIn || guest.index<0 || !String(guest.build).startsWith(expectedBuild))throw new Error('Guest/build precondition mismatch');
 stage='cognito-hosted';await press('bubble-'+(guest.index+1));await page.waitForURL(u=>u.hostname==='aerobeat-workouts.auth.us-east-1.amazoncognito.com',{timeout:30000});
 const q=new URL(page.url()), redirect=new URL(q.searchParams.get('redirect_uri'));const direct=redirect.origin===target.origin&&redirect.pathname===target.pathname&&redirect.search===target.search;const shared=redirect.origin===target.origin&&redirect.pathname==='/auth/callback';
 check('1 actual Settings Sign in reaches genuine Cognito with PKCE and owned callback',!guest.signedIn&&guest.index>=0&&q.searchParams.get('client_id')==='5muqonff85cduklpdd0941qftn'&&q.searchParams.get('response_type')==='code'&&q.searchParams.get('code_challenge_method')==='S256'&&(direct||shared));
 await screenshot('02-cognito-before-credentials');
 stage='credential-submit';await page.locator('input[name="username"], input[type="email"]').first().fill(email);
 if(await page.locator('input[type="password"]').count()===0)await page.getByRole('button',{name:/^(next|sign in)$/i}).first().click();
 await page.locator('input[type="password"]').first().fill(password);await page.getByRole('button',{name:/^(sign in|continue)$/i}).first().click();
 await page.waitForURL(u=>u.origin===target.origin&&u.pathname===target.pathname&&u.search===target.search,{timeout:60000});
 stage='returned-menu';await until(()=>Boolean(window.__integration?.menu),null,90000);await page.evaluate(()=>window.__integration.authReady);await until(()=>window.__integration.auth.signedIn,null,30000);
 check('2 genuine email/password flow exchanges authorization code for Cognito tokens',exchanges.some(x=>x.status===200&&x.idToken&&x.accessToken&&x.bearer));
 await until(on,'home');await idle();await screenshot('03-returned-home');await press('more');await until(on,'more');await press('bubble-1');await until(on,'settings');
 const visible=await page.evaluate(()=>{const x=window.__integration,m=x.menu,items=x.settingsPlace().items,on=m.hands.targetsOnScreen(),i=items.findIndex(it=>it.action==='account');return {signedIn:x.auth.signedIn,tier:x.state.athleteTier,accountVisible:i>=0&&Boolean(on['bubble-'+(i+1)]),kitOpen:x.kitHost?.open===true,build:x.build['@aerobeat/web-assembly']};});
 check('3 exact target returns to rendered logged-in paid menu',page.url()===target.href&&visible.signedIn&&visible.tier==='paid'&&visible.accountVisible&&!visible.kitOpen&&String(visible.build).startsWith(expectedBuild));await screenshot('04-signed-in-settings');
 stage='backend-readback';const safe=await page.evaluate(async()=>{const x=window.__integration,me=await x.auth.api.request('/v1/me'),p=await x.auth.api.friends.me(),music=await x.auth.api.request('/v1/music');return {meStatus:me.status,tier:me.body?.tier,apiDevMode:me.body?.devMode===true,gameDevMode:x.game.devMode,ageRequired:me.body?.ageRequired===true,ageBand:p?.ageBand??null,hasHandle:Boolean(p?.handle),musicStatus:music.status,rightsTimestampValid:Number.isFinite(Date.parse(music.body?.rightsAcceptedAt)),setupOpen:Boolean(x.setup.ageOpen||x.setup.handleOpen||x.setup.rightsOpen)};});
 await page.waitForTimeout(1500);
 writeFileSync(path.join(out,'safe-profile.json'),JSON.stringify(safe,null,2));
 check('4 real backend profile matches completed dev3 and zero page/console errors',safe.meStatus===200&&safe.tier==='paid'&&safe.apiDevMode&&safe.gameDevMode&&!safe.ageRequired&&safe.ageBand==='adult'&&safe.hasHandle&&safe.musicStatus===200&&safe.rightsTimestampValid&&!safe.setupOpen&&errors.length===0);
} catch {console.log('FAIL flow at '+stage);if(!checks.some(c=>!c.pass))checks.push({name:'flow at '+stage,pass:false});if(page&&stage!=='credential-submit')await screenshot('failure-'+stage).catch(()=>{});process.exitCode=1;}
finally {await context?.close().catch(()=>{});await browser?.close().catch(()=>{});writeFileSync(path.join(out,'result.json'),JSON.stringify({target:target.origin+target.pathname,expectedBuild,checks,errors,exchanges,browserConnectionClosed:true},null,2));const passed=checks.filter(c=>c.pass).length;console.log(`ORACLE real-menu-signin ${checks.length===4&&passed===4?'PASS':'FAIL'} (${passed}/4 required checks); evidence ${out}; browser connection closed`);}
