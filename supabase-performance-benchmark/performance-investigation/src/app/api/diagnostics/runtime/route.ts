import { NextRequest } from 'next/server';
import { diagnosticRoute,safeRuntime } from '@/lib/server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){return diagnosticRoute(req,async()=>({data:safeRuntime()}))}
