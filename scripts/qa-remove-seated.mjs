// Retired Seated choice migration on the real native Game menu. No media requests or playback.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
const root = path.resolve(process.env.BUILD_DIR ?? 'dist-integration'), out = process.env.OUT ?? 'seated-proof';
await fs.mkdir(out, { recursive: true });
const origin = process.env.LIVE_URL ?? 'https://aerobeat-workouts.com/review/comfort-local/';
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let stopped = false;
const modes = process.env.QA_MODES === 'desktop' ? [false] : process.env.QA_MODES === 'iwer' ? [true] : [false, true];
try { for (const xr of modes) {
  const mode = xr ? 'iwer' : 'desktop', errors = [], changes = [];
  const page = await browser.newPage({ viewport: xr ? { width: 1440, height: 720 } : { width: 1600, height: 1000 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(30000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if ([429, 503].includes(r.status())) { stopped = true; errors.push(`STOP ${r.status()} ${r.url()}`); void browser.close(); } });
  await page.route('**/*', async r => {
    const req = r.request(), u = new URL(req.url());
    if (!process.env.LIVE_URL && u.href.startsWith(origin)) {
      const file = path.resolve(root, u.pathname.slice(new URL(origin).pathname.length) || 'integration.html');
      if (!file.startsWith(root + '/')) return r.abort();
      return r.fulfill({ path: file });
    }
    if (/\.(?:mp3|ogg|wav|mp4|webm)(?:$|\?)/i.test(u.pathname) || !['GET', 'HEAD', 'OPTIONS'].includes(req.method()) || /\/(pick|convert|play|plays|conversion|packages?|downloads?|audio|streams?|media|blobs?)(\/|$)/i.test(u.pathname)) return r.abort();
    return r.continue();
  });
  if (process.env.PHASE !== 'before') await page.addInitScript(()=>{
    if (!sessionStorage.getItem('seated-migration-seeded')) {
      localStorage.setItem('aerobeat.previewChoices.v1', JSON.stringify({mode:'flow',lane:'off',knees:false,modifiers:{seated:true,noObstacles:false,noBombs:false,earlySpawn:false,oneHanded:null,speed:1}}));
      sessionStorage.setItem('seated-migration-seeded','1');
    }
  });
  if (xr) await page.addInitScript({ content: await fs.readFile(process.env.IWER_JS, 'utf8') + ';window.__xrDevice=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:true});__xrDevice.installRuntime({forceInstall:true});' });
  let lastAction = null;
  async function press(key, hover = false) {
    lastAction = key;
    const handle = await page.waitForFunction(key => {
      const x = window.__integration, m = x.menu;
      if (x.auth.signedIn !== false) throw Error('Guest required');
      const i = [...x.round5.kit.items].find(i => i.key === key && i.alive && !i.removing);
      if (m.moving || !i?.target?.live || i.hidden || i.disabled || i.locked || i.show < .99 || i.want !== 1) return false;
      const t = i.root.getPosition();
      if (m.xr.active) {
        const d = window.__xrDevice, c = d.controllers.right, p = m.context.camera.parent.getPosition();
        c.position.set(d.position.x + .18, d.position.y - .35, d.position.z - .25);
        const dx = t.x-p.x-c.position.x, dy=t.y-p.y-c.position.y, dz=t.z-p.z-c.position.z;
        const q=[dy,-dx,0,Math.hypot(dx,dy,dz)-dz]; c.quaternion.set(...q.map(v=>v/Math.hypot(...q)));
        return { xr:true };
      }
      const canvas=m.app.graphicsDevice.canvas,b=canvas.getBoundingClientRect(),p=m.context.camera.camera.worldToScreen(t),hit=m.hands.targetsOnScreen()[i.id];
      if (!hit || p.x<hit.left || p.x>hit.right || p.y<hit.top || p.y>hit.bottom) return false;
      return {x:b.left+p.x*b.width/canvas.width,y:b.top+p.y*b.height/canvas.height};
    }, key);
    const t = await handle.jsonValue(); await handle.dispose();
    if (t.xr) { await page.waitForTimeout(1100); if (!hover) { await page.evaluate(()=>__xrDevice.controllers.right.updateButtonValue('trigger',1)); await page.waitForTimeout(950); await page.evaluate(()=>__xrDevice.controllers.right.updateButtonValue('trigger',0)); } }
    else if (hover) await page.mouse.move(t.x,t.y);
    else { await page.mouse.click(t.x,t.y,{delay:80}); await page.mouse.move(1590,500); }
    await page.waitForTimeout(900);
  }
  async function expose(key) {
    for(let n=0;n<30;n++) {
      const action=await page.evaluate(key=>{const i=[...__integration.round5.kit.items].find(i=>i.key===key&&i.alive&&!i.removing);if(!i)throw Error('missing '+key);const views=i.scrollViewports??[];if(views.length&&views.every(v=>i.y-i.h/2>=v.y-.01&&i.y+i.h/2<=v.y+v.h+.01))return null;if(!i.hidden&&!i.disabled&&i.show>.98&&i.want===1&&i.target?.live)return null;return `preview-workout-${views.some(v=>i.y-i.h/2<v.y-.01)?'up':'down'}`;},key);
      if(!action)return; await press(action); await page.waitForTimeout(350);
    } throw Error('not exposed '+key);
  }
  async function shot(name) {
    if(!xr) return page.screenshot({path:`${out}/${mode}-${name}.png`});
    const image=await page.evaluate(()=>new Promise((resolve,reject)=>{const app=__integration.menu.app,t=setTimeout(()=>reject(Error('frame timeout')),10000);app.once('postrender',()=>{clearTimeout(t);try{const gl=app.graphicsDevice.gl,l=app.xr.session.renderState.baseLayer,w=l.framebufferWidth,h=l.framebufferHeight;if(w!==1440||h!==720||app.xr.views.list.length!==2)throw Error('not stereo');const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d'),im=ctx.createImageData(w,h),b=new Uint8Array(w*h*4),old=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);try{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,l.framebuffer);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b)}finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old)}for(let i=0;i<h;i++)im.data.set(b.subarray((h-i-1)*w*4,(h-i)*w*4),i*w*4);ctx.putImageData(im,0,0);resolve(c.toDataURL())}catch(e){reject(e)}})}));
    await fs.writeFile(`${out}/${mode}-${name}.png`,Buffer.from(image.split(',')[1],'base64'));
  }
  try {
    assert(!stopped); await page.goto(process.env.LIVE_URL ?? origin+'integration.html',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__integration?.round5.route==='setup');
    if(!xr){ await press('setup-mouse'); await press('mouse-next'); }
    else {
      // Selecting VR starts the native session; Continue is exposed only after calibration.
      await press('setup-vr');
      await page.waitForFunction(()=>__integration.menu.app.xr.session!=null);
      await page.evaluate(()=>{const d=__xrDevice;d.position.set(0,1.6,0);d.quaternion.set(0,0,0,1);for(const [h,x] of [['left',-.8],['right',.8]]){d.controllers[h].position.set(x,1.4,-.05);d.controllers[h].quaternion.set(0,0,0,1);d.controllers[h].updateButtonValue('squeeze',1);}});
      await page.waitForTimeout(2600);
      await page.waitForFunction(()=>{const x=__integration,s=x.game.getBodyCalibrationSnapshot();return x.round5.route==='home'||(s.source==='xr'&&s.fresh&&s.tracking&&s.calibrationId)});
      await page.evaluate(()=>{for(const h of ['left','right'])__xrDevice.controllers[h].updateButtonValue('squeeze',0)});
      await page.waitForTimeout(1200); if(await page.evaluate(()=>__integration.round5.route)==='setup-vr') await press('enter-vr');
    }
    await page.waitForFunction(()=>__integration.round5.route==='home'); await page.waitForTimeout(1500); await press('v2-hero');
    await page.waitForFunction(()=>__integration.round5.route==='preview'); await page.waitForTimeout(1600);
    assert.equal(await page.evaluate(()=>__integration.state.athleteTier), null);
    const before = process.env.PHASE === 'before';
    const choices = await page.evaluate(()=>__integration.round5.previewSnapshot.modifiers);
    assert.equal(choices.some(c=>c.id==='seated'),before,'Seated availability');
    if (!before) {
      const locks = await page.evaluate(()=>Object.fromEntries([...__integration.round5.kit.items].filter(i=>i.alive&&!i.removing&&i.key?.startsWith('preview-mod-')).map(i=>[i.key.slice(12),Boolean(i.locked)])));
      for(const id of ['mirror','speed','ghostNotes','noHop']) assert.equal(locks[id],true,id);
      for(const id of ['noObstacles','noBombs','earlySpawn']) assert.equal(locks[id],false,id);
    }
    await expose(before ? 'preview-mod-seated' : 'preview-mod-video');
    await shot('modifiers'); changes.push({choices});
    if (!before) {
      for (const id of ['noObstacles','noBombs','earlySpawn']) {
        await expose('preview-mod-'+id); await press('preview-mod-'+id);
        assert.equal(await page.evaluate(id=>__integration.round5.previewSnapshot.modifiers.find(c=>c.id===id).selected,id),true);
      }
      const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('aerobeat.previewChoices.v1')));
      assert.notEqual(saved.modifiers.seated,true); changes.push({saved});
      await shot('comfort-preserved');
      if (!xr) {
        await page.reload({waitUntil:'domcontentloaded'});
        await page.waitForFunction(()=>window.__integration?.round5.route==='setup');
        await press('setup-mouse'); await press('mouse-next');
        await page.waitForFunction(()=>__integration.round5.route==='home'); await page.waitForTimeout(1500); await press('v2-hero');
        await page.waitForFunction(()=>__integration.round5.route==='preview'); await page.waitForTimeout(1600);
        const restored=await page.evaluate(()=>__integration.round5.previewSnapshot.modifiers);
        assert.equal(restored.some(c=>c.id==='seated'),false);
        for(const id of ['noObstacles','noBombs','earlySpawn']) assert.equal(restored.find(c=>c.id===id).selected,true,id+' restored');
        changes.push({restored}); await expose('preview-mod-video'); await shot('reloaded');
      }
    }
    assert.deepEqual(errors,[]); console.log(mode,'PASS Seated '+(before?'before':'removed'),JSON.stringify(changes));
  } catch(e) {
    process.exitCode=1; console.error(mode,e.stack);
    const controls = await page.evaluate(()=>{const x=window.__integration,m=x?.menu;if(!m)return null;const hits=m.hands.targetsOnScreen();return [...x.round5.kit.items].filter(i=>i.alive&&!i.removing&&i.key?.startsWith('preview-')).map(i=>({key:i.key,hidden:i.hidden,disabled:i.disabled,locked:i.locked,show:i.show,want:i.want,live:i.target?.live,y:i.y,h:i.h,viewports:i.scrollViewports?.map(v=>({y:v.y,h:v.h})),hit:hits[i.id]}));}).catch(()=>null);
    await fs.writeFile(`${out}/${mode}-failure-controls.json`,JSON.stringify({lastAction,controls},null,2));
    await shot('error').catch(()=>{});
  }
  finally {const runtime=await page.evaluate(()=>window.__integration?({app:__integration.game.getSnapshot().app,route:__integration.round5.route,xr:__integration.menu.xr.active,calibration:__integration.game.getBodyCalibrationSnapshot()}):null).catch(()=>null); await fs.writeFile(`${out}/${mode}-results.json`,JSON.stringify({changes,errors,runtime},null,2));await page.close();}
} } finally { await browser.close(); }
