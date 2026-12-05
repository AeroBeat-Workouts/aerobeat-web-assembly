// MIT. Native PlayCanvas rounded-slab/texture approach from menu-layouts kit.js256.
import * as pc from 'playcanvas';
import { roundedBox } from 'aerobeat-native-geometry';
import { VS } from 'aerobeat-native-shaders';
import { renderPanel } from '../panel.js';

const FACE = `varying vec2 vUv; uniform sampler2D uTex; uniform float uNative;
float sd(vec2 p, vec2 b, float r){vec2 q=abs(p)-b+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
void main(){vec2 p=(vUv-.5)*vec2(760.,650.);if(sd(p,vec2(380.,325.)-uNative*10.,18.-uNative*10.)>0.)discard;
gl_FragColor=texture2D(uTex,vUv);}`;
const BACKGROUND = `varying vec2 vUv; uniform sampler2D uTex; uniform float uPanorama; uniform vec2 uAspect;
void main(){vec2 uv=vUv;if(uPanorama>.5){vec2 p=(vUv-.5)*vec2(uAspect.x,1.)*.9;vec3 d=normalize(vec3(p,-1.));uv=vec2(.5+atan(d.x,-d.z)/6.2831853,.5+asin(d.y)/3.14159265);}else{float a=uAspect.x/uAspect.y;if(a>1.)uv.y=(uv.y-.5)/a+.5;else uv.x=(uv.x-.5)*a+.5;}gl_FragColor=vec4(texture2D(uTex,uv).rgb,1.);}`;
const FRAME = `varying vec3 vNormal; varying vec3 vLocal; uniform sampler2D uEnv; uniform sampler2D uFace;
uniform vec3 uColor; uniform float uMode; uniform float uTime;
float ring(vec2 p,float r){return 1.-smoothstep(.35,.95,abs(length(p)-r));}
void main(){vec2 p=vLocal.xy+vec2(380.,325.);vec3 N=normalize(vNormal);
float bevel=pow(1.-abs(N.z),.7);float light=.62+.38*max(dot(N,normalize(vec3(-.4,.7,1.))),0.);
vec3 refl=texture2D(uEnv,clamp(vec2(.5)+N.xy*.35,vec2(.01),vec2(.99))).rgb;
vec3 c=uColor*light+refl*(.12+.28*bevel)+vec3(pow(max(dot(reflect(normalize(vec3(.4,-.7,-1.)),N),vec3(0.,0.,1.)),0.),36.)*.38);
// The entire decoration is evaluated on ONE slab, never one mesh per bubble.
float side=min(p.x,760.-p.x), end=min(p.y,650.-p.y);bool vertical=side<end;
float across=vertical?side:end;float along=vertical?p.y:p.x;
if(uMode>4.5){
 // Clear beveled glass, refracted scenery and fixed condensation lenses.
 c=mix(vec3(.12,.42,.56),refl,.62)+vec3(.40,.72,.79)*pow(abs(N.x)+abs(N.y),1.5);
 float cell=floor(along/19.);float seed=fract(sin(cell*31.7+(vertical?2.:5.))*17342.8);
 vec2 q=vec2(mod(along,19.)-9.5,across-(2.5+seed*4.8));float r=.85+seed*1.65;
 float drop=1.-smoothstep(r-.35,r+.45,length(q));float rim=ring(q,r);
 c=mix(c,refl*.68+vec3(.23,.49,.59),drop*.55);c+=vec3(.64,.91,1.)*rim*.62;
 c+=vec3(.87,.97,1.)*exp(-dot(q-vec2(-.5,.7),q-vec2(-.5,.7))*3.)*drop*.8;
 float flare=pow(.5+.5*sin(uTime*.9+floor(along/137.)*2.3),12.);
 vec2 s=vec2(mod(along-uTime*3.,137.)-68.5,across-5.);
 c+=vec3(.78,.92,1.)*max(exp(-abs(s.x)*.28-abs(s.y)*3.),exp(-abs(s.y)*.7-abs(s.x)*3.))*flare;
}else if(uMode>3.5){
 // Long overlapping Vista-style luminous ribbons glide around the edge.
 float a=sin(along*.018-uTime*.32), b=sin(along*.028+uTime*.21+1.8);
 float r1=exp(-pow((across-(4.5+a*2.4))*1.25,2.));
 float r2=exp(-pow((across-(5.+b*2.8))*.85,2.));
 c=vec3(.025,.14,.26)+vec3(.13,.80,.68)*r1*.85+vec3(.27,.35,1.)*r2*.7;
 c+=vec3(.64,.96,1.)*pow(r1*r2,2.)*.6+refl*.17;
}else if(uMode>2.5){
 // Chrome-aqua rolled bevel, with a broad, deliberately slow white sweep.
 float bands=.5+.5*sin(across*.92-.9);
 c=mix(vec3(.045,.24,.39),vec3(.72,.91,.98),pow(bands,1.7))*light+refl*.22;
 c+=vec3(.10,.43,.60)*(1.-smoothstep(.5,1.5,abs(across-8.)));
 float sweep=pow(.5+.5*sin(along*.008-uTime*.30+(vertical?1.:0.)),20.);
 c+=vec3(.9,.98,1.)*sweep*(.3+.7*bands);
}else if(uMode>1.5){
 // Same once-generated face texture supplies the approved gold filigree/glint shapes.
 vec3 paint=texture2D(uFace,clamp(p/vec2(760.,650.),vec2(.001),vec2(.999))).rgb;
 c=paint*light+refl*.055;
 // Cells drift UP the side rails; top/bottom rails have small upward-moving bubbles too.
 float cell=floor(along/29.);float seed=fract(sin(cell*78.21+(vertical?4.:8.))*43758.5);
 vec2 b;if(vertical){float cy=mod(p.y-uTime*(7.+seed*4.)+seed*29.,29.)-14.5;b=vec2(across-(3.+seed*4.),cy);}else{b=vec2(mod(along+seed*11.,23.)-11.5,mod(across+uTime*(p.y>325.?5.:-5.)+seed*10.,12.)-6.);}
 float bubbles=ring(b,1.25+seed*1.2);c=mix(c,vec3(1.,.95,.72),bubbles*.56);
 float gid=floor(along/25.);
 float tw=pow(.5+.5*sin(uTime*2.1+gid*2.7+(vertical?0.:1.)),5.);
 float whiteGlint=smoothstep(.84,.98,min(paint.r,min(paint.g,paint.b)));
 c=mix(c,c*(.48+tw*.95)+vec3(.12)*tw,whiteGlint);
}else if(uMode>.5){
 // Static face texels carry the green wire, colored bulb silhouettes and white highlights.
 vec3 paint=texture2D(uFace,clamp(p/vec2(760.,650.),vec2(.001),vec2(.999))).rgb;
 float i=floor(along/27.);float brightest=max(paint.r,paint.g);
 float bulb=smoothstep(.43,.55,brightest);
 float tw=.48+.52*(.5+.5*sin(uTime*2.8+i*1.7+(vertical?1.:0.)));
 c=paint*light*mix(1.,.55+tw*.8,bulb)+refl*.035;
}
gl_FragColor=vec4(c,1.);}`;

/** No RAF: parent calls setTime(seconds), then render(). setStyle is async. */
export async function createWebGLPanel(canvas, { tokens = {}, environment, padding = 0 } = {}) {
  const app = new pc.Application(canvas, { graphicsDeviceOptions: { deviceTypes: ['webgl2'], alpha: false, antialias: true, preserveDrawingBuffer: true } });
  const device = app.graphicsDevice;
  app.autoRender = false;
  const camera = new pc.Entity('panel-review-camera');
  camera.addComponent('camera', { projection: pc.PROJECTION_ORTHOGRAPHIC, orthoHeight: 325 + padding, nearClip: .1, farClip: 3000, clearColor: new pc.Color(.025,.055,.10) });
  camera.setPosition(0,0,1000); app.root.addChild(camera);
  const meshes = [], mats = [], textures = new Set();
  const buildMesh = (p,n,uv,indices) => { const m=new pc.Mesh(device);m.setPositions(p);m.setNormals(n);m.setUvs(0,uv);m.setIndices(indices);m.update(pc.PRIMITIVE_TRIANGLES);meshes.push(m);return m; };
  const quad=buildMesh([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],[0,0,1,0,0,1,0,0,1,0,0,1],[0,0,1,0,1,1,0,1],[0,1,2,0,2,3]);
  function material(name,fs){const m=new pc.ShaderMaterial({uniqueName:name,vertexGLSL:VS,fragmentGLSL:fs,attributes:{aPosition:pc.SEMANTIC_POSITION,aNormal:pc.SEMANTIC_NORMAL,aUv0:pc.SEMANTIC_TEXCOORD0}});m.cull=pc.CULLFACE_NONE;m.depthTest=true;m.depthWrite=true;m.setParameter('uWob',0);m.setParameter('uTime',0);m.update();mats.push(m);return m;}
  function entity(name,mesh,mat,z,w=1,h=1){const e=new pc.Entity(name);e.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,mat,e)]});e.setLocalPosition(0,0,z);e.setLocalScale(w,h,1);app.root.addChild(e);return e;}
  const bgMat=material('panel-environment',BACKGROUND), frameMat=material('panel-rounded-frame',FRAME), faceMat=material('panel-static-face',FACE);
  const bg=entity('actual-theme-environment',quad,bgMat,-50,760+padding*2,650+padding*2);
  entity('native-rounded-slab',roundedBox(buildMesh,380,325,18,18).mesh,frameMat,0);
  const faceEntity=entity('static-home-face',quad,faceMat,18.1,760,650);
  let uploads=0, parts=[], currentEnv=null, envTexture=null, faceTexture=null, disposed=false, generation=0;
  let borderStyle=null, time=0, renders=0, faceTexturesCreated=0, currentEnvironment=null;
  function texture(source){const t=new pc.Texture(device,{mipmaps:false,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE,flipY:true});t.setSource(source);textures.add(t);uploads++;return t;}
  function release(t){if(t){textures.delete(t);t.destroy();}}
  async function setStyle(t={},env=environment){
    if(disposed)throw new Error('Panel disposed');const version=++generation;
    await document.fonts.ready;if(disposed||version!==generation)return;
    const mode=({'christmas-lights':1,'gold-sparkle':2,'aero-bevel':3,'aero-aurora':4,'aero-droplets':5})[t.borderStyle]||0;
    const native=mode>0;
    const face=document.createElement('canvas');face.width=1520;face.height=1300;
    parts=renderPanel(face,{...t,noFrame:mode>=3},0);
    faceTexturesCreated++;borderStyle=t.borderStyle;
    const next=texture(face);faceMat.setParameter('uTex',next);frameMat.setParameter('uFace',next);faceMat.setParameter('uNative',native?1:0);release(faceTexture);faceTexture=next;
    const color=new pc.Color().fromString(t.border||'#E9B949');frameMat.setParameter('uColor',[color.r,color.g,color.b]);
    frameMat.setParameter('uMode',mode);
    if(env?.src!==currentEnv){
      const img=new Image();img.crossOrigin='anonymous';img.src=new URL(env?.src||'',document.baseURI).href;await img.decode();
      if(disposed||version!==generation)return;const nextEnv=texture(img);bgMat.setParameter('uTex',nextEnv);frameMat.setParameter('uEnv',nextEnv);release(envTexture);envTexture=nextEnv;currentEnv=env.src;
      currentEnvironment=Object.freeze({src:env.src,kind:env.kind,width:nextEnv.width,height:nextEnv.height});
      bgMat.setParameter('uPanorama',env.kind==='panorama'?1:0);bgMat.setParameter('uAspect',[canvas.width/canvas.height,img.width/img.height]);
    }
  }
  function resize(){if(disposed)return;device.resizeCanvas(canvas.width||760,canvas.height||650);const aspect=canvas.width/canvas.height;camera.camera.orthoHeight=Math.max(325+padding,(380+padding)/aspect);bg.setLocalScale(camera.camera.orthoHeight*2*aspect,camera.camera.orthoHeight*2,1);if(envTexture)bgMat.setParameter('uAspect',[aspect,envTexture.width/envTexture.height]);}
  function render(){if(!disposed){app.render();renders++;}}
  try{await setStyle(tokens,environment);resize();render();}catch(error){app.destroy();throw error;}
  return {
    setStyle, setTime(seconds){if(!disposed){time=Number.isFinite(seconds)?seconds:0;frameMat.setParameter('uTime',time);}}, render, resize,
    projectFace(x,y){
      if(disposed)throw new Error('Panel disposed');
      const world=faceEntity.getWorldTransform().transformPoint(new pc.Vec3(x/760-.5,.5-y/650,0));
      const screen=camera.camera.worldToScreen(world);
      const rect=device.clientRect;
      return Object.freeze({x:screen.x*device.width/rect.width,y:screen.y*device.height/rect.height,cssX:screen.x,cssY:screen.y,depth:screen.z});
    },
    get parts(){return parts;},
    get stats(){return Object.freeze({engine:'PlayCanvas 2.21.4',meshes:meshes.length,meshInstances:3,textureUploads:uploads,faceTexturesCreated,renders,borderStyle,time,environment:currentEnvironment,environmentSrc:currentEnv,faceTextureWidth:faceTexture?.width||0,faceTextureHeight:faceTexture?.height||0,context:device.isWebGL2?'webgl2':'webgl',preserveDrawingBuffer:device.gl.getContextAttributes().preserveDrawingBuffer});},
    dispose(){if(disposed)return;disposed=true;generation++;for(const t of textures)t.destroy();app.destroy();}
  };
}
