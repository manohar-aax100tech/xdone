import { NextRequest } from 'next/server';
import { body,check,HttpError,route } from '@/lib/server';
import { todoPatch,uuid } from '@/lib/validation';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type Params={params:Promise<{id:string}>};
export async function GET(req:NextRequest,{params}:Params){return route(req,async({db,measure})=>{
 const id=uuid.parse((await params).id);const result=await measure(()=>db.from('todos').select('*').eq('id',id).is('benchmark_run_id',null).maybeSingle());
 const data=check(result);if(!data)throw new HttpError(404,'NOT_FOUND','Task not found');return {data};
 });}
export async function PATCH(req:NextRequest,{params}:Params){return route(req,async({db,measure})=>{
 const id=uuid.parse((await params).id),value=todoPatch.parse(await body(req,10000));
 const result=await measure(()=>db.from('todos').update(value).eq('id',id).is('benchmark_run_id',null).select().maybeSingle());
 const data=check(result);if(!data)throw new HttpError(404,'NOT_FOUND','Task not found');return {data};
 });}
export async function DELETE(req:NextRequest,{params}:Params){return route(req,async({db,measure})=>{
 const id=uuid.parse((await params).id);const result=await measure(()=>db.from('todos').delete().eq('id',id).is('benchmark_run_id',null).select('id').maybeSingle());
 const data=check(result);if(!data)throw new HttpError(404,'NOT_FOUND','Task not found');return {data};
 });}
