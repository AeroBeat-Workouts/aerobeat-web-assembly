import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {chromium} from '../../aerobeat-web-gameplay/node_modules/playwright/index.mjs';
const root=new URL('../',import.meta.url), html=new URL('.plans/mockups/transition-cue-v5.html',root), captures=new URL('.plans/mockups/captures/',root);
const remote=process.env.REVIEW_URL;
const server=remote?null:createServer(async(req,res)=>{if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return;}res.setHeader('content-type','text/html; charset=utf-8');res.end(await readFile(html));});
if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base=remote||`http://127.0.0.1:${server.address().port}/`,prefix=`transition-cue-v5-${remote?'public-':''}`;
const labels={flow:'FLOW',boxing:'BOXING',left:'TURN LEFT',right:'TURN RIGHT',stance:'SWITCH STANCE'};
const states=[['flow-start','flow',0],['flow-cross','flow',.8],['boxing-left','boxing',.2],['boxing-right','boxing',.7],['left','left',.5],['right','right',.5],['stance-quarter','stance',.25],['stance-three-quarter','stance',.75]];
let browser;const errors=[],reports=[],timings=[];
function period(rows,key){const crossings=[];for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];assert.equal(typeof a.cycles?.[key],'number',`actual cycle sampler ${key}`);if(a.cycles[key]<=.5&&b.cycles[key]>.5)crossings.push(a.time+(b.time-a.time)*(.5-a.cycles[key])/(b.cycles[key]-a.cycles[key]));}assert.ok(crossings.length>=2,`${key}: complete measured cycles`);return crossings.slice(1).reduce((sum,t,i)=>sum+t-crossings[i],0)/(crossings.length-1);}
try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1440,height:1300},deviceScaleFactor:1});
 page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(['warning','error'].includes(message.type()))errors.push(message.text());});
 for(const [name,state,frame]of states){
  await page.goto(`${base}?theme=aqua&state=${state}&frame=${frame}&motion=1`);await page.waitForFunction(()=>window.mockupFrame);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const actual=await page.evaluate(()=>({...window.mockupFrame,glError:document.querySelector('#world').getContext('webgl').getError()}));
  assert.equal(actual.state,state);assert.equal(actual.theme,'aqua');assert.equal(actual.textOnCue,true);assert.equal(actual.label,labels[state]);assert.equal(actual.glError,0);
  await page.locator('#world').screenshot({path:new URL(`${prefix}${name}.png`,captures).pathname});reports.push({name,...actual});
 }
 const visualDiffs=[];
 if(remote)for(const [name]of states){
  const reference=await readFile(new URL(`transition-cue-v5-${name}.png`,captures)),actual=await readFile(new URL(`${prefix}${name}.png`,captures));
  const comparison=await page.evaluate(async({reference,actual})=>{
   const load=async bytes=>{const image=new Image();image.src=`data:image/png;base64,${bytes}`;await image.decode();return image;};const a=await load(reference),b=await load(actual);
   if(a.width!==b.width||a.height!==b.height)throw Error('Candidate/public dimensions differ');
   const canvas=document.createElement('canvas');canvas.width=a.width;canvas.height=a.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(a,0,0);const ref=ctx.getImageData(0,0,a.width,a.height);ctx.drawImage(b,0,0);const got=ctx.getImageData(0,0,a.width,a.height),diff=ctx.createImageData(a.width,a.height);let changed=0;
   for(let i=0;i<ref.data.length;i+=4){if([0,1,2,3].some(c=>ref.data[i+c]!==got.data[i+c])){changed++;diff.data[i]=255;diff.data[i+3]=255;}}ctx.putImageData(diff,0,0);return{changed,total:a.width*a.height,fraction:changed/(a.width*a.height),image:canvas.toDataURL('image/png').split(',')[1]};
  },{reference:reference.toString('base64'),actual:actual.toString('base64')});
  await writeFile(new URL(`${prefix}${name}-diff.png`,captures),Buffer.from(comparison.image,'base64'));delete comparison.image;assert.ok(comparison.fraction<=.05,`${name}: public/candidate pixel difference ${comparison.fraction}`);visualDiffs.push({name,reference:'local v5 candidate, not approved production golden',...comparison});
 }
 for(const theme of ['winter','newyear','aqua'])for(const state of Object.keys(labels)){
  await page.locator('#theme').selectOption(theme);await page.locator(`button[data-state="${state}"]`).click();await page.waitForFunction(({theme,state})=>window.mockupFrame.theme===theme&&window.mockupFrame.state===state,{theme,state});
  const actual=await page.evaluate(()=>({...window.mockupFrame}));assert.equal(actual.label,labels[state]);assert.equal(actual.textOnCue,true);
  assert.ok(actual.labelLayout.textWidth<=actual.labelLayout.box.width-.3,'label fits contrast backing');
  const luminance=hex=>{const rgb=hex.match(/[a-f0-9]{2}/gi).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
  const ink=luminance(actual.labelLayout.ink),back=luminance(actual.labelLayout.backing);assert.ok((Math.max(ink,back)+.05)/(Math.min(ink,back)+.05)>=4.5,'normal-text contrast on opaque backing');
  if(state==='stance'&&theme!=='aqua')await page.locator('#world').screenshot({path:new URL(`${prefix}${theme}-stance.png`,captures).pathname});
 }
 const motion=await page.evaluate(()=>({flow:[0,.25,.5,.75,1].map(p=>window.signPose('flow',p)),boxing:Array.from({length:101},(_,i)=>window.signPose('boxing',i/100)),stance:[0,.25,.5,.75,1].map(p=>window.signPose('stance',p))}));
 const gloveHands=pose=>pose.boxingPose?.hands??pose.hands;
 const leftPeak=Math.max(...motion.boxing.map(p=>gloveHands(p).find(h=>h.side==='left').depth));
 const rightPeak=Math.max(...motion.boxing.map(p=>gloveHands(p).find(h=>h.side==='right').depth));
 assert.ok(leftPeak>0&&rightPeak>0,'each jab has genuine depth excursion');
 const leftIndex=motion.boxing.findIndex(p=>gloveHands(p).find(h=>h.side==='left').depth===leftPeak),rightIndex=motion.boxing.findIndex(p=>gloveHands(p).find(h=>h.side==='right').depth===rightPeak);
 assert.ok(leftIndex<rightIndex,'left jab precedes right');
 assert.ok(gloveHands(motion.boxing[leftIndex]).find(h=>h.side==='right').jab<.02,'right glove waits for the left jab');
 const flowPose=p=>p.flowPose??p;
 assert.equal(flowPose(motion.flow[0]).crossed,false,'sabers begin uncrossed');assert.ok(motion.flow.some(p=>flowPose(p).crossed),'sabers swing into a crossed hold');
 assert.ok(motion.flow.some(p=>flowPose(motion.flow[0]).hands[0].angle!==flowPose(p).hands[0].angle),'saber swings, not a static icon');
 for(const pose of motion.stance){const feet=pose.stancePose??pose;for(const [sign,foot]of [[-1,feet.left],[1,feet.right]]){if(foot.y>1e-8)assert.ok(Math.abs(foot.angle)<1e-8,'front foot stays up during swap');assert.ok(foot.angle*sign<=1e-8,'rear foot never turns inward');}}
 assert.ok(gloveHands(motion.boxing[leftIndex]).find(h=>h.side==='left').scale>gloveHands(motion.boxing[0]).find(h=>h.side==='left').scale,'forward jab grows in perspective');
 const geometry=await page.evaluate(()=>typeof window.sampleIconBounds==='function'?window.sampleIconBounds():null);
 assert.ok(geometry,'existing actual sign geometry sampler retained');
 for(const [theme,signs]of Object.entries(geometry.states))for(const [state,bounds]of Object.entries(signs)){
  const circle=theme==='winter'?geometry.winterInscribedRadius:geometry.innerCircleRadius;
  if(theme==='newyear'){assert.ok(bounds.maxDiamond<geometry.innerCircleRadius,`${state} inside diamond`);assert.ok(bounds.labelDiamond<geometry.innerCircleRadius,`${state} label inside diamond`);}
  else {assert.ok(bounds.maxRadius<circle,`${theme}/${state} icon contained`);assert.ok(bounds.labelRadius<circle,`${theme}/${state} label contained`);}
 }
 const cardCount=await page.locator('.icon-card').count();assert.ok(cardCount>=5,'large sheet contains the five labelled signs and motion frames');
 await page.locator('#icon-sheet').screenshot({path:new URL(`${prefix}icon-sheet.png`,captures).pathname});
 {
  await page.goto(base);await page.waitForFunction(()=>window.mockupFrame);await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,4000)));
  // A newly appearing Boxing sign must begin with the left jab, not enter a hidden clock midway through the right jab.
  await page.waitForFunction(()=>window.mockupFrame.cycles.boxing>.60&&window.mockupFrame.cycles.boxing<.72);
  await page.locator('button[data-state="boxing"]').click();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const entry=await page.evaluate(()=>({...window.mockupFrame}));await writeFile(new URL('.tmp/v5-boxing-entry.json',root),JSON.stringify(entry,null,2)+'\n');
  assert.ok(entry.phase<.12,`new Boxing sign starts at beginning, got ${entry.phase}/${entry.boxingPose.activeHand}`);
  const set=async(key,value)=>{await page.locator(`#${key}-duration`).fill(String(value));assert.equal(await page.locator(`#${key}-duration-value`).textContent(),`${value} ms`);};
  for(const [key,value]of Object.entries({flow:2400,boxing:2400,arrow:950,stance:2400})){assert.equal(await page.locator(`#${key}-duration`).inputValue(),String(value));assert.ok(await page.locator(`#${key}-duration`).isVisible());}
  const sample=ms=>page.evaluate(duration=>new Promise(resolve=>{const rows=[],start=performance.now();function tick(time){rows.push({time,...window.mockupFrame});if(time-start>=duration)resolve(rows);else requestAnimationFrame(tick);}requestAnimationFrame(tick);}),ms);
  for(const [key,value]of Object.entries({flow:600,boxing:800,arrow:400,stance:500}))await set(key,value);
  const rows=await sample(3200);
  for(const [key,target]of Object.entries({flow:600,boxing:800,arrow:400,stance:1000})){const measured=period(rows,key);assert.ok(Math.abs(measured-target)<40,`${key}: ${measured}ms versus ${target}ms`);timings.push({key,target,measured,frames:rows.length});}
  await set('arrow',911);const unchanged=await sample(2600);for(const [key,target]of Object.entries({flow:600,boxing:800,stance:1000}))assert.ok(Math.abs(period(unchanged,key)-target)<40,`${key} unaffected by arrow input`);
  await page.locator('#play').click();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));const paused=await page.evaluate(()=>({...window.mockupFrame}));
  for(const [key,value]of Object.entries({flow:1333,boxing:1559,arrow:911,stance:1877}))await set(key,value);
  for(const row of await sample(200))for(const key of ['flow','boxing','arrow','stance'])assert.ok(Math.abs(row.cycles[key]-paused.cycles[key])<1e-7,`${key} paused position preserved on exact input`);
  await page.locator('#phase').fill('0.5');assert.equal(await page.locator('#play').textContent(),'Play motion');
  await page.screenshot({path:new URL(`${prefix}controls.png`,captures).pathname});
 }
 await page.setViewportSize({width:390,height:1000});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile layout fits');
 for(const key of ['flow','boxing','arrow','stance'])assert.ok(await page.locator(`#${key}-duration`).isVisible());
 await page.screenshot({path:new URL(`${prefix}mobile.png`,captures).pathname,fullPage:true});
 assert.deepEqual(errors,[]);const result={boundary:remote?'actual published v5 review':'actual local v5 WebGL review',base,reports,motion,geometry,cardCount,timings,visualDiffs,errors,installedAcceptance:false};
 await writeFile(new URL(`.tmp/v5-${remote?'public':'local'}-qa.json`,root),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,reports:reports.map(({name,state,label,phase})=>({name,state,label,phase})),motion:undefined}));
}finally{await browser?.close();if(server)await new Promise(resolve=>server.close(resolve));}
