// Adapted from proven round3 launcher. Only this run's processes are owned.
import {chromium} from '/home/derrick/aerobeat-menu-layouts-round4/aerobeat-web-assembly-release-candidate/node_modules/playwright/index.mjs';
import {writeFileSync,readFileSync,unlinkSync} from 'node:fs';
import {pinOwned} from './pin-owned.mjs';
const stopAt=Number(process.env.SIGNS_STOP_EPOCH)*1000;
if(!Number.isFinite(stopAt)||Date.now()>=stopAt)throw Error('Missing/expired relative run deadline');
pinOwned([process.pid]);
let stopping=false,affinity;
const server=await chromium.launchServer({executablePath:'/home/derrick/aerobeat-menu-layouts-round4/.cache/ms-playwright/chromium-1234/chrome-linux/chrome',host:'127.0.0.1',port:14967,wsPath:process.env.SIGNS_UNIT,headless:true,args:['--disable-gpu','--use-angle=swiftshader','--enable-unsafe-swiftshader','--renderer-process-limit=2','--disable-dev-shm-usage']});
const browserPid=server.process().pid;
async function stop(code=0){if(stopping)return;stopping=true;clearInterval(affinity);await server.close();for(const f of ['owned-launcher.pid','owned-browser.pid'])try{unlinkSync(f);}catch{}console.log('OWNED_SIGNS_BROWSER_CLOSED');process.exit(code);}
function verify(){return pinOwned([browserPid,process.pid]);}
for(const s of ['SIGTERM','SIGINT','SIGHUP'])process.on(s,()=>void stop());
server.on('close',()=>{if(!stopping)process.exit(1);});
try{
 writeFileSync('owned-launcher.pid',`${process.pid}\n`);writeFileSync('owned-browser.pid',`${browserPid}\n`);
 const group=readFileSync('/proc/self/cgroup','utf8').match(/^0::(.+)$/m)?.[1];
 const profile=server.process().spawnargs.find(a=>a.startsWith('--user-data-dir='))?.slice(16)??null;
 // Startup identity ONLY, before reconciliation/verify. This is deliberately NOT ready.
 writeFileSync('launch-state.json',JSON.stringify({launcherPid:process.pid,browserPid,profile,affinity:{group}},null,2));
 if(!profile?.startsWith('/tmp/playwright_chromiumdev_profile-'))throw Error('Unexpected own browser profile path');
 // Proven reconciliation for ONLY our actual spawned Chromium main, never foreign PIDs.
 if(readFileSync(`/proc/${browserPid}/cgroup`,'utf8').trim()!==`0::${group}`)writeFileSync(`/sys/fs/cgroup${group}/cgroup.procs`,`${browserPid}\n`);
 const proof=verify();
 const ready={launcherPid:process.pid,browserPid,endpoint:server.wsEndpoint(),profile,affinity:proof};
 writeFileSync('ready.json',JSON.stringify(ready,null,2));console.log(JSON.stringify(ready));
 affinity=setInterval(()=>{try{writeFileSync('affinity-latest.json',JSON.stringify(verify(),null,2));}catch(e){console.error(e);writeFileSync('affinity-failure.txt',String(e));void stop(1);}},1000);
 setTimeout(()=>void stop(),Math.max(0,stopAt-Date.now()));
}catch(error){console.error(error);await stop(1);}
