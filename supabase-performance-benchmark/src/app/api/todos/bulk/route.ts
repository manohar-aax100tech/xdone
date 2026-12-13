import { NextRequest } from 'next/server';
import { body,check,route } from '@/lib/server';
import { bulkInput } from '@/lib/validation';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function POST(req:NextRequest){return route(req,async({db,measure})=>{
 const {todos}=bulkInput.parse(await body(req,1000000));
 const result=await measure(()=>db.from('todos').insert(todos).select('id'));
 return {data:{inserted:check(result)?.length||0},status:201};
 });}
