import { NextRequest } from 'next/server';
import { body,check,HttpError,route } from '@/lib/server';
import { benchmarkInput } from '@/lib/validation';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const rows=(runId:string,n:number)=>Array.from({length:n},(_,i)=>({title:`Benchmark ${runId.slice(0,8)} ${crypto.randomUUID()} ${i}`,priority:i%3===0?'high':i%3===1?'medium':'low',is_completed:i%2===0,benchmark_run_id:runId}));
export async function POST(req:NextRequest){return route<unknown>(req,async({db,measure})=>{
 const input=benchmarkInput.parse(await body(req,10000));
 if(input.action==='cleanup'){
  const r=await measure(()=>db.from('todos').delete().eq('benchmark_run_id',input.runId).select('id'));
  return {data:{deleted:check(r)?.length||0}};
 }
 if(input.action==='seed'){
  if(input.count>100 && !input.confirmHeavy)throw new HttpError(400,'CONFIRM_HEAVY','Confirm bulk seeding');
  const r=await measure(()=>db.from('todos').insert(rows(input.runId,input.count)).select('id'));
  return {data:{ids:(check(r)||[]).map(x=>x.id)}};
 }
 const {runId,operation,fixtureId}=input;
 const base=()=>db.from('todos').select('id,title,is_completed,priority,created_at').eq('benchmark_run_id',runId);
 if(operation==='read_one'){
  if(!fixtureId)throw new HttpError(400,'FIXTURE','Fixture ID required');
  return {data:check(await measure(()=>base().eq('id',fixtureId).single()))};
 }
 const n=operation==='read_10'?10:operation==='read_100'?100:operation==='read_1000'?1000:0;
 if(n){const data=check(await measure(()=>base().limit(n)));if(!data||data.length!==n)throw new HttpError(409,'INSUFFICIENT_FIXTURES',`Requested ${n} rows but only ${data?.length||0} were returned`);return {data};}
 if(operation==='filtered')return {data:check(await measure(()=>base().eq('priority','high').eq('is_completed',true).limit(100)))};
 if(operation==='sorted')return {data:check(await measure(()=>base().order('created_at',{ascending:false}).limit(100)))};
 if(operation==='search')return {data:check(await measure(()=>base().ilike('title','%Benchmark%').limit(100)))};
 if(operation==='count'){
  const r=await measure(()=>db.from('todos').select('id',{count:'exact',head:true}).eq('benchmark_run_id',runId));check(r);return {data:{count:r.count||0}};
 }
 if(operation==='insert_one')return {data:check(await measure(()=>db.from('todos').insert(rows(runId,1)[0]).select('id').single()))};
 if(operation==='update_one'){
  if(!fixtureId)throw new HttpError(400,'FIXTURE','Fixture ID required');
  const r=await measure(()=>db.from('todos').update({is_completed:true}).eq('benchmark_run_id',runId).eq('id',fixtureId).select('id').maybeSingle());
  const data=check(r);if(!data)throw new HttpError(404,'FIXTURE','Fixture missing');return {data};
 }
 if(operation==='delete_one'){
  if(!fixtureId)throw new HttpError(400,'FIXTURE','Fixture ID required');
  const r=await measure(()=>db.from('todos').delete().eq('benchmark_run_id',runId).eq('id',fixtureId).select('id').maybeSingle());
  const data=check(r);if(!data)throw new HttpError(404,'FIXTURE','Fixture missing');return {data};
 }
 const count=operation==='bulk_10'?10:operation==='bulk_100'?100:1000;
 const r=await measure(()=>db.from('todos').insert(rows(runId,count)).select('id'));
 return {data:{inserted:check(r)?.length||0}};
 });}
