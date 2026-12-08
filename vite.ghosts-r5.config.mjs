// Isolated R5 evaluation only. No gameplay build, media recordings or public directory.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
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
}
export default {
  root,base:'./',publicDir:false,
  resolve:{alias:[
    ...[['render','ghost-body-render'],['import','ghost-body-import'],['actor','ghost-actor'],['pose','ghost-pose'],['equipment','renderer-facade'],['game-assets','gameplay-assets']].map(([name,file])=>({find:`@ghost-r5/${name}`,replacement:resolve(renderer,`src/${file}.js`)})),
    {find:/^playcanvas$/,replacement:require.resolve('playcanvas/build/playcanvas/src/index.js')}
  ]},
  define:{__GHOST_R5_ASSETS__:JSON.stringify(high&&low?manifest:null),__GHOST_R5_BEFORE_ASSETS__:JSON.stringify(beforeHigh&&beforeLow?beforeManifest:null),__GHOST_R5_EQUIPMENT__:JSON.stringify(equipmentReview),__GHOST_R5_RENDERER_REVISION__:JSON.stringify(revision)},
  plugins:[{name:'r5-exact-supplied-meshes-and-original-concepts',buildStart(){
    for(const file of files)this.emitFile({type:'asset',...file});
    for(const mode of ['flow','boxing'])this.emitFile({type:'asset',fileName:`references/b-contour-${mode}.png`,source:readFileSync(resolve(root,`design/ghosts/concepts/round3/b-contour-${mode}.png`))});
  }}],
  build:{outDir:resolve(process.env.AEROBEAT_R5_OUT??resolve(root,'dist-ghosts-r5')),emptyOutDir:true,target:'es2022',assetsInlineLimit:0,rollupOptions:{input:resolve(root,'ghosts-r5.html')}}
};
