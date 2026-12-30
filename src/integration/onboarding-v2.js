// @ts-check
// Public bodies; Root retains authentication, policy, calibration and persistence.
import {daysInMonth} from './birthday.js';
import {buildOnboarding,onboardingGeometry,onboardingButton,setOnboardingEnabled,createTextEntry,titleLogo,titledKit} from '@aerobeat/web-ui/menu-kit';
import {arDevice,defaultModes} from './ar-device.js';
import {createSetupScreen,setupInputModel,createCalibrationScreen,createBirthdayScreen,createHandleScreen,
  createMusicRightsScreen,createAgeNoticeScreen} from '@aerobeat/web-ui/screens';

export const ONBOARDING_V2_ROUTES=Object.freeze(['setup','setup-webcam','setup-vr','birthday','handle','rights']);
const STEPS=Object.freeze([{id:'birthday',label:'Birthday'},{id:'handle',label:'Handle'}]);
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];

export function headsetPosePrompt(hand) {
  if(hand==='left')return 'Lift your left arm and hold the grip on the controller';
  if(hand==='right')return 'Lift your right arm and hold the grip on your controller';
  return 'T-pose and hold the grips on each controller';
}

/** Exact display/action translation only. Missing measurements remain unknown. */
export function renderOnboardingV2(kit,route,initial,actions) {
  if(!ONBOARDING_V2_ROUTES.includes(route))throw new Error(`Unported onboarding route: ${route}`);
  const ctx={kit,menu:kit.menu};
  const account=STEPS.some(step=>step.id===route);
  const accountLayout=account||route==='rights';
  const immersiveSignup=()=>accountLayout&&!view.editing&&kit.menu.xr?.active===true;
  let view=initial??{},body,chrome=[],controls=[],shape,removed=false,revealed=false,revealOptions,showAll=false;
  const busy=()=>Boolean(view.busy||view.saving);
  const invoke=(fn,...args)=>{if(!removed)return fn?.(...args);};
  const enabled=()=>!busy();
  const setupError=()=>route==='setup-webcam'?view.error||view.step==='blocked':route==='setup-vr'&&view.error;
  const mode=()=>setupError()?'notice':route==='setup-webcam'?(view.step==='tracking'?'tracking':view.step==='framing'&&!view.returning?'calibration':'camera'):
    route==='setup-vr'?(view.xrActive?'calibration':'vr'):route==='birthday'&&(view.under13Notice||view.confirming)?'notice':route;
  function model() {
    const base={busy:busy(),disabled:false},kind=mode();
    const activeHand=view.activeHand==='left'||view.activeHand==='right'?view.activeHand:null;
    const posePrompt=activeHand?`Extend your ${activeHand} arm sideways.`:'Hold a T-pose with both arms out.';
    const touch=arDevice.kind()==='handheld';
    // A page already locked to a mode always keeps that mode on screen.
    if(kind==='setup')return setupInputModel({available:['webcam','vr','mouse'],input:view.input,arEnabled:true,touch,
      shown:showAll?undefined:[...defaultModes(arDevice.kind(),kit.menu.xr?.available===true),view.lockedInput],
      handle:view.signedIn?view.handle:null,lockedInput:view.lockedInput,busy:busy()});
    if(kind==='camera')return {...base,view:'camera',title:'Webcam setup',subtitle:view.returning?'Confirm your saved calibration, or choose Recalibrate.':null,
      camera:{state:view.step,label:'AeroBeat needs your camera',
        guidance:'Video stays on this device. Nothing is recorded.',status:view.status||null,
        frame:view.frame??null,framing:view.framing??null,action:view.step==='permission'?{kind:'allowCamera',label:'Allow camera',available:true,disabled:busy()}:null}};
    const headset=view.xrMode==='ar'||view.error==="Couldn't start AR"?'AR':'VR';
    if(setupError()){
      if(route==='setup-vr')return {headline:`${headset} setup`,detail:`Couldn't start ${headset}`};
      const detail=['Camera is blocked','Camera unavailable',"Tracking couldn't load"].includes(view.error)?view.error:
        view.step==='blocked'?'Camera is blocked':'Camera unavailable';
      return {headline:'Webcam setup',detail};
    }
    if(kind==='vr')return {...base,view:'vr',title:`${headset} setup`,subtitle:view.status||`Put on your headset and press Enter ${headset}.`,
      entry:{label:`Enter ${headset}`,detail:'Start your headset session',available:true,disabled:busy()}};
    if(route==='setup-vr'&&kind==='calibration'){
      return {...base,busy:false,view:kind,title:'Calibrate',activeHand,subtitle:null,
        status:view.status||(view.restoring?'':headsetPosePrompt(activeHand)),notice:null,progress:view.progress??null,
        locked:view.continueEnabled===true&&view.progress===1,noticeAction:null};
    }
    if(kind==='tracking')return {...base,view:kind,title:'Webcam setup',subtitle:null,status:null,notice:null,
      progress:view.progress??null,locked:null,noticeAction:null,tracking:view.tracking};
    if(kind==='calibration')return {...base,view:kind,activeHand,title:'Calibrate',subtitle:null,
      status:stalled?`${posePrompt} We can't see you yet.`:view.continueEnabled?'Calibration complete.':posePrompt,
      notice:null,progress:view.progress??null,locked:view.continueEnabled??null,noticeAction:null,
      tracking:{state:'ready',feed:view.frame??null,guidance:null,label:null,error:null,retry:null}};
    if(kind==='notice')return view.under13Notice?{headline:'You need to be 13 or older to have an AeroBeat account.',detail:'You can keep playing as a guest.'}:
      {headline:view.happyBirthday===true?'Happy Birthday!':'Is this date correct?',detail:[`${MONTHS[view.month-1]??''}${view.day==null?'':` ${view.day},`} ${view.year??''}`,view.error].filter(Boolean).join('\n')};
    if(kind==='birthday') {
      const frozen=busy()||Boolean(view.confirming),value=label=>({label,ready:label!=null,previousDisabled:frozen,nextDisabled:frozen});
      const year=new Date().getUTCFullYear();
      const choice=(label,options,selectedIndex)=>view.editing||kit.menu.xr?.active?value(label):{...value(label),options,selectedIndex};
      return {mode:view.editing?'edit':'signup',month:choice(MONTHS[view.month-1]??null,MONTHS,view.month-1),
        day:choice(view.day==null?'Day':String(view.day),['Day',...Array.from({length:daysInMonth(view.year,view.month)},(_,i)=>String(i+1))],view.day??0),
        year:{...choice(view.year==null?null:String(view.year),Array.from({length:101},(_,i)=>String(year-i)),year-view.year),decreaseTenDisabled:frozen,increaseTenDisabled:frozen},
        error:view.error||null,disabled:frozen,saveDisabled:busy()||Boolean(view.invalidDate),showBack:false};
    }
    if(kind==='handle')return {name:view.draft??'',suffix:'',subtitle:view.editing?'Pick a suggestion, or type a new one':'Pick a suggestion, or set your own',placeholder:'Enter a handle',typing:Boolean(view.typing),disabled:busy(),
      capabilities:{textEntry:true,keyboard:false,speech:false},status:null,
      suggestions:(view.names??[]).slice(0,3).map(name=>({id:name,label:name,disabled:busy()}))};
    return {...base,title:'Music rights',subtitle:'Before you add music',statement:'I have the rights to upload the music I add',
      guidance:view.error||'Required. Confirm only if this is true for music you add.',checked:view.checked??null,available:true};
  }
  let entry,stopEntry,xrEntry=false;
  // A press on a suggestion or Confirm also leaves the VR keyboard; end it first so the hide cannot restore the typed draft.
  const endEntry=()=>{const stop=stopEntry;stopEntry=null;stop?.();};
  const bodyActions={selectInput:id=>invoke(actions.selectInput,id),showAll:()=>{if(!removed){showAll=true;body.update(model());logo?.update();}},allowCamera:()=>invoke(actions.allowCamera),retryCamera:()=>invoke(actions.retry),
    enterVr:()=>invoke(actions.enterVr),retry:()=>invoke(actions.retry),selectHand:hand=>invoke(actions.selectHand,hand),
    selectValue:(key,index)=>invoke(actions.selectValue,key,index),
    requestEntry:value=>{
      const xr=xrEntry=Boolean(kit.menu.xr?.active);
      entry??=createTextEntry(kit,kit.menu);
      invoke(actions.change,value,xr);
      // XR uses the Quest-style keyboard floating below the head (Quest's system keyboard delivers no text).
      return stopEntry=entry.requestName({value,label:'Handle',maxLength:16,
        onChange:name=>invoke(actions.change,name,xr),onSubmit:name=>invoke(actions.change,name,false),
        onCancel:name=>invoke(actions.change,name,false)});
    },
    adjustMonth:d=>invoke(actions.action,d<0?'month-down':'month'),adjustDay:d=>invoke(actions.action,d<0?'day-down':'day-up'),
    adjustYear:d=>invoke(actions.action,d===-10?'year-down-10':d===10?'year-up-10':d<0?'year-down':'year-up'),
    editSave:()=>invoke(actions.action,'save'),chooseSuggestion:id=>{endEntry();invoke(actions.pick,id);},setChecked:()=>invoke(actions.toggle)};
  const phoneSignup=()=>accountLayout&&!kit.menu.xr?.active&&kit.metrics?.phonePortrait;
  const viewport=globalThis.visualViewport;
  function keyboardInset(){
    if(!phoneSignup()||!viewport?.height)return 0;
    // The keyboard can shrink the visible area without resizing the camera canvas.
    const hidden=Math.max(0,innerHeight-viewport.height-(viewport.offsetTop??0));
    return hidden*Math.max(648/innerWidth,1000/innerHeight);
  }
  const footerY=geo=>geo.navY-keyboardInset();
  function handleLayout(){
    const layout=kit.layout,c=layout.centre,inset=keyboardInset();
    if(!inset)return layout;
    return {...layout,footerY:layout.footerY-inset,centre:{...c,h:c.h-inset,y:c.y-inset/2,bottom:c.bottom-inset}};
  }
  function button(name,label,fn,allowed=enabled,side='right') {
    const geo=onboardingGeometry(kit.menu),three=Boolean(view.confirming||view.returning&&route==='setup-webcam'&&view.step==='framing'),
      vr=immersiveSignup(),barWidth=vr?ctx.kit.layout.centre.w:geo.w,
      phone=phoneSignup(),single=view.under13Notice||route==='birthday'&&!view.confirming,
      w=stalled&&name==='back'?shell.back.w:phone?(single?barWidth-48:(barWidth-48-kit.metrics.TARGET_GAP)/2):vr?340:geo.narrow?(three?Math.min(160,(geo.w-64)/3):200):220,
      dx=barWidth/2-24-w/2;
    const x=phone?(side==='right'?800+dx:800-dx):side==='left'?800-dx:side==='centre'?800:800+dx;
    const p=onboardingButton(kit,name,x,footerY(geo),w,vr?150:64,label,
      ()=>{if(!removed&&chrome.includes(p)&&allowed())fn?.();},{primary:side==='right'});
    chrome.push(p);controls.push([p,allowed]);
  }
  let shell;
  function showFeedback(){
    if(setupError())return;
    const message=route==='handle'?view.error:view.toast;
    if(message)shell?.toast(message);
  }
  const ceremony=()=>mode()==='calibration'&&view.autoReturn===true;
  // The host already refreshes framing while it waits for a native measurement.
  // One short status line: the calibration body pages longer copy behind its arrows, and Back carries the action.
  // That wait is the busy native request itself, so busy does not stop the timer; saving does.
  let waitingSince,stalled=false;
  function updateWait(){
    const waiting=route==='setup-webcam'&&ceremony()&&!view.saving&&!view.continueEnabled&&!(view.progress>0);
    const now=performance.now();
    waitingSince=waiting?(waitingSince??now):null;
    stalled=waitingSince!==null&&now-waitingSince>=20000;
  }
  function buildChrome(){
    chrome.forEach(p=>kit.remove(p));chrome=[];controls=[];
    if(setupError()){
      shell=buildOnboarding(ctx,{step:null,nextLabel:'Retry',canNext:enabled(),
        onBack:()=>invoke(actions.back),onNext:()=>{if(enabled())invoke(route==='setup-vr'?actions.enterVr:actions.retry);}});
      chrome.push(...shell.parts);controls.push([shell.next,enabled]);return;
    }
    // A stalled first-run webcam measurement gets the common bottom-nav panel behind Back for contrast.
    if(stalled){
      shell=buildOnboarding(ctx,{step:null,nextLabel:null,activeHand:view.activeHand??null,
        selectHand:hand=>invoke(actions.selectHand,hand),handEnabled:!view.saving&&!view.continueEnabled});
      kit.remove(shell.back);chrome.push(...shell.parts.filter(p=>p!==shell.back));
      button('back','Back',()=>invoke(actions.back),()=>!view.saving,'left');return;
    }
    if(ceremony()&&!view.continueEnabled){
      shell=buildOnboarding(ctx,{step:null,hideBack:true,nextLabel:null,activeHand:view.activeHand??null,
        selectHand:hand=>invoke(actions.selectHand,hand),handEnabled:!view.saving&&!view.continueEnabled});
      chrome.push(...shell.parts);return;
    }
    if(route==='setup'||ceremony()||(mode()==='birthday'&&view.editing))return;
    const step=account&&!view.editing&&(view.accountCreation===true||immersiveSignup())?route:null;
    let shellCtx=ctx;
    if(phoneSignup()){
      const geo=onboardingGeometry(kit.menu);
      const layout={...kit.layout,footerY:footerY(geo)};
      shellCtx={...ctx,kit:Object.create(kit,{layout:{value:layout}})};
    }
    shell=buildOnboarding(shellCtx,{step,steps:STEPS,nextLabel:null});
    kit.remove(shell.back);chrome.push(...shell.parts.filter(p=>p!==shell.back));
    if(view.under13Notice){button('age-guest-continue','Continue as guest',()=>invoke(actions.cancel));return;}
    if(route==='rights')button('back','Back',()=>invoke(actions.back),enabled,'left');
    else if(route==='handle')button('back','Back',()=>invoke(actions.back),()=>enabled()&&!view.typing,'left');
    else if(route!=='birthday'||view.editing)button(route==='birthday'?'age-cancel':'back',account?'Cancel':'Back',()=>invoke(account?actions.cancel:actions.back),account?enabled:()=>true,'left');
    // Public contracts leave all step chrome to Root; redo uses the existing native request, not another body.
    if(view.returning&&route==='setup-webcam'&&view.step==='framing')
      button('calibration-redo','Recalibrate',()=>invoke(actions.recalibrate),()=>enabled()&&typeof actions.recalibrate==='function','centre');
    if(route==='setup-webcam'&&view.step==='framing')button('camera-continue','Continue',()=>invoke(actions.continue),()=>view.continueEnabled===true&&!busy());
    else if(route==='setup-vr'&&view.xrActive)button('enter-vr','Continue',()=>invoke(actions.enterVr),()=>view.continueEnabled===true&&!busy());
    else if(route==='birthday'){
      if(view.confirming){button('age-change','Change',()=>invoke(actions.action,'edit'),enabled,'centre');button('age-yes',view.saving?'Saving…':'Yes',()=>invoke(actions.action,'confirm'),()=>!busy()&&!view.invalidDate);}
      else if(!view.editing)button('age-save',view.saving?'Saving…':'Confirm',()=>invoke(actions.action,'save'),()=>!busy()&&!view.invalidDate);
    }else if(route==='handle')button('handle-confirm',view.saving?'Saving…':view.editing?'Save':'Confirm',()=>{endEntry();if(view.typing)invoke(actions.change,view.draft,false);invoke(actions.save);},()=>enabled()&&Boolean(view.draft));
    else if(route==='rights')button('rights-continue',view.saving?'Saving…':'Continue',()=>invoke(actions.save),()=>view.checked===true&&!busy());
    controls.forEach(([p,allowed])=>setOnboardingEnabled(kit,p,allowed()));
  }
  // The pre-shell has no header: its space carries the 3D logo. Test kits without a mesh host skip it.
  const titled=route==='setup'&&Boolean(kit.ctx.addRender);
  function signature(){const g=onboardingGeometry(kit.menu);return JSON.stringify([mode(),ceremony(),stalled,g.w,g.navY,view.returning,view.step,view.accountCreation,view.editing,view.confirming,view.under13Notice,view.saving,ceremony()&&Boolean(view.continueEnabled)]);}
  const titleKit=titled?titledKit(kit):null;
  function install(){
    body?.remove();
    // Use the tracker's native VR column for the body and nav without mutating the shared kit.
    ctx.kit=titleKit??kit;
    if(immersiveSignup()){
      const layout=kit.layout;
      ctx.kit=Object.create(kit,{layout:{value:{...layout,centre:layout.homeCentre}}});
    }
    else if(route==='handle'&&phoneSignup())ctx.kit=Object.create(kit,{layout:{get:handleLayout}});
    const kind=mode(),factory=['setup','camera','vr'].includes(kind)?createSetupScreen:['tracking','calibration'].includes(kind)?createCalibrationScreen:
      kind==='notice'?createAgeNoticeScreen:kind==='birthday'?createBirthdayScreen:kind==='handle'?createHandleScreen:createMusicRightsScreen;
    body=factory(ctx,{model:model(),actions:bodyActions});buildChrome();shape=signature();
    if(revealed){body.reveal(revealOptions);kit.reveal(chrome,revealOptions);}
  }
  updateWait();install();
  const logo=titled?titleLogo(titleKit):null;
  // Android XR headsets are only recognised once the browser reports its form factor.
  if(route==='setup')void arDevice.ready.then(()=>{if(!removed){body.update(model());logo?.update();}});
  function resize(){
    if(removed||kit.menu.xr?.active)return;
    if(signature()!==shape)install();
    else if(phoneSignup()){
      // Reflow without removing the screen: removal ends native text entry.
      if(route==='handle')body.update(model());
      buildChrome();
      if(revealed)kit.reveal(chrome,revealOptions);
    }
    showFeedback();
  }
  const events=accountLayout?[[globalThis,'resize'],[viewport,'resize'],[viewport,'scroll']]:[];
  for(const [target,event] of events)target?.addEventListener?.(event,resize);
  return {get parts(){return [...body.parts,...chrome];},update(next){if(removed)return;view=next??view;
      // Leaving VR takes its keyboard away: keep the draft, but typing is over.
      if(xrEntry&&!kit.menu.xr?.active){xrEntry=false;endEntry();if(view.typing)invoke(actions.change,view.draft,false);}
      updateWait();
      if(signature()!==shape)install();else{body.update(model());shell?.setActiveHand?.(view.activeHand??null);shell?.setHandEnabled?.(!view.saving&&!view.continueEnabled);controls.forEach(([p,allowed])=>setOnboardingEnabled(kit,p,allowed()));}logo?.update();showFeedback();},
    reveal(options){if(!removed){revealed=true;revealOptions=options;body.reveal(options);kit.reveal(chrome,options);logo?.play();showFeedback();}},
    remove(){if(removed)return;removed=true;for(const [target,event] of events)target?.removeEventListener?.(event,resize);logo?.remove();body.remove();chrome.forEach(p=>kit.remove(p));chrome=[];controls=[];}};
}
