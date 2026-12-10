// @ts-check
// Real pre-workout composition. Host owns selected content, permissions and every setting.
import { part, button, disableTarget, text, glyph, rr, coverRect, clipped, toggle, rowBackground, palette,
  buildHomeV2Bars, panelSwitcher, isNarrow, hoverTip, movingPart, scrollMotion, homeV2Chevron,
  TARGET_MIN, TARGET_GAP, TEXT_MIN } from '@aerobeat/web-ui/menu-kit';

const MODES = [['flow','Flow','Sweep through the notes in smooth arcs.'],['boxing','Boxing','Jab, hook and uppercut to the beat.'],['mixed','Mixed','Switches between Flow and Boxing within each song.']];
const TABS = [{key:'modifiers',label:'Modifiers'},{key:'workout',label:'Workout'},{key:'playlist',label:'Playlist'}];
// Public target scale: adjacent selectable parts keep TARGET_GAP between TARGET_MIN edges.
const PAIR = TARGET_MIN + TARGET_GAP, PANEL_TOP = 523 - 650 / 2, OPTIONS_Y = 244, MODE_Y = OPTIONS_Y + PAIR;
// Arrow rows sit below the 764 divider; modifier rows show as many full TARGET_MIN rows as fit above them.
const ARROW_Y = 794, MOD_TOP = 292, MOD_VISIBLE = 4, modY = i => MOD_TOP + TARGET_MIN / 2 + i * PAIR;
// Song rows are hover-only (tooltips, never selected): three rows of two TEXT_MIN lines, their true extent TARGET_GAP clear of the arrow row.
const SONG_TOP = 536, SONG_H = 60, SONG_PITCH = 66, SONG_VISIBLE = 3, songY = i => SONG_TOP + SONG_H / 2 + i * SONG_PITCH;

export function renderPreviewV2(kit, initial, actions) {
  const menu = kit.menu, ctx = {kit,menu}, narrow = isNarrow(menu);
  let view = initial, tab = 'workout', removed = false, body = [], bindings = [], count = -1;
  const parts = [], motions = new Set(), moving = new Set(), offsets = {modifiers:0,songs:0};
  const request = (fn,...args) => { if (!removed && !view.loading) return fn?.(...args); };
  const add = (p, patch) => { body.push(p); if (patch) bindings.push([p,patch]); return p; };
  const plate = (name,x,y,w,h,draw,onSelect,patch) => add(part(kit,name,x,y,w,h,draw,onSelect,
    {kind:'plate',noMat:true,depth:1.7}),patch);
  const panel = (name,x,w,draw) => add(part(kit,name,x,523,w,650,draw));
  const account = {label:'',subLabel:'',onSelect:actions.account};
  const bars = buildHomeV2Bars(ctx,{account,selected:'home',items:[
    {key:'home',label:'Home',icon:'home'},{key:'search',label:'Search',icon:'search'},
    {key:'library',label:'Library',icon:'library'},{key:'friends',label:'Friends',icon:'friends'},
    {key:'settings',label:'Settings',icon:'settings'},
  ],utilities:[
    {id:'mode',icon:menu.xr.active?'exitvr':'fullscreen',onSelect:actions.fullscreen},
    {id:'calibrate',icon:'calibrate',tip:'Calibrate',onSelect:actions.calibrate},
    {id:'settings',icon:'settings',tip:'Settings',onSelect:actions.settings},
  ],onSelect:key=>actions[key]?.()});

  function scroll(name, rows, viewport, rowY, x, visible, arrowY, arrowX = x) {
    const places = rows.map(p=>movingPart(ctx,p,[viewport],moving));
    const motion = scrollMotion(menu,Math.min(offsets[name],Math.max(0,rows.length-visible)),Math.max(0,rows.length-visible),
      n=>{offsets[name]=n;},(value,busy)=>places.forEach((place,i)=>place(x,rowY(i-value),busy||Boolean(view.loading))),motions);
    motion.arrows = [add(homeV2Chevron(ctx,`preview-${name==='songs'?'songs':'modifiers'}-up`,arrowX-PAIR/2,arrowY,'up',true,()=>motion.move(-1))),
      add(homeV2Chevron(ctx,`preview-${name==='songs'?'songs':'modifiers'}-down`,arrowX+PAIR/2,arrowY,'down',false,()=>motion.move(1)))];
    motion.paint();
  }
  function modifiers(x,w) {
    const inner=w-48;
    panel('preview-modifiers',x,w,(g,W)=>{
      text(g,'Modifiers',24,48,{size:25,max:W-48});
      text(g,'Change how every song plays.',24,76,{size:15,weight:400,color:palette.mutedText,max:W-48});
    });
    const specs = [
      ['onehanded','One-handed',()=>Boolean(view.modifiers?.oneHanded),()=>request(actions.setModifier,'oneHanded',view.modifiers?.oneHanded==='left'?'right':view.modifiers?.oneHanded==='right'?null:'left'),'Choose Left, Right or both hands'],
      ['seated','Seated',()=>Boolean(view.modifiers?.seated),()=>request(actions.setModifier,'seated',!view.modifiers?.seated),'Moves stay within reach'],
      ['lane90','Lane changes 90°',()=>view.lane==='90',()=>request(actions.setLane,view.lane==='90'?'off':'90'),'Turns left and right',true],
      ['lane360','Lane changes 360°',()=>view.lane==='360',()=>request(actions.setLane,view.lane==='360'?'off':'360'),'Turns all the way round',true],
      ['obstacles','Obstacles',()=>!view.obstaclesOff,()=>request(actions.setModifier,'noObstacles',!view.obstaclesOff),'Walls to duck and dodge'],
      ['nobombs','No Bombs',()=>Boolean(view.modifiers?.noBombs),()=>request(actions.setModifier,'noBombs',!view.modifiers?.noBombs),'Skip the bombs in Flow'],
      ['knees','Knee strikes',()=>Boolean(view.paid)&&view.knees===true,()=>request(actions.setKnees,view.knees!==true),'Knee strikes in every song'],
      ['mirror','Mirror',()=>Boolean(view.modifiers?.mirror),()=>request(actions.setModifier,'mirror',!view.modifiers?.mirror),'Swap the chart left and right'],
      ['speed','Playback Speed',()=>Boolean(view.modifiers?.speed&&view.modifiers.speed!==1),()=>request(actions.setModifier,'speed',view.modifiers?.speed===1.25?0.75:view.modifiers?.speed===0.75?1:1.25),'Change the song speed'],
      ['ghostnotes','Ghost Notes',()=>view.modifiers?.ghostNotes===true,()=>request(actions.setModifier,'ghostNotes',view.modifiers?.ghostNotes!==true),'Notes and obstacles fade as they approach.'],
    ];
    const rows=specs.map(([key,label,on,select,sub,lane],i)=>{
      // C4: Ghost Notes is ungated pending Derrick's final tier decision.
      const locked=()=>!['onehanded','seated','ghostnotes'].includes(key)&&!view.paid;
      const grey=()=>Boolean(lane&&!view.xr)||locked()||Boolean(view.modifiers?.locked);
      const p=plate(`preview-mod-${key}`,x,modY(i),inner,TARGET_MIN,(g,W,H)=>{
        rr(g,1,1,W-2,H-2,16);g.strokeStyle=on()&&!grey()?palette.text:palette.disabled;g.lineWidth=2;g.stroke();
        text(g,label,20,H/2-6,{size:TEXT_MIN,max:W-(locked()?128:104)});
        const detail=locked()?'Premium':lane&&!view.xr?'VR only':key==='speed'?`${view.modifiers?.speed??1}×`:key==='onehanded'&&view.modifiers?.oneHanded?`${view.modifiers.oneHanded==='left'?'Left':'Right'} hand`:sub;
        text(g,detail,20,H/2+24,{size:TEXT_MIN,weight:400,color:palette.mutedText,max:W-(locked()?128:104)});
        toggle(g,W-74,H/2-15,(!locked()||key==='obstacles')&&!(lane&&!view.xr)&&on(),{locked:locked()});
        if(locked())glyph(g,'crown',W-96,H/2,10,palette.text);
      },()=>{if(!grey())select();},()=>({baseFade:grey()?.5:1,fade:grey()?.5:1,greyed:grey(),locked:locked()}));
      if(lane&&!view.xr)hoverTip(kit,p,"Lane changes need VR. A webcam can't follow you when you turn away.",{width:460,height:76});
      if(key==='ghostnotes')hoverTip(kit,p,sub,{width:460,height:76});
      return p;
    });
    scroll('modifiers',rows,{x:x-inner/2,y:MOD_TOP,w:inner,h:MOD_VISIBLE*PAIR-TARGET_GAP},modY,x,MOD_VISIBLE,ARROW_Y);
  }
  function workout(x,w) {
    const inner=w-48;
    panel('preview-workout',x,w,(g,W)=>{
      text(g,'Workout',24,48,{size:25,max:W-48});text(g,'GAME MODE',24,96,{size:15,color:palette.mutedText});
      rr(g,24,MODE_Y-PANEL_TOP-TARGET_MIN/2,W-48,TARGET_MIN,TARGET_MIN/2);g.fillStyle=palette.rowFill;g.fill();
      g.fillStyle=palette.divider;g.fillRect(24,236,W-48,1.5);
    });
    const segment=inner/3;
    MODES.forEach(([key,label],i)=>plate(`preview-mode-${key}`,x+(i-1)*segment,MODE_Y,segment-TARGET_GAP,TARGET_MIN,(g,W,H)=>{
      const on=view.mode===key;if(on){rr(g,3,3,W-6,H-6,(H-6)/2);g.fillStyle=palette.text;g.fill();}
      text(g,label,W/2,H/2+TEXT_MIN*.36,{size:TEXT_MIN,align:'center',color:on?palette.panelFill:palette.text,max:W-24});
    },()=>request(actions.selectMode,key),()=>({disabled:Boolean(view.loading)})));
    plate('preview-mode-note',x,398,inner,32,(g,W)=>text(g,view.error||(MODES.find(m=>m[0]===view.mode)??MODES[0])[2],0,22,{size:16,weight:400,color:palette.mutedText,max:W}));
    add(button(kit,'preview-options',x+inner/2-72,OPTIONS_Y,144,TARGET_MIN,'Options',()=>request(actions.options)));
    // 82 high keeps TARGET_GAP to Use Theme (614, 108 high); centre unchanged.
    plate('preview-difficulty',x,494,inner,82,(g,W,H)=>{
      rowBackground(g,W,H);text(g,'Difficulty',24,38,{size:20,max:W-300});
      text(g,view.difficulty==='auto'?'Automatic':`Level ${view.difficulty}`,24,62,{size:14,weight:400,color:palette.mutedText,max:W-300});
      for(let i=0;i<5;i++){g.beginPath();g.arc(W-252+i*28,H/2,9,0,7);g.strokeStyle=palette.disabled;g.lineWidth=2;g.stroke();
        if(view.difficulty!=='auto'&&i<view.difficulty){g.fillStyle=palette.highlight;g.fill();}}
      if(view.paid)text(g,view.difficulty==='auto'?'Auto':`Level ${view.difficulty}`,W-24,H/2+6,{size:18,align:'right',max:90});
    },()=>request(actions.setDifficulty,view.difficulty==='auto'?1:view.difficulty>=5?'auto':view.difficulty+1),()=>({locked:!view.paid,disabled:Boolean(view.loading)}));
    plate('preview-theme',x,614,inner,108,(g,W,H)=>{
      rowBackground(g,W,H);const p=view.playlist;
      g.save();if(!view.useTheme)g.filter='grayscale(1)';coverRect(g,p?.themeImage,24,14,144,80,12);g.restore();
      text(g,'Use Theme',192,48,{size:20,max:W-290});text(g,p?.themeName??'',192,74,{size:15,weight:400,color:palette.mutedText,max:W-290});
      toggle(g,W-78,H/2-15,Boolean(view.useTheme));
    },()=>request(actions.setUseTheme,!view.useTheme),()=>({locked:!view.paid,disabled:Boolean(view.loading)}));
    plate('preview-progress',x,746,inner,108,(g,W,H)=>{
      rowBackground(g,W,H);
      if(!view.signedIn){text(g,'Sign in to keep your progress',24,46,{size:20,max:W-48});text(g,'Guest workouts are not saved.',24,74,{size:15,weight:400,color:palette.mutedText,max:W-48});return;}
      for(const [i,key] of ['last','best'].entries()){
        const left=24+i*(W-48)/2,value=view.progress?.[key]?.score;
        text(g,key.toUpperCase(),left,32,{size:14,color:palette.mutedText});
        text(g,Number.isFinite(value)?value.toLocaleString('en-US'):'—',left,66,{size:28,max:(W-48)/2-12});
      }
      if(view.error||view.progress?.loading)text(g,view.error||'Loading progress…',24,94,{size:13,max:W-48,color:palette.mutedText});
    });
  }
  function playlist(x,w) {
    const inner=w-48;
    panel('preview-playlist',x,w,(g,W)=>{
      const p=view.playlist;text(g,clipped(g,p?.name??'Unavailable',W-100,26),24,48,{size:26,max:W-100});
      coverRect(g,p?.coverImage,W/2-70,72,140,140,16);
      const n=p?.songs?.length??0; text(g,[(MODES.find(m=>m[0]===view.mode)??MODES[0])[1],p?.total,`${n} song${n===1?'':'s'}`].filter(Boolean).join(' · '),W/2,314,{size:14,weight:400,color:palette.mutedText,align:'center',max:W-48});
      g.fillStyle=palette.divider;g.fillRect(24,334,W-48,1.5);g.fillRect(24,566,W-48,1.5);
    });
    plate('preview-back',x+inner/2-TARGET_MIN/2,OPTIONS_Y,TARGET_MIN,TARGET_MIN,(g,W,H)=>glyph(g,'back',W/2,H/2,12,palette.text),()=>request(actions.back));
    // Ready selections reach host validation and explanation; only loading suppresses duplicates.
    plate('preview-workout-cta',x,454,inner,TARGET_MIN,(g,W,H)=>{
      rr(g,0,0,W,H,H/2);g.fillStyle=palette.cta;g.fill();text(g,view.loading?'Loading…':'Workout',W/2,H/2+9,{size:25,color:palette.ctaText,align:'center',max:W-40});
    },()=>request(actions.play),()=>({locked:false,disabled:Boolean(view.loading)}));
    // Issue shares the song-arrow row: the arrow pair sits at the left edge, Issue at the right edge.
    const issueW=Math.min(inner-2*PAIR,2*TARGET_MIN);
    add(button(kit,'playlist-issue',x+inner/2-issueW/2,ARROW_Y,issueW,TARGET_MIN,'⚠ Issue',()=>request(actions.issue)));
    const rows=(view.playlist?.songs??[]).map((_s,i)=>{
      const p=plate(`preview-song-${i}`,x,songY(i),inner,SONG_H,(g,W,H)=>{
        const s=view.playlist?.songs[i];if(!s)return;
        text(g,clipped(g,s.title,W-96,TEXT_MIN),0,H/2-6,{size:TEXT_MIN,max:W-96});
        text(g,clipped(g,s.artist??'',W-96,TEXT_MIN,400),0,H/2+24,{size:TEXT_MIN,weight:400,color:palette.mutedText,max:W-96});
        text(g,s.length??'',W,H/2-6,{size:TEXT_MIN,weight:400,align:'right',max:88});
      });
      hoverTip(kit,p,()=>{const s=view.playlist?.songs[i];return `${s?.title??''} · ${s?.artist??''}`;},{width:320,height:56});return p;
    });
    scroll('songs',rows,{x:x-inner/2,y:SONG_TOP,w:inner,h:SONG_VISIBLE*SONG_PITCH-(SONG_PITCH-SONG_H)},songY,x,SONG_VISIBLE,ARROW_Y,x-inner/2+TARGET_MIN+TARGET_GAP/2);
  }
  function refresh() {
    Object.assign(account,{label:view.signedIn?view.handle?.split('#')[0]??'':'Guest',subLabel:view.signedIn?view.tierLabel??'':'Login To Save Progress'});
    for(const [p,patch] of bindings){
      const next=patch();
      // Logical disabling alone lets native dwell consume the next ready gesture.
      // Sync transitions only: unrelated refreshes must preserve modal input muting.
      if('disabled' in next&&p.disabled!==Boolean(next.disabled))disableTarget(menu,p,Boolean(next.disabled));
      p.set(next);
    }
    for(const p of [...bars,...body])p.redraw();
    for(const motion of motions)motion.paint();
  }
  function build() {
    for(const p of body)kit.remove(p);body=[];bindings=[];motions.clear();moving.clear();
    body.push(...panelSwitcher(ctx,{id:'preview',tabs:TABS,selected:tab,onSelect:key=>{tab=key;build();kit.reveal(body,{delay:0});}}));
    if(!narrow||tab==='modifiers')modifiers(narrow?800:220,narrow?600:360);
    if(!narrow||tab==='workout')workout(800,narrow?600:760);
    if(!narrow||tab==='playlist')playlist(narrow?800:1380,narrow?600:360);
    count=view.playlist?.songs?.length??0;parts.splice(0,parts.length,...bars,...body);refresh();
  }
  const tick=()=>{for(const motion of motions)motion.tick(performance.now());};
  menu.app.on('update',tick);build();
  return {parts,update(next){if(removed)return;view=next;if(count!==(view.playlist?.songs?.length??0)){build();kit.reveal(body,{delay:0});}else refresh();},
    reveal(opts){if(!removed)kit.reveal(parts,opts);},remove(){if(removed)return;removed=true;menu.app.off('update',tick);motions.clear();moving.clear();for(const p of parts)kit.remove(p);}};
}
