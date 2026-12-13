import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import type { Envelope, Timing } from './types';
import { accessProblem } from './access';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export class HttpError extends Error { constructor(public status:number,public code:string,message:string,public headers?:Record<string,string>){super(message)} }
export function database(requestSignal?:AbortSignal):SupabaseClient {
 const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)throw new HttpError(503,'UNCONFIGURED','Configure a dedicated test Supabase project');
 let privileged=key.startsWith('sb_secret_');
 if(!privileged && key.startsWith('eyJ')){
  try{const payload=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString('utf8')) as {role?:string};privileged=payload.role==='service_role'}catch{privileged=false}
 }
 if(!privileged)throw new HttpError(503,'KEY_TYPE','Use a Supabase secret key or legacy service_role key on the server');
 const ref=process.env.BENCHMARK_TEST_PROJECT_REF;
 if(!ref||new URL(url).hostname!==`${ref}.supabase.co`)throw new HttpError(503,'PROJECT_MISMATCH','Supabase URL must match BENCHMARK_TEST_PROJECT_REF for the dedicated test project');
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{'X-Client-Info':'todo-benchmark'},fetch:(input,init)=>{const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),30000);const signals=[controller.signal,requestSignal,init?.signal].filter((s):s is AbortSignal=>Boolean(s));return fetch(input,{...init,signal:AbortSignal.any(signals)}).finally(()=>clearTimeout(timer))}}});
}
function authorize(req:NextRequest){const problem=accessProblem(req.nextUrl.hostname,req.nextUrl.host,req.headers,Boolean(process.env.VERCEL),{enabled:process.env.BENCHMARK_PUBLIC_ENABLED,user:process.env.BENCHMARK_ACCESS_USER,password:process.env.BENCHMARK_ACCESS_PASSWORD});if(problem)throw new HttpError(problem.status,problem.code,problem.message,problem.challenge?{'WWW-Authenticate':'Basic realm="Supabase Benchmark", charset="UTF-8"'}:undefined)}
export type Context={db:SupabaseClient; measure:<T>(fn:()=>PromiseLike<T>)=>Promise<T>};
export async function route<T>(req:NextRequest,fn:(ctx:Context)=>Promise<{data:T;status?:number}>,settings?:{limitBody?:number}){
 const start=performance.now();let supabaseMs=0;
 const finish=(data:T|null,error:Envelope<T>['error'],status:number,extraHeaders?:Record<string,string>)=>{
  const handlerMs=performance.now()-start;
  const timing:Timing={supabaseMs,backendMs:Math.max(0,handlerMs-supabaseMs),handlerMs,postgresMs:null};
  return NextResponse.json<Envelope<T>>({data,error,timing},{status,headers:{'Cache-Control':'no-store, max-age=0','Server-Timing':`supabase;dur=${supabaseMs.toFixed(2)}, backend;dur=${timing.backendMs.toFixed(2)}, handler;dur=${handlerMs.toFixed(2)}`,...extraHeaders}});
 };
 try{
  authorize(req);
  if(settings?.limitBody && Number(req.headers.get('content-length')||0)>settings.limitBody)throw new HttpError(413,'BODY_TOO_LARGE','Request body too large');
  const db=database(req.signal);
  const result=await fn({db,measure:async f=>{const s=performance.now();try{return await f()}finally{supabaseMs+=performance.now()-s}}});
  return finish(result.data,null,result.status||200);
 }catch(e){
  if(e instanceof ZodError)return finish(null,{code:'VALIDATION',message:e.issues.map(i=>`${i.path.join('.')}: ${i.message}`).join('; ')},400);
  if(e instanceof HttpError)return finish(null,{code:e.code,message:e.message},e.status,e.headers);
  console.error('API error',e instanceof Error?e.message:'unknown');
  return finish(null,{code:'INTERNAL',message:'Database or server request failed'},500);
 }
}
export function check<T>(result:{data:T;error:{message:string;code?:string}|null}):T{
 if(result.error)throw new HttpError(503,result.error.code||'DATABASE',result.error.message);
 return result.data;
}
export async function body(req:NextRequest,max=100000){const text=await req.text();if(text.length>max)throw new HttpError(413,'BODY_TOO_LARGE','Request body too large');try{return JSON.parse(text)}catch{throw new HttpError(400,'INVALID_JSON','Invalid JSON body')}}
