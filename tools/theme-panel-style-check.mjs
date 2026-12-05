import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root = path.resolve('design/theme-panel-style');
const out = path.resolve(process.env.THEME_PANEL_OUTPUT || '.ui-fidelity/evidence/theme-panel-style-round2');
await mkdir(out, { recursive: true });
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.otf':'font/otf','.txt':'text/plain','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const server = createServer(async(req,res) => {
  try {
    const rel = decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'') || 'index.html';
    const file = path.resolve(root,rel);
    if (!file.startsWith(root+path.sep)) { res.writeHead(404).end(); return; }
    const body = await readFile(file); res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(body);
  } catch { res.writeHead(404).end(); }
});
if (!process.env.THEME_PANEL_URL) await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
const url = process.env.THEME_PANEL_URL || `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({headless:true,args:['--no-sandbox']});
const results = [], errors = [];
try {
  const page = await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1,reducedMotion:'no-preference'});
  page.on('pageerror',e => errors.push(String(e)));
  page.on('console',m => { if(m.type()==='error') errors.push(m.text()); });
  await page.goto(url); await page.waitForSelector('html[data-ready=true]');
  const geometry = await page.evaluate(async() => {
    const {renderPanel,PANEL_GEOMETRY,PANEL_SOURCE} = await import('./panel.js');
    const {aqua,aeroWhite,themes,borderOptions} = await import('./styles.js');
    const sets = [aqua,...themes.flatMap(t=>borderOptions[t.id].flatMap(o=>t.id==='aero'?[{...aeroWhite,borderStyle:o.id},{...t,borderStyle:o.id}]:[{...t,borderStyle:o.id}]))];
    return {source:PANEL_SOURCE,layout:PANEL_GEOMETRY,sets:sets.map(t=>({id:t.id,border:t.borderStyle,parts:renderPanel(document.createElement('canvas'),t)}))};
  });
  assert.match(geometry.source,/25d86124/);
  assert.equal(geometry.layout.w,760); assert.equal(geometry.layout.h,650);
  const normalized = geometry.sets.map(s=>JSON.stringify(s.parts));
  assert(normalized.every(s=>s===normalized[0]),'theme/option geometry differs');
  const parts = geometry.sets[0].parts;
  assert.equal(parts.length,19);
  const cards = parts.filter(p=>p.name.startsWith('v2-card'));
  const arrows = parts.filter(p=>p.name.startsWith('v2-row-prev')||p.name.startsWith('v2-row-next'));
  assert.equal(cards.length,9); assert.equal(arrows.length,6);
  assert(cards.every(p=>p.w===176&&p.h===120));
  assert.deepEqual([...new Set(cards.map(p=>p.x))],[604,800,996]);
  assert.deepEqual([...new Set(cards.map(p=>p.y))],[330,540,750]);
  assert.deepEqual([...new Set(arrows.map(p=>p.x))],[468,1132]);
  assert(arrows.every(p=>p.w===44&&p.h===44));
  const contrast = await page.evaluate(async() => {
    const {aqua,aeroWhite,themes} = await import('./styles.js');
    const {COVER_SCRIM} = await import('./panel.js');
    const rgb = c => c.match(/\w\w/g).map(x=>parseInt(x,16));
    const lum = v => {v=v.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];};
    const ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
    // Source-over is monotonic per channel: WHITE is worst-case among all cover RGB.
    // Ceil each composite channel to conservatively include 8-bit raster rounding.
    const worstWhite = rgb(COVER_SCRIM.fill).map(c=>Math.ceil(c*COVER_SCRIM.alpha+255*(1-COVER_SCRIM.alpha)));
    return {scrim:COVER_SCRIM,worstWhite,titleWorstCase:ratio(rgb(COVER_SCRIM.text),worstWhite),sets:[aqua,aeroWhite,...themes].map(t=>({id:t.id,surface:ratio(rgb(t.text),rgb(t.surface)),secondary:ratio(rgb(t.muted),rgb(t.surface)),arrow:ratio(rgb(t.text),rgb(t.backing))}))};
  });
  assert(contrast.scrim.alpha>0 && contrast.scrim.alpha<1,'title mat must be translucent');
  assert.equal(contrast.scrim.fill,'#0B4566'); assert.equal(contrast.scrim.text,'#F6F9FC');
  assert(contrast.titleWorstCase>=4.5,`worst-case title contrast ${contrast.titleWorstCase}`);
  for(const t of contrast.sets) for(const role of ['surface','secondary','arrow']) assert(t[role]>=4.5,`${t.id} ${role} contrast ${t[role]}`);
  // Real page animation, driven by its normal controls, not synthetic renderer timing.
  await page.locator('button[data-theme=winter]').click();
  const before = await page.locator('#variant').evaluate(c=>c.toDataURL());
  await page.waitForTimeout(420);
  const after = await page.locator('#variant').evaluate(c=>c.toDataURL());
  assert.notEqual(before,after,'Christmas lights do not twinkle');
  await page.locator('#motion').click();
  const paused = await page.locator('#variant').evaluate(c=>c.toDataURL());
  await page.waitForTimeout(240);
  assert.equal(await page.locator('#variant').evaluate(c=>c.toDataURL()),paused,'pause twinkle failed');
  const animation = 'Actual Christmas-light canvas changes over420ms; normal Pause twinkle control stops changes over240ms';
  let baselineCardPixels;
  for(const viewport of [{name:'desktop',width:1440,height:1000},{name:'phone',width:390,height:844}]) {
    await page.setViewportSize({width:viewport.width,height:viewport.height});
    for(const id of ['winter','newyear','aero']) {
      await page.locator(`button[data-theme=${id}]`).click();
      assert.equal(await page.locator('#themes button[aria-pressed=true]').count(),1);
      assert.equal(await page.locator('#borders button').count(),2);
      const optionIds = await page.locator('#borders button').evaluateAll(bs=>bs.map(b=>b.dataset.border));
      const optionImages = [];
      for(const border of optionIds) {
        await page.locator(`button[data-border=${border}]`).click();
        await page.waitForFunction(hash=>location.hash===hash,`#${id}/${border}`);
        assert.equal(await page.locator('#borders button[aria-pressed=true]').count(),1);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'horizontal overflow');
        assert.equal(await page.locator('.index').getAttribute('href'),'../');
        assert.equal(await page.locator('#reference-stage').getAttribute('data-environment'),id==='aero'?'aero':'aqua');
        assert.equal(await page.locator('#variant-stage').getAttribute('data-environment'),id);
        const actual = await page.evaluate(async() => {
          const {environments} = await import('./environments.js');
          const stages = ['reference-stage','variant-stage'].map(id=>document.getElementById(id));
          const images = await Promise.all(stages.map(stage=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve({id:stage.dataset.environment,url:image.src,width:image.naturalWidth,height:image.naturalHeight});image.onerror=reject;image.src=environments[stage.dataset.environment].src;})));
          const c=document.querySelector('#variant'),g=c.getContext('2d'),scale=c.width/760;
          const sample=(x,y)=>Array.from(g.getImageData(Math.round(x*scale),Math.round(y*scale),1,1).data);
          // Outside glyphs, inside title's dark scrim; footer point outside check ring.
          const pixels=[];for(const x of [96,292,488])for(const y of [72,282,492])pixels.push({title:sample(x+170,y+60),footer:sample(x+170,y+100)});
          return {images,pixels,backgrounds:stages.map(s=>getComputedStyle(s).backgroundImage),canvas:c.toDataURL()};
        });
        assert(actual.images.every(i=>i.width>=1280&&i.height>=720),'missing actual scene image');
        actual.images.forEach((image,index)=>assert(actual.backgrounds[index].includes(new URL(image.url).pathname),'background not applied'));
        for(const p of actual.pixels) {assert.equal(p.title[3],255);assert.deepEqual(p.footer,[11,69,102,255]);}
        if(!baselineCardPixels) baselineCardPixels=actual.pixels;
        assert.deepEqual(actual.pixels,baselineCardPixels,'title/owner mat changes by theme');
        optionImages.push(actual.canvas); delete actual.canvas;
        if(id==='aero') {
          assert.equal(await page.locator('#reference-title').textContent(),'Original white');
          assert.equal(await page.locator('#theme-title').textContent(),'Current dark (Home v2)');
          assert.equal(actual.images[0].url,actual.images[1].url,'Aero comparisons have different backgrounds');
          const fillPixels = await page.evaluate(()=>['reference','variant'].map(id=>Array.from(document.getElementById(id).getContext('2d').getImageData(80,80,1,1).data)));
          assert.deepEqual(fillPixels,[[246,249,252,255],[11,69,102,255]],'wrong white/dark Home token sets');
          await page.locator('#aqua-reference summary').click();
          assert.equal(await page.locator('#aqua').isVisible(),true); await page.locator('#aqua-reference summary').click();
        }
        const screenshot=path.join(out,`${viewport.name}-${id}-${border}.png`);
        await page.screenshot({path:screenshot,fullPage:true});
        results.push({viewport:viewport.name,id,border,screenshot,...actual});
      }
      assert.notEqual(optionImages[0],optionImages[1],`${id} border options look identical`);
    }
  }
  let indexJourney = 'local link target only';
  if(process.env.THEME_PANEL_URL) {
    await page.locator('.index').click(); await page.waitForURL(new URL('../',url).href);
    const entry=page.getByRole('link',{name:'Theme panel styles',exact:true});assert.equal(await entry.count(),1);
    assert.equal(await entry.evaluate(a=>a.href),url);await entry.click();await page.waitForSelector('html[data-ready=true]');
    indexJourney='public panel → Index → Theme panel styles → panel passed';
  }
  assert.equal(errors.length,0,errors.join('\n'));
  const report={status:'pass',round:2,url,testedAt:new Date().toISOString(),indexJourney,source:geometry.source,paintSource:'menu-layouts@eb43f51741c951a901cc9048802691b78c498463',geometry:geometry.layout,variantCount:geometry.sets.length,parts,contrast,animation,results,errors,scope:'Actual static review-page browser checks; raw panoramas are illustrative crops, not game camera or WebXR/physical/golden/theme approval.'};
  await writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({status:'pass',variants:geometry.sets.length,parts:parts.length,screenshots:results.length,titleWorstCase:contrast.titleWorstCase,animation,errors,output:out},null,2));
} finally {await browser.close();if(server.listening)await new Promise(resolve=>server.close(resolve));}
