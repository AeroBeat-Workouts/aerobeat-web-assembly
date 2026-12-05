// --import preload: same driver PID, immediately before its unchanged UI assertions.
import {readFileSync,writeFileSync} from 'node:fs';
import {pinOwned} from './pin-owned.mjs';
const ready=JSON.parse(readFileSync('ready.json','utf8'));
writeFileSync('owned-driver.pid',`${process.pid}\n`);
const proof=pinOwned([process.pid,ready.browserPid,ready.launcherPid,Number(readFileSync('owned-static.pid','utf8'))]);
if(proof.group!==ready.affinity.group)throw Error('Actual driver/launcher/browser units differ');
writeFileSync('pre-context-proof.json',JSON.stringify({...proof,driverPid:process.pid,launcherPid:ready.launcherPid,browserPid:ready.browserPid,profile:ready.profile},null,2));
