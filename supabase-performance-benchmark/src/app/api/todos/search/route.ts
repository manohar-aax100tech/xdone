import { NextRequest } from 'next/server';
import { GET as list } from '../route';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(req:NextRequest){return list(req)}
