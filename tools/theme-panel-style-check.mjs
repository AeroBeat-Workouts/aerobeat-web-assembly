import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root = path.resolve('design/theme-panel-style');
const out = path.resolve(process.env.THEME_PANEL_OUTPUT || '.ui-fidelity/evidence/theme-panel-style-round3');
await mkdir(out, {recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.otf':'font/otf','.txt':'text/plain','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const server=createServer(async(req,res)=>{
  try {
    const rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'')||'index.html';
    const file=path.resolve(root,rel);if(!file.startsWith(root+path.sep)){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(await readFile(file));
  } catch {res.writeHead(404).end();}
});
if(!process.env.THEME_PANEL_URL)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url=process.env.THEME_PANEL_URL||`http://127.0.0.1:${server.address().port}/`;
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const results=[],errors=[],animation=[];
// Reuse menu-kit-e2e.mjs's project-owned channel40/native-canvas comparator.
// Full-page images keep their scale; differing page heights get bottom padding only.
async function compareAnchor(page,reference,real,prefix){
  const inputs=await Promise.all([reference,real].map(file=>readFile(file)));
  const result=await page.evaluate(async([a,b])=>{
    const load=async b64=>{const image=new Image();image.src='data:image/png;base64,'+b64;await image.decode();return image;};
    const [A,B]=await Promise.all([load(a),load(b)]);if(A.width!==B.width)throw Error('Anchor viewport width mismatch');
    const w=A.width,h=Math.max(A.height,B.height),canvas=()=>new OffscreenCanvas(w,h),ca=canvas(),cb=canvas(),cd=canvas();
    for(const [c,image]of[[ca,A],[cb,B]]){const g=c.getContext('2d');g.fillStyle='#101b29';g.fillRect(0,0,w,h);g.drawImage(image,0,0);}
    const da=ca.getContext('2d').getImageData(0,0,w,h).data,db=cb.getContext('2d').getImageData(0,0,w,h).data,g=cd.getContext('2d'),im=g.createImageData(w,h);let count=0;
    for(let i=0;i<da.length;i+=4){const delta=Math.max(...[0,1,2].map(k=>Math.abs(da[i+k]-db[i+k])));if(delta>40){count++;im.data[i]=255;}else{const gray=170+(da[i]+da[i+1]+da[i+2])/9;im.data[i]=im.data[i+1]=im.data[i+2]=gray;}im.data[i+3]=255;}
    g.putImageData(im,0,0);const composite=new OffscreenCanvas(w*3,h),cg=composite.getContext('2d');cg.drawImage(ca,0,0);cg.drawImage(cb,w,0);cg.drawImage(cd,w*2,0);
    const png=async c=>{const bytes=new Uint8Array(await(await c.convertToBlob({type:'image/png'})).arrayBuffer());let s='';for(let i=0;i<bytes.length;i+=0x8000)s+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(s);};
    return {tier:'freeform',advisory:true,channelThreshold:40,differing:count,total:w*h,percent:count*100/(w*h),referenceSize:[A.width,A.height],realSize:[B.width,B.height],method:'No resize; neutral bottom padding to common full-page height. New WebGL materials/projection/animation are approved design deltas, not an exact pixel golden.',diff:await png(cd),composite:await png(composite)};
  },inputs.map(bytes=>bytes.toString('base64')));
  const diff=path.join(out,prefix+'-diff.png'),composite=path.join(out,prefix+'-side-by-side.png');
  await writeFile(diff,Buffer.from(result.diff,'base64'));await writeFile(composite,Buffer.from(result.composite,'base64'));delete result.diff;delete result.composite;
  return {reference,real,diff,composite,...result};
}
try {
  const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1,reducedMotion:'no-preference'});
  const observe=p=>{p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});};observe(page);
  await page.goto(url);await page.waitForSelector('html[data-ready=true][data-renderer=webgl]');
  const geometry=await page.evaluate(async()=>{
    const {renderPanel,PANEL_GEOMETRY,PANEL_SOURCE}=await import('./panel.js');
    const {aqua,aeroWhite,themes,borderOptions}=await import('./styles.js');
    const sets=[aqua,...themes.flatMap(t=>borderOptions[t.id].flatMap(o=>t.id==='aero'?[{...aeroWhite,borderStyle:o.id},{...t,borderStyle:o.id}]:[{...t,borderStyle:o.id}]))];
    return {source:PANEL_SOURCE,layout:PANEL_GEOMETRY,sets:sets.map(t=>({id:t.id,border:t.borderStyle,parts:renderPanel(document.createElement('canvas'),t)}))};
  });
  assert.match(geometry.source,/25d86124/);assert.equal(geometry.layout.w,760);assert.equal(geometry.layout.h,650);
  const normalized=geometry.sets.map(s=>JSON.stringify(s.parts));assert(normalized.every(s=>s===normalized[0]),'theme geometry changed');
  const parts=geometry.sets[0].parts;assert.equal(parts.length,19);
  const cards=parts.filter(p=>p.name.startsWith('v2-card')),arrows=parts.filter(p=>p.name.startsWith('v2-row-prev')||p.name.startsWith('v2-row-next'));
  assert.equal(cards.length,9);assert.equal(arrows.length,6);assert(cards.every(p=>p.w===176&&p.h===120));
  assert.deepEqual([...new Set(cards.map(p=>p.x))],[604,800,996]);assert.deepEqual([...new Set(cards.map(p=>p.y))],[330,540,750]);
  assert.deepEqual([...new Set(arrows.map(p=>p.x))],[468,1132]);assert(arrows.every(p=>p.w===44&&p.h===44));
  const contrast=await page.evaluate(async()=>{
    const {aqua,aeroWhite,themes}=await import('./styles.js');const {COVER_SCRIM}=await import('./panel.js');
    const rgb=c=>c.match(/\w\w/g).map(x=>parseInt(x,16));
    const lum=v=>{v=v.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];};
    const ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
    const worstWhite=rgb(COVER_SCRIM.fill).map(c=>Math.ceil(c*COVER_SCRIM.alpha+255*(1-COVER_SCRIM.alpha)));
    return {scrim:COVER_SCRIM,worstWhite,titleWorstCase:ratio(rgb(COVER_SCRIM.text),worstWhite),sets:[aqua,aeroWhite,...themes].map(t=>({id:t.id,surface:ratio(rgb(t.text),rgb(t.surface)),secondary:ratio(rgb(t.muted),rgb(t.surface)),arrow:ratio(rgb(t.text),rgb(t.backing))}))};
  });
  assert(contrast.scrim.alpha>0&&contrast.scrim.alpha<1);assert.equal(contrast.scrim.fill,'#0B4566');assert.equal(contrast.scrim.text,'#F6F9FC');assert(contrast.titleWorstCase>=4.5);
  for(const t of contrast.sets)for(const role of ['surface','secondary','arrow'])assert(t[role]>=4.5,`${t.id} ${role} contrast`);
  async function ready(id,border){await page.waitForFunction(({id,border})=>document.documentElement.dataset.ready==='true'&&document.documentElement.dataset.theme===id&&(!border||document.documentElement.dataset.border===border),{id,border});}
  async function choose(id,border){await page.locator(`button[data-theme=${id}]`).click();await ready(id);if(border){await page.locator(`button[data-border=${border}]`).click();await ready(id,border);}}
  const image=()=>page.locator('#variant').evaluate(c=>c.toDataURL());
  let baselineCardPixels;
  for(const viewport of [{name:'desktop',width:1440,height:1000},{name:'phone',width:390,height:844}]){
    await page.setViewportSize({width:viewport.width,height:viewport.height});
    for(const id of ['winter','newyear','aero']){
      await choose(id);assert.equal(await page.locator('#themes button[aria-pressed=true]').count(),1);
      assert.equal(await page.locator('#borders button').count(),id==='aero'?5:2);
      const options=await page.locator('#borders button').evaluateAll(bs=>bs.map(b=>({id:b.dataset.border})));
      const optionImages=[];
      for(const option of options){
        const border=option.id;await page.locator(`button[data-border=${border}]`).click();await ready(id,border);
        const animated=await page.locator('#motion').isVisible();
        if(viewport.name==='desktop'&&animated){
          if(await page.locator('#motion').getAttribute('aria-pressed')==='true')await page.locator('#motion').click();
          const uploadsBefore=await page.evaluate(()=>window.themePanelReview.variant.textureUploads);
          const before=await image();
          if(id!=='aero')await page.locator('#variant').screenshot({path:path.join(out,`${id}-motion-a.png`)});
          await page.waitForTimeout(650);const after=await image();assert.notEqual(before,after,`${border} shader animation did not change actual WebGL pixels`);
          if(id!=='aero')await page.locator('#variant').screenshot({path:path.join(out,`${id}-motion-b.png`)});
          assert.equal(await page.evaluate(()=>window.themePanelReview.variant.textureUploads),uploadsBefore,`${border} reuploads textures during animation`);
          await page.locator('#motion').click();await page.waitForTimeout(30);const paused=await image();await page.waitForTimeout(250);assert.equal(await image(),paused,`${border} pause failed`);
          animation.push({border,observed:'actual WebGL pixels changed over650ms; normal Pause froze250ms; texture upload count stayed fixed',textureUploads:uploadsBefore});
        }else if(animated&&await page.locator('#motion').getAttribute('aria-pressed')==='false')await page.locator('#motion').click();
        assert.equal(await page.locator('#borders button[aria-pressed=true]').count(),1);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'horizontal overflow');
        assert.equal(await page.locator('.index').getAttribute('href'),'../');
        const actual=await page.evaluate(()=>{
          const state=window.themePanelReview;
          const sample=(id,x,y)=>{const c=document.getElementById(id),copy=document.createElement('canvas');copy.width=c.width;copy.height=c.height;const g=copy.getContext('2d');g.drawImage(c,0,0);const p=state.projectFace(id,x,y);return Array.from(g.getImageData(Math.round(p.x),Math.round(p.y),1,1).data);};
          const pixels=[];for(const x of [96,292,488])for(const y of [72,282,492])pixels.push({title:sample('variant',x+170,y+60),footer:sample('variant',x+170,y+100)});
          return {reference:state.reference,variant:state.variant,uploadedParts:state.uploadedParts,fontLoaded:document.fonts.check('700 23px "Aqua Sans"'),pixels,fill:['reference','variant'].map(id=>sample(id,40,40)),contexts:['reference','variant'].map(id=>{const gl=document.getElementById(id).getContext('webgl2');return gl instanceof WebGL2RenderingContext&&gl.getContextAttributes().preserveDrawingBuffer;}),backgrounds:['reference-stage','variant-stage'].map(id=>({environment:document.getElementById(id).dataset.environment,css:getComputedStyle(document.getElementById(id)).backgroundImage})),canvas:document.getElementById('variant').toDataURL()};
        });
        assert(actual.contexts.every(Boolean),'not actual preserved WebGL2');assert(actual.backgrounds.every(s=>s.css==='none'),'theme is a CSS background');
        assert.deepEqual(actual.backgrounds.map(s=>s.environment),[id==='aero'?'aero':'aqua',id]);
        assert.equal(actual.variant.meshInstances,3);assert.equal(actual.reference.meshInstances,3);
        assert.equal(actual.fontLoaded,true,'Aqua Sans font did not load');
        assert.deepEqual(actual.uploadedParts,parts,'native face upload has different Home parts');
        for(const panel of [actual.reference,actual.variant]){assert(panel.environment.width>=1280&&panel.environment.height>=720,'native scene texture missing');assert.equal(panel.faceTextureWidth,1520);assert.equal(panel.faceTextureHeight,1300);}
        if(id==='aero')assert.equal(actual.reference.environment.src,actual.variant.environment.src,'Aero scene textures differ');
        for(const p of actual.pixels){assert.equal(p.title[3],255);assert.deepEqual(p.footer,[11,69,102,255],'actual WebGL dark footer changed');}
        if(!baselineCardPixels)baselineCardPixels=actual.pixels;
        assert.deepEqual(actual.pixels,baselineCardPixels,'actual projected title/owner pixels differ by theme');
        optionImages.push(actual.canvas);delete actual.canvas;
        if(id==='aero'){
          assert.equal(await page.locator('#reference-title').textContent(),'Original white');assert.equal(await page.locator('#theme-title').textContent(),'Current dark (Home v2)');
          assert.deepEqual(actual.fill,[[246,249,252,255],[11,69,102,255]],'wrong actual white/dark face fill');
          await page.locator('#aqua-reference summary').click();await page.waitForFunction(()=>!!window.themePanelReview.aqua);assert(await page.locator('#aqua').isVisible());await page.locator('#aqua-reference summary').click();
        }
        const screenshot=path.join(out,`${viewport.name}-${id}-${border}.png`);await page.screenshot({path:screenshot,fullPage:true});results.push({viewport:viewport.name,id,border,screenshot,...actual});
      }
      assert.equal(new Set(optionImages).size,optionImages.length,`${id} has duplicate-looking border options`);
    }
  }
  assert.equal(animation.length,5,'missing animated style check');
  const referenceFolder=path.resolve('.ui-fidelity/evidence/theme-panel-style-round2-public');
  const prior=JSON.parse(await readFile(path.join(referenceFolder,'report.json'),'utf8'));
  const parity=[],add=(token,expected,actual)=>parity.push({token,expected,actual,tolerance:'exact',pass:JSON.stringify(expected)===JSON.stringify(actual)});
  const nativeParts=results[0].uploadedParts;
  for(const part of prior.parts)for(const key of ['x','y','w','h'])if(typeof part[key]==='number')add(part.name+'.'+key,part[key],nativeParts.find(p=>p.name===part.name)?.[key]);
  for(const key of ['fill','alpha','text','strip'])add('COVER_SCRIM.'+key,prior.contrast.scrim[key],contrast.scrim[key]);
  add('native.faceTextureWidth',1520,results[0].variant.faceTextureWidth);add('native.faceTextureHeight',1300,results[0].variant.faceTextureHeight);
  add('Aqua Sans loaded',true,results.every(r=>r.fontLoaded));
  add('actual dark footer RGBA',[11,69,102,255],results[0].pixels[0].footer);
  const aeroSample=results.find(r=>r.id==='aero');add('actual Original white fill',[246,249,252,255],aeroSample.fill[0]);add('actual Current dark fill',[11,69,102,255],aeroSample.fill[1]);
  assert(parity.every(row=>row.pass),'preserved Home token/geometry parity failed');
  await writeFile(path.join(out,'token-parity.json'),JSON.stringify(parity,null,2)+'\n');
  await writeFile(path.join(out,'token-parity.md'),'# Preserved Home rules\n\nGeometry lengths are source design coordinates before camera projection. Material appearance is an approved new design revision. Colours listed here are exact source tokens or actual projected flat-colour pixels.\n\n| Token | Reference | Actual | Result |\n|---|---|---|---|\n'+parity.map(r=>`| ${r.token} | ${JSON.stringify(r.expected)} | ${JSON.stringify(r.actual)} | ${r.pass?'PASS':'FAIL'} |`).join('\n')+'\n');
  const anchors=[];
  for(const viewport of ['desktop','phone'])for(const [id,border]of[['winter','christmas-lights'],['newyear','gold-sparkle']]){
    const prefix=`${viewport}-${id}-${border}`;anchors.push(await compareAnchor(page,path.join(referenceFolder,prefix+'.png'),path.join(out,prefix+'.png'),prefix));
  }
  const residuals=[
    'Approved: real rounded WebGL frame lighting/reflections replace flat2D border illustrations; shader time animates the requested decoration.',
    'Approved: New Year rising champagne bubbles and twinkling texture glints; Winter texture bulbs twinkle. Static fine gold filigree/wire silhouettes remain in the face texture.',
    'Approved: three new animated Aero proposals have no previous image golden and remain choices for Derrick.',
    'Expected camera delta: native projection frames the unchanged760x650 face. Padding50 restores the prior desktop face size after an initial padding80 preview made the face smaller.',
    'Expected background delta: Winter/Aero panoramas are now sampled rectilinearly in WebGL, not flat CSS crops. Aqua/New Year remain scene-image captures, not live whole worlds.',
    'Expected controls delta: Gold and three new Aero choices now show Play/Pause animation. Phone controls wrap. Full-page height may differ, recorded without image resizing.',
    'No exact pixel-golden or physical performance acceptance claimed. All strict retained Home geometry/cover/flat-paint rules pass independently.'
  ];
  await writeFile(path.join(out,'fidelity.json'),JSON.stringify({revision:3,tier:'freeform',tokenRows:parity.length,tokenRowsPassed:parity.filter(r=>r.pass).length,anchors,residuals},null,2)+'\n');
  await writeFile(path.join(out,'residual-deltas.md'),'# Round3 design deltas\n\n'+residuals.map(r=>'- '+r).join('\n')+'\n\nThe four diff images/metrics are advisory style-anchor comparisons. They are not a <5% golden claim. New rendered screenshots remain candidates for Derrick.\n');
  const fidelity={tokenRows:parity.length,tokenRowsPassed:parity.filter(r=>r.pass).length,anchors:anchors.map(({diff,composite,percent,tier,advisory})=>({diff,composite,percent,tier,advisory})),residuals};
  let indexJourney='local link target only';
  if(process.env.THEME_PANEL_URL){await page.locator('.index').click();await page.waitForURL(new URL('../',url).href);const entry=page.getByRole('link',{name:'Theme panel styles',exact:true});assert.equal(await entry.count(),1);assert.equal(await entry.evaluate(a=>a.href),url);await entry.click();await page.waitForSelector('html[data-ready=true]');indexJourney='public panel → Index → Theme panel styles → panel passed';}
  await page.close();
  const reduced=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'reduce'});observe(reduced);await reduced.goto(url+'#newyear/gold-sparkle');await reduced.waitForSelector('html[data-ready=true]');assert.equal(await reduced.locator('#motion').getAttribute('aria-pressed'),'true');const reducedBefore=await reduced.locator('#variant').evaluate(c=>c.toDataURL());await reduced.waitForTimeout(300);assert.equal(await reduced.locator('#variant').evaluate(c=>c.toDataURL()),reducedBefore,'reduced-motion did not start frozen');await reduced.close();
  assert.equal(errors.length,0,errors.join('\n'));
  const report={status:'pass',round:3,url,testedAt:new Date().toISOString(),indexJourney,source:geometry.source,paintSource:'menu-layouts@eb43f51741c951a901cc9048802691b78c498463',geometry:geometry.layout,variantCount:geometry.sets.length,parts,contrast,animation,fidelity,reducedMotion:'actual new reduced-motion page starts frozen',results,errors,scope:'Actual native PlayCanvas WebGL review. Background images rendered in scene; Winter/Aero panorama sampled rectilinearly. Not full-game integration, WebXR/physical performance or human golden acceptance.'};
  await writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({status:'pass',variants:geometry.sets.length,parts:parts.length,screenshots:results.length,titleWorstCase:contrast.titleWorstCase,animation,reducedMotion:report.reducedMotion,indexJourney,errors,output:out},null,2));
}finally{await browser.close();if(server.listening)await new Promise(resolve=>server.close(resolve));}
