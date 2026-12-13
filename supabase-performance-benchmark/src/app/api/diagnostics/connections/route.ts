import { NextRequest } from 'next/server';
import { diagnosticRoute } from '@/lib/server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){return diagnosticRoute(req,async()=>({data:{available:false,reason:'Connection utilization requires authorized pg_stat_activity access; no database catalog RPC is installed.'}}))}
