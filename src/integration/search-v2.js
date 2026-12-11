// @ts-check
// Real provider records only. Search controller owns queries, pages, details and selection.
// Host: merge controller.snapshot with account fields; forward search/setPage/setOrder/setTags/
// highlight/selectVersion/select callbacks to that controller. imageFor reuses Root's image loader.
// Optional requestQuery({value,onChange,onSubmit,onCancel}) returns native input cleanup.
// Its absence is a visible integration gap, not permission to create a DOM/world keyboard here.
import {part,button,text,glyph,rr,coverRect,clipped,wrapLines,rowBackground,palette,buildHomeV2Bars,
  panelSwitcher,isNarrow,hoverTip,movingPart,scrollMotion,homeV2Chevron,TARGET_MIN,TARGET_GAP,TEXT_MIN} from '@aerobeat/web-ui/menu-kit';

const TABS=[{key:'filters',label:'Filters'},{key:'results',label:'Results'},{key:'detail',label:'Playlist'}];
const ORDERS=['Relevance','Rating','Latest','Curated','Duration','Random'];
// Up/down pairs: TARGET_MIN arrows with a TARGET_GAP edge gap (public target scale).
const PAIR=TARGET_MIN+TARGET_GAP,ARROW_Y=810;
// Selectable scrolling rows: TARGET_MIN high at a PAIR stride; a viewport holds whole rows ending TARGET_GAP above the arrows.
const rowAt=top=>i=>top+TARGET_MIN/2+i*PAIR,fit=top=>Math.floor((ARROW_Y-TARGET_MIN/2-TARGET_GAP-top+TARGET_GAP)/PAIR);
// Filters column: two rows of three filter tabs, then the field, Search, a hint line and Order.
const FILTER_TAB_Y=301,FILTER_TITLE_Y=FILTER_TAB_Y+PAIR+TARGET_MIN/2+24,FIELD_Y=FILTER_TITLE_Y+58,ORDER_Y=FIELD_Y+2*PAIR+26;
const time=seconds=>Number.isFinite(seconds)&&seconds>0?`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`:'';

export function renderSearchV2(kit,initial,actions) {
  const menu=kit.menu,ctx={kit,menu},narrow=isNarrow(menu),parts=[],motions=new Set(),moving=new Set();
  let view=initial,tab='results',filterTab='search',body=[],bindings=[],shape='',removed=false;
  let draft=view.query??'',focused=false,focusEpoch=0,inputCleanup=null,inputError='';
  const offsets={results:0,versions:0,tags:0};
  const request=(fn,...args)=>{if(!removed&&!view.loading&&!focused)return fn?.(...args);};
  const add=(p,patch)=>{body.push(p);if(patch)bindings.push([p,patch]);return p;};
  const plate=(name,x,y,w,h,draw,onSelect,patch)=>add(part(kit,name,x,y,w,h,draw,onSelect,{kind:'plate',noMat:true,depth:1.7}),patch);
  const panel=(name,x,w,draw)=>add(part(kit,name,x,523,w,650,draw));
  const image=url=>url?actions.imageFor?.(url):null;
  const version=map=>map?.versions?.find(v=>v.hash===view.versionHash)??map?.versions?.[0];
  const tags=()=>[...new Set([...(view.tags??[]),...(view.results??[]).flatMap(m=>m.tags??[])])];
  const account={label:'',subLabel:'',onSelect:actions.account};
  const bars=buildHomeV2Bars(ctx,{account,selected:'search',items:[
    {key:'home',label:'Home',icon:'home'},{key:'search',label:'Search',icon:'search'},
    {key:'library',label:'Library',icon:'library'},{key:'friends',label:'Friends',icon:'friends'},
    {key:'settings',label:'Settings',icon:'settings'},
  ],utilities:[{id:'mode',icon:menu.xr.active?'exitvr':'fullscreen',onSelect:actions.fullscreen},
    {id:'calibrate',icon:'calibrate',tip:'Calibrate',onSelect:actions.calibrate},
    {id:'settings',icon:'settings',tip:'Settings',onSelect:actions.settings}],
    onSelect:key=>key==='search'?actions.searchRoute?.():actions[key]?.()});

  function closeInput() {
    focusEpoch++;focused=false;const cleanup=inputCleanup;inputCleanup=null;cleanup?.();
    if(!removed)refresh();
  }
  function startInput() {
    if(removed||focused||view.loading||!actions.requestQuery)return;
    const token=++focusEpoch;focused=true;inputError='';refresh();
    const active=()=>!removed&&focused&&token===focusEpoch;
    try {
      const cleanup=actions.requestQuery({value:draft,
        onChange:value=>{if(active()&&typeof value==='string'){draft=value.slice(0,256);refresh();}},
        onSubmit:value=>{if(!active())return;const query=typeof value==='string'?value.slice(0,256):draft;draft=query;closeInput();actions.search?.(query);},
        onCancel:()=>{if(!active())return;draft=view.query??'';closeInput();}});
      if(typeof cleanup==='function'){if(active())inputCleanup=cleanup;else cleanup();}
    } catch(error) {if(active()){inputError=error instanceof Error?error.message:String(error);closeInput();}}
  }
  function scroll(name,rows,viewport,rowY,x,visible,arrowY) {
    const places=rows.map(p=>movingPart(ctx,p,[viewport],moving));
    const motion=scrollMotion(menu,Math.min(offsets[name],Math.max(0,rows.length-visible)),Math.max(0,rows.length-visible),n=>{offsets[name]=n;},
      (value,busy)=>places.forEach((place,i)=>place(x,rowY(i-value),busy||Boolean(view.loading)||focused)),motions);
    const id=name==='versions'?'songs':name==='tags'?'filter':'results';
    motion.arrows=[add(homeV2Chevron(ctx,`search-${id}-up`,x-PAIR/2,arrowY,'up',true,()=>motion.move(-1))),
      add(homeV2Chevron(ctx,`search-${id}-down`,x+PAIR/2,arrowY,'down',false,()=>motion.move(1)))];motion.paint();
  }
  function filters(x,w) {
    const inner=w-48;
    panel('search-filters',x,w,(g,W)=>{
      rr(g,24,24,W-48,40,20);g.fillStyle=palette.rowFill;g.fill();
      g.fillStyle=palette.divider;g.fillRect(24,140,W-48,1.5);g.fillRect(24,566,W-48,1.5);
    });
    for(const [i,key,label] of [[0,'all','All'],[1,'aerobeat','AeroBeat'],[2,'beatsaver','BeatSaver']]){
      plate(`search-source-${key}`,x+(i-1)*inner/3,242,inner/3,40,(g,W,H)=>{
        if(key==='beatsaver'){rr(g,3,3,W-6,H-6,17);g.fillStyle=palette.text;g.fill();}
        text(g,label,W/2,H/2+5,{size:15,align:'center',color:key==='beatsaver'?palette.panelFill:palette.mutedText,max:W-12});
      },undefined,()=>({disabled:key!=='beatsaver'}));
    }
    for(const [i,key,label] of [[0,'genre','Genre'],[1,'artist','Artist'],[2,'creator','Creator'],[3,'tag','Tag'],[4,'time','Time'],[5,'search','Search']]){
      const available=key==='search'||key==='tag';
      const p=plate(`search-filter-tab-${key}`,x+(i%3-1)*PAIR,FILTER_TAB_Y+Math.floor(i/3)*PAIR,TARGET_MIN,TARGET_MIN,(g,W,H)=>{
        if(filterTab===key){rr(g,1,1,W-2,H-2,14);g.fillStyle=palette.selectedFill;g.fill();}
        if(key==='search')glyph(g,'search',W/2,H/2,11,palette.highlight);
        else text(g,label.slice(0,1),W/2,H/2+TEXT_MIN*.36,{size:TEXT_MIN,align:'center',color:available?palette.text:palette.mutedText});
      },()=>{if(!available||removed)return;closeInput();filterTab=key;build();kit.reveal(body,{delay:0});},()=>({disabled:!available}));
      hoverTip(kit,p,available?label:`${label} filters are not exposed by the current provider SDK.`,{width:360,height:70});
    }
    plate('search-filter-title',x,FILTER_TITLE_Y,inner,28,(g,W)=>text(g,filterTab==='tag'?'TAGS ON THIS PAGE':'SEARCH',0,20,{size:15,color:palette.mutedText,max:W}));
    if(filterTab==='tag') {
      const list=[null,...tags()];
      const TAG_TOP=FILTER_TITLE_Y+20,tagY=rowAt(TAG_TOP),tagVisible=fit(TAG_TOP);
      const rows=list.map((tag,i)=>plate(`search-tag-${i}`,x,tagY(i),inner,TARGET_MIN,(g,W,H)=>{
        const on=tag===null?!(view.tags?.length):view.tags?.includes(tag);
        rr(g,1,1,W-2,H-2,16);g.strokeStyle=on?palette.text:palette.disabled;g.lineWidth=2;g.stroke();
        text(g,tag??'Any tag',24,H/2+TEXT_MIN*.36,{size:TEXT_MIN,max:W-48});
      },()=>request(actions.setTags,tag===null?[]:view.tags?.includes(tag)?view.tags.filter(t=>t!==tag):[...(view.tags??[]),tag])));
      scroll('tags',rows,{x:x-inner/2,y:TAG_TOP,w:inner,h:tagVisible*PAIR-TARGET_GAP},tagY,x,tagVisible,ARROW_Y);
    } else {
      plate('search-field',x,FIELD_Y,inner,TARGET_MIN,(g,W,H)=>{
        rr(g,1,1,W-2,H-2,16);g.fillStyle=palette.rowFill;g.fill();g.strokeStyle=focused?palette.highlight:palette.mutedText;g.lineWidth=2;g.stroke();
        glyph(g,'search',28,H/2,9,palette.mutedText);
        const width=text(g,draft?clipped(g,draft,W-76,TEXT_MIN):'Search BeatSaver',48,H/2+TEXT_MIN*.36,{size:TEXT_MIN,weight:draft?700:400,color:draft?palette.text:palette.mutedText,max:W-72});
        // text() restores the canvas font; reuse its actual painted width.
        if(focused){g.fillStyle=palette.highlight;g.fillRect(50+(draft?width:0),H/2-TEXT_MIN/2,2,TEXT_MIN);}
      },startInput,()=>({disabled:!actions.requestQuery||Boolean(view.loading)}));
      add(button(kit,'search-submit',x,FIELD_Y+PAIR,inner,TARGET_MIN,'Search',()=>request(actions.search,draft)),()=>({disabled:Boolean(view.loading)||focused}));
      // Informational text (no hit region) between Search and Order, then under Order.
      plate('search-hint',x,FIELD_Y+PAIR+TARGET_MIN/2+20,inner,32,(g,W)=>text(g,inputError||(!actions.requestQuery?'Native text input is not connected.':'Search BeatSaver song and map names.'),0,24,{size:TEXT_MIN,weight:400,color:palette.mutedText,max:W}));
      plate('search-provider-note',x,ORDER_Y+TARGET_MIN/2+31,inner,60,(g,W)=>{
        text(g,'BeatSaver maps · other catalogs and',0,22,{size:TEXT_MIN,weight:400,color:palette.mutedText,max:W});
        text(g,'advanced filters are not connected yet.',0,52,{size:TEXT_MIN,weight:400,color:palette.mutedText,max:W});
      });
    }
    if(filterTab==='search')plate('search-order',x,ORDER_Y,inner,TARGET_MIN,(g,W,H)=>{
      rowBackground(g,W,H);text(g,`Order: ${view.order??'Relevance'}`,W/2,H/2+TEXT_MIN*.36,{size:TEXT_MIN,align:'center',max:W-18});
    },()=>request(actions.setOrder,ORDERS[(ORDERS.indexOf(view.order)+1)%ORDERS.length]),()=>({disabled:Boolean(view.loading)||focused}));
  }
  function results(x,w) {
    const inner=w-48;
    panel('search-results',x,w,(g,W)=>{g.fillStyle=palette.divider;g.fillRect(24,574,W-48,1.5);});
    plate('search-results-header',x,238,inner,32,(g,W)=>{
      text(g,'Results',0,24,{size:24,max:W*.4});
      text(g,view.error||(view.loading?'Loading…':`${view.results?.length??0} on this page · ${view.order??'Relevance'} · ${(view.page??0)+1}${view.pages>0?`/${view.pages}`:''}`),W,23,{size:15,weight:400,color:palette.mutedText,align:'right',max:W*.58});
    });
    plate('search-results-empty',x,470,inner,110,(g,W)=>{
      if(view.results?.length)return;
      const idle=!view.query&&view.total===null&&!view.loading;
      text(g,view.error?'Search unavailable':view.loading?'Searching…':idle?'Search BeatSaver':'No maps found',W/2,44,{size:22,align:'center',max:W});
      text(g,view.error||(!view.loading?'Try another query or provider tag.':''),W/2,80,{size:16,weight:400,color:palette.mutedText,align:'center',max:W});
    });
    const RESULT_TOP=270,resultY=rowAt(RESULT_TOP),resultVisible=fit(RESULT_TOP);
    const rows=(view.results??[]).map((_m,i)=>plate(`search-result-${i}`,x,resultY(i),inner,TARGET_MIN,(g,W,H)=>{
      const map=view.results?.[i];if(!map)return;
      rr(g,0,0,W,H,14);g.fillStyle=palette.rowFill;g.fill();coverRect(g,image(map.versions?.[0]?.coverUrl),0,0,H,H,14);
      if(view.selected?.mapId===map.mapId){rr(g,1,1,W-2,H-2,14);g.strokeStyle=palette.text;g.lineWidth=2;g.stroke();}
      const max=W-H-48-144;
      text(g,clipped(g,map.songName||map.mapName,max,TEXT_MIN),H+24,H/2-6,{size:TEXT_MIN,max});
      text(g,clipped(g,[map.songAuthorName,map.levelAuthorName].filter(Boolean).join(' · '),max,TEXT_MIN,400),H+24,H/2+24,{size:TEXT_MIN,weight:400,color:palette.mutedText,max});
      text(g,time(map.durationSeconds),W-24,H/2-6,{size:TEXT_MIN,align:'right',max:120});
      text(g,'BeatSaver',W-24,H/2+24,{size:TEXT_MIN,weight:400,color:palette.mutedText,align:'right',max:120});
    },()=>request(()=>{actions.highlight?.(view.results[i].mapId);if(narrow){tab='detail';closeInput();build();kit.reveal(body,{delay:0});}})));
    scroll('results',rows,{x:x-inner/2,y:RESULT_TOP,w:inner,h:resultVisible*PAIR-TARGET_GAP},resultY,x,resultVisible,ARROW_Y);
    add(button(kit,'search-page-prev',x-200,ARROW_Y,120,TARGET_MIN,'Previous',()=>request(actions.setPage,view.page-1)),()=>({disabled:!view.canPrevious||Boolean(view.loading)||focused}));
    add(button(kit,'search-page-next',x+200,ARROW_Y,120,TARGET_MIN,'Next',()=>request(actions.setPage,view.page+1)),()=>({disabled:!view.canNext||Boolean(view.loading)||focused}));
  }
  function detail(x,w) {
    const inner=w-48;
    panel('search-detail',x,w,(g,W,H)=>{
      const map=view.selected;if(!map){text(g,view.error?'Map unavailable':view.loading?'Loading map…':'Choose a map',W/2,H/2,{size:20,color:palette.mutedText,align:'center',max:W-48});return;}
      text(g,clipped(g,map.songName||map.mapName,W-100,26),24,48,{size:26,max:W-100});
      coverRect(g,image(version(map)?.coverUrl),W/2-70,72,140,140,16);
      text(g,[time(map.durationSeconds),map.providerId,map.mapId].filter(Boolean).join(' · '),W/2,306,{size:14,weight:400,color:palette.mutedText,align:'center',max:W-48});
      g.fillStyle=palette.divider;g.fillRect(24,566,W-48,1.5);
    });
    plate('search-workout',x,454,inner,TARGET_MIN,(g,W,H)=>{
      rr(g,0,0,W,H,H/2);g.fillStyle=palette.cta;g.fill();text(g,'Select',W/2,H/2+TEXT_MIN*.36,{size:TEXT_MIN,color:palette.ctaText,align:'center',max:W-40});
    },()=>request(actions.select),()=>({disabled:!view.selected||!version(view.selected)||Boolean(view.loading)||focused}));
    plate('search-desc-more',x,542,inner,48,(g,W)=>{
      const map=view.selected;if(!map)return;
      wrapLines(g,map.description??'',W,{size:15,weight:400}).slice(0,2).forEach((line,i)=>text(g,line,0,16+i*22,{size:15,weight:400,color:i?palette.mutedText:palette.text,max:W}));
    });
    // Versions start under the description (518-566); whole rows only, above the arrow row.
    const VERSION_TOP=566,versionY=rowAt(VERSION_TOP),versionVisible=fit(VERSION_TOP);
    const rows=(view.selected?.versions??[]).map((_v,i)=>{
      const p=plate(`search-version-${i}`,x,versionY(i),inner,TARGET_MIN,(g,W,H)=>{
        const v=view.selected?.versions[i];if(!v)return;
        text(g,clipped(g,v.hash,W-24,TEXT_MIN),0,H/2-6,{size:TEXT_MIN,max:W-24,color:view.versionHash===v.hash?palette.highlight:palette.text});
        text(g,[v.state,v.createdAt].filter(Boolean).join(' · '),0,H/2+24,{size:TEXT_MIN,weight:400,color:palette.mutedText,max:W});
      },()=>request(actions.selectVersion,view.selected.versions[i].hash));
      hoverTip(kit,p,()=>view.selected?.versions[i]?.hash??'',{width:460,height:56});return p;
    });
    scroll('versions',rows,{x:x-inner/2,y:VERSION_TOP,w:inner,h:versionVisible*PAIR-TARGET_GAP},versionY,x,versionVisible,ARROW_Y);
  }
  function signature() {return JSON.stringify([view.results?.length??0,view.selected?.versions?.length??0,tags()]);}
  function refresh() {
    Object.assign(account,{label:view.signedIn?view.handle?.split('#')[0]??'':'Guest',subLabel:view.signedIn?view.tierLabel??'':'Login To Save Progress'});
    for(const [p,patch] of bindings)p.set(patch());
    for(const p of [...bars,...body])p.redraw();for(const motion of motions)motion.paint();
  }
  function build() {
    for(const p of body)kit.remove(p);body=[];bindings=[];motions.clear();moving.clear();
    body.push(...panelSwitcher(ctx,{id:'search',tabs:TABS,selected:tab,onSelect:key=>{if(removed)return;closeInput();tab=key;build();kit.reveal(body,{delay:0});}}));
    if(!narrow||tab==='filters')filters(narrow?800:220,narrow?600:360);
    if(!narrow||tab==='results')results(800,narrow?600:760);
    if(!narrow||tab==='detail')detail(narrow?800:1380,narrow?600:360);
    shape=signature();parts.splice(0,parts.length,...bars,...body);refresh();
  }
  const tick=()=>{for(const motion of motions)motion.tick(performance.now());};menu.app.on('update',tick);build();
  return {parts,update(next){if(removed)return;const reset=next.query!==view.query||next.page!==view.page;view=next;
      if(!focused)draft=view.query??'';if(reset)offsets.results=0;
      if(shape!==signature()){build();kit.reveal(body,{delay:0});}else refresh();},
    reveal(opts){if(!removed)kit.reveal(parts,opts);},remove(){if(removed)return;removed=true;closeInput();menu.app.off('update',tick);motions.clear();moving.clear();for(const p of parts)kit.remove(p);}};
}
