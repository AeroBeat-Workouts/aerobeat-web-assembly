// SOURCE PREPARATION ONLY. Separate explicit parent C006 GO required before execution.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {createRequire}=require('node:module');
const root=process.argv[2],start=Date.parse(process.env.AEROBEAT_COMPUTE_START_AT??''),stop=Date.parse(process.env.AEROBEAT_COMPUTE_STOP_AT??'');
if(root!=='/home/derrick/aerobeat-r7-reference-runtime-fit-006'||process.env.AEROBEAT_SPARK_CLAIM_ID!=='f54952b6c61c43f79c91ed2b1958f83a'||!Number.isFinite(start)||!Number.isFinite(stop)||start<Date.parse('2026-12-09T08:00:00-05:00')||Date.now()<start||Date.now()+180000>=stop||stop>Date.parse('2026-12-09T23:00:00-05:00'))throw Error('Assigned fresh C006 root/standing claim and valid authorized window required');
const requirePw=createRequire('/home/derrick/aerobeat-menu-int/aerobeat-web-assembly-release-candidate/package.json');
const {chromium}=requirePw('playwright');
fs.mkdirSync(path.join(root,'tmp'),{recursive:true});process.env.TMPDIR=path.join(root,'tmp');process.env.DBUS_SESSION_BUS_ADDRESS='disabled';
let server,http;
(async()=>{
 try{
  http=cp.spawn('python3',['-m','http.server','37781','--bind','127.0.0.1','--directory',root+'/review'],{stdio:['ignore',fs.openSync(root+'/http.log','w'),fs.openSync(root+'/http-errors.log','w')]});
  server=await chromium.launchServer({host:'127.0.0.1',port:37782,headless:true,executablePath:'/home/derrick/aerobeat-menu-int/.cache/ms-playwright/chromium-1234/chrome-linux/chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture=/home/derrick/aerobeat-menu-int/qa-flat40-4672642e/whole-640x360.y4m'],env:{...process.env,DBUS_SESSION_BUS_ADDRESS:'disabled'}});
  const browserPid=server.process().pid,mine=fs.readFileSync('/proc/self/cgroup','utf8'),group=mine.trim().split(':').at(-1),cg='/sys/fs/cgroup'+group;
  const memoryMax=fs.readFileSync(cg+'/memory.max','utf8').trim(),swapMax=fs.readFileSync(cg+'/memory.swap.max','utf8').trim(),kernelCpuset=fs.readFileSync(cg+'/cpuset.cpus.effective','utf8').trim();
  if(!group.endsWith('/aerobeat-r7-reference-fit-006.service')||memoryMax!=='8589934592'||swapMax!=='0'||kernelCpuset!=='0-7')throw Error('Exact own full memory/swap/kernel cpuset cgroup missing; no context');
  function owned(){
   const table=cp.execFileSync('ps',['-e','-o','pid=,ppid='],{encoding:'utf8'}).trim().split('\n').map(s=>s.trim().split(/\s+/).map(Number));
   const ids=new Set(fs.readFileSync(cg+'/cgroup.procs','utf8').trim().split(/\s+/).map(Number));ids.add(process.pid);ids.add(browserPid);
   let changed=true;while(changed){changed=false;for(const [pid,ppid]of table)if(ids.has(ppid)&&!ids.has(pid)){ids.add(pid);changed=true;}}
   return [...ids].filter(pid=>fs.existsSync('/proc/'+pid));
  }
  function proof(){return owned().map(pid=>{
   const actual=fs.readFileSync(`/proc/${pid}/cgroup`,'utf8');if(actual!==mine)throw Error('Owned descendant escaped full memory cgroup');
   const tasks=fs.readdirSync(`/proc/${pid}/task`).flatMap(tid=>{const dir=`/proc/${pid}/task/${tid}`;try{const status=fs.readFileSync(dir+'/status','utf8');return[{tid:Number(tid),mask:status.match(/^Cpus_allowed_list:\s*(.*)$/m)?.[1]}];}catch(error){if(error.code==='ENOENT'&&!fs.existsSync(dir))return[];throw error;}});
   return{pid,cgroup:actual,tasks,argv:fs.readFileSync(`/proc/${pid}/cmdline`,'utf8').split('\0').filter(Boolean)};
  });}
  let processes;
  for(let pass=0;pass<2;pass++){
   for(const pid of owned()){try{cp.execFileSync('taskset',['-a','-cp','0-7',String(pid)],{encoding:'utf8',env:{...process.env,LC_ALL:'C'}});}catch(error){if(fs.existsSync('/proc/'+pid))throw error;}}
   processes=proof();if(processes.every(p=>p.tasks.every(t=>t.mask==='0-7')))break;
  }
  if(!processes.every(p=>p.tasks.every(t=>t.mask==='0-7')))throw Error('Actual owned thread masks exceed0–7; no context');
  const nativeUnitProperties=cp.execFileSync('systemctl',['--user','show','aerobeat-r7-reference-fit-006.service','-p','InvocationID','-p','RuntimeMaxUSec','-p','TimeoutStopUSec','-p','KillMode','-p','AllowedCPUs','-p','CPUAffinity','-p','MemoryMax','-p','MemorySwapMax'],{encoding:'utf8'});
  const metadata={softwareOnly:true,physicalQuestProof:false,hardwareGpuProof:false,recordedAt:new Date().toISOString(),node:process.version,playwright:requirePw('playwright/package.json').version,browserPid,httpPid:http.pid,unit:'aerobeat-r7-reference-fit-006.service',mine,memoryMax,swapMax,kernelCpuset,nativeUnitProperties,processes};
  fs.writeFileSync(root+'/containment-before-context.json',JSON.stringify(metadata,null,2)+'\n');
  fs.writeFileSync(root+'/browser-endpoint.txt',server.wsEndpoint()+'\n');
  console.log('READY: own cgroup, C kernel cpuset and every actual startup thread0–7 verified; software-only.');
  await new Promise(resolve=>{const timer=setTimeout(resolve,Math.max(1,stop-Date.now()-10000));const done=()=>{clearTimeout(timer);resolve();};process.once('SIGTERM',done);process.once('SIGINT',done);});
  fs.writeFileSync(root+'/containment-after-context.json',JSON.stringify({...metadata,recordedAt:new Date().toISOString(),processes:proof()},null,2)+'\n');
 }finally{await server?.close();http?.kill('SIGTERM');}
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
