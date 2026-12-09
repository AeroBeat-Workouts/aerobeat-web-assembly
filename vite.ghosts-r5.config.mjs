// Isolated R5 evaluation only. No gameplay build, media recordings or public directory.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const root=fileURLToPath(new URL('./',import.meta.url));
const renderer=resolve(process.env.AEROBEAT_R5_RENDERER_ROOT??resolve(root,'../.ghosts-renderer'));
const require=createRequire(resolve(renderer,'package.json'));
const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:renderer,encoding:'utf8'}).trim();
const high=process.env.AEROBEAT_R5_HIGH_GLB,low=process.env.AEROBEAT_R5_LOW_GLB;
const beforeHigh=process.env.AEROBEAT_R5_BEFORE_HIGH_GLB,beforeLow=process.env.AEROBEAT_R5_BEFORE_LOW_GLB;
if(Boolean(beforeHigh)!==Boolean(beforeLow))throw new Error('Provide both before high/low GLBs.');
const equipmentReview=process.env.AEROBEAT_R5_EQUIPMENT==='1';
const referenceGloveVariants=process.env.AEROBEAT_R5_REFERENCE_GLOVE_VARIANTS;
if(referenceGloveVariants&&process.env.AEROBEAT_R5_REFERENCE_GLOVE)throw new Error('Choose reference glove or cuff variants, not both');
const referenceInputs={saber:process.env.AEROBEAT_R5_REFERENCE_SABER,glove:referenceGloveVariants?resolve(referenceGloveVariants,'game-body-high-left.glb'):process.env.AEROBEAT_R5_REFERENCE_GLOVE};
const referenceGripInput=process.env.AEROBEAT_R5_REFERENCE_SABER_GRIP_DISTANCE;
if(referenceGripInput!==undefined&&(!referenceInputs.saber||!referenceGripInput.trim()||!Number.isFinite(Number(referenceGripInput))||Number(referenceGripInput)<0))throw new Error('Reference saber grip distance requires --reference-saber and a finite number >=0');
const referenceGripDistance=referenceGripInput===undefined?.09:Number(referenceGripInput);
const referenceReview=Object.values(referenceInputs).some(Boolean);
if(referenceReview&&!equipmentReview)throw new Error('Reference equipment requires --equipment');
const catalogPath=resolve(renderer,'src/gameplay-assets.js'),rendererSourceRoot=realpathSync(resolve(renderer,'src')),virtualCatalog='\0r5-private-reference-catalog';
let referenceMetadata=null,catalogSource;
if(Boolean(high)!==Boolean(low))throw new Error('Provide both R5 high and low GLBs, or neither for source compilation only.');
const files=[],manifest={};
if(high&&low){
  const {importGhostBodyGlb}=await import(pathToFileURL(resolve(renderer,'src/ghost-body-import.js')).href);
  for(const [lod,path] of [['high',high],['low',low]]){
    const bytes=readFileSync(resolve(path)),surface=importGhostBodyGlb(bytes);
    if(lod==='low'&&surface.indices.length/3>=6000)throw new Error('Low R5 body must be strictly below6000 triangles');
    // Importer above validates GLB structure; retain its explicit rig discriminator for the viewer.
    const document=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString('utf8'));
    const rig=document.asset?.extras?.aerobeatRig??'affine16-v1',boneCount=document.skins[0].joints.length;
    const fileName=`assets/${lod}.glb`;files.push({fileName,source:bytes});manifest[lod]={url:`./${fileName}`,bytes:bytes.byteLength,sha256:createHash('sha256').update(bytes).digest('hex'),rig,boneCount};
  }
  if(manifest.high.rig!==manifest.low.rig||manifest.high.boneCount!==manifest.low.boneCount)throw new Error('High and low bodies must share the same rig contract');
}
const beforeManifest={};
if(beforeHigh&&beforeLow){
  const {importGhostBodyGlb}=await import(pathToFileURL(resolve(renderer,'src/ghost-body-import.js')).href);
  for(const [lod,path] of [['high',beforeHigh],['low',beforeLow]]){
    const bytes=readFileSync(resolve(path)),surface=importGhostBodyGlb(bytes);
    if(!surface.standardRig||(lod==='low'&&surface.indices.length/3>=6000))throw new Error('Invalid before standard-rig pair');
    const fileName=`assets/before-${lod}.glb`;files.push({fileName,source:bytes});beforeManifest[lod]={url:`./${fileName}`,bytes:bytes.byteLength,sha256:createHash('sha256').update(bytes).digest('hex'),rig:'standard-v1',boneCount:surface.standardRig.names.length};
    if(beforeManifest[lod].sha256===manifest[lod]?.sha256)throw new Error('Before and after must be genuinely different supplied models, never baseline placeholders');
  }
}
if(equipmentReview){
  const {gameplayAssets,gameplayAssetReleaseVersion}=await import(pathToFileURL(resolve(renderer,'src/gameplay-assets.js')).href);
  const assetRoot=resolve(process.env.AEROBEAT_R5_EQUIPMENT_ASSETS??resolve(renderer,`assets/gameplay/${gameplayAssetReleaseVersion}`));
  for(const asset of gameplayAssets){
    const source=readFileSync(resolve(assetRoot,asset.path));
    if(source.length!==asset.bytes||createHash('sha256').update(source).digest('hex')!==asset.sha256)throw new Error(`Pinned actual game asset mismatch: ${asset.id}`);
    files.push({fileName:`assets/gameplay/${gameplayAssetReleaseVersion}/${asset.path}`,source});
  }
  if(referenceReview){
    const original=await import(pathToFileURL(catalogPath).href),overrides=[];
    const inputs=Object.entries(referenceInputs).flatMap(([prop,input])=>!input?[]:prop==='glove'&&referenceGloveVariants?
      ['high','low'].flatMap(skinLod=>['left','right'].map(hand=>({prop,skinLod,hand,input:resolve(referenceGloveVariants,`game-body-${skinLod}-${hand}.glb`)}))):[{prop,input}]);
    for(const {prop,input,skinLod,hand} of inputs){
      const baseId=prop==='saber'?'flow-saber/flow-saber-v1':'boxing-glove/boxing-glove-v1';
      const suffix=skinLod?`-body-${skinLod}-${hand}`:'';
      const id=baseId+(skinLod&&!(skinLod==='high'&&hand==='left')?suffix:'');
      const source=readFileSync(resolve(input));
      // Reject bad containers at build time; PlayCanvas still parses/validates the
      // actual mesh at runtime after the existing loader's length/SHA checks.
      if(source.length<20||source.readUInt32LE(0)!==0x46546c67||source.readUInt32LE(4)!==2||source.readUInt32LE(8)!==source.length||source.readUInt32LE(16)!==0x4e4f534a)throw new Error(`Invalid reference GLB: ${prop}`);
      const document=JSON.parse(source.subarray(20,20+source.readUInt32LE(12)).toString('utf8'));
      if(document.asset?.version!=='2.0'||!document.meshes?.length)throw new Error(`Reference GLB has no mesh: ${prop}`);
      const path=`private-reference/${prop}${suffix}.glb`,asset={...gameplayAssets.find(asset=>asset.id===baseId),id,path,manifestPath:null,bytes:source.length,sha256:createHash('sha256').update(source).digest('hex'),privatePrototype:true,...(skinLod?{skinLod,hand}:{}),...(prop==='saber'?{gripDistanceGLB:referenceGripDistance}:{})};
      overrides.push(asset);files.push({fileName:`assets/gameplay/private-reference-preview/${path}`,source});
    }
    referenceMetadata={kind:'private reference prototypes; not an SDK release or new-art acceptance',baseSdk:{revision,release:gameplayAssetReleaseVersion,sourceCommit:original.gameplayAssetSourceCommit,inventorySha256:original.gameplayAssetInventorySha256,proofSha256:original.gameplayAssetProofSha256},selected:overrides};
    // One catalog for the SDK's relative imports AND the app alias. Reuse the
    // original helpers; do not change the public SDK or its pinned inventory.
    catalogSource=`
      export * from ${JSON.stringify(catalogPath+'?r5-original-catalog')};
      import * as base from ${JSON.stringify(catalogPath+'?r5-original-catalog')};
      const selected=${JSON.stringify(overrides)};
      export const gameplayAssets=Object.freeze([...base.gameplayAssets.map(asset=>Object.freeze(selected.find(item=>item.id===asset.id)??asset)),...selected.filter(item=>!base.gameplayAssets.some(asset=>asset.id===item.id)).map(Object.freeze)]);
      export const gameplayAssetReleaseVersion='private-reference-preview';
      export const gameplayAssetSourceCommit=null,gameplayAssetInventorySha256=null,gameplayAssetProofSha256=null;
      export const gameplayAssetSet=Object.freeze({...base.gameplayAssetSet,name:'private-reference-preview',release:gameplayAssetReleaseVersion});
      export function gameplayAssetForRole(role){const asset=gameplayAssets.find(asset=>asset.role===role);if(!asset)throw new TypeError('Unknown gameplay asset role: '+role);return asset;}
      export function resolveGameplayAssetUrl(id,baseUrl){const asset=gameplayAssets.find(asset=>asset.id===id);if(!asset)throw new TypeError('Unknown gameplay asset identity: '+id);return new URL('../assets/gameplay/'+(asset.privatePrototype?gameplayAssetReleaseVersion:base.gameplayAssetReleaseVersion)+'/'+asset.path,baseUrl??new URL('./sdk/entry.js',location.href)).href;}
    `;
  }
}
export default {
  root,base:'./',publicDir:false,
  resolve:{alias:[
    ...[['render','ghost-body-render'],['import','ghost-body-import'],['actor','ghost-actor'],['pose','ghost-pose'],['equipment','renderer-facade'],['game-assets','gameplay-assets']].map(([name,file])=>({find:`@ghost-r5/${name}`,replacement:resolve(renderer,`src/${file}.js`)})),
    {find:/^playcanvas$/,replacement:require.resolve('playcanvas/build/playcanvas/src/index.js')}
  ]},
  define:{__GHOST_R5_ASSETS__:JSON.stringify(high&&low?manifest:null),__GHOST_R5_BEFORE_ASSETS__:JSON.stringify(beforeHigh&&beforeLow?beforeManifest:null),__GHOST_R5_REFERENCE_EQUIPMENT__:JSON.stringify(referenceMetadata),__GHOST_R5_EQUIPMENT__:JSON.stringify(equipmentReview),__GHOST_R5_RENDERER_REVISION__:JSON.stringify(revision)},
  plugins:[...(referenceReview?[{name:'r5-private-reference-catalog',enforce:'pre',resolveId(source,importer){
    if(source===virtualCatalog||source===catalogPath||source===resolve(rendererSourceRoot,'gameplay-assets.js')||(source==='./gameplay-assets.js'&&[resolve(renderer,'src'),rendererSourceRoot].some(dir=>importer?.startsWith(dir+'/'))))return virtualCatalog;
  },load(id){if(id===virtualCatalog)return catalogSource;}}]:[]),{name:'r5-exact-supplied-meshes-and-original-concepts',buildStart(){
    for(const file of files)this.emitFile({type:'asset',...file});
    for(const mode of ['flow','boxing'])this.emitFile({type:'asset',fileName:`references/b-contour-${mode}.png`,source:readFileSync(resolve(root,`design/ghosts/concepts/round3/b-contour-${mode}.png`))});
  }}],
  build:{outDir:resolve(process.env.AEROBEAT_R5_OUT??resolve(root,'dist-ghosts-r5')),emptyOutDir:true,target:'es2022',assetsInlineLimit:0,rollupOptions:{input:resolve(root,'ghosts-r5.html')}}
};
