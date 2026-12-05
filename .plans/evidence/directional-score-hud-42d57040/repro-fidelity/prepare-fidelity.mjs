// Prepare copies only. Original approved reference, composer and native driver remain untouched.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const [nativeSource,localRun,remoteRoot]=process.argv.slice(2);
if(!nativeSource||!localRun||!/^\/home\/derrick\/aerobeat-engine-signs-71-[A-Za-z0-9-]+$/.test(remoteRoot??''))throw Error('Expected final native source, unique local run and exact owned remote root');
const root='/home/derrick/.dsh/projects/aerobeat/.mixed-direction-plan';
const native=await readFile(nativeSource,'utf8');
const statuses=[...native.matchAll(/report\.status='([^']*pass)'/g)].map(match=>match[1]);
if(statuses.length!==1||statuses[0]!=='client-import-native-five-cue-lifecycle-pass')throw Error('Inspect final native driver success status before adapting composer: '+JSON.stringify(statuses));
const pw="'/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/node_modules/playwright/index.mjs'";
const sparkPw="'/home/derrick/aerobeat-menu-layouts-round4/aerobeat-web-assembly-release-candidate/node_modules/playwright/index.mjs'";
const launch="await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})";
function replaceOnce(text,from,to){if(text.split(from).length!==2)throw Error('Fidelity adapter location changed: '+from);return text.replace(from,to);}
let reference=await readFile(`${root}/.tmp/engine-reference-v6.mjs`,'utf8');
reference=replaceOnce(reference,pw,sparkPw);
reference=replaceOnce(reference,launch,'await chromium.connect(process.env.BROWSER_WS)');
reference=replaceOnce(reference,"const root='/home/derrick/.dsh/projects/aerobeat/.mixed-direction-plan',out=`${root}/.tmp/engine-v6-reference`;",`const root='${remoteRoot}',out=\`\${root}/reference\`;`);
reference=replaceOnce(reference,'`${root}/.plans/mockups/transition-cue-v6.html`','`${root}/transition-cue-v6.html`');
// Keep the original approved-HTML SHA assertion and every capture/comparison unchanged.
let finalizer=await readFile(`${root}/.tmp/finalize-engine-fidelity.mjs`,'utf8');
finalizer=replaceOnce(finalizer,pw,sparkPw);
finalizer=replaceOnce(finalizer,launch,'await chromium.connect(process.env.BROWSER_WS)');
finalizer=replaceOnce(finalizer,"const root='/home/derrick/.dsh/projects/aerobeat/.mixed-direction-plan';",`const root='${remoteRoot}';`);
finalizer=replaceOnce(finalizer,'const actual=`${root}/.tmp/engine-review-060eb93c-tokens`,reference=`${root}/.tmp/engine-v6-reference`,out=`${root}/.ui-fidelity/evidence/engine-v6-native-060eb93c`;','const actual=`${root}/native`,reference=`${root}/reference`,out=`${root}/fidelity`;');
finalizer=replaceOnce(finalizer,"assert.equal(native.status,'native-five-cue-lifecycle-pass');",`assert.equal(native.status,'${statuses[0]}');`);
finalizer=replaceOnce(finalizer,"host:'pico'","host:'spark-d'");
// Report wording/reproduction only: do not alter the existing 40-PNG, token, metric or residual scheme.
finalizer=replaceOnce(finalizer,'The unchanged genuine Burn The House Down Easy package was imported through the normal private bootstrap.','The browser imported genuine BeatSaver15e09Easy using the normal external metadata/archive journey; only the approved manual schema3 transition sidecar ships with the review. No hosted song package was used.');
finalizer=replaceOnce(finalizer,'Both the reference and actual golden captures ran on Pico.','Both the fresh approved V6 reference captures and actual native captures ran on Spark-D inside the same controlled CPU8–15,8GiB/8core unit.');
finalizer=replaceOnce(finalizer,'Browser fallback font is shared by reference/native on Pico. Spark is a separate real-build functional/visual run, not compared across hosts as a new golden.','Browser fallback font is shared by fresh reference/native on Spark-D in this run. No old Pico reference or cross-host pixel-pass claim is used.');
finalizer=replaceOnce(finalizer,'.tmp/engine-review-7670.mjs 060eb93c-tokens','driver.mjs spark-client-import-71');
finalizer=replaceOnce(finalizer,'.tmp/engine-reference-v6.mjs .tmp/engine-review-060eb93c-tokens','reference-driver.mjs native');
finalizer=replaceOnce(finalizer,'.tmp/finalize-engine-fidelity.mjs','finalizer-driver.mjs');
finalizer=replaceOnce(finalizer,'Art, HUD, size, depth and camera were not changed.','Art, HUD appearance and identity physical pose/size, sign depth and camera stay unchanged. This candidate corrects only the existing HUD lane parent and coordinate mapping at nonzero headings.');
await writeFile(join(resolve(localRun),'reference-driver.mjs'),reference);
await writeFile(join(resolve(localRun),'finalizer-driver.mjs'),finalizer);
console.log('Adapted fidelity PW/connect, exact run paths, actual native success status and Spark-D report wording; build remains native.build. Original V6 SHA, captures, comparisons and artifacts retained.');
