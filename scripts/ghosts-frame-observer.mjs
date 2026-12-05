// Passive page-local observers. Forward exact original arguments/return values;
// retain only the latest normalized frame and 64 compact facade calls, never inputs.
export function installGhostFrameObserver(g){
 const renderer=g.graph.renderer,actor=renderer.ghostActor;
 if(window.__ghostFrameObservation?.renderer===renderer)return true;
 if(typeof actor?.setFrame!=='function'||typeof renderer.setGhostFrame!=='function')return false;
 const observation={renderer,actor,calls:0,lastFrame:null,trace:[]};
 const original=actor.setFrame,forward=renderer.setGhostFrame;
 actor.setFrame=function(...args){const result=Reflect.apply(original,this,args);if(this===actor){observation.lastFrame=args[2];observation.calls++;}return result;};
 renderer.setGhostFrame=function(value){
  const s=g.graph.gameplay.getSnapshot().session;
  const row={observedAtMs:performance.now(),songMs:s.timelinePositionMs,state:s.state,purpose:s.purpose,menuOpen:g.menuOpen,nullFrame:value==null,opacity:value?.opacity??null,device:!!this.app?.graphicsDevice,deviceLost:!!this.app?.graphicsDevice?.contextLost,contextLost:!!this.contextLost,destroyed:!!this.destroyed,parked:!!this.hosted?.parked};
  try{return Reflect.apply(forward,this,arguments);}
  finally{row.visible=!!this.ghostActor?.visible;observation.trace.push(row);if(observation.trace.length>64)observation.trace.shift();}
 };
 window.__ghostFrameObservation=observation;return true;
}
