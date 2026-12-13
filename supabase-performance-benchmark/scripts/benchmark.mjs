import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { loadEnvFile } from 'node:process';
if(existsSync('.env.local'))loadEnvFile('.env.local');
else if(existsSync('.env'))loadEnvFile('.env');

const [command='read',...args]=process.argv.slice(2);
const flag=(name,fallback)=>{const i=args.indexOf(`--${name}`);return i>=0?args[i+1]:fallback};
const has=name=>args.includes(`--${name}`);
const number=(name,fallback)=>Number(flag(name,String(fallback)));
const base=new URL(flag('api-url',flag('base-url',process.env.BENCHMARK_API_BASE_URL||'http://localhost:3000')));
const local=['localhost','127.0.0.1','::1'].includes(base.hostname);
if(local&&base.protocol!=='http:')throw Error('Local API URL must use HTTP');
if(!local&&(base.protocol!=='https:'||process.env.BENCHMARK_PUBLIC_ENABLED!=='true'))throw Error('Remote API requires HTTPS and BENCHMARK_PUBLIC_ENABLED=true');
const user=process.env.BENCHMARK_ACCESS_USER,password=process.env.BENCHMARK_ACCESS_PASSWORD;
if(process.env.BENCHMARK_PUBLIC_ENABLED==='true'&&(!user||!password||password.length<32))throw Error('Configure BENCHMARK_ACCESS_USER and a password of at least 32 characters');
const auth=user&&password?{Authorization:`Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`}:{},
 count=number('requests',command==='sustained'?10000:100),concurrency=number('concurrency',1),dataset=number('dataset',100),timeout=number('timeout',15000),warmups=number('warmups',3),
 repeats=number('repeats',1),cooldown=number('cooldown',0),duration=number('duration',0),rate=number('rate',0);
const read=['read_one','read_10','read_100','read_1000','filtered','sorted','search','count'];
const write=['insert_one','update_one','delete_one','bulk_10','bulk_100','bulk_1000'];
const operation=flag('operation',command==='write'?'insert_one':'read_one');
if(!['ping','supabase','health','read','write','concurrency','concurrent','sustained','compare','seed','cleanup','all'].includes(command))throw Error('Unknown command');
if(![...read,...write].includes(operation))throw Error('Unknown operation');
if(!Number.isInteger(count)||count<1||count>10000||!Number.isInteger(concurrency)||concurrency<1||concurrency>500||!Number.isInteger(dataset)||![100,1000,10000,100000,1000000].includes(dataset)||!Number.isInteger(timeout)||timeout<1000||timeout>120000||!Number.isInteger(warmups)||warmups<0||warmups>100||!Number.isInteger(repeats)||repeats<1||repeats>20||!Number.isInteger(cooldown)||cooldown<0||cooldown>600000||!Number.isInteger(duration)||duration<0||duration>3600||!Number.isFinite(rate)||rate<0||rate>10000)throw Error('Invalid benchmark settings');
if(dataset===1000000&&(!has('confirm-million')||process.env.BENCHMARK_ALLOW_LARGE!=='true'))throw Error('One million records requires --confirm-million and BENCHMARK_ALLOW_LARGE=true');
if(concurrency===500&&!has('confirm-500'))throw Error('Concurrency 500 requires --confirm-500');
if(has('ramp')&&!duration)throw Error('--ramp requires --duration seconds');
if((dataset>=10000||count>=1000||concurrency>=25||duration>=60||operation==='bulk_1000')&&!has('confirm-heavy')&&!['seed','cleanup'].includes(command))throw Error('Heavy test requires --confirm-heavy');
if(command==='cleanup'&&!flag('run-id',''))throw Error('Cleanup requires --run-id UUID');
if(['read','concurrency','concurrent','sustained','all'].includes(command)&&operation==='read_1000'&&dataset<1000)throw Error('read_1000 requires at least 1,000 seeded records');
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const stop=new AbortController();process.on('SIGINT',()=>stop.abort());
const pct=(s,p)=>{const i=(s.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);return s[lo]+(s[hi]-s[lo])*(i-lo)};
function stats(values){if(!values.length)return null;const s=[...values].sort((a,b)=>a-b),avg=values.reduce((a,b)=>a+b,0)/s.length;return {min:s[0],avg,max:s.at(-1),p50:pct(s,.5),p90:pct(s,.9),p95:pct(s,.95),p99:pct(s,.99),stddev:Math.sqrt(values.reduce((a,b)=>a+(b-avg)**2,0)/s.length)}}

async function request(path,payload,expected,scheduledAt=null){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout),start=performance.now();
 const scheduleMs=scheduledAt===null?null:Math.max(0,start-scheduledAt);
 let status=0,ttfbMs=null,downloadMs=null,parseMs=null,bytes=0,requestId=null;
 try{
  const response=await fetch(new URL(path,base),{method:payload?'POST':'GET',headers:{...auth,...(payload?{'Content-Type':'application/json'}:{})},body:payload?JSON.stringify(payload):undefined,signal:AbortSignal.any([controller.signal,stop.signal]),cache:'no-store'});
  status=response.status;requestId=response.headers.get('x-request-id');ttfbMs=performance.now()-start;
  const downloadStart=performance.now(),raw=await response.text();downloadMs=performance.now()-downloadStart;bytes=Buffer.byteLength(raw);
  const parseStart=performance.now(),value=JSON.parse(raw);parseMs=performance.now()-parseStart;
  const actual=Array.isArray(value.data)?value.data.length:value.data&&typeof value.data==='object'&&'recordsReturned' in value.data?value.data.recordsReturned:value.data!==null?1:0;
  const missing=expected!==null&&(actual!==expected||value.data===null);
  return {ok:response.ok&&!value.error&&!missing,status,clientMs:performance.now()-start,scheduleMs,ttfbMs,downloadMs,parseMs,bytes,requestId,timing:value.timing||null,meta:value.meta||null,error:value.error?.message||(missing?`Expected ${expected} records, got ${actual}`:null),timeout:false,actualRecords:actual};
 }catch(e){return {ok:false,status,clientMs:performance.now()-start,scheduleMs,ttfbMs,downloadMs,parseMs,bytes,requestId,timing:null,meta:null,error:String(e),timeout:controller.signal.aborted,actualRecords:null,cancelled:stop.signal.aborted}}
 finally{clearTimeout(timer)}
}
// Keep response data only for setup calls; measured samples retain timing and status.
async function setupRequest(payload){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);try{const response=await fetch(new URL('/api/benchmark',base),{method:'POST',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal,cache:'no-store'});const value=await response.json();if(!response.ok||value.error)throw Error(value.error?.message||`HTTP ${response.status}`);return value.data}finally{clearTimeout(timer)}}
async function seedFixtures(runId,n){const ids=[];for(let i=0;i<n;i+=1000){const data=await setupRequest({action:'seed',runId,count:Math.min(1000,n-i),confirmHeavy:true});ids.push(...data.ids);if(ids.length%10000===0)process.stderr.write(`Seeded ${ids.length}/${n}\n`)}return ids}
function expectedFor(op){return op==='read_one'?1:op==='read_10'?10:op==='read_100'?100:op==='read_1000'?1000:null}
function summarize(samples,totalMs,observedMaxInflight,settings){const ok=samples.filter(x=>x.ok), failed=samples.filter(x=>!x.ok);return {...settings,totalMs,throughputRps:samples.length/(totalMs/1000),configuredConcurrency:concurrency,observedMaxInflight,success:ok.length,failed:failed.length,timeouts:samples.filter(x=>x.timeout).length,errorPct:100*failed.length/samples.length,responseBytes:samples.reduce((a,b)=>a+b.bytes,0),schedule:stats(samples.map(x=>x.scheduleMs).filter(x=>x!==null)),allClient:stats(samples.map(x=>x.clientMs)),successfulClient:stats(ok.map(x=>x.clientMs)),ttfb:stats(ok.map(x=>x.ttfbMs).filter(x=>x!==null)),download:stats(ok.map(x=>x.downloadMs).filter(x=>x!==null)),parse:stats(ok.map(x=>x.parseMs).filter(x=>x!==null)),supabase:stats(ok.map(x=>x.timing?.supabaseMs).filter(x=>Number.isFinite(x))),handler:stats(ok.map(x=>x.timing?.handlerMs).filter(x=>Number.isFinite(x))),clientInit:stats(ok.map(x=>x.timing?.clientInitMs).filter(x=>Number.isFinite(x))),coldCount:samples.filter(x=>x.meta?.cold).length,errors:failed.slice(0,20).map(x=>({status:x.status,error:x.error,timeout:x.timeout,requestId:x.requestId})),dnsMs:null,tcpMs:null,tlsMs:null,postgresMs:null,notes:['DNS/TCP/TLS phases are not exposed by Node fetch in this runner.','Cold count is first invocation per observed function instance, not a deployment cold-start guarantee.']}}

async function run(kind,op,repeat){
 const runId=randomUUID(),fixtureCount=kind==='read'||kind==='write'?Math.max(dataset,op==='delete_one'?count+warmups:0):0;
 let ids=[];if(fixtureCount)ids=await seedFixtures(runId,fixtureCount);
 const path=kind==='ping'?'/api/diagnostics/ping':kind==='supabase'?'/api/diagnostics/supabase':kind==='health'?'/api/diagnostics/health':'/api/benchmark';
 const payload=index=>path==='/api/benchmark'?{action:'sample',runId,operation:op,fixtureId:ids[op==='delete_one'?index:0]}:null;
 const expected=path==='/api/benchmark'?expectedFor(op):null;
 try{
  for(let i=0;i<warmups;i++)await request(path,payload(i),expected);
  const samples=[],started=performance.now(),deadline=duration?started+duration*1000:Infinity;
  let next=0,inflight=0,observedMaxInflight=0;
  await Promise.all(Array.from({length:Math.min(concurrency,count)},async(_,workerId)=>{
   if(has('ramp'))await sleep(workerId*duration*1000/concurrency);
   while(true){const index=next++;if(index>=count||performance.now()>=deadline||stop.signal.aborted)break;
    if(rate){const target=started+index*1000/rate;const wait=target-performance.now();if(wait>0)await sleep(wait)}
    inflight++;observedMaxInflight=Math.max(observedMaxInflight,inflight);
    try{samples.push(await request(path,payload(index+warmups),expected,rate?started+index*1000/rate:started))}finally{inflight--}
   }
  }));
  const totalMs=performance.now()-started;
  return {runId,...summarize(samples,totalMs,observedMaxInflight,{kind,operation:kind==='read'||kind==='write'?op:null,dataset:fixtureCount||null,requested:count,completed:samples.length,repeat,baseUrl:base.origin,mode:has('ramp')?'ramp':rate?'fixed-rate':duration?'sustained':'burst',durationSeconds:duration||null,ratePerSecond:rate||null,at:new Date().toISOString()})};
 }finally{if(fixtureCount)await setupRequest({action:'cleanup',runId})}
}

try{
 if(command==='seed'){const runId=flag('run-id',randomUUID());if(!uuid.test(runId))throw Error('Invalid run ID');const ids=await seedFixtures(runId,dataset);console.log(JSON.stringify({runId,seeded:ids.length},null,2))}
 else if(command==='cleanup'){const runId=flag('run-id','');if(!uuid.test(runId))throw Error('Invalid run ID');console.log(JSON.stringify({runId,...await setupRequest({action:'cleanup',runId})},null,2))}
 else{
  const runs=[];const kinds=command==='compare'?['ping','supabase']:command==='ping'||command==='supabase'||command==='health'?[command]:['read','concurrency','concurrent','sustained'].includes(command)?['read']:command==='all'?['read','write']:['write'];
  for(let r=1;r<=repeats;r++)for(const kind of kinds){const result=await run(kind,command==='all'&&kind==='write'?'insert_one':operation,r);runs.push(result);console.log(JSON.stringify(result,null,2));if(cooldown&&(r<repeats||kind!==kinds.at(-1)))await sleep(cooldown)}
  if(has('json'))await writeFile(flag('json','results.json'),JSON.stringify(runs,null,2));
  if(has('csv')){const lines=['kind,operation,repeat,requested,completed,concurrency,observedMaxInflight,success,failed,timeouts,errorPct,clientAvgMs,clientP95Ms,supabaseAvgMs,throughputRps',...runs.map(r=>[r.kind,r.operation||'',r.repeat,r.requested,r.completed,r.configuredConcurrency,r.observedMaxInflight,r.success,r.failed,r.timeouts,r.errorPct,r.allClient?.avg,r.allClient?.p95,r.supabase?.avg,r.throughputRps].join(','))];await writeFile(flag('csv','results.csv'),lines.join('\n'))}
 }
}catch(e){console.error(e);process.exitCode=1}
