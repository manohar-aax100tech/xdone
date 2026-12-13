import { NextRequest } from 'next/server';
import { check,route } from '@/lib/server';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(req:NextRequest){return route(req,async({db,measure})=>{
 const result=await measure(()=>db.from('todos').select('id',{count:'exact',head:true}).is('benchmark_run_id',null));check(result);return {data:{count:result.count||0}};
 });}
