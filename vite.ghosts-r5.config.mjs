// Isolated R5 evaluation only. No gameplay build, media recordings or public directory.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
const root=fileURLToPath(new URL('./',import.meta.url));
const renderer=resolve(process.env.AEROBEAT_R5_RENDERER_ROOT??resolve(root,'../.ghosts-renderer'));
const require=createRequire(resolve(renderer,'package.json'));
const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:renderer,encoding:'utf8'}).trim();
const high=process.env.AEROBEAT_R5_HIGH_GLB,low=process.env.AEROBEAT_R5_LOW_GLB;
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
    const fileName=`assets/${lod}.glb`;files.push({fileName,source:bytes});manifest[lod]={url:`./${fileName}`,bytes:bytes.byteLength,rig,boneCount};
  }
  if(manifest.high.rig!==manifest.low.rig||manifest.high.boneCount!==manifest.low.boneCount)throw new Error('High and low bodies must share the same rig contract');
}
export default {
  root,base:'./',publicDir:false,
  resolve:{alias:[
    ...[['render','ghost-body-render'],['import','ghost-body-import'],['actor','ghost-actor'],['pose','ghost-pose']].map(([name,file])=>({find:`@ghost-r5/${name}`,replacement:resolve(renderer,`src/${file}.js`)})),
    {find:/^playcanvas$/,replacement:require.resolve('playcanvas/build/playcanvas/src/index.js')}
  ]},
  define:{__GHOST_R5_ASSETS__:JSON.stringify(high&&low?manifest:null),__GHOST_R5_RENDERER_REVISION__:JSON.stringify(revision)},
  plugins:[{name:'r5-exact-supplied-meshes-and-original-concepts',buildStart(){
    for(const file of files)this.emitFile({type:'asset',...file});
    for(const mode of ['flow','boxing'])this.emitFile({type:'asset',fileName:`references/b-contour-${mode}.png`,source:readFileSync(resolve(root,`design/ghosts/concepts/round3/b-contour-${mode}.png`))});
  }}],
  build:{outDir:resolve(process.env.AEROBEAT_R5_OUT??resolve(root,'dist-ghosts-r5')),emptyOutDir:true,target:'es2022',assetsInlineLimit:0,rollupOptions:{input:resolve(root,'ghosts-r5.html')}}
};
