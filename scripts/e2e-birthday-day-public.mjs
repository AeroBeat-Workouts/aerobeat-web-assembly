// Two-boundary owner proof: genuine supplied Cognito tokens, actual installed UI/API.
// No routes, synthetic auth, fake clocks, product-state mutation or local browser fallback.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function runBirthdayPublic({ chromium, ws, url, out, tokens }) {
  const target = new URL(url);
  assert.equal(target.origin, 'https://www.aerobeat-workouts.com');
  assert.equal(target.pathname, '/review/integration/integration.html');
  assert.ok(ws, 'explicit assigned Playwright server required');
  for (const kind of ['new', 'legacy', 'known', 'today', 'under13']) assert.ok(tokens[kind], `genuine owned ${kind} token required`);
  await mkdir(out, { recursive: true });
  let browser, context, page, current;
  let checks = 0;
  const results = [], captures = [], pageErrors = [], ageRequests = [];
  const ok = (condition, label) => { assert.ok(condition, label); checks++; results.push(label); console.log('PASS', label); };
  const wait = (fn, arg, timeout = 20000) => page.waitForFunction(fn, arg, { timeout, polling: 100 });
  const state = () => page.evaluate(() => ({ ...window.__integration.setup }));
  const screen = id => wait(id => { const m = window.__integration.menu; return m.screen.id === id && !m.moving; }, id);
  const saves = kind => ageRequests.filter(r => r.kind === kind);
  const drawn = () => page.evaluate(() => window.__birthdayDrawn.map(x => x.text));
  async function api(method, path, kind) {
    const r = await fetch('https://api.aerobeat-workouts.com' + path, { method, headers: { Authorization: `Bearer ${tokens[kind]}` }, signal: AbortSignal.timeout(20000) });
    const body = await r.json().catch(() => null);
    return { status: r.status, body };
  }
  async function shot(name) {
    await page.waitForTimeout(800);
    const file = join(out, name + '.png'); await page.screenshot({ path: file }); captures.push(file);
  }
  async function rest() {
    const rs = await page.evaluate(() => Object.values(window.__integration.menu.hands.targetsOnScreen()));
    const spots = [[1250,360],[30,360],[640,700],[30,30],[1250,30],[640,30]];
    const p = spots.find(([x,y]) => rs.every(r => x < r.left-20 || x > r.right+20 || y < r.top-20 || y > r.bottom+20)) || spots[0];
    await page.mouse.move(...p);
  }
  async function press(key, kit = false) {
    await wait(([key,kit]) => {
      const x = window.__integration, m = x.menu, on = m.hands.targetsOnScreen();
      if (kit) return [...(x.kitHost?.kit?.items || [])].some(it => it.alive && !it.removing && it.key === key && !it.disabled) && Object.keys(on).some(n => n.startsWith(key+'#'));
      return !m.moving && m.targets.some(it => it.name === key && it.visible) && Boolean(on[key]);
    }, [key,kit]);
    await page.waitForTimeout(700);
    const r = await page.evaluate(([key,kit]) => {
      const on = window.__integration.menu.hands.targetsOnScreen();
      const n = kit ? Object.keys(on).filter(n => n.startsWith(key+'#')).sort((a,b) => Number(b.split('#')[1])-Number(a.split('#')[1]))[0] : key;
      return on[n];
    }, [key,kit]);
    assert.ok(r, `visible native target ${key}`);
    await page.mouse.click((r.left+r.right)/2, (r.top+r.bottom)/2); await rest();
  }
  const kit = key => press(key, true);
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
        window.__birthdayDrawn.push({text:String(text)});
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
    await screen('home');
    // Existing approved QA token entry receives a REAL Cognito-issued token.
    await page.evaluate(token => window.__integration.setApiToken(token), tokens[kind]);
  }
  async function account() {
    await screen('home'); await press('more'); await screen('more'); await press('bubble-1'); await screen('settings');
    const index = await page.evaluate(() => window.__integration.settingsPlace().items.findIndex(it => it.action==='account'));
    assert.ok(index>=0); await press(`bubble-${index+1}`); await screen('account');
  }
  async function edit() { await press('bubble-1'); await wait(() => window.__integration.setup.ageOpen && window.__integration.setup.editing); }
  async function noGreeting(label) {
    await wait(() => Object.keys(window.__integration.menu.hands.targetsOnScreen()).some(n => n.startsWith('home-friends#')));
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
    ok((await state()).day===null, 'new setup does not invent day'); await shot('setup-unknown');
    await kit('setup-cancel'); await wait(() => !window.__integration.auth.signedIn && !window.__integration.setup.ageOpen);
    ok(saves('new').length===0, 'initial Cancel signs out without age write');

    await open('legacy'); await noGreeting('legacy unknown birthday has no Home greeting');
    await account(); await edit();
    const legacyMe = await api('GET','/v1/me','legacy'); assert.equal(legacyMe.status,200);
    ok((await state()).day===null && legacyMe.body.birthday===null, 'legacy unknown day remains unknown from actual own GET');
    ok((await drawn()).includes('Day (optional)'), 'native editor visibly draws optional day'); await shot('editor-unknown');
    let count=saves('legacy').length;
    await kit('age-continue'); await wait(() => window.__integration.setup.confirming);
    await wait(() => !Object.keys(window.__integration.menu.hands.targetsOnScreen()).some(n => /^age-(month|day|year)-/.test(n)));
    ok(saves('legacy').length===count, 'separate confirmation has no editable arrows or write'); await shot('confirmation-unknown');
    await kit('age-change'); await wait(() => !window.__integration.setup.confirming); await kit('setup-cancel'); await screen('account');
    ok(saves('legacy').length===count, 'Change then Cancel does not write');
    await edit(); await kit('age-continue'); await kit('age-confirm'); await screen('account'); await wait(() => !window.__integration.setup.ageOpen);
    const legacySave=saves('legacy').at(-1);
    ok(saves('legacy').length===count+1 && !Object.hasOwn(legacySave.body,'day'), 'unknown-day PUT omits day, never null');
    ok((await api('GET','/v1/me','legacy')).body.birthday===null, 'month/year save does not invent persisted birthday');
    await edit(); await year(1988); await kit('age-day-next'); ok((await state()).day===1, 'native day-next explicitly selects first day');
    await kit('age-continue'); await wait(() => window.__integration.setup.confirming);
    await wait(() => window.__birthdayDrawn.some(x => x.text==='January 1 1988: is your birthday?'));
    ok(true,'confirmation visibly draws exact selected date'); await shot('confirmation-selected-day');
    await kit('age-confirm'); await screen('account'); await wait(() => !window.__integration.setup.ageOpen);
    assert.deepEqual(saves('legacy').at(-1).body,{month:1,year:1988,day:1}); ok(true,'explicit day reaches real PUT only after Confirm');
    await persisted('legacy',{month:1,day:1},1988);

    await open('known'); await account(); await edit();
    const s=await state(); ok(s.month===2 && s.day===29 && s.year!==1988,'known own leap date prefills without stored year');
    await year(1988); await shot('editor-known-leap'); count=saves('known').length;
    await kit('age-year-up'); await wait(() => window.__integration.setup.year===1989);
    await wait(() => [...window.__integration.kitHost.kit.items].some(it => it.alive && !it.removing && it.key==='age-continue' && it.disabled));
    ok((await state()).day===29 && !(await state()).confirming && saves('known').length===count,'invalid leap draft remains visible, Continue disabled, no write');
    ok((await drawn()).includes('Choose a valid day for that month and year.'),'actual invalid-date correction text drawn'); await shot('editor-invalid-leap');
    await kit('age-day-prev'); ok((await state()).day===28,'native day arrow corrects invalid leap draft');
    await kit('age-continue'); await wait(() => window.__integration.setup.confirming); await shot('confirmation-corrected');
    await kit('age-change'); await wait(() => !window.__integration.setup.confirming);
    ok(saves('known').length===count && (await state()).day===28,'Change preserves corrected draft without write');
    await kit('age-continue'); await kit('age-confirm'); await screen('account'); await wait(() => !window.__integration.setup.ageOpen);
    assert.deepEqual(saves('known').at(-1).body,{month:2,year:1989,day:28}); ok(saves('known').length===count+1,'corrected exact date saves once after Confirm');
    await persisted('known',{month:2,day:28},1989);
    await edit(); const reentered=await state(); ok(reentered.month===2 && reentered.day===28 && reentered.year!==1989,'re-entry prefills own month/day only');
    count=saves('known').length; await kit('age-day-next'); await kit('setup-cancel'); await screen('account');
    ok(saves('known').length===count && (await api('GET','/v1/me','known')).body.birthday.day===28,'Cancel leaves real known saved value unchanged');

    await open('today');
    localCalendar=await page.evaluate(() => {const d=new Date(); return {month:d.getMonth()+1,day:d.getDate(),tz:Intl.DateTimeFormat().resolvedOptions().timeZone};});
    const todayMe=await api('GET','/v1/me','today'); assert.equal(todayMe.status,200); assert.deepEqual(todayMe.body.birthday,{month:localCalendar.month,day:localCalendar.day});
    await wait(() => Object.keys(window.__integration.menu.hands.targetsOnScreen()).some(n => n.startsWith('home-friends#')));
    await wait(() => window.__birthdayDrawn.some(x => x.text==='Happy Birthday!'));
    ok(await page.evaluate(() => window.__integration.auth.signedIn && window.__integration.menu.screen.id==='home'),'matching real local birthday draws Home greeting'); await shot('home-happy-birthday');
    await open('known'); await noGreeting('nonmatching own birthday has no Home greeting'); await shot('home-no-greeting');

    await open('under13'); await account(); await edit(); await year(2020); await kit('age-continue'); await kit('age-confirm');
    await wait(() => !window.__integration.auth.signedIn && !window.__integration.setup.ageOpen);
    ok((await api('GET','/v1/me','under13')).status===401,'actual under13 save removes owned account and returns guest'); await shot('under13-guest');
    ok(pageErrors.length===0,'no browser page errors');
    return {level:'installed',checks,results,captures,pageErrors,localCalendar,ageWrites:ageRequests.length};
  } finally {
    await writeFile(join(out,'birthday-result.json'),JSON.stringify({level:'installed',checks,results,captures,pageErrors,localCalendar,ageWrites:ageRequests.length},null,2));
    await context?.close().catch(()=>{}); await browser?.close().catch(()=>{});
  }
}
