import { NextRequest } from 'next/server';
import { diagnosticRoute } from '@/lib/server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){return diagnosticRoute(req,async()=>({data:{available:false,reason:'PostgreSQL catalog metrics are not exposed through the configured PostgREST API. Run DATABASE_AUDIT.sql with an authorized SQL connection.'}}))}
