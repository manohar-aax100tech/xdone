import { NextRequest } from 'next/server';
import { check,diagnosticRoute } from '@/lib/server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){return diagnosticRoute(req,async({db,measure})=>{
 const result=await measure(()=>db().from('todos').select('id').limit(1));check(result);
 return {data:{ok:true,recordsReturned:result.data?.length||0}};
})}
