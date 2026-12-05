// Invoke ONLY after parent supplies its final driver + GO. Never edits parent file.
import {readFile,writeFile} from 'node:fs/promises';
const [source,output,remoteRoot]=process.argv.slice(2);
if(!source||!output||!/^\/home\/derrick\/aerobeat-engine-signs-71-[A-Za-z0-9-]+$/.test(remoteRoot??''))throw Error('Expected final driver, own output and exact own remote run root');
let text=await readFile(source,'utf8');
function replaceOnce(from,to){if(text.split(from).length!==2)throw Error('Final driver changed; inspect ONLY allowed adapter location: '+from);text=text.replace(from,to);}
replaceOnce("'/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/node_modules/playwright/index.mjs'","'/home/derrick/aerobeat-menu-layouts-round4/aerobeat-web-assembly-release-candidate/node_modules/playwright/index.mjs'");
replaceOnce('const out=`/home/derrick/.dsh/projects/aerobeat/.mixed-direction-plan/.tmp/engine-review-${tag}`;',`const out=process.env.ENGINE_REVIEW_OUT??'${remoteRoot}/native';`);
replaceOnce("browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});","browser=await chromium.connect(process.env.BROWSER_WS);");
replaceOnce("'/home/derrick/.dsh/projects/aerobeat/aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js'","process.env.ENGINE_REVIEW_IWER");
replaceOnce("'http://127.0.0.1:4187/'","process.env.ENGINE_REVIEW_URL");
await writeFile(output,text);
console.log('Adapted ONLY PW import, output, browserWS, IWER and static URL. All normal Start/transport/assertion code retained.');
