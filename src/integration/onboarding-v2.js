// @ts-check
// Presentation only. Native calibration, account gates and all persistence remain host-owned.
import {buildOnboarding,onboardingGeometry,onboardingPanel,onboardingChoice,onboardingButton,
  setOnboardingEnabled,calibrationPanel,part,text,glyph,rr,rowBackground,wrapLines,palette,
  homeV2Chevron} from '@aerobeat/web-ui/menu-kit';
import {createCalibrationScreen} from '@aerobeat/web-ui/screens';

export const ONBOARDING_V2_ROUTES=Object.freeze(['setup','setup-webcam','setup-vr','birthday','handle','rights']);
const STEPS=Object.freeze([{id:'input',label:'Input'},{id:'calibrate',label:'Calibrate'},
  {id:'birthday',label:'Birthday'},{id:'handle',label:'Handle'},{id:'rights',label:'Music rights'}]);
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];

/**
 * Host supplies the SAME actual route data/actions as the existing first-run flow.
 * firstRun asserts the host's actual ordered prerequisites, not merely a new account;
 * editing/recalibration/returning contexts omit the tracker. Carry these flags with
 * every live native view, including the async saved-profile restore result.
 * Webcam continueEnabled comes only from webcamView(); VR enterVr retains the host's
 * existing enter-XR/begin-native-calibration/finish branch. No renderer manufactures readiness.
 */
export function renderOnboardingV2(kit,route,initial,actions) {
  if(!ONBOARDING_V2_ROUTES.includes(route))throw new Error(`Unported onboarding route: ${route}`);
  const menu=kit.menu,ctx={kit,menu},parts=[];
  let geo=onboardingGeometry(menu),view=initial??{},bindings=[],paints=[],shape='',removed=false,calibration=null;
  let paletteKey=JSON.stringify(palette),lastProgress,lastLocked,trackingScreen=null;
  const trackingModel=()=>({view:'tracking',title:'Webcam setup',subtitle:null,status:null,notice:null,
    progress:view.progress??null,locked:null,noticeAction:null,busy:false,disabled:false,tracking:view.tracking});
  // Only caller-painted content needs explicit visual dependencies. Static public
  // parts retain their textures; the real kit independently reskins theme borders.
  const watch=(p,values,live=()=>false)=>{paints.push({p,values,last:values(),live});return p;};
  const busy=()=>Boolean(view.busy||view.saving);
  const request=(enabled,fn,...args)=>{if(!removed&&enabled())return fn?.(...args);};
  const add=(p,patch)=>{parts.push(p);if(patch)bindings.push([p,patch]);return p;};
  const plate=(name,x,y,w,h,draw,onSelect)=>add(part(kit,name,x,y,w,h,draw,onSelect,{kind:'plate',noMat:true,depth:1.7}));
  const button=(name,x,y,w,h,label,fn,enabled=()=>!busy(),options={})=>
    add(onboardingButton(kit,name,x,y,w,h,label,()=>request(enabled,fn),options),()=>({enabled:enabled()}));
  const labelButton=(p,label)=>{bindings.push([p,()=>({obLabel:label()})]);return p;};
  const firstRun=()=>view.firstRun===true&&!view.editing&&!view.returning&&!view.recalibrating&&!view.under13Notice;
  function shell(step,backName,backAction,backLabel='Back') {
    const ob=buildOnboarding(ctx,{step:firstRun()?step:null,steps:STEPS,nextLabel:null});
    // Preserve Root's real native names using the same public button, not an alias/overlaid target.
    kit.remove(ob.back);parts.push(...ob.parts.filter(p=>p!==ob.back));
    if(backAction)button(backName,ob.back.x,geo.navY,ob.back.w,ob.back.h,backLabel,backAction,
      ()=>route==='setup-webcam'||route==='setup-vr'||!busy());
  }
  function status(name='body-calibration-status',y=778) {
    watch(plate(name,800,y,geo.w-80,86,(g,W,H)=>{
      const lines=wrapLines(g,view.error||view.status||'',W-32,{size:20,weight:400});
      lines.slice(0,3).forEach((line,i)=>text(g,line,W/2,24+i*25,{size:20,weight:400,align:'center',color:palette.text,max:W-32}));
    }),()=>[view.error||view.status||'']);
  }
  function setup() {
    add(onboardingPanel(kit,'ob-panel',null,{title:view.signedIn?`Welcome Back, ${(view.handle??'').split('#')[0]}`:'Welcome To AeroBeat',subtitle:'How are you working out today?'}));
    const tileW=(geo.w-72)/2,dx=tileW/2+12;
    for(const [input,x,icon,label,sub] of [['webcam',800-dx,'webcam','Webcam','Play with your camera'],['vr',800+dx,'headset','VR','Play in your headset']]){
      add(onboardingChoice(kit,`setup-${input}`,x,560,tileW,300,{icon,label,sub,
        onSelect:()=>request(()=>!busy(),actions.selectInput,input)}),()=>({enabled:!busy(),selected:view.input===input}));
    }
    const known=view.signedIn===true;
    button(known?'setup-switch':'setup-signin',800,780,320,56,known?'Switch Account':'Sign In',known?actions.switchAccount:actions.signIn);
    shell('input',null,null);
  }
  function drawCamera(g,W,H) {
    if(view.step==='framing') {
      const image=view.videoImage,iw=image?.videoWidth||image?.naturalWidth||image?.width,ih=image?.videoHeight||image?.naturalHeight||image?.height;
      if(iw>0&&ih>0){
        const x=20,y=20,w=W-40,h=H-40,scale=Math.max(w/iw,h/ih);
        g.save();rr(g,x,y,w,h,18);g.clip();g.translate(x+w,y);g.scale(-1,1);
        g.drawImage(image,(w-iw*scale)/2,(h-ih*scale)/2,iw*scale,ih*scale);g.restore();
      }else glyph(g,'webcam',W/2,100,44,palette.text);
      return;
    }
    glyph(g,'webcam',W/2,90,44,palette.text);
    text(g,view.step==='blocked'?'The camera is blocked':'AeroBeat needs your camera',W/2,190,{size:24,align:'center',max:W-40});
    text(g,'Video stays on this device. Nothing is recorded.',W/2,226,{size:18,weight:400,align:'center',color:palette.mutedText,max:W-40});
  }
  function webcam() {
    if(view.step==='tracking') {
      trackingScreen=createCalibrationScreen(ctx,{model:trackingModel(),actions:{retry:()=>{actions.retry?.();}}});
      shell('input','back',actions.back);
      button('camera-continue',800+geo.w/2-24-(geo.narrow?200:220)/2,geo.navY,geo.narrow?200:220,64,'Next',actions.continue,
        ()=>view.continueEnabled===true&&!busy(),{primary:true,icon:'next',iconSide:'right'});
      return;
    }
    const calibrating=view.step==='framing'&&!view.returning&&!view.videoImage;
    if(calibrating){
      calibration=calibrationPanel({kit,state:{input:'webcam'}},{name:'ob-panel',title:'Webcam setup',subtitle:'Follow the native calibration prompt. Your camera stays on this device.'});
      parts.push(...calibration.parts);
      // The real native pipeline currently owns its preview; this is its live status, not a fake image.
      status('camera-preview',778);
    }else{
      add(onboardingPanel(kit,'ob-panel',null,{title:'Webcam setup',subtitle:view.returning?'Checking your position using saved calibration.':'Camera, then framing, then a T-pose'}));
      watch(plate('camera-preview',800,476,Math.min(560,geo.w-48),290,drawCamera),
        ()=>[view.step,view.videoImage],()=>view.step==='framing'&&Boolean(view.videoImage));status();
    }
    button('allow-camera',800,700,320,64,'Allow camera',actions.allowCamera,()=>view.step==='permission'&&!busy(),{primary:true,icon:'webcam'});
    bindings.push([parts.at(-1),()=>({hidden:view.step!=='permission'})]);
    button('camera-retry',800,700,280,64,'Try again',actions.retry,()=>view.step==='blocked'&&!busy());
    bindings.push([parts.at(-1),()=>({hidden:view.step!=='blocked'})]);
    shell(view.step==='framing'?'calibrate':'input','back',actions.back);
    const go=button('camera-continue',800+geo.w/2-24-(geo.narrow?200:220)/2,geo.navY,geo.narrow?200:220,64,'Continue',actions.continue,
      ()=>view.step==='framing'&&view.continueEnabled===true&&!busy(),{primary:true,icon:'next',iconSide:'right'});
    bindings.push([go,()=>({hidden:view.step!=='framing'})]);
  }
  function vr() {
    if(view.xrActive&&!view.returning){
      calibration=calibrationPanel({kit,state:{input:'vr'}},{title:'VR setup',subtitle:'Follow the native headset and controller calibration prompt.'});parts.push(...calibration.parts);
    }else{
      add(onboardingPanel(kit,'ob-panel',null,{title:'VR setup',subtitle:view.xrActive?'Checking headset and controller tracking using saved calibration.':'Put on your headset and press Enter VR.'}));
    }
    status();shell(view.xrActive?'calibrate':'input','back',actions.back);
    if(view.xrActive){
      button('enter-vr',800+geo.w/2-24-(geo.narrow?200:220)/2,geo.navY,geo.narrow?200:220,64,'Continue',actions.enterVr,()=>!busy(),{primary:true,icon:'next',iconSide:'right'});
    }else{
      add(onboardingChoice(kit,'enter-vr',800,560,Math.min(360,geo.w-48),300,{icon:'headset',label:'Enter VR',sub:'Start your headset session',onSelect:()=>request(()=>!busy(),actions.enterVr)}),()=>({enabled:!busy()}));
    }
  }
  function birthday() {
    if(view.under13Notice===true){
      add(onboardingPanel(kit,'age-guest-notice',(g,W)=>{
        wrapLines(g,'You need to be 13 or older to have an AeroBeat account. You can keep playing as a guest.',W-80,{size:25,weight:400}).forEach((line,i)=>text(g,line,W/2,220+i*34,{size:25,weight:400,align:'center',max:W-80}));
      }));
      button('age-guest-continue',800,640,Math.min(380,geo.w-48),70,'Continue as guest',actions.cancel,()=>!busy(),{primary:true});
      shell(null,null,null);return;
    }
    add(onboardingPanel(kit,'ob-panel',null,{title:"When's your birthday?"}));
    const frozen=()=>busy()||Boolean(view.confirming),chev=166,tenW=geo.narrow?70:110,ten=chev+22+14+tenW/2;
    for(const [key,y,down,up,prev,next] of [['month',345,'month-down','month','prev','next'],['year',445,'year-down','year-up','down','up'],['day',545,'day-down','day-up','prev','next']]){
      watch(plate(`age-${key}-value`,800,y,260,80,(g,W,H)=>{
        rowBackground(g,W,H);text(g,key==='month'?MONTHS[view.month-1]??'':key==='day'&&view.day==null?'Day':String(view[key]),W/2,H/2+12,{size:34,align:'center',max:W-24});
      }),()=>[view[key]]);
      for(const [suffix,dir,id] of [[prev,'left',down],[next,'right',up]]){
        const p=add(homeV2Chevron(ctx,`age-${key}-${suffix}`,800+(dir==='left'?-chev:chev),y,dir,frozen(),()=>request(()=>!frozen(),actions.action,id)));
        bindings.push([p,()=>({enabled:!frozen()})]);
      }
    }
    for(const [delta,label,id] of [[-1,'-10 y','year-down-10'],[1,'+10 y','year-up-10']])button(`age-${id}`,800+delta*ten,445,tenW,56,label,()=>actions.action?.(id),()=>!frozen());
    if(view.confirming){
      watch(plate('age-confirm-card',800,650,geo.narrow?552:640,64,(g,W,H)=>{
        rr(g,0,0,W,H,16);g.fillStyle=palette.selectedFill;g.fill();
        const date=`${MONTHS[view.month-1]??''}${view.day==null?'':` ${view.day},`} ${view.year}`;
        text(g,view.happyBirthday===true?'Happy Birthday!':`Is this date correct? ${date}`,W/2,H/2+8,{size:geo.narrow?21:24,align:'center',max:W-48});
      }),()=>[view.month,view.day,view.year,view.happyBirthday]);
      button('age-change',680,745,220,60,'Change',()=>actions.action?.('edit'));
      labelButton(button('age-yes',920,745,220,60,'Yes',()=>actions.action?.('confirm'),()=>!busy()&&!view.invalidDate,{primary:true}),()=>view.saving?'Saving…':'Yes');
    }else{
      labelButton(button('age-save',800,650,300,64,'Save',()=>actions.action?.('save'),()=>!busy()&&!view.invalidDate,{primary:true}),()=>view.saving?'Saving…':'Save');
    }
    watch(plate('age-error',800,815,geo.w-48,42,(g,W)=>text(g,view.error??'',W/2,28,{size:17,weight:400,align:'center',color:palette.mutedText,max:W-24})),()=>[view.error??'']);
    shell('birthday','age-cancel',actions.cancel,'Cancel');
  }
  function handle() {
    add(onboardingPanel(kit,'ob-panel',null,{title:'Pick a handle',subtitle:'Pick a suggestion, or ask for more'}));
    for(const [_name,i] of (view.names??[]).slice(0,3).map((name,i)=>[name,i])){
      labelButton(button(`handle-${i}`,800,390+i*100,geo.w-96,72,'',()=>actions.pick?.(view.names[i])),()=>String(view.names[i]));
    }
    labelButton(button('handle-more',800,710,320,64,'More',actions.more),()=>view.saving?'Saving…':'More');
    status('handle-error',800);shell('handle','back',actions.cancel);
  }
  function rights() {
    add(onboardingPanel(kit,'ob-panel',null,{title:'Music rights',subtitle:'One last account step'}));
    const p=plate('rights-checkbox',800,460,geo.w-80,190,(g,W)=>{
      rowBackground(g,W,190);g.strokeStyle=palette.text;g.lineWidth=3;g.strokeRect(24,28,32,32);
      if(view.checked){g.beginPath();g.moveTo(30,44);g.lineTo(39,53);g.lineTo(52,35);g.stroke();}
      const lines=wrapLines(g,'I have the rights to upload the music I add',W-108,{size:23});
      lines.forEach((line,i)=>text(g,line,80,50+i*29,{size:23,max:W-108}));
      wrapLines(g,view.error||'Required. Confirm only if this is true for music you add.',W-48,{size:18,weight:400}).slice(0,3).forEach((line,i)=>text(g,line,24,120+i*24,{size:18,weight:400,color:palette.mutedText,max:W-48}));
    },()=>request(()=>!busy(),actions.toggle));bindings.push([p,()=>({enabled:!busy()})]);
    watch(p,()=>[Boolean(view.checked),view.error||'']);
    labelButton(button('rights-continue',800,680,320,70,'Continue',actions.save,()=>view.checked===true&&!busy(),{primary:true}),()=>view.saving?'Saving…':'Continue');
    shell('rights','back',actions.cancel);
  }
  function signature(){return JSON.stringify([geo.narrow,firstRun(),Boolean(view.signedIn),route==='setup'?view.handle:null,view.step,Boolean(view.returning),Boolean(view.videoImage),Boolean(view.xrActive),Boolean(view.under13Notice),Boolean(view.confirming),Math.min(3,view.names?.length??0)]);}
  function refresh(){
    trackingScreen?.update(trackingModel());
    const drawn=new Set(),nextPalette=JSON.stringify(palette),appearanceChanged=nextPalette!==paletteKey;
    paletteKey=nextPalette;
    for(const [p,patch] of bindings){
      const {enabled,...rest}=patch();
      if(Object.entries(rest).some(([key,value])=>!Object.is(p[key],value))){p.set(rest);drawn.add(p);}
      if(enabled!==undefined&&p.disabled!==!(enabled&&!p.hidden)){setOnboardingEnabled(kit,p,enabled&&!p.hidden);drawn.add(p);}
    }
    if(calibration){
      const progress=Math.max(0,Math.min(1,Number.isFinite(view.progress)?view.progress:0)),locked=view.continueEnabled===true&&!busy();
      if(progress!==lastProgress){calibration.setProgress(progress);lastProgress=progress;}
      if(locked!==lastLocked){calibration.setLocked(locked);lastLocked=locked;}
    }
    for(const paint of paints){
      const values=paint.values(),changed=values.some((value,i)=>!Object.is(value,paint.last[i]));
      paint.last=values;
      // A live video/canvas may change pixels without changing object identity.
      if((changed||paint.live())&&!drawn.has(paint.p)){paint.p.redraw();drawn.add(paint.p);}
    }
    // setPalette/rebinding updates live tokens without necessarily emitting the
    // kit's theme-reskin event. Refresh those canvases once, never on hold ticks.
    if(appearanceChanged)for(const p of parts)if(!drawn.has(p))p.redraw();
  }
  function build(){trackingScreen?.remove();trackingScreen=null;for(const p of parts)kit.remove(p);parts.length=0;bindings=[];paints=[];calibration=null;lastProgress=lastLocked=undefined;
    if(route==='setup')setup();else if(route==='setup-webcam')webcam();else if(route==='setup-vr')vr();else if(route==='birthday')birthday();else if(route==='handle')handle();else rights();
    shape=signature();refresh();}
  build();
  return {get parts(){return trackingScreen?[...trackingScreen.parts,...parts]:parts;},update(next){if(removed)return;view=next??view;geo=onboardingGeometry(menu);if(signature()!==shape){build();kit.reveal(parts,{delay:0});trackingScreen?.reveal({delay:0});}else refresh();},
    reveal(options){if(!removed){kit.reveal(parts,options);trackingScreen?.reveal(options);}},remove(){if(removed)return;removed=true;trackingScreen?.remove();trackingScreen=null;for(const p of parts)kit.remove(p);bindings=[];paints=[];calibration=null;}};
}
