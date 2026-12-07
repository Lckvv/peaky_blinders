import { NextRequest, NextResponse } from 'next/server';
import { processTitanSchedules } from '@/lib/titan-phases';

export const dynamic = 'force-dynamic';

async function tick(request: NextRequest) {
  const secret = String(process.env.CRON_SECRET || '').trim();
  if (!secret) {
    return NextResponse.json({ error: 'CRON_SECRET is not configured' }, { status: 401 });
  }
  const auth = request.headers.get('authorization') || '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const headerSecret = request.headers.get('x-cron-secret')?.trim() || '';
  if (bearer !== secret && headerSecret !== secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await processTitanSchedules();
  return NextResponse.json({ ok: true });
}

export async function GET(request: NextRequest) {
  return tick(request);
}

export async function POST(request: NextRequest) {
  return tick(request);
}
