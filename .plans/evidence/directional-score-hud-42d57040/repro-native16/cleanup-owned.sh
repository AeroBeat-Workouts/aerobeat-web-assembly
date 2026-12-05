#!/usr/bin/env bash
# Remote cleanup of this exact owned run only. Never touches/relinquishes C4 claim.
set -euo pipefail
cd "$1"; UNIT=$2; NODE=/home/derrick/aerobeat-menu-layouts-round4/node/bin/node
[[ "$PWD" == /home/derrick/aerobeat-engine-signs-71-* && "$UNIT" == "${PWD##*/}" ]]
# Inspect original owned state before stopping anything.
systemctl --user show "$UNIT.service" "$UNIT-stop.timer" "$UNIT-stop.service" -p Id -p ActiveState -p SubState -p ControlGroup -p MainPID > cleanup-inspect.log 2>&1 || true
systemctl --user stop "$UNIT.service" "$UNIT-stop.timer" "$UNIT-stop.service" >> cleanup-inspect.log 2>&1 || true
systemctl --user reset-failed "$UNIT.service" "$UNIT-stop.service" >> cleanup-inspect.log 2>&1 || true
"$NODE" --input-type=module > cleanup-proof.json <<'NODE'
import {readFileSync,existsSync,readdirSync,unlinkSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const stateSource=existsSync('ready.json')?'ready.json':existsSync('launch-state.json')?'launch-state.json':null;
const ready=stateSource?JSON.parse(readFileSync(stateSource,'utf8')):null;
const ids=new Set((existsSync('owned-observed-ids.txt')?readFileSync('owned-observed-ids.txt','utf8'):'').split(/\s+/).filter(Boolean));
for(const id of [ready?.launcherPid,ready?.browserPid])if(Number.isInteger(id)&&id>0)ids.add(String(id));
for(const f of readdirSync('.').filter(f=>/^owned-.*\.pid$/.test(f)))ids.add(readFileSync(f,'utf8').trim());
const remaining=[...ids].filter(id=>/^\d+$/.test(id)&&existsSync('/proc/'+id));
if(remaining.length)throw Error('Recorded owned PIDs/TIDs still exist (do not kill foreign/reused IDs): '+remaining.join(','));
const inspect=readFileSync('cleanup-inspect.log','utf8'),group=ready?.affinity.group??inspect.match(/^ControlGroup=(.+)$/m)?.[1];
if(group&&existsSync('/sys/fs/cgroup'+group))throw Error('Owned cgroup remains: '+group);
if(ready?.profile&&existsSync(ready.profile)){if(!ready.profile.startsWith('/tmp/playwright_chromiumdev_profile-'))throw Error('Unexpected own browser profile path');rmSync(ready.profile,{recursive:true});}
if(ready?.profile&&existsSync(ready.profile))throw Error('Own profile remains');
for(const f of readdirSync('.').filter(f=>/^owned-.*\.pid$/.test(f)))unlinkSync(f);
const listeners=execFileSync('ss',['-H','-ltn','( sport = :14967 or sport = :14968 )'],{encoding:'utf8'}).trim();
if(listeners)throw Error('Own reserved listeners remain; inspect, never kill foreign owners: '+listeners);
console.log(JSON.stringify({recordedIds:[...ids],remaining,stateSource,profile:ready?.profile??null,profileGone:ready?.profile?!existsSync(ready.profile):null,group:group??null,cgroupGone:!group||!existsSync('/sys/fs/cgroup'+group),pidFiles:readdirSync('.').filter(f=>/^owned-.*\.pid$/.test(f)),listeners,standingClaimReleased:false},null,2));
NODE
