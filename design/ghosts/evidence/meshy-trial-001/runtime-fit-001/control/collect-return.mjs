// Meshy fresh scope only. Reconcile ALL startup/live/final observed PIDs/TIDs and GPU return.
import fs from 'node:fs';import cp from 'node:child_process';import path from 'node:path';
const root=process.argv[2];if(!root||!root.endsWith('meshy-trial-001/runtime-fit-001/control'))throw Error('Fresh Meshy control directory required');
const files=fs.readdirSync(root);
const load=n=>JSON.parse(fs.readFileSync(path.join(root,n),'utf8'));
const browser=files.filter(n=>/^actual-during-.*\.json$/.test(n)||/^containment-(before|after)-context\.json$/.test(n)).map(load);
const driver=files.filter(n=>/^driver-.*\.json$/.test(n)).map(load);
function code(rows,unit){const processes=rows.flatMap(s=>s.processes??[]),pids=[...new Set(processes.map(p=>p.pid))],tids=[...new Set(processes.flatMap(p=>p.tasks.map(t=>t.tid)))];return `import pathlib,json,socket,subprocess,time,os
unit=${JSON.stringify(unit)}
pids=${JSON.stringify(pids)}
tids=${JSON.stringify(tids)}
group='/user.slice/user-1000.slice/user@1000.service/app.slice/'+unit
scope=pathlib.Path('/sys/fs/cgroup'+group)
remaining=[]
for p in pathlib.Path('/proc').iterdir():
 if not p.name.isdigit():continue
 try:
  if (p/'cgroup').read_text().strip()=='0::'+group:remaining.append(int(p.name))
 except (FileNotFoundError,ProcessLookupError,PermissionError):pass
ports={}
for port in [37891,37892]:
 s=socket.socket();s.settimeout(.2);ports[str(port)]=s.connect_ex(('127.0.0.1',port));s.close()
u=subprocess.run(['systemctl','--user','show',unit,'-p','LoadState','-p','ActiveState','-p','SubState','-p','MainPID','-p','ControlGroup','-p','Result','-p','MemoryPeak','-p','MemorySwapPeak'],text=True,capture_output=True)
gpu=subprocess.run(['nvidia-smi','--query-compute-apps=pid,process_name','--format=csv,noheader'],text=True,capture_output=True) if os.path.exists('/usr/bin/nvidia-smi') else None
print(json.dumps({'host':socket.gethostname(),'at':time.time(),'observedOwnedPids':pids,'presentOwnedPids':[p for p in pids if pathlib.Path('/proc/'+str(p)).exists()],'observedOwnedTidCount':len(tids),'presentOwnedTids':[t for t in tids if pathlib.Path('/proc/'+str(t)).exists()],'scopePresent':scope.exists(),'remainingScopePids':remaining,'ports':ports,'unitProperties':u.stdout,'unitQueryExit':u.returncode,'allObservedThreadsCpu0to7':${processes.every(p=>p.tasks.every(t=>t.mask==='0-7'))?'True':'False'},'threadSamples':${JSON.stringify(rows.map(s=>(s.processes??[]).reduce((n,p)=>n+p.tasks.length,0)))},'gpuProcesses':gpu.stdout if gpu else None,'gpuQueryExit':gpu.returncode if gpu else None}))`;
}
const remote=JSON.parse(cp.execFileSync('ssh',['-o','BatchMode=yes','dgx-spark-d','taskset -c 0-7 python3 -'],{input:code(browser,'meshy-runtime-fit-001.service'),encoding:'utf8'}));
const local=JSON.parse(cp.execFileSync('python3',['-'],{input:code(driver,'meshy-runtime-fit-001-driver.service'),encoding:'utf8'}));
const returned=row=>!row.presentOwnedPids.length&&!row.presentOwnedTids.length&&!row.remainingScopePids.length&&!row.scopePresent&&Object.values(row.ports).every(v=>v!==0)&&!/ActiveState=active|MainPID=[1-9]/.test(row.unitProperties);
const result={physicalReturn:browser.length>0&&driver.length>0&&returned(remote)&&returned(local)&&remote.gpuQueryExit===0&&!remote.gpuProcesses.trim(),remote,local,softwareOnly:true,hardwareGpuProof:false,physicalQuestProof:false};
fs.writeFileSync(path.join(root,'physical-return.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));if(!result.physicalReturn)process.exitCode=1;
