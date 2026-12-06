// Private diagnostic only; no normal integration/player entry or source-pin mutation.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('./',import.meta.url));
const renderer=resolve(process.env.AEROBEAT_FIT_RENDERER_ROOT??resolve(root,'../.ghosts-renderer'));
const require=createRequire(resolve(renderer,'package.json'));
export default { base:'./',publicDir:false,resolve:{alias:[
 {find:'@ghost-fit/body',replacement:resolve(renderer,'src/ghost-body.js')},
 {find:'@ghost-fit/actor',replacement:resolve(renderer,'src/ghost-actor.js')},
 {find:'@ghost-fit/pose',replacement:resolve(renderer,'src/ghost-pose.js')},
 {find:'@ghost-fit/render',replacement:resolve(renderer,'src/ghost-body-render.js')},
 {find:'@ghost-fit/import',replacement:resolve(renderer,'src/ghost-body-import.js')},
 {find:/^playcanvas$/,replacement:require.resolve('playcanvas/build/playcanvas/src/index.js')}
]},plugins:[{name:'unchanged-fit-reference-pngs',buildStart(){for(const mode of ['flow','boxing'])this.emitFile({type:'asset',fileName:`references/b-contour-${mode}.png`,source:readFileSync(resolve(root,`design/ghosts/concepts/round3/b-contour-${mode}.png`))});}}],build:{outDir:'dist-ghosts-fit',emptyOutDir:true,target:'es2022',rollupOptions:{input:resolve(root,'ghosts-fit.html')}}};
