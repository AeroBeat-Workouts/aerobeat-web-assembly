// Two-boundary owner proof: genuine supplied Cognito tokens, actual installed UI/API.
// No routes, synthetic auth, fake clocks, product-state mutation or local browser fallback.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Same live-part projection as the original served35 driver; native click is the
// parallel mouse path in hands.js. Never call onSelect or mutate route/readiness.
export async function selectPublicPart(page, key) {
  await page.waitForFunction(key => {
    const x = window.__integration, p = [...(x?.round5?.kit?.items || [])].find(p => p.key === key && p.alive && !p.removing && !p.hidden);
    return p && p.show >= .99 && p.want === 1 && !x.menu.moving && !p.disabled && !p.locked && p.target?.live;
  }, key, {timeout:20000});
  const p = await page.evaluate(key => {
    const x = window.__integration, m = x.menu, p = [...x.round5.kit.items].find(p => p.key === key && p.alive && !p.removing && !p.hidden);
    const canvas = m.app.graphicsDevice.canvas, b = canvas.getBoundingClientRect();
    const s = m.context.camera.camera.worldToScreen(p.root.getPosition()), hit = m.hands.targetsOnScreen()[p.id];
    return {x:b.left+s.x*b.width/canvas.width,y:b.top+s.y*b.height/canvas.height,
      hit:Boolean(hit && s.x>=hit.left && s.x<=hit.right && s.y>=hit.top && s.y<=hit.bottom),width:innerWidth,height:innerHeight};
  }, key);
  assert.ok(p.hit && p.x>0 && p.y>0 && p.x<p.width && p.y<p.height, `native viewport/hit ${key}`);
  await page.mouse.click(p.x,p.y,{delay:60});
  await page.mouse.move(2,2);
}

export async function enterPublicHome(page) {
  assert.ok(process.env.AEROBEAT_E2E_CAMERA_Y4M, 'approved test-camera fixture required, not physical-input proof');
  const route = id => page.waitForFunction(id => window.__integration.round5?.route===id && !window.__integration.menu.moving,id,{timeout:20000});
  await route('setup'); await selectPublicPart(page,'setup-webcam'); await route('setup-webcam');
  await selectPublicPart(page,'allow-camera');
  await page.waitForFunction(() => {
    const c=window.__integration.camera;
    return Boolean(c?.session && c.video?.readyState>=2 && c.session.cv.getStatus().poseFrameCount>3);
  },null,{timeout:120000});
  await selectPublicPart(page,'camera-continue'); await route('home');
  await page.waitForFunction(() => {
    const c=window.__integration.content;
    return c?.recommended?.length>=3 && c.recommended.every(p => p.maps.length>0 && p.source!=='loading');
  },null,{timeout:90000});
}

export async function runBirthdayPublic({ chromium, ws, url, out, tokens }) {
  const target = new URL(url);
  assert.equal(target.origin, 'https://www.aerobeat-workouts.com');
  assert.equal(target.pathname, '/review/integration/integration.html');
  assert.ok(ws, 'explicit assigned Playwright server required');
  for (const kind of ['new', 'legacy', 'known', 'today', 'under13']) assert.ok(tokens[kind], `genuine owned ${kind} token required`);
  await mkdir(out, { recursive: true });
  let browser, context, page, current, under13Replay = null;
  let checks = 0;
  const results = [], captures = [], pageErrors = [], ageRequests = [], pickerGeometry = [], observations = [];
  const ok = (condition, label) => { assert.ok(condition, label); checks++; results.push(label); console.log('PASS', label); };
  const wait = (fn, arg, timeout = 20000) => page.waitForFunction(fn, arg, { timeout, polling: 100 });
  const state = () => page.evaluate(() => ({ ...window.__integration.setup }));
  const screen = id => wait(id => { const x=window.__integration; return x.round5?.route === id && !x.menu.moving; }, id);
  const saves = kind => ageRequests.filter(r => r.kind === kind);
  const drawn = () => page.evaluate(() => window.__birthdayDrawn.map(x => x.text));
  async function api(method, path, kind) {
    const r = await fetch('https://api.aerobeat-workouts.com' + path, { method, headers: { Authorization: `Bearer ${tokens[kind]}` }, signal: AbortSignal.timeout(20000) });
    const body = await r.json().catch(() => null);
    return { status: r.status, body };
  }
  async function shot(name) {
    await wait(() => {
      const x=window.__integration, parts=[...x.round5.kit.items].filter(p=>p.alive&&!p.removing&&!p.hidden&&p.want===1);
      return !x.menu.moving && parts.length>0 && parts.every(p=>p.show>=.99);
    });
    await page.evaluate(async()=>{await document.fonts.ready;});
    await page.waitForTimeout(800);
    // Same-load live native paint facts support the required fidelity table, not a second renderer.
    const facts=await page.evaluate(()=>({url:location.href,fonts:document.fonts.status,parts:[...window.__integration.round5.kit.items]
      .filter(p=>p.alive&&!p.removing&&!p.hidden&&p.want===1&&(/^(age-|heading$)/.test(p.key||'')||(p.kind==='panel'&&p.y===380)))
      .map(p=>{
        const canvases=(p.texs||[]).map(t=>t.getSource?.()).filter(Boolean);
        const text=window.__birthdayDrawn.filter(d=>canvases.includes(d.canvas)).slice(-20).map(({text,font,color})=>({text,font,color}));
        return {key:p.key,id:p.id,kind:p.kind,x:p.x,y:p.y,w:p.w,h:p.h,depth:p.depth,disabled:Boolean(p.disabled),text,tokenGap:text.length?null:'No active native texture paint fact available'};
      })}));
    const file = join(out, name + '.png'); await page.screenshot({ path: file }); captures.push(file);
    observations.push({state:name,screenshot:file,...facts});
  }
  const kit = key => selectPublicPart(page,key);
  async function geometry(label, frozen = false) {
    const fieldKeys = ['age-month-value','age-year-value','age-day-value'];
    const arrowKeys = ['age-month-prev','age-month-next','age-year-down','age-year-up','age-day-prev','age-day-next','age-year-down-10','age-year-up-10'];
    await wait(keys => keys.every(key => [...window.__integration.round5.kit.items].some(p => p.key===key && p.alive && !p.removing && !p.hidden && p.show>=.99 && p.want===1)), [...fieldKeys,...arrowKeys]);
    const facts = await page.evaluate(({fieldKeys,arrowKeys}) => {
      const items = [...window.__integration.round5.kit.items].filter(p => p.alive && !p.removing && !p.hidden && p.want===1);
      const part = key => { const p=items.find(p=>p.key===key); return {key,x:p.x,y:p.y,w:p.w,h:p.h,disabled:Boolean(p.disabled)}; };
      return {fields:fieldKeys.map(part),arrows:arrowKeys.map(part)};
    }, {fieldKeys,arrowKeys});
    pickerGeometry.push({state:label,...facts});
    ok(facts.fields.every((p,i)=>p.x===800 && p.y===[300,420,540][i] && p.w===260 && p.h===90), `${label}: actual native picker plates have equal260 widths and mockup positions`);
    ok(facts.arrows.every((p,i)=>p.x===[600,1000,600,1000,600,1000,440,1160][i] && p.y===[300,300,420,420,540,540,420,420][i] && p.disabled===frozen), `${label}: actual native chevrons align and all eight picker controls have the correct lock state`);
  }
  async function year(target) {
    for (let n=0; n<30; n++) {
      const before = (await state()).year;
      if (before === target) return;
      const d = target-before;
      await kit(`age-year-${d<0?'down':'up'}${Math.abs(d)>=10?'-10':''}`);
      await wait(old => window.__integration.setup.year !== old, before);
    }
    throw Error('Native year arrows did not reach target');
  }
  async function open(kind) {
    if (context) await context.close();
    current = kind;
    context = await browser.newContext({ viewport: {width:1280,height:720}, deviceScaleFactor:1, timezoneId:'America/New_York' });
    await context.addInitScript(() => {
      window.__birthdayDrawn = [];
      const fillText = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function(text,...args) {
        window.__birthdayDrawn.push({text:String(text),font:this.font,color:this.fillStyle,canvas:this.canvas});
        if (window.__birthdayDrawn.length>20000) window.__birthdayDrawn.splice(0,10000);
        return fillText.call(this,text,...args);
      };
    });
    page = await context.newPage();
    page.on('pageerror', e => pageErrors.push(e.name || 'Error'));
    page.on('request', r => {
      if (r.method()==='PUT' && new URL(r.url()).origin==='https://api.aerobeat-workouts.com' && new URL(r.url()).pathname==='/v1/me/age') ageRequests.push({kind:current,body:r.postDataJSON()});
    });
    const response = await page.goto(url, {waitUntil:'load',timeout:90000});
    assert.equal(response.status(),200);
    await wait(() => Boolean(window.__integration?.menu), null, 90000);
    await page.evaluate(() => window.__integration.contentShown);
    await enterPublicHome(page);
    // Existing approved QA token entry receives a REAL Cognito-issued token.
    await page.evaluate(token => window.__integration.setApiToken(token), tokens[kind]);
  }
  async function account() {
    await screen('home'); await selectPublicPart(page,'strip-settings'); await screen('settings');
    await selectPublicPart(page,'settings-account'); await screen('account');
  }
  async function edit() { await selectPublicPart(page,'account-birthday'); await wait(() => window.__integration.setup.ageOpen && window.__integration.setup.editing); }
  async function noGreeting(label) {
    await wait(() => { const x=window.__integration,p=[...(x.round5.kit?.items||[])].find(p=>p.key==='home-friends'&&p.alive&&!p.removing); return x.round5.route==='home'&&p?.show>=.99&&p.target?.live&&Boolean(x.menu.hands.targetsOnScreen()[p.id]); });
    await page.waitForTimeout(1000); ok(!(await drawn()).some(s => s.includes('Happy Birthday')), label);
  }
  async function persisted(kind, expected, transientYear) {
    const me = await api('GET','/v1/me',kind); assert.equal(me.status,200); assert.deepEqual(me.body.birthday,expected);
    ok(!JSON.stringify(me.body).includes(String(transientYear)) && !Object.hasOwn(me.body.birthday,'year'), 'own GET persists exact month/day without year');
    const profile = await api('GET','/v1/friends/me',kind); assert.equal(profile.status,200);
    ok(!Object.hasOwn(profile.body,'birthday') && !JSON.stringify(profile.body).includes(String(transientYear)), 'Friends view excludes birthday/year');
    const s = await state();
    ok(s.month===1 && s.day===null && s.year===new Date().getUTCFullYear()-25 && !s.confirming, 'save resets transient birthday draft');
    const storage = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
    ok(!JSON.stringify(storage).includes(String(transientYear)) && !Object.keys(storage).some(k => /birthday|birthyear|dob/i.test(k)), 'no birthday/year persisted in localStorage');
  }
  let localCalendar;
  try {
    browser = await chromium.connect(ws);
    await open('new'); await wait(() => window.__integration.setup.ageOpen);
    ok((await state()).day===null, 'new setup does not invent day'); await geometry('setup-unknown'); await shot('setup-unknown');
    await kit('age-cancel'); await wait(() => !window.__integration.auth.signedIn && !window.__integration.setup.ageOpen);
    ok(saves('new').length===0, 'initial Cancel signs out without age write');

    await open('legacy'); await noGreeting('legacy unknown birthday has no Home greeting');
    await account(); await edit();
    const legacyMe = await api('GET','/v1/me','legacy'); assert.equal(legacyMe.status,200);
    ok((await state()).day===null && legacyMe.body.birthday===null, 'legacy unknown day remains unknown from actual own GET');
    const editorText=await drawn();
    ok(editorText.includes('Day') && editorText.includes("When's your birthday?"), 'native editor shows the simple prompt and unknown day');
    ok(!editorText.some(t=>t.includes('We keep your age band')||t.includes('Enter your birth year;')), 'birthday form has no explanatory or disclaimer copy'); await shot('editor-unknown');
    let count=saves('legacy').length;
    await kit('age-save'); await wait(() => window.__integration.setup.confirming);
    await geometry('unknown-inline',true);
    ok(saves('legacy').length===count, 'inline confirmation keeps visible frozen pickers and does not write');
    await kit('age-change'); await wait(() => !window.__integration.setup.confirming); await kit('age-cancel'); await screen('account');
    ok(saves('legacy').length===count, 'Change then Cancel does not write');
    await edit(); await kit('age-save'); await kit('age-yes'); await screen('account'); await wait(() => !window.__integration.setup.ageOpen);
    const legacySave=saves('legacy').at(-1);
    ok(saves('legacy').length===count+1 && !Object.hasOwn(legacySave.body,'day'), 'unknown-day PUT omits day, never null');
    ok((await api('GET','/v1/me','legacy')).body.birthday===null, 'month/year save does not invent persisted birthday');
    await edit(); await year(1988); await kit('age-day-next'); ok((await state()).day===1, 'native day-next explicitly selects first day');
    await kit('age-save'); await wait(() => window.__integration.setup.confirming);
    await wait(() => window.__birthdayDrawn.some(x => x.text==='Is this date correct? January 1, 1988'));
    ok(true,'inline confirmation visibly draws exact selected date');
    await kit('age-yes'); await screen('account'); await wait(() => !window.__integration.setup.ageOpen);
    assert.deepEqual(saves('legacy').at(-1).body,{month:1,year:1988,day:1}); ok(true,'explicit day reaches real PUT only after Confirm');
    await persisted('legacy',{month:1,day:1},1988);

    await open('known'); await account(); await edit();
    const s=await state(); ok(s.month===2 && s.day===29 && s.year!==1988,'known own leap date prefills without stored year');
    await year(1988); await shot('editor-known-leap'); count=saves('known').length;
    await kit('age-year-up'); await wait(() => window.__integration.setup.year===1989);
    await wait(() => [...window.__integration.round5.kit.items].some(it => it.alive && !it.removing && it.key==='age-save' && it.disabled));
    ok((await state()).day===29 && !(await state()).confirming && saves('known').length===count,'invalid leap draft remains visible, Save disabled, no write');
    ok((await drawn()).includes('Choose a valid day for that month and year.'),'actual invalid-date correction text drawn'); await shot('editor-invalid-leap');
    await kit('age-day-prev'); ok((await state()).day===28,'native day arrow corrects invalid leap draft');
    await kit('age-save'); await wait(() => window.__integration.setup.confirming); await shot('confirmation-corrected');
    await kit('age-change'); await wait(() => !window.__integration.setup.confirming);
    ok(saves('known').length===count && (await state()).day===28,'Change preserves corrected draft without write');
    await kit('age-save'); await kit('age-yes'); await screen('account'); await wait(() => !window.__integration.setup.ageOpen);
    assert.deepEqual(saves('known').at(-1).body,{month:2,year:1989,day:28}); ok(saves('known').length===count+1,'corrected exact date saves once after Confirm');
    await persisted('known',{month:2,day:28},1989);
    await edit(); const reentered=await state(); ok(reentered.month===2 && reentered.day===28 && reentered.year!==1989,'re-entry prefills own month/day only');
    count=saves('known').length; await kit('age-day-next'); await kit('age-cancel'); await screen('account');
    ok(saves('known').length===count && (await api('GET','/v1/me','known')).body.birthday.day===28,'Cancel leaves real known saved value unchanged');

    await open('today');
    localCalendar=await page.evaluate(() => {const d=new Date(); return {month:d.getMonth()+1,day:d.getDate(),tz:Intl.DateTimeFormat().resolvedOptions().timeZone};});
    const todayMe=await api('GET','/v1/me','today'); assert.equal(todayMe.status,200); assert.deepEqual(todayMe.body.birthday,{month:localCalendar.month,day:localCalendar.day});
    await account(); await edit(); await year(1988); count=saves('today').length;
    await kit('age-save'); await wait(() => window.__integration.setup.confirming);
    await wait(() => window.__birthdayDrawn.some(x=>x.text.startsWith('Happy birthday! ')));
    ok(saves('today').length===count,'today birthday shows Happy birthday inline before any write'); await shot('confirmation-today');
    await kit('age-yes'); await screen('account'); await wait(() => !window.__integration.setup.ageOpen);
    ok(saves('today').length===count+1,'today birthday saves exactly once after Yes');
    await persisted('today',{month:localCalendar.month,day:localCalendar.day},1988);
    await selectPublicPart(page,'back');
    await wait(() => window.__integration.round5.route!=='account' && !window.__integration.menu.moving);
    if(await page.evaluate(()=>window.__integration.round5.route==='settings')) await selectPublicPart(page,'back');
    await screen('home');
    await wait(() => { const x=window.__integration,p=[...(x.round5.kit?.items||[])].find(p=>p.key==='home-friends'&&p.alive&&!p.removing); return x.round5.route==='home'&&p?.show>=.99&&p.target?.live&&Boolean(x.menu.hands.targetsOnScreen()[p.id]); });
    await wait(() => window.__birthdayDrawn.some(x => x.text==='Happy Birthday!'));
    ok(await page.evaluate(() => window.__integration.auth.signedIn && window.__integration.round5.route==='home'),'saved real local birthday draws Home greeting'); await shot('home-happy-birthday');
    await open('known'); await noGreeting('nonmatching own birthday has no Home greeting');

    await open('under13'); await account(); await edit(); await year(2020); count=saves('under13').length;
    await kit('age-save'); await wait(() => window.__integration.setup.confirming); await shot('under13-confirmation');
    await kit('age-change'); await wait(() => !window.__integration.setup.confirming);
    ok(saves('under13').length===count && (await api('GET','/v1/me','under13')).status===200,'under13 Change preserves the signed-in account without a write');
    await kit('age-save'); await kit('age-yes');
    await wait(() => !window.__integration.auth.signedIn && window.__integration.setup.ageOpen && window.__integration.setup.under13Notice && !window.__integration.setup.ageSaving);
    await wait(() => window.__birthdayDrawn.some(x=>x.text==='You need to be 13 or older to have an AeroBeat account.') && window.__birthdayDrawn.some(x=>x.text==='You can keep playing as a guest.'));
    ok(saves('under13').length===count+1,'confirmed under13 result explicitly explains age13+ and guest play');
    // The old implementation used a10-second toast. Check the real UI beyond that lifetime.
    await page.waitForTimeout(11000);
    ok(await page.evaluate(() => [...window.__integration.round5.kit.items].some(p=>p.key==='age-guest-continue'&&p.alive&&!p.removing&&!p.hidden&&p.show>=.99&&p.want===1&&p.target?.live)), 'under13 explanation and Continue as guest remain visible until the athlete acts');
    await shot('under13-guest-message');
    const replay = await api('GET','/v1/me','under13');
    // Keep the failure response, never the request or a reflected original JWT.
    under13Replay = JSON.parse(JSON.stringify(replay).replaceAll(tokens.under13,'[redacted]'));
    console.log('UNDER13 original-JWT GET /v1/me response',JSON.stringify(under13Replay));
    ok(replay.status===401,'actual under13 save removes the owned account and rejects the original token');
    await kit('age-guest-continue'); await wait(() => !window.__integration.auth.signedIn && !window.__integration.setup.ageOpen && !window.__integration.setup.under13Notice);
    ok(true,'Continue as guest deliberately dismisses the explanation into guest play');
    ok(captures.length===9,'nine actual revised candidate states captured');
    ok(pageErrors.length===0,'no browser page errors');
    return {level:'installed',input:'C4-authorized test-camera input; not physical camera/XR proof',checks,results,captures,pageErrors,localCalendar,ageWrites:ageRequests.length,pickerGeometry,observations,under13Replay};
  } finally {
    await writeFile(join(out,'birthday-result.json'),JSON.stringify({level:'installed',input:'C4-authorized test-camera input; not physical camera/XR proof',checks,results,captures,pageErrors,localCalendar,ageWrites:ageRequests.length,pickerGeometry,observations,under13Replay},null,2));
    await context?.close().catch(()=>{}); await browser?.close().catch(()=>{});
  }
}
