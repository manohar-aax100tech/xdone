import { NextRequest,NextResponse } from 'next/server';
import { accessProblem } from '@/lib/access';
export function middleware(req:NextRequest){
 const problem=accessProblem(req.nextUrl.hostname,req.nextUrl.host,req.headers,Boolean(process.env.VERCEL),{enabled:process.env.BENCHMARK_PUBLIC_ENABLED,user:process.env.BENCHMARK_ACCESS_USER,password:process.env.BENCHMARK_ACCESS_PASSWORD});
 if(problem)return new NextResponse(problem.message,{status:problem.status,headers:{'Cache-Control':'no-store',...(problem.challenge?{'WWW-Authenticate':'Basic realm="Supabase Benchmark", charset="UTF-8"'}:{})}});
 return NextResponse.next();
}
export const config={matcher:['/','/benchmark']};
