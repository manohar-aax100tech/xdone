import { NextRequest } from 'next/server';
import { body,check,route } from '@/lib/server';
import { parseQuery,todoInput } from '@/lib/validation';
import type { Todo } from '@/lib/types';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(req:NextRequest){return route(req,async({db,measure})=>{
 const {page,limit,status,priority,sort,q}=parseQuery(req.url);
 let query=db.from('todos').select('id,title,description,is_completed,priority,benchmark_run_id,created_at,updated_at',{count:'exact'}).is('benchmark_run_id',null);
 if(status!=='all')query=query.eq('is_completed',status==='completed');
 if(priority!=='all')query=query.eq('priority',priority);
 if(q)query=query.ilike('title',`%${q.replace(/[%,_]/g,'')}%`);
 const result=await measure(()=>query.order('created_at',{ascending:sort==='asc'}).order('id',{ascending:sort==='asc'}).range((page-1)*limit,page*limit-1));
 check(result);return {data:{todos:result.data as Todo[],count:result.count||0,page,limit}};
 });}
export async function POST(req:NextRequest){return route(req,async({db,measure})=>{
 const value=todoInput.parse(await body(req,10000));
 const result=await measure(()=>db.from('todos').insert(value).select().single());
 return {data:check(result) as Todo,status:201};
 });}
