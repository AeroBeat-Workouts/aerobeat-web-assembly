import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root = path.resolve('design/theme-panel-style');
const out = path.resolve(process.env.THEME_PANEL_OUTPUT || '.ui-fidelity/evidence/theme-panel-style');
await mkdir(out, { recursive: true });
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.otf':'font/otf','.txt':'text/plain'};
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
  const page = await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
  page.on('pageerror',e => errors.push(String(e)));
  page.on('console',m => { if(m.type()==='error') errors.push(m.text()); });
  await page.goto(url); await page.waitForSelector('html[data-ready=true]');
  const geometry = await page.evaluate(async() => {
    const {renderPanel,PANEL_GEOMETRY,PANEL_SOURCE} = await import('./panel.js');
    const {aqua,themes} = await import('./styles.js');
    const sets = [aqua,...themes].map(t=>({id:t.id,parts:renderPanel(document.createElement('canvas'),t)}));
    return {source:PANEL_SOURCE,layout:PANEL_GEOMETRY,sets};
  });
  assert.match(geometry.source,/25d86124/);
  assert.equal(geometry.layout.w,760); assert.equal(geometry.layout.h,650);
  const normalized = geometry.sets.map(s=>JSON.stringify(s.parts));
  assert(normalized.every(s=>s===normalized[0]),'theme geometry differs');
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
    const {aqua,themes} = await import('./styles.js');
    const lum = c => {const v=c.match(/\w\w/g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];};
    const ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
    return [aqua,...themes].map(t=>({id:t.id,title:ratio(t.text,t.backing),secondary:ratio(t.muted,t.backing),row:ratio(t.text,t.row),surface:ratio(t.text,t.surface)}));
  });
  for(const t of contrast) for(const role of ['title','secondary','row','surface']) assert(t[role]>=4.5,`${t.id} ${role} contrast ${t[role]}`);
  for(const viewport of [{name:'desktop',width:1440,height:1000},{name:'phone',width:390,height:844}]) {
    await page.setViewportSize(viewport);
    for(const id of ['winter','newyear','aero']) {
      await page.locator(`button[data-theme=${id}]`).click();
      await page.waitForFunction(id=>location.hash===`#${id}`,id);
      assert.equal(await page.locator('button[aria-pressed=true]').count(),1);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'horizontal overflow');
      assert.equal(await page.locator('.index').getAttribute('href'),'../');
      const screenshot=path.join(out,`${viewport.name}-${id}.png`);
      await page.screenshot({path:screenshot,fullPage:true});
      results.push({viewport:viewport.name,id,screenshot});
    }
  }
  let indexJourney = 'local link target only';
  if (process.env.THEME_PANEL_URL) {
    await page.locator('.index').click();
    await page.waitForURL(new URL('../', url).href);
    const entry = page.getByRole('link', {name:'Theme panel styles',exact:true});
    assert.equal(await entry.count(),1,'expected one review-index button');
    assert.equal(await entry.evaluate(a=>a.href),url);
    await entry.click();
    await page.waitForSelector('html[data-ready=true]');
    indexJourney = 'public panel → Index → Theme panel styles → panel passed';
  }
  assert.equal(errors.length,0,errors.join('\n'));
  const report={status:'pass',url,testedAt:new Date().toISOString(),indexJourney,source:geometry.source,geometry:geometry.layout,parts,contrast,results,errors,scope:'Static review mockup browser evidence; not game, WebXR, installed or human acceptance.'};
  await writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({status:'pass',variants:4,parts:parts.length,screenshots:results.length,contrast,errors,output:out},null,2));
} finally { await browser.close(); if (server.listening) await new Promise(resolve=>server.close(resolve)); }
