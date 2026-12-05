// Proven serve-spark.mjs static helper, adapted only to this frozen dist root.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,join,normalize,resolve} from 'node:path';
const root=resolve('dist');
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.css':'text/css','.woff2':'font/woff2','.otf':'font/otf','.wasm':'application/wasm','.ogg':'audio/ogg','.egg':'audio/ogg','.mp3':'audio/mpeg','.aeropkg':'application/octet-stream'};
const server=createServer(async(req,res)=>{try{const p=normalize(decodeURIComponent(new URL(req.url,'http://x').pathname)),f=join(root,p.endsWith('/')?p+'index.html':p);if(!f.startsWith(root+'/')){res.writeHead(403);res.end();return;}const body=await readFile(f);res.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream','cache-control':'no-store'});res.end(body);}catch{res.writeHead(404);res.end();}});
server.listen(14968,'127.0.0.1',()=>console.log('http://127.0.0.1:14968/'));
for(const s of ['SIGTERM','SIGINT'])process.on(s,()=>server.close(()=>process.exit(0)));
