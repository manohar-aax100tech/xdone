import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
if(existsSync('.env.local'))loadEnvFile('.env.local');
const [command='all',...args]=process.argv.slice(2);
const flag=(name,fallback)=>{const i=args.indexOf(`--${name}`);return i>=0?args[i+1]:fallback};
const has=name=>args.includes(`--${name}`);
const base=flag('base-url',process.env.BENCHMARK_API_BASE_URL||'http://localhost:3000');
const url=new URL(base);
const local=['localhost','127.0.0.1','::1'].includes(url.hostname);
if(local&&url.protocol!=='http:')throw Error('Local CLI URL must use HTTP');
if(!local&&(url.protocol!=='https:'||process.env.BENCHMARK_PUBLIC_ENABLED!=='true'))throw Error('Remote CLI requires HTTPS and BENCHMARK_PUBLIC_ENABLED=true');
const user=process.env.BENCHMARK_ACCESS_USER,password=process.env.BENCHMARK_ACCESS_PASSWORD;
if(process.env.BENCHMARK_PUBLIC_ENABLED==='true'&&(!user||!password||password.length<32))throw Error('Configure BENCHMARK_ACCESS_USER and a password of at least 32 characters');
const count=Number(flag('requests','10')),concurrency=Number(flag('concurrency',command==='concurrent'?'10':'1')),dataset=Number(flag('dataset','100')),timeout=Number(flag('timeout','15000')),warmups=Number(flag('warmups','3'));
const read=['read_one','read_10','read_100','read_1000','filtered','sorted','search','count'];
const write=['insert_one','update_one','delete_one','bulk_10','bulk_100','bulk_1000'];
const operations=flag('operation','')?[flag('operation','')]:command==='read'?read:command==='write'?write:command==='concurrent'?['read_100']:command==='all'?[...read,...write]:[];
if(!Number.isInteger(count)||count<1||count>5000||!Number.isInteger(concurrency)||concurrency<1||concurrency>100||!Number.isInteger(dataset)||![100,1000,10000,100000,1000000].includes(dataset)||!Number.isInteger(timeout)||timeout<1000||timeout>120000||!Number.isInteger(warmups)||warmups<0||warmups>20)throw Error('Invalid benchmark settings');
if(dataset===1000000&&(!has('confirm-million')||process.env.BENCHMARK_ALLOW_LARGE!=='true'))throw Error('One million records requires --confirm-million and BENCHMARK_ALLOW_LARGE=true');
if((dataset>=10000||count>=500||concurrency>=25||operations.includes('bulk_1000'))&&!has('confirm-heavy')&&!['seed','cleanup'].includes(command))throw Error('Heavy test requires --confirm-heavy');
if(operations.some(x=>![...read,...write].includes(x)))throw Error('Unknown operation');
async function request(payload){const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout),start=performance.now();try{const response=await fetch(new URL('/api/benchmark',url),{method:'POST',headers:{'Content-Type':'application/json',...(user&&password?{Authorization:`Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`}:{})},body:JSON.stringify(payload),signal:ctrl.signal,cache:'no-store'});const raw=await response.text(),value=JSON.parse(raw);return {ok:response.ok&&!value.error,clientMs:performance.now()-start,timing:value.timing,bytes:Buffer.byteLength(raw),error:value.error?.message,timeout:false,data:value.data}}catch(e){return {ok:false,clientMs:performance.now()-start,timing:null,bytes:0,error:String(e),timeout:ctrl.signal.aborted}}finally{clearTimeout(timer)}}
async function post(payload){const r=await request(payload);if(!r.ok)throw Error(r.error||'Request failed');return r.data}
const pct=(s,p)=>{const i=(s.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);return s[lo]+(s[hi]-s[lo])*(i-lo)};
function stats(values){if(!values.length)return null;const s=[...values].sort((a,b)=>a-b),avg=values.reduce((a,b)=>a+b,0)/s.length;return {min:s[0],avg,max:s.at(-1),p50:pct(s,.5),p90:pct(s,.9),p95:pct(s,.95),p99:pct(s,.99),stddev:Math.sqrt(values.reduce((a,b)=>a+(b-avg)**2,0)/s.length)}}
const runId=flag('run-id',randomUUID());
if(command==='cleanup'&&!flag('run-id',''))throw Error('Cleanup requires --run-id UUID');
if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(runId))throw Error('Invalid run ID');
async function seed(n){const ids=[];for(let i=0;i<n;i+=1000){const r=await post({action:'seed',runId,count:Math.min(1000,n-i),confirmHeavy:true});ids.push(...r.ids);if(i%10000===0)process.stderr.write(`Seeded ${Math.min(i+1000,n)}/${n}\n`)}return ids}
async function execute(operation){const fixtureCount=Math.max(dataset,operation==='delete_one'?count+warmups:0);let ids=[];try{ids=await seed(fixtureCount);for(let i=0;i<warmups;i++)await request({action:'sample',runId,operation,fixtureId:ids[operation==='delete_one'?i:0]});const results=[];let next=0;const start=performance.now();await Promise.all(Array.from({length:Math.min(concurrency,count)},async()=>{while(next<count){const index=next++;results.push(await request({action:'sample',runId,operation,fixtureId:ids[operation==='delete_one'?index+warmups:0]}))}}));const totalMs=performance.now()-start,ok=results.filter(x=>x.ok);return {operation,dataset,count,concurrency,totalMs,throughputRps:results.length/(totalMs/1000),success:ok.length,failed:results.length-ok.length,timeouts:results.filter(x=>x.timeout).length,errorPct:100*(results.length-ok.length)/results.length,responseBytes:results.reduce((a,b)=>a+b.bytes,0),smallSample:results.length<100,client:stats(ok.map(x=>x.clientMs)),supabase:stats(ok.map(x=>x.timing.supabaseMs)),handler:stats(ok.map(x=>x.timing.handlerMs)),errors:results.filter(x=>!x.ok).slice(0,10).map(x=>x.error)}}finally{await post({action:'cleanup',runId})}}
try{if(command==='seed'){console.log(JSON.stringify({runId,seeded:(await seed(dataset)).length},null,2))}else if(command==='cleanup'){console.log(JSON.stringify({runId,...await post({action:'cleanup',runId})},null,2))}else if(operations.length){const results=[];for(const op of operations){const result=await execute(op);results.push(result);console.log(JSON.stringify(result,null,2))}if(has('json')){const fs=await import('node:fs/promises');await fs.writeFile(flag('json','results.json'),JSON.stringify(results,null,2))}}else throw Error('Unknown command')}catch(e){console.error(e);process.exitCode=1}
