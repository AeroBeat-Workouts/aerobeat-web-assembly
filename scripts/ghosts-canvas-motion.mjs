// Natural normal-Play canvas capture/profile only: never drives a pose, clock, input or judge.
export function isExpectedGhostMovieDecodeAbort(event,movie){return Boolean(movie?.canvasOnly&&movie.naturalNormalPlay&&movie.bytes>=1024&&movie.width>0&&movie.height>0&&event.type==='requestfailed'&&event.resourceType==='media'&&event.reason==='net::ERR_ABORTED'&&typeof movie.validationBlobUrl==='string'&&movie.validationBlobUrl.startsWith('blob:')&&event.url===movie.validationBlobUrl);}
export async function captureGhostNativeFrameProfile(page, seconds) {
  const beforeViewport=page.viewportSize();
  await page.setViewportSize({width:1832,height:1920});
  try{return await page.evaluate(async seconds=>{
    const app=window.__integration.menu.app,g=document.querySelector('aero-game'),device=app.graphicsDevice,rows=[];
    const clock=()=>g.graph.gameplay.getSnapshot().session.timelinePositionMs;
    let began=null,last=null,bodyDraws=0,equipmentDraws=0;const startSongMs=clock(),actor=g.graph.renderer.ghostActor,draw=device.draw;
    device.draw=function(primitive,...args){const before=this._drawCallsPerFrame,result=Reflect.apply(draw,this,[primitive,...args]),delta=this._drawCallsPerFrame-before;if(delta>0){if(actor.bodyInstance?.mesh.primitive.includes(primitive))bodyDraws+=delta;else if(actor.parts.some(p=>p.enabled&&p.render?.meshInstances.some(m=>m.mesh.primitive.includes(primitive))))equipmentDraws+=delta;}return result;};
    const pre=()=>{began=performance.now();bodyDraws=equipmentDraws=0;},post=()=>{const now=performance.now();if(began!==null)rows.push({renderSubmissionWallMs:now-began,renderedFrameIntervalMs:last===null?null:now-last,sceneDrawCalls:device._drawCallsPerFrame??app.stats.drawCalls.total,bodyDrawCalls:bodyDraws,equipmentDrawCalls:equipmentDraws,ghostVisible:actor.visible});last=now;};
    app.on('prerender',pre);app.on('postrender',post);
    try{await new Promise(resolve=>setTimeout(resolve,seconds*1000));}
    finally{app.off('prerender',pre);app.off('postrender',post);device.draw=draw;}
    const layer=app.xr.session?.renderState?.baseLayer;
    return{startSongMs,endSongMs:clock(),requestedSeconds:seconds,canvas:{width:device.canvas.width,height:device.canvas.height},xrFramebuffer:layer?{width:layer.framebufferWidth,height:layer.framebufferHeight}:null,cpuThrottleRate:1,rows,softwareOnly:true,physicalQuestPerformance:false,gpuTimeMs:null,limitations:['Natural normal-game production renderer at requested1832x1920 viewport; actual canvas/XR framebuffer sizes recorded, not presumed.','Render submission wall time is CPU prerender-to-postrender; frame intervals include pacing and other work, neither is GPU time.','GPU time is measured separately in isolated studio when supported; this software-rendered game profile is not Quest hardware performance.']};
  },seconds);}finally{if(beforeViewport)await page.setViewportSize(beforeViewport);}
}

export async function captureGhostCanvasMotion(page, seconds) {
  return page.evaluate(async seconds => {
    const g=document.querySelector('aero-game'),canvas=window.__integration.menu.app.graphicsDevice.canvas;
    const clock=()=>g.graph.gameplay.getSnapshot().session.timelinePositionMs;
    const mimeType=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
    if(!mimeType||!canvas.captureStream)throw Error('Native canvas recording unavailable');
    const stream=canvas.captureStream(30),chunks=[],recorder=new MediaRecorder(stream,{mimeType});
    const startSongMs=clock(),started=performance.now();let timer;
    const stopped=new Promise((resolve,reject)=>{recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=resolve;recorder.onerror=e=>reject(Error(e.error?.message??'Native canvas recorder failed'));});stopped.catch(()=>{});
    try{recorder.start(250);timer=setTimeout(()=>recorder.stop(),seconds*1000);await stopped;}
    finally{clearTimeout(timer);if(recorder.state!=='inactive')recorder.stop();stream.getTracks().forEach(t=>t.stop());}
    const endSongMs=clock(),blob=new Blob(chunks,{type:mimeType});
    if(blob.size<1024||endSongMs-startSongMs<seconds*800)throw Error('Native motion video empty or original clock did not advance');
    const video=document.createElement('video'),url=URL.createObjectURL(blob);video.muted=true;
    try{
      await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Native motion WebM decode timeout')),15000);video.onloadeddata=()=>{clearTimeout(timeout);resolve();};video.onerror=()=>{clearTimeout(timeout);reject(Error('Native motion WebM decode failed'));};video.src=url;video.load();});
      if(!video.videoWidth||!video.videoHeight)throw Error('Native motion WebM has no decoded picture');
      const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));
      return{base64:btoa(binary),bytes:bytes.length,mimeType,width:video.videoWidth,height:video.videoHeight,startSongMs,endSongMs,wallSeconds:(performance.now()-started)/1000,canvasOnly:true,naturalNormalPlay:true,validationBlobUrl:url};
    }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url);}
  },seconds);
}
