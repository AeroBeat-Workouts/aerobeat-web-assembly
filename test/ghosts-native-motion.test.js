import test from 'node:test';
import assert from 'node:assert/strict';
import {isExpectedGhostMovieDecodeAbort} from '../scripts/ghosts-canvas-motion.mjs';
const movie={canvasOnly:true,naturalNormalPlay:true,bytes:2000,width:1440,height:1200,validationBlobUrl:'blob:http://review.test/exact-owned-decoder'};
const event={type:'requestfailed',resourceType:'media',reason:'net::ERR_ABORTED',url:movie.validationBlobUrl};
test('only successful owned movie decoder abort is an expected test event',()=>{assert.equal(isExpectedGhostMovieDecodeAbort(event,movie),true);});
test('unrelated, corrupt and non-media failures remain fatal',()=>{
 for(const e of [{...event,url:'blob:http://review.test/other'},{...event,resourceType:'script'},{...event,reason:'net::ERR_FAILED'},{...event,type:'resource'}])assert.equal(isExpectedGhostMovieDecodeAbort(e,movie),false);
 for(const m of [undefined,{...movie,width:0},{...movie,bytes:1},{...movie,canvasOnly:false},{...movie,validationBlobUrl:undefined}])assert.equal(isExpectedGhostMovieDecodeAbort(event,m),false);
});
