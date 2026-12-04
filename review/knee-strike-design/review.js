// Static concept selection only. No game, XR session, model, tracking or approval API.
const assetBase=new URL('./assets/',import.meta.url);
const groups=['grabber','target','trail'];
function updateComposition(){
 const selected=Object.fromEntries(groups.map(kind=>[kind,document.querySelector(`input[name="${kind}"]:checked`).value]));
 for(const kind of groups){
  for(const image of document.querySelectorAll(`.scene-view [data-art="${kind}"]`)){
   image.setAttribute('href',new URL(`${kind}-${selected[kind]}.svg`,assetBase).href);
  }
 }
 document.querySelector('#combination').textContent=`A${selected.grabber} + B${selected.target} + C${selected.trail}`;
}
for(const input of document.querySelectorAll('.options input'))input.addEventListener('change',updateComposition);
try{
 await Promise.all(['vr','webcam'].map(async kind=>{
  const url=new URL(`scene-${kind}.svg`,assetBase);
  const response=await fetch(url);
  if(!response.ok)throw Error(`The ${kind} concept view could not load (${response.status}).`);
  const xml=new DOMParser().parseFromString(await response.text(),'image/svg+xml');
  if(xml.querySelector('parsererror')||xml.documentElement.localName!=='svg')throw Error(`The ${kind} concept view is invalid.`);
  const svg=document.importNode(xml.documentElement,true);
  svg.querySelector('title').id=`scene-${kind}-title`;
  svg.querySelector('desc').id=`scene-${kind}-desc`;
  svg.setAttribute('aria-labelledby',`scene-${kind}-title scene-${kind}-desc`);
  for(const image of svg.querySelectorAll('image')){
   const href=image.getAttribute('href');
   if(href)image.setAttribute('href',new URL(href,url).href);
  }
  document.querySelector(`[data-scene="${kind}"]`).replaceChildren(svg);
 }));
 updateComposition();
}catch(error){
 const box=document.querySelector('#load-error');box.hidden=false;
 box.textContent=error instanceof Error?error.message:'A concept image could not load.';
 console.error(error);
}
